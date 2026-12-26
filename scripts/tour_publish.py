"""Copies what a build folder holds into the app: the pieces of every tile, and the list of the tiles.

    TOUR_TILES=work/tiles python scripts/tour_pieces.py
    python scripts/tour_publish.py work/tiles

A whole tile weighs five times as much as its pieces, and only browsers that cannot draw away from the screen read it. So a whole
file goes in only where the app has it already; the others are marked "light" in tiles.json, and tour-tiles.js leaves them out there.
"""

from __future__ import annotations

import filecmp
import json
import shutil
import sys
from pathlib import Path

import brotli

import tour_dongs

APP = Path(__file__).resolve().parents[1] / "web_mobile/assets/tour/t"


def main() -> None:
    work = Path(sys.argv[1])
    size = fresh = 0
    for kind in "nmfc":
        (APP / kind).mkdir(parents=True, exist_ok=True)
        for old in APP.glob(f"{kind}/*.br"):
            if not (work / kind / old.name).exists():
                old.unlink()
    for file in [*(f for kind in "nmfc" for f in sorted((work / kind).glob("*.br"))), work / "pieces.json.br", *work.glob("*.part.json"), *(work / f.name for f in APP.glob("*_*.json.br"))]:
        goal = APP / file.relative_to(work)
        size += file.stat().st_size
        if not goal.exists() or not filecmp.cmp(file, goal, shallow=False):
            shutil.copyfile(file, goal)
            fresh += 1
    whole = json.loads((work / "tiles.json").read_text(encoding="utf-8"))
    cut = json.loads(brotli.decompress((work / "pieces.json.br").read_bytes()))["starts"]
    whole = {"pieces": 1, **whole, "tiles": {name: row for name, row in whole["tiles"].items() if name in cut}}  # one that was built since waits for its pieces
    for name, row in whole["tiles"].items():
        row.pop("light", None)
        if not (APP / f"{name}.json.br").exists():
            row["light"] = 1
    tour_dongs.rename(whole["tiles"], tour_dongs.read())
    (APP / "tiles.json").write_text(json.dumps(whole, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(whole["tiles"]), "tiles,", fresh, "files changed,", size // 2**20, "MB in all")


if __name__ == "__main__":
    main()
