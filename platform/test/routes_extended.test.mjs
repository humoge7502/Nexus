import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.mjs';
import { registerUser } from '../src/auth.mjs';
import { openDb, id, now } from '../src/db.mjs';
import { createEvidence } from '../src/evidence.mjs';

async function start() {
  const db = openDb();
  const server = createServer({ db });
  await new Promise(r => server.listen(0, r));
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}
async function call(base, method, path, body, token) {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: await r.json() };
}

test('employer shortlist enforces consent, persists, stages, and outcomes are tenant-scoped', async () => {
  const { server, base, db } = await start();
  try {
    const empOrg = id(); const empOrg2 = id();
    db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(empOrg, 'employer', 'Acme', now());
    db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(empOrg2, 'employer', 'Other', now());
    db.prepare('INSERT INTO employers (id, org_id, created_at) VALUES (?,?,?)').run(id(), empOrg, now());
    const stu = registerUser(db, { email: 's1@x.com', password: 'p', fullName: 'S1' });
    createEvidence(db, { userId: stu.id, role: 'student' }, { title: 'Public bit', evidence_type: 'project', visibility: 'public_employer_optin' });
    registerUser(db, { email: 'rec@x.com', password: 'p', fullName: 'R', role: 'recruiter', orgId: empOrg });
    registerUser(db, { email: 'rec2@x.com', password: 'p', fullName: 'R2', role: 'recruiter', orgId: empOrg2 });
    const tok = (await call(base, 'POST', '/api/auth/login', { email: 'rec@x.com', password: 'p' })).body.token;
    const tok2 = (await call(base, 'POST', '/api/auth/login', { email: 'rec2@x.com', password: 'p' })).body.token;

    // no consent yet -> 403
    const denied = await call(base, 'POST', '/api/employers/shortlist', { userId: stu.id }, tok);
    assert.equal(denied.status, 403);
    assert.equal(denied.body.error.code, 'CONSENT_REQUIRED');
    // unknown user -> 404
    assert.equal((await call(base, 'POST', '/api/employers/shortlist', { userId: 'ghost' }, tok)).status, 404);

    db.prepare("INSERT INTO consents (id, user_id, purpose, granted, policy_version, created_at) VALUES (?,?,?,?,?,?)").run(id(), stu.id, 'employer_candidate_search', 1, 'v1', now());
    db.prepare("UPDATE profiles SET visibility='public_employer_optin' WHERE user_id=?").run(stu.id);
    const ok = await call(base, 'POST', '/api/employers/shortlist', { userId: stu.id, note: 'strong' }, tok);
    assert.equal(ok.status, 201); assert.ok(ok.body.id);
    const list = await call(base, 'GET', '/api/employers/shortlisted', null, tok);
    assert.equal(list.body.items.length, 1);
    assert.equal((await call(base, 'GET', '/api/employers/shortlisted', null, tok2)).body.items.length, 0);

    const patched = await call(base, 'PATCH', `/api/employers/shortlisted/${ok.body.id}`, { stage: 'interview' }, tok);
    assert.equal(patched.status, 200); assert.equal(patched.body.shortlist.stage, 'interview');
    assert.equal((await call(base, 'PATCH', `/api/employers/shortlisted/${ok.body.id}`, { stage: 'bogus' }, tok)).status, 400);
    assert.equal((await call(base, 'PATCH', `/api/employers/shortlisted/${ok.body.id}`, { stage: 'offer' }, tok2)).status, 403);

    const outcome = await call(base, 'POST', '/api/employers/outcomes', { userId: stu.id, outcomeType: 'offer', roleTitle: 'SWE', employerName: 'Acme' }, tok);
    assert.equal(outcome.status, 201);
    assert.equal(outcome.body.outcome.org_id, empOrg);
    assert.equal((await call(base, 'POST', '/api/employers/outcomes', { userId: 'ghost' }, tok)).status, 404);
    assert.equal((await call(base, 'POST', '/api/employers/outcomes', { userId: stu.id, orgId: empOrg2 }, tok)).status, 403);
    assert.equal((await call(base, 'GET', '/api/employers/outcomes', null, tok)).body.items.length, 1);
    assert.equal((await call(base, 'GET', '/api/employers/outcomes', null, tok2)).body.items.length, 0);
    const audits = db.prepare("SELECT COUNT(*) c FROM audit_events WHERE action LIKE 'employer.%'").get().c;
    assert.ok(audits >= 3);
  } finally { await new Promise(r => server.close(r)); }
});

test('institution extended routes enforce tenant across cohorts, students, reports, milestones', async () => {
  const { server, base, db } = await start();
  try {
    const orgA = id(); const orgB = id();
    db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgA, 'institution', 'A', now());
    db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgB, 'institution', 'B', now());
    registerUser(db, { email: 'adm@x.com', password: 'p', fullName: 'A', role: 'institution_admin', orgId: orgA });
    const stu = registerUser(db, { email: 'stu@x.com', password: 'p', fullName: 'Stu', orgId: orgA });
    createEvidence(db, { userId: stu.id, role: 'student' }, { title: 'Proj', evidence_type: 'project' });
    const tok = (await call(base, 'POST', '/api/auth/login', { email: 'adm@x.com', password: 'p' })).body.token;

    const cohort = await call(base, 'POST', `/api/institutions/${orgA}/cohorts`, { name: '2026 CSE', year: 2026 }, tok);
    assert.equal(cohort.status, 201);
    const cohorts = await call(base, 'GET', `/api/institutions/${orgA}/cohorts`, null, tok);
    assert.equal(cohorts.body.cohorts.length, 1);
    const students = await call(base, 'GET', `/api/institutions/${orgA}/students`, null, tok);
    assert.equal(students.body.students.length, 1);
    assert.equal(students.body.readinessSummary.total, 1);
    const reports = await call(base, 'GET', `/api/institutions/${orgA}/reports`, null, tok);
    assert.equal(reports.body.studentCount, 1);
    assert.equal(reports.body.evidenceCount, 1);
    assert.equal(reports.body.cohortBreakdown.length, 1);
    assert.equal(typeof reports.body.avgReadiness === 'number' || reports.body.avgReadiness === null, true);

    const iv = await call(base, 'POST', `/api/institutions/${orgA}/interventions`, { userId: stu.id, title: 'Prep' }, tok);
    assert.equal(iv.status, 201);
    const ms = await call(base, 'POST', `/api/institutions/${orgA}/interventions/${iv.body.id}/milestones`, { title: 'Resume review', due_at: '2027-02-01' }, tok);
    assert.equal(ms.status, 201);
    assert.equal(ms.body.milestone.title, 'Resume review');
    const upd = await call(base, 'PATCH', `/api/institutions/${orgA}/interventions/${iv.body.id}`, { status: 'in_progress' }, tok);
    assert.equal(upd.status, 200); assert.equal(upd.body.intervention.status, 'in_progress');

    // cross-tenant 403s
    for (const [method, path, body] of [
      ['GET', `/api/institutions/${orgB}/cohorts`, null],
      ['GET', `/api/institutions/${orgB}/students`, null],
      ['GET', `/api/institutions/${orgB}/reports`, null],
      ['POST', `/api/institutions/${orgB}/interventions/${iv.body.id}/milestones`, { title: 'x' }],
      ['PATCH', `/api/institutions/${orgB}/interventions/${iv.body.id}`, { status: 'completed' }],
    ]) {
      const r = await call(base, method, path, body, tok);
      assert.equal(r.status, 403, `${method} ${path}`);
      assert.equal(r.body.error.code, 'TENANT_FORBIDDEN');
    }
  } finally { await new Promise(r => server.close(r)); }
});

test('readiness explanation includes whyChanged, missingInformation, and action evidence types', async () => {
  const { server, base, db } = await start();
  try {
    registerUser(db, { email: 'r@x.com', password: 'p', fullName: 'R' });
    const tok = (await call(base, 'POST', '/api/auth/login', { email: 'r@x.com', password: 'p' })).body.token;
    const first = await call(base, 'POST', '/api/readiness/evaluate', {}, tok);
    assert.equal(first.status, 200);
    assert.ok(first.body.evaluation.explanation.projects.missingInformation.length > 0);
    assert.match(first.body.evaluation.explanation.projects.whyChanged, /First evaluation/);
    assert.ok(first.body.evaluation.recommendedActions.some(a => a.evidenceTypes.includes('project')));
    await call(base, 'POST', '/api/evidence', { title: 'P1', evidence_type: 'project' }, tok);
    const second = await call(base, 'POST', '/api/readiness/evaluate', {}, tok);
    assert.ok(second.body.evaluation.score > first.body.evaluation.score);
    assert.match(second.body.evaluation.explanation.projects.whyChanged, /Increased/);
    assert.equal(second.body.evaluation.explanation.projects.hasEvidence, true);
    const model = await call(base, 'GET', '/api/readiness/model');
    assert.equal(model.body.scoring.scoringModelVersion, '1.0.0');
    assert.equal(Object.keys(model.body.scoring.weights).length, 9);
  } finally { await new Promise(r => server.close(r)); }
});

test('ai chat injects only the acting student context with citations', async () => {
  const { server, base, db } = await start();
  try {
    registerUser(db, { email: 'a1@x.com', password: 'p', fullName: 'A1' });
    registerUser(db, { email: 'a2@x.com', password: 'p', fullName: 'A2' });
    const t1 = (await call(base, 'POST', '/api/auth/login', { email: 'a1@x.com', password: 'p' })).body.token;
    const t2 = (await call(base, 'POST', '/api/auth/login', { email: 'a2@x.com', password: 'p' })).body.token;
    await call(base, 'POST', '/api/evidence', { title: 'Secret A1 Project', evidence_type: 'project' }, t1);
    await call(base, 'POST', '/api/readiness/evaluate', {}, t1);
    const c1 = await call(base, 'POST', '/api/ai/chat', { message: 'how is my readiness?' }, t1);
    assert.equal(c1.status, 200);
    assert.equal(c1.body.reply.contextUsed, true);
    assert.match(c1.body.reply.text, /Secret A1 Project/);
    assert.equal(c1.body.contextScope, 'self_only');
    assert.ok(c1.body.citations.length > 0);
    const c2 = await call(base, 'POST', '/api/ai/chat', { message: 'how is my readiness?' }, t2);
    assert.doesNotMatch(c2.body.reply.text, /Secret A1 Project/);
    assert.match(c2.body.reply.text, /no readiness evaluation yet/);
  } finally { await new Promise(r => server.close(r)); }
});

test('public enquiries persist to CRM, admin leads list works, analytics events reject unknown', async () => {
  const { server, base, db } = await start();
  try {
    const bad = await call(base, 'POST', '/api/public/enquiries', { name: 'X' });
    assert.equal(bad.status, 400);
    const ok = await call(base, 'POST', '/api/public/enquiries', { name: 'Asha', email: 'asha@uni.edu', organisation: 'Uni', aud: 'institution' });
    assert.equal(ok.status, 201);
    registerUser(db, { email: 'owner@x.com', password: 'p', fullName: 'O', role: 'platform_owner' });
    const tok = (await call(base, 'POST', '/api/auth/login', { email: 'owner@x.com', password: 'p' })).body.token;
    const leads = await call(base, 'GET', '/api/admin/crm/leads', null, tok);
    assert.equal(leads.body.items.length, 1);
    assert.equal(leads.body.items[0].contact_email, 'asha@uni.edu');
    const evt = await call(base, 'POST', '/api/analytics/events', { eventName: 'page_view', properties: { path: '/index.html', email: 'leak@x.com' } });
    assert.equal(evt.status, 201);
    const stored = JSON.parse(db.prepare('SELECT properties_json FROM analytics_events WHERE id=?').get(evt.body.id).properties_json);
    assert.equal(stored.email, undefined);
    assert.equal((await call(base, 'POST', '/api/analytics/events', { eventName: 'hack' })).status, 400);
  } finally { await new Promise(r => server.close(r)); }
});
