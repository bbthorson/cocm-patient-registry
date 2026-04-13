/**
 * Dashboard header component.
 * Shows user info, role badge, and sign-out button.
 */
"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { ROLE_LABELS, type Role } from "@/types/roles";
import { GlobalSearch } from "./global-search";

interface HeaderProps {
  user: {
    name: string;
    email: string;
    role: Role;
  };
}

export function Header({ user }: HeaderProps) {
  return (
    <header className="flex h-14 items-center justify-between border-b bg-white px-6">
      <GlobalSearch />

      <div className="flex items-center gap-4">
        {/* Role badge */}
        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
          {ROLE_LABELS[user.role]}
        </span>

        {/* User info */}
        <span className="text-sm text-gray-700">{user.name}</span>

        {/* Sign out */}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-700"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
