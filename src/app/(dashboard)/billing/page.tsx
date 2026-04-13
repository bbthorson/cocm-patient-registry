/**
 * Billing dashboard page.
 *
 * Monthly billing overview with CPT code calculations,
 * per-patient billing status, and revenue projections.
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateBillingCode } from "@/lib/billing/thresholds";
import {
  getCurrentBillingPeriod,
  isFirstBillingMonth,
} from "@/lib/billing/period";
import { cn, formatDate } from "@/lib/utils";

interface SearchParams {
  billingPeriod?: string;
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const params = await searchParams;
  const billingPeriod = params.billingPeriod ?? getCurrentBillingPeriod();

  const [year, month] = billingPeriod.split("-").map(Number);
  const periodStart = new Date(year!, (month ?? 1) - 1, 1);
  const periodEnd = new Date(year!, month ?? 1, 0, 23, 59, 59);

  // Fetch active episodes with billing data
  const episodes = await prisma.episode.findMany({
    where: { status: "ACTIVE" },
    include: {
      patient: {
        select: { id: true, firstName: true, lastName: true, mrn: true },
      },
      timeEntries: {
        where: { billingPeriod },
        select: { durationMinutes: true },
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
  const rows = episodes.map((episode) => {
    const totalMinutes = episode.timeEntries.reduce(
      (s, t) => s + t.durationMinutes,
      0
    );
    const isFirst = isFirstBillingMonth(episode.startDate, billingPeriod);
    const billing = calculateBillingCode({
      totalMinutes,
      isFirstMonth: isFirst,
      hasConsultation: episode.consultations.length > 0,
      hasActiveConsent: consentSet.has(episode.patient.id),
      hasActiveEpisode: true,
      hasAssessment: assessmentSet.has(episode.patient.id),
    });

    return {
      patientId: episode.patient.id,
      name: `${episode.patient.lastName}, ${episode.patient.firstName}`,
      mrn: episode.patient.mrn,
      isFirstMonth: isFirst,
      ...billing,
    };
  });

  // Sort: billable patients first, then by minutes desc
  rows.sort((a, b) => {
    if (a.primaryCode && !b.primaryCode) return -1;
    if (!a.primaryCode && b.primaryCode) return 1;
    return b.totalMinutes - a.totalMinutes;
  });

  // Aggregates
  const totalBillable = rows.filter(
    (r) => r.primaryCode && r.complianceCleared
  ).length;
  const totalMinutes = rows.reduce((s, r) => s + r.totalMinutes, 0);
  const totalRevenue = rows.reduce((s, r) => s + r.estimatedReimbursement, 0);
  const missedOpps = rows.filter(
    (r) => r.primaryCode && !r.complianceCleared
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          <p className="text-sm text-gray-500">
            Period: {formatDate(periodStart, { month: "long", year: "numeric" })}
          </p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        <SummaryCard label="Billable Patients" value={totalBillable} />
        <SummaryCard label="Total Minutes" value={totalMinutes} />
        <SummaryCard
          label="Est. Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
        />
        <SummaryCard
          label="Missed (Compliance)"
          value={missedOpps}
          warn={missedOpps > 0}
        />
      </div>

      {/* Patient billing table */}
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Patient</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">MRN</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Minutes</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">CPT Code</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Add-On</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Compliance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Est. $</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Next Threshold</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row) => (
              <tr key={row.patientId} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{row.name}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{row.mrn}</td>
                <td className="px-4 py-3">{row.totalMinutes}</td>
                <td className="px-4 py-3">
                  {row.primaryCode ? (
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                      {row.primaryCode}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-300">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {row.addOnCode ? (
                    <span className="rounded bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700">
                      {row.addOnCode}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-300">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {row.complianceCleared ? (
                    <span className="text-green-600 text-xs">All gates passed</span>
                  ) : (
                    <span className="text-red-500 text-xs" title={row.warnings.join("; ")}>
                      {row.warnings.length} issue{row.warnings.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {row.estimatedReimbursement > 0 ? (
                    <span className="font-medium text-green-700">
                      ${row.estimatedReimbursement}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-300">$0</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {row.nextThresholdDescription ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  warn,
}: {
  label: string;
  value: string | number;
  warn?: boolean;
}) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold",
          warn ? "text-red-600" : "text-gray-900"
        )}
      >
        {value}
      </p>
    </div>
  );
}
