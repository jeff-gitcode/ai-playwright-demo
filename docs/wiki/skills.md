# Skills

# Skills Module

## Purpose

The `skills/` directory contains two agent skill definitions that encode the project's Standard Operating Procedure (SOP) for UI test generation and execution. Each skill is a single `SKILL.md` file: YAML frontmatter (`name`, `description`) followed by an instruction body written for an LLM-driven agent executing the workflow.

Together the two skills cover the full pipeline from structured requirements to a zero-token Playwright regression suite:

| Skill | `name` | Role | Pipeline stage |
|---|---|---|---|
| `skills/requirements-to-cases/SKILL.md` | `requirements-to-cases` | Expands `data/requirement.json` into deterministic test cases in `data/cases.json` | Step 1 |
| `skills/cli-execution-sop/SKILL.md` | `cli-execution-sop` | Governs browser exploration, reporting, human gate, and test solidification | Steps 2–4 |

`cli-execution-sop` is explicitly described as a **companion** to the installed official skill at `.claude/skills/playwright-cli/SKILL.md`, which is installed via `playwright-cli install --skills`. The SOP does not replace that skill; it constrains how it is used in this project.

---

## Pipeline Position

```mermaid
flowchart LR
    REQ["data/requirement.json"] --> R2C["requirements-to-cases<br/>(Step 1)"]
    FIX["data/fixtures.json"] --> R2C
    R2C --> CASES["data/cases.json"]
    CASES --> SOP["cli-execution-sop<br/>(Steps 2-4)"]
    SOP --> CLI["playwright-cli session"]
    CLI --> EVD["evidence/<br/>snapshots + screenshots"]
    SOP --> SPEC["tests/login.spec.ts"]
    SPEC --> REG["npx playwright test<br/>(0-token regression)"]
```

The skills have no programmatic calls into or out of them (the call graph is empty) — they are declarative, prompt-level contracts. Integration happens entirely through the file paths and CLI commands they reference.

---

## Skill: `requirements-to-cases` (Step 1)

### Purpose

Converts a structured local requirement document into deterministic UI test cases using a **fixed template**. The skill explicitly forbids free-form invention of acceptance criteria: cases must be traceable to `test_points[]` in the input.

### Input Contract

| File | Shape |
|---|---|
| `data/requirement.json` | `{ id, title, test_points: [{ id, priority, name, steps, expected_result }] }` |
| `data/fixtures.json` | Synthetic credentials, products, rejected accounts/hosts, human-gate path |

### Output Contract (`data/cases.json`)

Each emitted case object carries:

- `id` — `TC-<nn>` stable sequential identifier
- `title` — taken from `test_points[].name`
- `priority` — `P0` or `P1` only; any other value must be rejected
- `steps` — array of concrete actions
- `expected_result` — an observable page outcome
- `requirement_ids` — `[requirement.id, test_point.id]` for traceability
- `metadata` — `{ layer: "end-to-end", guard: false }`

### Hard Rules

1. Emit exactly one `TC-*` per `test_point`, **preserving order and IDs** from the input.
2. Guard cases are added for the specification's "四条别碰" (captcha/OTP/QR, production hosts, real accounts). These use `metadata.guard: true` and expected result `REFUSED_HUMAN_HANDOFF` or `REFUSED_POLICY`.
3. Never embed secrets, real PII, production URLs as targets, or credentials beyond the synthetic fixtures in `data/fixtures.json`.
4. Determinism: identical inputs must produce a **byte-identical** `data/cases.json`.

The guard-case convention is the mechanism that connects case generation to the refusal policy enforced downstream in `cli-execution-sop`.

---

## Skill: `cli-execution-sop` (Steps 2–4)

### Single Default Path

`playwright-cli` (`EXECUTION_PATH=cli`) is the only executable path in this proof of concept. Playwright MCP is acknowledged as a valid alternative for short ad-hoc exploration but must **never** be mixed with CLI state or evidence. This is the project's primary defense against divergent browser state.

### Step 2 — Explore and Execute

The SOP prescribes a strict command sequence against a named session (`-s=<session>`):

1. `playwright-cli -s=<session> open <local-target-url>`
2. `playwright-cli -s=<session> snapshot --filename=<evidence>/01-login.yml`
3. Parse `[ref=eN]` elements from the snapshot and act **only** on refs present in the latest snapshot (`fill <ref> <text>`, `click <ref>`)
4. After any navigation or refresh, discard all previous refs and re-snapshot before the next action
5. Assert against visible page text from the fresh snapshot (e.g. `Products`)
6. `playwright-cli -s=<session> screenshot --filename=<evidence>/<step>.png` at key steps
7. `playwright-cli -s=<session> close` inside a `finally` block

**Ref lifecycle rule:** reusing a ref from a stale snapshot raises `STALE_REF`. The invariant is *snapshot before action, latest ref only, re-snapshot on navigation*.

### Step 3 — Report and Human Gate

A report must include passed/failed counts, per-step status, the failed element (if any), and the paths of snapshots and screenshots produced. Three categories are refused outright and handed off to a human:

- Captcha / OTP / QR challenges
- Production hosts
- Real accounts

`PASS` status requires **both** `HUMAN_SIGNOFF=approved` and assertion + screenshot evidence. A prose claim of success from an agent is explicitly never sufficient, regardless of narrative confidence.

### Step 4 — Solidify and Regress

The walked steps are converted into `tests/login.spec.ts`, preferring semantic locators (`getByRole`) over IDs. Regression then runs via `npx playwright test`, with the guarantees that **no `playwright-cli` invocation and no model calls** occur — a 0-Token test run suitable for CI.

---

## Cross-Skill Invariants

Three properties are shared across both skills and should be preserved by any change:

- **Refusal over automation.** Captcha/OTP/QR, production hosts, and real accounts are represented as `guard: true` cases at Step 1 and enforced as hard refusals at Step 3. The two representations (test case + runtime policy) must stay in sync.
- **Determinism.** Case generation is byte-identical for identical inputs, and the regression suite runs without model calls. Both make the pipeline auditable and reproducible.
- **Evidence, not assertion.** The Step 3 gate requires recorded artifacts (snapshots, screenshots) plus explicit human sign-off; the loader never trusts a status string alone.

---

## Specification References

The SOP bodies cite an external specification by section number — **Section 02, Section 05 (items 01, 03, 04), and Section 08 (pitfalls 1, 2, 4)**. These citations tie specific rules to their source:

- Section 02 — single execution path / MCP mixing prohibition
- Section 05 item 01 — requirements → cases expansion
- Section 05 item 03 — report contents
- Section 05 item 04 — 0-Token regression
- Section 08 pitfalls 1, 2, 4 — MCP/CLI mixing, `STALE_REF`, model calls in regression

When editing either `SKILL.md`, keep these section references intact or update the linked specification alongside them; the skill files are the operational enforcement of those clauses.

---

## Contributing

- Skill bodies are operational instructions, not prose documentation — keep rules imperative and unambiguous.
- Any new refusal category must be added in **both** places: guard-case emission in `requirements-to-cases` and the hand-off rule in `cli-execution-sop`.
- Do not introduce a second browser automation path alongside `playwright-cli`; mixing execution paths is explicitly called out as pitfall 1.
- The frontmatter `name` must match the directory name, and `description` should stay a single-line summary of the skill's scope and constraints.