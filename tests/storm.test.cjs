// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The storm of site/play/ must fly 64 games recorded by ppokit-run eval, move for move, and its memory must be what
// the page says. storm-games.json: for each game, its twelve gaps, then the moves of the pilot. 8 of them are crashes.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const play = path.join(__dirname, "../site/play");
const { Flight, loadPilot, remembered } = require(path.join(play, "storm.js"));
const games = require("./storm-games.json");
const weights = JSON.parse(fs.readFileSync(path.join(play, "storm-read.json")));

/** One whole flight. change(flight, memory) is called after each step. */
async function fly(name, gaps, change = () => {}) {
  const pilot = await loadPilot(fs.readFileSync(path.join(play, name)));
  const flight = new Flight(gaps);
  let moves = "";
  while (!flight.over) {
    const move = pilot.steer(flight.look());
    moves += move;
    flight.step(move);
    change(flight, pilot.memory);
  }
  return { flight, moves };
}

(async () => {
  let arrived = 0;
  let error = 0;
  let readings = 0;
  for (const [gaps, moves] of games) {
    const { flight, moves: played } = await fly(
      "storm-lstm.wasm",
      gaps,
      (now, memory) => {
        for (const { wall, gap } of remembered(now, memory, weights)) {
          error += Math.abs(gap - gaps[wall]);
          readings++;
        }
      },
    );
    assert.strictEqual(played, moves);
    arrived += flight.over === "arrived";
  }
  assert.strictEqual(games.length, 64);
  assert.strictEqual(arrived, 56);
  assert.ok(error / readings < 0.06, `reading error ${error / readings}`);

  let without = 0;
  let erased = 0;
  for (const [gaps] of games) {
    without += (await fly("storm-dense.wasm", gaps)).flight.passed;
    erased += (
      await fly("storm-lstm.wasm", gaps, (flight, memory) => {
        if (flight.steps === 19) memory.fill(0);
      })
    ).flight.passed;
  }
  assert.ok(without / games.length < 2, `${without} walls without the LSTM`);
  assert.ok(erased / games.length < 5, `${erased} walls, memory erased`);
  console.log(
    "64 flights identical to the recorded ones; without a memory, they end",
  );
})();
