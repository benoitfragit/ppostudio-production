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
// The tutorials stand under the same goals as on the page of the tutorials.
const sections = [
  [
    "tutorials",
    t("Faire ses premiers pas", "Take your first steps"),
    [
      ["quickstart", t("Démarrage rapide", "Quickstart")],
      ["first-agent", t("Votre premier agent", "Your first agent")],
      ["from-scratch", t("Créer un jeu et son IA", "Create a game and its AI")],
    ],
  ],
  [
    "tutorials",
    t("Brancher votre programme", "Connect your program"),
    [
      ["empty-project", t("Partir d’un projet vide", "Start from an empty project")],
      ["connect-your-simulation", t("Brancher votre simulation", "Connect your simulation")],
      ["write-your-own-game", t("Écrire votre projet", "Write your own project")],
      ["your-own-loop", t("Utiliser votre propre boucle", "Use your own loop")],
      ["python-games", t("Flappy Bird en Python", "Flappy Bird, in Python")],
    ],
  ],
  [
    "tutorials",
    t("Donner une nouvelle capacité à l’IA", "Give the AI a new ability"),
    [
      ["storm-lstm", t("Donner une mémoire à l’IA avec un LSTM", "Give the AI a memory with an LSTM")],
      ["from-scratch-team", t("Créer un jeu en équipe", "Create a team game")],
      ["sort-parts", t("Trier des pièces en vidéo", "Sort parts from a video")],
      ["read-plates", t("Lire une plaque", "Read a plate")],
      ["one-model-several-vehicles", t("Un seul modèle pour plusieurs machines", "One model for several machines")],
      ["copy-a-controller", t("Imiter un régulateur, puis le dépasser", "Imitate a controller, then do better")],
    ],
  ],
  [
    "tutorials",
    t("Déboguer et améliorer une IA", "Debug and improve an AI"),
    [
      ["debug-your-ai", t("Déboguer votre IA", "Debug your AI")],
      ["edit-the-task", t("Modifier récompenses, observations et actions", "Edit rewards, observations and actions")],
      ["curriculum-in-studio", t("Créer un curriculum dans Studio", "Build a curriculum in Studio")],
      ["self-play", t("Entraîner une IA contre elle-même", "Train an AI against itself")],
      ["export-from-studio", t("Exporter une IA en C depuis Studio", "Export an AI to C from Studio")],
      ["several-computers", t("Partager le travail entre plusieurs PC", "Share the work between several PCs")],
    ],
  ],
  [
    "tutorials",
    t("Réaliser un projet complet", "Make a complete project"),
    [
      ["catch-a-booster", t("Rattraper un booster", "Catch a booster")],
      ["four-tanks", t("Réguler le niveau de quatre cuves", "Hold the levels of four tanks")],
      ["car-racing", t("Voiture de course en Python", "Racing car, in Python")],
      ["walking-robot", t("Le robot qui marche", "The robot that walks")],
    ],
  ],
  [
    "algorithms",
    t("Comprendre les algorithmes", "Understand the algorithms"),
    [
      ["guides/algorithms", t("Quel algorithme choisir ?", "Which algorithm?")],
      ["tutorials/ppo-step-by-step", t("PPO pas à pas", "PPO step by step")],
      ["tutorials/mappo-step-by-step", t("MAPPO pas à pas", "MAPPO step by step")],
      ["ppo", t("PPO en détail", "PPO in detail")],
      ["mappo", t("MAPPO en détail", "MAPPO in detail")],
      ["dqn", t("DQN en détail", "DQN in detail")],
      ["sac", t("SAC en détail", "SAC in detail")],
      ["imitation", t("L’imitation en détail", "Imitation in detail")],
    ],
  ],
  [
    "guides",
    t("Résoudre un problème", "Solve a problem"),
    [
      [
        "why-not-learning",
        t("Mon agent n’apprend pas", "My agent does not learn"),
      ],
      [
        "training-stability",
        t("Stabiliser l’entraînement", "Training stability"),
      ],
      ["team-diagnostics", t("Comprendre une équipe d’IA", "Understand a team of AIs")],
      ["performance", t("Accélérer l’entraînement", "Speed up training")],
      ["ship-your-agent", t("Exporter et distribuer votre agent", "Export and ship your agent")],
      ["troubleshooting", t("Messages d’erreur", "Troubleshooting")],
    ],
  ],
  [
    "reference",
    t("Référence", "Reference"),
    [
      ["your-library", t("Ce que votre DLL doit fournir", "What your DLL must provide")],
      ["architecture", t("Architecture", "Architecture")],
      ["studio", t("Le Studio", "The Studio")],
      ["cli", t("Ligne de commande", "Command line")],
      ["project-files", t("Fichiers du projet", "Project files")],
      ["blocks", t("Blocs du réseau", "Network blocks")],
      ["onnx", t("Export et import ONNX", "ONNX export and import")],
      ["templates", t("Modèles de projet", "Templates")],
      ["cmake-package", t("Paquet CMake", "CMake package")],
      ["cpp-api", t("Interface C++", "C++ interface")],
      ["compatibility", t("Compatibilité", "Compatibility")],
      ["benchmarks", t("Résultats de référence et normes", "Benchmarks and standards")],
    ],
  ],
];
// A page can stand in the list of another folder: it then gives its own.
const place = (folder, file) => (file.includes("/") ? file : folder + "/" + file);
const pages = sections.flatMap(([folder, , list]) =>
  list.map(([name, title]) => [place(folder, name), title]),
);
// The guides that also have a French file, beside the English one: algorithms.fr.md.
const translated = [
  "tutorials/empty-project",
  "tutorials/debug-your-ai",
  "tutorials/edit-the-task",
  "tutorials/curriculum-in-studio",
  "tutorials/self-play",
  "tutorials/export-from-studio",
  "tutorials/several-computers",
  "guides/team-diagnostics",
  "tutorials/connect-your-simulation",
  "reference/your-library",
  "guides/algorithms",
  "algorithms/ppo",
  "algorithms/mappo",
  "algorithms/dqn",
  "algorithms/sac",
  "algorithms/imitation",
  "tutorials/four-tanks",
  "tutorials/copy-a-controller",
  "tutorials/catch-a-booster",
  "reference/onnx",
  "tutorials/car-racing",
  "tutorials/first-agent",
  "tutorials/from-scratch",
  "tutorials/from-scratch-team",
  "tutorials/mappo-step-by-step",
  "tutorials/ppo-step-by-step",
  "tutorials/python-games",
  "tutorials/quickstart",
  "tutorials/sort-parts",
  "tutorials/read-plates",
  "tutorials/one-model-several-vehicles",
  "tutorials/storm-lstm",
  "tutorials/walking-robot",
  "tutorials/write-your-own-game",
  "tutorials/your-own-loop",
  "guides/performance",
  "guides/ship-your-agent",
  "guides/training-stability",
  "guides/troubleshooting",
  "guides/why-not-learning",
  "reference/architecture",
  "reference/benchmarks",
  "reference/blocks",
  "reference/cli",
  "reference/cmake-package",
  "reference/compatibility",
  "reference/cpp-api",
  "reference/project-files",
  "reference/studio",
  "reference/templates",
];
// What readers ask first, and the title that answers.
const library = "reference/your-library";
const questions = [
  [t("Comment créer un projet vide, à mes noms ?", "How do I make an empty project, with my names?"), "tutorials/empty-project"],
  [t("Comment brancher ma simulation, étape par étape ?", "How do I connect my simulation, step by step?"), "tutorials/connect-your-simulation"],
  [t("Que doit fournir ma DLL ?", "What must my DLL provide?"), library],
  [
    t("Comment voir ma simulation pendant que l’IA joue ?", "How do I watch my simulation while the AI plays?"),
    "tutorials/connect-your-simulation",
    t("#9-voir-le-drone-voler", "#9-watch-the-drone-fly"),
  ],
  [
    t("Comment monter la difficulté par niveaux (curriculum) ?", "How do I raise the difficulty level by level (curriculum)?"),
    "tutorials/connect-your-simulation",
    t("#10-monter-la-difficulté-par-niveaux", "#10-raise-the-difficulty-level-by-level"),
  ],
  [
    t("Comment déclarer les observations ?", "How do I declare the observations?"),
    library,
    t("#déclarer-les-observations", "#declare-the-observations"),
  ],
  [
    t("Comment déclarer les actions ?", "How do I declare the actions?"),
    library,
    t("#déclarer-les-actions", "#declare-the-actions"),
  ],
  [
    t("Comment déclarer les récompenses ?", "How do I declare the rewards?"),
    library,
    t("#déclarer-les-récompenses", "#declare-the-rewards"),
  ],
  [
    t("Comment dire que la partie est finie ?", "How do I say that the game is over?"),
    library,
    t("#dire-si-lépisode-est-fini", "#say-whether-the-episode-is-over"),
  ],
  [
    t("Que puis-je changer sans recompiler ?", "What can I change without a rebuild?"),
    library,
    t("#ce-qui-demande-de-recompiler", "#what-needs-a-rebuild"),
  ],
  [t("Mon programme est en Python. Que dois-je écrire ?", "My program is in Python. What do I write?"), "tutorials/python-games"],
  [t("Quel algorithme choisir ?", "Which algorithm do I choose?"), "guides/algorithms"],
  [t("Pourquoi mon IA n’apprend-elle pas ?", "Why does my AI not learn?"), "tutorials/debug-your-ai"],
  [
    t("Comment revoir les essais ratés ?", "How do I watch the failed trials?"),
    "tutorials/debug-your-ai",
    t("#6-regarder-les-vols-ratés", "#6-watch-the-failed-flights"),
  ],
  [t("Comment entraîner une IA contre elle-même ?", "How do I train an AI against itself?"), "tutorials/self-play"],
  [t("Comment entraîner une IA sur plusieurs PC ?", "How do I train an AI on several PCs?"), "tutorials/several-computers"],
  [t("Comment mettre l’IA dans mon programme ?", "How do I put the AI in my program?"), "guides/ship-your-agent"],
  [t("Comment utiliser mon IA en Python, avec ONNX ?", "How do I use my AI from Python, with ONNX?"), "reference/onnx", t("#essayer-pong-en-python", "#try-pong-with-python")],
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
// A Markdown file cut at its titles, for the search.
function passages(id, page, source) {
  const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const used = new Set();
  const list = [{ id, page, title: page, anchor: "", head: plain(page), body: "" }];
  // A line that starts with # is a comment inside a block of code.
  let code = false;
  for (const line of source.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    if (line.startsWith("```")) code = !code;
    const [, title] = (!code && line.match(/^#{1,6} (.+)$/)) || [];
    if (!title) list.at(-1).body += plain(line) + "\n";
    else {
      const text = title.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").trim();
      const anchor = "#" + name(text, used);
      if (line.startsWith("# ")) list[0].anchor = "";
      else list.push({ id, page, title: text, anchor, head: plain(text), body: "" });
    }
  }
  return list;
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
  const help = new URLSearchParams(location.search).get("section") === "help";
  const heading = help ? t("Dépannage", "Troubleshooting") : t("Toute la documentation", "All the documentation");
  const intro = help
    ? t("Choisissez le problème rencontré pour voir ce qu’il faut vérifier.",
        "Choose the problem you have to see what to check.")
    : t("Partez d’une question fréquente, ou cherchez un mot dans toutes les pages.",
        "Start from a common question, or search for a word in all the pages.");
  if (help) describe(heading + " · PPOStudio", intro, "section=help");
  else describe();
  node(main, "h1", heading);
  node(main, "p", intro, "intro");
  const field = node(main, "div", "", "doc-search");
  const caption = node(field, "label", t("Rechercher", "Search"));
  caption.htmlFor = "find-chapter";
  const search = node(field, "input");
  search.id = caption.htmlFor;
  search.type = "search";
  search.placeholder = help ? t("Score, vitesse, erreur…", "Score, speed, error…") : t("récompense, task.json, CMake…", "reward, task.json, CMake…");
  const status = node(field, "p", "", "doc-count");
  status.setAttribute("role", "status");
  const symptoms = [
    ["tutorials/debug-your-ai", t("L’IA n’apprend pas : trouver la cause avec un exemple", "The AI does not learn: find the cause with an example")],
    ["troubleshooting", t("Une commande ou la compilation échoue", "A command or build fails")],
    ["why-not-learning", t("Le score ne progresse pas", "The score is not improving")],
    ["training-stability", t("Le score chute pendant l’entraînement", "The score drops during training")],
    ["team-diagnostics", t("Un membre de l’équipe ne semble rien faire", "A member of the team seems to do nothing")],
    ["performance", t("La simulation ou l’entraînement est trop lent", "Simulation or training is too slow")],
  ];
  const shelves = node(main, "div", "", "shelves");
  const entries = help ? [["guides", t("Problèmes fréquents", "Common problems"), symptoms]] : sections;
  const asked = help ? [] : questions;
  const normalize = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const aliases = {
    "guides/algorithms": "ppo mappo dqn sac imitation",
    ppo: "algorithme gae avantage clip acteur critique",
    mappo: "algorithme equipe team",
    dqn: "algorithme valeur q replay",
    sac: "algorithme entropie temperature",
    imitation: "algorithme behavioural cloning professeur teacher",
    blocks: "dense lstm gru conv2d conv1d convolution attention",
    cli: "ppokit-run ppokit-studio ppokit-viewer train eval play export report",
    "read-plates": "plates plaque immatriculation imitation ppo conv2d image images lire reconnaitre caracteres ocr",
    "one-model-several-vehicles": "flightcontrol3d avion avions aircraft dynamic range dynamic_range plusieurs machines vehicules limites relatif",
    "sort-parts": "dqn conv2d image images",
    "four-tanks": "sac",
    "storm-lstm": "gru memoire",
    "ship-your-agent": "agent.h ppokit-run policy_act",
    "tutorials/ppo-step-by-step": "algorithme",
    "tutorials/mappo-step-by-step": "algorithme equipe",
    "walking-robot": "walker marche",
    "car-racing": "gymnasium car",
    "first-agent": "pong",
    "connect-your-simulation": "drone task.json environment.cpp sdk c++ reset step teacher agent.h viewer visualiser curriculum niveaux levels studio",
    quickstart: "pong",
    "debug-your-ai": "deboguer debogage debug bug erreur check environment watch replay oubli forgetting rehearsals curriculum drone",
    "edit-the-task": "modifier editer changer ajouter supprimer recompense reward poids weight observation action task.json tache starbot",
    "curriculum-in-studio": "niveaux levels stages etapes pong rehearsals promotion",
    "self-play": "duel adversaire opponent competition.json ppokit_opponent",
    "several-computers": "reseau network worker ppokit-worker distribue distributed ordinateur computer partager share deporter",
    "export-from-studio": "c99 agent.h export policy_act",
    onnx: "onnxruntime pytorch python export-onnx import-onnx exporter importer stable-baselines3",
    "team-diagnostics": "mappo equipe entropy entropie role cosine starteam",
    troubleshooting: "error erreur",
    performance: "vitesse speed",
    "your-own-loop": "sdk c++",
    "python-games": "gymnasium",
    "your-library": "observation action reward recompense metrics task.json environment.cpp reset step sdk c++",
    "project-files": "task.json network.json training.json curriculum.json project.json eval",
  };
  const chapters = [];
  if (asked.length) {
    const part = node(shelves, "div", "", "asked");
    node(part, "h2", t("Vos questions", "Your questions"));
    const grid = node(part, "div");
    for (const [question, page, title = ""] of asked)
      chapters.push([link(grid, question, at(page, title)), normalize(question + " " + page)]);
    // The first six questions are shown. The others wait for a click or for a search.
    const others = asked.length - 6;
    if (others > 1) {
      part.classList.add("short");
      const all = node(part, "button", t(`Voir les ${others} autres questions`, `Show the ${others} other questions`));
      all.type = "button";
      all.onclick = () => part.classList.remove("short");
    }
  }
  for (const [folder, title, list] of entries) {
    const part = node(shelves, "div");
    node(part, "h2", title);
    const grid = node(part, "div", "", "shelf");
    for (const [file, title] of list) {
      const id = place(folder, file);
      const anchor = link(grid, title, at(id));
      // In French, only a page that exists in English alone says so.
      if (lang === "fr" && !translated.includes(id)) node(anchor, "span", "en anglais").lang = "fr";
      chapters.push([anchor, normalize([title, id, aliases[file] || ""].join(" "))]);
    }
  }
  // The text of the pages, loaded at the first search: each title with what stands under it.
  const found = node(shelves, "div", "", "found");
  node(found, "h2", t("Dans le texte des pages", "In the text of the pages"));
  const lines = node(found, "div");
  let texts;
  const load = () =>
    (texts ??= Promise.all(
      entries.flatMap(([folder, , list]) =>
        list.map(async ([file, title]) => {
          const id = place(folder, file);
          const french = lang === "fr" && translated.includes(id);
          const answer = await fetch("manual/" + id + (french ? ".fr.md" : ".md"), { cache: "no-cache" });
          return answer.ok ? passages(id, title, french ? t(await answer.text()) : await answer.text()) : [];
        }),
      ),
    ).then((all) => all.flat()));
  let latest = 0;
  // The best passages: the word in the title first, then where it comes back most.
  async function look(words) {
    const turn = ++latest;
    if (!words[0] || words.join("").length < 2) return [];
    const all = await load().catch(() => ((texts = null), []));
    if (turn !== latest) return;
    const score = ({ head, body }) =>
      words.reduce((sum, word) => sum + (head.includes(word) ? 20 : 0) + Math.min(9, body.split(word).length - 1), 0);
    // A page already found by its title is not named twice.
    const listed = new Set(chapters.filter(([a]) => !a.hidden).map(([a]) => a.href));
    return all
      .filter(({ id, anchor }) => anchor || !listed.has(new URL(at(id), location.href).href))
      .filter(({ head, body }) => words.every((word) => (head + " " + body).includes(word)))
      .map((one) => [score(one), one])
      .sort(([a], [b]) => b - a)
      .slice(0, 12)
      .map(([, one]) => one);
  }
  // The count answers a search: an empty box has nothing to count.
  function tell(count) {
    status.textContent = !search.value.trim()
      ? ""
      : count
        ? count + " " + (count === 1 ? t("résultat", "result") : t("résultats", "results"))
        : t("Aucun résultat. Essayez un autre mot.", "No results. Try another word.");
  }
  async function filter() {
    const words = normalize(search.value).trim().split(/\s+/);
    if (words[0]) shelves.querySelector(".asked")?.classList.remove("short");
    let count = 0;
    for (const [anchor, terms] of chapters) {
      anchor.hidden = !words.every((word) => terms.includes(word));
      if (!anchor.hidden) count++;
    }
    for (const part of shelves.children) part.hidden = part !== found && !part.querySelector("a:not([hidden])");
    tell(count);
    const hits = await look(words);
    if (!hits) return;
    lines.replaceChildren();
    for (const { id, page, title, anchor } of hits) {
      const a = link(lines, title, at(id, anchor));
      if (page !== title) node(a, "span", page);
    }
    found.hidden = !hits.length;
    tell(count + hits.length);
  }
  search.addEventListener("input", filter);
  search.value = new URLSearchParams(location.search).get("q") || "";
  filter();
}
// The languages of the code of the guides: their name, and how code.js colours them.
const kinds = {
  cpp: ["C++", "c"],
  c: ["C", "c"],
  python: ["Python", "py"],
  json: ["JSON", "json"],
  cmake: ["CMake", "sh"],
  sh: ["Terminal", "sh"],
  bash: ["Terminal", "sh"],
  powershell: ["PowerShell", "sh"],
};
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
      const a = link(menu, name, at(place(folder, id)));
      if (place(folder, id) === page) a.setAttribute("aria-current", "page");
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
  // A guide with few parts (the Studio has three) lists the titles under them too.
  let parts = article.querySelectorAll("h2");
  if (parts.length < 4) parts = article.querySelectorAll("h2, h3");
  if (parts.length > 3) {
    const here = document.createElement("details");
    here.open = menu.open;
    node(here, "summary", t("Sur cette page", "On this page"));
    for (const title of parts)
      link(here, title.textContent, "#" + title.id, title.tagName === "H3" ? "under" : "");
    menu.open = false;
    menu.before(here);
  }
  for (const a of article.querySelectorAll("a[href]"))
    a.setAttribute("href", resolve(a.getAttribute("href"), page));
  for (const img of article.querySelectorAll("img")) {
    img.src = resolve(img.getAttribute("src"), page);
    img.loading = "lazy";
  }
  // A short name is never cut in a table; a long line of code is.
  for (const code of article.querySelectorAll(":is(th, td) code"))
    if (/^\S{1,20}$/.test(code.textContent)) code.className = "word";
  for (const table of article.querySelectorAll("table")) {
    // On a phone a row becomes a block, and from three columns on each cell says its column.
    // A comparison keeps its grid. So do two columns when one holds only a number or a short word: they fit.
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    const cells = [...table.querySelectorAll("tbody td")];
    const longest = (column) =>
      Math.max(...cells.filter((cell) => cell.cellIndex === column).map((cell) => cell.textContent.trim().length));
    if (!table.closest(".versus") && (heads.length !== 2 || Math.min(longest(0), longest(1)) > 7)) {
      table.className = "stacked";
      if (heads.length > 2)
        for (const cell of cells)
          if (cell.cellIndex && heads[cell.cellIndex]) cell.dataset.label = heads[cell.cellIndex];
    }
    const box = document.createElement("div");
    box.className = "wide";
    box.tabIndex = 0;
    table.replaceWith(box);
    box.append(table);
  }
  for (const pre of article.querySelectorAll("pre")) {
    const tag = pre.firstChild.className.replace("language-", "");
    const [title, kind] = kinds[tag] || [t("Texte", "Text"), "text"];
    pre.replaceWith(
      codeBlock(
        document.createElement("div"),
        pre.textContent.trimEnd(),
        title,
        lang === "fr",
        { kind },
      ),
    );
  }
  // The tables and the code are set before the films are asked for: the page is never wider than the screen while it waits.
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
  if (page === "tutorials/connect-your-simulation") {
    article.prepend(Journey.label(article, "connect"));
    Journey.next(article, "connect");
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
