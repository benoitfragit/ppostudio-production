# Rattraper un booster : un vol, un réseau

[Documentation](../README.md) › Tutorials

Un booster tombe à plat de 900 mètres, se redresse, freine, et s'arrête entre les deux bras d'une tour. Un seul réseau de neurones fait tout le vol.
Vous allez dessiner ce réseau à la souris, l'entraîner en moins d'une minute, et l'emporter en un fichier C.

![Le booster tombe à plat, se redresse, freine et s'arrête entre les bras de la tour](../images/booster/flight.gif)

Si vous voulez, [pilotez-le d'abord dans votre navigateur](../../booster.html) : la page fait voler le réseau même de ce tutoriel, et vous laisse essayer de le battre.

Vous n'écrivez pas la simulation : ses fichiers sont prêts, et l'étape 2 explique les lignes importantes. Comptez 40 minutes. Si vous n'avez
jamais entraîné d'IA, faites d'abord [le robot Starbot](../../learn.html#lesson/starbot).

| Étape | Vous allez |
|---|---|
| [1](#1-le-problème) | comprendre ce que l'IA voit, fait et gagne |
| [2](#2-prendre-le-jeu-et-le-compiler) | compiler le jeu, et lire sa physique |
| [3](#3-louvrir-dans-studio) | l'ouvrir dans Studio, sans réseau |
| [4](#4-dessiner-le-réseau) | dessiner l'acteur et le critique |
| [5](#5-commencer-par-la-fin) | voir pourquoi les derniers mètres viennent d'abord |
| [6](#6-entraîner) | entraîner |
| [7](#7-lire-les-courbes) | comprendre une courbe en dents de scie |
| [8](#8-la-regarder-voler) | la regarder voler en 3D |
| [9](#9-lexamen) | la tester sur 256 vols jamais vus |
| [10](#10-lemporter-en-c) | l'exporter en C, avec son test |
| [11](#11-changer-quelque-chose-vous-même) | faire votre propre essai |
| [12](#12-ce-que-cela-ne-montre-pas) | connaître les limites |

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, version 2.5 ou plus récente, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier
  `ppostudio` de votre dossier personnel ;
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

**Ce que l'IA voit.** Huit nombres, en trois groupes :

| Groupe | Nombres |
|---|---|
| `position` | son écart avec le milieu des bras, et sa hauteur |
| `speed` | sa vitesse de côté, et sa vitesse verticale |
| `body` | son inclinaison, sa vitesse de rotation, sa poussée, et le carburant qui reste |

**Ce qu'elle fait.** Cinq fois par seconde, elle fait deux choix : le moteur (coupé, à moitié ou à fond), et le sens dans lequel tourner (gauche, pas du tout, droite).

**Ce qu'elle gagne.** 8 points quand les bras la rattrapent. Sinon, elle perd des points, et plus le choc est violent, plus elle en perd.

Trois choses compliquent la tâche :

- **le booster tombe moins vite à plat que debout.** Sur le côté, l'air le freine neuf fois mieux. Mais le moteur n'aide qu'une fois debout ;
- **se redresser prend du temps.** Passer d'à plat à debout demande trois à quatre secondes, et plus de 200 mètres ;
- **le vent pousse, et personne ne le dit à l'IA.** Chaque vol a le sien, jusqu'à 8 m/s. L'IA voit seulement qu'elle dérive.

Les bras sont stricts : moins de 1,5 m d'écart avec le milieu, moins de 2,5 m/s, moins de 5 degrés.

## 2. Prendre le jeu et le compiler

[Téléchargez le projet](../../examples/booster.zip), décompressez-le dans votre dossier personnel, et ouvrez un terminal dans le dossier `booster`. Puis :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

Sous Windows, les mêmes lignes marchent dans Developer PowerShell.

**Vous devez voir** deux nouvelles bibliothèques à côté de `project.json` : le jeu (`booster_environment`) et son image (`booster_visualiser`), avec
l'extension `.so` sous Linux et `.dll` sous Windows.

Trois morceaux de `environment.cpp` méritent d'être lus pendant la compilation. Le premier transforme les deux choix de l'IA en mouvements :

```cpp
double const motor = 0.95 * static_cast<double>(static_cast<int>(action[0])); // times its weight: 0, 0.95 or 1.9
double const steer = 18.0 * static_cast<double>(static_cast<int>(action[1]) - 1); // -18, 0 or 18 degrees/s2
for (int i = 0; i < 10 && height_ > 0.0; ++i)
{
    if (height_ > Ignition) // The long fall: the motor is locked and the flaps hold it flat.
    {
        Move(0.0, 0.8 * (std::copysign(90.0, tilt_) - tilt_) - 1.2 * tiltRate_);
    }
    else
    {
        Move(fuel_ > 0.0 ? motor : 0.0, steer);
    }
}
```

Au-dessus de 550 m, ses choix ne font rien : le moteur est verrouillé, et les volets tiennent le booster à plat. C'est cette règle qui fait la longue chute.
Plus bas, l'IA est seule.

Le deuxième dit ce que « rattrapé » veut dire :

```cpp
caught_ = arrived && std::abs(side_) <= 1.5 && std::abs(sideSpeed_) <= 1.5 && std::abs(speed_) <= 2.5
    && std::abs(tilt_) <= 5.0 && std::abs(tiltRate_) <= 6.0;
```

Le troisième donne les points :

```cpp
rewards[0] = weights_[0] * (caught_ ? 8.0 : 0.0);
rewards[1] = weights_[1] * (over && !caught_ ? -2.0 - std::min(12.0, 0.5 * harm) : 0.0);
rewards[2] = weights_[2] * Path();
```

`Path()` donne de petits points à chaque pas, pour une bonne approche : pencher vers les bras, et ralentir quand le sol se rapproche. Sans eux, l'IA devrait
tomber une première fois entre les bras par chance avant de pouvoir apprendre quoi que ce soit. Ils ne guident que l'entraînement : une fois entraînée, l'IA ne voit plus de points.

## 3. L'ouvrir dans Studio

Le projet arrive avec son réseau déjà dessiné. Mettez-le de côté, puisque vous allez dessiner le vôtre :

```sh
cmake -E rename network.json finished_network.json
ppokit-studio .
```

Cliquez sur **Environment**. La page **Task** montre le jeu tel que l'IA le connaît.

![La page Task : trois groupes de nombres vus, deux choix, trois récompenses](../images/booster/task.png)

**Vous devez voir** huit nombres vus, deux actions de trois choix, et trois récompenses. Dans le menu, un point orange à côté de **Network** dit
qu'il manque quelque chose : le cerveau.

Studio occupe ce terminal. Ouvrez-en un deuxième pour les commandes suivantes, dans le même dossier, et tapez de nouveau la ligne qui règle `PATH`.

## 4. Dessiner le réseau

PPO a besoin de deux réseaux. L'**acteur** pilote. Le **critique** est son entraîneur : il devine combien de points il reste à gagner, et ne sert que pendant
l'entraînement.

### L'acteur

Cliquez sur **Network**. La page est vide.

![Dans Studio, l'acteur est construit depuis une page vide : trois entrées, un concat, un MLP et une categorical head](../images/booster/network-actor.gif)

1. Cliquez sur **+ Add block** : la liste des blocs s'ouvre à droite. Si votre écran est petit, tournez la molette de la souris pour dézoomer.
2. **Ce qu'elle voit.** Tirez **Input** sur la page et double-cliquez dessus. Dans **Name**, tapez `position`, puis appuyez sur Entrée. Dans **Group**, choisissez
   `observation.position`. Cliquez sur **← Blocks** pour revenir à la liste.
3. Faites de même pour `speed` (groupe `observation.speed`) et `body` (groupe `observation.body`).
4. **Tout réunir.** Tirez **Concat** et nommez-le `features`. Tirez un fil du point à droite de `position` jusqu'au point `in1` de
   `features`, puis `speed` vers `in2` et `body` vers `in3`.
5. **Réfléchir.** Tirez **MLP** et nommez-le `trunk`. Mettez **Layers** à 2, **Width** à 64 et **Activation** à `relu`. Appuyez sur Entrée après chaque nombre. Reliez
   `features` à `trunk`.
6. **Décider.** Tirez **Categorical head** et nommez-la `commands`. Reliez `trunk` à `commands`.

Une seule sortie suffit pour les deux choix : elle lit dans `task.json` qu'il y en a deux, de trois possibilités chacun, et donne 6 nombres.

`relu` est ce que chaque neurone fait de son résultat : il garde les nombres positifs et remplace les autres par zéro. C'est rapide à calculer.
`tanh`, le choix habituel de PPOStudio, apprend aussi ce vol, mais il a mis environ trois fois plus de temps sur notre machine.

### Le critique

Cliquez sur **Critic**, en haut, et construisez le même réseau avec une seule différence : le dernier bloc est **Value**, nommé `value`, à la place de la
categorical head.

![Le critique : les mêmes blocs, et un bloc Value à la fin](../images/booster/network-critic.gif)

Cliquez sur **Save**. **Vous devez voir** « Ready to train » (prêt à entraîner) sur la ligne du bas.

### L'image

Le Viewer doit recevoir le vol. Il faut pour cela un troisième petit réseau, les **observers** (observateurs), qui ne font que regarder. Ouvrez `network.json` dans votre
éditeur : votre dessin est maintenant du texte. Allez à la fin. Ajoutez une virgule après l'accolade qui ferme `"critic"`, puis ces lignes avant la dernière accolade :

```json
  "components": ["booster_visualiser"],
  "observers": {
    "nodes": {
      "flight": { "type": "input", "from": "world.flight" },
      "watch": { "type": "component:booster_watch@1", "config": { "port": 47000, "rate": 60 } }
    },
    "edges": [["flight", "watch.flight"]]
  }
```

Enregistrez le fichier. Studio le relit une seconde plus tard : cliquez sur **Observers** pour voir les deux blocs.

**Bloqué ?** `finished_network.json` est le réseau complet. Copiez-le par-dessus le vôtre : `cmake -E copy finished_network.json network.json`.

## 5. Commencer par la fin

Un réseau neuf appuie sur les commandes au hasard. Lâché à 900 mètres, il n'approche jamais des bras, ne gagne jamais les 8 points, et n'apprend
rien. Nous commençons donc par la fin. `curriculum.json`, le **curriculum**, contient quatre étapes :

| Étape | Le vol commence | Ce qu'elle enseigne |
|---|---|---|
| `arms` | debout, 35 à 80 m au-dessus des bras | s'arrêter entre les bras |
| `turn` | penché, vers 220 m | se redresser, puis finir |
| `flip` | à plat, vers 550 m | se retourner, freiner, puis finir |
| `fall` | à plat, entre 850 et 1 000 m | le vol entier |

L'IA passe à la suite quand elle est rattrapée 80 fois sur les 100 dernières. Pour voir les étapes dans Studio, ouvrez **Environment**, puis **Curriculum**.

**Elle ne doit pas oublier.** Pendant qu'elle apprend une étape, les précédentes reviennent. À l'étape `fall`, les poids des rappels sont 1 pour `arms`, 1 pour
`flip` et 4 pour `fall` : une mise à jour sur trois revient à un exercice plus ancien.

## 6. Entraîner

Appuyez sur **Train** en haut de Studio : l'entraînement s'arrête seul à 300 mises à jour. Ou tapez, dans le dossier du projet :

```sh
ppokit-run train --project . --updates 300 --history-every 10
```

Le nôtre a pris 18 secondes sur quatre cœurs. Toutes les 10 mises à jour, l'IA passe un examen de 64 vols qui ne servent jamais à apprendre.

**Vous devez voir** les quatre étapes défiler dans le terminal, chacune annoncée par `Promoted`, puis `new BEST` quand un examen est le meilleur jusqu'ici. Avec le réseau de
l'étape 4 et les mêmes réglages, l'entraînement se répète : sous Linux, deux entraînements nous ont donné les mêmes nombres jusqu'au dernier chiffre. Sur un autre système, les vôtres
peuvent être un peu différents.

Les réglages sont dans `training.json`. Voici ceux qui comptent ici :

| Réglage | Ici | Signification |
|---|---|---|
| `rollout_steps` | 4096 | décisions jouées entre deux mises à jour |
| `epochs`, `minibatch` | 6, 128 | combien de fois elle les relit, et par paquets de combien |
| `gamma` | 0.99 | jusqu'où elle regarde. Un vol dure environ 120 décisions : avec 0.9, la fin ne compterait pour rien au départ |
| `entropy_coefficient` | 0.02 | un petit bonus quand elle essaie des choses différentes |

## 7. Lire les courbes

Ouvrez **Training**, puis **Progress**.

![La page Progress à la fin de l'entraînement](../images/booster/progress.png)

**La première courbe est le score d'un épisode. Elle monte, puis fait des dents de scie.** Ici, c'est normal. Elle monte pendant la première étape, retombe
quand une étape plus difficile commence, puis remonte. Les dents viennent des rappels : une mise à jour joue des vols courts et faciles, qui rapportent beaucoup,
la suivante joue des vols entiers, qui perdent plus de petits points en chemin.

Studio peut aussi écrire « Worth a look: policy change » (à regarder). Cela veut dire que certaines mises à jour voulaient changer l'IA plus vite que `target_kl` ne le permet,
et ont été arrêtées plus tôt. C'est une sécurité, pas un échec : ce sont les examens qui disent si elle apprend.

Pour savoir si elle apprend, il faut donner à chaque version gardée le même vol entier, 256 fois. Nous l'avons fait pour vous :

| Mise à jour | Vols entiers rattrapés, sur 100 |
|---|---|
| 0 | 0 |
| 30 | 0 |
| 40 | 17 |
| 50 | 84 |
| 80 | 91 |
| 90 | 46 |
| 110 | 98 |
| 150 | 100 |
| 300 | 100 |

Deux choses à voir. À la mise à jour 50, elle ne s'était encore jamais entraînée sur un vol entier : ce qu'elle avait appris depuis 550 m suffisait pour la plupart.
Et à la mise à jour 90, elle a été moins bonne pendant un court moment. Cela arrive dans beaucoup d'entraînements. PPOStudio garde la meilleure version sous le nom **BEST** : un mauvais
moment ne coûte donc rien.

## 8. La regarder voler

```sh
ppokit-run eval --project . --suite booster_confirmation --best --replay
ppokit-viewer --view booster_visualiser --replay checkpoints/evaluation_booster_confirmation.ppkr
```

![Le retournement vu dans le Viewer](../images/booster/viewer.jpg)

**Espace** met en pause, les flèches gauche et droite avancent d'une décision. Regardez le carburant : tomber à plat ne coûte rien, donc tout se joue dans les 550 derniers mètres.

Pour voir comment elle volait au début, ouvrez **Training** dans Studio, puis **Time machine** : cliquez sur **Build timeline** et faites glisser le curseur.

## 9. L'examen

La commande de l'étape 8 était aussi l'examen final : 256 vols, avec des départs et des vents jamais utilisés avant.

**Vous devez voir** `caught.rate` autour de 0.99, et `passed` (réussi) : la limite écrite dans l'examen est 0.95.

Un entraînement peut avoir de la chance. Nous l'avons donc fait huit fois, avec huit graines, le nombre qui règle les dés. À chaque fois, entre 98 et 100 vols sur 100 ont été rattrapés.

## 10. L'emporter en C

```sh
ppokit-run export --project . --output booster.h
```

Compilez puis lancez son test. Sous Linux :

```sh
cc -std=c99 -O2 booster_test.c -o booster_test -lm
./booster_test
```

Sous Windows :

```powershell
cl /O2 booster_test.c
.\booster_test
```

**Vous devez voir** une ligne qui commence par `OK`. La nôtre était :

```
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

Tout le pilote tient dans environ 20 Ko. [La page qui vole dans votre navigateur](../../booster.html) est faite de ce fichier : nous l'avons compilé pour le web, et
nous avons réécrit la physique en JavaScript. Elle refait les 256 vols de l'examen comme l'original, et un test le vérifie à chaque changement du site.

[Livrer votre agent](../guides/ship-your-agent.md) (en anglais) explique comment l'appeler depuis votre programme.

## 11. Changer quelque chose vous-même

Travaillez sur une copie, pour pouvoir toujours revenir en arrière, et entraînez-la depuis zéro avec `--fresh` :

```sh
cmake -E copy_directory . ../booster_trial
cd ../booster_trial
cmake -E rm -rf build
ppokit-run train --project . --updates 300 --history-every 10 --fresh
ppokit-run eval --project . --suite booster_confirmation --best
```

Un changement à la fois. Après un changement dans `environment.cpp`, recompilez avec les deux lignes `cmake` de l'étape 2, avant l'entraînement :

| Changement | Question |
|---|---|
| `seed` à 2 dans `training.json` | quelle part du résultat vient de la chance ? Commencez toujours par celui-ci |
| `Ignition` à 450 dans `environment.cpp`, puis recompilez | jusqu'où peut-elle attendre pour se redresser ? |
| le vent à ±15 dans `Start`, puis recompilez | quand ne supporte-t-elle plus ce qu'elle ne voit pas ? |
| enlevez les étapes `turn` et `flip` de `curriculum.json`, et des poids des rappels | à quoi servaient-elles ? |

## 12. Ce que cela ne montre pas

- **C'est un jeu, pas la maquette d'un vrai véhicule.** Tout se passe dans un seul plan, le vent ne change jamais pendant un vol, et les nombres ont été choisis pour
  s'amuser. Rien ici ne peut voler pour de vrai.
- **Elle voit toujours la vérité.** Sa position et sa vitesse sont exactes. De vrais capteurs se trompent : pour aller plus loin, ajoutez un peu de bruit à ce qu'elle voit, comme dans
  [les quatre cuves](four-tanks.md).
- **La règle des 550 mètres vient de nous.** Sans elle, l'IA se redresse tout de suite, dès qu'elle peut : c'est plus sûr, et beaucoup moins beau.

Pour la suite : [Écrire votre projet](write-your-own-game.md) (en anglais) pour partir de votre idée, ou [Donner une mémoire à une IA](storm-lstm.md) (en anglais) pour un pilote qui doit se souvenir
de ce qu'il ne voit plus.
