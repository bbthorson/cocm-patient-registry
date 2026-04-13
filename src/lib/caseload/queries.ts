/**
 * Caseload data aggregation queries.
 *
 * Builds the dense caseload rows shown on the BHCM home screen,
 * aggregating assessment scores, contact dates, billing minutes,
 * and risk flags for each active patient.
 */
import { prisma } from "@/lib/db";
import { differenceInDays } from "date-fns";
import { toBillingPeriod } from "@/lib/utils";
import { computeRiskFlags, type RiskFlag, type RiskFlagInput } from "./risk-flags";

/** A single row in the caseload table */
export interface CaseloadRow {
  patientId: string;
  patientName: string;
  mrn: string;
  episodeId: string;
  episodeStartDate: Date;
  /** Latest PHQ-9 total score, or null if none */
  latestPhq9: number | null;
  /** Last 5 PHQ-9 scores (oldest first) for sparkline */
  phq9Trend: number[];
  /** Latest GAD-7 total score, or null if none */
  latestGad7: number | null;
  /** Last 5 GAD-7 scores (oldest first) for sparkline */
  gad7Trend: number[];
  /** Days since last patient contact */
  daysSinceLastContact: number | null;
  /** Next scheduled contact date */
  nextScheduledContact: Date | null;
  /** Total billing minutes logged this period */
  billingMinutesThisPeriod: number;
  /** Billing threshold for this period (70 first month, 60 subsequent) */
  billingThreshold: number;
  /** Whether this is the first billing month */
  isFirstBillingMonth: boolean;
  /** Active risk flags */
  riskFlags: RiskFlag[];
}

/** Filters for the caseload query */
export interface CaseloadFilters {
  /** Filter by assigned BHCM user ID */
  bhcmId?: string;
  /** Filter by PCP user ID */
  pcpId?: string;
  /** Text search on patient name or MRN */
  search?: string;
  /** Filter to patients with specific risk flags */
  riskFlagTypes?: string[];
  /** Sort field */
  sortBy?: "patientName" | "latestPhq9" | "latestGad7" | "daysSinceLastContact" | "billingMinutes";
  /** Sort direction */
  sortDir?: "asc" | "desc";
}

/**
 * Fetch the full caseload data for the BHCM home screen.
 *
 * Returns all patients with active episodes, enriched with
 * assessment trends, billing minutes, and computed risk flags.
 *
 * @param filters - Optional filters and sort criteria
 * @returns Array of caseload rows ready for display
 */
export async function getCaseloadData(
  filters?: CaseloadFilters
): Promise<CaseloadRow[]> {
  const currentPeriod = toBillingPeriod();
  const now = new Date();

  // Find all active episodes with their patients
  const episodes = await prisma.episode.findMany({
    where: {
      status: "ACTIVE",
      patient: {
        isActive: true,
        ...(filters?.pcpId ? { pcpId: filters.pcpId } : {}),
        ...(filters?.search
          ? {
              OR: [
                { firstName: { contains: filters.search, mode: "insensitive" as const } },
                { lastName: { contains: filters.search, mode: "insensitive" as const } },
                { mrn: { contains: filters.search, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      ...(filters?.bhcmId
        ? {
            careTeamMembers: {
              some: { userId: filters.bhcmId, role: "BHCM" },
            },
          }
        : {}),
    },
    include: {
      patient: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          mrn: true,
        },
      },
      // Last 5 PHQ-9 scores
      assessmentScores: {
        where: { instrumentType: { in: ["PHQ9", "GAD7"] } },
        orderBy: { administeredAt: "desc" },
        take: 10, // 5 per instrument type
        select: {
          instrumentType: true,
          totalScore: true,
          administeredAt: true,
        },
      },
      // Time entries for current billing period
      timeEntries: {
        where: { billingPeriod: currentPeriod },
        select: { durationMinutes: true },
      },
      // Latest consultation this period
      consultations: {
        where: {
          consultationDate: {
            gte: new Date(now.getFullYear(), now.getMonth(), 1),
          },
        },
        take: 1,
        select: { id: true },
      },
    },
  });

  // Fetch last contact dates and PHQ-9 item 9 in parallel
  const patientIds = episodes.map((e) => e.patient.id);

  const [lastContacts, lastAssessments, phq9Item9s, nextContacts] =
    await Promise.all([
      // Last contact per patient
      prisma.patientContact.findMany({
        where: { patientId: { in: patientIds }, successful: true },
        orderBy: { date: "desc" },
        distinct: ["patientId"],
        select: { patientId: true, date: true },
      }),
      // Last assessment date per patient
      prisma.assessmentScore.findMany({
        where: { patientId: { in: patientIds } },
        orderBy: { administeredAt: "desc" },
        distinct: ["patientId"],
        select: { patientId: true, administeredAt: true },
      }),
      // PHQ-9 item 9 from most recent assessment
      prisma.assessmentResponse.findMany({
        where: {
          patientId: { in: patientIds },
          questionNumber: 9,
          assessmentScore: { instrumentType: "PHQ9" },
        },
        orderBy: { assessmentScore: { administeredAt: "desc" } },
        distinct: ["patientId"],
        select: { patientId: true, responseValue: true },
      }),
      // Next scheduled contact
      prisma.patientContact.findMany({
        where: {
          patientId: { in: patientIds },
          nextContactDate: { gte: now },
        },
        orderBy: { nextContactDate: "asc" },
        distinct: ["patientId"],
        select: { patientId: true, nextContactDate: true },
      }),
    ]);

  // Index lookups
  const lastContactMap = new Map(lastContacts.map((c) => [c.patientId, c.date]));
  const lastAssessmentMap = new Map(lastAssessments.map((a) => [a.patientId, a.administeredAt]));
  const phq9Item9Map = new Map(phq9Item9s.map((r) => [r.patientId, r.responseValue]));
  const nextContactMap = new Map(
    nextContacts.map((c) => [c.patientId, c.nextContactDate])
  );

  // Build caseload rows
  const rows: CaseloadRow[] = episodes.map((episode) => {
    const patient = episode.patient;

    // Split scores by instrument
    const phq9Scores = episode.assessmentScores
      .filter((s) => s.instrumentType === "PHQ9")
      .reverse() // oldest first for sparkline
      .slice(-5)
      .map((s) => s.totalScore);

    const gad7Scores = episode.assessmentScores
      .filter((s) => s.instrumentType === "GAD7")
      .reverse()
      .slice(-5)
      .map((s) => s.totalScore);

    const latestPhq9 = phq9Scores.length > 0 ? phq9Scores[phq9Scores.length - 1]! : null;
    const latestGad7 = gad7Scores.length > 0 ? gad7Scores[gad7Scores.length - 1]! : null;

    // Billing minutes
    const billingMinutes = episode.timeEntries.reduce(
      (sum, t) => sum + t.durationMinutes,
      0
    );

    // Is this the first billing month?
    const episodeStartPeriod = toBillingPeriod(episode.startDate);
    const isFirstMonth = episodeStartPeriod === currentPeriod;
    const threshold = isFirstMonth ? 70 : 60;

    // Days remaining in period
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const daysRemaining = differenceInDays(endOfMonth, now);

    // Contact info
    const lastContact = lastContactMap.get(patient.id) ?? null;
    const daysSinceContact = lastContact
      ? differenceInDays(now, lastContact)
      : null;

    // Risk flags
    const riskInput: RiskFlagInput = {
      lastPhq9Item9: phq9Item9Map.get(patient.id) ?? null,
      lastContactDate: lastContact,
      lastAssessmentDate: lastAssessmentMap.get(patient.id) ?? null,
      phq9Trend: phq9Scores,
      gad7Trend: gad7Scores,
      billingMinutesThisPeriod: billingMinutes,
      billingThreshold: threshold,
      daysRemainingInPeriod: daysRemaining,
      hasConsultationThisPeriod: episode.consultations.length > 0,
      daysOnCurrentMedWithoutImprovement: null, // TODO: compute from medication data
    };

    return {
      patientId: patient.id,
      patientName: `${patient.lastName}, ${patient.firstName}`,
      mrn: patient.mrn,
      episodeId: episode.id,
      episodeStartDate: episode.startDate,
      latestPhq9,
      phq9Trend: phq9Scores,
      latestGad7,
      gad7Trend: gad7Scores,
      daysSinceLastContact: daysSinceContact,
      nextScheduledContact: nextContactMap.get(patient.id) ?? null,
      billingMinutesThisPeriod: billingMinutes,
      billingThreshold: threshold,
      isFirstBillingMonth: isFirstMonth,
      riskFlags: computeRiskFlags(riskInput),
    };
  });

  // Apply sorting
  const sortBy = filters?.sortBy ?? "patientName";
  const sortDir = filters?.sortDir ?? "asc";
  const mult = sortDir === "asc" ? 1 : -1;

  rows.sort((a, b) => {
    switch (sortBy) {
      case "latestPhq9":
        return mult * ((a.latestPhq9 ?? -1) - (b.latestPhq9 ?? -1));
      case "latestGad7":
        return mult * ((a.latestGad7 ?? -1) - (b.latestGad7 ?? -1));
      case "daysSinceLastContact":
        return mult * ((a.daysSinceLastContact ?? 999) - (b.daysSinceLastContact ?? 999));
      case "billingMinutes":
        return mult * (a.billingMinutesThisPeriod - b.billingMinutesThisPeriod);
      default:
        return mult * a.patientName.localeCompare(b.patientName);
    }
  });

  // Post-filter by risk flags if specified
  if (filters?.riskFlagTypes && filters.riskFlagTypes.length > 0) {
    return rows.filter((row) =>
      row.riskFlags.some((f) => filters.riskFlagTypes!.includes(f.type))
    );
  }

  return rows;
}
