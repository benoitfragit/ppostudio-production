# Hold the levels of four tanks: machines and SAC

[Documentation](../README.md) › Tutorials

Two pumps fill four tanks. Two water levels must stay where you ask, and you change your mind every eight minutes or so. The AI
sets the power of the two pumps.

![Tank 3 and tank 4 above, tank 1 and tank 2 below. Pump 1 sends 20 % of its water to tank 1 and 80 % to tank 4, above tank 2. Pump 2 sends 20 % to tank 2 and 80 % to tank 3, above tank 1.](../images/four-tanks/process.svg)

Look at the pipes: they cross. Pump 1 is on the left, but most of its water goes to the right. It first falls into tank 4, which drains
slowly into tank 2. So what you do shows up late, and in the wrong place first.

On this page you train the AI, then you compare it with a **PID**, the classical controller of factories. You do not write the
simulation: its files are in the SDK. Allow 30 minutes. The training itself takes about two.

| Step | You will |
|---|---|
| [1](#1-the-problem) | understand what the AI sees, does and wins |
| [2](#2-get-the-example-and-build-it) | build the simulation |
| [3](#3-open-it-in-studio) | open it in Studio |
| [4](#4-why-sac-here) | know when to choose the SAC algorithm |
| [5](#5-look-at-the-network) | see a critic that reads the action |
| [6](#6-train) | train |
| [7](#7-read-the-curves) | tell a good training from a bad one |
| [8](#8-watch-it-work) | watch the pumps at work |
| [9](#9-the-exam-against-a-pid) | compare the AI with a PID |
| [10](#10-put-it-in-a-small-computer) | export it in C, with its test |
| [11](#11-change-something-yourself) | make your own experiment |
| [12](#12-what-these-figures-do-not-show) | know the limits of the results |

**You need**, once:

- **the C++ SDK of PPOStudio**, version 2.4 or later, not the application alone: [download it](../../downloads.html?product=sdk) and put it in the folder `ppostudio` of your
  home folder. Version 2.3 refuses this project;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

A graphics card is not needed: everything runs on the processor.

In **each new terminal**, first type the line that lets it find the programs of PPOStudio. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows, open **Developer PowerShell for VS 2022** from the Start menu (it also finds `cmake`), then type:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Check that it works: `ppokit-run --help` must print the list of its commands.

## 1. The problem

The level you ask for is called the **set point**. Tank 1 has one, tank 2 has another. In an
**episode**, which is one run of 33 simulated minutes, each takes four values, one after the other.

**What the AI sees.** Twelve numbers: the four measured levels, the two set points, the two errors, the sum of each error over time, and
the present voltage of each pump.

**What it does.** Every 15 seconds, it chooses two voltages, from 0 to 10 volts. These are amounts, not choices in a list.

**What it wins.** It loses points when the two lower levels are away from their set points. It also loses a few when a voltage jumps,
and some when a tank spills. The best possible score is zero.

Two things make it harder, as in a workshop:

- the level sensors are noisy: a reading is often 3 mm wrong;
- the pumps wear out during the episode, and nobody tells the AI.

This is why it sees the sum of the errors. A small error that never goes away makes this sum grow: it is the sign that a pump is weaker than before.

## 2. Get the example and build it

Copy the example into your home folder, then build it:

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/tanks" tanks
cd tanks
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

On Windows, the same lines work in Developer PowerShell.

**You should see** two new libraries beside `project.json`: the simulation (`tanks_environment`) and its picture (`tanks_visualiser`). The
last lines of the build also name `pi_controller`: it is the opponent, for step 9.

## 3. Open it in Studio

```sh
ppokit-studio .
```


Click **Training**, then **Settings**.

![The Training page: SAC is chosen on the first line](../images/four-tanks/training.png)

**You should see** `SAC` on the first line. An amber line would appear above if two values did not work together.

## 4. Why SAC here

An **algorithm** is the method the AI learns with. PPOStudio uses **PPO** unless you say otherwise. This project chooses **SAC**, new in version 2.4.

PPO learns from what it has just done, then throws it away. SAC keeps its past decisions in a **replay memory** and learns
from each one many times. SAC also gets a small bonus for trying different actions, so it does not settle too early on a poor habit.

This suits a slow machine. With one decision every 15 seconds, a real plant makes only 5,760 decisions a day. You do not want to waste them.

| Your project | Choose |
|---|---|
| amounts to set (a voltage, a valve, a speed), and each try is slow or dear | **SAC** |
| amounts to set, and a fast simulation | **PPO** |
| one choice in a list, and each try is slow | [**DQN**](sort-parts.md#5-dqn-learn-from-the-past) |
| a team | **MAPPO**, the PPO of teams |

**Be careful: SAC is not simply better.** Our tanks are simulated, and a simulated step costs almost nothing. If you let PPO play twenty times more
decisions, it ends better than SAC. Step 12 gives the figures.

The settings are in `training.json`. The main ones:

| Setting | Here | Meaning |
|---|---|---|
| `random_steps` | 3200 | the first decisions are drawn at random, to fill the memory |
| `rollout_steps` | 1600 | new decisions added to the memory at each update |
| `gradient_steps` | 400 | lessons per update, on decisions drawn from the memory |
| `replay_steps` | 200000 | how many past decisions are kept |
| `gamma` | 0.95 | how far ahead it looks: a point won 20 decisions later counts about one third |

## 5. Look at the network

Click **Network**, then **Critic**.

![The critic in Studio: the block "pumps", which is the action, joins the twelve values of the plant](../images/four-tanks/critic.png)

There are two networks:

- the **actor** decides: twelve numbers come in, two voltages come out;
- the **critic** gives a mark to the decisions during the training. It is not used afterwards.

With PPO, the critic only sees the situation. With SAC, it also reads the **action**: this is the block `pumps`, at the bottom left. Its question is
"in this situation, how good are *these two voltages*?". The actor then changes its voltages towards the ones that get a better mark.

In `network.json`, this is one line:

```json
"pumps": { "type": "input", "from": "action.pumps" },
```

SAC needs one more thing, in `task.json`:

```json
"pumps": { "head": "gaussian", "names": ["pump1", "pump2"], "bounds": [-1, 1], "map": "tanh" }
```

**tanh** is a curve shaped like a soft S. It turns any number into a number between -1 and 1, without a sharp stop at the ends. The simulation then turns -1 into 0
volts and 1 into 10 volts.

In your own project, you do not have to remember this. When you choose SAC on the **Training** page, Studio lists what is missing, each with a **Fix** button.

## 6. Train

Press **Train** at the top of Studio: the training stops by itself at 100 updates. Or type, in the folder of the project:

```sh
ppokit-run train --project . --updates 100 --history-every 10
```

It takes about two minutes on one core. Ours took four, because the computer was busy with other work. Every 10 updates, the AI takes an exam on 40 episodes that are never used to learn.

**You should see** a new line at each update, and `evaluation` every 10 updates. The result of each exam is in Studio, on the page **Evaluation**. The figure to follow is the **level error**: how far the two lower levels are from their set points, on average. Here is the training of the
pictures of this page, made once:

| Update | Level error in the exam |
|---|---|
| 10 | 0.95 cm |
| 20 | 0.94 cm |
| 30 | 0.92 cm |
| 40 | 0.88 cm |
| 60 | 0.83 cm |
| 80 | 0.83 cm |
| 90 | 0.86 cm |
| 100 | 0.81 cm |

Most of the way is done in ten updates. The rest is slower, and one exam can be a little worse than the one before: look at update 90. These 40
episodes are easier than the 200 of the final exam, so compare them only with each other.

`new BEST` in the terminal means that this version is the best so far: it is kept. The last one is not always the best, so PPOStudio remembers both.

Your numbers may be a little different.

## 7. Read the curves

Open **Training**, then **Progress**.

![The Progress page at the end of the training](../images/four-tanks/progress.png)

**The first curve is the score of an episode.** It is negative, because the AI can only lose points. It must climb towards zero, fast at first, then slowly. Zero is
out of reach: after each new set point, the water needs time to move.

**The table below says where the points are lost.** "Lower levels away from their set points" must be by far the longest bar. "Tanks that spill" must be at zero.

Three signs of a bad training:

| You see | Try |
|---|---|
| the curve climbs, then falls and stays down | half the learning rate (**Training**, then **Settings**, “Learning rate”) |
| the curve stays flat from the start | check the rewards and what the AI sees, before the settings |
| it is good in training and bad in the exam | more varied episodes |

[My agent does not learn](../guides/why-not-learning.md) goes further.

## 8. Watch it work

```sh
ppokit-run eval --project . --suite tanks_validation --best --replay
ppokit-viewer --view tanks_visualiser --replay checkpoints/evaluation_tanks_validation.ppkr --replay-rate 10
```

![The four tanks on the left, and the level of tanks 1 and 2 beside their set points on the right](../images/four-tanks/tanks.gif)

On the left, the yellow dashes are the set points. On the right, the blue line is the level and the yellow one is the set point.

**You should see** the blue line join the yellow one after each jump, then stay on it. Sometimes it first goes a little the wrong way: this is
the effect of the crossed pipes. Under each pump you read its voltage, and its health, which the AI does not know. **Space** pauses, the left and right arrows move by one decision.

## 9. The exam against a PID

A **PID** is the controller of most factories. It looks at the error, at how long it has lasted, and at how fast it moves, then corrects the pump.
No learning, three settings for each loop, and decades of good service. An AI that does not beat it is of no use here.

The final exam has 200 episodes that were never used before:

```sh
ppokit-run eval --project . --suite tanks_confirmation --best
```

**You should see** `level_error_cm.mean` around 0.86, and `passed`: the limit written in the exam is 0.93 cm.

Now the opponent. This program tunes the classical controllers with thousands of tries, then gives them the same 200 episodes:

```sh
./build/pi_controller .
```

On Windows: `.\build\Release\pi_controller.exe .` It takes about one minute.

These are our results. Each AI was trained five times, from five different starts, with 160,000 decisions each time:

| Controller | Level error (cm) | Five trainings | Spills | Energy (Wh) |
|---|---|---|---|---|
| **SAC** | **0.861** | 0.842 to 0.894 | 0 | 115.5 to 117.5 |
| PPO | 0.903 | 0.889 to 0.917 | 0 | 119.0 to 135.3 |
| PID that knows the plant | 0.935 | | 0 | 113.5 |
| PI that knows the plant | 0.990 | | 0 | 111.5 |
| PI | 0.996 | | 0 | 111.6 |

A **PI** is a PID that ignores how fast the error moves. "Knows the plant" means that the controller also has the equations of the tanks, and starts from the voltages that should
hold the level.

**How to read this table.** The five SAC trainings all beat the PID on average. The gain is real, but small: less than one millimetre. And SAC uses a little more
energy, because no reward asks it to save any.

## 10. Put it in a small computer

A trained actor is only multiplications and additions. PPOStudio writes it as one C file, without any library:

```sh
ppokit-run export --project . --output tanks.h
```

Build its test program, then run it. On Linux:

```sh
cc -std=c99 -O2 tanks_test.c -o tanks_test -lm
./tanks_test
```

On Windows:

```powershell
cl /O2 tanks_test.c
.\tanks_test
```

The export also writes `tanks_test.c`. It plays recorded situations through the C code and compares each decision with the original network.

**You should see** a line that starts with `OK`. Ours was:

```
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

The two refusals are wanted: when a sensor gives no number, the code must refuse to decide. `tanks_report.md` gives the memory it needs: here about 74 KB of
constants.

[Ship your agent](../guides/ship-your-agent.md) explains how to call it in your own program. Give it these twelve numbers, in this order, computed
as in `Observe()` of `environment.cpp` (levels and set points in meters):

| Numbers | Computation |
|---|---|
| 1 to 4, levels of tanks 1 to 4 | (level - 0.15) / 0.15 |
| 5 and 6, set points of tanks 1 and 2 | (set point - 0.15) / 0.15 |
| 7 and 8, errors | (set point - level) / 0.05, between -3 and 3 |
| 9 and 10, sums of the errors | at each decision, add (set point - level) × 15; between -3 and 3, starting at 0 |
| 11 and 12, present voltages | volts / 5 - 1 |

In return, each voltage is 5 × (action + 1) volts.

**On a real machine, keep a safety that does not depend on the AI**: a level switch that stops the pumps before a tank spills, for example.

## 11. Change something yourself

Work on a copy, so that you can always come back:

```sh
cmake -E copy_directory . ../tanks_calm
```

**Calmer pumps.** Pumps do not like to change speed all the time. Let us make the jumps ten times dearer. In the folder `tanks_calm`, create the file `calm.json` with
one line:

```json
{ "Smoothness": 0.5 }
```

`Smoothness` is the name of this reward in `task.json`, where its weight is 0.05. Train the copy from zero with `--fresh`, then give it the same exam:

```sh
cd ../tanks_calm
ppokit-run train --project . --updates 100 --history-every 10 --fresh --reward-weights calm.json
ppokit-run eval --project . --suite tanks_confirmation --best
```

We made this training once, with the same seed as the first one:

| | First training | Calmer pumps |
|---|---|---|
| Level error, final exam | 0.86 cm | 0.90 cm |
| Pump energy, final exam | 116.8 Wh | 114.7 Wh |
| Mean jump of a voltage, end of the training | 1.2 V | 0.7 V |

The pumps are calmer, and the levels are held a little less closely. This is the choice of the engineer, not of the AI: the rewards say what matters to you.

Other ideas, one at a time:

| Change | Question |
|---|---|
| `gamma` at 0.8 in `training.json` | what happens when it no longer looks far ahead? |
| `gradient_steps` at 100 | what do fewer lessons cost? |
| `seed` at 2 | how much of the result is luck? |

Always start with the last one. If two seeds differ more than your two settings, you have learned nothing yet.

## 12. What these figures do not show

- **When tries cost nothing, PPO ends better.** With 3.3 million decisions, one every 5 seconds, PPO reached 0.81 to 0.83 cm. SAC is for machines where decisions are slow or dear.
- **This is a simplified simulation, not a digital twin.** A digital twin is a model adjusted on one real installation. Ours follows the equations of a textbook process, with
  invented noise and wear. Nothing here says how the AI behaves on tanks with other dimensions.
- **The training needs a simulation.** 160,000 decisions of 15 seconds are about four weeks of a real plant, and the first ones are random. Learn in a simulation first.
- **The match is not perfectly equal.** The AI reads the four levels. Each loop of the PID reads only its own. More advanced controllers, which also read everything, were not
  tried. They could well do better than all of these.
- **More tries went to the settings of SAC** than to those of PPO. The PPO of the table also has smaller layers.

For your own machine: [Write your own project](write-your-own-game.md) if PPOStudio can run your simulation, [Keep your own loop](your-own-loop.md) if your program must stay in charge. Start from the tanks example.

Next: [Copy a controller, then do better](copy-a-controller.md) starts from the PID of this page. [Project files](../reference/project-files.md) describes every file you opened, and [Sort parts from a video](sort-parts.md) shows DQN, the algorithm for choices in a list.
