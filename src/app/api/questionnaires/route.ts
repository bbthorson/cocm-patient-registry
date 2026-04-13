/**
 * API route for listing available FHIR Questionnaire instruments.
 *
 * GET /api/questionnaires — List all active questionnaires
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { successResponse, handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const questionnaires = await prisma.questionnaire.findMany({
      where: { status: "active" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        instrumentType: true,
        name: true,
        version: true,
        fhirResource: true,
        scoringConfig: true,
      },
    });

    return successResponse(questionnaires);
  } catch (error) {
    return handleApiError(error);
  }
}
