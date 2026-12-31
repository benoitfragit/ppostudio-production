# Compatibilité : nos engagements

[Documentation](../README.md) › Reference

Ce qu'une nouvelle version de PPOStudio peut changer dans vos projets, et ce qu'elle ne change jamais.

## Des réglages par défaut identiques au bit près

Toute option ajoutée depuis la première version reste désactivée tant que vous n'écrivez pas
sa clé. Un projet qui n'en utilise aucune s'entraîne comme avant : mêmes octets dans les sauvegardes,
même journal, mêmes enregistrements. Le nombre de threads (`--threads`) et la taille des lots du
moteur changent la vitesse, et rien d'autre. Un test compare l'identité et les nombres des réseaux
témoins avec leurs valeurs enregistrées.

## Les formats de fichier sont versionnés

Chaque fichier commence par son schéma (`ppokit.project/1`,
`ppokit.task/1`, `ppokit.graph/2`, `ppokit.train/1`, `ppokit.eval/1`, `ppokit.artifact/1`
pour les sauvegardes, ... ; la liste complète se trouve dans [Fichiers du projet](project-files.md)).
Un fichier d'une autre version est refusé avec un message. Il n'est jamais lu de travers.

Une sauvegarde enregistre la tâche et le réseau pour lesquels elle a été entraînée. La charger avec une
autre tâche ou un autre réseau est refusé, et le message dit ce qui a changé.

## Les interfaces binaires sont numérotées

ABI d'environnement 8, ABI de réseau 6, ABI d'affichage 2,
ABI de composant 1. Une bibliothèque compilée pour un autre numéro est refusée avec « rebuild it » ; rien
n'est chargé au jugé. Il suffit de recompiler votre bibliothèque avec les nouveaux en-têtes.

## En-têtes C++

Les [en-têtes publics](cpp-api.md#en-têtes-publics) sont les seuls installés. Un programme écrit pour une version 2.x se compile avec toutes
les versions 2.x suivantes. Un en-tête public, ou un nom qu'il déclare, disparaît dans une version majeure, pas avant.

## De la 2.10 à la 2.11

Rien à modifier ni à recompiler : les modèles, les projets, les journaux et les enregistrements gardent leurs formats. Trois choses à savoir :

- **Plusieurs PC** : installez la même version sur chacun. La version 2.11 ne partage pas son travail avec la 2.10.
- **Les options sans effet** sont maintenant refusées, avec la raison. Par exemple `--evaluate-every` quand aucune suite ne tourne pendant l'entraînement.
- **Le nom `ppokit`** n'est plus accepté pour un nouveau projet : c'est celui des bibliothèques que le projet utilise.

## De la 2.9 à la 2.10

Rien à modifier ni à recompiler : les modèles, les projets, les journaux et les enregistrements gardent leurs formats. La version 2.10 permet de [partager le travail entre plusieurs PC](../tutorials/several-computers.md).
Tous ces PC doivent avoir la même version. Un projet qui écrit [`"random": "per_environment"`](project-files.md#partager-un-entraînement) ne s'ouvre pas dans la 2.9.

## De la 2.8 à la 2.9

Rien à modifier ni à recompiler : les modèles, les projets, les journaux et les enregistrements gardent leurs formats. La version 2.9 ajoute
l'[export et l'import ONNX](onnx.md).

## De la 2.6 à la 2.8

Rien à modifier ni à recompiler pour la 2.7 ou la 2.8 : les modèles, les projets, les journaux et les enregistrements sont lus comme avant. Un entraînement ordinaire donne les mêmes
nombres qu'avec la 2.6.1, au bit près. Un jeu n'exporte une fonction de plus que pour utiliser le [self-play](../tutorials/self-play.md).

## De la 2.5 à la 2.6

Rien à modifier ni à recompiler : les modèles, les projets, les journaux et les enregistrements de la 2.5 sont lus comme avant. Un réseau qui utilise un bloc `select` sur un
[ensemble](blocks.md#sélectionner-par-nom) ne s'ouvre pas dans la 2.5. Il n'existe pas de version 2.6.0 : la première est la 2.6.1.

## De la 2.4 à la 2.5

De la 2.5.0 à la 2.5.1 et à la 2.5.2, rien à modifier ni à recompiler. Depuis la 2.5.2, un fichier endommagé qui contient un nombre impossible est refusé, et
il existe des limites très au-dessus de ce qui sert en pratique : 1 024 couches dans un bloc `mlp`, 1 048 576 pour une largeur ou une autre taille d'un bloc, 16 777 216 graines dans une évaluation.

Les modèles, les projets, les journaux et les enregistrements de la 2.4 sont lus comme avant. **Recompilez vos projets** : le code d'apprentissage se trouve dans la bibliothèque copiée dans
chaque projet, et une ancienne bibliothèque garde le comportement de la 2.4.

Un entraînement PPO ou MAPPO ordinaire donne les mêmes nombres, au bit près. Un entraînement peut différer s'il rencontrait l'un des défauts corrigés dans la 2.5 : MAPPO avec
des avantages presque égaux, des corrections très au-delà de `target_kl`, `value_clip` associé à `value_normalization: "running"`, et SAC repris par courtes sessions, qui apprend désormais.

Un projet qui utilise `"algorithm": "imitation"` ou une section `improve` dans `training.json` demande la 2.5.

## De la 2.3 à la 2.4

Rien à modifier. Les modèles, les projets, les journaux, les enregistrements et les bibliothèques d'environnement compilées de la 2.3 sont lus comme avant. Un entraînement donne les
mêmes octets, et les fichiers C exportés à partir d'un modèle sont les mêmes.

Un projet qui utilise l'algorithme `sac`, `"map": "tanh"` dans `task.json` ou une entrée `"from": "action"` dans `network.json` demande la 2.4.
Changer le `map` d'une action change son sens : les modèles entraînés auparavant ne se chargent plus, et l'environnement doit être recompilé.

## De la 2.2 à la 2.3

Rien à modifier. Les modèles, les projets, les journaux, les enregistrements et les bibliothèques d'environnement compilées de la 2.2 sont lus comme avant, et un entraînement donne les
mêmes octets. La nouvelle clé `loss` de la section `dqn` est facultative : un projet qui l'utilise demande la 2.3.

## De la 2.1 à la 2.2

Rien à modifier. Les modèles, les projets, les journaux, les enregistrements et les bibliothèques d'environnement compilées de la 2.1 sont lus comme avant. Un entraînement, parti de zéro
ou repris, donne les mêmes octets, et les fichiers C exportés à partir d'un modèle sont les mêmes.

La nouvelle clé `algorithm` de [`training.json`](project-files.md) est facultative. Un projet qui l'utilise, ou qui contient une section `dqn`, demande la 2.2.

## De la 2.0 à la 2.1

Les modèles, les projets, les journaux, les enregistrements et les bibliothèques d'environnement compilées de la 2.0 sont lus comme avant. Un entraînement parti de zéro donne les
mêmes octets, sauf pour une équipe dotée d'une mémoire (`gru`, `lstm`) dont les agents sortent et reviennent pendant un épisode : un tel agent
repart désormais avec une mémoire vide à l'entraînement, comme il le fait en évaluation.

| Avec la 2.1 | Que faire |
|---|---|
| un entraînement repris tire de nouveaux épisodes : ses nombres diffèrent donc de ceux de la même reprise avec la 2.0 | rien |
| une clé mal orthographiée ou une suite manquante dans `curriculum.json` est refusée | corrigez la clé que nomme le message |
| une clé écrite deux fois dans un fichier de projet est refusée | n'en gardez qu'une |
| une option que la commande ne lit pas est refusée | retirez-la de votre script |
| `sweep` se termine avec le code 1 quand aucun essai n'a été évalué | lisez les fichiers `run.log` |
| un agent Python qui rejoint son équipe pendant un épisode est refusé | donnez tous les agents à la réinitialisation |

## De la 1.x à la 2.0

La version 2.0 n'installe plus les en-têtes du moteur d'apprentissage. Les modèles, les fichiers de projet, les journaux et les bibliothèques d'environnement compilées sont
lus comme avant : seuls les sources C++ et `CMakeLists.txt` peuvent demander une modification. Installez la 2.0 dans un nouveau dossier, ou renommez d'abord l'ancien :
sinon, les fichiers que la 2.0 n'a plus y restent, rl_tools compris. Ne supprimez pas l'ancien dossier avant d'en avoir sorti vos projets :
sous Windows, il peut les contenir.

| Votre projet 1.x contient | Avec la 2.0 |
|---|---|
| `ppokit/runtime/collector.hpp` ou `rollout.hpp` dans un projet | `ppokit/runtime/step_outcome.hpp` (`StepOutcome`) ou `ppokit/runtime/step_end.hpp` (`StepEnd`) |
| `ppokit/core/observation_normalizer.hpp` | `ppokit/core/observation_normalization_spec.hpp`, pour la clé `"normalize"` de `task.json` |
| `GraphLearner` pour faire jouer un modèle entraîné | `network::Policy`, ou `network::TeamPolicy` pour une équipe, dans `ppokit/network/network_library.hpp` |
| `GraphLearner` ou `HostedTrainer` pour entraîner à l'intérieur d'un programme | `host::Agent` dans `ppokit/host/agent.hpp`, ou `network::Learner` et `network::TeamLearner` |
| une bibliothèque de réseau compilée avec `ppokit_add_network_library` | `ppokit_graph_network`, la même pour tous les projets |
| `core/gae.hpp`, `graph/`, `heads/` ou un autre en-tête du moteur | pas de remplacement : `ppokit_graph_network` fait ce travail |
| `PPOKit::BackendRltools`, `RLtools::Core` | apportez rl_tools vous-même ; `ppokit_generate_networks` écrit toujours ses types, [à partir d'un fichier `ppokit.graph/1` seulement](cmake-package.md#réseaux-pour-rl_tools) |
| `find_package(PPOStudio 1.0)` | `find_package(PPOStudio 2.0)`, ou sans numéro |
| un nom manquant, comme `std::sqrt` | incluez son propre en-tête, ici `<cmath>` : le moteur l'apportait auparavant |

## Ce que nous ne promettons pas

Les résultats sont déterministes sur une même machine et avec une même compilation. Un autre compilateur
ou une autre bibliothèque mathématique peut changer le dernier bit de `tanh` ou de `exp`, et donc les poids entraînés.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
