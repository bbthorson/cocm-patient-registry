/**
 * MCP connector factory.
 *
 * Returns the appropriate connector based on configuration.
 * In Phase 1, always returns the stub connector.
 * Future: reads config to instantiate Epic FHIR, CommonWell, etc.
 */
import type { McpConnector } from "./types";
import { stubConnector } from "./stub";

/**
 * Get the configured MCP connector.
 *
 * @returns The active MCP connector instance
 */
export function getMcpConnector(): McpConnector {
  // Phase 1: always return stub
  // Future: check env/config for connector type and return the real one
  return stubConnector;
}

export type { McpConnector, McpStatus, FhirPatient, FhirObservation } from "./types";
