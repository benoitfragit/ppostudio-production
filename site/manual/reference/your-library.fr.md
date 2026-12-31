# Ce que votre DLL doit fournir

[Documentation](../README.md) › Reference

Votre simulation est une bibliothèque C++ : un fichier `.dll` sous Windows, `.so` sous Linux. PPOStudio la charge, la fait jouer des milliers de fois et entraîne l'IA. Cette page dit tout ce que la bibliothèque doit contenir, et comment déclarer les observations, les actions et les récompenses. Elle correspond à la version 2.5.2.

Vous écrivez deux fichiers :

| Fichier | Son rôle |
|---|---|
| `task.json` | Il donne un **nom** et un **ordre** à chaque nombre échangé avec l'IA. |
| `environment.cpp` | Il **calcule** ces nombres, dans le même ordre. |

Votre classe C++ doit avoir cinq fonctions, et une dernière ligne l'exporte :

| À fournir | Quand PPOStudio l'appelle | Ce que vous y écrivez |
|---|---|---|
| le constructeur `(project, seed)` | une fois par simulation | Gardez la graine aléatoire `seed`. |
| `Reset` | au début de chaque épisode | Placez tout au départ, puis écrivez la première observation. |
| `Step` | à chaque pas | Lisez l'action, avancez d'un pas, écrivez les récompenses et l'observation, puis dites si l'épisode est fini. |
| `SetWeights` et `Weights` | au démarrage, et quand vous changez un poids dans Studio | Recevez et rendez les poids des récompenses. Ces deux lignes se copient telles quelles. |
| `PPOKIT_ENVIRONMENT(...)` | au chargement de la bibliothèque | Donnez le nom de la classe et les tailles. |

Tout le reste est [facultatif](#les-fonctions-facultatives). Vous n'écrivez ni l'entraînement, ni le réseau de neurones, ni la boucle qui appelle `Step`.

Un **épisode** est une partie complète, du départ à la fin. Un **pas** est un instant de cette partie : l'IA agit une fois.

## L'exemple de cette page

Un petit rover se déplace dans un carré et doit ramasser trois cristaux. Il lui faut la perceuse pour un cristal rouge et l'aimant pour un cristal bleu. Cet exemple utilise les trois types d'action.

[Téléchargez le projet complet (rover.zip)](../../api/rover.zip), décompressez-le et ouvrez un terminal dans le dossier `rover`. Le SDK doit être [installé](../../api.html#install) dans le dossier `ppostudio` de votre dossier personnel. Les commandes sont les mêmes sous Linux et sous Windows :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-run train --project . --updates 40
ppokit-run eval --project . --suite rover_confirmation
```

La dernière commande fait jouer l'IA sur 256 parties qu'elle n'a jamais vues :

```text
evaluation 'rover_confirmation' at update 40: 256 episodes, passed  [all_collected.rate 1 ok]
```

`all_collected.rate 1` signifie que le rover a ramassé les trois cristaux dans toutes les parties. Nous avons obtenu ce résultat avec le SDK 2.5.2 sous Linux, après 12 secondes d'entraînement.

## Déclarer les observations

Les observations sont les nombres que l'IA reçoit à chaque pas. Dans `task.json`, vous les rangez par groupes :

```json
"observation": {
  "rover": { "fields": ["x", "y", "battery"] },
  "nearest": { "fields": ["nearest_dx", "nearest_dy", "nearest_blue"] },
  "crystals": {
    "set": { "capacity": 3, "fields": ["dx", "dy", "blue", "present"], "mask": "present" }
  }
}
```

En C++, les groupes se suivent dans **un seul tableau**, dans l'ordre du fichier :

| Case du tableau | Contenu |
|---|---|
| `observation[0]` à `[2]` | groupe `rover` : `x`, `y`, `battery` |
| `observation[3]` à `[5]` | groupe `nearest` : le cristal le plus proche |
| `observation[6]` à `[17]` | groupe `crystals` : 3 lignes de 4 nombres |

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(x_);
    observation[1] = static_cast<float>(y_);
    observation[2] = static_cast<float>(battery_);
    Crystal const* const nearest = Nearest();
    observation[3] = nearest != nullptr ? static_cast<float>(nearest->x - x_) : 0.0F;
    observation[4] = nearest != nullptr ? static_cast<float>(nearest->y - y_) : 0.0F;
    observation[5] = nearest != nullptr && nearest->blue ? 1.0F : 0.0F;
    for (std::size_t i = 0; i < crystals_.size(); ++i)
    {
        Crystal const& crystal = crystals_[i];
        float* const line = observation + 6 + 4 * i;
        line[0] = crystal.present ? static_cast<float>(crystal.x - x_) : 0.0F;
        line[1] = crystal.present ? static_cast<float>(crystal.y - y_) : 0.0F;
        line[2] = crystal.present && crystal.blue ? 1.0F : 0.0F;
        line[3] = crystal.present ? 1.0F : 0.0F; // 0: this line is empty, the network ignores it
    }
}
```

`Observe` est une fonction à vous : `Reset` et `Step` l'appellent toutes les deux.

### Les trois façons d'écrire un groupe

| Vous avez | Vous écrivez | Nombres à remplir |
|---|---|---|
| quelques valeurs qui ont chacune un nom | `{ "fields": ["x", "y"] }` | un par nom |
| beaucoup de valeurs semblables, comme un lidar ou une image | `{ "size": 64 }` | 64 |
| des objets dont le nombre change, comme des ennemis | `{ "set": { "capacity": 3, "fields": [...], "mask": "present" } }` | `capacity` × le nombre de champs |

Dans un `set`, il y a toujours `capacity` lignes. Quand un objet manque, mettez sa ligne à 0, y compris le champ indiqué par `mask` : le réseau ignore alors cette ligne.

### Mettre les nombres à la bonne échelle

L'IA apprend mal si une valeur vaut 0,01 et une autre 5 000. Ramenez chaque nombre à peu près entre -1 et 1, dans votre code :

| Valeur | Ce que vous écrivez |
|---|---|
| une position entre 0 et 800 pixels | `x / 400 - 1` |
| une vitesse qui dépasse rarement 30 m/s | `speed / 30` |
| un angle en radians | deux nombres : `sin(angle)` et `cos(angle)`, car un angle saute de π à -π |
| oui ou non | `1` ou `0` |
| la position d'un objet | la différence avec la vôtre : `objet - moi` |

Vous pouvez aussi laisser PPOStudio s'en charger avec [`"normalize"`](../guides/training-stability.md#normalisation-des-observations), sans recompiler.

**L'IA ne connaît que ces nombres.** Si vous ne pouvez pas gagner en les lisant, elle ne le peut pas non plus.

### Écrire par nom plutôt que par numéro

La compilation crée un fichier `rover_layout.hpp` à partir de `task.json`. Il contient toutes les tailles et tous les noms. Vous pouvez donc remplacer un numéro par un nom, et une faute de frappe arrête la compilation :

```cpp
using Seen = Layout::Observation::Rover;
observation[Seen::Offset + static_cast<std::size_t>(Seen::Feature::Battery)] = static_cast<float>(battery_);
```

Si vous gardez les numéros, ajoutez cette ligne en haut du fichier. Elle arrête la compilation quand `task.json` change et que votre code ne suit pas :

```cpp
static_assert(Layout::Observation::Size == 18 && Layout::Action::Size == 4 && Layout::Reward::Count == 4);
```

## Déclarer les actions

Les actions sont les nombres que l'IA vous donne à chaque pas. Il en existe trois types :

| L'IA doit | `"head"` | Ce que vous recevez |
|---|---|---|
| régler une quantité : un volant, une poussée | `gaussian` | un nombre à virgule |
| appuyer ou non sur un bouton | `bernoulli` | 0 ou 1 |
| choisir une possibilité dans une liste | `categorical` | le numéro du choix, à partir de 0 |

Le rover utilise les trois :

```json
"actions": {
  "drive": { "head": "gaussian", "names": ["right", "up"], "bounds": [-1, 1], "map": "clip" },
  "turbo": { "head": "bernoulli", "names": ["turbo"] },
  "tool": { "head": "categorical", "names": ["tool"], "categories": 3 }
}
```

Dans `Step`, les actions arrivent dans un seul tableau, dans le même ordre. Un choix dans une liste occupe **une seule case**, quel que soit le nombre de possibilités :

```cpp
double const right = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
double const up = std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
bool const turbo = action[2] > 0.5F && battery_ > 0.0;
int const tool = static_cast<int>(action[3]); // 0: none, 1: drill, 2: magnet
```

**Limitez toujours une action `gaussian` vous-même**, avec `std::clamp`. Avec `"map": "clip"` ou `"none"`, la valeur reçue peut dépasser `bounds`, parce que l'IA essaie des valeurs autour de son choix. Avec `"map": "tanh"`, la valeur reçue est déjà entre les limites.

Pour une vraie unité, écrivez-la dans `bounds`, par exemple `"bounds": [0, 12]` pour une tension, ou gardez `[-1, 1]` et convertissez dans votre code : `6 + 6 * push`. Avec PPO, préférez la seconde solution. Au début, l'IA essaie des valeurs proches de 0 : avec `[0, 12]`, elle n'explorerait que le bas de la plage.

### Le réseau doit avoir la même sortie

Dans `network.json`, chaque groupe d'actions a un bloc de sortie **du même nom**, relié à la fin de l'acteur. Vous pouvez aussi le dessiner dans la page **Network** de Studio.

| `"head"` dans `task.json` | Bloc dans `network.json` |
|---|---|
| `gaussian` | `"drive": { "type": "gaussian_head" }` |
| `bernoulli` | `"turbo": { "type": "bernoulli_head" }` |
| `categorical` | `"tool": { "type": "categorical_head" }` |

### Interdire une action par moments

- **Un choix de la liste est impossible maintenant.** Ajoutez un groupe d'observation avec un nombre par choix, 1 s'il est permis et 0 sinon, puis nommez ce groupe dans l'action : `"categories": 3, "mask": "allowed"`. L'IA ne prend jamais un choix interdit. Laissez toujours au moins un choix permis.
- **Une commande ne sert à rien maintenant.** Ajoutez `"active": { "turbo": { "when": "battery", "above": 0 } }`. Quand la batterie est vide, vous recevez 0 et l'IA n'apprend rien de cette commande.

## Déclarer les récompenses

Une récompense dit à l'IA si ce qu'elle vient de faire était bien. Dans `task.json`, vous lui donnez un nom et un poids :

```json
"rewards": {
  "Collected": { "label": "Crystal collected", "weight": 1.0 },
  "Mistake": { "label": "Wrong tool on a crystal", "weight": 1.0 },
  "Closer": { "label": "Closer to the nearest crystal", "weight": 1.0 },
  "Time": { "label": "Time passing", "weight": 1.0 }
}
```

La formule est dans `Step`. Écrivez **toutes** les récompenses à **chaque** pas, même quand elles valent 0, et multipliez chacune par son poids :

```cpp
rewards[0] = weights_[0] * (collected ? 1.0 : 0.0);
rewards[1] = weights_[1] * (mistake ? -0.2 : 0.0);
rewards[2] = weights_[2] * 0.5 * (before - after);
rewards[3] = weights_[3] * -0.01;
```

L'IA cherche à obtenir le plus grand total. PPOStudio fait la somme lui-même.

Les poids arrivent par ces deux fonctions, que vous copiez sans rien changer :

```cpp
void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }
```

### Choisir de bonnes récompenses

1. **Récompensez le but**, ici chaque cristal ramassé. C'est la plus forte.
2. **Récompensez le chemin**, ici le fait de se rapprocher. Sans elle, l'IA doit trouver un cristal par hasard avant d'apprendre quoi que ce soit. Donnez la différence entre deux pas (`avant - après`) et non la distance : reculer coûte alors autant qu'avancer rapporte, et l'IA ne gagne rien à tourner en rond.
3. **Faites payer un peu le temps**, pour qu'elle ne traîne pas.
4. **Gardez de petits nombres**, entre -1 et 1 à chaque pas.

Vérifiez à la fin de l'entraînement ce qui a vraiment compté :

```sh
ppokit-run rewards --project .
```

```text
  channel                 weight   step mean      |step|   share
  Collected                    1     0.06931     0.06931     62%
  Mistake                      1   -0.002301    0.002301    2.1%
  Closer                       1     0.02502     0.03038     27%
  Time                         1       -0.01        0.01    8.9%
```

Si une récompense secondaire prend presque toute la part (`share`), baissez son poids.

## Dire si l'épisode est fini

`Step` se termine par l'une de ces trois réponses :

| Réponse | Quand | Pour le rover |
|---|---|---|
| `StepEnd::Running` | L'épisode continue. | Il reste des cristaux. |
| `StepEnd::Terminated` | L'épisode est vraiment fini, gagné **ou** perdu. | Tous les cristaux sont ramassés. |
| `StepEnd::Truncated` | Vous arrêtez parce que le temps est écoulé. | 200 pas ont été joués. |

```cpp
if (Nearest() == nullptr) return StepEnd::Terminated;
return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
```

Ne confondez pas les deux dernières. `Terminated` dit à l'IA qu'il n'y a plus rien à gagner ensuite. Si vous l'employez pour une limite de temps, elle croit que sa position était mauvaise.

**Mettez toujours une limite de temps.** Sans elle, un épisode peut ne jamais finir.

À la fin d'un épisode, écrivez quand même la dernière observation. PPOStudio appelle ensuite `Reset` lui-même.

## Mesurer la réussite

La récompense sert à apprendre, pas à juger. Pour savoir si l'IA réussit, ajoutez des mesures. C'est facultatif, mais sans elles vous ne pouvez pas demander « 95 % de réussite ».

```json
"metrics": {
  "all_collected": { "kind": "flag", "label": "Every crystal collected" },
  "mistakes": { "kind": "number", "label": "Wrong tools used" }
}
```

```cpp
static constexpr std::size_t MetricCount = 2;     // "metrics" of task.json
```

```cpp
void EpisodeMetrics(double* metrics) const
{
    metrics[0] = Nearest() == nullptr ? 1.0 : 0.0;
    metrics[1] = static_cast<double>(mistakes_);
}
```

| Type | Valeur | Nom dans une évaluation |
|---|---|---|
| `flag` | 1 pour oui, 0 pour non | `all_collected.rate`, la part des épisodes réussis |
| `number` | un nombre | `mistakes.mean`, la moyenne |

Vous fixez ensuite la limite dans la page **Evaluation** de Studio, ou dans un fichier de `eval/` : `"gates": { "all_collected.rate": ">= 0.95" }`. Une évaluation n'est jamais du code.

## Exporter la classe

La dernière ligne du fichier, hors de la classe, crée la bibliothèque :

```cpp
PPOKIT_ENVIRONMENT(Rover, "rover", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, 0)
```

| Valeur | Sens |
|---|---|
| `Rover` | votre classe |
| `"rover"` | le `name` de `task.json`, exactement |
| `Layout::...` | les tailles, que `rover_layout.hpp` connaît déjà |
| `0` | la taille de `world`, les nombres réservés à l'affichage ; 0 si vous n'affichez rien |

## Le fichier complet

Vous pouvez partir de ce fichier et remplacer le rover par votre simulation.

**environment.cpp**

```cpp
// The rover: it drives on a square, and collects each crystal with the right tool.
#include "rover_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <filesystem>
#include <random>

using Layout = rover::TaskLayout;
using ppokit::runtime::StepEnd;

// The sizes of the arrays filled below. If task.json changes and this file does not, the build stops here.
static_assert(Layout::Observation::Size == 18 && Layout::Action::Size == 4 && Layout::Reward::Count == 4);

class Rover final
{
public:
    static constexpr std::size_t MetricCount = 2;     // "metrics" of task.json
    static constexpr bool ParallelInstances = true;   // no global variable: several rovers may run at once

    Rover(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : random_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }

    // Starts an episode and writes the first observation.
    void Reset(float* observation, float* /*world*/)
    {
        x_ = Between(-1.0, 1.0);
        y_ = Between(-1.0, 1.0);
        battery_ = 1.0;
        steps_ = 0;
        for (Crystal& crystal : crystals_)
        {
            crystal.x = Between(-1.0, 1.0);
            crystal.y = Between(-1.0, 1.0);
            crystal.blue = Between(0.0, 1.0) < 0.5;
            crystal.present = true;
        }
        mistakes_ = 0;
        Observe(observation);
    }

    // Plays one step.
    StepEnd Step(float const* action, float* observation, float* /*world*/, double* rewards)
    {
        // 1. Read the action, in the order of "actions": drive (2 values), turbo, tool.
        double const right = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
        double const up = std::clamp(static_cast<double>(action[1]), -1.0, 1.0);
        bool const turbo = action[2] > 0.5F && battery_ > 0.0;
        int const tool = static_cast<int>(action[3]); // 0: none, 1: drill, 2: magnet

        // 2. Move the world: the tool first, on the nearest crystal, then the wheels.
        bool collected = false;
        bool mistake = false;
        Crystal* const crystal = Nearest();
        if (crystal != nullptr && tool != 0 && Distance(*crystal) < Reach)
        {
            collected = tool == (crystal->blue ? 2 : 1); // the magnet for a blue one, the drill for a red one
            mistake = !collected;
            crystal->present = !collected;
        }
        double const before = NearestDistance();
        double const speed = turbo ? 0.12 : 0.06;
        x_ = std::clamp(x_ + speed * right, -1.0, 1.0);
        y_ = std::clamp(y_ + speed * up, -1.0, 1.0);
        if (turbo) battery_ = std::max(0.0, battery_ - 0.05);
        double const after = NearestDistance();
        ++steps_;
        mistakes_ += mistake ? 1 : 0;

        // 3. Give the rewards, in the order of "rewards", each one times its weight.
        rewards[0] = weights_[0] * (collected ? 1.0 : 0.0);
        rewards[1] = weights_[1] * (mistake ? -0.2 : 0.0);
        rewards[2] = weights_[2] * 0.5 * (before - after);
        rewards[3] = weights_[3] * -0.01;

        // 4. Write what the agent sees now.
        Observe(observation);

        // 5. Say whether the episode is over.
        if (Nearest() == nullptr) return StepEnd::Terminated;
        return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
    }

    // The measures of the episode that just ended, in the order of "metrics".
    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = Nearest() == nullptr ? 1.0 : 0.0;
        metrics[1] = static_cast<double>(mistakes_);
    }

    // The weights of the rewards: PPOStudio reads and changes them.
    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }

private:
    struct Crystal
    {
        double x = 0.0;
        double y = 0.0;
        bool blue = false;
        bool present = false;
    };

    static constexpr double Reach = 0.15;
    static constexpr int StepLimit = 200;

    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    double Distance(Crystal const& crystal) const { return std::hypot(crystal.x - x_, crystal.y - y_); }

    // The nearest crystal still there, or null.
    Crystal const* Nearest() const
    {
        Crystal const* nearest = nullptr;
        for (Crystal const& crystal : crystals_)
        {
            if (crystal.present && (nearest == nullptr || Distance(crystal) < Distance(*nearest))) nearest = &crystal;
        }
        return nearest;
    }
    Crystal* Nearest() { return const_cast<Crystal*>(static_cast<Rover const&>(*this).Nearest()); }

    double NearestDistance() const { return Nearest() == nullptr ? 0.0 : Distance(*Nearest()); }

    // What the agent sees, in the order of "observation": rover (3 values), nearest (3), crystals (3 lines of 4).
    void Observe(float* observation) const
    {
        observation[0] = static_cast<float>(x_);
        observation[1] = static_cast<float>(y_);
        observation[2] = static_cast<float>(battery_);
        Crystal const* const nearest = Nearest();
        observation[3] = nearest != nullptr ? static_cast<float>(nearest->x - x_) : 0.0F;
        observation[4] = nearest != nullptr ? static_cast<float>(nearest->y - y_) : 0.0F;
        observation[5] = nearest != nullptr && nearest->blue ? 1.0F : 0.0F;
        for (std::size_t i = 0; i < crystals_.size(); ++i)
        {
            Crystal const& crystal = crystals_[i];
            float* const line = observation + 6 + 4 * i;
            line[0] = crystal.present ? static_cast<float>(crystal.x - x_) : 0.0F;
            line[1] = crystal.present ? static_cast<float>(crystal.y - y_) : 0.0F;
            line[2] = crystal.present && crystal.blue ? 1.0F : 0.0F;
            line[3] = crystal.present ? 1.0F : 0.0F; // 0: this line is empty, the network ignores it
        }
    }

    std::mt19937 random_;
    std::array<double, Layout::Reward::Count> weights_;
    std::array<Crystal, 3> crystals_;
    double x_ = 0.0;
    double y_ = 0.0;
    double battery_ = 1.0;
    int steps_ = 0;
    int mistakes_ = 0;
};

// The task has no "world" (nothing to draw), so the last size is 0.
PPOKIT_ENVIRONMENT(Rover, "rover", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, 0)
```

**task.json**

```json
{
  "schema": "ppokit.task/1",
  "name": "rover",
  "namespace": "rover",
  "observation": {
    "rover": { "fields": ["x", "y", "battery"] },
    "nearest": { "fields": ["nearest_dx", "nearest_dy", "nearest_blue"] },
    "crystals": {
      "set": { "capacity": 3, "fields": ["dx", "dy", "blue", "present"], "mask": "present" }
    }
  },
  "actions": {
    "drive": { "head": "gaussian", "names": ["right", "up"], "bounds": [-1, 1], "map": "clip" },
    "turbo": { "head": "bernoulli", "names": ["turbo"] },
    "tool": { "head": "categorical", "names": ["tool"], "categories": 3 }
  },
  "rewards": {
    "Collected": { "label": "Crystal collected", "weight": 1.0 },
    "Mistake": { "label": "Wrong tool on a crystal", "weight": 1.0 },
    "Closer": { "label": "Closer to the nearest crystal", "weight": 1.0 },
    "Time": { "label": "Time passing", "weight": 1.0 }
  },
  "metrics": {
    "all_collected": { "kind": "flag", "label": "Every crystal collected" },
    "mistakes": { "kind": "number", "label": "Wrong tools used" }
  }
}
```

**CMakeLists.txt**

```cmake
# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# The rover, built against an installed PPOStudio:
#   cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH=<where PPOStudio is installed>
#   cmake --build build --config Release
cmake_minimum_required(VERSION 3.21)
project(Rover LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game: a library that ppokit-run loads. It knows nothing about PPO.
add_library(rover_environment SHARED environment.cpp)
target_link_libraries(rover_environment PRIVATE PPOKit::Core)
set_target_properties(rover_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
# Writes rover_layout.hpp from task.json, again whenever task.json changes.
ppokit_bind_task_contract(TARGET rover_environment TASK task.json HEADER rover_layout.hpp)

# ppokit-run and Studio look for the libraries beside project.json.
add_custom_target(rover_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different "$<TARGET_FILE:rover_environment>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS rover_environment
    COMMENT "Copying the libraries beside project.json"
    VERBATIM)
```

Les autres fichiers du projet (`project.json`, `network.json`, `training.json` et `eval/`) sont dans [rover.zip](../../api/rover.zip). [Fichiers du projet](project-files.md) décrit chacun de leurs réglages.

## Ce qui demande de recompiler

| Vous changez | Où | Recompiler ? | Recommencer l'entraînement ? |
|---|---|---|---|
| le **poids** d'une récompense | Studio, **Environment → Rewards**, ou **Progress** pendant l'entraînement | non | non |
| le réseau | Studio, **Network** | non | oui |
| les réglages de l'entraînement | Studio, **Training → Settings** | non | non, sauf pour changer d'algorithme |
| les conditions d'une évaluation | Studio, **Evaluation** | non | non |
| les niveaux de difficulté | Studio, **Environment → Curriculum** | non | non : Studio reprend au niveau atteint ; en ligne de commande, ajoutez `--restart-curriculum` |
| `normalize` d'un groupe d'observations | `task.json` | non | oui |
| un `label` ou un `unit` | `task.json` | non | non |
| la **formule** d'une observation ou d'une récompense, les règles | `environment.cpp` | **oui** | conseillé : l'IA a appris les anciennes règles |
| ajouter, retirer, renommer ou déplacer une observation, une action ou une récompense | `task.json` **et** `environment.cpp` | **oui** | oui |
| les limites, le type ou le `mask` d'une action | `task.json`, et `environment.cpp` si besoin | **oui** | oui |
| ajouter ou retirer une mesure | `task.json` **et** `environment.cpp` | **oui** | non |

- **Recompiler** : `cmake --build build --config Release`. Fermez d'abord l'entraînement et la fenêtre du jeu, car Windows refuse de remplacer une bibliothèque en cours d'utilisation.
- **Recommencer l'entraînement** : dans Studio, **Launch settings**, puis **Start** sur **Start from scratch**. En ligne de commande : `ppokit-run train --fresh --project .`. L'ancien entraînement est gardé dans `checkpoints/archive/`.

**Les poids en ligne de commande.** Studio prend les poids de `task.json`. `ppokit-run train`, lui, prend ceux qui ont été compilés dans la bibliothèque. Après avoir changé `task.json` à la main, recompilez et recommencez, ou donnez les poids dans un fichier, par exemple `{"Closer": 2.0}`, avec `--reward-weights poids.json`.

## Les fonctions facultatives

PPOStudio détecte lui-même les fonctions que votre classe possède. Copiez la déclaration exactement : avec une autre signature, la fonction est ignorée sans message.

| Vous voulez | Ajoutez à la classe |
|---|---|
| des mesures pour les évaluations | `static constexpr std::size_t MetricCount = 2;` et `void EpisodeMetrics(double* metrics) const` |
| plusieurs simulations en parallèle | `static constexpr bool ParallelInstances = true;` |
| des niveaux de difficulté | `void ApplyCurriculumStage(std::string const& name, std::string const& payload)` |
| choisir le départ de chaque épisode d'évaluation | `void ResetEvaluation(std::uint32_t seed, std::uint32_t episode, std::uint32_t episodes, float* observation, float* world)` |
| une règle ou un régulateur que l'IA peut [imiter](../tutorials/copy-a-controller.md) | `void Teacher(float* action)` |
| savoir si l'IA apprend ou joue seulement | `void SetLearning(bool learning)` |
| retrouver vos propres compteurs quand un entraînement reprend | `std::string TrainingState() const` et `void RestoreTrainingState(std::string const& state)` |

**`ParallelInstances`** : n'écrivez cette ligne que si vos objets ne partagent rien, ni variable globale ni moteur commun. Sans elle, les simulations avancent l'une après l'autre. Leur nombre est `environments` dans `training.json`.

**`ApplyCurriculumStage`** reçoit le texte `payload` du niveau, écrit dans `curriculum.json`. PPOStudio ne lit pas ce texte : c'est à vous de l'appliquer au prochain `Reset`. Pour choisir le nombre de cristaux avec `{ "crystals": 1 }` :

```cpp
void ApplyCurriculumStage(std::string const& name, std::string const& payload)
{
    int const count = nlohmann::json::parse(payload).value("crystals", 3);
    if (count < 1 || count > 3) throw std::invalid_argument("stage " + name + ": crystals must be 1, 2 or 3");
    crystalCount_ = count;
}
```

Ajoutez `#include <nlohmann/json.hpp>`, qui est fourni avec le SDK. N'ajoutez des niveaux que si l'IA échoue sans eux : le rover, par exemple, apprend plus vite sans.

Les niveaux eux-mêmes s'écrivent dans `curriculum.json`, ou dans Studio à la page **Environment → Curriculum**. Chaque niveau donne son `payload` et la règle qui fait passer au suivant :

| Règle (`source`) | Le niveau est passé quand | Champs |
|---|---|---|
| `episode` | une part des derniers épisodes réussit | `metric` (une mesure oui ou non de `task.json`), `window` (nombre d'épisodes), `threshold` (entre 0 et 1) |
| `evaluation` | une évaluation atteint un score | `suite`, `metric` (par exemple `held.rate`), `threshold` |
| `updates` | un nombre de mises à jour est écoulé | `updates` |

Un changement de niveau attend la fin de l'épisode en cours. Le tutoriel [Brancher votre simulation](../tutorials/connect-your-simulation.md#10-monter-la-difficulté-par-niveaux) déroule un exemple complet avec trois niveaux de vent, les commandes et leurs résultats. Tous les champs sont décrits dans [Les fichiers d'un projet](project-files.md#curriculumjson).

**`Teacher`** écrit l'action que votre règle choisirait. `ppokit-run eval --project . --teacher` la note comme une IA, ce qui permet aussi de vérifier que le jeu peut être gagné :

```cpp
void Teacher(float* action)
{
    Crystal const* const target = Nearest();
    if (target == nullptr) return;
    action[0] = static_cast<float>(std::clamp((target->x - x_) / 0.06, -1.0, 1.0));
    action[1] = static_cast<float>(std::clamp((target->y - y_) / 0.06, -1.0, 1.0));
    action[2] = 0.0F;
    action[3] = Distance(*target) < Reach ? (target->blue ? 2.0F : 1.0F) : 0.0F;
}
```

## Afficher la simulation

L'entraînement n'affiche rien, ce qui le rend rapide. Pour regarder l'IA, déclarez dans `task.json` un groupe `world` avec les nombres à dessiner, remplissez le tableau `world` dans `Reset` et `Step`, et écrivez une seconde petite bibliothèque qui dessine. L'IA ne voit jamais `world`. Le tableau peut être nul : testez `world != nullptr` avant d'y écrire. Le tutoriel [Brancher votre simulation](../tutorials/connect-your-simulation.md#9-voir-le-drone-voler) montre les quatre endroits à écrire, avec un fichier `visualiser.cpp` complet et les commandes du Viewer. [Écrire votre projet](../tutorials/write-your-own-game.md) part d'un autre exemple qui affiche une image.

## Plusieurs agents

Pour une équipe, ajoutez `"agents": { "min": 2, "max": 2 }` à `task.json` et `static constexpr std::size_t Agents = 2;` à la classe. Trois choses changent :

- **Les tableaux contiennent une ligne par agent.** L'observation de l'agent `i` commence à `observations + i * Layout::Observation::Size`. C'est pareil pour les actions, les récompenses et `world`.
- **Vous dites qui est présent**, avec `available[i] = 1`, ou 0 pour un agent absent.
- **Vous faites la somme des récompenses** de chaque agent, dans `rewards[i]`.

```cpp
void Reset(float* observations, std::uint8_t* available, float* world);
StepEnd Step(float const* actions, float* observations, std::uint8_t* available, float* world,
    double* rewards, double* rewardChannels);
```

`ResetEvaluation` reçoit lui aussi `std::uint8_t* available`, juste avant `world`. Le tutoriel [Créer un jeu en équipe](../tutorials/from-scratch-team.md) construit un projet complet (en anglais).

## Dans quel ordre tout est appelé

```text
constructeur(project, seed)
SetLearning, ApplyCurriculumStage                           si votre classe les a
Weights, puis SetWeights si les poids ont changé
Reset                                                       première observation
    Step, Step, Step...                                     jusqu'à Terminated ou Truncated
EpisodeMetrics                                              si vous avez des mesures
Reset                                                       épisode suivant
```

- Une évaluation crée une nouvelle simulation pour chaque graine, puis appelle `ResetEvaluation` si la classe l'a, sinon `Reset`.
- Un même objet n'est jamais utilisé par deux threads à la fois.
- Les tableaux appartiennent à PPOStudio. Écrivez dedans pendant l'appel et ne gardez pas leur adresse.
- La même graine doit toujours donner les mêmes épisodes. N'utilisez donc ni `rand()`, ni l'heure.

## Vos questions

**J'ai déjà une simulation. Dois-je la réécrire ?** Non. La classe appelle votre code : `Reset` le remet au départ, `Step` lui donne l'action, le fait avancer, puis lit son état. Liez votre bibliothèque avec `target_link_libraries` dans `CMakeLists.txt`.

**Mon programme doit garder sa propre boucle.** Utilisez alors la classe `Agent`, décrite dans [Utiliser votre propre boucle](../tutorials/your-own-loop.md). Vous n'avez pas de DLL à écrire.

**Je préfère Python.** C'est possible, sans rien compiler : voir [Flappy Bird en Python](../tutorials/python-games.md).

**Combien de temps dure un pas ?** Vous le décidez, dans `Step`. Gardez la même durée dans le programme final. Si votre moteur avance de 100 pas par seconde et que 10 décisions suffisent, avancez de 10 pas de moteur à chaque `Step`.

**Dois-je simuler en temps réel ?** Non, surtout pas : avancez aussi vite que possible, sans `sleep`.

**Puis-je lire un fichier ?** Oui. Le constructeur reçoit le dossier du projet : `project / "map.json"`.

**Que faire en cas d'erreur ?** Levez une exception, par exemple `throw std::runtime_error("map.json is missing")`. L'entraînement s'arrête et affiche votre message.

**Où PPOStudio cherche-t-il la bibliothèque ?** À côté de `project.json`, sous le nom écrit dans `"libraries"`. Le fichier `CMakeLists.txt` de l'exemple l'y copie.

## Les messages d'erreur

| Message | Que faire |
|---|---|
| `compiled task contract differs from task.json` | `task.json` a changé : recompilez. |
| `do not have the same sizes or agents: rebuild the libraries` | Recompilez. Si le message revient, `MetricCount` ou la taille de `world` ne correspond pas à `task.json`, ou le nom donné à `PPOKIT_ENVIRONMENT` n'est pas celui du fichier. |
| `the task has no categorical action` | Le bloc de sortie de `network.json` n'a pas le type de l'action. |
| `non-finite observation` | Une observation vaut NaN ou l'infini, souvent à cause d'une division par zéro. |
| `non-finite reward, value or log-probability` | Le plus souvent, une récompense vaut NaN ou l'infini. |
| `environment step: ...` | Votre code a levé une exception ; son message suit. |
| `task.json changed its shapes or names` | L'ancienne IA ne convient plus : recommencez l'entraînement. |
| `an episode exceeded ... steps` | `Step` ne renvoie jamais `Terminated` ni `Truncated` : ajoutez une limite de temps. |
| Aucun message, mais des résultats absurdes | Vous écrivez peut-être hors d'un tableau : comptez les cases, ou ajoutez le `static_assert` ci-dessus. |

L'entraînement tourne mais l'IA ne progresse pas ? Voir [Mon agent n'apprend pas](../guides/why-not-learning.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
