/**
 * Patient create/edit form.
 *
 * Handles both new patient creation and editing existing patients.
 * Uses React Hook Form with Zod validation.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreatePatientSchema, type CreatePatientInput } from "@/lib/patients/schemas";

interface PatientFormProps {
  /** Available PCPs for assignment */
  pcps: { id: string; name: string }[];
  /** If provided, form is in edit mode with pre-filled values */
  defaultValues?: Partial<CreatePatientInput>;
  /** Patient ID for edit mode */
  patientId?: string;
}

export function PatientForm({ pcps, defaultValues, patientId }: PatientFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const isEdit = !!patientId;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreatePatientInput>({
    resolver: zodResolver(CreatePatientSchema),
    defaultValues: {
      gender: "unknown",
      ...defaultValues,
    },
  });

  async function onSubmit(data: CreatePatientInput) {
    setServerError("");

    try {
      const url = isEdit ? `/api/patients/${patientId}` : "/api/patients";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!result.success) {
        setServerError(result.error?.message ?? "Failed to save patient");
        return;
      }

      const id = isEdit ? patientId : result.data.id;
      router.push(`/patients/${id}`);
      router.refresh();
    } catch {
      setServerError("An unexpected error occurred");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      {/* MRN */}
      {!isEdit && (
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Medical Record Number (MRN)
          </label>
          <input
            {...register("mrn")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="MRN-001"
          />
          {errors.mrn && (
            <p className="mt-1 text-xs text-red-600">{errors.mrn.message}</p>
          )}
        </div>
      )}

      {/* Name */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            First Name
          </label>
          <input
            {...register("firstName")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.firstName && (
            <p className="mt-1 text-xs text-red-600">
              {errors.firstName.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Last Name
          </label>
          <input
            {...register("lastName")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.lastName && (
            <p className="mt-1 text-xs text-red-600">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      {/* DOB + Gender */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Date of Birth
          </label>
          <input
            type="date"
            {...register("dateOfBirth")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.dateOfBirth && (
            <p className="mt-1 text-xs text-red-600">
              {errors.dateOfBirth.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Gender
          </label>
          <select
            {...register("gender")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="unknown">Select...</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
          {errors.gender && (
            <p className="mt-1 text-xs text-red-600">{errors.gender.message}</p>
          )}
        </div>
      </div>

      {/* Contact */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Phone
          </label>
          <input
            type="tel"
            {...register("phone")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="555-0100"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            type="email"
            {...register("email")}
            className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>
      </div>

      {/* PCP Assignment */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Primary Care Provider
        </label>
        <select
          {...register("pcpId")}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">None assigned</option>
          {pcps.map((pcp) => (
            <option key={pcp.id} value={pcp.id}>
              {pcp.name}
            </option>
          ))}
        </select>
      </div>

      {/* Referral Source */}
      <div>
        <label className="block text-sm font-medium text-gray-700">
          Referral Source
        </label>
        <select
          {...register("referralSource")}
          className="mt-1 w-full rounded-md border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">Not specified</option>
          <option value="PCP">PCP Referral</option>
          <option value="SELF">Self-Referral</option>
          <option value="SCREENING">Screening-Identified</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isSubmitting
            ? "Saving..."
            : isEdit
              ? "Update Patient"
              : "Create Patient"}
        </button>
      </div>
    </form>
  );
}
