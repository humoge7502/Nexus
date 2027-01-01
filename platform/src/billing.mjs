import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { id, now, audit } from './db.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PRICING = JSON.parse(readFileSync(join(__dirname, '..', 'config', 'pricing.json'), 'utf8'));

export const PROVIDERS = ['razorpay', 'stripe', 'manual_invoice', 'demo'];

export function getPlan(planId) {
  const all = { ...PRICING.student_tiers, ...PRICING.institution_packages, ...PRICING.employer_plans };
  return Object.values(all).find(p => p.id === planId) || null;
}

export function createCheckout(db, { provider, planId, userId = null, orgId = null }) {
  if (!PROVIDERS.includes(provider)) { const e = new Error('unknown provider'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const plan = getPlan(planId);
  if (!plan) { const e = new Error('unknown plan'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const subId = id();
  db.prepare('INSERT INTO subscriptions (id, org_id, user_id, plan_id, provider, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)').run(subId, orgId, userId, planId, provider, 'trialing', now(), now());
  audit(db, { actorId: userId, action: 'billing.checkout', entityType: 'subscription', entityId: subId, orgId, metadata: { provider, planId } });
  return { subscriptionId: subId, provider, plan, checkoutUrl: provider === 'demo' ? 'demo://checkout' : `https://checkout.${provider}.example/${subId}`, status: 'trialing' };
}

export function verifyWebhookSignature(provider, rawBody, signature, secret = process.env[`${provider.toUpperCase()}_WEBHOOK_SECRET`]) {
  if (!secret) return false; // fail closed
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected); const b = Buffer.from(String(signature || ''));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function webhookSecret(provider) {
  return process.env[`${String(provider).toUpperCase()}_WEBHOOK_SECRET`] || null;
}

export function processWebhook(db, { provider, eventId, signature, rawBody, event }) {
  if (!PROVIDERS.includes(provider)) { const e = new Error('unknown provider'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  // Always fail closed: no secret configured means no webhook is accepted, for every provider.
  if (!verifyWebhookSignature(provider, rawBody, signature, webhookSecret(provider))) {
    const e = new Error('Invalid webhook signature'); e.code = 'SIGNATURE_INVALID'; e.status = 401; throw e;
  }
  if (!eventId) { const e = new Error('eventId required'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const exists = db.prepare('SELECT id FROM webhook_events WHERE provider = ? AND event_id = ?').get(provider, eventId);
  if (exists) return { duplicate: true, processed: false };
  const payloadHash = createHash('sha256').update(String(rawBody)).digest('hex');
  db.prepare('INSERT INTO webhook_events (id, provider, event_id, payload_hash, received_at) VALUES (?,?,?,?,?)').run(id(), provider, eventId, payloadHash, now());
  const parsed = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
  const subId = parsed.subscriptionId;
  if (parsed.type === 'payment_succeeded' && subId) {
    db.prepare("UPDATE subscriptions SET status='active', updated_at=? WHERE id=?").run(now(), subId);
    db.prepare('INSERT INTO payments (id, subscription_id, provider, provider_payment_id, amount_minor, currency, status, created_at) VALUES (?,?,?,?,?,?,?,?)').run(id(), subId, provider, eventId, parsed.amount_minor ?? 0, parsed.currency ?? 'INR', 'succeeded', now());
  } else if (parsed.type === 'payment_failed' && subId) {
    db.prepare("UPDATE subscriptions SET status='past_due', updated_at=? WHERE id=?").run(now(), subId);
  } else if (parsed.type === 'subscription_cancelled' && subId) {
    db.prepare("UPDATE subscriptions SET status='cancelled', updated_at=? WHERE id=?").run(now(), subId);
  }
  audit(db, { action: 'billing.webhook', entityType: 'webhook', entityId: eventId, metadata: { provider, type: parsed.type } });
  return { duplicate: false, processed: true };
}

export function generateInvoice(db, { subscriptionId, amountMinor, currency = 'INR', userId = null, orgId = null }) {
  const num = `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const iid = id();
  db.prepare('INSERT INTO invoices (id, invoice_number, subscription_id, user_id, org_id, amount_minor, currency, status, line_items_json, issued_at, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(iid, num, subscriptionId, userId, orgId, amountMinor, currency, 'issued', JSON.stringify([{ description: 'Subscription', amount_minor: amountMinor }]), now(), now());
  return db.prepare('SELECT * FROM invoices WHERE id=?').get(iid);
}

export function getSubscriptionEntitlements(db, { userId = null, orgId = null }) {
  const row = db.prepare("SELECT * FROM subscriptions WHERE (user_id = ? OR org_id = ?) AND status IN ('active','trialing') AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1").get(userId, orgId);
  if (!row) return { planId: null, entitlements: ['student_free'] };
  const plan = getPlan(row.plan_id);
  return { planId: row.plan_id, status: row.status, entitlements: plan ? plan.features : [] };
}
