/**
 * Compact risk flag badges for the caseload table.
 * Each flag is a small colored pill with a short label and tooltip.
 */
import { cn } from "@/lib/utils";
import type { RiskFlag } from "@/lib/caseload/risk-flags";

interface RiskFlagBadgesProps {
  flags: RiskFlag[];
}

const SEVERITY_STYLES = {
  critical: "bg-red-100 text-red-700 border-red-200",
  warning: "bg-yellow-50 text-yellow-700 border-yellow-200",
  info: "bg-gray-100 text-gray-500 border-gray-200",
};

export function RiskFlagBadges({ flags }: RiskFlagBadgesProps) {
  if (flags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {flags.map((flag) => (
        <span
          key={flag.type}
          className={cn(
            "rounded border px-1.5 py-0.5 text-[10px] font-medium leading-tight",
            SEVERITY_STYLES[flag.severity]
          )}
          title={flag.description}
        >
          {flag.label}
        </span>
      ))}
    </div>
  );
}
