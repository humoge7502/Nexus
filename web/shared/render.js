// Pure rendering + validation helpers shared by public site and consoles (DOM-free for tests).
export const FALLBACK_PRICING = {
  currency: 'INR', version: 'static-mirror',
  student_tiers: {
    free: { id: 'student_free', name: 'Free', amount_minor: 0, interval: 'month', features: ['readiness_basic', 'evidence_5', 'opportunities_list'] },
    plus_monthly: { id: 'student_plus_monthly', name: 'Student Plus', amount_minor: 14900, interval: 'month', features: ['readiness_full', 'evidence_unlimited', 'ai_coach', 'scenario_simulator'] },
    annual: { id: 'student_annual', name: 'Student Annual', amount_minor: 99900, interval: 'year', features: ['readiness_full', 'evidence_unlimited', 'ai_coach', 'scenario_simulator', 'priority_support'] },
    career_pro_annual: { id: 'career_pro_annual', name: 'Career Pro', amount_minor: 199900, interval: 'year', features: ['readiness_full', 'evidence_unlimited', 'ai_coach', 'scenario_simulator', 'interview_prep_pro', 'employer_visibility_optin'] },
  },
  institution_packages: {
    pilot: { id: 'inst_pilot', name: 'Pilot', amount_minor: 7500000, interval: 'year', seats: 250, features: ['cohorts', 'readiness_analytics', 'interventions'] },
    campus: { id: 'inst_campus', name: 'Campus', amount_minor: 25000000, interval: 'year', seats: 2000, features: ['cohorts', 'readiness_analytics', 'interventions', 'placement_reports', 'sso_ready'] },
    enterprise_campus: { id: 'inst_enterprise', name: 'Enterprise Campus', amount_minor: 75000000, interval: 'year', seats: 10000, features: ['cohorts', 'readiness_analytics', 'interventions', 'placement_reports', 'sso_ready', 'custom_scoring_models', 'dedicated_support'] },
  },
  employer_plans: {
    paid_role_listing: { id: 'emp_role_listing', name: 'Paid Role Listing', amount_minor: 499900, interval: 'one_time', features: ['verified_role_listing', '30_day_visibility'] },
    featured_role: { id: 'emp_featured_role', name: 'Featured Role', amount_minor: 999900, interval: 'one_time', features: ['verified_role_listing', 'featured_placement', '60_day_visibility'] },
    annual_talent_dashboard: { id: 'emp_talent_dashboard', name: 'Annual Talent Dashboard', amount_minor: 15000000, interval: 'year', features: ['consent_aware_search', 'pipeline_analytics', 'shortlists'] },
    assessment_contract: { id: 'emp_assessment_contract', name: 'Assessment Contract', amount_minor: 50000000, interval: 'year', features: ['custom_assessments', 'verified_evidence_pipeline', 'outcome_reporting'] },
  },
};

export function formatPrice(amountMinor, interval, currency = 'INR') {
  if (!amountMinor) return { display: 'Free', cadence: '' };
  const major = amountMinor / 100;
  const display = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(major);
  const cadence = interval === 'month' ? '/month' : interval === 'year' ? '/year' : 'one-time';
  return { display, cadence };
}

export function flattenPlans(pricing) {
  const p = pricing || FALLBACK_PRICING;
  const out = [];
  for (const [group, map] of [['student', p.student_tiers || {}], ['institution', p.institution_packages || {}], ['employer', p.employer_plans || {}]]) {
    for (const plan of Object.values(map)) out.push({ group, ...plan, currency: p.currency || 'INR' });
  }
  return out;
}

export function renderPricingTable(pricing, { source = 'static-mirror' } = {}) {
  const plans = flattenPlans(pricing);
  const rows = plans.map(pl => {
    const { display, cadence } = formatPrice(pl.amount_minor, pl.interval, pl.currency);
    return `<tr data-plan="${escapeAttr(pl.id)}"><td><strong>${escapeAttr(pl.name)}</strong><div class="small muted">${escapeAttr(pl.group)}</div></td><td class="num">${escapeAttr(display)} <span class="small muted">${escapeAttr(cadence)}</span></td><td class="small muted">${escapeAttr((pl.features || []).join(', '))}</td></tr>`;
  }).join('');
  const banner = source === 'static-mirror'
    ? '<p class="notice" role="note">Static pricing config mirror — live API was unreachable. Confirm pricing before purchase.</p>'
    : '';
  return `${banner}<div class="table-wrap"><table><thead><tr><th>Plan</th><th>Price</th><th>Includes</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function escapeAttr(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validatePassword(password) {
  const p = String(password || '');
  if (p.length < 8) return 'Password must be at least 8 characters.';
  return null;
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegisterForm({ email, password, fullName }) {
  const errors = {};
  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  const pwErr = validatePassword(password);
  if (pwErr) errors.password = pwErr;
  if (!String(fullName || '').trim()) errors.fullName = 'Full name is required.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEnquiryForm({ name, email, organisation }) {
  const errors = {};
  if (!String(name || '').trim()) errors.name = 'Name is required.';
  if (!validateEmail(email)) errors.email = 'Enter a valid email address.';
  if (!String(organisation || '').trim()) errors.organisation = 'Organisation is required.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEvidenceForm({ title, evidence_type }) {
  const errors = {};
  if (!String(title || '').trim()) errors.title = 'Title is required.';
  if (!String(evidence_type || '').trim()) errors.evidence_type = 'Evidence type is required.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function parseCsvRoster(text) {
  const rows = String(text || '').split(/\r?\n/).map(r => r.trim()).filter(Boolean);
  if (!rows.length) return { rows: [], errors: ['CSV is empty'] };
  const header = rows[0].split(',').map(h => h.trim().toLowerCase());
  const emailIdx = header.indexOf('email');
  const nameIdx = header.indexOf('name');
  if (emailIdx === -1) return { rows: [], errors: ['Header must include an "email" column'] };
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i].split(',').map(c => c.trim());
    const email = String(cols[emailIdx] || '').toLowerCase();
    if (!email || !validateEmail(email)) continue;
    out.push({ email, fullName: nameIdx >= 0 ? cols[nameIdx] || '' : '' });
  }
  return { rows: out, errors: [] };
}
