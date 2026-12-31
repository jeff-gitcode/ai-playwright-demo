# Reports & Results

# Reports & Results

`src/report.mjs` turns scenario execution results into a deterministic, auditable run report. It validates required evidence, computes the run’s overall status, renders a human-readable Markdown summary, and persists both `report.json` and `report.md`.

The module is intentionally small and has three public functions:

- `buildReport({ results, config, runId })` — validates evidence and constructs the report object.
- `renderMarkdown(report)` — converts a report object into Markdown.
- `writeReport(report, config)` — writes `report.json` and `report.md` under the configured results directory.

## Report Lifecycle

```mermaid
flowchart LR
  Callers[runSuite / run_live_workflow / run_local_agent] --> buildReport
  buildReport --> applyFault[applyFault]
  applyFault --> FaultError[FaultError]
  Callers --> writeReport
  writeReport --> renderMarkdown
  writeReport --> files[(report.json + report.md)]
```

`buildReport` is used by `evals/runner.mjs` (`runSuite`), `scripts/run_live_workflow.mjs`, `scripts/run_local_agent.mjs`, `evals/checks.mjs` (`checkScenario`), and `tests/report.test.mjs`. `writeReport` is used by the runner and workflow scripts. Internally, `writeReport` calls `renderMarkdown` to produce the Markdown artifact.

## `buildReport({ results, config, runId })`

### Fault injection

Before processing results, `buildReport` calls:

```js
applyFault(config.fault, 'human_gate');
```

`applyFault` is imported from `src/faults.mjs`. In the `human_gate` fault path it may throw a `FaultError`, which aborts report construction rather than producing a partial report. This keeps fault behavior observable at the execution layer and prevents a faulty run from being silently reported as successful.

### Evidence validation

For every result with `status === 'PASS'` and `evidence_required === true`, the report builder verifies that all required evidence exists:

- `screenshot_files` must be non-empty
- `snapshot_files` must be non-empty
- `assertions` must be non-empty

If any are missing, the result is mutated:

```js
result.status = 'MISSING_EVIDENCE';
result.failed_element = !hasScreenshot
  ? 'screenshot'
  : (!hasSnapshot ? 'snapshot' : 'assertions');
```

The first missing evidence type wins in the order `screenshot`, `snapshot`, `assertions`. A `MISSING_EVIDENCE` result is counted as failed rather than passed.

This enforces the report’s stated evidence rule: evidence must exist on disk as snapshots and screenshots; a prose claim of “passed” is not accepted.

### Summary counts

After evidence validation, `buildReport` counts each result:

- `PASS` → `passed`
- `SKIP` → `skipped`
- anything else, including `MISSING_EVIDENCE` → `failed`

These counts become `report.summary`.

### Overall status precedence

`overall_status` is derived with explicit precedence:

1. Any evidence-missing result → `MISSING_EVIDENCE`
2. `config.humanSignoff !== 'approved'` → `PENDING_HUMAN_SIGNOFF`
3. `failed > 0` → `FAIL`
4. otherwise → `PASS`

Skipped scenarios do not force a failure. A missing human sign-off overrides otherwise passing counts, while missing evidence overrides both sign-off and pass/fail state.

### Report object

`buildReport` returns a JSON-serializable object containing:

| Field | Source |
|---|---|
| `run_id` | `runId` argument |
| `timestamp` | `new Date().toISOString()` |
| `mode` | `config.mode` |
| `fault` | `config.fault` |
| `execution_path` | `config.executionPath` |
| `human_signoff` | `config.humanSignoff` |
| `summary` | `{ passed, failed, skipped }` |
| `overall_status` | Computed status |
| `results` | The validated result array, including mutations |
| `environment` | `{ node: process.version, target_url: config.targetUrl }` |

Result objects are passed through with their existing fields intact, such as `scenario_id`, `input`, `expected_output`, `actual_output`, `tools_called`, `expected_tools`, `snapshot_files`, `screenshot_files`, `assertions`, `score`, `evidence_required`, `requirement_ids`, and `metadata`. The builder only mutates `status` and `failed_element` when evidence is missing.

## `renderMarkdown(report)`

`renderMarkdown` produces a self-contained Markdown report from the report object. It includes:

- A heading with the run ID
- Overall status, mode, execution path, fault, human sign-off, and summary counts
- A scenario table with `Scenario`, `Status`, `Failed element`, `Snapshots`, and `Screenshots`
- An `## Assertions` section listing each scenario’s assertions
- A closing evidence statement referencing the spec requirement

Missing arrays and values are rendered as `-`. Multiple snapshot or screenshot paths are comma-joined in the table. Multiple assertions are semicolon-joined in the assertions list.

The generated Markdown is deterministic for a given report object apart from the timestamp already stored in `report`.

## `writeReport(report, config)`

`writeReport` persists the report under the project root:

```js
const dir = resolve(REPO_ROOT, config.resultsDir);
mkdirSync(dir, { recursive: true });
```

`REPO_ROOT` is imported from `src/cli-runner.mjs`. The function writes:

- `report.json` — pretty-printed JSON with a trailing newline
- `report.md` — output from `renderMarkdown(report)`

It returns the paths used for both files:

```js
{ json: `${config.resultsDir}/report.json`, md: `${config.resultsDir}/report.md` }
```

The directory is created recursively if it does not exist.

## Artifacts and Sample Results

The sample artifacts under `results/sample/` show the expected report shape:

- `report.json` contains the full machine-readable report, including per-scenario evidence paths, assertions, requirement IDs, and metadata.
- `report.md` contains the rendered Markdown table and assertions summary.
- `run_export.json` is a separate, more compact export containing scenario statuses, scores, and evidence references.
- `evidence/*.yml` files contain Playwright-style accessibility snapshots referenced by results with `evidence_required: true`.

In the sample, SC-04 and SC-06 require evidence and provide both snapshots and screenshots. Scenarios such as SC-01, SC-02, and SC-03 do not require evidence, so their empty evidence arrays do not invalidate the report.

## Contributing Notes

- Evidence validation mutates result objects in place. Callers should not expect the input `results` array to remain unchanged when `buildReport` runs.
- The evidence requirement applies only to results whose status is already `PASS`; failed or skipped results are not rewritten as `MISSING_EVIDENCE`.
- `overall_status` precedence is intentional: evidence integrity is checked before human sign-off, and human sign-off is checked before pass/fail counts.
- `buildReport` performs no disk I/O. File creation belongs to `writeReport`.
- `renderMarkdown` reads only the report object and does not touch the filesystem, making it straightforward to test independently.