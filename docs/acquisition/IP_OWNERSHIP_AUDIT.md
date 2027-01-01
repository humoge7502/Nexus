# IP Ownership Audit

**Status:** Preliminary internal audit. Not legal advice. **LEGAL COUNSEL REVIEW IS REQUIRED** before any licensing, relicensing, acquisition representation, or intellectual-property claim.

## 1. CRITICAL FINDING — MIT Licence

`LICENSE` is the MIT License:

```
MIT License
Copyright (c) 2026 humoge7502 contributors
```

| Consequence | Detail |
|---|---|
| Irrevocable grant | MIT rights already granted cannot be revoked for copies already distributed. Anyone who obtains the repo may copy, modify, sublicense, or resell the code under the same notice. |
| No exclusive ownership over MIT-licensed code | The founder cannot truthfully claim exclusive ownership of the repository code. A buyer cannot receive exclusivity over it from this repo alone. |
| Re-licensing to proprietary | Requires consent of **all copyright holders** of material that exists (see contributor history below). A unilateral change to a proprietary licence does **not** retroactively revoke MIT on prior commits. |
| Visible remote | Git remote is `https://github.com/humoge7502/Nexus.git`. If this repository is public (verify), the MIT-licensed code is already publicly available. |
| Proprietary layers | Separate proprietary layers would require their own ownership basis: brand/trademark, data rights, model trained on real data, commercial terms, and written assignments. Legal review is required for any such layer. |

**Do not claim exclusive ownership over MIT-licensed code in any sales, investor, or acquisition document.**

## 2. Contributor history (must be verified)

`git shortlog -sne --all` output on this clone (commit count, author):

| Commits | Author | Email |
|---|---|---|
| 132 | sagitta-feed-bot | actions@users.noreply.github.com |
| 64 | Devesh Tiwari | deveshtiwari1025@gmail.com |
| 39 | dependabot[bot] | 49699333+dependabot[bot]@users.noreply.github.com |
| 14 | Krishna Puri | 318696825+humoge7502@users.noreply.github.com |
| 7 | Nexus Repair | repair@local |
| 5 | Krishna Puri | kpcrush1@gmail.com |
| 4 | Krishna Puri | orayan1267@gmail.com |
| 3 | CoolCoderKrishna | puri77140@gmail.com |

Plus earlier `git log` author listing showed `CoolCoderKrishna <puri77140@gmail.com>`, `Nexus Repair <repair@local>` and `sagitta-feed-bot` (likely automation, verify).

| Required verification | Status |
|---|---|
| Confirm which identities belong to the same natural person (Krishna Puri aliases & CoolCoderKrishna) | ❌ Unverified — need written confirmation |
| Identify Devesh Tiwari — relationship, employer, contribution scope | ❌ Unverified — **an uncontracted human contributor exists in history; written IP assignment/release required** |
| Determine "Nexus Repair" and bot authors (commits by tooling) | ❌ Unverified |
| Confirm whether repo is public on GitHub and under what licence history | ❌ Unverified — remote is configured; check visibility |
| Confirm no third-party code copied without licence | ⚠️ Needs scan |

**Contributor licence position:** repo has MIT licence, which implies contributors licensed their contributions under MIT. That grants broad rights but does **not** record assignment of copyright. To build exclusive proprietary layers, obtain written assignment/waiver from every identifiable author going forward.

## 3. No CLA

- No CLA or Contributor Licence Agreement exists (searched repo; none found).
- **Consequence:** new external contributions would come in under the repo's MIT terms unless a CLA is added. Add CLA before accepting outside pull requests if future relicensing is contemplated.

## 4. Zeros & untracked assets

| Fact | Evidence | Impact |
|---|---|---|
| `platform/` has **0 tracked files** (`git ls-files platform`) — untracked | `git status` shows `?? platform/` | New code is not yet in git history; assignment/attribution undocumented; must be committed and covered by written founder assignment |
| `web/` has **0 tracked files** — untracked | `git status` shows `?? web/` | Same |
| `platform/` and `web/` have **zero runtime dependencies** | `platform/package.json` `"dependencies": {}`; `web/package.json` no deps | Lowest third-party licence exposure in codebase |

## 5. Dependency licences (to complete)

| Layer | Dependency source | Typical licences | Action |
|---|---|---|---|
| Android app | `gradle/libs.versions.toml` — AndroidX/Compose (Apache 2.0), Hilt (Apache 2.0), Room (Apache 2.0), Retrofit/OkHttp (Apache 2.0), Kotlin (Apache 2.0), Firebase (Apache 2.0 / Google terms), Lottie (Apache 2.0), Vico/Haze/Shimmer/Konfetti (verify each), Gson (Apache 2.0) | Mostly Apache 2.0; **check** copyleft exceptions, and Lottie has specific licence (Apache 2.0, verify) | Generate licence report per dependency version |
| Backend functions | `backend/functions/package.json`: firebase-admin, firebase-functions; devDeps firebase-tools, typescript, etc. | Apache 2.0 / MIT — verify tree via licence scan | Produce `license-checker`-style report |
| `platform/`, `web/` | none | n/a | Clean |
| `ui-kit/` | Contains ported component licences under `ui-kit/sources/*`: kibo-ui, motion-primitives, magic-ui, react-bits (all appear MIT — verify each `LICENSE` file), `ui-kit/SOURCES.md` | MIT ports must retain copyright notices; check derivative work attribution | Audit ported UI components and retain notices |
| Python ML | scikit-learn, numpy, pandas (not vendored) | BSD-3 for scikit-learn; verify | Record only if redistributed |
| Icons/fonts/images | verify any bundled resources | unknown | Audit |

## 6. Synthetic dataset rights

- `ml/placement_readiness/datasets/placement_cohort_v1.csv` — generated by `generate_dataset.py` (repo code), 24,000 rows, seed 20261024, sha256 `7625e344…`, provenance `synthetic_v1`.
- No real student data used. Public sources in `ml/DATA_SOURCES.md` (Kaggle, UCI, data.gov.in) are listed for research/calibration only and explicitly **not** loaded into the dataset. Any future use requires licence verification for each source.
- Generated synthetic dataset is author's own work (subject to the same MIT repo licence; generated synthetically so no third-party data rights). Confirm authorship.

## 7. Model export rights

- Model = standardized logistic regression (`C=0.5`) coefficients exported by `train.py` to `ml/placement_readiness/artifacts/model.json` and Kotlin constants (`core/domain/.../PlacementReadinessModel.kt`, ~4.4 KB).
- Trained only on the synthetic dataset generated by repo code; no external model provider/API or pre-trained weights used.
- Rights to export coefficients to Kotlin are not contractually encumbered by data source (synthetic). Training code uses scikit-learn (BSD, external library not redistributed in repo).
- Caveat: the model is reproducible from the MIT-licensed `generate_dataset.py`/`train.py` with the committed seed, so it is not a protectable secret. A proprietary model would require real, non-public consented data.

## 8. Trademark & naming review

| Item | Status |
|---|---|
| "Sagitta" trademark search (India classes 9/41/42) | ❌ Not performed |
| "Nexus" prior marks | ❌ Not searched; naming split (`com.nexus`, `nexus-backend`, `nexus-app-6acc7`, `NEXUS_API_KEY`) noted L21 |
| Domain names | ❌ Not documented |
| Logo / brand assets | Exists in code/design; no registration |
| Public naming consistency | ⚠️ Code identifiers retain `Nexus`; product is `Sagitta` (README notes; 2,607 "Nexus" vs 29 "Sagitta" in Kotlin per L21) |

## 9. Required legal actions (priority order)

1. Obtain legal review of MIT position and document intended licensing strategy (keep MIT / dual-track / build proprietary layers with clean assignments).
2. Obtain written IP assignment / confirmation from every identifiable git author identity (including Devesh Tiwari and any human collaborators), plus clarify "Nexus Repair" and automation accounts.
3. Commit `platform/` and `web/` to git under deliberate licence intent; add CLA for future contributions.
4. Commission trademark search and (if desired) application for "Sagitta".
5. Complete a dependency and asset licence inventory, retaining all MIT/Apache notices.
6. Establish written data rights foundation for any future real-data model (consent, process, export policy) — reviewed by counsel.
