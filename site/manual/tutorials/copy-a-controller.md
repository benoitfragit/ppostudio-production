# Copy a controller, then do better

[Documentation](../README.md) › Tutorials

Something already does the job: a controller, a program, a rule written by hand. The AI can first **copy** it, in a few seconds and
without any reward. Then it goes on alone, with the rewards, to do better. This is **learning by imitation**.

Here it copies the **PID** that holds the levels of [four tanks](four-tanks.md). Allow 15 minutes. You do not need to have followed the other page.

**You need**, once:

- **the C++ SDK of PPOStudio**, version 2.5 or later: [download it](../../downloads.html?product=sdk) and follow the steps of its page;
- **CMake and a C++ compiler**. On Linux: `sudo apt install cmake g++`. On Windows: Visual Studio 2022 with "Desktop development with C++".

In **each new terminal**, first type this line. On Linux:

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

On Windows, open **Developer PowerShell for VS 2022** from the Start menu, then type:

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

## 1. Get the example

Copy the example into your home folder, build it, then open it. On Windows, the same lines work in Developer PowerShell:

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/tanks" tanks_copy
cd tanks_copy
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-studio .
```

Did you build this example with an older version? Do this step again: the old one has no teacher.

## 2. Record the teacher

The **teacher** is what the AI will copy. In this example it is the PID, already tuned.

1. In Studio, open **Training**, tab **Settings**.
2. On the first line, **Learning algorithm**, choose **Imitation**.
3. Under **Demonstrations**, click **Record the teacher**.

![Imitation is chosen. Under Demonstrations, the number of episodes and the button Record the teacher](../images/copy-a-controller/record.png)

**You should see** "The teacher is recorded: Train copies it." at the top, and under **Demonstrations** 100 episodes, or 13200 decisions: 80 to learn from, 20 kept aside to check the copy.
These decisions are in `demonstrations/teacher.csv`, which you can open in a spreadsheet.

## 3. Copy

Click **Train**. It is over in a few seconds: the AI does not play, it reads the decisions of the teacher again.

![The curve of the copy, just above the line of the teacher](../images/copy-a-controller/copy.png)

**You should see** *Going well* on the first line, and the curve of the copy near the line "teacher". It is the level error in centimetres: lower is better. Ours is
4 % behind.

For the final exam, on 200 episodes never seen, leave Studio open and type in another terminal (with the line of the beginning):

```sh
cd "$HOME/tanks_copy"
ppokit-run eval --project . --suite tanks_confirmation --best
ppokit-run eval --project . --suite tanks_confirmation --teacher
```

The first command scores the copy: about 0.97 cm. The second scores the PID: 0.935 cm. Both print `not passed`, and this is normal: this exam asks to beat the PID.

## 4. Do better than the teacher

A copy is at best as good as its teacher. But it is a good place to start from.

1. Go back to **Training**, tab **Settings**.
2. At the bottom, under **Go further**, click **Improve the copy**. The algorithm is SAC again, with its former settings.
3. Click **Train**. It takes one to two minutes.

![The curve goes below the line of the teacher and stays there](../images/copy-a-controller/improve.png)

**You should see** the curve go below the line of the teacher. Take the exam again:

```sh
ppokit-run eval --project . --suite tanks_confirmation --best
```

**You should see** `level_error_cm.mean` near 0.85, and `passed`.

## 5. What the copy brings, and what it does not

Our measures over five trainings of 160,000 decisions, level error in centimetres:

| SAC starts from | Decisions to reach 0.88 | Final error | Five trainings |
|---|---|---|---|
| nothing | 80,000 | 0.861 | 0.842 to 0.894 |
| **the copy and its recordings** | **32,000** | **0.846** | 0.822 to 0.862 |

- **It learns faster.** This is what you want when each try is expensive. The 13,200 recorded decisions of the PID are not counted.
- **Nothing proves that it ends better**: 0.846 against 0.861 is less than the difference between two trainings.
- With PPO, the copy only gives a better start. Prefer SAC when it fits.

## 6. Copy your own teacher

| Your teacher | What you do |
|---|---|
| code, with a project in C++ | add `void Teacher(float* action)` to the class of `environment.cpp`, as in this example, then build again |
| code, with a [project in Python](python-games.md) | add `def teacher(game, observation)` to `game.py`; it returns the action |
| an AI already trained | `ppokit-run demonstrate --project . --best` |
| measures in a file | a `.csv` in `demonstrations/`, one line for each decision |

For a file, first record one episode of your simulation and open `teacher.csv`: use its columns and its units. Then check with:

```sh
ppokit-run demonstrations --project .
```

**The AI must see what its teacher sees.** A PID adds up its errors: an AI that does not receive this sum cannot copy it.
Imitation is for one agent, without a memory (`gru`, `lstm`).

[Which algorithm?](../guides/algorithms.md) compares imitation with the others. All the settings are in [Project files](../reference/project-files.md#imitation-and-improve).
