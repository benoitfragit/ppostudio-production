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
const proof = (text) => (s) => node(s, "div", text, "proof");
// A picture of the drone project, from the folder of its tutorial.
const picture = (file, label, width, height) => (s) => {
  const img = node(s, "img", "", "capture");
  [img.width, img.height] = [width, height];
  img.alt = label;
  img.loading = "lazy";
  img.src = "manual/images/connect/" + file;
};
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
      `Extrait de ${name}. Projet complet : `,
      `Excerpt from ${name}. Complete project: `,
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
const expected = t("Résultat affiché", "Output");

const topics = [
  {
    id: "install",
    title: t("Installer le SDK", "Install the SDK"),
    text: t(
      "Le SDK est un simple dossier et ne modifie pas votre système. Téléchargez l’archive « SDK », décompressez-la dans votre dossier personnel et nommez le dossier obtenu ppostudio. Vous trouverez les commandes à copier sur la page de téléchargement.",
      "The SDK is a plain folder and does not change your system. Download the “SDK” archive, extract it in your home folder and name the resulting folder ppostudio. The download page gives the commands to copy.",
    ),
    parts: [
      say(
        t(
          "Une entreprise doit demander une licence commerciale avant d’installer le SDK, même pour un simple essai. L’usage non commercial est gratuit.",
          "A company must ask for a commercial licence before installing the SDK, even for a simple test. Noncommercial use is free.",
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
          "Vous avez aussi besoin d’un compilateur C++17 et de CMake 3.21 ou plus récent. Sous Ubuntu, installez-les avec sudo apt install g++ cmake. Sous Windows, installez Visual Studio 2022 avec « Développement Desktop en C++ », qui contient CMake, puis tapez les commandes dans « Developer PowerShell for VS 2022 », disponible dans le menu Démarrer.",
          "You also need a C++17 compiler and CMake 3.21 or newer. On Ubuntu, install them with sudo apt install g++ cmake. On Windows, install Visual Studio 2022 with “Desktop development with C++”, which includes CMake, then type the commands in “Developer PowerShell for VS 2022”, found in the Start menu.",
        ),
      ),
      say(
        t(
          "La première ligne permet au terminal de trouver les programmes de PPOStudio. Elle est à retaper dans chaque nouveau terminal. La seconde vérifie que l’installation fonctionne.",
          "The first line lets the terminal find the PPOStudio programs. Type it again in every new terminal. The second checks that the installation works.",
        ),
      ),
      raw(linux, 'export PATH="$HOME/ppostudio/bin:$PATH"\nppokit-run --help'),
      raw(
        windows,
        '$env:Path = "$HOME\\ppostudio\\bin;$env:Path"\nppokit-run --help',
      ),
      say(
        t(
          "Si tout fonctionne, la liste des commandes s’affiche : train, eval, play, export, etc.",
          "If everything works, the list of commands appears: train, eval, play, export and so on.",
        ),
      ),
    ],
  },
  {
    id: "start",
    title: t(
      "Entraîner une première IA",
      "Train a first AI",
    ),
    text: t(
      "Avant d’écrire du code, faites tourner un projet complet. Un drone doit rejoindre une cible malgré le vent, puis y rester. Sa simulation est un fichier C++ ordinaire, comme pourrait l’être la vôtre.",
      "Before you write code, run a complete project. A drone must reach a target despite the wind, then stay there. Its simulation is an ordinary C++ file, as yours could be.",
    ),
    parts: [
      say(
        t(
          "Téléchargez drone.zip, décompressez-le et ouvrez un terminal dans le dossier drone. Si c’est un nouveau terminal, retapez la ligne PATH de l’installation. Les commandes sont les mêmes sous Linux et sous Windows.",
          "Download drone.zip, extract it and open a terminal in the drone folder. If it is a new terminal, type the PATH line of the installation again. The commands are the same on Linux and Windows.",
        ),
      ),
      (s) =>
        (link(
          node(s, "div", "", "actions"),
          t("Télécharger drone.zip", "Download drone.zip"),
          "api/drone.zip",
          "outline",
        ).download = "drone.zip"),
      head(t("Compiler", "Build")),
      raw(
        "Terminal",
        "cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH=\"$HOME/ppostudio\"\ncmake --build build --config Release",
      ),
      say(
        t(
          "La compilation crée les bibliothèques du projet et les place à côté de project.json, où PPOStudio les cherche : drone_environment relie la simulation, drone_visualiser la dessine.",
          "The build creates the libraries of the project and puts them next to project.json, where PPOStudio looks for them: drone_environment connects the simulation, drone_visualiser draws it.",
        ),
      ),
      head(t("Entraîner", "Train")),
      raw("Terminal", "ppokit-run train --project . --updates 100"),
      raw(
        expected,
        "update 1/100  episodes 110  mean return -1.47159  explained variance -0.701357\n...\nevaluation 'drone_validation' at update 20: 64 episodes, passed, new BEST  [held.rate 1 ok]\n...\nupdate 100/100  episodes 21  mean return 9.58919  explained variance 0.930372",
      ),
      say(
        t(
          "Le nombre à suivre est « mean return », la moyenne des points gagnés par vol : il passe de −1,5 à 9,6. Vos nombres peuvent être un peu différents.",
          "The number to follow is “mean return”, the average points earned per flight: it goes from −1.5 to 9.6. Your numbers may differ a little.",
        ),
      ),
      head(t("Évaluer", "Evaluate")),
      raw("Terminal", "ppokit-run eval --project . --suite drone_confirmation"),
      raw(
        t("Dernière ligne affichée", "Last line printed"),
        "evaluation 'drone_confirmation' at update 100: 128 episodes, passed  [held.rate 1 ok]",
      ),
      say(
        t(
          "held.rate 1 signifie que le drone était sur la cible à la fin des 128 vols, dont aucun n’a servi à l’entraînement.",
          "held.rate 1 means that the drone was on the target at the end of all 128 flights, none of which was used for training.",
        ),
      ),
      head(t("Voir le drone voler", "Watch the drone fly")),
      say(
        t(
          "La première commande enregistre les vols de l’évaluation, la seconde les rejoue dans le Viewer. Espace met en pause et les flèches avancent ou reculent.",
          "The first command records the flights of the evaluation, the second one replays them in the Viewer. Space pauses and the arrows go forward or back.",
        ),
      ),
      raw(
        "Terminal",
        "ppokit-run eval --replay --xray --project . --suite drone_validation\nppokit-viewer --view drone_visualiser --replay checkpoints/evaluation_drone_validation.ppkr",
      ),
      picture(
        "viewer.png",
        t(
          "Le Viewer rejoue un vol : la pièce, la cible ronde, le drone et la flamme de sa poussée",
          "The Viewer replays a flight: the room, the round target, the drone and the flame of its thrust",
        ),
        1280,
        720,
      ),
      head(t("Tout faire dans Studio", "Do it all in Studio")),
      say(
        t(
          "Studio ouvre le même projet. Train entraîne et montre la courbe à côté du drone, Evaluate évalue, Play fait voler l’IA. Le poids de chaque récompense se règle dans la page, sans recompiler.",
          "Studio opens the same project. Train trains and shows the curve beside the drone, Evaluate evaluates, Play lets the AI fly. The weight of each reward is set in the page, without a rebuild.",
        ),
      ),
      raw("Terminal", "ppokit-studio ."),
      picture(
        "studio-train.png",
        t(
          "Studio pendant l’entraînement : la courbe des points par vol, les trois récompenses et le drone qui vole vers la cible",
          "Studio during training: the curve of the points per flight, the three rewards and the drone flying to the target",
        ),
        1280,
        790,
      ),
      head(t("Mettre l’IA dans un programme", "Put the AI in a program")),
      say(
        t(
          "La commande export écrit l’IA dans agent.h. CMake compile alors fly.cpp, un programme qui fait voler le drone sans PPOStudio. Sous Windows, la dernière ligne est .\\fly.exe.",
          "The export command writes the AI to agent.h. CMake then builds fly.cpp, a program that flies the drone without PPOStudio. On Windows, the last line is .\\fly.exe.",
        ),
      ),
      raw(
        "Terminal",
        'ppokit-run export --project . --output agent.h\ncmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\n./fly',
      ),
      raw(expected, "On the target at the end: 1000 flights out of 1000"),
      head(t("Les outils que vous venez d’utiliser", "The tools you have just used")),
      rows([
        ["ppokit-run train", t("Il entraîne l’IA et garde la meilleure version, appelée BEST.", "It trains the AI and keeps the best version, called BEST.")],
        ["ppokit-run eval", t("Il évalue l’IA sur des épisodes fixés d’avance. Avec --replay, il les enregistre.", "It evaluates the AI on episodes fixed in advance. With --replay, it records them.")],
        ["ppokit-run play", t("Il fait jouer l’IA, à vitesse réelle avec --realtime.", "It lets the AI play, at real speed with --realtime.")],
        ["ppokit-run report", t("Il écrit le rapport checkpoints/report.html, avec toutes les courbes.", "It writes the report checkpoints/report.html, with all the curves.")],
        ["ppokit-run export", t("Il écrit l’IA dans un fichier C sans dépendance.", "It writes the AI as a C file without dependencies.")],
        ["ppokit-studio", t("Il fait tout cela avec des boutons et montre le réseau.", "It does all of this with buttons and shows the network.")],
        ["ppokit-viewer", t("Il affiche la simulation, en direct ou en replay.", "It displays the simulation, live or as a replay.")],
      ]),
      proof(
        t(
          "Commandes et résultats obtenus avec le SDK 2.5.2 sous Linux (GCC 13.3). L’entraînement a duré 9 secondes. Ces commandes n’ont pas été essayées sous Windows.",
          "Commands and results obtained with SDK 2.5.2 on Linux (GCC 13.3). Training took 9 seconds. These commands were not tried on Windows.",
        ),
      ),
    ],
  },
  {
    id: "connect",
    title: t(
      "Brancher votre simulation",
      "Connect your simulation",
    ),
    text: t(
      "Pour remplacer le drone par votre programme, vous écrivez deux fichiers, et deux autres si vous en avez besoin. PPOStudio s’occupe de l’entraînement.",
      "To replace the drone with your program, you write two files, and two more if you need them. PPOStudio takes care of training.",
    ),
    parts: [
      rows([
        [
          "task.json",
          t(
            "Il donne un nom à ce que l’IA voit (observations), à ce qu’elle fait (actions) et à ce qu’elle gagne (récompenses).",
            "It gives a name to what the AI sees (observations), what it does (actions) and what it earns (rewards).",
          ),
        ],
        [
          "environment.cpp",
          t(
            "Il appelle votre simulation : Reset recommence un épisode, Step applique l’action de l’IA, avance d’un pas et renvoie le résultat.",
            "It calls your simulation: Reset starts an episode again, Step applies the action of the AI, moves one step forward and returns the result.",
          ),
        ],
        [
          "visualiser.cpp",
          t(
            "Facultatif. Il dessine votre simulation dans le Viewer et dans Studio.",
            "Optional. It draws your simulation in the Viewer and in Studio.",
          ),
        ],
        [
          "curriculum.json",
          t(
            "Facultatif. Il décrit des niveaux de difficulté, du plus facile au plus dur.",
            "Optional. It describes difficulty levels, from the easiest to the hardest.",
          ),
        ],
      ]),
      say(t("Voici la fonction Step du drone :", "This is the Step function of the drone:")),
      async (s) => {
        const answer = await fetch("api/drone/environment.cpp", { cache: "no-cache" });
        if (!answer.ok) throw Error("drone");
        const code = excerpt(await answer.text(), "StepEnd Step(", "StepEnd::Truncated");
        codeBlock(s, code + "\n}", "drone / environment.cpp", french, { whole: true });
      },
      links(
        [
          t("Suivre le tutoriel étape par étape", "Follow the step-by-step tutorial"),
          at("manual", "&page=tutorials/connect-your-simulation"),
        ],
        [
          t("Tout ce que la DLL doit fournir", "All that the DLL must provide"),
          at("manual", "&page=reference/your-library"),
        ],
      ),
    ],
  },
  {
    id: "choose",
    title: t(
      "Une autre façon de vous brancher ?",
      "Another way to connect?",
    ),
    text: t(
      "Le drone utilise la classe Environment, qui convient à la plupart des simulations. Voici quand choisir autre chose.",
      "The drone uses the Environment class, which suits most simulations. Here is when to choose something else.",
    ),
    parts: [
      (s) => {
        const pick = node(s, "div", "", "pick");
        for (const topic of topics)
          if (topic.pick) {
            const card = link(pick, "", "#" + topic.id);
            node(card, "small", topic.pick[0]);
            node(card, "strong", topic.pick[1]);
            node(card, "span", topic.pick[2]);
          }
      },
      say(
        t(
          "Vous choisissez la durée d’un pas de simulation. Gardez la même pendant l’entraînement et dans le produit final. Par exemple, pour prendre une décision toutes les 4 images, appelez l’IA toutes les 4 images et conservez son action entre deux appels.",
          "You choose how long a simulation step lasts. Keep the same duration during training and in the final product. For example, to make a decision every 4 frames, call the AI every 4 frames and keep its action between two calls.",
        ),
      ),
    ],
  },
  {
    id: "first",
    title: t("Exemple complet avec votre propre boucle", "Complete example with your own loop"),
    text: t(
      "Dans cet exemple, une pièce doit rester à 20 °C. À chaque pas, l’IA allume ou coupe le chauffage. Elle ne connaît pas la règle à l’avance et la découvre grâce aux récompenses. Créez un dossier thermostat, puis copiez-y les cinq fichiers suivants.",
      "In this example, a room must stay at 20 °C. At each step, the AI turns the heating on or off. It does not know the rule in advance and discovers it through the rewards. Create a folder named thermostat, then copy the following five files into it.",
    ),
    parts: [
      head(t("1. Le programme", "1. The program")),
      page("thermostat/main.cpp"),
      page("thermostat/CMakeLists.txt"),
      head(t("2. Le problème et le réseau", "2. The problem and the network")),
      say(
        t(
          "task.json décrit les observations, les actions et les récompenses. network.json définit deux petits réseaux : l’acteur choisit l’action, et le critique estime les récompenses à venir. Le critique sert seulement pendant l’entraînement. project.json indique le nom du projet à Studio et à ppokit-run.",
          "task.json describes the observations, the actions and the rewards. network.json defines two small networks: the actor chooses the action, and the critic estimates future rewards. The critic is only used during training. project.json gives the name of the project to Studio and ppokit-run.",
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
          "Une mise à jour (« update ») est une correction du réseau. Ici, il y en a une tous les 2 048 pas. Après l’entraînement, la pièce part de 14 °C : l’IA la chauffe, puis la maintient autour de 20 °C. Sur un autre ordinateur, la température finale peut varier d’un demi-degré.",
          "An update is one correction of the network. Here, there is one every 2,048 steps. After training, the room starts at 14 °C: the AI heats it, then keeps it around 20 °C. On another computer, the final temperature may differ by half a degree.",
        ),
      ),
      say(
        t(
          "Si vous relancez le programme, il affiche seulement les températures, car l’IA est enregistrée dans checkpoints/. Pour recommencer l’entraînement, supprimez ce dossier. Pour créer votre propre projet, remplacez les lignes qui concernent la température par les vôtres, puis décrivez vos données dans task.json.",
          "If you run the program again, it only prints the temperatures, because the AI is saved in checkpoints/. To train again from the beginning, delete that folder. To create your own project, replace the lines about the temperature with yours, then describe your data in task.json.",
        ),
      ),
      proof(
        t(
          "Nous avons copié, compilé et lancé ce projet avec le SDK 2.3.0 sous Linux (GCC 13.3, CMake 3.28). L’entraînement prend moins d’une seconde.",
          "We copied, compiled and ran this project with SDK 2.3.0 on Linux (GCC 13.3, CMake 3.28). Training takes less than a second.",
        ),
      ),
    ],
  },
  {
    id: "task",
    title: t("Décrire le problème dans task.json", "Describing the problem in task.json"),
    text: t(
      "Le fichier task.json décrit les données échangées entre votre programme et l’IA. Il fixe la taille et l’ordre de tous les tableaux.",
      "The task.json file describes the data exchanged between your program and the AI. It sets the size and order of every array.",
    ),
    parts: [
      rows([
        [
          "observation",
          t(
            "Les nombres (float) transmis à l’IA à chaque pas. Ramenez-les à peu près entre −1 et 1. Par exemple, 800 pixels deviennent 0,8.",
            "The numbers (float) sent to the AI at each step. Scale them roughly between −1 and 1. For example, 800 pixels become 0.8.",
          ),
        ],
        [
          '"head": "categorical"',
          t(
            "Un choix dans une liste, par exemple gauche, droite ou arrêt. L’action est le numéro du choix, à partir de 0.",
            "A choice in a list, for example left, right or stop. The action is the number of the choice, starting from 0.",
          ),
        ],
        [
          '"head": "bernoulli"',
          t(
            "Un bouton, qui vaut 0 ou 1. Plusieurs boutons peuvent être activés en même temps.",
            "A button, equal to 0 or 1. Several buttons can be active at the same time.",
          ),
        ],
        [
          '"head": "gaussian"',
          t(
            "Une valeur continue, comme l’angle d’un volant ou une poussée. Le champ « bounds » donne ses limites. Avec un Agent, \"map\": \"clip\" limite automatiquement l’action. Dans une classe Environment, limitez-la vous-même.",
            "A continuous value, such as a steering angle or a thrust. The “bounds” field gives its limits. With an Agent, \"map\": \"clip\" limits the action automatically. In an Environment class, limit it yourself.",
          ),
        ],
        [
          "rewards",
          t(
            "Les différentes récompenses et leur poids. Studio peut modifier les poids pendant l’entraînement. Quand vous reprenez un entraînement, il garde les poids enregistrés avec lui. Pour appliquer ceux que vous avez changés dans task.json, recompilez (classe Environment), puis recommencez l’entraînement avec resume = false ou ppokit-run train --fresh.",
            "The different rewards and their weights. Studio can change the weights during training. When you resume a training run, it keeps the weights saved with it. To apply the ones you changed in task.json, rebuild (Environment class), then restart training with resume = false or ppokit-run train --fresh.",
          ),
        ],
        [
          "metrics",
          t(
            "Facultatif. Les mesures qui servent à évaluer un épisode, c’est-à-dire un essai complet, comme sa réussite ou sa durée. Elles n’influencent pas l’entraînement.",
            "Optional. The measures used to evaluate an episode, that is one complete trial, such as success or duration. They do not affect training.",
          ),
        ],
      ]),
      say(
        t(
          "Voici un autre exemple, où un chariot doit s’arrêter sur un repère. Il utilise une action continue, deux récompenses et deux mesures :",
          "Here is another example, where a cart must stop on a mark. It uses a continuous action, two rewards and two metrics:",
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
          "Choisir l’algorithme : PPO, MAPPO, DQN ou SAC",
          "Choosing the algorithm: PPO, MAPPO, DQN or SAC",
        ),
      ),
      say(
        t(
          "Par défaut, PPOStudio utilise PPO pour un seul agent et MAPPO pour une équipe. C’est un bon choix pour commencer. Pour changer d’algorithme ou de réglages, ajoutez un fichier training.json à côté de task.json. Celui-ci sélectionne DQN :",
          "By default, PPOStudio uses PPO for a single agent and MAPPO for a team. This is a good choice to start with. To change the algorithm or its settings, add a training.json file next to task.json. This one selects DQN:",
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
            "Convient à un seul agent, avec tous les types d’actions. C’est le choix par défaut.",
            "Suits a single agent, with every type of action. This is the default choice.",
          ),
        ],
        [
          "MAPPO",
          t(
            "Convient à une équipe. Les agents partagent un même réseau, chacun avec ses propres observations.",
            "Suits a team. The agents share one network, each with its own observations.",
          ),
        ],
        [
          "DQN",
          t(
            "Convient à un agent qui fait un seul choix dans une liste. DQN réutilise les pas déjà simulés, ce qui est utile quand la simulation est lente. Il ne fonctionne pas avec les blocs à mémoire (gru, lstm) ni avec \"normalize\": \"running\".",
            "Suits an agent that makes a single choice in a list. DQN reuses steps that were already simulated, which helps when the simulation is slow. It does not work with memory blocks (gru, lstm) or with \"normalize\": \"running\".",
          ),
        ],
        [
          "SAC",
          t(
            "Convient à un agent qui règle des valeurs continues, comme une tension, une vitesse ou l’ouverture d’une vanne. SAC réutilise aussi les pas déjà simulés. Studio peut préparer le projet pour cet algorithme.",
            "Suits an agent that sets continuous values, such as a voltage, a speed or a valve opening. SAC also reuses steps that were already simulated. Studio can prepare the project for this algorithm.",
          ),
        ],
      ]),
      proof(
        t(
          "Avec ce fichier training.json et le SDK 2.3.0, l’IA de l’exemple Catch attrape 1 000 balles sur 1 000 après 100 mises à jour.",
          "With this training.json file and SDK 2.3.0, the AI of the Catch example catches 1,000 balls out of 1,000 after 100 updates.",
        ),
      ),
      links([
        t(
          "Tous les réglages des fichiers (en anglais)",
          "Every setting in the files",
        ),
        at("manual", "&page=reference/project-files"),
      ]),
    ],
  },
  {
    id: "agent",
    pick: [
      "C++ · Agent",
      t("Garder la boucle de mon programme", "Keep the loop of my program"),
      t(
        "Votre programme ne peut pas être appelé de l’extérieur : il appelle lui-même Act, puis Learn, à chaque pas. Cette solution n’offre ni évaluation automatique, ni niveaux de difficulté, ni rediffusion.",
        "Your program cannot be called from outside: it calls Act, then Learn, at each step. This option offers no automatic evaluation, no difficulty levels and no replays.",
      ),
    ],
    title: t("Utiliser la classe Agent", "Using the Agent class"),
    text: t(
      "L’exemple du thermostat utilise cette classe. Votre programme demande une action avant chaque pas, puis transmet le résultat à l’IA. Le tableau suivant décrit chaque appel.",
      "The thermostat example uses this class. Your program asks for an action before each step, then gives the result to the AI. The following table describes each call.",
    ),
    parts: [
      rows([
        [
          "Agent(AgentOptions const&)",
          t(
            "Lit les fichiers du projet et charge l’IA enregistrée. Créez l’Agent une seule fois, avant la boucle. Si un fichier contient une erreur ou si un autre programme entraîne déjà ce dossier, une exception en donne la raison.",
            "Reads the project files and loads the saved AI. Create the Agent once, before the loop. If a file contains an error or another program is already training this folder, an exception gives the reason.",
          ),
        ],
        [
          "void Act(float const* observation, float* action)",
          t(
            "Lit ObservationSize() nombres et écrit ActionSize() nombres. Pendant l’entraînement, l’action varie un peu pour explorer d’autres possibilités. Ensuite, Act donne la meilleure action connue.",
            "Reads ObservationSize() numbers and writes ActionSize() numbers. During training, the action varies a little to explore other options. Afterwards, Act gives the best known action.",
          ),
        ],
        [
          "bool Learn(double const* rewards, StepEnd end, float const* next)",
          t(
            "Lit RewardCount() récompenses brutes, que l’agent multiplie lui-même par leur poids. Le paramètre « end » indique si l’épisode est fini. Le paramètre « next » contient l’observation après le pas, avant le début d’un nouvel épisode. Learn renvoie true quand le réseau vient d’être mis à jour.",
            "Reads RewardCount() raw rewards, which the agent multiplies by their weights itself. The “end” parameter says whether the episode is over. The “next” parameter holds the observation after the step, before a new episode starts. Learn returns true when the network has just been updated.",
          ),
        ],
        [
          "bool Learning()",
          t(
            "Vaut true pendant l’entraînement. Ensuite, vous pouvez appeler Act seul. Un appel à Learn après Act n’a alors plus d’effet et renvoie false. Sans appel à Act juste avant, Learn lève toujours une exception.",
            "Is true during training. Afterwards, you can call Act alone. A call to Learn after Act then has no effect and returns false. Without a call to Act just before, Learn still throws an exception.",
          ),
        ],
        [
          "Updates() · Paused() · RewardWeights()",
          t(
            "Donnent le nombre total de mises à jour, reprises comprises, l’état de pause demandé par Studio et les poids utilisés. Pendant une pause, votre programme continue : Act donne la meilleure action connue et Learn ignore le pas.",
            "Give the total number of updates, including resumed runs, whether Studio has requested a pause, and the weights in use. During a pause, your program keeps running: Act gives the best known action and Learn ignores the step.",
          ),
        ],
        [
          "void Save() · void Finish()",
          t(
            "Save enregistre l’IA immédiatement. Finish l’enregistre et termine l’entraînement. Le destructeur n’enregistre rien : appelez Finish() si votre programme s’arrête avant la fin.",
            "Save stores the AI immediately. Finish stores it and ends training. The destructor saves nothing: call Finish() if your program stops early.",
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
            "Avec la valeur false, l’IA enregistrée joue sans apprendre ni modifier de fichier.",
            "When false, the saved AI plays without learning or changing any file.",
          ),
        ],
        [
          "resume = true",
          t(
            "Avec la valeur false, l’ancien entraînement est déplacé dans checkpoints/archive/ et un nouveau commence.",
            "When false, the previous training run is moved to checkpoints/archive/ and a new one starts.",
          ),
        ],
        [
          "updates = 0",
          t(
            "Le nombre de mises à jour après lequel l’entraînement s’arrête. La valeur 0 supprime cette limite.",
            "The number of updates after which training stops. The value 0 removes this limit.",
          ),
        ],
        [
          "saveEvery = 10",
          t(
            "Le nombre de mises à jour entre deux enregistrements. Avec 0, l’IA est enregistrée seulement à la fin ou quand vous appelez Save().",
            "The number of updates between two saves. With 0, the AI is only saved at the end or when you call Save().",
          ),
        ],
        [
          "control",
          t(
            "Permet à Studio de mettre l’entraînement en pause, de l’arrêter et de changer les poids des récompenses. Donnez à cette option la valeur ppokit::host::ControlArgument(argc, argv) et ajoutez \"controlProtocol\": \"udp/1\" à project.json. Sans elle, Studio affiche tout de même les courbes.",
            "Lets Studio pause training, stop it and change the reward weights. Set this option to ppokit::host::ControlArgument(argc, argv) and add \"controlProtocol\": \"udp/1\" to project.json. Without it, Studio still shows the curves.",
          ),
        ],
      ]),
      say(
        t(
          "En général, un programme lit ces options sur la ligne de commande. C’est ce que fait l’exemple Catch, où un panier attrape des balles :",
          "A program usually reads these options from the command line. This is what the Catch example does, where a basket catches balls:",
        ),
      ),
      kit(
        "catch",
        "main.cpp",
        "ppokit::host::AgentOptions options;",
        "ppokit::host::Agent agent(options);",
      ),
      head(t("Mémoire, threads et temps de calcul", "Memory, threads and computing time")),
      rows([
        [
          t("Vos tableaux", "Your arrays"),
          t(
            "L’agent lit vos tableaux pendant l’appel et ne garde aucun pointeur. C++ ne vérifie pas leur taille : au démarrage, comparez-la à ObservationSize(), ActionSize() et RewardCount().",
            "The agent reads your arrays during the call and keeps no pointer. C++ does not check their size: at startup, compare it with ObservationSize(), ActionSize() and RewardCount().",
          ),
        ],
        [
          t("Ordre des appels", "Order of the calls"),
          t(
            "Pendant l’entraînement, appelez toujours Act, puis Learn. Quand un épisode est fini, commencez-en un nouveau.",
            "During training, always call Act, then Learn. When an episode is over, start a new one.",
          ),
        ],
        [
          t("Threads", "Threads"),
          t(
            "Appelez un même Agent depuis un seul thread à la fois. Pour contrôler plusieurs personnages avec une IA déjà entraînée, créez un Agent par personnage avec learn = false. Un seul Agent à la fois peut s’entraîner dans un dossier.",
            "Call an Agent from one thread at a time. To control several characters with a trained AI, create one Agent per character with learn = false. Only one Agent at a time can train in a folder.",
          ),
        ],
        [
          t("Temps de calcul", "Computing time"),
          t(
            "Act est très rapide. Quand Learn met à jour le réseau, le calcul dure quelques dizaines de millisecondes pour un petit réseau, et davantage pour un grand. Pour une machine réelle, entraînez d’abord l’IA en simulation, puis réglez learn sur false.",
            "Act is very fast. When Learn updates the network, the computation takes some tens of milliseconds for a small network, and more for a large one. For a real machine, train the AI in simulation first, then set learn to false.",
          ),
        ],
        [
          t("Reproductibilité", "Reproducibility"),
          t(
            "Sur la même machine et avec le même SDK, un nouvel entraînement donne exactement la même IA, à condition que votre simulation soit elle aussi reproductible. La graine aléatoire se règle dans training.json : \"ppo\": { \"seed\": 1 }. Un autre compilateur ou un autre processeur peut changer le résultat.",
            "On the same machine with the same SDK, a new training run gives exactly the same AI, provided that your simulation is reproducible too. Set the random seed in training.json: \"ppo\": { \"seed\": 1 }. Another compiler or processor may change the result.",
          ),
        ],
        [
          t("Limites", "Limits"),
          t(
            "La classe Agent gère un seul agent et une seule simulation. Si le projet décrit une équipe ou si \"environments\" est supérieur à 1, un message signale l’erreur : utilisez alors la classe Environment. Pour utiliser une IA entraînée sur plusieurs simulations, réglez \"environments\" sur 1 dans le fichier training.json que vous distribuez, ce qui ne change pas l’IA. Les récompenses de type \"potential\" ne sont pas acceptées non plus : calculez-les dans votre programme.",
            "The Agent class handles a single agent and a single simulation. If the project describes a team or if \"environments\" is above 1, a message reports the error: use the Environment class instead. To use an AI trained on several simulations, set \"environments\" to 1 in the training.json file you distribute, which does not change the AI. Rewards of type \"potential\" are not accepted either: compute them in your program.",
          ),
        ],
      ]),
      proof(
        t(
          "Avec le SDK 2.3.0, l’IA de Catch attrape 1 000 balles sur 1 000 après 100 mises à jour. Sur notre PC Linux, un appel à Act dure environ 1 microseconde et une mise à jour prend au maximum 22 ms.",
          "With SDK 2.3.0, the Catch AI catches 1,000 balls out of 1,000 after 100 updates. On our Linux PC, a call to Act takes about 1 microsecond and an update takes 22 ms at most.",
        ),
      ),
      links(
        [
          t("Voir l’exemple Catch", "See the Catch example"),
          at("example", "&game=catch"),
        ],
        [
          t(
            "Tutoriel sur la classe Agent (en anglais)",
            "Tutorial on the Agent class",
          ),
          at("manual", "&page=tutorials/your-own-loop"),
        ],
      ),
    ],
  },
  {
    id: "environment",
    title: t(
      "Utiliser la classe Environment",
      "Using the Environment class",
    ),
    text: t(
      "Vous écrivez les règles de la simulation dans une classe, puis une ligne l’exporte sous forme de bibliothèque. ppokit-run charge cette bibliothèque, lance l’entraînement et évalue l’IA. Voici la fonction Step du chariot, suivie de la ligne d’export.",
      "You write the rules of the simulation in a class, then one line exports it as a library. ppokit-run loads this library, runs the training and evaluates the AI. Here is the Step function of the cart, followed by the export line.",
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
          "Vous n’avez pas à écrire Layout ni cart_layout.hpp. La fonction CMake ppokit_bind_task_contract les génère à partir de task.json, donc les tailles correspondent toujours.",
          "You do not have to write Layout or cart_layout.hpp. The CMake function ppokit_bind_task_contract generates them from task.json, so the sizes always match.",
        ),
      ),
      head(
        t(
          "Compiler, entraîner et évaluer",
          "Build, train and evaluate",
        ),
      ),
      say(
        t(
          "Téléchargez cart.zip, décompressez-le et ouvrez un terminal dans le dossier cart. Réglez le PATH comme dans la page Installation. Les commandes sont les mêmes sous Linux et Windows :",
          "Download cart.zip, extract it and open a terminal in the cart folder. Set the PATH as in the Installation page. The commands are the same on Linux and Windows:",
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
          "La valeur stopped.rate = 1 signifie que le chariot s’est arrêté sur le repère dans les 64 épisodes d’évaluation. steps.mean donne le nombre moyen de pas et peut varier légèrement selon l’ordinateur. En cas d’échec, la ligne affiche « not passed » et la commande renvoie le code 3, ce qui permet de l’utiliser dans un test automatique.",
          "The value stopped.rate = 1 means that the cart stopped on the mark in all 64 evaluation episodes. steps.mean gives the average number of steps and may vary slightly between computers. If the evaluation fails, the line shows “not passed” and the command returns code 3, so you can use it in an automated test.",
        ),
      ),
      head(t("Les fonctions obligatoires", "Required functions")),
      rows([
        [
          "Class(std::filesystem::path const& project, std::uint64_t seed)",
          t(
            "Reçoit le dossier du projet et une graine aléatoire. La même graine doit toujours donner les mêmes épisodes : n’utilisez donc aucune autre source de hasard.",
            "Receives the project folder and a random seed. The same seed must always give the same episodes, so do not use any other source of randomness.",
          ),
        ],
        [
          "void Reset(float* observation, float* world)",
          t(
            "Commence un épisode et écrit la première observation. Le paramètre « world » sert à l’affichage et peut être nul.",
            "Starts an episode and writes the first observation. The “world” parameter is used for display and may be null.",
          ),
        ],
        [
          "StepEnd Step(float const* action, float* observation, float* world, double* rewards)",
          t(
            "Fait avancer la simulation d’un pas. Step écrit l’observation, puis chaque récompense déjà multipliée par son poids. Avec la classe Agent, au contraire, les récompenses doivent rester brutes.",
            "Moves the simulation forward one step. Step writes the observation, then each reward already multiplied by its weight. With the Agent class, on the other hand, rewards must stay raw.",
          ),
        ],
        [
          "void SetWeights(double const*) · void Weights(double*) const",
          t(
            "Reçoivent et renvoient les poids des récompenses, dans l’ordre de task.json.",
            "Receive and return the reward weights, in the order of task.json.",
          ),
        ],
      ]),
      head(t("Les résultats possibles d’un pas", "Possible results of a step")),
      rows([
        ["StepEnd::Running", t("L’épisode continue.", "The episode goes on.")],
        [
          "StepEnd::Terminated",
          t(
            "L’épisode est terminé par une réussite ou un échec. Aucune récompense ne peut suivre.",
            "The episode has ended in a success or a failure. No reward can follow.",
          ),
        ],
        [
          "StepEnd::Truncated",
          t(
            "L’épisode est interrompu parce que la durée maximale est atteinte. Ne le signalez pas comme un échec, sinon l’IA en conclurait que sa position était mauvaise.",
            "The episode is interrupted because it reached the time limit. Do not report it as a failure, or the AI would conclude that its position was bad.",
          ),
        ],
      ]),
      head(t("Les fonctions facultatives", "Optional functions")),
      rows([
        [
          "static constexpr std::size_t MetricCount · void EpisodeMetrics(double*) const",
          t(
            "Donne les mesures d’évaluation, dans l’ordre de « metrics ».",
            "Gives the evaluation measures, in the order of “metrics”.",
          ),
        ],
        [
          "void ApplyCurriculumStage(std::string const& name, std::string const& payload)",
          t(
            "Règle la difficulté du niveau actuel. Le paramètre « payload » contient le texte JSON que vous avez écrit dans curriculum.json.",
            "Sets the difficulty of the current level. The “payload” parameter holds the JSON text you wrote in curriculum.json.",
          ),
        ],
        [
          "static constexpr bool ParallelInstances = true",
          t(
            "Autorise PPOStudio à lancer plusieurs simulations sur plusieurs threads. Vos objets ne doivent alors partager aucune donnée modifiable, comme une variable globale. Sans cette ligne, les simulations avancent l’une après l’autre. Leur nombre se règle avec « environments » dans training.json, de 1 à 256.",
            "Allows PPOStudio to run several simulations on several threads. Your objects must then share no data that can change, such as a global variable. Without this line, the simulations run one after the other. Their number is set by “environments” in training.json, from 1 to 256.",
          ),
        ],
        [
          "void ResetEvaluation(seed, episode, episodes, observation, world)",
          t(
            "Choisit la situation de départ de chaque épisode d’évaluation. Les trois premiers paramètres sont de type std::uint32_t. Pour une équipe, ajoutez std::uint8_t* available entre observation et world. Sans ce paramètre, le code se compile, mais seul le premier agent est considéré comme présent.",
            "Chooses the starting situation of each evaluation episode. The first three parameters are of type std::uint32_t. For a team, add std::uint8_t* available between observation and world. Without this parameter the code compiles, but only the first agent is considered present.",
          ),
        ],
      ]),
      say(
        t(
          "Si l’une de ces fonctions lève une exception, l’entraînement s’arrête et affiche son message. Le nombre de threads change la vitesse, mais pas le résultat.",
          "If one of these functions throws an exception, training stops and prints its message. The number of threads changes the speed, but not the result.",
        ),
      ),
      proof(
        t(
          "Nous avons compilé et entraîné cet exemple avec le SDK 2.3.0 sous Linux. Les 100 mises à jour prennent environ une seconde et l’IA réussit les 64 épisodes d’évaluation. Les poids du réseau sont identiques avec 1 et 2 threads.",
          "We built and trained this example with SDK 2.3.0 on Linux. The 100 updates take about one second and the AI passes all 64 evaluation episodes. The network weights are identical with 1 and 2 threads.",
        ),
      ),
      links(
        [
          t("Voir l’exemple Cart", "See the Cart example"),
          at("example", "&game=cart"),
        ],
        [
          t(
            "Créer un projet étape par étape (en anglais)",
            "Create a project step by step",
          ),
          at("manual", "&page=tutorials/write-your-own-game"),
        ],
      ),
    ],
  },
  {
    id: "team",
    title: t(
      "Entraîner une équipe d’agents",
      "Training a team of agents",
    ),
    text: t(
      "La classe reste la même, avec le nombre d’agents en plus. Chaque tableau contient une ligne par agent : celle de l’agent i commence à i × la taille d’une ligne. Un seul réseau contrôle tous les agents à partir de leurs observations respectives (MAPPO).",
      "The class stays the same, with the number of agents added. Each array has one row per agent: the row of agent i starts at i × the size of a row. A single network controls all the agents from their own observations (MAPPO).",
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
            "Contient une valeur par agent, à écrire dans Reset et Step : 1 si l’agent est présent, 0 sinon. Un agent absent n’agit pas et n’apprend pas.",
            "Holds one value per agent, to write in Reset and Step: 1 if the agent is present, 0 otherwise. An absent agent neither acts nor learns.",
          ),
        ],
        [
          "double* rewards",
          t("Contient la récompense totale de chaque agent.", "Holds the total reward of each agent."),
        ],
        [
          "double* channels",
          t(
            "Contient le détail des récompenses pour les courbes de Studio. Leur somme doit être égale à celle de « rewards ».",
            "Holds the detail of the rewards for the Studio curves. Their sum must equal that of “rewards”.",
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
        t("Voir l’exemple Starteam", "See the Starteam example"),
        at("example", "&game=starteam"),
      ]),
    ],
  },
  {
    id: "python",
    pick: [
      "Python · Gymnasium",
      t("Utiliser un programme Python", "Use a Python program"),
      t(
        "Votre fichier contient une fonction make() qui crée la simulation. Vous n’avez rien à compiler.",
        "Your file contains a make() function that creates the simulation. There is nothing to compile.",
      ),
    ],
    title: t(
      "Utiliser une simulation Python",
      "Using a Python simulation",
    ),
    text: t(
      "PPOStudio appelle make() pour créer une simulation au format Gymnasium, avec les fonctions reset et step. Voici le thermostat de l’exemple complet, écrit en Python. Créez un dossier room, puis copiez-y les quatre fichiers suivants.",
      "PPOStudio calls make() to create a simulation in the Gymnasium format, with the reset and step functions. Here is the thermostat of the complete example, written in Python. Create a folder named room, then copy the following four files into it.",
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
          "La valeur « mean return » est la récompense totale moyenne par épisode. Elle passe d’environ −36 à la première mise à jour à environ −6 à la dernière. Le score de 0 correspondrait à une pièce toujours à 20 °C, ce qui est impossible puisqu’elle part d’une autre température.",
          "The “mean return” value is the average total reward per episode. It goes from about −36 at the first update to about −6 at the last. A score of 0 would mean a room always at 20 °C, which is impossible because it starts at another temperature.",
        ),
      ),
      rows([
        [
          "make(render_mode=None)",
          t(
            "Renvoie un environnement Gymnasium, ou un environnement PettingZoo parallèle pour une équipe. La commande ppokit-run play l’appelle avec render_mode=\"human\". Si vous voulez un affichage, ouvrez alors une fenêtre et dessinez dans reset et step. PPOStudio n’appelle pas render().",
            "Returns a Gymnasium environment, or a PettingZoo parallel environment for a team. The ppokit-run play command calls it with render_mode=\"human\". If you want a display, open a window at that point and draw in reset and step. PPOStudio does not call render().",
          ),
        ],
        [
          "step → (observation, reward, terminated, truncated, info)",
          t(
            "Si vous n’avez qu’une récompense, renvoyez-la dans reward. Si vous en avez plusieurs, info[\"rewards\"] les donne par nom. Les mesures sont lues dans le dernier info de l’épisode. Toutes les récompenses doivent être brutes.",
            "If you have a single reward, return it in reward. If you have several, info[\"rewards\"] gives them by name. The metrics are read from the last info of the episode. All rewards must be raw.",
          ),
        ],
        [
          ".venv",
          t(
            "PPOStudio détecte l’environnement Python du dossier. S’il n’y en a pas, il utilise le Python du PATH ou celui indiqué par la variable PPOSTUDIO_PYTHON.",
            "PPOStudio detects the Python environment in the folder. If there is none, it uses the Python in the PATH or the one given by the PPOSTUDIO_PYTHON variable.",
          ),
        ],
        [
          '"ppo": { "environments": 4 }',
          t(
            "Dans training.json, à l’intérieur de \"ppo\", cette valeur fixe le nombre de simulations lancées en parallèle. Chacune utilise son propre processus Python.",
            "In training.json, inside \"ppo\", this value sets the number of simulations run in parallel. Each one uses its own Python process.",
          ),
        ],
      ]),
      say(
        t(
          "Quelques lignes suffisent pour utiliser un jeu existant. Voici Flappy Bird, installé avec pip :",
          "A few lines are enough to use an existing game. Here is Flappy Bird, installed with pip:",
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
          "Nous avons testé ces exemples avec PPOStudio 2.3.0 sous Linux et Python 3.13. L’entraînement du thermostat prend environ une seconde. Flappy Bird s’installe et s’entraîne aussi correctement.",
          "We tested these examples with PPOStudio 2.3.0 on Linux and Python 3.13. Training the thermostat takes about one second. Flappy Bird also installs and trains correctly.",
        ),
      ),
      links(
        [
          t("Voir l’exemple Flappy", "See the Flappy example"),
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
    title: t("Afficher la simulation", "Displaying the simulation"),
    text: t(
      "L’affichage est facultatif et fonctionne avec la classe Environment. Reset et Step remplissent « world », puis une petite bibliothèque l’envoie à ppokit-viewer, qui le dessine. L’affichage ne ralentit pas l’entraînement, et le même code sert pour les rediffusions.",
      "Display is optional and works with the Environment class. Reset and Step fill “world”, then a small library sends it to ppokit-viewer, which draws it. The display does not slow down training, and the same code is used for replays.",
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
            "Dessine l’image avec Clear, Line, Rectangle, Circle, Triangle et Text. Les positions sont en pixels, à partir du coin supérieur gauche.",
            "Draws the picture with Clear, Line, Rectangle, Circle, Triangle and Text. Positions are in pixels, from the top left corner.",
          ),
        ],
        [
          "static char const* Name() · LanderView(std::string const& config) · void Input(PpokitViewInput const&)",
          t(
            "Le nom de la vue, son constructeur et la fonction Input, qui gère la souris et le clavier, sont aussi obligatoires. Input peut rester vide.",
            "The name of the view, its constructor and the Input function, which handles the mouse and keyboard, are also required. Input may stay empty.",
          ),
        ],
        [
          "PPOKIT_COMPONENTS(LanderWatch)",
          t(
            "Exporte le bloc qui envoie « world ». Il se déclare dans la partie « observers » de network.json.",
            "Exports the block that sends “world”. It is declared in the “observers” part of network.json.",
          ),
        ],
        [
          "PPOKIT_VIEWS(LanderView)",
          t("Exporte la vue.", "Exports the view."),
        ],
      ]),
      say(
        t(
          "Compilez et entraînez le projet lander comme le projet cart. Ces deux commandes enregistrent ensuite une évaluation, puis ouvrent la rediffusion. La barre d’espace la met en pause et les flèches permettent d’avancer pas à pas.",
          "Build and train the lander project as you did for cart. These two commands then record an evaluation and open the replay. The space bar pauses it and the arrow keys move step by step.",
        ),
      ),
      raw(
        "Terminal",
        "ppokit-run eval --replay --project . --suite lander_validation\nppokit-viewer --view lander_visualiser --replay checkpoints/evaluation_lander_validation.ppkr",
      ),
      say(
        t(
          "Pour voir la simulation en direct, ouvrez la vue dans un premier terminal, puis lancez l’IA dans un second :",
          "To watch the simulation live, open the view in a first terminal, then start the AI in a second one:",
        ),
      ),
      raw(
        "Terminal",
        "ppokit-viewer --view lander_visualiser\nppokit-run play --project . --realtime",
      ),
      links([
        t("Voir l’exemple Lander", "See the Lander example"),
        at("example", "&game=lander"),
      ]),
    ],
  },
  {
    id: "export",
    title: t("Exporter l’IA dans un fichier C", "Exporting the AI to a C file"),
    text: t(
      "Une seule commande convertit l’IA entraînée en fichier C. Le programme que vous distribuez n’a plus besoin de PPOStudio. L’IA exportée n’apprend plus : elle applique ce qu’elle a appris.",
      "A single command converts the trained AI into a C file. The program you distribute no longer needs PPOStudio. The exported AI no longer learns: it applies what it has learned.",
    ),
    parts: [
      head(t("Avec le drone des étapes précédentes", "With the drone of the previous steps")),
      say(
        t(
          "Revenez dans le dossier drone, que vous avez entraîné aux étapes 3 et 4, puis exportez l’IA :",
          "Go back to the drone folder, which you trained in steps 3 and 4, then export the AI:",
        ),
      ),
      raw("Terminal", "ppokit-run export --project . --output agent.h"),
      say(
        t(
          "Voici fly.cpp, déjà présent dans ce dossier. C’est un programme ordinaire : il inclut agent.h, lit la simulation, demande une action à l’IA et l’applique. Il calcule les observations comme pendant l’entraînement et convertit les actions de la même façon.",
          "This is fly.cpp, already in that folder. It is an ordinary program: it includes agent.h, reads the simulation, asks the AI for an action and applies it. It computes the observations as during training and converts the actions in the same way.",
        ),
      ),
      page("drone/fly.cpp"),
      say(
        t(
          "CMake compile ce programme dès que agent.h existe. Sous Windows, la dernière ligne est .\\fly.exe.",
          "CMake builds this program as soon as agent.h exists. On Windows, the last line is .\\fly.exe.",
        ),
      ),
      raw(
        "Terminal",
        'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\n./fly',
      ),
      raw(expected, "On the target at the end: 1000 flights out of 1000"),
      links(
        [t("Revoir l’étape 3 : entraîner le drone", "Back to step 3: train the drone"), "#start"],
        [
          t("Revoir l’étape 4 : brancher votre simulation", "Back to step 4: connect your simulation"),
          at("manual", "&page=tutorials/connect-your-simulation"),
        ],
      ),
      head(t("Quelle IA est exportée", "Which AI is exported")),
      say(
        t(
          "PPOStudio exporte la meilleure IA qui a réussi l’évaluation. S’il n’y en a pas, il exporte la plus récente. Vous pouvez aussi choisir avec --model BEST ou --model LATEST. Cette commande fonctionne également pour un projet Agent, comme thermostat. En revanche, ppokit-run train, eval et play n’y fonctionnent pas, car c’est votre programme qui exécute la boucle.",
          "PPOStudio exports the best AI that passed the evaluation. If there is none, it exports the latest one. You can also choose with --model BEST or --model LATEST. This command also works for an Agent project such as thermostat. However, ppokit-run train, eval and play do not work there, because your program runs the loop.",
        ),
      ),
      say(
        t(
          "La commande crée trois fichiers : agent.h contient l’IA, agent_test.c permet de la tester et agent_report.md indique la mémoire et les calculs nécessaires.",
          "The command creates three files: agent.h contains the AI, agent_test.c lets you test it and agent_report.md lists the memory and computation it needs.",
        ),
      ),
      head(t("Le même travail dans un programme en C", "The same work in a C program")),
      say(
        t(
          "Le drone est écrit en C++, mais agent.h convient aussi à un programme en C pur. L’exemple Cart le montre : une IA pousse un chariot et l’arrête sur un repère. Entraînez-le, exportez son IA de la même façon depuis le dossier cart, puis copiez ce programme à côté de agent.h, sous le nom export.c :",
          "The drone is written in C++, but agent.h also suits a program in plain C. The Cart example shows it: an AI pushes a cart and stops it on a mark. Train it, export its AI in the same way from the cart folder, then copy this program next to agent.h, as export.c:",
        ),
      ),
      links([t("Préparer et entraîner Cart", "Set up and train Cart"), "#environment"]),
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
            "À appeler au début de chaque épisode. Gardez un policy_state par agent, car il contient toute sa mémoire.",
            "Call it at the start of each episode. Keep one policy_state per agent, because it holds all its memory.",
          ),
        ],
        [
          "int policy_act(policy_state* state, const float* observation, float* action)",
          t(
            "À appeler une fois par pas. La fonction lit POLICY_OBSERVATION_SIZE nombres et en écrit POLICY_ACTION_SIZE. Elle donne toujours la meilleure action connue, sans tirage au hasard.",
            "Call it once per step. The function reads POLICY_OBSERVATION_SIZE numbers and writes POLICY_ACTION_SIZE. It always gives the best known action, with no random draw.",
          ),
        ],
        [
          "POLICY_OK · POLICY_BAD_INPUT · POLICY_BAD_OUTPUT",
          t(
            "Indique si policy_act a réussi. Si le calcul échoue, par exemple à cause d’un nombre infini, l’action renvoyée est neutre. Une action neutre n’est pas forcément sans danger : prévoyez vous-même la réaction de votre programme.",
            "Says whether policy_act succeeded. If the computation fails, for example because of an infinite number, the returned action is neutral. A neutral action is not necessarily safe: decide how your program should react.",
          ),
        ],
      ]),
      head(t("Compatibilité", "Compatibility"), "where"),
      say(
        t(
          "Le fichier demande seulement un compilateur C99 et sa bibliothèque mathématique. Nous l’avons testé sur PC et dans un navigateur, mais pas sur une carte embarquée ni sur une console. Dans ce cas, lancez agent_test.c sur votre appareil : il rejoue 16 décisions et compare les résultats. Il n’existe pas de module pour Unreal ou Unity. Évitez l’option -ffast-math, qui peut supprimer des contrôles.",
          "The file only needs a C99 compiler and its math library. We have tested it on a PC and in a browser, but not on an embedded board or a console. In that case, run agent_test.c on your device: it replays 16 decisions and compares the results. There is no plugin for Unreal or Unity. Avoid the -ffast-math option, which can remove some checks.",
        ),
      ),
      say(
        t(
          "Tous les blocs fournis peuvent être exportés : couches denses, LSTM, GRU, convolutions pour les images et attention. Si le réseau contient un bloc écrit par vous, la commande refuse l’export et indique son nom.",
          "All the provided blocks can be exported: dense layers, LSTM, GRU, convolutions for images and attention. If the network contains a block you wrote yourself, the command refuses to export it and gives its name.",
        ),
      ),
      proof(
        t(
          "Nous avons compilé le programme de Cart avec GCC 13.3 et le SDK 2.3.0, avec les options -pedantic -Wall -Wextra -Werror. Le chariot s’arrête en 25 pas. L’IA occupe 4 744 octets de constantes et 264 octets de tableaux sur la pile.",
          "We compiled the Cart program with GCC 13.3 and SDK 2.3.0, with the options -pedantic -Wall -Wextra -Werror. The cart stops in 25 steps. The AI takes 4,744 bytes of constants and 264 bytes of arrays on the stack.",
        ),
      ),
      (s) =>
        misraNote(
          s,
          t(
            "Nous avons contrôlé le code avec cppcheck selon les règles MISRA C:2012 : d’abord l’export des 14 modèles du site (SDK 2.0.1 et 2.0.2), puis celui de Cart avec le SDK 2.3.0. Il ne s’écarte que de trois règles.",
            "We checked the code with cppcheck against the MISRA C:2012 rules: first the export of the 14 models of this site (SDK 2.0.1 and 2.0.2), then that of Cart with SDK 2.3.0. It departs from only three rules.",
          ),
        ),
      head(t("Distribuer un programme qui continue d’apprendre", "Shipping a program that keeps learning")),
      say(
        t(
          "Si votre programme utilise encore la classe Agent chez l’utilisateur, ajoutez ces fichiers à côté de lui :",
          "If your program still uses the Agent class on the user’s computer, add these files next to it:",
        ),
      ),
      rows([
        [
          t("Dans tous les cas", "In every case"),
          t(
            "Ajoutez task.json, network.json, votre fichier training.json s’il existe et les bibliothèques citées dans « components » de network.json. Pour utiliser une IA déjà entraînée (learn = false), ajoutez aussi checkpoints/policy.ppokit. Ce fichier contient la dernière version de l’IA. Pour distribuer la meilleure, remplacez-le par une copie de checkpoints/best/policy.ppokit.",
            "Add task.json, network.json, your training.json file if there is one, and the libraries listed in “components” of network.json. To use a trained AI (learn = false), also add checkpoints/policy.ppokit. This file holds the latest version of the AI. To distribute the best one, replace it with a copy of checkpoints/best/policy.ppokit.",
          ),
        ],
        [
          "Windows",
          t(
            "Ajoutez ppokit_graph_network.dll, déjà copiée par CMake, et les DLL de Visual C++ situées dans le dossier bin du paquet Release (msvcp140*.dll, vcruntime140*.dll).",
            "Add ppokit_graph_network.dll, already copied by CMake, and the Visual C++ DLLs found in the bin folder of the Release package (msvcp140*.dll, vcruntime140*.dll).",
          ),
        ],
        [
          "Linux",
          t(
            "Ajoutez ppokit_graph_network.so. Pour que le programme la trouve dans son propre dossier, ajoutez cette ligne à CMakeLists.txt :",
            "Add ppokit_graph_network.so. To let the program find it in its own folder, add this line to CMakeLists.txt:",
          ),
        ],
      ]),
      raw(
        "CMakeLists.txt",
        'set_target_properties(thermostat PROPERTIES BUILD_RPATH "$ORIGIN")',
      ),
      proof(
        t(
          "Avec le SDK 2.3.0 sous Linux, nous avons déplacé Catch avec ces fichiers. Il fonctionne sans le SDK.",
          "With SDK 2.3.0 on Linux, we moved Catch together with these files. It runs without the SDK.",
        ),
      ),
      head(
        t(
          "Licence et distribution",
          "Licence and distribution",
        ),
        "rights",
      ),
      rows([
        [
          t("Usage non commercial", "Noncommercial use"),
          t(
            "PPOStudio est gratuit pour les projets personnels, les études, la recherche publique et les associations. Vous pouvez le partager, à condition de joindre le fichier LICENSE du SDK.",
            "PPOStudio is free for personal projects, studies, public research and charities. You may share it, provided that you include the LICENSE file of the SDK.",
          ),
        ],
        [
          t("Usage en entreprise ou vente", "Business use or sale"),
          t(
            "Vous avez besoin d’une licence commerciale, même pour un essai interne ou si vous distribuez seulement le fichier C exporté. Demandez-la avant l’installation.",
            "You need a commercial licence, even for an internal test or if you only distribute the exported C file. Ask for it before installing.",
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
          t("Documentation de l’export (en anglais)", "Export documentation"),
          at("manual", "&page=guides/ship-your-agent"),
        ],
      ),
    ],
  },
  {
    id: "errors",
    title: t("Résoudre les erreurs", "Fixing errors"),
    text: t(
      "Quand le SDK détecte un problème, il affiche un message d’erreur en anglais. En C++, ce message se trouve dans une exception dérivée de std::exception. ppokit-run l’affiche et renvoie un code différent de 0.",
      "When the SDK detects a problem, it gives an error message. In C++, the message is in an exception derived from std::exception. ppokit-run prints it and returns a code other than 0.",
    ),
    parts: [
      head(t("À la compilation et au lancement", "At build and start")),
      rows([
        [
          'Could not find a package configuration file provided by "PPOStudio"',
          t(
            "CMAKE_PREFIX_PATH n’indique pas le bon dossier. Il doit désigner celui qui contient bin, include et lib. Vérifiez aussi que vous avez téléchargé le SDK, car l’application seule ne suffit pas.",
            "CMAKE_PREFIX_PATH does not point to the right folder. It must name the one that contains bin, include and lib. Also check that you downloaded the SDK, because the application alone is not enough.",
          ),
        ],
        [
          "ppokit_graph_network.so: cannot open shared object file",
          t(
            "Le SDK a été déplacé après la compilation. Recompilez votre programme ou placez la bibliothèque dans son dossier. Sous Windows, le fichier manquant est ppokit_graph_network.dll.",
            "The SDK was moved after the build. Rebuild your program or put the library in its folder. On Windows, the missing file is ppokit_graph_network.dll.",
          ),
        ],
        [
          "task.json: cannot open the file",
          t(
            "Le programme a été lancé depuis un autre dossier. Placez-vous dans celui du projet ou indiquez son chemin dans options.project.",
            "The program was started from another folder. Go to the project folder or set its path in options.project.",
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
            "L’IA enregistrée correspond à un autre problème. Déplacez le dossier checkpoints/, puis relancez l’entraînement.",
            "The saved AI belongs to another problem. Move the checkpoints/ folder, then train again.",
          ),
        ],
        [
          "the task has no Gaussian action",
          t(
            "Le dernier bloc de network.json ne correspond pas au type d’action de task.json. Utilisez gaussian_head pour gaussian, categorical_head pour categorical et bernoulli_head pour bernoulli.",
            "The last block in network.json does not match the action type in task.json. Use gaussian_head for gaussian, categorical_head for categorical and bernoulli_head for bernoulli.",
          ),
        ],
      ]),
      head(t("Pendant l’apprentissage", "While it learns")),
      rows([
        [
          "std::logic_error",
          t(
            "Act et Learn doivent être appelés tour à tour. Il manque un appel, souvent celui de Learn au dernier pas d’un épisode.",
            "Act and Learn must be called in turn. One call is missing, often the Learn call at the last step of an episode.",
          ),
        ],
        [
          "std::invalid_argument · not finite, non-finite",
          t(
            "Une observation ou une récompense n’est pas un nombre fini, par exemple à cause d’une division par zéro. Le pas n’est pas pris en compte : corrigez la valeur, puis refaites le même appel. Cette erreur dérive de std::logic_error, son catch doit donc être placé en premier.",
            "An observation or a reward is not a finite number, for example because of a division by zero. The step is not counted: correct the value, then make the same call again. This error derives from std::logic_error, so its catch must come first.",
          ),
        ],
        [
          "std::runtime_error",
          t(
            "Il y a trois causes possibles : aucune IA n’est enregistrée alors que learn vaut false, l’enregistrement est impossible, ou la mise à jour du réseau a échoué. Dans ce dernier cas, PPOStudio enregistre la dernière version valide, termine l’entraînement et continue de l’utiliser.",
            "There are three possible causes: no AI is saved while learn is false, saving is impossible, or the network update failed. In the last case, PPOStudio saves the last valid version, ends training and keeps using it.",
          ),
        ],
        [
          "cannot acquire training writer lock",
          t(
            "Un autre programme entraîne déjà une IA dans ce dossier. Arrêtez-le ou travaillez dans une copie du projet.",
            "Another program is already training an AI in this folder. Stop it or work in a copy of the project.",
          ),
        ],
        [
          t("La courbe ne monte pas", "The curve does not rise"),
          t(
            "Aucune erreur ne s’affiche, mais l’IA ne progresse pas. Vérifiez d’abord l’ordre des valeurs dans vos tableaux, car PPOStudio ne peut pas le contrôler. Lancez ensuite « ppokit-run report --project . » pour créer une page qui analyse l’entraînement.",
            "No error is shown, but the AI does not improve. First check the order of the values in your arrays, because PPOStudio cannot verify it. Then run “ppokit-run report --project .” to create a page that analyses the training.",
          ),
        ],
      ]),
      links(
        [
          t(
            "Pourquoi mon agent n’apprend pas (en anglais)",
            "Why my agent does not learn",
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
  {
    id: "autonomous",
    title: t("Configuration requise et compatibilité", "Requirements and compatibility"),
    text: t(
      "Systèmes, compilateurs, bibliothèques et versions pris en charge.",
      "Supported systems, compilers, libraries and versions.",
    ),
    parts: [
      rows([
        [
          t("Bibliothèques à installer", "Libraries to install"),
          t(
            "Aucune. Vous n’avez pas besoin de Python, de PyTorch ni de CUDA. Les calculs se font sur le processeur et la compilation ne télécharge rien.",
            "None. You do not need Python, PyTorch or CUDA. Everything is computed on the processor and compiling downloads nothing.",
          ),
        ],
        [
          t("En-têtes C++", "C++ headers"),
          t(
            "Le SDK fournit 35 en-têtes publics, qui utilisent seulement la bibliothèque standard de C++17.",
            "The SDK provides 35 public headers, which only use the C++17 standard library.",
          ),
        ],
        [
          t("Code tiers", "Third-party code"),
          t(
            "La bibliothèque nlohmann/json 3.12 (licence MIT) est incluse dans l’archive. Si votre projet CMake la contient déjà, c’est votre version qui est utilisée.",
            "The nlohmann/json 3.12 library (MIT licence) is included in the archive. If your CMake project already contains it, your version is used.",
          ),
        ],
        [
          t("Bibliothèques chargées", "Libraries loaded"),
          t(
            "Votre programme charge une seule bibliothèque de PPOStudio : ppokit_graph_network (2,4 Mo sous Linux, 1,4 Mo sous Windows). Il utilise aussi la bibliothèque C++ du système.",
            "Your program loads a single PPOStudio library: ppokit_graph_network (2.4 MB on Linux, 1.4 MB on Windows). It also uses the C++ library of the system.",
          ),
        ],
        [
          t("Systèmes", "Systems"),
          t(
            "Le SDK fonctionne sous Windows 10 ou 11 et sous Linux (Ubuntu 22.04, Debian 12 ou plus récents), en 64 et 32 bits. Il n’existe pas de version pour macOS.",
            "The SDK runs on Windows 10 or 11 and on Linux (Ubuntu 22.04, Debian 12 or newer), in 64 and 32 bits. There is no version for macOS.",
          ),
        ],
        [
          t("Compilateurs", "Compilers"),
          t(
            "Utilisez GCC 11 ou plus récent, ou Visual Studio 2022. Sous Windows, le paquet Release se compile avec --config Release. Pour déboguer votre programme, téléchargez le paquet Debug.",
            "Use GCC 11 or newer, or Visual Studio 2022. On Windows, the Release package is built with --config Release. To debug your program, download the Debug package.",
          ),
        ],
        [
          t("Compatibilité des versions", "Version compatibility"),
          t(
            "Un programme écrit pour une version 2.x se compile avec toutes les versions 2.x suivantes. Un en-tête public ne peut être supprimé que dans une nouvelle version majeure. Une bibliothèque Environment déjà compilée porte un numéro d’interface : si une nouvelle version change ce numéro, un message vous demande de la recompiler. Pour exiger une version précise, utilisez find_package(PPOStudio 2.2 CONFIG REQUIRED).",
            "A program written for a 2.x version compiles with every later 2.x version. A public header can only be removed in a new major version. An Environment library that is already built carries an interface number: if a new version changes that number, a message asks you to rebuild it. To require a specific version, use find_package(PPOStudio 2.2 CONFIG REQUIRED).",
          ),
        ],
      ]),
      proof(
        t(
          "Nous avons vérifié avec le SDK 2.3.0 sous Linux que les 35 en-têtes se compilent en C++17, et que l’exemple Catch se compile et s’entraîne sans connexion internet.",
          "We checked with SDK 2.3.0 on Linux that the 35 headers compile in C++17, and that the Catch example compiles and trains without an internet connection.",
        ),
      ),
      links(
        [
          t(
            "Documentation du paquet CMake (en anglais)",
            "CMake package documentation",
          ),
          at("manual", "&page=reference/cmake-package"),
        ],
        [
          t(
            "Règles de compatibilité (en anglais)",
            "Compatibility policy",
          ),
          at("manual", "&page=reference/compatibility"),
        ],
      ),
    ],
  },
  {
    id: "architecture",
    title: t("Schémas de l’architecture", "Architecture diagrams"),
    text: t(
      "Ce que vous écrivez, ce qui est fourni, et ce qui se passe pendant un entraînement.",
      "What you write, what is provided, and what happens during a training run.",
    ),
    parts: [
      say(
        t(
          "Les éléments en rouge sont ceux que vous écrivez, les autres sont fournis. Le premier schéma compare les trois types d’intégration, le deuxième montre les programmes et les fichiers, et le troisième décrit un entraînement lancé avec ppokit-run. PPO, MAPPO, DQN et SAC sont les quatre algorithmes d’apprentissage disponibles.",
          "The parts in red are the ones you write, the others are provided. The first diagram compares the three types of integration, the second shows the programs and files, and the third describes a training run started with ppokit-run. PPO, MAPPO, DQN and SAC are the four learning algorithms available.",
        ),
      ),
      pictures,
      links([
        t("Documentation de l’architecture (en anglais)", "Architecture documentation"),
        at("manual", "&page=reference/architecture"),
      ]),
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
        "Une classe C++ ou un fichier Python communique avec ppokit-run, qui exécute la boucle, entraîne l’IA et l’évalue. Avec votre propre boucle, votre programme appelle directement le moteur d’apprentissage. Les trois intégrations utilisent le même moteur : PPO, MAPPO, DQN ou SAC.",
        "A C++ class or a Python file communicates with ppokit-run, which runs the loop, trains the AI and evaluates it. With your own loop, your program calls the learning engine directly. All three integrations use the same engine: PPO, MAPPO, DQN or SAC.",
      ),
    ],
    [
      "whole",
      536,
      t(
        "Studio modifie votre projet et lance ppokit-run. Ce programme échange les observations, les récompenses et les actions avec le vôtre, entraîne l’IA, envoie les images à ppokit-viewer, enregistre les fichiers dans checkpoints et exporte l’agent en C.",
        "Studio edits your project and starts ppokit-run. That program exchanges observations, rewards and actions with yours, trains the AI, sends frames to ppokit-viewer, saves files in checkpoints and exports the agent to C.",
      ),
    ],
    [
      "loop",
      536,
      t(
        "Après la préparation, la boucle répète quatre étapes : agir, apprendre, enregistrer et, de temps en temps, évaluer. PPOStudio conserve le meilleur agent qui réussit l’évaluation.",
        "After the setup, the loop repeats four steps: act, learn, save and, from time to time, evaluate. PPOStudio keeps the best agent that passes the evaluation.",
      ),
    ],
  ]) {
    const img = node(box, "img");
    [img.width, img.height] = [360, height];
    img.alt = label;
    img.src = `architecture/${name}-${lang}.svg`;
  }
}
// What the archive holds, tool by tool, example by example.
const tools = [
  ["ppokit-studio", t("L’éditeur : dessiner le réseau, régler les récompenses, entraîner, évaluer et comparer.", "The editor: draw the network, set the rewards, train, evaluate and compare."), "ppokit-studio my_project"],
  ["ppokit-run", t("Toutes les étapes en ligne de commande, de l’entraînement à l’export. C’est aussi lui que Studio lance.", "Every step on the command line, from training to export. It is also what Studio starts."), "ppokit-run train --project . --updates 100"],
  ["ppokit-viewer", t("L’affichage de la simulation, en direct ou en rediffusion.", "The display of the simulation, live or as a replay."), "ppokit-viewer --view my_visualiser"],
  ["ppokit-new", t("La création d’un projet C++ qui s’entraîne déjà, à transformer en votre propre problème.", "The creation of a C++ project that already trains, to change into your own problem."), "ppokit-new my_game --into ../agents"],
  ["ppokit-codegen", t("Le générateur du fichier des tailles et des noms. CMake l’appelle pour vous.", "The generator of the file of sizes and names. CMake calls it for you."), "ppokit-codegen layout task.json my_layout.hpp"],
  ["ppokit-artifact", t("La lecture et le contrôle d’une IA enregistrée.", "The reading and checking of a saved AI."), "ppokit-artifact inspect checkpoints/policy.ppokit"],
];
const commands = [
  ["train", t("Entraîner, ou continuer depuis le dernier enregistrement.", "Train, or continue from the last save.")],
  ["eval", t("Mesurer une IA sur une évaluation du dossier eval/.", "Measure an AI on an evaluation of the eval/ folder.")],
  ["play", t("Faire jouer une IA et afficher le résultat de chaque épisode.", "Let an AI play and print the result of each episode.")],
  ["report", t("Écrire une page qui explique un entraînement. À ouvrir en premier quand l’IA n’apprend pas.", "Write a page that explains a run. Open it first when the AI does not learn.")],
  ["timeline", t("Revoir ce que l’IA savait faire à chaque étape de son entraînement.", "Replay what the AI could do at each step of its training.")],
  ["compare", t("Comparer deux entraînements.", "Compare two runs.")],
  ["rewards", t("Voir quelles récompenses guident l’apprentissage.", "See which rewards drive the learning.")],
  ["sweep · tune", t("Essayer vos propres réglages sur plusieurs graines, ou chercher de meilleurs réglages.", "Try your own settings on several seeds, or search for better settings.")],
  ["demonstrate · improve", t("Enregistrer un contrôleur existant, puis faire mieux que lui.", "Record an existing controller, then do better than it.")],
  ["transfer", t("Partir des poids d’un autre projet.", "Start from the weights of another project.")],
  ["bench", t("Mesurer où passe le temps de calcul.", "Measure where the computing time goes.")],
  ["export", t("Écrire l’IA entraînée dans un fichier C.", "Write the trained AI as a C file.")],
];
const samples = [
  [t("Garder sa propre boucle, classe Agent", "Keep your own loop, Agent class"), [
    ["catch", "example", t("Un panier attrape des balles.", "A basket catches balls."), "PPO"],
    ["walker", "example", t("Un robot à deux jambes apprend à marcher, puis à courir, dans MuJoCo.", "A two-legged robot learns to walk, then to run, in MuJoCo."), "PPO"],
  ]],
  [t("Une bibliothèque C++, classe Environment", "A C++ library, Environment class"), [
    ["cart", "example", t("Un chariot s’arrête sur un repère. Le projet le plus court.", "A cart stops on a mark. The shortest project."), "PPO"],
    ["lander", "example", t("Une capsule se pose en douceur, avec son affichage.", "A capsule lands gently, with its display."), "PPO"],
    ["starbot", "example", t("Un robot traverse un labyrinthe, avec des niveaux de difficulté.", "A robot crosses a maze, with difficulty levels."), "PPO"],
    ["booster", "example", t("Un étage de fusée revient entre les bras de la tour.", "A rocket booster returns between the arms of the tower."), "PPO"],
    ["storm", "example", t("Un vaisseau vole de mémoire dans la nuit.", "A ship flies from memory at night."), "PPO, LSTM"],
    ["tanks", "sac", t("Deux pompes règlent le niveau de quatre cuves, face à un PID.", "Two pumps hold the levels of four tanks, against a PID."), "SAC"],
    ["conveyor", "dqn", t("Une caméra trie des pièces sur un convoyeur.", "A camera sorts parts on a conveyor."), "DQN"],
    ["starteam", "example", t("Deux robots coopèrent pour ouvrir une porte.", "Two robots cooperate to open a door."), "MAPPO"],
  ]],
  [t("Un programme Python", "A Python program"), [
    ["flappy", "example", t("Flappy Bird, installé avec pip.", "Flappy Bird, installed with pip."), "PPO"],
    ["flappyteam", "example", t("Deux oiseaux volent en équipe.", "Two birds fly as a team."), "MAPPO"],
    ["apex", "example", t("Une voiture de course sur un circuit différent à chaque départ.", "A racing car on a different track at every start."), "PPO"],
  ]],
];
const guidePage = { tanks: "four-tanks", conveyor: "sort-parts" };
// Pages of the SDK that are neither a guide nor a class.
const pages = {
  "": {
    title: "SDK C++",
    text: t(
      "Ajoutez un agent qui apprend à votre simulation ou à votre machine, puis livrez-le dans votre programme sous la forme d’un seul fichier C.",
      "Add an agent that learns to your simulation or your machine, then ship it in your program as a single C file.",
    ),
    parts: [
      (s) => {
        const bar = node(s, "div", "", "actions");
        const get = link(bar, t("Télécharger le SDK", "Download the SDK"), at("downloads", "&product=sdk"), "cta");
        link(bar, t("Installer", "Install"), "#install", "outline");
        link(bar, t("Référence de l’API", "API reference"), "#reference", "outline");
        fetch("releases.json", { cache: "no-cache" })
          .then((answer) => answer.json())
          .then((data) => (get.textContent += " " + data.packages[0].version))
          .catch(() => {});
      },
      (s) => {
        const list = node(s, "dl", "", "facts");
        for (const [name, value] of [
          [t("Langage", "Language"), t("C++17, et Python pour les simulations", "C++17, and Python for simulations")],
          [t("Bibliothèques à installer", "Libraries to install"), t("Aucune : ni PyTorch, ni CUDA", "None: no PyTorch, no CUDA")],
          [t("Compilation", "Build"), t("GCC 11 ou Visual Studio 2022, avec CMake 3.21", "GCC 11 or Visual Studio 2022, with CMake 3.21")],
          [t("Systèmes", "Systems"), t("Windows et Linux, en 64 et 32 bits", "Windows and Linux, 64 and 32 bits")],
          [t("Algorithmes", "Algorithms"), "PPO, MAPPO, DQN, SAC"],
        ]) {
          const row = node(list, "div");
          node(row, "dt", name);
          node(row, "dd", value);
        }
      },
      (s) => codeBlock(s, reference[0].sample[1], "main.cpp", french, { whole: true }),
      say(
        t(
          "Votre programme garde sa boucle. Act donne l’action, Learn reçoit le résultat, et l’agent progresse à chaque épisode.",
          "Your program keeps its loop. Act gives the action, Learn receives the result, and the agent improves with each episode.",
        ),
      ),
      head(t("Trois façons de vous brancher", "Three ways to connect")),
      (s) => {
        const rows = node(s, "div", "", "doors");
        for (const [href, name, text, kind] of [
          ["#environment", "Environment", t("Votre simulation devient une bibliothèque C++. PPOStudio conduit l’entraînement, l’évaluation et l’affichage. C’est le choix conseillé.", "Your simulation becomes a C++ library. PPOStudio runs training, evaluation and display. This is the recommended choice."), "C++"],
          ["#agent", "Agent", t("Votre programme garde sa boucle et appelle l’agent à chaque pas.", "Your program keeps its loop and calls the agent at each step."), "C++"],
          ["#python", "make()", t("Votre simulation est un fichier Python au format Gymnasium.", "Your simulation is a Python file in the Gymnasium format."), "Python"],
        ]) {
          const a = link(rows, "", href);
          node(a, "strong", name);
          node(a, "span", text);
          node(a, "small", kind);
        }
      },
      head(t("Débuter en cinq étapes", "Get started in five steps")),
      (s) => Journey.list(s),
      head(t("Ce que contient l’archive", "What the archive holds")),
      rows([
        ["include/ppokit/", t("35 en-têtes publics. La référence de l’API décrit ceux que vous utiliserez.", "35 public headers. The API reference describes the ones you will use.")],
        ["lib/", t("8 bibliothèques statiques et le paquet CMake.", "8 static libraries and the CMake package.")],
        ["bin/", t("6 programmes, dont Studio, le Viewer et ppokit-run.", "6 programs, including Studio, the Viewer and ppokit-run.")],
        ["share/", t("14 projets d’exemple avec leurs sources, et les licences.", "14 example projects with their sources, and the licences.")],
      ]),
      links([t("Voir le contenu en détail", "See the content in detail"), "#package"], [t("Lire la licence", "Read the licence"), "LICENSE.txt"]),
    ],
  },
  reference: {
    title: t("Référence de l’API", "API reference"),
    text: t(
      "Les classes et les fonctions publiques, avec leurs signatures relevées dans les en-têtes du SDK 2.6.1.",
      "The public classes and functions, with their signatures taken from the headers of SDK 2.6.1.",
    ),
    parts: [
      referenceIndex,
      say(
        t(
          "Les autres en-têtes servent aux outils de PPOStudio. Vous en trouverez la liste dans le contenu du paquet.",
          "The other headers serve the PPOStudio tools. Their list is in the content of the package.",
        ),
      ),
      links([t("Contenu du paquet", "Content of the package"), "#package"], [t("Fichiers JSON du projet (en anglais)", "JSON files of the project"), at("manual", "&page=reference/project-files")]),
    ],
  },
  tools: {
    title: t("Outils du SDK", "SDK tools"),
    text: t("Six programmes du dossier bin. Studio et la ligne de commande travaillent sur les mêmes fichiers.", "Six programs in the bin folder. Studio and the command line work on the same files."),
    parts: [
      (s) => {
        for (const [name, text, command] of tools) {
          node(s, "h3", name);
          node(s, "p", text);
          codeBlock(s, command, "Terminal", french);
        }
      },
      head(t("Les commandes de ppokit-run", "The commands of ppokit-run")),
      rows(commands),
      links([t("Toutes les options (en anglais)", "Every option"), at("manual", "&page=reference/cli")], [t("Guide de Studio (en anglais)", "Guide to Studio"), at("manual", "&page=reference/studio")]),
    ],
  },
  examples: {
    title: t("Projets d’exemple", "Example projects"),
    text: t("Ils se trouvent dans share/PPOStudio/examples, avec leurs sources. Copiez celui qui ressemble le plus à votre problème.", "They are in share/PPOStudio/examples, with their sources. Copy the one closest to your problem."),
    parts: [
      (s) => {
        for (const [title, list] of samples) {
          node(s, "h3", title);
          const box = node(s, "div", "", "doors");
          for (const [id, , text, algorithm] of list) {
            const a = link(box, "", guidePage[id] ? at("manual", "&page=tutorials/" + guidePage[id]) : at("example", "&game=" + id));
            node(a, "strong", id);
            node(a, "span", text);
            node(a, "small", algorithm);
          }
        }
      },
      say(t("Le quatorzième, pong, est déjà compilé : c’est la démo de l’éditeur.", "The fourteenth, pong, is already built: it is the demo of the editor.")),
    ],
  },
  package: {
    title: t("Contenu du paquet", "Content of the package"),
    text: t("Un dossier à décompresser où vous voulez. Rien n’est installé dans votre système.", "A folder to extract where you like. Nothing is installed in your system."),
    parts: [
      raw(
        "ppostudio",
        "ppostudio/\n  bin/                  ppokit-studio, ppokit-run, ppokit-viewer, ppokit-new, ...\n  include/ppokit/       " +
          t("35 en-têtes C++17", "35 C++17 headers") +
          "\n  include/nlohmann/     " +
          t("JSON, licence MIT", "JSON, MIT licence") +
          "\n  lib/                  " +
          t("8 bibliothèques statiques", "8 static libraries") +
          "\n  lib/cmake/PPOStudio/  find_package(PPOStudio CONFIG REQUIRED)\n  share/PPOStudio/      " +
          t("14 exemples", "14 examples") +
          "\n  share/doc/PPOStudio/  " +
          t("licence et code tiers", "licence and third-party code"),
      ),
      head(t("Les en-têtes que vous utiliserez", "The headers you will use")),
      rows([
        ["host/agent.hpp", t("La classe Agent, pour garder votre boucle.", "The Agent class, to keep your loop.")],
        ["environment/sdk.hpp", t("Votre simulation sous forme de bibliothèque.", "Your simulation as a library.")],
        ["runtime/step_end.hpp", t("Le résultat d’un pas.", "The result of a step.")],
        ["view/sdk.hpp · view/frames.hpp", t("L’affichage dans le Viewer.", "The display in the Viewer.")],
        ["component/sdk.hpp", t("Vos propres blocs de réseau.", "Your own network blocks.")],
        ["network/network_library.hpp", t("Une IA entraînée, utilisée depuis C++.", "A trained AI, used from C++.")],
      ]),
      head(t("Les interfaces C", "The C interfaces")),
      say(
        t(
          "Les bibliothèques se parlent par des fonctions C. Vous pouvez donc écrire une simulation dans un autre langage, à condition qu’il puisse exporter ces fonctions.",
          "The libraries talk through C functions. You can therefore write a simulation in another language, as long as it can export these functions.",
        ),
      ),
      rows([
        ["environment/environment_abi.h", t("Une simulation.", "A simulation.")],
        ["network/network_abi.h", t("Un moteur de réseau.", "A network engine.")],
        ["component/abi.h", t("Un bloc de réseau.", "A network block.")],
        ["view/view_abi.h", t("Une vue.", "A view.")],
        ["abi/step_end.h · abi/task_contract.h", t("Les types communs.", "The shared types.")],
      ]),
      head(t("Les en-têtes des outils", "The headers of the tools")),
      rows([
        ["schema/ · eval/", t("La lecture de task.json, de project.json et des évaluations.", "The reading of task.json, project.json and the evaluations.")],
        ["artifacts/", t("Les fichiers enregistrés : identité, écriture sûre, empreintes SHA-256.", "The saved files: identity, safe writing, SHA-256 fingerprints.")],
        ["runtime/curriculum.hpp · promotion_window.hpp", t("Les niveaux de difficulté.", "The difficulty levels.")],
        ["live/ · view/replay.hpp", t("Les images en direct et les rediffusions.", "The live frames and the replays.")],
      ]),
      links([t("Bibliothèques et fonctions CMake", "CMake libraries and functions"), "#ref/cmake"], [t("Liste complète (en anglais)", "Complete list"), at("manual", "&page=reference/cpp-api")]),
    ],
  },
};
const topic = (id) => topics.find((one) => one.id === id);
const short = {
  start: t("Première IA", "First AI"),
  install: t("Installation", "Installation"),
  choose: t("Choisir son intégration", "Choose your integration"),
  connect: t("Brancher votre simulation", "Connect your simulation"),
  task: t("Observations, actions, récompenses", "Observations, actions, rewards"),
  environment: t("Classe Environment", "Environment class"),
  agent: t("Classe Agent", "Agent class"),
  first: t("Exemple complet avec Agent", "Complete example with Agent"),
  python: t("Simulation Python", "Python simulation"),
  team: t("Équipe d’agents", "Team of agents"),
  view: t("Affichage", "Display"),
  export: t("Export en C", "C export"),
  errors: t("Erreurs", "Errors"),
  autonomous: t("Configuration et compatibilité", "Requirements and compatibility"),
  architecture: "Architecture",
  tools: t("Outils", "Tools"),
  examples: t("Exemples", "Examples"),
  package: t("Contenu du paquet", "Content of the package"),
  reference: t("Toute l’API", "The whole API"),
  "": t("Présentation", "Overview"),
};
// The menu of the SDK, drawn by documentation.js; its order is also that of the pages.
const sdkMenu = [
  [t("Démarrer", "Get started"), ["", "install", "start", "choose"]],
  ["Guides", ["connect", "task", "environment", "agent", "first", "python", "team", "view", "export", "errors"]],
  [t("Référence de l’API", "API reference"), ["reference", ...reference.map(refPage)]],
  [t("Ressources", "Resources"), ["tools", "examples", "package", "autonomous", "architecture"]],
].map(([title, ids]) => [
  title,
  ids.map((id) => [id, short[id] ?? reference.find((one) => refPage(one) === id).name, id ? "#" + id : at("api")]),
]);
const order = sdkMenu.flatMap(([, list]) => list);
// Titles inside a page that other pages link to.
const inside = { where: "export", rights: "export" };
// The page that holds what the address asks for.
function sdkView() {
  const asked = decodeURIComponent(location.hash.slice(1));
  if (asked.startsWith("ref/")) {
    const id = asked.split("/").slice(0, 2).join("/");
    if (order.some(([one]) => one === id)) return id;
  }
  const id = inside[asked] || asked;
  return order.some(([one]) => one === id) ? id : "";
}
let shown;
async function draw() {
  const id = sdkView();
  const main = document.querySelector("main");
  if (id !== shown) {
    shown = id;
    delete main.dataset.state;
    const section = document.createElement("section");
    section.className = "sdk";
    if (id) section.id = id;
    const entry = id.startsWith("ref/") && reference.find((one) => refPage(one) === id);
    const view = entry || pages[id] || topic(id);
    Journey.label(section, id);
    if (entry) node(section, "small", t("Référence de l’API", "API reference"), "stage");
    node(section, "h1", entry ? entry.name : view.title);
    node(section, "p", view.text, "intro");
    for (const one of reference)
      if (one.guide && one.guide[0] === id)
        link(node(section, "p", "", "either"), t("Référence : ", "Reference: ") + one.name, "#" + refPage(one));
    if (entry) referencePage(section, entry);
    else for (const part of view.parts) await part(section);
    // The reader left for another page while this one was being prepared.
    if (shown !== id) return;
    if (id && Journey.steps.some(([key]) => key === id)) Journey.next(section, id);
    else {
      const after = order[order.findIndex(([one]) => one === id) + 1];
      if (after && id) {
        const a = link(section, "", after[2], "onward");
        node(a, "small", t("Page suivante", "Next page"));
        node(a, "strong", after[1]);
      }
    }
    main.replaceChildren(section);
    if (id)
      describe((entry ? entry.name : view.title) + " · SDK PPOStudio", view.text);
    else describe();
    main.dataset.state = "ready";
  }
  const goal = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (goal && goal.id !== id) goal.scrollIntoView();
  else scrollTo(0, 0);
}
addEventListener("hashchange", draw);
draw();
