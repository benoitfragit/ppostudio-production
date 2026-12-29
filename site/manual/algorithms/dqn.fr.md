# DQN en détail

[Documentation](../README.md) › Algorithms

DQN apprend à noter chaque action possible, puis choisit la mieux notée. Il garde ses essais en mémoire et les étudie plusieurs fois, ce qui convient aux simulations lentes et aux images.

Il s’utilise pour **un seul agent** qui fait **un seul choix dans une liste**. Pour comparer avec les autres, voyez [Quel algorithme choisir ?](../guides/algorithms.md).

## L’idée : une note par action

DQN n’a qu’un type de réseau. Il reçoit la situation et donne un nombre pour chaque action. Ce nombre, appelé **valeur Q**, répond à la question suivante : *si je choisis cette action maintenant, puis que je joue de mon mieux, combien de points vais-je obtenir ?*

Un exemple : l’agent peut aller à gauche, ne pas bouger ou aller à droite, et le réseau répond 1,2, 0,4 et 2,9. Il va à droite. Il n’y a ni probabilité ni critique séparé.

Tout l’apprentissage consiste donc à rendre ces notes exactes.

## Une mise à jour, étape par étape

<figure class="diagram"><svg viewBox="0 0 340 232" role="img" aria-label="L’agent joue et range ses essais dans la mémoire. Le réseau en tire 64 au hasard, vise la note donnée par la copie figée, et se corrige. La copie est refaite de temps en temps.">
<rect x="2" y="8" width="100" height="52" rx="10" class="on"/>
<text x="52.0" y="30.5" text-anchor="middle">L’agent</text>
<text x="52.0" y="46.5" text-anchor="middle">joue</text>
<path class="line" d="M102,34L112,34"/>
<path class="tip" d="M120,34L112.0,39.0L112.0,29.0z"/>
<rect x="120" y="8" width="100" height="52" rx="10" class="on"/>
<text x="170.0" y="30.5" text-anchor="middle">Mémoire</text>
<text x="170.0" y="46.5" text-anchor="middle">50 000 pas</text>
<path class="line" d="M220,34L230,34"/>
<path class="tip" d="M238,34L230.0,39.0L230.0,29.0z"/>
<rect x="238" y="8" width="100" height="52" rx="10" class="on"/>
<text x="288.0" y="30.5" text-anchor="middle">64 pas tirés</text>
<text x="288.0" y="46.5" text-anchor="middle">au hasard</text>
<path class="line" d="M288,60L288,84"/>
<path class="tip" d="M288,92L283.0,84.0L293.0,84.0z"/>
<rect x="228" y="92" width="110" height="52" rx="10" class="on"/>
<text x="283.0" y="114.5" text-anchor="middle">Réseau</text>
<text x="283.0" y="130.5" text-anchor="middle">qui apprend</text>
<path class="line" d="M228,118L52,118L52,68"/>
<path class="tip" d="M52,60L57.0,68.0L47.0,68.0z"/>
<text x="134" y="110" class="soft" text-anchor="middle">il choisit les actions</text>
<path class="line" d="M268,144L268,168"/>
<path class="tip" d="M268,176L263.0,168.0L273.0,168.0z"/>
<path class="line" d="M300,176L300,152"/>
<path class="tip" d="M300,144L305.0,152.0L295.0,152.0z"/>
<rect x="228" y="176" width="110" height="48" rx="10" class="old"/>
<text x="283.0" y="204.5" class="soft" text-anchor="middle">Copie figée</text>
<text x="220" y="164" class="soft" text-anchor="end">recopié toutes les 500 corrections</text>
<text x="220" y="204" class="soft" text-anchor="end">donne la note à viser</text>
</svg></figure>

### 1. Jouer, avec une part de hasard

Un agent qui prend toujours la meilleure note ne découvre jamais mieux. Une partie de ses actions est donc tirée au hasard : toutes au début, puis de moins en moins.

<figure class="diagram"><svg viewBox="0 0 340 158" role="img" aria-label="La part d’actions au hasard descend de 100 % à 5 % en 20 mises à jour, puis reste à 5 %.">
<path class="line" d="M46.0,12.0L46.0,118.0L334.0,118.0"/>
<path class="curve" d="M46,18L226,113.0L325,113.0"/>
<text x="40" y="22" class="soft" text-anchor="end">100 %</text>
<text x="40" y="117" class="soft" text-anchor="end">5 %</text>
<path class="line dash" d="M136.0,118.0L136.0,65.5"/>
<text x="144" y="61.5">53 %</text>
<text x="46" y="134" class="soft" text-anchor="middle">0</text>
<text x="136" y="134" class="soft" text-anchor="middle">10</text>
<text x="226" y="134" class="soft" text-anchor="middle">20</text>
<text x="190" y="152" class="soft" text-anchor="middle">mises à jour</text>
</svg></figure>

Les évaluations ne contiennent aucune action au hasard. Leur score est donc souvent meilleur que celui de l’entraînement.

### 2. Ranger les essais dans la mémoire

Chaque pas est enregistré : la situation, l’action, la récompense et la situation suivante. La mémoire garde les 50 000 derniers pas par défaut. Quand elle est pleine, les plus anciens sortent.

L’algorithme y puise ensuite **au hasard**. Deux pas qui se suivent se ressemblent beaucoup, et un réseau qui les apprendrait dans l’ordre oublierait le reste.

Avec les réglages par défaut, chaque mise à jour ajoute 1 024 pas et fait 256 corrections de 64 pas. Chaque pas est donc étudié environ 16 fois avant de quitter la mémoire. PPO ne garde les siens que le temps d’une mise à jour.

### 3. Calculer la note à viser

Personne ne connaît la vraie valeur d’une action. DQN la reconstruit à partir de ce qui s’est passé juste après :

<p class="formula">note à viser = récompense + γ × meilleure note de la situation suivante</p>

Si l’essai s’est terminé à ce pas, la note à viser est simplement la récompense. C’est ainsi que l’information remonte : le dernier pas apprend la récompense, le précédent apprend la note du dernier, et ainsi de suite.

Deux précautions rendent ce calcul stable.

**Une copie figée.** La note à viser dépend du réseau qu’on est en train de corriger : la cible bougerait à chaque correction. DQN utilise donc une copie du réseau, refaite seulement toutes les 500 corrections (`target_every`).

**Double DQN.** Prendre la meilleure note, c’est souvent prendre celle qui se trompe vers le haut. PPOStudio sépare donc les deux rôles : le réseau qui apprend choisit l’action, la copie figée la note.

Prenons une récompense de 1, γ = 0,99, et deux actions possibles ensuite :

| | Action A | Action B |
|---|---|---|
| Réseau qui apprend | 3,0 | **3,4** |
| Copie figée | 3,3 | 3,1 |

- DQN simple prend la meilleure note de la copie : 1 + 0,99 × 3,3 = **4,27**.
- Double DQN retient B, choisie par le réseau, et lit sa note dans la copie : 1 + 0,99 × 3,1 = **4,07**.

La seconde cible est plus prudente. C’est le réglage par défaut (`double_targets`).

### 4. Corriger le réseau

Si le réseau donnait 3,5 à l’action jouée et qu’il fallait viser 4,07, son erreur est de 0,57. Il est corrigé pour s’en rapprocher. Seule la note de l’action jouée est corrigée directement : on ne sait pas ce que les autres auraient donné.

## Les réglages importants

| Réglage | Défaut | Quand le changer |
|---|---|---|
| `gamma` | 0,99 | Baissez-le si la récompense suit l’action de près. L’exemple du tri utilise 0,5, car la pièce tombe en quelques pas. |
| `replay_steps` | 50000 | Augmentez-le si l’agent oublie des situations rares. Baissez-le si de grandes images remplissent la mémoire du PC. |
| `gradient_steps` | 256 | Le nombre de corrections par mise à jour. Plus il est grand, plus chaque essai sert, et plus les notes risquent de s’emballer. |
| `exploration_updates` | 20 | La durée de la descente du hasard. Comptez de 10 à 50 % de l’entraînement. |
| `final_exploration` | 0,05 | La part de hasard qui reste. Baissez-la si une seule erreur termine la partie. |
| `target_every` | 500 | Augmentez-le si les notes s’emballent. |
| `loss` | `huber` | `huber` limite l’effet des grandes erreurs. Essayez `squared` si les notes montent sans fin alors que le score reste bas. |

La liste complète est dans [Fichiers du projet](../reference/project-files.md#trainingjson) (en anglais).

## Lire les courbes

| Courbe | Bon signe | Que faire sinon |
|---|---|---|
| **Mean action value** (la note moyenne) | monte, puis se stabilise près du score vraiment obtenu | monte sans fin : c’est la panne typique de DQN. Baissez `learning_rate`, augmentez `target_every` ou essayez `squared` |
| **Exploration** | descend comme prévu | l’agent garde une mauvaise habitude : allongez `exploration_updates` |
| **Value loss** (l’erreur sur les notes) | reste du même ordre que les récompenses | des pics répétés : baissez `max_gradient_norm` ou `learning_rate` |

Une erreur qui remonte n’est pas forcément mauvaise : quand l’agent découvre de meilleures situations, il doit apprendre de nouvelles notes.

## Les limites de DQN

- **Pas de quantités.** Il faudrait noter une infinité de valeurs. Prenez [SAC](sac.md) ou [PPO](ppo.md).
- **Pas plusieurs décisions à la fois**, ni d’équipe : prenez [PPO](ppo.md) ou [MAPPO](mappo.md).
- **Pas de réseau avec une mémoire** (`gru`, `lstm`). La mémoire de rejeu, elle, sert à l’entraînement : l’agent ne se souvient pas pendant qu’il joue. S’il doit voir un mouvement, donnez-lui plusieurs images à la suite, comme dans l’exemple du tri.
- **La mémoire de rejeu n’est pas sauvegardée.** Un entraînement repris doit la remplir de nouveau : un long entraînement vaut mieux que beaucoup de petits.

## L’essayer

- [Trier des pièces filmées par une caméra](../tutorials/sort-parts.md) (en anglais) : cinq bacs, des images et DQN.
- [Résultats de référence](../reference/benchmarks.md) (en anglais) : DQN sur CartPole et Acrobot, à côté des scores publiés.

**Les articles d’origine :** [Human-level control through deep reinforcement learning](https://doi.org/10.1038/nature14236) (Mnih et al., 2015) et [Deep Reinforcement Learning with Double Q-learning](https://arxiv.org/abs/1509.06461) (van Hasselt et al., 2016).

---

Page précédente : [MAPPO en détail](mappo.md) · [Tous les algorithmes](../guides/algorithms.md) · Page suivante : [SAC en détail](sac.md)
