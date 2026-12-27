"use strict";
// The text of the example pages. Every result was measured with SDK 2.0.1 (storm: 2.0.2, booster: 2.5.0) on games kept out of the training.
// code: [title, text, file, from, to, end]; without from, the whole file.
const examples = {
  walker: {
    name: "Walker",
    tech: "C++ · PPO · MuJoCo",
    film: "replays/walker",
    lead: t(
      "Un robot à deux jambes apprend à marcher, puis à courir. Personne ne lui montre comment : il tombe, recommence, et finit par trouver.",
      "A robot with two legs learns to walk, then to run. Nobody shows it how: it falls, tries again and ends up finding out.",
    ),
    sees: t(
      "19 nombres : la hauteur et l’inclinaison du corps, l’angle et la vitesse de chaque articulation, et le tempo d’un métronome.",
      "19 numbers: the height and the lean of the body, the angle and the speed of each joint, and the beat of a metronome.",
    ),
    does: t(
      "6 moteurs, trois par jambe : hanche, genou, cheville. Chacun reçoit une force entre −1 et 1, quarante fois par seconde.",
      "6 motors, three for each leg: hip, knee, ankle. Each gets a force between −1 and 1, forty times a second.",
    ),
    earns: t(
      "Des points pour avancer, rester debout et balancer les jambes en rythme. Un petit coût quand il force sur ses moteurs.",
      "Points for moving forward, staying up and swinging the legs in rhythm. A small cost when it strains its motors.",
    ),
    net: ["body 19", "2 × 64 · tanh", t("6 moteurs", "6 motors")],
    code: [
      [
        t("Le programme garde sa boucle", "The program keeps its loop"),
        t(
          "Act donne les forces des moteurs, le robot joue 25 millisecondes de physique, Learn reçoit les points. Tomber est une vraie fin ; arriver au bout du temps n’en est pas une.",
          "Act gives the forces of the motors, the robot plays 25 milliseconds of physics, Learn gets the points. A fall is a real end; running out of time is not.",
        ),
        "main.cpp",
        "while (agent.Learning())",
        "best = std::max",
        "\n    // …\n}",
      ],
      [
        t("Ce qui rapporte, en une ligne", "What it earns, in one line"),
        t(
          "La vitesse paie jusqu’à la vitesse voulue, puis de moins en moins. Le dernier terme paie la bonne jambe devant à chaque temps : sans lui, le robot boite.",
          "Speed pays up to the wanted speed, then less and less. The last term pays the right leg in front on each beat: without it, the robot limps.",
        ),
        "robot.hpp",
        "double const speed =",
        "return {speed",
      ],
      [
        t("Les poids sont dans task.json", "The weights are in task.json"),
        t(
          "Changez un poids, relancez : le code ne bouge pas. Studio peut aussi les changer pendant l’entraînement.",
          "Change a weight and run again: the code stays the same. Studio can also change them during training.",
        ),
        "task.json",
        '"rewards"',
        '"Swings its legs in turn"',
        "\n      …\n",
      ],
    ],
    run: "cmake --build build --config Release\n./walker . --gait run\n./walker . --gait run --watch",
    proof: t(
      "92 mètres en 25 secondes, en moyenne sur 10 essais, sans tomber une seule fois, après 200 mises à jour.",
      "92 metres in 25 seconds, on average over 10 tries, without a single fall, after 200 updates.",
    ),
    ideas: [
      t(
        "Lancez --gait limp : sans métronome, regardez-le inventer une démarche bancale.",
        "Run --gait limp: with no metronome, watch it invent a lame walk.",
      ),
      t(
        "Doublez le poids de « Effort » : court-il encore aussi vite ?",
        "Double the weight of “Effort”: does it still run as fast?",
      ),
    ],
  },
  booster: {
    name: "Booster",
    tech: "C++ · PPO",
    film: "replays/booster",
    lead: t(
      "Un booster tombe à plat de 900 mètres, se redresse, freine, et s’arrête entre les bras d’une tour. Un seul réseau fait tout le vol.",
      "A booster falls flat from 900 metres, turns upright, brakes, and stops between the arms of a tower. One network flies it all.",
    ),
    sees: t(
      "8 nombres : sa position, sa vitesse, son inclinaison, sa poussée et son carburant. Le vent n’en fait pas partie.",
      "8 numbers: its position, its speed, its tilt, its thrust and its fuel. The wind is not one of them.",
    ),
    does: t(
      "Deux choix, cinq fois par seconde : le moteur, coupé, à moitié ou à fond, et le sens dans lequel tourner.",
      "Two choices, five times a second: the motor, off, half or full, and which way to turn.",
    ),
    earns: t(
      "+8 quand les bras le rattrapent. Sinon, une perte qui grandit avec le choc. De petits points guident l’approche.",
      "+8 when the arms catch it. Otherwise a loss that grows with the hit. Small points guide the approach.",
    ),
    net: [
      "position 2 · speed 2 · body 4",
      "2 × 64 · relu",
      t("moteur 3 · rotation 3", "motor 3 · turn 3"),
    ],
    code: [
      [
        t("Deux choix deviennent un mouvement", "Two choices become a move"),
        t(
          "Au-dessus de 550 m, le moteur est verrouillé et les volets tiennent le booster à plat. Plus bas, l’IA est seule.",
          "Above 550 m, the motor is locked and the flaps hold the booster flat. Below, the AI is alone.",
        ),
        "environment.cpp",
        "double const motor",
        "Move(fuel_ > 0.0",
        "\n    }\n}",
      ],
      [
        t("Ce que « rattrapé » veut dire", "What “caught” means"),
        t(
          "Les bras sont stricts : 1,5 m d’écart, 2,5 m/s, 5 degrés. Tout est vérifié à la même ligne.",
          "The arms are strict: 1.5 m off centre, 2.5 m/s, 5 degrees. One line checks it all.",
        ),
        "environment.cpp",
        "caught_ = arrived",
        "std::abs(tilt_)",
      ],
      [
        t("Commencer par la fin", "Start with the end"),
        t(
          "D’abord les derniers mètres, puis se redresser, puis se retourner, et enfin la chute entière. Les exercices déjà réussis reviennent, pour ne rien oublier.",
          "First the last metres, then standing up, then the flip, and at last the whole fall. The exercises already passed come back, so that nothing is forgotten.",
        ),
        "curriculum.json",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 300 --history-every 10\nppokit-run eval --project . --suite booster_confirmation --best --replay\nppokit-viewer --view booster_visualiser --replay checkpoints/evaluation_booster_confirmation.ppkr",
    proof: t(
      "253 vols rattrapés sur 256 jamais vus, après 18 secondes d’entraînement. Huit entraînements avec huit graines : entre 98 et 100 sur 100 à chaque fois.",
      "253 flights caught out of 256 it had never seen, after 18 seconds of training. Eight trainings with eight seeds: between 98 and 100 out of 100 each time.",
    ),
    ideas: [
      t(
        "Baissez Ignition dans environment.cpp : jusqu’où peut-elle attendre pour se redresser ?",
        "Lower Ignition in environment.cpp: how late can it turn upright?",
      ),
      t(
        "C’est un jeu : sa physique est simplifiée, et ce n’est pas la maquette d’un vrai véhicule.",
        "This is a game: its physics is simplified, and it is not a model of a real vehicle.",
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
      "Un robot doit attraper une étoile de l’autre côté d’un mur. La seule porte est étroite et change de place à chaque partie.",
      "A robot must catch a star on the other side of a wall. The only door is narrow and moves in every game.",
    ),
    sees: t(
      "5 nombres : sa position, le chemin vers l’étoile et la hauteur de la porte par rapport à lui.",
      "5 numbers: its position, the way to the star and the height of the door relative to itself.",
    ),
    does: t(
      "Un choix par pas : gauche, droite, haut ou bas.",
      "One choice per step: left, right, up or down.",
    ),
    earns: t(
      "+1 pour l’étoile, −1 s’il touche un mur, et −0,005 à chaque pas pour ne pas traîner.",
      "+1 for the star, −1 when it touches a wall, and −0.005 at every step so that it does not dawdle.",
    ),
    net: [
      "robot 2 · star 2 · door 1",
      "2 × 32 · tanh",
      t("4 directions", "4 directions"),
    ],
    code: [
      [
        t("Un pas de jeu", "One step of the game"),
        t(
          "L’action est un numéro. Le code bouge le robot, regarde s’il a gagné ou heurté le mur, puis remplit un point par ligne de « rewards ».",
          "The action is a number. The code moves the robot, checks whether it won or hit the wall, then fills one reward per line of “rewards”.",
        ),
        "environment.cpp",
        "StepEnd Step(",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Ce que l’IA voit", "What the AI sees"),
        t(
          "Les distances partent du robot, pas du coin de l’écran. Ce qu’il apprend à un endroit vaut alors partout.",
          "Distances start from the robot, not from the corner of the screen. What it learns in one place then holds everywhere.",
        ),
        "environment.cpp",
        "observation[0] = static_cast<float>(robotX_)",
        "observation[4]",
      ],
      [
        t("Une porte qui rétrécit", "A door that shrinks"),
        t(
          "Quatre niveaux. La porte commence grande ouverte et finit étroite. L’IA passe au suivant quand elle réussit 80 % de ses parties, 95 % à l’examen final.",
          "Four levels. The door starts wide open and ends narrow. The AI moves on when it wins 80% of its games, 95% in the final exam.",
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
      "99,2 % d’étoiles attrapées sur 256 parties jamais vues, avec la porte étroite, après 270 mises à jour.",
      "99.2% of the stars caught in 256 games it had never seen, with the narrow door, after 270 updates.",
    ),
    ideas: [
      t(
        "Mettez la porte étroite dès le premier niveau, puis comparez les courbes.",
        "Make the door narrow from the first level, then compare the curves.",
      ),
      t(
        "Ajoutez une deuxième porte dans Reset, et sa position dans « observation ».",
        "Add a second door in Reset, and its position in “observation”.",
      ),
    ],
    lesson: true,
  },
  storm: {
    name: t("L’orage", "The storm"),
    tech: "C++ · PPO · LSTM",
    film: "replays/storm",
    lead: t(
      "Un éclair montre les trois prochains passages pendant un dixième de seconde. Puis le vaisseau les franchit dans le noir, de mémoire.",
      "A flash shows the next three gaps for a tenth of a second. Then the ship flies through them in the dark, from memory.",
    ),
    sees: t(
      "7 nombres : sa place, sa vitesse, la distance du prochain mur, la lumière et trois passages. Les quatre derniers valent zéro dans le noir.",
      "7 numbers: its place, its speed, the distance to the next wall, the light and three gaps. The last four are zero in the dark.",
    ),
    does: t(
      "Un choix, dix fois par seconde : gauche, tout droit ou droite.",
      "One choice, ten times a second: left, straight ahead or right.",
    ),
    earns: t(
      "+1 par mur franchi, −1 s’il percute. Et un peu de points quand il se rapproche du passage.",
      "+1 for each wall passed, −1 for a crash. And a few points when it gets closer to the gap.",
    ),
    net: [
      "ship 2 · wall 1 · flash 4",
      "LSTM 32 → 64 · tanh",
      t("3 directions", "3 directions"),
    ],
    code: [
      [
        t(
          "Un pas de lumière, dix-sept de nuit",
          "One step of light, seventeen of night",
        ),
        t(
          "Hors de l’éclair, l’IA reçoit des zéros. Rien de ce qu’elle voit ne dit où passer : il faut s’en souvenir.",
          "Outside the flash, the AI gets zeros. Nothing it sees says where to go: it must remember.",
        ),
        "environment.cpp",
        "bool const light",
        "gaps_[wall + i]) : 0.0F;",
        "\n        }",
      ],
      [
        t("Le LSTM, une seule ligne", "The LSTM, a single line"),
        t(
          "La mémoire ne reçoit que ce qui mérite d’être retenu : l’éclair et la distance du mur. Ce qui se voit toujours la contourne.",
          "The memory only gets what is worth keeping: the flash and the distance to the wall. What is always visible goes around it.",
        ),
        "network.json",
        '"seen":   {',
        '"now":    { "type": "concat" }',
        "\n      …",
      ],
      [
        t("Apprendre assez loin en arrière", "Learn far enough back"),
        t(
          "Un éclair doit servir pendant 18 pas. L’entraînement cherche les causes sur sequence_length pas : 32 suffisent, 8 non.",
          "A flash must last for 18 steps. The training looks for causes over sequence_length steps: 32 are enough, 8 are not.",
        ),
        "training.json",
        '"rollout_steps"',
        '"sequence_length": 32',
        "\n    …",
      ],
      [
        t("Garder la mémoire, en C", "Keep the memory, in C"),
        t(
          "Une fois l’IA exportée, sa mémoire est dans « state ». Votre programme en garde un par vaisseau et le remet à zéro à chaque partie.",
          "Once the AI is exported, its memory is in “state”. Your program keeps one for each ship and resets it at each game.",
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
      "Avec le LSTM : 98 à 99 % de trajets complets sur 1 024 parties jamais vues, pour cinq entraînements. Sans lui, même avec un réseau plus gros : aucun.",
      "With the LSTM: 98 to 99% of complete flights in 1,024 games never seen, over five trainings. Without it, even with a larger network: none.",
    ),
    ideas: [
      t(
        "Remplacez « lstm » par « gru » : plus léger, il réussit aussi bien ici.",
        "Replace “lstm” with “gru”: lighter, it does as well here.",
      ),
      t(
        "Mettez sequence_length à 8 et regardez l’IA oublier.",
        "Set sequence_length to 8 and watch the AI forget.",
      ),
      t(
        "Lancez read_memory.py, dans le ZIP : il efface, échange et lit la mémoire de votre pilote.",
        "Run read_memory.py, in the ZIP: it erases, exchanges and reads the memory of your pilot.",
      ),
    ],
    lesson: true,
  },
  starteam: {
    name: "Starteam",
    tech: "C++ · MAPPO",
    film: "replays/starteam",
    lead: t(
      "Deux robots, une étoile, une porte qui ne reste ouverte que si quelqu’un tient le bouton. Aucun ne peut gagner seul.",
      "Two robots, one star, a door that stays open only while someone holds the button. Neither can win alone.",
    ),
    sees: t(
      "10 nombres par robot : sa position, celle de son équipier, l’étoile, la porte (ouverte ou non) et le bouton.",
      "10 numbers per robot: its position, its mate’s, the star, the door (open or not) and the button.",
    ),
    does: t(
      "Un choix par robot : quatre directions, ou rester sur place.",
      "One choice per robot: four directions, or stay where it is.",
    ),
    earns: t(
      "Les deux gagnent ou perdent ensemble : +1 pour l’étoile, −1 pour un choc, −0,005 par pas.",
      "They win or lose together: +1 for the star, −1 for a crash, −0.005 per step.",
    ),
    net: ["me 2 · mate 2 · room 6", "2 × 32 · tanh", t("5 choix", "5 choices")],
    code: [
      [
        t("Les points sont communs", "The points are shared"),
        t(
          "Chaque robot reçoit la même récompense. C’est ce qui pousse l’un à tenir le bouton pendant que l’autre va chercher l’étoile.",
          "Each robot gets the same reward. This is what makes one hold the button while the other fetches the star.",
        ),
        "environment.cpp",
        "StepEnd Step(float const* actions",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Chacun sa vue", "Each its own view"),
        t(
          "Une ligne de nombres par robot, toujours vue de lui : « me » puis « mate ». Un seul réseau suffit pour les deux.",
          "One row of numbers per robot, always seen from itself: “me” then “mate”. A single network is enough for both.",
        ),
        "environment.cpp",
        "Robot const& me = robots_[i];",
        "seen[9]",
      ],
      [
        t("Un entraîneur voit toute l’équipe", "A coach sees the whole team"),
        t(
          "Pendant l’entraînement, un second réseau, le critique, reçoit les vues des deux robots. Il ne sert plus pendant le jeu. C’est MAPPO.",
          "During training a second network, the critic, gets the views of both robots. It is not used while playing. This is MAPPO.",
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
      "96,1 % d’étoiles attrapées sur 256 parties jamais vues, après 270 mises à jour.",
      "96.1% of the stars caught in 256 games it had never seen, after 270 updates.",
    ),
    ideas: [
      t(
        "Ne payez que le robot qui touche l’étoile : l’entraide disparaît-elle ?",
        "Pay only the robot that touches the star: does the teamwork disappear?",
      ),
      t(
        "Ajoutez un second bouton : la porte ne s’ouvre que si les deux sont tenus.",
        "Add a second button: the door opens only when both are held.",
      ),
    ],
    lesson: true,
  },
  pong: {
    name: "Pong",
    tech: "Studio · PPO",
    film: "replays/pong",
    lead: t(
      "Le premier exemple à lancer : une raquette apprend à renvoyer la balle. Le jeu est fourni, il n’y a rien à programmer.",
      "The first example to run: a paddle learns to return the ball. The game comes with PPOStudio, there is nothing to program.",
    ),
    sees: t(
      "5 nombres : la position et la vitesse de la balle, et la place de la raquette.",
      "5 numbers: the position and the speed of the ball, and the place of the paddle.",
    ),
    does: t(
      "Un choix par pas : gauche, droite ou ne pas bouger.",
      "One choice per step: left, right or stay.",
    ),
    earns: t(
      "+1 pour une balle renvoyée, −1 pour une balle manquée. Cinq renvois gagnent la partie.",
      "+1 for a ball returned, −1 for a ball missed. Five returns win the game.",
    ),
    net: ["ball 4 · paddle 1", "2 × 32 · tanh", t("3 choix", "3 choices")],
    code: [
      [
        t("Le jeu décrit à l’IA", "The game described to the AI"),
        t(
          "Trois blocs suffisent : ce qu’elle voit, ce qu’elle fait, ce qui rapporte. Studio les affiche et les modifie sans ouvrir le fichier.",
          "Three blocks are enough: what it sees, what it does, what it earns. Studio shows and edits them without opening the file.",
        ),
        "task.json",
        '"observation"',
        '"paddle"',
        "\n}",
      ],
      [
        t("Le réseau", "The network"),
        t(
          "Deux petites couches de 32 neurones. Dans Studio, ce fichier est un dessin : des blocs reliés par des fils.",
          "Two small layers of 32 neurons. In Studio, this file is a drawing: blocks joined by wires.",
        ),
        "network.json",
      ],
      [
        t("Une balle de plus en plus rapide", "A faster and faster ball"),
        t(
          "Deux niveaux : balle lente, puis balle rapide. L’IA change de niveau quand elle gagne 8 parties sur 10.",
          "Two levels: a slow ball, then a fast one. The AI moves on when it wins 8 games out of 10.",
        ),
        "curriculum.json",
      ],
    ],
    run: "ppokit-studio",
    runText: t(
      "Ouvrez Studio et choisissez « Watch an AI learn Pong » : l’entraînement se lance en un clic.",
      "Open Studio and choose “Watch an AI learn Pong”: training starts in one click.",
    ),
    proof: t(
      "64 parties gagnées sur 64, jamais vues à l’entraînement.",
      "64 games won out of 64, never seen in training.",
    ),
    ideas: [
      t(
        "Agrandissez le réseau dans Studio, puis comparez les deux courbes.",
        "Make the network larger in Studio, then compare the two curves.",
      ),
      t(
        "Passez « Miss » à 0 : l’IA apprend-elle encore à ne pas manquer ?",
        "Set “Miss” to 0: does the AI still learn not to miss?",
      ),
    ],
    lesson: true,
  },
  lander: {
    name: "Lander",
    tech: "C++ · PPO",
    film: "replays/lander",
    lead: t(
      "Un vaisseau tombe vers sa plateforme. Un seul bouton, le moteur, et peu de carburant : il faut freiner au bon moment.",
      "A ship falls towards its pad. A single button, the motor, and little fuel: it must brake at the right time.",
    ),
    sees: t(
      "3 nombres : la hauteur, la vitesse et le carburant restant.",
      "3 numbers: the height, the speed and the fuel left.",
    ),
    does: t(
      "Un choix par pas : moteur allumé ou éteint.",
      "One choice per step: motor on or off.",
    ),
    earns: t(
      "+1 pour un atterrissage en douceur. Un choc coûte d’autant plus qu’il est violent, et le carburant coûte un peu.",
      "+1 for a soft landing. A crash costs more when it is harder, and fuel costs a little.",
    ),
    net: ["ship 3", "2 × 32 · tanh", t("moteur : 0 ou 1", "motor: 0 or 1")],
    code: [
      [
        t("Tout le jeu tient dans Step", "The whole game is in Step"),
        t(
          "La gravité, le moteur, la fin de partie. Un choc plus doux coûte moins : même en échouant, l’IA sent qu’elle progresse.",
          "Gravity, the motor, the end of the game. A softer crash costs less: even when it fails, the AI feels its progress.",
        ),
        "environment.cpp",
        "StepEnd Step(",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Une image, sans ralentir", "A picture, without slowing down"),
        t(
          "Le visualiseur dessine le vaisseau à partir de « world ». Le même code montre une partie en direct ou une rediffusion.",
          "The viewer draws the ship from “world”. The same code shows a live game or a replay.",
        ),
        "visualiser.cpp",
        "void Render(Canvas const& canvas)",
        "fuel ",
        "\n    // …\n}",
      ],
      [
        t("L’examen", "The exam"),
        t(
          "Des départs fixés d’avance, qui ne servent jamais à l’entraînement.",
          "Starts chosen in advance, which never serve the training.",
        ),
        "eval/confirmation.json",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 100\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "64 atterrissages réussis sur 64 départs jamais vus, après 20 mises à jour.",
      "64 soft landings out of 64 starts it had never seen, after 20 updates.",
    ),
    ideas: [
      t(
        "Montez « Gravity » : à partir de quand le moteur ne suffit-il plus ?",
        "Raise “Gravity”: from what value is the motor too weak?",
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
      "Des balles tombent, un panier les attrape. L’exemple le plus court pour voir comment l’IA prend la place du clavier.",
      "Balls fall, a basket catches them. The shortest example of an AI that takes the place of the keyboard.",
    ),
    sees: t(
      "3 nombres : la place du panier, celle de la balle et sa hauteur.",
      "3 numbers: the place of the basket, that of the ball and its height.",
    ),
    does: t("Une touche : gauche ou droite.", "One key: left or right."),
    earns: t(
      "+1 par balle attrapée, −1 par balle manquée. Dix balles gagnent la partie.",
      "+1 for each ball caught, −1 for each ball missed. Ten balls win the game.",
    ),
    net: ["game 3", "2 × 64 · relu", t("gauche ou droite", "left or right")],
    code: [
      [
        t(
          "Le jeu ne sait rien de PPOStudio",
          "The game knows nothing of PPOStudio",
        ),
        t(
          "Une fonction avance la partie avec une touche. C’est exactement ce que ferait un joueur.",
          "One function moves the game forward with a key. It is exactly what a player would do.",
        ),
        "main.cpp",
        "void Step(int key)",
        "over_ = ++caught_ == 10;",
        "\n    DropBall();\n}",
      ],
      [
        t("Deux lignes la branchent", "Two lines plug it in"),
        t(
          "Act remplace la lecture du clavier. Learn dit ce que l’action a donné. Tout le reste de la boucle est inchangé.",
          "Act replaces reading the keyboard. Learn says what the action gave. The rest of the loop is unchanged.",
        ),
        "main.cpp",
        "float key = 0.F;",
        "game.Over() ?",
      ],
      [
        t("Le démarrage", "The start"),
        t(
          "Le dossier du projet, le nombre de mises à jour, et c’est parti. Avec --play, l’IA joue sans plus apprendre.",
          "The project folder, the number of updates, and off it goes. With --play, the AI plays and no longer learns.",
        ),
        "main.cpp",
        "ppokit::host::AgentOptions options;",
        "options.updates = 100;",
      ],
    ],
    build: true,
    run: "./catch .\n./catch . --play",
    proof: t(
      "1 000 balles attrapées sur 1 000, après 100 mises à jour. Même résultat trois fois de suite.",
      "1,000 balls caught out of 1,000, after 100 updates. Same result three times in a row.",
    ),
    ideas: [
      t(
        "Faites tomber les balles deux fois plus vite. Attention : certaines deviennent impossibles à rejoindre.",
        "Make the balls fall twice as fast. Careful: some can no longer be reached.",
      ),
      t(
        "Ajoutez une troisième touche, « ne pas bouger ».",
        "Add a third key, “do not move”.",
      ),
    ],
  },
  cart: {
    name: "Cart",
    tech: "C++ · PPO",
    film: "replays/cart",
    lead: t(
      "Un wagonnet doit s’arrêter pile sur la marque. Foncer ne suffit pas : il faut aussi savoir freiner.",
      "A cart must stop right on the mark. Rushing is not enough: it must also know how to brake.",
    ),
    sees: t(
      "2 nombres : sa position et sa vitesse.",
      "2 numbers: its position and its speed.",
    ),
    does: t(
      "Une poussée réglable, entre −1 et 1. C’est une valeur continue, comme un volant ou une gâchette.",
      "A push it can adjust, between −1 and 1. It is a continuous value, like a wheel or a trigger.",
    ),
    earns: t(
      "+1 quand il s’arrête sur la marque. Un petit coût tant qu’il en est loin.",
      "+1 when it stops on the mark. A small cost as long as it is far away.",
    ),
    net: ["cart 2", "2 × 32 · tanh", t("poussée", "push")],
    code: [
      [
        t("Une action continue", "A continuous action"),
        t(
          "« gaussian » donne une valeur réglable. Bornez-la toujours : pendant l’exploration, elle peut dépasser un peu.",
          "“gaussian” gives a value that can be adjusted. Always clamp it: while exploring, it can go a little past its bounds.",
        ),
        "environment.cpp",
        "StepEnd Step(float const* action",
        "return steps_ == StepLimit",
        "\n}",
      ],
      [
        t("Le contrat", "The contract"),
        t(
          "Le fichier entier : 19 lignes pour décrire le problème à l’IA.",
          "The whole file: 19 lines to describe the problem to the AI.",
        ),
        "task.json",
      ],
      [
        t("Une ligne exporte le jeu", "One line exports the game"),
        t(
          "PPOStudio charge la classe et vérifie que ses tailles correspondent à task.json.",
          "PPOStudio loads the class and checks that its sizes match task.json.",
        ),
        "environment.cpp",
        "// Exports the class",
        "PPOKIT_ENVIRONMENT",
      ],
    ],
    build: true,
    run: "ppokit-run train --project . --updates 100\nppokit-run eval --project .\nppokit-run export --project . --output agent.h",
    proof: t(
      "64 arrêts réussis sur 64 départs, après 100 mises à jour. Exportée en C, l’IA tient dans 4 744 octets : c’est ce fichier C qui joue dans le film.",
      "64 stops out of 64 starts, after 100 updates. Exported to C, the AI fits in 4,744 bytes: this C file plays in the film.",
    ),
    ideas: [
      t(
        "Rendez la marque deux fois plus petite.",
        "Make the mark half as wide.",
      ),
      t(
        "Tirez au sort la place de la marque, et ajoutez-la à « observation ».",
        "Draw the place of the mark at random, and add it to “observation”.",
      ),
    ],
  },
  flappy: {
    name: "Flappy Bird",
    tech: "Python · PPO",
    film: "replays/flappy1",
    lead: t(
      "Un jeu trouvé sur internet, branché avec une seule fonction Python. Pas de C++, rien à compiler.",
      "A game found on the internet, plugged in with a single Python function. No C++, nothing to build.",
    ),
    sees: t(
      "12 nombres : la place des trois prochains tuyaux, la hauteur, la vitesse et l’angle de l’oiseau.",
      "12 numbers: the place of the next three pipes, the height, the speed and the angle of the bird.",
    ),
    does: t(
      "Un choix par image : battre des ailes ou non.",
      "One choice per frame: flap or not.",
    ),
    earns: t(
      "Les points du jeu lui-même. Rien n’a été réécrit.",
      "The points of the game itself. Nothing was rewritten.",
    ),
    net: [
      "pipes 9 · bird 3",
      "2 × 64 · relu",
      t("voler ou non", "flap or not"),
    ],
    code: [
      [
        t("Tout le branchement", "The whole plug"),
        t(
          "make() rend un jeu au format Gymnasium, celui de centaines de jeux Python. PPOStudio l’appelle pour s’entraîner, et avec render_mode pour l’afficher.",
          "make() returns a game in the Gymnasium format, shared by hundreds of Python games. PPOStudio calls it to train, and with render_mode to show it.",
        ),
        "game.py",
        "import flappy_bird_gymnasium",
        "score_limit=20)",
      ],
      [
        t("Nommer ce que le jeu envoie", "Name what the game sends"),
        t(
          "Le jeu donne 12 nombres dans un ordre fixe. On les nomme ici. « normalize » les ramène à une échelle commune.",
          "The game gives 12 numbers in a fixed order. They get a name here. “normalize” brings them to a common scale.",
        ),
        "task.json",
        '"observation"',
        '"rewards"',
        "\n    …",
      ],
      [
        t("Dire où est le jeu", "Say where the game is"),
        t(
          "Un fichier .py à la place de la bibliothèque C++.",
          "A .py file instead of the C++ library.",
        ),
        "project.json",
        '"libraries"',
        '"libraries"',
      ],
    ],
    python: "flappy-bird-gymnasium==0.4.0",
    run: "ppokit-run train --project . --updates 300 --until-passed flappy_validation\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "18,4 tuyaux passés sur 20 en moyenne, sur 64 parties jamais vues, après 60 mises à jour. 55 parties sur 64 vont au bout.",
      "18.4 pipes passed out of 20 on average, in 64 games it had never seen, after 60 updates. 55 games out of 64 go to the end.",
    ),
    ideas: [
      t(
        "Resserrez les tuyaux avec pipe_gap.",
        "Bring the pipes closer with pipe_gap.",
      ),
      t(
        "Jouez vous-même : le fichier play_yourself.py est dans le ZIP.",
        "Play it yourself: the file play_yourself.py is in the ZIP.",
      ),
    ],
    lesson: true,
  },
  apex: {
    name: "Apex",
    tech: "Python · PPO",
    film: "replays/apex",
    lead: t(
      "Une voiture de course apprend à piloter en une à deux minutes. Le circuit change à chaque partie : elle ne peut pas l’apprendre par cœur.",
      "A racing car learns to drive in one to two minutes. The circuit changes in every game: it cannot learn it by heart.",
    ),
    sees: t(
      "8 nombres : sa place sur la route, son cap, trois points de la route devant elle, sa vitesse, sa rotation et son dernier coup de volant.",
      "8 numbers: its place on the road, its heading, three points of the road ahead, its speed, its spin and its last turn of the wheel.",
    ),
    does: t(
      "Un choix entre sept positions du volant, dix fois par seconde. Une règle simple tient les pédales.",
      "One choice between seven positions of the wheel, ten times a second. A simple rule holds the pedals.",
    ),
    earns: t(
      "100 points pour toute la route, répartis morceau par morceau. +10 pour le tour fini, −10 pour une sortie de route.",
      "100 points for the whole road, shared out piece by piece. +10 for the finished lap, −10 for leaving the road.",
    ),
    net: [
      "road 5 · car 3",
      "2 × 48 · tanh",
      t("7 positions du volant", "7 positions of the wheel"),
    ],
    code: [
      [
        t("Voir la route en nombres", "See the road as numbers"),
        t(
          "Le jeu montre une image. Huit nombres suffisent, et l’IA apprend bien plus vite. Tous sont ramenés entre −1 et 1.",
          "The game shows a picture. Eight numbers are enough, and the AI learns much faster. All are brought between −1 and 1.",
        ),
        "game.py",
        "        seen = [",
        "return numpy.clip(numpy.array(seen, numpy.float32), -1.0, 1.0)",
      ],
      [
        t("Tenir les pédales", "Hold the pedals"),
        t(
          "Une règle écrite à la main freine avant les virages. L’IA n’apprend que le volant.",
          "A hand-written rule brakes before the bends. The AI only learns the wheel.",
        ),
        "game.py",
        "    def pedals(self):",
        "(self.speed - wanted) / 30)",
      ],
      [
        t("Compter les points", "Count the points"),
        t(
          "Un tour fini ou une sortie de route termine la partie. La minute écoulée la coupe seulement : PPOStudio fait la différence.",
          "A finished lap or leaving the road ends the game. The minute running out only cuts it: PPOStudio tells the two apart.",
        ),
        "game.py",
        "        lost = abs(self.offset)",
        "self.time >= TIME_LIMIT, self.score(lap)",
      ],
      [
        t("Garder le plus rapide", "Keep the fastest"),
        t(
          "Un examen sur 16 circuits toutes les 5 mises à jour. Le meilleur pilote finit le plus de tours, puis va le plus vite.",
          "An exam on 16 circuits every 5 updates. The best driver finishes the most laps, then goes the fastest.",
        ),
        "eval/apex_validation.json",
        '"gates"',
        '"best"',
        "\n    …",
      ],
    ],
    python: '"gymnasium[box2d]==1.4.0"',
    runText: t(
      "Téléchargez PPOStudio et le ZIP de l’exemple, puis ouvrez un terminal dans son dossier. Il faut Python 3.10 à 3.13. Le jeu s’installe dans ce dossier seulement : PPOStudio n’en a pas besoin.",
      "Download PPOStudio and the ZIP of the example, then open a terminal in its folder. You need Python 3.10 to 3.13. The game installs in this folder only: PPOStudio does not need it.",
    ),
    run: "ppokit-run train --project . --updates 60 --history-every 5\nppokit-run eval --project . --suite apex_confirmation --best\nppokit-run play --project . --best",
    proof: t(
      "64 tours finis sur 64 circuits jamais vus, en 22,0 secondes en moyenne. Avant l’entraînement : aucun tour, 2 % de la route.",
      "64 laps finished on 64 circuits it had never seen, in 22.0 seconds on average. Before the training: no lap, 2% of the road.",
    ),
    ideas: [
      t(
        "Gagnez du temps : changez la vitesse voulue dans pedals(), puis entraînez de nouveau.",
        "Go faster: change the wanted speed in pedals(), then train again.",
      ),
      t(
        "Emportez le pilote en C99 : pilot.c et drive_with_c.py, dans le ZIP, le font rouler sans PPOStudio.",
        "Take the driver away as C99: pilot.c and drive_with_c.py, in the ZIP, make it race without PPOStudio.",
      ),
      t(
        "Le jeu d’origine est CarRacing-v3 de Gymnasium, créé par Oleg Klimov (licence MIT). Le film est une vraie course, redessinée en 3D.",
        "The original game is CarRacing-v3 of Gymnasium, created by Oleg Klimov (MIT License). The film is a real race, drawn again in 3D.",
      ),
    ],
    lesson: true,
  },
  flappyteam: {
    name: t("Flappy en équipe", "Flappy team"),
    tech: "Python · MAPPO",
    film: "replays/flappy",
    lead: t(
      "Deux oiseaux passent les mêmes tuyaux en même temps, sans jamais se toucher. Si l’un tombe, l’équipe perd.",
      "Two birds go through the same pipes at the same time and never touch. If one falls, the team loses.",
    ),
    sees: t(
      "14 nombres par oiseau : les tuyaux, son propre vol, la distance et la vitesse de son équipier.",
      "14 numbers per bird: the pipes, its own flight, the distance and the speed of its mate.",
    ),
    does: t(
      "Chaque oiseau choisit : battre des ailes ou non.",
      "Each bird chooses: flap or not.",
    ),
    earns: t(
      "Le score du moins bon des deux, et −1 pour tous si l’un tombe ou s’ils se touchent.",
      "The score of the weaker of the two, and −1 for all when one falls or when they touch.",
    ),
    net: [
      "pipes 9 · bird 3 · mate 2",
      "2 × 64 · relu",
      t("voler ou non", "flap or not"),
    ],
    code: [
      [
        t("Deux joueurs, un seul résultat", "Two players, one result"),
        t(
          "Le jeu reçoit une action par oiseau et rend un dictionnaire par oiseau : c’est le format PettingZoo parallèle.",
          "The game gets one action per bird and returns one dictionary per bird: it is the parallel PettingZoo format.",
        ),
        "game.py",
        "def step(self, actions):",
        "{name: team_lost for name in everyone}",
      ],
      [
        t("Voir son équipier", "See the mate"),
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
          "« agents » dit combien ils sont. Un seul réseau joue pour les deux.",
          "“agents” says how many there are. A single network plays for both.",
        ),
        "task.json",
        '"agents"',
        '"agents"',
      ],
    ],
    python: "flappy-bird-gymnasium==0.4.0",
    run: "ppokit-run train --project . --updates 300 --until-passed flappyteam_validation\nppokit-run eval --project .\nppokit-run play --project .",
    proof: t(
      "19,6 tuyaux passés sur 20 en moyenne, sur 64 parties jamais vues, après 140 mises à jour. 60 parties sur 64 vont au bout.",
      "19.6 pipes passed out of 20 on average, in 64 games it had never seen, after 140 updates. 60 games out of 64 go to the end.",
    ),
    ideas: [
      t(
        "Retirez « mate » : combien de temps volent-ils avant de se toucher ?",
        "Remove “mate”: how long do they fly before they touch?",
      ),
      t(
        "Resserrez les tuyaux pour les obliger à passer l’un après l’autre.",
        "Bring the pipes closer so that they must pass one after the other.",
      ),
    ],
  },
  pilot: {
    name: t("Cloudbreak, le pilote", "Cloudbreak, the pilot"),
    tech: t("Démo avancée · PPO", "Advanced demo · PPO"),
    film: "tour/cloudbreak-pilot",
    lead: t(
      "Un réseau tient les commandes d’un jet de jeu d’arcade. On lui donne une direction, il y va et il y reste. Les anneaux orange montrent la route demandée.",
      "A network holds the controls of an arcade jet. It is given a direction, goes there and stays there. The orange rings show the route it was asked to fly.",
    ),
    sees: t(
      "31 nombres : son vol, ses commandes, l’écart avec le but reçu, le sol et le plafond.",
      "31 numbers: its flight, its controls, how far it is from the goal, the floor and the ceiling.",
    ),
    does: t(
      "4 commandes continues, dix fois par seconde : tangage, roulis, lacet et gaz.",
      "4 continuous controls, ten times a second: pitch, roll, yaw and power.",
    ),
    earns: t(
      "De petits points à chaque instant passé près du bon cap, de la bonne pente et de la bonne vitesse. −1 si l’avion est perdu.",
      "Small points for every moment near the right heading, climb and speed. −1 when the aircraft is lost.",
    ),
    net: [
      "flight 13 · controls 4 · goal 6 · navigation 2 · directions 6",
      "2 × 128 · tanh",
      t("4 commandes", "4 controls"),
    ],
    advanced: true,
    code: [
      [
        t("Le but est une observation", "The goal is an observation"),
        t(
          "Le pilote ne sait pas où il est sur la carte. Il voit seulement l’écart avec le but et sa direction vue du cockpit : ce qu’il apprend vaut partout.",
          "The pilot does not know where it is on the map. It only sees how far off the goal is and its direction from the cockpit: what it learns holds everywhere.",
        ),
        "task.json",
      ],
      [
        t("Payer la précision", "Pay for precision"),
        t(
          "Sur le but, 1. À 5° d’écart, la moitié. Loin, presque rien, mais jamais zéro : se rapprocher rapporte toujours un peu plus.",
          "On the goal, 1. At 5° off, a half. Far away, almost nothing, but never zero: getting closer always pays a little more.",
        ),
        "reward.cpp",
      ],
      [
        t("16 niveaux", "16 levels"),
        t(
          "D’abord voler droit, puis une chose à la fois, puis tout ensemble. Le dernier niveau change de but plusieurs fois par seconde, comme le fera le copilote.",
          "First fly straight, then one thing at a time, then all together. The last level changes its goal several times a second, as the copilot will.",
        ),
        "curriculum.json",
      ],
    ],
    proof: t(
      "Selon le niveau, 91 à 100 vols réussis sur 100, sur des départs jamais vus. Aucun avion perdu.",
      "Depending on the level, 91 to 100 flights passed out of 100, on starts it had never seen. No aircraft lost.",
    ),
    ideas: [
      t(
        "Une voiture qui suit une trajectoire, un personnage qui rejoint un point : même recette, avec vos commandes.",
        "A car that follows a line, a character that reaches a point: same recipe, with your controls.",
      ),
      t(
        "Commencez par Cart, qui apprend la même chose avec une seule commande.",
        "Start with Cart, which learns the same thing with a single control.",
      ),
    ],
    demo: "cloudbreak",
  },
  copilot: {
    name: t("Cloudbreak, le copilote", "Cloudbreak, the copilot"),
    tech: t("Démo avancée · MAPPO", "Advanced demo · MAPPO"),
    film: "tour/cloudbreak-3v3",
    lead: t(
      "Le second réseau ne touche pas aux commandes. Pour chaque avion bleu, il décide où aller, et le pilote exécute. Tous les Bleus partagent ce même cerveau.",
      "The second network does not touch the controls. For each blue aircraft it decides where to go, and the pilot carries it out. All the Blues share this same brain.",
    ),
    sees: t(
      "373 nombres par avion : son vol, son circuit, une liste d’équipiers, une liste d’adversaires et un radar de distances tout autour.",
      "373 numbers per aircraft: its flight, its circuit, a list of mates, a list of opponents and a scan of the distances all around.",
    ),
    does: t(
      "Deux fois par seconde : un cap, une pente et une vitesse pour le pilote, et un bouton de tir du jeu.",
      "Twice a second: a heading, a climb and a speed for the pilot, and the fire button of the game.",
    ),
    earns: t(
      "Des points pour tenir le circuit, voler en formation et gagner la partie. Des points en moins pour un avion perdu ou une sortie de l’arène.",
      "Points for following the circuit, flying in formation and winning the game. Fewer for an aircraft lost or for leaving the arena.",
    ),
    net: [
      t(
        "soi · équipiers · adversaires · distances",
        "self · mates · opponents · distances",
      ),
      t("attention, puis 2 × 128 · tanh", "attention, then 2 × 128 · tanh"),
      t("un but, un bouton", "one goal, one button"),
    ],
    advanced: true,
    code: [
      [
        t("Des listes, pas des cases fixes", "Lists, not fixed slots"),
        t(
          "« set » décrit une liste de taille variable, et « present » dit quelles lignes comptent. Le même réseau joue à un contre un ou à trois contre trois.",
          "“set” describes a list of variable length, and “present” says which rows count. The same network plays one against one or three against three.",
        ),
        "task.json",
      ],
      [
        t("Choisir qui regarder", "Choose who to look at"),
        t(
          "Chaque adversaire passe dans le même petit bloc, puis l’attention donne plus de poids à celui qui compte maintenant. L’ordre de la liste ne change rien.",
          "Each opponent goes through the same small block, then the attention gives more weight to the one that matters now. The order of the list changes nothing.",
        ),
        "network.json",
      ],
      [
        t("La décision devient un but", "The decision becomes a goal"),
        t(
          "Trois nombres entre −1 et 1 deviennent le but du pilote. À zéro, l’avion garde son cap : un réseau neuf vole déjà droit.",
          "Three numbers between −1 and 1 become the goal of the pilot. At zero the aircraft keeps its heading: a new network already flies straight.",
        ),
        "goal.cpp",
      ],
      [
        t("Avancer sans oublier", "Move on without forgetting"),
        t(
          "À chaque niveau, l’entraînement rejoue aussi les anciens. « rehearsal_weights » règle la part de chacun.",
          "At each level the training also replays the old ones. “rehearsal_weights” sets the share of each.",
        ),
        "curriculum.json",
      ],
    ],
    proof: t(
      "Sur 100 parties jamais vues : 86 gagnées à trois contre trois, 96 à deux contre un, 100 tours de circuit réussis à trois.",
      "In 100 games it had never seen: 86 won three against three, 96 two against one, 100 laps flown as a team of three.",
    ),
    ideas: [
      t(
        "Séparez la décision et le geste dans votre projet : un entraîneur et ses joueurs, un répartiteur et ses robots.",
        "Split the decision from the move in your project: a coach and its players, a dispatcher and its robots.",
      ),
      t(
        "Commencez par Starteam, la même idée avec deux robots.",
        "Start with Starteam, the same idea with two robots.",
      ),
    ],
    demo: "cloudbreak",
  },
  flight: {
    name: "FlightControl3D",
    tech: t("Démo avancée · PPO", "Advanced demo · PPO"),
    film: "tour/flight-landing",
    lead: t(
      "De l’approche à l’arrêt complet, un réseau de neurones pose un avion d’école, le T-6. Personne ne lui a écrit de règle d’atterrissage.",
      "From approach to full stop, a neural network lands a training aircraft, the T-6. Nobody wrote a landing rule for it.",
    ),
    sees: t(
      "35 nombres : la piste vue de l’avion, sa vitesse, son inclinaison, la direction à suivre, la phase du vol et ses commandes.",
      "35 numbers: the runway seen from the aircraft, its speed, its tilt, the direction to follow, the phase of the flight and its controls.",
    ),
    does: t(
      "6 commandes, dix fois par seconde : profondeur, ailerons, palonnier, gaz, freins et train d’atterrissage.",
      "6 controls, ten times a second: elevator, ailerons, rudder, throttle, brakes and landing gear.",
    ),
    earns: t(
      "+10 pour l’arrêt sur la piste, jusqu’à +5 pour un beau toucher, −5 pour un crash. De petits points guident la descente.",
      "+10 for the stop on the runway, up to +5 for a good touchdown, −5 for a crash. Small points guide the descent.",
    ),
    net: [
      "runway 5 · velocity 5 · attitude 8 · directions 6 · phase 6 · controls 5",
      "2 × 128 · tanh",
      t("5 commandes, 1 levier", "5 controls, 1 lever"),
    ],
    advanced: true,
    code: [
      [
        t("Des commandes et un levier", "Controls and a lever"),
        t(
          "Le manche est continu, le train est un bouton. « active » retire les freins tant que l’avion est en l’air : une commande inutile de moins à apprendre.",
          "The stick is continuous, the gear is a button. “active” takes the brakes away while the aircraft flies: one useless control less to learn.",
        ),
        "task.json",
      ],
      [
        t("Guider sans se faire piéger", "Guide without being fooled"),
        t(
          "Imaginez une colline dont le sommet est la piste. L’avion gagne quand il monte, et rend ces points quand il redescend. Tourner en rond ne rapporte rien.",
          "Picture a hill whose top is the runway. The aircraft earns when it goes up, and gives the points back when it goes down. Going in circles earns nothing.",
        ),
        "path_reward.cpp",
      ],
      [
        t(
          "13 niveaux, du plus près au plus loin",
          "13 levels, from the closest to the farthest",
        ),
        t(
          "Le premier départ est à 1,5 km, dans l’axe. Il faut 28 arrêts sur 30 pour s’éloigner. Les derniers niveaux ajoutent la houle et un pont qui avance.",
          "The first start is 1.5 km away, straight ahead. It takes 28 stops out of 30 to move away. The last levels add the swell and a moving deck.",
        ),
        "curriculum.json",
      ],
    ],
    proof: t(
      "95 arrêts réussis sur 100 départs jamais vus. Son point faible est connu : le pont qui bouge, 4 sur 7.",
      "95 stops out of 100 starts it had never seen. Its weak point is known: the moving deck, 4 out of 7.",
    ),
    ideas: [
      t(
        "Garer une voiture, accoster un bateau : même recette, un but clair et des départs de plus en plus loin.",
        "Park a car, dock a boat: same recipe, a clear goal and starts farther and farther away.",
      ),
      t(
        "Commencez par Lander, la version courte de cette idée.",
        "Start with Lander, the short version of this idea.",
      ),
    ],
    demo: "flight",
  },
};
