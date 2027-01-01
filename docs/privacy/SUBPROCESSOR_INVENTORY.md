# Sagitta — Subprocessor Inventory

**Status:** Draft, 2027-01-01. **Requires qualified legal/security review.** Contracts/DPAs are not in this repository and have not been verified. Product name Sagitta; code identifiers use `Nexus`.

## Active / Configured Integrations

| Subprocessor / Vendor | Service | Data categories | Purpose | Configured in | Live status |
|---|---|---|---|---|---|
| OpenRouter | LLM inference API | Chat prompts, message roles, optional self-scope readiness/evidence summaries | AI coach, streaming, deep research | `backend/functions/src/ai/*`, `sagitta-ai/src/index.ts` (`OPENROUTER_API_KEY`) | Code path implemented; **no live key or network call verified here** |
| OpenRouter free model `nvidia/nemotron-3-ultra-550b-a55b:free` | Model provider behind OpenRouter | Same as above (Worker path) | Blaze-free AI | `sagitta-ai/src/index.ts` | Allowlist single-model only |
| OpenAI `openai/gpt-4o-mini` | Model behind OpenRouter (Firebase path) | Same as above | Firebase Functions AI proxy/stream/research | `backend/functions/src/ai/proxy.ts`, `research.ts` | Allowlist single-model only |
| Google Firebase Auth | Authentication (Google/GitHub sign-in) | Identity tokens, email/UUID | Sign-in | Android `core/network`, `feature/auth` | Repo config present; no `google-services.json` in clone |
| Google Firebase Firestore | Managed document database | User docs, goals, applications, conversations, public opt-in profiles, cohort intelligence, AI logs/usage | App data + quota | `backend/firestore.rules` | Rules static-inspected; emulator not re-run |
| Google Firebase Cloud Functions | Serverless API | AI proxy/stream/research, opportunity feed, intelligence, LeetCode stats, refresh job | Backend compute | `backend/functions/` | Deploy config present; not deployed/verified here |
| Google Firebase Storage | Object storage | Avatar (per-user), admin assets | File uploads | `backend/storage.rules` | Rules static-inspected |
| Cloudflare Workers | Edge HTTP proxy | Firebase ID token (verified), prompts, responses in memory | Blaze-free AI endpoints | `sagitta-ai/wrangler.toml` | Code present; not deployed/verified here |
| GitHub (OAuth) | Social sign-in | OAuth identity | Sign-in | `local.properties` (`GITHUB_CLIENT_ID`) | Not live-tested |
| Google Sign-In / OAuth Web Client | Social sign-in | Email/profile | Sign-in | `local.properties` (`GOOGLE_WEB_CLIENT_ID`) | Not live-tested |
| LeetCode public API | Coding stats | Public username, solved counts | Profile enrichment | `backend/functions/src/leetcode/stats.ts`, Worker `/leetcodeStats` | Indirect only (no credentials in repo) |
| Greenhouse job boards | Public job listings | Public listings | Opportunity feed | `feed-pipeline/src/sources.mjs` | Public, no key; live fetch not run here |
| Lever job boards | Public job listings | Public listings | Opportunity feed | `feed-pipeline/src/sources.mjs` | Public, no key; live fetch not run here |
| Devpost | Public hackathons | Public listing data | Opportunity feed | `feed-pipeline/src/sources.mjs` | Public, no key; live fetch not run here |
| Devfolio | Public hackathons | Public listing data | Opportunity feed | `feed-pipeline/src/sources.mjs` | Public, no key; live fetch not run here |
| Official programme sites (GSoC, Outreachy, LFX, MLH, C4GT, GSSoC, SoB, SoK, AICTE, NATS, PM Internship, NVIDIA, Google Scholarships, Season of Docs, MLSA) | Public programme listings | Public deadline/URL data | Opportunity feed | `feed-pipeline/src/sources.mjs` | Public, no key; live fetch not run here |

## Planned / Not Reached by Code

| Vendor | Intended service | Evidence in repo | Status |
|---|---|---|---|
| Razorpay | Payment checkout + webhooks | `platform/src/billing.mjs` provider `razorpay`; `RAZORPAY_WEBHOOK_SECRET` | **No live key.** Checkout URL is `https://checkout.razorpay.example/<id>` placeholder |
| Stripe | Payment checkout + webhooks | `platform/src/billing.mjs` provider `stripe`; `STRIPE_WEBHOOK_SECRET` | **No live key.** Placeholder checkout URL |
| Manual invoice | Offline invoicing | Provider `manual_invoice`; `MANUAL_INVOICE_WEBHOOK_SECRET` | Internal flow; invoices exist without tax/GST fields |
| Demo | Demonstration only | Provider `demo`; `DEMO_WEBHOOK_SECRET` | Must fail closed without secret; never for real payments |
| Email delivery | Verification/password-reset emails | Routes `/api/auth/verify-email-request`, `/api/auth/password-reset-request` return `{ queued: true }` | **No email provider implemented** |
| Hosting / CDN | Deploying platform, web, API | Repo has scripts/CI only | **No production hosting configured or verified** |

## Self-Hosted / First-Party Components (not subprocessors)

| Component | Location | Notes |
|---|---|---|
| Platform API + SQLite | `platform/` | Runs on operator-controlled host; no managed DB |
| Web static sites | `web/` | Zero external JS dependencies |
| Android app | `app/`, `core/`, `feature/` | On-device inference for placement readiness; local Room/DataStore |
| Feed pipeline | `feed-pipeline/` | CI-run; commits JSON feed |
| Scraper API | `scripts/backend/` | FastAPI; optional Firebase writer (`FIREBASE_ENABLED`) |
| ML pipeline | `ml/placement_readiness/` | Offline; synthetic dataset |

## Data Residency & Transfer Notes (unverified)

| Item | Observation |
|---|---|
| LLM processing location | OpenRouter routes to model providers — region not verified; likely outside India/EU |
| Firebase region | Configured by project; not declared in repo |
| Cloudflare Worker | Edge network global; logs/retention not configured in `wrangler.toml` |
| SQLite database | Operator-chosen host; location operator-defined |
| DPAs / SCCs / contractual terms | **Not present in repo; requires qualified legal review** |
| Subprocessor change notification | **No process implemented** |

## Maintenance Rules

- Add a row here before integrating any vendor.
- Never commit real API keys or secrets; use env vars / Worker secrets / `local.properties`.
- Verify vendor security posture and data-processing terms before going live; this inventory records technical wiring only, not legal adequacy.
- Mark rows "live verified" only after an actual deployed call is observed and recorded.

## Status

No vendor relationship above is confirmed active in production. Items marked "not verified" could not be exercised on this host (no live keys/network). **Requires qualified legal/security review.**
