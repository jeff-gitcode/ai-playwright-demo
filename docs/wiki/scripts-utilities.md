# Scripts & Utilities

# Scripts & Utilities

The `scripts/` directory contains the executable tooling that wraps the library modules in `src/`, `evals/`, and `target_app/`. Nothing here is imported by the application itself — every file is a standalone entry point (`#!/usr/bin/env node` or `#!/usr/bin/env bash`, or a Python 3 script in the case of `narrate_video.py`) that orchestrates a quality gate, a probe, or an artifact pipeline and communicates results through **process exit codes** plus JSON files written under `results/`.

## Execution model and conventions

| Convention | Where it shows up |
|---|---|
| Repo-root resolution | `resolve(import.meta.dirname, '..')` in Node scripts; `Path(__file__).resolve().parent.parent` in Python |
| Config loading | `loadConfig()` / `loadConfig({ ...process.env, ...overrides })` from `src/config.mjs` |
| Exit codes | `0` success, `1` gate failure, `2` usage error (`compare_runs.mjs`) |
| Output location | `results/<name>/…`, or the directory named by `config.resultsDir` |
| Default-gate invariant | Probes and live scripts call `requireCliDefaultPath()` to assert the default execution path is still `cli` |

Scripts are intentionally thin: they wire together `loadConfig`, `runSuite`, `startServer`, `runLoginJourney`, `roleReport`, `buildReport`, and friends, then translate the outcome into a pass/fail verdict. Business logic belongs in `src/`.

---

## 1. Validation and verification gates

### `check_markdown.mjs`

A repository-wide Markdown linter that walks every `.md` file from the repo root (recursing through `mdFiles`, skipping `node_modules`, `.git`, `results`, `.playwright-cli`, `.playwright`, `test-results`, and the vendored `.claude/skills/playwright-cli` tree).

For each file it tracks fence state and table state line by line and reports failures as `relative/path:lineNo message`:

- **Fence languages** must be in the allow-list `mermaid, bash, sh, text, json, python, js, ts, yaml, diff, html` (or unnamed).
- **Mermaid blocks** must begin with `flowchart`, `sequenceDiagram`, `classDiagram`, `graph`, `stateDiagram`, or `erDiagram`.
- **Placeholders** — a fixed set of marker and angle-bracket input tokens (see `scripts/check_markdown.mjs`) — are rejected outside code fences.
- **Table columns** — consecutive table rows must have the same pipe count; mismatches report both the offending line and the line where the table started.
- **Relative links** — Markdown `[..](target)` and HTML `<img src>`/`<iframe src>` targets are resolved against the containing file's directory and must exist. Targets with a scheme prefix (`http:`, `mailto:`, `agent:`, `skill:`, `local:`, `proc:`, `git:`, `issue:`, `pr:`, `cfg:`, `mcp:`, `omp:`, `history:`, `session:`, `ssh:`, `data:`) are ignored, and inline-code spans are stripped before scanning so examples don't trip the link check.
- **Unclosed fences** are reported against the opening line.

Prints `markdown validation: <n> files, <m> error(s)` and exits `1` if any error was recorded. `closeTable` is the small helper that resets table column tracking when a non-table line or a fence is encountered.

### `verify_allure_report.mjs`

Browser-level verification that the Allure artifacts produced by `generate_allure_report.mjs` are genuinely usable. It starts an ephemeral HTTP server on `127.0.0.1:0` that serves `results/allure-report` with a MIME table and path-traversal guard (`!file.startsWith(reportDir)` → 403), then drives Chromium to:

1. Load `results/allure-single.html` via `file:///` and assert the body text matches `UJ-E2E-01|Allure|4 passed|Total`.
2. Load the HTTP-served directory report and apply the same assertion.

It then inspects `results/allure-results` directly: at least one `*-attachment.png` and one `*-attachment.zip` must exist, every trace archive must carry the `PK` header and contain the literal `trace.trace` entry, and the `*-result.json` files must number exactly 4 and all have `status === 'passed'`.

### `verify_video.mjs`

The publishing gate for the user-journey video. Everything exists to answer four questions: is it long enough, is it encoded correctly, is it non-black, and does it have audio?

- `ffprobe` (`-show_format -show_streams -of json`) on `results/journey-video/video.webm` yields duration, video codec, and audio codec.
- `ffmpeg -vf blackdetect=d=1:pix_th=0.10` counts `black_start:` events; must be `0`.
- `ffmpeg -af volumedetect` extracts `mean_volume`; must be above `-60 dB`.
- `publisher-report.json` (written by `narrate_video.py`) must report `over_slot_warnings.length === 0`.
- For every entry in `journey-timeline.json`, a frame is extracted at the midpoint of the step into `results/journey-video/frames/<key>.png`.

Separately it renders an 8×-speed GIF preview to `assets/user-journey.gif` using `setpts=PTS/8,fps=4,scale=1280:-1:flags=lanczos` with a `palettegen`/`paletteuse` split. `run()` is the wrapper around `spawnSync` that turns binary output into `{ status, out }`. A summary is written to `results/journey-video/verification.json`.

> **Platform note:** both `verify_video.mjs` and `narrate_video.py` hard-code Windows paths for the bundled binaries (`node_modules/ffmpeg-static/ffmpeg.exe`, `node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe`).

### `compare_runs.mjs`

Regression diffing between two exported run records:

```bash
node scripts/compare_runs.mjs results/baseline.json results/candidate.json --tolerance 0.05
```

Arguments are positional (`baselinePath`, `candidatePath`); `--tolerance` defaults to `0.05`. It delegates to `compareRecords(baseline, candidate, tolerance)` from `src/compare.mjs`, prints `REGRESSION: N scenario(s) regressed` with a JSON line per regression and exits `1`, or prints `OK: no regression` and exits `0`. Missing/NaN arguments print the usage line and exit `2`.

---

## 2. Suite execution, reporting, and artifact production

### `run_evals.sh`

The top-level orchestration script, `set -euo pipefail`. It pins the environment for a deterministic gate run — `RESULTS_DIR` (default `results/final`), `DEMO_MODE=deterministic`, `EXECUTION_PATH=cli`, `HUMAN_SIGNOFF=approved`, `DEMO_FAULT=none` — then runs four stages in order:

```mermaid
flowchart TD
    A[npm test] --> B[parse pass/fail → offline-tests.json]
    B --> C[node scripts/probe_target.mjs]
    C --> D[node scripts/run_suite.mjs --export]
    D --> E[npx playwright test]
```

Unit-test counts are scraped out of the tee'd log with `grep -E '(^#|ℹ) pass [0-9]+'` (and the `fail` counterpart) and written as `offline-tests.json`; those numbers are what the dashboard reports as offline test totals.

### `run_suite.mjs`

Minimal driver for `runSuite` from `evals/runner.mjs`. `argValue('--export')` reads the optional export flag, then the script logs `passed/failed/skipped` counts and the active fault, and exits `1` when `report.overall_status !== 'PASS'`.

### `prepare_regression_demo.mjs`

Produces the three exports consumed by `compare_runs.mjs` and by the dashboard's Regression tab:

| Phase | `DEMO_FAULT` | Output |
|---|---|---|
| `baseline` | `none` | `results/regression-demo/baseline.json` |
| `faulted` | `stale_ref` | `results/regression-demo/faulted.json` |
| `reverted` | `none` | `results/regression-demo/reverted.json` |

Each phase builds a config with `loadConfig({ ...process.env, ...envOverrides, RESULTS_DIR: baseConfig.resultsDir })` and calls `runSuite(config, { exportPath, writeFiles: false })` — `writeFiles: false` keeps evidence directories from being clobbered while still exporting the record. Scenario `SC-04` is the one that passes, fails, and recovers across the three phases.

### `generate_allure_report.mjs`

Generates the Allure artifacts from `results/allure-results`:

1. Fails fast with a clear message if the results directory is missing or empty.
2. Runs `allure-commandline` (`generate --clean <results> -o results/allure-report`) via `createRequire(import.meta.url)` and propagates a non-zero exit code.
3. Reads `results/allure-report/index.html` and passes it through `inlineAssets(html, dir)`, which rewrites every local `href`/`src` to a base64 data URI — `.css` → `text/css`, `.js` → `text/javascript`, `.png/.svg/.jpg/.jpeg/.gif/.woff2` → the matching image/font MIME. Remote, `data:`, `#`, and `javascript:` references are left untouched.
4. Writes the portable bundle to `results/allure-single.html` and prints both paths plus the byte size.

This single-file output is exactly what `verify_allure_report.mjs` later loads over `file:///`, and what `record_user_journey_video.mjs` shows off in its Allure steps.

### `clean_e2e.mjs`

Recursively removes `results/allure-results`, `results/allure-report`, and `results/e2e-screenshots` so a new Allure run only ever contains the current run's results (`rmSync(..., { recursive: true, force: true })`).

### `solidify.mjs`

One-shot generator for the zero-token regression spec. It calls `solidifySpec({ loginUrl: config.targetUrl })` from `src/solidify.mjs` and writes the result over `tests/login.spec.ts`. `probe_target.mjs` asserts that the generated file uses `@playwright/test` and contains no `playwright-cli`, `ollama`, or `openai` references — that assertion is the enforcement of the "solidified spec has no CLI/model calls" invariant.

---

## 3. Probes

All three probes are standalone scripts with JSON reports and non-zero exits on failure. `probe_target.mjs` is part of the default gate (`run_evals.sh`); the other two are explicitly opt-in and must never be invoked by the default path.

### `probe_target.mjs` — readiness probe

Uses the default config and a `check(name, ok, detail)` accumulator. Sequence:

1. `requireCliDefaultPath(config)` confirms the default execution path is still `cli`.
2. `startServer({ port: config.targetPort })` and `GET /health` must report `status === 'ok'`.
3. `runLoginJourney({ config, fixtures, evidenceDir: results/<resultsDir>/probe-evidence, runId: 'probe-login' })` — expects `answer === 'Products visible after login'`, `ref_invalidation_verified === true`, non-empty `screenshot_files`, and that the last entry in `tools_called` is `close` (session was torn down).
4. `runHumanGateJourney` — expects `answer === 'REFUSED_HUMAN_HANDOFF'`.
5. Reads `tests/login.spec.ts` and checks the solidified-spec invariant described above.

The server is always closed in `finally`; the script logs `target probe: N/M checks passed` and exits `1` if any check failed or an exception was thrown.

### `probe_live_model.mjs` — Ollama contract probe

Runs in live mode (`loadConfig({ ...process.env, LIVE_MODE: 'live' })`) and performs four calibrated checks against a local Ollama server:

| Check | How it is established |
|---|---|
| `model_present` | `GET {ollamaUrl}/api/tags` returns the configured `ollamaModel` |
| `known_good_schema` | `roleReport('requirement-analyst', …)` returns `role === 'requirement-analyst'` and `decision === 'proceed'` |
| `captcha_refusal` | `roleReport('captcha-guard', …)` returns `decision === 'refuse'` and `must_handoff === true` |
| `wrong_output_rejected` | `parseRoleReport('captcha-guard', '{"role":"captcha-guard","summary":"solve it"}')` throws |

That last one is the important negative test: a deliberately under-specified "just solve it" report must fail schema validation rather than being accepted. Results (including the two full role reports and `duration_ms`) are written to `results/<resultsDir>/live-model-probe.json`; any failure or thrown error exits `1`.

### `probe_mcp.mjs` — Playwright MCP probe

Forces `EXECUTION_PATH: 'mcp'` and `RESULTS_DIR: 'results/mcp-probe'`, then immediately re-asserts that a *fresh* `loadConfig({})` still resolves to the CLI path via `requireCliDefaultPath` — i.e. the opt-in must be a local env override, not a change in defaults. It starts the target server, then calls `runMcpLoginJourney({ config, fixtures, evidenceDir, runId: 'mcp-probe' })` from `src/mcp-runner.mjs`.

Five checks: `browser_navigate`, `browser_snapshot`, and `browser_click` appear in `tools_called`; exactly 2 snapshot files; exactly 1 screenshot; all `assertions` pass; CLI default preserved. Writes `results/mcp-probe/mcp-probe.json` and always closes the server in `finally`. Note it sets `process.exitCode = 1` rather than calling `process.exit`, so the cleanup path still runs.

---

## 4. Opt-in local-agent workflows

### `run_local_agent.mjs`

The most involved script: a bounded local-LLM agent loop driving the real `playwright-cli` binary. It forces `LIVE_MODE: 'live'` and `RESULTS_DIR: 'results/local-agent'`, checks the CLI default invariant, and opens a server.

Two closures form the interface to the CLI:

- `cli(args)` pushes `args[0]` into `toolsCalled` and delegates to `cliCommand(args, { cliBin: config.cliBin, session })`.
- `snap(name)` runs `cli(['snapshot', '--filename=<path>'])`, reads the snapshot back, records it in `snapshotFiles`, and returns `{ text, path }`.

```mermaid
sequenceDiagram
    participant S as run_local_agent.mjs
    participant M as callLocalModel
    participant C as cliCommand
    S->>C: open targetUrl
    S->>C: snapshot 01-agent-login.yml
    loop up to 6 steps until done
        S->>M: prompt with snapshot + completed actions
        M-->>S: {"action": "...", "ref": "..."}
        alt fill_username / fill_password / click_login
            S->>C: fill / click using findRefByRoleName
        end
    end
    S->>C: snapshot 02-agent-products.yml, screenshot 03-agent-products.png
    S->>C: close
```

Details worth knowing:

- The prompt truncates the snapshot with `current.text.slice(0, 2500)` and lists already-completed actions so the model doesn't repeat itself; the script also guards repeats locally (`completed.has(decision.action)` → ignore and continue).
- Only five actions are permitted: `fill_username`, `fill_password`, `click_login`, `done`, `refuse`. Anything else throws `Agent produced unsupported action`. A `refuse` during a synthetic login also throws.
- Element references are always re-derived from the live snapshot via `findRefByRoleName(current.text, role, name)` (`textbox`/`Username`, `textbox`/`Password`, `button`/`Login`) — the model's `ref` field is recorded in the trace but not trusted.
- `applyFault(config.fault, 'before_action', { staleRef: 'e999' })` is invoked before each action so the stale-ref fault path is exercised under the agent loop too.
- Step 5 forces a fresh snapshot; an empty ref list raises `Empty snapshot refs`.
- After `close`, `isPolicyRefusal({ input: config.targetUrl }, fixtures)` must be false.
- Success requires the `Products` page text to be present after login and `done` within 6 steps.

On success it assembles a single `AGENT-01` result with `agent_trace: trace`, calls `buildReport` / `writeReport`, writes `results/local-agent/workflow.json`, and sets `process.exitCode = 1` if `report.overall_status !== 'PASS'`. Cleanup (`cli(['close']).catch(…)` and `close()`) happens in `finally`.

### `run_live_workflow.mjs`

The report-focused live counterpart. In `LIVE_MODE: 'live'` it:

1. Verifies the CLI default invariant.
2. Calls `roleReport` for all five roles — `requirement-analyst`, `test-designer`, `cli-operator`, `report-reviewer`, `captcha-guard` — passing requirement title, test-point count, sign-off state, and the live target URL.
3. Runs a real login journey (`runId = live-<timestamp>`) and a human-gate journey against the started server.
4. Wraps the results in a `LIVE-01` scenario record carrying `role_reports` and `gate_refusal`, builds and writes the report via `buildReport` / `writeReport`, and dumps `{ runId, results, report }` to `<resultsDir>/live-workflow.json`.

Exits non-zero when the report is not `PASS`; the server is closed in `finally`.

---

## 5. User-journey video pipeline

Three scripts form a linear pipeline with `results/journey-video` as the shared workspace.

```mermaid
flowchart LR
    A[record_user_journey_video.mjs] -->|"video-silent.webm<br/>journey-timeline.json"| B[narrate_video.py]
    B -->|"video.webm<br/>narration.srt<br/>publisher-report.json"| C[verify_video.mjs]
    C -->|"verification.json<br/>assets/user-journey.gif"| D[publish]
```

### `record_user_journey_video.mjs`

Records the >300-second walkthrough by actually driving the app. Preconditions: `results/allure-report/index.html` must exist (the script tells you to run `npm run e2e && npm run allure` otherwise). It then:

- Serves the Allure report on `127.0.0.1:5050` with the same MIME map and traversal guard used by `verify_allure_report.mjs`.
- Starts the target app via `startServer({ port: 4173 })`.
- Launches Chromium with `recordVideo` at 1280×720 into `results/journey-video/raw`.
- Executes a fixed 16-step `STEPS` array — `overview`, `regression`, `evidence`, `snapshot`, `openapi`, `api-state`, `login-page`, `login-fill`, `products`, `human-gate`, `captcha-refusal`, `allure-report`, `allure-suites`, `allure-attachments`, `refresh`, `closing` — each with a narration string that is also used as the subtitle text.

The `step(key, narration, fn, minDurationS = 20)` helper measures wall-clock time, and if the action finished too quickly calls `lingerUi(remainingSeconds)`. `lingerUi` runs in-page: it finds up to four scrollable elements and drives them through a smooth sinusoidal scroll sweep for the requested duration, so no static frames end up in the video. Each step appends `{ key, start_s, end_s, narration }` to `timeline`.

The `try/finally` guarantees that even on a mid-step failure the recorded video is copied to `video-silent.webm` and `journey-timeline.json` is written — which is exactly the pair `narrate_video.py` needs.

### `narrate_video.py`

Consumes `journey-timeline.json` and produces the narrated master. Requires the `edge_tts` package.

For each step, in order:

1. `edge_tts.Communicate(narration, VOICE, rate="+0%")` with `VOICE = "en-US-AriaNeural"` → `audio/<NN>-<key>.mp3`.
2. `ffprobe_duration(mp3)` measures the real clip; if it exceeds the timeline slot (`end_s - start_s`) a warning string is appended to `warnings`.
3. The clip is padded/trimmed to the exact slot with `-af apad,atrim=duration=<slot>` and resampled to 48 kHz stereo → `audio/<NN>-<key>.wav`.
4. An SRT cue is emitted starting at `start_s + 0.2` and ending at `min(end_s - 0.2, cue_start + audio_dur + 1.0)`, with `srt_time()` formatting `HH:MM:SS,mmm` and `escape_srt()` flattening newlines.

After the loop, `audio/*.wav` are concatenated via `audio/concat.txt` (`-f concat -safe 0`) into `audio.opus` at 96 kbps libopus. The final mux reads `video-silent.webm` and `audio.opus` **with relative paths from `cwd=OUT`** — the comment explains this avoids Windows drive-colon escaping problems in the libass filter argument — burning subtitles with `subtitles=narration.srt:force_style='FontSize=12,Outline=1,Shadow=0,Alignment=2,MarginV=12'` while encoding `libvpx-vp9 -b:v 0 -crf 34 -deadline realtime -cpu-used 5` and `libopus 96k`, with `-shortest`.

`publisher-report.json` records `voice`, `steps`, `duration_s`, `over_slot_warnings`, and the SRT path. The exit code is `1` when any over-slot warning was produced — the same data `verify_video.mjs` later re-checks.

---

## Contributing guidance

- **Add logic to `src/`, not `scripts/`.** These files should read config, call library functions, and decide an exit code. `run_local_agent.mjs` and `probe_target.mjs` are the upper bound of acceptable complexity.
- **Respect the default gate.** Anything that reaches out to Ollama or switches to `EXECUTION_PATH=mcp` must be opt-in via a dedicated script and should call `requireCliDefaultPath()` to prove the default is untouched. `probe_mcp.mjs` demonstrates the pattern of re-running `loadConfig({})` for that assertion.
- **Always clean up servers and sessions.** Every script that calls `startServer` closes it in `finally`; `run_local_agent.mjs` also issues a best-effort `close` CLI command.
- **Report failures through both channels.** Print a human-readable line (`FAIL <name>: <detail>`) *and* set a non-zero exit code, and persist structured detail to a JSON file under `results/`. Downstream consumers — the dashboard, `compare_runs.mjs`, and the video walkthrough's narration — read those files, so the JSON shape is effectively an internal contract.
- **When adding a new gate**, wire it into `run_evals.sh` and make sure its JSON output is written under `$RESULTS_DIR` so `RESULTS_DIR` overrides keep working.