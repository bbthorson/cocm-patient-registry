/**
 * API routes for patient medications.
 *
 * POST /api/patients/:patientId/medications — Add a medication
 */
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { successResponse, handleApiError } from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import { z } from "zod";

const CreateMedicationSchema = z.object({
  episodeId: z.string().min(1),
  name: z.string().min(1, "Medication name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  frequency: z.string().default("once daily"),
  prescriber: z.string().optional(),
  rxnormCode: z.string().optional(),
  startDate: z.string().date(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await requirePermission("medication:create");
    if (isErrorResponse(session)) return session;

    const { patientId } = await params;
    const body = CreateMedicationSchema.parse(await request.json());

    const patient = await prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundError("Patient", patientId);

    const medication = await prisma.medication.create({
      data: {
        patientId,
        episodeId: body.episodeId,
        name: body.name,
        dosage: body.dosage,
        frequency: body.frequency,
        prescriber: body.prescriber,
        rxnormCode: body.rxnormCode,
        startDate: new Date(body.startDate),
        status: "ACTIVE",
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Medication",
      entityId: medication.id,
    });

    return successResponse(medication, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
