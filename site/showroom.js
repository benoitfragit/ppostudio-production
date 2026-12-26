"use strict";
// The advanced demonstrations. Every number was measured on games kept out of the training.
const showroom = (t, at) => ({
  flight: {
    title: t("Apprendre à atterrir", "Learning to land"),
    eyebrow: "FlightControl3D · PPO",
    intro: t(
      "Un jeu où un réseau de neurones tient le manche, les pédales, les gaz, les freins et le train. Aucune règle d’atterrissage n’est écrite : il apprend par essais et erreurs.",
      "A game where a neural network holds the stick, the pedals, the throttle, the brakes and the gear lever. No landing rule is written: it learns by trial and error.",
    ),
    parts: [
      {
        id: "demo",
        name: t("Démo", "Demo"),
        title: t("Regardez-le voler", "Watch it fly"),
        scenes: [
          {
            id: "landing",
            title: t("De l’approche à l’arrêt", "From approach to stop"),
            text: t(
              "La partie est gagnée quand l’avion est posé et immobile sur la piste.",
              "The game is won when the aircraft is down and stands still on the runway.",
            ),
            list: [
              t(
                "La piste change de place et de direction à chaque partie.",
                "The runway changes place and direction in every game.",
              ),
              t(
                "Il réussit aussi sur des départs qu’il n’a jamais vus.",
                "It also succeeds on starts it had never seen.",
              ),
            ],
            link: [
              t(
                "Voir son réseau construit dans Studio →",
                "See its network built in Studio →",
              ),
              at("example", "&game=flight#build"),
            ],
            film: "flight-landing",
          },
          {
            id: "deck",
            title: t("Sur un pont qui bouge", "On a moving deck"),
            text: t(
              "Ici la piste avance et monte avec la houle. C’est l’épreuve la plus difficile pour lui : 4 départs réussis sur 7.",
              "Here the runway advances and heaves with the swell. It is its hardest test: 4 starts won out of 7.",
            ),
            film: "flight-deck",
          },
        ],
      },
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Comment il apprend", "How it learns"),
        networks: [
          [
            "flight",
            t(
              "Construisez son réseau dans Studio",
              "Build its network in Studio",
            ),
            t(
              "Le vrai réseau de la démo, dessiné à la souris. Touchez une étape pour aller à ce moment du film.",
              "The real network of the demo, drawn with the mouse. Pick a step to go to that moment of the film.",
            ),
          ],
        ],
        curves: [
          [
            "flight",
            t(
              "Treize exercices réussis en une heure",
              "Thirteen exercises passed in one hour",
            ),
          ],
        ],
        notes: [
          [
            t("Ce qu’il voit", "What it sees"),
            t(
              "35 nombres entre −1 et 1 : sa position par rapport à la piste, sa vitesse, son inclinaison et la direction à suivre.",
              "35 numbers between −1 and 1: its position relative to the runway, its speed, its tilt and the direction to follow.",
            ),
          ],
          [
            t("Ce qu’il fait", "What it does"),
            t(
              "6 commandes, dix fois par seconde. Un réseau neuf, proche de zéro partout, descend déjà doucement vers la piste.",
              "6 controls, ten times a second. A new network, close to zero everywhere, already descends gently towards the runway.",
            ),
          ],
          [
            t("Ce qui rapporte", "What it earns"),
            t(
              "+10 pour l’arrêt, jusqu’à +5 pour un beau toucher, −5 pour un crash. De petits points le guident en chemin.",
              "+10 for the stop, up to +5 for a good touchdown, −5 for a crash. Small points guide it on the way.",
            ),
          ],
          [
            t("Comment il progresse", "How it progresses"),
            t(
              "13 niveaux, d’une courte ligne droite aux circuits complets. Il passe au suivant après 28 arrêts sur 30.",
              "13 levels, from a short straight line to full circuits. It moves on after 28 stops out of 30.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Refaites-le dans votre projet", "Do it in your own project"),
        steps: [
          [
            t("Écrivez une victoire claire", "Write a clear win"),
            t(
              "Récompensez l’arrêt complet, pas le passage au-dessus de la piste : sinon l’IA apprend à passer vite, sans se poser.",
              "Reward the full stop, not the flight over the runway: otherwise the AI learns to pass fast, without landing.",
            ),
          ],
          [
            t("Mesurez par rapport au but", "Measure from the goal"),
            t(
              "Donnez les distances depuis la piste, jamais des coordonnées absolues. Ce qui est appris vaut alors partout.",
              "Give distances from the runway, never absolute coordinates. What is learned then holds everywhere.",
            ),
          ],
          [
            t("Guidez sans tricher", "Guide without cheating"),
            t(
              "Donnez des points quand l’avion se rapproche, retirez-en autant quand il s’éloigne. Tourner en rond ne rapporte alors rien.",
              "Give points when the aircraft gets closer, take as many back when it moves away. Going in circles then earns nothing.",
            ),
          ],
          [
            t("Commencez près du but", "Start close to the goal"),
            t(
              "Dans « Curriculum », le premier niveau part tout près. Les suivants s’éloignent, et les anciens reviennent toujours.",
              "In “Curriculum”, the first level starts very close. The next ones move away, and the old ones always come back.",
            ),
          ],
          [
            t("Jugez sur des départs nouveaux", "Judge on new starts"),
            t(
              "Dans « Evaluation », gardez une série de départs qui ne sert jamais à l’entraînement.",
              "In “Evaluation”, keep a set of starts that never serves the training.",
            ),
          ],
        ],
      },
    ],
    next: {
      title: t("Faites vos premiers pas", "Take your first steps"),
      text: t(
        "Lander est la version courte de cette idée : un vaisseau qui freine avant de toucher le sol.",
        "Lander is the short version of this idea: a ship that slows down before it touches the ground.",
      ),
      links: [
        [t("Ouvrir Lander", "Open Lander"), at("example", "&game=lander")],
        [t("Voir Cloudbreak", "See Cloudbreak"), at("cloudbreak")],
      ],
    },
  },
  cloudbreak: {
    title: t("Une équipe dans le ciel", "A team in the sky"),
    eyebrow: "Cloudbreak · PPO + MAPPO",
    intro: t(
      "Un jeu d’arcade en 3D. Deux réseaux se partagent chaque avion bleu : le copilote décide où aller, le pilote tient les commandes.",
      "A 3D arcade game. Two networks share each blue aircraft: the copilot decides where to go, the pilot holds the controls.",
    ),
    parts: [
      {
        id: "demo",
        name: t("Démo", "Demo"),
        title: t("Regardez-les jouer", "Watch them play"),
        scenes: [
          {
            id: "team",
            title: t("Trois contre trois", "Three against three"),
            text: t(
              "Les Bleus ont appris seuls à quitter leur circuit et à affronter les Rouges, dont les règles sont écrites à la main.",
              "The Blues learned by themselves to leave their circuit and face the Reds, whose rules are written by hand.",
            ),
            list: [
              t(
                "Une vraie partie, redessinée en 3D et accélérée. Les avions sont agrandis pour rester visibles.",
                "A real game, drawn again in 3D and sped up. The aircraft are enlarged so that you can see them.",
              ),
            ],
            film: "cloudbreak-3v3",
          },
          {
            id: "patrol",
            title: t("En formation", "In formation"),
            text: t(
              "Un chef suit le circuit, ses deux équipiers restent derrière lui. 100 tours réussis sur 100.",
              "A leader follows the circuit, its two wingmen stay behind. 100 laps out of 100.",
            ),
            film: "cloudbreak-patrol",
          },
          {
            id: "duel",
            title: t("Seul face à un Rouge", "Alone against a Red"),
            text: t(
              "C’est le plus dur : 75 victoires sur 100. Avec un équipier, il en gagne 96.",
              "This is the hardest: 75 wins out of 100. With a wingman, it wins 96.",
            ),
            film: "cloudbreak-1v1",
          },
        ],
      },
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Une tête et des mains", "A head and hands"),
        networks: [
          [
            "pilot",
            t(
              "Construisez le réseau du pilote dans Studio",
              "Build the network of the pilot in Studio",
            ),
            t(
              "Le vrai réseau de la démo, dessiné à la souris. Touchez une étape pour aller à ce moment du film.",
              "The real network of the demo, drawn with the mouse. Pick a step to go to that moment of the film.",
            ),
          ],
          [
            "copilot",
            t(
              "Construisez le réseau du copilote dans Studio",
              "Build the network of the copilot in Studio",
            ),
            t(
              "Plus grand, mais avec la même méthode : des entrées, des blocs, des fils.",
              "Larger, but with the same method: inputs, blocks, wires.",
            ),
          ],
        ],
        curves: [
          ["pilot", t("L’entraînement du pilote", "The training of the pilot")],
          [
            "copilot",
            t("L’entraînement du copilote", "The training of the copilot"),
          ],
        ],
        scenes: [
          {
            id: "pilot",
            title: t("Le pilote exécute", "The pilot carries out"),
            text: t(
              "Les anneaux orange montrent le but reçu : un cap, une pente, une vitesse. Le pilote choisit ses commandes dix fois par seconde pour le tenir.",
              "The orange rings show the goal it receives: a heading, a climb, a speed. The pilot chooses its controls ten times a second to hold it.",
            ),
            link: [
              t(
                "Voir son réseau construit dans Studio →",
                "See its network built in Studio →",
              ),
              at("example", "&game=pilot#build"),
            ],
            film: "cloudbreak-pilot",
          },
        ],
        notes: [
          [
            t("Pourquoi deux réseaux ?", "Why two networks?"),
            t(
              "Avec un seul, impossible de savoir si le plan était mauvais ou le geste maladroit. Séparés, chacun s’entraîne et se teste à part.",
              "With only one, nobody could tell a bad plan from a clumsy move. Apart, each is trained and tested alone.",
            ),
          ],
          [
            t("Un cerveau pour toute l’équipe", "One brain for the whole team"),
            t(
              "Tous les Bleus utilisent le même réseau, chacun avec sa propre vue. C’est MAPPO : plus d’avions, plus d’expérience.",
              "All the Blues use the same network, each with its own view. This is MAPPO: more aircraft, more experience.",
            ),
          ],
          [
            t("Un entraîneur en tribune", "A coach in the stands"),
            t(
              "Pendant l’entraînement, un second réseau voit toute l’équipe et juge chaque action. Il ne sert plus pendant le jeu.",
              "During training, a second network sees the whole team and judges each action. It is not used while playing.",
            ),
          ],
          [
            t("Ne rien oublier", "Forget nothing"),
            t(
              "Au dernier niveau, près de trois quarts de l’entraînement rejouent les anciens. Sinon, les premiers acquis disparaissent.",
              "At the last level, almost three quarters of the training replay the old ones. Otherwise the first skills disappear.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Refaites-le dans votre projet", "Do it in your own project"),
        steps: [
          [
            t("Entraînez d’abord les mains", "Train the hands first"),
            t(
              "Un projet PPO où un seul agent apprend à suivre un but simple. Figez-le quand il réussit.",
              "A PPO project where one agent learns to follow a simple goal. Freeze it when it succeeds.",
            ),
          ],
          [
            t("Ajoutez la tête", "Add the head"),
            t(
              "Un second projet, en équipe, dont les actions sont les buts du premier.",
              "A second project, for a team, whose actions are the goals of the first.",
            ),
          ],
          [
            t("Une difficulté à la fois", "One difficulty at a time"),
            t(
              "Seul, puis face à une cible facile, puis à deux, puis à trois. Face à une cible hors d’atteinte, elle n’apprend rien.",
              "Alone, then with an easy target, then two, then three. Against a target out of reach, it learns nothing.",
            ),
          ],
          [
            t("Rejouez les anciens niveaux", "Replay the old levels"),
            t(
              "Alternez souvent et par petits tours : ici, toutes les 2 mises à jour.",
              "Switch often and in short turns: here, every 2 updates.",
            ),
          ],
        ],
        scenes: [
          {
            id: "network",
            title: t("Dessinez un grand réseau", "Draw a large network"),
            text: t(
              "Le copilote compte 30 blocs. Ici, les branches se rejoignent dans « features », puis viennent les décisions.",
              "The copilot has 30 blocks. Here the branches meet in “features”, then come the decisions.",
            ),
            link: [
              t("Le construire bloc par bloc →", "Build it block by block →"),
              at("example", "&game=copilot#build"),
            ],
            film: "cloudbreak-network",
          },
        ],
      },
    ],
    next: {
      title: t(
        "Faites vos premiers pas en équipe",
        "Take your first steps as a team",
      ),
      text: t(
        "Starteam reprend la même idée en petit : deux robots, une porte et une étoile.",
        "Starteam is the same idea, small: two robots, a door and a star.",
      ),
      links: [
        [
          t("Suivre Starteam", "Follow Starteam"),
          at("learn", "#lesson/starteam"),
        ],
        [t("Voir FlightControl3D", "See FlightControl3D"), at("flight")],
      ],
    },
  },
});
