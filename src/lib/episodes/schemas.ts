/**
 * Zod validation schemas for episode-related API requests.
 */
import { z } from "zod";

/** Diagnosis entry in an episode */
const DiagnosisSchema = z.object({
  code: z.string().min(1, "ICD-10 code is required"),
  display: z.string().min(1, "Diagnosis display name is required"),
  isPrimary: z.boolean().default(false),
});

/** Schema for creating a new episode */
export const CreateEpisodeSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  startDate: z.string().date("Must be a valid date (YYYY-MM-DD)"),
  diagnoses: z
    .array(DiagnosisSchema)
    .min(1, "At least one diagnosis is required"),
  careTeam: z
    .object({
      bhcmId: z.string().min(1, "BHCM assignment is required"),
      consultantId: z.string().optional(),
      pcpId: z.string().optional(),
    })
    .optional(),
});

export type CreateEpisodeInput = z.infer<typeof CreateEpisodeSchema>;

/** Valid status transitions following FHIR EpisodeOfCare state machine */
export const VALID_TRANSITIONS: Record<string, string[]> = {
  PLANNED: ["WAITLIST", "ACTIVE", "CANCELLED"],
  WAITLIST: ["ACTIVE", "CANCELLED"],
  ACTIVE: ["ONHOLD", "FINISHED", "CANCELLED"],
  ONHOLD: ["ACTIVE", "FINISHED", "CANCELLED"],
  FINISHED: [], // Terminal state
  CANCELLED: [], // Terminal state
};

/** Schema for updating episode status */
export const UpdateEpisodeStatusSchema = z.object({
  status: z.enum([
    "PLANNED",
    "WAITLIST",
    "ACTIVE",
    "ONHOLD",
    "FINISHED",
    "CANCELLED",
  ]),
  dischargeReason: z.string().optional(),
  endDate: z.string().date().optional(),
});

export type UpdateEpisodeStatusInput = z.infer<typeof UpdateEpisodeStatusSchema>;
