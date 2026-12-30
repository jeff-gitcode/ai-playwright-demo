# 11 — Quality Checklist

- [x] No sample-domain strings or starter fixtures remain; synthetic data only.
- [x] Adapter (`evals/adapter.mjs`) calls real `playwright-cli` and local target, no hardcoded outputs.
- [x] Every in-scope `FR-*` maps to scenarios, tests, and evidence (`docs/test-matrix/traceability.md`).
- [x] Every documented config option is read/enforced and has supported/rejected tests.
- [x] Each gated check has negative controls (`tests/faults.test.mjs`, `SC-05`, `SC-09`).
- [x] Gate exits `0` with exact marker `== all demo gates passed ==`.
- [x] Regression compare exits `1` faulted, `0` reverted.
- [x] Markdown links, tables, fences, and placeholders validated (`scripts/check_markdown.mjs`).
- [x] Unexecuted/hosted/live items labelled **NOT VERIFIED**.
