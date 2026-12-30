# PPO pas à pas sur Pong

[Documentation](../README.md) › Tutorials

Cette page explique ce qui se passe quand le modèle de projet `pong` apprend, avec les nombres de ce modèle. Elle suppose que vous avez suivi le [démarrage rapide](quickstart.md) : un projet `mypong`, compilé et entraîné. Toutes les sorties ci-dessous viennent de ce projet (Linux, compilation Release ; vos durées seront différentes, mais pas les nombres de mises à jour pour une même graine).

## 1. La tâche

Une raquette glisse en bas d'un terrain et doit renvoyer une balle qui rebondit. Ouvrez `task.json` :

| Partie | Dans `task.json` | Ce que c'est |
|---|---|---|
| Observation | `"ball": ["ball_x", "ball_y", "ball_vx", "ball_vy"]`, `"paddle": ["paddle_x"]` | 5 nombres par pas. Les positions sont dans [-1, 1] ; les vitesses sont exprimées en multiples de la vitesse par défaut de la balle. |
| Action | `"move": { "head": "categorical", "categories": 3 }` | un choix par pas : 0 à gauche, 1 immobile, 2 à droite |
| Récompenses | `"Hit"`, `"Miss"` | deux **canaux de récompense** : +1 à chaque renvoi, -1 pour une balle manquée |
| Mesure | `"success": { "kind": "flag" }` | 1 quand l'épisode a atteint 5 renvois |
| Scénario | `"ball_speed"` | ce qu'un curriculum peut modifier ; 0.025 par défaut |
| Monde | `"ball"`, `"paddle"`, `"score"` | ce que le Viewer dessine ; la politique ne le voit jamais |

Un épisode se termine (il est *terminé*) à la première balle manquée ou après 5 renvois. Il est *tronqué* après 1000 pas. Le code C++ du jeu est dans `task.hpp` (`Reset`, `Step`). L'en-tête de disposition `mypong_layout.hpp` est généré à partir de `task.json` pendant la compilation : les deux ne peuvent donc pas se contredire.

Le meilleur score possible est 5 (cinq renvois, aucune balle manquée). La politique non entraînée de la mise à jour 0 obtient -0,625 sur les épisodes de validation.

## 2. Les réseaux

PPO entraîne deux réseaux, décrits dans `network.json` ([tous les blocs](../reference/blocks.md)) :

- l'**acteur** (la politique) : 5 entrées, deux couches cachées de 32 neurones `tanh`, puis une `categorical_head` qui donne 3 logits, donc la probabilité d'aller à gauche, de rester immobile ou d'aller à droite ;
- le **critique** : les mêmes entrées et le même tronc, avec une sortie `value`, c'est-à-dire le score qu'il attend à partir de cet état.

![L'acteur de Pong dans Studio : la balle et la raquette entrent dans un bloc concat, puis dans un MLP, puis dans une tête à trois choix](../images/studio/studio-network.png)

Ici, les deux réseaux ne partagent aucun poids. L'acteur décide. Le critique l'aide seulement à apprendre.

## 3. Une mise à jour, étape par étape

Studio la dessine avec les nombres de votre projet, dans **Overview → Show how it learns** :

![Une mise à jour de PPO : collecter 512 pas, calculer les avantages, mettre à jour la politique, mettre à jour le critique, recommencer](../images/studio/studio-ppo-update.png)

Le fichier `training.json` du modèle de projet :

```json
"ppo": { "rollout_steps": 512, "minibatch": 64, "epochs": 4,
         "actor_learning_rate": 0.0003, "critic_learning_rate": 0.001,
         "target_kl": 0.02, "seed": 1 }
```

Tout le reste garde sa valeur par défaut : `gamma` 0.99, `lambda` 0.95, `clip` 0.2, `entropy_coefficient` 0. Une **mise à jour** de `ppokit-run train` fait quatre choses.

**Collecter.** L'acteur actuel joue 512 pas (`rollout_steps`). À chaque pas, il tire une action au sort selon sa distribution (c'est ainsi qu'il explore). L'algorithme d'apprentissage enregistre l'observation, l'action, sa log-probabilité, la valeur donnée par le critique et la récompense. Des épisodes se terminent et recommencent pendant ces 512 pas. La ligne de la mise à jour compte ceux qui se sont terminés :

```
update 1/1000  episodes 8  mean return -0.75  explained variance 0.0416107
```

**Avantages (GAE).** Pour chaque pas, l'avantage dit de combien le résultat a dépassé ce que le critique attendait. Avec `delta_t = r_t + gamma V(s_t+1) - V(s_t)`, l'avantage vaut `A_t = delta_t + gamma lambda A_t+1`, calculé en partant de la fin. Un épisode terminé n'a pas de suite (`V(s_t+1)` est retiré). Un épisode tronqué la garde. `lambda` 0.95 règle le compromis entre biais et variance. La cible du critique est `V(s_t) + A_t`. Les avantages sont ensuite normalisés sur toute la séance (moyenne 0, variance 1).

**Mise à jour écrêtée de la politique.** Les 512 pas sont mélangés puis répartis en lots de 64, et l'ensemble sert 4 fois (`epochs`) : cela fait 32 pas de gradient par mise à jour. Pour chaque échantillon, avec `r = pi_new(a|s) / pi_old(a|s)`, PPO maximise `min(r A, clip(r, 0.8, 1.2) A)`. Dès que la politique a déplacé la probabilité d'un échantillon de plus de 20 % dans le sens demandé par l'avantage, cet échantillon ne pousse plus. C'est ce qui rend PPO stable. Avec `target_kl` 0.02, un lot dont le KL mesuré dépasse 1.5 × 0.02 saute sa correction de l'acteur (c'est le garde-fou KL).

**Mise à jour du critique.** Sur les mêmes lots, le critique apprend à prévoir les cibles (erreur quadratique moyenne, Adam, taux d'apprentissage 0.001).

La mise à jour suivante collecte ensuite avec le nouvel acteur. Après 150 mises à jour (76 800 pas, 2 secondes), la politique réussit sa suite de validation.

## 4. L'évaluation dit si la politique a appris, pas les courbes d'entraînement

Le score d'entraînement est bruité, et il vient d'une politique qui tire ses actions au sort. L'évaluation fait jouer la politique **déterministe** (l'action la plus probable) sur des graines que l'entraînement n'utilise jamais. `eval/validation.json` (8 graines × 4 épisodes, toutes les 10 mises à jour, seuil `success.rate >= 0.95`) décide du moment où `--until-passed` s'arrête. `eval/confirmation.json` (32 autres graines × 2 épisodes, seuil `success.rate >= 0.85`) est la vérification finale honnête :

```sh
ppokit-run eval --project . --suite mypong_confirmation
```

```
evaluation 'mypong_confirmation' at update 150: 64 episodes, passed  [success.rate 1 ok]
```

`success.rate` est la part des épisodes où l'indicateur `success` de la tâche valait 1. Ne la confondez pas avec `success_rate`, une mesure intégrée qui donne la part des épisodes *terminés* : dans Pong, une balle manquée termine aussi l'épisode.

## 5. Lire l'entraînement : les verdicts de santé

`ppokit-run report --project .` écrit `checkpoints/report.html`. Dans Studio, **Training → Progress** affiche les mêmes verdicts en direct. Chacun compare la moyenne des 5 dernières mises à jour à celle obtenue 10 mises à jour plus tôt. Extrait pour l'entraînement ci-dessus :

```
Verdict
Going well.
Episode return      Good  4.2 (flat)         Varies from update to update, with no clear fall over the last 10 updates.
Critic fit          Good  0.439 (falling)    It tracks some variation. Check for a consistent offset.
Policy change       Good  0.00139 (falling)  Updates move the policy by a healthy amount (below the target KL (0.02)).
Clipped samples     Good  1 % (flat)         Few samples hit the clip range.
Skipped actor steps Good  0 (rising)         The KL guard skipped a few actor steps lately: normal at the end of an update.
```

Les verdicts disent où regarder, pas si la politique est bonne. Ici, le score oscille juste sous son maximum de 5, et l'évaluation est réussie.

| Verdict | Seuil | Ce qu'il faut changer |
|---|---|---|
| Critic fit (variance expliquée) | sous 0 : problème ; sous 0,3 : à regarder | comparez l'échelle des cibles et la perte du critique avant de changer un réglage |
| Policy change (KL approximatif) | au-dessus de `target_kl` (ou de 0,05 s'il n'y en a pas) : à regarder ; au-dessus du double : problème | baissez `actor_learning_rate` |
| Clipped samples (part des échantillons écrêtés) | au-dessus de 30 % | baissez `actor_learning_rate` |
| Skipped actor steps | 10 % des corrections ou plus | la politique essaie d'aller trop loin : baissez `actor_learning_rate`. Quelques corrections sautées à la fin d'une mise à jour sont normales |
| Exploration (entropie) | elle baisse sans hausse nette de scores comparables | vérifiez avec une évaluation indépendante avant de changer `entropy_coefficient` |
| Numerical stability | une statistique non finie, ou une perte du critique multipliée par mille | repartez d'une bonne sauvegarde avec un taux d'apprentissage plus bas ; vérifiez l'échelle des récompenses |

La variance expliquée mesure si les prévisions suivent bien les variations des cibles. Pour les cibles 1, 2 et 3, les prévisions 11, 12 et 13 obtiennent 1, malgré une erreur de 10 sur chaque échantillon. Quand la variance des cibles ne dépasse pas `1e-8`, le programme indique 0. Une valeur négative signifie que la variance résiduelle est plus grande que celle d'une prévision constante. Elle ne permet pas de savoir quel réglage d'entraînement a causé le résultat. Comparez deux fenêtres dans la même étape du curriculum. Vérifiez si le poids d'une récompense a changé et si la perte du critique a augmenté au même moment. Si les cibles varient à peine, une valeur basse ne suffit pas à justifier un changement du taux d'apprentissage du critique.

Pour les nouvelles sondes (Probes) du graphe, Studio sait reconnaître les sorties tanh et sigmoïde des blocs denses, ainsi que la dernière couche d'un MLP. L'avertissement apparaît quand plus de la moitié des sorties échantillonnées atteignent `|x| >= 0.99`. Ce test couvre les deux extrémités de tanh, mais seulement l'extrémité haute de la sigmoïde. Regardez le bloc précédent et les plages des entrées sur plusieurs mises à jour. Les enregistrements plus anciens, étiquetés seulement `mlp` ou `dense`, gardent la part mesurée, sans diagnostic sur l'activation.

## 6. Quand la politique n'apprend pas

Allez de la vérification la moins coûteuse à la plus coûteuse. Le **Learning assistant** du rapport est le point de départ le plus rapide. [Mon agent n'apprend pas](../guides/why-not-learning.md) présente tous les outils dans l'ordre, avec des exemples. Cette section traite de la récompense et des réglages.

**1. La récompense est-elle celle que vous croyez ?** `ppokit-run rewards` lit le journal :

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

Ici, « dominant » est normal : une bonne raquette manque rarement la balle. Les autres verdicts sont « never active », « saturated », « high variance », « contradictory » et « non-finite » ([détails](../guides/training-stability.md#lanalyseur-de-récompenses-ppokit-run-rewards)).

Dans Studio, changez un poids dans **Environment → Task** : le prochain **Train** le prend en compte, sans recompiler. **Training → Progress → Rewards** change en direct les poids d'un entraînement en cours. En ligne de commande, les poids de `task.json` sont compilés dans la bibliothèque d'environnement : recompilez après en avoir changé un (`cmake --build build --config Release` dans le dossier du projet), ou donnez-les à l'entraînement avec [`--reward-weights`](../reference/cli.md).

**2. La politique change-t-elle trop, ou pas du tout ?** Lisez les verdicts ci-dessus.

**3. Laissez l'ordinateur essayer des réglages.** `tune` entraîne `training.json` et 14 variantes de ce fichier (taux d'apprentissage ×3 et ÷3, entropie, écrêtage, nombre de passages, taille des lots, gamma, lambda). À chacun des trois budgets, il garde le meilleur tiers (éliminations successives) :

```sh
ppokit-run tune --project . --suite mypong_validation --parallel 2
```

```
Tune: 15 candidates x 2 seeds around training.json, successive halving over 3 rungs (to updates 10, 30, 90; the best third continues, resumed), ranked by success.rate (higher is better) on suite 'mypong_validation', 2 at once, into .../mypong/checkpoints/tune.
Rung 1/3: 15 candidates, 30 runs, to update 10
...
  rank candidate            @10 upd      @30 upd      @90 upd  changes
  1    lr_high                    0       0.2344        0.625  actor_learning_rate 0.0003 -> 0.0009, critic_learning_rate 0.001 -> 0.003
  2    current                    0      0.01562       0.3906  (no change)
  3    gamma_long           0.03125      0.03125         0.25  gamma 0.99 -> 0.9967
...
Your current settings stay (success.rate 0.3906 after 90 updates): the best other candidate, lr_high (0.625), leads by 0.2344, not more than the noise of the seeds (1.504): nothing to change.
```

`lr_high` arrive en tête, mais les résultats de deux graines sont trop dispersés pour se fier à son avance : rien ne change. Augmentez `--seeds` pour trancher dans un cas comme celui-ci. Quand un candidat gagne vraiment, la dernière ligne donne la commande qui l'applique : `--apply` écrit le gagnant dans `training.json` et garde l'ancien fichier sous le nom `training.json.before-tune`. La recherche classe les candidats sur la suite de validation. Confirmez le résultat sur `mypong_confirmation`, qu'elle n'a jamais vue.

**4. Commencez par une tâche plus facile.** Un curriculum (`curriculum.json`, deux vitesses de balle) entraîne d'abord sur une balle lente, puis sur une balle rapide. Activez-le dans Studio (Environment → Curriculum) ou retirez `"curriculumEnabled": false` de `project.json`, puis entraînez avec `--until-curriculum` : avec la graine 1, il a fallu 371 mises à jour et la confirmation a réussi.

D'autres options (normalisation, planifications, écrêtage du gradient) sont décrites dans [Stabiliser l'entraînement](../guides/training-stability.md). Toutes les commandes et leurs options sont dans [Ligne de commande](../reference/cli.md).

---

← [Apprendre à marcher à un robot](walking-robot.md) · [Toute la documentation](../README.md) · [MAPPO pas à pas](mappo-step-by-step.md) →

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
