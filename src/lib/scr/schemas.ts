/**
 * Zod validation schemas for consultation (SCR) API requests.
 */
import { z } from "zod";

/** Schema for creating a consultation during SCR */
export const CreateConsultationSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  episodeId: z.string().min(1, "Episode ID is required"),
  consultationDate: z
    .string()
    .datetime("Must be a valid ISO date-time")
    .optional()
    .default(() => new Date().toISOString()),
  recommendations: z
    .string()
    .min(1, "Recommendations are required")
    .max(5000, "Recommendations must be 5000 characters or fewer"),
  medicationChanges: z
    .array(
      z.object({
        action: z.string(),
        drug: z.string(),
        dose: z.string().optional(),
        rationale: z.string().optional(),
      })
    )
    .optional(),
  diagnosisUpdates: z
    .array(
      z.object({
        action: z.enum(["add", "remove", "update"]),
        code: z.string(),
        display: z.string(),
      })
    )
    .optional(),
  followUpPlan: z.string().max(2000).optional(),
});

export type CreateConsultationInput = z.infer<typeof CreateConsultationSchema>;
