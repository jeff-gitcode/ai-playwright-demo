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

## NOT VERIFIED
Hosted CI execution of `.github/workflows/ci.yml` (local skeleton only).
