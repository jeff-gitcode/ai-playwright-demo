# Documentation & Specs — test-matrix

# Test Matrix — Traceability (`docs/test-matrix/traceability.md`)

## Purpose

`docs/test-matrix/traceability.md` is the project's **requirement-to-evidence ledger**. It answers one question for every requirement and acceptance criterion: *which scenario demonstrates it, which offline test locks it down, and what artifact proves it actually ran?*

It is a documentation-only module (no runtime code, no internal or external call dependencies). Its consumers are:

- **Contributors** deciding where to add or amend a test when behavior changes.
- **Reviewers / auditors** checking that each FR and AC has both a deterministic offline test and a reproducible evidence artifact.
- **CI / gate authors** using the "Gate / probe evidence" column to know which files a green run must produce.

The file contains two tables:

1. **Requirement → Scenario → Test → Evidence** — covers `FR-01`…`FR-10` and `AC-01`…`AC-08` across scenarios `SC-01`…`SC-09`.
2. **G-8 approved evidence layers** — covers the opt-in / extended user journeys `UJ-05`…`UJ-08`.

Every row currently carries the status **`VERIFIED`**.

## How the traceability chain works

```mermaid
flowchart LR
    FR["FR-xx / AC-yy<br/>(requirement + acceptance criterion)"] --> SC["SC-nn<br/>(scenario)"]
    SC --> T["tests/*.test.mjs<br/>offline test(s)"]
    T --> E["Evidence artifact<br/>results/, report.json, docs/"]
    SC --> UJ["UJ-nn<br/>(user journey)"]
```

There is no automated tooling behind this file — it is a human-maintained cross-reference. Its accuracy depends on contributors updating it alongside the tests and evidence it names.

## Table 1 — Requirement traceability

### Columns

| Column | Meaning |
|---|---|
| **FR / AC** | The functional requirement ID and the acceptance criteria it discharges. Multiple ACs per FR are comma-separated (e.g. `FR-01 / AC-01, AC-08`). |
| **Scenario** | One or more scenario IDs from the scenario catalogue (`SC-01`…`SC-09`), in backticks. A scenario may be shared by several FRs. |
| **Offline test(s)** | The deterministic, no-network test file(s) under `tests/` that exercise the behavior. Parenthetical notes clarify what the test pins down (e.g. *"mcp fails closed"*). |
| **Gate / probe evidence** | Concrete artifacts produced by a gate, probe, or scripted run that prove the behavior end to end. Includes paths under `results/`, generated reports, and docs. |
| **Status** | Verification state; currently `VERIFIED` for all rows. |

### Coverage highlights

- **`SC-04` is the most heavily reused scenario** — it anchors `FR-04` (CLI runner), `FR-05` (fault handling, `SC-04 pass_to_fail` recorded in `results/regression-demo/faulted.json`), and `FR-07` (reporting). Any change to `tests/cli-runner.test.mjs` or the probe target (`probe_target.mjs`) should be cross-checked against all three rows.
- **Fault behavior** (`FR-05`, `FR-06`) is dual-covered: `tests/faults.test.mjs` verifies fault injection offline, while the evidence column points at real faulted runs and the human-gate artifacts (`results/final/evidence/04-human-gate.yml`, `05-human-gate.png`).
- **Reporting** (`FR-06`, `FR-07`) is verified by `tests/report.test.mjs`, with evidence rooted in `results/final/report.json` and `report.md`.
- **Findings solidification** (`FR-08`) maps `SC-08` to `tests/solidify.test.mjs`; the evidence is the generated `tests/login.spec.ts` executed via `npx playwright test` inside the gate.
- **Claim-scope and comparison** (`FR-09`, `FR-10`) are covered by `tests/requirements.test.mjs` and `tests/compare.test.mjs`; evidence includes `docs/input-requirements.md`, `docs/evidence.md`, the `run_evals.sh` marker, and `compare_runs.mjs` exit codes (`1` / `0` distinguishing regressions from clean runs).
- **Fail-closed configuration** (`FR-01`) is pinned specifically by the "mcp fails closed" case in `tests/config.test.mjs`, with `docs/build-contract.md` and `report.json` as evidence.

### User-journey coverage line

Below the table, a single summary line maps user journeys to the scenarios that exercise them:

- `UJ-01` → `SC-03`
- `UJ-02` → `SC-04`, `SC-08`
- `UJ-03` → `SC-06`, `SC-07`
- `UJ-04` → `SC-05`, `SC-09`, plus regression compare

Note that `UJ-02` spans both the CLI-runner scenario (`SC-04`) and the solidify scenario (`SC-08`), so a journey demonstration touches both `tests/cli-runner.test.mjs` and `tests/solidify.test.mjs`.

## Table 2 — G-8 approved evidence layers

The second table records the **opt-in and extended evidence layers** that sit outside the core offline test suite. Each row pairs a journey with the tests/scripts that run it, the artifacts it produces, and a verification status.

### Structure

| Column | Meaning |
|---|---|
| **Journey** | Journey ID plus a short description of the layer (e.g. *"Level B dashboard + E2E/Allure"*). |
| **Tests / scripts** | The Playwright specs, same-repo test files, source modules, and npm scripts that execute the layer. |
| **Evidence** | Output paths: generated HTML reports, video/GIF assets, JSON probe results, and companion docs. |
| **Status** | Verification state (`VERIFIED`). |

### Layers

- **`UJ-05` — Level B dashboard + E2E/Allure.** Driven by `tests/e2e/dashboard.spec.ts` and the npm scripts `npm run e2e`, `npm run allure`, and `npm run verify:allure`. Evidence: `results/allure-report/index.html`, `results/allure-single.html`, nine screenshots, and four trace archives.
- **`UJ-06` — Live walkthrough video + GIF.** Produced by `scripts/record_user_journey_video.mjs`, `scripts/narrate_video.py`, and validated by `scripts/verify_video.mjs`. Evidence: `results/journey-video/video.webm`, `narration.srt`, `journey-timeline.json`, `verification.json`, and `assets/user-journey.gif`.
- **`UJ-07` — Opt-in local Ollama + Promptfoo.** Exercised by `tests/live.test.mjs` and `src/live-agent.mjs`, triggered via `npm run probe:live`, `npm run workflow:live`, and `npm run promptfoo`. Evidence: `results/live-model-probe.json`, `results/live-mode/live-workflow.json`, `results/promptfoo/eval.json`, and the docs `docs/live-model-probe.md` and `docs/promptfoo-eval.md`.
- **`UJ-08` — Opt-in Playwright MCP + local agent.** Implemented in `src/mcp-runner.mjs` with `scripts/probe_mcp.mjs` and `scripts/run_local_agent.mjs`. Evidence: `results/mcp-probe/*`, `results/local-agent/*`, and `docs/local-agent-and-mcp.md`.

These layers are **opt-in** — they involve local models, MCP, or video rendering and are not part of the deterministic offline suite. The matrix exists precisely so that their artifacts are still traceable even though they aren't guaranteed on every run.

## Maintaining the matrix

When you add or change behavior, update the matrix in the same change:

1. **New requirement** — add a row to Table 1 with its `FR`/`AC`, at least one `SC`, the offline test file under `tests/`, and the gate/probe artifact path(s).
2. **New offline test** — attach it to the existing row's *Offline test(s)* cell; if it also fixes a regression seen in a probe, cite that artifact in the evidence column.
3. **New evidence layer** — add a row to Table 2 with the journey ID, the tests/scripts that run it, and every generated path it owns. If the layer has a companion doc (as `UJ-07` and `UJ-08` do), list it.
4. **Status changes** — only mark `VERIFIED` once both the offline test passes and the cited evidence artifact exists on disk.
5. **Renamed or relocated files** — grep for the old path in this file; the evidence column is the most common place for stale references.

## Relationship to the rest of the codebase

The matrix does not import or call anything, but it is the index that ties together:

- **Tests** under `tests/` (unit/offline) and `tests/e2e/` (browser/Allure).
- **Probe and eval scripts** (`probe_target.mjs`, `compare_runs.mjs`, `run_evals.sh`, `scripts/probe_mcp.mjs`, `scripts/run_local_agent.mjs`, `scripts/record_user_journey_video.mjs`, `scripts/narrate_video.py`, `scripts/verify_video.mjs`).
- **Source modules under verification** (`src/live-agent.mjs`, `src/mcp-runner.mjs`).
- **Generated evidence** under `results/` and `assets/`.
- **Companion documentation** — `docs/build-contract.md`, `docs/input-requirements.md`, `docs/evidence.md`, `docs/live-model-probe.md`, `docs/promptfoo-eval.md`, `docs/local-agent-and-mcp.md`, plus the skill definitions `.claude/skills/playwright-cli/SKILL.md` and `skills/*/SKILL.md`.

Treat it as the single place to look when asked *"is FR-xx covered, and where's the proof?"*