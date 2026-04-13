/**
 * Systematic Caseload Review (SCR) page.
 *
 * Two-panel layout: patient list on the left, detail/consultation panel on the right.
 * Designed for the weekly psychiatric consultation session.
 */
import { auth } from "@/lib/auth";
import { getScrCaseload } from "@/lib/scr/queries";
import { ScrWorkspace } from "@/components/scr/scr-workspace";

export default async function ScrPage() {
  const session = await auth();
  if (!session?.user) return null;

  const caseload = await getScrCaseload();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Systematic Caseload Review
        </h1>
        <p className="text-sm text-gray-500">
          {caseload.length} patient{caseload.length !== 1 ? "s" : ""} for
          review
        </p>
      </div>

      <ScrWorkspace
        patients={JSON.parse(JSON.stringify(caseload))}
        currentUserId={session.user.id}
        userRole={session.user.role}
      />
    </div>
  );
}
