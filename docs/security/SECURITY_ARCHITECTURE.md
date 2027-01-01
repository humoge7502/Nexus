# Sagitta — Security Architecture

**Status:** Draft, 2027-01-01. **Requires qualified legal/security review** before production or external compliance claims.
Sagitta is the product name; `Nexus` remains in code identifiers, packages, and Firebase project IDs.

## System Overview

| Layer | Technology | Auth | Key files |
|---|---|---|---|
| Android client | Kotlin / Jetpack Compose, Room, DataStore | Firebase Auth (Google/GitHub), encrypted token storage | `app/`, `core/`, `feature/`, `core/datastore/.../TokenCipher.kt` |
| Firebase Functions | TypeScript on Node 20 | Firebase ID token via `context.auth` / verified bearer | `backend/functions/src/` |
| Cloudflare Worker | TypeScript (`wrangler`) | RS256 verification against Google JWKs for `FIREBASE_PROJECT_ID` | `sagitta-ai/src/index.ts` |
| Platform API | Node ESM (`node:sqlite`), zero deps | Opaque bearer session token (SHA-256 hashed at rest) | `platform/src/server.mjs`, `auth.mjs` |
| Web apps | Static HTML/JS, zero deps | Same bearer token stored in `localStorage` | `web/public`, `web/student`, `web/institution`, `web/employer`, `web/admin` |
| Firestore / Storage | Rules | Firebase Auth claims / ownership | `backend/firestore.rules`, `backend/storage.rules` |
| Scraper API | FastAPI | `X-API-Key` (`NEXUS_API_KEY`) | `scripts/backend/main.py` |
| Feed pipeline | Node ESM | None (public sources) | `feed-pipeline/`, `feed/` |
| ML pipeline | Python (offline training) + pure Kotlin inference | N/A | `ml/placement_readiness/`, `core/domain/.../PlacementReadinessModel.kt` |

## Security Controls

| Control | Implementation | Verified how |
|---|---|---|
| Password hashing | `scryptSync(password, salt, 64)` with 16-byte random salt; `timingSafeEqual` verify | Platform tests (19/19 pass) |
| Session tokens | `randomBytes(32).toString('base64url')`; only SHA-256 hash stored (`sessions.token_hash`); 7-day TTL; revocable | Platform tests |
| RBAC | 13 roles, server-side `ROLE_PERMISSIONS` matrix + `requirePermission` on every permission-tagged route | Platform tests (auth + HTTP) |
| Tenant isolation | `assertSameTenant(actor, orgId)` on institution/employer routes; platform roles exempt | Platform tests (cross-tenant denial) |
| Evidence integrity | Versioned updates (`evidence_versions`), verifier role allowlist, self-verification blocked, revocation resets to `self_reported` confidence 0.2, audit events | Platform tests (`evidence_readiness.test.mjs`) |
| Employer candidate visibility | Requires `public_employer_optin` visibility **and** `employer_candidate_search` consent grant | Platform tests |
| Billing webhooks | HMAC-SHA256 over raw body, `timingSafeEqual`, **fail closed** when secret unset, `webhook_events` idempotency by `(provider, event_id)` | Platform tests |
| Android token storage | AES-256-GCM, Android Keystore (key never leaves), 12-byte IV, 128-bit tag, `enc:v1:` prefix, fails closed | Instrumentation test exists (`TokenCipherTest.kt`); **not re-run here** |
| Release secret hygiene | `OPENROUTER_API_KEY` empty in release; AI via proxy; CI gitleaks; APK secret scan; `allowBackup="false"` | CI config inspected; not re-executed |
| AI server-side controls | Firebase `proxyAI`/`streamAI`/`deepResearchFn`: model allowlist, token/message/prompt clamps, per-user daily quota (`reserveQuota`); Worker: JWT verify, single-model allowlist, role clamp | Functions unit tests 28/28 pass; Worker not executed live |
| Platform AI governance | Injection regexes, forbidden-claim refusal, schema validation, tool permission map, citation verify, offline deterministic coach fallback, rate limiter | Platform tests |
| Webhook headers | JSON responses set `nosniff`, `DENY`, `no-referrer`; `x-request-id` correlation | Inspected in `server.mjs` |
| Audit logging | `audit_events` written on auth registration, evidence lifecycle, verification/revocation, institution/employer/CRM/billing mutations | Inspected; tests assert portions |
| Public analytics hygiene | First-party `/api/analytics/events` allowlists event names and strips keys matching email/name/phone/token/password | Inspected; tested |
| Data subject endpoints | `GET /api/data/export`, `DELETE /api/account` (soft-delete + session revocation) | Platform tests |

## Data Flow Summary

| Path | Data | Protection |
|---|---|---|
| Android → Worker/Functions → OpenRouter | Chat prompts + optional student context | Server-held OpenRouter key, JWT verification, allowlist, quotas |
| Web → Platform API → SQLite | Accounts, evidence, readiness, applications, billing | TLS expected at deploy (not enforced locally), bearer auth, RBAC, tenant guard, audit |
| Payment provider → `/api/billing/webhooks/:provider` | Payment events | HMAC signature verification; fail closed |
| Scraper → Firestore / feed | Public opportunity data | API key on scraper endpoints; URL validation |
| Feed pipeline → `feed/opportunities.json` → APK assets | Public opportunities | Quality gates, URL verification, bounded per-company roles |

## Known Weaknesses (from code inspection)

| Weakness | Impact | Source |
|---|---|---|
| In-memory rate limiter (`Map` per process) | Weak brute-force/DoS protection behind proxy or multi-instance | `platform/src/ai-governance.mjs` |
| CORS defaults to `*`; no explicit origin config shown | Cross-origin exposure of a local/test deployment | `platform/src/server.mjs` |
| Web bearer token in `localStorage` | XSS can exfiltrate token | `web/shared/api.js` |
| No App Check / Play Integrity | Scripted abuse of AI endpoints | Firebase/Worker AI paths |
| Worker has no server-side daily quota | Cost bounded only by OpenRouter free-tier account cap | `sagitta-ai/src/index.ts` |
| SQLite single file, no backup | Total data loss on disk failure | `platform/src/db.mjs` |
| No MFA, no SSO/SAML | Account takeovers are single-factor | Platform auth |
| Two AI backends implementing same contracts | Security drift risk | `backend/functions` vs `sagitta-ai` |

## Not Verified in This Pass

- No live penetration test, load test, or dependency CVE scan.
- No Firebase emulator rule execution; rules were statically inspected only.
- No Android Gradle build, instrumentation, or release APK scan executed here.
- No browser-level verification of web apps (DOM/a11y/visual).
- Compliance status: **not assessed**. DPDP Act 2023 and GDPR require qualified review.
