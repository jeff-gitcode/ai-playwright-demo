# ai-playwright-demo — Wiki

# ai-playwright-demo

**Local, deterministic proof-of-concept of AI-driven UI test generation using `playwright-cli`, Skills, and Playwright Test.**

This repository demonstrates a complete four-step automation loop entirely on your machine — no hosted services, no model calls required for the regression path, and no flaky network dependencies:

1. **需求 → 用例 (Requirement → Cases)** — a templated requirement-to-cases Skill expands a structured requirement document into an ordered, stable list of executable test cases.
2. **用例 → 执行 (Cases → Execution)** — the real `playwright-cli` drives a local synthetic login → Products app, capturing disk-backed YAML snapshots, PNG screenshots, and enforcing "latest ref" discipline.
3. **执行 → 报告 (Execution → Report)** — results are assembled into JSON + Markdown reports with counts, the failed element, evidence paths, and a human sign-off gate.
4. **固化 → 回归 (Solidify → Regression)** — a walked flow is frozen into `tests/login.spec.ts`, a Playwright Test spec that runs at **0-Token** cost (no exploration tool, no model calls).

Everything in the pipeline is inspectable on disk: requirements, cases, snapshots, screenshots, reports, and eval records.

---

## Architecture at a glance

```mermaid
flowchart LR
  REQ["Requirements & Cases<br/>data/requirement.json"] --> RUN["Core Execution<br/>src/cli-runner.mjs"]
  GEN["Requirements & Cases<br/>src/requirements-to-cases.mjs"] --> REQ
  RUN --> CLI["playwright-cli"]
  CLI --> APP["Target Application<br/>target_app/server.mjs"]
  RUN --> EVID["Reports & Results<br/>src/report.mjs"]
  APP --> EVID
  SCR["Scripts & Utilities<br/>scripts/*"] --> RUN
  EVAL["Evaluation & Testing<br/>evals/ · tests/"] --> RUN
  EVAL --> EVID
  CFG["Configuration<br/>package.json · playwright.config.ts"] --> EVAL
```

The diagram above is the spine; most of the repository follows it. Requirements are generated, cases are derived, the CLI runner executes them against the synthetic app, evidence flows into the report, and the eval and test suites exercise the same real code paths from outside. Configuration files pin the runtime for every layer.

---

## The four stages

### Requirements & Cases
[Requirements & Cases](requirements-cases.md) is the bridge between human-authored intent (`data/requirement.json`) and the execution harness (`data/cases.json`). It expands each test point into a concrete case with a stable `TC-NN` identifier, appends guard cases that assert the harness refuses unsafe automation, and can emit a Playwright regression spec derived from a walked CLI flow.

### Core Execution
[Core Execution](core-execution.md) is the runtime engine. It owns anything between a validated configuration and an execution result: spawning `playwright-cli`, resolving the single-path CLI invariant, capturing snapshot and screenshot evidence, validating snapshot element references (`parseSnapshotRefs` / `findRefByRoleName`), enforcing fault injection (`FaultError`) and policy guards (`isLoopbackUrl`, `ConfigError`), and running the alternate MCP and local-LLM execution paths. If you want to understand how a test case actually becomes browser actions and evidence, start here.

### Reports & Results
[Reports & Results](reports-results.md) turns scenario results into a deterministic, auditable run report. `buildReport()`, `renderMarkdown()`, and `writeReport()` validate required evidence, compute overall status, and persist `report.json` plus `report.md` under `results/`.

### Target Application
[Target Application](target-application.md) is the thing under test — and, simultaneously, an evidence dashboard. One process serves a deliberately simple synthetic login app (`/login`, `/products`, a human-verification gate) and a read-only reporting surface (`/dashboard`, `/api/state`, `/api/evidence`, `/api/openapi.json`) that derives all state from on-disk run exports.

---

## Evaluation and automated testing

[Evaluation & Testing](evaluation-testing.md) has two complementary layers. The **eval suite** (`evals/`) runs a fixed catalogue of scenarios (`SC-01`–`SC-09`) against real project code, the local target app, and the real `playwright-cli` path — it deliberately avoids simulate-vs-real drift by calling the same `src/` modules that production flows call. The **test suite** (`tests/`) uses `node:test` for unit and integration coverage, plus a Playwright E2E suite for the dashboard UI.

A typical eval run traces through `runSuite` → `makeCaseFor` → `checkScenario`, then into config validation and the real journey functions (`runLoginJourney`, `runHumanGateJourney`) inside Core Execution, ending in evidence capture and report construction. [Regression Comparison](other.md) (`src/compare.mjs`) provides a pure-function `compareRecords(baseline, candidate, tolerance)` so CI can answer a single question: which scenarios regressed?

---

## Tooling, configuration, and contracts

[Scripts & Utilities](scripts-utilities.md) contains the standalone entry points in `scripts/` that wrap the library modules. Nothing there is imported by the application; each file orchestrates a quality gate, a probe, or an artifact pipeline and communicates via process exit codes plus JSON written under `results/`.

[Configuration](configuration.md) is purely declarative: `package.json`, `playwright.config.ts` (the deterministic 0-Token regression gate), `playwright.e2e.config.ts` (Level B journeys), and the promptfoo configuration under `evals/`.

Two non-executable groups complete the picture:

- [Skills](skills.md) — `skills/requirements-to-cases/SKILL.md` and the execution skill. These encode the project's SOP for an LLM-driven agent: what inputs to collect, what to produce, and what it is forbidden to claim.
- [Documentation & Specs](documentation-specs.md) — the contract-and-evidence layer. No runtime code, no imports, no call graph by design: it states what the workflow must do, defines "done", and records what was actually observed locally and in CI (including `NOT VERIFIED` labels for anything not independently re-run).
- [Prompts & Templates](prompts-templates.md) — pure Markdown prompt contracts for build, documentation, and verification workflows, including templates that constrain an agent's claims.

---

## Suggested setup

The project targets the Node version pinned in `package.json` and uses the `playwright-cli@0.1.27` binary.

```bash
npm install
```

Then, depending on what you want to do:

```bash
# Generate cases from the requirement document
npm run test

# Run the local synthetic target app + probe scripts
npm run probe
npm run probe:live

# Execute the quality gates
npm run gate
npm run regression
npm run verify:allure

# Full artifact pipeline (reports, Allure, video narration)
npm run pipeline
npm run allure
npm run video

# Live workflow and agent paths
npm run workflow:live
npm run agent:local
npm run probe:mcp

# Prompt evaluation and the end-to-end suite
npm run promptfoo
npm run e2e
```

Most commands write outputs to `results/` and signal success or failure through exit codes, which is why they compose cleanly inside the gate and pipeline scripts.

---

## Where to go next

If you are **new to the project**, read [Target Application](target-application.md) first (so you know what is being tested), then [Core Execution](core-execution.md) (how tests run), then [Reports & Results](reports-results.md) (how outcomes are recorded).

If you are **working on test generation**, start with [Requirements & Cases](requirements-cases.md) and [Skills](skills.md).

If you are **touching CI or gates**, read [Scripts & Utilities](scripts-utilities.md), [Configuration](configuration.md), and the regression comparison notes in [Other](other.md).

If you need to know **what has actually been proven versus merely specified**, [Documentation & Specs](documentation-specs.md) is the authoritative record.