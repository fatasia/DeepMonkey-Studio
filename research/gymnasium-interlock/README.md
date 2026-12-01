# DeepMonkey motor interlock (simulation only)

## Install and run

Use Python 3.12 in a fresh virtual environment and **Node 24.18.1** on `PATH`. Install the local wheel by path; no DeepMonkey checkout, npm packages, network service or hardware is needed to run it. The first install needs access to the Python dependencies or a local wheelhouse.

```sh
python -m pip install /path/to/deepmonkey_gymnasium_interlock-0.1.0-py3-none-any.whl
interlock-demo --check
interlock-demo --seed 42
```

```python
import gymnasium as gym
with gym.make("interlock_env:DeepMonkey/MotorInterlock-v0") as env:
    obs, info = env.reset(seed=42)
    obs, reward, terminated, truncated, info = env.step(1)
```

Actions: **0** hold, **1** start, **2** stop, **3** reset. Observation: `[state, motor_running, alarm, scans_remaining]`; states are idle (0), running (1), faulted (2). `info` contains only the current 50 ms kernel frame. A single seeded fault is injected on scan 1 through `horizon-2`; its future time is not exposed. For controlled tests only, `reset(options={"fault_step": n})` selects the scan. A fault wins over a simultaneous command and stays latched until reset. Reset clears the alarm but does not start the motor.

Recovery after a fault ends the episode (+1); other scans earn +0.1 if running, otherwise −0.1. Reaching the horizon without recovery truncates the episode. Default horizon: 12 scans; supported: 3–64. This short-horizon reference replays the action prefix in a local Node process per scan. It is not a real-time controller or a high-throughput trainer.

## Reproduce from this project

```sh
uv sync --frozen --python 3.12
uv run --frozen python -m unittest -v test_interlock
uv build --wheel
```

The suite checks Gymnasium conformance, transitions, seed replay, indistinguishable pre-fault trajectories, and rule vs. random recovery on the same 12 seeds.

## Kernel provenance / 现状核查

The wheel includes unmodified `engine.ts` and `virtualDebugSchemas.ts` from `packages/virtual-commissioning-plugin/src` at `b49de52194acc4abbea261f6b4894cf06f5d5c79`, with the original LICENSE and NOTICE. The adapter calls `runVirtualDebugScenario` directly; it does not recreate interlock transitions in Python or import any device connector. SHA-256 of the original bytes:

```
e6a4fd210f626236ba93ad3fb1a38422f90b40a6c85fdef2bdc2863dc8194b19  engine.ts
9b1b87c70178a4f9e6fff0abfbf090a22a8a6b6221ce805c9b01599d061b2bea  virtualDebugSchemas.ts
```
