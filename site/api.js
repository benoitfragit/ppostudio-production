"use strict";
// The SDK for the people who connect their own program. Every block of code is a real file, or an excerpt of one:
// api/thermostat and api/room-python are complete projects, api/export.c a complete program, the others come from the example kits.
// They are built and run with the published SDK before the version of a "proof" line changes.
const french = lang === "fr";
const page = (path) => (s) => file(s, "api/" + path, path.split("/").pop());
async function file(section, path, name) {
  const answer = await fetch(path, { cache: "no-cache" });
  if (!answer.ok) throw Error(path);
  codeBlock(section, (await answer.text()).trim(), name, french);
}
// The parts of a topic, drawn in order.
const say = (text) => (s) => node(s, "p", text);
const head = (title, id) => (s) => {
  const h = node(s, "h3", title);
  if (id) h.id = id;
};
const rows = (list) => (s) => calls(s, list);
const raw = (name, text) => (s) => codeBlock(s, text, name, french);
const proof = (text) => (s) => node(s, "div", "✓ " + text, "proof");
const links =
  (...list) =>
  (s) => {
    const actions = node(s, "div", "", "actions");
    for (const [label, href] of list) link(actions, label, href, "outline");
  };
// Lines of an example kit, with where they come from and the archive that holds the whole project.
const kit =
  (id, name, from, to, end = "") =>
  async (s) => {
    const whole = (await kitFiles(id))[name];
    const origin = t(
      `Extrait de ${name}. Le projet complet : `,
      `Excerpt of ${name}. The whole project: `,
    );
    // Two excerpts in a row of one file say it once.
    if (s.lastChild.textContent === origin + id + ".zip") s.lastChild.remove();
    codeBlock(s, excerpt(whole, from, to) + end, id + " / " + name, french);
    link(
      node(s, "p", origin, "origin"),
      id + ".zip",
      "examples/" + id + ".zip",
    );
  };
const linux = "Linux · Terminal";
const windows = "Windows · Developer PowerShell";
const expected = t("Ce qui s’affiche", "What it prints");

const topics = [
  {
    id: "architecture",
    name: t("Choisir", "Choose"),
    title: t(
      "Trois façons de brancher un programme",
      "Three ways to connect a program",
    ),
    text: t(
      "Une IA qui apprend répète des essais : elle observe votre programme, agit, reçoit des points, puis se corrige. Une seule question décide de la façon : qui fait tourner la boucle, votre programme ou PPOStudio ?",
      "An AI that learns repeats trials: it observes your program, acts, receives points, then corrects itself. One question decides the way: who runs the loop, your program or PPOStudio?",
    ),
    parts: [
      rows([
        [
          "C++ · Agent",
          t(
            "Votre programme garde sa boucle et appelle Act, puis Learn. Il faut le SDK. Une IA, une simulation à la fois : si la vôtre est lente, préférez Environment. Pas d’examen, ni de niveaux de difficulté, ni de rediffusion.",
            "Your program keeps its loop and calls Act, then Learn. You need the SDK. One AI, one simulation at a time: if yours is slow, prefer Environment. No exam, no levels of difficulty, no replay.",
          ),
        ],
        [
          "C++ · Environment",
          t(
            "Votre simulation devient une classe avec Reset et Step. PPOStudio la fait tourner sans affichage, en plusieurs exemplaires si vous le permettez. Il faut le SDK. Équipes, examens, niveaux et rediffusions sont possibles.",
            "Your simulation becomes a class with Reset and Step. PPOStudio runs it without a display, in several copies if you allow it. You need the SDK. Teams, exams, levels and replays are possible.",
          ),
        ],
        [
          "Python · make()",
          t(
            "Votre fichier Python rend une simulation au format Gymnasium. L’application suffit, sans le SDK ni compilateur. Équipes, examens et niveaux sont possibles, mais pas les rediffusions.",
            "Your Python file returns a simulation in the Gymnasium format. The application is enough, without the SDK or a compiler. Teams, exams and levels are possible, replays are not.",
          ),
        ],
        [
          "C99 · agent.h",
          t(
            "Ensuite, dans les trois cas : l’IA entraînée s’exporte en un fichier C. Le programme livré n’a plus besoin de PPOStudio.",
            "Afterwards, in the three cases: the trained AI is exported as one C file. The program you ship no longer needs PPOStudio.",
          ),
        ],
      ]),
      say(
        t(
          "PPOStudio n’impose pas d’horloge : un pas dure le temps que vous décidez. Gardez la même durée dans l’entraînement et dans le produit. Pour décider toutes les 4 images, appelez l’IA toutes les 4 images et gardez son action entre-temps.",
          "PPOStudio sets no clock: a step lasts as long as you decide. Keep the same duration in the training and in the product. To decide every 4 frames, call the AI every 4 frames and keep its action in between.",
        ),
      ),
      links(
        [t("Systèmes et compilateurs", "Systems and compilers"), "#autonomous"],
        [
          t("Où l’IA exportée fonctionne", "Where the exported AI works"),
          "#where",
        ],
      ),
      head(t("Comment c’est construit", "How it is built")),
      say(
        t(
          "En rouge, ce que vous écrivez. Le reste est fourni. D’abord les trois façons, puis les programmes et les fichiers, puis un entraînement mené par ppokit-run. PPO, MAPPO, DQN et SAC sont les quatre méthodes d’apprentissage.",
          "Red is what you write. The rest is provided. First the three ways, then the programs and the files, then a training run by ppokit-run. PPO, MAPPO, DQN and SAC are the four learning methods.",
        ),
      ),
      pictures,
      links([
        t("Toute l’architecture (en anglais)", "The whole architecture"),
        at("manual", "&page=reference/architecture"),
      ]),
    ],
  },
  {
    id: "install",
    name: t("Installer", "Install"),
    title: t("Installer le SDK", "Install the SDK"),
    text: t(
      "Le SDK est un dossier : rien ne s’inscrit dans le système. Téléchargez l’archive « SDK », décompressez-la et nommez le dossier ppostudio, dans votre dossier personnel. La page de téléchargement donne les lignes à copier.",
      "The SDK is a folder: nothing is written in the system. Download the “SDK” archive, extract it and name the folder ppostudio, in your home folder. The download page gives the lines to copy.",
    ),
    parts: [
      say(
        t(
          "En entreprise, demandez d’abord une licence commerciale : elle est nécessaire même pour un simple essai. L’usage non commercial est gratuit.",
          "In a company, ask for a commercial licence first: you need it even for a simple test. Noncommercial use is free.",
        ),
      ),
      links(
        [
          t("Télécharger le SDK", "Download the SDK"),
          at("downloads", "&product=sdk"),
        ],
        [
          t("Demander une licence", "Ask for a licence"),
          at("index", "#licence"),
        ],
      ),
      say(
        t(
          "Il faut aussi un compilateur C++17 et CMake 3.21 ou plus récent. Sous Ubuntu : sudo apt install g++ cmake. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ », qui apporte CMake ; tapez les commandes dans le « Developer PowerShell for VS 2022 » du menu Démarrer.",
          "You also need a C++17 compiler and CMake 3.21 or newer. On Ubuntu: sudo apt install g++ cmake. On Windows: Visual Studio 2022 with “Desktop development with C++”, which brings CMake; type the commands in the “Developer PowerShell for VS 2022” of the Start menu.",
        ),
      ),
      say(
        t(
          "Ces deux lignes rendent les programmes de PPOStudio accessibles dans le terminal ouvert, puis vérifient qu’ils répondent. La première est à refaire dans chaque nouveau terminal.",
          "These two lines make the programs of PPOStudio available in the open terminal, then check that they answer. Type the first one again in each new terminal.",
        ),
      ),
      raw(linux, 'export PATH="$HOME/ppostudio/bin:$PATH"\nppokit-run --help'),
      raw(
        windows,
        '$env:Path = "$HOME\\ppostudio\\bin;$env:Path"\nppokit-run --help',
      ),
      say(
        t(
          "La liste des commandes s’affiche : train, eval, play, export… Le SDK est prêt.",
          "The list of commands appears: train, eval, play, export… The SDK is ready.",
        ),
      ),
      head(t("Ce dont il dépend", "What it depends on"), "autonomous"),
      rows([
        [
          t("Bibliothèques à installer", "Libraries to install"),
          t(
            "Aucune : ni Python, ni PyTorch, ni CUDA. Le calcul se fait sur le processeur. Rien n’est téléchargé à la compilation.",
            "None: no Python, no PyTorch, no CUDA. It computes on the processor. Nothing is downloaded when you compile.",
          ),
        ],
        [
          t("Vos fichiers incluent", "Your files include"),
          t(
            "35 en-têtes publics, qui ne demandent que la bibliothèque standard de C++17.",
            "35 public headers, which ask only for the standard library of C++17.",
          ),
        ],
        [
          t("Code tiers", "Third-party code"),
          t(
            "nlohmann/json 3.12 (licence MIT), déjà dans l’archive. Si votre projet CMake l’a déjà, le sien est utilisé.",
            "nlohmann/json 3.12 (MIT licence), already in the archive. If your CMake project already has it, that one is used.",
          ),
        ],
        [
          t("Chargé par votre programme", "Loaded by your program"),
          t(
            "Une seule bibliothèque à nous : ppokit_graph_network (2,4 Mo sous Linux, 1,4 Mo sous Windows). Le reste est la bibliothèque C++ du système.",
            "A single library of ours: ppokit_graph_network (2.4 MB on Linux, 1.4 MB on Windows). The rest is the C++ library of the system.",
          ),
        ],
        [
          t("Systèmes", "Systems"),
          t(
            "Windows 10 ou 11 et Linux (Ubuntu 22.04, Debian 12 ou plus récents), en 64 et 32 bits. Pas de paquet pour macOS.",
            "Windows 10 or 11 and Linux (Ubuntu 22.04, Debian 12 or newer), 64 and 32 bits. No package for macOS.",
          ),
        ],
        [
          t("Compilateurs", "Compilers"),
          t(
            "GCC 11 ou plus récent, ou Visual Studio 2022. Sous Windows, le paquet Release va avec --config Release ; pour déboguer, prenez le paquet Debug.",
            "GCC 11 or newer, or Visual Studio 2022. On Windows, the Release package goes with --config Release; to debug, take the Debug package.",
          ),
        ],
        [
          t("Versions suivantes", "Later versions"),
          t(
            "Un programme écrit pour une version 2.x se compile avec toute version 2.x plus récente. Un en-tête public ne disparaît que dans une version majeure. Une bibliothèque Environment déjà compilée porte un numéro d’interface : si une version le change, elle est refusée avec un message, et il suffit de la recompiler. Pour exiger une version : find_package(PPOStudio 2.2 CONFIG REQUIRED).",
            "A program written for a 2.x version compiles with every later 2.x. A public header only leaves in a major version. An Environment library already built carries an interface number: if a version changes it, the library is refused with a message, and you only need to rebuild it. To require a version: find_package(PPOStudio 2.2 CONFIG REQUIRED).",
          ),
        ],
      ]),
      proof(
        t(
          "Essayé avec le SDK 2.3.0 sous Linux : les 35 en-têtes se compilent en C++17, et l’exemple Catch se compile puis apprend, réseau coupé.",
          "Tried with SDK 2.3.0 on Linux: the 35 headers compile in C++17, and the Catch example compiles then learns with the network off.",
        ),
      ),
      links(
        [
          t(
            "Le paquet CMake en détail (en anglais)",
            "The CMake package in detail",
          ),
          at("manual", "&page=reference/cmake-package"),
        ],
        [
          t(
            "La promesse de compatibilité (en anglais)",
            "The compatibility promise",
          ),
          at("manual", "&page=reference/compatibility"),
        ],
      ),
    ],
  },
  {
    id: "first",
    name: t("Premier projet", "First project"),
    title: t("Un projet complet à copier", "A complete project to copy"),
    text: t(
      "Une pièce doit rester à 20 °C. À chaque pas, l’IA allume ou coupe le chauffage. Personne ne lui dit la règle : elle la trouve avec les points. Créez un dossier thermostat, puis copiez-y ces cinq fichiers.",
      "A room must stay at 20 °C. At every step, the AI switches the heater on or off. Nobody tells it the rule: it finds it with the points. Create a folder named thermostat, then copy these five files into it.",
    ),
    parts: [
      head(t("1. Le programme", "1. The program")),
      page("thermostat/main.cpp"),
      page("thermostat/CMakeLists.txt"),
      head(t("2. Le problème et le réseau", "2. The problem and the network")),
      say(
        t(
          "task.json dit ce que l’IA voit, fait et gagne. network.json décrit deux petits réseaux : l’acteur (actor) choisit l’action, le critique (critic) estime les points à venir et ne sert qu’à apprendre. project.json donne le nom du projet à Studio et à ppokit-run.",
          "task.json says what the AI sees, does and earns. network.json describes two small networks: the actor chooses the action, the critic estimates the points to come and is only used to learn. project.json gives the name of the project to Studio and to ppokit-run.",
        ),
      ),
      page("thermostat/task.json"),
      page("thermostat/network.json"),
      page("thermostat/project.json"),
      head(t("3. Compiler et lancer", "3. Build and run")),
      say(t("Dans le dossier thermostat :", "In the thermostat folder:")),
      raw(
        linux,
        'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\n./thermostat',
      ),
      raw(
        windows,
        'cmake -S . -B build -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\n.\\thermostat.exe',
      ),
      raw(
        expected,
        "update 5\nupdate 10\nupdate 15\nupdate 20\nstep  0: 14.0 degrees\nstep  5: 16.5 degrees\nstep 10: 19.0 degrees\nstep 15: 20.5 degrees\nstep 20: 20.0 degrees",
      ),
      say(
        t(
          "Une mise à jour (« update ») est une correction du réseau ; ici, une tous les 2 048 pas. Ensuite, la pièce part de 14 °C : l’IA chauffe, puis reste autour de 20 °C. Sur un autre ordinateur, la fin peut différer d’un demi-degré.",
          "An update is one correction of the network; here, one every 2,048 steps. Then the room starts at 14 °C: the AI heats, then stays around 20 °C. On another computer, the end may differ by half a degree.",
        ),
      ),
      say(
        t(
          "Relancez le programme : il n’affiche plus que les températures, car l’IA est enregistrée dans checkpoints/. Pour tout réapprendre, supprimez ce dossier. Pour changer de projet, remplacez les lignes de la température par les vôtres et décrivez vos nombres dans task.json.",
          "Run the program again: it only prints the temperatures, because the AI is saved in checkpoints/. To learn everything again, delete that folder. For a project of your own, replace the lines of the temperature with yours and describe your numbers in task.json.",
        ),
      ),
      proof(
        t(
          "Copié, compilé et lancé avec le SDK 2.3.0 sous Linux (GCC 13.3, CMake 3.28) : l’apprentissage prend moins d’une seconde.",
          "Copied, compiled and run with SDK 2.3.0 on Linux (GCC 13.3, CMake 3.28): the learning takes less than a second.",
        ),
      ),
    ],
  },
  {
    id: "task",
    name: "task.json",
    title: t("Décrire le problème à l’IA", "Describe the problem to the AI"),
    text: t(
      "task.json est le contrat entre votre programme et l’IA. Il fixe la taille et l’ordre de tous les tableaux que vous échangez.",
      "task.json is the contract between your program and the AI. It sets the size and the order of every array you exchange.",
    ),
    parts: [
      rows([
        [
          "observation",
          t(
            "Les nombres (float) que l’IA voit à chaque pas. Gardez-les entre −1 et 1 environ : 800 pixels deviennent 0,8.",
            "The numbers (float) that the AI sees at every step. Keep them roughly between −1 and 1: 800 pixels become 0.8.",
          ),
        ],
        [
          '"head": "categorical"',
          t(
            "Un choix dans une liste : gauche, droite, arrêt. L’action est le numéro du choix, à partir de 0.",
            "One choice in a list: left, right, stop. The action is the number of the choice, from 0.",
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
            'Une valeur continue : un volant, une poussée. « bounds » donne ses limites. Avec un Agent, "map": "clip" y ramène l’action ; dans une classe Environment, bornez-la vous-même.',
            'A continuous value: a wheel, a push. “bounds” gives its limits. With an Agent, "map": "clip" keeps the action inside; in an Environment class, clamp it yourself.',
          ),
        ],
        [
          "rewards",
          t(
            "Les points, canal par canal, et leur poids. Studio peut changer les poids pendant l’entraînement. Un entraînement repris garde les poids enregistrés avec lui : pour appliquer ceux que vous changez dans task.json, recompilez (classe Environment), puis repartez de zéro (resume = false, ou ppokit-run train --fresh).",
            "The points, channel by channel, and their weights. Studio can change the weights during a training. A resumed training keeps the weights saved with it: to apply the ones you change in task.json, build again (Environment class), then start from nothing (resume = false, or ppokit-run train --fresh).",
          ),
        ],
        [
          "metrics",
          t(
            "En option : ce qui juge un épisode, c’est-à-dire un essai complet. Réussi ou non, durée. L’examen s’en sert, pas l’apprentissage.",
            "Optional: what judges an episode, that is one whole trial. A success or not, time taken. The exam uses it, the learning does not.",
          ),
        ],
      ]),
      say(
        t(
          "Cet autre exemple, un chariot à arrêter sur une marque, a une action continue, deux canaux de points et deux mesures :",
          "This other example, a cart to stop on a mark, has a continuous action, two channels of points and two metrics:",
        ),
      ),
      async (s) =>
        codeBlock(
          s,
          (await kitFiles("cart"))["task.json"].trim(),
          "cart / task.json",
          french,
        ),
      head(
        t(
          "Choisir la méthode : PPO, MAPPO, DQN ou SAC",
          "Choose the method: PPO, MAPPO, DQN or SAC",
        ),
      ),
      say(
        t(
          "Sans rien écrire, vous avez PPO pour un agent et MAPPO pour une équipe : commencez ainsi. Les réglages se changent dans training.json, un fichier facultatif placé à côté de task.json. Celui-ci choisit DQN :",
          "Write nothing, and you get PPO for one agent and MAPPO for a team: start there. The settings change in training.json, an optional file beside task.json. This one chooses DQN:",
        ),
      ),
      raw(
        "training.json",
        '{\n  "schema": "ppokit.train/1",\n  "algorithm": "dqn"\n}',
      ),
      rows([
        [
          "PPO",
          t(
            "Un agent, toutes les sortes d’actions. Le choix par défaut.",
            "One agent, every kind of action. The default.",
          ),
        ],
        [
          "MAPPO",
          t(
            "Une équipe : les agents partagent un réseau, chacun avec sa vue.",
            "A team: the agents share one network, each with its own view.",
          ),
        ],
        [
          "DQN",
          t(
            'Un agent qui fait un seul choix dans une liste. Il garde les pas passés et y réapprend : utile quand un pas coûte cher à simuler. Sans mémoire (gru, lstm) ni "normalize": "running".',
            'One agent that makes a single choice in a list. It keeps past steps and learns from them again: useful when a step is slow to simulate. Without memory (gru, lstm) or "normalize": "running".',
          ),
        ],
        [
          "SAC",
          t(
            "Un agent qui règle des quantités : une tension, une vitesse, une vanne. Il garde aussi les pas passés : utile quand un pas est lent ou cher. Studio prépare le projet pour lui.",
            "One agent that sets amounts: a voltage, a speed, a valve. It keeps past steps too: useful when a step is slow or dear. Studio prepares the project for it.",
          ),
        ],
      ]),
      proof(
        t(
          "Essayé avec le SDK 2.3.0 : avec ce training.json, l’exemple Catch apprend par DQN et rattrape 1 000 balles sur 1 000 après 100 mises à jour.",
          "Tried with SDK 2.3.0: with this training.json, the Catch example learns by DQN and catches 1,000 balls out of 1,000 after 100 updates.",
        ),
      ),
      links([
        t(
          "Toutes les clés des fichiers (en anglais)",
          "Every key of the files",
        ),
        at("manual", "&page=reference/project-files"),
      ]),
    ],
  },
  {
    id: "agent",
    name: "Agent (C++)",
    pick: [
      "C++ · Agent",
      t("Mon programme garde sa boucle", "My program keeps its loop"),
      t(
        "Deux appels par pas : Act, puis Learn. Le plus simple pour un programme qui existe déjà.",
        "Two calls per step: Act, then Learn. The simplest for a program that already exists.",
      ),
    ],
    title: t("Agent : l’IA dans votre boucle", "Agent: the AI in your loop"),
    text: t(
      "C’est la façon du thermostat. Votre programme reste le chef : avant chaque pas, il demande une action ; après, il dit ce qu’elle a donné. Voici ce que chaque appel reçoit, rend et refuse.",
      "This is the way of the thermostat. Your program stays in charge: before each step, it asks for an action; after it, it says what the action gave. Here is what each call takes, returns and refuses.",
    ),
    parts: [
      rows([
        [
          "Agent(AgentOptions const&)",
          t(
            "Lit les fichiers du projet et reprend l’IA enregistrée. À créer une fois, avant la boucle. Lève une exception qui dit la raison si un fichier est faux ou si un autre programme entraîne le même dossier.",
            "Reads the files of the project and resumes the saved AI. Create it once, before the loop. Throws an exception that says why when a file is wrong or when another program trains the same folder.",
          ),
        ],
        [
          "void Act(float const* observation, float* action)",
          t(
            "Lit ObservationSize() nombres, écrit ActionSize() nombres. Pendant l’apprentissage, l’action varie un peu pour explorer ; ensuite, c’est la meilleure connue.",
            "Reads ObservationSize() numbers, writes ActionSize() numbers. While it learns, the action varies a little to explore; afterwards it is the best one known.",
          ),
        ],
        [
          "bool Learn(double const* rewards, StepEnd end, float const* next)",
          t(
            "Lit RewardCount() points bruts : l’agent les multiplie lui-même par les poids. « end » dit si l’épisode est fini. « next » est ce que montre le programme après le pas, avant de recommencer un épisode. Rend true quand le réseau vient d’être corrigé.",
            "Reads RewardCount() raw points: the agent multiplies them by the weights itself. “end” says whether the episode is over. “next” is what the program shows after the step, before another episode starts. Returns true when the network was just corrected.",
          ),
        ],
        [
          "bool Learning()",
          t(
            "Vrai tant que l’IA apprend. Après, Act peut être appelé seul. Un Learn placé après un Act ne fait plus rien et rend false ; sans Act avant lui, il lève encore une exception.",
            "True while the AI learns. Afterwards Act may be called alone. A Learn after an Act does nothing and returns false; without an Act before it, it still throws.",
          ),
        ],
        [
          "Updates() · Paused() · RewardWeights()",
          t(
            "Le nombre de mises à jour depuis le début, reprises comprises ; vrai pendant une pause demandée par Studio ; les poids en vigueur. En pause, votre programme continue : Act donne la meilleure action connue et Learn ignore le pas.",
            "The number of updates since the start, resumed runs included; true during a pause asked by Studio; the weights in force. During a pause your program goes on: Act gives the best known action and Learn ignores the step.",
          ),
        ],
        [
          "void Save() · void Finish()",
          t(
            "Enregistre maintenant, ou enregistre et termine l’apprentissage. Le destructeur n’enregistre rien : appelez Finish() si votre programme s’arrête avant la fin.",
            "Saves now, or saves and ends the learning. The destructor saves nothing: call Finish() when your program stops before the end.",
          ),
        ],
      ]),
      head("AgentOptions"),
      rows([
        [
          'project = "."',
          t(
            "Le dossier de task.json et de network.json.",
            "The folder of task.json and network.json.",
          ),
        ],
        [
          "learn = true",
          t(
            "false : agit avec l’IA enregistrée, sans rien apprendre ni écrire.",
            "false: acts with the saved AI, learning and writing nothing.",
          ),
        ],
        [
          "resume = true",
          t(
            "false : range l’ancien entraînement dans checkpoints/archive/ et repart de zéro.",
            "false: puts the former training in checkpoints/archive/ and starts from nothing.",
          ),
        ],
        [
          "updates = 0",
          t(
            "Le nombre de mises à jour après lequel l’apprentissage s’arrête. 0 : sans limite.",
            "The number of updates after which the learning ends. 0: no limit.",
          ),
        ],
        [
          "saveEvery = 10",
          t(
            "Les mises à jour entre deux enregistrements. 0 : seulement à la fin, ou quand vous appelez Save().",
            "The updates between two saves. 0: only at the end, or when you call Save().",
          ),
        ],
        [
          "control",
          t(
            'Relie le programme à Studio : pause, arrêt et poids des points en direct. Donnez-lui ppokit::host::ControlArgument(argc, argv), et ajoutez "controlProtocol": "udp/1" à project.json. Sans elle, Studio dessine quand même les courbes.',
            'Connects the program to Studio: pause, stop and weights of the points, live. Give it ppokit::host::ControlArgument(argc, argv), and add "controlProtocol": "udp/1" to project.json. Without it, Studio still draws the curves.',
          ),
        ],
      ]),
      say(
        t(
          "Un vrai programme lit ces options dans sa ligne de commande. L’exemple Catch, où une raquette rattrape des balles, le fait ainsi :",
          "A real program reads these options from its command line. The Catch example, where a paddle catches balls, does it this way:",
        ),
      ),
      kit(
        "catch",
        "main.cpp",
        "ppokit::host::AgentOptions options;",
        "ppokit::host::Agent agent(options);",
      ),
      head(t("Mémoire, fils et durée", "Memory, threads and time")),
      rows([
        [
          t("Vos tableaux", "Your arrays"),
          t(
            "Ils restent à vous : l’agent les lit pendant l’appel et ne garde pas les pointeurs. C++ ne vérifie pas leur taille ; comparez-la à ObservationSize(), ActionSize() et RewardCount() au démarrage.",
            "They stay yours: the agent reads them during the call and keeps no pointer. C++ does not check their size; compare it with ObservationSize(), ActionSize() and RewardCount() when you start.",
          ),
        ],
        [
          t("Ordre", "Order"),
          t(
            "Act, puis Learn, toujours en alternance tant que l’IA apprend. Après une fin d’épisode, recommencez-en un.",
            "Act, then Learn, always in turn while the AI learns. After the end of an episode, start another one.",
          ),
        ],
        [
          t("Fils d’exécution", "Threads"),
          t(
            "La classe n’est pas protégée : appelez un même Agent depuis un seul fil à la fois. Pour piloter plusieurs personnages avec une IA déjà entraînée, créez un Agent par personnage avec learn = false. Un seul Agent à la fois peut apprendre dans un dossier.",
            "The class is not thread-safe: call an Agent from one thread at a time. To drive several characters with a trained AI, create one Agent per character with learn = false. Only one Agent at a time can learn in a folder.",
          ),
        ],
        [
          t("Durée", "Time"),
          t(
            "Act est très court. Le Learn qui corrige le réseau rend la main après son calcul : quelques dizaines de millisecondes pour un petit réseau, plus pour un grand. Sur une machine réelle, entraînez l’IA d’abord en simulation, puis passez learn à false.",
            "Act is very short. The Learn that corrects the network returns after its computation: some tens of milliseconds for a small network, more for a large one. On a real machine, train in simulation first, then set learn to false.",
          ),
        ],
        [
          t("Même résultat", "Same result"),
          t(
            'Sur une même machine et avec le même SDK, un entraînement repris de zéro redonne la même IA si votre simulation est elle aussi reproductible. La graine se règle dans training.json : "ppo": { "seed": 1 }. Un autre compilateur ou processeur peut changer le résultat.',
            'On one machine with the same SDK, a training started from nothing gives the same AI again if your simulation is reproducible too. Set the seed in training.json: "ppo": { "seed": 1 }. Another compiler or processor may change the result.',
          ),
        ],
        [
          t("Limites", "Limits"),
          t(
            'Un agent et une simulation. Une équipe, ou "environments" au-dessus de 1, est refusée avec un message : prenez la classe Environment ci-dessous. Pour jouer avec une IA entraînée sur plusieurs simulations, mettez "environments" à 1 dans le training.json livré : l’IA ne change pas. Les canaux de points marqués "potential" sont refusés aussi : calculez-les dans votre programme.',
            'One agent and one simulation. A team, or "environments" above 1, is refused with a message: use the Environment class below. To play with an AI trained on several simulations, set "environments" to 1 in the training.json you ship: the AI does not change. Reward channels marked "potential" are refused too: compute them in your program.',
          ),
        ],
      ]),
      proof(
        t(
          "Essayé avec le SDK 2.3.0 : après 100 mises à jour, Catch rattrape 1 000 balles sur 1 000. Sur notre PC Linux, Act prend environ 1 microseconde, et une correction au plus 22 ms.",
          "Tried with SDK 2.3.0: after 100 updates, Catch catches 1,000 balls out of 1,000. On our Linux PC, Act takes about 1 microsecond, and a correction at most 22 ms.",
        ),
      ),
      links(
        [
          t("L’exemple Catch expliqué", "The Catch example explained"),
          at("example", "&game=catch"),
        ],
        [
          t(
            "Le tutoriel : garder sa boucle (en anglais)",
            "The tutorial: keep your loop",
          ),
          at("manual", "&page=tutorials/your-own-loop"),
        ],
      ),
    ],
  },
  {
    id: "environment",
    name: "Environment (C++)",
    pick: [
      "C++ · Environment",
      t("PPOStudio lance ma simulation", "PPOStudio runs my simulation"),
      t(
        "Une classe avec Reset et Step. Le plus rapide : des milliers d’épisodes, sans affichage.",
        "One class with Reset and Step. The fastest: thousands of episodes, without a display.",
      ),
    ],
    title: t(
      "Environment : la simulation dans une classe",
      "Environment: the simulation in one class",
    ),
    text: t(
      "Écrivez les règles dans une classe ; une ligne l’exporte dans une bibliothèque. ppokit-run la charge, la fait tourner à pleine vitesse et lui fait passer des examens. Voici le pas du chariot, puis la ligne d’export.",
      "Write the rules in one class; one line exports it in a library. ppokit-run loads it, runs it at full speed and holds exams. Here is the step of the cart, then the line that exports it.",
    ),
    parts: [
      kit(
        "cart",
        "environment.cpp",
        "StepEnd Step(float const* action",
        "return steps_ == StepLimit",
        "\n}",
      ),
      kit(
        "cart",
        "environment.cpp",
        "// Exports the class",
        "PPOKIT_ENVIRONMENT",
      ),
      say(
        t(
          "Layout et cart_layout.hpp ne s’écrivent pas à la main : la fonction CMake ppokit_bind_task_contract les produit depuis task.json. Les tailles viennent donc toujours du contrat.",
          "Layout and cart_layout.hpp are not written by hand: the CMake function ppokit_bind_task_contract makes them from task.json. The sizes therefore always come from the contract.",
        ),
      ),
      head(
        t(
          "Compiler, entraîner, faire passer l’examen",
          "Build, train, hold the exam",
        ),
      ),
      say(
        t(
          "Téléchargez cart.zip, décompressez-le et ouvrez un terminal dans le dossier cart. Les commandes sont les mêmes sous Linux et Windows, une fois le PATH réglé comme plus haut :",
          "Download cart.zip, extract it and open a terminal in the cart folder. The commands are the same on Linux and Windows, once the PATH is set as above:",
        ),
      ),
      raw(
        "Terminal",
        'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\nppokit-run train --project . --updates 100\nppokit-run eval --project . --suite cart_confirmation',
      ),
      raw(
        t("Dernière ligne affichée", "Last line printed"),
        "evaluation 'cart_confirmation' at update 100: 64 episodes, passed  [stopped.rate 1 ok]  [steps.mean 16.6406 ok]",
      ),
      say(
        t(
          "stopped.rate vaut 1 : le chariot s’est arrêté sur la marque dans les 64 épisodes de l’examen. steps.mean est le nombre moyen de pas ; il peut changer un peu d’un ordinateur à l’autre. Si l’examen est raté, la ligne dit « not passed » et la commande rend le code 3 : pratique dans un test automatique.",
          "stopped.rate is 1: the cart stopped on the mark in the 64 episodes of the exam. steps.mean is the mean number of steps; it may change a little from one computer to another. When the exam is failed, the line says “not passed” and the command returns code 3: handy in an automatic test.",
        ),
      ),
      head(t("Ce que la classe doit avoir", "What the class must have")),
      rows([
        [
          "Class(std::filesystem::path const& project, std::uint64_t seed)",
          t(
            "Reçoit le dossier du projet et une graine, le nombre qui fixe le hasard : même graine, mêmes épisodes. N’utilisez pas d’autre source de hasard.",
            "Receives the project folder and a seed, the number that fixes chance: same seed, same episodes. Use no other source of chance.",
          ),
        ],
        [
          "void Reset(float* observation, float* world)",
          t(
            "Commence un épisode et écrit la première observation. « world » sert à l’image ; il peut être nul.",
            "Starts an episode and writes the first observation. “world” is for the picture; it may be null.",
          ),
        ],
        [
          "StepEnd Step(float const* action, float* observation, float* world, double* rewards)",
          t(
            "Avance d’un pas. Écrit l’observation, puis un nombre par canal de points, déjà multiplié par son poids. C’est l’inverse d’Agent, qui veut des points bruts.",
            "Runs one step. Writes the observation, then one number per channel of points, already multiplied by its weight. This is the opposite of Agent, which wants raw points.",
          ),
        ],
        [
          "void SetWeights(double const*) · void Weights(double*) const",
          t(
            "Reçoit et rend les poids, un par canal, dans l’ordre de task.json.",
            "Receives and returns the weights, one per channel, in the order of task.json.",
          ),
        ],
      ]),
      head(t("Comment finit un pas", "How a step ends")),
      rows([
        ["StepEnd::Running", t("L’épisode continue.", "The episode goes on.")],
        [
          "StepEnd::Terminated",
          t(
            "Vraiment fini : réussi, raté, tombé. Plus rien à gagner ensuite.",
            "Really over: a success, a failure, a fall. Nothing left to earn.",
          ),
        ],
        [
          "StepEnd::Truncated",
          t(
            "Arrêté par le temps. Ne le confondez pas avec un échec : l’IA apprendrait à tort que sa position était mauvaise.",
            "Stopped by the clock. Do not mix it up with a failure: the AI would wrongly learn that its position was bad.",
          ),
        ],
      ]),
      head(t("En option", "Optional")),
      rows([
        [
          "static constexpr std::size_t MetricCount · void EpisodeMetrics(double*) const",
          t(
            "Les mesures de l’examen, dans l’ordre de « metrics ».",
            "The measures of the exam, in the order of “metrics”.",
          ),
        ],
        [
          "void ApplyCurriculumStage(std::string const& name, std::string const& payload)",
          t(
            "Règle la difficulté du niveau en cours. « payload » est le texte JSON que vous avez écrit dans curriculum.json.",
            "Sets the difficulty of the current level. “payload” is the JSON text you wrote in curriculum.json.",
          ),
        ],
        [
          "static constexpr bool ParallelInstances = true",
          t(
            "Autorise plusieurs exemplaires sur plusieurs fils, si vos objets ne partagent rien qui change : ni variable globale, ni bibliothèque non protégée. Sans cette ligne, ils avancent l’un après l’autre. Leur nombre est « environments » dans training.json, de 1 à 256.",
            "Allows several copies on several threads, if your objects share nothing that changes: no global variable, no library that is not thread-safe. Without this line, they step one after the other. Their number is “environments” in training.json, from 1 to 256.",
          ),
        ],
        [
          "void ResetEvaluation(seed, episode, episodes, observation, world)",
          t(
            "Choisit le départ de chaque épisode d’examen. Les trois premiers sont des std::uint32_t. Pour une équipe, ajoutez std::uint8_t* available entre observation et world : sans lui, le code se compile, mais seul le premier agent est déclaré présent.",
            "Chooses the start of each episode of an exam. The first three are std::uint32_t. For a team, add std::uint8_t* available between observation and world: without it the code compiles, but only the first agent is declared present.",
          ),
        ],
      ]),
      say(
        t(
          "Si une de ces fonctions lève une exception, l’entraînement s’arrête et son message s’affiche. Le nombre de fils change la vitesse, pas le résultat.",
          "When one of these functions throws an exception, the training stops and its message is printed. The number of threads changes the speed, not the result.",
        ),
      ),
      proof(
        t(
          "Essayé avec le SDK 2.3.0 sous Linux : compilation, 100 mises à jour en une seconde environ, 64 épisodes d’examen réussis sur 64. Mêmes poids du réseau avec 1 et 2 fils.",
          "Tried with SDK 2.3.0 on Linux: build, 100 updates in about one second, 64 exam episodes passed out of 64. Same network weights with 1 and 2 threads.",
        ),
      ),
      links(
        [
          t("L’exemple Cart expliqué", "The Cart example explained"),
          at("example", "&game=cart"),
        ],
        [
          t(
            "Écrire son projet pas à pas (en anglais)",
            "Write your own project, step by step",
          ),
          at("manual", "&page=tutorials/write-your-own-game"),
        ],
      ),
    ],
  },
  {
    id: "team",
    name: t("Une équipe", "A team"),
    title: t(
      "Une équipe : plusieurs agents, un seul réseau",
      "A team: several agents, one network",
    ),
    text: t(
      "La même classe, avec le nombre d’agents. Chaque tableau reçoit une ligne par agent : l’agent i commence à i × la taille d’une ligne. Le même réseau les pilote tous, chacun avec sa vue (MAPPO).",
      "The same class, with the number of agents. Every array gets one row per agent: agent i starts at i × the size of a row. The same network drives them all, each with its own view (MAPPO).",
    ),
    parts: [
      kit(
        "starteam",
        "environment.cpp",
        "static constexpr std::size_t Agents = 2;",
        "Agents = 2;",
      ),
      kit(
        "starteam",
        "environment.cpp",
        "StepEnd Step(float const* actions",
        "return steps_ == StepLimit",
        "\n}",
      ),
      rows([
        [
          "void Reset(float* observations, std::uint8_t* available, float* world)",
          t(
            "Commence un épisode pour toute l’équipe. Elle remplace le Reset à deux tableaux ; Step reçoit aussi available, rewards et channels, comme ci-dessus.",
            "Starts an episode for the whole team. It replaces the Reset with two arrays; Step also takes available, rewards and channels, as above.",
          ),
        ],
        [
          "std::uint8_t* available",
          t(
            "Une case par agent, à remplir dans Reset et Step : 1 s’il est présent, 0 sinon. Un agent absent n’agit pas et n’apprend pas.",
            "One cell per agent, to fill in Reset and Step: 1 when it is there, 0 otherwise. An absent agent neither acts nor learns.",
          ),
        ],
        [
          "double* rewards",
          t("Le total de chaque agent.", "The total of each agent."),
        ],
        [
          "double* channels",
          t(
            "Le détail, canal par canal, pour les courbes de Studio. Son total doit être celui de « rewards ».",
            "The detail, channel by channel, for the curves of Studio. Its sum must be that of “rewards”.",
          ),
        ],
        [
          '"agents" (task.json)',
          t(
            "Le nombre d’agents, le même que dans la classe.",
            "The number of agents, the same as in the class.",
          ),
        ],
      ]),
      links([
        t("L’exemple Starteam expliqué", "The Starteam example explained"),
        at("example", "&game=starteam"),
      ]),
    ],
  },
  {
    id: "python",
    name: "Python",
    pick: [
      "Python · Gymnasium",
      t("Mon programme est en Python", "My program is in Python"),
      t(
        "Une fonction make() qui rend la simulation. Aucune compilation.",
        "One make() function that returns the simulation. Nothing to compile.",
      ),
    ],
    title: t(
      "Python : une simulation, sans C++",
      "Python: a simulation, without C++",
    ),
    text: t(
      "PPOStudio appelle make() et reçoit une simulation au format Gymnasium, la forme courante en Python : reset et step. Voici le même thermostat. Créez un dossier room, puis copiez-y ces quatre fichiers.",
      "PPOStudio calls make() and gets a simulation in the Gymnasium format, the usual shape in Python: reset and step. Here is the same thermostat. Create a folder named room, then copy these four files into it.",
    ),
    parts: [
      page("room-python/game.py"),
      page("room-python/project.json"),
      page("thermostat/task.json"),
      page("thermostat/network.json"),
      raw(
        linux,
        "python3 -m venv .venv\n.venv/bin/python -m pip install gymnasium\nppokit-run train --project . --updates 20\nppokit-run play --project . --episodes 100",
      ),
      raw(
        "Windows · PowerShell",
        "python -m venv .venv\n.venv\\Scripts\\python -m pip install gymnasium\nppokit-run train --project . --updates 20\nppokit-run play --project . --episodes 100",
      ),
      say(
        t(
          "« mean return » est le total moyen des points d’un épisode. Il monte d’environ −36 à la première mise à jour à environ −6 à la dernière : 0 serait une pièce toujours à 20 °C, ce que le départ interdit.",
          "“mean return” is the mean total of points of an episode. It rises from about −36 at the first update to about −6 at the last: 0 would be a room always at 20 °C, which its start does not allow.",
        ),
      ),
      rows([
        [
          "make(render_mode=None)",
          t(
            'Rend un environnement Gymnasium, ou un environnement parallèle PettingZoo pour une équipe. ppokit-run play l’appelle avec render_mode="human" : à vous d’ouvrir une fenêtre, si vous en voulez une, et d’y dessiner dans reset et step. PPOStudio n’appelle pas render().',
            'Returns a Gymnasium environment, or a PettingZoo parallel environment for a team. ppokit-run play calls it with render_mode="human": open a window there if you want one, and draw in it inside reset and step. PPOStudio does not call render().',
          ),
        ],
        [
          "step → (observation, reward, terminated, truncated, info)",
          t(
            'Un seul canal de points : reward. Plusieurs : info["rewards"] les donne par nom. Les mesures se lisent dans le dernier info. Les points sont bruts.',
            'One channel of points: reward. Several: info["rewards"] gives them by name. The metrics are read in the last info. The points are raw.',
          ),
        ],
        [
          ".venv",
          t(
            "L’environnement Python du dossier est trouvé tout seul. Sans lui, c’est le Python du PATH, ou celui de la variable PPOSTUDIO_PYTHON.",
            "The Python environment of the folder is found by itself. Without it, the Python of the PATH is used, or that of the variable PPOSTUDIO_PYTHON.",
          ),
        ],
        [
          '"ppo": { "environments": 4 }',
          t(
            'Dans training.json, à l’intérieur de "ppo" : le nombre de simulations menées ensemble. Chacune est un processus Python à part.',
            'In training.json, inside "ppo": the number of simulations run together. Each one is a Python process of its own.',
          ),
        ],
      ]),
      say(
        t(
          "Un jeu qui existe déjà tient en quelques lignes. Ici Flappy Bird, installé par pip :",
          "A game that already exists takes a few lines. Here Flappy Bird, installed by pip:",
        ),
      ),
      kit(
        "flappy",
        "game.py",
        "import flappy_bird_gymnasium",
        "score_limit=20)",
      ),
      proof(
        t(
          "Essayé avec PPOStudio 2.3.0 sous Linux, Python 3.13 : la pièce apprend en une seconde environ, et Flappy Bird s’installe et s’entraîne.",
          "Tried with PPOStudio 2.3.0 on Linux, Python 3.13: the room learns in about one second, and Flappy Bird installs and trains.",
        ),
      ),
      links(
        [
          t("L’exemple Flappy expliqué", "The Flappy example explained"),
          at("example", "&game=flappy"),
        ],
        [
          t(
            "Le tutoriel Python complet (en anglais)",
            "The full Python tutorial",
          ),
          at("manual", "&page=tutorials/python-games"),
        ],
      ),
    ],
  },
  {
    id: "view",
    name: t("L’image", "The picture"),
    title: t("Montrer ce qui se passe", "Show what happens"),
    text: t(
      "En option, pour une classe Environment. Reset et Step remplissent « world » ; une petite bibliothèque l’envoie à ppokit-viewer, qui le dessine. L’entraînement n’attend jamais l’image, et une rediffusion s’ouvre avec le même code.",
      "Optional, for an Environment class. Reset and Step fill “world”; a small library sends it to ppokit-viewer, which draws it. The training never waits for the picture, and a replay opens with the same code.",
    ),
    parts: [
      kit(
        "lander",
        "visualiser.cpp",
        "void Render(Canvas const& canvas)",
        "fuel ",
        "\n}",
      ),
      rows([
        [
          "Receive(Frame const&)",
          t(
            "Reçoit la dernière image de la simulation.",
            "Receives the latest frame of the simulation.",
          ),
        ],
        [
          "Render(Canvas const&)",
          t(
            "Dessine : Clear, Line, Rectangle, Circle, Triangle, Text. Les positions sont en pixels, depuis le coin en haut à gauche.",
            "Draws: Clear, Line, Rectangle, Circle, Triangle, Text. Positions are in pixels, from the top left corner.",
          ),
        ],
        [
          "static char const* Name() · LanderView(std::string const& config) · void Input(PpokitViewInput const&)",
          t(
            "Obligatoires aussi : le nom de la vue, son constructeur, et la souris et le clavier. Input peut rester vide.",
            "Required too: the name of the view, its constructor, and the mouse and keyboard. Input may stay empty.",
          ),
        ],
        [
          "PPOKIT_COMPONENTS(LanderWatch)",
          t(
            "Exporte le bloc qui envoie « world ». Il est branché sous « observers » dans network.json.",
            "Exports the block that sends “world”. It is wired under “observers” in network.json.",
          ),
        ],
        [
          "PPOKIT_VIEWS(LanderView)",
          t("Exporte la vue, en une ligne.", "Exports the view, in one line."),
        ],
      ]),
      say(
        t(
          "Dans le projet lander compilé et entraîné comme cart, ces deux lignes enregistrent un examen, puis l’ouvrent. La barre d’espace met en pause, les flèches avancent pas à pas.",
          "In the lander project, built and trained like cart, these two lines record an exam, then open it. The space bar pauses, the arrows go step by step.",
        ),
      ),
      raw(
        "Terminal",
        "ppokit-run eval --replay --project . --suite lander_validation\nppokit-viewer --view lander_visualiser --replay checkpoints/evaluation_lander_validation.ppkr",
      ),
      say(
        t(
          "Pour regarder en direct, ouvrez la vue dans un premier terminal, puis jouez dans un second :",
          "To watch live, open the view in one terminal, then play in a second one:",
        ),
      ),
      raw(
        "Terminal",
        "ppokit-viewer --view lander_visualiser\nppokit-run play --project . --realtime",
      ),
      links([
        t("L’exemple Lander expliqué", "The Lander example explained"),
        at("example", "&game=lander"),
      ]),
    ],
  },
  {
    id: "export",
    name: t("Livrer", "Ship"),
    pick: [
      "C99 · Export",
      t("Je livre l’IA dans mon produit", "I ship the AI in my product"),
      t(
        "Un seul fichier .h, en C99, sans dépendance ni allocation de mémoire.",
        "A single .h file, in C99, with no dependency and no memory allocation.",
      ),
    ],
    title: t("Livrer l’IA : un seul fichier", "Ship the AI: a single file"),
    text: t(
      "Une commande transforme l’IA entraînée en un fichier C. Le programme livré n’a plus besoin de PPOStudio. L’IA n’apprend plus : elle applique ce qu’elle sait.",
      "One command turns the trained AI into a C file. The program you ship no longer needs PPOStudio. The AI no longer learns: it applies what it knows.",
    ),
    parts: [
      links([t("Préparer et entraîner Cart", "Set up and train Cart"), "#environment"]),
      say(t("Après l’entraînement, exécutez cette commande depuis le dossier cart.", "After training, run this command from the cart folder.")),
      raw("Terminal", "ppokit-run export --project . --output agent.h"),
      say(
        t(
          "L’IA exportée est la meilleure qui a réussi l’examen, sinon la dernière. Pour choisir : --model BEST ou --model LATEST. La même commande marche dans le dossier d’un projet Agent, comme thermostat ; ppokit-run train, eval et play n’y marchent pas, car c’est votre programme qui mène la boucle.",
          "The exported AI is the best one that passed the exam, otherwise the latest. To choose: --model BEST or --model LATEST. The same command works in the folder of an Agent project, such as thermostat; ppokit-run train, eval and play do not, because your program runs the loop there.",
        ),
      ),
      say(
        t(
          "Trois fichiers sont écrits : agent.h, l’IA ; agent_test.c, son test ; agent_report.md, sa mémoire et ses calculs. Copiez ce programme à côté, sous le nom export.c :",
          "Three files are written: agent.h, the AI; agent_test.c, its test; agent_report.md, its memory and its computations. Copy this program beside them, as export.c:",
        ),
      ),
      page("export.c"),
      raw(
        linux,
        "gcc -std=c99 -O2 export.c -o cart -lm && ./cart\ngcc -std=c99 agent_test.c -o agent_test -lm && ./agent_test",
      ),
      raw(
        windows,
        "cl /O2 export.c; .\\export.exe\ncl agent_test.c; .\\agent_test.exe",
      ),
      raw(
        expected,
        "Stopped on the mark in 25 steps\nOK: 16 decisions and 2 refusals, 0 failed, largest difference 0",
      ),
      rows([
        [
          "void policy_reset(policy_state* state)",
          t(
            "Au début de chaque épisode. Gardez un policy_state par agent : c’est toute sa mémoire.",
            "At the start of every episode. Keep one policy_state per agent: it is all its memory.",
          ),
        ],
        [
          "int policy_act(policy_state* state, const float* observation, float* action)",
          t(
            "Une fois par pas. Lit POLICY_OBSERVATION_SIZE nombres, écrit POLICY_ACTION_SIZE nombres : la meilleure action connue, jamais tirée au hasard.",
            "Once per step. Reads POLICY_OBSERVATION_SIZE numbers, writes POLICY_ACTION_SIZE numbers: the best action known, never drawn at random.",
          ),
        ],
        [
          "POLICY_OK · POLICY_BAD_INPUT · POLICY_BAD_OUTPUT",
          t(
            "La réponse de policy_act. En cas de refus (nombre infini, calcul débordé), l’action est neutre. Neutre ne veut pas dire sans danger : décidez vous-même quoi faire.",
            "The answer of policy_act. After a refusal (an infinite number, an overflow), the action is neutral. Neutral does not mean safe: decide yourself what to do.",
          ),
        ],
      ]),
      head(t("Où cela fonctionne", "Where it works"), "where"),
      say(
        t(
          "Le fichier ne demande qu’un compilateur C99 et sa bibliothèque mathématique. Nous l’avons fait tourner sur PC et dans un navigateur. Nous ne l’avons pas essayé sur une carte embarquée ni sur une console : lancez-y agent_test.c, qui rejoue 16 décisions et compare. Il n’y a pas de module pour Unreal ou Unity. Évitez -ffast-math, qui peut supprimer les contrôles.",
          "The file only needs a C99 compiler and its math library. We have run it on a PC and in a browser. We have not tried it on an embedded board nor on a console: run agent_test.c there, which replays 16 decisions and compares. There is no plugin for Unreal or Unity. Avoid -ffast-math, which can remove the checks.",
        ),
      ),
      say(
        t(
          "Tous les blocs de réseau fournis s’exportent : couches denses, LSTM, GRU, convolutions pour les images, attention. Un bloc que vous écrivez vous-même ne s’exporte pas : la commande le refuse en le nommant.",
          "Every network block provided can be exported: dense layers, LSTM, GRU, convolutions for images, attention. A block that you write yourself cannot: the command refuses it by name.",
        ),
      ),
      proof(
        t(
          "Compilé et lancé avec GCC 13.3 et le SDK 2.3.0, avec -pedantic -Wall -Wextra -Werror : le chariot s’arrête en 25 pas. Cette IA tient dans 4 744 octets de constantes et 264 octets de tableaux sur la pile.",
          "Compiled and run with GCC 13.3 and SDK 2.3.0, with -pedantic -Wall -Wextra -Werror: the cart stops in 25 steps. This AI takes 4,744 bytes of constants and 264 bytes of arrays on the stack.",
        ),
      ),
      (s) =>
        misraNote(
          s,
          t(
            "Code contrôlé selon MISRA C:2012 avec cppcheck : l’export des 14 modèles de ce site (SDK 2.0.1 et 2.0.2), puis celui de Cart avec le SDK 2.3.0. Aucun autre écart que les trois assumés.",
            "Code checked against MISRA C:2012 with cppcheck: the export of the 14 models of this site (SDK 2.0.1 and 2.0.2), then that of Cart with SDK 2.3.0. No deviation other than the three accepted ones.",
          ),
        ),
      head(t("Livrer aussi l’apprentissage", "Ship the learning too")),
      say(
        t(
          "Si votre programme doit garder la classe Agent chez l’utilisateur, livrez à côté de lui :",
          "When your program must keep the Agent class at the user’s, ship beside it:",
        ),
      ),
      rows([
        [
          t("Dans tous les cas", "In every case"),
          t(
            "task.json, network.json, training.json si vous en avez un, les bibliothèques nommées dans « components » de network.json, et checkpoints/policy.ppokit pour jouer avec une IA déjà entraînée (learn = false). Ce fichier est la dernière IA : pour livrer la meilleure, copiez checkpoints/best/policy.ppokit à sa place.",
            "task.json, network.json, training.json if you have one, the libraries named in “components” of network.json, and checkpoints/policy.ppokit to play with a trained AI (learn = false). This file is the latest AI: to ship the best one, copy checkpoints/best/policy.ppokit in its place.",
          ),
        ],
        [
          "Windows",
          t(
            "ppokit_graph_network.dll, que CMake copie déjà, et les DLL de Visual C++ du dossier bin du paquet Release (msvcp140*.dll, vcruntime140*.dll).",
            "ppokit_graph_network.dll, which CMake already copies, and the Visual C++ DLLs of the bin folder of the Release package (msvcp140*.dll, vcruntime140*.dll).",
          ),
        ],
        [
          "Linux",
          t(
            "ppokit_graph_network.so. Pour que le programme la cherche à côté de lui, ajoutez cette ligne au CMakeLists.txt :",
            "ppokit_graph_network.so. To make the program look for it beside itself, add this line to CMakeLists.txt:",
          ),
        ],
      ]),
      raw(
        "CMakeLists.txt",
        'set_target_properties(thermostat PROPERTIES BUILD_RPATH "$ORIGIN")',
      ),
      proof(
        t(
          "Essayé avec le SDK 2.3.0 sous Linux : Catch, déplacé avec ces fichiers et sans le SDK, joue comme avant.",
          "Tried with SDK 2.3.0 on Linux: Catch, moved with these files and without the SDK, plays as before.",
        ),
      ),
      head(
        t(
          "Ce que vous avez le droit de livrer",
          "What you are allowed to ship",
        ),
        "rights",
      ),
      rows([
        [
          t("Sans but commercial", "Noncommercial"),
          t(
            "Projet personnel, études, recherche publique, association : c’est gratuit, et vous pouvez partager. Joignez le fichier LICENSE du SDK à toute partie de PPOStudio que vous donnez.",
            "Personal project, studies, public research, charity: it is free, and you may share. Give the LICENSE file of the SDK with any part of PPOStudio you hand over.",
          ),
        ],
        [
          t("En entreprise, ou pour vendre", "In a company, or to sell"),
          t(
            "Il faut une licence commerciale, même pour un essai interne et même si vous ne livrez que le fichier C exporté. Demandez-la avant d’installer.",
            "You need a commercial licence, even for an internal test and even when you only ship the exported C file. Ask for it before you install.",
          ),
        ],
      ]),
      links(
        [
          t("Demander une licence", "Ask for a licence"),
          at("index", "#licence"),
        ],
        [t("Lire la licence", "Read the licence"), "LICENSE.txt"],
        [
          t("Tout sur l’export (en anglais)", "All about the export"),
          at("manual", "&page=guides/ship-your-agent"),
        ],
      ),
    ],
  },
  {
    id: "errors",
    name: t("Erreurs", "Errors"),
    title: t("Quand ça bloque", "When it does not work"),
    text: t(
      "Le SDK refuse avec une phrase, en anglais, plutôt que d’apprendre de travers. En C++, elle arrive dans une exception dérivée de std::exception ; ppokit-run l’affiche et rend un code différent de 0.",
      "The SDK refuses with a sentence rather than learning the wrong thing. In C++, it comes in an exception derived from std::exception; ppokit-run prints it and returns a code other than 0.",
    ),
    parts: [
      head(t("À la compilation et au lancement", "At build and start")),
      rows([
        [
          'Could not find a package configuration file provided by "PPOStudio"',
          t(
            "CMAKE_PREFIX_PATH ne mène pas au SDK. Il doit désigner le dossier qui contient bin, include et lib. L’application seule ne suffit pas.",
            "CMAKE_PREFIX_PATH does not lead to the SDK. It must name the folder that holds bin, include and lib. The application alone is not enough.",
          ),
        ],
        [
          "ppokit_graph_network.so: cannot open shared object file",
          t(
            "Le SDK a été déplacé depuis la compilation. Recompilez, ou livrez la bibliothèque à côté du programme. Sous Windows, c’est ppokit_graph_network.dll qui manque.",
            "The SDK was moved after the build. Build again, or ship the library beside the program. On Windows, ppokit_graph_network.dll is missing.",
          ),
        ],
        [
          "task.json: cannot open the file",
          t(
            "Le programme est lancé depuis un autre dossier. Placez-vous dans celui du projet, ou donnez son chemin à options.project.",
            "The program was started from another folder. Go to that of the project, or give its path to options.project.",
          ),
        ],
        [
          "compiled task contract differs from task.json",
          t(
            "task.json a changé depuis la compilation de la classe Environment. Recompilez le projet.",
            "task.json changed since the Environment class was built. Build the project again.",
          ),
        ],
        [
          "latest.ppokit: cannot be loaded: task.json changed its shapes or names",
          t(
            "L’IA enregistrée a appris un autre problème. Déplacez le dossier checkpoints/, puis entraînez-en une nouvelle.",
            "The saved AI learned another problem. Move the checkpoints/ folder away, then train a new one.",
          ),
        ],
        [
          "the task has no Gaussian action",
          t(
            "network.json finit par un autre bloc que l’action de task.json : gaussian_head pour gaussian, categorical_head pour categorical, bernoulli_head pour bernoulli.",
            "network.json ends with another block than the action of task.json: gaussian_head for gaussian, categorical_head for categorical, bernoulli_head for bernoulli.",
          ),
        ],
      ]),
      head(t("Pendant l’apprentissage", "While it learns")),
      rows([
        [
          "std::logic_error",
          t(
            "Act et Learn doivent alterner : un appel manque, souvent le Learn du dernier pas d’un épisode.",
            "Act and Learn must alternate: one call is missing, often the Learn of the last step of an episode.",
          ),
        ],
        [
          "std::invalid_argument · not finite, non-finite",
          t(
            "Une observation ou un point n’est pas un nombre fini. Cherchez une division par zéro. Le pas n’est pas compté : corrigez la valeur et refaites le même appel. Ce type dérive de std::logic_error : écrivez son catch en premier.",
            "An observation or a reward is not a finite number. Look for a division by zero. The step is not counted: correct the value and make the same call again. This type derives from std::logic_error: write its catch first.",
          ),
        ],
        [
          "std::runtime_error",
          t(
            "Aucune IA enregistrée avec learn = false, un enregistrement impossible, ou une correction du réseau qui a échoué. Dans ce dernier cas, la dernière bonne IA est enregistrée, l’apprentissage est fini et Act continue avec elle.",
            "No saved AI with learn = false, a save that failed, or a correction of the network that failed. In that last case the last good AI is saved, the learning is over and Act goes on with it.",
          ),
        ],
        [
          "cannot acquire training writer lock",
          t(
            "Un autre programme entraîne déjà ce dossier. Arrêtez-le, ou travaillez dans une copie.",
            "Another program already trains this folder. Stop it, or work in a copy.",
          ),
        ],
        [
          t("La courbe ne monte pas", "The curve does not rise"),
          t(
            "Rien n’est faux, mais l’IA n’apprend pas. Vérifiez d’abord l’ordre de vos tableaux, qu’aucun message ne peut contrôler. Puis « ppokit-run report --project . » écrit une page qui dit où regarder.",
            "Nothing is wrong, but the AI does not learn. First check the order of your arrays, which no message can control. Then “ppokit-run report --project .” writes a page that says where to look.",
          ),
        ],
      ]),
      links(
        [
          t(
            "Pourquoi elle n’apprend pas (en anglais)",
            "Why it does not learn",
          ),
          at("manual", "&page=guides/why-not-learning"),
        ],
        [
          t("Tous les en-têtes publics (en anglais)", "Every public header"),
          at("manual", "&page=reference/cpp-api"),
        ],
      ),
    ],
  },
];
function pictures(section) {
  const box = node(section, "div", "", "pictures");
  for (const [name, height, label] of [
    [
      "ways",
      400,
      t(
        "Une classe C++ ou un fichier Python échange avec ppokit-run, qui mène la boucle, entraîne et fait passer les examens. Votre propre boucle appelle directement le moteur d’apprentissage. Le moteur est le même dans les trois cas : PPO, MAPPO, DQN ou SAC.",
        "A C++ class or a Python file talks with ppokit-run, which runs the loop, trains and holds the exams. Your own loop calls the learning engine directly. The engine is the same in the three cases: PPO, MAPPO, DQN or SAC.",
      ),
    ],
    [
      "whole",
      536,
      t(
        "Studio modifie votre projet et lance ppokit-run. ppokit-run échange observations, points et actions avec votre programme, apprend avec le moteur, envoie des images à ppokit-viewer, écrit checkpoints et exporte l’agent en C.",
        "Studio edits your project and starts ppokit-run. ppokit-run exchanges observations, points and actions with your program, learns with the engine, sends frames to ppokit-viewer, writes checkpoints and exports the agent in C.",
      ),
    ],
    [
      "loop",
      536,
      t(
        "Préparer, puis en boucle : agir, apprendre, écrire et parfois examiner. Le meilleur agent qui réussit l’examen est gardé.",
        "Prepare, then again and again: act, learn, write and sometimes exam. The best agent that passes the exam is kept.",
      ),
    ],
  ]) {
    const img = node(box, "img");
    [img.width, img.height] = [360, height];
    img.alt = label;
    img.src = `architecture/${name}-${lang}.svg`;
  }
}
async function draw() {
  const main = document.querySelector("main");
  main.replaceChildren();
  node(main, "small", "SDK · C++17 · Python · C99");
  node(main, "h1", t("Intégrer le SDK C++17", "Integrate the C++17 SDK"));
  node(
    main,
    "p",
    t(
      "Conservez votre boucle de simulation avec Agent, ou confiez son exécution à PPOStudio avec Environment. Chaque parcours présente le code, la compilation et les étapes de vérification.",
      "Keep your simulation loop with Agent, or let PPOStudio run it with Environment. Each integration path includes code, build commands and verification steps.",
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
    for (const part of topic.parts) await part(section);
  }
  main.dataset.state = "ready";
  if (location.hash)
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
draw();
