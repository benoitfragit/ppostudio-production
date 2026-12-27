# Copier un régulateur, puis faire mieux

[Documentation](../README.md) › Tutorials

Quelque chose fait déjà le travail : un régulateur, un programme, une règle écrite à la main. L'IA peut d'abord le **copier**, en quelques secondes et
sans récompense. Ensuite elle continue seule, avec les récompenses, pour le dépasser. C'est l'**apprentissage par imitation**.

Ici, elle copie le **PID** qui tient le niveau de [quatre cuves](four-tanks.md). Comptez 15 minutes. Vous n'avez pas besoin d'avoir suivi l'autre page.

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

Vous aviez compilé cet exemple avec une version plus ancienne ? Refaites cette étape : l'ancien n'a pas de professeur.

## 2. Enregistrer le professeur

Le **professeur** est ce que l'IA va copier. Dans cet exemple, c'est le PID, déjà réglé.

1. Dans Studio, ouvrez **Training**, onglet **Settings**.
2. Sur la première ligne, **Learning algorithm**, choisissez **Imitation**.
3. Cliquez sur **Record the teacher** (enregistrer le professeur).

![Imitation est choisi. Sous « Demonstrations », le nombre d'épisodes et le bouton « Record the teacher »](../images/copy-a-controller/record.png)

**Vous devez voir** « The teacher is recorded: Train copies it. » en haut, et « 100 episodes, 13200 decisions » : 80 pour apprendre, 20 mis de côté pour vérifier la copie.
Ces décisions sont dans `demonstrations/teacher.csv`, que vous pouvez ouvrir dans un tableur.

## 3. Copier

Cliquez sur **Train**. C'est fini en quelques secondes : l'IA ne joue pas, elle relit les décisions du professeur.

![La courbe de la copie, juste au-dessus de la ligne du professeur](../images/copy-a-controller/copy.png)

**Vous devez voir** la courbe de la copie près de la ligne « teacher ». C'est l'écart de niveau en centimètres : plus il est bas, mieux c'est. Chez nous, la copie est
derrière de 4 %.

Pour l'examen final, sur 200 épisodes jamais vus, laissez Studio ouvert et tapez dans un autre terminal (avec la ligne du début) :

```sh
cd "$HOME/tanks_copy"
ppokit-run eval --project . --suite tanks_confirmation --best
ppokit-run eval --project . --suite tanks_confirmation --teacher
```

La première commande note la copie : environ 0.97 cm. La seconde note le PID : 0.935 cm. Les deux affichent `not passed` (raté), et c'est normal : cet examen demande de battre le PID.

## 4. Faire mieux que le professeur

Une copie vaut au mieux son professeur. Mais c'est un bon point de départ.

1. Revenez dans **Training**, onglet **Settings**.
2. En bas, cliquez sur **Improve the copy** (améliorer la copie). L'algorithme redevient SAC, avec ses réglages d'avant.
3. Cliquez sur **Train**. Il faut une à deux minutes.

![La courbe passe sous la ligne du professeur et y reste](../images/copy-a-controller/improve.png)

**Vous devez voir** la courbe passer sous la ligne du professeur. Refaites l'examen de la copie :

```sh
ppokit-run eval --project . --suite tanks_confirmation --best
```

**Vous devez voir** `level_error_cm.mean` près de 0.85, et `passed` (réussi).

## 5. Ce que la copie apporte, et ce qu'elle n'apporte pas

Nos mesures sur cinq entraînements de 160 000 décisions, écart de niveau en centimètres :

| SAC part de | Décisions pour atteindre 0,88 | Écart final | Cinq entraînements |
|---|---|---|---|
| rien | 80 000 | 0,861 | 0,842 à 0,894 |
| **la copie et ses enregistrements** | **32 000** | **0,846** | 0,822 à 0,862 |

- **Elle apprend plus vite.** C'est l'intérêt quand chaque essai coûte cher. Les 13 200 décisions enregistrées du PID ne sont pas comptées.
- **Rien ne prouve qu'elle finit meilleure** : 0,846 contre 0,861, c'est moins que la différence entre deux entraînements.
- Avec PPO, la copie ne donne qu'un meilleur départ. Préférez SAC quand il convient.

## 6. Copier votre propre professeur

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

**L'IA doit voir ce que voit son professeur.** Un PID additionne ses écarts : une IA qui ne reçoit pas cette somme ne peut pas le copier.
L'imitation est faite pour un seul agent, sans mémoire (`gru`, `lstm`).

[Quel algorithme choisir ?](../guides/algorithms.md) compare l'imitation aux autres. Tous les réglages sont dans [Fichiers du projet](../reference/project-files.md#imitation-and-improve) (en anglais).
