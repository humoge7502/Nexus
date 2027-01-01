# Nexus / Sagitta — Master Mission (autonomous engineering lane)

**Created:** 2027-01-01 (IST) · **Working copy:** `C:\Users\shubh\Nexus` (clone of `humoge7502/Nexus`)
**Companion files:** [`EXECUTION_TRACKER.md`](EXECUTION_TRACKER.md) (state of every task),
[`EXECUTION_LOG.md`](EXECUTION_LOG.md) (one entry per session, exact commands and results).

## Mission

Keep **Sagitta** (repo and code identity: *Nexus*) at a verifiably working state and
advance it. Every claim in this repository must be reproducible from a command run on a
named commit — first re-verify the documented baseline, then correct the documentation to
the measured truth, then close the owner-side open work and work down the post-beta
backlog in priority order.

`docs/SAGITTA_TRANSFORMATION_ENGINEERING_PLAN.md` (draft PR #26) is the planning input;
its **Phase 0 — Evidence refresh** is the first mission block. The post-beta backlog in
`docs/NEXUS_COMPREHENSIVE_ANALYSIS.md` §8 and the owner-facing gates in
`docs/LAUNCH_CHECKLIST.md` are the queue after it.

## Priority order

| Priority | Block | What it means |
|---|---|---|
| **P0** | Evidence refresh | Re-run every gate on a frozen commit: Android JVM unit tests, pure-JVM audit module tests, detekt, `runAudit`, backend `npm test`, scraper pytest, ML dataset reproducibility + training smoke. Reconcile `README.md` and the verification tables with measured numbers and dates. Record the baseline (commit, toolchain versions, commands, outcomes). |
| **P1** | Repo hygiene, owner-side open work | Draft PRs #25 and #26 (stale since Nov): rebase on master, verify, present for the owner's merge/close decision. Triage the Dependabot queue (npm + Gradle). |
| **P2** | Code-local backlog | Post-beta items that need no account, money or console: Paging 3 on long feeds, reduced-motion + contrast + TalkBack audit, i18n, portfolio export loop, and the code half of the observability items. |
| **P3** | Re-verify beyond JVM | Instrumentation/Compose UI suites on an emulator if this host supports one (`NexusApi35` AVD); macrobenchmark numbers are emulator baselines only. |

## Authority and boundaries

- **Evidence over prose.** A task is only `TESTED`/`VERIFIED` when a command in
  `EXECUTION_LOG.md` produced the result on the commit named in
  `EXECUTION_TRACKER.md`. Documented-but-not-rerun figures are marked
  `DOCUMENTED` — never reported as verified.
- **Owner-only blockers are recorded, not worked around.** Play Console registration
  (USD 25 + identity verification), Firebase Blaze billing, console-only App Check /
  Crashlytics / Firebase API-key restrictions, physical-device performance, legal/privacy
  sign-off for real cohort data. Never claim them done; never fake substitutes.
- **A concurrent agent owns `platform/`.** A second agent (Google Antigravity) is building
  a new `platform/` directory in this same working tree on its own mission ("Build the
  Sagitta shared backend foundation … without modifying any existing files"). This lane
  must **not** edit, stage, commit or delete anything under `platform/`, and must not pick
  that lane's work. If `platform/` disappears or is committed by the peer, that is the
  peer's business; re-check before touching anything near it.
- **One shared git index.** The peer and this lane share the checkout: stage **explicit
  paths only** — never `git add -A`, `git add .` or `git commit -a`. Commit promptly and
  verify `git ls-files` after any peer commit.
- **Approval boundary.** Pushing a verified work branch to `origin` is allowed (it is the
  recoverability guarantee). **Merging to `master`, closing/reopening PRs, marking drafts
  ready, changing settings, publishing anything** is an owner decision: prepare, verify,
  and ask.
- **Never fabricate.** If a tool, install or network call fails, record the failure and
  the alternative tried — never a plausible-looking substitute.

## Definition of done for a task

1. Change is committed on the lane branch with a clear message.
2. The relevant gate was run on that commit and its exact command + result is in
   `EXECUTION_LOG.md`.
3. `EXECUTION_TRACKER.md` row moved to its status with the commit and evidence.
4. Any doc that would otherwise now be wrong is updated in the same change.

## Session protocol

**Start of session:** read this file → `EXECUTION_TRACKER.md` → tail of
`EXECUTION_LOG.md` → `git status` / `git log -3` → confirm the previous session's claims
(spot-check its evidence) → resume at the highest-priority incomplete row.

**End of session:** commit work (explicit paths) → push the lane branch → update
`EXECUTION_TRACKER.md` and append to `EXECUTION_LOG.md` (date, commit, commands, results,
pending, next task) → confirm the repository is recoverable.

**Status vocabulary:** `NOT_STARTED` · `IN_PROGRESS` · `IMPLEMENTED` · `TESTED` ·
`VERIFIED` · `DOCUMENTED` (claim exists in docs, not re-run this lane) ·
`BLOCKED_OWNER` (needs the account owner's money/identity/console) · `DEFERRED`.
