/**
 * API routes for patient consultations.
 *
 * GET  /api/patients/:patientId/consultations — List consultation history
 * POST /api/patients/:patientId/consultations — Document a new consultation
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { CreateConsultationSchema } from "@/lib/scr/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;

    const consultations = await prisma.consultation.findMany({
      where: { patientId },
      include: {
        consultant: { select: { name: true } },
      },
      orderBy: { consultationDate: "desc" },
    });

    return successResponse(consultations);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    // Only CONSULTANT and ADMIN can document consultations
    const session = await requirePermission("consultation:create");
    if (isErrorResponse(session)) return session;

    const { patientId } = await params;
    const body = await parseBody(request, CreateConsultationSchema);

    // Verify patient and episode
    const episode = await prisma.episode.findFirst({
      where: { id: body.episodeId, patientId, status: "ACTIVE" },
    });
    if (!episode) throw new NotFoundError("Active episode", body.episodeId);

    const consultation = await prisma.consultation.create({
      data: {
        patientId,
        episodeId: body.episodeId,
        consultantId: session.user.id,
        consultationDate: new Date(body.consultationDate),
        recommendations: body.recommendations,
        medicationChanges: (body.medicationChanges as Prisma.InputJsonValue) ?? undefined,
        diagnosisUpdates: (body.diagnosisUpdates as Prisma.InputJsonValue) ?? undefined,
        followUpPlan: body.followUpPlan ?? undefined,
        implementationStatus: "PENDING",
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Consultation",
      entityId: consultation.id,
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after consultation creation:", taskErr);
    }

    return successResponse(consultation, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
