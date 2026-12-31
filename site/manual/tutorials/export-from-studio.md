# Export an AI to C from Studio

[Documentation](../README.md) › Tutorials

Once the AI is trained, you can put it in your program as a single C file, without installing PPOStudio on the final machine. Since version 2.7, Studio creates this file and checks it: you do not need a terminal.

![In Evaluation, Export then C99 opens a window. After the check, the local test has passed and three files are saved.](../images/debug/export.gif)

The example is the drone of the tutorial [Debug your AI](debug-your-ai.md). The steps are the same for any trained project.

## 1. Open the export window

1. Open your project in Studio and wait for the end of any running training.
2. Click **Evaluation**, then **Export** and choose **C99**.

## 2. Choose the AI and the names

| Field | What you put |
|---|---|
| **Trained actor** | **LATEST** for the last version, **BEST** for the best one at the evaluation, or **Policy file** for a given snapshot |
| **Destination folder** | the folder to save in. By default, `export` in your project |
| **File name without .h** | the name of the file, for example `agent` |
| **C prefix in lowercase** | the start of the name of the functions. With `policy`, you will call `policy_act` |

## 3. Check

1. Tick **Compile and run the generated test locally**, if a C compiler is installed. Studio shows below the one it found. On Windows, start Studio from **Developer PowerShell for VS 2022** so that it finds the compiler of Visual Studio.
2. Click **Check compatibility**.

Studio exports the AI to a temporary folder, builds a small test, then compares the decisions of the C file with those of the original AI. Here is our result:

```text
Memory: 5136 bytes of constants, 4 per agent, 272 of arrays on the stack.
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

The 16 decisions compared are identical. The two refusals are intended: the test also checks that the file refuses invalid observations. If the number of decisions is 0, only the refusals were tested.

## 4. Save

1. Click **Save files**.
2. Click **Open folder** to see the three files:

| File | What it is for |
|---|---|
| `agent.h` | the AI. It is the only file to copy into your program |
| `agent_test.c` | the test, to run again on the final machine |
| `agent_report.md` | the memory used and the number of operations |

Studio never overwrites an existing file. If the name is taken, **Check compatibility** says so: type another name and check again.

## 5. Call the AI in your program

Save this program as `main.c`, beside `agent.h`:

```c
#define POLICY_IMPLEMENTATION
#include "agent.h"

#include <stdio.h>

int main(void)
{
    policy_state state;
    float observation[POLICY_OBSERVATION_SIZE] = {0.2f, 0.5f, 0.0f, 0.0f}; /* x, z, vx, vz */
    float action[POLICY_ACTION_SIZE];

    policy_reset(&state); /* at the start of each flight */
    if (policy_act(&state, observation, action) != POLICY_OK) return 1;
    printf("side %.2f, lift %.2f\n", action[0], action[1]);
    return 0;
}
```

Open a terminal in this folder. On Windows, use **Developer PowerShell for VS 2022** and type `cl main.c`, then `.\main`. On Linux:

```sh
cc main.c -o main -lm
./main
```

The program prints the two values chosen by the AI. Three rules to follow:

- **Give the same observations as in the training**, in the same order and with the same scale. For the drone, `x`, `vx` and `vz` are divided by 5, and the height becomes `(z - 5) / 5`.
- **Convert the actions as in your simulation.** For the drone, first limit each action between -1 and 1. The sideways thrust is then `4 * action[0]`, and the upward thrust `10 + 10 * action[1]`.
- **Keep one `policy_state` per agent** and call `policy_reset` at the start of each episode.

## In a terminal

```sh
ppokit-run export --project . --model LATEST --output export/agent.h --name policy
```

Building for an embedded board, possible errors and limits are described in [Ship your agent](../guides/ship-your-agent.md).
