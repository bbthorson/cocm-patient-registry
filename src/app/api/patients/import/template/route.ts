/**
 * GET /api/patients/import/template — Download CSV template for patient import.
 *
 * Returns a CSV file with headers and two example rows.
 * Browser will prompt a file download.
 */
import { NextResponse } from "next/server";
import { generatePatientCsvTemplate } from "@/lib/import/csv-validator";

export async function GET() {
  const csv = generatePatientCsvTemplate();

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="careframe-patient-import-template.csv"',
    },
  });
}
