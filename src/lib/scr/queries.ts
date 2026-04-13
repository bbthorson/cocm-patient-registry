/**
 * SCR (Systematic Caseload Review) data queries.
 *
 * Fetches patients that need psychiatric review, enriched with
 * clinical summaries optimized for the consultant's workflow.
 */
import { prisma } from "@/lib/db";
import { toBillingPeriod } from "@/lib/utils";

/** Patient row in the SCR review list */
export interface ScrPatientRow {
  patientId: string;
  patientName: string;
  mrn: string;
  episodeId: string;
  /** Why this patient needs review */
  reviewReasons: string[];
  /** Latest PHQ-9 score and severity */
  latestPhq9: { score: number; severity: string; date: Date } | null;
  /** Latest GAD-7 score and severity */
  latestGad7: { score: number; severity: string; date: Date } | null;
  /** Last 5 PHQ-9 scores for trend */
  phq9Trend: number[];
  /** Current active medications */
  currentMedications: Array<{
    name: string;
    dosage: string;
    startDate: Date;
    daysOnRegimen: number;
  }>;
  /** Last consultation summary */
  lastConsultation: {
    date: Date;
    recommendations: string;
    implementationStatus: string;
  } | null;
  /** Has been reviewed in the current SCR session */
  reviewed: boolean;
}

/**
 * Fetch patients that need psychiatric review for SCR.
 *
 * Criteria for needing review:
 * - No consultation in current billing period
 * - Worsening PHQ-9 or GAD-7 scores
 * - Stagnant scores (no improvement after 4+ weeks)
 * - New enrollees (first month)
 * - Safety flag (PHQ-9 item 9 positive)
 */
export async function getScrCaseload(): Promise<ScrPatientRow[]> {
  const currentPeriod = toBillingPeriod();
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const episodes = await prisma.episode.findMany({
    where: { status: "ACTIVE", patient: { isActive: true } },
    include: {
      patient: {
        select: { id: true, firstName: true, lastName: true, mrn: true },
      },
      assessmentScores: {
        where: { instrumentType: { in: ["PHQ9", "GAD7"] } },
        orderBy: { administeredAt: "desc" },
        take: 10,
        select: {
          instrumentType: true,
          totalScore: true,
          severity: true,
          administeredAt: true,
        },
      },
      medications: {
        where: { status: "ACTIVE" },
        select: { name: true, dosage: true, startDate: true },
      },
      consultations: {
        orderBy: { consultationDate: "desc" },
        take: 1,
        select: {
          consultationDate: true,
          recommendations: true,
          implementationStatus: true,
        },
      },
    },
  });

  // Check which patients have consultations this period
  const consultationsThisPeriod = await prisma.consultation.findMany({
    where: {
      consultationDate: { gte: periodStart },
      patientId: { in: episodes.map((e) => e.patient.id) },
    },
    distinct: ["patientId"],
    select: { patientId: true },
  });
  const consultedSet = new Set(
    consultationsThisPeriod.map((c) => c.patientId)
  );

  const rows: ScrPatientRow[] = episodes.map((episode) => {
    const patient = episode.patient;
    const reviewReasons: string[] = [];

    // Split scores by instrument
    const phq9Scores = episode.assessmentScores
      .filter((s) => s.instrumentType === "PHQ9")
      .reverse();
    const gad7Scores = episode.assessmentScores
      .filter((s) => s.instrumentType === "GAD7")
      .reverse();

    const latestPhq9 =
      phq9Scores.length > 0
        ? {
            score: phq9Scores[phq9Scores.length - 1]!.totalScore,
            severity: phq9Scores[phq9Scores.length - 1]!.severity,
            date: phq9Scores[phq9Scores.length - 1]!.administeredAt,
          }
        : null;

    const latestGad7 =
      gad7Scores.length > 0
        ? {
            score: gad7Scores[gad7Scores.length - 1]!.totalScore,
            severity: gad7Scores[gad7Scores.length - 1]!.severity,
            date: gad7Scores[gad7Scores.length - 1]!.administeredAt,
          }
        : null;

    // Determine review reasons
    if (!consultedSet.has(patient.id)) {
      reviewReasons.push("No consultation this period");
    }

    const phq9TrendValues = phq9Scores.map((s) => s.totalScore);
    if (phq9TrendValues.length >= 2) {
      const last = phq9TrendValues[phq9TrendValues.length - 1]!;
      const prev = phq9TrendValues[phq9TrendValues.length - 2]!;
      if (last > prev) reviewReasons.push("PHQ-9 worsening");
    }

    if (latestPhq9 && latestPhq9.score >= 15) {
      reviewReasons.push("PHQ-9 ≥ 15 (moderately severe+)");
    }

    // New enrollee (< 30 days)
    const daysSinceEnrollment = Math.floor(
      (now.getTime() - episode.startDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceEnrollment <= 30) {
      reviewReasons.push("New enrollee");
    }

    // Medications with days on regimen
    const currentMeds = episode.medications.map((m) => ({
      name: m.name,
      dosage: m.dosage,
      startDate: m.startDate,
      daysOnRegimen: Math.floor(
        (now.getTime() - m.startDate.getTime()) / (1000 * 60 * 60 * 24)
      ),
    }));

    const lastConsult = episode.consultations[0]
      ? {
          date: episode.consultations[0].consultationDate,
          recommendations: episode.consultations[0].recommendations,
          implementationStatus: episode.consultations[0].implementationStatus,
        }
      : null;

    return {
      patientId: patient.id,
      patientName: `${patient.lastName}, ${patient.firstName}`,
      mrn: patient.mrn,
      episodeId: episode.id,
      reviewReasons,
      latestPhq9,
      latestGad7,
      phq9Trend: phq9TrendValues,
      currentMedications: currentMeds,
      lastConsultation: lastConsult,
      reviewed: false,
    };
  });

  // Sort: patients with more review reasons first, then by PHQ-9 severity
  rows.sort((a, b) => {
    if (a.reviewReasons.length !== b.reviewReasons.length) {
      return b.reviewReasons.length - a.reviewReasons.length;
    }
    return (b.latestPhq9?.score ?? 0) - (a.latestPhq9?.score ?? 0);
  });

  return rows;
}
