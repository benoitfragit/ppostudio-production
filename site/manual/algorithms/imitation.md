# Imitation in detail

[Documentation](../README.md) › Algorithms

With imitation, the agent learns to reproduce the decisions of a **teacher**: a controller, a program, another AI, or recorded measurements. It does not play while it learns, and needs no reward.

It is made for **one agent**, with any kind of action. To compare it with the others, see [Which algorithm?](../guides/algorithms.md).

## The idea: learn with the answers

The other algorithms discover the good actions by trying. Here, the right answer is known for each situation: it is what the teacher did. This is called **supervised learning**, or *behavioural cloning*.

It is very fast: a few seconds in the four tanks example, where SAC needs one to two minutes.

## How the copy learns, step by step

### 1. Record the teacher

The teacher plays episodes. PPOStudio writes each situation and the decision taken in a `.csv` file of the `demonstrations/` folder. In Studio, this is the **Record the teacher** button. You can also bring your own file.

### 2. Keep some episodes aside

One episode in five (`validation_every`) is not shown to the copy. It is used to check that the copy has understood, and not only learned by heart. With 100 episodes, 80 are used to learn and 20 to check.

PPOStudio keeps whole episodes aside, because two decisions in a row are almost identical. Separating two neighbours would give the answer away.

### 3. Measure the error

**For an amount**, the error is the square of the distance between the command of the copy and that of the teacher. Both are first brought between −1 and 1, so that volts and degrees count the same.

An example: on a scale of 0 to 10 volts, the teacher asks for 6 V and the copy for 5.5 V. This gives 0.2 and 0.1 after conversion. The error is (0.2 − 0.1)² = 0.01.

**For a choice in a list**, the error depends on the probability the copy gives to the choice of the teacher:

| Probability given to the choice of the teacher | Error |
|---|---|
| 80% | 0.22 |
| 10% | 2.30 |

### 4. Correct the network

At each correction, the algorithm draws 256 decisions at random, computes their mean error and corrects the network to reduce it. An update has 100 corrections, then the copy is checked on the episodes kept aside.

## Read the curves

<figure class="diagram"><svg viewBox="0 0 340 156" role="img" aria-label="The error on the learned episodes keeps falling. On the episodes kept aside, it rises again.">
<path class="line" d="M46.0,8.0L46.0,118.0L334.0,118.0"/>
<path class="curve soft-curve" d="M46.0,16.0L48.8,21.6L51.6,26.8L54.4,31.7L57.2,36.4L60.0,40.7L62.8,44.8L65.6,48.6L68.4,52.2L71.2,55.6L74.0,58.8L76.8,61.7L79.6,64.5L82.4,67.2L85.2,69.6L88.0,72.0L90.8,74.2L93.6,76.2L96.4,78.1L99.2,79.9L102.0,81.6L104.8,83.2L107.6,84.7L110.4,86.1L113.2,87.5L116.0,88.7L118.8,89.9L121.6,91.0L124.4,92.0L127.2,93.0L130.0,93.9L132.8,94.7L135.6,95.5L138.4,96.3L141.2,97.0L144.0,97.7L146.8,98.3L149.6,98.9L152.4,99.4L155.2,100.0L158.0,100.4L160.8,100.9L163.6,101.3L166.4,101.7L169.2,102.1L172.0,102.5L174.8,102.8L177.6,103.1L180.4,103.4L183.2,103.7L186.0,104.0L188.8,104.2L191.6,104.4L194.4,104.6L197.2,104.9L200.0,105.0L202.8,105.2L205.6,105.4L208.4,105.5L211.2,105.7L214.0,105.8L216.8,106.0L219.6,106.1L222.4,106.2L225.2,106.3L228.0,106.4L230.8,106.5L233.6,106.6L236.4,106.7L239.2,106.8L242.0,106.8L244.8,106.9L247.6,107.0L250.4,107.0L253.2,107.1L256.0,107.2L258.8,107.2L261.6,107.3L264.4,107.3L267.2,107.3L270.0,107.4L272.8,107.4L275.6,107.5L278.4,107.5L281.2,107.5L284.0,107.5L286.8,107.6L289.6,107.6L292.4,107.6L295.2,107.6L298.0,107.7L300.8,107.7L303.6,107.7L306.4,107.7L309.2,107.7L312.0,107.8L314.8,107.8L317.6,107.8L320.4,107.8L323.2,107.8L326.0,107.8"/>
<path class="curve" d="M46.0,8.0L48.8,13.6L51.6,18.8L54.4,23.7L57.2,28.4L60.0,32.7L62.8,36.8L65.6,40.6L68.4,44.2L71.2,47.6L74.0,50.8L76.8,53.7L79.6,56.5L82.4,59.2L85.2,61.6L88.0,64.0L90.8,66.2L93.6,68.2L96.4,70.1L99.2,71.9L102.0,73.6L104.8,75.2L107.6,76.7L110.4,78.1L113.2,79.5L116.0,80.7L118.8,81.9L121.6,83.0L124.4,84.0L127.2,85.0L130.0,85.9L132.8,86.7L135.6,87.5L138.4,88.3L141.2,89.0L144.0,89.7L146.8,90.2L149.6,90.7L152.4,91.0L155.2,91.3L158.0,91.5L160.8,91.7L163.6,91.8L166.4,91.8L169.2,91.9L172.0,91.8L174.8,91.7L177.6,91.6L180.4,91.5L183.2,91.3L186.0,91.1L188.8,90.8L191.6,90.5L194.4,90.2L197.2,89.9L200.0,89.5L202.8,89.1L205.6,88.7L208.4,88.3L211.2,87.8L214.0,87.3L216.8,86.8L219.6,86.3L222.4,85.8L225.2,85.2L228.0,84.6L230.8,84.0L233.6,83.4L236.4,82.8L239.2,82.1L242.0,81.5L244.8,80.8L247.6,80.1L250.4,79.4L253.2,78.6L256.0,77.9L258.8,77.2L261.6,76.4L264.4,75.6L267.2,74.8L270.0,74.0L272.8,73.2L275.6,72.4L278.4,71.6L281.2,70.7L284.0,69.9L286.8,69.0L289.6,68.1L292.4,67.2L295.2,66.3L298.0,65.4L300.8,64.5L303.6,63.6L306.4,62.6L309.2,61.7L312.0,60.7L314.8,59.8L317.6,58.8L320.4,57.8L323.2,56.8L326.0,55.8"/>
<path class="line dash" d="M144.0,20.0L144.0,118.0"/>
<text x="150" y="30" class="soft">stop here</text>
<text x="326" y="50" text-anchor="end">kept aside</text>
<text x="326" y="98" class="soft" text-anchor="end">learned</text>
<text x="40" y="20" class="soft" text-anchor="end">error</text>
<text x="190" y="140" class="soft" text-anchor="middle">updates</text>
</svg></figure>

| Curve | Good sign | What to do otherwise |
|---|---|---|
| **Loss while learning** (learned episodes) | falls, then settles | stays high: the network is too small, or the agent does not see what its teacher sees |
| **Loss kept aside** (episodes kept aside) | falls with the first one | rises again: the copy learns by heart. Record more episodes or stop earlier |
| **Agreement** (with the teacher) | above 0.9 | 1 means "always like the teacher", 0 "no better than its average command" |

## A good agreement is not enough

The copy makes small mistakes. Each one brings it to a situation slightly different from those of the teacher. There is no example for these situations, so it makes larger mistakes, and the gap grows.

<figure class="diagram"><svg viewBox="0 0 340 150" role="img" aria-label="The copy first follows the path of the teacher, then moves away from it more and more.">
<path class="line" d="M20.0,92.0L23.0,90.7L26.0,89.4L29.0,88.2L32.0,86.9L35.0,85.6L38.0,84.4L41.0,83.1L44.0,81.9L47.0,80.7L50.0,79.5L53.0,78.3L56.0,77.1L59.0,76.0L62.0,74.9L65.0,73.8L68.0,72.7L71.0,71.7L74.0,70.7L77.0,69.7L80.0,68.7L83.0,67.8L86.0,66.9L89.0,66.1L92.0,65.3L95.0,64.5L98.0,63.8L101.0,63.1L104.0,62.4L107.0,61.8L110.0,61.2L113.0,60.7L116.0,60.2L119.0,59.8L122.0,59.4L125.0,59.1L128.0,58.8L131.0,58.5L134.0,58.3L137.0,58.2L140.0,58.1L143.0,58.0L146.0,58.0L149.0,58.0L152.0,58.1L155.0,58.3L158.0,58.5L161.0,58.7L164.0,59.0L167.0,59.3L170.0,59.7L173.0,60.1L176.0,60.5L179.0,61.1L182.0,61.6L185.0,62.2L188.0,62.8L191.0,63.5L194.0,64.2L197.0,65.0L200.0,65.8L203.0,66.6L206.0,67.5L209.0,68.4L212.0,69.4L215.0,70.3L218.0,71.3L221.0,72.4L224.0,73.4L227.0,74.5L230.0,75.6L233.0,76.8L236.0,77.9L239.0,79.1L242.0,80.3L245.0,81.5L248.0,82.7L251.0,84.0L254.0,85.2L257.0,86.5L260.0,87.7L263.0,89.0L266.0,90.3L269.0,91.6L272.0,92.9L275.0,94.1L278.0,95.4L281.0,96.7L284.0,98.0L287.0,99.2L290.0,100.5L293.0,101.7L296.0,102.9L299.0,104.1L302.0,105.3L305.0,106.5L308.0,107.6L311.0,108.8L314.0,109.9L317.0,110.9L320.0,112.0"/>
<path class="curve" d="M20.0,92.0L23.0,90.7L26.0,89.4L29.0,88.2L32.0,86.9L35.0,85.6L38.0,84.4L41.0,83.1L44.0,81.9L47.0,80.7L50.0,79.5L53.0,78.3L56.0,77.1L59.0,76.0L62.0,74.9L65.0,73.8L68.0,72.7L71.0,71.7L74.0,70.7L77.0,69.7L80.0,68.7L83.0,67.8L86.0,66.9L89.0,66.1L92.0,65.3L95.0,64.5L98.0,63.8L101.0,63.0L104.0,62.3L107.0,61.7L110.0,61.0L113.0,60.4L116.0,59.8L119.0,59.2L122.0,58.7L125.0,58.1L128.0,57.7L131.0,57.2L134.0,56.8L137.0,56.4L140.0,56.0L143.0,55.6L146.0,55.3L149.0,55.0L152.0,54.8L155.0,54.6L158.0,54.4L161.0,54.2L164.0,54.1L167.0,54.0L170.0,53.9L173.0,53.8L176.0,53.8L179.0,53.8L182.0,53.8L185.0,53.9L188.0,54.0L191.0,54.1L194.0,54.2L197.0,54.3L200.0,54.5L203.0,54.7L206.0,54.9L209.0,55.1L212.0,55.3L215.0,55.5L218.0,55.8L221.0,56.1L224.0,56.3L227.0,56.6L230.0,56.9L233.0,57.2L236.0,57.5L239.0,57.8L242.0,58.1L245.0,58.4L248.0,58.7L251.0,59.0L254.0,59.2L257.0,59.5L260.0,59.8L263.0,60.0L266.0,60.3L269.0,60.5L272.0,60.7L275.0,60.9L278.0,61.0L281.0,61.1L284.0,61.3L287.0,61.3L290.0,61.4L293.0,61.4L296.0,61.4L299.0,61.4L302.0,61.3L305.0,61.2L308.0,61.0L311.0,60.8L314.0,60.6L317.0,60.3L320.0,60.0"/>
<text x="322" y="134" class="soft" text-anchor="end">teacher</text>
<text x="322" y="44" text-anchor="end">copy</text>
<text x="20" y="134" class="soft">start</text>
</svg></figure>

An agreement of 0.95 can therefore hide a bad result. Only an evaluation, where the copy really plays, can tell. PPOStudio also plays the teacher on the same episodes, to compare the two scores.

**To reduce this gap**, record more varied starts, including difficult situations that the teacher knows how to recover from.

## The copy must see what its teacher sees

This is the most frequent cause of failure. A PID controller adds up its errors over time. If the agent does not receive this sum, two situations look identical to it although the PID answers them differently. No training can correct this: add the information to the observations.

A small offset that never disappears often has the same cause.

## Do better than the teacher

A copy is at best as good as its teacher. To go further, the **Improve the copy** button starts SAC or PPO from it, this time with the rewards. PPOStudio takes three precautions:

1. **The critic first learns alone**, for 5 updates (`critic_updates`). The copy knows how to act, but the critic knows nothing yet: its bad advice would make the agent forget what was copied.
2. **The exploration is set again** (`deviation`, 0.2). The copy did not learn to vary its actions, and it must do so to discover something better.
3. **With SAC, the recordings enter the memory**, as if the agent had lived them. PPO learns only from its own sessions: it takes the copy alone.

Here is what this changes for SAC on the four tanks, over five trainings:

| SAC starts from | Decisions to reach 0.88 cm | Final error |
|---|---|---|
| nothing | 80,000 | 0.861 cm |
| **the copy and its recordings** | **32,000** | **0.846 cm** |

Learning is clearly faster. The final difference is too small to conclude.

## The settings that matter

| Setting | Default | When to change it |
|---|---|---|
| `loss` | `squared` | `likelihood` also learns how much the teacher varies. Useful if it hesitates between several close answers. |
| `validation_every` | 5 | 0 keeps nothing aside: avoid it, you would no longer see a copy that learns by heart. |
| `gradient_steps` | 100 | It only sets how often the copy is checked. |
| `learning_rate` | 0.001 | Lower it if the error jumps from one update to the next. |

The complete list, with the format of the files, is in [Project files](../reference/project-files.md#imitation-and-improve).

## The limits of imitation

- **No team**, and no network with a memory (`gru`, `lstm`).
- **It also copies the faults** of the teacher.
- **DQN cannot start from a copy**: its network scores each action, while a copy only says which one to take.

## Try it

- [Imitate a controller, then do better](../tutorials/copy-a-controller.md): 15 minutes, since version 2.5. The page also shows how to connect your own teacher.

**The original papers:** [Efficient Training of Artificial Neural Networks for Autonomous Navigation](https://doi.org/10.1162/neco.1991.3.1.88) (Pomerleau, 1991), and [A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning](https://arxiv.org/abs/1011.0686) (Ross et al., 2011) on mistakes that add up.

---

Previous page: [SAC in detail](sac.md) · [All the algorithms](../guides/algorithms.md)
