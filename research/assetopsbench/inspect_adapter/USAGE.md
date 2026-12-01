# Inspect AI task: synthetic AssetOpsBench extension

## 现状核查 / Scope

The adjacent `world.json` and `battery.json` are the source of the 24 public samples; `server.py` already exposes all three simulation tools. Neither is copied. This adapter adds Inspect task discovery, identical prompts across two arms, a deterministic local scorer and a scripted offline regression. It is not an IBM leaderboard submission, and the scorer is not IBM's tolerant `static_json` implementation.

## Reproduce

Use Python 3.12 in a disposable environment. Install `requirements.txt` during setup (or install from a pre-populated wheelhouse). From this directory, with the environment activated:

```sh
inspect list tasks task.py
python -B verify_offline.py --runtime-root /absolute/path/to/built/Studio --log-dir /absolute/path/to/new/logs
```

Build the trusted runtime checkout first using the parent `README.md`. Without an override, the task uses this checkout. Run the above verification command rather than pointing Inspect at a paid provider: it uses only `mockllm/local`, local stdio and the native simulator on loopback. No API keys are required. The `oracle`, `negative`, and `stdio` output directories contain standard Inspect `.eval` logs. Use `inspect view --log-dir <log-dir>` locally to review them.

The discoverable task is `task.py@assetopsbench`. `-T tools=false` is the default; `-T tools=true -T runtime_root=<absolute-checkout>` enables MCP discovery and tool execution. The dataset exposes the prompt only to the solver; answers are scoring targets. Strict scoring requires one complete JSON object: key order is immaterial, numeric values compare exactly by decimal value, booleans differ from numbers, and missing/extra/duplicate keys, non-finite literals or surrounding prose do not pass.

The verifier feeds the correct answer in the oracle arm, rejected answers (including false clearances) in the negative arm, and **fixture-selected calls with fixture arguments** in the stdio arm. In that arm only the returned tool text is scored. These controls test integration and scoring, not tool selection or model performance.
