# Known Limitations — 2027-01-02

Consolidated from `docs/audit/BASELINE.md`, `SECURITY_VALIDATION.md`, and the remediation cycle.

## Verified-but-limited

- Deployment/tests are local-host only (Windows, PowerShell, Java 21, Node 26, Python 3.12). No GitHub Actions run was executed on the audit branch this session.
- `gitleaks` reports 2 false positives (`Navigation.kt:29`, `TokenCipherTest.kt:14`) with no allowlist yet (E-08).
- `platform` uses SQLite single-file persistence; no PostgreSQL/backup/retention job (E-34).
- In-memory per-email login backoff; durable limiter table added but single-process.
- Worker AI quota is per-isolate; not global until KV/Durable Object binding exists.
- ML model trained on synthetic cohort only (`provenance: synthetic_v1`); not validated on real outcomes.
- Web app not browser-verified for DOM/visual/a11y (only static HTML/route-contract/in-process tests).
- Android instrumentation, macrobenchmark, Firebase emulator suites not executed here.
- 39 Dependabot PRs untriaged (`gh` auth expired).
- MIT licence prevents exclusive IP claims without consent of all copyright holders.

## Process notes

- `docs/EXECUTION_TRACKER.md` carries unrelated uncommitted peer edits and was left untouched.
- The `/teamwork` run remains awaiting founder approval of the draft prompt; work proceeded under `/boost` delegation on the isolated audit branch instead.
