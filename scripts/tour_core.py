"""Grounds that were made by hand, for the walk without loading screens.

    python scripts/tour_core.py work/tiles 107613=garden.json

A complex gets the detail of 아크로리버파크 in four steps, and no district is built again for it:
1. a row in GROUNDS: the model it was made in, where that stands, the tiles its grounds reach into, and the styles of its houses
   (a module like tour-acro.js, listed in STYLES of tour-core.js);
2. this script, which writes c/<id>.json.br from the model and from garden.json, what the browser planted there (plots, trees, pines, spots);
3. tour_pieces.py --only <those tiles>, which cuts their near pieces again with graft(): out go the plain houses and trees on the plots;
4. its plots in PLOTS of tour-core.js, in whole metres, so that the plain houses of the far blocks go too when its towers stand.
tour-core.js puts up the gardens when one of those pieces is wanted, and takes them down after the last one. The towers stand as far as the city is drawn.
Metres in a file count from `at`, which counts from the middle of tile 0,0.
"""

from __future__ import annotations

import base64
import json
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from shapely.geometry import Point, Polygon

import tour_pieces as cut
from tour_fold import bare, steps

APP = Path(__file__).resolve().parents[1] / "web_mobile/assets/tour"
STEP = 800
MALL = "old"  # tour-old.js


@dataclass(frozen=True)
class Grounds:
    model: str  # in web_mobile/assets/tour
    tiles: tuple[str, ...]  # that the plots reach into, the one with its middle first
    styles: tuple[str, ...]  # in tour-core.js: that of the blocks first, then those of the estates
    estates: tuple[str, ...] = ()  # neighbours with a style of their own, as the map names them
    at: tuple[int, int] = (0, 0)  # the middle of the model, metres from that of tile 0,0
    tunnels: tuple[str, ...] = ()
    bridges: tuple[str, ...] = ()  # with the fountain on it


GROUNDS = {  # by the number of the complex on 네이버부동산
    "107613": Grounds("107613.json", ("0_0", "1_0"), ("acro", "pentas", "one"), ("래미안원펜타스", "래미안원베일리"), tunnels=("반포안내센터 나들목",), bridges=("반포대교",)),
}


def ring(flat: list[int]) -> Polygon:
    return Polygon(cut.out_of(flat, 10)).buffer(0)


def ground_of(folder: Path, own: Grounds) -> dict:
    """Heights around the grounds, 8 m apart, each from the tile it is in."""
    side, size, grounds = 160, 8, {tuple(map(int, name.split("_"))): cut.Ground(cut.load(folder, name)) for name in own.tiles}
    x, y = (v.ravel() for v in np.meshgrid((np.arange(side + 1) - side / 2) * size, (np.arange(side + 1) - side / 2) * size))
    x, y = x + own.at[0], y + own.at[1]
    away = np.array([np.maximum(abs(x - i * STEP), abs(y - j * STEP)) for i, j in grounds])
    high = np.choose(away.argmin(axis=0), [g.at(x - i * STEP, y - j * STEP) for (i, j), g in grounds.items()])
    return {"side": side, "sizes": [size], "units": [100], "heights": [cut.pack(np.round(high * 100).astype(np.int64))]}


def core(own: Grounds, garden: dict, folder: Path) -> dict:
    model = json.loads((APP / own.model).read_text(encoding="utf-8"))
    looks, names = model["looks"], dict(model["labels"])
    uses = {i: (use, look) for i, use, look in model["dress"]}
    look_of = lambda i: looks[uses[i][1] - 1] if i in uses and uses[i][1] else ("", "", "")
    rows = [i for i in range(len(model["around"])) if look_of(i)[0] in own.estates and i in names or look_of(i)[1] == MALL]
    number = {i: n for n, i in enumerate(rows)}
    keyed = lambda key: [[number[i], *rest] for i, *rest in model[key] if i in number]
    plots = [Polygon(p) for p in garden["plots"]]
    spots = np.array(sorted(garden["spots"], key=lambda s: (s[0] // 1600, s[1] // 1600, s[4], s[0])))  # 16 m squares, as tour-shrub.js keeps them
    return {
        **{k: model[k] for k in ("name", "floor", "bay", "view", "step", "blocks", "cells", "looks", "names", "spots", "sights", "start", "fountain", "listed")},
        "at": own.at, "styles": own.styles,
        "around": [[*model["around"][i], i][:5] for i in rows], "dress": keyed("dress"), "labels": keyed("labels"), "entries": keyed("entries"), "shops": keyed("shops"),
        "malls": [number[i] for i in rows if look_of(i)[1] == MALL],
        "ground": ground_of(folder, own),
        "zones": [[z for z in model["zones"][0] if any(p.intersects(ring(z[2][0][0]).representative_point()) for p in plots)], []],
        "tunnels": [t for t in model["tunnels"] if t["name"] in own.tunnels], "bridges": [b for b in model["bridges"] if b["name"] in own.bridges], "water": model["water"],
        "plots": garden["plots"], "trees": garden["trees"], "pines": garden["pines"],
        "beds": [steps(spots[:, 0] // 2), steps(spots[:, 1] // 2), *(bare(spots[:, k]) for k in (2, 3, 4, 5, 9))],  # x, y in 2 cm, wide, tall in cm, shade, turn, rim
    }


def graft(model: dict, key: str, made: dict, i: int, j: int) -> dict:
    """The tile i, j with the grounds in it: what stands on them comes from the model made by hand. A tile can hold several, one after another."""
    ox, oy = i * STEP - made["at"][0], j * STEP - made["at"][1]
    plots = [Polygon([(x - ox, y - oy) for x, y in p]) for p in made["plots"]]
    move = lambda flat: [flat[0] - round(ox * 10), flat[1] - round(oy * 10), *flat[2:]]
    own = [ring(move(row[0])) for row in made["around"]] + [ring(move(w["ring"])) for b in made["blocks"] for w in b["wings"]]
    old, gone = [], set(model.get("skip", ()))
    for i, row in enumerate(model["around"]):
        x, y = cut.out_of(row[0], 10).mean(axis=0)
        if abs(x) > 1200 or abs(y) > 1200:
            continue
        shape = ring(row[0])
        if i not in gone and shape.area and sum(shape.intersection(o).area for o in own if o.intersects(shape)) > shape.area * 0.4:
            old.append(i)
    keep = [i for i in range(len(model["around"])) if i not in set(old)]
    order = model.get("order") or list(range(len(model["around"])))  # which row of the tile as it was built
    number, first = {i: n for n, i in enumerate(keep)}, len(keep)
    rows = lambda part: [[number[i], *rest] for i, *rest in model[part] if i in number] + [[first + i, *rest] for i, *rest in made[part]]
    trees = np.frombuffer(base64.b64decode(model["trees"]), dtype="<i2").reshape(-1, 3)
    bare_ = [not any(p.contains(Point(x / 10, y / 10)) for p in plots) for x, y, _ in trees]
    shift = lambda list_: [[x - round(ox * 10), y - round(oy * 10), tall] for x, y, tall in list_]
    here = [t for t in shift(made["trees"]) if max(abs(t[0]), abs(t[1])) < 30000]
    return {
        **model, "around": [model["around"][i] for i in keep] + [[move(row[0]), *row[1:]] for row in made["around"]],
        **{part: rows(part) for part in ("dress", "labels", "shops")}, "skip": [*(number[i] for i in model.get("skip", ())), *(first + i for i in range(len(made["around"])))],
        "plots": {**model.get("plots", {}), key: plots}, "own": {**model.get("own", {}), key: [order[i] for i in old]}, "order": [*(order[i] for i in keep), *([None] * len(made["around"]))], "trees": cut.pack(np.array([*trees[bare_].tolist(), *here])), "pines": [*model.get("pines", ()), *(t for t in shift(made["pines"]) if max(abs(t[0]), abs(t[1])) < 30000)],
        "blocks": [*model.get("blocks", ()), *({**b, "door": [round(b["door"][0] - ox, 2), round(b["door"][1] - oy, 2), *b["door"][2:]], **{k: [{**w, "ring": move(w["ring"])} for w in b[k]] for k in ("wings", "crown")}} for b in made["blocks"])],
    }


def held(folder: Path) -> dict[str, dict]:
    """The grounds that were written into a build folder."""
    import brotli

    return {file.name.split(".")[0]: json.loads(brotli.decompress(file.read_bytes())) for file in sorted((folder / "c").glob("*.json.br"))}


def main() -> None:
    folder = Path(sys.argv[1])
    (folder / "c").mkdir(exist_ok=True)
    for key, garden in (a.split("=", 1) for a in sys.argv[2:]):
        size = cut.save(folder / "c" / f"{key}.json.br", core(GROUNDS[key], json.loads(Path(garden).read_text(encoding="utf-8")), folder))
        print(key, size // 1024, "KB")


if __name__ == "__main__":
    main()
