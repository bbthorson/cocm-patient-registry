/**
 * API route authorization helpers.
 *
 * Combines session checking with permission checking for API routes.
 * Use these in API route handlers for consistent auth + authz.
 */
import { auth } from "@/lib/auth";
import { hasPermission, type Permission } from "@/lib/permissions";
import { unauthorized, forbidden } from "@/lib/api-helpers";
import type { Role } from "@/types/roles";

/** Authenticated session with typed user */
export interface AuthenticatedSession {
  user: {
    id: string;
    email: string;
    name: string;
    role: Role;
  };
}

/**
 * Require authentication and a specific permission.
 *
 * @param permission - Required permission
 * @returns The authenticated session, or a NextResponse error
 *
 * @example
 * ```ts
 * const result = await requirePermission("patient:create");
 * if (result instanceof NextResponse) return result; // 401 or 403
 * const session = result; // Typed session
 * ```
 */
export async function requirePermission(
  permission: Permission
): Promise<AuthenticatedSession | ReturnType<typeof unauthorized>> {
  const session = await auth();

  if (!session?.user) {
    return unauthorized();
  }

  if (!hasPermission(session.user.role as Role, permission)) {
    return forbidden(
      `Your role (${session.user.role}) does not have permission: ${permission}`
    );
  }

  return session as unknown as AuthenticatedSession;
}

/**
 * Check if a result from requirePermission is an error response.
 */
export function isErrorResponse(
  result: AuthenticatedSession | ReturnType<typeof unauthorized>
): result is ReturnType<typeof unauthorized> {
  return result !== null && typeof result === "object" && "status" in result;
}
