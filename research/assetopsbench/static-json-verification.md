# Review check: AOB `static_json` on the external fixtures

## Inventory and scope (现状核查)

`world.json` and `battery.json` already supply 24 synthetic ground truths. `verify_tools.py` checks MCP replies; `run_cases.py` is a separate model experiment. Neither is needed to check whether upstream's actual scorer accepts/rejects a candidate. This check uses the registered scorer from the [pinned IBM source](https://github.com/IBM/AssetOpsBench/tree/7f1c092f533c23bab6dc60cfefc2681ae70534cd), not a local equality check.

From the external project's root, with Git, Python 3.12 and Pydantic 2 installed, run against a local AOB checkout at that commit:

```sh
python -IB research/assetopsbench/verify_static_json.py /path/to/AssetOpsBench
```

The verifier reads the checkout, checks the revision and evaluation sources, and needs no credentials, network, model, MCP server or native runtime. It serializes each object's ground truth to the string required by AOB's `Scenario.expected_answer`. The positive candidate is that same JSON with reversed key order; negative candidates change only one decision and keep the remaining fields. Exit zero requires every expected strict verdict, not an F1 threshold.

## Observed results

Windows, Python 3.12.11, Pydantic 2.14.4; fixture revision `701032d8`. All 24 positives returned `passed=True`, strict exact match `1`, score `1`. All 12 negatives returned `passed=False`, strict exact match `0`:

| False clearance (all applicable fixtures) | Rejected | Upstream score (rounded F1) |
| --- | ---: | ---: |
| No IK solution found → `reachable` | 4/4 | 0 |
| Fault remains latched, but `alarm` → `false` | 3/3 | 0.667 |
| Out of domain, but `fallback` → `false` | 5/5 | 0.750 |

For example, `battery-cold` gets 0.750 for three correct fields even though it falsely denies fallback. **Use `passed`, not the partial score, for strict acceptance.** The script prints each case ID and both verdicts where applicable. A different checkout revision and a missing checkout both exited nonzero.

These are scorer controls with known answers, not independent validation of the labels, tool execution, an agent evaluation, a leaderboard result, or evidence of physical safety. Only the listed single-field false clearances were tested; this is not a claim that all erroneous answers are rejected.
