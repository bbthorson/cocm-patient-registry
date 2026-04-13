/**
 * Patient detail page — single-patient deep view with tabbed interface.
 *
 * Tabs: Overview, Assessments, Medications, Contacts, Consultations, Billing, Notes
 */
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { checkAllGates } from "@/lib/compliance/gates";
import { ComplianceIndicators } from "@/components/patient/compliance-indicators";
import { EnrollmentBanner } from "@/components/patient/enrollment-banner";
import { PatientTasksCard } from "@/components/patient/patient-tasks-card";
import { PatientTabs } from "@/components/patient/patient-tabs";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const { id } = await params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      pcp: { select: { id: true, name: true } },
      episodes: {
        orderBy: { startDate: "desc" },
        include: {
          careTeamMembers: {
            include: {
              user: { select: { id: true, name: true, role: true } },
            },
          },
        },
      },
      consents: { orderBy: { consentDate: "desc" } },
      assessmentScores: {
        orderBy: { administeredAt: "desc" },
        take: 20,
        include: {
          performer: { select: { name: true } },
        },
      },
      medications: {
        orderBy: [{ status: "asc" }, { startDate: "desc" }],
      },
      consultations: {
        orderBy: { consultationDate: "desc" },
        take: 10,
        include: {
          consultant: { select: { name: true } },
        },
      },
      contacts: {
        orderBy: { date: "desc" },
        take: 10,
      },
      timeEntries: {
        orderBy: { startTime: "desc" },
        take: 20,
        include: {
          practitioner: { select: { name: true } },
        },
      },
    },
  });

  if (!patient) notFound();

  const compliance = await checkAllGates(id);
  const activeEpisode = patient.episodes.find((e) => e.status === "ACTIVE");
  const activeConsent = patient.consents.find((c) => c.status === "ACTIVE");

  // Fetch care team options for enrollment (only if not fully enrolled)
  const [bhcms, consultants] = !activeEpisode
    ? await Promise.all([
        prisma.user.findMany({
          where: { role: "BHCM", isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        prisma.user.findMany({
          where: { role: "PSYCHIATRIC_CONSULTANT", isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
      ])
    : [[], []];

  // Fetch open tasks for the patient
  const patientTasks = await prisma.task.findMany({
    where: {
      patientId: id,
      status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] },
    },
    select: { id: true, priority: true, code: true, description: true, status: true },
    orderBy: [{ priority: "desc" }, { authoredOn: "asc" }],
    take: 10,
  });

  // Calculate age
  const today = new Date();
  const birth = new Date(patient.dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  return (
    <div className="space-y-6">
      {/* Patient header */}
      <div className="rounded-lg border bg-white p-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {patient.lastName}, {patient.firstName}
            </h1>
            <div className="mt-1 flex items-center gap-4 text-sm text-gray-500">
              <span>MRN: {patient.mrn}</span>
              <span>
                DOB: {formatDate(patient.dateOfBirth)} ({age}y)
              </span>
              <span className="capitalize">{patient.gender}</span>
              {patient.phone && <span>{patient.phone}</span>}
            </div>
            <div className="mt-2 flex items-center gap-3 text-sm">
              {patient.pcp && (
                <span className="text-gray-500">
                  PCP: {patient.pcp.name}
                </span>
              )}
              {activeEpisode && (
                <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                  Active Episode since{" "}
                  {formatDate(activeEpisode.startDate)}
                </span>
              )}
              {!activeEpisode && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                  Not Enrolled
                </span>
              )}
            </div>
          </div>

          {/* Compliance gates */}
          <ComplianceIndicators compliance={compliance} />
        </div>
      </div>

      {/* Enrollment banner (shows if consent or episode is missing) */}
      <EnrollmentBanner
        patientId={id}
        patientName={`${patient.lastName}, ${patient.firstName}`}
        hasActiveConsent={!!activeConsent}
        hasActiveEpisode={!!activeEpisode}
        userRole={session.user.role}
        bhcms={bhcms}
        consultants={consultants}
      />

      {/* Open tasks card */}
      <PatientTasksCard patientId={id} tasks={patientTasks} />

      {/* Tabbed content */}
      <PatientTabs
        patient={patient}
        activeEpisode={activeEpisode ?? null}
        activeConsent={activeConsent ?? null}
        compliance={compliance}
        userRole={session.user.role}
      />
    </div>
  );
}
