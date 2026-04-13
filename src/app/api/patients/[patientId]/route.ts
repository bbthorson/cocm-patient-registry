/**
 * API routes for a single patient.
 *
 * GET   /api/patients/:patientId — Get patient details with related data
 * PATCH /api/patients/:patientId — Update patient demographics
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry, diffChanges } from "@/lib/audit";
import { UpdatePatientSchema } from "@/lib/patients/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
} from "@/lib/api-helpers";
import { NotFoundError } from "@/lib/errors";
import { checkAllGates } from "@/lib/compliance/gates";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;

    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      include: {
        pcp: { select: { id: true, name: true, role: true } },
        episodes: {
          orderBy: { startDate: "desc" },
          include: {
            careTeamMembers: {
              include: {
                user: { select: { id: true, name: true, role: true } },
              },
            },
          },
        },
        consents: { orderBy: { consentDate: "desc" } },
        assessmentScores: {
          orderBy: { administeredAt: "desc" },
          take: 20,
          include: {
            performer: { select: { name: true } },
          },
        },
        medications: {
          orderBy: [{ status: "asc" }, { startDate: "desc" }],
        },
        consultations: {
          orderBy: { consultationDate: "desc" },
          take: 10,
          include: {
            consultant: { select: { name: true } },
          },
        },
        contacts: {
          orderBy: { date: "desc" },
          take: 10,
        },
      },
    });

    if (!patient) throw new NotFoundError("Patient", patientId);

    // Check compliance gates
    const compliance = await checkAllGates(patientId);

    return successResponse({ patient, compliance });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;
    const body = await parseBody(request, UpdatePatientSchema);

    const existing = await prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!existing) throw new NotFoundError("Patient", patientId);

    // Build update data, only including provided fields
    const updateData: Prisma.PatientUpdateInput = {};
    if (body.firstName !== undefined) updateData.firstName = body.firstName;
    if (body.lastName !== undefined) updateData.lastName = body.lastName;
    if (body.dateOfBirth !== undefined)
      updateData.dateOfBirth = new Date(body.dateOfBirth);
    if (body.gender !== undefined) updateData.gender = body.gender;
    if (body.phone !== undefined) updateData.phone = body.phone || null;
    if (body.email !== undefined) updateData.email = body.email || null;
    if (body.address !== undefined)
      updateData.address = body.address as Prisma.InputJsonValue;
    if (body.insurance !== undefined)
      updateData.insurance = body.insurance as Prisma.InputJsonValue;
    if (body.pcpId !== undefined)
      updateData.pcp = body.pcpId
        ? { connect: { id: body.pcpId } }
        : { disconnect: true };
    if (body.referralSource !== undefined)
      updateData.referralSource = body.referralSource;

    const updated = await prisma.patient.update({
      where: { id: patientId },
      data: updateData,
    });

    const changes = diffChanges(
      existing as unknown as Record<string, unknown>,
      updated as unknown as Record<string, unknown>
    );

    await createAuditEntry({
      userId: session.user.id,
      action: "UPDATE",
      entityType: "Patient",
      entityId: patientId,
      changes,
    });

    return successResponse(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
