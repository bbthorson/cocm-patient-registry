/**
 * Tabbed content for the patient detail page.
 *
 * Tabs: Assessments, Medications, Contacts, Consultations, Billing
 */
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/utils";
import { ScoreBadge } from "@/components/assessments/score-badge";
import {
  AssessmentAction,
  TimeEntryAction,
  ContactAction,
  MedicationAction,
  NoteAction,
} from "@/components/patient/patient-actions";
import { hasPermission, type Permission } from "@/lib/permissions";
import type { Role } from "@/types/roles";
import type { ComplianceStatus } from "@/lib/compliance/gates";

// Types for the serialized patient data from the server
interface PatientTabsProps {
  patient: {
    id: string;
    assessmentScores: Array<{
      id: string;
      instrumentType: string;
      totalScore: number;
      severity: string;
      administeredAt: Date | string;
      performer: { name: string };
    }>;
    medications: Array<{
      id: string;
      name: string;
      dosage: string;
      frequency: string;
      status: string;
      prescriber: string | null;
      startDate: Date | string;
      endDate: Date | string | null;
    }>;
    contacts: Array<{
      id: string;
      type: string;
      date: Date | string;
      duration: number | null;
      successful: boolean;
      notes: string | null;
    }>;
    consultations: Array<{
      id: string;
      consultationDate: Date | string;
      recommendations: string;
      implementationStatus: string;
      consultant: { name: string };
    }>;
    timeEntries: Array<{
      id: string;
      activityType: string;
      description: string | null;
      durationMinutes: number;
      billingPeriod: string;
      startTime: Date | string;
      practitioner: { name: string };
    }>;
    consents: Array<{
      id: string;
      status: string;
      consentDate: Date | string;
    }>;
    episodes: Array<{
      id: string;
      status: string;
      startDate: Date | string;
      careTeamMembers: Array<{
        role: string;
        user: { name: string };
      }>;
    }>;
  };
  activeEpisode: { id: string } | null;
  activeConsent: { id: string } | null;
  compliance: ComplianceStatus;
}

/** Tab definitions with required permissions */
const TABS = [
  { key: "tasks", label: "Tasks", permission: "task:read" },
  { key: "assessments", label: "Assessments", permission: "assessment:read" },
  { key: "medications", label: "Medications", permission: "medication:read" },
  { key: "contacts", label: "Contacts", permission: "contact:read" },
  { key: "consultations", label: "Consultations", permission: "consultation:read" },
  { key: "billing", label: "Billing", permission: "billing:read" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function PatientTabs({
  patient,
  activeEpisode,
  activeConsent,
  compliance,
  userRole,
}: PatientTabsProps & { userRole: string }) {
  // Filter tabs by role permissions
  const visibleTabs = TABS.filter((tab) =>
    hasPermission(userRole as Role, tab.permission as Permission)
  );

  const [activeTab, setActiveTab] = useState<TabKey>(
    (visibleTabs[0]?.key ?? "assessments") as TabKey
  );

  return (
    <div>
      {/* Tab bar */}
      <div className="border-b">
        <nav className="flex gap-4">
          {visibleTabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "border-b-2 px-1 py-3 text-sm font-medium transition-colors",
                activeTab === tab.key
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div className="mt-4">
        {activeTab === "tasks" && (
          <TasksTab patientId={patient.id} />
        )}
        {activeTab === "assessments" && (
          <AssessmentsTab
            scores={patient.assessmentScores}
            patientId={patient.id}
            patientName={`${(patient as unknown as { lastName: string }).lastName}, ${(patient as unknown as { firstName: string }).firstName}`}
            episodeId={activeEpisode?.id ?? ""}
            canAdminister={!!activeEpisode && hasPermission(userRole as Role, "assessment:create")}
          />
        )}
        {activeTab === "medications" && (
          <MedicationsTab
            medications={patient.medications}
            patientId={patient.id}
            patientName={`${(patient as unknown as { lastName: string }).lastName}, ${(patient as unknown as { firstName: string }).firstName}`}
            episodeId={activeEpisode?.id ?? ""}
            canAdd={!!activeEpisode && hasPermission(userRole as Role, "medication:create")}
          />
        )}
        {activeTab === "contacts" && (
          <ContactsTab
            contacts={patient.contacts}
            patientId={patient.id}
            patientName={`${(patient as unknown as { lastName: string }).lastName}, ${(patient as unknown as { firstName: string }).firstName}`}
            canAdd={hasPermission(userRole as Role, "contact:create")}
          />
        )}
        {activeTab === "consultations" && (
          <ConsultationsTab consultations={patient.consultations} />
        )}
        {activeTab === "billing" && (
          <BillingTab
            timeEntries={patient.timeEntries}
            compliance={compliance}
            patientId={patient.id}
            patientName={`${(patient as unknown as { lastName: string }).lastName}, ${(patient as unknown as { firstName: string }).firstName}`}
            episodeId={activeEpisode?.id ?? ""}
            canLog={!!activeEpisode && hasPermission(userRole as Role, "time_entry:create")}
          />
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Tab Content Components
// =============================================================================

function AssessmentsTab({
  scores,
  patientId,
  patientName,
  episodeId,
  canAdminister,
}: {
  scores: PatientTabsProps["patient"]["assessmentScores"];
  patientId: string;
  patientName: string;
  episodeId: string;
  canAdminister: boolean;
}) {
  return (
    <div className="space-y-4">
      {canAdminister && (
        <div className="flex justify-end">
          <AssessmentAction patientId={patientId} patientName={patientName} episodeId={episodeId} />
        </div>
      )}
      {scores.length === 0 ? (
        <EmptyState message="No assessments recorded yet. Use the &quot;+ Assessment&quot; button above to administer one." />
      ) : (
    <div className="rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Instrument</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Score</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Severity</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Performed By</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {scores.map((score) => (
            <tr key={score.id}>
              <td className="px-4 py-3 text-gray-500">
                {formatDate(score.administeredAt)}
              </td>
              <td className="px-4 py-3 font-medium">{score.instrumentType}</td>
              <td className="px-4 py-3">
                <ScoreBadge
                  instrumentType={score.instrumentType}
                  score={score.totalScore}
                />
              </td>
              <td className="px-4 py-3 text-gray-500">{score.severity}</td>
              <td className="px-4 py-3 text-gray-500">{score.performer.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
      )}
    </div>
  );
}

function MedicationsTab({
  medications,
  patientId,
  patientName,
  episodeId,
  canAdd,
}: {
  medications: PatientTabsProps["patient"]["medications"];
  patientId: string;
  patientName: string;
  episodeId: string;
  canAdd: boolean;
}) {
  return (
    <div className="space-y-4">
      {canAdd && (
        <div className="flex justify-end">
          <MedicationAction patientId={patientId} patientName={patientName} episodeId={episodeId} />
        </div>
      )}
      {medications.length === 0 ? (
        <EmptyState message="No medications recorded. Use the &quot;+ Medication&quot; button above to add one." />
      ) : (
    <div className="rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Medication</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Dosage</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Frequency</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Start Date</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Prescriber</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {medications.map((med) => (
            <tr key={med.id}>
              <td className="px-4 py-3 font-medium">{med.name}</td>
              <td className="px-4 py-3">{med.dosage}</td>
              <td className="px-4 py-3 text-gray-500">{med.frequency}</td>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    med.status === "ACTIVE"
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  )}
                >
                  {med.status}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-500">
                {formatDate(med.startDate)}
              </td>
              <td className="px-4 py-3 text-gray-500">{med.prescriber ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
      )}
    </div>
  );
}

function ContactsTab({
  contacts,
  patientId,
  patientName,
  canAdd,
}: {
  contacts: PatientTabsProps["patient"]["contacts"];
  patientId: string;
  patientName: string;
  canAdd: boolean;
}) {
  return (
    <div className="space-y-4">
      {canAdd && (
        <div className="flex justify-end">
          <ContactAction patientId={patientId} patientName={patientName} />
        </div>
      )}
      {contacts.length === 0 ? (
        <EmptyState message="No contacts recorded. Use the &quot;+ Contact&quot; button above to log a patient contact." />
      ) : (
    <div className="rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Date</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Type</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Duration</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Reached</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Notes</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {contacts.map((contact) => (
            <tr key={contact.id}>
              <td className="px-4 py-3 text-gray-500">
                {formatDate(contact.date)}
              </td>
              <td className="px-4 py-3">{contact.type.replace("_", " ")}</td>
              <td className="px-4 py-3 text-gray-500">
                {contact.duration ? `${contact.duration} min` : "—"}
              </td>
              <td className="px-4 py-3">
                {contact.successful ? (
                  <span className="text-green-600">Yes</span>
                ) : (
                  <span className="text-red-500">No</span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-500 truncate max-w-xs">
                {contact.notes ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
      )}
    </div>
  );
}

function ConsultationsTab({
  consultations,
}: {
  consultations: PatientTabsProps["patient"]["consultations"];
}) {
  if (consultations.length === 0) {
    return <EmptyState message="No consultations documented yet. Consultations are created during Systematic Caseload Review (SCR)." />;
  }

  return (
    <div className="space-y-4">
      {consultations.map((consult) => (
        <div key={consult.id} className="rounded-lg border bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {formatDate(consult.consultationDate)} — {consult.consultant.name}
            </div>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                consult.implementationStatus === "IMPLEMENTED"
                  ? "bg-green-50 text-green-700"
                  : consult.implementationStatus === "DECLINED"
                    ? "bg-red-50 text-red-700"
                    : "bg-yellow-50 text-yellow-700"
              )}
            >
              {consult.implementationStatus}
            </span>
          </div>
          <p className="mt-2 text-sm text-gray-700">{consult.recommendations}</p>
        </div>
      ))}
    </div>
  );
}

function BillingTab({
  timeEntries,
  compliance,
  patientId,
  patientName,
  episodeId,
  canLog,
}: {
  timeEntries: PatientTabsProps["patient"]["timeEntries"];
  compliance: ComplianceStatus;
  patientId: string;
  patientName: string;
  episodeId: string;
  canLog: boolean;
}) {
  // Group time entries by billing period
  const byPeriod = new Map<string, typeof timeEntries>();
  for (const entry of timeEntries) {
    const period = entry.billingPeriod;
    if (!byPeriod.has(period)) byPeriod.set(period, []);
    byPeriod.get(period)!.push(entry);
  }

  return (
    <div className="space-y-6">
      {canLog && (
        <div className="flex justify-end">
          <TimeEntryAction patientId={patientId} patientName={patientName} episodeId={episodeId} />
        </div>
      )}
      {/* Compliance status */}
      <div className="rounded-lg border bg-white p-4">
        <h3 className="text-sm font-medium text-gray-900">Compliance Status</h3>
        <div className="mt-2 space-y-1">
          {compliance.gates.map((gate) => (
            <div key={gate.gate} className="flex items-center gap-2 text-sm">
              <span className={gate.passed ? "text-green-600" : "text-red-500"}>
                {gate.passed ? "✓" : "✗"}
              </span>
              <span className="text-gray-600">{gate.message}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Time entries by period */}
      {Array.from(byPeriod.entries()).map(([period, entries]) => {
        const totalMinutes = entries.reduce(
          (sum, e) => sum + e.durationMinutes,
          0
        );

        return (
          <div key={period} className="rounded-lg border bg-white">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h3 className="font-medium">{period}</h3>
              <span className="text-sm text-gray-500">
                {totalMinutes} minutes total
              </span>
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y">
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2 text-gray-500">
                      {formatDate(entry.startTime)}
                    </td>
                    <td className="px-4 py-2">
                      {entry.activityType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {entry.durationMinutes} min
                    </td>
                    <td className="px-4 py-2 text-gray-500">
                      {entry.practitioner.name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}

      {timeEntries.length === 0 && (
        <EmptyState message="No time entries recorded. Use the &quot;+ Log Time&quot; button above to track billable time." />
      )}
    </div>
  );
}

// =============================================================================
// Tasks Tab — fetches task history client-side
// =============================================================================

function TasksTab({ patientId }: { patientId: string }) {
  const [tasks, setTasks] = useState<Array<{
    id: string; status: string; priority: string; code: string;
    description: string; authoredOn: string; businessStatus: string | null;
    owner?: { name: string } | null;
  }> | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch on mount
  useState(() => {
    fetch(`/api/patients/${patientId}/tasks?limit=50`)
      .then((r) => r.json())
      .then((r) => {
        if (r.success) setTasks(r.data.tasks);
      })
      .finally(() => setLoading(false));
  });

  if (loading) {
    return <div className="rounded-lg border bg-white p-12 text-center text-gray-400">Loading tasks...</div>;
  }

  if (!tasks || tasks.length === 0) {
    return <EmptyState message="No outstanding tasks for this patient. Tasks are auto-generated from compliance rules and clinical protocols." />;
  }

  const priorityOrder: Record<string, number> = { STAT: 0, ASAP: 1, URGENT: 2, ROUTINE: 3 };
  const priorityColors: Record<string, string> = {
    STAT: "bg-red-100 text-red-800",
    ASAP: "bg-orange-100 text-orange-800",
    URGENT: "bg-amber-100 text-amber-800",
    ROUTINE: "bg-gray-100 text-gray-600",
  };
  const statusColors: Record<string, string> = {
    REQUESTED: "bg-blue-100 text-blue-700",
    ACCEPTED: "bg-indigo-100 text-indigo-700",
    IN_PROGRESS: "bg-purple-100 text-purple-700",
    COMPLETED: "bg-green-100 text-green-700",
    FAILED: "bg-red-100 text-red-700",
    CANCELLED: "bg-gray-100 text-gray-500",
  };

  return (
    <div className="rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Priority</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Task</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Assigned To</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {tasks.map((task) => (
            <tr key={task.id} className={["COMPLETED", "FAILED", "CANCELLED"].includes(task.status) ? "text-gray-400" : ""}>
              <td className="px-4 py-3">
                <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${priorityColors[task.priority] ?? ""}`}>
                  {task.priority}
                </span>
              </td>
              <td className="max-w-xs truncate px-4 py-3">{task.description}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[task.status] ?? ""}`}>
                  {task.businessStatus === "auto-resolved" ? "Auto-resolved" : task.status.replace("_", " ")}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-500">{task.owner?.name ?? "System"}</td>
              <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(task.authoredOn)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-lg border bg-white p-12 text-center">
      <p className="text-gray-400">{message}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-3 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
