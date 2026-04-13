/**
 * Assessment instrument definitions for CoCM validated measures.
 *
 * Each instrument includes its LOINC codes, questions, response options,
 * scoring thresholds, and severity classifications. These definitions
 * drive both the scoring engine and the assessment form UI.
 *
 * Instruments included:
 * - PHQ-9: Patient Health Questionnaire-9 (depression)
 * - GAD-7: Generalized Anxiety Disorder-7 (anxiety)
 * - PHQ-2: Patient Health Questionnaire-2 (depression screening)
 * - GAD-2: Generalized Anxiety Disorder-2 (anxiety screening)
 * - C-SSRS: Columbia Suicide Severity Rating Scale (screener version)
 */

/** Response option for a single assessment question */
export interface ResponseOption {
  value: number;
  text: string;
}

/** Single question in an assessment instrument */
export interface AssessmentQuestion {
  number: number;
  text: string;
  loincCode: string | null;
  responseOptions: ResponseOption[];
  /** If true, a positive response triggers a safety alert */
  isSafetyItem?: boolean;
  /** For C-SSRS: threshold at or above which this item is flagged */
  alertThreshold?: number;
}

/** Severity range for score interpretation */
export interface ScoreRange {
  min: number;
  max: number;
  label: string;
  /** CSS color class for UI display */
  colorClass: string;
}

/** Complete definition of an assessment instrument */
export interface AssessmentInstrument {
  type: "PHQ9" | "GAD7" | "PHQ2" | "GAD2" | "CSSRS";
  name: string;
  abbreviation: string;
  /** LOINC code for the assessment panel */
  panelLoincCode: string;
  /** LOINC code for the total score */
  totalLoincCode: string;
  questions: AssessmentQuestion[];
  scoreRanges: ScoreRange[];
  maxScore: number;
  /** Score at or below which the patient is in remission */
  remissionThreshold: number | null;
  /** Whether this is a screening instrument (shorter, used for initial triage) */
  isScreener: boolean;
  /** Score at or above which the screen is positive (screeners only) */
  positiveScreenThreshold: number | null;
}

// =============================================================================
// Standard Likert response options (PHQ-9, GAD-7, PHQ-2, GAD-2)
// =============================================================================
const LIKERT_4_OPTIONS: ResponseOption[] = [
  { value: 0, text: "Not at all" },
  { value: 1, text: "Several days" },
  { value: 2, text: "More than half the days" },
  { value: 3, text: "Nearly every day" },
];

// =============================================================================
// PHQ-9: Patient Health Questionnaire-9
// =============================================================================
export const PHQ9: AssessmentInstrument = {
  type: "PHQ9",
  name: "Patient Health Questionnaire-9",
  abbreviation: "PHQ-9",
  panelLoincCode: "44249-1",
  totalLoincCode: "44261-6",
  maxScore: 27,
  remissionThreshold: 4,
  isScreener: false,
  positiveScreenThreshold: null,
  scoreRanges: [
    { min: 0, max: 4, label: "Minimal", colorClass: "text-green-700 bg-green-50" },
    { min: 5, max: 9, label: "Mild", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 10, max: 14, label: "Moderate", colorClass: "text-orange-700 bg-orange-50" },
    { min: 15, max: 19, label: "Moderately Severe", colorClass: "text-red-600 bg-red-50" },
    { min: 20, max: 27, label: "Severe", colorClass: "text-red-800 bg-red-100" },
  ],
  questions: [
    { number: 1, text: "Little interest or pleasure in doing things", loincCode: "44250-9", responseOptions: LIKERT_4_OPTIONS },
    { number: 2, text: "Feeling down, depressed, or hopeless", loincCode: "44255-8", responseOptions: LIKERT_4_OPTIONS },
    { number: 3, text: "Trouble falling or staying asleep, or sleeping too much", loincCode: "44259-0", responseOptions: LIKERT_4_OPTIONS },
    { number: 4, text: "Feeling tired or having little energy", loincCode: "44254-1", responseOptions: LIKERT_4_OPTIONS },
    { number: 5, text: "Poor appetite or overeating", loincCode: "44251-7", responseOptions: LIKERT_4_OPTIONS },
    { number: 6, text: "Feeling bad about yourself — or that you are a failure or have let yourself or your family down", loincCode: "44258-2", responseOptions: LIKERT_4_OPTIONS },
    { number: 7, text: "Trouble concentrating on things, such as reading the newspaper or watching television", loincCode: "44252-5", responseOptions: LIKERT_4_OPTIONS },
    { number: 8, text: "Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual", loincCode: "44253-3", responseOptions: LIKERT_4_OPTIONS },
    {
      number: 9,
      text: "Thoughts that you would be better off dead, or of hurting yourself in some way",
      loincCode: "44260-8",
      responseOptions: LIKERT_4_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
  ],
};

// =============================================================================
// GAD-7: Generalized Anxiety Disorder-7
// =============================================================================
export const GAD7: AssessmentInstrument = {
  type: "GAD7",
  name: "Generalized Anxiety Disorder-7",
  abbreviation: "GAD-7",
  panelLoincCode: "69725-0",
  totalLoincCode: "69737-5",
  maxScore: 21,
  remissionThreshold: 4,
  isScreener: false,
  positiveScreenThreshold: null,
  scoreRanges: [
    { min: 0, max: 4, label: "Minimal", colorClass: "text-green-700 bg-green-50" },
    { min: 5, max: 9, label: "Mild", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 10, max: 14, label: "Moderate", colorClass: "text-orange-700 bg-orange-50" },
    { min: 15, max: 21, label: "Severe", colorClass: "text-red-800 bg-red-100" },
  ],
  questions: [
    { number: 1, text: "Feeling nervous, anxious, or on edge", loincCode: "69725-0", responseOptions: LIKERT_4_OPTIONS },
    { number: 2, text: "Not being able to stop or control worrying", loincCode: "68509-9", responseOptions: LIKERT_4_OPTIONS },
    { number: 3, text: "Worrying too much about different things", loincCode: "69733-4", responseOptions: LIKERT_4_OPTIONS },
    { number: 4, text: "Trouble relaxing", loincCode: "69734-2", responseOptions: LIKERT_4_OPTIONS },
    { number: 5, text: "Being so restless that it is hard to sit still", loincCode: "69735-9", responseOptions: LIKERT_4_OPTIONS },
    { number: 6, text: "Becoming easily annoyed or irritable", loincCode: "69689-8", responseOptions: LIKERT_4_OPTIONS },
    { number: 7, text: "Feeling afraid, as if something awful might happen", loincCode: "69736-7", responseOptions: LIKERT_4_OPTIONS },
  ],
};

// =============================================================================
// PHQ-2: Patient Health Questionnaire-2 (Depression Screener)
// =============================================================================
export const PHQ2: AssessmentInstrument = {
  type: "PHQ2",
  name: "Patient Health Questionnaire-2",
  abbreviation: "PHQ-2",
  panelLoincCode: "55757-9",
  totalLoincCode: "55758-7",
  maxScore: 6,
  remissionThreshold: null,
  isScreener: true,
  positiveScreenThreshold: 3,
  scoreRanges: [
    { min: 0, max: 2, label: "Negative Screen", colorClass: "text-green-700 bg-green-50" },
    { min: 3, max: 6, label: "Positive Screen", colorClass: "text-red-700 bg-red-50" },
  ],
  questions: [
    { number: 1, text: "Little interest or pleasure in doing things", loincCode: "44250-9", responseOptions: LIKERT_4_OPTIONS },
    { number: 2, text: "Feeling down, depressed, or hopeless", loincCode: "44255-8", responseOptions: LIKERT_4_OPTIONS },
  ],
};

// =============================================================================
// GAD-2: Generalized Anxiety Disorder-2 (Anxiety Screener)
// =============================================================================
export const GAD2: AssessmentInstrument = {
  type: "GAD2",
  name: "Generalized Anxiety Disorder-2",
  abbreviation: "GAD-2",
  panelLoincCode: "69724-3",
  totalLoincCode: "69724-3",
  maxScore: 6,
  remissionThreshold: null,
  isScreener: true,
  positiveScreenThreshold: 3,
  scoreRanges: [
    { min: 0, max: 2, label: "Negative Screen", colorClass: "text-green-700 bg-green-50" },
    { min: 3, max: 6, label: "Positive Screen", colorClass: "text-red-700 bg-red-50" },
  ],
  questions: [
    { number: 1, text: "Feeling nervous, anxious, or on edge", loincCode: "69725-0", responseOptions: LIKERT_4_OPTIONS },
    { number: 2, text: "Not being able to stop or control worrying", loincCode: "68509-9", responseOptions: LIKERT_4_OPTIONS },
  ],
};

// =============================================================================
// C-SSRS: Columbia Suicide Severity Rating Scale (Screener Version)
// =============================================================================
const YES_NO_OPTIONS: ResponseOption[] = [
  { value: 0, text: "No" },
  { value: 1, text: "Yes" },
];

export const CSSRS: AssessmentInstrument = {
  type: "CSSRS",
  name: "Columbia Suicide Severity Rating Scale",
  abbreviation: "C-SSRS",
  panelLoincCode: "93373-9",
  totalLoincCode: "93373-9",
  maxScore: 6, // Triage level, not additive
  remissionThreshold: null,
  isScreener: true,
  positiveScreenThreshold: 1,
  scoreRanges: [
    { min: 0, max: 0, label: "No Risk Identified", colorClass: "text-green-700 bg-green-50" },
    { min: 1, max: 2, label: "Low Risk", colorClass: "text-yellow-700 bg-yellow-50" },
    { min: 3, max: 4, label: "Moderate Risk", colorClass: "text-orange-700 bg-orange-50" },
    { min: 5, max: 6, label: "High Risk", colorClass: "text-red-800 bg-red-100" },
  ],
  questions: [
    {
      number: 1,
      text: "Have you wished you were dead or wished you could go to sleep and not wake up?",
      loincCode: "93269-9",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
    {
      number: 2,
      text: "Have you actually had any thoughts of killing yourself?",
      loincCode: "93270-7",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
    {
      number: 3,
      text: "Have you been thinking about how you might do this?",
      loincCode: "93271-5",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
    {
      number: 4,
      text: "Have you had these thoughts and had some intention of acting on them?",
      loincCode: "93272-3",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
    {
      number: 5,
      text: "Have you started to work out or worked out the details of how to kill yourself? Do you intend to carry out this plan?",
      loincCode: "93273-1",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
    {
      number: 6,
      text: "Have you ever done anything, started to do anything, or prepared to do anything to end your life?",
      loincCode: "93274-9",
      responseOptions: YES_NO_OPTIONS,
      isSafetyItem: true,
      alertThreshold: 1,
    },
  ],
};

// =============================================================================
// Instrument Registry — lookup by type
// =============================================================================

/** Map of instrument type to its full definition */
export const INSTRUMENTS: Record<string, AssessmentInstrument> = {
  PHQ9,
  GAD7,
  PHQ2,
  GAD2,
  CSSRS,
};

/**
 * Get an instrument definition by its type code.
 *
 * @param type - Instrument type (PHQ9, GAD7, PHQ2, GAD2, CSSRS)
 * @returns The instrument definition
 * @throws Error if instrument type is not recognized
 */
export function getInstrument(type: string): AssessmentInstrument {
  const instrument = INSTRUMENTS[type];
  if (!instrument) {
    throw new Error(`Unknown instrument type: ${type}`);
  }
  return instrument;
}
