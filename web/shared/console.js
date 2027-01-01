// Shared console shell: auth gate, tabs, theme, logout. Used by all four consoles.
import { resolveApiBase, createApiClient, setToken, clearToken, getToken, renderDemoBanner } from '../shared/api.js';

export function initTheme() {
  const saved = localStorage.getItem('sagitta_theme');
  document.documentElement.setAttribute('data-theme', saved || 'dark');
  const btn = document.querySelector('[data-theme-toggle]');
  if (btn) btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('sagitta_theme', next);
  });
}

export function initTabs(onShow) {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function select(name) {
    for (const t of tabs) {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      const panel = document.getElementById('panel-' + t.dataset.tab);
      if (panel) panel.hidden = !on;
    }
    if (onShow) onShow(name);
  }
  for (const t of tabs) t.addEventListener('click', () => select(t.dataset.tab));
  return select;
}

export function initConsole({ onReady, onLogin, registerRole = 'student', hideRegister = false } = {}) {
  initTheme();
  renderDemoBanner();
  const api = createApiClient({ base: resolveApiBase(location.search) });
  const authSection = document.getElementById('auth-section');
  const workspace = document.getElementById('workspace');
  const status = document.getElementById('auth-status');
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle) toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(nav.classList.toggle('open'))));

  async function boot() {
    if (!getToken()) { authSection.hidden = false; workspace.hidden = true; return; }
    const me = await api.me();
    if (!me.ok) { clearToken(); authSection.hidden = false; workspace.hidden = true; return; }
    authSection.hidden = true; workspace.hidden = false;
    document.getElementById('whoami').textContent = `${me.data.actor.name} (${me.data.actor.role})`;
    const tenant = document.getElementById('tenant-badge');
    tenant.textContent = me.data.actor.orgId ? 'org: ' + me.data.actor.orgId.slice(0, 8) : 'no organisation';
    onReady(api, me.data.actor);
  }

  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    status.innerHTML = '<div class="state state-loading">Signing in…</div>';
    const r = await api.login(email, password);
    if (btn) btn.disabled = false;
    if (!r.ok) { status.innerHTML = `<div class="state state-error" role="alert">${esc(r.error.message)}</div>`; return; }
    setToken(r.data.token);
    status.innerHTML = '<div class="state state-success">Signed in.</div>';
    boot();
  });
  if (hideRegister) {
    const rf = document.getElementById('register-form'); if (rf) rf.hidden = true;
    const hint = document.getElementById('register-hint'); if (hint) hint.hidden = true;
  }
  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]'); if (btn) btn.disabled = true;
    const payload = { fullName: document.getElementById('reg-name').value, email: document.getElementById('reg-email').value, password: document.getElementById('reg-password').value, role: registerRole };
    status.innerHTML = '<div class="state state-loading">Creating account…</div>';
    const r = await api.register(payload);
    if (btn) btn.disabled = false;
    if (!r.ok) { status.innerHTML = `<div class="state state-error" role="alert">${esc(r.error.message)}</div>`; return; }
    setToken(r.data.token);
    status.innerHTML = '<div class="state state-success">Account created.</div>';
    boot();
  });
  document.getElementById('logout-btn').addEventListener('click', async () => {
    if (getToken()) await api.post('/api/auth/logout', {});
    clearToken();
    location.reload();
  });
  if (onLogin) onLogin(api);
  boot();
}

export function h(html) { return html; }
export function stateHtml(kind, msg) {
  const cls = kind === 'loading' ? 'state state-loading' : kind === 'error' ? 'state state-error' : kind === 'success' ? 'state state-success' : 'state';
  return `<div class="${cls}" role="${kind === 'error' ? 'alert' : 'status'}">${esc(msg)}</div>`;
}
export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
