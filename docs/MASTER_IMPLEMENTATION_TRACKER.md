# Sagitta — Master Implementation Tracker

**Date:** 2027-01-01 · **Statuses:** `NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` · `TESTED` · `VERIFIED` · `BLOCKED BY EXTERNAL DEPENDENCY`

## Existing platform (as found, not re-verified in this session)

| ID | Work item | Status | Evidence |
|---|---|---|---|
| B-01 | Firebase Functions TS (proxyAI, streamAI, deepResearchFn, leetcodeStats, feed, outcomes, cohort, refresh, health) | **VERIFIED** | 28/28 `npm test`, `tsc --noEmit` exit 0 |
| B-02 | Firestore + Storage rules | **IMPLEMENTED** | Repo tracker records emulator 13/13; not re-run |
| B-03 | FastAPI scraper, API-key fail-closed | **VERIFIED** | 9/9 pytest |
| B-04 | Opportunity feed pipeline + tests | **VERIFIED** | 24/24 `node --test` |
| B-05 | Cloudflare AI Worker | **IMPLEMENTED** | Client-side quota only — risk recorded |
| B-06 | Synthetic ML cohort + exported Kotlin model | **IMPLEMENTED** | Artifacts present; not retrained here |
| B-07 | Android app (24 feature, 11 core modules) | **BLOCKED BY EXTERNAL DEPENDENCY** | Gradle not run on this host |
| B-08 | Audit toolkit (6 JVM modules) | **BLOCKED BY EXTERNAL DEPENDENCY** | Not run here |

## New platform backend (`platform/`)

| ID | Work item | Status | Evidence |
|---|---|---|---|
| PL-01 | SQLite schema, 45 tables, CHECK constraints, indexes | **TESTED** | `test/` opens schema in every test |
| PL-02 | Auth (scrypt, hashed sessions, 13 roles, RBAC, tenant guard) | **TESTED** | `auth.test.mjs`, `domain.test.mjs` |
| PL-03 | Profile and consent routes | **TESTED** | `http.test.mjs` |
| PL-04 | Evidence CRUD, versions, verify/revoke | **TESTED** | `evidence_readiness.test.mjs` |
| PL-05 | Explainable readiness evaluation + history | **TESTED** | `evidence_readiness.test.mjs`, `routes_extended.test.mjs` |
| PL-06 | Forecast simulator + disclosure | **TESTED** | `coverage.test.mjs` |
| PL-07 | AI governance + offline coach + rate limiter | **TESTED** | `coverage.test.mjs` |
| PL-08 | Billing plans, checkout stub, webhook verify/idempotency, invoices | **TESTED** | `domain.test.mjs` |
| PL-09 | Analytics metrics (MRR/ARR/activation/conversion/churn/adoption/funnel) excluding demo/test | **TESTED** | `domain.test.mjs` |
| PL-10 | CRM leads, followups, feedback, pipeline | **TESTED** | `domain.test.mjs`, `http.test.mjs` |
| PL-11 | Graph helpers (normalise, dedupe, provenance, consent filter) | **TESTED** | `coverage.test.mjs` |
| PL-12 | Data export and account deletion | **TESTED** | `http.test.mjs` |
| PL-13 | HTTP server, 68 routes, error envelope, CORS | **TESTED** | `http.test.mjs`, `routes_extended.test.mjs` |
| PL-14 | Demo seed with production refusal | **TESTED** | `domain.test.mjs` |
| PL-15 | Real payment provider integration | **BLOCKED BY EXTERNAL DEPENDENCY** | No keys |
| PL-16 | Email delivery for verify/reset | **NOT STARTED** | Routes return `queued` only |
| PL-17 | Shared-store rate limiter | **NOT STARTED** | In-memory `Map` |
| PL-18 | Postgres migration | **NOT STARTED** | — |
| PL-19 | Graph query API | **NOT STARTED** | — |

## New web layer (`web/`)

| ID | Work item | Status | Evidence |
|---|---|---|---|
| W-01 | Shared design system CSS | **TESTED** | `web.test.mjs` |
| W-02 | API client, analytics client, render helpers, console shell | **TESTED** | `web.test.mjs` |
| W-03 | 14 public pages, internal links | **TESTED** | `static HTML audit` test |
| W-04 | Student, institution, employer, admin consoles | **TESTED** | `api-smoke.test.mjs`, `regressions.test.mjs` |
| W-05 | Browser DOM, visual, accessibility check | **NOT STARTED** | No browser run |
| W-06 | Static pricing mirror covers all 11 plans (fallback only) | **NOT STARTED** | `web/public/page.js` fetches `/api/billing/plans`; fallback mirror has 8 of 11 plans |
| W-07 | Hosting, domain, TLS | **BLOCKED BY EXTERNAL DEPENDENCY** | No hosting account |

## Integration, CI, commercial

| ID | Work item | Status | Evidence |
|---|---|---|---|
| X-01 | Firebase token → platform session bridge | **NOT STARTED** | — |
| X-02 | Android ↔ platform data path | **NOT STARTED** | Depends on X-01 |
| X-03 | Worker quotas server-side / single AI gateway | **NOT STARTED** | Risk documented |
| X-04 | Feed pipeline → `opportunities` import | **NOT STARTED** | — |
| X-05 | Institution SSO/SAML | **NOT STARTED** | — |
| X-06 | PDF placement reports | **NOT STARTED** | — |
| CI-01 | CI job for `platform/` | **TESTED** | `.github/workflows/ci.yml` job `platform` + `.github/workflows/platform-web-ci.yml` job `platform-tests`, both guarded by `if: hashFiles('platform/package.json') != ''`; `platform/package.json` test script is `node --test "test/*.test.mjs"`. Green on GitHub Actions: run `53197755053` job `Platform API & Domain Tests` succeeded on Node 22.24.0 (21/21 also verified locally) |
| CI-02 | CI job for `web/` | **TESTED** | `.github/workflows/ci.yml` job `web` + `.github/workflows/platform-web-ci.yml` job `web-tests`, both running `node --test "web/tests/*.test.mjs"` behind `if: hashFiles('web/package.json') != ''`. Green on GitHub Actions: run `53197755053` job `Web Apps & Static Audit Tests` succeeded on Node 22.24.0 (24/24 also verified locally) |
| CI-03 | Deploy pipeline for platform | **NOT STARTED** | — |
| CI-04 | Android Gradle suite on a capable runner | **BLOCKED BY EXTERNAL DEPENDENCY** | Not run here |
| CM-01 | Pricing catalog (11 plans, configurable) | **TESTED** | `billing.mjs` + tests |
| CM-02 | Real customer pilots | **BLOCKED BY EXTERNAL DEPENDENCY** | No customers |
| CM-03 | Investor brief refreshed with measured numbers | **NOT STARTED** | — |
| CM-04 | MIT licence resolved for exclusivity | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs copyright holders |
| CM-05 | Legal review of privacy/terms/consent | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs counsel |
| CM-06 | Play Console + Firebase Blaze | **BLOCKED BY EXTERNAL DEPENDENCY** | Owner account + payment |
| CM-07 | Real ML training cohort (≥1,500 labelled outcomes) | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs users + consent |
| DOC-01 | Canonical audit, PRD, architecture, plan, acceptance, tracker, log, limitations, evidence docs | **IMPLEMENTED** | This file set |

## Counts

| Status | Items |
|---|---|
| VERIFIED | 3 |
| BLOCKED BY EXTERNAL DEPENDENCY | 10 |
| TESTED | 21 |
| IMPLEMENTED | 4 |
| NOT STARTED | 14 |
| IN PROGRESS | 0 |
| **Total rows** | **52** |

Counts are a direct tally of the 52 `ID` rows above (`Select-String -Pattern '^\| [A-Z]+-\d+ \|'`). `VERIFIED` is reserved for pre-existing suites whose exact command output was recorded; `CI-01`/`CI-02` sit at `TESTED` because GitHub Actions run `53197755053` is green but there is still no deployment or browser evidence.
