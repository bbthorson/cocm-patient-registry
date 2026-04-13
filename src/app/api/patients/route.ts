/**
 * API routes for patients.
 *
 * GET  /api/patients — List/search patients (paginated)
 * POST /api/patients — Create a new patient
 *
 * TODO: On patient creation, fire async HIE query (CommonWell / TEFCA QHIN)
 * to discover prior records. See docs/INTEGRATION_ROADMAP.md
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAuditEntry } from "@/lib/audit";
import { requirePermission, isErrorResponse } from "@/lib/api-auth";
import { PatientQuerySchema, CreatePatientSchema } from "@/lib/patients/schemas";
import {
  successResponse,
  handleApiError,
  unauthorized,
  parseBody,
  parseQuery,
} from "@/lib/api-helpers";
import { ConflictError } from "@/lib/errors";
import type { Prisma } from "@/generated/prisma/client";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { searchParams } = new URL(request.url);
    const query = parseQuery(searchParams, PatientQuerySchema);

    // Build where clause
    const where: Prisma.PatientWhereInput = {};

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.pcpId) {
      where.pcpId = query.pcpId;
    }

    if (query.search) {
      const term = query.search;
      where.OR = [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
        { mrn: { contains: term, mode: "insensitive" } },
      ];
    }

    const skip = (query.page - 1) * query.pageSize;

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        include: {
          pcp: { select: { id: true, name: true } },
          episodes: {
            where: { status: "ACTIVE" },
            take: 1,
            select: { id: true, status: true, startDate: true },
          },
          consents: {
            where: { status: "ACTIVE" },
            take: 1,
            select: { id: true, status: true },
          },
        },
        orderBy: { [query.sortBy]: query.sortDir },
        skip,
        take: query.pageSize,
      }),
      prisma.patient.count({ where }),
    ]);

    return successResponse({
      patients,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requirePermission("patient:create");
    if (isErrorResponse(session)) return session;

    const body = await parseBody(request, CreatePatientSchema);

    // Check for duplicate MRN
    const existing = await prisma.patient.findUnique({
      where: { mrn: body.mrn },
    });
    if (existing) {
      throw new ConflictError(`A patient with MRN '${body.mrn}' already exists`);
    }

    const patient = await prisma.patient.create({
      data: {
        mrn: body.mrn,
        firstName: body.firstName,
        lastName: body.lastName,
        dateOfBirth: new Date(body.dateOfBirth),
        gender: body.gender,
        phone: body.phone || undefined,
        email: body.email || undefined,
        address: body.address as Prisma.InputJsonValue | undefined,
        insurance: body.insurance as Prisma.InputJsonValue | undefined,
        pcpId: body.pcpId || undefined,
        referralSource: body.referralSource || undefined,
      },
    });

    await createAuditEntry({
      userId: session.user.id,
      action: "CREATE",
      entityType: "Patient",
      entityId: patient.id,
    });

    return successResponse(patient, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
