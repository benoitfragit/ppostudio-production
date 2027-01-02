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
  plates: {
    title: t("Lire une plaque en une seule décision", "Reading a plate in a single decision"),
    eyebrow: "Plates · Imitation + PPO",
    intro: t(
      "L’IA reçoit une image et donne sept caractères d’un coup. Écrivez une plaque, inclinez-la ou gribouillez dessus avec le doigt : le réseau entraîné la relit aussitôt, dans votre navigateur.",
      "The AI receives a picture and gives seven characters at once. Write a plate, tilt it or scribble on it with your finger: the trained network reads it again at once, in your browser.",
    ),
    live: (parent) => platesDemo(parent),
    parts: [
      {
        id: "new",
        name: t("Ce que l’exemple apporte", "What the example brings"),
        title: t("Ce que cet exemple apporte", "What this example brings"),
        notes: [
          [
            t("Une image entière en entrée", "A whole picture as input"),
            t(
              "Dans les autres exemples, l’IA reçoit le plus souvent quelques nombres bien choisis. Ici, elle reçoit les 33 280 pixels de l’image et trouve seule où regarder : personne ne découpe les caractères.",
              "In the other examples, the AI mostly receives a few well-chosen numbers. Here it receives the 33,280 pixels of the picture and finds by itself where to look: nobody cuts out the characters.",
            ),
          ],
          [
            t("Sept réponses dans la même décision", "Seven answers in the same decision"),
            t(
              "Une seule décision contient trois lettres et quatre chiffres. Chaque caractère juste rapporte un septième de la récompense.",
              "A single decision holds three letters and four digits. Each correct character earns one seventh of the reward.",
            ),
          ],
          [
            t("Un professeur d’abord, l’expérience ensuite", "First a teacher, then experience"),
            t(
              "L’IA commence par copier 8 192 bonnes réponses : c’est l’imitation. Elle s’améliore ensuite avec PPO, en essayant ses propres réponses. Vous pouvez suivre la même méthode dès que vous avez des exemples à montrer.",
              "The AI first copies 8,192 right answers: this is imitation. It then improves with PPO, by trying its own answers. You can follow the same method as soon as you have examples to show.",
            ),
          ],
          [
            t("De grandes images sans carte graphique", "Large pictures without a graphics card"),
            t(
              "La version 2.12 entraîne les couches de convolution avec beaucoup moins de mémoire : 238 Mo au lieu de 627 pour cet exemple. L’entraînement complet dure une minute et demie sur un processeur ordinaire.",
              "Version 2.12 trains convolution layers with much less memory: 238 MB instead of 627 for this example. The complete training takes a minute and a half on an ordinary processor.",
            ),
          ],
        ],
      },
      {
        id: "how",
        name: t("Entraînement", "Training"),
        title: t("Pourquoi commencer par l’imitation", "Why start with imitation"),
        intro: t(
          "Avec PPO seul, l’IA doit deviner sept caractères au hasard avant de gagner des points : elle progresse, puis reste bloquée. Avec un professeur, elle lit presque tout en moins de deux minutes.",
          "With PPO alone, the AI must guess seven characters at random before it earns points: it improves, then stays stuck. With a teacher, it reads almost everything in less than two minutes.",
        ),
        curves: [["plates", t("Le même réseau, avec et sans professeur", "The same network, with and without a teacher")]],
        scenes: [
          {
            id: "learning",
            title: t("Les premières secondes de l’imitation", "The first seconds of imitation"),
            text: t(
              "Les mêmes plaques sont lues après chaque mise à jour. Les erreurs sont en orange.",
              "The same plates are read after each update. The mistakes are in orange.",
            ),
            list: [
              t(
                "Sur 4 096 plaques jamais vues, l’IA finale lit 99,7 % des caractères et 98 % des plaques entières.",
                "On 4,096 plates never seen before, the final AI reads 99.7% of the characters and 98% of whole plates.",
              ),
            ],
            film: "plates-learning",
            below: true,
          },
        ],
        networks: [
          [
            "plates",
            t("Construire le réseau dans Studio", "Build the network in Studio"),
            t(
              "Trois couches de convolution suffisent. Touchez une étape de la liste pour voir le moment correspondant.",
              "Three convolution layers are enough. Pick a step in the list to see the matching moment.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Refaire ce projet sur votre ordinateur", "Build this project on your computer"),
        intro: t(
          "L’exemple complet est fourni avec le SDK. Le tutoriel vous guide à chaque étape.",
          "The complete example comes with the SDK. The tutorial guides you at every step.",
        ),
        steps: [
          [
            t("Dessiner des plaques", "Draw plates"),
            t(
              "Un petit programme C++ dessine chaque plaque et garde la bonne réponse à part. Vous n’avez rien à télécharger.",
              "A small C++ program draws each plate and keeps the right answer aside. There is nothing to download.",
            ),
          ],
          [
            t("Montrer les bonnes réponses", "Show the right answers"),
            t(
              "Dans Studio, vous enregistrez le professeur, puis l’IA le copie.",
              "In Studio, you record the teacher, then the AI copies it.",
            ),
          ],
          [
            t("Améliorer la copie", "Improve the copy"),
            t(
              "Un clic sur « Improve the copy » passe à PPO, avec la copie comme point de départ.",
              "A click on “Improve the copy” switches to PPO, with the copy as the starting point.",
            ),
          ],
          [
            t("Essayer vos propres images", "Try your own pictures"),
            t(
              "Cette IA ne connaît que nos plaques dessinées. Le tutoriel explique ce qu’il faut changer pour de vraies photos.",
              "This AI only knows our drawn plates. The tutorial explains what to change for real photographs.",
            ),
          ],
        ],
      },
    ],
    next: {
      title: t("Commencer", "Get started"),
      text: t(
        "Les plaques de cette page sont dessinées par un programme. Aucune photo ni aucune plaque réelle n’a servi à l’entraînement.",
        "The plates on this page are drawn by a program. No photograph and no real plate was used in the training.",
      ),
      links: [
        [t("Suivre le tutoriel", "Follow the tutorial"), at("manual", "&page=tutorials/read-plates")],
        [t("Télécharger le SDK", "Download the SDK"), at("downloads", "&product=sdk")],
      ],
    },
  },
  flight: {
    title: t("Un seul modèle pour six avions", "One model for six aircraft"),
    eyebrow: "FlightControl3D · PPO",
    intro: t(
      "Dans ce jeu, le même réseau de neurones pose un Cessna à 34 m/s et un jet à 84 m/s. Il ne sait pas quel avion il pilote, et aucune règle d’atterrissage n’est programmée : il apprend par essais et erreurs, en 23 minutes.",
      "In this game, the same neural network lands a Cessna at 34 m/s and a jet at 84 m/s. It does not know which aircraft it flies, and no landing rule is programmed: it learns by trial and error, in 23 minutes.",
    ),
    parts: [
      {
        id: "demo",
        name: t("Démo", "Demo"),
        title: t("Six avions, le même réseau", "Six aircraft, the same network"),
        scenes: [
          {
            id: "six",
            title: t("De l’approche à l’arrêt complet", "From the approach to a full stop"),
            text: t(
              "Le film passe d’un avion à l’autre, et le réseau ne change jamais. L’atterrissage est réussi quand l’avion est immobile sur la piste.",
              "The film moves from one aircraft to the next, and the network never changes. The landing succeeds when the aircraft stands still on the runway.",
            ),
            list: [
              t(
                "Cessna 172, PC-7, T-37, T-6, OV-10 et A-4 : leurs vitesses d’approche vont de 34 à 84 m/s.",
                "Cessna 172, PC-7, T-37, T-6, OV-10 and A-4: their approach speeds go from 34 to 84 m/s.",
              ),
              t(
                "L’IA réussit 592 atterrissages sur 600, à partir de départs qu’elle n’avait jamais vus.",
                "The AI succeeds in 592 landings out of 600, from starting positions it had never seen.",
              ),
            ],
            link: [t("Voir la construction du réseau", "See how the network is built"), at("example", "&game=flight#build")],
            film: "flight-six",
            below: true,
          },
          {
            id: "together",
            title: t("Les six en même temps", "All six at once"),
            text: t(
              "Chaque avion a sa piste, son départ et sa vitesse. Le train descend, le nez se relève juste avant le contact, puis l’avion freine : tout cela vient du même modèle.",
              "Each aircraft has its runway, its start and its speed. The gear goes down, the nose rises just before the contact, then the aircraft brakes: all of this comes from the same model.",
            ),
            film: "flight-together",
            below: true,
          },
        ],
      },
      {
        id: "how",
        name: t("Explications", "How it works"),
        title: t("Comment un seul réseau pilote six avions", "How one network flies six aircraft"),
        scenes: [
          {
            id: "relative",
            title: t("La même vitesse, vue par l’avion", "The same speed, as the aircraft feels it"),
            text: t(
              "50 m/s, c’est rapide pour un Cessna et trop lent pour un A-4. Le bloc « Dynamic range » place donc la vitesse entre la plus lente et la plus rapide que l’avion peut tenir à cet instant : −1 pour la première, +1 pour la seconde.",
              "50 m/s is fast for a Cessna and too slow for an A-4. The “Dynamic range” block therefore places the speed between the slowest and the fastest the aircraft can hold at that moment: −1 for the first, +1 for the second.",
            ),
            list: [
              t(
                "À gauche, les vitesses en m/s sont toutes différentes. À droite, ce que reçoit le réseau se ressemble.",
                "On the left, the speeds in m/s are all different. On the right, what the network receives looks alike.",
              ),
            ],
            film: "one-model-several-vehicles/relative-speed",
            link: [t("Suivre le tutoriel", "Follow the tutorial"), at("manual", "&page=tutorials/one-model-several-vehicles")],
            below: true,
          },
        ],
        networks: [
          [
            "flight",
            t("Construire le réseau dans Studio", "Build the network in Studio"),
            t(
              "Cette vidéo montre la construction du réseau utilisé dans la démo. Touchez une étape de la liste pour voir le moment correspondant.",
              "This video shows how the network used in the demo is built. Pick a step in the list to see the matching moment.",
            ),
          ],
        ],
        curves: [["flight", t("Treize exercices franchis en 23 minutes", "Thirteen exercises passed in 23 minutes")]],
        notes: [
          [
            t("Observations", "Observations"),
            t(
              "L’IA reçoit la position de l’avion par rapport à la piste, son inclinaison, la direction à suivre, l’état du train et des commandes, et sa vitesse relative. Aucune de ces valeurs ne donne le nom de l’avion.",
              "The AI receives the position of the aircraft relative to the runway, its tilt, the direction to follow, the state of the gear and controls, and its relative speed. None of these values names the aircraft.",
            ),
          ],
          [
            t("Actions", "Actions"),
            t(
              "Dix fois par seconde, elle règle cinq commandes et décide de sortir le train. Zéro veut dire « garde les commandes d’une descente stable » : ce réglage de départ est propre à chaque avion.",
              "Ten times a second, it sets five controls and decides whether to lower the gear. Zero means “keep the controls of a steady descent”: this starting point is specific to each aircraft.",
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
            t("Entraînement", "Training"),
            t(
              "Les six avions volent à tour de rôle, du début à la fin. L’entraînement compte 13 niveaux, d’une courte ligne droite à des circuits complets. L’IA change de niveau après 51 atterrissages réussis sur 60.",
              "The six aircraft fly in turn, from beginning to end. Training has 13 levels, from a short straight line to full circuits. The AI moves to the next level after 51 successful landings out of 60.",
            ),
          ],
        ],
      },
      {
        id: "tutorial",
        name: t("Tutoriel", "Tutorial"),
        title: t("Un seul modèle pour vos machines", "One model for your own machines"),
        intro: t(
          "La méthode convient à des voitures, des drones ou des robots de tailles différentes. Le tutoriel la détaille, avec les fichiers de cet exemple.",
          "The method suits cars, drones or robots of different sizes. The tutorial details it, with the files of this example.",
        ),
        steps: [
          [
            t("Donnez la valeur et ses deux limites", "Give the value and its two limits"),
            t(
              "Dans « Environment », ajoutez la vitesse, le minimum et le maximum de la machine présente.",
              "In “Environment”, add the speed, the minimum and the maximum of the present machine.",
            ),
          ],
          [
            t("Ajoutez un bloc « Dynamic range »", "Add a “Dynamic range” block"),
            t(
              "Dans « Network », reliez-lui ces trois valeurs. Il donne au réseau la place de la vitesse entre les limites.",
              "In “Network”, wire these three values to it. It gives the network the place of the speed between the limits.",
            ),
          ],
          [
            t("Rendez les commandes relatives", "Make the controls relative"),
            t(
              "Zéro doit vouloir dire la même chose pour toutes les machines : « continue comme maintenant ».",
              "Zero must mean the same thing for all the machines: “go on as now”.",
            ),
          ],
          [
            t("Mélangez les machines", "Mix the machines"),
            t(
              "Changez de machine à chaque partie, pendant tout l’entraînement. Aucune n’est apprise, puis oubliée.",
              "Change machine in every game, during the whole training. None is learned, then forgotten.",
            ),
          ],
          [
            t("Évaluez chaque machine séparément", "Evaluate each machine separately"),
            t(
              "Une bonne moyenne peut cacher une machine qui échoue. Demandez un seuil pour chacune.",
              "A good average can hide a machine that fails. Ask for a threshold for each one.",
            ),
          ],
        ],
      },
    ],
    next: {
      title: t("Aller plus loin", "Go further"),
      text: t(
        "Le tutoriel reprend la méthode étape par étape, avec des animations. Lander propose une version plus simple du même problème.",
        "The tutorial goes through the method step by step, with animations. Lander offers a simpler version of the same problem.",
      ),
      links: [
        [t("Suivre le tutoriel", "Follow the tutorial"), at("manual", "&page=tutorials/one-model-several-vehicles")],
        [t("Ouvrir Lander", "Open Lander"), at("example", "&game=lander")],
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
              "Un avion de tête suit le circuit et ses deux équipiers restent derrière lui. Sur 300 tours de test, l’équipe en réussit 93 %.",
              "A lead aircraft follows the circuit and its two wingmen stay behind it. Out of 300 test laps, the team completes 93%.",
            ),
            film: "cloudbreak-patrol",
          },
          {
            id: "duel",
            title: t("Le combat à un contre un", "One against one"),
            text: t(
              "L’IA affronte seule un adversaire qui vire et tire plus vite qu’elle : elle gagne 93 % des 300 parties de test. À deux avions contre un, elle en gagne 99 %.",
              "Alone, the AI faces an opponent that turns and shoots faster than it does: it wins 93% of the 300 test games. With two aircraft against one, it wins 99%.",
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
