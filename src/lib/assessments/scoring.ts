/**
 * Assessment scoring engine for CoCM validated instruments.
 *
 * Scores assessments using ScoringConfig from FHIR Questionnaire definitions.
 * All functions are pure (no side effects) and fully unit-testable.
 *
 * Can score from:
 * 1. A ScoringConfig object (when loaded from DB/FHIR Questionnaire)
 * 2. An instrument type string (falls back to hardcoded config for convenience)
 */
import type { ScoringConfig } from "./fhir-questionnaires";
import { ALL_QUESTIONNAIRES } from "./fhir-questionnaires";

/** Result of scoring an assessment */
export interface ScoredAssessment {
  instrumentType: string;
  totalScore: number;
  maxScore: number;
  severity: string;
  severityColorClass: string;
  loincCode: string;
  /** Whether a safety alert was triggered (e.g., PHQ-9 item 9 > 0) */
  hasSafetyAlert: boolean;
  /** Details of any triggered safety alerts */
  safetyAlerts: SafetyAlert[];
  /** Whether this is a positive screen (for screener instruments) */
  isPositiveScreen: boolean | null;
  /** Whether the score indicates remission (for full instruments) */
  isInRemission: boolean | null;
}

/** Safety alert from an assessment item */
export interface SafetyAlert {
  questionNumber: number;
  questionText: string;
  responseValue: number;
  responseText: string;
  alertLevel: "warning" | "critical";
}

/**
 * Look up the ScoringConfig for an instrument type.
 * Falls back to the hardcoded definitions.
 */
function getScoringConfig(instrumentType: string): ScoringConfig {
  const entry = ALL_QUESTIONNAIRES[instrumentType as keyof typeof ALL_QUESTIONNAIRES];
  if (!entry) throw new Error(`Unknown instrument type: ${instrumentType}`);
  return entry.scoringConfig;
}

/**
 * Look up the FHIR Questionnaire items for an instrument type.
 */
function getQuestionnaireItems(instrumentType: string): Array<{
  linkId: string;
  text: string;
  type: string;
  answerOption?: Array<{ valueCoding: { code: string; display: string } }>;
}> {
  const entry = ALL_QUESTIONNAIRES[instrumentType as keyof typeof ALL_QUESTIONNAIRES];
  if (!entry) throw new Error(`Unknown instrument type: ${instrumentType}`);
  return entry.fhirResource.item;
}

/**
 * Score an assessment from individual item responses.
 *
 * @param instrumentType - Type of instrument (PHQ9, GAD7, etc.)
 * @param responses - Array of numeric response values, in question order
 * @param config - Optional ScoringConfig override (if loaded from DB)
 * @returns Complete scored assessment with severity, alerts, and clinical flags
 * @throws Error if response count doesn't match question count
 *
 * @example
 * ```ts
 * const result = scoreAssessment("PHQ9", [2, 3, 1, 2, 0, 1, 2, 1, 0]);
 * // result.totalScore === 12
 * // result.severity === "Moderate"
 * ```
 */
export function scoreAssessment(
  instrumentType: string,
  responses: number[],
  config?: ScoringConfig
): ScoredAssessment {
  const scoring = config ?? getScoringConfig(instrumentType);
  const items = getQuestionnaireItems(instrumentType);

  // Validate response count
  if (responses.length !== items.length) {
    throw new Error(
      `Expected ${items.length} responses for ${instrumentType}, got ${responses.length}`
    );
  }

  // Calculate total score based on method
  const totalScore =
    scoring.method === "triage-level"
      ? scoreTriage(responses)
      : responses.reduce((sum, val) => sum + val, 0);

  // Determine severity
  const severity = getSeverityFromConfig(scoring, totalScore);
  const colorClass = getColorClassFromConfig(scoring, totalScore);

  // Check for safety alerts
  const safetyAlerts = checkSafetyAlerts(scoring, items, responses);

  // Determine clinical flags
  const isPositiveScreen =
    scoring.positiveScreenThreshold !== null
      ? totalScore >= scoring.positiveScreenThreshold
      : null;

  const isInRemission =
    scoring.remissionThreshold !== null
      ? totalScore <= scoring.remissionThreshold
      : null;

  return {
    instrumentType,
    totalScore,
    maxScore: scoring.maxScore,
    severity,
    severityColorClass: colorClass,
    loincCode: scoring.totalLoincCode,
    hasSafetyAlert: safetyAlerts.length > 0,
    safetyAlerts,
    isPositiveScreen,
    isInRemission,
  };
}

/**
 * Get the severity label for a given score using a ScoringConfig.
 */
export function getSeverityLabel(instrumentType: string, score: number): string {
  const config = getScoringConfig(instrumentType);
  return getSeverityFromConfig(config, score);
}

/**
 * Get the CSS color class for a severity level.
 */
export function getSeverityColorClass(instrumentType: string, score: number): string {
  const config = getScoringConfig(instrumentType);
  return getColorClassFromConfig(config, score);
}

/**
 * Determine if a screening instrument result is positive.
 */
export function isScreenPositive(instrumentType: string, score: number): boolean | null {
  const config = getScoringConfig(instrumentType);
  if (config.positiveScreenThreshold === null) return null;
  return score >= config.positiveScreenThreshold;
}

/**
 * Calculate the score change between two assessments.
 */
export function calculateScoreChange(
  currentScore: number,
  previousScore: number
): {
  absoluteChange: number;
  percentChange: number;
  direction: "improved" | "worsened" | "unchanged";
} {
  const absoluteChange = currentScore - previousScore;
  const percentChange =
    previousScore === 0 ? 0 : Math.round((absoluteChange / previousScore) * 100);

  let direction: "improved" | "worsened" | "unchanged";
  if (absoluteChange < 0) direction = "improved";
  else if (absoluteChange > 0) direction = "worsened";
  else direction = "unchanged";

  return { absoluteChange, percentChange, direction };
}

// =============================================================================
// Internal helpers
// =============================================================================

function getSeverityFromConfig(config: ScoringConfig, score: number): string {
  const range = config.severityRanges.find(
    (r) => score >= r.min && score <= r.max
  );
  return range?.label ?? "Unknown";
}

function getColorClassFromConfig(config: ScoringConfig, score: number): string {
  const range = config.severityRanges.find(
    (r) => score >= r.min && score <= r.max
  );
  return range?.colorClass ?? "text-gray-500 bg-gray-50";
}

/** C-SSRS triage: highest question number with an affirmative response */
function scoreTriage(responses: number[]): number {
  for (let i = responses.length - 1; i >= 0; i--) {
    if (responses[i]! > 0) return i + 1;
  }
  return 0;
}

/** Check safety items against responses */
function checkSafetyAlerts(
  config: ScoringConfig,
  items: Array<{ linkId: string; text: string; answerOption?: Array<{ valueCoding: { code: string; display: string } }> }>,
  responses: number[]
): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];

  for (const safetyItem of config.safetyItems) {
    const itemIndex = items.findIndex((i) => i.linkId === safetyItem.linkId);
    if (itemIndex === -1) continue;

    const value = responses[itemIndex]!;
    if (value >= safetyItem.alertThreshold) {
      const item = items[itemIndex]!;
      const answerText =
        item.answerOption?.find(
          (a) => Number(a.valueCoding.code) === value
        )?.valueCoding.display ?? String(value);

      alerts.push({
        questionNumber: itemIndex + 1,
        questionText: item.text,
        responseValue: value,
        responseText: answerText,
        alertLevel: safetyItem.severity,
      });
    }
  }

  return alerts;
}
