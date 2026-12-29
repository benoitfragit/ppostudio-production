# MAPPO in detail

[Documentation](../README.md) › Algorithms

MAPPO trains several agents that share a goal. It is PPO with two differences: all the agents share the same actor, and the critic sees the whole team during the training.

Read [PPO in detail](ppo.md) first: the advantages, the `clip` limit and the curves work in the same way.

## The problem of a team

You could train each agent with its own PPO. Two difficulties then appear.

- **The world changes for no visible reason.** While agent 2 learns, agent 1 sees the results of its own actions change, although it changed nothing. Its predictions become wrong.
- **Nobody knows who played well.** If the team scores, all the agents receive the point, even the one that did nothing.

MAPPO reduces the first difficulty: a critic that sees the whole team knows why the situation changed, and its predictions are better. The second one depends mostly on your rewards, as explained below.

## The idea: judge together, decide alone

<figure class="diagram"><svg viewBox="0 0 340 206" role="img" aria-label="During the training, the critic reads the three agents and the shared actor learns. During play, only the actor is left, copied into each agent.">
<text x="90" y="16" text-anchor="middle">Training</text>
<rect x="20" y="28" width="140" height="40" rx="10" class="on"/>
<text x="90.0" y="52.5" text-anchor="middle">Team critic</text>
<path class="line dash" d="M40,93L40,78"/>
<path class="tip" d="M40,70L45.0,78.0L35.0,78.0z"/>
<path class="line dash" d="M90,93L90,78"/>
<path class="tip" d="M90,70L95.0,78.0L85.0,78.0z"/>
<path class="line dash" d="M140,93L140,78"/>
<path class="tip" d="M140,70L145.0,78.0L135.0,78.0z"/>
<circle class="agent" cx="40" cy="106" r="13"/>
<text x="40" y="110.5" text-anchor="middle">1</text>
<circle class="agent" cx="90" cy="106" r="13"/>
<text x="90" y="110.5" text-anchor="middle">2</text>
<circle class="agent" cx="140" cy="106" r="13"/>
<text x="140" y="110.5" text-anchor="middle">3</text>
<path class="line" d="M40,144L40,129"/>
<path class="tip" d="M40,121L45.0,129.0L35.0,129.0z"/>
<path class="line" d="M90,144L90,129"/>
<path class="tip" d="M90,121L95.0,129.0L85.0,129.0z"/>
<path class="line" d="M140,144L140,129"/>
<path class="tip" d="M140,121L145.0,129.0L135.0,129.0z"/>
<rect x="20" y="144" width="140" height="40" rx="10" class="on"/>
<text x="90.0" y="168.5" text-anchor="middle">One actor</text>
<path class="line dash" d="M180.0,6.0L180.0,200.0"/>
<text x="262" y="16" text-anchor="middle">Play</text>
<circle class="agent" cx="212" cy="106" r="13"/>
<text x="212" y="110.5" text-anchor="middle">1</text>
<path class="line" d="M212,144L212,129"/>
<path class="tip" d="M212,121L217.0,129.0L207.0,129.0z"/>
<rect x="189" y="144" width="46" height="40" rx="10" class="on"/>
<text x="212.0" y="168.5" text-anchor="middle">actor</text>
<circle class="agent" cx="262" cy="106" r="13"/>
<text x="262" y="110.5" text-anchor="middle">2</text>
<path class="line" d="M262,144L262,129"/>
<path class="tip" d="M262,121L267.0,129.0L257.0,129.0z"/>
<rect x="239" y="144" width="46" height="40" rx="10" class="on"/>
<text x="262.0" y="168.5" text-anchor="middle">actor</text>
<circle class="agent" cx="312" cy="106" r="13"/>
<text x="312" y="110.5" text-anchor="middle">3</text>
<path class="line" d="M312,144L312,129"/>
<path class="tip" d="M312,121L317.0,129.0L307.0,129.0z"/>
<rect x="289" y="144" width="46" height="40" rx="10" class="on"/>
<text x="312.0" y="168.5" text-anchor="middle">actor</text>
<text x="262" y="52" class="soft" text-anchor="middle">no critic any more</text>
</svg></figure>

- **During the training**, a team critic receives information about all the agents. It predicts the score to come.
- **During play**, there is no critic any more. Each agent decides with what it sees itself. The agents therefore do not need to communicate.

This is called *centralized training, decentralized execution*.

## One actor for all

All the agents use the same weights. What one discovers helps the others at once, and the training receives more data: 1,024 steps played by three agents give 3,072 decisions.

The agents can still hold different roles, because they do not see the same thing. The one closest to the button goes to open the door, the other goes through. But two agents that received **exactly the same observations** would have the same probabilities of acting. So give each one observations from its own point of view: its position, the distance to its teammates, the distance to each target.

## What the critic reads

A team may have two agents or ten, and some may leave the game. Yet the critic needs an input of a fixed size. With the setup PPOStudio offers, it therefore reads a summary of the agent, then the mean and the maximum of the summaries of the team.

<figure class="diagram"><svg viewBox="0 0 340 190" role="img" aria-label="The summary of each agent gives its own, the mean and the maximum of the team. The critic reads the three.">
<rect x="2" y="24" width="92" height="36" rx="10" class="on"/>
<text x="48.0" y="46.5" text-anchor="middle">agent 1: 0.2</text>
<rect x="2" y="76" width="92" height="36" rx="10"/>
<text x="48.0" y="98.5" text-anchor="middle">agent 2: 0.9</text>
<rect x="2" y="128" width="92" height="36" rx="10"/>
<text x="48.0" y="150.5" text-anchor="middle">agent 3: 0.4</text>
<path class="line" d="M94,36L122,36"/>
<path class="tip" d="M130,36L122.0,41.0L122.0,31.0z"/>
<path class="line" d="M94.0,50.0L112.0,50.0L112.0,146.0"/>
<path class="line" d="M94.0,94.0L112.0,94.0"/>
<path class="line" d="M94.0,146.0L112.0,146.0"/>
<path class="line" d="M112,94L122,94"/>
<path class="tip" d="M130,94L122.0,99.0L122.0,89.0z"/>
<path class="line" d="M112,146L122,146"/>
<path class="tip" d="M130,146L122.0,151.0L122.0,141.0z"/>
<rect x="130" y="24" width="104" height="36" rx="10"/>
<text x="182.0" y="46.5" text-anchor="middle">its own: 0.2</text>
<rect x="130" y="76" width="104" height="36" rx="10"/>
<text x="182.0" y="98.5" text-anchor="middle">mean: 0.5</text>
<rect x="130" y="128" width="104" height="36" rx="10"/>
<text x="182.0" y="150.5" text-anchor="middle">maximum: 0.9</text>
<path class="line" d="M234,42L252,42L252,82L256,82"/>
<path class="tip" d="M264,82L256.0,87.0L256.0,77.0z"/>
<path class="line" d="M234,94L256,94"/>
<path class="tip" d="M264,94L256.0,99.0L256.0,89.0z"/>
<path class="line" d="M234,146L252,146L252,106L256,106"/>
<path class="tip" d="M264,106L256.0,111.0L256.0,101.0z"/>
<rect x="264" y="70" width="74" height="48" rx="10" class="on"/>
<text x="301.0" y="98.5" text-anchor="middle">Critic</text>
<text x="170" y="14" class="soft" text-anchor="middle">what the critic reads for agent 1</text>
<text x="170" y="184" class="soft" text-anchor="middle">the size does not depend on the number of agents</text>
</svg></figure>

The mean describes the whole team, the maximum tells that at least one agent is in a special situation. Two numbers complete the input: the share of the agents still active, and the size of the team. In Studio, all this is set in **Network**, **Critic**, then **Team critic**.

## One update, step by step

1. **Play.** The agents act at the same time for `rollout_steps` steps. Each step gives one row per agent.
2. **Compute the advantages.** Each agent has its own sequence of rewards and predictions. The calculation is that of PPO, agent by agent.
3. **Bring them to one scale.** The advantages of the whole team are normalised together. An agent that played better than the others therefore keeps a larger advantage.
4. **Correct.** The shared actor learns from the rows of all the agents, with the `clip` limit of PPO. The critic learns to predict the scores.

In the `team` project, an update has 1,024 steps for three agents, that is 3,072 rows. With batches of 256 and 4 passes, this makes 48 corrections.

An agent that leaves the game before the end no longer acts, and its rows no longer correct the actor. It still receives the result of the team, and the critic still learns from it. A sacrifice can therefore remain a good choice.

## Reward a team

This is the choice that matters most.

| Reward | Example | Effect |
|---|---|---|
| **Shared** | all the targets are covered: +1 for each agent | the agents cooperate, but nobody knows who helped |
| **Individual** | too close to a teammate: −0.02 for that agent only | the agent understands quickly, but may play for itself |

Start with a shared reward for the goal, then add small individual rewards for the mistakes an agent makes alone. If you pay only the agent that catches the star, the one that holds the door has no reason to stay.

## Is the team critic necessary?

Not always. We measured the `team` project, where three agents must cover three targets, with three seeds:

| | Updates before passing the evaluation |
|---|---|
| Critic that sees the whole team | 80, 120 and 50 |
| Critic that sees one agent only | 110, 180 and 80 |
| Agents that do not see each other | no success in 600 |

The team critic makes learning faster. The observations matter even more: without seeing its teammates, the team never succeeded.

## The settings that matter

They are those of [PPO](ppo.md#the-settings-that-matter). Three points change for a team:

- `rollout_steps` counts steps of the team. The number of rows is this number multiplied by the number of agents: choose `minibatch` accordingly.
- `entropy_coefficient` often helps, because the team must try several ways to share the roles. Our examples use 0.005 to 0.01.
- `target_kl` at 0.02 prevents a sudden change of the shared actor from upsetting all the agents at once.

## When the team does not learn

- **The agents all do the same thing.** Their observations are too similar, or nothing penalises them when they get in each other's way.
- **One agent does nothing.** The shared reward pays it anyway. [Understand a team of AIs](../guides/team-diagnostics.md) shows how to measure it in Studio.
- **The team never succeeds, even by chance.** Start with an easier version, using a [curriculum](../tutorials/curriculum-in-studio.md): fewer agents, a wider door.

MAPPO trains a team, not opponents. For a duel, read [Train an AI against itself](../tutorials/self-play.md).

## Try it

- [Two robots, one door and one star](../../learn.html#lesson/starteam): one holds the door for the other.
- [Two birds that fly together](../../example.html?game=flappyteam), written in Python.
- [MAPPO step by step](../tutorials/mappo-step-by-step.md): the `team` project, file by file.

**The original paper:** [The Surprising Effectiveness of PPO in Cooperative, Multi-Agent Games](https://arxiv.org/abs/2103.01955) (Yu et al., 2021).

---

Previous page: [PPO in detail](ppo.md) · [All the algorithms](../guides/algorithms.md) · Next page: [DQN in detail](dqn.md)
