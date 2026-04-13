/**
 * Caseload filter bar.
 * URL-driven filters — updates search params on change.
 */
"use client";

import { useRouter } from "next/navigation";
import { useState, Suspense } from "react";

interface CaseloadFiltersProps {
  defaults: {
    search: string;
    riskFlags: string;
  };
}

function FiltersInner({ defaults }: CaseloadFiltersProps) {
  const router = useRouter();
  const [search, setSearch] = useState(defaults.search);

  function applyFilters(overrides: Record<string, string>) {
    const params = new URLSearchParams();
    const merged = { search, riskFlags: defaults.riskFlags, ...overrides };

    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }

    router.push(`/caseload?${params.toString()}`);
  }

  const riskFilterOptions = [
    { value: "SUICIDE_SCREEN_POSITIVE", label: "Suicide Risk" },
    { value: "NO_CONTACT_14_DAYS,NO_CONTACT_28_DAYS", label: "Needs Contact" },
    { value: "ASSESSMENT_OVERDUE", label: "Assessment Overdue" },
    { value: "WORSENING_TREND", label: "Worsening" },
    { value: "BILLING_AT_RISK", label: "Billing At Risk" },
    { value: "NO_CONSULTATION", label: "No Consultation" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyFilters({ search });
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or MRN..."
          className="w-64 rounded-md border px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </form>

      {/* Risk flag filters */}
      <div className="flex gap-1">
        {riskFilterOptions.map((opt) => {
          const isActive = defaults.riskFlags.includes(opt.value);
          return (
            <button
              key={opt.value}
              onClick={() =>
                applyFilters({
                  riskFlags: isActive ? "" : opt.value,
                  search,
                })
              }
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 text-gray-500 hover:bg-gray-50"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Clear all */}
      {(defaults.search || defaults.riskFlags) && (
        <button
          onClick={() => router.push("/caseload")}
          className="text-xs text-gray-400 hover:text-gray-600"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export function CaseloadFilters(props: CaseloadFiltersProps) {
  return (
    <Suspense fallback={<div className="h-9 animate-pulse rounded bg-gray-100" />}>
      <FiltersInner {...props} />
    </Suspense>
  );
}
