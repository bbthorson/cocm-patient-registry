/**
 * Assessment form component for administering validated instruments.
 *
 * Renders the appropriate questions and response options for any instrument type.
 * Highlights safety items (e.g., PHQ-9 item 9) with visual alerts.
 * Auto-scores on completion and displays the result.
 */
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { getInstrument, type AssessmentInstrument } from "@/lib/assessments/instruments";
import { scoreAssessment, type ScoredAssessment } from "@/lib/assessments/scoring";
import { ScoreBadge } from "./score-badge";

interface AssessmentFormProps {
  /** Instrument type to render */
  instrumentType: string;
  /** Patient ID for submission */
  patientId: string;
  /** Episode ID for submission */
  episodeId: string;
  /** Called when the assessment is successfully submitted */
  onSubmit: (data: {
    instrumentType: string;
    responses: number[];
    scored: ScoredAssessment;
  }) => Promise<void>;
  /** Called when the form is cancelled */
  onCancel?: () => void;
}

export function AssessmentForm({
  instrumentType,
  patientId,
  episodeId,
  onSubmit,
  onCancel,
}: AssessmentFormProps) {
  const instrument = getInstrument(instrumentType);
  const [responses, setResponses] = useState<(number | null)[]>(
    new Array(instrument.questions.length).fill(null)
  );
  const [scored, setScored] = useState<ScoredAssessment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const allAnswered = responses.every((r) => r !== null);

  function handleResponse(questionIndex: number, value: number) {
    const newResponses = [...responses];
    newResponses[questionIndex] = value;
    setResponses(newResponses);

    // Auto-score when all questions answered
    if (newResponses.every((r) => r !== null)) {
      const result = scoreAssessment(
        instrumentType,
        newResponses as number[]
      );
      setScored(result);
    } else {
      setScored(null);
    }
  }

  async function handleSubmit() {
    if (!allAnswered || !scored) return;

    setSubmitting(true);
    setError("");

    try {
      await onSubmit({
        instrumentType,
        responses: responses as number[],
        scored,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save assessment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold">{instrument.name}</h3>
        <p className="text-sm text-gray-500">
          Over the last 2 weeks, how often have you been bothered by the
          following problems?
        </p>
      </div>

      {/* Questions */}
      <div className="space-y-4">
        {instrument.questions.map((question, index) => (
          <QuestionRow
            key={question.number}
            question={question}
            instrument={instrument}
            value={responses[index] ?? null}
            onChange={(value) => handleResponse(index, value)}
          />
        ))}
      </div>

      {/* Safety alerts */}
      {scored?.hasSafetyAlert && (
        <div className="rounded-md border-2 border-red-300 bg-red-50 p-4">
          <h4 className="font-semibold text-red-800">Safety Alert</h4>
          {scored.safetyAlerts.map((alert) => (
            <p key={alert.questionNumber} className="mt-1 text-sm text-red-700">
              Question {alert.questionNumber}: Patient endorsed &ldquo;
              {alert.responseText}&rdquo; — {alert.questionText}
            </p>
          ))}
          <p className="mt-2 text-sm font-medium text-red-800">
            Follow your clinic&apos;s safety protocol immediately.
          </p>
        </div>
      )}

      {/* Score result */}
      {scored && (
        <div className="rounded-md border bg-gray-50 p-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Score</p>
              <p className="text-2xl font-bold">
                {scored.totalScore}
                <span className="text-sm font-normal text-gray-400">
                  /{scored.maxScore}
                </span>
              </p>
            </div>
            <ScoreBadge
              instrumentType={instrumentType}
              score={scored.totalScore}
              showLabel
              size="md"
            />
            {scored.isPositiveScreen !== null && (
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-sm font-medium",
                  scored.isPositiveScreen
                    ? "bg-red-100 text-red-700"
                    : "bg-green-100 text-green-700"
                )}
              >
                {scored.isPositiveScreen ? "Positive Screen" : "Negative Screen"}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!allAnswered || submitting}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? "Saving..." : "Save Assessment"}
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// Internal Components
// =============================================================================

function QuestionRow({
  question,
  instrument,
  value,
  onChange,
}: {
  question: AssessmentInstrument["questions"][number];
  instrument: AssessmentInstrument;
  value: number | null;
  onChange: (value: number) => void;
}) {
  const isSafety = question.isSafetyItem;
  const isAlerted =
    isSafety &&
    value !== null &&
    question.alertThreshold !== undefined &&
    value >= question.alertThreshold;

  return (
    <div
      className={cn(
        "rounded-md border p-3",
        isAlerted ? "border-red-300 bg-red-50" : "border-gray-200"
      )}
    >
      <p className="mb-2 text-sm font-medium text-gray-700">
        {question.number}. {question.text}
        {isSafety && (
          <span className="ml-2 text-xs font-normal text-red-500">
            (safety item)
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        {question.responseOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md border px-3 py-1.5 text-xs transition-colors",
              value === option.value
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-gray-200 text-gray-600 hover:bg-gray-50"
            )}
          >
            <span className="font-medium">{option.value}</span>
            <span className="ml-1 text-gray-400">— {option.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
