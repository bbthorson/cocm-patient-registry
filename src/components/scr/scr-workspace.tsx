/**
 * SCR two-panel workspace.
 *
 * Left panel: patient list with review reasons and key metrics.
 * Right panel: selected patient's clinical summary + consultation form.
 */
"use client";

import { useState } from "react";
import { cn, formatDate } from "@/lib/utils";
import { ScoreBadge } from "@/components/assessments/score-badge";
import { ScoreSparkline } from "@/components/assessments/score-sparkline";
import type { ScrPatientRow } from "@/lib/scr/queries";

interface ScrWorkspaceProps {
  patients: ScrPatientRow[];
  currentUserId: string;
  userRole: string;
}

export function ScrWorkspace({
  patients,
  currentUserId,
  userRole,
}: ScrWorkspaceProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    patients[0]?.patientId ?? null
  );
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);

  const selected = patients.find((p) => p.patientId === selectedId);

  function markReviewed(patientId: string) {
    setReviewedIds((prev) => new Set(prev).add(patientId));
  }

  async function handleSubmitConsultation(
    patientId: string,
    episodeId: string,
    recommendations: string,
    followUpPlan: string
  ) {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/patients/${patientId}/consultations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          episodeId,
          recommendations,
          followUpPlan: followUpPlan || undefined,
        }),
      });
      const result = await res.json();
      if (result.success) {
        markReviewed(patientId);
        // Move to next patient
        const currentIdx = patients.findIndex(
          (p) => p.patientId === patientId
        );
        const nextUnreviewed = patients.find(
          (p, i) => i > currentIdx && !reviewedIds.has(p.patientId)
        );
        if (nextUnreviewed) setSelectedId(nextUnreviewed.patientId);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex gap-4" style={{ height: "calc(100vh - 200px)" }}>
      {/* Left panel: patient list */}
      <div className="w-96 flex-shrink-0 overflow-y-auto rounded-lg border bg-white">
        <div className="sticky top-0 border-b bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500">
          {reviewedIds.size} of {patients.length} reviewed
        </div>
        {patients.map((patient) => {
          const isSelected = patient.patientId === selectedId;
          const isReviewed = reviewedIds.has(patient.patientId);

          return (
            <button
              key={patient.patientId}
              onClick={() => setSelectedId(patient.patientId)}
              className={cn(
                "w-full border-b px-4 py-3 text-left transition-colors",
                isSelected ? "bg-blue-50" : "hover:bg-gray-50",
                isReviewed && "opacity-60"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">
                  {isReviewed && "✓ "}
                  {patient.patientName}
                </span>
                <span className="text-xs text-gray-400">{patient.mrn}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                {patient.latestPhq9 && (
                  <ScoreBadge
                    instrumentType="PHQ9"
                    score={patient.latestPhq9.score}
                  />
                )}
                {patient.latestGad7 && (
                  <ScoreBadge
                    instrumentType="GAD7"
                    score={patient.latestGad7.score}
                  />
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {patient.reviewReasons.map((reason) => (
                  <span
                    key={reason}
                    className="rounded bg-yellow-50 px-1.5 py-0.5 text-[10px] text-yellow-700"
                  >
                    {reason}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Right panel: detail + consultation form */}
      <div className="flex-1 overflow-y-auto rounded-lg border bg-white p-6">
        {selected ? (
          <div className="space-y-6">
            {/* Header */}
            <div>
              <h2 className="text-xl font-bold">{selected.patientName}</h2>
              <p className="text-sm text-gray-500">MRN: {selected.mrn}</p>
            </div>

            {/* Scores + trend */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border p-4">
                <p className="text-xs font-medium text-gray-500">PHQ-9</p>
                {selected.latestPhq9 ? (
                  <div className="mt-1 flex items-center gap-3">
                    <ScoreBadge
                      instrumentType="PHQ9"
                      score={selected.latestPhq9.score}
                      showLabel
                      size="md"
                    />
                    <ScoreSparkline
                      scores={selected.phq9Trend}
                      maxScore={27}
                      width={80}
                      height={30}
                    />
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-gray-400">No data</p>
                )}
              </div>
              <div className="rounded-lg border p-4">
                <p className="text-xs font-medium text-gray-500">GAD-7</p>
                {selected.latestGad7 ? (
                  <ScoreBadge
                    instrumentType="GAD7"
                    score={selected.latestGad7.score}
                    showLabel
                    size="md"
                  />
                ) : (
                  <p className="mt-1 text-sm text-gray-400">No data</p>
                )}
              </div>
            </div>

            {/* Current medications */}
            <div>
              <h3 className="text-sm font-medium text-gray-900">
                Current Medications
              </h3>
              {selected.currentMedications.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {selected.currentMedications.map((med, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm"
                    >
                      <span>
                        {med.name} {med.dosage}
                      </span>
                      <span className="text-xs text-gray-400">
                        {med.daysOnRegimen}d on regimen
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-sm text-gray-400">No active medications</p>
              )}
            </div>

            {/* Last consultation */}
            {selected.lastConsultation && (
              <div>
                <h3 className="text-sm font-medium text-gray-900">
                  Last Consultation ({formatDate(selected.lastConsultation.date)})
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  {selected.lastConsultation.recommendations}
                </p>
                <span
                  className={cn(
                    "mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                    selected.lastConsultation.implementationStatus ===
                      "IMPLEMENTED"
                      ? "bg-green-50 text-green-700"
                      : "bg-yellow-50 text-yellow-700"
                  )}
                >
                  {selected.lastConsultation.implementationStatus}
                </span>
              </div>
            )}

            {/* Consultation form */}
            {(userRole === "PSYCHIATRIC_CONSULTANT" || userRole === "ADMIN") && (
              <ConsultationForm
                patientId={selected.patientId}
                episodeId={selected.episodeId}
                onSubmit={handleSubmitConsultation}
                submitting={submitting}
                isReviewed={reviewedIds.has(selected.patientId)}
              />
            )}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-gray-400">
            Select a patient to review
          </div>
        )}
      </div>
    </div>
  );
}

/** Inline consultation form for the SCR panel */
function ConsultationForm({
  patientId,
  episodeId,
  onSubmit,
  submitting,
  isReviewed,
}: {
  patientId: string;
  episodeId: string;
  onSubmit: (
    patientId: string,
    episodeId: string,
    recommendations: string,
    followUpPlan: string
  ) => Promise<void>;
  submitting: boolean;
  isReviewed: boolean;
}) {
  const [recommendations, setRecommendations] = useState("");
  const [followUpPlan, setFollowUpPlan] = useState("");

  if (isReviewed) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
        Consultation documented for this patient.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h3 className="text-sm font-medium text-gray-900">
        Document Consultation
      </h3>
      <div>
        <label className="block text-xs font-medium text-gray-500">
          Recommendations
        </label>
        <textarea
          value={recommendations}
          onChange={(e) => setRecommendations(e.target.value)}
          rows={4}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="Document medication changes, diagnostic considerations, treatment adjustments..."
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500">
          Follow-up Plan
        </label>
        <input
          value={followUpPlan}
          onChange={(e) => setFollowUpPlan(e.target.value)}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="e.g., Reassess in 2 weeks, increase dose if tolerated"
        />
      </div>
      <button
        onClick={() =>
          onSubmit(patientId, episodeId, recommendations, followUpPlan)
        }
        disabled={!recommendations.trim() || submitting}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Save Consultation"}
      </button>
    </div>
  );
}
