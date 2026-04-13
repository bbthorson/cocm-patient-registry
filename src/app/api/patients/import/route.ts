/**
 * POST /api/patients/import — Bulk patient import from CSV.
 *
 * Accepts a CSV file as the request body (Content-Type: text/csv)
 * or as multipart/form-data with a "file" field.
 *
 * Validation is all-or-nothing: if any row fails, the entire import
 * is rejected with a detailed error report. No partial inserts.
 *
 * Pass 1-3 happen in the CSV validator (headers, fields, cross-row).
 * Pass 4 (database uniqueness) happens here before the transaction.
 *
 * Query params:
 *   ?dryRun=true — validate only, do not insert
 *
 * Requires: ADMIN or BHCM role
 */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  validatePatientCsv,
  type CsvRowError,
  type ParsedPatientRow,
} from "@/lib/import/csv-validator";
import { createAuditEntry } from "@/lib/audit";
import { hasPermission } from "@/lib/permissions";
import type { Role } from "@/types/roles";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { success: false, error: { message: "Unauthorized" } },
      { status: 401 }
    );
  }

  if (!hasPermission(session.user.role as Role, "patient:create")) {
    return NextResponse.json(
      { success: false, error: { message: "Insufficient permissions" } },
      { status: 403 }
    );
  }

  const dryRun = request.nextUrl.searchParams.get("dryRun") === "true";

  // -------------------------------------------------------------------------
  // Extract CSV text from request
  // -------------------------------------------------------------------------

  let csvText: string;
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: { message: "No file provided. Upload a CSV file as the 'file' field." } },
        { status: 400 }
      );
    }
    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json(
        { success: false, error: { message: "File must be a .csv file" } },
        { status: 400 }
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: { message: "File must be under 5MB" } },
        { status: 400 }
      );
    }
    csvText = await file.text();
  } else if (
    contentType.includes("text/csv") ||
    contentType.includes("text/plain")
  ) {
    csvText = await request.text();
  } else {
    return NextResponse.json(
      {
        success: false,
        error: {
          message:
            "Invalid Content-Type. Use multipart/form-data with a 'file' field, or text/csv with the CSV as the body.",
        },
      },
      { status: 400 }
    );
  }

  if (!csvText.trim()) {
    return NextResponse.json(
      { success: false, error: { message: "CSV file is empty" } },
      { status: 400 }
    );
  }

  // -------------------------------------------------------------------------
  // Pass 1-3: CSV validation (headers, fields, cross-row)
  // -------------------------------------------------------------------------

  const validationResult = validatePatientCsv(csvText);

  if (!validationResult.valid) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: `Validation failed with ${validationResult.errors.length} error(s)`,
          details: validationResult.errors,
        },
        rowCount: validationResult.rowCount,
      },
      { status: 422 }
    );
  }

  // -------------------------------------------------------------------------
  // Pass 4: Database uniqueness checks
  // -------------------------------------------------------------------------

  const dbErrors: CsvRowError[] = [];
  const rows = validationResult.rows;

  // Check MRN uniqueness against existing patients
  const mrns = rows
    .map((r) => r.mrn)
    .filter((m): m is string => !!m);

  if (mrns.length > 0) {
    const existingMrns = await prisma.patient.findMany({
      where: { mrn: { in: mrns } },
      select: { mrn: true },
    });
    const existingMrnSet = new Set(
      existingMrns.map((p) => p.mrn?.toLowerCase())
    );

    for (let i = 0; i < rows.length; i++) {
      const mrn = rows[i]!.mrn;
      if (mrn && existingMrnSet.has(mrn.toLowerCase())) {
        dbErrors.push({
          row: i + 2,
          field: "mrn",
          message: `mrn "${mrn}" already exists in the database`,
        });
      }
    }
  }

  // Check email uniqueness against existing patients
  const emails = rows
    .map((r) => r.email)
    .filter((e): e is string => !!e);

  if (emails.length > 0) {
    const existingEmails = await prisma.patient.findMany({
      where: { email: { in: emails } },
      select: { email: true },
    });
    const existingEmailSet = new Set(
      existingEmails.map((p) => p.email?.toLowerCase())
    );

    for (let i = 0; i < rows.length; i++) {
      const email = rows[i]!.email;
      if (email && existingEmailSet.has(email.toLowerCase())) {
        dbErrors.push({
          row: i + 2,
          field: "email",
          message: `email "${email}" already exists in the database`,
        });
      }
    }
  }

  if (dbErrors.length > 0) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: `Database validation failed with ${dbErrors.length} error(s)`,
          details: dbErrors,
        },
        rowCount: rows.length,
      },
      { status: 422 }
    );
  }

  // -------------------------------------------------------------------------
  // Dry run — return validation success without inserting
  // -------------------------------------------------------------------------

  if (dryRun) {
    return NextResponse.json({
      success: true,
      dryRun: true,
      rowCount: rows.length,
      message: `Validation passed. ${rows.length} patient(s) ready for import.`,
    });
  }

  // -------------------------------------------------------------------------
  // Insert patients in a single transaction (all-or-nothing)
  // -------------------------------------------------------------------------

  try {
    const patients = await prisma.$transaction(
      rows.map((row: ParsedPatientRow) =>
        prisma.patient.create({
          data: {
            firstName: row.firstName,
            lastName: row.lastName,
            dateOfBirth: new Date(row.dateOfBirth),
            gender: row.gender.toUpperCase() as "MALE" | "FEMALE" | "OTHER" | "UNKNOWN",
            mrn: row.mrn!,
            ...(row.phone && { phone: row.phone }),
            ...(row.email && { email: row.email }),
            ...(row.referralSource && { referralSource: row.referralSource }),
            isActive: true,
          },
          select: { id: true, firstName: true, lastName: true, mrn: true },
        })
      )
    );

    // Audit log for the bulk import
    await createAuditEntry({
      userId: session.user.id,
      action: "BULK_IMPORT",
      entityType: "Patient",
      entityId: "bulk",
      reason: `Imported ${rows.length} patient(s): ${patients.map((p) => p.mrn).join(", ")}`,
    });

    return NextResponse.json({
      success: true,
      dryRun: false,
      rowCount: rows.length,
      patients: patients.map((p) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        mrn: p.mrn,
      })),
      message: `Successfully imported ${rows.length} patient(s).`,
    });
  } catch (error) {
    console.error("Patient bulk import failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: "Import failed during database insert. No patients were created.",
        },
      },
      { status: 500 }
    );
  }
}
