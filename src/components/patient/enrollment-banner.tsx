/**
 * Enrollment status banner for the patient detail page.
 *
 * Shows contextual actions based on where the patient is in the enrollment flow:
 * 1. No consent → "Record Consent" form
 * 2. Consent but no episode → "Enroll in CoCM" form
 * 3. Fully enrolled → nothing (banner hidden)
 *
 * Each step uses a slide-over panel for data entry.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SlideOver } from "@/components/ui/slide-over";
import { hasPermission } from "@/lib/permissions";
import type { Role } from "@/types/roles";

interface EnrollmentBannerProps {
  patientId: string;
  patientName: string;
  hasActiveConsent: boolean;
  hasActiveEpisode: boolean;
  userRole: string;
  /** Available BHCMs for care team assignment */
  bhcms?: { id: string; name: string }[];
  /** Available Psychiatric Consultants for care team assignment */
  consultants?: { id: string; name: string }[];
}

export function EnrollmentBanner({
  patientId,
  patientName,
  hasActiveConsent,
  hasActiveEpisode,
  userRole,
  bhcms = [],
  consultants = [],
}: EnrollmentBannerProps) {
  const canEnroll = hasPermission(userRole as Role, "episode:create");

  // Fully enrolled — don't show banner
  if (hasActiveConsent && hasActiveEpisode) return null;

  // Read-only roles don't see enrollment actions
  if (!canEnroll) {
    return (
      <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-yellow-700">
        {!hasActiveConsent
          ? "This patient has not consented to CoCM services yet."
          : "This patient is not enrolled in a CoCM episode."}
      </div>
    );
  }

  if (!hasActiveConsent) {
    return (
      <ConsentStep patientId={patientId} patientName={patientName} />
    );
  }

  return (
    <EnrollStep
      patientId={patientId}
      patientName={patientName}
      bhcms={bhcms}
      consultants={consultants}
    />
  );
}

// =============================================================================
// Step 1: Record Consent
// =============================================================================

function ConsentStep({
  patientId,
  patientName,
}: {
  patientId: string;
  patientName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [consentDate, setConsentDate] = useState(
    new Date().toISOString().split("T")[0]!
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, consentDate }),
      });
      const result = await res.json();
      if (!result.success) {
        setError(result.error?.message ?? "Failed to record consent");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-yellow-800">
            Consent Required
          </p>
          <p className="text-xs text-yellow-600">
            Patient must consent to CoCM services before enrollment and time
            tracking.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="rounded-md bg-yellow-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-yellow-700"
        >
          Record Consent
        </button>
      </div>

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title="Record Patient Consent"
        subtitle={patientName}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Consent Date
            </label>
            <input
              type="date"
              value={consentDate}
              onChange={(e) => setConsentDate(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              required
            />
          </div>
          <p className="text-xs text-gray-500">
            By recording consent, you confirm that the patient has agreed to
            participate in Collaborative Care Management services and
            understands the scope of treatment.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Record Consent"}
          </button>
        </form>
      </SlideOver>
    </>
  );
}

// =============================================================================
// Step 2: Enroll in CoCM Episode
// =============================================================================

function EnrollStep({
  patientId,
  patientName,
  bhcms,
  consultants,
}: {
  patientId: string;
  patientName: string;
  bhcms: { id: string; name: string }[];
  consultants: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]!
  );
  const [diagCode, setDiagCode] = useState("F32.1");
  const [diagDisplay, setDiagDisplay] = useState(
    "Major depressive disorder, single episode, moderate"
  );
  const [bhcmId, setBhcmId] = useState(bhcms[0]?.id ?? "");
  const [consultantId, setConsultantId] = useState(consultants[0]?.id ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const commonDiagnoses = [
    { code: "F32.0", display: "Major depressive disorder, single episode, mild" },
    { code: "F32.1", display: "Major depressive disorder, single episode, moderate" },
    { code: "F32.2", display: "Major depressive disorder, single episode, severe" },
    { code: "F33.0", display: "Major depressive disorder, recurrent, mild" },
    { code: "F33.1", display: "Major depressive disorder, recurrent, moderate" },
    { code: "F41.1", display: "Generalized anxiety disorder" },
    { code: "F41.0", display: "Panic disorder" },
    { code: "F43.10", display: "Post-traumatic stress disorder" },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/episodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          startDate,
          diagnoses: [{ code: diagCode, display: diagDisplay, isPrimary: true }],
          careTeam: {
            bhcmId: bhcmId || undefined,
            consultantId: consultantId || undefined,
          },
        }),
      });
      const result = await res.json();
      if (!result.success) {
        setError(result.error?.message ?? "Failed to create episode");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-blue-800">Ready to Enroll</p>
          <p className="text-xs text-blue-600">
            Consent is on file. Create a CoCM episode to begin tracking.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Enroll in CoCM
        </button>
      </div>

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title="Enroll in CoCM"
        subtitle={patientName}
        width="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Episode start date */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Episode Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              required
            />
          </div>

          {/* Primary diagnosis */}
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Primary Diagnosis
            </label>
            <select
              value={diagCode}
              onChange={(e) => {
                setDiagCode(e.target.value);
                const d = commonDiagnoses.find((d) => d.code === e.target.value);
                if (d) setDiagDisplay(d.display);
              }}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
            >
              {commonDiagnoses.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code} — {d.display}
                </option>
              ))}
            </select>
          </div>

          {/* Care team */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-gray-700">
              Care Team Assignment
            </legend>
            {bhcms.length > 0 && (
              <div>
                <label className="block text-xs text-gray-500">
                  Care Manager (BHCM)
                </label>
                <select
                  value={bhcmId}
                  onChange={(e) => setBhcmId(e.target.value)}
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                >
                  <option value="">Not assigned</option>
                  {bhcms.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {consultants.length > 0 && (
              <div>
                <label className="block text-xs text-gray-500">
                  Psychiatric Consultant
                </label>
                <select
                  value={consultantId}
                  onChange={(e) => setConsultantId(e.target.value)}
                  className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                >
                  <option value="">Not assigned</option>
                  {consultants.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </fieldset>

          <button
            type="submit"
            disabled={submitting || !diagCode}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Creating Episode..." : "Create Episode & Enroll"}
          </button>
        </form>
      </SlideOver>
    </>
  );
}
