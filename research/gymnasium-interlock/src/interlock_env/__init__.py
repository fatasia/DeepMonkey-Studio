"""Gymnasium adapter for the bundled deterministic virtual commissioning kernel."""
import json
import subprocess
from pathlib import Path

import gymnasium as gym
import numpy as np
from gymnasium import spaces

BRIDGE = Path(__file__).with_name("kernel.mjs").resolve()
ACTIONS = ("hold", "start", "stop", "reset")
STATES = ("idle", "running", "faulted")
ENV_ID = "DeepMonkey/MotorInterlock-v0"


def kernel_frame(actions, fault_step):
    try:
        result = subprocess.run(
            ["node", str(BRIDGE)], text=True, encoding="utf-8", timeout=5, capture_output=True,
            input=json.dumps({"actions": actions, "faultStep": fault_step}), check=True,
        )
    except FileNotFoundError as exc:
        raise RuntimeError("Install Node 24.18.1 and put node on PATH") from exc
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError("Local simulation timed out after 5 s; retry the scan") from exc
    except subprocess.CalledProcessError as exc:
        raise RuntimeError(f"Local kernel failed; check Node and reinstall the wheel: {exc.stderr.strip()}") from exc
    return json.loads(result.stdout)


class MotorInterlockEnv(gym.Env):
    metadata = {"render_modes": []}

    def __init__(self, horizon=12):
        if type(horizon) is not int or not 3 <= horizon <= 64:
            raise ValueError("horizon must be an integer in [3, 64]")
        self.horizon = horizon
        self.action_space = spaces.Discrete(len(ACTIONS))
        self.observation_space = spaces.MultiDiscrete([3, 2, 2, horizon + 1])
        self._active = False

    def _observation(self, frame, step):
        signals = frame["signals"]
        return np.array([STATES.index(frame["state"]), signals["motorRunning"], signals["alarm"],
                         self.horizon - step], dtype=np.int64)

    def reset(self, *, seed=None, options=None):
        if options is not None and (not isinstance(options, dict) or options.keys() - {"fault_step"}):
            raise ValueError("options accepts only fault_step")
        if options and (type(options["fault_step"]) is not int or not 1 <= options["fault_step"] <= self.horizon - 2):
            raise ValueError("fault_step must be an integer in [1, horizon - 2]")
        super().reset(seed=seed)
        fault_step = options["fault_step"] if options else int(self.np_random.integers(1, self.horizon - 1))
        frame = kernel_frame([], fault_step)
        self._fault_step, self._actions, self._active = fault_step, [], True
        return self._observation(frame, 0), frame

    def step(self, action):
        if not self._active:
            raise gym.error.ResetNeeded("Call reset() before the next scan")
        if isinstance(action, (bool, np.bool_)) or not self.action_space.contains(action):
            raise ValueError("action must be an integer: 0 hold, 1 start, 2 stop, 3 reset")
        actions = [*self._actions, int(action)]
        frame = kernel_frame(actions, self._fault_step)
        step = len(actions)
        running = frame["signals"]["motorRunning"]
        terminated = step > self._fault_step and running
        truncated = step == self.horizon and not terminated
        reward = 1.0 if terminated else (0.1 if running else -0.1)
        self._actions, self._active = actions, not (terminated or truncated)
        return self._observation(frame, step), reward, terminated, truncated, frame


gym.register(id=ENV_ID, entry_point=MotorInterlockEnv)
