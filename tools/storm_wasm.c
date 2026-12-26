/* SPDX-FileCopyrightText: 2026 benoitfragit
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * The two exported pilots of site/play/storm.js, for a browser. From the root of the repository, for lstm then dense:
 *   clang --target=wasm32 -O2 -ffp-contract=off -nostdlib -Itools/wasm -Wl,--no-entry -Wl,--allow-undefined \
 *     -Wl,--strip-all -DPILOT='"../site/play/storm-lstm.h"' tools/storm_wasm.c -o site/play/storm-lstm.wasm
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

/* What the pilot remembers, and how many numbers it takes: 0 without an LSTM. */
__attribute__((export_name("state"))) policy_state* State(void) { return &state; }
#ifdef POLICY_MEMORY_SIZE
__attribute__((export_name("memory_size"))) int MemorySize(void) { return POLICY_MEMORY_SIZE; }
#else
__attribute__((export_name("memory_size"))) int MemorySize(void) { return 0; }
#endif

/* The direction to take, or -1 when the pilot refuses the observation. */
__attribute__((export_name("act"))) int Act(void)
{
    float action[POLICY_ACTION_SIZE];
    return policy_act(&state, observation, action) == POLICY_OK ? (int)action[0] : -1;
}
