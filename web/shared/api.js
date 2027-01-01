// Sagitta web API client — no external dependencies, works in browser and Node (for tests).
export const DEFAULT_API_BASE = 'http://127.0.0.1:8787';
const TOKEN_KEY = 'sagitta_token';
const API_KEY = 'sagitta_api_base';
const CONSENT_KEY = 'sagitta_analytics_consent';

function storage() {
  try { return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null; } catch { return null; }
}

export function resolveApiBase(locationSearch = '', store = storage()) {
  const params = new URLSearchParams(locationSearch || '');
  const fromQuery = params.get('api');
  if (fromQuery) return fromQuery.replace(/\/$/, '');
  const fromStore = store ? store.getItem(API_KEY) : null;
  if (fromStore) return fromStore.replace(/\/$/, '');
  return DEFAULT_API_BASE;
}

export function isDemoMode(locationSearch = '') {
  return new URLSearchParams(locationSearch || '').get('demo') === '1';
}

export function getToken(store = storage()) { return store ? store.getItem(TOKEN_KEY) : null; }
export function setToken(token, store = storage()) { if (!store) return; if (token) store.setItem(TOKEN_KEY, token); else store.removeItem(TOKEN_KEY); }
export function clearToken(store = storage()) { setToken(null, store); }
export function setApiBase(base, store = storage()) { if (store && base) store.setItem(API_KEY, base); }

export function formatMinor(amountMinor, currency = 'INR') {
  const major = Number(amountMinor || 0) / 100;
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(major);
}

export function createApiClient({ base, fetchImpl = globalThis.fetch, storage: store = storage() } = {}) {
  const apiBase = (base || DEFAULT_API_BASE).replace(/\/$/, '');
  async function request(method, path, body, opts = {}) {
    const token = opts.token ?? getToken(store);
    const headers = { ...(opts.headers || {}) };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token && !opts.noAuth) headers.authorization = `Bearer ${token}`;
    let res;
    try {
      res = await fetchImpl(apiBase + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (e) {
      return { ok: false, status: 0, error: { code: 'NETWORK', message: 'Could not reach the Sagitta API. Check that the platform server is running.' } };
    }
    let payload = null;
    try { payload = await res.json(); } catch { payload = null; }
    if (!res.ok) {
      return { ok: false, status: res.status, error: payload?.error || { code: 'HTTP_' + res.status, message: res.statusText || 'Request failed' } };
    }
    return { ok: true, status: res.status, data: payload };
  }
  return {
    base: apiBase,
    request,
    get: (p, o) => request('GET', p, undefined, o),
    post: (p, b, o) => request('POST', p, b ?? {}, o),
    put: (p, b, o) => request('PUT', p, b ?? {}, o),
    patch: (p, b, o) => request('PATCH', p, b ?? {}, o),
    del: (p, o) => request('DELETE', p, undefined, o),
    login: (email, password) => request('POST', '/api/auth/login', { email, password }, { noAuth: true }),
    register: (payload) => request('POST', '/api/auth/register', payload, { noAuth: true }),
    me: () => request('GET', '/api/auth/me'),
  };
}

export function showError(container, message) {
  if (!container) return;
  container.innerHTML = `<div class="state state-error" role="alert">${escapeHtml(message)}</div>`;
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderDemoBanner() {
  if (typeof document === 'undefined') return null;
  if (!isDemoMode(globalThis.location?.search || '')) return null;
  const el = document.createElement('div');
  el.className = 'demo-banner';
  el.setAttribute('role', 'status');
  el.textContent = 'DEMO MODE — sample data shown. Not real production records.';
  document.body.prepend(el);
  return el;
}

export { TOKEN_KEY, API_KEY, CONSENT_KEY };
