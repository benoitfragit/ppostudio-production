# Stabiliser l'entraînement

[Documentation](../README.md) › Guides

Cette page présente les options qui rendent l'entraînement de PPO et de MAPPO plus stable, et les deux outils qui vous disent si vous en avez besoin : `ppokit-run rewards` et `ppokit-run sweep`.

**Tout ici est facultatif.** Si aucune de ces clés n'est présente dans `training.json`, `task.json` ou `network.json`, un projet s'entraîne, se charge et s'évalue exactement comme avant : mêmes octets dans les sauvegardes, même journal, mêmes enregistrements.

Commencez simplement. Entraînez avec les valeurs par défaut, lisez les verdicts de santé ([PPO pas à pas](../tutorials/ppo-step-by-step.md)), puis activez une seule option à la fois, en la vérifiant par un balayage sur plusieurs graines.

## Résumé

| Option | Fichier et clé | Défaut | Effet |
|---|---|---|---|
| Normalisation des observations | `task.json`, groupe d'observation, `"normalize"` | absente (`none`) | entrées de l'acteur centrées et mises à l'échelle |
| Normalisation des cibles de valeur | `training.json` `ppo.value_normalization` | `none` | le critique apprend des scores normalisés |
| Écrêtage de la valeur | `ppo.value_clip` | `0` (inactif) | V reste proche de V_old |
| Taux d'apprentissage de l'acteur adapté au KL | `ppo.learning_rate_schedule` | `constant` | `kl_adaptive` : ÷1,5 ou ×1,5 |
| Bornes du taux adaptatif | `ppo.minimum_actor_learning_rate`, `ppo.maximum_actor_learning_rate` | `1e-6`, `1e-2` | |
| Planification de l'entropie | `ppo.entropy_schedule`, `ppo.final_entropy_coefficient`, `ppo.entropy_schedule_updates` | `constant`, `0`, `1000` | `linear` ou `exponential` |
| Garde-fou KL | `ppo.target_kl` | `0` (inactif) | un lot au-delà de 1,5 × la cible saute sa correction de l'acteur |
| Écrêtage du gradient | `ppo.max_gradient_norm` | `0` (inactif) | borne la norme globale du gradient d'un pas d'optimisation |
| Initialisation orthogonale | racine de `network.json`, `"initialization"` | `uniform` | `orthogonal` |
| Canal de récompense fondé sur un potentiel | `task.json` `rewards.<channel>.potential` | `false` | façonnage γΦ(s′) − Φ(s) |

Les mesures du journal qui les accompagnent sont `actor_gradient_norm`, `critic_gradient_norm`, `effective_actor_learning_rate`, `effective_critic_learning_rate`, `effective_entropy_coefficient`, `value_clip_fraction`, `value_mean`, `value_deviation` et `normalization_kl`. Elles ont le même sens dans PPO et dans MAPPO. L'aide de Studio décrit chacune d'elles.

Les durées (`decide_seconds`, `environment_seconds`, `record_seconds`, `collection_seconds`, `update_seconds`, `environment_steps_per_second`) sont écrites dans un objet `timing` séparé du journal. Elles dépendent de la machine et n'entrent dans aucune comparaison de déterminisme.

## Normalisation des observations

Dans `task.json`, chaque groupe de l'observation de l'acteur peut porter la clé `"normalize"` :

```json
"speed": { "fields": ["airspeed", "climb"],
           "normalize": { "mode": "fixed", "center": [100, 0], "scale": [50, 5], "clip": 3 } },
"red":   { "set": { "capacity": 4, "fields": ["x", "y", "alive"], "mask": "alive" },
           "normalize": "running" }
```

- `"none"` : rien (comme sans la clé).
- `"fixed"` : vous donnez `center` et `scale` (un seul nombre, ou un par champ). Aucun état appris.
- `"running"` : moyenne et variance courantes par champ, communes à toutes les entités d'un ensemble (une entité est normalisée de la même façon quelle que soit sa place).
- Options : `clip` (10 par défaut), `epsilon` (1e-8 par défaut, ajouté à la variance), `exclude` (noms ou indices des champs laissés bruts).

Formule : `x' = clamp((x − center) / scale, −clip, +clip)`, calculée en double précision. Restent bruts : le champ de présence (`mask`) d'un ensemble, les entités absentes (leurs zéros de remplissage ne sont pas déplacés) et, en mode `running`, un champ tant que deux valeurs n'ont pas été vues.

**Quand les statistiques changent.** Les statistiques du mode `running` changent à un moment déterministe de chaque mise à jour : à la fin, après l'optimisation. La collecte suivante et la mise à jour suivante lisent les statistiques avec lesquelles la politique a été entraînée. Le décalage de la politique que cela provoque est mesuré (`normalization_kl`). Dans MAPPO, le taux adapté au KL l'ajoute au KL de la mise à jour.

**Portée.** Seule l'observation de l'acteur est normalisée. La clé est refusée dans les sections `critic` et `world`, et sur un groupe qui sert de masque d'action catégorielle. Dans MAPPO, `running` est refusé pour un acteur avec mémoire.

**Compatibilité.** La normalisation ne fait pas partie du contrat de l'environnement : aucune bibliothèque d'environnement n'est à recompiler. Elle fait partie de l'identité du modèle : un modèle entraîné sur des observations brutes est refusé, avec un message explicite, si `task.json` se met à normaliser, et inversement. Les statistiques du mode `running` sont enregistrées dans la sauvegarde (section `observation_statistics`, dans le fichier de la politique et dans le fichier d'entraînement) et relues à l'identique. Une sauvegarde dont les statistiques sont invalides est signalée comme endommagée, jamais réinitialisée.

## Critique : normalisation et écrêtage de la valeur

`"value_normalization": "running"` : le critique apprend le score sur une échelle normalisée. Sa sortie `v` représente `mean + deviation × v`. Tout ce qui est en dehors du critique garde l'échelle de l'environnement : la collecte, GAE et l'amorçage lisent la valeur dénormalisée, et les récompenses ne sont jamais remises à l'échelle. Les statistiques sont publiées une fois par mise à jour, après GAE et avant le premier passage.

`value_clip > 0` ajoute l'écrêtage de la valeur de PPO : `max((v − c)², (V_old + clamp(v − V_old, ±value_clip) − c)²)`, sur la même échelle normalisée. `value_clip_fraction` est la part des échantillons où le terme écrêté l'emporte.

Non implémenté : PopArt. Il faudrait aussi transformer les moments d'Adam, ce que PPOKit ne fait pas.

## Taille des corrections

**Taux d'apprentissage adapté au KL** (`"learning_rate_schedule": "kl_adaptive"`, demande `target_kl > 0`). Après chaque mise à jour, le KL approximatif moyen sur les échantillons de l'acteur est comparé à `target_kl` :

- KL > 2 × cible : taux ÷ 1,5 ;
- KL < cible / 2 : taux × 1,5 ;
- sinon, inchangé ;

puis le taux est borné à `[minimum_actor_learning_rate, maximum_actor_learning_rate]`. Le taux courant fait partie de l'état de l'entraînement : un entraînement repris continue avec lui. Le garde-fou KL ne change pas. Le taux du critique ne suit jamais le KL de l'acteur.

**Planification de l'entropie** (`"entropy_schedule": "linear"` ou `"exponential"`) : le coefficient passe de `entropy_coefficient` à `final_entropy_coefficient` en `entropy_schedule_updates` mises à jour, puis y reste. `exponential` exige deux coefficients positifs. Le coefficient ne dépend que du nombre de mises à jour effectuées : un entraînement repris prend la même valeur qu'un entraînement continu.

## Initialisation orthogonale

`"initialization": "orthogonal"` à la racine de `network.json` : chaque couche dense (`dense`, `mlp` et les têtes) reçoit une matrice orthogonale multipliée par un gain, et des biais nuls. Gains : √2 après ReLU, 5/3 après tanh, 1 sans activation, **0,01** pour la tête de la politique et **1** pour la tête de valeur. Les autres blocs gardent l'initialisation uniforme (±1/√fan_in).

Elle ne change que les poids de départ d'un nouvel entraînement. Elle ne fait pas partie de l'empreinte du graphe : une sauvegarde existante se charge à l'identique.

## Le profil écrit par `ppokit-new`

Le modèle de projet par défaut (`reach`) écrit ce `training.json` :

| Clé | Valeur |
|---|---|
| `rollout_steps` | 512 |
| `minibatch` | 64 |
| `epochs` | 4 |
| `clip` | 0.2 |
| `lambda` | 0.95 |
| `actor_learning_rate`, `critic_learning_rate` | 3e-4 |
| `target_kl` | 0.01 |
| `max_gradient_norm` | 0.5 |
| `entropy_coefficient` | 0.01 |

Les autres modèles de projet diffèrent un peu ([Modèles de projet](../reference/templates.md)). Les options de cette page (normalisation, taux adaptatif, planification de l'entropie, initialisation orthogonale) restent à leur valeur par défaut : activez-les projet par projet, quand un balayage a montré qu'elles aident ce projet.

## Récompenses

### Canal fondé sur un potentiel

`"potential": true` sur un canal de `task.json` : l'environnement donne le potentiel Φ(s) de l'état atteint, et `ppokit-run` (pendant l'entraînement seulement) le remplace par `γ Φ(s′) − Φ(s)`, avec le `gamma` de l'entraînement. Φ(s₀) vaut 0 au début d'un épisode. Un agent terminé ou sorti de l'épisode prend Φ(s′) = 0. Une troncature garde `γ Φ(s′)`. Ce façonnage conserve la politique optimale (Ng, Harada et Russell, 1999) tant que Φ ne dépend que de l'état. En évaluation et en jeu, le canal est transmis tel quel.

### L'analyseur de récompenses : `ppokit-run rewards`

```
ppokit-run rewards --project . --last 20
```

Il lit le journal et donne, pour chaque canal et chaque étape du curriculum : la part du signal, la moyenne, la variance, le minimum et le maximum, la part des pas actifs, la somme actualisée moyenne par épisode, la corrélation avec le score, les valeurs non finies, puis les verdicts. Sous 100 pas, seul « non-finite » est donné :

| Verdict | Condition |
|---|---|
| non-finite | au moins une valeur NaN ou infinie (écartée des chiffres) |
| never active | aucune valeur non nulle |
| dominant | plus de 80 % de la valeur absolue totale, avec un autre canal actif |
| saturated | la même valeur sur au moins 99 % des pas (il n'agit que par la durée de l'épisode) |
| high variance | variance > 90 % de la variance totale, avec moins de 50 % du signal |
| contradictory | corrélation avec le score de l'épisode < −0,5 (il faut 10 épisodes) |

Une sortie réelle, sur un projet Pong entraîné, se trouve dans [le guide de la ligne de commande](../reference/cli.md).

### Contraintes

Non implémenté : un multiplicateur PID-lagrangien (Stooke, Achiam et Abbeel, 2020). Aujourd'hui, une contrainte est un canal de pénalité de poids fixe, réglé par un balayage.

## Comparer des réglages sur plusieurs graines : `ppokit-run sweep`

```
ppokit-run sweep --project DIR --spec FILE [--parallel N] [--resume]
```

```json
{
  "schema": "ppokit.sweep/1",
  "updates": 200,
  "seeds": [1, 2, 3],
  "settings": [ { "name": "base" },
                { "name": "kl", "ppo": { "learning_rate_schedule": "kl_adaptive", "target_kl": 0.01 } } ],
  "suite": "mypong_validation",
  "rank_by": "mean_return",
  "threads": 1,
  "output": "kl.sweep"
}
```

Sur le modèle de projet Pong (`ppokit-run sweep --project mypong --spec kl.json --parallel 2`) :

```
  rank settings             weights          seeds failed      mean    median       std       min       max      steps/s
  1    base                 base                 3      0     4.156     4.531     0.875     3.156     4.781    5.613e+04
  2    kl                   base                 3      0     2.583     3.781     2.102    0.1562     3.812    5.348e+04
```

Ici, le taux adaptatif n'aide pas : gardez les valeurs par défaut.

Chaque essai (réglages × poids × graine) entraîne une **copie** du projet sans ses sauvegardes (`train --fresh --updates N`), l'évalue séparément (`eval --suite S --model LATEST`) et écrit `result.json`. La copie contient de vrais fichiers là où le projet a des liens symboliques, et ne doit écrire que dans son propre dossier ([Copies d'un projet](../reference/cli.md#copies-dun-projet)). `summary.json` et `summary.txt` classent les configurations d'abord par nombre de graines en échec, le plus petit en tête (une graine en échec est un essai qui ne donne aucun score), puis par la moyenne du critère sur les graines évaluées (avec la médiane, l'écart type, le minimum, le maximum, le score moyen, les seuils franchis, les transitions et les transitions par seconde) : une graine en échec pénalise sa configuration.

- Le projet source n'est jamais modifié et rien n'est promu en BEST. Il est copié une seule fois, dans `base/` à l'intérieur de la sortie, et chaque essai copie cet instantané.
- Une sortie qui existe déjà est refusée sans `--resume`, qui ne relance que les essais inachevés. Un second balayage vers une sortie qu'un balayage utilise déjà est refusé.
- Un essai dont l'entraînement s'arrête avant `updates`, sans erreur et sans avoir terminé son curriculum (une limite de temps), est une graine en échec, comptée dans `"stopped_early"`. Un essai dont le curriculum s'est terminé avant `updates` a réussi : il est évalué là où il s'est arrêté, classé comme n'importe quel essai et compté dans `"curriculum_completed"`.
- `output` est relatif au dossier du fichier de description (par défaut `<spec name>.sweep`) et doit être **en dehors du projet**, ou dans un nouveau dossier de son `checkpoints/`.
- Les graines vont de 0 à 4294967295.
- `rank_by` accepte toute mesure donnée par la suite, intégrée ou propre à la tâche. Une variante `weights` entraîne ses copies avec `train --reward-weights` (voir [le guide de la ligne de commande](../reference/cli.md)).

Pour savoir si une différence dépasse le hasard des graines, ajoutez une [`reference`](../reference/cli.md#la-différence-dépasse-t-elle-le-hasard) au fichier de description, avec au moins 6 graines.

Pour une recherche toute faite autour de vos réglages actuels, voyez `ppokit-run tune` dans [le guide de la ligne de commande](../reference/cli.md).

## Notes de compatibilité

- Le journal et les sauvegardes gardent leur format. Les nouveaux champs et les nouvelles sections ne sont écrits que s'ils sont utilisés, et sont lus comme facultatifs.

## Non implémenté

- PopArt et le PID-lagrangien.
- La normalisation des entrées du critique (sections `critic` et `world`).
- La normalisation `running` dans MAPPO avec un acteur à mémoire.
- Dans Studio : la superposition des courbes d'un balayage, et les réglages de normalisation et d'initialisation (modifiez les fichiers JSON).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
