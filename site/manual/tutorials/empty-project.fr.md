# Partir d'un projet vide

[Documentation](../README.md) › Tutoriels

Vous avez une idée de jeu ou de simulation, et encore aucun fichier. Studio vous demande ce que l'agent voit, ce qui rapporte des points et ce qu'il peut faire. Puis il écrit un projet C++ qui se compile, avec vos noms partout et un jeu vide, à remplir. Depuis la version 2.11.

![New project pose quatre questions : le nom du projet, ce que l'agent voit, ce qui rapporte des points, ce que l'agent peut faire](../images/studio/new-project.gif)

L'exemple est un vaisseau qui doit se poser en douceur avec un seul moteur. Ses règles tiennent en une dizaine de lignes.

| Étape | Ce que vous faites |
|---|---|
| [1](#1-répondre-à-quatre-questions) | répondre à quatre questions |
| [2](#2-regarder-les-fichiers) | regarder les fichiers |
| [3](#3-écrire-le-jeu) | écrire le jeu |
| [4](#4-le-compiler-et-le-vérifier) | le compiler et le vérifier |
| [5](#5-lentraîner) | l'entraîner |
| [6](#6-en-faire-votre-projet) | en faire votre projet |

Il faut savoir lire du C++ simple, et rien sur l'apprentissage automatique. Il faut aussi [le SDK C++ de PPOStudio](../../downloads.html?product=sdk) dans le dossier `ppostudio` de votre dossier personnel, CMake et un compilateur C++ : [Écrire votre projet](write-your-own-game.md#1-copier-un-exemple-et-le-voir-apprendre) dit comment les installer.

## 1. Répondre à quatre questions

Lancez `ppokit-studio` et cliquez sur **New project**.

| Studio demande | Vous donnez | Pour ce jeu |
|---|---|---|
| **New project** | un nom et un dossier | `lander` |
| **What does the agent see?** (que voit l'agent ?) | une ligne par chose qu'il voit, avec les nombres qui la décrivent | `ship`, avec les valeurs `height, speed` |
| **What earns points?** (qu'est-ce qui rapporte des points ?) | une ligne par événement, avec son poids. Un poids négatif retire des points | `landed` avec le poids 1, `crashed` avec le poids -1 |
| **What can the agent do?** (que peut faire l'agent ?) | une ligne par chose qu'il décide | `engine`, **On or off** |

Une action est une quantité (**Amount**, un nombre entre -1 et 1), un oui ou non (**On or off**), ou un choix entre plusieurs options (**Choice**). Quand une ligne désigne un seul nombre, laissez **Values** vide : ce nombre prend le nom de la ligne.

Cliquez sur **Create**. Le projet s'ouvre et affiche **Not built yet** : son jeu est écrit en C++, et il faut d'abord le compiler.

## 2. Regarder les fichiers

| Fichier | Ce que c'est | Vous |
|---|---|---|
| `task.cpp`, `task.hpp` | le jeu, vide, avec une ligne pour chaque nom que vous avez donné | **remplissez-le** |
| `task.json` | les noms, et le poids de chaque récompense | changez-le dans Studio, page **Environment** |
| `environment.cpp` | donne votre jeu à PPOStudio | n'y touchez pas |
| `network.json` | le cerveau de l'agent | plus tard, page **Network** |
| `training.json` | sa façon d'apprendre | plus tard, page **Training** |
| `eval/validation.json` | l'examen : 32 épisodes toutes les 10 mises à jour, réussi quand 90 % sont gagnés | plus tard, page **Evaluation** |
| `README.md` | la suite, avec les deux lignes qui compilent le projet | lisez-le |

Le projet est complet : il se compile et s'entraîne déjà. L'agent voit seulement des zéros et ne gagne rien tant que vous n'avez pas écrit le jeu.

## 3. Écrire le jeu

D'abord, ce que le jeu retient d'un pas à l'autre. Dans `task.hpp`, à la fin de la classe :

```cpp
double height_ = 0.0;
double speed_ = 0.0;
```

`task.cpp` a trois fonctions à remplir. Les noms que vous avez donnés y sont déjà : vous ne comptez jamais de positions dans un tableau.

**`Reset` commence un épisode.** `random_` les rend tous différents :

```cpp
void LanderTask::Reset()
{
    steps_ = 0;
    won_ = false;
    height_ = std::uniform_real_distribution<double>(0.6, 1.0)(random_);
    speed_ = 0.0;
}
```

**`Step` joue un pas.** Les quatre commentaires numérotés sont ceux du fichier :

```cpp
StepEnd LanderTask::Step(Action const& action, Rewards& rewards)
{
    // 1. What the agent chose.
    bool const engine = action[At(Component::Engine)] > 0.5F;

    // 2. Move your game by one step.
    ++steps_;
    speed_ += engine ? 0.002 : -0.002;   // the engine pushes up, gravity pulls down
    height_ += speed_;
    bool const touched = height_ <= 0.0;
    bool const landed = touched && speed_ > -0.02;
    bool const crashed = (touched && !landed) || height_ > 1.5;   // too fast, or flown away

    // 3. What this step earns. The weights of task.json multiply these points.
    rewards[At(Channel::Landed)] = landed ? 1.0 : 0.0;
    rewards[At(Channel::Crashed)] = crashed ? 1.0 : 0.0;

    // 4. Is the episode won, or lost? It also stops after StepLimit steps.
    won_ = landed;
    bool const lost = crashed;
    if (won_ || lost) return StepEnd::Terminated;
    return steps_ < StepLimit ? StepEnd::Running : StepEnd::Truncated;
}
```

**`Observe` dit ce que l'agent voit.** Gardez chaque nombre à peu près entre -1 et 1, l'agent apprend bien mieux. Un vaisseau rapide se déplace d'environ 0,05 à chaque pas :

```cpp
seen[At(Slot::Height)] = static_cast<float>(height_);
seen[At(Slot::Speed)] = static_cast<float>(speed_ / 0.05);
```

## 4. Le compiler et le vérifier

Ouvrez un terminal dans le dossier du projet. Sous Windows, prenez **Developer PowerShell for VS 2022**.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation se termine par `Built target lander_libraries`, ou par une ligne sur cette cible sous Windows. Après chaque changement du C++ ou de la tâche, seule la deuxième ligne est nécessaire.

Dans Studio, ouvrez **Environment** et cliquez sur **Check environment**. Studio joue à votre jeu avec des actions au hasard et nomme ce qui est encore vide :

![À gauche, le projet vide : height et speed ne changent jamais, engine n'a aucun effet, landed et crashed ne sont jamais reçues. À droite, le jeu une fois écrit : No problem found](../images/studio/empty-check.png)

*À gauche, le projet tel que Studio l'a écrit. À droite, avec le jeu ci-dessus.*

Dans un terminal, `ppokit-run check --project .` dit la même chose.

## 5. L'entraîner

Cliquez sur **Train**. Au début, tous les vaisseaux s'écrasent et le retour par épisode est proche de -1. Il finit proche de 1 : tous les vaisseaux se posent.

![La page Evaluation après l'entraînement : 100 % des 32 épisodes sont gagnés, pour un objectif de 90 %](../images/studio/empty-evaluation.png)

Toutes les 10 mises à jour, l'agent passe l'examen de la page **Evaluation** : 32 épisodes sur lesquels il ne s'est jamais entraîné. Sur 8 entraînements partis de graines différentes, il l'a réussi pour la première fois entre les mises à jour 10 et 50.

**Play** joue ensuite cinq épisodes avec le meilleur agent. Ce jeu n'a pas d'image : le retour s'écrit en haut de la fenêtre, et chaque épisode dans **Console**.

## 6. En faire votre projet

Changez une chose à la fois : écrivez, compilez, vérifiez, entraînez.

| Vous voulez | Faites ceci |
|---|---|
| une autre observation, action ou récompense | ajoutez-la dans **Environment**, puis complétez `task.cpp` : [Modifier récompenses, observations et actions](edit-the-task.md) |
| des récompenses qui guident mieux l'agent | faites coûter plus cher un choc violent qu'un choc léger : [De bonnes récompenses](write-your-own-game.md#de-bonnes-récompenses) |
| des épisodes plus longs ou plus courts | changez `StepLimit` dans `task.hpp` |
| une autre idée de la réussite | changez ce qui règle `won_` dans `Step` : l'évaluation compte les épisodes gagnés |
| votre simulation, qui existe déjà | gardez-la. `Reset` la relance, `Step` lui donne l'action, `Observe` lit son état. Ajoutez ses fichiers `.cpp` à la ligne `add_library` de `CMakeLists.txt` |
| voir le jeu | écrivez son image dans un `visualiser.cpp`, comme dans [Écrire votre projet](write-your-own-game.md) |
| des niveaux, du facile au difficile | [Créer un curriculum dans Studio](curriculum-in-studio.md) |

Vous préférez un terminal ? `ppokit-new` écrit le même projet à partir d'un `task.json` : voir [Un projet vide à partir de votre tâche](../reference/templates.md#un-projet-vide-à-partir-de-votre-tâche).

Si l'agent n'apprend pas, lisez [Déboguer votre IA](debug-your-ai.md). Si une commande échoue, son message est dans [Messages d'erreur](../guides/troubleshooting.md).

[Toute la documentation](../README.md)

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
