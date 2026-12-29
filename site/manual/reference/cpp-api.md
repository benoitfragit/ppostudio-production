# The C++ interface

[Documentation](../README.md) › Reference

The comments of the headers are the reference: they are in `include/ppokit/` of the [SDK](../../downloads.html?product=sdk).

## Public headers

Include these in your own code.

| To | Include |
|---|---|
| write an environment that `ppokit-run` trains | `environment/sdk.hpp`, `environment/opponent.h`, `environment/run_profile.h`, `runtime/step_end.hpp`, `runtime/step_outcome.hpp` |
| train from your own loop | `host/agent.hpp` |
| show the simulation in the viewer | `view/sdk.hpp`, `view/frames.hpp`, `view/replay.hpp`, `view/view_library.hpp`, `live/datagram.hpp` |
| add a block or a network library | `component/sdk.hpp`, `component/library.hpp`, `component/native_module.hpp`, `network/team_sdk.hpp` |
| play or train a model through the compiled engine, one agent or a team | `network/network_library.hpp` |
| run an environment library from your own program | `environment/environment_library.hpp`, `environment/python_game.hpp` |
| read a project, its curriculum and its evaluations | `schema/project.hpp`, `schema/task_schema.hpp`, `schema/policy_reference.hpp`, `core/observation_normalization_spec.hpp`, `runtime/curriculum.hpp`, `runtime/promotion_window.hpp`, `eval/evaluation.hpp`, `eval/best_store.hpp` |
| read and write models and other files safely | `artifacts/artifact.hpp`, `artifacts/atomic_file.hpp`, `artifacts/random_state.hpp`, `artifacts/sha256.hpp` |
| call the C interfaces | `abi/step_end.h`, `abi/task_contract.h`, `component/abi.h`, `environment/environment_abi.h`, `network/network_abi.h`, `view/view_abi.h` |

No other header is installed. The learning engine is compiled in `ppokit_graph_network` and in the programs. A project written for 1.x may include some of them:
[From 1.x to 2.0](compatibility.md#from-1x-to-20) says what to use instead.

The [CMake package](cmake-package.md) (`find_package(PPOStudio CONFIG REQUIRED)`) provides `PPOKit::Core`
(header-only), `PPOKit::ComponentSdk`, `PPOKit::Component`, `PPOKit::Artifacts`,
`PPOKit::Schema` (alias `PPOKit::Evaluation`), `PPOKit::Training`, `PPOKit::Network`,
`PPOKit::Live`, `PPOKit::Host` and `PPOKit::View`.

The editor and command-line headers are private to Studio and Tools.
The SDK provides the same task binding through `find_package`.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
