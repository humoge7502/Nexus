import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.mjs';
import { createServer } from '../src/server.mjs';
import * as auth from '../src/auth.mjs';
import * as ev from '../src/evidence.mjs';

async function start(opts = {}) {
  const db = openDb();
  const server = createServer({ db, ...opts });
  await new Promise(r => server.listen(0, r));
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}
async function req(base, method, path, body, token, extra = {}) {
  const r = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...(extra.headers || {}) },
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  let json = null; try { json = await r.json(); } catch {}
  return { status: r.status, headers: r.headers, body: json };
}

test('E-14: security headers present on /health and no CORS wildcard by default', async () => {
  const { server, base } = await start({ cors: '' });
  try {
    const h = await req(base, 'GET', '/health');
    assert.equal(h.status, 200);
    assert.equal(h.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(h.headers.get('x-frame-options'), 'DENY');
    assert.match(h.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
    assert.equal(h.headers.get('access-control-allow-origin'), null);
  } finally { await new Promise(r => server.close(r)); }
});

test('E-10: ALLOWED_ORIGINS is honored for matching origins only', async () => {
  const { server, base } = await start({ corsOrigins: ['https://app.sagitta.test'] });
  try {
    const ok = await req(base, 'GET', '/health', undefined, null, { headers: { origin: 'https://app.sagitta.test' } });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'https://app.sagitta.test');
    const bad = await req(base, 'GET', '/health', undefined, null, { headers: { origin: 'https://evil.test' } });
    assert.equal(bad.headers.get('access-control-allow-origin'), null);
  } finally { await new Promise(r => server.close(r)); }
});

test('E-15: request body larger than 256 KiB is rejected with 413', async () => {
  const { server, base } = await start({ cors: '' });
  try {
    const big = 'x'.repeat(300 * 1024);
    const r = await req(base, 'POST', '/api/auth/login', JSON.stringify({ email: 'a@b.c', password: big }));
    assert.equal(r.status, 413);
    assert.equal(r.body.error.code, 'PAYLOAD_TOO_LARGE');
  } finally { await new Promise(r => server.close(r)); }
});

test('E-16: email-request endpoints return 501 and do not echo address when unconfigured', async () => {
  const { server, base } = await start({ cors: '' });
  try {
    const r1 = await req(base, 'POST', '/api/auth/verify-email-request', { email: 'secret@student.test' });
    assert.equal(r1.status, 501);
    assert.equal(r1.body.error.code, 'NOT_IMPLEMENTED');
    assert.equal(JSON.stringify(r1.body).includes('secret@student.test'), false);
    const r2 = await req(base, 'POST', '/api/auth/password-reset-request', { email: 'secret@student.test' });
    assert.equal(r2.status, 501);
    assert.equal(JSON.stringify(r2.body).includes('secret@student.test'), false);
  } finally { await new Promise(r => server.close(r)); }
});

test('E-11: repeated failed logins trigger per-email backoff (429)', async () => {
  const { server, base } = await start({ cors: '' });
  try {
    const db = server.listeners ? null : null;
    // Register a user
    const reg = await req(base, 'POST', '/api/auth/register', { email: 'lock@test.com', password: 'CorrectHorse1!', fullName: 'Lock' });
    assert.equal(reg.status, 201);
    let last;
    for (let i = 0; i < 5; i++) last = await req(base, 'POST', '/api/auth/login', { email: 'lock@test.com', password: 'wrong' });
    assert.equal(last.status, 401);
    const blocked = await req(base, 'POST', '/api/auth/login', { email: 'lock@test.com', password: 'CorrectHorse1!' });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.error.code, 'RATE_LIMITED');
  } finally { await new Promise(r => server.close(r)); }
});

test('E-13: consent withdrawal redacts shortlisted candidate PII', async () => {
  const db = openDb();
  const server = createServer({ db, cors: '' });
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const orgId = 'org-emp-1';
    db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgId, 'employer', 'Emp', new Date().toISOString());
    const empRecruiter = auth.registerUser(db, { email: 'rec@emp.test', password: 'StrongPass1!', fullName: 'Rec', role: 'company_admin', orgId });
    const cand = auth.registerUser(db, { email: 'cand@test.com', password: 'StrongPass1!', fullName: 'Candidate Name' });
    // Candidate grants consent and sets visibility
    const cLogin = await req(base, 'POST', '/api/auth/login', { email: 'cand@test.com', password: 'StrongPass1!' });
    const cTok = cLogin.body.token;
    await req(base, 'PUT', '/api/students/me/profile', { visibility: 'public_employer_optin' }, cTok);
    await req(base, 'POST', '/api/students/me/consents', { purpose: 'employer_candidate_search', granted: true }, cTok);
    ev.createEvidence(db, { userId: cand.id, role: 'student' }, { title: 'Proj', evidence_type: 'project', visibility: 'public_employer_optin' });
    const rLogin = await req(base, 'POST', '/api/auth/login', { email: 'rec@emp.test', password: 'StrongPass1!' });
    const rTok = rLogin.body.token;
    const sl = await req(base, 'POST', '/api/employers/shortlist', { userId: cand.id }, rTok);
    assert.equal(sl.status, 201);
    const before = await req(base, 'GET', '/api/employers/shortlisted', undefined, rTok);
    assert.equal(before.body.items[0].full_name, 'Candidate Name');
    // Withdraw consent
    await req(base, 'POST', '/api/students/me/consents', { purpose: 'employer_candidate_search', granted: false }, cTok);
    const after = await req(base, 'GET', '/api/employers/shortlisted', undefined, rTok);
    assert.equal(after.body.items[0].consent_withdrawn, true);
    assert.equal(after.body.items[0].full_name, '[consent withdrawn]');
    assert.equal(after.body.items[0].email, null);
  } finally { await new Promise(r => server.close(r)); }
});
