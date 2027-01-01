import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { id, now, audit } from './db.mjs';

export const ROLES = ['platform_owner','platform_admin','institution_owner','institution_admin','placement_director','placement_officer','faculty','department_head','student','auditor','read_only_analyst','recruiter','company_admin'];

// permission matrix
export const ROLE_PERMISSIONS = {
  platform_owner: ['*'],
  platform_admin: ['platform.analytics','platform.crm','platform.users','org.read','org.manage','billing.read','billing.manage','evidence.verify','opportunity.manage'],
  institution_owner: ['institution.manage','institution.analytics','institution.interventions','cohort.manage','evidence.verify','student.read','billing.read','billing.manage'],
  institution_admin: ['institution.analytics','institution.interventions','cohort.manage','evidence.verify','student.read','billing.read'],
  placement_director: ['institution.analytics','institution.interventions','cohort.manage','evidence.verify','student.read'],
  placement_officer: ['institution.interventions','cohort.manage','evidence.verify','student.read'],
  faculty: ['evidence.verify','student.read'],
  department_head: ['institution.analytics','evidence.verify','student.read'],
  student: ['profile.manage','evidence.write','readiness.read','application.write','opportunity.read','ai.use','billing.read','billing.manage','data.export','account.delete'],
  auditor: ['audit.read','institution.analytics','billing.read','platform.analytics'],
  read_only_analyst: ['institution.analytics','platform.analytics','billing.read'],
  recruiter: ['employer.candidates','employer.shortlist','employer.outcomes'],
  company_admin: ['employer.candidates','employer.shortlist','employer.outcomes','employer.roles','employer.manage','billing.read','billing.manage'],
};

export function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  return perms.includes('*') || perms.includes(permission);
}

export function requirePermission(role, permission) {
  if (!hasPermission(role, permission)) {
    const err = new Error(`Forbidden: role ${role} lacks permission ${permission}`);
    err.code = 'FORBIDDEN'; err.status = 403;
    throw err;
  }
  return true;
}

export function assertSameTenant(actor, targetOrgId) {
  if (actor.role === 'platform_owner' || actor.role === 'platform_admin' || actor.role === 'auditor' || actor.role === 'read_only_analyst') return true;
  if (!actor.orgId || !targetOrgId || actor.orgId !== targetOrgId) {
    const err = new Error('Forbidden: cross-tenant access denied');
    err.code = 'TENANT_FORBIDDEN'; err.status = 403;
    throw err;
  }
  return true;
}

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  const candidate = scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function createSession(db, userId, ttlSeconds = 60 * 60 * 24 * 7) {
  const token = randomBytes(32).toString('base64url');
  const sid = id();
  const expires = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  db.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?,?,?,?,?)').run(sid, userId, hashToken(token), expires, now());
  return { sessionId: sid, token, expiresAt: expires };
}

export function validateSession(db, token) {
  if (!token) return null;
  const row = db.prepare('SELECT s.id, s.user_id, s.expires_at, s.revoked_at, u.email, u.full_name, u.role, u.org_id, u.status, u.email_verified, u.is_demo, u.is_test FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').get(hashToken(token));
  if (!row) return null;
  if (row.revoked_at || row.status !== 'active' || new Date(row.expires_at).getTime() < Date.now()) return null;
  return { sessionId: row.id, userId: row.user_id, email: row.email, name: row.full_name, role: row.role, orgId: row.org_id, isDemo: !!row.is_demo, isTest: !!row.is_test };
}

export function revokeSession(db, token) {
  const res = db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').run(now(), hashToken(token));
  return res.changes > 0;
}

export function registerUser(db, { email, password, fullName, role = 'student', orgId = null, isDemo = 0, isTest = 0 }) {
  if (!email || !password || !fullName) { const e = new Error('email, password, fullName required'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  if (!ROLES.includes(role)) { const e = new Error('invalid role'); e.code = 'VALIDATION'; e.status = 400; throw e; }
  const uid = id();
  const { hash, salt } = hashPassword(password);
  db.prepare('INSERT INTO users (id, email, password_hash, password_salt, full_name, role, org_id, is_demo, is_test, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run(uid, email.toLowerCase(), hash, salt, fullName, role, orgId, isDemo, isTest, now());
  db.prepare('INSERT INTO profiles (user_id, updated_at) VALUES (?,?)').run(uid, now());
  audit(db, { actorId: uid, actorRole: role, action: 'user.register', entityType: 'user', entityId: uid, orgId });
  return { id: uid, email: email.toLowerCase(), fullName, role, orgId };
}
