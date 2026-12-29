# DQN in detail

[Documentation](../README.md) › Algorithms

DQN learns to score each possible action, then chooses the one with the best score. It keeps its tries in a memory and studies them several times, which suits slow simulations and images.

It is made for **one agent** that makes **one choice in a list**. To compare it with the others, see [Which algorithm?](../guides/algorithms.md).

## The idea: one score per action

DQN has only one kind of network. It receives the situation and gives a number for each action. This number, called the **Q value**, answers this question: *if I choose this action now, then play as well as I can, how many points will I get?*

An example: the agent can go left, stay or go right, and the network answers 1.2, 0.4 and 2.9. It goes right. There is no probability and no separate critic.

So all the learning consists in making these scores right.

## One update, step by step

<figure class="diagram"><svg viewBox="0 0 340 232" role="img" aria-label="The agent plays and stores its tries in the memory. The network draws 64 of them, aims at the value given by the frozen copy, and is corrected. The copy is made again from time to time.">
<rect x="2" y="8" width="100" height="52" rx="10" class="on"/>
<text x="52.0" y="30.5" text-anchor="middle">The agent</text>
<text x="52.0" y="46.5" text-anchor="middle">plays</text>
<path class="line" d="M102,34L112,34"/>
<path class="tip" d="M120,34L112.0,39.0L112.0,29.0z"/>
<rect x="120" y="8" width="100" height="52" rx="10" class="on"/>
<text x="170.0" y="30.5" text-anchor="middle">Memory</text>
<text x="170.0" y="46.5" text-anchor="middle">50,000 steps</text>
<path class="line" d="M220,34L230,34"/>
<path class="tip" d="M238,34L230.0,39.0L230.0,29.0z"/>
<rect x="238" y="8" width="100" height="52" rx="10" class="on"/>
<text x="288.0" y="30.5" text-anchor="middle">64 steps drawn</text>
<text x="288.0" y="46.5" text-anchor="middle">at random</text>
<path class="line" d="M288,60L288,84"/>
<path class="tip" d="M288,92L283.0,84.0L293.0,84.0z"/>
<rect x="228" y="92" width="110" height="52" rx="10" class="on"/>
<text x="283.0" y="114.5" text-anchor="middle">Learning</text>
<text x="283.0" y="130.5" text-anchor="middle">network</text>
<path class="line" d="M228,118L52,118L52,68"/>
<path class="tip" d="M52,60L57.0,68.0L47.0,68.0z"/>
<text x="134" y="110" class="soft" text-anchor="middle">it chooses the actions</text>
<path class="line" d="M268,144L268,168"/>
<path class="tip" d="M268,176L263.0,168.0L273.0,168.0z"/>
<path class="line" d="M300,176L300,152"/>
<path class="tip" d="M300,144L305.0,152.0L295.0,152.0z"/>
<rect x="228" y="176" width="110" height="48" rx="10" class="old"/>
<text x="283.0" y="204.5" class="soft" text-anchor="middle">Frozen copy</text>
<text x="220" y="164" class="soft" text-anchor="end">copied every 500 corrections</text>
<text x="220" y="204" class="soft" text-anchor="end">gives the value to aim at</text>
</svg></figure>

### 1. Play, with some randomness

An agent that always takes the best score never discovers anything better. So part of its actions is drawn at random: all of them at first, then fewer and fewer.

<figure class="diagram"><svg viewBox="0 0 340 158" role="img" aria-label="The share of random actions falls from 100% to 5% in 20 updates, then stays at 5%.">
<path class="line" d="M46.0,12.0L46.0,118.0L334.0,118.0"/>
<path class="curve" d="M46,18L226,113.0L325,113.0"/>
<text x="40" y="22" class="soft" text-anchor="end">100%</text>
<text x="40" y="117" class="soft" text-anchor="end">5%</text>
<path class="line dash" d="M136.0,118.0L136.0,65.5"/>
<text x="144" y="61.5">53%</text>
<text x="46" y="134" class="soft" text-anchor="middle">0</text>
<text x="136" y="134" class="soft" text-anchor="middle">10</text>
<text x="226" y="134" class="soft" text-anchor="middle">20</text>
<text x="190" y="152" class="soft" text-anchor="middle">updates</text>
</svg></figure>

The evaluations hold no random action. Their score is therefore often better than that of the training.

### 2. Store the tries in the memory

Each step is recorded: the situation, the action, the reward and the next situation. The memory keeps the last 50,000 steps by default. When it is full, the oldest leave.

The algorithm then draws from it **at random**. Two steps in a row are very similar, and a network that learned them in order would forget the rest.

With the default settings, each update adds 1,024 steps and makes 256 corrections of 64 steps. Each step is therefore studied about 16 times before it leaves the memory. PPO keeps its own only for one update.

### 3. Compute the score to aim at

Nobody knows the true value of an action. DQN rebuilds it from what happened just after:

<p class="formula">score to aim at = reward + γ × best score of the next situation</p>

If the trial ended at this step, the score to aim at is simply the reward. This is how the information travels back: the last step learns the reward, the one before learns the score of the last one, and so on.

Two precautions keep this calculation stable.

**A frozen copy.** The score to aim at depends on the network being corrected: the target would move at each correction. So DQN uses a copy of the network, made again only every 500 corrections (`target_every`).

**Double DQN.** Taking the best score often means taking the one that is wrong on the high side. So PPOStudio separates the two roles: the learning network chooses the action, the frozen copy scores it.

Take a reward of 1, γ = 0.99, and two possible actions afterwards:

| | Action A | Action B |
|---|---|---|
| Learning network | 3.0 | **3.4** |
| Frozen copy | 3.3 | 3.1 |

- Simple DQN takes the best score of the copy: 1 + 0.99 × 3.3 = **4.27**.
- Double DQN keeps B, chosen by the network, and reads its score in the copy: 1 + 0.99 × 3.1 = **4.07**.

The second target is more careful. This is the default (`double_targets`).

### 4. Correct the network

If the network gave 3.5 to the action played and had to aim at 4.07, its error is 0.57. It is corrected to come closer. Only the score of the action played is corrected directly: nobody knows what the others would have given.

## The settings that matter

| Setting | Default | When to change it |
|---|---|---|
| `gamma` | 0.99 | Lower it if the reward comes soon after the action. The sorting example uses 0.5, because the part drops within a few steps. |
| `replay_steps` | 50000 | Raise it if the agent forgets rare situations. Lower it if large images fill the memory of the PC. |
| `gradient_steps` | 256 | The number of corrections per update. The larger it is, the more each try is used, and the more the scores may run away. |
| `exploration_updates` | 20 | How long the randomness takes to fall. Count 10 to 50% of the training. |
| `final_exploration` | 0.05 | The share of randomness that remains. Lower it if a single mistake ends the game. |
| `target_every` | 500 | Raise it if the scores run away. |
| `loss` | `huber` | `huber` limits the effect of large errors. Try `squared` if the scores rise without end while the return stays low. |

The complete list is in [Project files](../reference/project-files.md#trainingjson).

## Read the curves

| Curve | Good sign | What to do otherwise |
|---|---|---|
| **Mean action value** (the average score) | rises, then settles near the return really obtained | rises without end: this is the typical failure of DQN. Lower `learning_rate`, raise `target_every` or try `squared` |
| **Exploration** | falls as planned | the agent keeps a poor habit: lengthen `exploration_updates` |
| **Value loss** (the error on the scores) | stays on the scale of the rewards | repeated spikes: lower `max_gradient_norm` or `learning_rate` |

An error that rises again is not always bad: when the agent discovers better situations, it has new scores to learn.

## The limits of DQN

- **No amounts.** It would have to score an infinity of values. Take [SAC](sac.md) or [PPO](ppo.md).
- **Not several decisions at once**, and no team: take [PPO](ppo.md) or [MAPPO](mappo.md).
- **No network with a memory** (`gru`, `lstm`). The replay memory serves the training: the agent does not remember while it plays. If it must see a movement, give it several images in a row, as in the sorting example.
- **The replay memory is not saved.** A resumed training must fill it again: one long training is better than many short ones.

## Try it

- [Sort parts filmed by a camera](../tutorials/sort-parts.md): five bins, images and DQN.
- [Benchmarks](../reference/benchmarks.md): DQN on CartPole and Acrobot, beside the published scores.

**The original papers:** [Human-level control through deep reinforcement learning](https://doi.org/10.1038/nature14236) (Mnih et al., 2015) and [Deep Reinforcement Learning with Double Q-learning](https://arxiv.org/abs/1509.06461) (van Hasselt et al., 2016).

---

Previous page: [MAPPO in detail](mappo.md) · [All the algorithms](../guides/algorithms.md) · Next page: [SAC in detail](sac.md)
