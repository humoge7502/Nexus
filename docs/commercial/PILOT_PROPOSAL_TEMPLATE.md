# Pilot Proposal Template

> **Template usage:** replace bracketed fields; keep or remove sections; never pre-fill results or customer references. This is a proposal, not a signed contract and not a commitment of outcome.

**To:** [Institution / Employer — name, department]
**From:** [Founder name], Sagitta
**Date:** [YYYY-MM-DD]
**Proposal validity:** [e.g., 30 days]
**Status:** Draft — pricing from `platform/config/pricing.json` unless a negotiated concession is recorded separately.

---

## 1. Summary

Sagitta is a career intelligence platform for students, institutions, and employers. This proposal covers a [duration] pilot with [organisation] to test whether Sagitta improves [specific outcome, e.g., "deadline compliance and readiness visibility across the 2027 batch"].

**Current maturity (honest position):** platform, web consoles, and Android app are built and tested in-repo; no production customers exist yet; no live payment provider keys are configured; ML scoring is validated on synthetic data only and must not be treated as a real placement predictor.

## 2. Objectives (max 3)

| # | Objective | How measured | Target |
|---|---|---|---|
| 1 | [Objective] | [Metric + source] | [Target] |
| 2 | [Objective] | [Metric + source] | [Target] |
| 3 | [Objective] | [Metric + source] | [Target] |

Targets must be agreed with the customer and recorded in the pilot success measurement template (`PILOT_SUCCESS_MEASUREMENT_TEMPLATE.md`). Do not set targets that Sagitta cannot instrument or verify.

## 3. Scope

### Included
- [e.g., cohort setup, student roster import by email, readiness evaluations, intervention tracking, aggregate cohort reports for up to N students]
- [e.g., for employers: verified role listings, consent-aware candidate discovery, shortlist workflow]
- Configuration: `inst_pilot` / `inst_campus` / `inst_enterprise` or `emp_role_listing` / `emp_featured_role` / `emp_talent_dashboard` features as listed in `platform/config/pricing.json`

### Explicitly excluded
- SSO/SAML (not built)
- Automated PDF report exports (not built)
- Tax/GST invoicing (not built; manual invoice only)
- Placement-prediction accuracy claims (ML is synthetic-trained)
- Live automated card/UPI checkout (provider keys not configured; manual invoicing during pilot)

## 4. Commercial terms (hypothesis)

| Item | Value | Notes |
|---|---|---|
| Plan | [e.g., Pilot `inst_pilot`, 250 seats] | From `pricing.json` |
| List price | [₹ amount] | Configurable |
| Proposed pilot fee | [₹ amount / waived / token] | If discounted, record reason in CRM |
| Payment route | `manual_invoice` | No live card/UPI provider configured |
| Currency | INR | USD schema ready but not live |

Institution pilot list price in config is ₹75,000/yr for 250 seats; negotiation range guidance is documented in `PRICING_AND_PACKAGING.md`. Employer listing plans start at ₹4,999 one-time.

## 5. Timeline

| Phase | Duration | Activities | Exit criterion |
|---|---|---|---|
| Kickoff & setup | Week 1 | Scope sign-off, data-handling agreement, roster/consent process, admin accounts | Admins active; consent language approved |
| Onboarding | Week 2 | Roster import, student onboarding, baseline metrics captured | Baseline recorded |
| Active use | Weeks 3–[10] | Weekly checkpoint, intervention follow-through | Interim review at midpoint |
| Measurement & review | Final 2 weeks | Compare against baseline; prepare honest readout with limitations | Go/no-go decision documented |

## 6. Roles and responsibilities

| Party | Responsibility |
|---|---|
| Sagitta (founder) | Setup, support during pilot, aggregate reporting, data handling per agreed terms |
| Customer sponsor | Named point of contact, decision authority, access to internal baseline data |
| Customer admins | Manage rosters/cohorts, communicate with students, approve any consent notices |
| Students | Optional use; consent recorded; can export or delete their data at any time |

## 7. Data and privacy terms (summary)

- Candidate visibility to employers requires `public_employer_optin` visibility on the profile **and** on the evidence row **and** an explicit `employer_candidate_search` consent (all three are enforced: `evidence.hasEmployerSearchConsent` + the candidate query filter).
- Tenants are isolated in API access checks; cross-tenant reads are rejected.
- Students can export their data (`GET /api/data/export`) and request deletion (`DELETE /api/account`).
- No raw payment card data is stored.
- This does not claim compliance certification (DPDP/GDPR/ISO). Legal review is the customer's and founder's responsibility before signing.

## 8. Risks and open items

| Risk | Mitigation |
|---|---|
| Limited production maturity | Start small (one cohort), time-boxed pilot |
| SSO/reporting not built | Agree manual workaround for pilot; exclude from automated scope |
| Data quality | Baseline captured with customer; known gaps listed in readout |
| Adoption depends on student outreach | Joint launch message; weekly participation check |

## 9. Decision requested

Approve this pilot scope and nominate a CS/placement owner by [date]. Next step: sign pilot scope document and schedule kickoff call.

**Signature (Sagitta):** ____________________  **Date:** __________
**Signature (Customer):** ____________________  **Date:** __________
