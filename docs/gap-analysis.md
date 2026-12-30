# Gap Analysis — `ai-playwright-demo` vs. POC Template Pack Target State (Orca terminal `df608f92-0936-4f0b-92d8-b214f188d4b2`)

- **Date:** 2026-12-30
- **Scope:** compare current repository `D:/dev/ai-playwright-demo` (HEAD `9a6929af97`) against the target state represented by the Orca terminal tab `df608f92-0936-4f0b-92d8-b214f188d4b2` (session in `D:/dev/codeflow-demo`, HEAD `2e8b95e`, pack generation assets `template/`, `prompts/`, `plugins/jeff-codeflow-poc-template/skills/jeff-poc-from-scratch/assets/`).
- **Evidence availability:**
  - Orca terminal screen read VERIFIED via `orca terminal read --terminal df608f92-0936-4f0b-92d8-b214f188d4b2 --screen --json` (shows pack roles, 44 template files + architecture prompt, `scripts/sync_plugin_template.py --check`, git commits `6d2d963`, `f8a4d6b`, `6fde8dd`, `2e8b95e`, `c430864`, `03315b8`, `62951a6`, `afefc2e`, no PRs).
  - Reference pack files VERIFIED by direct reads of `D:/dev/codeflow-demo/template/*` and `prompts/*`; `python scripts/sync_plugin_template.py --check` → `bundled assets are in sync (44 template files + architecture prompt)` exit `0`; `gh pr list --state all` empty.
  - CodeGraph MCP tool (`codegraph-codegraph_explore`) **unavailable** in this harness; CLI `codegraph` is installed (`C:\Users\jeffl\AppData\Local\codegraph\current\bin\codegraph.cmd`) but `codegraph status .` reports `Not initialized`, so no index was built during this read-only investigation. Native Git + targeted static inspection used instead; GitNexus MCP unavailable.
  - No source code was modified during this investigation; this document is the gap-analysis deliverable.

## Current state (observed in `ai-playwright-demo`)
- **Git:** 3 local commits (`872bf91` baseline → `b748fca` Phases 0-4 → `9a6929a` Phases 5-8), clean tree, branch `master`, **no remote**.
- **Stack (documented deviation):** Node 24 ESM + `@playwright/test@1.66.1` + `playwright-cli@0.1.27`, Python/uv starter mapped in `docs/build-contract.md:35-48`; 94 tracked files, 29 offline `node:test` tests, 9 scenarios, 1 solidified spec.
- **Step 0-8 docs present:** `docs/input-requirements.md`, `docs/build-contract.md`, `docs/traceability.md`, `docs/poc-plan.md`, `docs/current-state-spec.md`, `docs/target-state-spec.md`, `docs/implementation-prompt.md`, `docs/framework-notes.md`, `docs/runtime-probe.md`, `docs/system-architecture.md`, `docs/evidence.md`, `docs/gate-report.md`, `docs/verification.md`, `docs/demo-runbook.md`, `docs/lessons-learned.md`, `docs/experience.md`, `docs/01-overview.md`..`11-quality-checklist.md`, `docs/user-journeys/UJ-01..04.md`, `docs/acceptance-criteria/UJ-01..04.md`, `docs/test-matrix/traceability.md`, `README.md`, `AGENTS.md`, `CLAUDE.md`.
- **Verification observed (final tree):** `npm test` 29/29, `node scripts/probe_target.mjs` 6/6, `RESULTS_DIR=results/final bash scripts/run_evals.sh` exit `0` with exact marker `== all demo gates passed ==`, `compare_runs.mjs` exit `1` faulted / `0` reverted, `node scripts/check_markdown.mjs` 46 files 0 errors.
- **Evidence retention:** small YAML/PNG/JSON evidence generated under `results/final/evidence/` and `results/regression-demo/`; all `results/` gitignored (`.gitignore:2`), policy in `docs/build-contract.md:15`.
- **Config truth:** `TARGET_URL`, `TARGET_PORT`, `EXECUTION_PATH`, `RESULTS_DIR`, `HUMAN_SIGNOFF`, `DEMO_FAULT`, `CLI_BIN` read in `src/config.mjs:30`, supported/rejected tests in `tests/config.test.mjs`.

## Future state (target from Orca tab + pack contract)
`D:/dev/codeflow-demo/template/poc-build-prompt.md:105-210` defines the completion contract: reusable pack outside POC root with all links resolving, architecture doc generated/updated with `jeff-explore-code-skill` from the supplied URL, dedicated UJ/AC/test-matrix docs, reusable adoption prompts (and optional plugin/skill bundle when reuse is in scope), CI with offline tests + probe/target job, small inspectable artifacts retained under `results/` or `assets/`, honest commit/remote/hosted status, and optional Level B UI/Allure, video/GIF, live model, Promptfoo layers only when selected. The Orca tab lists 6 reusable prompts (`generate-docs.md`, `generate-system-architecture.md`, `generate-user-journey-e2e-plan.md`, `implement-user-journey-e2e-playwright.md`, `record-user-journey-video-evidence.md`, `reuse-poc-template.md`) plus `scripts/sync_plugin_template.py` keeping 44 template files + architecture prompt bundled in `skills/jeff-poc-from-scratch/assets/`.

## Missing capabilities / gaps

| # | Gap | Evidence | Impact | Classification |
|---|---|---|---|---|
| G-1 | Retained pack entry prompt had unresolved links and validator exception. | `template/poc-build-prompt.md:5-11`, `scripts/check_markdown.mjs:9` | CLOSED: external-pack references, no validator skip; Markdown validation 48 files 0 errors. | **VERIFIED CLOSED** |
| G-2 | CI clean-runner would fail on missing `playwright-cli`. | `.github/workflows/ci.yml`, `package.json:17-20` | CLOSED: `@playwright/cli@0.1.27` declared in devDependencies + lockfile, local JS entry preferred in `src/cli-runner.mjs:10-27`; hosted run still **NOT VERIFIED**. | **VERIFIED CLOSED (local); hosted NOT VERIFIED** |
| G-3 | CI structure differed from pack's explicit `offline tests + probe/target` steps. | `.github/workflows/ci.yml:21-28` | CLOSED: named `Offline tests`, `Target probe`, `One-command gate`, `Regression exports`, `Regression compare` steps. | **VERIFIED CLOSED (workflow text); hosted NOT VERIFIED** |
| G-4 | No small inspectable evidence committed. | `.gitignore:2-5`, `results/sample/*`, `docs/build-contract.md:20` | CLOSED: 37 KB sample report/YAML/PNG committed under `results/sample/`, regenerated outputs ignored. | **VERIFIED CLOSED** |
| G-5 | **Architecture doc not generated via `jeff-explore-code-skill` CodeGraph workflow.** `docs/system-architecture.md:12` records `jeff-explore-code-skill` unavailable; user has now invoked the skill, but `codegraph-codegraph_explore` MCP tool is absent and `codegraph status .` = `Not initialized`. | `docs/system-architecture.md:8-16`, `codegraph status .` | Pack checklist item "generated or updated with jeff-explore-code-skill" remains partially unmet (static inspection + file:line citations were used). | **Partial gap (Medium)** |
| G-6 | **Reduced reusable prompt/skill set.** Only `prompts/build-poc-from-scratch.md` and `prompts/generate-system-architecture.md` exist; pack has 6 prompts plus a bundled `jeff-poc-from-scratch` skill (45 assets) kept in sync by `scripts/sync_plugin_template.py`. | `prompts/`, `D:/dev/codeflow-demo/prompts/`, `D:/dev/codeflow-demo/plugins/jeff-codeflow-poc-template/skills/jeff-poc-from-scratch/assets/` | Reuse of this specific POC works, but pack-level reusable prompts (`generate-docs.md`, `reuse-poc-template.md`, E2E/video prompts) and plugin bundle are absent. Pack marks plugin bundle optional. | **Optional capability gap (Low)** |
| G-7 | **No remote / push / hosted CI.** `git remote -v` empty; 3 local commits only. | `git remote -v`, `docs/evidence.md:9-10`, `README.md:40` | Publication and hosted pass claims remain **NOT VERIFIED** (correctly reported as such). | **Environment/authorization gap (Informational)** |
| G-8 | **Optional evidence layers not implemented** (Level B dashboard + Playwright E2E/Allure, video/GIF, live model/full multi-role workflow, Promptfoo). | `docs/build-contract.md:63-67`, `docs/framework-notes.md:5-14`, `README.md:105-112` | No loss against default Level A scope; explicitly recorded not applicable. Given the linked target is UI automation, adding Level B UI/Allure would be the main optional upgrade. | **Accepted scope omission (not a defect)** |
| G-9 | **Stack deviation from Python/uv starter.** Node ESM `.mjs` + TypeScript spec + `node:test` replaces `uv run pytest -q`, `evals/*.py`, `src/poc_demo/`. | `docs/build-contract.md:35-48`, `package.json:5-10`, `evals/adapter.mjs:6` | Allowed by contract ("or stack equivalent recorded in docs/build-contract.md"); mapping table present. | **Documented deviation (not a defect)** |
| G-10 | Broken `pipeline` script (`package.json:12`, `docs/framework-notes.md:17`, `docs/target-state-spec.md:5`) | `src/cli.mjs:1-24` | CLOSED: `src/cli.mjs` implemented; `HUMAN_SIGNOFF=approved npm run pipeline` → `Step 1: 6 cases; Step 2-3: 9/9 passed; Step 4: tests/login.spec.ts solidified` (exit `0`), fails closed under pending sign-off. | **VERIFIED CLOSED** |

## Execution / call flow relevant to gaps
- Pack target flow (Orca tab): `template/poc-build-prompt.md` → `template/rebuild-from-scratch.md` (Step 0 → phases 0-8) → `evals/adapter.py::make_case_for` → `scripts/run_evals.sh` → `scripts/compare_runs.py` → `docs/evidence.md`/`gate-report.md`/`verification.md`.
- Current flow (`ai-playwright-demo`): `evals/runner.mjs:12` → `evals/adapter.mjs:6` → `src/cli-runner.mjs:90` → `playwright-cli` → `target_app/server.mjs:115`; `scripts/run_evals.sh` → gate marker; `scripts/compare_runs.mjs` → `src/compare.mjs:1`.
- CI closure: `.github/workflows/ci.yml` now declares explicit `Offline tests`, `Target probe`, `One-command gate`, and regression steps; `@playwright/cli@0.1.27` is a devDependency installed by `npm ci`.

## Risks
- **Highest:** G-2 makes the hosted CI skeleton non-reproducible on a clean runner; do not claim hosted pass until fixed and observed.
- **Medium:** G-1 breaks link-resolution for the retained `template/` entry prompt; G-4 means committed history lacks inspectable evidence; G-5 leaves architecture-generation tooling partially unverified.
- **Low/informational:** G-3, G-6, G-7, G-8, G-9.

## Migration steps (if closing gaps)
1. **G-2 (first):** pin `@playwright/cli@0.1.27` in `package.json` devDependencies (or add `npm install -g @playwright/cli@0.1.27` in CI before `playwright-cli install --skills`) and update `docs/runtime-probe.md`/`docs/build-contract.md`; rerun CI skeleton and record observed outcome.
2. **G-3:** split `.github/workflows/ci.yml` into explicit `offline-tests` and `probe-target` steps/jobs (or keep gate job with named steps for `npm test` and `node scripts/probe_target.mjs`), preserving manual live-smoke skeleton only if live layer is later selected.
3. **G-1:** either remove `template/poc-build-prompt.md` from the POC root (full pack already outside repo) or annotate it as an external-pack pointer with no relative links and remove the `SKIP_FILES` exception in `scripts/check_markdown.mjs:9`.
4. **G-4:** commit small inspectable artifacts under `results/sample/` or `assets/` (e.g. `report.md`, `01-login.yml`, `02-products.yml`, small PNGs) while continuing to ignore regenerated `results/final/`; update `.gitignore` and `docs/build-contract.md` retention policy.
5. **G-5:** if CodeGraph MCP becomes available (or after `codegraph init`), run `codegraph explore` on the linked URL/repo contract and update `docs/system-architecture.md` evidence-availability section; otherwise keep the current **NOT VERIFIED** label.
6. **G-6 (optional):** copy `generate-docs.md` and `reuse-poc-template.md` into `prompts/` and link them from `README.md`; add a `skills/jeff-poc-from-scratch/` bundle only if adoption of this POC as a template is requested.
7. **G-8 (optional, requires approval):** select Level B UI + Playwright E2E/Allure, implement real local dashboard and Allure 3 traces/reports, then video/GIF and live model layers only with explicit approval.

## Open decisions
- Whether to keep `template/poc-build-prompt.md` in the POC root or treat pack docs strictly external (G-1).
- Whether to commit small evidence files vs. keep all `results/` generated/ignored (G-4).
- Whether Level B UI/E2E/Allure or reusable plugin bundle is desired (G-6, G-8).
- Whether a Git remote/push and hosted CI validation are authorized (G-7).

## Required evidence before closing each gap
- G-2: observed clean-install CI run or at least local verification with `@playwright/cli` declared as devDependency; hosted result stays **NOT VERIFIED** until a real runner run is observed.
- G-1/G-3/G-4: `node scripts/check_markdown.mjs` exit `0` with no pack-link exception; CI workflow diff + local step dry-run; `git ls-files results assets` showing committed small evidence.
- G-5: recorded `codegraph explore` output or explicit statement that CodeGraph MCP remains unavailable.
- G-6/G-7/G-8: explicit user approval plus observed verification for any newly selected layer or hosted run.

## Upstream closure (skill / prompts / docs) — applied 2026-12-30

Per request, the generator pack in `D:/dev/codeflow-demo` was updated so future from-scratch POCs inherit these rules instead of relying on downstream patching:

| Upstream file | Change | Gaps addressed |
|---|---|---|
| `plugins/jeff-codeflow-poc-template/skills/jeff-poc-from-scratch/SKILL.md` | Added guardrails: CI-declared/installed external CLIs, explicit CI offline + probe steps, entry-point truth, committed small evidence, pack link resolution; Phase 5 now records CodeGraph MCP/index availability explicitly | G-1, G-2, G-3, G-4, G-5, G-10 |
| `template/poc-build-prompt.md` | Added CI-reproducibility and entry-point-truth command clauses; strengthened evidence retention (`results/sample/` or `assets/`), pack link resolution, explicit CI steps; added 4 checklist items | G-1, G-2, G-3, G-4, G-10 |
| `template/rebuild-from-scratch.md` | Phase 2/4/8 exit gates now require declared CLIs, explicit CI steps, resolved entry points, committed small evidence, and resolving pack links | G-2, G-3, G-4, G-10 |
| `template/template-adoption-guide.md` | §7 CI and §9 audit checklist updated with the same invariants | G-1, G-2, G-3, G-4, G-10 |
| `template/starter/.gitignore`, `template/starter/results/sample/.gitkeep`, `template/starter/docs/build-contract.md` | Starter now permits committing small `results/sample/` evidence while ignoring regenerated outputs; retention decision recorded | G-4 |
| `prompts/generate-system-architecture.md` | Architecture prompt Phase 1 step 4 now requires checking CodeGraph MCP tool and `codegraph status` index, marking CodeGraph claims **NOT VERIFIED** when absent | G-5 |
| `scripts/sync_plugin_template.py` | Fixed Windows CRLF translation in `sync()` (`newline="\n"`), which made `--check` fail on Windows | Pack reproducibility |

**Bundled-skill sync VERIFIED:** `python scripts/sync_plugin_template.py` → `bundled assets are in sync (45 template files + architecture prompt)`; `python scripts/sync_plugin_template.py --check` exit `0`. Targeted pack tests `python -m pytest -q --basetemp=D:/dev/temp/pytest-pack tests/test_docs.py tests/test_manifests.py tests/test_specs.py tests/test_quality.py` → `17 passed`. Full pack suite not runnable here (pre-existing `ModuleNotFoundError: playwright` for `tests/e2e` and `PermissionError` on Windows temp for `tests/test_config.py::test_environment_overrides`).

**Local POC sync applied:** `template/poc-build-prompt.md` updated with external-pack references (no broken links), `prompts/generate-system-architecture.md` clause synced, and `scripts/check_markdown.mjs` pack-link skip exception removed.

## Tier 1 generated-repo closure — applied and verified
- G-2: `@playwright/cli@0.1.27` added to `package.json` and `package-lock.json`; `src/cli-runner.mjs:10-27` prefers local `node_modules/@playwright/cli/playwright-cli.js`; `./node_modules/.bin/playwright-cli --version` → `0.1.27`.
- G-10: `src/cli.mjs` created; `HUMAN_SIGNOFF=approved npm run pipeline` → `Step 1: 6 cases; Step 2-3: 9/9 passed; Step 4: tests/login.spec.ts solidified` (exit `0`); default pending sign-off fails closed (`PENDING_HUMAN_SIGNOFF`).
- G-3: `.github/workflows/ci.yml` now has named `Offline tests`, `Target probe`, `One-command gate`, `Regression exports`, and `Regression compare` steps.
- G-4: 37 KB small evidence committed under `results/sample/` (`report.json`, `report.md`, `run_export.json`, `evidence/*.yml`, `evidence/*.png`); `.gitignore:2-5` ignores regenerated `results/` outputs except `results/sample/`.

## Tier 2 documentation/prompt closure — applied and verified
- G-5: `codegraph init --local-only -y .` → 33 files, 225 nodes, 498 edges (0.76 MB); two `codegraph explore` queries grounded `runSuite → makeCaseFor → runHumanGateJourney → cliCommand` and `writeCases / solidifySpec / buildReport / startServer` blast radius with callers/tests. `docs/system-architecture.md` updated with observed CodeGraph CLI evidence and current commit `13e7e3b`; CodeGraph **MCP**, GitNexus, PR and blame remain **NOT VERIFIED**.
- G-6: adopted `prompts/generate-docs.md`, `prompts/reuse-poc-template.md`, and synced `prompts/generate-system-architecture.md` from the pack; README links all four reusable prompts.
- Upstream pack follow-up: `plugins/.../jeff-poc-from-scratch/SKILL.md` and `prompts/generate-system-architecture.md` now prescribe the `codegraph init --local-only -y <repo>` + `codegraph explore` CLI fallback when the MCP tool is absent; bundled assets synced (`45 template files + architecture prompt`), targeted pack tests `17 passed`.

## Final gap status
| Gap | Status | Evidence |
|---|---|---|
| G-1, G-2, G-3, G-4, G-10 | CLOSED | Tier 1 verification above; final Markdown 63 files, 0 errors |
| G-5 | CLOSED (CLI synced) / NOT VERIFIED (MCP, GitNexus, PR, blame) | `codegraph init` + `codegraph sync .` (52 files / 462 nodes / 986 edges) + 4 explore queries; `docs/system-architecture.md` refreshed |
| G-6 | CLOSED | 7 reusable prompts adopted and linked from `README.md:132` |
| G-7 | CLOSED (Round 4) | Remote pushed; final hosted CI `52718114072` on `2bd77fd` success with exact `== all demo gates passed ==` (`52665410161` historical Round 4 run) |
| G-8 | CLOSED (Round 5) | Level B UI/E2E/Allure 4/4, video 330.21s + GIF, live model probe 4/4 + workflow PASS + Promptfoo 5/5 |
| G-11 | CLOSED (Round 3) | Both slash commands rewritten with external-pack location; upstream command + `SKILL.md` guardrail updated |
| G-12 | CLOSED (Round 3) | `docs/build-contract.md:5` and `docs/evidence.md:22` refreshed |
| G-14 | CLOSED (Round 4) | Hosted CI PATH + CLI browser provisioning fixed (`8562d6a`); upstream adoption guide updated (`0e16b75`) |
| G-15 | CLOSED (Round 7) | `codegraph sync .` refreshed index to 52/462/986; `docs/system-architecture.md` HEAD, remote, MCP/agent, and hosted CI claims corrected |
| G-16 | CLOSED (Round 7) | Final hosted ID `52718114072` / HEAD `2bd77fd` propagated across 7 current-status locations; earlier runs labelled historical |
| G-17 | CLOSED (Round 7) | 3 Level B pack prompts adopted into `prompts/` (7/7 parity) and linked from `README.md:132` |
| G-18 | CLOSED (Round 7) | Upstream `1726e4f` + `3b69e0f` freshness rules encoded; Round 7 note added here |
| G-19 | CLOSED (Round 8) | Post-adoption Markdown count (63) and last-code-bearing wording refreshed across 5 lines |

## Round 2 — fresh gap investigation vs `D:/dev/codeflow-demo` (2026-12-30)

- **Scope:** current repo `D:/dev/ai-playwright-demo` HEAD `545a523` (clean, no remotes) vs pack `D:/dev/codeflow-demo` HEAD `e1ec2b4` (clean, `origin https://github.com/jeff-gitcode/codeflow-demo.git`).
- **Evidence availability:** CodeGraph CLI index VERIFIED (`33 files / 225 nodes / 498 edges / 0.76 MB`; `codegraph status .`); 3 `codegraph explore` queries grounded call paths and blast radius; native Git log/blame VERIFIED on both repos; `gh pr list` → `no git remotes found` locally and empty output on pack; CodeGraph **MCP** tool, GitNexus, PR review, and hosted CI **NOT VERIFIED**.
- **Call-chain evidence (CodeGraph CLI):** `runSuite (evals/runner.mjs:12)` → `makeCaseFor (evals/adapter.mjs:6)` → `runHumanGateJourney (src/cli-runner.mjs:189)` → `cliCommand (src/cli-runner.mjs:29)`; blast radius `loadConfig (src/config.mjs:30)` 14 callers (tests `tests/config.test.mjs`), `buildReport (src/report.mjs:6)` 5 callers (`tests/report.test.mjs`), `compareRecords (src/compare.mjs:1)` 3 callers (`tests/compare.test.mjs`), `solidifySpec (src/solidify.mjs:1)` 5 callers (`tests/solidify.test.mjs`), `writeCases (src/requirements-to-cases.mjs:63)` 3 callers (`tests/requirements.test.mjs`), `startServer (target_app/server.mjs:115)` 6 callers (`tests/cli-runner.test.mjs`).

### Confirmed remaining gaps
| ID | Gap | Evidence | Fix (docs/commands only) |
|---|---|---|---|
| G-11 (MEDIUM) | Slash-command entry points `.claude/commands/build-poc-from-scratch.md` and `.opencode/commands/build-poc-from-scratch.md` are byte-identical to pack command from commit `872bf91` and still tell the agent to read `template/rebuild-from-scratch.md`, `template/template-adoption-guide.md`, `prompts/generate-system-architecture.md`, and `template/starter/` as local paths; none of those exist in this repo (only `template/poc-build-prompt.md` is retained). `scripts/check_markdown.mjs` misses them because paths are in code spans, not Markdown links. | `git blame -L 8,9` → `872bf91`; `ls template/`; `diff -u` against `plugins/.../commands/build-poc-from-scratch.md` → identical | Annotate external-pack location `D:/dev/codeflow-demo/template/...` in both commands and point architecture prompt step to local adapted `prompts/generate-system-architecture.md` |
| G-12 (LOW) | Drifted doc claims: `docs/build-contract.md:5` still says `playwright-cli@0.1.27 (global)` after `@playwright/cli@0.1.27` became a local devDependency (`package.json:18`); `docs/evidence.md:22` retains ~19.8s gate timing vs final observed 18.935s | direct reads; `package.json`; `docs/verification.md` | Update two lines; revalidate Markdown |

### Parity differences — accepted deviations, not defects
| Area | Pack `D:/dev/codeflow-demo` | Current repo | Rationale |
|---|---|---|---|
| Prompts | 6 reusable prompts | 4 (`build-poc-from-scratch`, `generate-docs`, `generate-system-architecture`, `reuse-poc-template`) | 3 absent prompts are Level B E2E-plan / Playwright E2E / video-evidence, out of scope in `docs/build-contract.md` |
| Plugin/skill bundle | `plugins/jeff-codeflow-poc-template/` with `jeff-poc-from-scratch` + `jeff-codeflow-poc-template` skills and bundled assets | No bundled `jeff-poc-from-scratch` skill; adapted `template/poc-build-prompt.md`, `.claude/commands`, `skills/*`, `.claude/skills/playwright-cli` | Pack isolation; upstream skill/prompt contract synced into `D:/dev/codeflow-demo` commit `e1ec2b4` |
| Env template | `template/starter/.env.example` | Config table in `docs/build-contract.md`; no `.env` loader in Node runtime | Node ESM stack adaptation |
| CI | Starter `offline` job (offline tests + probe) | `offline-gate` job with named offline-tests, probe-target, one-command gate, regression exports + compare steps; `npm ci` installs local `@playwright/cli` | Meets/exceeds pack Phase 4 gate; hosted run still **NOT VERIFIED** |
| Git/hosted | 8+ commits, remote `origin` | 6 local commits, no remote, no PRs | G-7 decision-gated |

### Verified matches to pack contract
Step 0 docs, specs/plan, UJ/AC/test-matrix, training docs 01-11, config truth (`src/config.mjs:30`), adapter seam (`evals/adapter.mjs:6`), deterministic gate (`== all demo gates passed ==`), regression compare (`1` faulted / `0` reverted), committed `results/sample/` evidence, resolved retained `template/` links, CodeGraph CLI architecture evidence, and Markdown validation (`50 files, 0 errors`).

## Round 3 — closure of G-11 and G-12 (skill / prompts / docs)
- **Upstream pack (`D:/dev/codeflow-demo`):** `plugins/jeff-codeflow-poc-template/commands/build-poc-from-scratch.md` Step 1 now reads pack files from the installed `jeff-poc-from-scratch` skill `assets/` or external pack root, explicitly not assuming they exist inside the generated repo; `SKILL.md` step 7 adds the guardrail to rewrite pack-relative paths when copying slash commands into a generated repo.
- **Local POC:** `.claude/commands/build-poc-from-scratch.md` and `.opencode/commands/build-poc-from-scratch.md` now link local adapted entry files and annotate `D:/dev/codeflow-demo` for external pack files; `docs/build-contract.md:5` records local `@playwright/cli` devDependency + global fallback; `docs/evidence.md:22` records final observed gate duration `18.935s`.

## Round 4 — G-7 hosted publication and G-14 CI PATH fix (2026-12-30)
- **Publication:** pushed pack commits `059c09e..0e16b75` to `https://github.com/jeff-gitcode/codeflow-demo.git`; created public remote `https://github.com/jeff-gitcode/ai-playwright-demo` and pushed HEAD `480e7c5`.
- **G-14 root cause (observed on hosted runner):** run `52665149522` failed exit `127` at `playwright-cli --version` (`command not found`). `npm ci` creates `node_modules/.bin`, but GitHub Actions does not add it to `PATH` for subsequent `run:` steps; additionally `@playwright/cli@0.1.27` bundles `playwright-core@1.67.0-alpha-2026-12-17` vs `@playwright/test@1.66.1`, requiring its own browser install.
- **Fix `8562d6a`:** append `$PWD/node_modules/.bin` to `$GITHUB_PATH` and run `playwright-cli install-browser chromium` alongside `npx playwright install chromium`. Upstream `template/template-adoption-guide.md:230` (pack `0e16b75`) encodes the same rule; bundled assets synced, targeted pack tests 17 passed.
- **Hosted CI VERIFIED:** `52665410161` on `8562d6a` → `offline-gate` success in 1m31s, all 18 steps green; hosted log contains exact `== all demo gates passed ==`, `target probe: 6/6 checks passed`, `scenario suite: 9 passed, 0 failed, 0 skipped`, `1 passed (987ms)`, `REGRESSION: 1 scenario(s) regressed`, `OK: no regression`. Pack hosted CI `52665118556` success (17s); `0e16b75` docs-only push did not trigger pack CI due to path filters.

## Round 5 — G-8 approved evidence layers (2026-12-30)
- **Contract first:** `docs/build-contract.md` updated to include Level B UI/E2E/Allure, video/GIF, and opt-in local Ollama/Promptfoo with canonical commands before implementation.
- **Level B:** `target_app/dashboard.mjs` + `/dashboard`, `/api/state`, `/api/evidence`, `/api/openapi.json` backed by real on-disk reports/exports; `playwright.e2e.config.ts` + `tests/e2e/dashboard.spec.ts` → `4 passed (2.8s)`; `allure-playwright` + `allure-commandline` → directory + standalone `2,632,425-byte` HTML; `scripts/verify_allure_report.mjs` browser-verified `file://` + HTTP, 4 passed results, 9 screenshots, 4 trace archives with `trace.trace`.
- **Video/GIF:** `scripts/record_user_journey_video.mjs` (16 real UI/API steps × 20s), `scripts/narrate_video.py` (`edge-tts`, SRT burn-in), `scripts/verify_video.mjs` (`ffmpeg-static`/`ffprobe-static`), `assets/user-journey.gif` (624,053 bytes). Final: `330.21s`, VP9/Opus, `0` black events, `-27.6 dB`, `0` over-slot warnings, 16 mid-step frames visually checked, `== all video gates passed ==`. First recording had 2 blackdetect events on dark live-API pages; lightened those real pages and re-recorded from scratch.
- **Live model / Promptfoo:** `src/config.mjs` adds opt-in `LIVE_MODE`, `OLLAMA_URL`, `OLLAMA_MODEL` (loopback only); `src/live-agent.mjs` emits strict role reports while human gates/faults/real CLI remain unchanged; `scripts/probe_live_model.mjs` → `4/4`; `scripts/run_live_workflow.mjs` → `5 roles; report=PASS`; `tests/live.test.mjs` 3 deterministic + 1 marker-live test; `evals/promptfoo/` local provider + 5 calibrated tests → `5 passed, 0 failed, 0 errors` with `--no-cache --no-share`.
- **Gate isolation fixes:** `playwright.config.ts:9` `testIgnore: '**/e2e/**'` keeps the deterministic 0-Token gate to 1 solidified spec; `scripts/clean_e2e.mjs` prevents stale Allure results between E2E runs; `npm test` now 32 pass + 1 marker-live skip; Markdown 59 files, 0 errors.

## Round 6 — opt-in Playwright MCP and local Ollama agent (2026-12-30)
- **Contract first:** `docs/build-contract.md` updated to include dedicated opt-in MCP and local-agent scripts while keeping `requireCliDefaultPath` fail-closed for `EXECUTION_PATH=mcp` on generic paths.
- **Playwright MCP:** `src/mcp-runner.mjs` + `scripts/probe_mcp.mjs` use real `@playwright/mcp@0.0.88` over stdio via `@modelcontextprotocol/sdk@1.32.3` with shared `findRefByRoleName`, `assertFreshRef`, `applyFault`, and `isPolicyRefusal`; `npm run probe:mcp` → `5/5 checks passed` (2 snapshots + 1 screenshot under `results/mcp-probe/evidence/`).
- **Local agent loop:** `scripts/run_local_agent.mjs` has Ollama `qwen3-coder:latest` choose actions from real CLI snapshots with completed-action state; real `playwright-cli` executes every action, `HUMAN_SIGNOFF=approved` + `buildReport` enforced; observed `steps=3; tools=8; report=PASS` (`results/local-agent/workflow.json`).
- **Upstream:** `plugins/.../SKILL.md:26` now requires optional MCP/local-agent paths to be dedicated opt-in scripts sharing ref-freshness, policy-refusal, human-gate, and fault guards.
- **Round 6 Markdown snapshot:** 60 files, 0 errors; default gate still `== all demo gates passed ==`; hosted CI `52718114072` success (`52715378292` was the earlier G-8 run). Current count is 63 files after Round 7 prompt adoption.

## Round 7 — freshness gaps G-15..G-18 vs `D:/dev/codeflow-demo` `4fedd28` (2026-12-30)
- **Scope:** fresh `jeff-explore-code-skill` investigation of `ai-playwright-demo` `2bd77fd` vs pack `1726e4f` → `3b69e0f`. All functional/contract gaps remained closed; Round 2 parity rows above are historical (`545a523` / `e1ec2b4`) and superseded by this round.
- **G-15 (CodeGraph + architecture stale):** `codegraph explore "probeMcp runLocalAgent recordUserJourneyVideo"` reported *"Not in the index"* on the old 33/225/498 index. `codegraph sync .` synced 23 files (+19, ~4) → **52 files / 462 nodes / 986 edges / 1.39 MB**; `runMcpLoginJourney (src/mcp-runner.mjs:14)` and `buildReport (src/report.mjs:6)` (9 callers) confirmed. `docs/system-architecture.md` refreshed at lines 6, 8-9, 18-22, 125, 130-131, 203-204; stale "no remote", `13e7e3b`, and "MCP not implemented" claims removed.
- **G-16 (status drift):** final hosted CI `52718114072` on `2bd77fd` propagated to `README.md:41,103`, `docs/build-contract.md:22,84`, `docs/evidence.md:3,8`, `docs/verification.md:27`, `docs/10-limits.md:6`, `docs/gate-report.md:28`, `docs/gap-analysis.md` status; `52665410161` explicitly labelled historical Round 4 evidence.
- **G-17 (prompt parity):** adopted `generate-user-journey-e2e-plan.md`, `implement-user-journey-e2e-playwright.md`, `record-user-journey-video-evidence.md` from pack `prompts/` (7/7 parity, no broken links) and linked from `README.md:132`.
- **G-18 (upstream encoding):** pack `1726e4f` audit item + final-checklist reason rule acknowledged; upstream `3b69e0f` → `4fedd28` adds `codegraph sync`, current HEAD/remote, hosted CI run ID for the last code-bearing commit, and prompt-inventory parity checks to `template/template-adoption-guide.md:261` and `template/rebuild-from-scratch.md:557`; bundled assets synced.

## Round 8 — G-19 post-adoption doc count/wording refresh (2026-12-30)
- Adopting 3 Level B prompts raised validated Markdown from 60 to 63 files; refreshed `README.md:40`, `docs/system-architecture.md:201`, and `docs/gap-analysis.md:100`, aligned Round 7 heading with upstream `4fedd28`, and relabelled `docs/gate-report.md:28` "Final tree" → "Last code-bearing tree" (`2bd77fd`; docs-only HEAD `ba07608` → this commit).
- Per `template/rebuild-from-scratch.md:557`, hosted CI ID stays scoped to the last code-bearing commit (`52718114072`); no ID chase for docs-only commits.

## Round 9 — README GIF size parity with `D:/dev/codeflow-demo` (2026-12-30)
- **Root cause:** `scripts/verify_video.mjs:45` generated the 8× full-video preview at `480×270`, `2 fps`, `64` colors (83 frames / 41.5s / `624,053` bytes), versus pack `D:/dev/codeflow-demo/assets/journey-evidence-video.gif` at `1280×720`, `4 fps`, `6,716,256` bytes. `README.md:49` also used raw HTML `<img src="assets/user-journey.gif" width="480">`, which `scripts/check_markdown.mjs` did not validate.
- **Fix:** regenerate GIF from the existing verified `results/journey-video/video.webm` at native `1280×720`, `4 fps`, `128` colors → `165` frames / `41.25s` / `6,513,202` bytes; switch `README.md:49` to portable Markdown `![8x live UI/API walkthrough preview](assets/user-journey.gif)`; extend `scripts/check_markdown.mjs:81-84` to validate local `<img>`/`<iframe>` `src` paths (failing test confirmed on a throwaway broken `<img>` file).
- **Verification:** `node scripts/verify_video.mjs` → `== all video gates passed ==`; 3 sampled GIF frames visually checked; `node scripts/check_markdown.mjs` → 63 files, 0 errors; default gate unchanged.

## Round 10 — live UI/dashboard/tooling directly in the journey video (2026-12-30)
- **Priority requirement:** the walkthrough video must show real UI, dashboard, and tooling directly for live visual evidence during the user journey.
- **Root cause found:** two steps used `page.setContent(prettyApiPage(...))` (synthesized JSON pages), burned-in captions were `FontSize=20` (≈50 px at 720p, covering ~35% of the frame), and the dashboard hardcoded `29 / 29 pass` while `npm test` had 32 tests.
- **Fix:** `scripts/record_user_journey_video.mjs` now drives real `#refresh-btn` dashboard state and real `#captcha-submit` form POST (403 rendered by the server), removing `prettyApiPage`; `scripts/narrate_video.py:74` uses `FontSize=12,Outline=1,Shadow=0,Alignment=2,MarginV=12`; `scripts/run_evals.sh:15-19` records real pass/fail counts to `results/final/offline-tests.json`; `target_app/dashboard.mjs` reads that file instead of a hardcoded count; `tests/e2e/dashboard.spec.ts` asserts the live count.
- **Observed:** gate `32 / 0` (`offline-tests.json` = `{"passed":32,"failed":0}`), E2E `4/4`, video `330.33s` / `0` black / `-27.4 dB` / `0` over-slot warnings / `== all video gates passed ==`, GIF `1280×720`, `4 fps`, `165` frames, `4,710,196` bytes; dashboard and Allure frames visually checked (`32 / 32 pass`, live OpenAPI, 4/4 Allure, compact captions).
- **Upstream:** `SKILL.md:28`, `template/template-adoption-guide.md:261`, and `prompts/record-user-journey-video-evidence.md:18-19` now require real UI/dashboard/tooling directly, compact captions, and no terminal/static/synthesized substitutes.

## Remaining NOT VERIFIED (external/prohibited, no local action)
Cloud-model calibration (no cloud keys authorized), external/production target site and real accounts (policy forbids), third-party "80%" speedup benchmark (article states none exists), CodeGraph MCP / GitNexus MCP (tools not exposed in this harness; `gh pr list --state all` returns `[]` on both repos because commits were pushed directly to `master`, and native `git log`/`git blame` were verified), hosted live-model/media CI (18 GB model + TTS/media not provisioned on hosted runners; local-only by design).
