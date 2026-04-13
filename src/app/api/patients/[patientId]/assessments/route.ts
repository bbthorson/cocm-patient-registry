/**
 * API routes for patient assessments.
 *
 * GET  /api/patients/:patientId/assessments — List assessment history
 * POST /api/patients/:patientId/assessments — Create a new assessment
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { scoreAssessment, getInstrument } from "@/lib/assessments";
import { CreateAssessmentSchema, AssessmentQuerySchema } from "@/lib/assessments/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
  parseQuery,
} from "@/lib/api-helpers";
import { NotFoundError, ComplianceError } from "@/lib/errors";
import type { InstrumentType } from "@/generated/prisma/client";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;
    const { searchParams } = new URL(request.url);
    const query = parseQuery(searchParams, AssessmentQuerySchema);

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundError("Patient", patientId);

    const where = {
      patientId,
      ...(query.instrumentType && { instrumentType: query.instrumentType as InstrumentType }),
    };

    const [assessments, total] = await Promise.all([
      prisma.assessmentScore.findMany({
        where,
        include: {
          performer: { select: { name: true } },
          responses: { orderBy: { questionNumber: "asc" as const } },
        },
        orderBy: { administeredAt: "desc" },
        take: query.limit,
        skip: query.offset,
      }),
      prisma.assessmentScore.count({ where }),
    ]);

    return successResponse({
      assessments,
      pagination: {
        total,
        limit: query.limit,
        offset: query.offset,
      },
    });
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
    const body = await parseBody(request, CreateAssessmentSchema);

    // Verify patient and episode exist
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundError("Patient", patientId);

    const episode = await prisma.episode.findFirst({
      where: { id: body.episodeId, patientId, status: "ACTIVE" },
    });
    if (!episode) {
      throw new ComplianceError(
        "Patient must have an active episode before assessments can be recorded",
        "GATE_2_EPISODE"
      );
    }

    // Score the assessment
    const instrument = getInstrument(body.instrumentType);
    const scored = scoreAssessment(body.instrumentType, body.responses);

    // Create assessment score and responses in a transaction
    const assessment = await prisma.$transaction(async (tx) => {
      const score = await tx.assessmentScore.create({
        data: {
          patientId,
          episodeId: body.episodeId,
          instrumentType: body.instrumentType as InstrumentType,
          totalScore: scored.totalScore,
          severity: scored.severity,
          loincCode: scored.loincCode,
          administeredAt: new Date(body.administeredAt),
          performerId: session.user.id,
        },
      });

      // Create item-level responses
      const responseData = body.responses.map((value, index) => {
        const question = instrument.questions[index]!;
        const responseOption = question.responseOptions.find(
          (o) => o.value === value
        );
        return {
          assessmentScoreId: score.id,
          patientId,
          questionNumber: question.number,
          questionText: question.text,
          itemLoincCode: question.loincCode,
          responseValue: value,
          responseText: responseOption?.text ?? String(value),
        };
      });

      await tx.assessmentResponse.createMany({ data: responseData });

      return score;
    });

    // Audit log
    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "AssessmentScore",
      entityId: assessment.id,
      changes: {
        instrumentType: { old: null, new: body.instrumentType },
        totalScore: { old: null, new: scored.totalScore },
        severity: { old: null, new: scored.severity },
      },
    });

    // Evaluate task rules (non-blocking — don't fail the response if this errors)
    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after assessment creation:", taskErr);
    }

    return successResponse(
      {
        assessment,
        scoring: {
          totalScore: scored.totalScore,
          severity: scored.severity,
          hasSafetyAlert: scored.hasSafetyAlert,
          safetyAlerts: scored.safetyAlerts,
          isPositiveScreen: scored.isPositiveScreen,
          isInRemission: scored.isInRemission,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
