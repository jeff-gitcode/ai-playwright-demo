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

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **ai-playwright-demo** (811 symbols, 1657 relationships, 18 execution flows).

> Index stale? Run `node .gitnexus/run.cjs analyze --index-only` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? Bootstrap with `npx`, `bunx`, or `pnpm dlx` — e.g. `bunx gitnexus@latest analyze` (npm 11 npx crash; #1939).

## Always Do

- **MUST run impact before editing.** Use `impact({target: "symbolName", direction: "upstream"})` or `node .gitnexus/run.cjs impact "symbolName" --direction upstream --repo .`; report callers, processes, and risk. Never substitute grep for graph analysis.
- **MUST analyze graph changes before committing.** Use `detect_changes({scope: "all"})` (MCP) or `node .gitnexus/run.cjs detect-changes --scope all --repo .` (CLI fallback). `partial: true` or `truncated: true` is not a clean check — a zero means unseen, not unaffected; re-run it. For regression review: `detect_changes({scope: "compare", base_ref: "main"})` or `node .gitnexus/run.cjs detect-changes --scope compare --base-ref "main" --repo .`.
- MUST warn on HIGH/CRITICAL `risk` pre-edit; never use `riskSharedAxes` to waive a HIGH/CRITICAL `risk` warning. Compare File/symbol: MCP File omits axes; Graph-RAG expands File.
- **MUST treat `risk: UNKNOWN` as unresolved, not as low.** An empty caller set is not evidence the symbol is unused — it can also mean the callers are not resolvable by the index (plain-object property access, dynamic dispatch, cross-language calls). `impact` pairs `UNKNOWN` with a `riskNote` saying so. Confirm with a text search before treating the symbol as safe to change or delete; do not proceed on the strength of a zero.
- **MUST use `query({search_query: "concept"})` for concepts/flows, `context({name: "symbolName"})` for a named symbol, or `impact` for blast radius, on read-only callers, dependencies, imports, or execution flow.** Graph first; text search only for empty/`UNKNOWN`/literals.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method before MCP/CLI impact analysis.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis, and never read `UNKNOWN` as an all-clear — it means the walk could not answer, which is the one verdict that requires confirming by other means.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit before MCP/CLI graph change analysis.

## Resources

| Resource | Use for |
| --- | --- |
| `gitnexus://repo/ai-playwright-demo/context` | Codebase overview, check index freshness |
| `gitnexus://repo/ai-playwright-demo/clusters` | All functional areas |
| `gitnexus://repo/ai-playwright-demo/processes` | All execution flows |
| `gitnexus://repo/ai-playwright-demo/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
| --- | --- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->
