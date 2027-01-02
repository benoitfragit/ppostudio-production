"use strict";
const $ = (s) => document.querySelector(s);
const en =
  (
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr") === false;
// French sets a space that never breaks inside its quotes and before : ; ! ?
const t = (fr, english) =>
  en
    ? english
    : fr.replace(/« /g, "«\u00a0").replace(/ ([»:;!?%])/g, "\u00a0$1");
document.documentElement.lang = t("fr", "en");
if (en) {
  document
    .querySelectorAll("[data-en]")
    .forEach((el) => (el.innerHTML = el.dataset.en));
  // A link to a title of a guide: the English guide gives that title another name.
  for (const a of document.querySelectorAll("[data-en-hash]")) a.hash = a.dataset.enHash;
}
for (const a of document.querySelectorAll('a[href*=".html"],.brand')) {
  const url = new URL(a.href);
  url.searchParams.set("lang", document.documentElement.lang);
  a.href = url;
}
function make(parent, tag, txt) {
  const node = document.createElement(tag);
  node.textContent = txt;
  $(parent).append(node);
  return node;
}
// The opening screen is a reel: one film for each thing the editor and the SDK do, with its text beside it.
// It goes on by itself to the next film, until the visitor chooses one.
const reel = $(".reel");
const strip = $(".strip");
const scenes = [...strip.children];
const film = $(".screen video");
const told = $(".told");
function show(li) {
  const button = li.querySelector("button");
  for (const one of scenes) {
    one.classList.toggle("on", one === li);
    one.querySelector("button").setAttribute("aria-pressed", String(one === li));
  }
  for (const kind of reel.querySelectorAll(".kinds button"))
    kind.setAttribute("aria-pressed", String(kind.dataset.kind === li.dataset.kind));
  const name = button.textContent;
  const title = document.createElement("h2");
  title.textContent = name;
  const words = [title, ...[...li.querySelectorAll("p, a")].map((e) => e.cloneNode(true))];
  told.replaceChildren(...words);
  // "name#t=6": the film starts at its sixth second, where something already happens.
  const [file, from = ""] = button.dataset.film.split("#");
  film.poster = "tour/" + file + ".jpg";
  film.src =
    "tour/" + file + (film.canPlayType("video/webm") ? ".webm" : ".mp4") + "#" + from;
  film.setAttribute("aria-label", name);
  if (!still) film.play().catch(() => {});
  strip.scrollTo({
    left: li.offsetLeft - (strip.clientWidth - li.offsetWidth) / 2,
    behavior: still ? "auto" : "smooth",
  });
}
const choose = (li) => {
  reel.classList.add("chosen");
  show(li);
};
for (const li of scenes) li.querySelector("button").onclick = () => choose(li);
for (const kind of reel.querySelectorAll(".kinds button"))
  kind.onclick = () => choose(scenes.find((li) => li.dataset.kind === kind.dataset.kind));
// The line above the thumbnail fills while its film plays: when it is full, the next film comes.
strip.addEventListener("animationend", (e) => {
  if (e.animationName === "fill")
    show(scenes[(scenes.indexOf(e.target.closest("li")) + 1) % scenes.length]);
});
new IntersectionObserver(([seen]) => reel.classList.toggle("away", !seen.isIntersecting), {
  threshold: 0.3,
}).observe($(".screen"));
for (const modal of document.querySelectorAll("dialog")) {
  const close = modal.querySelector("button");
  close.setAttribute("aria-label", t("Fermer", "Close"));
  close.onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
}
const demos = [
  [
    "walker",
    "Walker",
    t(
      "Ce robot a appris à courir en s’entraînant dans un simulateur",
      "This robot learned to run by training in a simulator",
    ),
  ],
  [
    "flappy",
    t("Flappy en équipe", "Flappy team"),
    t(
      "Deux oiseaux franchissent les mêmes tuyaux sans se toucher",
      "Two birds fly through the same pipes without touching",
    ),
  ],
  [
    "storm",
    t("L’orage", "The storm"),
    t(
      "Un éclair montre le chemin, puis le vaisseau vole de mémoire dans le noir",
      "A flash shows the way, then the ship flies in the dark from memory",
    ),
  ],
  [
    "apex",
    "Apex",
    t(
      "La voiture boucle un circuit qu’elle n’avait jamais vu",
      "The car completes a lap on a track it had never seen",
    ),
  ],
  [
    "starteam",
    "Starteam",
    t(
      "Un robot maintient la porte ouverte pendant que l’autre va chercher l’étoile",
      "One robot holds the door open while the other goes for the star",
    ),
  ],
  [
    "lander",
    "Lander",
    t("Le vaisseau allume son moteur à temps pour se poser en douceur", "The ship fires its engine in time to land softly"),
  ],
  [
    "starbot",
    "Starbot",
    t(
      "Le robot passe par la porte pour atteindre l’étoile",
      "The robot goes through the door to reach the star",
    ),
  ],
  [
    "pong",
    "Pong",
    t("Après l’entraînement, la raquette renvoie toutes les balles", "After training, the paddle returns every ball"),
  ],
  [
    "catch",
    "Catch",
    t(
      "Le panier se place sous chaque balle avant qu’elle ne tombe",
      "The basket gets under each ball before it lands",
    ),
  ],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const modal = $("#replay");
function player(target) {
  const el = $(target);
  el.innerHTML = `<div class="deck"><div class="deckhead"><strong></strong><span></span></div>
 <video muted playsinline loop preload="metadata"></video><a class="fallback" hidden></a>
 <div class="transport"><button class="play"></button><input type="range" min="0" max="1" step="0.01" value="0">
 <output>0:00</output><button class="prev">←</button><button class="next">→</button></div>
 </div><div class="legend" aria-live="polite"></div>`;
  const get = (sel) => el.querySelector(sel);
  const video = get("video"),
    play = get(".play"),
    slider = get("input");
  const list = demos;
  let index = 0,
    visible = false,
    wanted = false;
  const label = (selector, fr, eng) =>
    get(selector).setAttribute("aria-label", t(fr, eng));
  label(".prev", "Démo précédente", "Previous demo");
  label(".next", "Démo suivante", "Next demo");
  label("input", "Position de lecture", "Playback position");
  function refresh() {
    play.classList.toggle("paused", video.paused);
    label(
      ".play",
      video.paused ? "Lire" : "Pause",
      video.paused ? "Play" : "Pause",
    );
  }
  function sync() {
    if (visible && !document.hidden && wanted && modal.open) {
      video.play().catch(refresh);
    } else video.pause();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(video);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      wanted = false;
      sync();
    }
  });
  play.onclick = () => {
    wanted = video.paused;
    sync();
  };
  video.onclick = play.onclick;
  video.onplay = video.onpause = refresh;
  video.onloadedmetadata = () => {
    slider.max = video.duration;
  };
  video.ontimeupdate = () => {
    slider.value = video.currentTime;
    slider.style.setProperty(
      "--pos",
      (100 * video.currentTime) / (video.duration || 1) + "%",
    );
    slider.setAttribute(
      "aria-valuetext",
      Math.floor(video.currentTime) + t(" secondes", " seconds"),
    );
    get("output").textContent =
      "0:" + String(Math.floor(video.currentTime)).padStart(2, "0");
  };
  // The arrow keys move by one second.
  slider.onkeydown = (e) => {
    const move = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[
      e.key
    ];
    if (!move) return;
    e.preventDefault();
    slider.value = +slider.value + move;
    slider.oninput();
  };
  slider.oninput = () => {
    wanted = false;
    video.pause();
    video.currentTime = +slider.value;
  };
  function load(i, autoplay) {
    index = (i + list.length) % list.length;
    const [file, name, caption, page, invitation] = list[index];
    const fallback = get(".fallback");
    fallback.hidden = true;
    const type = video.canPlayType("video/webm") ? ".webm" : ".mp4";
    fallback.href = "replays/" + file + type;
    fallback.textContent = t("Ouvrir la vidéo", "Open the video");
    video.poster = "replays/" + file + ".jpg";
    video.onerror = () => {
      fallback.hidden = false;
    };
    video.src = "replays/" + file + type;
    video.setAttribute("aria-label", name + " · " + caption);
    get("strong").textContent = name;
    get(".deckhead span").textContent = index + 1 + " / " + list.length;
    // The link under the video always leads to the project of the video.
    const project = $("#replay .project");
    const kit = { flappy: "flappyteam" }[file] || file;
    project.href =
      "example.html?lang=" + document.documentElement.lang + "&game=" + kit;
    project.textContent = t("Explorer le projet ", "Explore project ") + name;
    get(".legend").textContent = caption;
    if (page) {
      const go = document.createElement("a");
      go.href = page + "?lang=" + document.documentElement.lang;
      go.textContent = invitation;
      get(".legend").append(" ", go);
    }
    wanted = autoplay;
    refresh();
    sync();
  }
  get(".prev").onclick = () => load(index - 1, wanted);
  get(".next").onclick = () => load(index + 1, wanted);
  const run = (on) => {
    wanted = on;
    sync();
  };
  return { load, sync, run };
}
const detailed = player("#replay .mount");
modal.onclose = () => detailed.sync();
// The home page sorts the AIs by field; those of industry and aeronautics are written in index.html.
const robots = ["walker", "starbot", "starteam"];
demos.forEach(([file, title, desc], i) => {
  const field = robots.includes(file) ? "robotics" : "games";
  const b = make(`.gallery[data-field=${field}]`, "button", "");
  const preview = document.createElement("video");
  Object.assign(preview, {
    muted: true,
    loop: true,
    playsInline: true,
    preload: "none",
  });
  preview.dataset.poster = "replays/" + file + ".jpg";
  for (const type of ["webm", "mp4"]) {
    const source = document.createElement("source");
    source.src = "replays/" + file + "." + type;
    source.type = "video/" + type;
    preview.append(source);
  }
  const label = document.createElement("span");
  label.textContent = title;
  const caption = document.createElement("div");
  caption.textContent = desc;
  b.append(preview, label, caption);
  b.onclick = () => {
    modal.showModal();
    detailed.load(i, true);
  };
});
// The address is written here in two parts: robots that collect addresses read pages, not this.
const address = ["elm-deferral-size", "duck.com"].join("@");
$("#address").textContent = address;
$("#ask").href =
  "mailto:" +
  address +
  "?subject=" +
  encodeURIComponent(
    t("Licence commerciale PPOStudio", "PPOStudio commercial licence"),
  ) +
  "&body=" +
  encodeURIComponent(
    t(
      "Bonjour,\n\nMon entreprise ou mon nom :\nMon projet, et le produit qui contiendra l’IA :\nNombre de développeurs :\nSystèmes visés (Windows, Linux, carte embarquée) :\nDate prévue :\n\nMerci.",
      "Hello,\n\nMy company or name:\nMy project, and the product that will hold the AI:\nNumber of developers:\nTarget systems (Windows, Linux, embedded board):\nPlanned date:\n\nThank you.",
    ),
  );
// The pictures below the first screen load after the page.
addEventListener("load", () => {
  for (const film of document.querySelectorAll("[data-poster]"))
    film.poster = film.dataset.poster;
});
// The films of the advanced demonstrations play while they are on screen.
const films = new IntersectionObserver(
  (seen) => {
    for (const { target, isIntersecting } of seen)
      if (isIntersecting && !still) target.play().catch(() => {});
      else target.pause();
  },
  { threshold: 0.4 },
);
const looping = document.querySelectorAll(
  ".screen video, .showroom video, .gallery video, .drawn video",
);
const pause = $(".films");
let still = reduced.matches;
function turn() {
  pause.textContent = still
    ? t("Lire les vidéos", "Play the videos")
    : t("Mettre les vidéos en pause", "Pause the videos");
  reel.classList.toggle("still", still);
  for (const film of looping) {
    films.unobserve(film);
    if (still) film.pause();
    else films.observe(film);
  }
}
pause.hidden = false;
pause.onclick = () => {
  still = !still;
  turn();
};
turn();
show(scenes[0]);
// One category of models at a time. Each one is a row of thumbnails that scrolls sideways; two buttons move it for the mouse.
const fields = [...document.querySelectorAll(".field")];
function category(field) {
  for (const one of fields) one.hidden = one !== field;
  for (const [i, b] of [...$("#gallery .kinds").children].entries())
    b.setAttribute("aria-pressed", String(fields[i] === field));
}
for (const field of fields) {
  const b = make("#gallery .kinds", "button", field.querySelector("h3").textContent);
  b.type = "button";
  b.onclick = () => category(field);
  const row = field.querySelector(".showroom, .gallery");
  const steps = document.createElement("div");
  steps.className = "steps";
  const [back, forth] = [-1, 1].map((way) => {
    const b = document.createElement("button");
    b.textContent = way < 0 ? "←" : "→";
    b.setAttribute(
      "aria-label",
      way < 0
        ? t("Modèles précédents", "Previous models")
        : t("Modèles suivants", "Next models"),
    );
    b.onclick = () =>
      row.scrollBy({
        left: way * (row.firstElementChild.offsetWidth + 22),
        behavior: reduced.matches ? "auto" : "smooth",
      });
    steps.append(b);
    return b;
  });
  field.insertBefore(steps, row);
  const room = () => {
    const left = row.scrollWidth - row.clientWidth;
    steps.hidden = left < 2;
    back.disabled = row.scrollLeft < 2;
    forth.disabled = row.scrollLeft > left - 2;
  };
  row.addEventListener("scroll", room, { passive: true });
  new ResizeObserver(room).observe(row);
}
category(fields[0]);
// A version published before its line is written here is listed too, with a link to its notes.
const versions = [
  [
    "2.12.0",
    "Un nouveau bloc, « Dynamic range », permet à un même réseau de piloter des machines différentes. L’entraînement sur de grandes images demande beaucoup moins de mémoire. Un nouvel exemple, Plates, lit des plaques d’immatriculation. Vous n’avez rien à recompiler.",
    "A new block, “Dynamic range”, lets one network control different machines. Training on large images needs much less memory. A new example, Plates, reads number plates. Nothing to build again.",
  ],
  [
    "2.11.1",
    "Studio est redessiné : des pages plus simples, qui se ressemblent toutes. « New project » vous guide pour créer un projet à partir de rien. Les équipes d’IA s’entraînent plus vite. Vous n’avez rien à recompiler. Si vous utilisez plusieurs PC, installez la même version sur chacun.",
    "Studio is drawn again: simpler pages, all alike. “New project” guides you to create a project from nothing. Teams of AIs train faster. Nothing to build again. If you use several PCs, install the same version on each of them.",
  ],
  [
    "2.10.0",
    "Un autre PC de votre réseau peut aider à entraîner une IA, à l’évaluer ou à chercher de bons réglages. Dans Studio, vous modifiez aussi les observations, les actions et les récompenses à la souris. Vous n’avez rien à recompiler.",
    "Another PC on your network can help to train an AI, to evaluate it or to find good settings. In Studio, you also edit the observations, actions and rewards with the mouse. Nothing to build again.",
  ],
  [
    "2.9.0",
    "Studio exporte une IA entraînée au format ONNX, pour l’utiliser en Python ou dans tout outil qui lit ce format. Il importe aussi un modèle ONNX compatible pour le faire jouer dans votre jeu. Vous n’avez rien à recompiler.",
    "Studio exports a trained AI to ONNX, to use it from Python or from any tool that reads this format. It also imports a compatible ONNX model to play it in your game. Nothing to build again.",
  ],
  [
    "2.8.0",
    "Trois outils pour déboguer une IA : Studio vérifie votre jeu avant l’entraînement, liste les essais ratés pour que vous puissiez les revoir, et signale ce que l’IA a oublié. Vous n’avez rien à recompiler.",
    "Three tools to debug an AI: Studio checks your game before training, lists the failed trials so that you can watch them, and reports what the AI has forgotten. Nothing to build again.",
  ],
  [
    "2.7.0",
    "L’IA peut s’entraîner contre ses anciennes versions. Dans Studio, vous créez un curriculum à la souris, vous exportez l’IA en C et vous mesurez chaque membre d’une équipe. Un nouvel exemple, Duel, est fourni. Vous n’avez rien à recompiler.",
    "The AI can train against its earlier versions. In Studio, you build a curriculum with the mouse, export the AI to C and measure each member of a team. New example: Duel. Nothing to build again.",
  ],
  [
    "2.6.1",
    "Dans Studio, deux parties du réseau ne s’écrivent plus à la main : ce que le Critic reçoit de l’équipe, et les valeurs gardées par un bloc Select, que vous choisissez par leur nom. Select fonctionne aussi sur un groupe d’entités. Rien à recompiler.",
    "In Studio, two parts of the network are no longer typed: what the Critic receives from the team, and the values kept by a Select block, which you choose by name. Select also works on a set of entities. Nothing to build again.",
  ],
  [
    "2.5.2",
    "Une version plus solide : PPOStudio refuse les fichiers abîmés avec une phrase claire, et Stop arrête toujours la démonstration. Nouvel exemple dans le SDK : le booster rattrapé par une tour. Rien à recompiler.",
    "A steadier version: PPOStudio refuses damaged files with a clear sentence, and Stop always stops the demonstration. New example in the SDK: the booster caught by a tower. Nothing to build again.",
  ],
  [
    "2.5.1",
    "Studio : la courbe « Return per episode » n’est plus vide quand une mise à jour ne termine aucun épisode.",
    "Studio: the “Return per episode” curve is no longer empty when an update ends no episode.",
  ],
  [
    "2.5.0",
    "L’IA peut apprendre d’un professeur : elle copie un régulateur, un programme ou une autre IA en quelques secondes, puis continue seule pour le dépasser. Après la mise à jour, recompilez vos projets.",
    "The AI can learn from a teacher: it copies a controller, a program or another AI in a few seconds, then goes on alone to do better. After the update, build your projects again.",
  ],
  [
    "2.4.0",
    "Un quatrième algorithme : SAC, pour les commandes continues comme une vanne, un moteur ou un volant. Nouvel exemple : Quatre cuves, une IA qui règle deux pompes. Les projets de la 2.3 restent valables.",
    "A fourth algorithm: SAC, for continuous commands such as a valve, a motor or a steering wheel. New example: Four tanks, an AI that sets two pumps. The projects of 2.3 remain valid.",
  ],
  [
    "2.3.1",
    "Chaque version passe désormais un audit avant d’être publiée. L’export en C refuse un modèle modifié après son entraînement, comme les autres commandes.",
    "Each version now passes an audit before it is published. The C export refuses a model changed after its training, as the other commands do.",
  ],
  [
    "2.3.0",
    "Un nouveau réglage pour DQN, loss : à essayer quand les valeurs s’envolent et que l’IA n’apprend pas. Studio donne aussi de meilleurs conseils pour DQN.",
    "A new setting for DQN, loss: try it when the values run away and the AI does not learn. Studio also gives better advice for DQN.",
  ],
  [
    "2.2.0",
    "Images et vidéos sur un processeur ordinaire, calcul plus rapide pour tous les algorithmes, et un troisième algorithme : DQN. Nouvel exemple : Convoyeur, une IA qui trie des pièces filmées.",
    "Images and video on an ordinary processor, faster computation for every algorithm, and a third algorithm: DQN. New example: Conveyor, an AI that sorts filmed parts.",
  ],
  [
    "2.1.0",
    "Mises à jour plus rapides, reprise d’un entraînement plus sûre, erreurs de configuration signalées. Deux nouveaux exemples : L’orage, une IA avec mémoire, et Apex, une course automobile.",
    "Faster updates, safer resumed trainings, mistakes in the configuration are reported. Two new examples: The storm, an AI with a memory, and Apex, a racing car.",
  ],
  [
    "2.0.2",
    "Pour le SDK C++ : un message plus clair de ppokit-codegen.",
    "For the C++ SDK: a clearer message from ppokit-codegen.",
  ],
  [
    "2.0.1",
    "Téléchargement prêt à l’emploi pour Windows et Linux, en 64 et 32 bits.",
    "Ready-to-use downloads for Windows and Linux, in 64 and 32 bits.",
  ],
  [
    "2.0.0",
    "SDK C++ plus simple, avec 35 en-têtes publics. Vos agents entraînés et vos fichiers de projet sont lus comme avant. Prise en charge de Linux 32 bits.",
    "A simpler C++ SDK with 35 public headers. Your trained agents and project files are read as before. Support for 32-bit Linux.",
  ],
  [
    "1.3.0",
    "Export C99 avec test sur cible et estimation des besoins en mémoire.",
    "C99 export with an on-device test and memory estimates.",
  ],
  [
    "1.2.0",
    "Intégration d’un agent dans la boucle existante d’un simulateur.",
    "Run an agent inside an existing simulator loop.",
  ],
  [
    "1.1.0",
    "Entraînement dans des jeux Python sans compilation C++.",
    "Train in Python games without compiling C++.",
  ],
  [
    "1.0.0",
    "Première version stable, guide multiagent et aperçu des récompenses.",
    "First stable release, team tutorial and reward preview.",
  ],
  [
    "0.9.0",
    "Création guidée d’un projet PPO à partir d’un dossier vide.",
    "Guided PPO project creation from an empty folder.",
  ],
  [
    "0.8.0",
    "Interface simplifiée et lancement en un clic.",
    "Simpler screens and one-click training.",
  ],
  [
    "0.7.1",
    "Guide illustré pour le premier entraînement.",
    "Illustrated first training guide.",
  ],
  [
    "0.7.0",
    "Comparaison des entraînements et diagnostics dans Studio.",
    "Run comparison and diagnostics in Studio.",
  ],
  [
    "0.6.0",
    "Diagnostic des difficultés d’apprentissage.",
    "Diagnose learning problems.",
  ],
  ["0.5.0", "Inspection des entraînements.", "Inspect training runs."],
];
function historyRows(n) {
  $(".history").replaceChildren();
  for (const [v, fr, english] of versions.slice(0, n)) {
    const row = make(".history", "div", "");
    const num = document.createElement("b");
    num.textContent = "v" + v;
    const text = document.createElement("span");
    text.textContent = t(fr, english) + " ";
    // The releases of this repository start with 2.0.1.
    if (
      versions.findIndex((one) => one[0] === "2.0.1") >=
      versions.findIndex((one) => one[0] === v)
    ) {
      const notes = document.createElement("a");
      notes.href =
        "https://github.com/benoitfragit/ppostudio-production/releases/tag/v" +
        v;
      notes.textContent = t("Toutes les notes", "Full notes");
      text.append(notes);
    }
    row.append(num, text);
  }
}
let shown = 3;
historyRows(shown);
$("#older").onclick = () => {
  shown = Infinity;
  historyRows(shown);
  $("#older").hidden = true;
  $("#older").style.display = "none";
};

// The main button gives the application for this computer, or leads to the download page.
(async () => {
  const button = $("#get span");
  const line = $("#release");
  const page = $("#get").href;
  try {
    const [packages, { os, arch }] = await Promise.all([
      Catalog.load(),
      Catalog.detect(),
    ]);
    if (!packages.length) {
      $("#get").href = "#gallery";
      $("#get svg").remove();
      button.textContent = t("Voir les démos", "Watch the demos");
      line.textContent = t(
        "Téléchargement bientôt disponible",
        "Download available soon",
      );
      return;
    }
    const newest = packages[0].version;
    if (!versions.some(([v]) => v === newest)) {
      versions.unshift([newest, "Nouvelle version.", "New version."]);
      historyRows(shown);
    }
    const app =
      Catalog.pick(packages, "runtime", os, arch) ||
      Catalog.pick(packages, "runtime", os);
    if (!app) return;
    $("#get").href = app.href;
    // The installation steps, for this very archive.
    const guide = new URL(page);
    guide.searchParams.set("file", app.file);
    guide.hash = "start";
    // The visitor stays on this page: leaving it would cancel a download that has not started yet.
    $("#get").onclick = () => {
      const next = document.createElement("a");
      next.href = guide.href;
      next.target = "_blank";
      next.textContent = t("Voir les étapes d’installation", "See the installation steps");
      const note = document.createElement("span");
      note.textContent = t(
        "Le téléchargement démarre. Extrayez ensuite l’archive, puis ouvrez ppokit-studio dans le dossier bin.",
        "The download is starting. Then extract the archive and open ppokit-studio in the bin folder.",
      );
      line.setAttribute("role", "status");
      line.replaceChildren(note, next);
    };
    button.textContent =
      t("Télécharger pour ", "Download for ") + Catalog.names[os];
    line.textContent = `v${app.version} · ${app.arch === "x64" ? 64 : 32} bits · ${Catalog.size(app.size, document.documentElement.lang)}`;
    for (const [href, text] of [
      [guide.href, t("Comment démarrer", "How to start")],
      [page + "#all", t("Autres configurations", "Other builds")],
    ]) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = text;
      line.append(a);
    }
  } catch {}
})();

Journey.list($("#path"));

// Keep existing deep links while giving each destination its own reading space.
const viewsByLink = document.querySelectorAll("main > [data-view]");
function showDestination() {
  let target = document.getElementById(location.hash.slice(1));
  const active = target?.closest("[data-view]") || viewsByLink[0];
  for (const view of viewsByLink) view.hidden = view !== active;
  const home = active === viewsByLink[0];
  // A link to one film of the reel, or to one category of models, opens it.
  if (fields.includes(target)) category(target);
  if (scenes.includes(target)) {
    choose(target);
    target = reel;
  }
  const heading = active.querySelector("h1, h2");
  $(".trail").hidden = home;
  $(".trail span").textContent = heading.textContent.trim();
  describe(home ? undefined : heading.textContent.trim() + " · PPOStudio");
  if (target && active.contains(target) && target !== active.firstElementChild)
    target.scrollIntoView({ behavior: "instant" });
  else window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", showDestination);
showDestination();
