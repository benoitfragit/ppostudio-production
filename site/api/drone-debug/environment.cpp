// Connects drone.hpp to PPOStudio. This copy holds three mistakes, left on purpose for the tutorial "Debug your AI".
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
        double const side = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
        double const lift = 10.0 + 10.0 * std::clamp(static_cast<double>(action[1]), -1.0, 1.0);

        double const before = drone_.Distance();
        drone_.Advance(side, lift);
        double const after = drone_.Distance();
        bool const crashed = drone_.Crashed();
        near_ = after < 0.5 ? near_ + 1 : 0;

        rewards[0] = weights_[0] * (after < 1 / 2 ? 0.05 : 0.0);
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

    // A stage of curriculum.json: its "payload" gives the weakest and the strongest wind of its flights.
    // A negative wind blows to the left, a positive wind to the right.
    void ApplyCurriculumStage(std::string const& name, std::string const& payload)
    {
        auto const wind = nlohmann::json::parse(payload).value("wind", std::array<double, 2>{-1.5, 1.5});
        if (wind[0] < -3.5 || wind[1] > 3.5 || wind[0] > wind[1])
            throw std::invalid_argument("stage " + name + ": wind must be two values between -3.5 and 3.5");
        drone_.windLow = wind[0];
        drone_.windHigh = wind[1];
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
