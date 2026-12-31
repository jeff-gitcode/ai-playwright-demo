# Other

# `src/compare.mjs` — Regression Comparison

Deterministic, pure-function comparison of two evaluation runs. It answers one question: **which scenarios regressed when moving from a `baseline` run to a `candidate` run?** It performs no I/O, makes no model calls, and depends on nothing — the module is safe to call from CI, scripts, and tests alike.

## API

```js
import { compareRecords } from '../src/compare.mjs';

const regressions = compareRecords(baseline, candidate, tolerance = 0.05);
```

| Parameter | Type | Description |
| --- | --- | --- |
| `baseline` | `{ results?: Result[] }` | The reference run. `results` is optional and defaults to `[]`. |
| `candidate` | `{ results?: Result[] }` | The run being checked for regressions. `results` is optional and defaults to `[]`. |
| `tolerance` | `number` (default `0.05`) | Maximum absolute score drop tolerated before reporting `score_drop`. |

Each `Result` is keyed by `scenario_id` and may carry `status` and a numeric `score`:

```js
{ scenario_id: 'SC-04', status: 'PASS', score: 1 }
```

**Returns** `Regression[]` — an empty array means no regression. Every entry has `scenario_id` and `reason`, plus the relevant evidence fields for that reason.

## Detection rules

`compareRecords` builds two lookup maps keyed on `scenario_id` and iterates **only the baseline's scenario IDs**, applying rules in this order:

| Order | `reason` | Condition | Entry fields |
| --- | --- | --- | --- |
| 1 | `missing_scenario` | The ID exists in `baseline.results` but not in `candidate.results` | `scenario_id`, `reason`, `baseline` (base status) |
| 2 | `pass_to_fail` | `baseline.status === 'PASS'` and `candidate.status !== 'PASS'` | `scenario_id`, `reason`, `baseline`, `candidate` (both status) |
| 3 | `score_drop` | Both `baseline.score` and `candidate.score` are `typeof === 'number'`, and `baseline.score - candidate.score > tolerance` | `scenario_id`, `reason`, `baseline`, `candidate`, `tolerance` |

```mermaid
flowchart TD
  A["baseline scenario_id"] --> B{"present in candidate?"}
  B -- no --> M["missing_scenario"]
  B -- yes --> C{"base PASS and cand not PASS?"}
  C -- yes --> P["pass_to_fail"]
  C -- no --> D{"both scores numeric and drop > tolerance?"}
  D -- yes --> S["score_drop"]
  D -- no --> OK["no regression reported"]
```

Because the checks short-circuit, a given `scenario_id` produces **at most one** regression entry per call.

## Behavioural details worth knowing

- **Baseline-only iteration.** The loop walks `baseById`, so a scenario that exists *only* in the candidate is never reported. New scenarios are not regressions, but they are also not verified as improvements — the return value is purely a regression list, not a diff.
- **Strict status semantics.** Only a `PASS` → non-`PASS` transition is a regression. `FAIL` → `FAIL` or non-`PASS` → non-`PASS` changes are silent, as are recoveries.
- **Score comparison is absolute.** `tolerance` is subtracted as a raw score delta, not a percentage; `0.05` means five hundredths of a score point regardless of the scale.
- **Numeric scores required.** If either side omits `score` (or supplies a non-number), the `score_drop` rule is skipped entirely rather than treated as zero.
- **Missing `results` is not an error.** Both sides use `?? []`, so an empty or malformed input degrades to "baseline scenarios reported as `missing_scenario`" or an empty array.
- **Duplicate IDs.** Map construction keeps the last occurrence of a repeated `scenario_id` in each array.
- **Pure and side-effect free.** No file reads, no network, no mutation of the inputs. The function has no outgoing calls; its only callers are `scripts/compare_runs.mjs` and `tests/compare.test.mjs`.

## Integration with the regression demo

The module is the decision core behind the regression-comparison CLI:

```bash
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json   # exit 1
node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json  # exit 0
```

`scripts/compare_runs.mjs` loads the two JSON exports, calls `compareRecords`, and translates the result into a process exit code: a non-empty regression list exits non-zero, an empty list prints `OK: no regression` and exits `0`. The two commands above are the negative/positive controls for **SC-04** (`pass_to_fail`) documented in `docs/test-matrix/traceability.md`: the faulted run must be caught, the reverted run must be clean.

`tests/compare.test.mjs` exercises the same function directly as an offline unit test, keeping the comparison logic covered without spawning the CLI.

## Verification status

Per `README.md` (observed 2026-12-30):

| Check | Command | Observed |
| --- | --- | --- |
| Offline tests (incl. `tests/compare.test.mjs`) | `npm test` | 32 pass, 0 fail, 1 marker-live skipped |
| Faulted comparison | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/faulted.json` | exit `1` (`SC-04 pass_to_fail`) |
| Reverted comparison | `node scripts/compare_runs.mjs results/regression-demo/baseline.json results/regression-demo/reverted.json` | exit `0` (`OK: no regression`) |

The comparison is purely local and deterministic; no cloud model, network access, or external site is involved.