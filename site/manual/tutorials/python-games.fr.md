# Apprendre à une IA à jouer à Flappy Bird, en Python

[Documentation](../README.md) › Tutorials

Dans ce guide, vous prenez un jeu qui existe déjà, **Flappy Bird**, et vous apprenez à une IA à y jouer. Le jeu vient
d'internet et il est écrit en Python. Une fois PPOStudio installé, vous n'écrivez pas de C++ et vous ne compilez rien.
Ensuite, vous apprenez à **deux oiseaux à voler ensemble**, sans se toucher :

![À gauche : avant l'entraînement, les deux oiseaux s'écrasent tout de suite. À droite : après, ils franchissent les tuyaux l'un après l'autre, côte à côte, sans jamais se toucher](../images/python-games/flappy-two-birds.gif)

Vous partez d'un dossier vide, et toutes les lignes nécessaires sont sur cette page. Comptez une demi-heure, une fois
PPOStudio installé. Il faut savoir lire du Python simple. Il n'est pas nécessaire de connaître l'apprentissage
automatique.

| Étape | Vous écrivez | Vous allez |
|---|---|---|
| [1](#1-récupérer-le-jeu) | | installer le jeu |
| [2](#2-brancher-le-jeu-gamepy) | `game.py` | brancher le jeu sur PPOStudio, en une seule fonction, et y jouer vous-même |
| [3](#3-dire-ce-que-loiseau-voit-et-fait-taskjson) | `task.json` | nommer ce que l'oiseau voit, fait et gagne |
| [4](#4-lui-donner-un-cerveau-networkjson) | `network.json` | décrire son cerveau |
| [5](#5-régler-lentraînement-et-lexamen) | `project.json`, `training.json`, `eval/*.json` | dire comment il apprend, et ce que « bon » veut dire |
| [6](#6-entraîner) | | l'entraîner en une minute environ |
| [7](#7-le-regarder-jouer) | | le regarder jouer, dans la vraie fenêtre du jeu |
| [8](#8-pourquoi-les-nombres-sont-remis-à-léchelle) | | retirer une idée, et voir à quoi elle servait |
| [9](#9-deux-oiseaux-un-seul-cerveau-mappo) | les mêmes fichiers, pour une équipe | apprendre à deux oiseaux à voler ensemble (MAPPO) |
| [10](#10-à-vous-un-autre-jeu) | | brancher un autre jeu |

Une faute de frappe quelque part ? Les fichiers terminés sont dans [examples/flappy](../../examples/flappy) et
[examples/flappyteam](../../examples/flappyteam) : comparez-les aux vôtres. [En cas de problème](#en-cas-de-problème)
donne la liste des messages habituels.

## 1. Récupérer le jeu

Il vous faut **PPOStudio**, installé comme l'explique la page [Installer](../../downloads.html), et
**Python 3.10 à 3.13**. Ouvrez un terminal. Dans chaque nouveau terminal, tapez d'abord la ligne qui lui permet de
trouver PPOStudio : `export PATH="$HOME/ppostudio/bin:$PATH"` sous Linux,
`$env:Path = "$HOME\ppostudio\bin;$env:Path"` sous Windows. Créez ensuite un dossier avec son propre Python :

**Sous Linux** (sous Ubuntu ou Debian, tapez d'abord `sudo apt-get install -y python3-venv`) :

```sh
cd "$HOME"
mkdir flappy
cd flappy
mkdir eval
python3 -m venv .venv
.venv/bin/python -m pip install flappy-bird-gymnasium==0.4.0
```

**Sous Windows**, dans PowerShell :

```powershell
cd $HOME
mkdir flappy
cd flappy
mkdir eval
python -m venv .venv
.venv\Scripts\python -m pip install flappy-bird-gymnasium==0.4.0
```

Le dossier `.venv` est un petit Python qui appartient à ce projet. **PPOStudio le trouve tout seul** : vous n'avez rien
à activer.

[Ce jeu](https://github.com/markub3327/flappy-bird-gymnasium) a été écrit par d'autres, pour
[Gymnasium](https://gymnasium.farama.org) : la façon habituelle d'écrire un jeu pour une IA en Python. Des centaines de
jeux suivent cette façon de faire, et ils se branchent comme celui-ci, à condition de montrer des nombres.

## 2. Brancher le jeu : game.py

**Tous les fichiers des étapes 2 à 5 vont dans le dossier `flappy`.** Créez `game.py` :

```python
import flappy_bird_gymnasium
import gymnasium


def make(render_mode=None, pipe_gap=100):
    return gymnasium.make("FlappyBird-v0", render_mode=render_mode, pipe_gap=pipe_gap,
                          use_lidar=False, score_limit=20)
```

PPOStudio appelle `make()` et reçoit le jeu. Il n'a besoin de rien d'autre. Les réglages sont ceux de ce jeu :

| Réglage | Ce qu'il fait |
|---|---|
| `render_mode` | PPOStudio le fournit : `None` pendant l'entraînement, pour que le jeu tourne vite et sans fenêtre, et `"human"` quand vous voulez regarder |
| `pipe_gap=100` | la taille du trou entre deux tuyaux, en pixels |
| `use_lidar=False` | l'oiseau voit 12 nombres simples, au lieu des 180 d'un scanner laser |
| `score_limit=20` | la partie s'arrête après 20 tuyaux : un oiseau qui ne tombe jamais jouerait sans fin |

### Y jouer d'abord vous-même

Avant l'IA, essayez vous-même. Ce fichier ne sert qu'à vous. Créez `play_yourself.py` :

```python
import pygame

import game

bird = game.make(render_mode="human")
bird.reset()
playing = True
while playing:
    flap = 0
    for event in pygame.event.get():
        if event.type == pygame.KEYDOWN and event.key == pygame.K_SPACE:
            flap = 1
        if event.type == pygame.QUIT:
            playing = False
    _, _, fell, finished, info = bird.step(flap)
    if fell or finished:
        print("Pipes passed:", info["score"])
        playing = False
bird.close()
```

Lancez-le ensuite, cliquez dans la fenêtre et battez des ailes avec la **barre d'espace** :

```sh
.venv/bin/python play_yourself.py
```

Sous Windows, tapez `.venv\Scripts\python play_yourself.py`. L'oiseau tombe tout de suite, alors tenez-vous prêt. Un
seul choc met fin à la partie : retapez la commande pour un nouvel essai.
Combien de tuyaux avez-vous franchis ? L'IA devra en franchir 18 en moyenne.

## 3. Dire ce que l'oiseau voit et fait : task.json

À chaque pas, le jeu montre 12 nombres et attend un choix.

![Les 12 nombres sur une image du jeu : la position des prochains tuyaux, puis la hauteur, la vitesse et l'angle de l'oiseau](../images/python-games/flappy-numbers.png)

`task.json` leur donne des noms. Créez-le :

```json
{
  "schema": "ppokit.task/1",
  "name": "flappy",
  "namespace": "flappy",
  "observation": {
    "pipes": {
      "fields": ["x1", "top1", "bottom1", "x2", "top2", "bottom2", "x3", "top3", "bottom3"],
      "normalize": "running"
    },
    "bird": {
      "fields": ["height", "speed", "angle"],
      "normalize": "running"
    }
  },
  "actions": {
    "wing": { "head": "categorical", "names": ["wing"], "categories": 2 }
  },
  "rewards": {
    "Flight": { "label": "Points of the game", "weight": 1.0 }
  },
  "metrics": {
    "score": { "kind": "number", "label": "Pipes passed" }
  }
}
```

| Partie | Ce qu'elle dit |
|---|---|
| `observation` | les 12 nombres, **dans l'ordre du jeu**, en deux groupes : `pipes` (de gauche à droite, le premier vient peut-être d'être franchi) et `bird` (`height` est comptée à partir du haut). `normalize` les remet à l'échelle ; l'étape 8 montre pourquoi c'est important |
| `actions` | un choix entre 2 : `0` ne fait rien, `1` bat des ailes |
| `rewards` | les points. Il n'y a qu'une récompense, c'est donc celle du jeu : +0,1 à chaque pas en vie, +1 pour un tuyau, -1 pour un choc et -0,5 quand l'oiseau touche le haut de l'écran |
| `metrics` | ce que l'on mesure pour juger l'oiseau. `score` est un nom que le jeu donne dans son `info` |

Vous ne pouvez pas vous tromper sur les tailles sans le savoir : PPOStudio compare ce fichier au jeu avant de démarrer,
et dit ce qui diffère.

## 4. Lui donner un cerveau : network.json

Il y a deux cerveaux. L'**acteur** joue : il lit les 12 nombres et choisit. Le **critique** est un entraîneur : il
devine combien de points vont arriver, et l'acteur apprend à partir de l'écart. Il n'est là que pendant l'entraînement.
Créez `network.json` :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "pipes":    { "type": "input", "from": "observation.pipes" },
      "bird":     { "type": "input", "from": "observation.bird" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 64, "activation": "relu" },
      "wing":     { "type": "categorical_head" }
    },
    "edges": [
      ["pipes", "features.in1"], ["bird", "features.in2"],
      ["features", "trunk"], ["trunk", "wing"]
    ]
  },
  "critic": {
    "nodes": {
      "pipes":    { "type": "input", "from": "observation.pipes" },
      "bird":     { "type": "input", "from": "observation.bird" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 64, "activation": "relu" },
      "value":    { "type": "value" }
    },
    "edges": [
      ["pipes", "features.in1"], ["bird", "features.in2"],
      ["features", "trunk"], ["trunk", "value"]
    ]
  }
}
```

Vous le verrez bientôt sous forme de schéma dans Studio :

![L'acteur dans Studio : les entrées pipes et bird entrent dans un concat, puis dans un MLP, puis dans une tête à deux choix](../images/python-games/flappy-network.png)

Lisez le schéma de gauche à droite. Les deux groupes sont mis bout à bout (`concat`), traversent deux couches de 64
petits calculateurs (`mlp`) et ressortent sous forme de choix (`categorical_head`). Le critique est identique, mais il
donne un seul nombre : son pronostic. Vous pouvez aussi dessiner tout cela à la souris : [Partir de
zéro](from-scratch.md#6-construire-le-cerveau-lacteur-et-le-critique) montre comment faire.

## 5. Régler l'entraînement et l'examen

`project.json` relie les fichiers entre eux. La ligne à regarder est `libraries` : **le jeu est un fichier Python.**

```json
{
  "schema": "ppokit.project/1",
  "name": "flappy",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "300", "--history-every", "10"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "game.py", "network": "ppokit_graph_network" }
}
```

`training.json` dit comment il apprend :

```json
{
  "schema": "ppokit.train/1",
  "ppo": {
    "rollout_steps": 4096,
    "environments": 4,
    "minibatch": 128,
    "epochs": 4,
    "actor_learning_rate": 0.0005,
    "critic_learning_rate": 0.0005,
    "gamma": 0.99,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "value_normalization": "running",
    "seed": 1
  }
}
```

| Réglage | Ce qu'il fait |
|---|---|
| `rollout_steps`, `environments` | avant chaque leçon, l'oiseau joue 4096 pas, dans 4 parties en même temps |
| `minibatch`, `epochs` | il étudie ces pas 4 fois, par petits lots de 128 |
| `actor_learning_rate`, `critic_learning_rate` | à quel point un lot modifie chaque cerveau |
| `gamma` | jusqu'où il regarde vers l'avenir. 0.99 : environ 100 pas, le temps de franchir presque trois tuyaux |
| `entropy_coefficient` | un peu de curiosité : il continue d'essayer les deux choix |
| `target_kl` | une sécurité : quand un lot modifierait trop l'acteur, l'acteur le saute. Le critique, lui, apprend quand même de ce lot |
| `value_normalization` | ramène les pronostics du critique à une petite échelle stable, comme `normalize` le fait pour les nombres qu'il lit |
| `seed` | le hasard de cet entraînement. Le même nombre redonne le même entraînement |

Une leçon s'appelle une **mise à jour**.

Deux examens décident de ce que « bon » veut dire. Créez `eval/flappy_validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "flappy_validation",
  "seeds": { "first": 2001, "count": 16 },
  "episodes": 1,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "score.mean": ">= 18" },
  "best": [ { "metric": "score.mean", "prefer": "higher" } ]
}
```

Il est joué toutes les 10 mises à jour, sur 16 parties toujours identiques : l'oiseau est reçu avec
**18 tuyaux en moyenne, sur 20**. Dans ce fichier, `seeds` choisit les parties, `gates` est le seuil de réussite, et
`deterministic` signifie que l'oiseau prend toujours le choix qu'il préfère. Créez ensuite
`eval/flappy_confirmation.json`, avec 64 autres parties que l'entraînement ne regarde jamais :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "flappy_confirmation",
  "seeds": { "first": 7001, "count": 64 },
  "episodes": 1,
  "policy": "deterministic",
  "gates": { "score.mean": ">= 15" }
}
```

## 6. Entraîner

```sh
ppokit-run train --project . --updates 300 --history-every 10 --until-passed flappy_validation
```

Les premiers examens sont mauvais, puis tout s'accélère :

```text
evaluation 'flappy_validation' at update 10: 16 episodes, not passed  [score.mean 0 not met]
...
evaluation 'flappy_validation' at update 40: 16 episodes, not passed  [score.mean 6.75 not met]
evaluation 'flappy_validation' at update 50: 16 episodes, not passed  [score.mean 9.8125 not met]
evaluation 'flappy_validation' at update 60: 16 episodes, passed, new BEST  [score.mean 19.375 ok]
Suite 'flappy_validation' passed at update 60, checkpoint saved.
```

Cela a pris environ une minute sur un ordinateur à 4 processeurs. `--until-passed` arrête l'entraînement dès que
l'examen est réussi, et `--history-every` garde une copie de l'oiseau toutes les 10 mises à jour. En voici quatre :

![Quatre oiseaux côte à côte. Avant l'entraînement et après 20 mises à jour, ils s'écrasent sur le premier ou le deuxième tuyau. Après 40 mises à jour, l'oiseau franchit quelques tuyaux. Après 60, il ne s'arrête plus](../images/python-games/flappy-learning.gif)

Vos chiffres peuvent être un peu différents de ceux-ci, car deux ordinateurs ne calculent pas exactement de la même
façon. Avec cinq graines différentes, il nous a fallu 60 à 200 mises à jour.

Voici maintenant le second examen, sur 64 parties qu'il n'a jamais vues :

```sh
ppokit-run eval --project . --suite flappy_confirmation
```

```text
evaluation 'flappy_confirmation' at update 60: 64 episodes, passed  [score.mean 18.4219 ok]
```

**Vous préférez les boutons ?** Ouvrez le dossier dans Studio avec `ppokit-studio .`, cliquez sur **Train** et regardez
la courbe : elle montre les points de chaque partie. Cliquez ensuite sur **Stop**, puis sur **Play** :

![Dans Studio, on clique sur Train et la courbe monte, plus vite qu'en réalité. Puis Play ouvre la fenêtre du jeu, et l'oiseau franchit les tuyaux](../images/python-games/flappy-studio.gif)

## 7. Le regarder jouer

```sh
ppokit-run play --project .
```

La vraie fenêtre du jeu s'ouvre, et personne ne touche la barre d'espace. Fermez la fenêtre pour arrêter. Le terminal
affiche les points de chaque partie et la raison de sa fin : `terminated` pour un choc, `truncated` quand l'oiseau a
atteint les 20 tuyaux.

Pour voir ce qu'il valait au début, faites jouer l'une des copies :

```sh
ppokit-run play --project . --policy checkpoints/history/00000020/policy.ppokit
```

## 8. Pourquoi les nombres sont remis à l'échelle

Regardez de nouveau `"normalize": "running"` dans `task.json`. Un cerveau apprend mal quand un nombre bouge à peine et
qu'un autre fait des bonds. La position d'un trou varie par exemple entre 0,2 et 0,6, alors que l'angle de l'oiseau va
de -1 à 0,5. `running` mesure chaque nombre pendant que l'oiseau joue, et les ramène tous à la même échelle.
`value_normalization` fait de même pour les pronostics du critique.

Retirez les deux et entraînez de nouveau. Dans `task.json`, supprimez les deux lignes `"normalize": "running"` (ainsi
que la virgule à la fin de la ligne qui précède chacune), et dans `training.json`, la ligne `"value_normalization"`.
Puis :

```sh
ppokit-run train --project . --updates 200 --until-passed flappy_validation --fresh
```

`--fresh` repart de zéro. Cette fois, l'examen n'est jamais réussi : après 200 mises à jour, notre oiseau en était à
7,6 tuyaux, et son meilleur examen était de 9,7. Avec les trois lignes, 60 mises à jour avaient suffi.

**Remettez les trois lignes**, puis entraînez de nouveau comme à l'étape 6, avec `--fresh` : l'oiseau que vous avez
maintenant a appris sans elles, et PPOStudio refuse de mélanger les deux.

```sh
ppokit-run train --project . --updates 300 --history-every 10 --until-passed flappy_validation --fresh
```

Retenez-le pour vos propres projets. Quand rien ne s'apprend, regardez d'abord ce que voit l'agent.

## 9. Deux oiseaux, un seul cerveau : MAPPO

Voici maintenant deux oiseaux, dans le même ciel, avec les mêmes tuyaux. Ils doivent passer ensemble,
**sans jamais se toucher**. Si l'un tombe, les deux ont perdu.

Flappy Bird n'a pas de version à deux, alors nous en fabriquons une, dans un second dossier. Le jeu est installé une
nouvelle fois, car chaque projet a son propre Python. Sous Linux :

```sh
cd "$HOME"
mkdir flappyteam
cd flappyteam
mkdir eval
python3 -m venv .venv
.venv/bin/python -m pip install flappy-bird-gymnasium==0.4.0
```

Sous Windows, reprenez les lignes de l'étape 1, avec `flappyteam` à la place de `flappy`.

### Le jeu à deux : game.py

L'idée est simple : **deux parties de Flappy Bird tournent côte à côte avec les mêmes tuyaux**, un oiseau dans chacune.
Nous ajoutons seulement ce qui se passe entre les oiseaux. Créez `game.py` dans `flappyteam` :

```python
import flappy_bird_gymnasium
import gymnasium
import numpy
import pygame

BIRD_HEIGHT = 24


class TwoBirds:
    """Two games of Flappy Bird with the same pipes, played at the same time: one bird in each."""

    possible_agents = ["yellow", "blue"]

    def __init__(self, render_mode, pipe_gap):
        self.shown = render_mode is not None
        self.window = None
        self.games = {}
        for name in self.possible_agents:
            game = gymnasium.make("FlappyBird-v0", render_mode="rgb_array" if self.shown else None,
                                  pipe_gap=pipe_gap, bird_color=name, use_lidar=False, score_limit=20)
            self.games[name] = game.unwrapped

    def observation_space(self, name):
        return gymnasium.spaces.Box(-numpy.inf, numpy.inf, (14,))

    def action_space(self, name):
        return gymnasium.spaces.Discrete(2)

    def reset(self, seed=None, options=None):
        yellow, blue = self.games["yellow"], self.games["blue"]
        if seed is None:
            seed = int(yellow.np_random.integers(1_000_000))
        yellow.reset(seed=seed)
        blue.reset(seed=seed)
        yellow._player_y -= 40
        blue._player_y += 40
        self.agents = list(self.possible_agents)
        self.draw()
        views = {name: game._get_observation()[0] for name, game in self.games.items()}
        return self.add_the_mate(views), {name: {"score": 0} for name in self.agents}

    def step(self, actions):
        views, points, fell, won, infos = {}, {}, {}, {}, {}
        for name, game in self.games.items():
            views[name], points[name], fell[name], won[name], infos[name] = game.step(actions[name])

        yellow, blue = self.games["yellow"], self.games["blue"]
        touched = abs(yellow._player_y - blue._player_y) < BIRD_HEIGHT
        team_lost = touched or fell["yellow"] or fell["blue"]
        team_won = won["yellow"] and not team_lost
        team_points = -1.0 if team_lost else min(points.values())

        if team_lost or team_won:
            self.agents = []
        self.draw()
        everyone = self.possible_agents
        return (self.add_the_mate(views), {name: team_points for name in everyone},
                {name: team_lost for name in everyone}, {name: team_won for name in everyone}, infos)

    def add_the_mate(self, views):
        yellow, blue = views["yellow"], views["blue"]
        return {
            "yellow": numpy.append(yellow, [blue[9] - yellow[9], blue[10]]),
            "blue": numpy.append(blue, [yellow[9] - blue[9], yellow[10]]),
        }

    def draw(self):
        if not self.shown:
            return
        if self.window is None:
            self.window = pygame.display.set_mode((288, 512))
            self.clock = pygame.time.Clock()
        yellow, blue = self.games["yellow"], self.games["blue"]
        yellow.render()
        self.window.blit(yellow._surface, (0, 0))
        bird = pygame.transform.rotate(blue._images["player"][blue._player_idx], min(blue._player_rot, 20))
        self.window.blit(bird, (blue._player_x, blue._player_y))
        pygame.event.get()
        pygame.display.flip()
        self.clock.tick(30)

    def close(self):
        for game in self.games.values():
            game.close()


def make(render_mode=None, pipe_gap=200):
    return TwoBirds(render_mode, pipe_gap)
```

Le fichier paraît long, mais seules ces parties comptent :

| Partie | Ce qu'elle fait |
|---|---|
| `possible_agents` | les noms des joueurs. **C'est la ligne qui dit « je suis une équipe »** : PPOStudio donne et reçoit alors tout par nom |
| `reset` | démarre les deux parties avec le même `seed`, donc avec les mêmes tuyaux, et place un oiseau plus haut que l'autre |
| `step` | joue un pas dans chaque partie, puis regarde les deux : un contact ou une chute met fin à la partie pour l'équipe |
| `team_points` | **les deux oiseaux reçoivent toujours les mêmes points**. Aucun ne peut gagner seul |
| `add_the_mate` | chaque oiseau voit ses 12 nombres, et 2 de plus : à quelle distance se trouve son coéquipier, et à quelle vitesse il se déplace |
| `draw` | affiche une partie, et y dessine le second oiseau |

C'est ainsi que [PettingZoo](https://pettingzoo.farama.org/api/parallel/), le Gymnasium des équipes, écrit ses jeux
*parallèles* : si vous en trouvez un là-bas, il se branche de la même façon. Le trou est plus grand ici
(`pipe_gap=200`), puisque deux oiseaux doivent y passer.

### Ce qui change dans les autres fichiers

`task.json` indique qu'il y a deux agents et ajoute le groupe `mate`. La partie `critic` est nouvelle elle aussi :

```json
{
  "schema": "ppokit.task/1",
  "name": "flappyteam",
  "namespace": "flappyteam",
  "agents": { "min": 2, "max": 2 },
  "observation": {
    "pipes": {
      "fields": ["x1", "top1", "bottom1", "x2", "top2", "bottom2", "x3", "top3", "bottom3"],
      "normalize": "running"
    },
    "bird": {
      "fields": ["height", "speed", "angle"],
      "normalize": "running"
    },
    "mate": {
      "fields": ["mate_distance", "mate_speed"],
      "normalize": "running"
    }
  },
  "actions": {
    "wing": { "head": "categorical", "names": ["wing"], "categories": 2 }
  },
  "rewards": {
    "Flight": { "label": "Points of the team", "weight": 1.0 }
  },
  "metrics": {
    "score": { "kind": "number", "label": "Pipes passed" }
  },
  "critic": {
    "own": { "size": 14 },
    "team_mean": { "size": 14 },
    "team_max": { "size": 14 },
    "living": { "size": 1 },
    "team": { "size": 1 }
  }
}
```

`network.json` : **il n'y a toujours qu'un seul acteur**. Les deux oiseaux utilisent le même cerveau, chacun avec ses
14 nombres. Le critique, l'entraîneur, regarde les deux oiseaux ensemble :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "pipes":    { "type": "input", "from": "observation.pipes" },
      "bird":     { "type": "input", "from": "observation.bird" },
      "mate":     { "type": "input", "from": "observation.mate" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 64, "activation": "relu" },
      "wing":     { "type": "categorical_head" }
    },
    "edges": [
      ["pipes", "features.in1"], ["bird", "features.in2"], ["mate", "features.in3"],
      ["features", "trunk"], ["trunk", "wing"]
    ]
  },
  "critic": {
    "nodes": {
      "own":      { "type": "input", "from": "critic.own" },
      "mean":     { "type": "input", "from": "critic.team_mean" },
      "together": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 64, "activation": "relu" },
      "value":    { "type": "value" }
    },
    "edges": [
      ["own", "together.in1"], ["mean", "together.in2"],
      ["together", "trunk"], ["trunk", "value"]
    ]
  },
  "team_critic": {
    "features": "features",
    "own": "critic.own",
    "mean": "critic.team_mean",
    "max": "critic.team_max",
    "living_fraction": "critic.living",
    "team_fraction": "critic.team"
  }
}
```

C'est **MAPPO** : PPO pour une équipe, avec un seul acteur pour tous et un critique qui voit tout le monde.
`team_critic` dit ce que le critique reçoit de l'équipe : les 14 nombres de l'oiseau jugé (`own`) et la moyenne des
deux oiseaux (`mean`). Vous n'êtes pas obligé de le taper : dans Studio, ouvrez **Network**, **Critic**, puis
**Team critic**, et choisissez chaque ligne dans une liste.
[Partir de zéro, partie 2](from-scratch-team.md#1-lidée-ppo-pour-une-équipe) explique chaque ligne, et pourquoi cela
fonctionne.

Deux fichiers ne changent que par un nom. `project.json` :

```json
{
  "schema": "ppokit.project/1",
  "name": "flappyteam",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "300", "--history-every", "10"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "game.py", "network": "ppokit_graph_network" }
}
```

Et les deux examens, `eval/flappyteam_validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "flappyteam_validation",
  "seeds": { "first": 2001, "count": 16 },
  "episodes": 1,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "score.mean": ">= 18" },
  "best": [ { "metric": "score.mean", "prefer": "higher" } ]
}
```

puis `eval/flappyteam_confirmation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "flappyteam_confirmation",
  "seeds": { "first": 7001, "count": 64 },
  "episodes": 1,
  "policy": "deterministic",
  "gates": { "score.mean": ">= 15" }
}
```

**`training.json` est le même fichier** : copiez celui du premier oiseau (avec `value_normalization` !).

```sh
cp ../flappy/training.json .
```

### Entraîner l'équipe

```sh
ppokit-run train --project . --updates 300 --history-every 10 --until-passed flappyteam_validation
ppokit-run eval --project . --suite flappyteam_confirmation
ppokit-run play --project .
```

```text
evaluation 'flappyteam_validation' at update 50: 16 episodes, not passed  [score.mean 1.5 not met]
...
evaluation 'flappyteam_validation' at update 90: 16 episodes, not passed  [score.mean 17.125 not met]
evaluation 'flappyteam_validation' at update 110: 16 episodes, not passed  [score.mean 4.625 not met]
...
evaluation 'flappyteam_validation' at update 140: 16 episodes, passed, new BEST  [score.mean 18.4375 ok]
...
evaluation 'flappyteam_confirmation' at update 140: 64 episodes, passed  [score.mean 19.5625 ok]
```

C'est plus long que pour un seul oiseau : 80 secondes ici. Avec cinq graines différentes, il nous a fallu 120 à 140
mises à jour. L'examen peut baisser un moment avant d'être réussi : c'est habituel, continuez.

Regardez-les. Personne ne leur a dit comment se partager le trou : **ils ont appris à garder leurs distances**,
parce que les mêmes points vont aux deux.

## 10. À vous : un autre jeu

Pour un autre jeu Gymnasium, créez un nouveau dossier avec son propre `.venv`, comme à l'étape 1. Copiez-y les fichiers
de `flappy`, **mais pas le dossier `checkpoints`**, qui contient l'oiseau entraîné. Modifiez ensuite :

1. **Les noms** : `name` dans `project.json`, `name` et `namespace` dans `task.json`, les deux fichiers de `eval` et
   leur `suite`.
2. **Le jeu** : son paquet avec `pip install`, et l'appel dans `game.py`.
3. **`task.json`**. Cette commande affiche ce qu'un jeu montre et ce qu'il attend :

```sh
.venv/bin/python -c "import game; g = game.make(); print(g.observation_space, g.action_space, g.reset(), sep='\n')"
```

| Le jeu dit | Dans `task.json` |
|---|---|
| `Box(..., (12,), ...)` en premier : 12 nombres à voir | 12 noms dans `observation`, dans les groupes de votre choix |
| `Discrete(2)` : un choix entre 2 | `"head": "categorical"`, un nom, `"categories": 2` |
| `MultiDiscrete([3 2])` | deux actions `categorical`, de 3 et 2 catégories |
| `MultiBinary(4)` | `"head": "bernoulli"`, 4 noms |
| `Box(-2.0, 2.0, (1,), ...)` pour l'action | `"head": "gaussian"`, 1 nom, `"bounds": [-1, 1]`, `"map": "clip"`. PPOStudio ramène -1 et 1 aux limites du jeu |

Vous choisissez librement le nom de la récompense.

**Le jeu ne montre qu'une image ?** Transformez-la d'abord en quelques nombres : [Apprendre à une IA à
piloter](car-racing.md) le fait, étape par étape, avec un jeu de course de Gymnasium.

4. **`network.json`** : les groupes dans les entrées, et la tête : `categorical_head`, `bernoulli_head` ou
   `gaussian_head`.
5. **Les métriques**, dans `task.json`, et le seuil de réussite, dans `eval`. Une métrique est un nom du dernier `info`
   du jeu. L'une d'elles ne demande rien au jeu : `"steps": { "kind": "number" }`, la longueur d'une partie.

Entraînez-le ensuite avec la commande de l'étape 6 et le nouveau nom de l'examen. CartPole, par exemple, où un bâton
doit rester debout, s'écrit `gymnasium.make("CartPole-v1", render_mode=render_mode)` : 4 nombres à voir, un choix
entre 2, et un seuil de réussite de `"steps.mean": ">= 475"`. Son paquet est `"gymnasium[classic-control]"`. Il apprend
en quelques secondes.

Bon à savoir :

- **Plusieurs récompenses.** Un jeu qui écrit `info["rewards"] = {"Pipe": 1.0, "Crash": 0.0}` donne chacune séparément.
  Nommez-les dans `task.json` : vous pouvez alors les pondérer à cet endroit, et Studio trace une courbe pour chacune.
- **Un curriculum.** Un curriculum va du facile au difficile, étape par étape. Les réglages d'une étape (`payload`)
  deviennent les arguments de `make()`. `make(render_mode=None, pipe_gap=100)` peut commencer avec `{"pipe_gap": 160}`,
  puis rétrécir le trou plus tard. [Partir de zéro](from-scratch.md#11-rendre-le-jeu-difficile-le-curriculum) montre comment
  écrire les étapes.
- **Les images.** On apprend plus vite avec des nombres : donnez-les quand le jeu en a. Pour un jeu qui ne montre
  qu'une image, [Trier des pièces en vidéo](sort-parts.md) explique les blocs qui en lisent une.
- **La vitesse.** Chaque partie tourne dans son propre Python. Autant d'`environments` que votre ordinateur a de
  processeurs, c'est un bon point de départ.
- **Votre oiseau entraîné ailleurs.** `ppokit-run export` écrit l'acteur dans un seul fichier C : voir
  [Exporter et distribuer votre agent](../guides/ship-your-agent.md).

## En cas de problème

| Vous voyez | Faites ceci |
|---|---|
| `ModuleNotFoundError: No module named 'flappy_bird_gymnasium'` | le jeu n'est pas dans le Python utilisé, dont le nom figure sous le message. Copiez la ligne `pip install` qui est affichée. Si ce Python n'est pas celui de `.venv`, le dossier `.venv` n'est pas à côté de `project.json` |
| `this game is written in Python, and no Python was found` | créez le `.venv` de l'étape 1, ou mettez le chemin de votre Python dans la variable `PPOSTUDIO_PYTHON` |
| `the game shows 180 numbers at each step, but "observation" of task.json describes 12` | il manque `use_lidar=False` dans `game.py` |
| `the game waits for one choice among 2` | `actions` ne décrit pas les choix du jeu |
| `task.json has the metric "score", but the game does not give it` | le message donne la liste des noms qui existent : utilisez l'un d'eux |
| `the agent "blue" joined the game during an episode, which is not supported` | dans une équipe, donnez tous les agents à la réinitialisation : un agent parti ne peut pas revenir avant l'épisode suivant |
| `game.py, line 12: ...` | une erreur du jeu lui-même. La ligne est celle de votre fichier, et les détails sont affichés au-dessus |
| `it reads raw observations, task.json now normalizes some` | vous avez modifié `normalize` après l'entraînement : entraînez de nouveau avec `--fresh` |
| `it was trained for the task` | le dossier `checkpoints` vient d'un autre projet : entraînez avec `--fresh` |
| pas de fenêtre avec `play` | donnez `render_mode` au jeu dans `make()`, et vérifiez que vous n'êtes pas sur un ordinateur sans écran |
| il n'apprend pas | les trois lignes de l'étape 8, puis [Mon agent n'apprend pas](../guides/why-not-learning.md) |

---

← [Donner une mémoire à une IA](storm-lstm.md) · [Toute la documentation](../README.md) · [Voiture de course en Python](car-racing.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
