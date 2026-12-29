# Quel algorithme choisir ?

[Documentation](../README.md) › Guides

Un **agent** est un programme qui prend des décisions, par exemple pour un robot, un personnage de jeu ou une pompe. Un **algorithme** est la méthode qui lui permet d’apprendre. PPOStudio en propose quatre : PPO, DQN, SAC et MAPPO. Cette page les compare sans formule mathématique et vous aide à choisir.

**En cas de doute, choisissez PPO.** C’est l’algorithme par défaut d’un nouveau projet, et il accepte tous les types d’actions.

## Le principe commun

L’agent essaie une action. Il gagne des points quand le résultat est bon et en perd quand il est mauvais : c’est la **récompense**. L’entraînement rend les actions utiles plus fréquentes, et ce cycle se répète des milliers de fois.

<figure class="diagram"><svg viewBox="0 0 340 196" role="img" aria-label="Une boucle : l’agent essaie, reçoit des points, refait plus souvent ce qui a marché, puis recommence.">
<rect x="105" y="8" width="130" height="46" rx="10" class="on"/>
<text x="170.0" y="35.5" text-anchor="middle">Essayer</text>
<rect x="200" y="132" width="136" height="56" rx="10" class="on"/>
<text x="268.0" y="156.5" text-anchor="middle">Recevoir</text>
<text x="268.0" y="172.5" text-anchor="middle">des points</text>
<rect x="4" y="132" width="136" height="56" rx="10" class="on"/>
<text x="72.0" y="156.5" text-anchor="middle">Refaire ce</text>
<text x="72.0" y="172.5" text-anchor="middle">qui a marché</text>
<path class="line" d="M235,31C272,31 272,70 270,122"/>
<path class="tip" d="M270,130l-5,-8L275,122z"/>
<path class="line" d="M200,160H150"/>
<path class="tip" d="M142,160l8,-5L150,165z"/>
<path class="line" d="M70,132C68,70 68,31 95,31"/>
<path class="tip" d="M103,31l-8,-5L95,36z"/>
<text x="170" y="90.5" class="soft" text-anchor="middle">et on</text>
<text x="170" y="106.5" class="soft" text-anchor="middle">recommence</text>
</svg></figure>

L’agent ne reçoit jamais la bonne réponse. Les quatre algorithmes diffèrent sur deux points : les essais qu’ils conservent et la manière de les utiliser pour améliorer l’agent.

## Trois questions pour choisir

<figure class="diagram tall"><svg viewBox="0 0 340 392" role="img" aria-label="Une équipe : MAPPO. Un seul agent et des essais rapides : PPO. Un seul agent et des essais lents : DQN pour un choix dans une liste, SAC pour des quantités, PPO pour les deux.">
<rect x="2" y="2" width="196" height="58" rx="10"/>
<text x="100.0" y="27.5" text-anchor="middle">1. Un seul agent,</text>
<text x="100.0" y="43.5" text-anchor="middle">ou une équipe ?</text>
<path class="line" d="M198,31H250"/>
<path class="tip" d="M258,31l-8,-5L250,36z"/>
<text x="226" y="22.5" class="soft" text-anchor="middle">équipe</text>
<rect x="260" y="10" width="78" height="42" rx="10" class="win"/>
<text x="299.0" y="35.5" class="dark" text-anchor="middle">MAPPO</text>
<path class="line" d="M100,60V104"/>
<path class="tip" d="M100,112l-5,-8L105,104z"/>
<text x="110" y="90.5" class="soft">un seul</text>
<rect x="2" y="114" width="196" height="58" rx="10"/>
<text x="100.0" y="139.5" text-anchor="middle">2. Chaque essai est-il</text>
<text x="100.0" y="155.5" text-anchor="middle">rapide ou lent ?</text>
<path class="line" d="M198,143H250"/>
<path class="tip" d="M258,143l-8,-5L250,148z"/>
<text x="226" y="134.5" class="soft" text-anchor="middle">rapide</text>
<rect x="260" y="122" width="78" height="42" rx="10" class="win"/>
<text x="299.0" y="147.5" class="dark" text-anchor="middle">PPO</text>
<path class="line" d="M100,172V216"/>
<path class="tip" d="M100,224l-5,-8L105,216z"/>
<text x="110" y="202.5" class="soft">lent ou coûteux</text>
<rect x="2" y="226" width="336" height="44" rx="10"/>
<text x="170.0" y="252.5" text-anchor="middle">3. Que décide l’agent ?</text>
<path class="line" d="M56,270V282"/>
<path class="tip" d="M56,290l-5,-8L61,282z"/>
<text x="56" y="307.5" class="soft" text-anchor="middle">un choix</text>
<text x="56" y="323.5" class="soft" text-anchor="middle">dans une liste</text>
<rect x="10" y="336" width="92" height="42" rx="10" class="win"/>
<text x="56.0" y="361.5" class="dark" text-anchor="middle">DQN</text>
<path class="line" d="M170,270V282"/>
<path class="tip" d="M170,290l-5,-8L175,282z"/>
<text x="170" y="307.5" class="soft" text-anchor="middle">des</text>
<text x="170" y="323.5" class="soft" text-anchor="middle">quantités</text>
<rect x="124" y="336" width="92" height="42" rx="10" class="win"/>
<text x="170.0" y="361.5" class="dark" text-anchor="middle">SAC</text>
<path class="line" d="M284,270V282"/>
<path class="tip" d="M284,290l-5,-8L289,282z"/>
<text x="284" y="307.5" class="soft" text-anchor="middle">les deux</text>
<text x="284" y="323.5" class="soft" text-anchor="middle">à la fois</text>
<rect x="238" y="336" width="92" height="42" rx="10" class="win"/>
<text x="284.0" y="361.5" class="dark" text-anchor="middle">PPO</text>
</svg></figure>

1. **Un seul agent, ou une équipe ?** Une équipe, ce sont plusieurs agents qui travaillent ensemble, comme deux robots dont l’un tient la porte à l’autre. Un adversaire ne fait pas une équipe.
2. **Chaque essai est-il rapide ou lent ?** Un jeu simple joue des milliers de décisions par seconde : les essais sont rapides. Une cuve d’eau met environ une minute à réagir : les essais sont lents.
3. **Que décide l’agent ?** *Gauche, droite ou ne pas bouger*, c’est un **choix dans une liste**. *Ouvrir la vanne à 40 %*, c’est une **quantité**.

> Dans le doute : PPO. Vous pourrez essayer un autre algorithme plus tard, [dans le même projet](#changer-dalgorithme-dans-studio).

Une exception : si l’agent doit se souvenir de ce qu’il ne voit plus, le réseau a besoin d’une mémoire (un bloc `gru` ou `lstm`). Prenez alors PPO,
ou MAPPO pour une équipe. [L’orage](../../learn.html#lesson/storm) montre un tel réseau.

## Les quatre algorithmes

<div class="algorithm">

### PPO : progresser par petites corrections

<figure class="diagram"><svg viewBox="0 0 340 136" role="img" aria-label="PPO joue une séance, corrige un peu l’agent, oublie la séance, puis en joue une nouvelle.">
<rect x="2" y="26" width="96" height="56" rx="10" class="on"/>
<text x="50.0" y="50.5" text-anchor="middle">Une séance</text>
<text x="50.0" y="66.5" text-anchor="middle">de jeu</text>
<path class="line" d="M98,54H112"/>
<path class="tip" d="M120,54l-8,-5L112,59z"/>
<rect x="122" y="26" width="96" height="56" rx="10" class="on"/>
<text x="170.0" y="50.5" text-anchor="middle">Une petite</text>
<text x="170.0" y="66.5" text-anchor="middle">correction</text>
<path class="line" d="M218,54H232"/>
<path class="tip" d="M240,54l-8,-5L232,59z"/>
<rect x="242" y="26" width="96" height="56" rx="10" class="old"/>
<text x="290.0" y="50.5" class="soft" text-anchor="middle">Séance</text>
<text x="290.0" y="66.5" class="soft" text-anchor="middle">oubliée</text>
<path class="line" d="M290,82V108H50V92"/>
<path class="tip" d="M50,84l-5,8L55,92z"/>
<text x="170" y="128.5" class="soft" text-anchor="middle">nouvelle séance</text>
</svg></figure>

Avec PPO, l’agent joue pendant une séance. L’algorithme compare les résultats à ce qui était prévu et ajuste un peu l’agent. Il supprime ensuite les données de cette séance et en commence une nouvelle. Les corrections sont volontairement petites, pour qu’une mauvaise séance n’efface pas ce que l’agent a appris.

- **Prenez-le** pour commencer, quand les essais sont rapides, ou quand l’agent décide un choix et une quantité en même temps.
- **Évitez-le** quand chaque essai est lent ou coûteux : il jette chaque séance après en avoir appris.
- **À essayer :** [arrêter un chariot sur une cible](../../example.html?game=cart), [apprendre à marcher à un robot](../../example.html?game=walker) ou [piloter une voiture de course](../../example.html?game=apex).
- **Pour comprendre chaque étape :** [PPO en détail](../algorithms/ppo.md).

</div>

<div class="algorithm">

### DQN : donner une note à chaque choix

<figure class="diagram"><svg viewBox="0 0 340 142" role="img" aria-label="DQN relit son carnet d’essais, donne une note à chaque bac et choisit la meilleure.">
<rect x="2" y="18" width="92" height="92" rx="8"/>
<path class="line faint" d="M16,32h64"/>
<path class="line faint" d="M16,43h64"/>
<path class="line faint" d="M16,54h64"/>
<text x="48" y="80.5" text-anchor="middle">Carnet</text>
<text x="48" y="96.5" text-anchor="middle">d’essais</text>
<path class="line" d="M94,64H118"/>
<path class="tip" d="M126,64l-8,-5L118,69z"/>
<rect class="bar" x="222" y="24" width="38" height="18" rx="4"/>
<text x="214" y="37.5" class="soft" text-anchor="end">vis</text>
<rect class="win" x="222" y="58" width="108" height="18" rx="4"/>
<text x="214" y="71.5" text-anchor="end">écrou</text>
<rect class="bar" x="222" y="92" width="20" height="18" rx="4"/>
<text x="214" y="105.5" class="soft" text-anchor="end">engrenage</text>
<text x="334" y="132.5" class="soft" text-anchor="end">meilleure note : choisie</text>
</svg></figure>

Prenons l’exemple d’une ligne de tri. Pour chaque pièce, DQN estime le nombre de points que rapporterait chaque bac, puis choisit la meilleure estimation. Il conserve aussi ses essais dans une mémoire et les réutilise. Un même essai peut donc servir de nombreuses fois.

- **Prenez-le** pour un seul agent, un seul choix dans une liste, et des essais lents ou de grandes images.
- **Évitez-le** pour des quantités, pour plusieurs décisions à la fois ou pour une équipe.
- **À essayer :** [trier des pièces filmées par une caméra](../tutorials/sort-parts.md) (guide en anglais).
- **Pour comprendre chaque étape :** [DQN en détail](../algorithms/dqn.md).

</div>

<div class="algorithm">

### SAC : régler des valeurs continues

<figure class="diagram"><svg viewBox="0 0 340 142" role="img" aria-label="SAC relit son carnet d’essais, règle une quantité entre peu et beaucoup, et essaie aussi les valeurs voisines.">
<rect x="2" y="18" width="92" height="92" rx="8"/>
<path class="line faint" d="M16,32h64"/>
<path class="line faint" d="M16,43h64"/>
<path class="line faint" d="M16,54h64"/>
<text x="48" y="80.5" text-anchor="middle">Carnet</text>
<text x="48" y="96.5" text-anchor="middle">d’essais</text>
<path class="line" d="M94,64H118"/>
<path class="tip" d="M126,64l-8,-5L118,69z"/>
<path class="hill" d="M150,88C205,88 215,28 246,28S287,88 330,88z"/>
<path class="line" d="M142,88H334"/>
<circle cx="246" cy="88" r="9"/>
<text x="142" y="116.5" class="soft">peu</text>
<text x="334" y="116.5" class="soft" text-anchor="end">beaucoup</text>
<text x="246" y="134.5" class="soft" text-anchor="middle">il essaie aussi autour</text>
</svg></figure>

SAC conserve aussi ses essais, mais il règle des valeurs continues au lieu de choisir dans une liste, comme la température d’une douche. Il reçoit un petit bonus quand il varie ses actions. Il continue donc à explorer autour de la valeur qui lui semble la meilleure, et devient précis quand la précision est utile.

- **Prenez-le** pour un seul agent qui règle des quantités, quand les essais sont lents ou coûteux : une pompe, un chauffage, un moteur.
- **Évitez-le** pour des choix dans une liste ou pour une équipe. Quand les essais ne coûtent rien, PPO peut en jouer beaucoup plus et finir meilleur.
- **À essayer :** [Tenir le niveau de quatre cuves](../tutorials/four-tanks.md), avec deux pompes et des tuyaux croisés. Les autres exemples sont dans [la galerie](../../example.html).
- **Pour comprendre chaque étape :** [SAC en détail](../algorithms/sac.md).

</div>

<div class="algorithm">

### MAPPO : la version de PPO pour les équipes

<figure class="diagram"><svg viewBox="0 0 340 148" role="img" aria-label="Pendant l’entraînement, un entraîneur voit les trois agents. Chaque agent ne voit que ce qui l’entoure.">
<path class="line dash" d="M170,46L70,92"/>
<circle class="agent" cx="70" cy="104" r="13"/>
<text x="70" y="108.5" text-anchor="middle">1</text>
<path class="line dash" d="M170,46L170,92"/>
<circle class="agent" cx="170" cy="104" r="13"/>
<text x="170" y="108.5" text-anchor="middle">2</text>
<path class="line dash" d="M170,46L270,92"/>
<circle class="agent" cx="270" cy="104" r="13"/>
<text x="270" y="108.5" text-anchor="middle">3</text>
<rect x="90" y="4" width="160" height="42" rx="10" class="on"/>
<text x="170.0" y="29.5" text-anchor="middle">L’entraîneur voit tout</text>
<text x="170" y="140.5" class="soft" text-anchor="middle">chaque agent voit sa part</text>
</svg></figure>

MAPPO adapte PPO à plusieurs agents. Pendant l’entraînement, un réseau supplémentaire joue le rôle d’entraîneur : il observe tous les agents et évalue la situation de l’équipe. Chaque agent décide à partir de ses propres observations. Une fois l’entraînement terminé, l’équipe joue sans l’entraîneur.

- **Prenez-le** dès que plusieurs agents doivent travailler ensemble. PPOStudio le sélectionne automatiquement pour une équipe.
- **Évitez-le** pour un seul agent : PPO suffit.
- **À essayer :** [deux robots, une porte et une étoile](../../learn.html#lesson/starteam), ou [deux oiseaux qui volent ensemble](../../example.html?game=flappyteam). Nous le mesurons aussi sur [Simple Spread](../../index.html#benchmarks), une épreuve publique où trois agents se partagent trois cibles.
- **Pour comprendre chaque étape :** [MAPPO en détail](../algorithms/mappo.md).

</div>

## Partir d’un exemple existant

<div class="algorithm">

### Imitation : copier un programme existant

<figure class="diagram"><svg viewBox="0 0 340 86" role="img" aria-label="Le professeur travaille, l’agent le copie, puis il le dépasse.">
<rect x="2" y="16" width="96" height="56" rx="10" class="on"/>
<text x="50.0" y="40.5" text-anchor="middle">Le professeur</text>
<text x="50.0" y="56.5" text-anchor="middle">travaille</text>
<path class="line" d="M98,44H112"/>
<path class="tip" d="M120,44l-8,-5L112,49z"/>
<rect x="122" y="16" width="96" height="56" rx="10" class="on"/>
<text x="170.0" y="40.5" text-anchor="middle">L’agent</text>
<text x="170.0" y="56.5" text-anchor="middle">le copie</text>
<path class="line" d="M218,44H232"/>
<path class="tip" d="M240,44l-8,-5L232,49z"/>
<rect x="242" y="16" width="96" height="56" rx="10" class="on"/>
<text x="290.0" y="40.5" text-anchor="middle">Puis il</text>
<text x="290.0" y="56.5" text-anchor="middle">le dépasse</text>
</svg></figure>

Si un régulateur, un programme ou une autre IA sait déjà accomplir la tâche, l’agent peut étudier ses décisions et apprendre à les reproduire. Cela prend quelques secondes, sans simulation ni récompense.
Ensuite, SAC ou PPO peut continuer à partir de cette copie, avec les récompenses, pour faire mieux.

- **Prenez-la** quand un professeur existe et que les essais sont lents ou coûteux, ou pour mettre le même comportement dans un fichier C.
- **Évitez-la** pour une équipe, pour un réseau avec une mémoire, ou si l’agent ne voit pas ce que voit son professeur. Sans entraînement supplémentaire, la copie ne peut pas dépasser son modèle.
- **À essayer :** [Imiter un régulateur, puis le dépasser](../tutorials/copy-a-controller.md), depuis la version 2.5.
- **Pour comprendre chaque étape :** [L’imitation en détail](../algorithms/imitation.md).

</div>

## Comparatif

<div class="versus">

| | PPO | DQN | SAC | MAPPO |
|---|---|---|---|---|
| **Ce qu’il décide** | choix, quantités, ou les deux | un choix dans une liste | quantités | choix, quantités, ou les deux |
| **Équipe** | non | non | non | oui |
| **Garde ses anciens essais** | non | oui | oui | non |
| **Apprend avec peu d’essais** | non | souvent | souvent | non |
| **Calcul par essai** | faible | plus élevé | le plus élevé | faible |
| **Réseau avec une mémoire** (`gru`, `lstm`) | oui | non | non | oui |

</div>

Un **essai**, ici, c’est une décision de l’agent. Notre documentation l’appelle aussi un **pas** (*step* en anglais).

### La même machine, deux algorithmes

Dans l’exemple Tanks, l’agent décide toutes les 15 secondes. Une vraie installation ne donnerait que 5 760 décisions par jour. Voici l’erreur moyenne sur le niveau d’eau, en simulation :
plus elle est petite, mieux c’est.

| Qui commande les pompes | Décisions pour apprendre | Erreur moyenne |
|---|---|---|
| PID, le régulateur classique des usines | aucune, réglé à part | 0,935 cm |
| PPO | 160 000 | 0,903 cm |
| **SAC** | 160 000 | **0,861 cm** |
| PPO, avec une décision toutes les 5 secondes | 3,3 millions | 0,81 à 0,83 cm |

Avec le même nombre de décisions, SAC obtient un meilleur résultat. Avec vingt fois plus de décisions, PPO le dépasse. Le meilleur choix dépend donc du coût de chaque essai.

## Changer d’algorithme dans Studio

L’interface de Studio est en anglais. Les mots en gras sont ceux que vous verrez à l’écran.

1. Ouvrez votre projet, puis la page **Training**, onglet **Settings**.
2. La première ligne est **Learning algorithm** (l’algorithme d’apprentissage). Choisissez PPO, DQN, SAC ou Imitation. Un algorithme qui ne peut pas apprendre votre projet est grisé : laissez la souris dessus pour lire pourquoi. Une équipe apprend toujours avec MAPPO.
3. Avec SAC, Studio donne la liste de ce qui manque à votre projet. Cliquez sur **Fix** (réparer) à côté de chaque ligne. Le **?** explique la raison.
4. Si Studio dit que l’environnement doit être recompilé, lancez la commande qu’il donne.
5. Lancez un nouvel entraînement.

**Un modèle entraîné ne peut pas changer d’algorithme.** Il faut recommencer l’entraînement. Seule exception : une copie faite par imitation, que SAC ou PPO peut améliorer. Gardez une copie de votre projet si vous voulez comparer les deux.

Le même choix s’écrit à la ligne `algorithm` de [`training.json`](../reference/project-files.md#trainingjson) (page en anglais).

## Vocabulaire

- **Politique** (*policy*) : la règle que l’agent suit pour décider. L’entraînement améliore cette règle, que vous pouvez ensuite exporter.
- **Acteur** (*actor*) : le réseau qui contient cette politique. Il reçoit les observations et choisit l’action.
- **Critique** (*critic*) : le réseau qui évalue la situation. Il sert seulement pendant l’entraînement. DQN n’en a pas : ses notes servent aussi à décider.
- **Entropie** (*entropy*) : la variété des décisions de l’agent. Quand elle est élevée, il essaie beaucoup d’actions différentes. Quand elle est faible, il choisit presque toujours la même.
- **On-policy** : l’algorithme apprend seulement à partir des derniers essais, puis les supprime. C’est le cas de PPO et de MAPPO.
- **Off-policy** : l’algorithme apprend aussi à partir d’essais plus anciens, conservés dans une **mémoire de rejeu** (*replay memory*). C’est le cas de DQN et de SAC.

## Pour continuer

Si vous débutez, commencez par [entraîner votre première IA](../../learn.html#lesson/pong). Pour voir chaque calcul, lisez [PPO pas à pas](../tutorials/ppo-step-by-step.md) (en anglais). Si le score ne progresse pas, changer d’algorithme est rarement la première solution. Consultez plutôt [Mon agent n’apprend pas](why-not-learning.md) (en anglais).
