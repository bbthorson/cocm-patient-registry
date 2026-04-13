/**
 * Rule: SCORE_WORSENING
 *
 * Triggers when a patient has 2+ consecutive score increases on PHQ-9 or GAD-7.
 * Indicates treatment may not be working — consider medication change or step-up.
 */
import { prisma } from "@/lib/db";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const scoreWorseningRule: TaskRule = {
  code: "SCORE_WORSENING",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    // Get last 3 PHQ-9 and GAD-7 scores
    const [phq9Scores, gad7Scores] = await Promise.all([
      prisma.assessmentScore.findMany({
        where: { patientId: ctx.patientId, instrumentType: "PHQ9" },
        orderBy: { administeredAt: "desc" },
        take: 3,
        select: { totalScore: true, administeredAt: true },
      }),
      prisma.assessmentScore.findMany({
        where: { patientId: ctx.patientId, instrumentType: "GAD7" },
        orderBy: { administeredAt: "desc" },
        take: 3,
        select: { totalScore: true, administeredAt: true },
      }),
    ]);

    const phq9Worsening = hasWorseningTrend(phq9Scores.map((s) => s.totalScore).reverse());
    const gad7Worsening = hasWorseningTrend(gad7Scores.map((s) => s.totalScore).reverse());

    if (phq9Worsening || gad7Worsening) {
      const instrument = phq9Worsening ? "PHQ-9" : "GAD-7";
      const scores = phq9Worsening
        ? phq9Scores.map((s) => s.totalScore).reverse()
        : gad7Scores.map((s) => s.totalScore).reverse();

      return {
        shouldExist: true,
        priority: "URGENT",
        description: `${instrument} scores worsening (${scores.join(" → ")}) — consider treatment adjustment`,
        focusType: "Episode",
        focusId: ctx.episodeId ?? undefined,
        input: {
          instrument,
          scores,
          trend: "worsening",
        },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
    };
  },
};

/** Check if scores show 2+ consecutive increases (oldest first) */
function hasWorseningTrend(scores: number[]): boolean {
  if (scores.length < 3) return false;
  const recent = scores.slice(-3);
  return recent[1]! > recent[0]! && recent[2]! > recent[1]!;
}
