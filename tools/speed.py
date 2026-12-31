#!/usr/bin/env python3
"""How long PPOStudio takes: the examples of the website, a slow simulation, and the exported agents.

  python tools/speed.py --sdk FOLDER_OF_PPOSTUDIO --out speed.json [--examples cart lander] [--repeat 1]

Each example trains from nothing for the number of updates that its page shows, three times; the median is kept. Its agent
is then exported, and the C file is timed alone on one core, on numbers drawn at random. Conveyor, longer, trains once. The last measure adds 1, 5 or 20 ms of computation to each
step of the Cart example: a stand-in for a heavy simulation. Last, two computers are simulated on this one, half of the
cores each: the same work alone, then shared. README.md says what the numbers mean.
"""

import argparse
import json
import os
import pathlib
import platform
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
FLAGS = ["-O2", "-std=c11", "-D_GNU_SOURCE"]
# One decision: 201 rounds of observations drawn at random, on one core. The median round, then the slowest decision of 100.
TIMER = r"""
#define POLICY_IMPLEMENTATION
#include "agent.h"
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
enum { ROUNDS = 201, DECISIONS = %d };
static float seen[DECISIONS][POLICY_OBSERVATION_SIZE];
static double rounds[ROUNDS], alone[ROUNDS * DECISIONS];
static policy_state state;
static int order(const void* a, const void* b)
{
    double x = *(const double*)a, y = *(const double*)b;
    return (x > y) - (x < y);
}
static double now(void)
{
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return 1e9 * (double)t.tv_sec + (double)t.tv_nsec;
}
int main(void)
{
    float move[POLICY_ACTION_SIZE];
    double sum = 0;
    policy_reset(&state);
    for (int i = 0; i < DECISIONS; i++)
        for (int j = 0; j < POLICY_OBSERVATION_SIZE; j++) seen[i][j] = 2.0f * (float)rand() / (float)RAND_MAX - 1.0f;
    for (int round = 0; round < ROUNDS; round++)
    {
        double start = now();
        for (int i = 0; i < DECISIONS; i++)
        {
            policy_act(&state, seen[i], move);
            sum += move[0];
        }
        rounds[round] = (now() - start) / DECISIONS;
    }
    for (int i = 0; i < ROUNDS * DECISIONS; i++)
    {
        double start = now();
        policy_act(&state, seen[i %% DECISIONS], move);
        alone[i] = now() - start;
        sum += move[0];
    }
    qsort(rounds, ROUNDS, sizeof *rounds, order);
    qsort(alone, ROUNDS * DECISIONS, sizeof *alone, order);
    printf("%%.0f %%.0f %%g\n", rounds[ROUNDS / 2], alone[ROUNDS * DECISIONS * 99 / 100], sum);
    return 0;
}
"""
# A fixed amount of work inside Step: sums over a small array, as a simulation does over its bodies. Two copies that share
# a core slow each other down here, as they would in a real one. A sleep, or a clock, would hide it.
WORK = """
#include <algorithm>
#include <chrono>
static double Work(long rounds)
{
    static thread_local double memory[2048] = {1.0};
    double* const bodies = memory;
    for (long round = 0; round < rounds; ++round)
        for (int i = 0; i < 2048; ++i) bodies[i] = 0.999 * bodies[i] + 0.001 * bodies[(i * 7 + 1) & 2047] + 1e-6;
    return bodies[0];
}
/* Rounds that take one millisecond, measured once when the library is loaded, on one thread, with nothing else running. */
static long const Millisecond = [] {
    double times[101];
    static volatile double kept;
    kept = Work(20000);
    for (double& time : times)
    {
        auto const start = std::chrono::steady_clock::now();
        kept = Work(1000);
        time = std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - start).count();
    }
    std::sort(times, times + 101);
    return static_cast<long>(1000 / times[50]);
}();
"""


def call(command, folder, **more):
    done = subprocess.run([str(word) for word in command], cwd=folder, capture_output=True, text=True, **more)
    if done.returncode != 0:
        raise RuntimeError(f"{' '.join(map(str, command))} ended with {done.returncode}\n{(done.stdout + done.stderr)[-3000:]}")
    return done.stdout + done.stderr


def build(folder, sdk):
    call(["cmake", "-S", ".", "-B", "build", "-DCMAKE_BUILD_TYPE=Release", f"-DCMAKE_PREFIX_PATH={sdk}"], folder)
    call(["cmake", "--build", "build", "--config", "Release", "-j", os.cpu_count()], folder)


def project(name, sdk, work):
    """The files that the visitor downloads. Conveyor and Tanks have no archive of their own, and Pong comes built: they are in the SDK."""
    folder = work / name
    if name in ("conveyor", "pong", "tanks"):
        shutil.copytree(sdk / "share/PPOStudio/examples" / name, folder)
    else:
        with zipfile.ZipFile(ROOT / f"site/examples/{name}.zip") as archive:
            archive.extractall(work)
    if (folder / "CMakeLists.txt").exists():
        build(folder, sdk)
    return folder


def updates_of(folder):
    lines = (folder / "checkpoints/metrics.jsonl").read_text(encoding="utf-8").splitlines()
    return [line for line in map(json.loads, lines) if line["event"] == "update"]


def train(name, folder, updates, run, *options):
    shutil.rmtree(folder / "checkpoints", ignore_errors=True)
    if name == "catch":
        command = ["./catch", "."]
    elif name == "walker":
        command = ["./walker", ".", "--gait", "run", "--updates", updates, "--fresh"]
    else:
        command = [run, "train", "--project", ".", "--updates", updates, "--save-every", "1000", "--fresh", *options]
    call(command, folder, env=dict(os.environ, PPOSTUDIO_PYTHON=sys.executable, SDL_VIDEODRIVER="dummy", SDL_AUDIODRIVER="dummy"))
    done = updates_of(folder)
    if len(done) != updates:
        raise RuntimeError(f"{name}: {len(done)} updates instead of {updates}")
    return done[-1]["elapsed_s"], sum(update["steps"] for update in done)


def decision(folder, run):
    """The exported agent: its size, and the time of one decision."""
    told = call([run, "export", "--project", ".", "--policy", "checkpoints/policy.ppokit", "--output", "agent.h"], folder)
    values = int(re.search(r"#define POLICY_OBSERVATION_SIZE (\d+)", (folder / "agent.h").read_text(encoding="utf-8")).group(1))
    (folder / "timer.c").write_text(TIMER % (1024 if values < 500 else 64), encoding="utf-8")
    call(["cc", *FLAGS, "-o", "timer", "timer.c", "-lm"], folder)
    ns, slowest, _ = call(["./timer"], folder).split()
    return {"bytes": int(re.search(r"Memory: (\d+) bytes", told).group(1)), "ns": int(ns), "ns99": int(slowest)}


def slow(sdk, work, run):
    """Cart, with 1, 5 or 20 ms more in each step: one simulation, then one on each core."""
    anchor = "        // A gaussian action can go a little past its bounds: always clamp it.\n"
    rows = []
    for milliseconds, updates in ((1, 20), (5, 5), (20, 2)):
        folder = project("cart", sdk, work / f"slow-{milliseconds}")
        source = folder / "environment.cpp"
        text = source.read_text(encoding="utf-8")
        if text.count(anchor) != 1:
            raise RuntimeError("the Cart example has changed: its Step is not where the load goes")
        text = text.replace(anchor, f"        static volatile double kept;\n        kept = Work({milliseconds} * Millisecond);\n" + anchor)
        text = text.replace("\nnamespace {\n", WORK + "\nnamespace {\n", 1)
        source.write_text(text, encoding="utf-8")
        build(folder, sdk)
        # No exam at the end: it would cost more than the training, and is not timed.
        shutil.rmtree(folder / "eval")
        settings = json.loads((folder / "training.json").read_text(encoding="utf-8"))
        for copies in (1, os.cpu_count()):
            settings["ppo"]["environments"] = copies
            (folder / "training.json").write_text(json.dumps(settings), encoding="utf-8")
            # A thread count that is given: the search of "auto" would weigh on so short a training.
            seconds, steps = train("cart", folder, updates, run, "--threads", os.cpu_count())
            rows.append({"milliseconds": milliseconds, "environments": copies, "per_second": round(steps / seconds, 1)})
            print(rows[-1], flush=True)
    return rows


def computers(sdk, work, run):
    """Two computers simulated on this one: half of the cores for the main program, the other half for ppokit-worker. The same
    training, then the same search of settings, alone and shared. The two halves talk through this machine, faster than a real network."""
    cores = sorted(os.sched_getaffinity(0))
    half = len(cores) // 2
    if not (sdk / "bin/ppokit-worker").exists() or half < 1:
        return None
    home = work / "computers"
    helper = home / "helper"
    helper.mkdir(parents=True)
    # Ports and folders of its own, on this machine only. The games in Python open no window.
    environment = dict(os.environ, PPOKIT_COMPUTERS_LOOPBACK="23456", PPOKIT_COMPUTERS_DIR=str(home / "main"),
                       PPOSTUDIO_PYTHON=sys.executable, SDL_VIDEODRIVER="dummy", SDL_AUDIODRIVER="dummy")

    def on(some, *command):
        return ["taskset", "-c", ",".join(map(str, some)), *map(str, command)]

    def timed(folder, *command):
        start = time.monotonic()
        told = call(on(cores[:half], run, *command, "--project", "."), folder, env=environment)
        seconds = time.monotonic() - start
        if "--computers" in command and "PC-2 helps" not in told:
            raise RuntimeError(f"the other computer did not help\n{told[-3000:]}")
        return seconds

    def policy(folder):
        # The first line of a model holds its date.
        return (folder / "checkpoints/policy.ppokit").read_bytes().split(b"\n", 1)[1]

    apex = project("apex", sdk, work / "shared-training")
    shutil.rmtree(apex / "eval")
    settings = json.loads((apex / "training.json").read_text(encoding="utf-8"))
    (apex / "training.json").write_text(json.dumps({**settings, "random": "per_environment"}), encoding="utf-8")
    booster = project("booster", sdk, work / "shared-search")
    jobs = {"train": (apex, "train", "--updates", 10, "--fresh"), "tune": (booster, "tune", "--budget-updates", 90, "--parallel", half)}
    rows = {}
    with open(home / "helper.log", "wb") as log:
        worker = subprocess.Popen(on(cores[half:2 * half], sdk / "bin/ppokit-worker", "--no-window", "--allow-project", "always", "--name", "PC-2",
                                     "--threads", half, "--config", helper), env=environment, stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        try:
            state = helper / "worker.json"
            for _ in range(100):
                if state.exists() and state.stat().st_size:
                    break
                time.sleep(0.1)
            call([run, "computers", "add", json.loads(state.read_text(encoding="utf-8"))["code"]], home, env=environment)
            for name, (folder, *command) in jobs.items():
                alone, shared, models = [], [], set()
                for _ in range(3):
                    for seconds, option in ((alone, []), (shared, ["--computers"])):
                        seconds.append(timed(folder, *command, *option))
                        if name == "train":
                            models.add(policy(folder))
                if len(models) > 1:
                    raise RuntimeError("the shared training gave another agent")
                rows[name] = {"alone": round(statistics.median(alone), 1), "shared": round(statistics.median(shared), 1)}
                print(name, rows[name], flush=True)
        finally:
            worker.terminate()
            worker.wait()
    return {"cores": half, **rows}


def processor():
    for line in pathlib.Path("/proc/cpuinfo").read_text(encoding="utf-8").splitlines():
        if line.startswith("model name"):
            return line.split(":", 1)[1].strip()
    return platform.machine()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--sdk", required=True, type=pathlib.Path, help="the folder of PPOStudio, with bin/ in it")
    parser.add_argument("--out", required=True, type=pathlib.Path, help="the results, in JSON")
    # The number of updates of each example is the one of its film on the website.
    lengths = {name: row["updates"] for name, row in json.loads((ROOT / "site/models.json").read_text(encoding="utf-8")).items()}
    lengths.update(conveyor=60, tanks=100)
    parser.add_argument("--examples", nargs="+", choices=lengths, default=list(lengths), metavar="NAME")
    parser.add_argument("--repeat", type=int, default=3, help="trainings of each example")
    parser.add_argument("--only-computers", action="store_true", help="two simulated computers only: a trial of this measure")
    parser.add_argument("--run", default="", help="the address of the run that measures")
    options = parser.parse_args()
    sdk = options.sdk.resolve(strict=True)
    run = sdk / "bin/ppokit-run"
    published = sdk / "VERSION"
    result = {"schema": "ppostudio.speed/1", "version": published.read_text(encoding="utf-8").strip() if published.exists() else None,
              "run": options.run, "processor": processor(), "cores": os.cpu_count(), "examples": {}}
    with tempfile.TemporaryDirectory() as temporary:
        work = pathlib.Path(temporary)
        if options.only_computers:
            print(json.dumps(computers(sdk, work, run)))
            return
        for name in options.examples:
            folder = project(name, sdk, work)
            # Conveyor and Tanks take minutes, not seconds: once is enough.
            runs = [train(name, folder, lengths[name], run) for _ in range(1 if name in ("conveyor", "tanks") else options.repeat)]
            seconds = statistics.median(seconds for seconds, _ in runs)
            result["examples"][name] = {"updates": lengths[name], "steps": runs[0][1], "seconds": round(seconds, 2),
                                        "runs": [round(seconds, 2) for seconds, _ in runs], **decision(folder, run)}
            print(name, result["examples"][name], flush=True)
        result["slow"] = slow(sdk, work, run)
        shared = computers(sdk, work, run)
        if shared:
            result["computers"] = shared
    text = json.dumps(result, indent=1) + "\n"
    options.out.write_text(text, encoding="utf-8")
    # In the log too: the file of a pull request is kept a few weeks only.
    print(text)


if __name__ == "__main__":
    main()
