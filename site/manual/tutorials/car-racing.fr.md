# Apprendre à une IA à piloter une voiture de course, en Python

[Documentation](../README.md) › Tutorials

Dans ce guide, une voiture apprend à finir un tour sur des routes qu'elle n'a jamais vues. Le jeu est **CarRacing-v3**,
de [Gymnasium](https://gymnasium.farama.org), et le circuit est nouveau à chaque partie. À gauche, la voiture avant
l'entraînement. À droite, la même voiture après environ une minute d'entraînement :

![À gauche : avant l'entraînement, la voiture sort tout de suite de la route. À droite : après, elle suit les virages et finit son tour](../images/car-racing/before-after.gif)

Toutes les lignes nécessaires sont sur cette page, et il n'y a rien à compiler avant l'étape 9. Comptez une demi-heure.
Il faut savoir lire du Python simple. Vous découvrez PPOStudio ? [Flappy Bird](python-games.md) est plus court et
explique chaque fichier plus lentement.

| Étape | Vous écrivez | Vous allez |
|---|---|---|
| [1](#1-installer-le-jeu) | | installer le jeu, dans son propre dossier |
| [2](#2-transformer-la-route-en-huit-nombres) | `game.py` | transformer une image en huit nombres |
| [3](#3-confier-les-pédales-à-une-règle-simple) | `game.py` | freiner avant les virages |
| [4](#4-compter-les-points-et-terminer-la-course) | `game.py` | compter les points, et distinguer une fin d'une coupure |
| [5](#5-décrire-le-jeu-et-le-cerveau) | `task.json`, `network.json` | nommer les nombres et choisir un cerveau |
| [6](#6-régler-lentraînement-et-deux-examens) | `project.json`, `training.json`, `eval/*.json` | garder des circuits pour l'examen final |
| [7](#7-entraîner) | | l'entraîner |
| [8](#8-le-tester-sur-des-circuits-inconnus-et-le-regarder) | | le tester sur 64 circuits inconnus, et le regarder |
| [9](#9-emporter-le-pilote-en-c) | `pilot.c`, `drive_with_c.py` | le faire courir sans PPOStudio |

Les fichiers terminés sont dans [examples/apex](../../examples/apex). Après la version 2.0.2, ils sont aussi dans votre
dossier PPOStudio, dans `share/PPOStudio/examples/apex`. La page de l'exemple montre [le film et le réseau dessiné dans
Studio](https://benoitfragit.github.io/ppostudio-production/example.html?game=apex).

## 1. Installer le jeu

Il vous faut Python 3.10 à 3.13 et [PPOStudio installé](../../downloads.html), avec son dossier `bin` dans le `PATH`
([comment faire](quickstart.md)). Créez un dossier vide nommé `apex`, ouvrez-y un terminal et tapez :

```sh
python3 -m venv .venv
.venv/bin/python -m pip install "gymnasium[box2d]==1.4.0"
```

Sous Windows :

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install "gymnasium[box2d]==1.4.0"
```

**Le jeu reste dans ce dossier.** PPOStudio ne le contient pas et n'en a pas besoin : supprimez le dossier, et il ne
reste rien. PPOStudio trouve `.venv` tout seul quand il est à côté de `project.json`.

| Ce qui est installé | Réalisé par | Licence |
|---|---|---|
| Gymnasium 1.4.0, avec le jeu CarRacing-v3 | Farama Foundation ; le jeu a été créé par Oleg Klimov | MIT |
| Box2D 2.3.10, la physique | Erin Catto, et les auteurs de pybox2d | zlib |
| pygame-ce, la fenêtre | la communauté pygame | LGPL 2.1 |

## 2. Transformer la route en huit nombres

CarRacing montre une image de 96 × 96 pixels. Une IA peut apprendre à partir d'images, mais c'est bien plus long. Le jeu
sait où se trouve la route, donc huit nombres suffisent :

![Une voiture vue de dessus avant un virage. offset est sa distance au milieu de la route, heading est la direction de son nez, et near, middle et far sont trois points de la route devant elle](../images/car-racing/numbers.png)

| Nombre | Ce qu'il dit |
|---|---|
| `offset` | à quelle distance la voiture se trouve du milieu de la route, et de quel côté |
| `heading` | l'angle entre la voiture et la route |
| `near`, `middle`, `far` | la direction de la route 3, 7 et 12 dalles plus loin |
| `speed`, `spin` | à quelle vitesse la voiture roule, et à quelle vitesse elle tourne sur elle-même |
| `wheel` | son dernier coup de volant |

Tous sont ramenés entre -1 et 1 : un réseau apprend mal quand un nombre est cent fois plus grand qu'un autre.

Créez `game.py` et commencez par ceci :

```python
"""The car racing game of Gymnasium, seen as numbers: the AI steers, a simple rule holds the pedals."""
import math

import gymnasium
import numpy
from gymnasium.envs.box2d.car_racing import TRACK_WIDTH, CarRacing

LOOK_AHEAD = (3, 7, 12)  # tiles of road in front of the car
STEERING = (-1.0, -0.5, -0.2, 0.0, 0.2, 0.5, 1.0)
FRAMES = 5  # the game draws 50 frames a second, the AI decides 10 times a second
TIME_LIMIT = 600  # decisions: one minute


def turn(angle):
    """The same angle, between -pi and pi."""
    return (angle + math.pi) % (2 * math.pi) - math.pi


class Circuit(CarRacing):
    """The game itself. It paints a picture at each frame for AIs that see images: ours does not need it."""

    def _render(self, mode):
        return None if mode == "state_pixels" else super()._render(mode)
```

`Circuit` est le jeu lui-même. Il dessine une image à chaque trame, même quand personne ne regarde. Nous sautons cette
image, et l'entraînement va plus vite.

Vient ensuite la classe avec laquelle PPOStudio va jouer :

```python
class Apex(gymnasium.Env):
    metadata = {"render_modes": ["human", "rgb_array"], "render_fps": 50}

    def __init__(self, render_mode=None):
        self.render_mode = render_mode
        self.circuit = Circuit(render_mode=render_mode)
        self.observation_space = gymnasium.spaces.Box(-1.0, 1.0, (8,), numpy.float32)
        self.action_space = gymnasium.spaces.Discrete(len(STEERING))

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.circuit.reset(seed=seed)
        self.road = numpy.array([tile[2:4] for tile in self.circuit.track])
        self.place, self.last, self.time = 0, 0.0, 0
        return self.look(), self.score(False)

    def look(self):
        """Eight numbers between -1 and 1."""
        car = self.circuit.car.hull
        here = numpy.array(car.position)
        # The nearest tile, searched around the last one: the road can come back close to itself.
        near = numpy.arange(self.place - 5, self.place + 15) % len(self.road)
        self.place = int(near[numpy.argmin(((self.road[near] - here) ** 2).sum(axis=1))])
        ahead = self.road[(self.place + 1) % len(self.road)] - self.road[self.place]
        side = here - self.road[self.place]
        self.offset = float(ahead[0] * side[1] - ahead[1] * side[0]) / float(numpy.hypot(*ahead)) / TRACK_WIDTH
        nose = car.angle + math.pi / 2  # the car points up when its angle is zero
        self.bends = []
        for tiles in LOOK_AHEAD:
            x, y = self.road[(self.place + tiles) % len(self.road)] - here
            self.bends.append(turn(math.atan2(y, x) - nose))
        self.speed = float(numpy.hypot(*car.linearVelocity))
        seen = [
            self.offset / 1.5,
            turn(math.atan2(ahead[1], ahead[0]) - nose) / math.pi,
            *(bend / math.pi for bend in self.bends),
            self.speed / 100,
            car.angularVelocity / 5,
            self.last,
        ]
        return numpy.clip(numpy.array(seen, numpy.float32), -1.0, 1.0)
```

## 3. Confier les pédales à une règle simple

Le jeu a trois commandes : le volant, l'accélérateur et le frein. Ici, l'IA n'apprend que **le volant**. Quatre lignes
tiennent les pédales : elles regardent le virage lointain et choisissent une vitesse.

```python
    def pedals(self):
        """Slow down before a bend, speed up on a straight."""
        wanted = 65 - 45 * min(1.0, abs(self.bends[-1]))
        if self.speed < wanted:
            return 0.5, 0.0
        return 0.0, min(0.6, (self.speed - wanted) / 30)
```

Ce n'est pas de la triche, c'est un choix, et vous devez le dire quand vous montrez vos résultats. Une règle qui s'écrit
en quatre lignes n'a pas besoin d'être apprise. Pour voir ce qu'apporte l'IA, nous avons aussi écrit une règle simple
pour le volant : elle finit 52 circuits sur 64, en 32,6 secondes en moyenne. Le pilote entraîné finit les 64, en
22,0 secondes.

## 4. Compter les points et terminer la course

```python
    def step(self, action):
        self.last = STEERING[int(action)]
        before = self.circuit.tile_visited_count
        lap = False
        for _ in range(FRAMES):
            gas, brake = self.pedals()
            # In this game, a positive wheel turns right.
            _, _, over, _, info = self.circuit.step(numpy.array([self.last, gas, brake], numpy.float32))
            if over:
                lap = bool(info.get("lap_finished"))
                break
        seen = self.look()
        self.time += 1
        lost = abs(self.offset) > 1.5 and not lap
        new = self.circuit.tile_visited_count - before
        points = 100 * new / len(self.road) - 0.05 * self.offset**2 + 10 * lap - 10 * lost
        return seen, points, lap or lost, self.time >= TIME_LIMIT, self.score(lap)

    def score(self, lap):
        return {
            "road": self.circuit.tile_visited_count / len(self.road),
            "lap": float(lap),
            "seconds": self.time * FRAMES / 50,
        }

    def render(self):
        return self.circuit.render()

    def close(self):
        self.circuit.close()


def make(render_mode=None):
    return Apex(render_mode)
```

**Les points.** 100 points pour toute la route, partagés entre ses dalles : seule la route nouvelle rapporte, donc une
voiture qui attend ou qui tourne en rond ne gagne rien. Une petite somme est retirée quand la voiture s'écarte du
milieu. Viennent ensuite 10 points pour un tour fini, et -10 pour une sortie de route.

**Deux façons de s'arrêter.** `step()` renvoie deux réponses, et les confondre est une erreur courante :

| Réponse | Ici | Ce que l'IA apprend |
|---|---|---|
| fin (`terminated`) | le tour est fini, ou la voiture est sortie de la route | rien ne vient après : l'avenir vaut 0 |
| coupure (`truncated`) | une minute s'est écoulée | la course aurait pu continuer : PPOStudio estime ce qu'il restait à gagner |

**Route parcourue ne veut pas dire tour fini.** `road` est la part des dalles que la voiture a touchées. `lap` vient du
jeu, qui dit oui quand la voiture est revenue au départ avec au moins 95 % des dalles touchées. Une voiture peut
parcourir 90 % de la route et rater quand même son tour, donc l'examen regarde `lap`.

Vérifiez que le jeu répond :

```sh
.venv/bin/python -c "import game; g = game.make(); print(g.observation_space, g.action_space, g.reset(seed=1), sep='\n')"
```

Vous devez voir une `Box` de 8 nombres, `Discrete(7)`, puis les huit premiers nombres.

## 5. Décrire le jeu et le cerveau

`task.json` donne un nom à chaque nombre, dans l'ordre de `look()`. Les sept choix sont les sept positions du volant :

```json
{
  "schema": "ppokit.task/1",
  "name": "apex",
  "namespace": "apex",
  "observation": {
    "road": { "fields": ["offset", "heading", "near", "middle", "far"] },
    "car": { "fields": ["speed", "spin", "wheel"] }
  },
  "actions": {
    "steering": {
      "head": "categorical",
      "names": ["steering"],
      "categories": 7
    }
  },
  "rewards": {
    "Race": {
      "label": "Points of the race",
      "weight": 1.0
    }
  },
  "metrics": {
    "lap": { "kind": "flag", "label": "Lap finished" },
    "road": { "kind": "number", "label": "Share of the road covered" },
    "seconds": { "kind": "number", "label": "Time on the road" }
  }
}
```

`network.json` est le cerveau. Les deux groupes sont mis bout à bout, traversent deux couches de 48 et ressortent sous
forme de choix entre sept positions :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "road": { "type": "input", "from": "observation.road" },
      "car": { "type": "input", "from": "observation.car" },
      "features": { "type": "concat" },
      "trunk": { "type": "mlp", "layers": 2, "width": 48, "activation": "tanh" },
      "steering": { "type": "categorical_head" }
    },
    "edges": [
      ["road", "features.in1"],
      ["car", "features.in2"],
      ["features", "trunk"],
      ["trunk", "steering"]
    ]
  },
  "critic": {
    "nodes": {
      "road": { "type": "input", "from": "observation.road" },
      "car": { "type": "input", "from": "observation.car" },
      "features": { "type": "concat" },
      "trunk": { "type": "mlp", "layers": 2, "width": 48, "activation": "tanh" },
      "value": { "type": "value" }
    },
    "edges": [
      ["road", "features.in1"],
      ["car", "features.in2"],
      ["features", "trunk"],
      ["trunk", "value"]
    ]
  }
}
```

Vous préférez le dessiner ? La [page de l'exemple](https://benoitfragit.github.io/ppostudio-production/example.html?game=apex#build)
montre ce réseau construit à la souris dans Studio.

## 6. Régler l'entraînement et deux examens

`project.json` :

```json
{
  "schema": "ppokit.project/1",
  "name": "apex",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "60", "--history-every", "5"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "game.py", "network": "ppokit_graph_network" }
}
```

`training.json` :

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
    "gamma": 0.98,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "value_normalization": "running",
    "seed": 1
  }
}
```

Viennent ensuite deux examens, dans un dossier `eval` : créez-le avec `mkdir eval`. **Le premier aide à choisir** :
toutes les 5 mises à jour, il joue 16 circuits et garde le meilleur pilote. Le meilleur est celui qui finit le plus de
tours, puis celui qui met le moins de temps. `eval/apex_validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "apex_validation",
  "seeds": { "first": 2001, "count": 16 },
  "episodes": 1,
  "policy": "deterministic",
  "during_training": { "every_updates": 5 },
  "gates": { "lap.rate": ">= 0.9" },
  "best": [
    { "metric": "lap.rate", "prefer": "higher" },
    { "metric": "seconds.mean", "prefer": "lower" }
  ]
}
```

**Le second est le vrai test** : 64 autres circuits, qui ne servent ni à apprendre ni à choisir.
`eval/apex_confirmation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "apex_confirmation",
  "seeds": { "first": 7001, "count": 64 },
  "episodes": 1,
  "policy": "deterministic",
  "gates": { "lap.rate": ">= 0.85" }
}
```

> **De quel circuit s'agit-il ?** Les graines de `eval` ne sont pas celles que reçoit `reset()` : à partir de chacune,
> PPOStudio en fabrique une nouvelle, la même à chaque fois. Pour les voir, ajoutez `print("circuit", seed)` au début de
> `reset()` et lancez un examen. La graine 2001 donne `circuit 2001006003`. C'est le nombre à utiliser pour rejouer ce
> circuit dans votre propre script.

## 7. Entraîner

```sh
ppokit-run train --project . --updates 60 --history-every 5
```

Il faut 80 secondes sur un ordinateur à 4 processeurs. Vous voyez :

```
update 1/60  episodes 303  mean return -8.08219  explained variance 0.00368999
...
evaluation 'apex_validation' at update 5: 16 episodes, not passed  [lap.rate 0.8125 not met]
...
evaluation 'apex_validation' at update 10: 16 episodes, passed, new BEST  [lap.rate 0.9375 ok]
...
evaluation 'apex_validation' at update 45: 16 episodes, passed, new BEST  [lap.rate 1 ok]
```

`lap.rate` est la part des tours finis. À partir de la mise à jour 15, il reste à 1 : ensuite, la voiture apprend
seulement à aller plus vite. Vos chiffres peuvent varier un peu d'un ordinateur à l'autre.

## 8. Le tester sur des circuits inconnus, et le regarder

```sh
ppokit-run eval --project . --suite apex_confirmation --best
```

```
evaluation 'apex_confirmation' at update 45: 64 episodes, passed  [lap.rate 1 ok]
```

Faites passer le même examen au pilote d'avant l'entraînement :

```sh
ppokit-run eval --project . --suite apex_confirmation --policy checkpoints/history/00000000/policy.ppokit
```

| Sur les mêmes 64 circuits | Tours finis | Temps moyen d'un tour |
|---|---|---|
| avant l'entraînement | 0 | sort de la route après environ une seconde |
| une règle simple écrite à la main | 52 | 32,6 s |
| le pilote entraîné | 64 | 22,0 s |

Un seul entraînement peut avoir de la chance. Nous l'avons relancé avec les graines 2 et 3 dans `training.json` : ces
pilotes finissent 64 et 63 circuits sur 64.

Regardez-le maintenant, dans la vraie fenêtre du jeu. Fermez la fenêtre pour arrêter :

```sh
ppokit-run play --project . --best
```

## 9. Emporter le pilote, en C

Le pilote entraîné peut quitter PPOStudio. Cette commande l'écrit dans un seul fichier C99, sans bibliothèque à
ajouter :

```sh
ppokit-run export --project . --output agent.h
```

`pilot.c` l'entoure de deux fonctions, `start()` et `steer()` :

```c
/* SPDX-FileCopyrightText: 2026 benoitfragit
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 */
/* The trained driver in C99. agent.h comes from: ppokit-run export */
#define POLICY_IMPLEMENTATION
#include "agent.h"

static policy_state memory;

#ifdef _WIN32
#define EXPORT __declspec(dllexport)
#else
#define EXPORT
#endif

EXPORT void start(void) /* at the start of every race */
{
    policy_reset(&memory);
}

EXPORT int steer(const float seen[POLICY_OBSERVATION_SIZE])
{
    float action[POLICY_ACTION_SIZE];
    return policy_act(&memory, seen, action) == POLICY_OK ? (int)action[0] : 3; /* 3: wheel straight */
}
```

`drive_with_c.py` joue au même jeu, mais c'est le code C qui tient le volant :

```python
# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""One race driven by the exported C code: PPOStudio is no longer there."""
import ctypes
import pathlib
import sys

import game

pilot = ctypes.CDLL(str(pathlib.Path("pilot.dll" if sys.platform == "win32" else "pilot.so").resolve()))
circuit = int(sys.argv[1]) if len(sys.argv) > 1 else 1
race = game.make(render_mode="human")
seen, info = race.reset(seed=circuit)
pilot.start()
over = False
while not over:
    seen, _, ended, late, info = race.step(pilot.steer(seen.ctypes.data_as(ctypes.POINTER(ctypes.c_float))))
    over = ended or late
race.close()
print("Lap finished" if info["lap"] else "Lost", "in", info["seconds"], "seconds")
```

Sous Linux, avec gcc :

```sh
gcc -std=c99 -O2 -shared -fPIC pilot.c -o pilot.so -lm
.venv/bin/python drive_with_c.py 4
```

```
Lap finished in 20.3 seconds
```

Sur les 64 circuits de l'examen, le code C et PPOStudio ont fini exactement dans le même temps, circuit par circuit. Les
constantes du pilote occupent 12,5 Ko. Sous Windows, compilez `pilot.c` en `pilot.dll` ; nous ne l'avons pas essayé.

## Ce que cet exemple ne fait pas

- Il ne lit pas l'image du jeu : il utilise les positions que le jeu connaît.
- Il n'apprend pas les pédales. À vous : ajoutez une seconde action à `task.json`, et utilisez-la dans `pedals()`.
- Il roule seul, sans autres voitures.

## En cas de problème

| Vous voyez | Faites ceci |
|---|---|
| `No module named 'gymnasium'` | `.venv` n'est pas à côté de `project.json` : refaites l'étape 1 dans ce dossier |
| `No module named 'Box2D'` | installez `"gymnasium[box2d]==1.4.0"`, avec les guillemets : certains terminaux retirent les crochets |
| pip essaie de compiler Box2D, et échoue | ce Python est trop ancien ou trop récent : utilisez une version de 3.10 à 3.13 |
| pas de fenêtre avec `play` | l'ordinateur n'a pas d'écran : `train` et `eval` fonctionnent quand même |
| `lap.rate` reste à 0 | l'ordre des nombres dans `task.json` doit être celui de `look()` ; voyez ensuite [Mon agent n'apprend pas](../guides/why-not-learning.md) |

---

← [Flappy Bird en Python](python-games.md) · [Toute la documentation](../README.md) · [Écrire votre projet](write-your-own-game.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
