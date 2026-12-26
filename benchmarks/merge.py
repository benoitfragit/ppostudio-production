#!/usr/bin/env python3
"""One file for the website, from the results of each game.

  python benchmarks/merge.py FOLDER site/benchmarks.json --run ADDRESS_OF_THE_RUN
"""

import argparse
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("folder", type=pathlib.Path)
    parser.add_argument("out", type=pathlib.Path)
    parser.add_argument("--run", required=True)
    options = parser.parse_args()
    results = [json.loads(path.read_text(encoding="utf-8")) for path in sorted(options.folder.glob("*.json"))]
    found = {row["game"]: row for result in results for row in result["games"]}
    wanted = json.loads((HERE / "references.json").read_text(encoding="utf-8"))["games"]
    if set(found) != set(wanted):
        raise SystemExit(f"these games are missing or unknown: {sorted(set(found) ^ set(wanted))}")
    versions = {result["version"] for result in results}
    if len(versions) != 1 or None in versions:
        raise SystemExit(f"one published version expected, not {versions}")
    libraries = {name: version for result in results for name, version in result["libraries"].items()}
    document = {"schema": "ppostudio.benchmark/1", "version": versions.pop(), "run": options.run, "libraries": libraries,
                "games": [found[name] for name in wanted]}
    options.out.write_text(json.dumps(document, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
