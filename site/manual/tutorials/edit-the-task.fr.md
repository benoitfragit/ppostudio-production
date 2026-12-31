# Modifier les récompenses, les observations et les actions dans Studio

[Documentation](../README.md) › Tutoriels

La **tâche** dit ce que l'IA voit, ce qu'elle peut faire et ce qui rapporte des points. Depuis la version 2.10, vous la modifiez à la souris. Vous complétez ensuite le code du jeu, auquel Studio ne touche pas.

![Dans Rewards, un clic sur + Add reward ouvre une fenêtre. La récompense Door vaut 0.5, puis Confirm l'enregistre.](../images/edit/add-reward.gif)

L'exemple est Starbot : un robot doit attraper une étoile derrière un mur percé d'une porte.

| Partie | Ce que vous changez | Faut-il recompiler ? |
|---|---|---|
| [2](#2-changer-le-poids-dune-récompense) | le poids d'une récompense | non |
| [3](#3-ajouter-une-récompense) | ajouter une récompense | oui |
| [4](#4-ajouter-une-observation) | ajouter une observation | oui |
| [5](#5-modifier-une-action) | ajouter un choix à une action | oui |

## 1. Préparer le projet

1. Dans le dossier de PPOStudio, ouvrez `share/PPOStudio/examples`.
2. Copiez le dossier `starbot` à un endroit où vous pouvez écrire.
3. Dans un terminal ouvert dans votre copie, compilez le projet. Sous Windows, utilisez **Developer PowerShell for VS 2022**.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
```

4. Lancez Studio, cliquez sur **Open project** et choisissez votre copie.

Ici, PPOStudio se trouve dans le dossier `ppostudio` de votre dossier personnel. Si vous l'avez mis ailleurs, changez le chemin.

## 2. Changer le poids d'une récompense

![Dans Rewards, le poids de Time passing passe de 1 à 2.](../images/edit/weight.gif)

1. Cliquez sur **Environment**, puis sur **Rewards**.
2. Sur la ligne **Time passing**, écrivez `2` dans **Weight**, puis appuyez sur Entrée.

Le poids multiplie les points de la récompense. Le temps perdu coûte maintenant deux fois plus cher : le robot a davantage intérêt à se dépêcher. Studio enregistre aussitôt, et le prochain **Train** utilise le nouveau poids. Il n'y a rien à compiler.

**Seen from the start** estime ce que chaque récompense rapporte sur une partie. Une barre bien plus longue que les autres signale une récompense qui risque de les masquer.

## 3. Ajouter une récompense

Donnons des points quand le robot franchit la porte.

1. Cliquez sur **+ Add reward**.
2. Remplissez la fenêtre :

| Champ | Valeur | À quoi il sert |
|---|---|---|
| **Project ID** | `Door` | le nom utilisé dans les fichiers |
| **Display name** | `Door crossed` | le nom affiché dans Studio |
| **Weight** | `0.5` | son importance |

3. Cliquez sur **Save**. Studio explique ce que cela change.
4. Cliquez sur **Confirm**.

La récompense est déclarée, mais le jeu ne la donne pas encore. Vous écrirez ce code dans la partie 6.

## 4. Ajouter une observation

Le robot voit où se trouve la porte, mais pas sa largeur. Donnons-lui ce nombre.

![Dans Observations, le groupe door est ouvert avec Edit. Le champ door_width est ajouté, puis enregistré.](../images/edit/add-observation.gif)

1. Cliquez sur **Observations**.
2. Sur la ligne **door**, cliquez sur **Edit**.
3. Cliquez sur **+ Add field** et écrivez `door_width`.
4. Cliquez sur **Save**, puis sur **Confirm**.

La page indique maintenant `6 values in 3 groups`.

Pour créer un nouveau groupe, utilisez **+ Add observation**. La case **Repeat for multiple items** sert aux listes, par exemple les ennemis les plus proches.

## 5. Modifier une action

Le robot choisit parmi quatre directions. Ajoutons un cinquième choix : rester sur place.

![Dans Actions, l'action move est ouverte avec Edit. Le nombre de choix passe de 4 à 5.](../images/edit/edit-action.gif)

1. Cliquez sur **Actions**, puis sur **Edit** à la ligne **move**.
2. Dans **Choices per component**, écrivez `5`.
3. Cliquez sur **Save**, puis sur **Confirm**.

Une action est de l'un de ces trois types :

| Type | Ce que l'IA donne | Exemple |
|---|---|---|
| **Continuous** | un nombre entre un minimum et un maximum | l'angle d'un volant |
| **On/off** | oui ou non | allumer un moteur |
| **Choice** | une option dans une liste | une direction |

Si vous changez le type, changez aussi le bloc de sortie dans **Network**. La fenêtre donne le nom du bloc à utiliser.

## 6. Compléter le jeu

Studio n'a modifié que `task.json`. Ouvrez `environment.cpp` dans votre éditeur de texte et faites quatre ajouts.

Dans `Reset`, avant `Show(observation, world);` :

```cpp
crossedDoor_ = false;
```

Dans `Step`, après la ligne de `rewards[2]` :

```cpp
bool const firstCrossing = crossed && !hitWall && !crossedDoor_;
if (firstCrossing) crossedDoor_ = true;
rewards[3] = weights_[3] * (firstCrossing ? 1.0 : 0.0);
```

Dans `Show`, après la ligne de `observation[4]` :

```cpp
observation[5] = static_cast<float>(doorWidth_);
```

À la fin de la classe, après `bool caught_ = false;` :

```cpp
bool crossedDoor_ = false;
```

Les numéros suivent l'ordre affiché dans Studio : la nouvelle récompense est la quatrième, c'est donc `rewards[3]`. Elle n'est donnée qu'une fois par partie. Sinon, le robot pourrait faire des allers-retours par la porte pour accumuler des points.

Le cinquième choix ne demande aucun code : le jeu ignore déjà une direction qu'il ne connaît pas, et le robot reste donc sur place.

## 7. Compiler, vérifier et entraîner

![Check environment ne trouve aucun problème, puis l'entraînement franchit les quatre étapes.](../images/edit/train.gif)

1. Enregistrez le fichier, puis compilez dans le terminal :

```sh
cmake --build build --config Release
```

2. Dans Studio, ouvrez **Environment** et cliquez sur **Check environment**. La réponse doit être **No problem found**.
3. Ouvrez **Network**. Le bloc `door` donne maintenant 2 valeurs et le bloc `move` a 5 sorties : Studio a adapté ces tailles tout seul.
4. Cliquez sur **Train**.

L'entraînement franchit les quatre étapes du curriculum en quelques secondes. Notre agent reçoit alors la nouvelle récompense : vous la voyez à la ligne **Door crossed**, dans **Training → Progress**.

Si vous oubliez de compiler, l'entraînement ne démarre pas. Le message se termine par `rebuild the libraries`.

## Bon à savoir

- **Une IA déjà entraînée ne convient plus** après une telle modification. Seuls le poids d'une récompense et son nom affiché la laissent utilisable. Studio donne la liste des modèles concernés avant que vous confirmiez, et garde leurs fichiers. Entraînez ensuite de nouveau avec **From scratch**, dans **Launch settings...**.
- Un nouveau groupe d'observations n'est pas relié au réseau. Ajoutez son bloc d'entrée dans **Network**, puis reliez-le.
- **Edit** et **Delete** sont bloqués pendant qu'un programme tourne ou quand une page contient des changements non enregistrés.
- Dans un jeu en Python, modifiez la tâche de la même façon, puis complétez le code du jeu. Il n'y a rien à compiler.
- Pour aller plus loin, lisez comment écrire [les observations, les actions et les récompenses](../reference/your-library.md) dans votre propre code.

L'étape suivante est souvent un [curriculum](curriculum-in-studio.md) : la porte est d'abord large, puis elle rétrécit.
