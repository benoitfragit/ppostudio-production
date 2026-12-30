# Interface C++

[Documentation](../README.md) › Reference

Les commentaires des en-têtes servent de référence : ils se trouvent dans `include/ppokit/` du [SDK](../../downloads.html?product=sdk).

## En-têtes publics

Incluez ceux-ci dans votre propre code.

| Pour | Incluez |
|---|---|
| écrire un environnement que `ppokit-run` entraîne | `environment/sdk.hpp`, `environment/opponent.h`, `environment/run_profile.h`, `runtime/step_end.hpp`, `runtime/step_outcome.hpp` |
| entraîner depuis votre propre boucle | `host/agent.hpp` |
| afficher la simulation dans le Viewer | `view/sdk.hpp`, `view/frames.hpp`, `view/replay.hpp`, `view/view_library.hpp`, `live/datagram.hpp` |
| ajouter un bloc ou une bibliothèque de réseau | `component/sdk.hpp`, `component/library.hpp`, `component/native_module.hpp`, `network/team_sdk.hpp` |
| faire jouer ou entraîner un modèle avec le moteur compilé, pour un agent ou pour une équipe | `network/network_library.hpp` |
| faire tourner une bibliothèque d'environnement depuis votre propre programme | `environment/environment_library.hpp`, `environment/python_game.hpp` |
| lire un projet, son curriculum et ses évaluations | `schema/project.hpp`, `schema/task_schema.hpp`, `schema/policy_reference.hpp`, `core/observation_normalization_spec.hpp`, `runtime/curriculum.hpp`, `runtime/promotion_window.hpp`, `eval/evaluation.hpp`, `eval/best_store.hpp` |
| lire et écrire sans risque des modèles et d'autres fichiers | `artifacts/artifact.hpp`, `artifacts/atomic_file.hpp`, `artifacts/random_state.hpp`, `artifacts/sha256.hpp` |
| appeler les interfaces C | `abi/step_end.h`, `abi/task_contract.h`, `component/abi.h`, `environment/environment_abi.h`, `network/network_abi.h`, `view/view_abi.h` |

Aucun autre en-tête n'est installé. Le moteur d'apprentissage est compilé dans `ppokit_graph_network` et dans les programmes. Un projet écrit pour la version 1.x peut inclure certains de ces autres en-têtes :
[De 1.x à 2.0](compatibility.md#de-la-1x-à-la-20) dit quoi utiliser à la place.

Le [paquet CMake](cmake-package.md) (`find_package(PPOStudio CONFIG REQUIRED)`) fournit `PPOKit::Core`
(en-têtes seuls), `PPOKit::ComponentSdk`, `PPOKit::Component`, `PPOKit::Artifacts`,
`PPOKit::Schema` (alias `PPOKit::Evaluation`), `PPOKit::Training`, `PPOKit::Network`,
`PPOKit::Live`, `PPOKit::Host` et `PPOKit::View`.

Les en-têtes de l'éditeur et de la ligne de commande sont réservés à Studio et aux outils.
Le SDK fournit la même liaison avec la tâche par `find_package`.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
