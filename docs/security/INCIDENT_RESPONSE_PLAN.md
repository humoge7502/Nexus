# Sagitta — Incident Response Plan

**Status:** Draft, 2027-01-01. **Requires qualified legal/security review** and assigned on-call ownership before production.
Product name Sagitta; code identifiers use `Nexus`.

## Severity Matrix

| Severity | Definition | Response target (aspirational) | Examples |
|---|---|---|---|
| SEV-1 | Confirmed data breach, cross-tenant exposure, secret compromise, total service outage | Triage immediately; contain first | SQLite leaked; OpenRouter key exposed; RBAC bypass |
| SEV-2 | Auth bypass, billing webhook forgery, evidence tampering, partial outage | Triage within hours | Forged payment webhook; privilege escalation |
| SEV-3 | Isolated account compromise, AI quota abuse, feed corruption | Next business day | Token stuffing; abusive prompts |
| SEV-4 | Low-impact bug or single-user issue | Normal backlog | UI error; rejected webhook with no loss |

> Targets are proposed, not operationally tested or staffed. No 24/7 on-call rotation exists in this repo.

## Roles (fill before launch)

| Role | Responsibility | Owner |
|---|---|---|
| Incident Commander | Declares severity, coordinates, signs off closure | **Unassigned** |
| Security Lead | Investigation, containment, forensics | **Unassigned** |
| Privacy/Legal | Notification obligations (DPDP Act 2023, GDPR) | **Requires qualified legal review** |
| Comms | User/internal statements; no premature claims | **Unassigned** |
| Engineering | Fix, rollback, verification | **Unassigned** |

## Pipeline: Detect → Triage → Contain → Eradicate → Recover → Postmortem

### 1. Detect
| Source | Signal |
|---|---|
| Platform logs | `console.error` JSON with `reqId` on 5xx (`server.mjs`); account for 429 rate limits |
| Audit table | Unusual `audit_events` actions: `evidence.verify`, `employer.shortlist.*`, `billing.webhook` |
| Firebase/Cloudflare | Function error rates, Worker 4xx/5xx, JWT failures |
| User report | `SECURITY.md` private reporting channel |
| CI | `gitleaks`, release APK secret scan (`sk-or-*`), detekt |

### 2. Triage
- Assign severity using matrix above.
- Record start time, affected component, and observable facts only; do not speculate in external comms.
- Identify whether PII, secrets, or tenant boundaries are involved.

### 3. Contain (component-specific)
| Scenario | Immediate actions |
|---|---|
| Credential/webhook secret leak | Rotate env secret (`*_WEBHOOK_SECRET`, `OPENROUTER_API_KEY`), revoke keys at provider, redeploy Worker (`npx wrangler secret put`), rebuild app if needed |
| Stolen platform session token | Revoke via `POST /api/auth/logout` (uses token) or mark `sessions.revoked_at` in DB; if mass, invalidate all sessions by setting `revoked_at` for affected users |
| Suspicious account | Set `users.status` non-active; that causes `validateSession` to reject |
| Cross-tenant exposure bug | Disable offending route/feature behind deployment config; preserve logs before code changes |
| Forged billing webhook | Rotate provider webhook secret; review `webhook_events`/`payments`/`subscriptions`; fail-closed behavior means unset secret blocks all webhooks |
| Compromised AI endpoint | Remove model from allowlist / disable Worker or function; set upstream key quota to 0 at OpenRouter |
| Malicious feed item | Revert `feed/opportunities.json` and `feed/meta.json` to last good commit; let `feed-refresh.yml` reconstruct via verified workflow |
| SQLite corruption | Stop server; preserve copy of DB file for forensics; restore from backup **if one exists** (currently none automated) |

### 4. Eradicate & 5. Recover
- Patch root cause with tests; do not weaken existing tests.
- Verify with `cd platform && npm test`, `node --test web/tests/`, `cd backend/functions && npm test`, `cd feed-pipeline && node --test`, `cd scripts/backend && python -m pytest -q`, Android `./gradlew.bat testDebugUnitTest` as applicable.
- Re-enable features gradually; monitor error logs and audit events.
- If data was deleted/lost, restore per `BACKUP_DR_AND_RETENTION.md` — note that backup capability is currently unbuilt.

### 6. Postmortem (within 5 business days)
- Timeline, root cause, impact, what worked, what failed.
- Corrective actions with owners and dates.
- Update this plan, threat model, and security tests.

## Notification Notes

- Regulatory notification timelines and duties under India's **DPDP Act 2023** and **GDPR** (if EU data subjects exist) are **not determined here**. Obtain qualified legal advice.
- No automated user breach notification exists; there is no email sending implementation in this codebase.
- Public disclosure must state only verified facts.

## Logging & Evidence Handling
- Preserve `x-request-id` correlation values and server error logs.
- Preserve unaffected copies of `audit_events`, `webhook_events`, and the SQLite file.
- Do not paste secrets or raw ID tokens into tickets or chat.

## Gaps in Current Capability
| Gap | Impact |
|---|---|
| No alerting/monitoring integration | Detection relies on manual inspection |
| No assigned incident roles | Response depends on ad hoc availability |
| No automated backups | Recovery after SEV-1 data loss is not guaranteed |
| No forensic export tooling | Audit export requires direct SQLite access |
| No on-call rotation or SLA | Response times are aspirational only |
