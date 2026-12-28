"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The storm, playable: the pilot with its LSTM, the pilot without, or the visitor. It does not use PPOStudio: only the
// C files of the two trained pilots, compiled (storm-lstm.wasm, storm-dense.wasm), and what storm-read.json reads in
// the memory. The page brings t and node.

const storm = {
  walls: 12,
  wallsPerFlash: 3,
  stepsPerWall: 6,
  halfGap: 0.25,
};

/** The rules of environment.cpp. */
class Flight {
  constructor(
    gaps = Array.from({ length: storm.walls }, () => Math.random() * 1.4 - 0.7),
  ) {
    this.gaps = gaps;
    this.place = this.speed = 0;
    this.steps = this.passed = 0;
    this.over = "";
  }
  get light() {
    return this.steps % (storm.wallsPerFlash * storm.stepsPerWall) === 0;
  }
  /** What the pilot sees: seven numbers. The last four are zero in the dark. */
  look() {
    const wall = Math.floor(this.steps / storm.stepsPerWall);
    const step = this.steps % storm.stepsPerWall;
    return [
      this.place,
      this.speed * 4,
      1 - step / storm.stepsPerWall,
      ...(this.light
        ? [1, ...this.gaps.slice(wall, wall + storm.wallsPerFlash)]
        : [0, 0, 0, 0]),
    ];
  }
  /** One step: 0 left, 1 straight ahead, 2 right. */
  step(direction) {
    this.speed = 0.6 * this.speed + 0.11 * (direction - 1);
    this.place = Math.min(1, Math.max(-1, this.place + this.speed));
    const wall = Math.floor(this.steps / storm.stepsPerWall);
    this.steps++;
    if (this.steps % storm.stepsPerWall) return;
    if (Math.abs(this.place - this.gaps[wall]) > storm.halfGap)
      this.over = "crashed";
    else if (++this.passed === storm.walls) this.over = "arrived";
  }
}

/** A trained pilot. memory is its own: 64 numbers with an LSTM, none without. */
async function loadPilot(bytes) {
  const { tanh, exp, expm1 } = Math;
  const env = { tanhf: tanh, expf: exp, expm1f: expm1 };
  const { instance } = await WebAssembly.instantiate(bytes, { env });
  const c = instance.exports;
  return {
    memory: new Float32Array(c.memory.buffer, c.state(), c.memory_size()),
    steer(seen) {
      new Float32Array(c.memory.buffer, c.observation(), 7).set(seen);
      return c.act();
    },
  };
}

/** Where the pilot remembers the gaps still ahead: a weighted sum of its memory for each wall. */
function remembered(flight, memory, weights) {
  if (!flight.steps || !memory.length) return [];
  const { stepsPerWall, wallsPerFlash } = storm;
  const last = flight.steps - 1;
  const wall = Math.floor(last / stepsPerWall);
  const done = wall % wallsPerFlash;
  return weights.slice(0, wallsPerFlash - done).map((row, ahead) => ({
    wall: wall + ahead,
    gap: memory.reduce((sum, value, i) => sum + value * row[i], row[64]),
  }));
}

/** Draws a flight. Perspective: what is far away is small and close to the horizon. */
class StormPicture {
  /** calm: no rain and no shaking, for those who asked for less motion. */
  constructor(canvas, calm = false) {
    this.calm = calm;
    this.ctx = canvas.getContext("2d");
    this.canvas = canvas;
    this.rain = Array.from({ length: calm ? 0 : 70 }, () => [
      Math.random(),
      Math.random(),
      0.5 + Math.random(),
    ]);
    this.strike();
  }
  /** A new lightning bolt. */
  strike() {
    let x = 0.25 + Math.random() * 0.5;
    this.bolt = [[x, 0]];
    for (let i = 1; i <= 12; i++) {
      x += (Math.random() - 0.5) * 0.09;
      this.bolt.push([x, i / 12]);
    }
  }
  at(x, height, distance) {
    const scale = this.unit / (0.95 + 1.7 * Math.max(distance, -0.25));
    return [
      this.middle + (x - this.camera) * scale,
      this.horizon + (0.7 - height) * scale,
    ];
  }
  line(points, colour, alpha, width = 2.2) {
    const { ctx } = this;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    for (const [w, a] of [
      [width * 5, 0.13],
      [width * 2.4, 0.22],
      [width, 1],
    ]) {
      ctx.globalAlpha = alpha * a;
      ctx.lineWidth = w * this.pen;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  panel(points, colour, alpha) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  /**
   * scene: gaps, place, speed, travelled (in walls), light (1 at the flash, then fading), end ("", "crashed",
   * "arrived"), since (seconds since the end), hidden (the walls in the dark show no gap), recalled ([{wall, gap}]).
   */
  draw(scene, now) {
    const { ctx, canvas } = this;
    const { width, height } = canvas;
    this.pen = height / 540;
    this.unit = Math.min(width / 2, height / 1.3);
    this.horizon = height * 0.33;
    this.camera = 0.75 * scene.place;
    const crashed = scene.end === "crashed";
    const shake =
      crashed && !this.calm ? 14 * this.pen * Math.exp(-6 * scene.since) : 0;
    this.middle = width / 2 + shake * Math.sin(now / 11);
    const { light } = scene;

    ctx.globalCompositeOperation = "source-over";
    const sky = ctx.createLinearGradient(0, 0, 0, this.horizon);
    sky.addColorStop(0, "#05070d");
    sky.addColorStop(1, "#1b2142");
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, this.horizon);
    ctx.globalCompositeOperation = "lighter";
    const flash = ctx.createLinearGradient(0, 0, 0, this.horizon);
    flash.addColorStop(0, "#2b3275");
    flash.addColorStop(1, "#93a0ff");
    ctx.globalAlpha = light;
    ctx.fillStyle = flash;
    ctx.fillRect(0, 0, width, this.horizon);
    ctx.globalAlpha = 0.16 * light;
    ctx.fillRect(0, this.horizon, width, height);
    ctx.globalAlpha = 1;
    if (light > 0.25)
      this.line(
        this.bolt.map(([x, y]) => [x * width, y * this.horizon]),
        "#eef1ff",
        Math.min(1, light * 1.2),
        2.6,
      );

    const floor = 0.22 + 0.5 * light;
    for (let i = -4; i <= 4; i++)
      this.line(
        [this.at(0.3 * i, 0, -0.25), this.at(0.3 * i, 0, 6)],
        "#7b4dff",
        floor,
        1.4,
      );
    for (let i = 23; i >= 0; i--) {
      const far = 0.25 * i - (scene.travelled % 0.25);
      this.line(
        [this.at(-1.2, 0, far), this.at(1.2, 0, far)],
        "#7b4dff",
        floor * Math.max(0, 1 - far / 6),
        1.4,
      );
    }
    for (let wall = storm.walls - 1; wall >= 0; wall--) {
      const far = wall + 1 - scene.travelled;
      if (far > -0.12 && far < 5) this.wall(scene, wall, far);
    }
    if (crashed) this.explosion(scene);
    else this.ship(scene, now);

    // The rain, in front of everything.
    ctx.strokeStyle = "#9fb8ff";
    ctx.lineWidth = this.pen;
    ctx.globalAlpha = 0.16 + 0.3 * light;
    ctx.beginPath();
    for (const [x, y, speed] of this.rain) {
      const top = ((y + (now / 420) * speed) % 1.1) * height;
      ctx.moveTo(x * width, top);
      ctx.lineTo(x * width - 5 * this.pen, top + 26 * this.pen * speed);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  wall(scene, wall, far) {
    const fade = Math.min(1, Math.max(0, 1.3 - far / 4));
    const group = Math.floor(scene.travelled / storm.wallsPerFlash);
    const shown = wall < (group + 1) * storm.wallsPerFlash;
    const lit = shown ? scene.light : 0;
    const gap = scene.gaps[wall];
    if (scene.hidden) {
      const dark = fade * 0.3 * (1 - lit);
      this.line(
        [this.at(-1.2, 0.5, far), this.at(1.2, 0.5, far)],
        "#58c7ff",
        dark,
      );
    }
    const body = fade * ((scene.hidden ? 0 : 0.13) + 0.6 * lit);
    const edge = fade * ((scene.hidden ? 0 : 0.3) + 0.7 * lit);
    if (edge > 0.01)
      for (const side of [-1, 1]) {
        const inner = gap + storm.halfGap * side;
        const [a, b, c, d] = [
          this.at(inner, 0, far),
          this.at(inner, 0.5, far),
          this.at(1.2 * side, 0.5, far),
          this.at(1.2 * side, 0, far),
        ];
        this.panel([a, b, c, d], "#2c6bff", body);
        this.line([a, b, c], "#58c7ff", edge);
      }
    const recall = scene.recalled?.find((one) => one.wall === wall);
    if (recall) {
      const [left, right] = [
        recall.gap - storm.halfGap,
        recall.gap + storm.halfGap,
      ];
      const door = [
        this.at(left, 0, far),
        this.at(left, 0.5, far),
        this.at(right, 0.5, far),
        this.at(right, 0, far),
      ];
      this.panel(door, "#5cf2b8", 0.16 * fade);
      this.line([...door, door[0]], "#5cf2b8", fade, 2.4);
    }
  }
  ship({ place, speed }, now) {
    const tilt = Math.min(0.12, Math.max(-0.12, speed * 0.7));
    const nose = this.at(place + speed * 0.5, 0.12, 0.12);
    const tail = this.at(place, 0.17, -0.08);
    const left = this.at(place - 0.15, 0.1 + tilt, -0.1);
    const right = this.at(place + 0.15, 0.1 - tilt, -0.1);
    const { ctx } = this;
    const [x, y] = [tail[0], tail[1] + 0.06 * this.unit];
    const size = (0.13 + 0.02 * Math.sin(now / 16)) * this.unit;
    const fire = ctx.createRadialGradient(x, y, 0, x, y, size);
    fire.addColorStop(0, "#fff1c9");
    fire.addColorStop(0.3, "#ff9d42");
    fire.addColorStop(1, "#ff5a2000");
    ctx.fillStyle = fire;
    ctx.fillRect(x - size, y - size, 2 * size, 2 * size);
    ctx.globalCompositeOperation = "source-over";
    this.panel([nose, left, tail], "#dce8ff", 1);
    this.panel([nose, right, tail], "#8ea6d4", 1);
    ctx.globalCompositeOperation = "lighter";
    this.line([left, nose, right], "#5cf2b8", 0.9);
  }
  explosion({ place, since }) {
    const { ctx } = this;
    const [x, y] = this.at(place, 0.15, 0);
    const size = this.unit * (0.12 + 0.9 * (1 - Math.exp(-3 * since)));
    const alpha = Math.max(0, 1 - since / 1.2);
    const blast = ctx.createRadialGradient(x, y, 0, x, y, size);
    blast.addColorStop(0, "#fff3d0");
    blast.addColorStop(0.35, "#ff8a3d");
    blast.addColorStop(1, "#ff2a1a00");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = blast;
    ctx.fillRect(x - size, y - size, 2 * size, 2 * size);
    for (let i = 0; i < 40; i++) {
      const angle = 2.4 * i;
      const reach = size * (0.5 + 0.12 * (i % 8));
      ctx.fillStyle = i % 2 ? "#ffc65c" : "#ff5a4f";
      ctx.beginPath();
      ctx.arc(
        x + reach * Math.cos(angle),
        y + reach * Math.sin(angle) * 0.8,
        0.013 * this.unit * (1 + (i % 3)),
        0,
        7,
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** The demo, with its buttons, at the end of parent. */
async function stormDemo(parent) {
  const box = node(parent, "div", "", "storm");
  const modes = node(box, "div", "", "storm-modes");
  const view = node(box, "div", "", "storm-view");
  const canvas = node(view, "canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    t(
      "Un vaisseau vole dans un canyon, la nuit",
      "A ship flies through a canyon at night",
    ),
  );
  [canvas.width, canvas.height] = [960, 540];
  const score = node(view, "b", "", "storm-score");
  const word = node(view, "strong", "", "storm-word");
  const keys = node(view, "div", "", "storm-keys");
  const cells = node(box, "div", "", "storm-cells");
  const tools = node(box, "div", "", "storm-tools");
  const status = node(box, "p", "", "storm-status");
  status.setAttribute("role", "status");
  status.textContent = t("Chargement de l’IA…", "Loading the AI…");
  const get = async (name, kind) => {
    const answer = await fetch("play/" + name, { cache: "no-cache" });
    if (!answer.ok) throw Error(name);
    return answer[kind]();
  };
  let pilots, weights;
  try {
    const [lstm, dense, read] = await Promise.all([
      get("storm-lstm.wasm", "arrayBuffer").then(loadPilot),
      get("storm-dense.wasm", "arrayBuffer").then(loadPilot),
      get("storm-read.json", "json"),
    ]);
    pilots = { lstm, dense };
    weights = read;
  } catch {
    box.replaceChildren(status);
    status.textContent = t(
      "L’IA n’a pas pu être chargée. ",
      "The AI could not be loaded. ",
    );
    const again = node(status, "button", t("Réessayer", "Try again"));
    again.type = "button";
    again.onclick = () => {
      const next = box.nextSibling;
      box.remove();
      stormDemo(parent).then((fresh) => parent.insertBefore(fresh, next));
    };
    return box;
  }

  let mode = "lstm";
  let show = true;
  let flight, before, stepped, ended, struck, erased;
  // The visitor: the keys held down, and a short press that must count for one step.
  let held = [];
  let tapped = null;
  let started = false;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = calm;
  const tally = { lstm: [0, 0], dense: [0, 0], you: [0, 0] };
  const picture = new StormPicture(canvas, calm);
  const pace = () => (mode === "you" ? 150 : 100); // milliseconds for one step
  const rest = 1500;

  const names = {
    lstm: t("Avec mémoire (LSTM)", "With memory (LSTM)"),
    dense: t("Sans mémoire", "Without memory"),
    you: t("Piloter vous-même", "Fly it yourself"),
  };
  const buttons = {};
  for (const [id, name] of Object.entries(names)) {
    buttons[id] = node(modes, "button", name);
    buttons[id].type = "button";
    buttons[id].onclick = () => {
      mode = id;
      paused = false;
      restart(performance.now());
    };
  }
  const pause = node(modes, "button", "", "storm-pause");
  pause.type = "button";
  pause.onclick = () => {
    paused = !paused;
    tell();
  };
  const erase = node(
    tools,
    "button",
    t("Effacer sa mémoire", "Erase its memory"),
  );
  const reveal = node(tools, "button");
  erase.type = reveal.type = "button";
  erase.onclick = () => {
    if (flight.over) return;
    pilots.lstm.memory.fill(0);
    erased = flight.steps;
    paintCells();
    tell();
  };
  reveal.onclick = () => {
    show = !show;
    tell();
  };
  const dots = Array.from({ length: 64 }, () => node(cells, "i"));
  cells.setAttribute("role", "img");
  cells.setAttribute(
    "aria-label",
    t(
      "Les 64 nombres de la mémoire du LSTM",
      "The 64 numbers in the memory of the LSTM",
    ),
  );
  for (const [direction, sign] of [
    [0, "◀"],
    [2, "▶"],
  ]) {
    const key = node(keys, "button", sign);
    key.type = "button";
    key.setAttribute(
      "aria-label",
      direction ? t("Droite", "Right") : t("Gauche", "Left"),
    );
    key.onpointerdown = (event) => {
      event.preventDefault();
      press(direction);
    };
    key.onpointerup =
      key.onpointerleave =
      key.onpointercancel =
        () => release(direction);
    // The keyboard and screen readers send a click without a pointer.
    key.onclick = (event) => {
      if (event.detail) return;
      press(direction);
      release(direction);
    };
    key.oncontextmenu = (event) => event.preventDefault();
  }
  function press(direction) {
    if (!held.includes(direction)) held.push(direction);
    tapped = direction;
    paused = false;
    started = true;
    tell();
  }
  function release(direction) {
    held = held.filter((one) => one !== direction);
  }
  const arrows = { ArrowLeft: 0, ArrowRight: 2 };
  const life = new AbortController();
  addEventListener(
    "keydown",
    (event) => {
      if (mode !== "you" || !visible || !(event.key in arrows)) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (event.target.closest?.("input, select, textarea, video, dialog"))
        return;
      event.preventDefault();
      if (!event.repeat) press(arrows[event.key]);
    },
    { signal: life.signal },
  );
  addEventListener(
    "keyup",
    (event) => {
      if (event.key in arrows) release(arrows[event.key]);
    },
    { signal: life.signal },
  );
  addEventListener("blur", () => (held = []), { signal: life.signal });

  function restart(now) {
    flight = new Flight();
    before = { place: 0, speed: 0, steps: 0 };
    stepped = struck = now;
    ended = 0;
    erased = -1;
    tapped = null;
    started = mode !== "you";
    picture.strike();
    for (const { memory } of Object.values(pilots)) memory.fill(0);
    paintCells();
    tell();
  }
  function paintCells() {
    const { memory } = pilots.lstm;
    dots.forEach((dot, i) => {
      const value = Math.tanh(1.5 * memory[i]);
      dot.style.background = `rgb(${value < 0 ? "255 138 61" : "92 242 184"} / ${0.08 + 0.92 * Math.abs(value)})`;
    });
  }
  function tell() {
    box.dataset.mode = mode;
    for (const id in buttons)
      buttons[id].setAttribute("aria-pressed", String(id === mode));
    pause.textContent = paused ? "▶" : "❚❚";
    pause.setAttribute(
      "aria-label",
      paused ? t("Lire", "Play") : t("Mettre en pause", "Pause"),
    );
    reveal.textContent = show
      ? t("Masquer les passages mémorisés", "Hide the remembered gaps")
      : t("Afficher les passages mémorisés", "Show the remembered gaps");
    erase.disabled = Boolean(flight.over) || erased >= 0;
    word.className = "storm-word " + flight.over;
    word.textContent =
      flight.over === "crashed"
        ? t("Collision !", "Collision!")
        : flight.over === "arrived"
          ? t("Arrivé !", "Arrived!")
          : !started
            ? t("◀ ou ▶ pour partir", "◀ or ▶ to start")
            : "";
    const [arrived, games] = tally[mode];
    const text = {
      lstm:
        erased >= 0
          ? t(
              "La mémoire est effacée. L’IA ne connaît plus les passages jusqu’au prochain éclair.",
              "The memory is erased. The AI no longer knows where the gaps are until the next flash.",
            )
          : show
            ? t(
                "Les cadres verts montrent les passages que l’IA a mémorisés.",
                "The green frames show the gaps the AI has remembered.",
              )
            : t(
                "L’IA vole dans le noir grâce à sa mémoire.",
                "The AI flies in the dark using its memory.",
              ),
      dense: t(
        "Cette IA a suivi le même entraînement, mais sans mémoire. Dans le noir, elle ne sait plus où aller.",
        "This AI had the same training, but no memory. In the dark, it no longer knows where to go.",
      ),
      you: t(
        "Vous voyez la même chose que l’IA : les passages apparaissent seulement pendant l’éclair.",
        "You see what the AI sees: the gaps only appear during the flash.",
      ),
    }[mode];
    status.textContent =
      text +
      (games
        ? t(
            ` Trajets complets : ${arrived} sur ${games}.`,
            ` Complete flights: ${arrived} of ${games}.`,
          )
        : "");
  }
  function advance(now) {
    before = { place: flight.place, speed: flight.speed, steps: flight.steps };
    if (flight.light) {
      struck = now;
      picture.strike();
      if (erased >= 0) {
        erased = -1;
        tell();
      }
    }
    flight.step(
      mode === "you"
        ? (tapped ?? held.at(-1) ?? 1)
        : pilots[mode].steer(flight.look()),
    );
    tapped = null;
    if (mode === "lstm") paintCells();
    if (flight.over) {
      ended = now + pace();
      tally[mode][1]++;
      tally[mode][0] += flight.over === "arrived";
      tell();
    }
  }
  let visible = false;
  let previous = 0;
  function frame(now) {
    if (!box.isConnected) return;
    if (!visible) return;
    requestAnimationFrame(frame);
    // A pause, or a page that slept, does not play its lost time.
    const passed = now - previous;
    previous = now;
    if (paused || passed > 500) {
      stepped += passed;
      struck += passed;
      ended += passed;
    }
    if (flight.over && now - ended > rest) {
      restart(now);
    }
    if (!started) stepped = struck = now;
    else if (!flight.over && now - stepped >= pace()) {
      stepped = Math.max(stepped + pace(), now - pace());
      advance(now);
    }
    const part = Math.min(1, Math.max(0, (now - stepped) / pace()));
    const mix = (key) => before[key] + (flight[key] - before[key]) * part;
    const fade = calm ? 0.45 : 1; // no bright flash for those who asked for less motion
    picture.draw(
      {
        gaps: flight.gaps,
        place: mix("place"),
        speed: mix("speed"),
        travelled: mix("steps") / storm.stepsPerWall,
        light: fade * Math.exp((-4 * (now - struck)) / 1000),
        end: flight.over && now >= ended ? flight.over : "",
        since: Math.max(0, now - ended) / 1000,
        hidden: mode === "you",
        recalled:
          mode === "lstm" && show && erased < 0
            ? remembered(flight, pilots.lstm.memory, weights)
            : [],
      },
      now,
    );
    score.textContent =
      t("Murs ", "Walls ") + flight.passed + " / " + storm.walls;
  }
  restart(performance.now());
  const watch = new IntersectionObserver((entries) => {
    const now = entries.at(-1).isIntersecting;
    if (!box.isConnected) {
      life.abort();
      watch.disconnect();
    } else if (now && !visible) {
      previous = performance.now();
      requestAnimationFrame(frame);
    }
    visible = now;
  });
  watch.observe(canvas);
  return box;
}

if (typeof module !== "undefined")
  module.exports = { Flight, loadPilot, remembered, storm };
