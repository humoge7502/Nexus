# Analytics and KPIs — Exact Definitions and Honesty Rules

**Canonical implementation:** `platform/src/analytics.mjs`, exposed via `GET /api/admin/analytics` (`platform.analytics` permission) and `GET /api/institutions/:orgId/analytics` (tenant-scoped).

## 1. Metric definitions (verbatim from `METRIC_DEFINITIONS`)

| Metric | Exact definition in code |
|---|---|
| **MRR** | `Sum of active monthly-equivalent subscription amounts in minor units (yearly / 12, one-time / 12 amortised), excluding users/orgs flagged is_demo or is_test.` |
| **ARR** | `MRR * 12` |
| **activation_rate** | `activated_users / eligible_users * 100 (excludes demo/test)` |
| **conversion_rate** | `paid_users / activated_users * 100 (excludes demo/test)` |
| **churn_rate** | `cancelled_subs / active_subs * 100 (excludes demo/test)` |
| **institution_adoption** | `institutions_with_active_students / total_verified_institutions * 100 (excludes demo)` |
| **employer_funnel** | `applications by status counts, excluding demo/test users/orgs` |

### Implementation details you must know

| Item | Actual behaviour in `computeMetrics()` |
|---|---|
| Monthly-equivalent (`monthlyAmountForPlan`) | `month` → `amount_minor`; `year` → `round(amount_minor/12)`; `one_time` → `round(amount_minor/12)` (flagged as amortised in code comment) |
| Active subscriptions | `status IN ('active','trialing')` |
| Excluded records | subscriptions where linked user **or** org has `is_demo=1` or `is_test=1` |
| `total_real_users` | `users` where `is_demo=0 AND is_test=0 AND deleted_at IS NULL` |
| `activated_users` | `DISTINCT applications.user_id` for real users, `applications.deleted_at IS NULL` |
| `paid_users` | valid subscriptions with `status='active' AND user_id IS NOT NULL` (org-only subscriptions do **not** count toward conversion_rate) |
| `churn_rate` denominator | `(active.length + cancelled)` — note this is a simple ratio of cancelled to active+cancelled, **not** time-windowed logo churn; label it clearly in any report |
| `institution_adoption` | adopting = institution org with ≥1 real user; denominator = institution orgs with `org_type='institution'`, non-demo, non-test |
| `employer_funnel` | `applications` grouped by `status` where user is real and linked opportunity is not demo |

## 2. Other existing metrics

- **Institution analytics** (`GET /api/institutions/:orgId/analytics`): `realUsers`, `excludedDemoUsers`, `evaluatedStudents`, `avgReadiness`, readiness distribution (`<40` low, `<70` medium, else high), per-dimension averages, `skillGaps` (dimensions averaging `<40`).
- **Institution reports** (`GET /api/institutions/:orgId/reports`): `studentCount`, `evaluatedStudents`, `avgReadiness`, `verifiedEvidenceCount`, `evidenceCount`, `interventionsCount`, `openInterventionsCount`, `cohortBreakdown`.
- **CRM pipeline** (`GET /api/admin/crm/pipeline`): lead counts per stage (`new, contacted, discovery, demo, pilot_proposal, contract, renewal`).
- **CRM feedback**: 1–5 rating + comment per lead (`crm_feedback`).
- **First-party analytics events** (`POST /api/analytics/events`): allowlist `page_view, cta_click, signup_started, signup_completed, login_completed, demo_mode_view, pricing_viewed, enquiry_submitted`; properties containing `email|name|phone|token|password` are stripped.
- **ML model metrics** (`ml/placement_readiness/artifacts/metrics.json`): ROC-AUC 0.8614, PR-AUC 0.8647, log loss 0.4611, Brier 0.1521, accuracy@0.5 0.771, ECE 0.0164 — **measured on a 24,000-row synthetic cohort (`provenance: synthetic_v1`, seed 20261024)**, not real placement data.

## 3. KPI hierarchy (proposed — targets are hypotheses, not measured baselines)

| Level | KPI | Definition | Target (hypothesis) | Current measured value |
|---|---|---|---|---|
| Business | MRR | see above | — | ₹0 (no live billing) |
| Business | Paying institutions | count of `contract`/`renewal` leads with active sub | — | 0 |
| Business | Paying employers | employer orgs with active sub | — | 0 |
| Product | activation_rate | see above | [TBD] | no real users |
| Product | conversion_rate | see above | [TBD] | no real users |
| Product | churn_rate | see above | [TBD] | no real users |
| Product | institution_adoption | see above | [TBD] | no institutions |
| Product | employer_funnel | application status counts | [TBD] | empty |

## 4. Honesty rules (mandatory)

1. **Zero real traction today.** No non-demo users, subscriptions, institutions, or employers exist in production. Never headline numbers without saying "0".
2. Any KPI quoted externally must come from `GET /api/admin/analytics` on real data or from a named test command with its output.
3. Demo and test rows are excluded by definition; never merge them into business metrics.
4. `ARR = MRR × 12` is an annualisation of current MRR, not contracted bookings; label it as such.
5. ML metrics carry the mandatory disclosure: **synthetic data only, not validated on real outcomes** (the API `forecast` module already returns `model_validated: false` and `FORECAST_DISCLOSURE`).
6. One-time revenue is amortised over 12 months in MRR — footnoted wherever MRR is shown with employer listing revenue.
7. Churn is currently an active-vs-cancelled ratio, not cohort retention; do not present it as a retention curve.
8. `employer_funnel` is application-status counts (candidate side), not an employer hiring funnel; describe what is actually queried.

## 5. Reporting cadence

| Cadence | Owner | Content |
|---|---|---|
| Weekly | Founder | CRM pipeline counts, pilot weekly metrics, blockers |
| Monthly | Founder | MRR/ARR snapshot, activation/conversion/churn on real data, pipeline movement |
| Quarterly | Founder | Model/dataset status, refreshed metrics, honest audit |
