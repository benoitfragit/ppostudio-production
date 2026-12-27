# The benchmark of PPOStudio

Seven public games, on which other libraries have published their scores. PPOStudio trains on each of them with PPO (MAPPO for the
team), and on two of them with DQN too, from nothing, ten
times, with ten different seeds. [The results](https://benoitfragit.github.io/ppostudio-production/?lang=en#benchmarks)
are on the website, with [the protocol and its limits](../site/manual/reference/benchmarks.md).

```sh
python -m pip install -r benchmarks/requirements.txt
python benchmarks/get_sdk.py sdk
python benchmarks/run.py --sdk sdk --out results.json                             # everything: about two hours on 4 cores
python benchmarks/run.py --sdk sdk --games CartPole-v1 Acrobot-v1 --seeds 4       # the short one
```

| File | Role |
|---|---|
| `references.json` | the games, the number of steps, and the published scores with their address |
| `run.py` | trains, examines, compares. It ends with code 3 when a score is below its reference |
| `spread_game.py` | the game of the team: the published world of Simple Spread, in the form PPOStudio reads |
| `get_sdk.py` | downloads the SDK of the catalog and checks its digest |
| `merge.py` | makes `site/benchmarks.json`, which the website shows |

[benchmarks.yml](../.github/workflows/benchmarks.yml) plays everything when a new version enters the catalog, and on a
pull request that changes this folder. The CI of the build repository uses `run.py` too, before a version is released.

Rules:

- The number of steps, the settings and the reference of a game are chosen before its ten trainings, never on their seeds.
- A score is published whatever it is. Never remove a game because PPOStudio loses on it.
- A reference is a score published by its authors, with its address. Never replace it by one we ran ourselves.
