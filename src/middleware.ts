/**
 * Next.js middleware for authentication.
 *
 * Uses the edge-safe auth config (no Prisma/bcrypt imports).
 * Only checks for valid JWT — role-based access is enforced at the page level.
 */
import NextAuth from "next-auth";
import authConfig from "@/lib/auth.config";

export const { auth: middleware } = NextAuth(authConfig);

export default middleware;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|login|unauthorized|api/auth|api/openapi\\.json).*)",
  ],
};
