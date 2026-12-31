# Compatibility promise

[Documentation](../README.md) › Reference

What a new version of PPOStudio may change in your projects, and what it never changes.

## Bit-identical defaults

Every option added since the first release is off unless you
write its key. A project that sets none of them trains to the same checkpoint bytes, the
same journal and the same replays as before. The number of threads (`--threads`) and the
batch size of the engine change the speed and nothing else. A test compares the identity
and the numbers of the fixture networks with their recorded values.

## File formats are versioned

Every file starts with its schema (`ppokit.project/1`,
`ppokit.task/1`, `ppokit.graph/2`, `ppokit.train/1`, `ppokit.eval/1`, `ppokit.artifact/1`
for checkpoints, ...; the full list is in [Project files](project-files.md)).
A file of another version is refused with a message, never misread.

A checkpoint records the task and the network it was trained for. Loading it with another
task or network is refused, and the message says what changed.

## Binary interfaces are numbered

Environment ABI 8, network ABI 6, view ABI 2,
component ABI 1. A library built for another number is refused with "rebuild it"; nothing
is loaded on a guess. Rebuilding your library against the new headers is enough.

## C++ headers

The [public headers](cpp-api.md#public-headers) are the only ones installed. A program written for 2.x compiles with every later
2.x. A public header, or a name it declares, leaves in a major version, not before.

## From 2.10 to 2.11

Nothing to change or rebuild: models, projects, journals and replays keep their formats. Three things to know:

- **Several PCs**: install the same version on each of them. Version 2.11 does not share its work with 2.10.
- **Options that did nothing** are now refused, with the reason. For example `--evaluate-every` when no suite runs during a training.
- **The name `ppokit`** is no longer accepted for a new project: it is the name of the libraries that the project uses.

## From 2.9 to 2.10

Nothing to change or rebuild: models, projects, journals and replays keep their formats. Version 2.10 can [share the work between several PCs](../tutorials/several-computers.md).
All these PCs must have the same version. A project that writes [`"random": "per_environment"`](project-files.md#share-a-training) does not open in 2.9.

## From 2.8 to 2.9

Nothing to change or build again: models, projects, journals and replays keep their formats. Version 2.9 adds the
[ONNX export and import](onnx.md).

## From 2.6 to 2.8

Nothing to change or build again for 2.7 or 2.8: models, projects, journals and replays are read as before. An ordinary training gives the same
numbers as with 2.6.1, to the last bit. A game exports one more function only to use [self-play](../tutorials/self-play.md).

## From 2.5 to 2.6

Nothing to change or build again: models, projects, journals and replays of 2.5 are read as before. A network that uses a `select` block on a
[set](blocks.md#select-by-name) does not open in 2.5. There is no version 2.6.0: the first one is 2.6.1.

## From 2.4 to 2.5

From 2.5.0 to 2.5.1 and 2.5.2, nothing to change or build again. Since 2.5.2, a damaged file that holds an impossible number is refused, and
there are limits far above what is used: 1,024 layers in an `mlp` block, 1,048,576 for a width or another size of a block, 16,777,216 seeds in an evaluation.

Models, projects, journals and replays of 2.4 are read as before. **Build your projects again**: the learning code is in the library copied in
each project, and an old one keeps the behaviour of 2.4.

An ordinary PPO or MAPPO training gives the same numbers, to the last bit. A training may differ when it met one of the faults corrected in 2.5: MAPPO with
advantages that are nearly equal, steps far beyond `target_kl`, `value_clip` together with `value_normalization: "running"`, and SAC resumed in short sessions, which now learns.

A project that uses `"algorithm": "imitation"` or a section `improve` in `training.json` needs 2.5.

## From 2.3 to 2.4

Nothing to change. Models, projects, journals, replays and built environment libraries of 2.3 are read as before. A training gives the
same bytes, and the C files exported from a model are the same.

A project that uses the algorithm `sac`, `"map": "tanh"` in `task.json` or an input `"from": "action"` in `network.json` needs 2.4.
Changing the `map` of an action changes its meaning: the models trained before no longer load, and the environment must be built again.

## From 2.2 to 2.3

Nothing to change. Models, projects, journals, replays and built environment libraries of 2.2 are read as before, and a training gives the
same bytes. The new key `loss` of the `dqn` section is optional: a project that uses it needs 2.3.

## From 2.1 to 2.2

Nothing to change. Models, projects, journals, replays and built environment libraries of 2.1 are read as before. A training started from zero
or resumed gives the same bytes, and the C files exported from a model are the same.

The new key `algorithm` of [`training.json`](project-files.md) is optional. A project that uses it, or a `dqn` section, needs 2.2.

## From 2.0 to 2.1

Models, projects, journals, replays and built environment libraries of 2.0 are read as before. A training started from zero gives the
same bytes, except for a team with a memory (`gru`, `lstm`) whose agents leave and come back during an episode: such an agent now
starts again with an empty memory in training, as it does in evaluation.

| With 2.1 | What to do |
|---|---|
| a resumed training draws new episodes, so its numbers differ from those of the same resume with 2.0 | nothing |
| a misspelt key or a missing suite in `curriculum.json` is refused | correct the key that the message names |
| a key written twice in a project file is refused | keep one |
| an option that the command does not read is refused | remove it from your script |
| `sweep` exits with code 1 when no run was evaluated | read the `run.log` files |
| a Python agent that joins its team during an episode is refused | give every agent at the reset |

## From 1.x to 2.0

Version 2.0 stopped installing the headers of the learning engine. Models, project files, journals and built environment libraries are
read as before: only C++ sources and `CMakeLists.txt` may need a change. Install 2.0 in a new folder, or rename the old one first:
otherwise the files that 2.0 no longer has stay there, rl_tools among them. Do not delete the old folder before you have moved your projects
out of it: on Windows it may hold them.

| Your 1.x project has | With 2.0 |
|---|---|
| `ppokit/runtime/collector.hpp` or `rollout.hpp` in a project | `ppokit/runtime/step_outcome.hpp` (`StepOutcome`) or `ppokit/runtime/step_end.hpp` (`StepEnd`) |
| `ppokit/core/observation_normalizer.hpp` | `ppokit/core/observation_normalization_spec.hpp`, for the `"normalize"` key of `task.json` |
| `GraphLearner` to play a trained model | `network::Policy`, or `network::TeamPolicy` for a team, in `ppokit/network/network_library.hpp` |
| `GraphLearner` or `HostedTrainer` to train inside a program | `host::Agent` in `ppokit/host/agent.hpp`, or `network::Learner` and `network::TeamLearner` |
| a network library built with `ppokit_add_network_library` | `ppokit_graph_network`, the same for every project |
| `core/gae.hpp`, `graph/`, `heads/` or another header of the engine | no replacement: `ppokit_graph_network` does this work |
| `PPOKit::BackendRltools`, `RLtools::Core` | bring rl_tools yourself; `ppokit_generate_networks` still writes its types, [from a `ppokit.graph/1` file only](cmake-package.md#networks-for-rl_tools) |
| `find_package(PPOStudio 1.0)` | `find_package(PPOStudio 2.0)`, or no number |
| a missing name such as `std::sqrt` | include its own header, here `<cmath>`: the engine brought it before |

## Not promised

Results are deterministic on one machine and one build. Another compiler
or math library may change the last bit of `tanh` or `exp`, and so the trained weights.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
