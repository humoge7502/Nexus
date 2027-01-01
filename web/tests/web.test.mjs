import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveApiBase, formatMinor, escapeHtml, createApiClient, getToken, setToken, clearToken, setApiBase, DEFAULT_API_BASE } from '../shared/api.js';
import { getConsent, setConsent, sanitizeProperties, createAnalytics } from '../shared/analytics.js';
import { formatPrice, flattenPlans, renderPricingTable, validateEmail, validatePassword, validateLoginForm, validateRegisterForm, validateEvidenceForm, parseCsvRoster, escapeAttr } from '../shared/render.js';
import { stateHtml, esc } from '../shared/console.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB = ROOT;
const REPO = resolve(ROOT, '..');

function mockStore(init = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _map: m };
}

test('api.js: resolveApiBase precedence and trailing slash', () => {
  const store = mockStore();
  assert.equal(resolveApiBase('', store), DEFAULT_API_BASE);
  setApiBase('http://stored:9000/', store);
  assert.equal(resolveApiBase('', store), 'http://stored:9000');
  assert.equal(resolveApiBase('?api=http://query:7000/', store), 'http://query:7000');
  assert.equal(resolveApiBase('?api=http%3A%2F%2Fq', store), 'http://q');
});

test('api.js: token storage and clear', () => {
  const store = mockStore();
  assert.equal(getToken(store), null);
  setToken('abc', store);
  assert.equal(getToken(store), 'abc');
  setToken('', store);
  assert.equal(getToken(store), null);
  setToken('xyz', store); clearToken(store);
  assert.equal(getToken(store), null);
  assert.equal(getToken(null), null);
  setToken('noop', null); clearToken(null);
});

test('api.js: formatMinor INR and USD', () => {
  assert.match(formatMinor(14900, 'INR'), /149/);
  assert.match(formatMinor(0, 'INR'), /0/);
  assert.match(formatMinor(999900, 'USD'), /\$/);
  assert.equal(formatMinor(undefined), formatMinor(0));
});

test('api.js: escapeHtml escapes all dangerous chars', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  assert.equal(escapeHtml(null), '');
  assert.equal(escapeHtml(42), '42');
});

test('api.js: client sends auth header, login/register payloads, and error envelopes', async () => {
  const store = mockStore({ sagitta_token: 'tok1' });
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts });
    if (url.endsWith('/api/auth/login')) return { ok: true, status: 200, json: async () => ({ token: 't2' }) };
    if (url.endsWith('/api/auth/register')) return { ok: false, status: 403, json: async () => ({ error: { code: 'FORBIDDEN', message: 'nope' } }) };
    if (url.endsWith('/api/bad')) return { ok: false, status: 500, json: async () => { throw new Error('not json'); } };
    if (url.endsWith('/api/boom')) throw new Error('net');
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  };
  const api = createApiClient({ base: 'http://x/', fetchImpl, storage: store });
  assert.equal(api.base, 'http://x');
  const g = await api.get('/api/auth/me');
  assert.equal(g.ok, true);
  assert.equal(calls[0].opts.headers.authorization, 'Bearer tok1');
  const login = await api.login('a@b.co', 'pw123456');
  assert.equal(login.ok, true);
  assert.equal(JSON.parse(calls[1].opts.body).email, 'a@b.co');
  assert.equal(calls[1].opts.headers.authorization, undefined);
  const reg = await api.register({ email: 'a@b.co', password: 'pw123456', fullName: 'A', role: 'student' });
  assert.equal(reg.ok, false);
  assert.equal(reg.status, 403);
  assert.equal(reg.error.code, 'FORBIDDEN');
  const bad = await api.get('/api/bad');
  assert.equal(bad.ok, false);
  assert.equal(bad.error.code, 'HTTP_500');
  const boom = await api.get('/api/boom');
  assert.equal(boom.error.code, 'NETWORK');
  assert.equal(boom.status, 0);
  const put = await api.put('/api/p', { a: 1 });
  assert.equal(put.ok, true);
  assert.equal(JSON.parse(calls[calls.length - 1].opts.body).a, 1);
  const patch = await api.patch('/api/p', { b: 2 });
  assert.equal(patch.ok, true);
  const del = await api.del('/api/p');
  assert.equal(del.ok, true);
});

test('analytics.js: default deny and consent toggle', async () => {
  const store = mockStore();
  assert.equal(getConsent(store), false);
  let called = 0;
  const analytics = createAnalytics({ store, fetchImpl: async () => { called++; return { ok: true }; }, base: 'http://x' });
  const denied = await analytics.track('page_view', { path: '/a' });
  assert.deepEqual(denied, { sent: false, reason: 'no_consent' });
  assert.equal(called, 0);
  setConsent(true, store);
  assert.equal(getConsent(store), true);
  const sent = await analytics.track('page_view', { path: '/a', email: 'secret@x.co' });
  assert.equal(sent.sent, true);
  assert.equal(called, 1);
  setConsent(false, store);
  assert.equal(getConsent(store), false);
});

test('analytics.js: PII stripped and failures buffered in local queue', async () => {
  const store = mockStore();
  setConsent(true, store);
  assert.deepEqual(sanitizeProperties({ email: 'x', name: 'y', phone: 'z', token: 't', password: 'p', path: '/ok', n: 1, skip: {} }), { path: '/ok', n: 1 });
  const analytics = createAnalytics({ store, fetchImpl: async () => { throw new Error('offline'); }, base: 'http://x' });
  const res = await analytics.track('click', { path: '/p' });
  assert.equal(res.sent, false);
  assert.equal(res.queued, true);
  assert.equal(analytics.queued().length, 1);
  assert.equal(analytics.queued()[0].eventName, 'click');
  for (let i = 0; i < 105; i++) await analytics.track('spam', {});
  assert.ok(analytics.queued().length <= 101);
});

test('render.js: pricing, validation, csv helpers', () => {
  assert.deepEqual(formatPrice(0, 'month'), { display: 'Free', cadence: '' });
  assert.equal(formatPrice(14900, 'month').cadence, '/month');
  assert.equal(formatPrice(99900, 'year').cadence, '/year');
  assert.equal(formatPrice(499900, 'one_time').cadence, 'one-time');
  assert.ok(flattenPlans().length >= 6);
  const html = renderPricingTable(undefined, { source: 'static-mirror' });
  assert.match(html, /Static pricing config mirror/);
  assert.ok(!renderPricingTable({}, { source: 'api' }).includes('Static pricing'));
  assert.equal(escapeAttr('<b>"'), '&lt;b&gt;&quot;');
  assert.equal(validateEmail('a@b.co'), true);
  assert.equal(validateEmail('bad'), false);
  assert.equal(validatePassword('short'), 'Password must be at least 8 characters.');
  assert.equal(validateLoginForm({ email: 'a@b.co', password: 'x' }).valid, true);
  assert.equal(validateLoginForm({ email: 'x', password: '' }).valid, false);
  assert.equal(validateRegisterForm({ email: 'a@b.co', password: 'longenough', fullName: 'A' }).valid, true);
  assert.equal(validateRegisterForm({ email: 'a@b.co', password: 'short', fullName: ' ' }).valid, false);
  assert.equal(validateEvidenceForm({ title: 'T', evidence_type: 'project' }).valid, true);
  assert.equal(validateEvidenceForm({ title: '', evidence_type: '' }).valid, false);
  assert.deepEqual(parseCsvRoster('').errors, ['CSV is empty']);
  assert.equal(parseCsvRoster('name\na').errors.length, 1);
  const parsed = parseCsvRoster('email,name\n  A@B.CO , Asha \ninvalid\nc@d.co,Bo');
  assert.equal(parsed.rows.length, 2);
  assert.deepEqual(parsed.rows[0], { email: 'a@b.co', fullName: 'Asha' });
});

test('console.js: stateHtml and esc', () => {
  assert.match(stateHtml('error', '<x>'), /state-error.*role="alert".*&lt;x&gt;/);
  assert.match(stateHtml('loading', 'L'), /state-loading/);
  assert.match(stateHtml('success', 'S'), /state-success/);
  assert.match(stateHtml('', 'plain'), /class="state"/);
  assert.equal(esc('a&b'), 'a&amp;b');
  assert.equal(esc(undefined), '');
});

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
const htmlFiles = walk(WEB).filter(f => f.endsWith('.html'));

test('static HTML audit: structure and internal links', () => {
  assert.ok(htmlFiles.length >= 17, `expected all pages, found ${htmlFiles.length}`);
  const issues = [];
  for (const f of htmlFiles) {
    const t = readFileSync(f, 'utf8');
    const rel = relative(REPO, f);
    if (!/<html[^>]*\blang="/i.test(t)) issues.push(`${rel}: missing html lang`);
    if (!/<meta[^>]*name="viewport"/i.test(t)) issues.push(`${rel}: missing viewport`);
    if (!/<title>[^<]*\S[^<]*<\/title>/i.test(t)) issues.push(`${rel}: missing/empty title`);
    if (!/<meta[^>]*name="description"[^>]*content="[^"]+"/i.test(t)) issues.push(`${rel}: missing meta description`);
    const h1 = t.match(/<h1[\s>]/gi) || [];
    if (h1.length !== 1) issues.push(`${rel}: expected exactly 1 <h1>, found ${h1.length}`);
    if (!/class="skip-link"/.test(t)) issues.push(`${rel}: missing skip-link`);
    if (/\bonclick\s*=/i.test(t)) issues.push(`${rel}: inline onclick handler`);
    for (const m of t.matchAll(/\b(?:href|src|action)="([^"]+)"/g)) {
      const url = m[1];
      if (/^(https?:|mailto:|tel:|#|data:|javascript:)/i.test(url)) continue;
      const clean = url.split(/[?#]/)[0];
      if (!clean) continue;
      const target = resolve(dirname(f), clean);
      if (!existsSync(target)) issues.push(`${rel}: broken reference ${url}`);
    }
    const forms = t.match(/<form\b[^>]*>/gi) || [];
    for (const form of forms) {
      if (!/\bid="/i.test(form) && !/\baction="/i.test(form)) issues.push(`${rel}: form without id/action`);
    }
  }
  assert.deepEqual(issues, []);
});

test('workspace consoles: index.html loads ./app.js which imports shared modules', () => {
  for (const name of ['student', 'institution', 'employer', 'admin']) {
    const idx = join(WEB, name, 'index.html');
    assert.ok(existsSync(idx), `${name}/index.html missing`);
    const html = readFileSync(idx, 'utf8');
    assert.match(html, /<script type="module" src="\.\/app\.js">/, `${name}: missing ./app.js script tag`);
    const appPath = join(WEB, name, 'app.js');
    assert.ok(existsSync(appPath), `${name}/app.js missing`);
    const js = readFileSync(appPath, 'utf8');
    assert.match(js, /from '\.\.\/shared\/console\.js'/, `${name}/app.js must import shared console.js`);
    assert.match(js, /from '\.\.\/shared\/api\.js'/, `${name}/app.js must import shared api.js`);
    assert.match(js, /initConsole\(/, `${name}/app.js must wire initConsole`);
    assert.match(js, /initTabs\(/, `${name}/app.js must wire initTabs`);
  }
});

test('app.js API calls match platform server routes', () => {
  const server = readFileSync(join(REPO, 'platform', 'src', 'server.mjs'), 'utf8');
  const serverRoutes = [...server.matchAll(/route\('(GET|POST|PUT|PATCH|DELETE)',\s*'([^']+)'/g)].map(m => ({ method: m[1], path: m[2] }));
  const norm = p => p.replace(/\$\{[^}]+\}/g, ':id').replace(/\/+$/, '');
  function matchRoute(method, path) {
    return serverRoutes.some(r => r.method === method && (() => {
      const rp = r.path.split('/').filter(Boolean);
      const pp = path.split('/').filter(Boolean);
      if (rp.length !== pp.length) return false;
      return rp.every((seg, i) => seg.startsWith(':') || seg === pp[i]);
    })());
  }
  function extractCalls(js) {
    const calls = [];
    const re = /api\.(get|post|put|patch|del)\(/g;
    let m;
    while ((m = re.exec(js))) {
      let i = m.index + m[0].length, depth = 1, arg = '';
      while (i < js.length && depth > 0) {
        const ch = js[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (depth > 0) arg += ch;
        i++;
      }
      const firstArg = arg.split(',')[0];
      const lits = [...firstArg.matchAll(/'([^']*)'|`([^`]*)`/g)].map(x => x[1] ?? x[2]);
      if (!lits.length) continue;
      const method = m[1] === 'del' ? 'DELETE' : m[1].toUpperCase();
      const pathLits = lits.filter(l => l && !l.startsWith('?'));
      let path = pathLits.length > 1 ? pathLits.join(':id') : (pathLits[0] || '');
      if (pathLits.length === 1 && firstArg.includes('+') && /\/$/.test(path)) path += ':id';
      if (/\bbase\b/.test(firstArg) && !path.startsWith('/api/')) path = '/api/institutions/${orgId}' + path;
      path = path.replace(/\/+/g, '/').split('?')[0];
      if (path.startsWith('/api/')) calls.push({ method, path });
    }
    return calls;
  }
  const files = ['student', 'institution', 'employer', 'admin'].map(n => join(WEB, n, 'app.js'));
  const mismatches = [];
  let count = 0;
  for (const f of files) {
    const js = readFileSync(f, 'utf8');
    const rel = relative(REPO, f);
    for (const c of extractCalls(js)) {
      if (c.path.includes('${') && !c.path.startsWith('/api/institutions/${orgId}')) continue;
      count++;
      if (!matchRoute(c.method, norm(c.path))) mismatches.push(`${rel}: ${c.method} ${c.path}`);
    }
  }
  assert.ok(count >= 25, `expected many API call checks, got ${count}`);
  assert.deepEqual(mismatches, []);
});

test('workspace index.html element IDs required by app modules exist', () => {
  const expectations = {
    student: ['login-form', 'register-form', 'logout-btn', 'auth-status', 'workspace', 'whoami', 'tenant-badge',
      ...['dashboard', 'evidence', 'simulator', 'assistant', 'applications', 'opportunities', 'learning', 'plan'].flatMap(t => ['tab-' + t, 'panel-' + t, 'view-' + t])],
    institution: ['login-form', 'logout-btn', ...['cohorts', 'students', 'analytics', 'interventions', 'reports', 'plan'].flatMap(t => ['tab-' + t, 'panel-' + t, 'view-' + t])],
    employer: ['login-form', 'logout-btn', ...['company', 'roles', 'candidates', 'pipeline', 'outcomes', 'plan'].flatMap(t => ['tab-' + t, 'panel-' + t, 'view-' + t])],
    admin: ['login-form', 'logout-btn', ...['analytics', 'crm', 'verification'].flatMap(t => ['tab-' + t, 'panel-' + t, 'view-' + t])],
  };
  for (const [name, ids] of Object.entries(expectations)) {
    const html = readFileSync(join(WEB, name, 'index.html'), 'utf8');
    const missing = ids.filter(id => !html.includes(`id="${id}"`));
    assert.deepEqual(missing, [], `${name} missing ids`);
  }
});
