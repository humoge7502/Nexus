import { resolveApiBase, createApiClient, showError } from '../shared/api.js';
import { renderPricingTable, FALLBACK_PRICING, validateEnquiryForm, validateLoginForm, validateRegisterForm, escapeAttr } from '../shared/render.js';

const api = createApiClient({ base: resolveApiBase(location.search) });

async function initPricing() {
  const root = document.getElementById('pricing-root');
  if (!root) return;
  const r = await api.get('/api/billing/plans', { noAuth: true });
  if (r.ok && r.data?.pricing) {
    root.innerHTML = renderPricingTable(r.data.pricing, { source: 'api' });
  } else {
    root.innerHTML = renderPricingTable(FALLBACK_PRICING, { source: 'static-mirror' });
  }
}

function showFieldErrors(errorsMap) {
  for (const [k, msg] of Object.entries(errorsMap)) {
    const el = document.getElementById('err-' + k);
    if (el) el.textContent = msg;
    const input = document.getElementById(k);
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
}

function initEnquiry() {
  const form = document.getElementById('enquiry-form');
  if (!form) return;
  const params = new URLSearchParams(location.search);
  if (params.get('aud') === 'employer') document.getElementById('enq-aud').value = 'employer';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = { name: fd.get('name'), email: fd.get('email'), organisation: fd.get('organisation'), aud: fd.get('aud') };
    const v = validateEnquiryForm(payload);
    showFieldErrors(v.errors);
    const status = document.getElementById('enquiry-status');
    if (!v.valid) { status.innerHTML = '<div class="state state-error" role="alert">Fix the highlighted fields.</div>'; return; }
    status.innerHTML = '<div class="state state-loading">Sending…</div>';
    const r = await api.post('/api/public/enquiries', payload, { noAuth: true });
    if (r.ok) {
      status.innerHTML = '<div class="state state-success">Thanks — your enquiry was received and logged for our team.</div>';
      form.reset();
    } else {
      status.innerHTML = `<div class="state state-error" role="alert">${escapeAttr(r.error.message)}</div>`;
    }
  });
}

function initAuth(mode) {
  const form = document.getElementById(mode + '-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const email = fd.get('email'), password = fd.get('password'), fullName = fd.get('fullName');
    const v = mode === 'login' ? validateLoginForm({ email, password }) : validateRegisterForm({ email, password, fullName });
    showFieldErrors(v.errors);
    const status = document.getElementById('auth-status');
    if (!v.valid) { status.innerHTML = '<div class="state state-error" role="alert">Fix the highlighted fields.</div>'; return; }
    status.innerHTML = '<div class="state state-loading">Submitting…</div>';
    const r = mode === 'login' ? await api.login(email, password) : await api.register({ email, password, fullName, role: 'student' });
    if (!r.ok) { status.innerHTML = `<div class="state state-error" role="alert">${escapeAttr(r.error.message)}</div>`; return; }
    localStorage.setItem('sagitta_token', r.data.token);
    status.innerHTML = '<div class="state state-success">Signed in. Redirecting…</div>';
    setTimeout(() => { location.href = '../student/index.html?api=' + encodeURIComponent(api.base); }, 600);
  });
}

initPricing();
initEnquiry();
initAuth('login');
initAuth('signup');
