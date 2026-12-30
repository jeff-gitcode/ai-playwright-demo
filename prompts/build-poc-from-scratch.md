# Reusable Adoption Prompt — Build a Playwright-CLI + Skills POC From Scratch

```text
Use this repository (ai-playwright-demo) as the adoption template for a new
local-first UI-automation POC driven by a linked specification.

1. Read docs/input-requirements.md, docs/build-contract.md, docs/traceability.md,
   docs/system-architecture.md, and skills/cli-execution-sop/SKILL.md.
2. Replace data/requirement.json and data/fixtures.json with synthetic,
   redacted fixtures for the new target; never use production hosts, real
   accounts, captcha bypasses, or secrets.
3. Replace target_app/server.mjs with a local loopback replica of the new UI,
   preserving /health, login->landing redirect, and /human-gate refusal.
4. Update skills/requirements-to-cases/SKILL.md and
   src/requirements-to-cases.mjs to the new requirement schema.
5. Keep evals/adapter.mjs::makeCaseFor as the single seam calling real
   playwright-cli; preserve snapshot-first, latest-ref, re-snapshot-on-change,
   screenshot, and human sign-off invariants.
6. Update evals/scenarios.mjs, evals/checks.mjs, tests/*.test.mjs, and
   tests/login.spec.ts (regenerate with node scripts/solidify.mjs);
   keep the deterministic gate model-free.
7. Verify with npm test, node scripts/probe_target.mjs,
   RESULTS_DIR=results/final bash scripts/run_evals.sh
   (exact final marker == all demo gates passed ==),
   node scripts/prepare_regression_demo.mjs,
   node scripts/compare_runs.mjs <baseline> <faulted> (exit 1),
   node scripts/compare_runs.mjs <baseline> <reverted> (exit 0),
   and node scripts/check_markdown.mjs.
8. Record exact observed results in docs/evidence.md, docs/gate-report.md,
   docs/verification.md, and README.md; mark unexecuted/hosted/live items NOT VERIFIED.
```

Companion architecture prompt: [`generate-system-architecture.md`](generate-system-architecture.md).
