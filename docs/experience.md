# Experience Notes

- Total local implementation and verification performed on 2026-12-30 with no cloud keys or external target calls.
- Observed gate runtime ~19.8s; regression export ~25.8s; offline `node:test` suite ~0.45s.
- Only small deterministic artifacts are committed (`data/cases.json`, `tests/login.spec.ts`); browser snapshots/screenshots and run exports remain gitignored under `results/` per retention policy.
- Hosted CI, live AI agent execution, MCP server, video/GIF, and third-party "80%" benchmark remain **NOT VERIFIED**; no claims are made about them.
