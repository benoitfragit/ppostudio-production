# Understand a team of AIs

[Documentation](../README.md) › Guides

A team can win while one of its members does nothing. The common score does not show it. Since version 2.7, the **MAPPO diagnostics** of Studio measure each member separately. MAPPO is the algorithm that trains a team.

![In Launch settings, MAPPO diagnostics is switched on every 2 updates, with the names A and B. After the training, the Probes tab compares the two robots.](../images/debug/team.gif)

The example is Starteam: one robot must stay on a button to open a door, while the other goes for the star.

## 1. Prepare Starteam

1. In the folder of PPOStudio, open `share/PPOStudio/examples` and copy `starteam` to a place where you can write.
2. Open a terminal in this copy and [tell it where PPOStudio is](../tutorials/debug-your-ai.md#1-prepare-the-project).
3. Build the project, then open it:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"
cmake --build build --config Release
ppokit-studio .
```

## 2. Switch the measures on

1. Click **Launch settings**, then open **Advanced settings**.
2. On the line **MAPPO diagnostics**, tick **Record**.
3. On the same line, type `2` after **every**. Studio will take a sample every two updates.
4. In **Roles**, type `first,second`. Roles are used to compare groups of members.
5. In **Identities**, type `A,B`. These are the names shown in the tables.
6. Click **Done**, then **Train**.
7. After about thirty seconds, click **Stop**. Starteam follows a curriculum: Studio may show an orange warning when the stage changes, this is expected.

The names are only there to read the results. The AI does not see them and they do not change its learning.

## 3. Read the results

Open **Training → Progress → Probes**, then choose a sample in the list. Here is the one we got at update 100:

| Agent | Name | Active steps | Reward | Critic value | Advantage |
|---|---|---|---|---|---|
| 0 | A | 4096 / 4096 | -0.0055 | -0.049 | 0.061 |
| 1 | B | 4096 / 4096 | -0.0055 | -0.024 | 0.055 |

**Agent** is the place of the member in the team, from 0. The table of Studio also holds **Role** and **Share**, the share of each one in the rewards.

| Column | What it measures | What should alert you |
|---|---|---|
| **Active steps** | the steps where the member could act, out of those where it was there | a member much less active than the others |
| **Reward** | its average reward per step | a gap, if the rewards are individual |
| **Critic value** | the future rewards predicted by the critic, a network used only during the training | a member whose value is far from the others |
| **Advantage** | whether its actions did better than the critic predicted (GAE) | compare it over several samples |

Here, both robots act as much as each other. Their rewards are identical because Starteam rewards the whole team: this column does not say which one was the most useful.

Then open **Actions of each agent**, at the bottom of the page:

| Measure | What it means |
|---|---|
| **Variety** | the entropy of the actions. For a choice, a value near zero from the start means that the member always does the same thing. For a continuous action it can be negative: watch how it changes |
| **Saturated** | for a choice, the share of decisions that are 99 % certain or more. For a continuous action, the share of actions at the limit of their range. A high value is worrying at the start |

## 4. See whether two roles get in each other's way

All the members use the same network. So two different roles can pull it in opposite directions. The card **Roles** compares them: its last line gives the **cosine** between two roles.

| Cosine | Meaning |
|---|---|
| close to 1 | both roles ask for the same correction |
| close to 0 | the corrections are independent |
| negative | the corrections oppose each other in this sample: Studio writes **Conflict** |

In our sample, it is 0.13: the two robots do not get in each other's way. A single negative value proves nothing. Look at several updates before you conclude.

## 5. What to do next

| You notice | Try first |
|---|---|
| a member that is hardly active | check in your game the conditions that allow it to act |
| a variety that falls too early | raise **Exploration** in the training settings |
| a cosine that is often negative | give the AI an observation that tells the role, so that it can tell the two cases apart |
| identical rewards, without knowing who helps | watch the team play with **Play** |

Change one thing at a time, then compare with the same evaluation.

## In a terminal

```sh
ppokit-run train --project . --updates 8 --team-diagnostics-every 2 --team-identities A,B --team-roles first,second
```

The measures slow the training a little. They are off by default and do not change what the AI learns.
