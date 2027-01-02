"use strict";
// The text of the example pages. Every result was measured with SDK 2.0.1 (storm: 2.0.2, booster: 2.5.0) on games kept out of the training.
// code: [title, text, file, from, to, end]; without from, the whole file.
const examples = {
  walker: {
    name: "Walker",
    tech: "C++ · PPO · MuJoCo",
    film: "replays/walker",
    lead: t(
      "Un robot à deux jambes apprend à marcher, puis à courir. Il n’a aucun modèle à imiter : il tombe, recommence et s’améliore à chaque essai.",
      "A two-legged robot learns to walk, then to run. It has no example to copy: it falls, tries again and improves with each attempt.",
    ),
    sees: t(
      "L’IA reçoit 19 nombres : la hauteur et l’inclinaison du corps, l’angle et la vitesse de chaque articulation, et le rythme d’un métronome.",
      "The AI receives 19 numbers: the height and tilt of the body, the angle and speed of each joint, and the beat of a metronome.",
    ),
    does: t(
      "Elle commande 6 moteurs, trois par jambe : hanche, genou et cheville. Chacun reçoit une force comprise entre −1 et 1, quarante fois par seconde.",
      "It drives 6 motors, three per leg: hip, knee and ankle. Each receives a force between −1 and 1, forty times a second.",
    ),
    earns: t(
      "Le robot gagne des points quand il avance, reste debout et balance les jambes en rythme. Il en perd un peu quand il force trop sur ses moteurs.",
      "The robot earns points for moving forward, staying upright and swinging its legs in rhythm. It loses a few when it strains its motors.",
    ),
    net: ["body 19", "2 × 64 · tanh", t("6 moteurs", "6 motors")],
    code: [
      [
        t("Une boucle de simulation ordinaire", "An ordinary simulation loop"),
        t(
          "Act fournit les forces à appliquer aux moteurs, le simulateur avance de 25 millisecondes, puis Learn reçoit la récompense. Une chute met fin à l’épisode. Si la durée maximale est atteinte, l’épisode est seulement interrompu.",
          "Act provides the forces to apply to the motors, the simulator moves forward 25 milliseconds, then Learn receives the reward. A fall ends the episode. Reaching the time limit only interrupts it.",
        ),
        "main.cpp",
        "while (agent.Learning())",
        "best = std::max",
        "\n    // …\n}",
      ],
      [
        t("Le calcul de la récompense", "How the reward is computed"),
        t(
          "La vitesse est récompensée jusqu’à la valeur visée, puis de moins en moins. Le dernier terme récompense le robot quand il avance la bonne jambe à chaque temps. Sans ce terme, il boite.",
          "Speed is rewarded up to the target value, then less and less. The last term rewards the robot for putting the correct leg forward on each beat. Without it, the robot limps.",
        ),
        "robot.hpp",
        "double const speed =",
        "return {speed",
      ],
      [
        t("Les poids se règlent dans task.json", "The weights are set in task.json"),
        t(
          "Vous pouvez modifier un poids et relancer l’entraînement sans toucher au code. Studio permet aussi de les changer pendant l’entraînement.",
          "You can change a weight and train again without touching the code. Studio also lets you change them during training.",
        ),
        "task.json",
        '"rewards"',
        '"Swings its legs in turn"',
        "\n      …\n",
      ],
    ],
    run: "cmake --build build --config Release\n./walker . --gait run\n./walker . --gait run --watch",
    proof: t(
      "Après 200 mises à jour, le robot parcourt 92 mètres en 25 secondes, en moyenne sur 10 essais, sans tomber une seule fois.",
      "After 200 updates, the robot covers 92 metres in 25 seconds, averaged over 10 runs, without a single fall.",
    ),
    ideas: [
      t(
        "Lancez le programme avec --gait limp : sans métronome, le robot invente une démarche boiteuse.",
        "Run the program with --gait limp: without a metronome, the robot comes up with a limping walk.",
      ),
      t(
        "Doublez le poids de « Effort » et regardez si le robot court toujours aussi vite.",
        "Double the weight of “Effort” and see whether the robot still runs as fast.",
      ),
    ],
  },
  booster: {
    name: "Booster",
    tech: "C++ · PPO",
    film: "replays/booster",
    lead: t(
      "Un booster de fusée tombe à l’horizontale depuis 900 mètres. Il doit se redresser, freiner et s’arrêter entre les bras d’une tour. Un seul réseau de neurones pilote tout le vol.",
      "A rocket booster falls on its side from 900 metres. It must turn upright, brake and stop between the arms of a tower. A single neural network controls the whole flight.",
    ),
    sees: t(
      "L’IA reçoit 8 nombres : la position, la vitesse, l’inclinaison, la poussée et le carburant du booster. Le vent ne lui est pas communiqué.",
      "The AI receives 8 numbers: the position, speed, tilt, thrust and fuel of the booster. It is not told about the wind.",
    ),
    does: t(
      "Cinq fois par seconde, elle choisit la puissance du moteur (coupé, à moitié ou à fond) et le sens de rotation.",
      "Five times a second, it chooses the engine power (off, half or full) and the direction of rotation.",
    ),
    earns: t(
      "Elle gagne 8 points quand les bras rattrapent le booster. Sinon, elle perd des points selon la violence du choc. De petites récompenses l’aident pendant l’approche.",
      "It earns 8 points when the arms catch the booster. Otherwise it loses points according to how hard the impact is. Small rewards help it during the approach.",
    ),
    net: [
      "position 2 · speed 2 · body 4",
      "2 × 64 · relu",
      t("moteur 3 · rotation 3", "motor 3 · turn 3"),
    ],
    code: [
      [
        t("Des décisions au mouvement", "From decisions to motion"),
        t(
          "Au-dessus de 550 m, le moteur est verrouillé et les volets maintiennent le booster à l’horizontale. En dessous, l’IA contrôle seule le vol.",
          "Above 550 m, the engine is locked and the flaps keep the booster horizontal. Below that, the AI alone controls the flight.",
        ),
        "environment.cpp",
        "double const motor",
        "Move(fuel_ > 0.0",
        "\n    }\n}",
      ],
      [
        t("Les conditions d’une capture réussie", "What counts as a successful catch"),
        t(
          "Pour être rattrapé, le booster doit être à moins de 1,5 m de l’axe, à moins de 2,5 m/s et incliné de moins de 5 degrés. Une seule ligne vérifie ces conditions.",
          "To be caught, the booster must be within 1.5 m of the axis, slower than 2.5 m/s and tilted by less than 5 degrees. One line checks these conditions.",
        ),
        "environment.cpp",
        "caught_ = arrived",
        "std::abs(tilt_)",
      ],
      [
        t("Un entraînement qui commence près de l’arrivée", "Training that starts near the finish"),
        t(
          "L’IA apprend d’abord les derniers mètres, puis à se redresser, puis à se retourner, et enfin la chute complète. Les exercices déjà réussis reviennent régulièrement pour qu’elle ne les oublie pas.",
          "The AI first learns the last metres, then how to straighten up, then how to flip, and finally the complete fall. Exercises it has already passed come back regularly so that it does not forget them.",
        ),
        "curriculum.json",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 300 --history-every 10\nppokit-run eval --project . --suite booster_confirmation --best --replay\nppokit-viewer --view booster_visualiser --replay checkpoints/evaluation_booster_confirmation.ppkr",
    proof: t(
      "Après 18 secondes d’entraînement, l’IA réussit 253 vols sur 256, tous nouveaux pour elle. Nous avons répété l’entraînement avec huit graines aléatoires : le taux de réussite reste entre 98 et 100 %.",
      "After 18 seconds of training, the AI succeeds in 253 flights out of 256, all of them new to it. We repeated the training with eight random seeds: the success rate stays between 98 and 100%.",
    ),
    ideas: [
      t(
        "Baissez Ignition dans environment.cpp pour savoir jusqu’à quelle hauteur l’IA peut attendre avant de redresser le booster.",
        "Lower Ignition in environment.cpp to find out how late the AI can wait before turning the booster upright.",
      ),
      t(
        "Cet exemple est un jeu. Sa physique est simplifiée et il ne reproduit pas un véhicule réel.",
        "This example is a game. Its physics is simplified and it does not reproduce a real vehicle.",
      ),
    ],
    live: "booster",
    manual: "catch-a-booster",
  },
  starbot: {
    name: "Starbot",
    tech: "C++ · PPO",
    film: "replays/starbot",
    lead: t(
      "Un robot doit atteindre une étoile placée derrière un mur. Le seul passage est une porte étroite, qui change de place à chaque partie.",
      "A robot must reach a star behind a wall. The only way through is a narrow door, which moves in every game.",
    ),
    sees: t(
      "L’IA reçoit 5 nombres : la position du robot, la direction de l’étoile et la hauteur de la porte par rapport au robot.",
      "The AI receives 5 numbers: the position of the robot, the direction of the star and the height of the door relative to the robot.",
    ),
    does: t(
      "À chaque pas, le robot se déplace à gauche, à droite, vers le haut ou vers le bas.",
      "At each step, the robot moves left, right, up or down.",
    ),
    earns: t(
      "Le robot gagne 1 point s’il atteint l’étoile et en perd 1 s’il touche un mur. Il perd aussi 0,005 point à chaque pas, ce qui l’incite à aller vite.",
      "The robot earns 1 point for reaching the star and loses 1 for touching a wall. It also loses 0.005 points at each step, which encourages it to be quick.",
    ),
    net: [
      "robot 2 · star 2 · door 1",
      "2 × 32 · tanh",
      t("4 directions", "4 directions"),
    ],
    code: [
      [
        t("Le déroulement d’un pas de jeu", "What happens in one game step"),
        t(
          "L’action est un numéro. Le code déplace le robot, vérifie s’il a gagné ou heurté le mur, puis inscrit chaque récompense dans « rewards ».",
          "The action is a number. The code moves the robot, checks whether it has won or hit the wall, then writes each reward into “rewards”.",
        ),
        "environment.cpp",
        "StepEnd Step(",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Les observations transmises à l’IA", "The observations sent to the AI"),
        t(
          "Les distances sont mesurées depuis le robot, et non depuis le coin de l’écran. Ce qu’il apprend à un endroit reste donc valable partout ailleurs.",
          "Distances are measured from the robot, not from the corner of the screen. What it learns in one place therefore works everywhere else.",
        ),
        "environment.cpp",
        "observation[0] = static_cast<float>(robotX_)",
        "observation[4]",
      ],
      [
        t("Une porte de plus en plus étroite", "A door that gets narrower"),
        t(
          "L’entraînement compte quatre niveaux. La porte est d’abord large, puis de plus en plus étroite. L’IA change de niveau quand elle réussit 80 % des parties. La dernière évaluation en demande 95 %.",
          "Training has four levels. The door starts wide and gets narrower. The AI moves to the next level once it wins 80% of its games. The final evaluation requires 95%.",
        ),
        "curriculum.json",
        '"stages"',
        '"name": "medium"',
        "\n    …",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 1500\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "Après 270 mises à jour, le robot atteint l’étoile dans 99,2 % des 256 parties de test, avec la porte la plus étroite. Il n’avait jamais vu ces parties.",
      "After 270 updates, the robot reaches the star in 99.2% of the 256 test games, with the narrowest door. It had never seen these games.",
    ),
    ideas: [
      t(
        "Utilisez la porte étroite dès le premier niveau, puis comparez les courbes d’entraînement.",
        "Use the narrow door from the first level, then compare the training curves.",
      ),
      t(
        "Ajoutez une deuxième porte dans Reset et donnez sa position à l’IA dans « observation ».",
        "Add a second door in Reset and give its position to the AI in “observation”.",
      ),
    ],
    lesson: true,
  },
  storm: {
    name: t("L’orage", "The storm"),
    tech: "C++ · PPO · LSTM",
    film: "replays/storm",
    lead: t(
      "Un éclair montre les trois prochains passages pendant un dixième de seconde. Le vaisseau doit ensuite les franchir dans le noir, de mémoire.",
      "A flash of lightning shows the next three gaps for a tenth of a second. The ship must then fly through them in the dark, from memory.",
    ),
    sees: t(
      "L’IA reçoit 7 nombres : la position et la vitesse du vaisseau, la distance du prochain mur, la lumière et la position de trois passages. Dans le noir, les quatre derniers valent zéro.",
      "The AI receives 7 numbers: the position and speed of the ship, the distance to the next wall, the light and the position of three gaps. In the dark, the last four are zero.",
    ),
    does: t(
      "Dix fois par seconde, elle choisit d’aller à gauche, tout droit ou à droite.",
      "Ten times a second, it chooses to go left, straight ahead or right.",
    ),
    earns: t(
      "Elle gagne 1 point par mur franchi et en perd 1 en cas de collision. Elle reçoit aussi une petite récompense quand elle se rapproche du passage.",
      "It earns 1 point for each wall passed and loses 1 for a collision. It also receives a small reward for moving closer to the gap.",
    ),
    net: [
      "ship 2 · wall 1 · flash 4",
      "LSTM 32 → 64 · tanh",
      t("3 directions", "3 directions"),
    ],
    code: [
      [
        t(
          "Un pas éclairé, puis dix-sept dans le noir",
          "One step with light, then seventeen in the dark",
        ),
        t(
          "Quand l’éclair est passé, l’IA ne reçoit plus que des zéros à la place des passages. Elle doit donc se souvenir de leur position.",
          "Once the flash is over, the AI only receives zeros in place of the gaps. It therefore has to remember where they are.",
        ),
        "environment.cpp",
        "bool const light",
        "gaps_[wall + i]) : 0.0F;",
        "\n        }",
      ],
      [
        t("Ajouter une mémoire LSTM au réseau", "Adding an LSTM memory to the network"),
        t(
          "La mémoire reçoit seulement ce qu’il faut retenir : l’éclair et la distance du mur. Les informations toujours visibles passent directement à la suite du réseau.",
          "The memory only receives what must be remembered: the flash and the distance to the wall. Information that is always visible goes straight to the rest of the network.",
        ),
        "network.json",
        '"seen":   {',
        '"now":    { "type": "concat" }',
        "\n      …",
      ],
      [
        t("Choisir la longueur des séquences", "Choosing the sequence length"),
        t(
          "L’IA doit retenir un éclair pendant 18 pas. Pendant l’entraînement, elle apprend sur des séquences de sequence_length pas : une longueur de 32 suffit, une longueur de 8 est trop courte.",
          "The AI must remember a flash for 18 steps. During training, it learns from sequences of sequence_length steps: a length of 32 is enough, a length of 8 is too short.",
        ),
        "training.json",
        '"rollout_steps"',
        '"sequence_length": 32',
        "\n    …",
      ],
      [
        t("Conserver la mémoire dans le code C", "Keeping the memory in the C code"),
        t(
          "Dans le code exporté, la mémoire de l’IA se trouve dans « state ». Votre programme en garde une par vaisseau et la remet à zéro au début de chaque partie.",
          "In the exported code, the memory of the AI is stored in “state”. Your program keeps one per ship and resets it at the start of each game.",
        ),
        "pilot.c",
        "EXPORT int steer",
        "1: straight ahead */",
        "\n}",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 40 --history-every 2\nppokit-run eval --project . --suite storm_confirmation --best\nppokit-run export --project . --output agent.h",
    proof: t(
      "Avec le LSTM, le vaisseau termine 98 à 99 % des 1 024 parties de test, sur cinq entraînements. Sans mémoire, il n’en termine aucune, même avec un réseau plus grand.",
      "With the LSTM, the ship completes 98 to 99% of the 1,024 test games, over five training runs. Without memory it completes none, even with a larger network.",
    ),
    ideas: [
      t(
        "Remplacez « lstm » par « gru », un bloc plus léger qui réussit aussi bien dans cet exemple.",
        "Replace “lstm” with “gru”, a lighter block that does just as well in this example.",
      ),
      t(
        "Réglez sequence_length sur 8 et constatez que l’IA n’arrive plus à retenir les passages.",
        "Set sequence_length to 8 and see that the AI can no longer remember the gaps.",
      ),
      t(
        "Lancez read_memory.py, fourni dans le ZIP, pour effacer, échanger ou lire la mémoire du vaisseau.",
        "Run read_memory.py, included in the ZIP, to erase, swap or read the memory of the ship.",
      ),
    ],
    lesson: true,
  },
  starteam: {
    name: "Starteam",
    tech: "C++ · MAPPO",
    film: "replays/starteam",
    lead: t(
      "Deux robots doivent atteindre une étoile placée derrière une porte. La porte reste ouverte seulement si l’un d’eux se tient sur le bouton, donc aucun ne peut réussir seul.",
      "Two robots must reach a star behind a door. The door only stays open while one of them stands on the button, so neither can succeed alone.",
    ),
    sees: t(
      "Chaque robot reçoit 10 nombres : sa position, celle de son équipier, celle de l’étoile, celle de la porte et son état (ouverte ou fermée), et celle du bouton.",
      "Each robot receives 10 numbers: its position, its teammate’s, the star’s, the door’s and its state (open or closed), and the button’s.",
    ),
    does: t(
      "À chaque pas, un robot se déplace dans l’une des quatre directions ou reste sur place.",
      "At each step, a robot moves in one of four directions or stays where it is.",
    ),
    earns: t(
      "La récompense est la même pour les deux robots : +1 pour l’étoile, −1 pour une collision et −0,005 à chaque pas.",
      "Both robots receive the same reward: +1 for the star, −1 for a collision and −0.005 at each step.",
    ),
    net: ["me 2 · mate 2 · room 6", "2 × 32 · tanh", t("5 choix", "5 choices")],
    code: [
      [
        t("Une récompense partagée", "A shared reward"),
        t(
          "Les deux robots reçoivent la même récompense. L’un a donc intérêt à rester sur le bouton pendant que l’autre va chercher l’étoile.",
          "Both robots receive the same reward. One therefore has a reason to stay on the button while the other goes for the star.",
        ),
        "environment.cpp",
        "StepEnd Step(float const* actions",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Un point de vue pour chaque robot", "One point of view per robot"),
        t(
          "Chaque robot a sa propre ligne d’observations : d’abord lui-même (« me »), puis son équipier (« mate »). Le même réseau peut ainsi commander les deux.",
          "Each robot has its own row of observations: first itself (“me”), then its teammate (“mate”). The same network can therefore control both.",
        ),
        "environment.cpp",
        "Robot const& me = robots_[i];",
        "seen[9]",
      ],
      [
        t("Un critique qui observe toute l’équipe", "A critic that observes the whole team"),
        t(
          "Pendant l’entraînement, un second réseau, appelé critique, reçoit les observations des deux robots et évalue leurs actions. Il n’est plus utilisé ensuite. Cette méthode s’appelle MAPPO.",
          "During training, a second network called the critic receives the observations of both robots and evaluates their actions. It is not used afterwards. This method is called MAPPO.",
        ),
        "task.json",
        '"critic"',
        '"team": { "size"',
        "\n}",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 1500\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "Après 270 mises à jour, l’équipe atteint l’étoile dans 96,1 % des 256 parties de test, qu’elle n’avait jamais vues.",
      "After 270 updates, the team reaches the star in 96.1% of the 256 test games, which it had never seen.",
    ),
    ideas: [
      t(
        "Récompensez seulement le robot qui touche l’étoile et regardez si les deux continuent à coopérer.",
        "Reward only the robot that touches the star and see whether the two still cooperate.",
      ),
      t(
        "Ajoutez un second bouton, de sorte que la porte s’ouvre seulement quand les deux sont occupés.",
        "Add a second button, so that the door only opens when both are held.",
      ),
    ],
    lesson: true,
  },
  pong: {
    name: "Pong",
    tech: "Studio · PPO",
    film: "replays/pong",
    lead: t(
      "Une raquette apprend à renvoyer la balle. C’est l’exemple idéal pour commencer : le jeu est fourni et vous n’avez rien à programmer.",
      "A paddle learns to return the ball. This is the best example to start with: the game is included and there is nothing to program.",
    ),
    sees: t(
      "L’IA reçoit 5 nombres : la position et la vitesse de la balle, et la position de la raquette.",
      "The AI receives 5 numbers: the position and speed of the ball, and the position of the paddle.",
    ),
    does: t(
      "À chaque pas, la raquette va à gauche, va à droite ou reste immobile.",
      "At each step, the paddle moves left, moves right or stays still.",
    ),
    earns: t(
      "L’IA gagne 1 point par balle renvoyée et en perd 1 par balle manquée. La partie est gagnée après cinq renvois.",
      "The AI earns 1 point per ball returned and loses 1 per ball missed. Five returns win the game.",
    ),
    net: ["ball 4 · paddle 1", "2 × 32 · tanh", t("3 choix", "3 choices")],
    code: [
      [
        t("La description du jeu", "The description of the game"),
        t(
          "Ce fichier décrit ce que l’IA observe, les actions possibles et les récompenses. Vous pouvez aussi le modifier dans Studio, sans l’ouvrir.",
          "This file describes what the AI observes, the possible actions and the rewards. You can also edit it in Studio, without opening it.",
        ),
        "task.json",
        '"observation"',
        '"paddle"',
        "\n}",
      ],
      [
        t("Le réseau de neurones", "The neural network"),
        t(
          "Le réseau comporte deux couches de 32 neurones. Dans Studio, ce fichier s’affiche sous forme de blocs reliés entre eux.",
          "The network has two layers of 32 neurons. In Studio, this file is shown as connected blocks.",
        ),
        "network.json",
      ],
      [
        t("Une balle de plus en plus rapide", "A faster and faster ball"),
        t(
          "L’entraînement compte deux niveaux : la balle est d’abord lente, puis rapide. L’IA passe au second niveau quand elle gagne 8 parties sur 10.",
          "Training has two levels: the ball is slow at first, then fast. The AI moves to the second level once it wins 8 games out of 10.",
        ),
        "curriculum.json",
      ],
    ],
    run: "ppokit-studio",
    runText: t(
      "Ouvrez Studio et cliquez sur « Watch an AI learn ». L’entraînement démarre aussitôt.",
      "Open Studio and click “Watch an AI learn”. Training starts right away.",
    ),
    proof: t(
      "L’IA gagne les 64 parties de test, qu’elle n’avait jamais vues pendant l’entraînement.",
      "The AI wins all 64 test games, which it had never seen during training.",
    ),
    ideas: [
      t(
        "Agrandissez le réseau dans Studio, relancez l’entraînement et comparez les deux courbes.",
        "Enlarge the network in Studio, train again and compare the two curves.",
      ),
      t(
        "Réglez « Miss » sur 0 : l’IA ne perd plus de points quand elle manque la balle. Regardez si elle apprend encore.",
        "Set “Miss” to 0: the AI no longer loses points when it misses the ball. See whether it still learns.",
      ),
    ],
    lesson: true,
  },
  lander: {
    name: "Lander",
    tech: "C++ · PPO",
    film: "replays/lander",
    lead: t(
      "Un vaisseau descend vers sa plateforme. Il dispose d’un seul moteur et de peu de carburant : il doit freiner au bon moment.",
      "A ship descends towards its pad. It has a single engine and little fuel, so it must brake at the right time.",
    ),
    sees: t(
      "L’IA reçoit 3 nombres : la hauteur, la vitesse et le carburant restant.",
      "The AI receives 3 numbers: the height, the speed and the remaining fuel.",
    ),
    does: t(
      "À chaque pas, elle allume ou éteint le moteur.",
      "At each step, it turns the engine on or off.",
    ),
    earns: t(
      "L’IA gagne 1 point pour un atterrissage en douceur. Un choc lui en fait perdre d’autant plus qu’il est violent, et le carburant consommé a aussi un petit coût.",
      "The AI earns 1 point for a soft landing. A crash costs more the harder it is, and the fuel used also has a small cost.",
    ),
    net: ["ship 3", "2 × 32 · tanh", t("moteur : 0 ou 1", "motor: 0 or 1")],
    code: [
      [
        t("Les règles du jeu, dans la fonction Step", "The rules of the game, in the Step function"),
        t(
          "Step applique la gravité et la poussée du moteur, puis vérifie si la partie est finie. Un choc moins violent coûte moins de points, ce qui permet à l’IA de progresser même quand elle échoue.",
          "Step applies gravity and engine thrust, then checks whether the game is over. A softer crash costs fewer points, so the AI can improve even when it fails.",
        ),
        "environment.cpp",
        "StepEnd Step(",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("L’affichage, séparé du calcul", "Display, separate from computation"),
        t(
          "Le visualiseur dessine le vaisseau à partir de « world ». Le même code affiche une partie en direct ou une rediffusion.",
          "The viewer draws the ship from “world”. The same code shows a live game or a replay.",
        ),
        "visualiser.cpp",
        "void Render(Canvas const& canvas)",
        "fuel ",
        "\n    // …\n}",
      ],
      [
        t("Les parties de test", "The test games"),
        t(
          "L’IA est évaluée sur des départs choisis à l’avance, qui ne servent jamais à l’entraînement.",
          "The AI is evaluated on starting positions chosen in advance, which are never used for training.",
        ),
        "eval/confirmation.json",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 100\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "Après 20 mises à jour, l’IA réussit les 64 atterrissages de test, à partir de départs qu’elle n’avait jamais vus.",
      "After 20 updates, the AI succeeds in all 64 test landings, from starting positions it had never seen.",
    ),
    ideas: [
      t(
        "Augmentez « Gravity » pour trouver à partir de quelle valeur le moteur devient trop faible.",
        "Increase “Gravity” to find the value at which the engine becomes too weak.",
      ),
      t(
        "Ajoutez du vent et un moteur latéral.",
        "Add some wind and a side motor.",
      ),
    ],
  },
  catch: {
    name: "Catch",
    tech: "C++ · PPO",
    film: "replays/catch",
    lead: t(
      "Un panier doit attraper les balles qui tombent. C’est l’exemple le plus court pour comprendre comment l’IA remplace le joueur au clavier.",
      "A basket must catch falling balls. This is the shortest example that shows how the AI replaces a player at the keyboard.",
    ),
    sees: t(
      "L’IA reçoit 3 nombres : la position du panier, la position de la balle et la hauteur de la balle.",
      "The AI receives 3 numbers: the position of the basket, the position of the ball and the height of the ball.",
    ),
    does: t("À chaque pas, elle appuie sur la touche gauche ou sur la touche droite.", "At each step, it presses the left key or the right key."),
    earns: t(
      "Elle gagne 1 point par balle attrapée et en perd 1 par balle manquée. La partie est gagnée après dix balles attrapées.",
      "It earns 1 point per ball caught and loses 1 per ball missed. Ten catches win the game.",
    ),
    net: ["game 3", "2 × 64 · relu", t("gauche ou droite", "left or right")],
    code: [
      [
        t(
          "Un jeu indépendant de PPOStudio",
          "A game independent of PPOStudio",
        ),
        t(
          "Une fonction reçoit une touche et fait avancer la partie, comme si un joueur était au clavier.",
          "A function receives a key and moves the game forward, as if a player were at the keyboard.",
        ),
        "main.cpp",
        "void Step(int key)",
        "over_ = ++caught_ == 10;",
        "\n    DropBall();\n}",
      ],
      [
        t("Relier l’IA au jeu en deux lignes", "Connecting the AI to the game in two lines"),
        t(
          "Act remplace la lecture du clavier. Learn transmet à l’IA le résultat de son action. Le reste de la boucle ne change pas.",
          "Act replaces reading the keyboard. Learn tells the AI the result of its action. The rest of the loop does not change.",
        ),
        "main.cpp",
        "float key = 0.F;",
        "game.Over() ?",
      ],
      [
        t("Le lancement du programme", "Starting the program"),
        t(
          "Le programme indique le dossier du projet et le nombre de mises à jour. Avec l’option --play, l’IA joue sans continuer à apprendre.",
          "The program sets the project folder and the number of updates. With the --play option, the AI plays without learning any further.",
        ),
        "main.cpp",
        "ppokit::host::AgentOptions options;",
        "options.updates = 100;",
      ],
    ],
    build: true,
    run: "./catch .\n./catch . --play",
    proof: t(
      "Après 100 mises à jour, le panier attrape 1 000 balles sur 1 000. Nous avons obtenu ce résultat trois fois de suite.",
      "After 100 updates, the basket catches 1,000 balls out of 1,000. We obtained this result three times in a row.",
    ),
    ideas: [
      t(
        "Faites tomber les balles deux fois plus vite. Attention, certaines deviennent alors impossibles à atteindre.",
        "Make the balls fall twice as fast. Be careful: some of them become impossible to reach.",
      ),
      t(
        "Ajoutez une troisième touche pour ne pas bouger.",
        "Add a third key for staying still.",
      ),
    ],
  },
  cart: {
    name: "Cart",
    tech: "C++ · PPO",
    film: "replays/cart",
    lead: t(
      "Un wagonnet doit s’arrêter exactement sur un repère. L’IA doit apprendre à accélérer, mais aussi à freiner à temps.",
      "A cart must stop exactly on a mark. The AI must learn to accelerate, but also to brake in time.",
    ),
    sees: t(
      "L’IA reçoit 2 nombres : la position et la vitesse du wagonnet.",
      "The AI receives 2 numbers: the position and speed of the cart.",
    ),
    does: t(
      "Elle règle la poussée entre −1 et 1. C’est une valeur continue, comme l’angle d’un volant.",
      "It sets a push between −1 and 1. This is a continuous value, like the angle of a steering wheel.",
    ),
    earns: t(
      "L’IA gagne 1 point quand le wagonnet s’arrête sur le repère. Elle perd un peu de points tant qu’il en est loin.",
      "The AI earns 1 point when the cart stops on the mark. It loses a few points as long as the cart is far from it.",
    ),
    net: ["cart 2", "2 × 32 · tanh", t("poussée", "push")],
    code: [
      [
        t("Une action continue", "A continuous action"),
        t(
          "Le type « gaussian » produit une valeur continue. Limitez-la toujours dans votre code, car elle peut légèrement dépasser les bornes pendant l’exploration.",
          "The “gaussian” type produces a continuous value. Always clamp it in your code, because it can go slightly past the bounds during exploration.",
        ),
        "environment.cpp",
        "StepEnd Step(float const* action",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Le fichier task.json", "The task.json file"),
        t(
          "Ce fichier complet de 19 lignes décrit le problème à résoudre.",
          "This complete 19-line file describes the problem to solve.",
        ),
        "task.json",
      ],
      [
        t("Rendre le jeu accessible à PPOStudio", "Making the game available to PPOStudio"),
        t(
          "Cette ligne exporte la classe du jeu. PPOStudio la charge et vérifie que ses dimensions correspondent à celles de task.json.",
          "This line exports the game class. PPOStudio loads it and checks that its sizes match those in task.json.",
        ),
        "environment.cpp",
        "// Exports the class",
        "PPOKIT_ENVIRONMENT",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 100\nppokit-run eval --project .\nppokit-run export --project . --output agent.h",
    proof: t(
      "Après 100 mises à jour, le wagonnet s’arrête sur le repère dans les 64 essais de test. Exportée en C, l’IA occupe 4 744 octets. C’est ce fichier C qui pilote le wagonnet dans la vidéo.",
      "After 100 updates, the cart stops on the mark in all 64 test runs. Exported to C, the AI takes 4,744 bytes. This C file drives the cart in the video.",
    ),
    ideas: [
      t(
        "Réduisez de moitié la largeur du repère.",
        "Halve the width of the mark.",
      ),
      t(
        "Placez le repère au hasard à chaque partie et ajoutez sa position dans « observation ».",
        "Place the mark at random in each game and add its position to “observation”.",
      ),
    ],
  },
  flappy: {
    name: "Flappy Bird",
    tech: "Python · PPO",
    film: "replays/flappy1",
    lead: t(
      "Ce jeu Python existant est relié à PPOStudio par une seule fonction. Vous n’avez pas besoin de C++ ni de compilation.",
      "This existing Python game is connected to PPOStudio with a single function. You need no C++ and nothing to compile.",
    ),
    sees: t(
      "L’IA reçoit 12 nombres : la position des trois prochains tuyaux, ainsi que la hauteur, la vitesse et l’angle de l’oiseau.",
      "The AI receives 12 numbers: the position of the next three pipes, and the height, speed and angle of the bird.",
    ),
    does: t(
      "À chaque image, elle choisit de battre des ailes ou non.",
      "At each frame, it chooses whether to flap or not.",
    ),
    earns: t(
      "La récompense est celle du jeu d’origine, sans modification.",
      "The reward is the one from the original game, unchanged.",
    ),
    net: [
      "pipes 9 · bird 3",
      "2 × 64 · relu",
      t("voler ou non", "flap or not"),
    ],
    code: [
      [
        t("Relier le jeu à PPOStudio", "Connecting the game to PPOStudio"),
        t(
          "La fonction make() crée le jeu au format Gymnasium, utilisé par des centaines de jeux Python. PPOStudio l’appelle pour l’entraînement, et avec render_mode pour l’affichage.",
          "The make() function creates the game in the Gymnasium format, used by hundreds of Python games. PPOStudio calls it for training, and with render_mode for display.",
        ),
        "game.py",
        "import flappy_bird_gymnasium",
        "score_limit=20)",
      ],
      [
        t("Nommer les observations", "Naming the observations"),
        t(
          "Le jeu renvoie 12 nombres dans un ordre fixe, auxquels ce fichier donne un nom. L’option « normalize » les ramène à une échelle commune.",
          "The game returns 12 numbers in a fixed order, and this file names them. The “normalize” option brings them to a common scale.",
        ),
        "task.json",
        '"observation"',
        '"rewards"',
        "\n    …",
      ],
      [
        t("Indiquer le fichier du jeu", "Setting the game file"),
        t(
          "Le projet désigne un fichier .py au lieu d’une bibliothèque C++.",
          "The project points to a .py file instead of a C++ library.",
        ),
        "project.json",
        '"libraries"',
        '"libraries"',
      ],
    ],
    python: "flappy-bird-gymnasium==0.4.0",
    run: "ppokit-run train --project . --updates 300 --until-passed flappy_validation\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "Après 60 mises à jour, l’oiseau franchit en moyenne 18,4 tuyaux sur 20, sur 64 parties de test. Il termine 55 de ces parties.",
      "After 60 updates, the bird passes 18.4 pipes out of 20 on average, over 64 test games. It completes 55 of them.",
    ),
    ideas: [
      t(
        "Réduisez l’écart entre les tuyaux avec pipe_gap.",
        "Reduce the gap between the pipes with pipe_gap.",
      ),
      t(
        "Jouez vous-même avec le fichier play_yourself.py, fourni dans le ZIP.",
        "Play the game yourself with play_yourself.py, included in the ZIP.",
      ),
    ],
    lesson: true,
  },
  apex: {
    name: "Apex",
    tech: "Python · PPO",
    film: "replays/apex",
    lead: t(
      "Une voiture de course apprend à piloter en une à deux minutes. Le circuit change à chaque partie, elle ne peut donc pas l’apprendre par cœur.",
      "A racing car learns to drive in one to two minutes. The track changes in every game, so it cannot learn it by heart.",
    ),
    sees: t(
      "L’IA reçoit 8 nombres : la position de la voiture sur la route, son cap, trois points de la route devant elle, sa vitesse, sa rotation et le dernier angle du volant.",
      "The AI receives 8 numbers: the position of the car on the road, its heading, three points of the road ahead, its speed, its rotation and the last steering angle.",
    ),
    does: t(
      "Dix fois par seconde, elle choisit l’une des sept positions du volant. Une règle simple s’occupe de l’accélérateur et du frein.",
      "Ten times a second, it picks one of seven steering positions. A simple rule handles the accelerator and the brake.",
    ),
    earns: t(
      "Le parcours complet rapporte 100 points, répartis tout au long de la route. Un tour terminé ajoute 10 points et une sortie de route en retire 10.",
      "The complete course is worth 100 points, spread along the road. Finishing the lap adds 10 points and leaving the road removes 10.",
    ),
    net: [
      "road 5 · car 3",
      "2 × 48 · tanh",
      t("7 positions du volant", "7 positions of the wheel"),
    ],
    code: [
      [
        t("Décrire la route avec des nombres", "Describing the road with numbers"),
        t(
          "Le jeu fournit une image, mais huit nombres suffisent et l’IA apprend beaucoup plus vite. Ils sont tous ramenés entre −1 et 1.",
          "The game provides an image, but eight numbers are enough and the AI learns much faster. They are all scaled between −1 and 1.",
        ),
        "game.py",
        "        seen = [",
        "return numpy.clip(numpy.array(seen, numpy.float32), -1.0, 1.0)",
      ],
      [
        t("Gérer la vitesse", "Controlling the speed"),
        t(
          "Une règle écrite dans le programme freine avant les virages. L’IA apprend seulement à tourner le volant.",
          "A rule written in the program brakes before the bends. The AI only learns to steer.",
        ),
        "game.py",
        "    def pedals(self):",
        "(self.speed - wanted) / 30)",
      ],
      [
        t("Calculer la récompense", "Computing the reward"),
        t(
          "La partie se termine après un tour complet ou une sortie de route. Quand la minute est écoulée, elle est seulement interrompue. PPOStudio traite ces deux cas différemment.",
          "The game ends after a complete lap or when the car leaves the road. When the minute is up, it is only interrupted. PPOStudio treats these two cases differently.",
        ),
        "game.py",
        "        lost = abs(self.offset)",
        "self.time >= TIME_LIMIT, self.score(lap)",
      ],
      [
        t("Conserver le pilote le plus rapide", "Keeping the fastest driver"),
        t(
          "Toutes les 5 mises à jour, l’IA est évaluée sur 16 circuits. PPOStudio conserve la version qui termine le plus de tours et, à égalité, la plus rapide.",
          "Every 5 updates, the AI is evaluated on 16 tracks. PPOStudio keeps the version that finishes the most laps and, if tied, the fastest one.",
        ),
        "eval/apex_validation.json",
        '"gates"',
        '"best"',
        "\n    …",
      ],
    ],
    python: '"gymnasium[box2d]==1.4.0"',
    runText: t(
      "Téléchargez PPOStudio et le ZIP de l’exemple, puis ouvrez un terminal dans le dossier extrait. Python 3.10 à 3.13 est nécessaire. Le jeu s’installe seulement dans ce dossier et PPOStudio lui-même n’en a pas besoin.",
      "Download PPOStudio and the ZIP of the example, then open a terminal in the extracted folder. Python 3.10 to 3.13 is required. The game is installed in this folder only, and PPOStudio itself does not need it.",
    ),
    run: "ppokit-run train --project . --updates 60 --history-every 5\nppokit-run eval --project . --suite apex_confirmation --best\nppokit-run play --project . --best",
    proof: t(
      "Après l’entraînement, la voiture termine les 64 circuits de test, en 22,0 secondes en moyenne. Avant l’entraînement, elle ne terminait aucun tour et parcourait 2 % de la route.",
      "After training, the car finishes all 64 test tracks, in 22.0 seconds on average. Before training, it finished no lap and covered 2% of the road.",
    ),
    ideas: [
      t(
        "Améliorez le temps au tour : modifiez la vitesse visée dans pedals(), puis relancez l’entraînement.",
        "Improve the lap time: change the target speed in pedals(), then train again.",
      ),
      t(
        "Utilisez le pilote exporté en C99 : les fichiers pilot.c et drive_with_c.py du ZIP le font rouler sans PPOStudio.",
        "Use the driver exported to C99: the files pilot.c and drive_with_c.py in the ZIP run it without PPOStudio.",
      ),
      t(
        "Le jeu d’origine est CarRacing-v3 de Gymnasium, créé par Oleg Klimov (licence MIT). La vidéo montre une vraie course, redessinée en 3D.",
        "The original game is CarRacing-v3 from Gymnasium, created by Oleg Klimov (MIT License). The video shows a real race, redrawn in 3D.",
      ),
    ],
    lesson: true,
  },
  flappyteam: {
    name: t("Flappy en équipe", "Flappy team"),
    tech: "Python · MAPPO",
    film: "replays/flappy",
    lead: t(
      "Deux oiseaux franchissent les mêmes tuyaux en même temps, sans se toucher. Si l’un des deux tombe, l’équipe perd la partie.",
      "Two birds fly through the same pipes at the same time, without touching. If one of them falls, the team loses the game.",
    ),
    sees: t(
      "Chaque oiseau reçoit 14 nombres : la position des tuyaux, l’état de son vol, et la distance et la vitesse de son équipier.",
      "Each bird receives 14 numbers: the position of the pipes, the state of its flight, and the distance and speed of its teammate.",
    ),
    does: t(
      "À chaque image, chaque oiseau choisit de battre des ailes ou non.",
      "At each frame, each bird chooses whether to flap or not.",
    ),
    earns: t(
      "L’équipe reçoit le score du moins bon des deux oiseaux. Les deux perdent 1 point si l’un tombe ou s’ils se touchent.",
      "The team receives the score of the weaker of the two birds. Both lose 1 point if one falls or if they touch.",
    ),
    net: [
      "pipes 9 · bird 3 · mate 2",
      "2 × 64 · relu",
      t("voler ou non", "flap or not"),
    ],
    code: [
      [
        t("Deux joueurs et une récompense commune", "Two players and a shared reward"),
        t(
          "Le jeu reçoit une action par oiseau et renvoie un dictionnaire par oiseau. C’est le format parallèle de la bibliothèque PettingZoo.",
          "The game receives one action per bird and returns one dictionary per bird. This is the parallel format of the PettingZoo library.",
        ),
        "game.py",
        "def step(self, actions):",
        "{name: team_lost for name in everyone}",
      ],
      [
        t("Observer son équipier", "Observing the teammate"),
        t(
          "Deux nombres ajoutés à la vue de chacun : la distance et la vitesse de l’autre. Sans eux, impossible de s’éviter.",
          "Two numbers added to each view: the distance and the speed of the other. Without them, they could not avoid each other.",
        ),
        "game.py",
        "def add_the_mate(self, views):",
        '"blue": numpy.append',
        "\n    }",
      ],
      [
        t("Déclarer l’équipe", "Declare the team"),
        t(
          "Le champ « agents » indique leur nombre. Un seul réseau commande les deux oiseaux.",
          "The “agents” field gives their number. A single network controls both birds.",
        ),
        "task.json",
        '"agents"',
        '"agents"',
      ],
    ],
    python: "flappy-bird-gymnasium==0.4.0",
    run: "ppokit-run train --project . --updates 300 --until-passed flappyteam_validation\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "Après 140 mises à jour, l’équipe franchit en moyenne 19,6 tuyaux sur 20, sur 64 parties de test. Elle termine 60 de ces parties.",
      "After 140 updates, the team passes 19.6 pipes out of 20 on average, over 64 test games. It completes 60 of them.",
    ),
    ideas: [
      t(
        "Retirez « mate » des observations et mesurez combien de temps les oiseaux volent avant de se toucher.",
        "Remove “mate” from the observations and measure how long the birds fly before they touch.",
      ),
      t(
        "Réduisez l’écart entre les tuyaux pour obliger les oiseaux à passer l’un après l’autre.",
        "Reduce the gap between the pipes to force the birds to pass one after the other.",
      ),
    ],
  },
  pilot: {
    name: t("Cloudbreak, le pilote", "Cloudbreak, the pilot"),
    tech: t("Démo C++ · PPO", "C++ demo · PPO"),
    film: "tour/cloudbreak-pilot",
    lead: t(
      "Un réseau de neurones pilote un jet dans un jeu d’arcade. Il reçoit une direction à suivre, l’atteint et la maintient. Les anneaux orange montrent la route demandée.",
      "A neural network flies a jet in an arcade game. It receives a direction to follow, reaches it and holds it. The orange rings show the requested route.",
    ),
    sees: t(
      "L’IA reçoit 31 nombres : l’état du vol, la position des commandes, l’écart avec l’objectif, et la distance du sol et du plafond.",
      "The AI receives 31 numbers: the state of the flight, the position of the controls, the difference from the goal, and the distance to the floor and the ceiling.",
    ),
    does: t(
      "Dix fois par seconde, elle règle quatre commandes continues : tangage, roulis, lacet et gaz.",
      "Ten times a second, it sets four continuous controls: pitch, roll, yaw and throttle.",
    ),
    earns: t(
      "L’IA reçoit une petite récompense à chaque instant où elle garde le cap, la pente et la vitesse demandés. Elle perd 1 point si l’avion est détruit.",
      "The AI receives a small reward for every moment it holds the requested heading, climb and speed. It loses 1 point if the aircraft is destroyed.",
    ),
    net: [
      "flight 13 · controls 4 · goal 6 · navigation 2 · directions 6",
      "2 × 128 · tanh",
      t("4 commandes", "4 controls"),
    ],
    advanced: true,
    code: [
      [
        t("Transmettre l’objectif à l’IA", "Giving the goal to the AI"),
        t(
          "L’IA ne connaît pas sa position sur la carte. Elle reçoit seulement l’écart avec l’objectif et sa direction par rapport à l’avion. Ce qu’elle apprend reste donc valable partout dans l’arène.",
          "The AI does not know its position on the map. It only receives the difference from the goal and its direction relative to the aircraft. What it learns therefore works everywhere in the arena.",
        ),
        "task.json",
      ],
      [
        t("Récompenser la précision", "Rewarding precision"),
        t(
          "La récompense vaut 1 quand l’avion est exactement dans la bonne direction, et la moitié à 5° d’écart. Elle diminue ensuite sans jamais atteindre zéro : se rapprocher rapporte toujours un peu plus.",
          "The reward is 1 when the aircraft points exactly the right way, and half of that at 5° off. It then decreases without ever reaching zero, so getting closer always pays a little more.",
        ),
        "reward.cpp",
      ],
      [
        t("Un entraînement en 16 niveaux", "Training in 16 levels"),
        t(
          "L’IA apprend d’abord à voler droit, puis chaque manœuvre séparément, puis toutes ensemble. Au dernier niveau, l’objectif change plusieurs fois par seconde, comme avec le copilote.",
          "The AI first learns to fly straight, then each manoeuvre separately, then all of them together. At the last level, the goal changes several times a second, as it does with the copilot.",
        ),
        "curriculum.json",
      ],
    ],
    proof: t(
      "Selon le niveau, l’IA réussit 91 à 100 vols sur 100, à partir de départs qu’elle n’avait jamais vus. Elle n’a perdu aucun avion.",
      "Depending on the level, the AI passes 91 to 100 flights out of 100, from starting positions it had never seen. It lost no aircraft.",
    ),
    ideas: [
      t(
        "La même méthode convient à une voiture qui suit une trajectoire ou à un personnage qui rejoint un point. Il suffit d’y mettre vos propres commandes.",
        "The same method works for a car that follows a path or a character that walks to a point. You only need to use your own controls.",
      ),
      t(
        "Commencez par Cart, qui repose sur le même principe avec une seule commande.",
        "Start with Cart, which uses the same principle with a single control.",
      ),
    ],
    demo: "cloudbreak",
  },
  copilot: {
    name: t("Cloudbreak, le copilote", "Cloudbreak, the copilot"),
    tech: t("Démo C++ · MAPPO", "C++ demo · MAPPO"),
    film: "tour/cloudbreak-3v3",
    lead: t(
      "Ce second réseau ne pilote pas directement. Il choisit une direction pour chaque avion bleu, et le premier réseau, le pilote, la suit. Tous les avions bleus utilisent le même copilote.",
      "This second network does not fly the aircraft directly. It chooses a direction for each blue aircraft, and the first network, the pilot, follows it. All blue aircraft use the same copilot.",
    ),
    sees: t(
      "Pour chaque avion, l’IA reçoit 373 nombres : l’état du vol, le circuit à suivre, la liste des équipiers, celle des adversaires et les distances mesurées tout autour.",
      "For each aircraft, the AI receives 373 numbers: the state of the flight, the circuit to follow, the list of teammates, the list of opponents and the distances measured all around.",
    ),
    does: t(
      "Deux fois par seconde, elle donne au pilote un cap, une pente et une vitesse. Elle dispose aussi du bouton de tir du jeu.",
      "Twice a second, it gives the pilot a heading, a climb and a speed. It also has the fire button of the game.",
    ),
    earns: t(
      "L’équipe gagne des points quand elle suit le circuit, vole en formation et remporte la partie. Elle en perd quand un avion est détruit ou sort de l’arène.",
      "The team earns points for following the circuit, flying in formation and winning the game. It loses points when an aircraft is destroyed or leaves the arena.",
    ),
    net: [
      t(
        "avion · équipiers · adversaires · distances",
        "aircraft · teammates · opponents · distances",
      ),
      t("attention, puis 2 × 128 · tanh", "attention, then 2 × 128 · tanh"),
      t("une direction, un bouton", "one direction, one button"),
    ],
    advanced: true,
    code: [
      [
        t("Des listes de longueur variable", "Lists of variable length"),
        t(
          "Le type « set » décrit une liste dont la taille change, et « present » indique les lignes à prendre en compte. Le même réseau peut ainsi jouer à un contre un ou à trois contre trois.",
          "The “set” type describes a list whose size changes, and “present” marks the rows to use. The same network can therefore play one against one or three against three.",
        ),
        "task.json",
      ],
      [
        t("Le mécanisme d’attention", "The attention mechanism"),
        t(
          "Le même petit réseau traite chaque adversaire, puis l’attention donne plus de poids au plus important à cet instant. L’ordre de la liste n’a pas d’effet.",
          "The same small network processes each opponent, then attention gives more weight to the most important one at that moment. The order of the list has no effect.",
        ),
        "network.json",
      ],
      [
        t("De la décision à la consigne de vol", "From decision to flight command"),
        t(
          "Trois nombres compris entre −1 et 1 deviennent la consigne du pilote. La valeur zéro garde le cap actuel : même sans entraînement, un réseau neuf vole donc à peu près droit.",
          "Three numbers between −1 and 1 become the command for the pilot. The value zero keeps the current heading, so even an untrained network flies roughly straight.",
        ),
        "goal.cpp",
      ],
      [
        t("Progresser sans oublier les niveaux précédents", "Making progress without forgetting earlier levels"),
        t(
          "À chaque niveau, l’entraînement reprend aussi les précédents. Le réglage « rehearsal_weights » fixe la part de chacun.",
          "At each level, training also goes back to the previous ones. The “rehearsal_weights” setting defines the share of each.",
        ),
        "curriculum.json",
      ],
    ],
    proof: t(
      "Sur 300 parties de test, l’équipe en gagne 93 % à trois contre trois et 99 % à deux contre un. À trois avions, elle réussit 93 % des tours de circuit.",
      "Out of 300 test games, the team wins 93% at three against three and 99% at two against one. With three aircraft, it completes 93% of the laps.",
    ),
    ideas: [
      t(
        "Dans votre projet, vous pouvez séparer la décision de l’exécution, par exemple un entraîneur et ses joueurs, ou un répartiteur et ses robots.",
        "In your project, you can separate decisions from execution, for example a coach and its players, or a dispatcher and its robots.",
      ),
      t(
        "Commencez par Starteam, qui applique la même idée à deux robots.",
        "Start with Starteam, which applies the same idea to two robots.",
      ),
    ],
    demo: "cloudbreak",
  },
  flight: {
    name: "FlightControl3D",
    tech: t("Démo C++ · PPO", "C++ demo · PPO"),
    film: "tour/show-flight",
    lead: t(
      "Un seul réseau de neurones pose six avions différents, de l’approche jusqu’à l’arrêt complet. Il ne sait pas lequel il pilote, et aucune règle d’atterrissage n’a été programmée.",
      "A single neural network lands six different aircraft, from the approach to a full stop. It does not know which one it flies, and no landing rule was programmed.",
    ),
    sees: t(
      "Pour décider, l’IA lit 30 nombres : la place de la piste, le mouvement et l’inclinaison de l’avion, la direction à suivre, la phase du vol, la position des commandes et la vitesse relative.",
      "To decide, the AI reads 30 numbers: the place of the runway, the movement and the tilt of the aircraft, the direction to follow, the flight phase, the position of the controls and the relative speed.",
    ),
    does: t(
      "Dix fois par seconde, elle règle la profondeur, les ailerons, le palonnier, les gaz et les freins, et décide de sortir le train d’atterrissage.",
      "Ten times a second, it sets the elevator, the ailerons, the rudder, the throttle and the brakes, and decides whether to lower the landing gear.",
    ),
    earns: t(
      "L’IA gagne 10 points quand l’avion s’arrête sur la piste, et jusqu’à 5 de plus si le contact est doux. Un accident lui en retire 5. De petites récompenses l’aident pendant la descente.",
      "The AI earns 10 points when the aircraft stops on the runway, and up to 5 more for a soft touchdown. A crash removes 5. Small rewards help it during the descent.",
    ),
    net: [
      "runway 3 · velocity 3 · attitude 6 · directions 6 · phase 6 · controls 5 · speed_range 1",
      "2 × 128 · tanh",
      t("5 commandes, 1 levier", "5 controls, 1 lever"),
    ],
    advanced: true,
    code: [
      [
        t("Une vitesse relative à chaque avion", "A speed relative to each aircraft"),
        t(
          "Le jeu donne la vitesse de l’avion et ses deux limites du moment. Le bloc « dynamic_range » en fait un seul nombre : −1 à la vitesse minimale, +1 à la vitesse maximale. C’est le cœur de cet exemple.",
          "The game gives the speed of the aircraft and its two limits of the moment. The “dynamic_range” block makes a single number of them: −1 at the minimum speed, +1 at the maximum speed. This is the heart of this example.",
        ),
        "network.json",
      ],
      [
        t("Guider l’IA sans créer d’effet indésirable", "Guiding the AI without side effects"),
        t(
          "L’avion gagne des points quand il se rapproche de la piste et rend ces mêmes points quand il s’en éloigne. Tourner en rond ne lui rapporte donc rien.",
          "The aircraft earns points when it gets closer to the runway and gives the same points back when it moves away. Flying in circles therefore earns nothing.",
        ),
        "path_reward.cpp",
      ],
      [
        t("Un entraînement en 13 niveaux", "Training in 13 levels"),
        t(
          "Les premiers départs se font à moins de 3 km, dans l’axe de la piste. L’IA doit réussir 51 atterrissages sur 60 pour passer à un départ plus éloigné. Les derniers niveaux ajoutent la houle et un pont en mouvement.",
          "The first starts are less than 3 km away, lined up with the runway. The AI must succeed in 51 landings out of 60 to move on to a more distant start. The last levels add swell and a moving deck.",
        ),
        "curriculum.json",
      ],
      [
        t("Un seuil pour chaque avion", "A threshold for each aircraft"),
        t(
          "L’évaluation compte chaque avion à part : une bonne moyenne ne peut pas cacher un avion qui s’écrase.",
          "The evaluation counts each aircraft separately: a good average cannot hide an aircraft that crashes.",
        ),
        "confirmation.json",
      ],
    ],
    proof: t(
      "L’IA réussit 592 atterrissages sur 600, à partir de départs qu’elle n’avait jamais vus : 97 à 100 sur 100 selon l’avion. Dans sept des huit échecs, elle n’a pas sorti le train.",
      "The AI succeeds in 592 landings out of 600, from starting positions it had never seen: 97 to 100 out of 100 depending on the aircraft. In seven of the eight failures, it did not lower the gear.",
    ),
    ideas: [
      t(
        "Pour des voitures, des drones ou des robots de tailles différentes, donnez au réseau des valeurs relatives à chaque machine, puis mélangez les machines pendant l’entraînement.",
        "For cars, drones or robots of different sizes, give the network values relative to each machine, then mix the machines during training.",
      ),
      t(
        "Commencez par Lander, une version plus simple du même problème.",
        "Start with Lander, a simpler version of the same problem.",
      ),
    ],
    demo: "flight",
  },
};
