# CareFrame Clinical Documentation

## Collaborative Care Model (CoCM) Overview

CareFrame implements the five core CoCM principles:
1. **Patient-centered team care** — BHCM, Psychiatric Consultant, PCP
2. **Population-based care** — Caseload management via registry
3. **Measurement-based treatment to target** — PHQ-9, GAD-7 tracking
4. **Evidence-based care** — Treatment protocols
5. **Accountable care** — Outcome tracking and billing compliance

## Assessment Instruments

### PHQ-9 (Depression)
- 9 items, scored 0-3 each (max 27)
- LOINC: 44249-1 (panel), 44261-6 (total)
- Severity: Minimal (0-4), Mild (5-9), Moderate (10-14), Mod-Severe (15-19), Severe (20-27)
- Remission: Score < 5
- **Item 9**: Suicidal ideation screen — any positive response triggers safety alert

### GAD-7 (Anxiety)
- 7 items, scored 0-3 each (max 21)
- LOINC: 69725-0 (panel), 69737-5 (total)
- Severity: Minimal (0-4), Mild (5-9), Moderate (10-14), Severe (15-21)

### PHQ-2 / GAD-2 (Screeners)
- 2-item screening versions. Positive screen at score ≥ 3.

### C-SSRS (Suicide Risk)
- 6 yes/no questions with escalating severity
- Triage level = highest affirmative question number

## CPT Billing Codes

| Code | Minutes | Context | Approx. Rate |
|------|---------|---------|-------------|
| 99492 | ≥ 70 | First calendar month | $163 |
| 99493 | ≥ 60 | Subsequent months | $130 |
| 99494 | +30 beyond base | Add-on to 99492/99493 | $67 |
| G2214 | ≥ 30 | Reduced threshold | $52 |
| 99484 | ≥ 20 | General BHI alternative | $48 |

## Compliance Gates

CareFrame enforces four CMS requirements as hard gates:
1. **Consent**: Active consent before time tracking
2. **Enrollment**: Active episode before billable activities
3. **Assessment**: Score recorded within 30 days of enrollment
4. **Consultation**: Psychiatric review documented per billing period (for 99492/99493)
