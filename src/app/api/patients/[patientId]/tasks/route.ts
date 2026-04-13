/**
 * Patient tasks API — list tasks for a specific patient.
 *
 * GET /api/patients/[patientId]/tasks — List tasks for a patient
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import {
  successResponse,
  unauthorized,
  forbidden,
  handleApiError,
  parseQuery,
} from "@/lib/api-helpers";
import { TaskQuerySchema } from "@/lib/tasks/schemas";
import type { Role } from "@/types/roles";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();
    if (!hasPermission(session.user.role as Role, "task:read"))
      return forbidden();

    const { patientId } = await params;
    const { searchParams } = new URL(request.url);
    const query = parseQuery(searchParams, TaskQuerySchema);

    const where: Prisma.TaskWhereInput = {
      patientId,
      ...(query.status && { status: query.status }),
      ...(query.code && { code: query.code }),
    };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        include: {
          owner: { select: { id: true, name: true } },
          requester: { select: { id: true, name: true } },
        },
        orderBy: [
          { priority: "desc" },
          { authoredOn: "asc" },
        ],
        skip: query.offset,
        take: query.limit,
      }),
      prisma.task.count({ where }),
    ]);

    return successResponse({ tasks, total });
  } catch (error) {
    return handleApiError(error);
  }
}
