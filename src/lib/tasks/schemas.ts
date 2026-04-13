/**
 * Zod validation schemas for FHIR-aligned Task operations.
 *
 * These schemas validate API request bodies and query parameters
 * for task creation, updates, and listing.
 */
import { z } from "zod";

/** Valid task status values (FHIR Task.status) */
const TaskStatusEnum = z.enum([
  "DRAFT",
  "REQUESTED",
  "RECEIVED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
]);

/** Valid task priority values (FHIR RequestPriority) */
const TaskPriorityEnum = z.enum(["ROUTINE", "URGENT", "ASAP", "STAT"]);

/** Valid task code values (CoCM-specific) */
const TaskCodeEnum = z.enum([
  "ASSESSMENT_DUE",
  "CONTACT_OVERDUE",
  "CONSULTATION_NEEDED",
  "BILLING_THRESHOLD",
  "CONSENT_RENEWAL",
  "CLINICAL_ESCALATION",
  "SCORE_WORSENING",
  "MANUAL",
]);

/** Schema for creating a manual task (intent=PROPOSAL) */
export const CreateTaskSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  code: TaskCodeEnum.default("MANUAL"),
  priority: TaskPriorityEnum.default("ROUTINE"),
  description: z
    .string()
    .min(1, "Description is required")
    .max(1000, "Description must be 1000 characters or fewer"),
  focusType: z.string().optional(),
  focusId: z.string().optional(),
  ownerId: z.string().optional(),
  executionStart: z.coerce.date().optional(),
  executionEnd: z.coerce.date().optional(),
});

export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

/**
 * Schema for updating a task (status transition, reassignment).
 *
 * Status transitions are validated server-side, not in Zod,
 * because valid transitions depend on the current status.
 */
export const UpdateTaskSchema = z.object({
  status: TaskStatusEnum.optional(),
  ownerId: z.string().optional().or(z.literal("")),
  businessStatus: z.string().max(100).optional(),
  output: z.record(z.string(), z.unknown()).optional(),
});

export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;

/** Schema for task list query parameters */
export const TaskQuerySchema = z.object({
  status: TaskStatusEnum.optional(),
  priority: TaskPriorityEnum.optional(),
  code: TaskCodeEnum.optional(),
  ownerId: z.string().optional(),
  patientId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type TaskQueryInput = z.infer<typeof TaskQuerySchema>;

/**
 * Valid status transitions for FHIR Task lifecycle.
 *
 * REQUESTED → ACCEPTED → IN_PROGRESS → COMPLETED | FAILED
 * Any non-terminal status → CANCELLED
 */
const TERMINAL_STATUSES = new Set(["COMPLETED", "FAILED", "CANCELLED"]);

const VALID_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["REQUESTED", "CANCELLED"],
  REQUESTED: ["ACCEPTED", "IN_PROGRESS", "CANCELLED"],
  RECEIVED: ["ACCEPTED", "IN_PROGRESS", "CANCELLED"],
  ACCEPTED: ["IN_PROGRESS", "COMPLETED", "FAILED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "FAILED", "CANCELLED"],
};

/**
 * Check if a status transition is valid.
 *
 * @param from - Current task status
 * @param to - Desired new status
 * @returns true if the transition is allowed
 */
export function isValidTransition(from: string, to: string): boolean {
  if (TERMINAL_STATUSES.has(from)) return false;
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Check if a status is terminal (task is done).
 */
export function isTerminalStatus(status: string): boolean {
  return TERMINAL_STATUSES.has(status);
}
