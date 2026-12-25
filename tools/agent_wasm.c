/* SPDX-FileCopyrightText: 2026 benoitfragit
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * The exported agent of site/play/agent.h, for a browser. From the root of the repository:
 *   clang --target=wasm32 -O2 -ffp-contract=off -nostdlib -Itools/wasm -Wl,--no-entry \
 *     -Wl,--allow-undefined -Wl,--strip-all tools/agent_wasm.c -o site/play/agent.wasm
 * The browser gives the mathematical functions that the C library gives elsewhere. */
#define POLICY_IMPLEMENTATION
#include "../site/play/agent.h"

void* memset(void* target, int value, size_t count)
{
    unsigned char* bytes = target;
    while (count--) *bytes++ = (unsigned char)value;
    return target;
}

void* memcpy(void* target, const void* source, size_t count)
{
    unsigned char* to = target;
    const unsigned char* from = source;
    while (count--) *to++ = *from++;
    return target;
}

static float observation[POLICY_OBSERVATION_SIZE];

__attribute__((export_name("observation"))) float* Observation(void) { return observation; }

/* The direction to take, or -1 when the agent refuses the observation. */
__attribute__((export_name("act"))) int Act(void)
{
    float action[POLICY_ACTION_SIZE];
    policy_state state;
    policy_reset(&state);
    return policy_act(&state, observation, action) == POLICY_OK ? (int)action[0] : -1;
}
