/**
 * Caseload list page — the BHCM's primary daily view.
 *
 * Dense, sortable, filterable table showing all active patients with:
 * - PHQ-9/GAD-7 scores + sparkline trends
 * - Days since last contact
 * - Billing minutes + progress toward threshold
 * - Risk flag indicators
 */
import { auth } from "@/lib/auth";
import { getCaseloadData } from "@/lib/caseload/queries";
import { CaseloadSummary } from "@/components/caseload/caseload-summary";
import { CaseloadTable } from "@/components/caseload/caseload-table";
import { CaseloadFilters } from "@/components/caseload/caseload-filters";

interface SearchParams {
  search?: string;
  sortBy?: string;
  sortDir?: string;
  riskFlags?: string;
}

export default async function CaseloadPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const params = await searchParams;

  const caseload = await getCaseloadData({
    search: params.search ?? undefined,
    sortBy: (params.sortBy as "patientName" | "latestPhq9" | "latestGad7" | "daysSinceLastContact" | "billingMinutes") ?? undefined,
    sortDir: (params.sortDir as "asc" | "desc") ?? undefined,
    riskFlagTypes: params.riskFlags?.split(",").filter(Boolean) ?? undefined,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Caseload</h1>
        <p className="text-sm text-gray-500">
          {caseload.length} active patient{caseload.length !== 1 ? "s" : ""}
        </p>
      </div>

      <CaseloadSummary caseload={caseload} />
      <CaseloadFilters
        defaults={{
          search: params.search ?? "",
          riskFlags: params.riskFlags ?? "",
        }}
      />
      <CaseloadTable
        rows={caseload}
        currentSort={params.sortBy ?? "patientName"}
        currentDir={params.sortDir ?? "asc"}
      />
    </div>
  );
}
