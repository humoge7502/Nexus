# Customer Onboarding and Success Playbook

**Status:** Draft for pilot operations. No customers are currently live. All steps map to existing platform capabilities; steps requiring unimplemented features are marked **[Roadmap]**.

## 1. Onboarding principles

1. **Consent before data.** No student data imported without an agreed lawful basis and clear notice.
2. **Small first cohort.** Start with one department/batch (≤250 seats for Pilot).
3. **Manual is acceptable in pilot; never pretend it is automated.**
4. **Every interaction logged in the platform CRM** (`/api/admin/crm/leads`, `/stage`, `/followups`, `/feedback`).

## 2. Institution onboarding (10 steps)

| # | Step | Owner | Platform support | Exit criterion |
|---|---|---|---|---|
| 1 | Discovery call → CRM lead (`leadType: institution`) | Founder | `POST /api/admin/crm/leads` | Lead created, stage `new` |
| 2 | Pilot proposal + measurement template signed | Founder + sponsor | — | Signed scope, baseline captured |
| 3 | Create institution org + admin users | Founder (platform_admin) | `POST /api/institutions` creates the org; **creating an `institution_admin` user has no HTTP route** — `POST /api/auth/register` rejects every role outside `student`/`recruiter`/`company_admin`. Provision admins via `auth.registerUser` in a script/DB step, and attach `org_id` yourself | Institution org exists; admins can log in |
| 4 | Create cohorts | Institution admin | `POST /api/institutions/:orgId/cohorts` | Cohort exists |
| 5 | Collect student consent + roster (emails) | Institution | — | Consent notice approved; roster CSV |
| 6 | Students self-register on web, then roster import links them to org | Institution admin | `POST /api/institutions/:orgId/import` rows `[{email}]` (unknown emails are skipped and reported) | `imported` count confirmed; `skipped` reviewed |
| 7 | Baseline analytics snapshot | Founder | `GET /api/institutions/:orgId/reports`, `/analytics` | Baseline recorded in measurement template |
| 8 | Kickoff training (30–45 min): read analytics, verify evidence, create interventions | Founder | `GET /api/institutions/:orgId/students`, `POST .../interventions`, `.../milestones` | Admins complete one task each |
| 9 | Weekly check-in + support | Founder | CRM followups; `PATCH .../interventions/:id` | Logged each week |
| 10 | End-of-pilot readout + convert or close | Founder + sponsor | CRM feedback `rating` 1–5 | Decision documented |

**Unsupported in pilot (state honestly):** SSO/SAML, automated invite emails (students self-register, then import maps them), PDF exports (use JSON endpoints / manual summary), GST invoices, self-service admin provisioning (institution/employer admin accounts are created by the founder, not via a UI).

**Common failure modes**
- Roster emails do not match student sign-ups → all rows skipped as `unknown_user:<email>`; fix list and re-import.
- Students do not register → joint launch message; reduce scope to one class.
- Placement cell expects automatic outcome reporting → explain it is manual/customer-provided in pilot.

## 3. Employer onboarding (8 steps)

| # | Step | Owner | Platform support | Exit criterion |
|---|---|---|---|---|
| 1 | CRM lead (`leadType: employer`) | Founder | `POST /api/admin/crm/leads` | Lead created |
| 2 | Employer registers org | Customer | `POST /api/employers/register` creates org + employer row (`verification_state: unverified`). **It does not create or link a user** — the employer console registers a `company_admin` with no `org_id`, so role/shortlist calls fail until an admin sets `users.org_id` and `org_members` | Org + employer row exist |
| 3 | Verify employer identity (domain/email check) | Platform admin | `POST /api/employers/:employerId/verify` | `verified` |
| 4 | Create role listing | Employer | `POST /api/employers/roles` (requires title + `source_url`) | Listing created `pending` |
| 5 | Review listing for verification | Platform | (verification workflow; currently manual) | Listed |
| 6 | Explain consent rules for candidate search | Founder | `GET /api/employers/candidates` only returns students with opt-in visibility + `employer_candidate_search` consent | Employer signs consent-handling acknowledgement |
| 7 | Shortlist + outcomes training | Founder | `POST /api/employers/shortlist`, `PATCH /api/employers/shortlisted/:id`, `POST /api/employers/outcomes` | Employer creates one shortlist stage change |
| 8 | Review job posting performance + invoice | Founder | `GET /api/employers/roles`, `GET /api/employers/outcomes` | Invoice issued (manual) |

**Honest constraint:** candidate discovery may return very few or zero candidates until students opt in. Never promise pool size.

## 4. Student onboarding (self-serve)

1. Register (`web/public/signup.html` or `/api/auth/register`), then sign in.
2. Complete profile: headline, city, graduation year, visibility (default `private`).
3. Grant consents explicitly (`POST /api/students/me/consents`); employer discovery requires both `visibility='public_employer_optin'` and `employer_candidate_search` consent.
4. Add evidence (self-reported initially; institution/faculty can verify, producing version history + confidence change 0.2 → 0.9/0.95).
5. Run readiness evaluation and scenario simulation; view explanation and missing-information prompts.
6. Track applications (draft → submitted → shortlisted → interviewing → offered → hired/rejected/withdrawn).
7. Understand: data export (`GET /api/data/export`) and delete (`DELETE /api/account`) are available.

## 5. Support model (single-founder, realistic)

| Channel | Commitment (proposed) | Limit |
|---|---|---|
| Email | Reply within 1 business day | No 24×7 |
| Weekly call (pilot customers) | 30 min scheduled | Business hours |
| Status updates | Written summary after each call in CRM | — |
| Critical data issue | Same-day acknowledgement | No on-call SLA until contract specifies |

## 6. Success & renewal signals

- Activation rate trending toward agreed target.
- Institution admin logs in without prompting weekly.
- Evidence verification happens (not all `self_reported`).
- Interventions closed before due date.
- Named sponsor attends review and names a successor budget.

## 7. Churn / non-renewal handling

- Ask the sponsor directly for the reason; log rating + comment in CRM feedback.
- Do not pressure or misstate metrics.
- Keep de-identified learnings; respect deletion.
