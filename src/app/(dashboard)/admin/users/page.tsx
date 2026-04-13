/**
 * User management page (admin only).
 * Lists all users with create, edit, and deactivate functionality.
 */
import { auth, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ROLE_LABELS } from "@/types/roles";
import { cn } from "@/lib/utils";
import { UserActions } from "@/components/admin/user-actions";

export default async function UsersPage() {
  const session = await auth();
  requireRole(session, "ADMIN");

  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      npi: true,
      isActive: true,
      createdAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500">
            {users.filter((u) => u.isActive).length} active users
          </p>
        </div>
        <UserActions />
      </div>

      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Email</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Role</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">NPI</th>
              <th className="px-4 py-3 text-left font-medium text-gray-500">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((user) => (
              <tr
                key={user.id}
                className={cn("hover:bg-gray-50", !user.isActive && "opacity-50")}
              >
                <td className="px-4 py-3 font-medium">{user.name}</td>
                <td className="px-4 py-3 text-gray-500">{user.email}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                    {ROLE_LABELS[user.role as keyof typeof ROLE_LABELS] ?? user.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400 text-xs font-mono">
                  {user.npi ?? "—"}
                </td>
                <td className="px-4 py-3">
                  {user.isActive ? (
                    <span className="text-green-600 text-xs">Active</span>
                  ) : (
                    <span className="text-red-500 text-xs">Inactive</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
