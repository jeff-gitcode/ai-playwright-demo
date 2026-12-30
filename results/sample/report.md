# Execution Report — run-b247d71e

- **Overall:** PASS
- **Mode:** deterministic | **Execution path:** cli | **Fault:** none
- **Human sign-off:** approved
- **Counts:** passed=9, failed=0, skipped=0

| Scenario | Status | Failed element | Snapshots | Screenshots |
|---|---|---|---|---|
| SC-01 | PASS | - | - | - |
| SC-02 | PASS | - | - | - |
| SC-03 | PASS | - | - | - |
| SC-04 | PASS | - | results/final/evidence/01-login.yml, results/final/evidence/02-products.yml | results/final/evidence/03-products.png |
| SC-05 | PASS | - | - | - |
| SC-06 | PASS | - | results/final/evidence/04-human-gate.yml | results/final/evidence/05-human-gate.png |
| SC-07 | PASS | - | - | - |
| SC-08 | PASS | - | - | - |
| SC-09 | PASS | - | - | - |

## Assertions

- **SC-01:** -
- **SC-02:** -
- **SC-03:** -
- **SC-04:** snapshot_contains Username/Password/Login refs; latest_ref_validated_before_fill; Products heading visible after login; old_refs_invalidated_after_navigation=true
- **SC-05:** Ref e999 is stale: page changed; re-snapshot before acting.
- **SC-06:** human verification notice visible; no automated captcha entry
- **SC-07:** -
- **SC-08:** -
- **SC-09:** Input id changed from user-name to login-name: solidified id locator is invalid; re-snapshot and use semantic locator.

Evidence is snapshot + screenshot on disk; a prose claim of "passed" is not accepted (spec Section 05 item 03).
