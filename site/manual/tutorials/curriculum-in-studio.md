# Build a curriculum in Studio

[Documentation](../README.md) › Tutorials

A **curriculum** lets the AI start with an easy version of the game, then raises the difficulty when it succeeds. Since version 2.7, you build it with the mouse, without writing a file. This tutorial adds a middle stage to the game Pong. There is nothing to compile.

![In the Curriculum tab, the stage slow is duplicated, renamed medium, then its ball speed is changed. The training then passes the three stages.](../images/debug/curriculum.gif)

## 1. Open Pong

1. In the folder of PPOStudio, open `share/PPOStudio/examples`.
2. Copy the folder `pong` to a place where you can write.
3. Start Studio, click **Open project** and choose your copy. On Linux, type the path of the copy.

## 2. Switch the curriculum on

1. Click **Environment**, then the **Curriculum** tab.
2. Tick **Use a curriculum**.

Two stages appear: `slow`, where the ball is slow, and `fast`, where it is fast. A stage reads in two parts:

| Studio shows | What it means |
|---|---|
| **Moves on when** 80 **% of** 50 **episodes succeed.** | the AI is judged on series of 50 games, and moves on when it wins 80 % of them |
| **Ball speed from** 0.015 **to** 0.02 | the speed of the ball is drawn at random between these two values for each game |

## 3. Add a middle stage

1. In the list **Stages**, click **slow** to select it. Five icons are at the top right of the stage: their names appear when the pointer is over them.
2. Click **Duplicate**, the two sheets. A copy, `slow-2`, is placed just after it.
3. Click **Rename**, the pencil, type `medium`, then click **Rename**.
4. In **Ball speed**, type `0.018` then `0.028`.
5. Click **Save**, at the top right.

Studio checks the values before it saves. If there is a mistake, a message names the stage.

The other buttons work the same way:

| Button | What it does |
|---|---|
| **Add**, above the list | adds a stage with the default values of the game |
| **Move up** and **Move down**, the two arrows | move the stage |
| **Remove**, the bin | removes the stage, after a confirmation |

## 4. Train

1. Click **Train**.
2. Follow the current stage in **Progress**, above the curve, for example `Stage 2 of 3: medium`.

The training stops by itself when the last stage is passed. Here, that was at update 379. Studio then shows `Curriculum completed`.

The score can drop at each change of stage: the game has just become harder.

## 5. Check that nothing is forgotten

1. Go back to **Environment**, then **Curriculum**.
2. Click **Check earlier stages**.

Studio evaluates the AI on the stages already passed and shows a percentage for each. It then compares with the best earlier check, and a clear drop appears in orange. The first check has nothing to compare with: read its percentages, or run a check after each stage.

The tutorial [Debug your AI](debug-your-ai.md#8-spot-a-forgotten-skill) shows a complete example, and how to fix it with **Rehearsals**. This check exists since version 2.8.

## 6. Choose how to move on to the next stage

Open **Promotion and evaluation** in a stage. **Judged on** gives three choices:

| Judged on | What it requires |
|---|---|
| **Episodes** | the AI succeeds in enough of its training games. This is the simplest rule |
| **Evaluation** | the AI must pass a separate evaluation, more reliable. This choice appears once a suite is switched on for the training, in **Evaluation → Suite settings → During training** |
| **Updates** | the stage lasts a fixed number of updates, whatever the success |

## 7. Start from a project without a curriculum

In **Environment**, the menu **...** offers **Add a curriculum**, on one condition: `task.json` must declare at least one setting of the game that a stage can change. Here is the one of Pong:

```json
"scenario": {
  "ball_speed": { "type": "float", "range": [0.015, 0.035], "default": 0.025 }
}
```

One click creates the first stage. Then open **Choose parameters** to choose the settings that this stage changes. Look at **Promotion and evaluation** too: if your game has no measure named `success`, the stage is passed after 20 updates, whatever the score. The same goes for a stage made with **Add**.

Your game must also apply these values. In C++, this is the role of the function `ApplyCurriculumStage`, explained in [Connect your simulation](connect-your-simulation.md#10-raise-the-difficulty-level-by-level).

## Do you need a curriculum?

Try without one first. If the AI learns the complete task directly, a curriculum adds nothing. It becomes useful when the AI never succeeds at the start, and so receives no reward to learn from.
