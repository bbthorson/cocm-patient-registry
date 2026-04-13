/**
 * API routes for patient episodes.
 *
 * GET  /api/patients/:patientId/episodes — List episodes
 * POST /api/patients/:patientId/episodes — Create a new CoCM episode
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { CreateEpisodeSchema } from "@/lib/episodes/schemas";
import { checkGate1_Consent } from "@/lib/compliance/gates";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError, ComplianceError, ConflictError } from "@/lib/errors";
import type { EpisodeStatus, Role } from "@/generated/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;

    const episodes = await prisma.episode.findMany({
      where: { patientId },
      include: {
        careTeamMembers: {
          include: {
            user: { select: { id: true, name: true, role: true } },
          },
        },
      },
      orderBy: { startDate: "desc" },
    });

    return successResponse(episodes);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;
    const body = await parseBody(request, CreateEpisodeSchema);

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundError("Patient", patientId);

    // Gate 1: Consent must be active
    const consentGate = await checkGate1_Consent(patientId);
    if (!consentGate.passed) {
      throw new ComplianceError(consentGate.message, "GATE_1_CONSENT");
    }

    // Check for existing active episode
    const existingActive = await prisma.episode.findFirst({
      where: { patientId, status: "ACTIVE" },
    });
    if (existingActive) {
      throw new ConflictError(
        "Patient already has an active episode. Finish or cancel it before creating a new one."
      );
    }

    // Create episode with care team in a transaction
    const episode = await prisma.$transaction(async (tx) => {
      const ep = await tx.episode.create({
        data: {
          patientId,
          status: "ACTIVE" as EpisodeStatus,
          startDate: new Date(body.startDate),
          diagnoses: body.diagnoses as object[],
        },
      });

      // Create care team members
      const careTeamData = [];

      if (body.careTeam?.bhcmId) {
        careTeamData.push({
          episodeId: ep.id,
          userId: body.careTeam.bhcmId,
          role: "BHCM" as Role,
        });
      }

      if (body.careTeam?.consultantId) {
        careTeamData.push({
          episodeId: ep.id,
          userId: body.careTeam.consultantId,
          role: "PSYCHIATRIC_CONSULTANT" as Role,
        });
      }

      if (body.careTeam?.pcpId) {
        careTeamData.push({
          episodeId: ep.id,
          userId: body.careTeam.pcpId,
          role: "PCP" as Role,
        });
      } else if (patient.pcpId) {
        // Auto-assign patient's PCP
        careTeamData.push({
          episodeId: ep.id,
          userId: patient.pcpId,
          role: "PCP" as Role,
        });
      }

      if (careTeamData.length > 0) {
        await tx.careTeamMember.createMany({ data: careTeamData });
      }

      return tx.episode.findUnique({
        where: { id: ep.id },
        include: {
          careTeamMembers: {
            include: {
              user: { select: { id: true, name: true, role: true } },
            },
          },
        },
      });
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Episode",
      entityId: episode!.id,
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after episode creation:", taskErr);
    }

    return successResponse(episode, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
