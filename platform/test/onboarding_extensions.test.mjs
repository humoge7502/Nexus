import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.mjs';
import { createServer } from '../src/server.mjs';
import * as crm from '../src/crm.mjs';

async function start() {
  const db = openDb();
  const server = createServer({ db });
  await new Promise(r => server.listen(0, r));
  return { db, server, base: `http://127.0.0.1:${server.address().port}` };
}

test('self-serve employer register creates company_admin linked to new org and returns usable token', async () => {
  const { server, base } = await start();
  try {
    const r = await fetch(base + '/api/employers/register', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Acme Robotics', industry: 'Robotics', adminEmail: 'owner@acme.test', adminPassword: 'StrongPass1!' }),
    });
    assert.equal(r.status, 201);
    const body = await r.json();
    assert.ok(body.orgId); assert.ok(body.token); assert.equal(body.user.role, 'company_admin');
    const me = await fetch(base + '/api/auth/me', { headers: { authorization: 'Bearer ' + body.token } }).then(x => x.json());
    assert.equal(me.actor.role, 'company_admin');
    assert.equal(me.actor.orgId, body.orgId);
    const roles = await fetch(base + '/api/employers/roles', { headers: { authorization: 'Bearer ' + body.token } });
    assert.equal(roles.status, 200);
  } finally { await new Promise(r => server.close(r)); }
});

test('crm pipeline summary excludes demo leads', () => {
  const db = openDb();
  crm.createLead(db, { leadType: 'institution', name: '[DEMO] Fake', isDemo: 1 });
  crm.createLead(db, { leadType: 'institution', name: 'Real Lead', isDemo: 0 });
  const rows = crm.pipelineSummary(db);
  const total = rows.reduce((a, b) => a + Number(b.count), 0);
  assert.equal(total, 1);
});
