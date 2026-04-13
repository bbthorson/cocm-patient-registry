/**
 * Compact sparkline chart showing assessment score trends.
 *
 * Used in the caseload list to show score trajectories at a glance.
 * Uses SVG directly for minimal bundle size (no chart library needed).
 */

interface ScoreSparklineProps {
  /** Array of scores, oldest first */
  scores: number[];
  /** Maximum possible score for the instrument */
  maxScore: number;
  /** Width in pixels */
  width?: number;
  /** Height in pixels */
  height?: number;
  /** Line color */
  color?: string;
}

/**
 * Renders a tiny inline line chart of score history.
 *
 * @example
 * ```tsx
 * <ScoreSparkline scores={[18, 16, 14, 11, 8]} maxScore={27} />
 * ```
 */
export function ScoreSparkline({
  scores,
  maxScore,
  width = 60,
  height = 24,
  color = "#3b82f6",
}: ScoreSparklineProps) {
  if (scores.length < 2) {
    return <span className="text-xs text-gray-400">—</span>;
  }

  const padding = 2;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  // Build SVG path
  const points = scores.map((score, i) => {
    const x = padding + (i / (scores.length - 1)) * chartWidth;
    const y = padding + (1 - score / maxScore) * chartHeight;
    return { x, y };
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  // Determine trend direction for color
  const first = scores[0]!;
  const last = scores[scores.length - 1]!;
  const trendColor = last < first ? "#22c55e" : last > first ? "#ef4444" : color;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="inline-block"
      aria-label={`Score trend: ${scores.join(", ")}`}
    >
      <path
        d={pathD}
        fill="none"
        stroke={trendColor}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dot on the most recent score */}
      <circle
        cx={points[points.length - 1]!.x}
        cy={points[points.length - 1]!.y}
        r={2}
        fill={trendColor}
      />
    </svg>
  );
}
