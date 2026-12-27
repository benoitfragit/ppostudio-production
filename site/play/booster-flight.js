"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The flight of the booster: the rules of environment.cpp, in the same order, and the exported pilots. It does not use
// PPOStudio: only the C files of the pilots, compiled (booster-*.wasm). tests/booster.test.cjs compares it with the
// flights recorded by ppokit-run eval.

const booster = {
  gravity: 9.81,
  slice: 0.02, // s, ten slices for one decision
  decision: 0.2, // s
  tank: 30, // enough to hold its own weight for 30 s
  ignition: 550, // m: higher up, the motor is locked and the flaps hold it flat
  limit: 250, // decisions
};

const between = (low, high, draw = Math.random) => low + (high - low) * draw();
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));

class Flight {
  /** A whole flight. draw gives numbers in [0, 1), in the order of the C++ class. */
  constructor(draw = Math.random) {
    const way = between(-1, 1, draw) < 0 ? -1 : 1;
    this.side = between(-40, 40, draw);
    this.height = between(850, 1000, draw);
    this.speed = between(-64, -56, draw);
    this.tilt = way * between(80, 95, draw);
    this.thrust = 0;
    this.sideSpeed = between(-2, 2, draw);
    this.tiltRate = between(-2, 2, draw);
    this.wind = between(-8, 8, draw);
    this.fuel = booster.tank;
    this.time = this.steps = 0;
    this.over = ""; // then "caught", "tower", "crashed" or "lost"
  }

  /** What the pilot sees: eight numbers. The wind is not one of them. */
  look() {
    return [
      clamp(this.side / 40, -2, 2),
      Math.sqrt(Math.max(this.height, 0)) / 20,
      this.sideSpeed / 10,
      this.speed / 30,
      this.tilt / 45,
      this.tiltRate / 30,
      this.thrust / 2,
      this.fuel / booster.tank,
    ];
  }

  /** One decision, 0.2 s: engine 0 to 2, steer 0 to 2. */
  step(engine, steer) {
    for (let i = 0; i < 10 && this.height > 0; i++) this.advance(engine, steer);
    this.judge();
  }

  /** A tenth of a decision. */
  advance(engine, steer) {
    if (this.height > booster.ignition) {
      const flat = this.tilt < 0 ? -90 : 90;
      this.move(0, 0.8 * (flat - this.tilt) - 1.2 * this.tiltRate);
    } else this.move(this.fuel > 0 ? 0.95 * engine : 0, 18 * (steer - 1));
  }

  /** The end of a decision: is the flight over? */
  judge() {
    this.steps++;
    const { side, height, sideSpeed, speed, tilt, tiltRate } = this;
    if (height <= 0) {
      const caught =
        Math.abs(side) <= 1.5 &&
        Math.abs(sideSpeed) <= 1.5 &&
        Math.abs(speed) <= 2.5 &&
        Math.abs(tilt) <= 5 &&
        Math.abs(tiltRate) <= 6;
      this.over = caught ? "caught" : "crashed";
    } else if (side > 20 && height < 75) this.over = "tower";
    else if (
      Math.abs(side) > 150 ||
      height > 1100 ||
      Math.abs(tilt) > 125 ||
      this.steps >= booster.limit
    )
      this.over = "lost";
  }

  /** Gravity, one motor along the body, the air, and the wind. */
  move(asked, turn) {
    const { gravity } = booster;
    const sine = Math.sin(this.tilt * 0.017453292519943295);
    const cosine = Math.cos(this.tilt * 0.017453292519943295);
    const across = 0.000254 + 0.002054 * sine * sine;
    const along = 0.000254 + 0.002054 * cosine * cosine;
    const wind = this.wind - this.sideSpeed;
    const sidePush =
      gravity * this.thrust * sine + along * wind * Math.abs(wind);
    const push =
      gravity * (this.thrust * cosine - 1) -
      across * this.speed * Math.abs(this.speed);
    const turning = turn - 0.12 * this.tiltRate;

    let time = booster.slice;
    const arrives =
      this.height + time * (this.speed + 0.5 * time * push) <= 0;
    if (arrives)
      time =
        (2 * this.height) /
        (Math.sqrt(this.speed * this.speed - 2 * push * this.height) -
          this.speed);
    this.side += time * (this.sideSpeed + 0.5 * time * sidePush);
    this.height = arrives
      ? 0
      : this.height + time * (this.speed + 0.5 * time * push);
    this.sideSpeed += time * sidePush;
    this.speed += time * push;
    this.tilt += time * (this.tiltRate + 0.5 * time * turning);
    this.tiltRate += time * turning;
    this.thrust += (asked - this.thrust) * (1 - Math.exp(-time / 0.16));
    this.fuel = Math.max(0, this.fuel - time * this.thrust);
    this.time += time;
  }
}

/** An exported pilot: eight numbers in, [engine, steer] out. */
async function loadBooster(bytes) {
  const { tanh, exp, expm1 } = Math;
  const env = { tanhf: tanh, expf: exp, expm1f: expm1 };
  const { instance } = await WebAssembly.instantiate(bytes, { env });
  const c = instance.exports;
  return (seen) => {
    new Float32Array(c.memory.buffer, c.observation(), 8).set(seen);
    const command = c.act();
    return command < 0 ? [0, 1] : [Math.floor(command / 3), command % 3];
  };
}

if (typeof module !== "undefined")
  module.exports = { Flight, loadBooster, booster };
