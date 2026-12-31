# Prompts & Templates

# Prompts & Templates

## Purpose

This module contains the **reusable, copy-paste prompt library** that drives the repository's build, documentation, and verification workflows. It is pure Markdown — there is no executable code, no exports, and no runtime call graph. Every prompt in this module is a *contract*: it tells an agent (typically working with the external `jeff-explore-code-skill`) what inputs to collect, what files to produce, what ordering to follow, and — most importantly — what it is **forbidden** to claim.

The module has two roles:

1. **Template instantiation** — prompts that customize this repository's structure (Playwright-CLI + Skills POC) for a new target, or select which evidence layers to build.
2. **Deliverable generation** — prompts that produce the repository's documentation set: system architecture, user journeys, acceptance criteria, E2E plans, Playwright implementations, video evidence, and training docs 01–11.

Because these files are instructions rather than code, correctness is judged by two things only: whether the prompt *fully specifies* its inputs and outputs, and whether it *enforces evidence honesty* so that generated artifacts never contain fabricated results.

## File inventory

| File | Role | Consumes | Produces |
|---|---|---|---|
| `prompts/build-poc-from-scratch.md` | Adoption prompt for this repository (`ai-playwright-demo`) | Existing POC tree | A re-targeted POC with new fixtures, target app, scenarios, checks, and evidence |
| `prompts/reuse-poc-template.md` | General adapter prompt for the external CodeFlow template pack | Any target repo + pack | Adapted POC with target-specific seams and layers |
| `template/poc-build-prompt.md` | **Single-entry builder** for greenfield POCs | Linked specification + pack | Full Phase 0–8 POC repository |
| `prompts/generate-system-architecture.md` | URL-driven architecture document generator | URL/path + local checkout | `docs/system-architecture.md` (Parts I–IV) |
| `prompts/generate-user-journey-e2e-plan.md` | Journey → acceptance-criteria → E2E planner | Real UI/entry surface | `docs/user-journey-e2e-plan.md`, `docs/user-journeys/UJ-*.md`, `docs/acceptance-criteria/UJ-*.md`, `docs/test-matrix/traceability.md` |
| `prompts/implement-user-journey-e2e-playwright.md` | Implements the planned E2E journeys | Journey/AC plan + real UI command | `tests/e2e/`, PNGs, Playwright traces, evidence doc updates |
| `prompts/record-user-journey-video-evidence.md` | Narrated/subtitled video + GIF evidence | Recorded journeys + real UI | MP4 (H.264/AAC), SRT/VTT, manifest/index/summary, silent GIF |
| `prompts/generate-docs.md` | Training documentation set 01–11 | Source, tests, commands, evidence docs | `docs/01-overview.md` … `docs/11-quality-checklist.md` |

## Architecture

The prompts form a directed pipeline: the builder produces a repository, and the generation prompts produce its documents. Each stage consumes the previous stage's *observed evidence*, never its own assertions.

```mermaid
flowchart TD
    SPEC[Linked specification URL] --> BUILDER[template/poc-build-prompt.md]
    PACK[External pack: rebuild-from-scratch.md, template-adoption-guide.md, starter/] --> BUILDER
    BUILDER --> POC[POC repository]

    POC --> ARCH[prompts/generate-system-architecture.md]
    POC --> PLAN[prompts/generate-user-journey-e2e-plan.md]
    PLAN --> E2E[prompts/implement-user-journey-e2e-playwright.md]
    E2E --> VID[prompts/record-user-journey-video-evidence.md]

    POC --> DOCS[prompts/generate-docs.md]
    ARCH --> DOCS
    E2E --> DOCS
    VID --> DOCS
```

`prompts/build-poc-from-scratch.md` and `prompts/reuse-poc-template.md` are **alternatives**, not sequential stages: the former re-targets *this* repository, the latter re-targets the *external CodeFlow template*.

## Choosing a prompt

Start here when deciding which file to hand to an agent.

| Situation | Prompt to use |
|---|---|
| Building a brand-new POC from a linked specification | `template/poc-build-prompt.md` |
| Adapting this repository's Playwright-CLI + Skills POC to a new target | `prompts/build-poc-from-scratch.md` |
| Adopting the external CodeFlow template pack for a different domain | `prompts/reuse-poc-template.md` |
| Writing or refreshing `docs/system-architecture.md` from a URL | `prompts/generate-system-architecture.md` |
| The POC has a real UI and needs journeys, criteria, and an E2E plan | `prompts/generate-user-journey-e2e-plan.md` |
| The journeys are planned and need real Playwright implementations | `prompts/implement-user-journey-e2e-playwright.md` |
| Video/GIF evidence is explicitly in scope | `prompts/record-user-journey-video-evidence.md` |
| Refreshing the training docs 01–11 | `prompts/generate-docs.md` |

## `template/poc-build-prompt.md` — the single-entry builder

This is the largest and most load-bearing prompt. It is the only file intended to be used end-to-end from an empty destination.

**Inputs** are declared as a bracketed template with a required/optional table: `Linked specification`, `Target repository`, `Stack constraints`, `Evidence scope`, `Allowed dependencies / offline policy`, `Existing code/tests to preserve`, `Architecture review URL`, and `Evidence artifact retention`.

**Order of operations** enforces a strict phase sequence: read the pack contracts → establish repository hygiene (Git baseline commit, `AGENTS.md`, `CLAUDE.md`) → complete Step 0 (`docs/input-requirements.md`, `docs/build-contract.md`, `docs/traceability.md`) → write specs and a plan → execute Phases 0–8 → refresh docs → run Phase 8 final verification → report commit/push/hosted status honestly.

Three blocks in this file carry most of the enforcement value:

- **`REQUIRED COMMAND CONTRACT`** — fixes the exact command surface: offline tests, the gate `RESULTS_DIR=results/final bash scripts/run_evals.sh` which must exit `0` **and** print the final line exactly `== all demo gates passed ==`, regression compare exiting `1` on regression and `0` when reverted, plus probe exit codes.
- **`REQUIRED PHASE 0-8 EVIDENCE CONTRACT`** — per-phase acceptance detail, gated on the selected evidence scope (Level A gate-only through Phase 5–7 UI/E2E/Allure, video/GIF, and live model layers).
- **`REQUIRED REPO AND EVIDENCE CONTRACT`** — structural invariants: Git baseline, no nested starter duplicate, committed small results under `results/sample/` or `assets/`, regenerated outputs gitignored, resolving Markdown links.

The **Completion checklist** at the bottom mirrors the contracts item-by-item so an agent can self-audit. Note the deliberate open-ended items: hosted CI and live-smoke runs must be reported as **NOT VERIFIED** unless actually observed.

### Evidence-scope levels

The builder's optional layers are selected via `Evidence scope`, and each has its own contract section:

| Level | Scope string | Adds |
|---|---|---|
| A | `gate only` | Deterministic target, scenarios, checks, probe, one-command gate, regression compare |
| B | `+ real UI/E2E/Allure` | Local dashboard invoking real subprocesses; Playwright fixture with dedicated port, health check, fresh context; PNGs + traces attached with MIME `application/vnd.allure.playwright-trace`; directory **and** single-file reports browser-verified |
| B+ | `+ walkthrough video/GIF` | 1920×1080 browser chapters, timed SRT/VTT, ffmpeg H.264/AAC mux with burned subtitles, ffprobe/frame verification, palettegen/paletteuse GIF |
| C | `+ live model/eval layers` | Approved local model runtime probe, judge calibration on labelled good/bad cases, marker-live tests excluded from default offline pytest |

The deterministic gate must remain **model-free and green** at every level.

## `prompts/build-poc-from-scratch.md` — re-targeting this repository

A compact, numbered adaptation recipe for `ai-playwright-demo`. It is the shortest prompt in the module and is tightly coupled to this repository's actual tree, so it is the most reliable reference for the POC's invariants:

- Replace `data/requirement.json` and `data/fixtures.json` with **synthetic, redacted** fixtures; never production hosts, real accounts, captcha bypasses, or secrets.
- Replace `target_app/server.mjs` with a local loopback replica, **preserving** `/health`, the login→landing redirect, and `/human-gate` refusal.
- Update `skills/requirements-to-cases/SKILL.md` and `src/requirements-to-cases.mjs` to the new requirement schema.
- Keep `evals/adapter.mjs::makeCaseFor` as the **single seam** calling real `playwright-cli`; preserve the invariants: snapshot-first, latest-ref, re-snapshot-on-change, screenshot, human sign-off.
- Regenerate `tests/login.spec.ts` via `node scripts/solidify.mjs`.
- Verify with `npm test`, `node scripts/probe_target.mjs`, `RESULTS_DIR=results/final bash scripts/run_evals.sh` (final marker `== all demo gates passed ==`), `node scripts/prepare_regression_demo.mjs`, both `node scripts/compare_runs.mjs` invocations (exit `1` / exit `0`), and `node scripts/check_markdown.mjs`.

This file is the authoritative cross-reference between the abstract contracts in `template/poc-build-prompt.md` and concrete file paths in this repository.

## `prompts/reuse-poc-template.md` — adapter prompt

The general-purpose counterpart to the build prompt. Its header explicitly scopes it: **use it to adapt the existing template; use `template/poc-build-prompt.md` (or the `jeff-poc-from-scratch` skill) to build from scratch.**

Its distinctive input is `Target type` (`deterministic app | workflow/orchestration POC | LLM app | RAG | tool agent | other`) and `Side effects to guard` (`read-only | sandbox | temporary state | none`). Its workflow insists on two artifacts before any code is written — the Step 0 trio (`docs/input-requirements.md`, `docs/build-contract.md`, `docs/traceability.md`) and the current/target state specs (`docs/current-state-spec.md`, `docs/target-state-spec.md`) — and on deleting leftover sample-domain strings after copying the starter.

## `prompts/generate-system-architecture.md` — architecture document generation

The most procedurally detailed prompt in the module. It is structured as **Phase 1 → Phase 2 → Phase 3** with explicit rules per phase.

- **Phase 1 — Resolve source and evidence.** Records exact URL, retrieval date, access result, resolved branch/commit, clean/dirty state. For spec pages, cites section headings/anchors. For repos without a local checkout, clones to a temporary/user-level path without modifying the source. It also requires *distinguishing* tool states: an unavailable tool is not the same as an empty result (its example: `gh pr list` → `[]` because no PRs exist is a **verified empty result**, not a missing tool), and neither is the same as a verified native alternative such as `git log`/`git blame`.
- **Phase 2 — Investigate with `jeff-explore-code-skill`.** Traces call paths from entry point to downstream calls, side effects, error branches, and exit codes; requires `file:line` citations; forbids inferring causation from recency alone.
- **Phase 3 — Write or update.** Produces the four Parts: I (System Architecture), II (System Detailed Design), III (User Journeys), IV (Verification Tooling Inventory). Each Part has a bullet list of required subsections.

CodeGraph handling is spelled out concretely: if the `codegraph_explore` MCP tool is absent but the CLI is installed, run `codegraph init --local-only -y <repo>` and `codegraph explore "<query>" -p <repo>`, record the observed output, and otherwise mark CodeGraph-dependent claims **NOT VERIFIED**.

The **Output validation checklist** enumerates the completion conditions, including that Mermaid diagrams use actual component/symbol names, that no secrets or real PII appear, and that existing sections/links are preserved on update.

## Journey and E2E prompts

These three prompts form a strict plan → implement → record sequence. Each explicitly forbids fabricating a UI or mocking target behavior.

### `generate-user-journey-e2e-plan.md`

Planning only — *"Do not modify source code while planning."* It requires inspecting the **real** UI/entry surface first (actors, preconditions, real controls/subprocesses, success signals, failure/recovery paths), then defining 4–8 journeys with IDs (`UJ-001…`), writing Given/When/Then acceptance criteria mapped to real journey steps, tests, and evidence artifacts, and specifying the Playwright plan: session fixture with startup/health check, dedicated port, fresh context per test, real backend calls, screenshots at meaningful steps, and a per-test trace.

### `implement-user-journey-e2e-playwright.md`

Implements the plan against the real UI. Key requirements: one real journey per test with meaningful selectors/roles; every button/action invokes real backend or subprocess behavior; **no mocked target responses in gated tests**; PNG screenshots plus a Playwright trace per test attached to the evidence report (for Allure, MIME `application/vnd.allure.playwright-trace`). Step 6 is the escape hatch: if no real UI or required browser is available, **stop and report the blocker** — never claim E2E passed.

### `record-user-journey-video-evidence.md`

Only usable when a real UI and recorded evidence already exist. It is unusually specific about capture quality because these are the failure modes that produce misleading footage:

- Show the **real UI, dashboard, and tooling** — never terminal logs, static evidence cards, or synthesized JSON pages as a stand-in.
- 1280×720 or 1920×1080; burned-in captions compact (about 12 pt at 720p, bottom margin) so the UI stays unobstructed; API responses appear only as supporting views.
- Full-page scroll handling for tall pages; time-lapse only long waits while retaining real interaction footage; trim trailing static tails; decode/filter concat for mixed containers.
- Verify with `ffprobe` plus audio/frame checks: duration, resolution, codecs, audio track, caption count, distinct frames, minimum duration, file size.
- GIF: native resolution (`>= 1280×720`), `>= 4 fps`, `>= 128` palette colors, bounding size with an explicit speed-up (`setpts=PTS/8`) **rather than** downscaling to a tiny preview; state that the GIF is silent.
- Large media is not committed unless explicitly requested; un-rerun paths are **NOT VERIFIED**.

## `prompts/generate-docs.md` — training docs 01–11

Generates or refreshes the fixed eleven-file training set, with the scope of each file enumerated inline:

| File | Scope |
|---|---|
| `docs/01-overview.md` | Purpose, scope, key capabilities, limits |
| `docs/02-prerequisites.md` | Runtime/tooling requirements and verified versions |
| `docs/03-architecture.md` | Training overview + Mermaid diagram linking to `docs/system-architecture.md` |
| `docs/04-installation.md` | Setup/dependency commands and env/config |
| `docs/05-user-guide.md` | CLI/API usage, human gates, core workflows |
| `docs/06-demo-scenarios.md` | Scenario table and expected highlights |
| `docs/07-hands-on-labs.md` | Safe exercises using real commands |
| `docs/08-verification.md` | Commands and links to observed evidence |
| `docs/09-troubleshooting.md` | Observed error conditions and resolutions |
| `docs/10-faq.md` | Scope/behavior questions |
| `docs/11-quality-checklist.md` | Checked/unchecked quality items with evidence |

Its inputs are the source tree plus the evidence docs (`docs/evidence.md`, `docs/gate-report.md`, `docs/verification.md`, `README.md`, tests/evals/scripts). Requirement 5 — *preserve existing user content; update only requested files or clearly stale facts* — makes this prompt safe to re-run incrementally.

## Cross-cutting invariants

These rules recur across every prompt in the module and should be treated as the module's contract:

**Evidence labelling.** Observed results are **VERIFIED**; unexecuted, unavailable, hosted-only, or inferred claims are **NOT VERIFIED** or explicitly labelled inference. No prompt permits an unobserved pass, count, duration, screenshot, report, or CI run to be asserted.

**No fabrication.** Explicitly prohibited across the prompts: pass counts, scores, thresholds, screenshots, reports, CI runs, hosted status, test results, durations, UI controls, and user research.

**Real calls only.** Gated and E2E paths must invoke real targets; mocked target responses are forbidden in gated tests.

**Synthetic data only.** Synthetic/redacted fixtures; no secrets, tokens, credentials, real PII, or private URLs.

**Exact exit-code semantics.** The gate exits `0` only on success and must end with the literal line `== all demo gates passed ==`; `compare_runs.mjs` exits `1` on regression and `0` when reverted.

**Scope accounting.** Omitted or unsupported layers must be recorded as `NOT APPLICABLE` / out-of-scope rather than left implicit — the builder requires "accepted vs out-of-scope layers" in `docs/build-contract.md`.

**Blocker handling.** Ambiguity is resolved with at most *one* concise blocking question; if a linked document is inaccessible, the agent reports it rather than guessing.

## External dependencies

Several prompts reference artifacts **outside** this repository under `D:/dev/codeflow-demo/`. These are intentional absolute references, not broken relative links:

- `D:/dev/codeflow-demo/template/rebuild-from-scratch.md` — build contract, phase gates, command manifest, evidence rules.
- `D:/dev/codeflow-demo/template/template-adoption-guide.md` — layer selection, adapter seam, audit checklist, handoff report.
- `D:/dev/codeflow-demo/template/starter/` — runnable deterministic baseline.
- `D:/dev/codeflow-demo/plugins/jeff-codeflow-poc-template/skills/jeff-poc-from-scratch/SKILL.md` — the from-scratch workflow packaged as an invocable skill / `/build-poc-from-scratch` command.

Within the repository, the local counterparts are `docs/build-contract.md` and `docs/framework-notes.md`, and `template/poc-build-prompt.md` carries a local copy of the build-prompt assets. The `jeff-explore-code-skill` is assumed available to the agent (and its `/gap` and `/plan` commands are recommended when comparing against a reference repo).

A POC target that lacks access to the external pack can still use `prompts/build-poc-from-scratch.md` plus the local `docs/` counterparts.

## Contributing to this module

- **Keep prompts self-contained.** Each file must be usable by pasting a single fenced `text` block (plus the surrounding input table and checklist). Avoid cross-references that require reading another prompt to be actionable.
- **Declare every input.** New prompts should follow the established pattern: a `Required inputs` table with `Required` = yes/optional and a `Meaning` column, then a `Copy-paste prompt` block with `<BRACKETED>` placeholders, then a checklist.
- **Encode enforcement, not just intent.** Rules that matter operationally (exit codes, exact markers, MIME types, resolution/fps/palette floors, timeouts) belong in the prompt text verbatim.
- **Name real symbols.** When a prompt references repository internals, use actual paths and identifiers — e.g. `evals/adapter.mjs::makeCaseFor`, `target_app/server.mjs`, `scripts/solidify.mjs` — as `build-poc-from-scratch.md` does.
- **Respect the placeholder tension.** These files deliberately contain `<...>` tokens; that is their contract. When editing, re-run `node scripts/check_markdown.mjs` and confirm links, table column counts, and code fences still validate, and remember the "no unresolved placeholders" rule applies to *generated documents*, not to the prompts themselves.
- **Prefer Mermaid over ASCII art** for any diagram added to a prompt or generated doc, and use real component names as node labels.

## Limitations

- No prompt in this module executes or tests anything; their quality is only observable through the artifacts they produce.
- The absolute `D:/dev/codeflow-demo/...` references are machine-specific. A contributor on another machine must relocate or re-point those references; the prompts document this as an intentional external-pack link rather than a broken relative path.
- Prompts that require a real UI (`generate-user-journey-e2e-plan.md`, `implement-user-journey-e2e-playwright.md`, `record-user-journey-video-evidence.md`) hard-stop when the surface is unavailable by design — their value depends on the surrounding repository actually exposing a real entry point.
- `prompts/generate-system-architecture.md` and `prompts/reuse-poc-template.md` depend on the external `jeff-explore-code-skill` and, for the architecture prompt, optionally on a `codegraph_explore` MCP tool or the `codegraph` CLI; behavior when those are absent is specified (degrade to targeted reads and label claims **NOT VERIFIED**) but not verified here.