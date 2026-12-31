# Mon agent n'apprend pas

[Documentation](../README.md) › Guides

Suivez ces étapes dans l'ordre : chacune prend plus de temps que la précédente, et la plupart des problèmes s'arrêtent aux deux premières. Les commandes utilisent le projet `mypong` du [démarrage rapide](../tutorials/quickstart.md), dans un terminal qui trouve `ppokit-run` (le début du démarrage rapide explique comment faire). Lancez-les depuis le dossier qui **contient** `mypong` : si vous êtes encore dedans, faites d'abord `cd ..`.

**Vérifiez d'abord le jeu lui-même** : `ppokit-run check --project mypong`, ou **Environment → Check environment** dans Studio. Cette vérification nomme les observations qui ne changent jamais et les récompenses jamais reçues. [Déboguer votre IA](../tutorials/debug-your-ai.md) montre un exemple complet, pas à pas, sur un projet qui contient trois erreurs.

| Étape | Question | Outil | Dans Studio |
|---|---|---|---|
| 1 | À quoi ressemble l'entraînement ? | `report` | Training → Progress → ... → Open report |
| 2 | La récompense dit-elle ce que je veux ? | `rewards` | Training → Progress → Rewards |
| 3 | Une couche du réseau est-elle bloquée ? | `train --probe-every` | Training → Progress → Probes |
| 4 | Mon changement a-t-il aidé cet entraînement ? | `compare` | Training → Progress → Compare |
| 5 | Aide-t-il aussi sur d'autres graines ? | `sweep` avec une `reference` | Training → Settings → Try a change... |
| 6 | L'ordinateur peut-il chercher à ma place ? | `tune` | Training → Settings → Find good settings |

## 1. Lire le rapport

```sh
ppokit-run report --project mypong
```

**Dans Studio**, ouvrez **Training → Progress**, puis le menu **...** et **Open report**. Les deux écrivent une seule page, `mypong/checkpoints/report.html` : un verdict, les courbes avec la signification de chacune, et le **Learning assistant**. Cet assistant cherche des schémas connus dans les dernières mises à jour. Sur un entraînement sans problème, comme devrait l'être celui de `mypong`, il n'en trouve aucun. Voici ce qu'il a dit d'un entraînement réel d'un autre projet, un avion qui restait à 15 % d'atterrissages réussis :

```
1. Narrow action distribution may limit exploration. [...] Suite validation failed stopped.rate >= 0.92
at 6 evaluations in a row, updates 350-400, with no clear change [...] Test: restart from the same
checkpoint with a higher entropy coefficient or minimum deviation, on paired seeds.
```

Il dit ce qu'il a vu, puis quel test le confirmerait. Prenez sa réponse comme une piste, pas comme une conclusion : les étapes 4 et 5 font ce test. Pour juger un plateau, l'assistant a besoin d'évaluations pendant l'entraînement. La suite de validation des modèles de projet les fournit.

« No known problem pattern » ne prouve pas que tout va bien. Fiez-vous à l'évaluation : si `success.rate` n'est pas au niveau voulu, continuez.

## 2. Vérifier la récompense

```sh
ppokit-run rewards --project mypong --last 20
```

```
  channel                 weight   step mean      |step|   share    active     episode  discounted     corr
  Hit                          1     0.01289     0.01289     92%      1.3%       3.941       1.133    0.412
  Miss                         1   -0.001074    0.001074    7.7%      0.1%     -0.3235     -0.1017    0.235
  Hit (dominant): Dominant: 92% of the reward. The other channels hardly matter next to it; check their weights.
```

Ici, « dominant » est normal : frapper la balle **est** le but de Pong. C'est un problème quand le canal dominant n'est pas ce que vous voulez le plus.

Un canal « never active » n'enseigne rien. « Contradictory » signifie que le canal baisse quand l'épisode se passe bien. Le sens de chaque verdict est donné dans [l'analyseur de récompenses](training-stability.md#lanalyseur-de-récompenses-ppokit-run-rewards).

## 3. Regarder dans le réseau

```sh
ppokit-run train --project mypong --updates 50 --probe-every 10
```

Toutes les 10 mises à jour, l'entraînement mesure aussi chaque bloc : la taille de ses sorties, le nombre de sorties saturées, la quantité de gradient qui lui parvient. Ouvrez le projet dans Studio, puis **Training → Progress → Probes**. Une couche presque entièrement saturée, ou qui ne reçoit presque aucun gradient, a cessé d'apprendre.

Quand vous entraînez depuis Studio, un projet créé avec `ppokit-new` enregistre déjà ces sondes. Pour un projet plus ancien, cochez **Launch settings → Advanced settings → Probes**. Une équipe n'accepte pas `--probe-every` : cochez plutôt **Training → Settings → Advanced settings → Probe the network blocks**.

## 4. Changer une seule chose et comparer

Copiez le projet, changez **un seul** réglage dans la copie, et donnez aux deux le même nombre de mises à jour :

```sh
cp -r mypong mypong-fast
# In mypong-fast/training.json: "actor_learning_rate": 0.0009 instead of 0.0003
ppokit-run train --project mypong --fresh --until-update 150
ppokit-run train --project mypong-fast --fresh --until-update 150
ppokit-run eval --project mypong --suite mypong_validation --model LATEST
ppokit-run eval --project mypong-fast --suite mypong_validation --model LATEST
ppokit-run compare --project mypong --project mypong-fast --suite mypong_validation --html > comparison.html
```

`--fresh` repart de zéro. L'entraînement précédent est conservé dans `checkpoints/archive/`.

L'évaluation de `mypong-fast` se termine par « not passed » et par le code de sortie 3 : c'est son résultat, pas une erreur.

`comparison.html` superpose les courbes et dit ce qui peut être comparé (A est le premier projet). Les lignes les plus importantes :

```
Comparable observations. Learning advantage undetermined.
Return seed by seed: B higher on 0 of 8 evaluation seeds, A higher on 8, equal on 0. Median difference B - A -3.875.
success.rate A 1.0 / B 0.25
```

`success.rate` est la réussite définie par la tâche. Ne la confondez pas avec `success_rate`, qui compte tous les épisodes terminés avant la limite de temps, gagnés ou perdus.

Ici, le taux d'apprentissage plus élevé a donné un moins bon agent. Mais chaque réglage n'a été entraîné qu'**une fois** : une autre graine d'entraînement pourrait dire le contraire. C'est pourquoi la page répond « undetermined », et pourquoi l'étape 5 existe.

## 5. Recommencer sur plusieurs graines

**Dans Studio**, ouvrez **Training → Settings** et cliquez sur **Try a change...** Choisissez le réglage et la valeur à essayer, puis cliquez sur **Try it on 8 seeds**. Studio entraîne la valeur actuelle et la nouvelle sur les mêmes graines. Sur `mypong`, cela prend moins d'une minute, puis Studio répond :

```
Learning rate 0.0006 is worse than 0.0003.
Better on 1, worse on 6, equal on 1 of 8 seeds (success.rate on 'mypong_validation' after 150 updates, median difference -0.1094; p 0.0469). Keep 0.0003.
```

Pour savoir laquelle apprend **plus vite**, et non laquelle finit mieux, réglez **Compare** sur « how soon it passes » (en ligne de commande, ajoutez `"rank_by": "first_pass_update"` au fichier ci-dessous). Prévoyez au moins 300 mises à jour sur `mypong` : un entraînement qui ne réussit jamais ne dit rien de la vitesse.

Quand la nouvelle valeur est meilleure, un bouton **Use** la place dans vos réglages. Sinon, vos réglages ne changent pas.

**Avant de l'utiliser, cliquez sur Confirm on 8 new seeds.** Une valeur choisie parce qu'elle a gagné a peut-être seulement eu de la chance. La même comparaison est refaite sur des graines qu'aucun essai n'a utilisées, et la réponse commence par *Confirmed* ou *Not confirmed*.

Cela arrive vraiment. Nous avons voulu aider un agent qui pilote un avion et qui restait souvent bloqué au début. Nous avons augmenté son écart minimal (`minimum_log_std`) pour qu'il continue d'explorer :

| | Entraînements par valeur | Quitte la première étape | p |
|---|---|---|---|
| Premier essai | 18 | 31 % plus tôt | 0,034 |
| Nouvelles graines | 20 | 8 % plus tard | 0,73 |

Le premier essai seul aurait fait changer le réglage pour rien. Explorer davantage peut quand même aider votre projet : essayez, puis confirmez.

**En ligne de commande**, vous pouvez aussi comparer plusieurs réglages ou plusieurs poids de récompense à la fois. Décrivez les réglages dans un fichier, `rate.json`, à côté du projet :

```json
{
  "schema": "ppokit.sweep/1",
  "updates": 150,
  "seeds": [1, 2, 3, 4, 5, 6, 7, 8],
  "suite": "mypong_validation",
  "settings": [
    { "name": "base" },
    { "name": "fast", "ppo": { "actor_learning_rate": 0.0009 } }
  ],
  "reference": { "settings": "base" }
}
```

```sh
ppokit-run sweep --project mypong --spec rate.json --parallel 4
```

```
  rank settings             weights          seeds failed      mean    median       std       min       max      steps/s
  1    base                 base                 8      0    0.7969     0.875    0.2315    0.4062         1    3.762e+04
  2    fast                 base                 8      0    0.6172    0.6406    0.4025    0.0625         1    3.729e+04
Against base / base, training seed by training seed (a failed seed is worse than any score):
  fast / base: no difference shown (better on 3, worse on 4, equal on 1; median difference -0.1719; p 0.375)
```

À l'étape 4, le taux plus élevé semblait nettement moins bon. Sur 8 graines d'entraînement, il gagne trois fois et perd quatre fois : rien n'est prouvé, gardez donc votre réglage. Pour confirmer un « better », relancez le même fichier avec d'autres `seeds`, sous un autre nom. Pour lire les autres réponses : [La différence dépasse-t-elle le hasard ?](../reference/cli.md#la-différence-dépasse-t-elle-le-hasard)

## 6. Laisser l'ordinateur chercher

```sh
ppokit-run tune --project mypong --suite mypong_validation --parallel 4
```

Il essaie vos réglages et 14 variantes, et vous dit si l'une d'elles les bat de plus que le hasard des graines ([`tune`](../reference/cli.md#tune)). Sa dernière ligne est la réponse. Sur `mypong` :

```
Your current settings stay (success.rate 0.2656 after 90 updates): the best other candidate, gamma_long (0.2812), leads by 0.01562, not more than the noise of the seeds (0.9903): nothing to change.
```

## L'agent regarde-t-il ce qu'il faut ?

Dans Studio, ouvrez **Training → Time machine → Try another input...**, choisissez une entrée qui devrait compter et modifiez-la à n'importe quel moment d'un enregistrement. Si l'action et ses probabilités ne bougent pas, l'agent ignore cette entrée à ce moment-là : vérifiez que son unité et sa plage sont raisonnables dans `task.json` ([comment cela fonctionne](../reference/studio.md#training-time-machine)).

## L'agent doit-il se souvenir de quelque chose ?

Posez-vous la question : avec seulement les nombres que l'agent voit **maintenant**, pourriez-vous jouer ? Si l'information utile a été montrée plus tôt et n'est plus visible, aucune récompense ni aucun réglage n'y changera rien. Ajoutez-la à l'observation, ou donnez une mémoire au réseau : un bloc `gru` ou `lstm`. La mémoire est là et l'agent n'apprend toujours pas ? `sequence_length`, dans `training.json`, doit être plus long que le nombre de pas à retenir. [Donner une mémoire à une IA](../tutorials/storm-lstm.md) montre les deux, avec des mesures.

## Toujours bloqué ?

Commencez par rendre la tâche plus facile avec un [curriculum](../reference/project-files.md#curriculumjson), puis regardez les options de stabilité dans [Stabiliser l'entraînement](training-stability.md). Pour un message d'erreur plutôt qu'un mauvais score : [Messages d'erreur](troubleshooting.md).

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
