/**
 * NextAuth.js API route handler.
 * Handles all /api/auth/* requests (sign in, sign out, session, etc.)
 */
import { handlers } from "@/lib/auth";

export const { GET, POST } = handlers;
