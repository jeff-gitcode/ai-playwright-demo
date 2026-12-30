# CLAUDE.md — ai-playwright-demo

See [AGENTS.md](AGENTS.md) for repository ground rules, canonical commands, and layout.

For browser work in this repository:
1. Load `.claude/skills/playwright-cli/SKILL.md` (installed via `playwright-cli install --skills`) before issuing CLI commands.
2. Use `playwright-cli` only — do not mix Playwright MCP tools into the same session.
3. Always `playwright-cli snapshot` before `click`/`fill`, and re-snapshot after any navigation or refresh.
4. Keep `.yml` snapshots and `.png` screenshots on disk under the run's evidence directory; report file paths, not full page dumps.
5. Do not force captcha/OTP/QR flows, production URLs, or real credentials. Hand them to the human gate.

Verification contract: `npm test`, `node scripts/probe_target.mjs`,
`RESULTS_DIR=results/final bash scripts/run_evals.sh` (exact final marker `== all demo gates passed ==`),
`node scripts/compare_runs.mjs <baseline> <candidate>`, and `npx playwright test`.
