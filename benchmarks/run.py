#!/usr/bin/env python3
"""PPOStudio on public games, against the scores that CleanRL, Stable-Baselines3 and EPyMARL published.

Each seed trains an independent agent, from nothing. README.md explains the protocol, the references and the differences.

  python benchmarks/run.py --sdk FOLDER_OF_PPOSTUDIO --out results.json [--games CartPole-v1 Acrobot-v1] [--seeds 4]
"""

import argparse
import concurrent.futures
import functools
import hashlib
import importlib.metadata
import json
import math
import os
import pathlib
import platform
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent

# The settings of cleanrl/ppo.py and cleanrl/ppo_continuous_action.py. rollout_steps counts the steps of all the games.
CLASSIC = {"rollout_steps": 512, "environments": 4, "minibatch": 128, "epochs": 4, "actor_learning_rate": 2.5e-4,
           "critic_learning_rate": 2.5e-4, "gamma": 0.99, "lambda": 0.95, "clip": 0.2, "entropy_coefficient": 0.01,
           "max_gradient_norm": 0.5}
MUJOCO = {"rollout_steps": 2048, "environments": 1, "minibatch": 64, "epochs": 10, "actor_learning_rate": 3e-4,
          "critic_learning_rate": 3e-4, "gamma": 0.99, "lambda": 0.95, "clip": 0.2, "entropy_coefficient": 0.0,
          "max_gradient_norm": 0.5, "value_normalization": "running", "initial_log_std": 0.0}

# The settings of cleanrl/dqn.py: one gradient step every 10 steps, the target network copied every 500 steps, and random
# actions that go from 100 % to 5 % during the first half of the training. rollout_steps is the smallest unit: 100 steps.
DQN = {"rollout_steps": 100, "environments": 1, "replay_steps": 10000, "minibatch": 128, "gradient_steps": 10,
       "learning_rate": 2.5e-4, "gamma": 0.99, "target_every": 50, "double_targets": "off", "loss": "squared",
       "max_gradient_norm": 0, "initial_exploration": 1.0, "final_exploration": 0.05, "exploration_updates": 2500}

# The settings of cleanrl/sac_continuous_action.py: one gradient step for each step of the game, here by blocks of 256, and a
# temperature that starts at 1. README.md lists what differs.
SAC = {"rollout_steps": 256, "environments": 1, "replay_steps": 1000000, "random_steps": 5000, "minibatch": 256,
       "gradient_steps": 256, "learning_rate": 3e-4, "critic_learning_rate": 1e-3, "gamma": 0.99, "target_rate": 0.005,
       "temperature": "automatic", "initial_temperature": 1.0, "entropy_per_action": -1.0}

# Three agents, one shared actor, and a critic that sees the team.
TEAM = {"rollout_steps": 4000, "environments": 4, "minibatch": 600, "epochs": 5, "actor_learning_rate": 7e-4,
        "critic_learning_rate": 7e-4, "gamma": 0.9, "lambda": 0.95, "clip": 0.2, "entropy_coefficient": 0.01,
        "max_gradient_norm": 10, "value_normalization": "running"}
# The world of Simple Spread that EPyMARL plays: these files, unchanged, checked by their digest.
SPREAD = "https://raw.githubusercontent.com/semitable/multiagent-particle-envs/2cef12f72a9192a819ef289646526801c39fb909/mpe/"
SPREAD_FILES = {"core.py": "3fc6555b8632e2871f75114562e2f2c7f856d80d13f73aa4a83489370bf8ed7d",
                "scenario.py": "46437c0db6122b7729f4f596e121a88d6d510feaa83c65bb97436f5e9596d2c6",
                "scenarios/simple_spread.py": "dc028eea4540cc2a0682dd45390349560f3b546d1d0b233504196a8c9fef1951"}


def load_games():
    return json.loads((HERE / "references.json").read_text(encoding="utf-8"))["games"]


def network(head):
    def branch(end, kind):
        return {"nodes": {"state": {"type": "input", "from": "observation.state"},
                          "trunk": {"type": "mlp", "layers": 2, "width": 64, "activation": "tanh"}, end: {"type": kind}},
                "edges": [["state", "trunk"], ["trunk", end]]}
    return {"schema": "ppokit.graph/2", "actor": branch("action", head), "critic": branch("value", "value")}


def team_network():
    trunk = {"type": "mlp", "layers": 2, "width": 64, "activation": "tanh"}
    graph = network("categorical_head")
    graph["critic"] = {
        "nodes": {"own": {"type": "input", "from": "critic.own"}, "mean": {"type": "input", "from": "critic.team_mean"},
                  "max": {"type": "input", "from": "critic.team_max"}, "together": {"type": "concat"}, "trunk": trunk,
                  "value": {"type": "value"}},
        "edges": [["own", "together.in1"], ["mean", "together.in2"], ["max", "together.in3"], ["together", "trunk"],
                  ["trunk", "value"]]}
    graph["team_critic"] = {"features": "state", "own": "critic.own", "mean": "critic.team_mean", "max": "critic.team_max",
                            "living_fraction": "critic.living", "team_fraction": "critic.team"}
    return graph


def value_network():
    """The network of cleanrl/dqn.py: two hidden layers, of 120 and 84, and one value for each choice."""
    graph = network("categorical_head")
    graph["actor"] = {
        "nodes": {"state": {"type": "input", "from": "observation.state"},
                  "first": {"type": "dense", "width": 120, "activation": "relu"},
                  "second": {"type": "dense", "width": 84, "activation": "relu"},
                  "action": {"type": "categorical_head"}},
        "edges": [["state", "first"], ["first", "second"], ["second", "action"]]}
    return graph


def judge_network():
    """The networks of cleanrl/sac_continuous_action.py: two hidden layers of 256; the critic reads the state and the action."""
    trunk = {"type": "mlp", "layers": 2, "width": 256, "activation": "relu"}
    graph = network("gaussian_head")
    graph["actor"]["nodes"]["trunk"] = trunk
    graph["actor"]["nodes"]["action"].update({"log_std": "state", "log_std_min": -20, "log_std_max": 2})
    graph["critic"] = {
        "nodes": {"state": {"type": "input", "from": "observation.state"}, "action": {"type": "input", "from": "action"},
                  "together": {"type": "concat"}, "trunk": trunk, "value": {"type": "value"}},
        "edges": [["state", "together.in1"], ["action", "together.in2"], ["together", "trunk"], ["trunk", "value"]]}
    return graph


@functools.cache
def download(address):
    """One file, kept for the other seeds. GitHub sometimes answers 503 when several jobs ask at once: ask again."""
    for wait in (5, 20, 60, 0):
        try:
            with urllib.request.urlopen(address, timeout=60) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            if error.code < 500 or not wait:
                raise
            time.sleep(wait)


def fetch_spread(folder):
    for name, digest in SPREAD_FILES.items():
        content = download(SPREAD + name)
        if hashlib.sha256(content).hexdigest() != digest:
            raise RuntimeError(f"{SPREAD}{name} is not the file this benchmark was written for")
        path = folder / "mpe" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        (path.parent / "__init__.py").touch()


def write_project(folder, name, game, seed, network_library, episodes):
    continuous, team = "actions" in game, game.get("team", 1)
    dqn, sac = (game.get("algorithm") == name for name in ("dqn", "sac"))
    state = {"size": game["observation"]}
    if (continuous and not sac) or team > 1:
        # CleanRL does it for MuJoCo with PPO only, so do we.
        state["normalize"] = "running"
    if continuous:
        action = {"head": "gaussian", "size": game["actions"], "bounds": game.get("bounds", [-1, 1]),
                  "map": "tanh" if sac else "clip"}
    else:
        action = {"head": "categorical", "names": ["choice"], "categories": game["choices"]}
    task = {"schema": "ppokit.task/1", "name": "benchmark", "namespace": "benchmark",
            "observation": {"state": state}, "actions": {"action": action},
            "rewards": {"Game": {"weight": 1.0}}, "metrics": {"steps": {"kind": "number"}}}
    if team > 1:
        task["agents"] = {"min": team, "max": team}
        task["critic"] = {**{key: {"size": game["observation"]} for key in ("own", "team_mean", "team_max")},
                          "living": {"size": 1}, "team": {"size": 1}}
    settings = SAC if sac else DQN if dqn else TEAM if team > 1 else MUJOCO if continuous else CLASSIC
    settings = dict(settings, seed=seed, **game.get("settings", {}))
    graph = (judge_network() if sac else value_network() if dqn else team_network() if team > 1
             else network("gaussian_head" if continuous else "categorical_head"))
    files = {
        "project.json": {
            "schema": "ppokit.project/1", "name": "benchmark",
            "program": {"executable": "ppokit-run", "train": ["train", "--project", "{project}"],
                        "evaluate": ["eval", "--project", "{project}"], "inference": ["play", "--project", "{project}"]},
            "libraries": {"environment": "game.py", "network": str(network_library)}},
        "task.json": task,
        "network.json": graph,
        "training.json": {"schema": "ppokit.train/1", **({"algorithm": game["algorithm"], game["algorithm"]: settings} if dqn or sac else {"ppo": settings})},
        # Games never seen in the training: the seeds of the trainings start at 1.
        "eval/exam.json": {"schema": "ppokit.eval/1", "suite": "exam", "seeds": {"first": 100001, "count": episodes},
                           "episodes": 1, "policy": "deterministic"},
    }
    (folder / "eval").mkdir(parents=True)
    for file, content in files.items():
        (folder / file).write_text(json.dumps(content, indent=2), encoding="utf-8")
    if team > 1:
        shutil.copyfile(HERE / "spread_game.py", folder / "game.py")
        fetch_spread(folder)
        return
    (folder / "game.py").write_text(
        f"import gymnasium\n\n\ndef make(render_mode=None):\n    return gymnasium.make({game.get('environment', name)!r}, render_mode=render_mode)\n",
        encoding="utf-8")


def train(options, name, game, seed):
    """One agent, from nothing. Returns its two scores."""
    folder = options.work / f"{name}-{seed}"
    if folder.exists():
        shutil.rmtree(folder)
    write_project(folder, name, game, seed, options.network, options.episodes)
    environment = dict(os.environ, PPOSTUDIO_PYTHON=sys.executable, PYTHONWARNINGS="ignore", OMP_NUM_THREADS="1")

    def call(*arguments):
        with open(folder / "log.txt", "a", encoding="utf-8") as log:
            done = subprocess.run([options.run, *arguments], env=environment, stdout=log, stderr=subprocess.STDOUT)
        if done.returncode != 0:
            tail = (folder / "log.txt").read_text(encoding="utf-8", errors="replace")[-3000:]
            raise RuntimeError(f"{name}, seed {seed}: ppokit-run {arguments[0]} ended with {done.returncode}\n{tail}")

    steps = game["steps"]
    rollout = json.loads((folder / "training.json").read_text(encoding="utf-8"))[game.get("algorithm", "ppo")]["rollout_steps"]
    start = time.perf_counter()
    call("train", "--project", str(folder), "--updates", str(steps // rollout), "--save-every", "1000", "--threads", "1")
    seconds = time.perf_counter() - start
    call("eval", "--project", str(folder), "--suite", "exam", "--policy", str(folder / "checkpoints/policy.ppokit"))
    updates = [json.loads(line) for line in (folder / "checkpoints/metrics.jsonl").read_text(encoding="utf-8").splitlines()]
    exam = json.loads((folder / "checkpoints/evaluation_exam.json").read_text(encoding="utf-8"))
    return {"game": name, "seed": seed, "training": last_episodes(updates), "exam": exam["metrics"]["mean_return"],
            "seconds": round(seconds, 1)}


def last_episodes(updates, wanted=100):
    """The mean return of the last 100 games of the training, as CleanRL reports it: the agent still explores."""
    total, count = 0.0, 0
    for update in reversed(updates):
        episodes = update.get("episodes", 0) if update.get("event") == "update" else 0
        if episodes > 0:
            total += update["episode_return_mean"] * episodes
            count += episodes
        if count >= wanted:
            break
    if count == 0:
        raise RuntimeError("no game was finished during the training")
    return total / count


# Student's t at 97.5 %, for 1 to 30 degrees of freedom.
STUDENT = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.160, 2.145, 2.131, 2.120,
           2.110, 2.101, 2.093, 2.086, 2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.048, 2.045, 2.042]


def spread(deviation, count):
    """Half of the 95 % interval of a mean, from the deviation between its trainings."""
    return STUDENT[min(count - 1, 30) - 1] * deviation / math.sqrt(count)


def compare(scores, reference):
    """Welch's test at 95 % between our seeds and the published mean, deviation and number of seeds.

    Returns the difference and its margin: a difference smaller than its margin proves nothing.
    """
    ours, theirs = statistics.stdev(scores) ** 2 / len(scores), reference["deviation"] ** 2 / reference["seeds"]
    difference = statistics.fmean(scores) - reference["mean"]
    if ours + theirs == 0:
        return difference, 0.0
    freedom = (ours + theirs) ** 2 / (ours ** 2 / (len(scores) - 1) + theirs ** 2 / (reference["seeds"] - 1))
    return difference, STUDENT[min(max(int(freedom), 1), 30) - 1] * math.sqrt(ours + theirs)


def playable(game, version):
    """Whether this version of PPOStudio has the algorithm of the game. A build that says no version has them all."""
    def order(text):
        return [int(part) for part in text.split("-")[0].split(".")]
    return version is None or order(version) >= order(game.get("since", "0"))


def summarise(name, game, runs):
    scores = [run[game["measure"]] for run in runs]
    reference = dict(game["reference"])
    row = {"game": name, "steps": game["steps"], "seeds": len(runs), "measure": game["measure"],
           "mean": round(statistics.fmean(scores), 2), "deviation": round(statistics.stdev(scores), 2),
           "interval": round(spread(statistics.stdev(scores), len(scores)), 2),
           "exam": round(statistics.fmean(run["exam"] for run in runs), 2), "random": game["random"],
           "seconds": round(statistics.median(run["seconds"] for run in runs), 1), "reference": reference, "runs": runs}
    # A reference made of one run has no spread between seeds: the two numbers are shown, and nothing is concluded.
    row["verdict"] = "not compared"
    if reference["seeds"] > 1:
        reference["interval"] = round(spread(reference["deviation"], reference["seeds"]), 2)
        difference, margin = compare(scores, reference)
        row["difference"], row["margin"] = round(difference, 2), round(margin, 2)
        row["verdict"] = "above" if difference > margin else "below" if difference < -margin else "same"
    row["floor"] = game.get("floor")
    if row["floor"] is not None:
        row["reached"] = sum(score >= row["floor"] for score in scores)
    row["passed"] = row["verdict"] != "below" and (row["floor"] is None or row["mean"] >= row["floor"])
    return row


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--sdk", required=True, type=pathlib.Path, help="the folder of PPOStudio, with bin/ in it")
    parser.add_argument("--out", type=pathlib.Path, help="the results, in JSON")
    parser.add_argument("--games", nargs="+", help="only these games")
    parser.add_argument("--seeds", type=int, default=10, help="agents trained for each game")
    parser.add_argument("--part", default="1/1", help="2/3 plays the second third of the seeds; merge.py puts the parts together")
    parser.add_argument("--episodes", type=int, default=100, help="games of the final exam")
    parser.add_argument("--jobs", type=int, default=os.cpu_count(), help="trainings at the same time")
    parser.add_argument("--work", type=pathlib.Path, help="keep the projects in this folder")
    options = parser.parse_args()
    if options.seeds < 2:
        parser.error("--seeds must be 2 or more: one training proves nothing")
    part, parts = (int(number) for number in options.part.split("/"))
    if not 1 <= part <= parts or options.seeds < 2 * parts:
        parser.error("--part must be like 2/3, and hold at least two seeds")
    end, library = (".exe", ".dll") if os.name == "nt" else ("", ".so")
    options.run = str((options.sdk / f"bin/ppokit-run{end}").resolve(strict=True))
    options.network = (options.sdk / f"bin/ppokit_graph_network{library}").resolve(strict=True)
    games = load_games()
    unknown = set(options.games or []) - set(games)
    if unknown:
        parser.error(f"unknown games: {', '.join(sorted(unknown))}; there are {', '.join(games)}")
    games = {name: game for name, game in games.items() if not options.games or name in options.games}
    published = options.sdk / "VERSION"
    version = published.read_text(encoding="utf-8").strip() if published.exists() else None
    for name in [name for name in games if not playable(games[name], version)]:
        print(f"{name} needs PPOStudio {games.pop(name)['since']}: skipped with {version}", flush=True)
    with tempfile.TemporaryDirectory() as temporary:
        options.work = (options.work or pathlib.Path(temporary)).resolve()
        # The longest trainings first, so that no processor waits at the end.
        order = sorted(games, key=lambda name: -games[name]["steps"] * games[name].get("actions", 1))
        with concurrent.futures.ThreadPoolExecutor(options.jobs) as pool:
            pending = [pool.submit(train, options, name, games[name], seed)
                       for name in order
                       for seed in [games[name].get("first_seed", 1) + index for index in range(part - 1, options.seeds, parts)]]
            runs = []
            for done in concurrent.futures.as_completed(pending):
                try:
                    runs.append(done.result())
                except Exception:
                    pool.shutdown(cancel_futures=True)
                    raise
                print("{game} seed {seed}: training {training:.1f}, exam {exam:.1f}, {seconds:.0f} s".format(**runs[-1]), flush=True)
    rows = [summarise(name, game, sorted((run for run in runs if run["game"] == name), key=lambda run: run["seed"]))
            for name, game in games.items()]
    print("\n| Game | PPOStudio | Reference | Verdict | |\n|---|---|---|---|---|")
    for row in rows:
        print("| {game} | {mean} ± {deviation} | {0} ± {1} ({2}) | {verdict} | {3} |".format(
            row["reference"]["mean"], row["reference"]["deviation"], row["reference"]["name"], "ok" if row["passed"] else "MISSED", **row))
    if options.out:
        versions = {"python": platform.python_version()}
        for library in ("gymnasium", "mujoco", "numpy"):
            versions[library] = importlib.metadata.version(library)
        options.out.write_text(json.dumps({"schema": "ppostudio.benchmark/1", "version": version, "libraries": versions,
                                           "games": rows}, indent=1) + "\n", encoding="utf-8")
    return 0 if all(row["passed"] for row in rows) else 3


if __name__ == "__main__":
    sys.exit(main())
