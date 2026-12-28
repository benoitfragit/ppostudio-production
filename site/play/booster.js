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
  box.setAttribute("aria-label", t("Simulation en direct", "Live simulation"));
  const view = node(box, "div", "", "sky-view");
  const canvas = node(view, "canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    t(
      "Un booster descend vers une tour au bord de la mer",
      "A booster descends towards a tower by the sea",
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
        "Votre navigateur ne peut pas afficher la scène en 3D. Voici une vidéo du même vol.",
        "Your browser cannot display the 3D scene. Here is a video of the same flight.",
      ),
    );
  };

  const names = {
    start: t("Avant l’entraînement", "Before training"),
    early: t("Après 1 seconde", "After 1 second"),
    best: t("Après l’entraînement", "After training"),
    you: t("Piloter vous-même", "Fly it yourself"),
  };
  const about = {
    start: t(
      "Avant l’entraînement, le réseau contient des valeurs aléatoires et l’IA agit au hasard.",
      "Before training, the network holds random values and the AI acts at random.",
    ),
    early: t(
      "Après 20 mises à jour, l’IA sait s’arrêter quand elle part juste au-dessus des bras. Elle n’a pas encore appris à gérer une chute complète.",
      "After 20 updates, the AI can stop when it starts just above the arms. It has not yet learned to handle a complete fall.",
    ),
    best: t(
      "Voici le même réseau après dix secondes d’entraînement supplémentaires. Le point de départ et le vent changent à chaque vol, et l’IA ne connaît pas la force du vent.",
      "This is the same network after ten more seconds of training. The starting point and the wind change in every flight, and the AI does not know how strong the wind is.",
    ),
    you: t(
      "Utilisez les flèches gauche et droite pour incliner le booster, et la flèche du haut ou la barre d’espace pour allumer le moteur. Arrivez presque à l’arrêt entre les bras. Les conditions de réussite sont plus souples pour vous que pour l’IA.",
      "Use the left and right arrows to tilt the booster, and the up arrow or the space bar to fire the engine. Arrive between the arms almost at a stop. The conditions for success are looser for you than for the AI.",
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
    release();
    tell();
  };
  // Every control goes back up: a pause or another window hides the moment when a key is released.
  function release() {
    for (const id of Object.keys(held)) held[id] = false;
    for (const key of keys.querySelectorAll(".held")) key.classList.remove("held");
  }
  const line = node(bar, "p");
  for (const [id, sign, name] of [
    ["left", "◀", t("Incliner à gauche", "Tilt left")],
    ["right", "▶", t("Incliner à droite", "Tilt right")],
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
    if (key && !down) held[key] = false;
    if (!key || mode !== "you" || !visible || paused || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === " " && event.target.closest?.("a, summary, input, textarea")) return;
    event.preventDefault();
    if (down && !event.repeat && ended > 1.2) restart();
    held[key] = down;
  };
  addEventListener("keydown", typed(true));
  addEventListener("keyup", typed(false));
  addEventListener("blur", release);

  function tell() {
    for (const [id, button] of Object.entries(buttons)) button.setAttribute("aria-pressed", String(id === mode));
    pause.textContent = paused ? t("Reprendre", "Resume") : t("Pause", "Pause");
    keys.hidden = mode !== "you";
    const [caught, all] = tally[mode];
    const score = all ? " " + t(`Booster rattrapé ${caught} fois sur ${all}.`, `Booster caught ${caught} times out of ${all}.`) : "";
    line.textContent = about[mode] + score;
  }
  function over() {
    const caught = flight.over === "caught";
    tally[mode][0] += caught;
    tally[mode][1]++;
    word.textContent = caught
      ? t("Booster rattrapé !", "Booster caught!")
      : { tower: t("Collision avec la tour", "Collision with the tower"), lost: t("Booster hors de portée", "Booster out of reach") }[flight.over] || t("Booster manqué", "Booster missed");
    const [off, speed] = [Math.abs(flight.side), Math.hypot(flight.speed, flight.sideSpeed)];
    if (flight.height <= 0) {
      const number = (x) => x.toLocaleString(lang, { maximumFractionDigits: 1 });
      node(
        word,
        "small",
        t(`À ${number(off)} m du centre, à ${number(speed)} m/s`, `${number(off)} m off centre, at ${number(speed)} m/s`),
      );
    }
    if (mode === "you") node(word, "small", t("Appuyez sur une commande pour recommencer", "Press any control to try again"));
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
