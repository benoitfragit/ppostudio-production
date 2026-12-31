# Partager le travail entre plusieurs PC

[Documentation](../README.md) › Tutorials

Un entraînement est long, et un autre PC de la maison ne fait rien ? Depuis la version 2.10, il peut vous aider. Il joue une partie des essais, et l'IA continue d'apprendre sur votre PC. Il n'y a rien à programmer ni à louer : tout reste sur votre réseau.

![À gauche, Studio entraîne la voiture de course sur MyPC. À droite, le terminal de SecondPC montre qu'il aide MyPC.](../images/computers/train.gif)

**Ces films montrent deux PC simulés sur une seule machine.** Chacun a ses propres cœurs, son nom et son programme. Avec deux vrais PC, vous verrez les mêmes écrans, mais le gain sera différent.

## Ce qu'un autre PC peut faire

| Travail | Ce qui part sur l'autre PC | Quand c'est utile |
|---|---|---|
| **Train** : entraîner | une partie des simulations | la simulation est lente |
| **Find good settings** : chercher de bons réglages | des essais complets, un par un | presque toujours, car il y a beaucoup d'essais |
| **Evaluate** : évaluer | une partie des épisodes | l'évaluation est longue |

Le projet, l'IA et les fichiers enregistrés restent sur votre PC. Vous pouvez ajouter plusieurs PC de la même façon.

## 1. Préparer l'autre PC

Il vous faut deux PC sur le même réseau, avec le même système (deux Windows ou deux Linux) et la même version de PPOStudio.

1. Copiez sur l'autre PC [l'archive de PPOStudio](../../downloads.html) que vous utilisez déjà, puis décompressez-la.
2. Lancez `ppokit-worker`, dans le dossier `bin`.
3. Un code s'affiche, par exemple `K7QM-4TXB-9RWD-2HPC`. Laissez ce programme ouvert.

Sous Windows, `ppokit-worker` ouvre une petite fenêtre. Sous Linux, il écrit dans le terminal, comme dans nos films.

## 2. L'ajouter dans Studio

![Dans Launch settings, le code de SecondPC est tapé dans la fenêtre Add a computer. Le projet est rendu partageable, puis SecondPC accepte de l'aider.](../images/computers/add.gif)

1. Sur votre PC, ouvrez votre projet dans Studio et cliquez sur **Launch settings**.
2. Cliquez sur **Add a computer**, tapez le code, puis cliquez sur **Add**. Vous ne le taperez qu'une fois.
3. Si Studio affiche **This project cannot share its trainings yet**, cliquez sur **Make it shareable**. Cela ajoute une ligne à `training.json`.
4. Sur l'autre PC, une question demande si votre projet peut y tourner. Répondez **Allow** dans la fenêtre, ou tapez `a` dans le terminal pour ne plus avoir la question.
5. Studio mesure ce que l'autre PC apporte, puis l'affiche. Dans notre film : « With SecondPC: about 1.9x faster. » C'est une estimation, faite avant l'entraînement.

**N'acceptez que vos propres projets.** Un projet accepté peut faire sur ce PC tout ce que vous pouvez y faire vous-même.

## 3. Entraîner à plusieurs

Cliquez sur **Train**, comme d'habitude. Studio partage les simulations entre les deux PC. L'autre PC affiche `Helping MyPC` et le nom du projet.

L'exemple du film est la [voiture de course en Python](car-racing.md). Sa simulation calcule la physique d'une voiture : c'est elle qui prend du temps, donc le partage est utile.

**L'IA obtenue est la même.** Avec un ou deux PC, un projet rendu partageable donne les mêmes nombres, au bit près.

## 4. Chercher de bons réglages à plusieurs

![Dans la Console de Studio, la recherche compare quinze réglages. Les essais faits sur l'autre PC se terminent par on SecondPC, puis le classement s'affiche.](../images/computers/tune.gif)

**Find good settings** entraîne 30 petites IA pour comparer 15 réglages. Chaque essai peut partir en entier sur l'autre PC. C'est donc utile même quand le jeu est rapide, comme ici avec le [booster](catch-a-booster.md).

1. Ouvrez **Training**, puis **Settings**.
2. Cliquez sur **Find good settings**.
3. Ouvrez **Console** pour suivre les essais. Ceux de l'autre PC se terminent par `(on SecondPC)`.

Le classement est le même que sur un seul PC.

## 5. Évaluer à plusieurs

Cliquez sur **Evaluate**. Les graines de l'évaluation sont réparties entre les PC, et le rapport est le même que sur un seul. Un jeu en Python fait exception : son évaluation reste sur votre PC.

## 6. Débrancher un PC pendant l'entraînement

![SecondPC est arrêté pendant l'entraînement. Studio le signale et l'entraînement continue sur MyPC. SecondPC revient, puis aide de nouveau.](../images/computers/unplug.gif)

Vous pouvez éteindre l'autre PC à tout moment. PPOStudio abandonne la mise à jour en cours, reprend à la dernière terminée et continue sur votre PC. Si l'autre PC revient, il aide de nouveau à partir de la sauvegarde suivante.

Pour laisser un PC tranquille sans l'éteindre, décochez sa case dans **Launch settings**. Pour garder une partie de ses cœurs, cliquez sur le crayon de sa ligne et réglez **Threads**.

## Dans un terminal

Lancez `ppokit-worker` sur l'autre PC, puis, sur le vôtre :

```sh
ppokit-run computers add K7QM-4TXB-9RWD-2HPC
ppokit-run computers estimate --project .
ppokit-run train --project . --computers
ppokit-run tune --project . --parallel 2 --computers
ppokit-run eval --project . --computers
```

`estimate` dit ce que l'autre PC apporterait, sans rien entraîner. Les autres commandes sont dans la [ligne de commande](../reference/cli.md#computers).

## Quand cela n'apporte rien

Deux PC ne vont pas toujours deux fois plus vite. Studio vous le dit avant l'entraînement. Voici les cas les plus courants :

| Situation | Pourquoi | Que faire |
|---|---|---|
| le jeu est très rapide, comme Pong | les échanges sur le réseau coûtent plus que le jeu | un seul PC suffit |
| le réseau de neurones est long à entraîner | l'apprentissage reste sur votre PC | un réseau plus petit, ou le partage de **Find good settings** |
| une seule simulation tourne | il n'y a rien à partager | augmentez `environments` dans `training.json`, puis comparez les résultats |
| le projet utilise DQN, SAC ou l'imitation | leur entraînement ne se partage pas | partagez l'évaluation |

## L'autre PC n'apparaît pas

1. Vérifiez que les deux PC sont sur le même réseau. Un Wi-Fi « invité » ou un VPN les sépare souvent.
2. Si Windows demande si `ppokit-run` peut utiliser le réseau, autorisez les réseaux privés. Sous Linux, ouvrez les ports 47810 à 47813, en TCP et en UDP.
3. Toujours rien ? Dans la fenêtre d'ajout, cliquez sur **It does not appear** pour lire l'adresse de votre PC. Sur l'autre, cliquez sur **Connect by address...** et tapez-la, ou lancez `ppokit-worker --connect ADRESSE`.

Pour tout vérifier d'un coup, lancez `ppokit-run computers check` sur votre PC. Sous Windows, double-cliquez sur `test-two-computers.cmd`. Ce test compare un PC et deux PC, vous demande de débrancher l'autre, puis écrit un rapport.

## Un jeu en Python

L'autre PC doit avoir Python et les bibliothèques du jeu. Votre dossier `.venv` n'est pas envoyé. Installez les bibliothèques sur l'autre PC, puis indiquez son Python avant de lancer `ppokit-worker` :

```sh
export PPOSTUDIO_PYTHON="$HOME/apex/.venv/bin/python"
ppokit-worker
```

Sous Windows :

```powershell
$env:PPOSTUDIO_PYTHON = "$HOME\apex\.venv\Scripts\python.exe"
ppokit-worker
```

## Ce qui circule entre les PC

Les échanges sont chiffrés avec le code. Le projet est envoyé tout seul, sans les fichiers qui contiennent d'habitude des secrets, comme `.env`, `.git` ou les clés privées. Rien ne passe par Internet ni par nos serveurs.
