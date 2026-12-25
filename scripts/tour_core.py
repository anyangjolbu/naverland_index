"""The grounds that were made by hand (아크로리버파크, 원펜타스, 원베일리) for the walk without loading screens.

    python scripts/tour_core.py garden.json work/tiles

Writes core.json.br from web_mobile/assets/tour/107613.json, the model that was made by hand, and from garden.json, what the browser
planted there (plots, trees, pines, spots, keep). The near pieces of the tiles in TILES are cut by tour_pieces.py from the tiles that
build_region.py makes everywhere, with these grounds put in by graft(); tour-core.js puts up the houses and the gardens on them.
Metres and indices are those of tile 0,0.
"""

from __future__ import annotations

import base64
import json
import sys
from pathlib import Path

import numpy as np
from shapely.geometry import Point, Polygon

import tour_pieces as cut
from tour_fold import bare, steps

MODEL = Path(__file__).resolve().parents[1] / "web_mobile/assets/tour/107613.json"
TILES = {"0_0": (0, 0), "1_0": (800, 0)}
ESTATES = ("래미안원펜타스", "래미안원베일리")  # tour-pentas.js, tour-one.js
MALL = "old"  # tour-old.js
GATE = "반포안내센터 나들목"


def ring(flat: list[int]) -> Polygon:
    return Polygon(cut.out_of(flat, 10)).buffer(0)


def ground_of(folder: Path) -> dict:
    """Heights of the grounds, 8 m apart: from tile 0,0, and east of it from the next one."""
    side, size, grounds = 160, 8, {name: cut.Ground(cut.load(folder, name)) for name in TILES}
    x, y = (v.ravel() for v in np.meshgrid((np.arange(side + 1) - side / 2) * size, (np.arange(side + 1) - side / 2) * size))
    high = np.where(x <= 400, grounds["0_0"].at(x, y), grounds["1_0"].at(x - 800, y))
    return {"side": side, "sizes": [size], "units": [100], "heights": [cut.pack(np.round(high * 100).astype(np.int64))]}


def core(garden: dict, folder: Path) -> dict:
    model = json.loads(MODEL.read_text(encoding="utf-8"))
    looks, names = model["looks"], dict(model["labels"])
    uses = {i: (use, look) for i, use, look in model["dress"]}
    look_of = lambda i: looks[uses[i][1] - 1] if i in uses and uses[i][1] else ("", "", "")
    rows = [i for i in range(len(model["around"])) if look_of(i)[0] in ESTATES and i in names or look_of(i)[1] == MALL]
    number = {i: n for n, i in enumerate(rows)}
    keyed = lambda key: [[number[i], *rest] for i, *rest in model[key] if i in number]
    plots = [Polygon(p) for p in garden["plots"]]
    spots = np.array(sorted(garden["spots"], key=lambda s: (s[0] // 1600, s[1] // 1600, s[4], s[0])))  # 16 m squares, as tour-shrub.js keeps them
    return {
        **{k: model[k] for k in ("name", "floor", "bay", "view", "step", "blocks", "cells", "looks", "names", "spots", "sights", "start", "fountain", "listed")},
        "around": [[*model["around"][i], i][:5] for i in rows], "dress": keyed("dress"), "labels": keyed("labels"), "entries": keyed("entries"), "shops": keyed("shops"),
        "malls": [number[i] for i in rows if look_of(i)[1] == MALL],
        "ground": ground_of(folder),
        "zones": [[z for z in model["zones"][0] if any(p.intersects(ring(z[2][0][0]).representative_point()) for p in plots)], []],
        "tunnels": [t for t in model["tunnels"] if t["name"] == GATE], "bridges": [b for b in model["bridges"] if b["name"] == "반포대교"], "water": model["water"],
        "plots": garden["plots"], "trees": garden["trees"], "pines": garden["pines"],
        "beds": [steps(spots[:, 0] // 2), steps(spots[:, 1] // 2), *(bare(spots[:, k]) for k in (2, 3, 4, 5, 9))],  # x, y in 2 cm, wide, tall in cm, shade, turn, rim
    }


def graft(model: dict, made: dict, ox: float, oy: float) -> dict:
    """A tile whose middle is ox, oy with the grounds in it: what stands on them comes from the model made by hand."""
    plots = [Polygon([(x - ox, y - oy) for x, y in p]) for p in made["plots"]]
    move = lambda flat: [flat[0] - round(ox * 10), flat[1] - round(oy * 10), *flat[2:]]
    own = [ring(move(row[0])) for row in made["around"]] + [ring(move(w["ring"])) for b in made["blocks"] for w in b["wings"]]
    old = []
    for i, row in enumerate(model["around"]):
        x, y = cut.out_of(row[0], 10).mean(axis=0)
        if abs(x) > 1200 or abs(y) > 1200:
            continue
        shape = ring(row[0])
        if shape.area and sum(shape.intersection(o).area for o in own if o.intersects(shape)) > shape.area * 0.4:
            old.append(i)
    keep = [i for i in range(len(model["around"])) if i not in set(old)]
    number, first = {i: n for n, i in enumerate(keep)}, len(keep)
    rows = lambda key: [[number[i], *rest] for i, *rest in model[key] if i in number] + [[first + i, *rest] for i, *rest in made[key]]
    trees = np.frombuffer(base64.b64decode(model["trees"]), dtype="<i2").reshape(-1, 3)
    bare_ = [not any(p.contains(Point(x / 10, y / 10)) for p in plots) for x, y, _ in trees]
    shift = lambda list_: [[x - round(ox * 10), y - round(oy * 10), tall] for x, y, tall in list_]
    here = [t for t in shift(made["trees"]) if max(abs(t[0]), abs(t[1])) < 30000]
    return {
        **model, "start": made["start"], "around": [model["around"][i] for i in keep] + [[move(row[0]), *row[1:]] for row in made["around"]],
        **{key: rows(key) for key in ("dress", "labels", "shops")}, "skip": [first + i for i in range(len(made["around"]))],
        "old": old, "trees": cut.pack(np.array([*trees[bare_].tolist(), *here])), "pines": [t for t in shift(made["pines"]) if max(abs(t[0]), abs(t[1])) < 30000],
        "blocks": [{**b, "door": [round(b["door"][0] - ox, 2), round(b["door"][1] - oy, 2), *b["door"][2:]], **{k: [{**w, "ring": move(w["ring"])} for w in b[k]] for k in ("wings", "crown")}} for b in made["blocks"]],
    }


def main() -> None:
    folder = Path(sys.argv[2])
    size = cut.save(folder / "core.json.br", core(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")), folder))
    print(size // 1024, "KB")


if __name__ == "__main__":
    main()
