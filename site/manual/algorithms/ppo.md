# PPO in detail

[Documentation](../README.md) › Algorithms

PPO is the default algorithm of PPOStudio. The agent plays a session, the algorithm finds the decisions that went better than expected, then makes them a little more likely. This page shows how, with small numbers you can check by hand.

If you are still choosing between several algorithms, start with [Which algorithm?](../guides/algorithms.md).

## The idea: two networks

PPO trains two neural networks. They receive the same situation, but answer different questions.

<figure class="diagram"><svg viewBox="0 0 340 176" role="img" aria-label="The observation goes to two networks. The actor gives the probability of each action, the critic gives the expected score.">
<rect x="2" y="62" width="96" height="52" rx="10" class="on"/>
<text x="50.0" y="84.5" text-anchor="middle">What the</text>
<text x="50.0" y="100.5" text-anchor="middle">agent sees</text>
<path class="line" d="M98,78L118,78L118,34L126,34"/>
<path class="tip" d="M134,34L126.0,39.0L126.0,29.0z"/>
<path class="line" d="M98,98L118,98L118,142L126,142"/>
<path class="tip" d="M134,142L126.0,147.0L126.0,137.0z"/>
<rect x="134" y="8" width="80" height="52" rx="10" class="on"/>
<text x="174.0" y="38.5" text-anchor="middle">Actor</text>
<rect x="134" y="116" width="80" height="52" rx="10" class="on"/>
<text x="174.0" y="146.5" text-anchor="middle">Critic</text>
<text x="226" y="20" class="soft">left</text>
<text x="226" y="38" class="soft">stay</text>
<text x="226" y="56" class="soft">right</text>
<rect class="bar" x="284" y="10" width="8" height="12"/>
<rect class="bar" x="284" y="28" width="14" height="12"/>
<rect class="win" x="284" y="46" width="46" height="12"/>
<text x="226" y="138" class="soft">expected score</text>
<text x="226" y="156">from here: 2.4</text>
</svg></figure>

- The **actor** chooses. For a choice in a list, it gives a probability to each action. For an amount, it gives a mean value and a spread around it.
- The **critic** predicts. It estimates the score the agent will get from this situation onwards.

During the training, the action is **drawn at random** with these probabilities: this is how the agent explores. During an evaluation, it plays the most likely action. Once the training is over, only the actor is exported.

## One update, step by step

The training repeats the four steps below. One complete pass is called an **update**.

### 1. Play a session

The agent plays `rollout_steps` decisions, 2,048 by default. For each one, PPOStudio records the situation, the action, its probability, the prediction of the critic and the reward.

### 2. Compare the result with the prediction

Is a reward of 10 good? It depends on what was expected. So PPO computes the **advantage** of each decision: how much more, or less, it brought than the critic predicted.

It starts from the difference seen at each step:

<p class="formula">difference = reward + γ × next prediction − present prediction</p>

The number γ (`gamma`, 0.99 by default) reduces the weight of distant rewards. A reward received 10 steps later counts for 90% of its value, 100 steps later for 37%, 500 steps later for less than 1%.

The advantage then adds the differences of the following steps, with less and less weight. It is computed from the end:

<p class="formula">advantage = difference + γ × λ × next advantage</p>

Take a trial of four steps, with γ = 0.99 and λ = 0.95. The only reward, 1 point, comes at the last step.

| Step | Reward | Prediction | Difference | Advantage |
|---|---|---|---|---|
| 1 | 0 | 0.5 | 0.094 | **0.429** |
| 2 | 0 | 0.6 | 0.093 | **0.356** |
| 3 | 0 | 0.7 | 0.092 | **0.280** |
| 4 | 1 | 0.8 | 0.200 | **0.200** |

<figure class="diagram"><svg viewBox="0 0 340 152" role="img" aria-label="The advantage of the four decisions: 0.43, 0.36, 0.28 and 0.20.">
<path class="line" d="M20.0,104.0L330.0,104.0"/>
<rect class="win" x="34" y="31.0" width="46" height="73.0"/>
<text x="57" y="25.0" text-anchor="middle">+0.43</text>
<text x="57" y="122" class="soft" text-anchor="middle">step 1</text>
<rect class="win" x="112" y="43.4" width="46" height="60.6"/>
<text x="135" y="37.4" text-anchor="middle">+0.36</text>
<text x="135" y="122" class="soft" text-anchor="middle">step 2</text>
<rect class="win" x="190" y="56.4" width="46" height="47.6"/>
<text x="213" y="50.4" text-anchor="middle">+0.28</text>
<text x="213" y="122" class="soft" text-anchor="middle">step 3</text>
<rect class="win" x="268" y="70.0" width="46" height="34.0"/>
<text x="291" y="64.0" text-anchor="middle">+0.20</text>
<text x="291" y="122" class="soft" text-anchor="middle">step 4</text>
<text x="180" y="144" class="soft" text-anchor="middle">the reward comes at step 4</text>
</svg></figure>

The first three decisions brought nothing at the time. They still get a positive advantage, because they led to the reward. This method is called GAE (*Generalized Advantage Estimation*).

When the trial really ends, as here, nothing follows the last step. When it is only cut by a time limit, the prediction of the critic stands for the part that was not played.

### 3. Correct the actor, without going too far

PPO raises the probability of the actions with a positive advantage and lowers that of the others. It measures each change with a ratio:

<p class="formula">ratio = new probability ÷ old probability</p>

If the probability of an action goes from 0.30 to 0.39, the ratio is 1.3. But the `clip` limit, 0.2 by default, stops the gain at 1.2 for a good action and at 0.8 for a bad one. Beyond it the curve is flat: this decision no longer pushes the actor.

<figure class="diagram"><svg viewBox="0 0 340 158" role="img" aria-label="Good action: the gain stops rising above a ratio of 1.2. Bad action: the gain stops rising below a ratio of 0.8.">
<text x="84" y="16" text-anchor="middle">Good action</text>
<path class="line" d="M14.0,118.0L154.0,118.0"/>
<path class="line dash" d="M84.0,118.0L84.0,28.0"/>
<path class="curve" d="M14.0,111.0L112.0,62.0L154.0,62.0"/>
<text x="56.00000000000001" y="134" class="soft" text-anchor="middle">0.8</text>
<text x="84.0" y="134" class="soft" text-anchor="middle">1</text>
<text x="112.0" y="134" class="soft" text-anchor="middle">1.2</text>
<text x="256" y="16" text-anchor="middle">Bad action</text>
<path class="line" d="M186.0,118.0L326.0,118.0"/>
<path class="line dash" d="M256.0,118.0L256.0,28.0"/>
<path class="curve" d="M186.0,62.0L228.0,62.0L326.0,111.0"/>
<text x="228.0" y="134" class="soft" text-anchor="middle">0.8</text>
<text x="256.0" y="134" class="soft" text-anchor="middle">1</text>
<text x="284.0" y="134" class="soft" text-anchor="middle">1.2</text>
<text x="170" y="153" class="soft" text-anchor="middle">new probability divided by the old one</text>
</svg></figure>

This limit is the central idea of PPO. The advantages come from a single session, so they are imprecise. A large change based on them could destroy what the agent already does well.

The complete formula keeps the smaller of two values:

<p class="formula">gain = min( ratio × advantage, limited ratio × advantage )</p>

If a correction went the wrong way, this minimum lets it come back: in that direction, the curve is not flat.

The same session is used several times. With 512 decisions, batches (`minibatch`) of 64 and 4 passes (`epochs`), this makes 32 small corrections. The advantages are first brought to a mean of 0 and a standard deviation of 1, so that the scale of the rewards does not change the size of the corrections of the actor.

### 4. Correct the critic

The critic learns to predict what really happened. Its target is its prediction plus the advantage. For step 1 of the table, this is 0.5 + 0.429 = 0.929. In the next trial, it will expect more from this situation.

PPOStudio then deletes the session and plays a new one with the corrected actor.

## The settings that matter

Change one setting at a time, and compare over several seeds (`seed`). The complete list is in [Project files](../reference/project-files.md#trainingjson).

| Setting | Default | When to change it |
|---|---|---|
| `gamma` | 0.99 | The agent looks about 1 ÷ (1 − γ) steps ahead, 100 steps here. Go to 0.995 or more if the reward comes much later. |
| `rollout_steps` | 2048 | A session should hold several complete trials. Raise it if the trials are long or the curves shake. |
| `actor_learning_rate` | 0.0003 | The size of the corrections. Lower it if the agent improves, then collapses. |
| `epochs` | 4 | The number of passes over the same session. From 3 to 10. Lower it if *Approximate KL* climbs. |
| `entropy_coefficient` | 0 | A bonus for varying the actions. Try 0.01 if the agent settles too early on a habit. |
| `target_kl` | 0 (off) | A safeguard: beyond 1.5 times this value, the correction of the actor is skipped. 0.02 often suits. |

## Read the curves

In Studio, open **Training**, then **Progress**.

| Curve | What it measures | Good sign | What to do otherwise |
|---|---|---|---|
| **Approximate KL** | how much the actor changed | below about 0.02 | often above 0.05: lower `actor_learning_rate` or `epochs` |
| **Clip fraction** | the share of decisions that reached the limit | 5 to 30% | above 30%: the corrections are too strong; near 0: too timid |
| **Entropy** | the variety of the actions | falls slowly | collapses at the start: add a little `entropy_coefficient` |
| **Explained variance** | the share of the variations of the score that the critic predicts | rises towards 1 | stays below 0: look at the scale of the rewards |

None of these curves says whether the agent is good. Only the [evaluation](../reference/project-files.md#evaljson-evaluation-suites), on games it has never played, does.

## The limits of PPO

- **It uses many trials**, since it deletes each session. If a decision takes several seconds on a real machine, look at [SAC](sac.md) for amounts or [DQN](dqn.md) for a choice in a list.
- **It can settle for an average solution.** When the actions no longer vary, the agent discovers nothing more. A [curriculum](../tutorials/curriculum-in-studio.md), which starts with an easy version, often helps more than a setting.
- **It does not repair a bad reward.** It maximises exactly what you pay for.

## Try it

- [Train your first AI](../../learn.html#lesson/pong): Pong, in a few minutes.
- [PPO step by step](../tutorials/ppo-step-by-step.md): the same steps, with the real values of a project and the screen of Studio.
- [Teach a robot to walk](../../example.html?game=walker): amounts instead of choices.

**The original papers:** [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347) (Schulman et al., 2017) and [Generalized Advantage Estimation](https://arxiv.org/abs/1506.02438) (Schulman et al., 2015).

---

[All the algorithms](../guides/algorithms.md) · Next page: [MAPPO in detail](mappo.md)
