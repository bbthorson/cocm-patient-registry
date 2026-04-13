/**
 * Shared API response types for consistent request/response contracts.
 *
 * All API routes return either ApiSuccess or ApiError, wrapped in ApiResponse.
 * This ensures clients can always check `success` to determine the response type.
 */

/** Successful API response */
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

/** Paginated API response */
export interface ApiPaginatedSuccess<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

/** Error API response */
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    fieldErrors?: Record<string, string[]>;
  };
}

/** Union type for all API responses */
export type ApiResponse<T> = ApiSuccess<T> | ApiError;
export type ApiPaginatedResponse<T> = ApiPaginatedSuccess<T> | ApiError;
