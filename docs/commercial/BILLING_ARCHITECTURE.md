# Billing Architecture

**Scope:** `platform/src/billing.mjs`, `platform/db/schema.sql`, `platform/src/server.mjs`, `platform/src/analytics.mjs`. No code is modified by this document.

## 1. Overview

Zero-dependency Node 22+ billing module inside `platform/`. It models plans, subscriptions, webhook-driven payment state, invoices, and plan-based entitlements. It **does not** store raw card data and **does not** call a live provider; all payment confirmation is webhook-driven.

## 2. Plans and config

- `PRICING` is loaded at module import from `platform/config/pricing.json`.
- `getPlan(planId)` looks up across `student_tiers`, `institution_packages`, `employer_plans` by `id`.
- Amounts are integer **minor units** (paise/cents); currency defaults to `INR`.
- `PROVIDERS = ['razorpay', 'stripe', 'manual_invoice', 'demo']`.

## 3. Ports and calls (code map)

| Function | Inputs | Behaviour |
|---|---|---|
| `createCheckout(db,{provider,planId,userId,orgId})` | provider must be in `PROVIDERS`; plan must exist | Inserts `subscriptions` row with status `trialing`; writes audit event `billing.checkout`; returns `checkoutUrl` (`demo://checkout` for demo, otherwise `https://checkout.<provider>.example/<id>` placeholder) |
| `verifyWebhookSignature(provider, rawBody, signature, secret)` | secret from `process.env.<PROVIDER>_WEBHOOK_SECRET` | HMAC-SHA256 hex over raw body; constant-time compare (`timingSafeEqual`); **fail closed** if secret missing or lengths differ |
| `processWebhook(db,{provider,eventId,signature,rawBody,event})` | signature must verify | Rejects unknown provider (400) and bad signature (401). Idempotent via unique `(provider,event_id)` in `webhook_events`. Stores `payload_hash` (sha256). Updates subscription + payments per event type. Audit `billing.webhook` |
| `generateInvoice(db,{subscriptionId,amountMinor,currency,userId,orgId})` | — | Creates `invoices` row, number `INV-<timestamp>-<rand>`, status `issued`, single line item |
| `getSubscriptionEntitlements(db,{userId,orgId})` | — | Latest `active`/`trialing` subscription; returns plan `features`, else defaults to `['student_free']` |

**Webhook event handling**

| Event `type` | Effect |
|---|---|
| `payment_succeeded` | Subscription → `active`; insert `payments` row (status `succeeded`) |
| `payment_failed` | Subscription → `past_due` |
| `subscription_cancelled` | Subscription → `cancelled` |
| Duplicate `eventId` (same provider) | Returns `{duplicate:true, processed:false}` — no double-apply |
| Missing/invalid signature | `SIGNATURE_INVALID` 401; nothing written |

**HTTP route:** `POST /api/billing/webhooks/:provider` (unauthenticated by design, signature-verified) reads `x-webhook-signature` and `x-webhook-event-id` (or `body.eventId`). Other billing routes: `GET /api/billing/plans`, `POST /api/billing/checkout` (`billing.manage`), `GET /api/billing/subscription` (`billing.read`), `GET /api/billing/invoices` (`billing.read`).

## 4. Data model (relevant tables)

| Table | Key fields | Notes |
|---|---|---|
| `subscriptions` | `id, org_id, user_id, plan_id, provider, status, current_period_end, created_at, updated_at, deleted_at` | `status ∈ {trialing, active, past_due, cancelled, expired}`; `CHECK (org_id IS NOT NULL OR user_id IS NOT NULL)` |
| `payments` | `id, subscription_id, invoice_id, provider, provider_payment_id, amount_minor >= 0, currency, status, card_last4, created_at` | `card_last4` optional display field only — **no PAN/CVV/full card storage** |
| `invoices` | `id, invoice_number UNIQUE, subscription_id, user_id, org_id, amount_minor, currency, status, line_items_json, issued_at, paid_at` | `status ∈ {draft, issued, paid, void, overdue}` |
| `webhook_events` | `id, provider, event_id, payload_hash, received_at` | `UNIQUE(provider, event_id)` — idempotency key |
| `contracts` | `id, org_id, title, amount_minor, currency, status, signed_at` | Manual enterprise contracts |

## 5. Security properties

- **Fail closed:** every provider refuses unsigned/incorrectly signed events; no secret ⇒ no acceptance (covered by tests: "every provider fails closed without a secret; demo cannot be forged").
- **No live keys configured:** `RAZORPAY_WEBHOOK_SECRET`/`STRIPE_WEBHOOK_SECRET` are read from env and are unset in this repo. Do not claim live payment collection.
- **No raw card data:** payments carry only provider IDs and optional `card_last4`.
- **Idempotency:** duplicate webhook deliveries are detected and short-circuited.
- **Audit trail:** checkout and webhook processing write `audit_events`.

## 6. Gaps and limitations (must be disclosed to buyers)

| Gap | Impact |
|---|---|
| Checkout URLs are placeholders (`checkout.<provider>.example`) | No real hosted checkout; provider integration still to be wired |
| No provider signature header translation | Real Razorpay/Stripe send provider-specific headers/payloads; adapter mapping needed |
| No proration, refunds, dunning, tax/GST, or receipt email | `refunded` status exists in payments enum but no flow |
| `manual_invoice` and `demo` are non-crypto providers | `manual_invoice` still requires an HMAC secret to accept webhooks; demo cannot be forged |
| Subscription-period expiry (`expired`) not automated | No job transitions lapsed subs |
| Static web fallback pricing is incomplete (2 of 3 institution, 2 of 4 employer plans) | Public pricing page may under-show catalog until fixed (L10) |
| SQLite single file, no backup job (L14) | Billing records live in same DB; backup required before production |

## 7. Configuration (local/dev only)

```bash
# Example test-only secrets; never commit real values
RAZORPAY_WEBHOOK_SECRET=<secret>
STRIPE_WEBHOOK_SECRET=<secret>
```

Tests run without live secrets using local HMAC values (`platform/test/coverage.test.mjs`).
