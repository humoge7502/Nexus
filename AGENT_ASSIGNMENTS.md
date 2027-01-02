# Agent Assignments

**Created:** 2027-01-02 · **Baseline:** `docs/audit/BASELINE.md`

Each row is a work lane with a single owner role and the files it may touch. Items not listed here are unassigned and must not be started.

| Lane | Owner role | Scope (files) | Owns items | Must NOT touch |
|---|---|---|---|---|
| A — AI / Kotlin feature | Android AI | `feature/ai/**` | E-01 (detekt red on `AIChatViewModel.kt`, `SystemPromptBuilder.kt`) | `core/**`, `platform/**` |
| B — Backend Functions | Backend TS | `backend/functions/**` | E-02 (research test), E-12 (Worker deep-research quota, `sagitta-ai/**`), E-20 (emulator suites), E-32 (AI parity) | `platform/**`, `feature/**` |
| C — Platform API | Platform Node | `platform/**` | E-10, E-11, E-13, E-14, E-15, E-16, E-30, E-33, E-34, E-40 (code half), E-41 | `web/**`, `backend/**` |
| D — Web apps | Web | `web/**` | E-21 (browser smoke), E-42 (pricing copy + mirror test), E-40 (banner) | `platform/**` |
| E — Android breadth | Android | `feature/**/src/androidTest`, `core/**` | E-22 (5 Compose UI suites), E-31 (PlatformApi, depends E-30), E-35 (paging) | `backend/**` |
| F — CI & tooling | CI | `.github/workflows/**`, `scripts/**`, `audit-*`, `phase-analyzers` | E-03, E-06, E-23, E-04 (`scripts/count_jvm_tests.py`), E-07 (bandit CI gate), E-08 (gitleaks allowlist) | application code |
| G — Docs & reconciliation | Docs | `README.md`, `TESTING.md`, `docs/**` | E-04 (doc counts), E-05 (restore `master` facts), P-04/P-05 docs | code (except doc-only strings) |
| H — Owner / external | Owner | console, keys, accounts | O-01 … O-08 in `BLOCKERS.md` | — |

## Concurrency rules
- Lane C and Lane D both need the pricing mirror test (E-42): D writes it, C reviews.
- Lane B and Lane E both touch AI request contracts: B owns `ALLOWED_MODELS`, E must not hardcode a model in the client (`AIStreamClient.kt:70` already omits it).
- Lane F is the only lane that may edit `config/detekt/baseline.xml`.
- Nobody edits `docs/EXECUTION_TRACKER.md` on this branch while it carries uncommitted peer edits — use `docs/audit/EXECUTION_TRACKER.md`.

## Handoff protocol
1. Commit on a branch named for the item (`fix/E-01-detekt-ai` etc.), explicit paths.
2. Append the exact command + result to `docs/audit/EXECUTION_LOG.md`.
3. Flip the row in `docs/audit/EXECUTION_TRACKER.md` to `VERIFIED` with the commit SHA.
4. If the result differs from `docs/audit/BASELINE.md`, update `BASELINE.md` in the same commit.
