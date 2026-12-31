# Messages d'erreur

[Documentation](../README.md) › Guides

**L'entraînement tourne, mais l'agent n'apprend pas ?** Il n'y a pas de message d'erreur pour cela. Consultez [Mon agent n'apprend pas](why-not-learning.md) : six étapes, en commençant par la plus rapide.

Autre chose ? Trouvez votre ligne ci-dessous, ou cherchez dans cette page quelques mots de votre message.

| Vous voyez | Faites ceci |
|---|---|
| `ppokit-run: command not found`, ou *not recognized as the name of a cmdlet* | ce terminal ne connaît pas le dossier de PPOStudio. Tapez `export PATH="$HOME/ppostudio/bin:$PATH"` sous Linux, ou `$env:Path = "$HOME\ppostudio\bin;$env:Path"` dans PowerShell, et recommencez dans chaque nouveau terminal |
| `cmake: command not found`, `CMAKE_CXX_COMPILER not set` ou `No CMAKE_CXX_COMPILER could be found` | il manque CMake ou le compilateur C++. Sous Linux : `sudo apt install cmake g++`. Sous Windows : installez Visual Studio 2022 avec « Développement Desktop en C++ », puis tapez les commandes dans **Developer PowerShell for VS 2022**. Supprimez le dossier `build` avant de réessayer |
| `Could not find a package configuration file provided by "PPOStudio"` | le dossier indiqué après `CMAKE_PREFIX_PATH` n'est pas le bon, ou vous avez installé l'application et non le [SDK C++](../../downloads.html?product=sdk). Le bon dossier contient `bin`, `include` et `lib` |
| **Train** est grisé, ou `is not built yet` | [compilez le projet](#trouver-le-projet-et-ses-bibliothèques) |
| `rebuild the libraries`, ou `compiled task contract differs` | [recompilez](#bibliothèques-qui-ne-correspondent-pas) : `cmake --build build --config Release` |
| `cannot be loaded` | l'ancien agent ne correspond plus au projet : [reprenez l'entraînement de zéro](#sauvegardes-qui-ne-correspondent-pas) |
| `unknown key`, `unknown PPO parameter` ou `invalid JSON` | [une faute de frappe dans un fichier](#fichiers) |
| `not passed`, avec le code de sortie 3 | ce n'est pas une erreur : l'agent n'a pas atteint la limite de l'évaluation. Entraînez-le davantage, ou voyez [Mon agent n'apprend pas](why-not-learning.md) |

La suite de cette page donne de vrais messages, leur cause et la correction. Les messages de `ppokit-run` commencent par `ppokit-run:` ; le même texte apparaît dans la Console de Studio, et la ligne d'état de Studio donne la cause en mots simples. Les chemins sont abrégés.

## Trouver le projet et ses bibliothèques

**`<dir> is not a PPOStudio project: it has no project.json`**

`--project` désigne le mauvais dossier. Donnez le dossier qui contient `project.json`.

**`the project 'mypong' is not built yet: its library mypong_environment is not beside project.json.`**

Le projet a des sources C++ et n'a jamais été compilé, ou la bibliothèque a été supprimée. Le message se termine par `Build it:` et trois lignes, avec vos propres dossiers : copiez-les dans un terminal (Developer PowerShell sous Windows).

```sh
cd "/home/you/agents/mypong"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="/home/you/ppostudio"
cmake --build build --config Release
```

Dans Studio, la page Overview indique **Not built yet** et renvoie au `README.md` du projet, qui contient les mêmes lignes ; Train, Evaluate et Play restent grisés tant que la compilation n'est pas faite.

**Le message dit `Build it from the folder above` au lieu des trois lignes**

Le projet a été créé par une ancienne version de `ppokit-new` : son `CMakeLists.txt` n'a pas de ligne `project(` et ne se compile pas seul. Dans le dossier parent, écrivez ce `CMakeLists.txt`, puis lancez-y les deux lignes `cmake` :

```cmake
cmake_minimum_required(VERSION 3.21)
project(MyProjects LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)
add_subdirectory(mypong)
```

Les nouveaux projets acceptent aussi cette méthode, pour réunir plusieurs projets dans une seule compilation.

**`ppokit-studio` ou `ppokit-viewer` s'arrête aussitôt après `GLFW: Failed to initialize`**

L'ordinateur ne présente aucun écran au programme (un terminal distant, un conteneur), ou son pilote graphique ne fournit pas OpenGL 3.3 (certaines machines virtuelles). Installez le pilote de la carte graphique, ou restez dans le terminal : [`ppokit-run`](../reference/cli.md) n'a pas besoin de fenêtre.

**`ppokit/runtime/collector.hpp: No such file or directory`** (ou un autre en-tête `ppokit/`)

Le projet a été écrit pour PPOStudio 1.x, qui installait aussi les en-têtes du moteur d'apprentissage. Dans un projet, cette ligne se remplace par `#include "ppokit/runtime/step_outcome.hpp"` ; [De 1.x à 2.0](../reference/compatibility.md#de-la-1x-à-la-20) énumère les autres.

**`Could not find a configuration file for package "PPOStudio" that is compatible with requested version "0.7"`**

Le projet demande une version de PPOStudio qui n'est pas celle installée. Dans son `CMakeLists.txt`, retirez le numéro : `find_package(PPOStudio CONFIG REQUIRED)`. Puis recompilez.

**`environment library 'mypong_environment' not found in the project folder nor among the libraries of the build`**

Même situation, pour un projet sans `CMakeLists.txt` : compilez sa bibliothèque de tâche à votre façon et placez-la à côté de `project.json`.

**`network.json: components[0]: mypong_visualiser: component library not found; looked for: ...`**

L'environnement a été compilé, mais pas le visualiseur d'un projet issu d'un modèle (une compilation d'une seule cible, ou une compilation interrompue). Compilez le projet entier. D'ici là, dans Studio, la page Network affiche `<name>_visualiser: component library not found`.

## Bibliothèques qui ne correspondent pas

**`the environment (mypong), the networks (mypong) and task.json do not have the same sizes or agents: rebuild the libraries`**

`task.json` a changé (un champ ajouté ou supprimé) après la compilation des bibliothèques. Recompilez.

**`.../mypong_environment.so: compiled task contract differs from task.json`**

Même cause, quand les tailles correspondent encore mais que des noms ou l'ordre ont changé (un champ renommé). Recompilez.

**`'...::Observation::Paddle' has not been declared`**

Vous avez renommé un groupe ou un champ dans `task.json`. Le code utilise encore l'ancien nom : remplacez-le dans `task.hpp` (`Observation::Paddle` devient `Observation::Racket`) et dans les entrées de `network.json`, puis recompilez.

**`string sub-command JSON failed parsing json string`** (message de CMake)

`task.json` contient une erreur, souvent une virgule manquante, à la ligne que donne le message ou juste avant.

**`...: environment ABI 7, this program reads 8: rebuild it`** (les bibliothèques de réseau, d'affichage et de composants disent la même chose)

La bibliothèque a été compilée avec une autre version de PPOStudio. Recompilez-la avec les en-têtes installés.

**Vous avez modifié `task.hpp`, recompilé, et rien n'a changé.** Les projets que `ppokit-new` 0.7.0 ou plus ancien a créés à partir du modèle `pong`, `team` ou `memory` ne copient leurs bibliothèques à côté de `project.json` que si le visualiseur est recompilé lui aussi : après une modification de l'environnement seul, l'ancienne bibliothèque reste en place. Compilez avec `cmake --build build --clean-first` ou, une fois pour toutes, remplacez le `add_custom_command` à la fin du `CMakeLists.txt` du projet par le `add_custom_target` qu'un nouveau projet contient aujourd'hui.

## Sauvegardes qui ne correspondent pas

**`learner load: latest.ppokit: cannot be loaded: trained for another network: the same blocks with other widths, settings or wiring. Train a new model, or go back to the files it was trained with.`**

`network.json` a changé d'une façon qui modifie les poids (ici, la largeur d'un `mlp`). Recommencez avec `ppokit-run train --fresh` (l'entraînement précédent est archivé), ou rétablissez l'ancien `network.json`. `eval` et `play` disent la même chose avec `policy: policy.ppokit: ...`.

Une sauvegarde entraînée avec un autre `"contract"` d'environnement est refusée pour la même raison ; [`ppokit-run transfer`](../reference/cli.md#transfer) permet d'en faire volontairement le point de départ.

**`PPOKit curriculum: saved state belongs to another curriculum plan`**

`curriculum.json` a changé après l'enregistrement de la sauvegarde (un seuil, une fenêtre, une étape) : la progression du curriculum n'est plus valable. Le message se termine par la solution : `ppokit-run train --restart-curriculum` garde l'agent entraîné et reprend le curriculum à l'étape que l'entraînement avait atteinte (`--curriculum-stage NAME` le fait partir d'une autre). Dans Studio, Train le fait après une modification du curriculum, et le dit.

**`curriculum.json: stage 'near'.promotion.windw: unknown key (accepted: metric, source, suite, threshold, updates, window)`**

Une faute de frappe dans le curriculum. Avant la version 2.1, elle était ignorée et l'étape utilisait la valeur par défaut.

**`PPOKit curriculum: stage 'near' waits for the evaluation suite 'nope', which ./eval does not have. Available: ...`**

Aucune évaluation ne pourrait jamais faire franchir cette étape. Écrivez le nom `"suite"` d'un fichier de `eval/`. Cette suite a aussi besoin de [`during_training`](../reference/project-files.md#evaljson-suites-dévaluation) : sans cette clé, l'entraînement ne la joue jamais et l'étape ne se termine jamais.

**`The curriculum is completed: nothing is left to train`**

Toutes les étapes de `curriculum.json` sont franchies, donc `train` n'a rien à continuer (code de sortie 0). Modifiez une étape (une règle plus stricte, une nouvelle étape à la fin), ou entraînez avec `--no-curriculum`. Studio ne lance alors rien et dit « Curriculum completed: nothing left to train. Change a stage or switch off "Use a curriculum" to train further. »

**`cannot acquire training writer lock in .../checkpoints`**

Un autre entraînement tourne sur ce projet (depuis un terminal ou depuis Studio). Attendez sa fin ou arrêtez-le. Studio dit « This project is busy in another window or a terminal: wait for it to end, or stop it there. » `timeline` dit : `a training run holds this project (...): it thins the learning history while it trains. Build the timeline once it has stopped`.

## Ligne de commande

**`--updates applies only to train and bench`**

La commande ne lit pas cette option : retirez-la. Les versions antérieures à la 2.1 en ignoraient certaines sans rien dire.

**`no evaluation suite 'nope' in ./eval. Available: mypong_confirmation, mypong_validation`**

`--suite` ou `--until-passed` nomme une suite qui n'existe pas. Le nom est celui de la clé `"suite"` dans le fichier (`mypong_validation`), pas le nom du fichier.

**`suite 'mypong_confirmation' does not run during training: give it "during_training": {"every_updates": N}`**

`--until-passed` a besoin d'une suite jouée pendant l'entraînement. Utilisez la suite de validation, ou ajoutez la clé.

**`.../checkpoints/history has no snapshot: train with --history-every N to keep the learning history`**

`timeline` a besoin d'un historique. Refaites un entraînement avec `--history-every N`.

**`Learning history: the snapshot of update N is kept, but the history could not be thinned and indexed: ...`**,
**`The learning history could not be tidied at the resume (snapshots beyond update N may remain): ...`**

Un fichier de `checkpoints/history/` n'a pas pu être supprimé ou écrit (sous Windows, un autre programme, par exemple un antivirus, le retenait). L'entraînement continue : l'historique n'est qu'un confort. Le prochain instantané ou la prochaine reprise y remet de l'ordre. D'ici là, `history/index.json` peut être périmé : `timeline` et la Time machine s'en aperçoivent (il cite d'autres instantanés, ou une politique est plus récente que lui) et lisent à la place les dossiers des instantanés. Une chronologie construite à partir d'eux n'est donc pas signalée comme périmée. Si un entraînement a été arrêté pendant qu'il remplaçait un instantané, le prochain instantané ou la prochaine reprise termine le travail : le nouvel instantané prend sa place.

**`...: cannot atomically replace '.../latest.ppokit' (...); '.../latest.ppokit' is gone, its new content is kept in '.../latest.ppokit.tmp.<process>.<n>'`**

Sous Windows seulement, et rarement : le remplacement a supprimé l'ancien fichier, puis n'a pas pu donner son nom au nouveau (un antivirus l'a retenu pendant plus de deux secondes). Rien n'est perdu : le fichier temporaire nommé dans le message est le nouveau fichier complet. Donnez-lui le nom qu'indique le message (ici `latest.ppokit`) dès que l'antivirus le libère, puis reprenez l'entraînement.

**`cannot rename .../timeline/<suite> to .../timeline/.replaced-<suite>`**

Sous Windows, un programme (le Viewer en train de lire l'un de ses enregistrements) retient un fichier de l'ancienne chronologie. Fermez-le et reconstruisez la chronologie : l'ancienne est toujours en place.

**`no BEST policy yet in ./checkpoints/best`** (se termine par `for suite 'mypong_confirmation'` quand le BEST d'une suite précise est demandé)

`--best` (ou `export --model BEST`) avant qu'un BEST existe. Un BEST apparaît quand une suite qui déclare `"best"` est réussie. Utilisez plutôt la dernière politique (le choix par défaut). Dans Studio, Evaluate et Play sont alors grisés et le disent : choisissez LATEST dans Launch settings. Une suite qui n'a pas son propre BEST est évaluée avec l'unique BEST du projet (`Model BEST of 'mypong_validation'  ...`) : ce message signifie que le projet n'en a aucun.

**`suite 'smoke' keeps no BEST and several suites have one ('a', 'b')`**

`--best` sur une suite sans section `"best"`, dans un projet où plusieurs suites ont un BEST : `ppokit-run` ne choisit pas à votre place. Évaluez l'une d'elles (`--suite a`), ou nommez le fichier (`--policy checkpoints/best/policy.ppokit`). Studio dit « Several tests have a BEST agent ('a', 'b'): choose LATEST in Launch settings. »

**`no policy at ./checkpoints/policy.ppokit`**

`eval` ou `play` avant tout entraînement : il n'y a pas encore d'agent. Entraînez d'abord. Dans Studio, Evaluate et Play sont grisés tant qu'un entraînement n'a pas enregistré d'agent.

**`--history-keep requires at least 2: the first and the newest snapshots are always kept`**,
**`choose one of --fresh and --resume`**, **`--updates and --until-update both say when to stop: give one`**,
**`--xray goes with --replay: the X-ray is recorded beside the replay`**

La ligne de commande se contredit ; le message dit ce qu'il faut garder.

**`--max-seconds requires a positive 64-bit integer: '0.5'`**

`--max-seconds` attend un nombre entier de secondes.

**`X-ray policy SHA-256 mismatch`**

Le fichier de politique sélectionné diffère de celui qui a été enregistré. L'entraînement a peut-être remplacé LATEST. Donnez à [xray-shift](../reference/cli.md#xray-shift) le fichier de politique d'origine, ou enregistrez un nouveau X-ray avec la politique actuelle. Un numéro de mise à jour identique ne suffit pas.

**`X-ray reference action or logits mismatch`**

L'acteur n'a pas reproduit exactement la décision sélectionnée. Vérifiez que la tâche, le graphe, les réglages d'entraînement et la version compilée de l'inférence correspondent à l'enregistrement. La commande ne donne pas les probabilités décalées quand elle ne peut pas reproduire la référence.

## Fichiers

**`training.json: ppo.epocs: unknown PPO parameter (did you mean 'epochs'?)`**

Une faute de frappe. Chaque fichier refuse les clés inconnues et nomme celle qui est en cause.

**`training.json: invalid JSON: [json.exception.parse_error.101] parse error at line 3, column 12: ...`**

Le fichier n'est pas du JSON valide (une virgule en trop, un guillemet manquant) ; le message donne la ligne. Dans Studio, la page de ce fichier affiche le message à la place de son formulaire : corrigez le fichier et enregistrez-le, la page le relit toute seule.

**`curriculum.json: id: this key is written twice in the same object: keep only one`**

JSON le permet, mais l'une des deux valeurs serait ignorée. Gardez la bonne.

**`The journal of the run could not be continued (metrics.jsonl: line 8: ...): it is kept in ./checkpoints/metrics.kept-1.jsonl and a new one starts.`**

Une ligne du journal est endommagée. L'entraînement continue à partir de sa sauvegarde. Les courbes recommencent à cette mise à jour, et l'ancien journal reste lisible dans le fichier indiqué.

**`network.json: actor.nodes.trunk.type: unknown block type 'mlpp' (types: input, dense, mlp, ...)`**

Un type de bloc erroné ; le message énumère les types valides ([Blocs du réseau](../reference/blocks.md)).

**`PPOKit embedding 'kind': feature 1 of its input holds 3.000000, expected the number of a category: ...`**

L'environnement écrit une valeur qui n'est pas un numéro de catégorie, ou le groupe est normalisé. Corrigez ce qu'écrit l'environnement ; ne normalisez pas un groupe lu par un `embedding`.

## Entraînement

**`Update 42 failed: ...` puis `The learner undid it. The last good state, update 41, is saved as a save at that update would have saved it: train --resume restarts from that saved state ...`**

Une perte, un gradient ou une valeur n'est plus un nombre fini. La mise à jour a été annulée et le projet contient exactement ce que contient une sauvegarde à la mise à jour 41 (apprenant, politique, états de l'environnement, curriculum, poids des récompenses ; pas de ligne de journal pour la mise à jour 42). Baissez le taux d'apprentissage, vérifiez l'échelle des récompenses (`ppokit-run rewards`), pensez à `max_gradient_norm`, puis reprenez : `train --resume` repart de l'état enregistré à la mise à jour 41, abandonne les pas joués pour la mise à jour qui a échoué, et ne donne pas un résultat identique au bit près à celui d'un entraînement qui n'a jamais échoué ([ligne de commande](../reference/cli.md#train)).

**L'entraînement tourne mais l'agent n'apprend pas.** Suivez [Mon agent n'apprend pas](why-not-learning.md). En bref : lisez les verdicts du rapport ou de **Training → Progress** dans Studio, ainsi que l'analyse des récompenses : [PPO pas à pas, section 6](../tutorials/ppo-step-by-step.md#6-quand-la-politique-napprend-pas).

**J'ai changé un poids de récompense dans `task.json` et rien n'a changé.** Les poids sont compilés dans la bibliothèque d'environnement, et un entraînement repris garde ceux avec lesquels il a été entraîné. Dans Studio, changez le poids dans **Environment → Rewards** : le prochain Train le prend en compte, sans recompilation. Depuis un terminal, donnez-le à l'entraînement : `train --reward-weights FILE` (`{"Channel": weight}`), ce qu'utilisent les variantes `weights` de `sweep`. Pendant un entraînement, **Training → Progress → Rewards** change les poids en direct.

**`sweep` donne le même rang à toutes les configurations.** Sans `rank_by`, un balayage classe selon l'objectif propre à la suite (son premier critère `"best"`, sinon sa première condition de réussite) ; `success_rate` est la part des épisodes qui se sont *terminés*, ce que font tous les épisodes de Pong. Nommez la mesure qui vous intéresse, intégrée ou propre à la tâche : `"rank_by": "success.rate"`.

**`tune` dit « Your current settings stay » alors qu'un candidat est classé premier.** Son avance ne dépasse pas le bruit des graines (la marge inscrite dans `summary.json` : l'écart entre graines, estimé sur l'ensemble des finalistes et élargi selon le nombre de candidats essayés ; pour un taux, elle vaut au moins un épisode de la suite) : avec ce budget, la recherche ne peut pas la distinguer du bruit. Augmentez `--budget-updates` ou `--seeds`, ou ajoutez des épisodes à la suite. Avec deux graines, cet écart est lui-même incertain, donc la marge est large (un facteur de 6,6 à 11,8 erreurs types) : trois ou quatre graines la resserrent beaucoup.

**`tune --seeds is at least 2`.** Avec une seule graine par candidat, le bruit ne peut pas être mesuré, donc aucun candidat ne pourrait jamais remplacer les réglages actuels : la recherche est refusée avant de commencer. Utilisez `--seeds 2` ou plus.

**`tune` ou `sweep` : « another search or sweep is running on ... ».** Un autre processus retient ce dossier (une recherche dans Studio ou dans un autre terminal). Attendez sa fin ou arrêtez-le ; le verrou disparaît avec le processus, même s'il a planté, donc il n'y a rien à supprimer.

**`tune` ou `sweep` : « cannot lock ... for this search or sweep (...) ».** Le fichier de verrou du dossier ne peut pas être créé ou ouvert ; la raison donnée par le système est indiquée (pas le droit d'y écrire, un disque en lecture seule, un dossier nommé `.ppokit-writer.lock`). Rendez le dossier accessible en écriture.

**`tune --apply` : « ... changed since the search ».** Le gagnant a été mesuré avec un autre `training.json`, `task.json`, `network.json`, `project.json`, fichier de curriculum, bibliothèque d'environnement (une recompilation la change) ou une autre suite que ceux du projet actuel. Relancez `ppokit-run tune` sur le projet tel qu'il est.

**`tune` ou `sweep` : « stopped at update 40 of 90 (a time limit) ».** L'entraînement s'est terminé avant son budget, sans erreur et sans finir son curriculum : le `max_seconds` d'une étape est écoulé. Un tel entraînement est compté comme une graine qui a échoué. Augmentez le `max_seconds` de l'étape, ou cherchez avec un budget plus petit. Un entraînement dont le curriculum est *terminé* n'est pas un échec : il dit « curriculum completed at update 40 of 90, evaluated there » et il est noté là où il s'est arrêté.

**`tune` : « the run ... could not be carried out: ... the search stops here ».** Quelque chose a échoué en dehors de l'entraînement : la copie du projet, un fichier de la recherche, ou bien un entraînement ou une évaluation que le système a interrompus (le code de sortie 137 correspond à un arrêt forcé, souvent par manque de mémoire avec un grand `--parallel` ; un code supérieur à 128 ou inférieur à 0 correspond à un signal ou à un plantage). Cela ne dit rien des réglages du candidat, donc la recherche n'en tient pas compte dans son classement. Son `run.log` en dit plus ; supprimez la cause (un `--parallel` plus petit) et relancez la recherche.

**`sweep`, `tune`, `bench` : « Note: ... is a link to nothing; the copy leaves it out. »** Un lien symbolique du projet ne mène nulle part, comme le `.#task.json` qu'un éditeur crée pendant que `task.json` est ouvert. Aucune exécution ne le lit, donc les copies l'omettent. Quand `project.json` le nomme (une bibliothèque, `settings`, `learnerSettings`, `externalCurriculum`), la copie est au contraire refusée, et la clé est nommée : rétablissez ce vers quoi il pointe.

**`sweep`, `tune`, `bench` : « project.json "..." names ..., which lies in a folder every copy of the project leaves out ».** Le fichier se trouve dans le dossier des sauvegardes, qu'aucune copie ne contient. Déplacez-le ailleurs dans le projet. Les dossiers de compilation et les dossiers cachés qui contiennent un fichier nommé par `project.json` sont copiés.

**`export: the actor uses 1 block the C export does not support: ...`**

Une bibliothèque de composants calcule en dehors de PPOKit et ne peut pas être écrite en C ; tous les autres blocs sont exportés. Voir [Exporter et distribuer votre agent](ship-your-agent.md#limites).

## Viewer

**`ppokit-viewer: --view LIBRARY is required: the view library of the project (its visualiser)`**

Donnez le visualiseur du projet : `--view mypong_visualiser` (lancé depuis le dossier du projet) ou un chemin.

**Le panneau X-ray n'affiche aucune valeur.** Pour les instantanés de la chronologie autres que le plus récent, le critique n'est pas conservé : l'historique garde l'acteur de chaque instantané (son fichier de politique) ; le critique se trouve dans la sauvegarde d'entraînement, 6 (pong) à 15 (team) fois plus volumineuse, gardée seulement pour la mise à jour la plus récente. `timeline --xray` le dit une fois : `X-ray: 15 of 16 snapshots have no critic value V(s)`. C'est normal.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
