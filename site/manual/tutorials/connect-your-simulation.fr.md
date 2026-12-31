# Brancher votre simulation

[Documentation](../README.md) › Tutorials

Vous avez une simulation ou un jeu en C++, et vous voulez qu'une IA apprenne à le piloter. Ce tutoriel part d'une petite simulation de drone qui ne connaît pas PPOStudio, et va jusqu'au programme final piloté par l'IA. Chaque étape donne la commande à taper, le résultat à obtenir, puis ce que vous devez changer pour votre propre simulation.

![À gauche, l'IA après une seule mise à jour : le drone tombe ou sort de la pièce. À droite, après 100 mises à jour : il rejoint la cible depuis tous les départs.](../images/connect/flights.svg)

*Douze vols enregistrés avec la même simulation. Le cercle est la cible. À gauche, l'IA n'a presque rien appris. À droite, elle s'est entraînée pendant neuf secondes.*

| Étape | Ce que vous faites |
|---|---|
| [1](#1-faire-tourner-lexemple-complet) | faire tourner l'exemple complet |
| [2](#2-regarder-la-simulation-de-départ) | regarder la simulation, avant l'IA |
| [3](#3-répondre-à-quatre-questions) | décider ce que l'IA voit, fait, gagne, et quand le vol se termine |
| [4](#4-écrire-taskjson) | écrire ces choix dans `task.json` |
| [5](#5-écrire-environmentcpp) | relier la simulation dans `environment.cpp` |
| [6](#6-ajouter-les-autres-fichiers) | copier les autres fichiers |
| [7](#7-vérifier-avant-dentraîner) | vérifier votre code avant d'entraîner |
| [8](#8-entraîner-et-évaluer) | entraîner et évaluer l'IA, en ligne de commande ou dans Studio |
| [9](#9-voir-le-drone-voler) | voir le drone voler |
| [10](#10-monter-la-difficulté-par-niveaux) | monter la difficulté par niveaux |
| [11](#11-mettre-lia-dans-votre-programme) | mettre l'IA dans votre programme |
| [12](#12-passer-à-votre-simulation) | recommencer avec votre simulation |

Vous devez savoir lire du C++. Aucune connaissance en apprentissage automatique n'est nécessaire.

## 1. Faire tourner l'exemple complet

Commencez par vérifier que tout fonctionne sur votre ordinateur, avant d'écrire une ligne.

1. [Installez le SDK](../../api.html#install) dans le dossier `ppostudio` de votre dossier personnel, avec CMake et un compilateur C++.
2. [Téléchargez le projet drone (drone.zip)](../../api/drone.zip) et décompressez-le.
3. Ouvrez un terminal dans le dossier `drone`. Sous Windows, utilisez **Developer PowerShell for VS 2022**.

Dans chaque nouveau terminal, indiquez d'abord où se trouve PPOStudio. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Les commandes suivantes sont les mêmes sur les deux systèmes. La première prépare la compilation et la deuxième compile :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation se termine par `Built target drone_libraries`, ou par une ligne qui cite cette cible sous Windows. Trois bibliothèques sont apparues à côté de `project.json` : `drone_environment`, `drone_visualiser` et `ppokit_graph_network`, en `.so` sous Linux et en `.dll` sous Windows.

Entraînez maintenant l'IA, puis évaluez-la sur des vols qu'elle n'a jamais faits :

```sh
ppokit-run train --project . --updates 100
ppokit-run eval --project . --suite drone_confirmation
```

La dernière ligne doit être celle-ci :

```text
evaluation 'drone_confirmation' at update 100: 128 episodes, passed  [held.rate 1 ok]
```

`held.rate 1` signifie que le drone était sur la cible à la fin des 128 vols. Si une commande échoue, son message est expliqué dans [Messages d'erreur](../guides/troubleshooting.md).

## 2. Regarder la simulation de départ

Voici `drone.hpp`. Un drone, vu de côté, vole dans une pièce de 10 mètres. À chaque vol, il part d'un endroit au hasard et subit un vent différent. Il doit rejoindre une cible au milieu de la pièce, à 5 mètres de haut, et y rester.

```cpp
// The simulation, as it was before any AI: a drone in the wind, seen from the side.
#pragma once

#include <cmath>
#include <cstdint>
#include <random>

class Drone
{
public:
    static constexpr double TimeStep = 0.05; // seconds

    explicit Drone(std::uint32_t seed) : random_(seed) {}

    // Puts the drone somewhere in the room, with a new wind.
    void Restart()
    {
        x = Between(-4.0, 4.0);
        z = Between(1.0, 9.0);
        vx = vz = 0.0;
        wind = Between(-windLimit, windLimit);
        time = 0.0;
    }

    // Moves forward by TimeStep. side: from -4 to 4 m/s2. lift: from 0 to 20 m/s2.
    void Advance(double side, double lift)
    {
        vx += (side + wind - 0.3 * vx) * TimeStep;
        vz += (lift - 9.81 - 0.3 * vz) * TimeStep;
        x += vx * TimeStep;
        z += vz * TimeStep;
        time += TimeStep;
    }

    bool Crashed() const { return z < 0.0 || z > 10.0 || std::abs(x) > 5.0; }

    // Distance to the target, in the middle of the room.
    double Distance() const { return std::hypot(x, z - 5.0); }

    double windLimit = 1.5;    // the strongest wind of a flight, in m/s2

    double x = 0.0, z = 0.0;   // position, in metres
    double vx = 0.0, vz = 0.0; // speed, in metres per second
    double wind = 0.0;         // the drone does not know it
    double time = 0.0;         // seconds since the start

private:
    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    std::mt19937 random_;
};
```

Ce fichier ne contient rien qui vienne de PPOStudio, et vous ne le modifierez pas. Votre simulation doit seulement savoir faire trois choses :

| Il faut pouvoir | Ici |
|---|---|
| recommencer du début, sans relancer le programme | `Restart()` |
| avancer d'un pas quand on le lui demande, sans attendre l'horloge ni l'écran | `Advance(side, lift)` |
| lire son état | `x`, `z`, `vx`, `vz`, `Crashed()` |

L'entraînement fait des centaines de milliers de pas. Si votre simulation attend 50 ms entre deux images, retirez cette attente pour l'entraînement.

Votre programme doit garder sa propre boucle et ne peut pas être appelé de cette manière ? Utilisez plutôt la [classe Agent](../../api.html#agent).

## 3. Répondre à quatre questions

Répondez-y sur papier avant de coder. Tout le reste en découle.

| Question | Pour le drone | Le conseil |
|---|---|---|
| Que **voit** l'IA ? | sa position et sa vitesse : `x`, `z`, `vx`, `vz` | Donnez ce qu'il vous faudrait pour piloter vous-même. Avec la position sans la vitesse, vous ne sauriez pas quand freiner. |
| Que **fait** l'IA ? | deux forces : `side` et `lift` | Donnez-lui les commandes que votre programme reçoit déjà. |
| Que **gagne** l'IA ? | des points sur la cible, un peu quand elle s'en approche, une perte si elle s'écrase | Récompensez le but, puis un progrès mesurable à chaque pas. |
| Quand le vol **s'arrête**-t-il ? | quand le drone s'écrase, ou après 10 secondes | Prévoyez toujours une durée maximale. |

Le vent n'est pas dans la liste de ce que l'IA voit : le vrai drone ne le mesurerait pas non plus. Ne donnez que des informations que votre programme final aura.

## 4. Écrire task.json

`task.json` donne un nom à chacun de ces nombres. **L'ordre des noms est l'ordre des cases dans les tableaux C++.**

```json
{
  "schema": "ppokit.task/1",
  "name": "drone",
  "namespace": "drone",
  "observation": {
    "drone": { "fields": ["x", "z", "vx", "vz"] }
  },
  "actions": {
    "motors": { "head": "gaussian", "names": ["side", "lift"], "bounds": [-1, 1], "map": "clip" }
  },
  "rewards": {
    "OnTarget": { "label": "On the target", "weight": 1.0 },
    "Closer": { "label": "Closer to the target", "weight": 1.0 },
    "Crash": { "label": "Crash", "weight": 1.0 }
  },
  "metrics": {
    "held": { "kind": "flag", "label": "On the target at the end" },
    "distance": { "kind": "number", "label": "Distance at the end", "unit": "m" }
  },
  "world": {
    "drone": { "fields": ["x", "z", "side", "lift", "wind"] }
  },
  "scenario": {
    "wind": { "type": "float", "range": [0, 4], "default": 1.5 }
  }
}
```

| Dans ce fichier | Ce que cela signifie |
|---|---|
| `"fields": ["x", "z", "vx", "vz"]` | l'IA reçoit 4 nombres, de `observation[0]` à `observation[3]` |
| `"head": "gaussian"` | l'IA donne des valeurs continues. Pour un choix dans une liste, c'est `categorical` ; pour un bouton, `bernoulli` |
| `"names": ["side", "lift"]` | il y a deux valeurs, `action[0]` et `action[1]` |
| `"bounds": [-1, 1]` | elles vont de -1 à 1 ; votre code les convertit dans vos unités |
| `rewards` | trois récompenses, de `rewards[0]` à `rewards[2]`, avec un poids réglable |
| `metrics` | deux mesures qui jugent un vol terminé. Elles n'influencent pas l'apprentissage |
| `world` | cinq nombres pour dessiner le drone à l'[étape 9](#9-voir-le-drone-voler). L'IA ne les reçoit jamais |
| `scenario` | un réglage que les niveaux de l'[étape 10](#10-monter-la-difficulté-par-niveaux) peuvent changer : la force du vent |

Les deux derniers blocs sont facultatifs. Sans `world`, l'IA apprend de la même façon, mais vous ne la voyez pas voler.

## 5. Écrire environment.cpp

Ce fichier fait le lien : il reçoit l'action de l'IA, appelle votre simulation, puis renvoie le résultat. Le voici en entier ; chaque partie est expliquée ensuite.

```cpp
// Connects drone.hpp to PPOStudio.
#include "drone.hpp"
#include "drone_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <nlohmann/json.hpp>

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <filesystem>
#include <stdexcept>
#include <string>

using Layout = drone::TaskLayout;
using ppokit::runtime::StepEnd;

static_assert(Layout::Observation::Size == 4 && Layout::Action::Size == 2 && Layout::Reward::Count == 3);

constexpr std::size_t WorldSize = 5; // the values of "world" in task.json, for the picture

class DroneEnvironment final
{
public:
    static constexpr std::size_t MetricCount = 2;
    static constexpr bool ParallelInstances = true;

    DroneEnvironment(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : drone_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }

    void Reset(float* observation, float* world)
    {
        drone_.Restart();
        near_ = 0;
        Observe(observation);
        Show(world, 0.0, 0.0);
    }

    StepEnd Step(float const* action, float* observation, float* world, double* rewards)
    {
        // The AI answers between -1 and 1: convert to the units of the simulation.
        double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
        double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);

        double const before = drone_.Distance();
        drone_.Advance(side, lift);
        double const after = drone_.Distance();
        bool const crashed = drone_.Crashed();
        near_ = after < 0.5 ? near_ + 1 : 0;

        rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
        rewards[1] = weights_[1] * 0.2 * (before - after);
        rewards[2] = weights_[2] * (crashed ? -1.0 : 0.0);

        Observe(observation);
        Show(world, side, lift);
        if (crashed) return StepEnd::Terminated;
        return drone_.time >= 10.0 ? StepEnd::Truncated : StepEnd::Running;
    }

    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = near_ >= 40 ? 1.0 : 0.0; // on the target for the last 2 seconds
        metrics[1] = drone_.Distance();
    }

    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }

    // A level of curriculum.json: its "payload" says how hard the wind may blow from the next flight on.
    void ApplyCurriculumStage(std::string const& name, std::string const& payload)
    {
        double const wind = nlohmann::json::parse(payload).value("wind", 1.5);
        if (wind < 0.0 || wind > 4.0) throw std::invalid_argument("stage " + name + ": wind must be between 0 and 4");
        drone_.windLimit = wind;
    }

    // A simple rule, to check that the task can be done.
    void Teacher(float* action)
    {
        action[0] = static_cast<float>(std::clamp((-6.0 * drone_.x - 5.0 * drone_.vx) / 4.0, -1.0, 1.0));
        action[1] = static_cast<float>(std::clamp((6.0 * (5.0 - drone_.z) - 5.0 * drone_.vz) / 10.0, -1.0, 1.0));
    }

private:
    void Observe(float* observation) const
    {
        observation[0] = static_cast<float>(drone_.x / 5.0);
        observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
        observation[2] = static_cast<float>(drone_.vx / 5.0);
        observation[3] = static_cast<float>(drone_.vz / 5.0);
    }

    // What the picture needs. The AI never receives it: the wind is here, not in the observation.
    void Show(float* world, double side, double lift) const
    {
        if (world == nullptr) return; // nobody is watching
        world[0] = static_cast<float>(drone_.x);
        world[1] = static_cast<float>(drone_.z);
        world[2] = static_cast<float>(side);
        world[3] = static_cast<float>(lift);
        world[4] = static_cast<float>(drone_.wind);
    }

    Drone drone_;
    std::array<double, Layout::Reward::Count> weights_;
    int near_ = 0; // steps in a row on the target
};

PPOKIT_ENVIRONMENT(DroneEnvironment, "drone", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, WorldSize)
```

### Lire l'action

```cpp
double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
```

L'IA répond entre -1 et 1. Le moteur du drone attend une poussée entre 0 et 20, donc -1 devient 0 et 1 devient 20. Gardez `std::clamp` : une valeur continue peut dépasser légèrement ses limites.

### Calculer les récompenses

```cpp
rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
rewards[1] = weights_[1] * 0.2 * (before - after);
rewards[2] = weights_[2] * (crashed ? -1.0 : 0.0);
```

| Récompense | Ce qu'elle apporte à l'IA |
|---|---|
| `OnTarget` | 0,05 point par pas passé sur la cible. C'est le but. |
| `Closer` | un gain quand la distance diminue, une perte quand elle augmente. L'IA sait dès le premier pas si elle va dans le bon sens. |
| `Crash` | un point perdu si le drone sort de la pièce |

Chaque valeur est multipliée par son poids, ce qui permet de le régler ensuite dans Studio sans recompiler.

### Écrire ce que l'IA voit

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(drone_.x / 5.0);
    observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
    observation[2] = static_cast<float>(drone_.vx / 5.0);
    observation[3] = static_cast<float>(drone_.vz / 5.0);
}
```

Les distances et les vitesses sont divisées par 5 pour rester à peu près entre -1 et 1. **C'est l'oubli qui coûte le plus cher.** Nous avons refait le même entraînement avec les mêmes nombres laissés en centimètres : après 100 mises à jour, le drone tenait sur la cible dans 5 % des vols au mieux, au lieu de 100 %.

### Dire si le vol est fini

```cpp
if (crashed) return StepEnd::Terminated;
return drone_.time >= 10.0 ? StepEnd::Truncated : StepEnd::Running;
```

Un accident est une vraie fin : `Terminated`. La durée maximale coupe un vol qui aurait pu continuer : `Truncated`. Si vous confondez les deux, l'IA apprend que voler longtemps est une erreur.

### Donner de quoi dessiner

```cpp
void Show(float* world, double side, double lift) const
{
    if (world == nullptr) return; // nobody is watching
    world[0] = static_cast<float>(drone_.x);
    world[1] = static_cast<float>(drone_.z);
    world[2] = static_cast<float>(side);
    world[3] = static_cast<float>(lift);
    world[4] = static_cast<float>(drone_.wind);
}
```

`world` reçoit les cinq nombres déclarés dans le bloc `world` de `task.json`, dans le même ordre. On y met ce qui aide à comprendre l'image, même ce que l'IA ne voit pas, comme le vent. Pendant l'entraînement, personne ne regarde et `world` est nul : gardez le test de la première ligne.

### Exporter la classe

La dernière ligne, `PPOKIT_ENVIRONMENT(...)`, rend votre classe visible pour PPOStudio. Elle donne le nom du projet, puis quatre tailles : observations, actions, récompenses et `world`. Les trois premières viennent de `task.json` par `Layout`. Si vous n'affichez rien, la dernière vaut 0.

Toutes les autres fonctions possibles sont décrites dans [Ce que votre DLL doit fournir](../reference/your-library.md).

## 6. Ajouter les autres fichiers

Copiez-les depuis `drone`. Vous n'avez presque rien à y changer.

| Fichier | Son rôle | À changer pour votre projet |
|---|---|---|
| `CMakeLists.txt` | compile les bibliothèques et les place à côté de `project.json` | le nom `drone`, et vos propres fichiers sources ou bibliothèques |
| `network.json` | décrit le réseau de neurones | le nom du groupe d'observations, et le bloc de sortie si vos actions changent |
| `project.json` | dit à PPOStudio comment lancer le projet | le nom `drone` |
| `training.json` | règle l'entraînement | rien pour commencer |
| `eval/validation.json` | évalue l'IA pendant l'entraînement | la mesure et le seuil de réussite |
| `eval/confirmation.json` | évalue l'IA finale sur d'autres vols | la mesure et le seuil de réussite |
| `visualiser.cpp` | dessine le drone ([étape 9](#9-voir-le-drone-voler)) | le dessin. Ce fichier est facultatif |
| `curriculum.json` | décrit les niveaux de difficulté ([étape 10](#10-monter-la-difficulté-par-niveaux)) | les niveaux. Ce fichier est facultatif |

Voici le réseau. `observation.drone` est le groupe déclaré dans `task.json`, et le bloc `motors` porte le nom de l'action :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "drone":  { "type": "input", "from": "observation.drone" },
      "trunk":  { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "motors": { "type": "gaussian_head" }
    },
    "edges": [ ["drone", "trunk"], ["trunk", "motors"] ]
  },
  "critic": {
    "nodes": {
      "drone": { "type": "input", "from": "observation.drone" },
      "trunk": { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "value": { "type": "value" }
    },
    "edges": [ ["drone", "trunk"], ["trunk", "value"] ]
  },
  "components": ["drone_visualiser"],
  "observers": {
    "nodes": {
      "drone": { "type": "input", "from": "world.drone" },
      "watch": { "type": "component:drone_watch@1", "config": { "port": 47000, "rate": 30 } }
    },
    "edges": [ ["drone", "watch.drone"] ]
  }
}
```

`actor` est la partie qui pilote. `critic` aide seulement l'entraînement et n'est pas exportée. `components` et `observers` servent à l'affichage : ils envoient le groupe `world.drone` à la bibliothèque `drone_visualiser`. Si vous n'affichez rien, retirez ces deux blocs.

Voici l'évaluation faite pendant l'entraînement :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "drone_validation",
  "seeds": { "first": 2001, "count": 32 },
  "episodes": 2,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "held.rate": ">= 0.95" },
  "best": [
    { "metric": "held.rate", "prefer": "higher" },
    { "metric": "distance.mean", "prefer": "lower" }
  ]
}
```

Toutes les 10 mises à jour, l'IA fait 64 vols (32 graines, 2 épisodes chacune). L'évaluation est réussie si `held` vaut 1 dans au moins 95 % des vols. Parmi les versions qui réussissent, PPOStudio garde la meilleure, appelée BEST.

## 7. Vérifier avant d'entraîner

Un entraînement ne vous dira pas ce qui est mal relié : il échouera sans explication. Faites donc trois vérifications avant de le lancer, une pour les actions, une pour les récompenses et une pour les observations.

### Les actions

Faites voler le drone par un pilote que vous comprenez. La fonction `Teacher` contient ici une règle simple, qui pousse le drone vers la cible et freine quand il va trop vite :

```cpp
void Teacher(float* action)
{
    action[0] = static_cast<float>(std::clamp((-6.0 * drone_.x - 5.0 * drone_.vx) / 4.0, -1.0, 1.0));
    action[1] = static_cast<float>(std::clamp((6.0 * (5.0 - drone_.z) - 5.0 * drone_.vz) / 10.0, -1.0, 1.0));
}
```

Compilez, puis faites jouer cette règle à la place de l'IA :

```sh
cmake --build build --config Release
ppokit-run eval --teacher --project . --suite drone_confirmation
```

```text
evaluation 'drone_confirmation': 128 episodes, passed  [held.rate 1 ok]
```

Si une règle évidente réussit, les actions, la fin du vol et la mesure `held` sont bien reliées. Si elle échoue, corrigez votre code avant d'entraîner. Dans ce petit exemple, la règle suffit à piloter le drone. Dans un vrai projet, elle peut être mauvaise : il suffit qu'elle fasse mieux que le hasard.

Cette fonction est facultative. Sans elle, passez directement à la vérification des observations, avec la commande `train` à la place de `play --teacher`.

### Les récompenses

**Le test précédent ne vérifie pas les récompenses.** Il regarde seulement `held`, qui vient de `EpisodeMetrics` : il réussirait même si `Step` donnait toujours 0. Affichez donc le total des récompenses de quelques vols de la règle :

```sh
ppokit-run play --teacher --project . --episodes 3
```

```text
episode 1: return 9.09327, 200 steps, truncated
episode 2: return 8.65061, 200 steps, truncated
episode 3: return 8.40465, 200 steps, truncated
mean return over 3 episodes: 8.71618
```

`return` est ce total. Un vol réussi rapporte ici environ 8 à 10 points, car chaque pas passé sur la cible en rapporte 0,05 et un vol compte 200 pas. Si vous lisez 0, les récompenses ne sont pas reliées. Si un vol réussi donne un nombre négatif, le signe de l'une d'elles est sans doute inversé.

Après un entraînement, même court, la commande suivante montre chaque récompense séparément :

```sh
ppokit-run rewards --project .
```

```text
  channel                 weight   step mean      |step|   share    active     episode  discounted     corr
  OnTarget                     1     0.03694     0.03694     85%       74%       6.195       2.335    0.680
  Closer                       1    0.001836    0.005302     12%      100%      0.3076      0.2965    0.067
  Crash                        1   -0.001335    0.001335    3.1%      0.1%     -0.2243     -0.1349    0.083
```

La colonne `active` indique à quelle fréquence chaque récompense a été donnée. Une récompense suivie de `never active` n'a jamais compté : sa condition n'est jamais remplie, ou son poids vaut 0.

### Les observations

La règle lit directement la simulation, et non le tableau `observation`. Elle ne peut donc pas voir que deux cases sont inversées. Pour le vérifier, ajoutez `#include <cstdio>` en haut de `environment.cpp`, puis cette ligne à la fin de `Observe` :

```cpp
std::printf("x %5.2f  z %5.2f  vx %5.2f  vz %5.2f\n", observation[0], observation[1], observation[2], observation[3]);
```

```sh
cmake --build build --config Release
ppokit-run play --teacher --project . --episodes 1
```

```text
x -0.08  z  0.61  vx  0.00  vz  0.00
x -0.08  z  0.61  vx  0.03  vz -0.10
x -0.08  z  0.60  vx  0.06  vz -0.19
...
x  0.02  z  0.01  vx  0.00  vz -0.00
```

Vérifiez que ces nombres racontent bien le vol. Ici, le drone part au-dessus de la cible (`z` vaut 0,61), il descend (`vz` est négatif), puis tout revient près de 0 quand il l'atteint. Retirez cette ligne avant d'entraîner : elle écrit une ligne à chaque pas de la simulation.

## 8. Entraîner et évaluer

### En ligne de commande

À l'étape 1, vous avez lancé cette commande :

```sh
ppokit-run train --project . --updates 100
```

Voici ce qu'elle affiche, en abrégé :

```text
update 1/100  episodes 110  mean return -1.47159  explained variance -0.701357
...
evaluation 'drone_validation' at update 10: 64 episodes, not passed  [held.rate 0.125 not met]
...
evaluation 'drone_validation' at update 20: 64 episodes, passed, new BEST  [held.rate 1 ok]
...
update 100/100  episodes 21  mean return 9.58919  explained variance 0.930372
```

| Dans ces lignes | Ce que cela signifie |
|---|---|
| `update` | une mise à jour, c'est-à-dire une correction du réseau après 4 096 pas |
| `mean return` | les points gagnés pendant un vol, en moyenne. Ils doivent monter |
| `held.rate` | la part des vols réussis pendant l'évaluation |
| `new BEST` | cette version est la meilleure jusqu'ici, elle est enregistrée |

Vos nombres peuvent être un peu différents. L'important est que `mean return` monte et que l'évaluation finisse par afficher `passed`.

Relancée telle quelle, cette commande continue l'entraînement pendant 100 mises à jour de plus. Pour repartir de zéro, ajoutez `--fresh` : l'entraînement précédent est gardé dans `checkpoints/archive`.

Pour voir toutes les courbes, créez le rapport puis ouvrez `checkpoints/report.html` dans votre navigateur :

```sh
ppokit-run report --project .
```

### Dans Studio

Studio fait la même chose avec des boutons. Ouvrez le projet depuis le dossier `drone` :

```sh
ppokit-studio .
```

Cliquez sur **Train**. L'entraînement reprend là où il s'était arrêté, et le drone vole à côté de la courbe : c'est la même image qu'à l'[étape 9](#9-voir-le-drone-voler). La capture ci-dessous montre un entraînement parti de zéro.

![Studio pendant l'entraînement : à gauche la courbe des points par vol et les trois récompenses, à droite le drone qui vole vers la cible](../images/connect/studio-train.png)

| Dans Studio | Ce que vous y faites |
|---|---|
| **Train**, **Evaluate**, **Play** | entraîner, évaluer sur les suites de `eval`, regarder l'IA voler |
| **Training → Progress** | suivre la courbe et la part de chaque récompense, et changer un poids pendant l'entraînement |
| **Environment** | lire ce que l'IA voit, fait et gagne, changer le poids d'une récompense sans recompiler, et [ajouter un élément à la souris](edit-the-task.md) |
| **Network** | voir et modifier le réseau à la souris |
| **Evaluation** | lire les résultats et régler les seuils |

![L'onglet Rewards de la page Environment : les trois récompenses du drone avec leur poids](../images/connect/studio-task.png)

### Vous avez changé quelque chose

| Vous changez | Vous devez |
|---|---|
| le poids d'une récompense dans Studio, ou `training.json` | rien de plus, relancez l'entraînement |
| du code dans `environment.cpp` | recompiler |
| une observation ou une action | recompiler, puis repartir de zéro avec `ppokit-run train --fresh --project .` |
| `curriculum.json`, après un entraînement avec niveaux | ajouter `--restart-curriculum` à la commande `train` |

La [liste complète](../reference/your-library.md#ce-qui-demande-de-recompiler) dit aussi ce qui change pour chaque champ de `task.json`.

## 9. Voir le drone voler

Des nombres ne suffisent pas pour juger un pilote. Rejouez les vols de l'évaluation, puis ouvrez-les dans le Viewer :

```sh
ppokit-run eval --replay --xray --project . --suite drone_validation
ppokit-viewer --view drone_visualiser --replay checkpoints/evaluation_drone_validation.ppkr
```

![Le Viewer rejoue un vol : la pièce, la cible ronde au milieu, le drone avec la flamme de sa poussée, le vent et la distance en haut](../images/connect/viewer.png)

La touche Espace met en pause, les flèches avancent et reculent, et Origine revient au début.

Pour regarder l'IA voler en direct, ouvrez le Viewer dans un premier terminal :

```sh
ppokit-viewer --view drone_visualiser
```

Puis lancez l'IA dans un second terminal, depuis le dossier `drone` :

```sh
ppokit-run play --project . --realtime
```

Dans Studio, le bouton **Play** fait les deux à la fois.

### D'où vient l'image

Quatre endroits du projet la fabriquent. Vous les avez déjà vus, sauf le troisième.

| Où | Ce qui s'y trouve |
|---|---|
| `task.json` | le bloc `world`, qui nomme les cinq nombres à dessiner |
| `environment.cpp` | la fonction `Show`, qui les remplit à chaque pas |
| `visualiser.cpp` | une classe qui envoie ces nombres et une classe qui dessine |
| `network.json` | les blocs `components` et `observers`, qui relient les deux |

Voici `visualiser.cpp` :

```cpp
// The picture of the drone: one class sends the "world" of task.json, the other draws it.
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>

namespace {

using ppokit::view::Canvas;
using ppokit::view::Frame;

constexpr PpokitColor Sky = 0x14171CFFU;
constexpr PpokitColor Wall = 0x8A93A3FFU;
constexpr PpokitColor Target = 0x6BCB77FFU;
constexpr PpokitColor Body = 0x4EA1F2FFU;
constexpr PpokitColor Thrust = 0xF2C14EFFU;
constexpr PpokitColor Text = 0xE6E9EFFFU;

// Sends the five values of "drone" to the viewer. It is the block "watch" of network.json.
class DroneWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("drone_watch", 1);
        manifest.Input("drone", {5});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 30.0, 1.0, 240.0);
        return manifest;
    }

    DroneWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"drone", 5}})
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};

// Draws the last frame received.
class DroneView final
{
public:
    static char const* Name() { return "drone"; }

    explicit DroneView(std::string const& /*config*/) {}

    void Receive(Frame const& frame) { frame_ = frame; }
    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(Sky);
        Frame::Port const* const drone = frame_.Find("drone");
        if (drone == nullptr || drone->values.size() < 5)
        {
            canvas.Text("drone: waiting for a frame", 24.F, 24.F, 22.F, Text);
            return;
        }
        float const x = drone->values[0], z = drone->values[1], side = drone->values[2], lift = drone->values[3];
        float const wind = drone->values[4];

        // The room, 10 metres by 10, and the target in its middle.
        float const room = std::min(canvas.Width(), canvas.Height()) - 110.F;
        float const left = (canvas.Width() - room) / 2.F, top = 70.F, metre = room / 10.F;
        canvas.Rectangle(left, top, room, room, false, Wall);
        canvas.Circle(left + 5.F * metre, top + 5.F * metre, 0.5F * metre, false, Target);

        // The drone, with a flame for each force that the AI asks for.
        float const px = left + (x + 5.F) * metre, py = top + (10.F - z) * metre;
        canvas.Triangle(px - 7.F, py + 6.F, px, py + 6.F + 2.2F * lift, px + 7.F, py + 6.F, Thrust);
        float const edge = side > 0.F ? px - 20.F : px + 20.F;
        canvas.Line(edge, py, edge - 5.F * side, py, 5.F, Thrust);
        canvas.Rectangle(px - 20.F, py - 6.F, 40.F, 12.F, true, Body);
        canvas.Line(px - 30.F, py - 9.F, px - 10.F, py - 9.F, 3.F, Text);
        canvas.Line(px + 10.F, py - 9.F, px + 30.F, py - 9.F, 3.F, Text);

        char text[96];
        std::snprintf(text, sizeof(text), "wind %+.1f m/s2      distance %.2f m", wind, std::hypot(x, z - 5.F));
        canvas.Text(text, left, 24.F, 22.F, Text);
    }

private:
    Frame frame_;
};

} // namespace

PPOKIT_COMPONENTS(DroneWatch)
PPOKIT_VIEWS(DroneView)
```

`DroneWatch` envoie les cinq nombres au Viewer. Vous n'y changez que le nom `drone` et le nombre 5. `DroneView::Render` dessine la dernière image reçue avec des fonctions simples : `Rectangle`, `Circle`, `Line`, `Triangle` et `Text`. C'est la seule fonction à réécrire pour votre simulation. La liste complète des fonctions de dessin est dans [Afficher la simulation](../../api.html#view).

## 10. Monter la difficulté par niveaux

Quand une tâche est trop difficile, l'IA ne rencontre jamais la réussite et n'apprend rien. La solution est de commencer par une version facile, puis de durcir. PPOStudio appelle cela un curriculum : une liste de niveaux, et pour chacun la règle qui fait passer au suivant.

Pour le drone, la difficulté est le vent. Voici `curriculum.json` :

```json
{
  "schema": "ppokit.curriculum/1",
  "id": "drone-wind",
  "stages": [
    {
      "name": "calm",
      "payload": { "wind": 0.0 },
      "promotion": { "source": "episode", "metric": "held", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "breeze",
      "payload": { "wind": 1.5 },
      "promotion": { "source": "episode", "metric": "held", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "storm",
      "payload": { "wind": 3.5 },
      "promotion": { "source": "evaluation", "suite": "drone_validation", "metric": "held.rate", "threshold": 0.95 }
    }
  ]
}
```

| Dans ce fichier | Ce que cela signifie |
|---|---|
| `name` | le nom du niveau, affiché pendant l'entraînement |
| `payload` | ce que le niveau règle. PPOStudio ne lit pas ce bloc : il le donne à votre code |
| `"source": "episode"` | le niveau est passé quand 80 % des 100 derniers vols réussissent. Un vol est réussi quand la mesure `held` vaut 1 |
| `"source": "evaluation"` | le niveau est passé quand l'évaluation `drone_validation` atteint `held.rate` 0,95. C'est la règle la plus sûre pour le dernier niveau |

Votre code reçoit le `payload` dans `ApplyCurriculumStage` et l'applique au vol suivant :

```cpp
void ApplyCurriculumStage(std::string const& name, std::string const& payload)
{
    double const wind = nlohmann::json::parse(payload).value("wind", 1.5);
    if (wind < 0.0 || wind > 4.0) throw std::invalid_argument("stage " + name + ": wind must be between 0 and 4");
    drone_.windLimit = wind;
}
```

Dans `task.json`, le bloc `scenario` déclare ce réglage avec ses limites. Studio peut ainsi l'afficher et refuser une valeur impossible.

### Activer les niveaux

Dans le projet livré, les niveaux sont éteints pour que l'étape 1 reste simple. Les trois lignes suivantes de `project.json` les déclarent :

```json
"externalCurriculum": "curriculum.json",
"externalCurriculumProgress": "checkpoints/curriculum-status.json",
"curriculumEnabled": false
```

Remplacez `false` par `true`, puis entraînez depuis zéro jusqu'au dernier niveau :

```sh
ppokit-run train --project . --fresh --until-curriculum
```

```text
Curriculum stage 1/3 'calm'.
Training 'drone' until the curriculum completes.
...
evaluation 'drone_validation' at update 20: 64 episodes, passed, new BEST  [held.rate 1 ok]
curriculum: Maintained: 53/56 successes; validation requires 80% over 100 episodes.
...
curriculum: Promoted after 100 eligible episodes at or above 80% success.
...
curriculum: Promoted after 100 eligible episodes at or above 80% success.
...
evaluation 'drone_validation' at update 30: 64 episodes, not passed  [held.rate 0.8125 not met]
curriculum: Maintained after independent evaluation: drone_validation: held.rate=0.8125, required=0.95.
...
evaluation 'drone_validation' at update 40: 64 episodes, passed, new BEST  [held.rate 0.984375 ok]
curriculum: Promoted by independent evaluation: drone_validation: held.rate=0.984375, required=0.95.
The curriculum ended the training at update 40, checkpoint saved.
```

Le drone passe `calm`, puis `breeze`, puis tient dans `storm` à la mise à jour 40. Pendant l'entraînement, l'évaluation se joue dans le niveau en cours. Après l'entraînement, une évaluation ne choisit aucun niveau toute seule : nommez celui que vous voulez.

```sh
ppokit-run eval --project . --suite drone_confirmation --curriculum-stage storm
```

```text
evaluation 'drone_confirmation' at update 40: 128 episodes, passed  [held.rate 0.992188 ok]
```

Dans Studio, tout cela se fait dans **Environment → Curriculum**. La case **Use a curriculum** allume les niveaux, chaque niveau montre sa règle de passage et la valeur du vent, et **Train** s'arrête quand le dernier niveau est passé.

![La page Curriculum de Studio : la case Use a curriculum, les trois niveaux calm, breeze et storm, et le réglage du premier](../images/connect/studio-curriculum.png)

![Studio à la fin : Curriculum completed, les trois niveaux sont passés à la mise à jour 40](../images/connect/studio-levels.png)

### Les options utiles

| Option de `ppokit-run train` | Ce qu'elle fait |
|---|---|
| `--until-curriculum` | entraîne jusqu'à la réussite du dernier niveau |
| `--curriculum-stage NAME` | commence à ce niveau. Avec `eval` et `play`, joue ce niveau |
| `--no-curriculum` | entraîne cette fois sans les niveaux |
| `--restart-curriculum` | reprend après une modification de `curriculum.json`, en gardant l'IA déjà entraînée |

Sans `--restart-curriculum`, une reprise après modification s'arrête avec ce message :

```text
ppokit-run: PPOKit curriculum: saved state belongs to another curriculum plan. Run again with --restart-curriculum to keep the trained agent.
```

### Faut-il des niveaux ?

Pas toujours, et ce drone le montre. Entraîné directement dans le vent fort, sans `calm` ni `breeze`, il réussit aussi : à la mise à jour 50 au lieu de 40. Les niveaux deviennent nécessaires quand la tâche finale ne donne presque jamais de récompense au début, par exemple une porte étroite à franchir. Commencez sans, et ajoutez-les si l'IA n'apprend pas.

Tous les champs de `curriculum.json` sont décrits dans [Les fichiers d'un projet](../reference/project-files.md#curriculumjson).

Pour la suite du tutoriel, remettez `false` dans `project.json`, ou décochez **Use a curriculum** dans Studio, et refaites l'entraînement de l'étape 1 :

```sh
ppokit-run train --project . --fresh --updates 100
```

## 11. Mettre l'IA dans votre programme

Une fois entraînée, l'IA devient un simple fichier C. Votre programme n'a plus besoin de PPOStudio, ni d'aucune bibliothèque :

```sh
ppokit-run export --project . --output agent.h
```

`agent.h` contient le réseau et ses calculs. Voici `fly.cpp`, un programme ordinaire qui utilise la simulation de départ :

```cpp
// Your own program: the drone flown by the trained AI. PPOStudio is no longer needed.
#include "drone.hpp"

#define POLICY_IMPLEMENTATION
#include "agent.h"

#include <algorithm>
#include <cstdio>

int main()
{
    Drone drone(12345);
    int held = 0;
    for (int flight = 0; flight < 1000; ++flight)
    {
        drone.Restart();
        policy_state memory;
        policy_reset(&memory); // at the start of each flight
        while (!drone.Crashed() && drone.time < 10.0)
        {
            // The same observation and the same conversion as in environment.cpp.
            float const observation[POLICY_OBSERVATION_SIZE] = {
                static_cast<float>(drone.x / 5.0), static_cast<float>((drone.z - 5.0) / 5.0),
                static_cast<float>(drone.vx / 5.0), static_cast<float>(drone.vz / 5.0)};
            float action[POLICY_ACTION_SIZE];
            if (policy_act(&memory, observation, action) != POLICY_OK) return 1;
            double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
            double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
            drone.Advance(side, lift);
        }
        if (!drone.Crashed() && drone.Distance() < 0.5) ++held;
    }
    std::printf("On the target at the end: %d flights out of 1000\n", held);
}
```

Trois points sont à respecter :

- `#define POLICY_IMPLEMENTATION` doit être écrit dans **un seul** fichier source ;
- l'observation doit être calculée **exactement** comme dans `environment.cpp`, avec les mêmes divisions ;
- l'action doit être convertie de la même façon, au même rythme de simulation.

`CMakeLists.txt` compile ce programme dès que `agent.h` existe. Relancez donc les deux commandes CMake, puis le programme :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
./fly
```

Sous Windows, tapez `.\fly.exe` à la dernière ligne. Le programme affiche :

```text
On the target at the end: 1000 flights out of 1000
```

Le drone rejoint la cible dans les 1 000 vols, sans PPOStudio. Pour un microcontrôleur ou un programme en C, lisez [Exporter et distribuer votre agent](../guides/ship-your-agent.md).

## 12. Passer à votre simulation

Le plus court : laissez Studio écrire les fichiers avec vos noms. [Partez d'un projet vide](empty-project.md), puis reliez votre simulation dans son `environment.cpp`, comme à l'[étape 5](#5-écrire-environmentcpp).

Pour garder l'affichage et les niveaux du drone, partez plutôt de son dossier. Copiez le dossier `drone` et supprimez-y `build`, `checkpoints` et `agent.h`. Avancez ensuite dans cet ordre, en vérifiant chaque étape avant de passer à la suivante :

1. Remplacez `drone` par le nom de votre projet dans tous les fichiers. Utilisez des minuscules, des chiffres et `_`.
2. Remplacez `drone.hpp` par votre simulation et ajoutez vos fichiers dans `CMakeLists.txt`.
3. Écrivez vos observations, actions, récompenses et mesures dans `task.json`.
4. Adaptez `Reset`, `Step`, `Observe` et `EpisodeMetrics`. Mettez à jour les nombres de la ligne `static_assert` : la compilation s'arrête si une taille ne correspond pas à `task.json`.
5. Mettez le nom de votre groupe d'observations dans `network.json` et votre mesure dans les deux fichiers de `eval`.
6. Compilez, puis refaites les trois vérifications de l'[étape 7](#7-vérifier-avant-dentraîner) : `ppokit-run eval --teacher --project .` pour les actions, `ppokit-run play --teacher --project . --episodes 3` pour les récompenses et quelques pas affichés pour les observations.
7. Entraînez 20 mises à jour. Si `mean return` monte, continuez.
8. Adaptez ensuite `world`, `Show` et `Render` pour voir votre simulation.

Pour aller plus vite au début, retirez l'affichage et les niveaux : supprimez `visualiser.cpp`, `curriculum.json`, les blocs `world` et `scenario` de `task.json`, les blocs `components` et `observers` de `network.json`, les trois lignes du curriculum dans `project.json` et la bibliothèque `drone_visualiser` dans `CMakeLists.txt`. Mettez alors 0 comme dernière taille de `PPOKIT_ENVIRONMENT`.

Commencez par une version facile de votre problème : un départ proche du but, pas d'obstacle, une seule récompense de progrès. Ajoutez la difficulté quand l'IA réussit.

### Si l'IA n'apprend pas

| Ce que vous voyez | Ce qu'il faut vérifier |
|---|---|
| `mean return` ne bouge pas | L'IA rencontre-t-elle parfois une récompense ? Ajoutez une récompense de progrès, comme `Closer`. |
| `mean return` monte, mais l'évaluation échoue | L'IA gagne des points sans atteindre le but. Comparez vos récompenses et votre mesure. |
| L'IA réussit au début, puis le score chute | Lisez [Stabiliser l'entraînement](../guides/training-stability.md). |
| `non-finite observation` | Une observation est infinie ou invalide, souvent à cause d'une division par zéro. |
| `compiled task contract differs from task.json` | `task.json` a changé depuis la compilation : recompilez. |
| `the task has no categorical action` | Le bloc de sortie de `network.json` ne correspond pas au type d'action de `task.json`. |

Les autres causes sont dans [Mon agent n'apprend pas](../guides/why-not-learning.md).

## Les outils que vous venez d'utiliser

| Outil | Ce qu'il fait | Dans ce tutoriel |
|---|---|---|
| `ppokit-run train` | entraîne l'IA | étapes 1, 8 et 10 |
| `ppokit-run eval` | évalue l'IA, ou votre règle avec `--teacher` | étapes 1, 7, 9 et 10 |
| `ppokit-run play` | fait jouer l'IA, en direct avec `--realtime` | étape 9 |
| `ppokit-run report` | écrit le rapport `checkpoints/report.html` | étape 8 |
| `ppokit-run export` | écrit l'IA dans un fichier C | étape 11 |
| `ppokit-studio` | fait tout cela avec des boutons, et montre le réseau | étapes 8 et 10 |
| `ppokit-viewer` | affiche la simulation, en direct ou en replay | étape 9 |

Toutes les commandes et leurs options sont dans [Les commandes](../reference/cli.md).

## Et ensuite ?

| Vous voulez | Lisez |
|---|---|
| déclarer un choix, un bouton ou une liste d'objets | [Ce que votre DLL doit fournir](../reference/your-library.md) |
| entraîner plusieurs agents ensemble | [Entraîner une équipe](../../api.html#team) |
| choisir entre PPO, DQN et SAC | [Quel algorithme choisir ?](../guides/algorithms.md) |
| faire imiter votre règle par l'IA avant de l'entraîner | [Copier un régulateur](copy-a-controller.md) |

Toutes les commandes de cette page ont été exécutées avec le SDK 2.5.2 sous Linux, et les captures viennent de Studio 2.11.1. Rien n'a été essayé sous Windows.

---

[Toute la documentation](../README.md)

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
