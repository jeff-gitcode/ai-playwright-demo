# Experience Notes

- Total local implementation and verification performed on 2026-12-30 with no cloud keys or external target calls.
- Observed gate runtime ~19.8s; regression export ~25.8s; offline `node:test` suite ~0.45s.
- Only small deterministic artifacts are committed (`data/cases.json`, `tests/login.spec.ts`); browser snapshots/screenshots and run exports remain gitignored under `results/` per retention policy.
- Hosted CI, Level B UI/E2E/Allure, walkthrough video/GIF, opt-in local Ollama/Promptfoo, opt-in Playwright MCP, and opt-in local Ollama agent loop are **VERIFIED** with observed commands and outputs; cloud-model calibration, external/production targets, hosted live-model/media CI, and third-party "80%" benchmark remain **NOT VERIFIED**.
