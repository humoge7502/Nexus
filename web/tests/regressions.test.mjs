// Regression tests for console app.js wiring bugs found in review.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(WEB, p), 'utf8');

test('student app derives gaps/actions from history rows (API omits them)', () => {
  const js = read('student/app.js');
  assert.match(js, /normalizeEval/, 'student app must normalise history rows');
  assert.match(js, /Array\.isArray\(ev\.gaps\)/, 'must fall back to deriving gaps from dimensions');
  assert.match(js, /Number\(v\) < 40/, 'gap threshold must match backend (<40)');
});

test('student app maps UI stages onto the backend application status enum', () => {
  const js = read('student/app.js');
  // Backend POST /api/applications hardcodes status 'submitted'; other stages need a PATCH.
  assert.match(js, /STAGE_TO_STATUS/);
  assert.match(js, /saved:\s*'draft'/);
  assert.match(js, /interview:\s*'interviewing'/);
  assert.match(js, /offer:\s*'offered'/);
  assert.match(js, /api\.patch\('\/api\/applications\/'/);
});

test('student evidence version history reads snapshot_json (API row shape)', () => {
  const js = read('student/app.js');
  assert.match(js, /snapshot_json/, 'versions rows expose snapshot_json, not title');
});

test('employer console dedupes candidate rows per user and registers as company_admin', () => {
  const js = read('employer/app.js');
  assert.match(js, /seen\.has\(c\.user_id\)/, 'candidates API returns one row per evidence item');
  assert.match(js, /registerRole:\s*'company_admin'/);
  assert.ok(!/registerRole:\s*'recruiter'/.test(js), 'recruiter lacks roles/billing perms');
});

test('institution console uses reports.cohortBreakdown and hides student self-registration', () => {
  const js = read('institution/app.js');
  assert.match(js, /cohortBreakdown/, 'reports API field is cohortBreakdown');
  assert.match(js, /hideRegister:\s*true/);
  const html = read('institution/index.html');
  assert.match(html, /id="register-hint"/);
});

test('admin console renders CRM pipeline stage counts', () => {
  const js = read('admin/app.js');
  assert.match(js, /s\.count/, 'pipeline summary rows are {stage, count}');
});

test('console.js guards submit buttons and escapes auth error text', () => {
  const js = read('shared/console.js');
  assert.match(js, /btn\.disabled = true/, 'login/register buttons must be disabled while pending');
  assert.match(js, /\$\{esc\(r\.error\.message\)\}/, 'auth errors must be escaped');
});
