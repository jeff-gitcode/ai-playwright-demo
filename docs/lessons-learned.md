# Lessons Learned

- **Async CLI subprocess is mandatory when the target app shares the Node process:** `spawnSync` blocked the event loop and Chromium's request to `/login` timed out at 60s; switching `src/cli-runner.mjs::cliCommand` to async `spawn` fixed it (probe then passed 6/6).
- **Windows global CLI shims:** Node cannot spawn `playwright-cli` directly (`.cmd` shim → `ENOENT`); resolving the global `@playwright/cli/playwright-cli.js` entry and running it with `process.execPath` avoids shell-quoting issues.
- **CLI 0.1.27 snapshot format:** `snapshot --filename=<path>.yml` writes accessibility YAML with `[ref=eN]` (and `[ref=f1eN]` after navigation), not the article's older command set; `--help` is authoritative.
- **Evidence enforcement scope:** requiring screenshots/snapshots on every scenario wrongly failed config/skill checks; evidence enforcement now applies to browser scenarios with `evidence_required=true`.
