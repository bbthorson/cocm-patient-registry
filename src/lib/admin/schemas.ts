/**
 * Zod validation schemas for admin user management.
 *
 * NPI is required for PSYCHIATRIC_CONSULTANT and PCP roles.
 * Credential field tracks professional licensure (e.g., MD, LCSW, LPC).
 */
import { z } from "zod";

/** Valid professional credentials */
export const CREDENTIALS = [
  "MD", "DO",           // Physicians
  "PMHNP", "NP", "PA", // Advanced practice
  "LCSW", "LICSW",     // Social work
  "LPC", "LMHC", "LCPC", // Counseling
  "PhD", "PsyD",       // Psychology
  "RN", "BSN",         // Nursing
  "CADC", "CASAC",     // Addiction
] as const;

/** Schema for creating a new user */
export const CreateUserSchema = z
  .object({
    email: z.string().email("Must be a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be 128 characters or fewer"),
    name: z.string().min(1, "Name is required").max(200),
    role: z.enum(["BHCM", "PSYCHIATRIC_CONSULTANT", "PCP", "ADMIN"], {
      message: "Role must be BHCM, PSYCHIATRIC_CONSULTANT, PCP, or ADMIN",
    }),
    npi: z
      .string()
      .regex(/^\d{10}$/, "NPI must be exactly 10 digits")
      .optional()
      .or(z.literal("")),
    credential: z.string().max(20).optional().or(z.literal("")),
  })
  .refine(
    (data) => {
      // NPI is required for PSYCHIATRIC_CONSULTANT and PCP
      if (data.role === "PSYCHIATRIC_CONSULTANT" || data.role === "PCP") {
        return !!data.npi && data.npi.length === 10;
      }
      return true;
    },
    {
      message: "NPI is required for Psychiatric Consultant and PCP roles",
      path: ["npi"],
    }
  );

export type CreateUserInput = z.infer<typeof CreateUserSchema>;

/** Schema for updating a user */
export const UpdateUserSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  role: z.enum(["BHCM", "PSYCHIATRIC_CONSULTANT", "PCP", "ADMIN"]).optional(),
  npi: z.string().regex(/^\d{10}$/).optional().or(z.literal("")),
  credential: z.string().max(20).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
