# Remediation Report — 2027-01-02

Branch `audit/baseline-2027-01-02`; every item below is committed and verified by a command run this session.

## Commits

| SHA | Title | Summary |
|---|---|---|
| `4f44c56` | docs(audit): correct Stage A baseline | 8 audit docs + mission board |
| `07317d3` | fix(security,ci): clear detekt, fix research tests, SHA-1 non-security | E-01, E-02, S-09 |
| `5b30eef` | fix(security): Phase 1 platform hardening | E-10…E-16, E-12 |
| `9885c03` | feat(platform,backend): E-30, E-32, E-33 | Firebase bridge, AI parity test, dedupe endpoint |

## What changed, per file

- `scripts/backend/main.py` — `hashlib.sha1(..., usedforsecurity=False)` with comment explaining the identifier is a non-security dedupe key.
- `feature/ai/.../AIChatViewModel.kt` — removed unused `careerMemoryManager` constructor parameter and dead `convIdForMemory`; removed import.
- `feature/ai/.../SystemPromptBuilder.kt` — wrapped the long instruction line under detekt's max length.
- `build.gradle.kts` — split the coverage-gate exception string so detekt passes.
- `feature/ai/src/test/.../AIChatViewModelTest.kt` — updated constructor call to match.
- `backend/functions/test/research.test.js` — corrected assertions to the real `validateSources` contract (4 titled entries kept, invalid URLs stripped, capped at 6, explicit parse errors); wired into `package.json#scripts.test`.
- `platform/src/server.mjs` — CORS default `''` + `ALLOWED_ORIGINS` support + production boot failure; CSP header; 413 body cap (256 KiB, 1 MiB for import); per-email login backoff (5 failures → escalating 429); consent upsert with withdrawal redaction; shortlisted candidate PII redaction; email endpoints 501 without provider and no address echo; `/api/auth/firebase-exchange`; `/api/opportunities/duplicates` (placed before `:id` route).
- `platform/src/ai-governance.mjs` — durable SQLite-backed rate limiter (falls back to memory if table missing).
- `platform/db/schema.sql` — new `rate_limits(key, bucket, count)` table.
- `platform/src/firebase-auth.mjs` (new) — zero-dep RS256 Firebase ID-token verification against Google JWK endpoint, with injectable `fetchImpl` for tests and TTL cache.
- `sagitta-ai/src/index.ts` — server-side per-isolate quota guard on `handleDeepResearch` (matching the existing quota on proxy/stream; global KV/Durable-Object enforcement remains a documented limitation).

## Tests added

- `platform/test/security_phase1.test.mjs` — 6 tests (headers/no-wildcard, ALLOWED_ORIGINS, 413, 501 no-echo, login backoff 429, consent withdrawal redaction).
- `platform/test/auth_bridge.test.mjs` — 2 tests (valid token verify; wrong aud/iss/expired/unknown-key/bad-signature/malformed rejections).
- `platform/test/graph_dedupe.test.mjs` — 2 tests (near-duplicate detection; HTTP duplicates endpoint).
- `backend/functions/test/ai_parity.test.js` — 2 tests (both backends have single-model allowlist, worker route coverage).

## Test results after remediation

- Platform: **32/32 pass** (`cd platform && npm test`)
- Backend: **35/35 pass** (`cd backend/functions && npm test`)
- Scraper: **9/9 pass** (`cd scripts/backend && python -m pytest -q`)
- Web: **24/24 pass** (`cd web && npm test`)
- Feed pipeline: **24/24 pass** (`cd feed-pipeline && node --test`)
- Gradle JVM + audit: **65 suites / 437 tests / 0 fail**
- detekt: **exit 0**

## Not remediated (recorded, not hidden)

See `docs/audit/MASTER_EXECUTION_PLAN.md` for the full remaining list (E-03…E-08, E-20…E-23, E-31, E-34, E-35, E-40…E-43) and owner-gated O-01…O-08.
