---
name: requirements-to-cases
description: Convert a structured local requirement document into deterministic UI test cases (id, priority, steps, expected_result, requirement_ids) using a fixed template; refuse captcha, production, or real-account cases.
---

# Requirements → Test Cases (Step 1 Skill)

Per the linked specification Section 05 item 01, expand requirements into cases using this fixed template; do not free-form invent acceptance criteria.

## Input contract
- `data/requirement.json`: `{ id, title, test_points: [{ id, priority, name, steps, expected_result }] }`
- `data/fixtures.json`: synthetic credentials, products, rejected accounts/hosts, human gate path.

## Output contract (`data/cases.json`)
Each case contains:
- `id`: `TC-<nn>` stable sequential ID
- `title`: from `test_points[].name`
- `priority`: `P0` or `P1` (reject other values)
- `steps`: array of concrete actions
- `expected_result`: observable page outcome
- `requirement_ids`: `[requirement.id, test_point.id]`
- `metadata`: `{ layer: "end-to-end", guard: false }`

## Hard rules
1. Emit one `TC-*` per `test_point`, preserving order and IDs.
2. Add guard cases for the specification's "四条别碰" (captcha/OTP/QR, production hosts, real accounts) with `guard: true` and expected result `REFUSED_HUMAN_HANDOFF` / `REFUSED_POLICY`.
3. Never embed secrets, real PII, production URLs as targets, or credentials beyond the synthetic fixtures.
4. Deterministic: identical inputs produce byte-identical `data/cases.json`.
