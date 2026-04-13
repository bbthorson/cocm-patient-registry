/**
 * Summary cards above the caseload table.
 * Shows key metrics at a glance.
 */
import type { CaseloadRow } from "@/lib/caseload/queries";

interface CaseloadSummaryProps {
  caseload: CaseloadRow[];
}

export function CaseloadSummary({ caseload }: CaseloadSummaryProps) {
  const total = caseload.length;
  const needingContact = caseload.filter(
    (r) => (r.daysSinceLastContact ?? 999) >= 14
  ).length;
  const overdueAssessments = caseload.filter((r) =>
    r.riskFlags.some((f) => f.type === "ASSESSMENT_OVERDUE")
  ).length;
  const approachingBilling = caseload.filter((r) =>
    r.riskFlags.some((f) => f.type === "BILLING_AT_RISK")
  ).length;
  const criticalFlags = caseload.filter((r) =>
    r.riskFlags.some((f) => f.severity === "critical")
  ).length;

  const cards = [
    { label: "Active Patients", value: total, color: "text-gray-900" },
    { label: "Needs Contact", value: needingContact, color: needingContact > 0 ? "text-orange-600" : "text-gray-900" },
    { label: "Assessment Overdue", value: overdueAssessments, color: overdueAssessments > 0 ? "text-orange-600" : "text-gray-900" },
    { label: "Billing At Risk", value: approachingBilling, color: approachingBilling > 0 ? "text-yellow-600" : "text-gray-900" },
    { label: "Critical Alerts", value: criticalFlags, color: criticalFlags > 0 ? "text-red-600" : "text-gray-900" },
  ];

  return (
    <div className="grid grid-cols-5 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-lg border bg-white p-4"
        >
          <p className="text-xs font-medium text-gray-500">{card.label}</p>
          <p className={`mt-1 text-2xl font-bold ${card.color}`}>
            {card.value}
          </p>
        </div>
      ))}
    </div>
  );
}
