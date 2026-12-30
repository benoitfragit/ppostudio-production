# Apprendre à un robot à marcher, puis à courir

[Documentation](../README.md) › Tutorials

![Le même robot trois fois : il boite sur une jambe, il marche sur les deux, il court](../images/walking-robot/robot-three-gaits.gif)

Un robot à deux jambes, six moteurs, et personne pour lui dire comment marcher. Il apprend seul, sur votre ordinateur, sans carte graphique.
Au début, il boite. Vous trouvez pourquoi, vous corrigez ce que vous aviez demandé, et il court.

Le robot vit dans [MuJoCo](https://mujoco.org), un moteur physique utilisé en robotique. Le programme a sa propre boucle : PPOStudio ne
la fait jamais tourner, il prend seulement la place du pilote, comme dans [Utiliser votre propre boucle](your-own-loop.md).

| Étape | Vous allez |
|---|---|
| [1](#1-compiler-le-robot) | compiler le robot |
| [2](#2-premier-essai-avancer) | lui demander d'avancer, et le voir boiter |
| [3](#3-pourquoi-il-boite) | trouver pourquoi |
| [4](#4-deuxième-essai-un-métronome-et-un-miroir) | le faire marcher sur ses deux jambes |
| [5](#5-troisième-essai-courir) | le faire courir |
| [6](#6-regarder-le-code) | lire la boucle et brancher Studio |
| [7](#7-votre-propre-robot) | remplacer le robot par le vôtre |

| Mot | Sens |
|---|---|
| **agent** | le programme qui apprend : il voit des nombres et commande les moteurs |
| **récompense** | des points que l'agent reçoit à chaque pas. Il apprend à en obtenir davantage |
| **poids** | combien compte une récompense |
| **mise à jour** | une étape d'apprentissage, après 4096 pas du robot |
| **allure** | une façon de se déplacer : boiter, marcher, courir |
| **foulée** | un pas de la jambe droite, puis un de la jambe gauche |

Il vous faut Windows ou Linux sur un PC ordinaire (x86-64), un compilateur C++, CMake, et PPOStudio installé dans `$HOME/ppostudio`
(voir [Installation](../../downloads.html?product=sdk)).

## 1. Compiler le robot

```sh
cp -r "$HOME/ppostudio/share/PPOStudio/examples/walker" my_walker
cd my_walker
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

Ces commandes téléchargent MuJoCo, déjà compilé (13 Mo), et GLFW, pour la fenêtre, dans `build/`. **Ils ne servent qu'à cet exemple** : PPOStudio ne les utilise pas, et
ne compile pas cet exemple. Sous Linux, la fenêtre a besoin des en-têtes X11 (`sudo apt install xorg-dev`). Sans écran, ajoutez
`-DWALKER_WINDOW=OFF` à la première ligne `cmake` : tout fonctionne, sauf `--watch`.

## 2. Premier essai : avancer

Que demander à un robot qui doit marcher ? L'idée la plus simple : le payer quand il avance, le payer quand il reste debout, et faire
coûter un peu l'effort. Ce sont les récompenses de [task.json](../../examples/walker/task.json) :

| Récompense | Poids | Ce que le programme donne à chaque pas |
|---|---|---|
| `Forward` | 1 | sa vitesse, en mètres par seconde. Au-dessus de la vitesse demandée, la récompense redescend |
| `Upright` | 0.5 | 1 tant qu'il est debout |
| `Effort` | -0.05 | la somme des carrés des six commandes des moteurs |
| `Rhythm` | 0.5 | rien dans ce premier essai |

```sh
./walker . --gait limp
```

(Le premier essai s'appelle `limp`, « boiter » : vous verrez bientôt pourquoi.) Il dure environ 4 minutes. Au début, le robot tombe tout de suite. Puis il va plus loin à chaque fois (quelques lignes sont omises) :

```text
update 10: up to 1 m
update 50: up to 12 m
update 100: up to 24 m
update 150: up to 32 m
update 200: up to 36 m
10 tries of 25 seconds: 34 m on average, still up at the end 10 times
the same leg is in front 100 % of the time
```

Regardez-le :

```sh
./walker . --gait limp --watch
```

![Le robot avance avec la jambe bleue toujours devant](../images/walking-robot/robot-limps.gif)

Il avance, il ne tombe pas, et c'est laid. La jambe bleue est toujours devant, et l'autre ne fait que pousser derrière.

## 3. Pourquoi il boite

**Le robot a fait exactement ce que vous avez demandé.** Personne ne lui a demandé d'utiliser ses deux jambes. Au début de son apprentissage, il a trouvé une façon
d'avancer sur une jambe, et elle était payée. Pour utiliser l'autre jambe, il devrait d'abord recommencer à tomber, alors il s'en tient à ce qui marche.

La dernière ligne le mesure, sur dix essais : la même jambe est devant **100 % du temps**. Pour un robot qui marche, c'est 50 %.

Un entraînement plus long n'a rien changé ici : le même robot, entraîné deux fois et demie plus longtemps, boitait toujours. C'est ce que vous demandez qui doit changer.

## 4. Deuxième essai : un métronome et un miroir

Deux idées, toutes les deux dans [robot.hpp](../../examples/walker/robot.hpp).

**Un métronome.** Huit foulées en dix secondes. Un battement vaut une demi-foulée. Sur un battement, la jambe droite doit être devant, sur le battement suivant, la gauche. La
récompense `Rhythm` est positive quand la jambe du battement est devant, et négative quand elle est derrière :

```cpp
double const ahead = data_->qpos[RightHip] - data_->qpos[LeftHip];
double const rhythm = std::clamp(2.0 * ahead * std::sin(Beat()), -1.0, 1.0);
```

Le robot doit entendre le métronome, sinon il ne pourrait pas le suivre : le battement fait partie des nombres qu'il voit (`beat_sin`, `beat_cos`).

**Un miroir.** Marcher, c'est faire un pas avec une jambe, puis le même pas avec l'autre. L'agent n'apprend donc qu'un seul pas : sur un battement, la « jambe 1 »
est la jambe droite, sur le battement suivant la « jambe 1 » est la jambe gauche. Le programme les échange, dans ce que l'agent voit et dans
ce qu'il fait :

```cpp
int Swap(int joint) const { return std::sin(Beat()) >= 0.0 ? joint : (joint + 3) % 6; }
```

Ce qu'une jambe apprend, l'autre le sait.

```sh
./walker . --gait walk --fresh
./walker . --gait walk --watch
```

`--fresh` repart de zéro. Le premier robot est gardé dans `checkpoints/archive/`.

![Le robot marche sur ses deux jambes](../images/walking-robot/robot-walks.gif)

Après environ 4 minutes, il marche : 29 mètres en 25 secondes, encore debout à la fin 10 fois sur 10, et chaque jambe est devant la moitié du
temps.

## 5. Troisième essai : courir

Pour courir, seuls deux nombres changent, dans `GaitNamed` de [main.cpp](../../examples/walker/main.cpp) : la vitesse demandée, en mètres par seconde, et le nombre de foulées par seconde.

```cpp
if (name == "walk") return {1.2, 0.8};
if (name == "run") return {6.0, 1.6};
```

Il n'y a rien à écrire, `run` existe déjà :

```sh
./walker . --gait run --fresh
./walker . --gait run --watch
```

![Le robot court](../images/walking-robot/robot-runs.gif)

92 mètres en 25 secondes : 13 km/h, encore debout à la fin 10 fois sur 10.

**Essayez votre propre allure.** Changez les deux nombres de `run`, compilez de nouveau (`cmake --build build --config Release`), puis relancez l'apprentissage de zéro avec
`--fresh`. Laissez-lui ses 200 mises à jour : après 60, aucun robot ne va loin. Un agent ne connaît que l'allure qu'il a apprise : `--gait` doit être le même pendant
l'apprentissage et quand vous regardez.

Ces chiffres viennent de Linux. Sur un autre système ou avec un autre compilateur, la même commande donne un robot légèrement différent.

## 6. Regarder le code

| Fichier | Ce que c'est |
|---|---|
| [robot.hpp](../../examples/walker/robot.hpp) | le robot dans MuJoCo : `Step`, `Look`, `Now`. Il ne sait rien de PPOStudio |
| [main.cpp](../../examples/walker/main.cpp) | la boucle, et l'agent à l'intérieur |
| [window.hpp](../../examples/walker/window.hpp) | la fenêtre de `--watch` |
| [task.json](../../examples/walker/task.json), [network.json](../../examples/walker/network.json), [training.json](../../examples/walker/training.json) | ce que l'agent voit et fait, ses réseaux, son entraînement |
| [walker.xml](../../examples/walker/walker.xml) | le corps du robot, tiré de [dm_control](https://github.com/google-deepmind/dm_control) (Apache 2.0) |

L'agent entre dans la boucle avec deux appels :

```cpp
agent.Act(robot.Look().data(), motors.data());
Robot::Rewards const rewards = robot.Step(motors);
// ...
bool const updated = agent.Learn(rewards.data(), end, robot.Look().data());
```

Ouvrez le dossier dans `ppokit-studio`. **Train** continue avec l'allure `run` jusqu'à ce que vous appuyiez sur Stop, et **Play** ouvre la fenêtre. Vous pouvez suivre la courbe de chaque récompense en direct, mettre l'apprentissage en pause, ou changer un poids pendant qu'il tourne. Depuis un
terminal, avec `--updates 0`, le robot apprend jusqu'à ce que Studio l'arrête :
`./walker . --gait run --updates 0 --control ...`. Voir
[Le suivre et le piloter depuis Studio](your-own-loop.md#4-le-suivre-et-le-piloter-depuis-studio).

Trois réglages de `training.json` et de `task.json` comptent ici. `"normalize": "running"` met les angles et les vitesses à la même échelle.
`"value_normalization": "running"` fait de même pour les récompenses. `"rollout_steps": 4096` donne plusieurs essais à
chaque mise à jour.

## 7. Votre propre robot

1. Remplacez `walker.xml` par votre modèle MuJoCo.
2. Dans `robot.hpp`, changez ce que `Look` montre, ce que `Step` fait et paie, et le moment où `Now` dit que le robot est tombé.
3. Dans `task.json`, écrivez les mêmes nombres, dans le même ordre.
4. Commencez par la récompense la plus simple. **Puis regardez ce qu'il fait**, avec `--watch`, avant de changer quoi que ce soit : une courbe qui monte ne
   dit pas que le robot boite.

Un vrai robot apprend dans un simulateur comme celui-ci, jamais sur la machine elle-même : il tombe des milliers de fois avant de marcher.

---

← [Utiliser votre propre boucle](your-own-loop.md) · [Toute la documentation](../README.md) · [PPO pas à pas](ppo-step-by-step.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
