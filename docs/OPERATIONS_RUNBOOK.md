# Sagitta — Operations Runbook

> All commands below were verified on 2027-01-01 in this checkout unless marked **UNVERIFIED**.

## 1. Quick start (zero external dependencies)

| Component | Command | Verified result |
|---|---|---|
| Shared platform API (SQLite) | `cd platform; node platform/src/server.mjs` (or `node platform/src/server.mjs` from repo root) | Implemented; listens on `:8787` by default |
| Platform tests | `cd platform && npm test` | 19/19 pass |
| Web tests | `node --test "web/tests/*.test.mjs"` (quoted glob; a bare `web/tests/` directory fails on Node 22) | 24/24 pass |
| Firebase Functions tests | `cd backend/functions && npm test` | 28/28 pass; `npx tsc --noEmit` exit 0 |
| Feed pipeline tests | `cd feed-pipeline && node --test` | 24/24 pass |
| Scraper tests | `cd scripts/backend && python -m pytest -q` | 9/9 pass |
| Android JVM tests | `./gradlew.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` | 65 suites / 436 tests, 0 failures |
| Instrumentation / Firebase emulator / ML retrain | See `TESTING.md`, `backend/functions/package.json` | **UNVERIFIED on this host** (requires AVD / Firebase CLI / scikit-learn) |

## 2. Serve the platform API locally

```powershell
# In-memory DB (resets on exit)
node platform/src/server.mjs

# File-backed SQLite with demo seed (all demo rows prefixed [DEMO])
$env:DB_PATH = ".\sagitta.db"
node platform/db/seed.mjs
node platform/src/server.mjs
```

Demo accounts seeded (`seed.mjs`): `demo_platform_owner@example.test`, `demo_institution_admin@example.test`, `demo_faculty@example.test`, `demo_student1..5@example.test` — password `DemoPass123!`. Demo seed refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`.

Serve the web apps with any static server, e.g. `python -m http.server 8080 --directory web`, then open:
- `http://127.0.0.1:8080/public/index.html`
- `http://127.0.0.1:8080/student/index.html?api=http://127.0.0.1:8787`
- `http://127.0.0.1:8080/institution/index.html?api=http://127.0.0.1:8787`
- `http://127.0.0.1:8080/employer/index.html?api=http://127.0.0.1:8787`
- `http://127.0.0.1:8080/admin/index.html?api=http://127.0.0.1:8787`

## 3. Environment variables

All values below are safe examples; never commit real secrets.

| Variable | Component | Example | Notes |
|---|---|---|---|
| `PORT` | `platform/src/server.mjs` | `8787` | HTTP port |
| `DB_PATH` | `platform/src/server.mjs` | `./sagitta.db` | Empty = in-memory SQLite |
| `NODE_ENV` | `platform/db/seed.mjs` | `development` | `production` blocks demo seed |
| `ALLOW_DEMO_SEED` | `platform/db/seed.mjs` | `true` | Explicit override; never in production |
| `OPENROUTER_API_KEY` | Firebase functions / Worker | `sk-or-REPLACE_ME` | Required for live LLM calls; absent → offline fail-closed |
| `RAZORPAY_WEBHOOK_SECRET` | `platform/src/billing.mjs` | `replace-me` | HMAC secret for provider webhook; absent → fail-closed |
| `STRIPE_WEBHOOK_SECRET` | `platform/src/billing.mjs` | `replace-me` | Same fail-closed policy |
| `MANUAL_INVOICE_WEBHOOK_SECRET` | `platform/src/billing.mjs` | `replace-me` | Same fail-closed policy |
| `DEMO_WEBHOOK_SECRET` | `platform/src/billing.mjs` | `replace-me` | Same fail-closed policy |
| `FIREBASE_PROJECT_ID` | `sagitta-ai/src/index.ts` | `your-project-id` | Firebase ID-token audience/issuer |
| `ALLOWED_ORIGINS` | `scripts/backend/main.py` | `https://your-domain.example` | Comma-separated CORS allowlist |
| `NEXUS_API_KEY` | `scripts/backend/main.py` | `replace-me` | Scraper shared secret; absent → 503 fail-closed |
| `FIREBASE_ENABLED` | `scripts/backend/main.py` | `false` | Set `true` to persist scraped listings |
| `GITHUB_CLIENT_ID` / `GOOGLE_WEB_CLIENT_ID` | Android `local.properties` | `ci-placeholder` | OAuth client IDs |
| `NEXUS_BACKEND_URL` | Android `local.properties` | `https://api.example.invalid/v1` | Backend base |
| `AI_PROXY_URL` | Android `local.properties` | `https://ai.example.invalid` | Worker/raw-proxy URL |
| `KEYSTORE_PATH`, `STORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` | Android release | empty | Optional; empty = unsigned release APK |

## 4. Features requiring third-party credentials (currently **NOT CONFIGURED**)

- Live AI replies: `OPENROUTER_API_KEY` (otherwise platform offline coach / Firebase fail-closed 503).
- Payment checkout/webhooks: Razorpay/Stripe/Merchant secrets (demo provider only issues `demo://checkout` and requires `DEMO_WEBHOOK_SECRET` to process webhooks).
- Email verification / password-reset delivery: routes queue the request; no SMTP/provider configured.
- Push notifications / Crashlytics / Play upload: Firebase/Play secrets not configured.
- Real student outcome datasets for ML retraining: not present; synthetic cohort only.

## 5. Tested vs unverified external systems

| System | Status |
|---|---|
| Node 26.15.1 + built-in `node:sqlite` (platform) | Tested locally |
| Node HTTP server + web ES modules (unit/in-process E2E) | Tested locally |
| Gradle 8.14.3 / JDK 21 / Android SDK 36 (JVM unit + audit modules) | Tested locally (436/436) |
| Python 3.12 + FastAPI/httpx scraper tests | Tested locally (9/9) |
| TypeScript `tsc` + `node --test` functions | Tested locally (28/28, exit 0) |
| Node feed-pipeline | Tested locally (24/24) |
| Android emulator / connected instrumentation | **UNVERIFIED** (no AVD run) |
| Firebase emulator / rules tests | **UNVERIFIED** on this host |
| Real OpenRouter / Razorpay / Stripe / SMTP calls | **UNVERIFIED** (no keys) |
| Browser DOM rendering, visual/screenshot QA, real-device responsive check | **UNVERIFIED** (no browser session run) |
| Production deployment / DNS / Play Store release | **NOT DEPLOYED** (no authorisation/secrets) |

## 6. Deployment & rollback (procedures prepared, not executed)

- **Platform API:** containerize `platform/` (Node 22+), mount persistent volume for `DB_PATH`, set `NODE_ENV=production`, set webhook secrets, run behind TLS reverse proxy. Rollback: redeploy previous image tag; SQLite migrations are additive (`001_init.sql`), restore DB snapshot before schema change.
- **Web apps:** deploy `web/` as static assets to any CDN/static host; set default API base via `?api=` or host rewrite.
- **Existing Android/Firebase/Worker:** see `DEPLOYMENT.md`, `.github/workflows/ci.yml`, `release.yml`, `deploy-internal.yml`. Do not publish or overwrite production without founder authorisation.
- **CI:** `.github/workflows/platform-web-ci.yml` runs platform tests, web tests, and required-doc presence checks (created this session; **not yet executed on GitHub**).

## 7. Backup, retention, troubleshooting

See `docs/security/BACKUP_DR_AND_RETENTION.md` and `docs/security/INCIDENT_RESPONSE_PLAN.md`.
- `401 UNAUTHENTICATED`: missing/expired bearer token.
- `403 TENANT_FORBIDDEN`: cross-organisation access blocked server-side (expected).
- `401 SIGNATURE_INVALID` on webhook: secret missing or signature mismatch — fail-closed by design.
- `503 FAILED_PRECONDITION`: AI provider key absent.
- Port in use: set `PORT=8788`.
- Tests hang under PowerShell pipe: redirect Gradle output to a file (`*> run.log; $LASTEXITCODE`).
