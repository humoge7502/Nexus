import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { openDb, id, now } from '../src/db.mjs';
import * as auth from '../src/auth.mjs';
import * as ev from '../src/evidence.mjs';
import * as bill from '../src/billing.mjs';
import * as an from '../src/analytics.mjs';
import { seedDemo } from '../db/seed.mjs';
import { createServer } from '../src/server.mjs';

async function start() {
  const db = openDb();
  const server = createServer({ db });
  await new Promise(r => server.listen(0, r));
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}
async function call(base, method, path, body, token, rawBody) {
  const headers = { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) };
  const r = await fetch(base + path, { method, headers, body: rawBody !== undefined ? rawBody : (body ? JSON.stringify(body) : undefined) });
  return { status: r.status, body: await r.json() };
}

test('cross-tenant evidence verify/revoke denied', () => {
  const db = openDb();
  const orgA = id(), orgB = id();
  db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgA, 'institution', 'A', now());
  db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgB, 'institution', 'B', now());
  const stu = auth.registerUser(db, { email: 's@x.com', password: 'p', fullName: 'S', orgId: orgA });
  const fac = auth.registerUser(db, { email: 'f@x.com', password: 'p', fullName: 'F', role: 'faculty', orgId: orgB });
  const e = ev.createEvidence(db, { userId: stu.id, role: 'student' }, { title: 'T', evidence_type: 'project' });
  assert.throws(() => ev.verifyEvidence(db, { userId: fac.id, role: 'faculty', orgId: orgB }, e.id), /cross-tenant/);
  assert.equal(ev.getEvidence(db, e.id).verification_state, 'self_reported');
  const facA = auth.registerUser(db, { email: 'fa@x.com', password: 'p', fullName: 'FA', role: 'faculty', orgId: orgA });
  ev.verifyEvidence(db, { userId: facA.id, role: 'faculty', orgId: orgA }, e.id);
  assert.throws(() => ev.revokeEvidenceVerification(db, { userId: fac.id, role: 'faculty', orgId: orgB }, e.id, 'x'), /cross-tenant/);
});

test('billing: every provider fails closed without a secret; demo cannot be forged', () => {
  const db = openDb();
  const u = auth.registerUser(db, { email: 'b2@example.com', password: 'p', fullName: 'B' });
  const prev = process.env.DEMO_WEBHOOK_SECRET;
  delete process.env.DEMO_WEBHOOK_SECRET;
  try {
    const co = bill.createCheckout(db, { provider: 'demo', planId: 'student_plus_monthly', userId: u.id });
    assert.throws(() => bill.processWebhook(db, { provider: 'demo', eventId: 'e1', signature: 'forged', rawBody: JSON.stringify({ subscriptionId: co.subscriptionId, type: 'payment_succeeded' }) }), /Invalid webhook signature/);
    assert.equal(db.prepare("SELECT status FROM subscriptions WHERE id=?").get(co.subscriptionId).status, 'trialing');
    process.env.DEMO_WEBHOOK_SECRET = 'demo-secret';
    const raw = JSON.stringify({ subscriptionId: co.subscriptionId, type: 'payment_succeeded', amount_minor: 14900 });
    const sig = createHmac('sha256', 'demo-secret').update(raw).digest('hex');
    assert.equal(bill.processWebhook(db, { provider: 'demo', eventId: 'e1', signature: sig, rawBody: raw }).processed, true);
  } finally { if (prev === undefined) delete process.env.DEMO_WEBHOOK_SECRET; else process.env.DEMO_WEBHOOK_SECRET = prev; }
});

test('seed: production refusal, demo labels, idempotent', () => {
  const db = openDb();
  const prevEnv = process.env.NODE_ENV; const prevAllow = process.env.ALLOW_DEMO_SEED;
  process.env.NODE_ENV = 'production'; delete process.env.ALLOW_DEMO_SEED;
  try {
    assert.throws(() => seedDemo(db), /Refusing to seed/);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM users').get().c, 0);
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = prevEnv;
    if (prevAllow === undefined) delete process.env.ALLOW_DEMO_SEED; else process.env.ALLOW_DEMO_SEED = prevAllow;
  }
  const first = seedDemo(db);
  assert.equal(first.seeded, true);
  const second = seedDemo(db);
  assert.equal(second.seeded, false);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM users WHERE is_demo=1').get().c, 9);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM opportunities WHERE is_demo=1').get().c, 1);
  assert.ok(db.prepare('SELECT title FROM opportunities WHERE is_demo=1').get().title.startsWith('[DEMO]'));
});

test('analytics: demo/test org subscription excluded, activation/conversion defined', () => {
  const db = openDb();
  const real = auth.registerUser(db, { email: 'r@example.com', password: 'p', fullName: 'R' });
  const demoOrg = id();
  db.prepare('INSERT INTO organisations (id, org_type, name, is_demo, created_at) VALUES (?,?,?,?,?)').run(demoOrg, 'institution', '[DEMO] D', 1, now());
  db.prepare("INSERT INTO subscriptions (id, org_id, plan_id, provider, status, created_at) VALUES (?,?,?,?,?,?)").run(id(), demoOrg, 'inst_pilot', 'demo', 'active', now());
  db.prepare("INSERT INTO subscriptions (id, user_id, plan_id, provider, status, created_at) VALUES (?,?,?,?,?,?)").run(id(), real.id, 'student_plus_monthly', 'demo', 'active', now());
  const m = an.computeMetrics(db);
  assert.equal(m.mrr_minor, 14900);
  assert.equal(m.arr_minor, 14900 * 12);
  assert.equal(typeof m.conversion_rate, 'number');
  assert.ok('activation_rate' in m && 'institution_adoption' in m);
});

test('http: invalid json 400, webhook fail-closed, employer consent filter, CRM, deletion', async () => {
  const { server, base, db } = await start();
  try {
    const bad = await call(base, 'POST', '/api/auth/login', null, null, '{not json');
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'INVALID_JSON');

    const wh = await call(base, 'POST', '/api/billing/webhooks/demo', { eventId: 'e9', type: 'payment_succeeded', subscriptionId: 'x' });
    assert.equal(wh.status, 401);
    assert.equal(wh.body.error.code, 'SIGNATURE_INVALID');

    // employer consent-aware candidate search
    const stu = auth.registerUser(db, { email: 'cand@example.com', password: 'p', fullName: 'C' });
    const priv = ev.createEvidence(db, { userId: stu.id, role: 'student' }, { title: 'Private', evidence_type: 'project', visibility: 'private' });
    const pub = ev.createEvidence(db, { userId: stu.id, role: 'student' }, { title: 'Public', evidence_type: 'project', visibility: 'public_employer_optin' });
    const emp = auth.registerUser(db, { email: 'rec@example.com', password: 'p', fullName: 'R', role: 'recruiter' });
    const login = await call(base, 'POST', '/api/auth/login', { email: 'rec@example.com', password: 'p' });
    const noConsent = await call(base, 'GET', '/api/employers/candidates', null, login.body.token);
    assert.equal(noConsent.body.candidates.length, 0);
    db.prepare("INSERT INTO consents (id, user_id, purpose, granted, policy_version, created_at) VALUES (?,?,?,?,?,?)").run(id(), stu.id, 'employer_candidate_search', 1, 'v1', now());
    db.prepare("UPDATE profiles SET visibility='public_employer_optin' WHERE user_id=?").run(stu.id);
    const withConsent = await call(base, 'GET', '/api/employers/candidates', null, login.body.token);
    assert.equal(withConsent.body.candidates.length, 1);
    assert.equal(withConsent.body.candidates[0].title, 'Public');

    // no privileged CRM access for student
    const sLogin = await call(base, 'POST', '/api/auth/login', { email: 'cand@example.com', password: 'p' });
    const crmDenied = await call(base, 'GET', '/api/admin/crm/pipeline', null, sLogin.body.token);
    assert.equal(crmDenied.status, 403);

    // owner CRM pipeline + followup + feedback
    auth.registerUser(db, { email: 'owner@example.com', password: 'p', fullName: 'O', role: 'platform_owner' });
    const oLogin = await call(base, 'POST', '/api/auth/login', { email: 'owner@example.com', password: 'p' });
    const lead = await call(base, 'POST', '/api/admin/crm/leads', { leadType: 'institution', name: 'Uni' }, oLogin.body.token);
    assert.equal(lead.status, 201);
    assert.equal((await call(base, 'POST', `/api/admin/crm/leads/${lead.body.id}/stage`, { stage: 'demo' }, oLogin.body.token)).body.stage, 'demo');
    assert.equal((await call(base, 'POST', `/api/admin/crm/leads/${lead.body.id}/followups`, { note: 'call back' }, oLogin.body.token)).status, 201);
    assert.equal((await call(base, 'POST', `/api/admin/crm/leads/${lead.body.id}/feedback`, { rating: 5 }, oLogin.body.token)).status, 201);
    assert.equal((await call(base, 'GET', '/api/admin/crm/pipeline', null, oLogin.body.token)).body.stages.length, 1);

    // account deletion revokes session + soft deletes
    const del = await call(base, 'DELETE', '/api/account', null, sLogin.body.token);
    assert.equal(del.body.deleted, true);
    const after = await call(base, 'GET', '/api/auth/me', null, sLogin.body.token);
    assert.equal(after.status, 401);
  } finally { await new Promise(r => server.close(r)); }
});
