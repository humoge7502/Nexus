# Acquisition Data Room Index

**Status:** Structural index — most items are **missing or draft**. Mark `✅ Ready`, `⚠️ Draft`, `❌ Missing` honestly. Update dates whenever files change. This index is internal; only share a controlled subset under NDA after Gates in `ACQUISITION_STRATEGY.md`.

## 1. Folder map

| # | Category | Document / artefact | Location | Status |
|---|---|---|---|---|
| 1 | Corporate | Legal entity documents (incorporation, PAN, bank) | ❌ Not in repo | ❌ Missing |
| 2 | Corporate | Cap table / share register (100% founder) | ❌ Not in repo | ❌ Missing |
| 3 | Corporate | Founder agreements / assignments | ❌ Not in repo | ❌ Missing |
| 4 | IP | Licence file (MIT, `Copyright (c) 2026 humoge7502 contributors`) | `LICENSE` | ✅ Ready (with critical caveat) |
| 5 | IP | Contributor/author list | `git shortlog -sne --all` | ⚠️ Draft — verify identities |
| 6 | IP | IP ownership audit | `docs/acquisition/IP_OWNERSHIP_AUDIT.md` | ✅ Drafted |
| 7 | IP | CLA status | ❌ No CLA exists | ❌ Missing / deliberate note |
| 8 | IP | Trademark search/application | ❌ Not done | ❌ Missing |
| 9 | IP | Third-party dependency licences | `gradle/libs.versions.toml`, `backend/functions/package.json`, `platform/` (zero deps), `web/` (zero deps), `ui-kit/sources/*` licences | ⚠️ Draft — full audit needed |
| 10 | IP | Dataset provenance manifest (synthetic) | `ml/placement_readiness/datasets/placement_cohort_v1.manifest.json`, `ml/DATA_SOURCES.md` | ✅ Ready |
| 11 | IP | Model export rights (Kotlin constants) | `ml/placement_readiness/README.md` | ⚠️ Needs legal review |
| 12 | Financial | Financial model & funding policy | `docs/commercial/FINANCIAL_MODEL_AND_FUNDING.md` | ✅ Drafted (template) |
| 13 | Financial | Financial due diligence | `docs/acquisition/FINANCIAL_DUE_DILIGENCE.md` | ✅ Drafted |
| 14 | Financial | Bank statements, P&L, tax filings | ❌ Not in repo | ❌ Missing |
| 15 | Commercial | Pricing & packaging | `docs/commercial/PRICING_AND_PACKAGING.md` | ✅ Drafted |
| 16 | Commercial | Sales playbook | `docs/commercial/SALES_PLAYBOOK.md` | ✅ Drafted |
| 17 | Commercial | CRM pipeline | `docs/commercial/CRM_PIPELINE.md` | ✅ Drafted |
| 18 | Commercial | Pilot templates | `docs/commercial/PILOT_*.md` | ✅ Drafted |
| 19 | Commercial | Signed customer contracts / pilot agreements | ❌ None exist | ❌ Missing |
| 20 | Metrics | Analytics & KPIs definitions | `docs/commercial/ANALYTICS_AND_KPIS.md` | ✅ Drafted |
| 21 | Metrics | Metrics export (real data only) | `GET /api/admin/analytics` | ⚠️ Empty dataset today (0 real records) |
| 22 | Product | Product requirements, architecture, design | `docs/MASTER_ARCHITECTURE.md`, `docs/PRODUCT_REQUIREMENTS.md`, `docs/DESIGN_SYSTEM.md`, `docs/DESIGN_DIRECTION.md` | ✅ Ready |
| 23 | Product | Verification evidence | `docs/VERIFICATION_EVIDENCE.md`, `README.md` | ✅ Ready (cite only re-run items) |
| 24 | Product | Known limitations | `docs/KNOWN_LIMITATIONS.md` | ✅ Ready (must be disclosed) |
| 25 | Technical | Technical due diligence | `docs/acquisition/TECHNICAL_DUE_DILIGENCE.md` | ✅ Drafted |
| 26 | Technical | Test suites and CI | `platform/test`, `web/tests`, `.github/workflows/*.yml`; Android tests not re-run in latest pass | ⚠️ Partial |
| 27 | Security | Security due diligence | `docs/acquisition/SECURITY_DUE_DILIGENCE.md` | ✅ Drafted |
| 28 | Security | `SECURITY.md`, threat model, security architecture, incident response plan | `SECURITY.md`, `docs/security/THREAT_MODEL.md`, `docs/security/SECURITY_ARCHITECTURE.md`, `docs/security/INCIDENT_RESPONSE_PLAN.md` | ⚠️ Drafted (not reviewed; no on-call owner, no live deployment) |
| 29 | Privacy | Privacy due diligence | `docs/acquisition/PRIVACY_DUE_DILIGENCE.md` | ✅ Drafted |
| 30 | Privacy | Public privacy policy | `docs/privacy-policy.html`, `web/public/privacy.html` | ⚠️ Drafted — legal review needed |
| 31 | Privacy | DPIA/PIA, subprocessor inventory, DPA template, consent records | `docs/privacy/PRIVACY_IMPACT_ASSESSMENT.md`, `docs/privacy/SUBPROCESSOR_INVENTORY.md` | ⚠️ PIA + inventory drafted (legal review NOT done); DPAs and signed consent notices ❌ Missing |
| 32 | Ops | Production runbooks, backups, monitoring | `DEPLOYMENT.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/security/BACKUP_DR_AND_RETENTION.md` | ⚠️ Drafted. **Backup and restore are NOT implemented** — no backup job, no restore drill, no monitoring |
| 33 | Team | CVs, employment/contractor agreements | ❌ Not in repo | ❌ Missing |
| 34 | Strategy | Acquisition strategy, buyer map, strategic value, presentation | `docs/acquisition/ACQUISITION_*.md`, `BUYER_MAP.md`, `STRATEGIC_VALUE_ANALYSIS.md`, `INTEGRATION_PLAYBOOK.md` | ✅ Drafted |

## 2. Stage status summary

| Stage | Ready & verified | Draft (needs review) | Missing |
|---|---|---|---|
| Pre-revenue, no buyer contact | Product docs, tests (platform/web — re-run this session), synthetic dataset manifest, limitation list | Strategic value, buyer map, all due diligence drafts, privacy/security policy text, commercial playbooks | Entity, cap table, contributor waivers, trademark, contracts, DPIA, backups/monitoring, financial statements, DPAs |

## 3. Rules for sharing the data room

1. **Never share outside under NDA.** Exclude all student PII (current real PII is none; confirm before any future export).
2. Share in layers: Layer 1 (public docs), Layer 2 (technical/summary), Layer 3 (financial/legal under NDA).
3. Every document included must be date-stamped and consistent with `KNOWN_LIMITATIONS.md`.
4. Do not alter a document to appear more complete than it is; use `❌ Missing` honestly.

## 4. Maintenance cadence

- Weekly while pre-revenue: update statuses and any new artefacts.
- Quarterly: full re-audit of status, re-run all test suites, refresh metrics from real data only.
