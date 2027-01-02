import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createSign, randomUUID } from 'node:crypto';
import { verifyFirebaseIdToken, resetJwksCache } from '../src/firebase-auth.mjs';

function makeKey(kid) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' };
  return { kid, privateKey, jwk };
}
function signJwt(k, claims) {
  const h = Buffer.from(JSON.stringify({ alg: 'RS256', kid: k.kid, typ: 'JWT' })).toString('base64url');
  const p = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const s = createSign('RSA-SHA256').update(`${h}.${p}`).sign(k.privateKey).toString('base64url');
  return `${h}.${p}.${s}`;
}
const fakeFetch = (jwks) => async () => ({ ok: true, json: async () => jwks });

test('E-30: verifies a valid Firebase-style RS256 ID token', async () => {
  resetJwksCache();
  const k = makeKey('kid-1');
  const now = Math.floor(Date.now() / 1000);
  const token = signJwt(k, { sub: 'uid-123', aud: 'demo-proj', iss: 'https://securetoken.google.com/demo-proj', exp: now + 3600, email: 'a@b.test', name: 'A' });
  const claims = await verifyFirebaseIdToken(token, { projectId: 'demo-proj', fetchImpl: fakeFetch({ keys: [k.jwk] }) });
  assert.equal(claims.sub, 'uid-123');
  assert.equal(claims.email, 'a@b.test');
});

test('E-30: rejects wrong audience, expired token, bad signature, unknown key', async () => {
  resetJwksCache();
  const k = makeKey('kid-2');
  const other = makeKey('kid-3');
  const now = Math.floor(Date.now() / 1000);
  const fetchImpl = fakeFetch({ keys: [k.jwk] });
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(k, { sub: 'u', aud: 'wrong', iss: 'https://securetoken.google.com/demo-proj', exp: now + 3600 }), { projectId: 'demo-proj', fetchImpl }), /audience/);
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(k, { sub: 'u', aud: 'demo-proj', iss: 'https://securetoken.google.com/other', exp: now + 3600 }), { projectId: 'demo-proj', fetchImpl }), /issuer/);
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(k, { sub: 'u', aud: 'demo-proj', iss: 'https://securetoken.google.com/demo-proj', exp: now - 10 }), { projectId: 'demo-proj', fetchImpl }), /expired/);
  await assert.rejects(() => verifyFirebaseIdToken(signJwt(other, { sub: 'u', aud: 'demo-proj', iss: 'https://securetoken.google.com/demo-proj', exp: now + 3600 }), { projectId: 'demo-proj', fetchImpl }), /Unknown signing key/);
  // tampered signature
  const good = signJwt(k, { sub: 'u', aud: 'demo-proj', iss: 'https://securetoken.google.com/demo-proj', exp: now + 3600 });
  const tampered = good.slice(0, -2) + (good.endsWith('AA') ? 'BB' : 'AA');
  await assert.rejects(() => verifyFirebaseIdToken(tampered, { projectId: 'demo-proj', fetchImpl }), /signature|Unknown/);
  await assert.rejects(() => verifyFirebaseIdToken('not-a-jwt', { projectId: 'demo-proj', fetchImpl }), /Malformed/);
});
