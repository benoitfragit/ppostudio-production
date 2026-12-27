# Benchmarks and standards

[Documentation](../README.md) › Reference

PPOStudio on the public tasks of the field, beside the scores that other libraries published, and where it stands on
three standards. The scores of the current version are on the [home page](../../index.html#benchmarks), and every
training is in [benchmarks.json](../../benchmarks.json).

## The tasks and the references

| Task | Agents | Steps | Published score | Source |
|---|---:|---:|---|---|
| CartPole-v1 | 1 | 500,000 | 490.04 ± 6.12, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Acrobot-v1 | 1 | 500,000 | -86.36 ± 1.32, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| CartPole-v1, DQN | 1 | 500,000 | 488.69 ± 16.11, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/dqn/) |
| Acrobot-v1, DQN | 1 | 500,000 | -91.54 ± 7.2, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/dqn/) |
| LunarLander-v3 | 1 | 1,000,000 | 242.12, 1 training (± 31.82 between its games), on version 2 | [SB3 Zoo](https://github.com/DLR-RM/rl-baselines3-zoo/blob/master/benchmark.md) |
| HalfCheetah-v4 | 1 | 1,000,000 | 1442.64 ± 46.03, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Hopper-v4 | 1 | 1,000,000 | 2382.86 ± 271.74, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Walker2d-v4 | 1 | 1,000,000 | 2287.95 ± 571.78, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/ppo/) |
| Pendulum-v1, SAC | 1 | 20,000 | -157.00, 1 training (± 88.71 between its games) | [SB3 Zoo](https://github.com/DLR-RM/rl-baselines3-zoo/blob/master/benchmark.md) |
| HalfCheetah-v4, SAC | 1 | 1,000,000 | 9634.89 ± 1423.73, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Hopper-v4, SAC | 1 | 1,000,000 | 2310.46 ± 342.82, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Walker2d-v4, SAC | 1 | 1,000,000 | 3591.45 ± 911.33, 3 trainings | [CleanRL](https://docs.cleanrl.dev/rl-algorithms/sac/) |
| Simple Spread | 3, MAPPO | 1,000,000 | -133.54 ± 3.08 (95 % interval), 5 trainings of 20,000,000 steps | [EPyMARL](https://arxiv.org/abs/2006.07869) |

We copy the published scores. We do not run the other libraries ourselves.

## How a score is made

1. Ten agents learn each task, from nothing, with ten different seeds. The steps and the settings are fixed before.
   Nothing is stopped early, and no seed is left out. One measure was corrected afterwards, for Simple Spread: see below.
2. The score is the one its reference uses. CleanRL reports the last 100 games of the training: for its tasks, we take the last updates that hold at least 100 games.
   The agents still explore a little in those games, and so do those of EPyMARL in their exams: Simple Spread uses the same
   rule. For LunarLander and Pendulum, the trained agent plays 100 games it has never seen, without exploring, as the SB3 Zoo does.
3. Welch's t-test at the 95 % level compares our ten scores with the published mean, deviation and number of trainings:
   **above**, **below**, or **no proven difference** when the gap is smaller than its margin. That last verdict does not
   say that the two are equal: with three published trainings, only a large gap can be proven. With eleven comparisons, one small gap can also appear by chance: read a single "above" with care. LunarLander and Pendulum
   have a reference made of one training, which gives no verdict: we count the agents that solve the task, from 200 for LunarLander and from -200 for Pendulum.

On the chart, each thin mark is one training. The white line is the mean, and the band is its 95 % interval (Student), from the
deviation between the trainings. The scale starts at the score of random actions. Two bands can overlap a little while the gap
is proven: the test looks at the gap itself.

The benchmark runs on GitHub for each new version, with the packages that you download, and publishes its scores
whatever they are. A score below its reference turns the run red.
[The harness](https://github.com/benoitfragit/ppostudio-production/tree/main/benchmarks) is public:

```sh
python -m pip install -r benchmarks/requirements.txt
python benchmarks/get_sdk.py sdk
python benchmarks/run.py --sdk sdk --out results.json
```

## What is not identical

Being above a reference does not prove that PPOStudio is better than that library in general. The settings and the size of
the networks are those that CleanRL and the SB3 Zoo publish, with these differences:

- The learning rate of PPO stays constant. CleanRL lowers it to zero during the training.
- On the MuJoCo tasks, PPOStudio normalizes the values with `value_normalization: "running"`. CleanRL scales and clips the
  rewards.
- DQN uses the squared loss (`"loss": "squared"`, since version 2.3), as CleanRL does. With `"huber"`, the default of PPOStudio, it does not learn CartPole
  with these settings: 9.6 instead of 489.
- SAC learns 256 times after each block of 256 steps. CleanRL learns once after each step, with the same number of learning steps in the end.
- The published scores are some years old. Today's Gymnasium and MuJoCo are newer, and LunarLander went from version 2
  to 3.
- The published deviations come from three to five trainings, and may be computed with a formula that makes them a little
  smaller. Corrected for it, no verdict changes.
- Our Simple Spread score was first compared without exploration (-123.5, "above"). EPyMARL's MAPPO still draws its actions at
  random during its exams, in its current code, so we now compare the score with exploration: no proven difference.
- On Simple Spread, the settings are ours, chosen on other seeds. The discount is 0.9 instead of the usual 0.99: with 0.99, the values change so much during
  the training that the running normalization follows too slowly, and the agents learn far less. The
  reference trains twenty times longer and keeps the best moment of its training; we take the last.

A benchmark on eight small tasks says that the learning works as it should. It says nothing about your project: measure
that with an [exam](cli.md).

## The audit before each version

From version 2.3.1, each version is audited just before it is published, on the 64-bit SDK for Linux that you download. When a check fails, the
version is not published. The results are on the [home page](../../index.html#audit), and every number is in [quality.json](../../quality.json).

| Check | What must be true |
|---|---|
| Stable-Baselines3 | From the same weights and the same steps, PPO and DQN change the weights as the unmodified code of [Stable-Baselines3](https://github.com/DLR-RM/stable-baselines3) does |
| PyTorch | The same for the network blocks, the memories, the variants of DQN and MAPPO, against formulas written apart with PyTorch |
| Mistakes on purpose | Four known mistakes, put in the reference, are seen. A comparison that cannot fail proves nothing |
| Exported C | It compiles without a warning, and takes the same decisions as the network |
| Same seed | The same model to the last bit, with any number of threads, with or without AVX |
| Altered model | `train`, `eval`, `play` and `export` refuse a model changed after its save |
| Killed trainings | A training killed while it saves goes on from its last save |
| Damaged files | A damaged file is refused, without a crash or an endless run |
| Memory | A long training does not take more and more memory |

"The same" means a gap below one ten-thousandth of the update: rounding leaves about two millionths.

The audit does not open the Studio, and does not run on Windows, where the packages are only tried. It is our own audit, with known references: **it is not a certification**.

## MISRA C: the exported agent

The C that PPOStudio exports is checked against MISRA C:2012 with cppcheck, with three deviations, each explained in
[Ship your agent](../guides/ship-your-agent.md). cppcheck covers a part of the rules only. This is a check, not a certification.

## SPDX: what the packages contain

SPDX (ISO/IEC 5962) is the standard format for the list of the components inside a program, with their versions, origins and
licences: [the list for the SDK 2.5.1](../../sbom/ppostudio-sdk-2.5.1-linux-x64.spdx.json). It has every minimum element that the
NTIA asks for, checked with its `ntia-conformance-checker`.

## ISO/IEC 25059: where we stand

ISO/IEC 25059:2023 lists the qualities to look at in a system that uses AI. This is our own review of what the standard adds
for AI, made without an auditor. **It is not a certification, and PPOStudio does not claim to conform.**

| Quality | State | What there is, and what is missing |
|---|---|---|
| Functional correctness | Covered | Exams on games never seen in the training, and this benchmark at each version |
| Functional adaptability | Partly | A training resumes, with new settings or a harder stage. The exported agent never learns on its own |
| User controllability | Covered | Pause, stop, resume and change settings while it trains, from Studio |
| Transparency | Partly | Open file formats, every number of a training on disk, the network drawn. No written card of data and limits for each agent |
| Robustness | Partly | Several seeds, and an exact copy between the training and the exported C. No standard test with noisy or broken observations |
| Intervenability | Partly | A training can be stopped at any time. Once shipped, stopping the agent is the job of your program |
| Societal and ethical risks | Not covered | They depend on what you do with the agent: assess them for your product |
