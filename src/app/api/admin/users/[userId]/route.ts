/**
 * API routes for a single user (admin only).
 *
 * GET   /api/admin/users/:userId — Get user details
 * PATCH /api/admin/users/:userId — Update user (name, role, active status)
 */
import { prisma } from "@/lib/db";
import { createAuditEntry, diffChanges } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { UpdateUserSchema } from "@/lib/admin/schemas";
import {
  successResponse,
  handleApiError,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import type { Role } from "@/generated/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await requirePermission("user:read");
    if (isErrorResponse(session)) return session;

    const { userId } = await params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        npi: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) throw new NotFoundError("User", userId);

    return successResponse(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await requirePermission("user:update");
    if (isErrorResponse(session)) return session;

    const { userId } = await params;
    const body = await parseBody(request, UpdateUserSchema);

    const existing = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!existing) throw new NotFoundError("User", userId);

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name: body.name ?? undefined,
        role: (body.role as Role) ?? undefined,
        npi: body.npi !== undefined ? (body.npi || null) : undefined,
        credential: body.credential !== undefined ? (body.credential || null) : undefined,
        isActive: body.isActive ?? undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        npi: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const changes = diffChanges(
      existing as unknown as Record<string, unknown>,
      updated as unknown as Record<string, unknown>
    );

    await createAuditEntry({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      changes,
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
