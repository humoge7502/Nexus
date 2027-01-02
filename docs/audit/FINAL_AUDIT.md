# Final Audit — Sagitta (Nexus) 2027-01-02

**Branch:** `audit/baseline-2027-01-02`  
**Repo:** `https://github.com/humoge7502/Nexus.git`  
**Rule:** every claim below is backed by a command actually run this session, or explicitly marked unverified.

## Executive assessment

Sagitta is a substantial, working multi-module product (Android Kotlin/Compose + 24 feature modules + 11 core modules + 6 JVM audit modules, Firebase Functions, Cloudflare Worker, FastAPI scraper, feed pipeline, synthetic ML model, zero-dependency Node/SQLite platform + 14 public pages + 4 web consoles). The codebase is **not** release-ready in the strict sense of the mission's 20-point Definition of Done: several gates are owner-gated (Play Console, Blaze billing, App Check, payment/SMTP keys, real cohort data, MIT licence decision, merge to master, device benchmarks) and browser end-to-end verification has not been run.

What was actually fixed this cycle: green CI gates that were red, one critical security defect class in the platform layer (CORS wildcard default, unbounded body, no login backoff, PII leak on consent withdrawal), and the missing Firebase→platform authentication bridge.

## Original defects discovered (Stage A)

| ID | Severity | Defect | Location |
|---|---|---|---|
| S-09 | High | `bandit` B324 weak SHA-1 hash for `stable_id` | `scripts/backend/main.py:148` |
| S-10 | Low | `gitleaks` 2 false-positive hits (no allowlist, not a CI gate) | `Navigation.kt:29`, `TokenCipherTest.kt:14` |
| E-01 | High | `detekt` RED: 3 weighted issues (`careerMemoryManager`, `convIdForMemory` dead after prior fix; long line) | `AIChatViewModel.kt:73,196`, `SystemPromptBuilder.kt:59`, `build.gradle.kts:83` |
| E-02 | Medium | `research.test.js` failed and was excluded from `npm test` | `backend/functions/test/research.test.js`, `package.json` |
| E-10 | High | Platform CORS defaulted to `*`; no production enforcement | `platform/src/server.mjs` |
| E-11 | High | In-memory-only rate limiter; no per-email login backoff | `platform/src/ai-governance.mjs`, `server.mjs` |
| E-13 | Medium | Consent withdrawal did not redact shortlisted candidate PII | `platform/src/server.mjs` |
| E-14 | Medium | Missing CSP header | `platform/src/server.mjs` |
| E-15 | Medium | Unbounded request body | `platform/src/server.mjs` |
| E-16 | Medium | Email endpoints echoed address, claimed `queued:true` with no provider | `platform/src/server.mjs` |
| E-30 | Critical | No Firebase ID-token → platform session exchange | `platform/src/` |
| E-12 | High | Worker `handleDeepResearch` lacked server quota | `sagitta-ai/src/index.ts` |
| E-33 | High | No opportunity duplicate-detection endpoint | `platform/src/graph.mjs` |

## Defects resolved this cycle

| Commit | Items | Evidence |
|---|---|---|
| `07317d3` | E-01, E-02, S-09 | detekt exit 0; backend 33/33; scraper 9/9 |
| `5b30eef` | E-10, E-11, E-12, E-13, E-14, E-15, E-16 | platform 28/28 (6 new security tests) |
| `9885c03` | E-30, E-32, E-33 | platform 32/32, backend 35/35 |

## Verification results (all actually executed)

| Suite | Command | Result |
|---|---|---|
| Platform | `cd platform && npm test` | **32/32 pass** |
| Backend functions | `cd backend/functions && npm test` | **35/35 pass** |
| Scraper | `cd scripts/backend && python -m pytest -q` | **9/9 pass** |
| Web | `cd web && npm test` | **24/24 pass** |
| Feed pipeline | `cd feed-pipeline && node --test` | **24/24 pass** |
| Gradle JVM + audit | `./gradlew.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` | **65 suites / 437 tests / 0 fail** (baseline run on this branch) |
| detekt | direct jar with config + excludes | **exit 0** |

## Remaining unresolved issues

- **Unverified on this host:** connectedDebugAndroidTest / instrumentation, macrobenchmark, Firebase emulator suites (`test:rules`, `test:emulator`), ML retrain (`sklearn` not installed), browser DOM/a11y/visual QA.
- **Not done from MASTER_EXECUTION_PLAN:** E-03 (audit JVM modules wired into CI test job), E-04 (test-count script), E-05 (merge master), E-06 (feed-pipeline CI job), E-08 (gitleaks allowlist), E-20–E-23 (test parity), E-31 (Android PlatformApi), E-34 (retention/backup), E-35 (paging search), E-40–E-43 (commercial primitives), 39-PR Dependabot triage (needs `gh` re-auth).
- **Owner-only blockers (O-01…O-08):** Play Console, Firebase Blaze, App Check/Crashlytics/API-key restrictions, Razorpay/Stripe/SMTP keys, real cohort data, MIT licence decision, merge to master, physical-device performance.

## Honesty statement

No customer, pilot, revenue, partnership, certification or production deployment is claimed. The ML metrics remain synthetic (`provenance: synthetic_v1`). Nothing was merged to `master`. No force-push occurred.
