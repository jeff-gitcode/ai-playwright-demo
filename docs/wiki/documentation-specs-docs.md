# Documentation & Specs — docs

# Documentation & Specs (`docs/`)

## Role in the project

`docs/` contains no runtime code and is never imported by the pipeline. It is the **contract and evidence layer** for the POC: it states what the four-step workflow must do, records what was actually observed on this machine and in hosted CI, and tracks the distance between the two. Every gated claim in `docs/gate-report.md` and `docs/verification.md` corresponds to a command you can re-run locally; every `NOT VERIFIED` label marks something that was deliberately not executed (no cloud keys, policy-forbidden targets, or unavailable tooling).

Two consequences for contributors:

- Changing behaviour in `src/`, `evals/`, or `scripts/` usually requires a doc update, because those files are pinned by contract tables rather than generated.
- The docs are themselves validated: `node scripts/check_markdown.mjs` checks links, tables, fences, and placeholders across `docs/`, `README.md`, `prompts/`, and `template/poc-build-prompt.md` (final observed run: 63 files, 0 errors — exit `0`).

---

## Document map

### Intake and contracts (what is being built, and why)

| File | Content |
|---|---|
| `docs/input-requirements.md` | Step 0 intake of the linked specification (`https://mp.weixin.qq.com/s/EajgkurRR17jA1j__FGcUw`), split into `FR-01`..`FR-10`, non-functional boundaries, assumptions (`INFERRED-1`..`INFERRED-5`), and recorded conflicts (e.g. CLI version gap on `text-content` / `wait-for`). |
| `docs/build-contract.md` | The authoritative contract: decision record, config table, canonical command manifest, G-8 opt-in manifest, minimum data contracts, out-of-scope layers, and the Python/uv starter → Node ESM adaptation mapping. |
| `docs/poc-plan.md` | Pre-code plan: scope, planned architecture diagram (Mermaid), phase table with exit gates, risks. |
| `docs/current-state-spec.md` | Pre-implementation baseline (baseline commit `872bf91`, observed toolchain, what did not yet exist). |
| `docs/target-state-spec.md` | Observable definition of done — six numbered, checkable statements. |
| `docs/implementation-prompt.md` | Reusable eight-step build prompt pointing at the four contract docs. |
| `docs/framework-notes.md` | Layer selection rationale, the adapter seam, and the `SC-01`..`SC-09` scenario drafts with their `FR-*` mappings. Historical — it predates the G-8 layers. |

### Architecture

`docs/system-architecture.md` is the deep reference (Parts I–IV): component diagram, module inventory with `file:line` symbols, entry-point call chains, sequence diagram, run lifecycle and failure taxonomy, configuration validation decision table, exit-code catalog, user journeys, and the verification tooling inventory. It records its own method — a `codegraph` CLI index (`codegraph init --local-only -y .`, `codegraph sync .` → 52 files / 462 nodes / 986 edges) — and explicitly labels CodeGraph **MCP**, GitNexus, PR metadata, and blame as `NOT VERIFIED` because those tools were not exposed in the authoring harness.

`docs/03-architecture.md` is the short training-series pointer to it.

### Training series (`docs/01-*.md` … `docs/11-*.md`)

Eleven short, self-contained pages intended to be read in order: overview, prerequisites, architecture, installation, quick start, how it works, scenarios, configuration, evidence, limits, quality checklist. They intentionally summarize rather than duplicate — `03-architecture.md` delegates to `system-architecture.md`, `05-quick-start.md` delegates to `demo-runbook.md`, `08-configuration.md` delegates to the table in `build-contract.md`. Keep them at pointer length; the depth belongs in the referenced docs.

### Operations and verification

| File | Purpose |
|---|---|
| `docs/demo-runbook.md` | Copy-pasteable commands: environment setup, offline tests, target probe, one-command gate, regression export/compare, plus the manual `playwright-cli` walkthrough (`open` → `snapshot` → `fill` → `click` → `snapshot` → `screenshot` → `close`). |
| `docs/runtime-probe.md` | Observed Phase 1 toolchain versions and real CLI behaviour (including the `[ref=eN]` snapshot format and commands absent from `0.1.27`). `--help` is declared authoritative. |
| `docs/evidence.md` | Observed results across phases with exact counts, durations, commit IDs, and hosted CI run IDs. |
| `docs/gate-report.md` | Gate-by-gate table, regression-compare outcomes, negative controls, hosted CI history, and opt-in gate results. |
| `docs/verification.md` | Final rerun snapshot from the final tree — twelve numbered commands with exit codes and artifacts. |
| `docs/video-evidence.md`, `docs/live-model-probe.md`, `docs/promptfoo-eval.md`, `docs/local-agent-and-mcp.md` | Evidence for the opt-in G-8 layers, each documenting its own preconditions and honest limits. |

### Journeys, acceptance, traceability

`docs/user-journeys/`, `docs/acceptance-criteria/`, and `docs/test-matrix/traceability.md` carry the per-journey breakdown (`UJ-01`..`UJ-05`), acceptance criteria (`AC-01`..`AC-08`), and the requirement → scenario → test → evidence matrix. `docs/traceability.md` is the compact `FR-*` → `AC-*` → `SC-*` → gate-check summary table.

### History and adoption

`docs/lessons-learned.md`, `docs/experience.md`, and `docs/gap-analysis.md`. The gap analysis is the longest-lived document: it records gaps `G-1`..`G-19` with evidence, classification, and closure proof, plus ten dated rounds of comparison against the upstream pack (`D:/dev/codeflow-demo`). Round rows referencing older commits are explicitly labelled historical and superseded by later rounds.

---

## How the document layers fit together

```mermaid
flowchart TD
  IN["input-requirements.md<br/>FR-01..FR-10"] --> BC["build-contract.md<br/>config + command manifest"]
  BC --> IMPL["src/ · evals/ · scripts/"]
  IMPL --> EV["evidence.md · gate-report.md<br/>verification.md"]
  BC --> TR["traceability.md +<br/>test-matrix/traceability.md"]
  TR --> EV
  EV --> GAP["gap-analysis.md<br/>G-1..G-19 + rounds"]
  ARCH["system-architecture.md"] --> BC
  IMPL --> ARCH
```

Contracts flow downward into implementation; evidence flows back up from observed runs; `gap-analysis.md` reconciles the two against the upstream template pack.

---

## Contracts pinned by this module

### Configuration contract

`docs/build-contract.md` and `docs/08-configuration.md` document every environment option. All of them are read in `src/config.mjs` (`loadConfig`, line 30) and each has supported/rejected coverage in `tests/config.test.mjs`.

| Option | Default | Allowed values | Enforced by |
|---|---|---|---|
| `TARGET_URL` | `http://127.0.0.1:4173/login` | `http://127.0.0.1:<port>/...` loopback only | `src/config.mjs` rejects non-loopback and `https` external hosts |
| `TARGET_PORT` | `4173` | integer `1`–`65535` | `target_app/server.mjs`, `src/config.mjs` |
| `EXECUTION_PATH` | `cli` | `cli`, `mcp` | `requireCliDefaultPath` (`src/config.mjs:65`) fails closed when execution is requested under `mcp` |
| `RESULTS_DIR` | `results` | any relative path | `src/config.mjs`, `scripts/run_evals.sh` |
| `HUMAN_SIGNOFF` | `pending` | `pending`, `approved` | `src/report.mjs` refuses PASS without `approved` |
| `DEMO_FAULT` | `none` | `none`, `stale_ref`, `id_change`, `missing_screenshot`, `human_gate_bypass` | `src/faults.mjs` (`applyFault`, `assertFreshRef`) |
| `CLI_BIN` | `playwright-cli` | executable name or path | `src/cli-runner.mjs` (`resolveCliExecution`) |

Opt-in live path adds `LIVE_MODE` (loopback-only), `OLLAMA_URL`, and `OLLAMA_MODEL`; these are documented in `docs/live-model-probe.md` and never touched by the default gate.

### Status and failure taxonomy

`docs/system-architecture.md` Part I lists the vocabulary that reports use, and the same names appear in `src/report.mjs` and `src/faults.mjs`:

- Fault codes: `STALE_REF`, `LOCATOR_MISMATCH`, `HUMAN_GATE_VIOLATION`, `ASSERTION_FAILED`
- Report statuses: `FAIL`, `MISSING_EVIDENCE`, `PENDING_HUMAN_SIGNOFF`, `REFUSED_HUMAN_HANDOFF`, `REFUSED_POLICY`
- Exit codes: `compare_runs.mjs` returns `0` clean, `1` regression, `2` usage error; `target_app/server.mjs` returns `200`/`302`/`403`/`404`

### Gate and command contracts

`docs/build-contract.md` defines the canonical manifest. The parts contributors are most likely to touch:

- `RESULTS_DIR=results/final bash scripts/run_evals.sh` must exit `0` with the final line **exactly** `== all demo gates passed ==`.
- `node scripts/compare_runs.mjs <baseline> <candidate> [--tolerance 0.05]` exits `1` on pass-to-fail, missing scenario, or score drop beyond tolerance, `0` otherwise.
- `HUMAN_SIGNOFF=approved npm run pipeline` (`src/cli.mjs`) must fail closed under pending sign-off.
- Default-gate isolation: `playwright.config.ts` sets `testIgnore: '**/e2e/**'` so `npx playwright test` runs only the solidified `tests/login.spec.ts`; Level B uses `playwright.e2e.config.ts`; MCP and local-agent paths are separate opt-in scripts.

---

## Documentation → source map

When you edit one of these source files, check the corresponding doc.

| Source | Doc that pins it |
|---|---|
| `src/config.mjs` | `build-contract.md` config table; `08-configuration.md`; `system-architecture.md` validation decision table |
| `src/faults.mjs` | `system-architecture.md` failure taxonomy; `gate-report.md` negative controls |
| `src/cli-runner.mjs` | `runtime-probe.md` (CLI syntax), `06-how-it-works.md` step 2, `lessons-learned.md` on async spawning and Windows `.cmd` shims |
| `src/report.mjs` | `build-contract.md` (`HUMAN_SIGNOFF`), `06-how-it-works.md` step 3 |
| `src/solidify.mjs` / `tests/login.spec.ts` | `build-contract.md` regression runner decision; `target-state-spec.md` item 5 |
| `evals/scenarios.mjs` | `framework-notes.md` draft table; `07-scenarios.md`; `test-matrix/traceability.md` |
| `scripts/run_evals.sh` | `gate-report.md`, `verification.md`, `build-contract.md` manifest |
| `.github/workflows/ci.yml` | `docs/gate-report.md` hosted CI section; `10-limits.md` |
| `target_app/dashboard.mjs` | `docs/video-evidence.md` (live dashboard surface and live pass count) |

---

## Evidence vocabulary and retention

Three labels are used consistently; keep them consistent when you edit.

- **VERIFIED** — observed on this machine or in a named GitHub Actions run, with the command and outcome recorded.
- **NOT VERIFIED** — not executed, with the reason stated (no cloud keys, policy forbids external/production targets, tool not exposed, or local-only by design).
- **INFERRED** — a design decision recorded in `input-requirements.md` rather than derived from the source article.

Hosted CI IDs are pinned to the **last code-bearing commit** (`52718114072` on `2bd77fd`); `52665410161` is labelled historical Round 4 evidence. Docs-only commits do not get a new CI ID chased, per the rule imported from the upstream pack.

Retention policy (`build-contract.md`, `.gitignore`): small inspectable artifacts are committed under `results/sample/` (37 KB: `report.json`, `report.md`, `run_export.json`, `evidence/01-login.yml`, `02-products.yml`, `03-products.png`, `04-human-gate.yml`, `05-human-gate.png`), plus `assets/user-journey.gif` and the deterministic `data/cases.json` and `tests/login.spec.ts`. Regenerated outputs — `results/final/`, `results/probe-evidence/`, `results/regression-demo/`, Allure, video, live-model, promptfoo, MCP, local-agent — stay gitignored.

---

## Maintaining the docs

`node scripts/check_markdown.mjs` catches structural rot (broken relative links, malformed tables and fences, unresolved placeholders, and local `<img>` / `<iframe>` `src` paths). It does **not** catch numeric drift — that is what the gap-analysis rounds kept finding. The recurring drift sites, in the order they have bitten:

1. Hosted CI run ID and HEAD commit appearing in more than one place (`README.md`, `build-contract.md`, `evidence.md`, `verification.md`, `10-limits.md`, `gate-report.md`).
2. Observed durations and test counts (e.g. gate wall time, offline test count `29` → `32`, markdown file count `60` → `63`).
3. CLI installation wording — `playwright-cli@0.1.27` moved from a global install to a local `@playwright/cli@0.1.27` devDependency with a global fallback resolved in `src/cli-runner.mjs`.
4. Prompt inventory parity with the upstream pack (currently 7 reusable prompts under `prompts/`).
5. Claims about what does and does not exist (remote, PRs, MCP implementation) after those states change.

If a change makes a previously `NOT VERIFIED` item verifiable, update `build-contract.md` first (the contract), then `gate-report.md` / `verification.md` (the evidence), then the training-series summary pages.

---

## Known limitations

- **The "提效 80%" claim is not a benchmark.** `docs/input-requirements.md` (`FR-09`) and `docs/10-limits.md` record it as a promotional/course figure for the script-generation stage only; no third-party measurement exists. `docs/evidence.md` states plainly that no cloud-model claim is made.
- **CLI version coupling.** All CLI syntax in `docs/runtime-probe.md` and `docs/demo-runbook.md` matches the pinned `playwright-cli@0.1.27`. The article's `text-content` and `wait-for` do not exist in that version; `--help` wins.
- **Docs are not generated from code.** Except for `docs/system-architecture.md` (grounded in `codegraph` index output plus `file:line` reads), the docs are hand-maintained and validated only for structure, so consistency is a review responsibility.
- **Some linked pages are not in this module's source listing** — `docs/test-matrix/traceability.md`, `docs/user-journeys/UJ-*.md`, `docs/acceptance-criteria/UJ-*.md` are referenced by `01`–`11`, `traceability.md`, and the gap analysis, and are validated by `scripts/check_markdown.mjs`, but their contents must be read directly.
- **Layer selection is historical in places.** `docs/framework-notes.md` still lists Level B / video / live-model as "not selected"; that was true at Phase 1 and is superseded by `build-contract.md` and the Round 5–6 entries in `docs/gap-analysis.md`.