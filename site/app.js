"use strict";
const $ = (s) => document.querySelector(s);
const en =
  (
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr") === false;
const t = (fr, english) => (en ? english : fr);
document.documentElement.lang = t("fr", "en");
if (en) {
  document
    .querySelectorAll("[data-en]")
    .forEach((el) => (el.innerHTML = el.dataset.en));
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
const views = [
  [
    "demo",
    t("Entraînement", "Training"),
    t(
      "Suivez les récompenses et regardez votre agent jouer dans la même fenêtre.",
      "Watch the reward curve and the agent playing side by side.",
    ),
  ],
  [
    "studio-network",
    t("Réseau", "Network"),
    t(
      "Inspectez les couches et les connexions du réseau de l’acteur.",
      "Explore the layers and connections of the actor network.",
    ),
  ],
  [
    "studio-time-machine",
    "Time Machine",
    t(
      "Retrouvez un état sauvegardé à une étape précise de l’entraînement.",
      "Find a saved snapshot at a specific point in training.",
    ),
  ],
  [
    "studio-overview",
    t("Bilan", "Overview"),
    t(
      "Comparez le meilleur score et le dernier résultat de validation.",
      "Compare the best score with the latest validation result.",
    ),
  ],
];
for (const [file, title, desc] of views) {
  const b = make(".tabs", "button", title);
  b.onclick = () => {
    for (const tab of $(".tabs").children)
      tab.setAttribute("aria-pressed", String(tab === b));
    Object.assign($(".shot img"), {
      src: "media/" + file + ".png",
      alt: title,
    });
    $(".caption").textContent = desc;
  };
}
$(".tabs button").click();
const zoom = $("#zoom");
for (const modal of document.querySelectorAll("dialog")) {
  const close = modal.querySelector("button");
  close.setAttribute("aria-label", t("Fermer", "Close"));
  close.onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
}
$(".shot").onclick = () => {
  const img = $(".shot img");
  Object.assign($("#zoom img"), { src: img.src, alt: img.alt });
  $("#zoom p").textContent = $(".caption").textContent;
  zoom.showModal();
};
const demos = [
  [
    "walker",
    "Walker",
    t(
      "Un robot a appris tout seul à courir",
      "A robot that taught itself to run",
    ),
  ],
  [
    "flappy",
    t("Flappy en équipe", "Flappy team"),
    t(
      "Deux oiseaux passent ensemble, sans se toucher",
      "Two birds fly together and never touch",
    ),
  ],
  [
    "storm",
    t("L’orage", "The storm"),
    t(
      "Un éclair, puis le noir : il vole de mémoire",
      "A flash, then darkness: it flies from memory",
    ),
  ],
  [
    "apex",
    "Apex",
    t(
      "Le pilote découvre le circuit et finit son tour",
      "The driver discovers the circuit and finishes its lap",
    ),
  ],
  [
    "starteam",
    "Starteam",
    t(
      "L’un tient la porte ouverte, l’autre attrape l’étoile",
      "One holds the door open, the other catches the star",
    ),
  ],
  [
    "lander",
    "Lander",
    t("Le vaisseau freine juste avant le sol", "The ship brakes just in time"),
  ],
  [
    "starbot",
    "Starbot",
    t(
      "Le robot trouve la porte, puis l’étoile",
      "The robot finds the door, then the star",
    ),
  ],
  [
    "pong",
    "Pong",
    t("La raquette renvoie toutes les balles", "The paddle returns every ball"),
  ],
  [
    "catch",
    "Catch",
    t(
      "Le panier arrive toujours à temps",
      "The basket always gets there in time",
    ),
  ],
];
// The home page opens on the same robot, before and after its training.
const opening = [
  "before-after",
  "Walker",
  t(
    "Le même robot, avant et après son entraînement",
    "The same robot, before and after its training",
  ),
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const modal = $("#replay");
function player(target) {
  const el = $(target);
  el.innerHTML = `<div class="deck"><div class="deckhead"><strong></strong><span></span></div>
 <video muted playsinline loop preload="metadata"></video><a class="fallback" hidden></a>
 <div class="sides" hidden><span></span><span></span></div>
 <div class="transport"><button class="play"></button><input type="range" min="0" max="1" step="0.01" value="0">
 <output>0:00</output><button class="prev">←</button><button class="next">→</button></div>
 </div><div class="legend" aria-live="polite"></div>`;
  const get = (sel) => el.querySelector(sel);
  const video = get("video"),
    play = get(".play"),
    slider = get("input");
  const sides = get(".sides");
  sides.children[0].textContent = t("Avant", "Before");
  sides.children[1].textContent = t(
    "Après quelques minutes",
    "After a few minutes",
  );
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
    if (
      visible &&
      !document.hidden &&
      wanted &&
      (target === "#featured" ? !modal.open && !zoom.open : modal.open)
    ) {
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
    get("output").textContent =
      "0:" + String(Math.floor(video.currentTime)).padStart(2, "0");
  };
  slider.oninput = () => {
    wanted = false;
    video.pause();
    video.currentTime = +slider.value;
  };
  function load(i, autoplay) {
    index = (i + demos.length) % demos.length;
    const split = target === "#featured" && index === 0;
    const [file, name, caption] = split ? opening : demos[index];
    sides.hidden = !split;
    const fallback = get(".fallback");
    fallback.hidden = false;
    const type = video.canPlayType("video/webm") ? ".webm" : ".mp4";
    fallback.href = "replays/" + file + type;
    fallback.textContent = t("Ouvrir la vidéo", "Open the video");
    video.poster = "replays/" + file + ".jpg";
    video.onloadeddata = () => {
      fallback.hidden = true;
    };
    video.src = "replays/" + file + type;
    video.setAttribute("aria-label", name + " · " + caption);
    get("strong").textContent = name;
    get(".deckhead span").textContent =
      "0" + (index + 1) + " / " + String(demos.length).padStart(2, "0");
    get(".legend").textContent = caption;
    wanted = autoplay;
    refresh();
    sync();
  }
  get(".prev").onclick = () => load(index - 1, !reduced.matches);
  get(".next").onclick = () => load(index + 1, !reduced.matches);
  return { load, sync };
}
const hero = player("#featured"),
  detailed = player("#replay .mount");
hero.load(0, !reduced.matches);
modal.onclose = () => {
  detailed.sync();
  hero.sync();
};
zoom.onclose = hero.sync;
$(".shot").addEventListener("click", hero.sync);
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
    poster: "replays/" + file + ".jpg",
  });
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
    const kit = { flappy: "flappyteam" }[file] || file;
    const source = $("#replay .project");
    source.href =
      "example.html?lang=" + document.documentElement.lang + "&game=" + kit;
    source.textContent =
      t("Explorer le projet ", "Explore project ") + title + " →";
    modal.showModal();
    hero.sync();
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
      "Bonjour,\n\nMon entreprise ou mon nom :\nMon projet :\nTaille de l’équipe :\nDate prévue :\n\nMerci.",
      "Hello,\n\nMy company or name:\nMy project:\nTeam size:\nPlanned date:\n\nThank you.",
    ),
  );
// The films of the advanced demonstrations play while they are on screen.
const films = new IntersectionObserver(
  (seen) => {
    for (const { target, isIntersecting } of seen)
      if (isIntersecting && !reduced.matches) target.play().catch(() => {});
      else target.pause();
  },
  { threshold: 0.4 },
);
for (const film of document.querySelectorAll(
  ".showroom video, .gallery video, .drawn video",
))
  films.observe(film);
// A version published before its line is written here is listed too, with a link to its notes.
const versions = [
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
      notes.textContent = t("Toutes les notes\u00a0↗", "Full notes\u00a0↗");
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
    button.textContent =
      t("Télécharger pour ", "Download for ") + Catalog.names[os];
    line.textContent = `v${app.version} · ${app.arch === "x64" ? 64 : 32} bits · ${Catalog.size(app.size, document.documentElement.lang)}`;
    for (const [hash, text] of [
      ["#start", t("Comment démarrer", "How to start")],
      ["#all", t("Autres versions", "Other versions")],
    ]) {
      const a = document.createElement("a");
      a.href = page + hash;
      a.textContent = text;
      line.append(a);
    }
  } catch {}
})();

// Project a sampled surface. This decorative graphic is independent of training data.
const canvas = $(".art canvas"),
  ctx = canvas.getContext("2d");
function render() {
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  ctx.scale(canvas.width / 880, canvas.height / 550);
  function point(u, v) {
    const hill = (a, b, w) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / w);
    const h =
      245 * hill(0.56, 0.45, 0.048) +
      115 * hill(0.22, 0.72, 0.023) +
      128 * hill(0.85, 0.76, 0.024) +
      50 * Math.sin(u * 8 + v * 5);
    return [30 + u * 790 + (v - 0.5) * 190, 200 + v * 245 - h];
  }
  for (let j = 0; j < 68; j++) {
    const v = j / 68;
    const gradient = ctx.createLinearGradient(100, 0, 720, 0);
    gradient.addColorStop(0, "#5279d9");
    gradient.addColorStop(0.55, "#56f6df");
    gradient.addColorStop(1, "#8583ff");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let i = 0; i <= 92; i++) ctx.lineTo(...point(i / 92, v));
    ctx.lineTo(950, 550);
    ctx.lineTo(-100, 550);
    ctx.closePath();
    ctx.fillStyle = "#0b1724";
    ctx.fill();
    ctx.globalAlpha = 0.62;
    ctx.stroke();
    ctx.globalAlpha = 0.29;
    for (let i = 0; i < 92; i++) {
      ctx.beginPath();
      ctx.moveTo(...point(i / 92, v));
      ctx.lineTo(...point(i / 92, v + 1 / 68));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
new ResizeObserver(render).observe(canvas);
