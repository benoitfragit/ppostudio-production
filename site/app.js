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
  Object.assign($("#locale"), { href: "?lang=fr", textContent: "FR" });
  $("#locale").setAttribute("aria-label", "Français");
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
const dialog = $("dialog");
function zoom(img, desc) {
  Object.assign($("dialog img"), { src: img.src, alt: img.alt });
  $("dialog p").textContent = desc;
  dialog.showModal();
}
$("dialog button").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
$(".shot").onclick = () => zoom($(".shot img"), $(".caption").textContent);
for (const [file, title] of Object.entries({
  starteam: "Starteam",
  robot: "Walker",
  lander: "Lander",
  starbot: "Starbot",
  pong: "Pong",
  flappy: "Flappy",
})) {
  const b = make(".gallery", "button", "");
  const img = new Image();
  Object.assign(img, {
    loading: "lazy",
    alt: title,
    src: "media/" + file + ".gif",
  });
  const label = document.createElement("span");
  label.textContent = title + " ↗";
  b.append(img, label);
  b.onclick = () => zoom(img, title + " · " + $("#gallery h2").textContent);
}
const versions = [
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
    row.append(num, t(fr, english));
  }
}
historyRows(4);
$("#older").onclick = () => {
  historyRows(versions.length);
  $("#older").hidden = true;
  $("#older").style.display = "none";
};

// Project a sampled surface. This decorative graphic is independent of training data.
const canvas = $("canvas"),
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
  ctx.shadowColor = "#69ffde";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#b9ffef";
  ctx.lineWidth = 2.2;
  const path = [
    [135, 369],
    [225, 288],
    [330, 306],
    [387, 225],
    [467, 120],
    [556, 160],
    [664, 97],
  ];
  ctx.beginPath();
  for (const p of path) ctx.lineTo(...p);
  ctx.stroke();
  for (const [x, y] of path) {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
  for (const r of [12, 25, 42]) {
    ctx.globalAlpha = 8 / r;
    ctx.beginPath();
    ctx.arc(664, 97, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
}
new ResizeObserver(render).observe(canvas);
