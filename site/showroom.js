"use strict";
// The advanced demonstrations. Every number was measured on games kept out of the training.
const showroom = (t, at) => ({
  booster: {
    title: t("Rattraper un booster en plein vol", "Catching a booster in mid-air"),
    eyebrow: "Booster · PPO",
    intro: t(
      "Un booster de fusée tombe à l’horizontale depuis 900 mètres, se redresse, freine et s’arrête entre les bras d’une tour. Un seul réseau de neurones pilote tout le vol. Son entraînement a duré moins de 20 secondes.",
      "A rocket booster falls on its side from 900 metres, turns upright, brakes and stops between the arms of a tower. A single neural network controls the whole flight. Its training took less than 20 seconds.",
    ),
    live: (parent) => boosterDemo(parent),
    parts: [
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Comment l’IA a appris", "How the AI learned"),
        notes: [
          [
            t("Observations", "Observations"),
            t(
              "L’IA reçoit 8 nombres : la position, la vitesse, l’inclinaison, la poussée et le carburant du booster. Le vent ne lui est pas communiqué, elle doit donc réagir à ses effets.",
              "The AI receives 8 numbers: the position, speed, tilt, thrust and fuel of the booster. It is not told about the wind, so it has to react to its effects.",
            ),
          ],
          [
            t("Actions", "Actions"),
            t(
              "Cinq fois par seconde, elle choisit la puissance du moteur (coupé, à moitié ou à fond) et le sens de rotation.",
              "Five times a second, it chooses the engine power (off, half or full) and the direction of rotation.",
            ),
          ],
          [
            t("Récompense", "Reward"),
            t(
              "Elle gagne 8 points quand les bras rattrapent le booster. Sinon, elle perd d’autant plus de points que le choc est violent. De petites récompenses l’aident pendant l’approche.",
              "It earns 8 points when the arms catch the booster. Otherwise, the harder the impact, the more points it loses. Small rewards help it during the approach.",
            ),
          ],
          [
            t("Étapes de l’entraînement", "Training stages"),
            t(
              "L’IA apprend d’abord les derniers mètres, puis à se redresser, puis à se retourner, et enfin la chute complète. Les premiers exercices reviennent régulièrement.",
              "The AI first learns the last metres, then how to straighten up, then how to flip, and finally the complete fall. The first exercises come back regularly.",
            ),
          ],
        ],
        curves: [
          [
            "booster",
            t(
              "Les progrès de l’IA en 18 secondes d’entraînement",
              "Progress over 18 seconds of training",
            ),
          ],
        ],
        networks: [
          [
            "booster",
            t(
              "Le réseau de neurones, construit dans Studio",
              "The neural network, built in Studio",
            ),
            t(
              "Cette vidéo montre la construction du réseau utilisé dans la démo. Touchez une étape de la liste pour voir le moment correspondant.",
              "This video shows how the network used in the demo is built. Pick a step in the list to see the matching moment.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Refaire ce projet", "Build this project"),
        title: t("Refaire ce projet sur votre ordinateur", "Build this project on your computer"),
        intro: t(
          "Le jeu est fourni. Vous construisez le réseau, vous l’entraînez, puis vous obtenez la même IA sur votre ordinateur.",
          "The game is included. You build the network, train it, and get the same AI on your computer.",
        ),
        steps: [
          [
            t("Découvrir le jeu", "Explore the game"),
            t(
              "Le tutoriel explique la classe C++ qui simule la gravité, le moteur et l’air, et qui calcule la récompense.",
              "The tutorial explains the C++ class that simulates gravity, the engine and the air, and computes the reward.",
            ),
          ],
          [
            t("Construire le réseau", "Build the network"),
            t(
              "Vous placez six blocs dans Studio et vous les reliez à la souris.",
              "You place six blocks in Studio and connect them with the mouse.",
            ),
          ],
          [
            t("Lancer l’entraînement", "Start training"),
            t(
              "Cliquez sur « Train ». Le Viewer montre ensuite chaque vol en 3D.",
              "Click “Train”. The Viewer then shows each flight in 3D.",
            ),
          ],
          [
            t("Exporter l’IA", "Export the AI"),
            t(
              "Vous obtenez un fichier C, le même que celui qui pilote le booster sur cette page.",
              "You get a C file, the same one that flies the booster on this page.",
            ),
          ],
        ],
      },
    ],
    next: {
      title: t("Commencer", "Get started"),
      text: t(
        "Cette démo est un jeu. Sa physique est simplifiée et elle ne reproduit pas un véhicule réel.",
        "This demo is a game. Its physics is simplified and it does not reproduce a real vehicle.",
      ),
      links: [
        [
          t("Suivre le tutoriel", "Follow the tutorial"),
          at("manual", "&page=tutorials/catch-a-booster"),
        ],
        [
          t("Télécharger PPOStudio", "Download PPOStudio"),
          at("downloads"),
        ],
        [t("Le fichier C de l’IA", "The C file of the AI"), "play/booster-best.h"],
      ],
    },
  },
  flight: {
    title: t("Une IA qui apprend à atterrir", "An AI that learns to land"),
    eyebrow: "FlightControl3D · PPO",
    intro: t(
      "Dans ce jeu, un réseau de neurones contrôle le manche, les pédales, les gaz, les freins et le train d’atterrissage. Aucune règle d’atterrissage n’est programmée : l’IA apprend par essais et erreurs.",
      "In this game, a neural network controls the stick, the pedals, the throttle, the brakes and the landing gear. No landing rule is programmed: the AI learns by trial and error.",
    ),
    parts: [
      {
        id: "demo",
        name: t("Démo", "Demo"),
        title: t("Vidéos de vol", "Flight videos"),
        scenes: [
          {
            id: "landing",
            title: t("De l’approche à l’arrêt complet", "From the approach to a full stop"),
            text: t(
              "L’atterrissage est réussi quand l’avion est immobile sur la piste.",
              "The landing succeeds when the aircraft stands still on the runway.",
            ),
            list: [
              t(
                "La position et la direction de la piste changent à chaque partie.",
                "The position and direction of the runway change in every game.",
              ),
              t(
                "L’IA réussit aussi à partir de positions qu’elle n’avait jamais vues.",
                "The AI also succeeds from positions it had never seen.",
              ),
            ],
            link: [
              t(
                "Voir la construction du réseau",
                "See how the network is built",
              ),
              at("example", "&game=flight#build"),
            ],
            film: "flight-landing",
          },
          {
            id: "deck",
            title: t("L’atterrissage sur un pont en mouvement", "Landing on a moving deck"),
            text: t(
              "Ici, la piste avance et bouge avec la houle. C’est l’épreuve la plus difficile : l’IA réussit 4 essais sur 7.",
              "Here the runway moves forward and heaves with the swell. This is the hardest test: the AI succeeds in 4 attempts out of 7.",
            ),
            film: "flight-deck",
          },
        ],
      },
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Comment l’IA apprend", "How the AI learns"),
        networks: [
          [
            "flight",
            t(
              "Construire le réseau dans Studio",
              "Build the network in Studio",
            ),
            t(
              "Cette vidéo montre la construction du réseau utilisé dans la démo. Touchez une étape de la liste pour voir le moment correspondant.",
              "This video shows how the network used in the demo is built. Pick a step in the list to see the matching moment.",
            ),
          ],
        ],
        curves: [
          [
            "flight",
            t(
              "Treize niveaux franchis en une heure",
              "Thirteen levels passed in one hour",
            ),
          ],
        ],
        notes: [
          [
            t("Observations", "Observations"),
            t(
              "L’IA reçoit 35 nombres compris entre −1 et 1 : la position de l’avion par rapport à la piste, sa vitesse, son inclinaison et la direction à suivre.",
              "The AI receives 35 numbers between −1 and 1: the position of the aircraft relative to the runway, its speed, its tilt and the direction to follow.",
            ),
          ],
          [
            t("Actions", "Actions"),
            t(
              "Dix fois par seconde, elle règle six commandes. Un réseau pas encore entraîné donne des valeurs proches de zéro, qui font déjà descendre l’avion doucement vers la piste.",
              "Ten times a second, it sets six controls. An untrained network gives values close to zero, which already make the aircraft descend gently towards the runway.",
            ),
          ],
          [
            t("Récompense", "Reward"),
            t(
              "L’IA gagne 10 points quand l’avion s’arrête, et jusqu’à 5 de plus si le contact est doux. Un accident lui en retire 5. De petites récompenses l’aident pendant l’approche.",
              "The AI earns 10 points when the aircraft stops, and up to 5 more for a soft touchdown. A crash removes 5. Small rewards help it during the approach.",
            ),
          ],
          [
            t("Étapes de l’entraînement", "Training stages"),
            t(
              "L’entraînement compte 13 niveaux, d’une courte ligne droite à des circuits complets. L’IA change de niveau après 28 atterrissages réussis sur 30.",
              "Training has 13 levels, from a short straight line to full circuits. The AI moves to the next level after 28 successful landings out of 30.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Appliquer cette méthode à votre projet", "Apply this method to your project"),
        steps: [
          [
            t("Définissez clairement la réussite", "Define success clearly"),
            t(
              "Récompensez l’arrêt complet, et non le passage au-dessus de la piste. Sinon, l’IA apprend à survoler la piste rapidement sans se poser.",
              "Reward the full stop, not the flight over the runway. Otherwise, the AI learns to fly over the runway quickly without landing.",
            ),
          ],
          [
            t("Mesurez les distances depuis l’objectif", "Measure distances from the goal"),
            t(
              "Donnez les distances par rapport à la piste plutôt que des coordonnées absolues. L’IA pourra ainsi réutiliser partout ce qu’elle a appris.",
              "Give distances relative to the runway rather than absolute coordinates. The AI can then reuse what it has learned everywhere.",
            ),
          ],
          [
            t("Guidez l’IA avec de petites récompenses", "Guide the AI with small rewards"),
            t(
              "Donnez des points quand l’avion se rapproche et retirez-en autant quand il s’éloigne. Tourner en rond ne lui rapportera rien.",
              "Give points when the aircraft gets closer and take away as many when it moves away. Flying in circles will earn nothing.",
            ),
          ],
          [
            t("Commencez près de l’objectif", "Start close to the goal"),
            t(
              "Dans « Curriculum », le premier niveau commence tout près de l’objectif et les suivants s’en éloignent. Les anciens niveaux continuent de revenir pendant l’entraînement.",
              "In “Curriculum”, the first level starts very close to the goal and the next ones move away from it. Earlier levels keep coming back during training.",
            ),
          ],
          [
            t("Évaluez l’IA sur des départs nouveaux", "Evaluate the AI on new starting positions"),
            t(
              "Dans « Evaluation », réservez une série de départs qui ne sert jamais à l’entraînement.",
              "In “Evaluation”, set aside a series of starting positions that is never used for training.",
            ),
          ],
        ],
      },
    ],
    next: {
      title: t("Commencer par un exemple plus simple", "Start with a simpler example"),
      text: t(
        "Lander reprend la même idée en plus simple : un vaisseau doit freiner avant de toucher le sol.",
        "Lander uses the same idea in a simpler form: a ship must brake before it touches the ground.",
      ),
      links: [
        [t("Ouvrir Lander", "Open Lander"), at("example", "&game=lander")],
        [t("Découvrir Cloudbreak", "Discover Cloudbreak"), at("cloudbreak")],
      ],
    },
  },
  cloudbreak: {
    title: t("Une équipe d’avions coordonnée par l’IA", "A team of aircraft coordinated by AI"),
    eyebrow: "Cloudbreak · PPO + MAPPO",
    intro: t(
      "Dans ce jeu d’arcade en 3D, deux réseaux de neurones contrôlent chaque avion bleu : le copilote décide où aller et le pilote manie les commandes.",
      "In this 3D arcade game, two neural networks control each blue aircraft: the copilot decides where to go and the pilot works the controls.",
    ),
    parts: [
      {
        id: "demo",
        name: t("Démo", "Demo"),
        title: t("Vidéos du jeu", "Game videos"),
        scenes: [
          {
            id: "pilot",
            title: t("Le pilote suit les consignes", "The pilot follows commands"),
            text: t(
              "Le pilote reçoit cinq consignes successives : un cap, une pente et une vitesse. Il ajuste ses commandes dix fois par seconde pour les respecter.",
              "The pilot receives five commands in a row: a heading, a climb and a speed. It adjusts its controls ten times a second to follow them.",
            ),
            list: [
              t(
                "Les valeurs demandées s’affichent en orange, à côté de celles de l’avion.",
                "The values asked for are shown in orange, beside those of the aircraft.",
              ),
            ],
            link: [
              t(
                "Voir la construction du réseau",
                "See how the network is built",
              ),
              at("example", "&game=pilot#build"),
            ],
            film: "cloudbreak-pilot",
            below: true,
          },
          {
            id: "copilot",
            title: t("Le copilote dirige l’équipe", "The copilot leads the team"),
            text: t(
              "L’équipe suit son circuit, le quitte pour affronter trois avions rouges, puis y revient. Personne n’a programmé ces changements : c’est le copilote qui les décide.",
              "The team flies its circuit, leaves it to face three red aircraft, then comes back. Nobody programmed these changes: the copilot decides them.",
            ),
            list: [
              t(
                "La vidéo montre une partie choisie parmi 30, redessinée en 3D et accélérée. Les avions sont agrandis pour rester visibles.",
                "The video shows one game chosen among 30, redrawn in 3D and sped up. The aircraft are enlarged so that they stay visible.",
              ),
              t(
                "Dans le jeu, la partie s’arrête à la victoire. Elle a été prolongée pour filmer le retour, que l’IA n’a pas appris : elle retrouve son circuit, mais vole plus haut que prévu.",
                "In the game, a win ends the game. It was extended to film the return, which the AI was not trained for: it finds its circuit again, but flies higher than intended.",
              ),
            ],
            film: "cloudbreak-copilot",
            below: true,
          },
          {
            id: "team",
            title: t("Trois contre trois", "Three against three"),
            text: t(
              "Les avions bleus ont appris à quitter leur circuit pour affronter les avions rouges, qui suivent des règles programmées.",
              "The blue aircraft learned to leave their circuit and face the red aircraft, which follow programmed rules.",
            ),
            list: [
              t(
                "La vidéo montre une vraie partie, redessinée en 3D et accélérée. Les avions sont agrandis pour rester visibles.",
                "The video shows a real game, redrawn in 3D and sped up. The aircraft are enlarged so that they stay visible.",
              ),
            ],
            film: "cloudbreak-3v3",
          },
          {
            id: "patrol",
            title: t("Le vol en formation", "Flying in formation"),
            text: t(
              "Un avion de tête suit le circuit et ses deux équipiers restent derrière lui. L’équipe réussit les 100 tours de test.",
              "A lead aircraft follows the circuit and its two wingmen stay behind it. The team completes all 100 test laps.",
            ),
            film: "cloudbreak-patrol",
          },
          {
            id: "duel",
            title: t("Le combat à un contre un", "One against one"),
            text: t(
              "C’est la situation la plus difficile : l’IA gagne 75 parties sur 100. À deux avions contre un, elle en gagne 96.",
              "This is the hardest situation: the AI wins 75 games out of 100. With two aircraft against one, it wins 96.",
            ),
            film: "cloudbreak-1v1",
          },
        ],
      },
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Le copilote décide, le pilote exécute", "The copilot decides, the pilot executes"),
        networks: [
          [
            "pilot",
            t(
              "Construire le réseau du pilote dans Studio",
              "Build the pilot network in Studio",
            ),
            t(
              "Cette vidéo montre la construction du réseau utilisé dans la démo. Touchez une étape de la liste pour voir le moment correspondant.",
              "This video shows how the network used in the demo is built. Pick a step in the list to see the matching moment.",
            ),
          ],
          [
            "copilot",
            t(
              "Construire le réseau du copilote dans Studio",
              "Build the copilot network in Studio",
            ),
            t(
              "Ce réseau est plus grand, mais il se construit de la même façon, avec des entrées et des blocs reliés entre eux.",
              "This network is larger, but it is built the same way, with inputs and connected blocks.",
            ),
          ],
        ],
        curves: [
          ["pilot", t("L’entraînement du pilote", "Training the pilot")],
          [
            "copilot",
            t("L’entraînement du copilote", "Training the copilot"),
          ],
        ],
        notes: [
          [
            t("Pourquoi deux réseaux ?", "Why two networks?"),
            t(
              "Avec un seul réseau, il serait difficile de savoir si une erreur vient de la décision ou du pilotage. Deux réseaux peuvent être entraînés et testés séparément.",
              "With a single network, it would be hard to know whether a mistake comes from the decision or from the flying. Two networks can be trained and tested separately.",
            ),
          ],
          [
            t("Le même réseau pour toute l’équipe", "The same network for the whole team"),
            t(
              "Tous les avions bleus utilisent le même réseau, chacun avec ses propres observations. Cette méthode, appelée MAPPO, profite de l’expérience de tous les avions.",
              "All blue aircraft use the same network, each with its own observations. This method, called MAPPO, benefits from the experience of every aircraft.",
            ),
          ],
          [
            t("Un second réseau pour l’évaluation", "A second network for evaluation"),
            t(
              "Pendant l’entraînement, un second réseau observe toute l’équipe et évalue chaque action. Il n’est plus utilisé une fois l’entraînement terminé.",
              "During training, a second network observes the whole team and evaluates each action. It is no longer used once training is over.",
            ),
          ],
          [
            t("Réviser les niveaux précédents", "Reviewing earlier levels"),
            t(
              "Au dernier niveau, près des trois quarts de l’entraînement reprennent les niveaux précédents. Sans cette révision, l’IA oublie ce qu’elle a appris au début.",
              "At the last level, almost three quarters of the training goes back to earlier levels. Without this review, the AI forgets what it learned at the beginning.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Appliquer cette méthode à votre projet", "Apply this method to your project"),
        steps: [
          [
            t("Entraînez d’abord le pilote", "Train the pilot first"),
            t(
              "Dans un premier projet PPO, un seul agent apprend à suivre une consigne simple. Quand il y parvient, ne modifiez plus son réseau.",
              "In a first PPO project, a single agent learns to follow a simple command. Once it succeeds, stop changing its network.",
            ),
          ],
          [
            t("Ajoutez le copilote", "Add the copilot"),
            t(
              "Créez un second projet, en équipe, dont les actions deviennent les consignes du premier.",
              "Create a second project, for a team, whose actions become the commands of the first.",
            ),
          ],
          [
            t("Augmentez la difficulté petit à petit", "Increase the difficulty step by step"),
            t(
              "Commencez avec un agent seul, puis ajoutez une cible facile, un deuxième agent et un troisième. Si la cible est hors de portée dès le départ, l’IA n’apprend rien.",
              "Start with a single agent, then add an easy target, a second agent and a third. If the target is out of reach from the start, the AI learns nothing.",
            ),
          ],
          [
            t("Reprenez régulièrement les anciens niveaux", "Go back to earlier levels regularly"),
            t(
              "Alternez souvent entre les niveaux. Dans cette démo, le changement a lieu toutes les 2 mises à jour.",
              "Switch between levels often. In this demo, the change happens every 2 updates.",
            ),
          ],
        ],
        scenes: [
          {
            id: "network",
            title: t("Construisez un réseau plus grand", "Build a larger network"),
            text: t(
              "Le copilote compte 30 blocs. Ses différentes branches se rejoignent dans « features », avant les blocs de décision.",
              "The copilot has 30 blocks. Its branches meet in “features”, before the decision blocks.",
            ),
            link: [
              t("Voir la construction bloc par bloc", "See it built block by block"),
              at("example", "&game=copilot#build"),
            ],
            film: "cloudbreak-network",
          },
        ],
      },
    ],
    next: {
      title: t(
        "Commencer par une équipe plus petite",
        "Start with a smaller team",
      ),
      text: t(
        "Starteam reprend la même idée en plus simple : deux robots doivent coopérer pour franchir une porte et atteindre une étoile.",
        "Starteam uses the same idea in a simpler form: two robots must cooperate to go through a door and reach a star.",
      ),
      links: [
        [
          t("Suivre le tutoriel Starteam", "Follow the Starteam tutorial"),
          at("learn", "#lesson/starteam"),
        ],
        [t("Découvrir FlightControl3D", "Discover FlightControl3D"), at("flight")],
      ],
    },
  },
});
