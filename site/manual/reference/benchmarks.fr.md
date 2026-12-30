# Résultats de référence et normes

[Documentation](../README.md) › Reference

PPOStudio sur les tâches publiques du domaine, à côté des scores que d'autres bibliothèques ont publiés, et sa situation par rapport à
trois normes. Les scores de la version actuelle sont sur la [page d'accueil](../../index.html#benchmarks), et tous les
entraînements sont dans [benchmarks.json](../../benchmarks.json).

## Les tâches et les références

| Tâche | Agents | Pas | Score publié | Source |
|---|---:|---:|---|---|
| CartPole-v1 | 1 | 500 000 | 490,04 ± 6,12 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Acrobot-v1 | 1 | 500 000 | -86,36 ± 1,32 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| CartPole-v1, DQN | 1 | 500 000 | 488,69 ± 16,11 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/dqn/) |
| Acrobot-v1, DQN | 1 | 500 000 | -91,54 ± 7,2 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/dqn/) |
| LunarLander-v3 | 1 | 1 000 000 | 242,12 sur 1 entraînement (± 31,82 entre ses parties), avec la version 2 | [SB3 Zoo](https://github.com/DLR-RM/rl-baselines3-zoo/blob/master/benchmark.md) |
| HalfCheetah-v4 | 1 | 1 000 000 | 1442,64 ± 46,03 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Hopper-v4 | 1 | 1 000 000 | 2382,86 ± 271,74 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Walker2d-v4 | 1 | 1 000 000 | 2287,95 ± 571,78 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Pendulum-v1, SAC | 1 | 20 000 | -157,00 sur 1 entraînement (± 88,71 entre ses parties) | [SB3 Zoo](https://github.com/DLR-RM/rl-baselines3-zoo/blob/master/benchmark.md) |
| HalfCheetah-v4, SAC | 1 | 1 000 000 | 9634,89 ± 1423,73 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Hopper-v4, SAC | 1 | 1 000 000 | 2310,46 ± 342,82 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Walker2d-v4, SAC | 1 | 1 000 000 | 3591,45 ± 911,33 sur 3 entraînements | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Simple Spread | 3, MAPPO | 1 000 000 | -133,54 ± 3,08 (intervalle à 95 %) sur 5 entraînements de 20 000 000 pas | [EPyMARL](https://arxiv.org/abs/2006.07869) |

Nous recopions les scores publiés. Nous n'exécutons pas nous-mêmes les autres bibliothèques.

## Comment un score est établi

1. Dix agents apprennent chaque tâche, en partant de rien, avec dix graines différentes. Le nombre de pas et les réglages sont fixés à l'avance.
   Rien n'est arrêté avant la fin, et aucune graine n'est écartée. Une mesure a été corrigée après coup, pour Simple Spread : voir plus bas.
2. Le score est celui qu'utilise sa référence. CleanRL retient les 100 dernières parties de l'entraînement : pour ses tâches, nous prenons les dernières mises à jour qui contiennent au moins 100 parties.
   Les agents explorent encore un peu dans ces parties, tout comme ceux d'EPyMARL pendant leurs examens : Simple Spread suit la même
   règle. Pour LunarLander et Pendulum, l'agent entraîné joue 100 parties qu'il n'a jamais vues, sans explorer, comme le fait le SB3 Zoo.
3. Le test t de Welch, au niveau de 95 %, compare nos dix scores avec la moyenne, l'écart type et le nombre d'entraînements publiés :
   **au-dessus**, **en dessous**, ou **pas de différence prouvée** quand l'écart est plus petit que sa marge. Ce dernier verdict ne
   dit pas que les deux sont égaux : avec trois entraînements publiés, seul un grand écart peut être prouvé. Avec onze comparaisons, un petit écart peut aussi apparaître par hasard : lisez avec prudence un « au-dessus » isolé. LunarLander et Pendulum
   ont une référence faite d'un seul entraînement, qui ne donne aucun verdict : nous comptons les agents qui réussissent la tâche, à partir de 200 pour LunarLander et de -200 pour Pendulum.

Sur le graphique, chaque trait fin est un entraînement. Le trait blanc est la moyenne, et la bande est son intervalle à 95 % (Student), calculé à partir de
l'écart type entre les entraînements. L'échelle commence au score d'actions prises au hasard. Deux bandes peuvent se chevaucher un peu alors que l'écart
est prouvé : le test regarde l'écart lui-même.

Ce comparatif tourne sur GitHub à chaque nouvelle version, avec les paquets que vous téléchargez, et publie ses scores
quels qu'ils soient. Un score en dessous de sa référence fait passer l'exécution au rouge.
[Le banc d'essai](https://github.com/benoitfragit/ppostudio-production/tree/main/benchmarks) est public :

```sh
python -m pip install -r benchmarks/requirements.txt
python benchmarks/get_sdk.py sdk
python benchmarks/run.py --sdk sdk --out results.json
```

## Ce qui n'est pas identique

Être au-dessus d'une référence ne prouve pas que PPOStudio est meilleur que cette bibliothèque en général. Les réglages et la taille
des réseaux sont ceux que publient CleanRL et le SB3 Zoo, avec les différences suivantes :

- Le taux d'apprentissage de PPO reste constant. CleanRL le fait baisser jusqu'à zéro pendant l'entraînement.
- Sur les tâches MuJoCo, PPOStudio normalise les valeurs avec `value_normalization: "running"`. CleanRL met les récompenses à l'échelle
  et les écrête.
- DQN utilise la perte quadratique (`"loss": "squared"`, depuis la version 2.3), comme CleanRL. Avec `"huber"`, la valeur par défaut de PPOStudio, il n'apprend pas CartPole
  avec ces réglages : 9,6 au lieu de 489.
- SAC apprend 256 fois après chaque bloc de 256 pas. CleanRL apprend une fois après chaque pas, avec le même nombre de corrections au total.
- Les scores publiés ont quelques années. Les versions actuelles de Gymnasium et de MuJoCo sont plus récentes, et LunarLander est passé de la version 2
  à la version 3.
- Les écarts types publiés viennent de trois à cinq entraînements, et sont peut-être calculés avec une formule qui les rend un peu
  plus petits. Une fois cette correction faite, aucun verdict ne change.
- Notre score sur Simple Spread a d'abord été comparé sans exploration (-123,5, « au-dessus »). Dans son code actuel, le MAPPO d'EPyMARL tire encore ses actions
  au hasard pendant ses examens : nous comparons donc maintenant le score avec exploration, et il n'y a pas de différence prouvée.
- Sur Simple Spread, les réglages sont les nôtres, choisis sur d'autres graines. Le facteur d'actualisation vaut 0.9 au lieu du 0.99 habituel : avec 0.99, les valeurs changent tellement pendant
  l'entraînement que la normalisation `running` suit trop lentement, et les agents apprennent beaucoup moins. La
  référence s'entraîne vingt fois plus longtemps et garde le meilleur moment de son entraînement ; nous prenons le dernier.

Un comparatif sur huit petites tâches dit que l'apprentissage fonctionne comme il le doit. Il ne dit rien de votre projet : mesurez-le
avec un [examen](cli.md).

## L'audit avant chaque version

Depuis la version 2.3.1, chaque version est auditée juste avant sa publication, sur le SDK Linux 64 bits que vous téléchargez. Quand un contrôle échoue, la
version n'est pas publiée. Les résultats sont sur la [page d'accueil](../../index.html#audit), et tous les nombres sont dans [quality.json](../../quality.json).

| Contrôle | Ce qui doit être vrai |
|---|---|
| Stable-Baselines3 | À partir des mêmes poids et des mêmes pas, PPO et DQN modifient les poids de la même façon que le code non modifié de [Stable-Baselines3](https://github.com/DLR-RM/stable-baselines3) |
| PyTorch | De la même façon pour les blocs du réseau, les mémoires, les variantes de DQN et MAPPO, par rapport à des formules écrites à part avec PyTorch |
| Erreurs volontaires | Quatre erreurs connues, placées dans la référence, sont détectées. Une comparaison qui ne peut pas échouer ne prouve rien |
| C exporté | Il se compile sans avertissement, et prend les mêmes décisions que le réseau |
| Même graine | Le même modèle au bit près, quel que soit le nombre de threads, avec ou sans AVX |
| Modèle altéré | `train`, `eval`, `play` et `export` refusent un modèle modifié après son enregistrement |
| Entraînements arrêtés de force | Un entraînement arrêté de force pendant qu'il enregistre reprend à partir de sa dernière sauvegarde |
| Fichiers endommagés | Un fichier endommagé est refusé, sans plantage ni exécution sans fin |
| Mémoire | Un long entraînement n'occupe pas de plus en plus de mémoire |

« De la même façon » signifie un écart inférieur à un dix-millième de la mise à jour : les arrondis laissent environ deux millionièmes.

L'audit n'ouvre pas Studio, et ne tourne pas sous Windows, où les paquets sont seulement essayés. C'est notre propre audit, avec des références connues : **ce n'est pas une certification**.

## MISRA C : l'agent exporté

Le C que PPOStudio exporte est vérifié par rapport à MISRA C:2012 avec cppcheck, avec trois écarts, tous expliqués dans
[Exporter et distribuer votre agent](../guides/ship-your-agent.md). cppcheck ne couvre qu'une partie des règles. C'est une vérification, pas une certification.

## SPDX : ce que contiennent les paquets

SPDX (ISO/IEC 5962) est le format normalisé de la liste des composants d'un programme, avec leurs versions, leurs origines et
leurs licences : [la liste pour le SDK 2.6.1](../../sbom/ppostudio-sdk-2.6.1-linux-x64.spdx.json). Elle contient tous les éléments minimaux que demande
la NTIA, ce qui est vérifié avec son outil `ntia-conformance-checker`.

## ISO/IEC 25059 : où nous en sommes

ISO/IEC 25059:2023 liste les qualités à examiner dans un système qui utilise l'IA. Voici notre propre revue de ce que la norme ajoute
pour l'IA, faite sans auditeur. **Ce n'est pas une certification, et PPOStudio ne prétend pas être conforme.**

| Qualité | État | Ce qui existe, et ce qui manque |
|---|---|---|
| Exactitude fonctionnelle | Couverte | Des examens sur des parties jamais vues pendant l'entraînement, et ce comparatif à chaque version |
| Adaptabilité fonctionnelle | En partie | Un entraînement reprend, avec de nouveaux réglages ou une étape plus difficile. L'agent exporté n'apprend jamais tout seul |
| Contrôlabilité par l'utilisateur | Couverte | Mettre en pause, arrêter, reprendre et changer les réglages pendant l'entraînement, depuis Studio |
| Transparence | En partie | Des formats de fichier ouverts, tous les nombres d'un entraînement sur le disque, le réseau dessiné. Pas de fiche écrite sur les données et les limites de chaque agent |
| Robustesse | En partie | Plusieurs graines, et une copie exacte entre l'entraînement et le C exporté. Pas de test normalisé avec des observations bruitées ou défaillantes |
| Capacité d'intervention | En partie | Un entraînement peut être arrêté à tout moment. Une fois l'agent livré, l'arrêter est le rôle de votre programme |
| Risques sociétaux et éthiques | Non couverts | Ils dépendent de ce que vous faites de l'agent : évaluez-les pour votre produit |
