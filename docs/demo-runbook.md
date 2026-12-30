# Demo Runbook

Prerequisites: Node.js 20+ (verified 24.11.1), `playwright-cli@0.1.27` on PATH, Chromium installed locally.

```bash
npm ci
playwright-cli install --skills     # installs .claude/skills/playwright-cli/SKILL.md
npm test                            # 29 offline tests
node scripts/probe_target.mjs       # 6/6 real CLI + local target checks
RESULTS_DIR=results/final bash scripts/run_evals.sh   # gate, exact final marker
node scripts/prepare_regression_demo.mjs
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json   # exit 1
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json  # exit 0
```

Manual four-step walkthrough (per article Sections 03 and 06):
```bash
node target_app/server.mjs &                                # local synthetic app on 127.0.0.1:4173
playwright-cli -s=demo open http://127.0.0.1:4173/login
playwright-cli -s=demo snapshot --filename=example-login.yml
playwright-cli -s=demo fill <username-ref> demo_user
playwright-cli -s=demo fill <password-ref> synthetic_pass_123
playwright-cli -s=demo click <login-ref>
playwright-cli -s=demo snapshot --filename=example-products.yml   # re-snapshot after navigation
playwright-cli -s=demo screenshot --filename=example-products.png
playwright-cli -s=demo close
```

Inspect `results/final/report.md` for counts, failed element, and snapshot/screenshot paths. To run the four-step pipeline: `HUMAN_SIGNOFF=approved npm run pipeline` (`src/cli.mjs`). To regenerate only the solidified spec: `node scripts/solidify.mjs`.
