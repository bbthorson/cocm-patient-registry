/**
 * API routes for patient consent.
 *
 * GET  /api/patients/:patientId/consent — Get consent status
 * POST /api/patients/:patientId/consent — Record new consent
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { CreateConsentSchema } from "@/lib/consent/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError, ConflictError } from "@/lib/errors";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;

    const consents = await prisma.consent.findMany({
      where: { patientId },
      orderBy: { consentDate: "desc" },
    });

    const activeConsent = consents.find((c) => c.status === "ACTIVE");

    return successResponse({
      hasActiveConsent: !!activeConsent,
      activeConsent: activeConsent ?? null,
      history: consents,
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
    const body = await parseBody(request, CreateConsentSchema);

    // Verify patient exists
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundError("Patient", patientId);

    // Check for existing active consent
    const existingActive = await prisma.consent.findFirst({
      where: { patientId, status: "ACTIVE" },
    });
    if (existingActive) {
      throw new ConflictError(
        "Patient already has an active consent. Revoke it before recording a new one."
      );
    }

    const consent = await prisma.consent.create({
      data: {
        patientId,
        status: "ACTIVE",
        scope: body.scope,
        consentDate: new Date(body.consentDate),
        documentReference: body.documentReference ?? undefined,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Consent",
      entityId: consent.id,
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after consent creation:", taskErr);
    }

    return successResponse(consent, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
