/**
 * OpenAPI 3.1 spec auto-generated from Zod validation schemas.
 *
 * Each API route's request/response schemas are registered here.
 * The resulting spec is served at /api/openapi.json and rendered
 * by Scalar at /admin/api-docs.
 *
 * To add a new endpoint:
 * 1. Define your Zod schema in the appropriate lib/ file
 * 2. Register it in this file with createDocument()
 * 3. The docs update automatically
 */
import { createDocument } from "zod-openapi";
import { z } from "zod";

// -- Shared schemas ----------------------------------------------------------
import { CreatePatientSchema, UpdatePatientSchema, PatientQuerySchema } from "@/lib/patients/schemas";
import { CreateAssessmentSchema, AssessmentQuerySchema } from "@/lib/assessments/schemas";
import { CreateEpisodeSchema, UpdateEpisodeStatusSchema } from "@/lib/episodes/schemas";
import { CreateConsentSchema, RevokeConsentSchema } from "@/lib/consent/schemas";
import { CreateTimeEntrySchema, TimeEntryQuerySchema, BillingSummaryQuerySchema } from "@/lib/billing/schemas";
import { CreateConsultationSchema } from "@/lib/scr/schemas";
import { CreateUserSchema, UpdateUserSchema } from "@/lib/admin/schemas";
import { CreateTaskSchema, UpdateTaskSchema, TaskQuerySchema } from "@/lib/tasks/schemas";

// -- Inline schemas (duplicated from route files for doc generation) ----------
const CreateNoteSchema = z.object({
  episodeId: z.string().describe("Episode ID the note belongs to"),
  noteType: z.enum(["PROGRESS", "PHONE", "SCR", "INITIAL", "DISCHARGE"]).describe("Type of clinical note"),
  content: z.string().min(1).describe("Note content"),
});

const CreateMedicationSchema = z.object({
  episodeId: z.string().describe("Episode ID"),
  name: z.string().min(1).describe("Medication name"),
  dosage: z.string().describe("Dosage (e.g., '50mg')"),
  frequency: z.string().default("once daily").describe("Dosing frequency"),
  prescriber: z.string().describe("Prescriber name"),
  rxnormCode: z.string().optional().describe("RxNorm code for the medication"),
  startDate: z.string().describe("Start date (ISO 8601)"),
});

const CreateContactSchema = z.object({
  type: z.enum(["PHONE", "VIDEO", "IN_PERSON", "PORTAL_MESSAGE", "EMAIL"]).describe("Contact method"),
  date: z.string().describe("Contact date (ISO 8601)"),
  duration: z.number().int().positive().describe("Duration in minutes"),
  successful: z.boolean().describe("Whether the contact was successful"),
  notes: z.string().optional().describe("Contact notes"),
  nextContactDate: z.string().optional().describe("Next scheduled contact date"),
});

// -- Common response schemas -------------------------------------------------
const ErrorResponse = z.object({
  success: z.literal(false),
  error: z.object({
    message: z.string(),
    code: z.string().optional(),
    details: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
  }),
});

const SuccessResponse = z.object({
  success: z.literal(true),
  data: z.unknown(),
});

// -- Path parameter schemas --------------------------------------------------
const patientIdParam = z.string().describe("Patient UUID");
const episodeIdParam = z.string().describe("Episode UUID");

// -- Generate the document ---------------------------------------------------
export function generateOpenApiSpec() {
  return createDocument({
    openapi: "3.1.0",
    info: {
      title: "CareFrame API",
      version: "1.0.0",
      description:
        "RESTful API for the CareFrame Collaborative Care Management (CoCM) registry. " +
        "All endpoints require JWT authentication via the Authorization header or session cookie. " +
        "Role-based access control restricts operations based on the authenticated user's role.",
      contact: { name: "CareFrame Team" },
    },
    servers: [
      { url: "http://localhost:3100", description: "Local development" },
    ],
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT session token from /api/auth/signin",
        },
      },
    },
    paths: {
      // =====================================================================
      // PATIENTS
      // =====================================================================
      "/api/patients": {
        get: {
          operationId: "listPatients",
          summary: "List patients",
          description: "Search and paginate through the patient registry. Supports text search by name/MRN and filtering by PCP or active status.",
          tags: ["Patients"],
          requestParams: { query: PatientQuerySchema },
          responses: {
            200: { description: "Patient list with pagination metadata", content: { "application/json": { schema: SuccessResponse } } },
            401: { description: "Not authenticated", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
        post: {
          operationId: "createPatient",
          summary: "Create a patient",
          description: "Register a new patient in the CoCM registry. MRN must be unique. Requires patient:create permission (BHCM, ADMIN).",
          tags: ["Patients"],
          requestBody: { content: { "application/json": { schema: CreatePatientSchema } } },
          responses: {
            201: { description: "Patient created", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error", content: { "application/json": { schema: ErrorResponse } } },
            403: { description: "Insufficient permissions", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/patients/{patientId}": {
        get: {
          operationId: "getPatient",
          summary: "Get patient details",
          description: "Retrieve a single patient record with demographics, PCP, and enrollment status.",
          tags: ["Patients"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          responses: {
            200: { description: "Patient record", content: { "application/json": { schema: SuccessResponse } } },
            404: { description: "Patient not found", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
        patch: {
          operationId: "updatePatient",
          summary: "Update patient demographics",
          description: "Partial update of patient demographics. Requires patient:update permission.",
          tags: ["Patients"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: UpdatePatientSchema } } },
          responses: {
            200: { description: "Patient updated", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },

      // =====================================================================
      // ASSESSMENTS
      // =====================================================================
      "/api/patients/{patientId}/assessments": {
        get: {
          operationId: "listAssessments",
          summary: "List patient assessments",
          description: "Retrieve assessment history for a patient. Optionally filter by instrument type (PHQ9, GAD7, etc.).",
          tags: ["Assessments"],
          requestParams: {
            path: z.object({ patientId: patientIdParam }),
            query: AssessmentQuerySchema,
          },
          responses: {
            200: { description: "Assessment list with scores and severity", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "createAssessment",
          summary: "Administer an assessment",
          description: "Score and record a clinical assessment (PHQ-9, GAD-7, PHQ-2, GAD-2, or C-SSRS). Auto-calculates total score and severity. Triggers safety alerts for suicidal ideation responses.",
          tags: ["Assessments"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateAssessmentSchema } } },
          responses: {
            201: { description: "Assessment scored and saved", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error (wrong number of responses, etc.)", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },

      // =====================================================================
      // EPISODES
      // =====================================================================
      "/api/patients/{patientId}/episodes": {
        get: {
          operationId: "listEpisodes",
          summary: "List patient episodes",
          description: "Retrieve all CoCM episodes for a patient, including care team and diagnoses.",
          tags: ["Episodes"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          responses: {
            200: { description: "Episode list", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "createEpisode",
          summary: "Enroll patient in CoCM",
          description: "Create a new CoCM episode. Requires active consent (Compliance Gate 1). Assigns diagnoses and care team members.",
          tags: ["Episodes"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateEpisodeSchema } } },
          responses: {
            201: { description: "Episode created", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error or consent not active", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/patients/{patientId}/episodes/{episodeId}": {
        patch: {
          operationId: "updateEpisodeStatus",
          summary: "Update episode status",
          description: "Transition episode through FHIR EpisodeOfCare states (PLANNED → ACTIVE → FINISHED, etc.).",
          tags: ["Episodes"],
          requestParams: { path: z.object({ patientId: patientIdParam, episodeId: episodeIdParam }) },
          requestBody: { content: { "application/json": { schema: UpdateEpisodeStatusSchema } } },
          responses: {
            200: { description: "Episode status updated", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Invalid status transition", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },

      // =====================================================================
      // CONSENT
      // =====================================================================
      "/api/patients/{patientId}/consent": {
        get: {
          operationId: "listConsents",
          summary: "List patient consents",
          description: "Retrieve consent history for a patient.",
          tags: ["Consent"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          responses: {
            200: { description: "Consent list", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "recordConsent",
          summary: "Record patient consent",
          description: "Record that a patient has consented to CoCM services. Required before episode creation or time tracking (Compliance Gate 1).",
          tags: ["Consent"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateConsentSchema } } },
          responses: {
            201: { description: "Consent recorded", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },
      "/api/patients/{patientId}/consent/{consentId}/revoke": {
        post: {
          operationId: "revokeConsent",
          summary: "Revoke patient consent",
          description: "Revoke an active consent. This does not delete the consent record — it marks it as revoked with a timestamp for the audit trail.",
          tags: ["Consent"],
          requestParams: { path: z.object({ patientId: patientIdParam, consentId: z.string().describe("Consent UUID") }) },
          requestBody: { content: { "application/json": { schema: RevokeConsentSchema } } },
          responses: {
            200: { description: "Consent revoked", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // TIME TRACKING & BILLING
      // =====================================================================
      "/api/patients/{patientId}/time-entries": {
        get: {
          operationId: "listTimeEntries",
          summary: "List time entries",
          description: "Retrieve time entries for a patient, optionally filtered by billing period (YYYY-MM).",
          tags: ["Time Tracking"],
          requestParams: {
            path: z.object({ patientId: patientIdParam }),
            query: TimeEntryQuerySchema,
          },
          responses: {
            200: { description: "Time entry list grouped by billing period", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "createTimeEntry",
          summary: "Log billable time",
          description: "Record a time entry for CoCM activities. Requires active consent and active episode (Compliance Gates 1 & 2). Activity types: CHART_REVIEW, PATIENT_CONTACT, CARE_COORDINATION, SCR_PARTICIPATION, MEDICATION_MANAGEMENT, REFERRAL_MANAGEMENT, DOCUMENTATION, OTHER_BILLABLE, NON_BILLABLE.",
          tags: ["Time Tracking"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateTimeEntrySchema } } },
          responses: {
            201: { description: "Time entry logged", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error or compliance gate failure", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/billing/summary": {
        get: {
          operationId: "getBillingSummary",
          summary: "Get billing summary",
          description: "Calculate CPT codes, reimbursement estimates, and compliance gate status for all active patients in a billing period.",
          tags: ["Billing"],
          requestParams: { query: BillingSummaryQuerySchema },
          responses: {
            200: { description: "Billing summary with CPT codes and revenue estimates", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // CONSULTATIONS (SCR)
      // =====================================================================
      "/api/patients/{patientId}/consultations": {
        get: {
          operationId: "listConsultations",
          summary: "List consultations",
          description: "Retrieve psychiatric consultation history for a patient.",
          tags: ["Consultations"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          responses: {
            200: { description: "Consultation list", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "createConsultation",
          summary: "Document a consultation",
          description: "Record a psychiatric consultation from an SCR session. Includes recommendations, medication changes, and follow-up plan. Requires consultation:create permission (PSYCHIATRIC_CONSULTANT, ADMIN). Satisfies Compliance Gate 4.",
          tags: ["Consultations"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateConsultationSchema } } },
          responses: {
            201: { description: "Consultation documented", content: { "application/json": { schema: SuccessResponse } } },
            403: { description: "Only Psychiatric Consultants can create consultations", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },

      // =====================================================================
      // MEDICATIONS
      // =====================================================================
      "/api/patients/{patientId}/medications": {
        post: {
          operationId: "createMedication",
          summary: "Add a medication",
          description: "Record a psychiatric medication for a patient. Tracks dosage, frequency, prescriber, and optional RxNorm code.",
          tags: ["Medications"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateMedicationSchema } } },
          responses: {
            201: { description: "Medication added", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // CONTACTS
      // =====================================================================
      "/api/patients/{patientId}/contacts": {
        post: {
          operationId: "createContact",
          summary: "Log a patient contact",
          description: "Record a patient contact (phone, video, in-person, portal message, or email). Tracks duration and success.",
          tags: ["Contacts"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateContactSchema } } },
          responses: {
            201: { description: "Contact logged", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // CLINICAL NOTES
      // =====================================================================
      "/api/patients/{patientId}/notes": {
        post: {
          operationId: "createNote",
          summary: "Create a clinical note",
          description: "Write a clinical note (progress, phone, SCR, initial assessment, or discharge). Linked to an episode.",
          tags: ["Clinical Notes"],
          requestParams: { path: z.object({ patientId: patientIdParam }) },
          requestBody: { content: { "application/json": { schema: CreateNoteSchema } } },
          responses: {
            201: { description: "Note created", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // ADMIN
      // =====================================================================
      "/api/admin/users": {
        get: {
          operationId: "listUsers",
          summary: "List users",
          description: "Retrieve all user accounts. Requires admin:access permission.",
          tags: ["Admin"],
          responses: {
            200: { description: "User list", content: { "application/json": { schema: SuccessResponse } } },
            403: { description: "Admin access required", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
        post: {
          operationId: "createUser",
          summary: "Create a user",
          description: "Create a new user account. NPI is required for PSYCHIATRIC_CONSULTANT and PCP roles. Requires user:create permission.",
          tags: ["Admin"],
          requestBody: { content: { "application/json": { schema: CreateUserSchema } } },
          responses: {
            201: { description: "User created", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error (e.g., missing NPI)", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/admin/users/{userId}": {
        patch: {
          operationId: "updateUser",
          summary: "Update a user",
          description: "Partial update of user account (name, role, NPI, credential, active status).",
          tags: ["Admin"],
          requestParams: { path: z.object({ userId: z.string().describe("User UUID") }) },
          requestBody: { content: { "application/json": { schema: UpdateUserSchema } } },
          responses: {
            200: { description: "User updated", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // TASKS (FHIR Task)
      // =====================================================================
      "/api/tasks": {
        get: {
          operationId: "listTasks",
          summary: "List tasks",
          description: "List tasks across all patients. Filterable by status, priority, task code, owner, and patient. Default: open tasks sorted by priority (STAT first).",
          tags: ["Tasks"],
          requestParams: { query: TaskQuerySchema },
          responses: {
            200: { description: "Task list with pagination", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
        post: {
          operationId: "createTask",
          summary: "Create a manual task",
          description: "Create an ad-hoc task for a patient. Sets intent=PROPOSAL. Requires task:create permission (BHCM, ADMIN).",
          tags: ["Tasks"],
          requestBody: { content: { "application/json": { schema: CreateTaskSchema } } },
          responses: {
            201: { description: "Task created", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Validation error", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/tasks/{taskId}": {
        get: {
          operationId: "getTask",
          summary: "Get task details",
          description: "Retrieve a single task with patient and owner details.",
          tags: ["Tasks"],
          requestParams: { path: z.object({ taskId: z.string().describe("Task UUID") }) },
          responses: {
            200: { description: "Task details", content: { "application/json": { schema: SuccessResponse } } },
            404: { description: "Task not found", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
        patch: {
          operationId: "updateTask",
          summary: "Update task status",
          description: "Transition task status or reassign owner. Valid transitions: REQUESTED → ACCEPTED → IN_PROGRESS → COMPLETED/FAILED. Any → CANCELLED.",
          tags: ["Tasks"],
          requestParams: { path: z.object({ taskId: z.string().describe("Task UUID") }) },
          requestBody: { content: { "application/json": { schema: UpdateTaskSchema } } },
          responses: {
            200: { description: "Task updated", content: { "application/json": { schema: SuccessResponse } } },
            400: { description: "Invalid status transition", content: { "application/json": { schema: ErrorResponse } } },
          },
        },
      },
      "/api/patients/{patientId}/tasks": {
        get: {
          operationId: "listPatientTasks",
          summary: "List patient tasks",
          description: "Retrieve tasks for a specific patient. Filterable by status and task code.",
          tags: ["Tasks"],
          requestParams: {
            path: z.object({ patientId: patientIdParam }),
            query: TaskQuerySchema,
          },
          responses: {
            200: { description: "Patient task list", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },

      // =====================================================================
      // QUESTIONNAIRES
      // =====================================================================
      "/api/questionnaires": {
        get: {
          operationId: "listQuestionnaires",
          summary: "List FHIR Questionnaires",
          description: "Retrieve available assessment instruments as FHIR Questionnaire resources. Includes PHQ-9, GAD-7, PHQ-2, GAD-2, and C-SSRS with LOINC-coded items.",
          tags: ["Assessments"],
          responses: {
            200: { description: "FHIR Questionnaire bundle", content: { "application/json": { schema: SuccessResponse } } },
          },
        },
      },
    },
  });
}
