# POC Plan — Human-Reviewable Pre-Code Plan

## Scope
Build a local deterministic POC of the four-step workflow in the linked article:
1. Requirement → test cases via a templated Skill (`skills/requirements-to-cases/SKILL.md`).
2. Cases → real `playwright-cli` execution against a local synthetic login→Products app, using disk-backed YAML snapshots and PNG screenshots, with strict latest-ref discipline.
3. Execution → JSON + Markdown report with counts, failed element, evidence paths, and human sign-off gate.
4. Solidify → `tests/login.spec.ts` Playwright Test script; regression via `npx playwright test` with zero model calls.

In scope: deterministic gate, target probe, regression compare (fault/revert), config truth tests, small retained evidence, CI skeleton, Step 0-8 docs, reusable adoption prompt.
Out of scope: external saucedemo.com, live LLM/Agent, MCP server, Level B dashboard/Allure, video/GIF, Promptfoo, hosted CI.

## Architecture (planned)
```mermaid
flowchart LR
  REQ["data/requirement.json"] --> SKILL1["skills/requirements-to-cases/SKILL.md<br/>src/requirements-to-cases.mjs"]
  SKILL1 --> CASES["data/cases.json"]
  CASES --> ADAPTER["evals/adapter.mjs<br/>makeCaseFor(scenario)"]
  ADAPTER --> RUNNER["src/cli-runner.mjs<br/>playwright-cli subprocess"]
  RUNNER --> APP["target_app/server.mjs<br/>local synthetic login -> Products"]
  RUNNER --> EVID["results/.../*.yml + *.png"]
  RUNNER --> REPORT["src/report.mjs<br/>JSON + Markdown + human gate"]
  REPORT --> SOLID["src/solidify.mjs"]
  SOLID --> SPEC["tests/login.spec.ts"]
  SPEC --> PW["npx playwright test<br/>0-Token regression"]
```

## Phase sequence and exit gates
| Phase | Deliverable | Exit gate |
|---|---|---|
| 0 | Git baseline `872bf91`, Step 0 docs, environment probe | Inputs resolved; config/commands recorded |
| 1 | `docs/framework-notes.md`, `docs/runtime-probe.md`, specs, scenario drafts | Real CLI version/help, skill install, Playwright Test probed and recorded |
| 2 | Local target app, synthetic fixtures, Skills, core `src/` modules | Four-step pipeline runs end to end locally; no secrets |
| 3 | Scenarios, adapter seam, checks, `tests/*.test.mjs` | `npm test` exit `0`; every FR mapped |
| 4 | `probe_target.mjs`, `run_evals.sh`, `prepare_regression_demo.mjs`, `compare_runs.mjs`, CI | Gate exit `0` with exact marker; compare `1` faulted / `0` reverted |
| 5 | Evidence docs, system architecture, prompts, UJ/AC/test-matrix, Markdown validation | Links/tables/fences valid; architecture generated from URL |
| 6 | Level B dashboard/Allure — **not selected** | Recorded not applicable |
| 7 | Video/GIF + live model — **not selected** | Recorded not applicable |
| 8 | README, final verification snapshot, clean commit | Final tree rerun green; honest commit/remote/hosted report |

## Risks and mitigations
- **CLI version drift (0.1.x):** verify syntax against installed `--help` in Phase 1; pin version in `docs/build-contract.md`.
- **Browser port conflicts:** use dedicated port `4173` (configurable `TARGET_PORT`) and close CLI session after each run.
- **False "pass" from prose:** report PASS requires assertion result + screenshot file + `HUMAN_SIGNOFF=approved`.
- **Stale refs:** runner parses each fresh snapshot and rejects any ref that does not appear in it; `stale_ref` fault exercises negative control.
