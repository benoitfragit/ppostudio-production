# Créer un curriculum dans Studio

[Documentation](../README.md) › Tutorials

Un **curriculum** fait commencer l'IA par une version facile du jeu, puis augmente la difficulté quand elle réussit. Depuis la version 2.7, vous le créez à la souris, sans écrire de fichier. Ce tutoriel ajoute une étape intermédiaire au jeu Pong. Il n'y a rien à compiler.

![Dans l'onglet Curriculum, l'étape slow est dupliquée, renommée medium, puis sa vitesse de balle est changée. L'entraînement franchit ensuite les trois étapes.](../images/debug/curriculum.gif)

## 1. Ouvrir Pong

1. Dans le dossier de PPOStudio, ouvrez `share/PPOStudio/examples`.
2. Copiez le dossier `pong` à un endroit où vous pouvez écrire.
3. Lancez Studio, cliquez sur **Open project** et choisissez votre copie. Sous Linux, écrivez le chemin de la copie.

## 2. Activer le curriculum

1. Cliquez sur **Environment**, puis sur l'onglet **Curriculum**.
2. Cochez **Use a curriculum**.

Deux étapes apparaissent : `slow`, où la balle est lente, et `fast`, où elle est rapide. Une étape se lit en deux parties :

| Studio affiche | Ce que cela veut dire |
|---|---|
| **Moves on when** 80 **% of** 50 **episodes succeed.** | l'IA est jugée par séries de 50 parties, et passe à la suite quand elle en gagne 80 % |
| **Ball speed from** 0.015 **to** 0.02 | la vitesse de la balle est tirée au hasard entre ces deux valeurs, à chaque partie |

## 3. Ajouter une étape intermédiaire

1. Dans la liste **Stages**, cliquez sur **slow** pour sélectionner cette étape. Cinq icônes se trouvent en haut à droite de l'étape : leur nom apparaît quand le pointeur est dessus.
2. Cliquez sur **Duplicate**, les deux feuilles. Une copie, `slow-2`, est placée juste après.
3. Cliquez sur **Rename**, le crayon, écrivez `medium`, puis cliquez sur **Rename**.
4. Dans **Ball speed**, écrivez `0.018` puis `0.028`.
5. Cliquez sur **Save**, en haut à droite.

Studio vérifie les valeurs avant d'enregistrer. En cas d'erreur, un message indique l'étape concernée.

Les autres boutons fonctionnent de la même façon :

| Bouton | Ce qu'il fait |
|---|---|
| **Add**, au-dessus de la liste | ajoute une étape avec les valeurs par défaut du jeu |
| **Move up** et **Move down**, les deux flèches | déplacent l'étape |
| **Remove**, la corbeille | supprime l'étape, après confirmation |

## 4. Entraîner

1. Cliquez sur **Train**.
2. Suivez l'étape en cours dans **Progress**, au-dessus de la courbe, par exemple `Stage 2 of 3: medium`.

L'entraînement s'arrête de lui-même quand la dernière étape est réussie. Chez nous, c'était à la mise à jour 379. Studio affiche alors `Curriculum completed`.

Le score peut baisser à chaque changement d'étape : le jeu vient de devenir plus difficile.

## 5. Vérifier que rien n'est oublié

1. Revenez dans **Environment**, puis **Curriculum**.
2. Cliquez sur **Check earlier stages**.

Studio évalue l'IA sur les étapes déjà réussies et affiche un pourcentage pour chacune. Il compare ensuite avec la meilleure vérification précédente, et une baisse nette apparaît en orange. La première vérification n'a rien à quoi se comparer : lisez ses pourcentages, ou faites une vérification après chaque étape.

Le tutoriel [Déboguer votre IA](debug-your-ai.md#8-repérer-une-compétence-oubliée) montre un exemple complet, et comment le corriger avec **Rehearsals**. Cette vérification existe depuis la version 2.8.

## 6. Choisir comment passer à l'étape suivante

Ouvrez **Promotion and evaluation** dans une étape. **Judged on** donne trois choix :

| Judged on | Ce que cela demande |
|---|---|
| **Episodes** | l'IA réussit assez de ses parties d'entraînement. C'est la règle la plus simple |
| **Evaluation** | l'IA doit réussir une évaluation séparée, plus fiable. Ce choix apparaît quand une suite est activée pour l'entraînement, dans **Evaluation → Suite settings → During training** |
| **Updates** | l'étape dure un nombre fixe de mises à jour, sans condition de réussite |

## 7. Partir d'un projet sans curriculum

Dans **Environment**, le menu **...** propose **Add a curriculum**, à une condition : `task.json` doit déclarer au moins un réglage du jeu qu'une étape peut changer. Voici celui de Pong :

```json
"scenario": {
  "ball_speed": { "type": "float", "range": [0.015, 0.035], "default": 0.025 }
}
```

Un clic crée la première étape. Ouvrez ensuite **Choose parameters** pour choisir les réglages que cette étape modifie. Regardez aussi **Promotion and evaluation** : si votre jeu n'a pas de mesure nommée `success`, l'étape est validée après 20 mises à jour, quel que soit le score. Il en va de même avec une étape créée par **Add**.

Votre jeu doit aussi appliquer ces valeurs. En C++, c'est le rôle de la fonction `ApplyCurriculumStage`, expliquée dans [Brancher votre simulation](connect-your-simulation.md#10-monter-la-difficulté-par-niveaux).

## Faut-il un curriculum ?

Essayez d'abord sans. Si l'IA apprend directement la tâche complète, un curriculum n'apporte rien. Il devient utile quand elle ne réussit jamais au début, et ne reçoit donc aucune récompense pour la guider.
