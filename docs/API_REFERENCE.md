# Sagitta — API Reference

## Conventions

- **Base URL (local):** `http://127.0.0.1:8787`
- **Auth:** `Authorization: Bearer <session-token>` (opaque token from login/register; stored as SHA-256 hash server-side; 7-day expiry; revoked on logout/deletion).
- **Content type:** `application/json` (UTF-8).
- **Error envelope:** `{ "error": { "code": "UNAUTHENTICATED|FORBIDDEN|TENANT_FORBIDDEN|VALIDATION|NOT_FOUND|INVALID_JSON|SIGNATURE_INVALID|RATE_LIMITED|INTERNAL|...", "message": "..." } }` with HTTP status.
- **Headers:** `x-request-id` returned on every response; security headers `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`.
- **RBAC:** enforced server-side per route; roles: `platform_owner`, `platform_admin`, `institution_owner`, `institution_admin`, `placement_director`, `placement_officer`, `faculty`, `department_head`, `student`, `auditor`, `read_only_analyst`, `recruiter`, `company_admin`.
- **Tenant isolation:** every institution/employer resource calls `assertSameTenant` server-side; cross-tenant attempts return `403 TENANT_FORBIDDEN`.
- **OpenAPI:** the platform server exposes plain JSON routes and does not currently ship an OpenAPI document; this file is the authoritative route inventory (68 routes). The Firebase Functions callables are documented in `backend/functions/src/`.

## Platform API routes (68)

### Health & Public
| Method | Path | Auth / permission | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Liveness `{status, service}` |
| POST | `/api/public/enquiries` | Public | Contact/pilot enquiry → persists to `crm_leads` |
| POST | `/api/analytics/events` | Public (consent-gated) | First-party analytics event ingestion (unknown events rejected) |

### Authentication
| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register `student`, `recruiter`, or `company_admin` (privileged roles rejected 403); returns `{user, token}` |
| POST | `/api/auth/login` | Public | Authenticate; returns `{token, user}` |
| POST | `/api/auth/logout` | Bearer | Revoke current session |
| GET | `/api/auth/me` | Bearer | Current actor `{sessionId,userId,email,name,role,orgId}` |
| POST | `/api/auth/verify-email-request` | Public | Queue email verification request (no SMTP configured) |
| POST | `/api/auth/password-reset-request` | Public | Queue password reset request (no SMTP configured) |

### Student profile & consents
| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/students/me/profile` | `profile.manage` | Fetch profile |
| PUT | `/api/students/me/profile` | `profile.manage` | Update headline, bio, city, graduation year, phone, LinkedIn, visibility |
| POST | `/api/students/me/consents` | `profile.manage` | Record/revoke consent by purpose |

### Career Evidence Passport
| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/evidence` | `evidence.write` | List own non-deleted evidence |
| POST | `/api/evidence` | `evidence.write` | Create evidence (starts `self_reported`, version 1) |
| PATCH | `/api/evidence/:id` | `evidence.write` | Update own evidence (versioned snapshot) |
| DELETE | `/api/evidence/:id` | `evidence.write` | Soft-delete with retention window |
| GET | `/api/evidence/:id/versions` | `evidence.write` | Version history snapshots |
| POST | `/api/evidence/:id/verify` | `evidence.verify` | Verifier in same tenant upgrades state (`platform_assessed`/`institution_verified`/`employer_verified`); self-verification forbidden |
| POST | `/api/evidence/:id/revoke` | `evidence.verify` | Revoke verification back to `self_reported` |

### Readiness & Scenario Simulator
| Method | Path | Permission | Purpose |
|---|---|---|---|
| POST | `/api/readiness/evaluate` | `readiness.read` | Compute explainable v1.0.0 readiness (score, 9 dimensions, coverage, gaps, actions, explanation, missingInformation, whyChanged) and store snapshot |
| GET | `/api/readiness/history` | `readiness.read` | Own historical evaluations |
| POST | `/api/readiness/simulate` | `readiness.read` | Deterministic non-predictive what-if scenario simulator with disclosure |
| GET | `/api/readiness/model` | Public | Scoring/model metadata with non-validated disclosure |

### AI Career Assistant
| Method | Path | Permission | Purpose |
|---|---|---|---|
| POST | `/api/ai/chat` | `ai.use` | Persistent conversation; injects only acting student's own readiness/evidence context; policy/injection refusal; offline deterministic coach fallback; citations |

### Opportunities & Applications
| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/opportunities` | `opportunity.read` (auth required) | List non-deleted verified/pending opportunities |
| GET | `/api/opportunities/:id` | `opportunity.read` | Opportunity detail |
| POST | `/api/opportunities/:id/save` | `opportunity.read` | Save opportunity |
| POST | `/api/opportunities/:id/report` | `opportunity.read` | Report scam/expired listing |
| GET | `/api/applications` | `application.write` | List own applications |
| POST | `/api/applications` | `application.write` | Create application |
| GET | `/api/applications/:id` | `application.write` | Get own application |
| PATCH | `/api/applications/:id` | `application.write` | Update stage/notes/interview fields |

### Institutions (B2B)
| Method | Path | Permission | Purpose |
|---|---|---|---|
| POST | `/api/institutions` | `institution.manage` | Create institution organisation |
| GET | `/api/institutions` | `platform.analytics` | List institutions (platform roles) |
| GET | `/api/institutions/:orgId/analytics` | `institution.analytics` | Tenant analytics (readiness distribution, counts) |
| GET | `/api/institutions/:orgId/cohorts` | `institution.analytics` | List cohorts + member counts |
| POST | `/api/institutions/:orgId/cohorts` | `cohort.manage` | Create cohort |
| POST | `/api/institutions/:orgId/import` | `cohort.manage` | Bulk CSV/JSON student-cohort import |
| GET | `/api/institutions/:orgId/students` | `institution.analytics` | Tenant students roster |
| POST | `/api/institutions/:orgId/interventions` | `institution.interventions` | Create intervention (target student must belong to tenant) |
| GET | `/api/institutions/:orgId/interventions` | `institution.interventions` | List interventions |
| PATCH | `/api/institutions/:orgId/interventions/:id` | `institution.interventions` | Update intervention status/due date |
| POST | `/api/institutions/:orgId/interventions/:id/milestones` | `institution.interventions` | Add milestone |
| GET | `/api/institutions/:orgId/interventions/:id/milestones` | `institution.interventions` | List milestones |
| GET | `/api/institutions/:orgId/reports` | `institution.analytics` | Aggregated cohort/readiness/evidence/intervention report |

### Employers (B2B)
| Method | Path | Permission | Purpose |
|---|---|---|---|
| POST | `/api/employers/register` | Public | Register employer org; optional `adminEmail`+`adminPassword` creates `company_admin` linked to org and returns session `token` |
| GET | `/api/employers/profile` | `employer.candidates` (company_admin/recruiter) | Own employer org + employer record |
| POST | `/api/employers/:employerId/verify` | `platform.users` | Platform verification workflow (`unverified`/`pending`/`verified`/`rejected`) |
| GET | `/api/employers/roles` | `employer.roles` | List own organisation roles |
| POST | `/api/employers/roles` | `employer.roles` | Publish role (starts `pending` verification) |
| GET | `/api/employers/candidates` | `employer.candidates` | Consent-aware candidate search (requires profile + evidence `public_employer_optin` + `employer_candidate_search` consent); logs audit event |
| POST | `/api/employers/shortlist` | `employer.shortlist` | Shortlist consenting candidate (persisted, tenant-scoped) |
| GET | `/api/employers/shortlisted` | `employer.shortlist` | List shortlisted candidates for actor org |
| PATCH | `/api/employers/shortlisted/:id` | `employer.shortlist` | Advance pipeline stage (`shortlisted`/`interview`/`offer`/`rejected`) |
| POST | `/api/employers/outcomes` | `employer.outcomes` | Record hiring outcome (tenant-scoped) |
| GET | `/api/employers/outcomes` | `employer.outcomes` | List hiring outcomes for actor org |

### Billing, Subscriptions & Webhooks
| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/billing/plans` | Public | Configurable pricing catalog (`platform/config/pricing.json`) |
| POST | `/api/billing/checkout` | `billing.manage` | Create checkout (providers: `razorpay`, `stripe`, `manual_invoice`, `demo`; no card storage) |
| GET | `/api/billing/subscription` | `billing.read` | Current subscription + entitlements |
| GET | `/api/billing/invoices` | `billing.read` | Own/org invoices |
| POST | `/api/billing/webhooks/:provider` | HMAC signature (fail-closed) | Idempotent webhook processing (`payment_succeeded`, `payment_failed`, `subscription_cancelled`); requires `x-webhook-signature` + `x-webhook-event-id` |

### Admin Analytics, CRM & Data Rights
| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/api/admin/analytics` | `platform.analytics` | MRR/ARR/activation/conversion/churn/institution adoption/employer funnel (excludes demo/test accounts) + metric definitions |
| GET | `/api/admin/crm/leads` | `platform.crm` | List CRM leads |
| POST | `/api/admin/crm/leads` | `platform.crm` | Create institution/employer lead |
| POST | `/api/admin/crm/leads/:id/stage` | `platform.crm` | Advance stage (`new`→`contacted`→`discovery`→`demo`→`pilot_proposal`→`contract`→`renewal`) |
| GET | `/api/admin/crm/pipeline` | `platform.crm` | Stage counts (excludes demo leads) |
| POST | `/api/admin/crm/leads/:id/followups` | `platform.crm` | Add follow-up note |
| POST | `/api/admin/crm/leads/:id/feedback` | `platform.crm` | Add rating 1–5 + comment |
| GET | `/api/data/export` | `data.export` | User data portability export (profile, consent, evidence, applications, readiness) |
| DELETE | `/api/account` | `account.delete` | Account deletion propagation (soft-delete + revoke sessions + retention window) |

## Existing Firebase Cloud Functions callables (`backend/functions/src/`)

| Export | Source file | Auth | Purpose |
|---|---|---|---|
| `health` | `health.ts` | Public | Health check |
| `proxyAI` | `ai/proxy.ts` | Callable auth | Non-streaming LLM completion with allowlist/quota |
| `streamAI` | `ai/stream.ts` | Callable auth / HTTPS POST | SSE streaming AI with auth + quota |
| `deepResearchFn` | `ai/research.ts` | Callable auth | Research synthesis with sources/follow-ups |
| `getOpportunityFeed` | `opportunities/feed.ts` | Authenticated | Bounded paginated opportunity feed |
| `getIntelligenceOutcomes` | `intelligence/outcomes.ts` | Authenticated | Anonymised interview outcome aggregates |
| `getCohortIntelligence` | `intelligence/cohort.ts` | Authenticated | Anonymised cohort benchmarks |
| `leetcodeStats` | `leetcode/stats.ts` | Authenticated | Validated LeetCode stats with cache |
| `refreshOpportunities` | `opportunities/refresh.ts` | Scheduled/admin | Deactivate expired opportunities, refresh feed |

For full existing architecture see `docs/MASTER_ARCHITECTURE.md`.
