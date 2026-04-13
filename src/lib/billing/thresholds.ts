/**
 * CPT billing threshold engine for CoCM codes.
 *
 * Encodes the CMS billing rules for Psychiatric Collaborative Care Management.
 * These are the most complex business rules in the application.
 *
 * CPT Code Reference:
 * - 99492: Initial CoCM management, ≥70 min, first calendar month
 * - 99493: Subsequent CoCM management, ≥60 min, subsequent months
 * - 99494: Add-on code, additional ≥30 min beyond 99492/99493
 * - G2214: CoCM reduced threshold, ≥30 min (cannot combine with 99492/99493)
 * - 99484: General BHI, ≥20 min (alternative to CoCM codes)
 */

/** Result of billing code calculation */
export interface BillingCodeResult {
  /** Primary CPT code, or null if no threshold met */
  primaryCode: string | null;
  /** Add-on CPT code (99494), or null */
  addOnCode: string | null;
  /** Total minutes used for this calculation */
  totalMinutes: number;
  /** Minutes needed to reach the next threshold */
  minutesToNextThreshold: number;
  /** Description of the next threshold */
  nextThresholdDescription: string | null;
  /** Whether all compliance gates passed */
  complianceCleared: boolean;
  /** Warnings about compliance issues */
  warnings: string[];
  /** Estimated reimbursement at current rates */
  estimatedReimbursement: number;
}

/** Approximate national average reimbursement rates (2024) */
const REIMBURSEMENT_RATES: Record<string, number> = {
  "99492": 163,  // Initial month, ≥70 min
  "99493": 130,  // Subsequent month, ≥60 min
  "99494": 67,   // Add-on, additional ≥30 min
  "G2214": 52,   // Reduced threshold, ≥30 min
  "99484": 48,   // General BHI, ≥20 min
};

/**
 * Calculate the applicable CPT billing code(s) based on accumulated minutes
 * and billing context.
 *
 * @param params - Billing calculation inputs
 * @returns Billing code result with primary code, add-on, and warnings
 *
 * @example
 * ```ts
 * const result = calculateBillingCode({
 *   totalMinutes: 85,
 *   isFirstMonth: true,
 *   hasConsultation: true,
 *   hasActiveConsent: true,
 *   hasActiveEpisode: true,
 *   hasAssessment: true,
 * });
 * // result.primaryCode === "99492"
 * // result.addOnCode === null (need 100 min for 99494)
 * ```
 */
export function calculateBillingCode(params: {
  totalMinutes: number;
  isFirstMonth: boolean;
  hasConsultation: boolean;
  hasActiveConsent: boolean;
  hasActiveEpisode: boolean;
  hasAssessment: boolean;
}): BillingCodeResult {
  const {
    totalMinutes,
    isFirstMonth,
    hasConsultation,
    hasActiveConsent,
    hasActiveEpisode,
    hasAssessment,
  } = params;

  const warnings: string[] = [];
  let complianceCleared = true;

  // Check compliance gates
  if (!hasActiveConsent) {
    warnings.push("Gate 1: No active patient consent");
    complianceCleared = false;
  }
  if (!hasActiveEpisode) {
    warnings.push("Gate 2: No active CoCM episode");
    complianceCleared = false;
  }
  if (!hasAssessment) {
    warnings.push("Gate 3: No assessment recorded");
    complianceCleared = false;
  }
  if (!hasConsultation) {
    warnings.push("Gate 4: No psychiatric consultation this period");
    // Note: G2214 and 99484 don't strictly require consultation,
    // but 99492/99493 do. We flag it as a warning regardless.
  }

  let primaryCode: string | null = null;
  let addOnCode: string | null = null;
  let minutesToNext = 0;
  let nextDescription: string | null = null;
  let reimbursement = 0;

  if (isFirstMonth) {
    // First calendar month of episode
    if (totalMinutes >= 70) {
      primaryCode = "99492";
      reimbursement = REIMBURSEMENT_RATES["99492"]!;

      // Check for add-on (additional 30 min beyond the base 70)
      if (totalMinutes >= 100) {
        addOnCode = "99494";
        reimbursement += REIMBURSEMENT_RATES["99494"]!;
        minutesToNext = 0;
        nextDescription = null;
      } else {
        minutesToNext = 100 - totalMinutes;
        nextDescription = `${minutesToNext} more min for 99494 add-on (+$${REIMBURSEMENT_RATES["99494"]})`;
      }
    } else if (totalMinutes >= 30 && !hasConsultation) {
      // G2214 is available when consultation threshold not met
      primaryCode = "G2214";
      reimbursement = REIMBURSEMENT_RATES["G2214"]!;
      minutesToNext = 70 - totalMinutes;
      nextDescription = `${minutesToNext} more min for 99492 ($${REIMBURSEMENT_RATES["99492"]})`;
    } else if (totalMinutes >= 30) {
      primaryCode = "G2214";
      reimbursement = REIMBURSEMENT_RATES["G2214"]!;
      minutesToNext = 70 - totalMinutes;
      nextDescription = `${minutesToNext} more min for 99492 ($${REIMBURSEMENT_RATES["99492"]})`;
    } else if (totalMinutes >= 20) {
      primaryCode = "99484";
      reimbursement = REIMBURSEMENT_RATES["99484"]!;
      minutesToNext = 30 - totalMinutes;
      nextDescription = `${minutesToNext} more min for G2214 ($${REIMBURSEMENT_RATES["G2214"]})`;
    } else {
      minutesToNext = 20 - totalMinutes;
      nextDescription = `${minutesToNext} more min for 99484 ($${REIMBURSEMENT_RATES["99484"]})`;
    }
  } else {
    // Subsequent calendar months
    if (totalMinutes >= 60 && hasConsultation) {
      primaryCode = "99493";
      reimbursement = REIMBURSEMENT_RATES["99493"]!;

      // Check for add-on (additional 30 min beyond the base 60)
      if (totalMinutes >= 90) {
        addOnCode = "99494";
        reimbursement += REIMBURSEMENT_RATES["99494"]!;
        minutesToNext = 0;
        nextDescription = null;
      } else {
        minutesToNext = 90 - totalMinutes;
        nextDescription = `${minutesToNext} more min for 99494 add-on (+$${REIMBURSEMENT_RATES["99494"]})`;
      }
    } else if (totalMinutes >= 30) {
      primaryCode = "G2214";
      reimbursement = REIMBURSEMENT_RATES["G2214"]!;
      if (hasConsultation) {
        minutesToNext = 60 - totalMinutes;
        nextDescription = `${minutesToNext} more min for 99493 ($${REIMBURSEMENT_RATES["99493"]})`;
      } else {
        minutesToNext = 0;
        nextDescription = "Need psychiatric consultation for 99493";
      }
    } else if (totalMinutes >= 20) {
      primaryCode = "99484";
      reimbursement = REIMBURSEMENT_RATES["99484"]!;
      minutesToNext = 30 - totalMinutes;
      nextDescription = `${minutesToNext} more min for G2214 ($${REIMBURSEMENT_RATES["G2214"]})`;
    } else {
      minutesToNext = 20 - totalMinutes;
      nextDescription = `${minutesToNext} more min for 99484 ($${REIMBURSEMENT_RATES["99484"]})`;
    }
  }

  return {
    primaryCode,
    addOnCode,
    totalMinutes,
    minutesToNextThreshold: Math.max(0, minutesToNext),
    nextThresholdDescription: nextDescription,
    complianceCleared,
    warnings,
    estimatedReimbursement: complianceCleared ? reimbursement : 0,
  };
}

/**
 * Get the billing threshold (in minutes) for a given context.
 *
 * @param isFirstMonth - Whether this is the first billing month of the episode
 * @returns Primary billing threshold in minutes
 */
export function getBillingThreshold(isFirstMonth: boolean): number {
  return isFirstMonth ? 70 : 60;
}
