/**
 * FHIR EpisodeOfCare status state machine.
 *
 * Enforces valid transitions between episode statuses
 * following the FHIR R4 EpisodeOfCare lifecycle.
 */
import { VALID_TRANSITIONS } from "./schemas";

/**
 * Check if a status transition is valid.
 *
 * @param from - Current status
 * @param to - Desired new status
 * @returns true if the transition is allowed
 *
 * @example
 * ```ts
 * isValidTransition("ACTIVE", "FINISHED") // true
 * isValidTransition("FINISHED", "ACTIVE") // false — terminal state
 * ```
 */
export function isValidTransition(from: string, to: string): boolean {
  const allowed = VALID_TRANSITIONS[from];
  if (!allowed) return false;
  return allowed.includes(to);
}

/**
 * Get all valid next statuses from the current status.
 *
 * @param current - Current episode status
 * @returns Array of valid target statuses (empty for terminal states)
 */
export function getAvailableTransitions(current: string): string[] {
  return VALID_TRANSITIONS[current] ?? [];
}
