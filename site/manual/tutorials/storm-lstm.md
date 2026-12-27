# Give an AI a memory: the LSTM, in the storm

[Documentation](../README.md) › Tutorials

A ship crosses a dark canyon. A flash of lightning shows the next three gaps for **one tenth of a second**. Then it is
dark, and the ship must fly through the three gaps from memory. Then another flash, and so on, for twelve walls.

![Left, without an LSTM: the ship crashes in the dark. Right, with an LSTM: it flies through the twelve walls](../images/storm/with-without.gif)

Both pilots had the same training: same game, same settings, same number of updates. The only difference is one block
of their network: the one on the right has an **LSTM**, a memory. The walls stay faintly visible for you. The pilots
only see them during the flash.

On this page you write the game, train the pilot in less than a minute, take its memory away, then open this memory:
you will erase it in flight, read it, and give it to another ship. You start with an empty folder, and every line is
here. Allow one hour. Do [From scratch](from-scratch.md) first: what it explains is only named here.

| Step | You write | You will |
|---|---|---|
| [1](#1-the-idea-what-a-memory-changes) | | understand what an LSTM does |
| [2](#2-describe-the-game-taskjson) | `task.json` | say what the pilot sees, does and wins |
| [3](#3-write-the-game-environmentcpp) | `environment.cpp` | write the rules |
| [4](#4-draw-the-storm-visualisercpp) | `visualiser.cpp` | draw the canyon and the lightning |
| [5](#5-build-it) | `CMakeLists.txt`, `project.json` | build |
| [6](#6-put-the-lstm-in-the-network) | `network.json` | place the memory where it is useful |
| [7](#7-set-how-far-back-it-learns) | `training.json`, `eval/*.json` | set `sequence_length`, and two exams |
| [8](#8-train-and-watch) | | train, test and watch |
| [9](#9-take-the-memory-away) | `without_lstm/network.json` | see the same pilot fail without it |
| [10](#10-open-the-memory) | `pilot.c`, `read_memory.py` | erase the memory, exchange it, read it |
| [11](#11-learn-less-far-back) | | break `sequence_length`, to see what it does |
| [12](#12-when-to-use-an-lstm) | | know when to use an LSTM, and when not to |

The finished files are in [examples/storm](../../examples/storm). Its page has [a version you can
play](https://benoitfragit.github.io/ppostudio-production/example.html?game=storm): try to beat the pilot.

You need the [C++ SDK of PPOStudio](../../downloads.html?product=sdk), with its `bin` folder in `PATH` ([how](quickstart.md)), CMake and a C++ compiler. Step 10 also
needs Python 3 and a C compiler. Make an empty folder named `storm`, and open a terminal in it.

## 1. The idea: what a memory changes

An ordinary network, made of **MLP** or **dense** blocks, only knows the present. The same numbers go in, the same
decision comes out. It does not know what it saw one step before.

In the storm, this is hopeless. In the dark, the pilot sees four zeros in place of the flash, whatever the gaps are. No
training can help: the answer is not in what it sees.

An **LSTM** (*long short-term memory*) keeps a list of numbers from one step to the next: its memory. At each step, it
does three things:

![One step of the LSTM: the forget gate says how much of each number to keep, the input gate adds what is worth keeping, the output gate says what to give to the rest of the network](../images/storm/cell.png)

| Gate | The question it answers | In the storm |
|---|---|---|
| **forget** | how much of each number do I keep? | keep the gaps in the dark, make room for the next ones |
| **input** | what do I add? | write the three gaps during the flash |
| **output** | what do I say now? | give what is useful for the next wall |

Nobody programs these gates. They have weights, like the rest of the network, and the training finds them. We only write
"there is a memory here".

The memory is **not** the experience of the pilot. It starts from zero in every game. What the pilot learned is in the
weights, and these no longer change once the training is over.

## 2. Describe the game: task.json

Seven numbers go in, one choice comes out:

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

| Group | Numbers | |
|---|---|---|
| `ship` | place, speed | always visible: the pilot feels where it is |
| `wall` | distance to the next wall, from 1 to 0 | always visible: this is its clock |
| `flash` | light, then three gaps | **zero in the dark** |

Three groups, and not one list: in step 6, the memory will read only two of them.

The action is one choice among three: left, straight ahead, right. For the points, +1 for each wall passed and −1 for a
crash. `Closer` pays when the ship moves towards the gap of the next wall, and takes the same back when it moves away. It
helps at the beginning, when passing a wall is still luck. It tells the pilot nothing about where the gap is: a reward is
only used to learn, the pilot never sees it.

## 3. Write the game: environment.cpp

Create `environment.cpp`, and type these four pieces one after the other.

### Piece 1: the start of a game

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

Twelve gaps, somewhere between −0.7 and 0.7, drawn again for each game. The pilot cannot learn them by heart.

### Piece 2: one step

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

There are six steps between two walls. `speed_` keeps 60 % of its value: the ship slides, so it must turn before it
arrives. On the sixth step, `reached` is true and the ship must be in the gap.

### Piece 3: the rules in numbers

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

One flash for three walls of six steps: **a gap must be remembered for up to 18 steps**. Keep this number, you need it
in step 7.

### Piece 4: what the pilot sees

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

This is where the night is. `light` is true for one step out of 18. The rest of the time, the pilot gets zeros for the
three gaps. `world` is different: it goes to the picture, for us, and always holds all the walls. The pilot never gets
it.

## 4. Draw the storm: visualiser.cpp

This file only draws. It changes nothing in the training: you can copy it without reading it, or start from the one of
[From scratch](from-scratch.md) and draw something simpler.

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

## 5. Build it

`CMakeLists.txt` is the one of [From scratch](from-scratch.md), with another name:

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

And `project.json`:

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

`--step-seconds 0.1` plays ten steps a second, a good speed to watch. Build:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

## 6. Put the LSTM in the network

This is where the pilot gets its memory. Draw it with the mouse: open the project with `ppokit-studio .` and click
**Network**. The page is blank. If you have never drawn a network, [From scratch](from-scratch.md) shows each gesture
more slowly.

**Draw the actor**, the player:

![In Studio, the actor is built from an empty page: three inputs, a concat, the LSTM, a second concat, an MLP and a categorical head](../images/storm/network-actor.gif)

1. **What it sees.** Click **+ Add block**, and drag **Input** onto the page. Double-click it: in **Group**, choose
   `observation.ship`, and name it `ship`. Press Enter after each name. Do the same for `wall`, with `observation.wall`,
   and `flash`, with `observation.flash`.
2. **What is worth keeping.** Drag **Concat** and name it `seen`. Wire `flash` to `in1` and `wall` to `in2`.
3. **The memory.** Type `lstm` in the search box, drag **LSTM (memory)**, name it `memory`, and set **Width** to 32. Wire
   `seen` to `memory`.
4. **The memory and the present, side by side.** Drag another **Concat**, named `now`. Wire `ship` to `in1`, `wall` to
   `in2`, and `memory` to `in3`.
5. **Think.** Drag **MLP**, named `think`, with **Layers** at 1 and **Width** at 64. Wire `now` to `think`.
6. **Decide.** Drag **Categorical head**, named `steer`. Wire `think` to `steer`.

**Draw the critic**, its coach:

![The critic is built the same way, with its own LSTM, and ends with a Value block](../images/storm/network-critic.gif)

Click **Critic**, at the top, and build the same network. Only the last block changes: **Value**, named `value`. Then
click **Save**.

**Finish the file.** Studio wrote the first two parts of `network.json`, `actor` and `critic`. Open the file and
add the last part, from `components` to the end: it plugs in the picture of step 4. You can also type the whole file, it
is the same network:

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

Follow the wires of the actor:

1. `flash` and `wall` are joined, and go into `memory`, an LSTM of width 32;
2. what the memory says is joined with `ship` and `wall`, what the pilot sees **now**;
3. `think`, an ordinary layer, decides from both.

Three choices here are useful in your own projects:

- **Give the memory only what is worth keeping.** The place of the ship is always visible: there is nothing to remember
  about it. We tried to give it everything: three trainings ended at 95.5 %, against 98 % or more like this.
- **Let the present go around the memory.** `ship` goes straight to `think`. The network does not have to pass through
  its memory to know where it is.
- **Give a memory to the critic too.** The critic guesses how many points are still to come. In the dark, without a
  memory, it cannot know whether the ship is well placed, and its advice is less good. The pilot still learns without
  it, but a little less well: 95 to 98.5 % over three trainings.

A width of 32 gives a memory of 64 numbers for each network: an LSTM keeps two lists, its memory and what it said last.

## 7. Set how far back it learns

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

One line matters for the memory: `sequence_length`. To learn, PPOStudio cuts the games into pieces of this length, and
only looks for causes inside one piece. If the flash and the crash are never in the same piece, the link between them is
hard to find.

**The rule: `sequence_length` must be longer than what must be remembered.** Here, 18 steps, so 32. When the line is
missing, it is 16. Step 11 shows what happens when it is too short.

`rollout_steps` and `minibatch` are larger than usual: the steps of one piece look alike, so each correction needs many
pieces.

Two exams, on games that the training never sees, in a folder `eval`: create it with `mkdir eval`. This one, `eval/storm_validation.json`, runs during the training and
keeps the best pilot:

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

And this one, `eval/storm_confirmation.json`, is kept for the end: 1,024 other games.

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

## 8. Train, and watch

```sh
ppokit-run train --project . --updates 40 --history-every 2
```

It takes about 40 seconds on a computer with 4 processors. You see:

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

`arrived.rate` is the share of games where the ship passes the twelve walls. It can go down for a moment, as it does here
at the end: this is common with a memory. It does not matter, BEST keeps the pilot of update 35. Your numbers may differ
a little.

**No `new BEST` in your terminal?** The same training gives other numbers on another computer: on our Windows machine, the
40 updates stop at 0.949, just under the 0.95 asked for. Run the same command again: it goes on for 40 more updates.

Now the final exam:

```sh
ppokit-run eval --project . --suite storm_confirmation --best
```

```
evaluation 'storm_confirmation' at update 35: 1024 episodes, passed  [arrived.rate 0.981445 ok]
```

![Left: before the training, the ship crashes into the first wall. Right: after it, the ship flies through the twelve walls](../images/storm/before-after.gif)

To watch your pilot, click **Play** in Studio. Or record the exam, then open it:

```sh
ppokit-run eval --project . --suite storm_validation --best --replay
ppokit-viewer --view storm_visualiser --replay checkpoints/evaluation_storm_validation.ppkr --replay-rate 10
```

## 9. Take the memory away

How do we know that the LSTM does the work? Train the same pilot without it. Type `mkdir without_lstm`, then create
`without_lstm/network.json`. It is the same file with one change, in the actor and in the critic: `memory` is a dense layer of the same width, which keeps
nothing.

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

Copy the project beside it, with this network, and train it the same way:

```sh
cmake -E copy_directory . ../storm_without
cmake -E copy without_lstm/network.json ../storm_without/network.json
ppokit-run train --project ../storm_without --updates 40 --fresh
ppokit-run eval --project ../storm_without --suite storm_confirmation
```

```
evaluation 'storm_confirmation' at update 40: 1024 episodes, not passed  [arrived.rate 0 not met]
```

Not one complete flight in 1,024. One training can be lucky or unlucky, so we ran each of them with the seeds 1 to 5 in
`training.json`:

![Complete flights during the training. The five trainings with an LSTM go above 95 %. The five without stay at zero](../images/storm/learning.png)

| Final exam, 1,024 games | Complete flights | Walls passed, out of 12 |
|---|---|---|
| with the LSTM, 5 trainings | 98.1 to 99.2 % | 11.9 |
| without it, 5 trainings | 0 % | 1.2 |
| without it, but much larger (2 layers of 128), 3 trainings | 0 % | 1.1 |

The pilots with an LSTM are the BEST of each training. Without one, no pilot passes the first exam, so there is no BEST: they are
the last ones. Is that fair? At the same moment, update 40, the last pilots with an LSTM complete 93.6 to 99.7 % of the flights, and
those without it still 0 %.

The last line matters. **A larger network does not replace a memory.** It thinks better about what it sees, and it sees
nothing.

Why 1.2 walls, and not zero? During the flash, the pilot has time for one decision. It leaves in the right direction, and
this is often enough for the first wall.

## 10. Open the memory

The trained pilot remembers. But what, exactly? We can look. First, take it out of PPOStudio, as one C file:

```sh
ppokit-run export --project . --output agent.h
```

`pilot.c` puts one function around it:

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

The caller holds `state`, so the caller can look inside it, and change it. `read_memory.py` does just that. It plays the
same game in Python, with the C pilot:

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

On Linux, with gcc (on Ubuntu or Debian, `sudo apt-get install -y python3-venv` first):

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

On Windows, build `pilot.c` as `pilot.dll`. We have not tried it.

### Erase it

Just after the second flash, we write zeros in the memory. The network is the same, its weights are the same:

![The ship passes three walls. Its memory is erased just after the second flash, and it crashes in the dark](../images/storm/erase.gif)

It crashes before the next flash in almost every game. The 64 squares at the bottom are its memory: green for a positive
number, orange for a negative one.

### Read it

The pilot never says where it believes the gaps are. But a weighted sum of its 64 numbers, found by
`numpy.linalg.lstsq` on 400 flights, gives the place of each gap. On 200 other flights, the average error is 0.02 to
0.04, for a gap that is 0.5 wide. Here is this reading, drawn in green:

![Green frames show the gaps as they are read in the memory. They fall on the real gaps, even in the dark](../images/storm/memory.gif)

The green frames are not taken from the game. They come out of the memory of the pilot, and they fall on the real gaps.
Once a wall is passed, we stop drawing its frame: the pilot no longer needs it.

### Give it to another ship

Last proof. Ship B takes off in its own canyon. Just after the first flash, we replace its memory with the one of ship A,
which saw *other* gaps:

![The ship flies straight into a wall, at the place where the gap of the other ship was](../images/storm/transplant.gif)

It flies to the gaps of A: 100 % of the time over 1,000 ships. It only passes its own gaps when they happen to be at
nearly the same place, 33 %. In the dark, **the pilot follows its memory, and nothing else**.

## 11. Learn less far back

Copy the project again, and change one number:

```sh
cmake -E copy_directory . ../storm_short
```

In `../storm_short/training.json`:

```json
    "sequence_length": 8,
```

```sh
ppokit-run train --project ../storm_short --updates 40 --fresh
ppokit-run eval --project ../storm_short --suite storm_confirmation
```

The LSTM is still there, but the pilot passes two or three walls. We tried five lengths, with three trainings each:

![Walls passed for each sequence_length: 1.5 with 1 and 4, 2.4 with 8, 9.2 with 16, 11.9 with 32](../images/storm/sequence.png)

With 16, just under the 18 steps to remember, the pilot learns something, but less well, and not every time. **When an
LSTM does not learn, look at `sequence_length` first.**

## 12. When to use an LSTM

Ask one question: **with only what the agent sees now, could you play?** If you could, it does not need a memory.

| Your game | Use |
|---|---|
| something is shown, then hidden: a flash, a code, a card, an enemy behind a wall | a memory |
| what matters is a movement, and you only give positions | first add the speed to the observation. It is simpler |
| the agent must know what it already did: a room visited, a key taken | first add it to the observation, if the game knows it. Otherwise, a memory |
| everything useful is visible | no memory: `mlp` |

**A memory has a price.** On [Starbot](from-scratch.md), where the robot sees everything, we replaced the `mlp` by an LSTM
of width 32, with `sequence_length` 32, and let 8 trainings of each run until they passed their exam. All of them did. The
LSTM needed fewer updates, 186 on average against 281, but each one is longer: 20 seconds in all, against 11 with the
`mlp`, on one processor. When everything is visible, the simple network gets there first.

**Try `gru` too.** It is another memory block, with a quarter fewer weights. In `network.json`, replace `"lstm"` with
`"gru"`, twice, then train again with `--fresh`: the network changed. In this game, it does as well: 99.0 to 99.7 % of
complete flights over five trainings. To open its memory, repeat the commands of step 10, with `MEMORY_SIZE` at 32 in
`read_memory.py`. We recommend this order: `mlp`, then `gru`, then `lstm`.

**In your own program**, a memory asks for two precautions:

- one `policy_state` for each agent. Two ships that share one would mix their memories;
- `policy_reset(&state)` at the start of each game. Otherwise, the pilot flies with the gaps of the game before: you have
  just seen what this does.

A team can have a memory in its actor, but not in its shared critic: see [Network
blocks](../reference/blocks.md#memory-gru-lstm).

**Your turn.** Make the night longer: put `WallsPerFlash` at 4, with one more `gap_4` in `task.json`. Build, and
train with `--fresh`. How many steps must now be remembered? Is 32 still enough?

## Something goes wrong

| You see | Do this |
|---|---|
| `arrived.rate` stays at 0 | the network has no LSTM (step 6), or `sequence_length` is too short (step 7) |
| it learns, then falls for a few updates | common with a memory. BEST keeps the good pilot; `--best` uses it |
| `no BEST policy yet` | no exam reached 0.95 (step 8): run the same command again: it goes on for 40 more |
| `trained for another network` | the network changed since the last training: add `--fresh` |
| **Play** shows nothing | `components` and `observers` are missing at the end of `network.json` |
| `read_memory.py` does not find `pilot.so` | run it in the folder of the project, after the `gcc` command |
| another message | [From scratch](from-scratch.md#something-goes-wrong) has a longer list, then [Troubleshooting](../guides/troubleshooting.md) |

---

← [From scratch, a team](from-scratch-team.md) · [All the documentation](../README.md) · [Flappy Bird, in Python](python-games.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
