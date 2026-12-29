# Entraîner une IA contre elle-même

[Documentation](../README.md) › Tutorials

Dans un jeu à deux camps, contre qui l'IA doit-elle s'entraîner ? Depuis la version 2.7, elle peut affronter ses propres versions précédentes : c'est le **self-play**. Ce tutoriel utilise Duel, un exemple fourni avec PPOStudio. Il n'y a rien à compiler, et l'entraînement dure quelques secondes.

![Dans Launch settings, la section Self-play and opponents est ouverte. Après l'entraînement, elle affiche les victoires, les nuls et les défaites, puis l'évaluation est réussie.](../images/debug/self-play.gif)

## 1. Comprendre le jeu

Duel est un pierre-feuille-ciseaux en huit manches. Les deux joueurs choisissent leur coup en même temps, puis chacun voit ce que l'autre a joué. Pendant l'entraînement, l'IA rencontre deux sortes d'adversaires :

| Adversaire | Part des parties | Son rôle |
|---|---|---|
| un script, c'est-à-dire une règle simple écrite dans le jeu | 75 % | enseigner les bases et garder un repère stable |
| une ancienne version de l'IA, choisie au hasard | 25 % | proposer des façons de jouer variées |

Les anciennes versions sont **figées** : elles jouent, mais n'apprennent plus.

## 2. Ouvrir Duel dans Studio

1. Dans le dossier de PPOStudio, ouvrez `share/PPOStudio/examples`.
2. Copiez le dossier `duel` à un endroit où vous pouvez écrire, par exemple dans vos documents.
3. Lancez Studio, cliquez sur **Open project** et choisissez votre copie. Sous Linux, écrivez le chemin de la copie.

## 3. Lire les réglages

1. Cliquez sur **Launch settings...**, en haut à droite.
2. La case **Train against frozen opponents** est déjà cochée.
3. Ouvrez **Advanced** pour voir les réglages :

| Réglage | Valeur dans Duel | Ce qu'il décide |
|---|---|---|
| **Snapshot every (updates)** | 8 | une copie de l'IA est ajoutée aux adversaires toutes les 8 mises à jour |
| **Policies kept** | 32 | le nombre maximal de copies conservées |
| **Script share (0 to 1)** | 0.750 | la part des parties jouées contre le script |
| **Script name** | `practice` | le script utilisé, parmi ceux que le jeu connaît |

4. Cliquez sur **Done** sans rien changer.

Si vous modifiez une valeur plus tard, cliquez sur **Save self-play settings**, puis choisissez **From scratch** dans **Start** pour l'entraînement suivant.

## 4. Entraîner et lire les scores

1. Cliquez sur **Train**. Les 200 mises à jour se terminent en quelques secondes.
2. Ouvrez de nouveau **Launch settings...**. Studio affiche les résultats sous **Wins / draws / losses** (victoires, nuls, défaites) :

| Ligne | Notre résultat | Ce qu'elle compte |
|---|---|---|
| **All matches** | 4801 / 425 / 1174 | toutes les parties de l'entraînement |
| **Script** | 3750 / 229 / 839 | celles jouées contre le script |

Ces chiffres couvrent tout l'entraînement, y compris le début où l'IA jouait au hasard. Ils montrent que les parties ont lieu, mais ils ne mesurent pas le niveau final. C'est le rôle de l'évaluation.

## 5. Évaluer l'IA

1. Cliquez sur **Evaluate**. Studio ouvre la page **Evaluation**.
2. L'IA joue trois parties contre le script, qui commence chaque fois par un coup différent. Elle doit gagner les trois.

Le résultat attendu est `passed`, avec `win.rate 1`.

## 6. Affronter une ancienne version

1. Dans **Launch settings...**, remplissez **Evaluation opponent (optional)** avec le fichier d'une IA entraînée, par exemple `checkpoints/policy.ppokit`. Le texte gris du champ n'est qu'un exemple : écrivez vraiment le chemin.
2. Cliquez sur **Done**, puis sur **Evaluate**.
3. La ligne **Fixed opponent** donne le score de ce match.
4. Videz le champ pour revenir au script.

Avec `checkpoints/policy.ppokit`, l'IA joue contre elle-même. Vous obtenez alors trois nuls et l'évaluation n'est pas réussie : c'est normal, puisque personne ne gagne.

Les anciennes versions gardées pendant l'entraînement sont dans `checkpoints/opponents`. Leurs noms sont des codes : dans **Launch settings...**, faites défiler la liste sous **Wins / draws / losses** pour voir la mise à jour de chacune et le début de son nom. Essayez-en plusieurs. Une IA peut battre une version récente et perdre contre une plus ancienne.

## 7. Utiliser le self-play dans votre jeu

La section **Self-play and opponents** n'apparaît que si le jeu sait faire jouer un adversaire. Votre jeu doit répondre à quatre demandes :

| Demande de PPOStudio | Ce que fait votre jeu |
|---|---|
| `PPOKIT_MATCH_BEGIN` | préparer une partie, contre un script ou contre une ancienne IA |
| `PPOKIT_MATCH_OBSERVE` | écrire ce que voit l'adversaire |
| `PPOKIT_MATCH_ACTIONS` | recevoir le coup de l'adversaire |
| `PPOKIT_MATCH_RESULT` | donner le résultat : 1 pour une victoire, 0 pour un nul, -1 pour une défaite |

Voici la fonction correspondante de Duel :

```cpp
void Match(PpokitMatchV1& call)
{
    switch (call.operation)
    {
    case PPOKIT_MATCH_BEGIN:
    {
        if (!call.script) throw std::invalid_argument("missing Duel script name");
        std::string_view const script(call.script);
        seed_ = call.seed;
        if (script.empty()) opponent_ = Opponent::Frozen;
        else if (script == "default") opponent_ = Opponent::Rotating;
        else if (script == "practice")
        {
            // The low base-three digit selects the opening. Use a separate digit
            // so that a repeating opponent can play any of the three moves.
            opponent_ = (seed_ / 3) % 3 == 0 ? Opponent::Repeating : Opponent::Rotating;
        }
        else throw std::invalid_argument("use script default or practice");
        break;
    }
    case PPOKIT_MATCH_OBSERVE:
        call.available[0] = 1;
        Observe(call.observations, other_, mine_);
        break;
    case PPOKIT_MATCH_ACTIONS:
        pending_ = static_cast<int>(call.actions[0]);
        break;
    case PPOKIT_MATCH_RESULT:
        call.result = (score_ > 0) - (score_ < 0);
        break;
    default: throw std::invalid_argument("unknown match request");
    }
}
```

Quand `call.script` est vide, l'adversaire est une ancienne IA. Dans `PPOKIT_MATCH_OBSERVE`, les deux coups sont inversés : l'adversaire voit la partie de son propre côté.

Incluez `ppokit/environment/opponent.h` après `ppokit/environment/sdk.hpp`, puis ajoutez cette ligne sous `PPOKIT_ENVIRONMENT` :

```cpp
PPOKIT_OPPONENT(Duel)
```

Il reste à écrire le fichier `competition.json`, à côté de `project.json` :

```json
{
  "schema": "ppokit.competition/1",
  "every": 8,
  "keep": 32,
  "scripted": 0.75,
  "script": "practice"
}
```

Dans `project.json`, ajoutez `"--competition", "competition.json"` à la commande `train`. Les deux camps doivent avoir les mêmes observations et les mêmes actions.

## Dans un terminal

```sh
ppokit-run train --project . --competition competition.json --updates 200
ppokit-run eval --project .
ppokit-run eval --project . --opponent checkpoints/policy.ppokit
```

## Ce que le self-play ne garantit pas

Duel montre comment brancher un adversaire. Il ne prouve pas qu'une IA entraînée contre elle-même devient plus forte qu'avec un script seul. Dans votre jeu, comparez les deux entraînements avec la même évaluation.
