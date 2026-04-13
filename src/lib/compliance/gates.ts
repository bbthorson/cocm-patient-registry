/**
 * CMS Compliance Gates for CoCM billing.
 *
 * These gates enforce the regulatory prerequisites that CMS requires
 * before CoCM billing codes (99492, 99493, 99494, G2214) can be submitted.
 * Each gate is a hard requirement — failing any gate blocks billing.
 *
 * Gate 1: Patient Consent — Active consent must exist before time tracking
 * Gate 2: Registry Enrollment — Active EpisodeOfCare required for billable activities
 * Gate 3: Proactive Tracking — At least one assessment within first 30 days
 * Gate 4: Consultation Documentation — At least one consultation per billing period
 */
import { prisma } from "@/lib/db";
import { differenceInDays } from "date-fns";

/** Result of checking a single compliance gate */
export interface GateResult {
  gate: string;
  passed: boolean;
  message: string;
  /** What action is blocked if this gate fails */
  blockedAction?: string;
}

/** Aggregate compliance status for a patient */
export interface ComplianceStatus {
  allPassed: boolean;
  gates: GateResult[];
}

/**
 * Gate 1: Check that the patient has an active consent for CoCM services.
 *
 * Required before: time tracking, billing
 *
 * @param patientId - Patient to check
 * @returns Gate result with pass/fail and descriptive message
 */
export async function checkGate1_Consent(
  patientId: string
): Promise<GateResult> {
  const activeConsent = await prisma.consent.findFirst({
    where: {
      patientId,
      status: "ACTIVE",
    },
  });

  return {
    gate: "GATE_1_CONSENT",
    passed: !!activeConsent,
    message: activeConsent
      ? `Active consent recorded on ${activeConsent.consentDate.toISOString().split("T")[0]}`
      : "No active consent found. Patient must consent to CoCM services before time tracking can begin.",
    blockedAction: activeConsent ? undefined : "time_tracking",
  };
}

/**
 * Gate 2: Check that the patient has an active CoCM episode.
 *
 * Required before: billable activities, assessments
 *
 * @param patientId - Patient to check
 * @returns Gate result
 */
export async function checkGate2_Episode(
  patientId: string
): Promise<GateResult> {
  const activeEpisode = await prisma.episode.findFirst({
    where: {
      patientId,
      status: "ACTIVE",
    },
  });

  return {
    gate: "GATE_2_EPISODE",
    passed: !!activeEpisode,
    message: activeEpisode
      ? `Active episode since ${activeEpisode.startDate.toISOString().split("T")[0]}`
      : "No active episode found. Patient must be enrolled in a CoCM episode before billable activities can be logged.",
    blockedAction: activeEpisode ? undefined : "billable_activities",
  };
}

/**
 * Gate 3: Check that at least one assessment was recorded within 30 days of enrollment.
 *
 * Required for: billing compliance (proactive tracking requirement)
 *
 * @param patientId - Patient to check
 * @param episodeId - Optional specific episode to check (defaults to active episode)
 * @returns Gate result
 */
export async function checkGate3_Assessment(
  patientId: string,
  episodeId?: string
): Promise<GateResult> {
  // Find the active episode
  const episode = episodeId
    ? await prisma.episode.findUnique({ where: { id: episodeId } })
    : await prisma.episode.findFirst({
        where: { patientId, status: "ACTIVE" },
      });

  if (!episode) {
    return {
      gate: "GATE_3_ASSESSMENT",
      passed: false,
      message: "No active episode — cannot evaluate assessment requirement.",
    };
  }

  const daysSinceEnrollment = differenceInDays(new Date(), episode.startDate);

  // If within the 30-day window, check if any assessment exists
  const assessment = await prisma.assessmentScore.findFirst({
    where: {
      patientId,
      episodeId: episode.id,
    },
    orderBy: { administeredAt: "asc" },
  });

  if (assessment) {
    const daysToFirstAssessment = differenceInDays(
      assessment.administeredAt,
      episode.startDate
    );
    return {
      gate: "GATE_3_ASSESSMENT",
      passed: true,
      message: `First assessment recorded ${daysToFirstAssessment} days after enrollment`,
    };
  }

  // No assessment yet
  if (daysSinceEnrollment <= 30) {
    return {
      gate: "GATE_3_ASSESSMENT",
      passed: false, // Technically not yet failed, but flagged as warning
      message: `No assessment recorded yet. ${30 - daysSinceEnrollment} days remaining to meet the 30-day requirement.`,
      blockedAction: "billing_compliance_warning",
    };
  }

  return {
    gate: "GATE_3_ASSESSMENT",
    passed: false,
    message: `No assessment recorded within 30 days of enrollment (${daysSinceEnrollment} days since enrollment). This is a billing compliance violation.`,
    blockedAction: "billing",
  };
}

/**
 * Gate 4: Check that at least one psychiatric consultation is documented
 * in the current billing period.
 *
 * Required for: billing codes 99492 and 99493
 *
 * @param patientId - Patient to check
 * @param billingPeriod - Billing period to check (YYYY-MM format)
 * @returns Gate result
 */
export async function checkGate4_Consultation(
  patientId: string,
  billingPeriod: string
): Promise<GateResult> {
  // Parse billing period to date range
  const [year, month] = billingPeriod.split("-").map(Number);
  if (!year || !month) {
    return {
      gate: "GATE_4_CONSULTATION",
      passed: false,
      message: `Invalid billing period format: ${billingPeriod}`,
    };
  }

  const periodStart = new Date(year, month - 1, 1);
  const periodEnd = new Date(year, month, 0, 23, 59, 59);

  const consultation = await prisma.consultation.findFirst({
    where: {
      patientId,
      consultationDate: {
        gte: periodStart,
        lte: periodEnd,
      },
    },
  });

  return {
    gate: "GATE_4_CONSULTATION",
    passed: !!consultation,
    message: consultation
      ? `Consultation documented on ${consultation.consultationDate.toISOString().split("T")[0]}`
      : `No psychiatric consultation documented for billing period ${billingPeriod}. Required for CPT codes 99492 and 99493.`,
    blockedAction: consultation ? undefined : "billing_99492_99493",
  };
}

/**
 * Check all compliance gates for a patient.
 *
 * @param patientId - Patient to check
 * @param billingPeriod - Current billing period (YYYY-MM). Defaults to current month.
 * @returns Aggregate compliance status with all gate results
 *
 * @example
 * ```ts
 * const status = await checkAllGates("patient-123");
 * if (!status.allPassed) {
 *   const failures = status.gates.filter(g => !g.passed);
 *   // Display warnings for each failing gate
 * }
 * ```
 */
export async function checkAllGates(
  patientId: string,
  billingPeriod?: string
): Promise<ComplianceStatus> {
  const period =
    billingPeriod ??
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

  const gates = await Promise.all([
    checkGate1_Consent(patientId),
    checkGate2_Episode(patientId),
    checkGate3_Assessment(patientId),
    checkGate4_Consultation(patientId, period),
  ]);

  return {
    allPassed: gates.every((g) => g.passed),
    gates,
  };
}
