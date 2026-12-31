# Modèles de projet

[Documentation](../README.md) › Reference

`ppokit-new` écrit un projet qui s'entraîne déjà. Choisissez un modèle de projet avec `--template` ; `ppokit-new --list-templates` les décrit, et Studio les présente sous forme de cartes sous **From a template**. Pour un jeu à vous, partez plutôt d'un [projet vide](#un-projet-vide-à-partir-de-votre-tâche).

```
ppokit-new <name> [--into DIR] [--template NAME] [--curriculum]
ppokit-new <name> [--into DIR] --task FILE
ppokit-new --list-templates
```

![Trois modèles de projet une fois entraînés : une raquette renvoie une balle, trois agents couvrent trois cibles, un agent se souvient de la porte qu'une lampe a indiquée](../images/overview/templates.png)

`<name>` se compose de lettres minuscules, de chiffres et de `_`, et commence par une lettre. `--curriculum` active le curriculum généré (il est écrit dans tous les cas, désactivé).

| Modèle de projet | Ce qu'il enseigne | Réseau | Seuil de validation | Réussite mesurée |
|---|---|---|---|---|
| `reach` (par défaut) | PPO, actions continues | MLP, tête gaussienne | `myreach_smoke` : `success_rate >= 0.9`, `mean_length <= 30` | non chronométrée |
| `pong` | PPO, actions discrètes, un jeu à regarder | MLP 2×32, tête catégorielle | `success.rate >= 0.95` | 150, 150, 210 mises à jour ; environ 2 s |
| `team` | MAPPO : 3 agents, acteur partagé, critique d'équipe, ensembles masqués | encodeurs d'entités, attention, agrégation | `success.rate >= 0.9` | 80, 120, 50 mises à jour ; 11 à 22 s |
| `memory` | une politique récurrente (`gru`) : se souvenir d'un signal | dense + GRU 16 | `success.rate >= 0.95` | 70, 90, 90 mises à jour ; 1 à 3 s |

« Réussite mesurée » : graines 1, 2 et 3 de `training.json`, paquet installé, Release, Linux, 2 cœurs partagés avec une autre compilation. Le nombre de mises à jour est déterministe pour une graine ; les secondes sont indicatives. Pong, team et memory ont chacun une suite de confirmation sur 32 graines que l'entraînement ne voit jamais ; les neuf entraînements l'ont réussie (pong 1,0 / 1,0 / 1,0 ; team 0,984 / 0,891 / 0,906 ; memory 1,0 / 1,0 / 1,0). Trois graines montrent que l'apprentissage a lieu ; elles ne font pas une statistique.

## Compiler un projet issu d'un modèle

Un projet issu d'un modèle contient des sources C++ (la tâche, et un visualiseur pour le Viewer) : compilez-le une fois, dans son propre dossier. `ppokit-new` affiche ces lignes avec vos dossiers :

```sh
ppokit-new squad --template team
cd "squad"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

`$HOME/ppostudio` est le dossier où PPOStudio est installé : `ppokit-new` affiche le vrai chemin, et l'écrit dans le `README.md` du projet. Les commandes sont les mêmes dans PowerShell. La compilation copie les bibliothèques du projet (`<name>_environment`, `<name>_visualiser` pour les modèles de projet qui en ont un, et `ppokit_graph_network`) à côté de `project.json`. Relancez la dernière commande après chaque modification du C++ ou de `task.json`, ou quand l'une de ces copies manque.

Plusieurs projets peuvent partager une même compilation : un `CMakeLists.txt` placé dans le dossier parent, avec `add_subdirectory(<name>)`, fonctionne aussi. (Un projet qui ne se compile que de cette façon est un projet plus ancien : voir [Messages d'erreur](../guides/troubleshooting.md).)

`ppokit-new` affiche ensuite la ligne qui entraîne le projet. Pour le projet d'équipe généré, lancez les commandes suivantes. Pour le modèle de projet par défaut, utilisez les [commandes de reach](#reach) ci-dessous.

```sh
ppokit-run train --project . --updates 600 --until-passed squad_validation --history-every 10
ppokit-run eval --project . --suite squad_confirmation
ppokit-run eval --replay --xray --project . --suite squad_validation
ppokit-viewer --view squad_visualiser --replay checkpoints/evaluation_squad_validation.ppkr
```

Chaque projet a son propre `README.md` : la tâche, ce qu'il faut regarder pendant l'apprentissage, et comment vous l'approprier.

## L'agent BEST

Chaque modèle de projet garde son meilleur agent dans `checkpoints/best/` : la suite lancée pendant l'entraînement (`<name>_validation` ; `<name>_smoke` pour `reach`) déclare `"best"`. Un agent qui réussit l'évaluation remplace le BEST quand il réussit plus souvent, puis selon le second critère (`mean_return` ; `mean_length` pour `reach`). `ppokit-run play` et `export` utilisent le BEST dès qu'il existe ; `eval` utilise le dernier agent. Pour évaluer le BEST :

```sh
ppokit-run eval --project . --best --suite squad_validation
```

Modifiez les critères dans Studio, sous **Evaluation → Suite settings → Keep as BEST**, ou dans le fichier de la suite ([fichiers du projet](project-files.md)).

## reach

Un point se déplace vers une cible dans un plan : c'est le plus petit projet qui s'entraîne, et le point de départ de votre propre tâche. Créez-le et compilez-le :

```sh
ppokit-new myreach
cd "myreach"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation produit une seule bibliothèque, `myreach_environment`, et la copie avec `ppokit_graph_network` à côté de `project.json`. Sa seule suite, `myreach_smoke`, est lancée toutes les 10 mises à jour d'un entraînement. Entraînez (100 mises à jour ; `--updates N` pour un autre nombre), puis évaluez et jouez, avec les lignes que l'entraînement affiche quand il se termine :

```sh
ppokit-run train --project .
ppokit-run eval --project .
ppokit-run play --project .
```

```
evaluation 'myreach_smoke' at update 100: 20 episodes, passed  [success_rate 1 ok]  [mean_length 3.8 ok]
```

## pong

Une raquette renvoie une balle qui rebondit, en choisissant d'aller à gauche, de rester sur place ou d'aller à droite. Ce modèle de projet est expliqué en détail dans [PPO pas à pas](../tutorials/ppo-step-by-step.md). Le même jeu est fourni prêt à être entraîné, sans compilation, dans `share/PPOStudio/examples/pong` de l'installation.

## team

Trois agents doivent couvrir chacun une cible différente, avec des canaux de récompense partagés. Ce modèle de projet est expliqué dans [MAPPO pas à pas](../tutorials/mappo-step-by-step.md). Mesures : des agents aveugles à leurs coéquipiers (ensemble des coéquipiers masqué, `target_lead` mis à zéro) ne réussissent jamais en 600 mises à jour ; un critique qui ne voit que les caractéristiques de son propre agent réussit encore, environ 1,4 fois plus lentement (110 / 180 / 80 mises à jour). Le critique centralisé aide ; il n'est pas indispensable sur ce petit jeu.

## memory

Une lampe, allumée au premier pas seulement, indique quelle porte prendre au bout d'un couloir. Devant les portes, l'observation est la même des deux côtés : la politique doit donc se souvenir. L'acteur et le critique ont chacun un bloc `gru` de 16 ; l'entraînement utilise des séquences de `sequence_length` 16 pas.

Mesures : quand le GRU est remplacé par une couche dense de même largeur, l'agent ne réussit jamais en 500 mises à jour et la confirmation reste à 0,46 / 0,46 / 0,54 : autant tirer à pile ou face. Avec un `lstm` à la place du `gru`, il réussit à 40 / 80 / 110 mises à jour. Une politique à mémoire s'exporte en C (`ppokit-run export`), état compris. [Donner une mémoire à une IA](../tutorials/storm-lstm.md) va plus loin : ce tutoriel ouvre cet état et lit ce dont l'agent se souvient.

## Un projet vide à partir de votre tâche

Depuis la version 2.11, `--task FILE` prend votre propre `task.json` à la place d'un modèle. Le projet se compile et s'entraîne, et son jeu est laissé vide : `task.cpp` a une ligne à remplir pour chaque observation, action et récompense du fichier, avec son nom. **New project** fait la même chose dans Studio, après quatre questions : voir [Partir d'un projet vide](../tutorials/empty-project.md).

```sh
ppokit-new lander --task task.json
```

Par exemple, avec ce `task.json` :

```json
{
  "schema": "ppokit.task/1",
  "name": "lander",
  "observation": { "ship": { "fields": ["height", "speed"] } },
  "actions": { "engine": { "head": "bernoulli", "names": ["engine"] } },
  "rewards": { "landed": { "weight": 1.0 }, "crashed": { "weight": -1.0 } },
  "metrics": { "success": { "kind": "flag" } }
}
```

| La tâche peut avoir | Elle ne peut pas avoir |
|---|---|
| des observations, chaque valeur avec son nom | un ensemble d'entités, ou des valeurs sans nom |
| des actions de toute sorte : `gaussian`, `bernoulli`, `categorical` | plusieurs agents, ou une partie `critic` |
| des récompenses | un monde (`world`), ou des paramètres `scenario` |
| une mesure, `success`, qui dit si l'épisode est gagné | une autre mesure |

Quand la tâche a une partie de la colonne de droite, `ppokit-new` la nomme et n'écrit rien : partez d'un modèle, ou ajoutez cette partie une fois le projet écrit. Le projet nomme chaque valeur de `task.json` dans le C++, dans `lander_layout.hpp`, un fichier que chaque compilation réécrit.

## Curriculums

Chaque nouveau modèle de projet est fourni avec un `curriculum.json` à deux étapes, désactivé par défaut. Activez-le (**Environment → Curriculum** dans Studio, `ppokit-new --curriculum`, ou retirez `"curriculumEnabled": false` de `project.json`) et entraînez avec `--until-curriculum` :

```sh
ppokit-run train --project . --until-curriculum --history-every 10
```

```
Curriculum stage 1/2 'slow'.
Training 'mypong' until the curriculum completes.
curriculum: Maintained: 0/7 successes; validation requires 80% over 50 episodes.
...
The curriculum ended the training at update 371, checkpoint saved.
```

Mesuré sur la graine 1 : pong 371 mises à jour, team 53, memory 16 ; la validation et la confirmation sont réussies dans les trois cas. N'utilisez pas `--until-passed` seul avec un curriculum : Pong s'est alors arrêté à la mise à jour 180, encore dans sa première étape, et a échoué à sa confirmation (0,61).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
