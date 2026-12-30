# Partir de zéro, partie 2 : votre première équipe

[Documentation](../README.md) › Tutorials

Dans la [partie 1](from-scratch.md), un robot a appris à atteindre une étoile. Il y a maintenant **deux robots**, et la porte est verrouillée.
Un bouton l'ouvre, seulement tant que quelqu'un se tient dessus. Un robot doit tenir le bouton pour que l'autre puisse
passer. Seul, personne ne peut gagner.

![À gauche : avant l'entraînement, les deux robots errent et se cognent. À droite : après, un robot tient le bouton pendant que l'autre passe la porte et prend l'étoile](../images/from-scratch-team/team-before-after.gif)

Vous ne direz jamais qui tient le bouton. **Ils se partagent le travail tout seuls**, et vous verrez pourquoi. Cette façon
d'apprendre s'appelle *MAPPO* : PPO pour une équipe.

Comme dans la partie 1, vous partez d'un dossier vide, chaque ligne est sur cette page, et rien n'est caché. Comptez environ une heure.
Faites d'abord la partie 1 : ce qu'elle explique est seulement cité ici.

Cette page utilise deux mots courts : une **leçon** est une étape du curriculum, et un **examen** est une évaluation.

| Étape | Vous écrivez | Vous allez |
|---|---|---|
| [1](#1-lidée-ppo-pour-une-équipe) | | comprendre ce qui change avec une équipe |
| [2](#2-décrire-le-jeu-taskjson) | `task.json` | dire ce que chaque robot voit, fait et gagne |
| [3](#3-écrire-le-jeu-environmentcpp) | `environment.cpp` | écrire les règles, pour deux robots |
| [4](#4-dessiner-limage-visualisercpp) | `visualiser.cpp` | dessiner le jeu |
| [5](#5-compiler-puis-ouvrir) | `CMakeLists.txt`, `project.json` | compiler, et ouvrir Studio |
| [6](#6-construire-les-cerveaux) | `network.json` | dessiner un seul acteur pour deux robots, et un critique qui voit l'équipe |
| [7](#7-régler-lentraînement-et-les-leçons) | `training.json`, `eval/*.json`, `curriculum.json` | régler l'entraînement, l'examen et les leçons |
| [8](#8-entraîner-léquipe) | | entraîner, et regarder l'équipe se former |
| [9](#9-casser-pour-comprendre) | | retirer une idée à la fois, et voir à quoi elle servait |
| [10](#10-cest-terminé-ce-que-vous-pouvez-faire-maintenant) | | créer votre propre équipe |

Un blocage, ou une lettre fausse quelque part ? Les fichiers terminés sont dans [examples/starteam](../../examples/starteam) : comparez-les
aux vôtres. [Quelque chose ne va pas](#quelque-chose-ne-va-pas) donne la liste des messages habituels.

## 1. L'idée : PPO pour une équipe

![La pièce : deux robots et un bouton à gauche, la porte verrouillée au milieu, l'étoile à droite](../images/from-scratch-team/team-room.png)

Les règles sont celles de la partie 1, avec un bouton :

- la porte est **rouge et fermée** quand personne n'est sur le bouton, et **ouverte** tant qu'un robot se tient dessus ;
- l'équipe gagne dès que **l'un** des deux robots prend l'étoile ;
- un robot qui touche un mur, un bord ou la porte fermée met fin à la partie pour les deux.

Vous pourriez entraîner deux agents séparés, chacun avec son propre cerveau. Ici, nous faisons plus simple, avec trois idées. Les deux
premières sont MAPPO. La troisième est un choix que vous faites dans les règles du jeu :

![Un pas : chaque robot donne ce qu'il voit au même acteur, et reçoit son propre mouvement. Pendant l'entraînement seulement, le critique regarde les deux robots](../images/from-scratch-team/team-mappo.gif)

| Idée | Ici | Pourquoi |
|---|---|---|
| **Un seul acteur pour tous** | les deux robots utilisent le *même* cerveau, chacun avec ses propres yeux | ce qu'un robot apprend, l'autre le sait aussitôt |
| **Un critique qui voit l'équipe** | l'entraîneur regarde les deux robots ensemble | il devine combien de points vont arriver. « Le coéquipier est sur le bouton » est une bonne nouvelle : un entraîneur qui le sait devine mieux, et corrige mieux l'acteur |
| **Une récompense partagée** | quand l'un prend l'étoile, *les deux* gagnent +1 | le robot sur le bouton ne touche jamais l'étoile. Si seul l'autre était payé, pourquoi resterait-il là ? |

**Comment un seul cerveau peut-il jouer deux rôles ?** Un cerveau est un calcul : des nombres entrent, un mouvement sort. Les deux robots ne sont
pas au même endroit, donc des nombres différents entrent, et des mouvements différents peuvent sortir. « Le bouton est près de moi, mon coéquipier est à
la porte » : il apprend à rester. « La porte est près de moi, mon coéquipier est sur le bouton » : il apprend à passer. C'est le même cerveau, utilisé
deux fois à chaque pas.

Le critique n'est qu'un entraîneur : quand la partie se joue, il n'est plus là. Chaque robot décide seul, à partir de ce qu'il voit. Cela
s'appelle *centralized training, decentralized execution* : entraînement centralisé, exécution décentralisée.

## 2. Décrire le jeu : task.json

Ouvrez un terminal. S'il est nouveau, tapez la ligne de l'[étape 0 de la partie 1](from-scratch.md#0-installer-ppostudio) qui règle
`PATH`. Créez ensuite un nouveau dossier vide, à côté de `starbot` :

```sh
cd "$HOME"
mkdir starteam
cd starteam
mkdir eval
```

**Tous les fichiers de cette page vont dans `starteam`.** Créez `task.json` :

```json
{
  "schema": "ppokit.task/1",
  "name": "starteam",
  "namespace": "starteam",
  "agents": { "min": 2, "max": 2 },
  "observation": {
    "me": { "fields": ["my_x", "my_y"] },
    "mate": { "fields": ["mate_dx", "mate_dy"] },
    "room": { "fields": ["star_dx", "star_dy", "door_dy", "door_open", "button_dx", "button_dy"] }
  },
  "actions": {
    "move": { "head": "categorical", "names": ["direction"], "categories": 5 }
  },
  "rewards": {
    "Star": { "label": "Star caught", "weight": 1.0 },
    "Crash": { "label": "Wall or edge touched", "weight": 1.0 },
    "Time": { "label": "Time passing", "weight": 1.0 }
  },
  "metrics": {
    "caught": { "kind": "flag", "label": "Star caught" },
    "steps": { "kind": "number", "label": "Steps played" }
  },
  "critic": {
    "own": { "size": 10 },
    "team_mean": { "size": 10 },
    "team_max": { "size": 10 },
    "living": { "size": 1 },
    "team": { "size": 1 }
  },
  "world": {
    "robot": { "fields": ["robot_x", "robot_y"] },
    "scene": {
      "fields": ["star_x", "star_y", "door_y", "door_width", "door_open", "button_x", "button_y", "button_size"]
    }
  },
  "scenario": {
    "door_width": { "type": "float", "range": [0.2, 2.0], "default": 0.4 },
    "button_size": { "type": "float", "range": [0.1, 3.0], "default": 0.15 }
  }
}
```

Ce qui est nouveau depuis la partie 1 :

| Section | Ce qu'elle dit |
|---|---|
| `agents` | la taille de l'équipe : 2 robots, toujours (`min` et `max`) |
| `observation` | ce que voit **chaque** robot, de là où il est : 10 nombres. Sa propre place (`me`), à quelle distance se trouve son coéquipier, l'autre robot (`mate`), et la pièce (`room`) : à quelle distance se trouvent l'étoile, la porte et le bouton, et si la porte est ouverte |
| `actions` | 5 choix au lieu de 4 : gauche, droite, bas, haut, et **rester**. Un robot qui tient un bouton doit pouvoir rester immobile |
| `critic` | ce que le critique voit de l'équipe. L'étape 6 la remplit ; pour l'instant, retenez que 10 est le nombre de valeurs que voit un robot |
| `world` | l'image : la place de chaque robot, puis les 8 valeurs de `scene`, les mêmes pour les deux |
| `scenario` | ce qu'une leçon peut changer : la largeur de la porte et la taille du bouton. Vous la connaissez depuis l'étape 11 de la partie 1 |

`mate_dx` et `mate_dy` sont les plus importants. Un robot qui ne voit pas son coéquipier ne peut pas partager le travail avec lui.

## 3. Écrire le jeu : environment.cpp

Encore une seule classe C++, en huit morceaux. **Chaque morceau va à la fin du fichier**, sous le précédent.

![Le fichier environment.cpp grandit morceau par morceau, et la pièce apparaît à côté](../images/from-scratch-team/team-code-environment.gif)

### Morceau 1 : les outils

Créez `environment.cpp` :

```cpp
#include "starteam_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <nlohmann/json.hpp>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <filesystem>
#include <random>
#include <stdexcept>
#include <string>

using Layout = starteam::TaskLayout;
using ppokit::runtime::StepEnd;
```

Ce sont les outils de la partie 1, curriculum compris.

### Morceau 2 : les robots, et la classe

```cpp

constexpr std::size_t WorldSize = 10;

struct Robot
{
    double x = 0.0;
    double y = 0.0;
};

class Starteam final
{
public:
    static constexpr std::size_t Agents = 2;
    static constexpr std::size_t MetricCount = 2;

    Starteam(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : random_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }
```

La partie 1 gardait `robotX_` et `robotY_`. Il y a maintenant deux robots, alors nous créons un petit type : un `Robot` contient un `x` et un
`y`.

**`Agents = 2` est la ligne qui crée une équipe.** PPOStudio la voit, et donne à vos fonctions de la place pour deux robots.
`WorldSize` est le nombre de valeurs de `world` pour un robot : 2 + 8.

### Morceau 3 : commencer une partie

```cpp

    void Reset(float* observations, std::uint8_t* available, float* world)
    {
        for (Robot& robot : robots_)
        {
            robot.x = Between(-0.9, -0.3);
            robot.y = Between(-0.9, 0.9);
        }
        starX_ = Between(0.3, 0.9);
        starY_ = Between(-0.9, 0.9);
        buttonX_ = Between(-0.8, -0.6);
        buttonY_ = Between(-0.8, 0.8);
        doorWidth_ = Between(narrowest_, widest_);
        doorY_ = Between(-1.0 + doorWidth_ / 2.0, 1.0 - doorWidth_ / 2.0);
        steps_ = 0;
        caught_ = false;
        doorOpen_ = SomeoneOnButton();
        Show(observations, available, world);
    }
```

Les deux robots partent à gauche, n'importe où. Le bouton est à gauche lui aussi, l'étoile à droite. `available` est nouveau : il
dit quels robots jouent. Vous le remplirez au morceau 7.

### Morceau 4 : jouer un pas

```cpp

    StepEnd Step(float const* actions, float* observations, std::uint8_t* available, float* world,
        double* rewards, double* channels)
    {
        bool crashed = false;
        for (std::size_t i = 0; i < Agents; ++i)
        {
            if (Move(robots_[i], static_cast<int>(actions[i]))) crashed = true;
            if (Distance(robots_[i], starX_, starY_) < CatchDistance) caught_ = true;
        }
        doorOpen_ = SomeoneOnButton();
        ++steps_;

        for (std::size_t i = 0; i < Agents; ++i)
        {
            double* const mine = channels + i * Layout::Reward::Count;
            mine[0] = weights_[0] * (caught_ ? 1.0 : 0.0);
            mine[1] = weights_[1] * (crashed ? -1.0 : 0.0);
            mine[2] = weights_[2] * -0.005;
            rewards[i] = mine[0] + mine[1] + mine[2];
        }

        Show(observations, available, world);
        if (caught_ || crashed) return StepEnd::Terminated;
        return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
    }
```

1. **Chaque robot se déplace.** `actions` contient un choix pour chaque robot. `Move` répond `true` en cas de choc ; vous l'écrirez au
   morceau 6.
2. **Ensuite, nous regardons le bouton.** Pendant ce pas, les robots se sont déplacés avec la porte telle qu'elle était avant. Maintenant, le bouton
   l'ouvre ou la ferme, pour le pas suivant. Le robot sur le bouton doit donc y rester jusqu'à ce que son coéquipier soit passé.
3. **Chaque robot reçoit ses récompenses.** `channels` est nouveau : il garde les trois récompenses séparées (étoile, choc, temps), pour que
   Studio puisse tracer une courbe pour chacune. Il contient 3 nombres pour le premier robot, puis 3 pour le second. `mine` pointe sur
   les 3 nombres du robot `i`, et `rewards[i]` est leur somme.

Regardez `mine[0]`. Cette ligne interroge `caught_` : est-ce que *quelqu'un* a pris l'étoile ? Elle ne demande pas *qui*. **C'est la récompense
partagée**, et c'est elle qui fait d'eux une équipe. À l'étape 9, vous changerez cette ligne, et vous verrez ce que l'équipe y perd.

### Morceau 5 : juger la partie, et changer de leçon

```cpp

    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = caught_ ? 1.0 : 0.0;
        metrics[1] = static_cast<double>(steps_);
    }

    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }

    void ApplyCurriculumStage(std::string const& name, std::string const& payload)
    {
        nlohmann::json const stage = nlohmann::json::parse(payload);
        nlohmann::json const width = stage.value("door_width", nlohmann::json());
        nlohmann::json const size = stage.value("button_size", nlohmann::json());
        bool const pair = width.is_array() && width.size() == 2 && width[0].is_number() && width[1].is_number();
        double const low = pair ? width[0].get<double>() : 0.0;
        double const high = pair ? width[1].get<double>() : 0.0;
        double const button = size.is_number() ? size.get<double>() : 0.0;
        if (low < 0.2 || high < low || high > 2.0 || button < 0.1 || button > 3.0)
        {
            throw std::invalid_argument("stage " + name + ": door_width must be two numbers between 0.2 and 2.0, "
                "the smaller one first, and button_size one number between 0.1 and 3.0");
        }
        narrowest_ = low;
        widest_ = high;
        buttonSize_ = button;
    }
```

Vous connaissez ces quatre fonctions depuis la partie 1. La leçon a maintenant deux réglages : les deux limites de la porte, et la taille
du bouton.

### Morceau 6 : le bouton et les mouvements

```cpp

private:
    static constexpr double Stride = 0.05;
    static constexpr double CatchDistance = 0.1;
    static constexpr int StepLimit = 100;

    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    static double Distance(Robot const& robot, double x, double y) { return std::hypot(x - robot.x, y - robot.y); }

    bool SomeoneOnButton() const
    {
        return Distance(robots_[0], buttonX_, buttonY_) < buttonSize_
            || Distance(robots_[1], buttonX_, buttonY_) < buttonSize_;
    }

    bool Move(Robot& robot, int direction) const
    {
        double const previousX = robot.x;
        if (direction == 0) robot.x -= Stride;
        if (direction == 1) robot.x += Stride;
        if (direction == 2) robot.y -= Stride;
        if (direction == 3) robot.y += Stride;
        bool const outside = std::abs(robot.x) > 1.0 || std::abs(robot.y) > 1.0;
        bool const crossed = (previousX < 0.0) != (robot.x < 0.0);
        bool const throughDoor = doorOpen_ && std::abs(robot.y - doorY_) <= doorWidth_ / 2.0;
        return outside || (crossed && !throughDoor);
    }
```

`SomeoneOnButton` ne cherche pas à savoir de quel robot il s'agit. Dans `Move`, le choix 4 ne correspond à aucune ligne, donc le robot reste où
il est. Un robot ne traverse le mur que si la porte est ouverte **et** qu'il est en face d'elle.

### Morceau 7 : ce que voit chaque robot

```cpp

    void Show(float* observations, std::uint8_t* available, float* world) const
    {
        for (std::size_t i = 0; i < Agents; ++i)
        {
            Robot const& me = robots_[i];
            Robot const& mate = robots_[1 - i];
            available[i] = 1;
            float* const seen = observations + i * Layout::Observation::Size;
            seen[0] = static_cast<float>(me.x);
            seen[1] = static_cast<float>(me.y);
            seen[2] = static_cast<float>(mate.x - me.x);
            seen[3] = static_cast<float>(mate.y - me.y);
            seen[4] = static_cast<float>(starX_ - me.x);
            seen[5] = static_cast<float>(starY_ - me.y);
            seen[6] = static_cast<float>(doorY_ - me.y);
            seen[7] = doorOpen_ ? 1.0F : 0.0F;
            seen[8] = static_cast<float>(buttonX_ - me.x);
            seen[9] = static_cast<float>(buttonY_ - me.y);
            if (world == nullptr) continue;
            float* const drawn = world + i * WorldSize;
            drawn[0] = static_cast<float>(me.x);
            drawn[1] = static_cast<float>(me.y);
            drawn[2] = static_cast<float>(starX_);
            drawn[3] = static_cast<float>(starY_);
            drawn[4] = static_cast<float>(doorY_);
            drawn[5] = static_cast<float>(doorWidth_);
            drawn[6] = doorOpen_ ? 1.0F : 0.0F;
            drawn[7] = static_cast<float>(buttonX_);
            drawn[8] = static_cast<float>(buttonY_);
            drawn[9] = static_cast<float>(buttonSize_);
        }
    }
```

C'est le cœur de l'équipe. La boucle écrit deux fois les dix mêmes choses, **chaque fois avec les yeux d'un robot** :
`me` est le robot `i`, `mate` est l'autre (`1 - i` vaut 1 pour 0, et 0 pour 1).

`available[i] = 1` signifie « ce robot joue ». Dans un jeu où un robot peut être perdu, vous écririez 0 pour lui.

### Morceau 8 : ce que le jeu garde en mémoire

```cpp

    std::mt19937 random_;
    std::array<double, Layout::Reward::Count> weights_;
    std::array<Robot, Agents> robots_;
    double narrowest_ = 0.4;
    double widest_ = 0.4;
    double buttonSize_ = 0.15;
    double starX_ = 0.0;
    double starY_ = 0.0;
    double buttonX_ = 0.0;
    double buttonY_ = 0.0;
    double doorY_ = 0.0;
    double doorWidth_ = 0.0;
    bool doorOpen_ = false;
    int steps_ = 0;
    bool caught_ = false;
};

PPOKIT_ENVIRONMENT(Starteam, "starteam", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count,
    WorldSize)
```

Sans leçon, le jeu est le vrai : une porte de 0.4, et un bouton de 0.15. Au plus près, le bouton est à 0.6 de la
porte. **Personne ne peut tenir le bouton et atteindre la porte en même temps** : ce jeu ne se gagne pas seul.

## 4. Dessiner l'image : visualiser.cpp

Cette fois, l'image vient avant l'entraînement : vous regarderez l'équipe apprendre. Créez `visualiser.cpp`. C'est
celui de la partie 1, avec un bouton et un deuxième robot :

```cpp
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <cstdint>
#include <string>

using ppokit::view::Canvas;
using ppokit::view::Frame;

constexpr std::uint32_t RobotCount = 2;

class StarteamWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("starteam_watch", 1);
        manifest.Input("robot", {2}).Input("scene", {8});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 30.0, 1.0, 240.0);
        return manifest;
    }

    StarteamWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"robot", 2}, {"scene", 8}}, RobotCount)
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};

class StarteamView final
{
public:
    static char const* Name() { return "starteam"; }

    explicit StarteamView(std::string const& /*config*/) {}

    void Receive(Frame const& frame) { frame_ = frame; }
    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(0x14171CFFU);
        Frame::Port const* const scene = frame_.Find("scene");
        Frame::Port const* const robots = frame_.Find("robot");
        if (scene == nullptr || robots == nullptr || scene->values.size() < 8 || robots->values.size() < 4) return;

        float const scale = std::min(canvas.Width(), canvas.Height()) * 0.45F;
        float const middleX = canvas.Width() / 2.0F;
        float const middleY = canvas.Height() / 2.0F;
        auto const pixelX = [&](float x) { return middleX + x * scale; };
        auto const pixelY = [&](float y) { return middleY - y * scale; };

        bool const open = scene->values[4] > 0.5F;
        PpokitColor const buttonColor = open ? 0x57C78560U : 0xE5534B60U;
        float const left = pixelX(-1.0F);
        float const top = pixelY(1.0F);
        float const side = 2.0F * scale;
        if (scene->values[7] > 1.5F) canvas.Rectangle(left, top, side, side, true, buttonColor);
        else canvas.Circle(pixelX(scene->values[5]), pixelY(scene->values[6]), scene->values[7] * scale, true, buttonColor);
        canvas.Rectangle(0.0F, 0.0F, left, canvas.Height(), true, 0x14171CFFU);
        canvas.Rectangle(0.0F, 0.0F, canvas.Width(), top, true, 0x14171CFFU);
        canvas.Rectangle(0.0F, top + side, canvas.Width(), top, true, 0x14171CFFU);

        float const doorTop = scene->values[2] + scene->values[3] / 2.0F;
        float const doorBottom = scene->values[2] - scene->values[3] / 2.0F;
        canvas.Rectangle(left, top, side, side, false, 0x8A93A3FFU);
        canvas.Line(pixelX(0.0F), top, pixelX(0.0F), pixelY(doorTop), 6.0F, 0x8A93A3FFU);
        canvas.Line(pixelX(0.0F), pixelY(doorBottom), pixelX(0.0F), top + side, 6.0F, 0x8A93A3FFU);
        if (!open) canvas.Line(pixelX(0.0F), pixelY(doorTop), pixelX(0.0F), pixelY(doorBottom), 6.0F, 0xE5534BFFU);

        float const starX = pixelX(scene->values[0]);
        float const starY = pixelY(scene->values[1]);
        float const tip = 0.08F * scale;
        canvas.Triangle(starX, starY - tip, starX - tip, starY + tip / 2.0F, starX + tip, starY + tip / 2.0F, 0xF2C14EFFU);
        canvas.Triangle(starX, starY + tip, starX - tip, starY - tip / 2.0F, starX + tip, starY - tip / 2.0F, 0xF2C14EFFU);

        canvas.Circle(pixelX(robots->values[0]), pixelY(robots->values[1]), 0.05F * scale, true, 0x4EA1F2FFU);
        canvas.Circle(pixelX(robots->values[2]), pixelY(robots->values[3]), 0.05F * scale, true, 0xC77DFFFFU);
    }

private:
    Frame frame_;
};

PPOKIT_COMPONENTS(StarteamWatch)
PPOKIT_VIEWS(StarteamView)
```

Quatre choses sont nouvelles :

- Il y a deux entrées, `robot` et `scene`, et `RobotCount` dit à l'émetteur que chaque image contient deux robots.
  Les valeurs de `robot` arrivent l'une après l'autre : x et y du robot bleu, puis x et y du violet.
- La porte est une ligne rouge tant qu'elle est fermée. Quand elle s'ouvre, la ligne n'est pas dessinée.
- L'étoile est une vraie étoile : deux triangles, un vers le haut et un vers le bas.
- Le bouton est rouge tant qu'il est libre, et vert tant qu'un robot se tient dessus. Le `60` à la fin de sa couleur le rend
  translucide. Dans les premières leçons, il est plus grand que la pièce : toute la pièce est alors peinte. Les trois rectangles
  en dessous, de la couleur du fond, cachent ce qui dépasse de la pièce.

## 5. Compiler, puis ouvrir

`CMakeLists.txt` est celui de la partie 1, avec un autre nom :

```cmake
cmake_minimum_required(VERSION 3.21)
project(Starteam LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game.
add_library(starteam_environment SHARED environment.cpp)
target_link_libraries(starteam_environment PRIVATE PPOKit::Core nlohmann_json::nlohmann_json)
set_target_properties(starteam_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
ppokit_bind_task_contract(TARGET starteam_environment TASK task.json HEADER starteam_layout.hpp)

# The picture.
add_library(starteam_visualiser MODULE visualiser.cpp)
target_link_libraries(starteam_visualiser PRIVATE PPOKit::ComponentSdk PPOKit::Live)
set_target_properties(starteam_visualiser PROPERTIES CXX_VISIBILITY_PRESET hidden VISIBILITY_INLINES_HIDDEN ON PREFIX "")

# Copy the libraries beside project.json, where PPOStudio looks for them.
add_custom_target(starteam_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different
        "$<TARGET_FILE:starteam_environment>" "$<TARGET_FILE:starteam_visualiser>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS starteam_environment starteam_visualiser
    VERBATIM)
```

`project.json` aussi :

```json
{
  "schema": "ppokit.project/1",
  "name": "starteam",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "1500", "--history-every", "10"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "starteam_environment", "network": "ppokit_graph_network" },
  "externalCurriculum": "curriculum.json",
  "externalCurriculumProgress": "checkpoints/curriculum-status.json"
}
```

Compilez :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

Votre dossier contient trois nouveaux fichiers : `starteam_environment`, `starteam_visualiser` et `ppokit_graph_network`, avec `.so`
ou `.dll` à la fin. Lancez ensuite Studio :

```sh
ppokit-studio .
```

Certaines pages ont un point orange : leurs fichiers ne sont pas encore écrits. Les points disparaissent aux étapes 6 et 7. Studio occupe ce
terminal. Pour les commandes suivantes, ouvrez-en un deuxième, tapez la ligne qui règle `PATH`, puis `cd "$HOME/starteam"`.

## 6. Construire les cerveaux

Vous dessinez **un seul** acteur, pas deux : les deux robots l'utilisent. Et le critique regarde toute l'équipe.

### Dessiner l'acteur

Dans Studio, cliquez sur **Network**. Si un geste n'est pas clair, la [partie 1](from-scratch.md#dessiner-lacteur) les détaille tous.
Comme dans la partie 1, un bloc qui n'est pas terminé affiche un message orange, qui déplace ses points : attendez que le message change
avant de viser le point suivant.

![Dans Studio, l'acteur est construit depuis une page vide : trois entrées, un concat, un MLP et une categorical head](../images/from-scratch-team/team-network-actor.gif)

1. Cliquez sur **+ Add block**. Faites glisser trois blocs **Input** : nommez-les `me`, `mate` et `room`, avec les groupes
   `observation.me`, `observation.mate` et `observation.room`.
2. Faites glisser **Concat**, nommez-le `features`. Reliez `me` à `in1`, `mate` à `in2`, `room` à `in3` : 2 + 2 + 6 = 10 nombres.
   **Gardez ce nom** : le critique utilisera ce bloc.
3. Faites glisser **MLP**, nommez-le `trunk`, mettez **Width** à 32. Reliez `features` à ce bloc.
4. Faites glisser **Categorical head**, nommez-la `move`. Reliez `trunk` à ce bloc. Il lit dans `task.json` qu'il y a 5 choix.

C'est l'acteur de la partie 1, avec d'autres entrées. Rien n'y dit « deux robots » : PPOStudio l'exécute une fois pour chacun.

### Dessiner le critique

Cliquez sur **Critic**, en haut.

![Le critique est construit de la même façon, à partir de deux entrées, puis le panneau Team critic dit ce qu'il reçoit de l'équipe](../images/from-scratch-team/team-network-critic.gif)

1. Faites glisser deux blocs **Input** : `own`, avec le groupe `critic.own`, et `mean`, avec le groupe `critic.team_mean`.
2. Faites glisser **Concat**, nommez-le `together`. Reliez `own` à `in1` et `mean` à `in2`.
3. Faites glisser **MLP**, nommez-le `trunk`, **Width** à 32. Reliez `together` à ce bloc.
4. Faites glisser **Value**, nommez-le `value`. Reliez `trunk` à ce bloc.

La ligne en bas de la fenêtre dit que `team_critic` manque. C'est normal : le critique a ses blocs, mais
rien ne dit encore ce qu'il reçoit de l'équipe. Vous le choisissez maintenant.

### Dire au critique ce qu'il doit voir de l'équipe

Toujours dans l'onglet **Critic**, cliquez sur **Team critic**, à côté de **Remove** (Studio 2.6.1 ou plus récent). Un panneau s'ouvre à droite. Choisissez, de haut en
bas :

| Dans le panneau | Choisissez | Ce que le critique reçoit |
|---|---|---|
| **Block that describes an agent** | `features` | le bloc de l'acteur qui décrit un robot : votre Concat de 10 nombres |
| **Agent** | `own` | les 10 nombres du robot jugé |
| **Mean** | `team_mean` | la moyenne de ces 10 nombres sur l'équipe |
| **Maximum** | `team_max` | le plus grand de chacun |
| **In play** | `living` | la part de l'équipe qui joue encore : 1 pour les deux robots, 0,5 pour un seul. Toujours 1 ici |
| **Team size** | `team` | la part de la plus grande équipe possible qui est dans cette partie. Toujours 1 ici : nous jouons toujours à 2 |

Laissez **Complete with zeros** vide. Ctrl+Z annule un choix, comme n'importe quel autre changement du dessin. Cliquez sur **Save** : la
ligne du bas dit maintenant **Ready to train**.

Chaque choix remplit un groupe de `critic` dans `task.json`, et les cinq doivent être présents. Nous n'avons relié que `own` et `mean` : avec
deux robots, « moi » et « la moyenne de nous deux » disent déjà tout. Les autres servent aux équipes plus grandes, ou aux équipes
qui perdent des membres.

**Pourquoi une moyenne, et pas simplement les deux listes côte à côte ?** Pour que le critique ne change pas quand l'équipe grandit.
Avec 2 robots ou 9, la moyenne fait toujours 10 nombres.

**Branchez ensuite l'image.** Ouvrez `network.json` dans votre éditeur. Le dessin y est, sous forme de texte, et il se termine par la section `team_critic` que Studio
vient d'écrire. Comme dans la partie 1, ajoutez les lignes qui branchent l'image : une virgule après le `}` qui ferme `team_critic`,
puis `components` et `observers`, avant le tout dernier `}`. La fin du fichier devient :

```json
  "team_critic": {
    "features": "features",
    "own": "critic.own",
    "mean": "critic.team_mean",
    "max": "critic.team_max",
    "living_fraction": "critic.living",
    "team_fraction": "critic.team"
  },
  "components": ["starteam_visualiser"],
  "observers": {
    "nodes": {
      "robot": { "type": "input", "from": "world.robot" },
      "scene": { "type": "input", "from": "world.scene" },
      "watch": { "type": "component:starteam_watch@1", "config": { "port": 47000, "rate": 30 } }
    },
    "edges": [ ["robot", "watch.robot"], ["scene", "watch.scene"] ]
  }
```

Enregistrez le fichier : Studio le lit une seconde plus tard, et dit **Ready to train**.

**Vous préférez taper, ou votre dessin ne fonctionne pas ?** Voici le fichier entier, avec des lignes plus courtes :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "me":       { "type": "input", "from": "observation.me" },
      "mate":     { "type": "input", "from": "observation.mate" },
      "room":     { "type": "input", "from": "observation.room" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "move":     { "type": "categorical_head" }
    },
    "edges": [
      ["me", "features.in1"], ["mate", "features.in2"], ["room", "features.in3"],
      ["features", "trunk"], ["trunk", "move"]
    ]
  },
  "critic": {
    "nodes": {
      "own":      { "type": "input", "from": "critic.own" },
      "mean":     { "type": "input", "from": "critic.team_mean" },
      "together": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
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
  },
  "components": ["starteam_visualiser"],
  "observers": {
    "nodes": {
      "robot": { "type": "input", "from": "world.robot" },
      "scene": { "type": "input", "from": "world.scene" },
      "watch": { "type": "component:starteam_watch@1", "config": { "port": 47000, "rate": 30 } }
    },
    "edges": [ ["robot", "watch.robot"], ["scene", "watch.scene"] ]
  }
}
```

## 7. Régler l'entraînement et les leçons

### training.json

```json
{
  "schema": "ppokit.train/1",
  "ppo": {
    "rollout_steps": 4096,
    "minibatch": 128,
    "epochs": 4,
    "actor_learning_rate": 0.001,
    "critic_learning_rate": 0.001,
    "gamma": 0.99,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "seed": 1
  }
}
```

Les réglages sont ceux qui ont gagné à l'étape 12 de la partie 1, avec deux changements. **Deux fois plus de pas par mise à jour**, 4096 :
deux robots apprennent en même temps, et quand l'un change sa façon de jouer, le jeu change pour l'autre. Il faut
plus de parties pour savoir si un mouvement était bon. Et **des lots deux fois plus gros**, 128, parce qu'il y a plus de données à découper.

À chaque pas, les deux robots jouent, donc l'acteur reçoit deux exemples pour apprendre. Une mise à jour compte 2 × 4096 = 8192 exemples.
En lots de 128, cela fait 64 lots, étudiés 4 fois : jusqu'à 256 petites corrections (`target_kl` peut arrêter l'acteur avant,
comme dans la partie 1).

### eval/

Les deux examens sont ceux de la partie 1. Créez `eval/starteam_validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "starteam_validation",
  "seeds": { "first": 2001, "count": 8 },
  "episodes": 8,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "caught.rate": ">= 0.95" },
  "best": [
    { "metric": "caught.rate", "prefer": "higher" },
    { "metric": "steps.mean", "prefer": "lower" }
  ]
}
```

Et `eval/starteam_confirmation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "starteam_confirmation",
  "seeds": { "first": 7001, "count": 32 },
  "episodes": 8,
  "policy": "deterministic",
  "gates": { "caught.rate": ">= 0.9" }
}
```

### curriculum.json

Vous connaissez le piège depuis la partie 1 : si le jeu est trop difficile au début, les agents apprennent à ne rien faire. Ici, c'est pire. Un
agent n'apprend que de ce qui lui arrive, et au début il se déplace au hasard. Pour gagner une fois par hasard, un robot doit rester
sur un petit bouton **pendant que** l'autre trouve la porte, puis l'étoile. Cela n'arrive presque jamais, donc les robots
n'apprennent jamais que l'étoile rapporte. Nous commençons donc avec un bouton plus grand que la pièce : la porte est toujours ouverte, et le hasard
suffit. Ensuite, nous réduisons le bouton :

![Les cinq leçons : la porte se resserre, puis le bouton rétrécit](../images/from-scratch-team/team-stages.png)

```json
{
  "schema": "ppokit.curriculum/1",
  "id": "starteam-button",
  "stages": [
    {
      "name": "open",
      "payload": { "door_width": [1.2, 2.0], "button_size": 3.0 },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "narrow",
      "payload": { "door_width": [0.4, 1.2], "button_size": 3.0 },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "large-button",
      "payload": { "door_width": [0.4, 0.8], "button_size": 0.8 },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "medium-button",
      "payload": { "door_width": [0.4, 0.4], "button_size": 0.4 },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "small-button",
      "payload": { "door_width": [0.4, 0.4], "button_size": 0.15 },
      "promotion": { "source": "evaluation", "suite": "starteam_validation", "metric": "caught.rate", "threshold": 0.95 }
    }
  ]
}
```

| Leçon | Ce qui est nouveau | Un robot peut-il gagner seul ? |
|---|---|---|
| `open` | n'importe quel robot ouvre la porte depuis n'importe où, et la porte est large | oui |
| `narrow` | viser la porte | oui |
| `large-button` | la porte se ferme quand les deux robots sont loin du bouton | parfois |
| `medium-button` | l'un doit tenir, l'autre doit passer | **non** |
| `small-button` | le vrai jeu | **non** |

**Une seule difficulté nouvelle à la fois** : d'abord viser la porte, ensuite tenir le bouton. (La porte se resserre encore un peu aux
leçons 3 et 4.) Les robots connaissent déjà le chemin de l'étoile quand ils doivent apprendre à s'entraider.

## 8. Entraîner l'équipe

Dans Studio, ouvrez **Environment → Curriculum** : vos cinq leçons y sont, et plus aucune page n'a de point orange. Cliquez sur
**Train**. Le lecteur s'ouvre à côté.

![Dans Studio, les leçons passent l'une après l'autre, et dans le lecteur les deux robots apprennent à se partager le travail](../images/from-scratch-team/team-training.gif)

La même chose dans le deuxième terminal :

```sh
ppokit-run train --project . --updates 1500 --fresh --history-every 10
ppokit-run eval --project .
```

L'entraînement s'arrête tout seul quand la dernière leçon est réussie. Le nôtre a pris environ une minute, sur 4 cœurs.

```
evaluation 'starteam_confirmation' at update 270: 256 episodes, passed  [caught.rate 0.960938 ok]
evaluation 'starteam_validation' at update 270: 64 episodes, passed  [caught.rate 0.984375 ok]
```

L'équipe prend l'étoile dans 96 % des 256 parties qu'elle n'avait jamais rencontrées. La courbe ressemble à une scie : **chaque dent est une nouvelle
leçon**. Le retour chute parce que le jeu est devenu plus difficile, puis remonte. Cet entraînement a réussi ses leçons aux mises à jour
31, 71, 91 et 121, et la dernière à la mise à jour 270.

Comme dans la partie 1, **vos nombres peuvent être différents**, même de beaucoup. Ce qui doit être pareil, c'est la fin : les cinq leçons sont réussies. Si
la confirmation est un peu sous 0.9, voyez [la fin de l'étape 11 de la partie 1](from-scratch.md#brancher-le-curriculum).

Cliquez maintenant sur **Play** :

![Le lecteur : un robot tient le bouton, l'autre passe la porte jusqu'à l'étoile, et les rôles changent d'une partie à l'autre](../images/from-scratch-team/team-play.gif)

Regardez quelques parties. **Les rôles changent d'une partie à l'autre.** Dans les 246 parties que cette équipe a gagnées, le robot bleu
a tenu le bouton 112 fois et le violet 134 fois. Il y a une règle derrière : dans 94 % de ces parties, le robot
qui part **le plus à gauche** prend le bouton, et l'autre passe. Personne n'a écrit cette règle. Un seul cerveau l'a trouvée,
parce que les deux robots regardent la même pièce depuis deux endroits. Ce n'est pas la seule bonne règle : avec une autre graine, notre équipe
ne l'a suivie que dans 73 % des parties.

## 9. Casser pour comprendre

Cela fonctionne, mais grâce à quoi ? Retirez une idée, entraînez de nouveau, et regardez. C'est ainsi que vous apprenez à quoi sert chaque
élément, dans ce jeu et dans le vôtre.

Cliquez d'abord sur **Stop** et fermez le lecteur : il continuerait à montrer la bonne équipe. Si Windows dit qu'une `.dll` est utilisée
quand vous compilez, fermez aussi Studio, et rouvrez-le après. Après chaque test, **remettez tout** comme avant.

### Chacun pour soi

Dans `environment.cpp`, au morceau 4, donnez l'étoile seulement au robot qui la prend. Remplacez la ligne `mine[0] = ...` par :

```cpp
            bool const tookIt = Distance(robots_[i], starX_, starY_) < CatchDistance;
            mine[0] = weights_[0] * (tookIt ? 1.0 : 0.0);
```

Compilez, puis entraînez depuis zéro, pendant 800 mises à jour au plus :

```sh
cmake --build build --config Release
ppokit-run train --project . --updates 800 --fresh --history-every 10
ppokit-run eval --project . --suite starteam_confirmation
```

![À gauche, l'étoile ne paie que le robot qui la prend : dans ces parties perdues, personne ne tient le bouton, ou pas assez longtemps. À droite, l'étoile paie toute l'équipe : un robot tient le bouton, et l'autre prend l'étoile](../images/from-scratch-team/team-selfish.gif)

À gauche, nous avons choisi des parties perdues, pour montrer comment l'équipe échoue.

Notre entraînement n'a pas réussi sa dernière leçon en 800 mises à jour, là où l'équipe en avait eu besoin de 270. Ces robots ont pris l'étoile dans 48 % des parties de
la confirmation, contre 96 %. Dans la moitié des parties perdues, la porte ne s'est jamais ouverte.

Ce n'est pas toujours aussi mauvais : la chance joue un plus grand rôle qu'avant. Avec trois autres graines, nous avons obtenu 98 %, 58 % et 91 %, et
un seul des quatre entraînements a réussi sa dernière leçon.

Le robot sur le bouton ne gagne jamais l'étoile. Tout ce qu'il y gagne, c'est que la partie finit plus tôt, et que `Time` cesse de lui coûter : une
raison bien faible de rester là. Certains entraînements tiennent le bouton malgré tout, la plupart non. **Ce que vous récompensez, c'est ce que vous
obtenez** : si vous voulez une équipe, récompensez l'équipe.

### Sans leçons

Remettez la ligne `mine[0]` comme elle était au morceau 4, et compilez. Entraînez ensuite directement sur le vrai jeu :

```sh
cmake --build build --config Release
ppokit-run train --project . --updates 500 --fresh --history-every 10 --no-curriculum
```

Rien : pas une étoile en 500 mises à jour. Le retour reste près de -0.5, le prix de 100 pas. C'est le piège de l'étape 7 :
sans une première étoile, rien ne permet d'apprendre.

### Un critique qui voit un seul robot

L'entraîneur ne regarde maintenant que le robot qu'il juge. Dans Studio, **Network → Critic**, cliquez sur le bloc `mean`, puis sur
**Remove**, et sur **Save**. Ensuite **Launch settings… → Start → From scratch → Done**, et **Train**.

Une surprise : ici, cela change peu. Notre entraînement a réussi sa dernière leçon à la mise à jour 370 au lieu de 270, et avec d'autres graines
les deux sont proches. La raison est au morceau 7 : chaque robot voit déjà son coéquipier, donc le critique d'un robot sait déjà
presque tout. Le critique de l'équipe compte quand **un robot ne voit pas tout ce que voient ses coéquipiers** : un coéquipier derrière un
mur, ou très loin. Il ne coûte rien quand la partie se joue, alors gardez-le.

Pour remettre le bloc, cliquez sur la flèche **Undo** et sur **Save**. Vos fichiers sont de nouveau ceux de la bonne équipe, mais l'agent
est celui du dernier test. Entraînez encore une fois **From scratch**, une minute, pour retrouver votre équipe.

### Le tableau

| 4 entraînements avec 4 graines | Dernière leçon réussie à la mise à jour | Étoiles prises dans les 256 parties de la confirmation |
|---|---|---|
| **l'équipe, comme dans ce guide** (1500 mises à jour au plus) | 270, 330, 350, 250 | 96 %, 92 %, 92 %, 93 % |
| un critique qui voit un seul robot (1500 au plus) | 370, 280, 390, 310 | 93 %, 91 %, 96 %, 91 % |
| chacun pour soi (800 au plus) | jamais, jamais, jamais, 400 | 48 %, 98 %, 58 %, 91 % |
| sans leçons (500 mises à jour) | aucune leçon à réussir | 0 %, 0 %, 0 %, 0 % |

Un entraînement n'a jamais réussi sa dernière leçon, et obtient pourtant 98 %. Ce sont deux examens : la leçon demande 95 % de 64 parties
pendant que l'équipe s'entraîne, la confirmation compte 256 autres parties à la fin.

## 10. C'est terminé : ce que vous pouvez faire maintenant

Vous avez écrit un jeu pour deux, donné un seul cerveau à deux robots, donné à ces robots un entraîneur qui voit les deux, et récompensé l'équipe. Ils
ont trouvé tout seuls qui fait quoi. Puis vous avez retiré chaque idée, et vu à quoi elle servait.

| Vous voulez | Faites ceci |
|---|---|
| **un jeu plus difficile** | réduisez le bouton, ou donnez à chaque partie deux boutons à tenir en même temps |
| **trois robots ou plus** | `Agents`, `agents` dans `task.json`, `SomeoneOnButton`, qui regarde deux robots, `RobotCount` et les cercles dans `visualiser.cpp`, et `mate` : une liste de coéquipiers est un *ensemble*. [MAPPO pas à pas](mappo-step-by-step.md) montre une équipe de 2 ou 3 avec des ensembles et de l'attention |
| voir ce que chaque robot a vu au moment de décider | la Decision X-ray, dans [MAPPO pas à pas](mappo-step-by-step.md#6-ce-quil-faut-surveiller) : la touche Tab passe d'un robot à l'autre |
| mettre l'équipe dans votre propre programme | [Exporter et distribuer votre agent](../guides/ship-your-agent.md) : chaque robot exécute le même acteur exporté |
| connaître chaque bloc, ou chaque champ de chaque fichier | [Blocs du réseau](../reference/blocks.md#le-critique-déquipe-mappo), [Fichiers du projet](../reference/project-files.md) |

## Quelque chose ne va pas

La partie 1 a [une liste plus longue](from-scratch.md#en-cas-de-problème) : installation, compilateur, Studio. Voici ce qui est propre à
l'équipe :

| Vous voyez | Faites ceci |
|---|---|
| `team_critic: missing`, ou dans un terminal `a "team_critic" section in network.json are required` | dans Studio, **Network**, **Critic**, puis **Team critic** : [étape 6](#dire-au-critique-ce-quil-doit-voir-de-léquipe) |
| `team_critic.features: 'features' must be a vector block of the actor` | le Concat de l'acteur a un autre nom : renommez-le `features` |
| `critic.own must be a vector of ... values` | il manque un bloc Input à l'acteur (`me`, `mate` ou `room`), ou les tailles de `critic` dans `task.json` ne valent pas 10 |
| `output is not used by any node`, ou `has no port 'in3'` | il manque un fil : regardez le bloc que le message nomme |
| `trained for another network` | l'agent a été entraîné avant que vous changiez le réseau : entraînez **From scratch** |
| le retour reste près de -0.5 et **Star caught** vaut 0 | l'entraînement tourne sans ses leçons : vérifiez les deux dernières lignes de `project.json`, et `curriculum.json` |
| l'entraînement s'arrête à `medium-button`, et un robot n'aide jamais | regardez `mine[0]` au morceau 4 : cette ligne doit interroger `caught_`. Regardez ensuite `mate` au morceau 7 : un robot doit voir son coéquipier |
| les deux robots vont au bouton, ou les deux à la porte | c'est normal au début d'une leçon. Si cela dure, vérifiez les signes au morceau 7 : c'est toujours *la chose* moins `me` |
| `door_width must be two numbers` | corrigez l'étape que le message nomme dans `curriculum.json` |
| **Play** ne montre rien | il manque `components` et `observers` à la fin de `network.json` |
| un autre message | [Messages d'erreur](../guides/troubleshooting.md) |

---

← [Partir de zéro](from-scratch.md) · [Toute la documentation](../README.md) · [Donner une mémoire à une IA](storm-lstm.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
