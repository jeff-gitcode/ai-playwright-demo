# Documentation & Specs — acceptance-criteria

# Documentation & Specs — Acceptance Criteria

## Purpose

`docs/acceptance-criteria/` holds the human-readable acceptance contract for the project's seven user journeys (UJ-01 … UJ-07). Each file enumerates the concrete, checkable criteria that must hold for that journey to be considered complete, names the automated verification that proves each criterion, and records its current status.

The directory is a **documentation-only module**: it contains no executable code, is not imported anywhere, and participates in no runtime call graph. Its value is traceability — it is the single place a contributor can go to answer "what does 'done' mean for this journey, and which test or script proves it?"

## File layout and format

One Markdown file per journey, named by journey ID:

```
docs/acceptance-criteria/
├── UJ-01.md
├── UJ-02.md
├── UJ-03.md
├── UJ-04.md
├── UJ-05.md
├── UJ-06.md
└── UJ-07.md
```

Every file opens with an H1 heading (`# Acceptance Criteria — UJ-0X`) followed by a single Markdown table with four fixed columns:

| Column | Meaning |
|---|---|
| `ID` | Stable criterion identifier in the form `AC-UJ0X-N`, unique across the directory. |
| `Criterion` | The assertion, phrased so it can be objectively checked. Uses backticks for concrete artifacts, field names, env vars, error codes and commands. |
| `Verified by` | The tests, npm scripts, scenario IDs (`SC-0X`), or artifact paths that demonstrate the criterion. |
| `Status` | Currently `VERIFIED` on all 28 criteria. |

Criterion IDs are the stable references reused in commit messages, review notes, and gate reports. Do not renumber them; if a criterion is superseded, keep the ID and update the criterion text.

## Journey index

| File | Journey theme | Criteria |
|---|---|---|
| `UJ-01.md` | Deterministic test-case expansion from requirements | AC-UJ01-1 … 4 |
| `UJ-02.md` | Real `playwright-cli` execution, evidence capture, report, and test solidification | AC-UJ02-1 … 5 |
| `UJ-03.md` | Human-gate safety: captcha/OTP refusal, policy guards, sign-off semantics | AC-UJ03-1 … 4 |
| `UJ-04.md` | Fault injection and config-option enforcement | AC-UJ04-1 … 4 |
| `UJ-05.md` | Dashboard, browser E2E suites, Allure reporting, zero-token default gate | AC-UJ05-1 … 4 |
| `UJ-06.md` | Journey video, narration, frame inspection, GIF preview | AC-UJ06-1 … 4 |
| `UJ-07.md` | Model isolation and live-probe workflows | AC-UJ07-1 … 4 |

## What each journey asserts

### UJ-01 — Requirement expansion

Guards the `requirements` pipeline. `data/cases.json` must contain exactly one `TC-*` case per requirement test point plus 3 guard cases (AC-UJ01-1), each carrying `id`, `priority`, `steps`, `expected_result`, and `requirement_ids` (AC-UJ01-2). Expansion must be byte-deterministic for identical inputs (AC-UJ01-3), and invalid requirement or priority values must be rejected (AC-UJ01-4). All four are verified by `tests/requirements.test.mjs`; guard coverage is additionally tied to `SC-03`.

### UJ-02 — CLI execution and reporting

Requires that real `playwright-cli` (not a stub) performs `open`, `snapshot`, `fill`, `click`, `screenshot`, `close` (AC-UJ02-1), that `.yml` snapshots and `.png` screenshots land under `RESULTS_DIR/evidence/` (AC-UJ02-2), and that navigation invalidates old refs — confirmed by a fresh snapshot resolving `Products` (AC-UJ02-3). The generated report must carry passed/failed counts, the failed element, snapshot and screenshot paths, and sign-off status (AC-UJ02-4). Finally, the solidified `tests/login.spec.ts` must pass `npx playwright test` with **zero CLI or model calls** (AC-UJ02-5), which is what keeps the default gate token-free.

### UJ-03 — Human gate and policy

Codifies the safety invariants. Captcha/OTP/QR flows must refuse automated solving and hand off to a human — evidenced by the `/human-gate` endpoint returning `POST 403` (AC-UJ03-1). Production hosts and real accounts are refused by policy (AC-UJ03-2). `HUMAN_SIGNOFF=pending` must yield `PENDING_HUMAN_SIGNOFF` and never `PASS` (AC-UJ03-3). The `human_gate_bypass` fault must raise `HUMAN_GATE_VIOLATION` (AC-UJ03-4).

### UJ-04 — Faults and configuration contract

Pins the error vocabulary and config surface: `stale_ref` → `STALE_REF` (AC-UJ04-1), `id_change` → `LOCATOR_MISMATCH` (AC-UJ04-2), `scripts/compare_runs.mjs` exit codes `1` on a faulted export and `0` on a reverted one (AC-UJ04-3), and full enforcement of every documented config/env option with paired supported/rejected tests, cross-referenced against `docs/build-contract.md` (AC-UJ04-4). Verification lives in `tests/faults.test.mjs`, `tests/cli-runner.test.mjs`, `tests/config.test.mjs`, and `docs/gate-report.md`.

### UJ-05 — Dashboard, E2E, and reporting

The dashboard (`target_app/dashboard.mjs`) must read real `/api/state` derived from on-disk reports and exports, with no mocked results (AC-UJ05-1). Four browser journeys must pass under `npm run e2e` with screenshots and Playwright traces (AC-UJ05-2). `npm run allure` must produce both the Allure directory and a standalone single-file HTML report, browser-verified over `file://` and HTTP via `npm run verify:allure` (AC-UJ05-3). The deterministic gate must remain 0-token, running only `tests/login.spec.ts` (AC-UJ05-4).

### UJ-06 — Journey video evidence

Constrains the evidence artifacts: a video longer than 300 s, VP9 + Opus, zero black events, and non-`Inf` mean volume (AC-UJ06-1); TTS narration plus burned-in SRT derived from `journey-timeline.json` with zero over-slot warnings (AC-UJ06-2); 16 mid-step frames visually inspected, backed by a live Allure run proof (AC-UJ06-3); and an 8× full-video GIF at `assets/user-journey.gif`, deliberately placed outside the evidence directories (AC-UJ06-4).

### UJ-07 — Model isolation and live workflows

The default gate must never call Ollama or external models (AC-UJ07-1). Opt-in live paths are checked separately: `npm run probe:live` must report 4/4 covering loopback model, schema, captcha refusal, and wrong-output rejection (AC-UJ07-2); `npm run workflow:live` must end in `report=PASS` while preserving human sign-off, real CLI execution, and evidence checks (AC-UJ07-3); `npm run promptfoo` must pass 5 role tests with deterministic assertions and `--no-share` (AC-UJ07-4).

## Traceability model

Acceptance criteria sit between the requirement specs and the executable verification. The criterion ID is the join key between this directory and the test suite.

```mermaid
graph LR
    REQ["Requirement test points"] --> AC["docs/acceptance-criteria/*.md"]
    AC --> TEST["tests/*.test.mjs + specs"]
    AC --> SCRIPT["scripts/* verification"]
    AC --> SC["scenarios SC-03 .. SC-09"]
    TEST --> EV["results/ evidence + reports"]
    SCRIPT --> EV
```

Verification sources referenced across the seven files fall into four groups:

- **Node test suites** — `tests/requirements.test.mjs`, `tests/report.test.mjs`, `tests/solidify.test.mjs`, `tests/cli-runner.test.mjs`, `tests/faults.test.mjs`, `tests/config.test.mjs`, and the Playwright spec `tests/e2e/dashboard.spec.ts`.
- **Scripts and npm entry points** — `scripts/probe_target.mjs`, `scripts/compare_runs.mjs`, `scripts/run_evals.sh`, `scripts/verify_video.mjs`, `scripts/narrate_video.py`, plus `npm test`, `npm run e2e`, `npm run allure`, `npm run verify:allure`, `npm run probe:live`, `npm run workflow:live`, `npm run promptfoo`.
- **Scenario IDs** — `SC-03` through `SC-09`, used for cross-cutting checks such as deterministic expansion, ref invalidation, stale refs, and policy guards.
- **Concrete artifacts** — `data/cases.json`, `results/final/report.json`, `results/final/report.md`, `results/final/evidence/*`, `results/allure-results/*`, `results/journey-video/`, `assets/user-journey.gif`, `docs/gate-report.md`, `docs/build-contract.md`.

## Conventions for contributors

When a behaviour changes, update the corresponding criteria file in the same change set:

1. **Find the criterion first.** If a new behaviour is covered by an existing `AC-UJ0X-N`, amend that row rather than appending a near-duplicate.
2. **Keep `Verified by` honest.** The column must name something that actually runs in CI or the local gate. A criterion whose verifier is a manual inspection (such as the 16 video frames in AC-UJ06-3) should also name the artifact path that the inspection produced.
3. **Never mark `VERIFIED` without a named verifier.** `Status` is binary today; if a criterion is not yet proven, leave it out of the table until a verifier exists rather than adding an unverified row.
4. **Prefer observable phrasing.** Write criteria against filenames, JSON fields, HTTP status codes, exit codes, env vars, and error codes — the same identifiers the tests assert on — so that a reviewer can grep for the value in the test suite.
5. **Respect the boundaries.** UJ-02 and UJ-07 together encode the most load-bearing invariant in the repo: the default gate (`npm test`, `npm run e2e`, `scripts/run_evals.sh`) stays zero-token and offline, and any model or live-CLI work is opt-in behind `probe:live`, `workflow:live`, or `promptfoo`. Edits to criteria must not blur that split.