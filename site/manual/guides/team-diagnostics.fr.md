# Comprendre une équipe d'IA

[Documentation](../README.md) › Guides

Une équipe peut gagner alors qu'un de ses membres ne fait rien. Le score commun ne le montre pas. Depuis la version 2.7, les **MAPPO diagnostics** de Studio mesurent chaque membre séparément. MAPPO est l'algorithme qui entraîne une équipe.

![Dans Launch settings, MAPPO diagnostics est activé toutes les 2 mises à jour, avec les noms A et B. Après l'entraînement, l'onglet Probes compare les deux robots.](../images/debug/team.gif)

L'exemple est Starteam : un robot doit rester sur un bouton pour ouvrir une porte, pendant que l'autre va chercher l'étoile.

## 1. Préparer Starteam

1. Dans le dossier de PPOStudio, ouvrez `share/PPOStudio/examples` et copiez `starteam` à un endroit où vous pouvez écrire.
2. Ouvrez un terminal dans cette copie et [indiquez-lui où se trouve PPOStudio](../tutorials/debug-your-ai.md#1-préparer-le-projet).
3. Compilez le projet, puis ouvrez-le :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-studio .
```

## 2. Activer les mesures

1. Cliquez sur **Launch settings**, puis ouvrez **Advanced settings**.
2. À la ligne **MAPPO diagnostics**, cochez **Record**.
3. Sur la même ligne, écrivez `2` après **every**. Studio fera une mesure toutes les deux mises à jour.
4. Dans **Roles**, écrivez `first,second`. Les rôles servent à comparer des groupes de membres.
5. Dans **Identities**, écrivez `A,B`. Ce sont les noms affichés dans les tableaux.
6. Cliquez sur **Done**, puis sur **Train**.
7. Après une trentaine de secondes, cliquez sur **Stop**. Starteam suit un curriculum : Studio peut afficher un avertissement orange quand l'étape change, c'est normal.

Les noms servent seulement à lire les résultats. L'IA ne les voit pas et ils ne changent pas son apprentissage.

## 3. Lire les résultats

Ouvrez **Training → Progress → Probes**, puis choisissez une mesure dans la liste. Voici celle que nous avons obtenue à la mise à jour 100 :

| Agent | Name | Active steps | Reward | Critic value | Advantage |
|---|---|---|---|---|---|
| 0 | A | 4096 / 4096 | -0.0055 | -0.049 | 0.061 |
| 1 | B | 4096 / 4096 | -0.0055 | -0.024 | 0.055 |

**Agent** est la place du membre dans l'équipe, à partir de 0. Le tableau de Studio contient aussi **Role** et **Share**, la part de chacun dans les récompenses.

| Colonne | Ce qu'elle mesure | Ce qui doit vous alerter |
|---|---|---|
| **Active steps** | les pas où le membre a pu agir, sur ceux où il était là | un membre beaucoup moins actif que les autres |
| **Reward** | sa récompense moyenne par pas | un écart, si les récompenses sont individuelles |
| **Critic value** | les récompenses futures prévues par le critic, un réseau utilisé seulement pendant l'entraînement | un membre dont la valeur s'écarte beaucoup des autres |
| **Advantage** | si ses actions ont donné mieux que ce que le critic prévoyait (GAE) | à comparer sur plusieurs mesures |

Ici, les deux robots agissent autant l'un que l'autre. Leurs récompenses sont identiques parce que Starteam récompense toute l'équipe : cette colonne ne dit donc pas lequel a été le plus utile.

Ouvrez ensuite **Actions of each agent**, en bas de la page :

| Mesure | Ce qu'elle veut dire |
|---|---|
| **Variety** | l'entropie des actions. Pour un choix, une valeur proche de zéro dès le début signifie que le membre fait toujours la même chose. Pour une action continue, elle peut être négative : regardez son évolution |
| **Saturated** | pour un choix, la part des décisions certaines à 99 % ou plus. Pour une action continue, la part des actions aux limites de leur plage. Une valeur élevée est inquiétante au début |

## 4. Voir si deux rôles se gênent

Tous les membres utilisent le même réseau. Deux rôles différents peuvent donc le tirer dans des directions opposées. La carte **Roles** les compare : sa dernière ligne donne le **cosinus** entre deux rôles.

| Cosinus | Interprétation |
|---|---|
| proche de 1 | les deux rôles demandent la même correction |
| proche de 0 | les corrections sont indépendantes |
| négatif | les corrections s'opposent dans cette mesure : Studio écrit **Conflict** |

Dans notre mesure, il vaut 0,13 : les deux robots ne se gênent pas. Une seule valeur négative ne prouve rien. Regardez plusieurs mises à jour avant de conclure.

## 5. Que faire ensuite

| Vous constatez | Essayez d'abord |
|---|---|
| un membre peu actif | vérifier dans votre jeu les conditions qui l'autorisent à agir |
| une variété qui tombe trop tôt | augmenter **Exploration** dans les réglages d'entraînement |
| un cosinus souvent négatif | donner à l'IA une observation qui indique le rôle, pour qu'elle puisse distinguer les deux cas |
| des récompenses identiques, sans savoir qui aide | regarder l'équipe jouer avec **Play** |

Changez une seule chose à la fois, puis comparez avec la même évaluation.

## Dans un terminal

```sh
ppokit-run train --project . --updates 8 --team-diagnostics-every 2 --team-identities A,B --team-roles first,second
```

Les mesures ralentissent un peu l'entraînement. Elles sont désactivées par défaut et ne changent pas ce que l'IA apprend.
