# Testing Gap Analysis

**Baseline:** `docs/audit/BASELINE.md` · branch `feat/sagitta-platform-web-expansion` @ `eb16044` · 2027-01-02.
All numbers are from this session's runs unless marked `DOCUMENTED`.

---

## 1. Measured baseline

| Suite | Tests | Fail | Time | Gate? |
|---|---:|---:|---:|---|
| Android JVM (`testDebugUnitTest`) | 389 | 0 | part of 3m16s | CI `test` ✔ |
| Pure-JVM audit modules (`audit-*`, `phase-analyzers`) | 48 | 0 | "-" | CI `test`? **no** — CI runs `./gradlew testDebugUnitTest` only, see §3 |
| **JVM total** | **437** / 65 suites | **0** | 3m16s | — |
| Coverage gate | — | 0 | 37 s | CI `test` ✔ (46.19 / 33.04 / 28.14 / 36.63 %) |
| Backend Functions `npm test` | 28 | 0 | ~13 s | CI `backend` ✔ |
| Backend `research.test.js` | 2 | **1** | 2 s | **NOT in any script or CI** |
| feed-pipeline | 24 | 0 | 5.7 s | `feed-refresh.yml` ✔ (not `ci.yml`) |
| Scraper pytest | 9 | 0 | 2 s | CI `scraper` ✔ |
| `platform/` | 22 | 0 | 40 s | CI `platform` + `platform-web-ci` ✔ |
| `web/` | 24 | 0 | 15 s | CI `web` + `platform-web-ci` ✔ |
| detekt | 3 issues | **3** | ~20 s | CI `detekt` ✔ — **currently red** |
| Production audit | 6 INFO | 0 | 35 s | CI `audit` ✔ |

Not run here (`BLOCKED` on this host): instrumentation (46 `@Test` across 12 classes, needs an API-35 AVD), macrobenchmarks (device), release build (keystore), Firebase emulator suites (`test:rules` 13 / `test:emulator` 10 `DOCUMENTED`), ML retrain (`sklearn` missing), browser/DOM tests (none exist).

---

## T-01 — detekt is RED on the current branch head
- **Severity:** High
- **Evidence:** `java -jar detekt-cli-1.23.8-all.jar … --max-issues 0` → exit 2, 3 issues: `AIChatViewModel.kt:73` `UnusedPrivateProperty` (`careerMemoryManager`), `AIChatViewModel.kt:196` `UnusedPrivateProperty` (`convIdForMemory`), `SystemPromptBuilder.kt:59` `MaxLineLength`.
- **Root cause:** commit `495b2e0` deleted the memory-write call sites but left the injected property and a dead local; the two new IDs are not in `config/detekt/baseline.xml`.
- **Fix:** delete both, wrap the long line. **Regression test:** `./scripts/detekt.sh` exit 0 (already a CI gate).
- **Owner:** AI. **Dependencies:** none.

## T-02 — `research.test.js` is orphaned and failing
- **Severity:** Medium
- **Evidence:** `backend/functions/package.json` `scripts.test` lists four files only; the fifth (`test/research.test.js`, added in `495b2e0`) is absent. Running it directly fails `4 !== 2`.
- **Root cause:** the new test was never wired into the runner, and its expectation does not match `validateSources` (`research.ts:96-109` keeps title-only entries).
- **Fix:** correct the assertion and add the file to `scripts.test`. **Regression test:** the file; plus assert the script's file list covers every `test/*.test.js`.
- **Owner:** backend. **Dependencies:** none.

## T-03 — CI `test` job does not run the 6 audit-module suites
- **Severity:** Medium
- **Evidence:** `.github/workflows/ci.yml` job `test` runs `./gradlew testDebugUnitTest --no-daemon` and `coverageGate`; the 48 pure-JVM audit tests need `:audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` (the command in `README.md:164`). `scripts/verify.sh` likewise runs only `testDebugUnitTest`.
- **Impact:** the audit toolkit's own tests are green locally by hand but are never a CI gate; a regression there ships silently.
- **Fix:** add the five `:audit-*:test` tasks to the CI `test` step and to `scripts/verify.sh`.
- **Regression test:** CI job log shows all 437 tests / 65 suites.
- **Owner:** CI. **Dependencies:** none.

## T-04 — Every doc figure for the JVM suite is now stale (436 → 437)
- **Severity:** Medium
- **Evidence:** `README.md:164`, `TESTING.md:12`, `docs/EXECUTION_TRACKER.md`, `docs/VERIFICATION_EVIDENCE.md`, `docs/EXECUTION_LOG.md` all say 436 / 65. Measured: 437 / 65 (`TEST-*.xml` aggregate, 435 unique names). `TESTING.md` additionally cites `count_jvm_tests.py`, a file that does not exist.
- **Fix:** regenerate the counts from XML and update the five docs; delete or add the missing script.
- **Regression test:** none automated today — add `scripts/count_jvm_tests.py` (reads `**/build/test-results/**/TEST-*.xml`, prints total/suites/failures, `--min-total` exit code) so docs and CI can agree.
- **Owner:** docs. **Dependencies:** none.

## T-05 — No device or emulator execution on this host
- **Severity:** High
- **Evidence:** no AVD installed; `connectedDebugAndroidTest`, `:macrobenchmark:connectedBenchmarkReleaseAndroidTest`, `assembleRelease` all skipped. 46 `@Test` methods exist in 12 androidTest classes; the CI job `Instrumentation Tests (API 35)` is the only execution path.
- **Mitigation:** GitHub Actions run `53195920706` on `dc7d972` is recorded green in the first pass — but that is `master`, **not** `eb16044`, and `gh` could not be re-queried in the review pass (`bad_refresh_token`), so this is `DOCUMENTED`.
- **Fix:** open a PR from this branch so the `instrumented` job runs against it; record the run ID.
- **Owner:** CI/platform. **Dependencies:** a PR (owner decision) or a local AVD.

## T-06 — Emulator rule/function suites are `DOCUMENTED`, not re-verified here
- **Severity:** Medium
- **Evidence:** `firebase-tools 13.35.1` is available via `npx` and `backend/firebase.json` exists, so `npm run test:rules` / `test:emulator` are runnable on this host; they were not executed in this session (time). Recorded results are 13/13 and 10/10 from 2027-01-01.
- **Fix:** run both and append the outputs to `docs/audit/BASELINE.md`; they are the only real execution of `firestore.rules`.
- **Owner:** backend. **Dependencies:** none.

## T-07 — `web/` has zero real-browser coverage
- **Severity:** High
- **Evidence:** `web/tests/*.test.mjs` are static-HTML audits, route-contract checks, and in-process Node E2E against the server (24 tests). No Playwright/browser dependency exists; no screenshot baseline; no axe/contrast check. The `a11y` claim in `docs/ACCEPTANCE_CRITERIA.md` H4 is `NOT MET`.
- **Fix:** add a Playwright smoke suite (load each of 14 pages + 4 consoles, assert no console error, one screenshot per page) and an axe scan; wire as a new CI job.
- **Regression test:** the suite itself.
- **Owner:** web. **Dependencies:** adding a dev dependency (currently zero-dep).

## T-08 — Android accessibility and UI suites cover 6 of 24 feature modules
- **Severity:** Medium
- **Evidence:** androidTest classes exist only for `careermirror`, `cohortintelligence`, `community`, `interviewlog`, `placementforecast`, `tribe` (plus `core:database`, `core:datastore`, `:app`). 18 feature modules have no Compose UI test.
- **Fix:** stage per-screen stateless `*Content` tests for the highest-traffic screens first: home, explore, internships, ai, profile.
- **Regression test:** each new class.
- **Owner:** Android. **Dependencies:** device runner (CI job exists).

## T-09 — Feed pipeline is not in the main CI workflow
- **Severity:** Medium
- **Evidence:** `feed-pipeline` tests run only in `.github/workflows/feed-refresh.yml` (scheduled every 6 h, and its `node --test feed-pipeline/test/*.test.mjs` is unquoted, so it relies on the runner's Node 24 globbing behaviour rather than the quoted form used elsewhere). A PR that breaks the pipeline does not fail until the cron fires.
- **Fix:** add a `feed-pipeline` job to `ci.yml` with `node --test "feed-pipeline/test/*.test.mjs"`.
- **Regression test:** the 24 existing tests.
- **Owner:** CI. **Dependencies:** none.

## T-10 — The production-audit toolkit is self-certifying
- **Severity:** Low (an earlier draft listed Medium here and Low in the roll-up; the roll-up is correct)
- **Evidence:** `runProductionAudit` returns READY 10.0/10 with 6 INFO findings on this branch (re-verified in the review pass: `build/audit/audit-report.json` → `launchReadinessScore 10.0`, all eight `phaseScores` 10.0, `phaseResults.1.metadata.filesScanned = "345"`, `phaseResults.3.metadata.oversizedFiles = "0"`), while the measured truth in this audit includes a red detekt run, a failing backend test, a hard-coded `cors='*'`, and no identity bridge — none of which the 8 phases can see (`phase-analyzers` scans Kotlin only).
- **Root cause:** the audit's rules only understand Android Kotlin trees.
- **Fix:** add two phases (or rules): one that shells out to detekt and one that asserts `platform/` + `web/` test suites pass when those directories exist. Do not change the score thresholds.
- **Regression test:** deliberately break a platform test and confirm the audit flips to NOT_READY.
- **Owner:** audit toolkit.
- **Dependencies:** none.

---

## Roll-up

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 3 | T-01, T-05, T-07 |
| Medium | 6 | T-02, T-03, T-04, T-06, T-08, T-09 |
| Low | 1 | T-10 |

## Recommended order
1. T-01 and T-02 — both are red gates today; each is a single-file fix.
2. T-03, T-04, T-09 — wire the orphaned suites into CI and make the counts generated, not typed.
3. T-06 — the emulator suites are runnable right now; run them and record the result.
4. T-07 and T-08 — the two coverage holes that need new test infrastructure.
5. T-10 — make the audit able to fail.
