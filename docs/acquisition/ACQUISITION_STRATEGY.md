# Acquisition Strategy

**Status:** Internal planning document. **No buyer interest, valuation, term sheet, or acquisition discussion exists.** Nothing here authorises outreach or claims any third party is interested. Founder objective: build toward **full-company acquisition readiness** while maintaining **100% founder ownership**, bootstrapping, and non-dilutive funding only.

## 1. Strategic premise

Sagitta (repo/code historical `Nexus`) is career intelligence infrastructure with three products in one codebase:

| Asset | What exists today | Maturity |
|---|---|---|
| Android app (Kotlin/Compose, 24 feature + 11 core modules) | Opportunity feed, applications tracker, readiness model, forecast, AI coach, certifications, portfolio, tribe, interview log | 436 JVM tests documented in README — **not re-run in this pass** |
| Shared platform (`platform/`, Node 22+, zero deps, SQLite) | Auth/RBAC/tenant isolation, evidence workflow, readiness, billing abstraction, analytics, CRM, employer shortlists/outcomes, data portability | 19/19 tests pass (verified this session) |
| Web (`web/`) | Public site + student/institution/employer/admin consoles | 24/24 tests pass (verified this session) |
| ML pipeline (`ml/placement_readiness`) | Deterministic 14-feature logistic model exported to Kotlin; synthetic dataset (24k rows) | ROC-AUC 0.8614 on **synthetic** data — unvalidated on real outcomes |
| Compliance/privacy scaffolding | Consent records, opt-in employer discovery, export/delete, audit events, webhook HMAC fail-closed | Present; **not certified** against any standard |

**Critical constraint (see `IP_OWNERSHIP_AUDIT.md`):** repository is MIT licensed (`Copyright (c) 2026 humoge7502 contributors`). MIT grants irreversible rights to anyone; acquisition value of the *code* alone is limited. Value rests on brand, data rights, contracts, and validated outcomes — none of which are yet proven.

## 2. Readiness gates (must be true before serious acquisition conversations)

| Gate | Current status | Definition of done |
|---|---|---|
| G1 Revenue & retention proof | Not started (₹0 MRR, 0 customers) | ≥ 12 months paying customers with net revenue retention > 1x |
| G2 Real-outcome ML validation | Not started (synthetic only) | ≥ 1,500 consented labelled students, ROC-AUC ≥ 0.70, ECE ≤ 0.05, subgroup gaps within bounds (`ml/DATA_SOURCES.md`) |
| G3 Clean IP posture | Blocked — MIT licence; contributor history has multiple identities/authors | Legal review; CLA/clarification for future; assess relicense or dual-track path with documented consent; trademark search |
| G4 Production security/privacy | Partial — see `SECURITY_DUE_DILIGENCE.md` and `PRIVACY_DUE_DILIGENCE.md` | Backup/DR, explicit CORS, persistent rate limiting, incident response, DPDP review, DPA template |
| G5 Clean financials & books | Not started | Separate bank account, bookkeeping, audited/reviewed statements, tax filings |
| G6 Repeatable sales motion | Not started | Documented pipeline; ≥ 2 successful renewals from non-founder-sourced repeat |
| G7 Data room & diligence package | Drafted (this folder) | Complete, evidence-backed, date-stamped |

**Do not begin outbound acquisition outreach before G3 and G1 are materially advanced.** Premature outreach at zero revenue and an irrevocable MIT licence typically results in low or zero interest and leaks strategy.

## 3. Path options (decision tree)

```
Is there a legitimate inbound buyer enquiry?
 ├─ No  → Continue bootstrap: paid pilots → real data → validation → optional non-dilutive grants
 │        Reassess acquisition readiness quarterly against Gates G1–G7
 └─ Yes → Qualify: strategic buyer vs financial buyer vs acqui-hire
          ├─ Strategic (product/data/distribution fit) → Open data room (controlled), legal counsel, NDA
          ├─ Acqui-hire / talent only → Evaluate against founder's 100% ownership objective (likely conflicts)
          └─ Lowball / IP-only offer → Decline; MIT licence caps code-only value; do not negotiate against panic
```

## 4. Acquisition-readiness workstreams (bootstrap-friendly)

| Workstream | Actions (ordered) | Owner | Cost |
|---|---|---|---|
| Corporate hygiene | Incorporate/confirm entity, shares cap table (100% founder), separate bank, bookkeeping, tax registrations | Founder + CA | Low |
| IP hygiene | Inventory creators; get written assignment/waivers from every human contributor; CLA for new contributions; review third-party asset licences; trademark search for "Sagitta" | Founder + counsel | Medium |
| Product commercial proof | Paid pilots (institution/employer), real-user metrics via `/api/admin/analytics` only | Founder | Time |
| Data rights | Consent-first outcome collection; documented retention; DPDP review; research export with consent tokens | Founder + counsel | Low–Medium |
| Security posture | Fix Known Limitations: CORS, persistent rate limit, backups, secrets management | Founder/contractor | Low |
| Documentation | Keep this commercial/acquisition doc set current; date-stamp every metric | Founder | Time |

## 5. Outreach posture (when gates permit)

- Only targeted, verified, named contacts; no mass mail; no claims of interest from others.
- NDAs before sharing proprietary non-public materials; never share live student PII.
- All conversations logged in CRM (`leadType` extension or separate sheet) with honest stage.
- **Explicit rule:** never claim, imply, or hint that a buyer is interested, has valued the company, or has made an offer unless a signed document exists.

## 6. Anti-goals

- No fabricated traction in any deck or data room.
- No equity issuance to chase a buyer narrative.
- No promising exclusivity over MIT-licensed code.
- No personal data sale; candidate visibility remains opt-in and revocable.
