/**
 * Form field wrapper with inline validation error display.
 *
 * Wraps any input element and shows a red error message below it
 * when validation fails. Keeps field-level errors close to the
 * input for immediate user feedback.
 */
"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  error,
  required,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="text-xs text-gray-400">{hint}</p>
      )}
    </div>
  );
}

/**
 * Simple client-side validation helpers.
 * These complement the server-side Zod validation.
 */
export function validateRequired(value: string, fieldName: string): string | undefined {
  if (!value.trim()) return `${fieldName} is required`;
  return undefined;
}

export function validateMinutes(value: number): string | undefined {
  if (value <= 0) return "Must be at least 1 minute";
  if (value > 480) return "Cannot exceed 8 hours (480 minutes)";
  return undefined;
}

export function validateDate(value: string, fieldName: string): string | undefined {
  if (!value) return `${fieldName} is required`;
  const date = new Date(value);
  if (isNaN(date.getTime())) return "Invalid date";
  return undefined;
}

export function validateFutureDate(value: string, fieldName: string): string | undefined {
  const base = validateDate(value, fieldName);
  if (base) return base;
  if (new Date(value) < new Date(new Date().toDateString())) {
    return "Date cannot be in the past";
  }
  return undefined;
}
