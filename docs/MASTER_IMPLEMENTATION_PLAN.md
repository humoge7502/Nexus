# Sagitta — Master Implementation Plan

**Date:** 2027-01-01 · **Status vocabulary (use exactly these):** `NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` · `TESTED` · `VERIFIED` · `BLOCKED BY EXTERNAL DEPENDENCY`

## Phase 0 — Evidence baseline (this session)

| ID | Task | Status | Evidence |
|---|---|---|---|
| P0-1 | Re-run backend Functions tests + typecheck | **VERIFIED** | `cd backend/functions && npm test` → 28/28; `npx tsc --noEmit` → exit 0 |
| P0-2 | Re-run scraper pytest | **VERIFIED** | 9/9 pass |
| P0-3 | Re-run feed-pipeline tests | **VERIFIED** | 24/24 pass |
| P0-4 | Run new `platform/` suite | **VERIFIED** | `cd platform && npm test` → 19/19 |
| P0-5 | Run new `web/` suite | **VERIFIED** | `node --test web/tests/` → 24/24 |
| P0-6 | Re-run Android Gradle JVM tests | **BLOCKED BY EXTERNAL DEPENDENCY** | No verified Gradle run on this host; not attempted |
| P0-7 | Re-run instrumentation + macrobenchmark | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs API 35 AVD/device |
| P0-8 | Re-run Firebase emulator suites | **BLOCKED BY EXTERNAL DEPENDENCY** | Not run this session |
| P0-9 | Retrain ML model | **BLOCKED BY EXTERNAL DEPENDENCY** | `sklearn` not installed locally |
| P0-10 | Write canonical audit/PRD/architecture/plan docs | **IMPLEMENTED** | This file set |

## Phase 1 — Shared platform backend (`platform/`)

| ID | Task | Status | Evidence |
|---|---|---|---|
| P1-1 | SQLite schema (45 tables, enums, indexes, soft delete) | **TESTED** | `db/schema.sql`; opened by `openDb` in every test |
| P1-2 | Auth: scrypt hashing, hashed session tokens, 13 roles, RBAC | **TESTED** | `auth.test.mjs` |
| P1-3 | Tenant isolation guard | **TESTED** | cross-tenant tests in `routes_extended.test.mjs`, `domain.test.mjs` |
| P1-4 | Evidence lifecycle + versions + verify/revoke | **TESTED** | `evidence_readiness.test.mjs` |
| P1-5 | Explainable readiness scoring + history | **TESTED** | `evidence_readiness.test.mjs` |
| P1-6 | Forecast simulator + mandatory disclosure | **TESTED** | `coverage.test.mjs` |
| P1-7 | AI governance helpers + offline coach + rate limiter | **TESTED** | `coverage.test.mjs` |
| P1-8 | Billing catalog, fail-closed webhook, idempotency, invoices | **TESTED** | `domain.test.mjs` |
| P1-9 | Analytics metrics excluding demo/test | **TESTED** | `domain.test.mjs` |
| P1-10 | CRM leads/followups/feedback/pipeline | **TESTED** | `domain.test.mjs`, `http.test.mjs` |
| P1-11 | Graph helpers: normalise, Jaccard, dedupe, provenance, consent filter | **TESTED** | `coverage.test.mjs` |
| P1-12 | Data export + account deletion propagation | **TESTED** | `http.test.mjs` |
| P1-13 | HTTP server with 68 routes, error envelope, CORS | **TESTED** | `http.test.mjs`, `routes_extended.test.mjs` |
| P1-14 | Seed script refusing production, demo-labelled | **TESTED** | `domain.test.mjs` |
| P1-15 | Migrate storage from SQLite to managed Postgres | **NOT STARTED** | Requires query port in `db.mjs` |
| P1-16 | Replace in-memory rate limiter with shared store | **NOT STARTED** | Needs Redis or equivalent |
| P1-17 | Email sending for verify/reset | **NOT STARTED** | Routes currently return `queued` only |
| P1-18 | Real payment provider integration (Razorpay/Stripe) | **BLOCKED BY EXTERNAL DEPENDENCY** | No keys; checkout URLs point to `example` |
| P1-19 | Graph query API over the shared graph | **NOT STARTED** | Helpers only |

## Phase 2 — Web layer (`web/`)

| ID | Task | Status | Evidence |
|---|---|---|---|
| P2-1 | Shared design system CSS + tokens | **TESTED** | `web/tests/web.test.mjs` |
| P2-2 | API client, analytics client, render helpers, console shell | **TESTED** | `web.test.mjs` |
| P2-3 | 14 public pages with internal links | **TESTED** (static) | `static HTML audit` test |
| P2-4 | Four consoles wired to platform routes | **TESTED** (route parity + in-process E2E) | `api-smoke.test.mjs`, `regressions.test.mjs` |
| P2-5 | Browser DOM / visual / accessibility verification | **NOT STARTED** | No browser run performed |
| P2-6 | Static pricing fallback mirror covers all 11 plans | **NOT STARTED** | `web/public/page.js` already fetches `/api/billing/plans`; the fallback mirror has 8 of 11 plans |
| P2-7 | Static hosting + domain + TLS | **BLOCKED BY EXTERNAL DEPENDENCY** | No hosting account used |

## Phase 3 — Integration and parity

| ID | Task | Status | Evidence |
|---|---|---|---|
| P3-1 | Firebase ID token → platform session bridge | **NOT STARTED** | Blocks Android ↔ platform data sharing |
| P3-2 | Android reads/ writes `platform/` | **NOT STARTED** | Depends on P3-1 |
| P3-3 | Move Worker AI quotas server-side | **NOT STARTED** | Documented risk in `sagitta-ai/src/index.ts` |
| P3-4 | Scheduled feed-pipeline → `opportunities` table import | **NOT STARTED** | — |
| P3-5 | Institution SSO/SAML | **NOT STARTED** | Feature string only |
| P3-6 | Placement report PDF export | **NOT STARTED** | JSON route exists |
| P3-7 | Consolidate duplicate AI backends | **NOT STARTED** | Functions + Worker both live |

## Phase 4 — Quality, CI/CD, security

| ID | Task | Status | Evidence |
|---|---|---|---|
| P4-1 | CI job for `platform/` | **IN PROGRESS** | An untracked `.github/workflows/platform-web-ci.yml` appeared from a peer lane; never executed |
| P4-2 | CI job for `web/` | **IN PROGRESS** | Same untracked `platform-web-ci.yml`; never executed |
| P4-3 | Deploy pipeline for `platform/` | **NOT STARTED** | — |
| P4-4 | Android Gradle verification on a CI runner or dev host | **BLOCKED BY EXTERNAL DEPENDENCY** | Not run here |
| P4-5 | Real ML training data collection (≥1,500 labelled outcomes) | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs real users + consent |
| P4-6 | Pen test / OWASP ASVS review of `platform/` | **NOT STARTED** | — |
| P4-7 | Backups + retention job for `audit_events` | **NOT STARTED** | — |

## Phase 5 — Commercial and acquisition readiness

| ID | Task | Status | Evidence |
|---|---|---|---|
| P5-1 | Pricing config (`platform/config/pricing.json`, 11 plans) | **TESTED** | Loaded and used by billing tests |
| P5-2 | Validate willingness-to-pay with real pilots | **BLOCKED BY EXTERNAL DEPENDENCY** | No customers |
| P5-3 | Update `docs/INVESTOR-BRIEF.md` with measured numbers | **NOT STARTED** | — |
| P5-4 | Resolve MIT licence for acquisition/exclusivity narrative | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs owner + all copyright holders |
| P5-5 | Data-room index (code, docs, metrics, licences) | **IN PROGRESS** | This doc set is the first index |
| P5-6 | Legal review of privacy policy, terms, consent copy | **BLOCKED BY EXTERNAL DEPENDENCY** | Needs counsel |
| P5-7 | Play Console registration + Firebase Blaze billing | **BLOCKED BY EXTERNAL DEPENDENCY** | Owner account + payment |

## Dependency order

```
P0-1..P0-5 (done) ─┬─ P1-15 ─ P1-18 ─ P5-2
                   ├─ P3-1 ─ P3-2
                   ├─ P4-1, P4-2 ─ P4-3
                   └─ P5-3, P5-4 ─ P5-5
P4-4 blocks Android claims in P0-6/P0-7/P0-8.
P3-3 and P3-7 bias every AI-cost estimate until closed.
```
