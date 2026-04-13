/**
 * Rule: ASSESSMENT_DUE
 *
 * Triggers when no assessment has been administered within 30 days.
 * Priority escalates to URGENT at 45+ days.
 */
import { prisma } from "@/lib/db";
import { differenceInDays } from "date-fns";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const assessmentDueRule: TaskRule = {
  code: "ASSESSMENT_DUE",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    if (!ctx.episodeId) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    const lastAssessment = await prisma.assessmentScore.findFirst({
      where: { patientId: ctx.patientId },
      orderBy: { administeredAt: "desc" },
      select: { id: true, administeredAt: true, instrumentType: true },
    });

    const daysSince = lastAssessment
      ? differenceInDays(ctx.now, lastAssessment.administeredAt)
      : null;

    // No assessment ever, or > 30 days since last
    if (!lastAssessment || (daysSince !== null && daysSince > 30)) {
      const days = daysSince ?? "N/A";
      return {
        shouldExist: true,
        priority: daysSince !== null && daysSince > 45 ? "URGENT" : "ROUTINE",
        description: lastAssessment
          ? `Assessment overdue — last ${lastAssessment.instrumentType} was ${days} days ago`
          : "Initial assessment needed — no assessments on record",
        focusType: "Episode",
        focusId: ctx.episodeId,
        input: { daysSinceLastAssessment: days, threshold: 30 },
      };
    }

    // Condition met — return resolution info if task was previously open
    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { assessmentId: lastAssessment.id, daysSince },
    };
  },
};
