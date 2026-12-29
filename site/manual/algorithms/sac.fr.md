# SAC en détail

[Documentation](../README.md) › Algorithms

SAC règle des quantités : une tension, une vitesse, l’ouverture d’une vanne. Il garde ses essais en mémoire, comme DQN, et il est payé pour varier ses actions tant que cela ne nuit pas au résultat.

Il s’utilise pour **un seul agent** dont toutes les actions sont des **quantités**. Pour comparer avec les autres, voyez [Quel algorithme choisir ?](../guides/algorithms.md).

## L’idée : réussir, en restant aussi varié que possible

La plupart des algorithmes cherchent seulement le meilleur score. SAC ajoute un second objectif : garder des actions variées. Cette variété s’appelle l’**entropie**.

<p class="formula">objectif = récompenses + α × entropie</p>

Le nombre α s’appelle la **température**. Quand elle est élevée, l’agent est payé pour essayer beaucoup de valeurs. Quand elle est faible, seul le résultat compte.

<figure class="diagram"><svg viewBox="0 0 340 156" role="img" aria-label="Au début, les actions essayées sont étalées entre −1 et 1. À la fin, elles sont serrées autour de la meilleure.">
<path class="line" d="M20.0,118.0L320.0,118.0"/>
<path class="curve soft-curve" d="M21.5,117.9L26.0,116.1L30.5,114.0L35.0,112.1L39.5,110.4L44.0,109.0L48.5,107.8L53.0,106.7L57.5,105.8L62.0,105.0L66.5,104.2L71.0,103.6L75.5,103.0L80.0,102.5L84.5,102.0L89.0,101.6L93.5,101.2L98.0,100.9L102.5,100.5L107.0,100.2L111.5,99.9L116.0,99.7L120.5,99.4L125.0,99.2L129.5,99.0L134.0,98.8L138.5,98.6L143.0,98.4L147.5,98.2L152.0,98.0L156.5,97.8L161.0,97.7L165.5,97.5L170.0,97.4L174.5,97.2L179.0,97.1L183.5,97.0L188.0,96.8L192.5,96.7L197.0,96.6L201.5,96.5L206.0,96.4L210.5,96.3L215.0,96.2L219.5,96.2L224.0,96.1L228.5,96.1L233.0,96.0L237.5,96.0L242.0,96.1L246.5,96.1L251.0,96.2L255.5,96.3L260.0,96.5L264.5,96.7L269.0,97.0L273.5,97.5L278.0,98.0L282.5,98.6L287.0,99.5L291.5,100.6L296.0,102.0L300.5,103.8L305.0,106.2L309.5,109.3L314.0,113.3L318.5,117.5"/>
<path class="curve" d="M21.5,118.0L26.0,118.0L30.5,118.0L35.0,118.0L39.5,118.0L44.0,118.0L48.5,118.0L53.0,118.0L57.5,118.0L62.0,118.0L66.5,118.0L71.0,118.0L75.5,118.0L80.0,118.0L84.5,118.0L89.0,118.0L93.5,118.0L98.0,118.0L102.5,118.0L107.0,118.0L111.5,118.0L116.0,118.0L120.5,118.0L125.0,118.0L129.5,118.0L134.0,118.0L138.5,118.0L143.0,117.9L147.5,117.9L152.0,117.7L156.5,117.5L161.0,117.1L165.5,116.4L170.0,115.3L174.5,113.6L179.0,111.2L183.5,107.8L188.0,103.1L192.5,96.9L197.0,89.0L201.5,79.5L206.0,68.6L210.5,56.7L215.0,44.6L219.5,33.3L224.0,24.1L228.5,18.1L233.0,16.6L237.5,20.0L242.0,28.5L246.5,41.0L251.0,56.3L255.5,72.3L260.0,87.2L264.5,99.3L269.0,108.1L273.5,113.5L278.0,116.3L282.5,117.5L287.0,117.9L291.5,118.0L296.0,118.0L300.5,118.0L305.0,118.0L309.5,118.0L314.0,118.0L318.5,118.0"/>
<text x="20" y="134" class="soft" text-anchor="middle">−1</text>
<text x="170" y="134" class="soft" text-anchor="middle">0</text>
<text x="320" y="134" class="soft" text-anchor="middle">1</text>
<text x="70" y="82" class="soft" text-anchor="middle">au début</text>
<text x="286" y="36" text-anchor="middle">à la fin</text>
<text x="170" y="151" class="soft" text-anchor="middle">valeur de l’action</text>
</svg></figure>

L’agent explore ainsi là où il hésite encore, et devient précis là où la précision rapporte. Vous n’avez pas de calendrier d’exploration à écrire.

## Les réseaux

<figure class="diagram"><svg viewBox="0 0 340 218" role="img" aria-label="Deux critiques notent l’action de l’acteur, la plus petite note est gardée. Deux copies lentes donnent la note à viser.">
<rect x="2" y="46" width="84" height="52" rx="10" class="on"/>
<text x="44.0" y="76.5" text-anchor="middle">Acteur</text>
<text x="97" y="14" class="soft" text-anchor="middle">action</text>
<path class="line" d="M86,60L104,60L104,38L112,38"/>
<path class="tip" d="M120,38L112.0,43.0L112.0,33.0z"/>
<path class="line" d="M86,84L104,84L104,106L112,106"/>
<path class="tip" d="M120,106L112.0,111.0L112.0,101.0z"/>
<rect x="120" y="18" width="96" height="40" rx="10" class="on"/>
<text x="168.0" y="42.5" text-anchor="middle">Critique 1</text>
<rect x="120" y="86" width="96" height="40" rx="10" class="on"/>
<text x="168.0" y="110.5" text-anchor="middle">Critique 2</text>
<path class="line" d="M216,38L232,38L232,62L240,62"/>
<path class="tip" d="M248,62L240.0,67.0L240.0,57.0z"/>
<path class="line" d="M216,106L232,106L232,82L240,82"/>
<path class="tip" d="M248,82L240.0,87.0L240.0,77.0z"/>
<rect x="248" y="46" width="90" height="52" rx="10" class="on"/>
<text x="293.0" y="68.5" text-anchor="middle">la plus</text>
<text x="293.0" y="84.5" text-anchor="middle">petite note</text>
<path class="line dash" d="M168,126L168,152"/>
<path class="tip" d="M168,160L163.0,152.0L173.0,152.0z"/>
<rect x="100" y="160" width="136" height="48" rx="10" class="old"/>
<text x="168.0" y="188.5" class="soft" text-anchor="middle">Deux copies lentes</text>
<text x="180" y="148" class="soft">0,5 % à chaque correction</text>
</svg></figure>

- **L’acteur** donne, pour chaque quantité, une valeur moyenne et un écart. Une action est tirée autour de la moyenne, puis ramenée entre −1 et 1 par la fonction `tanh`. PPOStudio la convertit ensuite dans vos unités, par exemple de 0 à 10 volts.
- **Deux critiques** reçoivent la situation **et l’action**, puis notent cette action. DQN note toutes les actions d’une liste. C’est impossible avec des quantités, donc ici l’action est une entrée du réseau.
- **Deux copies lentes** des critiques fournissent les notes à viser.

Pourquoi deux critiques ? Un critique se trompe, et l’acteur va justement chercher les actions qu’il surestime. En gardant la plus petite des deux notes, SAC évite de croire à ces erreurs.

Vous n’en dessinez qu’un dans Studio : PPOStudio crée le second et les deux copies.

## Une mise à jour, étape par étape

### 1. Jouer et mémoriser

Les 5 000 premiers pas (`random_steps`) sont joués au hasard, pour remplir la mémoire de situations variées. Ensuite, l’acteur joue 256 pas par mise à jour, rangés dans une mémoire d’un million de pas.

Rien n’est appris avant la fin de ces 5 000 pas. Avec les réglages par défaut, les courbes d’apprentissage (**Critic loss**, **Entropy**…) restent donc à zéro pendant les 19 premières mises à jour. C’est normal.

### 2. Corriger les critiques

L’algorithme tire 256 pas au hasard dans la mémoire. Pour chacun, il calcule la note à viser :

<p class="formula">note à viser = récompense + γ × ( plus petite note suivante − α × log-probabilité )</p>

La **log-probabilité** mesure à quel point l’action suivante était attendue. Plus l’action est surprenante, plus elle est basse, et plus la note monte : c’est la prime à la variété.

Un exemple, avec une récompense de 1, γ = 0,99 et α = 0,1. Les copies lentes donnent 5,0 et 5,4 à l’action suivante, dont la log-probabilité est de −0,5 :

<p class="formula">1 + 0,99 × ( 5,0 + 0,1 × 0,5 ) = 6,00</p>

Les deux critiques sont corrigés vers 6,00.

### 3. Corriger l’acteur

L’acteur propose une action, les critiques la notent. Comme les critiques sont des réseaux, on peut calculer dans quel sens déplacer l’action pour améliorer la note : un peu plus de tension, ou un peu moins. L’acteur est corrigé dans ce sens, sans rejouer l’essai.

### 4. Régler la température

Par défaut, SAC règle α lui-même. Vous lui donnez une variété à tenir (`entropy_per_action`, −1 par action) :

- si les actions deviennent trop prévisibles, la température monte ;
- si elles varient assez, elle baisse.

Une entropie négative n’a rien d’anormal : pour des quantités, elle correspond à des actions précises.

### 5. Faire suivre les copies

Les copies lentes avancent de 0,5 % vers les critiques (`target_rate`). Il leur faut environ 140 corrections pour parcourir la moitié du chemin. Les notes à viser changent donc doucement.

Les étapes 2 à 5 sont répétées 256 fois par mise à jour, soit une correction par pas joué. C’est pourquoi SAC apprend avec peu d’essais, mais demande beaucoup de calcul pour chacun.

## Ce que SAC demande à votre projet

Studio vérifie ces trois points et propose un bouton **Fix** pour chacun :

1. dans `task.json`, chaque action a `"map": "tanh"` ;
2. dans `network.json`, le critique lit l’action : `{ "type": "input", "from": "action" }` ;
3. dans `network.json`, le bloc `gaussian_head` a `"log_std": "state"`, pour que l’écart dépende de la situation, avec `"log_std_min": -20` et `"log_std_max": 2`.

## Les réglages importants

| Réglage | Défaut | Quand le changer |
|---|---|---|
| `gamma` | 0,99 | Baissez-le si une action agit en quelques pas. L’exemple des cuves utilise 0,95. |
| `random_steps` | 5000 | Baissez-le pour un problème simple ou des essais très chers. |
| `gradient_steps` | 256 | Gardez-le près de `rollout_steps`. Moins : plus rapide, mais il apprend moins de chaque essai. |
| `learning_rate` | 0,0003 | La taille des corrections de l’acteur. Montez à 0,001 si les courbes restent plates. |
| `target_rate` | 0,005 | Baissez-le si les notes s’emballent, montez-le si l’apprentissage est stable mais lent. |
| `initial_temperature` | 0,1 | Baissez-la si vos récompenses sont très petites. L’article d’origine commence à 1, mais une température élevée gonfle les notes au départ. |

La liste complète est dans [Fichiers du projet](../reference/project-files.md#trainingjson) (en anglais).

## Lire les courbes

| Courbe | Bon signe | Que faire sinon |
|---|---|---|
| **Temperature** | descend, puis se stabilise | bloquée près de zéro : l’agent n’essaie plus rien. Montez `entropy_per_action` |
| **Mean action value** (la note moyenne) | monte, puis se stabilise | monte sans fin : baissez `target_rate` ou `critic_learning_rate` |
| **Critic loss** (l’erreur des critiques) | suit l’échelle des récompenses | grandit avec la note moyenne : les critiques divergent |
| **Entropy** | se rapproche de la variété demandée | reste très haute : les actions ne changent peut-être rien au score |

Le score peut chuter un moment, puis remonter. Gardez donc le modèle **BEST**, choisi par les évaluations, plutôt que le dernier.

## Un résultat mesuré

Dans l’exemple des quatre cuves, l’agent décide toutes les 15 secondes. Après 160 000 décisions, SAC laisse une erreur moyenne de 0,861 cm, PPO de 0,903 cm, et le régulateur PID de 0,935 cm. Avec vingt fois plus de décisions, PPO passe devant (0,81 à 0,83 cm). SAC est donc intéressant quand les décisions coûtent cher.

## Les limites de SAC

- **Pas de choix dans une liste** : prenez [DQN](dqn.md) ou [PPO](ppo.md). Pour mélanger choix et quantités, prenez PPO.
- **Pas d’équipe** : prenez [MAPPO](mappo.md).
- **Pas de réseau avec une mémoire** (`gru`, `lstm`).
- **Plus de calcul.** Si votre simulation joue des milliers de pas par seconde, PPO finit souvent plus vite.
- **La mémoire de rejeu n’est pas sauvegardée.** Préférez un long entraînement à beaucoup de petits.

## L’essayer

- [Réguler le niveau de quatre cuves](../tutorials/four-tanks.md) : deux pompes, des tuyaux croisés et une comparaison avec un PID.
- [Imiter un régulateur, puis le dépasser](../tutorials/copy-a-controller.md) : SAC part d’une copie au lieu de partir de zéro.

**Les articles d’origine :** [Soft Actor-Critic](https://arxiv.org/abs/1801.01290) et [Soft Actor-Critic Algorithms and Applications](https://arxiv.org/abs/1812.05905) (Haarnoja et al., 2018).

---

Page précédente : [DQN en détail](dqn.md) · [Tous les algorithmes](../guides/algorithms.md) · Page suivante : [L’imitation en détail](imitation.md)
