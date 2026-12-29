# MAPPO en détail

[Documentation](../README.md) › Algorithms

MAPPO entraîne plusieurs agents qui poursuivent un but commun. C’est PPO, avec deux différences : tous les agents partagent le même acteur, et le critique voit toute l’équipe pendant l’entraînement.

Lisez d’abord [PPO en détail](ppo.md) : les avantages, la limite `clip` et les courbes fonctionnent de la même façon.

## Le problème d’une équipe

On pourrait entraîner chaque agent avec son propre PPO. Deux difficultés apparaissent alors.

- **Le monde change sans raison apparente.** Quand l’agent 2 apprend, l’agent 1 voit les résultats de ses propres actions changer, alors qu’il n’a rien modifié. Ses prévisions deviennent fausses.
- **On ne sait pas qui a bien joué.** Si l’équipe marque un point, tous les agents le reçoivent, même celui qui n’a rien fait.

MAPPO réduit la première difficulté : un critique qui voit toute l’équipe sait pourquoi la situation a changé, et ses prévisions sont plus justes. La seconde dépend surtout de vos récompenses, comme expliqué plus bas.

## L’idée : juger ensemble, décider seul

<figure class="diagram"><svg viewBox="0 0 340 206" role="img" aria-label="Pendant l’entraînement, le critique lit les trois agents et l’acteur commun apprend. Pendant le jeu, il ne reste que l’acteur, copié dans chaque agent.">
<text x="90" y="16" text-anchor="middle">Entraînement</text>
<rect x="20" y="28" width="140" height="40" rx="10" class="on"/>
<text x="90.0" y="52.5" text-anchor="middle">Critique d’équipe</text>
<path class="line dash" d="M40,93L40,78"/>
<path class="tip" d="M40,70L45.0,78.0L35.0,78.0z"/>
<path class="line dash" d="M90,93L90,78"/>
<path class="tip" d="M90,70L95.0,78.0L85.0,78.0z"/>
<path class="line dash" d="M140,93L140,78"/>
<path class="tip" d="M140,70L145.0,78.0L135.0,78.0z"/>
<circle class="agent" cx="40" cy="106" r="13"/>
<text x="40" y="110.5" text-anchor="middle">1</text>
<circle class="agent" cx="90" cy="106" r="13"/>
<text x="90" y="110.5" text-anchor="middle">2</text>
<circle class="agent" cx="140" cy="106" r="13"/>
<text x="140" y="110.5" text-anchor="middle">3</text>
<path class="line" d="M40,144L40,129"/>
<path class="tip" d="M40,121L45.0,129.0L35.0,129.0z"/>
<path class="line" d="M90,144L90,129"/>
<path class="tip" d="M90,121L95.0,129.0L85.0,129.0z"/>
<path class="line" d="M140,144L140,129"/>
<path class="tip" d="M140,121L145.0,129.0L135.0,129.0z"/>
<rect x="20" y="144" width="140" height="40" rx="10" class="on"/>
<text x="90.0" y="168.5" text-anchor="middle">Un seul acteur</text>
<path class="line dash" d="M180.0,6.0L180.0,200.0"/>
<text x="262" y="16" text-anchor="middle">Jeu</text>
<circle class="agent" cx="212" cy="106" r="13"/>
<text x="212" y="110.5" text-anchor="middle">1</text>
<path class="line" d="M212,144L212,129"/>
<path class="tip" d="M212,121L217.0,129.0L207.0,129.0z"/>
<rect x="189" y="144" width="46" height="40" rx="10" class="on"/>
<text x="212.0" y="168.5" text-anchor="middle">acteur</text>
<circle class="agent" cx="262" cy="106" r="13"/>
<text x="262" y="110.5" text-anchor="middle">2</text>
<path class="line" d="M262,144L262,129"/>
<path class="tip" d="M262,121L267.0,129.0L257.0,129.0z"/>
<rect x="239" y="144" width="46" height="40" rx="10" class="on"/>
<text x="262.0" y="168.5" text-anchor="middle">acteur</text>
<circle class="agent" cx="312" cy="106" r="13"/>
<text x="312" y="110.5" text-anchor="middle">3</text>
<path class="line" d="M312,144L312,129"/>
<path class="tip" d="M312,121L317.0,129.0L307.0,129.0z"/>
<rect x="289" y="144" width="46" height="40" rx="10" class="on"/>
<text x="312.0" y="168.5" text-anchor="middle">acteur</text>
<text x="262" y="52" class="soft" text-anchor="middle">plus de critique</text>
</svg></figure>

- **Pendant l’entraînement**, un critique d’équipe reçoit des informations sur tous les agents. Il prévoit le score à venir.
- **Pendant le jeu**, il n’y a plus de critique. Chaque agent décide avec ce qu’il voit lui-même. Les agents n’ont donc pas besoin de communiquer.

Cette organisation s’appelle *centralized training, decentralized execution* : entraînement centralisé, exécution décentralisée.

## Un seul acteur pour tous

Tous les agents utilisent les mêmes poids. Ce que l’un découvre profite aussitôt aux autres, et l’entraînement reçoit plus de données : 1 024 pas joués à trois agents donnent 3 072 décisions.

Les agents peuvent pourtant tenir des rôles différents, car ils ne voient pas la même chose. Le plus proche du bouton va l’ouvrir, l’autre passe la porte. Mais deux agents qui recevraient **exactement les mêmes observations** auraient les mêmes probabilités d’agir. Donnez donc à chacun des observations de son propre point de vue : sa position, la distance à ses coéquipiers, la distance à chaque cible.

## Ce que lit le critique

L’équipe peut compter deux agents ou dix, et certains peuvent quitter la partie. Le critique a pourtant besoin d’une entrée de taille fixe. Avec le réglage proposé par PPOStudio, il lit donc un résumé de l’agent, puis la moyenne et le maximum des résumés de l’équipe.

<figure class="diagram"><svg viewBox="0 0 340 190" role="img" aria-label="Le résumé de chaque agent donne le sien, la moyenne et le maximum de l’équipe. Le critique lit les trois.">
<rect x="2" y="24" width="92" height="36" rx="10" class="on"/>
<text x="48.0" y="46.5" text-anchor="middle">agent 1 : 0,2</text>
<rect x="2" y="76" width="92" height="36" rx="10"/>
<text x="48.0" y="98.5" text-anchor="middle">agent 2 : 0,9</text>
<rect x="2" y="128" width="92" height="36" rx="10"/>
<text x="48.0" y="150.5" text-anchor="middle">agent 3 : 0,4</text>
<path class="line" d="M94,36L122,36"/>
<path class="tip" d="M130,36L122.0,41.0L122.0,31.0z"/>
<path class="line" d="M94.0,50.0L112.0,50.0L112.0,146.0"/>
<path class="line" d="M94.0,94.0L112.0,94.0"/>
<path class="line" d="M94.0,146.0L112.0,146.0"/>
<path class="line" d="M112,94L122,94"/>
<path class="tip" d="M130,94L122.0,99.0L122.0,89.0z"/>
<path class="line" d="M112,146L122,146"/>
<path class="tip" d="M130,146L122.0,151.0L122.0,141.0z"/>
<rect x="130" y="24" width="104" height="36" rx="10"/>
<text x="182.0" y="46.5" text-anchor="middle">le sien : 0,2</text>
<rect x="130" y="76" width="104" height="36" rx="10"/>
<text x="182.0" y="98.5" text-anchor="middle">moyenne : 0,5</text>
<rect x="130" y="128" width="104" height="36" rx="10"/>
<text x="182.0" y="150.5" text-anchor="middle">maximum : 0,9</text>
<path class="line" d="M234,42L252,42L252,82L256,82"/>
<path class="tip" d="M264,82L256.0,87.0L256.0,77.0z"/>
<path class="line" d="M234,94L256,94"/>
<path class="tip" d="M264,94L256.0,99.0L256.0,89.0z"/>
<path class="line" d="M234,146L252,146L252,106L256,106"/>
<path class="tip" d="M264,106L256.0,111.0L256.0,101.0z"/>
<rect x="264" y="70" width="74" height="48" rx="10" class="on"/>
<text x="301.0" y="98.5" text-anchor="middle">Critique</text>
<text x="170" y="14" class="soft" text-anchor="middle">ce que lit le critique pour l’agent 1</text>
<text x="170" y="184" class="soft" text-anchor="middle">la taille ne dépend pas du nombre d’agents</text>
</svg></figure>

La moyenne décrit l’équipe entière, le maximum signale qu’un agent au moins est dans une situation particulière. Deux nombres complètent l’entrée : la part des agents encore actifs, et la taille de l’équipe. Dans Studio, tout cela se règle dans **Network**, **Critic**, puis **Team critic**.

## Une mise à jour, étape par étape

1. **Jouer.** Les agents agissent en même temps pendant `rollout_steps` pas. Chaque pas donne une ligne par agent.
2. **Calculer les avantages.** Chaque agent a sa propre suite de récompenses et de prévisions. Le calcul est celui de PPO, agent par agent.
3. **Mettre à la même échelle.** Les avantages de toute l’équipe sont normalisés ensemble. Un agent qui a mieux joué que les autres garde donc un avantage plus grand.
4. **Corriger.** L’acteur commun apprend des lignes de tous les agents, avec la limite `clip` de PPO. Le critique apprend à prévoir les scores.

Dans le projet `team`, une mise à jour compte 1 024 pas pour trois agents, soit 3 072 lignes. Avec des paquets de 256 et 4 passages, cela fait 48 corrections.

Un agent qui quitte la partie avant la fin n’agit plus, et ses lignes ne corrigent plus l’acteur. Il continue de recevoir le résultat de l’équipe, et le critique apprend encore de lui. Se sacrifier peut ainsi rester un bon choix.

## Récompenser une équipe

C’est le réglage qui compte le plus.

| Récompense | Exemple | Effet |
|---|---|---|
| **Commune** | toutes les cibles sont couvertes : +1 pour chacun | les agents coopèrent, mais on ne sait pas qui a aidé |
| **Individuelle** | trop près d’un coéquipier : −0,02 pour lui seul | l’agent comprend vite, mais peut jouer pour lui |

Partez d’une récompense commune pour le but, puis ajoutez de petites récompenses individuelles pour les fautes qu’un agent commet seul. Si vous ne payez que l’agent qui attrape l’étoile, celui qui tient la porte n’a aucune raison de rester.

## Le critique d’équipe est-il indispensable ?

Pas toujours. Nous avons mesuré le projet `team`, où trois agents doivent couvrir trois cibles, avec trois graines :

| | Mises à jour avant de réussir l’évaluation |
|---|---|
| Critique qui voit toute l’équipe | 80, 120 et 50 |
| Critique qui voit un seul agent | 110, 180 et 80 |
| Agents qui ne se voient pas entre eux | aucune réussite en 600 |

Le critique d’équipe accélère l’apprentissage. Les observations comptent encore plus : sans voir ses coéquipiers, l’équipe n’a jamais réussi.

## Les réglages importants

Ce sont ceux de [PPO](ppo.md#les-réglages-importants). Trois points changent pour une équipe :

- `rollout_steps` compte des pas de l’équipe. Le nombre de lignes est ce nombre multiplié par celui des agents : choisissez `minibatch` en conséquence.
- `entropy_coefficient` aide souvent, car l’équipe doit essayer plusieurs répartitions des rôles. Nos exemples utilisent de 0,005 à 0,01.
- `target_kl` à 0,02 évite qu’un changement brusque de l’acteur commun dérègle tous les agents en même temps.

## Quand l’équipe n’apprend pas

- **Les agents font tous la même chose.** Leurs observations se ressemblent trop, ou rien ne les pénalise quand ils se gênent.
- **Un agent ne fait rien.** La récompense commune le paie quand même. [Comprendre une équipe d’IA](../guides/team-diagnostics.md) montre comment le mesurer dans Studio.
- **L’équipe ne réussit jamais, même par hasard.** Commencez par une version plus facile avec un [curriculum](../tutorials/curriculum-in-studio.md) : moins d’agents, une porte plus large.

MAPPO entraîne une équipe, pas des adversaires. Pour un duel, lisez [Entraîner une IA contre elle-même](../tutorials/self-play.md).

## L’essayer

- [Deux robots, une porte et une étoile](../../learn.html#lesson/starteam) : l’un tient la porte à l’autre.
- [Deux oiseaux qui volent ensemble](../../example.html?game=flappyteam), écrit en Python.
- [MAPPO pas à pas](../tutorials/mappo-step-by-step.md) (en anglais) : le projet `team`, fichier par fichier.

**L’article d’origine :** [The Surprising Effectiveness of PPO in Cooperative, Multi-Agent Games](https://arxiv.org/abs/2103.01955) (Yu et al., 2021).

---

Page précédente : [PPO en détail](ppo.md) · [Tous les algorithmes](../guides/algorithms.md) · Page suivante : [DQN en détail](dqn.md)
