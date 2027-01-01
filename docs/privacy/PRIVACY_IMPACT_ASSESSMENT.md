# Sagitta — Privacy Impact Assessment (PIA)

**Status:** Draft technical assessment, 2027-01-01. **Requires qualified legal/security review.**
This is an engineering-level assessment, **not a legal opinion and not a compliance certification**. DPDP Act 2023 (India) and GDPR (if applicable) compliance have not been established.

## Processing Overview

| Processing activity | Purpose | Data subjects | Personal data | Lawful basis (proposed/unverified) |
|---|---|---|---|---|
| Student accounts | Auth, readiness coaching | Students | Name, email, password hash/salt, role, org | Contract; consent for optional uses — **legal basis unverified** |
| Profile & skills | Readiness and matching | Students | Profile fields, skills | Contract |
| Evidence workspace | Record and verify achievements | Students | Evidence metadata, source URLs, visibility, verification state, version history | Contract; explicit opt-in for employer visibility |
| Readiness scoring | Explainable rubric score | Students | Evidence-derived dimensions, score history | Contract / legitimate interest — **unverified** |
| Scenario simulator | What-if exploration | Students | Derived inputs | Contract; explicitly non-predictive |
| AI coach (Firebase/Worker) | Chat assistance | Students | Chat messages, optional self-scope readiness/evidence context | **Consent / necessity unclear — legal review required** |
| Platform offline coach | AI fallback | Students | Message text, self-scope context | Same as above |
| Institution analytics | Cohort readiness, interventions | Students (institution-affiliated) | Aggregated scores, cohorts, interventions, student list (permission-gated) | Institution contract; notice to students required — **unverified** |
| Employer talent search | Consent-aware candidate discovery | Students who opt in | Full name/email/title for consenting users with public visibility; shortlists; outcomes | Explicit consent required by code; **verify notice & withdrawal UX** |
| Billing | Subscriptions, invoices | Students, institutions, employers | Contact, plan, payment events (no card data in repo) | Contract / legal obligation |
| CRM leads | Enquiries | Enquirers | Name, email, organisation | Consent at enquiry — **notice text unverified** |
| First-party analytics | Product metrics | Website visitors | Allowlisted event names, non-PII properties | Consent-gated client (`sagitta_analytics_consent`) |
| Opportunity feed | Public opportunities | None (public data) | Public postings | N/A |
| ML training | Pipeline validation only | None currently (synthetic data) | Synthetic rows only | N/A today; **must be reconsidered before real data** |

## Data Inventory

| Data | Where stored | Retention in code | Notes |
|---|---|---|---|
| Credentials | SQLite `users.password_hash`, `password_salt` (scrypt) | Until deletion; soft-deleted rows remain | No hard delete job |
| Sessions | SQLite `sessions` (`token_hash` SHA-256) | 7-day TTL; rows retained after expiry/revocation | No cleanup job |
| Profiles | SQLite `profiles` | Soft delete on account deletion | — |
| Consents | SQLite `consents` (`purpose`, `granted`, `policy_version`) | Not deleted on account deletion | Purge gap |
| Evidence | SQLite `evidence`, `evidence_versions` | Soft delete; versions remain | Version history persists |
| Readiness | SQLite `readiness_evaluations` | Not deleted on account deletion (export includes it) | Purge gap |
| AI conversations | SQLite `ai_conversations`, `ai_messages` | Not deleted on account deletion | Purge gap; platform chat uses offline coach (no external LLM call) |
| Applications | SQLite `applications` | Soft delete | — |
| Shortlists/outcomes | SQLite `employer_shortlists`, `hiring_outcomes` | Not scrubbed on student deletion | **Deletion propagation gap** |
| Billing | SQLite `subscriptions`, `payments`, `invoices`, `webhook_events` | Retained | Tax retention may require keeping; unquantified |
| CRM | SQLite `crm_leads`, `crm_followups`, `crm_feedback` | Soft delete column exists on leads | Public enquiries store contact PII |
| Audit events | SQLite `audit_events` | Retained indefinitely | Contains actor IDs and metadata |
| Analytics events | SQLite `analytics_events` | Retained indefinitely | PII keys stripped at ingest |
| Firebase auth/profile docs | Firestore `users/{uid}` etc. | Managed; not verifiable here | Rules owner-scoped; public opt-in profile docs |
| Android local data | Room + DataStore (token AES-256-GCM) | Device-local; `allowBackup="false"` | Lost on uninstall |
| Synthetic ML dataset | Repo (`ml/placement_readiness/datasets/`) | N/A | No real student records |

## Data Subject Rights (implemented vs missing)

| Right | Implementation | Gap |
|---|---|---|
| Access / portability | `GET /api/data/export` returns user, profile, consent, evidence, applications, readiness | Excludes AI messages, shortlists, outcomes, billing |
| Erasure | `DELETE /api/account` sets deleted status, soft-deletes evidence/applications/profiles, revokes sessions | Soft delete only; `retention_until` +30 days with **no purge job**; does not scrub AI messages, consents, readiness rows, shortlists/outcomes, analytics; no Firebase side propagation |
| Consent management | `POST /api/students/me/consents` stores purpose/granted/version | No revocation audit trail beyond rows; no UI verification performed |
| Rectification | Profile/evidence PATCH/PUT routes | N/A |
| Withdraw/object | Not explicitly separated from consent rows | **Gap** |
| Notice | Public `privacy.html` is minimal (4 sentences); repo `privacy-policy.html` exists | **Requires legal drafting and review** |
| Breach notification | None automated; no email sending | Legal obligations undefined here |

## Consent & Visibility Rules (verified in code)

| Rule | Implementation |
|---|---|
| Evidence private by default | Created with visibility field (defaults checked in tests); employer visibility requires both `public_employer_optin` and an `employer_candidate_search` consent record (`consentAwareFilter`, `hasEmployerSearchConsent`) |
| Employer candidate endpoint | Returns only consenting, opted-in candidates in tests |
| Analytics consent | Web client checks `sagitta_analytics_consent === 'granted'` before sending events |
| AI context scope | Platform coach builds context for the acting student only (`scope: 'self_only'`); tests assert no cross-student context |
| Demo/test data excluded | Analytics metrics exclude `is_demo`/`is_test` users and orgs |

## Cross-Border & Third-Party Processing

| Flow | Data sent | Destination | Notes |
|---|---|---|---|
| Android AI coach | Prompts + conversation messages | OpenRouter (via Firebase Functions or Cloudflare Worker) | **External sub-processor**; free-tier model in Worker (`nvidia/nemotron-3-ultra-550b-a55b:free`), `openai/gpt-4o-mini` in Firebase |
| LeetCode stats | Public username | LeetCode public GraphQL/API | Username is public data; cache in Firestore/Worker Cache |
| Firebase Auth/Google/GitHub OAuth | Identity tokens | Google, GitHub | Standard OAuth flows |
| Opportunity feed scraping | Public pages/APIs | Greenhouse, Lever, Devpost, Devfolio, programme sites | Public data |
| Payments | Not live | Razorpay / Stripe planned | No live keys in repo; checkout URLs are placeholders |

Full vendor table: see `SUBPROCESSOR_INVENTORY.md`.

## Risk Register

| Risk | Likelihood | Impact | Mitigation | Residual |
|---|---|---|---|---|
| Over-collection / broad employer visibility | Medium | High | Consent + visibility double gate | Consent UX and notice not legally verified |
| Deletion incomplete (soft delete, no purge, related tables) | High | High | `retention_until`, session revocation, export | **Purge job missing; multiple tables not scrubbed; by design or bug to decide** |
| Prompts containing student info sent to third-party LLM | Medium | Medium | Self-scope only; no institution/other-student data; platform chat uses offline coach not external LLM | Android AI sends user-entered messages; notice needed |
| Minors' data | Unknown | High | Age verification absent | **Requires legal review** (DPDP children's provisions) |
| Analytics tracking | Low | Low | Consent-gated, non-PII allowlist | None major |
| Cross-border transfer | Medium | Medium | Sub-processor list; SCC/DPA status unknown | **Requires legal review** |
| Re-identification in institution aggregates | Low-Medium | Medium | Small-cohort suppression not implemented | Add threshold suppression if required |
| Synthetic ML misrepresented as real | Medium | Medium | Mandatory disclosure strings; `validated_on_real_data: false` | Marketing must not contradict |
| Demo accounts using weak shared password | Low-Medium | Low | Only seeded when `ALLOW_DEMO_SEED=true` or non-production; `is_demo` flagged; refused in production by default | Never seed demo into production |

## Recommendations Before Launch (prioritized)

1. Legal review of DPDP Act 2023 / GDPR applicability; publish full privacy notice and terms.
2. Implement hard-delete or anonymization job honoring `retention_until` and covering all user-linked tables; propagate to Firebase if bridged.
3. Expand export to include all user-linked tables.
4. Add age/guardian handling if minors are in scope.
5. Confirm data processing agreements with OpenRouter, Firebase, GitHub, Razorpay/Stripe, and other sub-processors; document data residency.
6. Add small-cohort aggregation thresholds for institution analytics.
7. Clarify AI prompt data handling and user notice; consider minimization/redaction.
8. Record legal basis and consent text versions (`policy_version` exists in schema — use it).

## Status

- **Compliance claim: none.** This PIA is technical and incomplete without qualified legal/security review.
- Items based on static code inspection; no browser UX audit was performed.
