# Sagitta — Threat Model

**Status:** Draft, 2027-01-01. **Requires qualified legal/security review** before production launch or external claims.
Product name is Sagitta; code identifiers use historical `Nexus`.

## Scope

| Component | Location | Notes |
|---|---|---|
| Android app | `app/`, `core/`, `feature/` | Kotlin/Compose, Firebase Auth, Room, DataStore |
| Firebase Functions (TS) | `backend/functions` | 28/28 unit tests; `tsc` clean (not re-run in doc pass) |
| Firestore / Storage rules | `backend/firestore.rules`, `backend/storage.rules` | Rules inspected statically only |
| Cloudflare Worker | `sagitta-ai/src/index.ts` | RS256 Firebase JWT verify, single-model allowlist |
| Platform API | `platform/src/server.mjs` | Zero-dependency Node + `node:sqlite`, 13 roles, 19/19 tests |
| Web apps | `web/` | 13 public pages + student/institution/employer/admin consoles, 24/24 tests |
| FastAPI scraper | `scripts/backend` | API-key gated, 9/9 pytest |
| Feed pipeline | `feed-pipeline` | 24/24 tests; publishes `feed/opportunities.json` |

## Assets

| Asset | Sensitivity | Where |
|---|---|---|
| Student PII (email, name, profile) | High | SQLite `users`, `profiles`; Firebase `users/{uid}` |
| Evidence & verification records | High | `evidence`, `evidence_versions`, `credentials` |
| Readiness evaluations / AI conversations | Medium-High | `readiness_evaluations`, `ai_conversations`, `ai_messages` |
| Employer shortlists & hiring outcomes | High | `employer_shortlists`, `hiring_outcomes` |
| Billing / payment events | High | `subscriptions`, `payments`, `invoices`, `webhook_events` |
| Session tokens / Firebase ID tokens | Critical | SHA-256 hash at rest (`sessions.token_hash`); Android AES-256-GCM Keystore |
| Secrets (OpenRouter, webhook HMAC, OAuth, keystore) | Critical | Env vars / Cloudflare Worker secrets / `local.properties` (gitignored) |
| Audit trail | Medium | `audit_events` (append-only by convention, not enforced by DB) |

## Threat Actors

| Actor | Motivation | Capability |
|---|---|---|
| Anonymous internet | Scraping, credential stuffing, spam enquiries | Low-Medium |
| Authenticated student (malicious) | Self-escalation, fake evidence, prompt injection | Medium |
| Cross-tenant institution/employer user | View another tenant's students/outcomes | Medium |
| Compromised client device | Extract token, tamper requests | Medium |
| Malicious webhook sender | Forge payment success | Medium |
| Insider / operator | Privileged data access | High |
| Supply chain | Compromised dependency / secret | High |

## Threat Register

| ID | Threat | Likelihood | Impact | Mitigations present | Residual / gap |
|---|---|---|---|---|---|
| T1 | Cross-tenant IDOR on institution/employer routes | Medium | High | `assertSameTenant` on analytics, cohorts, import, interventions, students, reports; employer org scoping; tests cover denial | Platform routes not all individually unit-tested; no pen-test |
| T2 | RBAC bypass / privilege escalation | Medium | High | 13-role permission matrix server-side; self-register limited to `student/recruiter/company_admin` | `platform_owner` has `*`; no MFA; no separation-of-duties |
| T3 | Credential stuffing / brute force login | High | Medium | scrypt + timing-safe verify; opaque 32-byte session tokens SHA-256 hashed | **Rate limiter is in-memory** (`Map` per process, keyed by socket address); spoofable behind proxy |
| T4 | Session token theft via XSS | Medium | High | `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: no-referrer`; web escapes rendered output | Web stores Bearer token in `localStorage`; no CSP/CSRF origin check documented |
| T5 | Forgery of billing webhooks | Medium | High | HMAC-SHA256 over raw body, `timingSafeEqual`, fail-closed when secret unset; eventId idempotency | No live Razorpay/Stripe keys; no replay-window timestamp check |
| T6 | Prompt injection / forbidden claims via AI coach | Medium | Medium | `detectPromptInjection`, `checkPolicyResponse`, `offlineCoachReply`, citation verify, structured output validation, tool permission map | Regex-based detection is bypassable; two AI backends (Firebase + Worker) risk drift |
| T7 | AI quota/cost abuse | Medium | Medium | Firebase path: 40 req/day + 60k tokens/day per uid (`reserveQuota`); model allowlist; prompt clamps; Worker single-model allowlist | Worker has no server-side quota (client-side limiter only); **no App Check / Play Integrity** |
| T8 | Secret leakage in release APK or repo | Low-Medium | Critical | `OPENROUTER_API_KEY` empty in release; AI via proxy; CI gitleaks + APK `sk-or-*` scan; `TokenCipher` AES-256-GCM | No pre-commit hook verified here; no live release build run in this pass |
| T9 | Unauthorized evidence verification | Low | High | Verifier role allowlist, self-verification blocked, tenant check, versioned record + audit; revocation workflow | Verifier identity trust depends on admin provisioning |
| T10 | Student data scraping via employer search | Medium | High | Consent-aware filter (`public_employer_optin` + `employer_candidate_search` grant) | Consent checked at query layer; no audit of every read in all routes |
| T11 | SQL / NoSQL injection | Low | High | Prepared statements throughout `platform/`; Firestore SDK parameterization | Dynamic SQL fragments (if any) not exhaustively audited |
| T12 | Firebase rules misconfiguration | Low | High | Default-deny catch-all; owner-scoped documents; `ai_proxy_logs`/`ai_usage` client read restricted; storage rules scoped | Emulator suites not re-run in this pass; rules only statically inspected |
| T13 | Token/secret theft at rest on Android | Low | Medium | AES-256-GCM via Android Keystore, unique IV, fails closed; `allowBackup="false"` | Instrumentation tests not re-run; rooted device out of scope |
| T14 | Data loss / ransomware on SQLite | Medium | Critical | None built-in | Single SQLite file; no backup/replication/retention job (`platform/src/db.mjs`) |
| T15 | Malicious external link / feed poisoning | Medium | Medium | Feed eligibility rules, URL verification, dedupe; `dataQualityChecks`; no invented deadlines | Live network verification not re-run; feed refresh workflow failure-safe |
| T16 | Unverified claims / synthetic ML misrepresentation | Medium | Medium | Mandatory `FORECAST_DISCLOSURE`, `validated_on_real_data: false`, model registry in `GET /api/readiness/model` | ML metrics are synthetic only (`provenance: synthetic_v1`) |
| T17 | Account deletion not completing | Medium | High | Soft-delete with `retention_until` (+30 days), revokes sessions, hides evidence/applications/profiles; `propagateUserDeletion` | No purge job evident for `retention_until`; `DELETE /api/account` requires `account.delete` |

## Trust Boundaries

| Boundary | Control |
|---|---|
| Client → Platform API | Bearer opaque token validated by SHA-256 hash lookup; CORS default `*` (must be restricted in prod) |
| Client → Firebase Functions / Worker | Firebase ID token (RS256 JWKS verification in Worker; SDK verify in Functions) |
| Provider → Platform webhook | HMAC-SHA256 signature; fails closed |
| Institution admin → student data | `assertSameTenant` + permission matrix |
| Employer → student data | Explicit consent + `public_employer_optin` visibility |
| AI provider | Only server-side keys; prompts may contain student evidence context (self-only scope) — a data-flow item for privacy review |
| Build → release artifact | Secret exclusion, CI scans |

## Required Before Production

1. Distributed rate limiting and trusted client-IP handling.
2. Explicit CORS allowlist; CSP; CSRF/origin validation; move web token off `localStorage` or document risk acceptance.
3. App Check / Play Integrity on AI endpoints; server-side quota parity on Worker.
4. Backup, replication, and verified restore for SQLite (or migrate to managed DB).
5. DPDP Act 2023 and GDPR review by qualified counsel; no compliance claim is made in this repository.
