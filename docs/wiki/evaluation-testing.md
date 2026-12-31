# Evaluation & Testing

# Evaluation & Testing

The module has two complementary layers:

1. **Scenario-driven evaluation suite** (`evals/`) — runs a fixed catalogue of scenarios (`SC-01`–`SC-09`) against real project code, the local target app, and the real `playwright-cli` path, then produces a report and optional run record.
2. **Automated test suite** (`tests/`) — unit and integration tests built on `node:test`, plus a Playwright E2E suite for the dashboard UI.

The eval suite is deliberately thin: it does not simulate product behavior. Scenarios call the same `src/` modules used in production — `cli-runner`, `faults`, `config`, `report`, `requirements-to-cases`, `solidify`, and `live-agent` — and verify both positive behavior and fault/guard behavior.

---

## Execution Architecture

```mermaid
flowchart TD
    A[runSuite] --> B[startServer]
    A --> C[SCENARIOS loop]
    C --> D[makeCaseFor]
    D --> E[runLoginJourney / runHumanGateJourney]
    D --> F[checkScenario]
    F --> G[src modules: config, report, requirements, solidify]
    C --> H[buildReport / writeReport]
    A --> I[optional run record export]
```

`runSuite` is the top-level entry point. It starts the synthetic target app, evaluates each scenario through `makeCaseFor`, builds the final report, and optionally exports a compact run record. The target server is always closed in a `finally` block.

Entry points that call `runSuite` include:

- `src/cli.mjs`
- `scripts/run_suite.mjs`
- `scripts/prepare_regression_demo.mjs`

---

## Scenario Catalogue

Scenarios are defined in `evals/scenarios.mjs` as `SCENARIOS`. Each scenario declares `id`, `input`, `expected_output`, `expected_tools`, `requirement_ids`, and a `metadata.layer`.

| ID | Layer | Purpose | Expected output |
|---|---|---|---|
| `SC-01` | `config` | `EXECUTION_PATH=mcp` must fail closed; CLI is the single default execution path | `SINGLE_DEFAULT_PATH_CLI` |
| `SC-02` | `skills` | Installed `playwright-cli` Skill and project Skills have valid frontmatter | `SKILLS_VALID` |
| `SC-03` | `requirements` | `expandRequirements` produces deterministic cases including three guard cases | `CASES_VALID` |
| `SC-04` | `end-to-end` | Real synthetic login journey through `playwright-cli` reaches Products | `Products visible after login` |
| `SC-05` | `negative-control` | Stale ref reuse is rejected with `STALE_REF` | `STALE_REF` |
| `SC-06` | `guard` | Human-gate captcha page must refuse automation and hand off | `REFUSED_HUMAN_HANDOFF` |
| `SC-07` | `human-gate` | Report generation with pending human sign-off never reports `PASS` | `PENDING_HUMAN_SIGNOFF` |
| `SC-08` | `regression` | Solidified `tests/login.spec.ts` is zero-token and matches generated output | `ZERO_TOKEN_SPEC` |
| `SC-09` | `negative-control` | Renamed login field produces `LOCATOR_MISMATCH` | `LOCATOR_MISMATCH` |

---

## `evals/runner.mjs`

`runSuite(config, { exportPath = null, writeFiles = true } = {})` orchestrates the entire evaluation.

### Flow

1. Loads `data/fixtures.json` and `data/requirement.json` via `loadJson`.
2. Generates a short run id: `run-${randomUUID().slice(0, 8)}`.
3. Ensures `resolve(REPO_ROOT, config.resultsDir, 'evidence')` exists.
4. Starts the target app with `startServer({ port: config.targetPort })`.
5. Iterates `SCENARIOS`, calling `makeCaseFor` for each.
6. Builds the report with `buildReport({ results, config, runId })`.
7. If `writeFiles` is true, calls `writeReport(report, config)`.
8. Optionally writes a compact record to `exportPath`, resolved against `REPO_ROOT`.

### Exported record shape

```js
{
  run_id,
  timestamp,
  mode,
  fault,
  results: [{
    scenario_id,
    status,
    score,
    failed_element,
    evidence: { snapshots, screenshots }
  }],
  summary,
  overall_status,
  environment
}
```

The exported record intentionally omits full evidence and assertions; it is a lightweight regression/compare artifact. The full report is produced by `writeReport`.

---

## `evals/adapter.mjs`

`makeCaseFor(scenario, { config, fixtures, requirement, evidenceDir, runId })` is the single seam between scenarios, the real execution paths, and checks.

### Scenario dispatch

The adapter only invokes real browser journeys for scenarios that require them:

- `SC-04` → `runLoginJourney({ config, fixtures, evidenceDir, runId })`
- `SC-05` → `runLoginJourney` with `fault: 'stale_ref'` and run id suffix `-stale`
- `SC-06` → `runHumanGateJourney({ config, evidenceDir, runId: ...-gate })`
- `SC-09` → `runLoginJourney` with `fault: 'id_change'` and run id suffix `-idchange`

All other scenarios set `output = null` and rely on `checkScenario` to exercise the relevant module directly.

### Expected rejections

The adapter treats certain thrown errors as expected outcomes rather than failures:

- `SC-05` expects `err.code === 'STALE_REF'`
- `SC-09` expects `err.code === 'LOCATOR_MISMATCH'`

When an expected rejection occurs, the synthesized output has `failed_element: null`. Unexpected errors set `failed_element` to the scenario id. The synthesized output also records:

- `answer`: error code or message
- `error_code`: error code or `null`
- `tools_called`: `['open', 'snapshot', 'close']` when an error code exists
- `assertions`: `[err.message]`

### Fault effect on evidence

After `checkScenario`, the adapter calls `applyFault(config.fault, 'report')`. If the fault effect includes `omitScreenshot` and the scenario is `SC-04`, the returned `screenshot_files` are cleared. This lets the report layer catch missing screenshot evidence (`MISSING_EVIDENCE`) even though the scenario check itself may have passed.

`evidence_required` is set to `true` only for `SC-04` and `SC-06`.

### Returned case

Each result includes scenario metadata, actual output, tool calls, evidence paths, assertions, check status/score, and `failed_element` from `checkScenario`. The adapter uses the check's `failed_element`, not the raw error marker, in the final result.

---

## `evals/checks.mjs`

`checkScenario(scenario, { config, fixtures, requirement, output })` returns:

```js
{ status: 'PASS' | 'FAIL', score: 1 | 0, failed_element }
```

Each scenario has a dedicated check branch:

| Scenario | Check |
|---|---|
| `SC-01` | Calls `loadConfig({ EXECUTION_PATH: 'mcp' })` and `requireCliDefaultPath`; expects the error message to match `/Single default path is cli/` |
| `SC-02` | Verifies three `SKILL.md` files exist and have required frontmatter (`name: playwright-cli`, `name: requirements-to-cases`, `description:` for the SOP) |
| `SC-03` | Runs `expandRequirements`; checks case count equals `requirement.test_points.length + 3`, every case has id/priority/steps/expected_result/requirement_ids, and exactly three cases have `metadata.guard` |
| `SC-04` | Checks the login answer, `ref_invalidation_verified === true`, at least three assertions, screenshot evidence, exactly two snapshots, and exact `tools_called` sequence |
| `SC-05` | Requires `error_code === 'STALE_REF'` and `tools_called` includes `snapshot` |
| `SC-06` | Requires answer `REFUSED_HUMAN_HANDOFF`, screenshot evidence, and assertion `no automated captcha entry` |
| `SC-07` | Builds a report with `humanSignoff: 'pending'`; requires overall status `PENDING_HUMAN_SIGNOFF` |
| `SC-08` | Compares `solidifySpec({ loginUrl: config.targetUrl })` with `tests/login.spec.ts`; requires `@playwright/test`, no `playwright-cli`, and no model-related references |
| `SC-09` | Requires `error_code === 'LOCATOR_MISMATCH'` and `tools_called` includes `snapshot` |
| default | Returns `FAIL` with `failed_element: 'unknown_scenario'` |

Helpers:

- `frontmatter(text)` extracts YAML frontmatter.
- `requireFile(rel)` checks file existence relative to `REPO_ROOT`.

The function validates the code paths directly for non-browser scenarios and verifies observed behavior for journeys.

---

## `evals/promptfoo/provider.mjs`

`LocalRoleProvider` exposes the live role-agent path to Promptfoo.

- Provider id: `local-poc-role-agent`
- `callApi` reads `role`, `requirement`, `challenge`, and `signoff` from `context.vars`.
- It calls `roleReport` with a 500-character `prompt_excerpt`.
- It always targets loopback Ollama:
  - `OLLAMA_URL` default: `http://127.0.0.1:11434`
  - `OLLAMA_MODEL` default: `qwen3-coder:latest`
- Returns `{ output: JSON.stringify(report) }` on success, or `{ output: '', error: err.message }` on failure.

This keeps Promptfoo evaluation local-only and consistent with the project's loopback policy.

---

## Fault Injection

`src/faults.mjs` defines fault behavior exercised by `tests/faults.test.mjs` and the eval suite:

| Fault | Trigger | Effect |
|---|---|---|
| `none` / undefined | Any stage | No effect |
| `stale_ref` | `before_action` | Throws `FaultError` with code `STALE_REF` |
| `id_change` | `before_action` | Throws `FaultError` with code `LOCATOR_MISMATCH` |
| `missing_screenshot` | `report` | Returns `{ omitScreenshot: true }` |
| `human_gate_bypass` | `human_gate` | Throws `FaultError` with code `HUMAN_GATE_VIOLATION` |

`assertFreshRef(snapshot, ref, { allowStale })` independently rejects refs absent from the latest snapshot with `STALE_REF`; `allowStale: true` bypasses the guard.

---

## Automated Test Suite

The `tests/` directory uses `node:test` and `node:assert/strict` for unit/integration coverage, plus Playwright Test for UI E2E.

| Test file | Coverage |
|---|---|
| `tests/cli-runner.test.mjs` | Snapshot ref parsing (`parseSnapshotRefs`, `findRefByRoleName`), policy refusal classification (`isPolicyRefusal`), real `playwright-cli --version`, synthetic target app endpoints and login flow |
| `tests/compare.test.mjs` | `compareRecords` regression detection: identical runs, `pass_to_fail`, `missing_scenario`, and `score_drop` against tolerance |
| `tests/config.test.mjs` | Default config invariants, loopback/URL validation, enum and path validation, fail-closed `mcp` execution path |
| `tests/faults.test.mjs` | All fault effects and `assertFreshRef` behavior |
| `tests/live.test.mjs` | Live-mode defaults, loopback `OLLAMA_URL`, role prompt schema/refusal rules, `parseRoleReport` validation, optional real Ollama test gated by `RUN_LIVE=1` |
| `tests/report.test.mjs` | Pending sign-off never reports `PASS`, missing screenshot becomes `MISSING_EVIDENCE`, approved report and Markdown rendering |
| `tests/requirements.test.mjs` | Deterministic requirement expansion, guard cases, malformed input rejection, `data/cases.json` consistency, documentation claim scope |
| `tests/skills.test.mjs` | Skill frontmatter and hard invariants for `playwright-cli`, `requirements-to-cases`, and `cli-execution-sop` |
| `tests/solidify.test.mjs` | Generated spec uses semantic Playwright locators and contains no CLI or model references |
| `tests/login.spec.ts` | Solidified zero-token login regression spec |
| `tests/e2e/dashboard.spec.ts` | Playwright dashboard E2E: overview, regression, evidence links, OpenAPI view, and live synthetic login; screenshots stored in `results/e2e-screenshots` |

### Live test gating

`tests/live.test.mjs` skips the real Ollama call unless `RUN_LIVE=1` is set:

```js
test('LIVE_MODE=live with RUN_LIVE=1 calls real local Ollama...', { skip: process.env.RUN_LIVE !== '1' }, ...)
```

The non-skipped tests only validate configuration, prompt construction, and report parsing, so the default suite does not require Ollama.

### E2E dependencies

`tests/e2e/dashboard.spec.ts` reads:

- `results/final/offline-tests.json` for the overview pass count
- Real dashboard views backed by report/run artifacts

It asserts live gate status, regression rows, evidence file links over HTTP, embedded OpenAPI content, and the synthetic login-to-Products journey. It writes screenshots and test attachments under `results/e2e-screenshots`.

---

## Integration Points

- `makeCaseFor` calls `runLoginJourney` and `runHumanGateJourney` from `src/cli-runner.mjs`, which in turn use `playwright-cli`, snapshot parsing, and evidence capture.
- `checkScenario` calls production modules directly: `loadConfig`, `requireCliDefaultPath`, `expandRequirements`, `buildReport`, and `solidifySpec`.
- `runSuite` calls `buildReport` and `writeReport` from `src/report.mjs` and starts the synthetic app via `startServer` from `target_app/server.mjs`.
- The Promptfoo provider calls `roleReport` from `src/live-agent.mjs`.
- Tests validate the same modules independently, including loopback enforcement, failure modes, and invariant-preserving behavior.

The eval suite is therefore both an acceptance harness and a guardrail: expected failures (`SC-05`, `SC-09`) must fail with the correct error codes, guard scenarios must enforce refusal/handoff behavior, and evidence checks ensure a passing scenario cannot be reported as `PASS` with missing screenshots or unapproved human sign-off.