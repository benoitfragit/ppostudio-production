"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The plates of the example and the AI that reads them. Plate draws like synthetic.hpp of the SDK; the network is the C
// file exported by ppokit-run, compiled (plates.wasm). Neither uses PPOStudio here.

const plate = { width: 320, height: 104, letters: 3, symbols: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" };
// The pen paths on an 8 by 8 grid: "x y" pairs, a space between two points, a slash between two strokes.
const paths =
  "08 40 88/16 76,00 08 68 87 85 64 04/00 60 81 83 64,81 60 20 01 07 28 68 87,00 08 58 86 82 50 00,80 00 08 88/04 64,80 00 08/04 64,81 60 20 01 07 28 68 87 84 54,00 08/80 88/04 84,20 60/40 48/28 68,06 07 28 68 87 80,00 08/80 05/33 88,00 08 88,08 00 44 80 88,08 00 88 80,20 01 07 28 68 87 81 60 20,08 00 60 81 83 64 04,20 01 07 28 68 87 81 60 20/46 98,08 00 60 81 83 64 04/44 88,81 60 20 01 03 24 64 85 87 68 28 07,00 80/40 48,00 07 28 68 87 80,00 48 80,00 08 45 88 80,00 88/80 08,00 44 80/44 48,00 80 08 88,30 11 02 06 17 38 58 77 86 82 71 50 30,11 50 58,01 20 60 81 83 07 08 88,01 20 60 81 83 64 34/64 85 87 68 28 07,68 60 05 06 86,80 00 04 64 85 87 68 28 07,81 60 20 01 07 28 68 87 85 64 04,00 80 81 28,24 03 01 20 60 81 83 64 24 05 07 28 68 87 85 64,07 28 68 87 81 60 20 01 03 24 84"
    .split(",")
    .map((symbol) => symbol.split("/").map((stroke) => stroke.split(" ").map((p) => [+p[0], +p[1]])));

/** A round nib follows the segment, both ends included. Divisions are those of C: towards zero. */
function stroke(pixels, [ax, ay], [bx, by], radius) {
  const [dx, dy] = [bx - ax, by - ay];
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= steps; i++) {
    const x = ax + Math.trunc((dx * i) / steps);
    const y = ay + Math.trunc((dy * i) / steps);
    for (let v = -radius; v <= radius; v++)
      for (let u = -radius; u <= radius; u++)
        if (u * u + v * v <= radius * radius) pixels[(y + v) * plate.width + x + u] = 255;
  }
}
function printSymbol(pixels, symbol, x, y, width, height, radius) {
  for (const line of paths[symbol]) {
    const at = line.map(([u, v]) => [x + Math.trunc(((u - 4) * width) / 8), y + Math.trunc(((v - 4) * height) / 8)]);
    for (let i = 1; i < at.length; i++) stroke(pixels, at[i - 1], at[i], radius);
  }
}
const roll = (count) => Math.floor(Math.random() * count);
/** Three letters and four digits, at random. */
const randomText = () =>
  Array.from({ length: 7 }, (_, i) => plate.symbols[i < plate.letters ? roll(26) : 26 + roll(10)]).join("");
/** The small variations of the print: they change from one plate to the next. */
const randomPrint = () => ({
  shift: roll(5) - 2,
  y: 61 + roll(7),
  width: 20 + 2 * roll(3),
  height: 40 + 2 * roll(4),
  radius: 3 + roll(2),
  jitter: Array.from({ length: 7 }, () => roll(3) - 1),
});
/** The picture of a plate: 320 x 104 grey levels, white ink on black. */
function drawPlate(text, { shift, y, width, height, radius, jitter }) {
  const pixels = new Uint8ClampedArray(plate.width * plate.height);
  for (const x of [4, 315]) stroke(pixels, [x, 5], [x, 98], 1);
  for (const v of [5, 98]) stroke(pixels, [4, v], [315, v], 1);
  for (const x of [32, 287]) stroke(pixels, [x, 19], [x, 19], 4);
  [..."BRASIL"].forEach((c, i) => printSymbol(pixels, plate.symbols.indexOf(c), 130 + 12 * i, 19, 8, 14, 1));
  stroke(pixels, [136 + shift, y], [144 + shift, y], 3);
  [32, 72, 112, 168, 208, 248, 288].forEach((x, i) => {
    const symbol = plate.symbols.indexOf(text[i]);
    if (symbol >= 0) printSymbol(pixels, symbol, x + shift + jitter[i], y, width, height, radius);
  });
  return pixels;
}

/** The exported AI: a picture in, the seven characters out with how sure it is, and what each layer computed. */
async function loadReader(bytes) {
  const { tanh, exp, expm1, log } = Math;
  const { instance } = await WebAssembly.instantiate(bytes, {
    env: { tanhf: tanh, expf: exp, expm1f: expm1, logf: log },
  });
  const c = instance.exports;
  const size = plate.width * plate.height;
  return (pixels) => {
    const seen = new Float32Array(c.memory.buffer, c.observation(), size);
    for (let i = 0; i < size; i++) seen[i] = pixels[i] / 255;
    if (c.act() !== 0) throw Error("plates.wasm");
    const kept = new Float32Array(c.memory.buffer, c.kept(), 63200 + 29952 + 6688 + 118);
    const layers = [
      { count: 8, width: 158, height: 50, values: kept.subarray(0, 63200) },
      { count: 16, width: 78, height: 24, values: kept.subarray(63200, 93152) },
      { count: 16, width: 38, height: 11, values: kept.subarray(93152, 99840) },
    ];
    let at = 99840;
    const characters = [];
    for (let i = 0; i < 7; i++) {
      const [from, count] = i < plate.letters ? [0, 26] : [26, 10];
      const scores = [...kept.subarray(at, at + count)];
      at += count;
      const top = Math.max(...scores);
      const parts = scores.map((s) => Math.exp(s - top));
      const sum = parts.reduce((a, b) => a + b);
      const ranked = parts.map((p, k) => [plate.symbols[from + k], p / sum]).sort((a, b) => b[1] - a[1]);
      characters.push({ symbol: ranked[0][0], sure: ranked[0][1], second: ranked[1][0], other: ranked[1][1] });
    }
    return { characters, layers, text: characters.map((one) => one.symbol).join("") };
  };
}

if (typeof module !== "undefined") module.exports = { drawPlate, randomText, randomPrint, loadReader };
