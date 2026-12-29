# SAC in detail

[Documentation](../README.md) › Algorithms

SAC sets amounts: a voltage, a speed, the opening of a valve. It keeps its tries in a memory, like DQN, and it is paid to vary its actions as long as this does not harm the result.

It is made for **one agent** whose actions are all **amounts**. To compare it with the others, see [Which algorithm?](../guides/algorithms.md).

## The idea: succeed, while staying as varied as possible

Most algorithms only look for the best score. SAC adds a second goal: keep the actions varied. This variety is called the **entropy**.

<p class="formula">goal = rewards + α × entropy</p>

The number α is called the **temperature**. When it is high, the agent is paid to try many values. When it is low, only the result counts.

<figure class="diagram"><svg viewBox="0 0 340 156" role="img" aria-label="At first, the actions tried are spread between −1 and 1. In the end, they are close to the best one.">
<path class="line" d="M20.0,118.0L320.0,118.0"/>
<path class="curve soft-curve" d="M21.5,117.9L26.0,116.1L30.5,114.0L35.0,112.1L39.5,110.4L44.0,109.0L48.5,107.8L53.0,106.7L57.5,105.8L62.0,105.0L66.5,104.2L71.0,103.6L75.5,103.0L80.0,102.5L84.5,102.0L89.0,101.6L93.5,101.2L98.0,100.9L102.5,100.5L107.0,100.2L111.5,99.9L116.0,99.7L120.5,99.4L125.0,99.2L129.5,99.0L134.0,98.8L138.5,98.6L143.0,98.4L147.5,98.2L152.0,98.0L156.5,97.8L161.0,97.7L165.5,97.5L170.0,97.4L174.5,97.2L179.0,97.1L183.5,97.0L188.0,96.8L192.5,96.7L197.0,96.6L201.5,96.5L206.0,96.4L210.5,96.3L215.0,96.2L219.5,96.2L224.0,96.1L228.5,96.1L233.0,96.0L237.5,96.0L242.0,96.1L246.5,96.1L251.0,96.2L255.5,96.3L260.0,96.5L264.5,96.7L269.0,97.0L273.5,97.5L278.0,98.0L282.5,98.6L287.0,99.5L291.5,100.6L296.0,102.0L300.5,103.8L305.0,106.2L309.5,109.3L314.0,113.3L318.5,117.5"/>
<path class="curve" d="M21.5,118.0L26.0,118.0L30.5,118.0L35.0,118.0L39.5,118.0L44.0,118.0L48.5,118.0L53.0,118.0L57.5,118.0L62.0,118.0L66.5,118.0L71.0,118.0L75.5,118.0L80.0,118.0L84.5,118.0L89.0,118.0L93.5,118.0L98.0,118.0L102.5,118.0L107.0,118.0L111.5,118.0L116.0,118.0L120.5,118.0L125.0,118.0L129.5,118.0L134.0,118.0L138.5,118.0L143.0,117.9L147.5,117.9L152.0,117.7L156.5,117.5L161.0,117.1L165.5,116.4L170.0,115.3L174.5,113.6L179.0,111.2L183.5,107.8L188.0,103.1L192.5,96.9L197.0,89.0L201.5,79.5L206.0,68.6L210.5,56.7L215.0,44.6L219.5,33.3L224.0,24.1L228.5,18.1L233.0,16.6L237.5,20.0L242.0,28.5L246.5,41.0L251.0,56.3L255.5,72.3L260.0,87.2L264.5,99.3L269.0,108.1L273.5,113.5L278.0,116.3L282.5,117.5L287.0,117.9L291.5,118.0L296.0,118.0L300.5,118.0L305.0,118.0L309.5,118.0L314.0,118.0L318.5,118.0"/>
<text x="20" y="134" class="soft" text-anchor="middle">−1</text>
<text x="170" y="134" class="soft" text-anchor="middle">0</text>
<text x="320" y="134" class="soft" text-anchor="middle">1</text>
<text x="70" y="82" class="soft" text-anchor="middle">at first</text>
<text x="286" y="36" text-anchor="middle">in the end</text>
<text x="170" y="151" class="soft" text-anchor="middle">value of the action</text>
</svg></figure>

The agent therefore explores where it still hesitates, and becomes precise where precision pays. You have no exploration schedule to write.

## The networks

<figure class="diagram"><svg viewBox="0 0 340 218" role="img" aria-label="Two critics score the action of the actor, and the lower score is kept. Two slow copies give the value to aim at.">
<rect x="2" y="46" width="84" height="52" rx="10" class="on"/>
<text x="44.0" y="76.5" text-anchor="middle">Actor</text>
<text x="97" y="14" class="soft" text-anchor="middle">action</text>
<path class="line" d="M86,60L104,60L104,38L112,38"/>
<path class="tip" d="M120,38L112.0,43.0L112.0,33.0z"/>
<path class="line" d="M86,84L104,84L104,106L112,106"/>
<path class="tip" d="M120,106L112.0,111.0L112.0,101.0z"/>
<rect x="120" y="18" width="96" height="40" rx="10" class="on"/>
<text x="168.0" y="42.5" text-anchor="middle">Critic 1</text>
<rect x="120" y="86" width="96" height="40" rx="10" class="on"/>
<text x="168.0" y="110.5" text-anchor="middle">Critic 2</text>
<path class="line" d="M216,38L232,38L232,62L240,62"/>
<path class="tip" d="M248,62L240.0,67.0L240.0,57.0z"/>
<path class="line" d="M216,106L232,106L232,82L240,82"/>
<path class="tip" d="M248,82L240.0,87.0L240.0,77.0z"/>
<rect x="248" y="46" width="90" height="52" rx="10" class="on"/>
<text x="293.0" y="68.5" text-anchor="middle">the lower</text>
<text x="293.0" y="84.5" text-anchor="middle">score</text>
<path class="line dash" d="M168,126L168,152"/>
<path class="tip" d="M168,160L163.0,152.0L173.0,152.0z"/>
<rect x="100" y="160" width="136" height="48" rx="10" class="old"/>
<text x="168.0" y="188.5" class="soft" text-anchor="middle">Two slow copies</text>
<text x="180" y="148" class="soft">0.5% at each correction</text>
</svg></figure>

- **The actor** gives a mean and a spread for each amount. An action is drawn around the mean, then brought between −1 and 1 by the `tanh` function. PPOStudio then converts it to your units, for example 0 to 10 volts.
- **Two critics** receive the situation **and the action**, then score this action. DQN scores all the actions of a list. This is impossible with amounts, so here the action is an input of the network.
- **Two slow copies** of the critics give the scores to aim at.

Why two critics? A critic makes mistakes, and the actor looks precisely for the actions it overrates. By keeping the lower of the two scores, SAC avoids believing these mistakes.

You draw only one in Studio: PPOStudio creates the second one and the two copies.

## One update, step by step

### 1. Play and remember

The first 5,000 steps (`random_steps`) are played at random, to fill the memory with varied situations. The actor then plays 256 steps per update, stored in a memory of one million steps.

Nothing is learned before the end of these 5,000 steps. With the default settings, the learning curves (**Critic loss**, **Entropy**…) therefore stay at zero during the first 19 updates. This is normal.

### 2. Correct the critics

The algorithm draws 256 steps at random from the memory. For each one, it computes the score to aim at:

<p class="formula">score to aim at = reward + γ × ( lower next score − α × log-probability )</p>

The **log-probability** measures how expected the next action was. The more surprising the action, the lower it is, and the higher the score: this is the bonus for variety.

An example, with a reward of 1, γ = 0.99 and α = 0.1. The slow copies give 5.0 and 5.4 to the next action, whose log-probability is −0.5:

<p class="formula">1 + 0.99 × ( 5.0 + 0.1 × 0.5 ) = 6.00</p>

Both critics are corrected towards 6.00.

### 3. Correct the actor

The actor proposes an action, the critics score it. Since the critics are networks, one can compute which way to move the action to improve its score: a little more voltage, or a little less. The actor is corrected in that direction, without playing the trial again.

### 4. Set the temperature

By default, SAC sets α itself. You give it a variety to hold (`entropy_per_action`, −1 per action):

- if the actions become too predictable, the temperature rises;
- if they vary enough, it falls.

A negative entropy is nothing unusual: for amounts, it means precise actions.

### 5. Let the copies follow

The slow copies move 0.5% of the way towards the critics (`target_rate`). They need about 140 corrections to go half of the way. The scores to aim at therefore change gently.

Steps 2 to 5 are repeated 256 times per update, that is one correction per step played. This is why SAC learns with few tries, but needs much computation for each one.

## What SAC asks of your project

Studio checks these three points and offers a **Fix** button for each:

1. in `task.json`, each action has `"map": "tanh"`;
2. in `network.json`, the critic reads the action: `{ "type": "input", "from": "action" }`;
3. in `network.json`, the `gaussian_head` block has `"log_std": "state"`, so that the spread depends on the situation, with `"log_std_min": -20` and `"log_std_max": 2`.

## The settings that matter

| Setting | Default | When to change it |
|---|---|---|
| `gamma` | 0.99 | Lower it if an action takes effect within a few steps. The tanks example uses 0.95. |
| `random_steps` | 5000 | Lower it for a simple problem or very expensive tries. |
| `gradient_steps` | 256 | Keep it close to `rollout_steps`. Fewer: faster, but it learns less from each try. |
| `learning_rate` | 0.0003 | The size of the corrections of the actor. Go to 0.001 if the curves stay flat. |
| `target_rate` | 0.005 | Lower it if the scores run away, raise it if learning is steady but slow. |
| `initial_temperature` | 0.1 | Lower it if your rewards are very small. The original paper starts at 1, but a high temperature inflates the scores at the start. |

The complete list is in [Project files](../reference/project-files.md#trainingjson).

## Read the curves

| Curve | Good sign | What to do otherwise |
|---|---|---|
| **Temperature** | falls, then settles | stuck near zero: the agent tries nothing new. Raise `entropy_per_action` |
| **Mean action value** (the average score) | rises, then settles | rises without end: lower `target_rate` or `critic_learning_rate` |
| **Critic loss** (the error of the critics) | follows the scale of the rewards | grows with the average score: the critics diverge |
| **Entropy** | comes close to the variety you asked for | stays very high: the actions may not change the return at all |

The return can drop for a moment, then come back. So keep the **BEST** model, chosen by the evaluations, rather than the last one.

## A measured result

In the four tanks example, the agent decides every 15 seconds. After 160,000 decisions, SAC leaves a mean error of 0.861 cm, PPO 0.903 cm, and the PID controller 0.935 cm. With twenty times more decisions, PPO takes the lead (0.81 to 0.83 cm). SAC is therefore useful when decisions are expensive.

## The limits of SAC

- **No choice in a list**: take [DQN](dqn.md) or [PPO](ppo.md). To mix choices and amounts, take PPO.
- **No team**: take [MAPPO](mappo.md).
- **No network with a memory** (`gru`, `lstm`).
- **More computation.** If your simulation plays thousands of steps a second, PPO often finishes sooner.
- **The replay memory is not saved.** Prefer one long training to many short ones.

## Try it

- [Hold the levels of four tanks](../tutorials/four-tanks.md): two pumps, crossed pipes and a comparison with a PID.
- [Imitate a controller, then do better](../tutorials/copy-a-controller.md): SAC starts from a copy instead of starting from nothing.

**The original papers:** [Soft Actor-Critic](https://arxiv.org/abs/1801.01290) and [Soft Actor-Critic Algorithms and Applications](https://arxiv.org/abs/1812.05905) (Haarnoja et al., 2018).

---

Previous page: [DQN in detail](dqn.md) · [All the algorithms](../guides/algorithms.md) · Next page: [Imitation in detail](imitation.md)
