/**
 * Global search API.
 *
 * GET /api/search?q=term — Search across patients, MRNs, and assessments
 *
 * Returns categorized results for display in the global search bar.
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { successResponse, handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();

    if (!q || q.length < 2) {
      return successResponse({ patients: [], total: 0 });
    }

    // Search patients by name and MRN
    const patients = await prisma.patient.findMany({
      where: {
        isActive: true,
        OR: [
          { firstName: { contains: q, mode: "insensitive" } },
          { lastName: { contains: q, mode: "insensitive" } },
          { mrn: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        mrn: true,
        dateOfBirth: true,
        episodes: {
          where: { status: "ACTIVE" },
          take: 1,
          select: { id: true },
        },
      },
      orderBy: { lastName: "asc" },
      take: 10,
    });

    const results = patients.map((p) => ({
      id: p.id,
      name: `${p.lastName}, ${p.firstName}`,
      mrn: p.mrn,
      dateOfBirth: p.dateOfBirth,
      hasActiveEpisode: p.episodes.length > 0,
      url: `/patients/${p.id}`,
    }));

    return successResponse({ patients: results, total: results.length });
  } catch (error) {
    return handleApiError(error);
  }
}
