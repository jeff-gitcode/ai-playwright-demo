# Target Application

# Target Application (`target_app/`)

A self-contained synthetic web application used as the **target under test** by the wider AI + Playwright pipeline. It serves two distinct jobs from one process:

1. **A synthetic login app** — deliberately simple, deterministic pages (`/login`, `/products`, human-verification gate) that evals and probe scripts can drive with a browser.
2. **An evidence dashboard** — a read-only reporting surface (`/dashboard`, `/api/state`, `/api/evidence`, `/api/openapi.json`) that derives its entire state from on-disk run exports.

Nothing in this module performs testing itself. It is a fixture provider plus a reporting read layer; results on disk are written by other scripts and merely *displayed* here.

## Module layout

| File | Responsibility |
| --- | --- |
| `target_app/server.mjs` | Node `http` server, routing, HTML rendering for the synthetic app, `startServer()` export |
| `target_app/dashboard.mjs` | Disk-reading state layer (`dashboardState`), evidence serving (`evidenceFile`), OpenAPI document (`openApiSpec`), dashboard UI (`dashboardHtml`) |

`server.mjs` imports all four functions from `dashboard.mjs`. There are no outgoing dependencies on other project modules — the module only depends on Node built-ins (`http`, `fs`, `path`, `url`) and the fixture file `data/fixtures.json`.

## Configuration

| Setting | Source | Default |
| --- | --- | --- |
| Listen port | `startServer({ port })` or `TARGET_PORT` when run as a script | `4173` |
| Listen host | `startServer({ host })` | `127.0.0.1` |
| Results directory | `RESULTS_DIR` env var, resolved against project root | `results` |
| Fixtures | `data/fixtures.json`, read with `readFileSync` at module load | — |

```js
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = JSON.parse(readFileSync(resolve(ROOT, 'data/fixtures.json'), 'utf8'));
const RESULTS_DIR = resolve(ROOT, process.env.RESULTS_DIR || 'results');
```

`FIXTURES` is parsed once at import time. A missing or malformed `data/fixtures.json` therefore fails the import, not the first request. The fixture object supplies `app_name`, `human_gate_path`, `products` (array of product names), and `credentials.{username,password}`.

## Server lifecycle

`startServer({ port = 4173, host = '127.0.0.1' } = {})` is the only exported entry point from `server.mjs`. It creates an `http.Server` around the internal `handleRequest`, listens, and resolves to a handle object:

```js
{
  server,          // the node:http Server instance
  url,             // `http://${host}:${server.address().port}` — reflects the bound port
  close            // () => Promise<void>, resolves when server.close() completes
}
```

Because `url` is built from `server.address().port`, passing `port: 0` yields an ephemeral port that callers can immediately discover — the typical usage in tests and scripts.

Errors on the listen call (for example `EADDRINUSE`) are forwarded to the returned promise via `server.once('error', reject)`, so callers should `await` and handle rejection.

When the file is executed directly (`node target_app/server.mjs`), a guard compares `process.argv[1]` against the module URL and starts the server on `TARGET_PORT`, logging `Synthetic target app ready at <url>`. Importing the module never has this side effect.

## HTTP routes

All routing happens in `handleRequest(req, res)`, which parses the URL with `new URL(req.url, 'http://127.0.0.1')` and dispatches on `url.pathname` and `req.method`. Unknown routes fall through to a `404` with `text/plain` body `Not found`.

| Method | Path | Handler | Response |
| --- | --- | --- | --- |
| `GET` | `/health` | inline | `200` JSON `{ status: 'ok', app: FIXTURES.app_name }` |
| `GET` | `/dashboard` | `dashboardHtml()` | `200` HTML dashboard shell |
| `GET` | `/api/state` | `dashboardState(RESULTS_DIR)` | `200` JSON state snapshot |
| `GET` | `/api/openapi.json` | `openApiSpec()` | `200` JSON OpenAPI 3.0.3 document |
| `GET` | `/api/evidence?name=…` | `evidenceFile(RESULTS_DIR, name)` | `200` raw bytes with inferred `content-type`, or `404` |
| `GET` | `/login` | `loginHtml({ error, idChanged })` | `200` HTML sign-in form |
| `POST` | `/login` | `readBody(req)` → credential check | `302` → `/products` (with session cookie) or `/login?error=1` |
| `GET` | `/products` | `productsHtml(username)` | `200` HTML product list |
| `GET` | `FIXTURES.human_gate_path` | `humanGateHtml()` | `200` HTML captcha gate |
| `POST` | `FIXTURES.human_gate_path` | inline | `403` text explaining automation is refused |

`/api/*` endpoints are the dashboard's data source; `/login`, `/products` and the human-gate path are the synthetic app surfaces that probes and Playwright-style evals exercise.

### Synthetic pages and why they exist

**Login and selector drift.** `loginHtml({ error, idChanged })` renders a form posting to `/login`. Two query flags alter the page:

- `?id_changed=1` swaps the username input's `id` between `user-name` (default) and `login-name`, and appends `?id_changed=1` to the form `action`. This is an intentional selector-drift fixture — a test that hardcoded `#user-name` will fail here, which is the point.
- `?error=1` appends `<div id="login-error" role="alert">Invalid credentials</div>`.

The page also exposes `<a id="human-gate-link">` pointing at `FIXTURES.human_gate_path`, so a journey can start at `/login` and reach the human gate through a real click.

**Credential check.** `POST /login` reads the body through `readBody(req)` (a promise wrapper that concatenates `data` chunks and resolves on `end`), parses it with `URLSearchParams`, and compares against `FIXTURES.credentials`. On success it redirects to `/products` with `set-cookie: session=synthetic-demo; Path=/`; on failure it redirects to `/login?error=1` with no cookie. No server-side session store exists — `/products` renders regardless of the cookie.

**Products.** `productsHtml(username)` lists `FIXTURES.products` inside `<ul id="product-list">` and displays the signed-in name in `<p id="signed-in-user">`. Both `loginHtml` and `productsHtml` route all interpolated values through `escapeHtml`, which replaces `& < > " '` with entities.

**Human gate.** `humanGateHtml()` renders a captcha form at `FIXTURES.human_gate_path` whose notice states that CAPTCHA / OTP / QR login must be completed by a human. The corresponding `POST` handler **always** returns `403` with the message `Human verification required: automated captcha submission is refused.` This is a deliberate guardrail: the fixture enforces that automated agents stop at the gate rather than bypass it.

## Dashboard data layer

`dashboard.mjs` contains no I/O against fixtures and no network calls; every function takes `resultsDir` (or the evidence `name`) as input, which makes the layer independently testable against a temporary directory.

### `dashboardState(resultsDir) → state`

Reads a fixed set of JSON artifacts from the results directory and returns a composed snapshot. Internals:

- `readJson(rel)` resolves `rel` under `resultsDir`, returns `null` when the file is absent (`existsSync` guard), otherwise `JSON.parse`.
- `comparison(a, b)` loads `regression-demo/${a}.json` and `${b}.json` and returns `{ from: a, to: b, fromResults, toResults }`, where each result list falls back to `[]` via `left.results ?? []`. If **either** file is missing it returns `null`.
- Evidence listing scans `final/evidence`, mapping each filename to `{ name, size, url }` where `url` is `/api/evidence?name=${encodeURIComponent(name)}`. Size is obtained with a `readFileSync` inside a `try`/`catch` that degrades to `0` on failure.

Returned shape:

```js
{
  generated_from,   // the resultsDir string, echoed for traceability
  report,           // final/report.json, or null
  run_summary,      // final/run_export.json → .summary, or null
  offline_tests,    // final/offline-tests.json, or null
  regression: {
    faulted,        // comparison('baseline', 'faulted'), or null
    reverted,       // comparison('baseline', 'reverted'), or null
    exports,        // *.json filenames in regression-demo, or []
  },
  evidence,         // [{ name, size, url }], or []
}
```

### `evidenceFile(resultsDir, name) → { path, type } | null`

Resolves a single evidence file for download.

- Rejects any `name` that is empty or contains `/`, `\`, or `..` (returns `null`), and additionally applies `basename(name)` before joining — path traversal cannot escape the evidence directories.
- Searches `final/evidence` first, then `sample/evidence`; the first existing file wins.
- Infers `content-type`: `.yml` → `text/yaml; charset=utf-8`, `.png` → `image/png`, `.json` → `application/json`, everything else → `text/plain; charset=utf-8`.

`handleRequest` reads the returned path with `readFileSync` and writes the buffer directly; a `null` result becomes `404 Evidence not found`.

### `openApiSpec() → object`

Returns a static OpenAPI `3.0.3` document describing `/health`, `/api/state`, `/api/evidence` (with a required `name` query parameter), `/api/openapi.json`, `/dashboard`, `/login` (GET and POST), and `/products`. It is generated in code rather than loaded from disk, so it cannot drift from the route table unless the code itself is edited — keep both in sync when adding routes.

### `dashboardHtml() → string`

Returns the full single-page dashboard: a template literal containing markup, inline CSS, and an inline `<script>`.

Structure:

- A `<nav>` with buttons carrying `data-view` for `overview`, `regression`, `evidence`, and `openapi`, plus a `#refresh-btn`.
- Four `<section id="view-*">` panels; only the active one is displayed (`section.active { display: block }`).

Client-side behaviour:

- `show(view)` toggles the `.active` class on tab buttons and sections.
- `load()` (invoked on page load and on every `#refresh-btn` click) fetches `/api/state`, then:
  - **Overview** — sets `#gate-status` from `report.overall_status` and `report.human_signoff`, adding class `pass` only when `overall_status === 'PASS'` (otherwise `fail`, or the text `no report.json`). Fills `#overview-table` with rows for Offline tests (`passed / (passed + failed)`), Target probe, Scenarios passed, Evidence files, Regression exports.
  - **Regression** — renders one row per baseline scenario, locating the matching faulted and reverted entries by `scenario_id` and labelling misses `missing`. Only a faulted status of `FAIL` gets the `fail` class.
  - **Evidence** — builds links to each `entry.url` opening in a new tab, or a single `no evidence files` item.
  - **OpenAPI** — pretty-prints the response from `/api/openapi.json` into `#openapi-body`.

## On-disk contract

The dashboard renders whatever the pipeline wrote. Expected layout under `RESULTS_DIR`:

```
results/
├── final/
│   ├── report.json             # { overall_status, human_signoff, ... }
│   ├── run_export.json         # { summary: { passed, failed, ... } }
│   ├── offline-tests.json      # { passed, failed }
│   └── evidence/               # served via /api/evidence
├── sample/
│   └── evidence/               # fallback evidence location
└── regression-demo/
    ├── baseline.json           # { results: [{ scenario_id, status }, ...] }
    ├── faulted.json
    └── reverted.json
```

Every artifact is optional: `dashboardState` returns `null` or `[]` for anything missing, and the UI degrades to placeholder text (`not recorded`, `n/a`, `none`, `regression exports not generated yet`). This lets the dashboard render meaningfully even before a full run exists.

## Consumers

The module is imported across the pipeline, always through `startServer`:

| Consumer | Use |
| --- | --- |
| `scripts/probe_target.mjs` | Boots the app and asserts its route contract (the "Target probe" row) |
| `scripts/probe_mcp.mjs` | Same lifecycle via `startServer` / `close` |
| `scripts/run_live_workflow.mjs`, `scripts/run_local_agent.mjs` | Start the app for a live agent run, then `close()` |
| `scripts/record_user_journey_video.mjs` | Drives the synthetic login journey for recording |
| `evals/runner.mjs` (`runSuite`) | Starts the app per suite run |
| `tests/cli-runner.test.mjs` | Integration test harness |

```mermaid
flowchart LR
  S[startServer] --> H[handleRequest]
  H -->|/api/state| DS[dashboardState]
  H -->|/api/evidence| EF[evidenceFile]
  H -->|/dashboard| DH[dashboardHtml]
  H -->|/api/openapi.json| OA[openApiSpec]
  DS --> R[(results/ on disk)]
  EF --> R
```

## Caveats for contributors

- **`handleRequest` is not exported.** All programmatic access goes through `startServer`; add routes inside `handleRequest` and update `openApiSpec()` to match.
- **Malformed JSON in `results/` propagates.** `readJson` guards existence, not parse errors, and `/api/state` has no `try`/`catch`, so a corrupt `final/report.json` will surface as an unhandled handler error rather than a partial state.
- **"Target probe · 6 / 6 checks" is hardcoded** in the dashboard's inline script. It reflects the probe's check count rather than a live query; if `probe_target.mjs` gains or loses checks, update the string.
- **`/products` does not enforce authentication.** The session cookie is set on success but never validated, keeping the fixture stateless.
- **Evidence search order matters.** A file present in both `final/evidence` and `sample/evidence` resolves to `final/evidence`.
- **Evidence filenames are inserted into the page with `innerHTML`.** Names come from the filesystem, not user input, but avoid introducing externally-controlled filenames into the evidence directories.