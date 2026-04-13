/**
 * API routes for a single episode.
 *
 * GET   /api/patients/:patientId/episodes/:episodeId — Get episode details
 * PATCH /api/patients/:patientId/episodes/:episodeId — Update episode status
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { UpdateEpisodeStatusSchema } from "@/lib/episodes/schemas";
import { isValidTransition } from "@/lib/episodes/state-machine";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type { EpisodeStatus } from "@/generated/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patientId: string; episodeId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId, episodeId } = await params;

    const episode = await prisma.episode.findFirst({
      where: { id: episodeId, patientId },
      include: {
        careTeamMembers: {
          include: {
            user: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    if (!episode) throw new NotFoundError("Episode", episodeId);

    return successResponse(episode);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ patientId: string; episodeId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId, episodeId } = await params;
    const body = await parseBody(request, UpdateEpisodeStatusSchema);

    const episode = await prisma.episode.findFirst({
      where: { id: episodeId, patientId },
    });
    if (!episode) throw new NotFoundError("Episode", episodeId);

    // Validate status transition
    if (!isValidTransition(episode.status, body.status)) {
      throw new ValidationError(
        `Cannot transition from '${episode.status}' to '${body.status}'. ` +
          `Valid transitions from '${episode.status}': ${
            require("@/lib/episodes/state-machine").getAvailableTransitions(episode.status).join(", ") || "none (terminal state)"
          }`
      );
    }

    const updated = await prisma.episode.update({
      where: { id: episodeId },
      data: {
        status: body.status as EpisodeStatus,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
        dischargeReason: body.dischargeReason ?? undefined,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Episode",
      entityId: episodeId,
      changes: {
        status: { old: episode.status, new: body.status },
      },
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
