/**
 * Assessment engine barrel export.
 *
 * @example
 * ```ts
 * import { scoreAssessment, ALL_QUESTIONNAIRES } from "@/lib/assessments";
 * ```
 */
export * from "./fhir-questionnaires";
export * from "./scoring";
export * from "./schemas";
// Note: instruments.ts is retained for backward compat but scoring
// now reads from fhir-questionnaires.ts ScoringConfig definitions.
export { getInstrument, INSTRUMENTS } from "./instruments";
