# Integration Playbook

**Purpose:** How an acquirer (or partner) would technically integrate Sagitta after a deal. Written for a diligence-assisted transition; nothing here implies integration work has begun or that any buyer exists.

## 1. Integration principles

1. **No cutover without verified parity** — every migrated table, permission, and API must map or be explicitly dropped with rationale.
2. **Consent does not survive re-purposing.** Any change of purpose (e.g., using student data for a new product) requires fresh lawful basis and customer/student consent.
3. **MIT code is free to use; brand/data/contracts are separate assets.** Do not assume exclusive rights to code; see `IP_OWNERSHIP_AUDIT.md`.
4. **Keep an audit trail of every migration action** (use existing `audit_events` conventions and external change log).

## 2. First 30 days — discovery & freeze

| Day | Step | Owner | Output |
|---|---|---|---|
| 1–7 | Repository access; verify `platform/` and `web/` are committed and `cd platform && npm test`, `node --test web/tests/` pass from a clean clone; verify Android/backend builds with provided secrets | Acquirer + founder | Reproducibility report |
| 1–7 | Confirm IP status with counsel; identify contributor assignments | Acquirer legal | IP sign-off or remediation list |
| 3–10 | Data-flow map: every table in `platform/db/schema.sql` and Firestore paths; classify PII/consent | Privacy lead | Data map, retention map |
| 7–14 | API inventory: list every `/api/*` route and console user (student/web/institution/employer/admin) | Engineering | Route mapping to target systems |
| 10–20 | Decide integration pattern per component (see table below) | Joint | Integration design doc |
| 20–30 | Freeze code changes except security fixes; create release tag; archive snapshots | Founder | Baseline tag + checksums |

## 3. Component mapping options

| Component | Option A — Keep & adopt | Option B — Replace & port | Option C — Retire |
|---|---|---|---|
| Android app (`:app`, `:feature:*`, `:core:*`) | Rebrand, connect to acquirer APIs and auth | Port screens onto acquirer Android stack | Abandon if no mobile strategy |
| `platform/` (Node/SQLite) | Deploy behind acquirer API gateway | Map schema to acquirer Postgres/MySQL; port services (`billing`, `analytics`, `crm`, `evidence`, `auth`) | Replace with acquirer backend; export data first |
| `web/` public + consoles | Rebrand and host static | Rewrite in acquirer framework | Retire public site if redundant |
| `ml/placement_readiness` | Keep pipeline; retrain on consented real outcomes (see `ml/DATA_SOURCES.md` thresholds) | Adopt acquirer modelling stack with same features/labels | Drop until real data available |
| `sagitta-ai` Worker / Firebase Functions | Consolidate to one AI gateway (currently duplicated, L16) | Move to acquirer LLM gateway | Remove |
| Audit tooling (`:audit-*`) | Optional keep as internal quality tool | Replace with acquirer CI gates | Drop |

## 4. Identity and auth migration

| Current | Target | Notes |
|---|---|---|
| `platform` opaque sessions (hashed tokens) | Acquirer SSO/OIDC | Do not migrate passwords; force password reset or SSO |
| Firebase Auth (Android) | Acquirer IdP | No existing bridge (L17); migrate linked accounts carefully, verify ownership |
| Roles: 13 (platform_owner … company_admin) | Acquirer RBAC | Map tenant-admin roles; `platform_owner` normally becomes super-admin/disabled |
| Tenant isolation (`assertSameTenant`) | Acquirer multi-tenancy | Verify every migrated query preserves isolation |

**Identity mapping table (template):**

| Sagitta user_id | Acquirer subject id | Role mapping | Email verified | Consent transferred? | Notes |
|---|---|---|---|---|---|
| | | | | | |

## 5. Data migration

1. Export from `platform` SQLite: `organisations`, `users` (without password hashes), `profiles`, `consents`, `evidence`(+versions), `applications`, `readiness_evaluations`, `subscriptions`/`payments`/`invoices`, `crm_leads`, `employer_shortlists`, `hiring_outcomes`, `outcomes`, `audit_events`.
2. Field mapping document per table (target schema, transformation, drop reasons).
3. Validate minima: row counts, per-tenant counts, consent rows for all employer-visible profiles, `evidence` verification states and confidence.
4. Run dry-run migration into staging; reconcile counts and spot-check 20 random users.
5. Production cutover with rollback copy of SQLite file + checksums.

**Non-negotiables**
- Do **not** export `sessions`, `password_hash`, or `password_salt`.
- `consents` rows must be preserved with original timestamps and purposes; no silent broadening.
- Deleted/soft-deleted records respect `retention_until` and purge policy.
- Carrier of `card_last4` only; no card numbers exist in schema.

## 6. ML model integration

| Step | Requirement |
|---|---|
| Honesty gate | A buyer may not relabel synthetic metrics (ROC-AUC 0.8614) as real accuracy; `FORECAST_DISCLOSURE` must remain until real validation |
| Retrain path | Collect consented outcomes ≥1,500 students across ≥5 tiers with <10% missing features; compute ROC-AUC/ECE and subgroup gaps per `ml/DATA_SOURCES.md`; only ship if ROC-AUC ≥ 0.70, ECE ≤ 0.05, gaps within bounds |
| Export path | `train.py` → `artifacts/model.json` → Kotlin constants; golden vectors test parity |
| Monitoring | Add drift monitoring (currently `detectDrift` is a stub) and quarterly retraining review |

## 7. Brand & naming migration

- Plan a bulk rename of `Nexus`/`nexus` identifiers (`com.nexus`, `nexus-backend`, `nexusScore`, `NEXUS_API_KEY`, Firebase project `nexus-app-6acc7`) only with a compatibility window; wire identifiers may break existing installs (L21).
- Trademark position to be confirmed (no registration evidenced).
- Domain/email addresses must not be lost; document current ownership.

## 8. Operational handover checklist

| Item | Status today | Action |
|---|---|---|
| Deployment runbook | ⚠️ `DEPLOYMENT.md`, `docs/LAUNCH_CHECKLIST.md` exist; no live deployment documented | Produce production topology doc |
| Secrets inventory | ❌ Missing | List every env var/secret (`*_WEBHOOK_SECRET`, `AI_PROXY_URL`, Firebase keys, OpenRouter) and handover method |
| Backups | ❌ Missing | Configure and test restore before cutover |
| Monitoring/alerting | ❌ Missing | Add health checks (`/health` exists), logs, error reporting |
| On-call / support | n/a single founder | Transition plan to acquirer support |
| Legal/contracts | ❌ Missing | Transfer or re-paper existing agreements (none exist today) |

## 9. Customer communication (when applicable)

- Notify institutional/employer customers before any change of control or processor with advance notice per contract terms.
- Update privacy policy and consent notices for new entity; re-consent if lawful basis/purpose changes.
- Provide data export/deletion to any requester through the migration window.

## 10. Risk log for integration

| Risk | Likelihood | Mitigation |
|---|---|---|
| Uncommitted `platform/`/`web/` missed in handover | High if not committed | Commit now; verify from clean clone |
| Android build not reproducible without secrets | High | Record required secrets and steps in runbook |
| Consent misinterpretation | Medium | Legal review of purposes; map explicitly |
| Duplicated AI backends cause cost/security surprises | Medium | Consolidate before scale |
| ML claims misused in marketing | Medium | Keep disclosure strings in code and collateral |
| Naming/wire compatibility breakage | Medium | Phased rename with feature flags |
