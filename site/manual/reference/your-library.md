# What your DLL must provide

[Documentation](../README.md) › Reference

Your simulation is a C++ library: a `.dll` file on Windows, a `.so` file on Linux. PPOStudio loads it, plays it thousands of times and trains the AI. This page says everything the library must hold, and how to declare the observations, the actions and the rewards. It describes version 2.5.2.

You write two files:

| File | Its role |
|---|---|
| `task.json` | It gives a **name** and an **order** to each number exchanged with the AI. |
| `environment.cpp` | It **computes** these numbers, in the same order. |

Your C++ class needs five functions, and one last line exports it:

| To provide | When PPOStudio calls it | What you write in it |
|---|---|---|
| the constructor `(project, seed)` | once per simulation | Keep the random seed `seed`. |
| `Reset` | at the start of each episode | Put everything back at the start, then write the first observation. |
| `Step` | at each step | Read the action, move forward one step, write the rewards and the observation, then say whether the episode is over. |
| `SetWeights` and `Weights` | at startup, and when you change a weight in Studio | Receive and return the weights of the rewards. Copy these two lines as they are. |
| `PPOKIT_ENVIRONMENT(...)` | when the library is loaded | Give the name of the class and the sizes. |

Everything else is [optional](#optional-functions). You do not write the training, the neural network or the loop that calls `Step`.

An **episode** is one complete game, from start to end. A **step** is one instant of that game: the AI acts once.

## The example of this page

A small rover drives inside a square and must collect three crystals. It needs the drill for a red crystal and the magnet for a blue one. This example uses the three types of action.

[Download the complete project (rover.zip)](../../api/rover.zip), extract it and open a terminal in the folder `rover`. The SDK must be [installed](../../api.html#install) in the folder `ppostudio` of your home folder. The commands are the same on Linux and Windows:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-run train --project . --updates 40
ppokit-run eval --project . --suite rover_confirmation
```

The last command makes the AI play 256 games it has never seen:

```text
evaluation 'rover_confirmation' at update 40: 256 episodes, passed  [all_collected.rate 1 ok]
```

`all_collected.rate 1` means that the rover collected the three crystals in every game. We got this result with SDK 2.5.2 on Linux, after 12 seconds of training.

## Declare the observations

The observations are the numbers the AI receives at each step. In `task.json`, you sort them into groups:

```json
"observation": {
  "rover": { "fields": ["x", "y", "battery"] },
  "nearest": { "fields": ["nearest_dx", "nearest_dy", "nearest_blue"] },
  "crystals": {
    "set": { "capacity": 3, "fields": ["dx", "dy", "blue", "present"], "mask": "present" }
  }
}
```

In C++, the groups follow each other in **a single array**, in the order of the file:

| Place in the array | Contents |
|---|---|
| `observation[0]` to `[2]` | group `rover`: `x`, `y`, `battery` |
| `observation[3]` to `[5]` | group `nearest`: the nearest crystal |
| `observation[6]` to `[17]` | group `crystals`: 3 lines of 4 numbers |

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(x_);
    observation[1] = static_cast<float>(y_);
    observation[2] = static_cast<float>(battery_);
    Crystal const* const nearest = Nearest();
    observation[3] = nearest != nullptr ? static_cast<float>(nearest->x - x_) : 0.0F;
    observation[4] = nearest != nullptr ? static_cast<float>(nearest->y - y_) : 0.0F;
    observation[5] = nearest != nullptr && nearest->blue ? 1.0F : 0.0F;
    for (std::size_t i = 0; i < crystals_.size(); ++i)
    {
        Crystal const& crystal = crystals_[i];
        float* const line = observation + 6 + 4 * i;
        line[0] = crystal.present ? static_cast<float>(crystal.x - x_) : 0.0F;
        line[1] = crystal.present ? static_cast<float>(crystal.y - y_) : 0.0F;
        line[2] = crystal.present && crystal.blue ? 1.0F : 0.0F;
        line[3] = crystal.present ? 1.0F : 0.0F; // 0: this line is empty, the network ignores it
    }
}
```

`Observe` is a function of your own: `Reset` and `Step` both call it.

### The three ways to write a group

| You have | You write | Numbers to fill |
|---|---|---|
| a few values, each with a name | `{ "fields": ["x", "y"] }` | one per name |
| many values of the same kind, such as a lidar or an image | `{ "size": 64 }` | 64 |
| objects whose number changes, such as enemies | `{ "set": { "capacity": 3, "fields": [...], "mask": "present" } }` | `capacity` × the number of fields |

A `set` always has `capacity` lines. When an object is missing, set its line to 0, including the field named by `mask`: the network then ignores this line.

### Bring the numbers to the right scale

The AI learns badly when one value is 0.01 and another 5,000. Bring each number roughly between -1 and 1, in your code:

| Value | What you write |
|---|---|
| a position between 0 and 800 pixels | `x / 400 - 1` |
| a speed that rarely exceeds 30 m/s | `speed / 30` |
| an angle in radians | two numbers: `sin(angle)` and `cos(angle)`, because an angle jumps from π to -π |
| yes or no | `1` or `0` |
| the position of an object | the difference with yours: `object - me` |

You can also let PPOStudio do it with [`"normalize"`](../guides/training-stability.md#observation-normalization), without a rebuild.

**The AI only knows these numbers.** If you could not win by reading them, neither can the AI.

### Write by name instead of by number

The build makes a file `rover_layout.hpp` from `task.json`. It holds every size and every name. You can therefore replace a number with a name, and a typing mistake stops the build:

```cpp
using Seen = Layout::Observation::Rover;
observation[Seen::Offset + static_cast<std::size_t>(Seen::Feature::Battery)] = static_cast<float>(battery_);
```

If you keep the numbers, add this line at the top of the file. It stops the build when `task.json` changes and your code does not follow:

```cpp
static_assert(Layout::Observation::Size == 18 && Layout::Action::Size == 4 && Layout::Reward::Count == 4);
```

## Declare the actions

The actions are the numbers the AI gives you at each step. There are three types:

| The AI must | `"head"` | What you receive |
|---|---|---|
| set an amount: a steering wheel, a thrust | `gaussian` | a decimal number |
| press a button or not | `bernoulli` | 0 or 1 |
| choose one item in a list | `categorical` | the number of the choice, from 0 |

The rover uses all three:

```json
"actions": {
  "drive": { "head": "gaussian", "names": ["right", "up"], "bounds": [-1, 1], "map": "clip" },
  "turbo": { "head": "bernoulli", "names": ["turbo"] },
  "tool": { "head": "categorical", "names": ["tool"], "categories": 3 }
}
```

In `Step`, the actions arrive in a single array, in the same order. A choice in a list takes **a single place**, however many items there are:

```cpp
double const right = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
double const up = std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
bool const turbo = action[2] > 0.5F && battery_ > 0.0;
int const tool = static_cast<int>(action[3]); // 0: none, 1: drill, 2: magnet
```

**Always limit a `gaussian` action yourself**, with `std::clamp`. With `"map": "clip"` or `"none"`, the value you receive can go past `bounds`, because the AI tries values around its choice. With `"map": "tanh"`, the value you receive is already within the bounds.

For a real unit, write it in `bounds`, for example `"bounds": [0, 12]` for a voltage, or keep `[-1, 1]` and convert in your code: `6 + 6 * push`. With PPO, prefer the second way. At first, the AI tries values close to 0: with `[0, 12]`, it would only explore the bottom of the range.

### The network must have the same output

In `network.json`, each group of actions has an output block **with the same name**, linked to the end of the actor. You can also draw it on the **Network** page of Studio.

| `"head"` in `task.json` | Block in `network.json` |
|---|---|
| `gaussian` | `"drive": { "type": "gaussian_head" }` |
| `bernoulli` | `"turbo": { "type": "bernoulli_head" }` |
| `categorical` | `"tool": { "type": "categorical_head" }` |

### Forbid an action at times

- **An item of the list is impossible now.** Add an observation group with one number per item, 1 when it is allowed and 0 otherwise, then name this group in the action: `"categories": 3, "mask": "allowed"`. The AI never takes a forbidden item. Always leave at least one item allowed.
- **A command is useless now.** Add `"active": { "turbo": { "when": "battery", "above": 0 } }`. When the battery is empty, you receive 0 and the AI learns nothing from this command.

## Declare the rewards

A reward tells the AI whether what it just did was good. In `task.json`, you give it a name and a weight:

```json
"rewards": {
  "Collected": { "label": "Crystal collected", "weight": 1.0 },
  "Mistake": { "label": "Wrong tool on a crystal", "weight": 1.0 },
  "Closer": { "label": "Closer to the nearest crystal", "weight": 1.0 },
  "Time": { "label": "Time passing", "weight": 1.0 }
}
```

The formula is in `Step`. Write **every** reward at **every** step, even when it is 0, and multiply each one by its weight:

```cpp
rewards[0] = weights_[0] * (collected ? 1.0 : 0.0);
rewards[1] = weights_[1] * (mistake ? -0.2 : 0.0);
rewards[2] = weights_[2] * 0.5 * (before - after);
rewards[3] = weights_[3] * -0.01;
```

The AI looks for the largest total. PPOStudio adds them up itself.

The weights arrive through these two functions, which you copy without any change:

```cpp
void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }
```

### Choose good rewards

1. **Reward the goal**, here each crystal collected. It is the strongest one.
2. **Reward the way**, here getting closer. Without it, the AI must find a crystal by chance before it learns anything. Give the difference between two steps (`before - after`), not the distance: going back then costs as much as going forward earns, and the AI gains nothing by circling.
3. **Charge a little for time**, so that it does not linger.
4. **Keep the numbers small**, between -1 and 1 at each step.

At the end of the training, check what really counted:

```sh
ppokit-run rewards --project .
```

```text
  channel                 weight   step mean      |step|   share
  Collected                    1     0.06931     0.06931     62%
  Mistake                      1   -0.002301    0.002301    2.1%
  Closer                       1     0.02502     0.03038     27%
  Time                         1       -0.01        0.01    8.9%
```

If a secondary reward takes almost all of the `share`, lower its weight.

## Say whether the episode is over

`Step` ends with one of these three answers:

| Answer | When | For the rover |
|---|---|---|
| `StepEnd::Running` | The episode goes on. | Some crystals are left. |
| `StepEnd::Terminated` | The episode is really over, won **or** lost. | Every crystal is collected. |
| `StepEnd::Truncated` | You stop because time is out. | 200 steps have been played. |

```cpp
if (Nearest() == nullptr) return StepEnd::Terminated;
return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
```

Do not mix up the last two. `Terminated` tells the AI that there is nothing left to earn afterwards. If you use it for a time limit, the AI believes that its position was bad.

**Always set a time limit.** Without one, an episode may never end.

At the end of an episode, still write the last observation. PPOStudio then calls `Reset` itself.

## Measure success

The reward is for learning, not for judging. To know whether the AI succeeds, add metrics. They are optional, but without them you cannot ask for “95% success”.

```json
"metrics": {
  "all_collected": { "kind": "flag", "label": "Every crystal collected" },
  "mistakes": { "kind": "number", "label": "Wrong tools used" }
}
```

```cpp
static constexpr std::size_t MetricCount = 2;     // "metrics" of task.json
```

```cpp
void EpisodeMetrics(double* metrics) const
{
    metrics[0] = Nearest() == nullptr ? 1.0 : 0.0;
    metrics[1] = static_cast<double>(mistakes_);
}
```

| Kind | Value | Name in an evaluation |
|---|---|---|
| `flag` | 1 for yes, 0 for no | `all_collected.rate`, the share of the episodes that succeeded |
| `number` | a number | `mistakes.mean`, the average |

You then set the limit on the **Evaluation** page of Studio, or in a file of `eval/`: `"gates": { "all_collected.rate": ">= 0.95" }`. An evaluation is never code.

## Export the class

The last line of the file, outside the class, makes the library:

```cpp
PPOKIT_ENVIRONMENT(Rover, "rover", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, 0)
```

| Value | Meaning |
|---|---|
| `Rover` | your class |
| `"rover"` | the `name` of `task.json`, exactly |
| `Layout::...` | the sizes, which `rover_layout.hpp` already knows |
| `0` | the size of `world`, the numbers used only for display; 0 if you display nothing |

## The complete file

You can start from this file and replace the rover with your simulation.

**environment.cpp**

```cpp
// The rover: it drives on a square, and collects each crystal with the right tool.
#include "rover_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <filesystem>
#include <random>

using Layout = rover::TaskLayout;
using ppokit::runtime::StepEnd;

// The sizes of the arrays filled below. If task.json changes and this file does not, the build stops here.
static_assert(Layout::Observation::Size == 18 && Layout::Action::Size == 4 && Layout::Reward::Count == 4);

class Rover final
{
public:
    static constexpr std::size_t MetricCount = 2;     // "metrics" of task.json
    static constexpr bool ParallelInstances = true;   // no global variable: several rovers may run at once

    Rover(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : random_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }

    // Starts an episode and writes the first observation.
    void Reset(float* observation, float* /*world*/)
    {
        x_ = Between(-1.0, 1.0);
        y_ = Between(-1.0, 1.0);
        battery_ = 1.0;
        steps_ = 0;
        for (Crystal& crystal : crystals_)
        {
            crystal.x = Between(-1.0, 1.0);
            crystal.y = Between(-1.0, 1.0);
            crystal.blue = Between(0.0, 1.0) < 0.5;
            crystal.present = true;
        }
        mistakes_ = 0;
        Observe(observation);
    }

    // Plays one step.
    StepEnd Step(float const* action, float* observation, float* /*world*/, double* rewards)
    {
        // 1. Read the action, in the order of "actions": drive (2 values), turbo, tool.
        double const right = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
        double const up = std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
        bool const turbo = action[2] > 0.5F && battery_ > 0.0;
        int const tool = static_cast<int>(action[3]); // 0: none, 1: drill, 2: magnet

        // 2. Move the world: the tool first, on the nearest crystal, then the wheels.
        bool collected = false;
        bool mistake = false;
        Crystal* const crystal = Nearest();
        if (crystal != nullptr && tool != 0 && Distance(*crystal) < Reach)
        {
            collected = tool == (crystal->blue ? 2 : 1); // the magnet for a blue one, the drill for a red one
            mistake = !collected;
            crystal->present = !collected;
        }
        double const before = NearestDistance();
        double const speed = turbo ? 0.12 : 0.06;
        x_ = std::clamp(x_ + speed * right, -1.0, 1.0);
        y_ = std::clamp(y_ + speed * up, -1.0, 1.0);
        if (turbo) battery_ = std::max(0.0, battery_ - 0.05);
        double const after = NearestDistance();
        ++steps_;
        mistakes_ += mistake ? 1 : 0;

        // 3. Give the rewards, in the order of "rewards", each one times its weight.
        rewards[0] = weights_[0] * (collected ? 1.0 : 0.0);
        rewards[1] = weights_[1] * (mistake ? -0.2 : 0.0);
        rewards[2] = weights_[2] * 0.5 * (before - after);
        rewards[3] = weights_[3] * -0.01;

        // 4. Write what the agent sees now.
        Observe(observation);

        // 5. Say whether the episode is over.
        if (Nearest() == nullptr) return StepEnd::Terminated;
        return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
    }

    // The measures of the episode that just ended, in the order of "metrics".
    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = Nearest() == nullptr ? 1.0 : 0.0;
        metrics[1] = static_cast<double>(mistakes_);
    }

    // The weights of the rewards: PPOStudio reads and changes them.
    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }

private:
    struct Crystal
    {
        double x = 0.0;
        double y = 0.0;
        bool blue = false;
        bool present = false;
    };

    static constexpr double Reach = 0.15;
    static constexpr int StepLimit = 200;

    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    double Distance(Crystal const& crystal) const { return std::hypot(crystal.x - x_, crystal.y - y_); }

    // The nearest crystal still there, or null.
    Crystal const* Nearest() const
    {
        Crystal const* nearest = nullptr;
        for (Crystal const& crystal : crystals_)
        {
            if (crystal.present && (nearest == nullptr || Distance(crystal) < Distance(*nearest))) nearest = &crystal;
        }
        return nearest;
    }
    Crystal* Nearest() { return const_cast<Crystal*>(static_cast<Rover const&>(*this).Nearest()); }

    double NearestDistance() const { return Nearest() == nullptr ? 0.0 : Distance(*Nearest()); }

    // What the agent sees, in the order of "observation": rover (3 values), nearest (3), crystals (3 lines of 4).
    void Observe(float* observation) const
    {
        observation[0] = static_cast<float>(x_);
        observation[1] = static_cast<float>(y_);
        observation[2] = static_cast<float>(battery_);
        Crystal const* const nearest = Nearest();
        observation[3] = nearest != nullptr ? static_cast<float>(nearest->x - x_) : 0.0F;
        observation[4] = nearest != nullptr ? static_cast<float>(nearest->y - y_) : 0.0F;
        observation[5] = nearest != nullptr && nearest->blue ? 1.0F : 0.0F;
        for (std::size_t i = 0; i < crystals_.size(); ++i)
        {
            Crystal const& crystal = crystals_[i];
            float* const line = observation + 6 + 4 * i;
            line[0] = crystal.present ? static_cast<float>(crystal.x - x_) : 0.0F;
            line[1] = crystal.present ? static_cast<float>(crystal.y - y_) : 0.0F;
            line[2] = crystal.present && crystal.blue ? 1.0F : 0.0F;
            line[3] = crystal.present ? 1.0F : 0.0F; // 0: this line is empty, the network ignores it
        }
    }

    std::mt19937 random_;
    std::array<double, Layout::Reward::Count> weights_;
    std::array<Crystal, 3> crystals_;
    double x_ = 0.0;
    double y_ = 0.0;
    double battery_ = 1.0;
    int steps_ = 0;
    int mistakes_ = 0;
};

// The task has no "world" (nothing to draw), so the last size is 0.
PPOKIT_ENVIRONMENT(Rover, "rover", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, 0)
```

**task.json**

```json
{
  "schema": "ppokit.task/1",
  "name": "rover",
  "namespace": "rover",
  "observation": {
    "rover": { "fields": ["x", "y", "battery"] },
    "nearest": { "fields": ["nearest_dx", "nearest_dy", "nearest_blue"] },
    "crystals": {
      "set": { "capacity": 3, "fields": ["dx", "dy", "blue", "present"], "mask": "present" }
    }
  },
  "actions": {
    "drive": { "head": "gaussian", "names": ["right", "up"], "bounds": [-1, 1], "map": "clip" },
    "turbo": { "head": "bernoulli", "names": ["turbo"] },
    "tool": { "head": "categorical", "names": ["tool"], "categories": 3 }
  },
  "rewards": {
    "Collected": { "label": "Crystal collected", "weight": 1.0 },
    "Mistake": { "label": "Wrong tool on a crystal", "weight": 1.0 },
    "Closer": { "label": "Closer to the nearest crystal", "weight": 1.0 },
    "Time": { "label": "Time passing", "weight": 1.0 }
  },
  "metrics": {
    "all_collected": { "kind": "flag", "label": "Every crystal collected" },
    "mistakes": { "kind": "number", "label": "Wrong tools used" }
  }
}
```

**CMakeLists.txt**

```cmake
# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# The rover, built against an installed PPOStudio:
#   cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH=<where PPOStudio is installed>
#   cmake --build build --config Release
cmake_minimum_required(VERSION 3.21)
project(Rover LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game: a library that ppokit-run loads. It knows nothing about PPO.
add_library(rover_environment SHARED environment.cpp)
target_link_libraries(rover_environment PRIVATE PPOKit::Core)
set_target_properties(rover_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
# Writes rover_layout.hpp from task.json, again whenever task.json changes.
ppokit_bind_task_contract(TARGET rover_environment TASK task.json HEADER rover_layout.hpp)

# ppokit-run and Studio look for the libraries beside project.json.
add_custom_target(rover_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different "$<TARGET_FILE:rover_environment>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS rover_environment
    COMMENT "Copying the libraries beside project.json"
    VERBATIM)
```

The other files of the project (`project.json`, `network.json`, `training.json` and `eval/`) are in [rover.zip](../../api/rover.zip). [Project files](project-files.md) describes each of their settings.

## What needs a rebuild

| You change | Where | Rebuild? | Start the training again? |
|---|---|---|---|
| the **weight** of a reward | Studio, **Environment → Rewards**, or **Progress** during the training | no | no |
| the network | Studio, **Network** | no | yes |
| the training settings | Studio, **Training → Settings** | no | no, except to change the algorithm |
| the conditions of an evaluation | Studio, **Evaluation** | no | no |
| the difficulty levels | Studio, **Environment → Curriculum** | no | no: Studio goes on from the level it had reached; on the command line, add `--restart-curriculum` |
| `normalize` of an observation group | `task.json` | no | yes |
| a `label` or a `unit` | `task.json` | no | no |
| the **formula** of an observation or a reward, the rules | `environment.cpp` | **yes** | advised: the AI learned the former rules |
| adding, removing, renaming or moving an observation, an action or a reward | `task.json` **and** `environment.cpp` | **yes** | yes |
| the bounds, the type or the `mask` of an action | `task.json`, and `environment.cpp` if needed | **yes** | yes |
| adding or removing a metric | `task.json` **and** `environment.cpp` | **yes** | no |

- **Rebuild**: `cmake --build build --config Release`. Close the training and the game window first, because Windows refuses to replace a library in use.
- **Start the training again**: in Studio, **Launch settings**, then **Start** on **Start from scratch**. On the command line: `ppokit-run train --fresh --project .`. The former training is kept in `checkpoints/archive/`.

**The weights on the command line.** Studio takes the weights of `task.json`. `ppokit-run train` takes the ones compiled in the library. After changing `task.json` by hand, rebuild and start again, or give the weights in a file, for example `{"Closer": 2.0}`, with `--reward-weights weights.json`.

## Optional functions

PPOStudio detects by itself the functions your class has. Copy the declaration exactly: with another signature, the function is ignored without a message.

| You want | Add to the class |
|---|---|
| metrics for the evaluations | `static constexpr std::size_t MetricCount = 2;` and `void EpisodeMetrics(double* metrics) const` |
| several simulations in parallel | `static constexpr bool ParallelInstances = true;` |
| difficulty levels | `void ApplyCurriculumStage(std::string const& name, std::string const& payload)` |
| to choose the start of each evaluation episode | `void ResetEvaluation(std::uint32_t seed, std::uint32_t episode, std::uint32_t episodes, float* observation, float* world)` |
| a rule or a controller that the AI can [imitate](../tutorials/copy-a-controller.md) | `void Teacher(float* action)` |
| to know whether the AI is learning or only playing | `void SetLearning(bool learning)` |
| to get your own counters back when a training resumes | `std::string TrainingState() const` and `void RestoreTrainingState(std::string const& state)` |

**`ParallelInstances`**: only write this line if your objects share nothing, no global variable and no common engine. Without it, the simulations move forward one after the other. Their number is `environments` in `training.json`.

**`ApplyCurriculumStage`** receives the text `payload` of the level, written in `curriculum.json`. PPOStudio does not read this text: it is up to you to apply it at the next `Reset`. To choose the number of crystals with `{ "crystals": 1 }`:

```cpp
void ApplyCurriculumStage(std::string const& name, std::string const& payload)
{
    int const count = nlohmann::json::parse(payload).value("crystals", 3);
    if (count < 1 || count > 3) throw std::invalid_argument("stage " + name + ": crystals must be 1, 2 or 3");
    crystalCount_ = count;
}
```

Add `#include <nlohmann/json.hpp>`, which comes with the SDK. Only add levels if the AI fails without them: the rover, for example, learns faster without.

The levels themselves are written in `curriculum.json`, or in Studio on the page **Environment → Curriculum**. Each level gives its `payload` and the rule that moves on to the next:

| Rule (`source`) | The level is passed when | Fields |
|---|---|---|
| `episode` | a share of the last episodes succeeds | `metric` (a yes or no measure of `task.json`), `window` (number of episodes), `threshold` (between 0 and 1) |
| `evaluation` | an evaluation reaches a score | `suite`, `metric` (for example `held.rate`), `threshold` |
| `updates` | a number of updates has passed | `updates` |

A change of level waits for the end of the current episode. The tutorial [Connect your simulation](../tutorials/connect-your-simulation.md#10-raise-the-difficulty-level-by-level) goes through a complete example with three wind levels, the commands and their results. Every field is described in [Project files](project-files.md#curriculumjson).

**`Teacher`** writes the action your rule would choose. `ppokit-run eval --project . --teacher` scores it like an AI, which also checks that the game can be won:

```cpp
void Teacher(float* action)
{
    Crystal const* const target = Nearest();
    if (target == nullptr) return;
    action[0] = static_cast<float>(std::clamp((target->x - x_) / 0.06, -1.0, 1.0));
    action[1] = static_cast<float>(std::clamp((target->y - y_) / 0.06, -1.0, 1.0));
    action[2] = 0.0F;
    action[3] = Distance(*target) < Reach ? (target->blue ? 2.0F : 1.0F) : 0.0F;
}
```

## Display the simulation

Training displays nothing, which makes it fast. To watch the AI, declare in `task.json` a group `world` with the numbers to draw, fill the array `world` in `Reset` and `Step`, and write a second small library that draws. The AI never sees `world`. The array can be null: test `world != nullptr` before writing in it. The tutorial [Connect your simulation](../tutorials/connect-your-simulation.md#9-watch-the-drone-fly) shows the four places to write, with a complete `visualiser.cpp` file and the commands of the Viewer. [Write your own project](../tutorials/write-your-own-game.md) starts from another example that displays a picture.

## Several agents

For a team, add `"agents": { "min": 2, "max": 2 }` to `task.json` and `static constexpr std::size_t Agents = 2;` to the class. Three things change:

- **The arrays hold one line per agent.** The observation of agent `i` starts at `observations + i * Layout::Observation::Size`. The same goes for the actions, the rewards and `world`.
- **You say who is present**, with `available[i] = 1`, or 0 for an absent agent.
- **You add up the rewards** of each agent, in `rewards[i]`.

```cpp
void Reset(float* observations, std::uint8_t* available, float* world);
StepEnd Step(float const* actions, float* observations, std::uint8_t* available, float* world,
    double* rewards, double* rewardChannels);
```

`ResetEvaluation` also receives `std::uint8_t* available`, just before `world`. The tutorial [Create a team game](../tutorials/from-scratch-team.md) builds a complete project.

## In which order everything is called

```text
constructor(project, seed)
SetLearning, ApplyCurriculumStage            if your class has them
Weights, then SetWeights if the weights have changed
Reset                                        first observation
    Step, Step, Step...                      until Terminated or Truncated
EpisodeMetrics                               if you have metrics
Reset                                        next episode
```

- An evaluation creates a new simulation for each seed, then calls `ResetEvaluation` if the class has it, `Reset` otherwise.
- One object is never used by two threads at the same time.
- The arrays belong to PPOStudio. Write in them during the call and do not keep their address.
- The same seed must always give the same episodes. So use neither `rand()` nor the time.

## Your questions

**I already have a simulation. Must I rewrite it?** No. The class calls your code: `Reset` puts it back at the start, `Step` gives it the action, moves it forward, then reads its state. Link your library with `target_link_libraries` in `CMakeLists.txt`.

**My program must keep its own loop.** Then use the `Agent` class, described in [Use your own loop](../tutorials/your-own-loop.md). You have no DLL to write.

**I prefer Python.** You can, with nothing to build: see [Flappy Bird in Python](../tutorials/python-games.md).

**How long does a step last?** You decide, in `Step`. Keep the same duration in the final program. If your engine makes 100 steps per second and 10 decisions are enough, move the engine forward 10 steps in each `Step`.

**Must I simulate in real time?** No, on the contrary: go as fast as possible, without `sleep`.

**Can I read a file?** Yes. The constructor receives the folder of the project: `project / "map.json"`.

**What if something goes wrong?** Throw an exception, for example `throw std::runtime_error("map.json is missing")`. The training stops and shows your message.

**Where does PPOStudio look for the library?** Beside `project.json`, under the name written in `"libraries"`. The `CMakeLists.txt` of the example copies it there.

## Error messages

| Message | What to do |
|---|---|
| `compiled task contract differs from task.json` | `task.json` has changed: rebuild. |
| `do not have the same sizes or agents: rebuild the libraries` | Rebuild. If the message comes back, `MetricCount` or the size of `world` does not match `task.json`, or the name given to `PPOKIT_ENVIRONMENT` is not the one of the file. |
| `the task has no categorical action` | The output block of `network.json` is not of the type of the action. |
| `non-finite observation` | An observation is NaN or infinite, often because of a division by zero. |
| `non-finite reward, value or log-probability` | Most often, a reward is NaN or infinite. |
| `environment step: ...` | Your code threw an exception; its message follows. |
| `task.json changed its shapes or names` | The former AI no longer fits: start the training again. |
| `an episode exceeded ... steps` | `Step` never returns `Terminated` or `Truncated`: add a time limit. |
| No message, but absurd results | You may be writing outside an array: count the places, or add the `static_assert` above. |

The training runs but the AI makes no progress? See [My agent does not learn](../guides/why-not-learning.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
