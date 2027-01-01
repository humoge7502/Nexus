// Institution console controller — tenant-scoped cohorts, students, analytics, interventions, reports, plan.
import { initConsole, initTabs, stateHtml, esc } from '../shared/console.js';
import { formatMinor } from '../shared/api.js';
import { renderPricingTable, FALLBACK_PRICING, parseCsvRoster } from '../shared/render.js';

const $ = (id) => document.getElementById(id);
const apiErr = (r) => r?.error?.message || 'Request failed';
function view(n) { return $('view-' + n); }
function setLoading(n, m = 'Loading…') { const el = view(n); if (el) el.innerHTML = stateHtml('loading', m); }
function setError(n, m) { const el = view(n); if (el) el.innerHTML = stateHtml('error', m); }
function btnBusy(b, busy, label) { if (!b) return; b.disabled = !!busy; if (label) b.textContent = busy ? 'Working…' : label; }

function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function toCsv(rows, cols) {
  const header = cols.join(',');
  const body = rows.map(r => cols.map(c => csvEscape(r[c])).join(',')).join('\n');
  return header + '\n' + body;
}
function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

export function mountInstitution(api, actor) {
  const orgId = actor?.orgId;
  const state = { cohorts: [], students: [], analytics: null, reports: null, interventions: [] };
  if (!orgId) {
    for (const n of ['cohorts', 'students', 'analytics', 'interventions', 'reports', 'plan']) {
      const el = view(n); if (el) el.innerHTML = stateHtml('error', 'Your account has no institution organisation attached. Ask an institution admin to assign your tenant.');
    }
    return {};
  }
  const base = `/api/institutions/${encodeURIComponent(orgId)}`;

  async function loadCohorts() {
    setLoading('cohorts');
    const [co, st] = await Promise.all([api.get(base + '/cohorts'), api.get(base + '/students')]);
    if (!co.ok) return setError('cohorts', apiErr(co));
    state.cohorts = co.data?.cohorts || [];
    state.students = st.ok ? (st.data?.students || []) : [];
    const v = view('cohorts');
    v.innerHTML = `
      <section class="card stack">
        <h2>Create cohort</h2>
        <form id="cohort-form" class="form-inline" novalidate>
          <div class="field"><label for="co-name">Cohort name</label><input id="co-name" name="name" required></div>
          <div class="field"><label for="co-year">Year</label><input id="co-year" name="year" type="number" placeholder="2026"></div>
          <button class="btn btn-primary" type="submit">Create cohort</button>
        </form>
        <div id="cohort-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Import students (CSV)</h2>
        <form id="import-form" class="stack" novalidate>
          <div class="field"><label for="imp-cohort">Assign to cohort</label><select id="imp-cohort" name="cohortId"><option value="">Unassigned</option>${state.cohorts.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="imp-csv">CSV (columns: email, name)</label><textarea id="imp-csv" name="csv" rows="4" placeholder="email,name\na@b.edu,Asha"></textarea></div>
          <button class="btn btn-secondary" type="submit">Import CSV</button>
        </form>
        <div id="import-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Cohorts</h2>
        ${state.cohorts.length ? `<ul class="list-reset">${state.cohorts.map(c => `<li><div><strong>${esc(c.name)}</strong><div class="small muted">Year: ${esc(c.year || '—')} · members: ${esc(c.member_count ?? 0)}</div></div><span class="badge">${esc(c.id.slice(0, 8))}</span></li>`).join('')}</ul>` : stateHtml('', 'No cohorts yet. Create one above.')}
      </section>`;
    $('cohort-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target); const st = $('cohort-status');
      if (!String(fd.get('name') || '').trim()) { st.innerHTML = stateHtml('error', 'Cohort name required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Create cohort');
      const r = await api.post(base + '/cohorts', { name: fd.get('name'), year: fd.get('year') ? Number(fd.get('year')) : null });
      btnBusy(btn, false, 'Create cohort');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      st.innerHTML = stateHtml('success', 'Cohort created.');
      await loadCohorts();
    });
    $('import-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const parsed = parseCsvRoster($('imp-csv').value);
      const st = $('import-status');
      if (parsed.errors.length) { st.innerHTML = stateHtml('error', parsed.errors.join(' ')); return; }
      if (!parsed.rows.length) { st.innerHTML = stateHtml('error', 'No valid rows found in CSV.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Import CSV');
      const r = await api.post(base + '/import', { rows: parsed.rows, cohortId: $('imp-cohort').value || null });
      btnBusy(btn, false, 'Import CSV');
      if (!r.ok) { st.innerHTML = stateHtml('error', apiErr(r)); return; }
      const d = r.data || {};
      st.innerHTML = stateHtml('success', `Imported ${d.imported ?? parsed.rows.length} rows` + (d.skipped?.length ? ` (skipped ${d.skipped.length})` : '') + '.');
      await loadCohorts();
    });
  }

  async function loadStudents() {
    setLoading('students');
    const r = await api.get(base + '/students');
    if (!r.ok) return setError('students', apiErr(r));
    state.students = r.data?.students || [];
    const s = r.data?.readinessSummary || {};
    const v = view('students');
    v.innerHTML = `
      <section class="card stack">
        <h2>Students</h2>
        <div class="stat-grid">
          <div class="stat"><div class="stat-label">Total</div><div class="metric">${esc(s.total ?? state.students.length)}</div></div>
          <div class="stat"><div class="stat-label">Evaluated</div><div class="metric">${esc(s.evaluated ?? 0)}</div></div>
          <div class="stat"><div class="stat-label">Avg readiness</div><div class="metric">${esc(s.avgReadiness ?? '—')}</div></div>
          <div class="stat"><div class="stat-label">Verified evidence</div><div class="metric">${esc(s.verifiedEvidenceTotal ?? 0)}</div></div>
        </div>
        ${state.students.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Evidence</th><th>Verified</th><th>Readiness</th></tr></thead><tbody>${state.students.map(x => `<tr><td>${esc(x.full_name || '—')}</td><td>${esc(x.email)}</td><td class="num">${esc(x.evidence_count ?? 0)}</td><td class="num">${esc(x.verified_evidence_count ?? 0)}</td><td class="num">${esc(x.readiness_score ?? '—')}</td></tr>`).join('')}</tbody></table></div>` : stateHtml('', 'No students in this institution yet.')}
      </section>`;
  }

  async function loadAnalytics() {
    setLoading('analytics');
    const [r, rep] = await Promise.all([api.get(base + '/analytics'), api.get(base + '/reports')]);
    if (!r.ok) return setError('analytics', apiErr(r));
    state.analytics = r.data;
    const reports = rep.ok ? rep.data : null;
    const d = r.data || {};
    const dist = d.readinessDistribution || {};
    const dims = d.dimensionAverages || {};
    const gaps = d.skillGaps || [];
    const v = view('analytics');
    v.innerHTML = `
      <section class="card stack">
        <h2>Readiness analytics</h2>
        <p class="small muted">Real users counted: ${esc(d.realUsers ?? 0)} · demo/test excluded: ${esc(d.excludedDemoUsers ?? 0)}</p>
        <div class="stat-grid">
          <div class="stat"><div class="stat-label">Evaluated</div><div class="metric">${esc(d.evaluatedStudents ?? 0)}</div></div>
          <div class="stat"><div class="stat-label">Avg readiness</div><div class="metric">${esc(d.avgReadiness ?? '—')}</div></div>
          <div class="stat"><div class="stat-label">Low / Med / High</div><div class="metric">${esc(dist.low ?? 0)} / ${esc(dist.medium ?? 0)} / ${esc(dist.high ?? 0)}</div></div>
        </div>
      </section>
      <section class="card stack">
        <h2>Dimension averages</h2>
        ${Object.keys(dims).length ? `<div class="table-wrap"><table><thead><tr><th>Dimension</th><th>Average</th></tr></thead><tbody>${Object.entries(dims).map(([k, val]) => `<tr><td>${esc(k)}</td><td class="num">${esc(val)}</td></tr>`).join('')}</tbody></table></div>` : stateHtml('', 'No dimension data yet.')}
        <h3>Skill gaps</h3>
        ${gaps.length ? `<ul class="list-reset">${gaps.map(g => `<li><span>${esc(g.dimension)}</span><span class="badge badge-ember">${esc(g.avgScore)}</span></li>`).join('')}</ul>` : stateHtml('', 'No skill gaps detected.')}
      </section>
      <section class="card stack">
        <h2>Cohort &amp; intervention overview</h2>
        ${reports ? `<p class="small muted">Generated ${esc(reports.generatedAt || '')} · students ${esc(reports.studentCount ?? 0)} · evaluated ${esc(reports.evaluatedStudents ?? 0)} · verified evidence ${esc(reports.verifiedEvidenceCount ?? 0)} · open interventions ${esc(reports.openInterventionsCount ?? 0)}</p>
        <h3>Cohorts</h3>
        ${(reports.cohortBreakdown || []).length ? `<ul class="list-reset">${reports.cohortBreakdown.map(c => `<li><span>${esc(c.name)}</span><span class="small muted">${esc(c.year || '—')} · ${esc(c.member_count ?? 0)} members</span></li>`).join('')}</ul>` : stateHtml('', 'No cohorts recorded yet.')}` : stateHtml('', 'Report summary unavailable.')}
      </section>`;
  }

  async function loadInterventions() {
    setLoading('interventions');
    const [list, st] = await Promise.all([api.get(base + '/interventions'), api.get(base + '/students')]);
    if (!list.ok) return setError('interventions', apiErr(list));
    state.interventions = list.data?.items || [];
    const students = st.ok ? (st.data?.students || []) : [];
    const v = view('interventions');
    v.innerHTML = `
      <section class="card stack">
        <h2>Create intervention</h2>
        <form id="iv-form" class="form-inline" novalidate>
          <div class="field"><label for="iv-user">Student</label><select id="iv-user" name="userId">${students.map(s => `<option value="${esc(s.id)}">${esc(s.full_name || s.email)}</option>`).join('') || '<option value="">No students available</option>'}</select></div>
          <div class="field"><label for="iv-title">Title</label><input id="iv-title" name="title" required></div>
          <button class="btn btn-primary" type="submit">Create intervention</button>
        </form>
        <div id="iv-status" role="status"></div>
      </section>
      <section class="card stack">
        <h2>Interventions</h2>
        ${state.interventions.length ? `<ul class="list-reset">${state.interventions.map(iv => `<li><div><strong>${esc(iv.title)}</strong><div class="small muted">Status: ${esc(iv.status || 'open')} · user ${esc(String(iv.user_id || '').slice(0, 8))}</div></div><div class="row"><select data-iv="${esc(iv.id)}" aria-label="Status">${['open', 'in_progress', 'completed', 'cancelled'].map(s => `<option value="${s}" ${iv.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="btn btn-ghost btn-sm" type="button" data-ms="${esc(iv.id)}">Add milestone</button></div></li>`).join('')}</ul>` : stateHtml('', 'No interventions yet.')}
        <div id="iv-detail"></div>
      </section>`;
    $('iv-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const userId = $('iv-user').value, title = $('iv-title').value.trim(), stEl = $('iv-status');
      if (!userId) { stEl.innerHTML = stateHtml('error', 'Select a student.'); return; }
      if (!title) { stEl.innerHTML = stateHtml('error', 'Title required.'); return; }
      const btn = e.target.querySelector('button[type="submit"]'); btnBusy(btn, true, 'Create intervention');
      const r = await api.post(base + '/interventions', { userId, title });
      btnBusy(btn, false, 'Create intervention');
      if (!r.ok) { stEl.innerHTML = stateHtml('error', apiErr(r)); return; }
      stEl.innerHTML = stateHtml('success', 'Intervention created.');
      await loadInterventions();
    });
    for (const sel of v.querySelectorAll('select[data-iv]')) sel.addEventListener('change', async () => {
      sel.disabled = true;
      const r = await api.patch(base + '/interventions/' + encodeURIComponent(sel.dataset.iv), { status: sel.value });
      if (!r.ok) alert(apiErr(r)); else await loadInterventions();
    });
    for (const b of v.querySelectorAll('[data-ms]')) b.addEventListener('click', async () => {
      const title = prompt('Milestone title'); if (!title) return;
      btnBusy(b, true, 'Add milestone');
      const r = await api.post(base + '/interventions/' + encodeURIComponent(b.dataset.ms) + '/milestones', { title });
      btnBusy(b, false, 'Add milestone');
      if (r.ok) $('iv-detail').innerHTML = stateHtml('success', 'Milestone added.');
      else $('iv-detail').innerHTML = stateHtml('error', apiErr(r));
    });
  }

  async function loadReports() {
    setLoading('reports');
    const r = await api.get(base + '/reports');
    if (!r.ok) return setError('reports', apiErr(r));
    state.reports = r.data;
    const d = r.data || {};
    const v = view('reports');
    v.innerHTML = `
      <section class="card stack">
        <h2>Institution reports</h2>
        <div class="row"><button class="btn btn-secondary" type="button" id="export-reports">Export CSV</button></div>
        <div id="reports-status" role="status"></div>
        <pre class="card-sunken small" id="reports-json">${esc(JSON.stringify(d, null, 2))}</pre>
      </section>`;
    $('export-reports').addEventListener('click', () => {
      const cohortRows = d.cohortBreakdown || [];
      const summary = [
        { metric: 'studentCount', value: d.studentCount ?? '' },
        { metric: 'evaluatedStudents', value: d.evaluatedStudents ?? '' },
        { metric: 'avgReadiness', value: d.avgReadiness ?? '' },
        { metric: 'evidenceCount', value: d.evidenceCount ?? '' },
        { metric: 'verifiedEvidenceCount', value: d.verifiedEvidenceCount ?? '' },
        { metric: 'interventionsCount', value: d.interventionsCount ?? '' },
        { metric: 'openInterventionsCount', value: d.openInterventionsCount ?? '' },
      ];
      const csv = toCsv(summary, ['metric', 'value']) + '\n' + (cohortRows.length ? toCsv(cohortRows, Object.keys(cohortRows[0])) : 'cohort,members\n');
      downloadCsv('institution-report.csv', csv);
      $('reports-status').innerHTML = stateHtml('success', 'CSV exported.');
    });
  }

  async function loadPlan() {
    setLoading('plan');
    const [plans, sub] = await Promise.all([api.get('/api/billing/plans', { noAuth: true }), api.get('/api/billing/subscription')]);
    if (!plans.ok && !sub.ok) return setError('plan', apiErr(plans));
    const pricing = plans.ok ? plans.data?.pricing : FALLBACK_PRICING;
    const entitlements = sub.ok ? (sub.data?.entitlements || []) : [];
    const planId = sub.ok ? sub.data?.planId : null;
    const instPlans = Object.values(pricing?.institution_packages || {});
    const v = view('plan');
    v.innerHTML = `
      <section class="card stack">
        <h2>Contract &amp; plan</h2>
        <p>Plan: <strong>${esc(planId || 'none')}</strong></p>
        <p class="small muted">Entitlements: ${entitlements.length ? entitlements.map(x => `<span class="badge">${esc(x)}</span>`).join(' ') : '<span class="muted">None</span>'}</p>
        <div id="plan-status" role="status"></div>
        <div class="form-inline">
          <div class="field"><label for="plan-select">Institution package</label><select id="plan-select">${instPlans.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(formatMinor(p.amount_minor, pricing?.currency || 'INR'))}/yr${p.seats ? ' · ' + esc(p.seats) + ' seats' : ''}</option>`).join('')}</select></div>
          <button class="btn btn-primary" type="button" id="btn-checkout">Request demo checkout</button>
        </div>
      </section>
      <section class="card stack"><h2>Institution packages</h2>${renderPricingTable(pricing, { source: plans.ok ? 'api' : 'static-mirror' })}</section>`;
    $('btn-checkout').addEventListener('click', async (e) => {
      const btn = e.currentTarget; btnBusy(btn, true, 'Request demo checkout');
      const r = await api.post('/api/billing/checkout', { provider: 'demo', planId: $('plan-select').value, orgId });
      btnBusy(btn, false, 'Request demo checkout');
      $('plan-status').innerHTML = r.ok ? stateHtml('success', 'Demo checkout created — no real charge.') : stateHtml('error', apiErr(r));
      if (r.ok) await loadPlan();
    });
  }

  const loaders = { cohorts: loadCohorts, students: loadStudents, analytics: loadAnalytics, interventions: loadInterventions, reports: loadReports, plan: loadPlan };
  initTabs((name) => { const fn = loaders[name]; if (fn) fn(); });
  loadCohorts();
  return { reload: (n) => loaders[n]?.() };
}

if (typeof document !== 'undefined') {
  initConsole({ onReady: (api, actor) => mountInstitution(api, actor), registerRole: 'student', hideRegister: true });
}
