# Ligne de commande : `ppokit-run`

[Documentation](../README.md) › Reference

`ppokit-run` entraîne, évalue, fait jouer et inspecte un projet à partir de son dossier. Studio lance le même programme quand vous cliquez sur ses boutons. Chaque commande prend `--project DIR`, le dossier qui contient `project.json`.

```
ppokit-run <command> --project DIR [options]
```

| Commande | Ce qu'elle fait |
|---|---|
| [`train`](#train) | entraîne les réseaux, enregistre des sauvegardes, lance les campagnes d'évaluation |
| [`eval`](#eval) | évalue une politique sur les graines d'une suite d'évaluation |
| [`play`](#play) | joue quelques épisodes avec la politique déterministe |
| [`timeline`](#timeline) | rejoue les mêmes épisodes avec chaque instantané de l'historique de l'apprentissage |
| [`xray-audit`](#xray-audit) | vérifie que des décisions PPO ou MAPPO enregistrées correspondent à la politique |
| [`xray-shift`](#xray-shift) | mesure l'effet de la modification d'une seule entrée sur une décision |
| [`transfer`](#transfer) | fait d'une sauvegarde d'un autre environnement le point de départ de ce projet |
| [`check`](#check) | joue quelques parties au hasard et signale les observations qui ne changent jamais et les récompenses jamais reçues |
| [`rewards`](#rewards) | analyse les canaux de récompense du journal de l'entraînement |
| [`compare`](#compare) | superpose deux entraînements, mise à jour par mise à jour, et vérifie les évaluations appariées |
| [`report`](#report) | écrit un rapport HTML autonome sur un entraînement |
| [`sweep`](#sweep) | entraîne et évalue plusieurs réglages sur plusieurs graines |
| [`tune`](#tune) | cherche de meilleurs réglages autour de `training.json` |
| [`export`](#export) | écrit l'acteur entraîné dans un seul en-tête C99 |
| [`bench`](#bench) | mesure la vitesse de la collecte, de la mise à jour et de l'inférence |
| [`computers`](#computers) | ajoute d'autres PC, qui prennent une partie du travail |

Codes de sortie : 0, succès ; 1, erreur (le message commence par `ppokit-run:`) ; 2, ligne de commande incorrecte (une ligne de plus renvoie à `ppokit-run --help`) ; 3, un seuil d'évaluation n'est pas atteint (`eval`), ou `--until-passed` n'a pas été atteint (`train`, y compris quand l'entraînement a été arrêté avant).

Pendant `train`, Ctrl+C (ou SIGTERM) affiche aussitôt `Stopping after this update (Ctrl+C again to kill)...`. L'entraînement s'arrête alors à la fin de la mise à jour en cours, ou à l'étape suivante d'une campagne d'évaluation, en enregistrant une sauvegarde, et se termine avec le code 0 (3 avec `--until-passed`, dont la suite n'a pas été réussie). Une campagne coupée par cet arrêt n'est pas perdue : le prochain `train` la joue en premier. Un second Ctrl+C tue l'entraînement sans sauvegarde. Sous Windows, fermer la fenêtre de la console tue l'entraînement sans sauvegarde : utilisez Ctrl+C ou Ctrl+Break. `bench` s'arrête de la même façon et supprime sa copie temporaire du projet.

`ppokit-run --help` dit à quoi sert chaque commande et liste toutes les options. Une ligne de commande incorrecte affiche ce qui ne va pas et se termine avec le code 2. Une option que la commande ne lit pas est refusée elle aussi : `ppokit-run: --updates applies only to train and bench`.

Toutes les sorties ci-dessous viennent du projet `mypong` du [démarrage rapide](../tutorials/quickstart.md) (Linux). Elles sont abrégées là où `...` apparaît.

## Options communes à plusieurs commandes

| Option | Commandes | Signification |
|---|---|---|
| `--project DIR` | toutes | le dossier du projet (obligatoire) |
| `--suite NAME` | eval, play, timeline, tune | une suite d'évaluation de `eval/`, désignée par son nom `"suite"` |
| `--best` | eval, play | utiliser la politique BEST (`checkpoints/best/`) |
| `--model ROLE` | eval, play | `BEST`, `LATEST`, ou un rôle déclaré dans le fichier `models.json` du projet (`ppokit.models/1`) |
| `--policy FILE` | eval, play, export | un fichier de politique, relatif au dossier du projet |
| `--curriculum-stage NAME` | train, eval, play | jouer ou commencer à une étape de `curriculum.json` |
| `--threads auto\|N` | train, bench | le nombre de threads pour les environnements et les mises à jour ; change la vitesse, jamais les résultats |
| `--computers` | train, eval, sweep, tune, bench | partager le travail avec les PC ajoutés par [`computers`](#computers) ; change la vitesse, jamais les résultats |
| `--control PORT/SESSION` | train, eval, play, timeline | sert à Studio pour superviser l'exécution ; vous n'en avez pas besoin |

Sans sélection, `eval` et `play` utilisent ce que `project.json` déclare. À défaut, `eval` prend la dernière politique (`checkpoints/policy.ppokit`), et `play` le BEST s'il y en a un, sinon la dernière politique.

## train

```
ppokit-run train --project DIR [--updates N | --until-update N] [--save-every N] [--fresh | --resume]
                 [--until-passed SUITE] [--evaluate-every N] [--max-seconds S] [--threads auto|N] [--probe-every N]
                 [--reward-weights FILE] [--no-curriculum | --curriculum FILE] [--history-every N [--history-keep K]]
                 [--until-curriculum | --curriculum-stage NAME --one-curriculum-stage] [--restart-curriculum]
                 [--computers] [--competition FILE] [--team-diagnostics-every N [--team-roles A,B] [--team-identities X,Y]]
```

| Option | Signification |
|---|---|
| `--updates N` | entraîner N mises à jour de plus (100 par défaut) |
| `--until-update N` | entraîner jusqu'à la mise à jour N (un numéro absolu) ; incompatible avec `--updates` |
| `--fresh` | repartir de zéro ; l'ancien entraînement est déplacé dans `checkpoints/archive/run-<date>-<time>/` une fois le nouvel entraînement accepté |
| `--resume` | reprendre, et échouer s'il n'y a pas de sauvegarde (sans aucune de ces deux options, train reprend quand il le peut) |
| `--probe-every N` | enregistrer les mesures des blocs de l'acteur et du critique aux multiples de N (PPO en graphe à un seul agent uniquement, désactivé par défaut) |
| `--save-every N` | nombre de mises à jour entre deux sauvegardes (10 par défaut) |
| `--until-passed SUITE` | s'arrêter à la première campagne de SUITE qui atteint ses seuils (et son `"goal"`) ; code de sortie 3 si aucune n'y parvient. La suite doit être jouée pendant l'entraînement (`"during_training"`) |
| `--evaluate-every N` | remplacer le rythme de toutes les suites jouées pendant l'entraînement |
| `--max-seconds S` | s'arrêter à la première fin de mise à jour après S secondes (un nombre entier) |
| `--reward-weights FILE` | l'entraînement démarre avec ces poids de récompense, un objet JSON `{"Channel": weight}`. Les canaux qu'il ne nomme pas gardent leur poids : celui avec lequel un entraînement repris a été entraîné, ou celui qui est compilé dans la bibliothèque d'environnement pour un nouvel entraînement. Le journal note un changement fait à la reprise |
| `--history-every N` | garder un instantané de la politique toutes les N mises à jour dans `checkpoints/history/`, pour `timeline` et la Time machine |
| `--history-keep K` | garder au plus K instantanés (32 par défaut, au moins 2) : le premier et le plus récent restent, les autres sont éclaircis régulièrement, en proportion |
| `--competition FILE` | entraîner contre des copies figées de l'agent et contre un script, comme l'indique [ce fichier](project-files.md#competitionjson) ; le jeu doit le permettre ([Entraîner une IA contre elle-même](../tutorials/self-play.md)) |
| `--team-diagnostics-every N` | mesurer chaque membre d'une équipe toutes les N mises à jour ([comment lire ces mesures](../guides/team-diagnostics.md)) |
| `--team-roles A,B`, `--team-identities X,Y` | avec l'option précédente : un groupe et un nom pour chaque membre, dans l'ordre |
| `--no-curriculum` | entraîner sans le curriculum cette fois-ci ; sa progression est conservée |
| `--curriculum FILE` | utiliser un autre fichier de curriculum |
| `--until-curriculum` | entraîner jusqu'à ce que la dernière étape du curriculum soit réussie |
| `--curriculum-stage NAME` | commencer à cette étape quand aucun état de curriculum n'existe |
| `--one-curriculum-stage` | s'arrêter quand l'étape change |
| `--restart-curriculum` | à la reprise, quand le fichier de curriculum a changé depuis la sauvegarde : garder l'agent entraîné et recommencer le curriculum à l'étape que l'entraînement avait atteinte (l'étape de ce nom dans le fichier modifié ; l'étape suivante si c'était la dernière et qu'elle était réussie ; la première étape si le nom a disparu), ou à `--curriculum-stage NAME`. Sans cette option, une telle reprise est refusée (`saved state belongs to another curriculum plan. Run again with --restart-curriculum to keep the trained agent.`). Studio l'ajoute après une modification du curriculum |

Une fois toutes les étapes réussies, `train` charge l'agent, n'entraîne rien et le dit (code de sortie 0) : `The curriculum is completed: nothing is left to train. To train further, change a stage of curriculum.json or train with --no-curriculum.`

Pour examiner les sorties des blocs et les normes des gradients dans Studio, sous **Training → Progress → Probes**, utilisez `ppokit-run train --project . --updates 50 --probe-every 10`. L'intervalle est un entier positif non signé sur 32 bits. Une reprise à la mise à jour 75 enregistre la paire suivante à la mise à jour 80. Chaque paire ajoute des données à `metrics.jsonl`. Retirez l'option au lancement suivant pour arrêter l'enregistrement et garder les entrées précédentes. Aucune conversion de sauvegarde n'est nécessaire.

Cette option demande un lanceur et un module de graphe partagé dotés de l'extension facultative de sondes v1. Les modules plus anciens, d'ABI 6, continuent de fonctionner avec la commande par défaut. Une demande non prise en charge échoue avant tout entraînement et avant tout archivage. MAPPO en graphe utilise de son côté `probes.every` dans `training.json`. Ses événements `probes` dans `metrics.jsonl` portent les mêmes noms de `network` que les entraînements à un seul agent, `actor` et `critic`.

```sh
ppokit-run train --project . --updates 800 --until-passed mypong_validation --history-every 10
```

```
Training environment seed 2, checkpoint every 10.
Training 'mypong' up to update 800.
update 1/800  episodes 8  mean return -0.75  explained variance 0.0416107
...
evaluation 'mypong_validation' at update 150: 32 episodes, passed, new BEST  [success.rate 1 ok]
Suite 'mypong_validation' passed at update 150, checkpoint saved.
Next:
  evaluate it:  ppokit-run eval --project . --suite mypong_confirmation
  watch it:     ppokit-run eval --replay --xray --project . --suite mypong_validation
                ppokit-viewer --view mypong_visualiser --replay checkpoints/evaluation_mypong_validation.ppkr
```

Un entraînement qui a réussi sa suite, ou terminé ses mises à jour, finit par `Next:` et par les lignes à copier : `eval` sur la suite réservée à la vérification finale, puis un enregistrement à regarder (`play` pour un projet sans visualiseur). Un entraînement lancé par Studio n'en affiche aucune : Studio a des boutons pour cela. Un curriculum désactivé n'est signalé que si cet entraînement l'a choisi (`--no-curriculum`) ou s'il a une progression à conserver.

Chaque ligne de mise à jour donne les épisodes terminés pendant la mise à jour, leur retour moyen et la variance expliquée du critique. Un score de 1 n'exclut pas une erreur de prévision constante. Un score de 0 peut aussi signifier que les cibles varient à peine. Un entraînement repris indique son point de départ.

```
Resuming from tr/mypong/checkpoints/latest.ppokit at update 30.
```

Un entraînement repris tire de nouveaux épisodes : la graine de l'environnement est calculée à partir du `seed` de `training.json` et de la mise à jour à laquelle il reprend. La même reprise, faite deux fois depuis la même sauvegarde, donne les mêmes nombres. Un entraînement de 60 mises à jour et un entraînement de 30 mises à jour repris pour 30 de plus ne donnent pas le même agent. Avant la version 2.1, une reprise rejouait les premiers épisodes de l'entraînement.

Si l'entraînement a été interrompu entre une sauvegarde et son évaluation, la reprise joue d'abord cette évaluation et affiche `Playing the evaluation of update 30 that the former run did not finish.` Si le journal ne peut pas être poursuivi (une ligne endommagée, une autre tâche), il est conservé à côté du nouveau sous le nom `checkpoints/metrics.kept-1.jsonl`, et la ligne affichée en donne la raison.

Une mise à jour que l'apprenant ne peut pas effectuer (une perte, un gradient ou une valeur qui n'est plus un nombre fini) met fin à l'entraînement avec le code de sortie 1 :

```
Update 42 failed: ...
The learner undid it. The last good state, update 41, is saved as a save at that update would have saved it: train --resume restarts from that saved state (learner, environments, curriculum, reward weights): the rollout of the failed update is dropped, and the resumed run is not bit-identical to a run that never failed.
```

Ce qui est alors publié est exactement la génération de la mise à jour 41, telle que `--save-every 1` l'aurait enregistrée : l'apprenant (poids, états d'Adam, statistiques des valeurs et des observations, générateur aléatoire), la politique, `generation.json` avec les états d'entraînement des environnements, le curriculum et les poids de récompense de cette mise à jour, ainsi que l'état du curriculum. La séance de la mise à jour 42 a fait avancer les environnements, la fenêtre du curriculum et le générateur : rien de cela n'est publié, et ni le journal (`metrics.jsonl`) ni l'historique n'ont d'entrée pour la mise à jour 42. `train --resume` repart donc de l'état enregistré à la mise à jour 41. Il ne poursuit pas la séance interrompue : l'entraînement qui suit est une continuation valide, mais pas celle qu'aurait produite un entraînement sans interruption. Quand la mise à jour 41 était déjà enregistrée, le message dit `is already saved`. Avec une bibliothèque de réseau autre que les réseaux en graphe de PPOKit, qui ne garantit pas l'annulation d'une mise à jour en échec, rien n'est enregistré et la dernière sauvegarde reste en place.

Sont aussi acceptées, pour les projets antérieurs aux fichiers de curriculum actuels : `--curriculum-last-stage NAME`, `--curriculum-threshold X` (de 0 à 1), `--curriculum-hostile-zones`, `--curriculum-no-hostile-zones`, `--curriculum-objective-layout NAME`. Les nouveaux projets n'en ont pas besoin.

## eval

```
ppokit-run eval --project DIR [--suite NAME] [--best | --model ROLE | --policy FILE] [--environment-state FILE]
                [--curriculum-stage NAME] [--replay [--xray] | --report-file NEW_FILE] [--teacher] [--opponent FILE]
                [--computers]
```

Joue la politique déterministe sur les graines de la suite (toutes les suites de `eval/` sans `--suite`), vérifie les seuils et écrit `checkpoints/evaluation_<suite>.json`. La commande ne change jamais le BEST : seules le font les campagnes qu'une suite dotée de `"best"` joue pendant un entraînement. `--best` évalue le BEST sur la suite qui le garde : dans un projet à plusieurs suites, nommez cette suite avec `--suite`, sinon la première autre suite s'arrête avec « no BEST policy yet ».

| Option | Signification |
|---|---|
| `--replay` | (sauf pour un [jeu en Python](project-files.md#un-jeu-en-python)) enregistrer aussi chaque image du monde dans `checkpoints/evaluation_<suite>.ppkr`, pour `ppokit-viewer` |
| `--xray` | avec `--replay` : enregistrer à côté la Decision X-ray (`.xray`), c'est-à-dire ce que la politique a vu, ses probabilités, la valeur du critique, les récompenses |
| `--opponent FILE` | jouer contre cette politique au lieu du script du jeu, et écrire les victoires, les nuls et les défaites dans `checkpoints/match_<suite>.json` ([Entraîner une IA contre elle-même](../tutorials/self-play.md)) |
| `--report-file NEW_FILE` | écrire le rapport dans ce fichier au lieu de `checkpoints/evaluation_<suite>.json` ; le fichier ne doit pas exister |
| `--environment-state FILE` | évaluer dans un contexte d'environnement explicite (un `context.json` de l'historique, par exemple) |
| `--curriculum-stage NAME` | évaluer à cette étape du curriculum. Sans cette option, le BEST est évalué à l'étape que sa campagne a jouée (`"campaign_stage"` dans son manifeste), par-dessus l'état d'environnement enregistré avec lui, et tout autre agent est évalué sans étape, ce qu'une ligne signale quand le curriculum est actif |

Dans le Viewer, appuyez sur **X** pour examiner les décisions enregistrées. La ligne **verified** signifie que la politique, rejouée en contrôle, a choisi l'action enregistrée. Elle ne vérifie pas que le fichier X-ray et l'enregistrement du monde viennent de la même capture. Par défaut, le Viewer trouve le fichier X-ray d'après son nom et affiche les lignes de l'épisode et du pas correspondants. `--xray` désigne un fichier explicitement. Gardez ensemble les deux fichiers d'une même capture.

Pour une action catégorielle, **logit gap** compare le score de la catégorie enregistrée au plus élevé des autres scores admissibles, avant softmax. Zéro signifie une égalité. L'écart est caché quand la catégorie enregistrée est masquée, n'est pas en tête ou n'a pas de rivale admissible. Il ne permet pas d'établir si la tâche a utilisé cette composante, ni d'expliquer quelle entrée a causé le choix.

```sh
ppokit-run eval --replay --xray --project . --suite mypong_validation
```

```
Model LATEST  /home/me/mypong/checkpoints/policy.ppokit
SHA-256 a696227c2279aa9935a732723318b406c5cb8af90f2ca5ae33ffa7b734b53b8e  update 150
Replay of 11476 frames: ./checkpoints/evaluation_mypong_validation.ppkr
X-ray of 11476 records (verified): ./checkpoints/evaluation_mypong_validation.xray
evaluation 'mypong_validation' at update 150: 32 episodes, passed  [success.rate 1 ok]
```

Les deux premières lignes désignent le modèle : son fichier, puis son empreinte et sa mise à jour (et le `"contract"` de `task.json` s'il en a un). Studio les lit.

Pour évaluer un ancien instantané : `--policy checkpoints/history/00000050/policy.ppokit` affiche `evaluation 'mypong_validation' at update 50: ... not passed` et se termine avec le code 3.

`--best` évalue le BEST de la suite. Une suite qui n'a pas son propre BEST (elle n'a pas de section `"best"`, comme une vérification rapide à côté de la suite qui classe) est jouée avec le BEST du projet quand une seule suite en a un, et la première ligne dit à quelle suite il appartient : `Model BEST of 'mypong_validation'  ./checkpoints/best/policy.ppokit`. Quand plusieurs suites ont un BEST, aucun n'est choisi à votre place : `suite 'smoke' keeps no BEST and several suites have one ('mypong_validation', 'other'): evaluate one of them (--suite NAME), or name the file (--policy FILE)`.

Pour regarder l'enregistrement :

```sh
ppokit-viewer --view mypong_visualiser --replay checkpoints/evaluation_mypong_validation.ppkr
```

Options de `ppokit-viewer` : `--view LIBRARY` (obligatoire : le visualiseur du projet), `--replay FILE` (peut être répétée ; Page suivante et Page précédente changent d'enregistrement), `--replay-label TEXT` (nomme le `--replay` qui la précède), `--replay-start I` (premier enregistrement affiché, à partir de 0), `--replay-rate FPS`, `--xray FILE` (par défaut, le `.xray` situé à côté de l'enregistrement est utilisé), `--place X,Y,WIDTH,HEIGHT` (un emplacement sur le bureau, en pixels, au-dessus des autres fenêtres et sans prendre le clavier : Studio s'en sert pour placer le Viewer d'un entraînement à côté de ses courbes). Sans `--replay`, le Viewer montre une exécution en direct. Touches : Espace pour la pause, Flèche gauche et Flèche droite pour une image, Flèche haut et Flèche bas pour la vitesse, Origine pour revenir au début, X pour le panneau X-ray, Tab pour l'agent suivant. Changer d'enregistrement conserve le pas correspondant, l'état de pause et la vitesse, mais démarre un nouveau visualiseur : les traînées propres à la vue et la caméra interactive reviennent à leur état par défaut. La pause, l'avance image par image dans un enregistrement et l'affichage en direct ne le recréent pas.

Sous Windows, le Viewer demande une fenêtre de 1280 × 720 en unités logiques. Avec une mise à l'échelle de 150 %, cela correspond à une zone de dessin de 1920 × 1080. Si la zone de dessin atteint la largeur ou la hauteur de l'écran, le Viewer démarre avec sa fenêtre agrandie. L'enregistrement, le panneau X-ray et la souris partagent les mêmes coordonnées logiques quand vous redimensionnez ou déplacez la fenêtre.

## xray-audit

Avant de tirer des conclusions d'un fichier X-ray, vérifiez qu'il vient bien de cette politique et qu'aucune décision ne manque. La commande rejoue l'acteur sur chaque décision enregistrée. Dans Studio : **Training → Progress → Learning → Check evaluation X-ray**, qui enregistre d'abord l'évaluation s'il n'y en a pas.

Enregistrez d'abord l'évaluation, puis auditez-la avec la politique exacte qui l'a produite. N'entraînez pas le projet entre les deux. Les deux chemins de fichiers partent du dossier du projet, sauf s'ils sont absolus.

```sh
ppokit-run eval --project . --suite mypong_validation --model LATEST --replay --xray
ppokit-run xray-audit --project . --policy checkpoints/policy.ppokit --xray-file checkpoints/evaluation_mypong_validation.xray
```

```
{"policy_sha256":"634694fc...","xray_sha256":"897a2a31...","task_contract":"","update":150,"records":11476,"episodes":32,"decisions":11444,"action_counts":[3510,1881,6053]}
```

Une ligne de JSON et le code de sortie 0 signifient que chaque décision a été reproduite. `action_counts` vous dit aussi ce que fait l'agent : une action proche de zéro est une action qu'il n'utilise presque pas. En cas de discordance, la commande affiche la raison et aucun JSON : enregistrez de nouveau l'évaluation avec la politique actuelle.

Ajoutez `--expected-episodes N`, avec le nombre positif d'épisodes que vous comptiez enregistrer. Par exemple, utilisez `--expected-episodes 64` pour 32 graines enregistrées deux fois. Sans ce nombre, un fichier qui ne contient que des premiers épisodes complets est accepté lui aussi. `eval --replay --xray` enregistre la suite entière. `timeline --episodes E --xray` peut n'enregistrer que ses E premiers épisodes.

La commande lit le fichier une ligne à la fois. Les identifiants d'épisode et les numéros de pas doivent commencer à zéro et avancer sans trou. Chaque épisode doit se terminer par une ligne terminale dont le code de fin correspond à la dernière décision. Utilisez des traces vérifiées de réseaux sans mémoire (feed-forward), sans embedding ni bloc de composant natif. Aucune bibliothèque d'observateurs n'est nécessaire. Les lignes non finies, les en-têtes discordants, les décisions incohérentes et les épisodes incomplets font échouer la commande avant l'affichage de tout JSON.

- **Un seul agent** : il faut une seule action catégorielle, toujours active et sans masque. L'audit vérifie l'action et les logits, et donne `action_counts` dans l'ordre des catégories.
- **MAPPO** : il faut que les entrées du critique centralisé aient été enregistrées. Chaque pas de décision rejoue toutes les places ensemble, à partir des observations et des indicateurs de disponibilité (0 ou 1) enregistrés. L'audit compare les actions, les paramètres des distributions et les entrées du critique bit pour bit, y compris pour les places inactives. Un agent qui s'en va peut conserver une entrée du critique. Chaque élément de `agent_decisions` compte les décisions disponibles d'une place, numérotée à partir de zéro, **additionnées sur tous les épisodes**. Une place disponible compte une fois par pas, même quand une tête d'action est inactive. Les lignes terminales ne comptent jamais. La somme des éléments vaut `decisions`, qui doit être positif. Les numéros de place n'établissent pas d'identité durable d'un épisode à l'autre.

  Si l'enregistrement contient des valeurs, l'audit cherche `training.ppokit` à côté de la politique, puis la dernière sauvegarde du projet si ce fichier est absent. Il en contrôle l'identité de la tâche et du réseau, la mise à jour, la graine et les paramètres de l'acteur. Avec une sauvegarde qui correspond, l'audit compare la valeur de chaque place bit pour bit, en unités de retour, y compris pour les agents partis et pour la valeur d'amorçage à la troncature. Une terminaison exige des valeurs finales nulles. Une discordance fait échouer l'audit. Le rapport MAPPO met `critic_values_checked` à `true` en cas de succès. Si les valeurs ont été omises, ou si la sauvegarde est absente, illisible ou incompatible, les autres vérifications ont quand même lieu et cet indicateur vaut `false`, avec le code de sortie 0. Dans un script ou en intégration continue, ajoutez `--require-critic-values` : la commande échoue alors si les valeurs n'ont pas été vérifiées. Elle échoue toujours pour un agent seul, dont le critique n'est pas audité.

Le JSON donne aussi `records` (lignes terminales comprises), `episodes`, `decisions`, `update`, `policy_sha256`, `xray_sha256` et `task_contract`. Un contrat vide signifie que le projet ne déclare aucune identité d'environnement. La concordance avec l'acteur confirme ses décisions sur ces entrées. Elle ne peut pas authentifier leur origine, établir un niveau d'expertise, confirmer les récompenses, ni relier le fichier X-ray à un enregistrement du monde. Conservez le rapport avec les métadonnées de l'évaluation. La commande n'écrit aucun fichier dans le projet.

## xray-shift

À quel point une décision dépendait-elle d'une seule entrée ? Cette commande sert à vérifier que l'agent réagit à ce qui compte : irait-il encore à gauche si la raquette était un peu plus à droite ? Enregistrez d'abord l'évaluation avec `--replay --xray`, comme pour [`xray-audit`](#xray-audit), et donnez le fichier exact de l'acteur utilisé pour l'enregistrement. Les deux chemins de fichiers partent du dossier du projet, sauf s'ils sont absolus.

```sh
ppokit-run xray-shift --project . --policy checkpoints/policy.ppokit --xray-file checkpoints/evaluation_mypong_validation.xray --record 0 --coordinate 4 --delta 0.1 --lower -1 --upper 1
```

```
{"policy_sha256":"634694fc...","record":0,"episode":0,"step":0,"coordinate":4,"delta":0.1,"lower":-1.0,"upper":1.0,
 "original":{"input":0.0,"action":0,"probabilities":[0.936,0.036,0.029]},
 "shifted":{"input":0.1,"action":0,"probabilities":[0.951,0.030,0.019]}}
```

(Sortie abrégée.) La première action passe de 94 % à 95 % : à cet instant, la position de la raquette ne compte presque pas. Essayez une autre ligne ou un décalage plus grand pour trouver où le choix change.

Cet exemple sur Pong déplace de 0.1 la position observée de la raquette, sans toucher aux entrées de la balle. Choisissez une entrée continue et donnez sa plage valide, en unités d'observation. Le schéma de la tâche ne suffit pas à déterminer si un nombre est continu. Les deux valeurs doivent se trouver à l'intérieur des bornes, bornes comprises, et différer à la précision d'un float. Les numéros de ligne et de coordonnée commencent à zéro. Les lignes terminales comptent dans la numérotation des lignes et ne peuvent pas être choisies. La coordonnée désigne une position dans l'observation mise à plat.

Dans le Viewer, mettez en pause avec **Espace** et ouvrez **X**. Pour une décision catégorielle vérifiée d'un agent seul, avec une mise à jour et une empreinte de politique enregistrées, repérez **record** dans le titre et un numéro entre crochets à côté de l'observation, par exemple `[4] paddle_x`. Utilisez directement ces deux numéros. Le numéro d'épisode affiché dans le Viewer commence à un, alors que le JSON porte l'identifiant brut de l'épisode. Ces numéros servent à situer les données. La commande vérifie séparément que le graphe et la tâche conviennent.

La sortie standard est un seul objet JSON. Comparez `original` et `shifted` : l'entrée, le numéro de l'action déterministe et les probabilités, dans l'ordre des catégories. La distribution peut bouger sans que l'action choisie change. La commande mesure une réponse locale de l'acteur. Elle ne simule pas l'état suivant et ne prévoit pas de récompense.

La commande compare un en-tête X-ray vérifié à la tâche, à la mise à jour et au SHA-256 de la politique, puis reproduit exactement l'action et les logits de la ligne choisie. Elle lit directement cette ligne. Elle ne valide pas la chronologie des autres lignes et ne compare pas l'enregistrement du monde associé. Aucun fichier du projet n'est écrit. Les bibliothèques d'observateurs sont inutiles. Les graphes pris en charge sont ceux d'un agent seul, sans mémoire, avec une seule action catégorielle toujours active et sans masque, sans bloc de composant natif et sans embedding. Un élément d'un ensemble ne peut pas être l'entrée modifiée.

### Essayer un décalage dans le Viewer

Le plus simple est de passer par Studio : **Training → Time machine → Try another input...** remplit à votre place les options ci-dessous.

Ouvrez un enregistrement et le fichier X-ray qui lui correspond. Dans le dossier du projet `mypong`, après avoir évalué `mypong_validation` avec `--replay --xray`, lancez

```sh
ppokit-viewer --view mypong_visualiser --replay checkpoints/evaluation_mypong_validation.ppkr --shift-project . --shift-policy checkpoints/policy.ppokit --coordinate 4 --delta 0.1 --lower -1 --upper 1
```

L'enregistrement démarre en pause, panneau X-ray ouvert. Appuyez sur **F7** pour retirer un cran ou sur **F8** pour en ajouter un. Les crans répétés se comptent à partir de l'entrée d'origine. Utilisez un cran positif et des bornes valides, dans les mêmes unités que l'enregistrement. L'exemple modifie la position de la raquette. Lisez chaque ligne de la valeur enregistrée vers la valeur décalée. Le vert marque le choix décalé dans la comparaison. La distribution et les courbes situées en dessous décrivent toujours l'enregistrement.

**R** efface la comparaison. Passer à une autre image, reprendre la lecture ou masquer le panneau l'efface aussi. Un seul calcul s'exécute à la fois. Pendant ce calcul, les autres appuis sur les touches de cran sont ignorés. Un calcul abandonné peut se terminer en arrière-plan, et la fermeture du Viewer l'attend. Si le panneau signale un décalage indisponible, la console en donne la raison.

Utilisez un fichier de politique inchangé. Les chemins de politique relatifs partent du projet indiqué pour le décalage. Le Viewer compare le nombre d'images et les numéros d'épisode et de pas à ceux du fichier X-ray. Des numéros qui concordent ne suffisent pas à établir que les deux fichiers viennent de la même évaluation. Gardez ensemble l'enregistrement et son fichier X-ray. Les restrictions de `xray-shift` sur la politique, le graphe et la coordonnée s'appliquent aussi. Pour une lecture ordinaire, retirez les six options de décalage.

## play

```
ppokit-run play --project DIR [--episodes N] [--best [--suite NAME] | --model ROLE | --policy FILE]
                [--realtime [--step-seconds S]] [--curriculum-stage NAME] [--teacher]
```

Joue N épisodes (5 par défaut) avec la politique déterministe, ou avec le professeur du projet (`--teacher`). `--realtime` attend `--step-seconds` (0.02 par défaut) entre deux pas, pour qu'un Viewer en direct puisse suivre.

```sh
ppokit-run play --project . --episodes 3
```

```
...
Policy a696227c2279aa9935a732723318b406c5cb8af90f2ca5ae33ffa7b734b53b8e, context best.
episode 1: return 5, 375 steps, terminated
episode 2: return 5, 338 steps, terminated
episode 3: return 5, 376 steps, terminated
mean return over 3 episodes: 5
```

`--best` sans BEST échoue : `ppokit-run: no BEST policy yet in ./checkpoints/best` (suivi de `for suite 'NAME'` quand il s'agit du BEST d'une suite précise). Un projet a un BEST dès qu'une suite dotée d'une section `"best"` a été réussie. Avec `--suite NAME`, une suite qui n'a pas son propre BEST joue l'unique BEST du projet, comme le fait [`eval`](#eval).

## demonstrate

```
ppokit-run demonstrate --project DIR [--episodes N] [--seed S] [--name NAME] [--best | --model ROLE | --policy FILE] [--reward-weights FILE]
```

Fait jouer le professeur du projet et enregistre ses décisions dans `demonstrations/teacher.csv`. Avec `--best`, `--model` ou `--policy`, le professeur est un agent entraîné. Le professeur est `void Teacher(float* action)` dans la classe C++ de l'environnement, ou `def teacher(game, observation)` dans un jeu en Python : il donne la commande pour l'état présent. Le tutoriel correspondant est [Imiter un régulateur, puis le dépasser](../tutorials/copy-a-controller.md).

```sh
ppokit-run demonstrate --project . --episodes 100
```

```
Teacher of tanks_environment.so
Recorded 100 episodes, mean return -24.5318: ./demonstrations/teacher.csv
  teacher.csv: 100 episodes, 13200 decisions
```

`eval --teacher` note le professeur sur une suite, et `train` le fait de lui-même avant de le copier.

## demonstrations

`ppokit-run demonstrations --project DIR` vérifie chaque fichier `.csv` du dossier `demonstrations/`, y compris les vôtres, et donne la ligne d'une erreur. La commande affiche la plus petite et la plus grande valeur de chaque colonne : une colonne qui sort du lot est souvent à la mauvaise échelle. Les colonnes sont décrites dans [Fichiers du projet](project-files.md#imitation-et-amélioration).

## improve

```
ppokit-run improve --project DIR [--algorithm sac|ppo] [--settings FILE] [--best | --policy FILE] [--reward-weights FILE]
```

Prépare un entraînement qui continue à partir du BEST d'une copie, ou du fichier donné à `--policy`. La commande n'entraîne rien : elle conserve les réglages de la copie dans `demonstrations/copy.training.json` et écrit les nouveaux dans `training.json`. Ensuite :

```sh
ppokit-run train --project . --fresh
```

La commande choisit SAC quand le critique de `network.json` lit l'action, PPO sinon ; `--algorithm` tranche. Les réglages sont ceux de `--settings`, sinon ceux que Studio a gardés pour cet algorithme, sinon les réglages par défaut. Quand le projet ne peut pas être entraîné de cette façon, rien n'est écrit et la raison est donnée.

## timeline

```
ppokit-run timeline --project DIR [--suite NAME] [--episodes E] [--xray]
```

Demande un historique (`train --history-every N`). Pour chaque instantané, la commande joue la suite entière avec cette politique, dans le contexte enregistré avec elle, garde les E premiers épisodes (1 par défaut) dans un enregistrement et écrit `checkpoints/timeline/<suite>/timeline.json` (`ppokit.timeline/1`). Elle refuse de démarrer tant qu'un entraînement retient le projet.

`timeline.json` note à partir de quoi la chronologie a été jouée : `suite_sha256` (la suite telle qu'elle a été jouée), `task_contract`, et le `policy_sha256` de chaque instantané. Une reconstruction est publiée d'un bloc : les enregistrements, les fichiers X-ray et `timeline.json` sont créés dans `checkpoints/timeline/.stage-<suite>/`, puis prennent d'un coup la place de l'ancien dossier. Une construction qui échoue ou qui est arrêtée (Stop dans Studio, Ctrl+C) laisse l'ancienne chronologie telle quelle, enregistrements compris ; la construction suivante supprime ce qu'elle a laissé. Une construction arrêtée entre les deux renommages de cette dernière opération a une nouvelle chronologie complète : la construction suivante commence par la mettre en place. Sous Windows, un fichier ouvert peut empêcher le remplacement du dossier ; l'ancienne chronologie est alors conservée.

Fermez puis rouvrez le Viewer après avoir reconstruit une chronologie. Le Viewer charge les enregistrements à l'ouverture, mais lit le fichier X-ray d'un enregistrement au moment où vous passez à celui-ci. Si la chronologie a été remplacée entre-temps, vous pouvez voir un ancien enregistrement avec un nouveau fichier X-ray. Pour une analyse, gardez une copie stable du dossier `checkpoints/timeline/<suite>/` complet et ouvrez cette copie.

```sh
ppokit-run timeline --xray --project . --suite mypong_validation
```

```
Timeline of 'mypong_validation': 16 snapshots, 32 episodes each.
X-ray of 109 records (verified): ./checkpoints/timeline/.stage-mypong_validation/00000000.xray
update 0: mean return -0.625, not passed
...
update 150: mean return 5, passed
Timeline: ./checkpoints/timeline/mypong_validation/timeline.json
```

Un instantané ne contient que la politique. Une valeur du critique est disponible quand la sauvegarde d'entraînement correspond à cet instantané et que son critique peut être relu. Le lanceur résume les valeurs manquantes une fois par raison. `timeline` et `eval` acceptent tous deux `--xray` avant ou après `--project`. Seul `eval` exige aussi `--replay`.

## transfer

```
ppokit-run transfer --project DIR --from FILE
```

Une sauvegarde entraînée avec un autre contrat d'environnement (`"contract"` dans `task.json`, par exemple un autre avion) est refusée par train, eval et play. `transfer` en fait volontairement le point de départ de ce projet : la sauvegarde d'entraînement (ou la politique, pour un fichier de politique) est copiée sous le contrat de ce projet, tenseurs inchangés, puis chargée pour vérifier qu'elle convient. Rien n'est écrasé.

```sh
ppokit-run transfer --project tr/mypong --from agents/mypong/checkpoints/latest.ppokit
```

```
Transferred /home/me/agents/mypong/checkpoints/latest.ppokit (training, update 150, environment '') to tr/mypong/checkpoints/latest.ppokit for the environment ''.
```

La deuxième fois : `ppokit-run: nothing is overwritten: transfer destination is already in use: tr/mypong/checkpoints/latest.ppokit`.

## check

```
ppokit-run check --project DIR
```

Joue quelques parties avec des actions au hasard, sur une copie temporaire, et dit ce qui semble anormal dans le jeu. Lancez cette commande avant le premier entraînement et après chaque modification des observations ou des récompenses. Dans Studio : **Environment → Check environment**.

```
Check: vz  Never changed. Check where the game updates it.
Check: OnTarget  Never received. Check when the game gives it.
```

La commande essaie aussi chaque action et joue deux fois le même tirage. `No problem found` signifie que rien n'a semblé anormal. Les lignes `Check:` sont des indices, avec le code de sortie 0. Une ligne `Problem:` est une faute, par exemple une valeur qui n'est pas un nombre fini, avec le code de sortie 1. Ni les unes ni les autres n'empêchent un entraînement. [Déboguer votre IA](../tutorials/debug-your-ai.md) l'utilise sur un projet qui contient trois erreurs. Disponible depuis la version 2.8.

## rewards

```
ppokit-run rewards --project DIR | --journal FILE [--last N]
ppokit-run rewards --project DIR --probe
```

Lit le journal (`checkpoints/metrics.jsonl`) et décrit chaque canal de récompense sur les N dernières mises à jour (toutes par défaut) : part du signal, pas actifs, somme par épisode, somme actualisée, corrélation avec le retour, puis verdicts.

```sh
ppokit-run rewards --project . --last 20
```

```
Updates 131-150: 10240 steps, 34 episodes
  channel                 weight   step mean      |step|   share    active     episode  discounted     corr
  Hit                          1     0.01289     0.01289     92%      1.3%       3.941       1.133    0.412
  Miss                         1   -0.001074    0.001074    7.7%      0.1%     -0.3235     -0.1017    0.235
  Hit (dominant): Dominant: 92% of the reward. The other channels hardly matter next to it; check their weights.
```

Les verdicts et leurs seuils : [Stabiliser l'entraînement](../guides/training-stability.md#lanalyseur-de-récompenses-ppokit-run-rewards).

### Avant tout entraînement

```
ppokit-run rewards --project DIR --probe
```

Joue l'environnement au hasard, pendant deux secondes au plus, et affiche une ligne de JSON : pour chaque récompense, les points qu'elle a donnés, sans son poids, le nombre de pas et d'épisodes qui les ont donnés, le nombre de ces pas qui ont terminé l'épisode de l'agent, puis l'épisode le plus long. La page Task de Studio en tire ses [estimations](studio.md#ce-que-vaut-chaque-récompense). L'environnement est créé ; aucun réseau ni aucune sauvegarde n'est nécessaire, et rien n'est écrit dans le projet.

## compare

```
ppokit-run compare --project A --project B [--suite NAME]
ppokit-run compare --project A --project B --suite NAME --html > comparison.html
```

Un changement a-t-il aidé cet entraînement ? Entraînez le projet et une copie modifiée pendant le même nombre de mises à jour, évaluez les deux sur la même suite, puis comparez. La marche à suivre complète : [Changer une seule chose et comparer](../guides/why-not-learning.md#4-changer-une-seule-chose-et-comparer). Ouvrez `comparison.html` dans un navigateur, ou utilisez **Training → Progress → Compare** dans Studio. A est le premier projet :

```
Comparable observations. Learning advantage undetermined.
Updates 146-150, observed return per episode: A 4.5 / B 3.
Return seed by seed: B higher on 0 of 8 evaluation seeds, A higher on 8, equal on 0. Median difference B - A -3.875.
success.rate A 1.0 / B 0.25
```

« Undetermined » est voulu : un seul entraînement par réglage ne permet pas de distinguer l'effet du réglage de celui du hasard. Étape suivante : un [`sweep` avec une `reference`](#la-différence-dépasse-t-elle-le-hasard).

Lit les journaux de deux projets sans charger leurs bibliothèques. La sortie standard est du JSON (`ppokit.compare/1`, mises à jour alignées, null pour les trous, messages et comparabilité) ou le rapport HTML autonome de B, avec la partie Compare runs. Utilisez une destination neuve. Le retour, l'entropie, le KL approximatif et la variance expliquée sont donnés par mise à jour. Les mesures de tâche communes sont les évaluations du journal, regroupées par suite. Les courbes en dehors de la fenêtre vérifiée ne sont que descriptives. Un ordre mal formé supprime les superpositions.

Le retour observé regroupe les épisodes terminés des cinq dernières mises à jour. Il faut la même tâche, la même étape, le même nombre de pas par mise à jour et les mêmes poids de récompense effectifs, des échantillons complets et des journaux consécutifs. Pour des observations comparables, lancez aussi `eval --model LATEST --suite NAME` dans les deux projets. Les vérifications portent notamment sur l'empreinte de la suite, les graines dans l'ordre, les répétitions, les lignes d'épisodes, le contexte, l'étape et les poids. Une preuve manquante (y compris un rapport plus ancien ou une étape de curriculum non enregistrée) donne **Not comparable**, avec une raison. Les résumés intégrés sont recalculés. Les agrégats de la tâche sont les valeurs rapportées.

Deux entraînements terminés à des mises à jour différentes sont lus sur les cinq dernières mises à jour qu'ils ont en commun, par exemple 376-380 pour des entraînements terminés à 380 et à 850. Cela ne décrit que l'entraînement. `eval` mesure la fin de chaque entraînement, donc le verdict reste **Not comparable**. Entraînez les deux avec le même `--until-update` pour les apparier.

Avec une suite, le retour est aussi comparé graine par graine : le nombre de graines d'évaluation où B est plus haut, et la différence médiane. Cela mesure ces deux politiques, pas les réglages qui les ont entraînées.

Les journaux ne peuvent pas authentifier la provenance d'une sauvegarde. Gardez ensemble les fichiers de chaque entraînement. Une seule paire de graines d'entraînement ne prouve rien sur l'apprentissage. Recommencez sur des graines d'entraînement appariées et indépendantes, avec des budgets égaux et des évaluations sur des graines mises de côté. Un score observé plus élevé peut n'être que du bruit.

## Learning assistant

Votre agent ne progresse plus et vous cherchez une première piste ? Lisez le Learning assistant dans le [rapport](#report) ou dans Studio (**Training → Progress → Learning**). Il ne modifie jamais un réglage. Sur un entraînement bloqué à 15 % d'atterrissages réussis, il dit :

```
1. Narrow action distribution may limit exploration. Mean update return 386-390 = -4.19979, 396-400 = -4.06623.
Suite validation failed stopped.rate >= 0.92 at 6 evaluations in a row, updates 350-400, with no clear change
(mean of the first half 0.15, of the second 0.15). Entropy -2.4277 nats over updates 1-5, -4.05668 nats over
updates 396-400. A run that succeeds narrows too. Test: restart from the same checkpoint with a higher entropy
coefficient or minimum deviation, on paired seeds. No gain on held-out seeds weakens this lead.
```

Chaque piste donne ce qui a été observé, puis le test qui la confirmerait. Un schéma n'est pas une preuve : faites le test ([comment faire](../guides/why-not-learning.md#4-changer-une-seule-chose-et-comparer)) avant de garder un changement. « Cannot judge this run yet » dit ce qui manque, souvent un entraînement plus long. « No known problem pattern » signifie qu'aucun des schémas ci-dessous n'a été trouvé, pas que l'entraînement est bon. La suite de cette section donne les règles exactes.

Les 15 dernières mises à jour doivent être consécutives, avec des poids inchangés et des épisodes terminés du début à la fin. L'assistant compare les cinq premières et les cinq dernières. Une baisse doit dépasser les limites de bruit et de nombre d'épisodes des verdicts de santé, et aussi faire baisser la moyenne des épisodes regroupés. L'ordre ci-dessous est un ordre de tri par type d'indice, pas une estimation de probabilité.

- Un seul changement d'étape nommé entre les deux fenêtres fait de la difficulté du curriculum une question à part, à trancher par un test apparié. Les scores d'étapes différentes n'ont pas forcément la même échelle.
- Sinon, il cherche une baisse accompagnée d'une variance expliquée moyenne récente négative et d'une sonde récente du critique où plus de la moitié des sorties tanh/sigmoïde mesurées sont proches de la saturation. Des sondes contradictoires invalident l'observation.
- Il cherche une baisse où les cinq valeurs de KL dépassent le double de la cible explicite, où les parts d'échantillons écrêtés dépassent 30 % et où le taux effectif de l'acteur, positif, reste le même du début à la fin.
- Il cherche une entropie qui tombe d'au moins 0,1 à 0–0,01 nat sur l'ensemble des fenêtres, avec des retours en baisse ou deux retours regroupés nuls, et un avertissement Learning. La dispersion connue d'une action gaussienne est laissée de côté. L'absence de données sur le type d'action et les restrictions d'action peuvent fausser cette vérification. Sur un plateau, c'est la liste suivante qui s'applique.
- Il cherche des retours nuls avec au moins 100 pas par mise à jour et une somme des parts des canaux actifs d'au plus 1 % à chaque mise à jour. Les journaux plus anciens, sans échantillons d'activité, ne permettent pas d'étayer cette hypothèse.

**Plateaux.** Un retour d'entraînement plat peut simplement être celui d'un entraînement terminé. L'assistant ne parle de plateau que si une suite inscrite au journal le confirme. Dans l'étape et avec les poids actuels, ses 6 dernières évaluations ou plus, sur au moins 30 mises à jour, doivent toutes avoir échoué au même seuil, sans changement net entre la première et la seconde moitié (à moins de deux erreurs types, ou de 5 % de la distance au seuil ; avec un nombre impair, celle du milieu est laissée de côté). Une dernière valeur très en dehors de la première moitié, en mieux ou en pire, exclut un plateau.

L'évaluation la plus récente doit être à jour. Le journal ne nomme pas l'étape d'une évaluation : une évaluation jouée juste après une promotion, à la toute dernière mise à jour, compte donc pour l'ancienne étape. Sans une telle suite (utilisez `--evaluate-every`), ou quand les rappels changent sans cesse l'étape, aucun plateau n'est signalé. Chaque piste cite le seuil. La vérification du KL, de l'écrêtage et du taux décrite plus haut s'applique alors aussi, avec :

- une variance expliquée d'au plus 0,01 à chacune des 15 mises à jour. Une valeur exactement nulle est ignorée : elle signifie que les cibles ne varient pas ;
- une distribution d'actions étroite par rapport aux cinq premières mises à jour du journal : un écart moyen des actions divisé par deux (équipes), sinon une entropie négative plus basse d'au moins 1 nat, ou une entropie des catégories tombée de 0,1 ou plus à 0-0,01. L'entropie s'additionne sur les dimensions de l'action : 1 nat pèse donc moins quand elles sont nombreuses. Les entraînements réussis se resserrent aussi ;
- un KL inférieur à 5 % de la cible explicite et une part d'échantillons écrêtés inférieure à 1 % à chacune des 15 mises à jour, avec un taux de l'acteur positif ;
- un signal de récompense rare, avec un retour différent de zéro. Un canal qui verse le même montant à chaque pas, quand c'est une pénalité, est exclu de la borne de 1 % et nommé.

Sur le journal du projet lui-même, l'assistant de la page HTML lance aussi l'[audit X-ray](#xray-audit) sur les enregistrements d'évaluation disponibles. Il affiche le premier fichier, par ordre de nom, qui réussit l'audit et qui correspond à LATEST, à la mise à jour, à l'empreinte de politique rapportée et au nombre d'épisodes. Le HTML de comparaison limite cet audit à la suite sélectionnée. Sans enregistrement à auditer, il donne la commande qui en enregistre un, avec le dossier et une suite du projet. Cela peut prendre du temps. Un journal seul ne donne lieu à aucun audit de projet. Un audit décrit des décisions enregistrées, jamais la cause du résultat d'un entraînement.

## report

```
ppokit-run report (--project DIR [--journal FILE] | --journal FILE) [--output FILE.html]
```

Écrit une seule page HTML autonome (aucun accès à Internet n'est nécessaire) : les totaux, le verdict, les fiches de santé, les questions PPO, chaque courbe avec sa signification, les canaux de récompense. Une section facultative « Investigating a return drop » rapproche un retour en baisse d'une variance expliquée moyenne négative sur les cinq dernières mises à jour et des remarques de Studio sur la dernière sonde du critique prise pendant ces cinq mises à jour. Le titre indique la mise à jour réelle de la sonde. Par exemple, un entraînement qui se termine à la mise à jour 23 peut utiliser une sonde de la mise à jour 20. Cette section demande 15 mises à jour consécutives avec des épisodes terminés dans une même étape, des poids de récompense inchangés et les cinq mesures d'ajustement récentes. Des éléments manquants ou incomplets peuvent masquer la section. Une seule sonde ne peut pas expliquer une baisse ni établir que l'entraînement a échoué. Comparez les canaux de récompense et les sondes voisines.

Sortie par défaut : `report.html`, à côté du journal. La commande affiche le chemin :

```
./checkpoints/report.html
```

## sweep

```
ppokit-run sweep --project DIR --spec FILE [--parallel N] [--resume] [--computers]
```

Entraîne une **copie** du projet pour chaque combinaison réglages × poids × graines, évalue chaque copie sur une suite et classe les configurations. Les réglages du projet ne sont jamais modifiés (voir [Copies d'un projet](#copies-dun-projet), que `tune` partage). Pour essayer une valeur d'un réglage sans écrire de fichier, utilisez **Training → Settings → Try a change...** dans Studio. Le fichier de description (`ppokit.sweep/1`) :

```json
{
  "schema": "ppokit.sweep/1",
  "updates": 100,
  "seeds": [1, 2],
  "suite": "mypong_validation",
  "settings": [
    { "name": "base" },
    { "name": "fast", "ppo": { "actor_learning_rate": 0.0009, "critic_learning_rate": 0.003 } }
  ]
}
```

```
Sweep: 4 runs (2 settings x 1 weight sets x 2 seeds), 4 to run, 2 at once, 100 updates each, into /home/me/lr.sweep.sweep.
  start base__base__seed1
...
Ranked by success.rate (higher is better; fewer failed seeds first; ties: higher mean return) on suite 'mypong_validation' (mean over the evaluated seeds; no configuration is promoted):
  rank settings             weights          seeds failed      mean    median       std       min       max      steps/s
...
```

Clés : `updates` (obligatoire), `seeds` (obligatoire, de 0 à 4294967295, chacune une seule fois), `suite` (obligatoire), `settings` (liste de `{"name", "ppo": {...}}`), `weights` (liste de `{"name", "rewards": {"Channel": weight}}`), `rank_by` (une mesure que la suite rapporte, intégrée ou propre à la tâche, comme `success.rate` ; par défaut : l'objectif propre à la suite, son premier critère `"best"`, sinon son premier seuil, sinon `mean_return` ; ou `first_pass_update`, [la vitesse d'apprentissage](#apprend-il-plus-vite)), `threads` (par essai, 1 par défaut), `output` (relatif au fichier de description ; par défaut `<spec name>.sweep` ; en dehors du projet, ou dans son dossier des sauvegardes), `reference` (compare les autres configurations à l'une d'elles, voir plus bas). Une clé inconnue est refusée. Une sortie existante qui contient des essais est refusée, sauf avec `--resume`, qui ne lance que les essais inachevés (un démarrage refusé ne laisse que le fichier de verrou, donc le démarrage suivant n'est pas refusé à cause de lui). Résultats : `summary.json`, `summary.txt`, et un dossier par essai avec `result.json` et `run.log`.

Le projet est copié une seule fois, avant le premier essai, dans `base/`, dans la sortie : chaque essai copie cet instantané. Modifier ou recompiler le projet pendant le balayage ne change donc aucun de ses essais (`--resume` garde l'instantané dont viennent les essais terminés). Un balayage retient son dossier de sortie tant qu'il tourne : un second balayage vers la même sortie est refusé avec « another search or sweep is running on ... ». Le verrou est celui du système d'exploitation. Il est libéré à la fin du processus, même si celui-ci plante ou est tué : il n'y a donc jamais rien à nettoyer. Son fichier vide `.ppokit-writer.lock` reste dans le dossier. Un dossier qui ne peut pas être verrouillé du tout (pas le droit d'y écrire, un disque en lecture seule) est refusé avec « cannot lock ... » et la raison donnée par le système.

Classement : d'abord le plus petit nombre de graines en échec, puis la moyenne de `rank_by` sur les graines évaluées, dans le sens que la suite préfère pour cette mesure : le `"prefer"` de son critère `"best"` sur cette mesure, sinon le sens de son seuil sur cette mesure (`>=` : plus haut, `<=` : plus bas), sinon plus haut est meilleur. Un critère ou un seuil sur une autre mesure n'y change rien (`tune` classe de la même façon). En cas d'égalité, le retour moyen le plus élevé l'emporte, puis l'ordre du fichier de description. Une graine est en échec quand son essai ne donne aucun score : la copie n'a pas pu être faite, l'entraînement s'est arrêté sur une erreur (un plantage, une divergence), l'entraînement s'est terminé avant `updates` sans erreur et sans finir son curriculum (le `max_seconds` de l'essai ou d'une étape est écoulé), ou l'évaluation n'a rien rapporté. Pour un entraînement terminé sans erreur, `result.json` donne dans `"updates"` la mise à jour atteinte (lue dans la génération publiée par l'entraînement, quel que soit le format dans lequel sa bibliothèque de réseau garde ses sauvegardes). Un essai arrêté prématurément par une limite de temps n'est pas évalué : `summary.json` compte ces essais dans `"stopped_early"`, par configuration, et `summary.txt` les nomme sous le tableau. Un essai dont le curriculum s'est terminé avant `updates` (sa dernière étape a obtenu sa promotion) a réussi : il est évalué là où il s'est arrêté et classé comme n'importe quel essai. `result.json` donne `"curriculum_completed": true`, `summary.json` compte ces essais dans `"curriculum_completed"`, et `summary.txt` les nomme sous le tableau. Une graine en échec pénalise sa configuration : une configuration dont les mauvaises graines ont échoué n'est jamais classée au-dessus d'une configuration qui a évalué toutes ses graines, aussi bonnes que soient les graines qui ont abouti. `summary.json` donne `"evaluated"` et `"failed"` par configuration, `summary.txt` les colonnes `seeds` (évaluées) et `failed`. `success_rate` est la part des épisodes qui se sont *terminés* : tous les épisodes de Pong se terminent, classez donc Pong selon `success.rate`. Une variante `weights` entraîne ses copies avec `train --reward-weights` : les poids sont compilés dans la bibliothèque d'environnement, que les copies partagent.

### La différence dépasse-t-elle le hasard ?

Le classement seul ne le dit pas. Nommez une référence dans le fichier de description : toutes les autres configurations lui sont alors comparées, sur les mêmes graines d'entraînement :

```json
{
  "schema": "ppokit.sweep/1",
  "updates": 200,
  "seeds": [1, 2, 3, 4, 5, 6, 7, 8],
  "suite": "mypong_validation",
  "rank_by": "mean_return",
  "settings": [
    { "name": "base" },
    { "name": "kl", "ppo": { "learning_rate_schedule": "kl_adaptive", "target_kl": 0.01 } }
  ],
  "reference": { "settings": "base" }
}
```

Ce fichier demande si le taux d'apprentissage adaptatif vaut la peine sur le modèle de projet Pong. La réponse suit le tableau :

```
Against base / base, training seed by training seed (a failed seed is worse than any score):
  kl / base: worse (better on 2, worse on 6, equal on 0; median difference -2.469; p 0.0391)
  Two-sided exact signed-rank test, risk 5 %. "no difference shown" does not mean equal.
```

Gardez donc ici la valeur par défaut : `kl` a fait moins bien, et les graines s'accordent assez pour le dire. `p` est la probabilité de voir les graines pencher autant si les deux réglages se valaient : 0.0391 correspond à environ une fois sur 26.

Dans `"reference"`, `"weights"` nomme de la même façon le jeu de poids. L'un ou l'autre peut être omis quand le balayage n'en a qu'un de ce type.

| Verdict | Signification |
|---|---|
| better, worse | les graines penchent d'un côté plus que le hasard ne l'explique (p corrigé inférieur à 5 %) |
| no difference shown | ces graines ne permettent pas de trancher. Cela ne veut pas dire que les réglages se valent |
| not compared | un essai ne s'est pas terminé comme prévu (tué, arrêté prématurément, refusé au démarrage, erreur d'évaluation). Lisez son `run.log`, supprimez la cause et son `result.json`, puis utilisez `--resume` |

Le test est le test exact des rangs signés de Wilcoxon (1945), bilatéral, sur les différences de `rank_by`, avec la correction de Holm (1979) quand plusieurs configurations sont comparées. Un entraînement qui a échoué de lui-même (une divergence) est pire que n'importe quel score, et deux échecs sont à égalité. La différence médiane n'utilise que les graines que les deux ont évaluées. Les graines de même score ne comptent pas.

- **Prévoyez au moins 6 graines**, 7 pour comparer deux configurations à la référence : avec moins, même un accord parfait peut être dû au hasard. Le balayage le dit avant de commencer. Les petits gains en demandent beaucoup plus.
- Choisissez les graines, le budget et `rank_by` avant de regarder les résultats. Ajouter des graines jusqu'à ce que le verdict change rend probables les résultats dus au hasard.
- Un verdict vaut pour ce projet, ce budget et cette suite. Confirmez un gagnant sur de nouvelles graines d'entraînement et sur une suite de confirmation avant de le garder.
- La graine d'un essai est le `seed` de son `training.json`. Un environnement qui tire sa propre graine ajoute du bruit à chaque paire.

Quand aucun essai n'a pu être évalué, le balayage le dit, nomme le dossier des fichiers `run.log` à lire et se termine avec le code 1.

Avec `--resume`, un essai terminé qui a été fait avec d'autres `updates`, une autre `suite` ou d'autres valeurs est refusé, tout comme le passage d'un score à [`first_pass_update`](#apprend-il-plus-vite). Les résultats écrits avant cette option ne les notent pas : le balayage le signale alors.

`summary.json` garde les chiffres dans `"reference"` (facultatif, absent sans la clé).

### Apprend-il plus vite ?

Deux réglages peuvent finir avec le même score alors que l'un y arrive bien plus tôt. Pour comparer la vitesse, écrivez `"rank_by": "first_pass_update"` : le score d'un essai est la mise à jour à laquelle la suite atteint ses seuils pour la première fois pendant l'entraînement, et plus bas est meilleur. Dans le tableau, un essai qui ne réussit jamais compte pour une mise à jour de plus que le budget, et le résumé dit combien il y en a eu. Dans la comparaison avec une référence, il est pire que n'importe quel essai réussi, comme un entraînement en échec. La différence médiane n'utilise que les graines où les deux ont réussi.

Sur le modèle de projet Pong, avec 200 mises à jour, 8 graines et un taux d'apprentissage trois fois plus petit (`slow`) :

```
  base / base: 3 runs never passed within 200 updates: counted as 201
  slow / base: 8 runs never passed within 200 updates: counted as 201
...
  slow / base: no difference shown (better on 0, worse on 5, equal on 3; p 0.0625): it takes at least 6 seeds that differ
```

Ici, le budget est trop court : quand aucun des deux essais d'une graine ne réussit, cette graine ne dit rien. Donnez plus de mises à jour.

La suite a besoin de seuils et de `"during_training": { "every_updates": 10 }`, comme la suite de validation des modèles de projet. Cet intervalle est aussi la précision : avec 10, un gain de 5 mises à jour ne se voit pas. Prenez un budget assez long pour que la plupart des essais de la référence réussissent. Dans Studio : **Training → Settings → Try a change...**, puis **Compare: how soon it passes**.

Cela ne fonctionne pas encore avec un curriculum : pendant l'entraînement, la suite est jouée à l'étape en cours, et réussir une étape facile n'est pas une réussite. Les évaluations faites pendant l'entraînement comptent dans `steps/s` : ne comparez donc pas cette colonne à celle d'un balayage classé selon un score.

## tune

```
ppokit-run tune --project DIR [--budget-updates N] [--parallel P] [--seeds S] [--suite NAME] [--rank-by METRIC]
                [--computers]
ppokit-run tune --project DIR --apply
```

Essaie 15 candidats autour de `training.json` (les réglages actuels, les taux d'apprentissage ×3 et ÷3, l'entropie, l'écrêtage, les passages, le lot, gamma, lambda), chacun sur S graines (2 par défaut, à partir de la graine de `training.json`). La commande connaît PPO et MAPPO : un projet qui apprend avec DQN ou SAC est refusé, et c'est `sweep` qui compare ses réglages. Elle procède par éliminations successives (successive halving) : tous les candidats s'entraînent jusqu'à un tiers du budget, puis le meilleur tiers continue (par reprise) jusqu'au palier suivant, et ainsi jusqu'à `--budget-updates` (90 par défaut : paliers à 10, 30 et 90). Les réglages actuels continuent toujours, pour servir de comparaison. Chaque essai s'entraîne sur un seul thread, sur une copie ; rien n'est modifié dans le projet avant `--apply`.

Les graines en échec pénalisent leur candidat. Une graine est en échec quand son essai ne donne aucun score : son entraînement s'est arrêté sur une erreur qu'il a signalée lui-même (un code de sortie de 1 à 128, par exemple une divergence), son évaluation n'a rien rapporté, ou son entraînement s'est terminé avant les mises à jour de son palier, sans erreur et sans finir son curriculum (le `max_seconds` d'une étape est écoulé). Un essai arrêté par une limite de temps affiche `failed (stopped at update 40 of 90 (a time limit), ...)`, et son score dans `summary.json` donne `"stopped_at"`. Un essai dont le curriculum s'est terminé avant les mises à jour de son palier a réussi : il est évalué là où il s'est arrêté et noté comme les autres, il affiche `(curriculum completed at update 40 of 90, evaluated there)`, et son score dans `summary.json` donne `"curriculum_completed_at"`. Aux paliers suivants, il reprend, n'a plus rien à entraîner et est évalué de nouveau à la même mise à jour. Les candidats sont classés d'abord selon le plus petit nombre de graines en échec, puis selon la moyenne sur les graines évaluées, puis selon le retour moyen : un candidat dont les mauvaises graines ont échoué ne peut donc pas passer devant un candidat qui a évalué toutes ses graines. Le classement affiche un score obtenu sur moins de graines sous la forme `0.75 (1 failed)`. `summary.json` donne `"failed"` pour chaque candidat à chaque palier, et l'ordre sous la forme `"rank_order": ["failed", "mean", "mean_return"]` (deux clés nouvelles et facultatives : les résumés plus anciens se lisent toujours, leurs échecs étant comptés d'après leurs scores à null).

Un essai qui ne peut pas être mené à bien pour une raison extérieure à son entraînement ne dit rien de ses réglages, et la recherche s'arrête au lieu de le classer : sa copie n'a pas pu être faite, un fichier de la recherche n'a pas pu être lu ou écrit, ou bien l'entraînement ou l'évaluation a été interrompu par le système (un signal, par exemple un arrêt forcé par manque de mémoire avec un grand `--parallel`, ou un plantage : un code de sortie supérieur à 128 ou inférieur à 0). La recherche affiche `tune: the run lr_high__seed2 could not be carried out: its training was ended by the system (exit code 137: ...) ... the search stops here, rung 1 unranked`, se termine avec le code de sortie 1, et `summary.json` garde les paliers classés avant celui-ci. Supprimez la cause et relancez la recherche.

Un candidat remplace les réglages actuels quand, au dernier palier, il a moins de graines en échec qu'eux, ou autant, qu'il a des scores pour les mêmes graines et qu'il les devance de plus que le bruit des graines. Un même nombre d'échecs ne rend pas comparables des résultats obtenus sur des graines différentes. Un candidat qui a plus de graines en échec ne remplace jamais les réglages actuels. Sinon, la réponse est « Your current settings stay » et il n'y a rien à appliquer. Un gagnant enregistré qui repose sur des moyennes incomparables est présenté comme le maintien des réglages actuels, sans que la recherche enregistrée soit réécrite à la lecture.

Le bruit des graines est la dispersion de leurs scores, mise en commun sur tous les finalistes (ils ont tous joué les mêmes graines sur la même suite), exprimée comme une erreur type de la différence, puis multipliée par un facteur qui dépend du nombre de candidats essayés, parce que le meilleur parmi beaucoup paraît meilleur qu'il ne l'est. Ce facteur est le quantile du t de Student pour 5 % répartis entre les concurrents, aux degrés de liberté de la dispersion mise en commun (les graines évaluées de chaque finaliste, moins une, additionnées) : une dispersion mesurée sur quelques graines peut être bien plus petite que la vraie. Avec les valeurs par défaut (14 concurrents, 2 graines, 2 ou 3 finalistes), le facteur vaut 11,8 ou 6,6 ; il descend vers 2,69 à mesure que des graines sont ajoutées. Si aucun candidat n'est meilleur que les réglages actuels et que les scores des graines suivent une loi normale, au plus une recherche sur vingt désigne un gagnant par hasard (une simulation de la recherche par défaut situe cette part entre 0,5 % et 2 %, que la chance d'une graine se reporte ou non d'un palier à l'autre). En contrepartie, une petite avance demande plus de graines pour être reconnue. Pour un taux, la marge n'est jamais inférieure à un épisode de la suite (1/episodes : une avance de 0,05 sur une suite de 20 épisodes ne suffit pas). `summary.json` le dit avec `"winner_is_current"` (true : rien à appliquer), `"challenger"` (le meilleur autre candidat), `"difference"` (son avance), `"margin"` (l'avance qu'il lui fallait ; null quand le bruit n'a pas pu être mesuré) et `"resolution"` (le pas d'un taux, ou null) ; la différence et la marge valent null quand les graines en échec ont décidé ou quand les graines évaluées diffèrent.

| Option | Signification |
|---|---|
| `--suite NAME` | la suite qui classe les candidats. Par défaut : la suite dotée de `"best"`, sinon la première qui est jouée pendant l'entraînement (la suite de validation, celle que nomme `--until-passed`), sinon le premier fichier de `eval/`. Une suite de confirmation reste la vérification que vous lancez après la recherche |
| `--rank-by METRIC` | une mesure de la suite (intégrée ou propre à la tâche). Par défaut : le premier critère `"best"`, sinon le premier seuil, sinon `mean_return`. Son sens : le critère `"best"` de la suite sur cette mesure, sinon son seuil sur cette mesure, sinon plus haut est meilleur |
| `--parallel P` | nombre d'essais simultanés |
| `--seeds S` | nombre de graines par candidat (2 par défaut, au moins 2 : avec une seule, le bruit des graines ne peut pas être mesuré et aucun candidat ne pourrait jamais gagner, donc `--seeds 1` est refusé avant la recherche) |
| `--apply` | écrire le gagnant de la dernière recherche dans `training.json` ; l'ancien fichier est conservé sous le nom `training.json.before-tune` (les applications suivantes conservent le leur sous `training.json.before-tune-2`, `-3`... : la première copie n'est jamais remplacée). Refusé quand le projet a changé depuis la recherche (voir plus bas) |

```sh
ppokit-run tune --project . --parallel 2
```

```
Tune: 15 candidates x 2 seeds around training.json, successive halving over 3 rungs (to updates 10, 30, 90; the best third continues, resumed), ranked by success.rate (higher is better) on suite 'mypong_validation', 2 at once, into .../checkpoints/tune.
Rung 1/3: 15 candidates, 30 runs, to update 10
  run 1/30 current seed 1: 0
...
Your current settings stay (success.rate 0.2656 after 90 updates): the best other candidate, gamma_long (0.2812), leads by 0.01562, not more than the noise of the seeds (0.9903): nothing to change.
```

Quand un candidat gagne vraiment, la fin ressemble plutôt à ceci, et `--apply` l'écrit :

```
Winner: lr_high, success.rate 0.75 after 90 updates, against 0.375 for the current settings (a lead of 0.375, more than the noise of the seeds, ...).
  Actor learning rate: 0.0003 -> 0.0009 (3x larger). Adam step size of the policy network.
  Critic learning rate: 0.001 -> 0.003 (3x larger). Adam step size of the value network.
Nothing was changed. To write these settings into training.json: ppokit-run tune --project "..." --apply
```

```sh
ppokit-run tune --project . --apply
```

```
Applied the settings of 'lr_high' to .../training.json (the former file is kept as training.json.before-tune):
  Actor learning rate: 0.0003 -> 0.0009 (3x larger). Adam step size of the policy network.
  Critic learning rate: 0.001 -> 0.003 (3x larger). Adam step size of the value network.
```

La recherche se trouve dans `checkpoints/tune/` (`summary.json`, `ppokit.tune/1`, `base/` et `runs/`) ; une nouvelle recherche la remplace. `summary.json` est réécrit après chaque palier. Une écriture qui échoue à ce moment-là (un disque plein, par exemple) est signalée et la recherche continue, puisque le palier suivant le réécrit en entier. Seul un échec de la dernière écriture met fin à la recherche avec une erreur. Studio l'affiche dans Training → Settings, sous **Find good settings**.

Avant le premier essai, le projet est copié une seule fois dans `checkpoints/tune/base/`. La recherche y lit ses réglages, sa tâche et ses suites, et chaque essai copie cet instantané. Modifier le projet ou recompiler ses bibliothèques pendant la recherche ne change donc aucun de ses candidats. L'instantané est créé à côté de l'ancienne recherche (`base.partial`) avant que quoi que ce soit en soit supprimé : une copie refusée laisse l'ancienne recherche, son résumé et ses essais tels quels. Une recherche retient `checkpoints/tune/` tant qu'elle tourne : une seconde recherche sur le même projet (depuis un autre terminal, ou depuis Studio) est refusée avec « another search or sweep is running on ... » et ne touche pas à la première. Le verrou est celui du système d'exploitation. Il est libéré à la fin du processus, même si celui-ci plante ou est tué : un verrou n'est donc jamais périmé. Son fichier vide `.ppokit-writer.lock` reste dans le dossier.

`summary.json` note dans `"inputs"` ce sur quoi les candidats ont été mesurés : le SHA-256 de `training.json` sans les réglages que les candidats modifient, celui de `task.json`, de `network.json`, de `project.json` et du fichier de curriculum qu'il nomme (chacun lu comme du JSON : un fichier seulement remis en forme garde donc son empreinte), celui de la bibliothèque d'environnement qu'il charge (ses octets, où qu'elle se trouve), et l'identité de la suite de classement telle que ppokit-run la joue (le même `suite_sha256` que dans les rapports d'évaluation et les chronologies : une suite dont les graines sont seulement écrites autrement le garde donc). `--apply` (et le bouton Apply de Studio) refuse, en nommant le fichier, quand l'un d'eux a changé depuis la recherche (une bibliothèque d'environnement recompilée, un curriculum désactivé dans `project.json`...), ou quand un réglage essayé par un autre candidat n'a plus la valeur dont la recherche est partie : relancez la recherche. Un résumé écrit avant l'existence de `"inputs"` est quand même appliqué, en vérifiant seulement les valeurs que le gagnant modifie ; un résumé écrit avant `"project_sha256"`, `"curriculum_sha256"` et `"environment_sha256"` est vérifié sur les empreintes qu'il contient.

### Copies d'un projet

`sweep` et `tune` entraînent des copies jetables du projet, une par essai (dans la sortie du balayage, ou dans `checkpoints/tune/runs/<run>/project`), faites à partir de l'instantané que chacun prend une seule fois avant son premier essai (`base/`) ; `bench` en mesure une dans un dossier temporaire. Les trois commandes les créent de la même façon. Une copie est complète par elle-même, et tout ce qu'elle écrit reste à l'intérieur :

- Les liens symboliques (et les jonctions de Windows) sont remplacés dans la copie par ce vers quoi ils pointent : un `training.json` lié devient un vrai fichier de la copie, un dossier lié un vrai dossier. Rien de ce qui est écrit dans la copie ne peut atteindre l'original par un lien. Seul l'instantané (`base/`) lit les liens : les essais copient l'instantané, qui n'en contient aucun. Les données liées ne sont donc lues qu'une fois, même si la copie de chaque essai en contient son propre exemplaire.
- Le dossier des sauvegardes est laissé de côté, où que `project.json` le place (`"checkpoints": {"root": ...}`) et quel que soit le chemin ou le lien qui y mène : chaque copie commence le sien.
- Les dossiers situés à la racine du projet et qu'aucun essai ne lit sont laissés de côté : les dossiers cachés (gestion de versions, comme `.git`, `.svn`, `.hg` ; dossiers d'éditeur, comme `.vs`, `.idea`) et les dossiers de compilation, nommés `build`, `build-*`, `build_*` ou `cmake-build-*` (un dossier comme `buildings/` est copié), qui peuvent peser plusieurs gigaoctets. Un dossier qui contient un fichier nommé par `project.json` est gardé quel que soit son nom : la bibliothèque d'environnement ou de réseau (`"libraries": {"environment": "build/Release/myenv_environment"}` garde `build/`), `settings`, `learnerSettings` et `externalCurriculum`. Un fichier nommé par `project.json` qu'aucune copie ne peut contenir (un fichier du dossier des sauvegardes) est refusé avant toute copie, et la clé est nommée.
- Un lien qui ramène à un dossier en cours de copie (une boucle) est refusé. Un lien qui ne mène nulle part (comme le `.#task.json` qu'un éditeur crée pendant la modification de `task.json`) est laissé de côté, avec une note (`Note: ... is a link to nothing; the copy leaves it out.`) ; s'il est nommé par `project.json`, ou s'il se trouve sur le chemin d'un fichier que `project.json` nomme, il est refusé et la clé est nommée.
- Les fichiers qu'un essai écrit, tels que `project.json` les nomme (`checkpoints.root`, `checkpoints.training`, `checkpoints.policy`, `checkpoints.training_policy`, `journal`, `externalCurriculumProgress`), doivent se trouver à l'intérieur de la copie. Un chemin qui en sort avec `..` est refusé, et la clé est nommée (par exemple `project.json "journal" leads outside the project`) ; un chemin absolu est déjà refusé à la lecture du projet.

## export

```
ppokit-run export --project DIR --output FILE.h [--model BEST|LATEST | --policy FILE] [--name PREFIX]
```

Écrit l'acteur dans un seul en-tête C99, avec à côté `FILE_test.c`, qui le vérifie sur la machine où il s'exécutera, et `FILE_report.md`, qui donne sa mémoire et ses opérations. Modèle par défaut : le BEST s'il y en a un, sinon la dernière politique. `--name` change le préfixe des noms générés (`policy` par défaut).

```
Exported ./checkpoints/policy.ppokit (task 'mypong', 5 observations, 1 actions) to pong_policy.h.
Use it: #define POLICY_IMPLEMENTATION in one source file, include the header, then policy_reset(&state) and policy_act(&state, observation, action).
Memory: 5392 bytes of constants, 4 per agent, 292 of arrays on the stack. Details: pong_policy_report.md.
Check it on the machine that will run it: pong_policy_test.c.
```

Comment l'utiliser, et ce qu'il ne peut pas exporter : [Exporter et distribuer votre agent](../guides/ship-your-agent.md).

## bench

```
ppokit-run bench --project DIR [--updates N] [--threads auto|N] [--json FILE] [--computers]
```

Entraîne N mises à jour (10 par défaut) sur une copie temporaire du projet et donne des médianes. Rien n'est écrit dans le projet. La copie est faite comme celles de `sweep` et de `tune` ([Copies d'un projet](#copies-dun-projet)) : sans le dossier des sauvegardes, ni les dossiers cachés (`.git`...) et les dossiers de compilation (`build`, `build-*`, `build_*`, `cmake-build-*`) qui ne contiennent aucun fichier nommé par `project.json`. Elle est supprimée à la fin, y compris après Ctrl+C. `--json` écrit les chiffres (`ppokit.bench/1`).

```
Benchmark of 'mypong' (.): 3 updates, 1 environment, nothing is written into the project.
  collection   427031 environment steps/s  (0.0012 s for 512 steps)
    decide       0.0006 s  51.2 %
    environment  0.0000 s  2.4 %
    record       0.0005 s  44.0 %
  update       0.0068 s/update  75818 rows/s  (512 rows)
  inference    1 agent: median 0.90 us, p99 1.39 us  (20000 calls)
Medians over 3 updates; collection on 1 thread, updates on up to 4, 4 processors.
Measures written to /home/me/mypong/bench.json.
```

Le sens de ces chiffres et ce qu'il faut en faire : [Accélérer l'entraînement](../guides/performance.md).

## computers

Depuis la version 2.10. D'autres PC du réseau peuvent prendre une partie du travail. Commencez par le tutoriel [Partager le travail entre plusieurs PC](../tutorials/several-computers.md).

```
ppokit-run computers <command>
```

| Commande | Ce qu'elle fait |
|---|---|
| `list` | affiche les PC ajoutés, et ceux qui se signalent sur le réseau |
| `add CODE [--name NAME]` | ajoute le PC qui affiche ce code |
| `remove NAME`, `rename NAME NEW_NAME` | retire un PC, ou change son nom |
| `enable NAME`, `disable NAME` | l'utiliser ou non |
| `threads NAME N`, `threads NAME all` | le nombre maximal de threads utilisés sur ce PC |
| `test NAME` | mesure la connexion |
| `estimate --project DIR [--json]` | joue un peu sur chaque PC, puis dit ce qu'ils apporteraient à l'entraînement |
| `check [--project DIR] [--report FILE] [--seconds N]` | compare un PC et plusieurs sur des copies du projet (Pong sans `--project`), puis écrit `two-computers-report.txt` |
| `watch [--json]` | affiche de nouveau la liste à chaque changement, jusqu'à Ctrl+C |

Ce que fait `--computers` dépend de la commande :

| Commande | Ce qui est partagé |
|---|---|
| `train` | les environnements ; l'apprentissage reste sur ce PC. PPO et MAPPO seulement, avec [`"random": "per_environment"`](project-files.md#partager-un-entraînement) dans `training.json` |
| `eval`, et les évaluations d'un entraînement | les épisodes, sauf pour un jeu en Python |
| `sweep`, `tune` | des essais entiers |
| `bench` | rien : il mesure ce PC seul, puis avec un PC de plus à chaque fois |

Sans cette option, rien n'est envoyé. Quand elle est là mais qu'aucun autre PC ne répond, la commande le dit et travaille seule. Un PC qui s'éteint, ou qui ne répond plus pendant 60 secondes, est mis de côté : l'entraînement repart de la dernière mise à jour terminée.

### ppokit-worker

`ppokit-worker` se lance sur l'autre PC et affiche son code.

| Option | Ce qu'elle fait |
|---|---|
| `--name NAME`, `--threads N` | le nom de ce PC et les threads qu'il prête (0 : tous), gardés pour les fois suivantes |
| `--connect ADDRESS` | appelle le PC principal à cette adresse, quand les deux ne se trouvent pas |
| `--new-code` | tire un autre code ; il faut ensuite ajouter ce PC de nouveau |
| `--allow-project ask` | demande avant de lancer un projet (par défaut) |
| `--allow-project always` | lance tout ce qu'envoie un PC qui a le code, sans demander. Pour un PC sans écran, sur un réseau de confiance |
| `--no-window` | sous Windows, le terminal au lieu de la fenêtre |
| `--config DIR` | un autre dossier pour le code, les autorisations et les projets reçus |

Le code est un secret : ne le publiez pas. Le PC principal utilise les ports 47810 à 47813, en TCP et en UDP.

## Autres programmes

`ppokit-run`, `ppokit-new` et `ppokit-viewer` affichent leur version avec `--version`.

| Programme | Utilisation |
|---|---|
| `ppokit-new` | `ppokit-new <name> [--into DIR] [--template NAME] [--curriculum]`, `ppokit-new <name> [--into DIR] --task FILE`, `ppokit-new --list-templates` ; voir [Modèles de projet](templates.md) |
| `ppokit-studio` | `ppokit-studio` (écran d'accueil), `ppokit-studio <project folder>`, `ppokit-studio --check <task.json> <network.json>` (valide un réseau, sans fenêtre) ; voir [Studio](studio.md) |
| `ppokit-viewer` | voir [eval](#eval) plus haut |
| `ppokit-artifact` | `ppokit-artifact inspect <checkpoint>` (ce pour quoi elle a été entraînée), `ppokit-artifact check <checkpoint> <task.json> <network.json>` (charge le fichier entier : une copie tronquée est refusée) |
| `ppokit-worker` | prête ce PC à un autre ; voir [computers](#computers) |

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
