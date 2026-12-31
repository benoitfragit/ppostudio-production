# Imiter un régulateur, puis le dépasser

[Documentation](../README.md) › Tutorials

Si un régulateur ou un programme sait déjà accomplir la tâche, l'IA peut commencer par l'**imiter**. Cette étape prend quelques secondes et ne demande pas de récompense. L'IA poursuit ensuite l'entraînement avec des récompenses pour obtenir un meilleur résultat. Cette méthode s'appelle l'**apprentissage par imitation**.

Dans ce tutoriel, l'IA imite le **PID** qui régule le niveau de [quatre cuves](four-tanks.md). Comptez 15 minutes. Vous n'avez pas besoin d'avoir suivi l'autre page.

**Il vous faut**, une fois :

- **le SDK C++ de PPOStudio**, version 2.5 ou plus récente : [téléchargez-le](../../downloads.html?product=sdk) et suivez les étapes de sa page ;
- **CMake et un compilateur C++**. Sous Linux : `sudo apt install cmake g++`. Sous Windows : Visual Studio 2022 avec « Développement Desktop en C++ ».

Dans **chaque nouveau terminal**, tapez d'abord cette ligne. Sous Linux :

```sh
export PATH="$HOME/ppostudio/bin:$PATH"
```

Sous Windows, ouvrez **Developer PowerShell for VS 2022** depuis le menu Démarrer, puis tapez :

```powershell
$env:Path = "$HOME\ppostudio\bin;$env:Path"
```

## 1. Prendre l'exemple

Copiez l'exemple dans votre dossier personnel, compilez-le, puis ouvrez-le. Sous Windows, les mêmes lignes marchent dans Developer PowerShell :

```sh
cd "$HOME"
cp -r "$HOME/ppostudio/share/PPOStudio/examples/tanks" tanks_copy
cd tanks_copy
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-studio .
```

Si vous aviez compilé cet exemple avec une version plus ancienne, refaites cette étape, car l'ancienne version ne contient pas de professeur.

## 2. Enregistrer le professeur

Le **professeur** est ce que l'IA va copier. Dans cet exemple, c'est le PID, déjà réglé.

1. Dans Studio, ouvrez **Training**, onglet **Settings**.
2. Sur la première ligne, **Learning algorithm**, choisissez **Imitation**.
3. Sous **Demonstrations**, cliquez sur **Record the teacher** (enregistrer le professeur).

![Imitation est choisi. Sous Demonstrations, le nombre d'épisodes et le bouton Record the teacher](../images/copy-a-controller/record.png)

**Vous devez voir** « The teacher is recorded: Train copies it. » en haut, et sous **Demonstrations** 100 épisodes, soit 13200 décisions : 80 pour apprendre, 20 mis de côté pour vérifier la copie.
Ces décisions sont dans `demonstrations/teacher.csv`, que vous pouvez ouvrir dans un tableur.

## 3. Copier

Cliquez sur **Train**. L'entraînement dure quelques secondes, car l'IA étudie les décisions du professeur sans lancer la simulation.

![La courbe de la copie, juste au-dessus de la ligne du professeur](../images/copy-a-controller/copy.png)

**Vous devez voir** *Going well* sur la première ligne, et la courbe de la copie près de la ligne « teacher ». C'est l'écart de niveau en centimètres : plus il est bas, mieux c'est. Dans notre essai, l'écart de la copie est supérieur de 4 % à celui du professeur.

Pour l'évaluation finale, sur 200 épisodes nouveaux, laissez Studio ouvert et tapez dans un autre terminal (avec la ligne du début) :

```sh
cd "$HOME/tanks_copy"
ppokit-run eval --project . --suite tanks_confirmation --best
ppokit-run eval --project . --suite tanks_confirmation --teacher
```

La première commande évalue la copie : environ 0.97 cm. La seconde évalue le PID : 0.935 cm. Les deux affichent `not passed` (raté), et c'est normal : cette évaluation demande un meilleur résultat que celui du PID.

## 4. Dépasser le professeur

Une simple copie ne peut pas dépasser son professeur, mais elle constitue un bon point de départ.

1. Revenez dans **Training**, onglet **Settings**.
2. En bas, sous **Go further**, cliquez sur **Improve the copy** (améliorer la copie). L'algorithme redevient SAC, avec ses réglages d'avant.
3. Cliquez sur **Train**. Il faut une à deux minutes.

![La courbe passe sous la ligne du professeur et y reste](../images/copy-a-controller/improve.png)

**Vous devez voir** la courbe passer sous la ligne du professeur. Évaluez de nouveau l'IA :

```sh
ppokit-run eval --project . --suite tanks_confirmation --best
```

**Vous devez voir** `level_error_cm.mean` près de 0.85, et `passed` (réussi).

## 5. Les avantages et les limites de l'imitation

Nos mesures sur cinq entraînements de 160 000 décisions, écart de niveau en centimètres :

| SAC part de | Décisions pour atteindre 0,88 | Écart final | Cinq entraînements |
|---|---|---|---|
| rien | 80 000 | 0,861 | 0,842 à 0,894 |
| **la copie et ses enregistrements** | **32 000** | **0,846** | 0,822 à 0,862 |

- **Elle apprend plus vite.** C'est l'intérêt quand chaque essai coûte cher. Les 13 200 décisions enregistrées du PID ne sont pas comptées.
- **Le résultat final n'est pas forcément meilleur.** L'écart entre 0,846 et 0,861 est plus petit que la différence entre deux entraînements.
- Avec PPO, la copie ne donne qu'un meilleur départ. Préférez SAC quand il convient.

## 6. Imiter votre propre programme

| Votre professeur | Ce que vous faites |
|---|---|
| du code, avec un projet en C++ | ajoutez `void Teacher(float* action)` à la classe de `environment.cpp`, comme dans cet exemple, puis recompilez |
| du code, avec un [projet en Python](python-games.md) | ajoutez `def teacher(game, observation)` à `game.py` ; elle rend l'action |
| une IA déjà entraînée | `ppokit-run demonstrate --project . --best` |
| des mesures dans un fichier | un `.csv` dans `demonstrations/`, une ligne par décision |

Pour un fichier, enregistrez d'abord un épisode de votre simulation et ouvrez `teacher.csv` : reprenez ses colonnes et ses unités. Puis vérifiez avec :

```sh
ppokit-run demonstrations --project .
```

**L'IA doit recevoir les mêmes informations que son professeur.** Un PID additionne ses écarts : une IA qui ne reçoit pas cette somme ne peut pas le copier.
L'imitation est faite pour un seul agent, sans mémoire (`gru`, `lstm`).

[Quel algorithme choisir ?](../guides/algorithms.md) compare l'imitation aux autres. Tous les réglages sont dans [Fichiers du projet](../reference/project-files.md#imitation-et-amélioration).
