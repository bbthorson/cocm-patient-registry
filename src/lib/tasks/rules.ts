/**
 * Task rules engine — interface and types.
 *
 * Each rule evaluates a patient's current clinical state and returns
 * whether an open task should exist for that condition. The orchestrator
 * (evaluate.ts) handles deduplication and database operations.
 *
 * Rules are pure functions with no side effects — they receive data
 * and return a decision. This makes them easy to test in isolation.
 */
import type { TaskCode, TaskPriority } from "@/generated/prisma/client";

/** Context passed to every rule for evaluation */
export interface RuleContext {
  patientId: string;
  episodeId: string | null;
  /** Current billing period in YYYY-MM format */
  billingPeriod: string;
  now: Date;
}

/** Result of evaluating a single rule */
export interface TaskRuleResult {
  /** Should an open task exist for this condition? */
  shouldExist: boolean;
  /** Task priority (only relevant if shouldExist = true) */
  priority: TaskPriority;
  /** Human-readable description of the action needed */
  description: string;
  /** Polymorphic focus reference (e.g., Episode, BillingEvent) */
  focusType?: string;
  focusId?: string;
  /** Structured context from the rule evaluation */
  input?: Record<string, unknown>;
  /** Resolution context if the condition was met (only if shouldExist = false) */
  output?: Record<string, unknown>;
}

/** Interface that all task rules implement */
export interface TaskRule {
  /** Which TaskCode this rule produces */
  code: TaskCode;
  /** Evaluate whether a task should exist for the given patient context */
  evaluate(ctx: RuleContext): Promise<TaskRuleResult>;
}
