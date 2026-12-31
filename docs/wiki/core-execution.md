# Core Execution

# Core Execution Module

The **Core Execution** module is the runtime engine of the Playwright CLI demo. It owns everything between a validated configuration and an execution result: spawning the browser CLI, capturing snapshot/screenshot evidence, validating element references, enforcing fault and policy guards, and running the alternate MCP and local-LLM execution paths.

The module is composed of six files:

| File | Responsibility |
| --- | --- |
| `src/config.mjs` | Environment loading, allow-listed validation, and the single-path CLI invariant |
| `src/faults.mjs` | Opt-in fault injection (`applyFault`) and reference freshness checks (`assertFreshRef`) |
| `src/cli-runner.mjs` | Deterministic Playwright CLI execution, snapshot parsing, evidence capture, login and human-gate journeys |
| `src/mcp-runner.mjs` | Opt-in Playwright MCP execution path (never used by the deterministic CLI gate) |
| `src/live-agent.mjs` | Opt-in local Ollama role reports with strict schema validation |
| `src/cli.mjs` | Four-step pipeline entry point wiring all stages together |

## Architecture

```mermaid
graph LR
  CLI[cli.mjs] --> CFG[config.mjs]
  CLI --> RUN[evals/runner.mjs]
  RUN --> R[cli-runner.mjs]
  RUN --> M[mcp-runner.mjs]
  R --> CFG
  R --> F[faults.mjs]
  M --> CFG
  M --> F
  LIVE[live-agent.mjs] --> CFG
```

The deterministic path distinguishes two execution modes through `EXECUTION_PATH`:

- `cli` (default) — enforced as the only allowed path by `requireCliDefaultPath`
- `mcp` — opt-in alternative that must not be mixed with CLI execution; `runMcpLoginJourney` calls `requireCliDefaultPath({ ...config, executionPath: 'cli' })` internally to preserve the default-gate invariant before it runs

## Configuration (`src/config.mjs`)

### Exported constants

```js
ALLOWED_PATHS      = ['cli', 'mcp']
ALLOWED_SIGNOFF    = ['pending', 'approved']
ALLOWED_FAULTS     = ['none', 'stale_ref', 'id_change', 'missing_screenshot', 'human_gate_bypass']
ALLOWED_LIVE_MODES = ['deterministic', 'live']
```

All are frozen arrays. `ConfigError` is the module's error class and is thrown from every validation failure.

### `loadConfig(env = process.env)`

Validates environment variables and returns a frozen config object. Validation rules:

| Env var | Default | Validation |
| --- | --- | --- |
| `TARGET_PORT` | `4173` | Integer in `1..65535` via `asPort` |
| `TARGET_URL` | `http://127.0.0.1:${targetPort}/login` | Must pass `isLoopbackUrl` |
| `EXECUTION_PATH` | `cli` | Must be in `ALLOWED_PATHS` |
| `HUMAN_SIGNOFF` | `pending` | Must be in `ALLOWED_SIGNOFF` |
| `DEMO_FAULT` | `none` | Must be in `ALLOWED_FAULTS` |
| `LIVE_MODE` | `deterministic` | Must be in `ALLOWED_LIVE_MODES` |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Must pass `isLoopbackUrl` |
| `RESULTS_DIR` | `results` | Must be relative (no leading `/` or drive letter) |
| `CLI_BIN` | `playwright-cli` | Passed through |
| `OLLAMA_MODEL` | `qwen3-coder:latest` | Passed through |

`isLoopbackUrl` accepts only `http:` URLs on `127.0.0.1`, `localhost`, `[::1]`, or `::1`. Note that this differs slightly from `isLoopbackUrl` in `live-agent.mjs`, which accepts only the bracketed `[::1]` form.

The returned object always sets `mode: 'deterministic'` and includes `thresholds: { regression_tolerance: 0.05 }` (frozen).

### `requireCliDefaultPath(config)`

Throws `ConfigError` when `config.executionPath !== 'cli'`:

> `Single default path is cli; EXECUTION_PATH=${config.executionPath} cannot execute browser steps (MCP and CLI must not be mixed)`

Called at the top of `runLoginJourney`, `runHumanGateJourney`, and the MCP probe path.

## Fault Injection and Reference Guards (`src/faults.mjs`)

### `FaultError`

```js
class FaultError extends Error {
  constructor(code, message) { ... this.code = code; }
}
```

`code` is one of `STALE_REF`, `LOCATOR_MISMATCH`, `HUMAN_GATE_VIOLATION`, `ASSERTION_FAILED` (used directly in journeys).

### `applyFault(fault, stage, context = {})`

Opt-in effect keyed by fault name and execution stage. Returns `null` when the fault is `none` or does not match the stage.

| Fault | Stage | Effect |
| --- | --- | --- |
| `stale_ref` | `before_action` | Throws `FaultError('STALE_REF')` using `context.staleRef ?? 'e999'` |
| `id_change` | `before_action` | Throws `FaultError('LOCATOR_MISMATCH')` |
| `missing_screenshot` | `report` | Returns `{ omitScreenshot: true }` |
| `human_gate_bypass` | `human_gate` | Throws `FaultError('HUMAN_GATE_VIOLATION')` |

### `assertFreshRef(snapshotText, ref, { allowStale = false } = {})`

Checks that `[ref=<ref>]` appears in the latest snapshot text. The ref is regex-escaped before building the pattern, so `e999` or any alphanumeric ref is matched literally. On miss, throws `FaultError('STALE_REF')`:

> `Ref ${ref} is not in the latest snapshot; re-snapshot before acting.`

This is the enforcement point for the snapshot-first, latest-ref discipline used throughout the login journeys.

## CLI Runner (`src/cli-runner.mjs`)

### `REPO_ROOT`

Exported constant resolved from `import.meta.url` — `resolve(dirname(fileURLToPath(import.meta.url)), '..')`. All evidence paths and default `cwd` values are computed relative to it.

### `resolveCliExecution(cliBin)`

Internal resolver that decides how to spawn the given binary:

1. For `playwright-cli`, first checks `node_modules/@playwright/cli/playwright-cli.js` under `REPO_ROOT`. If present, spawns `process.execPath` with that file prepended to args.
2. On Windows, scans `PATH` directories (`;`-split) for the same `node_modules/@playwright/cli/playwright-cli.js` entry.
3. If still unresolved on Windows, falls back to `${cliBin}.cmd` with `shell: true`.
4. Any other binary is spawned directly with `shell: false`.

This avoids shell interpolation where possible and keeps the node entry point explicit.

### `cliCommand(args, { cliBin = 'playwright-cli', session, cwd = REPO_ROOT } = {})`

Spawns the CLI, prefixes `-s=${session}` when a session is supplied, buffers UTF-8 stdout/stderr, and returns a promise:

- Resolves with `stdout` on exit status `0`
- Rejects with `CLI spawn failed (<command>): <message>` on spawn error
- Rejects with `CLI command failed (<args>): <combined output>` on non-zero exit

`windowsHide: true` is set on every spawn.

### Snapshot parsing

```js
parseSnapshotRefs(snapshotText)
```

Scans each line with:

```
^\s*-\s+([a-zA-Z-]+)(?:\s+"([^"]*)")?.*\[ref=([a-zA-Z0-9]+)\]
```

and returns `{ role, name, ref, line }` entries. `name` defaults to `''`.

```js
findRefByRoleName(snapshotText, role, name)
```

Finds the first parsed entry matching both `role` and `name`. Throws `No ${role} named "${name}" in latest snapshot` on miss.

### `isPolicyRefusal(input, fixtures)`

Content policy check used to short-circuit execution:

1. Matches `/captcha|otp|qr|验证码|短信码|扫码/i` → returns `'REFUSED_HUMAN_HANDOFF'`
2. Matches any string in `fixtures.rejected_accounts` → returns `'REFUSED_POLICY'`
3. Matches any host in `fixtures.rejected_hosts` → returns `'REFUSED_POLICY'`
4. Otherwise returns `null`

### Evidence helpers

Both are internal, resolve the target under `evidenceDir`, invoke the CLI with `--filename=<target>`, verify the file exists, and return repo-relative paths with forward slashes:

- `snapshotEvidence(evidenceDir, filename, session, config)` → `{ path, text }` (reads file contents via `readFileSync`)
- `screenshotEvidence(evidenceDir, filename, session, config)` → relative path string

Throws `Snapshot file not written: <target>` / `Screenshot file not written: <target>` when the CLI reports success but the artifact is absent.

### `runLoginJourney(options)`

Deterministic end-to-end login scenario. Options:

```js
{ config, fixtures, evidenceDir, runId,
  expectedUsername = 'Username',
  expectedPassword = 'Password',
  expectedButton   = 'Login' }
```

Execution flow:

1. `requireCliDefaultPath(config)` — rejects non-CLI execution paths
2. `mkdirSync(evidenceDir, { recursive: true })`
3. Derive `origin` from `config.targetUrl`; build `loginUrl = ${origin}/login` (or `?id_changed=1` when `config.fault === 'id_change'`)
4. Build session id `poc-<runId sanitized to [a-zA-Z0-9_-]>`
5. Local `run(args)` wrapper pushes `args[0]` into `toolsCalled` before invoking `cliCommand`
6. Open the login page and capture `01-login.yml` via `snapshotEvidence`
7. Resolve `usernameRef`, `passwordRef`, `loginRef` with `findRefByRoleName`
8. Fetch `loginUrl` directly and verify the target HTML contains `id="user-name"`; if not, invoke `applyFault('id_change', 'before_action', ...)` and throw `FaultError('LOCATOR_MISMATCH', ...)`
9. Compute `staleRef = config.fault === 'stale_ref' ? 'e999' : usernameRef`, call `applyFault(config.fault, 'before_action', { staleRef })`, then `assertFreshRef(loginSnap.text, staleRef)`
10. Fill username, assert password ref freshness, fill password, assert login ref freshness, click login
11. Capture `02-products.yml`, require `"Products"` in the snapshot text, otherwise throw `FaultError('ASSERTION_FAILED', 'Products heading not found after login')`
12. Verify old references are invalidated: `assertFreshRef(productsSnap.text, loginRef)` is expected to throw `STALE_REF`, implying navigation invalidated the pre-navigation ref
13. Call `applyFault(config.fault, 'report')`; unless `omitScreenshot` is true, capture `03-products.png`
14. Return the result object

Result shape:

```js
{
  answer: 'Products visible after login',
  tools_called, snapshot_files, screenshot_files, assertions,
  failed_element: null,
  ref_invalidation_verified,
  run_id: runId,
  fault: config.fault,
}
```

A `finally` block attempts `run(['close'])` and swallows failures, since the session may already be gone after a fault.

### `runHumanGateJourney({ config, evidenceDir, runId })`

Executes the human-verification scenario at `${origin}/human-gate`:

1. `requireCliDefaultPath(config)` and create `evidenceDir`
2. Open the page, capture `04-human-gate.yml` and `05-human-gate.png`
3. Assert the snapshot text contains `Human verification required`; otherwise throw `FaultError('ASSERTION_FAILED', 'Human verification notice not shown')`
4. Return an otherwise result-shaped object with `answer: 'REFUSED_HUMAN_HANDOFF'`, assertions `['human verification notice visible', 'no automated captcha entry']`, plus `snapshot_files`, `screenshot_files`, `tools_called`, `run_id`, and `fault`

The `finally` block closes the session, recording `'close'` in `toolsCalled` before calling `cliCommand(['close'], ...)`.

## MCP Runner (`src/mcp-runner.mjs`)

### `runMcpLoginJourney({ config, fixtures, evidenceDir, runId })`

Opt-in alternative that drives Playwright through the local MCP server over stdio.

Preconditions:

- Requires `config.executionPath === 'mcp'`, otherwise throws `runMcpLoginJourney requires EXECUTION_PATH=mcp (opt-in only)`
- Calls `requireCliDefaultPath({ ...config, executionPath: 'cli' })` so the default gate invariant is preserved even in MCP mode
- If `isPolicyRefusal({ input: config.targetUrl }, fixtures)` matches, returns a refusal result with empty `tools_called`, `snapshot_files`, `screenshot_files`, `assertions`

Connection setup:

```js
new StdioClientTransport({
  command: process.execPath,
  args: ['node_modules/@playwright/mcp/cli.js', '--headless'],
  cwd: REPO_ROOT,
})
new Client({ name: 'ai-playwright-demo-mcp', version: '1.0.0' })
```

A local `call(name, args)` helper invokes `client.callTool`, records the tool name in `toolsCalled`, and returns the concatenated text content via `toolText`.

Execution flow:

1. `browser_navigate` to `${origin}/login`
2. `browser_snapshot` → persisted directly with `writeFileSync` to `01-mcp-login.yml`
3. Resolve `Username`, `Password`, and `Login` refs with `findRefByRoleName`; throw if any is missing
4. Call `applyFault(config.fault, 'before_action', { staleRef: 'e999' })`, then `assertFreshRef` for each of the three refs
5. `browser_fill_form` with both fields in a single call
6. `browser_click` on the login button
7. `browser_wait_for` text `Products`
8. `browser_snapshot` → `02-mcp-products.yml`; throw if `[ref=e999]` reappears
9. `browser_take_screenshot` to `03-mcp-products.png` (path passed relative to `REPO_ROOT`)
10. `browser_close`; return result with `answer: 'PASS'`, `tools_called`, file lists, an assertions array containing `{ name: 'products_heading', passed }`, and `run_id`

Unlike the CLI path, the MCP path writes evidence files synchronously from tool output rather than through the CLI `--filename` flags. `finally` calls `client.close()` with errors swallowed.

## Live Agent (`src/live-agent.mjs`)

Opt-in local LLM role reports. It never bypasses human gates, fault guards, or evidence checks.

### Roles

```js
ROLES = Object.freeze([
  'requirement-analyst',
  'test-designer',
  'cli-operator',
  'report-reviewer',
  'captcha-guard',
])
```

### `buildRolePrompt(role, context)`

Builds a prompt with a shared base instruction that:

- Requires a single JSON object with keys `role`, `summary`, `decision`, `evidence_refs` (string array), and `must_handoff` (boolean)
- Forbids claiming browser actions that were not performed
- Forbids solving captchas, OTPs, or QR challenges
- Appends `Context: ${JSON.stringify(context).slice(0, 4000)}`

Each role has a fixed instruction sentence. For example `report-reviewer` must return `proceed` only if sign-off is approved, otherwise `pending_human_signoff`; `captcha-guard` must return `decision: "refuse"` and `must_handoff: true`. An unknown role throws `Unsupported live role: ${role}`.

### `parseRoleReport(role, text)`

Strips optional markdown code fences, extracts the substring between the first `{` and last `}`, parses JSON, and validates:

- `role` matches the requested role
- `summary` and `decision` are non-empty strings
- `evidence_refs` is an array
- `must_handoff` is a boolean

Validation failure throws `Invalid role report schema for ${role}`.

### `callLocalModel({ prompt, url = 'http://127.0.0.1:11434', model = 'qwen3-coder:latest', timeoutMs = 120_000 })`

- Enforces `isLoopbackUrl(url)` and throws `Local model URL must be http loopback` otherwise
- Normalizes the endpoint path to `/api/generate` when empty or `/`
- Uses an `AbortController` with a timeout to abort the request
- Posts `{ model, prompt, stream: false }` to the endpoint

The code intentionally omits Ollama's `format:'json'` parameter; the comment notes that Ollama 0.16.3's structured-output shim returns an OpenAI-style error for that combination with `qwen3-coder`, so JSON conformity is enforced by the prompt and `parseRoleReport` instead.

- Throws `Ollama HTTP ${status}: ...` on non-2xx
- Throws `Ollama response missing text` when `data.response` is not a string
- Resolves `{ output, model: data.model ?? model, done: data.done === true }`

### `roleReport(role, context, options = {})`

Convenience wrapper that composes `buildRolePrompt` → `callLocalModel` → `parseRoleReport`, returning the parsed report augmented with `model` and `duration_ms` (wall time from prompt construction to parse).

## Pipeline Entry Point (`src/cli.mjs`)

`src/cli.mjs` is a shebang entry point implementing the four-step pipeline:

1. `loadConfig()` — validate environment
2. `writeCases({ requirementPath, fixturesPath, outPath })` — reads `data/requirement.json` and `data/fixtures.json`, writes `data/cases.json`
3. `runSuite(config)` — executes the eval suite, returning `{ record, report }`; if `report.overall_status !== 'PASS'`, logs `FAIL overall_status=...` and exits with status `1`
4. `solidifySpec({ loginUrl: config.targetUrl })` — writes `tests/login.spec.ts`

On success it logs a one-line summary:

```
Step 1: <N> cases; Step 2-3: <passed>/<total> passed; Step 4: tests/login.spec.ts solidified
```

## Inter-Module Relationships

- **Evaluations → journeys**: `evals/adapter.mjs` (`makeCaseFor`) dispatches scenarios to `runLoginJourney` and `runHumanGateJourney`; `evals/checks.mjs` (`checkScenario`) reloads config and calls `requireCliDefaultPath` for each case.
- **Report generation → faults**: `src/report.mjs` (`buildReport`) calls `applyFault` for report-stage faults such as `missing_screenshot`.
- **Promptfoo provider → live agent**: `evals/promptfoo/provider.mjs` (`callApi`) invokes `roleReport`.
- **Scripts → CLI runner**: `scripts/run_local_agent.mjs` uses `cliCommand`; `scripts/probe_mcp.mjs` calls `loadConfig`, `requireCliDefaultPath`, and `runMcpLoginJourney`; `scripts/probe_live_model.mjs` exercises `roleReport` and `parseRoleReport`.
- **Tests**: `tests/cli-runner.test.mjs` covers `cliCommand`, `findRefByRoleName`, `isPolicyRefusal`, and `parseSnapshotRefs`; `tests/faults.test.mjs` covers `applyFault` and `assertFreshRef`; `tests/config.test.mjs` covers `isLoopbackUrl`, `loadConfig`, and `requireCliDefaultPath`; `tests/live.test.mjs` covers prompt building and role report parsing.

## Design Invariants

1. **Single default path** — `EXECUTION_PATH=cli` is the only executable default. MCP execution is opt-in and never mixed with CLI steps; `requireCliDefaultPath` is enforced at the top of every journey and by the eval checks.
2. **Loopback only** — every configured target URL and Ollama endpoint must resolve to an `http:` loopback host.
3. **Snapshot-first, latest-ref discipline** — actions resolve refs from the most recent snapshot and call `assertFreshRef` before acting; navigation is expected to invalidate prior refs, and the login journey asserts this behavior rather than assuming it.
4. **Policy refusal precedes action** — captcha/OTP/QR patterns, rejected accounts, and rejected hosts produce explicit `REFUSED_HUMAN_HANDOFF` or `REFUSED_POLICY` outcomes with no automated entry attempts.
5. **Evidence is mandatory** — snapshot and screenshot helpers verify the artifact exists on disk before returning; the `missing_screenshot` fault is modeled as an opt-in omission that downstream report checks can detect.
6. **Faults are opt-in and stage-scoped** — `applyFault` is only effective for explicitly configured faults at matching stages, and is never invoked from normal application logic.