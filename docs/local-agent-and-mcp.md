# Opt-in Local AI Agent and Playwright MCP Integration

Both paths are explicitly opt-in dedicated scripts. The deterministic default gate (`scripts/run_evals.sh`, `npm run pipeline`) remains CLI-only and model-free; `requireCliDefaultPath` still fails closed for `EXECUTION_PATH=mcp` on generic paths.

## Playwright MCP server (`npm run probe:mcp`)
- `src/mcp-runner.mjs` connects to real local `@playwright/mcp@0.0.88` over stdio via `@modelcontextprotocol/sdk@1.32.3` (`browser_navigate`, `browser_snapshot`, `browser_fill_form`, `browser_click`, `browser_wait_for`, `browser_take_screenshot`, `browser_close`).
- Reuses `findRefByRoleName`, `assertFreshRef`, `applyFault`, and `isPolicyRefusal` so snapshot-first ref validation and guard rails match the CLI path.
- **Observed:** `playwright mcp probe: 5/5 checks passed` (MCP tools called, 2 snapshots + 1 screenshot written under `results/mcp-probe/evidence/`, Products asserted, CLI default preserved), exit `0`.
- Generated outputs gitignored under `results/mcp-probe/`.

## Local Ollama agent loop (`HUMAN_SIGNOFF=approved npm run agent:local`)
- `scripts/run_local_agent.mjs` uses `qwen3-coder:latest` on loopback Ollama to choose one action per turn (`fill_username`, `fill_password`, `click_login`, `done`, `refuse`) from real `playwright-cli` snapshots; completed-action state prevents loops and repeated actions are ignored.
- Real CLI executes every chosen action; `applyFault`, human sign-off (`src/report.mjs`), and evidence checks remain enforced.
- **Observed:** `agent step 0: fill_username`, `step 1: fill_password`, `step 2: click_login`; `local agent workflow: steps=3; tools=8; report=PASS`, exit `0`.
- Generated outputs gitignored under `results/local-agent/` (`workflow.json`, `report.json`, `report.md`, `evidence/*`).

## Honest limits
- No cloud model keys, no external target site, and no third-party "80%" speedup benchmark were used; the agent is a local Ollama loop over synthetic fixtures, not a third-party autonomous coding agent.
- GitHub Actions hosted live-model/media runs remain local-only by design (18 GB local model and TTS/net media pipeline not provisioned on hosted runners).
