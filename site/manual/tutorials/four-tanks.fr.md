# Tenir le niveau de quatre cuves : une machine et SAC

[Documentation](../README.md) › Tutorials

Deux pompes remplissent quatre cuves. Deux niveaux d'eau doivent rester là où vous le demandez, et vous changez d'avis toutes les huit
minutes environ. L'IA règle la puissance des deux pompes.

![Les cuves 3 et 4 en haut, les cuves 1 et 2 en bas. La pompe 1 envoie 20 % de son eau dans la cuve 1 et 80 % dans la cuve 4, au-dessus de la cuve 2. La pompe 2 envoie 20 % dans la cuve 2 et 80 % dans la cuve 3, au-dessus de la cuve 1.](../images/four-tanks/process.fr.svg)

Regardez les tuyaux : ils se croisent. La pompe 1 est à gauche, mais presque toute son eau part à droite. Elle tombe d'abord dans la
cuve 4, qui se vide lentement dans la cuve 2. L'effet d'un réglage se voit donc tard, et d'abord au mauvais endroit.

Sur cette page, vous entraînez l'IA, puis vous la comparez à un **PID**, le régulateur classique des usines. Vous n'écrivez pas la
simulation : ses fichiers sont dans le SDK. Comptez 30 minutes. L'entraînement lui-même en prend environ deux.

| Étape | Vous allez |
|---|---|
| [1](#1-le-problème) | comprendre ce que l'IA voit, fait et gagne |
| [2](#2-prendre-lexemple-et-le-compiler) | compiler la simulation |
| [3](#3-louvrir-dans-studio) | l'ouvrir dans Studio |
| [4](#4-pourquoi-sac-ici) | savoir quand choisir l'algorithme SAC |
| [5](#5-regarder-le-réseau) | voir un critique qui lit l'action |
| [6](#6-entraîner) | entraîner |
| [7](#7-lire-les-courbes) | distinguer un bon entraînement d'un mauvais |
| [8](#8-la-regarder-travailler) | regarder les pompes au travail |
| [9](#9-lexamen-face-à-un-pid) | comparer l'IA à un PID |
| [10](#10-la-mettre-dans-un-petit-calculateur) | l'exporter en C, avec son test |
| [11](#11-changer-quelque-chose-vous-même) | faire votre propre essai |
| [12](#12-ce-que-ces-chiffres-ne-montrent-pas) | connaître les limites des résultats |

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, version 2.4 ou plus récente, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier
  `ppostudio` de votre dossier personnel. La version 2.3 refuse ce projet ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Une carte graphique n'est pas nécessaire : tout tourne sur le processeur.

Dans **chaque nouveau terminal**, tapez d'abord la ligne qui lui permet de trouver les programmes de PPOStudio. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer (il trouve aussi `cmake`), puis tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Pour vérifier : `ppokit-run --help` doit afficher la liste de ses commandes.

## 1. Le problème

Le niveau que vous demandez s'appelle la **consigne**. La cuve 1 en a une, la cuve 2 en a une autre. Un **épisode** est un essai de
33 minutes simulées. Chaque consigne y prend quatre valeurs, l'une après l'autre.

**Ce que l'IA voit.** Douze nombres : les quatre niveaux mesurés, les deux consignes, les deux écarts, la somme de chaque écart au fil du temps,
et la tension actuelle de chaque pompe.

**Ce qu'elle fait.** Toutes les 15 secondes, elle choisit deux tensions, de 0 à 10 volts. Ce sont des quantités, pas des choix dans une liste.

**Ce qu'elle gagne.** Elle perd des points quand les deux niveaux du bas s'éloignent de leur consigne. Elle en perd aussi un peu quand une tension
change d'un coup, et davantage quand une cuve déborde. Le meilleur score possible est zéro.

Deux choses compliquent la tâche, comme dans un atelier :

- les capteurs de niveau sont imprécis : une mesure se trompe souvent de 3 mm ;
- les pompes s'usent pendant l'épisode, et personne ne le dit à l'IA.

C'est pour cela qu'elle voit la somme des écarts. Un petit écart qui ne disparaît jamais fait grandir cette somme : c'est le signe qu'une pompe est plus faible qu'avant.

## 2. Prendre l'exemple et le compiler

Copiez l'exemple dans votre dossier personnel, puis compilez-le :

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/tanks" tanks
cd tanks
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

Sous Windows, les mêmes lignes marchent dans Developer PowerShell.

**Vous devez voir** deux nouvelles bibliothèques à côté de `project.json` : la simulation (`tanks_environment`) et son image (`tanks_visualiser`).
Les dernières lignes de la compilation nomment aussi `pi_controller` : c'est l'adversaire de l'étape 9.

## 3. L'ouvrir dans Studio

```sh
ppokit-studio .
```


Cliquez sur **Training**, puis sur **Settings**.

![La page Training : SAC est choisi sur la première ligne](../images/four-tanks/training.png)

**Vous devez voir** `SAC` sur la première ligne, et « These values work together » (ces valeurs vont bien ensemble) au-dessus.

## 4. Pourquoi SAC ici

Un **algorithme** est la méthode avec laquelle l'IA apprend. PPOStudio utilise **PPO** si vous ne dites rien. Ce projet choisit **SAC**, nouveau dans la version 2.4.

PPO apprend de ce qu'il vient de faire, puis le jette. SAC garde ses décisions passées dans une **mémoire** et apprend plusieurs fois de chacune.
SAC reçoit aussi un petit bonus quand il essaie des actions différentes : il ne s'installe pas trop tôt dans une mauvaise habitude.

Cela convient à une machine lente. Avec une décision toutes les 15 secondes, une vraie installation n'en prend que 5 760 par jour. Il ne faut pas les gaspiller.

| Votre projet | Choisissez |
|---|---|
| des quantités à régler (une tension, une vanne, une vitesse), et chaque essai est lent ou cher | **SAC** |
| des quantités à régler, et une simulation rapide | **PPO** |
| un choix dans une liste, et chaque essai est lent | [**DQN**](sort-parts.md#5-dqn-learn-from-the-past) |
| une équipe | **MAPPO**, le PPO des équipes |

**Attention : SAC n'est pas meilleur partout.** Nos cuves sont simulées, et un pas simulé ne coûte presque rien. Si vous laissez PPO prendre vingt fois plus
de décisions, il finit meilleur que SAC. L'étape 12 donne les chiffres.

Les réglages sont dans `training.json`. Voici les principaux :

| Réglage | Ici | Signification |
|---|---|---|
| `random_steps` | 3200 | les premières décisions sont tirées au hasard, pour remplir la mémoire |
| `rollout_steps` | 1600 | nouvelles décisions ajoutées à la mémoire à chaque mise à jour |
| `gradient_steps` | 400 | leçons par mise à jour, sur des décisions tirées de la mémoire |
| `replay_steps` | 200000 | nombre de décisions passées conservées |
| `gamma` | 0.95 | jusqu'où elle regarde : un point gagné 20 décisions plus tard compte pour environ un tiers |

## 5. Regarder le réseau

Cliquez sur **Network**, puis sur **Critic**.

![Le critique dans Studio : le bloc « pumps », qui est l'action, rejoint les douze valeurs de l'installation](../images/four-tanks/critic.png)

Il y a deux réseaux :

- l'**acteur** décide : douze nombres entrent, deux tensions sortent ;
- le **critique** note les décisions pendant l'entraînement. Il ne sert plus ensuite.

Avec PPO, le critique ne voit que la situation. Avec SAC, il lit aussi l'**action** : c'est le bloc `pumps`, en bas à gauche. Sa question est :
« dans cette situation, que valent *ces deux tensions* ? ». L'acteur déplace alors ses tensions vers celles qui ont une meilleure note.

Dans `network.json`, c'est une seule ligne :

```json
"pumps": { "type": "input", "from": "action.pumps" },
```

SAC demande encore une chose, dans `task.json` :

```json
"pumps": { "head": "gaussian", "names": ["pump1", "pump2"], "bounds": [-1, 1], "map": "tanh" }
```

**tanh** est une courbe en forme de S très doux. Elle transforme n'importe quel nombre en un nombre entre -1 et 1, sans arrêt brutal aux extrémités. La simulation
transforme ensuite -1 en 0 volt et 1 en 10 volts.

Dans votre propre projet, vous n'avez pas à vous en souvenir. Quand vous choisissez SAC sur la page **Training**, Studio liste ce qui manque, avec un bouton **Fix** pour chaque point.

## 6. Entraîner

Appuyez sur **Train** en haut de Studio : l'entraînement s'arrête seul à 100 mises à jour. Ou tapez, dans le dossier du projet :

```sh
ppokit-run train --project . --updates 100 --history-every 10
```

Il faut environ deux minutes sur un cœur. Le nôtre en a pris quatre, car l'ordinateur faisait autre chose en même temps. Toutes les 10 mises à jour, l'IA passe un
examen sur 40 épisodes qui ne servent jamais à apprendre.

**Vous devez voir** une nouvelle ligne à chaque mise à jour, et `evaluation` toutes les 10. Le résultat de chaque examen est dans Studio, sur la page **Evaluation**.
Le chiffre à suivre est l'**écart de niveau** : la distance moyenne entre les deux niveaux du bas et leur consigne. Voici l'entraînement des images de cette page, fait une fois :

| Mise à jour | Écart de niveau à l'examen |
|---|---|
| 10 | 0,95 cm |
| 20 | 0,94 cm |
| 30 | 0,92 cm |
| 40 | 0,88 cm |
| 60 | 0,83 cm |
| 80 | 0,83 cm |
| 90 | 0,86 cm |
| 100 | 0,81 cm |

L'essentiel est appris en dix mises à jour. Le reste est plus lent, et un examen peut être un peu moins bon que le précédent : regardez la mise à jour 90. Ces 40
épisodes sont plus faciles que les 200 de l'examen final : ne les comparez qu'entre eux.

`new BEST` dans le terminal veut dire que cette version est la meilleure jusqu'ici : elle est gardée. La dernière n'est pas toujours la meilleure, alors PPOStudio garde les deux.

Vos nombres peuvent être un peu différents.

## 7. Lire les courbes

Ouvrez **Training**, puis **Progress**.

![La page Progress à la fin de l'entraînement](../images/four-tanks/progress.png)

**La première courbe est le score d'un épisode.** Il est négatif, car l'IA ne peut que perdre des points. Il doit monter vers zéro, vite au début, puis lentement.
Zéro est hors d'atteinte : après chaque nouvelle consigne, l'eau a besoin de temps pour bouger.

**Le tableau du dessous dit où les points sont perdus.** « Lower levels away from their set points » (niveaux du bas loin de leur consigne) doit être de loin la barre la plus
longue. « Tanks that spill » (cuves qui débordent) doit être à zéro.

Trois signes d'un mauvais entraînement :

| Vous voyez | Essayez |
|---|---|
| la courbe monte, puis retombe et reste en bas | un taux d'apprentissage deux fois plus petit (**Training**, puis **Settings**, « Learning rate ») |
| la courbe reste plate dès le début | vérifiez les récompenses et ce que l'IA voit, avant les réglages |
| elle est bonne à l'entraînement et mauvaise à l'examen | des épisodes plus variés |

[Mon agent n'apprend pas](../guides/why-not-learning.md) (en anglais) va plus loin.

## 8. La regarder travailler

```sh
ppokit-run eval --project . --suite tanks_validation --best --replay
ppokit-viewer --view tanks_visualiser --replay checkpoints/evaluation_tanks_validation.ppkr --replay-rate 10
```

![Les quatre cuves à gauche, et à droite le niveau des cuves 1 et 2 avec leur consigne](../images/four-tanks/tanks.gif)

À gauche, les traits jaunes sont les consignes. À droite, la ligne bleue est le niveau et la jaune est la consigne.

**Vous devez voir** la ligne bleue rejoindre la jaune après chaque saut, puis y rester. Parfois elle part d'abord un peu dans le mauvais sens : c'est
l'effet des tuyaux croisés. Sous chaque pompe, vous lisez sa tension et son état d'usure, que l'IA ne connaît pas. **Espace** met en pause, les flèches gauche et droite avancent d'une décision.

## 9. L'examen face à un PID

Un **PID** est le régulateur de la plupart des usines. Il regarde l'écart, depuis combien de temps il dure et à quelle vitesse il change, puis corrige la pompe.
Pas d'apprentissage, trois réglages par boucle, et des dizaines d'années de bons services. Ici, une IA qui ne le bat pas ne sert à rien.

L'examen final compte 200 épisodes jamais utilisés avant :

```sh
ppokit-run eval --project . --suite tanks_confirmation --best
```

**Vous devez voir** `level_error_cm.mean` autour de 0.86, et `passed` (réussi) : la limite écrite dans l'examen est 0,93 cm.

Au tour de l'adversaire. Ce programme règle les régulateurs classiques avec des milliers d'essais, puis leur donne les mêmes 200 épisodes :

```sh
./build/pi_controller .
```

Sous Windows : `.\build\Release\pi_controller.exe .` Il faut environ une minute.

Voici nos résultats. Chaque IA a été entraînée cinq fois, à partir de cinq départs différents, avec 160 000 décisions chaque fois :

| Régulateur | Écart de niveau (cm) | Cinq entraînements | Débordements | Énergie (Wh) |
|---|---|---|---|---|
| **SAC** | **0,861** | 0,842 à 0,894 | 0 | 115,5 à 117,5 |
| PPO | 0,903 | 0,889 à 0,917 | 0 | 119,0 à 135,3 |
| PID qui connaît l'installation | 0,935 | | 0 | 113,5 |
| PI qui connaît l'installation | 0,990 | | 0 | 111,5 |
| PI | 0,996 | | 0 | 111,6 |

Un **PI** est un PID qui ne regarde pas la vitesse de l'écart. « Qui connaît l'installation » veut dire que le régulateur a aussi les équations des cuves, et part des tensions
qui devraient tenir le niveau.

**Comment lire ce tableau.** Les cinq entraînements de SAC battent tous le PID en moyenne. Le gain est réel mais petit : moins d'un millimètre. Et SAC consomme un peu plus
d'énergie, car aucune récompense ne lui demande d'en économiser.

## 10. La mettre dans un petit calculateur

Un acteur entraîné n'est fait que de multiplications et d'additions. PPOStudio l'écrit dans un seul fichier C, sans aucune bibliothèque :

```sh
ppokit-run export --project . --output tanks.h
```

Compilez puis lancez son programme de test. Sous Linux :

```sh
cc -std=c99 -O2 tanks_test.c -o tanks_test -lm
./tanks_test
```

Sous Windows :

```powershell
cl /O2 tanks_test.c
.\tanks_test
```

L'export écrit aussi `tanks_test.c`. Ce programme rejoue des situations enregistrées dans le code C et compare chaque décision à celle du réseau d'origine.

**Vous devez voir** une ligne qui commence par `OK`. La nôtre était :

```
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

Les deux refus sont voulus : quand un capteur ne donne pas un nombre, le code doit refuser de décider. `tanks_report.md` donne la mémoire nécessaire : ici environ 74 Ko de
constantes.

[Livrer votre agent](../guides/ship-your-agent.md) (en anglais) explique comment l'appeler dans votre propre programme. Donnez-lui ces douze nombres, dans cet ordre,
calculés comme dans `Observe()` de `environment.cpp` (niveaux et consignes en mètres) :

| Nombres | Calcul |
|---|---|
| 1 à 4, niveaux des cuves 1 à 4 | (niveau - 0.15) / 0.15 |
| 5 et 6, consignes des cuves 1 et 2 | (consigne - 0.15) / 0.15 |
| 7 et 8, écarts | (consigne - niveau) / 0.05, entre -3 et 3 |
| 9 et 10, sommes des écarts | à chaque décision, ajoutez (consigne - niveau) × 15 ; entre -3 et 3, départ à 0 |
| 11 et 12, tensions actuelles | volts / 5 - 1 |

En retour, chaque tension vaut 5 × (action + 1) volts.

**Sur une vraie machine, gardez une sécurité qui ne dépend pas de l'IA** : par exemple un détecteur de niveau qui arrête les pompes avant qu'une cuve déborde.

## 11. Changer quelque chose vous-même

Travaillez sur une copie, pour pouvoir toujours revenir en arrière :

```sh
cmake -E copy_directory . ../tanks_calm
```

**Des pompes plus calmes.** Une pompe n'aime pas changer de régime sans arrêt. Rendons ces changements dix fois plus chers. Dans le dossier `tanks_calm`, créez le fichier
`calm.json` avec une seule ligne :

```json
{ "Smoothness": 0.5 }
```

`Smoothness` est le nom de cette récompense dans `task.json`, où son poids est 0.05. Entraînez la copie depuis zéro avec `--fresh`, puis donnez-lui le même examen :

```sh
cd ../tanks_calm
ppokit-run train --project . --updates 100 --history-every 10 --fresh --reward-weights calm.json
ppokit-run eval --project . --suite tanks_confirmation --best
```

Nous avons fait cet entraînement une fois, avec la même graine que le premier :

| | Premier entraînement | Pompes plus calmes |
|---|---|---|
| Écart de niveau, examen final | 0,86 cm | 0,90 cm |
| Énergie des pompes, examen final | 116,8 Wh | 114,7 Wh |
| Changement moyen de tension, fin de l'entraînement | 1,2 V | 0,7 V |

Les pompes sont plus calmes, et les niveaux sont tenus d'un peu moins près. C'est le choix de l'ingénieur, pas celui de l'IA : les récompenses disent ce qui compte pour vous.

D'autres idées, une à la fois :

| Changement | Question |
|---|---|
| `gamma` à 0.8 dans `training.json` | que se passe-t-il quand elle ne regarde plus loin devant ? |
| `gradient_steps` à 100 | que coûte un nombre de leçons plus petit ? |
| `seed` à 2 | quelle part du résultat vient de la chance ? |

Commencez toujours par la dernière. Si deux graines diffèrent plus que vos deux réglages, vous n'avez encore rien appris.

## 12. Ce que ces chiffres ne montrent pas

- **Quand les essais ne coûtent rien, PPO finit meilleur.** Avec 3,3 millions de décisions, une toutes les 5 secondes, PPO est arrivé entre 0,81 et 0,83 cm. SAC est fait pour les machines où chaque décision est lente ou chère.
- **C'est une simulation simplifiée, pas un jumeau numérique.** Un jumeau numérique est un modèle réglé sur une installation réelle. Le nôtre suit les équations d'un procédé de manuel,
  avec un bruit et une usure inventés. Rien ici ne dit comment l'IA se comporte sur des cuves d'autres dimensions.
- **L'entraînement a besoin d'une simulation.** 160 000 décisions de 15 secondes font environ quatre semaines d'une vraie installation, et les premières sont prises au hasard. Apprenez d'abord en simulation.
- **Le match n'est pas parfaitement égal.** L'IA lit les quatre niveaux. Chaque boucle du PID ne lit que le sien. Des régulateurs plus évolués, qui lisent tout eux aussi, n'ont pas été
  essayés. Ils pourraient très bien faire mieux que tous ceux-ci.
- **Les réglages de SAC ont eu plus d'essais** que ceux de PPO. Le PPO du tableau a aussi des couches plus petites.

Pour votre propre machine : [Écrire votre projet](write-your-own-game.md) (en anglais) si PPOStudio peut lancer votre simulation, [Garder votre boucle](your-own-loop.md) (en anglais) si votre programme doit garder la main. Partez de l'exemple des cuves.

Pour la suite : [Copier un régulateur, puis faire mieux](copy-a-controller.md) part du PID de cette page. [Project files](../reference/project-files.md) (en anglais) décrit tous les fichiers que vous avez ouverts, et [Sort parts from a video](sort-parts.md) (en anglais) montre DQN, l'algorithme des choix dans une liste.
