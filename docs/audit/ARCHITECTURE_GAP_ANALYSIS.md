# Architecture Gap Analysis

**Baseline:** see `docs/audit/BASELINE.md` (branch `feat/sagitta-platform-web-expansion` @ `eb16044`, 2027-01-02).
**Scope:** how the system is actually wired today versus the target shape in `docs/MASTER_ARCHITECTURE.md` §2. Every finding has a file:line, severity, root cause, fix, regression test, owner and dependency.

Severity scale: **Critical** (data loss / breach / cannot ship) · **High** (breaks a stated invariant or blocks a milestone) · **Medium** (maintainability / drift risk) · **Low** (polish).

---

## A. System as built (measured)

```
Android (Kotlin 2.1.21, Compose, Hilt, Room v11)  ──► Firebase Auth + Firestore + Functions(TS)
                                                    └──► Cloudflare Worker sagitta-ai (twin AI contracts)
feed-pipeline (Node ESM)  ──► feed/opportunities.json ──► app/src/main/assets/opportunities_seed.json
scripts/backend (FastAPI) ──► scrapes sources (API-key gated, Cloud Run target)
ml/placement_readiness    ──► synthetic 24k cohort ──► exported Kotlin model
platform/                 ──► SQLite (45 tables) + 68 routes, zero-dep Node 22+
web/                      ──► 14 static pages + 4 consoles that call platform/ only
```

Three backends implement overlapping concerns and **no identity or data path joins them**:

| Path | Identity | Datastore | Serves |
|---|---|---|---|
| Android | Firebase ID token | Room v11 + Firestore | students (app) |
| `backend/functions` | Firebase ID token (callable auth) | Firestore | AI, feed, cohort |
| `sagitta-ai` (Worker) | Firebase RS256 verify | per-isolate `Map` | AI (Blaze-free) |
| `platform/` | own scrypt users + opaque session tokens | SQLite | web consoles, B2B |
| `scripts/backend` | shared `NEXUS_API_KEY` | Firestore | ingestion |

---

## A-01 — No identity bridge: Android and `platform/` cannot share a user
- **Severity:** Critical
- **Evidence:** `platform/src/auth.mjs:62-80` (own session table, `hashToken`), `backend/functions/src/middleware/auth.ts:9-17` (Firebase `context.auth.uid`), `core/network/…/AuthInterceptor.kt:38-46` (Bearer Firebase token, trusted hosts only). No code path exchanges a Firebase ID token for a `platform` session.
- **Root cause:** the two halves were built on different identity systems and never joined.
- **Proposed fix:** add `POST /api/auth/firebase-exchange` to `platform/src/server.mjs` that verifies an RS256 Firebase ID token (reuse the `sagitta-ai/src/index.ts:130-160` JWK-cache logic; no Firebase Admin SDK, so `platform/` stays zero-dependency) and creates/returns a `platform` session keyed by `uid`. Gate with a `FIREBASE_PROJECT_ID` env var and fail closed when unset.
- **Regression test:** new `platform/test/auth_bridge.test.mjs` — valid token → session; expired/bad signature → 401; unset project → 503; unknown uid → provisioned as `student`.
- **Owner:** platform + Android.
- **Dependencies:** none (pure code). Blocks A-02, A-05.

## A-02 — Android never calls `platform/`; student data lives in two unconnected stores
- **Severity:** Critical
- **Evidence:** `core/network/src/main/kotlin/com/nexus/network/api/AuthInterceptor.kt:27-34` trusted-host allowlist contains `api.nexus.app`, `api.nexusapp.in`, `localhost`, `127.0.0.1` and two `cloudfunctions.net` hosts; no `platform` base URL exists anywhere in `core/network`. `platform/` tables (`evidence`, `applications`, `readiness_evaluations`) have no Android writer.
- **Root cause:** `platform/` was scoped to web only (`docs/MASTER_ARCHITECTURE.md` §2 "Boundary rule").
- **Proposed fix:** after A-01, add a `PlatformApi` Retrofit service and a `PlatformTokenProvider` that exchanges the Firebase token once and caches the session; mirror writes from the existing Room repositories.
- **Regression test:** `AuthInterceptorTest` addition — the platform host receives a Bearer session token, never the Firebase JWT; plus a fake-server round-trip test.
- **Owner:** Android.
- **Dependencies:** A-01.

## A-03 — Two AI backends with drifting contracts
- **Severity:** Medium
- **Evidence:** `backend/functions/src/index.ts:18-26` (`proxyAI`, `streamAI`, `deepResearchFn`, `leetcodeStats`) and `sagitta-ai/src/index.ts:766-777` (the same four routes). `AIStreamClient.kt:70,101-103` already sends no model unless a caller passes one (server-owned allowlist), but `backend/functions/src/ai/research.ts:37` pins `openai/gpt-4o-mini` while the Worker's single allowlist entry is `nvidia/nemotron-3-ultra-550b-a55b:free` (`sagitta-ai/src/index.ts:42-43`).
- **Root cause:** the Worker was written as a Blaze-free twin and then evolved separately.
- **Proposed fix:** pick one owner per route. Cheapest: make `deepResearchFn` available from the Worker with the same allowlist constant, and delete the duplicated prompt builders by importing a single shared module spec (or at minimum add a parity test asserting both files declare the same ALLOWED_MODELS set).
- **Regression test:** one `node --test` file that reads both sources and asserts identical route lists and identical allowlists.
- **Owner:** backend.
- **Dependencies:** none.

## A-04 — `platform/` rate limiter and quota are per-process, in-memory
- **Severity:** High
- **Evidence:** `platform/src/ai-governance.mjs:29-36` (`const buckets = new Map()`), `platform/src/server.mjs:395-402` (default `{ limit: 300, windowMs: 60000 }`, keyed on `req.socket.remoteAddress`). Reset on every restart, not shared across instances.
- **Root cause:** zero-dependency constraint.
- **Proposed fix:** move the bucket to a SQLite table (`rate_limits(key, window_start, count)`) with an atomic upsert; key on `x-forwarded-for` first hop when `TRUST_PROXY=1`.
- **Regression test:** `platform/test/rate_limit.test.mjs` — 2 instances sharing one DB file still enforce the limit; restart preserves the window.
- **Owner:** platform.
- **Dependencies:** none.

## A-05 — `platform/` has no bounded request body; the only content limit is a 300-req/min IP cap
- **Severity:** Medium
- **Evidence:** `platform/src/server.mjs:405-410` — `for await (const c of req) chunks.push(c); Buffer.concat(chunks)` with no size cap.
- **Root cause:** hand-rolled HTTP handler; no framework limit.
- **Proposed fix:** reject with 413 when accumulated length exceeds 256 KiB (and 1 MiB for `/api/institutions/:orgId/import`).
- **Regression test:** POST a 300 KiB body → 413; 200 KiB → accepted.
- **Owner:** platform.
- **Dependencies:** none.

## A-06 — Shared intelligence graph is helpers only, no store or query layer
- **Severity:** High
- **Evidence:** `platform/src/graph.mjs` exports `normalise`, `normalisedHash`, `jaccard`, `findDuplicates`, `dataQualityChecks`, `buildProvenance`, `consentAwareFilter` — none of them are called by any route. The only two `graph.` symbols actually invoked are `exportUserData` (`server.mjs:392`) and `propagateUserDeletion` (`server.mjs:393`).
- **Root cause:** scoped as P1-19 "NOT STARTED".
- **Proposed fix:** add `GET /api/graph/dedupe` (admin-only) and enforce `buildProvenance` inside `evidence.createEvidence`; backfill an `opportunity_fingerprint` column.
- **Regression test:** duplicate-title insert returns the existing id; provenance fields non-empty on create.
- **Owner:** platform.
- **Dependencies:** none.

## A-07 — No retention/backup job for `audit_events` or the SQLite file
- **Severity:** High
- **Evidence:** `platform/db/schema.sql:167-171` (`audit_events` grows unbounded), `docs/KNOWN_LIMITATIONS.md` L14, no `scripts/` entry for backup.
- **Root cause:** not built.
- **Proposed fix:** `platform/src/retention.mjs` with a `pruneAuditEvents(db, olderThanDays)` + `scripts/backup_platform.sh` (SQLite `.backup`). Wire as a scheduled CI job or cron.
- **Regression test:** insert 100 events, prune at 30 days → only recent remain.
- **Owner:** platform/ops.
- **Dependencies:** none.

## A-08 — `checks` CI path for `platform/` and `web/` is guarded by `hashFiles`, so it silently skips
- **Severity:** Medium
- **Evidence:** `.github/workflows/ci.yml` platform/web/docs jobs and `platform-web-ci.yml` lines 46, 59, 69 all carry `if: hashFiles(...) != ''`.
- **Root cause:** guard added so Dependabot PRs into `master` (which lacks `platform/`) do not fail.
- **Proposed fix:** keep the guard until `platform/` is merged, then drop it and add `platform`/`web` to a required-check list.
- **Regression test:** CI run on a PR touching `platform/` must show the job as executed, not skipped.
- **Owner:** platform.
- **Dependencies:** merge of this branch to `master`.

## A-09 — Room is at v11 while every doc says v10
- **Severity:** Medium
- **Evidence:** `core/database/src/main/kotlin/com/nexus/database/NexusDatabase.kt:89` `version = 11`; `core/database/schemas/11.json` exists; `…/migration/MigrationRegistry.kt:13,27` registers `MIGRATION_10_11`. `README.md:49,73,108`, `docs/MASTER_ARCHITECTURE.md:9` say v10, and `DEPLOYMENT.md:3` says "Room migrations registered (v1→v8)" — three different claims.
- **Root cause:** doc not updated with the schema bump.
- **Proposed fix:** correct the docs; confirm `12.json` is **not** needed.
- **Regression test:** none needed (doc fix); evaluate `MigrationTest` covers 1→11.
- **Owner:** docs + database.
- **Dependencies:** none.

## A-10 — Two doc ecosystems describe the same repo
- **Severity:** Medium
- **Evidence:** `docs/EXECUTION_TRACKER.md` / `EXECUTION_LOG.md` / `MASTER_MISSION.md` (Android lane) vs `docs/MASTER_IMPLEMENTATION_TRACKER.md` / `AUTONOMOUS_EXECUTION_LOG.md` / `VERIFICATION_EVIDENCE.md` (platform lane). Both claim authority; both were edited from different commit bases; the branch reverted four `master` facts (`docs/audit/BASELINE.md` §4).
- **Root cause:** two concurrent lanes sharing one working tree.
- **Proposed fix:** declare `docs/audit/BASELINE.md` the single measured source of truth and make every other status doc link to it instead of restating counts.
- **Regression test:** `bash .github/scripts/check-required-docs.sh` can grow a check that no doc contains the literal `436 tests` outside `BASELINE.md` (or a dated appendix).
- **Owner:** docs.
- **Dependencies:** none.

---

## Gap roll-up

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | A-01, A-02 |
| High | 3 | A-04, A-06, A-07 |
| Medium | 5 | A-03, A-05, A-08, A-09, A-10 |
| Low | 0 | — |

## Ordered execution
1. A-09 and A-10 (docs only, zero risk, unblocks trust in every number).
2. A-03 parity test, A-05 body cap, A-04 durable limiter — small, self-contained, each with a new test.
3. A-01 identity bridge, then A-02 Android integration.
4. A-06 graph enforcement and A-07 retention/backup.
5. A-08 only after merge.
