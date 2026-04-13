# Integration Roadmap

Future integration points beyond EHR connectivity via MCP.

## HIE / TEFCA Integration on Patient Enrollment

**When a patient is added to the CareFrame registry, the system should eventually also submit a query or registration to a Health Information Exchange (HIE) network.**

### Target Networks

- **CommonWell Health Alliance** — Patient linking and record location services. When a patient is enrolled in CoCM, CareFrame should register the patient with CommonWell to enable cross-organization record discovery and document retrieval.
- **TEFCA QHIN (Qualified Health Information Network)** — Under the Trusted Exchange Framework and Common Agreement, CareFrame should be able to query any TEFCA-participating QHIN for the patient's records at enrollment time. This enables:
  - Pulling prior behavioral health treatment history from other providers
  - Discovering existing medication lists from pharmacies and other prescribers
  - Locating prior assessment scores (PHQ-9, GAD-7) from referring providers
  - Identifying care gaps or duplicate services

### Implementation Approach

1. **Phase 1 (current):** Patient enrollment is local-only. No external network queries.
2. **Phase 2 (MCP connectors):** EHR-specific integration via FHIR/MCP. Demographics inbound, assessments outbound.
3. **Future:** Add an HIE connector (likely as an MCP connector or a dedicated service) that:
   - On patient enrollment → sends a patient discovery/match request to CommonWell or a TEFCA QHIN
   - Retrieves any available records (CCDA documents, FHIR resources) and surfaces them in the patient detail view
   - Supports both IHE-based queries (XCA/XCPD) and FHIR-based queries depending on the QHIN

### Technical Considerations

- **Patient matching:** HIE queries require robust patient demographics (name, DOB, gender, address, SSN last 4). CareFrame's patient model already captures most of this, but SSN is intentionally excluded for privacy. MRN + demographics should be sufficient for probabilistic matching.
- **Consent:** Some HIE networks require explicit patient consent for record exchange. This may need to extend the existing CareFrame consent model to include an HIE opt-in scope.
- **TEFCA credential requirements:** Participating as a TEFCA participant or sub-participant requires organizational onboarding with a QHIN. This is an operational/business prerequisite, not just a technical one.
- **Latency:** HIE queries can take seconds to minutes. Enrollment should not block on HIE responses — fire the query async and surface results when available.

### Relevant Standards

- TEFCA Common Agreement v2.0+
- IHE XCA (Cross-Community Access) / XCPD (Cross-Community Patient Discovery)
- FHIR US Core profiles for interoperability
- CommonWell REST API for patient linking
- Carequality framework (another TEFCA QHIN option)
