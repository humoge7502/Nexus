# Blockers

**Created:** 2027-01-02 · **Baseline:** `docs/audit/BASELINE.md`
Two kinds only: **owner-gated** (money/identity/console — cannot be done by an agent) and **non-owner** (a real technical obstacle on this host or in the git state). Nothing here is a placeholder for work that could simply be done.

## Owner-gated

| ID | Blocker | Blocks | Exact owner action | Evidence in repo |
|---|---|---|---|---|
| O-01 | Google Play Console registration — USD 25 one-time fee + identity verification | store distribution of `app-release.aab`; Play-signed SHA fingerprints | register account, create app `com.nexus.app`, upload AAB to internal testing | `docs/LAUNCH_CHECKLIST.md` Step 4 |
| O-02 | Firebase Blaze billing | Firebase Functions deploy, `functions:secrets:set`, stronger per-user Firestore quota | add a payment method to project `nexus-app-6acc7` | `docs/LAUNCH_CHECKLIST.md` Step 2 (AI path already Blaze-free via the Worker) |
| O-03 | Firebase / Google Cloud console access | App Check (Play Integrity), Crashlytics enablement, Firebase API-key restriction by package + SHA-256 | enable the three services; paste the App Signing + upload + debug fingerprints | `SECURITY.md` residual risks 3–4; `docs/audit/SECURITY_GAP_ANALYSIS.md` S-08 |
| O-04 | Payment provider + email provider credentials (Razorpay/Stripe, SMTP/SES) | live checkout, invoices with tax, verify-email, password reset | create accounts, provide keys via environment | `platform/src/billing.mjs:22`; `platform/src/server.mjs:63-64` |
| O-05 | Real labelled placement outcomes + legal/privacy sign-off | retraining the readiness model on real data; any predictive marketing claim | recruit consented cohort, approve DPIA | `ml/placement_readiness/artifacts/metrics.json` `provenance: synthetic_v1` |
| O-06 | MIT → exclusive licence decision | any acquisition/valuation narrative claiming exclusivity | obtain consent of all copyright holders or relicense | `LICENSE`; `docs/acquisition/IP_OWNERSHIP_AUDIT.md` |
| O-07 | Merge decision for `feat/sagitta-platform-web-expansion` (6 ahead / 4 behind `master`) and triage of **39 open Dependabot PRs** | CI runs for this branch's head; the `hashFiles`-guarded `platform`/`web` jobs | approve a PR and resolve/close the Dependabot queue | `gh pr list` → 39, all Dependabot |
| O-08 | Physical Android device + TalkBack pass | physical-device performance budget; accessibility sign-off | provide hardware | `docs/audit/TESTING_GAP_ANALYSIS.md` T-05, T-07 |

## Non-owner (technical, in-repo)

| ID | Blocker | Detail | Unblock |
|---|---|---|---|
| B-01 | detekt is RED on `eb16044` | 3 issues from commit `495b2e0` (`AIChatViewModel.kt:73,196`, `SystemPromptBuilder.kt:59`) | E-01 |
| B-02 | `backend/functions/test/research.test.js` fails and is not in `scripts.test` | `4 !== 2` on `validateSources` | E-02 |
| B-03 | No Android emulator/AVD on this host | `connectedDebugAndroidTest`, macrobenchmark, `assembleRelease` cannot run locally | CI job `Instrumentation Tests (API 35)` (needs a PR) or install an AVD |
| B-04 | No signing keystore in the clone | release APK/AAB not reproducible locally; `docs/KNOWN_LIMITATIONS.md` L9 | owner-held `nexus-upload-key.jks` or a throwaway debug keystore for build-only checks |
| B-05 | `app/google-services.json` is a placeholder (`YOUR_PROJECT_ID`) and untracked | Firebase-dependent code paths cannot be exercised end-to-end from this clone | O-03 (real project config) |
| B-06 | `sklearn` not installed | ML retrain and the training smoke cannot be reproduced locally (dataset regeneration does not need it) | `pip install numpy scikit-learn` in a venv |
| B-07 | Gradle wrapper cannot download its distribution on this host (10 s connect timeout) | must use `C:\Users\shubh\tools\gradle-8.14.3\bin\gradle.bat` | fix proxy/DNS, or keep the side-loaded Gradle |
| B-08 | Shared working tree with a peer lane | `docs/EXECUTION_TRACKER.md` carries **uncommitted peer edits**; `stash@{0}` ("peer-master-docs-edits") is unreviewed; the branch deletes `docs/AUDIT_2027-01-02_LOCAL_SCANS_AND_REVIEW.md` which `master` has | never stage peer paths; never re-delete that doc on merge; leave the stash intact |
| B-09 | Branch is 4 commits behind `master` (`939b240`, `9da690d`, `dc7d972`, `14fd1c0`) | this branch's `README.md` / tracker rows revert four `master` facts | merge `master` in before any PR (E-05) |
| B-10 | `platform/` and `web/` are undeployed and unverified in a browser | CI is green (run `53258337107`); no hosting, no DOM test | hosting account (O-04-adjacent) + E-21 |
| B-11 | `bandit -r scripts/backend` exits 1 on this branch (1 High B324, `scripts/backend/main.py:148`) while `master` already fixed it in `939b240` | same branch divergence as B-09; **measured 2027-01-02 in the review pass** | merge `master` (E-05) + E-07 |
| B-12 | `gitleaks detect --no-git` exits 1 with 2 false positives (`Navigation.kt:29`, `TokenCipherTest.kt:14`) | no `.gitleaks.toml` allowlist exists | E-08 |
| B-13 | `gh` CLI is unauthenticated on this host (`bad_refresh_token`) | PR / issue / CI-run counts cannot be re-queried; the 39-PR figure rests on the first pass plus 39 `dependabot/*` remote branches | `gh auth login` |
