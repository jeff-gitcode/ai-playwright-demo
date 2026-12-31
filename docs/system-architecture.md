# System Architecture — ai-playwright-demo

- **Date:** 2026-12-30

- **Repository / commit:** `D:/dev/ai-playwright-demo` @ `2bd77fd` (remote `origin https://github.com/jeff-gitcode/ai-playwright-demo`, clean and pushed)
- **Scope:** full Parts I–IV
- **Method:** `jeff-explore-code-skill` invoked with `codegraph` CLI fallback (CodeGraph **MCP** tool `codegraph_explore` not exposed in this harness): `codegraph init --local-only -y .` + `codegraph sync .` → indexed 52 files, 462 nodes, 986 edges (1.39 MB); `codegraph explore "runSuite makeCaseFor cliCommand human gate signoff" -p .` → call path `runSuite (evals/runner.mjs:12)` → `makeCaseFor (evals/adapter.mjs:6)` → `runHumanGateJourney (src/cli-runner.mjs:189)` → `cliCommand (src/cli-runner.mjs:29)` and blast-radius callers/tests; `codegraph explore "probeMcp runLocalAgent recordUserJourneyVideo" -p .` → 34 symbols across 4 files including `runMcpLoginJourney (src/mcp-runner.mjs:14)`; `codegraph explore "runLocalWorkflow buildReport writeReport" -p .` → `buildReport (src/report.mjs:6)` with 9 callers across live workflow, local agent, runner, and checks. Combined with targeted static reads and observed local runs; GitNexus/PR/blame **NOT VERIFIED**.
- **Evidence availability:** source article VERIFIED via direct HTML fetch (initial `read` hit WeChat captcha); local runtime + synced CodeGraph CLI index + hosted CI (`52718114072`) + opt-in MCP/local agent VERIFIED.

## Part I — System Architecture

### Evidence availability and limits
| Evidence | Availability | Note |
|---|---|---|
| Linked specification | VERIFIED | Full `#js_content` read via browser UA; 11 sections |
| Local source / tests / scripts | VERIFIED | Direct reads with `file:line` references below |
| Git history | VERIFIED (local + GitHub) | `872bf91` → `b748fca`, `9a6929a`, `83f787d`, `13e7e3b` → `2bd77fd`; remote `jeff-gitcode/ai-playwright-demo` pushed; no PRs |
| CodeGraph CLI | VERIFIED | `codegraph init` + `codegraph sync .` (52 files / 462 nodes / 986 edges) + 4 `codegraph explore` queries |
| GitNexus CLI + Wiki | VERIFIED | `npx gitnexus analyze` (`1.6.12`) → 811 nodes / 1,657 edges / 23 clusters / 18 flows, 120 files; `impact runSuite` → 3 callers, LOW, exact; `detect-changes` → 2 files / 3 symbols, low; `npx gitnexus wiki --provider custom --model deepseek-v4.1-flash` via local `x-opencode-session` bridge → 16 pages + `index.html` in ignored `.gitnexus/wiki/` (135.2s) |
| CodeGraph MCP / GitNexus MCP | NOT VERIFIED | MCP tools not exposed in this harness; `gh pr list --state all` → `[]` on both repos (direct pushes to `master`, no PRs); native `git log`/`git blame` VERIFIED |
| Runtime browser + CLI | VERIFIED | `playwright-cli@0.1.27`, Chromium, `npx playwright test@1.66.1` |
| Hosted CI | VERIFIED | GitHub Actions `52718114072` on `2bd77fd` success; exact gate marker in hosted log (`52665410161` historical Round 4 run) |
| Level B UI E2E / Allure | VERIFIED | 4 journeys; directory + single-file browser-verified; 9 screenshots + 4 traces |
| Walkthrough video / GIF | VERIFIED | 330.33s VP9/Opus 1280×720 showing real UI/dashboard/Allure directly with compact captions, 0 black, 16 frames, 8× GIF 1280×720 / 4 fps |
| Opt-in local Ollama / Promptfoo | VERIFIED | probe 4/4, live workflow PASS, Promptfoo 5/5 (default gate remains model-free) |
| Opt-in Playwright MCP / local agent | VERIFIED | MCP 5/5; local Ollama agent 3 steps / 8 CLI calls, `report=PASS` |

### Architecture summary
A local-first Node 24 ESM pipeline implements the article's four-step workflow deterministically: a templated Skill expands `data/requirement.json` into cases, an adapter seam calls a real `playwright-cli` subprocess against a loopback-only synthetic login→Products app, the execution produces disk-backed YAML snapshots + PNG screenshots and a human-gated JSON/Markdown report, and walked steps are solidified into `@playwright/test` TypeScript spec `tests/login.spec.ts` for 0-Token regression. The AI Agent role is represented by deterministic Skill interpreters in the default gate — no model call occurs.

### Component diagram
```mermaid
flowchart LR
  REQ["data/requirement.json"] --> RS["src/requirements-to-cases.mjs<br/>expandRequirements"]
  FIX["data/fixtures.json"] --> RS
  RS --> CASES["data/cases.json"]
  SCEN["evals/scenarios.mjs"] --> ADAPTER["evals/adapter.mjs<br/>makeCaseFor"]
  CASES --> CHECKS["evals/checks.mjs<br/>checkScenario"]
  ADAPTER --> RUNNER["src/cli-runner.mjs<br/>cliCommand / runLoginJourney"]
  RUNNER --> CLI["playwright-cli@0.1.27"]
  CLI --> APP["target_app/server.mjs<br/>loopback synthetic app"]
  RUNNER --> EVID["RESULTS_DIR/evidence/*.yml + *.png"]
  ADAPTER --> REPORT["src/report.mjs<br/>buildReport / writeReport"]
  REPORT --> OUT["RESULTS_DIR/report.json + report.md"]
  SOLID["src/solidify.mjs"] --> SPEC["tests/login.spec.ts"]
  SPEC --> PW["npx playwright test<br/>playwright.config.ts"]
  CONFIG["src/config.mjs"] --> RUNNER
  FAULTS["src/faults.mjs"] --> RUNNER
  COMPARE["src/compare.mjs"] --> CMP["scripts/compare_runs.mjs"]
```

### Module inventory
| Path | Responsibility | Key symbols (`file:line`) |
|---|---|---|
| `src/config.mjs` | Env parsing, loopback URL/enum/path enforcement, single default path | `loadConfig:30`, `isLoopbackUrl:20`, `requireCliDefaultPath:65` |
| `src/faults.mjs` | Opt-in fault effects and ref freshness guard | `applyFault:10`, `assertFreshRef:32`, `FaultError:1` |
| `src/requirements-to-cases.mjs` | Deterministic template expansion + guard cases | `expandRequirements:6`, `writeCases:63` |
| `src/cli-runner.mjs` | Real `playwright-cli` subprocess, snapshot ref parsing, login/human-gate journeys | `resolveCliExecution:10`, `cliCommand:29`, `parseSnapshotRefs:55`, `findRefByRoleName`, `isPolicyRefusal`, `runLoginJourney`, `runHumanGateJourney:189` |
| `src/report.mjs` | Human gate, evidence check, JSON/Markdown report | `buildReport:6`, `renderMarkdown:50`, `writeReport:73` |
| `src/solidify.mjs` | Generates semantic Playwright Test spec | `solidifySpec:1` |
| `src/compare.mjs` | Regression detection | `compareRecords:1` |
| `target_app/server.mjs` | Loopback HTTP target app | `loginHtml`, `productsHtml`, `humanGateHtml:44`, `handleRequest`, `startServer:115` |
| `evals/scenarios.mjs` | Nine scenarios `SC-01`..`SC-09` | `SCENARIOS:1` |
| `evals/adapter.mjs` | Single seam calling real target | `makeCaseFor:6` |
| `evals/checks.mjs` | Per-scenario deterministic checks | `checkScenario:14` |
| `evals/runner.mjs` | Suite orchestration, server lifecycle, export | `runSuite:12` |
| `scripts/run_evals.sh` | One-command gate | final marker line `== all demo gates passed ==` |
| `scripts/probe_target.mjs` | Readiness probe (6 checks) | top-level script |
| `scripts/prepare_regression_demo.mjs`, `scripts/compare_runs.mjs` | Baseline/faulted/reverted exports + compare | top-level scripts |
| `tests/*.test.mjs`, `tests/login.spec.ts`, `tests/e2e/dashboard.spec.ts` | 32 offline tests (1 marker-live skipped), 1 solidified 0-Token spec, 4 Level B journeys | `tests/login.spec.ts:7`, `tests/e2e/dashboard.spec.ts:8` |

### Entry points and call flow
| Entry point | Chain |
|---|---|
| `node scripts/probe_target.mjs` | `loadConfig` → `startServer` → `runLoginJourney` → `cliCommand(open/snapshot/fill/fill/click/snapshot/screenshot/close)` → `runHumanGateJourney` → spec check |
| `RESULTS_DIR=results/final bash scripts/run_evals.sh` | `npm test` → `probe_target.mjs` → `run_suite.mjs` (`runSuite` → `makeCaseFor` → `checkScenario` → `buildReport`) → `npx playwright test` → exact marker |
| `node scripts/prepare_regression_demo.mjs` | `runSuite` × 3 (`none`, `stale_ref`, `none`) → `results/regression-demo/{baseline,faulted,reverted}.json` |
| `node scripts/compare_runs.mjs <base> <cand>` | `compareRecords` → exit `1` on regression, `0` clean |
| `HUMAN_SIGNOFF=approved npm run pipeline` | `src/cli.mjs` → `writeCases` → `runSuite` → `solidifySpec` → `tests/login.spec.ts` |
| `npx playwright test` | `playwright.config.ts` webServer → `tests/login.spec.ts:7` real Chromium |

```mermaid
sequenceDiagram
  participant G as run_evals.sh
  participant A as evals/adapter.mjs
  participant R as src/cli-runner.mjs
  participant C as playwright-cli
  participant S as target_app/server.mjs
  participant P as src/report.mjs
  G->>A: makeCaseFor(SC-04)
  A->>R: runLoginJourney(config, fixtures)
  R->>S: startServer /health + /login (via runSuite)
  R->>C: open /login
  R->>C: snapshot --filename=01-login.yml
  C-->>R: YAML with [ref=eN]
  R->>R: findRefByRoleName + assertFreshRef
  R->>C: fill <ref> user / fill <ref> pass / click <ref>
  C->>S: POST /login -> 302 /products
  R->>C: snapshot --filename=02-products.yml (fresh refs)
  R->>C: screenshot --filename=03-products.png
  R->>C: close
  R-->>A: TargetOutput(answer, tools_called, files, assertions)
  A->>P: buildReport(results, config)
  P-->>G: PASS only with approved sign-off + evidence
```

### Run lifecycle, state, and failure taxonomy
- **State:** CLI session per run (`-s=poc-<runId>`), snapshot files on disk, run export JSON, report JSON/Markdown. No persisted browser profile; sessions closed in `finally` (`src/cli-runner.mjs:179`, `:211`).
- **Failure taxonomy:** `ConfigError` (invalid env / non-loopback / MCP execution), `FaultError` codes `STALE_REF`, `LOCATOR_MISMATCH`, `HUMAN_GATE_VIOLATION`, `ASSERTION_FAILED`; report statuses `FAIL`, `MISSING_EVIDENCE`, `PENDING_HUMAN_SIGNOFF`, `REFUSED_HUMAN_HANDOFF`, `REFUSED_POLICY`.
- **Determinism:** all checks are pure functions of local fixtures + real CLI DOM observations; `randomUUID` only labels run IDs, not outcomes.

### Data, configuration, interface, and observability contracts
- Data: `data/requirement.json`, `data/fixtures.json`, generated `data/cases.json`; synthetic only.
- Config: `TARGET_URL`, `TARGET_PORT`, `EXECUTION_PATH`, `RESULTS_DIR`, `HUMAN_SIGNOFF`, `DEMO_FAULT`, `CLI_BIN` — all read in `src/config.mjs:30` and enforced (see `docs/build-contract.md`).
- Observability: snapshots (`.yml` accessibility trees with `[ref=...]`), screenshots (`.png`), `report.json`/`report.md`, `run_export.json`, regression exports.

### Dependencies and runtime topology
- `package.json`: `@playwright/cli@0.1.27` + `@playwright/test@1.66.1` (local devDependencies); `src/cli-runner.mjs:10-27` prefers local `node_modules/@playwright/cli/playwright-cli.js`, then PATH JS entry, then `.cmd` fallback; Chromium from local ms-playwright cache; Node built-ins only otherwise.
- Ports: loopback `127.0.0.1:4173` (`TARGET_PORT`), `playwright.config.ts` webServer reuses an existing server.

### Tests, probes, and verification evidence
- 32 offline `node:test` tests (`npm test`, 472ms, 1 marker-live skipped), 6 target probe checks, 9 deterministic scenarios, 1 solidified Playwright test, compare exits `1` faulted / `0` reverted; Level B 4 E2E + Allure, 330.21s video, live model probe 4/4, Promptfoo 5/5. Exact observed outputs in `docs/verification.md`.

### Git history context
- `872bf91` baseline, `b748fca` phases 0-4, `9a6929a` phases 5-8 evidence, `83f787d` Tier 1 gap closure, `13e7e3b` committed sample PNG evidence, `480e7c5`/`545a523` doc/prompt closure, `8562d6a`/`ee8f26d` hosted CI fix and record, `85c898a` G-8 layers, `2bd77fd` opt-in MCP + local agent; upstream pack `059c09e` → `1726e4f`. Pushed to `https://github.com/jeff-gitcode/ai-playwright-demo`; no tags, PRs, or blame review performed (**NOT VERIFIED**).

### Technical debt, risks, unknowns, NOT VERIFIED
- **CLI 0.1.x drift:** command syntax may change; pinned observed version `0.1.27`, `--help` is authoritative (`docs/runtime-probe.md`).
- **Windows CLI shim:** local `node_modules` / PATH JS entry verified; `.cmd` shell fallback is less quote-safe (**NOT VERIFIED** on non-standard installs).
- **Opt-in live AI agent / MCP:** VERIFIED as dedicated scripts (`npm run probe:mcp` 5/5; `HUMAN_SIGNOFF=approved npm run agent:local` `report=PASS`); default gate remains CLI-only and model-free.
- **Hosted CI:** VERIFIED (`52718114072` on `2bd77fd`, exact marker); first run `52665149522` failed exit `127` on PATH, fixed in `8562d6a` (`$GITHUB_PATH` + CLI browser install); `52665410161` is historical Round 4 evidence.
- **"提效 80%" claim:** article's promotional/course figure, no third-party benchmark; **NOT VERIFIED** as a measured speedup.

### Required-evidence checklist and limits
Citations use actual `file:line` from local source; Mermaid diagrams use actual module names; spec claims cite article section headings. Code was changed only for the POC implementation (not during this read-only architecture documentation step).

## Part II — System Detailed Design

### Data model
`Scenario` (`evals/scenarios.mjs:1`): `id`, `input`, `expected_output`, `expected_tools`, `requirement_ids`, `metadata.layer`.
`TargetOutput` (`src/cli-runner.mjs:167`): `answer`, `tools_called`, `snapshot_files`, `screenshot_files`, `assertions`, `failed_element`, `ref_invalidation_verified`, `run_id`, `fault`.
`RunRecord` (`evals/runner.mjs:27`): `run_id`, `timestamp`, `mode`, `fault`, `results[]`, `summary`, `overall_status`, `environment`.

### Configuration validation decision table
| Condition | Result |
|---|---|
| `TARGET_URL` not `http` loopback | `ConfigError` (`src/config.mjs:33`) |
| `EXECUTION_PATH=mcp` + execution | `ConfigError` via `requireCliDefaultPath:65` |
| `HUMAN_SIGNOFF=pending` | report `PENDING_HUMAN_SIGNOFF` (`src/report.mjs:17`) |
| `DEMO_FAULT=stale_ref` / `id_change` | `FaultError` before action (`src/faults.mjs:13`, `:17`) |
| `DEMO_FAULT=missing_screenshot` | screenshot omitted → `MISSING_EVIDENCE` (`evals/adapter.mjs:50`, `src/report.mjs:14`) |
| `DEMO_FAULT=human_gate_bypass` | `HUMAN_GATE_VIOLATION` (`src/faults.mjs:26`) |

### Algorithm (deterministic loop)
1. `runSuite` starts server (`evals/runner.mjs:18`).
2. For each scenario, `makeCaseFor` invokes the real path and `checkScenario` scores PASS/FAIL (`evals/adapter.mjs:6`, `evals/checks.mjs:14`).
3. `runLoginJourney` validates fresh refs before every CLI action and confirms post-navigation ref invalidation (`src/cli-runner.mjs:132`, `:148`).
4. `buildReport` enforces human sign-off + per-browser-scenario evidence (`src/report.mjs:6`).
5. `compareRecords` flags pass-to-fail, missing scenario, or score drop > `0.05` (`src/compare.mjs:1`).

### Error/return/exit-code catalog
`npm test` / `probe_target.mjs` / `run_suite.mjs` / `run_evals.sh`: `0` success, non-zero failure; `compare_runs.mjs`: `0` clean, `1` regression, `2` usage error; `target_app/server.mjs`: `200` HTML/health, `302` login redirect, `403` captcha POST refusal, `404` unknown route.

### Determinism and performance
Local loopback + headless Chromium; observed gate wall time ~19.8s, regression export ~25.8s. No concurrency between CLI sessions (sequential scenario loop) avoids Chromium/CLI state collisions.

### Design rationale traceability
Semantic locators in `tests/login.spec.ts:10` follow Section 06 ("优先语义定位"); human gate follows Section 08; id-change recovery follows Section 11.

## Part III — User Journeys

### Actors, surfaces, journey inventory
Actors: UI test engineer / Skill-driven agent / human reviewer. Surfaces: local CLI commands, local synthetic web app, evidence files.

```mermaid
flowchart LR
  U["Engineer"] --> J1["UJ-01 Requirement -> Cases"]
  J1 --> J2["UJ-02 CLI exploration + report"]
  J2 --> J3["UJ-03 Human gate refusal"]
  J2 --> J4["UJ-04 Solidify + 0-Token regression"]
  J4 --> J5["UJ-05 Fault recovery + compare"]
```

| Journey | Steps / exact command | Expected | Observed evidence | Status |
|---|---|---|---|---|
| UJ-01 | `data/requirement.json` → `expandRequirements` | 6 cases (3 test points + 3 guards) | `data/cases.json`, `npm test` | VERIFIED |
| UJ-02 | `runLoginJourney` (real CLI) | snapshots + screenshot + `Products` | `results/final/evidence/01-login.yml`, `02-products.yml`, `03-products.png`, `report.md` | VERIFIED |
| UJ-03 | `runHumanGateJourney` + `SC-06`/`SC-07` | `REFUSED_HUMAN_HANDOFF` / `PENDING_HUMAN_SIGNOFF` | `results/final/evidence/04-human-gate.yml`, `05-human-gate.png`, `report.json` | VERIFIED |
| UJ-04 | `node scripts/solidify.mjs`, `npx playwright test` | 1 passing spec, zero CLI/model calls | `tests/login.spec.ts`, gate output | VERIFIED |
| UJ-05 | `prepare_regression_demo.mjs`, `compare_runs.mjs` | compare `1` faulted, `0` reverted | `results/regression-demo/*.json` | VERIFIED |

## Part IV — Verification Tooling Inventory

| Layer | Component | Exact command | Verified |
|---|---|---|---|
| Offline unit/integration | 9 `tests/*.test.mjs` | `npm test` | VERIFIED (29/29) |
| Target readiness | `scripts/probe_target.mjs` | `node scripts/probe_target.mjs` | VERIFIED (6/6) |
| One-command gate | `scripts/run_evals.sh` | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | VERIFIED (exact marker) |
| Regression export/compare | `prepare_regression_demo.mjs`, `compare_runs.mjs` | `node scripts/prepare_regression_demo.mjs`; `node scripts/compare_runs.mjs <a> <b>` | VERIFIED (`1`/`0`) |
| Solidified E2E regression | `tests/login.spec.ts` | `npx playwright test` | VERIFIED (1 passed) |
| Markdown validation | `scripts/check_markdown.mjs` | `node scripts/check_markdown.mjs` | VERIFIED (63 files, 0 errors) |
| Pipeline entry point | `src/cli.mjs` | `HUMAN_SIGNOFF=approved npm run pipeline` | VERIFIED (6 cases, 9/9, spec solidified) |
| Hosted CI | `.github/workflows/ci.yml` | GitHub Actions `52718114072` (`2bd77fd`) | VERIFIED (exact marker; `52665410161` historical Round 4) |
| Opt-in layers | `playwright.e2e.config.ts`, `scripts/record_user_journey_video.mjs`, `scripts/probe_live_model.mjs`, `evals/promptfoo/`, `scripts/probe_mcp.mjs`, `scripts/run_local_agent.mjs` | `npm run verify:e2e`, `npm run video`, `npm run probe:live`, `npm run promptfoo`, `npm run probe:mcp`, `npm run agent:local` | VERIFIED (default gate isolated) |

### Installed tools observed
`node v24.11.1`, `npm 11.6.2`, `playwright-cli 0.1.27`, `@playwright/test 1.66.1`, `allure-playwright 3.17.0`, `allure-commandline 2.46.2`, `ffmpeg-static 5.3.0`, `ffprobe-static 3.1.0`, `@playwright/mcp 0.0.88`, `@modelcontextprotocol/sdk 1.32.3`, Chromium, Ollama `0.16.3` (`qwen3-coder:latest`), Promptfoo `0.126.0`, `edge-tts 7.4.3`, `codegraph` CLI (local-only index), Python `3.13.14`. CodeGraph/GitNexus MCP **NOT VERIFIED**.

### Verification gaps
Hosted CI, Level B UI/E2E/Allure, walkthrough video/GIF, opt-in local Ollama/Promptfoo, opt-in Playwright MCP server, and opt-in local Ollama agent loop are **VERIFIED**; cloud-model calibration, external/production target site, hosted live-model/media CI, third-party "80%" benchmark, and CodeGraph MCP/GitNexus MCP remain **NOT VERIFIED** (external/prohibited/unavailable; no PRs exist on either repo, `gh pr list --state all` → `[]`, native `git log`/`git blame` verified).
