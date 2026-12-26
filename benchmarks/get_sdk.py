#!/usr/bin/env python3
"""Downloads the SDK that the website offers for Linux, checks its digest and unpacks it.

  python benchmarks/get_sdk.py FOLDER
"""

import hashlib
import io
import json
import pathlib
import shutil
import sys
import tarfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
RELEASES = "https://github.com/benoitfragit/ppostudio-production/releases/download"


def main():
    target = pathlib.Path(sys.argv[1])
    if target.exists():
        raise SystemExit(f"{target} already exists")
    catalog = json.loads((ROOT / "site/releases.json").read_text(encoding="utf-8"))["packages"]
    wanted = {"product": "sdk", "os": "linux", "arch": "x64", "config": "release"}
    package = next(one for one in catalog if wanted.items() <= one.items())
    with urllib.request.urlopen(f"{RELEASES}/v{package['version']}/{package['file']}", timeout=300) as answer:
        content = answer.read()
    if hashlib.sha256(content).hexdigest() != package["sha256"]:
        raise SystemExit(f"{package['file']} is not the file of the catalog")
    work = target.with_name(target.name + ".part")
    with tarfile.open(fileobj=io.BytesIO(content)) as archive:
        archive.extractall(work, filter="data")
    (work / package["file"].removesuffix(".tar.gz")).rename(target)
    shutil.rmtree(work)
    (target / "VERSION").write_text(package["version"] + "\n", encoding="utf-8")
    print(f"PPOStudio {package['version']}")


if __name__ == "__main__":
    main()
