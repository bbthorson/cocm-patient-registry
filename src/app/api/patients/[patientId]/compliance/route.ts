/**
 * API route for patient compliance gate checks.
 *
 * GET /api/patients/:patientId/compliance — Check all 4 CMS compliance gates
 */
import { auth } from "@/lib/auth";
import { checkAllGates } from "@/lib/compliance/gates";
import {
  successResponse,
  handleApiError,
  unauthorized,
} from "@/lib/api-helpers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user) return unauthorized();

    const { patientId } = await params;
    const { searchParams } = new URL(request.url);
    const billingPeriod = searchParams.get("billingPeriod") ?? undefined;

    const compliance = await checkAllGates(patientId, billingPeriod);

    return successResponse(compliance);
  } catch (error) {
    return handleApiError(error);
  }
}
