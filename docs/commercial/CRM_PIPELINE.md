# CRM Pipeline

**Implementation:** `platform/src/crm.mjs`, routes in `platform/src/server.mjs`, schema in `platform/db/schema.sql`, admin console `web/admin/`.

## 1. Purpose

Single place for institution and employer sales conversations: lead capture (including public enquiries), stage tracking, followups, and feedback. Student B2C is self-serve and is not a CRM lead type (leads support `institution` and `employer` only).

## 2. Stages

`CRM_STAGES = ['new', 'contacted', 'discovery', 'demo', 'pilot_proposal', 'contract', 'renewal']`

| Stage | Exit criterion (proposed) | Evidence required in CRM |
|---|---|---|
| `new` | Lead identified (public enquiry or manual) | name, org, contact |
| `contacted` | First outreach sent | Followup note logged |
| `discovery` | Discovery call completed | Pain/objective notes in followup |
| `demo` | Product walkthrough delivered | Next step + attendees in followup |
| `pilot_proposal` | Proposal + measurement template sent | Proposal date; scope |
| `contract` | Signed scope; onboarding started | Contract record exists (`contracts`) |
| `renewal` | End of pilot; conversion decision pending | Feedback rating logged |

Marking a lead `contract` without a signed document or at least a written customer confirmation is a reporting-integrity violation. Do not use CRM stage as a traction claim without underlying evidence.

## 3. Data model

| Table | Fields | Notes |
|---|---|---|
| `crm_leads` | `id, lead_type ('institution'|'employer'), name, contact_name, contact_email, org_name, stage, owner_id, is_demo, created_at, updated_at, deleted_at` | `CHECK` on type and stage |
| `crm_followups` | `id, lead_id, due_at, note, completed_at, created_at` | `CASCADE` on lead delete |
| `crm_feedback` | `id, lead_id, rating (1–5), comment, created_at` | `CHECK (rating BETWEEN 1 AND 5)` |

## 4. API endpoints (all require `platform.crm` permission except public enquiry)

| Method & path | Function | Body | Returns |
|---|---|---|---|
| `POST /api/admin/crm/leads` | `createLead` | `leadType`, `name`, optional `contactName`, `contactEmail`, `isDemo` | 201 lead |
| `GET /api/admin/crm/leads` | list non-deleted | — | `{items}` |
| `POST /api/admin/crm/leads/:id/stage` | `advanceStage` | `stage` | updated lead |
| `GET /api/admin/crm/pipeline` | `pipelineSummary` | — | stage counts |
| `POST /api/admin/crm/leads/:id/followups` | `addFollowup` | `note`, optional `dueAt` | 201 `{id}` |
| `POST /api/admin/crm/leads/:id/feedback` | `addFeedback` | `rating` 1–5, optional `comment` | 201 `{id}` |
| `POST /api/public/enquiries` (unauthenticated) | creates lead | `name`, `email`, `organisation`, optional `aud` (`employer` → employer else institution) | 201 `{id, received}` |

**Input validation:** `leadType ∈ {institution, employer}`; `stage` must be in `CRM_STAGES`; feedback `rating` must be integer 1–5; followup `note` required. Email format validated only for public enquiries.

## 5. Current gaps (be honest in due diligence)

- `is_demo` flag on leads exists and is set via `isDemo` body field, but `pipelineSummary` does **not** filter `is_demo`, and there is no analytics metric that excludes demo leads. Treat CRM counts as raw rows unless filtered manually.
- No UI form for editing lead details after creation; only stage change, followup, feedback via API/console.
- No ownership assignment workflow beyond `owner_id` defaulting to the acting admin.
- No email sending — followups are reminders only.
- Stage advance is unrestricted forward/backward; no audit log emitted by `crm.mjs` itself (public enquiry write is audited).

## 6. Operating hygiene

1. Every prospect created within 24 hours of contact in the same source where found (email/call/event).
2. Every substantive conversation leaves a followup note with the next action and date.
3. Never create duplicate leads; search by org name/email first.
4. Record rating and comment from every pilot review.
5. Export/summary weekly for funnel review (counts by stage, followups overdue).
