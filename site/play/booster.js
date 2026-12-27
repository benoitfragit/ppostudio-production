"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The booster, live: three pilots of one training, or the visitor. The rules are in booster-flight.js, the picture in
// booster-scene.js. The page brings t and node.

/** How the visitor flies: a key asks for a lean, and the booster holds it. Then the commands are those of the AI. */
function handSteer(flight, side) {
  const error = flight.tiltRate + clamp(1.35 * (flight.tilt - 10 * side), -31, 31);
  return error > 4 ? 0 : error < -4 ? 2 : 1;
}

/** The arms forgive the visitor more than they forgive the AI: four times as far, three times as fast. */
function forgive(flight) {
  const { side, sideSpeed, speed, tilt } = flight;
  const good = Math.abs(side) <= 6 && Math.abs(sideSpeed) <= 4.5 && Math.abs(speed) <= 7.5 && Math.abs(tilt) <= 14;
  if (flight.over === "crashed" && flight.height <= 0 && good) flight.over = "caught";
}

/** The flight is over but not caught: the body goes on falling. True when it touches the ground. */
function fallOn(flight, dt) {
  flight.speed -= booster.gravity * dt;
  flight.height += flight.speed * dt;
  flight.side += flight.sideSpeed * dt;
  flight.tilt += flight.tiltRate * dt;
  flight.thrust *= Math.exp(-5 * dt);
  const lean = (flight.tilt * Math.PI) / 180;
  const reach = 34 * Math.abs(Math.cos(lean)) + 4.5 * Math.abs(Math.sin(lean));
  return flight.height - 23 - reach < -78;
}

async function boosterDemo(parent) {
  const box = node(parent, "section", "", "sky");
  box.setAttribute("aria-label", t("La simulation, en direct", "The simulation, live"));
  const view = node(box, "div", "", "sky-view");
  const canvas = node(view, "canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    t(
      "Un booster descend vers une tour, au bord de la mer",
      "A booster comes down towards a tower by the sea",
    ),
  );
  const data = node(view, "dl", "", "sky-data");
  const shown = {};
  for (const [id, name] of [
    ["height", t("Hauteur", "Height")],
    ["speed", t("Vitesse", "Speed")],
    ["side", t("Écart", "Off centre")],
  ]) {
    node(data, "dt", name);
    shown[id] = node(data, "dd");
  }
  const gauge = (name, shade) => {
    const bar = node(node(data, "dt", name), "i");
    bar.style.setProperty("--shade", shade);
    data.lastChild.style.marginBottom = "12px";
    return bar;
  };
  const motor = gauge(t("Moteur", "Motor"), "#ff9a5c");
  const fuel = gauge(t("Carburant", "Fuel"), "#fff");
  const word = node(view, "div", "", "sky-word");
  word.setAttribute("role", "status");
  const keys = node(view, "div", "", "sky-keys");
  keys.hidden = true;
  const bar = node(box, "div", "", "sky-bar");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const failed = () => {
    // No WebGL, or no network: the film of the same flight.
    data.remove();
    canvas.remove();
    bar.replaceChildren();
    const film = node(view, "video");
    Object.assign(film, { muted: true, loop: true, playsInline: true, controls: true, autoplay: !calm, src: "replays/booster.mp4", poster: "replays/booster.jpg" });
    node(
      bar,
      "p",
      t(
        "Votre navigateur n’a pas pu ouvrir la scène 3D. Voici le film du même vol.",
        "Your browser could not open the 3D scene. Here is a film of the same flight.",
      ),
    );
  };

  const names = {
    start: t("Avant l’entraînement", "Before training"),
    early: t("Après 1 seconde", "After 1 second"),
    best: t("Entraînée", "Trained"),
    you: t("À vous de piloter", "Your turn to fly"),
  };
  const about = {
    start: t(
      "Son réseau est tiré au hasard. Elle appuie sur les commandes sans savoir ce qu’elles font.",
      "Its network is random. It presses the controls without knowing what they do.",
    ),
    early: t(
      "20 mises à jour. Elle sait se poser quand elle part juste au-dessus des bras, mais n’a jamais vu une chute entière.",
      "20 updates. It can finish when it starts just above the arms, but has never seen a whole fall.",
    ),
    best: t(
      "Le même réseau, dix secondes plus tard. Chaque vol part d’un autre endroit, avec un vent qu’elle ne voit pas.",
      "The same network, ten seconds later. Each flight starts elsewhere, with a wind that it does not see.",
    ),
    you: t(
      "Flèches gauche et droite pour pencher, flèche du haut ou espace pour le moteur. Arrivez entre les bras, presque à l’arrêt : ils sont plus indulgents avec vous qu’avec elle.",
      "Left and right arrows to lean, up arrow or space for the motor. Reach the arms almost at a stop: they are kinder to you than to the AI.",
    ),
  };
  let scene, pilots;
  try {
    const load = async (name) => {
      const answer = await fetch(`play/booster-${name}.wasm`, { cache: "no-cache" });
      if (!answer.ok) throw Error(name);
      return loadBooster(await answer.arrayBuffer());
    };
    const [start, early, best] = await Promise.all(["start", "early", "best"].map(load));
    pilots = { start, early, best };
    scene = new BoosterScene(canvas, { calm });
  } catch {
    failed();
    return box;
  }
  canvas.addEventListener("webglcontextlost", failed, { once: true });

  let mode = "best";
  let flight, command, slices, owed, ended, wrecked;
  let paused = calm;
  let visible = false;
  let last = 0;
  const held = { left: false, right: false, motor: false };
  const tally = { start: [0, 0], early: [0, 0], best: [0, 0], you: [0, 0] };

  function restart() {
    flight = new Flight();
    if (mode === "you") {
      flight.height = between(590, 630); // The long fall leaves nothing to do.
      flight.side *= 0.6;
    }
    command = [0, 1];
    slices = owed = ended = 0;
    wrecked = false;
    word.replaceChildren();
    scene.reset();
  }
  const buttons = {};
  for (const [id, name] of Object.entries(names)) {
    buttons[id] = node(bar, "button", name, id === "you" ? "sky-you" : "");
    buttons[id].type = "button";
    buttons[id].onclick = () => {
      mode = id;
      paused = false;
      restart();
      tell();
      if (id === "you") view.scrollIntoView({ block: "nearest" });
    };
  }
  const pause = node(bar, "button", "", "sky-pause");
  pause.type = "button";
  pause.onclick = () => {
    paused = !paused;
    tell();
  };
  const line = node(bar, "p");
  for (const [id, sign, name] of [
    ["left", "◀", t("Pencher à gauche", "Lean left")],
    ["right", "▶", t("Pencher à droite", "Lean right")],
    ["motor", t("Moteur", "Motor"), t("Moteur", "Motor")],
  ]) {
    const key = node(keys, "button", sign);
    key.type = "button";
    key.setAttribute("aria-label", name);
    const press = (down) => (event) => {
      event.preventDefault();
      held[id] = down;
      key.classList.toggle("held", down);
    };
    key.onpointerdown = press(true);
    key.onpointerup = key.onpointercancel = key.onpointerleave = press(false);
    key.oncontextmenu = (event) => event.preventDefault();
  }
  const board = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "motor", " ": "motor" };
  const typed = (down) => (event) => {
    const key = board[event.key];
    if (!key || mode !== "you" || !visible || paused || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === " " && event.target.closest?.("a, summary, input, textarea")) return;
    event.preventDefault();
    if (down && !event.repeat && ended > 1.2) restart();
    held[key] = down;
  };
  addEventListener("keydown", typed(true));
  addEventListener("keyup", typed(false));
  addEventListener("blur", () => Object.keys(held).forEach((key) => (held[key] = false)));

  function tell() {
    for (const [id, button] of Object.entries(buttons)) button.setAttribute("aria-pressed", String(id === mode));
    pause.textContent = paused ? t("Reprendre", "Resume") : t("Pause", "Pause");
    keys.hidden = mode !== "you";
    const [caught, all] = tally[mode];
    const score = all ? " " + t(`Attrapé ${caught} fois sur ${all}.`, `Caught ${caught} out of ${all}.`) : "";
    line.textContent = about[mode] + score;
  }
  function over() {
    const caught = flight.over === "caught";
    tally[mode][0] += caught;
    tally[mode][1]++;
    word.textContent = caught
      ? t("Attrapé !", "Caught!")
      : { tower: t("Dans la tour", "Into the tower"), lost: t("Hors de portée", "Out of reach") }[flight.over] || t("Manqué", "Missed");
    const [off, speed] = [Math.abs(flight.side), Math.hypot(flight.speed, flight.sideSpeed)];
    if (flight.height <= 0) {
      const number = (x) => x.toLocaleString(lang, { maximumFractionDigits: 1 });
      node(
        word,
        "small",
        t(`À ${number(off)} m du centre, à ${number(speed)} m/s`, `${number(off)} m off centre, at ${number(speed)} m/s`),
      );
    }
    if (mode === "you") node(word, "small", t("Une touche pour recommencer", "Any control to try again"));
    if (flight.over === "tower") {
      scene.explode(flight.side, flight.height - 40);
      wrecked = true;
    }
    tell();
  }
  /** Moves the flight by dt seconds, one slice of 0.02 s after the other. */
  function move(dt) {
    if (flight.over) {
      ended += dt;
      if (flight.over !== "caught" && !wrecked && fallOn(flight, dt)) {
        scene.explode(flight.side);
        wrecked = true;
      }
      const again = mode === "you" && ended > 1.2 && Object.values(held).some(Boolean);
      if (again || (mode !== "you" && ended > (flight.over === "caught" ? 5 : 4.5))) restart();
      return;
    }
    owed += dt;
    while (owed >= booster.slice && !flight.over) {
      owed -= booster.slice;
      if (mode === "you") command = [held.motor ? 2 : 0, handSteer(flight, held.right - held.left)];
      else if (slices % 10 === 0) command = pilots[mode](flight.look());
      flight.advance(...command);
      slices++;
      if (slices % 10 === 0 || flight.height <= 0) flight.judge();
      if (mode === "you") forgive(flight);
      if (flight.over) over();
    }
  }
  function numbers() {
    shown.height.textContent = Math.max(0, Math.round(flight.height)) + " m";
    shown.speed.textContent = Math.round(Math.abs(flight.over ? 0 : flight.speed)) + " m/s";
    shown.side.textContent = Math.abs(flight.side).toFixed(0) + " m";
    motor.style.setProperty("--part", flight.over ? 0 : Math.min(1, flight.thrust / 1.9).toFixed(3));
    fuel.style.setProperty("--part", (flight.fuel / booster.tank).toFixed(3));
  }
  // A slow machine gets a softer picture rather than a slow one.
  let [slow, seen] = [0, 0];
  function frame(now) {
    if (!visible || document.hidden) {
      last = 0;
      return;
    }
    requestAnimationFrame(frame);
    const gap = last ? (now - last) / 1000 : 0.016;
    last = now;
    if (paused && box.classList.contains("ready")) return;
    slow += gap;
    if (++seen === 45) {
      if (slow / seen > 0.028 && scene.sharp > 0.6) {
        scene.sharp = Math.max(0.6, scene.sharp * 0.75);
        scene.resize();
      }
      slow = seen = 0;
    }
    const dt = Math.min(gap, 0.05) * (mode === "you" ? 0.8 : 1);
    if (!paused) move(dt);
    // Between two slices, the picture is a little ahead of the rules: no jerk.
    const rest = flight.over ? 0 : owed;
    const at = Object.assign({}, flight, {
      side: flight.side + rest * flight.sideSpeed,
      height: flight.over ? flight.height : Math.max(0, flight.height + rest * flight.speed),
      tilt: flight.tilt + rest * flight.tiltRate,
    });
    scene.draw(at, dt, now / 1000);
    numbers();
    box.classList.add("ready");
  }
  new ResizeObserver(() => {
    scene.resize();
    if (box.classList.contains("ready") && paused) scene.gl.render(scene.scene, scene.camera);
  }).observe(canvas);
  const wake = () => {
    if (visible && !document.hidden && !last) requestAnimationFrame(frame);
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(view);
  document.addEventListener("visibilitychange", wake);
  restart();
  tell();
  return box;
}
