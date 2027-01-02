import { createPublicKey, verify } from 'node:crypto';

/**
 * Firebase ID-token verifier for platform session exchange (E-30).
 * Zero-dependency RS256 verification against Google's public JWK endpoint.
 * Tests can inject a custom fetchJwks implementation.
 */

const DEFAULT_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let cached = { keys: null, fetchedAt: 0 };
const CACHE_TTL_MS = 60 * 60 * 1000;

export async function loadJwks({ fetchImpl = fetch, jwksUrl = DEFAULT_JWKS_URL, force = false } = {}) {
  if (!force && cached.keys && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.keys;
  const res = await fetchImpl(jwksUrl);
  if (!res.ok) throw new Error(`JWKS fetch failed: ${res.status}`);
  const body = await res.json();
  const keys = new Map();
  for (const k of body.keys || []) if (k.kid && k.kty === 'RSA') keys.set(k.kid, k);
  cached = { keys, fetchedAt: Date.now() };
  return keys;
}

export function resetJwksCache() { cached = { keys: null, fetchedAt: 0 }; }

/**
 * Verifies a Firebase RS256 ID token. Returns claims on success, throws on any failure.
 */
export async function verifyFirebaseIdToken(token, { projectId, fetchImpl = fetch, jwksUrl = DEFAULT_JWKS_URL, nowMs = Date.now() } = {}) {
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not configured');
  if (!token || typeof token !== 'string') throw new Error('Missing token');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const [hB64, pB64, sB64] = parts;
  const header = JSON.parse(Buffer.from(hB64, 'base64url').toString('utf8'));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unsupported token header');
  let keys = await loadJwks({ fetchImpl, jwksUrl });
  let jwk = keys.get(header.kid);
  if (!jwk) {
    keys = await loadJwks({ fetchImpl, jwksUrl, force: true });
    jwk = keys.get(header.kid);
    if (!jwk) throw new Error('Unknown signing key');
  }
  const key = createPublicKey({ key: jwk, format: 'jwk' });
  const data = Buffer.from(`${hB64}.${pB64}`);
  const sig = Buffer.from(sB64, 'base64url');
  const valid = verify('RSA-SHA256', data, key, sig);
  if (!valid) throw new Error('Bad signature');

  const claims = JSON.parse(Buffer.from(pB64, 'base64url').toString('utf8'));
  const nowSec = Math.floor(nowMs / 1000);
  if (!claims.exp || claims.exp < nowSec) throw new Error('Token expired');
  if (claims.aud !== projectId) throw new Error('Wrong audience');
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) throw new Error('Wrong issuer');
  if (!claims.sub || typeof claims.sub !== 'string') throw new Error('Missing subject');
  return claims;
}
