/* SPDX-FileCopyrightText: 2026 benoitfragit
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * The network of site/play/plates.js, for a browser. Train the Plates example of the SDK with its plates_train target, then, in its
 * folder (the C file weighs 14 MB, so the site publishes only the compiled one):
 *   ppokit-run export --project build/learning/run.json --policy imitation-ppo.ppokit --output plates.h
 *   sed 's|^        if (!policy_priv_finite(b4, 118U)) {|        Keep(b1, b2, b3, b4);\n&|' plates.h > plates-watch.h
 * and from the root of this repository:
 *   clang --target=wasm32 -O3 -ffp-contract=off -nostdlib -Itools/wasm -I<that folder> -Wl,--no-entry -Wl,--allow-undefined \
 *     -Wl,--strip-all -Wl,-z,stack-size=2097152 tools/plates_wasm.c -o site/play/plates.wasm
 * The added line only copies what each layer computes, for the picture: the reading stays that of the exported file. */
#include <stddef.h>

static float kept[63200 + 29952 + 6688 + 118];

static void Keep(const float* first, const float* second, const float* third, const float* scores)
{
    float* to = kept;
    for (size_t i = 0; i < 63200; ++i) *to++ = first[i];
    for (size_t i = 0; i < 29952; ++i) *to++ = second[i];
    for (size_t i = 0; i < 6688; ++i) *to++ = third[i];
    for (size_t i = 0; i < 118; ++i) *to++ = scores[i];
}

#define POLICY_IMPLEMENTATION
#include "plates-watch.h"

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
static float action[POLICY_ACTION_SIZE];
static policy_state state;

__attribute__((export_name("observation"))) float* Observation(void) { return observation; }
__attribute__((export_name("action"))) float* Action(void) { return action; }
__attribute__((export_name("kept"))) float* Kept(void) { return kept; }
__attribute__((export_name("act"))) int Act(void) { return policy_act(&state, observation, action); }
