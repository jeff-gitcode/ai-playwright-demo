# Runtime Probe — Observed Phase 1 Results (2026-12-30)

All results below were observed in this environment; nothing is extrapolated.

## Toolchain
| Check | Command | Observed result |
|---|---|---|
| Node | `node --version` | `v24.11.1` |
| npm | `npm --version` | `11.6.2` |
| Playwright CLI | `playwright-cli --version` | `0.1.27` |
| Playwright Test | `npm install --no-audit --no-fund --save-dev @playwright/test@1.66.1` | `added 3 packages in 2s` |
| CLI global version | `npx playwright --version` | `Version 1.66.1` |
| Chromium | `ls C:/Users/jeffl/AppData/Local/ms-playwright` | `chromium-1155` .. `chromium-1260`, `chromium_headless_shell-*` present |
| ffmpeg | `ffmpeg -version` | `command not found` (video layer not applicable) |
| Pack skills install | `playwright-cli install --skills` | `✅ Workspace initialized`, `✅ Skill installed to .claude\skills\playwright-cli`, `✅ Found chrome, will use it as the default browser` |

## Real CLI behavior probe
Probe fixture: local loopback `http://127.0.0.1:4199/` with `<input id="user-name"/>`, `<input id="password"/>`, `<button id="login-button">Login</button>`; throwaway files under `D:/dev/temp/cli-probe`.

| Command | Observed output |
|---|---|
| `playwright-cli -s=probe1 open http://127.0.0.1:4199/` | `### Browser probe1 opened`, `### Snapshot r1 - [Snapshot](.playwright-cli\page-...yml)` (auto YAML snapshot path) |
| `playwright-cli -s=probe1 snapshot --filename=snap.md` | `### Snapshot r1 - [Snapshot](./snap.md)` (probe output path); content is Markdown accessibility tree with `[ref=eN]` |
| `playwright-cli -s=probe2 snapshot --filename=snap2.yml` | Content is YAML-like accessibility tree with `[ref=eN]`: `- textbox [ref=e2]`, `- button "Go" [ref=e3]` |
| `playwright-cli -s=probe1 screenshot --filename=shot.png` | `### Result - [Screenshot of viewport](./shot.png)` (probe output path); PNG created |
| `playwright-cli -s=probe1 close` | `Browser 'probe1' closed` |

## Version-specific findings (recorded deviations from article)
- Installed `playwright-cli@0.1.27` supports `open [url]` (with `--headed`), `snapshot --filename=<path>`, `fill <ref> <text>`, `click <ref>`, `screenshot --filename=<path>`, `close`, `eval`, `find`, `requests`, `tracing-start/stop`.
- Article's `text-content <ref>` and `wait-for <selector>` are not commands in this CLI version; use `eval`/`snapshot` and Playwright Test assertions instead (`playwright-cli --help` is authoritative per Section 08).
- Auto snapshots default to `.playwright-cli/page-<timestamp>.yml`; explicit `snapshot --filename=<path>.yml` writes the same accessibility YAML tree to the requested path.
- `playwright-cli install --skills` installs `.claude/skills/playwright-cli/SKILL.md` + 10 reference docs; no MCP JSON config is needed.

## Limits / NOT VERIFIED
- Playwright MCP server integration: NOT VERIFIED (not installed; documented alternative only).
- Headed GUI window display: NOT VERIFIED (headless CLI used for deterministic probes; `--headed` available per `--help`).
- Hosted CI runner execution: NOT VERIFIED.
