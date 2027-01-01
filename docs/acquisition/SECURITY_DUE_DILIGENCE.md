# Security Due Diligence

**Status:** Internal security readiness summary. **No certification (ISO 27001, SOC 2, etc.) is held or claimed.** Based on repository inspection and test runs; no penetration test or vulnerability scan was performed in this session.

## 1. Existing controls (verified in code)

| Control | Implementation | Evidence |
|---|---|---|
| Password hashing | `scryptSync` with per-user 16-byte random salt, 64-byte key; constant-time compare (`timingSafeEqual`) (`platform/src/auth.mjs`) | Code + tests |
| Session tokens | 32 random bytes base64url; only SHA-256 hash stored in `sessions.token_hash`; 7-day TTL; revocable | Code + auth tests |
| Role-based access | 13 explicit roles + permission matrix; `requirePermission` on routes; self-registration blocked for privileged roles | `platform/src/auth.mjs`, `server.mjs` |
| Tenant isolation | `assertSameTenant` on institution analytics, cohorts, imports, interventions, evidence verify, employer shortlists/outcomes; cross-tenant tested | tests |
| Webhook verification | HMAC-SHA256 over raw body; fail closed if secret absent; timing-safe compare; idempotency via `UNIQUE(provider, event_id)`; all providers incl. `demo` require valid signature | `billing.mjs` + tests |
| No raw card data | `payments` stores provider refs, `amount_minor`, optional `card_last4` only; no PAN/CVV columns | `schema.sql` |
| Consent enforcement | Employer candidate search requires `profiles.visibility='public_employer_optin'` AND `consents.purpose='employer_candidate_search'` granted | `evidence.hasEmployerSearchConsent`, tests |
| Self-verification blocked | Verifier cannot verify own evidence; role allowlist | `evidence.mjs` |
| Audit trail | `audit_events` on register, evidence CRUD/verify/revoke, institution import/interventions, employer search/shortlist/outcome, billing checkout/webhook, public enquiry | code |
| Soft delete / erasure | `deleted_at` + `retention_until` (30 days); account deletion revokes sessions, soft-deletes profile/evidence/applications | `graph.mjs`, tests |
| PII stripping in analytics | `POST /api/analytics/events` drops keys matching `email|name|phone|token|password` and over-long strings | `server.mjs` |
| Rate limiting | Token bucket per socket IP (default 300/60s) | `ai-governance.createRateLimiter` |
| Response security headers | `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer`, request-id | `server.mjs` |
| Android secrets | `OPENROUTER_API_KEY` debug-only; release via backend proxy; Keystore AES-256-GCM token cipher; release-APK secret assertion in CI | `SECURITY.md`, README |
| Firestore rules | Owner-only profiles; server-guarded XP/Pro; opt-in leaderboard schema allowlist; emulator tests (13/13 claimed) | `SECURITY.md`, `backend/firestore.rules` |

## 2. Residual risks and gaps (fix before production / disclose to buyer)

| # | Risk | Severity | Status | Recommended fix |
|---|---|---|---|---|
| S1 | CORS defaults to `*` | High for prod | open | Pass explicit origin allowlist to `createApp` |
| S2 | Rate limiter in-memory per process | High for prod | open | Persist in Redis/SQLite or edge layer |
| S3 | Web stores Bearer token in `localStorage`; no CSRF/origin check | High | open | httpOnly cookie or strict CSP + short TTL |
| S4 | No CSP header | Medium | open | Add CSP for web pages |
| S5 | SQLite single file, no backup/restore job | High | open | Scheduled backup, restore drill, retention policy |
| S6 | No incident *runbook has been reviewed or owned*; a draft exists at `docs/security/INCIDENT_RESPONSE_PLAN.md` (no on-call owner, legal review pending) | Medium | draft only | Assign owner, review plan, add breach-notification steps + DPDP check |
| S7 | `local.properties` and `.gradle-test-run.log`, `detekt-cli-*.jar` present in working tree | Medium | repo hygiene | Confirm never committed / scrub before delivery |
| S8 | Firebase client API key restriction by package+SHA-256 unverified | Medium | open | Restrict in Cloud Console |
| S9 | App Check not enforced (Play Integrity) | Medium | open | Enable for AI proxy |
| S10 | `android:allowBackup` risk | Medium | open | Set allowBackup false or scoped extraction rules |
| S11 | 39 open Dependabot PRs; no automatic patch policy for Android/backend | Medium | open | Triage vulnerabilities, enable auto-updates |
| S12 | No penetration test, SAST beyond detekt, or dependency CVE scan in latest pass | Medium | not performed | Commission lightweight pentest / `npm audit`/OSV report |
| S13 | Two AI backends duplicated; worker quota client-side only | Medium | open | Consolidate and enforce server-side quota |
| S14 | No SSO for enterprise customers | Medium | roadmap | not a vulnerability but blocks enterprise security review |
| S15 | `auditor`/`read_only_analyst` can read `platform.analytics` across tenants by design | Low | documented | Confirm acceptable model |
| S16 | No encryption at rest for SQLite beyond OS/disk | Medium | open | Disk encryption, secure key management |
| S17 | Logging of errors (`console.error` JSON) — check for PII in logs | Low | unverified | Log review + redaction policy |

## 3. Testing evidence

| Test | Result | Reproduced |
|---|---|---|
| Platform unit/API suite (incl. billing fail-closed, tenant isolation, consent, webhook idempotency) | 19/19 pass | ✅ this session |
| Web suite (static audit, API contract, HTML escaping) | 24/24 pass | ✅ this session |
| Android JVM (incl. TokenCipher tests per README) | 436/436 documented | ❌ not run this session |
| Android instrumentation (Room, TokenCipher 4/4, Compose UI) | documented | ❌ not run |
| Firebase rules/emulator | 13/13, 10/10 documented | ❌ not run |
| Pentest / vulnerability scan | **none** | ❌ never performed |

## 4. Data protection summary

- No payment card data stored (provider-hosted checkout is not yet wired; schemas reserve only last4 display).
- Student PII in `platform`: email, full name, optional profile fields (phone, linkedin, city). Candidate exposure gated by explicit consent + opt-in visibility.
- Retention: soft-delete with `retention_until` = +30 days; hard-delete/backup purge not implemented.
- AI: messages stored in `ai_messages`; disclosure about upstream provider retention exists in privacy policy; no DPIA.

## 5. Buyer diligence artefacts still missing

- Security policy signed off by owner post-hardening.
- Penetration test / vulnerability assessment report.
- Incident response runbook and notification workflow.
- Backup/DR documentation and restore evidence.
- Secrets inventory and rotation schedule.
- Vendor/processor list (hosting, AI provider, Firebase, email — none configured for live). 
- Subprocessor agreements / DPAs.

## 6. Honest bottom line

The codebase is security-conscious for a prototype — fail-closed webhooks, hashed tokens, tenant isolation, consent enforcement, no raw cards — but it is **not production-hardened**. It holds zero certifications and has never been penetration tested. Any buyer must assume remediation work for S1–S13.
