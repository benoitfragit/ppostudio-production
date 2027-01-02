# Piloter plusieurs machines avec un seul modèle

[Documentation](../README.md) › Tutorials

Un Cessna atterrit à 34 m/s. Un A-4, à 84 m/s. Dans FlightControl3D, **le même réseau de neurones** pose ces deux avions, et quatre autres. Il ne sait jamais lequel il pilote.

![Six avions différents se posent en même temps, pilotés par le même réseau](../images/one-model-several-vehicles/six-aircraft.gif)

Cette page montre ce qui rend cela possible, avec les fichiers de l'exemple. La méthode convient aussi à des voitures, des drones, des robots ou des pompes de tailles différentes. Comptez 20 minutes de lecture, puis appliquez-la à votre projet.

| Étape | Dans Studio | Vous allez |
|---|---|---|
| [1](#1-pourquoi-un-seul-modèle) | | comprendre ce qu'un seul modèle change |
| [2](#2-donner-la-valeur-et-ses-limites) | **Environment** | donner au réseau une valeur et ses deux limites |
| [3](#3-ajouter-le-bloc-dynamic-range) | **Network** | ajouter le bloc **Dynamic range** |
| [4](#4-rendre-les-commandes-relatives) | | donner le même sens à zéro pour toutes les machines |
| [5](#5-mélanger-les-machines) | | changer de machine à chaque partie |
| [6](#6-augmenter-la-difficulté) | **Training** | construire un curriculum |
| [7](#7-évaluer-chaque-machine-séparément) | **Evaluation** | demander un seuil pour chaque machine |
| [8](#8-dans-votre-projet) | | adapter la méthode |

**Il vous faut** PPOStudio 2.12 ou plus récent : [téléchargez-le](../../downloads.html). Le jeu FlightControl3D n'est pas fourni avec le SDK. Pour pratiquer, prenez votre propre projet, ou créez-en un avec [Partir d'un projet vide](empty-project.md).

## 1. Pourquoi un seul modèle

La solution habituelle est d'entraîner une IA par machine. Avec six avions, cela fait six entraînements, six modèles à vérifier et six fichiers à livrer. Un avion de plus demande de tout recommencer.

Ici, un seul entraînement de **23 minutes** a suffi pour les six. Nous avons ensuite fait voler ce modèle sur 600 départs qu'il n'avait jamais vus, 100 par avion :

| Avion | Vitesse d'approche | Atterrissages réussis sur 100 |
|---|---:|---:|
| Cessna 172 | 34 m/s | 100 |
| PC-7 | 49 m/s | 97 |
| T-37 | 54 m/s | 99 |
| T-6 | 56 m/s | 97 |
| OV-10 | 75 m/s | 99 |
| A-4 | 84 m/s | 100 |

Dans sept des huit échecs, l'IA n'a pas sorti le train d'atterrissage.

## 2. Donner la valeur et ses limites

Que doit faire l'avion à 50 m/s ? Un Cessna va trop vite. Un A-4 est déjà trop lent pour voler. **Le nombre seul ne suffit pas** : le réseau doit aussi connaître les limites de l'avion.

Le jeu lui donne donc trois nombres, dans cet ordre : la vitesse, la vitesse la plus basse et la vitesse la plus haute. Dans `task.json` :

```json
"airspeed": {
  "fields": ["calibrated_airspeed", "minimum_airspeed", "maximum_airspeed"],
  "convention": "m/s"
}
```

Les deux limites viennent du jeu, qui connaît l'avion présent. Elles changent aussi pendant le vol : un avion qui sort ses volets peut voler plus lentement.

**Dans Studio**, ouvrez **Environment** et ajoutez un groupe d'observations avec trois valeurs : la mesure, son minimum et son maximum. Votre jeu les écrit à chaque pas, dans la même unité. Si vous normalisez ce groupe, laissez ces trois valeurs de côté, sinon elles ne seraient plus comparables.

## 3. Ajouter le bloc Dynamic range

Le bloc **Dynamic range** transforme ces trois nombres en un seul : la place de la vitesse entre ses limites. −1 correspond à la vitesse la plus basse, +1 à la plus haute.

![À gauche, la vitesse de chaque avion en m/s avec ses limites. À droite, la même vitesse entre −1 et +1](../images/one-model-several-vehicles/relative-speed.gif)

*La dernière minute avant le contact, pour les six avions. À gauche, les vitesses en m/s sont toutes différentes. À droite, ce que reçoit le réseau se ressemble.*

**Dans Studio**, ouvrez **Network** :

1. Ajoutez un bloc **Input** et choisissez le groupe qui contient vos trois valeurs.
2. Ajoutez trois blocs **Select**, un par valeur, et reliez-les à l'entrée.
3. Ajoutez un bloc **Dynamic range** et reliez-lui les trois : **Value**, **Minimum** et **Maximum**.
4. Réglez **Mode** sur **Centered [−1, 1]**.
5. Reliez sa sortie au **Concat** qui réunit vos observations.
6. Faites la même chose dans l'onglet **Critic**.

![Le réseau des six avions dans Studio, avec le bloc Dynamic range](../images/one-model-several-vehicles/network.png)

Dans `network.json`, cela donne :

```json
"speed":       { "type": "select", "indices": [0] },
"minimum":     { "type": "select", "indices": [1] },
"maximum":     { "type": "select", "indices": [2] },
"speed_range": { "type": "dynamic_range", "mode": "centered" }
```

Au-delà d'une limite, la valeur dépasse −1 ou +1 : le réseau voit de combien. Les trois modes et les erreurs possibles sont décrits dans [Blocs du réseau](../reference/blocks.md#dynamic-range).

Ne donnez pas en plus la vitesse en m/s au réseau : il pourrait s'en servir pour reconnaître l'avion, au lieu d'apprendre une règle qui vaut pour tous.

## 4. Rendre les commandes relatives

Pour voler droit, chaque avion demande une position différente du manche et des gaz. Si l'IA devait donner ces positions, la même sortie ferait monter un avion et descendre un autre.

Le jeu mesure donc, pour chaque avion, les commandes d'une descente stable. L'IA donne seulement **l'écart** avec ces commandes :

```cpp
// The same output means "no change" for every aircraft.
controls.elevator = trim.elevator + action.elevator;
controls.throttle = trim.throttle + action.throttle * (action.throttle > 0 ? 1 - trim.throttle : trim.throttle);
```

Zéro veut dire « continue comme maintenant » pour les six. C'est aussi un bon début : un réseau pas encore entraîné donne des valeurs proches de zéro, et ses premiers vols descendent déjà vers la piste.

## 5. Mélanger les machines

À chaque nouvelle partie, le jeu passe à l'avion suivant, du début à la fin de l'entraînement :

```cpp
void Reset()
{
    aircraft = (aircraft + 1) % AircraftCount;
    ...
}
```

Un réseau qui apprendrait les avions l'un après l'autre oublierait les premiers.

**Montrez toutes les machines que vous voulez piloter.** Dans un premier essai, le T-37 et l'OV-10 ne participaient pas à l'entraînement. Les quatre autres avions atterrissaient, mais le T-37 touchait la piste 1 à 4 m/s trop vite, et l'OV-10 volait à côté de la piste. Les valeurs relatives transmettent une grande partie du savoir à une nouvelle machine, mais pas tout.

## 6. Augmenter la difficulté

Une IA débutante ne peut pas réussir un départ à 14 km : elle s'écrase bien avant la piste et ne découvre jamais la récompense. Elle commence donc tout près, et le départ s'éloigne de niveau en niveau. Il y en a 13, de la courte ligne droite au circuit complet :

![Les six avions, vus du ciel, partent à côté de la piste, font demi-tour et viennent se poser](../images/one-model-several-vehicles/circuits.gif)

*Un exercice difficile : l'avion part à côté de la piste, dans le mauvais sens. Les six réussissent, chacun à son rythme. Le film est accéléré 36 fois.*

Deux réglages ont compté ici :

- **Un niveau se gagne** : l'IA passe au suivant après 51 atterrissages réussis sur 60. Les anciens niveaux continuent de revenir, pour ne pas être oubliés.
- **Un départ en vol sur cinq est tiré parmi tous les niveaux**, même les plus difficiles. Sans cela, l'IA apprenait que la piste est toujours devant elle, et refusait ensuite de s'en éloigner pour faire un circuit.

**Dans Studio**, suivez [Créer un curriculum](curriculum-in-studio.md) pour construire vos niveaux à la souris.

## 7. Évaluer chaque machine séparément

Une bonne moyenne peut cacher une machine qui échoue toujours : avec cinq avions à 100 % et un avion à 0 %, la moyenne atteint encore 83 %. Le jeu compte donc les réussites de chaque avion, et l'évaluation demande un seuil pour chacun :

```json
"seeds": { "first": 900001, "count": 600 },
"gates": {
  "c172_stopped.rate": ">= 0.9",
  "t6_stopped.rate": ">= 0.9",
  "pc7_stopped.rate": ">= 0.9",
  "a4_stopped.rate": ">= 0.9",
  "t37_stopped.rate": ">= 0.9",
  "ov10_stopped.rate": ">= 0.9"
}
```

Pour obtenir ces chiffres, déclarez une mesure par machine dans `metrics`, dans `task.json`. Les départs de cette évaluation ne servent jamais à l'entraînement.

## 8. Dans votre projet

| Vos machines | La valeur et ses limites | Ce que zéro veut dire |
|---|---|---|
| des voitures | la vitesse, entre 0 et celle que la voiture peut tenir dans ce virage | garder la même vitesse |
| des drones de poids différents | l'inclinaison, entre les deux angles permis | la poussée qui tient le drone en l'air |
| des bras de robot | l'angle de chaque articulation, entre ses deux butées | garder la position |
| des cuves et des pompes | le niveau, entre le minimum et le maximum de la cuve | garder le débit actuel |

Commencez avec **deux machines très différentes**. Si les deux réussissent, ajoutez les autres. Si une seule réussit, vérifiez d'abord que vos valeurs et vos commandes sont bien relatives, puis regardez [Déboguer votre IA](debug-your-ai.md).

**Les limites de cet exemple.** C'est un jeu, sans vent ni panne, et l'IA suit une direction donnée par le programme. Les résultats dépendent aussi du tirage de départ : avec d'autres tirages, l'entraînement peut demander plus longtemps.

Pour la suite : la [page de l'exemple](../../flight.html) montre les films en grand et l'entraînement, et [Blocs du réseau](../reference/blocks.md) décrit tous les blocs.
