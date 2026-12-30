---
name: cli-execution-sop
description: Project SOP for playwright-cli exploration and solidification: single default path, snapshot before action, latest ref only, re-snapshot on navigation, screenshot key steps, human gate, and 0-Token Playwright Test regression.
---

# CLI Execution SOP (Steps 2-4)

Companion to the installed official `.claude/skills/playwright-cli/SKILL.md` (`playwright-cli install --skills`).

## Single default path
- Default and only executable path in this POC is `playwright-cli` (`EXECUTION_PATH=cli`).
- Playwright MCP is documented as an alternative for short ad-hoc exploration but is never mixed with CLI state or evidence here (Section 02, Section 08 pitfall 1).

## Step 2 — Explore and execute
1. `playwright-cli -s=<session> open <local-target-url>`
2. `playwright-cli -s=<session> snapshot --filename=<evidence>/01-login.yml`
3. Parse `[ref=eN]` from the snapshot; act ONLY on refs present in the latest snapshot (`fill <ref> <text>`, `click <ref>`).
4. After any navigation or refresh, discard all previous refs and take a new snapshot before the next action. Reusing an old ref raises `STALE_REF` (Section 08 pitfall 2).
5. Assert on visible page text from the fresh snapshot (`Products`).
6. `playwright-cli -s=<session> screenshot --filename=<evidence>/<step>.png` at key steps.
7. `playwright-cli -s=<session> close` in a `finally` block.

## Step 3 — Report and human gate
- Report passed/failed counts, per-step status, failed element, snapshot paths, and screenshot paths (Section 05 item 03).
- Refuse captcha/OTP/QR automation, production hosts, and real accounts; hand off to a human (Section 08).
- `PASS` requires `HUMAN_SIGNOFF=approved` plus assertion + screenshot evidence; a prose "AI says passed" is never sufficient.

## Step 4 — Solidify and regress
- Solidify walked steps into `tests/login.spec.ts` using semantic locators (`getByRole`) preferred over IDs.
- Run `npx playwright test` for regression: no `playwright-cli`, no model calls, 0 Token (Section 05 item 04, Section 08 pitfall 4).
