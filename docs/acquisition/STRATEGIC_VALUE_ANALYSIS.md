# Strategic Value Analysis

**Status:** Internal working analysis. No valuation is asserted or implied; no buyer has expressed interest. All value claims are conditional on verification and future execution.

## 1. What a buyer would actually be buying

| Asset class | Current state | Transferable? | Notes |
|---|---|---|---|
| Codebase (Android, platform, web, ML scripts) | Exists, tested (436 JVM / 19 platform / 24 web — repo & session runs) | **Yes, but non-exclusively** — MIT licence grants everyone the same rights | See `IP_OWNERSHIP_AUDIT.md`. Cannot claim exclusive code ownership. |
| Brand ("Sagitta") | Dormant/unregistered as far as this repo shows | Needs trademark search/assignment | No registered trademark evidence in repo (L20/L21 naming split) |
| Data (student outcomes, evidence) | **None real.** Synthetic dataset only (24k rows, provenance `synthetic_v1`) | Future only, with consent | Real data is the scarce asset; consent + deletion constraints travel with it |
| Customer contracts / revenue | None | No | ₹0 MRR; no live billing |
| Institution / employer relationships | None | No | Founder outreach only |
| Team | Single founder (plus historical contributors in git) | Talent component possible | Repo git history shows multiple author identities and one human contributor outside founder alias (verify) |
| Product discovery & design assets | Design system, 24 feature modules, audit tooling, documentation | Yes, same MIT caveat | Quality is a differentiator only if genuinely validated |
| Operational knowledge | This doc set, CRM design, analytics definitions | Yes | Low transfer pricing alone |

## 2. Value drivers ranked by realistic weight

| Rank | Driver | Why it matters to an acquirer | Current status | Gap to close |
|---|---|---|---|---|
| 1 | Paying customers + retention (NRR) | Multiples are applied to ARR; zero ARR = zero multiple | ₹0 | Live billing, paid pilots, renewals |
| 2 | Real outcome data with consent | Proprietary, defensible, needed for ML credibility | Synthetic only | Authorised cohort ≥ 1,500 labelled students; consent/DPDP review |
| 3 | Distribution (campus or employer) | Contracted access is hard to copy | None | Paid campuses/employers |
| 4 | Exclusive IP positions | Brand, trademarks, proprietary model weights trained on real data | Blocked by MIT for code; model is reproducible from synthetic data | Legal strategy + real-data model |
| 5 | Product/engineering quality | Reduces integration cost and risk | High relative to stage (tests, docs, small surface) | Production hardening, backups, CI coverage of platform/web |
| 6 | Team | Founder/engineers can transfer knowledge | 1 founder | Key-person risk documented; consider contractor documentation |

## 3. Synergy theses (hypothetical, per buyer category)

| Category | Synergy | Cost to integrate | Risk |
|---|---|---|---|
| EdTech | Feed student funnel into courses; placement outcomes as marketing proof | Medium: SSO, brand, consent | Brand trust |
| Recruitment | Add verified early-career supply + campus relationships | Medium–high: API, job data merge | Competitive conflict |
| Assessment | Use evidence pipeline as assessment distribution | High: psychometric validation, licensing | Model cannot be marketed as validated |
| Workforce intelligence | Aggregate cohort skill gaps | High: data volume & anonymisation | Consent scope, small N |
| HR tech | Campus hiring shortlist/outcome loop inside ATS | Medium: ATS API, SSO | Enterprise procurement |
| LMS | Placement-readiness add-on for campus deals | Medium | Weak bundling economics |

## 4. Value-risk register

| Risk | Severity | Mitigation |
|---|---|---|
| MIT licence destroys code exclusivity | **Critical** | Legal review; documented decisions (see IP audit). Build moat in brand/data/contracts, not code |
| Zero revenue → buyer value anchored low | High | Paid pilots before any conversation |
| Synthetic ML metrics could be misrepresented | High | Mandatory disclosure everywhere (`FORECAST_DISCLOSURE`) |
| Key-person single founder | Medium | Documented runbooks (this doc set), clean git, and documented deployment |
| Uncommitted `platform/` and `web/` in git (L23) | Medium-High | Commit them before due diligence; verify clean checkout builds |
| Privacy law exposure (DPDP, GDPR) | Medium | Consent records exist; legal review needed |
| Contributor assignment ambiguity | Medium | Verify all git authors / contributors and get written waivers |

## 5. Indicative readiness score (self-assessment, not a valuation)

| Dimension | Score /5 | Evidence |
|---|---|---|
| Product completeness | 4 | Android app, platform, web, documentation, tests green |
| Commercial validation | 0 | No customers, revenue, or pilots |
| Data moat | 0.5 | Synthetic dataset only; schema/pipeline ready |
| Legal/IP cleanliness | 1 | MIT licence, unverified contributor assignment, no trademark |
| Security/ops readiness | 2.5 | Good controls, missing backups/CORS/rate-limit persistence/SSO |
| **Total** | **1.6 / 5** | Pre-revenue, early acquirable *only* for strategic/team reasons |

## 6. Conclusion

Sagitta is currently a **well-engineered pre-revenue prototype with strong documentation and a clear intellectual model**, not an acquisition-ready company. The honest path to maximising eventual value under 100% founder ownership is: paid pilots → real authorised outcomes → model validation → clean IP/brand → disciplined costs. Any acquisition conversation before those gates should be treated as exploratory only.
