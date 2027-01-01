# Pricing and Packaging (Hypotheses)

**Status:** Draft — pricing hypotheses in `platform/config/pricing.json` are **all configurable** and not yet validated by paying customers. No revenue, customers, or commitments are claimed.

**Product:** Sagitta (repo/code historical `Nexus`) — Career Intelligence Infrastructure for Students (B2C), Institutions (B2B), Employers (B2B).

**Canonical source of truth:** [`platform/config/pricing.json`](../../platform/config/pricing.json). All amounts are stored in **minor units** (paise for INR, cents for USD); `supported_currencies: ["INR", "USD"]`; `fx_reference` is INR base with USD 0.012. A `usd_ready` section exists with sample USD amounts.

**Product rule:** Students never pay to see or apply to opportunities. Paid student tiers unlock coaching/analytics features only, never the core opportunity list or reminders.

## 1. Student tiers (B2C)

| Plan | Plan ID | Price (INR) | Interval | Included features (config) |
|---|---|---|---|---|
| Free | `student_free` | ₹0 | month | `readiness_basic`, `evidence_5`, `opportunities_list` |
| Student Plus | `student_plus_monthly` | ₹149 | month | `readiness_full`, `evidence_unlimited`, `ai_coach`, `scenario_simulator` |
| Student Annual | `student_annual` | ₹999 | year | `readiness_full`, `evidence_unlimited`, `ai_coach`, `scenario_simulator`, `priority_support` |
| Career Pro | `career_pro_annual` | ₹1,999 | year | `readiness_full`, `evidence_unlimited`, `ai_coach`, `scenario_simulator`, `interview_prep_pro`, `employer_visibility_optin` |

- `usd_ready.student_annual_usd_minor` = 1999 (USD 19.99 sample).
- These are **hypotheses**. Prior research docs (`docs/INVESTOR-BRIEF.md`) note a simulation-derived Season Pass concept; it is **not** in `pricing.json` and must not be sold until configured.

## 2. Institution packages (B2B)

| Package | Plan ID | Price (INR/yr) | Seats | Internal price-range hypothesis | Features (config) |
|---|---|---|---|---|---|
| Pilot | `inst_pilot` | ₹75,000 | 250 | ₹25k–₹50k hypothesis referenced for pilot entry; config is ₹75,000 | `cohorts`, `readiness_analytics`, `interventions` |
| Campus | `inst_campus` | ₹2,50,000 | 2,000 | ₹1L–₹3L | `cohorts`, `readiness_analytics`, `interventions`, `placement_reports`, `sso_ready` |
| Enterprise Campus | `inst_enterprise` | ₹7,50,000 | 10,000 | ₹5L–₹15L | + `custom_scoring_models`, `dedicated_support` |

**Honesty note on pilot price:** an internal planning hypothesis put the pilot entry point at ₹25k–₹50k while config sets ₹75,000. Treat config as the current list price and the range as negotiation guidance; do not quote both as if confirmed. Seats are a config field only — no seat enforcement exists in `platform/`. Feature flags such as `sso_ready` and `placement_reports` are entitlements only — SSO/SAML and PDF reports are **not implemented** (see `docs/KNOWN_LIMITATIONS.md` L19). Do not sell those as delivered until built.

## 3. Employer plans (B2B)

| Plan | Plan ID | Price (INR) | Interval | Features (config) |
|---|---|---|---|---|
| Paid Role Listing | `emp_role_listing` | ₹4,999 | one_time | `verified_role_listing`, `30_day_visibility` |
| Featured Role | `emp_featured_role` | ₹9,999 | one_time | `verified_role_listing`, `featured_placement`, `60_day_visibility` |
| Annual Talent Dashboard | `emp_talent_dashboard` | ₹1,50,000 | year | `consent_aware_search`, `pipeline_analytics`, `shortlists` |
| Assessment Contract | `emp_assessment_contract` | ₹5,00,000 | year | `custom_assessments`, `verified_evidence_pipeline`, `outcome_reporting` |

- `usd_ready.employer_role_listing_usd_minor` = 9900 (USD 99.00 sample).
- Only `consent_aware_search` + `shortlists` are backed by current endpoints (`/api/employers/candidates`, `/api/employers/shortlist`). `pipeline_analytics`, `custom_assessments`, and `outcome_reporting` are roadmap entitlements; do not claim delivery.

## 4. Packaging posture

- **Free-first for students** preserves trust and top-of-funnel; paid tiers are convenience/analytics, not gated opportunity access.
- **Institutions** buy cohort analytics and interventions; seat-based tiers align price to enrolled size. Pilot is the land motion; Campus/Enterprise are expansion.
- **Employers** buy verified listings first (low commitment), then dashboards/assessments. Candidate visibility is strictly opt-in (`public_employer_optin` + explicit consent).
- **Billing reality today:** no live Razorpay/Stripe keys are configured; checkout URLs are placeholders (`docs/KNOWN_LIMITATIONS.md` L7). Pricing pages currently use a static fallback mirror of `pricing.json` (partial catalog, L10). Revenue cannot be collected until provider keys are set.

## 5. Pricing governance

| Change type | How to change | Verification |
|---|---|---|
| Any price/feature | Edit `platform/config/pricing.json`, update `web/shared/render.js` fallback mirror, re-run `platform` + `web` tests | `cd platform && npm test`; `node --test web/tests/` |
| New plan | Add to correct section with unique `id`, `amount_minor`, `interval`, `features` | `platform` billing tests |
| Discount / pilot concession | Negotiated, recorded in CRM lead note + contract record; keep config list price as default | Manual review |

## 6. What is not claimed

- No paying users, no conversion data, no win-rate, no validated willingness-to-pay.
- No GST/tax line handling on invoices yet (L19); enterprise contracts require finance review before invoicing.
- No claim that any price is market-optimal.
