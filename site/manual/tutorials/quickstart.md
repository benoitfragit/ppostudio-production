# Quickstart: train Pong from a terminal

[Documentation](../README.md) › Tutorials

Five steps, from an empty folder to an agent that wins every test game. The training takes about 2 seconds. You do not write any code.

![Left: the untrained paddle stays in a corner and misses. Right: the trained one returns every ball](../images/first-agent/before-after.gif)

You prefer buttons? [Your first agent, in pictures](first-agent.md) does the same in the Studio.

**You need**, once:

- **the C++ SDK of PPOStudio**, not the application alone: [download it](../../downloads.html?product=sdk) and put it in the folder `ppostudio` of your
  home folder;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

Then allow about 10 minutes.

In **each new terminal**, first type the line that lets it find the programs of PPOStudio. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows, open **Developer PowerShell for VS 2022** from the Start menu (it also finds `cmake`), then type:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Check that it works: `ppokit-run --help` must print the list of its commands.

| Step | Command | You will |
|---|---|---|
| [1](#1-create-your-own-pong-project-and-build-its-task) | `ppokit-new` | create a project and build its game |
| [2](#2-train) | `ppokit-run train` | train the agent |
| [3](#3-check-it-on-seeds-it-never-met) | `ppokit-run eval` | check it on games it never met |
| [4](#4-watch-how-it-learned) | `ppokit-run timeline` | go back in time and watch it learn |
| [5](#5-read-the-report) | `ppokit-run report` | read the report of the training |

## 1. Create your own Pong project and build its task

A project is a folder. Its task is a small C++ library, built once, in that folder. Did you already make a `mypong` in
the Studio? Use another name here, such as `mypong2`, in every line. If the first line says that
the folder `agents` exists, go on: that is fine.

```sh
mkdir "$HOME/agents"
cd "$HOME/agents"
ppokit-new mypong --template pong
cd "mypong"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

`ppokit-new` prints the last three lines with your own folders, then the line of step 2: copy
them. The build ends with `Built target mypong_libraries` (or a line about this target on Windows). It copies `mypong_environment`, `mypong_visualiser` and `ppokit_graph_network`
beside `project.json`. The commands are the same in PowerShell.

## 2. Train

```sh
ppokit-run train --project . --updates 800 --until-passed mypong_validation --history-every 10
```

```
Training environment seed 2, checkpoint every 10.
Training 'mypong' up to update 800.
update 1/800  episodes 8  mean return -0.75  explained variance 0.0416107
...
evaluation 'mypong_validation' at update 140: 32 episodes, not passed  [success.rate 0.3125 not met]
...
evaluation 'mypong_validation' at update 150: 32 episodes, passed, new BEST  [success.rate 1 ok]
Suite 'mypong_validation' passed at update 150, checkpoint saved.
Next:
  evaluate it:  ppokit-run eval --project . --suite mypong_confirmation
  watch it:     ppokit-run eval --replay --xray --project . --suite mypong_validation
                ppokit-viewer --view mypong_visualiser --replay checkpoints/evaluation_mypong_validation.ppkr
```

That took 2 seconds on the machine that wrote this page. Your updates may be other ones: another processor rounds differently. What must be the
same is the line `Suite 'mypong_validation' passed`.

| In these lines | Meaning |
|---|---|
| `update` | one learning step: the agent plays 512 steps, then corrects itself |
| `episodes` | the games that ended during this update |
| `mean return` | the points of one game, on average: -1 for a ball missed at once, 5 for five balls returned, a perfect game |
| `explained variance` | how well the training guesses the points to come: 1 is perfect, 0 is no better than always answering the average |
| `evaluation` | every 10 updates, an exam of 32 games that are not used to learn. `success.rate 0.3125` means that 31 % were won |
| `seed` | the number that sets the dice: the same seed gives the same games |

`--until-passed` stops as soon
as the validation suite passes. `new BEST`: the project keeps its best agent in
`checkpoints/best/`. `--history-every 10` keeps a snapshot of the policy (the way the agent plays) every
10 updates, for step 4. The lines after `Next:` are ready to copy: the first one is step 3.

## 3. Check it on seeds it never met

```sh
ppokit-run eval --project . --suite mypong_confirmation
```

```
...
evaluation 'mypong_confirmation' at update 150: 64 episodes, passed  [success.rate 1 ok]
```

It plays 64 other games. `passed` and `success.rate 1`: it won them all, so it did not only learn the games of the first exam.

## 4. Watch how it learned

```sh
ppokit-run timeline --xray --project . --suite mypong_validation
```

```
Timeline of 'mypong_validation': 16 snapshots, 32 episodes each.
...
update 0: mean return -0.625, not passed
...
update 100: mean return 3.09375, not passed
...
update 150: mean return 5, passed
Timeline: ./checkpoints/timeline/mypong_validation/timeline.json
```

`timeline` makes each saved version of the agent play the same games, and records them in one file per version
(`.ppkr`). `--xray` also records what the agent saw and how sure it was, in a `.xray` file beside each one. Only the newest
version can show the score it expected: the message that says so is normal.

Open the first version and the last one in the viewer. The number in the name is the update: take the last file of your folder.

```sh
T=checkpoints/timeline/mypong_validation
ppokit-viewer --view mypong_visualiser \
  --replay $T/00000000.ppkr --replay-label "update 0" \
  --replay $T/00000150.ppkr --replay-label "update 150"
```

In PowerShell:

```powershell
$T = "checkpoints/timeline/mypong_validation"
ppokit-viewer --view mypong_visualiser --replay "$T/00000000.ppkr" --replay-label "update 0" --replay "$T/00000150.ppkr" --replay-label "update 150"
```

| Key | Effect |
|---|---|
| PageDown, PageUp | next and previous replay, at the same step |
| X | show or hide the Decision X-ray: probability of left, stay, right; what the agent observed; rewards |
| Space | pause and resume |
| Left, Right | one frame back or forward |
| Up, Down | double or halve the speed |
| Home | start again |

At update 0 the paddle drifts while the ball falls beside it. At update 150 it waits under
the ball. In `ppokit-studio`, **Training → Time machine** does the same with a slider.

## 5. Read the report

```sh
ppokit-run report --project .
```

It prints `./checkpoints/report.html`: one self-contained page with the verdict, the
health checks, every curve and what each one means. Open it in a browser: double-click the file, or type
`xdg-open checkpoints/report.html` on Linux, `start checkpoints\report.html` on Windows.

**A command fails?** [Troubleshooting](../guides/troubleshooting.md) has the messages, their cause and what to do.

## What next?

- [PPO step by step on Pong](ppo-step-by-step.md) explains what you just ran.
- [From scratch](from-scratch.md) writes a whole project, line by line.
- [Command line](../reference/cli.md) lists every command.

---

[All the documentation](../README.md) · [Your first agent](first-agent.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
