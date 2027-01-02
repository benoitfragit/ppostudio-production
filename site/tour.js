"use strict";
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
const at = (page, hash = "") => page + ".html?lang=" + lang + hash;
const guide = (page, title = "") => at("manual", "&page=" + page + title);
const pages = {
  start: {
    title: t("Débuter avec PPOStudio", "Get started with PPOStudio"),
    intro: t(
      "Cinq étapes mènent d’une première démo à une IA dans votre programme. Suivez-les dans l’ordre : chacune se termine par un lien vers la suivante.",
      "Five steps take you from a first demo to an AI in your program. Follow them in order: each one ends with a link to the next.",
    ),
    step: "demo",
    aside: [
      [
        t("Votre simulation est en Python ?", "Is your simulation in Python?"),
        t("Suivez le tutoriel Python", "Follow the Python tutorial"),
        at("learn", "#lesson/flappy"),
      ],
      [
        t("Vous voulez d’abord voir l’éditeur ?", "Would you like to see the editor first?"),
        t("Regardez les vidéos", "Watch the videos"),
        at("studio"),
      ],
    ],
    parts: [
      {
        id: "demo",
        title: t("Essayer la démo dans l’éditeur", "Try the demo in the editor"),
        scenes: [
          {
            id: "open",
            title: t("Ouvrir le Studio", "Open Studio"),
            text: t(
              "PPOStudio n’a pas de programme d’installation. Décompressez l’archive, puis lancez Studio.",
              "PPOStudio has no installer. Extract the archive, then start Studio.",
            ),
            list: [
              t(
                "Windows : bin\\ppokit-studio.exe",
                "Windows: bin\\ppokit-studio.exe",
              ),
              t("Linux : bin/ppokit-studio", "Linux: bin/ppokit-studio"),
              t(
                "Cliquez sur « Watch an AI learn ».",
                "Click “Watch an AI learn”.",
              ),
            ],
            film: "studio-demo",
            link: [t("Télécharger", "Download"), at("downloads")],
          },
          {
            id: "pong",
            title: t("Comparer les échanges", "Compare rallies"),
            text: t(
              "Au début, la raquette n’a rien appris et manque la balle. Après 150 mises à jour, elle renvoie toutes les balles.",
              "At first, the paddle has learned nothing and misses the ball. After 150 updates, it returns every ball.",
            ),
            film: "scratch-pong",
            link: [
              t("Tutoriel Pong, facultatif", "Pong tutorial, optional"),
              at("learn", "#lesson/pong"),
            ],
          },
        ],
      },
    ],
  },
  studio: {
    title: t("L’éditeur PPOStudio", "The PPOStudio editor"),
    intro: t(
      "Cette page présente l’éditeur en vidéo, de la description du problème jusqu’à l’évaluation de l’IA entraînée.",
      "This page shows the editor on video, from describing the problem to evaluating the trained AI.",
    ),
    parts: [
      {
        group: "describe",
        name: t("Préparer", "Prepare"),
        title: t("Décrire le problème", "Describe the problem"),
        scenes: [
          {
            id: "new",
            title: t("Créer un projet", "Create a project"),
            text: t(
              "« New project » vous guide : ce que l’IA voit, ce qui rapporte des points, puis ce qu’elle peut faire. Studio écrit ensuite le projet, avec vos noms et un jeu vide à compléter.",
              "“New project” guides you: what the AI sees, what earns points, then what it can do. Studio then writes the project, with your names and an empty game to fill in.",
            ),
            list: [
              t(
                "« From a template » part d’un jeu déjà complet.",
                "“From a template” starts from a game that is already complete.",
              ),
            ],
            film: "studio-new",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/empty-project")],
          },
          {
            id: "task",
            title: t("Régler les récompenses", "Set the rewards"),
            text: t(
              "La page « Environment » présente les observations de l’IA, ses actions et ses récompenses.",
              "The “Environment” page shows the observations, actions and rewards of the AI.",
            ),
            list: [
              t(
                "Si vous modifiez le poids d’une récompense, le changement s’applique au prochain entraînement.",
                "If you change the weight of a reward, the change applies to the next training run.",
              ),
              t(
                "« Add » ajoute une récompense. Vous complétez ensuite le code du jeu.",
                "“Add” adds a reward. You then complete the code of the game.",
              ),
            ],
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/edit-the-task")],
            film: "studio-task",
          },
          {
            id: "network",
            title: t("Dessiner le réseau", "Draw the network"),
            text: t(
              "Prenez un bloc dans la liste, posez-le sur le dessin, puis reliez sa sortie à l’entrée d’un autre.",
              "Take a block from the list, drop it on the drawing, then connect its output to the input of another.",
            ),
            list: [
              t(
                "Une ligne sous le dessin indique ce qui manque encore.",
                "A line under the drawing says what is still missing.",
              ),
            ],
            link: [
              t("Voir les réseaux des exemples", "See the networks of the examples"),
              at("example", "&game=pong#build"),
            ],
            film: "studio-network",
          },
          {
            id: "curriculum",
            title: t("Augmenter la difficulté", "Raise the difficulty"),
            text: t(
              "Dans « Curriculum », la balle est d’abord lente. Elle accélère quand l’IA réussit.",
              "In “Curriculum”, the ball starts slow. It speeds up when the AI succeeds.",
            ),
            film: "studio-curriculum",
          },
        ],
      },
      {
        group: "monitor",
        name: t("Entraîner", "Train"),
        title: t("Suivre l’entraînement", "Monitor training"),
        scenes: [
          {
            id: "settings",
            title: t("Régler l’entraînement", "Tune the training"),
            text: t(
              "Cinq réglages suffisent pour commencer. Passez la souris sur un « ? » pour lire l’explication d’un réglage.",
              "Five settings are enough to start. Move the mouse over a “?” to read what a setting does.",
            ),
            film: "studio-settings",
          },
          {
            id: "train",
            title: t("Lancer l’entraînement et le suivre", "Start training and follow it"),
            text: t(
              "Cliquez sur « Train » pour démarrer. La courbe, le diagnostic et l’image du jeu se mettent à jour en même temps.",
              "Click “Train” to start. The curve, the diagnosis and the view of the game update together.",
            ),
            list: [
              t(
                "Les boutons « Pause » et « Stop » se trouvent en haut à droite.",
                "The “Pause” and “Stop” buttons are at the top right.",
              ),
            ],
            film: "studio-train",
          },
        ],
      },
      {
        group: "analyse",
        name: t("Comprendre", "Understand"),
        title: t("Analyser les résultats", "Analyse results"),
        scenes: [
          {
            id: "evaluation",
            title: t("Évaluer l’IA", "Evaluate the AI"),
            text: t(
              "Le bouton « Evaluate » lance une série d’essais, 64 dans cet exemple, et compare le score obtenu à votre objectif.",
              "The “Evaluate” button runs a series of trials, 64 in this example, and compares the score with your goal.",
            ),
            film: "studio-evaluation",
          },
          {
            id: "play",
            title: t("Regarder l’IA jouer", "Watch the AI play"),
            text: t(
              "Le bouton « Play » ouvre le meilleur modèle dans une fenêtre séparée.",
              "The “Play” button opens the best model in a separate window.",
            ),
            film: "studio-play",
          },
          {
            id: "timemachine",
            title: t("Revenir à une sauvegarde", "Go back to a saved version"),
            text: t(
              "Dans « Training », ouvrez « Time machine » et cliquez sur « Build timeline ».",
              "In “Training”, open “Time machine” and click “Build timeline”.",
            ),
            list: [
              t(
                "Déplacez le curseur jusqu’au moment souhaité, puis cliquez sur « Play ».",
                "Move the slider to the moment you want, then click “Play”.",
              ),
            ],
            film: "studio-timemachine",
          },
          {
            id: "xray",
            title: t("Comprendre une décision", "Understand a decision"),
            text: t(
              "Dans la fenêtre ouverte par « Time machine », appuyez sur la touche X. Vous verrez les observations de l’IA et la probabilité de chaque action.",
              "In the window opened by “Time machine”, press the X key. You will see the observations of the AI and the probability of each action.",
            ),
            film: "studio-xray",
          },
        ],
      },
      {
        group: "debug",
        name: t("Déboguer", "Debug"),
        title: t("Trouver ce qui bloque l’IA", "Find what holds the AI back"),
        scenes: [
          {
            id: "check",
            title: t("Vérifier le jeu avant l’entraînement", "Check the game before training"),
            text: t(
              "« Check environment » joue quelques parties au hasard. Studio nomme les observations qui ne changent jamais et les récompenses jamais reçues.",
              "“Check environment” plays a few games at random. Studio names the observations that never change and the rewards never received.",
            ),
            list: [
              t("Le projet et l’IA ne sont pas modifiés.", "The project and the AI are not changed."),
            ],
            film: "debug/check",
            link: [t("Voir la partie 3 du tutoriel", "See part 3 of the tutorial"), guide("tutorials/debug-your-ai", t("#3-vérifier-le-jeu-avant-lentraînement", "#3-check-the-game-before-training"))],
          },
          {
            id: "failures",
            title: t("Regarder les essais ratés", "Watch the failed trials"),
            text: t(
              "Après une évaluation, Studio liste chaque essai raté. Cliquez sur « Watch » pour le revoir et comprendre ce qui se passe.",
              "After an evaluation, Studio lists each failed trial. Click “Watch” to see it again and understand what happens.",
            ),
            list: [
              t("Ici, le drone échoue quand le vent est fort : la commande de son moteur est mal réglée.", "Here, the drone fails when the wind is strong: the command of its motor is badly set."),
            ],
            film: "debug/watch",
            link: [t("Voir la partie 6 du tutoriel", "See part 6 of the tutorial"), guide("tutorials/debug-your-ai", t("#6-regarder-les-vols-ratés", "#6-watch-the-failed-flights"))],
          },
          {
            id: "forgetting",
            title: t("Repérer ce que l’IA a oublié", "Spot what the AI has forgotten"),
            text: t(
              "Une IA entraînée par étapes peut perdre ce qu’elle savait faire. « Check earlier stages » l’évalue de nouveau sur les étapes déjà réussies.",
              "An AI trained in stages can lose what it could do. “Check earlier stages” evaluates it again on the stages already passed.",
            ),
            list: [
              t("Une baisse nette s’affiche en orange. Ici, la première étape tombe de 100 % à 0 %.", "A clear drop is shown in orange. Here, the first stage falls from 100 % to 0 %."),
            ],
            film: "debug/forget",
            link: [t("Voir la partie 8 du tutoriel", "See part 8 of the tutorial"), guide("tutorials/debug-your-ai", t("#8-repérer-une-compétence-oubliée", "#8-spot-a-forgotten-skill"))],
          },
        ],
      },
    ],
    next: {
      title: t("Essayer l’éditeur", "Try the editor"),
      text: t(
        "La démo Pong s’entraîne devant vous, sans aucun réglage à faire.",
        "The Pong demo trains in front of you, with nothing to set up.",
      ),
      links: [
        [t("Télécharger PPOStudio", "Download PPOStudio"), at("downloads")],
        [t("Débuter en cinq étapes", "Get started in five steps"), at("start")],
      ],
    },
  },
  news: {
    title: t("Nouveautés des versions 2.7 à 2.12", "What is new in versions 2.7 to 2.12"),
    intro: t(
      "Avec la version 2.12, un même réseau pilote des machines différentes et l’entraînement sur de grandes images demande moins de mémoire. La version 2.11 redessine tout Studio et vous guide pour créer votre propre projet. Avec la version 2.10, un autre PC de votre réseau vous aide à entraîner vos IA. La version 2.9 exporte vos IA au format ONNX, pour les utiliser en Python. La version 2.8 vous aide à déboguer une IA qui n’apprend pas. Avec la version 2.7, une IA peut s’entraîner contre elle-même, et Studio permet de créer un curriculum à la souris et d’exporter l’IA en C. Vous gardez vos projets et vos modèles, et vous n’avez rien à recompiler.",
      "With version 2.12, one network controls different machines and training on large images needs less memory. Version 2.11 draws the whole of Studio again and guides you to create your own project. With version 2.10, another PC on your network helps you train your AIs. Version 2.9 exports your AIs to ONNX, to use them from Python. Version 2.8 helps you debug an AI that does not learn. With version 2.7, an AI can train against itself, and Studio lets you build a curriculum with the mouse and export the AI to C. You keep your projects and models, and there is nothing to build again.",
    ),
    parts: [
      {
        id: "blocks",
        name: t("Version 2.12", "Version 2.12"),
        title: t("Un réseau pour plusieurs machines, et de grandes images", "One network for several machines, and large images"),
        scenes: [
          {
            id: "dynamic-range",
            title: t("Le bloc Dynamic range", "The Dynamic range block"),
            text: t(
              "Ce bloc place une valeur entre ses deux limites du moment. Le même réseau peut alors poser un Cessna à 34 m/s et un jet à 84 m/s.",
              "This block places a value between its two limits of the moment. The same network can then land a Cessna at 34 m/s and a jet at 84 m/s.",
            ),
            film: "one-model-several-vehicles/relative-speed",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/one-model-several-vehicles")],
          },
          {
            id: "plates",
            title: t("Lire une image entière", "Read a whole image"),
            text: t(
              "Le nouvel exemple Plates lit une plaque de 320 × 104 pixels. Son entraînement occupe 238 Mo de mémoire au lieu de 627, sans carte graphique.",
              "The new Plates example reads a plate of 320 × 104 pixels. Its training takes 238 MB of memory instead of 627, without a graphics card.",
            ),
            film: "plates-learning",
            link: [t("Essayer la démo", "Try the demo"), at("plates")],
          },
        ],
      },
      {
        id: "studio",
        name: t("Studio", "Studio"),
        title: t("Un Studio plus simple", "A simpler Studio"),
        intro: t(
          "Toutes les pages ont maintenant la même présentation, avec moins de texte à l’écran. Pour lire une explication, passez la souris sur un bouton ou sur un « ? ».",
          "All the pages now look alike, with less text on the screen. To read an explanation, move the mouse over a button or a “?”.",
        ),
        scenes: [
          {
            id: "empty-project",
            title: t("Partir d’un projet vide", "Start from an empty project"),
            text: t(
              "« New project » vous demande ce que l’IA voit, ce qui rapporte des points et ce qu’elle peut faire. Studio écrit un projet C++ avec vos noms et un jeu vide.",
              "“New project” asks you what the AI sees, what earns points and what it can do. Studio writes a C++ project with your names and an empty game.",
            ),
            list: [
              t("Le projet se compile et s’entraîne tout de suite. Il vous reste une ligne à remplir pour chaque nom.", "The project builds and trains at once. You have one line to fill in for each name."),
            ],
            film: "studio/new-project",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/empty-project")],
          },
          {
            id: "progress",
            title: t("Savoir si l’IA apprend", "Know whether the AI learns"),
            text: t(
              "La page « Progress » répond d’abord à la question : l’IA apprend-elle, et a-t-elle atteint son objectif ? Les courbes viennent ensuite, à côté de l’image du jeu.",
              "The “Progress” page first answers the question: does the AI learn, and has it reached its goal? The curves come next, beside the view of the game.",
            ),
            film: "from-scratch/train",
            link: [t("Voir l’étape 9 du tutoriel", "See step 9 of the tutorial"), guide("tutorials/from-scratch", t("#9-entraîner", "#9-train"))],
          },
          {
            id: "canvas",
            title: t("Dessiner le réseau en grand", "Draw the network on a large canvas"),
            text: t(
              "La page « Network » laisse presque toute la place au dessin. Les réglages d’un bloc s’ouvrent à côté, sans déplacer le reste.",
              "The “Network” page leaves almost all the room to the drawing. The settings of a block open beside it, without moving the rest.",
            ),
            film: "from-scratch/network-actor",
            link: [t("Voir les réseaux des exemples", "See the networks of the examples"), at("example", "&game=pong#build")],
          },
        ],
      },
      {
        id: "computers",
        name: t("Plusieurs PC", "Several PCs"),
        title: t("Partager le travail entre plusieurs PC", "Share the work between several PCs"),
        intro: t(
          "Un autre PC joue une partie des essais, et l’IA apprend sur le vôtre. Dans ces vidéos, les deux PC sont simulés sur une seule machine : votre PC est à gauche, l’autre à droite.",
          "Another PC plays a part of the trials, and the AI learns on yours. In these videos, the two PCs are simulated on one machine: your PC is on the left, the other one on the right.",
        ),
        scenes: [
          {
            id: "add-computer",
            title: t("Ajouter un PC avec un code", "Add a PC with a code"),
            text: t(
              "Lancez « ppokit-worker » sur l’autre PC : il affiche un code. Tapez-le une fois dans Studio, puis acceptez le projet sur l’autre PC.",
              "Start “ppokit-worker” on the other PC: it shows a code. Type it once in Studio, then accept the project on the other PC.",
            ),
            list: [
              t("Studio mesure aussitôt ce que ce PC apporte à votre projet.", "Studio measures at once what this PC brings to your project."),
            ],
            film: "computers/add",
            link: [t("Voir l’étape 2 du tutoriel", "See step 2 of the tutorial"), guide("tutorials/several-computers", t("#2-lajouter-dans-studio", "#2-add-it-in-studio"))],
          },
          {
            id: "share-training",
            title: t("Entraîner une voiture de course à deux PC", "Train a racing car with two PCs"),
            text: t(
              "La simulation de la voiture demande beaucoup de calcul : chaque PC en joue la moitié. Pendant l’entraînement, l’onglet « Speed » montre ce que l’autre PC apporte.",
              "The simulation of the car takes a lot of computation: each PC plays half of it. During the training, the “Speed” tab shows what the other PC brings.",
            ),
            list: [
              t("Avec un ou deux PC, vous obtenez exactement la même IA.", "With one or two PCs, you get exactly the same AI."),
            ],
            film: "computers/train",
            link: [t("Voir l’étape 3 du tutoriel", "See step 3 of the tutorial"), guide("tutorials/several-computers", t("#3-entraîner-à-plusieurs", "#3-train-with-several-pcs"))],
          },
          {
            id: "share-search",
            title: t("Chercher de bons réglages à deux PC", "Find good settings with two PCs"),
            text: t(
              "Pour comparer 15 réglages, Studio entraîne 30 petites IA. L’autre PC en prend une partie : ses essais se terminent par « on SecondPC ».",
              "To compare 15 settings, Studio trains 30 small AIs. The other PC takes some of them: its trials end with “on SecondPC”.",
            ),
            film: "computers/tune",
            link: [t("Voir l’étape 4 du tutoriel", "See step 4 of the tutorial"), guide("tutorials/several-computers", t("#4-chercher-de-bons-réglages-à-plusieurs", "#4-find-good-settings-with-several-pcs"))],
          },
          {
            id: "unplug",
            title: t("Éteindre l’autre PC en plein entraînement", "Turn the other PC off during a training"),
            text: t(
              "L’entraînement continue sur votre PC à partir de la dernière mise à jour terminée. Quand l’autre PC revient, il aide de nouveau.",
              "The training continues on your PC from the last completed update. When the other PC comes back, it helps again.",
            ),
            film: "computers/unplug",
            link: [t("Voir l’étape 6 du tutoriel", "See step 6 of the tutorial"), guide("tutorials/several-computers", t("#6-débrancher-un-pc-pendant-lentraînement", "#6-unplug-a-pc-during-the-training"))],
          },
        ],
      },
      {
        id: "debug",
        name: t("Déboguer", "Debug"),
        title: t("Déboguer une IA", "Debug an AI"),
        intro: t(
          "Une IA qui n’apprend pas n’affiche aucun message d’erreur. Ces outils vous aident à trouver la cause.",
          "An AI that does not learn prints no error message. These tools help you find the cause.",
        ),
        scenes: [
          {
            id: "check",
            title: t("Vérifier le jeu avant l’entraînement", "Check the game before training"),
            text: t(
              "« Check environment » joue quelques parties au hasard. Studio nomme les observations qui ne changent jamais et les récompenses jamais reçues.",
              "“Check environment” plays a few games at random. Studio names the observations that never change and the rewards never received.",
            ),
            list: [
              t("Le projet et l’IA ne sont pas modifiés.", "The project and the AI are not changed."),
            ],
            film: "debug/check",
            link: [t("Voir la partie 3 du tutoriel", "See part 3 of the tutorial"), guide("tutorials/debug-your-ai", t("#3-vérifier-le-jeu-avant-lentraînement", "#3-check-the-game-before-training"))],
          },
          {
            id: "failures",
            title: t("Regarder les essais ratés", "Watch the failed trials"),
            text: t(
              "Après une évaluation, Studio liste chaque essai raté. Cliquez sur « Watch » pour le revoir et comprendre ce qui se passe.",
              "After an evaluation, Studio lists each failed trial. Click “Watch” to see it again and understand what happens.",
            ),
            list: [
              t("Ici, le drone échoue quand le vent est fort : la commande de son moteur est mal réglée.", "Here, the drone fails when the wind is strong: the command of its motor is badly set."),
            ],
            film: "debug/watch",
            link: [t("Voir la partie 6 du tutoriel", "See part 6 of the tutorial"), guide("tutorials/debug-your-ai", t("#6-regarder-les-vols-ratés", "#6-watch-the-failed-flights"))],
          },
          {
            id: "forgetting",
            title: t("Repérer ce que l’IA a oublié", "Spot what the AI has forgotten"),
            text: t(
              "Une IA entraînée par étapes peut perdre ce qu’elle savait faire. « Check earlier stages » l’évalue de nouveau sur les étapes déjà réussies.",
              "An AI trained in stages can lose what it could do. “Check earlier stages” evaluates it again on the stages already passed.",
            ),
            list: [
              t("Une baisse nette s’affiche en orange. Ici, la première étape tombe de 100 % à 0 %.", "A clear drop is shown in orange. Here, the first stage falls from 100 % to 0 %."),
            ],
            film: "debug/forget",
            link: [t("Voir la partie 8 du tutoriel", "See part 8 of the tutorial"), guide("tutorials/debug-your-ai", t("#8-repérer-une-compétence-oubliée", "#8-spot-a-forgotten-skill"))],
          },
          {
            id: "team",
            title: t("Comprendre chaque membre d’une équipe", "Understand each member of a team"),
            text: t(
              "Le score d’une équipe ne dit pas qui a travaillé. Les « MAPPO diagnostics » mesurent l’activité et les récompenses de chaque membre.",
              "The score of a team does not say who did the work. The “MAPPO diagnostics” measure the activity and the rewards of each member.",
            ),
            list: [
              t("Ils indiquent aussi si deux rôles tirent le réseau dans des directions opposées.", "They also say whether two roles pull the network in opposite directions."),
            ],
            film: "debug/team",
            link: [t("Lire le guide", "Read the guide"), guide("guides/team-diagnostics")],
          },
        ],
      },
      {
        id: "train",
        name: t("Entraîner", "Train"),
        title: t("De nouvelles façons d’entraîner", "New ways to train"),
        scenes: [
          {
            id: "self-play",
            title: t("Entraîner une IA contre elle-même", "Train an AI against itself"),
            text: t(
              "Dans un jeu à deux camps, l’IA affronte ses anciennes versions et un adversaire programmé. Studio affiche les victoires, les nuls et les défaites.",
              "In a game with two sides, the AI faces its earlier versions and a scripted opponent. Studio shows the wins, draws and losses.",
            ),
            list: [
              t("L’exemple Duel est fourni avec PPOStudio. Il s’entraîne en quelques secondes.", "The Duel example comes with PPOStudio. It trains in a few seconds."),
            ],
            film: "debug/self-play",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/self-play")],
          },
          {
            id: "curriculum",
            title: t("Créer un curriculum à la souris", "Build a curriculum with the mouse"),
            text: t(
              "Vous ajoutez des étapes de plus en plus difficiles, vous les renommez et vous les déplacez. Il n’y a pas de fichier à écrire.",
              "You add harder and harder stages, rename them and move them. There is no file to write.",
            ),
            list: [
              t("L’IA passe à l’étape suivante quand elle réussit assez souvent.", "The AI moves on to the next stage when it succeeds often enough."),
            ],
            film: "debug/curriculum",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/curriculum-in-studio")],
          },
        ],
      },
      {
        id: "ship",
        name: t("Utiliser l’IA", "Use the AI"),
        title: t("Mettre l’IA dans votre programme", "Put the AI in your program"),
        scenes: [
          {
            id: "export",
            title: t("Exporter en C depuis Studio", "Export to C from Studio"),
            text: t(
              "« Export », puis « C99 », crée un fichier C qui contient l’IA. Studio peut aussi le compiler et comparer ses décisions avec celles du modèle.",
              "“Export”, then “C99”, creates a C file that holds the AI. Studio can also compile it and compare its decisions with those of the model.",
            ),
            film: "debug/export",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/export-from-studio")],
          },
          {
            id: "onnx",
            title: t("Exporter au format ONNX", "Export to ONNX"),
            text: t(
              "« Export », puis « ONNX », enregistre l’IA dans un fichier que lisent Python et la plupart des outils qui exécutent des réseaux de neurones. Studio vérifie le fichier avant de l’écrire.",
              "“Export”, then “ONNX”, saves the AI in a file that Python and most tools that run neural networks can read. Studio checks the file before writing it.",
            ),
            list: [
              t("Studio importe aussi un modèle ONNX compatible, pour le faire jouer dans votre jeu.", "Studio also imports a compatible ONNX model, to play it in your game."),
            ],
            film: "debug/onnx",
            link: [t("Lire le guide et l’exemple en Python", "Read the guide and the Python example"), guide("reference/onnx")],
          },
        ],
      },
    ],
    next: {
      title: t("Déboguer une première IA", "Debug a first AI"),
      text: t(
        "Le tutoriel part d’un drone dont le code contient trois erreurs. En une demi-heure, vous les trouvez avec ces outils et la réussite passe de 2 % à 100 %.",
        "The tutorial starts from a drone whose code has three mistakes. In half an hour, you find them with these tools and the success rate goes from 2 % to 100 %.",
      ),
      links: [
        [t("Suivre le tutoriel", "Follow the tutorial"), guide("tutorials/debug-your-ai")],
        [t("Télécharger PPOStudio", "Download PPOStudio"), at("downloads")],
      ],
    },
  },
};
const sizes = {
  "flight-six": [1280, 720],
  "flight-together": [1280, 720],
  "plates-learning": [960, 540],
  "one-model-several-vehicles/relative-speed": [960, 540],
  "cloudbreak-3v3": [960, 540],
  "cloudbreak-patrol": [960, 540],
  "cloudbreak-1v1": [960, 540],
  "cloudbreak-pilot": [960, 540],
  "cloudbreak-copilot": [960, 540],
  "cloudbreak-network": [1076, 604],
  "scratch-pong": [800, 450],
  "studio-curriculum": [1120, 630],
  "studio-demo": [1120, 630],
  "studio-evaluation": [1120, 630],
  "studio-network": [1076, 604],
  "studio-new": [1110, 624],
  "studio-play": [1120, 630],
  "studio-settings": [1120, 630],
  "studio-task": [1120, 630],
  "studio-timemachine": [1120, 630],
  "studio-train": [1120, 630],
  "studio-xray": [1120, 660],
};
if (typeof showroom === "function") Object.assign(pages, showroom(t, at));
const page = pages[document.body.dataset.tour];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function node(parent, tag, text = "", cls = "") {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  parent.append(e);
  return e;
}
function link(parent, [label, href], cls) {
  const a = node(parent, "a", label, cls);
  a.href = href;
  return a;
}
// A film plays while it is on the screen, unless the reader stopped it.
const stopped = new WeakSet();
const watcher = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target.firstChild;
      if (!isIntersecting) video.pause();
      else if (!stopped.has(video)) video.play().catch(() => {});
    }
  },
  { threshold: 0.35 },
);
// On a phone, a film of the editor follows what matters: [from this second, centre x, centre y, zoom].
const focus = {
  "studio-new": [
    [0, 0.5, 0.5, 1],
    [2, 0.42, 0.38, 1.35],
    [26, 0.5, 0.45, 1.2],
  ],
  "studio-task": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.57, 0.35, 1.3],
    [12, 0.5, 0.5, 1.9],
    [24.5, 0.57, 0.35, 1.3],
  ],
  "studio-curriculum": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.57, 0.35, 1.3],
    [10, 0.5, 0.5, 1.8],
    [12.5, 0.57, 0.35, 1.3],
    [20, 0.55, 0.5, 1.1],
    [26, 0.57, 0.35, 1.3],
  ],
  "studio-settings": [
    [0, 0.42, 0.4, 1.5],
    [8, 0.7, 0.35, 1.6],
    [16.5, 0.6, 0.5, 1.2],
  ],
  "studio-train": [
    [0, 0.5, 0.4, 1.2],
    [2, 0.6, 0.5, 1.2],
    [16, 0.57, 0.35, 1.3],
  ],
  "studio-evaluation": [
    [0, 0.4, 0.5, 1.3],
    [2, 0.57, 0.4, 1.3],
  ],
  "studio-play": [
    [0, 0.4, 0.4, 1.3],
    [1.6, 0.5, 0.5, 1],
  ],
  "studio-timemachine": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.57, 0.35, 1.3],
    [16.5, 0.7, 0.7, 1.5],
    [24, 0.57, 0.4, 1.3],
    [28, 0.7, 0.7, 1.5],
  ],
  "studio-xray": [
    [0, 0.35, 0.5, 1.4],
    [1.8, 0.8, 0.4, 2.1],
  ],
  "studio-demo": [
    [0, 0.5, 0.45, 1.3],
    [1.7, 0.78, 0.55, 1.6],
  ],
};
Object.assign(focus, {
  "studio/new-project": [
    [0, 0.5, 0.5, 1],
    [2, 0.42, 0.38, 1.35],
    [26, 0.5, 0.45, 1.2],
  ],
  "from-scratch/train": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.57, 0.4, 1.3],
  ],
  "debug/check": [
    [0, 0.4, 0.5, 1.3],
    [2, 0.57, 0.35, 1.3],
    [4, 0.5, 0.5, 1.9],
  ],
  "debug/watch": [
    [0, 0.4, 0.5, 1.3],
    [2, 0.57, 0.35, 1.3],
    [8, 0.65, 0.65, 1.5],
  ],
  "debug/forget": [
    [0, 0.57, 0.35, 1.3],
    [2.2, 0.7, 0.3, 1.5],
    [6.5, 0.57, 0.4, 1.3],
    [13.5, 0.45, 0.7, 1.5],
  ],
  "debug/team": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.7, 0.5, 1.5],
    [16.5, 0.5, 0.5, 1.1],
    [31, 0.57, 0.4, 1.2],
    [36, 0.57, 0.6, 1.3],
  ],
  "computers/add": [
    [0, 0.84, 0.25, 1.9],
    [3.5, 0.4, 0.35, 1.5],
    [14.5, 0.84, 0.25, 1.9],
    [19.5, 0.4, 0.3, 1.5],
  ],
  "computers/train": [
    [0, 0.4, 0.3, 1.4],
  ],
  "computers/tune": [
    [0, 0.4, 0.4, 1.5],
  ],
  "computers/unplug": [
    [0, 0.84, 0.3, 1.9],
    [4, 0.35, 0.3, 1.4],
    [9.5, 0.84, 0.35, 1.9],
    [19, 0.35, 0.3, 1.4],
  ],
  "debug/self-play": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.7, 0.5, 1.5],
    [8.5, 0.57, 0.5, 1.2],
    [14, 0.7, 0.5, 1.5],
    [18, 0.57, 0.35, 1.3],
  ],
  "debug/curriculum": [
    [0, 0.4, 0.4, 1.3],
    [2, 0.57, 0.35, 1.3],
    [10, 0.5, 0.5, 1.8],
    [12.5, 0.57, 0.35, 1.3],
    [20, 0.55, 0.5, 1.1],
    [26, 0.57, 0.35, 1.3],
  ],
  "debug/export": [
    [0, 0.4, 0.4, 1.3],
    [2.2, 0.57, 0.35, 1.3],
    [4, 0.75, 0.3, 1.6],
    [6, 0.5, 0.5, 1.5],
  ],
  "debug/onnx": [
    [0, 0.4, 0.4, 1.3],
    [2.2, 0.57, 0.35, 1.3],
    [4, 0.75, 0.3, 1.6],
    [6, 0.5, 0.5, 1.7],
  ],
});
const phone = matchMedia("(max-width: 700px)");
function follow(video, steps) {
  const draw = () => {
    let [, x, y, zoom] = steps.findLast(([from]) => from <= video.currentTime);
    if (!phone.matches) zoom = 1;
    const shift = (c) =>
      Math.min(0, Math.max(1 - zoom, 0.5 - c * zoom)) * 100 + "%";
    video.style.transform = `translate(${shift(x)}, ${shift(y)}) scale(${zoom})`;
  };
  video.addEventListener("timeupdate", draw);
  phone.addEventListener("change", draw);
  draw();
}
function film(parent, name, title) {
  const box = node(parent, "div", "", "film");
  const video = node(node(box, "div", "", "view"), "video");
  if (focus[name]) follow(video, focus[name]);
  // The films of a guide are in manual/images, in one format.
  const own = name.includes("/");
  const place = (own ? "manual/images/" : "tour/") + name;
  [video.width, video.height] = sizes[name] || [1200, 674];
  video.muted = video.loop = video.playsInline = true;
  video.preload = "none";
  video.poster = place + ".jpg";
  video.setAttribute("aria-label", title);
  for (const type of own ? ["mp4"] : ["webm", "mp4"]) {
    const source = node(video, "source");
    source.src = place + "." + type;
    source.type = "video/" + type;
  }
  const keys = node(box, "div", "", "keys");
  const toggle = node(keys, "button");
  const draw = () => {
    toggle.textContent = video.paused ? "▶" : "❚❚";
    toggle.setAttribute(
      "aria-label",
      (video.paused ? t("Lire", "Play") : t("Mettre en pause", "Pause")) +
        " · " +
        title,
    );
  };
  toggle.onclick = () => {
    if (video.paused) {
      stopped.delete(video);
      video.play().catch(() => {});
    } else {
      stopped.add(video);
      video.pause();
    }
  };
  video.onplay = video.onpause = draw;
  draw();
  const large = node(keys, "button", "⤢");
  large.setAttribute(
    "aria-label",
    t("Plein écran", "Full screen") + " · " + title,
  );
  large.onclick = () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  };
  if (calm) stopped.add(video);
  watcher.observe(video.parentNode); // The frame: a zoomed film is partly cut.
}
const main = document.querySelector("main");
main.replaceChildren();
const [project, method] = page.eyebrow?.split(" · ") || [];
if (project) {
  // An advanced demonstration is one of the examples.
  const path = node(main, "nav", "", "path");
  path.setAttribute("aria-label", t("Fil d’Ariane", "Breadcrumb"));
  link(path, [t("Accueil", "Home"), at("index")]);
  link(path, [t("Exemples", "Examples"), at("example")]);
  node(path, "span", project).setAttribute("aria-current", "page");
}
node(main, "h1", page.title);
node(main, "p", page.intro, "intro");
if (method) node(main, "small", method);
page.live?.(main);
if (page.step) {
  Journey.list(main);
  for (const [question, label, href] of page.aside)
    link(node(main, "p", question + " ", "either"), [label, href]);
}
// A page whose steps do not fit on a phone names its groups: there, they replace the bar as a short numbered list.
const groups =
  page.parts.some((part) => part.group) && node(main, "ol", "", "journey groups");
const hop = node(main, "nav", "", "hop");
hop.hidden = Boolean(page.step);
hop.setAttribute("aria-label", t("Sur cette page", "On this page"));
let number = 0;
for (const part of page.parts) {
  const section = node(main, "section", "", "part");
  if (part.id) {
    section.id = part.id;
    link(hop, [part.name || part.title, "#" + part.id]);
  }
  if (part.group) {
    section.id = part.group;
    node(link(node(groups, "li"), ["", "#" + part.group]), "strong", part.title);
  }
  if (page.step) Journey.label(section, page.step);
  node(section, "h2", part.title);
  if (part.intro) node(section, "p", part.intro, "intro");
  if (part.notes) {
    const grid = node(section, "div", "", "notes");
    for (const [title, text] of part.notes) {
      const note = node(grid, "div");
      node(note, "h3", title);
      node(note, "p", text);
    }
  }
  if (part.steps) {
    const list = node(section, "ol", "", "recipe");
    for (const [title, text] of part.steps) {
      const step = node(list, "li");
      node(step, "h3", title);
      node(step, "p", text);
    }
  }
  for (const scene of part.scenes || []) {
    const row = node(section, "div", "", "scene");
    row.id = scene.id;
    const words = node(row, "div");
    if (!page.step) node(words, "b", String(++number));
    node(words, "h3", scene.title);
    node(words, "p", scene.text);
    if (scene.list) {
      const list = node(words, "ul");
      for (const item of scene.list) node(list, "li", item);
    }
    if (scene.link)
      link(node(words, "div", "", "actions"), scene.link, "outline");
    film(row, scene.film, scene.title);
    // The picture has figures down to its edge: the buttons go below it.
    if (scene.below || (scene.film.includes("/") && phone.matches)) row.querySelector(".film").classList.add("below");
    if (!part.id) link(hop, [scene.title, "#" + scene.id]);
  }
  for (const [id, title, text] of part.networks || []) {
    node(section, "h3", title, "sub");
    node(section, "p", text, "intro");
    networkFilm(section, id);
  }
  for (const [id, title] of part.curves || []) {
    node(section, "h3", title, "sub");
    trainingCurve(section, id);
  }
}
if (page.step) Journey.next(main, page.step);
else {
  const next = node(main, "section", "", "next");
  node(next, "h2", page.next.title);
  node(next, "p", page.next.text);
  const actions = node(next, "div", "", "actions");
  page.next.links.forEach((l, i) => link(actions, l, i ? "outline" : "cta"));
}
if (location.hash)
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
