# Control several machines with one model

[Documentation](../README.md) › Tutorials

A Cessna lands at 34 m/s. An A-4, at 84 m/s. In FlightControl3D, **the same neural network** lands both of them, and four others. It never knows which one it flies.

![Six different aircraft land at the same time, flown by the same network](../images/one-model-several-vehicles/six-aircraft.gif)

This page shows what makes it possible, with the files of the example. The method also suits cars, drones, robots or pumps of different sizes. Allow 20 minutes to read it, then apply it to your project.

| Step | In Studio | You will |
|---|---|---|
| [1](#1-why-one-model) | | understand what a single model changes |
| [2](#2-give-the-value-and-its-limits) | **Environment** | give the network a value and its two limits |
| [3](#3-add-the-dynamic-range-block) | **Network** | add the **Dynamic range** block |
| [4](#4-make-the-controls-relative) | | give zero the same meaning for all the machines |
| [5](#5-mix-the-machines) | | change machine in every game |
| [6](#6-raise-the-difficulty) | **Training** | build a curriculum |
| [7](#7-evaluate-each-machine-separately) | **Evaluation** | ask for a threshold for each machine |
| [8](#8-in-your-project) | | adapt the method |

**You need** PPOStudio 2.12 or later: [download it](../../downloads.html). The game FlightControl3D does not come with the SDK. To practise, take your own project, or make one with [Start from an empty project](empty-project.md).

## 1. Why one model

The usual solution is to train one AI per machine. With six aircraft, that makes six trainings, six models to check and six files to ship. One more aircraft means starting all over again.

Here, a single training of **23 minutes** was enough for all six. We then flew this model from 600 starts it had never seen, 100 per aircraft:

| Aircraft | Approach speed | Successful landings out of 100 |
|---|---:|---:|
| Cessna 172 | 34 m/s | 100 |
| PC-7 | 49 m/s | 97 |
| T-37 | 54 m/s | 99 |
| T-6 | 56 m/s | 97 |
| OV-10 | 75 m/s | 99 |
| A-4 | 84 m/s | 100 |

In seven of the eight failures, the AI did not lower the landing gear.

## 2. Give the value and its limits

What should the aircraft do at 50 m/s? A Cessna goes too fast. An A-4 is already too slow to fly. **The number alone is not enough**: the network must also know the limits of the aircraft.

The game therefore gives it three numbers, in this order: the speed, the lowest speed and the highest speed. In `task.json`:

```json
"airspeed": {
  "fields": ["calibrated_airspeed", "minimum_airspeed", "maximum_airspeed"],
  "convention": "m/s"
}
```

Both limits come from the game, which knows the present aircraft. They also change during the flight: an aircraft that lowers its flaps can fly more slowly.

**In Studio**, open **Environment** and add a group of observations with three values: the measure, its minimum and its maximum. Your game writes them at every step, in the same unit. If you normalise this group, leave these three values out, otherwise they could no longer be compared.

## 3. Add the Dynamic range block

The **Dynamic range** block turns these three numbers into one: the place of the speed between its limits. −1 is the lowest speed, +1 the highest.

![On the left, the speed of each aircraft in m/s with its limits. On the right, the same speed between −1 and +1](../images/one-model-several-vehicles/relative-speed.gif)

*The last minute before the contact, for the six aircraft. On the left, the speeds in m/s are all different. On the right, what the network receives looks alike.*

**In Studio**, open **Network**:

1. Add an **Input** block and choose the group that holds your three values.
2. Add three **Select** blocks, one per value, and wire them to the input.
3. Add a **Dynamic range** block and wire all three to it: **Value**, **Minimum** and **Maximum**.
4. Set **Mode** to **Centered [−1, 1]**.
5. Wire its output to the **Concat** that joins your observations.
6. Do the same in the **Critic** tab.

![The network of the six aircraft in Studio, with the Dynamic range block](../images/one-model-several-vehicles/network.png)

In `network.json`, this gives:

```json
"speed":       { "type": "select", "indices": [0] },
"minimum":     { "type": "select", "indices": [1] },
"maximum":     { "type": "select", "indices": [2] },
"speed_range": { "type": "dynamic_range", "mode": "centered" }
```

Beyond a limit, the value goes past −1 or +1: the network sees by how much. The three modes and the possible errors are described in [Network blocks](../reference/blocks.md#dynamic-range).

Do not also give the speed in m/s to the network: it could use it to recognise the aircraft, instead of learning a rule that holds for all of them.

## 4. Make the controls relative

To fly straight, each aircraft needs a different position of the stick and the throttle. If the AI had to give these positions, the same output would make one aircraft climb and another descend.

The game therefore measures, for each aircraft, the controls of a steady descent. The AI only gives **the difference** from these controls:

```cpp
// The same output means "no change" for every aircraft.
controls.elevator = trim.elevator + action.elevator;
controls.throttle = trim.throttle + action.throttle * (action.throttle > 0 ? 1 - trim.throttle : trim.throttle);
```

Zero means "go on as now" for all six. It is also a good start: an untrained network gives values close to zero, and its first flights already descend towards the runway.

## 5. Mix the machines

In each new game, the game moves on to the next aircraft, from the beginning to the end of the training:

```cpp
void Reset()
{
    aircraft = (aircraft + 1) % AircraftCount;
    ...
}
```

A network that learned the aircraft one after the other would forget the first ones.

**Show every machine you want to control.** In a first trial, the T-37 and the OV-10 took no part in the training. The four other aircraft landed, but the T-37 touched the runway 1 to 4 m/s too fast, and the OV-10 flew beside the runway. Relative values pass most of the skill on to a new machine, but not all of it.

## 6. Raise the difficulty

A beginner AI cannot succeed from a start 14 km away: it crashes long before the runway and never discovers the reward. It therefore begins very close, and the start moves away from one level to the next. There are 13 of them, from the short straight line to the full circuit:

![The six aircraft, seen from above, start beside the runway, turn back and come to land](../images/one-model-several-vehicles/circuits.gif)

*A hard exercise: the aircraft starts beside the runway, in the wrong direction. All six succeed, each at its own pace. The film is 36 times faster than the flight.*

Two settings mattered here:

- **A level is earned**: the AI moves to the next one after 51 successful landings out of 60. Earlier levels keep coming back, so that they are not forgotten.
- **One start in the air out of five is drawn among all the levels**, even the hardest. Without this, the AI learned that the runway is always ahead, and then refused to fly away from it to make a circuit.

**In Studio**, follow [Build a curriculum](curriculum-in-studio.md) to make your levels with the mouse.

## 7. Evaluate each machine separately

A good average can hide a machine that always fails: with five aircraft at 100 % and one at 0 %, the average still reaches 83 %. The game therefore counts the successes of each aircraft, and the evaluation asks for a threshold for each one:

```json
"seeds": { "first": 900001, "count": 600 },
"gates": {
  "c172_stopped.rate": ">= 0.9",
  "t6_stopped.rate": ">= 0.9",
  "pc7_stopped.rate": ">= 0.9",
  "a4_stopped.rate": ">= 0.9",
  "t37_stopped.rate": ">= 0.9",
  "ov10_stopped.rate": ">= 0.9"
}
```

To get these numbers, declare one measure per machine under `metrics`, in `task.json`. The starts of this evaluation are never used for training.

## 8. In your project

| Your machines | The value and its limits | What zero means |
|---|---|---|
| cars | the speed, between 0 and what the car can hold in this bend | keep the same speed |
| drones of different weights | the tilt, between the two angles allowed | the thrust that holds the drone in the air |
| robot arms | the angle of each joint, between its two stops | keep the position |
| tanks and pumps | the level, between the minimum and the maximum of the tank | keep the present flow |

Start with **two very different machines**. If both succeed, add the others. If only one succeeds, first check that your values and your controls are really relative, then look at [Debug your AI](debug-your-ai.md).

**The limits of this example.** It is a game, without wind or failures, and the AI follows a direction given by the program. The results also depend on the random draw at the start: with other draws, the training can take longer.

Next: the [page of the example](../../flight.html) shows the films in large and the training, and [Network blocks](../reference/blocks.md) describes all the blocks.
