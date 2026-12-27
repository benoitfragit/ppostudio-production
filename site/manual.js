"use strict";
// The complete guides: Markdown files of manual/, shown by manual.html?page=tutorials/quickstart#title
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
const sections = [
  [
    "tutorials",
    t("Tutoriels", "Tutorials"),
    [
      ["quickstart", t("Démarrage rapide", "Quickstart")],
      ["first-agent", t("Votre premier agent", "Your first agent")],
      ["from-scratch", t("Partir de zéro", "From scratch")],
      [
        "from-scratch-team",
        t("Partir de zéro, en équipe", "From scratch, a team"),
      ],
      ["catch-a-booster", t("Rattraper un booster", "Catch a booster")],
      ["storm-lstm", t("Donner une mémoire : le LSTM", "Give a memory: LSTM")],
      ["sort-parts", t("Trier des pièces en vidéo", "Sort parts from a video")],
      [
        "four-tanks",
        t("Tenir le niveau de quatre cuves", "Hold the levels of four tanks"),
      ],
      [
        "copy-a-controller",
        t(
          "Copier un régulateur, puis faire mieux",
          "Copy a controller, then do better",
        ),
      ],
      ["python-games", t("Flappy Bird en Python", "Flappy Bird, in Python")],
      ["car-racing", t("Voiture de course en Python", "Racing car, in Python")],
      [
        "write-your-own-game",
        t("Écrire votre projet", "Write your own project"),
      ],
      ["your-own-loop", t("Garder votre boucle", "Bring your own loop")],
      ["walking-robot", t("Le robot qui marche", "The robot that walks")],
      ["ppo-step-by-step", t("PPO pas à pas", "PPO step by step")],
      ["mappo-step-by-step", t("MAPPO pas à pas", "MAPPO step by step")],
    ],
  ],
  [
    "guides",
    t("Résoudre", "Solve"),
    [
      ["algorithms", t("Quel algorithme choisir ?", "Which algorithm?")],
      [
        "why-not-learning",
        t("Mon agent n’apprend pas", "My agent does not learn"),
      ],
      [
        "training-stability",
        t("Stabiliser l’entraînement", "Training stability"),
      ],
      ["performance", t("Aller plus vite", "Performance")],
      ["ship-your-agent", t("Livrer votre agent", "Ship your agent")],
      ["troubleshooting", t("Messages d’erreur", "Troubleshooting")],
    ],
  ],
  [
    "reference",
    t("Référence", "Reference"),
    [
      ["architecture", t("Architecture", "Architecture")],
      ["studio", t("Le Studio", "The Studio")],
      ["cli", t("Ligne de commande", "Command line")],
      ["project-files", t("Fichiers du projet", "Project files")],
      ["blocks", t("Blocs du réseau", "Network blocks")],
      ["templates", t("Modèles de projet", "Templates")],
      ["cmake-package", t("Paquet CMake", "CMake package")],
      ["cpp-api", t("Interface C++", "C++ interface")],
      ["compatibility", t("Compatibilité", "Compatibility")],
      ["benchmarks", t("Bancs d’essai et normes", "Benchmarks and standards")],
    ],
  ],
];
const pages = sections.flatMap(([folder, , list]) =>
  list.map(([name, title]) => [folder + "/" + name, title]),
);
// The guides that also have a French file, beside the English one: algorithms.fr.md.
const translated = [
  "guides/algorithms",
  "tutorials/four-tanks",
  "tutorials/copy-a-controller",
  "tutorials/catch-a-booster",
];
const main = document.querySelector("main");
const at = (page, hash = "") =>
  "manual.html?lang=" + lang + (page ? "&page=" + page : "") + hash;
function node(parent, tag, text = "", cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}
function link(parent, text, href, cls = "") {
  const a = node(parent, "a", text, cls);
  a.href = href;
  return a;
}
// The names GitHub gives to the titles of a page.
function name(title, used) {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, "")
    .replaceAll(" ", "-");
  let id = base;
  for (let n = 1; used.has(id); n++) id = base + "-" + n;
  used.add(id);
  return id;
}
// A link of a Markdown file, seen from the site.
function resolve(href, page) {
  if (/^(#|[a-z][a-z0-9+.-]*:)/i.test(href)) return href;
  const url = new URL(href, "https://x/a/manual/" + page + ".md");
  const path = url.pathname.replace("/a/", "");
  if (path === "manual/README.md") return at("");
  if (path.startsWith("manual/") && path.endsWith(".md"))
    return at(path.slice(7, -3), url.hash);
  const example = path.match(/^examples\/((?!.*\.zip$).+)$/);
  if (example) return "learn.html?lang=" + lang + "#example/" + example[1];
  return path.endsWith(".html")
    ? path + "?lang=" + lang + url.search.replace("?", "&") + url.hash
    : path;
}
function contents() {
  describe();
  node(main, "small", t("Documentation", "Documentation"));
  node(main, "h1", t("Guides complets", "Complete guides"));
  node(
    main,
    "p",
    t(
      "Tout est expliqué ici, ligne par ligne. Ces pages sont en anglais, sauf « Quel algorithme choisir ? » et les quatre cuves. Pour commencer en français, suivez les tutoriels guidés.",
      "Everything is explained here, line by line. For a first try, follow the guided tutorials.",
    ),
    "intro",
  );
  const actions = node(main, "div", "", "actions");
  link(
    actions,
    t("Tutoriels guidés", "Guided tutorials"),
    "learn.html?lang=" + lang + "#tutorials",
    "cta",
  );
  const shelves = node(main, "div", "", "shelves");
  for (const [folder, title, list] of sections) {
    const part = node(shelves, "div");
    node(part, "h2", title);
    const grid = node(part, "div", "", "shelf");
    for (const [page, label] of list)
      link(grid, label, at(folder + "/" + page));
  }
}
async function read(page) {
  const label = pages.find(([id]) => id === page)[1];
  const both = translated.includes(page);
  const french = both && lang === "fr";
  const file = "manual/" + page + (french ? ".fr.md" : ".md");
  const answer = await fetch(file, { cache: "no-cache" });
  if (!answer.ok) throw new Error(page + ": " + answer.status);
  const source = await answer.text();
  // The spaces of French are for its sentences, not for the code.
  const text = (
    french
      ? source
          .split(/(```[\s\S]*?```)/)
          .map((part, i) => (i % 2 ? part : t(part)))
          .join("")
      : source
  )
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\[Documentation\]\(\.\.\/README\.md\) › .*$/m, "");
  main.className = "reading";
  const side = node(main, "aside");
  const menu = node(side, "details");
  menu.open = matchMedia("(min-width: 901px)").matches;
  node(menu, "summary", t("Toutes les pages", "All pages"));
  for (const [folder, title, list] of sections) {
    node(menu, "small", title);
    for (const [id, name] of list) {
      const a = link(menu, name, at(folder + "/" + id));
      if (folder + "/" + id === page) a.setAttribute("aria-current", "page");
    }
  }
  const article = node(main, "article");
  article.lang = french ? "fr" : "en";
  article.innerHTML = marked.parse(text);
  // A guide in English only has one address for both languages.
  const lead = [...article.querySelectorAll("p")]
    .map((p) => p.textContent.replace(/\s+/g, " ").trim())
    .find((words) => words.length > 40);
  describe(
    article.querySelector("h1").textContent + " · PPOStudio",
    lead.length > 160 ? lead.slice(0, 157).replace(/ \S*$/, "") + "…" : lead,
    "page=" + page,
    both ? "" : "en",
  );
  if (lang === "fr" && !french) {
    const notice = node(article, "p", "Cette page est en anglais.");
    notice.lang = "fr";
    article.querySelector("h1").after(notice);
  }
  const used = new Set();
  for (const title of article.querySelectorAll("h1, h2, h3, h4, h5, h6"))
    title.id = name(title.textContent, used);
  for (const a of article.querySelectorAll("a[href]"))
    a.setAttribute("href", resolve(a.getAttribute("href"), page));
  for (const img of article.querySelectorAll("img")) {
    img.src = resolve(img.getAttribute("src"), page);
    img.loading = "lazy";
  }
  // The films of the guides weigh five times less as videos, and can be stopped.
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries)
      if (!isIntersecting) target.pause();
      else if (!calm) target.play().catch(() => {});
  });
  const moving = article.querySelectorAll('img[src$=".gif"]');
  const films =
    moving.length &&
    (await (
      await fetch("manual/images/films.json", { cache: "no-cache" })
    ).json());
  for (const img of moving) {
    const film = document.createElement("video");
    const name = img.getAttribute("src").slice(0, -4);
    film.src = name + ".mp4";
    film.poster = name + ".jpg";
    film.muted = film.loop = film.playsInline = film.controls = true;
    film.preload = "none";
    film.setAttribute("aria-label", img.alt);
    [film.width, film.height] = films[name.replace("manual/images/", "")];
    img.replaceWith(film);
    seen.observe(film);
  }
  for (const table of article.querySelectorAll("table")) {
    const box = document.createElement("div");
    box.className = "wide";
    box.tabIndex = 0;
    table.replaceWith(box);
    box.append(table);
  }
  for (const pre of article.querySelectorAll("pre")) {
    const box = document.createElement("div");
    box.className = "code";
    pre.replaceWith(box);
    box.append(pre);
    const copy = node(box, "button", t("Copier", "Copy"));
    copy.onclick = async () => {
      await navigator.clipboard.writeText(pre.textContent);
      copy.textContent = t("Copié", "Copied");
      setTimeout(() => (copy.textContent = t("Copier", "Copy")), 1500);
    };
  }
  const goal = document.getElementById(
    decodeURIComponent(location.hash.slice(1)),
  );
  if (!goal) return;
  // The pictures above the title push it down as they load, until the reader moves.
  let still = true;
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"])
    addEventListener(event, () => (still = false), {
      once: true,
      passive: true,
    });
  for (const img of article.querySelectorAll("img"))
    if (img.compareDocumentPosition(goal) & Node.DOCUMENT_POSITION_FOLLOWING) {
      img.loading = "eager";
      img.onload = () => still && goal.scrollIntoView();
    }
  goal.scrollIntoView();
}
main.replaceChildren();
const wanted = new URLSearchParams(location.search).get("page");
if (pages.some(([id]) => id === wanted))
  read(wanted).catch((error) => {
    node(
      main,
      "p",
      t(
        "Page indisponible. Rechargez la page.",
        "Page unavailable. Reload the page.",
      ),
    );
    console.error(error);
  });
else contents();
