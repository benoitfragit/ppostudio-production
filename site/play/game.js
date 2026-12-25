"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// A small browser game. It does not use PPOStudio: only agent.wasm, the C file of a trained agent, compiled.

/** The rules: go through the door, catch the star. */
class Room {
  constructor(
    [robotX, robotY, starX, starY, doorY, doorWidth] = [
      -0.8, 0.5, 0.6, -0.5, 0.1, 0.3,
    ],
  ) {
    Object.assign(this, { robotX, robotY, starX, starY, doorY, doorWidth });
    this.steps = 0;
    this.over = "";
  }
  /** What the agent looks at: five numbers. */
  look() {
    return [
      this.robotX,
      this.robotY,
      this.starX - this.robotX,
      this.starY - this.robotY,
      this.doorY - this.robotY,
    ];
  }
  /** One step: 0 left, 1 right, 2 down, 3 up. */
  step(direction) {
    const before = this.robotX;
    if (direction === 0) this.robotX -= 0.05;
    if (direction === 1) this.robotX += 0.05;
    if (direction === 2) this.robotY -= 0.05;
    if (direction === 3) this.robotY += 0.05;
    this.steps++;
    const crossed = before < 0 !== this.robotX < 0;
    const wall =
      crossed && Math.abs(this.robotY - this.doorY) > this.doorWidth / 2;
    const outside = Math.abs(this.robotX) > 1 || Math.abs(this.robotY) > 1;
    const far = Math.hypot(this.starX - this.robotX, this.starY - this.robotY);
    if (far < 0.1) this.over = "caught";
    else if (wall || outside) this.over = "crashed";
    else if (this.steps === 100) this.over = "late";
  }
}

/** The agent: give it five numbers, it gives a direction. */
async function loadAgent(bytes) {
  const { tanh, exp, expm1 } = Math;
  const env = { tanhf: tanh, expf: exp, expm1f: expm1 };
  const { instance } = await WebAssembly.instantiate(bytes, { env });
  const { memory, observation, act } = instance.exports;
  return (numbers) => {
    new Float32Array(memory.buffer, observation(), 5).set(numbers);
    return act();
  };
}

if (typeof module !== "undefined") module.exports = { Room, loadAgent };
