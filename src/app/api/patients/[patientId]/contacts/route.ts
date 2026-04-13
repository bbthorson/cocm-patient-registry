/**
 * API routes for patient contacts.
 *
 * POST /api/patients/:patientId/contacts — Log a new contact
 */
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { successResponse, handleApiError } from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import { z } from "zod";
import type { ContactType } from "@/generated/prisma/client";

const CreateContactSchema = z.object({
  type: z.enum(["PHONE", "VIDEO", "IN_PERSON", "PORTAL_MESSAGE", "EMAIL"]),
  date: z.string().datetime(),
  duration: z.number().int().min(1).optional(),
  successful: z.boolean().default(true),
  notes: z.string().max(2000).optional(),
  nextContactDate: z.string().datetime().optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await requirePermission("contact:create");
    if (isErrorResponse(session)) return session;

    const { patientId } = await params;
    const body = CreateContactSchema.parse(await request.json());

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundError("Patient", patientId);

    const contact = await prisma.patientContact.create({
      data: {
        patientId,
        type: body.type as ContactType,
        date: new Date(body.date),
        duration: body.duration,
        successful: body.successful,
        notes: body.notes,
        nextContactDate: body.nextContactDate ? new Date(body.nextContactDate) : undefined,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "PatientContact",
      entityId: contact.id,
    });

    try {
      const { evaluateTasksForPatient } = await import("@/lib/tasks/evaluate");
      await evaluateTasksForPatient(patientId);
    } catch (taskErr) {
      console.error("Task evaluation failed after contact creation:", taskErr);
    }

    return successResponse(contact, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
