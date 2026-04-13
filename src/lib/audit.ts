/**
 * Immutable audit trail for CareFrame.
 *
 * Every CREATE, UPDATE, and DELETE operation on domain models generates
 * an audit log entry. Entries are append-only and cannot be modified.
 *
 * The audit trail satisfies CMS record retention requirements (7+ years)
 * and provides a complete history of who did what, when, and why.
 */
import { prisma } from "@/lib/db";
import type { AuditAction } from "@/generated/prisma/client";

/** Parameters for creating an audit log entry */
export interface AuditParams {
  /** ID of the user performing the action */
  userId: string;
  /** Type of action performed */
  action: AuditAction;
  /** Type of entity affected (e.g., "Patient", "Episode") */
  entityType: string;
  /** ID of the entity affected */
  entityId: string;
  /** Field-level changes for UPDATE actions */
  changes?: Record<string, { old: unknown; new: unknown }>;
  /** Request context (IP, user agent, route) */
  context?: { ipAddress?: string; userAgent?: string; route?: string };
  /** Reason for the action (useful for corrections) */
  reason?: string;
}

/**
 * Create an immutable audit log entry.
 *
 * @param params - Audit entry parameters
 * @returns The created audit log entry
 *
 * @example
 * ```ts
 * await createAuditEntry({
 *   userId: session.user.id,
 *   action: "CREATE",
 *   entityType: "Patient",
 *   entityId: newPatient.id,
 * });
 * ```
 */
export async function createAuditEntry(params: AuditParams) {
  return prisma.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      changes: params.changes ? (JSON.parse(JSON.stringify(params.changes)) as object) : undefined,
      context: params.context ? (JSON.parse(JSON.stringify(params.context)) as object) : undefined,
      reason: params.reason ?? undefined,
    },
  });
}

/**
 * Compute field-level differences between two objects.
 * Only includes fields that actually changed.
 *
 * @param before - Object state before the change
 * @param after - Object state after the change
 * @returns Record of changed fields with old and new values
 *
 * @example
 * ```ts
 * const changes = diffChanges(
 *   { name: "John", age: 30 },
 *   { name: "Jane", age: 30 }
 * );
 * // => { name: { old: "John", new: "Jane" } }
 * ```
 */
export function diffChanges(
  before: Record<string, unknown>,
  after: Record<string, unknown>
): Record<string, { old: unknown; new: unknown }> {
  const changes: Record<string, { old: unknown; new: unknown }> = {};

  for (const key of Object.keys(after)) {
    const oldVal = before[key];
    const newVal = after[key];

    // Skip undefined/function values and unchanged fields
    if (typeof newVal === "function" || typeof oldVal === "function") continue;
    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      changes[key] = { old: oldVal, new: newVal };
    }
  }

  return changes;
}
