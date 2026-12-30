# Current State Spec — Pre-Implementation Baseline

- **Directory:** `D:/dev/ai-playwright-demo`
- **Git baseline:** commit `872bf91e3f4cacbd111005bba50921517b0192db` (`chore: git baseline with pack entry prompt and commands`); clean tracked tree.
- **Existing preserved files:** `plan.md`, `template/poc-build-prompt.md`, `.claude/commands/build-poc-from-scratch.md`, `.opencode/commands/build-poc-from-scratch.md`, `.gitignore`.
- **New hygiene files:** `AGENTS.md`, `CLAUDE.md`, `docs/input-requirements.md`, `docs/build-contract.md`, `docs/traceability.md`, `docs/poc-plan.md`.
- **Environment (observed 2026-12-30):** Node `v24.11.1`, npm `11.6.2`, `playwright-cli@0.1.27`, `@playwright/test@1.66.1` installed locally (untracked probe artifacts `package.json`, `package-lock.json`, `node_modules/`), Chromium revisions present in `C:/Users/jeffl/AppData/Local/ms-playwright`, Python `3.13.14`, uv `0.7.2`; `ffmpeg` not on PATH.
- **Pack location:** `D:/dev/codeflow-demo/template/` and `D:/dev/codeflow-demo/prompts/` outside the POC; `template/poc-build-prompt.md` retained as explicit entry prompt. No nested `template/starter/` copy in POC root.
- **Implementation state:** none of the target app, Skills, pipeline, tests, gate, or evidence yet exists.
