# Competitive Analysis — 2027-01-02

## Basis and limits

This document is based on repository artifacts (`docs/BUSINESS_MODEL.md`, `docs/COMPETITIVE_LANDSCAPE.md`, `research/*`) and general public knowledge of the category. It **does not** include fresh primary-source web research, verified market sizing, or verified competitor product audits. Any external claim here should be re-checked with primary sources before external use.

## Category

Student career-tech / campus placement / opportunity discovery (India-first, global-ready).

## Named competitors referenced in the repository's existing docs

- **Internshala / upGrad**: large internship supply and employer relationships; course cross-sell can dilute trust.
- **Unstop**: competitions, hackathons, gamified assessments.
- **LinkedIn**: general professional network; not campus-placement-specific; no deadline-first workflow.
- **Handshake**: US campus recruiting platform (employer ↔ university); not India-first.
- **College placement cells / WhatsApp groups**: manual, fragmented, unverified.

## Sagitta's differentiated claims (from existing docs, not newly validated)

1. Verified opportunity feed with deadline-first workflow and provenance (source + last-verified timestamp).
2. Career Evidence Passport with explicit verification states (self-reported / platform-assessed / institution-verified / employer-verified).
3. Explainable readiness engine separated from placement probability, with non-predictive scenario simulator.
4. Three-sided model: student app + institution web console + employer web console.
5. Honest trust posture: no fabricated placement guarantees; synthetic ML disclosed.

## What is genuinely built now (evidence-backed)

- Android app, Firebase functions, Worker, scraper, feed pipeline, platform API (SQLite, 68 routes, 45 tables), web apps (14 public pages + 4 consoles), RBAC, tenant isolation, billing abstraction, CRM, audit/analytics.
- Test evidence: platform 32/32, backend 35/35, scraper 9/9, web 24/24, feed 24/24, Gradle 65 suites/437 tests.

## Gaps / unvalidated

- No real customer, pilot, partnership, revenue, retention or placement-outcome data exists.
- No independent market-size validation; pricing remains hypotheses.
- No competitive feature matrix built from live competitor audits.

## Conclusion

Product differentiation is plausible on the evidence-backpack + explainability + verification-state posture, but **commercial validation is absent**. Next step is a 20–50 student pilot with the measurement framework in `docs/commercial/`.
