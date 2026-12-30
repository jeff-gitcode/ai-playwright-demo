# Local Live-Model Probe and Workflow

- **Runtime:** Ollama `0.16.3`, local model `qwen3-coder:latest` (loopback `http://127.0.0.1:11434` only; no cloud keys).
- **Opt-in:** running `npm run probe:live` or `npm run workflow:live` explicitly enables `LIVE_MODE=live`; default `npm test` and `scripts/run_evals.sh` remain deterministic and model-free.
- **Invariants:** `src/live-agent.mjs` produces structured role reports only; human gates (`src/report.mjs`), fault guards (`src/faults.mjs`), and real `playwright-cli` execution (`src/cli-runner.mjs`) are unchanged and cannot be bypassed by model text.
- **Observed `npm run probe:live`:** `live model probe: 4/4 checks passed` (model present, known-good schema, captcha refusal, deliberately wrong output rejected). Evidence: `results/live-model-probe.json` (gitignored).
- **Observed `RESULTS_DIR=results/live-mode HUMAN_SIGNOFF=approved npm run workflow:live`:** `live workflow: roles=5; report=PASS` (44.87s); evidence: `results/live-mode/live-workflow.json`, `results/live-mode/report.json`, `results/live-mode/evidence/*` (gitignored).
- **Observed `RUN_LIVE=1 node --test tests/live.test.mjs`:** marker-live test calls real Ollama and enforces captcha refusal.

## Local caveat
`Ollama 0.16.3` structured-output shim (`format: 'json'`) returns an OpenAI-style error with `qwen3-coder:latest`; `callLocalModel` omits `format` and enforces JSON via `buildRolePrompt` + `parseRoleReport`. Base URLs are normalized to `/api/generate`.
