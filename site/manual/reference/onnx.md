# Exchange an AI with ONNX

[Documentation](../README.md) › Reference

Since version 2.9, PPOStudio writes a trained AI as an ONNX file. ONNX Runtime, and most tools that run neural
networks, read this format from Python, C#, Java or JavaScript. PPOStudio also reads an ONNX file back, so that you
can play it in your game. The conversion needs no GPU, no Python and no ONNX runtime.

For a C program without any library, use the [C99 export](../tutorials/export-from-studio.md) instead.

## From Studio

![The ONNX export in Studio: Evaluation, Export, ONNX, Check compatibility, Save file](../images/debug/onnx.gif)

1. Save your project. Open **Evaluation → Export → ONNX** and choose **LATEST**, **BEST** or **Policy file**.
2. Select **Check compatibility**. Studio runs the same command as the terminal on the saved files.
   **Save file** then writes the checked model. The default name is `export/agent.onnx`.
   **Copy file path** and **Open folder** help you find it.
3. To bring a model back, open the **...** menu of **Evaluation** and choose **Import ONNX**. **Use last export** takes the file you have just
   written. For another file, enter its path. Choose **Check compatibility**, read the message, then **Save file**.
   The default name is `import/agent.ppokit`.
4. **Use for Play** selects the imported file for the **Play** button of this window.
   To go back, choose **Launch settings → Advanced settings → Play with → BEST, else LATEST**.

An imported AI can play and be evaluated. It cannot resume training: **Train** still uses the checkpoint of the
project. An import never changes LATEST or BEST, and no existing file is replaced. Studio suggests the first free
name: `agent`, then `agent_2`.

## From the command line

Run these commands in the folder of a trained project, for example the Pong of the
[quickstart](../tutorials/quickstart.md).

```sh
ppokit-run export-onnx --project . --model LATEST --output export/agent.onnx
ppokit-run import-onnx --project . --input export/agent.onnx --output import/agent.ppokit
ppokit-run play --project . --policy import/agent.ppokit --episodes 1
```

- `--input` and `--output` are relative to the current folder. The extension is added when you leave it out.
  A file is limited to 128 MiB.
- The export accepts `--model BEST`, `--model LATEST` or `--policy FILE`. Without any of them it takes BEST,
  then LATEST.
- The critic, the optimizer and the random state of training stay in the project: the ONNX file only holds
  what is needed to decide.

## Run the exported model

The file holds a standard graph (IR 8, opset 17). For a team, call the model once for each active agent.
A block written as a custom component cannot be translated.

| Tensor | Direction | float32 shape | Meaning |
|---|---|---|---|
| `observation` | in | [1, N] | The raw observations, in the order of `task.json`. The graph normalizes them itself. |
| `memory` | in, with a GRU or an LSTM only | [1, H] | Zero at the start of an episode, one for each agent. |
| `action` | out | [1, M] | The commands, in the order of `task.json`. A category starts at zero. |
| `next_memory` | out, with a GRU or an LSTM only | [1, H] | Give it back as `memory` at the next decision of the same agent. |
| `status` | out | [1, 1] | 0 when the action is valid, 1 for invalid inputs, 2 when the network returns a value that is not a number. |

Use the action only when `status` is zero. Another runtime can round a calculation differently, and so choose
another action when two of them are almost equal: compare a few decisions on your target.

### Try Pong with Python

Install `numpy` and `onnxruntime`, then run this program from the folder of the Pong project, after the export.
The file names its inputs and its commands itself, in two lists of its metadata. Pong returns one category
from 0 to 2.

```python
import json
import numpy as np
import onnxruntime as ort

session = ort.InferenceSession("export/agent.onnx", providers=["CPUExecutionProvider"])
meta = session.get_modelmeta().custom_metadata_map
names = json.loads(meta["ppokit.observation.v1"])
commands = json.loads(meta["ppokit.action.v1"])
print(names, commands)

state = {"ball.ball_x": 0.1, "ball.ball_y": 0.6, "ball.ball_vx": 0.015,
         "ball.ball_vy": -0.02, "paddle.paddle_x": 0.0}
observation = np.array([[state[name] for name in names]], dtype=np.float32)
status, action = session.run(["status", "action"], {"observation": observation})
if status[0, 0] != 0:
    raise RuntimeError(f"Actor refused the observation (status {status[0, 0]})")
print(commands[0]["name"], int(action[0, 0]))
```

### With a memory

A network with a GRU or an LSTM keeps one memory for each agent. Put it back to zero when the episode or the
agent changes. This program sends two observations: replace the zeros with yours.

```python
import numpy as np
import onnxruntime as ort

session = ort.InferenceSession("export/agent.onnx", providers=["CPUExecutionProvider"])
shapes = {item.name: item.shape for item in session.get_inputs()}
memory = np.zeros(shapes["memory"], dtype=np.float32)
for step in range(2):
    observation = np.zeros(shapes["observation"], dtype=np.float32)
    status, action, next_memory = session.run(
        ["status", "action", "next_memory"], {"observation": observation, "memory": memory})
    if status[0, 0] != 0:
        raise RuntimeError(f"Actor refused step {step} (status {status[0, 0]})")
    print(action[0])
    memory = next_memory
```

## What the import accepts

### A file exported by PPOStudio

The file also holds the AI as PPOStudio saves it, with its SHA-256 sum. Imported into the project it comes from,
it gives back the original AI, byte for byte. Keep the original file: a tool that optimizes the graph can remove
this copy. The sums detect a damaged file. They do not prove who wrote it.

Since the file holds the whole AI, share it only if you mean to share the AI.

### A model from another tool

PPOStudio also reads a simple model made elsewhere, with PyTorch for example, when it matches a saved project
with one agent:

- one input and one output, in float32, of shape `[batch, values]`, with the weights inside the file;
- every observation of the task once, in its order, without normalization, action mask or conditional action;
- the same dense layers as the network of the project, with the activations Identity, Tanh, Relu, Elu,
  LeakyRelu or Sigmoid;
- the raw outputs of one head: the logits for a choice, without a final Softmax or Sigmoid, or the means for
  a continuous action.

PPOStudio checks the shapes. It cannot check the meaning of each value: the order of the observations and of the
actions must be that of your task.

With PyTorch, export the actor `m` alone and keep the weights in the file. This line is for the five observations
of Pong. A complete Stable-Baselines3 policy also returns a value and a probability: export only its actor.

```python
torch.onnx.export(m.eval(), torch.zeros(1, 5), "onefile.onnx", external_data=False)
```

Any other graph is refused with a sentence that says why: weights in a separate file, quantized weights,
a final Softmax, several outputs, or a layer whose size is not that of the project.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
