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
        wind = Between(windLow, windHigh);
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

    double windLow = -1.5;     // the wind of a flight is between these two values, in m/s2
    double windHigh = 1.5;

    double x = 0.0, z = 0.0;   // position, in metres
    double vx = 0.0, vz = 0.0; // speed, in metres per second
    double wind = 0.0;         // the drone does not know it
    double time = 0.0;         // seconds since the start

private:
    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    std::mt19937 random_;
};
