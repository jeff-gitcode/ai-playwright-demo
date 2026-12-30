# Implementation Prompt — Reusable Build Instructions

```text
Implement the local POC defined in docs/input-requirements.md, docs/build-contract.md,
docs/poc-plan.md, and docs/target-state-spec.md in D:/dev/ai-playwright-demo.

Stack: Node 24 ESM + @playwright/test@1.66.1 TypeScript specs + playwright-cli@0.1.27.
No cloud keys, no external sites, no real accounts, no model calls in the default gate.

1. Install project Skill with `playwright-cli install --skills`; record installed path/version.
2. Build target_app/server.mjs (loopback-only synthetic login -> Products + /human-gate)
   and data/{requirement,fixtures}.json.
3. Implement src/ modules: config, faults, requirements-to-cases, cli-runner (real
   playwright-cli subprocess, latest-ref parsing), report (human gate), solidify, compare, cli.
4. Implement evals/{scenarios,adapter,checks,runner}.mjs; adapter calls the real target.
5. Implement tests/*.test.mjs (offline node:test) and tests/login.spec.ts (solidified
   Playwright Test regression); cover supported and rejected config modes and negative controls.
6. Implement scripts/{probe_target,run_suite,prepare_regression_demo,compare_runs}.mjs,
   scripts/run_evals.sh, and .github/workflows/ci.yml skeleton.
7. Phase 5-8 docs: evidence, gate-report, verification, demo-runbook, system-architecture,
   user-journeys/, acceptance-criteria/, test-matrix/, prompts/, README.
8. Verify from the final tree with exact observed commands and no fabricated results.
```

See `prompts/build-poc-from-scratch.md` for the reusable adoption prompt after implementation.
