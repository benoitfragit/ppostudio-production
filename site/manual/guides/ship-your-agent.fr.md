# Exporter et distribuer votre agent : `ppokit-run export`

[Documentation](../README.md) › Guides

Quand une politique est assez bonne, mettez-la dans votre programme, sans PPOStudio : `export` écrit l'acteur entraîné sous la forme d'**un seul en-tête C99**, à la manière des bibliothèques stb. Cet en-tête n'a besoin que des en-têtes standard du C, n'alloue rien et joue l'action déterministe (la plus probable), comme le fait `ppokit-run play`. Il est aussi écrit pour les petits processeurs : voir [Sur une carte embarquée](#sur-une-carte-embarquée).

Vous préférez les boutons ? [Exporter une IA en C depuis Studio](../tutorials/export-from-studio.md) fait la même chose sans terminal.

**Il vous faut** un projet entraîné, un compilateur C et 15 minutes. Cette page utilise le projet `mypong` du [démarrage rapide](../tutorials/quickstart.md) : faites-le d'abord, il prend 10 minutes. Tapez chaque commande dans le dossier `mypong`, dans un terminal qui trouve `ppokit-run` ([comment faire](../tutorials/quickstart.md)).

```sh
ppokit-run export --project . --output pong_policy.h
```

```
Exported ./checkpoints/best/policy.ppokit (task 'mypong', 5 observations, 1 actions) to pong_policy.h.
Use it: #define POLICY_IMPLEMENTATION in one source file, include the header, then policy_reset(&state) and policy_act(&state, observation, action).
Memory: 5392 bytes of constants, 4 per agent, 292 of arrays on the stack. Details: pong_policy_report.md.
Check it on the machine that will run it: pong_policy_test.c.
```

Trois fichiers sont écrits. Votre programme n'a besoin que du premier :

| Fichier | Ce que c'est |
|---|---|
| `pong_policy.h` | l'agent |
| `pong_policy_test.c` | un petit programme qui vérifie l'agent sur la machine qui l'exécutera |
| `pong_policy_report.md` | la mémoire et les opérations d'une décision, et ce qui a été vérifié |

| Option | Signification |
|---|---|
| `--output FILE.h` | l'en-tête à écrire (obligatoire) |
| `--model BEST\|LATEST` | la politique à exporter ; par défaut, la BEST si le projet en a une, sinon la dernière |
| `--policy FILE` | un autre fichier de politique, par exemple un instantané de `checkpoints/history/` |
| `--name PREFIX` | le préfixe des noms générés (par défaut `policy`) : `--name pong` donne `pong_act`, `PONG_IMPLEMENTATION` ; gardez-le court, car certains compilateurs embarqués ne lisent que 31 lettres d'un nom |

## Ce que dit l'en-tête

Son premier commentaire énumère toutes les entrées et toutes les sorties, dans l'ordre, avec leurs noms tirés de `task.json` :

```c
 * Observation: 5 values.
 *   [0] ball.ball_x
 *   [1] ball.ball_y
 *   [2] ball.ball_vx
 *   [3] ball.ball_vy
 *   [4] paddle.paddle_x
 *
 * Action: 1 values.
 *   [0] move.move  (a category number: 0 to 2)
```

Il définit `POLICY_OBSERVATION_SIZE`, `POLICY_ACTION_SIZE`, `POLICY_MEMORY_SIZE` (l'état des blocs `gru` et `lstm`, 0 s'il n'y en a pas), `POLICY_POLICY_UPDATE` et `POLICY_POLICY_SHA256` (qui disent de quelle politique il s'agit), le type `policy_state`, les réponses `POLICY_OK`, `POLICY_BAD_INPUT` et `POLICY_BAD_OUTPUT`, ainsi que deux fonctions :

```c
void policy_reset(policy_state* state);                                  /* start of every episode */
int policy_act(policy_state* state, const float* observation, float* action);   /* once per step */
```

## Dans votre boucle

Donnez l'observation exactement comme le jeu la calcule pendant l'entraînement (`Observe()` dans `task.hpp` ou `environment.cpp`). Le fichier généré ne garde aucun état global : donnez à chaque personnage, ou à chaque thread, son propre `policy_state`. Pour le modèle de projet Pong, les positions sont dans [-1, 1] et les vitesses sont exprimées en unités de la vitesse par défaut de la balle. Créez `game.c` à côté de `pong_policy.h` :

```c
#define POLICY_IMPLEMENTATION
#include "pong_policy.h"
#include <stdio.h>

int main(void)
{
    /* ball x, y in [-1, 1]; ball vx, vy in units of the default speed; paddle x in [-1, 1] */
    float observation[POLICY_OBSERVATION_SIZE] = {-0.6f, 0.5f, -0.5f, -0.9f, 0.0f};
    float action[POLICY_ACTION_SIZE];
    policy_state state;
    policy_reset(&state);                          /* at the start of every episode */
    for (int step = 0; step < 4; ++step) {
        policy_act(&state, observation, action);   /* once per step */
        int move = (int)action[0];                 /* 0 left, 1 stay, 2 right */
        printf("step %d: paddle %.2f, move %d\n", step, observation[4], move);
        observation[4] += (move == 0 ? -0.08f : move == 2 ? 0.08f : 0.0f);
    }
    return 0;
}
```

```sh
cc -std=c99 -O2 game.c -o game -lm && ./game
```

```
step 0: paddle 0.00, move 0
step 1: paddle -0.08, move 0
step 2: paddle -0.16, move 0
step 3: paddle -0.24, move 0
```

La balle est à gauche et descend : la raquette va vers la gauche. Sous Windows, dans Developer PowerShell for VS 2022 : `cl /O2 game.c` (sans `-lm`), puis `.\game`. Gardez un `policy_state` par agent ; pour une équipe, l'export écrit l'acteur qu'exécute un agent.

Un jeu complet piloté par l'agent exporté, à coller puis à jouer : `pong_game.c`, dans [Votre premier agent, étape 7](../tutorials/first-agent.md#7-mettre-lagent-dans-votre-programme-en-c-pur).

## Quand l'agent refuse

`policy_act` renvoie `POLICY_OK` (0), ou refuse les observations que l'entraînement refuse :

| Réponse | Pourquoi |
|---|---|
| `POLICY_BAD_INPUT` | une valeur est infinie ou n'est pas un nombre, une catégorie n'existe pas, ou un masque n'autorise rien |
| `POLICY_BAD_OUTPUT` | les valeurs sont si grandes que le réseau a subi un dépassement de capacité |

L'action est alors neutre (0, ou la borne la plus proche) et la mémoire de l'agent reste inchangée. Neutre ne veut pas toujours dire sûr : dans Pong, 0 signifie « gauche ». Un jeu peut ignorer la réponse, une machine ne le devrait pas :

```c
if (policy_act(&state, observation, action) != POLICY_OK) {
    stop_the_motors();   /* your own safe reaction */
}
```

Une action continue qui a `"map": "clip"` dans `task.json` sort à l'intérieur de ses `bounds`, telle que l'environnement l'applique. Si votre programme l'écrête déjà, rien ne change.

## Sur une carte embarquée

Il n'y a rien à activer : tous les exports sont écrits ainsi.

1. **Lisez le rapport.** Il donne les octets des constantes (elles peuvent rester en flash), de l'état et des tableaux sur la pile, ainsi que les opérations d'une décision, bloc par bloc : vous voyez si l'agent tient sur la carte, et quel bloc coûte le plus. Le compilateur ajoute sa propre part à la pile : mesurez-la avant de dimensionner une tâche.
2. **Lancez le test sur la carte.** Il rejoue 16 décisions de la bibliothèque d'entraînement et vérifie que les observations incorrectes sont refusées. Si l'export prévient qu'il n'en rejoue aucune, son OK ne dit rien des décisions. Avec une console, compilez-le seul :

   ```sh
   cc -std=c99 pong_policy_test.c -o pong_policy_test -lm && ./pong_policy_test
   ```

   ```
   OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
   ```

   Sans console, ajoutez le test au micrologiciel, dont le fichier `game.c` définit `POLICY_IMPLEMENTATION` :

   ```sh
   cc -std=c99 -O2 -c game.c
   cc -std=c99 -O2 -DPOLICY_TEST_NO_MAIN -c pong_policy_test.c
   ```

   puis appelez-le une fois au démarrage. Le résultat 0 signifie que toutes les vérifications ont réussi :

   ```c
   float difference;
   int failures = policy_self_test(&difference);   /* declared in pong_policy.h */
   ```
3. **Écrivez votre propre règle de sécurité** autour de l'agent, à la main, et décidez quoi faire quand il refuse.

Le code est vérifié par rapport à MISRA C:2012, les règles de codage du C embarqué, avec cppcheck et son module MISRA. Les tests de PPOStudio vérifient des exports qui utilisent tous les blocs, et n'acceptent que ces écarts :

| Règle | Pourquoi |
|---|---|
| 2.5 | l'en-tête propose des constantes que votre programme n'utilisera peut-être pas |
| 8.9 | les poids sont déclarés ensemble en haut du fichier |
| 21.6 | la partie console du test affiche du texte ; `POLICY_TEST_NO_MAIN` la retire |

Les 14 modèles entraînés de ce site ont été exportés avec PPOStudio 2.0.1 (Storm : 2.0.2) et vérifiés de la même façon, avec cppcheck 2.13, pour des processeurs 32 bits et 64 bits. Aucun ne donne lieu à un autre signalement. Chaque fichier se compile aussi avec GCC et `-std=c99 -pedantic -Wall -Wextra -Werror`, et son test rejoue 16 décisions, identiques au bit près :

| Modèle | Constantes (octets) | Tableaux sur la pile (octets) | Règles signalées |
|---|---:|---:|---|
| Pong | 5 392 | 292 | 2.5, 8.9, 21.6 |
| Catch | 18 188 | 524 | 2.5, 8.9, 21.6 |
| Cart | 4 744 | 264 | 2.5, 8.9, 21.6 |
| Lander | 5 004 | 268 | 2.5, 8.9, 21.6 |
| Starbot | 5 524 | 296 | 2.5, 8.9, 21.6 |
| Starteam | 6 296 | 320 | 2.5, 8.9, 21.6 |
| Walker | 23 895 | 636 | 2.5, 8.9, 21.6 |
| Flappy Bird | 20 840 | 620 | 2.5, 8.9, 21.6 |
| Flappy team | 21 410 | 636 | 2.5, 8.9, 21.6 |
| Apex | 12 512 | 448 | 2.5, 8.9, 21.6 |
| Storm, avec son LSTM | 29 968 | 816 | 2.5, 8.9, 21.6 |
| Cloudbreak, pilote | 84 512 | 1 180 | 2.5, 8.9, 21.6 |
| Cloudbreak, copilote | 187 728 | 10 132 | 2.5, 8.9, 21.6 |
| FlightControl3D | 87 600 | 1 212 | 2.5, 8.9, 21.6 |

Pour vérifier votre propre export, avec cppcheck et Python installés :

```sh
cppcheck --addon=misra --std=c99 --platform=unix32 --enable=all --inconclusive --quiet --suppress=missingIncludeSystem \
  --suppress=checkersReport --suppress=unusedFunction -DPOLICY_IMPLEMENTATION -DPOLICY_TEST_NO_MAIN pong_policy_test.c
```

La commande ne doit signaler que les règles 2.5, 8.9 et 21.6. cppcheck ne couvre pas toutes les règles : un projet qui exige la conformité passe son propre outil sur le fichier.

**Le code n'est pas certifié.** Une certification (DO-178C, ISO 26262...) porte sur un produit entier, et aucun outil ne peut prouver qu'un réseau décide bien pour toutes les observations.

## Exactitude

Le code généré répète les opérations en virgule flottante de la bibliothèque d'entraînement, dans le même ordre : pour une couche dense, le biais d'abord, puis les termes dans l'ordre des entrées ; pour une convolution, canal, ligne du noyau, colonne du noyau ; pour une attention, les scores, dont le plus grand est soustrait avant `expf`, la somme, puis les divisions, sur les seules entités présentes (ou sur toutes les entités, une entité absente recevant son `mask_fill` en plus de son score) ; le résidu est ajouté en dernier. La normalisation des observations, quand le modèle l'utilise, est inscrite dans le code sous forme de constantes, et la présence d'une entité est lue dans sa valeur de masque (`> 0.5`), comme à l'exécution.

Ses actions sont identiques **au bit près** à celles de la bibliothèque de réseaux quand :

- il est compilé pour la même famille de processeurs, avec la même bibliothèque C (les fonctions `expf`, `tanhf`, `expm1f` et `erff` de libm : une autre implémentation peut changer les derniers bits) ;
- sans `-ffast-math` (ni `-Ofast`, ni `/fp:fast`), qui peut aussi supprimer les vérifications des entrées ;
- sans fusion d'une multiplication et d'une addition en une FMA. L'en-tête désactive cette fusion par des pragmas pour GCC, Clang et MSVC ; avec un autre compilateur, ou si votre compilation demande `-ffp-contract=fast`, que Clang fait passer avant le pragma, ajoutez `-ffp-contract=off` (`/fp:precise` avec MSVC) :

  ```sh
  cc -std=c99 -O2 -ffp-contract=off -c game.c
  ```
- avec `-fno-builtin` pour GCC. Sans cette option, GCC calcule lui-même une fonction d'une valeur qu'il connaît à l'avance, par exemple `tanhf(0.3f)`, et l'arrondit mieux que la bibliothèque C : le dernier bit d'un très petit réseau peut changer.

Les tests de PPOStudio le vérifient pour chaque version : ils compilent chaque en-tête avec `cc -std=c99 -pedantic -Wall -Wextra -Werror` et comparent les actions, écrêtées comme ci-dessus, avec celles de la bibliothèque sur des centaines d'observations tirées à partir d'une graine. Ils le font pour une politique gaussienne, une catégorielle et une récurrente, pour tous les blocs vectoriels, pour conv1d, conv2d et pool2d avec tous les remplissages, pour tous les blocs d'ensembles, et pour l'acteur d'un réseau à attention dans une équipe de neuf agents.

## Limites

- Blocs exportés : `input` (un groupe vectoriel ou un ensemble), `dense`, `mlp`, `concat`, `select`, `layer_norm`, `add`, `embedding`, `gru`, `lstm`, `conv1d`, `conv2d`, `pool2d`, `concat_sets`, `entity_encoder` (avec `encode_absent`), `masked_attention` (avec `keys` et `mask_fill`), `masked_pool` (avec `mask_fill`), `set_attention` (avec `residual`), ainsi que les têtes gaussienne, de Bernoulli et catégorielle (masques d'action et règles d'activation compris), avec les sept activations. Les tampons de chaque bloc sont des variables locales de taille fixe de `policy_act` : rien n'est alloué.
- Non exportées : les bibliothèques de composants (`"type": "component:..."`), qui font leurs propres calculs. Un tel projet est refusé avec la liste de ces blocs, par exemple :

  ```
  ppokit-run: export: the actor uses 1 block the C export does not support: 'probe' (component DLL). The C export writes: input (a vector group or a set), dense, mlp, concat, select, layer_norm, add, embedding, gru, lstm, conv1d, conv2d, pool2d, concat_sets, entity_encoder, masked_attention, masked_pool, set_attention, gaussian_head, bernoulli_head, categorical_head.
  ```

- Le critique n'est jamais exporté : votre programme n'a besoin que de l'acteur.
- L'action est toujours l'action déterministe ; il n'y a pas de tirage au hasard.
- L'en-tête contient les poids d'une seule mise à jour. Exportez de nouveau après un nouvel entraînement.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
