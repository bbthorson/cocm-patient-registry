/**
 * Rule: BILLING_THRESHOLD
 *
 * Triggers when a patient is below the billing threshold with <7 days
 * remaining in the billing period. Priority is ASAP.
 */
import { prisma } from "@/lib/db";
import { differenceInDays, endOfMonth, parseISO } from "date-fns";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

/** Minimum minutes for the most common CoCM CPT codes */
const MIN_THRESHOLD = 20; // CPT 99484 minimum

export const billingThresholdRule: TaskRule = {
  code: "BILLING_THRESHOLD",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    if (!ctx.episodeId) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    const periodEnd = endOfMonth(parseISO(`${ctx.billingPeriod}-01`));
    const daysRemaining = differenceInDays(periodEnd, ctx.now);

    // Only flag if < 7 days remaining in the period
    if (daysRemaining > 7) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    // Sum minutes for this patient in the current billing period
    const result = await prisma.timeEntry.aggregate({
      where: {
        patientId: ctx.patientId,
        billingPeriod: ctx.billingPeriod,
      },
      _sum: { durationMinutes: true },
    });

    const minutesSoFar = result._sum.durationMinutes ?? 0;

    if (minutesSoFar < MIN_THRESHOLD) {
      const minutesNeeded = MIN_THRESHOLD - minutesSoFar;
      return {
        shouldExist: true,
        priority: "ASAP",
        description: `${minutesNeeded} more minutes needed to reach billing threshold — ${daysRemaining} days left`,
        focusType: "Episode",
        focusId: ctx.episodeId,
        input: {
          minutesSoFar,
          threshold: MIN_THRESHOLD,
          minutesNeeded,
          daysRemaining,
          billingPeriod: ctx.billingPeriod,
        },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { minutesSoFar, threshold: MIN_THRESHOLD },
    };
  },
};
