/**
 * Compliance gate indicator badges.
 *
 * Shows the pass/fail status of each CMS compliance gate
 * as compact indicators with tooltips.
 */
import { cn } from "@/lib/utils";
import type { ComplianceStatus } from "@/lib/compliance/gates";

const GATE_LABELS: Record<string, string> = {
  GATE_1_CONSENT: "Consent",
  GATE_2_EPISODE: "Enrollment",
  GATE_3_ASSESSMENT: "Assessment",
  GATE_4_CONSULTATION: "Consultation",
};

interface ComplianceIndicatorsProps {
  compliance: ComplianceStatus;
}

export function ComplianceIndicators({ compliance }: ComplianceIndicatorsProps) {
  return (
    <div className="flex items-center gap-2">
      {compliance.gates.map((gate) => (
        <div
          key={gate.gate}
          className={cn(
            "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
            gate.passed
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          )}
          title={gate.message}
        >
          <span>{gate.passed ? "✓" : "✗"}</span>
          <span>{GATE_LABELS[gate.gate] ?? gate.gate}</span>
        </div>
      ))}
    </div>
  );
}
