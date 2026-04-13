/**
 * Zod validation schemas for consent-related API requests.
 */
import { z } from "zod";

/** Schema for recording a new patient consent */
export const CreateConsentSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  consentDate: z.string().date("Must be a valid date (YYYY-MM-DD)"),
  scope: z.string().default("cocm-treatment"),
  documentReference: z.string().optional(),
});

export type CreateConsentInput = z.infer<typeof CreateConsentSchema>;

/** Schema for revoking a consent */
export const RevokeConsentSchema = z.object({
  revokedDate: z
    .string()
    .date("Must be a valid date (YYYY-MM-DD)")
    .optional()
    .default(() => new Date().toISOString().split("T")[0]!),
});

export type RevokeConsentInput = z.infer<typeof RevokeConsentSchema>;
