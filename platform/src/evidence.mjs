import { id, now, audit } from './db.mjs';
import { assertSameTenant } from './auth.mjs';

const VISIBILITY = ['private', 'institution', 'public_employer_optin'];
const VERIFIERS = ['institution_owner','institution_admin','placement_director','placement_officer','faculty','platform_owner','platform_admin'];
const CONFIDENCE_BY_STATE = { self_reported: 0.2, platform_assessed: 0.6, institution_verified: 0.9, employer_verified: 0.95 };

export function createEvidence(db, actor, input) {
  if (!input.title || !input.evidence_type) { const e = new Error('title and evidence_type required'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const vis = input.visibility || 'private';
  if (!VISIBILITY.includes(vis)) { const e = new Error('invalid visibility'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const eid = id();
  db.prepare(`INSERT INTO evidence (id, user_id, title, evidence_type, description, source_url, provenance, visibility, verification_state, confidence, version, skill_id, competency_id, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(eid, actor.userId, input.title, input.evidence_type, input.description || null, input.source_url || null, input.provenance || 'user_submitted', vis, 'self_reported', 0.2, 1, input.skill_id || null, input.competency_id || null, now(), now());
  db.prepare('INSERT INTO evidence_versions (id, evidence_id, version, snapshot_json, changed_by, created_at) VALUES (?,?,?,?,?,?)').run(id(), eid, 1, JSON.stringify(input), actor.userId, now());
  audit(db, { actorId: actor.userId, actorRole: actor.role, action: 'evidence.create', entityType: 'evidence', entityId: eid });
  return getEvidence(db, eid);
}

export function getEvidence(db, eid) {
  const row = db.prepare('SELECT * FROM evidence WHERE id = ? AND deleted_at IS NULL').get(eid);
  return row || null;
}

export function updateEvidence(db, actor, eid, patch) {
  const ev = getEvidence(db, eid);
  if (!ev) { const e = new Error('evidence not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  if (ev.user_id !== actor.userId && actor.role !== 'platform_owner' && actor.role !== 'platform_admin') { const e = new Error('Forbidden'); e.code = 'FORBIDDEN'; e.status = 403; throw e; }
  if (patch.visibility && !VISIBILITY.includes(patch.visibility)) { const e = new Error('invalid visibility'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const version = ev.version + 1;
  const next = { ...ev, title: patch.title ?? ev.title, description: patch.description ?? ev.description, source_url: patch.source_url ?? ev.source_url, visibility: patch.visibility ?? ev.visibility };
  db.prepare('UPDATE evidence SET title=?, description=?, source_url=?, visibility=?, version=?, updated_at=? WHERE id=?').run(next.title, next.description, next.source_url, next.visibility, version, now(), eid);
  db.prepare('INSERT INTO evidence_versions (id, evidence_id, version, snapshot_json, changed_by, created_at) VALUES (?,?,?,?,?,?)').run(id(), eid, version, JSON.stringify(patch), actor.userId, now());
  audit(db, { actorId: actor.userId, actorRole: actor.role, action: 'evidence.update', entityType: 'evidence', entityId: eid, metadata: { version } });
  return getEvidence(db, eid);
}

function assertCanActOnOwnerInTenant(db, actor, ownerUserId) {
  const owner = db.prepare('SELECT org_id FROM users WHERE id = ?').get(ownerUserId);
  if (!owner) { const e = new Error('owner not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  if (actor.role === 'platform_owner' || actor.role === 'platform_admin') return true;
  if (owner.org_id && actor.orgId !== owner.org_id) {
    const e = new Error('Forbidden: cross-tenant access denied'); e.code = 'TENANT_FORBIDDEN'; e.status = 403; throw e;
  }
  return true;
}

export function verifyEvidence(db, actor, eid, { state, note = null } = {}) {
  const target = state || 'institution_verified';
  if (!['platform_assessed','institution_verified','employer_verified'].includes(target)) { const e = new Error('invalid verification_state'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  if (!VERIFIERS.includes(actor.role)) { const e = new Error('Forbidden: role cannot verify evidence'); e.code = 'FORBIDDEN'; e.status = 403; throw e; }
  const ev = getEvidence(db, eid);
  if (!ev) { const e = new Error('evidence not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  if (ev.user_id === actor.userId) { const e = new Error('Forbidden: self-verification not allowed'); e.code = 'FORBIDDEN'; e.status = 403; throw e; }
  assertCanActOnOwnerInTenant(db, actor, ev.user_id);
  db.prepare('UPDATE evidence SET verification_state=?, verified_by=?, verified_at=?, verification_note=?, confidence=?, version=?, updated_at=? WHERE id=?')
    .run(target, actor.userId, now(), note, CONFIDENCE_BY_STATE[target], ev.version + 1, now(), eid);
  db.prepare('INSERT INTO evidence_versions (id, evidence_id, version, snapshot_json, changed_by, created_at) VALUES (?,?,?,?,?,?)').run(id(), eid, ev.version + 1, JSON.stringify({ state: target, note }), actor.userId, now());
  audit(db, { actorId: actor.userId, actorRole: actor.role, action: 'evidence.verify', entityType: 'evidence', entityId: eid, metadata: { state: target } });
  return getEvidence(db, eid);
}

export function revokeEvidenceVerification(db, actor, eid, reason = 'revoked') {
  if (!VERIFIERS.includes(actor.role)) { const e = new Error('Forbidden'); e.code = 'FORBIDDEN'; e.status = 403; throw e; }
  const ev = getEvidence(db, eid);
  if (!ev) { const e = new Error('evidence not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  assertCanActOnOwnerInTenant(db, actor, ev.user_id);
  db.prepare('UPDATE evidence SET verification_state=?, verified_by=NULL, verified_at=NULL, verification_note=?, confidence=0.2, version=?, updated_at=? WHERE id=?')
    .run('self_reported', reason, ev.version + 1, now(), eid);
  audit(db, { actorId: actor.userId, actorRole: actor.role, action: 'evidence.revoke', entityType: 'evidence', entityId: eid, metadata: { reason } });
  return getEvidence(db, eid);
}

export function listEvidenceVersions(db, eid) {
  return db.prepare('SELECT * FROM evidence_versions WHERE evidence_id = ? ORDER BY version ASC').all(eid);
}

export function hasEmployerSearchConsent(db, userId) {
  const row = db.prepare("SELECT granted FROM consents WHERE user_id = ? AND purpose = 'employer_candidate_search' ORDER BY created_at DESC LIMIT 1").get(userId);
  const prof = db.prepare('SELECT visibility FROM profiles WHERE user_id = ? AND deleted_at IS NULL').get(userId);
  return !!(row && row.granted === 1 && prof && prof.visibility === 'public_employer_optin');
}

export function deleteEvidence(db, actor, eid) {
  const ev = getEvidence(db, eid);
  if (!ev) { const e = new Error('not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  if (ev.user_id !== actor.userId && actor.role !== 'platform_owner') { const e = new Error('Forbidden'); e.code = 'FORBIDDEN'; e.status = 403; throw e; }
  db.prepare('UPDATE evidence SET deleted_at=?, retention_until=? WHERE id=?').run(now(), new Date(Date.now() + 30 * 86400000).toISOString(), eid);
  audit(db, { actorId: actor.userId, actorRole: actor.role, action: 'evidence.delete', entityType: 'evidence', entityId: eid });
  return true;
}

export function propagateDeletion(db, userId) {
  let count = 0;
  for (const table of ['evidence', 'profiles', 'applications']) {
    const col = table === 'profiles' ? 'user_id' : 'user_id';
    const r = db.prepare(`UPDATE ${table} SET deleted_at = ? WHERE ${col} = ? AND deleted_at IS NULL`).run(now(), userId);
    count += Number(r.changes);
  }
  return count;
}
