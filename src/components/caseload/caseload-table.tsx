/**
 * Dense caseload data table — the core BHCM interface.
 *
 * Sortable columns, sparkline trends, billing progress bars, and risk flag icons.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ScoreBadge } from "@/components/assessments/score-badge";
import { ScoreSparkline } from "@/components/assessments/score-sparkline";
import { RiskFlagBadges } from "./risk-flag-badges";
import type { CaseloadRow } from "@/lib/caseload/queries";

interface CaseloadTableProps {
  rows: CaseloadRow[];
  currentSort: string;
  currentDir: string;
}

/** Sortable column header — links to the same page with updated sort params */
function SortHeader({
  label,
  field,
  currentSort,
  currentDir,
}: {
  label: string;
  field: string;
  currentSort: string;
  currentDir: string;
}) {
  const isActive = currentSort === field;
  const nextDir = isActive && currentDir === "asc" ? "desc" : "asc";
  const arrow = isActive ? (currentDir === "asc" ? " ↑" : " ↓") : "";

  return (
    <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">
      <Link
        href={`/caseload?sortBy=${field}&sortDir=${nextDir}`}
        className="hover:text-gray-700"
      >
        {label}
        {arrow}
      </Link>
    </th>
  );
}

export function CaseloadTable({
  rows,
  currentSort,
  currentDir,
}: CaseloadTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border bg-white p-12 text-center text-gray-400">
        No active patients match the current filters
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <SortHeader label="Patient" field="patientName" currentSort={currentSort} currentDir={currentDir} />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">MRN</th>
            <SortHeader label="PHQ-9" field="latestPhq9" currentSort={currentSort} currentDir={currentDir} />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">Trend</th>
            <SortHeader label="GAD-7" field="latestGad7" currentSort={currentSort} currentDir={currentDir} />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">Trend</th>
            <SortHeader label="Last Contact" field="daysSinceLastContact" currentSort={currentSort} currentDir={currentDir} />
            <SortHeader label="Billing Min" field="billingMinutes" currentSort={currentSort} currentDir={currentDir} />
            <th className="px-3 py-3 text-left text-xs font-medium text-gray-500">Flags</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.patientId} className="hover:bg-gray-50">
              {/* Patient name */}
              <td className="px-3 py-2.5">
                <Link
                  href={`/patients/${row.patientId}`}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {row.patientName}
                </Link>
              </td>

              {/* MRN */}
              <td className="px-3 py-2.5 text-gray-400 text-xs">
                {row.mrn}
              </td>

              {/* PHQ-9 score */}
              <td className="px-3 py-2.5">
                {row.latestPhq9 !== null ? (
                  <ScoreBadge instrumentType="PHQ9" score={row.latestPhq9} />
                ) : (
                  <span className="text-xs text-gray-300">—</span>
                )}
              </td>

              {/* PHQ-9 sparkline */}
              <td className="px-3 py-2.5">
                <ScoreSparkline scores={row.phq9Trend} maxScore={27} />
              </td>

              {/* GAD-7 score */}
              <td className="px-3 py-2.5">
                {row.latestGad7 !== null ? (
                  <ScoreBadge instrumentType="GAD7" score={row.latestGad7} />
                ) : (
                  <span className="text-xs text-gray-300">—</span>
                )}
              </td>

              {/* GAD-7 sparkline */}
              <td className="px-3 py-2.5">
                <ScoreSparkline scores={row.gad7Trend} maxScore={21} />
              </td>

              {/* Days since last contact */}
              <td className="px-3 py-2.5">
                <DaysSinceContact days={row.daysSinceLastContact} />
              </td>

              {/* Billing minutes */}
              <td className="px-3 py-2.5">
                <BillingProgress
                  minutes={row.billingMinutesThisPeriod}
                  threshold={row.billingThreshold}
                />
              </td>

              {/* Risk flags */}
              <td className="px-3 py-2.5">
                <RiskFlagBadges flags={row.riskFlags} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Color-coded days since last contact */
function DaysSinceContact({ days }: { days: number | null }) {
  if (days === null) {
    return <span className="text-xs text-gray-300">—</span>;
  }

  return (
    <span
      className={cn(
        "text-xs font-medium",
        days >= 28
          ? "text-red-600"
          : days >= 14
            ? "text-orange-500"
            : days >= 7
              ? "text-yellow-600"
              : "text-gray-500"
      )}
    >
      {days}d
    </span>
  );
}

/** Mini progress bar for billing minutes */
function BillingProgress({
  minutes,
  threshold,
}: {
  minutes: number;
  threshold: number;
}) {
  const pct = Math.min(100, Math.round((minutes / threshold) * 100));
  const met = minutes >= threshold;

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 rounded-full bg-gray-100">
        <div
          className={cn(
            "h-1.5 rounded-full",
            met ? "bg-green-500" : pct >= 70 ? "bg-blue-500" : "bg-gray-300"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-500">
        {minutes}/{threshold}
      </span>
    </div>
  );
}
