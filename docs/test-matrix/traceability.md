# Test Matrix — Requirement → Scenario → Test → Evidence

| FR / AC | Scenario | Offline test(s) | Gate / probe evidence | Status |
|---|---|---|---|---|
| FR-01 / AC-01, AC-08 | `SC-01` | `tests/config.test.mjs` (mcp fails closed) | `docs/build-contract.md`, `report.json` | VERIFIED |
| FR-02 / AC-01 | `SC-02` | `tests/skills.test.mjs` | `.claude/skills/playwright-cli/SKILL.md`, `skills/*/SKILL.md` | VERIFIED |
| FR-03 / AC-01 | `SC-03` | `tests/requirements.test.mjs` | `data/cases.json`, `UJ-01.md` | VERIFIED |
| FR-04 / AC-02 | `SC-04` | `tests/cli-runner.test.mjs` | `probe_target.mjs`, `results/final/evidence/01-login.yml`, `02-products.yml`, `03-products.png` | VERIFIED |
| FR-05 / AC-03 | `SC-04`, `SC-05`, `SC-09` | `tests/faults.test.mjs`, `tests/cli-runner.test.mjs` | `results/regression-demo/faulted.json` (`SC-04 pass_to_fail`) | VERIFIED |
| FR-06 / AC-04 | `SC-06`, `SC-07` | `tests/report.test.mjs`, `tests/faults.test.mjs` | `results/final/evidence/04-human-gate.yml`, `05-human-gate.png`, `report.json` | VERIFIED |
| FR-07 / AC-05 | `SC-04`, `SC-06`, `SC-07` | `tests/report.test.mjs` | `results/final/report.json`, `report.md` | VERIFIED |
| FR-08 / AC-06 | `SC-08` | `tests/solidify.test.mjs` | `tests/login.spec.ts`, `npx playwright test` in gate | VERIFIED |
| FR-09 / AC-07 | `SC-09` | `tests/requirements.test.mjs` (claim scope), `tests/compare.test.mjs` | `docs/input-requirements.md`, `docs/evidence.md`, compare exits `1`/`0` | VERIFIED |
| FR-10 / AC-07, AC-08 | all `SC-01..SC-09` | `tests/config.test.mjs`, `tests/compare.test.mjs` | `run_evals.sh` marker, `compare_runs.mjs` exits | VERIFIED |

User-journey coverage: `UJ-01` → `SC-03`; `UJ-02` → `SC-04`, `SC-08`; `UJ-03` → `SC-06`, `SC-07`; `UJ-04` → `SC-05`, `SC-09`, regression compare.

## G-8 approved evidence layers
| Journey | Tests / scripts | Evidence | Status |
|---|---|---|---|
| `UJ-05` Level B dashboard + E2E/Allure | `tests/e2e/dashboard.spec.ts`, `npm run e2e`, `npm run allure`, `npm run verify:allure` | `results/allure-report/index.html`, `results/allure-single.html`, 9 screenshots + 4 trace archives | VERIFIED |
| `UJ-06` Live walkthrough video + GIF | `scripts/record_user_journey_video.mjs`, `scripts/narrate_video.py`, `scripts/verify_video.mjs` | `results/journey-video/video.webm`, `narration.srt`, `journey-timeline.json`, `verification.json`, `assets/user-journey.gif` | VERIFIED |
| `UJ-07` Opt-in local Ollama + Promptfoo | `tests/live.test.mjs`, `src/live-agent.mjs`, `npm run probe:live`, `npm run workflow:live`, `npm run promptfoo` | `results/live-model-probe.json`, `results/live-mode/live-workflow.json`, `results/promptfoo/eval.json`, `docs/live-model-probe.md`, `docs/promptfoo-eval.md` | VERIFIED |
| `UJ-08` Opt-in Playwright MCP + local agent | `src/mcp-runner.mjs`, `scripts/probe_mcp.mjs`, `scripts/run_local_agent.mjs` | `results/mcp-probe/*`, `results/local-agent/*`, `docs/local-agent-and-mcp.md` | VERIFIED |
