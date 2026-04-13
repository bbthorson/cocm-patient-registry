/**
 * User management actions — create new user button + dialog.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UserActions() {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("BHCM");
  const [npi, setNpi] = useState("");
  const [credential, setCredential] = useState("");

  async function handleCreate() {
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role, npi: npi || undefined, credential: credential || undefined }),
      });
      const result = await res.json();

      if (!result.success) {
        setError(result.error?.message ?? "Failed to create user");
        return;
      }

      setShowForm(false);
      setName("");
      setEmail("");
      setPassword("");
      setRole("BHCM");
      setNpi("");
      router.refresh();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        + New User
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold">Create User</h2>

        {error && (
          <div className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              placeholder="Minimum 8 characters"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="BHCM">Care Manager (BHCM)</option>
              <option value="PSYCHIATRIC_CONSULTANT">Psychiatric Consultant</option>
              <option value="PCP">Primary Care Provider (read-only)</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Credential <span className="text-gray-400">(e.g., MD, LCSW, LPC, PMHNP)</span>
            </label>
            <input
              value={credential}
              onChange={(e) => setCredential(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              placeholder="LCSW"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              NPI{" "}
              {role === "PSYCHIATRIC_CONSULTANT" || role === "PCP" ? (
                <span className="text-red-500">(required)</span>
              ) : (
                <span className="text-gray-400">(optional, 10 digits)</span>
              )}
            </label>
            <input
              value={npi}
              onChange={(e) => setNpi(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              placeholder="1234567890"
              required={role === "PSYCHIATRIC_CONSULTANT" || role === "PCP"}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={() => setShowForm(false)}
            className="rounded-md border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!name || !email || !password || submitting}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Creating..." : "Create User"}
          </button>
        </div>
      </div>
    </div>
  );
}
