# Financial Model and Funding

**Status:** Editable template. All input cells are **assumptions/hypotheses**, not statements of fact or commitments. Today: no live billing, no revenue, no customers. **Founder objective:** 100% founder ownership, bootstrapping, non-dilutive funding only, future full-company acquisition readiness. This document does not offer securities, solicit investment, or promise returns.

## 1. Assumption tables (edit these; all values are hypothetical)

### 1.1 Price assumptions (INR, from `platform/config/pricing.json`)

| Segment | Plan | List price | Notes |
|---|---|---|---|
| Student | Student Plus | ₹149/mo | hypothesis |
| Student | Student Annual | ₹999/yr | hypothesis |
| Student | Career Pro | ₹1,999/yr | hypothesis |
| Institution | Pilot (250 seats) | ₹75,000/yr | hypothesis; negotiation range noted in pricing doc |
| Institution | Campus (2,000 seats) | ₹2,50,000/yr | hypothesis |
| Institution | Enterprise Campus (10,000 seats) | ₹7,50,000/yr | hypothesis |
| Employer | Paid Role Listing | ₹4,999 one-time | hypothesis |
| Employer | Featured Role | ₹9,999 one-time | hypothesis |
| Employer | Annual Talent Dashboard | ₹1,50,000/yr | hypothesis |
| Employer | Assessment Contract | ₹5,00,000/yr | hypothesis |

### 1.2 Unit economics inputs (fill per segment)

| Input | Student (annual) | Institution (Campus) | Employer (Dashboard) |
|---|---|---|---|
| Price per year (₹) | [1,000] | [250,000] | [150,000] |
| Direct cost to serve ₹/customer/yr | [fill] | [fill] | [fill] |
| Gross margin % | [ ] | [ ] | [ ] |
| Acquisition cost (CAC) ₹ | [fill] | [fill] | [fill] |
| Sales cycle (days) | [fill] | [fill] | [fill] |
| Expected churn/annum % (assumption only) | [fill] | [fill] | [fill] |
| Payback period (months) | [CAC / (monthly revenue)] | [fill] | [fill] |

Worksheet formulas:
- Monthly gross profit per customer = `(annual price × gross margin %) / 12`.
- CAC payback months = `CAC / monthly gross profit`. Fill from actuals; blank = unknown.

### 1.3 Cost model (monthly, editable)

| Cost line | Current (₹) | Planned (₹) | Nature |
|---|---|---|---|
| Domain / hosting (web/platform static) | [0–500] | [fill] | variable |
| Cloud infra (Firebase / Cloudflare) | [fill] | [fill] | free-tier dependent |
| AI provider usage | [fill] | [fill] | variable, bounded by quotas |
| App store fees | [fill] | [fill] | per-transaction |
| Tools/misc (email, analytics) | [fill] | [fill] | fixed |
| Contractor support | [0] | [fill] | optional |
| **Total monthly burn** | [fill] | [fill] | |

### 1.4 MRR / ARR scenarios (all hypothetical combinations)

Formula: `MRR = Σ(active subs monthly-equivalent)` with yearly / 12 and one-time / 12 amortised (`analytics.mjs`).

| Scenario | Paying institutions | Paying employers (dashboard) | Paying students (annual) | Illustrative MRR (₹) | Illustrative ARR (₹) |
|---|---|---|---|---|---|
| Conservative | 0 | 0 | 0 | 0 (today) | 0 |
| Base | [e.g., 2 Campus] | [e.g., 2 dashboards] | [e.g., 200 annual] | compute | compute |
| Stretch | [fill] | [fill] | [fill] | compute | compute |

**Worked example only (not a forecast):** 2 × Campus (₹2.5L/yr) + 2 × Employer Dashboard (₹1.5L/yr) + 200 × Student Annual (₹999/yr) = ₹5,00,000 + ₹3,00,000 + ₹1,99,800 = ₹9,99,800/yr → MRR ≈ ₹83,317. Replace with real config values and mark clearly as a scenario.

### 1.5 Runway template

| Month | Opening cash (₹) | Inflows (₹) | Outflows (₹) | Closing cash (₹) | Notes |
|---|---|---|---|---|---|
| 1 | | | | | |

Formulas: Closing = Opening + Inflows − Outflows. Runway months = Cash / average monthly burn. Keep personal and business finances separate from day one.

## 2. Non-dilutive funding categories (eligibility NOT claimed, approval NOT claimed)

No grant, scheme, program, credit, or award is applied for, approved, or guaranteed. The founder must verify eligibility and terms directly.

| Category | Examples (verify independently) | Typical use | Caution |
|---|---|---|---|
| Startup grants | Government / state startup scheme grants | Product build, pilot support | Eligibility, reporting, procurement rules |
| Innovation / competition prizes | Hackathons, university competitions, challenge grants | Non-dilutive cash/credits | No equity, but often IP/ publicity terms |
| Cloud / software credits | Startup credit programs (hosting, AI, databases) | Infra cost reduction | Expiry, tier downgrade, lock-in |
| Revenue-based / advances (non-equity) | Invoice financing, revenue advances | Working capital | Cost of capital, personal guarantee risk |
| Pre-sales / pilot fees | Paid pilots from institutions/employers | Validates demand + cash | Must invoice only for delivered scope |
| Consulting / services | Adjacent career/automation contracts | Bootstrap cash | Time trade-off vs product |
| Incubator non-equity tracks | Zero-equity accelerators / university programs | Mentorship, network | Verify exact equity/SAFE terms |

**Recommended order for 100% ownership:** pilot fees → credits → prizes/grants → services. **Avoid:** SAFE/convertible notes/equity rounds unless the founder deliberately chooses to revisit the ownership objective.

## 3. Funding policy

| Rule | Statement |
|---|---|
| Ownership target | 100% founder ownership. No equity issued, no options pool, no convertible instruments today. |
| Dilution decision | Any equity instrument requires deliberate written reconsideration and legal advice. |
| Grants | Non-dilutive but conditional; track obligations (reporting, audit, IP). |
| Spending discipline | Keep fixed costs near zero until paid pilots; use zero-dependency `platform/` to avoid infra cost. |
| Personal money | Founder-funded; track as loan/contribution in books with legal advice. |

## 4. What is explicitly not claimed

- No revenue, MRR, ARR, customers, pipeline value, valuation, term sheet, or funding secured.
- No grant eligibility, approval, or disbursement.
- No financial projections presented as forecasts; scenarios are arithmetic illustrations only.
- No tax, GST, or accounting advice; consult a professional before invoicing.
