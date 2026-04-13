/**
 * Zod validation schemas for patient-related API requests.
 */
import { z } from "zod";

/** Schema for creating a new patient */
export const CreatePatientSchema = z.object({
  mrn: z
    .string()
    .min(1, "MRN is required")
    .max(50, "MRN must be 50 characters or fewer"),
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(100, "First name must be 100 characters or fewer"),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(100, "Last name must be 100 characters or fewer"),
  dateOfBirth: z
    .string()
    .date("Must be a valid date (YYYY-MM-DD)"),
  gender: z.enum(["male", "female", "other", "unknown"], {
    message: "Gender must be male, female, other, or unknown",
  }),
  phone: z.string().max(20).optional(),
  email: z.string().email("Must be a valid email").optional().or(z.literal("")),
  address: z
    .object({
      line: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      postalCode: z.string().optional(),
    })
    .optional(),
  insurance: z
    .object({
      payerId: z.string().optional(),
      memberId: z.string().optional(),
      planName: z.string().optional(),
      groupNumber: z.string().optional(),
    })
    .optional(),
  pcpId: z.string().optional(),
  referralSource: z.enum(["PCP", "SELF", "SCREENING", "OTHER"]).optional(),
});

export type CreatePatientInput = z.infer<typeof CreatePatientSchema>;

/** Schema for updating a patient */
export const UpdatePatientSchema = CreatePatientSchema.partial().omit({ mrn: true });

export type UpdatePatientInput = z.infer<typeof UpdatePatientSchema>;

/** Schema for querying patients */
export const PatientQuerySchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  pcpId: z.string().optional(),
  sortBy: z
    .enum(["lastName", "dateOfBirth", "createdAt"])
    .optional()
    .default("lastName"),
  sortDir: z.enum(["asc", "desc"]).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(25),
});

export type PatientQueryInput = z.infer<typeof PatientQuerySchema>;
