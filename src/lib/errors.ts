/**
 * Custom error classes for consistent error handling across the application.
 *
 * All errors extend AppError which provides a statusCode and machine-readable code.
 * Use handleApiError() in API routes to convert these to proper HTTP responses.
 */

/**
 * Base application error with HTTP status code and machine-readable error code.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = "INTERNAL_ERROR"
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Resource not found (404) */
export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    super(
      id ? `${resource} with id '${id}' not found` : `${resource} not found`,
      404,
      "NOT_FOUND"
    );
  }
}

/** Input validation failed (422) */
export class ValidationError extends AppError {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message, 422, "VALIDATION_ERROR");
  }
}

/** User does not have permission (403) */
export class ForbiddenError extends AppError {
  constructor(message: string = "You do not have permission to perform this action") {
    super(message, 403, "FORBIDDEN");
  }
}

/** User is not authenticated (401) */
export class UnauthorizedError extends AppError {
  constructor(message: string = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
}

/** Resource conflict (409) — e.g., duplicate MRN */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, "CONFLICT");
  }
}

/** Compliance gate violation (422) — e.g., missing consent for time tracking */
export class ComplianceError extends AppError {
  constructor(
    message: string,
    public readonly gate: string
  ) {
    super(message, 422, "COMPLIANCE_VIOLATION");
  }
}
