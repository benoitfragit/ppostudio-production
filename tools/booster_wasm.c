/* SPDX-FileCopyrightText: 2026 benoitfragit
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * The exported pilots of site/play/booster-flight.js, for a browser. From the root of the repository, for start, early and best:
 *   clang --target=wasm32 -O2 -ffp-contract=off -nostdlib -Itools/wasm -Wl,--no-entry -Wl,--allow-undefined \
 *     -Wl,--strip-all -DPILOT='"../site/play/booster-best.h"' tools/booster_wasm.c -o site/play/booster-best.wasm
 * The browser gives the mathematical functions that the C library gives elsewhere. */
#define POLICY_IMPLEMENTATION
#include PILOT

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
static policy_state state;

__attribute__((export_name("observation"))) float* Observation(void) { return observation; }

/* The two commands as one number, 3 x engine + steering, or -1 when the pilot refuses the observation. */
__attribute__((export_name("act"))) int Act(void)
{
    float action[POLICY_ACTION_SIZE];
    if (policy_act(&state, observation, action) != POLICY_OK) return -1;
    return 3 * (int)action[0] + (int)action[1];
}
