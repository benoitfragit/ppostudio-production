# Architecture

[Documentation](../README.md) › Reference

What the pieces of PPOStudio are, how they talk to each other, and where your code goes. For developers who connect a program or extend PPOStudio. It describes version 2.1.

- [The whole picture](#the-whole-picture)
- [Entry points](#entry-points)
- [Three ways to connect a program](#three-ways-to-connect-a-program)
- [A training, step by step](#a-training-step-by-step)
- [The files of a training](#the-files-of-a-training)
- [Where to plug your code](#where-to-plug-your-code)
- [Good to know](#good-to-know)

## The whole picture

![Studio edits your project and starts ppokit-run. ppokit-run exchanges observations and actions with your program and with the learning engine, sends frames to the viewer, writes the checkpoints and exports the agent as one C file.](../../architecture/whole-en.svg)

Blue is yours, yellow is our programs, violet is the learning engine, green is what a training produces.

Three choices explain the rest:

1. **The project folder is the contract.** Studio and the command line read and write the same files: use either, or both.
2. **Your program and the networks do not know each other.** `ppokit-run` passes arrays of numbers between them, and `task.json` says
   what each number means.
3. **The network is built when the training starts**, from `network.json`. Changing it needs no compiler.

## Entry points

| Program | What it is for |
|---|---|
| `ppokit-studio` | the application: design the network, train, follow, compare |
| `ppokit-run` | the same from a terminal: `train`, `eval`, `play`, `report`, `export` and [the other commands](cli.md) |
| `ppokit-viewer` | shows a simulation live, or plays a replay |
| `ppokit-new` | writes a new project that already trains ([templates](templates.md)) |
| `ppokit-artifact` | says what a checkpoint holds, and whether it fits a project |

For a program in C++, the entry point is the [CMake package](cmake-package.md): `find_package(PPOStudio CONFIG REQUIRED)`.

## Three ways to connect a program

![A C++ class is loaded as a library by ppokit-run. A Python file runs in its own process beside ppokit-run. A program with its own loop calls the learning engine directly. The engine is the same in the three cases.](../../architecture/ways-en.svg)

| You have | You write | Who runs the loop | Start with |
|---|---|---|---|
| a C++ game or simulator that can run without its window | a class with `Reset` and `Step`, exported by `PPOKIT_ENVIRONMENT` | `ppokit-run` | [Write your own project](../tutorials/write-your-own-game.md) |
| a game or simulator in Python | `game.py` with a function `make()` (Gymnasium, or PettingZoo for a team) | `ppokit-run` | [Flappy Bird, in Python](../tutorials/python-games.md) |
| a C++ program that must keep its loop | calls to `Act` and `Learn` of `ppokit::host::Agent` | your program | [Bring your own loop](../tutorials/your-own-loop.md) |

The third way trains one agent in one simulation, without curriculum nor exams. It writes the same files, so Studio follows it too.

## A training, step by step

![Prepare: read the project, load the simulation, build the network. Then again and again: act, learn, write a point on the curves and sometimes a save, and now and then hold an exam whose best agent becomes BEST.](../../architecture/loop-en.svg)

- **Act.** The network receives the observations and chooses the actions; the simulation answers with the next observations and the rewards.
- **Learn.** When enough steps are played, PPO or DQN (one agent), or MAPPO (a team) updates the network.
  [PPO step by step](../tutorials/ppo-step-by-step.md) follows one update number by number.
- **Write.** Each update adds one line to the journal, and Studio draws it. A save replaces all its files, or none.
- **Exam.** A suite in the folder `eval/` fixes the episodes and the marks to reach. The best agent that passes becomes BEST, even if the training
  gets worse afterwards.

Pause, Stop and the reward weights travel from Studio to the training on your computer only.

## The files of a training

Everything is in `checkpoints/`, beside your project:

| File | Holds |
|---|---|
| `latest.ppokit` | all that is needed to continue the training |
| `policy.ppokit` | the agent alone, as it is now |
| `best/` | the best agent that passed the exam |
| `metrics.jsonl` | the journal, one line of JSON per update: easy to read from your own tools |
| `history/` | the agents kept along the way, with `--history-every` |

`ppokit-run export` turns an agent into one C file without dependency: see [Ship your agent](../guides/ship-your-agent.md).

## Where to plug your code

| To add | Use | What to know |
|---|---|---|
| a game or a simulator | one of the three ways above | |
| a drawing of the simulation | `view/sdk.hpp` | the training does not wait for it |
| a layer to the network | `network.json`, or the Network page of Studio | [every block](blocks.md), without compiling |
| a computation of your own in the network | [a component library](blocks.md#component-dlls), with `component/sdk.hpp` | it cannot keep a memory, and `export` refuses it |
| your own learning engine | a library that answers `network/network_abi.h`, named in [`project.json`](project-files.md) | no X-ray nor `export` for its agents |

Libraries loaded by PPOStudio go through C interfaces with a version number, so a library built for another version is refused
with a message. [The C++ interface](cpp-api.md) lists the headers.

## Good to know

- **It computes on the CPU.** No graphics card is needed, nor used for the learning.
- **Three algorithms: PPO, MAPPO and, since version 2.2, DQN.** Another one, such as SAC, needs your own learning engine.
- **More threads change the speed, not the result**: see [Performance](../guides/performance.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
