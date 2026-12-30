# ai-playwright-demo — AI + playwright-cli + Skills UI Automation POC

Local, deterministic POC of the four-step workflow in [`AI + Playwright-cli + Skills驱动 UI 自动化测试脚本生成提效 80%（附完整流程）`](https://mp.weixin.qq.com/s/EajgkurRR17jA1j__FGcUw):

1. **需求 → 用例:** templated requirement-to-cases Skill (`skills/requirements-to-cases/SKILL.md`)
2. **用例 → 执行:** real `playwright-cli` driving a local synthetic login→Products app, with disk-backed YAML snapshots, PNG screenshots, and latest-ref discipline
3. **执行 → 报告:** JSON + Markdown report with counts, failed element, evidence paths, and human sign-off gate
4. **固化 → 回归:** solidified `tests/login.spec.ts` Playwright Test for 0-Token regression (no exploration tool, no model calls)

## Architecture

```mermaid
flowchart LR
  REQ["data/requirement.json"] --> GEN["src/requirements-to-cases.mjs"]
  GEN --> CASES["data/cases.json"]
  CASES --> ADAPTER["evals/adapter.mjs::makeCaseFor"]
  ADAPTER --> RUN["src/cli-runner.mjs"]
  RUN --> CLI["playwright-cli@0.1.27"]
  CLI --> APP["target_app/server.mjs<br/>127.0.0.1 synthetic app"]
  RUN --> EVID["results/final/evidence/*.yml + *.png"]
  ADAPTER --> REPORT["src/report.mjs<br/>JSON + Markdown + human gate"]
  GEN2["src/solidify.mjs"] --> SPEC["tests/login.spec.ts"]
  SPEC --> PW["npx playwright test<br/>0-Token regression"]
```

Full architecture, detailed design, journeys, and tooling inventory: [`docs/system-architecture.md`](docs/system-architecture.md).

## Status / verification (observed 2026-12-30)

| Check | Command | Observed result |
|---|---|---|
| Offline tests | `npm test` | 32 pass, 0 fail, 1 marker-live skipped (472ms) |
| Target probe | `node scripts/probe_target.mjs` | `target probe: 6/6 checks passed` |
| Deterministic suite | `node scripts/run_suite.mjs --export results/final/run_export.json` | 9 passed, 0 failed |
| Solidified regression | `npx playwright test` | 1 passed (1.6s) |
| One-command gate | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | exit `0`; final line `== all demo gates passed ==` (18.935s) |
| Regression compare (fault) | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | exit `1` (`SC-04 pass_to_fail`) |
| Regression compare (revert) | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | exit `0` (`OK: no regression`) |
| Four-step pipeline | `HUMAN_SIGNOFF=approved npm run pipeline` | 6 cases; 9/9 scenarios passed; `tests/login.spec.ts` solidified |
| Markdown validation | `node scripts/check_markdown.mjs` | 63 files, 0 errors |
| Hosted CI | GitHub Actions `52718114072` (`jeff-gitcode/ai-playwright-demo`, master `2bd77fd`) | **VERIFIED** — `offline-gate` success; exact `== all demo gates passed ==` in hosted log (`52665410161` historical Round 4 run) |
| Level B UI E2E + Allure | `npm run e2e && npm run allure && npm run verify:allure` | 4/4 journeys pass; Allure directory + single-file browser-verified; 9 screenshots + 4 traces |
| Walkthrough video + GIF | `npm run video` | **VERIFIED** — 330.33s VP9/Opus 1280×720 showing live UI/dashboard/Allure directly, 0 black events, 0 over-slot warnings, 16 frames; 8× GIF 1280×720 / 4 fps / 4,710,196 bytes ([`docs/video-evidence.md`](docs/video-evidence.md)) |
| Local live model + Promptfoo | `npm run probe:live`; `npm run workflow:live`; `npm run promptfoo` | **VERIFIED** — probe 4/4; workflow `PASS`; Promptfoo 5/5, 0 errors |
| Opt-in Playwright MCP + local agent | `npm run probe:mcp`; `HUMAN_SIGNOFF=approved npm run agent:local` | **VERIFIED** — MCP 5/5; local Ollama agent 3 steps / 8 CLI calls, `report=PASS` |

Remote: `https://github.com/jeff-gitcode/ai-playwright-demo` (public). Cloud-model calibration, external target site, and third-party "80%" benchmark: **NOT VERIFIED**.

![8x live UI/API walkthrough preview](assets/user-journey.gif)

## Prerequisites

- Node.js 20+ (verified `v24.11.1`), npm `11.6.2`
- `playwright-cli@0.1.27` on PATH and local Chromium (`C:/Users/jeffl/AppData/Local/ms-playwright` in this environment)
- No cloud keys, no external site, no real accounts

## Quick start

```bash
npm ci
playwright-cli install --skills        # installs .claude/skills/playwright-cli/SKILL.md
npm test
node scripts/probe_target.mjs
HUMAN_SIGNOFF=approved npm run pipeline
RESULTS_DIR=results/final bash scripts/run_evals.sh
node scripts/prepare_regression_demo.mjs
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json   # exit 1
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json  # exit 0
node scripts/check_markdown.mjs
```

Manual CLI walkthrough: [`docs/demo-runbook.md`](docs/demo-runbook.md).

## How it works

- `src/cli-runner.mjs` spawns real `playwright-cli` asynchronously (so the loopback server in the same Node process can respond), parses `[ref=...]` from YAML accessibility snapshots, validates fresh refs before every action, and re-snapshots after navigation to verify old refs are invalidated.
- `src/faults.mjs` implements opt-in faults (`stale_ref`, `id_change`, `missing_screenshot`, `human_gate_bypass`) for negative controls only.
- `src/report.mjs` refuses `PASS` without `HUMAN_SIGNOFF=approved` plus assertion + snapshot + screenshot evidence on browser scenarios.
- `src/solidify.mjs` emits semantic `getByRole` locators in `tests/login.spec.ts`; `npx playwright test` runs regression without `playwright-cli` or any model.

## Scenarios

`SC-01` config path rejection · `SC-02` Skill frontmatter · `SC-03` requirement→cases · `SC-04` real CLI login · `SC-05` stale-ref guard · `SC-06` human gate · `SC-07` pending sign-off · `SC-08` solidified spec · `SC-09` ID-change guard. Full mapping: [`docs/test-matrix/traceability.md`](docs/test-matrix/traceability.md); journeys: [`docs/user-journeys/`](docs/user-journeys/), acceptance criteria: [`docs/acceptance-criteria/`](docs/acceptance-criteria/).

## Configuration

All options are read and enforced by `src/config.mjs:30` (supported/rejected tests in `tests/config.test.mjs`):

| Option | Default | Enforcement |
|---|---|---|
| `TARGET_URL` | `http://127.0.0.1:<TARGET_PORT>/login` | http loopback only |
| `TARGET_PORT` | `4173` | integer 1–65535 |
| `EXECUTION_PATH` | `cli` | `mcp` fails closed on execution (single default path) |
| `RESULTS_DIR` | `results` | relative path |
| `HUMAN_SIGNOFF` | `pending` | `approved` required for PASS |
| `DEMO_FAULT` | `none` | `stale_ref`, `id_change`, `missing_screenshot`, `human_gate_bypass` |
| `CLI_BIN` | `playwright-cli` | resolved to Node JS entry on Windows |

## Repository layout

```text
.claude/skills/playwright-cli/   official Skill installed by playwright-cli install --skills
.github/workflows/ci.yml         CI workflow (hosted run VERIFIED: 52718114072)
assets/user-journey.gif          8x full-video walkthrough preview (committed)
data/                            synthetic requirement, fixtures, generated cases
docs/                            Step 0-8 specs, architecture, evidence, training docs 01-11
evals/                           scenarios, adapter seam, checks, suite runner
evals/promptfoo/                 Promptfoo config, tests, local provider
playwright.config.ts             webServer + solidified Playwright Test config
playwright.e2e.config.ts         Level B E2E + Allure config
prompts/                         reusable adoption + architecture prompts
results/sample/                  committed small inspectable evidence (37 KB)
results/final/, results/allure-*, results/journey-video/, results/live-mode/, results/promptfoo/   regenerated outputs (gitignored)
scripts/                         gate, probes, regression export/compare, Allure, video, live, Markdown check
skills/                          project requirement-to-cases and CLI execution SOP Skills
src/                             config, faults, CLI runner, live-agent, requirements, report, solidify, compare
target_app/server.mjs, dashboard.mjs  loopback synthetic web app + real Level B dashboard API
tests/*.test.mjs                 32 offline tests (1 marker-live skipped by default)
tests/login.spec.ts              solidified Playwright Test regression
tests/e2e/dashboard.spec.ts      4 Level B browser journeys
template/poc-build-prompt.md     retained pack entry prompt (full pack outside POC root)
```

## Limits, risks, and omitted layers

- **Explicitly not applicable / out of scope:** cloud-model judge/rubric calibration (no cloud keys), hosted live-model/media CI execution (18 GB local model and TTS/media pipeline are local-only by design).
- **NOT VERIFIED:** external `saucedemo.com` / production accounts (policy forbids), third-party "80%" speedup benchmark (article Section 07 states none exists; promotional claim), CodeGraph MCP / GitNexus / PR review metadata (not exposed in this harness).
- **Risk:** `playwright-cli` is 0.1.x; command syntax may drift — pinned `0.1.27`, `--help` is authoritative.

## Reuse / adoption

Copy [`prompts/build-poc-from-scratch.md`](prompts/build-poc-from-scratch.md) and follow the steps there; companion prompts: [`generate-system-architecture.md`](prompts/generate-system-architecture.md), [`generate-docs.md`](prompts/generate-docs.md), [`reuse-poc-template.md`](prompts/reuse-poc-template.md), and the Level B prompts [`generate-user-journey-e2e-plan.md`](prompts/generate-user-journey-e2e-plan.md), [`implement-user-journey-e2e-playwright.md`](prompts/implement-user-journey-e2e-playwright.md), [`record-user-journey-video-evidence.md`](prompts/record-user-journey-video-evidence.md). Lessons and environment notes: [`docs/lessons-learned.md`](docs/lessons-learned.md), [`docs/experience.md`](docs/experience.md).

## Evidence and documentation index

- [`docs/evidence.md`](docs/evidence.md), [`docs/gate-report.md`](docs/gate-report.md), [`docs/verification.md`](docs/verification.md)
- [`docs/input-requirements.md`](docs/input-requirements.md), [`docs/build-contract.md`](docs/build-contract.md), [`docs/traceability.md`](docs/traceability.md), [`docs/poc-plan.md`](docs/poc-plan.md)
- [`docs/system-architecture.md`](docs/system-architecture.md), [`docs/runtime-probe.md`](docs/runtime-probe.md), [`docs/framework-notes.md`](docs/framework-notes.md)
- Training docs: [`docs/01-overview.md`](docs/01-overview.md) through [`docs/11-quality-checklist.md`](docs/11-quality-checklist.md)
