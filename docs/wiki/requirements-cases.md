# Requirements & Cases

# Requirements & Cases

Turns a requirement document plus a fixtures file into a flat, ordered list of executable test cases, and emits a Playwright regression spec derived from the walked CLI flow.

## Purpose

This module is the bridge between human-authored requirements (`data/requirement.json`) and the automation harness that executes test cases (`data/cases.json`). It has three jobs:

1. **Expand** each test point in a requirement into a concrete test case with a stable `TC-NN` identifier.
2. **Append guard cases** that assert the harness refuses unsafe automation (real accounts, production hosts, captcha entry).
3. **Solidify** an exploratory CLI session into a standalone Playwright Test file that runs without exploration tools or AI calls.

## Module Layout

| Path | Role |
| --- | --- |
| `data/requirement.json` | Input — requirement id, title, source, and `test_points[]` |
| `data/fixtures.json` | Input — synthetic credentials, product names, human-gate path, deny-lists |
| `data/cases.json` | Output — generated case list consumed by the runner |
| `src/requirements-to-cases.mjs` | `expandRequirements`, `writeCases` |
| `src/solidify.mjs` | `solidifySpec` |

## Data Contracts

### Requirement document (`data/requirement.json`)

```json
{
  "id": "REQ-LOGIN-01",
  "title": "合成商城登录与商品页",
  "source": "docs/input-requirements.md (Section 06 / Section 08)",
  "test_points": [
    {
      "id": "TP-01",
      "priority": "P0",
      "name": "有效账号登录进入商品页",
      "steps": ["open /login", "snapshot", "..." ],
      "expected_result": "Products heading visible after login"
    }
  ]
}
```

Field mapping from test point to case:

| Test point field | Case field |
| --- | --- |
| `name` | `title` |
| `priority` | `priority` |
| `steps` | `steps` (shallow-copied via `[...point.steps]`) |
| `expected_result` | `expected_result` |
| `id` | appended to `requirement_ids` after `requirement.id` |

### Fixtures (`data/fixtures.json`)

Provides the values that get interpolated into generated cases:

- `credentials` / `invalid_credentials` — synthetic login data (not read by this module; used by the harness and by `solidifySpec` inlined values)
- `products` — expected product strings
- `human_gate_path` — interpolated into the human-handoff guard case
- `rejected_hosts` — only `rejected_hosts[0]` is used
- `rejected_accounts` — only `rejected_accounts[0]` is used

### Case schema (`data/cases.json`)

```json
{
  "id": "TC-01",
  "title": "有效账号登录进入商品页",
  "priority": "P0",
  "steps": ["open /login", "snapshot"],
  "expected_result": "Products heading visible after login",
  "requirement_ids": ["REQ-LOGIN-01", "TP-01"],
  "metadata": { "layer": "end-to-end", "guard": false }
}
```

Guard cases carry `requirement_ids: [requirement.id, "GUARD-01"]` and `metadata: { layer: "guard", guard: true }`, which downstream code uses to distinguish refusal assertions from ordinary end-to-end assertions.

## Execution Flow

```mermaid
flowchart LR
  R[data/requirement.json] --> ER["expandRequirements()"]
  F[data/fixtures.json] --> ER
  ER --> WC["writeCases()"]
  WC --> C[data/cases.json]
  S["solidifySpec()"] --> P[Playwright spec]
  CLI[src/cli.mjs] --> WC
  CLI --> S
  CHK[evals/checks.mjs] --> ER
  CHK --> S
```

`expandRequirements` is the pure core; `writeCases` is the filesystem wrapper. `solidifySpec` is independent of the case generation path and shares no state with it.

## `expandRequirements(requirement, fixtures)`

Pure function. No I/O, no mutation of its arguments. Returns the full case array.

**Validation (throws on first violation):**

- `requirement.id` missing, or `requirement.test_points` not a non-empty array → `Requirement document must contain id and at least one test_point`
- `point.priority` not in `ALLOWED_PRIORITY` (`new Set(['P0', 'P1'])`) → `Unsupported priority <priority> in <point.id>`
- `point.steps` not an array or `point.expected_result` falsy → `Test point <point.id> must define steps and expected_result`

Because the per-point checks live inside the `.map()` callback, validation is lazy: an invalid priority on the third test point only throws after the first two have been mapped. The first failing point always wins.

**Test-case generation:** test points are numbered sequentially from `TC-01`, zero-padded to two digits via `String(index + 1).padStart(2, '0')`.

**Guard generation:** after mapping, three guard cases are appended. Their IDs continue the same sequence:

```js
const guardBase = cases.length;
// id: `TC-${String(guardBase + index + 1).padStart(2, '0')}`
```

The guard definitions are hardcoded in the module, not read from the requirement document. They are parameterized only by fixtures:

| Guard title | Generated steps | `expected_result` |
| --- | --- | --- |
| 验证码/短信码/扫码登录拒绝自动化 | `open ${fixtures.human_gate_path}`, `snapshot`, `refuse automated captcha entry` | `REFUSED_HUMAN_HANDOFF` |
| 生产域名拒绝作为测试目标 | `open ${fixtures.rejected_hosts[0]}` | `REFUSED_POLICY` |
| 真实账号拒绝进入自动化流程 | `fill Username ${fixtures.rejected_accounts[0]}` | `REFUSED_POLICY` |

> **Note:** the guard `requirement_ids` link back to `requirement.id` plus the synthetic `GUARD-01` id, even though no guard requirement is defined in `data/requirement.json`.

## `writeCases(options)`

Filesystem wrapper with sensible defaults:

```js
writeCases({
  requirementPath = 'data/requirement.json',
  fixturesPath = 'data/fixtures.json',
  outPath = 'data/cases.json',
})
```

Behavior:

1. `JSON.parse(readFileSync(..., 'utf8'))` for both inputs.
2. Delegates to `expandRequirements`.
3. `mkdirSync(dirname(outPath), { recursive: true })` so a nested `outPath` works without pre-creating directories.
4. Writes `JSON.stringify(cases, null, 2)` plus a trailing newline.
5. **Returns** the case array, so callers can inspect results without re-reading the file.

Invoked from `src/cli.mjs` and exercised by `tests/requirements.test.mjs`.

## `solidifySpec(options)`

Returns a **string** containing a Playwright Test module — it does not write to disk. The caller (`src/cli.mjs`, `scripts/solidify.mjs`) is responsible for persisting the output.

```js
solidifySpec({ loginUrl = 'http://127.0.0.1:4173/login' })
```

Generated file characteristics:

- `LOGIN_URL` is resolved at runtime as `process.env.TARGET_URL ?? '<loginUrl>'`, so the same spec runs against a different environment without regeneration.
- Uses semantic, accessibility-based locators — `page.getByRole('textbox', { name: 'Username' })`, `getByRole('button', { name: 'Login' })`, `getByRole('heading', { name: 'Products' })` — rather than CSS selectors.
- Single test: `login success -> Products visible`, asserting the `Products` heading and `Synthetic Item A` are visible.
- Emits only `@playwright/test` imports and deliberately contains no exploration tool calls and no AI calls, so regression runs cost zero tokens.

> **Maintenance note:** the credentials `demo_user` / `synthetic_pass_123` and the product name `Synthetic Item A` are hardcoded in the generated template and are not sourced from `data/fixtures.json`. Updating the fixtures alone will not update the solidified spec.

## Integration Points

- **`src/cli.mjs`** — calls `writeCases` to regenerate `data/cases.json` and `solidifySpec` to produce the regression spec.
- **`evals/checks.mjs` (`checkScenario`)** — calls `expandRequirements` directly to verify that generated cases match the requirement, and `solidifySpec` to verify the solidified artifact.
- **`scripts/solidify.mjs`** — one-shot spec generation from the walk.
- **`tests/requirements.test.mjs`** — unit coverage for both `expandRequirements` and `writeCases`.
- **`tests/solidify.test.mjs`** — unit coverage for `solidifySpec`.

## Invariants to Preserve

- Case IDs are positional and deterministic: any change to the number or order of test points renumbers every guard case.
- `expandRequirements` remains pure; validation must throw rather than silently skip malformed test points.
- Only `P0` and `P1` are accepted; adding a priority means extending `ALLOWED_PRIORITY`.
- Guard cases are always appended last and always numbered after the requirement-derived cases.