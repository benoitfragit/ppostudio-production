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
