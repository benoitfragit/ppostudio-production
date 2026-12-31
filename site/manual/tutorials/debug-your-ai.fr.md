# Déboguer votre IA

[Documentation](../README.md) › Tutorials

Une IA qui n'apprend pas n'affiche aucun message d'erreur : l'entraînement se termine et le score reste mauvais. Ce tutoriel vous apprend à trouver la cause. Vous partez d'un drone dont le code contient **trois erreurs volontaires**, et vous les corrigez une par une avec les outils de Studio.

![Dans Evaluation, Studio liste les vols ratés. Un clic sur Watch ouvre un vol dans le Viewer : le vent pousse le drone hors de la cible.](../images/debug/watch.gif)

*La partie 6 de ce tutoriel : Studio liste les vols ratés, et vous les regardez pour comprendre ce qui se passe.*

| Partie | Ce que vous faites | Vols réussis |
|---|---|---|
| [1](#1-préparer-le-projet) | préparer le projet | |
| [2](#2-constater-que-lia-napprend-pas) | constater que l'IA n'apprend pas | 2 % |
| [3](#3-vérifier-le-jeu-avant-lentraînement) | vérifier le jeu avec **Check environment** | |
| [4](#4-corriger-les-deux-premières-erreurs) | corriger les deux premières erreurs | |
| [5](#5-entraîner-de-nouveau) | entraîner de nouveau | 66 % |
| [6](#6-regarder-les-vols-ratés) | regarder les vols ratés | |
| [7](#7-corriger-la-troisième-erreur) | corriger la troisième erreur | 100 % |
| [8](#8-repérer-une-compétence-oubliée) | repérer une compétence oubliée | |
| [9](#9-empêcher-loubli-avec-des-rappels) | empêcher l'oubli avec des rappels | |
| [10](#10-déboguer-votre-propre-ia) | choisir le bon outil pour votre propre IA | |

Comptez environ une demi-heure. Chaque entraînement dure une dizaine de secondes. Vous devez savoir lire du C++ ; les notions utiles d'apprentissage automatique sont expliquées au passage.

Le drone est celui du tutoriel [Brancher votre simulation](connect-your-simulation.md). Vous n'avez pas besoin de l'avoir suivi : le drone doit rejoindre une cible au milieu d'une pièce et y rester, malgré le vent.

## 1. Préparer le projet

1. [Installez le SDK](../../api.html#install), qui contient Studio et les outils de compilation de PPOStudio, en version 2.8.0 ou plus récente, dans le dossier `ppostudio` de votre dossier personnel. Il vous faut aussi CMake et un compilateur C++.
2. [Téléchargez le projet à déboguer (drone-debug.zip)](../../api/drone-debug.zip) et décompressez-le.
3. Ouvrez un terminal dans le dossier `drone-debug`. Sous Windows, utilisez **Developer PowerShell for VS 2022**.

Indiquez au terminal où se trouve PPOStudio. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

Vérifiez la version installée. La réponse doit être `ppokit-run 2.8.0` ou une version plus récente :

```sh
ppokit-run --version
```

Compilez le projet :

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

La compilation se termine par `Built target drone_libraries`, ou par une ligne qui cite cette cible sous Windows. Elle réussit : aucune des trois erreurs n'empêche de compiler, et c'est ce qui les rend difficiles à trouver.

Ouvrez enfin le projet dans Studio :

```sh
ppokit-studio .
```

Ce terminal reste occupé tant que Studio est ouvert. Ouvrez-en un second dans le même dossier pour les compilations suivantes, et indiquez-lui aussi où se trouve PPOStudio.

## 2. Constater que l'IA n'apprend pas

![Un clic sur Train lance 100 mises à jour. La courbe monte à peine et Studio annonce que l'objectif n'est pas atteint : 2 % au lieu de 95 %.](../images/debug/train.gif)

1. Cliquez sur **Train**, en haut à droite.
2. Attendez la fin des 100 mises à jour, soit une dizaine de secondes. À chaque mise à jour, l'IA joue 4 096 pas de simulation, puis corrige plusieurs fois son réseau de neurones, la partie qui choisit les actions.
3. Lisez la ligne d'état, sous le nom du projet.

Studio annonce `Goal not reached: 'drone_validation' at 2 % of 95 %`. Pendant l'évaluation, l'IA a fait 64 vols et n'en a réussi qu'un seul. L'objectif était de 95 %. Studio propose de cliquer sur **Train** pour continuer : ne le faites pas encore.

À ce stade, beaucoup de gens allongent l'entraînement ou changent les réglages. **Vérifiez d'abord le jeu** : si l'IA reçoit de mauvaises informations, aucun réglage ne l'aidera.

## 3. Vérifier le jeu avant l'entraînement

![Dans Environment, un clic sur Check environment affiche deux lignes : vz n'a jamais changé et OnTarget n'a jamais été reçue.](../images/debug/check.gif)

1. Cliquez sur **Environment** dans le menu de gauche, puis sur l'onglet **Task**.
2. Cliquez sur **Check environment**, en haut à droite.

Studio joue quelques parties avec des actions prises au hasard et observe ce que le jeu renvoie. Il travaille sur une copie : votre projet et votre IA ne changent pas. Deux lignes orange apparaissent. Elles commencent par **Watch**, qui signifie ici « à surveiller » :

| Studio affiche | Ce que cela veut dire |
|---|---|
| `vz` Never changed. Check where the game updates it. | l'IA reçoit toujours la même valeur pour la vitesse verticale. Elle pilote sans savoir si elle monte ou si elle descend. |
| `OnTarget` Never received. Check when the game gives it. | la récompense donnée sur la cible n'a jamais été reçue. L'IA ne peut pas savoir que c'est le but. |

La même vérification existe dans le terminal :

```sh
ppokit-run check --project .
```

```text
Check: vz  Never changed. Check where the game updates it.
Check: OnTarget  Never received. Check when the game gives it.
```

Ces lignes sont des indices et non des preuves. Une valeur peut rester fixe pour une bonne raison, par exemple si elle décrit un obstacle que le hasard n'atteint jamais. Studio ne bloque donc jamais l'entraînement : c'est à vous de regarder le code.

**Check environment** signale aussi une action qui n'a aucun effet, un nombre invalide, et un jeu qui ne donne pas deux fois le même résultat avec le même tirage.

## 4. Corriger les deux premières erreurs

Ouvrez `environment.cpp` dans votre éditeur de texte. Ce fichier relie la simulation à PPOStudio.

### La vitesse verticale

Cherchez la fonction `Observe`, qui écrit ce que l'IA voit :

```cpp
void Observe(float* observation) const
{
    observation[0] = static_cast<float>(drone_.x / 5.0);
    observation[1] = static_cast<float>((drone_.z - 5.0) / 5.0);
    observation[2] = static_cast<float>(drone_.vx / 5.0);
}
```

Le fichier `task.json` annonce quatre valeurs : `x`, `z`, `vx` et `vz`. La fonction n'en écrit que trois, donc `vz` reste à zéro. Ajoutez la ligne qui manque, juste après `observation[2]` :

```cpp
observation[3] = static_cast<float>(drone_.vz / 5.0);
```

### La récompense sur la cible

Cherchez maintenant la ligne qui calcule `rewards[0]`, dans la fonction `Step` :

```cpp
rewards[0] = weights_[0] * (after < 1 / 2 ? 0.05 : 0.0);
```

`after` est la distance entre le drone et la cible. La condition devait être « à moins d'un demi-mètre ». Mais en C++, `1 / 2` divise deux nombres entiers et donne `0`. La distance n'est jamais inférieure à zéro, donc la récompense n'est jamais donnée. Remplacez `1 / 2` par `0.5` :

```cpp
rewards[0] = weights_[0] * (after < 0.5 ? 0.05 : 0.0);
```

### Compiler et vérifier

![Après la compilation, Check environment affiche « No problem found », puis Launch settings s'ouvre.](../images/debug/fixed.gif)

1. Si la fenêtre du drone est ouverte, fermez-la avec **Close viewer** : sous Windows, elle peut empêcher la compilation de remplacer les fichiers.
2. Enregistrez `environment.cpp`, puis compilez dans le second terminal :

```sh
cmake --build build --config Release
```

3. Revenez dans Studio, sur **Environment**, puis **Task**.
4. Cliquez de nouveau sur **Check environment**.

Studio affiche maintenant **No problem found**. Vous n'avez pas besoin de fermer ni de rouvrir Studio après une compilation.

## 5. Entraîner de nouveau

![Dans Launch settings, From scratch est choisi, puis Train est lancé. La courbe monte et l'évaluation atteint 66 %.](../images/debug/again.gif)

L'IA précédente a appris sans voir sa vitesse verticale. Repartez de zéro :

1. Cliquez sur **Launch settings...**, en haut à droite.
2. Dans **Start**, choisissez **From scratch**. L'ancien entraînement est conservé dans `checkpoints/archive`.
3. Cliquez sur **Done**.
4. Cliquez sur **Train** et attendez la fin.

La réussite passe de 2 % à 66 %. Le progrès est net, mais l'objectif de 95 % n'est toujours pas atteint. **Check environment** ne signale pourtant plus rien. Il faut donc regarder ce que fait l'IA.

Studio remarque que le score montait encore et propose d'entraîner plus longtemps (`train longer`). C'est un bon réflexe en général, mais pas ici. Nous avons essayé : après 500 mises à jour au lieu de 100, la réussite est de 67 %.

## 6. Regarder les vols ratés

![Evaluate now affiche 22 vols ratés sur 64. Record replay les enregistre, puis Watch ouvre un vol : le drone est emporté par le vent.](../images/debug/watch.gif)

1. Cliquez sur **Evaluation** dans le menu de gauche.
2. Choisissez l'onglet **drone_validation**, puis cliquez sur **Evaluate now**. L'IA refait ses 64 vols.
3. Sous le résultat, Studio affiche `22 failed out of 64` et la liste des vols ratés. `held = no` signifie que le drone n'était pas sur la cible à la fin du vol.
4. Cliquez sur **Watch** devant un vol. Studio répond `This evaluation has no replay` : les images n'ont pas encore été enregistrées.
5. Cliquez sur **Record replay**. L'évaluation est rejouée et enregistrée.
6. Cliquez de nouveau sur **Watch**, par exemple devant le vol 2, puis devant le vol 7.

Dans la fenêtre qui s'ouvre, le cercle est la cible. Le vent et la distance sont écrits en haut. La touche Espace met la lecture en pause. Les flèches gauche et droite reculent ou avancent d'une image.

Regardez le vol 2. Le drone arrive sur la cible, puis il s'en éloigne lentement, toujours dans le sens du vent. Au vol 7, il n'arrive même pas à la cible. Les vols ratés ont un point commun : **le vent y est plus fort**.

| Vent, en m/s² | Dans nos 64 vols |
|---|---|
| moins de 0,84 | tous réussis |
| plus de 0,92 | tous ratés |

Le drone sait où aller, mais il n'a pas assez de force pour y rester. La cause est donc à chercher dans la commande du moteur.

## 7. Corriger la troisième erreur

Dans `drone.hpp`, le commentaire de la fonction `Advance` indique que la poussée latérale `side` va de -4 à 4 m/s². Comparez avec la ligne qui la calcule au début de `Step`, dans `environment.cpp` :

```cpp
double const side = std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
```

L'IA répond entre -1 et 1, et cette valeur est envoyée telle quelle au moteur. Le drone n'utilise que le quart de sa force : il ne peut pas résister à un vent qui dépasse 1 m/s². Il manque la conversion :

```cpp
double const side = 4.0 * std::clamp(static_cast<double>(action[0]), -1.0, 1.0);
```

**Check environment** ne pouvait pas trouver cette erreur : les observations changeaient et les récompenses arrivaient. Seul le comportement de l'IA la montrait.

Enregistrez `environment.cpp`, fermez la fenêtre du drone, puis compilez :

```sh
cmake --build build --config Release
```

![Un nouvel entraînement depuis zéro : la courbe atteint son maximum vers la mise à jour 25 et y reste.](../images/debug/passed.gif)

Dans Studio, ouvrez **Launch settings...** et choisissez de nouveau **From scratch**, car ce choix ne vaut que pour un entraînement. Cliquez sur **Done**, puis sur **Train**. Cette fois, la courbe atteint son maximum vers la mise à jour 25 et y reste. À la fin, ouvrez **Overview** : la dernière évaluation indique `passed`.

Terminez par l'évaluation de confirmation, qui utilise des vols jamais vus pendant l'entraînement :

```sh
ppokit-run eval --project . --suite drone_confirmation
```

```text
evaluation 'drone_confirmation' at update 100: 128 episodes, passed  [held.rate 1 ok]
```

Les 128 vols sont réussis. Les trois erreurs sont corrigées.

## 8. Repérer une compétence oubliée

Il existe un problème plus discret : une IA peut perdre ce qu'elle savait faire. Cela arrive quand on l'entraîne par étapes, avec un **curriculum**. Celui du projet a deux étapes :

| Étape | Vent |
|---|---|
| `wind-left` | de -2 à -1 m/s², il pousse vers la gauche |
| `wind-right` | de 1 à 2 m/s², il pousse vers la droite |

### Apprendre la première étape

![Le curriculum est activé, 20 mises à jour sont lancées depuis zéro, puis Check earlier stages affiche 100 % pour wind-left.](../images/debug/stage-one.gif)

1. Cliquez sur **Environment**, puis sur l'onglet **Curriculum**.
2. Cochez **Use a curriculum**.
3. Cliquez sur **Launch settings...**. Dans **Start**, choisissez **From scratch**. Dans **Length**, choisissez **More updates** et écrivez `20`. Cliquez sur **Done**.
4. Cliquez sur **Train** et attendez la fin.
5. Revenez dans **Environment**, puis **Curriculum**. La première étape est réussie et la deuxième commence.
6. Cliquez sur **Check earlier stages**, en bas de la page. Studio évalue l'IA sur l'étape déjà réussie et ajoute une colonne au tableau : `wind-left` est à 100 %.

### Apprendre la deuxième étape

![Après 10 mises à jour de plus, le curriculum est terminé, mais la vérification annonce que l'étape 1 est tombée de 100 % à 0 %.](../images/debug/forget.gif)

1. Ouvrez **Launch settings...**. Dans **Start**, choisissez cette fois **Continue**, puis cliquez sur **Done**.
2. Cliquez sur **Train**. L'entraînement s'arrête de lui-même à la mise à jour 30, avec le message `Curriculum completed`.
3. Revenez dans **Environment**, puis **Curriculum**, et cliquez sur **Check earlier stages**.

Studio affiche en orange `Stage 1 dropped from 100 % to 0 %`. Toutes les étapes du curriculum sont marquées comme réussies, et pourtant l'IA ne sait plus voler quand le vent pousse vers la gauche.

Pendant la deuxième étape, le vent poussait toujours vers la droite. Le réseau s'est adapté à ce vent et a remplacé ce qu'il avait appris avant. Sans cette vérification, vous ne l'auriez découvert qu'en utilisant l'IA.

## 9. Empêcher l'oubli avec des rappels

La solution consiste à revoir régulièrement les étapes déjà réussies. PPOStudio appelle cela des **rehearsals**, des rappels.

![Dans l'étape wind-right, la partie Rehearsals est ouverte. Updates per block vaut 1, Every N blocks vaut 2, puis Save est cliqué.](../images/debug/rehearsals.gif)

1. Dans **Curriculum**, cliquez sur **2 wind-right** dans la liste **Stages**.
2. Ouvrez **Rehearsals**, sous **Scenario parameters**.
3. Dans **Updates per block**, écrivez `1`. L'entraînement est découpé en blocs, et chaque bloc dure une seule mise à jour.
4. Dans **Every N blocks**, écrivez `2`. Un bloc sur deux revient à une étape précédente. Ces deux réglages valent pour tout le curriculum.
5. Cliquez sur **Save**, en haut à droite.

![Un nouvel entraînement depuis zéro se termine à la mise à jour 90. La vérification affiche 100 % pour les deux étapes.](../images/debug/remembered.gif)

6. Ouvrez **Launch settings...**. Choisissez **From scratch**, puis **More updates** avec `200`, et cliquez sur **Done**.
7. Cliquez sur **Train**. L'entraînement s'arrête dès que la deuxième étape est réussie, ici à la mise à jour 90.
8. Cliquez une dernière fois sur **Check earlier stages**.

Les deux étapes sont à 100 %. La courbe monte et descend à chaque mise à jour : c'est normal, car l'IA passe d'un vent à l'autre. Pour la même raison, Studio écrit **Inconclusive** : il ne peut pas comparer deux étapes différentes. L'entraînement est plus long, mais rien n'est perdu. Nous l'avons refait sept fois avec des tirages différents : les deux étapes finissent toujours entre 95 et 100 %.

Pour ce drone, il existe une solution plus simple : mélanger les deux vents dès le départ, comme dans la partie 7. Un curriculum est utile quand la tâche complète est trop difficile pour commencer.

## 10. Déboguer votre propre IA

Partez de ce que vous constatez :

| Vous constatez | Ouvrez dans Studio | Ce que vous cherchez |
|---|---|---|
| Le score ne monte pas du tout | **Environment → Task → Check environment** | une observation qui ne change jamais, une récompense jamais reçue |
| Le score monte, mais l'IA fait autre chose que prévu | **Training → Progress → Rewards** | une récompense qui domine les autres |
| Le score s'arrête avant l'objectif | **Evaluation → Watch** | le point commun des épisodes ratés |
| Une ancienne compétence disparaît | **Environment → Curriculum → Check earlier stages** | une étape en orange, ou un pourcentage faible |
| Vous voulez savoir quand le comportement a changé | **Training → Time machine** | la première sauvegarde où le comportement est différent |
| Dans une équipe, un agent semble inutile | [**MAPPO diagnostics**](../guides/team-diagnostics.md) | un agent peu actif ou qui ne varie plus ses actions |
| Le score chute ou devient instable | [Stabiliser l'entraînement](../guides/training-stability.md) | les réglages à revoir |

Gardez aussi cet ordre, du plus rapide au plus long :

1. **Vérifiez le jeu** avec **Check environment**, avant chaque premier entraînement et après chaque changement des observations ou des récompenses.
2. **Lancez un entraînement court.** Quelques minutes suffisent pour voir si le score bouge.
3. **Regardez les échecs** avant de toucher aux réglages.
4. **Changez une seule chose à la fois**, puis entraînez depuis zéro pour comparer.

### Les limites de ces outils

- **Check environment** joue au hasard. Une récompense très difficile à obtenir peut être signalée sans qu'il y ait d'erreur. À l'inverse, il ne voit pas une valeur fausse qui varie, comme dans la partie 7.
- Si le jeu est lent ou si ses épisodes sont longs, Studio peut répondre `Not enough play to tell` : trop peu d'épisodes se sont terminés pendant la vérification.
- La liste des vols ratés utilise les mesures de type oui ou non, comme `held`. Si votre évaluation n'en a pas, Studio liste les scores les plus bas sous **Lowest scores**.
- Le bouton **Watch** demande un projet avec un affichage. Pour un jeu en Python, Studio affiche la liste sans ce bouton.

### Les mêmes vérifications dans un terminal

| Dans Studio | Commande |
|---|---|
| **Check environment** | `ppokit-run check --project .` |
| **Evaluate now** | `ppokit-run eval --project . --suite drone_validation` |
| **Record replay** | `ppokit-run eval --replay --project . --suite drone_validation` |
| **Check earlier stages**, pour une étape | `ppokit-run eval --project . --model LATEST --suite drone_validation --curriculum-stage wind-left --report-file stage-1.json` |
| **Training → Progress → Rewards** | `ppokit-run rewards --project .` |

`--report-file` demande un nouveau nom de fichier à chaque fois.

Si l'IA n'apprend toujours pas, continuez avec [Mon agent n'apprend pas](../guides/why-not-learning.md). Quand elle réussit, [exportez-la en C](export-from-studio.md) pour l'utiliser dans votre programme.
