/**
 * FHIR R4 Questionnaire resources for CoCM assessment instruments.
 *
 * Each instrument is defined as a valid FHIR Questionnaire resource
 * with LOINC-coded items and valueSet-based answer options.
 * These are stored in the database and drive both the form renderer
 * and the scoring engine.
 *
 * @see https://www.hl7.org/fhir/R4/questionnaire.html
 */

/** Scoring configuration stored alongside the Questionnaire */
export interface ScoringConfig {
  /** How to calculate the total: "sum" or "triage-level" */
  method: "sum" | "triage-level";
  /** Maximum possible score */
  maxScore: number;
  /** Score at or below which the patient is in remission (null for screeners) */
  remissionThreshold: number | null;
  /** Score at or above which the screen is positive (null for full instruments) */
  positiveScreenThreshold: number | null;
  /** LOINC code for the total score observation */
  totalLoincCode: string;
  /** Severity ranges */
  severityRanges: Array<{
    min: number;
    max: number;
    label: string;
    colorClass: string;
  }>;
  /** Safety items: question linkIds that trigger alerts when value >= threshold */
  safetyItems: Array<{
    linkId: string;
    alertThreshold: number;
    severity: "warning" | "critical";
  }>;
}

/**
 * FHIR Questionnaire for PHQ-9.
 */
export const PHQ9_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "phq-9",
  url: "http://careframe.org/fhir/Questionnaire/phq-9",
  name: "PHQ9",
  title: "Patient Health Questionnaire-9",
  status: "active",
  code: [
    { system: "http://loinc.org", code: "44249-1", display: "PHQ-9 quick depression assessment panel" },
  ],
  item: [
    { linkId: "phq9-1", text: "Little interest or pleasure in doing things", type: "choice", code: [{ system: "http://loinc.org", code: "44250-9" }], answerOption: likert4() },
    { linkId: "phq9-2", text: "Feeling down, depressed, or hopeless", type: "choice", code: [{ system: "http://loinc.org", code: "44255-8" }], answerOption: likert4() },
    { linkId: "phq9-3", text: "Trouble falling or staying asleep, or sleeping too much", type: "choice", code: [{ system: "http://loinc.org", code: "44259-0" }], answerOption: likert4() },
    { linkId: "phq9-4", text: "Feeling tired or having little energy", type: "choice", code: [{ system: "http://loinc.org", code: "44254-1" }], answerOption: likert4() },
    { linkId: "phq9-5", text: "Poor appetite or overeating", type: "choice", code: [{ system: "http://loinc.org", code: "44251-7" }], answerOption: likert4() },
    { linkId: "phq9-6", text: "Feeling bad about yourself — or that you are a failure or have let yourself or your family down", type: "choice", code: [{ system: "http://loinc.org", code: "44258-2" }], answerOption: likert4() },
    { linkId: "phq9-7", text: "Trouble concentrating on things, such as reading the newspaper or watching television", type: "choice", code: [{ system: "http://loinc.org", code: "44252-5" }], answerOption: likert4() },
    { linkId: "phq9-8", text: "Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual", type: "choice", code: [{ system: "http://loinc.org", code: "44253-3" }], answerOption: likert4() },
    { linkId: "phq9-9", text: "Thoughts that you would be better off dead, or of hurting yourself in some way", type: "choice", code: [{ system: "http://loinc.org", code: "44260-8" }], answerOption: likert4() },
  ],
};

export const PHQ9_SCORING: ScoringConfig = {
  method: "sum",
  maxScore: 27,
  remissionThreshold: 4,
  positiveScreenThreshold: null,
  totalLoincCode: "44261-6",
  severityRanges: [
    { min: 0, max: 4, label: "Minimal", colorClass: "text-green-700 bg-green-50" },
    { min: 5, max: 9, label: "Mild", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 10, max: 14, label: "Moderate", colorClass: "text-orange-700 bg-orange-50" },
    { min: 15, max: 19, label: "Moderately Severe", colorClass: "text-red-600 bg-red-50" },
    { min: 20, max: 27, label: "Severe", colorClass: "text-red-800 bg-red-100" },
  ],
  safetyItems: [
    { linkId: "phq9-9", alertThreshold: 1, severity: "critical" },
  ],
};

/**
 * FHIR Questionnaire for GAD-7.
 */
export const GAD7_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "gad-7",
  url: "http://careframe.org/fhir/Questionnaire/gad-7",
  name: "GAD7",
  title: "Generalized Anxiety Disorder-7",
  status: "active",
  code: [
    { system: "http://loinc.org", code: "69725-0", display: "GAD-7 anxiety assessment panel" },
  ],
  item: [
    { linkId: "gad7-1", text: "Feeling nervous, anxious, or on edge", type: "choice", code: [{ system: "http://loinc.org", code: "69725-0" }], answerOption: likert4() },
    { linkId: "gad7-2", text: "Not being able to stop or control worrying", type: "choice", code: [{ system: "http://loinc.org", code: "68509-9" }], answerOption: likert4() },
    { linkId: "gad7-3", text: "Worrying too much about different things", type: "choice", code: [{ system: "http://loinc.org", code: "69733-4" }], answerOption: likert4() },
    { linkId: "gad7-4", text: "Trouble relaxing", type: "choice", code: [{ system: "http://loinc.org", code: "69734-2" }], answerOption: likert4() },
    { linkId: "gad7-5", text: "Being so restless that it is hard to sit still", type: "choice", code: [{ system: "http://loinc.org", code: "69735-9" }], answerOption: likert4() },
    { linkId: "gad7-6", text: "Becoming easily annoyed or irritable", type: "choice", code: [{ system: "http://loinc.org", code: "69689-8" }], answerOption: likert4() },
    { linkId: "gad7-7", text: "Feeling afraid, as if something awful might happen", type: "choice", code: [{ system: "http://loinc.org", code: "69736-7" }], answerOption: likert4() },
  ],
};

export const GAD7_SCORING: ScoringConfig = {
  method: "sum",
  maxScore: 21,
  remissionThreshold: 4,
  positiveScreenThreshold: null,
  totalLoincCode: "69737-5",
  severityRanges: [
    { min: 0, max: 4, label: "Minimal", colorClass: "text-green-700 bg-green-50" },
    { min: 5, max: 9, label: "Mild", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 10, max: 14, label: "Moderate", colorClass: "text-orange-700 bg-orange-50" },
    { min: 15, max: 21, label: "Severe", colorClass: "text-red-800 bg-red-100" },
  ],
  safetyItems: [],
};

/**
 * FHIR Questionnaire for PHQ-2.
 */
export const PHQ2_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "phq-2",
  url: "http://careframe.org/fhir/Questionnaire/phq-2",
  name: "PHQ2",
  title: "Patient Health Questionnaire-2",
  status: "active",
  code: [
    { system: "http://loinc.org", code: "55757-9", display: "PHQ-2 depression screening panel" },
  ],
  item: [
    { linkId: "phq2-1", text: "Little interest or pleasure in doing things", type: "choice", code: [{ system: "http://loinc.org", code: "44250-9" }], answerOption: likert4() },
    { linkId: "phq2-2", text: "Feeling down, depressed, or hopeless", type: "choice", code: [{ system: "http://loinc.org", code: "44255-8" }], answerOption: likert4() },
  ],
};

export const PHQ2_SCORING: ScoringConfig = {
  method: "sum",
  maxScore: 6,
  remissionThreshold: null,
  positiveScreenThreshold: 3,
  totalLoincCode: "55758-7",
  severityRanges: [
    { min: 0, max: 2, label: "Negative Screen", colorClass: "text-green-700 bg-green-50" },
    { min: 3, max: 6, label: "Positive Screen", colorClass: "text-red-700 bg-red-50" },
  ],
  safetyItems: [],
};

/**
 * FHIR Questionnaire for GAD-2.
 */
export const GAD2_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "gad-2",
  url: "http://careframe.org/fhir/Questionnaire/gad-2",
  name: "GAD2",
  title: "Generalized Anxiety Disorder-2",
  status: "active",
  code: [
    { system: "http://loinc.org", code: "69724-3", display: "GAD-2 anxiety screening panel" },
  ],
  item: [
    { linkId: "gad2-1", text: "Feeling nervous, anxious, or on edge", type: "choice", code: [{ system: "http://loinc.org", code: "69725-0" }], answerOption: likert4() },
    { linkId: "gad2-2", text: "Not being able to stop or control worrying", type: "choice", code: [{ system: "http://loinc.org", code: "68509-9" }], answerOption: likert4() },
  ],
};

export const GAD2_SCORING: ScoringConfig = {
  method: "sum",
  maxScore: 6,
  remissionThreshold: null,
  positiveScreenThreshold: 3,
  totalLoincCode: "69724-3",
  severityRanges: [
    { min: 0, max: 2, label: "Negative Screen", colorClass: "text-green-700 bg-green-50" },
    { min: 3, max: 6, label: "Positive Screen", colorClass: "text-red-700 bg-red-50" },
  ],
  safetyItems: [],
};

/**
 * FHIR Questionnaire for C-SSRS (screener version).
 */
export const CSSRS_QUESTIONNAIRE = {
  resourceType: "Questionnaire",
  id: "cssrs-screener",
  url: "http://careframe.org/fhir/Questionnaire/cssrs-screener",
  name: "CSSRS",
  title: "Columbia Suicide Severity Rating Scale — Screener",
  status: "active",
  code: [
    { system: "http://loinc.org", code: "93373-9", display: "C-SSRS screener" },
  ],
  item: [
    { linkId: "cssrs-1", text: "Have you wished you were dead or wished you could go to sleep and not wake up?", type: "boolean", code: [{ system: "http://loinc.org", code: "93269-9" }] },
    { linkId: "cssrs-2", text: "Have you actually had any thoughts of killing yourself?", type: "boolean", code: [{ system: "http://loinc.org", code: "93270-7" }] },
    { linkId: "cssrs-3", text: "Have you been thinking about how you might do this?", type: "boolean", code: [{ system: "http://loinc.org", code: "93271-5" }] },
    { linkId: "cssrs-4", text: "Have you had these thoughts and had some intention of acting on them?", type: "boolean", code: [{ system: "http://loinc.org", code: "93272-3" }] },
    { linkId: "cssrs-5", text: "Have you started to work out or worked out the details of how to kill yourself? Do you intend to carry out this plan?", type: "boolean", code: [{ system: "http://loinc.org", code: "93273-1" }] },
    { linkId: "cssrs-6", text: "Have you ever done anything, started to do anything, or prepared to do anything to end your life?", type: "boolean", code: [{ system: "http://loinc.org", code: "93274-9" }] },
  ],
};

export const CSSRS_SCORING: ScoringConfig = {
  method: "triage-level",
  maxScore: 6,
  remissionThreshold: null,
  positiveScreenThreshold: 1,
  totalLoincCode: "93373-9",
  severityRanges: [
    { min: 0, max: 0, label: "No Risk Identified", colorClass: "text-green-700 bg-green-50" },
    { min: 1, max: 2, label: "Low Risk", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 3, max: 4, label: "Moderate Risk", colorClass: "text-orange-700 bg-orange-50" },
    { min: 5, max: 6, label: "High Risk", colorClass: "text-red-800 bg-red-100" },
  ],
  safetyItems: [
    { linkId: "cssrs-1", alertThreshold: 1, severity: "warning" },
    { linkId: "cssrs-2", alertThreshold: 1, severity: "critical" },
    { linkId: "cssrs-3", alertThreshold: 1, severity: "critical" },
    { linkId: "cssrs-4", alertThreshold: 1, severity: "critical" },
    { linkId: "cssrs-5", alertThreshold: 1, severity: "critical" },
    { linkId: "cssrs-6", alertThreshold: 1, severity: "critical" },
  ],
};

/**
 * All questionnaires and their scoring configs, indexed by instrument type.
 */
export const ALL_QUESTIONNAIRES = {
  PHQ9: { fhirResource: PHQ9_QUESTIONNAIRE, scoringConfig: PHQ9_SCORING },
  GAD7: { fhirResource: GAD7_QUESTIONNAIRE, scoringConfig: GAD7_SCORING },
  PHQ2: { fhirResource: PHQ2_QUESTIONNAIRE, scoringConfig: PHQ2_SCORING },
  GAD2: { fhirResource: GAD2_QUESTIONNAIRE, scoringConfig: GAD2_SCORING },
  CSSRS: { fhirResource: CSSRS_QUESTIONNAIRE, scoringConfig: CSSRS_SCORING },
};

// =============================================================================
// Helpers
// =============================================================================

/** Standard 4-point Likert answer options in FHIR format */
function likert4() {
  return [
    { valueCoding: { code: "0", display: "Not at all" } },
    { valueCoding: { code: "1", display: "Several days" } },
    { valueCoding: { code: "2", display: "More than half the days" } },
    { valueCoding: { code: "3", display: "Nearly every day" } },
  ];
}
