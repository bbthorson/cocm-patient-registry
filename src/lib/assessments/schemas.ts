/**
 * Zod validation schemas for assessment-related API requests.
 */
import { z } from "zod";

/** Schema for creating a new assessment */
export const CreateAssessmentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  episodeId: z.string().min(1, "Episode ID is required"),
  instrumentType: z.enum(["PHQ9", "GAD7", "PHQ2", "GAD2", "CSSRS"], {
    message: "Invalid instrument type. Must be PHQ9, GAD7, PHQ2, GAD2, or CSSRS",
  }),
  responses: z
    .array(z.number().int().min(0, "Response value must be non-negative"))
    .min(1, "At least one response is required"),
  administeredAt: z
    .string()
    .datetime({ message: "Must be a valid ISO date-time" })
    .optional()
    .default(() => new Date().toISOString()),
});

export type CreateAssessmentInput = z.infer<typeof CreateAssessmentSchema>;

/** Schema for querying assessment history */
export const AssessmentQuerySchema = z.object({
  instrumentType: z.enum(["PHQ9", "GAD7", "PHQ2", "GAD2", "CSSRS"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export type AssessmentQueryInput = z.infer<typeof AssessmentQuerySchema>;
