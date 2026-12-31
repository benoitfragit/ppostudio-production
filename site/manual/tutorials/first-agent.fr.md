# Votre premier agent, en images

[Documentation](../README.md) › Tutorials

Créez un jeu, entraînez un agent, regardez-le apprendre, changez une règle, puis placez l'agent dans un petit jeu écrit en C pur. Aucune connaissance en apprentissage automatique n'est nécessaire. L'entraînement lui-même dure environ 15 secondes.

![À gauche : la raquette non entraînée reste dans un coin et manque la balle. À droite : après 800 mises à jour, elle renvoie toutes les balles.](../images/first-agent/before-after.gif)

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier `ppostudio` de votre
  dossier personnel ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Lancez Studio avec `$HOME/ppostudio/bin/ppokit-studio` dans un terminal, ou par un double-clic sur `bin\ppokit-studio.exe` sous Windows. Comptez environ 30 minutes. Les images ont été prises sous Linux ; la fenêtre est la même sous Windows.

| Étape | Vous allez |
|---|---|
| [1](#1-créer-le-projet) | créer un projet Pong |
| [2](#2-compiler-le-jeu-une-fois) | compiler le jeu |
| [3](#3-entraîner) | entraîner l'agent |
| [4](#4-regarder-comment-il-a-appris) | remonter le temps et le voir apprendre |
| [5](#5-changer-le-jeu) | changer ce qui est récompensé |
| [6](#6-laisser-léditeur-faire-le-plus-difficile) | utiliser l'éditeur pour l'améliorer |
| [7](#7-mettre-lagent-dans-votre-programme-en-c-pur) | le faire tourner dans un programme C, sans PPOStudio |

Cinq mots suffisent pour lire cette page :

| Mot | Sens |
|---|---|
| **épisode** | une partie, du service jusqu'à une balle manquée ou cinq balles renvoyées |
| **récompense** | les points que l'agent reçoit pour ce qu'il fait ; le **retour** est leur somme sur un épisode |
| **mise à jour** | un cycle d'apprentissage : l'agent joue un peu, puis se corrige |
| **graine** | le nombre qui fixe le hasard : la même graine redonne le même entraînement |
| **BEST** | le meilleur agent d'un entraînement, gardé dans son propre fichier |

## D'abord, regardez

Lancez `ppokit-studio` et cliquez sur **Watch an AI learn Pong**. Il n'y a rien à remplir ni à compiler. L'agent part de zéro et joue à droite pendant que sa courbe monte à gauche. Il apprend en quelques secondes ; ensuite, c'est son BEST qui joue.

![La démo de Pong : à gauche la courbe monte jusqu'à 5, à droite le meilleur agent joue](../images/first-agent/demo.png)

Cliquez de nouveau sur le bouton pour le voir apprendre encore une fois. La démo est un projet ordinaire, `PPOStudio/pong_demo` dans votre dossier personnel (`pong_demo_2` si vous avez déjà un `pong_demo` à vous) : ouvrez ses pages, changez ses réglages, utilisez sa **Time machine**. Les étapes suivantes créent un Pong à vous, dont vous pouvez changer les règles.

## 1. Créer le projet

Lancez `ppokit-studio` et cliquez sur **New project**. Choisissez **Pong** et tapez le nom `mypong`. Dans **Folder**, remplacez le dernier mot, PPOStudio, par `agents` : sous Windows, PPOStudio est le dossier du programme lui-même. Cliquez ensuite sur **Create**.

![Le formulaire New project : la carte Pong est sélectionnée, le nom est mypong](../images/first-agent/create.png)

## 2. Compiler le jeu une fois

Le jeu est une petite bibliothèque C++. Studio ouvre le nouveau projet sur **Overview**, qui indique **Not built yet**. Ouvrez un terminal (sous Windows, **Developer PowerShell for VS 2022**, dans le menu Démarrer : il trouve `cmake`) et tapez ces trois lignes, avec vos propres dossiers :

```sh
cd "/home/you/agents/mypong"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="/home/you/ppostudio"
cmake --build build --config Release
```

Le premier dossier est celui du projet, le second celui où PPOStudio est installé. Sur la page Overview, **How to build it** ouvre le `README.md` du projet, où ces lignes contiennent déjà votre dossier de PPOStudio. Quand la compilation se termine, Studio le voit tout seul : **Train** s'allume.

## 3. Entraîner

Cliquez sur **Train**. Si le bouton est grisé, le jeu n'est pas encore compilé : faites l'étape 2. Le projet Pong s'entraîne pendant 800 mises à jour et garde une copie de l'agent toutes les 10 mises à jour, pour l'étape 4. Une seconde fenêtre, le Viewer, montre l'agent qui joue pendant qu'il apprend.

Studio ouvre **Training → Progress**. La courbe est la récompense par partie : 5 signifie cinq balles renvoyées, une partie parfaite.

![L'onglet Progress : la courbe part d'en dessous de 0 et monte jusqu'à 5, et le verdict indique Going well](../images/first-agent/run.png)

La courbe saute beaucoup, et c'est normal : l'agent essaie des coups au hasard pour en découvrir de meilleurs. Pour connaître son vrai niveau, cliquez sur **Evaluate**. Il joue des parties qui n'ont jamais servi à l'entraînement, sans les coups au hasard. La page **Evaluation** s'ouvre et indique *passed*. La **Console** affiche une ligne par série de parties :

```
evaluation 'mypong_confirmation' at update 800: 64 episodes, passed  [success.rate 1 ok]
evaluation 'mypong_validation' at update 800: 32 episodes, passed  [success.rate 1 ok]
```

`success.rate 1` signifie qu'il a gagné 100 % de ces parties.

## 4. Regarder comment il a appris

Ouvrez **Training → Time machine** et cliquez sur **Build timeline**. Les mêmes parties sont rejouées par l'agent tel qu'il était à chaque moment de son entraînement. Déplacez le curseur, puis cliquez sur **Play** : le Viewer s'ouvre.

![Time machine : un point par instantané, et la phrase It clicked at update 240](../images/first-agent/time-machine.png)

Dans le Viewer, appuyez sur **Page suivante** pour passer à l'instantané suivant et sur **X** pour voir dans la tête de l'agent :

![Le panneau X-ray à côté du jeu : la probabilité de chaque coup, ce que voit l'agent, ses récompenses](../images/first-agent/xray.png)

`move = 0`, `1` et `2` signifient gauche, immobile et droite. Les barres montrent à quel point l'agent est sûr de chacun. L'image montre le dernier instantané. Les plus anciens ont moins de courbes, car seule la partie qui décide des coups est gardée.

## 5. Changer le jeu

Trois courts extraits de `mypong/task.hpp` décident de tout ce que l'agent peut apprendre.

**Ce qu'il voit**, dans `Observe()` : la balle, sa vitesse et la raquette, sous forme de nombres compris entre -1 et 1 environ.

```cpp
observation[Layout::Observation::Ball::Offset] = static_cast<float>(2.0 * ballX_ - 1.0);
```

**Ce qu'il fait**, dans `MovePaddle()` : un choix parmi trois.

```cpp
double const direction = move == Move::Left ? -1.0 : (move == Move::Right ? 1.0 : 0.0);
```

**Ce qui est récompensé**, dans `Step()` : +1 pour une balle renvoyée, -1 pour une balle manquée.

```cpp
SetChannel(Channel::Hit, hit ? HitReward : 0.0);
SetChannel(Channel::Miss, missed ? MissPenalty : 0.0);
```

### Lui apprendre à rester calme

Notre agent gagne, mais il s'agite : il bouge pendant 83 % des pas (le programme C de l'étape 7 les compte). Faisons payer un peu chaque déplacement.

Dans `task.json`, ajoutez la ligne `Effort` (et la virgule qui la précède) :

```json
"rewards": {
  "Hit": { "label": "Ball returned", "weight": 1.0 },
  "Miss": { "label": "Ball missed", "weight": 1.0 },
  "Effort": { "label": "Paddle moved", "weight": 1.0 }
},
```

Dans `task.hpp`, ajoutez une ligne sous les deux lignes `SetChannel` :

```cpp
SetChannel(Channel::Effort, ToMove(action[0]) != Move::Stay ? -0.01 : 0.0);
```

Ensuite :

1. compilez de nouveau, dans le dossier `mypong`, sans entraînement en cours : `cmake --build build --config Release` ;
2. dans Studio, revenez en arrière avec la flèche en haut à gauche et rouvrez `mypong` ;
3. ouvrez **Launch settings...** et réglez **Start** sur **From scratch**. Les récompenses ont changé,
   donc l'ancien agent ne peut pas continuer ; ses fichiers sont archivés, pas perdus ;
4. cliquez sur **Train**.

**Progress** montre maintenant le prix des déplacements. Une partie parfaite vaut un peu moins de 5 :

![L'onglet Progress : trois canaux de récompense, Paddle moved coûte 0,53 par partie](../images/first-agent/rewards.png)

| Récompense pour un déplacement | Il bouge pendant | Parties gagnées (sur 1000) |
|---|---|---|
| aucune | 83 % des pas | 1000 |
| -0.01 | 14 % des pas | 989 |
| -0.02 | 0 % des pas | 4 |

La dernière ligne est le piège classique. Un agent débutant paie chaque déplacement tout de suite et touche rarement la balle. Il apprend donc à rester immobile avant de découvrir que jouer rapporte davantage. **Changez une récompense par petites touches**, et regardez ce que fait l'agent, pas seulement son score.

Pour essayer un autre prix, inutile de compiler de nouveau : dans **Environment → Task → Rewards**, changez le **Weight** de *Paddle moved*, puis cliquez sur **Train**. Un poids de 0.5 divise par deux le prix de chaque déplacement. L'entraînement reprend là où il en était ; choisissez **From scratch** pour comparer équitablement.

Chaque ligne vient d'un seul entraînement, avec la graine du modèle de projet, sous Linux, et les parties sont comptées par le programme C de l'étape 7. Une autre graine ou une autre machine donne d'autres chiffres, et le score de l'agent calme monte et descend encore à la fin de son entraînement. L'étape suivante s'en occupe.

## 6. Laisser l'éditeur faire le plus difficile

### Le meilleur agent, pas le dernier

Un agent peut devenir moins bon pendant un moment, et l'entraînement peut s'arrêter juste à cet instant. Avec une autre graine (3), notre agent calme a fini dans un tel creux : le dernier agent n'a gagné que 452 parties sur 1000. Le meilleur du même entraînement en a gagné 957.

Votre projet garde déjà le meilleur. Dans **Evaluation**, sélectionnez `mypong_validation`, ouvrez **Suite settings** et repérez **Keep as BEST** : un agent qui réussit l'évaluation remplace le BEST s'il gagne une plus grande part de ses parties (`success.rate`), puis s'il marque davantage (`mean_return`). Cliquez sur **Change** pour voir ces critères, en ajouter un ou changer leur ordre, puis sur **Save**.

![Suite settings, dans la page Evaluation : Keep as BEST, avec ses deux critères ouverts par Change](../images/first-agent/best.png)

**Play** et l'export de l'étape 7 utilisent le meilleur agent, dès qu'une évaluation a été réussie pendant l'entraînement. **Evaluate** juge le dernier. Le premier agent de cette page a obtenu une évaluation parfaite à la mise à jour 150 et aucun n'a fait mieux ensuite : son BEST est donc cet agent, obtenu tôt. L'agent calme n'a réussi l'évaluation qu'à sa dernière mise à jour : son BEST est son dernier agent.

### Changer le cerveau sans code

Dans **Network**, cliquez sur **+ Add block** et faites glisser un bloc sur un fil : il est branché pour vous. La ligne du bas dit aussitôt si le réseau peut s'entraîner. La molette de la souris zoome et **Ctrl+Z** annule. Si vous enregistrez un nouveau réseau, entraînez **From scratch** : l'ancien agent avait un autre cerveau. Pour suivre l'étape 7 maintenant, annulez ce changement.

![La page Network : un bloc Layer norm déposé entre deux blocs](../images/first-agent/network.png)

### Ce réglage est-il meilleur, ou était-ce de la chance ?

Dans **Training → Settings**, cliquez sur **Try a change...** sous les réglages, puis sur **Try it on 8 seeds**. Studio entraîne des agents avec la valeur actuelle et avec la vôtre, plusieurs fois chacune, puis donne la réponse en une phrase. Vos réglages ne changent pas. Voici le résultat pour le premier agent, avant le changement des récompenses ; le vôtre affichera peut-être *no difference shown*.

![La réponse : le taux d'apprentissage 0.0006 est moins bon que 0.0003, sur 8 graines](../images/first-agent/trial.png)

### Demander pourquoi il n'apprend pas

Dans **Training → Progress**, ouvrez **Learning**. L'assistant dit ce qui semble anormal et ce qu'il faut essayer. [Mon agent n'apprend pas](../guides/why-not-learning.md) détaille la démarche, étape par étape.

![L'onglet Learning : l'assistant n'a trouvé aucun problème connu, la politique change à un rythme sûr](../images/first-agent/assistant.png)

## 7. Mettre l'agent dans votre programme, en C pur

Une seule commande écrit tout l'agent dans **un seul fichier C**. Pas de bibliothèque, pas de PPOStudio, pas d'allocation de mémoire. Votre terminal est toujours dans le dossier `mypong` depuis l'étape 2 : remontez dans le dossier parent, puis exportez :

```sh
cd ..
ppokit-run export --project mypong --output pong_policy.h
```

Si le terminal ne trouve pas `ppokit-run`, écrivez son chemin complet : `$HOME/ppostudio/bin/ppokit-run`, ou `& "$HOME\ppostudio\bin\ppokit-run.exe"` dans PowerShell.

Deux autres fichiers apparaissent, un test et un rapport. Ils servent pour les [cartes embarquées](../guides/ship-your-agent.md#sur-une-carte-embarquée) : laissez-les.

L'utiliser se fait en trois temps : décrire le jeu, demander, bouger. En voici le cœur, ne le tapez pas encore :

```c
#define POLICY_IMPLEMENTATION
#include "pong_policy.h"

static int ask_agent(policy_state* agent, game const* g)
{
    /* Same numbers, same order, same scale as Observe() in task.hpp. */
    float observation[POLICY_OBSERVATION_SIZE] = {
        2 * g->x - 1, 2 * g->y - 1, g->vx / SPEED, g->vy / SPEED, 2 * g->paddle - 1};
    float action[POLICY_ACTION_SIZE];
    policy_act(agent, observation, action);
    return (int)action[0]; /* 0 left, 1 stay, 2 right */
}
```

Appelez `policy_reset(&agent)` au début de chaque partie, puis `ask_agent` une fois par pas.

Voici un jeu complet construit autour de cette fonction. Créez le fichier `pong_game.c` à côté de `pong_policy.h`, et collez-y ceci :

```c
/* A small Pong, played by the agent of pong_policy.h.
 * pong_game: watch one game.  pong_game 1000: play 1000 games and count. */
#define POLICY_IMPLEMENTATION
#include "pong_policy.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

/* The rules, copied from task.hpp. The court goes from 0 to 1, y upwards. */
#define SPEED 0.025f      /* DefaultBallSpeed */
#define PADDLE_SPEED 0.04f
#define PADDLE_HALF 0.1f  /* PaddleHalfWidth */
#define RADIUS 0.02f      /* BallRadius */
#define GOAL 5            /* GoalHits */

typedef struct { float x, y, vx, vy, paddle; int hits, missed; } game;

static float between(float low, float high) { return low + (high - low) * (float)rand() / (float)RAND_MAX; }

static float clamp(float v, float low, float high) { return v < low ? low : v > high ? high : v; }

static void launch(game* g, float side, float up)
{
    float const length = sqrtf(side * side + up * up);
    g->vx = SPEED * side / length;
    g->vy = SPEED * up / length;
}

static void restart(game* g)
{
    g->paddle = 0.5f;
    g->x = between(0.1f, 0.9f);
    g->y = between(0.6f, 0.9f);
    g->hits = g->missed = 0;
    launch(g, between(-0.5f, 0.5f), -1.0f);
}

/* move: 0 left, 1 stay, 2 right */
static void step(game* g, int move)
{
    g->paddle = clamp(g->paddle + (float)(move - 1) * PADDLE_SPEED, PADDLE_HALF, 1 - PADDLE_HALF);
    g->x += g->vx;
    g->y += g->vy;
    if (g->x < RADIUS) { g->x = 2 * RADIUS - g->x; g->vx = -g->vx; }
    if (g->x > 1 - RADIUS) { g->x = 2 * (1 - RADIUS) - g->x; g->vx = -g->vx; }
    if (g->y > 1 - RADIUS) { g->y = 2 * (1 - RADIUS) - g->y; g->vy = -g->vy; }
    if (g->y <= RADIUS && g->vy < 0) { /* the ball is at the bottom: hit or missed? */
        float const offset = (g->x - g->paddle) / (PADDLE_HALF + RADIUS);
        float side;
        if (fabsf(offset) > 1) { g->missed = 1; return; }
        ++g->hits;
        g->y = 2 * RADIUS - g->y;
        side = clamp(0.7f * offset + between(-0.4f, 0.4f), -0.7f, 0.7f);
        launch(g, side, sqrtf(1 - side * side));
    }
}

static int ask_agent(policy_state* agent, game const* g)
{
    /* Same numbers, same order, same scale as Observe() in task.hpp. */
    float observation[POLICY_OBSERVATION_SIZE] = {
        2 * g->x - 1, 2 * g->y - 1, g->vx / SPEED, g->vy / SPEED, 2 * g->paddle - 1};
    float action[POLICY_ACTION_SIZE];
    policy_act(agent, observation, action);
    return (int)action[0]; /* 0 left, 1 stay, 2 right */
}

static void draw(game const* g)
{
    int row, column;
    clock_t const until = clock() + CLOCKS_PER_SEC / 40;
    printf("\nreturns %d / %d\n", g->hits, GOAL);
    for (row = 11; row >= 0; --row) {
        putchar('|');
        for (column = 0; column < 40; ++column)
            putchar(row == (int)(g->y * 12) && column == (int)(g->x * 40) ? 'O' : ' ');
        puts("|");
    }
    printf("%*s========\n", 1 + (int)((g->paddle - PADDLE_HALF) * 40), "");
    fflush(stdout);
    while (clock() < until) { } /* wait 1/40 of a second */
}

int main(int argc, char** argv)
{
    int const games = argc > 1 ? atoi(argv[1]) : 1;
    int played, won = 0;
    long steps = 0, moves = 0;
    srand(1); /* change this number to play other games */
    for (played = 0; played < games; ++played) {
        game g;
        policy_state agent;
        restart(&g);
        policy_reset(&agent); /* at the start of each game */
        while (!g.missed && g.hits < GOAL) {
            int const move = ask_agent(&agent, &g); /* once per step */
            step(&g, move);
            ++steps;
            moves += move != 1;
            if (argc < 2) draw(&g);
        }
        won += g.hits == GOAL;
    }
    printf("won %d of %d, moved on %.0f %% of the steps\n", won, games, steps ? 100.0 * moves / steps : 0.0);
    return 0;
}
```

Compilez-le ensuite et jouez :

```sh
cc -std=c99 -O2 pong_game.c -o pong_game -lm
./pong_game          # watch one game in the terminal
./pong_game 1000     # play 1000 games
```

Vous voyez la balle, et la raquette qui l'attend en dessous :

```
returns 4 / 5
|                                        |
|                                        |
|                O                       |
               ========
```

(L'image est raccourcie.) Voici les deux agents de cette page, sur 1000 parties. Les derniers chiffres peuvent changer selon votre ordinateur :

```
won 1000 of 1000, moved on 83 % of the steps     the first agent
won 989 of 1000, moved on 14 % of the steps      the calm agent
```

Sous Windows, dans Developer PowerShell : `cl /O2 pong_game.c`, puis `.\pong_game 1000`.

**La seule règle à retenir :** donnez à l'agent les mêmes nombres, dans le même ordre et à la même échelle que pendant l'entraînement. Une erreur ici ne produit aucun message, seulement un agent qui joue mal.

Un jeu en C ou en C++, ou tout moteur capable d'appeler du code C, peut utiliser cet en-tête. [Exporter et distribuer votre agent](../guides/ship-your-agent.md) donne les détails et les limites.

## Et ensuite ?

| Vous voulez | Lisez |
|---|---|
| comprendre ce qui se passe dans une mise à jour | [PPO pas à pas](ppo-step-by-step.md) |
| entraîner une équipe | [MAPPO pas à pas](mappo-step-by-step.md) |
| donner une mémoire à l'agent (LSTM) | [Donner une mémoire à une IA](storm-lstm.md) |
| entraîner sur un jeu écrit en Python (Gymnasium) | [Apprendre à une IA à jouer à Flappy Bird](python-games.md), puis [Apprendre à une IA à piloter](car-racing.md) |
| écrire un projet entier depuis un dossier vide, ligne par ligne | [Partir de zéro](from-scratch.md) |
| créer un agent pour votre propre projet | [Écrire votre projet](write-your-own-game.md) |
| mettre un agent dans un programme C++ qui garde sa propre boucle | [Utiliser votre propre boucle](your-own-loop.md) |
| partir d'un autre exemple | [Modèles de projet](../reference/templates.md) |
| connaître chaque page de l'éditeur | [Studio](../reference/studio.md) |

---

← [Démarrage rapide](quickstart.md) · [Toute la documentation](../README.md) · [Partir de zéro](from-scratch.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
