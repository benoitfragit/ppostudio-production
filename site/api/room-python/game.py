# The same room in Python. PPOStudio calls make(), then reset() and step().
import gymnasium
import numpy


class Room(gymnasium.Env):
    observation_space = gymnasium.spaces.Box(-5.0, 5.0, (1,), numpy.float32)
    action_space = gymnasium.spaces.Discrete(2)  # 0: heater off, 1: heater on

    def look(self):
        return numpy.array([(self.degrees - 20.0) / 10.0], dtype=numpy.float32)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.degrees = self.np_random.uniform(10.0, 30.0)
        self.steps = 0
        return self.look(), {}

    def step(self, action):
        self.degrees += 0.5 if action == 1 else -0.5
        self.steps += 1
        reward = -abs(self.degrees - 20.0) / 10.0
        terminated = False              # nothing here ends the day early
        truncated = self.steps == 100   # the time limit
        return self.look(), reward, terminated, truncated, {}


def make(render_mode=None):
    return Room()
