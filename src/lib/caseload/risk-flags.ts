/**
 * Risk flag computation for the caseload list.
 *
 * Pure functions that derive clinical risk indicators from patient data.
 * These flags drive the caseload prioritization and visual indicators.
 */
import { differenceInDays } from "date-fns";

/** Risk flag types displayed in the caseload list */
export type RiskFlagType =
  | "SUICIDE_SCREEN_POSITIVE"
  | "NO_CONTACT_14_DAYS"
  | "NO_CONTACT_28_DAYS"
  | "ASSESSMENT_OVERDUE"
  | "WORSENING_TREND"
  | "BILLING_AT_RISK"
  | "NO_CONSULTATION"
  | "CLINICAL_INERTIA";

export interface RiskFlag {
  type: RiskFlagType;
  label: string;
  severity: "critical" | "warning" | "info";
  description: string;
}

/** Labels and severity for each risk flag type */
const FLAG_DEFINITIONS: Record<RiskFlagType, Omit<RiskFlag, "type" | "description">> = {
  SUICIDE_SCREEN_POSITIVE: { label: "SI", severity: "critical" },
  NO_CONTACT_28_DAYS: { label: "28d", severity: "critical" },
  NO_CONTACT_14_DAYS: { label: "14d", severity: "warning" },
  ASSESSMENT_OVERDUE: { label: "Assess", severity: "warning" },
  WORSENING_TREND: { label: "Worse", severity: "warning" },
  BILLING_AT_RISK: { label: "Bill", severity: "info" },
  NO_CONSULTATION: { label: "Consult", severity: "warning" },
  CLINICAL_INERTIA: { label: "Inertia", severity: "info" },
};

/**
 * Data needed to compute risk flags for a single patient.
 */
export interface RiskFlagInput {
  /** Last PHQ-9 item 9 response value (0-3). Null if no PHQ-9 recorded. */
  lastPhq9Item9: number | null;
  /** Date of most recent patient contact. Null if no contacts. */
  lastContactDate: Date | null;
  /** Date of most recent assessment. Null if none. */
  lastAssessmentDate: Date | null;
  /** Last N PHQ-9 scores (oldest first). Empty if none. */
  phq9Trend: number[];
  /** Last N GAD-7 scores (oldest first). Empty if none. */
  gad7Trend: number[];
  /** Total billing minutes this period */
  billingMinutesThisPeriod: number;
  /** Billing threshold for this period (70 for first month, 60 for subsequent) */
  billingThreshold: number;
  /** Days remaining in billing period */
  daysRemainingInPeriod: number;
  /** Whether a consultation exists for the current billing period */
  hasConsultationThisPeriod: boolean;
  /** Days on current medication regimen without score improvement */
  daysOnCurrentMedWithoutImprovement: number | null;
}

/**
 * Compute all applicable risk flags for a patient.
 *
 * @param input - Patient data needed for risk computation
 * @returns Array of active risk flags, sorted by severity (critical first)
 */
export function computeRiskFlags(input: RiskFlagInput): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const today = new Date();

  // PHQ-9 item 9 — suicidal ideation
  if (input.lastPhq9Item9 !== null && input.lastPhq9Item9 > 0) {
    flags.push({
      ...FLAG_DEFINITIONS.SUICIDE_SCREEN_POSITIVE,
      type: "SUICIDE_SCREEN_POSITIVE",
      description: `PHQ-9 item 9 endorsed (value: ${input.lastPhq9Item9})`,
    });
  }

  // No contact tracking
  if (input.lastContactDate) {
    const daysSinceContact = differenceInDays(today, input.lastContactDate);
    if (daysSinceContact >= 28) {
      flags.push({
        ...FLAG_DEFINITIONS.NO_CONTACT_28_DAYS,
        type: "NO_CONTACT_28_DAYS",
        description: `${daysSinceContact} days since last contact — high attrition risk`,
      });
    } else if (daysSinceContact >= 14) {
      flags.push({
        ...FLAG_DEFINITIONS.NO_CONTACT_14_DAYS,
        type: "NO_CONTACT_14_DAYS",
        description: `${daysSinceContact} days since last contact`,
      });
    }
  } else {
    flags.push({
      ...FLAG_DEFINITIONS.NO_CONTACT_28_DAYS,
      type: "NO_CONTACT_28_DAYS",
      description: "No contacts recorded",
    });
  }

  // Assessment overdue (> 30 days since last)
  if (input.lastAssessmentDate) {
    const daysSinceAssessment = differenceInDays(today, input.lastAssessmentDate);
    if (daysSinceAssessment > 30) {
      flags.push({
        ...FLAG_DEFINITIONS.ASSESSMENT_OVERDUE,
        type: "ASSESSMENT_OVERDUE",
        description: `${daysSinceAssessment} days since last assessment`,
      });
    }
  }

  // Worsening trend (2 consecutive increases in PHQ-9 or GAD-7)
  if (hasWorseningTrend(input.phq9Trend) || hasWorseningTrend(input.gad7Trend)) {
    flags.push({
      ...FLAG_DEFINITIONS.WORSENING_TREND,
      type: "WORSENING_TREND",
      description: "Score worsening over last 2+ assessments",
    });
  }

  // Billing at risk (below pace to meet threshold)
  if (input.billingThreshold > 0 && input.daysRemainingInPeriod <= 7) {
    const minutesNeeded = input.billingThreshold - input.billingMinutesThisPeriod;
    if (minutesNeeded > 0) {
      flags.push({
        ...FLAG_DEFINITIONS.BILLING_AT_RISK,
        type: "BILLING_AT_RISK",
        description: `${minutesNeeded} more min needed, ${input.daysRemainingInPeriod} days left`,
      });
    }
  }

  // No consultation this period
  if (!input.hasConsultationThisPeriod) {
    flags.push({
      ...FLAG_DEFINITIONS.NO_CONSULTATION,
      type: "NO_CONSULTATION",
      description: "No psychiatric consultation this billing period",
    });
  }

  // Clinical inertia (same med regimen > 42 days without improvement)
  if (
    input.daysOnCurrentMedWithoutImprovement !== null &&
    input.daysOnCurrentMedWithoutImprovement > 42
  ) {
    flags.push({
      ...FLAG_DEFINITIONS.CLINICAL_INERTIA,
      type: "CLINICAL_INERTIA",
      description: `${input.daysOnCurrentMedWithoutImprovement} days on current regimen without improvement`,
    });
  }

  // Sort: critical first, then warning, then info
  const severityOrder = { critical: 0, warning: 1, info: 2 };
  flags.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  return flags;
}

/**
 * Check if scores show a worsening trend (2+ consecutive increases).
 */
function hasWorseningTrend(scores: number[]): boolean {
  if (scores.length < 3) return false;
  const recent = scores.slice(-3);
  return recent[1]! > recent[0]! && recent[2]! > recent[1]!;
}
