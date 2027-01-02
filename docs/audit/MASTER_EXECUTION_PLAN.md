# Master Execution Plan (Stage A → delivery)

**Derived from:** `docs/audit/BASELINE.md`, `ARCHITECTURE_GAP_ANALYSIS.md`, `SECURITY_GAP_ANALYSIS.md`, `TESTING_GAP_ANALYSIS.md`, `PRODUCT_GAP_ANALYSIS.md` (all dated 2027-01-02, branch `feat/sagitta-platform-web-expansion` @ `eb16044`).
**Rule:** an item is done only when the named command produced its result on the named commit and the result is written into `docs/audit/BASELINE.md` §2. Documentation-only changes never close a code item.

---

## Phase 0 — Make the gates green and the numbers true (now, ~1 day, code-local)

| ID | Work | Severity | Owner | Depends | Regression test |
|---|---|---|---|---|---|
| E-01 | Fix detekt: drop unused `careerMemoryManager` and `convIdForMemory` (`AIChatViewModel.kt:73,196`), wrap `SystemPromptBuilder.kt:59` | High | AI | — | `./scripts/detekt.sh` exit 0 |
| E-02 | Fix `backend/functions/test/research.test.js` expectation and add it to `package.json#scripts.test` | Medium | backend | — | `npm test` → 30/30 |
| E-03 | Add `:audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` to CI `test` job + `scripts/verify.sh` | Medium | CI | — | CI log shows 437 / 65 |
| E-04 | Add `scripts/count_jvm_tests.py` and regenerate every doc count (437/65); remove the 428/436 claims and the dead script reference in `TESTING.md` | Medium | docs | — | script `--min-total 437 --min-suites 65` exits 0 |
| E-05 | Restore the four `master` doc facts this branch reverted (README audit line 10.0/10, tracker B2-5, `AUDIT_2027-01-02…`), rebase/merge `master` into the branch | High | docs | — | `git diff master -- README.md` shows no reverted row |
| E-06 | Add `feed-pipeline` job to `ci.yml` with quoted glob | Medium | CI | — | 24/24 in `ci.yml` |
| E-07 | `bandit -r scripts/backend` exits 1 on this branch — 1 High B324 at `scripts/backend/main.py:148`. `master` already fixed it in `939b240` (PR #55); merging `master` (E-05) brings the fix. Wire bandit into the `scraper` CI job so it cannot regress | High | CI/merge | E-05 | `bandit -r scripts/backend` exit 0 in CI |
| E-08 | `gitleaks detect --no-git` exits 1 with 2 false positives (`Navigation.kt:29`, `TokenCipherTest.kt:14`). Add `.gitleaks.toml` allowlist, make it a CI gate | Low | CI | — | `gitleaks detect --no-git` exit 0 |

**Exit:** detekt exit 0, backend 30/30, all five JVM test groups in CI, docs match measurement, `bandit` and `gitleaks` exit 0 in CI.

## Phase 1 — Close the cheap High/Medium security holes in `platform/` (~2 days)

| ID | Work | Severity | Owner | Depends | Regression test |
|---|---|---|---|---|---|
| E-10 | Default `cors` to `''`, read `ALLOWED_ORIGINS`, throw at boot in production when unset (`server.mjs:17,22,395,400`) | High | platform | — | new `cors.test.mjs` |
| E-11 | Per-email login backoff + durable SQLite rate limiter replacing the in-memory `Map` (`ai-governance.mjs:29-36`, `server.mjs:395-402`) | High | platform | — | new `rate_limit.test.mjs` |
| E-12 | Add `reserveServerQuota` to Worker `handleDeepResearch` (`sagitta-ai/src/index.ts:538`) | High | backend | — | parity test against Functions contract |
| E-13 | Consent withdrawal must strip PII from `/api/employers/shortlisted`; consent upsert semantics (`server.mjs:75-78,280-294`) | Medium | platform | — | extend `routes_extended.test.mjs` |
| E-14 | Security headers (CSP, nosniff, frame-ancestors) on every `platform` response | Medium | platform | E-10 | header assertions on `/health` |
| E-15 | Request body cap (256 KiB, 1 MiB for roster import) | Medium | platform | — | 413 test |
| E-16 | Email-request endpoints return 501 when no provider configured and stop echoing the address | Medium | platform | — | 501 test |

## Phase 2 — Testing parity that can actually fail (~3 days)

| ID | Work | Severity | Owner | Depends | Regression test |
|---|---|---|---|---|---|
| E-20 | Scan 2 suites on this host: `npm run test:rules` and `npm run test:emulator`; append results | Medium | backend | — | 13/13 + 10/10 recorded |
| E-21 | Playwright smoke for 14 pages + 4 consoles (no console error, one screenshot each, axe scan) | High | web | new dev dep | new `web/tests/browser/` suite |
| E-22 | Compose UI tests for home, explore, internships, ai, profile (stateless `*Content`) | Medium | Android | device runner | 5 new classes |
| E-23 | Make the audit toolkit see non-Kotlin reality: shell detekt + assert `platform`/`web` suites when present | Medium | audit | E-01..E-03 | deliberately break a test → NOT_READY |

## Phase 3 — Architecture closure (~1–2 weeks)

| ID | Work | Severity | Owner | Depends | Regression test |
|---|---|---|---|---|---|
| E-30 | Firebase ID-token → `platform` session exchange (RS256 JWK verify, zero-dep) | Critical | platform | — | `auth_bridge.test.mjs` |
| E-31 | Android `PlatformApi` + token provider; mirror writes | Critical | Android | E-30 | interceptor + fake-server tests |
| E-32 | AI backend parity: one allowlist module/test across Functions and Worker; add `deepResearchFn` to Worker | Medium | backend | — | source-reading parity test |
| E-33 | Graph enforcement: provenance on insert, dedupe endpoint, fingerprint column | High | platform | — | dedupe + provenance tests |
| E-34 | `platform` retention + SQLite backup script | High | platform/ops | — | prune + restore test |
| E-35 | Scope keyword search / Paging 3: confirm `ExploreViewModel` pager covers search too | Medium | Android | — | unit test on paging source |

## Phase 4 — Commercial Primitives (code half only)

| ID | Work | Severity | Owner | Depends | Regression test |
|---|---|---|---|---|---|
| E-40 | Payment provider adapter (Razorpay first) that fails closed with 503 + UI banner when unset | Critical | platform/web | owner keys for live test | unset → 503; dummy keys → webhook path |
| E-41 | CSV/JSON placement report export (PDF deferred) | Medium | platform | — | route test |
| E-42 | Pricing page copy aligning BUSINESS_MODEL vs paid student tiers; fallback mirror sync test | Medium | web/docs | — | string assertion + deep-equal test |
| E-43 | Outcome-capture opt-in flow feeding `outcomes`/`hiring_outcomes` | High | product | consent review | write-path test |

## Phase 5 — Owner-gated (recorded, not worked around)

| ID | Item | Why blocked |
|---|---|---|
| O-01 | Play Console registration (USD 25 + identity), internal-testing upload | owner account + payment |
| O-02 | Firebase Blaze billing; Firebase `functions` deploy | owner payment |
| O-03 | App Check / Play Integrity enablement, Crashlytics enablement, API-key SHA restrictions | Firebase/Google Cloud console |
| O-04 | Razorpay/Stripe live keys; SMTP/SES credentials | owner accounts |
| O-05 | Real cohort data + legal/privacy sign-off for retraining | real users + counsel |
| O-06 | MIT → exclusive licence decision | all copyright holders |
| O-07 | Merge `feat/sagitta-platform-web-expansion` to `master`; Dependabot triage (39 open PRs) | owner decision |
| O-08 | Physical-device performance baselines, TalkBack pass | hardware |

---

## Sequencing rule

`E-01…E-08` (make it green and true) → `E-10…E-16` (security) → `E-20…E-23` (tests that can fail) → `E-30…E-35` (bridge) → `E-40…E-43` (commercial). Owner-gated items are never faked.

## Definition of done for every E-item

1. Change committed on its own branch, explicit paths only.
2. The named command has been run on that commit; output recorded in `docs/audit/BASELINE.md` §2.
3. A regression test exists and was seen to fail before the fix when practical.
4. Any doc the change contradicts is fixed in the same commit.
