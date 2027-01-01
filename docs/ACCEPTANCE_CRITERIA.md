# Sagitta — Acceptance Criteria & Self-Assessment

**Date:** 2027-01-01 · **Method:** each criterion is marked `MET`, `PARTIAL`, or `NOT MET` with the evidence used. Nothing is marked MET on documentation alone.

## A. Student experience

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| A1 | Student can register, log in, log out, and stay logged in across requests | **MET** | `platform/test/auth.test.mjs` (session lifecycle) |
| A2 | Student controls profile visibility (`private` / `institution` / `public_employer_optin`) | **MET** | `profiles.visibility` CHECK + evidence/profile routes tested |
| A3 | Evidence supports CRUD, immutable version history, verification and revocation | **MET** | `evidence_readiness.test.mjs` |
| A4 | Readiness score is deterministic, explainable, versioned, and lists missing information and actions | **MET** | `evidence_readiness.test.mjs`, `routes_extended.test.mjs` |
| A5 | Forecast states it is not a placement probability | **MET** | `FORECAST_DISCLOSURE` string asserted in `coverage.test.mjs` |
| A6 | Student can export their data and delete their account | **MET** | `http.test.mjs` export + delete + session revocation |
| A7 | Android app delivers the same student journey | **PARTIAL** | Code exists; **not built or tested on this host** |
| A8 | Student can sign up on the public web site and reach the student console | **PARTIAL** | Static HTML + JS tested against real server in-process; no browser run |

## B. Institution experience

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| B1 | Cross-institution access is denied on every tenant-scoped route | **MET** | `routes_extended.test.mjs` cross-tenant assertions |
| B2 | Analytics excludes demo/test users and reports distribution + skill gaps | **MET** | `routes_extended.test.mjs`, `domain.test.mjs` |
| B3 | Cohorts, roster import, interventions and milestones work within a tenant | **MET** | `routes_extended.test.mjs` |
| B4 | Placement reports available | **PARTIAL** | JSON route only; no PDF |
| B5 | SSO/SAML | **NOT MET** | Not implemented |
| B6 | Real pilot institution data | **NOT MET** | None exists |

## C. Employer experience

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| C1 | Candidate search only returns students who opted in and consented | **MET** | `employer shortlist enforces consent...` test |
| C2 | Shortlists are tenant-scoped, deduplicated per user, stage-tracked | **MET** | Same test; `UNIQUE(org_id, user_id)` in schema |
| C3 | Hiring outcomes recorded and tenant-scoped | **MET** | Same test |
| C4 | Verified role listings tied to paid plans | **PARTIAL** | Role routes + plan catalog; no moderation workflow |
| C5 | Live employer account | **NOT MET** | None exists |

## D. Shared intelligence graph

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| D1 | Normalisation, Jaccard dedupe, data-quality checks, provenance builder exist and are tested | **MET** | `coverage.test.mjs` |
| D2 | Consent-aware filter enforced | **MET** | `domain.test.mjs`, employer tests |
| D3 | One graph store queried by all three audiences | **NOT MET** | Helpers only; no graph API |
| D4 | Outcomes feed model retraining | **NOT MET** | Tables exist; no aggregation |

## E. Global architecture

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| E1 | One backend owns tenancy, billing, analytics, CRM | **PARTIAL** | `platform/` does; Android still on Firestore |
| E2 | No duplicate AI implementations | **NOT MET** | Functions and Worker both implement proxyAI/streamAI |
| E3 | Single identity across app and web | **NOT MET** | Firebase Auth vs platform sessions |
| E4 | Zero-external-dependency core runs and tests locally | **MET** | `cd platform && npm test` → 19/19 |

## F. Security and privacy

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| F1 | Passwords hashed with salt; session tokens stored hashed | **MET** | `auth.mjs` scrypt + SHA-256 token hash; `auth.test.mjs` |
| F2 | Webhook signature verification fails closed without secret | **MET** | `billing: every provider fails closed without a secret` |
| F3 | Webhook replay is idempotent | **MET** | `webhook_events UNIQUE(provider, event_id)` + test |
| F4 | Audit trail on mutating actions | **MET** | `audit_events` written across modules; not asserted on every route |
| F5 | Rate limiting protects the API | **PARTIAL** | In-memory per-process `Map`; resets on restart |
| F6 | CORS restricted to known origins in production | **NOT MET** | Defaults to `*`; configurable via `createApp({cors})` |
| F7 | No PII in analytics events | **MET** | `web/shared/analytics.js` PII key filter + test |
| F8 | Android Firestore rules lock down entitlements | **NOT TESTED HERE** | Rules inspected; emulator run documented, not re-run |

## G. AI / ML governance

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| G1 | Prompt-injection patterns detected and refused | **MET** | `coverage.test.mjs` |
| G2 | Forbidden claims (placement guarantees, certification issuance) blocked | **MET** | `FORBIDDEN_CLAIMS` + tests |
| G3 | Structured output validated against required schema | **MET** | `validateStructuredOutput` test |
| G4 | Citations validated against provided sources | **MET** | `verifyCitations`; AI chat test asserts citations returned |
| G5 | AI context scoped to the acting student only | **MET** | `ai chat injects only the acting student context` test |
| G6 | Model marked unvalidated on real data | **MET** | `validated_on_real_data: false`, disclosure string |
| G7 | Eval harness on real model outputs | **NOT MET** | None |
| G8 | Provider-side quota on the Worker path | **NOT MET** | Client-side only |

## H. Commercial website

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| H1 | Public pages exist with working internal links | **MET** | `static HTML audit` test |
| H2 | Pricing is configuration-driven | **PARTIAL** | `pricing.json` drives API and `web/public/page.js` fetches `/api/billing/plans`; the static fallback mirror holds **8 of 11** plans (missing institution `enterprise_campus`, employer `annual_talent_dashboard`, employer `assessment_contract`) |
| H3 | Consoles match platform routes | **MET** | `app.js API calls match platform server routes` test |
| H4 | Visual / responsive / accessibility verification | **NOT MET** | No browser run |

## I. Payments and analytics

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| I1 | Subscription, invoice, payment tables and entitlement lookup | **MET** | `domain.test.mjs` |
| I2 | MRR/ARR/activation/conversion/churn/adoption computed excluding demo/test | **MET** | `domain.test.mjs` |
| I3 | Real payment provider live | **NOT MET** | No keys; checkout URLs are placeholders |
| I4 | Tax/GST invoicing | **NOT MET** | Invoice generator has no tax lines |

## J. Operations, testing, acquisition readiness

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| J1 | Automated tests for every new module | **MET** | platform 19/19, web 24/24 |
| J2 | CI runs the new suites | **NOT MET** | `.github/workflows/ci.yml` has no platform/web job |
| J3 | Deployment exists | **NOT MET** | Local-only |
| J4 | Backups and monitoring | **NOT MET** | None |
| J5 | Licensing disclosed honestly | **MET** (disclosure) | MIT licence recorded in `MASTER_SYSTEM_AUDIT.md`; commercial exclusivity **NOT MET** |
| J6 | No fabricated metrics in docs | **MET** | All docs cite commands or mark unverified |

## Summary

| Section | MET | PARTIAL | NOT MET |
|---|---|---|---|
| A Student | 6 | 2 | 0 |
| B Institution | 3 | 1 | 2 |
| C Employer | 3 | 1 | 1 |
| D Graph | 2 | 0 | 2 |
| E Architecture | 1 | 1 | 2 |
| F Security | 5 | 1 | 1 (+1 not tested) |
| G AI/ML | 6 | 0 | 2 |
| H Web | 2 | 1 | 1 |
| I Payments/analytics | 2 | 0 | 2 |
| J Ops/acquisition | 3 | 0 | 3 |
| **Total** | **33** | **7** | **16** |

Row counts taken from the 57 criteria above: **33 MET**, **7 PARTIAL**, **16 NOT MET**, plus **1 NOT TESTED HERE** (F8, Firestore rules not executed on this host) = 57.

The storefront, domain logic, and governance rules are tested. Distribution (CI, deployment, real keys, SSO, browser verification, real ML data, licence resolution) is not done, and several of those are blocked by owner accounts, money, or third parties rather than by code.
