# CareFrame Role-Based Access Control

## Roles Overview

CareFrame uses four roles that map to the CoCM team structure. Each role has specific permissions based on their clinical responsibilities.

| Role | Description | Primary Function |
|------|-------------|-----------------|
| **BHCM** | Behavioral Health Care Manager | Day-to-day patient management, assessments, time tracking |
| **PSYCHIATRIC_CONSULTANT** | Psychiatric Consultant | Weekly SCR consultations, treatment recommendations |
| **PCP** | Primary Care Provider | Read-only patient view (primary interaction is via EHR) |
| **ADMIN** | Program Administrator | User management, system config, full access for oversight |

## Permissions Matrix

| Action | BHCM | Psych Consultant | PCP | Admin |
|--------|:----:|:----------:|:---:|:-----:|
| **Patients** | | | | |
| Create patient | ✓ | | | ✓ |
| View patient | ✓ | ✓ | ✓* | ✓ |
| Edit patient | ✓ | | | ✓ |
| **Episodes** | | | | |
| Create episode | ✓ | | | ✓ |
| View episode | ✓ | ✓ | ✓* | ✓ |
| Update status | ✓ | | | ✓ |
| **Consent** | | | | |
| Record consent | ✓ | | | ✓ |
| Revoke consent | ✓ | | | ✓ |
| **Assessments** | | | | |
| Administer | ✓ | | | ✓ |
| View scores | ✓ | ✓ | ✓* | ✓ |
| **Time Tracking** | | | | |
| Log time | ✓ | | | ✓ |
| View time | ✓ | | | ✓ |
| **Consultations** | | | | |
| Document consultation | | ✓ | | ✓ |
| View consultations | ✓ | ✓ | ✓* | ✓ |
| **Medications** | | | | |
| Add/edit medication | ✓ | | | ✓ |
| View medications | ✓ | ✓ | ✓* | ✓ |
| **Billing** | | | | |
| View billing dashboard | ✓ | | | ✓ |
| Generate billing events | | | | ✓ |
| **Views** | | | | |
| Caseload list | ✓ | ✓ | | ✓ |
| SCR workspace | ✓ | ✓ | | ✓ |
| Admin panel | | | | ✓ |

*PCP: read-only access to their own patients only.

## Why These Permissions?

### BHCM is the primary operator
The BHCM runs the day-to-day CoCM program. They create patients, administer assessments, log time, and coordinate care. They're the only role that can log billable time — because CoCM billing codes are billed under the PCP but tracked by the BHCM.

### Consultants only create consultations
The Psychiatric Consultant's role is focused: review the caseload during weekly SCR sessions and document treatment recommendations. They don't manage patients directly — they advise. Giving them read access to clinical data but write access only to consultations reflects this.

### PCPs are read-only
Per the PRD: "If a PCP ever needs to log into CareFrame, the design has failed." PCPs interact with CoCM through their EHR — receiving structured consultation recommendations via MCP notifications. Read-only login exists for:
- Demos and presentations
- Small clinics without EHR integration
- Supervisor oversight

### Admins have full access
Program administrators need to manage users, view audit trails, generate billing events, and troubleshoot. They inherit all BHCM and PSYCHIATRIC_CONSULTANT permissions for coverage and testing purposes.

## Credentials and NPI

Each user has an optional **credential** field tracking their professional licensure (e.g., MD, LCSW, LPC, PMHNP, PhD). This supports:
- Displaying credentials alongside user names in clinical contexts
- Future scoping to state-based licensure requirements
- Identifying which BHCM sub-types are on the team (social worker vs. nurse vs. counselor)

**NPI (National Provider Identifier)** is:
- **Required** for `PSYCHIATRIC_CONSULTANT` — needed for billing documentation and consultation audit trail
- **Required** for `PCP` — needed for billing claims (CoCM codes are billed under the PCP's NPI)
- **Optional** for other roles — useful for BHCMs with individual NPIs

Supported credential values: MD, DO, PMHNP, NP, PA, LCSW, LICSW, LPC, LMHC, LCPC, PhD, PsyD, RN, BSN, CADC, CASAC

## Technical Implementation

Permissions are defined in `src/lib/permissions.ts` as a single authoritative matrix. API routes check permissions via:

```typescript
import { hasPermission } from "@/lib/permissions";
import { auth } from "@/lib/auth";

const session = await auth();
if (!hasPermission(session.user.role, "patient:create")) {
  return forbidden();
}
```

## Future Roles (Not Yet Implemented)

The following roles have been identified for future development:

| Role | Description | Rationale |
|------|-------------|-----------|
| **SUPERVISOR** | Oversees multiple BHCMs, reviews caseloads across the team | Larger programs need a team lead who can view aggregate data without ADMIN-level access |
| **BILLING_SPECIALIST** | Access to billing pages only, no clinical data | Separates financial operations from clinical workflows for compliance |
| **REFERRAL_COORDINATOR** | Creates patients and records referrals, nothing else | Front desk staff who intake referrals but shouldn't see clinical details |
| **BH_COUNSELOR** | Behavioral health counselor providing brief interventions | Some programs have therapists separate from the BHCM; for now, BHCM with appropriate credential covers this |

These roles should be implemented when multi-site or larger team deployments require finer-grained access control.
