# Sagitta — Verification Evidence

**Date:** 2027-01-01 (IST) · **Host:** Windows, PowerShell 5.1 · **Working copy:** `c:\Users\shubh\Nexus`
**Rule:** exact command → exact observed outcome. Items marked *(re-run in review pass)* were executed by the review pass that corrected these docs; older figures from the original documentation pass are kept only where they differ (run duration varies with host load).

## Git state observed

| Command | Output |
|---|---|
| `git branch --show-current` | `ops/phase0-baseline-2027-01-01` at the start of this pass; **`refactor/extract-home-readiness-card`** at the end (a peer lane switched branches in the shared checkout mid-session) |
| `git rev-list --count HEAD` | `214` |
| `git rev-list --count master` | `209` |
| `git log -1 --oneline master` | `2976cf0 chore(feed): refresh verified opportunities [skip ci]` |
| `git rev-parse master` / `git rev-parse origin/master` | both `2976cf0b14f286d1b11b78e21cf48169cb03485a` |
| `git log -1 --format='%h %ad %s' --date=iso HEAD` | `b06fd0f` at session start → `b049241` (20:19:58 +0530 `refactor(growth,achievements): split oversized files below the 600-line threshold`) at session end |
| `git status --short` | `?? platform/`, `?? web/` (untracked) plus the ten new `docs/*.md`; a peer lane also left `?? .github/workflows/platform-web-ci.yml`, `?? docs/acquisition/`, `?? docs/commercial/` and modified `README.md`, `MainActivity.kt`, `ExploreScreen.kt` |

## Test runs

| Suite | Command | Result | When |
|---|---|---|---|
| Backend Functions | `cd backend/functions && npm test` | **28/28 pass**, exit 0, ~6.05 s | *(re-run in review pass)* |
| Backend typecheck | `cd backend/functions && npx tsc --noEmit` | **exit 0** (no output) | *(re-run in review pass)* |
| Scraper | `cd scripts/backend && python -m pytest -q` | **9 passed in 0.86s**, exit 0 | *(re-run in review pass)* |
| Feed pipeline | `node --test feed-pipeline/test/` | **24/24 pass**, exit 0, ~3.84 s | *(re-run in review pass)* |
| Platform | `cd platform && npm test` | **21 tests, 21 pass, 0 fail, exit 0** (19 earlier + 2 new onboarding/CRM tests; re-run after final edits) | *(latest run)* |
| Web | `node --test web/tests/` | **24 tests, 24 pass, 0 fail, exit 0** | *(latest run)* |
| Android JVM + audit modules | `./gradlew.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test --console=plain` | **BUILD SUCCESSFUL in 9m 23s; 65 suites / 436 tests, 0 failures, 0 errors, 0 skipped** (counted from `TEST-*.xml`) | *(verified this session)* |
| Employer self-serve registration smoke | In-process HTTP call `POST /api/employers/register` with `adminEmail` + `adminPassword` | 201, token returned, `/api/auth/me` → `company_admin`, `orgId` matches | *(verified this session)* |

### Platform run — observed tail

```
✔ http api: health, auth, evidence, readiness, scenario, ai, forbidden paths (131.8083ms)
✔ http api: tenant isolation denies cross-tenant analytics (138.2606ms)
✔ employer shortlist enforces consent, persists, stages, and outcomes are tenant-scoped (371.748ms)
✔ institution extended routes enforce tenant across cohorts, students, reports, milestones (223.0326ms)
✔ readiness explanation includes whyChanged, missingInformation, and action evidence types (134.1117ms)
✔ ai chat injects only the acting student context with citations (245.163ms)
✔ public enquiries persist to CRM, admin leads list works, analytics events reject unknown (144.1458ms)
ℹ tests 19
ℹ suites 0
ℹ pass 19
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 31890.8455
EXIT=0
```

Full set of 19 platform test names: `auth: password hash + verify, session lifecycle, RBAC, tenant`; `cross-tenant evidence verify/revoke denied`; `billing: every provider fails closed without a secret; demo cannot be forged`; `seed: production refusal, demo labels, idempotent`; `analytics: demo/test org subscription excluded, activation/conversion defined`; `http: invalid json 400, webhook fail-closed, employer consent filter, CRM, deletion`; `forecast: disclosure, deterministic scenario, calibration helpers`; `ai governance: injection, refusal, schema, rate limit, offline coach`; `billing: signature fail-closed, idempotency, entitlements`; `analytics excludes demo/test, CRM pipeline, graph helpers`; `evidence: create, versioned update, verify workflow and revoke`; `readiness: explainable deterministic + versioned`; `http api: health, auth, evidence, readiness, scenario, ai, forbidden paths`; `http api: tenant isolation denies cross-tenant analytics`; `employer shortlist enforces consent, persists, stages, and outcomes are tenant-scoped`; `institution extended routes enforce tenant across cohorts, students, reports, milestones`; `readiness explanation includes whyChanged, missingInformation, and action evidence types`; `ai chat injects only the acting student context with citations`; `public enquiries persist to CRM, admin leads list works, analytics events reject unknown`.

### Web run — observed tail

```
✔ static HTML audit: structure and internal links (32.7244ms)
✔ workspace consoles: index.html loads ./app.js which imports shared modules (2.5681ms)
✔ app.js API calls match platform server routes (4.4576ms)
✔ workspace index.html element IDs required by app modules exist (1.2879ms)
ℹ tests 24
ℹ suites 0
ℹ pass 24
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 15108.5796
EXIT=0
```

## Static inspections performed (not tests)

| Command | Observed |
|---|---|
| Table count in `platform/db/schema.sql` | 45 `CREATE TABLE` statements; tables listed in `MASTER_ARCHITECTURE.md` §5 |
| Route extraction from `platform/src/server.mjs` | 68 routes |
| `Get-ChildItem feature -Directory` | 24 feature modules |
| `Get-ChildItem core -Directory` | 11 core modules |
| `web/public/*.html` | 14 HTML pages |
| `platform` files / `web` files | 22 / 37 |
| Kotlin name scan over 483 `.kt`/`.kts` files (excluding `build/`) | `Nexus=2607 Sagitta=29` |
| `Get-Content LICENSE` | MIT, `Copyright (c) 2026 humoge7502 contributors` |
| `Get-Content ml/placement_readiness/artifacts/metrics.json` | logistic `roc_auc` 0.8614, `pr_auc` 0.8647, `log_loss` 0.4611, `brier` 0.1521, `accuracy_at_0_5` 0.771, `ece_10` 0.0164; `provenance: synthetic_v1`; 24,000 rows; split 19,200/4,800 |
| `Get-Content platform/config/pricing.json` | 11 plans: 4 student, 3 institution, 4 employer; INR minor units; `usd_ready` block present |
| `Get-Content sagitta-ai/src/index.ts` header | RSA/RS256 Firebase token verification, `ALLOWED_MODELS` single entry, quota enforced client-side |
| `Get-Content backend/firestore.rules` | owner-only `users` with server-guarded fields, anonymised `interview_outcomes`, server-only `ai_proxy_logs` |

## Not run (and therefore not claimed)

- `./gradlew` anything (Android build, JVM tests, instrumentation, macrobenchmark, detekt, release signing).
- `npm run test:rules` / `npm run test:emulator` in `backend/functions`.
- `python ml/placement_readiness/generate_dataset.py` or `train.py`.
- Any browser session against `web/`.
- Any deployment, CI run, or network call to external providers.


## 2027-01-02 — GitHub Actions workflow completion pass

Branch `feat/sagitta-platform-web-expansion` (base `2afaa8f`). Scope: verify project completeness, then make CI validate every non-Android component.

| Command | Observed |
|---|---|
| `cd platform && npm test` | **21 tests, 21 pass, 0 fail**, exit 0, ~9.4 s |
| `node --test web/tests/` | **24 tests, 24 pass, 0 fail**, exit 0, ~3.5 s |
| `bash .github/scripts/check-required-docs.sh` | `All 36 required documentation files present.`, exit 0 |
| `python -c "import yaml; ..."` over `.github/workflows/*.yml` | All 5 workflow files parse as valid YAML |
| `Select-String -Path platform/db/schema.sql -Pattern 'CREATE TABLE'` | 45 tables |
| Route count in `platform/src/server.mjs` | 68 routes |
| `git ls-remote --heads origin feat/sagitta-platform-web-expansion` | No remote branch existed before this pass |

### Workflow changes made (this pass)

- `.github/workflows/ci.yml`: added `platform` (Node 22, `working-directory: platform`, `npm test`), `web` (Node 22, `node --test web/tests/`) and `docs` (calls `.github/scripts/check-required-docs.sh`) jobs. All 12 pre-existing jobs (`backend`, `ml`, `scraper`, `firebase`, `lint`, `detekt`, `test`, `audit`, `instrumented`, `build`, `security`, `release-build`) retained unchanged; `release-build` still gates on `needs: [test, security]`.
- `.github/workflows/platform-web-ci.yml`: rewritten — triggers broadened to `dev` and `workflow_dispatch`, `permissions: contents: read`, `concurrency` group added, docs check delegates to the shared script (now 36 files incl. `docs/security/` and `docs/privacy/`), duplicate inline `test -f` list removed.
- `.github/scripts/check-required-docs.sh`: new shared presence+non-empty check (36 files) with non-zero exit on gap.

### Not run in this pass (unchanged)

- `./gradlew` anything, Firebase emulator suites, ML regeneration, browser checks.
- No GitHub Actions run has executed yet; workflow changes are YAML-validated and script-tested locally only.

### Project completeness verdict

Implementation is **not** fully complete against the tracker: 14 `NOT STARTED` plus 10 `BLOCKED BY EXTERNAL DEPENDENCY` rows remain (`PL-16` email delivery, `PL-17` shared rate limiter, `PL-18` Postgres migration, `PL-19` graph query API, `W-05` browser DOM/a11y check, `X-01`–`X-06` integrations, `CI-03` deploy pipeline). CI coverage for the existing `platform/`, `web/` and `docs/` work was the remaining actionable item and was completed here.

## 2027-01-02 — CI fix pass (Node 22 test-path regression)

A reviewer pass inspected the first real GitHub Actions evidence for the `platform`/`web` jobs. The prior pass claimed the new jobs were "YAML-valid and locally green", which is true but insufficient: the local host runs Node **v26.15.1**, where `node --test <dir>` accepts a directory argument.

| Input | Expected | Actual (before fix) | Root cause |
|---|---|---|---|
| `node --test web/tests/` on Node 22.24.0 | runs the 3 test files | `Error: Cannot find module '.../web/tests'`, `not ok 1 - web/tests`, exit 1 (run `53179780572`, job `Web Apps & Static Audit Tests`) | Node 22 treats a trailing-slash directory as a module path, not a test glob; directory arguments to `--test` only became valid in Node 23+ |
| `npm test` in `platform/` on Node 22.24.0 | runs 21 tests | `Error: Cannot find module '.../platform/test'`, `not ok 1 - test`, exit 1 (same run, job `Platform API & Domain Tests`) | `platform/package.json` `"test": "node --test test/"` — same directory-argument assumption |

### Fix

- `platform/package.json` → `"test": "node --test \"test/*.test.mjs\""`
- `web/package.json` → `"test": "node --test \"tests/*.test.mjs\""`
- `.github/workflows/ci.yml` and `.github/workflows/platform-web-ci.yml` → `web` job/step now runs `node --test "web/tests/*.test.mjs"` (glob, quoted, identical behaviour on Node 22 and Node 26).
- Added `if: hashFiles(...) != ''` step guards on the `platform`, `web` and `docs` steps in both workflows, because `platform/`, `web/` and `.github/scripts/` exist only on this feature branch — Dependabot PRs targeting `master` (where all three are absent) would otherwise fail with the same "Cannot find module" error.

### Verification (Node 22.24.0, fetched via `npx -y node@22`)

| Command | Observed |
|---|---|
| `cd platform && npx -y node@22 --test "test/*.test.mjs"` | **21 tests, 21 pass, 0 fail**, exit 0 |
| `npx -y node@22 --test "web/tests/*.test.mjs"` | **24 tests, 24 pass, 0 fail**, exit 0 |
| `cd platform && npx -y node@22 --test test/` | `Error: Cannot find module .../platform/test`, exit 1 — reproduces the CI failure |
| `npx -y node@22 --test web/tests/` | `Error: Cannot find module .../web/tests`, exit 1 — reproduces the CI failure |
| `node --test "web/tests/*.test.mjs"` (Node 26) | 24/24 pass, exit 0 — glob form is version-portable |
| `npm --prefix web test` (Node 26) | 24/24 pass, exit 0 |
| `python -c "import yaml; ..."` over `.github/workflows/*.yml` | all 5 files parse |
| `bash .github/scripts/check-required-docs.sh` | `All 36 required documentation files present.`, exit 0 |

### Correction to the prior pass

The prior pass's claim that the workflow changes were "verified" was limited to YAML parsing and a Node 26 local run; the `platform` and `web` CI jobs were in fact broken on the Node 22 the workflows pin, and the earlier `Sagitta Platform & Web CI` run `53179780572` on `fix/bandit-sha1-stable-id` had already failed for exactly this reason without it being noticed. The Node 22 claim in `docs/KNOWN_LIMITATIONS.md` L6 should be read together with this section.

### Green remote run

`gh workflow run platform-web-ci.yml --ref feat/sagitta-platform-web-expansion` produced **run 53197755053** on commit `58af56c`, conclusion **success** on a GitHub-hosted `ubuntu-26.04` runner with Node **v22.24.0**:

| Job | Context | Outcome |
|---|---|---|
| `Platform API & Domain Tests` | `cd platform && npm test` → `node --test "test/*.test.mjs"` | pass (21 tests) |
| `Web Apps & Static Audit Tests` | `node --test "web/tests/*.test.mjs"` | pass (24 tests) |
| `Required Documentation Presence` | `bash .github/scripts/check-required-docs.sh` | pass (36 files) |

This is the first GitHub Actions evidence for `platform/` and `web/`. Notes: the full `NEXUS CI Pipeline` (`ci.yml`) has not yet run these three jobs — `ci.yml` only triggers on `push` to `master`/`main`/`dev` or on pull requests into `master`/`main`, so the `platform`, `web` and `docs` jobs there execute when this branch is opened as a PR. The `hashFiles(...)` step guards were added to keep Dependabot PRs (whose base branch has no `platform/`, `web/` or `.github/scripts/`) from failing.

## Agent Architecture Audit Fix Pass � 2026-01-02

| Suite | Command | Result |
|---|---|---|
| Platform | `cd platform && npm test` | **22/22 pass** (new ai_chat_guards.test.mjs) |
| Backend Functions | `cd backend/functions && npm run build && npm test` | **28/28 pass** (incl. research.test.js) |
| Web | `node --test web/tests/` | **24/24 pass** |
| Targeted Kotlin | `./gradlew.bat :core:domain:testDebugUnitTest :core:data:testDebugUnitTest :core:network:testDebugUnitTest :feature:ai:testDebugUnitTest` | **BUILD SUCCESSFUL; 42 suites / 274 tests / 0 failures** |

Fixes: Android no longer sends client-chosen model (server allowlist owns it); memory admission explicit user-approved only; AIResponseValidator emits truncation warning; platform AI chat enforces input/output policy gates, citation verification, bounded conversation history with actor ownership; research returns explicit degraded flag + validates source URLs; Worker adds per-isolate server quota + SSE error normalization.
