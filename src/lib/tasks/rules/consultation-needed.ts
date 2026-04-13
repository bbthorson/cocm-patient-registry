/**
 * Rule: CONSULTATION_NEEDED
 *
 * Triggers when no psychiatric consultation exists for the current billing period.
 * Required for Compliance Gate 4 (CPT 99492/99493).
 * Priority escalates to URGENT with <7 days remaining in the period.
 */
import { prisma } from "@/lib/db";
import { getDaysInMonth, differenceInDays, endOfMonth, parseISO } from "date-fns";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const consultationNeededRule: TaskRule = {
  code: "CONSULTATION_NEEDED",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    if (!ctx.episodeId) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    // Check for consultation in current billing period
    const periodStart = parseISO(`${ctx.billingPeriod}-01`);
    const periodEnd = endOfMonth(periodStart);

    const consultation = await prisma.consultation.findFirst({
      where: {
        patientId: ctx.patientId,
        consultationDate: { gte: periodStart, lte: periodEnd },
      },
      select: { id: true },
    });

    if (!consultation) {
      const daysRemaining = differenceInDays(periodEnd, ctx.now);
      return {
        shouldExist: true,
        priority: daysRemaining <= 7 ? "URGENT" : "ROUTINE",
        description: `No psychiatric consultation this period — ${daysRemaining} days remaining (Compliance Gate 4)`,
        focusType: "Episode",
        focusId: ctx.episodeId,
        input: {
          billingPeriod: ctx.billingPeriod,
          daysRemaining,
          complianceGate: 4,
        },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { consultationId: consultation.id },
    };
  },
};
