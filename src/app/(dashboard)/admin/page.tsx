/**
 * Admin dashboard with user management and audit log viewer.
 */
import Link from "next/link";
import { auth, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getMcpConnector } from "@/lib/mcp";
import { ROLE_LABELS } from "@/types/roles";

export default async function AdminPage() {
  const session = await auth();
  requireRole(session, "ADMIN");

  const [userCount, patientCount, activeEpisodes, mcpStatus] =
    await Promise.all([
      prisma.user.count({ where: { isActive: true } }),
      prisma.patient.count({ where: { isActive: true } }),
      prisma.episode.count({ where: { status: "ACTIVE" } }),
      getMcpConnector().getStatus(),
    ]);

  const users = await prisma.user.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  const recentAudit = await prisma.auditLog.findMany({
    take: 20,
    orderBy: { timestamp: "desc" },
    include: { user: { select: { name: true } } },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Administration</h1>
        <p className="text-sm text-gray-500">System overview and management</p>
      </div>

      {/* System stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Active Users" value={userCount} />
        <StatCard label="Patients" value={patientCount} />
        <StatCard label="Active Episodes" value={activeEpisodes} />
        <StatCard
          label="EHR Connection"
          value={mcpStatus.connected ? "Connected" : "Not Connected"}
          sub={mcpStatus.connectorName}
        />
      </div>

      {/* User management */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Users</h2>
          <Link
            href="/admin/users"
            className="text-sm text-blue-600 hover:underline"
          >
            Manage Users →
          </Link>
        </div>
        <div className="mt-3 overflow-hidden rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Email</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3 font-medium">{user.name}</td>
                  <td className="px-4 py-3 text-gray-500">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                      {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS] ?? user.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Audit log */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900">
          Recent Audit Log
        </h2>
        <div className="mt-3 overflow-hidden rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Time</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">User</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Action</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Entity</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recentAudit.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {entry.timestamp.toISOString().replace("T", " ").slice(0, 19)}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {entry.user.name}
                  </td>
                  <td className="px-4 py-2">
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-mono">
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {entry.entityType}/{entry.entityId.slice(0, 8)}...
                  </td>
                  <td className="px-4 py-2 text-xs text-gray-400">
                    {entry.reason ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
