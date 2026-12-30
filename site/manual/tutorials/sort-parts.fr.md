# Trier des pièces filmées par une caméra : images et DQN

[Documentation](../README.md) › Tutorials

Au bout d'une ligne de production, des pièces arrivent sur un convoyeur dans n'importe quel ordre : des vis, des écrous, des rondelles, des engrenages, et certaines
sont cassées. Une caméra filme le tapis. L'IA ne reçoit que cette vidéo, et oriente un aiguillage vers le bon bac avant la chute de chaque
pièce.

![Le convoyeur en haut, ce que voit l'IA à gauche, les cinq bacs à droite](../images/sort-parts/line.gif)

Personne ne dit à l'IA ce qu'est une vis, et il n'y a aucune photo étiquetée. Elle essaie des bacs, gagne un point pour un bon choix, en perd un
pour un mauvais, et apprend toute seule à reconnaître les pièces.

Sur cette page, vous l'entraînez, vous regardez ce qu'elle voit, puis vous la cassez exprès pour comprendre ce qu'apporte chaque choix. Vous
n'écrivez pas le jeu : ses fichiers sont dans le SDK, et nous les ouvrons un par un. Comptez 45 minutes, dont la plus grande partie pendant que l'ordinateur entraîne l'IA.

| Étape | Vous ouvrez | Vous allez |
|---|---|---|
| [1](#1-une-image-est-une-liste-de-nombres) | | comprendre ce que reçoit l'IA |
| [2](#2-mettre-la-ligne-en-marche) | le dossier | compiler la ligne |
| [3](#3-décrire-ce-quelle-voit-et-ce-quelle-fait) | `task.json` | décrire la vidéo, l'aiguillage et le score |
| [4](#4-le-réseau-qui-regarde) | `network.json` | utiliser des convolutions |
| [5](#5-dqn-apprendre-du-passé) | `training.json` | choisir l'algorithme DQN |
| [6](#6-entraîner) | | entraîner, et suivre la progression |
| [7](#7-la-regarder-travailler) | | lui faire passer un examen, et la regarder trier |
| [8](#8-voir-ce-quelle-a-appris) | | regarder à l'intérieur du réseau |
| [9](#9-la-casser-pour-comprendre) | `network.json` | retirer les convolutions, puis la vidéo |
| [10](#10-lexporter-en-c) | | l'exporter en C |
| [11](#11-vos-propres-images) | | savoir quoi changer pour votre propre problème |

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, version 2.2 ou plus récente, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et suivez les étapes de cette page : il se place dans le dossier `ppostudio` de votre
  dossier personnel ;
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

## 1. Une image est une liste de nombres

La caméra fournit 40 x 24 pixels. Chaque pixel est un nombre, de 0 (noir) à 1 (blanc). Une image est une liste de
40 x 24 = **960 nombres**, ligne après ligne.

![Les quatre pièces, chacune à côté de son défaut, sous cinq angles](../images/sort-parts/parts.png)

Une pièce n'a jamais deux fois le même aspect. Elle arrive sous n'importe quel angle et un peu décalée sur le côté. D'une partie à l'autre, le tapis est plus clair ou
plus sombre, la lumière vient d'un autre côté, et chaque pixel est bruité. Une règle comme « le pixel 412 est clair, donc
c'est un écrou » ne peut pas fonctionner.

Un défaut est un petit détail : un engrenage auquel il manque des dents, une vis sans tête, une rondelle fendue, un écrou sans trou.

## 2. Mettre la ligne en marche

Copiez l'exemple dans votre dossier personnel, puis compilez-le :

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/conveyor" conveyor
cd conveyor
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

Sous Windows, les mêmes lignes fonctionnent dans Developer PowerShell.

Deux bibliothèques apparaissent à côté de `project.json` : la ligne (`conveyor_environment`) et son image (`conveyor_visualiser`). Vous pouvez
aussi ouvrir ce dossier dans Studio : **Open project**, puis `project.json`.

La ligne elle-même est dans `environment.cpp`. Vous n'avez pas besoin de le lire pour continuer. Trois choses à savoir :

- le tapis avance à chaque pas, et chaque partie a sa propre vitesse ;
- une partie apporte dix pièces, deux pour chaque bac, dans un ordre aléatoire ;
- une pièce tombe quand son centre atteint l'aiguillage. Elle est alors à moitié sortie de l'image : l'IA doit décider un peu avant.

## 3. Décrire ce qu'elle voit et ce qu'elle fait

Ouvrez `task.json` :

```json
"observation": {
  "before": { "size": 960 },
  "previous": { "size": 960 },
  "now": { "size": 960 }
},
"actions": {
  "gate": { "head": "categorical", "names": ["bin"], "categories": 5 }
},
"rewards": {
  "Right": { "label": "Part in its bin", "weight": 1.0 },
  "Wrong": { "label": "Part in a wrong bin", "weight": 1.0 }
}
```

**La vidéo.** Trois groupes de 960 nombres : l'image actuelle, celle d'il y a deux pas et celle d'il y a quatre pas. Une
image montre où se trouve une pièce. Trois images montrent aussi à quelle vitesse elle avance.

**L'aiguillage.** Un choix parmi cinq à chaque pas : `categorical`, avec 5 `categories`.

**Le score.** Un point pour une pièce dans son bac, un point perdu sinon. Entre deux pièces, rien. C'est tout ce que l'IA
apprendra jamais sur les vis et les écrous.

## 4. Le réseau qui regarde

Ouvrez `network.json`, ou la page **Network** de Studio :

![Le réseau dans Studio](../images/sort-parts/network.png)

```json
"video":    { "type": "concat" },
"see":      { "type": "conv2d", "channels": 3, "height": 24, "width": 40, "filters": 16, "kernel": 5, "stride": 2, "activation": "relu" },
"shape":    { "type": "conv2d", "channels": 16, "height": 10, "width": 18, "filters": 32, "kernel": 3, "stride": 2, "activation": "relu" },
"think":    { "type": "dense", "width": 128, "activation": "relu" },
"gate":     { "type": "categorical_head" }
```

`conv2d` est le bloc des images. Un **filtre** est une petite fenêtre de 5 x 5 pixels qui glisse sur toute l'image et cherche un
motif, comme un bord ou un coin. Le même filtre travaille partout : ce qu'il a appris à gauche de l'image vaut aussi à droite.

| Réglage | Ici | Sens |
|---|---|---|
| `channels` | 3 | les images qui entrent ensemble : nos trois instants. Une photo en couleur en a aussi 3 |
| `height`, `width` | 24, 40 | la taille de l'image |
| `kernel` | 5 | le côté de la fenêtre |
| `stride` | 2 | la fenêtre avance de 2 pixels : le résultat est deux fois plus petit |
| `filters` | 16 | le nombre de motifs recherchés |

La première couche, `see`, trouve des motifs simples. La seconde, `shape`, les combine sur une plus grande partie de l'image : des dents, une tête, un
trou. Ensuite `think` décide, et `gate` donne un nombre par bac.

Comment trouver le `height` et le `width` de la seconde couche ? Sans marge ajoutée autour de l'image, un côté de 24 avec une fenêtre de 5 qui avance de 2 donne
(24 − 5) ÷ 2 + 1 = 10, arrondi à l'entier inférieur. Pour 40, on obtient 18. Dans Studio, la taille est écrite sous le bloc : il suffit de la recopier.

Le fichier contient aussi un `critic`. Seul PPO l'utilise : DQN l'ignore.

## 5. DQN : apprendre du passé

Ouvrez `training.json`. Sa première ligne de réglages est nouvelle :

```json
"algorithm": "dqn",
```

Dans Studio, c'est la première ligne de la page **Training** :

![La page Training : l'algorithme est le premier choix](../images/sort-parts/training.png)

Sans cette ligne, PPOStudio utilise **PPO**. PPO apprend à partir de ce que l'agent vient de faire, puis le jette. **DQN** garde ce qui s'est passé dans une
**mémoire de rejeu**, et s'en sert pour apprendre encore et encore. Chaque pièce tombée est revue de nombreuses fois : c'est précieux quand les images
rendent chaque pas coûteux.

Ce que DQN apprend se dit simplement : pour chaque bac, *combien de points vais-je gagner si je le choisis maintenant ?* Ce sont les cinq nombres qui
sortent du réseau. Pour jouer, il prend le plus grand.

| Réglage | Ici | Sens |
|---|---|---|
| `replay_steps` | 30000 | les 30 000 derniers pas sont gardés |
| `rollout_steps` | 4096 | pas ajoutés à la mémoire à chaque mise à jour |
| `gradient_steps` | 1024 | leçons par mise à jour, chacune sur 64 pas tirés au hasard |
| `gamma` | 0.5 | jusqu'où il regarde vers l'avenir. La pièce tombe en quelques pas : inutile de regarder loin |
| `exploration_updates` | 10 | au début, chaque choix est aléatoire ; après 10 mises à jour, seuls 2 sur 100 le sont |

**Quand choisir DQN ?** Un seul agent, un choix dans une liste, et un jeu lent ou de grandes images. Pour des quantités (un volant) et des pas
lents, il y a SAC. Pour une équipe ou un LSTM, restez avec PPO. [Quel algorithme choisir ?](../guides/algorithms.md) les compare tous.

## 6. Entraîner

```sh
ppokit-run train --project . --updates 60 --history-every 5
```

L'entraînement dure cinq à dix minutes sur un processeur à quatre cœurs, sans carte graphique.

Au début, l'aiguillage bouge au hasard, et une pièce sur cinq tombe dans le bon bac. Toutes les 5 mises à jour, un examen est joué sur 100 parties que
l'entraînement ne voit jamais :

| Mise à jour | Pièces dans le bon bac (`sorted.mean`) |
|---|---|
| 0 | 20 % (hasard) |
| 5 | 82 % |
| 10 | 89 % |
| 20 | 94 % |
| 30 | 95 % |
| 60 | 97 % |

Vos chiffres peuvent être un peu différents : deux autres entraînements, lancés avec d'autres graines, ont donné la même courbe à quelques points près.

L'essentiel du chemin est fait en dix mises à jour. Le reste est plus lent : une pièce défectueuse ressemble presque à une bonne, et chacune est différente.

`passed, new BEST` signifie qu'au moins 95 % des pièces étaient dans leur bac : cette version est gardée.

## 7. La regarder travailler

Le dernier examen utilise 1 000 autres parties :

```sh
ppokit-run eval --project . --suite conveyor_confirmation --best
```

La commande affiche `sorted.mean`, la part des 10 000 pièces tombées dans le bon bac. Trois entraînements ont donné 96,7 %, 97,0 % et 97,1 %.
La part de chaque bac se trouve dans
`checkpoints/evaluation_conveyor_confirmation.json`, sous `aggregates`. Voici l'entraînement qui a donné 97,0 % :

| Bac | Part bien triée |
|---|---|
| Rondelles | 99,8 % |
| Écrous | 99,5 % |
| Vis | 97,7 % |
| Engrenages | 96,7 % |
| Défauts | 91,1 % |

**Lisez ce tableau avant de vous contenter de 97 %.** Neuf pièces défectueuses sur cent sont parties dans un bac de bonnes pièces. Sur une vraie ligne, c'est
ce chiffre qui compte. Une caméra plus précise est la première chose à essayer : à 40 x 24 pixels, une dent manquante n'occupe que quelques pixels.

Regardez ensuite :

```sh
ppokit-run eval --project . --suite conveyor_validation --best --replay
ppokit-viewer --view conveyor_visualiser --replay checkpoints/evaluation_conveyor_validation.ppkr --replay-rate 6
```

En bas à gauche se trouve ce que reçoit l'IA, rien de plus. Le trait jaune est l'aiguillage. **Espace** met en pause, les flèches avancent d'un pas.
Observez l'aiguillage quand une nouvelle pièce entre dans l'image : il bouge souvent avant que la pièce soit entièrement visible.

## 8. Voir ce qu'elle a appris

Voici ce que notre réseau fait d'une image après sa première couche (PPOStudio ne dessine pas cela pour vous). Chaque petite image correspond à un filtre, et une zone claire signifie « mon motif est ici » :

![Trois pièces, et ce que répondent huit filtres de la première couche](../images/sort-parts/filters.png)

La première couche regarde trois instants à la fois. C'est pourquoi certains filtres montrent la pièce à deux endroits, ou une pièce qui vient de sortir.

Personne n'a demandé ces filtres. Certains suivent les bords d'une direction donnée, d'autres s'allument sur le métal, d'autres sur le tapis. L'entraînement
les a trouvés parce qu'ils aident à gagner des points.

## 9. La casser pour comprendre

Le meilleur moyen de savoir ce qu'apporte un choix est de le retirer. Travaillez sur des copies :

```sh
cmake -E copy_directory . ../conveyor_dense
cmake -E copy_directory . ../conveyor_photo
```

**Sans convolutions.** Dans `conveyor_dense/network.json`, dans l'`actor`, remplacez `see` et `shape` par des couches ordinaires :

```json
"see":      { "type": "dense", "width": 16, "activation": "relu" },
"shape":    { "type": "dense", "width": 128, "activation": "relu" },
```

**Sans la vidéo.** Dans `conveyor_photo/network.json`, dans l'`actor`, ne gardez que la dernière image : retirez les nœuds `before`, `previous`
et `video` avec leurs quatre liens, écrivez `"channels": 1` dans `see`, et ajoutez le lien `["now", "see"]`.

Entraînez chaque copie de la même façon, avec `--fresh` pour repartir de zéro :

```sh
ppokit-run train --project ../conveyor_dense --updates 60 --fresh
ppokit-run train --project ../conveyor_photo --updates 60 --fresh
```

Faites ensuite passer aux deux copies le même examen de 1 000 parties, sans `--best`, car aucune n'atteint le seuil de 95 % :

```sh
ppokit-run eval --project ../conveyor_dense --suite conveyor_confirmation
ppokit-run eval --project ../conveyor_photo --suite conveyor_confirmation
```

`not passed` est attendu ici : c'est le résultat, pas une erreur. Nous avons obtenu :

| Réseau | Toutes les pièces | Défauts |
|---|---|---|
| Convolutions, trois images | 97 % | 91 % |
| Couches ordinaires, trois images | 91 % | 73 % |
| Convolutions, une image | 91 % | 71 % |

Regardez les défauts. Sans convolutions, le réseau doit réapprendre une dent manquante à chaque endroit de l'image. Avec une seule
image, il ne sait pas à quelle vitesse le tapis avance, et il juge chaque défaut sur un seul coup d'œil bruité. Les deux reconnaissent encore la plupart des bonnes
pièces, mais laissent passer **trois fois plus** de pièces défectueuses. Chaque ligne vient d'un seul entraînement : les chiffres exacts bougent un peu d'un entraînement à l'autre.

## 10. L'exporter en C

Un réseau entraîné n'est fait que de multiplications et d'additions. PPOStudio l'écrit dans un seul fichier C, sans aucune bibliothèque :

```sh
ppokit-run export --project . --output conveyor.h
cc -std=c99 -O2 conveyor_test.c -o conveyor_test -lm
./conveyor_test
```

Le programme de test fait passer des images enregistrées dans le code C et compare chaque décision avec celle du réseau d'origine : elles doivent être
identiques. `conveyor_report.md` indique la mémoire nécessaire : ici 550 Ko de constantes. Le code est vérifié par rapport à MISRA C:2012 avec cppcheck,
et les écarts sont listés dans le rapport. [Exporter et distribuer votre agent](../guides/ship-your-agent.md) explique comment l'appeler.

**C'est un jeu, pas une machine.** Les vraies pièces présentent de la saleté, des reflets et des chevauchements que notre caméra dessinée n'a pas. Avant une
vraie ligne, entraînez sur des images proches des vraies, testez sur beaucoup de vraies pièces, et gardez une sécurité qui ne dépend pas de l'IA.

## 11. Vos propres images

| Votre problème | Ce qu'il faut changer |
|---|---|
| vos pièces, votre caméra | `environment.cpp`, en C++ : `Camera` fabrique l'image, `Step` dit si le bac était le bon. C'est un travail de développeur ; une simulation en [Python](../../api.html#python) est possible aussi |
| une autre taille d'image | `size` dans `task.json`, puis `height` et `width` des couches |
| la couleur | trois groupes, rouge, vert et bleu, réunis par `concat` : `channels` 3 |
| rien ne bouge | une seule image suffit |
| les petits détails échappent au réseau | plus de pixels, ou un `stride` de 1 dans la première couche |
| l'entraînement est lent | d'abord moins de pixels : la durée augmente avec leur nombre |
| une erreur de mémoire | baissez `replay_steps` |

Commencez petit. Si vous arrivez à reconnaître l'objet dans une image de 40 x 24, le réseau y arrive aussi.

Pour la suite : [Blocs du réseau](../reference/blocks.md#convolution-et-agrégation) décrit chaque réglage de `conv2d` et de `pool2d`, et
[Fichiers du projet](../reference/project-files.md#trainingjson) chaque réglage de DQN.
