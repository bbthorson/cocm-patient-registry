/**
 * Task queue page — the BHCM's daily worklist.
 *
 * Shows all open tasks across patients, sorted by priority.
 * Filterable by status, priority, task type, and assignee.
 */
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import { TaskTable } from "@/components/tasks/task-table";
import { TaskFilters } from "@/components/tasks/task-filters";
import type { Role } from "@/types/roles";
import type { Prisma, TaskStatus, TaskPriority, TaskCode } from "@/generated/prisma/client";

interface SearchParams {
  status?: string;
  priority?: string;
  code?: string;
  owner?: string;
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();
  if (!session?.user) return null;

  const params = await searchParams;
  const canUpdate = hasPermission(session.user.role as Role, "task:update");

  // Build filter
  const where: Prisma.TaskWhereInput = {
    ...(params.status
      ? { status: params.status as TaskStatus }
      : { status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] } }), // Default: open tasks
    ...(params.priority && { priority: params.priority as TaskPriority }),
    ...(params.code && { code: params.code as TaskCode }),
    ...(params.owner && { ownerId: params.owner }),
  };

  const [tasks, counts, bhcms] = await Promise.all([
    prisma.task.findMany({
      where,
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, mrn: true } },
        owner: { select: { id: true, name: true } },
      },
      orderBy: [{ priority: "desc" }, { authoredOn: "asc" }],
      take: 100,
    }),
    // Summary counts for open tasks
    Promise.all([
      prisma.task.count({ where: { status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] } } }),
      prisma.task.count({ where: { status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] }, priority: "STAT" } }),
      prisma.task.count({ where: { status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] }, priority: "URGENT" } }),
      prisma.task.count({ where: { status: { notIn: ["COMPLETED", "FAILED", "CANCELLED"] }, priority: "ASAP" } }),
    ]),
    prisma.user.findMany({
      where: { role: "BHCM", isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const [totalOpen, statCount, urgentCount, asapCount] = counts;

  // Serialize dates for client component
  const serializedTasks = tasks.map((t) => ({
    ...t,
    authoredOn: t.authoredOn.toISOString(),
    executionEnd: t.executionEnd?.toISOString() ?? null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Task Queue</h1>
        <p className="text-sm text-gray-500">
          Actionable work items generated from compliance rules and clinical state
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4">
        <SummaryCard label="Open Tasks" value={totalOpen} />
        <SummaryCard label="STAT" value={statCount} color="red" />
        <SummaryCard label="Urgent" value={urgentCount} color="amber" />
        <SummaryCard label="ASAP" value={asapCount} color="orange" />
      </div>

      {/* Filters */}
      <TaskFilters
        currentStatus={params.status ?? ""}
        currentPriority={params.priority ?? ""}
        currentCode={params.code ?? ""}
        currentOwner={params.owner ?? ""}
        bhcms={bhcms}
      />

      {/* Task table */}
      <TaskTable tasks={serializedTasks} canUpdate={canUpdate} />
    </div>
  );
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: "red" | "amber" | "orange";
}) {
  const colorClasses = {
    red: "border-red-200 bg-red-50",
    amber: "border-amber-200 bg-amber-50",
    orange: "border-orange-200 bg-orange-50",
  };
  const valueColors = {
    red: "text-red-700",
    amber: "text-amber-700",
    orange: "text-orange-700",
  };

  return (
    <div className={`rounded-lg border p-4 ${color ? colorClasses[color] : "bg-white"}`}>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`text-2xl font-bold ${color ? valueColors[color] : "text-gray-900"}`}>
        {value}
      </p>
    </div>
  );
}
