# Promptfoo Live Role Evaluation

- **Config:** `evals/promptfoo/promptfooconfig.yaml` (`$schema` header), `evals/promptfoo/tests.yaml`, local provider `evals/promptfoo/provider.mjs` wrapping `src/live-agent.mjs::roleReport` through Ollama `qwen3-coder:latest`.
- **What it evaluates:** 5 role reports (requirement analyst, test designer, CLI operator, report reviewer, captcha guard) using deterministic assertions (`is-json`, `javascript` on parsed schema/decision fields, `not-contains` refusal hygiene). No model-graded rubric or cloud provider.
- **Calibration:** `tests/live.test.mjs` verifies valid schema passes and incomplete/wrong-role JSON is rejected; `npm run probe:live` includes a deliberate wrong-output negative control.
- **Run:** `npm run promptfoo` → `promptfoo eval -c evals/promptfoo/promptfooconfig.yaml -o results/promptfoo/eval.json --no-cache --no-share`.
- **Observed:** `✓ 5 passed (100%)`, `0 failed`, `0 errors`, `Duration: 38s (concurrency: 4)`, exit `0`; output `results/promptfoo/eval.json` (gitignored).
- **Required env:** none by default; optional `OLLAMA_URL` (http loopback), `OLLAMA_MODEL`. Promptfoo CLI `0.126.0` observed on PATH.
