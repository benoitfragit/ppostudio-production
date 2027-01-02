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
      "Renvoyer cinq fois la balle. Ce ZIP contient seulement la configuration, car Studio crée lui-même les fichiers du jeu.",
      "Return the ball five times. This ZIP only contains the configuration, because Studio creates the game files itself.",
    ),
  ],
  starbot: [
    "Starbot",
    "C++ · PPO",
    t(
      "Guider un robot à travers une porte de plus en plus étroite.",
      "Guide a robot through a door that gets narrower.",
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
      "Relier un jeu au format Gymnasium et apprendre à éviter les obstacles.",
      "Connect a game in the Gymnasium format and learn to avoid the obstacles.",
    ),
  ],
  catch: [
    "Catch",
    "C++ · Hosted Trainer",
    t(
      "Attraper des balles en gardant la boucle du jeu dans votre programme.",
      "Catch falling balls while your program keeps the game loop.",
    ),
  ],
  walker: [
    "Walker",
    "C++ · MuJoCo",
    t(
      "Apprendre à marcher, puis à courir. La compilation télécharge MuJoCo, ainsi que GLFW pour l’affichage. Fonctionne sous Windows et Linux x64.",
      "Learn to walk, then to run. The build downloads MuJoCo, and GLFW for the display. Works on Windows and Linux x64.",
    ),
  ],
  cart: [
    "Cart",
    "C++ · PPO",
    t(
      "Régler une force continue pour arrêter un chariot sur un repère.",
      "Adjust a continuous force to stop a cart on a mark.",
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
    "Piloter une voiture sur un circuit différent à chaque partie, puis exporter le pilote en C.",
    "Drive a car on a different track in every game, then export the driver to C.",
  ),
];
projects.storm = [
  t("L’orage", "The storm"),
  "C++ · PPO · LSTM",
  t(
    "Mémoriser le chemin montré par un éclair, puis voler dans le noir grâce à un LSTM.",
    "Remember the route shown by a flash, then fly in the dark using an LSTM.",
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
// The categories of the reference, in the order of the page.
const categories = {
  cli: t("Commandes", "Commands"),
  files: t("Fichiers du projet", "Project files"),
  cpp: t("C++ et CMake", "C++ and CMake"),
  troubleshooting: t("Dépannage", "Troubleshooting"),
};
function heading(parent, title, sub) {
  document.title = title + " · PPOStudio";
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
      : t("Exemple", "Example")) + " (ZIP)",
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
      t("Entraîner une première IA", "Train your first AI"),
      t(
        "Une raquette apprend à renvoyer la balle. Vous commencez dans Studio, sans écrire de code, puis vous compilez le jeu en C++.",
        "A paddle learns to return the ball. You start in Studio, without writing code, then you build the game in C++.",
      ),
    ],
    starbot: [
      t("Guider un robot vers une étoile", "Guide a robot to a star"),
      t(
        "Le robot Starbot apprend à passer par une porte de plus en plus étroite.",
        "The Starbot robot learns to go through a door that gets narrower.",
      ),
    ],
    starteam: [
      t("Faire coopérer deux robots", "Teach two robots to cooperate"),
      t(
        "Un robot maintient la porte ouverte pendant que l’autre va chercher l’étoile. Le tutoriel montre comment ils apprennent à se répartir les rôles.",
        "One robot holds the door open while the other goes for the star. The tutorial shows how they learn to share the roles.",
      ),
    ],
    storm: [
      t("Donner une mémoire à une IA", "Give an AI a memory"),
      t(
        "Vous entraînez un vaisseau à voler dans le noir avec un LSTM. Vous pourrez ensuite lire sa mémoire ou l’effacer.",
        "You train a ship to fly in the dark with an LSTM. You can then read its memory or erase it.",
      ),
    ],
    flappy: [
      t("Utiliser un jeu Python", "Use a Python game"),
      t(
        "Vous reliez un jeu Gymnasium à PPOStudio, puis vous entraînez un oiseau à éviter les tuyaux.",
        "You connect a Gymnasium game to PPOStudio, then train a bird to avoid the pipes.",
      ),
    ],
    apex: [
      t("Piloter une voiture de course", "Drive a racing car"),
      t(
        "Vous décrivez la route avec huit nombres, puis vous entraînez une IA capable de terminer un tour complet.",
        "You describe the road with eight numbers, then train an AI that can finish a full lap.",
      ),
    ],
  };
  let last;
  try {
    last = localStorage.getItem("last-course");
  } catch {}
  const started = (id) => resume(id).done.size && !resume(id).complete;
  const current = tutorials.find((id) => id === last && started(id)) || tutorials.find(started);
  if (temporary.size) node(parent, "p", temporaryWarning, "note");
  const row = (grid, href, kind, title, text, image, cls = "") => {
    const a = link(grid, "", href, "card " + cls);
    art(a, image);
    const desc = node(a, "div", "", "details");
    node(desc, "small", kind);
    node(desc, "h3", title);
    node(desc, "p", text);
    return desc;
  };
  // A lesson of lessons/, with the progress of the reader, or a complete guide of manual/.
  const card = (grid, id) => {
    if (guides[id]) {
      row(grid, "manual.html?lang=" + lang + "&page=tutorials/" + id, ...guides[id], id === "from-scratch" ? "scratch" : "");
      return;
    }
    const [name, tech] = projects[id];
    const { done, step, complete } = resume(id);
    const total = files["lessons/" + id].steps.length;
    const desc = row(
      grid,
      "#lesson/" + id + (step > 1 ? "/" + step : ""),
      name + "  ·  " + tech + "  ·  " + total + t(" étapes", " steps"),
      ...recipes[id],
      "replays/" + id + ".jpg",
      id === current ? "featured" : "",
    );
    if (!done.size) return;
    const meter = node(desc, "progress");
    meter.max = total;
    meter.value = done.size;
    meter.setAttribute("aria-label", name);
    node(desc, "b", complete ? t("Revoir le cours", "Review tutorial") : t("Reprendre à l’étape ", "Resume at step ") + step);
  };
  const shelf = (title, text, ids) => {
    const section = node(parent, "section", "", "goal");
    node(section, "h2", title);
    if (text) node(section, "p", text);
    const grid = node(section, "div", "", "cards courses");
    for (const id of ids) card(grid, id);
  };
  if (current) shelf(t("Reprendre", "Resume"), "", [current]);
  for (const [title, text, ids] of goals) shelf(title, text, ids.filter((id) => id !== current));
}
// The tutorials, by what the reader wants to do.
const goals = [
  [
    t("Faire ses premiers pas", "Take your first steps"),
    t("Pong commence dans l’éditeur, sans code. Starbot montre ensuite un projet complet en C++.", "Pong starts in the editor, without code. Starbot then shows a complete C++ project."),
    ["pong", "starbot", "from-scratch"],
  ],
  [
    t("Créer votre projet", "Make your own project"),
    t("Partez d’un projet vide, ou reliez une simulation que vous avez déjà, en C++ ou en Python.", "Start from an empty project, or connect a simulation you already have, in C++ or in Python."),
    ["empty-project", "connect-your-simulation", "flappy"],
  ],
  [
    t("Donner une nouvelle capacité à l’IA", "Give the AI a new ability"),
    t("Se souvenir, coopérer, reconnaître des images, piloter plusieurs machines ou imiter un régulateur.", "Remember, cooperate, recognise pictures, control several machines or imitate a controller."),
    ["storm", "starteam", "sort-parts", "read-plates", "one-model-several-vehicles", "copy-a-controller"],
  ],
  [
    t("Déboguer et améliorer une IA", "Debug and improve an AI"),
    t("Trouver pourquoi elle n’apprend pas, modifier ses récompenses, augmenter la difficulté, entraîner sur plusieurs PC, puis l’exporter.", "Find why it does not learn, edit its rewards, raise the difficulty, train on several PCs, then export it."),
    ["debug-your-ai", "edit-the-task", "curriculum-in-studio", "self-play", "several-computers", "export-from-studio"],
  ],
  [
    t("Réaliser un projet complet", "Make a complete project"),
    t("Une fusée, une installation industrielle et une voiture de course.", "A rocket, an industrial plant and a racing car."),
    ["catch-a-booster", "four-tanks", "apex"],
  ],
];
function art(card, src) {
  const img = node(node(card, "div", "", "feature-art"), "img");
  img.src = src;
  img.alt = "";
  img.loading = "lazy";
}
// The complete guides of manual/, listed with the lessons: kind, title, text, picture.
const guides = {
  "empty-project": [
    t("Alunisseur  ·  Studio + C++  ·  guide court", "Lander  ·  Studio + C++  ·  short guide"),
    t("Partir d’un projet vide", "Start from an empty project"),
    t(
      "Vous dites à Studio ce que l’IA voit, ce qui rapporte des points et ce qu’elle peut faire. Il écrit le projet, et vous complétez le jeu.",
      "You tell Studio what the AI sees, what earns points and what it can do. It writes the project, and you fill in the game.",
    ),
    "manual/images/studio/new-project.jpg",
  ],
  "debug-your-ai": [
    t("Drone  ·  C++ + Studio  ·  guide complet", "Drone  ·  C++ + Studio  ·  complete guide"),
    t("Déboguer votre IA", "Debug your AI"),
    t(
      "Le code du drone contient trois erreurs. Vous les trouvez avec Studio, et la réussite passe de 2 % à 100 %.",
      "The code of the drone holds three mistakes. You find them with Studio, and the success rate goes from 2 % to 100 %.",
    ),
    "tour/studio-debug.jpg",
  ],
  "edit-the-task": [
    t("Starbot  ·  Studio + C++  ·  guide court", "Starbot  ·  Studio + C++  ·  short guide"),
    t("Modifier les récompenses, les observations et les actions", "Edit rewards, observations and actions"),
    t(
      "Vous changez un poids, puis vous ajoutez une récompense, une observation et une action à la souris.",
      "You change a weight, then add a reward, an observation and an action with the mouse.",
    ),
    "tour/studio-task.jpg",
  ],
  "curriculum-in-studio": [
    t("Pong  ·  Studio, sans code  ·  guide court", "Pong  ·  Studio, no code  ·  short guide"),
    t("Créer un curriculum dans Studio", "Build a curriculum in Studio"),
    t(
      "L’IA commence par une balle lente, puis la vitesse augmente. Vous ajoutez une étape à la souris.",
      "The AI starts with a slow ball, then the speed goes up. You add a stage with the mouse.",
    ),
    "replays/pong.jpg",
  ],
  "self-play": [
    t("Duel  ·  Studio, sans code  ·  guide court", "Duel  ·  Studio, no code  ·  short guide"),
    t("Entraîner une IA contre elle-même", "Train an AI against itself"),
    t(
      "Dans un jeu à deux camps, l’IA affronte ses propres versions précédentes.",
      "In a game with two sides, the AI faces its own earlier versions.",
    ),
    "manual/images/debug/self-play.jpg",
  ],
  "several-computers": [
    t("Voiture de course et booster  ·  Studio, sans code  ·  guide court", "Racing car and booster  ·  Studio, no code  ·  short guide"),
    t("Partager le travail entre plusieurs PC", "Share the work between several PCs"),
    t(
      "Un autre PC de la maison joue une partie des essais. L’IA obtenue est la même, et vous l’attendez moins longtemps.",
      "Another PC at home plays a part of the trials. You get the same AI, and you wait less.",
    ),
    "manual/images/computers/train.jpg",
  ],
  "export-from-studio": [
    t("Drone  ·  Studio, sans code  ·  guide court", "Drone  ·  Studio, no code  ·  short guide"),
    t("Exporter une IA en C", "Export an AI to C"),
    t(
      "Studio crée le fichier C, le compile et vérifie qu’il prend les mêmes décisions que l’IA d’origine.",
      "Studio creates the C file, compiles it and checks that it makes the same decisions as the original AI.",
    ),
    "manual/images/debug/export.jpg",
  ],
  "from-scratch": [
    t("Starbot  ·  C++ + Studio  ·  guide complet", "Starbot  ·  C++ + Studio  ·  complete guide"),
    t("Créer un jeu et son IA", "Make a game and its AI"),
    t(
      "Vous partez d’un dossier vide. Vous écrivez le jeu en C++, vous construisez le réseau dans Studio, puis vous entraînez l’IA.",
      "You start from an empty folder. You write the game in C++, build the network in Studio, then train the AI.",
    ),
    "tour/scratch-code.jpg",
  ],
  "connect-your-simulation": [
    t(
      "Drone  ·  C++ + Studio · PPO  ·  guide complet",
      "Drone  ·  C++ + Studio · PPO  ·  complete guide",
    ),
    t("Brancher votre simulation", "Connect your simulation"),
    t(
      "Vous partez d’une simulation C++ qui ne connaît pas PPOStudio. Vous la reliez, vous entraînez l’IA, vous la regardez voler, puis vous l’exportez dans votre programme.",
      "You start from a C++ simulation that knows nothing about PPOStudio. You connect it, train the AI, watch it fly, then export it to your program.",
    ),
    "manual/images/connect/studio-train.png",
  ],
  "catch-a-booster": [
    t(
      "Booster  ·  C++ + Studio · PPO  ·  guide complet",
      "Booster  ·  C++ + Studio · PPO  ·  complete guide",
    ),
    t("Rattraper un booster en plein vol", "Catch a booster in mid-air"),
    t(
      "Le booster doit se redresser, freiner et s’arrêter entre les bras d’une tour. Vous construisez son réseau dans Studio et l’entraînez en moins d’une minute.",
      "The booster must turn upright, brake and stop between the arms of a tower. You build its network in Studio and train it in less than a minute.",
    ),
    "replays/booster.jpg",
  ],
  "sort-parts": [
    t(
      "Convoyeur  ·  C++ · DQN  ·  guide complet",
      "Conveyor  ·  C++ · DQN  ·  complete guide",
    ),
    t("Trier des pièces en vidéo", "Sort parts from a video"),
    t(
      "Une caméra filme un convoyeur. L’IA reconnaît les vis, les écrous, les rondelles, les engrenages et les pièces défectueuses, puis les dirige vers le bon bac.",
      "A camera films a conveyor. The AI recognises screws, nuts, washers, gears and defective parts, then sends them to the right bin.",
    ),
    "replays/conveyor.jpg",
  ],
  "read-plates": [
    t("Plates  ·  C++ · Imitation + PPO  ·  guide complet", "Plates  ·  C++ · Imitation + PPO  ·  complete guide"),
    t("Lire une plaque", "Read a plate"),
    t(
      "L’IA reçoit une image entière et écrit sept caractères en une seule décision. Elle copie d’abord les bonnes réponses, puis s’améliore avec PPO.",
      "The AI receives a whole image and writes seven characters in a single decision. It first copies the right answers, then improves with PPO.",
    ),
    "replays/plates.jpg",
  ],
  "one-model-several-vehicles": [
    t("FlightControl3D  ·  Studio + C++ · PPO  ·  guide complet", "FlightControl3D  ·  Studio + C++ · PPO  ·  complete guide"),
    t("Un seul modèle pour plusieurs machines", "One model for several machines"),
    t(
      "Le même réseau pose six avions très différents. Vous découvrez ce qui le permet, puis vous l’appliquez à vos voitures, drones ou robots.",
      "The same network lands six very different aircraft. You discover what makes it possible, then apply it to your cars, drones or robots.",
    ),
    "tour/flight-together.jpg",
  ],
  "four-tanks": [
    t(
      "Quatre cuves  ·  C++ · SAC  ·  guide complet",
      "Four tanks  ·  C++ · SAC  ·  complete guide",
    ),
    t("Réguler le niveau de quatre cuves", "Hold the levels of four tanks"),
    t(
      "L’IA règle deux pompes pour maintenir le niveau de quatre cuves, avec des capteurs imprécis. Ses résultats sont comparés à ceux d’un régulateur PID.",
      "The AI controls two pumps to hold the levels of four tanks, with noisy sensors. Its results are compared with those of a PID controller.",
    ),
    "replays/tanks.jpg",
  ],
  "copy-a-controller": [
    t(
      "Quatre cuves  ·  C++ · Imitation  ·  guide complet",
      "Four tanks  ·  C++ · Imitation  ·  complete guide",
    ),
    t(
      "Imiter un régulateur, puis le dépasser",
      "Copy a controller, then do better",
    ),
    t(
      "L’IA imite un régulateur PID en quelques secondes, sans récompense. Elle continue ensuite à s’entraîner pour le dépasser.",
      "The AI imitates a PID controller in a few seconds, without rewards. It then keeps training to do better.",
    ),
    "replays/tanks.jpg",
  ],
};
function snippet(parent, code, title, whole = false) {
  return codeBlock(
    parent,
    code.trim(),
    title || t("Commande", "Command"),
    lang === "fr",
    { whole },
  );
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
          "L’application suffit pour commencer. À partir de l’étape 3, vous aurez besoin du SDK, de CMake 3.21 ou plus récent et d’un compilateur C++17.",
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
              "Vous avez besoin de l’application et des fichiers de cet exemple. Décompressez les deux archives.",
              "You need the application and the files of this example. Extract both archives.",
            )
          : t(
              "Vous avez besoin du SDK et des fichiers de cet exemple. Décompressez les deux archives.",
              "You need the SDK and the files of this example. Extract both archives.",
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
    node(help, "summary", t("En cas de problème", "If something goes wrong"));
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
    node(page, "h2", t("La courbe obtenue sur notre ordinateur", "The curve we obtained"));
    trainingCurve(page, id);
  }
  const buttons = node(page, "div", "", "actions pager");
  if (n > 1) link(buttons, t("Retour", "Back"), url(n - 1), "outline");
  const save = node(buttons, "label");
  const box = node(save, "input");
  box.type = "checkbox";
  box.checked = done.has(n);
  save.append(t("Terminée", "Done"));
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
      ? t("Passer cette étape", "Skip this step")
      : t("Quitter sans terminer", "Leave without finishing"),
    forward.hash,
    "later",
  );
  function refresh() {
    forward.textContent =
      n === steps.length
        ? t("Terminer", "Finish")
        : box.checked
          ? t("Suivant", "Next")
          : t("Étape suivante", "Next step");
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
    t("Toute la documentation", "All the documentation"),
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
      t("Revenir à l’étape ", "Back to step ") + step,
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
        "Vous pouvez lire ces fichiers ici. Pour lancer le projet, téléchargez aussi PPOStudio, car le ZIP contient seulement les fichiers de l’exemple.",
        "You can read these files here. To run the project, also download PPOStudio, because the ZIP only contains the example files.",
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
  // Short enough to fit on a phone with enlarged text.
  search.placeholder = t(
    "Exemple : task.json, CMake",
    "Example: task.json, CMake",
  );
  search.setAttribute(
    "aria-label",
    t("Rechercher dans la référence", "Search the reference"),
  );
  const list = node(parent, "div");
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
    // One heading per category; a category with nothing found is left out.
    for (const [group, title] of Object.entries(categories)) {
      const found = entries.filter((entry) => {
        if (entry.group !== group) return false;
        const text = plain(
          [
            local(entry.title),
            local(entry.body),
            entry.code,
            entry.keywords,
          ].join(" "),
        );
        return wanted.every((word) => text.includes(word));
      });
      if (!found.length) continue;
      const section = node(list, "section", "", "category");
      node(section, "h2", title);
      for (const entry of found) {
        const panel = node(section, "details");
        node(panel, "summary", local(entry.title));
        node(panel, "p", local(entry.body));
        if (entry.code) snippet(panel, entry.code, title);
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
    }
    if (!list.children.length)
      node(
        list,
        "p",
        t(
          "Aucun résultat. Essayez avec un ou deux mots du message, ou consultez la page « Messages d’erreur » du manuel.",
          "No results. Try one or two words of the message, or read the “Troubleshooting” page of the manual.",
        ),
        "nothing",
      );
  }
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
        t("Tutoriels", "Tutorials"),
        t(
          "Les tutoriels sont rangés selon ce que vous voulez faire. Votre progression est enregistrée sur cet appareil.",
          "The tutorials are sorted by what you want to do. Your progress is saved on this device.",
        ),
      );
      link(
        node(root, "p", t("Vous découvrez PPOStudio ? ", "New to PPOStudio? "), "either"),
        t("Suivez d’abord le parcours en cinq étapes", "Follow the five-step path first"),
        "start.html?lang=" + lang,
      );
      courses(root);
      algorithms(root);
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
