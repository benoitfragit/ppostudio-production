# Fichiers du projet

[Documentation](../README.md) › Reference

Un projet est un seul dossier. Il contient tout ce dont un agent entraîné a besoin, et chaque fichier commence par son schéma. Une clé inconnue est une erreur : une faute de frappe ne modifie donc jamais une disposition sans prévenir. Une clé écrite deux fois dans le même objet est aussi une erreur.

```
mypong/
  project.json            nom, programme qui le lance, ses bibliothèques        ppokit.project/1
  task.json               observation, actions, récompenses, mesures, scénario  ppokit.task/1
  network.json            acteur, critique, observateurs                        ppokit.graph/2
  network.layout.json     position des blocs dessinés par Studio                ppokit.graph-layout/1
  training.json           réglages de PPO, optimiseur, sondes                   ppokit.train/1
  curriculum.json         étapes, du plus facile au plus difficile (optionnel)  ppokit.curriculum/1
  eval/*.json             suites d'évaluation                                   ppokit.eval/1
  models.json             politiques de référence nommées (optionnel)           ppokit.models/1
  components/             bibliothèques de composants utilisées par le réseau
  task.hpp, environment.cpp, world.hpp, visualiser.cpp, CMakeLists.txt    le C++ de la tâche
  mypong_environment.so, mypong_visualiser.so, ppokit_graph_network.so    copiées par la compilation
  checkpoints/            tout ce qu'écrivent l'entraînement et l'évaluation (plus bas)
```

Sous Windows, les bibliothèques se terminent par `.dll`.

## project.json

```json
{
  "schema": "ppokit.project/1",
  "name": "mypong",
  "controlProtocol": "udp/1",
  "program": {
    "executable": "ppokit-run",
    "train": ["train", "--project", "{project}", "--updates", "800", "--history-every", "10", "--probe-every", "10"],
    "evaluate": ["eval", "--project", "{project}"],
    "inference": ["play", "--project", "{project}"]
  },
  "libraries": { "environment": "mypong_environment", "network": "ppokit_graph_network" },
  "externalCurriculum": "curriculum.json",
  "externalCurriculumProgress": "checkpoints/curriculum-status.json",
  "curriculumEnabled": false
}
```

| Clé | Signification |
|---|---|
| `name` | le nom du projet |
| `program` | ce que lancent Train, Evaluate et Play dans Studio. `{project}` désigne le dossier du projet. L'exécutable est cherché dans ce dossier, puis parmi les programmes de la compilation, puis dans le `PATH`. Une commande absente n'est pas proposée |
| `libraries` | les bibliothèques de l'environnement et du réseau que charge `ppokit-run`, désignées par leur nom (sans `lib`, sans extension) ou par leur chemin ; elles sont cherchées dans le dossier, puis parmi les bibliothèques enregistrées par la compilation de PPOStudio. Un environnement qui se termine par `.py` est un [jeu en Python](#un-jeu-en-python) |
| `controlProtocol` | `"udp/1"` : Studio peut mettre un entraînement en pause, l'arrêter et modifier ses poids |
| `externalCurriculum` | le fichier du curriculum ; `externalCurriculumProgress` indique où sa progression est écrite |
| `curriculumEnabled` | `false` désactive le curriculum et conserve ses étapes ; sans cette clé, il est actif |

Clés destinées aux programmes autres que `ppokit-run` (projets plus anciens qui ont leur propre exécutable) : `settings`, `networkEditable`, `journal`, `checkpoints` (`root`, `training`, `policy`, `training_policy`), `runProfile`, `learnerSettings`.

## task.json

Ce fichier décrit la forme de ce que l'agent voit et de ce qu'il fait. L'en-tête de disposition C++ (`<name>_layout.hpp`) est généré à partir de ce fichier lors de la compilation (`ppokit_bind_task_contract`), et les bibliothèques en enregistrent une empreinte : une bibliothèque compilée à partir d'un autre `task.json` est refusée (« rebuild the libraries »).

```json
{
  "schema": "ppokit.task/1",
  "name": "squad",
  "namespace": "squad_example",
  "agents": { "min": 2, "max": 3 },
  "observation": {
    "own": { "fields": ["own_x", "own_y"] },
    "targets": { "set": { "capacity": 3,
                          "fields": ["target_dx", "target_dy", "target_present"],
                          "mask": "target_present" } }
  },
  "critic": { "own": { "size": 32 } },
  "world": { "score": { "fields": ["covered_count", "target_count"] } },
  "actions": { "move": { "head": "gaussian", "names": ["vx", "vy"], "bounds": [-1, 1], "map": "clip" } },
  "rewards": { "Spread": { "label": "Team: closer to one target each", "weight": 1.0 } },
  "metrics": { "success": { "kind": "flag" }, "covered": { "kind": "number" } },
  "scenario": { "team_size": { "type": "int", "range": [2, 3], "default": 3 } }
}
```

| Section | Contenu |
|---|---|
| `name`, `namespace` | nom de la tâche ; espace de noms C++ de l'en-tête généré |
| `agents` | `min`, `max` : une équipe quand `max` > 1 (MAPPO) ; section absente pour un seul agent |
| `observation` | les groupes, dans l'ordre. Un groupe a des `fields` (des noms) ou une `size` (un nombre), ou bien c'est un `set` avec `capacity`, `fields` (ou `features`) et `mask` (`"none"`, `"last"`, le nom ou l'indice d'un champ). `normalize` est facultatif ([Stabiliser l'entraînement](../guides/training-stability.md#normalisation-des-observations)) |
| `critic` | les groupes que lit le critique centralisé d'une équipe (une `size` chacun) ; voir [MAPPO pas à pas](../tutorials/mappo-step-by-step.md) |
| `world` | les groupes que seuls le Viewer et les observateurs lisent ; la politique ne les voit jamais |
| `actions` | les groupes, chacun avec une `head` : `gaussian` (`bounds`, `map` : `clip`, `none` ou, depuis la version 2.4, `tanh`), `bernoulli` (`on_zero`), `categorical` (`categories`, `mask` facultatif : un groupe d'observation ordinaire avec un indicateur par catégorie). `names` ou `size`. `active`, facultatif : `{"brake": {"when": "rollout", "above": 0.5}}` (ou `at_most`). Une composante inactive n'est pas échantillonnée et ne participe pas à la perte |
| `rewards` | les canaux, dans l'ordre : `label`, `weight` par défaut (compilé dans une bibliothèque d'environnement C++ : recompilez après une modification, ou changez-le dans **Environment → Rewards** de Studio), `potential` (façonnage, voir [Stabiliser l'entraînement](../guides/training-stability.md#canal-fondé-sur-un-potentiel)) |
| `metrics` | les valeurs que l'environnement fournit pour chaque épisode : `kind` vaut `flag` (donne `<m>.rate` dans les évaluations) ou `number` (donne `<m>.mean`) ; `label` et `unit` sont facultatifs |
| `scenario` | les réglages qu'un curriculum peut modifier : `type` `float`, `int` (`range`, `default`), `bool`, `enum` (`values`) |
| `contract` | nom facultatif de l'environnement dans lequel les réseaux sont entraînés (par exemple un avion et sa version) ; une sauvegarde d'un autre contrat a besoin de [`transfer`](cli.md#transfer) |

## network.json

L'acteur, le critique, un `team_critic` facultatif, `components`, `observers` et `initialization`. Studio écrit les trois premiers depuis la page **Network**. Tous les blocs sont décrits dans [Blocs du réseau](blocks.md).

## training.json

```json
{
  "schema": "ppokit.train/1",
  "ppo": { "rollout_steps": 512, "minibatch": 64, "epochs": 4, "seed": 1 },
  "optimizer": { "adam": "reference" }
}
```

Les clés de `ppo`, avec leur valeur par défaut et la plage acceptée. Une clé absente prend sa valeur par défaut.

| Clé | Valeur par défaut | Plage | Signification |
|---|---|---|---|
| `gamma` | 0.99 | 0 à 1 | actualisation des récompenses futures : jusqu'où l'agent regarde vers l'avenir (**Horizon** dans Studio) |
| `lambda` | 0.95 | 0 à 1 | compromis entre biais et variance de GAE |
| `rollout_steps` | 2048 | 1 à 1048576 | pas collectés par mise à jour (pas de l'équipe pour une équipe) |
| `environments` | 1 | 1 à 256 | environnements qui avancent ensemble ; la séance est partagée entre eux |
| `minibatch` | 64 | 1 à 65536 | lignes par pas de gradient |
| `epochs` | 4 | 1 à 100 | passages sur la séance par mise à jour |
| `sequence_length` | 16 | 1 à 4096 | nombre de pas sur lesquels un réseau à mémoire apprend : il en faut plus que ce qui [doit être retenu](../tutorials/storm-lstm.md#7-régler-jusquoù-remonte-lapprentissage) |
| `actor_learning_rate` | 3e-4 | 1e-7 à 0.1 | pas d'Adam pour l'acteur |
| `critic_learning_rate` | 1e-3 | 1e-7 à 0.1 | pas d'Adam pour le critique |
| `clip` | 0.2 | 0.01 à 1 | plage d'écrêtage de PPO |
| `target_kl` | 0 (désactivé) | 0 à 1 | garde-fou KL : un lot qui dépasse 1,5 × la cible saute son pas d'acteur |
| `learning_rate_schedule` | `constant` | `constant`, `kl_adaptive` | voir [Stabiliser l'entraînement](../guides/training-stability.md#taille-des-corrections) |
| `minimum_actor_learning_rate`, `maximum_actor_learning_rate` | 1e-6, 1e-2 | 1e-7 à 0.1 | bornes du taux adaptatif |
| `entropy_coefficient` | 0 | 0 à 0.5 | prime à l'exploration |
| `entropy_schedule` | `constant` | `constant`, `linear`, `exponential` | |
| `final_entropy_coefficient` | 0 | 0 à 0.5 | valeur finale de la planification |
| `entropy_schedule_updates` | 1000 | 1 à 1e7 | durée de la planification |
| `value_coefficient` | 0.5 | 0.01 à 10 | poids de la perte de valeur quand l'acteur et le critique partagent des couches |
| `value_normalization` | `none` | `none`, `running` | |
| `value_clip` | 0 (désactivé) | 0 à 100 | |
| `max_gradient_norm` | 0 (désactivé) | 0 à 100 | borne de la norme globale du gradient |
| `initial_log_std` | -0.5 | -5 à 2 | logarithme de l'écart type initial d'une tête gaussienne |
| `minimum_log_std`, `maximum_log_std` | -5, 2 | -10 à 2, -10 à 5 | bornes du logarithme de l'écart type |
| `seed` | 1 | 0 à 4294967295 | graine de l'entraînement |

`algorithm` choisit la façon dont l'agent apprend : `ppo` (par défaut pour un seul agent), `mappo` (par défaut pour une équipe), `dqn` depuis la version 2.2, `sac` depuis la version 2.4, ou [`imitation`](#imitation-et-amélioration) depuis la version 2.5. Quand vous quittez un algorithme, Studio conserve ses réglages dans un fichier voisin de celui-ci, par exemple `training.sac.json`, et les reprend quand vous y revenez.
[Quel algorithme choisir ?](../guides/algorithms.md) vous aide à choisir. DQN entraîne **un seul agent** qui fait **un seul choix dans une liste** (une action `categorical`), avec un réseau sans `gru` ni `lstm` et sans normalisation `running` des observations. [Trier des pièces en vidéo](../tutorials/sort-parts.md#5-dqn-apprendre-du-passé) le montre à l'œuvre. Ses réglages sont dans une section `dqn`, et ceux de `ppo` sont alors ignorés :

| Clé | Valeur par défaut | Plage | Signification |
|---|---|---|---|
| `gamma` | 0.99 | 0 à 1 | actualisation des récompenses futures |
| `rollout_steps` | 1024 | 1 à 1048576 | pas ajoutés à la mémoire de rejeu avant chaque mise à jour |
| `environments` | 1 | 1 à 256 | environnements qui avancent ensemble ; ils se partagent les pas à parts égales |
| `replay_steps` | 50000 | 1 à 16777216 | pas conservés pour apprendre. Ils ne sont pas écrits dans les sauvegardes : un entraînement repris remplit de nouveau la mémoire |
| `minibatch` | 64 | 1 à 65536 | pas tirés au hasard pour chaque pas de gradient |
| `gradient_steps` | 256 | 1 à 1048576 | pas de gradient par mise à jour |
| `learning_rate` | 1e-3 | 1e-7 à 0.1 | pas d'Adam |
| `target_every` | 500 | 1 à 1e7 | pas de gradient entre deux copies du réseau qui donne les cibles |
| `double_targets` | `on` | `off`, `on` | Double DQN : des valeurs moins optimistes |
| `loss` | `huber` | `huber`, `squared` | ce que coûte une erreur, depuis la version 2.3. `squared` pénalise davantage les erreurs supérieures à 1 : essayez-le quand `action_value_mean` croît sans limite et que le retour reste faible |
| `max_gradient_norm` | 10 | 0 à 100 | borne de la norme globale du gradient ; 0 la désactive |
| `initial_exploration`, `final_exploration` | 1, 0.05 | 0 à 1 | part des actions aléatoires, au début et à la fin |
| `exploration_updates` | 20 | 1 à 1e7 | mises à jour pour passer de l'une à l'autre |
| `seed` | 1 | 0 à 4294967295 | graine de l'entraînement |

SAC entraîne **un seul agent** qui règle **des quantités** (actions `gaussian` uniquement), avec un réseau sans `gru` ni `lstm` et sans normalisation `running` des observations. [Réguler le niveau de quatre cuves](../tutorials/four-tanks.md) le montre à l'œuvre. Il demande trois choses à un projet, et Studio les met en place avec ses boutons **Fix** :

- `"map": "tanh"` pour chaque action de `task.json`. La commande vaut alors `low + (high - low) × (tanh(value) + 1) / 2` : elle atteint les bornes en douceur ;
- un critique de `network.json` qui lit l'action : `{ "type": "input", "from": "action" }`, ou `"action.<group>"` ;
- une `gaussian_head` avec `"log_std": "state"`, `"log_std_min": -20` et `"log_std_max": 2`.

Ses réglages sont dans une section `sac` :

| Clé | Valeur par défaut | Plage | Signification |
|---|---|---|---|
| `gamma` | 0.99 | 0 à 1 | actualisation des récompenses futures |
| `rollout_steps` | 256 | 1 à 1048576 | pas ajoutés à la mémoire de rejeu avant chaque mise à jour |
| `environments` | 1 | 1 à 256 | environnements qui avancent ensemble ; ils se partagent les pas à parts égales |
| `replay_steps` | 1000000 | 1 à 16777216 | pas conservés pour apprendre. Ils ne sont pas écrits dans les sauvegardes : un entraînement repris remplit de nouveau la mémoire |
| `random_steps` | 5000 | 0 à 16777216 | pas joués au hasard avant le début de l'apprentissage |
| `minibatch` | 256 | 1 à 65536 | pas tirés au hasard pour chaque pas de gradient |
| `gradient_steps` | 256 | 1 à 1048576 | pas de gradient par mise à jour |
| `learning_rate` | 3e-4 | 1e-7 à 0.1 | pas d'Adam pour l'acteur |
| `critic_learning_rate` | 1e-3 | 1e-7 à 0.1 | pas d'Adam pour les deux critiques et pour la température |
| `target_rate` | 0.005 | 1e-6 à 1 | part du chemin que les copies lentes des critiques parcourent à chaque pas de gradient |
| `max_gradient_norm` | 0 (désactivé) | 0 à 100 | borne de la norme globale du gradient |
| `temperature` | `automatic` | `fixed`, `automatic` | ce que l'agent gagne à essayer des actions différentes : valeur apprise, ou maintenue à sa valeur initiale |
| `initial_temperature` | 0.1 | 1e-6 à 100 | sa valeur au départ |
| `entropy_per_action` | -1 | -10 à 2 | la part de hasard que la température apprise conserve à chaque action ; une valeur plus basse donne des actions plus précises |
| `seed` | 1 | 0 à 4294967295 | graine de l'entraînement |

### Partager un entraînement

Depuis la version 2.10. `"random": "per_environment"`, à la racine de `training.json`, donne à chaque environnement son propre tirage au hasard. Le résultat ne dépend alors plus du PC qui joue chaque partie, et l'entraînement peut être [partagé entre plusieurs PC](../tutorials/several-computers.md). Dans Studio, **Make it shareable** l'écrit pour vous.

```json
{
  "schema": "ppokit.train/1",
  "random": "per_environment",
  "ppo": { "environments": 8 }
}
```

Cette clé vaut pour PPO et MAPPO. Elle change les tirages : l'IA obtenue n'est pas identique à celle d'avant, mais elle est la même avec un ou plusieurs PC. Une sauvegarde faite avec la clé ne se reprend qu'avec elle.

### Imitation et amélioration

Depuis la version 2.5. `"algorithm": "imitation"` apprend à **un seul agent**, sans `gru` ni `lstm`, à copier les décisions enregistrées dans `demonstrations/`.
[Imiter un régulateur, puis le dépasser](../tutorials/copy-a-controller.md) le montre à l'œuvre. Aucune récompense n'est nécessaire, et rien n'est joué pendant l'apprentissage. Ses réglages sont dans une section `imitation` :

| Clé | Valeur par défaut | Plage | Signification |
|---|---|---|---|
| `learning_rate` | 1e-3 | 1e-7 à 0.1 | pas d'Adam |
| `minibatch` | 256 | 1 à 65536 | décisions tirées au hasard pour chaque correction |
| `gradient_steps` | 100 | 1 à 1048576 | corrections par mise à jour |
| `max_gradient_norm` | 0 (désactivé) | 0 à 100 | borne de la norme globale du gradient |
| `loss` | `squared` | `squared`, `likelihood` | `squared` : la distance à la commande du professeur. `likelihood` : l'agent apprend aussi à quel point son professeur varie. Un choix dans une liste utilise toujours la vraisemblance |
| `validation_every` | 5 | 0 à 1000 | un épisode sur ce nombre est mis de côté, pour vérifier la copie ; 0 n'en met aucun de côté |
| `seed` | 1 | 0 à 4294967295 | graine de l'entraînement |

Trois mesures suivent la copie : `agreement` (1 : toujours ce que le professeur a fait), `imitation_loss`, et `validation_loss` sur les épisodes mis de côté. Quand la dernière monte alors que l'autre baisse, la copie apprend par cœur : enregistrez davantage de démonstrations. L'accord n'est pas le score : seules les suites de `eval/` font jouer la copie.

Les démonstrations sont tous les fichiers `.csv` du dossier `demonstrations/`, avec une ligne par décision :

| Colonne | Contenu |
|---|---|
| `episode` | un numéro qui change quand un épisode commence |
| `observation.<group>.<field>` | ce que voit l'agent, à l'échelle de l'environnement. `observation.<group>[<i>]` pour un groupe sans noms de champs |
| `action.<group>.<name>` | ce que fait le professeur, dans l'unité de l'environnement ; pour un choix, son numéro à partir de 0 |
| `reward`, `end` | seulement pour améliorer la copie avec SAC : la récompense totale de la décision, et 1 si elle a terminé l'épisode, 0 sinon (0 aussi quand une limite de temps l'a interrompu) |

Le séparateur est une virgule, un point-virgule ou une tabulation. L'ordre des colonnes est libre, et les autres colonnes sont ignorées. Une cellule vide, une valeur qui n'est pas un nombre ou une commande hors de ses bornes est refusée, et sa ligne est indiquée.

Avec la section `improve`, l'entraînement démarre à partir d'une copie. **Improve the copy** dans Studio et [`ppokit-run improve`](cli.md#improve) l'écrivent pour vous, pour SAC ou PPO :

| Clé | Valeur par défaut | Signification |
|---|---|---|
| `policy` | aucune | le fichier de politique dont l'entraînement part. Mêmes `task.json` et `network.json` que ce projet |
| `demonstrations` | `false` | SAC seulement : les démonstrations sont les premiers pas de la mémoire de rejeu. Conservez leur dossier |
| `deviation` | 0.2 | jusqu'où l'agent explore autour des décisions de la copie, en proportion de la moitié de la plage d'une commande |
| `critic_updates` | 5 | mises à jour pendant lesquelles le critique apprend d'abord seul : il ne sait encore rien, et abîmerait la copie |

### Optimiseur et sondes

`optimizer` : `adam` vaut `reference` (par défaut) ou `rltools`, avec un `epsilon` facultatif (1e-8 par défaut, ou 1e-7 pour `rltools`). `probes.every` : mesure les blocs du réseau d'une **équipe** toutes les N mises à jour (onglet Probes de Studio) ; désactivé sans cette section. Un agent seul entraîné par `ppokit-run` l'ignore : utilisez `train --probe-every N`, ou **Launch settings → Advanced settings → Probes** dans Studio. Un agent dans [votre propre boucle](../tutorials/your-own-loop.md) en tient compte. Un curriculum ne se déclare pas ici : il se trouve dans `curriculum.json`.

Une clé mal orthographiée est signalée avec une suggestion, par exemple
`training.json: ppo.gama: unknown PPO parameter (did you mean 'gamma'?)`.

## Un jeu en Python

`"environment": "game.py"` désigne un fichier Python, dans le dossier du projet, à la place d'une bibliothèque. Il n'y a rien à compiler. Le fichier contient une fonction `make(render_mode=None)` qui renvoie un environnement Gymnasium, ou un environnement parallèle PettingZoo pour une équipe. Le tutoriel correspondant est [Flappy Bird en Python](../tutorials/python-games.md).

| Élément | Fonctionnement |
|---|---|
| l'interpréteur | le premier qui existe : la variable `PPOSTUDIO_PYTHON`, `.venv` ou `venv` dans le projet, l'environnement virtuel actif, puis le `PATH` |
| `observation` | les nombres du jeu, dans son ordre ; les tailles sont vérifiées avant le début de l'entraînement |
| `rewards` | une seule récompense : celle du jeu. Plusieurs : le jeu donne chacune par son nom dans `info["rewards"]`. Les poids sont ceux de `task.json` quand un nouvel entraînement commence ; un entraînement qui se poursuit garde les siens, sauf si `--reward-weights` les modifie |
| `metrics` | lues par leur nom dans le dernier `info` d'un épisode. Une mesure nommée `steps` ne demande rien au jeu : c'est la longueur de l'épisode |
| `agents` | pour une équipe, `min` et `max` valent le nombre de noms de `possible_agents` |
| `world` | interdit : le jeu se dessine lui-même. `play` appelle `make(render_mode="human")`. Il n'y a pas d'enregistrement à rejouer |
| une étape de curriculum | son `payload` contient des arguments de `make()`, par exemple `{"pipe_gap": 160}` |
| la bibliothèque du réseau | rien ne copie `ppokit_graph_network` dans le projet : c'est celle installée à côté de `ppokit-run` qui sert |
| une équipe | tous les agents sont présents dès la réinitialisation. L'un d'eux peut partir avant les autres. Un agent qui arrive en cours d'épisode, ou qui revient après que le jeu l'a retiré de `agents`, est refusé avec un message |
| la vitesse | chaque environnement est un processus Python à part, et ils jouent en même temps ; une valeur de `environments` proche du nombre de processeurs est un bon point de départ |

## curriculum.json

```json
{
  "schema": "ppokit.curriculum/1",
  "id": "mypong-speed",
  "stages": [
    { "name": "slow", "payload": { "ball_speed": [0.015, 0.02] },
      "promotion": { "source": "episode", "metric": "success", "window": 50, "threshold": 0.8 } },
    { "name": "fast", "payload": { "ball_speed": [0.02, 0.035] },
      "promotion": { "source": "episode", "metric": "success", "window": 50, "threshold": 0.8 } }
  ]
}
```

Une clé mal orthographiée, une valeur hors de sa plage ou une suite absente de `eval/` est refusée avant le début de l'entraînement, et le message nomme l'étape. Pour vos propres notes, utilisez `comment`, `note`, `description`, `author`, ou toute clé qui commence par `_`.

L'environnement applique le `payload` d'une étape ; PPOKit ne le lit jamais. Une étape est validée par une fenêtre d'épisodes d'entraînement qui atteint le seuil (`"source": "episode"`), par une suite d'évaluation ou par un budget de mises à jour. `"auto_advance": false` retient l'entraînement sur une étape (une dernière étape sur laquelle l'entraînement doit continuer). Entraînez avec `--until-curriculum` pour vous arrêter quand la dernière étape est validée : avec `--until-passed` seul, Pong s'est arrêté à la mise à jour 180, encore dans sa première étape, et a échoué à sa confirmation.

Les rappels gardent les étapes précédentes dans l'entraînement. `"block_updates"` (à la racine du fichier, 20 par défaut) découpe l'entraînement en blocs ; les `"rehearsal_weights"` d'une étape attribuent à chaque étape un nombre de blocs, elle-même comprise, répartis par un tour de rôle pondéré et lissé. Un poids est un nombre entier de 0 à 4294967295 ; il porte le nom de l'étape elle-même (au moins 1) ou d'une étape précédente (0 ou plus, 0 quand il est absent). Un poids négatif, fractionnaire ou non numérique, un nom inconnu ou une étape ultérieure est refusé à la lecture du curriculum, et le message nomme l'étape et la valeur :

```json
{ "name": "hard", "rehearsal_weights": { "easy": 1, "medium": 1, "hard": 3 },
  "promotion": { "source": "evaluation", "suite": "hard_validation", "metric": "success.rate", "threshold": 0.9 } }
```

`"rehearsal_clock"` (à la racine du fichier) indique à partir d'où les blocs sont comptés. `"stage"`, la valeur par défaut, relance le cycle à chaque changement d'étape : une étape validée pendant ses premiers blocs n'atteint jamais les rappels placés tard dans son cycle, et des étapes validées rapidement l'une après l'autre peuvent s'entraîner longtemps sans aucun rappel. `"run"` compte les blocs depuis le début de l'entraînement : le cycle se poursuit donc d'une étape à l'autre, et chaque rappel garde sa part, quelle que soit la vitesse à laquelle les étapes sont validées ; les mises à jour entraînées avec le curriculum désactivé ne sont pas comptées. Changer d'horloge change le plan, et un entraînement ne reprend qu'avec le plan qu'il avait au départ : pour en changer, repartez d'une sauvegarde passée par `transfer` (`train --resume --curriculum-stage NAME`).

Il en va de même pour toute modification du fichier (un seuil, une fenêtre, un `payload`) : la progression enregistrée avec une sauvegarde appartient au curriculum tel qu'il était, et un `train` repris la refuse (`saved state belongs to another curriculum plan`). `train --restart-curriculum` garde l'agent entraîné et reprend le curriculum modifié à l'étape que l'entraînement avait atteinte (d'après son nom ; à l'étape qui la suit quand c'était la dernière et qu'elle était validée ; à la première étape quand ce nom a disparu), ou à `--curriculum-stage NAME`. Studio le fait au **Train** suivant, après une modification du curriculum. La progression conservée pendant que le curriculum est désactivé suit la même règle quand il est réactivé.

Le calendrier s'applique dès la mise à jour où une étape est validée : son premier bloc peut être un rappel, et un entraînement arrêté juste après le changement d'étape reprend sur le même bloc (un état enregistré à cet endroit par PPOStudio 0.4.0, qui gardait la nouvelle étape pour cette mise à jour, peut encore être repris). Un curriculum terminé reste sur sa dernière étape. Un épisode joué dans un bloc de rappel entraîne la politique comme n'importe quel autre, mais ne compte jamais dans la fenêtre d'épisodes de l'étape en cours d'apprentissage. Une campagne lancée pendant l'entraînement joue l'étape en cours d'apprentissage, même dans un bloc de rappel : le BEST qu'elle promeut garde cette étape à côté de l'état de l'entraînement, et `eval --best` la rejoue.

## competition.json

Les adversaires d'un jeu à deux camps, lus par `train --competition competition.json`. Depuis la version 2.7. Le tutoriel [Entraîner une IA contre elle-même](../tutorials/self-play.md) utilise ce fichier de l'exemple Duel :

```json
{ "schema": "ppokit.competition/1", "every": 8, "keep": 32, "scripted": 0.75, "script": "practice" }
```

| Clé | Signification | Valeur par défaut |
|---|---|---|
| `every` | mises à jour entre deux copies de l'agent ajoutées aux adversaires | 10 |
| `keep` | copies conservées, de 1 à 64 | 8 |
| `scripted` | proportion des parties jouées contre le script, de 0 à 1 | 0.2 |
| `script` | nom du script, parmi ceux que le jeu connaît | `default` |

Une modification de ce fichier demande un nouvel entraînement (`--fresh`).

## eval/*.json : suites d'évaluation

```json
{
  "schema": "ppokit.eval/1",
  "suite": "mypong_validation",
  "seeds": [2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008],
  "episodes": 4,
  "policy": "deterministic",
  "during_training": { "every_updates": 10 },
  "gates": { "success.rate": ">= 0.95" },
  "best": [
    { "metric": "success.rate", "prefer": "higher" },
    { "metric": "mean_return", "prefer": "higher" }
  ]
}
```

| Clé | Signification |
|---|---|
| `suite` | son nom, utilisé par `--suite` et `--until-passed` |
| `seeds` | une liste, ou `{"first": 7001, "count": 32}` ; gardez-les distinctes de celles de l'entraînement. Au plus 16 777 216 |
| `episodes` | épisodes par graine |
| `policy` | `deterministic` (la seule valeur) |
| `gates` | seuils à franchir pour réussir : `">= x"` ou `"<= x"` sur une mesure |
| `during_training` | `{"every_updates": N}` : une campagne est lancée toutes les N mises à jour et après la dernière |
| `goal` | conditions supplémentaires, écrites comme les seuils, pour que `--until-passed` s'arrête |
| `best` | critères ordonnés `[{"metric": ..., "prefer": "higher"|"lower"}]` : pendant un entraînement, une campagne réussie qui se classe au-dessus du BEST actuel le remplace ; la suite a donc besoin de `during_training`. Une seule suite par projet peut le déclarer ; chaque modèle de projet en a une |
| `environment_scope` | `campaign` ou `seed` |

Mesures : celles qui sont intégrées, `mean_return`, `success_rate` (part des épisodes qui se sont *terminés*), `truncation_rate`, `mean_length` ; et pour chaque mesure `m` de `task.json`, `m.rate` (un indicateur) et `m.mean` (un nombre). Dans les modèles de projet, la réussite est `success.rate`.

## checkpoints/

Ce dossier est écrit par `ppokit-run`. Vous pouvez le supprimer pour repartir de zéro (ou utiliser `train --fresh`, qui l'archive).

| Chemin | Contenu | Écrit par |
|---|---|---|
| `latest.ppokit` | l'état de l'entraînement : les deux réseaux, les optimiseurs, l'état aléatoire (`ppokit.artifact/1`) | train ; ce que train reprend |
| `policy.ppokit` | l'acteur seul, à la même mise à jour | train ; ce qu'eval utilise par défaut |
| `generation.json` | la mise à jour publiée : empreintes des deux fichiers, poids des récompenses, état de l'environnement (`ppokit.generation/2`) | train |
| `environment_state/<update>.json` | l'état de l'environnement et du curriculum enregistré avec une sauvegarde (`ppokit.environment_state/1`) | train |
| `metrics.jsonl` | le journal de l'entraînement, une ligne JSON par événement (`ppokit.run/1`) | train |
| `metrics.kept-<n>.jsonl` | un ancien journal qu'une reprise n'a pas pu poursuivre ; supprimez-le quand vous n'en avez plus besoin | train |
| `reward_weights.json` | les récompenses dont le poids a été modifié dans **Environment → Rewards** et qu'aucun entraînement n'a encore prises en compte | Studio, jusqu'au prochain Train |
| `reward_estimate.json` | l'épisode le plus long saisi dans **Environment → Rewards**, pour l'estimation de chaque récompense ; `train --fresh` n'y touche pas | Studio |
| `curriculum-status.json` | la progression du curriculum (`ppokit.curriculum-status/1`) | train avec un curriculum |
| `best/` | le BEST : `policy.ppokit`, `training.ppokit`, et le manifeste `<suite>.json` (`ppokit.best/2`) ; `best/stages/<stage>/` garde le BEST de chaque étape de curriculum déjà quittée, et `best/stages/standard.training/` celui de l'entraînement sans curriculum | une campagne réussie qui se classe au-dessus de lui |
| `evaluation_<suite>.json` | le dernier rapport d'évaluation d'une suite | eval |
| `evaluation_<suite>.ppkr`, `.xray` | son enregistrement et sa Decision X-ray | `eval --replay [--xray]` |
| `history/<update>/policy.ppokit`, `context.json`; `history/index.json` | l'historique de l'apprentissage (`ppokit.history/1`) | `train --history-every` |
| `timeline/<suite>/<update>.ppkr`, `.xray`, `timeline.json` | la chronologie (`ppokit.timeline/1`) | `timeline` |
| `tune/summary.json`, `tune/base/`, `tune/runs/` | la dernière recherche (`ppokit.tune/1`), l'instantané du projet sur lequel elle a porté, ses entraînements | `tune` |
| `report.html` | le rapport HTML | `report` |
| `archive/run-<date>-<time>/` | un ancien entraînement | `train --fresh` |

Une sauvegarde enregistre l'identité de ce pour quoi elle a été entraînée : empreinte de la tâche, empreinte du graphe, blocs, tailles. Son chargement avec un autre `task.json` ou un autre `network.json` est refusé, et le message dit ce qui a changé. Un changement de structure du réseau rend volontairement les anciennes sauvegardes inutilisables ; entraînez avec `--fresh`. Les options désactivées conservent l'identité : un graphe inchangé garde ses sauvegardes.

## Autres formats

| Schéma | Fichier |
|---|---|
| `ppokit.xray/1` | Decision X-ray à côté d'un enregistrement |
| `ppokit.bench/1` | `bench --json` |
| `ppokit.sweep/1`, `ppokit.sweep-summary/1` | description d'un balayage et son `summary.json` |
| `ppokit.component/1` | manifeste d'une bibliothèque de composants |

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
