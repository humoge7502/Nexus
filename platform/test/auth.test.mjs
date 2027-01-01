import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.mjs';
import * as auth from '../src/auth.mjs';

test('auth: password hash + verify, session lifecycle, RBAC, tenant', () => {
  const db = openDb();
  const u = auth.registerUser(db, { email: 's@example.com', password: 'secret123', fullName: 'S' });
  const row = db.prepare('SELECT * FROM users WHERE id=?').get(u.id);
  assert.equal(auth.verifyPassword('secret123', row.password_hash, row.password_salt), true);
  assert.equal(auth.verifyPassword('wrong', row.password_hash, row.password_salt), false);
  const s = auth.createSession(db, u.id);
  assert.equal(auth.validateSession(db, s.token)?.userId, u.id);
  assert.equal(auth.revokeSession(db, s.token), true);
  assert.equal(auth.validateSession(db, s.token), null);
  assert.equal(auth.hasPermission('student', 'readiness.read'), true);
  assert.equal(auth.hasPermission('student', 'evidence.verify'), false);
  assert.throws(() => auth.requirePermission('read_only_analyst', 'evidence.write'), /Forbidden/);
  assert.equal(auth.requirePermission('platform_owner', 'anything'), true);
  assert.equal(auth.assertSameTenant({ role: 'faculty', orgId: 'org1' }, 'org1'), true);
  assert.throws(() => auth.assertSameTenant({ role: 'faculty', orgId: 'org1' }, 'org2'), /cross-tenant/);
  assert.equal(auth.assertSameTenant({ role: 'platform_admin', orgId: null }, 'org2'), true);
});
