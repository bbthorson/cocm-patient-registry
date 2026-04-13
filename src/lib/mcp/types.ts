/**
 * MCP connector interface definitions.
 *
 * These types define the contract for EHR integration connectors.
 * Phase 1 ships with a stub implementation. The real Epic FHIR connector
 * (and future CommonWell/TEFCA QHIN connectors) will implement these interfaces.
 *
 * @see docs/INTEGRATION_ROADMAP.md for HIE/TEFCA integration plans
 */

/** Minimal FHIR Patient resource fields used by CareFrame */
export interface FhirPatient {
  resourceType: "Patient";
  id?: string;
  identifier?: Array<{ system: string; value: string }>;
  name?: Array<{ family: string; given: string[] }>;
  birthDate?: string;
  gender?: string;
  telecom?: Array<{ system: string; value: string }>;
  address?: Array<{
    line?: string[];
    city?: string;
    state?: string;
    postalCode?: string;
  }>;
}

/** Minimal FHIR Observation resource for assessment scores */
export interface FhirObservation {
  resourceType: "Observation";
  id?: string;
  status: "final" | "preliminary";
  code: { coding: Array<{ system: string; code: string; display: string }> };
  subject: { reference: string };
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string };
}

/** MCP connector status */
export interface McpStatus {
  connected: boolean;
  connectorName: string;
  lastSyncTime: Date | null;
  error: string | null;
}

/** Inbound patient data operations (EHR → CareFrame) */
export interface McpPatientInbound {
  /** Import a patient from a FHIR Patient resource */
  importPatient(fhirPatient: FhirPatient): Promise<{ patientId: string }>;
  /** Sync demographics for an existing patient by MRN */
  syncDemographics(mrn: string): Promise<{ updated: boolean }>;
}

/** Outbound assessment data operations (CareFrame → EHR) */
export interface McpAssessmentOutbound {
  /** Export an assessment score as a FHIR Observation */
  exportAssessment(assessmentId: string): Promise<FhirObservation>;
}

/** Main MCP connector interface */
export interface McpConnector {
  patient: McpPatientInbound;
  assessment: McpAssessmentOutbound;
  /** Check if the connector is connected and healthy */
  isConnected(): Promise<boolean>;
  /** Get the connector's current status */
  getStatus(): Promise<McpStatus>;
}
