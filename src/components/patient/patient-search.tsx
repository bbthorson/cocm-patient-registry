/**
 * Patient search and filter bar with URL-driven state.
 *
 * Supports:
 * - Text search by name or MRN
 * - BHCM filter dropdown (filters patients by assigned care manager)
 *
 * All filter state lives in URL search params — no client-side filter state.
 */
"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";

interface PatientSearchProps {
  defaultSearch: string;
  defaultBhcm: string;
  /** List of BHCMs for the filter dropdown */
  bhcms: { id: string; name: string }[];
}

function SearchInput({ defaultSearch, defaultBhcm, bhcms }: PatientSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultSearch);
  const [bhcm, setBhcm] = useState(defaultBhcm);

  function navigate(overrides: { search?: string; bhcm?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    const search = overrides.search ?? value;
    const bhcmId = overrides.bhcm ?? bhcm;

    if (search) {
      params.set("search", search);
    } else {
      params.delete("search");
    }
    if (bhcmId) {
      params.set("bhcm", bhcmId);
    } else {
      params.delete("bhcm");
    }
    params.delete("page"); // Reset to page 1 on filter change
    router.push(`/patients?${params.toString()}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate({});
  }

  function handleBhcmChange(newBhcm: string) {
    setBhcm(newBhcm);
    navigate({ bhcm: newBhcm });
  }

  function handleClear() {
    setValue("");
    setBhcm("");
    router.push("/patients");
  }

  const hasFilters = value || bhcm;

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search by name or MRN..."
        className="w-full max-w-sm rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      />
      {bhcms.length > 0 && (
        <select
          value={bhcm}
          onChange={(e) => handleBhcmChange(e.target.value)}
          className="rounded-md border px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">All Care Managers</option>
          {bhcms.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      )}
      <button
        type="submit"
        className="rounded-md border bg-white px-4 py-2 text-sm hover:bg-gray-50"
      >
        Search
      </button>
      {hasFilters && (
        <button
          type="button"
          onClick={handleClear}
          className="rounded-md px-3 py-2 text-sm text-gray-500 hover:text-gray-700"
        >
          Clear
        </button>
      )}
    </form>
  );
}

export function PatientSearch(props: PatientSearchProps) {
  return (
    <Suspense fallback={<div className="h-10 w-80 animate-pulse rounded bg-gray-100" />}>
      <SearchInput {...props} />
    </Suspense>
  );
}
