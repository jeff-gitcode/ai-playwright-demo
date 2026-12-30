# Traceability — Step 0 Skeleton (updated through Phase 8)

Status legend: `PLANNED` → `IMPLEMENTED` → `VERIFIED` (after observed run). Unrun items stay `NOT VERIFIED`.

| Requirement | Acceptance | Scenario / test ID | Gate check / evidence | Status |
|---|---|---|---|---|
| FR-01 role separation, single default path | AC-01, AC-08 | `SC-01`, `tests/config.test.mjs` | `config.mjs` rejects mixed MCP execution; docs role table | PLANNED |
| FR-02 Skill install + SOP frontmatter | AC-01 | `SC-02`, `tests/skills.test.mjs` | `.claude/skills/playwright-cli/SKILL.md`, `skills/requirements-to-cases/SKILL.md` | PLANNED |
| FR-03 requirement → cases Skill | AC-01 | `SC-03`, `tests/requirements.test.mjs` | `data/cases.json`, `docs/user-journeys/UJ-01.md` | PLANNED |
| FR-04 real CLI exploration + disk evidence | AC-02 | `SC-04`, `tests/cli-runner.test.mjs` | `scripts/probe_target.mjs`, `results/final/evidence/*.yml`, `*.png` | PLANNED |
| FR-05 ref freshness / stale-ref guard | AC-03 | `SC-05`, `faults.stale_ref`, `tests/faults.test.mjs` | faulted regression export exits `1` | PLANNED |
| FR-06 human gate + four don't touch | AC-04 | `SC-06`, `SC-07`, `tests/report.test.mjs` | refusal cases in `probe_target.mjs`, `results/final/report.md` | PLANNED |
| FR-07 execution → report | AC-05 | `SC-04`, `SC-06`, `tests/report.test.mjs` | `results/final/report.json`, `report.md` | PLANNED |
| FR-08 solidify → `tests/*.spec.ts`, 0 Token | AC-06 | `SC-08`, `tests/*.spec.ts` | `npx playwright test` in gate | PLANNED |
| FR-09 claim hygiene ("80%" scope) | AC-07 | `SC-09`, `tests/requirements.test.mjs` | `docs/input-requirements.md`, `docs/evidence.md` | PLANNED |
| FR-10 deterministic gate + config truth | AC-07, AC-08 | `SC-01`..`SC-09`, `tests/config.test.mjs` | `scripts/run_evals.sh` marker, `compare_runs.mjs` exits `1`/`0` | PLANNED |

Detailed test-to-requirement mapping also maintained in `docs/test-matrix/traceability.md` after Phase 3.
