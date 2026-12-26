"""Which 동 every spot of Seoul lies in, for the name on the screen of the 3D 임장, from the state's GIS건물통합정보 (국토교통부, CC BY): it tells the 법정동 of every building.

    python scripts/tour_dongs.py <AL_D010_11_….zip>        writes tour/dongs.json.br and puts the names in tiles.json right; without the file only the latter

A spot without a building takes the 동 of the nearest one. The map (OpenStreetMap) has only the 행정동 as outlines, and the signs of the 법정동 as points;
the nearest point is often that of the 동 next door."""

from __future__ import annotations

import base64
import functools
import itertools
import json
import math
import sys
import tempfile
import zipfile
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
TILES = HERE.parent / "web_mobile/assets/tour/t"
FILE = TILES.parent / "dongs.json.br"
LAT, LNG, KY = 37.50632, 126.99402, 110990
KX = 111320 * math.cos(math.radians(LAT))  # tour-tiles.js has the same frame
CELL, STEP = 25, 800


def buildings(file: Path):
    """The middle of every building in metres from tile 0,0, and its 구 and 동."""
    import numpy as np
    import shapefile
    from pyproj import Transformer

    spots, names = [], []
    with tempfile.TemporaryDirectory() as folder, zipfile.ZipFile(file) as pack:
        pack.extractall(folder)
        with shapefile.Reader(str(next(Path(folder).glob("*.shp")).with_suffix("")), encoding="cp949", encodingErrors="replace") as table:
            for shape, (name,) in zip(table.iterShapes(), table.iterRecords(fields=("A4",))):
                if shape.points and name.startswith("서울특별시 "):
                    spots.append(((shape.bbox[0] + shape.bbox[2]) / 2, (shape.bbox[1] + shape.bbox[3]) / 2))
                    names.append(name.split(" ", 1)[1].strip())
    lng, lat = Transformer.from_crs(5186, 4326, always_xy=True).transform(*np.array(spots).T)
    return np.column_stack([(lng - LNG) * KX, (lat - LAT) * KY]), names


def grid(at, names: list[str]) -> dict:
    import numpy as np
    import shapely
    from shapely.geometry import Polygon
    from shapely.ops import unary_union

    seoul = unary_union([Polygon([((lng - LNG) * KX, (lat - LAT) * KY) for lng, lat in ring]).buffer(0) for rings in json.loads((HERE / "districts.json").read_text(encoding="utf-8")).values() for ring in rings]).buffer(120)
    x0, y0, x1, y1 = (int(np.floor(v / CELL)) * CELL for v in seoul.bounds)
    wide, high = (x1 - x0) // CELL + 1, (y1 - y0) // CELL + 1
    xs, ys = np.meshgrid(x0 + (np.arange(wide) + 0.5) * CELL, y0 + (np.arange(high) + 0.5) * CELL)
    known = sorted(set(names))
    code = np.array([known.index(n) + 1 for n in names]) if len(known) < 40 else np.vectorize({n: i + 1 for i, n in enumerate(known)}.get)(np.array(names))
    shapely.prepare(seoul)
    within = shapely.contains_xy(seoul, xs.ravel(), ys.ravel())
    out = np.zeros(wide * high, int)
    out[within] = code[shapely.STRtree(shapely.points(at)).nearest(shapely.points(xs.ravel()[within], ys.ravel()[within]))]
    out = out.reshape(high, wide)
    for _ in range(2):  # a lone building with the number of another 동 does not make an island
        pad = np.pad(out, 1, mode="edge")
        around = np.stack([pad[1 + v : high + 1 + v, 1 + u : wide + 1 + u] for u in (-1, 0, 1) for v in (-1, 0, 1)])
        best, most = out.copy(), (around == out).sum(0)
        for layer in around:
            many = (around == layer).sum(0)
            better = (many > most) & (many > 5) & (out > 0) & (layer > 0)
            best[better], most[better] = layer[better], many[better]
        out = best
    return {"cell": CELL, "at": [x0, y0], "wide": wide, "high": high, "names": known, "cells": out.ravel().tolist()}


def packed(found: dict) -> bytes:
    """Runs along the rows: how long, and which 동; the two bytes of every number apart, as tour_fold.py has them."""
    import brotli

    runs = [(min(65535, n - a), which) for which, same in itertools.groupby(found["cells"]) for n in [len(list(same))] for a in range(0, n, 65535)]
    planes = [base64.b64encode(bytes(v & 255 for v in list_) + bytes(v >> 8 for v in list_)).decode() for list_ in zip(*runs)]
    return brotli.compress(json.dumps({**{k: found[k] for k in ("cell", "at", "wide", "high", "names")}, "runs": planes}, ensure_ascii=False, separators=(",", ":")).encode(), quality=11)


@functools.lru_cache(1)
def read() -> dict:
    """The other way round. tour-tiles.js does the same."""
    import brotli

    found = json.loads(brotli.decompress(FILE.read_bytes()))
    longs, which = ([a | b << 8 for a, b in zip(raw[: len(raw) // 2], raw[len(raw) // 2 :])] for raw in map(base64.b64decode, found.pop("runs")))
    return {**found, "cells": [w for n, w in zip(longs, which) for w in itertools.repeat(w, n)]}


def name_at(found: dict, x: float, y: float) -> str:
    i, j = int((x - found["at"][0]) // CELL), int((y - found["at"][1]) // CELL)
    code = found["cells"][j * found["wide"] + i] if 0 <= i < found["wide"] and 0 <= j < found["high"] else 0
    return found["names"][code - 1] if code else ""


def tile_name(found: dict, i: int, j: int, gu: str) -> str:
    """The 동 of the 구 that has most of the tile."""
    many = Counter(name_at(found, i * STEP + u, j * STEP + v) for u in range(-388, 400, CELL) for v in range(-388, 400, CELL))
    return next((n for n, _ in many.most_common() if n.startswith(gu + " ")), "")


def rename(rows: dict[str, dict], found: dict) -> list[tuple[str, str, str]]:
    """Puts the names of the tiles right. Gives what was wrong: tile, old name, new name."""
    wrong = []
    for key, row in rows.items():
        name = tile_name(found, *map(int, key.split("_")), row["dong"].split(" ")[0])
        if name and name != row["dong"]:
            wrong.append((key, row["dong"], name))
            row.update(name=name.split(" ")[-1], dong=name)
    return wrong


def main() -> None:
    if len(sys.argv) > 1:
        at, names = buildings(Path(sys.argv[1]))
        found = grid(at, names)
        FILE.write_bytes(packed(found))
        read.cache_clear()
        some = [name_at(found, *p) == n for p, n in zip(at[::7], names[::7])]
        right = sum(some) / len(some)
        print(f"{len(names)} buildings, {len(found['names'])} 동, {right:.2%} of the buildings read their own 동, {FILE.stat().st_size} bytes")
    file = TILES / "tiles.json"
    whole = json.loads(file.read_text(encoding="utf-8"))
    wrong = rename(whole["tiles"], read())
    file.write_text(json.dumps(whole, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(whole['tiles'])} tiles, {len(wrong)} had another name", wrong[:12])


if __name__ == "__main__":
    main()
