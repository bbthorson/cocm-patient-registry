/**
 * Role-Based Access Control (RBAC) types for CareFrame.
 *
 * These roles map to the CoCM team structure:
 * - BHCM: Behavioral Health Care Manager — primary daily user
 * - PSYCHIATRIC_CONSULTANT: Psychiatric Consultant — weekly SCR participation
 * - PCP: Primary Care Provider — receives recommendations via EHR
 * - ADMIN: Program Administrator — manages users, views reports
 */

/** Application roles matching the Prisma Role enum */
export type Role = "BHCM" | "PSYCHIATRIC_CONSULTANT" | "PCP" | "ADMIN";

/** Role display names for UI */
export const ROLE_LABELS: Record<Role, string> = {
  BHCM: "Care Manager",
  PSYCHIATRIC_CONSULTANT: "Psychiatric Consultant",
  PCP: "Primary Care Provider",
  ADMIN: "Administrator",
} as const;

/** Which routes each role can access */
export const ROLE_ROUTE_ACCESS: Record<string, Role[]> = {
  "/caseload": ["BHCM", "ADMIN"],
  "/patients": ["BHCM", "PSYCHIATRIC_CONSULTANT", "PCP", "ADMIN"],
  "/scr": ["BHCM", "PSYCHIATRIC_CONSULTANT", "ADMIN"],
  "/billing": ["BHCM", "ADMIN"],
  "/tasks": ["BHCM", "ADMIN"],
  "/admin": ["ADMIN"],
} as const;
