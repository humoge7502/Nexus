# Technical Due Diligence

**Status:** Working technical summary. All claims cite repository paths; reproduction status is marked explicitly. Nothing here is claimed as verified unless it was run and its output observed.

## 1. System overview

```
Nexus/ (product name: Sagitta)
├── Android app (Kotlin 2.1.21, Compose BOM 2025.06.00, Hilt, Room DB v11)
│   ├── :app, :core:* (11 modules: common, database, datastore, network, domain, designsystem, ui, data, analytics, notifications, sync)
│   ├── :feature:* (24 modules: home, explore, ai, growth, paywall, forecast, interviewlog, tribe, …)
│   ├── :macrobenchmark, :audit-core … :audit-cli (6 audit modules)
│   └── backend/functions (Firebase Cloud Functions, Node 20, TS)
├── platform/ (Node 22+, ESM, zero dependencies, node:sqlite)
│   └── src/{auth,db,evidence,readiness,forecast,ai-governance,billing,analytics,crm,graph,server}.mjs
│   └── db/schema.sql (45 CREATE TABLE statements incl. soft-delete/retention_until, audit_events, webhook_events)
├── web/ (static HTML/CSS/JS, zero dependencies; public site + student/institution/employer/admin consoles)
├── ml/placement_readiness/ (Python; generate_dataset.py, train.py, artifacts/model.json, synthetic CSV)
├── sagitta-ai/ (Cloudflare Worker AI proxy, trustless quota)
└── docs/, scripts/, config/, ui-kit/, research/, store/, fastlane/
```

## 2. Architecture highlights

| Area | What exists | Notes / risk |
|---|---|---|
| Auth & RBAC | 13 roles + permission matrix in `platform/src/auth.mjs`; scrypt password hashing; opaque session tokens stored hashed (sha256); 7-day TTL; session revoke | `registerUser` public route restricts self-registration roles to student/recruiter/company_admin; privileged roles need admin |
| Tenant isolation | `assertSameTenant()` enforced across institution, evidence verify, employer shortlist | Platform owner/admin/auditor bypass by design; tests cover cross-tenant denials |
| Evidence workflow | Self-reported → platform/institution/employer verified (confidence 0.2 → 0.6 → 0.9 → 0.95); versioned edits; revoke; immutable audit events | Strong feature for institutions; verification role allowlist |
| Readiness | Explainable deterministic scoring (`readiness.mjs`) + scenario simulator (`forecast.mjs`) | `forecast.mjs` explicitly returns `model_validated: false` and `FORECAST_DISCLOSURE` |
| Billing | Provider abstraction (`razorpay`, `stripe`, `manual_invoice`, `demo`); HMAC-SHA256 webhooks; fail-closed without secret; idempotent `webhook_events`; invoices; entitlements | Placeholder checkout URLs, no live keys, no refunds/proration/tax |
| CRM | Institution/employer leads, stages, followups, 1–5 feedback; public enquiry intake | `is_demo` not filtered in `pipelineSummary` |
| Analytics | Exact metric definitions in `analytics.mjs`; demo/test exclusion | Churn is a simple ratio not time-windowed; one-time revenue amortised /12 |
| ML pipeline | Deterministic 14-feature logistic model; synthetic cohort 24,000 rows, seed 20261024, sha256 manifest; Kotlin constants + golden vector tests | Synthetic ROC-AUC 0.8614 is **not** real-world accuracy; no real labelled outcomes |
| AI | Multiple AI entry points: Firebase Functions proxy, sagitta-ai Worker, offline `ai-governance.mjs` coach; prompt-injection handling; rate limiter | Two duplicating backends (L16); worker quota client-side only (L15); offline coach pattern-based |
| Opportunity graph | Normalisation, duplicate hash, Jaccard similarity, provenance records | Scrapers are source-specific and not live-tested in this session (L5) |
| Data portability | `/api/data/export` and `/api/account` delete flow (soft delete with 30-day retention timestamps, sessions revoked) | Good privacy posture; backup/erasure automation absent |

## 3. Verification status (honest)

| Component | Result | Reproduced this session? |
|---|---|---|
| `platform` tests | **19/19 pass** | ✅ yes — `cd platform; node --test test/` → pass 19 fail 0 |
| `web` tests | **24/24 pass** | ✅ yes — `node --test web/tests/` → pass 24 fail 0 |
| Android JVM tests | 436 tests / 65 suites (documented) | ❌ not run this session (no Gradle build run — see L1) |
| Android instrumentation, macrobenchmark | 12/12, 4/4, 28/28, 2/2, benchmarks (documented) | ❌ not run; documented from prior run |
| Firebase emulator/rules | 10/10, 13/13 (documented) | ❌ not run |
| Backend functions tests | 28/28 (documented) | ❌ not run |
| ML dataset/metrics | Stored artifacts: 24,000 rows, ROC-AUC 0.8614 (synthetic) | ❌ not retrained (no sklearn) |
| Release build / signing | Documented signed release APK | ❌ not reproduced; no keystore (L8/L9) |

**Rule for buyers:** treat un-reproduced entries as repo-tracker claims until re-run.

## 4. Known technical limitations (disclose fully)

| ID | Limitation | Impact |
|---|---|---|
| T1 | `platform/` and `web/` untracked in git (0 files tracked) | Not in history; must commit before delivery |
| T2 | Android build not run in this pass; no `google-services.json`, keystore, or Firebase project in clone | Cannot reproduce build/signing/emulator from clean checkout without secrets |
| T3 | SQLite single-file with no backup/replication/retention job | Data-loss risk |
| T4 | In-memory rate limiter (per-process, resets on restart) | Weak behind proxy/multi-instance |
| T5 | CORS default `*`; no CSRF/origin check; web stores Bearer token in localStorage | XSS → session exposure; tighten origin allowlist |
| T6 | No SSO/SAML, no email sending, no PDF reports, no tax/GST lines | Enterprise feature entitlements not deliverable |
| T7 | No Firebase auth ↔ platform identity bridge | Android and web share no user data |
| T8 | Two AI backends (Firebase Functions + Cloudflare Worker) | Drift risk |
| T9 | Worker AI quota client-side only | Potential cost abuse bounded by free tier |
| T10 | Naming split: code uses `Nexus`, product `Sagitta` | Migration risk for wire identifiers |
| T11 | Static web pricing fallback incomplete (2 of 3 institution, 2 of 4 employer) | Public page under-shows catalog |
| T12 | 39 open Dependabot PRs (repo tracker snapshot) | Patch lag on Android/backend |
| T13 | No CI for Android in latest pass; `platform`/`web` CI workflow exists (`platform-web-ci.yml`) | Coverage inconsistency |
| T14 | No load/soak/security testing performed | Unknown throughput limits |
| T15 | `platform` expects Node ≥22 (`node:sqlite`); docs web app static | Runtime dependency on modern Node |

## 5. Code quality observations

- Small, readable module files (`platform/src/*.mjs` ~100–400 lines each) with explicit validation and errors carrying `code`/`status`.
- Tests are meaningful: billing fail-closed, analytics demo/test exclusion, tenant isolation, consent enforcement, webhook idempotency, HTML/link audit, API contract.
- Android has broad test coverage per README (436 JVM including golden vectors) but cannot be re-verified here.
- Documentation is unusually thorough for stage; `docs/KNOWN_LIMITATIONS.md` is candid.

## 6. Technical diligence questions to pre-answer

1. Can a fresh clone run `cd platform && npm test` and `node --test web/tests/`? Expected yes (zero deps, Node 22+).
2. Where do secrets live in production (Razorpay/Stripe, `OPENROUTER_API_KEY`, Firebase service account)? Must be documented in a secrets policy.
3. What is the backup/restore procedure for the SQLite DB?
4. How will Firebase Auth and platform sessions unify before enterprise scale?
5. What happens to data if the founder stops maintenance (escrow, export, documented ops)?

## 7. Bottom line

Technically credible small-scale prototype with sound data-model design, privacy-conscious defaults, and unusually strong test discipline in `platform/` and `web/`. Production readiness is constrained by uncommitted code, single-file DB, missing backups, placeholder billing, no identity bridge, and non-reproduced Android test claims.
