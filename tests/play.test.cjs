// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The small game of site/play/ must play the 256 games recorded by ppokit-run eval, move for move.
// starbot-games.json: for each game, how it starts, then the moves of the agent.
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { Room, loadAgent } = require("../site/play/game.js");

(async () => {
  const act = await loadAgent(
    fs.readFileSync(path.join(__dirname, "../site/play/agent.wasm")),
  );
  const games = require("./starbot-games.json");
  let caught = 0;
  for (const [start, moves] of games) {
    const room = new Room(start);
    let played = "";
    while (!room.over) {
      const move = act(room.look());
      played += move;
      room.step(move);
    }
    assert.strictEqual(played, moves);
    caught += room.over === "caught";
  }
  assert.strictEqual(games.length, 256);
  assert.strictEqual(caught, 254);
  console.log("256 games identical to the recorded ones");
})();
