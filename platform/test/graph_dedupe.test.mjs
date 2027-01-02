import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, now } from '../src/db.mjs';
import { createServer } from '../src/server.mjs';
import { findDuplicates, normalisedHash } from '../src/graph.mjs';

test('E-33: graph dedupe identifies near-duplicate opportunity titles', () => {
  const rows = [
    { id: 'a', title: 'Software Engineering Intern - Summer 2027' },
    { id: 'b', title: 'Software Engineering Intern  Summer 2027' },
    { id: 'c', title: 'Product Design Fellowship' },
  ];
  const dups = findDuplicates(rows, 0.8);
  assert.equal(dups.length, 1);
  assert.deepEqual(dups[0], ['a', 'b']);
  assert.equal(normalisedHash('Software Engineering Intern  Summer 2027'), normalisedHash('Software Engineering Intern - Summer 2027'));
});

test('E-33: /api/opportunities/duplicates returns duplicate pairs for authenticated users', async () => {
  const db = openDb();
  const server = createServer({ db, cors: '' });
  await new Promise(r => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const reg = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'dup@test.com', password: 'StrongPass1!', fullName: 'Dup' }) }).then(r => r.json());
    const ts = now();
    db.prepare('INSERT INTO opportunities (id, title, opportunity_type, source_url, source_name, verification_state, duplicate_hash, created_at) VALUES (?,?,?,?,?,?,?,?)').run('o1', 'Backend Intern Role', 'internship', 'https://a.test/1', 'src', 'verified', normalisedHash('Backend Intern Role'), ts);
    db.prepare('INSERT INTO opportunities (id, title, opportunity_type, source_url, source_name, verification_state, duplicate_hash, created_at) VALUES (?,?,?,?,?,?,?,?)').run('o2', 'Backend Intern Role', 'internship', 'https://b.test/2', 'src', 'verified', normalisedHash('Backend Intern Role'), ts);
    const r = await fetch(base + '/api/opportunities/duplicates', { headers: { authorization: 'Bearer ' + reg.token } });
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.ok(body.duplicates.length >= 1);
  } finally { await new Promise(r => server.close(r)); }
});
