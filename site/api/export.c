/* The cart, played by the trained agent. No PPOStudio at run time: one header, C99, no allocation.
   gcc -std=c99 -O2 export.c -lm -o cart        (agent.h comes from: ppokit-run export) */
#define POLICY_IMPLEMENTATION
#include "agent.h"

#include <math.h>
#include <stdio.h>

int main(void)
{
    float position = 0.8f, speed = 0.0f;
    policy_state memory;

    policy_reset(&memory); /* at the start of every game */
    for (int step = 1; step <= 200; ++step) {
        const float observation[POLICY_OBSERVATION_SIZE] = {position, speed / 0.05f};
        float push[POLICY_ACTION_SIZE];

        if (policy_act(&memory, observation, push) != POLICY_OK) {
            return 1; /* push is neutral here: decide what is safe for your program */
        }
        speed += 0.005f * push[0];
        position += speed;
        if (fabsf(position) < 0.05f && fabsf(speed) < 0.01f) {
            printf("Stopped on the mark in %d steps\n", step);
            return 0;
        }
    }
    return 1;
}
