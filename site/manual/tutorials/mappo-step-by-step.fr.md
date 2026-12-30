# MAPPO pas à pas sur le modèle de projet team

[Documentation](../README.md) › Tutorials

MAPPO, c'est PPO pour une équipe : plusieurs agents agissent ensemble, ils partagent tous le même réseau acteur, et le critique voit toute l'équipe. Cette page parcourt le modèle de projet `team`. Lisez d'abord [PPO pas à pas](ppo-step-by-step.md) : tout ce qui y est dit reste vrai. Pour écrire vous-même une équipe à partir d'un dossier vide, suivez [Partir de zéro, partie 2](from-scratch-team.md).

## 1. Créer, compiler, entraîner

Avec PPOStudio installé comme dans le [démarrage rapide](quickstart.md) :

```sh
ppokit-new squad --template team
cd "squad"
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-run train --project . --updates 600 --until-passed squad_validation --history-every 10
```

```
Training 'squad' up to update 600.
update 1/600  episodes 60  mean return -0.280264  explained variance 0.0120742
...
evaluation 'squad_validation' at update 70: 32 episodes, not passed  [success.rate 0.875 not met]
evaluation 'squad_validation' at update 80: 32 episodes, passed, new BEST  [success.rate 1 ok]
Suite 'squad_validation' passed at update 80, checkpoint saved.
```

L'entraînement prend 18 secondes sur 4 cœurs partagés. Vient ensuite la confirmation, sur 32 graines que l'entraînement n'a jamais rencontrées :

```sh
ppokit-run eval --project . --suite squad_confirmation
```

```
evaluation 'squad_confirmation' at update 80: 64 episodes, passed  [success.rate 0.984375 ok]
```

Les commandes sont les mêmes dans PowerShell.

## 2. La tâche : trois agents, trois cibles

Dans une arène carrée, trois agents doivent couvrir trois cibles, un agent sur chacune, en 50 pas au plus. Personne ne dit à un agent quelle cible est la sienne : si tous couraient vers la plus proche, deux agents se retrouveraient au même endroit et une cible resterait vide.

`task.json` déclare l'équipe avec `"agents": { "min": 2, "max": 3 }`. Chaque agent a sa propre observation :

| Groupe | Type | Contenu |
|---|---|---|
| `own` | vecteur | la position de l'agent (`own_x`, `own_y`) |
| `mates` | ensemble masqué, capacité 2 | chaque coéquipier : `mate_dx`, `mate_dy`, `mate_present` |
| `targets` | ensemble masqué, capacité 3 | chaque cible : `target_dx`, `target_dy`, `target_distance`, `target_lead` (de combien cet agent est plus près que son coéquipier le plus proche), `target_present` |

Un **ensemble** contient jusqu'à `capacity` entités. Le champ désigné par `"mask"` indique lesquelles sont présentes. Avec deux agents (la première étape du curriculum), il n'y a qu'un coéquipier, et la deuxième place est masquée.

Action de chaque agent : `vx`, `vy`, avec une tête `gaussian` bornée à [-1, 1].

Canaux de récompense :

| Canal | Pour qui | Valeur |
|---|---|---|
| `Spread` | commun, écrit pour chaque agent | de combien l'équipe s'est rapprochée de « un agent sur chaque cible » |
| `AllCovered` | commun | +1 quand toutes les cibles sont couvertes |
| `Crowding` | propre à l'agent | -0,02 par pas passé trop près d'un coéquipier |

C'est un canal commun qui fait des agents une équipe : chaque agent est récompensé pour ce que l'équipe accomplit.

## 3. Un seul acteur pour tous

![L'acteur de l'équipe dans Studio : trois entrées, deux encodeurs d'entités, l'attention et l'agrégation, puis un seul résumé](../images/studio/studio-team-actor.png)

L'acteur de `network.json` est appliqué à l'observation de chaque agent, avec les mêmes poids. Il lit les ensembles avec des blocs qui ne dépendent ni du nombre d'entités présentes, ni de leur ordre :

```
mates   -> entity_encoder (16) -> masked_pool mean ---------------------+
targets -> entity_encoder (16) -> masked_attention (query: own) -------+-> concat -> summary (dense 32) -> mlp 1x32 -> gaussian_head
                               \-> masked_pool max --------------------+
own --------------------------------------------------------------------+
```

- `entity_encoder` : la même petite couche, appliquée à chaque entité. Les entités absentes donnent des lignes de zéros.
- `masked_attention` : l'état de l'agent, passé par une couche `dense` (la requête), donne une note à chaque cible présente, et le bloc renvoie la moyenne pondérée des cibles. L'agent apprend quelles cibles comptent *de là où il se trouve*.
- `masked_pool` : la moyenne ou le maximum des entités présentes.

Un bloc `set_attention` (les entités se regardent entre elles) existe aussi. Il n'est pas utilisé ici. Voir [Blocs du réseau](../reference/blocks.md#ensembles-entity_encoder-masked_attention-masked_pool-set_attention).

## 4. Un critique centralisé

Le critique ne lit pas directement l'observation. La section `team_critic` de `network.json` construit son entrée à partir du bloc `summary` de l'acteur (32 valeurs), calculé pour chaque agent de l'équipe :

```json
"team_critic": { "features": "summary", "own": "critic.own", "mean": "critic.team_mean",
                 "max": "critic.team_max", "living_fraction": "critic.living_fraction",
                 "team_fraction": "critic.team_fraction" }
```

Pour chaque agent, le critique voit la ligne `summary` de cet agent, la moyenne et le maximum des lignes de l'équipe, et deux fractions (le nombre d'agents encore actifs et le nombre d'agents de l'épisode, chacun divisé par 3). Ce sont les groupes `"critic"` de `task.json`. Leur largeur (32) doit être celle de `summary`. Le critique juge donc la situation de toute l'équipe, alors que chaque acteur décide toujours à partir de ce que voit son agent. Pendant le jeu, seul l'acteur est exécuté.

Dans Studio, ces lignes correspondent au panneau **Team critic** : ouvrez **Network**, **Critic**, puis **Team critic**. La première liste donne le bloc de l'acteur (`features`), les cinq autres donnent le groupe du critique pour chaque partie. Seuls les choix de la bonne largeur sont proposés.

Le critique centralisé est-il indispensable ici ? Non. Nous avons aussi mesuré le modèle de projet avec un critique qui ne voit que les caractéristiques de son propre agent (sans la moyenne ni le maximum de l'équipe), sur 3 graines : il réussit encore, en 110 / 180 / 80 mises à jour au lieu de 80 / 120 / 50. Sur ce petit jeu, le critique d'équipe rend l'apprentissage environ 1,4 fois plus rapide. Ce qui *est* indispensable, c'est que les agents se voient : avec l'ensemble des coéquipiers masqué et `target_lead` mis à zéro, aucune graine n'a réussi en 600 mises à jour.

## 5. Une mise à jour

![Une mise à jour de MAPPO dans Studio : les cases de PPO, puis un acteur pour tous les agents et un critique qui juge l'équipe](../images/studio/studio-mappo-update.png)

Avec `rollout_steps` 1024 et 3 agents, une mise à jour collecte 1024 pas d'équipe, soit 3072 lignes (une par agent et par pas). Les lignes de chaque agent forment sa propre trajectoire pour GAE. Les avantages sont normalisés sur toutes les lignes. La mise à jour écrêtée de PPO travaille sur des lots de 256 lignes pendant 4 passages, avec un Adam pour l'acteur commun et un autre pour le critique. Un agent qui quitte l'épisode avant la fin (détruit) continue de partager le score et entraîne encore le critique. Ses actions valent 0 et personne ne lit son observation. Une place qui n'a jamais été occupée ne participe à rien.

Le fichier `training.json` du modèle de projet : `rollout_steps` 1024, `minibatch` 256, `epochs` 4, `actor_learning_rate` 0.0003, `critic_learning_rate` 0.001, `target_kl` 0.02, `max_gradient_norm` 0.5, `entropy_coefficient` 0.005.

## 6. Ce qu'il faut surveiller

**Les récompenses.** `ppokit-run rewards --project . --last 20` après l'entraînement :

```
Updates 61-80: 61440 steps, 3300 episodes
  channel                 weight   step mean      |step|   share    active     episode  discounted     corr
  Spread                       1     0.09183      0.1166     69%      100%        1.71       1.617    0.950
  AllCovered                   1      0.0521      0.0521     31%      5.2%        0.97      0.8236    0.230
  Crowding                     1   -0.001202    0.001202    0.7%      6.0%    -0.02236    -0.02057   -0.115
  No verdict: every channel looks reasonable over these updates.
```

`Spread` augmente d'abord (les agents s'approchent des cibles), puis `AllCovered` apparaît (ils terminent), tandis que `Crowding` reste faible.

**La Time machine.** Construisez la chronologie, puis ouvrez-la dans Studio (Training → Time machine) ou dans le Viewer :

```sh
ppokit-run timeline --xray --project . --suite squad_validation
```

```
Timeline of 'squad_validation': 9 snapshots, 32 episodes each.
update 0: mean return -0.545314, not passed
update 10: mean return 0.650285, not passed
...
update 70: mean return 2.50749, not passed
update 80: mean return 2.65466, passed
```

```sh
T=checkpoints/timeline/squad_validation
ppokit-viewer --view squad_visualiser --replay $T/00000000.ppkr --replay-label "update 0" --replay $T/00000080.ppkr --replay-label "update 80"
```

Dans PowerShell :

```powershell
$T = "checkpoints/timeline/squad_validation"
ppokit-viewer --view squad_visualiser --replay "$T/00000000.ppkr" --replay-label "update 0" --replay "$T/00000080.ppkr" --replay-label "update 80"
```

À la mise à jour 0, les agents restent groupés et couvrent 0 cible sur 3. Les agents trop proches d'un coéquipier sont entourés de rouge. À la mise à jour 80, ils se répartissent et chaque cible devient verte. Appuyez sur X pour afficher la Decision X-ray et sur Tab pour changer d'agent : vous voyez ce que cet agent a vu (ses valeurs `target_lead`), l'action qu'il a choisie et, pour le dernier instantané seulement, la valeur donnée par le critique.

**Vérifier l'enregistrement.** Avant de tirer des conclusions d'une X-ray, vérifiez qu'elle correspond bien à la politique, pour chaque agent et pour le critique :

```sh
ppokit-run eval --project . --suite squad_validation --model LATEST --replay --xray
ppokit-run xray-audit --project . --policy checkpoints/policy.ppokit --xray-file checkpoints/evaluation_squad_validation.xray --expected-episodes 32
```

```
{"policy_sha256":"0c00236b...","xray_sha256":"1a9f773c...","task_contract":"","update":80,"records":384,"episodes":32,"decisions":1056,"agent_decisions":[352,352,352],"critic_values_checked":true}
```

Le code de sortie 0 signifie que les 1056 décisions ont été reproduites, 352 pour chacun des trois agents. `critic_values_checked` indique que les valeurs du critique l'ont été aussi. Détails : [`xray-audit`](../reference/cli.md#xray-audit).

**L'équipe n'apprend pas ?** Suivez [Mon agent n'apprend pas](../guides/why-not-learning.md). Pour enregistrer les sondes (Probes) d'une équipe, cochez **Training → Settings → Show N advanced settings → Probe the network blocks**.

**L'export.** `ppokit-run export` écrit l'acteur exécuté par un agent, ensembles et attention compris, dans un seul en-tête C99 : gardez un état par agent (voir [Exporter et distribuer votre agent](../guides/ship-your-agent.md)).

## 7. L'adapter à votre projet

- Gardez au moins un canal de récompense commun.
- `team_critic.features` désigne un bloc vectoriel de l'acteur. Les groupes `own`, `team_mean` et `team_max` de `"critic"`, dans `task.json`, prennent sa largeur.
- Le critique d'une équipe ne garde aucune mémoire : un bloc `gru` ou `lstm` y est refusé. Placez la mémoire dans l'acteur. `team_critic.features` peut venir après elle.
- L'équipe peut changer de taille entre deux épisodes (à une étape du curriculum), mais pas pendant un épisode.

---

← [PPO pas à pas](ppo-step-by-step.md) · [Toute la documentation](../README.md)

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
