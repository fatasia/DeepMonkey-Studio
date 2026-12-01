"""Print one JSON record per simulated scan, or run the official Gymnasium checker."""
import argparse
import json

import gymnasium as gym
from gymnasium.utils.env_checker import check_env

from interlock_env import ACTIONS, ENV_ID


def rule_action(obs):
    return 3 if obs[2] else 0 if obs[1] else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    with gym.make(ENV_ID) as env:
        if args.check:
            check_env(env.unwrapped)
            print("check_env passed")
            return
        obs, frame = env.reset(seed=args.seed)
        print(json.dumps({"seed": args.seed, "frame": frame, "observation": obs.tolist()}))
        while True:
            action = rule_action(obs)
            obs, reward, terminated, truncated, frame = env.step(action)
            print(json.dumps(dict(action=ACTIONS[action], observation=obs.tolist(), frame=frame,
                                  reward=reward, terminated=terminated, truncated=truncated)))
            if terminated or truncated:
                break


if __name__ == "__main__":
    main()
