# Partir de zéro : votre première IA, depuis un dossier vide

[Documentation](../README.md) › Tutorials

Vous partez d'un **dossier vide**. Vous tapez chaque fichier vous-même, dans l'ordre, et vous voyez ce que chacun apporte. À la fin, vous avez un petit jeu, un agent avec son propre cerveau, un entraînement que vous comprenez, et un robot qui fait ceci :

![À gauche : avant l'entraînement, le robot heurte le mur ou le bord. À droite : après l'entraînement, le robot passe la porte et atteint l'étoile](../images/from-scratch/starbot-before-after.gif)

Pas de modèle tout prêt, pas d'exemple à copier, rien de caché : chaque ligne nécessaire est sur cette page, avec son rôle. Vous devez savoir lire du C++ simple. Vous n'avez pas besoin de connaître l'apprentissage automatique. Comptez environ une heure.

| Étape | Vous écrivez | Vous allez |
|---|---|---|
| [0](#0-installer-ppostudio) | | installer PPOStudio |
| [1](#1-lidée) | | comprendre le jeu et les sept mots de cette page |
| [2](#2-décrire-le-jeu-taskjson) | `task.json` | dire ce que l'agent voit, fait et gagne |
| [3](#3-écrire-le-jeu-environmentcpp) | `environment.cpp` | écrire les règles, morceau par morceau |
| [4](#4-compiler-le-jeu-cmakeliststxt) | `CMakeLists.txt` | compiler le jeu |
| [5](#5-ouvrir-le-jeu-dans-studio-projectjson) | `project.json` | l'ouvrir dans Studio |
| [6](#6-construire-le-cerveau-lacteur-et-le-critique) | `network.json` | dessiner l'acteur et le critique |
| [7](#7-régler-lentraînement-trainingjson) | `training.json` | choisir comment il apprend |
| [8](#8-décider-ce-que-bon-veut-dire-eval) | `eval/*.json` | décider ce que « bon » veut dire |
| [9](#9-entraîner) | | entraîner, et lire la courbe |
| [10](#10-voir-lagent-jouer-visualisercpp) | `visualiser.cpp` | dessiner le jeu et le regarder |
| [11](#11-rendre-le-jeu-difficile-le-curriculum) | `curriculum.json` | rendre le jeu difficile, voir l'agent échouer, puis corriger avec un curriculum |
| [12](#12-apprendre-plus-vite-changer-les-réglages) | | changer les réglages, et mesurer ce que cela apporte |
| [13](#13-cest-terminé-ce-que-vous-pouvez-faire-maintenant) | | l'utiliser, et créer le vôtre |

Un blocage, ou une lettre fausse quelque part ? Les fichiers terminés sont dans [examples/starbot](../../examples/starbot) : comparez-les aux vôtres. [En cas de problème](#en-cas-de-problème) donne la liste des messages habituels.

## 0. Installer PPOStudio

Suivez [Installer PPOStudio](../../downloads.html?product=sdk) : quelques minutes, une seule fois, sous Linux ou Windows. PPOStudio se trouve ensuite dans le dossier `ppostudio` de votre dossier personnel. Choisissez le **SDK C++**, pas l'application seule, et installez CMake et un compilateur C++ : sous Linux, `sudo apt install cmake g++` ; sous Windows, Visual Studio 2022 avec « Desktop development with C++ ».

Dans **chaque nouveau terminal**, tapez d'abord la ligne qui lui permet de trouver les programmes :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer (il trouve aussi `cmake`), et tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Vérifiez que tout fonctionne. Le programme doit afficher la liste de ses commandes :

```sh
ppokit-run --help
```

## 1. L'idée

Un robot bleu se trouve à gauche d'une pièce. Une étoile est à droite. Entre les deux, il y a un mur, avec une porte. Le robot doit atteindre l'étoile sans toucher le mur ni les bords de la pièce.

![La pièce : le robot à gauche, le mur et sa porte au milieu, l'étoile à droite](../images/from-scratch/room.png)

Vous n'écrirez **jamais** « va à la porte, puis à l'étoile ». Vous écrivez les règles du jeu, et l'agent trouve comment jouer en essayant, des milliers de fois. Cette façon d'apprendre s'appelle l'*apprentissage par renforcement*, et PPO est la recette qu'utilise PPOStudio.

![La boucle : le jeu montre à l'agent ce qu'il voit, l'agent répond par une action, le jeu répond par une récompense](../images/from-scratch/loop.png)

Sept mots suffisent :

| Mot | Ici |
|---|---|
| **agent** | celui qui joue : il choisit où va le robot |
| **pas** | un instant du jeu : l'agent agit une fois |
| **épisode** | une partie entière, du départ jusqu'à l'étoile, à un choc ou à la fin du temps |
| **observation** | les nombres que l'agent voit à chaque pas |
| **action** | ce qu'il décide à chaque pas |
| **récompense** | les points qu'il reçoit à chaque pas. L'agent apprend à en obtenir le plus possible |
| **mise à jour** | un tour d'apprentissage : l'agent joue quelques parties, puis se corrige |

Vous rencontrerez aussi le **retour**, la somme des récompenses d'un épisode, et la **politique**, la façon de jouer de l'agent : c'est ce que produit un entraînement.

## 2. Décrire le jeu : task.json

Revenez dans votre dossier personnel et créez un dossier vide, avec à l'intérieur un dossier `eval` pour plus tard. Désormais, **chaque fichier va dans `starbot`**, et chaque commande se tape dans ce dossier :

```sh
cd "$HOME"
mkdir starbot
cd starbot
mkdir eval
```

PPOStudio ne connaît que des nombres. `task.json` donne un nom à chacun d'eux. Créez le fichier `task.json` :

```json
{
  "schema": "ppokit.task/1",
  "name": "starbot",
  "namespace": "starbot",
  "observation": {
    "robot": { "fields": ["robot_x", "robot_y"] },
    "star": { "fields": ["star_dx", "star_dy"] },
    "door": { "fields": ["door_dy"] }
  },
  "actions": {
    "move": { "head": "categorical", "names": ["direction"], "categories": 4 }
  },
  "rewards": {
    "Star": { "label": "Star caught", "weight": 1.0 },
    "Crash": { "label": "Wall or edge touched", "weight": 1.0 },
    "Time": { "label": "Time passing", "weight": 1.0 }
  },
  "metrics": {
    "caught": { "kind": "flag", "label": "Star caught" },
    "steps": { "kind": "number", "label": "Steps played" }
  },
  "world": {
    "scene": { "fields": ["robot_x", "robot_y", "star_x", "star_y", "door_y", "door_width"] }
  }
}
```

| Élément | Ce qu'il dit |
|---|---|
| `schema` | de quel type de fichier il s'agit. Tous les fichiers de PPOStudio commencent par cette ligne |
| `name`, `namespace` | le nom du jeu, et le nom que son code C++ utilisera |
| `observation` | **ce que l'agent voit** : 5 nombres, en 3 groupes. Où est le robot ; à quelle distance est l'étoile, en largeur (`dx`) et en hauteur (`dy`) ; à quelle distance, vers le haut ou vers le bas, est le milieu de la porte |
| `actions` | **ce qu'il décide** : un choix parmi 4 (`categorical`), à savoir gauche, droite, bas ou haut |
| `rewards` | **ce qu'il gagne** : trois sortes de points. Le poids `weight` multiplie les points de sa ligne ; 1 ne change rien |
| `metrics` | **comment vous le jugerez** : a-t-il attrapé l'étoile (`flag` : oui ou non), et en combien de pas (`number`) |
| `world` | ce dont l'image a besoin. L'agent ne le voit jamais |

Pourquoi `star_dx` et non la position de l'étoile ? « L'étoile est à 0,4 sur votre droite » est directement utile. Avec deux positions, l'agent devrait d'abord apprendre à soustraire.

## 3. Écrire le jeu : environment.cpp

Le jeu est une seule classe C++. Vous la tapez en huit morceaux. **Chaque morceau va à la fin du fichier**, sous le précédent.

![Le fichier environment.cpp grandit morceau par morceau, et la pièce apparaît à côté](../images/from-scratch/code-environment.gif)

La pièce est un carré : `x` et `y` vont de -1 à 1, et le mur est à `x = 0`.

### Morceau 1 : les outils

Créez `environment.cpp` :

```cpp
#include "starbot_layout.hpp"

#include "ppokit/environment/sdk.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <filesystem>
#include <random>
#include <string>

using Layout = starbot::TaskLayout;
using ppokit::runtime::StepEnd;
```

`starbot_layout.hpp` est un fichier que vous n'écrivez jamais : la compilation le produit à partir de `task.json`. C'est ainsi que le C++ sait combien de valeurs vous avez déclarées. Votre éditeur le soulignera peut-être en rouge jusqu'à la première compilation. `sdk.hpp` est fourni avec PPOStudio. Les autres lignes sont du C++ standard.

### Morceau 2 : la classe

```cpp

class Starbot final
{
public:
    static constexpr std::size_t MetricCount = 2;

    Starbot(std::filesystem::path const& /*project*/, std::uint64_t seed)
        : random_(static_cast<std::uint32_t>(seed)), weights_(Layout::Reward::DefaultWeights)
    {
    }
```

- `MetricCount` est le nombre de `metrics` de `task.json` : `caught` et `steps`.
- PPOStudio crée le jeu et lui donne une **graine**, le nombre qui règle les dés. La même graine donne les mêmes parties : vous pouvez refaire exactement le même entraînement.
- `random_`, ce sont les dés. `weights_` contient les poids des récompenses, et commence avec ceux de `task.json` (`DefaultWeights`). Vous déclarez les deux au morceau 7.

### Morceau 3 : commencer une partie

```cpp

    void Reset(float* observation, float* world)
    {
        robotX_ = Between(-0.9, -0.3);
        robotY_ = Between(-0.9, 0.9);
        starX_ = Between(0.3, 0.9);
        starY_ = Between(-0.9, 0.9);
        doorWidth_ = Between(narrowest_, widest_);
        doorY_ = Between(-1.0 + doorWidth_ / 2.0, 1.0 - doorWidth_ / 2.0);
        steps_ = 0;
        caught_ = false;
        Show(observation, world);
    }
```

PPOStudio appelle `Reset` avant chaque partie. Le robot part de n'importe où à gauche, l'étoile est n'importe où à droite, et la porte n'importe où dans le mur. **Mettez toujours du hasard ici** : un agent qui part toujours du même endroit n'apprend que cet endroit.

`Between` tire un nombre entre deux autres, et `Show` donne à l'agent ce qu'il voit : vous écrivez les deux au morceau 6.

### Morceau 4 : jouer un pas

C'est le cœur du jeu.

```cpp

    StepEnd Step(float const* action, float* observation, float* world, double* rewards)
    {
        double const previousX = robotX_;
        int const direction = static_cast<int>(action[0]);
        if (direction == 0) robotX_ -= Stride;
        if (direction == 1) robotX_ += Stride;
        if (direction == 2) robotY_ -= Stride;
        if (direction == 3) robotY_ += Stride;
        ++steps_;

        caught_ = std::hypot(starX_ - robotX_, starY_ - robotY_) < CatchDistance;
        bool const outside = std::abs(robotX_) > 1.0 || std::abs(robotY_) > 1.0;
        bool const crossed = (previousX < 0.0) != (robotX_ < 0.0);
        bool const hitWall = crossed && std::abs(robotY_ - doorY_) > doorWidth_ / 2.0;
        bool const crashed = outside || hitWall;

        rewards[0] = weights_[0] * (caught_ ? 1.0 : 0.0);
        rewards[1] = weights_[1] * (crashed ? -1.0 : 0.0);
        rewards[2] = weights_[2] * -0.005;

        Show(observation, world);
        if (caught_ || crashed) return StepEnd::Terminated;
        return steps_ == StepLimit ? StepEnd::Truncated : StepEnd::Running;
    }
```

Cette fonction fait quatre choses, toujours dans cet ordre :

1. **Déplacer.** `action[0]` est le choix de l'agent : 0, 1, 2 ou 3. Le robot avance d'un `Stride`.
2. **Regarder ce qui s'est passé.** L'étoile est attrapée quand le robot est assez près. `crossed` est vrai quand le robot a changé de côté pendant ce pas ; il a heurté le mur s'il n'était pas en face de la porte à ce moment-là.
3. **Donner les récompenses**, dans l'ordre de `task.json` : +1 pour l'étoile, -1 pour un choc, et -0.005 à chaque pas, pour que traîner coûte un peu.
4. **Dire si la partie est finie.** `Terminated` : elle est finie, gagnée ou perdue. `Truncated` : le temps est écoulé. `Running` : elle continue.

### Morceau 5 : juger la partie, et les poids

```cpp

    void EpisodeMetrics(double* metrics) const
    {
        metrics[0] = caught_ ? 1.0 : 0.0;
        metrics[1] = static_cast<double>(steps_);
    }

    void SetWeights(double const* weights) { std::copy_n(weights, weights_.size(), weights_.begin()); }
    void Weights(double* weights) const { std::copy(weights_.begin(), weights_.end(), weights); }
```

`EpisodeMetrics` est appelée quand une partie se termine, et remplit les `metrics` de `task.json`, dans l'ordre. Les deux dernières lignes permettent à Studio de lire et de changer les poids des récompenses. Elles sont les mêmes dans tous les jeux.

### Morceau 6 : ce que l'agent voit

```cpp

private:
    static constexpr double Stride = 0.05;
    static constexpr double CatchDistance = 0.1;
    static constexpr int StepLimit = 100;

    double Between(double low, double high) { return std::uniform_real_distribution<double>(low, high)(random_); }

    void Show(float* observation, float* world) const
    {
        observation[0] = static_cast<float>(robotX_);
        observation[1] = static_cast<float>(robotY_);
        observation[2] = static_cast<float>(starX_ - robotX_);
        observation[3] = static_cast<float>(starY_ - robotY_);
        observation[4] = static_cast<float>(doorY_ - robotY_);
        if (world == nullptr) return;
        world[0] = static_cast<float>(robotX_);
        world[1] = static_cast<float>(robotY_);
        world[2] = static_cast<float>(starX_);
        world[3] = static_cast<float>(starY_);
        world[4] = static_cast<float>(doorY_);
        world[5] = static_cast<float>(doorWidth_);
    }
```

Le robot a besoin de 40 pas pour traverser la pièce, et il en a 100.

`observation[0]` à `[4]` sont les cinq noms de `observation` dans `task.json`, **dans le même ordre**. `world` sert à l'image : PPOStudio vous donne l'emplacement où écrire ses six nombres, même quand aucune fenêtre n'est ouverte. `nullptr` veut dire « aucun emplacement donné » : un jeu ne doit jamais y écrire, donc la ligne `if (world == nullptr) return;` reste.

**Gardez ce que l'agent voit entre -2 et 2 environ.** De grands nombres rendent l'apprentissage lent ou impossible. Ici, la pièce a déjà la bonne taille.

### Morceau 7 : ce dont le jeu se souvient

```cpp

    std::mt19937 random_;
    std::array<double, Layout::Reward::Count> weights_;
    double narrowest_ = 2.0;
    double widest_ = 2.0;
    double robotX_ = 0.0;
    double robotY_ = 0.0;
    double starX_ = 0.0;
    double starY_ = 0.0;
    double doorY_ = 0.0;
    double doorWidth_ = 0.0;
    int steps_ = 0;
    bool caught_ = false;
};
```

Regardez `narrowest_` et `widest_` : la porte fait entre 2 et 2 de large, et la pièce fait 2 de haut. Donc **la porte est aussi grande que le mur : pour l'instant, il n'y a pas de mur**. Commencez toujours par le plus facile. Vous fermerez la porte à l'étape 11.

### Morceau 8 : en faire une bibliothèque

```cpp

constexpr std::size_t WorldSize = 6;

PPOKIT_ENVIRONMENT(Starbot, "starbot", Layout::Observation::Size, Layout::Action::Size, Layout::Reward::Count, WorldSize)
```

`WorldSize` est le nombre de valeurs de `world`. La dernière ligne transforme votre classe en une bibliothèque que PPOStudio peut charger. Elle prend la classe, le `name` de `task.json`, puis le nombre de valeurs que l'agent voit, le nombre de celles qu'il décide, le nombre de sortes de récompenses, et le nombre de valeurs dont l'image a besoin. `Layout` compte les trois premiers pour vous. Le jeu est complet.

## 4. Compiler le jeu : CMakeLists.txt

Un ordinateur ne peut pas exécuter directement du C++ : un compilateur le transforme en bibliothèque (`.so` sous Linux, `.dll` sous Windows). `CMakeLists.txt` dit comment faire. Créez-le :

```cmake
cmake_minimum_required(VERSION 3.21)
project(Starbot LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game.
add_library(starbot_environment SHARED environment.cpp)
target_link_libraries(starbot_environment PRIVATE PPOKit::Core)
set_target_properties(starbot_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
ppokit_bind_task_contract(TARGET starbot_environment TASK task.json HEADER starbot_layout.hpp)

# Copy the libraries beside project.json, where PPOStudio looks for them.
add_custom_target(starbot_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different
        "$<TARGET_FILE:starbot_environment>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS starbot_environment
    VERBATIM)
```

| Ligne | Ce qu'elle fait |
|---|---|
| les quatre premières | la version de CMake, le nom du projet, C++17, et « trouve PPOStudio » |
| `add_library` | fabrique la bibliothèque `starbot_environment` à partir de `environment.cpp`. `SHARED` : un fichier qu'un autre programme charge |
| `target_link_libraries` | elle utilise le noyau de PPOStudio |
| `set_target_properties` | donne au fichier son nom exact, et garde privé l'intérieur de la bibliothèque |
| `ppokit_bind_task_contract` | lit `task.json` et en tire `starbot_layout.hpp` |
| `add_custom_target` | après chaque compilation, copie deux bibliothèques dans votre dossier : votre jeu, et `ppokit_graph_network`, la partie de PPOStudio qui fait fonctionner le cerveau |

Compilez. La première ligne prépare le dossier `build`, la seconde compile :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation se termine par `Built target starbot_libraries` (ou par une ligne sur cette cible sous Windows), et votre dossier contient deux nouveaux fichiers : `starbot_environment` et `ppokit_graph_network`, avec `.so` ou `.dll` à la fin. Si le compilateur se plaint, regardez la **première** erreur : elle donne un numéro de ligne. Comparez cette ligne avec cette page. Si elle est identique, il manque un `}` ou un `;` plus haut.

**Retenez la seconde ligne.** Vous la tapez de nouveau chaque fois que vous changez le C++ ou `task.json`.

## 5. Ouvrir le jeu dans Studio : project.json

`project.json` relie le tout. Créez-le :

```json
{
  "schema": "ppokit.project/1",
  "name": "starbot",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "200", "--history-every", "10"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "starbot_environment", "network": "ppokit_graph_network" }
}
```

| Élément | Ce qu'il dit |
|---|---|
| `controlProtocol` | la façon dont Studio parle à un entraînement, pour le mettre en pause ou l'arrêter. Toujours `udp/1` |
| `program` | ce que lancent les boutons **Train**, **Evaluate** et **Play**. `ppokit-run` est le programme qui fait le travail ; `{project}` veut dire « ce dossier ». **Train** fait 200 mises à jour et garde un souvenir de l'agent toutes les 10 |
| `libraries` | votre jeu, et le cerveau. Les noms n'ont ni `.so` ni `.dll` : PPOStudio l'ajoute |

Lancez Studio sur ce dossier :

```sh
ppokit-studio .
```

Cliquez sur **Environment**. Cette page montre votre jeu tel que l'agent le connaît, en trois onglets : **Observations**, **Actions** et **Rewards**.

![L'onglet Rewards : les trois récompenses de Starbot, avec leur poids et ce qu'elles valent, vues du départ](../images/from-scratch/starbot-task.png)

Les points orange du menu disent ce qui manque : le cerveau, l'entraînement et l'évaluation. Ce sont les trois étapes suivantes.

Studio occupe ce terminal. Pour les commandes suivantes, **ouvrez un second terminal**, retournez dans le dossier (`cd "$HOME/starbot"`), et tapez de nouveau la ligne de l'étape 0 qui règle `PATH`.

Studio et les entraînements ajoutent quelques fichiers à eux dans votre dossier : `checkpoints/` (les agents), `imgui.ini` et `network.layout.json` (l'aspect des fenêtres). N'y touchez pas.

## 6. Construire le cerveau : l'acteur et le critique

Le cerveau de l'agent est un *réseau de neurones* : des nombres entrent à gauche, sont mélangés par de petits calculateurs appelés *neurones*, et ressortent à droite. PPO en a besoin de **deux**.

| | L'**acteur** | Le **critique** |
|---|---|---|
| Sa question | « Qu'est-ce que je fais maintenant ? » | « Combien de points vais-je obtenir à partir d'ici ? » |
| Il reçoit | les 5 nombres de l'observation | les mêmes 5 nombres |
| Sa réponse | une chance pour chacune des 4 directions | un seul nombre |
| Il apprend | à faire plus souvent ce qui s'est mieux passé que ce qu'attendait le critique | à se rapprocher des points réellement obtenus |
| Il sert | pendant l'entraînement, et quand l'agent joue | **seulement pendant l'entraînement** |

L'acteur est le joueur. Le critique est son entraîneur : il ne joue pas, il dit à quoi il fallait s'attendre. Quand un coup finit mieux que ce qu'attendait le critique, l'acteur le fait plus souvent ; quand il finit moins bien, moins souvent. PPO ajoute une règle : ne jamais trop changer le joueur en une seule fois. Cette limite s'appelle `clip`, et elle est déjà réglée sur une bonne valeur, 0.2.

**Pendant l'entraînement, l'acteur tire son coup au hasard, en suivant ses chances.** Avec « droite 88 %, haut 2 % », il monte de temps en temps. C'est ainsi qu'il découvre de meilleurs coups. Quand il est jugé, il prend toujours le coup qui a la plus grande chance.

![L'acteur et le critique : mêmes entrées, l'un donne un coup, l'autre une note](../images/from-scratch/actor-critic.png)

Vous pourriez taper ces réseaux, mais il est plus facile de les dessiner. Dans Studio, cliquez sur **Network** : la page est vide, et la ligne du bas dit ce qui manque.

### Dessiner l'acteur

![Dans Studio, l'acteur est construit à partir d'une page vide : trois entrées, un concat, un MLP et une tête catégorielle, reliés un par un](../images/from-scratch/network-actor.gif)

1. Cliquez sur **Add block** : la liste des blocs s'ouvre à droite. Vous pouvez la fermer et la rouvrir avec le même bouton. Sur un petit écran, tournez d'abord la molette de la souris pour réduire l'affichage : le réseau entier tient alors à l'écran.
2. **Ce qu'il voit.** Faites glisser **Input** sur la page. Double-cliquez dessus : ses réglages s'ouvrent à droite. Dans **Group**, choisissez `observation.robot`. Double-cliquez sur le texte de **Name** pour le sélectionner, tapez `robot`, puis appuyez sur Entrée. Cliquez sur la flèche à côté du titre de ces réglages pour revenir à la liste.
3. Faites la même chose deux fois : une entrée `star` avec le groupe `observation.star`, et une entrée `door` avec `observation.door`.
4. **Rassembler.** Tapez `con` dans le champ de recherche, faites glisser **Concat** sur la page et nommez-le `features`. Passez aux fils : enfoncez le bouton de la souris sur le point à droite de `robot`, et relâchez-le sur le point `in1` de `features`. Reliez ensuite `star` à `in2`, et `door` à `in3`. Un point libre apparaît à chaque fois. Si c'est le bloc qui se déplace, vous avez manqué le point : recommencez.
5. **Réfléchir.** Faites glisser **MLP**, nommez-le `trunk`, et réglez **Width** sur 32. Appuyez sur Entrée après le nombre. Reliez `features` à `trunk`.
6. **Décider.** Tapez `categ` dans le champ de recherche, faites glisser **Categorical head**, et nommez-le `move`. Reliez `trunk` à `move`.

Laissez de la place entre les blocs, comme sur l'image. Un message orange dit ce qui manque encore à un bloc, et passe au bloc suivant quand vous ajoutez le fil. Un bloc est plus grand avec son message, donc son point se déplace un peu : regardez où est le point avant de commencer le fil suivant. Si un autre bloc le cache, écartez ce bloc en le faisant glisser par son titre.

| Bloc | Ce qu'il fait |
|---|---|
| **Input** | apporte un groupe de `task.json` |
| **Concat** | met plusieurs groupes côte à côte : 2 + 2 + 1 = 5 nombres |
| **MLP** | les neurones (*multi-layer perceptron*, la sorte de réseau la plus simple) : ici, 2 couches de 32. `tanh` est ce que chaque neurone fait de son résultat : il le garde entre -1 et 1 |
| **Categorical head** | une tête (*head*) est la fin d'un réseau. Celle-ci transforme la réflexion en une chance pour chaque choix. Elle lit dans `task.json` qu'il y en a 4 |

Deux couches de 32 suffisent largement pour un petit jeu. Un cerveau plus gros est plus lent, et pas meilleur ici.

### Dessiner le critique

Cliquez sur **Critic**, en haut, puis sur **Add block** si la liste est fermée. Videz le champ de recherche, puis construisez le même réseau avec **une différence** : le dernier bloc est **Value** (tapez `value` dans le champ de recherche), nommé `value`.

![Le critique se construit de la même façon, et se termine par un bloc Value. La ligne du bas indique Ready to train](../images/from-scratch/network-critic.gif)

Cliquez sur **Save**. La ligne du bas indique **Ready to train** : elle ne parle que du réseau. Les points orange de **Training** et **Evaluation** restent jusqu'aux étapes 7 et 8. Les nombres à côté des points indiquent combien de valeurs passent dans chaque fil : `vector[5]`, 5 nombres, entre dans les neurones, et `vector[1]`, un seul nombre, sort du critique.

### Ce que Studio a écrit

Ouvrez `network.json` dans votre éditeur : votre dessin est maintenant du texte. Les `nodes` sont les blocs, les `edges` sont les fils. Voici le même réseau, avec des lignes plus courtes :

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "robot":    { "type": "input", "from": "observation.robot" },
      "star":     { "type": "input", "from": "observation.star" },
      "door":     { "type": "input", "from": "observation.door" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "move":     { "type": "categorical_head" }
    },
    "edges": [
      ["robot", "features.in1"], ["star", "features.in2"], ["door", "features.in3"],
      ["features", "trunk"], ["trunk", "move"]
    ]
  },
  "critic": {
    "nodes": {
      "robot":    { "type": "input", "from": "observation.robot" },
      "star":     { "type": "input", "from": "observation.star" },
      "door":     { "type": "input", "from": "observation.door" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "value":    { "type": "value" }
    },
    "edges": [
      ["robot", "features.in1"], ["star", "features.in2"], ["door", "features.in3"],
      ["features", "trunk"], ["trunk", "value"]
    ]
  }
}
```

**Vous préférez taper, ou votre dessin ne fonctionne pas ?** Enregistrez ce texte sous le nom `network.json` avec votre éditeur : Studio l'affiche une seconde plus tard. Si votre dessin contient des modifications non enregistrées, Studio le garde et signale que le fichier a changé : cliquez sur **Open the file and lose this drawing**.

## 7. Régler l'entraînement : training.json

Une **mise à jour** est un tour de cette boucle :

![Une mise à jour : jouer 1024 pas, comparer avec ce qu'attendait le critique, corriger l'acteur et le critique, recommencer](../images/from-scratch/update.png)

`training.json` règle cette boucle. Créez-le :

```json
{
  "schema": "ppokit.train/1",
  "ppo": {
    "rollout_steps": 1024,
    "minibatch": 64,
    "epochs": 4,
    "actor_learning_rate": 0.0003,
    "critic_learning_rate": 0.001,
    "gamma": 0.99,
    "entropy_coefficient": 0.01,
    "target_kl": 0.02,
    "seed": 1
  }
}
```

Les trois premiers nombres fonctionnent ensemble. L'agent joue 1024 pas, les découpe en lots de 64, ce qui fait 16 lots, et se corrige après chaque lot. Puis il refait le tout, 4 fois : 16 × 4 = **64 petites corrections par mise à jour**.

Les deux dernières colonnes disent ce qui arrive le plus souvent. Un petit jeu comme celui-ci pardonne beaucoup ; un jeu plus difficile, non.

| Réglage | Ce qu'il signifie | Trop petit | Trop grand |
|---|---|---|---|
| `rollout_steps` | pas joués avant les corrections | il juge ses coups sur quelques parties chanceuses | chaque mise à jour est lente |
| `minibatch` | pas dans un lot | chaque correction est un peu aléatoire | peu de corrections |
| `epochs` | nombre de fois où il étudie les mêmes pas | il gaspille ce qu'il a joué | il apprend ces parties par cœur |
| `actor_learning_rate` | taille de chaque correction de l'acteur | il apprend lentement | il part dans tous les sens, et peut tout oublier |
| `critic_learning_rate` | la même chose pour le critique, qui peut aller plus vite | l'entraîneur est en retard | l'entraîneur est instable |
| `gamma` | combien compte l'avenir. Un point qui arrive un pas plus tard vaut 0.99, deux pas plus tard 0.99 × 0.99... L'agent regarde environ 1 / (1 - 0.99) = 100 pas en avant, la longueur d'une partie | il ne voit que les prochains pas | il apprend lentement |
| `entropy_coefficient` | une prime pour essayer des coups différents | il arrête d'explorer trop tôt | il continue à jouer au hasard |
| `target_kl` | une seconde limite sur le « trop en une fois », en plus de `clip`. Le KL mesure de combien l'acteur s'est éloigné depuis le début de la mise à jour. S'il s'éloigne trop, ses corrections suivantes sont sautées ; le critique apprend quand même. 0 supprime cette seconde limite | beaucoup de corrections sont sautées | la limite ne sert jamais |
| `seed` | règle les dés de l'entraînement | | |

Ce sont de bonnes valeurs de départ pour un petit jeu. Ne les changez pas encore : un premier entraînement qui fonctionne est le meilleur point de départ.

Dans Studio, **Training → Settings** affiche maintenant les mêmes valeurs. **Learning rate** correspond à `actor_learning_rate`, **Data per update** à `rollout_steps`, et **Exploration** à `entropy_coefficient`. Placez la souris sur un **?** pour lire ce que fait un réglage. La flèche courbe à côté d'une valeur remet la valeur par défaut de Studio : n'y touchez pas, les valeurs ci-dessus conviennent à ce jeu.

## 8. Décider ce que « bon » veut dire : eval/

Pendant l'entraînement, l'agent tire ses coups au hasard. Pour savoir ce qu'il vaut, faites-lui toujours jouer son meilleur coup, sur des parties qui n'ont jamais servi à l'entraîner. C'est une *évaluation*. Créez `eval/starbot_validation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "starbot_validation",
  "seeds": { "first": 2001, "count": 8 },
  "episodes": 8,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "caught.rate": ">= 0.95" },
  "best": [
    { "metric": "caught.rate", "prefer": "higher" },
    { "metric": "steps.mean", "prefer": "lower" }
  ]
}
```

| Ligne | En clair |
|---|---|
| `suite` | le nom de cette évaluation |
| `seeds`, `episodes` | 8 graines de 8 parties : 64 parties, les mêmes à chaque fois |
| `policy` | `deterministic` : toujours le coup qu'il croit être le meilleur |
| `during_training` | la faire toutes les 10 mises à jour |
| `gates` | elle est réussie quand il attrape l'étoile dans au moins 95 % des parties : 61 sur 64. `caught` est votre mesure ; `.rate` est la part de « oui », et `.mean`, plus bas, est une moyenne |
| `best` | parmi les agents qui franchissent ce seuil, garder le meilleur dans son propre fichier, appelé **BEST** : celui qui gagne le plus, puis le plus rapide |

Nous avons utilisé ces 64 parties pour choisir le BEST. Il a peut-être simplement eu de la chance sur celles-ci. Le dernier mot revient donc à des parties qui n'ont jamais rien choisi. Créez `eval/starbot_confirmation.json` :

```json
{
  "schema": "ppokit.eval/1",
  "suite": "starbot_confirmation",
  "seeds": { "first": 7001, "count": 32 },
  "episodes": 8,
  "policy": "deterministic",
  "gates": { "caught.rate": ">= 0.9" }
}
```

Elle joue 256 parties, avec d'autres graines, seulement quand vous le demandez. Elle est réussie à partir de 231 étoiles.

Votre dossier est complet :

```
starbot/
  task.json                        the names
  environment.cpp                  the rules
  CMakeLists.txt                   how to build
  project.json                     what the buttons do
  network.json                     the brain: actor and critic
  training.json                    how it learns
  eval/starbot_validation.json     good enough?
  eval/starbot_confirmation.json   the last word
  build/ and two libraries, made by the build
```

## 9. Entraîner

Vous avez créé des fichiers pendant que Studio était ouvert. Il les lit tout seul, environ une seconde après leur enregistrement : les points orange ont disparu.

Cliquez sur **Train**. C'est tout : 200 mises à jour prennent quelques secondes.

![Dans Studio, la courbe de la récompense part de moins de 0 et monte jusqu'à environ 0,8 pendant l'entraînement](../images/from-scratch/train.gif)

**Training → Progress** trace le **Return per episode**, la somme des récompenses d'une partie. Lisez-le ainsi :

- au début, il est **négatif** : le robot va n'importe où et tombe du bord, ce qui coûte 1 ;
- il **monte** quand le robot découvre l'étoile, et comprend qu'elle rapporte ;
- il reste **proche de 0,8** : +1 pour l'étoile, moins 0.005 pour chaque pas du trajet.

Le nombre du haut est la moyenne des cinq dernières mises à jour ; le tableau sous la courbe ne donne que la dernière. Les deux diffèrent un peu. **A-t-il déjà attrapé une étoile ?** Faites défiler vers le bas, ouvrez **Curve of each reward**, puis choisissez **Cumulative** : la ligne **Star caught** quitte 0 à la première étoile.

*Goal reached* veut dire que la validation de l'étape 8 a réussi à la dernière mise à jour. Pendant l'entraînement, cette première ligne parle de l'apprentissage lui-même : *Going well* dit que les nombres de PPO sont sains.

Cliquez ensuite sur **Evaluate**, et ouvrez **Console** dans le menu pour lire le résultat :

```
evaluation 'starbot_confirmation' at update 200: 256 episodes, passed  [caught.rate 0.988281 ok]
evaluation 'starbot_validation' at update 200: 64 episodes, passed  [caught.rate 1 ok]
```

`caught.rate 0.988281` signifie qu'il a attrapé l'étoile dans 98,8 % des 256 parties de la confirmation. Vous n'avez rien écrit sur la façon d'y aller. (Vos nombres peuvent être différents : un autre ordinateur ou un autre compilateur arrondit autrement, et une différence minuscule grandit pendant un entraînement.)

**Deux agents sont conservés.** LATEST est celui de la fin de l'entraînement : **Evaluate** le juge. BEST est le meilleur de l'entraînement (étape 8) : **Play** l'utilise, ou utilise LATEST tant qu'il n'y a pas encore de BEST.

La même chose sans Studio, dans un terminal :

```sh
ppokit-run train --project . --updates 200 --fresh --history-every 10
ppokit-run eval --project .
```

`--fresh` repart de zéro. Sans cette option, `train` continue avec l'agent que vous avez. `--history-every 10` garde une copie de l'agent toutes les 10 mises à jour, comme le fait le bouton **Train** : **Training → Time machine** en a besoin pour montrer comment il jouait à chaque moment. Dans un long entraînement, seules 32 copies restent, réparties du début à la fin. Quand une évaluation n'est pas réussie, `eval` se termine avec le code de sortie 3 : c'est un résultat, pas un plantage. Dans le terminal, `mean return` est la courbe de Studio, et `explained variance` indique à quel point le critique devine juste : 1 est parfait, 0 ne vaut pas mieux que de toujours répondre la moyenne.

## 10. Voir l'agent jouer : visualiser.cpp

Des nombres, c'est bien. Voir, c'est mieux. L'image est une seconde petite bibliothèque. Elle a deux classes : l'une **envoie** le `world` du jeu, l'autre le **dessine**.

![Le fichier visualiser.cpp grandit, et chaque nouvelle ligne ajoute quelque chose à l'image](../images/from-scratch/code-visualiser.gif)

### Morceau 1 : envoyer

Créez `visualiser.cpp` :

```cpp
#include "ppokit/view/sdk.hpp"

#include <algorithm>
#include <cstdint>
#include <string>

using ppokit::view::Canvas;
using ppokit::view::Frame;

class StarbotWatch final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("starbot_watch", 1);
        manifest.Input("scene", {6});
        manifest.Observer();
        manifest.Integer("port", 47000, 1024, 65535).Number("rate", 30.0, 1.0, 240.0);
        return manifest;
    }

    StarbotWatch(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& /*shapes*/, std::uint64_t /*seed*/)
        : sender_(config, {{"scene", 6}})
    {
    }

    void Forward(ppokit::sdk::Call const& call) override { sender_.Send(call); }

private:
    ppokit::view::FrameSender sender_;
};
```

Cette classe est un nouveau bloc pour `network.json`, comme **MLP** ou **Concat**.

- `Describe` la présente : son nom `starbot_watch`, sa version 1, et une entrée, `scene`, avec les 6 valeurs de `world`.
- `Observer` veut dire qu'elle ne fait que regarder : elle ne change rien à l'entraînement.
- Elle a deux réglages. `port` est la porte qu'elle utilise sur votre ordinateur : 47000 si vous ne dites rien d'autre, de 1024 à 65535. `rate` est le nombre d'images par seconde : 30, de 1 à 240.
- PPOStudio appelle `Forward` à chaque pas, et `sender_` envoie les valeurs au *Viewer*, une fenêtre séparée.

### Morceau 2 : préparer le dessin

À la fin du fichier :

```cpp

class StarbotView final
{
public:
    static char const* Name() { return "starbot"; }

    explicit StarbotView(std::string const& /*config*/) {}

    void Receive(Frame const& frame) { frame_ = frame; }
    void Input(PpokitViewInput const& /*input*/) {}

    void Render(Canvas const& canvas)
    {
        canvas.Clear(0x14171CFFU);
        Frame::Port const* const scene = frame_.Find("scene");
        if (scene == nullptr || scene->values.size() < 6) return;

        float const scale = std::min(canvas.Width(), canvas.Height()) * 0.45F;
        float const middleX = canvas.Width() / 2.0F;
        float const middleY = canvas.Height() / 2.0F;
        auto const pixelX = [&](float x) { return middleX + x * scale; };
        auto const pixelY = [&](float y) { return middleY - y * scale; };
```

`Name` est le nom de l'image. `Receive` garde les dernières valeurs reçues, et `Render` les dessine. `Input` recevrait les touches et la souris : nous n'en avons pas besoin. `canvas.Clear` peint le fond ; une couleur s'écrit `0xRRGGBBFF`, le rouge, le vert, le bleu, puis `FF` pour « non transparent ». `pixelX` et `pixelY` transforment une position dans la pièce (de -1 à 1) en une position à l'écran. Sur un écran, `y` descend : d'où le signe moins. Le `F` après un nombre en fait un `float`.

### Morceau 3 : dessiner

```cpp

        float const doorTop = scene->values[4] + scene->values[5] / 2.0F;
        float const doorBottom = scene->values[4] - scene->values[5] / 2.0F;
        canvas.Rectangle(pixelX(-1.0F), pixelY(1.0F), 2.0F * scale, 2.0F * scale, false, 0x8A93A3FFU);
        canvas.Line(pixelX(0.0F), pixelY(1.0F), pixelX(0.0F), pixelY(doorTop), 6.0F, 0x8A93A3FFU);
        canvas.Line(pixelX(0.0F), pixelY(doorBottom), pixelX(0.0F), pixelY(-1.0F), 6.0F, 0x8A93A3FFU);
        canvas.Circle(pixelX(scene->values[2]), pixelY(scene->values[3]), 0.06F * scale, true, 0xF2C14EFFU);
        canvas.Circle(pixelX(scene->values[0]), pixelY(scene->values[1]), 0.05F * scale, true, 0x4EA1F2FFU);
    }

private:
    Frame frame_;
};

PPOKIT_COMPONENTS(StarbotWatch)
PPOKIT_VIEWS(StarbotView)
```

`values[0]` à `[5]` sont les six noms de `world`, dans le même ordre. Les lignes dessinent, l'une après l'autre : la pièce, le mur au-dessus de la porte, le mur en dessous, l'étoile (jaune) et le robot (bleu). Les deux dernières lignes créent la bibliothèque.

### Compiler l'image

Dans `CMakeLists.txt`, deux changements. D'abord, au-dessus de la ligne `# Copy the libraries...`, ajoutez la nouvelle bibliothèque :

```cmake
# The picture.
add_library(starbot_visualiser MODULE visualiser.cpp)
target_link_libraries(starbot_visualiser PRIVATE PPOKit::ComponentSdk PPOKit::Live)
set_target_properties(starbot_visualiser PROPERTIES CXX_VISIBILITY_PRESET hidden VISIBILITY_INLINES_HIDDEN ON PREFIX "")

```

Elle est fabriquée comme la première. `MODULE` désigne une bibliothèque qui n'est chargée que pendant qu'un programme tourne, et la dernière ligne garde l'intérieur privé.

Copiez-la ensuite avec les autres : remplacez le dernier bloc, de `add_custom_target` jusqu'à la fin, par :

```cmake
add_custom_target(starbot_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different
        "$<TARGET_FILE:starbot_environment>" "$<TARGET_FILE:starbot_visualiser>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS starbot_environment starbot_visualiser
    VERBATIM)
```

Compilez :

```sh
cmake --build build --config Release
```

### Brancher l'image

À la fin de `network.json`, les dernières lignes sont la fin du critique et la fin du fichier. Ajoutez une virgule après le `}` du critique, puis ces lignes, avant le tout dernier `}` :

```json
  "components": ["starbot_visualiser"],
  "observers": {
    "nodes": {
      "scene": { "type": "input", "from": "world.scene" },
      "watch": { "type": "component:starbot_watch@1", "config": { "port": 47000, "rate": 30 } }
    },
    "edges": [ ["scene", "watch.scene"] ]
  }
```

`components` nomme la bibliothèque, et `observers` est un troisième petit réseau : le `world` du jeu entre dans votre nouveau bloc. `component:starbot_watch@1` reprend le nom et la version que vous avez écrits dans `Describe`. Studio l'affiche dans **Network → Observers**.

Dans Studio, cliquez sur **Play**. Une fenêtre s'ouvre, et votre agent joue, partie après partie :

![Le Viewer : le robot va droit vers l'étoile, partie après partie, dans une pièce sans mur](../images/from-scratch/play-open.gif)

Cliquez sur **Stop** quand vous en avez assez vu. Désormais, le Viewer s'ouvre aussi pendant un entraînement : vous voyez l'agent apprendre.

Sans Studio, ouvrez le Viewer dans un terminal, et faites jouer l'agent dans un autre :

```sh
ppokit-viewer --view starbot_visualiser
```

```sh
ppokit-run play --project . --realtime
```

Il joue 5 parties, puis s'arrête.

## 11. Rendre le jeu difficile : le curriculum

### Fermer la porte

Dans `environment.cpp`, au morceau 7, rendez la porte bien plus étroite que la pièce, 0.3 au lieu de 2 :

```cpp
    double narrowest_ = 0.3;
    double widest_ = 0.3;
```

Arrêtez tout ce qui tourne, et compilez :

```sh
cmake --build build --config Release
```

L'agent précédent a appris dans une pièce sans mur. Laissez un nouvel agent essayer : dans Studio, ouvrez **Launch settings**, réglez **Start** sur **Start from scratch**, cliquez sur **Done**, puis sur **Train**. Ce choix ne vaut que pour un entraînement : refaites-le chaque fois que vous voulez un nouvel agent. Dans un terminal : `ppokit-run train --project . --updates 200 --fresh --history-every 10`.

![Sans curriculum, la récompense monte jusqu'à -0,5 et y reste : le robot a appris à éviter le mur, et n'a jamais trouvé l'étoile](../images/from-scratch/stuck.png)

La courbe monte jusqu'à -0,5, puis y reste. En haut, **Caught** est à 0 %. Cliquez sur **Play** : le robot ne traverse plus. Cliquez sur **Evaluate** : `caught.rate 0`.

**Pourquoi ?** Mettez-vous à sa place. Il bouge au hasard. Aller vers la droite finit presque toujours dans le mur : -1. Aller et venir à gauche jusqu'à la fin du temps ne coûte que 100 × 0.005 = 0,5. Il a donc appris, à juste titre, que **rester chez soi vaut mieux qu'essayer**. Il n'a jamais atteint l'étoile, il ne peut donc pas savoir qu'elle rapporte.

Studio dit *Goal not reached* et *Press Train to continue*. Ici, entraîner plus longtemps ne sert à rien : nous l'avons laissé s'entraîner pendant 1200 mises à jour, avec 4 graines différentes, et il n'a attrapé aucune étoile dans les 256 parties de la confirmation.

### L'idée

On n'apprend pas à nager à un enfant en plein océan. Un **curriculum** est une liste d'étapes, de la plus facile à la plus difficile. L'agent commence avec une porte large, et la porte se ferme peu à peu, seulement quand il réussit.

![Les quatre étapes : la porte est ouverte, moyenne, petite, puis étroite](../images/from-scratch/stages.png)

### Laisser une étape changer la porte

Trois fichiers changent. Dans `task.json`, dites qu'une étape peut changer la largeur de la porte. Ajoutez une virgule après le `}` qui ferme `world`, puis ajoutez, avant le dernier `}` :

```json
  "scenario": {
    "door_width": { "type": "float", "range": [0.2, 2.0], "default": 0.3 }
  }
```

C'est un nombre (`float`), qu'une étape peut régler entre 0.2 et 2 (`range`), et qui vaut 0.3 sans curriculum (`default`, la valeur que vous avez écrite au morceau 7).

Dans `environment.cpp`, au morceau 1, ajoutez cette ligne sous `#include "ppokit/environment/sdk.hpp"`. Elle sert à lire le JSON :

```cpp

#include <nlohmann/json.hpp>
```

Toujours au morceau 1, ajoutez cette ligne sous `#include <random>`. Elle sert au message d'erreur :

```cpp
#include <stdexcept>
```

Et à la fin du morceau 5, juste au-dessus de `private:`, ajoutez la fonction que PPOStudio appelle quand une étape commence :

```cpp
    void ApplyCurriculumStage(std::string const& name, std::string const& payload)
    {
        nlohmann::json const stage = nlohmann::json::parse(payload);
        nlohmann::json const width = stage.value("door_width", nlohmann::json());
        bool const pair = width.is_array() && width.size() == 2 && width[0].is_number() && width[1].is_number();
        double const low = pair ? width[0].get<double>() : 0.0;
        double const high = pair ? width[1].get<double>() : 0.0;
        if (low < 0.2 || high < low || high > 2.0)
        {
            throw std::invalid_argument("stage " + name + ": door_width must be two numbers between 0.2 and 2.0, "
                "the smaller one first, such as [0.3, 0.3]");
        }
        narrowest_ = low;
        widest_ = high;
    }

```

`payload` est la part de l'étape qui vous appartient : ici, les deux limites de la largeur. `Reset` tire déjà la porte entre ces limites. Le `if` est là pour vous : avec un mauvais nombre dans le fichier, l'entraînement s'arrête quand il atteint cette étape, et la nomme. Sans lui, avec une erreur comme une porte de 0.02, l'entraînement tournerait pour rien, et personne ne dirait pourquoi.

Dans `CMakeLists.txt`, le jeu utilise maintenant la bibliothèque JSON, fournie avec PPOStudio. Remplacez sa ligne `target_link_libraries` par :

```cmake
target_link_libraries(starbot_environment PRIVATE PPOKit::Core nlohmann_json::nlohmann_json)
```

Compilez de nouveau :

```sh
cmake --build build --config Release
```

### Écrire les étapes : curriculum.json

Créez `curriculum.json` :

```json
{
  "schema": "ppokit.curriculum/1",
  "id": "starbot-door",
  "stages": [
    {
      "name": "open",
      "payload": { "door_width": [1.6, 2.0] },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "medium",
      "payload": { "door_width": [0.8, 1.6] },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "small",
      "payload": { "door_width": [0.3, 0.8] },
      "promotion": { "source": "episode", "metric": "caught", "window": 100, "threshold": 0.8 }
    },
    {
      "name": "narrow",
      "payload": { "door_width": [0.3, 0.3] },
      "promotion": { "source": "evaluation", "suite": "starbot_validation", "metric": "caught.rate", "threshold": 0.95 }
    }
  ]
}
```

| Élément | Ce qu'il dit |
|---|---|
| `payload` | ce que l'étape change dans le jeu : la largeur de la porte est entre ces deux valeurs |
| `promotion` | quand passer à l'étape suivante |
| `"source": "episode"` | regarder les parties de l'entraînement : quand l'étoile est attrapée dans 80 % de 100 parties d'affilée, passer à la suite |
| `"source": "evaluation"` | pour la dernière étape du curriculum, interroger votre évaluation de l'étape 8 : 95 % de ses parties |

**Comment choisir les étapes ?** La première doit être si facile que le hasard suffit pour gagner parfois. Chacune des suivantes doit être seulement un peu plus difficile, pour que l'agent y réussisse déjà de temps en temps : ici, les intervalles se touchent. La dernière est le vrai jeu. 80 % est une bonne règle : avec beaucoup plus, il perd du temps sur des parties faciles ; avec beaucoup moins, il passe à la suite avant d'avoir compris.

### Brancher le curriculum

Dans `project.json`, remplacez `"200"` par `"1500"` dans la ligne `train` : l'entraînement a besoin de plus de temps, et il s'arrête tout seul quand la dernière étape est réussie. Ajoutez ensuite une virgule après le `}` qui ferme `libraries`, et ces deux lignes avant le dernier `}` :

```json
  "externalCurriculum": "curriculum.json",
  "externalCurriculumProgress": "checkpoints/curriculum-status.json"
```

La première ligne nomme votre fichier. La seconde indique où l'entraînement écrit l'étape qu'il a atteinte.

Dans Studio, **Environment → Curriculum** affiche maintenant vos quatre étapes :

![La page Curriculum : quatre étapes, et la règle de la première](../images/from-scratch/curriculum-page.png)

Dans **Launch settings**, réglez de nouveau **Start** sur **Start from scratch**, cliquez sur **Done**, puis sur **Train**. Dans un terminal : `ppokit-run train --project . --updates 1500 --fresh --history-every 10`.

![Le même entraînement avec le curriculum : l'agent réussit les quatre étapes l'une après l'autre, et la porte se ferme](../images/from-scratch/curriculum.gif)

Quand une étape est beaucoup plus difficile que la précédente, la courbe chute, puis remonte : regardez la troisième, à partir de la mise à jour 48. Cet entraînement a réussi ses étapes aux mises à jour 30, 48 et 248, et la dernière à la mise à jour 730. Cliquez sur **Evaluate** :

```
evaluation 'starbot_confirmation' at update 730: 256 episodes, passed  [caught.rate 0.941406 ok]
evaluation 'starbot_validation' at update 730: 64 episodes, passed  [caught.rate 0.96875 ok]
```

`No curriculum stage applied` est normal ici : **Evaluate** joue le vrai jeu, avec la porte de 0.3.

**Vos mises à jour peuvent être différentes**, et même loin de celles-ci : avec les mêmes fichiers et la même graine, un autre ordinateur a terminé à la mise à jour 400. Ce qui doit être identique, c'est la fin : les quatre étapes sont réussies.

**Le curriculum est terminé, mais la confirmation n'est pas réussie ?** Cela arrive : avec 230 étoiles sur 256, par exemple, il en manque une. L'entraînement s'arrête à la première validation qui atteint 61 sur 64, et celle-ci a pu avoir un peu de chance. C'est exactement pour cela que vous avez une confirmation. L'agent joue bien, mais pas assez bien : essayez une autre `"seed"` dans `training.json`, ou les réglages de l'étape 12. Et une fois que vous avez utilisé la confirmation pour choisir, elle a choisi quelque chose elle aussi : prenez de nouvelles graines pour le dernier mot (`"first": 8001`).

**Quelle porte une évaluation joue-t-elle ?** Pendant un curriculum, la validation de l'entraînement joue l'étape en cours d'apprentissage. Son score baisse donc quand une nouvelle étape commence : c'est normal. **Evaluate** joue le vrai jeu, avec la porte de 0.3, et **Play** montre BEST avec la porte de l'étape où il est devenu le meilleur. Les scores peuvent donc être très éloignés au milieu du curriculum. Pour jouer une autre étape, nommez-la :

```sh
ppokit-run eval --project . --suite starbot_validation --curriculum-stage medium
```

La page **Evaluation** affiche alors ce résultat avec *stage medium*, jusqu'à ce que vous cliquiez de nouveau sur **Evaluate**.

Cliquez maintenant sur **Play** :

![Le Viewer : le robot s'aligne sur la porte étroite, la franchit, puis va jusqu'à l'étoile](../images/from-scratch/play-narrow.gif)

Personne ne lui a dit de s'aligner d'abord sur la porte. **Même jeu, même cerveau, mêmes réglages : seul l'ordre des leçons a changé.**

| 4 entraînements avec 4 graines | Étoiles attrapées dans les 256 parties de la confirmation |
|---|---|
| porte étroite dès le début, 1200 mises à jour | 0 %, 0 %, 0 %, 0 % |
| avec le curriculum, 730 à 1060 mises à jour | 94 %, 94 %, 99 %, 94 % |

## 12. Apprendre plus vite : changer les réglages

Cela fonctionne, vous pouvez donc maintenant chercher à faire mieux. **Changez une seule chose à la fois, et comparez toujours la même mesure.** Ici, la mesure est la mise à jour à laquelle la dernière étape est réussie.

Dans Studio, ouvrez **Training → Settings** : cliquez **une fois** dans un nombre, ce qui le sélectionne, tapez le nouveau, appuyez sur Entrée, vérifiez-le, puis cliquez sur **Save**. Les signes **-** et **+** le divisent par deux et le doublent. Vous pouvez aussi modifier `training.json`. D'abord, de plus grandes corrections de l'acteur (**Learning rate**) :

```json
    "actor_learning_rate": 0.001,
```

![Dans Settings : cliquer dans Learning rate, taper 0.001, appuyer sur Entrée, cliquer sur Save ; puis choisir Start from scratch dans Launch settings, et cliquer sur Train](../images/from-scratch/settings.gif)

Gardez ensuite ce changement, et demandez plus de parties avant les corrections (**Data per update**) :

```json
    "rollout_steps": 2048,
```

Après chaque changement, choisissez **Start from scratch** et cliquez sur **Train**. Nous avons terminé à la mise à jour 630 après le premier changement, et à la mise à jour 270 avec les deux. Pour savoir ce que vaut chaque changement, nous avons aussi essayé le second seul, et chaque ligne avec 4 graines (`"seed"` dans `training.json`) :

| Réglages | Curriculum terminé à la mise à jour, avec les graines 1, 2, 3, 4 | Pas joués |
|---|---|---|
| ceux de l'étape 7 | 730, 1060, 790, 740 | 750 000 à 1 090 000 |
| `actor_learning_rate` 0.001 | 630, 510, 370, 510 | 380 000 à 650 000 |
| `rollout_steps` 2048 | 430, 400, 440, 260 | 530 000 à 900 000 |
| les deux | **270, 170, 230, 250** | **350 000 à 550 000** |

Avec les deux, l'agent a besoin d'environ trois fois et demie moins de mises à jour. Mais une mise à jour de 2048 pas dure deux fois plus longtemps. En pas joués, le prix honnête, c'est 1,8 fois moins cher en moyenne. Regardez la dernière colonne avant de croire un tableau de mises à jour : `rollout_steps` seul donne bien moins de mises à jour, et économise peu de pas.

Regardez aussi à quel point les résultats d'une même ligne diffèrent : seule la graine a changé. **Un seul entraînement ne prouve rien.** Sur un autre ordinateur, les mêmes 16 entraînements ont donné d'autres nombres, de 180 à 880 mises à jour, et deux d'entre eux ont fini avec une confirmation juste sous ses 90 %. Mais la dernière ligne restait la moins chère : 1,7 fois moins de pas que la première, au lieu de 1,8. Comparez les moyennes de plusieurs graines, jamais un entraînement avec un autre.

**Pour faire ce tableau vous-même**, faites ceci pour chaque ligne, avec `"seed"` à 1, puis 2, 3 et 4 dans `training.json` :

```sh
ppokit-run train --project . --updates 1500 --fresh --history-every 10
ppokit-run eval --project . --suite starbot_confirmation
```

Notez la dernière mise à jour (un entraînement qui atteint 1500 n'a pas terminé : dites-le), multipliez-la par `rollout_steps` pour obtenir les pas, et notez si la confirmation est réussie. Un réglage rapide qui échoue n'est pas meilleur.

**Training → Settings → Try a change...** entraîne plusieurs graines pour vous, au moins 6 : avec moins, il ne peut pas distinguer une différence d'un coup de chance. Il répond à une autre question : quelle valeur a le meilleur **score** après le même nombre de mises à jour, et non laquelle termine le curriculum en premier. Il n'essaie pas **Data per update**, car une mise à jour ne coûterait plus la même chose.

| Vous voyez dans Progress | Essayez |
|---|---|
| la courbe monte lentement mais sûrement | un `actor_learning_rate` plus grand, ×2 ou ×3 |
| la courbe monte, puis s'effondre | un `actor_learning_rate` plus petit |
| la courbe est en dents de scie | plus de `rollout_steps` |
| la courbe est plate dès le début | ce n'est pas un réglage : l'agent ne trouve jamais la récompense. Rendez d'abord le jeu plus facile, avec un curriculum |

[Mon agent n'apprend pas](../guides/why-not-learning.md) va plus loin, pas à pas.

## 13. C'est terminé : ce que vous pouvez faire maintenant

Vous avez commencé avec un dossier vide. Vous avez écrit un jeu, dessiné un acteur et un critique, réglé un entraînement, décidé ce que « bon » veut dire, vu un entraînement échouer, compris pourquoi, et corrigé le problème avec un curriculum.

| Vous voulez | Lisez |
|---|---|
| **changer ce jeu** : essayer une seconde porte, une étoile qui bouge, une foulée plus courte | [Écrire votre projet](write-your-own-game.md) : ce qu'il faut changer dans chaque fichier |
| mettre l'agent dans votre propre programme : `ppokit-run export --project . --output robot.h` l'écrit sous la forme d'un seul fichier C | [Exporter et distribuer votre agent](../guides/ship-your-agent.md) |
| savoir ce qui se passe dans une mise à jour, avec les formules | [PPO pas à pas](ppo-step-by-step.md) |
| entraîner une équipe qui joue ensemble : deux robots, un bouton et une porte verrouillée | [Partir de zéro, partie 2](from-scratch-team.md) |
| donner une mémoire à l'agent : il vole dans le noir après un seul éclair de lumière | [Donner une mémoire à une IA](storm-lstm.md) |
| connaître chaque bloc, ou chaque champ de chaque fichier | [Blocs du réseau](../reference/blocks.md), [Fichiers du projet](../reference/project-files.md) |

## En cas de problème

| Vous voyez | Faites ceci |
|---|---|
| `ppokit-run: command not found`, ou *not recognized* | tapez de nouveau, dans ce terminal, la ligne de l'étape 0 qui règle `PATH` |
| `Could not find a package configuration file provided by "PPOStudio"` | le dossier après `CMAKE_PREFIX_PATH` n'est pas celui où vous avez installé PPOStudio |
| `starbot_layout.hpp: No such file` dans votre éditeur | normal avant la première compilation |
| le compilateur donne des erreurs et des numéros de ligne | regardez seulement la première erreur, et comparez cette ligne et celle du dessus avec cette page. Sont-elles identiques ? Alors il manque un `}` plus haut : comparez chaque morceau |
| `invalid JSON`, `parse error at line 4`, ou CMake qui ne peut pas lire `task.json` | il manque une virgule, ou il y en a une de trop. Regardez la fin de la ligne **avant** celle qu'il nomme |
| `compiled task contract differs from task.json`, ou `rebuild the libraries` | vous avez changé `task.json` : compilez de nouveau |
| sous Windows, la compilation ne peut pas écrire une `.dll` en cours d'utilisation | cliquez sur **Stop**, fermez le Viewer et Studio, puis compilez de nouveau |
| `network.json changed on disk` | votre dessin et votre fichier diffèrent. Cliquer de nouveau sur **Save** garde le dessin, **Open the file and lose this drawing** garde le fichier |
| dans **Evaluation**, une mise à jour plus ancienne que votre dernier entraînement | le résultat est celui d'un agent précédent : cliquez sur **Evaluate** |
| `door_width must be two numbers` | corrigez l'étape qu'il nomme dans `curriculum.json` |
| `has no snapshot`, ou une page **Time machine** vide | l'entraînement a tourné sans `--history-every 10` : entraînez de nouveau avec cette option |
| le curriculum est terminé, et la confirmation est `not passed` | voyez la fin de l'étape 11 |
| **Train** est grisé | les deux bibliothèques ne sont pas dans votre dossier : compilez de nouveau (étape 4) |
| une page de Studio a un point orange | laissez la souris dessus : il nomme le fichier et la ligne |
| `training.json was not saved`, ou `Not saved: the file changed on disk` | vous l'avez changé dans Studio et dans votre éditeur : ouvrez **Training → Settings** et cliquez sur **Revert** pour garder le fichier |
| pas d'onglet **Curriculum** dans **Environment** | les deux lignes de `project.json` de l'étape 11 manquent, ou Studio a des modifications non enregistrées : cliquez sur **Save** |
| à l'étape 11, l'agent attrape encore quelques étoiles sans curriculum | vous avez continué l'agent précédent : **Launch settings**, **Start from scratch** |
| le curriculum s'arrête à sa troisième étape | il lui faut plus de mises à jour : `1500` dans `project.json`, ou `--updates 1500` |
| il a appris avec les réglages de l'étape 7, et n'apprend plus rien après l'étape 12 | relisez les nombres dans **Training → Settings** : un zéro de trop le rend dix fois plus lent |
| `task.json changed its shapes or names` | l'agent précédent ne correspond plus à ce jeu : **Launch settings**, **Start from scratch** |
| **Play** n'affiche rien, ou dit qu'il attend une image | les lignes de `network.json` de l'étape 10 manquent, ou un autre Viewer est déjà ouvert |
| **Progress** affiche *Worth a look: skipped actor steps* | normal de temps en temps, surtout avec un grand `actor_learning_rate` : `target_kl` fait son travail (étape 7). Ne baissez le taux d'apprentissage que si la courbe ne monte pas |
| un autre message | [Messages d'erreur](../guides/troubleshooting.md) |

---

← [Votre premier agent](first-agent.md) · [Toute la documentation](../README.md) · [Partir de zéro, partie 2](from-scratch-team.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
