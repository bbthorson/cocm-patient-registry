/**
 * Reusable task table component.
 *
 * Used in both the standalone /tasks page and the patient detail Tasks tab.
 * Displays tasks with priority indicators, status badges, and quick actions.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

interface TaskRow {
  id: string;
  status: string;
  intent: string;
  priority: string;
  code: string;
  description: string;
  businessStatus: string | null;
  authoredOn: string;
  executionEnd: string | null;
  patient?: { id: string; firstName: string; lastName: string; mrn: string };
  owner?: { id: string; name: string } | null;
}

interface TaskTableProps {
  tasks: TaskRow[];
  /** Whether to show the patient column (hide on patient detail page) */
  showPatient?: boolean;
  /** Whether the current user can update tasks */
  canUpdate?: boolean;
}

const PRIORITY_CONFIG: Record<string, { label: string; color: string; order: number }> = {
  STAT: { label: "STAT", color: "bg-red-100 text-red-800", order: 0 },
  ASAP: { label: "ASAP", color: "bg-orange-100 text-orange-800", order: 1 },
  URGENT: { label: "Urgent", color: "bg-amber-100 text-amber-800", order: 2 },
  ROUTINE: { label: "Routine", color: "bg-gray-100 text-gray-600", order: 3 },
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  DRAFT: { label: "Draft", color: "bg-gray-100 text-gray-600" },
  REQUESTED: { label: "Open", color: "bg-blue-100 text-blue-700" },
  RECEIVED: { label: "Received", color: "bg-blue-100 text-blue-700" },
  ACCEPTED: { label: "Accepted", color: "bg-indigo-100 text-indigo-700" },
  IN_PROGRESS: { label: "In Progress", color: "bg-purple-100 text-purple-700" },
  COMPLETED: { label: "Done", color: "bg-green-100 text-green-700" },
  FAILED: { label: "Failed", color: "bg-red-100 text-red-700" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-500" },
};

const CODE_LABELS: Record<string, string> = {
  ASSESSMENT_DUE: "Assessment Due",
  CONTACT_OVERDUE: "Contact Overdue",
  CONSULTATION_NEEDED: "Consultation Needed",
  BILLING_THRESHOLD: "Billing At Risk",
  CONSENT_RENEWAL: "Consent Required",
  CLINICAL_ESCALATION: "Safety Concern",
  SCORE_WORSENING: "Score Worsening",
  MANUAL: "Manual Task",
};

export function TaskTable({ tasks, showPatient = true, canUpdate = false }: TaskTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [updating, setUpdating] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  async function handleStatusChange(taskId: string, newStatus: string) {
    setUpdating(taskId);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        router.refresh();
        const label = newStatus === "COMPLETED" ? "completed" : newStatus === "CANCELLED" ? "cancelled" : "updated";
        toast({ title: `Task ${label}`, variant: newStatus === "CANCELLED" ? "info" : "success" });
      }
    } finally {
      setUpdating(null);
      setConfirmCancel(null);
    }
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-lg border bg-white px-4 py-12 text-center text-gray-400">
        No tasks found
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <table className="w-full text-sm">
        <thead className="border-b bg-gray-50">
          <tr>
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Priority</th>
            {showPatient && (
              <th className="px-3 py-2.5 text-left font-medium text-gray-500">Patient</th>
            )}
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Task</th>
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Type</th>
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Status</th>
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Assigned To</th>
            <th className="px-3 py-2.5 text-left font-medium text-gray-500">Created</th>
            {canUpdate && (
              <th className="px-3 py-2.5 text-left font-medium text-gray-500">Actions</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y">
          {tasks.map((task) => {
            const priority = PRIORITY_CONFIG[task.priority] ?? PRIORITY_CONFIG.ROUTINE!;
            const status = STATUS_CONFIG[task.status] ?? STATUS_CONFIG.REQUESTED!;
            const isOpen = !["COMPLETED", "FAILED", "CANCELLED"].includes(task.status);

            return (
              <tr key={task.id} className={isOpen ? "hover:bg-gray-50" : "bg-gray-50/50 text-gray-400"}>
                <td className="px-3 py-2.5">
                  <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${priority.color}`}>
                    {priority.label}
                  </span>
                </td>
                {showPatient && task.patient && (
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/patients/${task.patient.id}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {task.patient.lastName}, {task.patient.firstName}
                    </Link>
                    <span className="ml-1 text-xs text-gray-400">{task.patient.mrn}</span>
                  </td>
                )}
                <td className="max-w-xs truncate px-3 py-2.5" title={task.description}>
                  {task.description}
                </td>
                <td className="px-3 py-2.5 text-gray-500">
                  {CODE_LABELS[task.code] ?? task.code}
                </td>
                <td className="px-3 py-2.5">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${status.color}`}>
                    {status.label}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-gray-500">
                  {task.owner?.name ?? "Unassigned"}
                </td>
                <td className="px-3 py-2.5 text-gray-400 text-xs">
                  {formatDistanceToNow(new Date(task.authoredOn), { addSuffix: true })}
                </td>
                {canUpdate && (
                  <td className="px-3 py-2.5">
                    {isOpen && (
                      <div className="flex gap-1">
                        {task.status === "REQUESTED" && (
                          <button
                            onClick={() => handleStatusChange(task.id, "ACCEPTED")}
                            disabled={updating === task.id}
                            className="rounded border px-2 py-0.5 text-xs hover:bg-gray-100 disabled:opacity-50"
                          >
                            Accept
                          </button>
                        )}
                        {(task.status === "ACCEPTED" || task.status === "IN_PROGRESS") && (
                          <button
                            onClick={() => handleStatusChange(task.id, "COMPLETED")}
                            disabled={updating === task.id}
                            className="rounded border border-green-200 bg-green-50 px-2 py-0.5 text-xs text-green-700 hover:bg-green-100 disabled:opacity-50"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmCancel(task.id)}
                          disabled={updating === task.id}
                          className="rounded border px-2 py-0.5 text-xs text-gray-400 hover:bg-gray-100 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Cancel confirmation dialog */}
      <ConfirmDialog
        open={!!confirmCancel}
        onClose={() => setConfirmCancel(null)}
        onConfirm={() => { if (confirmCancel) handleStatusChange(confirmCancel, "CANCELLED"); }}
        title="Cancel Task"
        description="Are you sure you want to cancel this task? This cannot be undone."
        confirmLabel="Cancel Task"
        variant="danger"
        loading={!!updating}
      />
    </div>
  );
}
