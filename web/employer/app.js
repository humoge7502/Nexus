// Employer console controller — company profile, roles, consent-aware candidates, pipeline, outcomes, plan.
import { initConsole, initTabs, stateHtml, esc } from '../shared/console.js';
import { formatMinor } from '../shared/api.js';
import { renderPricingTable, FALLBACK_PRICING } from '../shared/render.js';

const $ = (id) => document.getElementById(id);
const apiErr = (r) => r?.error?.message || 'Request failed';
const STAGES = ['shortlisted', 'interview', 'offer', 'rejected'];
function view(n) { return $('view-' + n); }
function setLoading(n, m = 'Loading…') { const el = view(n); if (el) el.innerHTML = stateHtml('loading', m); }
function setError(n, m) { const el = view(n); if (el) el.innerHTML = stateHtml('error', m); }
function btnBusy(b, busy, label) { if (!b) return; b.disabled = !!busy; if (label) b.textContent = busy ? 'Working…' : label; }

export function mountEmployer(api, actor) {
  const state = { profile: null, roles: [], candidates: [], shortlisted: [], outcomes: [] };

  async function loadCompany() {
    setLoading('company');
    const r = await api.get('/api/employers/profile');
    if (!r.ok) return setError('company', apiErr(r));
    state.profile = r.data;
    const org = r.data?.organisation; const emp = r.data?.employer;
    const v = view('company');
    v.innerHTML = `
      <section class="card stack">
        <h2>Company profile</h2>
        ${org ? `<p><strong>${esc(org.name)}</strong> · verification: <span class="badge">${esc(org.verification_state || 'unverified')}</span></p>` : stateHtml('', 'No employer organisation linked to this account yet.')}
        ${emp ? `<p class="small muted">Industry: ${esc(emp.industry || '—')} · Website: ${esc(emp.website || '—')} · Contact: ${esc(emp.contact_email || '—')}</p>` : ''}
      </section>
      <section class="card stack">
        <h2>Register employer organisation</h2>
        <p class="small muted">Creates a new employer organisation (API: POST /api/employers/register).</p>
        <form id="emp-reg-form" class="form-inline" novalidate>
          <div class="field"><label for="er-name">Company name</label><input id="er-name" name="name" required></div>
          <div class="field"><label for="er-industry">Industry</label><input id="er-industry" name="industry"></div>
          <div class="field"><label for="er-website">Website</label><input id="er-website" name="website" type="url"></div>
          <div class="field"><label for="er-contact">Contact email</label><input id="er-contact" name="contactEmail" type="email"></div>
          <div class="field"><label for="er-admin-email">Admin email (optional)</label><input id="er-admin-email" name="adminEmail" type="email"></div>
          <div class="field"><label for="er-admin-pass">Admin password (optional, min 8)</label><input id="er-admin-pass" name="adminPassword" type="password"></div>
          <button class="btn btn-secondary" type="submit">Register employer</button>
        </form>
        <div id="emp-reg-status" role="status"></div>
      </section>`;
    $('emp-reg-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      if (!String(fd.get('name') || '').trim()) { $('emp-reg-status').innerHTML = stateHtml('error', 'Company name required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Register employer');
      const r = await api.post('/api/employers/register', { name: fd.get('name'), industry: fd.get('industry'), website: fd.get('website'), contactEmail: fd.get('contactEmail'), adminEmail: fd.get('adminEmail') || undefined, adminPassword: fd.get('adminPassword') || undefined });
      btnBusy(btn, false, 'Register employer');
      if (!r.ok) { $('emp-reg-status').innerHTML = stateHtml('error', apiErr(r)); return; }
      $('emp-reg-status').innerHTML = stateHtml('success', `Employer registered (org ${String(r.data?.orgId || '').slice(0, 8)}), verification state: ${r.data?.verification_state || 'unverified'}.`);
    });
  }

  async function loadRoles() {
    setLoading('roles');
    const r = await api.get('/api/employers/roles');
    if (!r.ok) return setError('roles', apiErr(r));
    state.roles = r.data?.items || [];
    const v = view('roles');
    v.innerHTML = `
      <section class="card stack">
        <h2>Post a role</h2>
        <form id="role-form" class="form-inline" novalidate>
          <div class="field"><label for="role-title">Title</label><input id="role-title" name="title" required></div>
          <div class="field"><label for="role-url">Source URL</label><input id="role-url" name="source_url" type="url" required></div>
          <div class="field"><label for="role-type">Type</label><select id="role-type" name="opportunity_type">${['job', 'internship', 'apprenticeship', 'project'].map(t => `<option value="${t}">${t}</option>`).join('')}</select></div>
          <div class="field"><label for="role-location">Location</label><input id="role-location" name="location"></div>
          <div class="field"><label for="role-desc">Description</label><input id="role-desc" name="description"></div>
          <button class="btn btn-primary" type="submit">Post role</button>
        </form>
        <div id="role-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Your roles</h2>
        ${state.roles.length ? `<ul class="list-reset">${state.roles.map(x => `<li><div><strong>${esc(x.title)}</strong><div class="small muted">${esc(x.opportunity_type)} · ${esc(x.location || '—')} · state: ${esc(x.verification_state)}</div></div><span class="badge">${esc(x.id.slice(0, 8))}</span></li>`).join('')}</ul>` : stateHtml('', 'No roles posted yet.')}
      </section>`;
    $('role-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = { title: fd.get('title'), source_url: fd.get('source_url'), opportunity_type: fd.get('opportunity_type'), location: fd.get('location'), description: fd.get('description') };
      const st = $('role-status');
      if (!String(payload.title || '').trim() || !String(payload.source_url || '').trim()) { st.innerHTML = stateHtml('error', 'Title and source URL are required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Post role');
      const r = await api.post('/api/employers/roles', payload);
      btnBusy(btn, false, 'Post role');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      st.innerHTML = stateHtml('success', 'Role posted (pending verification).');
      await loadRoles();
    });
  }

  async function loadCandidates(q = '') {
    setLoading('candidates');
    const r = await api.get('/api/employers/candidates');
    if (!r.ok) return setError('candidates', apiErr(r));
    let list = r.data?.candidates || [];
    // The API returns one row per evidence item; collapse to one row per candidate.
    const seen = new Map();
    for (const c of list) {
      if (!seen.has(c.user_id)) seen.set(c.user_id, { ...c, titles: [c.title].filter(Boolean) });
      else if (c.title && !seen.get(c.user_id).titles.includes(c.title)) seen.get(c.user_id).titles.push(c.title);
    }
    list = [...seen.values()].map(c => ({ ...c, title: c.titles.join(', ') }));
    if (q) { const lq = q.toLowerCase(); list = list.filter(c => String(c.title || '').toLowerCase().includes(lq) || String(c.full_name || '').toLowerCase().includes(lq)); }    state.candidates = list;
    const v = view('candidates');
    v.innerHTML = `
      <section class="card stack">
        <h2>Consent-aware candidate search</h2>
        <p class="small muted">Only candidates who opted in to employer visibility with employer-search consent appear here.</p>
        <form id="cand-filter" class="form-inline" novalidate>
          <div class="field"><label for="cand-q">Filter by title or name</label><input id="cand-q" name="q" value="${esc(q)}"></div>
          <button class="btn btn-secondary" type="submit">Search</button>
        </form>
        <div id="cand-status" role="status"></div>
      </section>
      <section class="card stack">
        ${list.length ? `<ul class="list-reset">${list.map(c => `<li><div><strong>${esc(c.full_name || 'Candidate')}</strong> · ${esc(c.title || '—')}<div class="small muted">${esc(c.email || '')} · evidence visibility: ${esc(c.visibility)}</div></div><button class="btn btn-primary btn-sm" type="button" data-shortlist="${esc(c.user_id)}">Shortlist</button></li>`).join('')}</ul>` : stateHtml('', 'No consenting candidates found.')}
      </section>`;
    $('cand-filter').addEventListener('submit', (e) => { e.preventDefault(); loadCandidates($('cand-q').value.trim()); });
    for (const b of v.querySelectorAll('[data-shortlist]')) b.addEventListener('click', async () => {
      btnBusy(b, true, 'Shortlist');
      const r2 = await api.post('/api/employers/shortlist', { userId: b.dataset.shortlist, stage: 'shortlisted' });
      btnBusy(b, false, 'Shortlist');
      $('cand-status').innerHTML = r2.ok ? stateHtml('success', 'Candidate shortlisted.') : stateHtml('error', apiErr(r2));
    });
  }

  async function loadPipeline() {
    setLoading('pipeline');
    const r = await api.get('/api/employers/shortlisted');
    if (!r.ok) return setError('pipeline', apiErr(r));
    state.shortlisted = r.data?.items || [];
    const v = view('pipeline');
    v.innerHTML = `
      <section class="card stack">
        <h2>Candidate pipeline</h2>
        ${state.shortlisted.length ? `<ul class="list-reset">${state.shortlisted.map(s => `<li><div><strong>${esc(s.full_name || s.user_id)}</strong><div class="small muted">${esc(s.email || '')} · stage: ${esc(s.stage)} · note: ${esc(s.note || '—')}</div></div><div class="row"><select data-short="${esc(s.id)}" aria-label="Pipeline stage">${STAGES.map(x => `<option value="${x}" ${s.stage === x ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" type="button" data-note="${esc(s.id)}">Note</button></div></li>`).join('')}</ul>` : stateHtml('', 'Pipeline is empty. Shortlist consenting candidates first.')}
        <div id="pipe-status" role="status"></div>
      </section>`;
    for (const sel of v.querySelectorAll('select[data-short]')) sel.addEventListener('change', async () => {
      sel.disabled = true;
      const r2 = await api.patch('/api/employers/shortlisted/' + encodeURIComponent(sel.dataset.short), { stage: sel.value });
      if (!r2.ok) alert(apiErr(r2)); else await loadPipeline();
    });
    for (const b of v.querySelectorAll('[data-note]')) b.addEventListener('click', async () => {
      const note = prompt('Pipeline note'); if (note === null) return;
      btnBusy(b, true, 'Note');
      const row = state.shortlisted.find(s => s.id === b.dataset.note);
      const r2 = await api.patch('/api/employers/shortlisted/' + encodeURIComponent(b.dataset.note), { stage: row?.stage || 'shortlisted', note });
      btnBusy(b, false, 'Note');
      if (r2.ok) await loadPipeline(); else alert(apiErr(r2));
    });
  }

  async function loadOutcomes() {
    setLoading('outcomes');
    const [list, sh] = await Promise.all([api.get('/api/employers/outcomes'), api.get('/api/employers/shortlisted')]);
    if (!list.ok) return setError('outcomes', apiErr(list));
    state.outcomes = list.data?.items || [];
    const shItems = sh.ok ? (sh.data?.items || []) : [];
    const v = view('outcomes');
    v.innerHTML = `
      <section class="card stack">
        <h2>Record hiring outcome</h2>
        <form id="out-form" class="form-inline" novalidate>
          <div class="field"><label for="out-user">Candidate</label><select id="out-user" name="userId">${shItems.map(s => `<option value="${esc(s.user_id)}">${esc(s.full_name || s.email || s.user_id)}</option>`).join('') || '<option value="">No candidates available</option>'}</select></div>
          <div class="field"><label for="out-type">Outcome</label><select id="out-type" name="outcomeType">${['offer', 'placement', 'internship', 'rejected', 'withdrawn', 'other'].map(t => `<option value="${t}">${t}</option>`).join('')}</select></div>
          <div class="field"><label for="out-role">Role title</label><input id="out-role" name="roleTitle"></div>
          <div class="field"><label for="out-notes">Notes</label><input id="out-notes" name="notes"></div>
          <button class="btn btn-primary" type="submit">Record outcome</button>
        </form>
        <div id="out-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Outcomes</h2>
        ${state.outcomes.length ? `<ul class="list-reset">${state.outcomes.map(o => `<li><div><strong>${esc(o.full_name || o.user_id)}</strong> · ${esc(o.outcome_type)}<div class="small muted">${esc(o.role_title || '—')} · ${esc(o.notes || '')}</div></div><span class="badge">${esc(o.reported_at || '')}</span></li>`).join('')}</ul>` : stateHtml('', 'No outcomes recorded yet.')}
      </section>`;
    $('out-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target); const st = $('out-status');
      const userId = fd.get('userId');
      if (!userId) { st.innerHTML = stateHtml('error', 'Select a candidate.'); return; }
      const payload = { userId, outcomeType: fd.get('outcomeType'), roleTitle: fd.get('roleTitle'), notes: fd.get('notes') };
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Record outcome');
      const r = await api.post('/api/employers/outcomes', payload);
      btnBusy(btn, false, 'Record outcome');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      st.innerHTML = stateHtml('success', 'Outcome recorded.');
      await loadOutcomes();
    });
  }

  async function loadPlan() {
    setLoading('plan');
    const [plans, sub] = await Promise.all([api.get('/api/billing/plans', { noAuth: true }), api.get('/api/billing/subscription')]);
    if (!plans.ok && !sub.ok) return setError('plan', apiErr(plans));
    const pricing = plans.ok ? plans.data?.pricing : FALLBACK_PRICING;
    const entitlements = sub.ok ? (sub.data?.entitlements || []) : [];
    const planId = sub.ok ? sub.data?.planId : null;
    const empPlans = Object.values(pricing?.employer_plans || {});
    const v = view('plan');
    v.innerHTML = `
      <section class="card stack">
        <h2>Employer plan</h2>
        <p>Plan: <strong>${esc(planId || 'none')}</strong></p>
        <p class="small muted">Entitlements: ${entitlements.length ? entitlements.map(x => `<span class="badge">${esc(x)}</span>`).join(' ') : '<span class="muted">None</span>'}</p>
        <div id="plan-status" role="status"></div>
        <div class="form-inline">
          <div class="field"><label for="plan-select">Employer plan</label><select id="plan-select">${empPlans.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(formatMinor(p.amount_minor, pricing?.currency || 'INR'))}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="button" id="btn-checkout">Start demo checkout</button>
        </div>
      </section>
      <section class="card stack"><h2>Employer plans</h2>${renderPricingTable(pricing, { source: plans.ok ? 'api' : 'static-mirror' })}</section>`;
    $('btn-checkout').addEventListener('click', async (e) => {
      const btn = e.currentTarget; btnBusy(btn, true, 'Start demo checkout');
      const r = await api.post('/api/billing/checkout', { provider: 'demo', planId: $('plan-select').value });
      btnBusy(btn, false, 'Start demo checkout');
      $('plan-status').innerHTML = r.ok ? stateHtml('success', 'Demo checkout created — no real charge.') : stateHtml('error', apiErr(r));
      if (r.ok) await loadPlan();
    });
  }

  const loaders = { company: loadCompany, roles: loadRoles, candidates: () => loadCandidates(), pipeline: loadPipeline, outcomes: loadOutcomes, plan: loadPlan };
  initTabs((name) => { const fn = loaders[name]; if (fn) fn(); });
  loadCompany();
  return { reload: (n) => loaders[n]?.() };
}

if (typeof document !== 'undefined') {
  initConsole({ onReady: (api, actor) => mountEmployer(api, actor), registerRole: 'company_admin' });
}
