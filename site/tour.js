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
      "Ouvrez la démo fournie avec le Studio. Comparez les échanges avant et après 150 mises à jour, puis construisez votre propre projet.",
      "Open the demo included with Studio. Compare rallies before and after 150 updates, then build your own project.",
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
              "Il n’y a pas d’installateur : décompressez l’archive et lancez Studio.",
              "There is no installer: extract the archive and start Studio.",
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
              "D’abord, la raquette ne sait rien et rate la balle. Ensuite, la même après 150 mises à jour : elle les renvoie toutes.",
              "First, the paddle knows nothing and misses the ball. Then the same one after 150 updates: it returns them all.",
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
        title: t("Votre propre projet", "Your own project"),
        intro: t(
          "Un robot doit rejoindre une étoile en passant par une porte. Il ne connaît pas les règles : il les découvre en jouant.",
          "A robot must reach a star through a door. It does not know the rules: it finds them by playing.",
        ),
        scenes: [
          {
            id: "code",
            title: t("Écrivez le jeu", "Write the game"),
            text: t(
              "Une centaine de lignes de C++, morceau par morceau.",
              "About a hundred lines of C++, piece by piece.",
            ),
            list: [
              t("Ce que le robot voit", "What the robot sees"),
              t("Ce qu’il peut faire", "What it can do"),
              t("Ce qui rapporte des points", "What earns points"),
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
              "Posez les blocs et reliez-les à la souris. Studio signale ce qui manque.",
              "Place the blocks and wire them with the mouse. Studio points out what is missing.",
            ),
            film: "studio-network",
          },
          {
            id: "train",
            title: t("Appuyez sur Train", "Press Train"),
            text: t(
              "La courbe monte pendant que le robot joue. Ici, tout l’entraînement dure une dizaine de secondes.",
              "The curve rises while the robot plays. Here the whole training takes about ten seconds.",
            ),
            film: "studio-train",
          },
          {
            id: "result",
            title: t("Vérifier le résultat", "Check the result"),
            text: t(
              "Avant, il fonce dans le mur. Après, il trouve la porte et attrape l’étoile.",
              "Before, it hits the wall. After, it finds the door and catches the star.",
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
        name: t("Et après ?", "What next?"),
        title: t("Allez plus loin", "Go further"),
        scenes: [
          {
            id: "team",
            title: t(
              "Faites coopérer deux robots",
              "Make two robots cooperate",
            ),
            text: t(
              "L’un tient la porte ouverte, l’autre attrape l’étoile.",
              "One holds the door open, the other catches the star.",
            ),
            film: "scratch-team",
            link: [
              t("Suivre le tutoriel", "Follow the tutorial"),
              at("learn", "#lesson/starteam"),
            ],
          },
          {
            id: "python",
            title: t("Branchez un jeu Python", "Connect a Python game"),
            text: t(
              "Flappy Bird, tel quel, entraîné depuis le même Studio.",
              "Flappy Bird, as it is, trained from the same Studio.",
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
      title: t("À vous de jouer", "Your turn"),
      text: t(
        "Chaque étape du robot, avec le code complet et les commandes pour Windows et Linux.",
        "Every step of the robot, with the full code and the commands for Windows and Linux.",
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
      "Suivez la création d’un projet, de la définition des observations à l’évaluation de la politique entraînée.",
      "Follow a project from defining observations to evaluating the trained policy.",
    ),
    parts: [
      {
        name: t("Préparer", "Prepare"),
        title: t("Décrivez le problème", "Describe the problem"),
        scenes: [
          {
            id: "new",
            title: t("Créer un projet", "Create a project"),
            text: t(
              "Choisissez un modèle, donnez un nom, cliquez sur « Create ».",
              "Pick a template, give it a name, click “Create”.",
            ),
            film: "studio-new",
          },
          {
            id: "task",
            title: t("Régler les récompenses", "Set the rewards"),
            text: t(
              "« Environment » résume ce que l’IA voit, ce qu’elle commande et ce qui lui rapporte des points.",
              "“Environment” sums up what the AI sees, what it controls and what earns it points.",
            ),
            list: [
              t(
                "Changez un poids : il s’applique au prochain entraînement.",
                "Change a weight: it applies to the next training.",
              ),
            ],
            film: "studio-task",
          },
          {
            id: "network",
            title: t("Dessiner le réseau", "Draw the network"),
            text: t(
              "« + Add block » ouvre les blocs. Tirez un fil d’une sortie vers une entrée.",
              "“+ Add block” opens the blocks. Pull a wire from an output to an input.",
            ),
            list: [
              t(
                "En bas, Studio indique ce qui manque encore.",
                "At the bottom, Studio says what is still missing.",
              ),
            ],
            link: [
              t("Dessiner ceux des exemples", "Draw those of the examples"),
              at("example", "&game=pong#build"),
            ],
            film: "studio-network",
          },
          {
            id: "curriculum",
            title: t("Augmenter la difficulté", "Raise the difficulty"),
            text: t(
              "« Curriculum » commence par une grande porte, puis la rétrécit dès que l’IA réussit.",
              "“Curriculum” starts with a wide door and narrows it as soon as the AI succeeds.",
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
              "Cinq réglages suffisent pour commencer. Le « ? » explique chacun d’eux.",
              "Five settings are enough to start. The “?” explains each of them.",
            ),
            film: "studio-settings",
          },
          {
            id: "train",
            title: t("Lancer et suivre", "Start and follow"),
            text: t(
              "« Train » démarre tout. La courbe, le diagnostic et l’image avancent ensemble.",
              "“Train” starts everything. The curve, the diagnosis and the picture move together.",
            ),
            list: [
              t(
                "« Pause » et « Stop » sont en haut à droite.",
                "“Pause” and “Stop” are at the top right.",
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
            title: t("Évaluer la politique", "Evaluate the policy"),
            text: t(
              "« Evaluate » la fait passer une série d’essais, ici 64, et compare son score à votre objectif.",
              "“Evaluate” puts it through a series of trials, 64 here, and compares its score with your goal.",
            ),
            film: "studio-evaluation",
          },
          {
            id: "play",
            title: t("La voir jouer", "Watch it play"),
            text: t(
              "« Play » lance le meilleur modèle dans une fenêtre à part.",
              "“Play” runs the best model in its own window.",
            ),
            film: "studio-play",
          },
          {
            id: "timemachine",
            title: t("Restaurer un état", "Restore a checkpoint"),
            text: t(
              "Dans « Training », ouvrez « Time machine » et cliquez sur « Build timeline ».",
              "In “Training”, open “Time machine” and click “Build timeline”.",
            ),
            list: [
              t(
                "Faites glisser le curseur, puis cliquez sur « Play ».",
                "Drag the slider, then click “Play”.",
              ),
            ],
            film: "studio-timemachine",
          },
          {
            id: "xray",
            title: t("Inspecter le réseau", "Inspect the network"),
            text: t(
              "Dans la rediffusion ouverte par « Time machine », appuyez sur X : vous voyez ce qu’elle observe et entre quoi elle hésite.",
              "In the replay opened from “Time machine”, press X: you see what it observes and what it hesitates between.",
            ),
            film: "studio-xray",
          },
        ],
      },
    ],
    next: {
      title: t("Essayez-le", "Try it"),
      text: t(
        "La démo Pong apprend sous vos yeux, sans rien régler.",
        "The Pong demo learns before your eyes, with nothing to set.",
      ),
      links: [
        [t("Télécharger PPOStudio", "Download PPOStudio"), at("downloads")],
        [t("Partir de zéro", "Start from zero"), at("start")],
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
if (page.eyebrow) {
  // An advanced demonstration is one of the examples.
  link(
    main,
    [t("← Tous les exemples", "← All the examples"), at("example")],
    "all",
  );
  node(main, "small", page.eyebrow);
}
node(main, "h1", page.title);
node(main, "p", page.intro, "intro");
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
  node(section, "small", part.name);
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
