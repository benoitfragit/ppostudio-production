"use strict";
const $ = (s) => document.querySelector(s);
const lang = (
  new URLSearchParams(location.search).get("lang") || navigator.language
).startsWith("fr")
  ? "fr"
  : "en";
const t = (fr, en) => (lang === "fr" ? fr : en);
const local = (pair) => t(...pair);
document.documentElement.lang = lang;
const main = $("main");
function node(parent, tag, text = "", cls = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  parent.append(e);
  return e;
}
function link(parent, label, href, cls = "") {
  const a = node(parent, "a", label, cls);
  a.href = href;
  return a;
}
function button(parent, label, action, cls = "") {
  const b = node(parent, "button", label, cls);
  b.onclick = action;
  return b;
}
const names = {
  tutorials: t("Tutoriels", "Tutorials"),
  examples: t("Exemples", "Examples"),
  reference: t("Référence", "Reference"),
};
for (const [id, title] of Object.entries(names))
  link($("#menu"), title, "#" + id);
link(
  $("#menu"),
  t("Guides rapides", "Quick guides"),
  "guides.html?lang=" + lang,
);
$("#locale").textContent = t("EN", "FR");
$("#download").textContent = t("Téléchargements", "Downloads") + " ↓";
for (const a of document.querySelectorAll(".brand,#download"))
  a.href += "?lang=" + lang;
const tutorials = ["pong", "starbot", "starteam", "flappy"];
const projects = {
  pong: [
    "Pong",
    "Studio · PPO",
    t(
      "Renvoyer cinq fois la balle. Configuration seule, à utiliser avec les bibliothèques de Pong installées.",
      "Return the ball five times. Configuration only, for use with the installed Pong libraries.",
    ),
  ],
  starbot: [
    "Starbot",
    "C++ · PPO",
    t(
      "Guider un robot dans un passage étroit avec une difficulté progressive.",
      "Guide a robot through a narrow opening using a curriculum.",
    ),
  ],
  starteam: [
    "Starteam",
    "C++ · MAPPO",
    t(
      "Un robot maintient la porte ouverte pendant que son partenaire rejoint l’étoile.",
      "One robot holds the door open while the other reaches the star.",
    ),
  ],
  flappy: [
    "Flappy",
    "Python · PPO",
    t(
      "Brancher un environnement Gymnasium et apprendre à franchir les obstacles.",
      "Connect a Gymnasium environment and learn to clear obstacles.",
    ),
  ],
  catch: [
    "Catch",
    "C++ · Hosted Trainer",
    t(
      "Intercepter une balle sans céder le contrôle de la boucle du jeu.",
      "Catch a falling ball while keeping the game loop.",
    ),
  ],
  walker: [
    "Walker",
    "C++ · MuJoCo",
    t(
      "Apprendre à marcher puis à courir. La compilation télécharge MuJoCo et, avec la fenêtre, GLFW. Windows et Linux x64.",
      "Learn to walk and run. The build downloads MuJoCo and, for the window, GLFW. Windows and Linux x64.",
    ),
  ],
  cart: [
    "Cart",
    "C++ · PPO",
    t(
      "Doser une force continue pour arrêter un chariot sur la cible.",
      "Apply a continuous force to stop a cart on target.",
    ),
  ],
  lander: [
    "Lander",
    "C++ · PPO",
    t(
      "Choisir quand allumer le moteur pour se poser en douceur.",
      "Choose when to fire the engine to land softly.",
    ),
  ],
  flappyteam: [
    "Flappy Team",
    "Python · MAPPO",
    t(
      "Piloter deux oiseaux avec un acteur partagé et un critique centralisé.",
      "Control two birds with a shared actor and a centralized critic.",
    ),
  ],
};
const files = {};
const json = async (path) => {
  if (!files[path]) {
    const res = await fetch(path + ".json");
    if (!res.ok) throw Error(path);
    files[path] = await res.json();
  }
  return files[path];
};
const chips = {
  cli: "CLI",
  files: t("Fichiers", "Files"),
  cpp: "C++ / CMake",
  troubleshooting: t("Dépannage", "Troubleshooting"),
};
function heading(parent, title, sub, eyebrow) {
  document.title = title + " · PPOStudio";
  node(parent, "small", eyebrow || "PPOStudio 1.3.0");
  node(parent, "h1", title);
  if (sub) node(parent, "p", sub, "intro");
}
function progress(id) {
  try {
    const data = JSON.parse(localStorage.getItem("learn-1.3-" + id));
    return Array.isArray(data) ? data.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}
function kit(parent, id) {
  const a = link(
    parent,
    (id === "pong"
      ? t("Configuration", "Configuration")
      : t("Exemple", "Example")) + " ZIP ↓",
    "examples/" + id + ".zip",
    "cta",
  );
  a.download = id + ".zip";
}
function cards(parent, lessons) {
  const grid = node(parent, "div", "", "cards");
  for (const [id, [name, tech, desc]] of Object.entries(projects)) {
    if (lessons && !tutorials.includes(id)) continue;
    const a = link(
      grid,
      "",
      lessons ? "#lesson/" + id : "#example/" + id,
      "card",
    );
    const cover = { walker: "robot", flappyteam: "flappy" }[id] || id;
    if (!["catch", "cart", "flappyteam"].includes(id)) {
      const img = node(a, "img");
      img.src = "replays/" + cover + ".jpg";
      img.alt = "";
    } else
      node(
        a,
        "div",
        id === "cart"
          ? "←  ▣  →"
          : id === "catch"
            ? "Act( )  →  Learn( )"
            : "π(a | o)  ×  2",
        "symbol",
      );
    const content = node(a, "div", "", "details");
    node(content, "small", tech);
    node(content, "h2", name + " →");
    node(
      content,
      "p",
      lessons && id === "pong"
        ? t(
            "Lancez la démo, créez un projet, puis testez votre agent et exportez-le en C99.",
            "Start the demo, create a project, test the agent and export it to C99.",
          )
        : desc,
    );
    if (lessons) {
      const steps = files["lessons/" + id].steps;
      const count = progress(id).length;
      node(
        content,
        "b",
        count
          ? count +
              " / " +
              steps.length +
              t(" étapes validées", " steps completed")
          : steps.length + t(" étapes →", " steps →"),
      );
    }
  }
}
function snippet(parent, code, title) {
  const block = node(parent, "div", "", "sample");
  const bar = node(block, "div", "", "bar");
  node(bar, "span", title || t("Exemple", "Example"));
  const pre = node(block, "pre");
  node(pre, "code", code);
  const btn = button(bar, t("Copier", "Copy"), async () => {
    try {
      await navigator.clipboard.writeText(code);
      btn.textContent = t("Copié ✓", "Copied ✓");
    } catch {
      window.getSelection().selectAllChildren(pre);
      btn.textContent = t("Sélectionné", "Selected");
    }
  });
  btn.setAttribute("aria-live", "polite");
}
async function lesson(parent, id, number) {
  const data = await json("lessons/" + id);
  const steps = data.steps,
    n = Math.max(1, Math.min(steps.length, Number.parseInt(number, 10) || 1));
  const step = steps[n - 1];
  const url = (i) => "#lesson/" + id + "/" + i;
  const done = new Set(progress(id));
  const [name, tech] = projects[id];
  link(parent, "← " + names.tutorials, "#tutorials");
  heading(
    parent,
    local(data.title),
    local(data.summary),
    name + "  /  " + tech,
  );
  const actions = node(parent, "div", "", "actions");
  link(
    actions,
    t("Explorer les fichiers", "Browse files"),
    "#example/" + id + "/README.md?step=" + n,
    "outline",
  );
  kit(actions, id);
  const split = node(parent, "div", "", "split");
  const aside = node(split, "aside");
  const status = node(aside, "small");
  const meter = node(aside, "progress");
  meter.max = steps.length;
  const items = steps.map((s, i) =>
    link(aside, "", url(i + 1), n === i + 1 ? "active" : ""),
  );
  items[n - 1].setAttribute("aria-current", "step");
  const page = node(split, "article");
  node(page, "small", t("Étape ", "Step ") + n + " / " + steps.length);
  node(page, "h2", local(step.title));
  node(page, "p", local(step.body));
  if (step.image) {
    const show = button(
      page,
      "",
      () => {
        $("dialog img").src = img.src;
        $("dialog img").alt = img.alt;
        $("dialog").showModal();
      },
      "figure",
    );
    const img = node(show, "img");
    img.src = "figures/" + step.image;
    img.alt = local(step.title);
  }
  if (step.file)
    link(
      page,
      t("Ouvrir ", "Open ") + step.file + " →",
      "#example/" + id + "/" + step.file + "?step=" + n,
      "source",
    );
  if (step.code)
    snippet(
      page,
      step.code,
      step.windows ? "Linux" : t("À utiliser", "Example"),
    );
  if (step.windows) snippet(page, step.windows, "PowerShell");
  const verify = node(page, "div", "", "check");
  node(verify, "small", t("À vérifier", "Checkpoint"));
  node(verify, "p", local(step.check));
  const save = node(page, "label");
  const box = node(save, "input");
  box.type = "checkbox";
  box.checked = done.has(n);
  save.append(t("Étape réussie", "Step completed"));
  const note = node(page, "p", "", "note");
  function refresh() {
    status.textContent =
      done.size + " / " + steps.length + t(" validées", " completed");
    meter.value = done.size;
    items.forEach(
      (a, i) =>
        (a.textContent =
          (done.has(i + 1) ? "✓ " : String(i + 1).padStart(2, "0") + "  ") +
          local(steps[i].title)),
    );
  }
  refresh();
  box.onchange = () => {
    if (box.checked) done.add(n);
    else done.delete(n);
    refresh();
    try {
      localStorage.setItem("learn-1.3-" + id, JSON.stringify([...done]));
      note.textContent = t(
        "Progression enregistrée sur cet appareil.",
        "Progress saved on this device.",
      );
    } catch {
      note.textContent = t(
        "Enregistrement local indisponible.",
        "Local storage unavailable.",
      );
    }
  };
  const buttons = node(page, "div", "", "actions");
  if (n > 1)
    link(buttons, t("← Précédent", "← Previous"), url(n - 1), "outline");
  if (n < steps.length)
    link(buttons, t("Suivant →", "Next →"), url(n + 1), "cta");
  else
    link(
      buttons,
      t("Autres tutoriels →", "More tutorials →"),
      "#tutorials",
      "cta",
    );
}
async function example(parent, id, file) {
  const content = await json("examples/" + id);
  const [initial, step] = file.split("?step=");
  const back = step && /^\d+$/.test(step) ? "?step=" + step : "";
  file = initial;
  const [name, tech, desc] = projects[id];
  link(parent, "← " + names.examples, "#examples");
  heading(parent, name, desc, tech + "  /  1.3.0");
  const actions = node(parent, "div", "", "actions");
  kit(actions, id);
  if (tutorials.includes(id))
    link(
      actions,
      back
        ? t("← Revenir à l’étape ", "← Back to step ") + step
        : t("Tutoriel pas à pas →", "Step-by-step tutorial →"),
      "#lesson/" + id + (back ? "/" + step : ""),
      "outline",
    );
  node(
    parent,
    "p",
    t(
      "Les fichiers sont lisibles ici sans installation. Pour les exécuter, utilisez PPOStudio 1.3.0 et les dépendances décrites dans le README. Les binaires ne sont pas inclus.",
      "Browse without installing anything. Running the examples requires PPOStudio 1.3.0 and the dependencies in the README. No binaries included.",
    ),
    "note",
  );
  const split = node(parent, "div", "", "split");
  const nav = node(split, "aside");
  node(nav, "small", t("Fichiers", "Files"));
  if (!Object.hasOwn(content, file)) file = "README.md";
  for (const f of Object.keys(content).sort((a, b) =>
    a === "README.md" ? -1 : b === "README.md" ? 1 : a.localeCompare(b),
  )) {
    link(nav, f, "#example/" + id + "/" + f + back, file === f ? "active" : "");
  }
  const view = node(split, "article");
  if (back)
    link(
      view,
      t("← Retour au tutoriel", "← Return to tutorial"),
      "#lesson/" + id + "/" + step,
    );
  snippet(view, content[file], file);
}
async function reference(parent, focus) {
  const entries = await json("lessons/reference");
  heading(
    parent,
    t("Référence technique", "Technical reference"),
    t(
      "Recherchez une commande, un fichier de projet ou un message d’erreur.",
      "Search for commands, project files or error messages.",
    ),
  );
  const search = node(parent, "input");
  search.type = "search";
  search.placeholder =
    t("Rechercher…", "Search…") + "   ppokit-run, task.json, CMake";
  search.setAttribute("aria-label", search.placeholder);
  const filters = node(parent, "div", "", "actions");
  const list = node(parent, "div");
  let filter = "all";
  function draw() {
    list.replaceChildren();
    filters
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.value === filter)),
      );
    for (const entry of entries) {
      if (filter !== "all" && entry.group !== filter) continue;
      if (
        ![local(entry.title), local(entry.body), entry.code]
          .join(" ")
          .toLowerCase()
          .includes(search.value.trim().toLowerCase())
      )
        continue;
      const panel = node(list, "details");
      const summary = node(panel, "summary", local(entry.title));
      node(summary, "small", chips[entry.group]);
      node(panel, "p", local(entry.body));
      if (entry.code) snippet(panel, entry.code, chips[entry.group]);
      link(
        panel,
        t("Lien direct →", "Direct link →"),
        "#reference/" + entry.id,
      );
      if (entry.id === focus) {
        panel.open = true;
        panel.id = "selected";
      }
    }
    if (!list.children.length)
      node(
        list,
        "p",
        t(
          "Aucun résultat. Essayez un autre terme ou retirez le filtre.",
          "No results. Try another term or clear the filter.",
        ),
      );
  }
  for (const [key, title] of Object.entries({
    all: t("Tout", "All"),
    ...chips,
  }))
    button(
      filters,
      title,
      () => {
        filter = key;
        draw();
      },
      "outline",
    ).value = key;
  search.oninput = draw;
  draw();
}
let renderId = 0;
async function render() {
  const serial = ++renderId;
  const [route, id, ...rest] = location.hash.slice(1).split("/");
  const section =
    route === "lesson"
      ? "tutorials"
      : route === "example"
        ? "examples"
        : Object.hasOwn(names, route)
          ? route
          : "tutorials";
  $("#locale").href = "?lang=" + t("en", "fr") + location.hash;
  for (const a of $("#menu").children)
    a.classList.toggle("selected", a.hash === "#" + section);
  const root = document.createDocumentFragment();
  try {
    if (route === "lesson" && tutorials.includes(id))
      await lesson(root, id, rest[0]);
    else if (route === "example" && Object.hasOwn(projects, id))
      await example(root, id, rest.join("/"));
    else if (section === "reference") await reference(root, id);
    else if (section === "examples") {
      heading(
        root,
        t("Exemples à explorer", "Explore the examples"),
        t(
          "Ouvrez un projet pour lire son code et ses réglages ou télécharger ses fichiers.",
          "Open a project to read its code and settings or download its files.",
        ),
      );
      cards(root, false);
    } else {
      await Promise.all(tutorials.map((id) => json("lessons/" + id)));
      heading(
        root,
        t("Apprendre pas à pas", "Learn step by step"),
        t(
          "Commencez par Pong sans écrire de code, puis entraînez un robot, une équipe ou un agent Python. Chaque étape indique quoi vérifier.",
          "Start with Pong without writing code, then train a robot, a team or a Python agent. Each step includes a checkpoint.",
        ),
      );
      cards(root, true);
    }
  } catch (error) {
    node(
      root,
      "p",
      t(
        "Contenu indisponible. Rechargez la page.",
        "Content unavailable. Reload the page.",
      ),
    );
    console.error(error);
  }
  if (serial !== renderId) return;
  main.replaceChildren(root);
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  const selected = $("aside .active");
  if (selected)
    selected.parentElement.scrollTop =
      selected.getBoundingClientRect().top -
      selected.parentElement.getBoundingClientRect().top -
      56;
  if (rest.length && matchMedia("(max-width:700px)").matches)
    $("article")?.scrollIntoView();
  $("#selected")?.scrollIntoView();
}
$("dialog button").onclick = () => $("dialog").close();
addEventListener("hashchange", render);
render();
