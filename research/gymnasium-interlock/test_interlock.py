import unittest
from unittest.mock import patch
import subprocess

import gymnasium as gym
from gymnasium.utils.env_checker import check_env

from interlock_env import ENV_ID, MotorInterlockEnv


class InterlockTests(unittest.TestCase):
    def test_registered_checker(self):
        with gym.make(ENV_ID) as env:
            check_env(env.unwrapped)

    def test_transitions_and_priority(self):
        env = MotorInterlockEnv(8)
        obs, frame = env.reset(options={"fault_step": 4})
        self.assertEqual((obs.tolist(), frame["atMs"]), ([0, 0, 0, 8], 0))
        # Start, hold, stop, simultaneous start+fault, blocked start/stop, reset, restart.
        for step, (action, state, events, reward) in enumerate([
            (1, 1, ["command:start"], .1), (0, 1, [], .1), (2, 0, ["command:stop"], -.1),
            (1, 2, ["command:start", "fault:injected"], -.1), (1, 2, [], -.1),
            (2, 2, [], -.1), (3, 0, ["command:reset"], -.1), (1, 1, ["command:start"], 1.),
        ], 1):
            obs, actual, term, trunc, frame = env.step(action)
            self.assertTrue(env.observation_space.contains(obs))
            self.assertEqual(obs.tolist(), [state, int(state == 1), int(state == 2), 8-step])
            self.assertEqual((frame["atMs"], frame["events"], actual, term, trunc),
                             (50*step, events, reward, step == 8, False))
        with self.assertRaises(gym.error.ResetNeeded):
            env.step(1)

    def test_seed_replay_and_independent_instances(self):
        a, b = MotorInterlockEnv(), MotorInterlockEnv()
        def trace(env, seed):
            obs, info = env.reset(seed=seed)
            rows = [(obs.tolist(), info)]
            for action in [1, 0, 2, 1]:
                obs, *rest = env.step(action)
                rows.append((obs.tolist(), rest))
            return rows
        reference = trace(a, 42)
        self.assertNotEqual(reference, trace(b, 7))
        self.assertEqual(reference, trace(b, 42))
        self.assertEqual(reference, trace(a, 42))

    def test_hidden_schedule_is_indistinguishable_until_fault(self):
        def prefix(fault):
            env = MotorInterlockEnv(8)
            obs, info = env.reset(options={"fault_step": fault})
            result = [(obs.tolist(), info)]
            for action in (1, 0, 0):
                obs, *rest = env.step(action)
                result.append((obs.tolist(), rest))
            return result
        early, late = prefix(3), prefix(5)
        self.assertEqual(early[:-1], late[:-1])
        self.assertNotEqual(early[-1], late[-1])

    def test_rule_vs_random_on_paired_seeds(self):
        from interlock_env.demo import rule_action
        def evaluate(rule):
            successes, total = 0, 0.0
            for seed in range(12):
                env = MotorInterlockEnv(horizon=6)
                env.action_space.seed(1000 + seed)
                obs, _ = env.reset(seed=seed)
                while True:
                    obs, reward, term, trunc, _ = env.step(rule_action(obs) if rule else env.action_space.sample())
                    total += reward
                    if term or trunc:
                        successes += int(term)
                        break
            return successes, total
        rule, random = evaluate(True), evaluate(False)
        print(f"Paired 12 episodes: rule={rule[0]} recoveries, return={rule[1]:.1f}; "
              f"random={random[0]} recoveries, return={random[1]:.1f}")
        self.assertEqual(rule[0], 12)
        self.assertGreater(rule[0], random[0])
        self.assertGreater(rule[1], random[1])

    def test_boundaries_and_retry(self):
        for horizon in (2, 65, True, 3.5):
            with self.assertRaises(ValueError):
                MotorInterlockEnv(horizon)
        env = MotorInterlockEnv(3)
        with self.assertRaises(gym.error.ResetNeeded):
            env.step(0)
        for options in ({"fault_step": 0}, {"fault_step": 2}, {"fault_step": True}, {"extra": 0}, []):
            with self.assertRaises(ValueError):
                env.reset(options=options)
        env.reset(seed=2)
        for action in (-1, 4, 1.2, True, "start"):
            with self.assertRaises(ValueError):
                env.step(action)
        for error in (FileNotFoundError(), subprocess.TimeoutExpired("node", 5),
                      subprocess.CalledProcessError(1, "node", stderr="test kernel failure")):
            with patch("interlock_env.subprocess.run", side_effect=error), self.assertRaises(RuntimeError):
                env.step(1)
        for step in range(1, 4):
            _, _, term, trunc, frame = env.step(0)
            self.assertEqual((term, trunc, frame["atMs"], frame["state"]), (False, step == 3, step*50, "faulted"))
        with self.assertRaises(gym.error.ResetNeeded):
            env.step(0)
        self.assertEqual(env.reset()[1]["state"], "idle")


if __name__ == "__main__":
    unittest.main()
