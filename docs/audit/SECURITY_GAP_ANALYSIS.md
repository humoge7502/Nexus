# Security Gap Analysis

**Baseline:** `docs/audit/BASELINE.md` · branch `feat/sagitta-platform-web-expansion` @ `eb16044` · 2027-01-02.
**Method:** direct source inspection with file:line evidence, plus the scans run in this session (secret-regex sweep → 0 hits; detekt; the suites in `BASELINE.md` §2). No penetration test, no dynamic scan, no console inspection was performed. CVSS is **not** assigned because no exploit was reproduced.

---

## What is verified working (keep these)

| Control | Evidence |
|---|---|
| Release APK never embeds the upstream AI key | `core/network` hard-codes `OPENROUTER_API_KEY` empty for release; CI job `release-build` greps `sk-or-*` from the APK (`.github/workflows/ci.yml`, "Assert no upstream AI key") |
| Scraper fails closed without `NEXUS_API_KEY` | `scripts/backend/main.py:25,105-110` (`hmac.compare_digest`, 503 when unset); `test_main.py` 9/9 covers missing/invalid/unset |
| Scraper CORS is an allowlist, docs disabled | `scripts/backend/main.py:45-50` |
| Firebase tokens sent only to first-party hosts | `core/network/…/AuthInterceptor.kt:27,38` (`trustedHosts` allowlist) |
| Release cleartext disabled | `app/src/main/res/xml/network_security_config.xml` (TLS-only); cleartext only in `app/src/debug/...` for `10.0.2.2`/`localhost` |
| `allowBackup` closed | `app/src/main/AndroidManifest.xml:11` `android:allowBackup="false"` |
| Server-guarded entitlement fields | `backend/firestore.rules:23,26` (`nexusScore`, `isPro`, `level`, `xp`, `xpTotal` client-write denied) |
| `publicProfiles` schema allowlist + int check | `backend/firestore.rules:78-92` |
| AI-log / quota docs server-only | `backend/firestore.rules:126` |
| Firebase Functions quota is transactional | `backend/functions/src/ai/proxy.ts:168-205` (`db.runTransaction`) |
| Model allowlist + prompt caps on Functions | `backend/functions/src/ai/proxy.ts:17,76-120` |
| `platform` password + session handling | `platform/src/auth.mjs:48-57` scrypt + `timingSafeEqual`; `:60-66` SHA-256 session-token hash |
| `platform` self-registration cannot claim privileged roles | `platform/src/server.mjs:49` (`['student','recruiter','company_admin']` only) |
| `platform` webhook verification fails closed | `platform/src/billing.mjs:27-31,41-42` (HMAC-SHA256, `timingSafeEqual`, no secret → reject) + idempotency table `schema.sql:151-152` |
| `platform` employer candidate search requires opt-in + consent | `platform/src/server.mjs:251-255` (`visibility='public_employer_optin'` **and** `hasEmployerSearchConsent`); shortlist re-checks `:262-265` |
| `platform` tenant isolation | `platform/src/auth.mjs:38-45` `assertSameTenant`; tests `platform/test/routes_extended.test.mjs` |
| Analytics PII stripping + consent-default-deny | `web/shared/analytics.js:1-4,6-10,36`; server-side key filter `platform/src/server.mjs:377` |
| No secrets in tracked source | heuristic regex sweep this session → 0 hits |

---

## Open findings

### S-01 — `platform/` CORS defaults to `*` on every response
- **Severity:** High
- **Evidence:** `platform/src/server.mjs:17,22,395,400` (`cors = '*'` default; header echoed on every JSON response and on `OPTIONS`).
- **Root cause:** permissive default chosen for a zero-config local dev server; production passes `createApp({ cors })` but nothing enforces that.
- **Impact:** any website can make credentialed-less requests from a browser and read responses for any user who holds a token in `localStorage` on a shared origin; low direct impact because auth is a Bearer header, not a cookie — but it removes defence-in-depth.
- **Proposed fix:** default `cors` to `''` (no `Access-Control-Allow-Origin`), read `ALLOWED_ORIGINS` from env, and throw at boot in `NODE_ENV=production` when unset.
- **Regression test:** new `platform/test/cors.test.mjs` — `OPTIONS` from a disallowed origin has no ACAO header; allowed origin echoed; `NODE_ENV=production` with no env throws.
- **Owner:** platform. **Dependencies:** none.

### S-02 — No CSRF/origin check and session token stored in `localStorage`
- **Severity:** Medium (High if any XSS exists in `web/`)
- **Evidence:** `web/shared/api.js:3,24-26,40` (`TOKEN_KEY = 'sagitta_token'`, `localStorage`), `platform/src/server.mjs:418` (`parseAuth` reads `Authorization` only — no cookie, so classic CSRF is not exploitable; the exposure is XSS token theft).
- **Mitigations present:** `escapeHtml`/`esc` used in the consoles (`web/shared/console.js:60`, `web/shared/api.js:70`); static link/route audit in `web/tests/web.test.mjs`. No CSP header is sent.
- **Proposed fix:** send `Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'` and `X-Content-Type-Options: nosniff` from `platform/src/server.mjs:17-24`; document the `localStorage` trade-off or move the token to an httpOnly SameSite=Strict cookie with a CSRF double-submit token.
- **Regression test:** assert the headers exist on `/health` and on a 401.
- **Owner:** platform/web. **Dependencies:** none.

### S-03 — `platform/` login has no brute-force protection beyond the shared IP bucket
- **Severity:** High
- **Evidence:** `platform/src/ai-governance.mjs:29-36` (per-IP `Map`), `platform/src/server.mjs:54-60` (login compares `verifyPassword`), no per-account counter, no lockout, no backoff.
- **Root cause:** limiter is generic and IP-keyed; see also `ARCHITECTURE_GAP_ANALYSIS.md` A-04.
- **Proposed fix:** per-email failure counter in SQLite with exponential backoff (5 failures → 15 min), plus the durable IP limiter from A-04.
- **Regression test:** 6 wrong passwords → 429/423 with `retryAfter`; correct password after window → 200.
- **Owner:** platform. **Dependencies:** A-04.

### S-04 — `verify-email-request` and `password-reset-request` are silent stubs that echo the address
- **Severity:** Medium
- **Evidence:** `platform/src/server.mjs:63-64` — both return `{ queued: true, email: ctx.body.email }` unconditionally, sending no email and persisting nothing.
- **Impact:** users cannot recover accounts; the endpoint echoes arbitrary input (no reflection sink today, but it is an oracle for typos and an obvious phishing-copy surface).
- **Proposed fix:** either implement a real provider (blocked on credentials) or make both endpoints return `{ queued: false, reason: 'not_configured' }` with 501 when `EMAIL_PROVIDER` is unset, and stop echoing the address.
- **Regression test:** unset provider → 501; never contains the submitted email in the response body.
- **Owner:** platform. **Dependencies:** email provider credentials (owner-blocked for the real implementation).

### S-05 — Cloudflare Worker `deepResearchFn` has no server-side quota
- **Severity:** High
- **Evidence:** `sagitta-ai/src/index.ts:372,420` call `reserveServerQuota` in `handleProxyAI`/`handleStreamAI`, but `handleDeepResearch` (`:538-561`) does not. The quota is also per-isolate (`:62`, a `Map`).
- **Root cause:** the server-side quota was added to two of the three model-calling handlers.
- **Proposed fix:** call `reserveServerQuota(auth, 512)` in `handleDeepResearch` before `callModel`; note in the header that per-isolate is best-effort until KV/Durable Objects exist.
- **Regression test:** `sagitta-ai` has no test harness today — add a route-table assertion or a `wrangler`-free unit test on the quota helper.
- **Owner:** backend/worker. **Dependencies:** none.

### S-06 — `platform` employer shortlist/outcomes are not re-checked after consent withdrawal
- **Severity:** Medium
- **Evidence:** `platform/src/server.mjs:280-284` (`GET /api/employers/shortlisted` returns `u.full_name, u.email` for existing rows with no consent lookup); `:285-294` allows stage advance on an existing row. Consent is only enforced at create time (`:263`).
- **Proposed fix:** JOIN the latest `consents` row and filter out rows whose `employer_candidate_search` is not currently `granted` (or blank the PII and keep the pipeline row).
- **Regression test:** shortlist → revoke consent → `GET /shortlisted` returns no PII for that user; `PATCH` stage returns 403/409.
- **Owner:** platform. **Dependencies:** none.

### S-07 — `platform` consent rows are inserted, not upserted; "latest" semantics are undefined
- **Severity:** Medium
- **Evidence:** `platform/src/server.mjs:75-78` inserts a new `consents` row per call. `hasEmployerSearchConsent` must therefore pick the newest; if it uses `SELECT 1 … WHERE granted=1` any historical grant would outlive a revocation — needs a test either way.
- **Proposed fix:** add a unique index on `(user_id, purpose)` and upsert, or make every reader take `ORDER BY created_at DESC LIMIT 1`.
- **Regression test:** grant → revoke → `hasEmployerSearchConsent === false`.
- **Owner:** platform. **Dependencies:** none.

### S-08 — App Check / Crashlytics / API-key restriction remain console-gated
- **Severity:** High (for abuse; blocked on owner)
- **Evidence:** `app/build.gradle.kts:12-13` Crashlytics plugin commented out; no `AppCheck` initialisation in `NexusApplication`; `SECURITY.md` "Known residual risks" 3–4.
- **Status:** `BLOCKED_OWNER` — needs Firebase project access, Play signing certificate fingerprints, and a real `google-services.json` (the local one is a placeholder, per `docs/KNOWN_LIMITATIONS.md` L8).
- **Proposed fix (code half, do-able now):** add the App Check dependency + debug provider behind a BuildConfig flag defaulting off, so the owner only flips a console toggle and a flag.
- **Regression test:** build with the flag off is byte-unchanged; unit test asserts the provider is not installed when the flag is false.
- **Owner:** owner (console) + Android (code half). **Dependencies:** owner account.

### S-09 — Local heuristic secret scan replaced neither gitleaks nor bandit
- **Severity:** Low
- **Evidence:** this session ran a regex sweep only (0 hits). The recorded gitleaks/bandit runs are `DOCUMENTED` (`docs/AUDIT_2027-01-02_LOCAL_SCANS_AND_REVIEW.md` on `master`; that file is absent on this branch).
- **Proposed fix:** keep the CI `security` job as the gate; nothing to change in code.
- **Owner:** CI. **Dependencies:** none.

---

## Roll-up

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 4 | S-01, S-03, S-05, S-08 |
| Medium | 4 | S-02, S-04, S-06, S-07 |
| Low | 1 | S-09 |

No exploitable vulnerability was reproduced, so no CVSS scores are assigned (per `docs/SAGITTA_TRANSFORMATION_ENGINEERING_PLAN.md` §2.1). The highest-leverage code-local security work is S-01 + S-03 (one file, two tests) and S-05 (three lines).
