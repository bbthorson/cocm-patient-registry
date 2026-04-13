/**
 * Role-Based Access Control (RBAC) permissions matrix for CareFrame.
 *
 * This file is the single source of truth for what each role can do.
 * Every API route and UI action checks against these permissions.
 *
 * ## Role Definitions
 *
 * ### BHCM (Behavioral Health Care Manager)
 * The operational hub of the CoCM team. Primary daily user.
 * - Creates and manages patients
 * - Administers assessments (PHQ-9, GAD-7, etc.)
 * - Logs billable time entries
 * - Records patient contacts
 * - Records patient consent
 * - Manages medications
 * - Writes clinical notes
 * - Prepares and participates in SCR sessions
 * - Views billing dashboard
 * - **Cannot**: Create consultations (that's the Consultant's job),
 *   manage users, or access admin settings
 *
 * ### PSYCHIATRIC_CONSULTANT (Psychiatric Consultant)
 * Board-certified psychiatrist working 2-4 hours/week per clinic.
 * - Views patient records and assessment history
 * - Documents psychiatric consultations during SCR
 * - Views caseload and SCR views
 * - **Cannot**: Create patients, log time entries, record consent,
 *   modify medications, manage users, or access billing
 *
 * ### PCP (Primary Care Provider)
 * Physician/NP/PA who maintains medico-legal responsibility.
 * Read-only access in CareFrame — primary interaction is via EHR.
 * Per PRD: "If a PCP ever needs to log into CareFrame, the design has failed."
 * Login access exists for demos and clinics without EHR integration.
 * - Views their patients' records, assessments, and consultations
 * - **Cannot**: Create or modify any data
 *
 * ### ADMIN (Program Administrator)
 * Oversees program operations, staffing, and compliance.
 * - Full read access to all data
 * - Creates and manages user accounts
 * - Views audit logs
 * - Views billing and leadership dashboards
 * - Can perform all BHCM actions (for coverage/testing)
 * - Can perform all PSYCHIATRIC_CONSULTANT actions (for coverage/testing)
 * - Manages system configuration
 */

import type { Role } from "@/types/roles";

/** Granular permission actions */
export type Permission =
  // Patient
  | "patient:create"
  | "patient:read"
  | "patient:update"
  | "patient:delete"
  // Episode
  | "episode:create"
  | "episode:read"
  | "episode:update"
  // Consent
  | "consent:create"
  | "consent:read"
  | "consent:revoke"
  // Assessment
  | "assessment:create"
  | "assessment:read"
  // Time Entry
  | "time_entry:create"
  | "time_entry:read"
  | "time_entry:update"
  // Consultation
  | "consultation:create"
  | "consultation:read"
  // Medication
  | "medication:create"
  | "medication:read"
  | "medication:update"
  // Contact
  | "contact:create"
  | "contact:read"
  // Clinical Note
  | "note:create"
  | "note:read"
  // Billing
  | "billing:read"
  | "billing:generate"
  // Caseload
  | "caseload:read"
  // SCR
  | "scr:read"
  | "scr:participate"
  // Task
  | "task:create"
  | "task:read"
  | "task:update"
  // Admin
  | "user:create"
  | "user:read"
  | "user:update"
  | "audit:read"
  | "admin:access";

/**
 * Permissions matrix: which roles have which permissions.
 *
 * This is the authoritative mapping. If a permission isn't listed
 * for a role, that role cannot perform the action.
 */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  BHCM: [
    // Patient management
    "patient:create", "patient:read", "patient:update",
    // Enrollment
    "episode:create", "episode:read", "episode:update",
    // Consent
    "consent:create", "consent:read", "consent:revoke",
    // Assessments
    "assessment:create", "assessment:read",
    // Time tracking
    "time_entry:create", "time_entry:read", "time_entry:update",
    // Consultations (read only — consultants create these)
    "consultation:read",
    // Medications
    "medication:create", "medication:read", "medication:update",
    // Contacts
    "contact:create", "contact:read",
    // Notes
    "note:create", "note:read",
    // Billing
    "billing:read",
    // Tasks
    "task:create", "task:read", "task:update",
    // Views
    "caseload:read", "scr:read", "scr:participate",
  ],

  PSYCHIATRIC_CONSULTANT: [
    // Read patient data
    "patient:read",
    "episode:read",
    "consent:read",
    "assessment:read",
    "medication:read",
    "contact:read",
    "note:read",
    "consultation:read",
    // Create consultations (primary function)
    "consultation:create",
    // Tasks (read-only)
    "task:read",
    // Views
    "caseload:read", "scr:read", "scr:participate",
  ],

  PCP: [
    // Read-only access to their patients
    "patient:read",
    "episode:read",
    "consent:read",
    "assessment:read",
    "medication:read",
    "contact:read",
    "note:read",
    "consultation:read",
    // Tasks (read-only)
    "task:read",
  ],

  ADMIN: [
    // All BHCM permissions
    "patient:create", "patient:read", "patient:update", "patient:delete",
    "episode:create", "episode:read", "episode:update",
    "consent:create", "consent:read", "consent:revoke",
    "assessment:create", "assessment:read",
    "time_entry:create", "time_entry:read", "time_entry:update",
    "consultation:create", "consultation:read",
    "medication:create", "medication:read", "medication:update",
    "contact:create", "contact:read",
    "note:create", "note:read",
    "billing:read", "billing:generate",
    "task:create", "task:read", "task:update",
    "caseload:read", "scr:read", "scr:participate",
    // Admin-only
    "user:create", "user:read", "user:update",
    "audit:read", "admin:access",
  ],
};

/**
 * Check if a role has a specific permission.
 *
 * @param role - User's role
 * @param permission - Permission to check
 * @returns true if the role has the permission
 *
 * @example
 * ```ts
 * hasPermission("BHCM", "patient:create")    // true
 * hasPermission("PCP", "patient:create")      // false
 * hasPermission("PSYCHIATRIC_CONSULTANT", "consultation:create") // true
 * ```
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Get all permissions for a role.
 *
 * @param role - User's role
 * @returns Array of permissions
 */
export function getPermissions(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

/**
 * Get all roles that have a specific permission.
 *
 * @param permission - Permission to look up
 * @returns Array of roles that have this permission
 */
export function getRolesWithPermission(permission: Permission): Role[] {
  return (Object.entries(ROLE_PERMISSIONS) as [Role, Permission[]][])
    .filter(([, perms]) => perms.includes(permission))
    .map(([role]) => role);
}
