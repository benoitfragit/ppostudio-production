// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The booster of site/play/ must fly the 256 flights of the exam as ppokit-run eval recorded them.
// booster-flights.json: for each flight, its decisions, 1 if caught, then the side and the speed at the end.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const play = path.join(__dirname, "../site/play");
const { Flight, loadBooster } = require(path.join(play, "booster-flight.js"));
const recorded = require("./booster-flights.json");

/** std::mt19937_64, then the same draw as environment.cpp: the starts of the exam. */
function draws(seed) {
  const mask = (1n << 64n) - 1n;
  const state = [BigInt(seed)];
  for (let i = 1; i < 312; i++) {
    const last = state[i - 1];
    state.push((6364136223846793005n * (last ^ (last >> 62n)) + BigInt(i)) & mask);
  }
  for (let i = 0; i < 312; i++) {
    const y = (state[i] & 0xffffffff80000000n) | (state[(i + 1) % 312] & 0x7fffffffn);
    state[i] = state[(i + 156) % 312] ^ (y >> 1n) ^ (y & 1n ? 0xb5026f5aa96619e9n : 0n);
  }
  let next = 0;
  return () => {
    let y = state[next++];
    y ^= (y >> 29n) & 0x5555555555555555n;
    y ^= (y << 17n) & 0x71d67fffeda60000n;
    y ^= (y << 37n) & 0xfff7eee000000000n;
    y ^= y >> 43n;
    return Number(y >> 11n) / 2 ** 53;
  };
}

(async () => {
  const load = (name) => loadBooster(fs.readFileSync(path.join(play, `booster-${name}.wasm`)));
  const fly = (pilot, seed, episode) => {
    const flight = new Flight(draws(1000003 * seed + episode));
    while (!flight.over) flight.step(...pilot(flight.look()));
    return flight;
  };
  const [start, early, best] = await Promise.all(["start", "early", "best"].map(load));
  let caught = 0;
  let others = 0;
  recorded.forEach(([steps, held, side, speed], i) => {
    const place = [7001 + Math.floor(i / 8), i]; // 32 seeds, 8 flights each.
    const flight = fly(best, ...place);
    assert.strictEqual(flight.steps, steps, `flight ${i}`);
    assert.strictEqual(Number(flight.over === "caught"), held, `flight ${i}`);
    assert.ok(Math.abs(flight.side - side) < 1e-4 && Math.abs(flight.speed - speed) < 1e-4, `flight ${i}`);
    caught += held;
    others += [start, early].filter((pilot) => fly(pilot, ...place).over === "caught").length;
  });
  assert.strictEqual(recorded.length, 256);
  assert.strictEqual(caught, 253);
  assert.strictEqual(others, 0); // Before the training, and after 20 updates: never caught.
  console.log("256 flights identical to the recorded ones");
})();
