/**
 * Single task API — get details and update status.
 *
 * GET   /api/tasks/[taskId] — Get task with patient and owner details
 * PATCH /api/tasks/[taskId] — Update status (transitions), reassign owner
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import {
  successResponse,
  unauthorized,
  forbidden,
  errorResponse,
  handleApiError,
  parseBody,
} from "@/lib/api-helpers";
import { createAuditEntry, diffChanges } from "@/lib/audit";
import { UpdateTaskSchema, isValidTransition, isTerminalStatus } from "@/lib/tasks/schemas";
import type { Role } from "@/types/roles";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();
    if (!hasPermission(session.user.role as Role, "task:read"))
      return forbidden();

    const { taskId } = await params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, mrn: true },
        },
        owner: { select: { id: true, name: true } },
        requester: { select: { id: true, name: true } },
      },
    });

    if (!task) {
      return errorResponse("NOT_FOUND", "Task not found", 404);
    }

    return successResponse(task);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();
    if (!hasPermission(session.user.role as Role, "task:update"))
      return forbidden();

    const { taskId } = await params;
    const body = await parseBody(request, UpdateTaskSchema);

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
    });
    if (!existing) {
      return errorResponse("NOT_FOUND", "Task not found", 404);
    }

    // Validate status transition if changing status
    if (body.status && body.status !== existing.status) {
      if (!isValidTransition(existing.status, body.status)) {
        return errorResponse(
          "INVALID_TRANSITION",
          `Cannot transition from ${existing.status} to ${body.status}`,
          400
        );
      }
    }

    // Build update data
    const updateData: Record<string, unknown> = {};
    if (body.status) updateData.status = body.status;
    if (body.ownerId !== undefined) {
      updateData.ownerId = body.ownerId || null;
    }
    if (body.businessStatus !== undefined) {
      updateData.businessStatus = body.businessStatus;
    }
    if (body.output) updateData.output = body.output;

    // If transitioning to terminal status, clear dedupKey so future tasks can be created
    if (body.status && isTerminalStatus(body.status)) {
      updateData.dedupKey = null;
      if (body.status === "COMPLETED" && !updateData.output) {
        updateData.output = { resolvedBy: session.user.id, resolvedAt: new Date().toISOString() };
      }
    }

    // If accepting or starting, set execution start
    if (body.status === "ACCEPTED" || body.status === "IN_PROGRESS") {
      if (!existing.executionStart) {
        updateData.executionStart = new Date();
      }
    }

    // If completing, set execution end
    if (body.status && isTerminalStatus(body.status)) {
      updateData.executionEnd = new Date();
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: updateData,
      include: {
        patient: { select: { id: true, firstName: true, lastName: true } },
        owner: { select: { id: true, name: true } },
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Task",
      entityId: taskId,
      changes: diffChanges(
        { status: existing.status, ownerId: existing.ownerId, businessStatus: existing.businessStatus },
        { status: updated.status, ownerId: updated.ownerId, businessStatus: updated.businessStatus }
      ),
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
