# Deep Monkey Studio simulation tools for AssetOpsBench

This independent extension supplies 24 public, synthetic maintenance questions, expected JSON answers and three tools served over local stdio MCP. It neither ships with IBM AssetOpsBench nor controls physical equipment.

| Domain | Decision under test | Fixtures |
| --- | --- | --- |
| Robot reach | Check limited joints and the forward-kinematics residual, not just radial distance. Solver failure is not a proof of impossibility. | [8 robot cases](world.json) |
| Virtual commissioning | Decide whether the simulated motor is actually running after a fault, a restart attempt or a reset. | [8 interlock cases](world.json) |
| Battery digital twin | Distinguish supported predictions from out-of-domain fallback when reporting a simulated battery outcome. | [8 battery cases](battery.json) |

## Reproduce and interpret the checks

See the [setup and local replay instructions](README.md). `verify_tools.py` starts `server.py` as a real stdio server, discovers the tools and exercises the fixture corpus. Local checks on Windows: **24/24** expected tool outputs and **32/32** Node tests. The replay supplies the correct tool arguments; it does **not** measure an agent's ability to choose them. These synthetic inputs and simulation results do not establish hardware safety or field reliability.

## Optional paired model experiment

Use a Python 3.12 environment containing the [pinned AssetOpsBench source](https://github.com/IBM/AssetOpsBench/tree/7f1c092f533c23bab6dc60cfefc2681ae70534cd) as an installed package, the Anthropic Python SDK and its CLI runner prerequisites. Activate the environment so the runner's child `python` uses the same MCP dependencies. Supply `DEEPSEEK_API_KEY` using your local secret manager; never include it in a scenario, trace or commit. The optional runner sends **public fixture prompts and tool results** to the configured DeepSeek endpoint and incurs API charges.

```sh
python research/assetopsbench/run_cases.py --case world-reach-01 --out runs/smoke
python research/assetopsbench/run_cases.py --out runs/paired
```

Both arms request `deepseek-flash`; the baseline receives no tools, and the tool-assisted arm uses AOB's `PlanExecuteRunner`. Results are saved per case and arm, including returned model IDs and tool steps where applicable. Use a fresh output directory each time. The local answer comparison is not an IBM leaderboard score. No live model scores are claimed here.
