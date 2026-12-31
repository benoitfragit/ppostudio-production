# Start from an empty project

[Documentation](../README.md) › Tutorials

You have an idea for a game or a simulation, and no file yet. Studio asks you what the agent sees, what earns points and what it can do. Then it writes a C++ project that builds, with your names everywhere and an empty game for you to fill in. Since version 2.11.

![New project asks four questions: the name of the project, what the agent sees, what earns points, what the agent can do](../images/studio/new-project.gif)

The example is a ship that must land softly with one engine. Its rules take about ten lines.

| Step | What you do |
|---|---|
| [1](#1-answer-four-questions) | answer four questions |
| [2](#2-look-at-the-files) | look at the files |
| [3](#3-write-the-game) | write the game |
| [4](#4-build-it-and-check-it) | build it and check it |
| [5](#5-train-it) | train it |
| [6](#6-make-it-yours) | make it yours |

You need to know simple C++, and nothing about machine learning. You also need [the C++ SDK of PPOStudio](../../downloads.html?product=sdk) in the folder `ppostudio` of your home folder, CMake and a C++ compiler: [Write your own project](write-your-own-game.md#1-copy-an-example-and-see-it-learn) says how to install them.

## 1. Answer four questions

Start `ppokit-studio` and click **New project**.

| Studio asks | You give | For this game |
|---|---|---|
| **New project** | a name and a folder | `lander` |
| **What does the agent see?** | one line for each thing it sees, with the numbers that describe it | `ship`, with the values `height, speed` |
| **What earns points?** | one line for each event, with its weight. A negative weight takes points away | `landed` with the weight 1, `crashed` with the weight -1 |
| **What can the agent do?** | one line for each thing it decides | `engine`, **On or off** |

An action is an **Amount** (a number between -1 and 1), **On or off**, or a **Choice** between several options. When a line stands for one number, leave its **Values** empty: the number takes the name of the line.

Click **Create**. The project opens and says **Not built yet**: its game is written in C++, and has to be compiled first.

## 2. Look at the files

| File | What it is | You |
|---|---|---|
| `task.cpp`, `task.hpp` | the game, empty, with one line for each name you gave | **fill it in** |
| `task.json` | the names, and the weight of each reward | change it in Studio, page **Environment** |
| `environment.cpp` | gives your game to PPOStudio | leave it |
| `network.json` | the brain of the agent | later, page **Network** |
| `training.json` | how it learns | later, page **Training** |
| `eval/validation.json` | the exam: 32 episodes every 10 updates, passed when 90 % are won | later, page **Evaluation** |
| `README.md` | the next steps, with the two lines that build the project | read it |

The project is whole: it already builds and trains. The agent just sees zeros and earns nothing until you write the game.

## 3. Write the game

First, what the game remembers from one step to the next. In `task.hpp`, at the end of the class:

```cpp
double height_ = 0.0;
double speed_ = 0.0;
```

`task.cpp` has three functions to fill in. The names you gave are already there, so you never count positions in an array.

**`Reset` starts an episode.** `random_` makes each one different:

```cpp
void LanderTask::Reset()
{
    steps_ = 0;
    won_ = false;
    height_ = std::uniform_real_distribution<double>(0.6, 1.0)(random_);
    speed_ = 0.0;
}
```

**`Step` plays one step.** The four numbered comments are those of the file:

```cpp
StepEnd LanderTask::Step(Action const& action, Rewards& rewards)
{
    // 1. What the agent chose.
    bool const engine = action[At(Component::Engine)] > 0.5F;

    // 2. Move your game by one step.
    ++steps_;
    speed_ += engine ? 0.002 : -0.002;   // the engine pushes up, gravity pulls down
    height_ += speed_;
    bool const touched = height_ <= 0.0;
    bool const landed = touched && speed_ > -0.02;
    bool const crashed = (touched && !landed) || height_ > 1.5;   // too fast, or flown away

    // 3. What this step earns. The weights of task.json multiply these points.
    rewards[At(Channel::Landed)] = landed ? 1.0 : 0.0;
    rewards[At(Channel::Crashed)] = crashed ? 1.0 : 0.0;

    // 4. Is the episode won, or lost? It also stops after StepLimit steps.
    won_ = landed;
    bool const lost = crashed;
    if (won_ || lost) return StepEnd::Terminated;
    return steps_ < StepLimit ? StepEnd::Running : StepEnd::Truncated;
}
```

**`Observe` says what the agent sees.** Keep each number near the range -1 to 1, the agent learns much better. A fast ship moves by about 0.05 at each step:

```cpp
seen[At(Slot::Height)] = static_cast<float>(height_);
seen[At(Slot::Speed)] = static_cast<float>(speed_ / 0.05);
```

## 4. Build it and check it

Open a terminal in the folder of the project. On Windows, use **Developer PowerShell for VS 2022**.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

The build ends with `Built target lander_libraries`, or with a line about this target on Windows. After each change of the C++ or of the task, only the second line is needed.

In Studio, open **Environment** and click **Check environment**. Studio plays your game with random actions and names what is still empty:

![On the left, the empty project: height and speed never change, engine has no effect, landed and crashed are never received. On the right, the game once written: No problem found](../images/studio/empty-check.png)

*On the left, the project as Studio wrote it. On the right, with the game above.*

In a terminal, `ppokit-run check --project .` says the same.

## 5. Train it

Click **Train**. At first every ship crashes, and the return per episode is close to -1. It ends close to 1: every ship lands.

![The page Evaluation after the training: 100 % of the 32 episodes are won, for a target of 90 %](../images/studio/empty-evaluation.png)

Every 10 updates, the agent takes the exam of the page **Evaluation**: 32 episodes that it never trained on. On 8 trainings started from different seeds, it passed for the first time between updates 10 and 50.

**Play** then plays five episodes with the best agent. This game has no picture: the return is written at the top of the window, and each episode in **Console**.

## 6. Make it yours

Change one thing at a time: write it, build, check, train.

| You want | Do this |
|---|---|
| another observation, action or reward | add it in **Environment**, then complete `task.cpp`: [Edit rewards, observations and actions](edit-the-task.md) |
| rewards that guide the agent better | make a hard crash cost more than a gentle one: [Good rewards](write-your-own-game.md#good-rewards) |
| longer or shorter episodes | change `StepLimit` in `task.hpp` |
| another idea of success | change what sets `won_` in `Step`: the evaluation counts the episodes won |
| your simulation, which already exists | keep it. `Reset` starts it again, `Step` gives it the action, `Observe` reads its state. Add its `.cpp` files to the line `add_library` of `CMakeLists.txt` |
| to see the game | write its picture in a `visualiser.cpp`, as in [Write your own project](write-your-own-game.md) |
| levels, from easy to hard | [Build a curriculum in Studio](curriculum-in-studio.md) |

You prefer a terminal? `ppokit-new` writes the same project from a `task.json`: see [An empty project from your own task](../reference/templates.md#an-empty-project-from-your-own-task).

If the agent does not learn, read [Debug your AI](debug-your-ai.md). If a command fails, its message is in [Troubleshooting](../guides/troubleshooting.md).

[All the documentation](../README.md)

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
