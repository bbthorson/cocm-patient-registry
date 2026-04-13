/**
 * Sidebar navigation component.
 * Shows navigation links filtered by the user's role.
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  ClipboardList,
  Stethoscope,
  DollarSign,
  Settings,
  LayoutDashboard,
  ListChecks,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_ROUTE_ACCESS, type Role } from "@/types/roles";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/caseload", label: "Caseload", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/scr", label: "SCR Review", icon: Stethoscope },
  { href: "/billing", label: "Billing", icon: DollarSign },
  { href: "/admin", label: "Admin", icon: Settings },
];

interface SidebarProps {
  userRole: Role;
}

export function Sidebar({ userRole }: SidebarProps) {
  const pathname = usePathname();

  /** Filter nav items to those the user's role can access */
  const visibleItems = NAV_ITEMS.filter((item) => {
    const allowedRoles = ROLE_ROUTE_ACCESS[item.href];
    if (!allowedRoles) return true;
    return allowedRoles.includes(userRole);
  });

  return (
    <aside className="flex w-56 flex-col border-r bg-white">
      {/* Logo / App name */}
      <div className="flex h-14 items-center border-b px-4">
        <ClipboardList className="mr-2 h-5 w-5 text-blue-600" />
        <span className="text-lg font-bold text-gray-900">CareFrame</span>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Icon
                className={cn(
                  "mr-3 h-4 w-4",
                  isActive ? "text-blue-700" : "text-gray-400"
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Version */}
      <div className="border-t p-3">
        <p className="text-xs text-gray-400">CareFrame v0.1.0</p>
      </div>
    </aside>
  );
}
