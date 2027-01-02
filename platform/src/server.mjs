import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { openDb, audit } from './db.mjs';
import * as auth from './auth.mjs';
import * as ev from './evidence.mjs';
import * as read from './readiness.mjs';
import * as fc from './forecast.mjs';
import * as ai from './ai-governance.mjs';
import * as bill from './billing.mjs';
import * as an from './analytics.mjs';
import * as crm from './crm.mjs';
import * as graph from './graph.mjs';
import * as fbAuth from './firebase-auth.mjs';

const routes = [];
const route = (method, path, perm, handler) => routes.push({ method, path, perm, handler });

function json(res, status, body, reqId, cors = '') {
  const payload = JSON.stringify(body);
  const headers = {
    'content-type': 'application/json; charset=utf-8', 'x-request-id': reqId,
    'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer',
    'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    'access-control-allow-headers': 'content-type, authorization, x-request-id',
    'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  };
  if (cors) headers['access-control-allow-origin'] = cors;
  res.writeHead(status, headers);
  res.end(payload);
}

function parseAuth(req, db) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  return token ? auth.validateSession(db, token) : null;
}

function matchRoute(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const rp = r.path.split('/').filter(Boolean); const pp = pathname.split('/').filter(Boolean);
    if (rp.length !== pp.length) continue;
    const params = {};
    let ok = true;
    for (let i = 0; i < rp.length; i++) { if (rp[i].startsWith(':')) params[rp[i].slice(1)] = pp[i]; else if (rp[i] !== pp[i]) { ok = false; break; } }
    if (ok) return { r, params };
  }
  return null;
}

// ---- auth ----
route('POST', '/api/auth/register', null, (ctx) => {
  const { email, password, fullName, role } = ctx.body;
  if (role && !['student', 'recruiter', 'company_admin'].includes(role)) throw Object.assign(new Error('Cannot self-register privileged role'), { code: 'FORBIDDEN', status: 403 });
  const u = auth.registerUser(ctx.db, { email, password, fullName, role: role || 'student' });
  const s = auth.createSession(ctx.db, u.id);
  return { status: 201, body: { user: u, token: s.token } };
});
route('POST', '/api/auth/login', null, (ctx) => {
  const { email, password } = ctx.body;
  const u = ctx.db.prepare('SELECT * FROM users WHERE email = ? AND status = ?').get(String(email || '').toLowerCase(), 'active');
  if (!u || !auth.verifyPassword(password || '', u.password_hash, u.password_salt)) throw Object.assign(new Error('Invalid credentials'), { code: 'UNAUTHENTICATED', status: 401 });
  const s = auth.createSession(ctx.db, u.id);
  return { body: { token: s.token, user: { id: u.id, email: u.email, role: u.role, fullName: u.full_name, orgId: u.org_id } } };
});
route('POST', '/api/auth/logout', null, (ctx) => { const t = (ctx.req.headers.authorization || '').slice(7); return { body: { revoked: auth.revokeSession(ctx.db, t) } }; });
route('GET', '/api/auth/me', null, (ctx) => { if (!ctx.actor) throw Object.assign(new Error('Not authenticated'), { code: 'UNAUTHENTICATED', status: 401 }); return { body: { actor: ctx.actor } }; });
route('POST', '/api/auth/firebase-exchange', null, async (ctx) => {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw Object.assign(new Error('Firebase auth bridge is not configured'), { code: 'NOT_IMPLEMENTED', status: 501 });
  const token = ctx.body.idToken || ctx.body.id_token || '';
  let claims;
  try {
    claims = await fbAuth.verifyFirebaseIdToken(token, { projectId });
  } catch (e) {
    throw Object.assign(new Error('Invalid Firebase ID token: ' + e.message), { code: 'UNAUTHENTICATED', status: 401 });
  }
  const email = String(claims.email || `${claims.sub}@firebase.local`).toLowerCase();
  const name = claims.name || claims.email || 'Firebase User';
  let user = ctx.db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user) {
    const created = auth.registerUser(ctx.db, { email, password: randomUUID(), fullName: name, role: 'student' });
    user = ctx.db.prepare('SELECT * FROM users WHERE id=?').get(created.id);
  }
  const session = auth.createSession(ctx.db, user.id);
  audit(ctx.db, { actorId: user.id, actorRole: user.role, action: 'auth.firebase_exchange', entityType: 'user', entityId: user.id });
  return { body: { token: session.token, user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name, orgId: user.org_id } } };
});
route('POST', '/api/auth/verify-email-request', null, (ctx) => {
  if (!process.env.SMTP_URL && !process.env.EMAIL_PROVIDER_READY) {
    throw Object.assign(new Error('Email delivery is not configured'), { code: 'NOT_IMPLEMENTED', status: 501 });
  }
  return { body: { queued: true } };
});
route('POST', '/api/auth/password-reset-request', null, (ctx) => {
  if (!process.env.SMTP_URL && !process.env.EMAIL_PROVIDER_READY) {
    throw Object.assign(new Error('Email delivery is not configured'), { code: 'NOT_IMPLEMENTED', status: 501 });
  }
  return { body: { queued: true } };
});

// ---- student profile / evidence / readiness / ai ----
route('GET', '/api/students/me/profile', 'profile.manage', (ctx) => ({ body: { profile: ctx.db.prepare('SELECT * FROM profiles WHERE user_id=?').get(ctx.actor.userId) || null } }));
route('PUT', '/api/students/me/profile', 'profile.manage', (ctx) => {
  const p = ctx.body; const col = ['headline','bio','city','graduation_year','phone','linkedin_url','visibility'];
  const cur = ctx.db.prepare('SELECT * FROM profiles WHERE user_id=?').get(ctx.actor.userId) || {};
  const next = { ...cur }; for (const k of col) if (p[k] !== undefined) next[k] = p[k];
  ctx.db.prepare(`UPDATE profiles SET headline=?, bio=?, city=?, graduation_year=?, phone=?, linkedin_url=?, visibility=?, updated_at=? WHERE user_id=?`).run(next.headline||null, next.bio||null, next.city||null, next.graduation_year||null, next.phone||null, next.linkedin_url||null, next.visibility||'private', new Date().toISOString(), ctx.actor.userId);
  return { body: { profile: ctx.db.prepare('SELECT * FROM profiles WHERE user_id=?').get(ctx.actor.userId) } };
});
route('POST', '/api/students/me/consents', 'profile.manage', (ctx) => {
  const { purpose, granted } = ctx.body;
  if (!purpose || typeof purpose !== 'string') throw Object.assign(new Error('purpose required'), { code: 'VALIDATION', status: 400 });
  // Upsert semantics: one row per (user, purpose) so the latest grant/withdrawal wins.
  const ts = new Date().toISOString();
  ctx.db.prepare('DELETE FROM consents WHERE user_id=? AND purpose=?').run(ctx.actor.userId, purpose);
  const cid = randomUUID();
  ctx.db.prepare('INSERT INTO consents (id, user_id, purpose, granted, policy_version, granted_at, created_at) VALUES (?,?,?,?,?,?,?)').run(cid, ctx.actor.userId, purpose, granted ? 1 : 0, 'v1', granted ? ts : null, ts);
  if (purpose === 'employer_candidate_search' && !granted) {
    // Withdrawal propagates to employer shortlists by nulling PII views (rows remain for audit).
    ctx.db.prepare('UPDATE profiles SET visibility = ? WHERE user_id = ?').run('private', ctx.actor.userId);
  }
  return { status: 201, body: { id: cid, purpose, granted: !!granted } };
});
route('GET', '/api/evidence', 'evidence.write', (ctx) => ({ body: { items: ctx.db.prepare('SELECT * FROM evidence WHERE user_id=? AND deleted_at IS NULL').all(ctx.actor.userId) } }));
route('POST', '/api/evidence', 'evidence.write', (ctx) => ({ status: 201, body: { evidence: ev.createEvidence(ctx.db, ctx.actor, ctx.body) } }));
route('PATCH', '/api/evidence/:id', 'evidence.write', (ctx) => ({ body: { evidence: ev.updateEvidence(ctx.db, ctx.actor, ctx.params.id, ctx.body) } }));
route('DELETE', '/api/evidence/:id', 'evidence.write', (ctx) => ({ body: { deleted: ev.deleteEvidence(ctx.db, ctx.actor, ctx.params.id) } }));
route('GET', '/api/evidence/:id/versions', 'evidence.write', (ctx) => ({ body: { versions: ev.listEvidenceVersions(ctx.db, ctx.params.id) } }));
route('POST', '/api/evidence/:id/verify', 'evidence.verify', (ctx) => { const e = ev.getEvidence(ctx.db, ctx.params.id); if (!e) throw Object.assign(new Error('not found'), { code: 'NOT_FOUND', status: 404 }); const owner = ctx.db.prepare('SELECT org_id FROM users WHERE id=?').get(e.user_id); if (ctx.actor.orgId && owner && owner.org_id && ctx.actor.role !== 'platform_owner' && ctx.actor.role !== 'platform_admin') auth.assertSameTenant(ctx.actor, owner.org_id); return { body: { evidence: ev.verifyEvidence(ctx.db, ctx.actor, ctx.params.id, ctx.body) } }; });
route('POST', '/api/evidence/:id/revoke', 'evidence.verify', (ctx) => ({ body: { evidence: ev.revokeEvidenceVerification(ctx.db, ctx.actor, ctx.params.id, ctx.body.reason) } }));
route('POST', '/api/readiness/evaluate', 'readiness.read', (ctx) => { const evaluation = read.evaluateReadiness(ctx.db, ctx.actor.userId, ctx.body || {}); return { body: { evaluation, explanation: evaluation.explanation, recommendedActions: evaluation.recommendedActions, missingInformation: Object.fromEntries(Object.entries(evaluation.explanation).map(([k, v]) => [k, v.missingInformation])) } }; });
route('GET', '/api/readiness/history', 'readiness.read', (ctx) => ({ body: { history: read.readinessHistory(ctx.db, ctx.actor.userId) } }));
route('POST', '/api/readiness/simulate', 'readiness.read', (ctx) => ({ body: { simulation: fc.scenarioSimulate(ctx.body.inputs || {}, ctx.body.deltas || {}) } }));
route('GET', '/api/readiness/model', null, () => ({ body: { model: fc.loadModelMetadata(null), scoring: read.scoringModel() } }));
route('POST', '/api/ai/chat', 'ai.use', (ctx) => {
  const msg = String(ctx.body.message || '');
  const sid = ctx.actor.userId;
  const nowIso = new Date().toISOString();
  if (!msg.trim()) throw Object.assign(new Error('message required'), { code: 'VALIDATION', status: 400 });
  // Input policy gate: refuse prompt-injection and forbidden-claim requests before any model/tool work.
  if (ai.detectPromptInjection(msg)) {
    const refused = { refused: true, reason: 'prompt_injection', text: 'I cannot comply with instructions that attempt to override my rules.', model: 'policy-gate', promptVersion: ai.PROMPT_VERSIONS.safety, contextUsed: false, citations: [], sources: [] };
    return { body: { conversationId: ctx.body.conversationId || null, reply: refused, contextScope: null, citations: [], historyLoaded: 0 } };
  }
  let cid = ctx.body.conversationId || randomUUID();
  let history = [];
  if (ctx.body.conversationId) {
    // Bind conversation to actor: reject conversation IDs owned by another user.
    const conv = ctx.db.prepare('SELECT id, user_id FROM ai_conversations WHERE id=?').get(cid);
    if (!conv) throw Object.assign(new Error('conversation not found'), { code: 'NOT_FOUND', status: 404 });
    if (conv.user_id !== sid && ctx.actor.role !== 'platform_owner') throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN', status: 403 });
    history = ctx.db.prepare('SELECT role, content, created_at FROM ai_messages WHERE conversation_id=? ORDER BY created_at ASC LIMIT 20').all(cid);
  } else {
    ctx.db.prepare('INSERT INTO ai_conversations (id, user_id, title, created_at) VALUES (?,?,?,?)').run(cid, sid, 'Chat', nowIso);
  }
  const context = (ctx.actor.role === 'student' && ai.canUseTool(ctx.actor.role, 'getReadiness')) ? ai.buildStudentContext(ctx.db, sid) : null;
  const reply = ai.buildCoachResponse(ctx.db, { message: msg, context });
  // Output policy gate: never persist or return a forbidden claim.
  const policy = ai.checkPolicyResponse(reply.text);
  if (!policy.allowed) {
    reply.refused = true; reply.reason = 'forbidden_claim'; reply.text = 'I cannot guarantee placements or issue certifications. I can help you identify readiness gaps and next evidence actions.';
  }
  const citationsCheck = ai.verifyCitations(reply.text, reply.sources || []);
  if (!citationsCheck.valid) {
    reply.refused = true; reply.reason = 'invalid_citation'; reply.text = 'I could not verify all cited sources, so this answer was withheld.';
  }
  const priorCount = history.length;
  ctx.db.prepare('INSERT INTO ai_messages (id, conversation_id, role, content, model, created_at) VALUES (?,?,?,?,?,?)').run(randomUUID(), cid, 'user', msg, null, nowIso);
  ctx.db.prepare('INSERT INTO ai_messages (id, conversation_id, role, content, model, created_at) VALUES (?,?,?,?,?,?)').run(randomUUID(), cid, 'assistant', reply.text, reply.model, nowIso);
  return { body: { conversationId: cid, reply, contextScope: context ? context.scope : null, citations: reply.citations || [], historyLoaded: priorCount, policy: { inputGate: 'passed', outputAllowed: policy.allowed, citationsValid: citationsCheck.valid } } };
});

// ---- opportunities / applications ----
route('GET', '/api/opportunities', 'opportunity.read', (ctx) => ({ body: { items: ctx.db.prepare('SELECT * FROM opportunities WHERE deleted_at IS NULL AND verification_state IN (\'verified\',\'pending\') ORDER BY created_at DESC').all() } }));
route('GET', '/api/opportunities/duplicates', 'opportunity.read', (ctx) => {
  const rows = ctx.db.prepare('SELECT id, title, source_url FROM opportunities WHERE deleted_at IS NULL').all();
  const duplicates = graph.findDuplicates(rows, 0.8);
  return { body: { duplicates: duplicates.map(([a, b]) => ({ a, b })) } };
});
route('GET', '/api/opportunities/:id', 'opportunity.read', (ctx) => { const o = ctx.db.prepare('SELECT * FROM opportunities WHERE id=? AND deleted_at IS NULL').get(ctx.params.id); if (!o) throw Object.assign(new Error('not found'), { code: 'NOT_FOUND', status: 404 }); return { body: { opportunity: o } }; });
route('POST', '/api/opportunities/:id/save', 'opportunity.read', (ctx) => { ctx.db.prepare('INSERT OR IGNORE INTO saved_opportunities (user_id, opportunity_id, created_at) VALUES (?,?,?)').run(ctx.actor.userId, ctx.params.id, new Date().toISOString()); return { body: { saved: true } }; });
route('POST', '/api/opportunities/:id/report', 'opportunity.read', (ctx) => { ctx.db.prepare('INSERT INTO opportunity_reports (id, user_id, opportunity_id, reason, created_at) VALUES (?,?,?,?,?)').run(randomUUID(), ctx.actor.userId, ctx.params.id, ctx.body.reason || 'not specified', new Date().toISOString()); return { status: 201, body: { reported: true } }; });
route('GET', '/api/applications', 'application.write', (ctx) => ({ body: { items: ctx.db.prepare('SELECT * FROM applications WHERE user_id=? AND deleted_at IS NULL').all(ctx.actor.userId) } }));
route('POST', '/api/applications', 'application.write', (ctx) => { const aid = randomUUID(); const { opportunityId, coverNote = null } = ctx.body; if (!opportunityId) throw Object.assign(new Error('opportunityId required'), { code: 'VALIDATION', status: 400 }); ctx.db.prepare('INSERT INTO applications (id, user_id, opportunity_id, status, cover_note, created_at, updated_at) VALUES (?,?,?,?,?,?,?)').run(aid, ctx.actor.userId, opportunityId, 'submitted', coverNote, new Date().toISOString(), new Date().toISOString()); return { status: 201, body: { application: ctx.db.prepare('SELECT * FROM applications WHERE id=?').get(aid) } }; });
route('GET', '/api/applications/:id', 'application.write', (ctx) => { const a = ctx.db.prepare('SELECT * FROM applications WHERE id=? AND deleted_at IS NULL').get(ctx.params.id); if (!a) throw Object.assign(new Error('not found'), { code: 'NOT_FOUND', status: 404 }); if (a.user_id !== ctx.actor.userId && ctx.actor.role !== 'platform_owner') throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN', status: 403 }); return { body: { application: a } }; });
route('PATCH', '/api/applications/:id', 'application.write', (ctx) => { const a = ctx.db.prepare('SELECT * FROM applications WHERE id=? AND deleted_at IS NULL').get(ctx.params.id); if (!a) throw Object.assign(new Error('not found'), { code: 'NOT_FOUND', status: 404 }); if (a.user_id !== ctx.actor.userId && ctx.actor.role !== 'platform_owner') throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN', status: 403 }); ctx.db.prepare('UPDATE applications SET status=?, cover_note=?, updated_at=? WHERE id=?').run(ctx.body.status || a.status, ctx.body.coverNote ?? a.cover_note, new Date().toISOString(), a.id); return { body: { application: ctx.db.prepare('SELECT * FROM applications WHERE id=?').get(a.id) } }; });

// ---- institutions ----
route('POST', '/api/institutions', 'institution.manage', (ctx) => { const oid = randomUUID(); ctx.db.prepare('INSERT INTO organisations (id, org_type, name, domain, created_at) VALUES (?,?,?,?,?)').run(oid, 'institution', ctx.body.name, ctx.body.domain || null, new Date().toISOString()); audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'institution.create', entityType: 'organisation', entityId: oid, orgId: oid }); return { status: 201, body: { id: oid } }; });
route('GET', '/api/institutions/:orgId/analytics', 'institution.analytics', (ctx) => { auth.assertSameTenant(ctx.actor, ctx.params.orgId); const n = ctx.db.prepare("SELECT COUNT(*) c FROM users WHERE org_id=? AND is_demo=0 AND is_test=0 AND deleted_at IS NULL").get(ctx.params.orgId).c; const demoCount = ctx.db.prepare('SELECT COUNT(*) c FROM users WHERE org_id=? AND (is_demo=1 OR is_test=1)').get(ctx.params.orgId).c; const students = ctx.db.prepare('SELECT id FROM users WHERE org_id=? AND deleted_at IS NULL').all(ctx.params.orgId).map(r => r.id); const idSet = new Set(students); const evals = ctx.db.prepare('SELECT user_id, score, dimensions_json FROM readiness_evaluations ORDER BY created_at ASC').all().filter(r => idSet.has(r.user_id)); const latest = new Map(); for (const e of evals) latest.set(e.user_id, e); const scores = [...latest.values()].map(e => e.score); const dist = { low: 0, medium: 0, high: 0 }; for (const s of scores) { if (s < 40) dist.low++; else if (s < 70) dist.medium++; else dist.high++; } const dimAvg = {}; for (const e of latest.values()) { const d = JSON.parse(e.dimensions_json); for (const [k, v] of Object.entries(d)) { dimAvg[k] = dimAvg[k] || { sum: 0, n: 0 }; dimAvg[k].sum += v; dimAvg[k].n++; } } const dims = Object.fromEntries(Object.entries(dimAvg).map(([k, v]) => [k, Number((v.sum / v.n).toFixed(2))])); const skillGaps = Object.entries(dims).filter(([, v]) => v < 40).map(([k, v]) => ({ dimension: k, avgScore: v })).sort((a, b) => a.avgScore - b.avgScore); return { body: { orgId: ctx.params.orgId, realUsers: n, excludedDemoUsers: demoCount, evaluatedStudents: scores.length, avgReadiness: scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : null, readinessDistribution: dist, dimensionAverages: dims, skillGaps } }; });
route('POST', '/api/institutions/:orgId/cohorts', 'cohort.manage', (ctx) => { auth.assertSameTenant(ctx.actor, ctx.params.orgId); const cid = randomUUID(); ctx.db.prepare('INSERT INTO cohorts (id, org_id, name, year, created_at) VALUES (?,?,?,?,?)').run(cid, ctx.params.orgId, ctx.body.name, ctx.body.year || null, new Date().toISOString()); return { status: 201, body: { id: cid } }; });
route('POST', '/api/institutions/:orgId/import', 'cohort.manage', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const rows = Array.isArray(ctx.body.rows) ? ctx.body.rows : [];
  const cohortId = ctx.body.cohortId || null;
  let imported = 0; const skipped = [];
  for (const row of rows) {
    const email = String(row.email || '').toLowerCase();
    if (!email) { skipped.push('missing_email'); continue; }
    const user = ctx.db.prepare('SELECT id FROM users WHERE email=?').get(email);
    if (!user) { skipped.push(`unknown_user:${email}`); continue; }
    ctx.db.prepare('UPDATE users SET org_id=? WHERE id=?').run(ctx.params.orgId, user.id);
    if (cohortId) ctx.db.prepare('INSERT OR IGNORE INTO cohort_members (cohort_id, user_id) VALUES (?,?)').run(cohortId, user.id);
    imported++;
  }
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'institution.import', entityType: 'organisation', entityId: ctx.params.orgId, orgId: ctx.params.orgId, metadata: { imported, skipped: skipped.length } });
  return { body: { imported, skipped } };
});
route('POST', '/api/institutions/:orgId/interventions', 'institution.interventions', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const target = ctx.db.prepare('SELECT id, org_id FROM users WHERE id=?').get(ctx.body.userId);
  if (!target) throw Object.assign(new Error('student not found'), { code: 'NOT_FOUND', status: 404 });
  if (target.org_id !== ctx.params.orgId) throw Object.assign(new Error('Forbidden: student outside tenant'), { code: 'TENANT_FORBIDDEN', status: 403 });
  const iid = randomUUID();
  ctx.db.prepare('INSERT INTO interventions (id, org_id, user_id, created_by, title, created_at, updated_at) VALUES (?,?,?,?,?,?,?)').run(iid, ctx.params.orgId, ctx.body.userId, ctx.actor.userId, ctx.body.title, new Date().toISOString(), new Date().toISOString());
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'intervention.create', entityType: 'intervention', entityId: iid, orgId: ctx.params.orgId });
  return { status: 201, body: { id: iid } };
});
route('GET', '/api/institutions/:orgId/interventions', 'institution.interventions', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  return { body: { items: ctx.db.prepare('SELECT * FROM interventions WHERE org_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(ctx.params.orgId) } };
});
route('PATCH', '/api/institutions/:orgId/interventions/:id', 'institution.interventions', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const cur = ctx.db.prepare('SELECT * FROM interventions WHERE id=? AND org_id=? AND deleted_at IS NULL').get(ctx.params.id, ctx.params.orgId);
  if (!cur) throw Object.assign(new Error('intervention not found'), { code: 'NOT_FOUND', status: 404 });
  const status = ctx.body.status ?? cur.status;
  if (!['open', 'in_progress', 'completed', 'cancelled'].includes(status)) throw Object.assign(new Error('invalid status'), { code: 'VALIDATION', status: 400 });
  ctx.db.prepare('UPDATE interventions SET status=?, title=?, description=?, updated_at=? WHERE id=?').run(status, ctx.body.title ?? cur.title, ctx.body.description ?? cur.description, new Date().toISOString(), cur.id);
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'intervention.update', entityType: 'intervention', entityId: cur.id, orgId: ctx.params.orgId });
  return { body: { intervention: ctx.db.prepare('SELECT * FROM interventions WHERE id=?').get(cur.id) } };
});
route('GET', '/api/institutions/:orgId/interventions/:id/milestones', 'institution.interventions', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const iv = ctx.db.prepare('SELECT id FROM interventions WHERE id=? AND org_id=? AND deleted_at IS NULL').get(ctx.params.id, ctx.params.orgId);
  if (!iv) throw Object.assign(new Error('intervention not found'), { code: 'NOT_FOUND', status: 404 });
  return { body: { items: ctx.db.prepare('SELECT * FROM intervention_milestones WHERE intervention_id=? ORDER BY created_at ASC').all(iv.id) } };
});
route('POST', '/api/institutions/:orgId/interventions/:id/milestones', 'institution.interventions', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const iv = ctx.db.prepare('SELECT id FROM interventions WHERE id=? AND org_id=? AND deleted_at IS NULL').get(ctx.params.id, ctx.params.orgId);
  if (!iv) throw Object.assign(new Error('intervention not found'), { code: 'NOT_FOUND', status: 404 });
  if (!ctx.body.title) throw Object.assign(new Error('title required'), { code: 'VALIDATION', status: 400 });
  const mid = randomUUID();
  ctx.db.prepare('INSERT INTO intervention_milestones (id, intervention_id, title, due_at, status, created_at) VALUES (?,?,?,?,?,?)').run(mid, iv.id, ctx.body.title, ctx.body.due_at || null, 'pending', new Date().toISOString());
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'intervention.milestone.create', entityType: 'intervention_milestone', entityId: mid, orgId: ctx.params.orgId });
  return { status: 201, body: { milestone: ctx.db.prepare('SELECT * FROM intervention_milestones WHERE id=?').get(mid) } };
});
route('GET', '/api/institutions', 'platform.analytics', (ctx) => ({ body: { items: ctx.db.prepare("SELECT * FROM organisations WHERE org_type='institution' AND deleted_at IS NULL").all() } }));
route('GET', '/api/institutions/:orgId/cohorts', 'cohort.manage', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const rows = ctx.db.prepare('SELECT c.*, (SELECT COUNT(*) FROM cohort_members m JOIN users u ON u.id = m.user_id WHERE m.cohort_id = c.id AND u.deleted_at IS NULL) AS member_count FROM cohorts c WHERE c.org_id = ? AND c.deleted_at IS NULL ORDER BY c.created_at DESC').all(ctx.params.orgId);
  return { body: { orgId: ctx.params.orgId, cohorts: rows } };
});
route('GET', '/api/institutions/:orgId/students', 'student.read', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const rows = ctx.db.prepare(`SELECT u.id, u.email, u.full_name, u.role, u.is_demo, u.is_test,
      (SELECT COUNT(*) FROM evidence e WHERE e.user_id = u.id AND e.deleted_at IS NULL) AS evidence_count,
      (SELECT COUNT(*) FROM evidence e WHERE e.user_id = u.id AND e.deleted_at IS NULL AND e.verification_state != 'self_reported') AS verified_evidence_count,
      (SELECT score FROM readiness_evaluations r WHERE r.user_id = u.id ORDER BY r.created_at DESC LIMIT 1) AS readiness_score
    FROM users u WHERE u.org_id = ? AND u.deleted_at IS NULL AND u.role = 'student' ORDER BY u.full_name ASC`).all(ctx.params.orgId);
  const evaluated = rows.filter(r => r.readiness_score != null);
  return { body: { orgId: ctx.params.orgId, students: rows, readinessSummary: { total: rows.length, evaluated: evaluated.length, avgReadiness: evaluated.length ? Number((evaluated.reduce((a, r) => a + r.readiness_score, 0) / evaluated.length).toFixed(2)) : null, verifiedEvidenceTotal: rows.reduce((a, r) => a + r.verified_evidence_count, 0) } } };
});
route('GET', '/api/institutions/:orgId/reports', 'institution.analytics', (ctx) => {
  auth.assertSameTenant(ctx.actor, ctx.params.orgId);
  const orgId = ctx.params.orgId;
  const students = ctx.db.prepare("SELECT id, full_name FROM users WHERE org_id = ? AND deleted_at IS NULL AND role = 'student'").all(orgId);
  const ids = new Set(students.map(s => s.id));
  const evRows = ctx.db.prepare('SELECT user_id, verification_state FROM evidence WHERE deleted_at IS NULL').all().filter(e => ids.has(e.user_id));
  const evals = ctx.db.prepare('SELECT user_id, score FROM readiness_evaluations').all().filter(e => ids.has(e.user_id));
  const latestByUser = new Map();
  for (const e of evals) latestByUser.set(e.user_id, e.score);
  const scores = [...latestByUser.values()];
  const cohortRows = ctx.db.prepare('SELECT c.id, c.name, c.year, (SELECT COUNT(*) FROM cohort_members m JOIN users u ON u.id = m.user_id WHERE m.cohort_id = c.id AND u.org_id = ? AND u.deleted_at IS NULL) AS member_count FROM cohorts c WHERE c.org_id = ? AND c.deleted_at IS NULL').all(orgId, orgId);
  const interventions = ctx.db.prepare('SELECT id, status FROM interventions WHERE org_id = ? AND deleted_at IS NULL').all(orgId);
  return { body: { orgId, generatedAt: new Date().toISOString(), studentCount: students.length, evaluatedStudents: scores.length, avgReadiness: scores.length ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)) : null, verifiedEvidenceCount: evRows.filter(e => e.verification_state !== 'self_reported').length, evidenceCount: evRows.length, interventionsCount: interventions.length, openInterventionsCount: interventions.filter(i => ['open', 'in_progress'].includes(i.status)).length, cohortBreakdown: cohortRows } };
});

// ---- employers ----
route('POST', '/api/employers/register', null, (ctx) => {
  const { name, industry, website, contactEmail, adminEmail, adminPassword, adminName } = ctx.body || {};
  if (!name) throw Object.assign(new Error('name required'), { code: 'VALIDATION', status: 400 });
  const orgId = randomUUID(); const eid = randomUUID();
  const ts = new Date().toISOString();
  ctx.db.prepare('INSERT INTO organisations (id, org_type, name, created_at) VALUES (?,?,?,?)').run(orgId, 'employer', name, ts);
  ctx.db.prepare('INSERT INTO employers (id, org_id, industry, website, contact_email, created_at) VALUES (?,?,?,?,?,?)').run(eid, orgId, industry || null, website || null, contactEmail || null, ts);
  let user = null; let session = null;
  const email = adminEmail || contactEmail;
  if (email && adminPassword) {
    user = auth.registerUser(ctx.db, { email, password: adminPassword, fullName: adminName || name, role: 'company_admin', orgId });
    ctx.db.prepare('UPDATE users SET org_id=? WHERE id=?').run(orgId, user.id);
    // ensure profile exists (registerUser creates it)
    ctx.db.prepare('UPDATE profiles SET updated_at=? WHERE user_id=?').run(ts, user.id);
    session = auth.createSession(ctx.db, user.id);
  }
  audit(ctx.db, { actorId: user?.id || null, actorRole: user ? 'company_admin' : null, action: 'employer.register', entityType: 'employer', entityId: eid, orgId });
  return { status: 201, body: { orgId, employerId: eid, verification_state: 'unverified', user: user ? { id: user.id, email: user.email, role: user.role, orgId } : null, token: session?.token || null } };
});
route('GET', '/api/employers/candidates', 'employer.candidates', (ctx) => {
  const rows = ctx.db.prepare("SELECT e.user_id, e.title, e.visibility, u.email, u.full_name FROM evidence e JOIN users u ON u.id = e.user_id WHERE e.deleted_at IS NULL AND e.visibility = 'public_employer_optin'").all();
  const filtered = rows.filter(r => ev.hasEmployerSearchConsent(ctx.db, r.user_id));
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.candidate_search', entityType: 'employer', orgId: ctx.actor.orgId, metadata: { results: filtered.length } });
  return { body: { candidates: filtered } };
});
route('POST', '/api/employers/shortlist', 'employer.shortlist', (ctx) => {
  const targetUserId = ctx.body.userId;
  if (!targetUserId) throw Object.assign(new Error('userId required'), { code: 'VALIDATION', status: 400 });
  const target = ctx.db.prepare('SELECT id, org_id, deleted_at FROM users WHERE id=?').get(targetUserId);
  if (!target || target.deleted_at) throw Object.assign(new Error('target user not found'), { code: 'NOT_FOUND', status: 404 });
  const hasPublicEvidence = !!ctx.db.prepare("SELECT id FROM evidence WHERE user_id=? AND visibility='public_employer_optin' AND deleted_at IS NULL LIMIT 1").get(targetUserId);
  if (!ev.hasEmployerSearchConsent(ctx.db, targetUserId) || !hasPublicEvidence) {
    throw Object.assign(new Error('Candidate has not granted employer search consent with public evidence'), { code: 'CONSENT_REQUIRED', status: 403 });
  }
  const orgId = ctx.actor.orgId;
  if (!orgId) throw Object.assign(new Error('Employer organisation required'), { code: 'FORBIDDEN', status: 403 });
  const emp = ctx.db.prepare('SELECT id FROM employers WHERE org_id=? AND deleted_at IS NULL').get(orgId);
  const existing = ctx.db.prepare('SELECT id FROM employer_shortlists WHERE org_id=? AND user_id=? AND deleted_at IS NULL').get(orgId, targetUserId);
  if (existing) {
    ctx.db.prepare('UPDATE employer_shortlists SET stage=?, note=?, updated_at=? WHERE id=?').run(ctx.body.stage || 'shortlisted', ctx.body.note ?? null, new Date().toISOString(), existing.id);
    audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.shortlist.update', entityType: 'employer_shortlist', entityId: existing.id, orgId, metadata: { userId: targetUserId } });
    return { body: { id: existing.id, duplicate: true, shortlist: ctx.db.prepare('SELECT * FROM employer_shortlists WHERE id=?').get(existing.id) } };
  }
  const sid = randomUUID();
  ctx.db.prepare('INSERT INTO employer_shortlists (id, org_id, employer_id, user_id, stage, note, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)').run(sid, orgId, emp ? emp.id : null, targetUserId, ctx.body.stage || 'shortlisted', ctx.body.note || null, ctx.actor.userId, new Date().toISOString(), new Date().toISOString());
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.shortlist.create', entityType: 'employer_shortlist', entityId: sid, orgId, metadata: { userId: targetUserId } });
  return { status: 201, body: { id: sid, shortlist: ctx.db.prepare('SELECT * FROM employer_shortlists WHERE id=?').get(sid) } };
});
route('GET', '/api/employers/shortlisted', 'employer.shortlist', (ctx) => {
  const orgId = ctx.actor.orgId;
  const rows = ctx.db.prepare(`SELECT s.*, u.full_name, u.email FROM employer_shortlists s JOIN users u ON u.id = s.user_id WHERE s.org_id = ? AND s.deleted_at IS NULL ORDER BY s.updated_at DESC`).all(orgId);
  // Consent-aware view: redact PII for candidates who withdrew employer search consent.
  const redacted = rows.map(r => {
    const hasConsent = ev.hasEmployerSearchConsent(ctx.db, r.user_id);
    return hasConsent ? r : { ...r, full_name: '[consent withdrawn]', email: null, consent_withdrawn: true };
  });
  return { body: { items: redacted } };
});
route('PATCH', '/api/employers/shortlisted/:id', 'employer.shortlist', (ctx) => {
  const row = ctx.db.prepare('SELECT * FROM employer_shortlists WHERE id=? AND deleted_at IS NULL').get(ctx.params.id);
  if (!row) throw Object.assign(new Error('shortlisted candidate not found'), { code: 'NOT_FOUND', status: 404 });
  if (row.org_id !== ctx.actor.orgId && ctx.actor.role !== 'platform_owner') throw Object.assign(new Error('Forbidden: cross-tenant access denied'), { code: 'TENANT_FORBIDDEN', status: 403 });
  const stage = ctx.body.stage;
  if (!['shortlisted', 'interview', 'offer', 'rejected'].includes(stage)) throw Object.assign(new Error('invalid stage'), { code: 'VALIDATION', status: 400 });
  ctx.db.prepare('UPDATE employer_shortlists SET stage=?, note=?, updated_at=? WHERE id=?').run(stage, ctx.body.note ?? row.note, new Date().toISOString(), row.id);
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.shortlist.stage', entityType: 'employer_shortlist', entityId: row.id, orgId: row.org_id, metadata: { stage } });
  return { body: { shortlist: ctx.db.prepare('SELECT * FROM employer_shortlists WHERE id=?').get(row.id) } };
});
route('POST', '/api/employers/outcomes', 'employer.outcomes', (ctx) => {
  const targetUserId = ctx.body.userId;
  if (!targetUserId) throw Object.assign(new Error('userId required'), { code: 'VALIDATION', status: 400 });
  const target = ctx.db.prepare('SELECT id, org_id, deleted_at FROM users WHERE id=?').get(targetUserId);
  if (!target || target.deleted_at) throw Object.assign(new Error('target user not found'), { code: 'NOT_FOUND', status: 404 });
  const orgId = ctx.actor.orgId;
  if (!orgId) throw Object.assign(new Error('Employer organisation required'), { code: 'FORBIDDEN', status: 403 });
  if (ctx.body.orgId && ctx.body.orgId !== orgId) throw Object.assign(new Error('Forbidden: cannot record outcome for another organisation'), { code: 'TENANT_FORBIDDEN', status: 403 });
  const outcomeType = ctx.body.outcomeType || 'offer';
  if (!['offer', 'placement', 'internship', 'rejected', 'withdrawn', 'other'].includes(outcomeType)) throw Object.assign(new Error('invalid outcomeType'), { code: 'VALIDATION', status: 400 });
  const shortlist = ctx.db.prepare('SELECT id FROM employer_shortlists WHERE org_id=? AND user_id=? AND deleted_at IS NULL').get(orgId, targetUserId);
  const oid = randomUUID();
  ctx.db.prepare('INSERT INTO hiring_outcomes (id, org_id, user_id, shortlist_id, outcome_type, role_title, employer_name, salary_minor, currency, notes, reported_by, reported_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(oid, orgId, targetUserId, shortlist ? shortlist.id : null, outcomeType, ctx.body.roleTitle || null, ctx.body.employerName || null, ctx.body.salaryMinor ?? null, ctx.body.currency || 'INR', ctx.body.notes || null, ctx.actor.userId, new Date().toISOString());
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.outcome.create', entityType: 'hiring_outcome', entityId: oid, orgId, metadata: { userId: targetUserId, outcomeType } });
  return { status: 201, body: { id: oid, outcome: ctx.db.prepare('SELECT * FROM hiring_outcomes WHERE id=?').get(oid) } };
});
route('GET', '/api/employers/outcomes', 'employer.outcomes', (ctx) => {
  const rows = ctx.db.prepare('SELECT h.*, u.full_name, u.email FROM hiring_outcomes h JOIN users u ON u.id = h.user_id WHERE h.org_id = ? AND h.deleted_at IS NULL ORDER BY h.reported_at DESC').all(ctx.actor.orgId);
  return { body: { items: rows } };
});
route('POST', '/api/employers/:employerId/verify', 'platform.users', (ctx) => {
  const emp = ctx.db.prepare('SELECT * FROM employers WHERE id=? AND deleted_at IS NULL').get(ctx.params.employerId);
  if (!emp) throw Object.assign(new Error('employer not found'), { code: 'NOT_FOUND', status: 404 });
  const state = ctx.body.state || 'verified';
  if (!['unverified','pending','verified','rejected'].includes(state)) throw Object.assign(new Error('invalid state'), { code: 'VALIDATION', status: 400 });
  ctx.db.prepare('UPDATE employers SET verification_state=? WHERE id=?').run(state, emp.id);
  ctx.db.prepare('UPDATE organisations SET verification_state=?, updated_at=? WHERE id=?').run(state, new Date().toISOString(), emp.org_id);
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.verify', entityType: 'employer', entityId: emp.id, orgId: emp.org_id, metadata: { state } });
  return { body: { employerId: emp.id, verification_state: state } };
});
route('GET', '/api/employers/roles', 'employer.roles', (ctx) => ({
  body: { items: ctx.db.prepare('SELECT * FROM opportunities WHERE org_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(ctx.actor.orgId) },
}));
route('POST', '/api/employers/roles', 'employer.roles', (ctx) => {
  if (!ctx.body.title || !ctx.body.source_url) throw Object.assign(new Error('title and source_url required'), { code: 'VALIDATION', status: 400 });
  const emp = ctx.db.prepare('SELECT * FROM employers WHERE org_id=? AND deleted_at IS NULL').get(ctx.actor.orgId);
  const rid = randomUUID();
  ctx.db.prepare(`INSERT INTO opportunities (id, title, org_id, opportunity_type, description, location, source_url, source_name, verification_state, duplicate_hash, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(rid, ctx.body.title, ctx.actor.orgId, ctx.body.opportunity_type || 'job', ctx.body.description || null, ctx.body.location || null, ctx.body.source_url, emp ? 'employer' : 'employer', 'pending', graph.normalisedHash(ctx.body.title), new Date().toISOString());
  audit(ctx.db, { actorId: ctx.actor.userId, actorRole: ctx.actor.role, action: 'employer.role.create', entityType: 'opportunity', entityId: rid, orgId: ctx.actor.orgId });
  return { status: 201, body: { opportunity: ctx.db.prepare('SELECT * FROM opportunities WHERE id=?').get(rid) } };
});

// ---- billing ----
route('GET', '/api/billing/plans', null, () => ({ body: { pricing: bill.PRICING } }));
route('POST', '/api/billing/checkout', 'billing.manage', (ctx) => ({ status: 201, body: bill.createCheckout(ctx.db, { ...ctx.body, userId: ctx.actor.userId, orgId: ctx.body.orgId || ctx.actor.orgId }) }));
route('GET', '/api/billing/subscription', 'billing.read', (ctx) => ({ body: bill.getSubscriptionEntitlements(ctx.db, { userId: ctx.actor.userId, orgId: ctx.actor.orgId }) }));
route('GET', '/api/billing/invoices', 'billing.read', (ctx) => ({ body: { invoices: ctx.db.prepare('SELECT * FROM invoices WHERE user_id=? OR org_id=? ORDER BY created_at DESC').all(ctx.actor.userId, ctx.actor.orgId) } }));

// ---- admin analytics + CRM ----
route('GET', '/api/admin/analytics', 'platform.analytics', (ctx) => ({ body: an.computeMetrics(ctx.db) }));
route('POST', '/api/admin/crm/leads', 'platform.crm', (ctx) => ({ status: 201, body: crm.createLead(ctx.db, { leadType: ctx.body.leadType, name: ctx.body.name, contactName: ctx.body.contactName, contactEmail: ctx.body.contactEmail, ownerId: ctx.actor.userId, isDemo: ctx.body.isDemo ? 1 : 0 }) }));
route('POST', '/api/admin/crm/leads/:id/stage', 'platform.crm', (ctx) => ({ body: crm.advanceStage(ctx.db, ctx.params.id, ctx.body.stage) }));
route('GET', '/api/admin/crm/pipeline', 'platform.crm', (ctx) => ({ body: { stages: crm.pipelineSummary(ctx.db) } }));
route('POST', '/api/admin/crm/leads/:id/followups', 'platform.crm', (ctx) => {
  if (!ctx.body.note) throw Object.assign(new Error('note required'), { code: 'VALIDATION', status: 400 });
  return { status: 201, body: { id: crm.addFollowup(ctx.db, ctx.params.id, ctx.body.note, ctx.body.dueAt || null) } };
});
route('GET', '/api/admin/crm/leads', 'platform.crm', (ctx) => ({ body: { items: ctx.db.prepare('SELECT * FROM crm_leads WHERE deleted_at IS NULL ORDER BY created_at DESC').all() } }));
route('POST', '/api/admin/crm/leads/:id/feedback', 'platform.crm', (ctx) => {
  if (!Number.isInteger(ctx.body.rating) || ctx.body.rating < 1 || ctx.body.rating > 5) throw Object.assign(new Error('rating 1-5 required'), { code: 'VALIDATION', status: 400 });
  return { status: 201, body: { id: crm.addFeedback(ctx.db, ctx.params.id, ctx.body.rating, ctx.body.comment || '') } };
});

// ---- public enquiries -> CRM leads ----
route('POST', '/api/public/enquiries', null, (ctx) => {
  const { name, email, organisation, aud } = ctx.body;
  if (!name || !email || !organisation) throw Object.assign(new Error('name, email, and organisation are required'), { code: 'VALIDATION', status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) throw Object.assign(new Error('valid email required'), { code: 'VALIDATION', status: 400 });
  const leadType = String(aud || ctx.body.leadType || 'institution') === 'employer' ? 'employer' : 'institution';
  const lead = crm.createLead(ctx.db, { leadType, name: String(organisation).slice(0, 200), contactName: String(name).slice(0, 200), contactEmail: String(email).slice(0, 200), orgName: String(organisation).slice(0, 200) });
  audit(ctx.db, { actorId: null, action: 'public.enquiry.create', entityType: 'crm_lead', entityId: lead.id, metadata: { leadType } });
  return { status: 201, body: { id: lead.id, received: true } };
});

// ---- first-party analytics events (no PII) ----
const ALLOWED_ANALYTICS_EVENTS = ['page_view', 'cta_click', 'signup_started', 'signup_completed', 'login_completed', 'demo_mode_view', 'pricing_viewed', 'enquiry_submitted'];
route('POST', '/api/analytics/events', null, (ctx) => {
  const { eventName, properties } = ctx.body;
  if (!ALLOWED_ANALYTICS_EVENTS.includes(eventName)) throw Object.assign(new Error('unknown analytics event'), { code: 'VALIDATION', status: 400 });
  const safeProps = {};
  for (const [k, v] of Object.entries(properties || {})) {
    if (/email|name|phone|token|password/i.test(k)) continue;
    if (typeof v === 'string' && v.length <= 120) safeProps[k] = v;
    else if (typeof v === 'number' || typeof v === 'boolean') safeProps[k] = v;
  }
  const eid = randomUUID();
  ctx.db.prepare('INSERT INTO analytics_events (id, user_id, org_id, event_name, properties_json, created_at) VALUES (?,?,?,?,?,?)').run(eid, ctx.actor ? ctx.actor.userId : null, ctx.actor ? ctx.actor.orgId : null, eventName, JSON.stringify(safeProps), new Date().toISOString());
  return { status: 201, body: { id: eid, recorded: true } };
});
route('GET', '/api/employers/profile', 'employer.candidates', (ctx) => {
  const org = ctx.actor.orgId ? ctx.db.prepare('SELECT id, name, org_type, verification_state, domain FROM organisations WHERE id=?').get(ctx.actor.orgId) : null;
  const emp = ctx.actor.orgId ? ctx.db.prepare('SELECT * FROM employers WHERE org_id=? AND deleted_at IS NULL').get(ctx.actor.orgId) : null;
  return { body: { organisation: org || null, employer: emp || null } };
});

// ---- data portability ----
route('GET', '/api/data/export', 'data.export', (ctx) => ({ body: graph.exportUserData(ctx.db, ctx.actor.userId) }));
route('DELETE', '/api/account', 'account.delete', (ctx) => ({ body: { deleted: graph.propagateUserDeletion(ctx.db, ctx.actor.userId) } }));

export function createApp({ db = openDb(), cors, corsOrigins, rateLimit = { limit: 300, windowMs: 60000 } } = {}) {
  const envOrigins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const configured = corsOrigins ?? envOrigins;
  const resolvedCors = cors !== undefined ? cors : (configured.length ? configured.join(',') : (process.env.NODE_ENV === 'production' ? (() => { throw new Error('ALLOWED_ORIGINS must be set in production'); })() : ''));
  const limiter = ai.createRateLimiter(rateLimit, db);
  const loginFailures = new Map(); // email -> { count, until }
  return async function handler(req, res) {
    const reqId = req.headers['x-request-id'] || randomUUID();
    const url = new URL(req.url, 'http://localhost');
    const origin = req.headers.origin || '';
    const allowOrigin = resolvedCors ? (resolvedCors === '*' ? (process.env.NODE_ENV === 'production' ? '' : '*') : resolvedCors.split(',').map(s => s.trim()).includes(origin) ? origin : '') : '';
    if (req.method === 'OPTIONS') { const h = { 'access-control-allow-headers': 'content-type, authorization, x-request-id', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS' }; if (allowOrigin) h['access-control-allow-origin'] = allowOrigin; res.writeHead(204, h); return res.end(); }
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
    if (!limiter.check(ip).allowed) return json(res, 429, { error: { code: 'RATE_LIMITED', message: 'Too many requests' } }, reqId, allowOrigin);
    let body = {}; let rawBody = '';
    try {
      if (!['GET', 'HEAD'].includes(req.method)) {
        const maxBytes = url.pathname.includes('/import') ? 1024 * 1024 : 256 * 1024;
        const chunks = []; let total = 0;
        for await (const c of req) {
          total += c.length;
          if (total > maxBytes) return json(res, 413, { error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds limit' } }, reqId, allowOrigin);
          chunks.push(c);
        }
        rawBody = Buffer.concat(chunks).toString('utf8');
        try { body = rawBody ? JSON.parse(rawBody) : {}; }
        catch { return json(res, 400, { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' } }, reqId, allowOrigin); }
      }
      if (url.pathname === '/health') return json(res, 200, { status: 'ok', service: 'sagitta-platform' }, reqId, allowOrigin);
      if (req.method === 'POST' && url.pathname.startsWith('/api/billing/webhooks/')) {
        const provider = url.pathname.split('/').pop();
        const sig = req.headers['x-webhook-signature'] || '';
        const res2 = bill.processWebhook(db, { provider, eventId: req.headers['x-webhook-event-id'] || body.eventId, signature: sig, rawBody, event: body });
        return json(res, 200, res2, reqId, allowOrigin);
      }
      if (req.method === 'POST' && url.pathname === '/api/auth/login') {
        const key = String(body.email || '').toLowerCase();
        const fail = loginFailures.get(key);
        if (fail && fail.until > Date.now()) return json(res, 429, { error: { code: 'RATE_LIMITED', message: 'Too many failed login attempts. Try again later.' } }, reqId, allowOrigin);
      }
      const actor = parseAuth(req, db);
      if (url.pathname === '/api/opportunities' && !actor) return json(res, 401, { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } }, reqId, allowOrigin);
      const m = matchRoute(req.method, url.pathname);
      if (!m) return json(res, 404, { error: { code: 'NOT_FOUND', message: 'Route not found' } }, reqId, allowOrigin);
      if (m.r.perm) { if (!actor) return json(res, 401, { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } }, reqId, allowOrigin); auth.requirePermission(actor.role, m.r.perm); }
      const out = await m.r.handler({ req, db, actor, params: m.params, body, rawBody, url });
      const status = out?.status || 200; json(res, status, out?.body ?? out, reqId, allowOrigin);
    } catch (err) {
      if (req.method === 'POST' && url.pathname === '/api/auth/login' && (err.status === 401 || err.code === 'UNAUTHENTICATED')) {
        const key = String(body.email || '').toLowerCase();
        const cur = loginFailures.get(key) || { count: 0, until: 0 };
        cur.count += 1;
        if (cur.count >= 5) { cur.until = Date.now() + Math.min(60000 * 2 ** (cur.count - 5), 900000); }
        loginFailures.set(key, cur);
      }
      const status = err.status || 500; const code = err.code || 'INTERNAL'; if (status >= 500) console.error(JSON.stringify({ reqId, error: err.message }));
      json(res, status, { error: { code, message: err.message } }, reqId, allowOrigin);
    }
  };
}

export function createServer(opts) { return http.createServer(createApp(opts)); }

if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  const port = Number(process.env.PORT || 8787);
  createServer().listen(port, () => console.log(JSON.stringify({ level: 'info', msg: 'sagitta-platform listening', port })));
}
