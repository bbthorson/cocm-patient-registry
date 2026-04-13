/**
 * Patient tasks card — shows open tasks for a patient on the detail page.
 *
 * Positioned between the enrollment banner and the tabs to surface
 * the most urgent work items without requiring a tab click.
 */
"use client";

import Link from "next/link";

interface TaskSummary {
  id: string;
  priority: string;
  code: string;
  description: string;
  status: string;
}

interface PatientTasksCardProps {
  patientId: string;
  tasks: TaskSummary[];
}

const PRIORITY_DOTS: Record<string, string> = {
  STAT: "bg-red-500",
  ASAP: "bg-orange-500",
  URGENT: "bg-amber-500",
  ROUTINE: "bg-gray-400",
};

export function PatientTasksCard({ patientId, tasks }: PatientTasksCardProps) {
  const openTasks = tasks.filter(
    (t) => !["COMPLETED", "FAILED", "CANCELLED"].includes(t.status)
  );

  if (openTasks.length === 0) return null;

  const statCount = openTasks.filter((t) => t.priority === "STAT").length;

  return (
    <div className={`rounded-lg border p-4 ${statCount > 0 ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-gray-800">
          {openTasks.length} Open Task{openTasks.length !== 1 ? "s" : ""}
          {statCount > 0 && (
            <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-bold text-red-700">
              {statCount} STAT
            </span>
          )}
        </h3>
        <Link
          href={`/tasks?patientId=${patientId}`}
          className="text-xs text-blue-600 hover:underline"
        >
          View all
        </Link>
      </div>
      <ul className="space-y-1">
        {openTasks.slice(0, 5).map((task) => (
          <li key={task.id} className="flex items-start gap-2 text-sm">
            <span
              className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${PRIORITY_DOTS[task.priority] ?? "bg-gray-400"}`}
            />
            <span className="text-gray-700">{task.description}</span>
          </li>
        ))}
        {openTasks.length > 5 && (
          <li className="text-xs text-gray-500 pl-4">
            +{openTasks.length - 5} more
          </li>
        )}
      </ul>
    </div>
  );
}
