# Sagitta — Agentic Eval Ledger

Machine-readable record of each agent-executed work unit: eval result, cost, retries, failure signature.
Companion to `docs/AGENTIC_EVAL_PLAN.md`.

Schema per record: `unit`, `tier`, `eval_command`, `result`, `retries`, `wall_clock`, `failure_signature`, `date`, `commit`.

---

## Cycle 2027-01-02 — AI contract remediation

| unit | tier | eval_command | result | retries | wall_clock | failure_signature | date | commit |
|---|---|---|---|---|---|---|---|---|
| U-01 model contract | highest | `./gradlew.bat :core:network:testDebugUnitTest` | pass | 1 | ~15m | `assertFalse` not imported in `AIStreamClientTest` after changing assertion; compile error before test run | 2027-01-02 | `495b2e0` |
| U-02 memory admission | highest | `./gradlew.bat :core:data:testDebugUnitTest` | pass | 0 | ~20m | none | 2027-01-02 | `495b2e0` |
| U-03 answer shaping | highest | `./gradlew.bat :core:domain:testDebugUnitTest` | pass | 0 | ~15m | existing test asserted `isClean == true` while truncating; behaviour intentionally changed and test updated to assert the truncation warning | 2027-01-02 | `495b2e0` |
| U-04 platform policy gates | highest | `cd platform && npm test` | pass (22/22) | 1 | ~25m | test fixture `{broken json` had no closing brace → classified `missing_json_object` instead of `invalid_json` | 2027-01-02 | `495b2e0` |
| U-05 research pipeline | highest | `cd backend/functions && npm run build && npm test` | pass (28/28) | 2 | ~30m | same brace-fixture class of error in `research.test.js`; corrected the fixture, not the parser contract | 2027-01-02 | `495b2e0` |
| U-06 worker quota + SSE | highest | code review + `backend/functions` parity | partial | 0 | ~20m | global enforcement needs KV/Durable Object; per-isolate counter documented as a limitation rather than claimed as equivalent | 2027-01-02 | `495b2e0` |

## Regression sweep 2027-01-02

| suite | command | result |
|---|---|---|
| Platform | `cd platform && npm test` | 22 pass / 0 fail |
| Backend functions | `cd backend/functions && npm test` | 28 pass / 0 fail |
| Web | `cd web && npm test` | 24 pass / 0 fail |
| Feed pipeline | `cd feed-pipeline && node --test` | 24 pass / 0 fail |
| Scraper | `cd scripts/backend && python -m pytest -q` | 9 pass / 0 fail |
| Kotlin targeted | `:core:domain :core:data :core:network :feature:ai` unit tests | 42 suites / 274 tests / 0 fail |
| CI | `platform-web-ci.yml` @ `495b2e0` (run `53258337107`) | success (3/3 jobs) |

---

## Reusable failure signatures

These are kept so the same class of failure is recognised instead of re-debugged.

| signature | meaning | correct response |
|---|---|---|
| `Cannot find module '.../tests'` under `node --test` | directory argument to `--test` is Node 23+ only | pass quoted glob `"tests/*.test.mjs"` |
| `missing_json_object` where `invalid_json` expected | fixture lacked a brace pair, so the extractor never reached JSON.parse | fix the fixture; keep the parser contract as documented |
| `missing_json_object` where `non_object_json` expected | array payload with no braces | assertion was wrong, not the parser |
| Kotlin `e: unresolved reference: assertFalse` | missing `org.junit.Assert.assertFalse` import | add import; run compile-only first to catch it cheaply |
| Assertion fails after an intentional behaviour change | old test encoded the old (wrong) contract | update the test to the new contract and state why in the commit |
| PowerShell `$LASTEXITCODE=255` but `BUILD SUCCESSFUL` present | native-command stderr through a PowerShell pipeline | judge by the log line, not the shell exit code |

---

## Cost discipline

Per unit, record: model tier, approximate tokens, retries, wall clock, outcome. Escalate tier only when the lower tier fails with an identifiable reasoning gap.

Observed this cycle: all remediation units required the highest tier because they crossed module boundaries (Android ↔ Firebase ↔ Worker ↔ platform). Verification-only work ran on the light tier and produced no generation risk.
