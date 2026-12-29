# Which algorithm?

[Documentation](../README.md) › Guides

An **algorithm** is the way your agent learns. The **agent** is the program that decides: a robot, a character in a game, the control of a
pump. PPOStudio has four algorithms: PPO, DQN, SAC and MAPPO. This page explains them without formulas and helps you to choose.

**In a hurry? Take PPO.** It is already chosen when you create a project, and it works with every kind of action.

## The idea they share

The agent tries something. It gets points when the result is good, and loses some when it is bad: this is the **reward**. It then does more often what worked,
and starts again, thousands of times.

<figure class="diagram"><svg viewBox="0 0 340 196" role="img" aria-label="A loop: the agent tries, gets points, does more often what worked, then starts again.">
<rect x="105" y="8" width="130" height="46" rx="10" class="on"/>
<text x="170.0" y="35.5" text-anchor="middle">Try</text>
<rect x="200" y="132" width="136" height="56" rx="10" class="on"/>
<text x="268.0" y="156.5" text-anchor="middle">Get</text>
<text x="268.0" y="172.5" text-anchor="middle">points</text>
<rect x="4" y="132" width="136" height="56" rx="10" class="on"/>
<text x="72.0" y="156.5" text-anchor="middle">Do more of</text>
<text x="72.0" y="172.5" text-anchor="middle">what worked</text>
<path class="line" d="M235,31C272,31 272,70 270,122"/>
<path class="tip" d="M270,130l-5,-8L275,122z"/>
<path class="line" d="M200,160H150"/>
<path class="tip" d="M142,160l8,-5L150,165z"/>
<path class="line" d="M70,132C68,70 68,31 95,31"/>
<path class="tip" d="M103,31l-8,-5L95,36z"/>
<text x="170" y="90.5" class="soft" text-anchor="middle">then</text>
<text x="170" y="106.5" class="soft" text-anchor="middle">start again</text>
</svg></figure>

Nobody shows the agent the right answer. The four algorithms differ on two points only: what they remember of
their tries, and how they use it to correct the agent.

## Three questions that choose for you

<figure class="diagram tall"><svg viewBox="0 0 340 392" role="img" aria-label="A team: MAPPO. One agent and quick tries: PPO. One agent and slow tries: DQN for a choice in a list, SAC for amounts, PPO for both.">
<rect x="2" y="2" width="196" height="58" rx="10"/>
<text x="100.0" y="27.5" text-anchor="middle">1. One agent,</text>
<text x="100.0" y="43.5" text-anchor="middle">or a team?</text>
<path class="line" d="M198,31H250"/>
<path class="tip" d="M258,31l-8,-5L250,36z"/>
<text x="226" y="22.5" class="soft" text-anchor="middle">team</text>
<rect x="260" y="10" width="78" height="42" rx="10" class="win"/>
<text x="299.0" y="35.5" class="dark" text-anchor="middle">MAPPO</text>
<path class="line" d="M100,60V104"/>
<path class="tip" d="M100,112l-5,-8L105,104z"/>
<text x="110" y="90.5" class="soft">one</text>
<rect x="2" y="114" width="196" height="58" rx="10"/>
<text x="100.0" y="139.5" text-anchor="middle">2. Is each try</text>
<text x="100.0" y="155.5" text-anchor="middle">quick or slow?</text>
<path class="line" d="M198,143H250"/>
<path class="tip" d="M258,143l-8,-5L250,148z"/>
<text x="226" y="134.5" class="soft" text-anchor="middle">quick</text>
<rect x="260" y="122" width="78" height="42" rx="10" class="win"/>
<text x="299.0" y="147.5" class="dark" text-anchor="middle">PPO</text>
<path class="line" d="M100,172V216"/>
<path class="tip" d="M100,224l-5,-8L105,216z"/>
<text x="110" y="202.5" class="soft">slow or costly</text>
<rect x="2" y="226" width="336" height="44" rx="10"/>
<text x="170.0" y="252.5" text-anchor="middle">3. What does the agent decide?</text>
<path class="line" d="M56,270V282"/>
<path class="tip" d="M56,290l-5,-8L61,282z"/>
<text x="56" y="307.5" class="soft" text-anchor="middle">a choice</text>
<text x="56" y="323.5" class="soft" text-anchor="middle">in a list</text>
<rect x="10" y="336" width="92" height="42" rx="10" class="win"/>
<text x="56.0" y="361.5" class="dark" text-anchor="middle">DQN</text>
<path class="line" d="M170,270V282"/>
<path class="tip" d="M170,290l-5,-8L175,282z"/>
<text x="170" y="315.5" class="soft" text-anchor="middle">amounts</text>
<rect x="124" y="336" width="92" height="42" rx="10" class="win"/>
<text x="170.0" y="361.5" class="dark" text-anchor="middle">SAC</text>
<path class="line" d="M284,270V282"/>
<path class="tip" d="M284,290l-5,-8L289,282z"/>
<text x="284" y="307.5" class="soft" text-anchor="middle">both</text>
<text x="284" y="323.5" class="soft" text-anchor="middle">at once</text>
<rect x="238" y="336" width="92" height="42" rx="10" class="win"/>
<text x="284.0" y="361.5" class="dark" text-anchor="middle">PPO</text>
</svg></figure>

1. **One agent, or a team?** A team is several agents that work together, such as two robots where one holds the door for the other. An opponent does not make a team.
2. **Is each try quick or slow?** A simple game plays thousands of decisions a second: tries are quick. A tank of water takes about a minute to react: tries are slow.
3. **What does the agent decide?** *Left, right or stay* is a **choice in a list**. *Open the valve to 40%* is an **amount**.

> When in doubt: PPO. You can try another algorithm later, [in the same project](#change-the-algorithm-in-studio).

One exception: if the agent must remember what it no longer sees, the network needs a memory (a `gru` or `lstm` block). Then take PPO,
or MAPPO for a team. [The storm](../tutorials/storm-lstm.md) shows such a network.

## The four algorithms

<div class="algorithm">

### PPO: the careful student

<figure class="diagram"><svg viewBox="0 0 340 136" role="img" aria-label="PPO plays a session, corrects the agent a little, forgets the session, then plays a new one.">
<rect x="2" y="26" width="96" height="56" rx="10" class="on"/>
<text x="50.0" y="50.5" text-anchor="middle">A session</text>
<text x="50.0" y="66.5" text-anchor="middle">of play</text>
<path class="line" d="M98,54H112"/>
<path class="tip" d="M120,54l-8,-5L112,59z"/>
<rect x="122" y="26" width="96" height="56" rx="10" class="on"/>
<text x="170.0" y="50.5" text-anchor="middle">A small</text>
<text x="170.0" y="66.5" text-anchor="middle">correction</text>
<path class="line" d="M218,54H232"/>
<path class="tip" d="M240,54l-8,-5L232,59z"/>
<rect x="242" y="26" width="96" height="56" rx="10" class="old"/>
<text x="290.0" y="50.5" class="soft" text-anchor="middle">Session</text>
<text x="290.0" y="66.5" class="soft" text-anchor="middle">forgotten</text>
<path class="line" d="M290,82V108H50V92"/>
<path class="tip" d="M50,84l-5,8L55,92z"/>
<text x="170" y="128.5" class="soft" text-anchor="middle">new session</text>
</svg></figure>

PPO plays a session, looks at what went better or worse than expected, and corrects the agent a little. Then it forgets this session and plays a new one. Its
corrections are small on purpose: one bad session is unlikely to ruin what it already knows.

- **Take it** to start, when tries are quick, or when the agent decides a choice and an amount at the same time.
- **Avoid it** when each try is slow or costly: it throws each session away after learning from it.
- **Try it:** [stop a cart on a target](../../example.html?game=cart), [teach a robot to walk](../../example.html?game=walker) or [drive a racing car](../../example.html?game=apex).
- **To understand each step:** [PPO in detail](../algorithms/ppo.md).

</div>

<div class="algorithm">

### DQN: the one that scores each choice

<figure class="diagram"><svg viewBox="0 0 340 142" role="img" aria-label="DQN reads its notebook of tries again, gives a score to each bin and chooses the best.">
<rect x="2" y="18" width="92" height="92" rx="8"/>
<path class="line faint" d="M16,32h64"/>
<path class="line faint" d="M16,43h64"/>
<path class="line faint" d="M16,54h64"/>
<text x="48" y="80.5" text-anchor="middle">Notebook</text>
<text x="48" y="96.5" text-anchor="middle">of tries</text>
<path class="line" d="M94,64H118"/>
<path class="tip" d="M126,64l-8,-5L118,69z"/>
<rect class="bar" x="222" y="24" width="38" height="18" rx="4"/>
<text x="214" y="37.5" class="soft" text-anchor="end">screw</text>
<rect class="win" x="222" y="58" width="108" height="18" rx="4"/>
<text x="214" y="71.5" text-anchor="end">nut</text>
<rect class="bar" x="222" y="92" width="20" height="18" rx="4"/>
<text x="214" y="105.5" class="soft" text-anchor="end">gear</text>
<text x="334" y="132.5" class="soft" text-anchor="end">best score: chosen</text>
</svg></figure>

Imagine a sorting line. For each part, DQN gives a score to every bin: "how many points will I get if I choose this one?" It takes the best score. It also writes
its tries in a notebook, and reads old pages again and again. One try therefore teaches it many times.

- **Take it** for one agent, one choice in a list, and slow tries or large pictures.
- **Avoid it** for amounts, for several decisions at once, or for a team.
- **Try it:** [sort parts filmed by a camera](../tutorials/sort-parts.md).
- **To understand each step:** [DQN in detail](../algorithms/dqn.md).

</div>

<div class="algorithm">

### SAC: the curious one that sets amounts

<figure class="diagram"><svg viewBox="0 0 340 142" role="img" aria-label="SAC reads its notebook of tries again, sets an amount between a little and a lot, and also tries the values around it.">
<rect x="2" y="18" width="92" height="92" rx="8"/>
<path class="line faint" d="M16,32h64"/>
<path class="line faint" d="M16,43h64"/>
<path class="line faint" d="M16,54h64"/>
<text x="48" y="80.5" text-anchor="middle">Notebook</text>
<text x="48" y="96.5" text-anchor="middle">of tries</text>
<path class="line" d="M94,64H118"/>
<path class="tip" d="M126,64l-8,-5L118,69z"/>
<path class="hill" d="M150,88C205,88 215,28 246,28S287,88 330,88z"/>
<path class="line" d="M142,88H334"/>
<circle cx="246" cy="88" r="9"/>
<text x="142" y="116.5" class="soft">a little</text>
<text x="334" y="116.5" class="soft" text-anchor="end">a lot</text>
<text x="246" y="134.5" class="soft" text-anchor="middle">it also tries around</text>
</svg></figure>

SAC keeps a notebook too, but it turns knobs instead of choosing in a list. Think of someone who looks for the right temperature of a shower. SAC also earns a
small bonus for staying curious: it keeps trying the values around the one it prefers, and becomes precise where precision pays.

- **Take it** for one agent that sets amounts, when tries are slow or costly: a pump, a heater, a motor.
- **Avoid it** for choices in a list or for a team. When tries cost nothing, PPO can play many more and may end better.
- **Try it:** [Hold the levels of four tanks](../tutorials/four-tanks.md), with two pumps and crossed pipes. The other examples are in [the gallery](../../example.html).
- **To understand each step:** [SAC in detail](../algorithms/sac.md).

</div>

<div class="algorithm">

### MAPPO: PPO with a coach

<figure class="diagram"><svg viewBox="0 0 340 148" role="img" aria-label="During the training, a coach sees the three agents. Each agent sees only what is around it.">
<path class="line dash" d="M170,46L70,92"/>
<circle class="agent" cx="70" cy="104" r="13"/>
<text x="70" y="108.5" text-anchor="middle">1</text>
<path class="line dash" d="M170,46L170,92"/>
<circle class="agent" cx="170" cy="104" r="13"/>
<text x="170" y="108.5" text-anchor="middle">2</text>
<path class="line dash" d="M170,46L270,92"/>
<circle class="agent" cx="270" cy="104" r="13"/>
<text x="270" y="108.5" text-anchor="middle">3</text>
<rect x="90" y="4" width="160" height="42" rx="10" class="on"/>
<text x="170.0" y="29.5" text-anchor="middle">The coach sees all</text>
<text x="170" y="140.5" class="soft" text-anchor="middle">each agent sees its part</text>
</svg></figure>

MAPPO is PPO for a team. During the training, a coach sees all the players at once and judges how well the situation is going for the team. Each player decides
with what it sees itself. After the training the coach goes home, and the team plays without it.

- **Take it** as soon as several agents must work together. PPOStudio chooses it by itself for a team.
- **Avoid it** for one agent: PPO is enough.
- **Try it:** [two robots, one door and one star](../tutorials/from-scratch-team.md), or [two birds that fly together](../../example.html?game=flappyteam). We also measure it on [Simple Spread](../../index.html#benchmarks), a public task where three agents share three targets.
- **To understand each step:** [MAPPO in detail](../algorithms/mappo.md).

</div>

## And if someone already knows how?

<div class="algorithm">

### Imitation: the apprentice

<figure class="diagram"><svg viewBox="0 0 340 86" role="img" aria-label="The teacher works, the agent copies it, then it does better.">
<rect x="2" y="16" width="96" height="56" rx="10" class="on"/>
<text x="50.0" y="40.5" text-anchor="middle">The teacher</text>
<text x="50.0" y="56.5" text-anchor="middle">works</text>
<path class="line" d="M98,44H112"/>
<path class="tip" d="M120,44l-8,-5L112,49z"/>
<rect x="122" y="16" width="96" height="56" rx="10" class="on"/>
<text x="170.0" y="40.5" text-anchor="middle">The agent</text>
<text x="170.0" y="56.5" text-anchor="middle">copies it</text>
<path class="line" d="M218,44H232"/>
<path class="tip" d="M240,44l-8,-5L232,49z"/>
<rect x="242" y="16" width="96" height="56" rx="10" class="on"/>
<text x="290.0" y="40.5" text-anchor="middle">Then it</text>
<text x="290.0" y="56.5" text-anchor="middle">does better</text>
</svg></figure>

A controller, a program or another AI already does the job. The agent reads its decisions and learns to do the same, in a few seconds, without playing and without rewards.
Then SAC or PPO can go on from this copy, with the rewards, to do better.

- **Use it** when a teacher exists and tries are slow or expensive, or to put the same behaviour in a C file.
- **Avoid it** for a team, for a network with a memory, or when the agent does not see what its teacher sees. The copy alone is at best as good as its teacher.
- **Try it:** [Copy a controller, then do better](../tutorials/copy-a-controller.md), since version 2.5.
- **To understand each step:** [Imitation in detail](../algorithms/imitation.md).

</div>

## Side by side

<div class="versus">

| | PPO | DQN | SAC | MAPPO |
|---|---|---|---|---|
| **What it decides** | choices, amounts, or both | one choice in a list | amounts | choices, amounts, or both |
| **Team** | no | no | no | yes |
| **Keeps its past tries** | no | yes | yes | no |
| **Learns with few tries** | no | often | often | no |
| **Computation per try** | low | higher | highest | low |
| **Network with a memory** (`gru`, `lstm`) | yes | no | no | yes |

</div>

A **try** here is one decision of the agent. Our documentation also calls it a **step**.

### The same machine, two algorithms

In the Tanks example, the agent decides every 15 seconds. A real plant would give only 5,760 decisions a day. Here is the mean error on the water level, in simulation:
the lower, the better.

| Who controls the pumps | Decisions to learn | Mean error |
|---|---|---|
| PID, the classical controller of factories | none, tuned apart | 0.935 cm |
| PPO | 160,000 | 0.903 cm |
| **SAC** | 160,000 | **0.861 cm** |
| PPO, with one decision every 5 seconds | 3.3 million | 0.81 to 0.83 cm |

With the same number of decisions, SAC does better. With twenty times more, PPO wins. The best algorithm depends on what a try costs you.

## Change the algorithm in Studio

1. Open your project, then the **Training** page, tab **Settings**.
2. The first line is **Learning algorithm**. Choose PPO, DQN, SAC or Imitation. An algorithm that cannot learn your project is greyed out: leave the mouse on it to read why. A team always learns with MAPPO.
3. With SAC, Studio lists what your project lacks. Click **Fix** beside each line. The **?** explains the reason.
4. If Studio says that the environment must be built again, run the command it gives.
5. Start a new training.

**A trained model does not pass from one algorithm to another.** The new one starts from zero. The only exception: a copy made by imitation, which SAC or PPO can improve. Keep a copy of your project if you want to compare the two.

The same choice is the `algorithm` line of [`training.json`](../reference/project-files.md#trainingjson).

## Six words to know

- **Policy**: the rule the agent follows to decide. It is what the training improves, and what you export at the end.
- **Actor**: the network that holds this policy. It looks at the situation and decides.
- **Critic**: the network that judges, like a coach. It helps during the training and is not needed afterwards. DQN has none: its scores also decide.
- **Entropy**: how much the agent still varies its decisions. High, it tries many things. Low, it almost always does the same.
- **On-policy**: learns only from what it has just played, then forgets it. This is PPO and MAPPO.
- **Off-policy**: also learns from old tries, kept in a notebook called the **replay memory**. This is DQN and SAC.

## And now?

New here? Start with [your first agent](../tutorials/first-agent.md). To see every calculation, read [PPO step by step](../tutorials/ppo-step-by-step.md). If the points
do not go up, changing the algorithm is rarely the first thing to try: read [My agent does not learn](why-not-learning.md).
