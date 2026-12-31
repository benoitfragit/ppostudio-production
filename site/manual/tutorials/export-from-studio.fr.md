# Exporter une IA en C depuis Studio

[Documentation](../README.md) › Tutorials

Une fois l'IA entraînée, vous pouvez la mettre dans votre programme sous la forme d'un seul fichier C, sans installer PPOStudio sur la machine finale. Depuis la version 2.7, Studio crée ce fichier et le vérifie : vous n'avez pas besoin de terminal.

![Dans Evaluation, Export puis C99 ouvre une fenêtre. Après la vérification, le test local a réussi et trois fichiers sont enregistrés.](../images/debug/export.gif)

L'exemple est le drone du tutoriel [Déboguer votre IA](debug-your-ai.md). Les étapes sont les mêmes pour tout projet entraîné.

## 1. Ouvrir la fenêtre d'export

1. Ouvrez votre projet dans Studio et attendez la fin de l'entraînement en cours.
2. Cliquez sur **Evaluation**, puis sur **Export**, et choisissez **C99**.

## 2. Choisir l'IA et les noms

| Champ | Ce que vous mettez |
|---|---|
| **Trained actor** | **LATEST** pour la dernière version, **BEST** pour la meilleure à l'évaluation, ou **Policy file** pour une sauvegarde précise |
| **Destination folder** | le dossier où enregistrer. Par défaut, `export` dans votre projet |
| **File name without .h** | le nom du fichier, par exemple `agent` |
| **C prefix in lowercase** | le début du nom des fonctions. Avec `policy`, vous appellerez `policy_act` |

## 3. Vérifier

1. Cochez **Compile and run the generated test locally**, si un compilateur C est installé. Studio affiche en dessous celui qu'il a trouvé. Sous Windows, lancez Studio depuis **Developer PowerShell for VS 2022** pour qu'il trouve le compilateur de Visual Studio.
2. Cliquez sur **Check compatibility**.

Studio exporte l'IA dans un dossier temporaire, compile un petit test, puis compare les décisions du fichier C avec celles de l'IA d'origine. Voici notre résultat :

```text
Memory: 5136 bytes of constants, 4 per agent, 272 of arrays on the stack.
OK: 16 decisions and 2 refusals, 0 failed, largest difference 0
```

Les 16 décisions comparées sont identiques. Les deux refus sont voulus : le test vérifie aussi que le fichier refuse des observations invalides. Si le nombre de décisions est 0, seuls les refus ont été testés.

## 4. Enregistrer

1. Cliquez sur **Save files**.
2. Cliquez sur **Open folder** pour voir les trois fichiers :

| Fichier | À quoi il sert |
|---|---|
| `agent.h` | l'IA. C'est le seul fichier à copier dans votre programme |
| `agent_test.c` | le test, à relancer sur la machine finale |
| `agent_report.md` | la mémoire utilisée et le nombre d'opérations |

Studio n'écrase jamais un fichier existant. Si le nom est déjà pris, **Check compatibility** l'indique : écrivez un autre nom et relancez la vérification.

## 5. Appeler l'IA dans votre programme

Enregistrez ce programme sous le nom `main.c`, à côté de `agent.h` :

```c
#define POLICY_IMPLEMENTATION
#include "agent.h"

#include <stdio.h>

int main(void)
{
    policy_state state;
    float observation[POLICY_OBSERVATION_SIZE] = {0.2f, 0.5f, 0.0f, 0.0f}; /* x, z, vx, vz */
    float action[POLICY_ACTION_SIZE];

    policy_reset(&state); /* at the start of each flight */
    if (policy_act(&state, observation, action) != POLICY_OK) return 1;
    printf("side %.2f, lift %.2f\n", action[0], action[1]);
    return 0;
}
```

Ouvrez un terminal dans ce dossier. Sous Windows, utilisez **Developer PowerShell for VS 2022** et tapez `cl main.c`, puis `.\main`. Sous Linux :

```sh
cc main.c -o main -lm
./main
```

Le programme affiche les deux valeurs choisies par l'IA. Trois règles à respecter :

- **Donnez les mêmes observations qu'à l'entraînement**, dans le même ordre et avec la même échelle. Pour le drone, `x`, `vx` et `vz` sont divisés par 5, et la hauteur devient `(z - 5) / 5`.
- **Convertissez les actions comme dans votre simulation.** Pour le drone, limitez d'abord chaque action entre -1 et 1. La poussée latérale vaut ensuite `4 * action[0]`, et la poussée vers le haut `10 + 10 * action[1]`.
- **Gardez un `policy_state` par agent** et appelez `policy_reset` au début de chaque épisode.

## Dans un terminal

```sh
ppokit-run export --project . --model LATEST --output export/agent.h --name policy
```

La compilation pour une carte embarquée, les erreurs possibles et les limites sont décrites dans [Exporter et distribuer votre agent](../guides/ship-your-agent.md).
