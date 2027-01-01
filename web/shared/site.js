// Shared public-site behaviour: theme, mobile nav, active link, consent banner, analytics.
import { resolveApiBase, renderDemoBanner, isDemoMode } from './api.js';
import { createAnalytics, getConsent, setConsent } from './analytics.js';

export function initTheme() {
  const saved = localStorage.getItem('sagitta_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', saved || (prefersDark ? 'dark' : 'light'));
  const btn = document.querySelector('[data-theme-toggle]');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('sagitta_theme', next);
    });
  }
}

export function initNav() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.getElementById('primary-nav');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }
  const page = (location.pathname.split('/').pop() || 'index.html');
  for (const a of document.querySelectorAll('.nav-links a')) {
    if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
  }
}

export function initConsentBanner() {
  if (getConsent()) return;
  if (localStorage.getItem('sagitta_analytics_consent')) return;
  const bar = document.createElement('div');
  bar.className = 'notice';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Analytics consent');
  bar.style.cssText = 'position:fixed;bottom:16px;left:16px;right:16px;z-index:50;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;';
  bar.innerHTML = '<span>Allow first-party, cookie-free product analytics (no personal data)?</span><span class="row"><button class="btn btn-primary btn-sm" data-consent="granted">Allow</button><button class="btn btn-secondary btn-sm" data-consent="denied">Decline</button></span>';
  bar.querySelector('[data-consent="granted"]').addEventListener('click', () => { setConsent(true); bar.remove(); });
  bar.querySelector('[data-consent="denied"]').addEventListener('click', () => { setConsent(false); bar.remove(); });
  document.body.appendChild(bar);
}

export function initPage() {
  initTheme();
  initNav();
  renderDemoBanner();
  initConsentBanner();
  const analytics = createAnalytics({ base: resolveApiBase(location.search) });
  analytics.track(isDemoMode(location.search) ? 'demo_mode_view' : 'page_view', { path: location.pathname });
  return analytics;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initPage());
  else initPage();
}
