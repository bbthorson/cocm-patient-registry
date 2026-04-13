# Future Features

## Visual "Next Steps" Patient View

The per-patient detail page should eventually include a visual interface that clearly indicates what needs to be done next for each patient. This would replace or augment the current tabbed data view with an action-oriented summary.

### Concept

A "What's Next" card at the top of the patient detail page that shows:

- **Overdue actions** (red): Assessment overdue, contact overdue, consultation needed
- **Upcoming actions** (yellow): Next contact scheduled, approaching billing threshold, medication review due
- **Completed milestones** (green): Consent recorded, initial assessment done, first consultation documented
- **Progress indicators**: Visual timeline of the patient's CoCM journey from enrollment to target achievement

### Why This Matters

BHCMs manage 50-80+ patients. When they open a patient record, they need to immediately know "what do I need to do for this person right now?" without mentally synthesizing data across multiple tabs. The current tabbed view shows all the data but doesn't prioritize actions.

### Implementation Notes

- Could be built as a server component that reads compliance gates, risk flags, and scheduling data
- Should integrate with the existing `computeRiskFlags()` logic from `src/lib/caseload/risk-flags.ts`
- Visual design should follow the PRD's "density over decoration" principle — compact, data-rich, not a wizard

### Related

- Risk flags already compute many of the "what needs to happen" signals
- Compliance gates already track the regulatory requirements
- The caseload list already surfaces priorities — this feature brings that same intelligence to the individual patient view
