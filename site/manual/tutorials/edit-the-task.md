# Edit rewards, observations and actions in Studio

[Documentation](../README.md) › Tutorials

The **task** says what the AI sees, what it can do and what earns points. Since version 2.10, you change it with the mouse. You then complete the code of the game, which Studio does not touch.

![In Rewards, a click on Add opens a window. The reward Door is worth 0.5, then Save saves it.](../images/edit/add-reward.gif)

The example is Starbot: a robot must catch a star behind a wall that has a door.

| Part | What you change | Do you need to rebuild? |
|---|---|---|
| [2](#2-change-the-weight-of-a-reward) | the weight of a reward | no |
| [3](#3-add-a-reward) | add a reward | yes |
| [4](#4-add-an-observation) | add an observation | yes |
| [5](#5-change-an-action) | add a choice to an action | yes |

## 1. Prepare the project

1. In the folder of PPOStudio, open `share/PPOStudio/examples`.
2. Copy the folder `starbot` to a place where you can write.
3. In a terminal opened in your copy, build the project. On Windows, use **Developer PowerShell for VS 2022**.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

4. Start Studio, click **Open project** and choose your copy.

Here, PPOStudio is in the folder `ppostudio` of your home folder. If you put it elsewhere, change the path.

## 2. Change the weight of a reward

![In Rewards, the weight of Time passing goes from 1 to 2.](../images/edit/weight.gif)

1. Click **Environment**, then **Rewards**.
2. On the line **Time passing**, type `2` in **Weight**, then press Enter.

The weight multiplies the points of the reward. Lost time now costs twice as much, so the robot has more reason to hurry. Studio saves at once, and the next **Train** uses the new weight. There is nothing to build.

**Seen from the start** estimates what each reward adds up to over a game. A bar much longer than the others shows a reward that may hide them.

## 3. Add a reward

Let us give points when the robot goes through the door.

1. Click **Add**, at the top right of the list.
2. Fill in the window:

| Field | Value | What it is for |
|---|---|---|
| **Name** | `Door` | the name used in the files |
| **Shown as** | `Door crossed` | the name shown in Studio |
| **Weight** | `0.5` | its importance |

3. Click **Save**. Studio says what you will have to change in the project.
4. Click **Save** again.

The reward is declared, but the game does not give it yet. You write this code in part 6.

## 4. Add an observation

The robot sees where the door is, but not how wide it is. Let us give it this number.

![In Observations, the pencil of the group door opens a window. The value door_width is added, then saved.](../images/edit/add-observation.gif)

1. Click **Observations**.
2. On the line **door**, click the pencil.
3. Click **Add a value** and type `door_width`.
4. Click **Save**, then **Save** again.

The page now says `6 values in 3 groups`.

To create a new group, use **Add**. The box **Several items** is for lists, for example the closest enemies.

## 5. Change an action

The robot chooses among four directions. Let us add a fifth choice: stay still.

![In Actions, the pencil of the action move opens a window. The number of choices goes from 4 to 5.](../images/edit/edit-action.gif)

1. Click **Actions**, then the pencil on the line **move**.
2. In **Choices**, type `5`.
3. Click **Save**, then **Save** again.

An action is of one of three kinds, chosen in **Kind**:

| Kind | What the AI gives | Example |
|---|---|---|
| **Amount** | a number between a minimum and a maximum | the angle of a steering wheel |
| **On or off** | yes or no | fire an engine |
| **Choice** | one option in a list | a direction |

If you change the kind, also change the output block in **Network**. The second window names the block to use, under the question mark.

## 6. Complete the game

Studio changed only `task.json`. Open `environment.cpp` in your text editor and make four additions.

In `Reset`, before `Show(observation, world);`:

```cpp
crossedDoor_ = false;
```

In `Step`, after the line of `rewards[2]`:

```cpp
bool const firstCrossing = crossed && !hitWall && !crossedDoor_;
if (firstCrossing) crossedDoor_ = true;
rewards[3] = weights_[3] * (firstCrossing ? 1.0 : 0.0);
```

In `Show`, after the line of `observation[4]`:

```cpp
observation[5] = static_cast<float>(doorWidth_);
```

At the end of the class, after `bool caught_ = false;`:

```cpp
bool crossedDoor_ = false;
```

The numbers follow the order shown in Studio: the new reward is the fourth, so it is `rewards[3]`. It is given only once per game. Otherwise, the robot could go back and forth through the door to collect points.

The fifth choice needs no code: the game already ignores a direction it does not know, so the robot stays still.

## 7. Build, check and train

![Check environment finds no problem, then the training passes the four stages.](../images/edit/train.gif)

1. Save the file, then build in the terminal:

```sh
cmake --build build --config Release
```

2. In Studio, open **Environment** and click **Check environment**. The answer must be **No problem found**.
3. Open **Network**. The block `door` now gives 2 values and the block `move` has 5 outputs: Studio adjusted these sizes by itself.
4. Click **Train**.

The training passes the four stages of the curriculum in a few seconds. Our agent then receives the new reward: you see it on the line **Door crossed**, in **Training → Progress**.

If you forget to build, the training does not start. The message ends with `rebuild the libraries`.

## Good to know

- **A trained AI no longer fits** once you save such a change. Only the weight of a reward and the name shown leave it usable. The second window says how many saved models are concerned, and keeps their files. Then train again with **Start from scratch**, in **Launch settings**.
- A new group of observations is not connected to the network. Add its input block in **Network**, and connect it.
- The pencil and the bin are blocked while a program runs or while a page has unsaved changes.
- In a Python game, change the task in the same way, then complete the code of the game. There is nothing to build.
- To start a project whose names are all yours, follow [Start from an empty project](empty-project.md).
- To go further, read how to write [observations, actions and rewards](../reference/your-library.md) in your own code.

The next step is often a [curriculum](curriculum-in-studio.md): the door starts wide, then gets narrower.
