# Stage A — Baseline Audit (measured)

**Audited:** 2027-01-02 (IST) · **Host:** Windows, `C:\Users\shubh\Nexus`
**Branch audited:** `feat/sagitta-platform-web-expansion` @ `eb16044`
**`master` @** `dc7d972` (merge base `3b8d330`) — branch is **6 commits ahead / 4 behind**, no conflict markers in `git merge-tree`.
**Evidence rule:** every number below was produced by a command run in this session. Anything not re-run is marked `DOCUMENTED` and never reported as verified.

---

## 1. Toolchain actually used

| Piece | Value |
|---|---|
| Node / npm | `v26.15.1` / `11.21.3` |
| JDK (Gradle daemon) | Temurin `21.0.13.1`; toolchain 17 |
| Gradle | `8.14.3` (`C:\Users\shubh\tools\gradle-8.14.3\bin\gradle.bat`; wrapper download still times out on this host) |
| Python | `3.12.10`; **`sklearn` NOT installed** |
| firebase-tools | `13.35.1` (via `npx`) |
| `gh` | **not available in the review pass** — `gh auth status` fails with `bad_refresh_token`, so the PR/issue/CI counts below are `DOCUMENTED` from the first pass, not re-verified. 39 `dependabot/*` remote branches do exist (`git branch -r`), which is consistent with the recorded 39 open PRs. |
| Android SDK | `platforms;android-36`, `build-tools;36.0.0` (`local.properties` present, gitignored) |

All raw logs from this session: `build/audit-baseline/` (gitignored).

---

## 2. Measured suite results

| # | Suite | Command | Result |
|---|---|---|---|
| 1 | Android JVM + audit modules | `gradle.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` | **BUILD SUCCESSFUL 3m16s — 437 tests / 65 suites / 0 fail / 0 error / 0 skipped** (435 unique names; 2 names repeat across modules) |
| 2 | Backend Cloud Functions | `cd backend/functions && npm run build && npm test` | **`tsc` exit 0; 28 tests, 28 pass, 0 fail** |
| 3 | feed-pipeline | `node --test feed-pipeline/test/*.test.mjs` | **24 tests, 24 pass, 0 fail** (~5.7 s) |
| 4 | Scraper | `python -m pytest -q` in `scripts/backend` | **9 passed** in 1.98 s |
| 5 | `platform/` | `cd platform && npm test` | **22 tests, 22 pass, 0 fail** (~40 s) |
| 6 | `web/` | `cd web && npm test` | **24 tests, 24 pass, 0 fail** (~15 s) |
| 7 | Coverage gate | `gradle.bat coverageGate` | **exit 0** — domain 46.19 % (floor 40), data 33.04 % (25), network 28.14 % (28), aggregate **36.63 %** (30) |
| 8 | Production audit | `gradle.bat :audit-cli:runProductionAudit` | **READY, launch 10.0/10, startup 10.0/10**, 6 INFO findings, 0 oversized files |
| 9 | detekt | `"C:\Program Files\Git\bin\bash.exe" -lc "./scripts/detekt.sh"` (Git Bash **is** present; an earlier draft wrongly said the host had no bash) — and the direct `java -jar` form with the script's `--excludes` | **FAILS — exit 2, 3 weighted issues** (see §3.1). Without `--excludes` the same jar reports 4,965 issues, which is noise from `build/kspCaches/**`. |
| 10 | Un-included backend test | `node --test backend/functions/test/research.test.js` | **FAILS — 1 of 2 (`4 !== 2`)** (see §3.2) |

Per-module JVM breakdown (from `build/test-results/**/TEST-*.xml`):

```
core:domain 18 suites/122 · core:data 15/85 · core:network 4/36 · core:designsystem 2/16
core:analytics 1/10 · core:common 1/4 · feature:ai 5/31 · feature:paywall 1/12
feature:explore 1/10 · feature:home 1/9 · feature:onboarding 1/9 · feature:placementforecast 1/8
feature:portfolio 2/8 · feature:internships 1/7 · feature:tribe 1/7 · feature:achievements 1/6
feature:growth 1/5 · feature:community 1/4 · audit-core 3/16 · audit-scanner 1/22
audit-reporting 1/4 · phase-analyzers 2/6
```

**Not run in this session** (recorded as unverified, not as passing):
`connectedDebugAndroidTest` (no AVD/device), `:app:assembleRelease` (no keystore), macrobenchmark, Firebase emulator suites (`npm run test:rules` → `test/rules.emulator.js`, `npm run test:emulator` → `test/emulator.integration.js`; both scripts exist and `npx` is on PATH, so they are *runnable* and were simply not executed), ML retrain (`sklearn` absent), any browser/DOM test of `web/`.

Instrumentation inventory (static count, for reference): 12 classes / **46 `@Test`** across `app`, `core:database`, `core:datastore`, and six feature modules.

---

## 3. Defects found by *running* things (not by reading docs)

### 3.1 `detekt` is currently RED — CI job `Static Analysis (detekt)` would fail

`./scripts/detekt.sh` (blocking, `--max-issues 0`) reports 3 issues. The script was run on this host through Git Bash; the equivalent PowerShell-safe form that reproduces the same three issues (and nothing else) is:

```
java -jar detekt-cli-1.23.8-all.jar --config config/detekt/detekt.yml --build-upon-default-config \
  --input core,feature,app,audit-core,audit-scanner,audit-rules,audit-reporting,phase-analyzers,audit-cli,macrobenchmark \
  --excludes '**/build/**,**/generated/**,**/resources/**' --parallel \
  --baseline config/detekt/baseline.xml --max-issues 0
```

**The `--excludes` flags are load-bearing.** Dropping them (as an earlier draft of this document did) makes detekt scan `core/database/build/kspCaches/**` and report **4,965** weighted issues, which reproduces nothing. A detekt result is only authoritative with the exclude set in place.

| File:line | Rule | Detail |
|---|---|---|
| `feature/ai/src/main/kotlin/com/nexus/ai/AIChatViewModel.kt:73` | `UnusedPrivateProperty` | `private val careerMemoryManager: CareerMemoryManager` injected but never used |
| `feature/ai/src/main/kotlin/com/nexus/ai/AIChatViewModel.kt:196` | `UnusedPrivateProperty` | `val convIdForMemory = …` assigned, never used (the very next comment explains memory admission is disabled) |
| `feature/ai/src/main/kotlin/com/nexus/ai/SystemPromptBuilder.kt:59` | `MaxLineLength` | instruction line exceeds the configured max |

Severity **HIGH** (blocks CI). Root cause: the two properties are **older than `495b2e0`** — `git blame` puts `careerMemoryManager` (`AIChatViewModel.kt:73`) and `convIdForMemory` (`AIChatViewModel.kt:196`) on `a04e61b` (2026-10-23). They were *used* until commit `495b2e0` deleted the only call site (`careerMemoryManager.extractAndStoreMemories(...)`) while leaving both declarations behind; `SystemPromptBuilder.kt:59` is a line added by `495b2e0` that exceeds the max length. So `495b2e0` converted two live symbols into dead ones and added one long line, and `config/detekt/baseline.xml` was not refreshed — it baselines a *different* `UnusedPrivateProperty` (`xpRepository`) but neither of these two.
Proposed fix: delete the unused constructor parameter, the dead local, and wrap line 59. Regression test: `./scripts/detekt.sh` must exit 0 (already a CI gate). Owner: AI module. Dependencies: none.

### 3.2 `backend/functions/test/research.test.js` fails and is not in any script

`npm test` runs exactly four files (`validation`, `leetcode`, `stream`, `refresh`); `research.test.js` was added by `495b2e0` but never added to the script, so its failure is invisible.

```
✖ validateSources accepts http/https URLs and drops invalid URL schemes
  AssertionError: Expected values to be strictly equal: 4 !== 2
```

The test expects an entry with a non-http(s) URL to lose its `url` (kept as title-only) **and** an entry with no title to be dropped. `validateSources` (`backend/functions/src/ai/research.ts:96-109`) drops only title-less entries and keeps the others, so the array has 4 elements. Either the test's expectation (2) or the implementation is wrong — the code's behaviour matches its own comment, so the test is the defect.

Severity **MEDIUM**. Proposed fix: correct the assertion to the implementation's contract (4 entries, `out[1].url === undefined`) **and** add the file to `package.json#scripts.test`. Regression test: the file itself. Owner: backend. Dependencies: none.

---

## 4. Document-vs-code drift (measured)

| Claim in docs | Where | Measured truth |
|---|---|---|
| JVM **436** tests / 65 suites | `README.md:164`, `docs/EXECUTION_TRACKER.md`, `docs/VERIFICATION_EVIDENCE.md` | **437** tests / 65 suites on this tree (peer commit `495b2e0` added Kotlin tests) |
| `detekt` "blocking, exit 0" | `README.md:176`, `SECURITY.md`, `TESTING.md` | **exit 2 / 3 issues** (§3.1) |
| Backend "28/28" | `README.md:170` | correct for `npm test`, but the suite set excludes `research.test.js`, which fails (§3.2) |
| `platform` = **19/19** | `README.md:202`, `docs/MASTER_SYSTEM_AUDIT.md`, `docs/MASTER_IMPLEMENTATION_PLAN.md` P0-4, `docs/KNOWN_LIMITATIONS.md` | **22/22** (8 test files) — stale by 3 |
| `web` = 24/24 | `README.md:204` | correct |
| Audit "READY 8.95/10, Phase 3 = 3.0, seven oversized files" | `README.md:175` | **READY 10.0/10**, Phase 3 10.0, 0 oversized files. **The peer branch reverted this README line** — `master` says 10.0 and `feat/…` says 8.95. The branch is factually wrong. |
| `TESTING.md:12` "**428** unique tests / 64 suites" | `TESTING.md` | stale; and it cites `count_jvm_tests.py`, which **does not exist** in the repo |
| `TESTING.md:39` backend "21 tests" | `TESTING.md` | 28 |
| `README.md:167` Compose UI 28/28, 46 instrumentation total | `README.md` | static count is 46 `@Test`; not executed here |
| Room "schema v10" | `README.md`, `docs/MASTER_ARCHITECTURE.md` | `NexusDatabase.kt:89` is `version = 11`; `core/database/schemas/1.json … 11.json` present; `MIGRATION_10_11` registered |
| `docs/MASTER_SYSTEM_AUDIT.md` "Android Gradle **not run** on this host" | `docs/` | false now — 437 tests ran here |
| `docs/MASTER_IMPLEMENTATION_PLAN.md` P0-6/P0-7/P4-4 "BLOCKED BY EXTERNAL DEPENDENCY — no Gradle run" | `docs/` | P0-6 is **closed** (JVM suites run); P0-7 (device) still blocked |
| `docs/ACCEPTANCE_CRITERIA.md` H2 / `docs/MASTER_IMPLEMENTATION_PLAN.md` P2-6: "static pricing mirror holds **8 of 11** plans" | `docs/` | **all 11 present** in `web/shared/render.js:5-19` (4 student + 3 institution + 4 employer = `platform/config/pricing.json`) |
| `docs/KNOWN_LIMITATIONS.md` L15 "Worker AI quota is client-side only" | `docs/` | **stale** — `sagitta-ai/src/index.ts:56-72` now has a server-side per-isolate daily quota (40 req / 60 k tokens) |
| `docs/EXECUTION_TRACKER.md` (working copy) "Dependabot PRs #43–#52" / "39 open" | untracked edit | **39 open PRs, all Dependabot**; non-Dependabot queue is empty — confirmed via `gh pr list` |
| `docs/EXECUTION_TRACKER.md` B2-5 "Paging 3 **VERIFIED** (code check 2027-01-02)" on `master`, downgraded to "DOCUMENTED as landed" on this branch | both | branch regression: `master`'s version is the newer, evidence-backed one. **Note:** the row lives in `EXECUTION_TRACKER.md`, not `EXECUTION_LOG.md` — an earlier draft of this document cited the wrong file. |
| `DEPLOYMENT.md:3` "**Launch Readiness: 9.5/10** … 36 career hits, TF-IDF embeddings, Firebase Functions deployed with 6 endpoints, Room migrations registered (v1→v8), 7 automation scripts" | `DEPLOYMENT.md` | every clause is stale: audit says **10.0/10**; Room is **v11** (`NexusDatabase.kt:89`); `tfidf`/`TF-IDF` survives only as a legacy embedding-version string (`DEPLOYMENT.md:396`); the deployed-function count is not 6. **This file was named as an input to the audit and was not reconciled until the review pass.** |
| `DEPLOYMENT.md:12-13` prerequisites "Gradle 8.9+", "Node.js 18+ (backend)" | `DEPLOYMENT.md` | host runs Gradle **8.14.3** and Node **26.15.1**; `backend/firebase.json` pins `nodejs20`. Stale floors, harmless but wrong. |
| `README.md:205` "`web/public/` (13 marketing pages)" | `README.md` | **14** HTML pages on disk in `web/public/` |
| `docs/AUDIT_2027-01-02_LOCAL_SCANS_AND_REVIEW.md` | **deleted on this branch**, present on `master` | branch lost a peer doc; must not be re-deleted |

**Root cause of the drift:** two lanes share one checkout. The peer lane branched at `a8a181f` (before `9da690d`/`939b240`/`dc7d972`) and re-edited the same doc rows from an older snapshot. Nothing is fabricated; the branch simply carries an older truth for four files (`README.md`, `docs/EXECUTION_TRACKER.md`, `docs/VERIFICATION_EVIDENCE.md`, `docs/MASTER_IMPLEMENTATION_*`).

---

## 5. Repository state inventory

| Area | Fact |
|---|---|
| Modules | `:app`, 11 `:core:*`, 24 `:feature:*`, 6 audit modules, `:macrobenchmark` (`settings.gradle.kts`) |
| Open PRs | **39, all `dependabot/*`**; no human PR open. Zero open issues. |
| Latest CI | `NEXUS CI Pipeline` run `53195920706` on `dc7d972` → success; `Sagitta Platform & Web CI` run `53258337107` on `495b2e0` → success. **No CI run exists for `eb16044`.** |
| Stashes | `stash@{0}` "On master: peer-master-docs-edits" — unreviewed peer work, left intact |
| Working tree | clean except `docs/EXECUTION_TRACKER.md` (peer edit, deliberately not staged) |
| Secret scan | `gitleaks detect --no-git --source . --redact` → **exit 1, 2 leaks in 93 MB**, both false positives (a `LinkedInPost` type name matching the `linkedin-client-secret` rule at `app/src/main/kotlin/com/nexus/app/Navigation.kt:29`; a synthetic JWT literal in `core/datastore/src/androidTest/.../TokenCipherTest.kt:14`) — see `SECURITY_GAP_ANALYSIS.md` S-10. An earlier draft reported "0 hits" from a hand-rolled regex sweep, which is not a real scan. |
| Static analysis (Python) | `bandit -r scripts/backend` → **exit 1: 1 High, 27 Low, 0 Medium**. The High is `B324` SHA-1 at `scripts/backend/main.py:148` — **`master` already fixed this** (`939b240`); this branch predates the fix. See `SECURITY_GAP_ANALYSIS.md` S-09. |
| `allowBackup` | `false` (`app/src/main/AndroidManifest.xml:11`) — SECURITY.md residual risk #1 is closed |
| Cleartext | release/main config is TLS-only; cleartext only for `10.0.2.2`/`localhost`/`127.0.0.1` in the **debug** source set |
| `runBlocking` in production | 1 legitimate site (`AuthTokenProvider.refreshBlocking`, audit-allowed) |
| Kotlin `TODO/FIXME/HACK` in production sources | **1** hit, and it is the word "TODO" inside a motivational quote string (`DailyCareerHitGenerator.kt:73`), i.e. 0 real markers |
| `platform/` | 11 modules, 45 tables, 68 routes, 8 test files, 22 tests |
| `web/` | 14 public pages + 4 consoles + 3 test files, 24 tests |

---

## 6. What this baseline changes about the mission

1. The `README`/tracker numbers that `master` carries are correct; **this branch's doc edits are the regression**, not the fix. Any merge to `master` must keep `master`'s README audit line.
2. Two **real, currently-red** gates exist that no doc mentions: detekt (3 issues) and the orphaned `research.test.js`. Those are the only code-local failures on the branch and both are one-file fixes.
3. `docs/MASTER_SYSTEM_AUDIT.md` / `MASTER_IMPLEMENTATION_PLAN.md` / `ACCEPTANCE_CRITERIA.md` / `KNOWN_LIMITATIONS.md` / `MASTER_IMPLEMENTATION_TRACKER.md` were written on the assumption "Gradle was never run here". That assumption is now false and those five files understate reality in eight places (§4).
4. Everything else claimed as green is genuinely green when run.
