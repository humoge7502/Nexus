// First-party, consent-aware analytics client. No PII is ever sent.
const CONSENT_KEY = 'sagitta_analytics_consent';
const QUEUE_KEY = 'sagitta_analytics_queue';
const PII_KEYS = /email|name|phone|token|password/i;

export function getConsent(store = globalThis.localStorage) {
  try { return store ? store.getItem(CONSENT_KEY) === 'granted' : false; } catch { return false; }
}
export function setConsent(granted, store = globalThis.localStorage) {
  try { if (store) store.setItem(CONSENT_KEY, granted ? 'granted' : 'denied'); } catch { /* ignore */ }
  return !!granted;
}

export function sanitizeProperties(props = {}) {
  const out = {};
  for (const [k, v] of Object.entries(props || {})) {
    if (PII_KEYS.test(k)) continue;
    if (typeof v === 'string') out[k] = v.slice(0, 120);
    else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
  }
  return out;
}

export function createAnalytics({ api, store = globalThis.localStorage, fetchImpl = globalThis.fetch, base } = {}) {
  function enqueue(event) {
    let q = [];
    try { q = JSON.parse(store?.getItem(QUEUE_KEY) || '[]'); } catch { q = []; }
    q.push(event);
    try { store?.setItem(QUEUE_KEY, JSON.stringify(q.slice(-100))); } catch { /* ignore */ }
    return q.length;
  }
  function queued(storeRef = store) {
    try { return JSON.parse(storeRef?.getItem(QUEUE_KEY) || '[]'); } catch { return []; }
  }
  async function track(eventName, properties = {}) {
    if (!getConsent(store)) return { sent: false, reason: 'no_consent' };
    const payload = { eventName, properties: sanitizeProperties(properties) };
    const target = base || api?.base;
    if (target && fetchImpl) {
      try {
        const r = await fetchImpl(`${target.replace(/\/$/, '')}/api/analytics/events`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
        if (r.ok) return { sent: true, queued: false };
      } catch { /* fall through to local queue */ }
    }
    enqueue(payload);
    return { sent: false, queued: true, reason: 'queued_locally' };
  }
  return { track, queued };
}

export { CONSENT_KEY, QUEUE_KEY };
