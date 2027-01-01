# Sagitta — AI & ML Governance

> No live model provider is configured in this repository. All AI features fail closed or fall back to a deterministic offline coach. Nothing in this document claims validated real-world placement accuracy.

## 1. AI feature registry

| Feature | Where | Intended use | Model / config | Prompt version | Output schema | Safety controls | Failure / fallback | Cost & latency controls |
|---|---|---|---|---|---|---|---|---|
| `POST /api/ai/chat` (platform) | `platform/src/server.mjs`, `platform/src/ai-governance.mjs` | Student career coaching over own authorised readiness/evidence context | Deterministic `offline-coach` (no external call) | `coach:v1` | `{ conversationId, reply: { refused, text, model, promptVersion, citations? } }` | Prompt-injection detection; forbidden-claim refusal (no placement guarantee / fake cert / fake offer); reads only acting student's own data; inserts only `system`-prompt guard; tool permissions map `TOOL_PERMISSIONS`; source citations `verifyCitations` | Refusal object `{refused:true}` on policy trigger; offline coach always available | In-memory rate limiter (per-process); no external tokens consumed |
| `proxyAI` callable | `backend/functions/src/ai/proxy.ts` | Non-streaming AI completion for Android | Allowlist `openai/gpt-4o-mini` via OpenRouter | Server prompt guard | `{id, content, finishReason, usage}` | Firebase ID-token auth; model allowlist; `max_tokens` clamp 1024; message count/chars caps; per-user daily quota (`ai_proxy_logs`/`ai_usage`, 40 req / 60k tokens); upstream errors never leaked | Fails closed `FAILED_PRECONDITION` if `OPENROUTER_API_KEY` missing | Server-side quota counters in Firestore; timeout 25s |
| `streamAI` callable | `backend/functions/src/ai/stream.ts` | SSE streaming AI replies | Same allowlist | Server prompt guard | SSE deltas + usage + `[DONE]` | Authenticated POST only; same validation/quota; client abort propagates | 503 fail-closed without key | Timeout 90s |
| `deepResearchFn` callable | `backend/functions/src/ai/research.ts` | Career research summary with sources/follow-ups | Same allowlist | Source-attribution prompt | `{question, answer, sources[], followUps[], usedLiveSearch}` | Question length 8–1200 chars; source count clamp; no fabricated live-search claim (model instructed to set `usedLiveSearch=false` and omit fabricated URLs) | Error if upstream fails | 2 model calls per request; output capped |
| Cloudflare Worker `/proxyAI`, `/streamAI`, `/deepResearchFn`, `/leetcodeStats` | `sagitta-ai/src/index.ts` | Blaze-free twin of callables | `nvidia/nemotron-3-ultra-550b-a55b:free` allowlist | Same | Same | RS256 Firebase JWK verification (signature/exp/aud/iss/sub); prompt caps; Cache API for LeetCode TTL 600s | 503 fail-closed without secret | **Limitation:** quota on Worker is client-side only; server-side Firestore quota exists only in Firebase path |
| Android AI screens | `feature/ai/`, `core/network/.../AIRequestRouter.kt` | Chat, resume analysis, roadmap, skill gap, interview coach | Proxy preferred; release builds never embed upstream key | `SystemPromptBuilder` | Screen-specific parsers (`ResumeAnalysisParser`, `RoadmapParser`) | `AIResponseValidator`; release APK secret scan in CI | Graceful error state | Client `AIRateLimiter` 10 answers/day |

## 2. Hallucination & policy tests (implemented)

- `platform/test/domain.test.mjs` + `platform/test/routes_extended.test.mjs`: prompt injection refusal, forbidden-claim refusal (placement/job/offer/certification guarantees), structured output schema validation (missing keys / type mismatch / invalid JSON), tool permission allowlist, citation validation, rate limiter, offline coach context scoping (only acting student's data).
- `backend/functions/test/*.test.js`: request validation, token/temperature clamping, prompt caps, model allowlist, upstream error sanitisation (28/28 pass).
- Design rule enforced in UI copy and prompts: AI must never fabricate offers, qualifications, certifications, job openings, company relationships, verified achievements, or placement guarantees.

## 3. ML methodology — Placement Readiness Model

- Location: `ml/placement_readiness/` (`generate_dataset.py`, `train.py`, `artifacts/metrics.json`, `artifacts/model.json`, `datasets/placement_cohort_v1.csv`, `README.md`, `DATA_DICTIONARY.md`).
- Model: 14-feature logistic regression + calibrated MLP comparison; exported as pure-Kotlin constants in `core/domain/.../PlacementReadinessModel.kt` with golden-vector parity test.
- Dataset provenance: **synthetic cohort** (`provenance: synthetic_v1`, 24,000 rows, fixed seed `20261024`, generated from a documented latent-trait model). Metrics in `artifacts/metrics.json` (e.g. baseline logistic ROC-AUC 0.8614, ECE 0.0164) measure **pipeline correctness and model capacity on synthetic data only** — they are **NOT** real-world placement accuracy claims.
- Leakage controls: train/test split defined in `train.py`; features limited to on-device signals; no post-outcome columns in feature list.
- Fairness, drift, real-outcome validation: **NOT YET VALIDATED**. `platform/src/forecast.mjs` provides dataset split, Brier/ECE calibration helpers, and a drift stub explicitly labelled `status: 'stub'` — requires opt-in real outcome data before enabling.
- Interactive forecasting: `POST /api/readiness/simulate` is a **deterministic non-predictive scenario simulator** and returns an explicit disclosure string (`FORECAST_DISCLOSURE`) stating predictive models are not validated on real outcome data.
- Retraining requires replacing the synthetic CSV with an ethically sourced, consent-based anonymised cohort of identical columns and re-running `python generate_dataset.py` / `python train.py`. `scikit-learn` was not installed on the audit host, so retraining was **not** executed here.

## 4. Scoring model versioning (readiness, not prediction)

- `platform/src/readiness.mjs`: deterministic rubric over evidence, `SCORING_MODEL_VERSION = '1.0.0'`, nine configurable weighted dimensions (technical_skills, role_competencies, problem_solving, projects, communication, interview_prep, experience, credentials, preparation_consistency), per-dimension formula, weight, contribution, missingInformation, whyChanged, and recommended actions.
- Readiness is explicitly separated from placement probability; placement probability is never shown without validated outcome data.

## 5. Observability & cost controls still to add in production

- Prompt/response logging with PII redaction, distributed rate limiting (current limiter is per-process), token/cost dashboards, model fallback orchestration beyond static chain, and live evaluation harness against real outcomes. All are documented as roadmap items in `docs/KNOWN_LIMITATIONS.md`.
