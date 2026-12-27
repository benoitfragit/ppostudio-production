# Sort parts from a video: images and DQN

[Documentation](../README.md) › Tutorials

At the end of a production line, parts arrive on a conveyor in any order: screws, nuts, washers, gears, and some of them
are broken. A camera films the belt. The AI only receives this video, and turns a gate towards the right bin before each
part drops.

![The conveyor above, what the AI sees on the left, the five bins on the right](../images/sort-parts/line.gif)

Nobody tells the AI what a screw is, and there is no labelled photo. It tries bins, wins a point for a good one, loses a
point for a bad one, and learns to recognise the parts by itself.

On this page you train it, look at what it sees, then break it on purpose to understand what each choice brings. You do not
write the game: its files are in the SDK, and we open them one by one. Allow 45 minutes, most of it while the computer trains.

| Step | You open | You will |
|---|---|---|
| [1](#1-an-image-is-a-list-of-numbers) | | understand what the AI receives |
| [2](#2-get-the-line-running) | the folder | build the line |
| [3](#3-say-what-it-sees-and-does) | `task.json` | describe the video, the gate and the score |
| [4](#4-the-network-that-looks) | `network.json` | use convolutions |
| [5](#5-dqn-learn-from-the-past) | `training.json` | choose the DQN algorithm |
| [6](#6-train) | | train, and follow the progress |
| [7](#7-watch-it-work) | | give it an exam, and watch it sort |
| [8](#8-see-what-it-has-learned) | | look inside the network |
| [9](#9-break-it-to-understand) | `network.json` | remove the convolutions, then the video |
| [10](#10-export-it-in-c) | | export it in C |
| [11](#11-your-own-images) | | know what to change for your own problem |

**You need**, once:

- **the C++ SDK of PPOStudio**, version 2.2 or later, not the application alone: [download it](../../downloads.html?product=sdk) and follow the steps of that page: it goes in the folder `ppostudio` of your
  home folder;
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

## 1. An image is a list of numbers

The camera gives 40 x 24 pixels. Each pixel is one number, from 0 (black) to 1 (white). One picture is a list of
40 x 24 = **960 numbers**, row after row.

![The four parts, each beside its defect, at five angles](../images/sort-parts/parts.png)

A part never looks the same twice. It arrives at any angle and a little to one side. From one game to the next, the belt is lighter or
darker, the light comes from another side, and every pixel has noise. A rule such as "pixel 412 is bright, so it
is a nut" cannot work.

A defect is a small thing: a gear with missing teeth, a screw without its head, a washer cut open, a nut without its hole.

## 2. Get the line running

Copy the example into your home folder, then build it:

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/conveyor" conveyor
cd conveyor
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

On Windows, the same lines work in Developer PowerShell.

Two libraries appear beside `project.json`: the line (`conveyor_environment`) and its picture (`conveyor_visualiser`). You can
also open this folder in Studio: **Open project**, then `project.json`.

The line itself is in `environment.cpp`. You do not need to read it to go on. Three things to know:

- the belt moves at each step, and each game has its own speed;
- a game brings ten parts, two for each bin, in a random order;
- a part drops when its centre reaches the gate. It is then half out of the picture: the AI must decide a little before.

## 3. Say what it sees and does

Open `task.json`:

```json
"observation": {
  "before": { "size": 960 },
  "previous": { "size": 960 },
  "now": { "size": 960 }
},
"actions": {
  "gate": { "head": "categorical", "names": ["bin"], "categories": 5 }
},
"rewards": {
  "Right": { "label": "Part in its bin", "weight": 1.0 },
  "Wrong": { "label": "Part in a wrong bin", "weight": 1.0 }
}
```

**The video.** Three groups of 960 numbers: the picture now, the one two steps earlier, and the one four steps earlier. One
picture shows where a part is. Three pictures also show how fast it moves.

**The gate.** One choice out of five at each step: `categorical`, with 5 `categories`.

**The score.** One point for a part in its bin, one point lost otherwise. Between two parts, nothing. This is all the AI ever
learns about screws and nuts.

## 4. The network that looks

Open `network.json`, or the **Network** page of Studio:

![The network in Studio](../images/sort-parts/network.png)

```json
"video":    { "type": "concat" },
"see":      { "type": "conv2d", "channels": 3, "height": 24, "width": 40, "filters": 16, "kernel": 5, "stride": 2, "activation": "relu" },
"shape":    { "type": "conv2d", "channels": 16, "height": 10, "width": 18, "filters": 32, "kernel": 3, "stride": 2, "activation": "relu" },
"think":    { "type": "dense", "width": 128, "activation": "relu" },
"gate":     { "type": "categorical_head" }
```

`conv2d` is the block for images. A **filter** is a small window of 5 x 5 pixels that slides over the whole picture and looks for one
pattern, such as an edge or a corner. The same filter works everywhere: what it learned on the left of the picture is also true on the right.

| Setting | Here | Meaning |
|---|---|---|
| `channels` | 3 | the pictures that go in together: our three moments. A colour photo also has 3 |
| `height`, `width` | 24, 40 | the size of the picture |
| `kernel` | 5 | the side of the window |
| `stride` | 2 | the window moves by 2 pixels: the result is half as large |
| `filters` | 16 | how many patterns are looked for |

The first layer, `see`, finds simple patterns. The second, `shape`, combines them on a larger part of the picture: teeth, a head, a
hole. Then `think` decides, and `gate` gives one number per bin.

How do you find the `height` and `width` of the second layer? Without padding, a side of 24 with a kernel of 5 and a stride of 2 gives
(24 − 5) ÷ 2 + 1 = 10, rounded down. For 40, this gives 18. In Studio, the size is written under the block: you only copy it.

The file also has a `critic`. Only PPO uses it: DQN ignores it.

## 5. DQN: learn from the past

Open `training.json`. Its first line of settings is new:

```json
"algorithm": "dqn",
```

In Studio, it is the first line of the **Training** page:

![The Training page: the algorithm is the first choice](../images/sort-parts/training.png)

Without this line, PPOStudio uses **PPO**. PPO learns from what the agent has just done, then throws it away. **DQN** keeps what happened in a
**replay memory**, and learns from it again and again. Every part that dropped is seen many times: this is precious when images
make each step expensive.

What DQN learns is simple to say: for each bin, *how many points will I get if I choose it now?* These are the five numbers that
come out of the network. To play, it takes the largest.

| Setting | Here | Meaning |
|---|---|---|
| `replay_steps` | 30000 | the last 30,000 steps are kept |
| `rollout_steps` | 4096 | steps added to the memory at each update |
| `gradient_steps` | 1024 | lessons per update, each on 64 steps drawn at random |
| `gamma` | 0.5 | how far ahead it looks. The part drops within a few steps: no need to look far |
| `exploration_updates` | 10 | at first every choice is random; after 10 updates only 2 in 100 are |

**When to choose DQN?** One agent, one choice in a list, and a slow game or large images. For amounts (a steering wheel) and slow
steps, there is SAC. For a team or an LSTM, stay with PPO. [Which algorithm?](../guides/algorithms.md) compares them all.

## 6. Train

```sh
ppokit-run train --project . --updates 60 --history-every 5
```

It takes five to ten minutes on a processor with four cores, without a graphics card.

At first the gate moves at random, and one part in five falls in the right bin. Every 5 updates, an exam is played on 100 games that
the training never sees:

| Update | Parts in the right bin (`sorted.mean`) |
|---|---|
| 0 | 20 % (chance) |
| 5 | 82 % |
| 10 | 89 % |
| 20 | 94 % |
| 30 | 95 % |
| 60 | 97 % |

Your numbers may be a little different: two other trainings, started from other seeds, gave the same curve within a few points.

Most of the way is done in ten updates. The rest is slower: a defect looks almost like a good part, and each one is different.

`passed, new BEST` means that at least 95 % of the parts were in their bin: this version is kept.

## 7. Watch it work

The last exam uses 1,000 other games:

```sh
ppokit-run eval --project . --suite conveyor_confirmation --best
```

It prints `sorted.mean`, the share of the 10,000 parts that fell in the right bin. Three trainings gave 96.7, 97.0 and 97.1 %.
The share of each bin is in
`checkpoints/evaluation_conveyor_confirmation.json`, under `aggregates`. Here is the training that gave 97.0 %:

| Bin | Sorted |
|---|---|
| Washers | 99.8 % |
| Nuts | 99.5 % |
| Screws | 97.7 % |
| Gears | 96.7 % |
| Defects | 91.1 % |

**Read this table before you are happy with 97 %.** Nine defects in a hundred went to a good bin. On a real line, this is the
number that matters. A sharper camera is the first thing to try: at 40 x 24 pixels, a missing tooth is only a few pixels.

Then watch:

```sh
ppokit-run eval --project . --suite conveyor_validation --best --replay
ppokit-viewer --view conveyor_visualiser --replay checkpoints/evaluation_conveyor_validation.ppkr --replay-rate 6
```

At the bottom left is what the AI receives, nothing more. The yellow line is the gate. **Space** pauses, the arrows move by one step.
Look at the gate when a new part enters the picture: it often moves before the part is entirely visible.

## 8. See what it has learned

Here is what our network makes of a picture after its first layer (PPOStudio does not draw this for you). Each small image is one filter, and bright means "my pattern is here":

![Three parts, and what eight filters of the first layer answer](../images/sort-parts/filters.png)

The first layer looks at three moments at once. This is why some filters show the part at two places, or a part that has just left.

Nobody asked for these filters. Some follow edges of one direction, some light up on the metal, some on the belt. The training found
them because they help to win points.

## 9. Break it to understand

The best way to know what a choice brings is to remove it. Work on copies:

```sh
cmake -E copy_directory . ../conveyor_dense
cmake -E copy_directory . ../conveyor_photo
```

**Without convolutions.** In `conveyor_dense/network.json`, in the `actor`, replace `see` and `shape` by ordinary layers:

```json
"see":      { "type": "dense", "width": 16, "activation": "relu" },
"shape":    { "type": "dense", "width": 128, "activation": "relu" },
```

**Without the video.** In `conveyor_photo/network.json`, in the `actor`, keep the last picture only: remove the nodes `before`, `previous`
and `video` with their four edges, write `"channels": 1` in `see`, and add the edge `["now", "see"]`.

Train each copy the same way, with `--fresh` to start from zero:

```sh
ppokit-run train --project ../conveyor_dense --updates 60 --fresh
ppokit-run train --project ../conveyor_photo --updates 60 --fresh
```

Then give both copies the same exam of 1,000 games, without `--best`, because neither passes the 95 % gate:

```sh
ppokit-run eval --project ../conveyor_dense --suite conveyor_confirmation
ppokit-run eval --project ../conveyor_photo --suite conveyor_confirmation
```

`not passed` is expected here, and it is the result, not an error. We obtained:

| Network | All parts | Defects |
|---|---|---|
| Convolutions, three pictures | 97 % | 91 % |
| Ordinary layers, three pictures | 91 % | 73 % |
| Convolutions, one picture | 91 % | 71 % |

Look at the defects. Without convolutions, the network must learn a missing tooth again at each place of the picture. With one
picture, it does not know how fast the belt moves, and it judges each defect from one noisy look. Both still recognise most of the good
parts, but let **three times more** defects through. These are one training each: the exact numbers move a little from one run to the next.

## 10. Export it in C

A trained network is only multiplications and additions. PPOStudio writes it as one C file, without any library:

```sh
ppokit-run export --project . --output conveyor.h
cc -std=c99 -O2 conveyor_test.c -o conveyor_test -lm
./conveyor_test
```

The test program plays recorded pictures through the C code and compares each decision with the original network: they must be
identical. `conveyor_report.md` gives the memory it needs: here 550 KB of constants. The code is checked against MISRA C:2012 with cppcheck,
with the deviations listed in the report. [Ship your agent](../guides/ship-your-agent.md) explains how to call it.

**This is a game, not a machine.** Real parts have dirt, reflections and overlaps that our drawn camera does not. Before a
real line, train on pictures close to the real ones, test on many real parts, and keep a safety that does not depend on the AI.

## 11. Your own images

| Your problem | What to change |
|---|---|
| your parts, your camera | `environment.cpp`, in C++: `Camera` makes the picture, `Step` says whether the bin was right. This is a developer's work; a simulation in [Python](../../api.html#python) is possible too |
| another size of picture | `size` in `task.json`, then `height` and `width` of the layers |
| colour | three groups, red, green and blue, joined by `concat`: `channels` 3 |
| nothing moves | one picture is enough |
| small details are missed | more pixels, or a `stride` of 1 in the first layer |
| training is slow | fewer pixels first: the time grows with their number |
| a memory error | lower `replay_steps` |

Start small. If you can recognise the object in a 40 x 24 picture, so can the network.

Next: [Network blocks](../reference/blocks.md#convolution-and-pooling) describes every setting of `conv2d` and `pool2d`, and
[Project files](../reference/project-files.md#trainingjson) every setting of DQN.
