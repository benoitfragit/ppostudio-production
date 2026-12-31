# Debug your AI

[Documentation](../README.md) › Tutorials

An AI that does not learn prints no error message: the training ends and the score stays bad. This tutorial teaches you to find the cause. You start from a drone whose code holds **three deliberate mistakes**, and you fix them one at a time with the tools of Studio.

![In Evaluation, Studio lists the failed flights. A click on Watch opens a flight in the Viewer: the wind pushes the drone off the target.](../images/debug/watch.gif)

*Part 6 of this tutorial: Studio lists the failed flights, and you watch them to understand what happens.*

| Part | What you do | Successful flights |
|---|---|---|
| [1](#1-prepare-the-project) | prepare the project | |
| [2](#2-see-that-the-ai-does-not-learn) | see that the AI does not learn | 2 % |
| [3](#3-check-the-game-before-training) | check the game with **Check environment** | |
| [4](#4-fix-the-first-two-mistakes) | fix the first two mistakes | |
| [5](#5-train-again) | train again | 66 % |
| [6](#6-watch-the-failed-flights) | watch the failed flights | |
| [7](#7-fix-the-third-mistake) | fix the third mistake | 100 % |
| [8](#8-spot-a-forgotten-skill) | spot a forgotten skill | |
| [9](#9-prevent-forgetting-with-rehearsals) | prevent forgetting with rehearsals | |
| [10](#10-debug-your-own-ai) | choose the right tool for your own AI | |

Allow about half an hour. Each training takes about ten seconds. You need to be able to read C++; the machine learning ideas you need are explained along the way.

The drone is the one of the tutorial [Connect your simulation](connect-your-simulation.md). You do not need to have followed it: the drone must reach a target in the middle of a room and stay there, in spite of the wind.

## 1. Prepare the project

1. [Install the SDK](../../api.html#install), which holds Studio and the files needed to build a project, version 2.8.0 or later, in the folder `ppostudio` of your home folder. You also need CMake and a C++ compiler.
2. [Download the project to debug (drone-debug.zip)](../../api/drone-debug.zip) and extract it.
3. Open a terminal in the folder `drone-debug`. On Windows, use **Developer PowerShell for VS 2022**.

Tell the terminal where PPOStudio is. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Check the installed version. The answer must be `ppokit-run 2.8.0` or a later version:

```sh
ppokit-run --version
```

Build the project:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

The build ends with `Built target drone_libraries`, or with a line that names this target on Windows. It succeeds: none of the three mistakes stops the build, and that is what makes them hard to find.

Finally, open the project in Studio:

```sh
ppokit-studio .
```

This terminal stays busy while Studio is open. Open a second one in the same folder for the next builds, and tell it too where PPOStudio is.

## 2. See that the AI does not learn

![A click on Train starts 100 updates. The curve hardly rises and Studio says that the goal is not reached: 2 % instead of 95 %.](../images/debug/train.gif)

1. Click **Train**, at the top right.
2. Wait for the end of the 100 updates, about ten seconds. At each update, the AI plays 4,096 steps of the simulation, then corrects its neural network several times. The network is the part that chooses the actions.
3. Read the status line, under the name of the project.

Studio says `Goal not reached: 'drone_validation' at 2 % of 95 %`. During the evaluation, the AI made 64 flights and only one succeeded. The goal was 95 %. Studio suggests pressing **Train** to continue: do not do it yet.

At this point, many people train longer or change the settings. **Check the game first**: if the AI receives the wrong information, no setting will help it.

## 3. Check the game before training

![In Environment, a click on Check environment shows two lines: vz never changed and OnTarget was never received.](../images/debug/check.gif)

1. Click **Environment** in the menu on the left, then the **Task** tab.
2. Click **Check environment**, at the top right.

Studio plays a few games with random actions and looks at what the game returns. It works on a copy: your project and your AI do not change. Two orange lines appear. They start with **Watch**, which here means “keep an eye on this”:

| Studio shows | What it means |
|---|---|
| `vz` Never changed. Check where the game updates it. | the AI always receives the same value for the vertical speed. It flies without knowing whether it goes up or down. |
| `OnTarget` Never received. Check when the game gives it. | the reward given on the target was never received. The AI cannot know that this is the goal. |

The same check exists in the terminal:

```sh
ppokit-run check --project .
```

```text
Check: vz  Never changed. Check where the game updates it.
Check: OnTarget  Never received. Check when the game gives it.
```

These lines are clues, not proofs. A value can stay the same for a good reason, for example when it describes an obstacle that random play never reaches. So Studio never blocks the training: it is up to you to look at the code.

**Check environment** also reports an action that has no effect, an invalid number, and a game that does not give the same result twice with the same random draw.

## 4. Fix the first two mistakes

Open `environment.cpp` in your text editor. This file connects the simulation to PPOStudio.

### The vertical speed

Look for the function `Observe`, which writes what the AI sees:

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(drone_.x / 5.0);
    observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
    observation[2] = static_cast<float>(drone_.vx / 5.0);
}
```

The file `task.json` declares four values: `x`, `z`, `vx` and `vz`. The function writes only three, so `vz` stays at zero. Add the missing line, just after `observation[2]`:

```cpp
observation[3] = static_cast<float>(drone_.vz / 5.0);
```

### The reward on the target

Now look for the line that computes `rewards[0]`, in the function `Step`:

```cpp
rewards[0] = weights_[0] * (after < 1 / 2 ? 0.05 : 0.0);
```

`after` is the distance between the drone and the target. The condition was meant to be “less than half a metre away”. But in C++, `1 / 2` divides two whole numbers and gives `0`. The distance is never below zero, so the reward is never given. Replace `1 / 2` with `0.5`:

```cpp
rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
```

### Build and check

![After the build, Check environment shows “No problem found”, then Launch settings opens.](../images/debug/fixed.gif)

1. If the window of the drone is open, close it with **Close viewer**: on Windows, it can prevent the build from replacing the files.
2. Save `environment.cpp`, then build in the second terminal:

```sh
cmake --build build --config Release
```

3. Go back to Studio, to **Environment**, then **Task**.
4. Click **Check environment** again.

Studio now shows **No problem found**. You do not need to close and reopen Studio after a build.

## 5. Train again

![In Launch settings, From scratch is chosen, then Train is started. The curve rises and the evaluation reaches 66 %.](../images/debug/again.gif)

The previous AI learned without seeing its vertical speed. Start again from zero:

1. Click **Launch settings...**, at the top right.
2. In **Start**, choose **From scratch**. The former training is kept in `checkpoints/archive`.
3. Click **Done**.
4. Click **Train** and wait for the end.

The success rate goes from 2 % to 66 %. The progress is clear, but the goal of 95 % is still not reached. Yet **Check environment** no longer reports anything. So you have to look at what the AI does.

Studio notices that the score was still rising and suggests training longer (`train longer`). This is good advice in general, but not here. We tried: after 500 updates instead of 100, the success rate is 67 %.

## 6. Watch the failed flights

![Evaluate now shows 22 failed flights out of 64. Record replay records them, then Watch opens a flight: the drone is carried away by the wind.](../images/debug/watch.gif)

1. Click **Evaluation** in the menu on the left.
2. Choose the **drone_validation** tab, then click **Evaluate now**. The AI makes its 64 flights again.
3. Under the result, Studio shows `22 failed out of 64` and the list of the failed flights. `held = no` means that the drone was not on the target at the end of the flight.
4. Click **Watch** beside a flight. Studio answers `This evaluation has no replay`: the pictures have not been recorded yet.
5. Click **Record replay**. The evaluation is played again and recorded.
6. Click **Watch** again, for example beside flight 2, then beside flight 7.

In the window that opens, the circle is the target. The wind and the distance are written at the top. The Space key pauses. The left and right arrows move back or forward by one frame.

Look at flight 2. The drone reaches the target, then slowly drifts away from it, always in the direction of the wind. In flight 7, it does not even reach the target. The failed flights have one thing in common: **their wind is stronger**.

| Wind, in m/s² | In our 64 flights |
|---|---|
| below 0.84 | all succeed |
| above 0.92 | all fail |

The drone knows where to go, but it is not strong enough to stay there. So the cause is in the command of the motor.

## 7. Fix the third mistake

In `drone.hpp`, the comment of the function `Advance` says that the sideways thrust `side` goes from -4 to 4 m/s². Compare it with the line that computes it at the start of `Step`, in `environment.cpp`:

```cpp
double const side = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
```

The AI answers between -1 and 1, and this value goes to the motor unchanged. The drone uses only a quarter of its strength: it cannot resist a wind above 1 m/s². The conversion is missing:

```cpp
double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
```

**Check environment** could not find this mistake: the observations changed and the rewards arrived. Only the behaviour of the AI showed it.

Save `environment.cpp`, close the window of the drone, then build:

```sh
cmake --build build --config Release
```

![A new training from scratch: the curve reaches its maximum near update 25 and stays there.](../images/debug/passed.gif)

In Studio, open **Launch settings...** and choose **From scratch** again, because this choice only holds for one training. Click **Done**, then **Train**. This time, the curve reaches its maximum near update 25 and stays there. At the end, open **Overview**: the last evaluation says `passed`.

Finish with the confirmation, which uses flights never seen during the training:

```sh
ppokit-run eval --project . --suite drone_confirmation
```

```text
evaluation 'drone_confirmation' at update 100: 128 episodes, passed  [held.rate 1 ok]
```

All 128 flights succeed. The three mistakes are fixed.

## 8. Spot a forgotten skill

There is a quieter problem: an AI can lose what it could do. This happens when you train it in stages, with a **curriculum**. The one of this project has two stages:

| Stage | Wind |
|---|---|
| `wind-left` | from -2 to -1 m/s², it pushes to the left |
| `wind-right` | from 1 to 2 m/s², it pushes to the right |

### Learn the first stage

![The curriculum is switched on, 20 updates are started from scratch, then Check earlier stages shows 100 % for wind-left.](../images/debug/stage-one.gif)

1. Click **Environment**, then the **Curriculum** tab.
2. Tick **Use a curriculum**.
3. Click **Launch settings...**. In **Start**, choose **From scratch**. In **Length**, choose **More updates** and type `20`. Click **Done**.
4. Click **Train** and wait for the end.
5. Go back to **Environment**, then **Curriculum**. The first stage is passed and the second one begins.
6. Click **Check earlier stages**, at the bottom of the page. Studio evaluates the AI on the stage already passed and adds a column to the table: `wind-left` is at 100 %.

### Learn the second stage

![After 10 more updates, the curriculum is completed, but the check says that stage 1 dropped from 100 % to 0 %.](../images/debug/forget.gif)

1. Open **Launch settings...**. In **Start**, choose **Continue** this time, then click **Done**.
2. Click **Train**. The training stops by itself at update 30, with the message `Curriculum completed`.
3. Go back to **Environment**, then **Curriculum**, and click **Check earlier stages**.

Studio shows in orange `Stage 1 dropped from 100 % to 0 %`. Every stage of the curriculum is marked as passed, and yet the AI can no longer fly when the wind pushes to the left.

During the second stage, the wind always pushed to the right. The network adapted to this wind and replaced what it had learned before. Without this check, you would only have found out when using the AI.

## 9. Prevent forgetting with rehearsals

The solution is to go back regularly to the stages already passed. PPOStudio calls this **rehearsals**.

![In the stage wind-right, the Rehearsals part is open. Updates per block is 1, Every N blocks is 2, then Save is clicked.](../images/debug/rehearsals.gif)

1. In **Curriculum**, click **2 wind-right** in the list **Stages**.
2. Open **Rehearsals**, under **Scenario parameters**.
3. In **Updates per block**, type `1`. The training is cut into blocks, and each block lasts a single update.
4. In **Every N blocks**, type `2`. One block in two goes back to an earlier stage. Both settings apply to the whole curriculum.
5. Click **Save**, at the top right.

![A new training from scratch ends at update 90. The check shows 100 % for both stages.](../images/debug/remembered.gif)

6. Open **Launch settings...**. Choose **From scratch**, then **More updates** with `200`, and click **Done**.
7. Click **Train**. The training stops as soon as the second stage is passed, here at update 90.
8. Click **Check earlier stages** one last time.

Both stages are at 100 %. The curve goes up and down at each update: this is expected, because the AI switches from one wind to the other. For the same reason, Studio says **Inconclusive**: it cannot compare two different stages. The training takes longer, but nothing is lost. We did it seven times with different random draws: both stages always end between 95 and 100 %.

For this drone, there is a simpler solution: mix both winds from the start, as in part 7. A curriculum is useful when the complete task is too hard to begin with.

## 10. Debug your own AI

Start from what you notice:

| You notice | Open in Studio | What you look for |
|---|---|---|
| The score does not rise at all | **Environment → Task → Check environment** | an observation that never changes, a reward never received |
| The score rises, but the AI does something else | **Training → Progress → Rewards** | a reward that dominates the others |
| The score stops before the goal | **Evaluation → Watch** | what the failed episodes have in common |
| An earlier skill disappears | **Environment → Curriculum → Check earlier stages** | a stage in orange, or a low percentage |
| You want to know when the behaviour changed | **Training → Time machine** | the first snapshot where the behaviour is different |
| In a team, one agent seems useless | [**MAPPO diagnostics**](../guides/team-diagnostics.md) | an agent that is hardly active, or no longer varies its actions |
| The score drops or becomes unstable | [Training stability](../guides/training-stability.md) | the settings to review |

Keep this order too, from the quickest to the longest:

1. **Check the game** with **Check environment**, before each first training and after each change of the observations or the rewards.
2. **Start a short training.** A few minutes are enough to see whether the score moves.
3. **Watch the failures** before you touch the settings.
4. **Change one thing at a time**, then train from scratch to compare.

### The limits of these tools

- **Check environment** plays at random. A reward that is very hard to get can be reported although nothing is wrong. Conversely, it does not see a wrong value that varies, as in part 7.
- If the game is slow or its episodes are long, Studio can answer `Not enough play to tell`: too few episodes ended during the check.
- The list of failed flights uses the yes or no measures, such as `held`. If your evaluation has none, Studio lists the lowest scores under **Lowest scores**.
- The **Watch** button needs a project with a display. For a game in Python, Studio shows the list without this button.

### The same checks in a terminal

| In Studio | Command |
|---|---|
| **Check environment** | `ppokit-run check --project .` |
| **Evaluate now** | `ppokit-run eval --project . --suite drone_validation` |
| **Record replay** | `ppokit-run eval --replay --project . --suite drone_validation` |
| **Check earlier stages**, for one stage | `ppokit-run eval --project . --model LATEST --suite drone_validation --curriculum-stage wind-left --report-file stage-1.json` |
| **Training → Progress → Rewards** | `ppokit-run rewards --project .` |

`--report-file` needs a new file name each time.

If the AI still does not learn, go on with [My agent does not learn](../guides/why-not-learning.md). When it succeeds, [export it to C](export-from-studio.md) to use it in your program.
