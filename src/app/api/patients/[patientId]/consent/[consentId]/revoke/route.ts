/**
 * API route to revoke a patient consent.
 *
 * POST /api/patients/:patientId/consent/:consentId/revoke
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { RevokeConsentSchema } from "@/lib/consent/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError, ValidationError } from "@/lib/errors";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string; consentId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId, consentId } = await params;
    const body = await parseBody(request, RevokeConsentSchema);

    const consent = await prisma.consent.findFirst({
      where: { id: consentId, patientId },
    });
    if (!consent) throw new NotFoundError("Consent", consentId);

    if (consent.status !== "ACTIVE") {
      throw new ValidationError(
        `Cannot revoke consent with status '${consent.status}'. Only active consents can be revoked.`
      );
    }

    const updated = await prisma.consent.update({
      where: { id: consentId },
      data: {
        status: "REVOKED",
        revokedDate: new Date(body.revokedDate),
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Consent",
      entityId: consentId,
      changes: {
        status: { old: "ACTIVE", new: "REVOKED" },
      },
      reason: "Consent revoked",
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after consent revocation:", taskErr);
    }

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
