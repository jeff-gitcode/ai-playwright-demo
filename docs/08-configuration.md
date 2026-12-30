# 08 — Configuration

Every option is read in `src/config.mjs:30` and enforced; see full table in `docs/build-contract.md`.

| Option | Default | Notes |
|---|---|---|
| `TARGET_URL` | `http://127.0.0.1:<TARGET_PORT>/login` | http loopback only |
| `TARGET_PORT` | `4173` | 1–65535 |
| `EXECUTION_PATH` | `cli` | `mcp` fails closed on execution |
| `RESULTS_DIR` | `results` | relative path |
| `HUMAN_SIGNOFF` | `pending` | `approved` required for PASS |
| `DEMO_FAULT` | `none` | `stale_ref`, `id_change`, `missing_screenshot`, `human_gate_bypass` |
| `CLI_BIN` | `playwright-cli` | resolved to Node JS entry on Windows |

Supported and rejected modes are covered by `tests/config.test.mjs`.
