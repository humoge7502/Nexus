# Security Validation — 2027-01-02

Scope: static/unit-level validation actually executed on branch `audit/baseline-2027-01-02`. No penetration test, dynamic scan, or external-system testing was performed.

## Controls verified by tests (executed)

| Control | Test | Result |
|---|---|---|
| No CORS wildcard by default; `ALLOWED_ORIGINS` honored | `platform/test/security_phase1.test.mjs` | pass |
| CSP + `nosniff` + `DENY` + `no-referrer` headers | same | pass |
| Request body cap → 413 | same | pass |
| Email endpoints 501 when unconfigured; no address echo | same | pass |
| Per-email login backoff after 5 failures → 429 | same | pass |
| Consent withdrawal redacts shortlisted candidate PII | same | pass |
| RS256 Firebase ID token verification (valid, wrong aud, wrong iss, expired, unknown key, bad signature, malformed) | `platform/test/auth_bridge.test.mjs` | pass |
| Cross-tenant evidence verify/revoke denied | `platform/test/coverage.test.mjs` | pass |
| Cross-tenant analytics/students/cohorts/reports/milestones denied | `platform/test/routes_extended.test.mjs` | pass |
| Employer shortlist requires consent; tenant scoped | `routes_extended.test.mjs` | pass |
| Billing webhooks fail closed without a valid HMAC signature; idempotent; forgery rejected | `coverage.test.mjs` | pass |
| AI input injection refusal, output forbidden-claim gate, citation verification, conversation ownership | `platform/test/ai_chat_guards.test.mjs` | pass |
| Career memory admission default-deny (no silent persistence) | `core/data/.../CareerMemoryManagerTest.kt` | pass |
| Release APK secret scan / Firebase rules assertions | CI workflow config + backend tests | configured; rules emulator suite not run here |
| Static secret scan (`gitleaks`) | baseline recorded 2 false positives, no allowlist yet (E-08 open) | recorded |
| Scraper `bandit` B324 | fixed via `usedforsecurity=False` | pytest 9/9 pass |

## Findings still open

- In-memory per-email login backoff is per-process (not distributed).
- Durable `rate_limits` table introduced; single-process SQLite only.
- Worker quota for `deepResearchFn` is per-isolate until KV/Durable Objects are bound.
- App Check / Play Integrity not enabled (owner console action O-03).
- `gitleaks` allowlist (E-08) not yet added; currently 2 false positives cause a non-zero exit if wired as a gate.
- No browser or dynamic security scan; no third-party penetration test.

## Honesty

Nothing in this document claims a security certification, external audit, or production-hardening completeness.
