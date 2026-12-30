# Donner une mémoire à une IA : le LSTM, dans l'orage

[Documentation](../README.md) › Tutorials

Un vaisseau traverse un canyon plongé dans le noir. Un éclair montre les trois prochains passages pendant **un dixième de seconde**. Puis c'est le noir, et le vaisseau doit franchir les trois passages de mémoire. Puis vient un nouvel éclair, et ainsi de suite, sur douze murs.

![À gauche, sans LSTM : le vaisseau s'écrase dans le noir. À droite, avec un LSTM : il franchit les douze murs](../images/storm/with-without.gif)

Les deux pilotes ont reçu le même entraînement : même jeu, mêmes réglages, même nombre de mises à jour. La seule différence est un bloc de leur réseau : le pilote de droite a un **LSTM**, une mémoire. Pour vous, les murs restent légèrement visibles. Les pilotes ne les voient que pendant l'éclair.

Sur cette page, vous écrivez le jeu, vous entraînez le pilote en moins d'une minute, vous lui retirez sa mémoire, puis vous ouvrez cette mémoire : vous allez l'effacer en plein vol, la lire et la donner à un autre vaisseau. Vous partez d'un dossier vide, et toutes les lignes sont ici. Comptez une heure. Faites d'abord [Partir de zéro](from-scratch.md) : ce que ce tutoriel explique est seulement nommé ici.

| Étape | Vous écrivez | Vous allez |
|---|---|---|
| [1](#1-lidée-ce-que-change-une-mémoire) | | comprendre ce que fait un LSTM |
| [2](#2-décrire-le-jeu-taskjson) | `task.json` | dire ce que le pilote voit, fait et gagne |
| [3](#3-écrire-le-jeu-environmentcpp) | `environment.cpp` | écrire les règles |
| [4](#4-dessiner-lorage-visualisercpp) | `visualiser.cpp` | dessiner le canyon et les éclairs |
| [5](#5-compiler) | `CMakeLists.txt`, `project.json` | compiler |
| [6](#6-mettre-le-lstm-dans-le-réseau) | `network.json` | placer la mémoire là où elle est utile |
| [7](#7-régler-jusquoù-remonte-lapprentissage) | `training.json`, `eval/*.json` | régler `sequence_length` et deux examens |
| [8](#8-entraîner-et-regarder) | | entraîner, tester et regarder |
| [9](#9-retirer-la-mémoire) | `without_lstm/network.json` | voir le même pilote échouer sans elle |
| [10](#10-ouvrir-la-mémoire) | `pilot.c`, `read_memory.py` | effacer la mémoire, l'échanger, la lire |
| [11](#11-apprendre-en-remontant-moins-loin) | | dérégler `sequence_length`, pour voir à quoi il sert |
| [12](#12-quand-utiliser-un-lstm) | | savoir quand utiliser un LSTM, et quand s'en passer |

Les fichiers terminés sont dans [examples/storm](../../examples/storm). Sa page propose [une version jouable](https://benoitfragit.github.io/ppostudio-production/example.html?game=storm) : essayez de battre le pilote.

Il vous faut le [SDK C++ de PPOStudio](../../downloads.html?product=sdk), avec son dossier `bin` dans `PATH` ([comment faire](quickstart.md)), CMake et un compilateur C++. L'étape 10 demande aussi Python 3 et un compilateur C. Créez un dossier vide nommé `storm`, et ouvrez-y un terminal.

## 1. L'idée : ce que change une mémoire

Un réseau ordinaire, fait de blocs **MLP** ou **dense**, ne connaît que le présent. Les mêmes nombres entrent, la même décision sort. Il ne sait pas ce qu'il a vu un pas plus tôt.

Dans l'orage, c'est sans espoir. Dans le noir, le pilote voit quatre zéros à la place de l'éclair, quels que soient les passages. Aucun entraînement n'y peut rien : la réponse n'est pas dans ce qu'il voit.

Un **LSTM** (*long short-term memory*) garde une liste de nombres d'un pas au suivant : sa mémoire. À chaque pas, il fait trois choses :

![Un pas du LSTM : la porte d'oubli dit quelle part de chaque nombre garder, la porte d'entrée ajoute ce qui mérite d'être gardé, la porte de sortie dit quoi donner au reste du réseau](../images/storm/cell.png)

| Porte | La question à laquelle elle répond | Dans l'orage |
|---|---|---|
| **oubli** | quelle part de chaque nombre est-ce que je garde ? | garder les passages dans le noir, faire de la place pour les suivants |
| **entrée** | qu'est-ce que j'ajoute ? | écrire les trois passages pendant l'éclair |
| **sortie** | qu'est-ce que je dis maintenant ? | donner ce qui est utile pour le prochain mur |

Personne ne programme ces portes. Elles ont des poids, comme le reste du réseau, et c'est l'entraînement qui les trouve. Nous écrivons seulement « il y a une mémoire ici ».

La mémoire n'est **pas** l'expérience du pilote. Elle repart de zéro à chaque partie. Ce que le pilote a appris se trouve dans les poids, et ceux-ci ne changent plus une fois l'entraînement terminé.

## 2. Décrire le jeu : task.json

Sept nombres entrent, un choix sort :

```json
{
  "schema": "ppokit.task/1",
  "name": "storm",
  "namespace": "storm",
  "observation": {
    "ship": { "fields": ["place", "speed"] },
    "wall": { "fields": ["distance"] },
    "flash": { "fields": ["light", "gap_1", "gap_2", "gap_3"] }
  },
  "actions": {
    "steer": { "head": "categorical", "names": ["direction"], "categories": 3 }
  },
  "rewards": {
    "Gap": { "label": "Wall passed", "weight": 1.0 },
    "Crash": { "label": "Wall hit", "weight": 1.0 },
    "Closer": { "label": "Closer to the gap", "weight": 1.0 }
  },
  "metrics": {
    "arrived": { "kind": "flag", "label": "All the walls passed" },
    "walls": { "kind": "number", "label": "Walls passed" }
  },
  "world": {
    "ship": { "fields": ["place", "speed", "travelled", "light", "end"] },
    "gaps": { "fields": ["gap_1", "gap_2", "gap_3", "gap_4", "gap_5", "gap_6", "gap_7", "gap_8", "gap_9", "gap_10", "gap_11", "gap_12"] }
  }
}
```

| Groupe | Nombres | |
|---|---|---|
| `ship` | position, vitesse | toujours visibles : le pilote sent où il se trouve |
| `wall` | distance du prochain mur, de 1 à 0 | toujours visible : c'est son horloge |
| `flash` | lumière, puis trois passages | **zéro dans le noir** |

Trois groupes, et non une seule liste : à l'étape 6, la mémoire n'en lira que deux.

L'action est un choix parmi trois : gauche, tout droit, droite. Pour les points, +1 par mur franchi et −1 pour une collision. `Closer` rapporte quand le vaisseau se rapproche du passage du prochain mur, et reprend autant quand il s'en éloigne. Cette récompense aide au début, quand franchir un mur relève encore de la chance. Elle ne dit rien au pilote sur la position du passage : une récompense ne sert qu'à apprendre, le pilote ne la voit jamais.

## 3. Écrire le jeu : environment.cpp

Créez `environment.cpp`, et tapez ces quatre morceaux l'un à la suite de l'autre.

### Morceau 1 : le début d'une partie

```cpp
#include "storm_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <filesystem>
#include <random>

using Layout = storm::TaskLayout;
using ppokit::runtime::StepEnd;

class Storm final
{
public:
    static constexpr std::size_t MetricCount = 2;

    Storm(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : random_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }

    void Reset(float* observation, float* world)
    {
        std::uniform_real_distribution<double> anywhere(-0.7, 0.7);
        for (double& gap : gaps_) gap = anywhere(random_);
        place_ = 0.0;
        speed_ = 0.0;
        steps_ = 0;
        crashed_ = false;
        Show(observation, world);
    }
```

Douze passages, placés entre −0.7 et 0.7, tirés de nouveau à chaque partie. Le pilote ne peut pas les apprendre par cœur.

### Morceau 2 : un pas

```cpp
    StepEnd Step(float const* action, float* observation, float* world, double* rewards)
    {
        int const direction = static_cast<int>(action[0]) - 1;
        int const wall = steps_ / StepsPerWall;
        double const before = std::abs(place_ - gaps_[wall]);
        speed_ = 0.6 * speed_ + 0.11 * direction;
        place_ = std::clamp(place_ + speed_, -1.0, 1.0);
        double const miss = std::abs(place_ - gaps_[wall]);
        ++steps_;
        bool const reached = steps_ % StepsPerWall == 0;
        crashed_ = reached && miss > HalfGap;

        rewards[0] = weights_[0] * (reached && !crashed_ ? 1.0 : 0.0);
        rewards[1] = weights_[1] * (crashed_ ? -1.0 : 0.0);
        rewards[2] = weights_[2] * (before - miss);

        Show(observation, world);
        return crashed_ || Arrived() ? StepEnd::Terminated : StepEnd::Running;
    }

    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = Arrived() ? 1.0 : 0.0;
        metrics[1] = static_cast<double>(steps_ / StepsPerWall - (crashed_ ? 1 : 0));
    }

    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }
```

Il y a six pas entre deux murs. `speed_` garde 60 % de sa valeur : le vaisseau glisse, il doit donc tourner avant d'arriver. Au sixième pas, `reached` est vrai et le vaisseau doit se trouver dans le passage.

### Morceau 3 : les règles en chiffres

```cpp
private:
    static constexpr int Walls = 12;
    static constexpr int WallsPerFlash = 3;
    static constexpr int StepsPerWall = 6;
    static constexpr double HalfGap = 0.25;

    // Every number an AI sees should stay around -1 to 1: this brings the speed there.
    static constexpr double SpeedScale = 4.0;

    bool Arrived() const { return !crashed_ && steps_ == Walls * StepsPerWall; }
```

Un éclair pour trois murs de six pas : **il faut retenir un passage pendant 18 pas au maximum**. Notez ce nombre, vous en aurez besoin à l'étape 7.

### Morceau 4 : ce que voit le pilote

```cpp
    void Show(float* observation, float* world) const
    {
        int const wall = steps_ / StepsPerWall;
        bool const light = steps_ % (WallsPerFlash * StepsPerWall) == 0 && wall < Walls;

        observation[0] = static_cast<float>(place_);
        observation[1] = static_cast<float>(speed_ * SpeedScale);
        observation[2] = 1.0F - static_cast<float>(steps_ % StepsPerWall) / StepsPerWall;
        observation[3] = light ? 1.0F : 0.0F;
        for (int i = 0; i < WallsPerFlash; ++i)
        {
            observation[4 + i] = light ? static_cast<float>(gaps_[wall + i]) : 0.0F;
        }

        if (world == nullptr) return;
        world[0] = static_cast<float>(place_);
        world[1] = static_cast<float>(speed_);
        world[2] = static_cast<float>(steps_) / StepsPerWall;
        world[3] = light ? 1.0F : 0.0F;
        world[4] = crashed_ ? -1.0F : Arrived() ? 1.0F : 0.0F;
        for (int i = 0; i < Walls; ++i) world[5 + i] = static_cast<float>(gaps_[i]);
    }

    std::mt19937 random_;
    std::array<double, Layout::Reward::Count> weights_;
    std::array<double, Walls> gaps_{};
    double place_ = 0.0;
    double speed_ = 0.0;
    int steps_ = 0;
    bool crashed_ = false;
};

constexpr std::size_t WorldSize = 17;

PPOKIT_ENVIRONMENT(Storm, "storm", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, WorldSize)
```

C'est ici que se trouve la nuit. `light` est vrai un pas sur 18. Le reste du temps, le pilote reçoit des zéros pour les trois passages. `world` est différent : il sert au dessin, pour nous, et contient toujours tous les murs. Le pilote ne le reçoit jamais.

## 4. Dessiner l'orage : visualiser.cpp

Ce fichier ne fait que dessiner. Il ne change rien à l'entraînement : vous pouvez le copier sans le lire, ou partir de celui de [Partir de zéro](from-scratch.md) et dessiner quelque chose de plus simple.

```cpp
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <string>

using ppokit::view::Canvas;
using ppokit::view::Frame;

constexpr int Walls = 12;

class StormWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("storm_watch", 1);
        manifest.Input("ship", {5}).Input("gaps", {Walls});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 60.0, 1.0, 240.0);
        return manifest;
    }

    StormWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"ship", 5}, {"gaps", Walls}})
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};

class StormView final
{
public:
    static char const* Name() { return "storm"; }

    explicit StormView(std::string const& /*config*/) {}

    void Receive(Frame const& frame)
    {
        before_ = frame_;
        frame_ = frame;
        received_ = Clock::now();
        if (Ship(frame_, Light) > 0.5F) flash_ = received_;
        if (Ship(frame_, Travelled) < Ship(before_, Travelled)) before_ = frame_;
    }

    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(0x05070DFFU);
        if (frame_.Find("ship") == nullptr) return;

        // The game has 10 steps a second: between two of them, slide from the last picture to the new one.
        float const part = std::min(Since(received_) / 0.1F, 1.0F);
        auto const smooth = [&](ShipValue value) {
            return Ship(before_, value) + (Ship(frame_, value) - Ship(before_, value)) * part;
        };
        float const place = smooth(Place);
        float const travelled = smooth(Travelled);
        float const light = std::exp(-4.0F * Since(flash_));
        float const end = Ship(frame_, End);
        unit_ = std::min(canvas.Width() / 2.0F, canvas.Height() / 1.3F);
        middle_ = canvas.Width() / 2.0F;
        horizon_ = 16.0F * std::floor(canvas.Height() * 0.0225F);
        camera_ = 0.75F * place;

        Sky(canvas, light);
        Floor(canvas, travelled, light);
        for (int wall = Walls - 1; wall >= 0; --wall)
        {
            float const distance = static_cast<float>(wall + 1) - travelled;
            if (distance > -0.12F && distance < 5.0F) Wall(canvas, wall, distance, light);
        }
        if (end < 0.0F) Explosion(canvas, place);
        else Plane(canvas, place, smooth(Speed));

        int const passed = static_cast<int>(Ship(frame_, Travelled)) - (end < 0.0F ? 1 : 0);
        std::string const text = end < 0.0F ? "CRASH" : end > 0.0F ? "ARRIVED" : "";
        canvas.Text("Walls " + std::to_string(passed) + " / " + std::to_string(Walls), 24.0F, 20.0F, 28.0F, 0xE6E9EFFFU);
        canvas.Text(text, middle_ - canvas.TextWidth(text, 64.0F) / 2.0F, canvas.Height() * 0.16F, 64.0F,
            end < 0.0F ? 0xFF5A4FFFU : 0x5CF2B8FFU);
    }

private:
    using Clock = std::chrono::steady_clock;
    enum ShipValue : std::size_t { Place, Speed, Travelled, Light, End };
    struct Point { float x; float y; };

    static float Ship(Frame const& frame, ShipValue value) { return frame.Value("ship", 0, value, 0.0F); }
    static float Since(Clock::time_point time) { return std::chrono::duration<float>(Clock::now() - time).count(); }

    // A colour whose strength goes from 0 (invisible) to 1.
    static PpokitColor Glow(std::uint32_t rgb, float strength)
    {
        return (rgb << 8U) | static_cast<std::uint32_t>(255.0F * std::clamp(strength, 0.0F, 1.0F));
    }

    // Perspective: what is far away is small and close to the horizon. The ship is at distance 0.
    Point At(float x, float height, float distance) const
    {
        float const scale = unit_ / (0.95F + 1.7F * std::max(distance, -0.25F));
        return {middle_ + (x - camera_) * scale, horizon_ + (0.7F - height) * scale};
    }

    static void Panel(Canvas const& canvas, Point a, Point b, Point c, Point d, PpokitColor colour)
    {
        canvas.Triangle(a.x, a.y, b.x, b.y, c.x, c.y, colour);
        canvas.Triangle(a.x, a.y, c.x, c.y, d.x, d.y, colour);
    }

    static void Neon(Canvas const& canvas, Point a, Point b, std::uint32_t rgb, float strength)
    {
        canvas.Line(a.x, a.y, b.x, b.y, 9.0F, Glow(rgb, 0.18F * strength));
        canvas.Line(a.x, a.y, b.x, b.y, 2.5F, Glow(rgb, strength));
    }

    void Sky(Canvas const& canvas, float light) const
    {
        for (int i = 0; i < 16; ++i)
        {
            float const height = horizon_ / 16.0F;
            float const low = static_cast<float>(i) / 15.0F;
            canvas.Rectangle(0.0F, height * static_cast<float>(i), canvas.Width(), height, true,
                Glow(0x7F8CFFU, 0.16F * low * low + light * (0.25F + 0.4F * low)));
        }
        if (light < 0.3F) return;
        Point last{middle_ + 0.5F * unit_, 0.0F};
        for (int i = 1; i <= 7; ++i)
        {
            Point const next{last.x + (i % 2 == 0 ? 0.1F : -0.14F) * unit_, horizon_ * static_cast<float>(i) / 7.0F};
            Neon(canvas, last, next, 0xFFFFFFU, light);
            last = next;
        }
    }

    void Floor(Canvas const& canvas, float travelled, float light) const
    {
        float const strength = 0.22F + 0.5F * light;
        for (int i = -4; i <= 4; ++i)
        {
            float const x = 0.3F * static_cast<float>(i);
            Neon(canvas, At(x, 0.0F, -0.25F), At(x, 0.0F, 6.0F), 0x7B4DFFU, strength);
        }
        for (int i = 0; i < 24; ++i)
        {
            float const distance = 0.25F * static_cast<float>(i) - std::fmod(travelled, 0.25F);
            Neon(canvas, At(-1.2F, 0.0F, distance), At(1.2F, 0.0F, distance), 0x7B4DFFU, strength);
        }
    }

    // The walls stay faintly visible for us. The AI only sees them during the flash.
    void Wall(Canvas const& canvas, int wall, float distance, float light) const
    {
        float const gap = frame_.Value("gaps", 0, static_cast<std::size_t>(wall), 0.0F);
        float const fade = std::clamp(1.3F - distance / 4.0F, 0.0F, 1.0F);
        bool const shown = wall < (static_cast<int>(Ship(frame_, Travelled)) / 3 + 1) * 3;
        float const lit = shown ? light : 0.0F;
        for (int side = -1; side <= 1; side += 2)
        {
            float const edge = gap + 0.25F * static_cast<float>(side);
            float const border = 1.2F * static_cast<float>(side);
            Point const bottomIn = At(edge, 0.0F, distance);
            Point const topIn = At(edge, 0.5F, distance);
            Point const topOut = At(border, 0.5F, distance);
            Point const bottomOut = At(border, 0.0F, distance);
            Panel(canvas, bottomIn, topIn, topOut, bottomOut, Glow(0x2C6BFFU, fade * (0.12F + 0.6F * lit)));
            Neon(canvas, topIn, topOut, 0x58C7FFU, fade * (0.25F + 0.75F * lit));
            Neon(canvas, bottomIn, topIn, 0x58C7FFU, fade * (0.35F + 0.65F * lit));
        }
    }

    void Plane(Canvas const& canvas, float place, float speed) const
    {
        float const tilt = std::clamp(speed * 0.7F, -0.12F, 0.12F);
        Point const nose = At(place + speed * 0.5F, 0.12F, 0.12F);
        Point const tail = At(place, 0.17F, -0.08F);
        Point const left = At(place - 0.15F, 0.1F + tilt, -0.1F);
        Point const right = At(place + 0.15F, 0.1F - tilt, -0.1F);
        float const flame = 0.05F + 0.02F * std::sin(60.0F * Since(flash_));
        canvas.Circle(tail.x, tail.y + 0.06F * unit_, (flame + 0.05F) * unit_, true, Glow(0xFF8A3DU, 0.25F));
        canvas.Circle(tail.x, tail.y + 0.06F * unit_, flame * unit_, true, 0xFFC65CFFU);
        canvas.Triangle(nose.x, nose.y, left.x, left.y, tail.x, tail.y, 0xDCE8FFFFU);
        canvas.Triangle(nose.x, nose.y, right.x, right.y, tail.x, tail.y, 0x9DB4DDFFU);
        Neon(canvas, left, nose, 0x5CF2B8U, 0.9F);
        Neon(canvas, nose, right, 0x5CF2B8U, 0.9F);
    }

    void Explosion(Canvas const& canvas, float place) const
    {
        Point const centre = At(place, 0.15F, 0.0F);
        float const size = unit_ * (0.1F + 0.6F * std::min(Since(received_), 0.6F));
        for (int i = 0; i < 24; ++i)
        {
            float const angle = 2.4F * static_cast<float>(i);
            float const reach = size * (0.4F + 0.1F * static_cast<float>(i % 7));
            canvas.Circle(centre.x + reach * std::cos(angle), centre.y + reach * std::sin(angle), 0.035F * unit_, true,
                i % 2 == 0 ? 0xFFC65CFFU : 0xFF5A4FFFU);
        }
        canvas.Circle(centre.x, centre.y, 0.5F * size, true, 0xFF8A3D90U);
    }

    Frame frame_;
    Frame before_;
    Clock::time_point received_{};
    Clock::time_point flash_{};
    float unit_ = 1.0F;
    float middle_ = 0.0F;
    float horizon_ = 0.0F;
    float camera_ = 0.0F;
};

PPOKIT_COMPONENTS(StormWatch)
PPOKIT_VIEWS(StormView)
```

## 5. Compiler

`CMakeLists.txt` est celui de [Partir de zéro](from-scratch.md), avec un autre nom :

```cmake
cmake_minimum_required(VERSION 3.21)
project(Storm LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game.
add_library(storm_environment SHARED environment.cpp)
target_link_libraries(storm_environment PRIVATE PPOKit::Core nlohmann_json::nlohmann_json)
set_target_properties(storm_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
ppokit_bind_task_contract(TARGET storm_environment TASK task.json HEADER storm_layout.hpp)

# The picture.
add_library(storm_visualiser MODULE visualiser.cpp)
target_link_libraries(storm_visualiser PRIVATE PPOKit::ComponentSdk PPOKit::Live)
set_target_properties(storm_visualiser PROPERTIES CXX_VISIBILITY_PRESET hidden VISIBILITY_INLINES_HIDDEN ON PREFIX "")

# Copy the libraries beside project.json, where PPOStudio looks for them.
add_custom_target(storm_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different
        "$<TARGET_FILE:storm_environment>" "$<TARGET_FILE:storm_visualiser>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS storm_environment storm_visualiser
    VERBATIM)
```

Et `project.json` :

```json
{
  "schema": "ppokit.project/1",
  "name": "storm",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "40", "--history-every", "2"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}", "--realtime", "--step-seconds", "0.1"]
  },
  "libraries": { "environment": "storm_environment", "network": "ppokit_graph_network" }
}
```

`--step-seconds 0.1` joue dix pas par seconde, une bonne vitesse pour regarder. Compilez :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

## 6. Mettre le LSTM dans le réseau

C'est ici que le pilote reçoit sa mémoire. Dessinez-la à la souris : ouvrez le projet avec `ppokit-studio .` et cliquez sur **Network**. La page est vide. Si vous n'avez jamais dessiné de réseau, [Partir de zéro](from-scratch.md) montre chaque geste plus lentement.

**Dessinez l'acteur**, le joueur :

![Dans Studio, l'acteur est construit à partir d'une page vide : trois entrées, un concat, le LSTM, un second concat, un MLP et une tête catégorielle](../images/storm/network-actor.gif)

1. **Ce qu'il voit.** Cliquez sur **+ Add block**, et faites glisser **Input** sur la page. Double-cliquez dessus : dans **Group**, choisissez `observation.ship`, et nommez-le `ship`. Appuyez sur Entrée après chaque nom. Faites de même pour `wall`, avec `observation.wall`, et pour `flash`, avec `observation.flash`.
2. **Ce qui mérite d'être gardé.** Faites glisser **Concat** et nommez-le `seen`. Reliez `flash` à `in1` et `wall` à `in2`.
3. **La mémoire.** Tapez `lstm` dans le champ de recherche, faites glisser **LSTM (memory)**, nommez-le `memory`, et mettez **Width** à 32. Reliez `seen` à `memory`.
4. **La mémoire et le présent, côte à côte.** Faites glisser un autre **Concat**, nommé `now`. Reliez `ship` à `in1`, `wall` à `in2`, et `memory` à `in3`.
5. **Réfléchir.** Faites glisser **MLP**, nommé `think`, avec **Layers** à 1 et **Width** à 64. Reliez `now` à `think`.
6. **Décider.** Faites glisser **Categorical head**, nommée `steer`. Reliez `think` à `steer`.

**Dessinez le critique**, son entraîneur :

![Le critique est construit de la même façon, avec son propre LSTM, et se termine par un bloc Value](../images/storm/network-critic.gif)

Cliquez sur **Critic**, en haut, et construisez le même réseau. Seul le dernier bloc change : **Value**, nommé `value`. Cliquez ensuite sur **Save**.

**Terminez le fichier.** Studio a écrit les deux premières parties de `network.json`, `actor` et `critic`. Ouvrez le fichier et ajoutez la dernière partie, de `components` jusqu'à la fin : elle branche le dessin de l'étape 4. Vous pouvez aussi taper le fichier entier, c'est le même réseau :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "ship":   { "type": "input", "from": "observation.ship" },
      "wall":   { "type": "input", "from": "observation.wall" },
      "flash":  { "type": "input", "from": "observation.flash" },
      "seen":   { "type": "concat" },
      "memory": { "type": "lstm", "width": 32 },
      "now":    { "type": "concat" },
      "think":  { "type": "mlp", "layers": 1, "width": 64, "activation": "tanh" },
      "steer":  { "type": "categorical_head" }
    },
    "edges": [
      ["flash", "seen.in1"], ["wall", "seen.in2"], ["seen", "memory"],
      ["ship", "now.in1"], ["wall", "now.in2"], ["memory", "now.in3"],
      ["now", "think"], ["think", "steer"]
    ]
  },
  "critic": {
    "nodes": {
      "ship":   { "type": "input", "from": "observation.ship" },
      "wall":   { "type": "input", "from": "observation.wall" },
      "flash":  { "type": "input", "from": "observation.flash" },
      "seen":   { "type": "concat" },
      "memory": { "type": "lstm", "width": 32 },
      "now":    { "type": "concat" },
      "think":  { "type": "mlp", "layers": 1, "width": 64, "activation": "tanh" },
      "value":  { "type": "value" }
    },
    "edges": [
      ["flash", "seen.in1"], ["wall", "seen.in2"], ["seen", "memory"],
      ["ship", "now.in1"], ["wall", "now.in2"], ["memory", "now.in3"],
      ["now", "think"], ["think", "value"]
    ]
  },
  "components": ["storm_visualiser"],
  "observers": {
    "nodes": {
      "ship":  { "type": "input", "from": "world.ship" },
      "gaps":  { "type": "input", "from": "world.gaps" },
      "watch": { "type": "component:storm_watch@1", "config": { "port": 47000, "rate": 60 } }
    },
    "edges": [ ["ship", "watch.ship"], ["gaps", "watch.gaps"] ]
  }
}
```

Suivez les fils de l'acteur :

1. `flash` et `wall` sont réunis, et entrent dans `memory`, un LSTM de largeur 32 ;
2. ce que dit la mémoire est réuni avec `ship` et `wall`, ce que le pilote voit **maintenant** ;
3. `think`, une couche ordinaire, décide à partir des deux.

Trois choix faits ici vous serviront dans vos propres projets :

- **Ne donnez à la mémoire que ce qui mérite d'être gardé.** La position du vaisseau est toujours visible : il n'y a rien à en retenir. Nous avons essayé de tout lui donner : trois entraînements ont fini à 95,5 %, contre 98 % ou plus de cette façon.
- **Laissez le présent contourner la mémoire.** `ship` va directement à `think`. Le réseau n'a pas besoin de passer par sa mémoire pour savoir où il se trouve.
- **Donnez aussi une mémoire au critique.** Le critique estime combien de points restent à venir. Dans le noir, sans mémoire, il ne peut pas savoir si le vaisseau est bien placé, et ses conseils sont moins bons. Le pilote apprend quand même sans elle, mais un peu moins bien : 95 à 98,5 % sur trois entraînements.

Une largeur de 32 donne une mémoire de 64 nombres pour chaque réseau : un LSTM garde deux listes, sa mémoire et ce qu'il a dit en dernier.

## 7. Régler jusqu'où remonte l'apprentissage

```json
{
  "schema": "ppokit.train/1",
  "ppo": {
    "rollout_steps": 16384,
    "minibatch": 1024,
    "epochs": 4,
    "sequence_length": 32,
    "actor_learning_rate": 0.003,
    "critic_learning_rate": 0.003,
    "gamma": 0.99,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "seed": 1
  }
}
```

Une ligne compte pour la mémoire : `sequence_length`. Pour apprendre, PPOStudio découpe les parties en morceaux de cette longueur, et ne cherche les causes qu'à l'intérieur d'un même morceau. Si l'éclair et la collision ne sont jamais dans le même morceau, le lien entre les deux est difficile à trouver.

**La règle : `sequence_length` doit être plus long que ce qu'il faut retenir.** Ici, 18 pas, donc 32. Quand la ligne manque, la valeur est 16. L'étape 11 montre ce qui se passe quand elle est trop courte.

`rollout_steps` et `minibatch` sont plus grands que d'habitude : les pas d'un même morceau se ressemblent, chaque correction a donc besoin de beaucoup de morceaux.

Deux examens, sur des parties que l'entraînement ne voit jamais, dans un dossier `eval` : créez-le avec `mkdir eval`. Celui-ci, `eval/storm_validation.json`, a lieu pendant l'entraînement et garde le meilleur pilote :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "storm_validation",
  "seeds": { "first": 2001, "count": 8 },
  "episodes": 32,
  "policy": "deterministic",
  "during_training": { "every_updates": 5 },
  "gates": { "arrived.rate": ">= 0.95" },
  "best": [
    { "metric": "arrived.rate", "prefer": "higher" },
    { "metric": "walls.mean", "prefer": "higher" }
  ]
}
```

Et celui-ci, `eval/storm_confirmation.json`, est gardé pour la fin : 1024 autres parties.

```json
{
  "schema": "ppokit.eval/1",
  "suite": "storm_confirmation",
  "seeds": { "first": 7001, "count": 16 },
  "episodes": 64,
  "policy": "deterministic",
  "gates": { "arrived.rate": ">= 0.95" }
}
```

## 8. Entraîner, et regarder

```sh
ppokit-run train --project . --updates 40 --history-every 2
```

Comptez environ 40 secondes sur un ordinateur à 4 processeurs. Vous voyez :

```
evaluation 'storm_validation' at update 5: 256 episodes, not passed  [arrived.rate 0.0078125 not met]
...
evaluation 'storm_validation' at update 15: 256 episodes, not passed  [arrived.rate 0.886719 not met]
...
evaluation 'storm_validation' at update 20: 256 episodes, passed, new BEST  [arrived.rate 0.988281 ok]
...
evaluation 'storm_validation' at update 35: 256 episodes, passed, new BEST  [arrived.rate 0.992188 ok]
evaluation 'storm_validation' at update 40: 256 episodes, not passed  [arrived.rate 0.949219 not met]
```

`arrived.rate` est la part des parties où le vaisseau franchit les douze murs. Elle peut baisser un moment, comme ici à la fin : c'est courant avec une mémoire. Ce n'est pas grave, BEST garde le pilote de la mise à jour 35. Vos chiffres peuvent être un peu différents.

**Pas de `new BEST` dans votre terminal ?** Le même entraînement donne d'autres chiffres sur un autre ordinateur : sur notre machine Windows, les 40 mises à jour s'arrêtent à 0.949, juste sous le 0.95 demandé. Relancez la même commande : elle continue pendant 40 mises à jour de plus.

Voici maintenant l'examen final :

```sh
ppokit-run eval --project . --suite storm_confirmation --best
```

```
evaluation 'storm_confirmation' at update 35: 1024 episodes, passed  [arrived.rate 0.981445 ok]
```

![À gauche : avant l'entraînement, le vaisseau s'écrase contre le premier mur. À droite : après l'entraînement, il franchit les douze murs](../images/storm/before-after.gif)

Pour regarder votre pilote, cliquez sur **Play** dans Studio. Vous pouvez aussi enregistrer l'examen, puis l'ouvrir :

```sh
ppokit-run eval --project . --suite storm_validation --best --replay
ppokit-viewer --view storm_visualiser --replay checkpoints/evaluation_storm_validation.ppkr --replay-rate 10
```

## 9. Retirer la mémoire

Comment savoir que c'est le LSTM qui fait le travail ? Entraînez le même pilote sans lui. Tapez `mkdir without_lstm`, puis créez `without_lstm/network.json`. C'est le même fichier avec un seul changement, dans l'acteur et dans le critique : `memory` est une couche dense de même largeur, qui ne garde rien.

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "ship":   { "type": "input", "from": "observation.ship" },
      "wall":   { "type": "input", "from": "observation.wall" },
      "flash":  { "type": "input", "from": "observation.flash" },
      "seen":   { "type": "concat" },
      "memory": { "type": "dense", "width": 32, "activation": "tanh" },
      "now":    { "type": "concat" },
      "think":  { "type": "mlp", "layers": 1, "width": 64, "activation": "tanh" },
      "steer":  { "type": "categorical_head" }
    },
    "edges": [
      ["flash", "seen.in1"], ["wall", "seen.in2"], ["seen", "memory"],
      ["ship", "now.in1"], ["wall", "now.in2"], ["memory", "now.in3"],
      ["now", "think"], ["think", "steer"]
    ]
  },
  "critic": {
    "nodes": {
      "ship":   { "type": "input", "from": "observation.ship" },
      "wall":   { "type": "input", "from": "observation.wall" },
      "flash":  { "type": "input", "from": "observation.flash" },
      "seen":   { "type": "concat" },
      "memory": { "type": "dense", "width": 32, "activation": "tanh" },
      "now":    { "type": "concat" },
      "think":  { "type": "mlp", "layers": 1, "width": 64, "activation": "tanh" },
      "value":  { "type": "value" }
    },
    "edges": [
      ["flash", "seen.in1"], ["wall", "seen.in2"], ["seen", "memory"],
      ["ship", "now.in1"], ["wall", "now.in2"], ["memory", "now.in3"],
      ["now", "think"], ["think", "value"]
    ]
  },
  "components": ["storm_visualiser"],
  "observers": {
    "nodes": {
      "ship":  { "type": "input", "from": "world.ship" },
      "gaps":  { "type": "input", "from": "world.gaps" },
      "watch": { "type": "component:storm_watch@1", "config": { "port": 47000, "rate": 60 } }
    },
    "edges": [ ["ship", "watch.ship"], ["gaps", "watch.gaps"] ]
  }
}
```

Copiez le projet à côté, avec ce réseau, et entraînez-le de la même façon :

```sh
cmake -E copy_directory . ../storm_without
cmake -E copy without_lstm/network.json ../storm_without/network.json
ppokit-run train --project ../storm_without --updates 40 --fresh
ppokit-run eval --project ../storm_without --suite storm_confirmation
```

```
evaluation 'storm_confirmation' at update 40: 1024 episodes, not passed  [arrived.rate 0 not met]
```

Pas un seul vol complet sur 1024. Un entraînement peut avoir de la chance ou en manquer, nous avons donc lancé chacun d'eux avec les graines 1 à 5 dans `training.json` :

![Vols complets pendant l'entraînement. Les cinq entraînements avec un LSTM dépassent 95 %. Les cinq sans LSTM restent à zéro](../images/storm/learning.png)

| Examen final, 1024 parties | Vols complets | Murs franchis, sur 12 |
|---|---|---|
| avec le LSTM, 5 entraînements | 98,1 à 99,2 % | 11,9 |
| sans LSTM, 5 entraînements | 0 % | 1,2 |
| sans LSTM, mais avec un réseau bien plus grand (2 couches de 128), 3 entraînements | 0 % | 1,1 |

Les pilotes avec un LSTM sont les BEST de chaque entraînement. Sans LSTM, aucun pilote ne réussit le premier examen, il n'y a donc pas de BEST : ce sont les derniers pilotes. Est-ce équitable ? Au même moment, à la mise à jour 40, les derniers pilotes avec un LSTM terminent 93,6 à 99,7 % des vols, et ceux sans LSTM toujours 0 %.

La dernière ligne est importante. **Un réseau plus grand ne remplace pas une mémoire.** Il réfléchit mieux à ce qu'il voit, et il ne voit rien.

Pourquoi 1,2 mur, et non zéro ? Pendant l'éclair, le pilote a le temps de prendre une décision. Il part dans la bonne direction, et cela suffit souvent pour le premier mur.

## 10. Ouvrir la mémoire

Le pilote entraîné se souvient. Mais de quoi, exactement ? Nous pouvons regarder. Commencez par le sortir de PPOStudio, sous la forme d'un seul fichier C :

```sh
ppokit-run export --project . --output agent.h
```

`pilot.c` l'enveloppe dans une fonction :

```c
/* SPDX-FileCopyrightText: 2026 benoitfragit
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 */
/* The trained pilot in C99. agent.h comes from: ppokit-run export */
#define POLICY_IMPLEMENTATION
#include "agent.h"

#ifdef _WIN32
#define EXPORT __declspec(dllexport)
#else
#define EXPORT
#endif

/* One decision. The memory of the pilot is state->memory: 64 numbers. */
EXPORT int steer(policy_state* state, const float seen[POLICY_OBSERVATION_SIZE])
{
    float action[POLICY_ACTION_SIZE];
    return policy_act(state, seen, action) == POLICY_OK ? (int)action[0] : 1; /* 1: straight ahead */
}
```

C'est l'appelant qui détient `state` : il peut donc regarder dedans, et le modifier. `read_memory.py` fait exactement cela. Il joue le même jeu en Python, avec le pilote en C :

```python
"""Opens the memory of the trained pilot: erase it, give it to another ship, read it."""
import ctypes
import pathlib
import sys

import numpy

WALLS, WALLS_PER_FLASH, STEPS_PER_WALL, HALF_GAP = 12, 3, 6, 0.25
MEMORY_SIZE = 64

library = ctypes.CDLL(str(pathlib.Path("pilot.dll" if sys.platform == "win32" else "pilot.so").resolve()))
numbers = numpy.ctypeslib.ndpointer(numpy.float32, flags="C_CONTIGUOUS")
library.steer.argtypes = [numbers, numbers]


class Flight:
    """The rules of environment.cpp, in Python. The pilot is the exported C code."""

    def __init__(self, seed):
        self.gaps = numpy.random.default_rng(seed).uniform(-0.7, 0.7, WALLS)
        self.memory = numpy.zeros(MEMORY_SIZE, numpy.float32)
        self.place = self.speed = 0.0
        self.steps = self.passed = 0
        self.over = False

    def look(self):
        wall, step = divmod(self.steps, STEPS_PER_WALL)
        seen = [self.place, self.speed * 4, 1 - step / STEPS_PER_WALL, 0, 0, 0, 0]
        if self.steps % (WALLS_PER_FLASH * STEPS_PER_WALL) == 0:
            seen[3:] = [1, *self.gaps[wall : wall + WALLS_PER_FLASH]]
        return numpy.array(seen, numpy.float32)

    def step(self):
        direction = library.steer(self.memory, self.look()) - 1
        self.speed = 0.6 * self.speed + 0.11 * direction
        self.place = min(1.0, max(-1.0, self.place + self.speed))
        wall = self.steps // STEPS_PER_WALL
        self.steps += 1
        if self.steps % STEPS_PER_WALL == 0:
            self.over = abs(self.place - self.gaps[wall]) > HALF_GAP
            self.passed += not self.over
            self.over = self.over or self.passed == WALLS


def fly(seeds, change=None):
    """Average number of walls passed, and share of complete flights."""
    flights = [Flight(seed) for seed in seeds]
    for flight in flights:
        while not flight.over:
            flight.step()
            if change is not None:
                change(flight)
    passed = numpy.array([flight.passed for flight in flights])
    return f"{passed.mean():5.1f} walls of {WALLS}, {100 * (passed == WALLS).mean():5.1f} % of complete flights"


def erase(flight):
    """One step after the second flash, the pilot forgets everything."""
    if flight.steps == WALLS_PER_FLASH * STEPS_PER_WALL + 1:
        flight.memory[:] = 0


def transplant(pairs):
    """Just after the first flash, ship B receives the memory of ship A. Whose gaps does it fly through?"""
    own = other = 0
    for seed in range(pairs):
        a, b = Flight(10_000 + 2 * seed), Flight(10_001 + 2 * seed)
        a.step()
        b.step()
        b.memory[:] = a.memory
        places = []
        for wall in range(WALLS_PER_FLASH):
            b.over = False
            while b.steps < (wall + 1) * STEPS_PER_WALL:
                b.step()
            places.append(b.place)
        own += sum(abs(places - b.gaps[:WALLS_PER_FLASH]) <= HALF_GAP)
        other += sum(abs(places - a.gaps[:WALLS_PER_FLASH]) <= HALF_GAP)
    total = pairs * WALLS_PER_FLASH
    return f"its own gaps {100 * own / total:.0f} %, the gaps of the other ship {100 * other / total:.0f} %"


def recordings(seeds):
    """In the dark: the memory, and the places of the walls that are still ahead."""
    memories, answers = [[], [], []], [[], [], []]
    for seed in seeds:
        flight = Flight(seed)
        while not flight.over:
            flight.step()
            step = (flight.steps - 1) % (WALLS_PER_FLASH * STEPS_PER_WALL) + 1
            wall = (flight.steps - 1) // STEPS_PER_WALL
            for ahead in range(WALLS_PER_FLASH - (step - 1) // STEPS_PER_WALL):
                memories[ahead].append(numpy.append(flight.memory, 1))
                answers[ahead].append(flight.gaps[wall + ahead])
    return [(numpy.array(m, float), numpy.array(a)) for m, a in zip(memories, answers)]


if __name__ == "__main__":
    print("Normal flight       ", fly(range(1000)))
    print("Memory erased       ", fly(range(1000), erase))
    print("Memory transplanted ", transplant(1000))
    print("Reading the memory, on flights that the reading never saw:")
    learn, check = recordings(range(1000, 1400)), recordings(range(2000, 2200))
    for ahead, name in enumerate(("next wall", "the one after", "the third")):
        weights = numpy.linalg.lstsq(learn[ahead][0], learn[ahead][1], rcond=None)[0]
        error = numpy.abs(check[ahead][0] @ weights - check[ahead][1]).mean()
        blind = numpy.abs(check[ahead][1] - learn[ahead][1].mean()).mean()
        print(f"  {name:<14} average error {error:.3f} (a guess without the memory: {blind:.3f})")
```

Sous Linux, avec gcc (sous Ubuntu ou Debian, tapez d'abord `sudo apt-get install -y python3-venv`) :

```sh
gcc -std=c99 -O2 -shared -fPIC pilot.c -o pilot.so -lm
python3 -m venv .venv
.venv/bin/python -m pip install numpy
.venv/bin/python read_memory.py
```

```
Normal flight         11.9 walls of 12,  98.1 % of complete flights
Memory erased          3.8 walls of 12,   4.6 % of complete flights
Memory transplanted  its own gaps 33 %, the gaps of the other ship 100 %
Reading the memory, on flights that the reading never saw:
  next wall      average error 0.038 (a guess without the memory: 0.341)
  the one after  average error 0.042 (a guess without the memory: 0.343)
  the third      average error 0.019 (a guess without the memory: 0.341)
```

Sous Windows, compilez `pilot.c` en `pilot.dll`. Nous ne l'avons pas essayé.

### L'effacer

Juste après le deuxième éclair, nous écrivons des zéros dans la mémoire. Le réseau est le même, ses poids sont les mêmes :

![Le vaisseau franchit trois murs. Sa mémoire est effacée juste après le deuxième éclair, et il s'écrase dans le noir](../images/storm/erase.gif)

Il s'écrase avant l'éclair suivant dans presque toutes les parties. Les 64 carrés du bas sont sa mémoire : vert pour un nombre positif, orange pour un nombre négatif.

### La lire

Le pilote ne dit jamais où il croit que se trouvent les passages. Mais une somme pondérée de ses 64 nombres, trouvée par `numpy.linalg.lstsq` sur 400 vols, donne la position de chaque passage. Sur 200 autres vols, l'erreur moyenne est de 0,02 à 0,04, pour un passage large de 0,5. Voici cette lecture, dessinée en vert :

![Des cadres verts montrent les passages tels qu'ils sont lus dans la mémoire. Ils tombent sur les vrais passages, même dans le noir](../images/storm/memory.gif)

Les cadres verts ne sont pas pris dans le jeu. Ils sortent de la mémoire du pilote, et ils tombent sur les vrais passages. Une fois un mur franchi, nous ne dessinons plus son cadre : le pilote n'en a plus besoin.

### La donner à un autre vaisseau

Dernière preuve. Le vaisseau B décolle dans son propre canyon. Juste après le premier éclair, nous remplaçons sa mémoire par celle du vaisseau A, qui a vu *d'autres* passages :

![Le vaisseau fonce droit dans un mur, à l'endroit où se trouvait le passage de l'autre vaisseau](../images/storm/transplant.gif)

Il vole vers les passages de A : 100 % du temps sur 1000 vaisseaux. Il ne franchit ses propres passages que lorsqu'ils se trouvent par hasard presque au même endroit, soit 33 % du temps. Dans le noir, **le pilote suit sa mémoire, et rien d'autre**.

## 11. Apprendre en remontant moins loin

Copiez de nouveau le projet, et changez un seul nombre :

```sh
cmake -E copy_directory . ../storm_short
```

Dans `../storm_short/training.json` :

```json
    "sequence_length": 8,
```

```sh
ppokit-run train --project ../storm_short --updates 40 --fresh
ppokit-run eval --project ../storm_short --suite storm_confirmation
```

Le LSTM est toujours là, mais le pilote franchit deux ou trois murs. Nous avons essayé cinq longueurs, avec trois entraînements pour chacune :

![Murs franchis pour chaque sequence_length : 1,5 avec 1 et 4 ; 2,4 avec 8 ; 9,2 avec 16 ; 11,9 avec 32](../images/storm/sequence.png)

Avec 16, juste en dessous des 18 pas à retenir, le pilote apprend quelque chose, mais moins bien, et pas à chaque fois. **Quand un LSTM n'apprend pas, regardez d'abord `sequence_length`.**

## 12. Quand utiliser un LSTM

Posez-vous une question : **avec seulement ce que l'agent voit maintenant, pourriez-vous jouer ?** Si oui, il n'a pas besoin de mémoire.

| Votre jeu | À utiliser |
|---|---|
| quelque chose est montré, puis caché : un éclair, un code, une carte, un ennemi derrière un mur | une mémoire |
| ce qui compte est un mouvement, et vous ne donnez que des positions | ajoutez d'abord la vitesse à l'observation. C'est plus simple |
| l'agent doit savoir ce qu'il a déjà fait : une salle visitée, une clé prise | ajoutez-le d'abord à l'observation, si le jeu le sait. Sinon, une mémoire |
| tout ce qui est utile est visible | pas de mémoire : `mlp` |

**Une mémoire a un prix.** Sur [Starbot](from-scratch.md), où le robot voit tout, nous avons remplacé le `mlp` par un LSTM de largeur 32, avec `sequence_length` à 32, et laissé tourner 8 entraînements de chaque sorte jusqu'à la réussite de leur examen. Tous y sont parvenus. Le LSTM a demandé moins de mises à jour, 186 en moyenne contre 281, mais chacune est plus longue : 20 secondes en tout, contre 11 avec le `mlp`, sur un processeur. Quand tout est visible, le réseau simple arrive le premier.

**Essayez aussi `gru`.** C'est un autre bloc de mémoire, avec un quart de poids en moins. Dans `network.json`, remplacez `"lstm"` par `"gru"`, deux fois, puis relancez l'entraînement avec `--fresh` : le réseau a changé. Dans ce jeu, il fait aussi bien : 99,0 à 99,7 % de vols complets sur cinq entraînements. Pour ouvrir sa mémoire, répétez les commandes de l'étape 10, avec `MEMORY_SIZE` à 32 dans `read_memory.py`. Nous recommandons cet ordre : `mlp`, puis `gru`, puis `lstm`.

**Dans votre propre programme**, une mémoire demande deux précautions :

- un `policy_state` par agent. Deux vaisseaux qui en partageraient un mélangeraient leurs mémoires ;
- `policy_reset(&state)` au début de chaque partie. Sinon, le pilote vole avec les passages de la partie précédente : vous venez de voir ce que cela donne.

Une équipe peut avoir une mémoire dans son acteur, mais pas dans son critique partagé : voir [Blocs du réseau](../reference/blocks.md#mémoire-gru-lstm).

**À vous de jouer.** Allongez la nuit : mettez `WallsPerFlash` à 4, avec un `gap_4` en plus dans `task.json`. Compilez, et entraînez avec `--fresh`. Combien de pas faut-il maintenant retenir ? Est-ce que 32 suffit encore ?

## En cas de problème

| Vous voyez | Ce qu'il faut faire |
|---|---|
| `arrived.rate` reste à 0 | le réseau n'a pas de LSTM (étape 6), ou `sequence_length` est trop court (étape 7) |
| il apprend, puis chute pendant quelques mises à jour | c'est courant avec une mémoire. BEST garde le bon pilote ; `--best` l'utilise |
| `no BEST policy yet` | aucun examen n'a atteint 0.95 (étape 8) : relancez la même commande, elle continue pendant 40 mises à jour de plus |
| `trained for another network` | le réseau a changé depuis le dernier entraînement : ajoutez `--fresh` |
| **Play** n'affiche rien | `components` et `observers` manquent à la fin de `network.json` |
| `read_memory.py` ne trouve pas `pilot.so` | lancez-le dans le dossier du projet, après la commande `gcc` |
| un autre message | [Partir de zéro](from-scratch.md#en-cas-de-problème) a une liste plus longue, puis voyez [Messages d'erreur](../guides/troubleshooting.md) |

---

← [Partir de zéro, partie 2](from-scratch-team.md) · [Toute la documentation](../README.md) · [Flappy Bird en Python](python-games.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
