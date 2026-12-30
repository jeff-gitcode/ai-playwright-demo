# 06 — How It Works

1. **Step 1:** `src/requirements-to-cases.mjs` expands `data/requirement.json` into deterministic `TC-*` cases plus 3 guard cases (`四条别碰`).
2. **Step 2:** `src/cli-runner.mjs` spawns real `playwright-cli` asynchronously so the loopback app in the same process can serve requests. It parses `[ref=...]` from YAML snapshots, validates fresh refs before every action, and re-snapshots after navigation to confirm old refs are invalidated.
3. **Step 3:** `src/report.mjs` requires assertion + snapshot + screenshot for browser scenarios and `HUMAN_SIGNOFF=approved` for PASS; captcha/OTP/production/real-account inputs are refused.
4. **Step 4:** `src/solidify.mjs` emits `tests/login.spec.ts` with semantic `getByRole` locators; `npx playwright test` runs regression with no CLI or model calls.
