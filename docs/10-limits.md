# 10 — Limits and Risks

- Article's "提效 80%" is a course/promotional claim for the script-generation stage only; no third-party benchmark — **NOT VERIFIED**.
- Opt-in local Ollama agent loop and local Playwright MCP integration are **VERIFIED** (`docs/local-agent-and-mcp.md`); cloud-model agent/calibration and CodeGraph MCP / GitNexus remain **NOT VERIFIED**.
- CLI 0.1.x command syntax can drift; installed version `0.1.27` pinned and `--help` authoritative.
- Hosted CI gate **VERIFIED** (`52718114072` on `2bd77fd`; historical Round 4 `52665410161`, 1m31s); GitHub Actions emits a Node 20 deprecation annotation for `actions/checkout@v4` / `actions/setup-node@v4` forced onto Node 24 (non-blocking).
- G-8 layers VERIFIED locally (Level B dashboard + Allure, 330.21s video + GIF, opt-in Ollama + Promptfoo); hosted live-model/media execution is local-only by design.
