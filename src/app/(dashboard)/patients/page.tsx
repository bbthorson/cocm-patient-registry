/**
 * Patient list page — browse, search, and manage patient records.
 *
 * TODO: On patient creation, fire async HIE query (CommonWell / TEFCA QHIN)
 * to discover prior records. See docs/INTEGRATION_ROADMAP.md
 */
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { PatientSearch } from "@/components/patient/patient-search";
import type { Prisma } from "@/generated/prisma/client";

interface SearchParams {
  search?: string;
  bhcm?: string;
  page?: string;
}

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const params = await searchParams;
  const search = params.search ?? "";
  const bhcmFilter = params.bhcm ?? "";
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 25;

  const where: Prisma.PatientWhereInput = {
    isActive: true,
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { mrn: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    // Filter by BHCM: patient must have an active episode with this BHCM on the care team
    ...(bhcmFilter
      ? {
          episodes: {
            some: {
              status: "ACTIVE",
              careTeamMembers: { some: { userId: bhcmFilter, role: "BHCM" } },
            },
          },
        }
      : {}),
  };

  // Fetch BHCM list for the filter dropdown
  const bhcmsPromise = prisma.user.findMany({
    where: { role: "BHCM", isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const [patients, total, bhcms] = await Promise.all([
    prisma.patient.findMany({
      where,
      include: {
        pcp: { select: { name: true } },
        episodes: {
          where: { status: "ACTIVE" },
          take: 1,
          select: { id: true, status: true },
        },
        consents: {
          where: { status: "ACTIVE" },
          take: 1,
          select: { id: true },
        },
      },
      orderBy: { lastName: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.patient.count({ where }),
    bhcmsPromise,
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-gray-500">
            {total} patient{total !== 1 ? "s" : ""} in registry
          </p>
        </div>
        <Link
          href="/patients/new"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          + New Patient
        </Link>
      </div>

      <PatientSearch defaultSearch={search} defaultBhcm={bhcmFilter} bhcms={bhcms} />

      {/* Patient table */}
      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Name
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                MRN
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                DOB
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                PCP
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Status
              </th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">
                Consent
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {patients.map((patient) => (
              <tr key={patient.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    href={`/patients/${patient.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {patient.lastName}, {patient.firstName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-500">{patient.mrn}</td>
                <td className="px-4 py-3 text-gray-500">
                  {formatDate(patient.dateOfBirth)}
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {patient.pcp?.name ?? "—"}
                </td>
                <td className="px-4 py-3">
                  {patient.episodes.length > 0 ? (
                    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                      Enrolled
                    </span>
                  ) : (
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                      Not Enrolled
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {patient.consents.length > 0 ? (
                    <span className="text-green-600" title="Active consent">
                      ✓
                    </span>
                  ) : (
                    <span className="text-red-500" title="No active consent">
                      ✗
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {patients.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-gray-400"
                >
                  {search || bhcmFilter
                    ? "No patients match the current filters"
                    : "No patients in registry"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/patients?search=${search}&bhcm=${bhcmFilter}&page=${page - 1}`}
                className="rounded border px-3 py-1 hover:bg-gray-50"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/patients?search=${search}&bhcm=${bhcmFilter}&page=${page + 1}`}
                className="rounded border px-3 py-1 hover:bg-gray-50"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
