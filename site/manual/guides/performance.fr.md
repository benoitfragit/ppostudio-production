# Performances

[Documentation](../README.md) › Guides

Le temps d'entraînement se partage entre la **collecte** (l'acteur décide, l'environnement avance d'un pas, l'algorithme d'apprentissage enregistre) et la **mise à jour** (les passages de PPO). `ppokit-run bench` mesure les deux, ainsi que la durée d'une décision, sur une copie temporaire du projet.

```sh
ppokit-run bench --project . --updates 3 --json bench.json
```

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

Le modèle de projet `team` (3 agents, attention sur des ensembles) :

```
Benchmark of 'squad' (.): 3 updates, 1 environment, nothing is written into the project.
  collection   62398 environment steps/s  (0.0164 s for 1024 steps)
    decide       0.0078 s  47.2 %
    environment  0.0008 s  4.8 %
    record       0.0079 s  47.9 %
  update       0.1919 s/update  16004 rows/s  (3072 rows)
  inference    1 agent: median 2.35 us, p99 3.39 us; 3 agents: median 7.58 us, p99 19.27 us  (20000 calls)
```

| Ligne | Signification | Si elle domine |
|---|---|---|
| decide | les passes de l'acteur et du critique pendant la collecte | un réseau plus petit, ou plus d'`environments` (une seule passe groupée pour tous) |
| environment | votre `Step` | profilez votre tâche ; avec une bibliothèque d'environnement qui autorise des instances parallèles, `--threads` |
| record | le stockage des transitions (pour une équipe, l'algorithme fait sa mise à jour pendant l'enregistrement) | |
| update | les passages de PPO sur la séance | `--threads`, moins d'`epochs`, un `minibatch` plus grand |
| inference | une décision de la politique déterministe, ce que paierait votre programme | |

Quand `environment` domine, un autre PC peut aussi aider : voir [Partager le travail entre plusieurs PC](../tutorials/several-computers.md). `bench --computers` mesure alors le gain.

Studio affiche la même répartition en direct dans **Training → Progress → Speed**.

## `--threads`

`train --threads auto|N` (et `bench`) fixe le nombre de threads utilisés pour deux choses :

- **Les environnements.** Avec `"environments": N` dans `training.json`, une séance est collectée dans N environnements qui avancent ensemble. Des threads les font avancer quand la bibliothèque d'environnement autorise des instances parallèles. `auto` (la valeur par défaut) chronomètre les premiers pas sur un seul thread, et n'en prend davantage que si les pas coûtent assez cher pour que cela soit rentable. Un environnement en Python n'a besoin d'aucun thread : chaque environnement est un processus à part, et tous jouent leurs pas en même temps.
- **Les mises à jour.** Le réseau en graphe de PPOKit répartit les grandes passes d'une mise à jour entre les threads : couches denses, convolutions, attention et mémoires. Seules les passes d'au moins 2^18 multiplications utilisent des threads : les réseaux des modèles de projet (de largeur 32 ou 64) n'en utilisent jamais et ne créent aucun thread.

**Les threads ne changent jamais les résultats.** Chaque sauvegarde, chaque valeur du journal et chaque action est identique, bit pour bit, avec 1 thread ou avec 4. Chaque somme garde son ordre et reste sur un seul thread.

Avec `environments` > 1, l'acteur et le critique sont calculés une seule fois pour tous les environnements à chaque pas, au lieu d'une fois par environnement : mêmes résultats, plus vite sur les réseaux larges.

## Les instructions du processeur

Depuis la version 2.2, tous les blocs et Adam utilisent les instructions vectorielles du processeur. Les meilleures dont il dispose, AVX-512, AVX2 ou SSE2, sont choisies au démarrage du programme, et toutes donnent les mêmes nombres, bit pour bit. Il n'y a rien à régler. Durée d'une mise à jour, mesurée sur 4 cœurs :

| Projet | 2.1 | 2.2 |
|---|---|---|
| images de 84 x 84 pixels, 3 convolutions, 1024 pas x 4 passages | 80 s | 3,2 s (3,5 s avec AVX2, 5,2 s avec SSE2) |
| storm, un LSTM de 32 | 0,55 s | 0,21 s |
| starteam, petits réseaux | 0,16 s | 0,15 s |

## Threads : gains mesurés

Ces mesures viennent de `ppokit-run bench` sur une compilation Release (GCC 13, sans `-march`), le 2026-12-15, avant la version 2.2 : les mises à jour sont plus rapides aujourd'hui, mais le tableau montre toujours ce qu'apportent les threads. **Machine : 4 cœurs partagés avec un autre agent qui compilait pendant la plupart des mesures.** Chaque chiffre est la médiane de 5 exécutions de `bench`. Sur les petits projets, les différences inférieures à 10 % environ sont du bruit. Vos chiffres seront différents : mesurez sur votre machine.

| Projet | Mesure | `--threads 1` | `--threads auto` (4) |
|---|---|---|---|
| pong (2×32, 1 env) | collecte, pas/s | 460 735 | 464 741 |
| | mise à jour, ms | 6,5 | 6,5 |
| | inférence, µs (médiane) | 0,95 | 0,90 |
| reach-wide (2×256, 8 env, 4096 lignes) | collecte, pas/s | 21 435 | 21 617 |
| | mise à jour, ms | 1064 | 433 |
| | inférence, µs (médiane) | 22,0 | 22,0 |
| team-wide (MAPPO, critique 2×256) | collecte, pas/s | 40 190 | 39 420 |
| | mise à jour, ms | 479 | 235 |
| reach-16x128 (2×128, 16 env, 8192 lignes) | collecte, pas/s | 84 184 | 82 020 |
| | mise à jour, ms | 692 | 341 |

Ce que cela montre :

- Les petits réseaux (ceux des modèles de projet) n'ont pas besoin de threads : une mise à jour prend quelques millisecondes.
- Sur les réseaux larges, `--threads auto` rend la mise à jour 2,1 à 2,65 fois plus rapide sur 4 cœurs. Les calculs de PPO ligne par ligne, les têtes, Adam et les normes restent en série : 4 cœurs ne donnent donc pas 4 fois plus de vitesse.
- Ici, la collecte ne change pas avec `--threads` : ces environnements coûtent peu et ne tournent pas en instances parallèles.
- L'agrégation et les têtes s'exécutent sur un seul thread.

## Liste de vérification

1. Lancez `bench` et regardez la part la plus grande.
2. Vérifiez que le réseau n'est pas plus large que ce que demande la tâche : un MLP 2×32 résout Pong.
3. Réseau large : gardez `--threads auto` (la valeur par défaut) pour l'entraînement.
4. Décisions coûteuses avec beaucoup d'environnements : augmentez `environments` dans `training.json`. Cela change les données que voit chaque mise à jour (la séance est partagée) : réentraînez donc et comparez sur votre suite d'évaluation.
5. Un entraînement lent sans raison visible partage peut-être ses cœurs avec autre chose : sous charge, les chiffres ci-dessus ont varié jusqu'à ±60 %.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
