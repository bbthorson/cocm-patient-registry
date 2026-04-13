/**
 * New patient creation page.
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PatientForm } from "@/components/patient/patient-form";

export default async function NewPatientPage() {
  const session = await auth();
  if (!session?.user) return null;

  // Fetch PCPs for the assignment dropdown
  const pcps = await prisma.user.findMany({
    where: { role: "PCP", isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">New Patient</h1>
        <p className="text-sm text-gray-500">
          Register a new patient in the CoCM registry
        </p>
      </div>

      <div className="rounded-lg border bg-white p-6">
        <PatientForm pcps={pcps} />
      </div>
    </div>
  );
}
