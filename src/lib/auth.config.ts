/**
 * Auth.js configuration — Edge Runtime compatible.
 *
 * This file contains the auth config WITHOUT Prisma or bcrypt imports.
 * It's used by middleware (Edge Runtime) for session verification only.
 * The full authorize() logic with DB access is in auth.ts.
 *
 * @see https://authjs.dev/guides/edge-compatibility
 */
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "@/types/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
    };
  }

  interface User {
    role: Role;
  }
}

declare module "next-auth" {
  interface JWT {
    id: string;
    role: Role;
  }
}

/**
 * Auth config shared between middleware (edge) and server.
 * The authorize function is overridden in auth.ts for server-side use.
 */
export default {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role: Role }).role;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      return session;
    },
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;

      // Public routes
      if (
        pathname.startsWith("/login") ||
        pathname.startsWith("/unauthorized") ||
        pathname.startsWith("/api/auth")
      ) {
        return true;
      }

      // Protect everything else
      return isLoggedIn;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 15 * 60, // 15 minutes — HIPAA session timeout
  },
} satisfies NextAuthConfig;
