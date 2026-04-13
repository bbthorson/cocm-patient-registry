/**
 * Color-coded badge displaying an assessment score and its severity label.
 *
 * Used in the caseload list and patient detail views.
 * Colors map to clinical severity thresholds.
 */
import { cn } from "@/lib/utils";
import { getSeverityLabel, getSeverityColorClass } from "@/lib/assessments/scoring";

interface ScoreBadgeProps {
  /** Instrument type (PHQ9, GAD7, etc.) */
  instrumentType: string;
  /** Total assessment score */
  score: number;
  /** Show the severity label alongside the score */
  showLabel?: boolean;
  /** Size variant */
  size?: "sm" | "md";
}

/**
 * Renders a score as a color-coded badge.
 *
 * @example
 * ```tsx
 * <ScoreBadge instrumentType="PHQ9" score={14} showLabel />
 * // Renders: "14 — Moderate" in orange
 * ```
 */
export function ScoreBadge({
  instrumentType,
  score,
  showLabel = false,
  size = "sm",
}: ScoreBadgeProps) {
  const severity = getSeverityLabel(instrumentType, score);
  const colorClass = getSeverityColorClass(instrumentType, score);

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        colorClass,
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"
      )}
      title={`${instrumentType}: ${score} — ${severity}`}
    >
      {score}
      {showLabel && <span className="ml-1">{severity}</span>}
    </span>
  );
}
