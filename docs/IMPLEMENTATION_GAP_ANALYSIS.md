# Sagitta — Implementation Gap Analysis

**Date:** 2027-01-01 · **Baseline:** `MASTER_SYSTEM_AUDIT.md` · **Rule:** gaps are stated as measured or explicitly unverified.

## Gap register

| # | Area | Gap vs master mission | Severity | Status |
|---|---|---|---|---|
| G1 | Student B2C | Android app exists; **not built or tested on this host** (no Gradle run). `platform/` student APIs exist but Android does not call them. | Critical | Partially closed — verified platform slice; Android unverified here |
| G2 | Student B2C | No live deployment of any student-facing surface in this run; `app/google-services.json` is only a placeholder (`YOUR_PROJECT_ID` / `YOUR_FIREBASE_API_KEY`, untracked). | Critical | Open |
| G3 | Institution B2B | Console + routes exist and pass tests; no SSO/SAML, no real pilot data, no PDF/CSV report export verified beyond route test, no bulk roster validation at scale. | High | Partially closed |
| G4 | Employer B2B | Consent-gated candidate search + shortlist + outcomes tested; no verified job-posting moderation queue, no live employer onboarding, no paid listing fulfilment. | High | Partially closed |
| G5 | Shared intelligence graph | Only helper functions (`graph.mjs`: normalise, Jaccard, dedupe, provenance, consent filter, export/delete). No graph store, no cross-tenant entity resolution service, no graph API. | High | Open |
| G6 | Global architecture | 3 backends (Firebase Functions TS, FastAPI scraper, CF Worker) + new `platform/` + static `web/`. Android uses Firestore; platform uses SQLite. No single identity or data path. | Critical | Open |
| G7 | Security & privacy | Platform rate limiter is in-memory `Map` (per-process); CORS defaults to `*`; no CSRF/Origin enforcement; Worker quotas client-side; cookies not used (Bearer in localStorage); audit log exists but no retention job; no pen test. | High | Partially closed |
| G8 | AI/ML governance | Prompt-injection regex, forbidden-claim filter, schema validator, tool RBAC, citations check exist. No eval harness on real model outputs, no provider-side quota on Worker, no human review workflow, `MODEL_FALLBACK_CHAIN` models unwired. | High | Partially closed |
| G9 | Commercial website | 14 static pages + design system, static HTML audit only. No browser rendering check, no accessibility audit. Pricing page fetches `/api/billing/plans` first; the static fallback mirror holds **8 of 11** plans (missing institution `enterprise_campus`, employer `annual_talent_dashboard`, employer `assessment_contract`). | Medium | Partially closed |
| G10 | Analytics | Platform `computeMetrics` (MRR/ARR/activation/conversion/churn/adoption/employer funnel) tested, excludes demo/test. Web analytics consent-gated and PII-stripping. No event taxonomy doc, no warehouse/export, no dashboard UI verified in browser. | Medium | Partially closed |
| G11 | Payments | Plan catalog + checkout stub + HMAC-verified webhook + idempotency + invoice generator tested. **No real Razorpay/Stripe key, no live checkout URL, no tax/GST handling, no dunning.** | Critical | Open — blocked by external credentials |
| G12 | Sales ops | CRM leads/followups/feedback/stage pipeline tested. No email sending, no call logging, no contract generation. | Medium | Partially closed |
| G13 | Funding / investor materials | `docs/INVESTOR-BRIEF.md` exists; metrics in it predate this build and are not all reproducible. Financial model not updated for platform pricing. | Medium | Open |
| G14 | Acquisition readiness | **MIT licence** permits unrestricted reuse/resale; no IP assignment doc, no clean-room provenance log, no asset ownership inventory, no data-room index. | Critical | Open |
| G15 | Testing | Verified today: backend 28/28, platform 19/19, web 24/24, feed-pipeline 24/24, scraper 9/9. Not run: Android JVM/instrumentation, Firebase emulator suites, macrobenchmark, ML retrain, browser E2E. | High | Partially closed |
| G16 | CI/CD | `.github/workflows/ci.yml` covers Android/backend/scraper/ML but **not `platform/` or `web/`**; no deploy pipeline for them; 39 Dependabot PRs open. | High | Open |
| G17 | Documentation | Multiple overlapping analysis docs (`NEXUS_COMPREHENSIVE_ANALYSIS.md`, `NEXUS20_IMPLEMENTATION_STATUS.md`, `NEXUS_STRATEGIC_ANALYSIS_2026-11-08.md`, `nexus-intelligence-report.md`). This run adds a single canonical set. | Medium | Partially closed |
| G18 | Branding | `com.nexus`, `nexus-backend`, `nexusScore`, `NEXUS_API_KEY`, Firebase project `nexus-app-6acc7` coexist with product name Sagitta. | Low | Accepted — documented mapping |
| G19 | Real ML labels | No opt-in real placement outcomes; model metrics are synthetic-only (`provenance: synthetic_v1`). | High | Open — blocked by users |
| G20 | Support/ops | No on-call, no error tracking wired, no runbook for `platform/` beyond `npm start`, no backups for SQLite file. | High | Open |

## Severity roll-up

| Severity | Count | Notes |
|---|---|---|
| Critical | 5 | G1, G2, G6, G11, G14 |
| High | 9 | G3, G4, G5, G7, G8, G15, G16, G19, G20 |
| Medium | 5 | G9, G10, G12, G13, G17 |
| Low | 1 | G18 |

## What is genuinely closed

- Student domain model in `platform/` (profile, consent, evidence, readiness, applications) with tests.
- Institution tenant analytics, cohorts, interventions, milestones, tenant isolation tests.
- Employer consent-gated shortlist/outcomes with tenant scoping tests.
- Platform billing fail-closed webhook + idempotency + entitlement lookup tests.
- Admin CRM pipeline + public enquiries → leads tests.
- Data export and deletion propagation tests.
- Web shared helpers (API client, escaping, pricing render, CSV parsing, consent analytics) tests.
