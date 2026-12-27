# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Trains SAC on Hopper with new seeds and a regular exam, then gives the same final exam to the last policy and to the best one."""
import argparse, concurrent.futures, json, os, pathlib, subprocess, sys
p = argparse.ArgumentParser()
p.add_argument("--benchmarks", type=pathlib.Path); p.add_argument("--sdk", type=pathlib.Path); p.add_argument("--out", type=pathlib.Path)
p.add_argument("--game", default="Hopper-v4 SAC"); p.add_argument("--seeds", nargs="+", type=int)
p.add_argument("--updates", type=int, default=3906); p.add_argument("--every", type=int, default=100)
o = p.parse_args()
sys.path.insert(0, str(o.benchmarks.resolve())); import run as bench
sdk, out = o.sdk.resolve(), o.out.resolve(); game = bench.load_games()[o.game]
def one(seed):
    folder = out / f"{game['environment']}-{seed}"
    bench.write_project(folder, o.game, game, seed, sdk / "bin/ppokit_graph_network.so", 100)
    # Its games are those of no training and of no final exam.
    (folder / "eval/choice.json").write_text(json.dumps({"schema": "ppokit.eval/1", "suite": "choice", "seeds": {"first": 500001, "count": 10},
        "episodes": 1, "policy": "deterministic", "during_training": {"every_updates": o.every}, "best": [{"metric": "mean_return", "prefer": "higher"}]}))
    env = dict(os.environ, PPOSTUDIO_PYTHON=sys.executable, PYTHONWARNINGS="ignore", OMP_NUM_THREADS="1")
    def call(*a):
        with open(folder / "log.txt", "a") as log: subprocess.run([sdk / "bin/ppokit-run", *map(str, a)], env=env, stdout=log, stderr=log, check=True)
    def exam(*a):
        call("eval", "--project", folder, "--suite", "exam", *a)
        return json.loads((folder / "checkpoints/evaluation_exam.json").read_text())["metrics"]["mean_return"]
    call("train", "--project", folder, "--updates", o.updates, "--save-every", 1000, "--history-every", 20, "--history-keep", 400, "--threads", 1)
    updates = [json.loads(line) for line in (folder / "checkpoints/metrics.jsonl").read_text().splitlines()]
    row = {"seed": seed, "training": bench.last_episodes(updates), "last": exam("--policy", folder / "checkpoints/policy.ppokit"), "best": exam("--best")}
    print(json.dumps(row), flush=True); return row
with concurrent.futures.ThreadPoolExecutor(4) as pool: rows = list(pool.map(one, o.seeds))
(out / "rows.json").write_text(json.dumps(rows))
