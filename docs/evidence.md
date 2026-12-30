# Evidence — Observed Phase 0-4 Results

Local values below were observed on 2026-12-30 in `D:/dev/ai-playwright-demo`; hosted CI values are from GitHub Actions run `52665410161`. No live model claim is made.

## Git and hygiene
- Baseline commit: `872bf91e3f4cacbd111005bba50921517b0192db`
- Phase 0-4 commit: `b748fca48f77d7718b32f265469c3cfc1375a9b4`
- Remote: `https://github.com/jeff-gitcode/ai-playwright-demo` (public), pushed HEAD `8562d6a`; hosted CI **VERIFIED** (`52665410161`)
- `AGENTS.md`, `CLAUDE.md` present; pack `template/poc-build-prompt.md` retained under explicit `template/`, full pack outside POC root; no nested starter.

## Step 0 and probes
- Linked spec fetched and read (11 sections); `docs/input-requirements.md`, `docs/build-contract.md`, `docs/traceability.md`, `docs/poc-plan.md`, `docs/current-state-spec.md`, `docs/target-state-spec.md`, `docs/implementation-prompt.md` written before code.
- `docs/runtime-probe.md` records exact CLI version/help and Skill install outputs.

## Observed gate and checks
| Check | Command | Observed result |
|---|---|---|
| Offline tests | `npm test` | 29 tests, 29 pass, 0 fail, 449ms (gate run 443ms) |
| Target probe | `node scripts/probe_target.mjs` | `target probe: 6/6 checks passed` |
| Deterministic suite | `node scripts/run_suite.mjs --export results/final/run_export.json` | `9 passed, 0 failed, 0 skipped (fault=none)` |
| Solidified regression | `npx playwright test` | `1 passed (2.0s)` |
| One-command gate | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | exit `0`, final line `== all demo gates passed ==` (18.935s final observed) |
| Regression export | `node scripts/prepare_regression_demo.mjs` | baseline 9/0, faulted 8/1 (`stale_ref`), reverted 9/0 |
| Compare faulted | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | `REGRESSION: 1 scenario(s) regressed`, SC-04 `pass_to_fail`, exit `1` |
| Compare reverted | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | `OK: no regression`, exit `0` |

## Committed small evidence (`results/sample/`, 37 KB)
- `results/sample/report.json`, `report.md`, `run_export.json`
- `results/sample/evidence/01-login.yml`, `02-products.yml`, `03-products.png`, `04-human-gate.yml`, `05-human-gate.png`

## Generated outputs (ignored under `results/`)
- `results/final/*`, `results/probe-evidence/*`, `results/regression-demo/*`

Policy in `docs/build-contract.md` and `.gitignore`: commit small inspectable evidence under `results/sample/`, keep regenerated outputs gitignored; `data/cases.json` and `tests/login.spec.ts` are committed deterministic artifacts.

## NOT VERIFIED
- Hosted CI / GitHub Actions execution
- Live AI coding agent / MCP server / model-based calibration
- External `saucedemo.com` or any production site / real accounts
- Video/GIF (`ffmpeg` not installed) and Level B dashboard/Allure
- Third-party benchmark of the article's "80%" claim
