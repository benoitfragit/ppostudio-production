"use strict";
const lang = (
  new URLSearchParams(location.search).get("lang") || navigator.language
).startsWith("fr")
  ? "fr"
  : "en";
document.documentElement.lang = lang;
// French sets a space that never breaks inside its quotes and before : ; ! ?
const t = (fr, en) =>
  lang === "fr"
    ? fr.replace(/« /g, "«\u00a0").replace(/ ([»:;!?%])/g, "\u00a0$1")
    : en;
const at = (page, hash = "") => page + ".html?lang=" + lang + hash;
const pages = {
  start: {
    title: t("Entraîner une raquette avec Pong", "Train a Pong paddle"),
    intro: t(
      "Ouvrez la démo fournie avec Studio et regardez la raquette avant et après 150 mises à jour. Vous pourrez ensuite créer votre propre projet.",
      "Open the demo included with Studio and watch the paddle before and after 150 updates. You can then create your own project.",
    ),
    parts: [
      {
        name: t("Sans code", "No code"),
        title: t("Lancer la démo", "Run the demo"),
        scenes: [
          {
            id: "open",
            title: t("Ouvrir le Studio", "Open Studio"),
            text: t(
              "PPOStudio n’a pas de programme d’installation. Décompressez l’archive, puis lancez Studio.",
              "PPOStudio has no installer. Extract the archive, then start Studio.",
            ),
            list: [
              t(
                "Windows : bin\\ppokit-studio.exe",
                "Windows: bin\\ppokit-studio.exe",
              ),
              t("Linux : bin/ppokit-studio", "Linux: bin/ppokit-studio"),
              t(
                "Cliquez sur « Watch an AI learn Pong ».",
                "Click “Watch an AI learn Pong”.",
              ),
            ],
            film: "studio-demo",
            link: [t("Télécharger", "Download"), at("downloads")],
          },
          {
            id: "pong",
            title: t("Comparer les échanges", "Compare rallies"),
            text: t(
              "Au début, la raquette n’a rien appris et manque la balle. Après 150 mises à jour, elle renvoie toutes les balles.",
              "At first, the paddle has learned nothing and misses the ball. After 150 updates, it returns every ball.",
            ),
            film: "scratch-pong",
            link: [
              t("Suivre le tutoriel", "Follow the tutorial"),
              at("learn", "#lesson/pong"),
            ],
          },
        ],
      },
      {
        name: t("Avec un peu de code", "With some code"),
        title: t("Créer votre propre projet", "Create your own project"),
        intro: t(
          "Dans ce tutoriel, un robot doit passer par une porte pour atteindre une étoile. Il ne connaît pas les règles et les découvre en jouant.",
          "In this tutorial, a robot must go through a door to reach a star. It does not know the rules and discovers them by playing.",
        ),
        scenes: [
          {
            id: "code",
            title: t("Programmer le jeu", "Program the game"),
            text: t(
              "Le jeu tient en une centaine de lignes de C++. Le tutoriel les explique une partie après l’autre :",
              "The game takes about a hundred lines of C++. The tutorial explains them part by part:",
            ),
            list: [
              t("les informations que le robot reçoit ;", "the information the robot receives;"),
              t("les actions qu’il peut choisir ;", "the actions it can choose;"),
              t("le calcul de la récompense.", "how the reward is computed."),
            ],
            film: "scratch-code",
            link: [
              t("Suivre le tutoriel", "Follow the complete tutorial"),
              lang === "fr"
                ? at("learn", "#lesson/starbot")
                : at("manual", "&page=tutorials/from-scratch"),
            ],
          },
          {
            id: "network",
            title: t("Construire le réseau", "Build the network"),
            text: t(
              "Placez les blocs et reliez-les à la souris. Studio vous signale ce qui manque.",
              "Place the blocks and connect them with the mouse. Studio tells you what is missing.",
            ),
            film: "studio-network",
          },
          {
            id: "train",
            title: t("Lancer l’entraînement", "Start training"),
            text: t(
              "Cliquez sur « Train » et suivez la courbe pendant que le robot joue. L’entraînement dure une dizaine de secondes.",
              "Click “Train” and follow the curve while the robot plays. Training takes about ten seconds.",
            ),
            film: "studio-train",
          },
          {
            id: "result",
            title: t("Vérifier le résultat", "Check the result"),
            text: t(
              "Avant l’entraînement, le robot heurte le mur. Ensuite, il passe par la porte et atteint l’étoile.",
              "Before training, the robot hits the wall. Afterwards, it goes through the door and reaches the star.",
            ),
            film: "scratch-result",
            link: [
              t("Suivre le tutoriel", "Follow the complete tutorial"),
              lang === "fr"
                ? at("learn", "#lesson/starbot")
                : at("manual", "&page=tutorials/from-scratch"),
            ],
          },
        ],
      },
      {
        name: t("Pour continuer", "Next steps"),
        title: t("D’autres projets à essayer", "More projects to try"),
        scenes: [
          {
            id: "team",
            title: t(
              "Faire coopérer deux robots",
              "Make two robots cooperate",
            ),
            text: t(
              "Un robot maintient la porte ouverte pendant que l’autre va chercher l’étoile.",
              "One robot holds the door open while the other goes for the star.",
            ),
            film: "scratch-team",
            link: [
              t("Suivre le tutoriel", "Follow the tutorial"),
              at("learn", "#lesson/starteam"),
            ],
          },
          {
            id: "python",
            title: t("Utiliser un jeu Python", "Use a Python game"),
            text: t(
              "Vous entraînez une IA sur Flappy Bird depuis Studio, sans modifier le jeu.",
              "You train an AI on Flappy Bird from Studio, without changing the game.",
            ),
            film: "scratch-flappy",
            link: [
              t("Suivre le tutoriel", "Follow the tutorial"),
              at("learn", "#lesson/flappy"),
            ],
          },
        ],
      },
    ],
    next: {
      title: t("Suivre le tutoriel complet", "Follow the complete tutorial"),
      text: t(
        "Il détaille toutes les étapes du projet, avec le code complet et les commandes pour Windows et Linux.",
        "It covers every step of the project, with the full code and the commands for Windows and Linux.",
      ),
      links: [
        [
          t("Créer le robot, pas à pas", "Build the robot, step by step"),
          lang === "fr"
            ? at("learn", "#lesson/starbot")
            : at("manual", "&page=tutorials/from-scratch"),
        ],
        [t("Découvrir l’éditeur", "Discover the editor"), at("studio")],
        [t("Démos avancées", "Advanced demos"), at("index", "#advanced")],
      ],
    },
  },
  studio: {
    title: t("L’éditeur PPOStudio", "The PPOStudio editor"),
    intro: t(
      "Cette page présente l’éditeur en vidéo, de la description du problème jusqu’à l’évaluation de l’IA entraînée.",
      "This page shows the editor on video, from describing the problem to evaluating the trained AI.",
    ),
    parts: [
      {
        name: t("Préparer", "Prepare"),
        title: t("Décrire le problème", "Describe the problem"),
        scenes: [
          {
            id: "new",
            title: t("Créer un projet", "Create a project"),
            text: t(
              "Choisissez un modèle de projet, donnez-lui un nom, puis cliquez sur « Create ».",
              "Choose a project template, give it a name, then click “Create”.",
            ),
            film: "studio-new",
          },
          {
            id: "task",
            title: t("Régler les récompenses", "Set the rewards"),
            text: t(
              "La page « Environment » présente les observations de l’IA, ses actions et ses récompenses.",
              "The “Environment” page shows the observations, actions and rewards of the AI.",
            ),
            list: [
              t(
                "Si vous modifiez le poids d’une récompense, le changement s’applique au prochain entraînement.",
                "If you change the weight of a reward, the change applies to the next training run.",
              ),
            ],
            film: "studio-task",
          },
          {
            id: "network",
            title: t("Dessiner le réseau", "Draw the network"),
            text: t(
              "Cliquez sur « + Add block » pour choisir un bloc, puis reliez sa sortie à l’entrée d’un autre.",
              "Click “+ Add block” to choose a block, then connect its output to the input of another.",
            ),
            list: [
              t(
                "Studio indique en bas de la fenêtre ce qui manque encore.",
                "Studio shows at the bottom of the window what is still missing.",
              ),
            ],
            link: [
              t("Voir les réseaux des exemples", "See the networks of the examples"),
              at("example", "&game=pong#build"),
            ],
            film: "studio-network",
          },
          {
            id: "curriculum",
            title: t("Augmenter la difficulté", "Raise the difficulty"),
            text: t(
              "Dans « Curriculum », la porte est d’abord large. Elle rétrécit quand l’IA réussit.",
              "In “Curriculum”, the door starts wide. It gets narrower when the AI succeeds.",
            ),
            film: "studio-curriculum",
          },
        ],
      },
      {
        name: t("Entraîner", "Train"),
        title: t("Suivre l’entraînement", "Monitor training"),
        scenes: [
          {
            id: "settings",
            title: t("Régler l’entraînement", "Tune the training"),
            text: t(
              "Cinq réglages suffisent pour commencer. Cliquez sur « ? » pour lire l’explication de chacun.",
              "Five settings are enough to start. Click “?” to read what each one does.",
            ),
            film: "studio-settings",
          },
          {
            id: "train",
            title: t("Lancer l’entraînement et le suivre", "Start training and follow it"),
            text: t(
              "Cliquez sur « Train » pour démarrer. La courbe, le diagnostic et l’image du jeu se mettent à jour en même temps.",
              "Click “Train” to start. The curve, the diagnosis and the view of the game update together.",
            ),
            list: [
              t(
                "Les boutons « Pause » et « Stop » se trouvent en haut à droite.",
                "The “Pause” and “Stop” buttons are at the top right.",
              ),
            ],
            film: "studio-train",
          },
        ],
      },
      {
        name: t("Comprendre", "Understand"),
        title: t("Analyser les résultats", "Analyse results"),
        scenes: [
          {
            id: "evaluation",
            title: t("Évaluer l’IA", "Evaluate the AI"),
            text: t(
              "Le bouton « Evaluate » lance une série d’essais, 64 dans cet exemple, et compare le score obtenu à votre objectif.",
              "The “Evaluate” button runs a series of trials, 64 in this example, and compares the score with your goal.",
            ),
            film: "studio-evaluation",
          },
          {
            id: "play",
            title: t("Regarder l’IA jouer", "Watch the AI play"),
            text: t(
              "Le bouton « Play » ouvre le meilleur modèle dans une fenêtre séparée.",
              "The “Play” button opens the best model in a separate window.",
            ),
            film: "studio-play",
          },
          {
            id: "timemachine",
            title: t("Revenir à une sauvegarde", "Go back to a saved version"),
            text: t(
              "Dans « Training », ouvrez « Time machine » et cliquez sur « Build timeline ».",
              "In “Training”, open “Time machine” and click “Build timeline”.",
            ),
            list: [
              t(
                "Déplacez le curseur jusqu’au moment souhaité, puis cliquez sur « Play ».",
                "Move the slider to the moment you want, then click “Play”.",
              ),
            ],
            film: "studio-timemachine",
          },
          {
            id: "xray",
            title: t("Comprendre une décision", "Understand a decision"),
            text: t(
              "Dans la fenêtre ouverte par « Time machine », appuyez sur la touche X. Vous verrez les observations de l’IA et la probabilité de chaque action.",
              "In the window opened by “Time machine”, press the X key. You will see the observations of the AI and the probability of each action.",
            ),
            film: "studio-xray",
          },
        ],
      },
    ],
    next: {
      title: t("Essayer l’éditeur", "Try the editor"),
      text: t(
        "La démo Pong s’entraîne devant vous, sans aucun réglage à faire.",
        "The Pong demo trains in front of you, with nothing to set up.",
      ),
      links: [
        [t("Télécharger PPOStudio", "Download PPOStudio"), at("downloads")],
        [t("Suivre le premier tutoriel", "Follow the first tutorial"), at("start")],
      ],
    },
  },
};
const sizes = {
  "flight-landing": [960, 540],
  "flight-deck": [960, 540],
  "cloudbreak-3v3": [960, 540],
  "cloudbreak-patrol": [960, 540],
  "cloudbreak-1v1": [960, 540],
  "cloudbreak-pilot": [960, 540],
  "cloudbreak-network": [1120, 594],
  "scratch-code": [1100, 560],
  "scratch-flappy": [900, 564],
  "scratch-pong": [800, 450],
  "scratch-result": [800, 450],
  "scratch-team": [800, 450],
  "studio-curriculum": [1120, 630],
  "studio-demo": [1120, 630],
  "studio-evaluation": [1120, 630],
  "studio-network": [900, 592],
  "studio-new": [1120, 630],
  "studio-play": [1400, 572],
  "studio-settings": [1120, 630],
  "studio-task": [1120, 630],
  "studio-timemachine": [1400, 572],
  "studio-train": [1120, 630],
  "studio-xray": [1120, 660],
};
if (typeof showroom === "function") Object.assign(pages, showroom(t, at));
const page = pages[document.body.dataset.tour];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function node(parent, tag, text = "", cls = "") {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  parent.append(e);
  return e;
}
function link(parent, [label, href], cls) {
  const a = node(parent, "a", label, cls);
  a.href = href;
  return a;
}
// A film plays while it is on the screen, unless the reader stopped it.
const stopped = new WeakSet();
const watcher = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target.firstChild;
      if (!isIntersecting) video.pause();
      else if (!stopped.has(video)) video.play().catch(() => {});
    }
  },
  { threshold: 0.35 },
);
// On a phone, a film of the editor follows what matters: [from this second, centre x, centre y, zoom].
const focus = {
  "studio-new": [
    [0, 0.5, 0.35, 1.9],
    [1.5, 0.5, 0.42, 1.8],
    [5.5, 0.4, 0.3, 1.7],
  ],
  "studio-task": [
    [0, 0.42, 0.4, 1.5],
    [1.8, 0.4, 0.35, 1.7],
    [4.6, 0.6, 0.65, 1.7],
  ],
  "studio-curriculum": [
    [0, 0.42, 0.4, 1.5],
    [1.4, 0.42, 0.33, 1.8],
  ],
  "studio-settings": [
    [0, 0.42, 0.4, 1.5],
    [1.8, 0.49, 0.35, 1.5],
  ],
  "studio-train": [
    [0, 0.5, 0.3, 1.2],
    [2, 0.8, 0.5, 1.8],
    [6, 0.42, 0.55, 1.8],
    [10, 0.55, 0.55, 1.4],
  ],
  "studio-evaluation": [
    [0, 0.42, 0.4, 1.5],
    [2, 0.45, 0.35, 1.7],
    [5.5, 0.45, 0.82, 1.8],
  ],
  "studio-play": [
    [0, 0.36, 0.5, 1.4],
    [1.8, 0.86, 0.5, 2.2],
  ],
  "studio-timemachine": [
    [0, 0.36, 0.4, 1.5],
    [5, 0.7, 0.45, 1.5],
  ],
  "studio-xray": [
    [0, 0.35, 0.5, 1.4],
    [1.8, 0.8, 0.4, 2.1],
  ],
  "studio-demo": [
    [0, 0.5, 0.35, 1.9],
    [1.7, 0.83, 0.5, 1.9],
  ],
  "scratch-code": [[0, 0.32, 0.45, 1.5]],
};
const phone = matchMedia("(max-width: 700px)");
function follow(video, steps) {
  const draw = () => {
    let [, x, y, zoom] = steps.findLast(([from]) => from <= video.currentTime);
    if (!phone.matches) zoom = 1;
    const shift = (c) =>
      Math.min(0, Math.max(1 - zoom, 0.5 - c * zoom)) * 100 + "%";
    video.style.transform = `translate(${shift(x)}, ${shift(y)}) scale(${zoom})`;
  };
  video.addEventListener("timeupdate", draw);
  phone.addEventListener("change", draw);
  draw();
}
function film(parent, name, title) {
  const box = node(parent, "div", "", "film");
  const video = node(node(box, "div", "", "view"), "video");
  if (focus[name]) follow(video, focus[name]);
  [video.width, video.height] = sizes[name];
  video.muted = video.loop = video.playsInline = true;
  video.preload = "none";
  video.poster = "tour/" + name + ".jpg";
  video.setAttribute("aria-label", title);
  for (const type of ["webm", "mp4"]) {
    const source = node(video, "source");
    source.src = "tour/" + name + "." + type;
    source.type = "video/" + type;
  }
  const keys = node(box, "div", "", "keys");
  const toggle = node(keys, "button");
  const draw = () => {
    toggle.textContent = video.paused ? "▶" : "❚❚";
    toggle.setAttribute(
      "aria-label",
      (video.paused ? t("Lire", "Play") : t("Mettre en pause", "Pause")) +
        " · " +
        title,
    );
  };
  toggle.onclick = () => {
    if (video.paused) {
      stopped.delete(video);
      video.play().catch(() => {});
    } else {
      stopped.add(video);
      video.pause();
    }
  };
  video.onplay = video.onpause = draw;
  draw();
  const large = node(keys, "button", "⤢");
  large.setAttribute(
    "aria-label",
    t("Plein écran", "Full screen") + " · " + title,
  );
  large.onclick = () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  };
  if (calm) stopped.add(video);
  watcher.observe(video.parentNode); // The frame: a zoomed film is partly cut.
}
const main = document.querySelector("main");
main.replaceChildren();
const [project, method] = page.eyebrow?.split(" · ") || [];
if (project) {
  // An advanced demonstration is one of the examples.
  const path = node(main, "nav", "", "path");
  path.setAttribute("aria-label", t("Fil d’Ariane", "Breadcrumb"));
  link(path, [t("Accueil", "Home"), at("index")]);
  link(path, [t("Exemples", "Examples"), at("example")]);
  node(path, "span", project).setAttribute("aria-current", "page");
}
node(main, "h1", page.title);
node(main, "p", page.intro, "intro");
if (method) node(main, "small", method);
page.live?.(main);
const hop = node(main, "nav", "", "hop");
hop.setAttribute("aria-label", t("Sur cette page", "On this page"));
let number = 0;
for (const part of page.parts) {
  const section = node(main, "section", "", "part");
  if (part.id) {
    section.id = part.id;
    link(hop, [part.name, "#" + part.id]);
  }
  node(section, "h2", part.title);
  if (part.intro) node(section, "p", part.intro, "intro");
  if (part.notes) {
    const grid = node(section, "div", "", "notes");
    for (const [title, text] of part.notes) {
      const note = node(grid, "div");
      node(note, "h3", title);
      node(note, "p", text);
    }
  }
  if (part.steps) {
    const list = node(section, "ol", "", "recipe");
    for (const [title, text] of part.steps) {
      const step = node(list, "li");
      node(step, "h3", title);
      node(step, "p", text);
    }
  }
  for (const scene of part.scenes || []) {
    const row = node(section, "div", "", "scene");
    row.id = scene.id;
    const words = node(row, "div");
    node(words, "b", String(++number));
    node(words, "h3", scene.title);
    node(words, "p", scene.text);
    if (scene.list) {
      const list = node(words, "ul");
      for (const item of scene.list) node(list, "li", item);
    }
    if (scene.link)
      link(node(words, "div", "", "actions"), scene.link, "outline");
    film(row, scene.film, scene.title);
    if (!part.id) link(hop, [scene.title, "#" + scene.id]);
  }
  for (const [id, title, text] of part.networks || []) {
    node(section, "h3", title, "sub");
    node(section, "p", text, "intro");
    networkFilm(section, id);
  }
  for (const [id, title] of part.curves || []) {
    node(section, "h3", title, "sub");
    trainingCurve(section, id);
  }
}
const next = node(main, "section", "", "next");
node(next, "h2", page.next.title);
node(next, "p", page.next.text);
const actions = node(next, "div", "", "actions");
page.next.links.forEach((l, i) => link(actions, l, i ? "outline" : "cta"));
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
