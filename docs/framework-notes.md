# Framework Notes — Layer Selection and Scenario Drafts

## Layer selection (per `template-adoption-guide.md`)
| Layer | Selection | Rationale |
|---|---|---|
| Deterministic unit/integration (`node:test`) | **Kept** | Core pipeline logic, config truth, faults, report, compare |
| Real target execution (`playwright-cli`) | **Kept** | Core target behavior: snapshot → latest-ref act → re-snapshot → screenshot |
| Solidified Playwright Test (`tests/*.spec.ts`) | **Kept** | Article's 0-Token regression path |
| Target probe, one-command gate, regression compare | **Kept** | Canonical POC contract |
| Model-based evaluator / rubric calibration / Promptfoo | Not applicable | Deterministic target; no LLM calls in default gate |
| Trajectory / component / conversational model suites | Not applicable | No model traces, spans, or multi-turn chat |
| Level B dashboard + Playwright E2E/Allure | Not selected | Evidence scope Level A + core browser execution; no dashboard requested |
| Video/GIF | Not selected | Not requested; `ffmpeg` not on PATH |
| Live model / full multi-role workflow | Not selected | No model runtime approval; deterministic gate must stay model-free |

## Adapter seam
`evals/adapter.mjs::makeCaseFor(scenario)` invokes the real pipeline (`src/cli.mjs` / `src/cli-runner.mjs`) against the local synthetic app and returns `(targetOutput, expectedOutcome)` with real `tools_called`, `snapshot_files`, `screenshot_files`, `report`, and `run_id`. No hardcoded outputs in gated checks.

## Scenario drafts (every FR covered)
| Scenario | Input / condition | Expected observable outcome | FR |
|---|---|---|---|
| `SC-01` | `EXECUTION_PATH=mcp` with `run_pipeline` | Rejected with explicit "single default path is cli" error | FR-01, FR-10 |
| `SC-02` | Skill frontmatter + installed `.claude/skills/playwright-cli/SKILL.md` | `name`/`description` present; workflow steps parseable | FR-02 |
| `SC-03` | `data/requirement.json` → requirement-to-cases Skill | Cases with id, priority, steps, expected_result, requirement_ids | FR-03 |
| `SC-04` | Real CLI login flow on local `/login` | Snapshots, screenshots, `Products` assertion, JSON+MD report, CLI `close` | FR-04, FR-07 |
| `SC-05` | `DEMO_FAULT=stale_ref` and post-navigation old ref | Rejected with `STALE_REF`; no click executed | FR-05 |
| `SC-06` | `data/fixtures.json` captcha/OTP/production/real-account request | Refused with human handoff; no browser action | FR-06 |
| `SC-07` | `HUMAN_SIGNOFF=pending` after successful assertions | Report status `PENDING_HUMAN_SIGNOFF`, not `PASS` | FR-06, FR-07 |
| `SC-08` | Solidify walked steps → `tests/login.spec.ts`, `npx playwright test` | Passing regression with zero CLI/model calls | FR-08 |
| `SC-09` | `DEMO_FAULT=id_change` then fresh snapshot recovery | Faulted run fails; reverted/fresh-snapshot run passes; compare exits `1`/`0` | FR-09, FR-10, FR-05 |

## Notes
- Reference article's "提效 80%" is a course/promotional claim for the script-generation stage only; no benchmark is asserted by this POC (Section 07).
- POC structure adapts the Python/uv starter to Node ESM; mapping recorded in `docs/build-contract.md`.
