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
