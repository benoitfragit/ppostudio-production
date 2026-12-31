# Écrire votre projet

[Documentation](../README.md) › Tutorials

Vous avez en tête un jeu, un robot à simuler ou un autre problème, et vous voulez qu'un agent apprenne à le résoudre. Cette page montre ce qu'il faut écrire, à partir de deux petits exemples complets que vous copiez et modifiez. Ce sont deux petits jeux, la page dit donc « le jeu » : lisez « la simulation » si votre projet n'en est pas un. Vous devez savoir lire du C++ simple. Vous n'avez pas besoin de connaître l'apprentissage automatique.

Aucun fichier pour l'instant ? Studio écrit le projet à votre place, avec vos noms et un jeu vide : [Partir d'un projet vide](empty-project.md).
Pour tout écrire vous-même depuis un dossier vide, réseau et curriculum compris, suivez [Partir de zéro](from-scratch.md).
Votre projet est en Python, ou vous préférez Python ? Consultez [Apprendre à une IA à jouer à Flappy Bird](python-games.md) : rien à compiler.
Votre programme doit garder sa propre boucle ? Consultez [Utiliser votre propre boucle](your-own-loop.md).
Si vous n'avez jamais entraîné d'agent, faites d'abord [Votre premier agent, en images](first-agent.md) : 15 minutes, presque pas de code.

**Vous écrivez une seule bibliothèque, le jeu** (une `.dll` sous Windows, un `.so` sous Linux). PPOStudio se charge de l'entraînement. Il n'y a pas non plus de bibliothèque à écrire pour l'évaluation : c'est un petit fichier texte.

| Étape | Vous allez |
|---|---|
| [1](#1-copier-un-exemple-et-le-voir-apprendre) | copier un exemple et le voir apprendre |
| [2](#2-les-fichiers) | voir à quoi sert chaque fichier |
| [3](#3-les-règles-environmentcpp) | lire les règles du jeu |
| [4](#4-les-noms-taskjson) | donner un nom à chaque nombre |
| [5](#5-assez-bon-lévaluation) | décider quand l'agent est assez bon |
| [6](#6-en-faire-votre-projet) | transformer l'exemple en votre projet |
| [7](#7-en-cas-de-problème) | corriger les erreurs courantes |

Quelques mots reviennent partout :

| Mot | Sens |
|---|---|
| **pas** | un instant du jeu : l'agent agit une fois |
| **épisode** | une partie entière |
| **mise à jour** | un cycle d'apprentissage, après quelques parties |
| **graine** | le nombre qui fixe le hasard : la même graine redonne les mêmes parties |
| **LATEST** | l'agent à la fin de l'entraînement |
| **BEST** | le meilleur agent vu pendant l'entraînement, gardé dans son propre fichier |

## 1. Copier un exemple et le voir apprendre

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, pas l'application seule : [téléchargez-le](../../downloads.html?product=sdk) et mettez-le dans le dossier `ppostudio` de votre
  dossier personnel ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Comptez environ 45 minutes ; chaque entraînement dure quelques secondes.

Dans **chaque nouveau terminal**, tapez d'abord la ligne qui lui permet de trouver les programmes de PPOStudio. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer (il trouve aussi `cmake`), puis tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Pour vérifier : `ppokit-run --help` doit afficher la liste de ses commandes.

**Choisissez l'exemple le plus proche de votre projet :**

| | `lander` | `cart` |
|---|---|---|
| Le jeu | un vaisseau tombe, son moteur le ralentit, il doit se poser en douceur | un chariot roule sur une ligne, il doit s'arrêter sur la marque |
| L'agent décide | **un choix** : moteur éteint ou allumé | **une valeur continue** : la force de la poussée, de -1 à 1 |
| Avec une image | oui | non, donc moins de fichiers |

Cette page suit `lander`. `cart` a les mêmes fichiers, dans le même ordre. Sans image, **Play** ne montre rien : jugez-le avec **Evaluate**. Si vous voulez regarder votre agent, partez de `lander`.

![Le vaisseau, moteur allumé, au-dessus du sol](../images/your-own-game/play.png)

**Copiez-le et donnez-lui votre nom.** Le mot `lander` doit devenir votre nom dans tous les fichiers.

- Sous Linux, dans un terminal :

  ```sh
  cp -r "$HOME/ppostudio/share/PPOStudio/examples/lander" mygame
  cd mygame
  sed -i 's/lander/mygame/g' *.* eval/*.json
  ```

- Sous Windows : copiez le dossier `share\PPOStudio\examples\lander` avec l'Explorateur et renommez-le `mygame`. Ouvrez-le
  dans votre éditeur de code et utilisez *Remplacer dans les fichiers*, avec *Respecter la casse* activé : `lander` devient `mygame`. Ouvrez ensuite
  **Developer PowerShell for VS 2022** dans ce dossier pour les commandes suivantes.

Un nom se compose de lettres minuscules, de chiffres et de `_`, et commence par une lettre. Évitez les mots du C++, comme `time` ou `class`.
`Lander` avec une majuscule reste à quelques endroits : c'est normal.

**Compilez-le**, dans le dossier `mygame` :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation se termine par `Built target mygame_libraries` (ou par une ligne sur cette cible sous Windows), et votre dossier contient de nouveaux fichiers : `mygame_environment`, `mygame_visualiser` et `ppokit_graph_network`, terminés par `.so` ou `.dll`. PPOStudio les cherche là, à côté de `project.json`. Plus tard, après chaque changement, seule la seconde ligne est nécessaire.

**Entraînez-le :**

1. lancez `ppokit-studio` et cliquez sur **Open project** ; donnez le chemin complet de votre dossier `mygame` ;
2. cliquez sur **Train** : après quelques secondes, l'agent se pose à chaque fois ;
3. cliquez sur **Play** pour le regarder, puis sur **Stop**.

## 2. Les fichiers

| Fichier | Ce qu'il dit | Votre rôle |
|---|---|---|
| `environment.cpp` | les règles du jeu | **l'écrire** |
| `task.json` | un nom pour chaque nombre : ce que l'agent voit, ce qu'il fait et ce qui est récompensé | **l'écrire** |
| `eval/validation.json`, `eval/confirmation.json` | quand l'agent est assez bon | **les écrire**, ou utiliser la page **Evaluation** |
| `network.json` | le cerveau de l'agent | changer un mot ou deux, voir l'[étape 6](#6-en-faire-votre-projet) |
| `visualiser.cpp` | l'image (`lander` seulement) | le modifier quand le reste fonctionne |
| `training.json`, `project.json`, `CMakeLists.txt` | les réglages de l'entraînement, les noms des bibliothèques, la façon de compiler | ne pas y toucher |

## 3. Les règles : environment.cpp

Le jeu est une seule classe C++. PPOStudio l'appelle ; vous n'appelez jamais PPOStudio. Vous écrivez quatre fonctions.

### Reset : commencer une nouvelle partie

```cpp
void Reset(float* observation, float* world)
{
    height_ = std::uniform_real_distribution<double>(0.6, 1.0)(random_);
    speed_ = std::uniform_real_distribution<double>(-0.015, 0.0)(random_);
    fuel_ = 1.0;
    motor_ = false;
    landed_ = false;
    steps_ = 0;
    Observe(observation, world);
}
```

Mettez-y un peu de hasard, comme ici : un agent qui part toujours du même endroit n'apprend que cet endroit.

### Observe : ce que voit l'agent

```cpp
observation[0] = static_cast<float>(height_);
observation[1] = static_cast<float>(speed_ / 0.05);
observation[2] = static_cast<float>(fuel_);
```

Ramenez chaque nombre près de l'intervalle de -1 à 1 : l'agent apprend beaucoup mieux. Ici, la vitesse est divisée par 0.05, à peu près sa plus grande valeur.

### Step : jouer un instant

Cette fonction fait toujours les cinq mêmes choses. Ceci est un résumé ; le fichier contient toutes les lignes :

```cpp
// 1. Read the action: 0 or 1.
motor_ = action[0] > 0.5F && fuel_ > 0.0;

// 2. Move the world.
speed_ += motor_ ? MotorPower - Gravity : -Gravity;
height_ += speed_;

// 3. Give the rewards: one value per reward of task.json, times its weight.
rewards[0] = weights_[0] * (landed_ ? 1.0 : 0.0);

// 4. Write what the agent sees now.
Observe(observation, world);

// 5. Say whether the game is over.
if (touched || lost) return StepEnd::Terminated;
return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
```

| Valeur renvoyée | Quand |
|---|---|
| `StepEnd::Running` | la partie continue |
| `StepEnd::Terminated` | la partie est finie, gagnée **ou** perdue |
| `StepEnd::Truncated` | le temps est écoulé et rien n'est décidé |

### EpisodeMetrics : mesurer la partie qui vient de finir

```cpp
metrics[0] = landed_ ? 1.0 : 0.0;   // did it land?
metrics[1] = std::abs(speed_);      // its speed at the end
```

Ce sont les nombres que juge l'évaluation. **C'est le seul code dont une évaluation a besoin.**

Laissez le reste du fichier tel quel. `SetWeights` et `Weights` permettent à Studio de changer le poids d'une récompense, et la dernière
ligne, `PPOKIT_ENVIRONMENT(...)`, crée la bibliothèque.

### De bonnes récompenses

Une récompense doit dire **à quel point** les choses vont bien, pas seulement gagné ou perdu. La première version de ce jeu donnait -1 pour tout écrasement. Sur 6 entraînements, 2 n'ont jamais appris : ils tombaient sans utiliser le moteur, car chaque essai coûtait du carburant et ne changeait rien d'autre. Dans la version que vous avez, un écrasement violent coûte plus cher qu'un choc léger :

```cpp
rewards[1] = weights_[1] * (lost ? -1.0 : (touched && !landed_ ? speed_ / HardestImpact : 0.0));
```

Les 6 mêmes entraînements ont alors tous appris, en 30 mises à jour ou moins.

## 4. Les noms : task.json

`task.json` donne un nom à chaque nombre du code C++. **L'ordre doit être le même dans les deux fichiers.**

| Dans `task.json` | Dans `environment.cpp` |
|---|---|
| `observation` : `height`, `speed`, `fuel` | `observation[0]`, `[1]`, `[2]` |
| `actions` : `motor` | `action[0]` |
| `rewards` : `Landed`, `Crashed`, `Fuel` | `rewards[0]`, `[1]`, `[2]` |
| `metrics` : `landed`, `touchdown_speed` | `metrics[0]`, `[1]` |
| `world` : `height`, `speed`, `fuel`, `motor` | `world[0]` à `[3]` : seulement pour l'image, l'agent ne le voit jamais |

Studio affiche le résultat dans **Environment**, en trois onglets, **Observations**, **Actions** et **Rewards** :

![L'onglet Rewards : les trois récompenses du jeu avec leur poids](../images/your-own-game/task.png)

Une mesure est un `flag` (oui ou non) ou un `number`. L'évaluation les appelle ainsi :

| Dans `task.json` | Dans l'évaluation | Sens |
|---|---|---|
| `"landed": { "kind": "flag" }` | `landed.rate` | part des parties où la réponse était oui : 0.95 signifie 95 % |
| `"touchdown_speed": { "kind": "number" }` | `touchdown_speed.mean` | moyenne sur les parties |

## 5. Assez bon ? L'évaluation

Une évaluation joue des parties sur lesquelles l'agent ne s'est jamais entraîné, lit les mesures de l'étape 3 et les compare à vos seuils.
**C'est un fichier, pas un programme.** Voici `eval/validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "mygame_validation",
  "seeds": { "first": 2001, "count": 8 },
  "episodes": 4,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "landed.rate": ">= 0.95" },
  "best": [
    { "metric": "landed.rate", "prefer": "higher" },
    { "metric": "touchdown_speed.mean", "prefer": "lower" }
  ]
}
```

| Ligne | En clair |
|---|---|
| `seeds`, `episodes` | jouer 8 séries de 4 parties : 32 parties, les mêmes à chaque fois |
| `gates` | l'évaluation est réussie quand au moins 95 % des parties finissent par un atterrissage en douceur |
| `during_training` | la lancer toutes les 10 mises à jour de l'entraînement |
| `best` | parmi les agents qui réussissent, garder comme BEST celui qui se pose le plus souvent ; à égalité, celui qui se pose le plus doucement |

La page **Evaluation** de Studio écrit le même fichier pour vous. Quand elle enregistre, elle donne aux fichiers le nom des évaluations :
`eval/mygame_validation.json`.

![La page Evaluation : 8 graines de 4 parties, réussite si landed.rate vaut au moins 0.95](../images/your-own-game/evaluation.png)

Il y a deux évaluations, sur des parties différentes :

- `validation` tourne pendant l'entraînement et choisit le BEST ;
- `confirmation` ne tourne pas pendant l'entraînement : c'est l'examen final. Cliquez sur **Evaluate** : Studio joue les deux, avec
  l'agent LATEST.

### Exercice : juger le carburant restant

1. Dans `task.json`, ajoutez une troisième mesure à la fin de `metrics` (et la virgule qui la précède) :
   `"fuel_left": { "kind": "number", "label": "Fuel left" }`
2. Dans `environment.cpp`, mettez `MetricCount` à 3 et ajoutez dans `EpisodeMetrics` : `metrics[2] = fuel_;`
3. Compilez de nouveau : `cmake --build build --config Release`
4. Dans Studio, revenez en arrière avec la flèche en haut à gauche et rouvrez le projet.
5. Dans **Evaluation**, cliquez sur **validation**, puis sur **Suite settings**. Sous la ligne **Pass if**, cliquez sur **+ Add a condition**, choisissez `fuel_left.mean`,
   gardez **is at least** et remplacez `0.9` par `0.5` : il doit rester la moitié du carburant.
6. Cliquez sur **Evaluate now**. Studio enregistre le fichier et indique *passed* ou *failed*.

## 6. En faire votre projet

L'exemple fonctionne. Changez une chose, compilez, entraînez, puis changez la suivante : si quelque chose casse, vous savez d'où vient le problème.

**D'abord, écrivez sur papier** ce que l'agent voit, ce qu'il décide et ce qu'est une partie gagnée. Si vous ne pouviez pas jouer avec ce qu'il voit, l'agent ne le peut pas non plus.

**Suivez ensuite ce tableau.** Chaque ligne est complète : faites tout ce qu'elle contient, puis compilez de nouveau.

| Vous changez | Dans `environment.cpp` | Dans `task.json` | Ailleurs |
|---|---|---|---|
| ce que l'agent **voit** | `Observe` | `observation` → `fields` : **un nom pour chaque `observation[...]`** | |
| ce qu'il **décide** | les premières lignes de `Step` | `actions`, voir plus bas | `network.json`, voir plus bas |
| une **récompense** | `rewards[...]` dans `Step` | `rewards` | |
| une **mesure** | `EpisodeMetrics`, et `MetricCount` = leur nombre | `metrics` | `eval/*.json` : son nom **et un seuil adapté à votre projet**, dans les deux fichiers |
| ce que montre l'**image** | les lignes `world[...]`, et `WorldSize` = leur nombre | `world` → `fields` | `visualiser.cpp` : `Render`, et la taille `4` dans `Input("ship", {4})`, `{{"ship", 4}}` et `size() < 4` |

Comptez deux fois ce que voit l'agent : avec un `observation[...]` de plus que de noms, le jeu se compile et tourne, mais il écrit
hors de sa mémoire et tout peut arriver.

**Ce que décide l'agent**, avec les lignes à copier :

| Vous voulez | `actions` dans `task.json` | Vous lisez dans `Step` | Dans `network.json`, bloc de l'acteur |
|---|---|---|---|
| un choix parmi 3 | `"move": { "head": "categorical", "names": ["move"], "categories": 3 }` | `action[0]` vaut 0, 1 ou 2 | `"type": "categorical_head"` |
| deux valeurs continues | `"push": { "head": "gaussian", "names": ["x", "y"], "bounds": [-1, 1], "map": "clip" }` | `action[0]` et `action[1]`, que vous bornez | `"type": "gaussian_head"` |

Pour un choix, lisez-le comme un nombre entier :

```cpp
int const choice = static_cast<int>(action[0]);
```

Une valeur continue peut dépasser un peu ses bornes. Bornez-la toujours, comme le fait `cart` :

```cpp
double const push = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
```

**Après un changement de ce que l'agent voit ou décide**, l'ancien agent ne convient plus. Dans **Launch settings**,
réglez **Start** sur **Start from scratch**, puis cliquez sur **Train**.

**À chaque compilation :** arrêtez d'abord l'entraînement et fermez le Viewer, puis rouvrez le projet dans Studio.
Seuls les poids des récompenses se changent sans compiler, dans **Environment → Rewards**. Vous pouvez aussi y déclarer une observation, une action ou une récompense : voir
[Modifier les récompenses, les observations et les actions dans Studio](edit-the-task.md).

**Votre jeu ou votre simulateur existe déjà en C++ ?** Gardez-le. La classe se contente alors de l'appeler : `Reset` le redémarre, `Step` lui donne
l'action et lit son état.

## 7. En cas de problème

| Vous voyez | Faites ceci |
|---|---|
| **Train** est grisé | le jeu n'est pas compilé : lancez les deux commandes `cmake` de l'étape 1 dans le dossier de votre projet |
| `compiled task contract differs from task.json` | `task.json` a changé : compilez de nouveau |
| `... rebuild the libraries` | compilez de nouveau. Le message est toujours là ? `MetricCount` ou `WorldSize` n'est pas égal au nombre de noms dans `task.json` |
| `the task has no categorical action`, ou `no Gaussian action` | `network.json` contient le mauvais bloc pour votre action : voir l'étape 6 |
| `port 'ship' expects 4 ...` | l'image attend un autre nombre de valeurs : voir la dernière ligne du tableau de l'étape 6 |
| `task.json changed its shapes or names` | l'ancien agent ne convient plus : **Start from scratch**, ou `ppokit-run train --fresh --project .` |
| L'agent s'entraîne mais n'apprend pas | vérifiez qu'une partie gagnée rapporte plus de récompense qu'une partie perdue, que `Reset` initialise chaque variable et que le jeu peut être gagné : affichez quelques pas à l'écran avec `std::printf`. Lisez ensuite [Mon agent n'apprend pas](../guides/why-not-learning.md) |
| **Evaluate** échoue, alors que l'évaluation indiquait *passed* pendant l'entraînement | l'agent LATEST est dans un creux ; **Play** utilise le BEST. Entraînez un peu plus et évaluez de nouveau |
| La courbe est haute mais l'évaluation n'est jamais réussie | `EpisodeMetrics` ne mesure pas ce que vous récompensez, ou un seuil ne convient pas à votre projet |
| Un autre message | [Messages d'erreur](../guides/troubleshooting.md) |

La même chose sans Studio, dans le dossier de votre projet :

```sh
ppokit-run train --project . --updates 100
ppokit-run eval --project .
```

## Et ensuite ?

| Vous voulez | Lisez |
|---|---|
| mettre l'agent dans votre programme, en C pur | [Exporter et distribuer votre agent](../guides/ship-your-agent.md) |
| connaître chaque champ de chaque fichier | [Fichiers du projet](../reference/project-files.md) |
| faire jouer plusieurs agents ensemble | [MAPPO pas à pas](mappo-step-by-step.md) |

---

← [Voiture de course en Python](car-racing.md) · [Toute la documentation](../README.md) · [Utiliser votre propre boucle](your-own-loop.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
