# Démarrage rapide : entraîner Pong depuis un terminal

[Documentation](../README.md) › Tutorials

Cinq étapes, d'un dossier vide à un agent qui gagne toutes les parties de test. L'entraînement dure environ 2 secondes. Vous n'écrivez aucun code.

![À gauche : la raquette non entraînée reste dans un coin et rate la balle. À droite : la raquette entraînée renvoie toutes les balles](../images/first-agent/before-after.gif)

Vous préférez les boutons ? [Votre premier agent, en images](first-agent.md) fait la même chose dans Studio.

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier `ppostudio` de votre dossier personnel ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Comptez ensuite environ 10 minutes.

Dans **chaque nouveau terminal**, tapez d'abord la ligne qui lui permet de trouver les programmes de PPOStudio. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer (il trouve aussi `cmake`), puis tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Vérifiez que tout fonctionne : `ppokit-run --help` doit afficher la liste de ses commandes.

| Étape | Commande | Vous allez |
|---|---|---|
| [1](#1-créer-votre-propre-projet-pong-et-compiler-sa-tâche) | `ppokit-new` | créer un projet et compiler son jeu |
| [2](#2-entraîner) | `ppokit-run train` | entraîner l'agent |
| [3](#3-le-vérifier-sur-des-graines-quil-na-jamais-rencontrées) | `ppokit-run eval` | le vérifier sur des parties qu'il n'a jamais rencontrées |
| [4](#4-regarder-comment-il-a-appris) | `ppokit-run timeline` | remonter le temps et le regarder apprendre |
| [5](#5-lire-le-rapport) | `ppokit-run report` | lire le rapport de l'entraînement |

## 1. Créer votre propre projet Pong et compiler sa tâche

Un projet est un dossier. Sa tâche est une petite bibliothèque C++, compilée une seule fois, dans ce dossier. Vous avez déjà créé un `mypong` dans Studio ? Utilisez ici un autre nom, par exemple `mypong2`, à chaque ligne. Si la première ligne répond que le dossier `agents` existe, continuez : ce n'est pas un problème.

```sh
mkdir "$HOME/agents"
cd "$HOME/agents"
ppokit-new mypong --template pong
cd "mypong"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

`ppokit-new` affiche les trois dernières lignes avec vos propres dossiers, puis la ligne de l'étape 2 : copiez-les. La compilation se termine par `Built target mypong_libraries` (ou par une ligne sur cette cible sous Windows). Elle copie `mypong_environment`, `mypong_visualiser` et `ppokit_graph_network` à côté de `project.json`. Les commandes sont les mêmes dans PowerShell.

## 2. Entraîner

```sh
ppokit-run train --project . --updates 800 --until-passed mypong_validation --history-every 10
```

```
Training environment seed 2, checkpoint every 10.
Training 'mypong' up to update 800.
update 1/800  episodes 8  mean return -0.75  explained variance 0.0416107
...
evaluation 'mypong_validation' at update 140: 32 episodes, not passed  [success.rate 0.3125 not met]
...
evaluation 'mypong_validation' at update 150: 32 episodes, passed, new BEST  [success.rate 1 ok]
Suite 'mypong_validation' passed at update 150, checkpoint saved.
Next:
  evaluate it:  ppokit-run eval --project . --suite mypong_confirmation
  watch it:     ppokit-run eval --replay --xray --project . --suite mypong_validation
                ppokit-viewer --view mypong_visualiser --replay checkpoints/evaluation_mypong_validation.ppkr
```

Cela a pris 2 secondes sur la machine qui a servi à écrire cette page. Vos numéros de mise à jour peuvent être différents : un autre processeur n'arrondit pas de la même façon. Ce qui doit être identique, c'est la ligne `Suite 'mypong_validation' passed`.

| Dans ces lignes | Signification |
|---|---|
| `update` | une étape d'apprentissage : l'agent joue 512 pas, puis se corrige |
| `episodes` | les parties qui se sont terminées pendant cette mise à jour |
| `mean return` | les points d'une partie, en moyenne : -1 pour une balle ratée tout de suite, 5 pour cinq balles renvoyées, soit une partie parfaite |
| `explained variance` | la justesse avec laquelle l'entraînement prévoit les points à venir : 1 est parfait, 0 ne vaut pas mieux que de toujours répondre la moyenne |
| `evaluation` | toutes les 10 mises à jour, un examen de 32 parties qui ne servent pas à apprendre. `success.rate 0.3125` signifie que 31 % ont été gagnées |
| `seed` | le nombre qui fixe le hasard : la même graine donne les mêmes parties |

`--until-passed` arrête l'entraînement dès que la suite de validation est réussie. `new BEST` : le projet garde son meilleur agent dans `checkpoints/best/`. `--history-every 10` garde une copie de la politique (la façon de jouer de l'agent) toutes les 10 mises à jour, pour l'étape 4. Les lignes après `Next:` sont prêtes à être copiées : la première est l'étape 3.

## 3. Le vérifier sur des graines qu'il n'a jamais rencontrées

```sh
ppokit-run eval --project . --suite mypong_confirmation
```

```
...
evaluation 'mypong_confirmation' at update 150: 64 episodes, passed  [success.rate 1 ok]
```

Il joue 64 autres parties. `passed` et `success.rate 1` : il les a toutes gagnées, il n'a donc pas seulement appris les parties du premier examen.

## 4. Regarder comment il a appris

```sh
ppokit-run timeline --xray --project . --suite mypong_validation
```

```
Timeline of 'mypong_validation': 16 snapshots, 32 episodes each.
...
update 0: mean return -0.625, not passed
...
update 100: mean return 3.09375, not passed
...
update 150: mean return 5, passed
Timeline: ./checkpoints/timeline/mypong_validation/timeline.json
```

`timeline` fait jouer les mêmes parties à chaque version gardée de l'agent, et les enregistre dans un fichier par version (`.ppkr`). `--xray` enregistre aussi ce que l'agent a vu et son degré de certitude, dans un fichier `.xray` à côté de chacun. Seule la version la plus récente peut afficher le score qu'elle attendait : le message qui le signale est normal.

Ouvrez la première version et la dernière dans le Viewer. Le nombre dans le nom est la mise à jour : prenez le dernier fichier de votre dossier.

```sh
T=checkpoints/timeline/mypong_validation
ppokit-viewer --view mypong_visualiser \
  --replay $T/00000000.ppkr --replay-label "update 0" \
  --replay $T/00000150.ppkr --replay-label "update 150"
```

Dans PowerShell :

```powershell
$T = "checkpoints/timeline/mypong_validation"
ppokit-viewer --view mypong_visualiser --replay "$T/00000000.ppkr" --replay-label "update 0" --replay "$T/00000150.ppkr" --replay-label "update 150"
```

| Touche | Effet |
|---|---|
| Page suivante, Page précédente | enregistrement suivant et précédent, au même pas |
| X | afficher ou masquer le Decision X-ray : probabilité d'aller à gauche, de rester, d'aller à droite ; ce que l'agent a observé ; les récompenses |
| Espace | mettre en pause et reprendre |
| Flèche gauche, flèche droite | reculer ou avancer d'une image |
| Flèche haut, flèche bas | doubler la vitesse ou la diviser par deux |
| Origine | revenir au début |

À la mise à jour 0, la raquette dérive pendant que la balle tombe à côté d'elle. À la mise à jour 150, elle attend sous la balle. Dans `ppokit-studio`, **Training → Time machine** fait la même chose avec un curseur.

## 5. Lire le rapport

```sh
ppokit-run report --project .
```

La commande affiche `./checkpoints/report.html` : une page autonome avec le verdict, les contrôles de santé, toutes les courbes et la signification de chacune. Ouvrez-la dans un navigateur : double-cliquez sur le fichier, ou tapez `xdg-open checkpoints/report.html` sous Linux, `start checkpoints\report.html` sous Windows.

**Une commande échoue ?** La page [Messages d'erreur](../guides/troubleshooting.md) donne les messages, leur cause et ce qu'il faut faire.

## Et ensuite ?

- [PPO pas à pas sur Pong](ppo-step-by-step.md) explique ce que vous venez de lancer.
- [Partir de zéro](from-scratch.md) écrit un projet entier, ligne par ligne.
- [Ligne de commande](../reference/cli.md) liste toutes les commandes.

---

[Toute la documentation](../README.md) · [Votre premier agent](first-agent.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
