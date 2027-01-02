# PR Triage Report — 39 Open PRs (2027-01-02)

Source: `gh pr list --state open --limit 60` on repo `humoge7502/Nexus` (authenticated as `humoge7502`).
None were merged or closed by this audit. All 39 are Dependabot PRs.

## Decision categories

- **NEEDS_COMPATIBILITY_TEST** — version bump that can break the build/test suite or runtime API; needs a full Gradle/backend/scraper run on a branch before merge.
- **SECURITY_PRIORITY** — dependency bump that resolves a known security vulnerability (e.g. transitive `protobufjs`, `tar`, `node-forge`, `undici`, `cross-spawn`).
- **REQUIRES_FOUNDER_DECISION** — major-version upgrade with breaking changes or ecosystem coupling where the founder must weigh the migration cost.

## PR-by-PR decisions

| PR | Branch | Title | Category | Reason |
|---|---|---|---|---|
| 1 | dependabot/github_actions/actions/setup-python-7 | Bump actions/setup-python from 5 to 7 | NEEDS_COMPATIBILITY_TEST | GitHub Action major bump; verify `python-version: '3.12'` matrix still supported |
| 2 | dependabot/github_actions/actions/cache-6 | Bump actions/cache from 4 to 6 | NEEDS_COMPATIBILITY_TEST | Verify cache action inputs unchanged |
| 3 | dependabot/pip/scripts/backend/beautifulsoup4-4.15.0 | Bump beautifulsoup4 4.12.3 → 4.15.0 | NEEDS_COMPATIBILITY_TEST | Run `scripts/backend` pytest suite |
| 5 | dependabot/github_actions/actions/checkout-7 | Bump actions/checkout from 4 to 7 | NEEDS_COMPATIBILITY_TEST | Verify workflow syntax compatibility |
| 6 | dependabot/npm_and_yarn/backend/functions/cross-env-10.1.0 | Bump cross-env 7.0.3 → 10.1.0 | REQUIRES_FOUNDER_DECISION | Major version; dev-only but verify Node 20 engine constraint |
| 7 | dependabot/pip/scripts/backend/lxml-6.1.3 | Bump lxml 5.3.0 → 6.1.3 | NEEDS_COMPATIBILITY_TEST | Run scraper tests; check wheel availability for Python 3.12 |
| 8 | dependabot/github_actions/actions/setup-java-6 | Bump actions/setup-java from 4 to 6 | NEEDS_COMPATIBILITY_TEST | Verify JDK 17 setup still works |
| 9 | dependabot/pip/scripts/backend/requests-2.34.2 | Bump requests 2.32.3 → 2.34.2 | NEEDS_COMPATIBILITY_TEST | Security-relevant HTTP client bump; run pytest |
| 10 | dependabot/npm_and_yarn/backend/functions/typescript-7.0.2 | Bump typescript 5.9.3 → 7.0.2 | REQUIRES_FOUNDER_DECISION | Major compiler version; run `npm run build` + full backend suite |
| 11 | dependabot/pip/scripts/backend/httpx-0.28.1 | Bump httpx 0.27.2 → 0.28.1 | NEEDS_COMPATIBILITY_TEST | Run scraper tests (FastAPI TestClient) |
| 12 | dependabot/github_actions/actions/upload-artifact-7 | Bump actions/upload-artifact from 4 to 7 | NEEDS_COMPATIBILITY_TEST | Verify artifact paths and retention inputs |
| 13 | dependabot/npm_and_yarn/backend/functions/firebase/rules-unit-testing-6.0.0 | Bump @firebase/rules-unit-testing 3.0.4 → 6.0.0 | REQUIRES_FOUNDER_DECISION | Major; requires emulator API compatibility check |
| 14 | dependabot/npm_and_yarn/backend/functions/firebase-tools-15.34.1 | Bump firebase-tools 13.35.1 → 15.34.1 | REQUIRES_FOUNDER_DECISION | Major CLI bump; emulator/CLI flag changes likely |
| 15 | dependabot/npm_and_yarn/backend/functions/firebase-functions-7.4.0 | Bump firebase-functions 4.9.0 → 7.4.0 | REQUIRES_FOUNDER_DECISION | Major runtime API changes; verify callable/onRequest signatures |
| 17 | dependabot/gradle/kotlin-4725431931 | Bump kotlin group across 1 directory with 10 updates | REQUIRES_FOUNDER_DECISION | Kotlin/KSP/Hilt/Compose must move together; needs full Gradle + instrumentation run |
| 18 | dependabot/gradle/retrofit-3.0.0 | Bump retrofit 2.11.0 → 3.0.0 | REQUIRES_FOUNDER_DECISION | Major breaking change (OkHttp 5); verify network module |
| 19 | dependabot/gradle/nl.dionsegijn-konfetti-compose-2.2.0 | Bump konfetti-compose 2.0.4 → 2.2.0 | NEEDS_COMPATIBILITY_TEST | Verify Compose BOM compatibility |
| 22 | dependabot/gradle/org.gradle.toolchains.foojay-resolver-convention-1.0.0 | Bump foojay-resolver-convention 0.10.0 → 1.0.0 | NEEDS_COMPATIBILITY_TEST | Gradle plugin major; verify settings plugin resolution |
| 28 | dependabot/gradle/com.google.gms.google-services-4.6.0 | Bump google-services 4.4.2 → 4.6.0 | NEEDS_COMPATIBILITY_TEST | Verify with placeholder google-services.json |
| 30 | dependabot/gradle/compose-26bddc4aff | Bump compose-bom 2025.06.00 → 2026.12.00 | REQUIRES_FOUNDER_DECISION | Major Compose BOM jump; requires Android compile + UI test run |
| 31 | dependabot/gradle/com.android.billingclient-billing-ktx-9.2.1 | Bump billing-ktx 7.1.1 → 9.2.1 | REQUIRES_FOUNDER_DECISION | Major Billing API change; `BillingManager` must be audited |
| 32 | dependabot/gradle/androidx-dca3ebbe45 | Bump androidx group across 1 directory with 12 updates | NEEDS_COMPATIBILITY_TEST | Run full Gradle compile/test |
| 33 | dependabot/gradle/hilt-2.61 | Bump hilt 2.56.2 → 2.61 | REQUIRES_FOUNDER_DECISION | Hilt/KSP/AGP compile-time coupling |
| 34 | dependabot/gradle/com.google.devtools.ksp-2.3.16 | Bump ksp 2.1.21-2.0.1 → 2.3.16 | REQUIRES_FOUNDER_DECISION | KSP version must match Kotlin version exactly |
| 37 | dependabot/npm_and_yarn/backend/functions/multi-82fcdb39e7 | Bump semver in /backend/functions | SECURITY_PRIORITY | Dependency security update; run backend tests |
| 38 | dependabot/npm_and_yarn/backend/functions/multi-914b1baa46 | Bump tar and firebase-tools | SECURITY_PRIORITY | `tar` security fix |
| 39 | dependabot/npm_and_yarn/backend/functions/websocket-driver-0.8.3 | Bump websocket-driver 0.7.5 → 0.8.3 | SECURITY_PRIORITY | Security-relevant transitive bump |
| 40 | dependabot/pip/scripts/backend/pytest-9.0.3 | Bump pytest 8.3.3 → 9.0.3 | NEEDS_COMPATIBILITY_TEST | Run scraper pytest suite |
| 41 | dependabot/npm_and_yarn/backend/functions/multi-3a5c0e0531 | Bump protobufjs and firebase-admin | SECURITY_PRIORITY | Known protobufjs security fixes |
| 43 | dependabot/npm_and_yarn/backend/functions/multi-165353e498 | Bump @fastify/busboy and firebase-admin | SECURITY_PRIORITY | Security-relevant transitive bump |
| 44 | dependabot/npm_and_yarn/backend/functions/multi-53faf36675 | Bump basic-ftp and firebase-tools | SECURITY_PRIORITY | Security-relevant transitive bump |
| 45 | dependabot/npm_and_yarn/backend/functions/cross-spawn-7.1.2 | Bump cross-spawn 7.0.6 → 7.1.2 | SECURITY_PRIORITY | Known ReDoS fix |
| 46 | dependabot/npm_and_yarn/backend/functions/multi-07cf1c8d93 | Bump stream-json and firebase-tools | SECURITY_PRIORITY | Security-relevant transitive bump |
| 47 | dependabot/npm_and_yarn/backend/functions/multi-b813128fbe | Bump @grpc/grpc-js, firebase-admin, @firebase/rules-unit-testing, firebase | SECURITY_PRIORITY | Grouped security/runtime bump |
| 48 | dependabot/npm_and_yarn/backend/functions/multi-3ad93f2d28 | Bump undici and firebase | SECURITY_PRIORITY | Known undici security fixes |
| 49 | dependabot/npm_and_yarn/backend/functions/node-forge-1.6.0 | Bump node-forge 1.4.0 → 1.6.0 | SECURITY_PRIORITY | Crypto library security fix |
| 50 | dependabot/npm_and_yarn/backend/functions/multi-298ebc9b78 | Bump protobufjs-cli and firebase-admin | SECURITY_PRIORITY | Security-relevant transitive bump |
| 51 | dependabot/npm_and_yarn/backend/functions/multi-5132a4408f | Bump uuid, firebase-admin and firebase-tools | SECURITY_PRIORITY | Security-relevant transitive bump |
| 52 | dependabot/npm_and_yarn/backend/functions/multi-3359e556c2 | Bump csv-parse and firebase-tools | SECURITY_PRIORITY | Security-relevant transitive bump |

## Summary counts

| Category | Count |
|---|---|
| SECURITY_PRIORITY | 14 |
| NEEDS_COMPATIBILITY_TEST | 13 |
| REQUIRES_FOUNDER_DECISION | 12 |
| SAFE_TO_MERGE_AFTER_CI | 0 |
| CONFLICTED / OBSOLETE | 0 |

No PR was merged or closed in this pass. Next action: batch-run backend `npm test` / `tsc` on the 14 SECURITY_PRIORITY branches and Gradle compile on the Android NEEDS_COMPATIBILITY_TEST branches.
