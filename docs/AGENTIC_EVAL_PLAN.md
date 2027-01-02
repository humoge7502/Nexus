# Sagitta — Agentic Engineering Plan

Operating model for agent-executed engineering on this repository.
Authority: `agentic-engineering` skill (eval-first execution, decomposition, cost-aware routing).

**Baseline captured:** 2027-01-02 · commit `495b2e0` · branch `feat/sagitta-platform-web-expansion`

---

## 1. Completion criteria (defined before execution)

A work unit is complete only when all four hold:

1. The capability eval for that unit passes (new behaviour proven).
2. The regression eval set still passes (nothing previously green broke).
3. The change is committed on a branch and CI is green for that branch.
4. `docs/VERIFICATION_EVIDENCE.md` records the exact command and observed result.

Documentation alone never satisfies a unit. "It compiles" never satisfies a unit.

---

## 2. Capability evals (must prove)

| ID | Capability | Eval command | Threshold |
|---|---|---|---|
| CAP-01 | Platform API: auth, RBAC, tenant isolation, evidence workflow, readiness, billing, CRM, data rights | `cd platform && npm test` | all pass, 0 fail |
| CAP-02 | AI safety: injection refusal, forbidden-claim refusal, structured output, citation verification, bounded conversation history with actor ownership | `cd platform && npm test` (`ai_chat_guards.test.mjs`) | all pass |
| CAP-03 | Web apps: static structure/a11y audit, API route contract match, in-process E2E flows | `cd web && npm test` | all pass, 0 fail |
| CAP-04 | Android AI contract: client omits model (server owns allowlist); SSE parse of delta/usage/error/DONE | `./gradlew.bat :core:network:testDebugUnitTest` | all pass |
| CAP-05 | Explainable readiness: deterministic, versioned, dimension explanations, missingInformation, whyChanged | `./gradlew.bat :core:domain:testDebugUnitTest` + platform readiness tests | all pass |
| CAP-06 | Career memory admission default-deny; no silent persistence | `./gradlew.bat :core:data:testDebugUnitTest` | all pass |
| CAP-07 | Backend AI proxy/stream validation, quota clamp, research structured-parse + source URL validation | `cd backend/functions && npm run build && npm test` | all pass, `tsc` exit 0 |
| CAP-08 | Opportunity feed derivation correctness (skills, stipend, remote, role vs company blurb) | `cd feed-pipeline && node --test` | all pass |
| CAP-09 | Scraper auth fail-closed, input validation, URL sanitisation | `cd scripts/backend && python -m pytest -q` | all pass |

## 3. Regression evals (must not break)

| ID | Suite | Command | Baseline |
|---|---|---|---|
| REG-01 | Platform | `cd platform && npm test` | 22 pass / 0 fail |
| REG-02 | Backend functions | `cd backend/functions && npm test` | 28 pass / 0 fail |
| REG-03 | Web | `cd web && npm test` | 24 pass / 0 fail |
| REG-04 | Feed pipeline | `cd feed-pipeline && node --test` | 24 pass / 0 fail |
| REG-05 | Scraper | `cd scripts/backend && python -m pytest -q` | 9 pass / 0 fail |
| REG-06 | Kotlin targeted (`domain`,`data`,`network`,`feature:ai`) | `./gradlew.bat :core:domain:testDebugUnitTest :core:data:testDebugUnitTest :core:network:testDebugUnitTest :feature:ai:testDebugUnitTest` | 42 suites / 274 tests / 0 fail |
| REG-07 | Kotlin full JVM + audit modules | `./gradlew.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` | 65 suites / 436 tests / 0 fail |
| REG-08 | CI (`platform-web-ci.yml`) | GitHub Actions on branch head | success (run `53258337107`, head `495b2e0`) |

Any unit that lowers a regression number is rejected, not adjusted. Assertions are never weakened to obtain green.

---

## 4. Task decomposition (15-minute unit rule)

Each unit: independently verifiable, single dominant risk, explicit done condition.

| Unit | Scope | Dominant risk | Done condition |
|---|---|---|---|
| U-01 | AI model contract alignment (client omits model; per-backend allowlist documented) | silent 400 in release | CAP-04 + CAP-07 green |
| U-02 | Memory admission default-deny + retrieval scoping | memory poisoning | CAP-06 green |
| U-03 | Answer shaping: truncation surfaced, not silent | user sees different text than stored | CAP-05 green |
| U-04 | Platform AI route policy gates (input/output/citations/history ownership) | cross-user data leak | CAP-02 green |
| U-05 | Research pipeline: explicit degraded state, URL validation, isolated follow-up pass | false success on malformed model output | CAP-07 green |
| U-06 | Worker AI: server-side quota, SSE error normalisation | unbounded cost / opaque failures | `sagitta-ai` review + CAP-07 contract parity |
| U-07 | Worker/Firebase contract parity tests | drift between two AI backends | CAP-07 green, parity assertions present |
| U-08 | Identity bridge Firebase ↔ platform sessions | split user identity, duplicate data | new CAP, guarded by tenant tests |
| U-09 | Distributed rate limiting (replace in-memory) | brute force behind proxy | new CAP, regression REG-01 |
| U-10 | Postgres migration path from SQLite | data loss / lock-in | new CAP + migration test |
| U-11 | Browser-based visual/a11y pass on `web/` | design quality unproven | screenshots inspected + a11y checks |
| U-12 | Deployment pipeline (staging then prod) | irreversible prod change | CI deploy job + rollback documented |

Units U-01…U-05 are **done** this cycle. U-06 partially done (quota + error normalisation implemented; global KV/Durable Object enforcement remains). U-07…U-12 remain open and are tracked in `docs/MASTER_IMPLEMENTATION_TRACKER.md`.

---

## 5. Model routing

| Task shape | Tier | Rationale |
|---|---|---|
| Rename, boilerplate, narrow single-file edit, doc append | light/fast tier | cheap, low reasoning load |
| Feature within one module, test authoring, refactor | standard tier | implementation with local invariants |
| Cross-module contract change (e.g. AI model allowlist across Android + Firebase + Worker), root-cause analysis, security invariants | highest tier | multi-file invariants, failure attribution |
| Verification-only (run suites, read results) | light/fast tier | no generation risk |

Escalate only after a lower tier fails with an identifiable reasoning gap — not on retry count alone.

---

## 6. Cost ledger (per unit)

Recorded fields: model tier · token estimate · retries · wall-clock · outcome.

| Unit | Tier | Retries | Wall-clock (obs.) | Outcome |
|---|---|---|---|---|
| U-01 model contract | highest | 0 | ~15 min | green |
| U-02 memory admission | highest | 0 | ~20 min | green |
| U-03 answer shaping | highest | 0 | ~15 min | green |
| U-04 platform policy gates | highest | 1 (test fixture brace) | ~25 min | green |
| U-05 research pipeline | highest | 2 (parse fixtures) | ~30 min | green |
| U-06 worker quota/SSE | highest | 0 | ~20 min | partial |
| Baseline eval sweep | light | 0 | ~6 min | green |

Observed failure signatures this cycle, kept as regression knowledge:

- `node --test <dir>/` fails on Node 22 (directory args accepted only on 23+) → always pass quoted globs in CI, never rely on local Node 26 behaviour.
- `parseJsonBlock` fixtures must contain a brace pair; `"{broken"` classifies as `missing_json_object`, not `invalid_json` — test the classifier's documented contract, not an assumption.
- MockWebServer-derived URLs on Windows can reverse-resolve away from `localhost`; build test URLs explicitly.

---

## 7. Review focus for agent-generated code

Review effort goes to invariants and rollout risk, in this order:

1. Tenant/actor ownership on every resource read and write.
2. Auth assumptions at the boundary (token verification, quota reservation before spend).
3. Error boundaries: does a failure surface honestly, or degrade into a plausible-looking success?
4. Hidden coupling: client-side constants duplicating server contracts.
5. Rollout risk: schema/migration safety, default-deny vs default-allow.

Style-only disagreements are out of scope where `detekt`/lint already enforce the rule.

---

## 8. Session strategy

- Keep one session for tightly coupled units (U-01…U-05 were coupled through the AI contract and were executed together).
- Start a fresh session after a phase transition (e.g. moving from AI remediation to the Postgres migration).
- Compact after a milestone, not mid-debug; a failed run keeps its log and its failure signature in section 6.
