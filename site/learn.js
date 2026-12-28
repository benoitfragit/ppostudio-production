"use strict";
const $ = (s) => document.querySelector(s);
const lang = (
  new URLSearchParams(location.search).get("lang") || navigator.language
).startsWith("fr")
  ? "fr"
  : "en";
// French sets a space that never breaks inside its quotes and before : ; ! ?
const t = (fr, en) =>
  lang === "fr"
    ? fr.replace(/« /g, "«\u00a0").replace(/ ([»:;!?%])/g, "\u00a0$1")
    : en;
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
const tutorials = ["pong", "starbot", "storm", "starteam", "flappy", "apex"];
const projects = {
  booster: [
    "Booster",
    "C++ · PPO",
    t(
      "Piloter la descente du booster pour le stabiliser entre les bras de la tour.",
      "Control the descent of the booster and stop it between the tower arms.",
    ),
  ],
  pong: [
    "Pong",
    "Studio · PPO",
    t(
      "Renvoyer cinq fois la balle. Configuration seule, à lire : Studio crée lui-même les fichiers du jeu.",
      "Return the ball five times. Configuration only, to read: Studio creates the files of the game itself.",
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
projects.apex = [
  "Apex",
  "Python · PPO",
  t(
    "Piloter une voiture de course sur des circuits toujours nouveaux, puis emporter le pilote en C.",
    "Drive a racing car on circuits that are always new, then take the driver away as C.",
  ),
];
projects.storm = [
  t("L’orage", "The storm"),
  "C++ · PPO · LSTM",
  t(
    "Un éclair montre le chemin, puis il fait noir : le vaisseau vole de mémoire, grâce à un LSTM.",
    "A flash shows the way, then it is dark: the ship flies from memory, thanks to an LSTM.",
  ),
];
const files = {};
const json = async (path) => {
  if (!files[path]) {
    const res = await fetch(path + ".json", { cache: "no-cache" });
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
  node(parent, "small", eyebrow || "PPOStudio 2");
  node(parent, "h1", title);
  if (sub) node(parent, "p", sub, "intro");
}
const temporary = new Map();
const temporaryWarning = t(
  "Progression temporaire. Elle sera perdue si vous quittez ou rechargez cette page.",
  "Temporary progress. Leaving or reloading this page will clear it.",
);
function progress(id) {
  if (temporary.has(id)) return temporary.get(id);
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
    "outline",
  );
  a.download = id + ".zip";
}
function getApp(parent) {
  link(
    parent,
    t("Télécharger PPOStudio", "Download PPOStudio"),
    "downloads.html?lang=" + lang,
    "outline",
  );
}
function getSdk(parent) {
  link(
    parent,
    t("Télécharger le SDK", "Download the SDK"),
    "downloads.html?lang=" + lang + "&product=sdk",
    "outline",
  );
}
function resume(id) {
  const data = files["lessons/" + id];
  const done = new Set(progress(id));
  const first = data.steps.findIndex((_, i) => !done.has(i + 1));
  const step = first < 0 ? 1 : first + 1;
  return { done, step, complete: first < 0 };
}
function courses(parent) {
  const recipes = {
    pong: [
      t("Entraîner ma première IA", "Train my first agent"),
      t(
        "Regardez une raquette apprendre à renvoyer la balle. Les premières étapes se font dans Studio, sans écrire de code. Ensuite, vous compilez le jeu en C++.",
        "Watch a paddle learn to return the ball. The first steps take place in Studio, without writing code. Then you build the game in C++.",
      ),
    ],
    starbot: [
      t("Guider un robot", "Guide a robot"),
      t(
        "Apprenez à Starbot à franchir une porte de plus en plus étroite.",
        "Teach Starbot to pass through an increasingly narrow door.",
      ),
    ],
    starteam: [
      t("Faire coopérer deux robots", "Teach two robots to cooperate"),
      t(
        "Un robot ouvre la porte, l’autre attrape l’étoile. Découvrez comment ils se partagent les rôles.",
        "One holds the door, the other reaches the star. Explore how roles emerge.",
      ),
    ],
    storm: [
      t("Donner une mémoire à une IA", "Give an AI a memory"),
      t(
        "Entraînez un LSTM à voler dans le noir, puis effacez sa mémoire et lisez-la.",
        "Train an LSTM to fly in the dark, then erase its memory and read it.",
      ),
    ],
    flappy: [
      t("Connecter un jeu Python", "Connect a Python game"),
      t(
        "Branchez un jeu Gymnasium et entraînez un oiseau à éviter les tuyaux.",
        "Connect a Gymnasium game and teach a bird to avoid the pipes.",
      ),
    ],
    apex: [
      t("Piloter une voiture de course", "Drive a racing car"),
      t(
        "Transformez une route en huit nombres et entraînez un pilote qui finit ses tours.",
        "Turn a road into eight numbers and train a driver that finishes its laps.",
      ),
    ],
  };
  let last;
  try {
    last = localStorage.getItem("last-course");
  } catch {}
  const current =
    tutorials.find(
      (id) => id === last && resume(id).done.size && !resume(id).complete,
    ) ||
    tutorials.find((id) => resume(id).done.size && !resume(id).complete) ||
    "pong";
  if (temporary.size) node(parent, "p", temporaryWarning, "note");
  const grid = node(parent, "div", "", "cards courses");
  for (const id of [current, ...tutorials.filter((i) => i !== current)]) {
    const [name, tech] = projects[id];
    const { done, step, complete } = resume(id);
    const featured = id === current;
    const url = "#lesson/" + id + (step > 1 ? "/" + step : "");
    const a = link(grid, "", url, "card " + (featured ? "featured" : ""));
    const desc = node(a, "div", "", "details");
    const total = files["lessons/" + id].steps.length;
    node(
      desc,
      "small",
      name + "  ·  " + tech + "  ·  " + total + t(" étapes", " steps"),
    );
    node(desc, "h2", recipes[id][0]);
    node(desc, "p", recipes[id][1]);
    if (done.size) {
      const meter = node(desc, "progress");
      meter.max = total;
      meter.value = done.size;
      meter.setAttribute("aria-label", name);
    }
    const action = complete
      ? t("Revoir le cours", "Review tutorial")
      : done.size
        ? t("Reprendre à l’étape ", "Resume at step ") + step
        : t("Commencer", "Start");
    node(desc, "b", action, featured ? "cta" : "");
    if (featured) {
      art(a, "replays/" + id + ".jpg");
      fromScratch(grid);
      guides(grid);
    }
  }
}
function art(card, src) {
  const img = node(node(card, "div", "", "feature-art"), "img");
  img.src = src;
  img.alt = "";
}
// The complete guide that starts from an empty folder: it is in manual/, not in lessons/.
function fromScratch(grid) {
  const a = link(
    grid,
    "",
    "manual.html?lang=" + lang + "&page=tutorials/from-scratch",
    "card featured scratch",
  );
  const desc = node(a, "div", "", "details");
  node(
    desc,
    "small",
    t(
      "Partir de zéro  ·  C++ + Studio  ·  guide en anglais",
      "From scratch  ·  C++ + Studio  ·  complete guide",
    ),
  );
  node(desc, "h2", t("Créer un jeu et son IA", "Make a game and its AI"));
  node(
    desc,
    "p",
    t(
      "Partez d’un dossier vide. Écrivez le jeu en C++, dessinez le réseau dans Studio, puis entraînez votre agent.",
      "Start from an empty folder. Write the game in C++, draw the network in Studio, then train your agent.",
    ),
  );
  node(desc, "b", t("Commencer", "Start"), "outline");
  art(a, "tour/scratch-code.jpg");
}
// A complete guide of manual/, listed with the lessons.
function guide(grid, page, kind, title, text) {
  const a = link(
    grid,
    "",
    "manual.html?lang=" + lang + "&page=tutorials/" + page,
    "card",
  );
  const desc = node(a, "div", "", "details");
  node(desc, "small", kind);
  node(desc, "h2", title);
  node(desc, "p", text);
  node(desc, "b", t("Commencer", "Start"));
}
function guides(grid) {
  guide(
    grid,
    "catch-a-booster",
    t(
      "Booster  ·  C++ + Studio · PPO  ·  guide complet",
      "Booster  ·  C++ + Studio · PPO  ·  complete guide",
    ),
    t("Rattraper un booster en plein vol", "Catch a booster in mid-air"),
    t(
      "Il tombe à plat, se redresse, freine, et finit entre les bras d’une tour. Dessinez son réseau à la souris et entraînez-le en moins d’une minute.",
      "It falls flat, turns upright, brakes, and ends between the arms of a tower. Draw its network with the mouse and train it in less than a minute.",
    ),
  );
  guide(
    grid,
    "sort-parts",
    t(
      "Convoyeur  ·  C++ · DQN  ·  guide en anglais",
      "Conveyor  ·  C++ · DQN  ·  complete guide",
    ),
    t("Trier des pièces en vidéo", "Sort parts from a video"),
    t(
      "Une caméra filme un convoyeur. L’IA reconnaît vis, écrous, rondelles, engrenages et défauts, et oriente le tri.",
      "A camera films a conveyor. The AI recognises screws, nuts, washers, gears and defects, and steers the sorting gate.",
    ),
  );
  guide(
    grid,
    "four-tanks",
    t(
      "Quatre cuves  ·  C++ · SAC  ·  guide complet",
      "Four tanks  ·  C++ · SAC  ·  complete guide",
    ),
    t("Tenir le niveau de quatre cuves", "Hold the levels of four tanks"),
    t(
      "Deux pompes, des tuyaux croisés, des capteurs imprécis. L’IA règle la puissance des pompes, puis se mesure à un régulateur PID.",
      "Two pumps, crossed pipes, noisy sensors. The AI sets the power of the pumps, then is compared with a PID controller.",
    ),
  );
  guide(
    grid,
    "copy-a-controller",
    t(
      "Quatre cuves  ·  C++ · Imitation  ·  guide complet",
      "Four tanks  ·  C++ · Imitation  ·  complete guide",
    ),
    t(
      "Copier un régulateur, puis faire mieux",
      "Copy a controller, then do better",
    ),
    t(
      "L’IA copie un régulateur PID en quelques secondes, sans récompense, puis continue seule pour le dépasser.",
      "The AI copies a PID controller in a few seconds, without rewards, then goes on alone to do better.",
    ),
  );
}
function snippet(parent, code, title, source = false) {
  const block = node(parent, "div", "", "sample");
  const bar = node(block, "div", "", "bar");
  node(bar, "span", title || t("Commande", "Command"));
  const pre = node(block, "pre");
  node(pre, "code", code);
  if (source) {
    pre.classList.toggle("nowrap", !matchMedia("(max-width:760px)").matches);
    const wrap = button(bar, "", () => {
      pre.classList.toggle("nowrap");
      update();
    });
    function update() {
      wrap.textContent = pre.classList.contains("nowrap")
        ? t("Retour à la ligne", "Wrap lines")
        : t("Lignes entières", "Unwrap lines");
    }
    update();
  }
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
  return block;
}
function commands(parent, step) {
  if (!step.windows) {
    if (step.code) snippet(parent, step.code);
    return;
  }
  let os = navigator.userAgent.includes("Windows") ? "Windows" : "Linux";
  try {
    os = localStorage.getItem("preferred-os") || os;
  } catch {}
  const tabs = node(parent, "div", "", "platform");
  const target = node(parent, "div");
  const choose = (key) => {
    target.replaceChildren();
    for (const button of tabs.children)
      button.setAttribute("aria-pressed", String(button.textContent === key));
    snippet(
      target,
      key === "Linux" ? step.code : step.windows,
      key === "Linux" ? "Terminal" : "PowerShell",
    );
  };
  for (const key of ["Linux", "Windows"])
    button(tabs, key, () => {
      choose(key);
      try {
        localStorage.setItem("preferred-os", key);
      } catch {}
    });
  choose(os);
}
function picker(parent, items, index, label) {
  const select = node(parent, "select", "", "picker");
  select.setAttribute("aria-label", label);
  for (const [text, href] of items) node(select, "option", text).value = href;
  select.selectedIndex = index;
  select.onchange = () => (location.hash = select.value);
  return select;
}
async function lesson(parent, id, number) {
  const data = await json("lessons/" + id);
  const steps = data.steps,
    n = Math.max(1, Math.min(steps.length, Number.parseInt(number, 10) || 1));
  const step = steps[n - 1],
    url = (i) => "#lesson/" + id + "/" + i;
  const done = new Set(progress(id));
  const [name, tech] = projects[id];
  const title = local(step.title);
  document.title = title + " · " + name + " · PPOStudio";
  const row = node(parent, "div", "", "crumb");
  link(row, "← " + names.tutorials, "#tutorials");
  node(row, "span", "/");
  node(row, "strong", name);
  const setup = node(parent, "details", "", "setup");
  node(setup, "summary", t("Préparer le projet", "Before you start"));
  node(setup, "p", local(data.summary));
  const actions = node(setup, "div", "", "actions");
  link(
    actions,
    t("Explorer les fichiers", "Browse files"),
    "#example/" + id + "/README.md?step=" + n,
    "outline",
  );
  kit(actions, id);
  const split = node(parent, "div", "", "split reader");
  const aside = node(split, "aside");
  node(aside, "strong", name + " · " + tech);
  const status = node(aside, "span", "", "muted");
  const meter = node(aside, "progress");
  meter.max = steps.length;
  meter.setAttribute("aria-label", name);
  const items = steps.map((s, i) =>
    link(aside, "", url(i + 1), n === i + 1 ? "active" : ""),
  );
  items[n - 1].setAttribute("aria-current", "step");
  const page = node(split, "article");
  const jump = picker(
    page,
    steps.map((s, i) => [
      i + 1 + " / " + steps.length + "   " + local(s.title),
      url(i + 1),
    ]),
    n - 1,
    t("Toutes les étapes", "All steps"),
  );
  const line = node(page, "div", "", "stepIndex");
  node(line, "small", t("Étape ", "Step ") + n + " / " + steps.length);
  const dots = node(line, "div", "", "dots");
  const pins = steps.map((s, i) => link(dots, "", url(i + 1)));
  pins.forEach((pin, i) => {
    pin.setAttribute("aria-label", local(steps[i].title));
    pin.title = local(steps[i].title);
  });
  node(page, "h1", title);
  if (n === 1) {
    const hint = node(page, "div", "", "start");
    if (id === "pong") {
      node(
        hint,
        "p",
        t(
          "L’application suffit pour commencer. À partir de l’étape 3, il faut le SDK, CMake 3.21 ou plus récent et un compilateur C++17.",
          "The application is enough to start. From step 3 you’ll need the SDK, CMake 3.21 or newer and a C++17 compiler.",
        ),
      );
      getApp(hint);
    } else {
      const appOnly = id === "flappy" || id === "apex";
      node(
        hint,
        "p",
        appOnly
          ? t(
              "Il vous faut l’application et cet exemple, extraits tous les deux.",
              "You need the application and this example, both extracted.",
            )
          : t(
              "Il vous faut le SDK et cet exemple, extraits tous les deux.",
              "You need the SDK and this example, both extracted.",
            ),
      );
      const both = node(hint, "div", "", "actions");
      (appOnly ? getApp : getSdk)(both);
      kit(both, id);
    }
  }
  node(page, "p", local(step.body), "bodytext");
  if (step.instructions?.length) {
    const list = node(page, "ol");
    for (const text of step.instructions) node(list, "li", local(text));
  }
  if (step.sdk) getSdk(node(page, "div", "", "actions"));
  if (step.words) {
    const words = node(page, "dl", "", "words");
    for (const [word, meaning] of step.words) {
      node(words, "dt", local(word));
      node(words, "dd", local(meaning));
    }
  }
  if (step.network) networkFilm(page, id);
  if (step.play) stormDemo(page);
  for (const [film, height, words] of step.films || []) {
    const box = node(page, "div", "", "film");
    const video = moving(box, "replays/" + film, local(words));
    [video.height, video.controls] = [height, true];
    onScreen.observe(video);
    node(page, "p", local(words));
  }
  if (step.write) snippet(page, step.write[1], step.write[0]);
  commands(page, step);
  if (step.file)
    link(
      page,
      t("Ouvrir ", "Open ") + step.file,
      "#example/" + id + "/" + step.file + "?step=" + n,
      "source",
    );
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
    img.alt = title;
    node(show, "span", t("Agrandir", "Enlarge"));
  }
  const verify = node(page, "div", "", "check");
  node(verify, "small", t("Résultat attendu", "What to look for"));
  node(verify, "p", local(step.check));
  if (step.trouble) {
    const help = node(page, "details", "", "trouble");
    node(help, "summary", t("Ça ne marche pas ?", "Does it not work?"));
    for (const [seen, todo] of step.trouble) {
      node(help, "strong", local(seen));
      node(help, "p", local(todo));
    }
  }
  if (step.more) {
    const more = node(page, "div", "", "actions");
    for (const [label, href] of step.more) {
      const url = new URL(href, location.href);
      if (url.origin === location.origin) url.searchParams.set("lang", lang);
      link(more, local(label), url.href, "outline");
    }
  }
  if (step.curve) {
    node(page, "h2", t("Sa courbe chez nous", "Its curve on our computer"));
    trainingCurve(page, id);
  }
  const buttons = node(page, "div", "", "actions pager");
  if (n > 1) link(buttons, t("← Retour", "← Back"), url(n - 1), "outline");
  const save = node(buttons, "label");
  const box = node(save, "input");
  box.type = "checkbox";
  box.checked = done.has(n);
  save.append(t("Validée", "Done"));
  const note = node(
    page,
    "p",
    temporary.has(id) ? temporaryWarning : "",
    "note",
  );
  note.setAttribute("role", "status");
  const forward = link(
    buttons,
    "",
    n < steps.length ? url(n + 1) : "#tutorials",
    "cta",
  );
  const skip = link(
    page,
    n < steps.length
      ? t("Passer sans valider", "Skip this step")
      : t("Quitter sans valider", "Leave without completing"),
    forward.hash,
    "later",
  );
  function refresh() {
    forward.textContent =
      n === steps.length
        ? t("Terminer", "Finish")
        : box.checked
          ? t("Suivant", "Next")
          : t("Valider et continuer", "Complete and continue");
    skip.hidden = box.checked;
    status.textContent =
      done.size +
      " / " +
      steps.length +
      t(" étapes validées", " steps completed");
    meter.value = done.size;
    items.forEach((a, i) => {
      a.replaceChildren();
      node(a, "span", done.has(i + 1) ? "✓" : String(i + 1));
      a.append(local(steps[i].title));
      a.classList.toggle("done", done.has(i + 1));
      pins[i].className =
        i === n - 1 ? "current" : done.has(i + 1) ? "done" : "";
      jump.options[i].textContent =
        (done.has(i + 1) ? "✓ " : "") +
        (i + 1) +
        " / " +
        steps.length +
        "   " +
        local(steps[i].title);
    });
  }
  refresh();
  box.onchange = () => {
    if (box.checked) done.add(n);
    else done.delete(n);
    refresh();
    try {
      localStorage.setItem("learn-1.3-" + id, JSON.stringify([...done]));
      localStorage.setItem("last-course", id);
      temporary.delete(id);
      note.textContent = t(
        "Progression enregistrée sur cet appareil.",
        "Progress saved on this device.",
      );
    } catch {
      temporary.set(id, [...done]);
      note.textContent = temporaryWarning;
    }
  };
  forward.onclick = () => {
    if (!box.checked) {
      box.checked = true;
      box.onchange();
    }
  };
}
function algorithms(parent) {
  link(
    node(parent, "div", "", "actions"),
    t(
      "PPO, DQN, SAC, MAPPO, imitation : quel algorithme choisir ?",
      "PPO, DQN, SAC, MAPPO, imitation: which algorithm?",
    ),
    "manual.html?lang=" + lang + "&page=guides/algorithms",
    "outline",
  );
}
function manual(parent) {
  link(
    node(parent, "div", "", "actions"),
    t("Tout lire : les guides complets", "Read it all: the complete guides"),
    "manual.html?lang=" + lang,
    "outline",
  );
}
async function example(parent, id, file) {
  const content = await json("examples/" + id);
  const [initial, step] = file.split("?step=");
  const back =
    step && /^\d+$/.test(step) && tutorials.includes(id) ? "?step=" + step : "";
  file = initial;
  const [name, tech, desc] = projects[id];
  const row = node(parent, "div", "", "crumb");
  link(row, "← " + names.examples, "example.html?lang=" + lang + "&game=" + id);
  node(row, "span", "/");
  node(row, "strong", name);
  kit(row, id);
  document.title = name + " · " + tech + " · PPOStudio";
  const split = node(parent, "div", "", "split explorer");
  const nav = node(split, "aside");
  node(nav, "strong", t("Fichiers du projet", "Project files"));
  if (!Object.hasOwn(content, file)) file = "README.md";
  const entries = Object.keys(content)
    .sort((a, b) =>
      a === "README.md" ? -1 : b === "README.md" ? 1 : a.localeCompare(b),
    )
    .map((f) => [f, "#example/" + id + "/" + f + back]);
  for (const [f, url] of entries) link(nav, f, url, file === f ? "active" : "");
  const view = node(split, "article");
  if (back)
    link(
      view,
      t("← Revenir à l’étape ", "← Back to step ") + step,
      "#lesson/" + id + "/" + step,
      "back",
    );
  else if (tutorials.includes(id))
    link(
      view,
      t("Ouvrir le tutoriel", "Open tutorial"),
      "#lesson/" + id,
      "back",
    );
  picker(
    view,
    entries,
    entries.findIndex(([f]) => f === file),
    t("Fichiers du projet", "Project files"),
  );
  node(view, "h1", name + " · " + tech);
  node(view, "p", desc);
  if (file === "README.md")
    node(
      view,
      "p",
      t(
        "Lecture libre. Pour lancer ce projet, téléchargez PPOStudio : le ZIP ne contient que les fichiers de l’exemple.",
        "Browse freely. To run the project, download PPOStudio: the ZIP holds the example files only.",
      ),
      "note",
    );
  snippet(view, content[file], file, true);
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
  // Accents, capitals and the kind of apostrophe do not matter.
  const plain = (text) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/’/g, "'")
      .toLowerCase();
  function draw() {
    // The signs around a word of a pasted message do not count.
    const wanted = plain(search.value)
      .split(/[^\p{L}\p{N}_.+/-]+/u)
      .map((word) => word.replace(/^[.\-/]+|[.\-/]+$/g, ""))
      .filter(Boolean);
    list.replaceChildren();
    filters
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.value === filter)),
      );
    for (const entry of entries) {
      if (filter !== "all" && entry.group !== filter) continue;
      const text = plain(
        [
          local(entry.title),
          local(entry.body),
          entry.code,
          entry.keywords,
        ].join(" "),
      );
      if (!wanted.every((word) => text.includes(word))) continue;
      const panel = node(list, "details");
      const summary = node(panel, "summary", local(entry.title));
      node(summary, "small", chips[entry.group]);
      node(panel, "p", local(entry.body));
      if (entry.code) snippet(panel, entry.code, chips[entry.group]);
      if (entry.more) {
        const more = node(panel, "div", "", "actions");
        for (const [label, href] of entry.more) {
          const url = new URL(href, location.href);
          if (url.origin === location.origin)
            url.searchParams.set("lang", lang);
          link(more, local(label), url.href);
        }
      }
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
          "Aucun résultat. Essayez un ou deux mots du message, ou lisez « Messages d’erreur » dans les guides complets, en anglais.",
          "No results. Try one or two words of the message, or read “Error messages” in the complete guides.",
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
  const root = document.createDocumentFragment();
  try {
    if (route === "lesson" && tutorials.includes(id))
      await lesson(root, id, rest[0]);
    else if (route === "example" && Object.hasOwn(projects, id))
      await example(root, id, rest.join("/"));
    else if (section === "reference") {
      await reference(root, id);
      manual(root);
    } else if (section === "examples") {
      location.replace("example.html?lang=" + lang);
      return;
    } else {
      await Promise.all(tutorials.map((id) => json("lessons/" + id)));
      heading(
        root,
        t("Tutoriels guidés", "Guided tutorials"),
        t(
          "Commencez par Pong pour entraîner une première politique, ou choisissez un projet C++, Python ou multi-agent. Votre progression est enregistrée sur cet appareil.",
          "Start with Pong to train your first policy, or choose a C++, Python or multi-agent project. Your progress is saved on this device.",
        ),
        t("Tutoriels", "Tutorials"),
      );
      algorithms(root);
      courses(root);
      manual(root);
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
  $("#selected")?.scrollIntoView();
}
$("dialog").setAttribute("aria-label", t("Image agrandie", "Enlarged picture"));
$("dialog button").setAttribute("aria-label", t("Fermer", "Close"));
$("dialog button").onclick = () => $("dialog").close();
addEventListener("hashchange", render);
render();
