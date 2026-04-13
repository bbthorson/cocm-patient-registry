/**
 * Rule: CONTACT_OVERDUE
 *
 * Triggers when no patient contact in 14+ days.
 * Priority escalates to URGENT at 28+ days.
 */
import { prisma } from "@/lib/db";
import { differenceInDays } from "date-fns";
import type { TaskRule, RuleContext, TaskRuleResult } from "../rules";

export const contactOverdueRule: TaskRule = {
  code: "CONTACT_OVERDUE",

  async evaluate(ctx: RuleContext): Promise<TaskRuleResult> {
    if (!ctx.episodeId) {
      return { shouldExist: false, priority: "ROUTINE", description: "" };
    }

    const lastContact = await prisma.patientContact.findFirst({
      where: { patientId: ctx.patientId, successful: true },
      orderBy: { date: "desc" },
      select: { id: true, date: true, type: true },
    });

    const daysSince = lastContact
      ? differenceInDays(ctx.now, lastContact.date)
      : null;

    if (!lastContact || (daysSince !== null && daysSince >= 14)) {
      const days = daysSince ?? "N/A";
      return {
        shouldExist: true,
        priority: daysSince !== null && daysSince >= 28 ? "URGENT" : "ROUTINE",
        description: lastContact
          ? `No contact in ${days} days — patient may be disengaging`
          : "No successful contacts recorded — reach out to patient",
        focusType: "Episode",
        focusId: ctx.episodeId,
        input: { daysSinceLastContact: days, threshold: 14 },
      };
    }

    return {
      shouldExist: false,
      priority: "ROUTINE",
      description: "",
      output: { contactId: lastContact.id, daysSince },
    };
  },
};
