# Local audit pass — 2027-01-02 (change range `2976cf0..3b8d330`)

Startup-lifecycle **Audit** phase for the Nexus/Sagitta lane: static scanners on the
day's change range, one High fixed, then two fresh-context reviewers (security +
correctness) who did not write the code.

## Scope

`git log --name-only 2976cf0..3b8d330` — the merged PRs #53 (test fixes + docs),
#25 (home masthead), #54 (seven-file refactor) — plus PR #55
(`scripts/backend/main.py`).

## Static scans

| Scan | Command | Result |
|---|---|---|
| gitleaks | `gitleaks git . --redact --no-banner --log-opts "2976cf0..HEAD"` | 5 commits, ~152 KB scanned, **no leaks** |
| semgrep (Kotlin) | `semgrep scan --config p/kotlin --quiet <app,core/designsystem,feature/{home,growth,achievements,explore,profile}>` | **0 findings** (9 rules; 18 files in the spot-check run) |
| bandit | `bandit -r scripts/backend -q -f txt` | **1 High, 27 Low** |

### The one High — fixed

`B324: hashlib` — `scripts/backend/main.py:148` (`stable_id`) used `hashlib.sha1`.
The digest is a dedupe fingerprint for opportunity ids (`internship_<24 hex>`),
not a security primitive. Fix: pass `usedforsecurity=False` (digest unchanged, so
existing ids stay stable). Verified: `pytest -q scripts/backend` → 9 passed
(incl. `test_stable_id_is_deterministic_and_bounded`), bandit High → **0**.
PR #55 (`fix/bandit-sha1-stable-id`, head `dab242b`).

### Residual (accepted)

- 27 × `B101 assert_used` — all in `scripts/backend/test_main.py`; asserts in
  tests are expected.
- Trivy not run (dependency-CVE scan not requested; needs the vulnerability DB).
- Whole-repo coverage beyond the range is already in CI: `gitleaks-action` on
  push, detekt, the 8-phase production audit, `Secret Scan` job.

## Independent reviewers (fresh context, read-only)

Two `delegate_task` children, neither of which wrote the code, reviewed the same
file list and returned strict JSON `{findings: [...]}`:

| Reviewer | Focus | Result |
|---|---|---|
| Security | auth/token/PII exposure, deep links, crypto, secrets, url handling in the changed files | `{"findings": []}` |
| Correctness | move integrity of #54 (same package, private→internal), test fixes not weakened, masthead, digest unchanged | `{"findings": []}` |

No cited `file:line` to confirm — both empties are the result, not a failure.

## Concurrency note (shared worktree)

While this pass ran, the peer Antigravity agent's commit `2afaa8f` (platform/, web/,
docs) landed as the parent of the bandit commit on `fix/bandit-sha1-stable-id`
because both agents share one working tree. PR #55 was rebased to a single commit
over `master` (`dab242b`) from a separate `git worktree` and force-pushed with
`--force-with-lease` against the old head `2b8f43e`; the peer's own branch
`feat/sagitta-platform-web-expansion` (`a8a181f`) was left untouched.
