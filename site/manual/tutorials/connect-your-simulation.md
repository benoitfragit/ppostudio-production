# Connect your simulation

[Documentation](../README.md) › Tutorials

You have a simulation or a game in C++, and you want an AI to learn to control it. This tutorial starts from a small drone simulation that knows nothing about PPOStudio, and ends with the final program flown by the AI. Each step gives the command to type, the result to expect, then what to change for your own simulation.

![On the left, the AI after a single update: the drone falls or leaves the room. On the right, after 100 updates: it reaches the target from every start.](../images/connect/flights.svg)

*Twelve flights recorded with the same simulation. The circle is the target. On the left, the AI has learned almost nothing. On the right, it has trained for nine seconds.*

| Step | What you do |
|---|---|
| [1](#1-run-the-complete-example) | run the complete example |
| [2](#2-look-at-the-starting-simulation) | look at the simulation, before the AI |
| [3](#3-answer-four-questions) | decide what the AI sees, does, earns, and when the flight ends |
| [4](#4-write-taskjson) | write these choices in `task.json` |
| [5](#5-write-environmentcpp) | connect the simulation in `environment.cpp` |
| [6](#6-add-the-other-files) | copy the other files |
| [7](#7-check-before-you-train) | check your code before you train |
| [8](#8-train-and-evaluate) | train and evaluate the AI, on the command line or in Studio |
| [9](#9-watch-the-drone-fly) | watch the drone fly |
| [10](#10-raise-the-difficulty-level-by-level) | raise the difficulty level by level |
| [11](#11-put-the-ai-in-your-program) | put the AI in your program |
| [12](#12-move-on-to-your-simulation) | do it again with your simulation |

You need to read C++. You do not need to know anything about machine learning.

## 1. Run the complete example

First check that everything works on your computer, before you write a line.

1. [Install the SDK](../../api.html#install) in the folder `ppostudio` of your home folder, with CMake and a C++ compiler.
2. [Download the drone project (drone.zip)](../../api/drone.zip) and extract it.
3. Open a terminal in the folder `drone`. On Windows, use **Developer PowerShell for VS 2022**.

In each new terminal, first say where PPOStudio is. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

The next commands are the same on both systems. The first one prepares the build and the second one compiles:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

The build ends with `Built target drone_libraries`, or with a line about this target on Windows. Three libraries have appeared beside `project.json`: `drone_environment`, `drone_visualiser` and `ppokit_graph_network`, with `.so` at the end on Linux and `.dll` on Windows.

Now train the AI, then evaluate it on flights it has never made:

```sh
ppokit-run train --project . --updates 100
ppokit-run eval --project . --suite drone_confirmation
```

The last line must be this one:

```text
evaluation 'drone_confirmation' at update 100: 128 episodes, passed  [held.rate 1 ok]
```

`held.rate 1` means that the drone was on the target at the end of all 128 flights. If a command fails, its message is explained in [Troubleshooting](../guides/troubleshooting.md).

## 2. Look at the starting simulation

This is `drone.hpp`. A drone, seen from the side, flies in a room 10 metres wide. Each flight starts from a random place, with a different wind. The drone must reach a target in the middle of the room, 5 metres up, and stay there.

```cpp
// The simulation, as it was before any AI: a drone in the wind, seen from the side.
#pragma once

#include <cmath>
#include <cstdint>
#include <random>

class Drone
{
public:
    static constexpr double TimeStep = 0.05; // seconds

    explicit Drone(std::uint32_t seed) : random_(seed) {}

    // Puts the drone somewhere in the room, with a new wind.
    void Restart()
    {
        x = Between(-4.0, 4.0);
        z = Between(1.0, 9.0);
        vx = vz = 0.0;
        wind = Between(-windLimit, windLimit);
        time = 0.0;
    }

    // Moves forward by TimeStep. side: from -4 to 4 m/s2. lift: from 0 to 20 m/s2.
    void Advance(double side, double lift)
    {
        vx += (side + wind - 0.3 * vx) * TimeStep;
        vz += (lift - 9.81 - 0.3 * vz) * TimeStep;
        x += vx * TimeStep;
        z += vz * TimeStep;
        time += TimeStep;
    }

    bool Crashed() const { return z < 0.0 || z > 10.0 || std::abs(x) > 5.0; }

    // Distance to the target, in the middle of the room.
    double Distance() const { return std::hypot(x, z - 5.0); }

    double windLimit = 1.5;    // the strongest wind of a flight, in m/s2

    double x = 0.0, z = 0.0;   // position, in metres
    double vx = 0.0, vz = 0.0; // speed, in metres per second
    double wind = 0.0;         // the drone does not know it
    double time = 0.0;         // seconds since the start

private:
    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    std::mt19937 random_;
};
```

Nothing in this file comes from PPOStudio, and you will not change it. Your simulation only has to do three things:

| It must be able to | Here |
|---|---|
| start again, without restarting the program | `Restart()` |
| move one step forward when asked, without waiting for the clock or the screen | `Advance(side, lift)` |
| give its state | `x`, `z`, `vx`, `vz`, `Crashed()` |

Training makes hundreds of thousands of steps. If your simulation waits 50 ms between two frames, remove this wait for training.

Your program must keep its own loop and cannot be called this way? Use the [Agent class](../../api.html#agent) instead.

## 3. Answer four questions

Answer them on paper before you write code. Everything else follows from them.

| Question | For the drone | Advice |
|---|---|---|
| What does the AI **see**? | its position and speed: `x`, `z`, `vx`, `vz` | Give what you would need to fly it yourself. With the position but not the speed, you would not know when to brake. |
| What does the AI **do**? | two forces: `side` and `lift` | Give it the commands your program already receives. |
| What does the AI **earn**? | points on the target, a little when it gets closer, a loss if it crashes | Reward the goal, then a progress you can measure at each step. |
| When does the flight **end**? | when the drone crashes, or after 10 seconds | Always set a time limit. |

The wind is not in the list of what the AI sees: the real drone would not measure it either. Only give information that your final program will have.

## 4. Write task.json

`task.json` gives a name to each of these numbers. **The order of the names is the order of the cells in the C++ arrays.**

```json
{
  "schema": "ppokit.task/1",
  "name": "drone",
  "namespace": "drone",
  "observation": {
    "drone": { "fields": ["x", "z", "vx", "vz"] }
  },
  "actions": {
    "motors": { "head": "gaussian", "names": ["side", "lift"], "bounds": [-1, 1], "map": "clip" }
  },
  "rewards": {
    "OnTarget": { "label": "On the target", "weight": 1.0 },
    "Closer": { "label": "Closer to the target", "weight": 1.0 },
    "Crash": { "label": "Crash", "weight": 1.0 }
  },
  "metrics": {
    "held": { "kind": "flag", "label": "On the target at the end" },
    "distance": { "kind": "number", "label": "Distance at the end", "unit": "m" }
  },
  "world": {
    "drone": { "fields": ["x", "z", "side", "lift", "wind"] }
  },
  "scenario": {
    "wind": { "type": "float", "range": [0, 4], "default": 1.5 }
  }
}
```

| In this file | What it means |
|---|---|
| `"fields": ["x", "z", "vx", "vz"]` | the AI receives 4 numbers, from `observation[0]` to `observation[3]` |
| `"head": "gaussian"` | the AI gives continuous values. For a choice in a list, use `categorical`; for a button, `bernoulli` |
| `"names": ["side", "lift"]` | there are two values, `action[0]` and `action[1]` |
| `"bounds": [-1, 1]` | they go from -1 to 1; your code converts them to your units |
| `rewards` | three rewards, from `rewards[0]` to `rewards[2]`, with a weight you can adjust |
| `metrics` | two measures that judge a finished flight. They do not affect training |
| `world` | five numbers to draw the drone in [step 9](#9-watch-the-drone-fly). The AI never receives them |
| `scenario` | a setting that the levels of [step 10](#10-raise-the-difficulty-level-by-level) may change: the strength of the wind |

The last two blocks are optional. Without `world`, the AI learns in the same way, but you cannot watch it fly.

## 5. Write environment.cpp

This file is the link: it receives the action of the AI, calls your simulation, then returns the result. Here it is in full; each part is explained below.

```cpp
// Connects drone.hpp to PPOStudio.
#include "drone.hpp"
#include "drone_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <nlohmann/json.hpp>

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <filesystem>
#include <stdexcept>
#include <string>

using Layout = drone::TaskLayout;
using ppokit::runtime::StepEnd;

static_assert(Layout::Observation::Size == 4 && Layout::Action::Size == 2 && Layout::Reward::Count == 3);

constexpr std::size_t WorldSize = 5; // the values of "world" in task.json, for the picture

class DroneEnvironment final
{
public:
    static constexpr std::size_t MetricCount = 2;
    static constexpr bool ParallelInstances = true;

    DroneEnvironment(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : drone_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }

    void Reset(float* observation, float* world)
    {
        drone_.Restart();
        near_ = 0;
        Observe(observation);
        Show(world, 0.0, 0.0);
    }

    StepEnd Step(float const* action, float* observation, float* world, double* rewards)
    {
        // The AI answers between -1 and 1: convert to the units of the simulation.
        double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
        double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);

        double const before = drone_.Distance();
        drone_.Advance(side, lift);
        double const after = drone_.Distance();
        bool const crashed = drone_.Crashed();
        near_ = after < 0.5 ? near_ + 1 : 0;

        rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
        rewards[1] = weights_[1] * 0.2 * (before - after);
        rewards[2] = weights_[2] * (crashed ? -1.0 : 0.0);

        Observe(observation);
        Show(world, side, lift);
        if (crashed) return StepEnd::Terminated;
        return drone_.time >= 10.0 ? StepEnd::Truncated : StepEnd::Running;
    }

    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = near_ >= 40 ? 1.0 : 0.0; // on the target for the last 2 seconds
        metrics[1] = drone_.Distance();
    }

    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }

    // A level of curriculum.json: its "payload" says how hard the wind may blow from the next flight on.
    void ApplyCurriculumStage(std::string const& name, std::string const& payload)
    {
        double const wind = nlohmann::json::parse(payload).value("wind", 1.5);
        if (wind < 0.0 || wind > 4.0) throw std::invalid_argument("stage " + name + ": wind must be between 0 and 4");
        drone_.windLimit = wind;
    }

    // A simple rule, to check that the task can be done.
    void Teacher(float* action)
    {
        action[0] = static_cast<float>(std::clamp((-6.0 * drone_.x - 5.0 * drone_.vx) / 4.0, -1.0, 1.0));
        action[1] = static_cast<float>(std::clamp((6.0 * (5.0 - drone_.z) - 5.0 * drone_.vz) / 10.0, -1.0, 1.0));
    }

private:
    void Observe(float* observation) const
    {
        observation[0] = static_cast<float>(drone_.x / 5.0);
        observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
        observation[2] = static_cast<float>(drone_.vx / 5.0);
        observation[3] = static_cast<float>(drone_.vz / 5.0);
    }

    // What the picture needs. The AI never receives it: the wind is here, not in the observation.
    void Show(float* world, double side, double lift) const
    {
        if (world == nullptr) return; // nobody is watching
        world[0] = static_cast<float>(drone_.x);
        world[1] = static_cast<float>(drone_.z);
        world[2] = static_cast<float>(side);
        world[3] = static_cast<float>(lift);
        world[4] = static_cast<float>(drone_.wind);
    }

    Drone drone_;
    std::array<double, Layout::Reward::Count> weights_;
    int near_ = 0; // steps in a row on the target
};

PPOKIT_ENVIRONMENT(DroneEnvironment, "drone", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, WorldSize)
```

### Read the action

```cpp
double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
```

The AI answers between -1 and 1. The motor of the drone expects a thrust between 0 and 20, so -1 becomes 0 and 1 becomes 20. Keep `std::clamp`: a continuous value can go slightly past its bounds.

### Compute the rewards

```cpp
rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
rewards[1] = weights_[1] * 0.2 * (before - after);
rewards[2] = weights_[2] * (crashed ? -1.0 : 0.0);
```

| Reward | What it brings to the AI |
|---|---|
| `OnTarget` | 0.05 point for each step spent on the target. This is the goal. |
| `Closer` | a gain when the distance goes down, a loss when it goes up. The AI knows from the first step whether it goes the right way. |
| `Crash` | one point lost if the drone leaves the room |

Each value is multiplied by its weight, so you can adjust it later in Studio without a rebuild.

### Write what the AI sees

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(drone_.x / 5.0);
    observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
    observation[2] = static_cast<float>(drone_.vx / 5.0);
    observation[3] = static_cast<float>(drone_.vz / 5.0);
}
```

Distances and speeds are divided by 5 to stay roughly between -1 and 1. **This is the most costly thing to forget.** We ran the same training again with the same numbers left in centimetres: after 100 updates, the drone held the target in 5% of the flights at best, instead of 100%.

### Say whether the flight is over

```cpp
if (crashed) return StepEnd::Terminated;
return drone_.time >= 10.0 ? StepEnd::Truncated : StepEnd::Running;
```

A crash is a real end: `Terminated`. The time limit cuts a flight that could have gone on: `Truncated`. If you mix them up, the AI learns that flying for a long time is a mistake.

### Give what the picture needs

```cpp
void Show(float* world, double side, double lift) const
{
    if (world == nullptr) return; // nobody is watching
    world[0] = static_cast<float>(drone_.x);
    world[1] = static_cast<float>(drone_.z);
    world[2] = static_cast<float>(side);
    world[3] = static_cast<float>(lift);
    world[4] = static_cast<float>(drone_.wind);
}
```

`world` receives the five numbers declared in the block `world` of `task.json`, in the same order. Put there what helps to understand the picture, even what the AI does not see, such as the wind. During training nobody watches and `world` is null: keep the test of the first line.

### Export the class

The last line, `PPOKIT_ENVIRONMENT(...)`, makes your class visible to PPOStudio. It gives the name of the project, then four sizes: observations, actions, rewards and `world`. The first three come from `task.json` through `Layout`. If you display nothing, the last one is 0.

All the other possible functions are described in [What your DLL must provide](../reference/your-library.md).

## 6. Add the other files

Copy them from `drone`. There is almost nothing to change.

| File | What it does | To change for your project |
|---|---|---|
| `CMakeLists.txt` | builds the libraries and puts them beside `project.json` | the name `drone`, and your own source files or libraries |
| `network.json` | describes the neural network | the name of the observation group, and the output block if your actions change |
| `project.json` | tells PPOStudio how to start the project | the name `drone` |
| `training.json` | sets the training | nothing to begin with |
| `eval/validation.json` | evaluates the AI during training | the measure and the pass mark |
| `eval/confirmation.json` | evaluates the final AI on other flights | the measure and the pass mark |
| `visualiser.cpp` | draws the drone ([step 9](#9-watch-the-drone-fly)) | the drawing. This file is optional |
| `curriculum.json` | describes the difficulty levels ([step 10](#10-raise-the-difficulty-level-by-level)) | the levels. This file is optional |

This is the network. `observation.drone` is the group declared in `task.json`, and the block `motors` has the name of the action:

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "drone":  { "type": "input", "from": "observation.drone" },
      "trunk":  { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "motors": { "type": "gaussian_head" }
    },
    "edges": [ ["drone", "trunk"], ["trunk", "motors"] ]
  },
  "critic": {
    "nodes": {
      "drone": { "type": "input", "from": "observation.drone" },
      "trunk": { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "value": { "type": "value" }
    },
    "edges": [ ["drone", "trunk"], ["trunk", "value"] ]
  },
  "components": ["drone_visualiser"],
  "observers": {
    "nodes": {
      "drone": { "type": "input", "from": "world.drone" },
      "watch": { "type": "component:drone_watch@1", "config": { "port": 47000, "rate": 30 } }
    },
    "edges": [ ["drone", "watch.drone"] ]
  }
}
```

`actor` is the part that flies. `critic` only helps training and is not exported. `components` and `observers` are for the display: they send the group `world.drone` to the library `drone_visualiser`. If you display nothing, remove these two blocks.

This is the evaluation made during training:

```json
{
  "schema": "ppokit.eval/1",
  "suite": "drone_validation",
  "seeds": { "first": 2001, "count": 32 },
  "episodes": 2,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "held.rate": ">= 0.95" },
  "best": [
    { "metric": "held.rate", "prefer": "higher" },
    { "metric": "distance.mean", "prefer": "lower" }
  ]
}
```

Every 10 updates, the AI makes 64 flights (32 seeds, 2 episodes each). The evaluation passes if `held` is 1 in at least 95% of the flights. Among the versions that pass, PPOStudio keeps the best one, called BEST.

## 7. Check before you train

Training will not tell you what is badly connected: it will fail without explanation. So make three checks before you start it, one for the actions, one for the rewards and one for the observations.

### The actions

Let a pilot you understand fly the drone. Here the `Teacher` function holds a simple rule, which pushes the drone towards the target and brakes when it goes too fast:

```cpp
void Teacher(float* action)
{
    action[0] = static_cast<float>(std::clamp((-6.0 * drone_.x - 5.0 * drone_.vx) / 4.0, -1.0, 1.0));
    action[1] = static_cast<float>(std::clamp((6.0 * (5.0 - drone_.z) - 5.0 * drone_.vz) / 10.0, -1.0, 1.0));
}
```

Build, then let this rule play instead of the AI:

```sh
cmake --build build --config Release
ppokit-run eval --teacher --project . --suite drone_confirmation
```

```text
evaluation 'drone_confirmation': 128 episodes, passed  [held.rate 1 ok]
```

If an obvious rule passes, the actions, the end of the flight and the `held` metric are connected correctly. If it fails, fix your code before you train. In this small example, the rule is enough to fly the drone. In a real project it may be poor: it only has to do better than chance.

This function is optional. Without it, go straight to the check of the observations, with the `train` command in place of `play --teacher`.

### The rewards

**The previous test does not check the rewards.** It only looks at `held`, which comes from `EpisodeMetrics`: it would pass even if `Step` always gave 0. So print the total of the rewards for a few flights of the rule:

```sh
ppokit-run play --teacher --project . --episodes 3
```

```text
episode 1: return 9.09327, 200 steps, truncated
episode 2: return 8.65061, 200 steps, truncated
episode 3: return 8.40465, 200 steps, truncated
mean return over 3 episodes: 8.71618
```

`return` is that total. A successful flight brings about 8 to 10 points here, because each step spent on the target brings 0.05 and a flight has 200 steps. If you read 0, the rewards are not connected. If a successful flight gives a negative number, the sign of one of them is probably reversed.

After a training run, even a short one, the next command shows each reward separately:

```sh
ppokit-run rewards --project .
```

```text
  channel                 weight   step mean      |step|   share    active     episode  discounted     corr
  OnTarget                     1     0.03694     0.03694     85%       74%       6.195       2.335    0.680
  Closer                       1    0.001836    0.005302     12%      100%      0.3076      0.2965    0.067
  Crash                        1   -0.001335    0.001335    3.1%      0.1%     -0.2243     -0.1349    0.083
```

The `active` column says how often each reward was given. A reward followed by `never active` never counted: its condition never holds, or its weight is 0.

### The observations

The rule reads the simulation directly, not the `observation` array. So it cannot see that two cells are swapped. To check this, add `#include <cstdio>` at the top of `environment.cpp`, then this line at the end of `Observe`:

```cpp
std::printf("x %5.2f  z %5.2f  vx %5.2f  vz %5.2f\n", observation[0], observation[1], observation[2], observation[3]);
```

```sh
cmake --build build --config Release
ppokit-run play --teacher --project . --episodes 1
```

```text
x -0.08  z  0.61  vx  0.00  vz  0.00
x -0.08  z  0.61  vx  0.03  vz -0.10
x -0.08  z  0.60  vx  0.06  vz -0.19
...
x  0.02  z  0.01  vx  0.00  vz -0.00
```

Check that these numbers tell the story of the flight. Here the drone starts above the target (`z` is 0.61), it goes down (`vz` is negative), then everything comes back close to 0 when it gets there. Remove this line before you train: it writes a line at every step of the simulation.

## 8. Train and evaluate

### On the command line

In step 1, you ran this command:

```sh
ppokit-run train --project . --updates 100
```

This is what it prints, shortened:

```text
update 1/100  episodes 110  mean return -1.47159  explained variance -0.701357
...
evaluation 'drone_validation' at update 10: 64 episodes, not passed  [held.rate 0.125 not met]
...
evaluation 'drone_validation' at update 20: 64 episodes, passed, new BEST  [held.rate 1 ok]
...
update 100/100  episodes 21  mean return 9.58919  explained variance 0.930372
```

| In these lines | What it means |
|---|---|
| `update` | one update, that is one correction of the network after 4,096 steps |
| `mean return` | the points earned during a flight, on average. They must go up |
| `held.rate` | the share of flights that succeeded in the evaluation |
| `new BEST` | this version is the best so far, and it is saved |

Your numbers may differ a little. What matters is that `mean return` goes up and that the evaluation ends up printing `passed`.

Run again as it is, this command continues the training for 100 more updates. To start from zero, add `--fresh`: the former training is kept in `checkpoints/archive`.

To see all the curves, create the report, then open `checkpoints/report.html` in your browser:

```sh
ppokit-run report --project .
```

### In Studio

Studio does the same with buttons. Open the project from the folder `drone`:

```sh
ppokit-studio .
```

Click **Train**. The training resumes where it stopped, and the drone flies beside the curve: it is the same picture as in [step 9](#9-watch-the-drone-fly). The screenshot below shows a training started from zero.

![Studio during training: on the left the curve of the points per flight and the three rewards, on the right the drone flying to the target](../images/connect/studio-train.png)

| In Studio | What you do there |
|---|---|
| **Train**, **Evaluate**, **Play** | train, evaluate on the suites of `eval`, watch the AI fly |
| **Training → Progress** | follow the curve and the share of each reward, and change a weight during training |
| **Environment** | read what the AI sees, does and earns, change the weight of a reward without a rebuild, and [add an entry with the mouse](edit-the-task.md) |
| **Network** | see and edit the network with the mouse |
| **Evaluation** | read the results and set the pass marks |

![The Rewards tab of the Environment page: the three rewards of the drone with their weight](../images/connect/studio-task.png)

### You changed something

| You change | You must |
|---|---|
| the weight of a reward in Studio, or `training.json` | nothing more, start training again |
| code in `environment.cpp` | rebuild |
| an observation or an action | rebuild, then start from zero with `ppokit-run train --fresh --project .` |
| `curriculum.json`, after a training with levels | add `--restart-curriculum` to the `train` command |

The [complete list](../reference/your-library.md#what-needs-a-rebuild) also covers each field of `task.json`.

## 9. Watch the drone fly

Numbers are not enough to judge a pilot. Record the flights of the evaluation, then open them in the Viewer:

```sh
ppokit-run eval --replay --xray --project . --suite drone_validation
ppokit-viewer --view drone_visualiser --replay checkpoints/evaluation_drone_validation.ppkr
```

![The Viewer replays a flight: the room, the round target in its middle, the drone with the flame of its thrust, the wind and the distance at the top](../images/connect/viewer.png)

Space pauses, the arrows go forward and back, and Home returns to the start.

To watch the AI fly live, open the Viewer in a first terminal:

```sh
ppokit-viewer --view drone_visualiser
```

Then start the AI in a second terminal, from the folder `drone`:

```sh
ppokit-run play --project . --realtime
```

In Studio, the **Play** button does both at once.

### Where the picture comes from

Four places of the project make it. You have already seen them, except the third one.

| Where | What is there |
|---|---|
| `task.json` | the block `world`, which names the five numbers to draw |
| `environment.cpp` | the function `Show`, which fills them at each step |
| `visualiser.cpp` | one class that sends these numbers and one class that draws |
| `network.json` | the blocks `components` and `observers`, which connect the two |

This is `visualiser.cpp`:

```cpp
// The picture of the drone: one class sends the "world" of task.json, the other draws it.
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>

namespace {

using ppokit::view::Canvas;
using ppokit::view::Frame;

constexpr PpokitColor Sky = 0x14171CFFU;
constexpr PpokitColor Wall = 0x8A93A3FFU;
constexpr PpokitColor Target = 0x6BCB77FFU;
constexpr PpokitColor Body = 0x4EA1F2FFU;
constexpr PpokitColor Thrust = 0xF2C14EFFU;
constexpr PpokitColor Text = 0xE6E9EFFFU;

// Sends the five values of "drone" to the viewer. It is the block "watch" of network.json.
class DroneWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("drone_watch", 1);
        manifest.Input("drone", {5});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 30.0, 1.0, 240.0);
        return manifest;
    }

    DroneWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"drone", 5}})
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};

// Draws the last frame received.
class DroneView final
{
public:
    static char const* Name() { return "drone"; }

    explicit DroneView(std::string const& /*config*/) {}

    void Receive(Frame const& frame) { frame_ = frame; }
    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(Sky);
        Frame::Port const* const drone = frame_.Find("drone");
        if (drone == nullptr || drone->values.size() < 5)
        {
            canvas.Text("drone: waiting for a frame", 24.F, 24.F, 22.F, Text);
            return;
        }
        float const x = drone->values[0], z = drone->values[1], side = drone->values[2], lift = drone->values[3];
        float const wind = drone->values[4];

        // The room, 10 metres by 10, and the target in its middle.
        float const room = std::min(canvas.Width(), canvas.Height()) - 110.F;
        float const left = (canvas.Width() - room) / 2.F, top = 70.F, metre = room / 10.F;
        canvas.Rectangle(left, top, room, room, false, Wall);
        canvas.Circle(left + 5.F * metre, top + 5.F * metre, 0.5F * metre, false, Target);

        // The drone, with a flame for each force that the AI asks for.
        float const px = left + (x + 5.F) * metre, py = top + (10.F - z) * metre;
        canvas.Triangle(px - 7.F, py + 6.F, px, py + 6.F + 2.2F * lift, px + 7.F, py + 6.F, Thrust);
        float const edge = side > 0.F ? px - 20.F : px + 20.F;
        canvas.Line(edge, py, edge - 5.F * side, py, 5.F, Thrust);
        canvas.Rectangle(px - 20.F, py - 6.F, 40.F, 12.F, true, Body);
        canvas.Line(px - 30.F, py - 9.F, px - 10.F, py - 9.F, 3.F, Text);
        canvas.Line(px + 10.F, py - 9.F, px + 30.F, py - 9.F, 3.F, Text);

        char text[96];
        std::snprintf(text, sizeof(text), "wind %+.1f m/s2      distance %.2f m", wind, std::hypot(x, z - 5.F));
        canvas.Text(text, left, 24.F, 22.F, Text);
    }

private:
    Frame frame_;
};

} // namespace

PPOKIT_COMPONENTS(DroneWatch)
PPOKIT_VIEWS(DroneView)
```

`DroneWatch` sends the five numbers to the Viewer. You only change the name `drone` and the number 5 there. `DroneView::Render` draws the last frame received with simple functions: `Rectangle`, `Circle`, `Line`, `Triangle` and `Text`. It is the only function to rewrite for your simulation. The complete list of drawing functions is in [Display the simulation](../../api.html#view).

## 10. Raise the difficulty level by level

When a task is too hard, the AI never meets success and learns nothing. The answer is to begin with an easy version, then make it harder. PPOStudio calls this a curriculum: a list of levels, and for each one the rule that moves on to the next.

For the drone, the difficulty is the wind. This is `curriculum.json`:

```json
{
  "schema": "ppokit.curriculum/1",
  "id": "drone-wind",
  "stages": [
    {
      "name": "calm",
      "payload": { "wind": 0.0 },
      "promotion": { "source": "episode", "metric": "held", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "breeze",
      "payload": { "wind": 1.5 },
      "promotion": { "source": "episode", "metric": "held", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "storm",
      "payload": { "wind": 3.5 },
      "promotion": { "source": "evaluation", "suite": "drone_validation", "metric": "held.rate", "threshold": 0.95 }
    }
  ]
}
```

| In this file | What it means |
|---|---|
| `name` | the name of the level, shown during training |
| `payload` | what the level sets. PPOStudio does not read this block: it gives it to your code |
| `"source": "episode"` | the level is passed when 80% of the last 100 flights succeed. A flight succeeds when the measure `held` is 1 |
| `"source": "evaluation"` | the level is passed when the evaluation `drone_validation` reaches `held.rate` 0.95. It is the safest rule for the last level |

Your code receives the `payload` in `ApplyCurriculumStage` and applies it to the next flight:

```cpp
void ApplyCurriculumStage(std::string const& name, std::string const& payload)
{
    double const wind = nlohmann::json::parse(payload).value("wind", 1.5);
    if (wind < 0.0 || wind > 4.0) throw std::invalid_argument("stage " + name + ": wind must be between 0 and 4");
    drone_.windLimit = wind;
}
```

In `task.json`, the block `scenario` declares this setting with its limits. Studio can then show it and refuse an impossible value.

### Switch the levels on

In the project as delivered, the levels are off so that step 1 stays simple. These three lines of `project.json` declare them:

```json
"externalCurriculum": "curriculum.json",
"externalCurriculumProgress": "checkpoints/curriculum-status.json",
"curriculumEnabled": false
```

Replace `false` with `true`, then train from zero up to the last level:

```sh
ppokit-run train --project . --fresh --until-curriculum
```

```text
Curriculum stage 1/3 'calm'.
Training 'drone' until the curriculum completes.
...
evaluation 'drone_validation' at update 20: 64 episodes, passed, new BEST  [held.rate 1 ok]
curriculum: Maintained: 53/56 successes; validation requires 80% over 100 episodes.
...
curriculum: Promoted after 100 eligible episodes at or above 80% success.
...
curriculum: Promoted after 100 eligible episodes at or above 80% success.
...
evaluation 'drone_validation' at update 30: 64 episodes, not passed  [held.rate 0.8125 not met]
curriculum: Maintained after independent evaluation: drone_validation: held.rate=0.8125, required=0.95.
...
evaluation 'drone_validation' at update 40: 64 episodes, passed, new BEST  [held.rate 0.984375 ok]
curriculum: Promoted by independent evaluation: drone_validation: held.rate=0.984375, required=0.95.
The curriculum ended the training at update 40, checkpoint saved.
```

The drone passes `calm`, then `breeze`, then holds in `storm` at update 40. During training, the evaluation is played in the current level. After training, an evaluation chooses no level by itself: name the one you want.

```sh
ppokit-run eval --project . --suite drone_confirmation --curriculum-stage storm
```

```text
evaluation 'drone_confirmation' at update 40: 128 episodes, passed  [held.rate 0.992188 ok]
```

In Studio, all of this is in **Environment → Curriculum**. The box **Use a curriculum** switches the levels on, each level shows its rule and the value of the wind, and **Train** stops when the last level is passed.

![The Curriculum page of Studio: the box Use a curriculum, the three levels calm, breeze and storm, and the setting of the first one](../images/connect/studio-curriculum.png)

![Studio at the end: Curriculum completed, the three levels are passed at update 40](../images/connect/studio-levels.png)

### Useful options

| Option of `ppokit-run train` | What it does |
|---|---|
| `--until-curriculum` | trains until the last level is passed |
| `--curriculum-stage NAME` | starts at this level. With `eval` and `play`, plays this level |
| `--no-curriculum` | trains without the levels this time |
| `--restart-curriculum` | resumes after a change of `curriculum.json`, and keeps the AI already trained |

Without `--restart-curriculum`, a resumed training after a change stops with this message:

```text
ppokit-run: PPOKit curriculum: saved state belongs to another curriculum plan. Run again with --restart-curriculum to keep the trained agent.
```

### Do you need levels?

Not always, and this drone shows it. Trained directly in the strong wind, without `calm` or `breeze`, it succeeds too: at update 50 instead of 40. Levels become necessary when the final task almost never gives a reward at the start, for example a narrow door to go through. Begin without them, and add them if the AI does not learn.

Every field of `curriculum.json` is described in [Project files](../reference/project-files.md#curriculumjson).

For the rest of the tutorial, put `false` back in `project.json`, or untick **Use a curriculum** in Studio, and run the training of step 1 again:

```sh
ppokit-run train --project . --fresh --updates 100
```

## 11. Put the AI in your program

Once trained, the AI becomes a plain C file. Your program no longer needs PPOStudio, or any library:

```sh
ppokit-run export --project . --output agent.h
```

`agent.h` holds the network and its computations. This is `fly.cpp`, an ordinary program that uses the starting simulation:

```cpp
// Your own program: the drone flown by the trained AI. PPOStudio is no longer needed.
#include "drone.hpp"

#define POLICY_IMPLEMENTATION
#include "agent.h"

#include <algorithm>
#include <cstdio>

int main()
{
    Drone drone(12345);
    int held = 0;
    for (int flight = 0; flight < 1000; ++flight)
    {
        drone.Restart();
        policy_state memory;
        policy_reset(&memory); // at the start of each flight
        while (!drone.Crashed() && drone.time < 10.0)
        {
            // The same observation and the same conversion as in environment.cpp.
            float const observation[POLICY_OBSERVATION_SIZE] = {
                static_cast<float>(drone.x / 5.0), static_cast<float>((drone.z - 5.0) / 5.0),
                static_cast<float>(drone.vx / 5.0), static_cast<float>(drone.vz / 5.0)};
            float action[POLICY_ACTION_SIZE];
            if (policy_act(&memory, observation, action) != POLICY_OK) return 1;
            double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
            double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
            drone.Advance(side, lift);
        }
        if (!drone.Crashed() && drone.Distance() < 0.5) ++held;
    }
    std::printf("On the target at the end: %d flights out of 1000\n", held);
}
```

Three rules to follow:

- write `#define POLICY_IMPLEMENTATION` in **one** source file only;
- compute the observation **exactly** as in `environment.cpp`, with the same divisions;
- convert the action in the same way, at the same simulation rate.

`CMakeLists.txt` builds this program as soon as `agent.h` exists. So run the two CMake commands again, then the program:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
./fly
```

On Windows, type `.\fly.exe` on the last line. The program prints:

```text
On the target at the end: 1000 flights out of 1000
```

The drone reaches the target in all 1,000 flights, without PPOStudio. For a microcontroller or a program in C, read [Export and ship your agent](../guides/ship-your-agent.md).

## 12. Move on to your simulation

The shortest way: let Studio write the files with your names. [Start from an empty project](empty-project.md), then connect your simulation in its `environment.cpp`, as in [step 5](#5-write-environmentcpp).

To keep the display and the levels of the drone, start from its folder instead. Copy the folder `drone` and delete `build`, `checkpoints` and `agent.h` from the copy. Then go in this order, and check each step before the next one:

1. Replace `drone` with the name of your project in every file. Use lowercase letters, digits and `_`.
2. Replace `drone.hpp` with your simulation and add your files to `CMakeLists.txt`.
3. Write your observations, actions, rewards and metrics in `task.json`.
4. Adapt `Reset`, `Step`, `Observe` and `EpisodeMetrics`. Update the numbers of the `static_assert` line: the build stops if a size does not match `task.json`.
5. Put the name of your observation group in `network.json` and your measure in the two files of `eval`.
6. Build, then make the three checks of [step 7](#7-check-before-you-train) again: `ppokit-run eval --teacher --project .` for the actions, `ppokit-run play --teacher --project . --episodes 3` for the rewards and a few printed steps for the observations.
7. Train for 20 updates. If `mean return` goes up, continue.
8. Then adapt `world`, `Show` and `Render` to see your simulation.

To go faster at first, remove the display and the levels: delete `visualiser.cpp`, `curriculum.json`, the blocks `world` and `scenario` of `task.json`, the blocks `components` and `observers` of `network.json`, the three curriculum lines of `project.json` and the library `drone_visualiser` in `CMakeLists.txt`. Then put 0 as the last size of `PPOKIT_ENVIRONMENT`.

Begin with an easy version of your problem: a start close to the goal, no obstacle, one progress reward. Add difficulty once the AI succeeds.

### If the AI does not learn

| What you see | What to check |
|---|---|
| `mean return` does not move | Does the AI ever meet a reward? Add a progress reward, such as `Closer`. |
| `mean return` goes up, but the evaluation fails | The AI earns points without reaching the goal. Compare your rewards and your measure. |
| The AI succeeds at first, then the score drops | Read [Training stability](../guides/training-stability.md). |
| `non-finite observation` | An observation is infinite or invalid, often because of a division by zero. |
| `compiled task contract differs from task.json` | `task.json` has changed since the build: build again. |
| `the task has no categorical action` | The output block of `network.json` does not match the type of action of `task.json`. |

The other causes are in [My agent does not learn](../guides/why-not-learning.md).

## The tools you have just used

| Tool | What it does | In this tutorial |
|---|---|---|
| `ppokit-run train` | trains the AI | steps 1, 8 and 10 |
| `ppokit-run eval` | evaluates the AI, or your rule with `--teacher` | steps 1, 7, 9 and 10 |
| `ppokit-run play` | lets the AI play, live with `--realtime` | step 9 |
| `ppokit-run report` | writes the report `checkpoints/report.html` | step 8 |
| `ppokit-run export` | writes the AI as a C file | step 11 |
| `ppokit-studio` | does all of this with buttons, and shows the network | steps 8 and 10 |
| `ppokit-viewer` | displays the simulation, live or as a replay | step 9 |

Every command and its options are in [Commands](../reference/cli.md).

## What next?

| You want to | Read |
|---|---|
| declare a choice, a button or a list of objects | [What your DLL must provide](../reference/your-library.md) |
| train several agents together | [Train a team](../../api.html#team) |
| choose between PPO, DQN and SAC | [Which algorithm?](../guides/algorithms.md) |
| let the AI copy your rule before you train it | [Copy a controller](copy-a-controller.md) |

All the commands of this page were run with SDK 2.5.2 on Linux, and the screenshots come from Studio 2.11.1. Nothing was tried on Windows.

---

[All the documentation](../README.md)

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
