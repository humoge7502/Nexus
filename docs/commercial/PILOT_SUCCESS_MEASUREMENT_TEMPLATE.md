# Pilot Success Measurement Template

> Fill in **before** the pilot starts. Baseline values must be recorded and signed off by both parties. Do not revise targets after seeing results; annotate deviations instead.

**Pilot:** [Organisation] — [Institution / Employer] — [YYYY-MM-DD] to [YYYY-MM-DD]
**Plan:** [e.g., `inst_pilot` — 250 seats]
**Pilot owner:** [name, email]
**Customer sponsor:** [name, role]

## 1. Baseline (Week 0)

| Metric | Definition / source | Baseline value | Data owner | Date |
|---|---|---|---|---|
| Eligible students / recruits | Real users with `org_id` (is_demo=0, is_test=0) | | | |
| Activated users | Users with ≥1 application (per `analytics.mjs`) | | | |
| Readiness evaluated | Users with ≥1 readiness evaluation | | | |
| Baseline placement/adoption rate (customer-provided) | Customer's own records | | | |
| Opportunity deadline misses (last term, if known) | Customer records | | | |

## 2. Success metrics (agreed targets)

| # | Metric | Exact definition | Target | Source | Review cadence |
|---|---|---|---|---|---|
| 1 | Activation rate | `activated_users / eligible_users * 100` excluding demo/test (`/api/admin/analytics`) | [e.g., ≥ 60%] | Platform analytics | Weekly |
| 2 | Verified evidence count | Evidence rows with `verification_state != 'self_reported'` in org | [target] | `/api/institutions/:orgId/reports` | Weekly |
| 3 | Institution adoption | `institutions_with_active_students / total_verified_institutions * 100` | [target] | `/api/admin/analytics` | Monthly |
| 4 | Interventions completed | Interventions with status `completed` | [target] | `/api/institutions/:orgId/interventions` | Weekly |
| 5 | Satisfaction rating | CRM feedback ratings 1–5 (`/api/admin/crm/leads/:id/feedback`) | ≥ [target] / 5 | Platform CRM | End of pilot |

**Rules**
- Demo and test records are excluded from every metric by definition (`is_demo`, `is_test`).
- Any metric that has no data source must be removed rather than reported verbally.
- "Qualitative outcome" statements are allowed only if attributed to a named role, not to invented quotes.

## 3. Weekly checkpoint log

| Week | Activation % | Evaluated | Interventions open/closed | Blockers | Owner action |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |

## 4. Mid-pilot review (Week [n])

- Is the agreed target trending met / at risk / unmet? Evidence:
- Root causes:
- Corrective actions agreed:
- Decision: continue / adjust scope / stop early.

## 5. Final readout

**Headline (honest, no hedging):**
- Met / partially met / unmet vs target for each metric above.

| Metric | Target | Result | Verdict | Notes |
|---|---|---|---|---|
| | | | | |

**What the data cannot tell us:**
- [e.g., causal effect on real placements; small cohort; short duration; adoption not evenly distributed]
- ML / readiness scores are synthetic-trained and not a validated placement predictor.

**Customer decision:**
- [ ] Convert to paid plan: [plan] starting [date]
- [ ] Extend pilot: conditions [ ]
- [ ] Do not proceed: reason [ ]

Signatures: ____________________ (Sagitta) ____________________ (Customer) Date: __________
