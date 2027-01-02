"use strict";
// The examples: a wall of films, then one page for each (example.html#starbot).
const french = lang === "fr";
const root = document.querySelector("main");
const game = (id) => at("example", "&game=" + id);
// These have a page or a complete guide of their own instead of a page of this one.
const guided = {
  plates: {
    name: "Plates",
    tech: "C++ · Imitation + PPO",
    film: "replays/plates",
    lead: t(
      "Lire les sept caractères d’une plaque en une seule décision.",
      "Read the seven characters of a plate in a single decision.",
    ),
    page: "plates",
  },
  conveyor: {
    name: t("Convoyeur", "Conveyor"),
    tech: t("C++ · DQN", "C++ · DQN"),
    film: "replays/conveyor",
    lead: t(
      "Trier les pièces filmées par une caméra vers le bon bac.",
      "Send the parts filmed by a camera to the right bin.",
    ),
    guide: "sort-parts",
  },
  tanks: {
    name: t("Quatre cuves", "Four tanks"),
    tech: "C++ · SAC",
    film: "replays/tanks",
    lead: t(
      "Tenir le niveau de quatre cuves avec deux pompes, face à un régulateur PID.",
      "Hold the levels of four tanks with two pumps, against a PID controller.",
    ),
    guide: "four-tanks",
  },
};
// Display order for the catalogue and the next example link.
const tasks = {
  pong: t("Renvoyer la balle avec une raquette.", "Return the ball with a paddle."),
  booster: t(
    "Freiner et stabiliser un étage de fusée entre les bras de la tour.",
    "Slow a rocket booster and bring it to a stop between the tower arms.",
  ),
  walker: t(
    "Coordonner les six moteurs d’un robot bipède.",
    "Coordinate the six motors of a two-legged robot.",
  ),
  apex: t(
    "Piloter sur un circuit différent à chaque départ.",
    "Drive on a different track at every start.",
  ),
  copilot: t(
    "Coordonner une patrouille de plusieurs avions.",
    "Coordinate a formation of aircraft.",
  ),
  pilot: t(
    "Suivre les consignes de vol du copilote.",
    "Follow the copilot’s flight commands.",
  ),
  flight: t(
    "Poser six avions différents avec un seul modèle.",
    "Land six different aircraft with a single model.",
  ),
  starteam: t(
    "Maintenir une porte ouverte pour le second robot.",
    "Hold a door open for the second robot.",
  ),
  starbot: t(
    "Franchir une porte pour atteindre une étoile.",
    "Go through a door to reach a star.",
  ),
  catch: t(
    "Déplacer un panier pour intercepter des balles.",
    "Move a basket to catch falling balls.",
  ),
  cart: t("Arrêter un wagonnet sur un repère.", "Stop a cart on a mark."),
  flappy: t("Voler entre les tuyaux.", "Fly between the pipes."),
  flappyteam: t(
    "Faire franchir les mêmes obstacles à deux oiseaux.",
    "Guide two birds through the same obstacles.",
  ),
  storm: t(
    "Mémoriser le chemin montré par un bref éclair.",
    "Remember the route shown by a brief flash of lightning.",
  ),
  lander: t(
    "Se poser avec une réserve de carburant limitée.",
    "Land with a limited fuel supply.",
  ),
};
const order = Object.keys(tasks);

function breadcrumbs(name) {
  const trail = node(root, "nav", "", "path");
  trail.setAttribute("aria-label", t("Fil d’Ariane", "Breadcrumb"));
  link(trail, t("Accueil", "Home"), at("index"));
  const label = t("Exemples", "Examples");
  if (name) link(trail, label, at("example"));
  node(trail, "span", name || label).setAttribute("aria-current", "page");
}

function wall() {
  describe();
  breadcrumbs();
  const header = node(root, "div", "", "example-header");
  node(header, "h1", t("Exemples", "Examples"));
  const search = node(header, "input");
  search.type = "search";
  search.placeholder = t(
    "Nom, tâche ou algorithme",
    "Name, task or algorithm",
  );
  search.setAttribute(
    "aria-label",
    t("Rechercher un exemple", "Search examples"),
  );
  const filters = node(root, "div", "", "example-filters");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", t("Filtrer les exemples", "Filter examples"));
  const list = node(root, "div", "", "wall");
  const empty = node(root, "p", "", "example-empty");
  empty.setAttribute("role", "status");
  const normalise = (s) =>
    s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const entries = [...order, ...Object.keys(guided)].map((id) => {
    const { name, tech, film, lead, guide, page } = examples[id] ?? guided[id];
    const card = link(
      list,
      "",
      page ? at(page) : guide ? at("manual", "&page=tutorials/" + guide) : game(id),
    );
    const preview = moving(card, film, name);
    preview.setAttribute("aria-hidden", "true");
    onScreen.observe(preview);
    const caption = node(card, "div");
    node(caption, "strong", name);
    node(caption, "p", tasks[id] ?? lead);
    node(card, "small", tech);
    const text = normalise([name, tasks[id] ?? lead, tech].join(" "));
    return { id, card, text, tech };
  });
  const choices = [
    [t("Tous", "All"), () => true],
    [t("Sans code", "No code"), ({ id }) => id === "pong"],
    ["C++", ({ tech }) => tech.includes("C++")],
    ["Python", ({ tech }) => tech.includes("Python")],
    ["Multi-agent", ({ tech }) => tech.includes("MAPPO")],
    [
      t("Vol spatial et aviation", "Spaceflight and aviation"),
      ({ id }) => ["booster", "pilot", "copilot", "flight", "lander"].includes(id),
    ],
  ];
  let selected = 0;
  function refresh() {
    const words = normalise(search.value.trim()).split(/\s+/);
    const matches = choices[selected][1];
    let count = 0;
    for (const entry of entries) {
      entry.card.hidden =
        !matches(entry) || !words.every((word) => entry.text.includes(word));
      if (!entry.card.hidden) count++;
    }
    empty.textContent = count
      ? ""
      : t(
          "Aucun exemple pour cette recherche. Essayez un autre filtre.",
          "No examples match your search. Try another filter.",
        );
  }
  choices.forEach(([label], index) => {
    const button = node(filters, "button", label);
    button.setAttribute("aria-pressed", index === selected);
    button.onclick = () => {
      filters.children[selected].setAttribute("aria-pressed", "false");
      selected = index;
      button.setAttribute("aria-pressed", "true");
      refresh();
    };
  });
  search.oninput = refresh;
  refresh();
  link(
    root,
    t("Durées d’entraînement", "Training times"),
    at("models", "#timings"),
    "example-link",
  );
}
// What each block is for, in plain words.
const roles = {
  Input: t(
    "Reçoit les observations. Il faut un bloc par groupe de task.json.",
    "Receives the observations. You need one block for each group in task.json.",
  ),
  Concat: t(
    "Rassemble les sorties de plusieurs blocs en une seule liste de nombres.",
    "Joins the outputs of several blocks into a single list of numbers.",
  ),
  MLP: t(
    "Contient les couches de neurones. Layers règle leur nombre et Width leur taille.",
    "Contains the layers of neurons. Layers sets how many there are and Width sets their size.",
  ),
  "LSTM (memory)": t(
    "Sert de mémoire. Ce bloc conserve des nombres d’un pas à l’autre et apprend ce qu’il faut retenir ou oublier.",
    "Acts as a memory. This block keeps numbers from one step to the next and learns what to keep and what to forget.",
  ),
  Select: t(
    "Garde seulement certaines valeurs d’un groupe.",
    "Keeps only some values of a group.",
  ),
  "Conv 2D": t(
    "Cherche le même motif partout dans une image.",
    "Looks for the same pattern everywhere in an image.",
  ),
  "Dynamic range": t(
    "Place une valeur entre ses deux limites du moment. Le résultat va de −1 à +1, quelle que soit la machine.",
    "Places a value between its two limits of the moment. The result goes from −1 to +1, whatever the machine.",
  ),
  "Categorical head": t(
    "Choisit une action parmi plusieurs.",
    "Chooses one action among several.",
  ),
  "Gaussian head": t(
    "Produit des valeurs continues, pour régler une commande.",
    "Produces continuous values, to adjust a control.",
  ),
  "Bernoulli head": t(
    "Produit une décision par oui ou par non, comme un bouton.",
    "Produces a yes or no decision, like a button.",
  ),
  Value: t(
    "Estime la récompense à venir. Ce bloc sert seulement pendant l’entraînement.",
    "Estimates the reward to come. This block is only used during training.",
  ),
};
// How the network was drawn in Studio: a film, and steps that follow it.
function drawing(id, it) {
  const net = networks[id];
  const part = node(root, "section", "", "topic draw");
  part.id = "build";
  node(
    part,
    "h2",
    t("Construire ce réseau dans Studio", "Build this network in Studio"),
  );
  node(
    part,
    "p",
    it.advanced
      ? t(
          "Cette vidéo montre la construction du réseau de la démo dans l’éditeur, sans écrire de code. Vous pouvez suivre la même méthode pour votre projet.",
          "This video shows how the network of the demo is built in the editor, without writing code. You can follow the same method for your project.",
        )
      : t(
          "Le réseau se construit à la souris, sans écrire de code. Il est déjà fourni dans le ZIP, mais le refaire vous aidera à comprendre sa structure.",
          "The network is built with the mouse, without writing code. It is already included in the ZIP, but building it again will help you understand its structure.",
        ),
    "intro",
  );
  networkFilm(part, id);
  node(part, "h3", t("Les trois opérations de base", "The three basic operations"));
  const hands = node(part, "ul", "", "hands");
  for (const [does, how] of [
    [
      t("Ajouter un bloc", "Add a block"),
      t(
        "Cliquez sur « Add block », puis faites glisser un bloc sur la grille.",
        "Click “Add block”, then drag a block onto the grid.",
      ),
    ],
    [
      t("Régler le bloc", "Set up the block"),
      t(
        "Double-cliquez sur le bloc et modifiez ses valeurs. Appuyez sur Entrée après chacune.",
        "Double-click the block and change its values. Press Enter after each one.",
      ),
    ],
    [
      t("Relier les blocs", "Connect the blocks"),
      t(
        "Faites glisser la souris du point « out » d’un bloc jusqu’à l’entrée du suivant.",
        "Drag the mouse from the “out” point of one block to the input of the next.",
      ),
    ],
  ]) {
    const item = node(hands, "li");
    node(item, "b", does);
    node(item, "span", how);
  }
  if (net) {
    const used = new Set([...net.actor, ...net.critic].map((one) => one[1]));
    node(part, "h3", t("Le rôle de chaque bloc", "What each block does"));
    calls(
      part,
      [...used].map((name) => [name, roles[name]]),
    );
  }
  const notes = node(part, "ul", "", "ideas");
  node(
    notes,
    "li",
    t(
      "Studio indique en bas de la fenêtre ce qui manque encore. Quand le réseau est complet, il affiche « Ready to train ».",
      "Studio shows at the bottom of the window what is still missing. When the network is complete, it displays “Ready to train”.",
    ),
  );
  if (!it.advanced)
    node(
      notes,
      "li",
      t(
        "Pour recommencer avec une grille vide, ouvrez le dossier de l’exemple dans Studio, puis la page « Network ». Sélectionnez tous les blocs à la souris et appuyez sur Suppr, d’abord dans « Critic », puis dans « Actor ».",
        "To start again from an empty grid, open the example folder in Studio, then the “Network” page. Select all the blocks with the mouse and press Delete, first in “Critic”, then in “Actor”.",
      ),
    );
  if (["starteam", "flappyteam", "copilot"].includes(id))
    node(
      notes,
      "li",
      t(
        "Le panneau « Team critic », dans l’onglet « Critic », indique ce que le Critic reçoit de toute l’équipe. Il faut Studio 2.6.1 ou une version plus récente.",
        "The “Team critic” panel, in the “Critic” tab, says what the Critic receives from the whole team. It needs Studio 2.6.1 or later.",
      ),
    );
  node(
    notes,
    "li",
    t(
      "Conservez les noms et l’ordre des blocs si vous voulez réutiliser une IA déjà entraînée. Sinon, elle ne pourra pas être chargée.",
      "Keep the names and the order of the blocks if you want to reuse an AI that is already trained. Otherwise, it cannot be loaded.",
    ),
  );
  node(
    part,
    "div",
    t(
      "Dessiné à la souris dans Studio, puis comparé au réseau de l’exemple : les blocs, les réglages et les liens sont les mêmes.",
      "Drawn with the mouse in Studio, then compared with the network of the example: the blocks, settings and wires are the same.",
    ),
    "proof",
  );
}
// The storm can be played, and the memory of its pilot is shown working.
function playStorm() {
  const play = node(root, "section", "", "topic");
  play.id = "play";
  node(play, "h2", t("Essayez de faire mieux que l’IA", "Try to beat the AI"));
  node(
    play,
    "p",
    t(
      "L’IA entraînée tourne directement dans votre navigateur. Vous pouvez effacer sa mémoire en plein vol, la comparer à une version sans LSTM ou piloter vous-même.",
      "The trained AI runs directly in your browser. You can erase its memory in flight, compare it with a version without an LSTM or fly the ship yourself.",
    ),
    "intro",
  );
  stormDemo(play);
  const proof = node(root, "section", "", "topic");
  proof.id = "memory";
  node(proof, "h2", t("Le rôle du LSTM", "What the LSTM does"));
  for (const [film, title, text, height] of [
    [
      "storm-pair",
      t("Comparaison sans et avec mémoire", "Without and with memory"),
      t(
        "Le jeu et l’entraînement sont les mêmes. À gauche, l’IA n’a pas de mémoire : quand l’éclair est passé, elle ne sait plus où sont les passages.",
        "The game and the training are the same. On the left, the AI has no memory: once the flash is over, it no longer knows where the gaps are.",
      ),
      300,
    ],
    [
      "storm-memory",
      t("Lire la mémoire de l’IA", "Reading the memory of the AI"),
      t(
        "Les cadres verts sont calculés à partir des 64 nombres de sa mémoire, affichés en bas de l’image. Ils correspondent bien à la position réelle des passages.",
        "The green frames are computed from the 64 numbers of its memory, shown at the bottom of the picture. They match the real position of the gaps.",
      ),
      612,
    ],
    [
      "storm-transplant",
      t("Échanger la mémoire de deux vaisseaux", "Swapping the memory of two ships"),
      t(
        "Nous avons remplacé sa mémoire par celle d’un autre vaisseau, qui avait vu d’autres passages. L’IA se dirige alors vers ces passages et percute le mur.",
        "We replaced its memory with that of another ship, which had seen different gaps. The AI then heads for those gaps and hits the wall.",
      ),
      612,
    ],
  ]) {
    node(proof, "h3", title);
    node(proof, "p", text);
    const video = moving(
      node(proof, "div", "", "film stage"),
      "replays/" + film,
      title,
    );
    video.style.aspectRatio = "960 / " + height;
    video.controls = true;
    onScreen.observe(video);
  }
  link(
    node(proof, "div", "", "actions"),
    t("Refaire ces expériences", "Repeat these experiments"),
    at("learn", "#lesson/storm"),
    "outline",
  );
}
// What to install and what to type, on each system.
function atHome(id, it) {
  const run = node(root, "section", "", "topic");
  run.id = "run";
  node(run, "h2", t("Lancer l’exemple sur votre ordinateur", "Run the example on your computer"));
  if (id === "pong") {
    node(run, "p", it.runText, "intro");
    shells(
      run,
      '"$HOME/ppostudio/bin/ppokit-studio"',
      '& "$HOME\\ppostudio\\bin\\ppokit-studio.exe"',
      french,
    );
    return;
  }
  node(
    run,
    "p",
    it.python
      ? t(
          "Vous avez besoin de l’application PPOStudio et de Python 3.10 à 3.13. Le jeu s’installe seulement dans le dossier de l’exemple.",
          "You need the PPOStudio application and Python 3.10 to 3.13. The game is installed in the example folder only.",
        )
      : t(
          "Vous avez besoin du SDK C++, de CMake et d’un compilateur.",
          "You need the C++ SDK, CMake and a compiler.",
        ),
    "intro",
  );
  const list = node(run, "ol", "", "ideas");
  for (const text of [
    t(
      "Installez PPOStudio : le dossier extrait doit s’appeler ppostudio et se trouver dans votre dossier personnel.",
      "Install PPOStudio: the extracted folder must be called ppostudio and be in your home folder.",
    ),
    t(
      `Décompressez ${id}.zip dans votre dossier personnel. Le dossier ${id} doit contenir directement project.json.`,
      `Extract ${id}.zip in your home folder. The ${id} folder must directly contain project.json.`,
    ),
    it.python
      ? t(
          "Ouvrez un terminal (PowerShell sous Windows) et lancez ces commandes.",
          "Open a terminal (PowerShell on Windows) and run these commands.",
        )
      : t(
          "Ouvrez un terminal (sous Windows, « Developer PowerShell for VS 2022 ») et lancez ces commandes.",
          "Open a terminal (on Windows, “Developer PowerShell for VS 2022”) and run these commands.",
        ),
  ])
    node(list, "li", text);
  const actions = node(run, "div", "", "actions");
  link(
    actions,
    it.python
      ? t("Installer PPOStudio", "Install PPOStudio")
      : t("Installer le SDK", "Install the SDK"),
    at("downloads", it.python ? "" : "&product=sdk"),
    "outline",
  );
  link(
    actions,
    t("Télécharger le ZIP", "Download the ZIP"),
    "examples/" + id + ".zip",
    "outline",
  ).download = "";
  if (!it.python)
    link(
      actions,
      t("Installer CMake et un compilateur", "Install CMake and a compiler"),
      at("learn", "#lesson/pong/3"),
      "outline",
    );
  else
    link(
      actions,
      t("Installer Python", "Install Python"),
      at("learn", "#lesson/flappy/1"),
      "outline",
    );
  const extra = it.python
    ? t(
        "Sous Ubuntu ou Debian, si la commande venv échoue : sudo apt install python3-venv",
        "On Ubuntu or Debian, if the venv command fails: sudo apt install python3-venv",
      )
    : id === "walker" &&
      t(
        "Il faut aussi une connexion internet : la première commande cmake télécharge MuJoCo et GLFW. Sous Linux, tapez d’abord : sudo apt install xorg-dev",
        "You also need an internet connection: the first cmake command downloads MuJoCo and GLFW. On Linux, first type: sudo apt install xorg-dev",
      );
  if (extra) node(run, "p", extra);
  const configure =
    'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"';
  const build = "cmake --build build --config Release";
  const launch = it.run.split("\n").filter((line) => line !== build);
  const usesTools = launch.some((line) => line.startsWith("ppokit-"));
  const [linux, windows] = [
    [
      `cd "$HOME/${id}"`,
      usesTools && 'export PATH="$HOME/ppostudio/bin:$PATH"',
      ...(it.python
        ? [
            "python3 -m venv .venv",
            ".venv/bin/python -m pip install " + it.python,
          ]
        : [configure, build]),
      ...launch,
    ],
    [
      `cd "$HOME\\${id}"`,
      usesTools && '$env:Path = "$HOME\\ppostudio\\bin;$env:Path"',
      ...(it.python
        ? [
            "python -m venv .venv",
            ".\\.venv\\Scripts\\python.exe -m pip install " + it.python,
          ]
        : [configure, build]),
      ...launch.map((line) => line.replace(/^\.\/(\w+)/, ".\\$1.exe")),
    ],
  ].map((lines) => lines.filter(Boolean).join("\n"));
  shells(run, linux, windows, french);
  if (it.lesson)
    link(
      node(run, "div", "", "actions"),
      t(
        "Besoin d’aide ? Le tutoriel détaille chaque étape",
        "Need help? The tutorial covers every step",
      ),
      at("learn", "#lesson/" + id),
      "outline",
    );
  if (it.manual)
    link(
      node(run, "div", "", "actions"),
      t(
        "Besoin d’aide ? Le tutoriel détaille chaque étape",
        "Need help? The tutorial covers every step",
      ),
      at("manual", "&page=tutorials/" + it.manual),
      "outline",
    );
}
async function page(id) {
  const it = examples[id];
  describe(it.name + " · " + it.tech + " · PPOStudio", it.lead, "game=" + id);
  const files = await kitFiles(id, it.advanced ? "advanced/" : "examples/");
  if (activeGame !== id) return;
  root.replaceChildren();
  breadcrumbs(it.name);
  node(root, "h1", it.name);
  node(root, "p", tasks[id], "intro");
  node(root, "small", it.tech);
  const overview = node(root, "div", "", "example-overview");
  const media = node(overview, "div", "", "example-media");
  const video = moving(node(media, "div", "", "film stage"), it.film, it.name);
  video.controls = true;
  onScreen.observe(video);
  if (it.live || it.demo)
    link(
      media,
      t("Voir la simulation", "View simulation"),
      at(it.live || it.demo),
      "example-link",
    );
  else if (id === "pong")
    link(media, t("Lancer la démo sans code", "Start the no-code demo"), at("start", "#open"), "example-link");
  else if (id === "storm")
    link(media, t("Essayer la simulation", "Try the simulation"), game(id) + "#play", "example-link");
  else
    link(
      media,
      t("Parcourir les fichiers", "Browse project files"),
      at("learn", "#example/" + id),
      "example-link",
    );

  const details = node(overview, "div", "", "example-specs");
  for (const [title, text] of [
    ["Observations", it.sees],
    ["Actions", it.does],
    [t("Récompense", "Reward"), it.earns],
    [t("Réseau", "Network"), null],
  ]) {
    node(details, "h2", title);
    if (text) node(details, "p", text);
  }
  const layers = node(details, "dl");
  [t("Entrées", "Inputs"), t("Couches", "Layers"), t("Sorties", "Outputs")].forEach(
    (name, i) => {
      node(layers, "dt", name);
      node(layers, "dd", it.net[i]);
    },
  );
  link(
    details,
    t("Construire le réseau", "Build the network"),
    game(id) + "#build",
    "example-link",
  );
  if (!it.advanced)
    link(
      details,
      t("Examiner le modèle", "Inspect the model"),
      at("models", "#" + id),
      "example-link",
    );

  const learns = node(overview, "section", "", "example-curve");
  learns.id = "curve";
  node(learns, "h2", t("Courbe d’entraînement", "Training curve"));
  await trainingCurve(learns, id);
  if (!overview.isConnected) return;
  if (!learns.querySelector(".training"))
    node(
      learns,
      "p",
      t("Courbe indisponible.", "Training curve unavailable."),
    );
  if (id === "storm") playStorm();
  drawing(id, it);
  const code = node(root, "section", "", "topic");
  node(code, "h2", t("Le code, étape par étape", "The code, step by step"));
  if (it.advanced)
    node(
      code,
      "p",
      t(
        "Ces extraits de la démo ont été simplifiés. Les points de suspension remplacent les parties coupées.",
        "These excerpts from the demo have been simplified. The ellipses stand for the parts that were cut.",
      ),
      "intro",
    );
  it.code.forEach(([title, text, file, from, to, end = ""], i) => {
    const step = node(code, "div", "", "step");
    const words = node(step, "div");
    node(words, "b", String(i + 1));
    node(words, "h3", title);
    node(words, "p", text);
    const whole = files[file].trim();
    codeBlock(
      step,
      from
        ? excerpt(whole, from, to).replace(/,$/, end ? "," : "") + end
        : whole,
      file,
      french,
    );
  });
  if (it.run) atHome(id, it);
  exportedCode(root, id);
  const result = node(root, "section", "", "topic");
  node(result, "h2", t("Résultat", "Result"));
  node(result, "p", it.proof, "intro");
  node(
    result,
    "h3",
    it.advanced
      ? t("Dans votre projet", "In your project")
      : t("Pour aller plus loin", "Going further"),
  );
  const list = node(result, "ul", "", "ideas");
  for (const idea of it.ideas) node(list, "li", idea);
  const actions = node(result, "div", "", "actions");
  if (it.advanced)
    link(
      actions,
      t("Voir toute la démo", "See the whole demo"),
      at(it.demo),
      "cta",
    );
  else {
    link(
      actions,
      id === "pong"
        ? t(
            "Télécharger la configuration (ZIP)",
            "Download the configuration (ZIP)",
          )
        : t("Télécharger le ZIP", "Download the ZIP"),
      "examples/" + id + ".zip",
      "cta",
    ).download = "";
    link(
      actions,
      t("Parcourir les fichiers", "Browse the files"),
      at("learn", "#example/" + id),
      "outline",
    );
  }
  if (it.lesson)
    link(
      actions,
      t("Suivre le tutoriel", "Follow the tutorial"),
      at("learn", "#lesson/" + id),
      "outline",
    );
  link(actions, t("Page du SDK", "SDK page"), at("api"), "outline");
  const next = order[(order.indexOf(id) + 1) % order.length];
  const more = link(root, "", game(next), "next");
  node(more, "small", t("Exemple suivant", "Next example"));
  node(more, "strong", examples[next].name);
}
let activeGame;
async function show() {
  // example.html?game=pong#build, or the older example.html#pong/build
  let [id, part] = location.hash.slice(1).split("/");
  if (!Object.hasOwn(examples, id))
    [id, part] = [new URLSearchParams(location.search).get("game"), id];
  if (Object.hasOwn(guided, id))
    return location.replace(at("manual", "&page=tutorials/" + guided[id].guide));
  if (id !== activeGame || root.dataset.state !== "ready") {
    activeGame = id;
    root.dataset.state = "";
    onScreen.disconnect();
    root.replaceChildren();
    if (Object.hasOwn(examples, id)) await page(id);
    else wall();
    if (id !== activeGame) return;
    root.dataset.state = "ready";
  }
  const target = document.getElementById(part);
  if (target && root.contains(target)) target.scrollIntoView();
  else scrollTo(0, 0);
}
addEventListener("hashchange", show);
show();
