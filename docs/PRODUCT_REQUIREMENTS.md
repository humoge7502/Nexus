# Sagitta — Product Requirements Document

**Version:** 0.1 (consolidated) · **Date:** 2027-01-01
**Authoritative companion docs:** `MASTER_ARCHITECTURE.md`, `IMPLEMENTATION_GAP_ANALYSIS.md`, `KNOWN_LIMITATIONS.md`.
**Notation:** `[V]` verified by test today · `[P]` partially implemented · `[U]` unverified here · `[M]` missing.

## 1. Problem and wedge

Indian students do not lack opportunities; they lack trustworthy, timely, deadline-first access to them plus an honest signal of their own readiness. Institutions cannot see cohort readiness; employers cannot reach verified students outside tier-1 campuses without spam.

**Wedge:** one verified, deadline-first opportunity feed + a consent-gated, evidence-backed readiness record that the student owns and can share.

## 2. Audiences

### 2.1 Student (B2C)
| ID | Requirement | Priority | Current |
|---|---|---|---|
| S1 | Sign up, log in, manage session, log out | P0 | `[V]` platform auth (`scrypt`, hashed session tokens) |
| S2 | Own profile with explicit visibility (`private` / `institution` / `public_employer_optin`) | P0 | `[V]` |
| S3 | Add, edit, delete evidence; every edit creates an immutable version | P0 | `[V]` |
| S4 | Evidence verification by faculty/institution raises confidence and readiness | P0 | `[V]` |
| S5 | Explainable readiness score: per-dimension, why-changed, missing information, recommended actions | P0 | `[V]` |
| S6 | Deterministic what-if simulator, explicitly **not** a placement probability | P0 | `[V]` disclosure string present |
| S7 | Browse verified opportunities, save, report | P1 | `[V]` list/save/report routes |
| S8 | Application tracker with statuses | P1 | `[V]` platform |
| S9 | AI coach with citations, refusal policy, quota | P1 | `[V]` offline coach + policy tests; live model not exercised |
| S10 | Export my data; delete my account with 30-day retention window | P0 | `[V]` |
| S11 | Android app parity with the above | P0 | `[U]` Android not built here; uses Firestore, not `platform/` |

### 2.2 Institution (B2B)
| ID | Requirement | Priority | Current |
|---|---|---|---|
| I1 | Institution organisation record, verification state | P0 | `[V]` |
| I2 | Tenant isolation — no cross-institution read | P0 | `[V]` `assertSameTenant` + tests |
| I3 | Cohorts and roster import | P1 | `[V]` route; scale not tested |
| I4 | Cohort analytics: real vs excluded demo users, readiness distribution, dimension averages, skill gaps | P0 | `[V]` |
| I5 | Interventions with milestones | P1 | `[V]` |
| I6 | Placement reports export | P1 | `[P]` route exists; PDF not produced |
| I7 | SSO/SAML | P2 | `[M]` string only |

### 2.3 Employer (B2B)
| ID | Requirement | Priority | Current |
|---|---|---|---|
| E1 | Employer registration and verification | P0 | `[P]` register/verify routes; no manual review UI |
| E2 | Candidate search **only** for students opted into `public_employer_optin` with consent | P0 | `[V]` consent filter tested |
| E3 | Shortlist with stages, tenant-scoped | P0 | `[V]` |
| E4 | Record hiring outcomes | P1 | `[V]` |
| E5 | Verified role listings and featured placements tied to paid plans | P1 | `[P]` plan catalog only |
| E6 | No fake urgency, no unconsented contact | P0 | `[P]` policy; no enforcement tests on messaging (none exists) |

### 2.4 Platform operator (internal)
| ID | Requirement | Priority | Current |
|---|---|---|---|
| O1 | Analytics excluding demo/test tenants | P0 | `[V]` |
| O2 | CRM pipeline: leads → contacted → discovery → demo → pilot_proposal → contract → renewal, with followups and feedback | P1 | `[V]` |
| O3 | Audit trail on mutating actions | P0 | `[V]` `audit_events` |
| O4 | Seeding that refuses production and labels demo rows | P0 | `[V]` tested |

## 3. Shared intelligence graph

**Definition:** one normalized, provenance-preserving representation connecting students ↔ evidence ↔ skills/competencies ↔ opportunities ↔ institutions ↔ outcomes, so all three audiences read the same facts under different consent scopes.

| Requirement | Current |
|---|---|
| Every record carries immutable provenance (`source`, `source_url`, `collected_by`, `collected_at`) | `[P]` `buildProvenance` helper; not enforced on all inserts |
| Deduplication by normalised title/URL and Jaccard similarity ≥ 0.8 | `[P]` `findDuplicates` helper only |
| Consent-scoped visibility enforced on every read | `[V]` profile visibility + employer consent filter |
| Anonymised aggregate outcomes feed readiness/forecast | `[P]` tables exist (`outcomes`, `hiring_outcomes`); no aggregation job |
| No PII leaves the tenant boundary | `[V]` tenant tests; cross-backend leak paths unverified |
| Graph API / query layer | `[M]` |

## 4. Pricing hypotheses (configurable — `platform/config/pricing.json`)

All amounts are integer minor units (paise/cents). Values are **hypotheses**, not validated willingness-to-pay.

| Plan | Price (INR, minor) | Interval | Notes |
|---|---|---|---|
| Student Free | 0 | month | basic readiness, 5 evidence items |
| Student Plus | 14,900 (₹149) | month | full readiness, unlimited evidence, AI coach, simulator |
| Student Annual | 99,900 (₹999) | year | + priority support |
| Career Pro Annual | 199,900 (₹1,999) | year | + interview prep pro, employer visibility opt-in |
| Institution Pilot | 7,500,000 (₹75,000) | year | 250 seats |
| Institution Campus | 25,000,000 (₹2,50,000) | year | 2,000 seats, reports, sso_ready |
| Institution Enterprise Campus | 75,000,000 (₹7,50,000) | year | 10,000 seats, custom scoring models |
| Employer Paid Role Listing | 499,900 (₹4,999) | one-time | verified listing, 30 days |
| Employer Featured Role | 999,900 (₹9,999) | one-time | featured, 60 days |
| Employer Annual Talent Dashboard | 15,000,000 (₹1,50,000) | year | consent-aware search, pipeline analytics |
| Employer Assessment Contract | 50,000,000 (₹5,00,000) | year | custom assessments |

**Open conflict to resolve:** `docs/BUSINESS_MODEL.md` states "Students never pay to see or apply to an opportunity." The paid student tiers above charge for readiness depth/AI, not for seeing or applying. This distinction must be stated on the pricing page and kept in code.

## 5. Non-goals

1. Not a general-purpose social network; no infinite feed, no engagement-maximising ranking.
2. Not a job board where anyone can post unverified roles.
3. No placement guarantees, no certification issuance, no guaranteed-interview claims (enforced by `FORBIDDEN_CLAIMS`).
4. Not selling student PII to employers; visibility is opt-in and student-controlled.
5. No on-device model marketing claims beyond synthetic-pipeline validation.
6. No replacement of Play Billing in the Android app in this phase.

## 6. Success metrics

| Metric | Definition (source) | Target |
|---|---|---|
| Activation rate | users with ≥1 application ÷ real users (`analytics.mjs`) | ≥ 40% |
| Conversion rate | paid users ÷ activated users | ≥ 5% |
| Institution adoption | institutions with active real students ÷ verified institutions | ≥ 50% |
| Readiness lift | mean latest readiness score − first score within a cohort | +10 points over a term |
| Evidence verified ratio | verified evidence ÷ total evidence | ≥ 30% |
| Employer consent conversion | shortlisted candidates from consent-filtered pool | measured only; no target |
| Churn | cancelled ÷ (active + cancelled) | < 5%/month |
| Feed freshness | hours since last `feed/meta.json` generation | < 6h |

All are computed from `platform/src/analytics.mjs` with demo/test rows excluded. No real target is validated yet.
