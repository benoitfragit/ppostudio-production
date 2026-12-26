"""Simple Spread, as EPyMARL plays it: three agents cover three places without touching each other, for 25 steps.

The world, its rewards and its observations are the published files of the benchmark, in mpe/. This file only gives them
the form of a PettingZoo parallel game. The score is the reward of the team, which each agent receives.
"""

import numpy

from mpe.scenarios.simple_spread import Scenario

STEPS = 25
PUSH = {0: (0.0, 0.0), 1: (5.0, 0.0), 2: (-5.0, 0.0), 3: (0.0, 5.0), 4: (0.0, -5.0)}


class Discrete:
    n, start = 5, 0


class Box:
    shape, dtype = (18,), numpy.float32
    low, high = numpy.full(18, -numpy.inf, numpy.float32), numpy.full(18, numpy.inf, numpy.float32)


class Spread:
    possible_agents = ["a", "b", "c"]

    def __init__(self):
        self.scenario = Scenario()
        self.world = self.scenario.make_world()

    def observation_space(self, name):
        return Box()

    def action_space(self, name):
        return Discrete()

    def views(self):
        return {name: self.scenario.observation(agent, self.world).astype(numpy.float32)
                for name, agent in zip(self.possible_agents, self.world.agents)}

    def reset(self, seed=None, options=None):
        if seed is not None:
            self.world.seed(seed)
        self.scenario.reset_world(self.world)
        self.agents, self.steps = list(self.possible_agents), 0
        return self.views(), {name: {} for name in self.agents}

    def step(self, actions):
        for name, agent in zip(self.possible_agents, self.world.agents):
            agent.action.u = numpy.array(PUSH[int(actions[name])])
            agent.action.c = numpy.zeros(self.world.dim_c)
        self.world.step()
        self.steps += 1
        points = float(sum(self.scenario.reward(agent, self.world) for agent in self.world.agents))
        ended = self.steps == STEPS
        if ended:
            self.agents = []
        names = self.possible_agents
        return (self.views(), {name: points for name in names}, {name: False for name in names},
                {name: ended for name in names}, {name: {} for name in names})

    def close(self):
        pass


def make(render_mode=None):
    return Spread()
