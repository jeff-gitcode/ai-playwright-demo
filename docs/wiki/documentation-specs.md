# Documentation & Specs

# Documentation & Specs

The **Documentation & Specs** group is the project's contract-and-evidence layer. Its four sub-modules contain **no runtime code**, are not imported by any other module, and have an empty call graph by design. Instead they state what the four-step workflow must do, define what "done" means, record what was actually observed on this machine and in hosted CI, and track the distance between the two.

Every gated claim in the evidence files corresponds to a command a contributor can re-run locally. Every `NOT VERIFIED` label marks something deliberately not executed (missing cloud keys, policy-forbidden targets, or unavailable tooling).

## Sub-modules

| Sub-module | What it holds | Question it answers |
|---|---|---|
| [`docs/`](documentation-specs-docs.md) — Intake & Contracts | Requirements intake (`FR-01`..`FR-10`, `INFERRED-1`..`INFERRED-5`, recorded conflicts), the build contract and command manifest, scope plan, baseline and target-state specs, the reusable implementation prompt, and historical framework notes (`SC-01`..`SC-09`). Also hosts the evidence records `gate-report.md` and `verification.md`. | *What is being built, why, and what was actually observed?* |
| [Acceptance Criteria](documentation-specs-acceptance-criteria.md) | One Markdown file per user journey (`UJ-01`..`UJ-07`) enumerating checkable criteria, the automated verification proving each, and current status. | *What does "done" mean for this journey, and which test proves it?* |
| [User Journeys](documentation-specs-user-journeys.md) | Reproducible verification records for `UJ-01.md` .. `UJ-07.md` — actor, exact command, observed evidence, recovery path. | *Can I re-run this workflow and confirm the same result?* |
| [Test Matrix](documentation-specs-test-matrix.md) | `docs/test-matrix/traceability.md`, the requirement-to-evidence ledger with scenario, offline test, and gate/probe evidence columns. | *Which scenario demonstrates this requirement, which test locks it down, and what artifact proves it ran?* |

## How they fit together

The sub-modules form a layered chain: contracts declare obligations, acceptance criteria define completion, user journeys record observed behaviour, and the traceability matrix binds all three to concrete tests and artifacts.

```mermaid
flowchart TD
    IR["docs/input-requirements.md<br/>FR-01..FR-10, INFERRED-1..5"] --> BC["docs/build-contract.md<br/>command & config manifests"]
    BC --> AC["acceptance-criteria/<br/>UJ-01..UJ-07 criteria"]
    IR --> AC
    AC --> UJ["user-journeys/<br/>UJ-01..UJ-07 run records"]
    UJ --> TM["test-matrix/traceability.md<br/>requirement-to-evidence ledger"]
    AC --> TM
    TM --> EV["gate-report.md / verification.md<br/>executed artifacts + NOT VERIFIED"]
    UJ --> EV
```

- **`docs/` is upstream of everything else.** The `FR-*` and `INFERRED-*` items in `input-requirements.md`, together with the authoritative tables in `build-contract.md`, are the obligations that acceptance criteria and traceability entries reference. `target-state-spec.md` supplies the six numbered definition-of-done statements those criteria ultimately serve.
- **Acceptance criteria and user journeys are paired per journey.** `UJ-01`..`UJ-07` appear in both sub-modules: the criteria file states the checkable conditions, while the journey record shows one reproducible command-to-evidence run satisfying them.
- **The test matrix is the join point.** It links each requirement and criterion to a scenario (including the `SC-01`..`SC-09` drafts described in `framework-notes.md`), an offline test, and the gate/probe evidence artifact — typically a row referencing `gate-report.md` or `verification.md`.
- **Evidence files are the terminal layer.** Both the ledger and the journey records point at `docs/gate-report.md` and `docs/verification.md`, which are the only places that record what was actually executed versus labelled `NOT VERIFIED`.

## Workflows that span the group

**Adding or changing behaviour.** Because behaviour in `src/`, `evals/`, or `scripts/` is pinned by contract tables rather than generated, a change usually requires a coordinated update: revise the relevant `FR-*`/contract entry in [`docs/`](documentation-specs-docs.md), adjust the affected criterion in [`acceptance-criteria`](documentation-specs-acceptance-criteria.md), re-run and update the matching [`user-journeys`](documentation-specs-user-journeys.md) record, and refresh the corresponding row in the [`test-matrix`](documentation-specs-test-matrix.md) ledger.

**Auditing a claim.** Start at the requirement in `input-requirements.md` or the criterion in `acceptance-criteria/`, follow the ledger row to its named offline test, then follow the evidence column to the artifact in `gate-report.md` or `verification.md`. If the row is marked `NOT VERIFIED`, the reason is recorded there rather than silently omitted.

**Documentation validation.** The group is itself validated: `node scripts/check_markdown.mjs` checks links, tables, fences, and placeholders across `docs/`, `README.md`, `prompts/`, and `template/poc-build-prompt.md`. The final observed run reported 63 files, 0 errors, exit `0`. Run it after any edit in this group.

## Boundaries

- No sub-module here exposes a runtime surface; cross-module calls and shared execution flows are both empty. References inside these files are prose-level pointers to real surfaces, artifact paths, and commands implemented in `src/`, `scripts/`, and `skills/`.
- `framework-notes.md` is historical: it predates the G-8 layers and its scenario drafts should be read as background, not as the current contract.