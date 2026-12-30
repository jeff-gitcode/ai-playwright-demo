#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

RESULTS_DIR="${RESULTS_DIR:-results/final}"
export RESULTS_DIR
export DEMO_MODE=deterministic
export EXECUTION_PATH=cli
export HUMAN_SIGNOFF=approved
export DEMO_FAULT=none
mkdir -p "$RESULTS_DIR"

echo "== offline tests =="
npm test | tee "$RESULTS_DIR/offline-tests.log"
PASS_COUNT="$(grep -E '(^#|ℹ) pass [0-9]+' "$RESULTS_DIR/offline-tests.log" | tail -1 | awk '{print $NF}' || true)"
FAIL_COUNT="$(grep -E '(^#|ℹ) fail [0-9]+' "$RESULTS_DIR/offline-tests.log" | tail -1 | awk '{print $NF}' || true)"
printf '{"passed":%s,"failed":%s}\n' "${PASS_COUNT:-0}" "${FAIL_COUNT:-0}" > "$RESULTS_DIR/offline-tests.json"

echo "== target probe =="
node scripts/probe_target.mjs

echo "== deterministic scenario suite =="
node scripts/run_suite.mjs --export "$RESULTS_DIR/run_export.json"

echo "== 0-Token solidified regression =="
npx playwright test

echo "== all demo gates passed =="
