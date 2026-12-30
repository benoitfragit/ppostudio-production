# Architecture

[Documentation](../README.md) › Reference

Cette page présente les éléments de PPOStudio, la façon dont ils communiquent et l'endroit où placer votre code. Elle s'adresse aux développeurs qui branchent un programme ou qui étendent PPOStudio. Elle décrit la version 2.5.

- [Vue d'ensemble](#vue-densemble)
- [Points d'entrée](#points-dentrée)
- [Trois façons de brancher un programme](#trois-façons-de-brancher-un-programme)
- [Un entraînement, pas à pas](#un-entraînement-pas-à-pas)
- [Les fichiers d'un entraînement](#les-fichiers-dun-entraînement)
- [Où brancher votre code](#où-brancher-votre-code)
- [Bon à savoir](#bon-à-savoir)

## Vue d'ensemble

![Studio modifie votre projet et lance ppokit-run. ppokit-run échange des observations et des actions avec votre programme et avec le moteur d'apprentissage, envoie des images au Viewer, écrit les sauvegardes et exporte l'agent dans un seul fichier C.](../../architecture/whole-fr.svg)

Ce qui est en rouge, vous l'écrivez ; le reste est fourni.

Trois choix expliquent tout le reste :

1. **Le dossier du projet fait office de contrat.** Studio et la ligne de commande lisent et écrivent les mêmes fichiers : utilisez l'un, l'autre, ou les deux.
2. **Votre programme et les réseaux ne se connaissent pas.** `ppokit-run` fait passer des tableaux de nombres de l'un aux autres, et `task.json` dit
   ce que signifie chaque nombre.
3. **Le réseau est construit au démarrage de l'entraînement**, à partir de `network.json`. Vous le modifiez sans compilateur.

## Points d'entrée

| Programme | À quoi il sert |
|---|---|
| `ppokit-studio` | l'application : dessiner le réseau, entraîner, suivre, comparer |
| `ppokit-run` | la même chose depuis un terminal : `train`, `eval`, `play`, `report`, `export` et [les autres commandes](cli.md) |
| `ppokit-viewer` | affiche une simulation en direct, ou relit un enregistrement |
| `ppokit-new` | écrit un nouveau projet qui s'entraîne déjà ([modèles de projet](templates.md)) |
| `ppokit-artifact` | dit ce que contient une sauvegarde, et si elle convient à un projet |

Pour un programme en C++, le point d'entrée est le [paquet CMake](cmake-package.md) : `find_package(PPOStudio CONFIG REQUIRED)`.

## Trois façons de brancher un programme

![Une classe C++ est chargée comme une bibliothèque par ppokit-run. Un fichier Python tourne dans son propre processus, à côté de ppokit-run. Un programme qui a sa propre boucle appelle directement le moteur d'apprentissage. Le moteur est le même dans les trois cas.](../../architecture/ways-fr.svg)

| Vous avez | Vous écrivez | Qui fait tourner la boucle | Commencez par |
|---|---|---|---|
| un jeu ou un simulateur en C++ qui peut tourner sans sa fenêtre | une classe avec `Reset` et `Step`, exportée par `PPOKIT_ENVIRONMENT` | `ppokit-run` | [Écrire votre projet](../tutorials/write-your-own-game.md) |
| un jeu ou un simulateur en Python | `game.py` avec une fonction `make()` (Gymnasium, ou PettingZoo pour une équipe) | `ppokit-run` | [Flappy Bird en Python](../tutorials/python-games.md) |
| un programme C++ qui doit garder sa boucle | des appels à `Act` et à `Learn` de `ppokit::host::Agent` | votre programme | [Utiliser votre propre boucle](../tutorials/your-own-loop.md) |

La troisième façon entraîne un seul agent dans une seule simulation, sans curriculum ni examen. Elle écrit les mêmes fichiers, donc Studio la suit aussi.

## Un entraînement, pas à pas

![Préparer : lire le projet, charger la simulation, construire le réseau. Puis, encore et encore : agir, apprendre, écrire un point sur les courbes et parfois une sauvegarde, et de temps en temps faire passer un examen dont le meilleur agent devient BEST.](../../architecture/loop-fr.svg)

- **Agir.** Le réseau reçoit les observations et choisit les actions ; la simulation répond par les observations suivantes et les récompenses.
- **Apprendre.** Quand assez de pas ont été joués, PPO, DQN ou SAC (un agent), ou MAPPO (une équipe), met le réseau à jour.
  [PPO pas à pas](../tutorials/ppo-step-by-step.md) suit une mise à jour nombre par nombre.
- **Écrire.** Chaque mise à jour ajoute une ligne au journal, et Studio la trace. Une sauvegarde remplace tous ses fichiers, ou aucun.
- **Examen.** Une suite du dossier `eval/` fixe les épisodes et les notes à atteindre. Le meilleur agent qui réussit devient BEST, même si l'entraînement
  se dégrade ensuite.

Pause, Stop et les poids des récompenses ne passent de Studio à l'entraînement que sur votre ordinateur.

## Les fichiers d'un entraînement

Tout se trouve dans `checkpoints/`, à côté de votre projet :

| Fichier | Contenu |
|---|---|
| `latest.ppokit` | tout ce qu'il faut pour continuer l'entraînement |
| `policy.ppokit` | l'agent seul, tel qu'il est maintenant |
| `best/` | le meilleur agent qui a réussi l'examen |
| `metrics.jsonl` | le journal, une ligne de JSON par mise à jour : facile à lire depuis vos propres outils |
| `history/` | les agents gardés en cours de route, avec `--history-every` |

`ppokit-run export` transforme un agent en un seul fichier C sans dépendance : voir [Exporter et distribuer votre agent](../guides/ship-your-agent.md).

## Où brancher votre code

| Pour ajouter | Utilisez | À savoir |
|---|---|---|
| un jeu ou un simulateur | l'une des trois façons ci-dessus | |
| un dessin de la simulation | `view/sdk.hpp` | l'entraînement ne l'attend pas |
| une couche dans le réseau | `network.json`, ou la page Network de Studio | [tous les blocs](blocks.md), sans compiler |
| un calcul à vous dans le réseau | [une bibliothèque de composants](blocks.md#dll-de-composants), avec `component/sdk.hpp` | il ne peut pas garder de mémoire, et `export` le refuse |
| votre propre moteur d'apprentissage | une bibliothèque qui répond à `network/network_abi.h`, nommée dans [`project.json`](project-files.md) | ni X-ray ni `export` pour ses agents |

Les bibliothèques que charge PPOStudio passent par des interfaces C qui portent un numéro de version : une bibliothèque compilée pour une autre version est donc refusée
avec un message. La page [Interface C++](cpp-api.md) donne la liste des en-têtes.

## Bon à savoir

- **Les calculs se font sur le processeur.** Aucune carte graphique n'est nécessaire, et l'apprentissage n'en utilise pas.
- **Cinq algorithmes : PPO, MAPPO, DQN, SAC et, depuis la version 2.5, l'imitation.** Pour un autre, il faut votre propre moteur d'apprentissage.
- **Davantage de threads changent la vitesse, pas le résultat** : voir [Accélérer l'entraînement](../guides/performance.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
