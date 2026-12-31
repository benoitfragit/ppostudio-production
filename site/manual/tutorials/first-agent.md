# Your first agent, in pictures

[Documentation](../README.md) › Tutorials

Create a game, train an agent, watch it learn, change a rule, then put the agent in a small game
written in plain C. No knowledge of machine learning is needed. The training itself takes about
15 seconds.

![Left: the untrained paddle stays in a corner and misses. Right: after 800 updates it returns every ball.](../images/first-agent/before-after.gif)

**You need**, once:

- **the C++ SDK of PPOStudio**, not the application alone: [download it](../../downloads.html?product=sdk) and put it in the folder `ppostudio` of your
  home folder;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

Start Studio with `$HOME/ppostudio/bin/ppokit-studio` in a terminal, or a double-click on `bin\ppokit-studio.exe` on Windows. Allow about 30 minutes. The
pictures come from Linux; the window is the same on Windows.

| Step | You will |
|---|---|
| [1](#1-create-the-project) | create a Pong project |
| [2](#2-build-the-game-once) | build the game |
| [3](#3-train) | train the agent |
| [4](#4-watch-how-it-learned) | go back in time and see it learn |
| [5](#5-change-the-game) | change what it is rewarded for |
| [6](#6-let-the-editor-do-the-hard-part) | use the editor to improve it |
| [7](#7-put-the-agent-in-your-program-in-plain-c) | run it in a C program, without PPOStudio |

Five words are enough to read this page:

| Word | Meaning |
|---|---|
| **episode** | one game, from the serve to a missed ball or five returned balls |
| **reward** | the points the agent gets for what it does; the **return** is their sum over one episode |
| **update** | one learning step: the agent plays a little, then corrects itself |
| **seed** | the number that sets the dice: the same seed gives the same training again |
| **BEST** | the best agent of a training, kept in its own file |

## First, just watch

Start `ppokit-studio` and click **Watch an AI learn Pong**. There is nothing to fill in or build.
The agent starts from zero and plays on the right while its curve climbs on the left. It learns in a
few seconds; then its BEST plays.

![The Pong demo: the curve climbs to 5 on the left, the best agent plays on the right](../images/first-agent/demo.png)

Click the button again to see it learn again. The demo is an ordinary project, `PPOStudio/pong_demo`
in your home folder (`pong_demo_2` if you already have a `pong_demo` of your own): open its pages, change its settings, use its **Time machine**. The steps below make
a Pong of your own, whose rules you can change.

## 1. Create the project

Start `ppokit-studio` and click **New project**. Choose **Pong** and type the name `mypong`.
In **Folder**, replace the last word, PPOStudio, with `agents`: on Windows, PPOStudio is the folder of the program
itself. Then click **Create**.

![The New project form: the Pong card is selected, the name is mypong](../images/first-agent/create.png)

## 2. Build the game once

The game is a small C++ library. The Studio opens the new project on **Overview**, which says **Not
built yet**. Open a terminal (on Windows, **Developer PowerShell for VS 2022**, in the Start menu: it finds `cmake`) and type these three lines, with your own folders:

```sh
cd "/home/you/agents/mypong"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="/home/you/ppostudio"
cmake --build build --config Release
```

The first folder is the one of the project, the second the one PPOStudio is installed in. **How to build
it**, on the Overview, opens the `README.md` of the project, which has the lines with your folder of
PPOStudio already in place. When the build ends, the Studio sees it by itself: **Train** lights up.

## 3. Train

Click **Train**. If it is dimmed, the game is not built yet: do step 2. The
Pong project trains for 800 updates and keeps a picture of the agent every 10 updates, for step 4.
A second window, the player, shows the agent playing while it learns.

The Studio opens **Training → Progress**. The curve is the reward per game: 5 means five balls
returned, a perfect game.

![The Progress tab: the curve climbs from below 0 to 5, and the verdict says Going well](../images/first-agent/run.png)

The curve jumps a lot, and that is normal: the agent tries random moves to discover better ones.
To know how good it really is, click **Evaluate**. It plays games never used for training,
without the random moves. The **Evaluation** page opens and says *passed*. The **Console** shows one
line per series of games:

```
evaluation 'mypong_confirmation' at update 800: 64 episodes, passed  [success.rate 1 ok]
evaluation 'mypong_validation' at update 800: 32 episodes, passed  [success.rate 1 ok]
```

`success.rate 1` means that it won 100 % of these games.

## 4. Watch how it learned

Open **Training → Time machine** and click **Build timeline**. The same games are played again by the agent
as it was at each moment of its training. Move the slider, then click **Play**: the player opens.

![Time machine: one point per snapshot, and the sentence It clicked at update 240](../images/first-agent/time-machine.png)

In the player, press **PageDown** for the next snapshot and **X** to see inside the agent's head:

![The X-ray panel beside the game: probability of each move, what the agent sees, its rewards](../images/first-agent/xray.png)

`move = 0`, `1` and `2` are left, stay and right. The bars show how sure the agent is of each one.
The picture is the last snapshot. Older ones have fewer curves, because only the part that decides
the moves is kept.

## 5. Change the game

Three short pieces of `mypong/task.hpp` decide everything the agent can learn.

**What it sees**, in `Observe()`: the ball, its speed and the paddle, as numbers around -1 to 1.

```cpp
observation[Layout::Observation::Ball::Offset] = static_cast<float>(2.0 * ballX_ - 1.0);
```

**What it does**, in `MovePaddle()`: one choice among three.

```cpp
double const direction = move == Move::Left ? -1.0 : (move == Move::Right ? 1.0 : 0.0);
```

**What it is rewarded for**, in `Step()`: +1 for a returned ball, -1 for a missed one.

```cpp
SetChannel(Channel::Hit, hit ? HitReward : 0.0);
SetChannel(Channel::Miss, missed ? MissPenalty : 0.0);
```

### Teach it to stay calm

Our agent wins, but it fidgets: it moves on 83 % of the steps (the C program of step 7 counts them). Let us make each move cost a little.

In `task.json`, add the `Effort` line (and the comma before it):

```json
"rewards": {
  "Hit": { "label": "Ball returned", "weight": 1.0 },
  "Miss": { "label": "Ball missed", "weight": 1.0 },
  "Effort": { "label": "Paddle moved", "weight": 1.0 }
},
```

In `task.hpp`, add one line below the two `SetChannel` lines:

```cpp
SetChannel(Channel::Effort, ToMove(action[0]) != Move::Stay ? -0.01 : 0.0);
```

Then:

1. build again, in the `mypong` folder, with no training running: `cmake --build build --config Release`;
2. in the Studio, go back with the arrow at the top left and reopen `mypong`;
3. open **Launch settings...** and set **Start** to **From scratch**. The rewards changed,
   so the former agent cannot continue; its files are archived, not lost;
4. click **Train**.

**Progress** now shows the price of moving. A perfect game is worth a little less than 5:

![The Progress tab: three reward channels, Paddle moved costs 0.53 per game](../images/first-agent/rewards.png)

| Reward for a move | Moves on | Games won (of 1000) |
|---|---|---|
| none | 83 % of the steps | 1000 |
| -0.01 | 14 % of the steps | 989 |
| -0.02 | 0 % of the steps | 4 |

The last line is the classic trap. A beginner agent pays for each move at once and rarely hits the
ball, so it learns to stand still before it discovers that playing pays more. **Change a reward in
small steps**, and look at what the agent does, not only at its score.

To try another price, you do not need to build again: in **Environment → Task → Rewards**, change the **Weight** of
*Paddle moved*, then click **Train**. A weight of 0.5 halves the price of each move. The training goes on from
where it was; choose **From scratch** to compare fairly.

These are single trainings with the seed of the template, on Linux, counted with the C program of
step 7. Another seed or another machine gives other numbers, and the score of the calm agent still
goes up and down at the end of its training. The next step deals with that.

## 6. Let the editor do the hard part

### The best agent, not the last one

An agent can get worse for a moment, and training may stop just then. With another seed (3), our calm agent
ended on such a dip: the last agent won only 452 games of 1000. The best one of the same training won 957.

Your project already keeps the best one. In **Evaluation**, select `mypong_validation`, open **Suite settings** and find
**Keep as BEST**: an agent that passes replaces the BEST when it wins more of its games (`success.rate`),
then when it scores more (`mean_return`). Click **Change** to see these criteria, add one or change their
order, then **Save**.

![Suite settings, in the Evaluation page: Keep as BEST, with its two criteria opened by Change](../images/first-agent/best.png)

**Play** and the export of step 7 use the best agent, as soon as one evaluation has passed during
training. **Evaluate** looks at the last one. The first agent of this page reached a perfect evaluation at
update 150 and none was better later, so its BEST is that early agent. The calm agent only passed at its
last update: its BEST is its last agent.

### Change the brain without code

In **Network**, click **+ Add block** and drag a block onto a wire: it is connected for you. The
line at the bottom says at once whether the network can train. The mouse wheel zooms and **Ctrl+Z**
undoes. If you save a new
network, train **From scratch**: the former agent had another brain. To follow step 7 now, undo it.

![The Network page: a Layer norm block dropped between two blocks](../images/first-agent/network.png)

### Is this setting better, or was it luck?

In **Training → Settings**, click **Try a change...** under the settings, then **Try it on 8
seeds**. The Studio trains agents with the current value and with yours, several times each, then
gives the answer in one sentence. Your settings do not change. Here it is on the first agent, before
we changed the rewards; yours may say *no difference shown*.

![The answer: learning rate 0.0006 is worse than 0.0003, on 8 seeds](../images/first-agent/trial.png)

### Ask why it does not learn

In **Training → Progress**, open **Learning**. The assistant says what looks wrong and what to try.
[My agent does not learn](../guides/why-not-learning.md) goes through it step by step.

![The Learning tab: the assistant found no known problem, the policy changes at a safe pace](../images/first-agent/assistant.png)

## 7. Put the agent in your program, in plain C

One command writes the whole agent in **one C file**. No library, no PPOStudio, no memory
allocation. Your terminal is still in the `mypong` folder since step 2: go to the folder above, then
export:

```sh
cd ..
ppokit-run export --project mypong --output pong_policy.h
```

If the terminal does not find `ppokit-run`, write its full path: `$HOME/ppostudio/bin/ppokit-run`, or
`& "$HOME\ppostudio\bin\ppokit-run.exe"` in PowerShell.

Two more files appear, a test and a report. They are for [embedded boards](../guides/ship-your-agent.md#on-an-embedded-board): leave them.

Using it takes three steps: describe the game, ask, move. This is the heart of it, do not type it yet:

```c
#define POLICY_IMPLEMENTATION
#include "pong_policy.h"

static int ask_agent(policy_state* agent, game const* g)
{
    /* Same numbers, same order, same scale as Observe() in task.hpp. */
    float observation[POLICY_OBSERVATION_SIZE] = {
        2 * g->x - 1, 2 * g->y - 1, g->vx / SPEED, g->vy / SPEED, 2 * g->paddle - 1};
    float action[POLICY_ACTION_SIZE];
    policy_act(agent, observation, action);
    return (int)action[0]; /* 0 left, 1 stay, 2 right */
}
```

Call `policy_reset(&agent)` at the start of each game, then `ask_agent` once per step.

Here is a complete game built around this function. Create the file `pong_game.c` beside `pong_policy.h`, and paste this:

```c
/* A small Pong, played by the agent of pong_policy.h.
 * pong_game: watch one game.  pong_game 1000: play 1000 games and count. */
#define POLICY_IMPLEMENTATION
#include "pong_policy.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

/* The rules, copied from task.hpp. The court goes from 0 to 1, y upwards. */
#define SPEED 0.025f      /* DefaultBallSpeed */
#define PADDLE_SPEED 0.04f
#define PADDLE_HALF 0.1f  /* PaddleHalfWidth */
#define RADIUS 0.02f      /* BallRadius */
#define GOAL 5            /* GoalHits */

typedef struct { float x, y, vx, vy, paddle; int hits, missed; } game;

static float between(float low, float high) { return low + (high - low) * (float)rand() / (float)RAND_MAX; }

static float clamp(float v, float low, float high) { return v < low ? low : v > high ? high : v; }

static void launch(game* g, float side, float up)
{
    float const length = sqrtf(side * side + up * up);
    g->vx = SPEED * side / length;
    g->vy = SPEED * up / length;
}

static void restart(game* g)
{
    g->paddle = 0.5f;
    g->x = between(0.1f, 0.9f);
    g->y = between(0.6f, 0.9f);
    g->hits = g->missed = 0;
    launch(g, between(-0.5f, 0.5f), -1.0f);
}

/* move: 0 left, 1 stay, 2 right */
static void step(game* g, int move)
{
    g->paddle = clamp(g->paddle + (float)(move - 1) * PADDLE_SPEED, PADDLE_HALF, 1 - PADDLE_HALF);
    g->x += g->vx;
    g->y += g->vy;
    if (g->x < RADIUS) { g->x = 2 * RADIUS - g->x; g->vx = -g->vx; }
    if (g->x > 1 - RADIUS) { g->x = 2 * (1 - RADIUS) - g->x; g->vx = -g->vx; }
    if (g->y > 1 - RADIUS) { g->y = 2 * (1 - RADIUS) - g->y; g->vy = -g->vy; }
    if (g->y <= RADIUS && g->vy < 0) { /* the ball is at the bottom: hit or missed? */
        float const offset = (g->x - g->paddle) / (PADDLE_HALF + RADIUS);
        float side;
        if (fabsf(offset) > 1) { g->missed = 1; return; }
        ++g->hits;
        g->y = 2 * RADIUS - g->y;
        side = clamp(0.7f * offset + between(-0.4f, 0.4f), -0.7f, 0.7f);
        launch(g, side, sqrtf(1 - side * side));
    }
}

static int ask_agent(policy_state* agent, game const* g)
{
    /* Same numbers, same order, same scale as Observe() in task.hpp. */
    float observation[POLICY_OBSERVATION_SIZE] = {
        2 * g->x - 1, 2 * g->y - 1, g->vx / SPEED, g->vy / SPEED, 2 * g->paddle - 1};
    float action[POLICY_ACTION_SIZE];
    policy_act(agent, observation, action);
    return (int)action[0]; /* 0 left, 1 stay, 2 right */
}

static void draw(game const* g)
{
    int row, column;
    clock_t const until = clock() + CLOCKS_PER_SEC / 40;
    printf("\nreturns %d / %d\n", g->hits, GOAL);
    for (row = 11; row >= 0; --row) {
        putchar('|');
        for (column = 0; column < 40; ++column)
            putchar(row == (int)(g->y * 12) && column == (int)(g->x * 40) ? 'O' : ' ');
        puts("|");
    }
    printf("%*s========\n", 1 + (int)((g->paddle - PADDLE_HALF) * 40), "");
    fflush(stdout);
    while (clock() < until) { } /* wait 1/40 of a second */
}

int main(int argc, char** argv)
{
    int const games = argc > 1 ? atoi(argv[1]) : 1;
    int played, won = 0;
    long steps = 0, moves = 0;
    srand(1); /* change this number to play other games */
    for (played = 0; played < games; ++played) {
        game g;
        policy_state agent;
        restart(&g);
        policy_reset(&agent); /* at the start of each game */
        while (!g.missed && g.hits < GOAL) {
            int const move = ask_agent(&agent, &g); /* once per step */
            step(&g, move);
            ++steps;
            moves += move != 1;
            if (argc < 2) draw(&g);
        }
        won += g.hits == GOAL;
    }
    printf("won %d of %d, moved on %.0f %% of the steps\n", won, games, steps ? 100.0 * moves / steps : 0.0);
    return 0;
}
```

Then build it and play:

```sh
cc -std=c99 -O2 pong_game.c -o pong_game -lm
./pong_game          # watch one game in the terminal
./pong_game 1000     # play 1000 games
```

You see the ball, and the paddle that waits under it:

```
returns 4 / 5
|                                        |
|                                        |
|                O                       |
               ========
```

(The picture is shortened.) The two agents of this page, over 1000 games. The last digits may change with your computer:

```
won 1000 of 1000, moved on 83 % of the steps     the first agent
won 989 of 1000, moved on 14 % of the steps      the calm agent
```

On Windows, in Developer PowerShell: `cl /O2 pong_game.c`, then `.\pong_game 1000`.

**The one rule to remember:** give the agent the same numbers, in the same order and on the same
scale, as during training. A mistake here gives no error, only an agent that plays badly.

A C or C++ game, or any engine that can call C code, can use this header.
[Ship your agent](../guides/ship-your-agent.md) has the details and the limits.

## What next?

| You want to | Read |
|---|---|
| understand what happens in one update | [PPO step by step](ppo-step-by-step.md) |
| train a team | [MAPPO step by step](mappo-step-by-step.md) |
| give the agent a memory (LSTM) | [Give an AI a memory](storm-lstm.md) |
| train on a game written in Python (Gymnasium) | [Teach an AI to play Flappy Bird](python-games.md), then [Teach an AI to race](car-racing.md) |
| write a whole project from an empty folder, line by line | [From scratch](from-scratch.md) |
| make an agent for your own project | [Write your own project](write-your-own-game.md) |
| put an agent in a C++ program that keeps its own loop | [Bring your own loop](your-own-loop.md) |
| start from another example | [Templates](../reference/templates.md) |
| know every page of the editor | [Studio](../reference/studio.md) |

---

← [Quickstart](quickstart.md) · [All the documentation](../README.md) · [From scratch](from-scratch.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
