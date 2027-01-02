# Performance Report — 2027-01-02

## Scope actually measured

No capacity, load, latency, memory or worker-throughput benchmarks were executed in this session. The numbers below are **test-suite durations** observed locally on a Windows host (PowerShell, Node 26.15.1, Python 3.12, JDK 21), not production capacity figures.

| Suite | Command | Observed duration |
|---|---|---|
| Platform (32 tests incl. HTTP server spin-up) | `cd platform && npm test` | ~50–66 s total process time, individual tests 10–350 ms |
| Backend functions (35 tests) | `cd backend/functions && npm test` | ~9–12 s |
| Web (24 tests) | `cd web && npm test` | ~6–11 s |
| Feed pipeline (24 tests) | `cd feed-pipeline && node --test` | ~4–8 s |
| Scraper (9 tests) | `cd scripts/backend && python -m pytest -q` | ~0.7–44 s (varies with network/cache) |
| Gradle JVM + audit (65 suites / 437 tests) | `./gradlew.bat testDebugUnitTest :audit-core:test …` | ~9m 23s (cold/up-to-date mix) |

## What is NOT measured (and must not be claimed)

- Events/sec ingestion throughput, p50/p95/p99 latency, memory/CPU under load, queue depth, worker throughput, graph traversal benchmarks, certificate generation throughput, verification throughput.
- Android macrobenchmark / baseline-profile TTID or scroll metrics on a device (README claims exist from prior work; not re-run here).
- No production or staging deployment exists.

## Honest conclusion

This report records only local test-suite timings. Capacity claims are unsupported until a reproducible load harness is built and run, as planned under the mission's performance workstream.
