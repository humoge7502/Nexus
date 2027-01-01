import { id, now, audit } from './db.mjs';

export function normalise(value = '') { return String(value).toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim(); }
export function normalisedHash(value = '') { let h = 2166136261; const s = normalise(value); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
export function jaccard(a = '', b = '') { const A = new Set(normalise(a).split(' ').filter(Boolean)); const B = new Set(normalise(b).split(' ').filter(Boolean)); if (!A.size && !B.size) return 1; let inter = 0; for (const x of A) if (B.has(x)) inter++; return inter / (A.size + B.size - inter); }
export function findDuplicates(rows, threshold = 0.8) { const dups = []; for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) { if (normalisedHash(rows[i].title || rows[i].name) === normalisedHash(rows[j].title || rows[j].name) || jaccard(rows[i].title || rows[i].name, rows[j].title || rows[j].name) >= threshold) dups.push([rows[i].id, rows[j].id]); } return dups; }
export function dataQualityChecks(record = {}) { const issues = []; for (const k of ['title', 'source_url']) if (!record[k]) issues.push(`missing_${k}`); if (record.source_url && !/^https?:\/\//.test(record.source_url)) issues.push('invalid_source_url'); return { ok: issues.length === 0, issues }; }
export function buildProvenance({ source, sourceUrl, collectedBy = 'system', collectedAt = now() } = {}) { return { source, sourceUrl, collectedBy, collectedAt, immutable: true }; }
export function consentAwareFilter(rows, userConsent = {}) { return rows.filter(r => r.visibility === 'public_employer_optin' && userConsent.employer_candidate_search === true); }
export function recordAuditEvent(db, event) { return audit(db, event); }
export function exportUserData(db, userId) {
  const user = db.prepare('SELECT id, email, full_name, role, org_id, created_at FROM users WHERE id=?').get(userId);
  if (!user) return null;
  return { exported_at: now(), user, profile: db.prepare('SELECT * FROM profiles WHERE user_id=?').get(userId), consent: db.prepare('SELECT * FROM consents WHERE user_id=?').all(userId), evidence: db.prepare('SELECT * FROM evidence WHERE user_id=?').all(userId), applications: db.prepare('SELECT * FROM applications WHERE user_id=?').all(userId), readiness: db.prepare('SELECT * FROM readiness_evaluations WHERE user_id=?').all(userId) };
}
export function propagateUserDeletion(db, userId) {
  const nowS = now();
  db.prepare("UPDATE users SET status='deleted', deleted_at=?, retention_until=? WHERE id=?").run(nowS, new Date(Date.now() + 30 * 86400000).toISOString(), userId);
  db.prepare("UPDATE evidence SET deleted_at=? WHERE user_id=? AND deleted_at IS NULL").run(nowS, userId);
  db.prepare("UPDATE applications SET deleted_at=? WHERE user_id=? AND deleted_at IS NULL").run(nowS, userId);
  db.prepare("UPDATE profiles SET deleted_at=? WHERE user_id=? AND deleted_at IS NULL").run(nowS, userId);
  db.prepare("UPDATE sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").run(nowS, userId);
  return true;
}
