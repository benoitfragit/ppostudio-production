// A room to keep at 20 degrees. The AI switches the heater on or off, and learns which is right.
#include "ppokit/host/agent.hpp"

#include <cmath>
#include <cstdio>
#include <exception>
#include <random>

int main()
try
{
    ppokit::host::AgentOptions options;
    options.project = "."; // the folder of task.json and network.json
    options.updates = 20;  // the learning stops by itself after 20 updates
    ppokit::host::Agent agent(options);

    std::mt19937 random(1);
    std::uniform_real_distribution<float> start(10.F, 30.F);

    // 1. Learn: days of 100 steps, each from another temperature.
    while (agent.Learning())
    {
        float degrees = start(random);
        for (int step = 1; step <= 100 && agent.Learning(); ++step)
        {
            float seen = (degrees - 20.F) / 10.F; // what the AI sees, between -1 and 1
            float heater = 0.F;
            agent.Act(&seen, &heater); // 0: off, 1: on

            degrees += heater > 0.5F ? 0.5F : -0.5F; // your program: the room warms or cools

            seen = (degrees - 20.F) / 10.F;
            double const reward = -std::fabs(seen); // the closer to 20, the better
            auto const end = step == 100 ? ppokit::host::StepEnd::Truncated : ppokit::host::StepEnd::Running;
            if (agent.Learn(&reward, end, &seen) && agent.Updates() % 5 == 0)
            {
                std::printf("update %d\n", static_cast<int>(agent.Updates()));
            }
        }
    }

    // 2. Use it: the same Act, without Learn.
    float degrees = 14.F;
    for (int step = 0; step <= 20; ++step)
    {
        if (step % 5 == 0)
        {
            std::printf("step %2d: %.1f degrees\n", step, degrees);
        }
        float const seen = (degrees - 20.F) / 10.F;
        float heater = 0.F;
        agent.Act(&seen, &heater);
        degrees += heater > 0.5F ? 0.5F : -0.5F;
    }
    return 0;
}
catch (std::exception const& error)
{
    std::fprintf(stderr, "%s\n", error.what());
    return 1;
}
