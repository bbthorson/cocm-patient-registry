/**
 * API routes for user management (admin only).
 *
 * GET  /api/admin/users — List all users
 * POST /api/admin/users — Create a new user
 */
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { CreateUserSchema } from "@/lib/admin/schemas";
import {
  successResponse,
  handleApiError,
  parseBody,
} from "@/lib/api-helpers";
import { ConflictError } from "@/lib/errors";
import { hashSync } from "bcryptjs";
import type { Role } from "@/generated/prisma/client";

export async function GET() {
  try {
    const session = await requirePermission("user:read");
    if (isErrorResponse(session)) return session;

    const users = await prisma.user.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        npi: true,
        isActive: true,
        createdAt: true,
      },
    });

    return successResponse(users);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission("user:create");
    if (isErrorResponse(session)) return session;

    const body = await parseBody(request, CreateUserSchema);

    // Check for duplicate email
    const existing = await prisma.user.findUnique({
      where: { email: body.email },
    });
    if (existing) {
      throw new ConflictError(`A user with email '${body.email}' already exists`);
    }

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash: hashSync(body.password, 10),
        name: body.name,
        role: body.role as Role,
        npi: body.npi || undefined,
        credential: body.credential || undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        npi: true,
        isActive: true,
        createdAt: true,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "User",
      entityId: user.id,
    });

    return successResponse(user, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
