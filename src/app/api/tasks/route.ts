/**
 * Task queue API — list and create tasks.
 *
 * GET  /api/tasks — List tasks with optional filters (status, priority, code, owner, patient)
 * POST /api/tasks — Create a manual task (intent=PROPOSAL)
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import {
  successResponse,
  unauthorized,
  forbidden,
  handleApiError,
  parseBody,
  parseQuery,
} from "@/lib/api-helpers";
import { createAuditEntry } from "@/lib/audit";
import { CreateTaskSchema, TaskQuerySchema } from "@/lib/tasks/schemas";
import type { Role } from "@/types/roles";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();
    if (!hasPermission(session.user.role as Role, "task:read"))
      return forbidden();

    const { searchParams } = new URL(request.url);
    const query = parseQuery(searchParams, TaskQuerySchema);

    const where: Prisma.TaskWhereInput = {
      ...(query.status && { status: query.status }),
      ...(query.priority && { priority: query.priority }),
      ...(query.code && { code: query.code }),
      ...(query.ownerId && { ownerId: query.ownerId }),
      ...(query.patientId && { patientId: query.patientId }),
    };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          patient: { select: { id: true, firstName: true, lastName: true, mrn: true } },
          owner: { select: { id: true, name: true } },
          requester: { select: { id: true, name: true } },
        },
        orderBy: [
          { priority: "desc" }, // STAT > ASAP > URGENT > ROUTINE
          { authoredOn: "asc" }, // Oldest first within same priority
        ],
        skip: query.offset,
        take: query.limit,
      }),
      prisma.task.count({ where }),
    ]);

    return successResponse({ tasks, total, limit: query.limit, offset: query.offset });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();
    if (!hasPermission(session.user.role as Role, "task:create"))
      return forbidden();

    const body = await parseBody(request, CreateTaskSchema);

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: body.patientId },
      select: { id: true },
    });
    if (!patient) {
      return handleApiError(new Error("Patient not found"));
    }

    const task = await prisma.task.create({
      data: {
        status: "REQUESTED",
        intent: "PROPOSAL", // Manual tasks are always proposals
        priority: body.priority,
        code: body.code,
        description: body.description,
        patientId: body.patientId,
        focusType: body.focusType,
        focusId: body.focusId,
        ownerId: body.ownerId ?? session.user.id,
        requesterId: session.user.id,
        executionStart: body.executionStart,
        executionEnd: body.executionEnd,
        // Manual tasks use a unique dedupKey (never deduped)
        dedupKey: `MANUAL:${body.patientId}:${Date.now()}`,
      },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true } },
        owner: { select: { id: true, name: true } },
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Task",
      entityId: task.id,
      changes: {
        code: { old: null, new: task.code },
        description: { old: null, new: task.description },
        priority: { old: null, new: task.priority },
      },
    });

    return successResponse(task, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
