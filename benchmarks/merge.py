#!/usr/bin/env python3
"""One file for the website, from the results of each game.

  python benchmarks/merge.py FOLDER site/benchmarks.json --run ADDRESS_OF_THE_RUN
"""

import argparse
import json
import pathlib

import run


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", type=pathlib.Path)
    parser.add_argument("out", type=pathlib.Path)
    parser.add_argument("--run", required=True)
    parser.add_argument("--seeds", type=int, default=10, help="agents that each game must have")
    options = parser.parse_args()
    results = [json.loads(path.read_text(encoding="utf-8")) for path in sorted(options.folder.glob("*.json"))]
    versions = {result["version"] for result in results}
    if len(versions) != 1 or None in versions:
        raise SystemExit(f"one published version expected, not {versions}")
    version = versions.pop()
    wanted = {name: game for name, game in run.load_games().items() if run.playable(game, version)}
    # The long games come in parts, a few seeds each.
    parts = {}
    for result in results:
        for row in result["games"]:
            parts.setdefault(row["game"], []).append(row)
    found = {}
    for name, rows in parts.items():
        runs = sorted((one for row in rows for one in row["runs"]), key=lambda one: one["seed"])
        if [one["seed"] for one in runs] != sorted({one["seed"] for one in runs}):
            raise SystemExit(f"{name}: the same seed twice")
        # A machine that was stopped leaves a hole: a mean of six trainings must not pass for one of ten.
        if len(runs) != options.seeds:
            raise SystemExit(f"{name}: {len(runs)} trainings instead of {options.seeds}")
        found[name] = rows[0] if len(rows) == 1 else run.summarise(name, wanted[name], runs)
    if set(found) != set(wanted):
        raise SystemExit(f"these games are missing or unknown: {sorted(set(found) ^ set(wanted))}")
    libraries = {name: version for result in results for name, version in result["libraries"].items()}
    document = {"schema": "ppostudio.benchmark/1", "version": version, "run": options.run, "libraries": libraries,
                "games": [found[name] for name in wanted]}
    options.out.write_text(json.dumps(document, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
