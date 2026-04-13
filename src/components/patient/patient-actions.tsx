/**
 * Patient action triggers — buttons that open slide-over panels
 * for assessments, time entry, contacts, medications, and notes.
 *
 * Each action uses the same pattern:
 * 1. Button triggers slide-over panel
 * 2. Panel contains the form component
 * 3. On success, panel closes and page refreshes
 * 4. Same component is also available as a dedicated route
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SlideOver } from "@/components/ui/slide-over";
import { useToast } from "@/components/ui/toast";
import { FormField, validateRequired, validateMinutes } from "@/components/ui/form-field";
import { AssessmentForm } from "@/components/assessments/assessment-form";
import type { ScoredAssessment } from "@/lib/assessments/scoring";

// =============================================================================
// Assessment Action
// =============================================================================

interface AssessmentActionProps {
  patientId: string;
  patientName: string;
  episodeId: string;
}

export function AssessmentAction({
  patientId,
  patientName,
  episodeId,
}: AssessmentActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [instrumentType, setInstrumentType] = useState("PHQ9");

  async function handleSubmit(data: {
    instrumentType: string;
    responses: number[];
    scored: ScoredAssessment;
  }) {
    const res = await fetch(`/api/patients/${patientId}/assessments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patientId,
        episodeId,
        instrumentType: data.instrumentType,
        responses: data.responses,
      }),
    });
    const result = await res.json();
    if (!result.success) throw new Error(result.error?.message ?? "Failed to save");
    setOpen(false);
    router.refresh();
    toast({ title: `${data.instrumentType} assessment saved`, description: `Score: ${data.scored.totalScore} (${data.scored.severity})`, variant: "success" });
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <select
          value={instrumentType}
          onChange={(e) => setInstrumentType(e.target.value)}
          className="rounded-md border px-2 py-1.5 text-sm"
        >
          <option value="PHQ9">PHQ-9</option>
          <option value="GAD7">GAD-7</option>
          <option value="PHQ2">PHQ-2</option>
          <option value="GAD2">GAD-2</option>
          <option value="CSSRS">C-SSRS</option>
        </select>
        <button
          onClick={() => setOpen(true)}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          Administer
        </button>
      </div>

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title={`Administer Assessment`}
        subtitle={patientName}
        width="xl"
      >
        <AssessmentForm
          instrumentType={instrumentType}
          patientId={patientId}
          episodeId={episodeId}
          onSubmit={handleSubmit}
          onCancel={() => setOpen(false)}
        />
      </SlideOver>
    </>
  );
}

// =============================================================================
// Time Entry Action
// =============================================================================

interface TimeEntryActionProps {
  patientId: string;
  patientName: string;
  episodeId: string;
}

export function TimeEntryAction({
  patientId,
  patientName,
  episodeId,
}: TimeEntryActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        + Log Time
      </button>

      <SlideOver
        open={open}
        onClose={() => setOpen(false)}
        title="Log Time"
        subtitle={patientName}
      >
        <TimeEntryForm
          patientId={patientId}
          episodeId={episodeId}
          onSuccess={() => {
            setOpen(false);
            router.refresh();
            toast({ title: "Time entry saved", variant: "success" });
          }}
        />
      </SlideOver>
    </>
  );
}

function TimeEntryForm({
  patientId,
  episodeId,
  onSuccess,
}: {
  patientId: string;
  episodeId: string;
  onSuccess: () => void;
}) {
  const [activityType, setActivityType] = useState("PATIENT_CONTACT");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  function validate() {
    const errors: Record<string, string> = {};
    const durationErr = validateMinutes(durationMinutes);
    if (durationErr) errors.duration = durationErr;
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSubmitting(true);
    setError("");

    const now = new Date();
    const startTime = new Date(now.getTime() - durationMinutes * 60000);

    try {
      const res = await fetch(`/api/patients/${patientId}/time-entries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          episodeId,
          activityType,
          description: description || undefined,
          startTime: startTime.toISOString(),
          endTime: now.toISOString(),
          durationMinutes,
        }),
      });
      const result = await res.json();
      if (!result.success) {
        setError(result.error?.message ?? "Failed to log time");
        return;
      }
      onSuccess();
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  const activityOptions = [
    { value: "CHART_REVIEW", label: "Chart Review" },
    { value: "PATIENT_CONTACT", label: "Patient Contact" },
    { value: "CARE_COORDINATION", label: "Care Coordination" },
    { value: "SCR_PARTICIPATION", label: "SCR Participation" },
    { value: "MEDICATION_MGMT", label: "Medication Management" },
    { value: "REFERRAL_MGMT", label: "Referral Management" },
    { value: "DOCUMENTATION", label: "Documentation" },
    { value: "OTHER_BILLABLE", label: "Other Billable" },
    { value: "NON_BILLABLE", label: "Non-Billable" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      <div>
        <label className="block text-sm font-medium text-gray-700">Activity Type</label>
        <select
          value={activityType}
          onChange={(e) => setActivityType(e.target.value)}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
        >
          {activityOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
      <FormField
        label="Duration (minutes)"
        required
        error={touched.duration ? fieldErrors.duration : undefined}
        hint="1-480 minutes (max 8 hours)"
      >
        <input
          type="number"
          value={durationMinutes}
          onChange={(e) => {
            setDurationMinutes(Number(e.target.value));
            setTouched((p) => ({ ...p, duration: true }));
          }}
          onBlur={() => { setTouched((p) => ({ ...p, duration: true })); setFieldErrors(validate()); }}
          min={1}
          max={480}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
        />
      </FormField>
      <FormField label="Description">
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
          placeholder="Brief description of the activity..."
        />
      </FormField>
      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? "Saving..." : "Log Time"}
      </button>
    </form>
  );
}

// =============================================================================
// Contact Action
// =============================================================================

interface ContactActionProps {
  patientId: string;
  patientName: string;
}

export function ContactAction({ patientId, patientName }: ContactActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        + Contact
      </button>

      <SlideOver open={open} onClose={() => setOpen(false)} title="Log Contact" subtitle={patientName}>
        <ContactForm
          patientId={patientId}
          onSuccess={() => { setOpen(false); router.refresh(); toast({ title: "Contact logged", variant: "success" }); }}
        />
      </SlideOver>
    </>
  );
}

function ContactForm({ patientId, onSuccess }: { patientId: string; onSuccess: () => void }) {
  const [type, setType] = useState("PHONE");
  const [duration, setDuration] = useState(15);
  const [successful, setSuccessful] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, duration, successful, notes: notes || undefined, date: new Date().toISOString() }),
      });
      const result = await res.json();
      if (!result.success) { setError(result.error?.message ?? "Failed"); return; }
      onSuccess();
    } catch { setError("An unexpected error occurred"); }
    finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div>
        <label className="block text-sm font-medium text-gray-700">Contact Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm">
          <option value="PHONE">Phone</option>
          <option value="VIDEO">Video</option>
          <option value="IN_PERSON">In Person</option>
          <option value="PORTAL_MESSAGE">Portal Message</option>
          <option value="EMAIL">Email</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Duration (minutes)</label>
        <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} min={1} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" checked={successful} onChange={(e) => setSuccessful(e.target.checked)} id="successful" className="rounded" />
        <label htmlFor="successful" className="text-sm text-gray-700">Patient reached</label>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
      </div>
      <button type="submit" disabled={submitting} className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
        {submitting ? "Saving..." : "Log Contact"}
      </button>
    </form>
  );
}

// =============================================================================
// Medication Action
// =============================================================================

interface MedicationActionProps {
  patientId: string;
  patientName: string;
  episodeId: string;
}

export function MedicationAction({ patientId, patientName, episodeId }: MedicationActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md border px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
        + Medication
      </button>
      <SlideOver open={open} onClose={() => setOpen(false)} title="Add Medication" subtitle={patientName}>
        <MedicationForm patientId={patientId} episodeId={episodeId} onSuccess={() => { setOpen(false); router.refresh(); toast({ title: "Medication added", variant: "success" }); }} />
      </SlideOver>
    </>
  );
}

function MedicationForm({ patientId, episodeId, onSuccess }: { patientId: string; episodeId: string; onSuccess: () => void }) {
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequency, setFrequency] = useState("once daily");
  const [prescriber, setPrescriber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const fieldErrors = {
    name: touched.name ? validateRequired(name, "Medication name") : undefined,
    dosage: touched.dosage ? validateRequired(dosage, "Dosage") : undefined,
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, dosage: true });
    const nameErr = validateRequired(name, "Medication name");
    const dosageErr = validateRequired(dosage, "Dosage");
    if (nameErr || dosageErr) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/medications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, episodeId, name, dosage, frequency, prescriber: prescriber || undefined, startDate: new Date().toISOString().split("T")[0] }),
      });
      const result = await res.json();
      if (!result.success) { setError(result.error?.message ?? "Failed"); return; }
      onSuccess();
    } catch { setError("An unexpected error occurred"); }
    finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <FormField label="Medication Name" required error={fieldErrors.name}>
        <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setTouched((p) => ({ ...p, name: true }))} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" placeholder="e.g., Sertraline" />
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Dosage" required error={fieldErrors.dosage}>
          <input value={dosage} onChange={(e) => setDosage(e.target.value)} onBlur={() => setTouched((p) => ({ ...p, dosage: true }))} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" placeholder="e.g., 50mg" />
        </FormField>
        <FormField label="Frequency">
          <input value={frequency} onChange={(e) => setFrequency(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
        </FormField>
      </div>
      <FormField label="Prescriber">
        <input value={prescriber} onChange={(e) => setPrescriber(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" />
      </FormField>
      <button type="submit" disabled={submitting} className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
        {submitting ? "Saving..." : "Add Medication"}
      </button>
    </form>
  );
}

// =============================================================================
// Clinical Note Action
// =============================================================================

interface NoteActionProps {
  patientId: string;
  patientName: string;
  episodeId: string;
}

export function NoteAction({ patientId, patientName, episodeId }: NoteActionProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-md border px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
        + Note
      </button>
      <SlideOver open={open} onClose={() => setOpen(false)} title="Add Clinical Note" subtitle={patientName}>
        <NoteForm patientId={patientId} episodeId={episodeId} onSuccess={() => { setOpen(false); router.refresh(); toast({ title: "Note saved", variant: "success" }); }} />
      </SlideOver>
    </>
  );
}

function NoteForm({ patientId, episodeId, onSuccess }: { patientId: string; episodeId: string; onSuccess: () => void }) {
  const [noteType, setNoteType] = useState("PROGRESS");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);

  const contentError = touched ? validateRequired(content, "Note content") : undefined;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    const err = validateRequired(content, "Note content");
    if (err) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/patients/${patientId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, episodeId, noteType, content }),
      });
      const result = await res.json();
      if (!result.success) { setError(result.error?.message ?? "Failed"); return; }
      onSuccess();
    } catch { setError("An unexpected error occurred"); }
    finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <FormField label="Note Type">
        <select value={noteType} onChange={(e) => setNoteType(e.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm">
          <option value="PROGRESS">Progress Note</option>
          <option value="PHONE">Phone Contact</option>
          <option value="SCR">SCR Note</option>
          <option value="INITIAL">Initial Assessment</option>
          <option value="DISCHARGE">Discharge Summary</option>
        </select>
      </FormField>
      <FormField label="Content" required error={contentError}>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} onBlur={() => setTouched(true)} rows={6} className="mt-1 w-full rounded-md border px-3 py-2 text-sm" placeholder="Clinical note content..." />
      </FormField>
      <button type="submit" disabled={submitting} className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
        {submitting ? "Saving..." : "Save Note"}
      </button>
    </form>
  );
}
