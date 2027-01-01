# Sagitta — Backup, Disaster Recovery & Retention

**Status:** Draft, 2027-01-01. **Requires qualified legal/security review** for retention obligations and statutory hold rules.
This document is honest about what does not exist: **backup and point-in-time recovery are not implemented**.

## Current State (verified from code/config)

| Store | Type | Backup today | Notes |
|---|---|---|---|
| Platform SQLite | Single file (`DB_PATH`; default `:memory:` unless env set) | **None** | `platform/src/db.mjs` opens `DatabaseSync(path)` with no backup/export |
| Platform audit/compliance events | Same SQLite DB | **None** | `audit_events` lost with DB |
| Firebase Firestore | Managed | Depends on Firebase project settings — **not verified** | No backup config in repo |
| Firebase Storage | Managed | Depends on project settings — **not verified** | `storage.rules` scopes avatars/assets |
| Android local Room/DataStore | Device-local | Android OS/excluded from backup via `allowBackup="false"` | Token encrypted via Keystore; re-login required after reinstall |
| Feed snapshots | Git-tracked JSON | Git history + CI refresh | `feed/opportunities.json`, `feed/meta.json`, `app/src/main/assets/opportunities_seed.json` |
| ML artifacts | Repo-tracked | Git | `ml/placement_readiness/artifacts/*`, dataset manifest with SHA-256 |
| Secrets | Env vars / Worker secrets / `local.properties` | **No managed backup** | Losing keystore/secret material may be unrecoverable |

## Proposed Recovery Objectives

| Tier | Data | Proposed RPO | Proposed RTO | Realistic today |
|---|---|---|---|---|
| Critical | Platform SQLite (`users`, `evidence`, `payments`, `audit_events`) | 24h | 8h | **Not met** — single file, no snapshot |
| High | Firestore user docs & outcomes | 24h | 8h | **Unverified** — relies on managed backups not configured here |
| Medium | Feed & ML artifacts | 6h | 4h | Met via git history + CI |
| Low | Web static assets | n/a | 1h | Met via git |

> RPO/RTO values are targets, not measured or guaranteed.

## Minimum Implementation Plan (not yet built)

| Step | Action | Acceptance |
|---|---|---|
| B1 | Run SQLite online backup from a cron/task (`VACUUM INTO` or file snapshot with WAL handling) to off-host encrypted storage | Backup file restorable in a clean dir |
| B2 | Encrypt backups at rest; restrict access; rotate encryption keys | Access review documented |
| B3 | Configure Firestore scheduled backups/export per project | Restore tested in non-prod |
| B4 | Quarterly restore drill with timer and checklist | Drill log shows RTO ≤ target or revised target |
| B5 | Document secret recovery path (who holds keystore, OpenRouter key rotation, webhook secret rotation) | Runbook reviewed by two operators |
| B6 | Add integrity check (`PRAGMA integrity_check`) before and after restore | Automated check passes |

## Restore Procedure (once backups exist)

1. Stop the platform server process.
2. Preserve the damaged DB file for forensics (do not overwrite).
3. Copy the latest verified backup to `DB_PATH` location.
4. Run `PRAGMA integrity_check;` and open the DB with `platform/src/db.mjs` (auto-migrations are idempotent: `runAutoMigrations`).
5. Start server (`node platform/src/server.mjs`) and smoke-test `/health` plus auth/evidence read endpoints.
6. Verify `audit_events` continuity and note any gap window.

> Without B1–B3, steps 3–4 cannot be performed for the platform DB.

## Deletion & Retention Behavior (implemented in code)

| Mechanism | Behavior | Source |
|---|---|---|
| User deletion request | `DELETE /api/account` → `propagateUserDeletion`: sets `users.status='deleted'`, `deleted_at`, `retention_until` = now + 30 days; soft-deletes evidence, applications, profiles; revokes sessions | `platform/src/graph.mjs` |
| Evidence deletion | Soft delete (`deleted_at`); versions remain in `evidence_versions` | `platform/src/evidence.mjs` |
| Evidence verification revocation | Resets `verification_state` to `self_reported`, clears verifier fields, records version + audit | `platform/src/evidence.mjs` |
| Analytics events | Allowlisted names; strips PII-like property keys; no identified events when invoked without actor | `platform/src/server.mjs` |
| Demo/test exclusion from business metrics | `is_demo` / `is_test` excluded from MRR, activation, adoption, funnel | `platform/src/analytics.mjs` |
| Data export | `GET /api/data/export` returns user, profile, consent, evidence, applications, readiness rows | `platform/src/graph.mjs` |

### Retention gaps

| Gap | Detail |
|---|---|
| No purge job | `retention_until` is written but no scheduled deletion/anonymization exists in repo |
| Session rows | Revoked sessions are retained indefinitely; no cleanup job |
| AI conversations/messages | No retention window or purge implementation; deleted user messages remain |
| Webhook events | Retained for idempotency indefinitely; no archival policy |
| Audit events | No retention/archival policy |
| Backup retention | No backups exist; no retention schedule |
| Legal hold | No legal-hold mechanism implemented |

## Retention Schedule (proposed, requires legal review)

| Data class | Proposed retention | Justification status |
|---|---|---|
| Active account data | While account active | Product need |
| Deleted-user records | 30 days from `retention_until`, then purge/anonymize | Needs DPDP/GDPR review; current field suggests 30-day window only |
| Billing/payment records | Statutory tax/accounting period (e.g., 8 years in India) | **Requires qualified legal review**; invoices currently lack GST fields |
| Audit logs | 1–3 years (security) | Proposed |
| AI chat transcripts | Minimize; e.g., 90 days or user-deletable | Proposed |
| Backups | Defined rolling window (e.g., 7 daily + 4 weekly) | Proposed once backups exist |

## Plan Status

| Item | State |
|---|---|
| Backup automation | **Not implemented** |
| Restore test | **Never performed** |
| Retention purge job | **Not implemented** |
| DR documentation & targets | Documented above, unstaffed |
| Compliance claims | **None made**; DPDP Act 2023 and GDPR require qualified review |
