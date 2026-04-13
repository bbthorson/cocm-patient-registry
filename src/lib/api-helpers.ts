/**
 * API route helper functions for consistent request handling.
 *
 * Provides standardized error handling, response formatting, and
 * request body validation for all API routes.
 */
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import {
  AppError,
  UnauthorizedError,
  ValidationError,
} from "@/lib/errors";
import type { ApiError, ApiSuccess } from "@/types/api";

/**
 * Create a success JSON response.
 *
 * @param data - Response payload
 * @param status - HTTP status code (default: 200)
 * @returns NextResponse with success wrapper
 */
export function successResponse<T>(
  data: T,
  status: number = 200
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ success: true as const, data }, { status });
}

/**
 * Create an error JSON response.
 *
 * @param code - Machine-readable error code
 * @param message - Human-readable error message
 * @param status - HTTP status code
 * @param fieldErrors - Optional per-field validation errors
 * @returns NextResponse with error wrapper
 */
export function errorResponse(
  code: string,
  message: string,
  status: number,
  fieldErrors?: Record<string, string[]>
): NextResponse<ApiError> {
  return NextResponse.json(
    {
      success: false as const,
      error: { code, message, ...(fieldErrors && { fieldErrors }) },
    },
    { status }
  );
}

/** Convenience: 401 Unauthorized response */
export function unauthorized(
  message: string = "Authentication required"
): NextResponse<ApiError> {
  return errorResponse("UNAUTHORIZED", message, 401);
}

/** Convenience: 403 Forbidden response */
export function forbidden(
  message: string = "You do not have permission to perform this action"
): NextResponse<ApiError> {
  return errorResponse("FORBIDDEN", message, 403);
}

/**
 * Convert any caught error into a proper API error response.
 *
 * Handles:
 * - ZodError → 422 with field-level errors
 * - AppError subclasses → their respective status codes
 * - Unknown errors → 500 Internal Server Error (no stack trace exposed)
 *
 * @param error - The caught error
 * @returns NextResponse with appropriate error format
 */
export function handleApiError(error: unknown): NextResponse<ApiError> {
  // Zod validation errors → 422 with field details
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const path = issue.path.join(".");
      if (!fieldErrors[path]) fieldErrors[path] = [];
      fieldErrors[path].push(issue.message);
    }
    return errorResponse(
      "VALIDATION_ERROR",
      "Request validation failed",
      422,
      fieldErrors
    );
  }

  // Custom application errors → their status code
  if (error instanceof AppError) {
    const fieldErrors =
      error instanceof ValidationError ? error.fieldErrors : undefined;
    return errorResponse(error.code, error.message, error.statusCode, fieldErrors);
  }

  // Unknown errors → 500 (never expose internal details)
  console.error("Unhandled API error:", error);
  return errorResponse(
    "INTERNAL_ERROR",
    "An unexpected error occurred",
    500
  );
}

/**
 * Parse and validate a request body against a Zod schema.
 *
 * @param request - The incoming Request object
 * @param schema - Zod schema to validate against
 * @returns Validated and typed request body
 * @throws ZodError if validation fails (caught by handleApiError)
 */
export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<T> {
  const body = await request.json();
  return schema.parse(body);
}

/**
 * Parse and validate URL search params against a Zod schema.
 *
 * @param searchParams - URL search parameters
 * @param schema - Zod schema to validate against
 * @returns Validated and typed query parameters
 * @throws ZodError if validation fails
 */
export function parseQuery<T>(
  searchParams: URLSearchParams,
  schema: ZodSchema<T>
): T {
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });
  return schema.parse(params);
}
