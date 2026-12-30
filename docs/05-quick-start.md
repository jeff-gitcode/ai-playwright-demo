# 05 — Quick Start

```bash
npm test
node scripts/probe_target.mjs
RESULTS_DIR=results/final bash scripts/run_evals.sh
node scripts/prepare_regression_demo.mjs
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json
```
Detailed manual CLI walkthrough: `docs/demo-runbook.md`.
