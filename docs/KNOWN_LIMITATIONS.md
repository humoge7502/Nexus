# Sagitta — Known Limitations

**Date:** 2027-01-01. Everything here is a real blocker or unverified item; nothing is softened.

## Unverified on this host

| # | Limitation | Impact |
|---|---|---|
| L1 | **Android Gradle was not run by the documentation pass** — subsequently verified on this host in the same session: `./gradlew.bat testDebugUnitTest :audit-core:test :audit-scanner:test :audit-rules:test :phase-analyzers:test :audit-reporting:test` → **BUILD SUCCESSFUL**, 65 suites / 436 tests, 0 failures, 0 errors, 0 skipped. Instrumentation (connectedDebugAndroidTest), macrobenchmark, detekt and `runAudit` were still **not** run here. | Android JVM unit + audit suites verified locally; device/emulator suites remain unverified. |
| L2 | **Firebase emulator suites were not re-run** here (rules 13/13 and emulator 10/10 are repo-tracker claims). | `firestore.rules` behaviour is inspected, not executed. |
| L3 | **ML was not retrained.** `sklearn` is not installed locally. | `metrics.json` (ROC-AUC 0.8614, ECE 0.0164) is a stored artifact, not a fresh run. |
| L4 | **No browser DOM, visual, responsive or accessibility verification** of `web/`. Only static HTML inspection and Node tests. | Layout, contrast, focus order, mobile breakpoints are unchecked. |
| L5 | **No live network call** was made to any opportunity source, LeetCode, or AI provider. | Feed scrapers and AI contracts are tested against fixtures only. |
| L6 | **No deployment of `platform/` or `web/`**, and the GitHub Actions workflows have not yet been observed executing their suites on a GitHub-hosted runner. CI definitions now exist in `.github/workflows/ci.yml` (`platform`, `web`, `docs` jobs) and `.github/workflows/platform-web-ci.yml` (`platform-tests`, `web-tests`, `docs-check`), both invoking `.github/scripts/check-required-docs.sh`. The first real run (`53179780572`) **failed** because Node 22 rejects a bare directory argument to `node --test`; the scripts were changed to quoted globs (`node --test "test/*.test.mjs"`, `node --test "web/tests/*.test.mjs"`) and re-verified under Node 22.24.0 locally, but no green remote run ID is recorded yet. | Green locally under both Node 22.24.0 and Node 26.15.1, YAML-validated — pending a green remote run. |

## Structural blockers

| # | Limitation | Impact |
|---|---|---|
| L7 | **No real payment provider keys** (Razorpay/Stripe). Checkout URLs are `https://checkout.<provider>.example/<id>` or `demo://checkout`. | Cannot collect revenue; webhook verification only tested with local HMAC secrets. |
| L8 | **`app/google-services.json` exists but is a placeholder**: `project_id: YOUR_PROJECT_ID`, `api_key: YOUR_FIREBASE_API_KEY`. It is untracked (`git ls-files` does not match it). | Cannot build or run the Android app against a real Firebase project from this clone. |
| L9 | **No keystore / signing material** in the clone. | Release build and APK signing cannot be reproduced. |
| L10 | **Pricing fallback mirror in `web/shared/render.js` now includes all 11 plans** (4 student + 3 institution + 4 employer, updated later in session to match `platform/config/pricing.json`). `web/public/page.js` still fetches `/api/billing/plans` first and labels the static mirror when the API is unreachable. | Public pricing remains complete even when offline, with a visible mirror note. |
| L11 | **Rate limiter is in-memory** (`Map` keyed by socket address), reset on restart and per process. | Brute-force protection is weak behind a proxy or with multiple instances. |
| L12 | **CORS defaults to `*`.** | Production must pass an explicit origin list to `createApp`. |
| L13 | **No CSRF/origin check**; web stores the Bearer token in `localStorage`. | XSS on any page would expose the session token. |
| L14 | **SQLite single file** with no backup, replication, or retention job. | One disk failure loses all platform data. |
| L15 | **Worker AI quota is client-side only** (`sagitta-ai/src/index.ts`, 10 answers/day) with a single allowlisted free model. | A modified client can exceed quota; cost is bounded only by the upstream free-tier cap. |
| L16 | **Two AI backends** (Firebase Functions and Cloudflare Worker) implement the same contracts. | Drift risk and duplicated maintenance. |
| L17 | **No identity bridge** between Firebase Auth (Android) and `platform/` sessions. | Android and web currently share no user data. |
| L18 | **ML metrics are synthetic.** `provenance: synthetic_v1`; the disclosure string is mandatory in the API. | Model must not be marketed as predicting real placement outcomes. |
| L19 | **No SSO/SAML, no email sending, no PDF reports, no tax/GST lines on invoices.** | Institution enterprise and paid employer plans cannot be fulfilled end-to-end. |
| L20 | **MIT licence** (`Copyright (c) 2026 humoge7502 contributors`). | Anyone may copy, sublicense or resell the code; exclusivity or acquisition value is constrained until relicensed with consent. |
| L21 | **Naming split:** `com.nexus`, `nexus-backend`, `nexusScore`, `NEXUS_API_KEY`, Firebase project `nexus-app-6acc7` vs product name Sagitta; 2,607 "Nexus" vs 29 "Sagitta" in Kotlin. | Cosmetic and migration risk; renaming wire identifiers would break existing clients. |
| L22 | **39 open Dependabot PRs** (repo tracker snapshot) and no automated dependency update policy for `platform/`/`web/` (they have zero dependencies). | Security patch lag on Android/backend. |
| L23 | **`platform/` and `web/` are committed on dedicated branch `feat/sagitta-platform-web-expansion`** (replaces the earlier uncommitted state; not merged to `master`). | Reviewable via branch/PR; master unchanged. |

## Process limitations

- This session read `docs/EXECUTION_TRACKER.md` and `docs/EXECUTION_LOG.md` for prior results but did not re-run those gates; they are cited as repo-tracker claims, not as verified here.
- No load, soak, or security testing was performed.
- Success metric targets in `PRODUCT_REQUIREMENTS.md` are hypotheses with no measured baseline.
