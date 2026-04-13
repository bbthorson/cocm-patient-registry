/**
 * API routes for patient time entries.
 *
 * GET  /api/patients/:patientId/time-entries — List time entries
 * POST /api/patients/:patientId/time-entries — Log a new time entry
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { CreateTimeEntrySchema, TimeEntryQuerySchema } from "@/lib/billing/schemas";
import { checkGate1_Consent, checkGate2_Episode } from "@/lib/compliance/gates";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
  parseQuery,
} from "@/lib/api-helpers";
import { NotFoundError, ComplianceError } from "@/lib/errors";
import { format } from "date-fns";
import type { ActivityType } from "@/generated/prisma/client";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;
    const { searchParams } = new URL(request.url);
    const query = parseQuery(searchParams, TimeEntryQuerySchema);

    const where = {
      patientId,
      ...(query.billingPeriod ? { billingPeriod: query.billingPeriod } : {}),
    };

    const [entries, total] = await Promise.all([
      prisma.timeEntry.findMany({
        where,
        include: {
          practitioner: { select: { name: true } },
        },
        orderBy: { startTime: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
      prisma.timeEntry.count({ where }),
    ]);

    // Sum minutes for the period
    const totalMinutes = entries.reduce((s, e) => s + e.durationMinutes, 0);

    return successResponse({ entries, totalMinutes, total });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    // Only BHCM and ADMIN can log time entries
    const session = await requirePermission("time_entry:create");
    if (isErrorResponse(session)) return session;

    const { patientId } = await params;
    const body = await parseBody(request, CreateTimeEntrySchema);

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundError("Patient", patientId);

    // Compliance Gate 1: Active consent
    const consentGate = await checkGate1_Consent(patientId);
    if (!consentGate.passed) {
      throw new ComplianceError(consentGate.message, "GATE_1_CONSENT");
    }

    // Compliance Gate 2: Active episode
    const episodeGate = await checkGate2_Episode(patientId);
    if (!episodeGate.passed) {
      throw new ComplianceError(episodeGate.message, "GATE_2_EPISODE");
    }

    // Derive billing period from start time
    const startTime = new Date(body.startTime);
    const billingPeriod = format(startTime, "yyyy-MM");

    const entry = await prisma.timeEntry.create({
      data: {
        patientId,
        episodeId: body.episodeId,
        practitionerId: session.user.id,
        activityType: body.activityType as ActivityType,
        description: body.description ?? undefined,
        startTime,
        endTime: new Date(body.endTime),
        durationMinutes: body.durationMinutes,
        billingPeriod,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "TimeEntry",
      entityId: entry.id,
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after time entry creation:", taskErr);
    }

    return successResponse(entry, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
