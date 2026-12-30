# Final Verification Snapshot (Phase 8 — rerun from final tree)

Recorded after all edits. Exact commands, counts, durations, exit codes, and artifacts are observed values only.

| # | Command | Exit | Observed result | Evidence |
|---|---|---|---|---|
| 1 | `npm test` | `0` | 29 tests, 29 pass, 0 fail; 452.5ms test duration (0.917s wall) | `tests/*.test.mjs` |
| 2 | `node scripts/probe_target.mjs` | `0` | `target probe: 6/6 checks passed` (5.972s) | `results/probe-evidence/*` |
| 3 | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | `0` | final line exactly `== all demo gates passed ==`; 29 offline, 6 probe, 9/9 scenarios, 1/1 Playwright spec (1.6s) (18.828s wall) | `results/final/report.json`, `results/final/run_export.json`, `results/final/evidence/*` |
| 4 | `node scripts/prepare_regression_demo.mjs` | `0` | baseline 9/0, faulted 8/1, reverted 9/0 (25.998s) | `results/regression-demo/*.json` |
| 5 | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | `1` | `REGRESSION: 1 scenario(s) regressed`, `SC-04 pass_to_fail` | stdout |
| 6 | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | `0` | `OK: no regression` | stdout |
| 7 | `HUMAN_SIGNOFF=approved npm run pipeline` | `0` | `Step 1: 6 cases; Step 2-3: 9/9 passed; Step 4: tests/login.spec.ts solidified` | `src/cli.mjs`, `data/cases.json`, `tests/login.spec.ts` |
| 8 | `node scripts/check_markdown.mjs` | `0` | `markdown validation: 48 files, 0 error(s)` | docs/, README.md, prompts/, template/poc-build-prompt.md |

Committed small evidence: `results/sample/` (37 KB: `report.json`, `report.md`, `run_export.json`, `evidence/*.yml`, `evidence/*.png`). Regenerated `results/final/`, `results/probe-evidence/`, `results/regression-demo/` are gitignored. `npm ci` with `@playwright/cli@0.1.27` devDependency → `./node_modules/.bin/playwright-cli --version` = `0.1.27`; gate wall 18.935s; offline test duration 464.2ms.

All commands were rerun from the final tree after the last documentation edit.

## Layer applicability
- **Applicable and verified:** offline unit/integration, real `playwright-cli` exploration, deterministic scenario suite, probe, gate, regression compare, solidified Playwright Test regression, Markdown validation.
- **Not applicable (recorded in `docs/build-contract.md`):** model evaluator/judge calibration, Promptfoo, live model/full multi-role workflow, Level B dashboard/Allure, video/GIF (`ffmpeg` absent), Playwright MCP server.
- **Hosted CI VERIFIED:** GitHub Actions run `52665410161` on `8562d6a` — `offline-gate` success in 1m31s, exact `== all demo gates passed ==`, details in `docs/gate-report.md`; pack hosted CI `52665118556` success (17s).
- **NOT VERIFIED:** live AI agent/MCP execution, external target site, third-party "80%" speedup benchmark.
