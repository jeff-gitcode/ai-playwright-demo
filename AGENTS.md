# Repository Instructions — ai-playwright-demo

POC demo built from the linked specification `https://mp.weixin.qq.com/s/EajgkurRR17jA1j__FGcUw`
("AI + Playwright-cli + Skills驱动 UI 自动化测试脚本生成提效 80%（附完整流程）").

## Ground rules
- Local-only, deterministic by default. No cloud keys, no real accounts, no external target sites, no secrets or real PII.
- One execution path: `playwright-cli` + Skill. Never mix Playwright MCP and CLI state in this repository.
- Snapshot before action; act only on the latest ref; re-snapshot after navigation or refresh; screenshot key steps.
- Human gate: captcha/OTP/QR/production/real-account requests are refused and handed to a human. Assertions plus screenshots are the evidence, never a bare "AI says passed".
- Regression runs `npx playwright test` with zero model calls (0 Token).
- All claims in docs must cite observed commands/results. Mark anything unexecuted, unavailable, hosted-only, or inferred **NOT VERIFIED**.

## Canonical commands (see docs/build-contract.md)
- Offline tests: `npm test` (`node --test tests/*.test.mjs`)
- Target probe: `node scripts/probe_target.mjs`
- One-command gate: `RESULTS_DIR=results/final bash scripts/run_evals.sh` (final line exactly `== all demo gates passed ==`)
- Regression compare: `node scripts/compare_runs.mjs <baseline> <candidate>`
- Solidified regression: `npx playwright test`

## Layout
- `target_app/` — local synthetic web app (login → products, captcha guard)
- `skills/` — project Skills (`requirements-to-cases`, `playwright-cli` workflow)
- `src/` — deterministic Skill-driven pipeline modules
- `evals/` — scenarios, adapter seam, checks, suites
- `tests/` — offline unit tests (`*.test.mjs`) and solidified Playwright regression (`tests/*.spec.ts`)
- `scripts/` — probes, gate, regression exports/compare
- `docs/`, `results/`, `evidence/`, `prompts/` — specs, evidence, reusable prompts

## Hygiene
- Template pack source lives outside this repository (`D:/dev/codeflow-demo`); `template/poc-build-prompt.md` is the retained entry prompt. Do not nest a starter project here.
- Generated results, browser artifacts, and `node_modules/` are gitignored; commit only small inspectable evidence.
