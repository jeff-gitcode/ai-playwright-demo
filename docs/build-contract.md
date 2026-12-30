# Build Contract — ai-playwright-demo

- **Type:** local-first POC of "AI + Playwright-cli + Skills driven UI test script generation" four-step pipeline (requirements → cases → CLI execution/report → solidified Playwright Test regression).
- **Evidence scope:** Level A gate-only by default, **plus in-scope real browser execution** via `playwright-cli` and `npx playwright test` because browser interaction is the target's core deliverable (INFERRED-4), and **hosted CI** (observed 2026-12-30). Out of scope: Level B dashboard/Allure, walkthrough video/GIF, live model/eval layers, Promptfoo.
- **Toolchain (observed 2026-12-30):** Node.js `v24.11.1`, npm `11.6.2`, `playwright-cli@0.1.27` (`@playwright/cli` local devDependency in `package.json`, with global fallback), `@playwright/test@1.66.1` (local devDependency, lockfile `package-lock.json`), Chromium from `C:/Users/jeffl/AppData/Local/ms-playwright`. Python `3.13.14` + `uv 0.7.2` present but not required by this stack. `ffmpeg` not on PATH (video layer not applicable).
- **Data policy:** synthetic fixtures only (`data/fixtures.json`, `data/requirement.json`); no secrets, real PII, production URLs, or real credentials.

## Decision record

| Decision | Choice | Rationale |
|---|---|---|
| Language/runtime | Node 24 ESM (`.mjs`) + `@playwright/test` TypeScript specs | Matches article's Node + `tests/*.spec.ts`; avoids a second runtime on the gating path (deviation from Python/uv starter recorded below) |
| Offline tests | `node --test tests/*.test.mjs` | Zero extra test framework; deterministic, model-free |
| CLI exploration | `playwright-cli@0.1.27` with project Skill SOP | Real CLI subprocess calls, disk-backed `.yml` snapshots and `.png` screenshots |
| Target app | Local Node `http` static app at `127.0.0.1:4173` (configurable) | Offline, no production site, synthetic login→Products flow + captcha guard |
| AI Agent role | Deterministic Skill interpreter in `src/` | Keeps default gate model-free; real LLM agent execution NOT VERIFIED |
| Regression runner | `npx playwright test` against `tests/*.spec.ts` | Article's 0-Token regression; no model or CLI calls |
| Evidence scope | Level A + core browser execution | Dashboard/Allure/video/GIF/live-model/Promptfoo not selected |
| CI | `.github/workflows/ci.yml` (offline gate + PATH/CLI browser provisioning) | Hosted run VERIFIED: `52665410161` success in 1m31s; `== all demo gates passed ==` in hosted log |
| Evidence retention | Commit small inspectable reports/YAML/PNG under `results/sample/` (37 KB); ignore regenerated `results/final/`, `results/probe-evidence/`, `results/regression-demo/` | Inspectable evidence after clone without committing large regenerated outputs |

### Starter adaptation mapping (deviation recorded)
The pack's `template/starter/` is a Python/uv sample ("record-status lookup"). Its structure was adapted to the Node/Playwright target:

| Starter artifact | Equivalent here |
|---|---|
| `pyproject.toml`, `uv.lock`, `uv run pytest -q` | `package.json`, `package-lock.json`, `npm test` (`node --test`) |
| `src/poc_demo/app.py`, `config.py`, `faults.py`, `tools.py`, `compare.py` | `src/config.mjs`, `src/faults.mjs`, `src/requirements-to-cases.mjs`, `src/cli-runner.mjs`, `src/report.mjs`, `src/solidify.mjs`, `src/compare.mjs` |
| `data/records.json` | `data/requirement.json`, `data/fixtures.json` |
| `evals/scenarios.py`, `evals/adapter.py`, `evals/checks.py`, `evals/runner.py` | `evals/scenarios.mjs`, `evals/adapter.mjs`, `evals/checks.mjs`, `evals/runner.mjs` |
| `scripts/probe_target.py`, `run_evals.sh`, `compare_runs.py`, `prepare_regression_demo.py` | `scripts/probe_target.mjs`, `scripts/run_evals.sh`, `scripts/compare_runs.mjs`, `scripts/prepare_regression_demo.mjs` |
| `tests/test_*.py` | `tests/*.test.mjs` (offline unit/integration) + `tests/*.spec.ts` (solidified Playwright regression) |

No sample-domain strings, fixtures, tools, or docs from the starter remain.

## Configuration contract (every option read and enforced)

| Option | Default | Allowed values | Enforced by |
|---|---|---|---|
| `TARGET_URL` | `http://127.0.0.1:4173/login` | `http://127.0.0.1:<port>/...` local host only | `src/config.mjs` rejects non-loopback or `https` external hosts |
| `TARGET_PORT` | `4173` | integer 1-65535 | `target_app/server.mjs`, `src/config.mjs` |
| `EXECUTION_PATH` | `cli` | `cli`, `mcp` | `src/config.mjs`; pipeline executes only when `cli`; `mcp` is declared-but-inactive alternative and fails closed if an execution is requested |
| `RESULTS_DIR` | `results` | any relative path | `src/config.mjs`, `scripts/run_evals.sh` |
| `HUMAN_SIGNOFF` | `pending` | `pending`, `approved` | `src/report.mjs` refuses final PASS without `approved` + assertion/screenshot evidence |
| `DEMO_FAULT` | `none` | `none`, `stale_ref`, `id_change`, `missing_screenshot`, `human_gate_bypass` | `src/faults.mjs` opt-in fault effects only in eval/demo paths |
| `CLI_BIN` | `playwright-cli` | executable name/path | `src/cli-runner.mjs` |

## Canonical command manifest

| Entry point | Required behavior |
|---|---|
| `npm test` | `node --test tests/*.test.mjs`; exit `0` only when offline unit/integration tests pass; no model or live external calls |
| `node scripts/probe_target.mjs` | Exit `0` only when local target health, real `playwright-cli` open/snapshot/fill/click/screenshot/close, guard refusal, and regression spec checks pass |
| `HUMAN_SIGNOFF=approved npm run pipeline` | Four-step entry point `src/cli.mjs`: writes `data/cases.json`, runs real CLI suite/report, solidifies `tests/login.spec.ts`; fails closed without approved human sign-off |
| `RESULTS_DIR=results/final bash scripts/run_evals.sh` | Sets deterministic mode, `HUMAN_SIGNOFF=approved`, `DEMO_FAULT=none`; runs `npm test`, target probe, deterministic scenario suite, and `npx playwright test`; exits `0` only on success; final line exactly `== all demo gates passed ==` |
| `node scripts/run_suite.mjs --export <path>` | Runs all deterministic scenarios via the adapter seam and writes a JSON run record; exits `0` only when all pass |
| `node scripts/prepare_regression_demo.mjs` | Exports `baseline.json`, `faulted.json`, `reverted.json` under `results/regression-demo/` |
| `node scripts/compare_runs.mjs <baseline> <candidate> [--tolerance 0.05]` | Exit `0` when no scenario regressed; exit `1` on pass-to-fail, missing scenario, or score drop beyond tolerance (default `0.05`) |

## Minimum data contracts
- **Scenario:** `id`, `input`, `expected_output`, `expected_tools` (CLI actions), `requirement_ids`, `metadata.layer`.
- **TargetOutput:** `answer`, `tools_called`, `snapshot_files`, `screenshot_files`, `report`, `run_id`, `fault`. Unavailable fields are `null`/empty, never fabricated.
- **Run record:** `run_id`, `timestamp`, `mode` (`deterministic`), `fault`, `results[]` (`scenario_id`, `status`, `score`, `evidence`), `summary` (`passed`, `failed`, `skipped`), `environment`.
- **Regression export:** baseline, faulted-candidate, reverted-candidate with stable `scenario_id` and numeric `score`.

## Out-of-scope layers (recorded omissions)
- Evaluator/judge calibration probe (`probe_evaluator`): not applicable — deterministic target, no model-based checks.
- Conversational/trajectory/component model suites: not applicable — no LLM traces or spans.
- Level B dashboard + Playwright E2E/Allure report, video/GIF, live model/full multi-role workflow, Promptfoo: not selected (no approval; ffmpeg absent for video).
- Hosted Level B dashboard/Allure report: out of scope. Hosted CI gate execution is **VERIFIED** separately (`52665410161`).
