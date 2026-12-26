"use strict";
// The SDK for the people who write games. The code comes from the example kits, which are built and
// run with the published SDK; api/export.c is compiled the same way.
const french = lang === "fr";
const topics = [
  {
    id: "architecture",
    name: "Architecture",
    title: t("Comment c’est construit", "How it is built"),
    text: t(
      "En bleu, ce que vous écrivez. En jaune, nos programmes. En violet, le moteur qui apprend. En vert, ce que produit un entraînement.",
      "Blue is what you write. Yellow is our programs. Violet is the engine that learns. Green is what a training produces.",
    ),
    pictures: [
      [
        "whole",
        562,
        t(
          "Studio modifie votre projet et lance ppokit-run. ppokit-run échange observations et actions avec votre jeu et avec le moteur, puis écrit les sauvegardes et exporte l’agent en C.",
          "Studio edits your project and starts ppokit-run. ppokit-run exchanges observations and actions with your game and with the engine, then writes the saves and exports the agent in C.",
        ),
      ],
      [
        "loop",
        556,
        t(
          "Préparer, puis en boucle : jouer, apprendre, écrire, examiner. Le meilleur agent qui réussit l’examen devient BEST.",
          "Prepare, then again and again: play, learn, write, exam. The best agent that passes the exam becomes BEST.",
        ),
      ],
    ],
    links: [
      [
        t("Toute l’architecture (en anglais)", "The whole architecture"),
        at("manual").replace("?", "?page=reference/architecture&"),
      ],
    ],
  },
  {
    id: "autonomous",
    name: t("Dépendances", "Dependencies"),
    title: t("Un SDK autonome, en C++17", "A self-contained SDK, in C++17"),
    text: t(
      "Aucune bibliothèque à installer : ni Python, ni PyTorch, ni CUDA. Tout est dans l’archive, et rien n’est téléchargé à la compilation.",
      "No library to install: no Python, no PyTorch, no CUDA. Everything is in the archive, and nothing is downloaded when you compile.",
    ),
    rows: [
      [
        t("Pour compiler", "To compile"),
        t(
          "Un compilateur C++17 et CMake 3.21.",
          "A C++17 compiler and CMake 3.21.",
        ),
      ],
      [
        t("Vos fichiers incluent", "Your files include"),
        t(
          "35 en-têtes publics, qui ne demandent que la bibliothèque standard.",
          "35 public headers, which ask only for the standard library.",
        ),
      ],
      [
        t("Déjà dans l’archive", "Already in the archive"),
        t(
          "nlohmann/json, le seul code tiers lié à votre jeu. Si votre projet l’a déjà, la vôtre est utilisée.",
          "nlohmann/json, the only third-party code linked to your game. If your project already has it, yours is used.",
        ),
      ],
      [
        t("À livrer avec le jeu", "To ship with the game"),
        t(
          "Un fichier : ppokit_graph_network (1,4 Mo sous Windows, 2,4 Mo sous Linux). Sous Windows, ajoutez les DLL de Visual C++, fournies dans l’archive Release.",
          "One file: ppokit_graph_network (1.4 MB on Windows, 2.4 MB on Linux). On Windows, add the Visual C++ DLLs, provided in the Release archive.",
        ),
      ],
      [
        t("Avec l’IA exportée en C", "With the AI exported to C"),
        t("Plus rien : un seul fichier .h.", "Nothing more: a single .h file."),
      ],
    ],
    proof: t(
      "Essayé avec le SDK 2.1.0 sous Linux, réseau coupé : l’exemple Catch se compile, puis apprend.",
      "Tried with SDK 2.1.0 on Linux, network off: the Catch example compiles, then learns.",
    ),
  },
  {
    id: "install",
    name: t("Installer", "Install"),
    title: t("Installer le SDK", "Install the SDK"),
    text: t(
      "Téléchargez l’archive « SDK », décompressez-la : il n’y a rien d’autre à installer. Il faut CMake 3.21 et un compilateur C++17 (Visual Studio 2022 ou GCC).",
      "Download the “SDK” archive and extract it: there is nothing else to install. You need CMake 3.21 and a C++17 compiler (Visual Studio 2022 or GCC).",
    ),
    links: [[t("Télécharger le SDK", "Download the SDK"), at("downloads")]],
    code: [
      ["catch", "CMakeLists.txt", "cmake_minimum_required", "target_link"],
    ],
    raw: [
      [
        "Terminal",
        'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="/path/to/ppostudio-sdk"\ncmake --build build --config Release',
      ],
    ],
  },
  {
    id: "task",
    name: "task.json",
    title: t("Décrire le jeu à l’IA", "Describe the game to the AI"),
    text: t(
      "Tout part d’un petit fichier. Il dit ce que l’IA voit, ce qu’elle peut faire et ce qui rapporte des points. Votre code donne ces valeurs dans le même ordre.",
      "Everything starts from one small file. It says what the AI sees, what it can do and what earns points. Your code gives these values in the same order.",
    ),
    code: [["cart", "task.json", "{", "\n}"]],
    rows: [
      [
        "observation",
        t(
          "Les nombres que l’IA voit à chaque pas. Gardez-les entre −1 et 1 environ.",
          "The numbers the AI sees at every step. Keep them roughly between −1 and 1.",
        ),
      ],
      [
        '"head": "categorical"',
        t(
          "Un choix parmi plusieurs : gauche, droite, sauter. L’action est le numéro du choix.",
          "One choice among several: left, right, jump. The action is the number of the choice.",
        ),
      ],
      [
        '"head": "bernoulli"',
        t(
          "Un bouton : 0 ou 1. Plusieurs boutons peuvent être pressés ensemble.",
          "A button: 0 or 1. Several buttons can be pressed together.",
        ),
      ],
      [
        '"head": "gaussian"',
        t(
          "Une valeur continue : un volant, une poussée. « bounds » donne ses limites.",
          "A continuous value: a wheel, a push. “bounds” gives its limits.",
        ),
      ],
      [
        "rewards",
        t(
          "Les canaux de points et leur poids. Studio peut changer les poids pendant l’entraînement.",
          "The channels of points and their weights. Studio can change the weights during training.",
        ),
      ],
      [
        "metrics",
        t(
          "Ce qui juge une partie finie : gagnée ou non, durée. L’examen s’en sert, pas l’apprentissage.",
          "What judges a finished game: won or not, time taken. The exam uses it, the learning does not.",
        ),
      ],
    ],
    links: [
      [
        t("Toutes les clés des fichiers", "Every key of the files"),
        at("manual").replace("?", "?page=reference/project-files&"),
      ],
    ],
  },
  {
    id: "agent",
    name: t("Votre boucle", "Your loop"),
    pick: [
      "C++ · Agent",
      t("Mon jeu garde sa boucle", "My game keeps its loop"),
      t(
        "Deux appels par image : Act, puis Learn. Le plus simple pour un jeu qui existe déjà.",
        "Two calls per frame: Act, then Learn. The simplest for a game that already exists.",
      ),
    ],
    title: t("L’IA dans votre boucle de jeu", "The AI in your game loop"),
    text: t(
      "Votre programme reste le chef. Avant chaque pas, demandez une action ; après, dites ce qu’elle a donné. L’IA apprend pendant que le jeu tourne.",
      "Your program stays in charge. Before each step, ask for an action; after it, say what it gave. The AI learns while the game runs.",
    ),
    code: [
      [
        "catch",
        "main.cpp",
        "int Play(ppokit::host::Agent& agent)",
        "return caught;",
        "\n}",
      ],
      [
        "catch",
        "main.cpp",
        "ppokit::host::AgentOptions options;",
        "options.updates = 100;",
      ],
    ],
    rows: [
      [
        "Act(observation, action)",
        t(
          "Écrit l’action à jouer. Pendant l’apprentissage, elle varie un peu pour explorer ; ensuite, c’est la meilleure connue.",
          "Writes the action to play. While it learns, it varies a little to explore; afterwards it is the best one known.",
        ),
      ],
      [
        "Learn(rewards, end, next)",
        t(
          "Donne les points du pas, dit si la partie est finie et montre la suite. Renvoie true quand le réseau vient de progresser.",
          "Gives the points of the step, says whether the game is over and shows what comes next. Returns true when the network was just updated.",
        ),
      ],
      [
        "Learning()",
        t(
          "Vrai tant que l’IA apprend. Après, le jeu continue avec elle.",
          "True while the AI learns. Afterwards the game goes on with it.",
        ),
      ],
      [
        "Save() · Finish()",
        t(
          "Enregistre maintenant, ou enregistre et termine l’apprentissage.",
          "Saves now, or saves and ends the learning.",
        ),
      ],
      [
        "options.learn = false",
        t(
          "Joue avec l’IA enregistrée, sans rien apprendre ni écrire.",
          "Plays with the saved AI, learning and writing nothing.",
        ),
      ],
      [
        "options.control",
        t(
          "Relie le jeu à Studio : courbes en direct, pause, poids des récompenses.",
          "Connects the game to Studio: live curves, pause, reward weights.",
        ),
      ],
    ],
    proof: t(
      "Essayé avec le SDK 2.0.1 : après 100 mises à jour, 1 000 balles rattrapées sur 1 000. Un seul agent par boucle ; pour une équipe, prenez la classe ci-dessous.",
      "Tried with SDK 2.0.1: after 100 updates, 1,000 balls caught out of 1,000. One agent per loop; for a team, use the class below.",
    ),
    links: [
      [
        t("L’exemple Catch expliqué", "The Catch example explained"),
        at("example", "&game=catch"),
      ],
    ],
  },
  {
    id: "environment",
    name: t("Une classe C++", "A C++ class"),
    pick: [
      "C++ · Environment",
      t("PPOStudio lance mon jeu", "PPOStudio runs my game"),
      t(
        "Une classe avec Reset et Step. Le plus rapide : des milliers de parties, sans affichage.",
        "One class with Reset and Step. The fastest: thousands of games, without a display.",
      ),
    ],
    title: t("Le jeu dans une classe", "The game in one class"),
    text: t(
      "Écrivez les règles dans une classe, puis une ligne l’exporte. PPOStudio la charge, joue à pleine vitesse et sait faire passer des examens.",
      "Write the rules in one class, then one line exports it. PPOStudio loads it, plays at full speed and can hold exams.",
    ),
    code: [
      [
        "cart",
        "environment.cpp",
        "StepEnd Step(float const* action",
        "return steps_ == StepLimit",
        "\n}",
      ],
      ["cart", "environment.cpp", "// Exports the class", "PPOKIT_ENVIRONMENT"],
    ],
    rows: [
      [
        "Constructor(project, seed)",
        t(
          "Reçoit le dossier du projet et une graine : même graine, mêmes parties.",
          "Receives the project folder and a seed: same seed, same games.",
        ),
      ],
      [
        "Reset(observation, world)",
        t(
          "Commence une partie et la décrit.",
          "Starts a game and describes it.",
        ),
      ],
      [
        "Step(action, observation, world, rewards)",
        t(
          "Joue un pas : bouge le monde, donne les points, dit si c’est fini.",
          "Plays one step: moves the world, gives the points, says whether it is over.",
        ),
      ],
      [
        "SetWeights · Weights",
        t(
          "Reçoit et rend les poids des récompenses.",
          "Receives and returns the weights of the rewards.",
        ),
      ],
    ],
    more: [
      t("Comment finit un pas", "How a step ends"),
      [
        ["StepEnd::Running", t("La partie continue.", "The game goes on.")],
        [
          "StepEnd::Terminated",
          t(
            "Vraiment finie : gagnée, perdue, tombée. Plus rien à gagner ensuite.",
            "Really over: won, lost, fallen. Nothing left to earn.",
          ),
        ],
        [
          "StepEnd::Truncated",
          t(
            "Arrêtée par le temps. Ne la confondez pas avec une défaite : l’IA apprendrait à tort que sa position était mauvaise.",
            "Stopped by the clock. Do not mix it up with a loss: the AI would wrongly learn that its position was bad.",
          ),
        ],
      ],
      t("En option", "Optional"),
      [
        [
          "MetricCount · EpisodeMetrics",
          t("Les mesures de l’examen.", "The measures of the exam."),
        ],
        [
          "ApplyCurriculumStage(name, payload)",
          t(
            "Règle la difficulté du niveau en cours.",
            "Sets the difficulty of the current level.",
          ),
        ],
        [
          "ParallelInstances = true",
          t(
            "Autorise plusieurs parties en même temps, si elles ne partagent rien.",
            "Allows several games at once, if they share nothing.",
          ),
        ],
        [
          "ResetEvaluation(seed, episode, …)",
          t(
            "Choisit le départ de chaque partie d’examen.",
            "Chooses the start of each game of an exam.",
          ),
        ],
      ],
    ],
    proof: t(
      "Essayé avec le SDK 2.0.1 : 100 mises à jour, puis 64 examens réussis sur 64.",
      "Tried with SDK 2.0.1: 100 updates, then 64 exams passed out of 64.",
    ),
    links: [
      [
        t("L’exemple Cart expliqué", "The Cart example explained"),
        at("example", "&game=cart"),
      ],
    ],
  },
  {
    id: "team",
    name: t("Une équipe", "A team"),
    title: t("Plusieurs agents, un seul cerveau", "Several agents, one brain"),
    text: t(
      "Annoncez le nombre d’agents : chaque tableau reçoit une ligne par agent. Le même réseau les pilote tous, chacun avec sa vue (MAPPO).",
      "Say how many agents there are: every array gets one row per agent. The same network drives them all, each with its own view (MAPPO).",
    ),
    code: [
      [
        "starteam",
        "environment.cpp",
        "static constexpr std::size_t Agents = 2;",
        "Agents = 2;",
      ],
      [
        "starteam",
        "environment.cpp",
        "StepEnd Step(float const* actions",
        "return steps_ == StepLimit",
        "\n}",
      ],
    ],
    rows: [
      [
        "available[i]",
        t(
          "1 si l’agent est présent, 0 sinon. Un agent éliminé ne joue plus et n’apprend plus.",
          "1 when the agent is there, 0 otherwise. An agent that is out no longer plays nor learns.",
        ),
      ],
      [
        "rewards[i]",
        t("Le total de chaque agent.", "The total of each agent."),
      ],
      [
        "channels",
        t(
          "Le détail, canal par canal, pour les courbes de Studio.",
          "The detail, channel by channel, for the curves of Studio.",
        ),
      ],
    ],
    links: [
      [
        t("L’exemple Starteam expliqué", "The Starteam example explained"),
        at("example", "&game=starteam"),
      ],
    ],
  },
  {
    id: "python",
    name: "Python",
    pick: [
      "Python · Gymnasium",
      t("Mon jeu est en Python", "My game is in Python"),
      t(
        "Une fonction make() qui rend le jeu. Aucune compilation.",
        "One make() function that returns the game. Nothing to compile.",
      ),
    ],
    title: t("Un jeu Python, sans C++", "A Python game, without C++"),
    text: t(
      "PPOStudio appelle make() et reçoit un jeu au format Gymnasium, avec reset et step. Le reste ne change pas : task.json, Studio, examens, export.",
      "PPOStudio calls make() and gets a game in the Gymnasium format, with reset and step. The rest is the same: task.json, Studio, exams, export.",
    ),
    code: [
      ["flappy", "game.py", "import flappy_bird_gymnasium", "score_limit=20)"],
      ["flappy", "project.json", '"libraries"', '"libraries"'],
    ],
    rows: [
      [
        "make(render_mode=None)",
        t(
          'Rend le jeu. Avec render_mode="human", il ouvre sa fenêtre.',
          'Returns the game. With render_mode="human" it opens its window.',
        ),
      ],
      [
        '"environment": "game.py"',
        t(
          "Dans project.json, remplace la bibliothèque C++.",
          "In project.json, replaces the C++ library.",
        ),
      ],
      [
        ".venv",
        t(
          "L’environnement Python du dossier est trouvé tout seul.",
          "The Python environment of the folder is found by itself.",
        ),
      ],
    ],
    links: [
      [
        t("L’exemple Flappy expliqué", "The Flappy example explained"),
        at("example", "&game=flappy"),
      ],
      [
        t("Le tutoriel Python complet", "The full Python tutorial"),
        at("manual").replace("?", "?page=tutorials/python-games&"),
      ],
    ],
  },
  {
    id: "view",
    name: t("L’image", "The picture"),
    title: t("Montrer la partie", "Show the game"),
    text: t(
      "Le jeu remplit « world », le visualiseur le dessine. L’entraînement ne ralentit pas : l’image est envoyée à part, et une rediffusion s’ouvre avec le même code.",
      "The game fills “world”, the viewer draws it. Training does not slow down: the picture is sent on the side, and a replay opens with the same code.",
    ),
    code: [
      [
        "lander",
        "visualiser.cpp",
        "void Render(Canvas const& canvas)",
        "fuel ",
        "\n}",
      ],
    ],
    rows: [
      [
        "Receive(frame)",
        t(
          "Reçoit la dernière image du jeu.",
          "Receives the latest frame of the game.",
        ),
      ],
      [
        "Render(canvas)",
        t(
          "Dessine : Clear, Line, Rectangle, Circle, Text.",
          "Draws: Clear, Line, Rectangle, Circle, Text.",
        ),
      ],
      [
        "PPOKIT_VIEWS(LanderView)",
        t("Exporte la vue, en une ligne.", "Exports the view, in one line."),
      ],
    ],
  },
  {
    id: "export",
    name: t("Livrer", "Ship"),
    pick: [
      "C99 · Export",
      t("Je livre l’IA dans mon jeu", "I ship the AI in my game"),
      t(
        "Un seul fichier .h, sans dépendance ni allocation. PC, console, carte embarquée.",
        "A single .h file, no dependency, no allocation. PC, console, embedded board.",
      ),
    ],
    title: t("Livrer l’IA : un seul fichier", "Ship the AI: a single file"),
    text: t(
      "Une commande transforme l’IA entraînée en un fichier C. Votre jeu n’a plus besoin de PPOStudio.",
      "One command turns the trained AI into a C file. Your game no longer needs PPOStudio.",
    ),
    raw: [["Terminal", "ppokit-run export --project . --output agent.h"]],
    fetch: "api/export.c",
    rows: [
      [
        "policy_reset(&state)",
        t("Au début de chaque partie.", "At the start of every game."),
      ],
      [
        "policy_act(&state, observation, action)",
        t(
          "Une fois par pas. Renvoie POLICY_OK, ou refuse une valeur invalide et rend une action neutre.",
          "Once per step. Returns POLICY_OK, or refuses an invalid value and gives a neutral action.",
        ),
      ],
      [
        "agent_test.c",
        t(
          "Écrit à côté : à lancer sur la machine finale, il vérifie que l’IA y décide pareil.",
          "Written beside it: run it on the final machine, it checks that the AI decides the same there.",
        ),
      ],
    ],
    proof: t(
      "Compilé et lancé avec GCC : le chariot s’arrête sur la marque en 25 pas. L’IA de cet exemple tient dans 4 744 octets.",
      "Compiled and run with GCC: the cart stops on the mark in 25 steps. The AI of this example fits in 4,744 bytes.",
    ),
    misra: t(
      "Code contrôlé selon MISRA C:2012 avec cppcheck, sur l’export des 14 modèles de ce site : aucun autre écart que les trois assumés.",
      "Code checked against MISRA C:2012 with cppcheck, on the export of the 14 models of this site: no deviation other than the three accepted ones.",
    ),
    links: [
      [
        t("Tout sur l’export", "All about the export"),
        at("manual").replace("?", "?page=guides/ship-your-agent&"),
      ],
      [t("Licence commerciale", "Commercial licence"), at("index", "#licence")],
    ],
  },
  {
    id: "errors",
    name: t("Erreurs", "Errors"),
    title: t("Quand ça bloque", "When it does not work"),
    text: t(
      "Le SDK refuse avec une phrase claire, plutôt que d’apprendre de travers.",
      "The SDK refuses with a clear sentence rather than learning the wrong thing.",
    ),
    rows: [
      [
        t("« rebuild the libraries »", "“rebuild the libraries”"),
        t(
          "task.json a changé depuis la compilation. Recompilez le jeu.",
          "task.json changed since the build. Build the game again.",
        ),
      ],
      [
        "std::invalid_argument",
        t(
          "Une observation ou un point n’est pas un nombre fini. Cherchez une division par zéro.",
          "An observation or a reward is not a finite number. Look for a division by zero.",
        ),
      ],
      [
        "std::logic_error",
        t(
          "Act et Learn doivent alterner : un appel manque.",
          "Act and Learn must alternate: one call is missing.",
        ),
      ],
      [
        t("La courbe ne monte pas", "The curve does not rise"),
        t(
          "« ppokit-run report » écrit une page qui dit où regarder d’abord.",
          "“ppokit-run report” writes a page that says where to look first.",
        ),
      ],
    ],
    links: [
      [
        t("Pourquoi elle n’apprend pas", "Why it does not learn"),
        at("manual").replace("?", "?page=guides/training-stability&"),
      ],
      [
        t("Tous les en-têtes publics", "Every public header"),
        at("manual").replace("?", "?page=reference/cpp-api&"),
      ],
    ],
  },
];
async function draw() {
  const main = document.querySelector("main");
  main.replaceChildren();
  node(main, "small", "PPOSTUDIO SDK 2.2 · C++17 · PYTHON · C99");
  node(main, "h1", t("Le SDK en une page", "The SDK on one page"));
  node(
    main,
    "p",
    t(
      "Votre jeu reste votre jeu. PPOStudio lui ajoute une IA qui apprend. Quel est votre cas ?",
      "Your game stays your game. PPOStudio adds an AI that learns. Which case is yours?",
    ),
    "intro",
  );
  const pick = node(main, "div", "", "pick");
  for (const topic of topics)
    if (topic.pick) {
      const card = link(pick, "", "#" + topic.id);
      node(card, "small", topic.pick[0]);
      node(card, "strong", topic.pick[1]);
      node(card, "span", topic.pick[2]);
    }
  const hop = node(main, "nav", "", "hop");
  hop.setAttribute("aria-label", t("Sur cette page", "On this page"));
  for (const topic of topics) link(hop, topic.name, "#" + topic.id);
  for (const topic of topics) {
    const section = node(main, "section", "", "topic");
    section.id = topic.id;
    node(section, "h2", topic.title);
    node(section, "p", topic.text, "intro");
    if (topic.pictures) {
      const pair = node(section, "div", "", "pictures");
      for (const [name, height, label] of topic.pictures) {
        const img = node(pair, "img");
        [img.width, img.height] = [480, height];
        img.alt = label;
        img.src = `architecture/${name}-${lang}.svg`;
      }
    }
    for (const [id, file, from, to, end] of topic.code || []) {
      const whole = (await kitFiles(id))[file];
      const text =
        to === "\n}" ? whole.trim() : excerpt(whole, from, to) + (end || "");
      codeBlock(section, text, id + " / " + file, french);
    }
    for (const [name, text] of topic.raw || [])
      codeBlock(section, text, name, french);
    if (topic.fetch)
      codeBlock(
        section,
        (await (await fetch(topic.fetch, { cache: "no-cache" })).text()).trim(),
        topic.fetch.split("/").pop(),
        french,
      );
    if (topic.rows) calls(section, topic.rows);
    for (let i = 0; i < (topic.more || []).length; i += 2) {
      node(section, "h3", topic.more[i]);
      calls(section, topic.more[i + 1]);
    }
    if (topic.proof) node(section, "div", "✓ " + topic.proof, "proof");
    if (topic.misra) misraNote(section, topic.misra);
    if (topic.links) {
      const actions = node(section, "div", "", "actions");
      for (const [label, href] of topic.links)
        link(actions, label, href, "outline");
    }
  }
  main.dataset.state = "ready";
  if (location.hash)
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
draw();
