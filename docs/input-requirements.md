# Input Requirements — Linked Specification Intake (Step 0)

- **Source link:** https://mp.weixin.qq.com/s/EajgkurRR17jA1j__FGcUw
- **Retrieval date:** 2026-12-30
- **Access result:** VERIFIED — direct HTML fetch (browser UA) after `read` tool returned a WeChat captcha page. Title: `AI + Playwright-cli + Skills驱动 UI 自动化测试脚本生成提效 80%（附完整流程）`. Full article body read from `#js_content`; no other linked pages required.
- **Target repository:** `D:/dev/ai-playwright-demo` (initialized from a pack entry prompt + commands; baseline commit `872bf91e3f4cacbd111005bba50921517b0192db`).

## Goal / problem / users
- **Problem (Section 01):** Writing a UI test takes ~10 minutes of typing but ~2 hours of manual page exploration (DOM inspection, locator trials, ad-hoc sleeps, screenshots). Frontend ID changes cause repeat exploration.
- **Goal (Sections 02, 05):** Give an AI agent "a pair of hands" (`playwright-cli`) and "a manual" (`Skill`) so it explores the page, produces a report with snapshots/screenshots, and solidifies walked steps into a Playwright Test script used for 0-Token regression.
- **Users:** UI test engineers / AI coding agents / reviewers who sign off on assertions and screenshots (Sections 08, 10).

## Functional requirements

| ID | Requirement | Source section |
|---|---|---|
| FR-01 | Four-role separation and one default path: Playwright engine, Playwright MCP (alternative), Playwright CLI (default for long flow / script generation), Skill (SOP). Mixing MCP and CLI in one project is a pitfall. | Section 02, Section 08 pitfall 1 |
| FR-02 | Install Skill via `playwright-cli install --skills`; `SKILL.md` carries YAML frontmatter (`name`, `description`) plus workflow SOP (open → snapshot → ref-based act → re-snapshot on change → screenshot → assert on text). | Section 03, Section 04 |
| FR-03 | Step 1 "需求 → 用例": a requirement-to-cases Skill expands a requirement document into test points, priority, operation steps, and expected results using a fixed template, not free-form. | Section 05 item 01 |
| FR-04 | Step 2 "用例 → 执行": real `playwright-cli` drives a local browser. Snapshot (accessibility YAML with refs) before acting; `click`/`fill` by latest ref; re-snapshot after navigation; key-step screenshots; disk-backed `.yml`/`.png` evidence. | Section 03, Section 05 item 02, Section 06 |
| FR-05 | Ref freshness invariant: navigation or partial refresh invalidates previous refs; stale-ref reuse must be rejected (Section 08 pitfall 2). | Section 08 pitfall 2, Section 11 |
| FR-06 | Step 3 "执行 → 报告": report records passed/failed counts, failed element, snapshot and screenshot paths; a bare "AI says passed" is not evidence. Human gate: captcha/SMS/QR login → human; no production or real accounts; human signs off on assertions + screenshots. | Section 05 item 03, Section 08 "四条别碰" |
| FR-07 | Step 4 "固化 → 回归": solidify walked steps into `tests/*.spec.ts` Playwright Test with semantic locators preferred; regression via `npx playwright test`, no model calls (0 Token). | Section 05 item 04, Section 06, Section 08 pitfall 4 |
| FR-08 | Login journey modeled on the article's example (login → Products visible, screenshot evidence, id-change recovery by fresh snapshot), implemented against a local synthetic fixture instead of `saucedemo.com`. | Section 06, Section 11 |
| FR-09 | Claim hygiene: "提效 80%" applies only to script generation (open page → first runnable script), is a course/promotional claim without third-party benchmark; local measurement must include rework and not generalize. | Section 07 |
| FR-10 | Deterministic gate, target probe, and regression compare follow the POC build contract; every documented config option is read and enforced. | `template/rebuild-from-scratch.md` (pack), Section 09 station 4 |

## Non-functional requirements and boundaries
- **Offline/local-only:** local synthetic app, installed Chromium, no cloud keys or model endpoints. No secrets, real PII, production URLs, or real credentials in code, fixtures, or evidence.
- **Determinism:** default gate is model-free; the AI Agent role is represented by a deterministic Skill-driven interpreter (no LLM in the default path).
- **CLI version truth:** CLI is 0.1.x and changes; command syntax must match installed `playwright-cli --help` (Section 08 "四条别碰"). CLI is not a test runner; regression belongs to Playwright Test.
- **Evidence retention:** small JSON/Markdown reports, YAML snapshots, and small PNG screenshots retained under `results/` / `evidence/`; large or generated outputs ignored.

## Interfaces, data, and side effects named by the source
- CLI commands: `open [url]`, `snapshot`, `fill <ref> <text>`, `click <ref>`, `screenshot`, `close` (installed 0.1.27 syntax; article's `text-content`, `wait-for`, `--headed` noted as version-dependent).
- Generated script path: `tests/*.spec.ts` using `@playwright/test`.
- Skill directory: `.claude/skills/playwright-cli/SKILL.md` (installed by CLI), plus project-local `skills/requirements-to-cases/SKILL.md`.
- Example fixture (illustrative only, **out of scope for live execution**): `saucedemo.com`, `standard_user`/`secret_sauce`, `#user-name`, `#password`, `#login-button`, `Products` text.

## Primary demo path
Local requirement fixture → requirement-to-cases Skill → CLI open local synthetic login page → snapshot → ref-based login → re-snapshot confirming `Products` → key-step screenshots → JSON + Markdown report with human sign-off → solidify `tests/login.spec.ts` → `npx playwright test` deterministic 0-Token regression → fault injection (stale ref / ID change) → regression compare detects failure → revert → compare clean.

## Acceptance criteria
- AC-01: Requirement-to-cases Skill produces stable test cases with ID, priority, steps, expected result, and `requirement_ids`.
- AC-02: Real `playwright-cli` opens the local app, snapshots, acts by latest refs, re-snapshots, screenshots, and closes; snapshots/screenshots exist on disk.
- AC-03: Stale-ref reuse and ref-after-navigation are rejected by the Skill runner with an explicit error; fresh snapshot recovers.
- AC-04: Human-gate cases (captcha/OTP/QR/production/real account, unsigned-off run) are refused with explicit human handoff; report never claims pass without assertion + screenshot.
- AC-05: Report contains passed/failed counts, per-step status, failed element/snapshot/screenshot paths, and sign-off status.
- AC-06: Solidified `tests/*.spec.ts` passes under `npx playwright test` without invoking any model or `playwright-cli`.
- AC-07: `npm test`, `node scripts/probe_target.mjs`, and `RESULTS_DIR=results/final bash scripts/run_evals.sh` exit `0`, gate ending exactly `== all demo gates passed ==`; `compare_runs.mjs` exits `1` on injected fault and `0` after revert.
- AC-08: Every documented config/env option is enforced and covered by supported/rejected tests.

## Explicit out-of-scope items
- Live `saucedemo.com` or any external site / real account / captcha-solving / OTP interception (Section 08 prohibition).
- Playwright MCP server integration (documented as alternative only; no MCP tools installed in the default path).
- Live LLM / AI coding agent execution and Promptfoo evaluation; no model-based calibration, no token/cost accounting.
- Level B evidence dashboard, Allure report, walkthrough video/GIF, live model layer (not selected in evidence scope).
- Third-party benchmark of the "80%" claim (Section 07 states none exists).

## Assumptions and inferred decisions (`INFERRED`)
- **INFERRED-1 (stack):** Node.js 24 + ESM `.mjs` orchestration + `@playwright/test@1.66.1` TypeScript specs + `node:test` offline tests. Rationale: matches the article's Node/Playwright/Test surface, zero extra runtime, starter Python gate replaced by documented stack equivalent.
- **INFERRED-2 (local fixture app):** a local static login→Products app served by Node `http` on a dedicated port, storing synthetic credentials in `data/fixtures.json`, plus a captcha/OTP guard page for refusal scenarios. Rationale: offline policy and Section 08 "四条别碰".
- **INFERRED-3 (AI role):** deterministic Skill interpreter plays the Agent role in the default gate; no model call. Rationale: deterministic offline gate contract; real AI agent execution marked NOT VERIFIED.
- **INFERRED-4 (evidence scope):** Level A gate-only as default, extended with real `playwright-cli` + `npx playwright test` execution because browser execution is the core target behaviour, not an added dashboard/Allure/video layer.
- **INFERRED-5 (human gate):** `HUMAN_SIGNOFF=approved` env flag records reviewer approval after assertion+screenshot checks; `pending` blocks the final report.

## Conflicts, gaps, and blocking questions
- **Version gap (non-blocking):** article lists `text-content`, `wait-for`, `open --headed`; installed `playwright-cli@0.1.27` uses `eval`, `find`, `snapshot`, `fill <ref> <text>`, no `--headed` in `open --help`. Resolved by following installed `--help` (Section 08 explicitly requires this).
- **No blocking ambiguity:** scope, stack, local data rules, and acceptance criteria are resolvable from the specification + offline policy. No question asked; decisions recorded above.
