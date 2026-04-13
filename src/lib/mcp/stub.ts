/**
 * Stub MCP connector implementation.
 *
 * Logs all calls and returns mock data. Every method documents what
 * the real implementation will do when connected to an EHR.
 *
 * Used in Phase 1 when no EHR integration is configured.
 */
import type {
  McpConnector,
  McpPatientInbound,
  McpAssessmentOutbound,
  McpStatus,
  FhirPatient,
  FhirObservation,
} from "./types";

const stubPatient: McpPatientInbound = {
  /**
   * Real implementation: Sends the FHIR Patient resource to the EHR's
   * patient registration endpoint via SMART on FHIR.
   */
  async importPatient(fhirPatient: FhirPatient) {
    console.log("[MCP Stub] importPatient called:", fhirPatient.id);
    return { patientId: "stub-" + Date.now() };
  },

  /**
   * Real implementation: Queries the EHR for the patient by MRN,
   * then updates CareFrame demographics with any changes.
   */
  async syncDemographics(mrn: string) {
    console.log("[MCP Stub] syncDemographics called for MRN:", mrn);
    return { updated: false };
  },
};

const stubAssessment: McpAssessmentOutbound = {
  /**
   * Real implementation: Converts the assessment to a FHIR Observation
   * and pushes it to the EHR via the FHIR API.
   */
  async exportAssessment(assessmentId: string): Promise<FhirObservation> {
    console.log("[MCP Stub] exportAssessment called:", assessmentId);
    return {
      resourceType: "Observation",
      status: "final",
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "44261-6",
            display: "PHQ-9 total score",
          },
        ],
      },
      subject: { reference: "Patient/stub" },
      effectiveDateTime: new Date().toISOString(),
      valueQuantity: { value: 0, unit: "{score}" },
    };
  },
};

/** Stub MCP connector instance */
export const stubConnector: McpConnector = {
  patient: stubPatient,
  assessment: stubAssessment,

  async isConnected() {
    return false;
  },

  async getStatus(): Promise<McpStatus> {
    return {
      connected: false,
      connectorName: "Stub (No EHR Connected)",
      lastSyncTime: null,
      error: null,
    };
  },
};
