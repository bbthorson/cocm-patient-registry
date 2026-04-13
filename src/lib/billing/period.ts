/**
 * Billing period utilities.
 *
 * Billing periods are stored as "YYYY-MM" strings.
 * Minutes accumulate per patient per calendar month and reset on the 1st.
 */
import {
  startOfMonth,
  endOfMonth,
  differenceInDays,
  format,
} from "date-fns";

/**
 * Get the current billing period string.
 * @returns Period in "YYYY-MM" format (e.g., "2026-03")
 */
export function getCurrentBillingPeriod(): string {
  return format(new Date(), "yyyy-MM");
}

/**
 * Determine if a billing period is the first month of an episode.
 *
 * @param episodeStartDate - When the episode began
 * @param billingPeriod - Period to check ("YYYY-MM")
 * @returns true if the episode started in this billing period
 */
export function isFirstBillingMonth(
  episodeStartDate: Date,
  billingPeriod: string
): boolean {
  const episodePeriod = format(episodeStartDate, "yyyy-MM");
  return episodePeriod === billingPeriod;
}

/**
 * Get the date range for a billing period.
 *
 * @param period - Billing period ("YYYY-MM")
 * @returns Start and end dates of the month
 */
export function getBillingPeriodRange(period: string): {
  start: Date;
  end: Date;
} {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) throw new Error(`Invalid billing period: ${period}`);

  const date = new Date(year, month - 1, 1);
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
}

/**
 * Get days remaining in the current billing period.
 * @returns Number of days until the end of the month
 */
export function daysRemainingInPeriod(): number {
  const now = new Date();
  return differenceInDays(endOfMonth(now), now);
}
