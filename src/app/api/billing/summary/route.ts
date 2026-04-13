/**
 * API route for the billing summary.
 *
 * GET /api/billing/summary?billingPeriod=YYYY-MM
 *
 * Returns per-patient billing status for the specified period,
 * including CPT code calculations and compliance gate checks.
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateBillingCode } from "@/lib/billing/thresholds";
import { getCurrentBillingPeriod, isFirstBillingMonth } from "@/lib/billing/period";
import {
  successResponse,
  handleApiError,
  unauthorized,
} from "@/lib/api-helpers";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { searchParams } = new URL(request.url);
    const billingPeriod = searchParams.get("billingPeriod") ?? getCurrentBillingPeriod();

    // Parse period for date range
    const [year, month] = billingPeriod.split("-").map(Number);
    if (!year || !month) {
      return successResponse({ error: "Invalid billing period format" });
    }
    const periodStart = new Date(year, month - 1, 1);
    const periodEnd = new Date(year, month, 0, 23, 59, 59);

    // Get all active episodes with their patients
    const episodes = await prisma.episode.findMany({
      where: { status: "ACTIVE" },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, mrn: true },
        },
        timeEntries: {
          where: { billingPeriod },
          select: { durationMinutes: true, activityType: true },
        },
        consultations: {
          where: {
            consultationDate: { gte: periodStart, lte: periodEnd },
          },
          take: 1,
          select: { id: true },
        },
      },
    });

    // Check consent and assessment for each patient
    const patientIds = episodes.map((e) => e.patient.id);

    const [consents, assessments] = await Promise.all([
      prisma.consent.findMany({
        where: { patientId: { in: patientIds }, status: "ACTIVE" },
        distinct: ["patientId"],
        select: { patientId: true },
      }),
      prisma.assessmentScore.findMany({
        where: { patientId: { in: patientIds } },
        distinct: ["patientId"],
        select: { patientId: true },
      }),
    ]);

    const consentSet = new Set(consents.map((c) => c.patientId));
    const assessmentSet = new Set(assessments.map((a) => a.patientId));

    // Calculate billing for each patient
    const patientBilling = episodes.map((episode) => {
      const totalMinutes = episode.timeEntries.reduce(
        (sum, t) => sum + t.durationMinutes,
        0
      );
      const isFirst = isFirstBillingMonth(episode.startDate, billingPeriod);

      const billingResult = calculateBillingCode({
        totalMinutes,
        isFirstMonth: isFirst,
        hasConsultation: episode.consultations.length > 0,
        hasActiveConsent: consentSet.has(episode.patient.id),
        hasActiveEpisode: true,
        hasAssessment: assessmentSet.has(episode.patient.id),
      });

      return {
        patientId: episode.patient.id,
        patientName: `${episode.patient.lastName}, ${episode.patient.firstName}`,
        mrn: episode.patient.mrn,
        ...billingResult,
      };
    });

    // Aggregate totals
    const totalBillable = patientBilling.filter(
      (p) => p.primaryCode && p.complianceCleared
    ).length;
    const totalMinutesLogged = patientBilling.reduce(
      (s, p) => s + p.totalMinutes,
      0
    );
    const totalEstimatedRevenue = patientBilling.reduce(
      (s, p) => s + p.estimatedReimbursement,
      0
    );

    return successResponse({
      billingPeriod,
      summary: {
        totalPatients: patientBilling.length,
        totalBillable,
        totalMinutesLogged,
        totalEstimatedRevenue,
      },
      patients: patientBilling,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
