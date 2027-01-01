# Sales Playbook

**Status:** Draft. No customers, pilots, revenue, or testimonials exist yet. Every claim below must respect the "Honest Proof Constraints" section.

## 1. Ideal customer profiles (hypotheses)

| Segment | Who | Trigger to buy | Budget owner |
|---|---|---|---|
| Institution (B2B) | Tier-2/3 engineering & degree colleges, placement cells, departments | Placement season prep, NAAC/NIRF reporting pressure, need to show students were informed in time | Placement Director / Dean / Head of Department / Trust |
| Employer (B2B) | Mid-size tech product/services firms hiring freshers/interns | Need verified early-career pipeline and lower screening time | Talent Acquisition / HR Lead / Campus Hiring Manager |
| Student (B2C) | Indian college students seeking internships, placements, hackathons, scholarships | Missed deadlines, scattered sources, need readiness feedback | Self-serve (student's own pocket) |

## 2. Value propositions (with proof boundaries)

### Students
- **Value:** one verified, deadline-first feed of internships/placements/hackathons/scholarships; a pipeline tracker (saved → applied → interview → offer); explainable readiness scoring and scenario simulation.
- **Proof available now:** working app + web + platform code, deterministic readiness scoring, 436 JVM / 24 web / 19 platform tests (see `README.md`, `docs/VERIFICATION_EVIDENCE.md`). Opportunity rows carry a `verification_state` column (`unverified` / `pending` / `verified` / `rejected`), but **no API route currently changes it** — opportunity verification is manual/SQL-only today, so do not sell it as an automated workflow.
- **Cannot claim:** real user counts, retention, placement outcomes, that the ML model predicts real placement. ML is trained on **synthetic data only** (ROC-AUC 0.8614 synthetic — pipeline validation, not real accuracy).
- **Product rule:** students are never charged to view or apply to opportunities.

### Institutions
- **Value:** cohort-level visibility into student readiness (aggregate, consented), evidence verification workflow, intervention/tasking tracking with milestones, cohort management, CSV import.
- **Proof available now:** `platform/` tenant-scoped institution APIs + tests (cross-tenant access denied), institution console under `web/institution/`, export/delete rights for students.
- **Cannot claim:** SSO/SAML integration (not built; `sso_ready` is a flag only), PDF placement reports (not built), live placement outcome accuracy, NAAC/NIRF accreditation linkage.
- **Note:** institution accounts have no public self-registration in the console — onboarding is assisted (see `CUSTOMER_ONBOARDING_AND_SUCCESS_PLAYBOOK.md`).

### Employers
- **Value:** verified role listings on a student feed, consent-aware candidate discovery (only students with `public_employer_optin` visibility AND explicit `employer_candidate_search` consent), shortlist stages (shortlisted/interview/offer/rejected), hiring outcome recording.
- **Proof available now:** `platform/` employer endpoints + consent enforcement tests, employer console under `web/employer/`, organisation verification flow (`POST /api/employers/:employerId/verify`). Note: candidate discovery needs **both** `profiles.visibility='public_employer_optin'` **and** `evidence.visibility='public_employer_optin'` **and** an `employer_candidate_search` consent row — one missing condition hides the student.
- **Cannot claim:** large candidate pool, assessment library, outcome analytics dashboards (roadmap entitlements only), existing employer logos/references.

## 3. Discovery script (15–20 min, no pitching before understanding)

**Warm-up (2 min):** "Thanks for the time — I want to understand how your team currently handles [placement prep / fresher hiring], not to pitch. Can I ask a few questions?"

**Current state (5–6 min):**
1. "How do students currently find opportunities (groups, portals, notice boards)? Which channel causes missed deadlines?"
2. "What does your team do today to measure student readiness before placement season?"
3. "What data or evidence do you collect on student skills, and who approves updates?"

**Pain & consequence (4 min):**
4. "When an opportunity deadline is missed, what is the cost and who notices?"
5. "For placement cells: what must you report each year, and where does the data come from?"
6. "For employers: how many hours does screening fresher applications take, and what wastes the most time?"

**Evaluation & constraints (4 min):**
7. "If a pilot helped with this, what would success look like at 30/60/90 days?"
8. "What procurement, privacy, or data-consent rules would apply to any tool?"
9. "Who else would need to approve?"

**Close (2 min):** "Based on what you said, I think a small pilot could test [X]. Shall I send a one-page pilot proposal with clear success metrics for your team to review?"

**Rules:** Never promise outcomes, never imply other customers exist, never claim certifications/compliance credentials you do not hold.

## 4. Objection handling

| Objection | Response |
|---|---|
| "We already have a placement portal / job board." | "Understood. Most teams do; the gap we test is deadline verification and readiness evidence in one place. A pilot measures whether that changes anything for your cohort." |
| "Is anyone using this?" | "Not yet in production — we are starting with paid pilots. What's on this machine is real and tested; traction is zero and I won't pretend otherwise." |
| "What's your accuracy on placement prediction?" | "We don't claim real-world accuracy. The current model is trained on synthetic data and is positioned as an explainable readiness signal, not a predictor. A pilot can help collect the consented outcomes needed to validate it." |
| "Do you support SSO/GST invoices?" | "Not yet. Current scope is cohort/readiness workflows and manual invoicing; SSO and tax-grade invoicing are on the roadmap. For a pilot we can agree the exact scope in writing." |
| "Data privacy?" | "Candidate discovery requires explicit student consent plus opt-in visibility; students can export and delete their data; the platform has tenant isolation. We are not claiming DPDP/GDPR certification." |

## 5. Outreach cadence (single-founder, non-dilutive)

- Day 0: personalised email/LinkedIn to a named role (not mass).
- Day 2–3: one follow-up with one concrete insight about their public placement page.
- Day 7: final follow-up offering a 15-min discovery call; then stop.
- Log every touch and outcome in the platform CRM (`/api/admin/crm/leads/.../followups`).

## 6. Honest proof constraints (hard rules)

1. Only quote metrics that come from `GET /api/admin/analytics` on real (non-demo, non-test) data, or from verified test runs with the command recorded.
2. ML metrics must always include: "synthetic dataset, not validated on real placement outcomes."
3. Never invent customers, logos, testimonials, revenue, letters of intent, partnerships, certifications, or pricing commitments.
4. Never claim live payment processing — neither Razorpay nor Stripe keys are configured.
5. A prospect's non-committal "interesting" is not a lead; record it as `contacted` in CRM, not `pilot_proposal`.
