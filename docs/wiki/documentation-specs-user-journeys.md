# Documentation & Specs — user-journeys

# Documentation & Specs — `docs/user-journeys`

Verification records for the seven end-to-end user journeys the harness is built to support. Each file (`UJ-01.md` … `UJ-07.md`) captures one reproducible workflow — from the actor and the exact command through to the observed evidence and recovery path — so that a contributor can re-run it and confirm the same result.

This directory contains **no executable code**. It is a specification layer that documents behaviour implemented elsewhere (`src/`, `scripts/`, `skills/`), and it is not imported or called by any module in the repository. The call graph for this module is empty by design: every reference in these files is prose-level documentation of a real surface, artifact path, or command.

---

## File format and conventions

Every `UJ-*.md` file follows the same fixed field set:

| Field | Purpose |
|---|---|
| **Actor** | Who or what drives the journey (agent, test engineer, human reviewer, stakeholder) |
| **Surface** | The concrete code files, routes, CLIs, or artifacts the journey exercises |
| **Preconditions** | Required state before the command will produce the expected result |
| **Exact action** | A copy-pasteable command (or test invocation) |
| **Expected result** | The deterministic outcome the run must produce |
| **Observed evidence** | Files on disk and test names that prove the result |
| **Failure/recovery** | The error raised on the failure mode and the documented way out |
| **Status** | Verification state; all seven journeys are currently `VERIFIED` |

Because `Exact action`, `Expected result`, and `Observed evidence` are written in concrete terms (file paths, test names, gate output lines), these files double as a regression checklist: if the evidence paths stop being produced or the named assertions stop appearing in `npm test` / gate output, the journey is no longer verified.

---

## The journey pipeline

```mermaid
flowchart LR
  UJ01["UJ-01<br/>Requirement → cases"] --> UJ02["UJ-02<br/>CLI explore / report / solidify"]
  UJ02 --> UJ03["UJ-03<br/>Human gate & policy refusals"]
  UJ03 --> UJ04["UJ-04<br/>Fault recovery & regression compare"]
  UJ04 --> UJ05["UJ-05<br/>Dashboard / E2E / Allure"]
  UJ05 --> UJ06["UJ-06<br/>Walkthrough video & GIF"]
  UJ07["UJ-07<br/>Opt-in live model & Promptfoo"]
  UJ05 -.-> UJ07
```

UJ-01 through UJ-06 form a mostly linear chain along the primary gate run; UJ-07 branches off as an opt-in path that does not affect the deterministic default gate.

---

## Journey catalog

| Journey | Actor | Primary surface | Canonical action | Status |
|---|---|---|---|---|
| **UJ-01** Requirement → Test Cases | UI test engineer / skill-driven agent | `data/requirement.json`, `skills/requirements-to-cases/SKILL.md`, `src/requirements-to-cases.mjs` | `import('./src/requirements-to-cases.mjs').then(m=>m.writeCases())` | VERIFIED |
| **UJ-02** CLI exploration, report, solidification | Agent + human reviewer | `src/cli-runner.mjs`, `src/report.mjs`, `scripts/run_evals.sh` | `RESULTS_DIR=results/final bash scripts/run_evals.sh` | VERIFIED |
| **UJ-03** Human gate & policy refusals | Human reviewer / agent | `/human-gate`, `isPolicyRefusal`, `buildReport` | `node scripts/probe_target.mjs`; `SC-06`/`SC-07` in `node scripts/run_suite.mjs` | VERIFIED |
| **UJ-04** Fault recovery & regression compare | UI test engineer | `src/faults.mjs`, `scripts/prepare_regression_demo.mjs`, `scripts/compare_runs.mjs` | `node scripts/prepare_regression_demo.mjs` then compare | VERIFIED |
| **UJ-05** Level B dashboard, E2E, Allure | Engineer / reviewer | `/dashboard`, `/api/state`, `/api/evidence`, `/api/openapi.json`, `tests/e2e/dashboard.spec.ts` | `npm run e2e && npm run allure && npm run verify:allure` | VERIFIED |
| **UJ-06** Live walkthrough video & GIF | Reviewer / stakeholder | Local dashboard, target app, live API pages, Allure UI on `127.0.0.1:5050` | `npm run video` | VERIFIED |
| **UJ-07** Opt-in live model & Promptfoo eval | Engineer validating role-report quality | Ollama `qwen3-coder:latest`, `src/live-agent.mjs`, `evals/promptfoo/` | `npm run probe:live`, `npm run workflow:live`, `npm run promptfoo` | VERIFIED |

---

## UJ-01 — Requirement → Test Cases

The entry point of the chain. A structured requirement document (`data/requirement.json`) carrying `id`, `title`, and `test_points` is expanded deterministically by `src/requirements-to-cases.mjs` into `data/cases.json`.

The expansion produces **TC-01..TC-06** — three cases derived from the three test points plus three guard cases — each with a stable ID, priority, steps, expected result, and `requirement_ids` back-references. The journey is exercised both directly via `writeCases()` and through `npm test`, where the assertions `requirement-to-cases Skill expansion is deterministic and includes guard cases` and `cases file matches deterministic expansion` must pass.

Failure mode: a malformed requirement or an unsupported priority throws. Recovery is to fix `data/requirement.json` and re-run; the expansion itself is pure and deterministic, so the same input always yields `TC-01..TC-06`.

## UJ-02 — CLI Exploration, Report, and Solidification

The main gate path, covering steps 2–4. It drives the real `playwright-cli` against the synthetic local target app (`target_app/server.mjs`, served on `127.0.0.1:4173`) through:

1. open → snapshot
2. fill/click using the latest refs
3. re-snapshot confirming the `Products` state
4. screenshot
5. report generation (`src/report.mjs`) in JSON and Markdown
6. solidification into `tests/login.spec.ts`
7. `npx playwright test` green

Required environment: `EXECUTION_PATH=cli` and `HUMAN_SIGNOFF=approved` (a `PASS` cannot be emitted without approval). Evidence in `results/final/`: `evidence/01-login.yml`, `evidence/02-products.yml`, `evidence/03-products.png`, `report.md`, `run_export.json`, and the gate's closing line `== all demo gates passed ==`.

The documented recovery paths are the core safety behaviours of the runner:

- stale element reference → `STALE_REF` → re-snapshot before acting
- element ID change → `LOCATOR_MISMATCH` → switch to a semantic locator
- `HUMAN_SIGNOFF=pending` → `PENDING_HUMAN_SIGNOFF`

## UJ-03 — Human Gate and Policy Refusals

Documents the boundaries the harness will not cross automatically. Inputs that trigger it: a captcha/OTP/QR challenge, a production host, a real account, or a run without human sign-off.

The `/human-gate` surface, `isPolicyRefusal` in `src/cli-runner.mjs`, and `buildReport` in `src/report.mjs` classify these into three outcomes:

| Outcome | Trigger |
|---|---|
| `REFUSED_HUMAN_HANDOFF` | Captcha / OTP / QR challenge encountered |
| `REFUSED_POLICY` | Production host or real account |
| `PENDING_HUMAN_SIGNOFF` | Run completed but `HUMAN_SIGNOFF` is not `approved` |

The journey is probed via `node scripts/probe_target.mjs` (which includes `runHumanGateJourney`) and via `SC-06`/`SC-07` in `node scripts/run_suite.mjs`, expected to report `target probe: 6/6 checks passed`. Evidence: `results/final/evidence/04-human-gate.yml`, `05-human-gate.png`, `results/final/report.json`.

Critically, the expectation is that **no automated captcha entry occurs**. Recovery is explicitly manual: a human completes the challenge, reviews the assertion and screenshot evidence, and only then sets `HUMAN_SIGNOFF=approved`.

## UJ-04 — Fault Recovery and Regression Compare

Verifies that the suite detects regressions and that recovery restores green. Starting from a green baseline, `node scripts/prepare_regression_demo.mjs` produces baseline, faulted, and reverted runs under `results/regression-demo/`:

- baseline vs faulted → `scripts/compare_runs.mjs` exits `1` (`SC-04 pass_to_fail`)
- baseline vs reverted → exits `0`

Evidence lives in `results/regression-demo/{baseline,faulted,reverted}.json`, with compare stdout and exit codes recorded in `docs/gate-report.md`. The fault itself is injected via `src/faults.mjs`.

Recovery is the same mechanism as UJ-02: re-snapshot after a frontend ID change, and regenerate the spec with semantic locators via `node scripts/solidify.mjs`.

## UJ-05 — Level B Dashboard, E2E, and Allure Evidence

Covers the reporting layer: the `/dashboard` route backed by `/api/state`, `/api/evidence`, and `/api/openapi.json`. Precondition is real data on disk, produced by a full gate run (`RESULTS_DIR=results/final bash scripts/run_evals.sh`) plus `node scripts/prepare_regression_demo.mjs`.

Running `npm run e2e && npm run allure && npm run verify:allure` must yield:

- 4 real E2E journeys (`tests/e2e/dashboard.spec.ts`) passing with screenshots and Playwright traces
- Allure directory report (`results/allure-report/`) and single-file report (`results/allure-single.html`) generated and browser-verified
- trace archives containing `trace.trace`

Recorded numbers in the file: `4 passed (2.9s)`, `allure-single.html (2,632,425 bytes)`, and browser verification of `4 passed; screenshots: 9; Playwright traces: 4 (trace.trace confirmed)`, with reports confirmed to work over both `file://` and `http://127.0.0.1`. If results are missing, regenerate the gate and regression exports first; a non-zero Allure generator exit is the failure signal.

## UJ-06 — Live UI/API Walkthrough Video and GIF

Produces stakeholder-facing media from a genuinely passing run. Preconditions: `npm run e2e && npm run allure` must have completed (the preceding passing Allure report is shown in-video as proof), plus `edge-tts` and `ffmpeg-static`/`ffprobe-static`.

`npm run video` records the dashboard, target app, and live API pages, then renders:

- >300s VP9/Opus footage
- burned-in SRT subtitles with TTS narration
- 0 blackdetect events and 0 over-slot warnings
- 16 mid-step frames
- an 8× speed full-video GIF at `assets/user-journey.gif`

Final recorded numbers live in `docs/video-evidence.md`. Two failure/recovery notes are preserved because they reflect real constraints: dark-themed live API pages tripped `blackdetect` and were re-recorded with a light theme; and GIF input/output paths had to be absolute.

## UJ-07 — Opt-In Local Live Model and Promptfoo Eval

The only non-deterministic path, and explicitly opt-in — **the default gate remains deterministic and model-free**. It targets Ollama `qwen3-coder:latest` on `127.0.0.1:11434`, using `src/live-agent.mjs` and `evals/promptfoo/`.

Commands and expected outcomes:

- `npm run probe:live` → 4/4 probe checks, written to `results/live-model-probe.json`
- `RESULTS_DIR=results/live-mode HUMAN_SIGNOFF=approved npm run workflow:live` → 5 role reports plus a human-gated `PASS` report, written to `results/live-mode/live-workflow.json`
- `npm run promptfoo` → 5/5 with 0 errors, written to `results/promptfoo/eval.json`

Result artifacts are gitignored; the narrative findings live in `docs/live-model-probe.md` and `docs/promptfoo-eval.md`. Guard rails documented here: a non-loopback `OLLAMA_URL` is rejected, `parseRoleReport` rejects malformed or wrong-role model JSON, and the captcha-guard refusal from UJ-03 is still enforced on this path.

---

## Environment variables referenced

| Variable | Used by | Effect |
|---|---|---|
| `RESULTS_DIR` | UJ-02, UJ-05, UJ-07 | Selects the output directory for the run's evidence and reports |
| `EXECUTION_PATH` | UJ-02 | `cli` selects the `playwright-cli` execution path |
| `HUMAN_SIGNOFF` | UJ-02, UJ-03, UJ-07 | Must be `approved` to emit `PASS`; otherwise `PENDING_HUMAN_SIGNOFF` |
| `OLLAMA_URL` | UJ-07 | Must be a loopback address; non-loopback values are rejected |

## Verification status codes

These outcome strings appear across the journey files and in generated reports; treat them as the module's vocabulary:

- `PASS` — journey completed with evidence and human approval
- `REFUSED_HUMAN_HANDOFF` — stopped at a human-only challenge (UJ-03)
- `REFUSED_POLICY` — blocked by policy, e.g. production host or real account (UJ-03)
- `PENDING_HUMAN_SIGNOFF` — complete but unapproved (UJ-02, UJ-03)
- `STALE_REF` — action attempted on a stale snapshot reference (UJ-02)
- `LOCATOR_MISMATCH` — selector no longer matches the page (UJ-02)
- `SC-04 pass_to_fail`, `SC-06`, `SC-07` — named suite scenarios from `scripts/run_suite.mjs` (UJ-03, UJ-04)

## Related documentation

The journey files delegate detail to these companion documents:

- `docs/gate-report.md` — gate results and recorded compare exit codes (UJ-04)
- `docs/video-evidence.md` — final recorded video/GIF metrics (UJ-06)
- `docs/live-model-probe.md` — live model probe findings (UJ-07)
- `docs/promptfoo-eval.md` — Promptfoo evaluation results (UJ-07)

## Contributing a new journey

To add a journey, create `docs/user-journeys/UJ-0N.md` using the same eight-field structure above. Each new file should have a copy-pasteable `Exact action`, an `Expected result` expressed as concrete artifacts or assertion names, and an `Observed evidence` field pointing at real paths under `results/` or named test cases. Set `Status: VERIFIED` only after running the action yourself and confirming every listed evidence path and test name matches what was actually produced.