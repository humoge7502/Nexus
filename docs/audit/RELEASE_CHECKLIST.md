# Release Checklist — 2027-01-02

## Code & CI
- [x] Platform tests — 32/32 pass
- [x] Backend tests — 35/35 pass
- [x] Scraper tests — 9/9 pass
- [x] Web tests — 24/24 pass
- [x] Feed pipeline tests — 24/24 pass
- [x] Gradle JVM + audit tests — 65 suites / 437 tests / 0 fail
- [x] detekt exit 0
- [ ] CI green on pushed branch — partially verified only (push succeeded; full workflow not re-run this session)
- [ ] `gitleaks` allowlist + CI gate (E-08)
- [ ] `bandit` wired into scraper CI job (E-07)

## Android
- [x] JVM unit tests pass
- [ ] Instrumentation (`connectedDebugAndroidTest`) — not run
- [ ] Macrobenchmark / baseline profile on device — not run
- [ ] Signed release APK with owner keystore — BLOCKED_OWNER
- [ ] Play Console upload — BLOCKED_OWNER

## Backend / Workers
- [x] TypeScript build + tests pass
- [x] AI allowlist parity test
- [x] Server-side quota on Worker proxy/stream/deep-research (per-isolate)
- [ ] Firebase emulator rules + callable suites — not run here
- [ ] Firebase Blaze deploy — BLOCKED_OWNER
- [ ] Worker deploy (Wrangler) — not run

## Platform & Web
- [x] Platform security hardening (CORS, CSP, body cap, login backoff, consent redaction, 501 email)
- [x] Firebase→platform token exchange + tests
- [x] Opportunity dedupe endpoint + tests
- [ ] Browser E2E / accessibility pass — not done
- [ ] Payment provider live adapter — BLOCKED_OWNER

## Docs & Governance
- [x] `docs/audit/BASELINE.md`, gap analyses, `MASTER_EXECUTION_PLAN.md`
- [x] `FINAL_AUDIT.md`, `REMEDIATION_REPORT.md`, `SECURITY_VALIDATION.md`, `PRODUCTION_READINESS.md`, `KNOWN_LIMITATIONS.md`, `RELEASE_CHECKLIST.md`
- [ ] README / DEPLOYMENT.md reconciled against current code (E-04/E-05)
- [ ] 39 PR triage report — BLOCKED_OWNER (`gh` auth)
- [ ] MIT licence decision — BLOCKED_OWNER
- [ ] Merge `audit/baseline-2027-01-02` → `master` — BLOCKED_OWNER

**Verdict:** NOT RELEASE-READY (owner-gated items and unrun device/emulator/browser gates remain).
