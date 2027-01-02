# Read a plate: imitation, then PPO

[Documentation](../README.md) › Tutorials

You give the AI the image of a number plate. In a single decision, it writes the seven characters: three letters, then four digits.

![A plate arrives, the network scans it, then writes its seven characters](../images/read-plates/reading.gif)

This example changes three things compared with the others:

- **A large image.** The AI receives 320 × 104 pixels at once, that is 33,280 numbers. The [conveyor](sort-parts.md) receives 2,880.
- **Seven answers at a time.** It does not choose one command: it gives seven characters in the same decision.
- **Two algorithms in a row.** The AI first copies the right answers, with **imitation**. **PPO** then corrects some of the mistakes that remain.

Allow 20 minutes, two of them for the training. No graphics card is needed, and the example draws its own plates: there is nothing to download besides the SDK. You can also [write a plate and have it read in your browser](../../plates.html).

| Step | You open | You will |
|---|---|---|
| [1](#1-build-the-example) | the folder | build the example |
| [2](#2-what-the-ai-sees-and-what-it-answers) | `task.json` | understand the image, the answers and the reward |
| [3](#3-the-network) | `network.json` | follow the image through three convolutions |
| [4](#4-train) | | start both trainings |
| [5](#5-why-two-algorithms) | `learning/` | understand what each one does |
| [6](#6-watch-it-read) | Studio | watch the AI read new plates |
| [7](#7-the-same-steps-in-studio) | Studio | do the training again with the mouse |
| [8](#8-export-it-in-c) | | export it in C |
| [9](#9-your-own-images) | `synthetic.hpp` | know what to change for your project |

**You need**, once:

- **the C++ SDK of PPOStudio**, version 2.12 or later, not the application alone: [download it](../../downloads.html?product=sdk) and follow the steps of its page;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

In **each new terminal**, first type this line. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows, open **Developer PowerShell for VS 2022** from the Start menu, then type:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

## 1. Build the example

Copy the example into your home folder, then build it. On Windows, the same lines work in Developer PowerShell:

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/plates" plates
cd plates
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

**You should see** two libraries appear beside `project.json`: the game (`plates_environment`) and its display (`plates_visualiser`).

## 2. What the AI sees and what it answers

Each game lasts a single decision. The game draws a new plate, the AI reads it, and the game ends.

![Six plates drawn by the example. The size, the thickness and the position of the characters change a little](../images/read-plates/plates.png)

The characters are drawn at random. Their size, thickness and position also change from one plate to the next. Open `task.json`:

```json
"observation": { "plate": { "size": 33280 } },
"actions": {
  "letters": { "head": "categorical", "names": ["l1", "l2", "l3"], "categories": 26 },
  "digits": { "head": "categorical", "names": ["d1", "d2", "d3", "d4"], "categories": 10 }
},
"rewards": {
  "CorrectFraction": { "label": "Fraction of characters in the right place", "weight": 1.0 }
}
```

**The image.** One number for each pixel, from 0 (black) to 1 (white), row after row.

**The answers.** Three choices among 26 letters and four choices among 10 digits. They are actions like any other: `categorical` means a choice in a list, and `names` gives a name to each one.

**The reward.** Each right character earns 1/7. Six characters out of seven therefore give 6/7, and a perfect plate gives 1.

## 3. The network

Open `network.json`, or the **Network** page of Studio:

![The network in Studio: the image, three Conv 2D blocks, then the answers](../images/read-plates/network.png)

```json
"pixels": { "type": "input", "from": "observation.plate" },
"conv1": { "type": "conv2d", "channels": 1, "height": 104, "width": 320, "kernel": 5, "stride": 2, "filters": 8, "activation": "relu" },
"conv2": { "type": "conv2d", "channels": 8, "height": 50, "width": 158, "kernel": 3, "stride": 2, "filters": 16, "activation": "relu" },
"conv3": { "type": "conv2d", "channels": 16, "height": 24, "width": 78, "kernel": 3, "stride": 2, "filters": 16, "activation": "relu" },
"read": { "type": "categorical_head" }
```

A **convolution** slides a small window over the image and looks for the same pattern everywhere. A `stride` of 2 divides the height and the width by about two. Here is what the first two layers of the trained AI make of a plate:

![The same plate seen by the eight filters of the first layer, then by the sixteen filters of the second](../images/read-plates/filters.png)

Some filters keep the outline of the characters, others their inside. Nobody set them: they come from the training. The last block, `read`, gives a score to each possible letter and digit, for the seven positions.

The program does not cut out the characters and does not straighten the image. The network receives the whole plate.

## 4. Train

One command starts both trainings, one after the other:

```sh
cmake --build build --config Release --target plates_train
```

It takes about a minute and a half on a processor with four cores.

![Six plates during imitation: almost every reading is wrong at first, then all are right](../images/read-plates/learning.gif)

Both AIs are then evaluated on 4,096 plates they have never seen:

| AI, in `build/learning/` | Right characters | Plates entirely right |
|---|---|---|
| `imitation.ppokit` | 99.68 % | 97.73 % |
| `imitation-ppo.ppokit` | 99.72 % | **98.02 %** |

**You should get** similar results. They are in `imitation.json` and `imitation-ppo.json`, under `aggregates`: `characters.mean` for the characters and `exact.rate` for the plates.

To start again, use a new build folder: the command refuses to overwrite an existing `build/learning/`.

## 5. Why two algorithms

**With PPO alone**, the AI must find everything by trial. At first it writes seven characters at random, and the reward tells it how many are right, but not which ones. In our run, it levels off at around 44 % of right characters, even after 1,500 updates.

**Imitation** starts from the right answers. The game knows the plate it has just drawn: it records 8,192 images with their answer, and the AI learns to give the same one. This is the role of `Teacher` in `environment.cpp`:

```cpp
void Teacher(float* action) const
{
    std::copy(current_.labels.begin(), current_.labels.end(), action);
}
```

These answers are only used for the training. The AI receives nothing but the pixels.

**PPO then goes on** from this copy. The AI reads new plates and receives the reward of the task. The settings in `learning/ppo.json` are very gentle, so as not to damage what it already knows:

| Setting | Here | What it does |
|---|---|---|
| `actor_learning_rate` | 0.000002 | very small corrections |
| `entropy_coefficient` | 0.001 | almost no random trials left |
| `critic_updates` | 3 | the first three updates only train the critic, which learns to predict the reward |

![The same plate read by both AIs. Imitation takes the O for a D; after PPO, the seven characters are right](../images/read-plates/after-ppo.png)

In our run, PPO corrected 15 plates and missed 3 that imitation read correctly. **The gain is small**: here, imitation does most of the work. The method is what matters. If you know the right answers, start by having them copied. Add PPO when the reward measures something the answers do not tell, as in [Copy a controller, then do better](copy-a-controller.md).

## 6. Watch it read

Open the project in Studio:

```sh
ppokit-studio .
```

1. In **Launch settings**, open the advanced settings.
2. In **Play with**, choose **Custom file**, then type `build/learning/imitation-ppo.ppokit`.
3. Click **Play**.

A red cell marks a wrong character. Then try `build/learning/imitation.ppokit` to see the AI before PPO.

## 7. The same steps in Studio

The **Train** button starts **PPO alone** if you change nothing. To run both trainings with the mouse, start from a new copy of the example, already built:

1. In **Training**, set **Learning algorithm** to **Imitation**.
2. Set **Minibatch size** to **64** and **Corrections per update** to **16**. In **Advanced settings**, set **Episodes kept aside** to **10** and **Seed** to **7**.
3. Under **Demonstrations**, ask for **8192** episodes, then click **Record the teacher**.
4. In **Launch settings**, set **Length** to **44**, then click **Train**.
5. Go back to **Training** and click **Improve the copy**. Set **Learning rate** to **0.000002** and **Exploration** to **0.001**. In **Launch settings**, set **Length** to **20**, then click **Train** again.

Studio records other plates than the command of step 4: your results may be slightly different.

## 8. Export it in C

```sh
ppokit-run export --project . --policy build/learning/imitation-ppo.ppokit --output plates.h
cc -std=c99 -O2 plates_test.c -o plates_test -lm
./plates_test
```

**You should see** `OK: 16 decisions and 2 refusals, 0 failed`: the C program makes the same decisions as the original AI. The network takes 3.2 MB of constants, without any library. The [demo of this page](../../plates.html) uses this C file, compiled for the browser: one reading takes a few milliseconds.

## 9. Your own images

| Your project | What to change |
|---|---|
| another text format | `names` and `categories` in `task.json`, then the random draws in `synthetic.hpp` |
| another image size | `size` in `task.json`, then `height` and `width` of the three convolutions |
| other fonts, shadows, tilted images | the drawing of the plate, in `synthetic.hpp` |
| your own images with their answers | reading your files instead of `Generate`, and the answers in `Teacher` |
| a single answer, such as "good part" or "defect" | one `categorical` action |

**An AI reads what it has learned to read.** This one has only seen drawn plates, sharp and straight. On 28 real photos, it finds only 59 % of the characters. For real photos, train it on images that look like them. The `README.md` file of the example explains how to try with a public set of photos.

Next: [Sort parts from a video](sort-parts.md) learns to recognise images without any answer, and [Network blocks](../reference/blocks.md#convolution-and-pooling) describes every setting of `conv2d`.
