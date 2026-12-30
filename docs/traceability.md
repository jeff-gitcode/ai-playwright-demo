# Traceability — Step 0 Skeleton (updated through Phase 8)

Status: **VERIFIED** means the scenario/test/gate command was observed passing locally on 2026-12-30. Detailed matrix in `docs/test-matrix/traceability.md`.

| Requirement | Acceptance | Scenario / test ID | Gate check / evidence | Status |
|---|---|---|---|---|
| FR-01 role separation, single default path | AC-01, AC-08 | `SC-01`, `tests/config.test.mjs` | `src/config.mjs:65` rejects mcp execution; role table in `docs/input-requirements.md` | VERIFIED |
| FR-02 Skill install + SOP frontmatter | AC-01 | `SC-02`, `tests/skills.test.mjs` | `.claude/skills/playwright-cli/SKILL.md`, `skills/*/SKILL.md` | VERIFIED |
| FR-03 requirement → cases Skill | AC-01 | `SC-03`, `tests/requirements.test.mjs` | `data/cases.json`, `docs/user-journeys/UJ-01.md` | VERIFIED |
| FR-04 real CLI exploration + disk evidence | AC-02 | `SC-04`, `tests/cli-runner.test.mjs` | `scripts/probe_target.mjs` 6/6; `results/final/evidence/01-login.yml`, `02-products.yml`, `03-products.png` | VERIFIED |
| FR-05 ref freshness / stale-ref guard | AC-03 | `SC-05`, `SC-09`, `tests/faults.test.mjs` | faulted compare exits `1` on `SC-04` | VERIFIED |
| FR-06 human gate + four don't touch | AC-04 | `SC-06`, `SC-07`, `tests/report.test.mjs` | `results/final/evidence/04-human-gate.yml`, `05-human-gate.png`, `report.json` | VERIFIED |
| FR-07 execution → report | AC-05 | `SC-04`, `SC-06`, `tests/report.test.mjs` | `results/final/report.json`, `report.md` | VERIFIED |
| FR-08 solidify → `tests/*.spec.ts`, 0 Token | AC-06 | `SC-08`, `tests/solidify.test.mjs` | `npx playwright test` 1 passed in gate | VERIFIED |
| FR-09 claim hygiene ("80%" scope) | AC-07 | `SC-09`, `tests/requirements.test.mjs` | `docs/input-requirements.md` FR-09, `docs/evidence.md` | VERIFIED |
| FR-10 deterministic gate + config truth | AC-07, AC-08 | `SC-01`..`SC-09`, `tests/config.test.mjs` | `run_evals.sh` `== all demo gates passed ==`; compare `1`/`0` | VERIFIED |
