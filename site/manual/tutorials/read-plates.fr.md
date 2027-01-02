# Lire une plaque : imitation, puis PPO

[Documentation](../README.md) › Tutorials

Vous donnez à l'IA l'image d'une plaque d'immatriculation. En une seule décision, elle écrit les sept caractères : trois lettres, puis quatre chiffres.

![Une plaque arrive, le réseau la parcourt, puis écrit ses sept caractères](../images/read-plates/reading.gif)

Cet exemple change trois choses par rapport aux autres :

- **Une grande image.** L'IA reçoit 320 × 104 pixels d'un coup, soit 33 280 nombres. Le [convoyeur](sort-parts.md) en reçoit 2 880.
- **Sept réponses à la fois.** Elle ne choisit pas une commande : elle donne sept caractères dans la même décision.
- **Deux algorithmes à la suite.** L'IA copie d'abord les bonnes réponses, avec l'**imitation**. **PPO** corrige ensuite une partie des erreurs qui restent.

Comptez 20 minutes, dont deux d'entraînement. Aucune carte graphique n'est nécessaire, et l'exemple dessine lui-même ses plaques : il n'y a rien à télécharger en plus du SDK. Vous pouvez aussi [écrire une plaque et la faire lire dans votre navigateur](../../plates.html).

| Étape | Vous ouvrez | Vous allez |
|---|---|---|
| [1](#1-compiler-lexemple) | le dossier | compiler l'exemple |
| [2](#2-ce-que-lia-voit-et-ce-quelle-répond) | `task.json` | comprendre l'image, les réponses et la récompense |
| [3](#3-le-réseau) | `network.json` | suivre l'image dans trois convolutions |
| [4](#4-entraîner) | | lancer les deux entraînements |
| [5](#5-pourquoi-deux-algorithmes) | `learning/` | comprendre ce que fait chacun |
| [6](#6-la-regarder-lire) | Studio | regarder l'IA lire de nouvelles plaques |
| [7](#7-les-mêmes-étapes-dans-studio) | Studio | refaire l'entraînement à la souris |
| [8](#8-lexporter-en-c) | | l'exporter en C |
| [9](#9-vos-propres-images) | `synthetic.hpp` | savoir quoi changer pour votre projet |

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, version 2.12 ou plus récente, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et suivez les étapes de sa page ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Dans **chaque nouveau terminal**, tapez d'abord cette ligne. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer, puis tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

## 1. Compiler l'exemple

Copiez l'exemple dans votre dossier personnel, puis compilez-le. Sous Windows, les mêmes lignes marchent dans Developer PowerShell :

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/plates" plates
cd plates
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

**Vous devez voir** apparaître deux bibliothèques à côté de `project.json` : le jeu (`plates_environment`) et son affichage (`plates_visualiser`).

## 2. Ce que l'IA voit et ce qu'elle répond

Chaque partie dure une seule décision. Le jeu dessine une nouvelle plaque, l'IA la lit, et la partie se termine.

![Six plaques dessinées par l'exemple. La taille, l'épaisseur et la position des caractères changent un peu](../images/read-plates/plates.png)

Les caractères sont tirés au hasard. Leur taille, leur épaisseur et leur position changent aussi d'une plaque à l'autre. Ouvrez `task.json` :

```json
"observation": { "plate": { "size": 33280 } },
"actions": {
  "letters": { "head": "categorical", "names": ["l1", "l2", "l3"], "categories": 26 },
  "digits": { "head": "categorical", "names": ["d1", "d2", "d3", "d4"], "categories": 10 }
},
"rewards": {
  "CorrectFraction": { "label": "Fraction of characters in the right place", "weight": 1.0 }
}
```

**L'image.** Un nombre par pixel, de 0 (noir) à 1 (blanc), ligne après ligne.

**Les réponses.** Trois choix parmi 26 lettres et quatre choix parmi 10 chiffres. Ce sont des actions comme les autres : `categorical` désigne un choix dans une liste, et `names` donne un nom à chacun.

**La récompense.** Chaque caractère juste rapporte 1/7. Six caractères sur sept donnent donc 6/7, et une plaque parfaite donne 1.

## 3. Le réseau

Ouvrez `network.json`, ou la page **Network** de Studio :

![Le réseau dans Studio : l'image, trois blocs Conv 2D, puis les réponses](../images/read-plates/network.png)

```json
"pixels": { "type": "input", "from": "observation.plate" },
"conv1": { "type": "conv2d", "channels": 1, "height": 104, "width": 320, "kernel": 5, "stride": 2, "filters": 8, "activation": "relu" },
"conv2": { "type": "conv2d", "channels": 8, "height": 50, "width": 158, "kernel": 3, "stride": 2, "filters": 16, "activation": "relu" },
"conv3": { "type": "conv2d", "channels": 16, "height": 24, "width": 78, "kernel": 3, "stride": 2, "filters": 16, "activation": "relu" },
"read": { "type": "categorical_head" }
```

Une **convolution** fait glisser une petite fenêtre sur l'image et cherche partout le même motif. Un `stride` de 2 divise la hauteur et la largeur par deux environ. Voici ce que les deux premières couches de l'IA entraînée font d'une plaque :

![La même plaque vue par les huit filtres de la première couche, puis par les seize filtres de la deuxième](../images/read-plates/filters.png)

Certains filtres gardent le contour des caractères, d'autres leur intérieur. Personne ne les a réglés : ils viennent de l'entraînement. Le dernier bloc, `read`, donne une note à chaque lettre et à chaque chiffre possibles, pour les sept positions.

Le programme ne découpe pas les caractères et ne redresse pas l'image. Le réseau reçoit la plaque entière.

## 4. Entraîner

Une seule commande lance les deux entraînements, l'un après l'autre :

```sh
cmake --build build --config Release --target plates_train
```

Il faut environ une minute et demie sur un processeur à quatre cœurs.

![Six plaques pendant l'imitation : presque toutes les lectures sont fausses au début, puis toutes sont justes](../images/read-plates/learning.gif)

Les deux IA sont ensuite évaluées sur 4 096 plaques qu'elles n'ont jamais vues :

| IA, dans `build/learning/` | Caractères justes | Plaques entièrement justes |
|---|---|---|
| `imitation.ppokit` | 99,68 % | 97,73 % |
| `imitation-ppo.ppokit` | 99,72 % | **98,02 %** |

**Vous devez obtenir** des résultats proches. Ils sont dans `imitation.json` et `imitation-ppo.json`, sous `aggregates` : `characters.mean` pour les caractères et `exact.rate` pour les plaques.

Pour recommencer, utilisez un nouveau dossier de compilation : la commande refuse d'écraser un `build/learning/` qui existe déjà.

## 5. Pourquoi deux algorithmes

**Avec PPO seul**, l'IA doit tout trouver par essais. Au début, elle écrit sept caractères au hasard, et la récompense lui dit combien sont justes, mais pas lesquels. Dans notre essai, elle plafonne autour de 44 % de caractères justes, même après 1 500 mises à jour.

**L'imitation** part des bonnes réponses. Le jeu connaît la plaque qu'il vient de dessiner : il enregistre 8 192 images avec leur réponse, et l'IA apprend à donner la même. C'est le rôle de `Teacher` dans `environment.cpp` :

```cpp
void Teacher(float* action) const
{
    std::copy(current_.labels.begin(), current_.labels.end(), action);
}
```

Ces réponses servent seulement à l'entraînement. L'IA ne reçoit que les pixels.

**PPO continue ensuite** à partir de cette copie. L'IA lit de nouvelles plaques et reçoit la récompense de la tâche. Les réglages de `learning/ppo.json` sont très doux, pour ne pas abîmer ce qu'elle sait déjà :

| Réglage | Ici | Ce qu'il fait |
|---|---|---|
| `actor_learning_rate` | 0,000002 | de toutes petites corrections |
| `entropy_coefficient` | 0,001 | presque plus d'essais au hasard |
| `critic_updates` | 3 | les trois premières mises à jour servent seulement au critique, qui apprend à prévoir la récompense |

![La même plaque lue par les deux IA. L'imitation confond le O avec un D ; après PPO, les sept caractères sont justes](../images/read-plates/after-ppo.png)

Dans notre essai, PPO a corrigé 15 plaques et en a manqué 3 que l'imitation lisait bien. **Le gain est petit** : ici, l'imitation fait l'essentiel du travail. Retenez surtout la méthode. Si vous connaissez les bonnes réponses, commencez par les faire copier. Ajoutez PPO quand la récompense mesure quelque chose que les réponses ne disent pas, comme dans [Imiter un régulateur, puis le dépasser](copy-a-controller.md).

## 6. La regarder lire

Ouvrez le projet dans Studio :

```sh
ppokit-studio .
```

1. Dans **Launch settings**, ouvrez les réglages avancés.
2. Dans **Play with**, choisissez **Custom file**, puis tapez `build/learning/imitation-ppo.ppokit`.
3. Cliquez sur **Play**.

Une case rouge signale un caractère faux. Essayez ensuite `build/learning/imitation.ppokit` pour voir l'IA avant PPO.

## 7. Les mêmes étapes dans Studio

Le bouton **Train** lance **PPO seul** si vous ne changez rien. Pour faire les deux entraînements à la souris, partez d'une copie neuve et compilée de l'exemple :

1. Dans **Training**, réglez **Learning algorithm** sur **Imitation**.
2. Réglez **Minibatch size** sur **64** et **Corrections per update** sur **16**. Dans **Advanced settings**, réglez **Episodes kept aside** sur **10** et **Seed** sur **7**.
3. Sous **Demonstrations**, demandez **8192** épisodes, puis cliquez sur **Record the teacher**.
4. Dans **Launch settings**, réglez **Length** sur **44**, puis cliquez sur **Train**.
5. Revenez dans **Training** et cliquez sur **Improve the copy**. Réglez **Learning rate** sur **0.000002** et **Exploration** sur **0.001**. Dans **Launch settings**, réglez **Length** sur **20**, puis cliquez de nouveau sur **Train**.

Studio enregistre d'autres plaques que la commande de l'étape 4 : vos résultats peuvent être un peu différents.

## 8. L'exporter en C

```sh
ppokit-run export --project . --policy build/learning/imitation-ppo.ppokit --output plates.h
cc -std=c99 -O2 plates_test.c -o plates_test -lm
./plates_test
```

**Vous devez voir** `OK: 16 decisions and 2 refusals, 0 failed` : le programme C prend les mêmes décisions que l'IA d'origine. Le réseau occupe 3,2 Mo de constantes, sans aucune bibliothèque. La [démo de cette page](../../plates.html) utilise ce fichier C, compilé pour le navigateur : une lecture prend quelques millisecondes.

## 9. Vos propres images

| Votre projet | Ce qu'il faut changer |
|---|---|
| un autre format de texte | `names` et `categories` dans `task.json`, puis les tirages de `synthetic.hpp` |
| une autre taille d'image | `size` dans `task.json`, puis `height` et `width` des trois convolutions |
| d'autres polices, des ombres, des images penchées | le dessin de la plaque, dans `synthetic.hpp` |
| vos propres images avec leurs réponses | la lecture de vos fichiers à la place de `Generate`, et les réponses dans `Teacher` |
| une réponse unique, comme « bonne pièce » ou « défaut » | une seule action `categorical` |

**Une IA lit ce qu'elle a appris à lire.** Celle-ci n'a vu que des plaques dessinées, nettes et droites. Sur 28 photos réelles, elle ne trouve que 59 % des caractères. Pour de vraies photos, il faut l'entraîner sur des images qui leur ressemblent. Le fichier `README.md` de l'exemple explique comment essayer avec un jeu de photos public.

Pour la suite : [Trier des pièces en vidéo](sort-parts.md) apprend à reconnaître des images sans aucune réponse, et [Blocs du réseau](../reference/blocks.md#convolution-et-agrégation) décrit chaque réglage de `conv2d`.
