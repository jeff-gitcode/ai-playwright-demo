# Gate Report

## One-command gate
Command: `RESULTS_DIR=results/final bash scripts/run_evals.sh`
Observed exit code: `0`
Final line (exact): `== all demo gates passed ==`

| Gate stage | Observed count | Result |
|---|---|---|
| `npm test` | 32 pass, 1 marker-live skipped | PASS |
| `node scripts/probe_target.mjs` | 6/6 checks | PASS |
| `node scripts/run_suite.mjs --export results/final/run_export.json` | 9 passed, 0 failed | PASS |
| `npx playwright test` | 1 passed (2.0s) | PASS |

## Regression compare
| Command | Observed exit | Detail |
|---|---|---|
| `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | `1` | `SC-04 pass_to_fail` under `DEMO_FAULT=stale_ref` |
| `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | `0` | `OK: no regression` |

## Negative controls
`SC-05` (stale ref → `STALE_REF`), `SC-09` (id change → `LOCATOR_MISMATCH`), `SC-06`/`SC-07` (human gate refusals), and unit tests `tests/faults.test.mjs`, `tests/report.test.mjs`, `tests/config.test.mjs` exercise rejected modes and fault effects.

## Hosted CI (VERIFIED 2026-12-30)
- Initial run `52665149522` on `480e7c5` failed at `playwright-cli --version` with exit `127` (`command not found`): `npm ci` installs `node_modules/.bin` but does not add it to `PATH` for subsequent CI `run:` steps.
- Fix `8562d6a`: append `$PWD/node_modules/.bin` to `$GITHUB_PATH` and run `playwright-cli install-browser chromium` (CLI bundles `playwright-core@1.67.0-alpha-2026-12-17` vs `@playwright/test@1.66.1`).
- Rerun `52665410161` on `8562d6a`: `offline-gate` **success in 1m31s**, all steps green; hosted log contains exact `== all demo gates passed ==`, `target probe: 6/6 checks passed`, `scenario suite: 9 passed, 0 failed, 0 skipped`, `1 passed (987ms)`, `REGRESSION: 1 scenario(s) regressed`, `OK: no regression`.
- Last code-bearing tree `2bd77fd` hosted run `52718114072`: **success**, exact `== all demo gates passed ==` (later G-8 and opt-in MCP/local-agent layers kept the default gate unchanged; docs-only commits tracked separately).

## G-8 optional gates (local, VERIFIED)
| Gate | Command | Observed |
|---|---|---|
| Level B UI E2E | `npm run e2e` | 4 passed (2.8s); 9 screenshots + 4 trace archives |
| Allure directory + single-file | `npm run allure && npm run verify:allure` | `file://` + HTTP verified; 4 passed results, `trace.trace` confirmed |
| Video + GIF | `npm run video` | 330.21s VP9/Opus, 0 black events, 0 over-slot warnings, `== all video gates passed ==` |
| Live model probe | `npm run probe:live` | 4/4 checks passed |
| Live workflow | `npm run workflow:live` | 5 roles; `report=PASS` |
| Promptfoo | `npm run promptfoo` | 5 passed, 0 failed, 0 errors |
| Playwright MCP | `npm run probe:mcp` | 5/5 checks; real `@playwright/mcp` stdio server |
| Local Ollama agent | `HUMAN_SIGNOFF=approved npm run agent:local` | 3 steps, 8 real CLI calls, `report=PASS` |

Default gate isolation: `playwright.config.ts:9` `testIgnore: '**/e2e/**'` keeps `npx playwright test` to the single solidified 0-Token spec; Level B uses `playwright.e2e.config.ts`; MCP/agent paths are dedicated opt-in scripts and `requireCliDefaultPath` still fails closed for `EXECUTION_PATH=mcp`.

## NOT VERIFIED
Cloud-model calibration (no keys), hosted live-model/media runs (local-only by design), third-party "80%" benchmark, CodeGraph MCP/GitNexus/PR metadata.
