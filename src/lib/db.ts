/**
 * Prisma client singleton for database access.
 *
 * Uses globalThis caching to prevent multiple PrismaClient instances
 * during Next.js hot reloading in development.
 *
 * @example
 * ```ts
 * import { prisma } from "@/lib/db"
 * const patients = await prisma.patient.findMany()
 * ```
 */
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
