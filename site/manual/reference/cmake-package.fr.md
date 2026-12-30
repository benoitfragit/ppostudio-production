# Paquet CMake : utiliser PPOStudio depuis votre projet CMake

[Documentation](../README.md) › Reference

Votre programme est un projet CMake à part entière. Il trouve PPOStudio avec `find_package`, à partir du [SDK que vous avez téléchargé](../../downloads.html?product=sdk).
`ppokit-new <name>` écrit tout cela pour vous : lisez cette page pour le faire à la main.

- [Avec un PPOStudio installé](#avec-un-ppostudio-installé)
- [Ce que fournit le paquet](#ce-que-fournit-le-paquet)
- [Réseaux pour rl_tools](#réseaux-pour-rl_tools)

## Avec un PPOStudio installé

```cmake
cmake_minimum_required(VERSION 3.21)
project(MyGame LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

add_library(my_game_environment SHARED environment.cpp)
target_link_libraries(my_game_environment PRIVATE PPOKit::Core nlohmann_json::nlohmann_json)
set_target_properties(my_game_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
ppokit_bind_task_contract(TARGET my_game_environment TASK task.json HEADER my_game_layout.hpp)

# ppokit-run and ppokit-studio look for the libraries beside project.json: every build copies them there.
add_custom_target(my_game_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different
        "$<TARGET_FILE:my_game_environment>" "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS my_game_environment
    VERBATIM)
```

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="<where PPOStudio is installed>"
cmake --build build --config Release
```

`ppokit-new` écrit ce fichier, et affiche les deux commandes avec le chemin de votre installation.

Votre projet fournit son propre environnement et son `task.json`. Le SDK génère la disposition et l'implémentation de `ppokit_task_semantic_hash()` dans votre dossier de compilation, grâce à `ppokit_bind_task_contract`. Tous les chemins vers les fichiers internes du SDK restent à l'intérieur de PPOStudio.

## Ce que fournit le paquet

- des bibliothèques : `PPOKit::Core`, `PPOKit::ComponentSdk`, `PPOKit::Component`, `PPOKit::Artifacts`, `PPOKit::Schema` (alias `PPOKit::Evaluation`), `PPOKit::Training`, `PPOKit::Network`, `PPOKit::Live`, `PPOKit::Host`, `PPOKit::View`. `PPOKit::Host` a besoin de la bibliothèque `ppokit_graph_network` quand le programme s'exécute ([Utiliser votre propre boucle](../tutorials/your-own-loop.md) indique où la placer) ;
- des programmes importés : `ppokit-run`, `ppokit-new`, `ppokit-codegen`, `ppokit-artifact`, `ppokit_graph_network`, `ppokit-studio`, `ppokit-viewer` ;
- des fonctions de `PPOKitTask.cmake` : `ppokit_bind_task_contract`, `ppokit_generate_task_layout`, `ppokit_generate_networks`, `ppokit_embed_files`, `ppokit_register_program`, `ppokit_write_program_registry`.

Le paquet accepte une demande qui porte sur la même version majeure : `find_package(PPOStudio 2.0)` trouve toutes les versions 2.x et refuse les versions 1.x. Sans numéro, il accepte n'importe quelle version.

## Réseaux pour rl_tools

La plupart des projets n'ont jamais besoin de `ppokit_generate_networks`, ni de la commande que cette fonction appelle, `ppokit-codegen networks`. Toutes deux servent dans un seul cas : un programme C++ qui apporte rl_tools, une autre bibliothèque d'apprentissage en C++, et qui veut les types de ses réseaux. Ces types sont ceux de rl_tools au commit [`63a7520`](https://github.com/rl-tools/rl-tools/tree/63a7520b2d0d967920ff14c7336ce4f7d682c21c) : les versions plus récentes les ont renommés. La commande lit un format plus ancien, `ppokit.graph/1`, qui décrit des réseaux simples pour des actions continues ou de type oui ou non :

```json
{
  "schema": "ppokit.graph/1",
  "actor":  { "model": "mlp", "hidden": { "layers": 2, "width": 64 }, "activation": "tanh" },
  "critic": { "model": "mlp", "hidden": { "layers": 2, "width": 64 }, "activation": "tanh" }
}
```

Le `network.json` d'un projet, dessiné dans Studio ou écrit par `ppokit-new`, utilise `ppokit.graph/2`. La commande le refuse, et il ne manque rien pour autant : `ppokit-run` lit ce fichier directement, sans en-tête généré.
Pour utiliser un réseau entraîné dans votre propre code C, consultez [Exporter et distribuer votre agent](../guides/ship-your-agent.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
