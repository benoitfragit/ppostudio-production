# Utiliser votre propre boucle

[Documentation](../README.md) › Tutorials

Vous avez déjà un programme : un jeu avec son `main`, un simulateur, un robot. Il fait tourner sa propre boucle et vous ne voulez pas le transformer
en bibliothèque. Cette page y installe un agent. **Votre programme garde la main**, et PPOStudio apprend à partir de ce qu'il fait.

Un exemple plus grand met un robot dans un moteur physique : [Apprendre à un robot à marcher, puis à courir](walking-robot.md).

Vous devez savoir lire du C++ simple. Vous n'avez pas besoin de connaître l'apprentissage automatique. L'exemple prend 10 minutes ; la lecture du reste, environ 20 de plus.

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier `ppostudio` de votre
  dossier personnel ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

| Votre programme | Utilisez |
|---|---|
| garde sa propre boucle, en C++ | cette page |
| peut être découpé en « redémarrer » et « un pas » | [Écrire votre projet](write-your-own-game.md) : PPOStudio fait tourner la boucle, ce qui donne aussi les curriculums, les évaluations et les replays |
| est en Python | [Apprendre à une IA à jouer à Flappy Bird](python-games.md) |

## 1. Le voir fonctionner

[examples/catch](../../examples/catch) est un petit jeu : une balle tombe, une raquette doit se trouver dessous. Dix balles rattrapées font gagner, une balle manquée fait perdre.
Copiez-le, compilez-le, lancez-le. Sous Windows, tapez les mêmes lignes dans **Developer PowerShell for VS 2022**, depuis le menu Démarrer :

```sh
cp -r "$HOME/ppostudio/share/PPOStudio/examples/catch" my_catch
cd my_catch
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
./catch .
```

Le point après `./catch` désigne le dossier du projet : ici, le dossier courant. Après quelques secondes, le programme affiche :

```text
100 games: 1000 balls caught out of 1000
```

L'agent a appris pendant les premières parties, puis la même boucle a joué 100 parties de plus avec ce qu'il savait.
`./catch . --play` rejoue avec l'agent sauvegardé, sans apprendre. Relancez `./catch .` : il est déjà entraîné, donc il se contente
de jouer. Supprimez le dossier `checkpoints` pour apprendre à partir de rien.

## 2. Les trois lignes dans votre boucle

Voici la boucle du jeu, dans [main.cpp](../../examples/catch/main.cpp). `Act`, `Learn` et `Learning` sont les seuls appels
à PPOStudio :

```cpp
while (games < 100)
{
    float key = 0.F;
    agent.Act(game.Look().data(), &key); // instead of the keyboard
    game.Step(static_cast<int>(key));
    agent.Learn(game.Rewards().data(),
        game.Over() ? ppokit::host::StepEnd::Terminated : ppokit::host::StepEnd::Running, game.Look().data());
    if (!game.Over())
    {
        continue;
    }
    if (!agent.Learning())
    {
        ++games;
        caught += game.Caught();
    }
    game.Restart();
}
```

| Appel | Quand | Ce qu'il fait |
|---|---|---|
| `Act(look, action)` | avant le pas | lit ce que montre le programme, écrit ce qu'il faut faire |
| `Learn(rewards, end, look)` | après le pas, **avant** un redémarrage | indique ce que le pas a rapporté. Tous les 512 pas ici (`rollout_steps` dans `training.json`, 2048 sans ce réglage), il entraîne aussi les réseaux : c'est une **mise à jour** |

`end` vaut `Running` tant que la partie continue, `Terminated` quand elle est vraiment finie (victoire, défaite, chute) et `Truncated` quand vous la coupez
vous-même, par exemple après 1000 pas.

Les tableaux ont les tailles et l'ordre de `task.json`. Le C++ ne peut pas les vérifier : comparez vos tailles avec
`agent.ObservationSize()`, `agent.ActionSize()` et `agent.RewardCount()` au démarrage.
Pour voir l'apprentissage avancer, affichez `agent.Updates()` quand `Learn` renvoie `true`.

L'agent est créé une seule fois, avant la boucle :

```cpp
ppokit::host::AgentOptions options;
options.project = "."; // the folder of the next section
options.control = ppokit::host::ControlArgument(argc, argv); // section 4
ppokit::host::Agent agent(options);
```

| Option | Par défaut | Sens |
|---|---|---|
| `project` | `.` | le dossier qui contient les fichiers de la section 3 |
| `learn` | `true` | `false` joue avec l'agent sauvegardé et n'écrit rien |
| `resume` | `true` | reprend à partir de la dernière sauvegarde. `false` range l'entraînement précédent dans `checkpoints/archive/` et recommence |
| `updates` | 0, pas de limite | l'apprentissage s'arrête tout seul après ce nombre de mises à jour |
| `saveEvery` | 10 | nombre de mises à jour entre deux sauvegardes ; la fin de l'apprentissage sauvegarde aussi |
| `control` | vide | l'adresse que donne Studio |

Si votre programme se termine avant la fin de l'apprentissage, appelez d'abord `agent.Finish()` : il sauvegarde. Après un Ctrl+C, vous ne perdez que ce qui
a été appris depuis la dernière sauvegarde. Relancez le programme, et il continue.

Voici le `CMakeLists.txt` complet. Il place le programme à côté de `project.json`, là où Studio le cherche, et sous Windows
`ppokit_graph_network.dll`, qui contient l'agent, à côté du programme :

```cmake
cmake_minimum_required(VERSION 3.21)
project(MyProgram LANGUAGES CXX)
find_package(PPOStudio CONFIG REQUIRED)

add_executable(my_program main.cpp)
target_link_libraries(my_program PRIVATE PPOKit::Host)
set_target_properties(my_program PROPERTIES RUNTIME_OUTPUT_DIRECTORY "$<1:${CMAKE_CURRENT_SOURCE_DIR}>")
if (WIN32)
    add_custom_command(TARGET my_program POST_BUILD
        COMMAND "${CMAKE_COMMAND}" -E copy_if_different $<TARGET_RUNTIME_DLLS:my_program> $<TARGET_FILE_DIR:my_program> COMMAND_EXPAND_LISTS)
endif()
```

Pour donner votre programme à quelqu'un, donnez cette bibliothèque avec lui : `ppokit_graph_network.dll` à côté du programme sous Windows. Sous Linux,
le programme cherche `ppokit_graph_network.so` dans le dossier `bin` de PPOStudio : pour le déplacer, copiez la bibliothèque à côté du programme et
liez-le avec `set_target_properties(my_program PROPERTIES BUILD_RPATH "$ORIGIN")`.

## 3. Les fichiers à côté de votre programme

Ce sont les fichiers de tout projet PPOStudio. Il n'y a pas de bibliothèque `environment` : votre programme est l'environnement.

| Fichier | Ce qu'il dit |
|---|---|
| [task.json](../../examples/catch/task.json) | les nombres que voit l'agent, ce qu'il peut faire, les récompenses et leurs poids. L'ordre est celui de vos tableaux |
| [network.json](../../examples/catch/network.json) | les deux réseaux. Ouvrez-le dans Studio pour en dessiner un autre |
| [training.json](../../examples/catch/training.json) | les réglages de l'apprentissage ; facultatif |
| [project.json](../../examples/catch/project.json) | le nom de votre programme, pour Studio |

Ici, l'agent choisit entre des touches : `"head": "categorical"` dans `task.json`, avec un bloc `categorical_head` dans
`network.json`. Pour une poussée entre -1 et 1, écrivez cette action, avec un bloc `gaussian_head` :

```json
"push": {"head": "gaussian", "names": ["force"], "bounds": [-1, 1], "map": "clip"}
```

[Fichiers du projet](../reference/project-files.md) explique chaque clé, et [Blocs du réseau](../reference/blocks.md) chaque bloc. Trois règles facilitent l'apprentissage :

- Donnez des nombres compris entre -1 et 1 environ. Une distance de 800 pixels devient 0,8.
- Donnez la récompense brute à `Learn` (« 1 balle rattrapée »). Le poids est dans `task.json`, et Studio peut le changer en direct.
- Ce dont l'agent a besoin pour décider doit figurer dans ce qu'il voit.

## 4. Le suivre et le piloter depuis Studio

Ouvrez le dossier dans Studio (`$HOME/ppostudio/bin/ppokit-studio`). Pendant que votre programme apprend, l'onglet **Progress** trace ses courbes en direct, quel que soit l'endroit d'où vous l'avez lancé.

Pour le mettre en pause, l'arrêter ou changer une récompense pendant qu'il tourne, connectez-le :

1. Dans l'onglet Progress, choisissez **Connect a terminal run** (dans le menu **...** une fois que des courbes sont affichées). La carte **Terminal run** apparaît.
2. Dans cette carte, cliquez sur **Copy --control argument**.
3. Lancez votre programme avec cet argument : `./catch . --endless --control ...`. Avec `--endless`, ce jeu apprend jusqu'à ce que vous
   l'arrêtiez : l'option met `options.updates` à 0.

![L'onglet Progress de Studio, connecté au jeu : sa courbe monte en direct, et il peut être mis en pause ou arrêté](../images/your-own-loop/own-loop-live.png)

`ControlArgument(argc, argv)` le trouve. Studio propose la connexion parce que `project.json` contient
`"controlProtocol": "udp/1"`.

**Votre boucle n'attend jamais Studio :**

| Dans Studio | L'apprentissage | Votre programme |
|---|---|---|
| **Pause** | est suspendu | continue avec les meilleures actions connues à ce moment |
| **Resume** | reprend | continue |
| **Stop the run** | est sauvegardé, et se termine | continue avec ce qui a été appris |
| Fermeture de Studio | continue | continue |

Un nouveau poids de récompense compte dès le pas suivant, même pendant une pause.

Le bouton **Train** fonctionne aussi : il lance la commande `train` de `project.json`. Après Stop, Studio attend que votre programme
se termine tout seul, puis le ferme. **Launch settings → Advanced settings → Wait when stopping** fixe la durée de cette attente. Lancez votre programme vous-même
s'il doit continuer après son entraînement.

## 5. Ce qu'il faut savoir avant de l'utiliser

- **Une mise à jour prend du temps.** Le `Learn` qui termine les `rollout_steps` pas entraîne les réseaux
  avant de rendre la main : environ 30 ms dans cet exemple, davantage avec des réseaux plus grands. Un jeu se fige un court instant. Pour agir en temps réel sur une
  machine, entraînez dans un simulateur, puis jouez avec `learn = false`.
- **Un agent, un monde.** Une équipe, ou plusieurs copies du jeu en même temps, demande une [bibliothèque d'environnement](write-your-own-game.md).
- **Pas de leçons de difficulté croissante (curriculum), pas d'examen (évaluation), pas de replay.** Votre programme décide de la suite et
  du moment où l'agent est assez bon. La progression d'un curriculum que `ppokit-run` a entraîné auparavant est conservée, en pause.
- Les récompenses marquées `potential` sont refusées avec un message : calculez-les dans votre programme.
- Un entraînement repris garde les poids de récompense avec lesquels il a été sauvegardé, comme avec `ppokit-run`. Pour utiliser de nouveaux poids de `task.json`, changez-les
  en direct dans Studio, ou recommencez avec `resume = false`.
- Deux programmes ne peuvent pas entraîner le même dossier en même temps : le second s'arrête avec un message.

## 6. En cas de problème

| Message ou symptôme | Cause | Solution |
|---|---|---|
| `Act needs the Learn of the previous action` | `Act` a été appelé deux fois | appelez `Learn` après chaque pas, y compris après le dernier d'une partie |
| `reward "Catch" is not finite` | une division par zéro dans votre programme | corrigez la valeur ; le pas n'a pas été enregistré |
| `no saved agent at ...` | `learn` vaut `false` et rien n'a encore été appris | apprenez d'abord une fois |
| `the task has no categorical action` | `network.json` ne se termine pas par le bloc de l'action | `gaussian_head` pour `"head": "gaussian"`, `categorical_head` pour un choix |
| l'agent ne progresse pas | souvent l'ordre des tableaux, qu'aucun message ne peut détecter | `ppokit-run rewards --project .` affiche chaque récompense : une récompense rare qui apparaît à chaque pas est au mauvais endroit. Lisez ensuite [Mon agent n'apprend pas](../guides/why-not-learning.md) ; `ppokit-run report --project .` fonctionne sur ce dossier. (`ppokit-run` est dans le dossier `bin` de PPOStudio) |
| **Connect a terminal run** n'apparaît pas | `project.json` ne contient pas `"controlProtocol": "udp/1"` | ajoutez-le, puis rouvrez le projet |

La référence de la classe se trouve dans `include/ppokit/host/agent.hpp`, dans le SDK.

---

← [Écrire votre projet](write-your-own-game.md) · [Toute la documentation](../README.md) · [Apprendre à un robot à marcher](walking-robot.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
