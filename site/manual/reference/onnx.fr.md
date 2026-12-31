# Échanger une IA au format ONNX

[Documentation](../README.md) › Reference

Depuis la version 2.9, PPOStudio enregistre une IA entraînée dans un fichier ONNX. ONNX Runtime et la plupart des
outils qui exécutent des réseaux de neurones lisent ce format, en Python, C#, Java ou JavaScript. PPOStudio sait
aussi relire un fichier ONNX, pour le faire jouer dans votre jeu. La conversion ne demande ni carte graphique, ni
Python, ni bibliothèque ONNX.

Pour un programme en C sans aucune bibliothèque, utilisez plutôt l'[export en C99](../tutorials/export-from-studio.md).

## Depuis Studio

![L'export ONNX dans Studio : Evaluation, Export, ONNX, Check compatibility, Save file](../images/debug/onnx.gif)

1. Enregistrez votre projet. Ouvrez **Evaluation → Export → ONNX** et choisissez **LATEST**, **BEST** ou
   **Policy file**.
2. Cliquez sur **Check compatibility**. Studio lance la même commande que le terminal sur les fichiers enregistrés.
   **Save file** écrit ensuite le modèle vérifié. Le nom proposé est `export/agent.onnx`.
   **Copy file path** et **Open folder** vous aident à le retrouver.
3. Pour relire un modèle, ouvrez le menu **...** de la page **Evaluation** et choisissez **Import ONNX**. **Use last export** reprend le fichier que vous
   venez d'écrire. Pour un autre fichier, saisissez son chemin. Cliquez sur **Check compatibility**, lisez le
   message, puis sur **Save file**. Le nom proposé est `import/agent.ppokit`.
4. **Use for Play** choisit le fichier importé pour le bouton **Play** de cette fenêtre.
   Pour revenir en arrière, choisissez **Launch settings → Advanced settings → Play with → BEST, else LATEST**.

Une IA importée peut jouer et être évaluée. Elle ne permet pas de reprendre l'entraînement : **Train** utilise
toujours la sauvegarde du projet. Un import ne modifie jamais LATEST ni BEST, et aucun fichier existant n'est
remplacé. Studio propose le premier nom libre : `agent`, puis `agent_2`.

## En ligne de commande

Lancez ces commandes dans le dossier d'un projet entraîné, par exemple le Pong du
[démarrage rapide](../tutorials/quickstart.md).

```sh
ppokit-run export-onnx --project . --model LATEST --output export/agent.onnx
ppokit-run import-onnx --project . --input export/agent.onnx --output import/agent.ppokit
ppokit-run play --project . --policy import/agent.ppokit --episodes 1
```

- `--input` et `--output` partent du dossier courant. L'extension est ajoutée si vous ne l'écrivez pas.
  Un fichier est limité à 128 Mio.
- L'export accepte `--model BEST`, `--model LATEST` ou `--policy FICHIER`. Sans aucun des trois, il prend BEST,
  puis LATEST.
- Le critique, l'optimiseur et l'état aléatoire de l'entraînement restent dans le projet : le fichier ONNX ne
  contient que ce qui sert à décider.

## Exécuter le modèle exporté

Le fichier contient un graphe standard (IR 8, opset 17). Pour une équipe, appelez le modèle une fois par agent
actif. Un bloc écrit sous forme de composant personnalisé ne peut pas être traduit.

| Tenseur | Sens | Forme, en float32 | Contenu |
|---|---|---|---|
| `observation` | entrée | [1, N] | Les observations brutes, dans l'ordre de `task.json`. Le graphe les normalise lui-même. |
| `memory` | entrée, avec un GRU ou un LSTM seulement | [1, H] | Zéro au début d'un épisode, une mémoire par agent. |
| `action` | sortie | [1, M] | Les commandes, dans l'ordre de `task.json`. Une catégorie commence à zéro. |
| `next_memory` | sortie, avec un GRU ou un LSTM seulement | [1, H] | À redonner comme `memory` à la décision suivante du même agent. |
| `status` | sortie | [1, 1] | 0 quand l'action est valide, 1 pour des entrées invalides, 2 quand le réseau renvoie une valeur qui n'est pas un nombre. |

N'utilisez l'action que si `status` vaut zéro. Un autre outil peut arrondir un calcul autrement, et donc choisir
une autre action quand deux d'entre elles sont presque à égalité : comparez quelques décisions sur votre cible.

### Essayer Pong en Python

Installez `numpy` et `onnxruntime`, puis lancez ce programme depuis le dossier du projet Pong, après l'export.
Le fichier donne lui-même le nom de ses entrées et de ses commandes, dans deux listes de ses métadonnées.
Pong renvoie une catégorie de 0 à 2.

```python
import json
import numpy as np
import onnxruntime as ort

session = ort.InferenceSession("export/agent.onnx", providers=["CPUExecutionProvider"])
meta = session.get_modelmeta().custom_metadata_map
names = json.loads(meta["ppokit.observation.v1"])
commands = json.loads(meta["ppokit.action.v1"])
print(names, commands)

state = {"ball.ball_x": 0.1, "ball.ball_y": 0.6, "ball.ball_vx": 0.015,
         "ball.ball_vy": -0.02, "paddle.paddle_x": 0.0}
observation = np.array([[state[name] for name in names]], dtype=np.float32)
status, action = session.run(["status", "action"], {"observation": observation})
if status[0, 0] != 0:
    raise RuntimeError(f"Actor refused the observation (status {status[0, 0]})")
print(commands[0]["name"], int(action[0, 0]))
```

### Avec une mémoire

Un réseau qui contient un GRU ou un LSTM garde une mémoire par agent. Remettez-la à zéro quand l'épisode ou
l'agent change. Ce programme envoie deux observations : remplacez les zéros par les vôtres.

```python
import numpy as np
import onnxruntime as ort

session = ort.InferenceSession("export/agent.onnx", providers=["CPUExecutionProvider"])
shapes = {item.name: item.shape for item in session.get_inputs()}
memory = np.zeros(shapes["memory"], dtype=np.float32)
for step in range(2):
    observation = np.zeros(shapes["observation"], dtype=np.float32)
    status, action, next_memory = session.run(
        ["status", "action", "next_memory"], {"observation": observation, "memory": memory})
    if status[0, 0] != 0:
        raise RuntimeError(f"Actor refused step {step} (status {status[0, 0]})")
    print(action[0])
    memory = next_memory
```

## Ce que l'import accepte

### Un fichier exporté par PPOStudio

Le fichier contient aussi l'IA telle que PPOStudio l'enregistre, avec sa somme SHA-256. Importé dans le projet
dont il vient, il redonne l'IA d'origine, à l'octet près. Gardez le fichier d'origine : un outil qui optimise le
graphe peut retirer cette copie. Les sommes détectent un fichier abîmé. Elles ne prouvent pas qui l'a écrit.

Comme le fichier contient toute l'IA, ne le partagez que si vous voulez partager l'IA.

### Un modèle venu d'un autre outil

PPOStudio lit aussi un modèle simple fait ailleurs, avec PyTorch par exemple, s'il correspond à un projet
enregistré à un seul agent :

- une entrée et une sortie, en float32, de forme `[batch, valeurs]`, avec les poids dans le fichier ;
- toutes les observations de la tâche une fois, dans leur ordre, sans normalisation, ni masque d'action, ni
  action conditionnelle ;
- les mêmes couches denses que le réseau du projet, avec les activations Identity, Tanh, Relu, Elu, LeakyRelu
  ou Sigmoid ;
- les sorties brutes d'une seule tête : les logits pour un choix, sans Softmax ni Sigmoid à la fin, ou les
  moyennes pour une action continue.

PPOStudio vérifie les formes. Il ne peut pas vérifier le sens de chaque valeur : l'ordre des observations et
des actions doit être celui de votre tâche.

Avec PyTorch, exportez l'acteur `m` seul et gardez les poids dans le fichier. Cette ligne vaut pour les cinq
observations de Pong. Une politique complète de Stable-Baselines3 renvoie aussi une valeur et une probabilité :
n'exportez que son acteur.

```python
torch.onnx.export(m.eval(), torch.zeros(1, 5), "onefile.onnx", external_data=False)
```

Tout autre graphe est refusé avec une phrase qui dit pourquoi : poids dans un fichier séparé, poids quantifiés,
Softmax à la fin, plusieurs sorties, ou couche dont la taille n'est pas celle du projet.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
