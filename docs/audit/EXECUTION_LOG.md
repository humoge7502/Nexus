# Execution Log (audit lane)

Newest at the bottom. Every entry names the commit and the exact command. Root `docs/EXECUTION_LOG.md` is not modified by this lane.

---

## Session A-1 — 2027-01-02 (IST) · Stage A baseline audit

**Start state.** Working tree at `feat/sagitta-platform-web-expansion` @ `eb16044`; `M docs/EXECUTION_TRACKER.md` (peer edit, not staged). `master` @ `dc7d972`. Shared checkout with a peer lane.

**Branch.** Created `audit/baseline-2027-01-02` at `eb16044`.

### Commands and results (all run on `eb16044`)

| # | Command | Result |
|---|---|---|
| 1 | `git status --short --branch` / `git branch -a` / `git log --oneline -30` | on `feat/sagitta-platform-web-expansion`; 1 tracked modification (`docs/EXECUTION_TRACKER.md`); `master` 4 commits ahead, 6 behind; `stash@{0}` present |
| 2 | `gh auth status` / `gh pr list --state open --limit 60` / `gh issue list` / `gh run list --limit 12` | 39 open PRs (all Dependabot); 0 issues; last CI on `dc7d972` success, last `platform-web-ci` on `495b2e0` success |
| 3 | `gradle.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test --console=plain --max-workers=6` | **BUILD SUCCESSFUL 3m16s**, 838 tasks; XML aggregate: **65 suites / 437 tests / 0 fail / 0 err / 0 skipped**, 435 unique names |
| 4 | `cd backend/functions && npm run build && npm test` | `tsc` exit 0; **28 tests, 28 pass** |
| 5 | `node --test backend/functions/test/research.test.js` | **FAIL** — 1 of 2 (`4 !== 2`) |
| 6 | `node --test feed-pipeline/test/*.test.mjs` | **24 tests, 24 pass** |
| 7 | `cd scripts/backend && python -m pytest -q` | **9 passed** in 1.98 s |
| 8 | `cd platform && npm test` | **22 tests, 22 pass** (~40 s) |
| 9 | `cd web && npm test` | **24 tests, 24 pass** (~15 s) |
| 10 | `gradle.bat coverageGate` | **exit 0** — domain 46.19 % (floor 40), data 33.04 % (25), network 28.14 % (28), aggregate 36.63 % (30) |
| 11 | `gradle.bat :audit-cli:runProductionAudit -PauditOut=…/build/audit` | **READY 10.0/10** (launch 10.0, startup 10.0), 6 INFO findings, 0 oversized files |
| 12 | `java -jar detekt-cli-1.23.8-all.jar --config config/detekt/detekt.yml --build-upon-default-config --input core,feature,app,… --baseline config/detekt/baseline.xml --max-issues 0 --report xml:…` | **FAIL exit 2** — 3 issues: `AIChatViewModel.kt:73`, `AIChatViewModel.kt:196` (`UnusedPrivateProperty`), `SystemPromptBuilder.kt:59` (`MaxLineLength`) |
| 13 | `"C:\Program Files\Git\bin\bash.exe" -lc "./scripts/detekt.sh"` | **RAN — exit 2**, same 3 issues. **Correction:** the first pass claimed this host had no `bash`; Git Bash (`C:\Program Files\Git\bin\bash.exe`) and `C:\windows\system32\bash.exe` are both present. The direct `java -jar` in row 12 only reproduces rows 12's 3 issues when the script's `--excludes` flag is passed; omitting it yields 4,965 issues from `build/kspCaches/**`. |
| 14 | `gitleaks detect --no-git --source . --redact` | **exit 1 — 2 leaks / 93 MB**, both false positives (see `SECURITY_GAP_ANALYSIS.md` S-10). The first pass ran a hand-written regex sweep and reported "0 hits"; that was not a real scan. |
| 15 | `bandit -r scripts/backend` | **exit 1 — 1 High (B324 SHA-1, `scripts/backend/main.py:148`), 27 Low** (all `B101` asserts in `test_main.py`). `master` already fixed B324 in `939b240`; this branch predates it. See `SECURITY_GAP_ANALYSIS.md` S-09. |
| 16 | static inventory: `(Get-ChildItem … -Include *.kt)` | production `TODO/FIXME/HACK` = **1**, and it is the word "TODO" inside a quote string (`DailyCareerHitGenerator.kt:73`); `runBlocking` in production = 1 audit-allowed site (`AuthTokenProvider.kt:99`); `core/database` schema = v11; androidTest = 12 classes / 46 `@Test`; `platform/src/server.mjs` = **68** `route(...)` calls across 11 `.mjs` modules and 45 tables; `web/public` = 14 HTML pages.
| 16 | `git diff master..HEAD --stat` | 124 files changed, 10,267 insertions, 761 deletions; branch deletes `docs/AUDIT_2027-01-02_LOCAL_SCANS_AND_REVIEW.md` (present on `master`); reverts 4 README/tracker facts. **Correction:** the earlier draft recorded only the insertion count. |

### Review pass (same day, branch `audit/baseline-2027-01-02` @ `d14e36f`)

Independent re-verification of every number in `BASELINE.md`. Commands and results:

| # | Command | Result |
|---|---|---|
| R1 | `gradle.bat --no-daemon testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test --rerun-tasks` | **BUILD SUCCESSFUL 3m57s**, 838 tasks executed; XML aggregate **65 suites / 437 tests / 0 fail / 0 err / 0 skipped**, 435 unique names — matches the first pass |
| R2 | `gradle.bat --no-daemon coverageGate :audit-cli:runProductionAudit` | coverage gate exit 0 (**46.19 / 33.04 / 28.14 %**, aggregate **36.63 %**); audit **READY, launch 10.0/10, startup 10.0/10**, all 8 phase scores 10.0, `filesScanned=345`, `oversizedFiles=0`, 6 INFO findings |
| R3 | `./scripts/detekt.sh` (via Git Bash) and direct `java -jar` | **exit 2 / 3 issues** — reproduced. Without `--excludes` the jar emits 4,965 issues (build caches), so the exclude set matters |
| R4 | `cd backend/functions && npm run build && npm test` | `tsc` exit 0; **28/28** |
| R5 | `node --test backend/functions/test/research.test.js` | **FAIL, exit 1 — 1 of 2** (`4 !== 2`), and the file is still absent from `package.json#scripts.test` |
| R6 | `node --test feed-pipeline/test/*.test.mjs` | **24/24** |
| R7 | `cd scripts/backend && python -m pytest -q` | **9 passed** |
| R8 | `cd platform && npm test` | **22/22** |
| R9 | `cd web && npm test` | **24/24** |
| R10 | `bandit -r scripts/backend` | **exit 1** — 1 High (B324, `scripts/backend/main.py:148`), 27 Low. `master` has the fix (`939b240`); branch does not |
| R11 | `gitleaks detect --no-git --source . --redact` | **exit 1 — 2 leaks**, both false positives (S-10). Contradicts the first pass's "0 hits" regex-sweep claim |
| R12 | `gh auth status` / `gh pr list` | **fails — `bad_refresh_token`**. The 39-PR / 39-Dependabot-branch / CI-run figures are `DOCUMENTED` from the first pass; `git branch -r` independently shows 39 `dependabot/*` branches |
| R13 | `git merge-base master HEAD`; `git rev-list --left-right --count master...eb16044` | merge base `3b8d330`; branch is **6 ahead / 4 behind** `master` |
| R14 | `git blame` on the three detekt sites | `careerMemoryManager` and `convIdForMemory` predate `495b2e0` (`a04e61b`, 2026-10-23) and became unused when `495b2e0` deleted their only call site; `SystemPromptBuilder.kt:59` is new in `495b2e0` |
| R15 | `platform/src/server.mjs` inventory | **68** `route(...)` registrations, 11 `.mjs` modules, 45 tables; `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer` **already sent** at `server.mjs:21` (no CSP, and `OPTIONS` at `:400` bypasses them) |

Logs from the review pass are archived at `build/audit-verify/` (gitignored); the first pass's logs are in `build/audit-baseline/`.

Logs archived at `build/audit-baseline/` (gitignored).

**Not run this session (explicit):** `connectedDebugAndroidTest` (no AVD), `:app:assembleRelease` (no keystore), macrobenchmark (no device), `npm run test:rules` / `npm run test:emulator` (available — `npx firebase-tools` 13.35.1 present — but not run), ML retrain (`sklearn` absent: `ModuleNotFoundError: No module named 'sklearn'`), browser/DOM verification of `web/` (no such test exists).

### Deliverables written

`docs/audit/BASELINE.md`, `ARCHITECTURE_GAP_ANALYSIS.md`, `SECURITY_GAP_ANALYSIS.md`, `TESTING_GAP_ANALYSIS.md`, `PRODUCT_GAP_ANALYSIS.md`, `MASTER_EXECUTION_PLAN.md`, `EXECUTION_TRACKER.md`, `EXECUTION_LOG.md`; root `MISSION_MASTER.md`, `AGENT_ASSIGNMENTS.md`, `BLOCKERS.md`.

### Session end state

- Branch `audit/baseline-2027-01-02`; docs committed with explicit paths only.
- `docs/EXECUTION_TRACKER.md` peer edit left untouched.
- Nothing pushed; no PR opened; nothing merged to `master`.

**Next highest-priority task:** E-01 (detekt 3 issues) and E-02 (`research.test.js`) — the only two red gates on the branch, each a single-file fix.
