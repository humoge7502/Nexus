# Acquisition Presentation — Sagitta

> **Strict truth statement:** This deck is a narrative skeleton. There are **no customers, no revenue, no valuation, no buyer interest, and no signed agreements**. Every number is either from listed tests/artifacts or marked as a hypothesis. Do not present anything else as fact. Mark `TBD` honestly.

**Deck owner:** Founder
**Date:** 2027-01-01
**Confidential — internal draft**

---

### Slide 1 — Title
**Sagitta** — Career Intelligence Infrastructure for Students, Institutions, and Employers.
One line: *The verified path from student readiness to verified outcomes.*
(Repo/code historical name: `Nexus`.)

### Slide 2 — The problem (frame, not claim)
- Students find opportunities across fragmented, unverified channels and miss deadlines.
- Institutions lack a clean, consent-aware view of student readiness before placement season.
- Employers struggle to verify early-career skills and outcomes.
- Market size hypotheses must be cited from verified public data only. *(Repo doc cites AISHE 2021-22 enrolment of 4.33 crore higher-education students — verify source before use.)*

### Slide 3 — The product
Three-sided platform:
| Side | Product |
|---|---|
| Students (B2C) | Android app + web: verified opportunity feed, deadline-first workflow, applications tracker, explainable readiness, scenario simulator, AI coach, portfolio/evidence, certifications |
| Institutions (B2B) | Cohort management, readiness analytics, evidence verification, intervention tracking, aggregate reporting, consent/export/deletion controls |
| Employers (B2B) | Verified role listings, consent-aware candidate discovery, shortlist pipeline, hiring outcome records |

### Slide 4 — What exists today (facts only)
| Asset | Fact |
|---|---|
| Android app | Kotlin 2.1.21, Compose, 24 feature modules; 436 JVM tests documented (not re-run this pass) |
| Platform backend | Node 22+, zero deps, SQLite; **19/19 tests pass** (run 2027-01-01) |
| Web apps | Static, zero deps, public site + 3 consoles + admin; **24/24 tests pass** (run 2027-01-01) |
| Evidence workflow | Versioned, verification confidence tiers 0.2/0.6/0.9/0.95, revoke, audit trail |
| Privacy | Private-by-default visibility, explicit consent records, opt-in employer discovery, export/delete |
| Billing | Abstraction with HMAC fail-closed webhooks, idempotency, invoices — **no live keys** |
| ML | Deterministic 14-feature logistic model; synthetic 24k-row dataset; ROC-AUC 0.8614 **synthetic only** |

### Slide 5 — Pricing hypotheses (configurable, unvalidated)
| Segment | Entry | Mid | Top |
|---|---|---|---|
| Students | Free | ₹149/mo / ₹999/yr | ₹1,999/yr |
| Institutions | Pilot ₹75k/yr (250 seats) | Campus ₹2.5L/yr (2,000) | Enterprise ₹7.5L/yr (10,000) |
| Employers | Role listing ₹4,999 | Featured ₹9,999 / Dashboard ₹1.5L/yr | Assessment ₹5L/yr |
Source: `platform/config/pricing.json`. All unvalidated hypotheses.

### Slide 6 — Traction (the honest part)
- Paying customers: **0**
- Revenue / MRR / ARR: **₹0 / ₹0 / ₹0**
- Pilots signed: **0**
- Real student outcome data: **none** (synthetic only)
- Deployed production instances: **none documented**
- Live payment provider keys: **none configured**

### Slide 7 — Path to value (what an investor/buyer would fund or fund the acquisition of)
1. Paid pilots (institutions/employers) → first revenue.
2. Consented real outcome data → validated model (targets: ROC-AUC ≥ 0.70, ECE ≤ 0.05, ≥1,500 labelled students).
3. Renewal proof → repeatable sales motion.
4. Clean IP & brand foundation → defensible asset.

### Slide 8 — Why the code alone is not the moat
- Repo is **MIT licensed** (`Copyright (c) 2026 humoge7502 contributors`). MIT rights already granted cannot be revoked; code is non-exclusive.
- Real value is in **brand, consented data, contracts, validated outcomes, distribution**.
- Contributor history requires verification (multiple author identities; one human contributor outside founder aliases).
- Legal review required before any proprietary claim.

### Slide 9 — Readiness gates to acquisition conversation
| Gate | Status |
|---|---|
| Revenue & retention proof (≥12 months paying, NRR>1×) | ❌ Not started |
| Real-outcome ML validation | ❌ Not started |
| Clean IP posture (contributors, trademark, licence path) | ⚠️ Blocked by MIT; needs counsel |
| Production security/privacy (backups, CORS, rate limit, DPIA) | ⚠️ Partial |
| Clean financials | ❌ Not started |
| Repeatable sales & two renewals | ❌ Not started |
| Data room complete | ⚠️ Drafted (see `ACQUISITION_DATA_ROOM_INDEX.md`) |

### Slide 10 — Risks (stated plainly)
- Zero commercial validation; single founder; MIT licence; synthetic ML; uncommitted `platform/`/`web/`; no backups; no SSO; no live billing; 39 open Dependabot PRs; no certifications; no pen test.

### Slide 11 — Ask / next step
This document is not an offer or solicitation. No valuation is stated. The next step for any interested party is a private diligence conversation under NDA, contingent on the readiness gates above.

---

### Appendices (available on request under NDA)
- A. Architecture & tests: `docs/acquisition/TECHNICAL_DUE_DILIGENCE.md`
- B. IP audit: `docs/acquisition/IP_OWNERSHIP_AUDIT.md`
- C. Financials: `docs/acquisition/FINANCIAL_DUE_DILIGENCE.md`
- D. Security: `docs/acquisition/SECURITY_DUE_DILIGENCE.md`
- E. Privacy: `docs/acquisition/PRIVACY_DUE_DILIGENCE.md`
- F. Integration: `docs/acquisition/INTEGRATION_PLAYBOOK.md`
- G. Strategy/buyers: `ACQUISITION_STRATEGY.md`, `BUYER_MAP.md`, `STRATEGIC_VALUE_ANALYSIS.md`

### Presentation rules
1. Never invent figures on a call that are not in these documents.
2. If asked "any interest?", answer: "No buyer has expressed interest; this is a preparedness document."
3. If asked "what's it worth?", answer: "No valuation; value depends on revenue, real data, and IP cleanup still to be done."
4. When quoting tests, quote only what was run and its result; mark Android claims as documented only.
