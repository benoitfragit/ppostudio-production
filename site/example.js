"use strict";
// The examples: a wall of films, then one page for each (example.html#starbot).
const french = lang === "fr";
const root = document.querySelector("main");
const order = Object.keys(examples);
const game = (id) => at("example", "&game=" + id);
// These two have a complete guide instead of a page of this one.
const guided = {
  conveyor: {
    name: t("Trier des pièces en vidéo", "Sort parts from a video"),
    tech: t("C++ · DQN · guide en anglais", "C++ · DQN"),
    film: "replays/conveyor",
    lead: t(
      "Une caméra filme un convoyeur : l’IA reconnaît les pièces et oriente le tri.",
      "A camera films a conveyor: the AI recognises the parts and steers the sorting gate.",
    ),
    guide: "sort-parts",
  },
  tanks: {
    name: t("Tenir le niveau de quatre cuves", "Hold the levels of four tanks"),
    tech: "C++ · SAC",
    film: "replays/tanks",
    lead: t(
      "L’IA règle deux pompes, puis se mesure à un régulateur PID.",
      "The AI sets two pumps, then is compared with a PID controller.",
    ),
    guide: "four-tanks",
  },
};
function wall() {
  describe();
  node(root, "small", t("Exemples", "Examples"));
  node(root, "h1", t("Apprenez par l’exemple", "Learn by example"));
  node(
    root,
    "p",
    t(
      "Chaque film montre une IA déjà entraînée. Ouvrez un exemple pour voir comment elle a appris, avec son réseau dessiné dans Studio et le code expliqué étape par étape.",
      "Each film shows a trained AI. Open an example to see how it learned, with its network drawn in Studio and the code explained step by step.",
    ),
    "intro",
  );
  for (const [title, text, ids] of [
    [
      t("Pour commencer", "To start"),
      t(
        "Trois projets très courts, pour comprendre le principe.",
        "Three very short projects, to get the idea.",
      ),
      ["pong", "catch", "cart"],
    ],
    [
      t("Créer son projet", "Make your own project"),
      t(
        "Des petits projets complets, à copier puis à modifier.",
        "Small complete projects, to copy and then change.",
      ),
      ["booster", "storm", "lander", "starbot", "starteam", "walker"],
    ],
    [
      t("Brancher un jeu Python", "Plug in a Python game"),
      t(
        "Des jeux qui existent déjà, branchés sans C++.",
        "Games that already exist, plugged in without C++.",
      ),
      ["apex", "flappy", "flappyteam"],
    ],
    [
      t("Dans l’industrie", "In industry"),
      t(
        "Deux machines simulées, chacune avec son tutoriel complet.",
        "Two simulated machines, each with its complete tutorial.",
      ),
      ["conveyor", "tanks"],
    ],
    [
      t("Démos avancées", "Advanced demos"),
      t(
        "Des projets plus grands, pour voir jusqu’où va la même méthode.",
        "Larger projects, to see how far the same method goes.",
      ),
      ["pilot", "copilot", "flight"],
    ],
  ]) {
    const section = node(root, "section", "", "topic shelf");
    node(section, "h2", title);
    node(section, "p", text, "intro");
    const grid = node(section, "div", "", "wall");
    for (const id of ids) {
      const { name, tech, film, lead, guide } = examples[id] ?? guided[id];
      const card = link(
        grid,
        "",
        guide ? at("manual", "&page=tutorials/" + guide) : game(id),
      );
      onScreen.observe(moving(card, film, name));
      node(card, "small", tech);
      node(card, "strong", name);
      node(card, "span", lead);
    }
  }
}
// What each block is for, in plain words.
const roles = {
  Input: t(
    "Ce que l’IA voit. Un bloc par groupe de task.json.",
    "What the AI sees. One block for each group of task.json.",
  ),
  Concat: t(
    "Réunit plusieurs blocs en une seule liste de nombres.",
    "Joins several blocks into one list of numbers.",
  ),
  MLP: t(
    "Le cerveau. Layers et Width règlent sa taille.",
    "The brain. Layers and Width set its size.",
  ),
  "LSTM (memory)": t(
    "La mémoire. Il garde des nombres d’un pas à l’autre, et choisit quoi retenir et quoi oublier.",
    "The memory. It keeps numbers from one step to the next, and chooses what to keep and what to forget.",
  ),
  "Categorical head": t(
    "La décision : un choix parmi plusieurs.",
    "The decision: one choice among several.",
  ),
  "Gaussian head": t(
    "La décision : des nombres, pour doser une commande.",
    "The decision: numbers, to measure out a control.",
  ),
  "Bernoulli head": t(
    "La décision : un bouton, oui ou non.",
    "The decision: a button, yes or no.",
  ),
  Value: t(
    "Estime si la suite s’annonce bien. Il guide l’entraînement, puis ne sert plus.",
    "Estimates how well things are going. It guides the training, then is no longer used.",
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
    t("Dessinez son cerveau dans Studio", "Draw its brain in Studio"),
  );
  node(
    part,
    "p",
    it.advanced
      ? t(
          "Voici le vrai réseau de la démo, construit bloc par bloc dans l’éditeur. Aucune ligne de code : la même méthode sert pour votre projet.",
          "This is the real network of the demo, built block by block in the editor. No line of code: the same method works for your project.",
        )
      : t(
          "Tout se fait à la souris, sans une ligne de code. Le réseau est déjà dans le ZIP ; redessinez-le pour comprendre comment il est fait.",
          "Everything is done with the mouse, without a line of code. The network is already in the ZIP; draw it again to see how it is made.",
        ),
    "intro",
  );
  networkFilm(part, id);
  node(part, "h3", t("Trois gestes suffisent", "Three moves are enough"));
  const hands = node(part, "ul", "", "hands");
  for (const [does, how] of [
    [
      t("Ajouter", "Add"),
      t(
        "Cliquez sur « + Add block », puis glissez un bloc sur la grille.",
        "Click “+ Add block”, then drag a block onto the grid.",
      ),
    ],
    [
      t("Régler", "Set"),
      t(
        "Double-cliquez sur le bloc. Validez chaque valeur avec Entrée.",
        "Double-click the block. Press Enter after each value.",
      ),
    ],
    [
      t("Relier", "Wire"),
      t(
        "Tirez un fil du point « out » jusqu’à l’entrée du bloc suivant.",
        "Pull a wire from the “out” dot to the input of the next block.",
      ),
    ],
  ]) {
    const item = node(hands, "li");
    node(item, "b", does);
    node(item, "span", how);
  }
  if (net) {
    const used = new Set([...net.actor, ...net.critic].map((one) => one[1]));
    node(part, "h3", t("À quoi sert chaque bloc", "What each block is for"));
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
      "En bas, Studio dit ce qui manque encore. Quand tout est relié, il affiche « Ready to train ».",
      "At the bottom, Studio says what is still missing. When everything is wired, it shows “Ready to train”.",
    ),
  );
  if (!it.advanced)
    node(
      notes,
      "li",
      t(
        "Pour repartir d’une grille vide : ouvrez le dossier de l’exemple dans Studio, page « Network », entourez tous les blocs à la souris et appuyez sur Suppr, dans « Critic » puis dans « Actor ».",
        "To start from an empty grid: open the folder of the example in Studio, page “Network”, draw a box around all the blocks with the mouse and press Delete, in “Critic” and then in “Actor”.",
      ),
    );
  if (["starteam", "flappyteam", "copilot"].includes(id))
    node(
      notes,
      "li",
      t(
        "Une seule partie s’écrit à la main : « team_critic », six lignes de network.json qui montrent toute l’équipe au Critic.",
        "Only one part is written by hand: “team_critic”, six lines of network.json that show the whole team to the Critic.",
      ) +
        (it.advanced
          ? ""
          : t(
              " Elles sont déjà dans le ZIP.",
              " They are already in the ZIP.",
            )),
    );
  node(
    notes,
    "li",
    t(
      "Gardez les mêmes noms et le même ordre si vous voulez rejouer une IA déjà entraînée : elle s’en souvient.",
      "Keep the same names and the same order if you want to replay an AI that is already trained: it remembers them.",
    ),
  );
  node(
    part,
    "div",
    t(
      `✓ Dessiné à la souris dans Studio ${{ storm: "2.0.2", booster: "2.5.1" }[id] || "2.0.1"}, puis comparé : identique au réseau de l’exemple.`,
      `✓ Drawn with the mouse in Studio ${{ storm: "2.0.2", booster: "2.5.1" }[id] || "2.0.1"}, then compared: identical to the network of the example.`,
    ),
    "proof",
  );
}
// The storm can be played, and the memory of its pilot is shown working.
function playStorm() {
  const play = node(root, "section", "", "topic");
  play.id = "play";
  node(play, "h2", t("Battez-la dans le noir", "Beat it in the dark"));
  node(
    play,
    "p",
    t(
      "Voici la vraie IA, dans votre navigateur. Effacez sa mémoire en plein vol, regardez celle qui n’a pas de LSTM, puis prenez les commandes.",
      "This is the real AI, in your browser. Erase its memory in flight, watch the one that has no LSTM, then take the controls.",
    ),
    "intro",
  );
  stormDemo(play);
  const proof = node(root, "section", "", "topic");
  proof.id = "memory";
  node(proof, "h2", t("Ce que fait le LSTM", "What the LSTM does"));
  for (const [film, title, text, height] of [
    [
      "storm-pair",
      t("Sans lui, puis avec lui", "Without it, then with it"),
      t(
        "Même jeu, même entraînement. À gauche, l’IA ne connaît que l’instant présent : une fois l’éclair passé, elle ne sait plus rien.",
        "Same game, same training. On the left, the AI only knows the present: once the flash is over, it knows nothing.",
      ),
      300,
    ],
    [
      "storm-memory",
      t("On peut lire sa mémoire", "Its memory can be read"),
      t(
        "Les cadres verts sont calculés à partir des 64 nombres de sa mémoire, affichés en bas. Ils tombent sur les vrais passages.",
        "The green frames are worked out from the 64 numbers of its memory, shown at the bottom. They fall on the real gaps.",
      ),
      612,
    ],
    [
      "storm-transplant",
      t("La mémoire d’un autre", "The memory of another"),
      t(
        "On remplace sa mémoire par celle d’un autre vaisseau, qui a vu d’autres passages. Elle vole droit vers eux, et percute le mur.",
        "We replace its memory with the one of another ship, which saw other gaps. It flies straight to them, and hits the wall.",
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
    t("Refaire tout cela chez vous", "Do all this at home"),
    at("learn", "#lesson/storm"),
    "outline",
  );
}
// What to install and what to type, on each system.
function atHome(id, it) {
  const run = node(root, "section", "", "topic");
  run.id = "run";
  node(run, "h2", t("Lancez-le chez vous", "Run it at home"));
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
          "Il vous faut l’application PPOStudio et Python 3.10 à 3.13. Le jeu s’installe dans le dossier de l’exemple seulement.",
          "You need the PPOStudio application and Python 3.10 to 3.13. The game installs in the folder of the example only.",
        )
      : t(
          "Il vous faut le SDK C++, CMake et un compilateur.",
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
      `Extrayez ${id}.zip dans votre dossier personnel. Vous devez obtenir un dossier ${id} qui contient project.json.`,
      `Extract ${id}.zip in your home folder. You must get a folder ${id} that holds project.json.`,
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
        "Bloqué ? Le tutoriel explique chaque étape",
        "Stuck? The tutorial explains every step",
      ),
      at("learn", "#lesson/" + id),
      "outline",
    );
  if (it.manual)
    link(
      node(run, "div", "", "actions"),
      t(
        "Bloqué ? Le tutoriel explique chaque étape",
        "Stuck? The tutorial explains every step",
      ),
      at("manual", "&page=tutorials/" + it.manual),
      "outline",
    );
}
async function page(id) {
  const it = examples[id];
  describe(it.name + " · " + it.tech + " · PPOStudio", it.lead, "game=" + id);
  const files = await kitFiles(id, it.advanced ? "advanced/" : "examples/");
  root.replaceChildren();
  link(
    root,
    t("← Tous les exemples", "← All the examples"),
    at("example"),
    "all",
  );
  node(root, "small", it.tech);
  node(root, "h1", it.name);
  node(root, "p", it.lead, "intro");
  const box = node(root, "div", "", "film stage");
  const video = moving(box, it.film, it.name);
  video.controls = true;
  onScreen.observe(video);
  const trio = node(root, "div", "", "trio");
  for (const [title, text] of [
    [t("Elle voit", "It sees"), it.sees],
    [t("Elle agit", "It acts"), it.does],
    [t("Elle gagne", "It earns"), it.earns],
  ]) {
    const card = node(trio, "div");
    node(card, "h2", title);
    node(card, "p", text);
  }
  const brain = node(root, "div", "", "brain");
  brain.setAttribute("role", "img");
  brain.setAttribute(
    "aria-label",
    t("Le réseau : ", "The network: ") + it.net.join(" → "),
  );
  it.net.forEach((text, i) => {
    const cell = node(brain, "div");
    node(
      cell,
      "small",
      [
        t("Entrées", "Inputs"),
        t("Réseau", "Network"),
        t("Décision", "Decision"),
      ][i],
    );
    node(cell, "span", text);
  });

  if (id === "storm") playStorm();
  if (it.live)
    link(
      node(root, "div", "", "actions"),
      t("Pilotez-le dans votre navigateur", "Fly it in your browser"),
      at(it.live),
      "cta",
    );
  drawing(id, it);
  const learns = node(root, "section", "", "topic");
  learns.id = "curve";
  node(learns, "h2", t("Regardez-la apprendre", "Watch it learn"));
  node(
    learns,
    "p",
    it.advanced
      ? t(
          "Les exercices réussis au fil de l’entraînement, du plus facile au plus dur.",
          "The exercises passed during the training, from the easiest to the hardest.",
        )
      : t(
          "Son score au fil de l’entraînement, du premier essai à l’IA du film.",
          "Its score during the training, from the first try to the AI of the film.",
        ),
    "intro",
  );
  trainingCurve(learns, id);
  const code = node(root, "section", "", "topic");
  node(code, "h2", t("Le code, étape par étape", "The code, step by step"));
  if (it.advanced)
    node(
      code,
      "p",
      t(
        "Extraits simplifiés de la démo, pour montrer l’idée. « … » remplace ce qui a été coupé.",
        "Simplified excerpts from the demo, to show the idea. “…” stands for what was cut.",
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
  node(result, "h2", t("Le résultat mesuré", "The measured result"));
  node(result, "div", "✓ " + it.proof, "proof");
  node(
    result,
    "h3",
    it.advanced
      ? t("Et dans votre projet ?", "And in your project?")
      : t("À vous de jouer", "Your turn"),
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
async function show() {
  root.dataset.state = "";
  root.replaceChildren();
  // example.html?game=pong#build, or the older example.html#pong/build
  let [id, part] = location.hash.slice(1).split("/");
  if (!Object.hasOwn(examples, id))
    [id, part] = [new URLSearchParams(location.search).get("game"), id];
  if (Object.hasOwn(guided, id))
    return location.replace(at("manual", "&page=tutorials/" + guided[id].guide));
  if (Object.hasOwn(examples, id)) await page(id);
  else wall();
  if (part === "build") document.querySelector("#build")?.scrollIntoView();
  else scrollTo(0, 0);
  root.dataset.state = "ready";
}
addEventListener("hashchange", show);
show();
