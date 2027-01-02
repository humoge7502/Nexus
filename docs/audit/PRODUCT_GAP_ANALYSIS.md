# Product Gap Analysis

**Baseline:** `docs/audit/BASELINE.md` · branch `feat/sagitta-platform-web-expansion` @ `eb16044` · 2027-01-02.
**Sources reconciled:** `docs/PRODUCT_REQUIREMENTS.md`, `docs/ACCEPTANCE_CRITERIA.md`, `docs/NEXUS_COMPREHENSIVE_ANALYSIS.md`, `docs/SAGITTA_TRANSFORMATION_ENGINEERING_PLAN.md`, `docs/LAUNCH_CHECKLIST.md`, `docs/BUSINESS_MODEL.md`, `docs/DESIGN_DIRECTION.md`, plus direct source inspection.

---

## 1. What actually exists and is reachable by a user

| Surface | Status | Evidence |
|---|---|---|
| Android app (Sagitta) | Code-complete for the student journey; JVM 437/65 green; on-device suites green on CI (`53195920706`); release APK published at `v1.0.0` (per `LAUNCH_CHECKLIST.md`) | `README.md:158-176`, this session's JVM run |
| AI coach (Blaze-free Worker) | Deployed (`sagitta-ai.workers.dev` per `LAUNCH_CHECKLIST.md` Step 3); server quota now per-isolate 40/day (`sagitta-ai/src/index.ts:56-72`) | source + doc |
| Opportunity feed | Live: `feed/opportunities.json` refreshed by cron every 6 h; last refresh `2027-01-01T06:41:19Z`, 23 internships / 53 hackathons (`feed/meta.json`) | file |
| `platform/` API | Runs locally only (`node platform/src/server.mjs`, port 8787); 22/22 tests; **not deployed** | `docs/KNOWN_LIMITATIONS.md` L6 |
| `web/` sites + 4 consoles | Static, served locally only; **24/24** tests (3 files: static-HTML audit, route contract, in-process E2E); no browser verification | `web/tests/` |
| Payments | Plan catalog + stub checkout; `checkout.<provider>.example` URLs; no provider keys | `platform/src/billing.mjs:22` |
| Email | verify/reset are `{queued:true}` no-ops | `platform/src/server.mjs:63-64` |

---

## P-01 — The "three-sided Sagitta" B2B product cannot be operated end-to-end
- **Severity:** Critical (for revenue)
- **Evidence:** `platform/src/billing.mjs:22` placeholder checkout URLs; `platform/src/server.mjs:63-64` email stubs; no SSO; no PDF report (`docs/ACCEPTANCE_CRITERIA.md` B4, B5, C5, I3, I4 all `NOT MET`); no employer onboarding UI for manual verification.
- **Root cause:** deliberate — external credentials and counsel not obtained.
- **Proposed fix (code half):** implement a provider adapter interface with Razorpay as the first concrete class, reading `RAZORPAY_KEY_ID`/`SECRET` and failing closed with a 503 and a UI banner when unset; build the report as JSON → CSV now (no new dependency) and leave PDF as a later step.
- **Regression test:** unset keys → 503 with `code: 'BILLING_NOT_CONFIGURED'`; set dummy keys → signed webhook accepted (existing `billing.mjs:38-59` path).
- **Owner:** owner (accounts) + platform.
- **Dependencies:** Razorpay/Stripe account, SMTP/SES credentials.

## P-02 — Android and web students are two different products with no shared account
- **Severity:** Critical
- **Evidence:** see `ARCHITECTURE_GAP_ANALYSIS.md` A-01/A-02. A student who installs the Android app has Firestore data; a student who signs up on `web/student` has SQLite data; neither can log in to the other.
- **Impact:** the student web console is not usable as a companion to the app; an institution's cohort cannot see app users.
- **Proposed fix:** the identity bridge (A-01) is the prerequisite for every cross-surface funnel: install → web signup → cohort analytics.
- **Regression test:** end-to-end: Firebase token exchange → `platform` session → `/api/evidence` returns the student's records.
- **Owner:** platform + Android.
- **Dependencies:** A-01.

## P-03 — Readiness ML is synthetic and must never be marketed as predictive
- **Severity:** High
- **Evidence:** `ml/placement_readiness/artifacts/metrics.json` `provenance: synthetic_v1`; 24,000 synthetic rows; `docs/PRODUCT_REQUIREMENTS.md` §5 non-goal; `platform/src/forecast.mjs` discloses non-predictive.
- **Status:** correct as built; the gap is that **no real labelled outcome exists** to retrain on (`docs/MASTER_IMPLEMENTATION_TRACKER.md` CM-07 `BLOCKED BY EXTERNAL DEPENDENCY`).
- **Proposed fix:** add an opt-in outcome-capture flow in both Android and `platform/` (already a table: `outcomes` / `hiring_outcomes`) and a minimum-cohort gate before any retrain.
- **Regression test:** `outcomes` write path + a `provenance` assertion test in `platform/test/forecast.test.mjs`.
- **Owner:** product + platform.
- **Dependencies:** real users + consent review.

## P-04 — Pricing copy has an unresolved conflict with the business model
- **Severity:** Medium
- **Evidence:** `docs/PRODUCT_REQUIREMENTS.md` §4 explicitly records: `docs/BUSINESS_MODEL.md` says "Students never pay to see or apply to an opportunity", while `platform/config/pricing.json` has 4 paid student tiers. The PRD says the distinction must be stated on the pricing page — **it is not** (grep `web/public/pricing.html` has no such line).
- **Proposed fix:** add one line to `web/public/pricing.html` and to the `render.js` fallback (e.g. "Free for every opportunity. Plus unlocks readiness depth and AI."), and mirror the sentence in `web/shared/render.js:41-49`.
- **Regression test:** `web/tests/web.test.mjs` — assert the pricing page contains the sentence.
- **Owner:** web/docs.
- **Dependencies:** none.

## P-05 — Pricing fallback mirror is complete but the docs say it is 8/11
- **Severity:** Medium (docs)
- **Evidence:** `web/shared/render.js:2-20` contains all 11 plans (4+3+4) matching `platform/config/pricing.json` (`student=4 inst=3 emp=4`). `docs/ACCEPTANCE_CRITERIA.md` H2, `docs/MASTER_IMPLEMENTATION_PLAN.md` P2-6, `docs/MASTER_IMPLEMENTATION_TRACKER.md` W-06 and `docs/IMPLEMENTATION_GAP_ANALYSIS.md` G9 all say 8/11.
- **Fix:** update the four docs to "11/11 present; mirror is a static duplicate, keep it in sync" and add a test that compares the two sets.
- **Regression test:** `web/tests/web.test.mjs` — flatten the fallback keys and deep-equal against `pricing.json` plan ids.
- **Owner:** web/docs.
- **Dependencies:** none.

## P-06 — Design direction: verified in code, unverified on device
- **Severity:** Medium
- **Evidence:** tokens/components live in `core/designsystem` per `docs/DESIGN_SYSTEM.md`; reduced-motion contract enforced in `NexusAnimation`/`LocalReducedMotion`; `allowBackup=false`; the "audit 2026-11-08" accessibility sweep is a doc claim. No device run this session → TalkBack, 200 % font scale, contrast and reduced motion are `DOCUMENTED`, not re-verified (`docs/ACCEPTANCE_CRITERIA.md` has no accessibility row).
- **Proposed fix:** add an accessibility acceptance section to `docs/ACCEPTANCE_CRITERIA.md` with per-screen rows and owner sign-off, filled only from a device pass.
- **Regression test:** one Compose UI test per sampled screen asserting `contentDescription` on every chart + 48dp minimum (`AccessibilityDefaults.MIN_TOUCH_TARGET_DP`).
- **Owner:** Android UX.
- **Dependencies:** device/emulator run.

## P-07 — Brand split (Nexus vs Sagitta) remains open by design
- **Severity:** Low
- **Evidence:** `README.md:3` states the rule; `settings.gradle.kts:18` `rootProject.name = "Nexus"`; package `com.nexus.app`; new code uses `sagitta-*`. `docs/MASTER_SYSTEM_AUDIT.md` §5 counts 2,607 Nexus vs 29 Sagitta in Kotlin.
- **Status:** accepted — do not mass-rename. The only user-visible inconsistency found in this pass is the home masthead label, already fixed in `5d6c420`.
- **Proposed fix:** none beyond documenting the mapping in `docs/MASTER_ARCHITECTURE.md` §5 (present).
- **Owner:** product. **Dependencies:** none.

## P-08 — The opportunity feed is real but small, and freshness is not user-visible beyond 48 h / 7 d
- **Severity:** Medium
- **Evidence:** `feed/meta.json` — 23 internships, 53 hackathons, `generatedAt 2027-01-01T06:41:19Z`. That is ~30 h before the audit clock, which looks like a missed 6 h cron but is not: `feed-refresh.yml` only commits when the feed content changes ("Feed unchanged; nothing to publish"), so `generatedAt` legitimately lags. **Correction to an earlier draft of this document:** the freshness band is already computed from per-item `verifiedAt`, not from `meta.generatedAt` — `feature/home/.../HomeScreen.kt:217-220` takes `todayOpportunities.mapNotNull { it.verifiedAt }.maxOrNull()` and passes it to `VerificationPolicy.stateOf`; bands are 48 h stale / 7 d expired (`core/domain/.../VerificationState.kt:40-51`, matching `docs/DESIGN_DIRECTION.md:231-232`). What is actually missing is a test, not an implementation change.
- **Proposed fix:** add `VerificationPolicy` boundary tests (3-day-old to STALE, 8-day-old to EXPIRED). No production code change.
- **Regression test:** JVM unit test on the pure `VerificationPolicy` object, not a Compose test.
- **Owner:** home feature.
- **Dependencies:** none.

## P-09 — Investor/acquisition material conflicts with the licence
- **Severity:** High (for any deal narrative)
- **Evidence:** `LICENSE` is MIT; `docs/acquisition/IP_OWNERSHIP_AUDIT.md` records it; `docs/MASTER_IMPLEMENTATION_TRACKER.md` CM-04 `BLOCKED BY EXTERNAL DEPENDENCY` (needs all copyright holders).
- **Fix:** either relicense (needs consent) or state MIT plainly in every investor doc; do not claim exclusivity.
- **Owner:** owner. **Dependencies:** copyright holders.

---

## Roll-up

| Severity | Count | IDs |
|---|---|---|
| Critical | 2 | P-01, P-02 |
| High | 2 | P-03, P-09 |
| Medium | 4 | P-04, P-05, P-06, P-08 |
| Low | 1 | P-07 |

(`platform/` + `web/` being undeployed is captured once as B-10 in `BLOCKERS.md`; an earlier draft of this roll-up counted it as an untracked third High.)

## What is genuinely shippable today
The Android app (signed release published, live AI Worker, live feed) and the `platform/` + `web/` demo (local only). The commercial loop (pay, email, SSO, deploy, real cohort data) is blocked on owner accounts, money and counsel — not on code.

## Smallest code-local product fixes, in order
1. P-05 + P-04 — make the docs and the pricing page agree; both are one commit and one test.
2. P-08 — add the missing `VerificationPolicy` boundary test (implementation already correct).
3. P-01 code half — provider adapter that fails closed with a visible banner.
4. P-02 — identity bridge (shared prerequisite with architecture A-01).
