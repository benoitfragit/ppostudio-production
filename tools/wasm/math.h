/* SPDX-FileCopyrightText: 2026 benoitfragit
 * SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
 * What agent_wasm.c needs of math.h: these functions come from the browser. */
#pragma once
#define isfinite(x) __builtin_isfinite(x)
#define isnan(x) __builtin_isnan(x)
#define INFINITY __builtin_inff()
float tanhf(float);
float expf(float);
float expm1f(float);
float erff(float);
float fabsf(float);
float sqrtf(float);
