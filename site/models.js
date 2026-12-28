"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The trained models: films and learning curves, timings, an exported agent that plays, the two ways to train.
const root = document.querySelector("main");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Each game: its name, what it learned, and the film of the end of the training.
const games = {
  booster: [
    "Booster",
    t(
      "Revenir se faire rattraper par la tour",
      "Fly back and be caught by the tower",
    ),
  ],
  walker: ["Walker", t("Courir sans tomber", "Run without falling")],
  storm: [
    t("L’orage", "The storm"),
    t("Voler dans le noir, de mémoire", "Fly in the dark, from memory"),
  ],
  apex: [
    "Apex",
    t("Finir le tour d’un circuit inconnu", "Finish a lap of an unknown track"),
  ],
  flappyteam: [
    t("Flappy en équipe", "Flappy team"),
    t("Voler à deux", "Fly together"),
    "flappy",
  ],
  starteam: [
    "Starteam",
    t("S’entraider pour attraper l’étoile", "Work together to catch the star"),
  ],
  starbot: [
    "Starbot",
    t("Trouver la porte, puis l’étoile", "Find the door, then the star"),
  ],
  lander: ["Lander", t("Freiner juste avant le sol", "Brake just in time")],
  flappy: [
    "Flappy Bird",
    t("Passer entre les tuyaux", "Fly between the pipes"),
    "flappy1",
  ],
  pong: ["Pong", t("Renvoyer toutes les balles", "Return every ball")],
  catch: [
    "Catch",
    t("Arriver sous la balle à temps", "Be under the ball in time"),
  ],
  cart: ["Cart", t("S’arrêter pile sur la marque", "Stop right on the mark")],
};
const onScreen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (!isIntersecting) target.pause();
      else if (!calm) target.play().catch(() => {});
  },
  { threshold: 0.3 },
);
function film(parent, label) {
  const video = node(parent, "video");
  [video.width, video.height] = [960, 540];
  video.muted = video.loop = video.playsInline = true;
  video.preload = "none";
  video.controls = calm;
  video.setAttribute("aria-label", label);
  onScreen.observe(video);
  return video;
}
function show(video, name) {
  video.poster = name + ".jpg";
  video.src = name + (video.canPlayType("video/webm") ? ".webm" : ".mp4");
}
function section(id, title, text) {
  const part = node(root, "section", "", "topic");
  part.id = id;
  node(part, "h2", title);
  node(part, "p", text, "intro");
  return part;
}
const micro = (ns) =>
  (ns / 1000).toLocaleString(lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }) + "\u00a0µs";
const weight = (bytes) =>
  decimal(bytes / 1000, bytes < 10000 ? 1 : 0) + t("\u00a0Ko", "\u00a0kB");

function gallery(data, speed) {
  link(root, t("← Tous les exemples", "← All examples"), at("example"), "model-back");
  node(root, "h1", t("Modèles entraînés", "Trained models"));
  node(
    root,
    "p",
    t(
      "Choisissez un modèle, puis un point de sa courbe pour revoir le comportement de l’agent à cette étape.",
      "Select a model and a point on its learning curve to replay the agent’s behaviour at that stage.",
    ),
    "intro",
  );
  const sections = node(root, "nav", "", "model-links");
  sections.setAttribute("aria-label", t("Sur cette page", "On this page"));
  link(sections, t("Performances CPU", "CPU performance"), "#timings");
  link(sections, t("Tester un agent exporté", "Test an exported agent"), "#export");
  link(sections, "Hosted Trainer", "#hosted");
  const choice = node(root, "div", "", "games");
  const card = node(root, "div", "", "model");
  card.setAttribute("aria-live", "polite");
  function open(id) {
    const [name, goal, last = id] = games[id];
    const it = data[id];
    for (const b of choice.children)
      b.setAttribute("aria-pressed", String(b.value === id));
    const chosen = choice.querySelector("[aria-pressed=true]");
    choice.scrollLeft = chosen.offsetLeft - choice.offsetLeft - 30;
    card.replaceChildren();
    const left = node(card, "div");
    const video = film(left, name);
    const moments = node(left, "div", "", "moments");
    const facts = node(card, "div", "", "facts");
    const title = node(facts, "strong");
    node(title, "small", name);
    title.append(goal);
    const curve = learningCurve(facts, it, pick);
    it.marks.forEach(([seconds], i) => {
      const b = node(moments, "button");
      node(b, "b", curve.names[i]);
      node(
        b,
        "span",
        seconds < 0.1 ? decimal(seconds, 2) + "\u00a0s" : duration(seconds),
      );
      b.onclick = () => pick(i);
    });
    function pick(i) {
      [...moments.children].forEach((b, k) =>
        b.setAttribute("aria-pressed", String(k === i)),
      );
      curve.pick(i);
      show(
        video,
        i === it.marks.length - 1
          ? "replays/" + last
          : `moments/${id}-${"ab"[i]}`,
      );
      if (!calm) video.play().catch(() => {});
    }
    pick(it.marks.length - 1);
    link(
      facts,
      t("Consulter la fiche technique", "View project details"),
      at("example", "&game=" + id),
    );
    const list = node(card, "dl");
    for (const [label, value] of [
      [t("Entraînement", "Training"), duration(it.seconds)],
      [
        t("Pas d’entraînement", "Training steps"),
        it.steps.toLocaleString(lang),
      ],
      [t("Une décision", "One decision"), micro(speed[id].ns)],
      [t("IA exportée", "Exported AI"), weight(speed[id].bytes)],
    ]) {
      const cell = node(list, "div");
      node(cell, "dt", label);
      node(cell, "dd", value);
    }
  }
  for (const id in games) {
    const b = node(choice, "button", games[id][0]);
    b.value = id;
    b.onclick = () => {
      history.replaceState(null, "", "#" + id);
      window.dispatchEvent(new Event("modelchange"));
      open(id);
    };
  }
  const asked = location.hash.slice(1);
  open(Object.hasOwn(games, asked) ? asked : "booster");
}

// A table whose first column names the row.
function table(parent, titles, lines) {
  const box = node(parent, "div", "", "timings");
  box.tabIndex = 0;
  const grid = node(box, "table");
  const head = node(node(grid, "thead"), "tr");
  for (const title of titles) node(head, "th", title).scope = "col";
  const body = node(grid, "tbody");
  for (const [name, ...values] of lines) {
    const row = node(body, "tr");
    node(row, "th", name).scope = "row";
    for (const value of values) node(row, "td", value.toLocaleString(lang));
  }
}
// Two significant digits: another run on the same kind of machine changes the others.
const round = (value) => Number(value.toPrecision(2));

function timings(speed) {
  // The time of a frame at 60 frames per second that one decision takes.
  const share = Object.values(speed.examples).map(
    ({ ns }) => (100 * ns) / (1e9 / 60),
  );
  const percent = (value) =>
    round(value).toLocaleString(lang, { maximumSignificantDigits: 1 }) +
    t("\u00a0%", "%");
  const part = section(
    "timings",
    t("Un processeur suffit", "A CPU is enough"),
    t(
      `Pas de carte graphique. À 60 images par seconde, une décision prend de ${percent(Math.min(...share))} à ${percent(Math.max(...share))} du temps d’une image. La plus longue est celle de Convoyeur, une IA qui regarde des images.`,
      `No graphics card. At 60 frames per second, one decision takes from ${percent(Math.min(...share))} to ${percent(Math.max(...share))} of the time of a frame. The longest is that of Conveyor, an AI that looks at pictures.`,
    ),
  );
  // The examples that are not among the games above.
  const others = {
    conveyor: [t("Convoyeur", "Conveyor")],
    tanks: [t("Quatre cuves", "Four tanks")],
  };
  table(
    part,
    [
      t("Exemple", "Example"),
      t("Entraînement", "Training"),
      t("Une décision", "One decision"),
      t("IA exportée", "Exported AI"),
      t("Pas d’entraînement", "Training steps"),
      t("Pas par seconde", "Steps per second"),
    ],
    [...Object.keys(games), ...Object.keys(others)]
      .filter((id) => id in speed.examples)
      .map((id) => {
        const it = speed.examples[id];
        return [
          (games[id] ?? others[id])[0],
          duration(it.seconds),
          micro(it.ns),
          weight(it.bytes),
          it.steps,
          round(it.steps / it.seconds),
        ];
      }),
  );
  const many = speed.slow.find((it) => it.environments > 1).environments;
  const slow = (milliseconds, environments) =>
    speed.slow.find(
      (it) =>
        it.milliseconds === milliseconds && it.environments === environments,
    ).per_second;
  const loads = [...new Set(speed.slow.map((it) => it.milliseconds))];
  const gain = decimal(
    Math.floor(
      10 *
        Math.min(...loads.map((added) => slow(added, many) / slow(added, 1))),
    ) / 10,
    1,
  );
  node(part, "h3", t("Et avec ma simulation ?", "And with my simulation?"));
  node(
    part,
    "p",
    t(
      `Si votre simulation est lente, c’est elle qui fixe la durée : le nombre de pas ÷ les pas par seconde. Pour le montrer, nous avons ajouté du calcul à chaque pas de Cart. Sur cette machine, ${many} simulations côte à côte vont au moins ${gain} fois plus vite qu’une seule.`,
      `If your simulation is slow, it sets the duration: the number of steps ÷ the steps per second. To show it, we added computation to each step of Cart. On this machine, ${many} simulations side by side go at least ${gain} times faster than one.`,
    ),
  );
  table(
    part,
    [
      t("Calcul ajouté par pas", "Computation added per step"),
      t("1 simulation", "1 simulation"),
      t(`${many} simulations`, `${many} simulations`),
      t(
        `Un million de pas, avec ${many} (calculé)`,
        `One million steps, with ${many} (calculated)`,
      ),
    ],
    loads.map((added) => [
      added + "\u00a0ms",
      ...[1, many].map(
        (count) =>
          round(slow(added, count)).toLocaleString(lang) +
          t("\u00a0pas/s", "\u00a0steps/s"),
      ),
      duration(round(1e6 / slow(added, many))),
    ]),
  );
  node(
    part,
    "p",
    t(
      "Un programme qui fait un pas par image reste bloqué à 60 pas par seconde : pour l’entraînement, laissez-le avancer sans attendre l’affichage.",
      "A program that makes one step per frame stays at 60 steps per second: for the training, let it run without waiting for the display.",
    ),
  );
  const cpu = speed.processor && ", " + speed.processor;
  const machine = node(
    part,
    "p",
    t(
      `Mesuré par une machine partagée de GitHub, où les temps changent un peu d’une fois à l’autre, avec PPOStudio ${speed.version} sous Linux : ${speed.cores} cœurs virtuels${cpu}. Une décision : le fichier C exporté, sur un seul cœur. Les courbes, les vidéos et les durées du haut viennent d’entraînements plus anciens, sur une autre machine. `,
      `Measured by a shared machine of GitHub, where times change a little from one run to the next, with PPOStudio ${speed.version} on Linux: ${speed.cores} virtual cores${cpu}. One decision: the exported C file, on a single core. The curves, films and training times above come from older trainings, on another machine. `,
    ),
    "machine",
  );
  link(machine, t("Voir la mesure", "See the measure"), speed.run);
}

async function independent() {
  const part = section(
    "export",
    t("Cette IA joue sans PPOStudio", "This AI plays without PPOStudio"),
    t(
      "Voici un autre jeu, écrit pour cette page. Il ne contient que le fichier C exporté. Déplacez l’étoile ou la porte : l’IA réagit.",
      "Here is another game, written for this page. All it holds is the exported C file. Move the star or the door: the AI reacts.",
    ),
  );
  const box = node(part, "div", "", "film arcade");
  const canvas = node(box, "canvas");
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  canvas.setAttribute(
    "aria-label",
    t(
      "Le jeu. Flèches : déplacer l’étoile. Majuscule et flèches : déplacer la porte.",
      "The game. Arrow keys: move the star. Shift and arrow keys: move the door.",
    ),
  );
  const bar = node(box, "div", "", "keys");
  const score = node(bar, "span");
  const speed = node(bar, "span");
  const pair = node(part, "div", "", "pair topic");
  const words = node(pair, "div");
  node(words, "h3", t("Un fichier, un appel", "One file, one call"));
  node(
    words,
    "p",
    t(
      "Ajoutez agent.h à votre projet. Rien à installer, aucune mémoire allouée. Ici, il est compilé en WebAssembly pour le navigateur.",
      "Add agent.h to your project. Nothing to install, no memory allocated. Here it is compiled to WebAssembly for the browser.",
    ),
  );
  node(
    words,
    "div",
    t(
      "✓ Les 256 parties de l’examen, rejouées ici sans PPOStudio, sont identiques pas à pas.",
      "✓ The 256 games of the exam, played again here without PPOStudio, are identical step by step.",
    ),
    "proof",
  );
  misraNote(
    words,
    t(
      "Le fichier C des 14 modèles de ce site est contrôlé selon MISRA C:2012 avec cppcheck : aucun autre écart que les trois assumés.",
      "The C file of the 14 models of this site is checked against MISRA C:2012 with cppcheck: no deviation other than the three accepted ones.",
    ),
  );
  const links = node(words, "div", "", "hop");
  link(links, "agent.h", "play/agent.h");
  link(links, "game.js", "play/game.js");
  link(links, t("Exporter la vôtre", "Export yours"), at("api", "#export"));
  codeBlock(
    pair,
    `#define POLICY_IMPLEMENTATION
#include "agent.h"

policy_state state;
policy_reset(&state); // ${t("au début de chaque épisode", "at the start of each episode")}

float seen[5] = {robot_x, robot_y,
                 star_x - robot_x,
                 star_y - robot_y,
                 door_y - robot_y};
float move[1];
policy_act(&state, seen, move);`,
    "robot.c",
    lang === "fr",
  );
  const act = await loadAgent(
    await (await fetch("play/agent.wasm", { cache: "no-cache" })).arrayBuffer(),
  );
  // How long a decision takes on the computer of the visitor.
  const count = 3000;
  for (let i = 0; i < count; i++) act([-0.5, 0, 1, 0.3, 0.1]);
  const start = performance.now();
  for (let i = 0; i < count; i++) act([-0.5, 0, 1, i / count, 0.1]);
  const ns = ((performance.now() - start) * 1e6) / count;
  speed.append(
    t("Une décision sur votre appareil : ", "One decision on your device: "),
  );
  node(speed, "b", micro(ns));
  let caught = 0;
  let played = 0;
  const tell = () => {
    score.textContent = t("Étoiles attrapées : ", "Stars caught: ");
    node(score, "b", `${caught} / ${played}`);
  };
  tell();
  openRoom(canvas, act, (over) => {
    played++;
    caught += over === "caught";
    tell();
  });
}

async function training() {
  const hosted = section(
    "hosted",
    t(
      "Hosted Trainer : l’IA apprend dans votre programme",
      "Hosted Trainer: the AI learns inside your program",
    ),
    t(
      "Il garde sa boucle, son moteur et son rythme. Act choisit, Learn apprend.",
      "It keeps its loop, its engine and its pace. Act chooses, Learn learns.",
    ),
  );
  let pair = node(hosted, "div", "", "pair turned stage");
  let words = node(pair, "div");
  let list = node(words, "ul", "", "ideas");
  for (const text of [
    t(
      "Une bibliothèque C++ à lier, pas de second programme.",
      "A C++ library to link, no second program.",
    ),
    t(
      "Studio s’y branche : courbes en direct, pause, poids des récompenses.",
      "Studio connects to it: live curves, pause, reward weights.",
    ),
    t(
      "Une fois entraînée, l’IA continue d’agir dans la même boucle.",
      "Once trained, the AI keeps acting in the same loop.",
    ),
  ])
    node(list, "li", text);
  let actions = node(words, "div", "", "actions");
  link(
    actions,
    t("L’essayer avec Catch", "Try it with Catch"),
    at("example", "&game=catch"),
    "outline",
  );
  link(
    actions,
    t("Les appels du SDK", "The SDK calls"),
    at("api", "#agent"),
    "outline",
  );
  const files = await kitFiles("catch", "examples/");
  codeBlock(
    pair,
    excerpt(
      files["main.cpp"],
      "agent.Act(game.Look()",
      "StepEnd::Running, game.Look()",
    ),
    "main.cpp",
    lang === "fr",
  );

  const editor = section(
    "editor",
    t("Construire le réseau dans le Studio", "Build the network in Studio"),
    t(
      "Ajoutez des blocs, reliez-les, lancez l’entraînement. L’éditeur vous dit ce qui manque.",
      "Add blocks, wire them, start the training. The editor tells you what is missing.",
    ),
  );
  pair = node(editor, "div", "", "pair stage");
  words = node(pair, "div");
  list = node(words, "ul", "", "ideas");
  for (const text of [
    t(
      "Les réseaux de ces exemples y ont été dessinés, sans une ligne de code.",
      "The networks of these examples were drawn in it, without a line of code.",
    ),
    t(
      "Regardez l’IA agir pendant qu’elle apprend, dans la même fenêtre.",
      "Watch the AI act while it learns, in the same window.",
    ),
    t(
      "Revenez à n’importe quel moment de l’entraînement.",
      "Go back to any moment of the training.",
    ),
  ])
    node(list, "li", text);
  actions = node(words, "div", "", "actions");
  link(
    actions,
    t("Dessiner un réseau", "Draw a network"),
    at("example", "&game=starteam#build"),
    "outline",
  );
  link(
    actions,
    t("L’éditeur en images", "The editor in motion"),
    at("studio"),
    "outline",
  );
  show(
    film(
      node(pair, "div", "", "film"),
      t("Un réseau dessiné dans Studio", "A network drawn in Studio"),
    ),
    "replays/net-starteam",
  );
}

(async () => {
  const [data, speed] = await Promise.all(
    ["models.json", "speed.json"].map(async (name) =>
      (await fetch(name, { cache: "no-cache" })).json(),
    ),
  );
  root.replaceChildren();
  gallery(data, speed.examples);
  timings(speed);
  await independent();
  await training();
  // The sections did not exist when the browser looked for the one of the address.
  if (!Object.hasOwn(games, location.hash.slice(1)))
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  root.dataset.state = "ready";
})();
