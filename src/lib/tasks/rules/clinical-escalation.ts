/**
 * Rule: CLINICAL_ESCALATION
 *
 * Triggers when PHQ-9 item 9 (suicidal ideation) is endorsed (value > 0).
 * Priority is always STAT — this is a safety concern.
 */
import { prisma } from "@/lib/db";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const clinicalEscalationRule: TaskRule = {
  code: "CLINICAL_ESCALATION",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    // Find the most recent PHQ-9 assessment
    const lastPhq9 = await prisma.assessmentScore.findFirst({
      where: { patientId: ctx.patientId, instrumentType: "PHQ9" },
      orderBy: { administeredAt: "desc" },
      select: {
        id: true,
        administeredAt: true,
        responses: {
          where: { questionNumber: 9 },
          select: { responseValue: true },
        },
      },
    });

    if (!lastPhq9) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    const item9Value = lastPhq9.responses[0]?.responseValue ?? 0;

    if (item9Value > 0) {
      return {
        shouldExist: true,
        priority: "STAT",
        description: `Safety concern — PHQ-9 item 9 endorsed (value: ${item9Value}). Conduct safety assessment.`,
        focusType: "AssessmentScore",
        focusId: lastPhq9.id,
        input: {
          phq9Item9Value: item9Value,
          assessmentDate: lastPhq9.administeredAt.toISOString(),
        },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { assessmentId: lastPhq9.id, item9Value },
    };
  },
};
