# Train an AI against itself

[Documentation](../README.md) › Tutorials

In a game with two sides, who should the AI train against? Since version 2.7, it can face its own earlier versions: this is **self-play**. This tutorial uses Duel, an example that comes with PPOStudio. There is nothing to build, and the training takes a few seconds.

![In Launch settings, the Self-play and opponents part is open. After the training it shows the wins, draws and losses, then the evaluation passes.](../images/debug/self-play.gif)

## 1. Understand the game

Duel is rock, paper, scissors in eight rounds. Both players choose their move at the same time, then each sees what the other played. During the training, the AI meets two kinds of opponents:

| Opponent | Share of the games | Its role |
|---|---|---|
| a script, that is, a simple rule written in the game | 75 % | teach the basics and keep a stable reference |
| an earlier version of the AI, drawn at random | 25 % | offer varied ways to play |

The earlier versions are **frozen**: they play, but no longer learn.

## 2. Open Duel in Studio

1. In the folder of PPOStudio, open `share/PPOStudio/examples`.
2. Copy the folder `duel` to a place where you can write, for example your documents.
3. Start Studio, click **Open project** and choose your copy. On Linux, type the path of the copy.

## 3. Read the settings

1. Click **Launch settings...**, at the top right.
2. The box **Train against frozen opponents** is already ticked.
3. Open **Advanced** to see the settings:

| Setting | Value in Duel | What it decides |
|---|---|---|
| **Snapshot every (updates)** | 8 | a copy of the AI joins the opponents every 8 updates |
| **Policies kept** | 32 | the largest number of copies kept |
| **Script share (0 to 1)** | 0.750 | the share of the games played against the script |
| **Script name** | `practice` | the script used, among those the game knows |

4. Click **Done** without changing anything.

If you change a value later, click **Save self-play settings**, then choose **From scratch** in **Start** for the next training.

## 4. Train and read the scores

1. Click **Train**. The 200 updates finish in a few seconds.
2. Open **Launch settings...** again. Studio shows the results under **Wins / draws / losses**:

| Line | Our result | What it counts |
|---|---|---|
| **All matches** | 4801 / 425 / 1174 | every game of the training |
| **Script** | 3750 / 229 / 839 | those played against the script |

These numbers cover the whole training, including the start, when the AI played at random. They show that the games take place, but they do not measure the final level. That is the role of the evaluation.

## 5. Evaluate the AI

1. Click **Evaluate**. Studio opens the **Evaluation** page.
2. The AI plays three games against the script, which starts with a different move each time. It must win all three.

The expected result is `passed`, with `win.rate 1`.

## 6. Face an earlier version

1. In **Launch settings...**, fill in **Evaluation opponent (optional)** with the file of a trained AI, for example `checkpoints/policy.ppokit`. The grey text of the field is only an example: really type the path.
2. Click **Done**, then **Evaluate**.
3. The line **Fixed opponent** gives the score of this match.
4. Clear the field to return to the script.

With `checkpoints/policy.ppokit`, the AI plays against itself. You then get three draws and the evaluation does not pass: this is expected, since nobody wins.

The earlier versions kept during the training are in `checkpoints/opponents`. Their names are codes: in **Launch settings...**, scroll the list under **Wins / draws / losses** to see the update of each one and the start of its name. Try several. An AI can beat a recent version and lose to an older one.

## 7. Use self-play in your game

The part **Self-play and opponents** only appears if the game can host an opponent. Your game must handle four requests:

| Request from PPOStudio | What your game does |
|---|---|
| `PPOKIT_MATCH_BEGIN` | prepare a game, against a script or an earlier AI |
| `PPOKIT_MATCH_OBSERVE` | write what the opponent sees |
| `PPOKIT_MATCH_ACTIONS` | receive the move of the opponent |
| `PPOKIT_MATCH_RESULT` | give the result: 1 for a win, 0 for a draw, -1 for a loss |

Here is the matching function of Duel:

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

When `call.script` is empty, the opponent is an earlier AI. In `PPOKIT_MATCH_OBSERVE`, the two moves are swapped: the opponent sees the game from its own side.

Include `ppokit/environment/opponent.h` after `ppokit/environment/sdk.hpp`, then add this line under `PPOKIT_ENVIRONMENT`:

```cpp
PPOKIT_OPPONENT(Duel)
```

Then write the file `competition.json`, beside `project.json`:

```json
{
  "schema": "ppokit.competition/1",
  "every": 8,
  "keep": 32,
  "scripted": 0.75,
  "script": "practice"
}
```

In `project.json`, add `"--competition", "competition.json"` to the `train` command. Both sides must have the same observations and the same actions.

## In a terminal

```sh
ppokit-run train --project . --competition competition.json --updates 200
ppokit-run eval --project .
ppokit-run eval --project . --opponent checkpoints/policy.ppokit
```

## What self-play does not guarantee

Duel shows how to connect an opponent. It does not prove that an AI trained against itself becomes stronger than with a script alone. In your game, compare the two trainings with the same evaluation.
