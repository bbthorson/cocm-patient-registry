/**
 * Task filter bar with URL-driven state.
 */
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

interface TaskFiltersProps {
  currentStatus: string;
  currentPriority: string;
  currentCode: string;
  currentOwner: string;
  bhcms: { id: string; name: string }[];
}

function Filters({
  currentStatus,
  currentPriority,
  currentCode,
  currentOwner,
  bhcms,
}: TaskFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/tasks?${params.toString()}`);
  }

  function clearAll() {
    router.push("/tasks");
  }

  const hasFilters = currentStatus || currentPriority || currentCode || currentOwner;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={currentStatus}
        onChange={(e) => updateFilter("status", e.target.value)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="">Open Tasks</option>
        <option value="REQUESTED">Requested</option>
        <option value="ACCEPTED">Accepted</option>
        <option value="IN_PROGRESS">In Progress</option>
        <option value="COMPLETED">Completed</option>
        <option value="CANCELLED">Cancelled</option>
      </select>

      <select
        value={currentPriority}
        onChange={(e) => updateFilter("priority", e.target.value)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="">All Priorities</option>
        <option value="STAT">STAT</option>
        <option value="ASAP">ASAP</option>
        <option value="URGENT">Urgent</option>
        <option value="ROUTINE">Routine</option>
      </select>

      <select
        value={currentCode}
        onChange={(e) => updateFilter("code", e.target.value)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="">All Types</option>
        <option value="ASSESSMENT_DUE">Assessment Due</option>
        <option value="CONTACT_OVERDUE">Contact Overdue</option>
        <option value="CONSULTATION_NEEDED">Consultation Needed</option>
        <option value="BILLING_THRESHOLD">Billing At Risk</option>
        <option value="CONSENT_RENEWAL">Consent Required</option>
        <option value="CLINICAL_ESCALATION">Safety Concern</option>
        <option value="SCORE_WORSENING">Score Worsening</option>
        <option value="MANUAL">Manual Task</option>
      </select>

      {bhcms.length > 0 && (
        <select
          value={currentOwner}
          onChange={(e) => updateFilter("owner", e.target.value)}
          className="rounded-md border px-3 py-2 text-sm"
        >
          <option value="">All Assignees</option>
          {bhcms.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      )}

      {hasFilters && (
        <button
          onClick={clearAll}
          className="rounded-md px-3 py-2 text-sm text-gray-500 hover:text-gray-700"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}

export function TaskFilters(props: TaskFiltersProps) {
  return (
    <Suspense fallback={<div className="h-10 w-full animate-pulse rounded bg-gray-100" />}>
      <Filters {...props} />
    </Suspense>
  );
}
