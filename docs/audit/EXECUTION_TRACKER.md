# Execution Tracker (audit lane)

**Maintained in `docs/audit/` on purpose:** root `docs/EXECUTION_TRACKER.md` carries uncommitted peer edits and is not touched by this lane.
**Baseline:** `docs/audit/BASELINE.md` (2027-01-02, `feat/sagitta-platform-web-expansion` @ `eb16044`).

## Phase 0 — gates green and numbers true

| ID | Task | Status | Evidence |
|---|---|---|---|
| E-01 | detekt green on current head | NOT_STARTED | RED today: 3 issues at `AIChatViewModel.kt:73,196`, `SystemPromptBuilder.kt:59` (`BASELINE.md` §3.1) |
| E-02 | `research.test.js` fixed + wired into `npm test` | NOT_STARTED | fails `4 !== 2`; not in `scripts.test` (`BASELINE.md` §3.2) |
| E-03 | audit-module suites added to CI `test` job | NOT_STARTED | `ci.yml` runs `testDebugUnitTest` only |
| E-04 | JVM counts regenerated (437/65) + `count_jvm_tests.py` | NOT_STARTED | docs say 436; `TESTING.md` cites a missing script |
| E-05 | restore 4 `master` doc facts; bring branch up to date with `master` | NOT_STARTED | branch is 6 ahead / 4 behind; README audit line reverted |
| E-06 | feed-pipeline job in `ci.yml` (quoted glob) | NOT_STARTED | tests only run in the 6-hourly cron |
| E-07 | `bandit -r scripts/backend` exits 1 (1 High B324 at `main.py:148`); `master` fixed it in `939b240` — merge + make bandit a CI gate | NOT_STARTED | S-09; `bandit` run 2027-01-02 |
| E-08 | `gitleaks` allowlist for 2 false positives + CI gate | NOT_STARTED | S-10; `gitleaks` run 2027-01-02 |

## Phase 1 — platform security defaults

| ID | Task | Status | Evidence |
|---|---|---|---|
| E-10 | CORS default `''` + `ALLOWED_ORIGINS` + production boot guard | NOT_STARTED | `server.mjs:17,22,395,400` |
| E-11 | Durable SQLite rate limiter + per-email login backoff | NOT_STARTED | `ai-governance.mjs:29-36`, `server.mjs:54-60` |
| E-12 | Worker `deepResearchFn` server-side quota | NOT_STARTED | `sagitta-ai/src/index.ts:538-561` |
| E-13 | Consent withdrawal strips shortlist PII; consent upsert | NOT_STARTED | `server.mjs:75-78,280-294` |
| E-14 | Security headers (CSP, nosniff, frame-ancestors) | NOT_STARTED | none sent today |
| E-15 | Request body cap | NOT_STARTED | `server.mjs:405-410` |
| E-16 | Email endpoints 501 when unconfigured; no address echo | NOT_STARTED | `server.mjs:63-64` |

## Phase 2 — tests that can fail

| ID | Task | Status | Evidence |
|---|---|---|---|
| E-20 | Firebase emulator suites re-run + recorded | NOT_STARTED | 13/13 + 10/10 are `DOCUMENTED` (2027-01-01) |
| E-21 | Playwright browser smoke + axe for web | NOT_STARTED | no browser test exists |
| E-22 | Compose UI tests for 5 more feature modules | NOT_STARTED | 6 of 24 feature modules covered |
| E-23 | Audit toolkit shells detekt + platform/web suites | NOT_STARTED | `runAudit` READY 10.0 with 3 red detekt issues |

## Phase 3 — architecture closure

| ID | Task | Status | Evidence |
|---|---|---|---|
| E-30 | Firebase ID-token → platform session bridge | NOT_STARTED | two identity systems (`A-01`) |
| E-31 | Android `PlatformApi` + token provider | NOT_STARTED | depends E-30 |
| E-32 | AI backend parity + Worker research route | NOT_STARTED | `research.ts:37` vs `sagitta-ai:43` allowlist drift |
| E-33 | Graph provenance + dedupe endpoint | NOT_STARTED | `graph.mjs` helpers unused by routes |
| E-34 | `platform` retention + SQLite backup script | NOT_STARTED | `audit_events` unbounded |
| E-35 | Paging confirmation on search surface | NOT_STARTED | `B2-5` master row says VERIFIED; verify scope |

## Phase 4 — commercial primitives (code half)

| ID | Task | Status | Evidence |
|---|---|---|---|
| E-40 | Payment provider adapter + fail-closed banner | BLOCKED_OWNER (live proof) / NOT_STARTED (code) | `billing.mjs:22` placeholder URLs |
| E-41 | CSV/JSON placement report export | NOT_STARTED | JSON route only |
| E-42 | Pricing copy + fallback mirror sync test | NOT_STARTED | PRD §4 conflict; all 11 plans already present in `render.js` |
| E-43 | Outcome-capture opt-in flow | NOT_STARTED | tables exist, no writer |

## Phase 5 — owner-gated

| ID | Task | Status | Evidence |
|---|---|---|---|
| O-01 | Play Console registration / upload | BLOCKED_OWNER | `BLOCKERS.md` |
| O-02 | Firebase Blaze | BLOCKED_OWNER | `BLOCKERS.md` |
| O-03 | App Check / Crashlytics / API-key restriction | BLOCKED_OWNER | `BLOCKERS.md` |
| O-04 | Payment + email provider keys | BLOCKED_OWNER | `BLOCKERS.md` |
| O-05 | Real cohort data + privacy sign-off | BLOCKED_OWNER | `BLOCKERS.md` |
| O-06 | MIT → exclusive licence | BLOCKED_OWNER | `BLOCKERS.md` |
| O-07 | Merge decision + 39 Dependabot PRs | BLOCKED_OWNER | `gh pr list` |
| O-08 | Physical device + TalkBack pass | BLOCKED_OWNER | `BLOCKERS.md` |

## Stage A audit itself (this session)

| ID | Task | Status | Evidence |
|---|---|---|---|
| SA-01 | Baseline measured (6 suites + coverage + audit + detekt + bandit + gitleaks) | **VERIFIED** | `docs/audit/BASELINE.md` §2-§3, raw logs `build/audit-baseline/` and `build/audit-verify/` |
| SA-02 | Architecture gap analysis | **VERIFIED** | `docs/audit/ARCHITECTURE_GAP_ANALYSIS.md` |
| SA-03 | Security gap analysis | **VERIFIED** | `docs/audit/SECURITY_GAP_ANALYSIS.md` |
| SA-04 | Testing gap analysis | **VERIFIED** | `docs/audit/TESTING_GAP_ANALYSIS.md` |
| SA-05 | Product gap analysis | **VERIFIED** | `docs/audit/PRODUCT_GAP_ANALYSIS.md` |
| SA-06 | Master execution plan | **VERIFIED** | `docs/audit/MASTER_EXECUTION_PLAN.md` |
| SA-07 | Mission board files | **VERIFIED** | `MISSION_MASTER.md`, `AGENT_ASSIGNMENTS.md`, `BLOCKERS.md`, `docs/audit/EXECUTION_TRACKER.md`, `docs/audit/EXECUTION_LOG.md` |
| SA-08 | Independent review pass: every baseline number re-run; ~14 doc errors corrected (bandit/gitleaks were never actually run — bandit is RED, gitleaks has 2 false-positive leaks; "no bash on host" was false; `nosniff`/`x-frame-options` already present; `hasEmployerSearchConsent` already reads the latest row; freshness band already per-item `verifiedAt`; detekt blame attribution wrong; `DEPLOYMENT.md` never reconciled; B2-5 cited to the wrong file; T-10 severity mismatch) | **VERIFIED** | `docs/audit/EXECUTION_LOG.md` review-pass table R1-R15 |

## GitHub state at audit time

- Open PRs: **39**, all `dependabot/*`. No human PR open. No open issues.
- Latest CI: `NEXUS CI Pipeline` `53195920706` on `dc7d972` → success; `Sagitta Platform & Web CI` `53258337107` on `495b2e0` → success. **No run exists for `eb16044`.**
- Branches: `master` @ `dc7d972`; `feat/sagitta-platform-web-expansion` @ `eb16044` (6 ahead / 4 behind); this audit branch `audit/baseline-2027-01-02` from `eb16044`.
- Tag: `v1.0.0`.
