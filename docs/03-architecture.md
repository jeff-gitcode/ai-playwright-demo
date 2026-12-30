# 03 — Architecture

Full architecture with Mermaid diagrams and file:line citations lives in `docs/system-architecture.md`. Mental model: `data/requirement.json` → `src/requirements-to-cases.mjs` → `evals/adapter.mjs` → `src/cli-runner.mjs` → `playwright-cli` → `target_app/server.mjs`; evidence to `results/final/evidence/`; report via `src/report.mjs`; spec via `src/solidify.mjs` → `npx playwright test`.
