// Student workspace controller — wires console shell, tabs, and all tab views to the platform API.
import { initConsole, initTabs, stateHtml, esc } from '../shared/console.js';
import { formatMinor } from '../shared/api.js';
import { renderPricingTable, FALLBACK_PRICING, validateEvidenceForm } from '../shared/render.js';

const $ = (id) => document.getElementById(id);
const VIS = ['private', 'institution', 'public_employer_optin'];
const STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
const APP_STATUS = ['draft', 'submitted', 'shortlisted', 'interviewing', 'offered', 'hired', 'rejected', 'withdrawn'];
// UI stage names map onto the backend application status enum.
const STAGE_TO_STATUS = { saved: 'draft', applied: 'submitted', interview: 'interviewing', offer: 'offered', rejected: 'rejected' };

function normalizeEval(ev) {
  if (!ev) return null;
  const dims = ev.dimensions || {};
  const gaps = Array.isArray(ev.gaps) && ev.gaps.length ? ev.gaps : Object.entries(dims).filter(([, v]) => Number(v) < 40).map(([k]) => k);
  const actions = Array.isArray(ev.recommendedActions) && ev.recommendedActions.length
    ? ev.recommendedActions
    : gaps.map(g => ({ dimension: g, action: `Add verified evidence for ${g.replace(/_/g, ' ')}`, priority: Number(dims[g]) === 0 ? 'high' : 'medium' }));
  return { ...ev, dimensions: dims, gaps, recommendedActions: actions, scoring_model_version: ev.scoring_model_version || ev.scoringModelVersion || '' };
}

function view(name) { return $('view-' + name); }
function setLoading(name, msg = 'Loading…') { const el = view(name); if (el) el.innerHTML = stateHtml('loading', msg); }
function setError(name, msg) { const el = view(name); if (el) el.innerHTML = stateHtml('error', msg); }
function setOk(name, msg) { const el = view(name); if (el) el.innerHTML = stateHtml('success', msg); }
function btnBusy(btn, busy, label) {
  if (!btn) return;
  btn.disabled = !!busy;
  if (label) btn.textContent = busy ? 'Working…' : label;
}
function apiErr(r) { return r?.error?.message || 'Request failed'; }

export function mountStudent(api, actor) {
  const state = { readiness: null, history: [], profile: null, evidence: [], chat: [], conversationId: null, lastEvaluation: null };

  // ---------- Dashboard ----------
  async function loadDashboard() {
    const v = view('dashboard'); if (!v) return;
    setLoading('dashboard');
    const [myProfile, hist] = await Promise.all([api.get('/api/students/me/profile'), api.get('/api/readiness/history')]);
    if (!myProfile.ok && !hist.ok) return setError('dashboard', apiErr(myProfile));
    state.profile = myProfile.ok ? myProfile.data?.profile : null;
    state.history = hist.ok ? (hist.data?.history || []) : [];
    const latest = normalizeEval(state.lastEvaluation) || normalizeEval(state.history[0] || null);
    state.readiness = latest;
    v.innerHTML = `
      <section class="card stack">
        <h2>Readiness dashboard</h2>
        <div id="dash-score">${latest ? `<p class="metric">${esc(latest.score)}<span class="small muted"> / 100</span></p><p class="small muted">Evaluated ${esc(latest.created_at || '')} · model ${esc(latest.scoring_model_version || '')}</p>` : stateHtml('', 'No readiness evaluation yet. Run “Evaluate readiness” below.')}</div>
        <div class="row"><button class="btn btn-primary" id="btn-evaluate" type="button">Evaluate readiness</button></div>
        <div id="dash-status" role="status"></div>
        <div id="dash-detail"></div>
      </section>
      <section class="card stack">
        <h2>Profile &amp; onboarding</h2>
        <form id="profile-form" class="form-inline" novalidate>
          <div class="field"><label for="p-headline">Headline</label><input id="p-headline" name="headline" value="${esc(state.profile?.headline || '')}"></div>
          <div class="field"><label for="p-city">City</label><input id="p-city" name="city" value="${esc(state.profile?.city || '')}"></div>
          <div class="field"><label for="p-grad">Graduation year</label><input id="p-grad" name="graduation_year" type="number" value="${esc(state.profile?.graduation_year || '')}"></div>
          <div class="field"><label for="p-vis">Visibility</label><select id="p-vis" name="visibility">${VIS.map(x => `<option value="${x}" ${state.profile?.visibility === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          <div class="field"><label for="p-linkedin">LinkedIn URL</label><input id="p-linkedin" name="linkedin_url" type="url" value="${esc(state.profile?.linkedin_url || '')}"></div>
          <div class="field"><label for="p-bio">Bio</label><input id="p-bio" name="bio" value="${esc(state.profile?.bio || '')}"></div>
          <button class="btn btn-secondary" type="submit">Save profile</button>
        </form>
        <div id="profile-status" role="status"></div>
      </section>
      <section class="card stack"><h2>Evaluation history</h2><div id="dash-history"></div></section>`;
    renderDashboardDetail(latest, state.history);
    $('btn-evaluate').addEventListener('click', async (e) => {
      const b = e.currentTarget; btnBusy(b, true, 'Evaluate readiness');
      const r = await api.post('/api/readiness/evaluate', {});
      btnBusy(b, false, 'Evaluate readiness');
      if (!r.ok) { $('dash-status').innerHTML = `<div class="state state-error" role="alert">${esc(apiErr(r))}</div>`; return; }
      $('dash-status').innerHTML = '<div class="state state-success" role="status">Readiness evaluated.</div>';
      state.readiness = normalizeEval(r.data.evaluation);
      state.lastEvaluation = r.data.evaluation;
      await loadDashboard();
    });
    $('profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {};
      for (const [k, val] of fd.entries()) if (String(val).trim() !== '') payload[k] = k === 'graduation_year' ? Number(val) : String(val);
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Save profile');
      const r = await api.put('/api/students/me/profile', payload);
      btnBusy(btn, false, 'Save profile');
      const st = $('profile-status');
      if (!r.ok) { st.innerHTML = `<div class="state state-error" role="alert">${esc(apiErr(r))}</div>`; return; }
      st.innerHTML = '<div class="state state-success" role="status">Profile saved.</div>';
      state.profile = r.data?.profile || state.profile;
    });
  }

  function renderDashboardDetail(ev, history) {
    const detail = $('dash-detail'); const hEl = $('dash-history');
    if (detail) {
      if (!ev) detail.innerHTML = stateHtml('', 'Evaluate readiness to see dimensions, gaps, and recommended actions.');
      else {
        const dims = ev.dimensions || {};
        const gaps = ev.gaps || [];
        const actions = ev.recommendedActions || [];
        const expl = ev.explanation || {};
        detail.innerHTML = `
          <h3>Dimensions</h3>
          <div class="table-wrap"><table><thead><tr><th>Dimension</th><th>Score</th></tr></thead><tbody>
            ${Object.entries(dims).map(([k, val]) => `<tr><td>${esc(k)}</td><td class="num">${esc(val)}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">No dimensions yet.</td></tr>'}
          </tbody></table></div>
          <h3>Gaps</h3>
          <ul class="list-reset">${gaps.map(g => `<li><span>${esc(g)}</span></li>`).join('') || '<li class="muted">No gaps detected.</li>'}</ul>
          <h3>Recommended actions</h3>
          <ul class="list-reset">${actions.map(a => `<li><span>${esc(a.action || a.dimension)}</span><span class="badge">${esc(a.priority || 'info')}</span></li>`).join('') || '<li class="muted">No recommendations.</li>'}</ul>
          <h3>Explanation</h3>
          <div class="card-sunken small">${Object.entries(expl).map(([k, val]) => `<p><strong>${esc(k)}</strong>: evidence=${esc(val.hasEvidence)} · missing=${esc((val.missingInformation || []).join(', ') || 'none')}</p>`).join('') || '<p class="muted">No explanation provided.</p>'}</div>`;
      }
    }
    if (hEl) {
      hEl.innerHTML = history.length
        ? `<ul class="list-reset">${history.map(h => `<li><span>Score ${esc(h.score)}/100</span><span class="small muted">${esc(h.created_at || '')}</span></li>`).join('')}</ul>`
        : stateHtml('', 'No evaluation history yet.');
    }
  }

  // ---------- Evidence ----------
  async function loadEvidence() {
    setLoading('evidence');
    const r = await api.get('/api/evidence');
    if (!r.ok) return setError('evidence', apiErr(r));
    state.evidence = r.data?.items || [];
    renderEvidence();
  }
  function renderEvidence() {
    const v = view('evidence'); if (!v) return;
    const rows = state.evidence.map(e => `
      <li>
        <div>
          <strong>${esc(e.title)}</strong>
          <div class="small muted">${esc(e.evidence_type)} · visibility: ${esc(e.visibility)} · state: <span class="badge">${esc(e.verification_state)}</span></div>
        </div>
        <div class="row">
          <select data-vis="${esc(e.id)}" aria-label="Visibility for ${esc(e.title)}">
            ${VIS.map(x => `<option value="${x}" ${e.visibility === x ? 'selected' : ''}>${x}</option>`).join('')}
          </select>
          <button class="btn btn-ghost btn-sm" type="button" data-versions="${esc(e.id)}">History</button>
          <button class="btn btn-danger btn-sm" type="button" data-del="${esc(e.id)}">Delete</button>
        </div>
      </li>`).join('');
    v.innerHTML = `
      <section class="card stack">
        <h2>Add evidence</h2>
        <form id="evidence-form" class="form-inline" novalidate>
          <div class="field"><label for="ev-title">Title</label><input id="ev-title" name="title" required></div>
          <div class="field"><label for="ev-type">Type</label><input id="ev-type" name="evidence_type" placeholder="project, certification, internship…" required></div>
          <div class="field"><label for="ev-desc">Description</label><input id="ev-desc" name="description"></div>
          <div class="field"><label for="ev-url">Source URL</label><input id="ev-url" name="source_url" type="url"></div>
          <div class="field"><label for="ev-vis">Visibility</label><select id="ev-vis" name="visibility">${VIS.map(x => `<option value="${x}">${x}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="submit">Add evidence</button>
        </form>
        <div id="evidence-status" role="status"></div>
        <div id="evidence-versions"></div>
      </section>
      <section class="card stack">
        <h2>Your evidence</h2>
        ${state.evidence.length ? `<ul class="list-reset">${rows}</ul>` : stateHtml('', 'No evidence recorded yet.')}
      </section>`;
    $('evidence-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = { title: fd.get('title'), evidence_type: fd.get('evidence_type'), description: fd.get('description'), source_url: fd.get('source_url'), visibility: fd.get('visibility') };
      const check = validateEvidenceForm(payload);
      const st = $('evidence-status');
      if (!check.valid) { st.innerHTML = `<div class="state state-error" role="alert">${esc(Object.values(check.errors).join(' '))}</div>`; return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Add evidence');
      const r = await api.post('/api/evidence', payload);
      btnBusy(btn, false, 'Add evidence');
      if (!r.ok) { st.innerHTML = `<div class="state state-error" role="alert">${esc(apiErr(r))}</div>`; return; }
      st.innerHTML = '<div class="state state-success" role="status">Evidence added.</div>';
      await loadEvidence();
    });
    for (const sel of v.querySelectorAll('select[data-vis]')) {
      sel.addEventListener('change', async () => {
        sel.disabled = true;
        const r = await api.patch('/api/evidence/' + encodeURIComponent(sel.dataset.vis), { visibility: sel.value });
        sel.disabled = false;
        if (r.ok) await loadEvidence();
        else alert(apiErr(r));
      });
    }
    for (const b of v.querySelectorAll('[data-versions]')) {
      b.addEventListener('click', async () => {
        btnBusy(b, true, 'History');
        const r = await api.get('/api/evidence/' + encodeURIComponent(b.dataset.versions) + '/versions');
        btnBusy(b, false, 'History');
        const box = $('evidence-versions');
        if (!r.ok) { box.innerHTML = stateHtml('error', apiErr(r)); return; }
        const vs = r.data?.versions || [];
        const rows = vs.map(x => {
          let snap = {};
          try { snap = JSON.parse(x.snapshot_json || '{}'); } catch { snap = {}; }
          return `<li><span>v${esc(x.version)} · ${esc(snap.title || x.title || '')}${snap.visibility ? ' · ' + esc(snap.visibility) : ''}</span><span class="small muted">${esc(x.created_at || '')}</span></li>`;
        }).join('');
        box.innerHTML = `<h3>Version history</h3>${vs.length ? `<ul class="list-reset">${rows}</ul>` : stateHtml('', 'No versions recorded yet.')}`;
      });
    }
    for (const b of v.querySelectorAll('[data-del]')) {
      b.addEventListener('click', async () => {
        if (!confirm('Delete this evidence item?')) return;
        btnBusy(b, true, 'Delete');
        const r = await api.del('/api/evidence/' + encodeURIComponent(b.dataset.del));
        btnBusy(b, false, 'Delete');
        if (r.ok) await loadEvidence(); else alert(apiErr(r));
      });
    }
  }

  // ---------- Simulator ----------
  function loadSimulator() {
    const v = view('simulator'); if (!v) return;
    v.innerHTML = `
      <section class="card stack">
        <h2>Scenario simulator</h2>
        <p class="notice" role="note">Provisional, non-predictive scenario simulation only. Readiness signals are not placement forecasts or guarantees.</p>
        <form id="sim-form" class="form-inline" novalidate>
          <div class="field"><label for="sim-readiness">Current readiness</label><input id="sim-readiness" name="readiness" type="number" min="0" max="100" value="50"></div>
          <div class="field"><label for="sim-prep">Interview prep</label><input id="sim-prep" name="interview_prep" type="number" min="0" max="100" value="40"></div>
          <div class="field"><label for="sim-verified">Verified evidence</label><input id="sim-verified" name="verified_evidence" type="number" min="0" value="0"></div>
          <div class="field"><label for="sim-apps">Applications</label><input id="sim-apps" name="applications" type="number" min="0" value="0"></div>
          <div class="field"><label for="sim-dready">Δ Readiness</label><input id="sim-dready" name="d_readiness" type="number" value="5"></div>
          <div class="field"><label for="sim-dprep">Δ Interview prep</label><input id="sim-dprep" name="d_interview_prep" type="number" value="10"></div>
          <button class="btn btn-primary" type="submit">Run simulation</button>
        </form>
        <div id="sim-status" role="status"></div>
        <div id="sim-out"></div>
      </section>`;
    $('sim-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const inputs = { readiness: Number(fd.get('readiness')), interview_prep: Number(fd.get('interview_prep')), verified_evidence: Number(fd.get('verified_evidence')), applications: Number(fd.get('applications')) };
      const deltas = { readiness: Number(fd.get('d_readiness')), interview_prep: Number(fd.get('d_interview_prep')) };
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Run simulation');
      $('sim-status').innerHTML = stateHtml('loading', 'Simulating…');
      const r = await api.post('/api/readiness/simulate', { inputs, deltas });
      btnBusy(btn, false, 'Run simulation');
      if (!r.ok) { $('sim-status').innerHTML = stateHtml('error', apiErr(r)); return; }
      $('sim-status').innerHTML = stateHtml('success', 'Simulation complete.');
      const sim = r.data?.simulation || {};
      const scenarios = Object.entries(sim.scenarios || {}).map(([k, val]) => `<li><span>${esc(k)} (Δ ${esc(val.delta)}) → projected readiness ${esc(val.projected?.readiness)}</span><span class="badge">${esc(val.readiness_change >= 0 ? '+' : '')}${esc(val.readiness_change)}</span></li>`).join('');
      $('sim-out').innerHTML = `<div class="card-sunken stack"><p>Baseline readiness: <strong>${esc(sim.baseline_readiness)}</strong></p><ul class="list-reset">${scenarios || '<li class="muted">No scenarios returned.</li>'}</ul><p class="small muted">${esc(sim.disclosure || 'Provisional, non-predictive.')}</p><p class="small muted">Model validated: ${esc(sim.model_validated)}</p></div>`;
    });
  }

  // ---------- Assistant ----------
  function loadAssistant() {
    const v = view('assistant'); if (!v) return;
    v.innerHTML = `
      <section class="card stack">
        <h2>AI coach</h2>
        <p class="small muted">Offline, rule-based coach. It never guarantees placement and refuses rule-override attempts.</p>
        <form id="chat-form" class="row" novalidate>
          <div class="field" style="flex:1"><label for="chat-msg">Message</label><input id="chat-msg" name="message" required></div>
          <button class="btn btn-primary" type="submit">Send</button>
          <button class="btn btn-ghost" type="button" id="chat-clear">Clear conversation</button>
        </form>
        <div id="chat-status" role="status"></div>
        <div id="chat-log" class="stack"></div>
      </section>`;
    renderChat();
    $('chat-clear').addEventListener('click', () => { state.chat = []; state.conversationId = null; renderChat(); $('chat-status').innerHTML = stateHtml('success', 'Conversation cleared.'); });
    $('chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('chat-msg'); const msg = input.value.trim();
      if (!msg) { $('chat-status').innerHTML = stateHtml('error', 'Enter a message.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Send');
      $('chat-status').innerHTML = stateHtml('loading', 'Thinking…');
      const r = await api.post('/api/ai/chat', { message: msg, conversationId: state.conversationId || undefined });
      btnBusy(btn, false, 'Send');
      if (!r.ok) { $('chat-status').innerHTML = stateHtml('error', apiErr(r)); return; }
      state.conversationId = r.data?.conversationId || state.conversationId;
      state.chat.push({ role: 'user', text: msg });
      state.chat.push({ role: 'assistant', text: r.data?.reply?.text || '', refused: !!r.data?.reply?.refused });
      input.value = '';
      $('chat-status').innerHTML = stateHtml('success', 'Reply received.');
      renderChat();
    });
  }
  function renderChat() {
    const log = $('chat-log'); if (!log) return;
    if (!state.chat.length) { log.innerHTML = stateHtml('', 'No conversation yet. Ask about readiness dimensions or next steps.'); return; }
    log.innerHTML = state.chat.map(m => `<div class="card-sunken ${m.refused ? 'notice notice-ember' : ''}"><strong>${esc(m.role)}</strong><p>${esc(m.text)}</p>${m.refused ? '<p class="small"><span class="badge badge-err">Safety refusal</span></p>' : ''}</div>`).join('');
  }

  // ---------- Applications ----------
  async function loadApplications() {
    setLoading('applications');
    const [apps, ev] = await Promise.all([api.get('/api/applications'), api.get('/api/opportunities')]);
    if (!apps.ok) return setError('applications', apiErr(apps));
    const items = apps.data?.items || [];
    const opps = ev.ok ? (ev.data?.items || []) : [];
    const v = view('applications');
    v.innerHTML = `
      <section class="card stack">
        <h2>Track applications</h2>
        <form id="app-form" class="form-inline" novalidate>
          <div class="field"><label for="app-opp">Opportunity</label><select id="app-opp" name="opportunityId">${opps.map(o => `<option value="${esc(o.id)}">${esc(o.title)}</option>`).join('') || '<option value="">No opportunities available</option>'}</select></div>
          <div class="field"><label for="app-note">Cover note</label><input id="app-note" name="coverNote"></div>
          <div class="field"><label for="app-stage">Stage</label><select id="app-stage" name="status">${STAGES.map(s => `<option value="${s}">${s}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="submit">Create application</button>
        </form>
        <div id="app-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Your applications</h2>
        ${items.length ? `<ul class="list-reset">${items.map(a => `<li><div><strong>${esc(a.opportunity_id)}</strong><div class="small muted">Status: ${esc(a.status)} · note: ${esc(a.cover_note || '—')}</div></div><select data-app="${esc(a.id)}" aria-label="Update status">${APP_STATUS.map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></li>`).join('')}</ul>` : stateHtml('', 'No applications yet.')}
      </section>`;
    $('app-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const opportunityId = fd.get('opportunityId');
      const st = $('app-status');
      if (!opportunityId) { st.innerHTML = stateHtml('error', 'Select an opportunity first.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Create application');
      const r = await api.post('/api/applications', { opportunityId, coverNote: fd.get('coverNote') || null });
      if (r.ok) {
        const want = STAGE_TO_STATUS[fd.get('stage')] || 'submitted';
        if (want !== 'submitted' && r.data?.application?.id) {
          const p = await api.patch('/api/applications/' + encodeURIComponent(r.data.application.id), { status: want });
          if (!p.ok) { btnBusy(btn, false, 'Create application'); st.innerHTML = stateHtml('error', 'Created, but stage update failed: ' + apiErr(p)); await loadApplications(); return; }
        }
      }
      btnBusy(btn, false, 'Create application');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      st.innerHTML = stateHtml('success', 'Application created.');
      await loadApplications();
    });
    for (const sel of v.querySelectorAll('select[data-app]')) {
      sel.addEventListener('change', async () => {
        sel.disabled = true;
        const r = await api.patch('/api/applications/' + encodeURIComponent(sel.dataset.app), { status: sel.value });
        if (!r.ok) alert(apiErr(r));
        await loadApplications();
      });
    }
  }

  // ---------- Opportunities ----------
  async function loadOpportunities(q = '', type = '') {
    setLoading('opportunities');
    const qs = new URLSearchParams();
    if (q) qs.set('q', q); if (type) qs.set('type', type);
    const r = await api.get('/api/opportunities' + (qs.toString() ? '?' + qs : ''));
    if (!r.ok) return setError('opportunities', apiErr(r));
    let items = r.data?.items || [];
    if (q) { const lq = q.toLowerCase(); items = items.filter(o => String(o.title || '').toLowerCase().includes(lq) || String(o.description || '').toLowerCase().includes(lq)); }
    if (type) items = items.filter(o => o.opportunity_type === type);
    const v = view('opportunities');
    v.innerHTML = `
      <section class="card stack">
        <h2>Opportunities</h2>
        <form id="opp-filter" class="form-inline" novalidate>
          <div class="field"><label for="opp-q">Search</label><input id="opp-q" name="q" value="${esc(q)}"></div>
          <div class="field"><label for="opp-type">Type</label><select id="opp-type" name="type"><option value="">All</option>${['job', 'internship', 'apprenticeship', 'project'].map(t => `<option value="${t}" ${type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <button class="btn btn-secondary" type="submit">Filter</button>
        </form>
        <div id="opp-status" role="status"></div>
      </section>
      <section class="card stack">
        ${items.length ? `<ul class="list-reset">${items.map(o => `<li><div><strong>${esc(o.title)}</strong> <span class="badge">${esc(o.verification_state)}</span><div class="small muted">${esc(o.opportunity_type)} · ${esc(o.location || 'Remote/unspecified')} · ${esc(o.source_name || 'source')}</div></div><div class="row"><button class="btn btn-primary btn-sm" type="button" data-save="${esc(o.id)}">Save</button><button class="btn btn-ghost btn-sm" type="button" data-report="${esc(o.id)}">Report</button></div></li>`).join('')}</ul>` : stateHtml('', 'No opportunities match your filters.')}
      </section>`;
    $('opp-filter').addEventListener('submit', (e) => { e.preventDefault(); loadOpportunities($('opp-q').value.trim(), $('opp-type').value); });
    for (const b of v.querySelectorAll('[data-save]')) b.addEventListener('click', async () => {
      btnBusy(b, true, 'Save');
      const r = await api.post('/api/opportunities/' + encodeURIComponent(b.dataset.save) + '/save', {});
      btnBusy(b, false, 'Save');
      $('opp-status').innerHTML = r.ok ? stateHtml('success', 'Opportunity saved.') : stateHtml('error', apiErr(r));
    });
    for (const b of v.querySelectorAll('[data-report]')) b.addEventListener('click', async () => {
      const reason = prompt('Why are you reporting this opportunity?');
      if (!reason) return;
      btnBusy(b, true, 'Report');
      const r = await api.post('/api/opportunities/' + encodeURIComponent(b.dataset.report) + '/report', { reason });
      btnBusy(b, false, 'Report');
      $('opp-status').innerHTML = r.ok ? stateHtml('success', 'Report submitted for review.') : stateHtml('error', apiErr(r));
    });
  }

  // ---------- Learning (connects to evidence creation) ----------
  async function loadLearning() {
    setLoading('learning');
    const r = await api.get('/api/evidence');
    if (!r.ok) return setError('learning', apiErr(r));
    const items = (r.data?.items || []).filter(e => ['learning_activity', 'credential'].includes(e.evidence_type));
    const v = view('learning');
    v.innerHTML = `
      <section class="card stack">
        <h2>Learning log</h2>
        <form id="learn-form" class="form-inline" novalidate>
          <div class="field"><label for="l-title">Title</label><input id="l-title" name="title" required></div>
          <div class="field"><label for="l-type">Kind</label><select id="l-type" name="evidence_type"><option value="learning_activity">Learning activity / DSA progress</option><option value="credential">Certification / credential</option></select></div>
          <div class="field"><label for="l-desc">Notes</label><input id="l-desc" name="description"></div>
          <div class="field"><label for="l-vis">Visibility</label><select id="l-vis" name="visibility">${VIS.map(x => `<option value="${x}">${x}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="submit">Log learning</button>
        </form>
        <div id="learn-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Logged learning &amp; credentials</h2>
        ${items.length ? `<ul class="list-reset">${items.map(e => `<li><div><strong>${esc(e.title)}</strong><div class="small muted">${esc(e.evidence_type)} · ${esc(e.description || '')}</div></div><span class="badge">${esc(e.verification_state)}</span></li>`).join('')}</ul>` : stateHtml('', 'No learning entries yet.')}
      </section>`;
    $('learn-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = { title: fd.get('title'), evidence_type: fd.get('evidence_type'), description: fd.get('description'), visibility: fd.get('visibility') };
      const check = validateEvidenceForm(payload); const st = $('learn-status');
      if (!check.valid) { st.innerHTML = stateHtml('error', Object.values(check.errors).join(' ')); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Log learning');
      const resp = await api.post('/api/evidence', payload);
      btnBusy(btn, false, 'Log learning');
      if (!resp.ok) { st.innerHTML = stateHtml('error', apiErr(resp)); return; }
      st.innerHTML = stateHtml('success', 'Learning entry logged as evidence.');
      await loadLearning();
    });
  }

  // ---------- Plan ----------
  async function loadPlan() {
    setLoading('plan');
    const [plans, sub] = await Promise.all([api.get('/api/billing/plans', { noAuth: true }), api.get('/api/billing/subscription')]);
    if (!plans.ok && !sub.ok) return setError('plan', apiErr(plans));
    const pricing = plans.ok ? plans.data?.pricing : FALLBACK_PRICING;
    const entitlements = sub.ok ? (sub.data?.entitlements || []) : [];
    const planId = sub.ok ? sub.data?.planId : null;
    const v = view('plan');
    const studentPlans = Object.values(pricing?.student_tiers || {});
    v.innerHTML = `
      <section class="card stack">
        <h2>Current plan</h2>
        <p>Plan: <strong>${esc(planId || 'free')}</strong></p>
        <p class="small muted">Entitlements: ${entitlements.length ? entitlements.map(x => `<span class="badge">${esc(x)}</span>`).join(' ') : '<span class="muted">None</span>'}</p>
        <div id="plan-status" role="status"></div>
        <div class="form-inline">
          <div class="field"><label for="plan-select">Upgrade plan</label><select id="plan-select">${studentPlans.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(formatMinor(p.amount_minor, pricing?.currency || 'INR'))}${esc(p.interval === 'month' ? '/mo' : p.interval === 'year' ? '/yr' : '')}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="button" id="btn-checkout">Start demo checkout</button>
        </div>
      </section>
      <section class="card stack"><h2>Plans</h2>${renderPricingTable(pricing, { source: plans.ok ? 'api' : 'static-mirror' })}</section>`;
    $('btn-checkout').addEventListener('click', async (e) => {
      const btn = e.currentTarget; btnBusy(btn, true, 'Start demo checkout');
      const r = await api.post('/api/billing/checkout', { provider: 'demo', planId: $('plan-select').value });
      btnBusy(btn, false, 'Start demo checkout');
      $('plan-status').innerHTML = r.ok
        ? stateHtml('success', 'Demo checkout created' + (r.data?.checkout_url ? ' — ' + r.data.checkout_url : '') + '. No real payment was charged.')
        : stateHtml('error', apiErr(r));
      if (r.ok) await loadPlan();
    });
  }

  // ---------- Routing ----------
  const loaders = {
    dashboard: loadDashboard,
    evidence: loadEvidence,
    simulator: loadSimulator,
    assistant: loadAssistant,
    applications: loadApplications,
    opportunities: () => loadOpportunities(),
    learning: loadLearning,
    plan: loadPlan,
  };
  initTabs((name) => { const fn = loaders[name]; if (fn) fn(); });

  // Guard: hide register form for privileged flows already handled in shell; mount initial view.
  loadDashboard();
  return { reload: (name) => loaders[name]?.() };
}

if (typeof document !== 'undefined') {
  initConsole({ onReady: (api, actor) => mountStudent(api, actor) });
}
