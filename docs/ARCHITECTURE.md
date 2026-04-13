# CareFrame Architecture

## Overview

CareFrame is a Next.js 16 application with a PostgreSQL database, designed as an open-core CoCM (Collaborative Care Model) patient registry.

```
┌─────────────────────────────────────────────┐
│              Next.js 16 App                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  │
│  │  React   │  │ API      │  │ Server   │  │
│  │  Pages   │  │ Routes   │  │ Actions  │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  │
│       │              │             │        │
│  ┌────┴──────────────┴─────────────┴──────┐ │
│  │         Business Logic Layer           │ │
│  │  assessments/ billing/ compliance/     │ │
│  │  caseload/    scr/     episodes/       │ │
│  └──────────────────┬────────────────────┘  │
│                     │                       │
│  ┌──────────────────┴────────────────────┐  │
│  │          Prisma ORM + Audit           │  │
│  └──────────────────┬────────────────────┘  │
│                     │                       │
│  ┌──────────────────┴────────────────────┐  │
│  │          MCP Connector (Stub)         │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
                     │
              ┌──────┴──────┐
              │ PostgreSQL  │
              │   16+       │
              └─────────────┘
```

## Key Directories

| Path | Purpose |
|------|---------|
| `src/app/(dashboard)/` | Authenticated pages (caseload, patients, SCR, billing, admin) |
| `src/app/api/` | REST API routes |
| `src/lib/assessments/` | Assessment instrument definitions and scoring engine |
| `src/lib/billing/` | CPT code calculation and billing period utilities |
| `src/lib/compliance/` | CMS compliance gate checks |
| `src/lib/caseload/` | Caseload aggregation queries and risk flag computation |
| `src/lib/scr/` | SCR caseload queries |
| `src/lib/mcp/` | MCP connector interface and stub |
| `src/components/` | React UI components |
| `prisma/` | Database schema and migrations |

## Data Flow

1. **Auth**: JWT-based via Auth.js v5. Edge-safe config in `auth.config.ts`, full server config in `auth.ts`.
2. **API**: All mutations go through API routes with Zod validation → business logic → Prisma → audit log.
3. **Pages**: Server components fetch data directly via Prisma. Client components use API routes for mutations.
4. **Audit**: Every CREATE/UPDATE/DELETE auto-generates an immutable audit log entry.

## Compliance Gates

Four CMS billing gates enforced in `src/lib/compliance/gates.ts`:
1. Active patient consent
2. Active CoCM episode
3. Assessment within 30 days of enrollment
4. Psychiatric consultation per billing period

## FHIR Alignment

The Prisma schema maps to FHIR R4 resources. See the schema comments for mappings.
LOINC codes are embedded in assessment instrument definitions.
