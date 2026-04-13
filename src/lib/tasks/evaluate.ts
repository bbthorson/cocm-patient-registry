/**
 * Task evaluation orchestrator.
 *
 * Runs all task rules for a patient, handles deduplication,
 * and creates/resolves tasks in a single transaction.
 *
 * Called after relevant API mutations (assessment created, contact logged, etc.)
 * to keep the task queue in sync with clinical state.
 */
import { prisma } from "@/lib/db";
import { format } from "date-fns";
import type { Prisma } from "@/generated/prisma/client";
import type { TaskRule } from "./rules";
import { assessmentDueRule } from "./rules/assessment-due";
import { contactOverdueRule } from "./rules/contact-overdue";
import { consultationNeededRule } from "./rules/consultation-needed";
import { billingThresholdRule } from "./rules/billing-threshold";
import { consentRenewalRule } from "./rules/consent-renewal";
import { clinicalEscalationRule } from "./rules/clinical-escalation";
import { scoreWorseningRule } from "./rules/score-worsening";

/** All registered task rules */
const ALL_RULES: TaskRule[] = [
  consentRenewalRule,       // Gate 1 — blocks everything
  assessmentDueRule,        // Gate 3
  consultationNeededRule,   // Gate 4
  contactOverdueRule,
  billingThresholdRule,
  clinicalEscalationRule,   // Safety — always STAT
  scoreWorseningRule,
];

/** Terminal task statuses — tasks in these states are "done" */
const TERMINAL_STATUSES = ["COMPLETED", "FAILED", "CANCELLED"] as const;

/**
 * Evaluate all task rules for a single patient.
 *
 * For each rule:
 * 1. Evaluate the rule against current patient state
 * 2. Compute the dedup key
 * 3. If shouldExist=true and no open task: CREATE
 * 4. If shouldExist=true and open task exists: UPDATE priority if changed
 * 5. If shouldExist=false and open task exists: auto-COMPLETE
 *
 * @param patientId - Patient to evaluate
 */
export async function evaluateTasksForPatient(patientId: string): Promise<void> {
  // Get the patient's active episode and BHCM owner
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      episodes: {
        where: { status: "ACTIVE" },
        take: 1,
        select: {
          id: true,
          careTeamMembers: {
            where: { role: "BHCM" },
            take: 1,
            select: { userId: true },
          },
        },
      },
    },
  });

  if (!patient) return;

  const activeEpisode = patient.episodes[0];
  const bhcmId = activeEpisode?.careTeamMembers[0]?.userId ?? null;
  const now = new Date();
  const billingPeriod = format(now, "yyyy-MM");

  const ctx = {
    patientId,
    episodeId: activeEpisode?.id ?? null,
    billingPeriod,
    now,
  };

  // Evaluate all rules and collect operations
  const operations: Array<() => Promise<void>> = [];

  for (const rule of ALL_RULES) {
    const result = await rule.evaluate(ctx);
    const dedupKey = `${rule.code}:${patientId}:${result.focusId ?? "global"}`;

    // Find existing non-terminal task with this dedup key
    const existingTask = await prisma.task.findUnique({
      where: { dedupKey },
      select: { id: true, status: true, priority: true },
    });

    if (result.shouldExist) {
      if (!existingTask) {
        // CREATE new task
        operations.push(() =>
          prisma.task.create({
            data: {
              status: "REQUESTED",
              intent: "ORDER",
              priority: result.priority,
              code: rule.code,
              description: result.description,
              patientId,
              focusType: result.focusType,
              focusId: result.focusId,
              ownerId: bhcmId,
              businessStatus: result.priority === "STAT" ? "compliance-blocking" : null,
              executionEnd: result.focusType === "Episode" ? undefined : undefined,
              input: (result.input as Prisma.InputJsonValue) ?? undefined,
              dedupKey,
            },
          }).then(() => {})
        );
      } else if (existingTask.priority !== result.priority) {
        // UPDATE priority if condition severity changed
        operations.push(() =>
          prisma.task.update({
            where: { id: existingTask.id },
            data: { priority: result.priority, description: result.description },
          }).then(() => {})
        );
      }
    } else if (existingTask && !TERMINAL_STATUSES.includes(existingTask.status as typeof TERMINAL_STATUSES[number])) {
      // AUTO-RESOLVE: condition no longer applies
      operations.push(() =>
        prisma.task.update({
          where: { id: existingTask.id },
          data: {
            status: "COMPLETED",
            businessStatus: "auto-resolved",
            output: (result.output ?? { resolvedBy: "system" }) as Prisma.InputJsonValue,
            executionEnd: now,
            dedupKey: null, // Clear so future occurrences can create new tasks
          },
        }).then(() => {})
      );
    }
  }

  // Execute all operations
  if (operations.length > 0) {
    await prisma.$transaction(
      operations.map((op) => op()) as unknown as Parameters<typeof prisma.$transaction>[0]
    );
  }
}

/**
 * Evaluate tasks for all patients with active episodes.
 *
 * Use for batch/scheduled evaluation (e.g., daily cron).
 * Catches errors per-patient so one failure doesn't stop the batch.
 */
export async function evaluateTasksForAllActive(): Promise<{
  evaluated: number;
  errors: number;
}> {
  const patients = await prisma.patient.findMany({
    where: {
      isActive: true,
      episodes: { some: { status: "ACTIVE" } },
    },
    select: { id: true },
  });

  let errors = 0;
  for (const patient of patients) {
    try {
      await evaluateTasksForPatient(patient.id);
    } catch (err) {
      console.error(`Task evaluation failed for patient ${patient.id}:`, err);
      errors++;
    }
  }

  return { evaluated: patients.length, errors };
}
