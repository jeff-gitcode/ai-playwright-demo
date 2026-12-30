# Gate Report

## One-command gate
Command: `RESULTS_DIR=results/final bash scripts/run_evals.sh`
Observed exit code: `0`
Final line (exact): `== all demo gates passed ==`

| Gate stage | Observed count | Result |
|---|---|---|
| `npm test` | 29 tests, 29 pass | PASS |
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

## NOT VERIFIED
Live AI agent / MCP execution, Level B Allure dashboard, video/GIF, and third-party "80%" benchmark.
