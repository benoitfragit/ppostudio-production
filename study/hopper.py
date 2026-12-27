# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Trains SAC on Hopper with the settings of the public benchmark, and keeps its policy every 20 updates."""
import argparse, concurrent.futures, importlib.util, json, os, pathlib, shutil, subprocess, sys, time
p = argparse.ArgumentParser()
p.add_argument("--benchmarks", type=pathlib.Path); p.add_argument("--sdk", type=pathlib.Path); p.add_argument("--out", type=pathlib.Path)
p.add_argument("--game", default="Hopper-v4 SAC"); p.add_argument("--seeds", nargs="+", type=int); p.add_argument("--updates", type=int, default=3906)
o = p.parse_args()
sys.path.insert(0, str(o.benchmarks.resolve())); import run as bench
sdk, out = o.sdk.resolve(), o.out.resolve(); game = bench.load_games()[o.game]
def one(seed):
    folder = out / f"{game['environment']}-{seed}"
    bench.write_project(folder, o.game, game, seed, sdk / "bin/ppokit_graph_network.so", 100)
    env = dict(os.environ, PPOSTUDIO_PYTHON=sys.executable, PYTHONWARNINGS="ignore", OMP_NUM_THREADS="1")
    start = time.time()
    with open(folder / "log.txt", "w") as log:
        subprocess.run([sdk / "bin/ppokit-run", "train", "--project", folder, "--updates", str(o.updates), "--save-every", "1000",
                        "--history-every", "20", "--history-keep", "400", "--threads", "1"], env=env, stdout=log, stderr=log, check=True)
    print(seed, round(time.time() - start), "s", flush=True)
with concurrent.futures.ThreadPoolExecutor(4) as pool: list(pool.map(one, o.seeds))
