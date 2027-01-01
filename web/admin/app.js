// Operator (platform owner) console — metrics, CRM pipeline, verification queue, institutions.
import { initConsole, initTabs, stateHtml, esc } from '../shared/console.js';
import { formatMinor } from '../shared/api.js';

const $ = (id) => document.getElementById(id);
const apiErr = (r) => r?.error?.message || 'Request failed';
const CRM_STAGES = ['new', 'contacted', 'discovery', 'demo', 'pilot_proposal', 'contract', 'renewal'];
function view(n) { return $('view-' + n); }
function setLoading(n, m = 'Loading…') { const el = view(n); if (el) el.innerHTML = stateHtml('loading', m); }
function setError(n, m) { const el = view(n); if (el) el.innerHTML = stateHtml('error', m); }
function btnBusy(b, busy, label) { if (!b) return; b.disabled = !!busy; if (label) b.textContent = busy ? 'Working…' : label; }

export function mountAdmin(api) {
  async function loadAnalytics() {
    setLoading('analytics');
    const r = await api.get('/api/admin/analytics');
    if (!r.ok) return setError('analytics', apiErr(r));
    const d = r.data || {};
    const defs = d.definitions || {};
    const funnel = Array.isArray(d.employer_funnel) ? d.employer_funnel : [];
    const v = view('analytics');
    v.innerHTML = `
      <section class="card stack">
        <h2>Platform metrics</h2>
        <p class="notice" role="note">Demo and test users/organisations are excluded from all revenue, activation, churn, and funnel metrics.</p>
        <div class="stat-grid">
          <div class="stat"><div class="stat-label">MRR</div><div class="metric">${esc(formatMinor(d.mrr_minor || 0, d.currency || 'INR'))}</div></div>
          <div class="stat"><div class="stat-label">ARR</div><div class="metric">${esc(formatMinor(d.arr_minor || 0, d.currency || 'INR'))}</div></div>
          <div class="stat"><div class="stat-label">Real users</div><div class="metric">${esc(d.total_real_users ?? 0)}</div></div>
          <div class="stat"><div class="stat-label">Activated</div><div class="metric">${esc(d.activated_users ?? 0)}</div></div>
          <div class="stat"><div class="stat-label">Activation rate</div><div class="metric">${esc(d.activation_rate ?? 0)}%</div></div>
          <div class="stat"><div class="stat-label">Conversion rate</div><div class="metric">${esc(d.conversion_rate ?? 0)}%</div></div>
          <div class="stat"><div class="stat-label">Churn rate</div><div class="metric">${esc(d.churn_rate ?? 0)}%</div></div>
          <div class="stat"><div class="stat-label">Institution adoption</div><div class="metric">${esc(d.institution_adoption ?? 0)}%</div></div>
          <div class="stat"><div class="stat-label">Active / cancelled subs</div><div class="metric">${esc(d.active_subscriptions ?? 0)} / ${esc(d.cancelled_subscriptions ?? 0)}</div></div>
        </div>
      </section>
      <section class="card stack">
        <h2>Employer funnel</h2>
        ${funnel.length ? `<div class="table-wrap"><table><thead><tr><th>Status</th><th>Count</th></tr></thead><tbody>${funnel.map(f => `<tr><td>${esc(f.status)}</td><td class="num">${esc(f.c)}</td></tr>`).join('')}</tbody></table></div>` : stateHtml('', 'No application funnel data yet.')}
      </section>
      <section class="card stack">
        <h2>Metric definitions</h2>
        <div class="table-wrap"><table><thead><tr><th>Metric</th><th>Definition</th></tr></thead><tbody>${Object.entries(defs).map(([k, val]) => `<tr><td>${esc(k)}</td><td class="small">${esc(val)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">No definitions returned.</td></tr>'}</tbody></table></div>
      </section>`;
  }

  async function loadCrm() {
    setLoading('crm');
    const [leads, stages] = await Promise.all([api.get('/api/admin/crm/leads'), api.get('/api/admin/crm/pipeline')]);
    if (!leads.ok) return setError('crm', apiErr(leads));
    const items = leads.data?.items || [];
    const stageRows = stages.ok ? (stages.data?.stages || []) : [];
    const v = view('crm');
    v.innerHTML = `
      <section class="card stack">
        <h2>Create lead</h2>
        <form id="lead-form" class="form-inline" novalidate>
          <div class="field"><label for="lead-type">Lead type</label><select id="lead-type" name="leadType"><option value="institution">institution</option><option value="employer">employer</option></select></div>
          <div class="field"><label for="lead-name">Name</label><input id="lead-name" name="name" required></div>
          <div class="field"><label for="lead-contact">Contact name</label><input id="lead-contact" name="contactName"></div>
          <div class="field"><label for="lead-email">Contact email</label><input id="lead-email" name="contactEmail" type="email"></div>
          <button class="btn btn-primary" type="submit">Create lead</button>
        </form>
        <div id="lead-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Pipeline summary</h2>
        ${stageRows.length ? `<div class="table-wrap"><table><thead><tr><th>Stage</th><th>Leads</th></tr></thead><tbody>${stageRows.map(s => `<tr><td>${esc(s.stage ?? '')}</td><td class="num">${esc(s.count ?? 0)}</td></tr>`).join('')}</tbody></table></div>` : stateHtml('', 'No pipeline data yet.')}
      </section>
      <section class="card stack">
        <h2>Leads</h2>
        ${items.length ? `<ul class="list-reset">${items.map(l => `<li><div><strong>${esc(l.name)}</strong> <span class="badge">${esc(l.lead_type)}</span><div class="small muted">${esc(l.contact_name || '—')} · ${esc(l.contact_email || '—')}</div></div><div class="row"><select data-lead="${esc(l.id)}" aria-label="Stage">${CRM_STAGES.map(s => `<option value="${s}" ${l.stage === s ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" type="button" data-follow="${esc(l.id)}">Follow-up</button><button class="btn btn-ghost btn-sm" type="button" data-fb="${esc(l.id)}">Feedback</button></div></li>`).join('')}</ul>` : stateHtml('', 'No leads yet.')}
      </section>`;
    $('lead-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target); const st = $('lead-status');
      if (!String(fd.get('name') || '').trim()) { st.innerHTML = stateHtml('error', 'Lead name required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Create lead');
      const r = await api.post('/api/admin/crm/leads', { leadType: fd.get('leadType'), name: fd.get('name'), contactName: fd.get('contactName'), contactEmail: fd.get('contactEmail') });
      btnBusy(btn, false, 'Create lead');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      st.innerHTML = stateHtml('success', 'Lead created.');
      await loadCrm();
    });
    for (const sel of v.querySelectorAll('select[data-lead]')) sel.addEventListener('change', async () => {
      sel.disabled = true;
      const r = await api.post('/api/admin/crm/leads/' + encodeURIComponent(sel.dataset.lead) + '/stage', { stage: sel.value });
      if (!r.ok) alert(apiErr(r)); else await loadCrm();
    });
    for (const b of v.querySelectorAll('[data-follow]')) b.addEventListener('click', async () => {
      const note = prompt('Follow-up note'); if (!note) return;
      btnBusy(b, true, 'Follow-up');
      const r = await api.post('/api/admin/crm/leads/' + encodeURIComponent(b.dataset.follow) + '/followups', { note });
      btnBusy(b, false, 'Follow-up');
      if (r.ok) await loadCrm(); else alert(apiErr(r));
    });
    for (const b of v.querySelectorAll('[data-fb]')) b.addEventListener('click', async () => {
      const rating = Number(prompt('Feedback rating (1-5)', '4'));
      if (!rating || rating < 1 || rating > 5) return;
      const comment = prompt('Comment') || '';
      btnBusy(b, true, 'Feedback');
      const r = await api.post('/api/admin/crm/leads/' + encodeURIComponent(b.dataset.fb) + '/feedback', { rating, comment });
      btnBusy(b, false, 'Feedback');
      if (r.ok) await loadCrm(); else alert(apiErr(r));
    });
  }

  async function loadVerification() {
    setLoading('verification');
    const [inst, roles] = await Promise.all([api.get('/api/institutions'), api.get('/api/employers/roles')]);
    const insts = inst.ok ? (inst.data?.items || []) : [];
    const v = view('verification');
    v.innerHTML = `
      <section class="card stack">
        <h2>Institution tenants</h2>
        ${insts.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Domain</th><th>Verification</th><th>ID</th></tr></thead><tbody>${insts.map(o => `<tr><td>${esc(o.name)}</td><td>${esc(o.domain || '—')}</td><td><span class="badge">${esc(o.verification_state || 'unverified')}</span></td><td class="small">${esc(o.id)}</td></tr>`).join('')}</tbody></table></div>` : stateHtml('', 'No institution organisations yet.')}
      </section>
      <section class="card stack">
        <h2>Employer verification</h2>
        <p class="small muted">No employer-list endpoint exists on the platform API, so verification requires the employer ID issued by POST /api/employers/register.</p>
        <form id="verify-form" class="form-inline" novalidate>
          <div class="field"><label for="ver-id">Employer ID</label><input id="ver-id" name="employerId" required></div>
          <div class="field"><label for="ver-state">State</label><select id="ver-state" name="state">${['verified', 'pending', 'rejected', 'unverified'].map(s => `<option value="${s}">${s}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="submit">Update verification</button>
        </form>
        <div id="verify-status" role="status"></div>
        ${roles.ok ? `<p class="small muted">Visible roles: ${esc((roles.data?.items || []).length)}</p>` : ''}
      </section>`;
    $('verify-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const employerId = $('ver-id').value.trim(); const st = $('verify-status');
      if (!employerId) { st.innerHTML = stateHtml('error', 'Employer ID required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Update verification');
      const r = await api.post('/api/employers/' + encodeURIComponent(employerId) + '/verify', { state: $('ver-state').value });
      btnBusy(btn, false, 'Update verification');
      st.innerHTML = r.ok ? stateHtml('success', 'Verification state updated.') : stateHtml('error', apiErr(r));
    });
  }

  const loaders = { analytics: loadAnalytics, crm: loadCrm, verification: loadVerification };
  initTabs((name) => { const fn = loaders[name]; if (fn) fn(); });
  loadAnalytics();
  return { reload: (n) => loaders[n]?.() };
}

if (typeof document !== 'undefined') {
  initConsole({ onReady: (api) => mountAdmin(api), hideRegister: true });
}
