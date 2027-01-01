# Privacy Due Diligence

**Status:** Internal readiness document. **No compliance certification (DPDP Act 2023, GDPR, ISO 27701, etc.) is claimed.** Legal counsel review is required before any representation of compliance or any processing at scale.

## 1. Data inventory (platform + Android)

### 1.1 Platform (`platform/db/schema.sql`)

| Table | Personal data fields | Purpose | Legal basis claimed |
|---|---|---|---|
| `users` | email, password hash+salt, full_name, role, org_id | account authentication, role-based access | contractual necessity (claimed, not legally reviewed) |
| `profiles` | headline, bio, city, graduation_year, phone, linkedin_url, visibility (`private`/`institution`/`public_employer_optin`) | student profile, visibility control | user-controlled |
| `consents` | user_id, purpose, granted, policy_version, granted_at, revoked_at | record explicit consent and revocation | consent |
| `evidence` / `evidence_versions` | user-linked titles, descriptions, URLs, verification state, verifier | skills evidence, audit trail, versioned edits | user-submitted content + consent |
| `credentials`, `assessments`, `assessment_results` | assessment scores | readiness/assessment tracking | consent |
| `readiness_evaluations` | score, dimensions, explanation | readiness scoring with explanation | consent |
| `ai_conversations` / `ai_messages` | message content, prompt version, model | AI coach conversations | consent (disclosed in privacy policy) |
| `applications` | status, cover note, linked opportunity | application tracking | user-initiated |
| `organisations`, `campuses`, `departments`, `cohorts`, `cohort_members`, `org_members` | org membership, cohort participation | institution administration | institution agreement + consent |
| `employers`, `employer_shortlists`, `hiring_outcomes` | employer contact email, shortlist stage/notes, outcome records | employer candidate workflow (consent gated) | consent + employer agreement |
| `interventions`, `intervention_milestones` | student targeted, title, description | institution intervention tracking | institution agreement + consent |
| `outcomes` | salary_minor, employer_name, role_title, verification | outcome recording | consent |
| `subscriptions`, `payments`, `invoices`, `contracts` | billing identities, `card_last4` optional, amounts | billing records | contract |
| `crm_leads`, `crm_followups`, `crm_feedback` | contact name, email, org name, notes | B2B sales | legitimate interest (claimed) |
| `analytics_events` | user_id/org_id nullable, event name, sanitised properties | product analytics | consent toggle; PII keys stripped |
| `audit_events` | actor_id, role, action, metadata, ip | security & accountability | legitimate interest / legal obligation |
| `sessions` | hashed token, expiry, revoke | authentication | contractual |

### 1.2 Android app

Per `docs/privacy-policy.html` and `SECURITY.md`: profile and app data on-device (Room/DataStore) with cloud sync via Firebase Firestore when signed in; AI chats/resume text relayed via developer-controlled server; usage analytics via Firebase Analytics; no contacts, location, photos, audio, or health data; notification reminders derive from on-device saved items.

## 2. Existing privacy controls (verified in code)

| Control | Implementation | Evidence |
|---|---|---|
| Visibility defaults private | `profiles.visibility DEFAULT 'private'`; evidence `DEFAULT 'private'` | `schema.sql` |
| Explicit consent records | `consents` table with purpose, policy_version, granted_at, revoked_at; route `POST /api/students/me/consents` | code |
| Consent-gated employer discovery | candidate search and shortlist require both `visibility='public_employer_optin'` AND `consent.purpose='employer_candidate_search'` granted | `evidence.hasEmployerSearchConsent`, tests |
| Self-verification blocked | verifier cannot verify own evidence | `evidence.mjs`, tests |
| Export | `GET /api/data/export` returns user, profile, consent, evidence, applications, readiness for actor | `graph.exportUserData` |
| Deletion | `DELETE /api/account` soft-deletes profile/evidence/applications, revokes sessions, sets `deleted_at`, `retention_until` (+30 days) | `graph.propagateUserDeletion`, tests |
| Analytics PII scrubbing | event properties with keys matching `email|name|phone|token|password` dropped; strings capped at 120 chars | `server.mjs` |
| No raw card data | payments store provider refs and optional last4 | `schema.sql` |
| Tenant isolation | institutions cannot access other org data | `auth.assertSameTenant`, tests |
| Soft-delete retention window | `retention_until` set on evidence delete and account deletion | code |

## 3. Gaps and risks (disclose)

| # | Gap | Severity | Notes |
|---|---|---|---|
| P1 | No *legally reviewed* DPIA — a draft engineering PIA exists at `docs/privacy/PRIVACY_IMPACT_ASSESSMENT.md` and has not been reviewed by counsel | High for institutional sales | Counsel review + sign-off before large-scale student processing |
| P2 | No DPA / subprocessor agreements with institutions/employers. A draft vendor list exists at `docs/privacy/SUBPROCESSOR_INVENTORY.md`, but no contracts/DPAs are signed | High | Needed for B2B contracts |
| P3 | No documented lawful-basis mapping or consent notice wording for `institution` / `employer` processing | High | Must align with DPDP & GDPR requirements if EU students |
| P4 | No data retention automation: soft-deleted rows remain indefinitely; `retention_until` never enforced | Medium | Need purge job + delete backups procedure |
| P5 | No age verification — policy says 13+ students; institution cohorts may include minors | Medium | DPDP requires parental consent for under-18 in India (verify current rules with counsel) |
| P6 | No cookie/consent banner for analytics on web | Medium | Needed for EU/UK + best practice; first-party analytics is opt-in via toggle (`analytics.js`) |
| P7 | Android ↔ platform data silos (no identity bridge) | Medium | Privacy benefit (separation) but inconsistent deletion across stores; verify deletion reaches Firebase too |
| P8 | AI provider retention — privacy policy states OpenRouter free tier may retain prompts | Medium | Document clearly in in-app consent; consider paid tier with no retention |
| P9 | Firestore rules claimed tested 13/13 but not re-run this session | Medium | Re-verify before reliance; rule correctness is critical for privacy |
| P10 | No encryption-at-rest beyond platform defaults / Android Keystore for tokens | Medium | Disk encryption policy; managed DB for scale |
| P11 | Privacy policy is draft text in repo; legal review not evidenced | Medium | Review by counsel; version and publish |
| P12 | Cross-border transfer position (India/EU) undocumented | Medium | Map transfers once production hosting chosen |
| P13 | Student records in `crm_leads`? — CRM has B2B contacts only by design; enforce | Low | Ensure no student PII enters CRM notes |
| P14 | Consent revocation doesn't retroactively purge derived analytics | Medium | Document behaviour and design purge if required |
| P15 | `retention_until` on `users` table only via deletion; no automated anonymisation for research exports | Low–Medium | Align with `ml/DATA_SOURCES.md` consent-token design when real data starts |

## 4. Synthetic ML dataset

- `ml/placement_readiness/datasets/placement_cohort_v1.csv` is **synthetic** (seed 20261024, 24,000 rows, no real students). No personal data rights issue in the shipped dataset.
- Public sources in `ml/DATA_SOURCES.md` (Kaggle/UCI/data.gov.in) are listed for research only, explicitly not used for training; each requires licence verification before any use.
- Future real-data collection requires: explicit opt-in consent, salted consent token for research export (per `ml/DATA_SOURCES.md`), minimum cohort ≥1,500, fairness checks, and ability to delete training contribution. Not implemented yet.

## 5. What a buyer will require

| Requirement | Current status |
|---|---|
| Data-flow map | ⚠️ This document is a first draft; formally diagram and sign off |
| DPIA | ❌ Missing (draft PIA exists at `docs/privacy/PRIVACY_IMPACT_ASSESSMENT.md`, unreviewed) |
| Consent notice templates (student, institution, employer) | ⚠️ Partial implied by consents table; text missing |
| Retention & deletion schedule | ❌ Missing; mechanism present |
| Incident/breach notification procedure | ❌ Missing |
| DPAs / SCCs if transfers | ❌ Missing |
| Subprocessor list | ⚠️ Draft inventory at `docs/privacy/SUBPROCESSOR_INVENTORY.md`; no signed DPAs |
| Security controls audit evidence | ⚠️ See `SECURITY_DUE_DILIGENCE.md`; no pen test |
| Data-subject-request process (export/delete) | ✅ Code exists (`exportUserData`, `propagateUserDeletion`) with 30-day retention window; verify completeness |
| Minor-user policy | ❌ Only a 13+ statement; explicit handling for under-18 missing |

## 6. Honest bottom line

The platform has a **privacy-aware design** — private-by-default visibility, explicit consent records, consent-gated employer discovery, export and delete endpoints, analytics PII stripping, audit events. It is **not compliance-certified** and lacks DPIAs, DPAs, retention automation, and formal notices. No data is being processed at scale today (no production users), so there is limited immediate exposure; these must be closed before signing institutional customers.
