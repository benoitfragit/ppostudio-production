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
      "Revenir entre les bras de la tour",
      "Return between the arms of the tower",
    ),
  ],
  walker: ["Walker", t("Courir sans tomber", "Run without falling")],
  storm: [
    t("L’orage", "The storm"),
    t("Voler dans le noir en utilisant sa mémoire", "Fly in the dark using its memory"),
  ],
  apex: [
    "Apex",
    t("Finir le tour d’un circuit inconnu", "Finish a lap of an unknown track"),
  ],
  flappyteam: [
    t("Flappy en équipe", "Flappy team"),
    t("Faire voler deux oiseaux ensemble", "Make two birds fly together"),
    "flappy",
  ],
  starteam: [
    "Starteam",
    t("Coopérer pour atteindre l’étoile", "Cooperate to reach the star"),
  ],
  starbot: [
    "Starbot",
    t("Passer par la porte pour atteindre l’étoile", "Go through the door to reach the star"),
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
    t("Se placer sous la balle à temps", "Get under the ball in time"),
  ],
  cart: ["Cart", t("S’arrêter exactement sur le repère", "Stop exactly on the mark")],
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
  node(root, "h1", t("Modèles entraînés", "Trained models"));
  node(
    root,
    "p",
    t(
      "Choisissez un exemple, puis un point de sa courbe d’entraînement. La vidéo montre comment l’IA se comportait à ce moment-là.",
      "Choose an example, then a point on its training curve. The video shows how the AI behaved at that moment.",
    ),
    "intro",
  );
  const sections = node(root, "nav", "", "model-links");
  sections.setAttribute("aria-label", t("Sur cette page", "On this page"));
  link(sections, t("Performances CPU", "CPU performance"), "#timings");
  link(sections, t("Tester un agent exporté", "Test an exported agent"), "#export");
  link(sections, t("Entraîner dans votre programme", "Train inside your program"), "#hosted");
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
    // A phone shows the title of the column beside the value.
    values.forEach((value, i) => {
      node(row, "td", value.toLocaleString(lang)).dataset.title = titles[i + 1];
    });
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
    t("Durées d’entraînement sur un simple processeur", "Training times on an ordinary processor"),
    t(
      `Ces exemples ont été entraînés sans carte graphique. Dans un jeu à 60 images par seconde, une décision de l’IA occupe entre ${percent(Math.min(...share))} et ${percent(Math.max(...share))} du temps d’une image. La plus longue est celle de Convoyeur, qui analyse des images.`,
      `These examples were trained without a graphics card. In a game running at 60 frames per second, one decision of the AI takes between ${percent(Math.min(...share))} and ${percent(Math.max(...share))} of the time of a frame. The longest is that of Conveyor, which analyses images.`,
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
  node(part, "h3", t("Estimer la durée pour votre simulation", "Estimating the time for your simulation"));
  node(
    part,
    "p",
    t(
      `Si votre simulation est lente, c’est elle qui détermine la durée de l’entraînement. Pour l’estimer, divisez le nombre de pas nécessaires par le nombre de pas par seconde. Nous l’avons vérifié en ajoutant du calcul à chaque pas de l’exemple Cart. Sur cette machine, ${many} simulations en parallèle vont au moins ${gain} fois plus vite qu’une seule.`,
      `If your simulation is slow, it determines how long training takes. To estimate it, divide the number of steps needed by the number of steps per second. We checked this by adding computation to each step of the Cart example. On this machine, ${many} simulations in parallel run at least ${gain} times faster than one.`,
    ),
  );
  table(
    part,
    [
      t("Calcul ajouté à chaque pas", "Computation added to each step"),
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
      "Un programme qui calcule un pas par image affichée est limité à 60 pas par seconde. Pendant l’entraînement, laissez-le donc avancer sans attendre l’affichage.",
      "A program that computes one step per displayed frame is limited to 60 steps per second. During training, let it run without waiting for the display.",
    ),
  );
  const cpu = speed.processor && ", " + speed.processor;
  const machine = node(
    part,
    "p",
    t(
      `Ces mesures ont été faites avec PPOStudio ${speed.version} sous Linux, sur une machine partagée de GitHub : ${speed.cores} cœurs virtuels${cpu}. Elles varient légèrement d’une fois à l’autre. Le temps d’une décision est celui du fichier C exporté, sur un seul cœur. Les courbes, les vidéos et les durées en haut de la page viennent d’entraînements plus anciens, faits sur une autre machine. `,
      `These measurements were made with PPOStudio ${speed.version} on Linux, on a shared GitHub machine: ${speed.cores} virtual cores${cpu}. They vary slightly from one run to the next. The time of one decision is that of the exported C file, on a single core. The curves, videos and training times at the top of the page come from earlier training runs on another machine. `,
    ),
    "machine",
  );
  link(machine, t("Voir les mesures d’origine", "See the original measurements"), speed.run);
}

async function independent() {
  const part = section(
    "export",
    t("Essayer une IA exportée", "Try an exported AI"),
    t(
      "Ce petit jeu a été écrit pour cette page. Il utilise seulement le fichier C exporté, sans PPOStudio. Déplacez l’étoile ou la porte et regardez l’IA réagir.",
      "This small game was written for this page. It only uses the exported C file, without PPOStudio. Move the star or the door and watch the AI react.",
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
  node(words, "h3", t("Ajouter l’IA à votre programme", "Adding the AI to your program"));
  node(
    words,
    "p",
    t(
      "Il suffit d’ajouter agent.h à votre projet, sans rien installer. Le code n’alloue pas de mémoire. Sur cette page, il est compilé en WebAssembly pour fonctionner dans le navigateur.",
      "You only need to add agent.h to your project, with nothing to install. The code allocates no memory. On this page, it is compiled to WebAssembly to run in the browser.",
    ),
  );
  node(
    words,
    "div",
    t(
      "Nous avons rejoué les 256 parties de test avec ce fichier, sans PPOStudio. Chaque pas est identique.",
      "We replayed the 256 test games with this file, without PPOStudio. Every step is identical.",
    ),
    "proof",
  );
  misraNote(
    words,
    t(
      "Le code C des 14 modèles du site est contrôlé avec cppcheck selon les règles MISRA C:2012. Il ne s’en écarte que sur trois règles, pour des raisons expliquées ci-dessous.",
      "The C code of the 14 models on this site is checked with cppcheck against the MISRA C:2012 rules. It departs from only three of them, for the reasons explained below.",
    ),
  );
  const links = node(words, "div", "", "hop");
  link(links, "agent.h", "play/agent.h");
  link(links, "game.js", "play/game.js");
  link(links, t("Exporter votre IA", "Export your AI"), at("api", "#export"));
  codeBlock(
    pair,
    `/* gcc robot.c -o robot -lm */
#include <stdio.h>
#define POLICY_IMPLEMENTATION
#include "agent.h"

int main(void)
{
    static const char *const names[] = {"left", "right", "down", "up"};
    /* ${t("Vos valeurs, entre -1 et 1", "Your values, between -1 and 1")} */
    float robot_x = -0.8f, robot_y = 0.5f;
    float star_x = 0.6f, star_y = -0.5f, door_y = 0.1f;

    policy_state state;
    policy_reset(&state); /* ${t("au début de chaque épisode", "at the start of each episode")} */

    float seen[POLICY_OBSERVATION_SIZE] = {
        robot_x, robot_y,
        star_x - robot_x, star_y - robot_y,
        door_y - robot_y};
    float move[POLICY_ACTION_SIZE];
    if (policy_act(&state, seen, move) != POLICY_OK) return 1;
    printf("The robot goes %s\\n", names[(int)move[0]]);
    return 0;
}`,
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
      "Entraîner l’IA dans votre propre programme",
      "Train the AI inside your own program",
    ),
    t(
      "Votre programme conserve sa boucle principale. Il appelle Act pour obtenir l’action de l’IA, puis Learn pour lui transmettre le résultat.",
      "Your program keeps its main loop. It calls Act to get the action of the AI, then Learn to give it the result.",
    ),
  );
  let pair = node(hosted, "div", "", "pair turned stage");
  let words = node(pair, "div");
  let list = node(words, "ul", "", "ideas");
  for (const text of [
    t(
      "Vous ajoutez une bibliothèque C++ à votre programme, sans lancer d’autre logiciel.",
      "You add a C++ library to your program, without starting any other software.",
    ),
    t(
      "Studio peut s’y connecter pour afficher les courbes, mettre l’entraînement en pause et régler les récompenses.",
      "Studio can connect to it to show the curves, pause training and adjust the rewards.",
    ),
    t(
      "Après l’entraînement, l’IA continue de fonctionner dans la même boucle.",
      "After training, the AI keeps running in the same loop.",
    ),
  ])
    node(list, "li", text);
  let actions = node(words, "div", "", "actions");
  link(
    actions,
    t("Essayer avec l’exemple Catch", "Try it with the Catch example"),
    at("example", "&game=catch"),
    "outline",
  );
  link(
    actions,
    t("Voir la documentation du SDK", "See the SDK documentation"),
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
    t("Construire un réseau dans Studio", "Build a network in Studio"),
    t(
      "Ajoutez des blocs, reliez-les, puis lancez l’entraînement. L’éditeur vous signale ce qui manque.",
      "Add blocks, connect them, then start training. The editor tells you what is missing.",
    ),
  );
  pair = node(editor, "div", "", "pair stage");
  words = node(pair, "div");
  list = node(words, "ul", "", "ideas");
  for (const text of [
    t(
      "Les réseaux de ces exemples ont été construits dans l’éditeur, sans écrire de code.",
      "The networks of these examples were built in the editor, without writing code.",
    ),
    t(
      "Vous voyez l’IA jouer pendant qu’elle apprend, dans la même fenêtre.",
      "You see the AI play while it learns, in the same window.",
    ),
    t(
      "Vous pouvez revenir à n’importe quelle sauvegarde de l’entraînement.",
      "You can go back to any version saved during training.",
    ),
  ])
    node(list, "li", text);
  actions = node(words, "div", "", "actions");
  link(
    actions,
    t("Construire un réseau", "Build a network"),
    at("example", "&game=starteam#build"),
    "outline",
  );
  link(
    actions,
    t("Voir l’éditeur en vidéo", "See the editor on video"),
    at("studio"),
    "outline",
  );
  show(
    film(
      node(pair, "div", "", "film"),
      t("Construction d’un réseau dans Studio", "Building a network in Studio"),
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
