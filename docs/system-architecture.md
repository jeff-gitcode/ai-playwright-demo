# System Architecture — ai-playwright-demo

- **Date:** 2026-12-30
- **Source URL:** https://mp.weixin.qq.com/s/EajgkurRR17jA1j__FGcUw
- **Source title:** `AI + Playwright-cli + Skills驱动 UI 自动化测试脚本生成提效 80%（附完整流程）`
- **Repository / commit:** `D:/dev/ai-playwright-demo`, HEAD `b748fca48f77d7718b32f265469c3cfc1375a9b4` at inspection time (clean tracked tree)
- **Scope:** full Parts I–IV
- **Method:** targeted static inspection + observed local runs; `jeff-explore-code-skill` is **not available** in this harness (its skill is absent from the installed skill list), so CodeGraph/GitNexus history/blame analysis is **NOT VERIFIED**; file:line citations and observed command outputs are used instead.
- **Evidence availability:** source article VERIFIED via direct HTML fetch (initial `read` hit WeChat captcha); local runtime VERIFIED; hosted CI NOT VERIFIED; live AI agent / MCP NOT VERIFIED.

## Part I — System Architecture

### Evidence availability and limits
| Evidence | Availability | Note |
|---|---|---|
| Linked specification | VERIFIED | Full `#js_content` read via browser UA; 11 sections |
| Local source / tests / scripts | VERIFIED | Direct reads with `file:line` references below |
| Git history | VERIFIED (local) | Baseline `872bf91`, Phase 0-4 `b748fca`; no remote |
| CodeGraph / GitNexus / PR / blame | NOT VERIFIED | `jeff-explore-code-skill` unavailable; single local repo, no PRs |
| Runtime browser + CLI | VERIFIED | `playwright-cli@0.1.27`, Chromium, `npx playwright test@1.66.1` |
| Hosted CI / live model | NOT VERIFIED | No remote, no model runtime in default gate |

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
| `src/cli-runner.mjs` | Real `playwright-cli` subprocess, snapshot ref parsing, login/human-gate journeys | `resolveCliExecution:10`, `cliCommand:23`, `parseSnapshotRefs:49`, `findRefByRoleName:60`, `isPolicyRefusal:68`, `runLoginJourney:90`, `runHumanGateJourney:183` |
| `src/report.mjs` | Human gate, evidence check, JSON/Markdown report | `buildReport:6`, `renderMarkdown:50`, `writeReport:73` |
| `src/solidify.mjs` | Generates semantic Playwright Test spec | `solidifySpec:1` |
| `src/compare.mjs` | Regression detection | `compareRecords:1` |
| `target_app/server.mjs` | Loopback HTTP target app | `loginHtml:15`, `productsHtml:29`, `humanGateHtml:39`, `handleRequest:66`, `startServer:115` |
| `evals/scenarios.mjs` | Nine scenarios `SC-01`..`SC-09` | `SCENARIOS:1` |
| `evals/adapter.mjs` | Single seam calling real target | `makeCaseFor:6` |
| `evals/checks.mjs` | Per-scenario deterministic checks | `checkScenario:14` |
| `evals/runner.mjs` | Suite orchestration, server lifecycle, export | `runSuite:12` |
| `scripts/run_evals.sh` | One-command gate | final marker line `== all demo gates passed ==` |
| `scripts/probe_target.mjs` | Readiness probe (6 checks) | top-level script |
| `scripts/prepare_regression_demo.mjs`, `scripts/compare_runs.mjs` | Baseline/faulted/reverted exports + compare | top-level scripts |
| `tests/*.test.mjs`, `tests/login.spec.ts` | 29 offline tests + 1 solidified browser spec | `tests/login.spec.ts:7` |

### Entry points and call flow
| Entry point | Chain |
|---|---|
| `node scripts/probe_target.mjs` | `loadConfig` → `startServer` → `runLoginJourney` → `cliCommand(open/snapshot/fill/fill/click/snapshot/screenshot/close)` → `runHumanGateJourney` → spec check |
| `RESULTS_DIR=results/final bash scripts/run_evals.sh` | `npm test` → `probe_target.mjs` → `run_suite.mjs` (`runSuite` → `makeCaseFor` → `checkScenario` → `buildReport`) → `npx playwright test` → exact marker |
| `node scripts/prepare_regression_demo.mjs` | `runSuite` × 3 (`none`, `stale_ref`, `none`) → `results/regression-demo/{baseline,faulted,reverted}.json` |
| `node scripts/compare_runs.mjs <base> <cand>` | `compareRecords` → exit `1` on regression, `0` clean |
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
- `package.json`: `@playwright/test@1.66.1` (local devDependency); global `playwright-cli@0.1.27` resolved on Windows to its Node JS entry (`src/cli-runner.mjs:10`); Chromium from local ms-playwright cache; Node built-ins only otherwise.
- Ports: loopback `127.0.0.1:4173` (`TARGET_PORT`), `playwright.config.ts` webServer reuses an existing server.

### Tests, probes, and verification evidence
- 29 offline `node:test` tests (`npm test`, 0.44s observed), 6 target probe checks, 9 deterministic scenarios, 1 solidified Playwright test, compare exits `1` faulted / `0` reverted. Exact observed outputs in `docs/verification.md`.

### Git history context
- `872bf91` baseline (pack entry prompt/commands), `b748fca` phases 0-4 implementation. No remotes, branches beyond local default, tags, PRs, or blame review performed (not applicable / NOT VERIFIED).

### Technical debt, risks, unknowns, NOT VERIFIED
- **CLI 0.1.x drift:** command syntax may change; pinned observed version `0.1.27`, `--help` is authoritative (`docs/runtime-probe.md`).
- **Windows CLI shim:** `resolveCliExecution` assumes global `@playwright/cli/playwright-cli.js` under a PATH directory; `.cmd` shell fallback is less quote-safe (**NOT VERIFIED** on non-standard installs).
- **Live AI agent / MCP:** not implemented; **NOT VERIFIED**.
- **Hosted CI:** `.github/workflows/ci.yml` skeleton only; **NOT VERIFIED**.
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
| Markdown validation | `scripts/check_markdown.mjs` | `node scripts/check_markdown.mjs` | see `docs/verification.md` |
| Hosted CI | `.github/workflows/ci.yml` | GitHub Actions | **NOT VERIFIED** |
| Promptfoo / video / live model | none (out of scope) | — | not applicable |

### Installed tools observed
`node v24.11.1`, `npm 11.6.2`, `playwright-cli 0.1.27`, `@playwright/test 1.66.1`, Chromium (`ms-playwright` cache), `uv 0.7.2` + Python `3.13.14` (unused), `ffmpeg` **absent**. CodeGraph/GitNexus MCP **NOT VERIFIED**.

### Verification gaps
Live AI agent execution, Playwright MCP integration, hosted CI, video/GIF, and third-party "80%" benchmark remain **NOT VERIFIED** and are explicitly out of scope.
