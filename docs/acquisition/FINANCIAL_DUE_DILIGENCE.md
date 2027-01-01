# Financial Due Diligence

**Status:** Draft readiness packet. **No revenue, customers, contracts, or audited financials exist.** This document lists what a buyer would inspect, what exists today, and what must be prepared. It is not an accounting statement.

## 1. Financial snapshot (as of 2027-01-01)

| Item | Value | Evidence / status |
|---|---|---|
| Revenue | ₹0 | No live billing; provider keys unconfigured (L7) |
| MRR / ARR | ₹0 / ₹0 | `GET /api/admin/analytics` — no real records |
| Cash & bank | Not tracked in repo | Legal/CA required |
| Liabilities | None recorded in repo | Founder personal spending not documented here |
| Funding raised | None | Founder-funded bootstrap; 100% founder ownership objective |
| Grants secured | None | No claims |

## 2. What a buyer expects to see (checklist)

| # | Document | Status | Notes |
|---|---|---|---|
| F1 | Legal entity incorporation documents | ❌ Missing | Confirm entity/sole proprietor and constitution |
| F2 | Cap table / share register | ❌ Missing | Founder objective: 100% founder ownership; document legally |
| F3 | Bank statements (business) | ❌ Missing | Separate business account recommended now |
| F4 | Profit & loss statement | ❌ Missing | Prepare monthly with bookkeeping |
| F5 | Balance sheet | ❌ Missing | — |
| F6 | Cash flow / burn report | ⚠️ Template | See `docs/commercial/FINANCIAL_MODEL_AND_FUNDING.md` |
| F7 | Tax registrations & filings (GST/income if applicable) | ❌ Missing | Consult CA; GST on contractor/freelance income depends on thresholds |
| F8 | Revenue contracts / signed pilot agreements | ❌ Missing | Templates in `docs/commercial/PILOT_PROPOSAL_TEMPLATE.md` |
| F9 | Invoices issued/test-generated | ⚠️ Only synthetic via `platform/src/billing.mjs` | No real invoices |
| F10 | Merchant/payment provider statements | ❌ None | No Razorpay/Stripe keys configured |
| F11 | Payroll / contractor agreements | ❌ Missing | — |
| F12 | Related-party/personal expense split | ❌ Missing | Document founder time & expenses |
| F13 | Debt or guarantees | ❌ Missing | State none if true; verify |
| F14 | Cap table projections / option pool | ❌ None | None issued (100% founder) |
| F15 | Financial model (editable) | ✅ Draft template | `docs/commercial/FINANCIAL_MODEL_AND_FUNDING.md` |
| F16 | Revenue recognition policy | ❌ Missing | Subscription amortisation rules; one-time listings as revenue on delivery |
| F17 | Unit economics by segment | ⚠️ Template | Requires actuals once paying pilots start |
| F18 | Bank account of acquisition proceeds | n/a | Not solicited |

## 3. Data integrity facts a buyer can verify today

1. `platform/src/billing.mjs` implements subscription state and invoices; `generateInvoice()` can create invoice records with line items (synthetic only).
2. `platform/src/analytics.mjs` computes MRR = sum of monthly-equivalent active/trialing amounts excluding demo/test; ARR = MRR × 12.
3. `platform/src/billing.mjs` payments store `amount_minor ≥ 0` and optional `card_last4` only — no raw card data.
4. `platform/db/schema.sql` defines `contracts` (statuses draft/sent/signed/active/cancelled) — no contracts currently stored (fresh DB).
5. **No claim of financial health can be made from this repository**; metrics are empty by construction.

## 4. Key financial risks

| Risk | Severity | Mitigation |
|---|---|---|
| Zero revenue and no financial history | High | Start paid pilots; maintain books from the first rupee |
| Founder personal finances mixed with business | Medium | Open separate account now; document expenses |
| Tax/GST invoicing not implemented (`L19`) | Medium | Manual invoicing via CA; document compliance |
| Grant obligations (reporting/audit) if any non-dilutive funding taken | Medium | Keep grant records separate; read terms |
| MIT licence caps code-asset value | **Critical** | See `IP_OWNERSHIP_AUDIT.md`; build value in brand/data/contracts |
| Key-person single founder | Medium | Document processes; agreements with contractors in writing |
| Undisclosed liabilities | Low (assumed none) | Written founder declaration |

## 5. Pre-diligence cleanup order

1. Separate business bank account and bookkeeping entries.
2. Create entity/cap table documentation with CA/counsel.
3. Record every expense as business or founder loan (agreement in writing if loan).
4. Issue first real invoice manually (via `manual_invoice` path or external format) only after tax advice.
5. Maintain a monthly KPI snapshot generated from `GET /api/admin/analytics` with date stamps (no demo data).
6. Add grant tracking sheet if non-dilutive funding is pursued later.

## 6. Explicit non-claims

- No valuation, no multiple, no projected revenue is presented as fact.
- All scenario numbers in `FINANCIAL_MODEL_AND_FUNDING.md` are illustrative arithmetic.
- No buyer has indicated financial interest or made an offer.
