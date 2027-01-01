import { id, now } from './db.mjs';

export const CRM_STAGES = ['new','contacted','discovery','demo','pilot_proposal','contract','renewal'];

export function createLead(db, { leadType, name, contactName = null, contactEmail = null, orgName = null, ownerId = null, isDemo = 0 }) {
  if (!['institution','employer'].includes(leadType)) { const e = new Error('invalid leadType'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const lid = id();
  db.prepare('INSERT INTO crm_leads (id, lead_type, name, contact_name, contact_email, org_name, stage, owner_id, is_demo, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(lid, leadType, name, contactName, contactEmail, orgName, 'new', ownerId, isDemo, now(), now());
  return getLead(db, lid);
}

export function getLead(db, lid) { return db.prepare('SELECT * FROM crm_leads WHERE id=? AND deleted_at IS NULL').get(lid) || null; }

export function advanceStage(db, lid, nextStage) {
  const lead = getLead(db, lid);
  if (!lead) { const e = new Error('lead not found'); e.code = 'NOT_FOUND'; e.status = 404; throw e; }
  if (!CRM_STAGES.includes(nextStage)) { const e = new Error('invalid stage'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  db.prepare('UPDATE crm_leads SET stage=?, updated_at=? WHERE id=?').run(nextStage, now(), lid);
  return getLead(db, lid);
}

export function addFollowup(db, lid, note, dueAt = null) { const fid = id(); db.prepare('INSERT INTO crm_followups (id, lead_id, due_at, note, created_at) VALUES (?,?,?,?,?)').run(fid, lid, dueAt, note, now()); return fid; }
export function addFeedback(db, lid, rating, comment = '') { const fid = id(); db.prepare('INSERT INTO crm_feedback (id, lead_id, rating, comment, created_at) VALUES (?,?,?,?,?)').run(fid, lid, rating, comment, now()); return fid; }
export function pipelineSummary(db) { return db.prepare('SELECT stage, COUNT(*) as count FROM crm_leads WHERE deleted_at IS NULL AND is_demo = 0 GROUP BY stage ORDER BY COUNT(*) DESC').all(); }
