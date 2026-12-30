# Final Verification Snapshot (Phase 8 — rerun from final tree)

Recorded after all edits. Exact commands, counts, durations, exit codes, and artifacts are observed values only.

| # | Command | Exit | Observed result | Evidence |
|---|---|---|---|---|
| 1 | `npm test` | `0` | 32 pass, 0 fail, 1 marker-live skipped; 472ms | `tests/*.test.mjs` |
| 2 | `node scripts/probe_target.mjs` | `0` | `target probe: 6/6 checks passed` (5.972s) | `results/probe-evidence/*` |
| 3 | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | `0` | final line exactly `== all demo gates passed ==`; 32 offline (1 marker-live skipped), 6 probe, 9/9 scenarios, 1/1 solidified Playwright spec | `results/final/report.json`, `results/final/run_export.json`, `results/final/evidence/*` |
| 4 | `node scripts/prepare_regression_demo.mjs` | `0` | baseline 9/0, faulted 8/1, reverted 9/0 (25.998s) | `results/regression-demo/*.json` |
| 5 | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | `1` | `REGRESSION: 1 scenario(s) regressed`, `SC-04 pass_to_fail` | stdout |
| 6 | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | `0` | `OK: no regression` | stdout |
| 7 | `HUMAN_SIGNOFF=approved npm run pipeline` | `0` | `Step 1: 6 cases; Step 2-3: 9/9 passed; Step 4: tests/login.spec.ts solidified` | `src/cli.mjs`, `data/cases.json`, `tests/login.spec.ts` |
| 8 | `node scripts/check_markdown.mjs` | `0` | `markdown validation: 60 files, 0 error(s)` | docs/, README.md, prompts/, template/poc-build-prompt.md |
| 9 | `npm run e2e && npm run allure && npm run verify:allure` | `0` | 4/4 journeys; 9 screenshots + 4 traces; Allure `file://` + HTTP verified | `results/allure-report/`, `results/allure-single.html` |
| 10 | `npm run video` | `0` | 330.21s VP9/Opus, 0 black, 0 over-slot warnings, 16 frames, `== all video gates passed ==` | `results/journey-video/*`, `assets/user-journey.gif` |
| 11 | `npm run probe:live`, `npm run workflow:live`, `npm run promptfoo` | `0` | probe 4/4; workflow `PASS`; Promptfoo 5/5, 0 errors | `results/live-model-probe.json`, `results/live-mode/*`, `results/promptfoo/eval.json` |
| 12 | `npm run probe:mcp`, `HUMAN_SIGNOFF=approved npm run agent:local` | `0` | MCP 5/5; local Ollama agent 3 steps / 8 CLI calls, `report=PASS` | `results/mcp-probe/*`, `results/local-agent/*` |

Committed small evidence: `results/sample/` (37 KB: `report.json`, `report.md`, `run_export.json`, `evidence/*.yml`, `evidence/*.png`). Regenerated `results/final/`, `results/probe-evidence/`, `results/regression-demo/` are gitignored. `npm ci` with `@playwright/cli@0.1.27` devDependency → `./node_modules/.bin/playwright-cli --version` = `0.1.27`; gate wall 18.935s; offline test duration 464.2ms.

All commands were rerun from the final tree after the last documentation edit.

## Layer applicability
- **Applicable and verified:** offline unit/integration, real `playwright-cli` exploration, deterministic scenario suite, probe, gate, regression compare, solidified Playwright Test regression, Markdown validation, hosted CI, Level B UI E2E/Allure, live walkthrough video/GIF, opt-in local Ollama live workflow, Promptfoo local provider, opt-in Playwright MCP server, opt-in local Ollama agent loop.
- **Not applicable (recorded in `docs/build-contract.md`):** cloud-model judge calibration (no keys), hosted live-model/media runs (local-only by design), external target site (policy forbids).
- **Hosted CI VERIFIED:** GitHub Actions run `52718114072` on `2bd77fd` — `offline-gate` success with exact `== all demo gates passed ==`; historical Round 4 run `52665410161` on `8562d6a` (1m31s) in `docs/gate-report.md`; pack hosted CI `52665118556` success (17s).
- **NOT VERIFIED:** cloud-model calibration (no keys), external/production target site (policy forbids), third-party "80%" speedup benchmark, CodeGraph MCP/GitNexus/PR metadata, hosted live-model/media runs (local-only by design).
