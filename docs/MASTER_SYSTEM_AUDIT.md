# Sagitta — Master System Audit

**Audited:** 2027-01-01 (IST) · **Repo:** `c:\Users\shubh\Nexus` (clone of `humoge7502/Nexus`)
**Branch inspected:** `ops/phase0-baseline-2027-01-01` @ `b06fd0f` (uncommitted `platform/` and `web/` present); `master` @ `2976cf0` (209 commits).
**Evidence rule:** every status below is either measured on this host today (see `VERIFICATION_EVIDENCE.md`) or explicitly marked as documented-only/unverified.

## 1. Inventory

| Layer | Path | What exists | Verified today? |
|---|---|---|---|
| Android app | `app/`, `feature/` (24 modules), `core/` (11 modules), `macrobenchmark/` | Kotlin 2.1.21, Jetpack Compose, Hilt, Room v10, Firebase SDK, Play Billing; README claims 436 JVM tests + 46 instrumentation tests | **No** — Gradle not run on this host |
| Audit toolkit | `audit-core`, `audit-scanner`, `audit-rules`, `audit-reporting`, `audit-cli`, `phase-analyzers` | 6 pure-JVM modules for repo inspection | **No** |
| Firebase Functions | `backend/functions/src/*.ts` (11 files) | `proxyAI`, `streamAI`, `deepResearchFn`, `leetcodeStats`, `getOpportunityFeed`, `getIntelligenceOutcomes`, `getCohortIntelligence`, `refreshOpportunities`, `health` | **Yes** — 28/28 tests, `tsc` exit 0 |
| Firestore/Storage rules | `backend/firestore.rules`, `backend/storage.rules` | Owner-only profiles, server-guarded entitlement fields, opt-in leaderboard, anonymized interview outcomes, AI logs server-only | Not re-run this session (repo `EXECUTION_TRACKER.md` records emulator 13/13 + 10/10) |
| Scraper API | `scripts/backend/` (FastAPI) | `main.py`, `skill_extractor.py`, `test_main.py`; API-key fail-closed | **Yes** — 9/9 pytest |
| Opportunity feed | `feed-pipeline/` | Node ESM pipeline → `feed/opportunities.json`, `app/src/main/assets/opportunities_seed.json` | **Yes** — 24/24 `node --test` |
| AI Worker | `sagitta-ai/src/index.ts` | Cloudflare Worker twin of Functions; RS256 Firebase token verify, single-model allowlist, **client-side quotas only** | Not runnable offline (no wrangler run) |
| ML | `ml/placement_readiness/` | Synthetic 24,000-row cohort, 14 features, logistic baseline ROC-AUC 0.8614, ECE 0.0164, exported `PlacementReadinessModel.kt` | Artifacts inspected; **not retrained** (sklearn absent) |
| New platform backend | `platform/` (uncommitted, untracked) | Zero-dependency Node ESM + `node:sqlite`; 11 modules, 45 tables, 68 routes, 22 files incl. 6 test files (19 test cases) | **Yes** — 19/19 tests |
| New web layer | `web/` (uncommitted, untracked) | Shared design system + 14 public HTML pages + 4 consoles + 3 test files | **Yes** — 24/24 tests (HTML static only) |
| Docs | `docs/` + root (`README.md`, `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`, `CONTRIBUTING.md`) | Mission, business model, design system, analysis, launch checklist | Read, not audited for truth except where contradicted |
| CI | `.github/workflows/` (`ci.yml`, `release.yml`, `feed-refresh.yml`, `deploy-internal.yml`) | Linux CI matrix incl. instrumentation + release verification | Not executed locally |

## 2. Baseline status

| Area | Status | Evidence / basis |
|---|---|---|
| Build (Android) | **UNVERIFIED HERE** | `./gradlew` not executed on this host; no JDK/Android SDK run attempted |
| Build (platform) | **VERIFIED** | `cd platform && npm test` → 19/19, exit 0; zero deps, `node:sqlite` |
| Build (backend) | **VERIFIED** | `npx tsc --noEmit` → exit 0 |
| Build (web) | **N/A (static)** | No bundler; HTML/CSS/ES modules served directly |
| Test (backend) | **VERIFIED** | `cd backend/functions && npm test` → 28/28 |
| Test (platform) | **VERIFIED** | `cd platform && npm test` → 19/19 (duration ~31.9s) |
| Test (web) | **VERIFIED** | `node --test web/tests/` → 24/24 (duration ~15.1s) |
| Test (feed-pipeline) | **VERIFIED** | `node --test feed-pipeline/test/*.test.mjs` → 24/24 |
| Test (scraper) | **VERIFIED** | `scripts/backend` pytest → 9/9 |
| Test (Android JVM/instrumentation) | **DOCUMENTED / UNVERIFIED** | README claims 436 JVM (388 debug + 48 audit) / 46 instrumentation / 46 on-device; not run here |
| Test (Firebase emulator) | **DOCUMENTED** | Repo tracker records 13/13 rules + 10/10 emulator; not re-run here |
| Dependencies | **MIXED** | Platform/web zero-dep; backend Node 20 engines; 39 open Dependabot PRs (tracker) |
| Architecture | **FRAGMENTED** | 3 divergent backends (Functions TS, FastAPI scraper, CF Worker) + new `platform/` + `web/` |
| Database | **DUPLICATED** | Firestore (Android) vs 45-table SQLite schema (`platform/`) — no sync bridge |
| API | **INCOMPLETE** | 68 platform routes; Android and web consoles do not speak to `platform/` yet |
| Security | **PARTIAL** | Rules present; Worker quota client-side; platform rate limiter in-memory; CORS default `*` |
| Deployment | **NONE THIS RUN** | No deploy; `app/google-services.json` is a placeholder (`YOUR_PROJECT_ID`, untracked); no payment provider keys |
| Branding | **INCONSISTENT** | Product name Sagitta vs `com.nexus` identifiers; README itself flags the split |

## 3. Feature classification

Labels used: **Fully implemented and verified** / **Implemented but inadequately tested** / **Partially implemented** / **Broken** / **Duplicated** / **Insecure** / **Incomplete** / **Misleadingly documented** / **Missing** / **Not commercially useful**.

| Requirement area | Classification | Basis |
|---|---|---|
| Student B2C readiness (Android) | Implemented but inadequately tested (here) | README claims green JVM/instrumentation; not re-run on this host |
| Student B2C readiness (platform API) | Fully implemented and verified | `evidence.mjs`, `readiness.mjs`, routes, 19/19 tests |
| Placement forecast | Partially implemented | `forecast.mjs` deterministic scenarios; `model_validated:false`, synthetic only |
| AI coach (Firebase Functions) | Fully implemented and verified (unit) | 28/28 tests cover validation/stream/quota shape; no live provider call |
| AI coach (CF Worker) | Insecure | Quota enforced client-side only (documented in `sagitta-ai/src/index.ts` header) |
| Opportunity feed | Fully implemented and verified (pipeline) | 24/24 feed-pipeline tests; live fetch not run |
| Scraper API | Fully implemented and verified (unit) | 9/9 pytest; API-key fail-closed |
| Institution B2B console | Partially implemented | `web/institution` + platform routes + tenant tests; no real institution data, no SSO |
| Employer B2B console | Partially implemented | Shortlist/consent/outcomes routes tested; no live employer account, no verified job posting flow |
| Admin / CRM console | Partially implemented | `crm.mjs`, leads/followups/feedback routes tested; no email sending |
| Shared intelligence graph | Partially implemented | `graph.mjs` helpers (normalise, Jaccard, dedupe, provenance, consent filter, export/delete); no cross-tenant graph store or query API |
| Institution analytics | Fully implemented and verified | `/api/institutions/:orgId/analytics` + tenant isolation test |
| Platform metrics / MRR | Fully implemented and verified | `analytics.mjs` excludes demo/test; tested in `domain.test.mjs` |
| Billing / payments | Partially implemented | Plan catalog + checkout stub (`demo://` or `checkout.<provider>.example`), HMAC webhook fail-closed; **no real Razorpay/Stripe keys** |
| AI/ML governance | Partially implemented | Policy regexes, structured output validation, rate limiter, offline coach; no eval harness on real outputs; `MODEL_FALLBACK_CHAIN` references models not wired |
| Web marketing site | Partially implemented | 14 static HTML pages; no browser DOM/visual verification, no analytics backend feeding real data |
| Android investor/legal docs | Misleadingly documented | README claims "closed-beta ready" and 436 tests without the per-commit evidence in this clone; figures dated 2027-01-01 in `EXECUTION_TRACKER.md` |
| Cross-backend auth unification | Missing | Android uses Firebase Auth; platform uses scrypt + opaque sessions; no token bridge |
| End-to-end Play Billing ↔ platform billing | Missing | Separate systems |
| CI for `platform/` and `web/` | Missing | `.github/workflows/ci.yml` predates them |
| Deployment of platform/web | Missing | Local-only |
| Real outcome ML training data | Missing | Synthetic cohort only |
| SSO/SAML for institutions | Missing | `sso_ready` is a pricing feature string only |
| Email delivery | Missing | `verify-email-request` / `password-reset-request` return `queued` without sending |
| Data export/deletion (platform) | Fully implemented and verified | `/api/data/export`, `DELETE /api/account`, `propagateUserDeletion` tested |
| Android app ↔ web console shared data | Missing | No bridge |

## 4. Preserve list (do not break)

1. `backend/functions/src/*` AI proxy contracts (`proxyAI`, `streamAI`, `deepResearchFn`, `leetcodeStats`) — Android depends on them.
2. `backend/firestore.rules` server-guarded fields (`nexusScore`, `isPro`, `level`, `xp`, `xpTotal`).
3. `scripts/backend/main.py` fail-closed API-key behaviour and URL sanitisation.
4. `feed-pipeline` eligibility and verification rules (`verifiedAt`, deadline pruning).
5. `sagitta-ai` single-model allowlist and RS256 verification.
6. `platform/src/auth.mjs` RBAC matrix, `assertSameTenant`, scrypt password hashing, hashed session tokens.
7. `platform/src/evidence.mjs` verification states/confidence ladder.
8. `platform/src/readiness.mjs` explainable scoring, `DEFAULT_WEIGHTS`, `SCORING_MODEL_VERSION`.
9. `platform/config/pricing.json` (minor-unit integers, configurable).
10. `platform/db/schema.sql` CHECK constraints and `is_demo`/`is_test` flags; `analytics.mjs` exclusion rules.
11. `web/shared/analytics.js` consent-default-deny and PII-key stripping.
12. `LICENSE` MIT terms (see IP constraint below).

## 5. Naming inconsistency audit

| Thing | Name in use | Note |
|---|---|---|
| Product | **Sagitta** | README, DESIGN_SYSTEM, docs, web pages |
| Repo / Gradle root | `Nexus` | `settings.gradle.kts` rootProject.name |
| Android package | `com.nexus.*` | Kotlin namespace; user-visible app label Sagitta |
| Kotlin mentions | 2,607 "Nexus" vs 29 "Sagitta" | Re-counted over 483 `.kt`/`.kts` files today (excluding `build/`) |
| Backend package | `nexus-backend`, `NEXUS_API_KEY`, rule names `nexusScore` | Must not change without migration |
| New platform | `sagitta-platform`, `sagitta-web` | New code uses Sagitta |
| Firebase project | `nexus-app-6acc7` | Console-owned |
| Keystore | `nexus-upload-key.jks` | Owner material |

**Decision:** keep `com.nexus`/`nexusScore`/`NEXUS_API_KEY` as immutable technical identifiers; all new user-facing strings and new modules use Sagitta. Document the mapping in `MASTER_ARCHITECTURE.md`.

## 6. IP / licensing constraint (critical for acquisition docs)

`LICENSE` is **MIT** (`Copyright (c) 2026 humoge7502 contributors`). MIT allows anyone to copy, modify, sublicense and sell the code with attribution. Any acquisition or exclusivity narrative must disclose this; relicensing requires consent of all copyright holders.
