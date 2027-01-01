import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, id, now } from '../src/db.mjs';
import { registerUser } from '../src/auth.mjs';
import * as ev from '../src/evidence.mjs';
import * as read from '../src/readiness.mjs';

test('evidence: create, versioned update, verify workflow and revoke', () => {
  const db = openDb();
  db.prepare("INSERT INTO organisations (id, org_type, name, created_at) VALUES ('org1','institution','Org1',?)").run(now());
  const student = registerUser(db, { email: 'st@example.com', password: 'p', fullName: 'S' });
  const faculty = registerUser(db, { email: 'f@example.com', password: 'p', fullName: 'F', role: 'faculty', orgId: 'org1' });
  const e = ev.createEvidence(db, { userId: student.id, role: 'student' }, { title: 'Hackathon', evidence_type: 'project', visibility: 'institution' });
  assert.equal(e.verification_state, 'self_reported');
  const e2 = ev.updateEvidence(db, { userId: student.id, role: 'student' }, e.id, { title: 'Hackathon 2' });
  assert.equal(e2.version, 2);
  assert.equal(ev.listEvidenceVersions(db, e.id).length, 2);
  assert.throws(() => ev.verifyEvidence(db, { userId: student.id, role: 'student' }, e.id), /Forbidden/);
  assert.throws(() => ev.verifyEvidence(db, { userId: student.id, role: 'faculty', orgId: 'org1' }, e.id), /self-verification/);
  const verifier = registerUser(db, { email: 'f2@example.com', password: 'p', fullName: 'F2', role: 'faculty', orgId: 'org1' });
  const v = ev.verifyEvidence(db, { userId: verifier.id, role: 'faculty', orgId: 'org1' }, e.id, { state: 'institution_verified', note: 'checked' });
  assert.equal(v.verification_state, 'institution_verified');
  assert.ok(v.confidence > e.confidence);
  const r = ev.revokeEvidenceVerification(db, { userId: verifier.id, role: 'faculty' }, e.id, 'found false');
  assert.equal(r.verification_state, 'self_reported');
  const auditCount = db.prepare("SELECT COUNT(*) c FROM audit_events WHERE action LIKE 'evidence.%'").get().c;
  assert.ok(auditCount >= 4);
});

test('readiness: explainable deterministic + versioned', () => {
  const db = openDb();
  const u = registerUser(db, { email: 'r@example.com', password: 'p', fullName: 'R' });
  const a = read.evaluateReadiness(db, u.id);
  const b = read.evaluateReadiness(db, u.id);
  assert.equal(a.score, b.score);
  assert.equal(a.scoringModelVersion, '1.0.0');
  assert.ok(a.explanation.technical_skills.formula);
  assert.ok(Array.isArray(a.gaps));
  assert.match(a.methodology, /NOT predicted/);
  ev.createEvidence(db, { userId: u.id, role: 'student' }, { title: 'Proj', evidence_type: 'project' });
  const c = read.evaluateReadiness(db, u.id, { modelVersion: '1.1.0-beta', weights: { projects: 0.5 } });
  assert.equal(c.scoringModelVersion, '1.1.0-beta');
  assert.ok(c.score >= a.score);
  assert.ok(read.readinessHistory(db, u.id).length >= 3);
});
