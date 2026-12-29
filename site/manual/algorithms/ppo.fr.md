# PPO en détail

[Documentation](../README.md) › Algorithms

PPO est l’algorithme par défaut de PPOStudio. L’agent joue une séance, l’algorithme repère les décisions qui ont donné mieux que prévu, puis il les rend un peu plus probables. Cette page montre comment, avec de petits nombres que vous pouvez refaire à la main.

Si vous hésitez encore entre plusieurs algorithmes, commencez par [Quel algorithme choisir ?](../guides/algorithms.md).

## L’idée : deux réseaux

PPO entraîne deux réseaux de neurones. Ils reçoivent la même situation, mais ne répondent pas à la même question.

<figure class="diagram"><svg viewBox="0 0 340 176" role="img" aria-label="L’observation va à deux réseaux. L’acteur donne la probabilité de chaque action, le critique donne le score attendu.">
<rect x="2" y="62" width="96" height="52" rx="10" class="on"/>
<text x="50.0" y="84.5" text-anchor="middle">Ce que voit</text>
<text x="50.0" y="100.5" text-anchor="middle">l’agent</text>
<path class="line" d="M98,78L118,78L118,34L126,34"/>
<path class="tip" d="M134,34L126.0,39.0L126.0,29.0z"/>
<path class="line" d="M98,98L118,98L118,142L126,142"/>
<path class="tip" d="M134,142L126.0,147.0L126.0,137.0z"/>
<rect x="134" y="8" width="80" height="52" rx="10" class="on"/>
<text x="174.0" y="38.5" text-anchor="middle">Acteur</text>
<rect x="134" y="116" width="80" height="52" rx="10" class="on"/>
<text x="174.0" y="146.5" text-anchor="middle">Critique</text>
<text x="226" y="20" class="soft">gauche</text>
<text x="226" y="38" class="soft">immobile</text>
<text x="226" y="56" class="soft">droite</text>
<rect class="bar" x="284" y="10" width="8" height="12"/>
<rect class="bar" x="284" y="28" width="14" height="12"/>
<rect class="win" x="284" y="46" width="46" height="12"/>
<text x="226" y="138" class="soft">score attendu</text>
<text x="226" y="156">d’ici la fin : 2,4</text>
</svg></figure>

- L’**acteur** choisit. Pour un choix dans une liste, il donne une probabilité à chaque action. Pour une quantité, il donne une valeur moyenne et un écart autour de cette valeur.
- Le **critique** prévoit. Il estime le score que l’agent obtiendra à partir de cette situation.

Pendant l’entraînement, l’action est **tirée au sort** selon ces probabilités : c’est ainsi que l’agent explore. Pendant une évaluation, il joue l’action la plus probable. Une fois l’entraînement terminé, seul l’acteur est exporté.

## Une mise à jour, étape par étape

L’entraînement répète les quatre étapes suivantes. Un passage complet s’appelle une **mise à jour** (*update* dans Studio).

### 1. Jouer une séance

L’agent joue `rollout_steps` décisions, 2 048 par défaut. Pour chacune, PPOStudio note la situation, l’action, sa probabilité, la prévision du critique et la récompense.

### 2. Comparer le résultat à la prévision

Une récompense de 10 est-elle bonne ? Cela dépend de ce qu’on attendait. PPO calcule donc l’**avantage** de chaque décision : ce qu’elle a rapporté de plus, ou de moins, que la prévision du critique.

Il part de l’écart constaté à chaque pas :

<p class="formula">écart = récompense + γ × prévision suivante − prévision actuelle</p>

Le nombre γ (`gamma`, 0,99 par défaut) réduit le poids des récompenses lointaines. Une récompense reçue 10 pas plus tard compte pour 90 % de sa valeur, 100 pas plus tard pour 37 %, 500 pas plus tard pour moins de 1 %.

L’avantage ajoute ensuite les écarts des pas suivants, de moins en moins forts. On le calcule en partant de la fin :

<p class="formula">avantage = écart + γ × λ × avantage suivant</p>

Prenons un essai de quatre pas, avec γ = 0,99 et λ = 0,95. La seule récompense, 1 point, arrive au dernier pas.

| Pas | Récompense | Prévision | Écart | Avantage |
|---|---|---|---|---|
| 1 | 0 | 0,5 | 0,094 | **0,429** |
| 2 | 0 | 0,6 | 0,093 | **0,356** |
| 3 | 0 | 0,7 | 0,092 | **0,280** |
| 4 | 1 | 0,8 | 0,200 | **0,200** |

<figure class="diagram"><svg viewBox="0 0 340 152" role="img" aria-label="L’avantage des quatre décisions : 0,43, 0,36, 0,28 et 0,20.">
<path class="line" d="M20.0,104.0L330.0,104.0"/>
<rect class="win" x="34" y="31.0" width="46" height="73.0"/>
<text x="57" y="25.0" text-anchor="middle">+0,43</text>
<text x="57" y="122" class="soft" text-anchor="middle">pas 1</text>
<rect class="win" x="112" y="43.4" width="46" height="60.6"/>
<text x="135" y="37.4" text-anchor="middle">+0,36</text>
<text x="135" y="122" class="soft" text-anchor="middle">pas 2</text>
<rect class="win" x="190" y="56.4" width="46" height="47.6"/>
<text x="213" y="50.4" text-anchor="middle">+0,28</text>
<text x="213" y="122" class="soft" text-anchor="middle">pas 3</text>
<rect class="win" x="268" y="70.0" width="46" height="34.0"/>
<text x="291" y="64.0" text-anchor="middle">+0,20</text>
<text x="291" y="122" class="soft" text-anchor="middle">pas 4</text>
<text x="180" y="144" class="soft" text-anchor="middle">la récompense arrive au pas 4</text>
</svg></figure>

Les trois premières décisions n’ont rien rapporté sur le moment. Elles reçoivent pourtant un avantage positif, parce qu’elles ont mené à la récompense. Cette méthode s’appelle GAE (*Generalized Advantage Estimation*).

Quand l’essai se termine vraiment, comme ici, rien ne suit le dernier pas. S’il est seulement coupé par une limite de temps, la prévision du critique remplace la suite qui n’a pas été jouée.

### 3. Corriger l’acteur, sans aller trop loin

PPO augmente la probabilité des actions dont l’avantage est positif et baisse celle des autres. Il mesure chaque changement par un rapport :

<p class="formula">rapport = nouvelle probabilité ÷ ancienne probabilité</p>

Si la probabilité d’une action passe de 0,30 à 0,39, le rapport vaut 1,3. Or la limite `clip`, 0,2 par défaut, arrête le gain à 1,2 pour une bonne action et à 0,8 pour une mauvaise. Au-delà, la courbe devient plate : cette décision ne pousse plus l’acteur.

<figure class="diagram"><svg viewBox="0 0 340 158" role="img" aria-label="Bonne action : le gain ne monte plus quand le rapport dépasse 1,2. Mauvaise action : le gain ne monte plus quand le rapport descend sous 0,8.">
<text x="84" y="16" text-anchor="middle">Bonne action</text>
<path class="line" d="M14.0,118.0L154.0,118.0"/>
<path class="line dash" d="M84.0,118.0L84.0,28.0"/>
<path class="curve" d="M14.0,111.0L112.0,62.0L154.0,62.0"/>
<text x="56.00000000000001" y="134" class="soft" text-anchor="middle">0,8</text>
<text x="84.0" y="134" class="soft" text-anchor="middle">1</text>
<text x="112.0" y="134" class="soft" text-anchor="middle">1,2</text>
<text x="256" y="16" text-anchor="middle">Mauvaise action</text>
<path class="line" d="M186.0,118.0L326.0,118.0"/>
<path class="line dash" d="M256.0,118.0L256.0,28.0"/>
<path class="curve" d="M186.0,62.0L228.0,62.0L326.0,111.0"/>
<text x="228.0" y="134" class="soft" text-anchor="middle">0,8</text>
<text x="256.0" y="134" class="soft" text-anchor="middle">1</text>
<text x="284.0" y="134" class="soft" text-anchor="middle">1,2</text>
<text x="170" y="153" class="soft" text-anchor="middle">rapport entre nouvelle et ancienne probabilité</text>
</svg></figure>

Cette limite est l’idée centrale de PPO. Les avantages viennent d’une seule séance, ils sont donc imprécis. Un grand changement fondé sur eux pourrait détruire ce que l’agent sait déjà faire.

La formule complète garde la plus petite des deux valeurs :

<p class="formula">gain = min( rapport × avantage, rapport limité × avantage )</p>

Si une correction s’est trompée de sens, ce minimum la laisse revenir en arrière : dans ce sens, la courbe n’est pas plate.

La même séance sert plusieurs fois. Avec 512 décisions, des paquets (`minibatch`) de 64 et 4 passages (`epochs`), cela fait 32 petites corrections. Les avantages sont d’abord ramenés à une moyenne de 0 et à un écart type de 1, pour que l’échelle des récompenses ne change pas la taille des corrections de l’acteur.

### 4. Corriger le critique

Le critique apprend à prévoir ce qui s’est vraiment passé. Sa cible est la somme de sa prévision et de l’avantage. Pour le pas 1 du tableau, elle vaut 0,5 + 0,429 = 0,929. Au prochain essai, il attendra davantage de cette situation.

PPOStudio efface ensuite la séance et en joue une nouvelle avec l’acteur corrigé.

## Les réglages importants

Changez un seul réglage à la fois, et comparez sur plusieurs graines (`seed`). La liste complète est dans [Fichiers du projet](../reference/project-files.md#trainingjson) (en anglais).

| Réglage | Défaut | Quand le changer |
|---|---|---|
| `gamma` | 0,99 | L’agent prévoit à environ 1 ÷ (1 − γ) pas, soit 100 pas ici. Montez à 0,995 ou plus si la récompense arrive bien plus tard. |
| `rollout_steps` | 2048 | Une séance doit contenir plusieurs essais complets. Augmentez-la si les essais sont longs ou si les courbes tremblent. |
| `actor_learning_rate` | 0,0003 | La taille des corrections. Baissez-la si l’agent progresse puis s’effondre. |
| `epochs` | 4 | Le nombre de passages sur la même séance. De 3 à 10. Baissez-le si *Approximate KL* grimpe. |
| `entropy_coefficient` | 0 | Un bonus pour varier les actions. Essayez 0,01 si l’agent se fige trop tôt sur une habitude. |
| `target_kl` | 0 (inactif) | Une sécurité : au-delà de 1,5 fois cette valeur, la correction de l’acteur est ignorée. 0,02 convient souvent. |

## Lire les courbes

Dans Studio, ouvrez **Training**, puis **Progress**. Les noms sont ceux que vous verrez à l’écran.

| Courbe | Ce qu’elle mesure | Bon signe | Que faire sinon |
|---|---|---|---|
| **Approximate KL** | de combien l’acteur a changé | moins de 0,02 environ | souvent au-dessus de 0,05 : baissez `actor_learning_rate` ou `epochs` |
| **Clip fraction** | la part des décisions arrivées à la limite | de 5 à 30 % | plus de 30 % : corrections trop fortes ; près de 0 : trop timides |
| **Entropy** | la variété des actions | baisse lentement | chute dès le début : ajoutez un peu d’`entropy_coefficient` |
| **Explained variance** | la part des variations du score que le critique prévoit | monte vers 1 | reste sous 0 : regardez l’échelle des récompenses |

Aucune de ces courbes ne dit si l’agent est bon. Seule l’[évaluation](../reference/project-files.md#evaljson-evaluation-suites), sur des parties qu’il n’a jamais jouées, le dit.

## Les limites de PPO

- **Il consomme beaucoup d’essais**, puisqu’il efface chaque séance. Si une décision prend plusieurs secondes sur une vraie machine, regardez [SAC](sac.md) pour des quantités ou [DQN](dqn.md) pour un choix dans une liste.
- **Il peut se contenter d’une solution moyenne.** Quand les actions ne varient plus, l’agent ne découvre plus rien. Un [curriculum](../tutorials/curriculum-in-studio.md), qui commence par une version facile, aide souvent plus qu’un réglage.
- **Il ne corrige pas une mauvaise récompense.** Il maximise exactement ce que vous payez.

## L’essayer

- [Entraîner votre première IA](../../learn.html#lesson/pong) : Pong, en quelques minutes.
- [PPO pas à pas](../tutorials/ppo-step-by-step.md) (en anglais) : les mêmes étapes, avec les vraies valeurs d’un projet et l’écran de Studio.
- [Apprendre à marcher à un robot](../../example.html?game=walker) : des quantités au lieu de choix.

**Les articles d’origine :** [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347) (Schulman et al., 2017) et [Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438) (Schulman et al., 2015).

---

[Tous les algorithmes](../guides/algorithms.md) · Page suivante : [MAPPO en détail](mappo.md)
