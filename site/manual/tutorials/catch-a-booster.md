# Catch a booster: one flight, one network

[Documentation](../README.md) › Tutorials

A booster falls flat from 900 metres, turns upright, brakes, and stops between the two arms of a tower. One neural network flies it all.
You will draw this network with the mouse, train it in less than a minute, and take it away as one C file.

![The booster falls flat, turns upright, brakes and stops between the arms of the tower](../images/booster/flight.gif)

[Fly it in your browser](../../booster.html) first, if you like: the page flies the very network of this tutorial, and lets you try to beat it.

You do not write the simulation: its files are ready, and step 2 explains the lines that matter. Allow 40 minutes. If you have never
trained an AI, do [From scratch](from-scratch.md) first.

| Step | You will |
|---|---|
| [1](#1-the-problem) | understand what the AI sees, does and wins |
| [2](#2-get-the-game-and-build-it) | build the game, and read its physics |
| [3](#3-open-it-in-studio) | open it in Studio, without a network |
| [4](#4-draw-the-network) | draw the actor and the critic |
| [5](#5-start-with-the-end) | see why the last metres come first |
| [6](#6-train) | train |
| [7](#7-read-the-curves) | understand a curve that draws teeth |
| [8](#8-watch-it-fly) | watch it fly in 3D |
| [9](#9-the-exam) | test it on 256 flights it has never seen |
| [10](#10-take-it-away-in-c) | export it in C, with its test |
| [11](#11-change-something-yourself) | make your own trial |
| [12](#12-what-this-does-not-show) | know the limits |

**You need**, once:

- **the C++ SDK of PPOStudio**, version 2.5 or later, not the application alone: [download it](../../downloads.html?product=sdk) and put it in the folder
  `ppostudio` of your home folder;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

You do not need a graphics card: everything runs on the processor.

In **each new terminal**, first type the line that lets it find the programs of PPOStudio. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows, open **Developer PowerShell for VS 2022** from the Start menu (it also finds `cmake`), and type:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

To check: `ppokit-run --help` must print the list of its commands.

## 1. The problem

**What the AI sees.** Eight numbers, in three groups:

| Group | Numbers |
|---|---|
| `position` | how far it is from the middle of the arms, and its height |
| `speed` | its sideways speed, and its vertical speed |
| `body` | its tilt, how fast it turns, its thrust, and the fuel that is left |

**What it does.** Five times a second, it makes two choices: the motor (off, half or full), and the way to turn (left, not at all, right).

**What it wins.** 8 points when the arms catch it. When they do not, it loses points, and more for a harder hit.

Three things make it hard:

- **the body falls slower flat than upright.** The air brakes it nine times better on its side. But the motor only helps once it is upright;
- **turning takes time.** From flat to upright takes three to four seconds, and more than 200 metres;
- **the wind pushes, and nobody tells the AI.** Each flight has its own, up to 8 m/s. The AI only sees that it drifts.

The arms are strict: less than 1.5 m from the middle, less than 2.5 m/s, less than 5 degrees.

## 2. Get the game and build it

[Download the project](../../examples/booster.zip), extract it in your home folder, and open a terminal in the folder `booster`. Then:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

On Windows, the same lines work in Developer PowerShell.

**You must see** two new libraries beside `project.json`: the game (`booster_environment`) and its picture (`booster_visualiser`), with the
extension `.so` on Linux and `.dll` on Windows.

Three pieces of `environment.cpp` are worth reading while it builds. The first turns the two choices of the AI into movements:

```cpp
double const motor = 0.95 * static_cast<double>(static_cast<int>(action[0])); // times its weight: 0, 0.95 or 1.9
double const steer = 18.0 * static_cast<double>(static_cast<int>(action[1]) - 1); // -18, 0 or 18 degrees/s2
for (int i = 0; i < 10 && height_ > 0.0; ++i)
{
    if (height_ > Ignition) // The long fall: the motor is locked and the flaps hold it flat.
    {
        Move(0.0, 0.8 * (std::copysign(90.0, tilt_) - tilt_) - 1.2 * tiltRate_);
    }
    else
    {
        Move(fuel_ > 0.0 ? motor : 0.0, steer);
    }
}
```

Above 550 m, the choices do nothing: the motor is locked, and the flaps hold the body flat. This rule makes the long fall. Below, the AI
is alone.

The second says what "caught" means:

```cpp
caught_ = arrived && std::abs(side_) <= 1.5 && std::abs(sideSpeed_) <= 1.5 && std::abs(speed_) <= 2.5
    && std::abs(tilt_) <= 5.0 && std::abs(tiltRate_) <= 6.0;
```

The third gives the points:

```cpp
rewards[0] = weights_[0] * (caught_ ? 8.0 : 0.0);
rewards[1] = weights_[1] * (over && !caught_ ? -2.0 - std::min(12.0, 0.5 * harm) : 0.0);
rewards[2] = weights_[2] * Path();
```

`Path()` gives small points at each step, for a good approach: lean towards the arms, and slow down as the ground gets closer. Without
them, the AI would have to fall between the arms by luck, once, before it could learn anything. They only guide the training: once
trained, the AI no longer sees any points.

## 3. Open it in Studio

The project comes with its network already drawn. Put it aside, since you will draw your own:

```sh
cmake -E rename network.json finished_network.json
ppokit-studio .
```

Click **Environment**. This page shows the game as the AI knows it, in four tabs: **Observations**, **Actions**, **Rewards** and **Curriculum**.

![The Rewards tab: three rewards, their weight and what they are worth from the start](../images/booster/task.png)

**You must see** eight numbers seen, two actions of three choices, and three rewards. In the menu, an amber dot beside **Network** says
that something is missing: the brain.

Studio keeps this terminal busy. Open a second one for the next commands, in the same folder, and type the line that sets `PATH` again.

## 4. Draw the network

PPO needs two networks. The **actor** flies. The **critic** is its coach: it guesses how many points are still to come, and is only used
during the training.

### The actor

Click **Network**. The page is blank.

![In Studio, the actor is built from an empty page: three inputs, a concat, an MLP and a categorical head](../images/booster/network-actor.gif)

1. Click **Add block**: the list of blocks opens on the right. If your screen is small, turn the mouse wheel to zoom out.
2. **What it sees.** Drag **Input** onto the page and double-click it. In **Name**, type `position`, then press Enter. In **Group**, choose
   `observation.position`. Click the arrow beside the title of these settings to come back to the list.
3. Do the same for `speed` (group `observation.speed`) and `body` (group `observation.body`).
4. **Put it together.** Drag **Concat** and name it `features`. Pull a wire from the dot at the right of `position` to the dot `in1` of
   `features`, then `speed` to `in2` and `body` to `in3`.
5. **Think.** Drag **MLP** and name it `trunk`. Set **Layers** to 2, **Width** to 64 and **Activation** to `relu`. Press Enter after each number. Wire
   `features` to `trunk`.
6. **Decide.** Drag **Categorical head** and name it `commands`. Wire `trunk` to `commands`.

One head is enough for both choices: it reads in `task.json` that there are two of them, of three possibilities each, and its output has 6 numbers.

`relu` is what each neuron does with its result: it keeps the positive numbers and replaces the others with zero. It is quick to compute.
`tanh`, the usual choice of PPOStudio, learns this flight too, but took about three times as long on our machine.

### The critic

Click **Critic**, at the top, and build the same network with one difference: the last block is **Value**, named `value`, instead of the
categorical head.

![The critic: the same blocks, and a Value block at the end](../images/booster/network-critic.gif)

Click **Save**. **You must see** "Ready to train" on the line at the bottom.

### The picture

The Viewer needs to receive the flight. This takes a third small network, the **observers**, which only watch. Open `network.json` in your
editor: your drawing is now text. Go to its end. Add a comma after the brace that closes `"critic"`, then these lines before the last brace:

```json
  "components": ["booster_visualiser"],
  "observers": {
    "nodes": {
      "flight": { "type": "input", "from": "world.flight" },
      "watch": { "type": "component:booster_watch@1", "config": { "port": 47000, "rate": 60 } }
    },
    "edges": [["flight", "watch.flight"]]
  }
```

Save the file. Studio reads it again a second later: click **Observers** to see the two blocks.

**Stuck?** `finished_network.json` is the whole network. Copy it over yours: `cmake -E copy finished_network.json network.json`.

## 5. Start with the end

A new network presses the controls at random. Dropped from 900 metres, it never gets near the arms, never wins the 8 points, and learns
nothing. So we start with the end. `curriculum.json`, the **curriculum**, holds four stages:

| Stage | The flight starts | What it teaches |
|---|---|---|
| `arms` | upright, 35 to 80 m above the arms | stop between them |
| `turn` | leaning, at about 220 m | stand up, then finish |
| `flip` | flat, at about 550 m | turn, brake, then finish |
| `fall` | flat, at 850 to 1,000 m | the whole flight |

The AI moves on when it is caught 80 times out of the last 100. To see the stages in Studio, open **Environment**, then **Curriculum**.

**It must not forget.** While it learns a stage, the earlier ones come back. In the stage `fall`, the rehearsal weights are 1 for `arms`, 1
for `flip` and 4 for `fall`: one update in three goes back to an earlier exercise.

## 6. Train

Press **Train** at the top of Studio: the training stops by itself at 300 updates. Or type, in the folder of the project:

```sh
ppokit-run train --project . --updates 300 --history-every 10
```

Ours took 18 seconds on four cores. Every 10 updates, the AI takes an exam of 64 flights that never serve the training.

**You must see** the four stages go by in the terminal, each announced by `Promoted`, then `new BEST` when an exam is the best so far. With the
network of step 4 and the same settings, the training repeats itself: on Linux, two trainings gave us the same numbers to the last digit. On another
system, yours may differ a little.

The settings are in `training.json`. These are the ones that matter here:

| Setting | Here | Meaning |
|---|---|---|
| `rollout_steps` | 4096 | decisions played between two updates |
| `epochs`, `minibatch` | 6, 128 | how many times it goes over them, and by how many at a time |
| `gamma` | 0.99 | how far ahead it looks. A flight lasts about 120 decisions: with 0.9, the end would count for nothing at the start |
| `entropy_coefficient` | 0.02 | a small bonus for trying different things |

## 7. Read the curves

Open **Training**, then **Progress**.

![The Progress page at the end of the training](../images/booster/progress.png)

**The first curve is the score of an episode. It climbs, then draws teeth.** This is normal here. It climbs during the first stage, falls
when a harder one starts, and climbs again. The teeth come from the rehearsals: one update plays short, easy flights that score high,
the next plays whole flights, which lose more small points on the way.

Studio may also write "Worth a look: policy change". It means that some updates wanted to change the AI faster than `target_kl` allows,
and were stopped early. This is a safety, not a failure: the exams tell you whether it learns.

To know whether it learns, give every saved version the same whole flight, 256 times. We did it for you:

| Update | Whole flights caught, out of 100 |
|---|---|
| 0 | 0 |
| 30 | 0 |
| 40 | 17 |
| 50 | 84 |
| 80 | 91 |
| 90 | 46 |
| 110 | 98 |
| 150 | 100 |
| 300 | 100 |

Two things to see. At update 50, it had not yet been trained on a whole flight: what it had learned from 550 m was enough for most of them.
And at update 90 it got worse, for a short while. This happens in many trainings. PPOStudio keeps the best version under the name **BEST**, so that a bad
moment costs nothing.

## 8. Watch it fly

```sh
ppokit-run eval --project . --suite booster_confirmation --best --replay
ppokit-viewer --view booster_visualiser --replay checkpoints/evaluation_booster_confirmation.ppkr
```

![The flip seen in the Viewer](../images/booster/viewer.jpg)

**Space** pauses, the left and right arrows move by one decision. Watch the fuel: falling flat costs nothing, so everything is played in the last 550 metres.

To see how it was at the start, open **Training** in Studio, then **Time machine**: click **Build timeline** and drag the slider.

## 9. The exam

The command of step 8 was also the final exam: 256 flights with starts and winds that were never used before.

**You must see** `caught.rate` near 0.99, and `passed`: the limit written in the exam is 0.95.

One training can be lucky. We did it eight times, with eight seeds, the number that sets the dice. Each time, between 98 and 100 flights out of 100 were caught.

## 10. Take it away in C

```sh
ppokit-run export --project . --output booster.h
```

Build and run its test. On Linux:

```sh
cc -std=c99 -O2 booster_test.c -o booster_test -lm
./booster_test
```

On Windows:

```powershell
cl /O2 booster_test.c
.\booster_test
```

**You must see** a line that starts with `OK`. Ours was:

```
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

The whole pilot takes about 20 KB. [The page that flies in your browser](../../booster.html) is made of this file: we compiled it for the web, and
wrote the physics again in JavaScript. It flies the 256 flights of the exam like the original, and a test checks it at each change of the site.

[Ship your agent](../guides/ship-your-agent.md) explains how to call it from your own program.

## 11. Change something yourself

Work on a copy, so that you can always come back, and train it from nothing with `--fresh`:

```sh
cmake -E copy_directory . ../booster_trial
cd ../booster_trial
cmake -E rm -rf build
ppokit-run train --project . --updates 300 --history-every 10 --fresh
ppokit-run eval --project . --suite booster_confirmation --best
```

One change at a time. After a change in `environment.cpp`, build again with the two `cmake` lines of step 2, before the training:

| Change | Question |
|---|---|
| `seed` to 2 in `training.json` | how much of the result is luck? Always start with this one |
| `Ignition` to 450 in `environment.cpp`, then build again | how late can it turn? |
| the wind to ±15 in `Start`, then build again | when does it stop coping with what it cannot see? |
| remove the stages `turn` and `flip` from `curriculum.json`, and from the rehearsal weights | what were they for? |

## 12. What this does not show

- **It is a game, not a model of a real vehicle.** Everything happens in one plane, the wind never changes during a flight, and the numbers were
  chosen to be fun. Nothing here can fly for real.
- **It always sees the truth.** Its position and its speed are exact. Real sensors make mistakes: to go further, add some noise to what it sees, as in
  [the four tanks](four-tanks.md).
- **The rule of 550 metres is ours.** Without it, the AI turns upright at once, as soon as it can: it is safer, and much less beautiful.

Next: [Write your own project](write-your-own-game.md) to start from your own idea, or [Give an AI a memory](storm-lstm.md) for a pilot that must remember
what it no longer sees.
