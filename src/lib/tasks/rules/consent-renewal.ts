/**
 * Rule: CONSENT_RENEWAL
 *
 * Triggers when a patient has no active consent for CoCM services.
 * This is Compliance Gate 1 — without consent, no time can be tracked.
 * Priority is always STAT because it blocks all billable work.
 */
import { prisma } from "@/lib/db";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const consentRenewalRule: TaskRule = {
  code: "CONSENT_RENEWAL",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    const activeConsent = await prisma.consent.findFirst({
      where: { patientId: ctx.patientId, status: "ACTIVE" },
      select: { id: true, consentDate: true },
    });

    if (!activeConsent) {
      return {
        shouldExist: true,
        priority: "STAT",
        description: "No active consent — all time tracking and billing is blocked (Compliance Gate 1)",
        input: { complianceGate: 1 },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { consentId: activeConsent.id },
    };
  },
};
