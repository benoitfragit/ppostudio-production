# Studio : `ppokit-studio`

[Documentation](../README.md) › Reference

Vous découvrez PPOStudio ? [Votre premier agent](../tutorials/first-agent.md) montre ces pages en situation.

`ppokit-studio` est l'application de bureau qui sert d'interface à un dossier de projet. Elle lit et écrit les mêmes fichiers que la ligne de commande, et ses boutons Train, Evaluate et Play lancent `ppokit-run` en arrière-plan. Tout ce qu'elle affiche peut aussi se faire depuis un terminal : voir [Ligne de commande](cli.md).

```sh
ppokit-studio                      # start screen
ppokit-studio path/to/mypong       # open that project
ppokit-studio --check task.json network.json   # validate a network, no window ("valid: network.json")
```

| Vous cherchez | Allez à |
|---|---|
| comment créer ou ouvrir un projet | [Écran d'accueil](#écran-daccueil) |
| les boutons du haut, les réglages de lancement, le menu | [La fenêtre du projet](#la-fenêtre-du-projet) |
| où en est le projet | [Overview](#overview) |
| ce que l'agent voit, fait et gagne, et le curriculum | [Environment](#environment) |
| le dessin de l'acteur et du critique | [Network](#network) |
| les réglages de PPO, et comment en trouver de meilleurs | [Training : Settings](#training-settings) |
| les courbes d'un entraînement | [Training : Progress](#training-progress) |
| comment l'agent a appris | [Training : Time machine](#training-time-machine) |
| l'examen de l'agent | [Evaluation](#evaluation) |
| ce que le programme a affiché | [Console](#console) |
| mettre en pause, arrêter, changer un poids pendant l'entraînement | [Poids en direct et arrêt](#poids-en-direct-et-arrêt) |

## Écran d'accueil

**Question : sur quel projet vais-je travailler ?**

![L'écran d'accueil : New project, From a template, Open project et Watch an AI learn sur une ligne, puis les projets récents](../images/studio/studio-start.png)

| Bouton | Ce que vous obtenez |
|---|---|
| **New project** | [votre propre jeu](#un-projet-à-vous) : dites ce que l'agent voit, ce qui rapporte des points et ce qu'il peut faire |
| **From a template** | un petit jeu qui s'entraîne déjà, à regarder et à modifier : Reach, Pong, Team ou Memory ([modèles de projet](templates.md)) |
| **Open project** | un dossier qui contient un `project.json` |
| **Watch an AI learn** | un agent qui [apprend Pong devant vous](#regarder-une-ia-apprendre), puis qui joue |

Les projets récents sont sous les boutons. La corbeille en retire un de la liste sans toucher à son dossier. Studio ne parcourt jamais le disque.

### Un projet à vous

![New project, une question à la fois : le nom, les observations, les récompenses, les actions, puis le projet s'ouvre](../images/studio/new-project.gif)

**New project** demande une chose à la fois :

1. **Project** : son nom et son dossier. Un nom comme « My Game » est accepté : le formulaire affiche le nom que prendra le dossier (`my_game`), et vous prévient quand il est déjà pris.
2. **Observations** : ce que l'agent voit. Une ligne par groupe, avec un nom pour chaque nombre : `ship` donne `x, y, angle`.
3. **Rewards** : ce qui rapporte des points, chaque récompense avec son poids.
4. **Actions** : ce que l'agent peut faire : une quantité (Amount), oui ou non (On or off), ou un choix parmi plusieurs (Choice).

**Create** écrit le projet et l'ouvre : la tâche, un réseau, les réglages, une suite d'évaluation et les fichiers C++, avec vos noms dedans. Le jeu lui-même est vide : `task.cpp` a une ligne à remplir pour chaque chose que vous avez nommée, et le projet se compile et s'entraîne tel quel. Un nom que le C++ ne peut pas utiliser est refusé là où vous le tapez, avec la raison. Tout peut être changé plus tard, sur les pages du projet. Depuis un terminal, [`ppokit-new NOM --task FICHIER`](templates.md#un-projet-vide-à-partir-de-votre-tâche) écrit le même projet. Le tutoriel [Partir d'un projet vide](../tutorials/empty-project.md) va de ces questions à un agent qui pose un vaisseau.

Un nouveau projet a des sources C++, tout comme un modèle de projet : compilez-le une fois, dans un terminal, avant Train. Studio ne compile rien lui-même : d'ici là, **Overview** indique **Not built yet**, et **How to build it** ouvre le `README.md` du projet, qui contient les deux lignes à taper avec vos propres dossiers. En attendant, Train, Evaluate et Play sont grisés. Studio voit la compilation tout seul : il n'y a rien à rouvrir.

### Regarder une IA apprendre

Un projet tout prêt s'ouvre et s'entraîne aussitôt, avec le Viewer à côté des courbes. L'entraînement s'arrête quand l'agent gagne les 64 parties de validation, soit au bout de 2 à 4 secondes environ sur un ordinateur à 4 cœurs, puis son BEST joue. Le projet est `pong_demo`, dans le dossier `PPOStudio` de votre dossier personnel. Chaque clic, tout comme Train dans ce projet, relance l'apprentissage depuis zéro : l'entraînement précédent va dans `checkpoints/archive`. Les fichiers que vous avez modifiés sont conservés (après une mise à jour de PPOStudio, un `task.json` modifié devient `task.json.before-update`) ; supprimez le dossier pour retrouver l'original (son fichier `about-this-demo.txt` le dit). Si la démo s'entraîne déjà dans une autre fenêtre, elle est ouverte sans être relancée. Un dossier nommé `pong_demo` qui n'est pas la démo (un projet à vous, par exemple) n'est jamais touché : la démo va dans `pong_demo_2`. Le bouton est absent d'un PPOStudio compilé sans son exemple Pong.

## La fenêtre du projet

La barre du haut ramène à l'écran d'accueil, donne le nom du projet, dit ce qui vient de se passer et ce qui tourne (**Idle**, ou **Training** et depuis combien de temps). Elle contient **Train**, **Evaluate** et **Play** ; pendant qu'un programme tourne, **Pause** et **Stop** prennent leur place. Stop demande à l'entraînement d'enregistrer une sauvegarde dès la fin de la mise à jour en cours ; demandé une seconde fois, **Kill** l'arrête immédiatement. Les modifications non enregistrées sont enregistrées avant un lancement.

Un entraînement que `project.json` arrête dès qu'un objectif est atteint (`--until-passed`) se termine par « Goal reached at update N. Press Play to watch it. » Un entraînement dont le dernier test n'est pas réussi dit de quel test il s'agit et où il en est : « Goal not reached: 'pong_validation' at 40 % of 95 %. Press Train to continue, or Play to watch BEST (update 150). » Quand le réseau a changé depuis l'entraînement, l'agent entraîné ne convient plus : la ligne le dit, et **Start from scratch** en entraîne un nouveau. L'entraînement précédent est archivé.

**Evaluate** et **Play** sont grisés tant que le projet n'a pas d'agent entraîné (« Train first. »), ou quand Launch settings demande le BEST alors qu'aucune suite n'en garde ; ils redeviennent actifs dès qu'un entraînement a enregistré un agent. Une suite qui n'a pas son propre BEST est évaluée avec le BEST du projet quand il y en a exactement un, et la ligne d'état dit à quelle suite il appartient (« Model: BEST of 'my_pong_validation', update 150 »). Un programme qui échoue dit pourquoi sur la même ligne, et sur quel bouton cliquer ensuite : le projet est occupé dans une autre fenêtre ou dans un terminal, un fichier est illisible (avec la ligne en cause), un fichier d'agent manque, le programme a été tué. La Console garde tout ce qu'il a affiché. Fermer la fenêtre de jeu de Play (Échap, ou son bouton de fermeture) met fin à Play, tout comme l'ouverture d'un enregistrement, qui prend cette fenêtre ; un entraînement continue sans elle.

### Launch settings

**Launch settings** dit ce que feront le prochain Train, le prochain Evaluate et le prochain Play. Les choix durent aussi longtemps que la fenêtre.

![Le panneau des réglages de lancement : Start, Length, Learning history, Computers et les réglages avancés](../images/studio/studio-launch-settings.png)

| Réglage | Ce que vous choisissez |
|---|---|
| **Start** | continuer le dernier entraînement (Continue the last training), ou repartir de zéro (Start from scratch) : l'entraînement précédent est alors archivé, et le Train suivant continue le nouveau |
| **Length** | le nombre de mises à jour, en plus (« more ») ou au total (« in total »). Par défaut la durée écrite dans `project.json`, sinon 100 de plus |
| **Learning history** | garder un instantané toutes les N mises à jour, pour la [Time machine](#training-time-machine). Déjà coché quand le projet le demande, comme le fait Pong |
| **Computers** | les PC qui aident celui-ci ; **Add a computer** en ajoute un ([Partager le travail entre plusieurs PC](../tutorials/several-computers.md)) |
| **Advanced settings** | l'agent évalué et joué (BEST, LATEST ou un fichier à vous), les sondes, les threads, et le temps pendant lequel Studio attend un entraînement arrêté |

Une équipe ajoute [**MAPPO diagnostics**](../guides/team-diagnostics.md) aux réglages avancés, et un jeu qui le permet ajoute [**Self-play**](../tutorials/self-play.md) au panneau.

**Probes** mesure les blocs du réseau d'un agent seul qui s'entraîne avec `ppokit-run` et `ppokit_graph_network`. Choisissez l'intervalle en mises à jour (10 au départ), puis lisez les résultats dans **Training > Progress > Probes**. Plus l'intervalle est court, plus le journal grossit vite. Décochée, la case laisse décider le projet : un projet créé par `ppokit-new` ou par New project enregistre peut-être déjà des sondes. Si un module plus ancien refuse l'option, décochez-la, ou mettez à jour ensemble le lanceur et le module de graphe.

### Le menu et les pages

Le menu a six entrées, dans l'ordre du travail. Trois d'entre elles ont des onglets.

| Entrée | Onglet | La question à laquelle elle répond |
|---|---|---|
| Overview | | Où en est mon projet ? |
| Environment | Observations | Que voit l'agent ? |
| | Actions | Que commande-t-il ? |
| | Rewards | Qu'est-ce qui lui rapporte des points, et sur quoi est-il jugé ? |
| | Curriculum | L'entraînement doit-il commencer par le plus facile, et où en est-il ? |
| | Settings | Avec quels réglages la simulation tourne-t-elle ? |
| Network | | Quels blocs transforment les observations en actions et en valeurs ? |
| Training | Settings | Quel algorithme et quels réglages, peut-on en trouver de meilleurs, et un changement est-il vraiment meilleur ? |
| | Progress | L'entraînement se passe-t-il bien, en ce moment ? |
| | Time machine | Comment l'agent a-t-il appris, et à quel moment a-t-il eu le déclic ? |
| Evaluation | Results | L'agent réussit-il son test ? |
| | Suite settings | Sur quelles graines, et à quelles conditions, est-il jugé ? |
| Console | | Qu'a affiché le programme ? |

Toutes les pages fonctionnent de la même façon :

- leur en-tête contient les onglets, puis ce que vous pouvez faire ; ce qui sert rarement est dans le menu **...** ;
- laissez la souris sur un nom, une icône ou un **?** pour lire ce qu'il fait. Un bouton grisé dit pourquoi ;
- **Revert** et **Save** apparaissent dès que quelque chose a changé ;
- Ctrl+S enregistre, même pendant la frappe. Échap rend sa valeur à un champ, puis ferme. Sur les pages Network et Training, Ctrl+Z annule et Ctrl+Y rétablit.

Dans le menu, un point orange signale une page dont les fichiers ont un problème : laissez la souris dessus pour lire le message. Un point vert signale un entraînement en cours, un anneau gris des modifications non enregistrées.

Un fichier modifié dans un autre éditeur est relu automatiquement, en une ou deux secondes. Une page qui a des modifications non enregistrées les garde, et son bouton Save n'écrit alors rien : « Not saved: the file changed on disk. Press Revert, then change it again. » Sur la page Network, un second Ctrl+S remplace le fichier, alors que **Open the file and lose this drawing** charge le fichier à la place du dessin. Un dessin dont le fichier a été supprimé reste affiché, pour que vous puissiez l'enregistrer de nouveau.

### Overview

![La page Overview d'un Pong entraîné : la courbe de son dernier entraînement, son BEST, sa dernière évaluation, et une ligne par élément du projet](../images/studio/studio-overview.png)

D'abord l'agent. **Last training** dit quand l'entraînement a eu lieu et combien de temps il a duré, et trace le retour par épisode ; **Open progress** affiche les courbes complètes. Trois chiffres suivent : **BEST**, l'agent qui a fait le mieux dans une évaluation, **LATEST**, celui avec lequel Train continue, et la dernière évaluation (**Last evaluation**). Avec un curriculum, l'étape en cours y est aussi. Un projet livré avec son modèle mais sans son journal indique **Trained**, sans courbe. Un projet neuf indique **Not trained yet**. Un projet dont les bibliothèques ne sont pas compilées indique **Not built yet**, avec un lien vers le `README.md` du projet, qui explique comment faire.

Ensuite le projet, avec une ligne par élément ; un clic sur un nom ouvre sa page. **How it learns** dessine une mise à jour de PPO sous forme de cases (collecter, avantages, politique, critique, répéter) avec les nombres du projet ; pour une équipe, il ajoute ce que MAPPO change.

### Environment

![L'onglet Rewards : chaque récompense avec son poids et ce qu'elle vaut, puis ce sur quoi l'agent est jugé](../images/studio/studio-rewards.png)

Les trois premiers onglets montrent `task.json` : **Observations** (ce que l'agent voit), **Actions** (ce qu'il commande) et **Rewards** (ce pour quoi il est récompensé, puis les mesures sur lesquelles il est jugé).

- **Add** ajoute une ligne à la carte. Le crayon d'une ligne la modifie, la corbeille la supprime. Avant d'enregistrer, Studio dit ce que cela change, et quels modèles enregistrés ne conviendront plus. Seul `task.json` est modifié : adaptez aussi le code du jeu, recompilez-le s'il est en C++, puis vérifiez **Network**. Le tutoriel [Modifier les récompenses, les observations et les actions dans Studio](../tutorials/edit-the-task.md) le montre en films.
- Tapez un nouveau poids dans **Rewards** : il est enregistré dans `task.json`, et le prochain **Train** le prend, même quand il continue un entraînement. Il n'y a rien à recompiler. Quand l'entraînement garde un autre poids (un poids changé en direct dans **Progress**, par exemple), la carte le dit. **Try a change...** et **Find good settings** entraînent des copies, avec les poids de la bibliothèque.
- **Check environment** joue quelques parties au hasard et nomme chaque observation qui n'a jamais changé, chaque récompense qui n'a jamais été reçue et chaque action sans effet. La vérification travaille sur une copie et ne bloque jamais un entraînement. **Not enough play to tell** signifie que trop peu d'épisodes se sont terminés pendant les deux secondes de la vérification. Voir [Déboguer votre IA](../tutorials/debug-your-ai.md).
- **... > Open task.json** ouvre le fichier. **Details**, sous les observations, donne les fichiers et, quand le projet a un curriculum, les paramètres de scénario qu'une étape peut fixer.

#### Ce que vaut chaque récompense

**Seen from the start** estime, avant tout entraînement, ce que rapporte au total chaque récompense sur l'épisode le plus long, vu depuis son premier pas : un point qui arrive k pas plus tard compte pour gamma^k. Les barres comparent les récompenses entre elles. Laissez la souris sur une ligne pour lire les points, le moment où ils arrivent, dans combien d'épisodes, et la somme sans gamma. L'orange signale une récompense donnée une seule fois dans un épisode et dont il reste moins d'un dixième au départ : de là, l'agent la voit à peine. Un gamma plus grand, un épisode plus court ou des récompenses plus petites en chemin améliorent les choses.

Les points viennent du jeu lui-même, auquel Studio joue au hasard pendant un instant, dans la première étape du curriculum s'il y en a un. C'est donc une estimation, pas un score à attendre :

- une récompense donnée une seule fois, une victoire par exemple, est comptée au dernier pas, le cas le moins favorable ;
- les autres gardent la fréquence et les points du jeu au hasard : un agent entraîné fait mieux, et une récompense de progression est souvent négative ici. Dans un canal qui mélange un coût à chaque pas et une prime en chemin, la prime est répartie elle aussi sur les pas : donnez-lui un canal à elle ;
- **not seen** signifie que le jeu au hasard ne l'a jamais obtenue, **not a number** que le jeu a un défaut à corriger, **not played** que le jeu n'a pas pu être joué au hasard, et **guides only** signale un [potentiel](../guides/training-stability.md).

**Longest episode** est le plus long épisode que le jeu au hasard a rencontré. Quand le jeu au hasard se termine toujours tôt, comme dans Pong, tapez la limite de temps de vos épisodes : elle change les estimations, pas le projet. **Reset** revient à celui du jeu au hasard.

#### Curriculum

![L'onglet Curriculum : où en est l'entraînement, la liste des étapes, et la règle de l'étape choisie](../images/studio/studio-curriculum.png)

L'onglet existe quand `project.json` déclare un curriculum, comme le font les modèles de projet. Quand `task.json` déclare des paramètres de scénario, **... > Add a curriculum**, sur les trois premiers onglets, en crée un. **Use a curriculum** l'active ou le désactive (`"curriculumEnabled"` dans `project.json`) et conserve les étapes et l'avancement.

La première ligne dit où en est l'entraînement (« Stage 1 of 2: pair », avec la part de ses derniers épisodes qui réussissent, ou « Completed: all 2 stages passed »). En dessous, la liste des étapes de `curriculum.json` est à gauche, et l'étape choisie à droite. Une étape affiche sa règle en une phrase, « Moves on when 80 % of 50 episodes succeed. » (pour la dernière étape, « The curriculum is completed when ... »), et ce qu'elle fixe dans l'environnement. Les nombres de la phrase et les valeurs que fixe l'étape sont des champs : tapez une nouvelle valeur, puis cliquez sur **Save** (**Revert** abandonne les modifications). Une part d'épisodes est comprise entre 1 et 100 %, et au moins 1 épisode est compté. Les deux nombres d'un paramètre que `task.json` déclare avec une plage se lisent « Team size from [2] to [2] » : l'environnement tire une valeur entre les deux ; l'infobulle du nom dit ce que la tâche autorise. Avant d'écrire le fichier, Save le lit comme le ferait `ppokit-run` et compare les valeurs que vous avez changées avec ce que `task.json` laisse une étape fixer (`"scenario"`) : un fichier qu'un entraînement refuserait n'est pas écrit, et la page dit pourquoi (« Not saved: Stage 'pair' sets Team size from 2 to 5: the task allows 2 to 3. »).

Le **+** de la liste ajoute une étape. Les icônes d'une étape la renomment, la copient, la déplacent et la suppriment. **Promotion and evaluation** change sa règle, **Choose parameters** ce qu'elle fixe, **Rehearsals** le retour des étapes précédentes : voir [Créer un curriculum dans Studio](../tutorials/curriculum-in-studio.md). **... > Open the file** ouvre le fichier `curriculum.json` lui-même, que la page relit dès qu'il est écrit. Un fichier devenu illisible est signalé en haut de la page, avec la ligne en cause ; Train ne lance alors rien tant qu'il n'est pas corrigé.

Un entraînement garde sa progression dans le curriculum avec lequel il a été entraîné. Après une modification, le prochain **Train** garde l'agent entraîné et recommence l'étape qu'il avait atteinte ; le message d'enregistrement le dit (« Saved. Train restarts at stage 2 (trio). »), tout comme Overview et Progress jusqu'à ce Train. Une étape ajoutée après la dernière, une fois toutes les étapes réussies, prend simplement la suite (« Train goes on at stage 3 (quartet). »). Pour entraîner de nouveau une étape déjà réussie : **Launch settings > Start > Start from scratch**. Désactiver puis réactiver le curriculum n'y change rien. Une fois toutes les étapes réussies, l'entraînement se termine sur « Curriculum completed at update 53. Press Play to watch it. », puis Train ne lance plus rien et dit comment aller plus loin : « Curriculum completed: nothing left to train. Change a stage or switch off "Use a curriculum" to train further. »

**Check earlier stages** évalue le dernier agent sur les étapes déjà réussies et ajoute une colonne de taux de réussite. Une nette baisse par rapport au meilleur résultat précédent apparaît en orange, « Stage 1 dropped from 100 % to 0 % ». Les résultats de la page Evaluation et le BEST ne changent pas. Voir [Repérer une compétence oubliée](../tutorials/debug-your-ai.md).

#### Settings

Les réglages de la simulation, par sujet. L'onglet n'existe que si le projet a un fichier de réglages. L'environnement vérifie chaque valeur avant qu'elle soit enregistrée, et une valeur n'est modifiable que là où il le permet. Une longue liste a une recherche, et **The whole file** montre le reste, en lecture seule.

### Network

![L'acteur de Pong : deux entrées, un concat, un MLP et une tête catégorielle. La ligne du bas indique Ready to train](../images/studio/studio-network.png)

Cette page montre les graphes de l'acteur et du critique de `network.json`, ainsi que le dessin Observers (ce qui alimente le Viewer). Sans ce fichier, la page est un dessin vide, et Train l'attend.

| Vous voulez | Faites ceci |
|---|---|
| ajouter un bloc | **Add block** ouvre la liste des blocs : faites-en glisser un sur la grille, ou sur un fil pour l'y insérer. Un clic l'ajoute au milieu |
| relier deux blocs | faites glisser d'un point à un autre |
| régler un bloc | double-cliquez dessus : ses réglages s'ouvrent à côté du dessin |
| supprimer un bloc ou un fil | sélectionnez-le, puis Suppr, ou la corbeille |
| annuler, rétablir, enregistrer | Ctrl+Z, Ctrl+Y, Ctrl+S |
| zoomer | la molette de la souris, ou les deux loupes ; la dernière icône montre tout le réseau |
| déplacer la grille | le bouton du milieu, ou Maj et un glissement |
| choisir ce que le critique d'une équipe voit | **Critic**, puis **Team critic** |

Après chaque modification, la ligne sous le dessin effectue la même validation que l'entraînement, et le nœud, le port ou le fil fautif devient rouge, avec le message. **Ready to train** signifie qu'il ne manque rien. Tant que le réseau a un problème, Train, Evaluate et Play ne lancent rien et n'enregistrent rien : `network.json` garde le dernier réseau que vous avez enregistré, et vos modifications restent dans l'éditeur. Ctrl+S enregistre quand même le réseau comme brouillon, et le dit. Les composants forment la famille « Custom » ; « Add a library... » en copie un dans `components/`. Référence des blocs : [Blocs du réseau](blocks.md).

### Training : Settings

![Les cinq réglages qui comptent le plus, les réglages avancés repliés, puis Find good settings et Try a change](../images/studio/studio-settings.png)

Cet onglet modifie les réglages d'apprentissage de `training.json`. La première ligne, **learning algorithm**, choisit l'algorithme d'apprentissage d'un agent seul, PPO, DQN, SAC ou Imitation ; les réglages situés en dessous sont ceux de cet algorithme, et Studio les garde quand vous en essayez un autre. Un algorithme qui ne peut pas apprendre le projet est grisé, et dit pourquoi. Quand il manque quelque chose à l'algorithme choisi, chaque problème est une ligne en haut de la page, avec un **?** qui l'explique et un bouton **Fix** quand Studio peut le corriger. [Quel algorithme choisir ?](../guides/algorithms.md) vous aide à choisir. Avec Imitation, **Record the teacher** enregistre ce qu'il faut copier ; une fois la copie entraînée, **Improve the copy** prépare l'entraînement qui repart d'elle ([tutoriel](../tutorials/copy-a-controller.md)). Le reste de cette section décrit PPO.

Les cinq réglages qui comptent le plus viennent en premier (taux d'apprentissage, horizon, données par mise à jour, exploration, environnements parallèles). Le **−** et le **+** d'un nombre le font avancer d'un cran, et la flèche au bout d'une ligne revient à la valeur par défaut. Le **?** à côté d'un nom dit ce que fait le réglage. Un réglage dont la valeur mérite un second regard dit pourquoi sur sa ligne. Le reste est derrière **Advanced settings**. Un réglage que l'entraînement n'utiliserait pas (la valeur finale d'une planification désactivée) n'est pas affiché.

Sous les réglages, deux boutons vous aident à les améliorer.

**Find good settings** lance `ppokit-run tune` et affiche son classement (quand des graines ont échoué, le score le dit, par exemple `0.75 (1 failed)` : chaque graine qui échoue pénalise son candidat). Rien ne change dans `training.json` tant que vous ne cliquez pas sur **Apply these settings**. Ce bouton refuse une recherche mesurée avec un autre `training.json`, `task.json`, `network.json`, `project.json`, curriculum, bibliothèque d'environnement ou suite que ceux du projet actuel, et dit quel fichier a changé : relancez la recherche.

Dans une fenêtre étroite, le classement affiche les scores sous chaque candidat. Le libellé placé à côté de chaque score donne le budget de mises à jour de cette phase de la recherche. Un changement de réglages trop long se poursuit sur la ligne suivante.

Après une recherche sur plusieurs graines d'entraînement, ouvrez **Scores by seed** sous le classement. Chaque ligne met en regard, graine par graine, les réglages actuels et le meilleur concurrent, au budget final. Le titre donne la suite, la mesure, le sens préféré et le nombre de graines pour lesquelles les deux finalistes ont un score. Il arrive par exemple que chaque finaliste ait un score pour une graine sur deux, sans qu'aucune graine notée leur soit commune. Les lignes montrent quels entraînements ont échoué, se sont arrêtés avant la fin ou ont terminé le curriculum en avance.

Ouvrir la comparaison ne modifie ni le classement ni les fichiers d'entraînement. Studio garde la comparaison ouverte quand le même concurrent revient après une actualisation. Si un résumé sur plusieurs graines nomme un concurrent mais que les résultats ne peuvent pas être appariés de façon fiable, Studio remplace le lien par un avertissement sur l'incohérence du résumé.

**Try a change...** répond à la question « cette valeur est-elle vraiment meilleure, ou était-ce de la chance ? ». Choisissez un réglage, une valeur et le nombre de graines. Studio entraîne un agent avec la valeur actuelle et un autre avec la nouvelle, sur les mêmes graines et sur des copies du projet, puis répond *better*, *worse* ou *no difference shown*. Chaque essai prend des graines qu'aucun essai du projet n'a utilisées. Après un gain, **Confirm on N new seeds** refait la même comparaison et répond *Confirmed* ou *Not confirmed* : une valeur choisie parce qu'elle a gagné a peut-être seulement eu de la chance. **Use** place la valeur dans la page, et **Save** l'enregistre. Exemple et conseils : [Mon agent n'apprend pas, étape 5](../guides/why-not-learning.md#5-recommencer-sur-plusieurs-graines). La graine et les données par mise à jour ne sont pas proposées : à nombre égal de mises à jour, davantage de données, c'est davantage d'expérience, pas un meilleur réglage. Un verdict rendu avant une modification du projet le signale. Chaque essai garde ses entraînements dans `checkpoints/seed-trials/` : vous pouvez supprimer ce dossier pour libérer de la place.

### Training : Progress

![L'onglet Progress : le verdict Goal reached, la courbe du retour, et d'où vient le retour](../images/studio/studio-progress.png)

Cet onglet affiche les courbes et la santé du dernier entraînement, en direct pendant qu'il tourne, lues dans `checkpoints/metrics.jsonl`. La première carte répond en mots simples : apprend-il et, une fois l'entraînement terminé, son dernier test est-il réussi (« Goal not reached. 'pong_validation' at 40 % of 95 %. The return was still rising: train longer. ») ? Ses chiffres sont les mises à jour et le temps écoulé, le retour par épisode, et la distance qui reste jusqu'à l'objectif. Avec un curriculum, une ligne dit où il en est : « Stage 1 of 2: pair · 62 % success, moves on at 80 % » (pour la dernière étape, « completes at 80 % »), puis « Curriculum completed: all 2 stages passed ». Ses nombres sont ceux de la dernière sauvegarde ; l'étape est nommée dès la première mise à jour. Laissez la souris sur une courbe pour lire ses valeurs.

**Open viewer** montre le jeu que joue cet entraînement, dans sa propre fenêtre ; Train l'ouvre tout seul, à côté des courbes quand la fenêtre est large. **... > Open report** écrit la page de [`ppokit-run report`](cli.md#report) dans `checkpoints/report.html` et l'ouvre dans votre navigateur : le verdict, les courbes avec leur signification, et l'assistant d'apprentissage, dans un seul fichier que vous pouvez envoyer tel quel. Le même menu arrête le suivi de l'entraînement, ou relit le journal tout de suite.

Six vues donnent le détail :

- **Rewards** : le retour par épisode et ce que signifie sa tendance ; « Where the return comes from », avec une ligne par canal de récompense, sa part et son poids. Tant que Studio supervise un entraînement, un poids peut être changé en direct ; il s'applique à la mise à jour suivante.
- **Learning** s'ouvre sur l'[assistant d'apprentissage](cli.md#learning-assistant). Il donne la liste des causes possibles, avec des mesures et un test pour chacune, ou dit qu'il n'a reconnu aucun problème connu. Pour qu'il tienne compte d'un projet de référence, lancez d'abord la comparaison dans **Compare**. Choisissez **Check evaluation X-ray** pour lancer un audit en arrière-plan. Un nouvel instantané du journal invalide un audit antérieur. Aucun réglage ne change. Quand le projet n'a pas de X-ray de sa dernière politique, le bouton en enregistre d'abord une : il joue la suite de validation, puis lance la vérification. En dessous viennent au plus trois questions (la politique change-t-elle à un rythme prudent, explore-t-elle encore, le critique suit-il les variations de ses cibles), chacune avec un verdict et des courbes. Un réglage suggéré renvoie à **Training > Settings**. La variance expliquée ne suffit pas à dire s'il faut augmenter ou baisser le taux d'apprentissage du critique. Studio et le rapport HTML ont besoin de 15 mises à jour pour comparer deux fenêtres d'entropie de cinq mises à jour, séparées de dix mises à jour. Un trou, un changement d'étape ou de poids des récompenses, ou une fenêtre où manquent des échantillons de l'acteur rend la comparaison non concluante. Une entropie moyenne à moins de 0,01 nat de zéro invite à vérifier les actions autorisées ou l'écart type des actions continues. Une seule action autorisée donne une entropie nulle, et une gaussienne peut avoir une entropie différentielle nulle avec un écart type non nul. Vérifiez les actions tirées avant de conclure que l'exploration s'est arrêtée.
- **Probes** affiche, pour chaque bloc, la distribution enregistrée des sorties et la norme du gradient des paramètres. Vérifiez le numéro de la mise à jour et le nombre de blocs qui avaient des paramètres et des sorties observées. Un trou dans une courbe de sortie signifie qu'aucune mesure n'est exploitable. Une sortie nulle peut venir d'une ReLU active sur une entrée particulière. De grandes valeurs ne suffisent pas à reconnaître une saturation : l'avertissement exige donc une étiquette tanh ou sigmoid explicite. Un petit gradient sur une seule mise à jour ne permet pas d'établir que l'apprentissage s'est arrêté. L'enregistrement dépend du moteur utilisé. Le lanceur MAPPO en graphe exporte ces événements à l'intervalle configuré. Pour un graphe à un seul agent, utilisez **Launch settings > Advanced settings > Probes** ou lancez l'entraînement avec [`--probe-every N`](cli.md), puis ouvrez le projet pour examiner les mises à jour enregistrées. Ouvrez **Values of each block** pour voir le réseau sélectionné à sa dernière sonde. Chaque ligne donne le nombre de sorties, la moyenne, l'écart type, l'étendue et la norme du gradient enregistrée. Le nombre compte les sorties scalaires, tous échantillons et toutes unités confondus. Un gradient peut être enregistré indépendamment du nombre de sorties.
- **Speed** : où passe le temps (décisions, environnement, enregistrement, mise à jour) et ce qui accélérerait l'entraînement.
- **Settings used** : les réglages avec lesquels cet entraînement a été lancé, en lecture seule.
- **Compare** superpose un projet de référence A et l'entraînement affiché B. Saisissez le dossier de A, éventuellement une suite, et choisissez **Compare**. Comparez de nouveau dès que l'un des deux entraînements change. Voir [les vérifications et les limites de la comparaison](cli.md#compare).

Les verdicts sont expliqués dans [PPO pas à pas](../tutorials/ppo-step-by-step.md#5-lire-lentraînement-les-verdicts-de-santé).

### Training : Time machine

![La Time machine : un point par instantané, et la phrase qui dit à quelle mise à jour le déclic a eu lieu](../images/studio/studio-time-machine.png)

Les mêmes épisodes, avec les mêmes graines, sont rejoués par la politique de la mise à jour 0, 25, 50... : vous voyez comment l'agent a appris et à quel moment il a eu le déclic. La page a besoin d'un historique d'apprentissage : cochez **Keep learning history** en bas de la page, ou **Learning history** dans les réglages de lancement (ou entraînez avec `--history-every N`). **Build timeline** lance `ppokit-run timeline`. La page affiche alors « le moment du déclic » en une phrase, le score en fonction de la mise à jour (cliquez sur un point ou faites glisser le curseur), **Play** (le Viewer s'ouvre sur cet instantané avec tous les instantanés chargés : Page précédente et Page suivante passent de l'un à l'autre au même pas), ainsi que **Compare with** (un second instantané) et **Flip A/B**.

**Try another input...** répond à la question « l'agent aurait-il décidé autrement ? ». Choisissez une entrée (seules celles qui ont bougé dans l'enregistrement sont proposées) et un pas, puis **Open in the viewer**. L'enregistrement s'ouvre en pause. Allez au moment qui vous intéresse, appuyez sur **F8** ou **F7** pour augmenter ou baisser l'entrée, et lisez l'action et ses probabilités avant et après. **R** rétablit l'entrée. L'image et les autres blocs ne bougent pas : seul le bloc **input shift**, en haut à droite, montre le changement. L'entrée reste dans les valeurs vues dans l'enregistrement. Les actions sont numérotées à partir de 0, dans l'ordre que définit l'environnement : dans Pong, 0 signifie gauche, 1 immobile, 2 droite. Avec `ball_x` choisi, **F7** déplace la balle vers la gauche, donc `P(0)` devrait monter. Si rien ne change, l'agent n'utilise pas cette entrée à cet endroit. Il faut un seul agent qui choisit une action dans une liste, sans mémoire ; sinon, la page dit quelle condition manque. La même mesure en ligne de commande : [`xray-shift`](cli.md#xray-shift).

Une chronologie qui ne correspond plus au projet est signalée comme périmée, avec la raison, et **Build timeline** est proposé. La page lit l'historique d'apprentissage comme le fait `ppokit-run timeline` : `history/index.json` tant qu'il décrit encore les dossiers des instantanés, les dossiers eux-mêmes dans le cas contraire (un entraînement dont l'index n'a pas pu être réécrit). Un index périmé ne fait donc jamais passer pour périmée une chronologie reconstruite. Les raisons possibles : l'entraînement a gardé d'autres instantanés ; un instantané de la même mise à jour contient une autre politique (un entraînement repris depuis une sauvegarde antérieure l'a gardé de nouveau) ; la suite a été modifiée (graines, épisodes, seuils : les scores et les seuils de réussite affichés sont ceux de l'ancienne suite, modifications non enregistrées comprises, puisqu'une construction les enregistre d'abord) ; le contrat de la tâche a changé ; ou le fichier n'indique ni sa suite ni sa tâche et ne peut pas être vérifié.

### Evaluation

![La page Evaluation, ouverte sur Results : réussi ou échoué, les chiffres, puis les évaluations de l'entraînement](../images/studio/studio-evaluation.png)

Une suite est un test : des parties sur lesquelles l'agent ne s'est jamais entraîné, et ce qu'il doit atteindre. La page montre une suite de `eval/` à la fois ; le **+** à côté de leurs noms en ajoute une. **Evaluate now** joue la suite affichée ; **Evaluate**, dans la barre du haut, les joue toutes et ouvre cette page.

**Results** répond d'abord : **Last evaluation** dit si l'agent a réussi, avec sa réussite, ses épisodes et son retour, jusqu'à ce qu'un entraînement plus récent évalue de nouveau. La carte indique *Former agent* dès que le projet a un autre agent : évaluez de nouveau. **Every metric** donne le reste.

**Episodes** liste d'abord ceux qui ont manqué une condition de type oui ou non, ou les retours les plus bas quand la suite n'en a pas. La flèche d'une ligne montre cet épisode dans le Viewer ; quand il n'existe pas d'enregistrement de cet agent, Studio l'enregistre d'abord. Un jeu en Python affiche la liste sans la flèche. Voir [Regarder les vols ratés](../tutorials/debug-your-ai.md).

**During training** trace ce que l'entraînement a mesuré de lui-même, avec le BEST qu'il a gardé. **Every evaluation** en donne la liste, de la plus récente à la plus ancienne, avec « passed » ou la première condition qui a échoué.

![L'onglet Suite settings : les graines, les conditions de réussite, quand la suite est jouée pendant un entraînement, et quel agent devient le BEST](../images/studio/studio-suite.png)

**Suite settings** contient les règles :

| Règle | Ce que vous choisissez |
|---|---|
| **Name** | le nom de la suite et de son fichier. **...** copie la suite ou la supprime |
| **Play** | les graines, et le nombre d'épisodes pour chacune |
| **Pass if** | les conditions. Sans condition, la suite est toujours réussie : elle ne fait que mesurer. **Metrics** montre ce qu'une condition peut utiliser |
| **During training** | si la suite est aussi jouée toutes les N mises à jour |
| **Training goal** | ce qu'elle doit atteindre en plus pour que l'entraînement s'arrête à son objectif |
| **Keep as BEST** | si le meilleur agent qui réussit devient le BEST, et sur quelles mesures deux agents sont comparés. Un projet neuf le fait sur la suite jouée pendant l'entraînement |

Une suite que `ppokit-run` refuserait n'est jamais enregistrée.

**Export** écrit l'acteur entraîné dans un fichier C99 ([Exporter une IA en C depuis Studio](../tutorials/export-from-studio.md)) ou ONNX. **... > Import ONNX** vérifie un modèle ONNX, puis l'enregistre comme une politique à part ([ONNX](onnx.md)).

Dans les résultats du BEST, **termination rate** est la mesure intégrée `success_rate`, c'est-à-dire la part des épisodes qui se sont terminés au lieu d'être tronqués. Une balle manquée termine aussi un épisode de Pong. Utilisez la mesure `success.rate` de la tâche pour fixer un seuil ou classer Pong d'après les victoires. Une nouvelle suite propose `success.rate` quand la tâche a une mesure `success`, sinon la seule mesure de ce genre qu'une autre suite demande déjà d'atteindre, sinon `success_rate`.

### Console

Ce que `ppokit-run` a affiché lors du dernier Train, Evaluate, Play ou de la dernière chronologie, avec une recherche et deux filtres : les évaluations, et les avertissements.

## Poids en direct et arrêt

Studio supervise un entraînement par une session UDP (`"controlProtocol": "udp/1"` dans `project.json`) : pause, reprise, arrêt avec sauvegarde, poids des récompenses appliqués dès la fin de la mise à jour en cours. Un entraînement lancé depuis un terminal n'est pas supervisé : la barre du haut indique « Training elsewhere », Train est grisé jusqu'à ce qu'il se termine, et l'onglet Progress suit son journal. Pour le mettre en pause et changer ses poids depuis Studio, choisissez **... > Connect a terminal run** dans l'onglet Progress (un lien dans la page elle-même avant les premières courbes), puis lancez-le avec l'argument que donne **Copy --control argument**. Un programme à vous qui garde [sa propre boucle](../tutorials/your-own-loop.md) se connecte de la même façon.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
