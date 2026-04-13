/**
 * Auth.js (NextAuth v5) — Server-side auth with Prisma + bcrypt.
 *
 * This file extends the edge-safe config with the full authorize() logic
 * that queries the database. Only imported in server components and API routes.
 *
 * For middleware (Edge Runtime), use auth.config.ts instead.
 *
 * @see https://authjs.dev/getting-started/installation
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";
import authConfig from "@/lib/auth.config";
import type { Role } from "@/types/roles";
import { UnauthorizedError, ForbiddenError } from "@/lib/errors";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || !user.isActive) {
          return null;
        }

        const isValid = await compare(password, user.passwordHash);
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role as Role,
        };
      },
    }),
  ],
});

/** Session type from auth() */
interface AuthSession {
  user: {
    id: string;
    email: string;
    name: string;
    role: Role;
  };
}

/**
 * Require that the current session has one of the specified roles.
 *
 * @param session - Current auth session (from `await auth()`)
 * @param allowedRoles - Roles that are allowed to proceed
 * @throws UnauthorizedError if no session
 * @throws ForbiddenError if role check fails
 */
export function requireRole(
  session: AuthSession | null,
  ...allowedRoles: Role[]
): asserts session is AuthSession {
  if (!session?.user) {
    throw new UnauthorizedError();
  }
  if (!allowedRoles.includes(session.user.role)) {
    throw new ForbiddenError(
      `Role '${session.user.role}' is not authorized. Required: ${allowedRoles.join(", ")}`
    );
  }
}
