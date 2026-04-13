/**
 * Zod validation schemas for time tracking and billing API requests.
 */
import { z } from "zod";

/** Schema for creating a time entry */
export const CreateTimeEntrySchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  episodeId: z.string().min(1, "Episode ID is required"),
  activityType: z.enum(
    [
      "CHART_REVIEW",
      "PATIENT_CONTACT",
      "CARE_COORDINATION",
      "SCR_PARTICIPATION",
      "MEDICATION_MGMT",
      "REFERRAL_MGMT",
      "DOCUMENTATION",
      "OTHER_BILLABLE",
      "NON_BILLABLE",
    ],
    { message: "Invalid activity type" }
  ),
  description: z.string().max(500).optional(),
  startTime: z.string().datetime("Must be a valid ISO date-time"),
  endTime: z.string().datetime("Must be a valid ISO date-time"),
  durationMinutes: z
    .number()
    .int()
    .min(1, "Duration must be at least 1 minute")
    .max(480, "Duration cannot exceed 8 hours"),
});

export type CreateTimeEntryInput = z.infer<typeof CreateTimeEntrySchema>;

/** Schema for querying time entries */
export const TimeEntryQuerySchema = z.object({
  billingPeriod: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Must be YYYY-MM format")
    .optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

/** Schema for billing summary query */
export const BillingSummaryQuerySchema = z.object({
  billingPeriod: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Must be YYYY-MM format")
    .optional(),
});
