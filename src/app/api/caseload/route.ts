/**
 * API route for the caseload list.
 *
 * GET /api/caseload — Fetch aggregated caseload data for the BHCM home screen
 */
import { auth } from "@/lib/auth";
import { getCaseloadData } from "@/lib/caseload/queries";
import {
  successResponse,
  handleApiError,
  unauthorized,
} from "@/lib/api-helpers";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { searchParams } = new URL(request.url);

    const caseload = await getCaseloadData({
      bhcmId: searchParams.get("bhcmId") ?? undefined,
      pcpId: searchParams.get("pcpId") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      sortBy: (searchParams.get("sortBy") as "patientName" | "latestPhq9" | "latestGad7" | "daysSinceLastContact" | "billingMinutes") ?? undefined,
      sortDir: (searchParams.get("sortDir") as "asc" | "desc") ?? undefined,
      riskFlagTypes: searchParams.get("riskFlags")?.split(",").filter(Boolean) ?? undefined,
    });

    return successResponse(caseload);
  } catch (error) {
    return handleApiError(error);
  }
}
