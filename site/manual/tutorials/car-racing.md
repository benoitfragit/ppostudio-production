# Teach an AI to drive a racing car, in Python

[Documentation](../README.md) › Tutorials

In this guide, a car learns to finish a lap on roads it has never seen. The game is **CarRacing-v3** of
[Gymnasium](https://gymnasium.farama.org), and the circuit is a new one in every game. Left, the car before the training.
Right, the same car after about a minute of training:

![Left: before the training, the car leaves the road at once. Right: after it, the car follows the bends and finishes its lap](../images/car-racing/before-after.gif)

Every line you need is on this page, and there is nothing to build before step 9. Allow half an hour. You need to read
simple Python. New to PPOStudio? [Flappy Bird](python-games.md) is shorter and explains each file more slowly.

| Step | You write | You will |
|---|---|---|
| [1](#1-install-the-game) | | install the game, in its own folder |
| [2](#2-turn-the-road-into-eight-numbers) | `game.py` | turn a picture into eight numbers |
| [3](#3-let-a-simple-rule-hold-the-pedals) | `game.py` | brake before the bends |
| [4](#4-count-the-points-and-end-the-race) | `game.py` | count the points, and tell an end from a cut |
| [5](#5-describe-the-game-and-the-brain) | `task.json`, `network.json` | name the numbers and choose a brain |
| [6](#6-set-the-training-and-two-exams) | `project.json`, `training.json`, `eval/*.json` | keep some circuits for the final exam |
| [7](#7-train) | | train it |
| [8](#8-test-it-on-unknown-circuits-and-watch) | | test it on 64 unknown circuits, and watch |
| [9](#9-take-the-driver-away-as-c) | `pilot.c`, `drive_with_c.py` | make it race without PPOStudio |

The finished files are in [examples/apex](../../examples/apex). After version 2.0.2, they are also in your PPOStudio folder,
in `share/PPOStudio/examples/apex`. The page of the example shows [the film and the network drawn in
Studio](https://benoitfragit.github.io/ppostudio-production/example.html?game=apex).

## 1. Install the game

You need Python 3.10 to 3.13, and [PPOStudio installed](../../downloads.html), with its `bin` folder in `PATH` ([how](quickstart.md)). Make an empty
folder named `apex`, open a terminal in it, and type:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install "gymnasium[box2d]==1.4.0"
```

On Windows:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install "gymnasium[box2d]==1.4.0"
```

**The game stays in this folder.** PPOStudio does not contain it and does not need it: delete the folder, and nothing is
left. PPOStudio finds `.venv` by itself when it is beside `project.json`.

| What is installed | Made by | License |
|---|---|---|
| Gymnasium 1.4.0, with the game CarRacing-v3 | Farama Foundation; the game was created by Oleg Klimov | MIT |
| Box2D 2.3.10, the physics | Erin Catto, and the authors of pybox2d | zlib |
| pygame-ce, the window | the pygame community | LGPL 2.1 |

## 2. Turn the road into eight numbers

CarRacing shows a picture of 96 × 96 pixels. An AI can learn from pictures, but it takes far longer. The game knows where
the road is, so eight numbers are enough:

![A car seen from above before a bend. The offset is its distance to the middle of the road, the heading is where its nose points, and near, middle and far are three points of the road ahead](../images/car-racing/numbers.png)

| Number | What it says |
|---|---|
| `offset` | how far the car is from the middle of the road, and on which side |
| `heading` | the angle between the car and the road |
| `near`, `middle`, `far` | the direction of the road 3, 7 and 12 tiles ahead |
| `speed`, `spin` | how fast the car goes, and how fast it turns on itself |
| `wheel` | its last turn of the wheel |

All of them are brought between -1 and 1: a network learns badly when one number is a hundred times larger than another.

Create `game.py` and start with this:

```python
"""The car racing game of Gymnasium, seen as numbers: the AI steers, a simple rule holds the pedals."""
import math

import gymnasium
import numpy
from gymnasium.envs.box2d.car_racing import TRACK_WIDTH, CarRacing

LOOK_AHEAD = (3, 7, 12)  # tiles of road in front of the car
STEERING = (-1.0, -0.5, -0.2, 0.0, 0.2, 0.5, 1.0)
FRAMES = 5  # the game draws 50 frames a second, the AI decides 10 times a second
TIME_LIMIT = 600  # decisions: one minute


def turn(angle):
    """The same angle, between -pi and pi."""
    return (angle + math.pi) % (2 * math.pi) - math.pi


class Circuit(CarRacing):
    """The game itself. It paints a picture at each frame for AIs that see images: ours does not need it."""

    def _render(self, mode):
        return None if mode == "state_pixels" else super()._render(mode)
```

`Circuit` is the game itself. It paints a picture at each frame, even when no one looks. We skip this picture, and the
training goes faster.

Next comes the class that PPOStudio will play with:

```python
class Apex(gymnasium.Env):
    metadata = {"render_modes": ["human", "rgb_array"], "render_fps": 50}

    def __init__(self, render_mode=None):
        self.render_mode = render_mode
        self.circuit = Circuit(render_mode=render_mode)
        self.observation_space = gymnasium.spaces.Box(-1.0, 1.0, (8,), numpy.float32)
        self.action_space = gymnasium.spaces.Discrete(len(STEERING))

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.circuit.reset(seed=seed)
        self.road = numpy.array([tile[2:4] for tile in self.circuit.track])
        self.place, self.last, self.time = 0, 0.0, 0
        return self.look(), self.score(False)

    def look(self):
        """Eight numbers between -1 and 1."""
        car = self.circuit.car.hull
        here = numpy.array(car.position)
        # The nearest tile, searched around the last one: the road can come back close to itself.
        near = numpy.arange(self.place - 5, self.place + 15) % len(self.road)
        self.place = int(near[numpy.argmin(((self.road[near] - here) ** 2).sum(axis=1))])
        ahead = self.road[(self.place + 1) % len(self.road)] - self.road[self.place]
        side = here - self.road[self.place]
        self.offset = float(ahead[0] * side[1] - ahead[1] * side[0]) / float(numpy.hypot(*ahead)) / TRACK_WIDTH
        nose = car.angle + math.pi / 2  # the car points up when its angle is zero
        self.bends = []
        for tiles in LOOK_AHEAD:
            x, y = self.road[(self.place + tiles) % len(self.road)] - here
            self.bends.append(turn(math.atan2(y, x) - nose))
        self.speed = float(numpy.hypot(*car.linearVelocity))
        seen = [
            self.offset / 1.5,
            turn(math.atan2(ahead[1], ahead[0]) - nose) / math.pi,
            *(bend / math.pi for bend in self.bends),
            self.speed / 100,
            car.angularVelocity / 5,
            self.last,
        ]
        return numpy.clip(numpy.array(seen, numpy.float32), -1.0, 1.0)
```

## 3. Let a simple rule hold the pedals

The game has three controls: the wheel, the gas and the brake. Here the AI only learns **the wheel**. Four lines hold the
pedals: they look at the far bend and choose a speed.

```python
    def pedals(self):
        """Slow down before a bend, speed up on a straight."""
        wanted = 65 - 45 * min(1.0, abs(self.bends[-1]))
        if self.speed < wanted:
            return 0.5, 0.0
        return 0.0, min(0.6, (self.speed - wanted) / 30)
```

This is not cheating, it is a choice, and you should say it when you show your results. A rule that you can write in four
lines need not be learned. To see what the AI adds, we also wrote a simple rule for the wheel: it finishes 52 circuits
out of 64, in 32.6 seconds on average. The trained driver finishes all 64, in 22.0 seconds.

## 4. Count the points, and end the race

```python
    def step(self, action):
        self.last = STEERING[int(action)]
        before = self.circuit.tile_visited_count
        lap = False
        for _ in range(FRAMES):
            gas, brake = self.pedals()
            # In this game, a positive wheel turns right.
            _, _, over, _, info = self.circuit.step(numpy.array([self.last, gas, brake], numpy.float32))
            if over:
                lap = bool(info.get("lap_finished"))
                break
        seen = self.look()
        self.time += 1
        lost = abs(self.offset) > 1.5 and not lap
        new = self.circuit.tile_visited_count - before
        points = 100 * new / len(self.road) - 0.05 * self.offset**2 + 10 * lap - 10 * lost
        return seen, points, lap or lost, self.time >= TIME_LIMIT, self.score(lap)

    def score(self, lap):
        return {
            "road": self.circuit.tile_visited_count / len(self.road),
            "lap": float(lap),
            "seconds": self.time * FRAMES / 50,
        }

    def render(self):
        return self.circuit.render()

    def close(self):
        self.circuit.close()


def make(render_mode=None):
    return Apex(render_mode)
```

**The points.** 100 points for the whole road, shared between its tiles: only new road pays, so a car that waits or goes
round in circles earns nothing. A small amount goes away when the car leaves the middle. Then 10 points for a finished
lap, and -10 for leaving the road.

**Two ways to stop.** `step()` gives back two answers, and mixing them up is a common mistake:

| Answer | Here | What the AI learns |
|---|---|---|
| ended (`terminated`) | the lap is finished, or the car left the road | nothing comes after: the future is worth 0 |
| cut (`truncated`) | one minute has passed | the race could have gone on: PPOStudio estimates what was left to win |

**Road covered is not lap finished.** `road` is the share of tiles the car touched. `lap` comes from the game, which says
yes when the car is back at the start with at least 95% of the tiles touched. A car can cover 90% of the road and still
fail its lap, so the exam looks at `lap`.

Check that the game answers:

```sh
.venv/bin/python -c "import game; g = game.make(); print(g.observation_space, g.action_space, g.reset(seed=1), sep='\n')"
```

You should see a `Box` of 8 numbers, `Discrete(7)`, then the first eight numbers.

## 5. Describe the game and the brain

`task.json` gives a name to each number, in the order of `look()`. The seven choices are the seven positions of the wheel:

```json
{
  "schema": "ppokit.task/1",
  "name": "apex",
  "namespace": "apex",
  "observation": {
    "road": { "fields": ["offset", "heading", "near", "middle", "far"] },
    "car": { "fields": ["speed", "spin", "wheel"] }
  },
  "actions": {
    "steering": {
      "head": "categorical",
      "names": ["steering"],
      "categories": 7
    }
  },
  "rewards": {
    "Race": {
      "label": "Points of the race",
      "weight": 1.0
    }
  },
  "metrics": {
    "lap": { "kind": "flag", "label": "Lap finished" },
    "road": { "kind": "number", "label": "Share of the road covered" },
    "seconds": { "kind": "number", "label": "Time on the road" }
  }
}
```

`network.json` is the brain. The two groups are put together, go through two layers of 48, and come out as a choice
between seven positions:

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "road": { "type": "input", "from": "observation.road" },
      "car": { "type": "input", "from": "observation.car" },
      "features": { "type": "concat" },
      "trunk": { "type": "mlp", "layers": 2, "width": 48, "activation": "tanh" },
      "steering": { "type": "categorical_head" }
    },
    "edges": [
      ["road", "features.in1"],
      ["car", "features.in2"],
      ["features", "trunk"],
      ["trunk", "steering"]
    ]
  },
  "critic": {
    "nodes": {
      "road": { "type": "input", "from": "observation.road" },
      "car": { "type": "input", "from": "observation.car" },
      "features": { "type": "concat" },
      "trunk": { "type": "mlp", "layers": 2, "width": 48, "activation": "tanh" },
      "value": { "type": "value" }
    },
    "edges": [
      ["road", "features.in1"],
      ["car", "features.in2"],
      ["features", "trunk"],
      ["trunk", "value"]
    ]
  }
}
```

Would you rather draw it? The [page of the example](https://benoitfragit.github.io/ppostudio-production/example.html?game=apex#build)
shows this network built with the mouse in Studio.

## 6. Set the training and two exams

`project.json`:

```json
{
  "schema": "ppokit.project/1",
  "name": "apex",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "60", "--history-every", "5"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "game.py", "network": "ppokit_graph_network" }
}
```

`training.json`:

```json
{
  "schema": "ppokit.train/1",
  "ppo": {
    "rollout_steps": 4096,
    "environments": 4,
    "minibatch": 128,
    "epochs": 4,
    "actor_learning_rate": 0.0005,
    "critic_learning_rate": 0.0005,
    "gamma": 0.98,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "value_normalization": "running",
    "seed": 1
  }
}
```

Then two exams, in a folder `eval`: create it with `mkdir eval`. **The first helps to choose**: every 5 updates, it plays 16 circuits and keeps
the best driver. The best one finishes the most laps, then takes the least time. `eval/apex_validation.json`:

```json
{
  "schema": "ppokit.eval/1",
  "suite": "apex_validation",
  "seeds": { "first": 2001, "count": 16 },
  "episodes": 1,
  "policy": "deterministic",
  "during_training": { "every_updates": 5 },
  "gates": { "lap.rate": ">= 0.9" },
  "best": [
    { "metric": "lap.rate", "prefer": "higher" },
    { "metric": "seconds.mean", "prefer": "lower" }
  ]
}
```

**The second is the real test**: 64 other circuits, used neither to learn nor to choose. `eval/apex_confirmation.json`:

```json
{
  "schema": "ppokit.eval/1",
  "suite": "apex_confirmation",
  "seeds": { "first": 7001, "count": 64 },
  "episodes": 1,
  "policy": "deterministic",
  "gates": { "lap.rate": ">= 0.85" }
}
```

> **Which circuit is that?** The seeds of `eval` are not the ones that `reset()` receives: PPOStudio makes a new one from
> each of them, the same every time. To see them, add `print("circuit", seed)` at the start of `reset()` and run an exam.
> The seed 2001 gives `circuit 2001006003`. That is the number to use to play this circuit again in your own script.

## 7. Train

```sh
ppokit-run train --project . --updates 60 --history-every 5
```

It takes 80 seconds on a computer with 4 processors. You see:

```
update 1/60  episodes 303  mean return -8.08219  explained variance 0.00368999
...
evaluation 'apex_validation' at update 5: 16 episodes, not passed  [lap.rate 0.8125 not met]
...
evaluation 'apex_validation' at update 10: 16 episodes, passed, new BEST  [lap.rate 0.9375 ok]
...
evaluation 'apex_validation' at update 45: 16 episodes, passed, new BEST  [lap.rate 1 ok]
```

`lap.rate` is the share of finished laps. From update 15 it stays at 1: after that, the car only learns to go faster. Your
numbers may differ a little from one computer to another.

## 8. Test it on unknown circuits, and watch

```sh
ppokit-run eval --project . --suite apex_confirmation --best
```

```
evaluation 'apex_confirmation' at update 45: 64 episodes, passed  [lap.rate 1 ok]
```

Give the same exam to the driver from before the training:

```sh
ppokit-run eval --project . --suite apex_confirmation --policy checkpoints/history/00000000/policy.ppokit
```

| On the same 64 circuits | Laps finished | Average time of a lap |
|---|---|---|
| before the training | 0 | leaves the road after about one second |
| a simple rule written by hand | 52 | 32.6 s |
| the trained driver | 64 | 22.0 s |

One training can be lucky. We ran it again with the seeds 2 and 3 in `training.json`: these drivers finish 64 and 63
circuits out of 64.

Now watch it, in the real window of the game. Close the window to stop:

```sh
ppokit-run play --project . --best
```

## 9. Take the driver away, as C

The trained driver can leave PPOStudio. This writes it as one C99 file, with no library to add:

```sh
ppokit-run export --project . --output agent.h
```

`pilot.c` puts two functions around it, `start()` and `steer()`:

```c
/* SPDX-FileCopyrightText: 2026 benoitfragit
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 */
/* The trained driver in C99. agent.h comes from: ppokit-run export */
#define POLICY_IMPLEMENTATION
#include "agent.h"

static policy_state memory;

#ifdef _WIN32
#define EXPORT __declspec(dllexport)
#else
#define EXPORT
#endif

EXPORT void start(void) /* at the start of every race */
{
    policy_reset(&memory);
}

EXPORT int steer(const float seen[POLICY_OBSERVATION_SIZE])
{
    float action[POLICY_ACTION_SIZE];
    return policy_act(&memory, seen, action) == POLICY_OK ? (int)action[0] : 3; /* 3: wheel straight */
}
```

`drive_with_c.py` plays the same game, but the C code holds the wheel:

```python
# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""One race driven by the exported C code: PPOStudio is no longer there."""
import ctypes
import pathlib
import sys

import game

pilot = ctypes.CDLL(str(pathlib.Path("pilot.dll" if sys.platform == "win32" else "pilot.so").resolve()))
circuit = int(sys.argv[1]) if len(sys.argv) > 1 else 1
race = game.make(render_mode="human")
seen, info = race.reset(seed=circuit)
pilot.start()
over = False
while not over:
    seen, _, ended, late, info = race.step(pilot.steer(seen.ctypes.data_as(ctypes.POINTER(ctypes.c_float))))
    over = ended or late
race.close()
print("Lap finished" if info["lap"] else "Lost", "in", info["seconds"], "seconds")
```

On Linux, with gcc:

```sh
gcc -std=c99 -O2 -shared -fPIC pilot.c -o pilot.so -lm
.venv/bin/python drive_with_c.py 4
```

```
Lap finished in 20.3 seconds
```

On the 64 circuits of the exam, the C code and PPOStudio finished in exactly the same time, circuit by circuit. The
constants of the driver take 12.5 KB. On Windows, build `pilot.c` as `pilot.dll`; we have not tried it.

## What this example does not do

- It does not read the picture of the game: it uses the positions that the game knows.
- It does not learn the pedals. Your turn: add a second action to `task.json`, and use it in `pedals()`.
- It drives alone, without other cars.

## Something goes wrong

| You see | Do this |
|---|---|
| `No module named 'gymnasium'` | `.venv` is not beside `project.json`: do step 1 again in this folder |
| `No module named 'Box2D'` | install `"gymnasium[box2d]==1.4.0"`, with the quotes: some terminals remove the brackets |
| pip tries to build Box2D, and fails | this Python is too old or too new: use 3.10 to 3.13 |
| no window with `play` | the computer has no screen: `train` and `eval` still work |
| `lap.rate` stays at 0 | the order of the numbers in `task.json` must be that of `look()`; then see [My agent does not learn](../guides/why-not-learning.md) |

---

← [Flappy Bird, in Python](python-games.md) · [All the documentation](../README.md) · [Write your own project](write-your-own-game.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
