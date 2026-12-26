"""Cuts the model of a tile into the pieces the 3D walk loads on the way: near ones of 400 m, the tile as it looks from
some hundred metres (mid), and what can be seen of it from kilometres away (far), sixteen tiles in one file.

A near piece has what stands in its square, once: a building belongs to the piece its middle lies in, lines and areas end at the edge.
Only what the ground is painted from reaches MARGIN over it, so that curbs and shade go on without a seam.
Everything is in the units of build_tour.py, counted from the middle of the piece.

    python scripts/tour_pieces.py [--jobs 4] [--only 1,-1 2,0]

reads the tiles that build_region.py wrote (TOUR_TILES or web_mobile/assets/tour/t) and writes n/, m/ and f/ beside them.
Where a neighbouring tile is not built yet, its mid and far parts come from the nearest tile that is, which sees that far.
"""

from __future__ import annotations

import argparse
import base64
import json
import math
import os
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import shapely
from shapely import STRtree, make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import substring, unary_union

from tour_fold import bare, curve, steps, unfold

SIDE, MARGIN = 400, 40
BRINK = 20  # how far over its edge a piece knows the elevated roads of the next, which its own railings must not cross
CURB = 0.12  # metres that the asphalt lies below the ground
CELL = 8  # metres between two heights of a near piece
MID_CELL, FAR_CELL = 32, 80
BLOCK = 4  # tiles along the side of a far piece
BIG, TALL = 700, 24  # square metres and metres: the buildings that make a skyline
STREETS = ("motorway", "trunk", "primary", "secondary", "tertiary", "motorway_link", "trunk_link", "primary_link")


def out_of(flat: list[int], unit: float) -> np.ndarray:
    return np.cumsum(np.asarray(flat, dtype=np.int64).reshape(-1, 2), axis=0) / unit


def into(points, unit: float) -> list[int]:
    p = np.round(np.asarray(points, dtype=float)[:, :2] * unit).astype(np.int64)
    return np.diff(p, axis=0, prepend=0).ravel().tolist()


def parts(shape, kind: str) -> list:
    if shape.is_empty:
        return []
    return [shape] if shape.geom_type == kind else [p for g in getattr(shape, "geoms", ()) for p in parts(g, kind)]


KNOWN = 1000  # looks from here on are numbers of names in "homes"


def dwellings(model: dict, i: int, j: int, step: int, path: Path) -> dict[int, tuple]:
    """The apartment buildings of tile i, j that tour_homes.py knows: their complex and year, floors and number."""
    if not path.exists():
        return {}
    if path not in _homes:
        found = json.loads(path.read_text(encoding="utf-8"))
        _homes[path] = found["names"], found["blocks"], np.array([b[:2] for b in found["blocks"]])
    names, blocks, at = _homes[path]
    here = np.flatnonzero(np.abs(at - [i * step, j * step]).max(axis=1) < 7000)
    tree, out = STRtree(shapely.points(at[here] - [i * step, j * step])), {}
    for k, (flat, height, style, *_) in enumerate(model["around"]):
        if style not in (0, 1, 2):
            continue
        ring = Polygon(out_of(flat, 10))
        x0, y0, x1, y1 = ring.bounds
        middle = Point((x0 + x1) / 2, (y0 + y1) / 2)
        n = tree.nearest(middle)
        if tree.geometries[n].distance(middle) > (4 if style else 1.5):  # a building that was cut into pieces
            if not style:
                continue
            inside = tree.query(ring.buffer(3), "contains")
            if not len(inside):
                continue
            n = inside[0]
        _, _, floors, number, name = blocks[here[n]]
        out[k] = (*names[name], floors, number)
    return out


_homes: dict[Path, tuple] = {}
_yards: dict[Path, dict] = {}


def yards(model: dict, i: int, j: int, step: int, path: Path) -> dict[str, list]:
    """The gates and the garden corners that tour_yards.py found on tile i, j and round it, but for the estates made by hand."""
    if not path.exists():
        return {"gates": [], "spots": []}
    if path not in _yards:
        found, names = json.loads(path.read_text(encoding="utf-8")), json.loads((path.parent / "homes.json").read_text(encoding="utf-8"))["names"]
        _yards[path] = {"gates": [[x, y, turn, wide, *names[name], blocks] for x, y, turn, wide, name, blocks in found["gates"]], "spots": [[x, y, turn, what] for what, x, y, turn in found["spots"]]}
    made = [p.buffer(12) for plots in model.get("plots", {}).values() for p in plots]
    here = lambda rows: [[x - i * step, y - j * step, *rest] for x, y, *rest in rows if max(abs(x - i * step), abs(y - j * step)) < step]
    return {key: [r for r in here(rows) if not any(p.contains(Point(r[:2])) for p in made)] for key, rows in _yards[path].items()}


class Knife:
    """Cuts everything to one square round (cx, cy)."""

    def __init__(self, cx: float, cy: float, side: float):
        self.at = np.array([cx, cy])
        half = side / 2
        self.square = box(cx - half, cy - half, cx + half, cy + half)
        self.wide = box(cx - half - MARGIN, cy - half - MARGIN, cx + half + MARGIN, cy + half + MARGIN)
        self.half = half

    def has(self, x: float, y: float) -> bool:  # the west and south edges are its own, the others the neighbour's
        return -self.half <= x - self.at[0] < self.half and -self.half <= y - self.at[1] < self.half

    def spot(self, x: float, y: float) -> list[float]:
        return [round(x - self.at[0], 2), round(y - self.at[1], 2)]

    def rings(self, polygons: list, unit: float) -> list:
        out = []
        for polygon in polygons:
            outer, *holes = (out_of(ring, unit) for ring in polygon)
            if len(outer) < 3 or (outer.max(axis=0) < self.wide.bounds[:2]).any() or (outer.min(axis=0) > self.wide.bounds[2:]).any():
                continue
            shape = Polygon(outer, [h for h in holes if len(h) > 2])
            for p in parts((shape if shape.is_valid else make_valid(shape)).intersection(self.wide), "Polygon"):
                if p.area > 0.5:
                    out.append([into(np.array(r.coords[:-1]) - self.at, unit) for r in (p.exterior, *p.interiors)])
        return out

    def lines(self, flat: list[int], unit: float, wide: bool = False) -> list[tuple[float, list[int]]]:
        """The stretches inside, each with the metres from the start of the line."""
        points = out_of(flat, unit)
        if len(points) < 2:
            return []
        line, out = LineString(points), []
        if line.length < 0.05 or not line.intersects(self.wide if wide else self.square):
            return []
        x0, y0, x1, y1 = (self.wide if wide else self.square).bounds
        start = 0.0  # cut segment by segment: a line that crosses itself would come out of shapely in knots
        run: list = []
        first = 0.0
        for a, b in zip(points, points[1:]):
            long, d = math.dist(a, b), b - a
            t0, t1 = 0.0, 1.0
            for p, v, low, high in ((a[0], d[0], x0, x1), (a[1], d[1], y0, y1)):
                if abs(v) < 1e-12:
                    if not low <= p < high:
                        t0, t1 = 1.0, 0.0
                    continue
                lo, hi = sorted(((low - p) / v, (high - p) / v))
                t0, t1 = max(t0, lo), min(t1, hi)
            if t1 > t0:
                if not run or t0 > 0:
                    run and out.append((first, run))
                    run, first = [a + d * t0], float(start + long * t0)
                run.append(a + d * t1)
                if t1 < 1:
                    out.append((first, run))
                    run = []
            elif run:
                out.append((first, run))
                run = []
            start += float(long)
        run and out.append((first, run))
        return [(round(s, 2), into(np.array(r) - self.at, unit)) for s, r in out if sum(math.dist(p, q) for p, q in zip(r, r[1:])) > 0.3]


def heights(ground, cx: float, cy: float, side: float, cell: float, unit: float) -> list[int]:
    """Rows from the south, one more than there are cells, so two pieces share their edge."""
    v = np.linspace(-side / 2, side / 2, int(side / cell) + 1)
    x, y = np.meshgrid(cx + v, cy + v)
    return np.round(ground.at(x.ravel(), y.ravel()) * 100 / unit).astype(np.int64).tolist()


def finest(ground, cx: float, cy: float) -> int:
    """Steps to a metre in the heights of a piece. With a hundred a road is smooth, but they have to fit into two bytes."""
    return 100 if max(map(abs, heights(ground, cx, cy, SIDE, CELL, 100))) < 320 else 30


def pack(values) -> str:
    return base64.b64encode(np.asarray(values).astype("<i2").tobytes()).decode()


def near(model: dict, ground, cx: float, cy: float) -> dict:
    cut = Knife(cx, cy, SIDE)
    street = model["street"]
    middles = [np.array([(r := out_of(row[0], 10)).min(axis=0), r.max(axis=0)]).mean(axis=0) for row in model["around"]]
    mine = [i for i, m in enumerate(middles) if cut.has(*m) and i not in model.get("gone", ())]
    number = {i: n for n, i in enumerate(mine)}
    move = lambda flat, unit: [flat[0] - round(cx * unit), flat[1] - round(cy * unit), *flat[2:]]
    beside = []  # houses next door whose shade falls on this ground
    for i, row in enumerate(model["around"]):
        if i not in number and i not in model.get("gone", ()) and max(abs(middles[i] - cut.at)) < SIDE / 2 + MARGIN + 120 and Polygon(out_of(row[0], 10)).buffer(0).intersects(cut.wide):
            beside.append(move(row[0], 10))
    rows = lambda key: [[number[i], *rest] for i, *rest in model[key] if i in number]
    at_spot = lambda list_: [[*cut.spot(x, y), *rest] for x, y, *rest in list_ if cut.has(x, y)]
    along = lambda list_, unit: [part for flat in list_ for _, part in cut.lines(flat, unit)]
    trees = np.frombuffer(base64.b64decode(model["trees"]), dtype="<i2").reshape(-1, 3).astype(np.int64)
    trees = trees[(np.abs(trees[:, 0] - cx * 10 + 0.5) <= SIDE * 5) & (np.abs(trees[:, 1] - cy * 10 + 0.5) <= SIDE * 5)] - [round(cx * 10), round(cy * 10), 0]
    points = np.frombuffer(base64.b64decode(model["paths"][0]), dtype="<i2").reshape(-1, 2) / 10
    pairs = np.frombuffer(base64.b64decode(model["paths"][1]), dtype="<u2").reshape(-1, 2)
    ways = [p for a, b in pairs for _, p in cut.lines(into([points[a], points[b]], 10), 10)]
    blocks = []  # the houses that tour-core.js puts up
    for b in model.get("blocks", ()):
        at = np.concatenate([out_of(w["ring"], 10) for w in b["wings"]])
        if cut.has(*(at.min(axis=0) + at.max(axis=0)) / 2):
            blocks.append({**b, "door": [round(b["door"][0] - cx, 2), round(b["door"][1] - cy, 2), *b["door"][2:]], **{k: [{**w, "ring": move(w["ring"], 10)} for w in b[k]] for k in ("wings", "crown")}})
    square = box(cx - SIDE / 2, cy - SIDE / 2, cx + SIDE / 2, cy + SIDE / 2)
    grafted = {"cores": [key for key, plots in model["plots"].items() if any(square.intersects(p) for p in plots)], "blocks": blocks, "skip": [number[i] for i in model["skip"] if i in number], "pines": [[*cut.spot(x / 10, y / 10), tall / 10] for x, y, tall in model["pines"] if cut.has(x / 10, y / 10)]} if "skip" in model else {}
    decks, brink, reach = [], [], Knife(cx, cy, SIDE + 2 * BRINK)
    for kind, half, flat, high, *lanes_ in model.get("decks", ()):
        decks += _decks(cut, kind, half, flat, high, lanes_)
        if not kind:
            brink += _brink(cut, reach, half, flat, high, lanes_)
    tunnels = []  # what goes below others, as far as it runs in the square
    for t in model.get("tunnels", ()):
        lids = {"lids": [[half, move(flat, 10), high] for half, flat, high in t["lids"]]} if t.get("lids") else {}
        tunnels += [{**t, **lids, "line": part, "floor": [h / 100 for h in floor]} for part, floor in _deck(cut, t["line"], [h * 100 for h in t["floor"]])]
    flyovers = []  # whole, in the piece its middle lies in
    for f in street.get("flyovers", ()):
        at = out_of(f["line"], 100)
        if cut.has(*(at.min(axis=0) + at.max(axis=0)) / 2):
            high = ground.at(at[:, 0], at[:, 1]) + np.array(f["rise"]) / 100 - CURB
            flyovers.append({**f, "line": move(f["line"], 100), "high": np.round(high, 2).tolist()})
    names: dict[tuple, int] = {}
    homes = [[number[i], names.setdefault(tuple(known[:2]), len(names)), *known[2:]] for i, known in model.get("homes", {}).items() if i in number]
    return {
        **grafted, **({"homes": {"names": list(names), "blocks": homes}} if homes else {}),
        **{key: found for key, rows in model.get("yards", {}).items() if (found := at_spot(rows))},
        "around": [[move(model["around"][i][0], 10), *model["around"][i][1:]] for i in mine], "beside": beside,
        "dress": rows("dress"), "labels": rows("labels"), "shops": rows("shops"),
        "ground": {"side": SIDE // CELL, "size": CELL, "unit": (unit := finest(ground, cx, cy)), "heights": pack(heights(ground, cx, cy, SIDE, CELL, 100 / unit))},
        "pools": cut.rings(model.get("pools", []), 10), "water": cut.rings(model["water"], 10),
        "areas": [[kind, p] for kind, polygons in model["areas"] if (p := cut.rings(polygons, 10))],
        "roads": [[kind, wide, part, *more] for kind, wide, flat, *more in model["roads"] for _, part in cut.lines(flat, 10, True)],
        "decks": decks, **({"brink": brink} if brink else {}), **({"tunnels": tunnels} if tunnels else {}), "trees": pack(trees), "paths": ways,
        "exits": {ref: [*cut.spot(x, y), turn] for ref, (x, y, turn) in model["exits"].items() if cut.has(x, y)},
        "station": model["station"], "line": model["line"], "dong": model["dong"], "rails": along(model["rails"], 10),
        "footbridges": [[wide, move(flat, 10)] for wide, flat in model["footbridges"] if cut.has(*out_of(flat, 10).mean(axis=0))],
        "floats": [{**f, "ring": move(f["ring"], 10), "houses": [move(h, 10) for h in f["houses"]]} for f in model["floats"] if cut.has(*out_of(f["ring"], 10).mean(axis=0))],
        "names": [[name, *cut.spot(x, y), high] for name, x, y, high in model["names"] if cut.has(x, y)],
        "schools": [[name, *cut.spot(x, y)] for name, x, y in model["schools"] if cut.has(x, y)],
        "zones": [[[name, size, p] for name, size, polygons in model["zones"][0] if (p := cut.rings(polygons, 10))], [[name, w] for name, lines in model["zones"][1] if (w := along(lines, 10))]],
        "street": {
            "tar": cut.rings(street["tar"], 100), "pave": cut.rings(street["pave"], 10),
            "walks": [[*cut.spot(*w[:2]), *cut.spot(*w[2:4]), *w[4:]] for w in street["walks"] if cut.has((w[0] + w[2]) / 2, (w[1] + w[3]) / 2)],
            "lines": [[color, wide, on, off, part, round(start * 10) % max(1, on + off)] for color, wide, on, off, flat in street["lines"] for start, part in cut.lines(flat, 100)],
            "marks": [[what, *cut.spot(x, y), *rest] for what, x, y, *rest in street["marks"] if cut.has(x, y)],
            "guides": along(street["guides"], 100), "fences": along(street["fences"], 100),
            "strolls": along(street["strolls"], 10),
            **{key: at_spot(street[key]) for key in ("lamps", "masts", "posts", "stops", "bikes", "gates", "boards")},
            "lights": [[name, *cut.spot(x, y)] for name, x, y in street["lights"] if cut.has(x, y)],
            "drives": lanes(cut, street["drives"]), **({"flyovers": flyovers} if flyovers else {}),
        },
    }


def lanes(cut: Knife, drives: list) -> list:
    """Each lane as far as it runs in the square, with whether it comes in (1) and goes out (2) over the edge."""
    out = []
    for bus, speed, share, flat, gates, *high in drives:
        whole = LineString(out_of(flat, 100)).length
        for start, part in cut.lines(flat, 100):
            long = LineString(out_of(part, 100)).length
            stops = [[s - round(start * 10), *rest] for s, *rest in gates if 0 < s / 10 - start < long]
            deck, on = (high + [0, []])[:2] if high else (0, [])
            if on:
                spans = [[max(0, a - round(start * 10)), min(round(long * 10), b - round(start * 10))] for a, b in zip(on[1::2], on[2::2])]
                on = [on[0], *(v for a, b in spans if b > a for v in (a, b))]
                on = on if len(on) > 1 else []
            out.append([bus, speed, share, part, stops, deck, on, (start > 0.05) + 2 * (start + long < whole - 0.05)])
    return out


def cuts(i: int, j: int, step: int) -> list[tuple[str, float, float]]:
    """The near pieces of tile i, j: their names and their middles as seen from the middle of the tile."""
    n = step // SIDE
    return [(f"{i * n + a}_{j * n + b}", (a + 0.5) * SIDE - step / 2, (b + 0.5) * SIDE - step / 2) for a in range(n) for b in range(n)]


def houses(rows: list[list]) -> list[str]:
    """Rows of ring, height, style, base, luck and look as columns: rings on whole metres, neighbours one after the other."""
    kept = []
    for flat, *rest in rows:
        at = np.round(out_of(flat, 10)).astype(np.int64)
        at = at[np.r_[True, (np.diff(at, axis=0) != 0).any(axis=1)]]
        if len(at) > 2:
            kept.append((at, *rest))
    if not kept:
        return []
    order = curve(*(np.array([r[0][0] * 10 for r in kept]).T))
    kept = [kept[i] for i in order]
    legs = np.concatenate([np.diff(r[0], axis=0) for r in kept])
    column = lambda k, by=1: [round(r[k] / by) for r in kept]
    return [bare([len(r[0]) for r in kept]), steps([r[0][0][0] for r in kept]), steps([r[0][0][1] for r in kept]), bare(legs[:, 0]), bare(legs[:, 1]), bare(column(1, 10)), bare(column(2)), steps(column(3, 10)), bare([v % 32749 for v in column(4)]), bare(column(5))]


def size_of(flat: list[int]) -> float:
    x, y = out_of(flat, 10).T
    return abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2


def coarse(shape_rings: list, slack: float, least: float) -> list:
    """Rings in whole metres without the small ones."""
    out = []
    for outer, *holes in shape_rings:
        shape = Polygon(out_of(outer, 10), [h for r in holes if len(h := out_of(r, 10)) > 2]).simplify(slack)
        for p in parts(shape if shape.is_valid else make_valid(shape), "Polygon"):
            if p.area > least:
                out.append([into(r.coords[:-1], 1) for r in (p.exterior, *p.interiors) if r is p.exterior or Polygon(r).area > least])
    return out


def mid(model: dict, ground, step: int, cx: float = 0, cy: float = 0, core: dict | None = None) -> dict:
    """A whole tile, its houses by the near piece they belong to. cx, cy: its middle, when it is a neighbour of the model's. core: by grounds, the houses that go when tour-core.js puts up its own."""
    cut, n = Knife(cx, cy, step), step // SIDE
    uses = {i: (use, look) for i, use, look in model["dress"]}
    groups: list[list] = [[] for _ in range(n * n)]
    own: dict[str, list] = {}
    apart = {i: key for key, rows in (core or {}).items() for i in rows}
    names: dict[tuple, int] = {}
    known = model.get("homes", {})
    for i, (flat, height, style, base, *luck) in enumerate(model["around"]):
        at = out_of(flat, 10)
        x, y = (at.min(axis=0) + at.max(axis=0)) / 2
        if cut.has(x, y) and i not in model.get("gone", ()):
            use, look = uses.get(i, (0, 0))
            if i in known:
                look = KNOWN + names.setdefault(tuple(known[i][:2]), len(names))
            flat = [flat[0] - round(cx * 10), flat[1] - round(cy * 10), *flat[2:]]
            (own.setdefault(apart[i], []) if i in apart else groups[int((x - cx + step / 2) // SIDE) * n + int((y - cy + step / 2) // SIDE)]).append([flat, height, use or style, base, luck[0] if luck else i, look])
    big = [row for g in (*groups, *own.values()) for row in g if size_of(row[0]) >= BIG or row[1] > TALL * 10 and size_of(row[0]) >= 260]
    roads = [[kind, wide, part, level] for kind, wide, flat, level, *_ in model["roads"] if kind in (*STREETS, "residential", "unclassified") and level == 0 for _, part in cut.lines(flat, 10)]
    decks = [d for kind, half, flat, high, *lanes_ in model.get("decks", ()) if kind in (0, 2) and not (lanes_ and lanes_[1]) for d in _decks(cut, kind, half, flat, high, lanes_)]
    trees = np.frombuffer(base64.b64decode(model["trees"]), dtype="<i2").reshape(-1, 3).astype(np.int64)
    woods = []  # the trees of each near piece, as near() has them
    for _, x, y in cuts(0, 0, step):
        mine = trees[(np.abs(trees[:, 0] - (cx + x) * 10 + 0.5) <= SIDE * 5) & (np.abs(trees[:, 1] - (cy + y) * 10 + 0.5) <= SIDE * 5)]
        woods.append(pack(mine - [round((cx + x) * 10), round((cy + y) * 10), 0]))
    areas = [[kind, p] for kind, polygons in model["areas"] if kind != "works" and (p := coarse(cut.rings(polygons, 10), 2, 150))]
    water, pools = coarse(cut.rings(model["water"], 10), 1.5, 40), coarse(cut.rings(model.get("pools", []), 10), 1.5, 40)
    return {
        "mid": {
            "houses": [houses(g) for g in groups], **({"core": {key: houses(rows) for key, rows in own.items()}} if own else {}), "trees": woods, "ground": {"side": step // MID_CELL, "size": MID_CELL, "unit": 10, "heights": pack(heights(ground, cx, cy, step, MID_CELL, 10))},
            "areas": areas, "water": water, "pools": pools, "roads": roads, "decks": decks, **({"homes": list(names)} if names else {}),
        },
        "far": {
            "houses": houses(big), "ground": heights(ground, cx, cy, step, FAR_CELL, 100), "areas": [[k, p] for k, rings in areas if (p := coarse([[[v * 10 for v in r] for r in ring] for ring in rings], 8, 3000))],
            **({"homes": list(names)} if names else {}), "water": water, "roads": [r[:3] for r in roads if r[0] in STREETS[:3] and r[3] == 0], "decks": [d for d in decks if d[0] == 2 or d[1] > 60],
        },
    }  # fmt: skip


def _deck(cut: Knife, flat: list[int], high: list[int]) -> list[tuple[list[int], list[int]]]:
    pts = out_of(flat, 10)
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    out = []
    for start, part in cut.lines(flat, 10):
        s = start + np.r_[0, np.cumsum(np.hypot(*np.diff(out_of(part, 10), axis=0).T))]
        out.append((part, np.round(np.interp(s, far, high)).astype(int).tolist()))
    return out


def _decks(cut: Knife, kind: int, half: int, flat: list[int], high: list[int], more: list) -> list[list]:
    """A bridge cut to a square. more: its lanes, whether it lies on the ground, and half its width at each point where it gets narrower."""
    trims = [[t] for _, t in _deck(cut, flat, more[2])] if len(more) > 2 else None
    return [[kind, half, part, tops, *more[:2], *(trims[k] if trims else [])] for k, (part, tops) in enumerate(_deck(cut, flat, high))]


def _brink(cut: Knife, reach: Knife, half: int, flat: list[int], high: list[int], more: list) -> list[list]:
    """The parts of a road on a bridge that lie just outside the square, as _decks() has those inside."""
    long = lambda part: float(np.hypot(*np.diff(out_of(part, 10), axis=0).T).sum())
    pts, out = out_of(flat, 10), []
    far = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    inside = [(s, s + long(part)) for s, part in cut.lines(flat, 10)]
    for start, part in reach.lines(flat, 10):
        at, end = start, start + long(part)
        for a, b in [*inside, (end, end)]:
            if a < at - 0.3 or a > end + 0.3:
                continue
            if a - at > 0.5:
                s = np.r_[at, far[(far > at + 0.05) & (far < a - 0.05)], a]
                row = lambda values: np.round(np.interp(s, far, values)).astype(int).tolist()
                out.append([0, half, into(np.c_[np.interp(s, far, pts[:, 0]), np.interp(s, far, pts[:, 1])] - cut.at, 10), row(high), *more[:2], *([row(more[2])] if len(more) > 2 else [])])
            at = max(at, b)
    return out


THICK, HEAD = 1.1, 3.2  # metres of the slab of an elevated road, and the least that a house below it needs


def pared(model: dict) -> dict:
    """Without what stands in the way of the elevated roads: a house that a deck runs through ends below it, loses the part that lies in the way, or goes.
    The numbers of the houses stay, those of the lost ones are in "gone"."""
    slabs, unders = [], []
    for kind, half, flat, high, *_ in model.get("decks", ()):
        if kind:
            continue
        pts = out_of(flat, 10)
        for a, b, h0, h1 in zip(pts, pts[1:], high, high[1:]):
            long = math.dist(a, b)
            if long < 0.05:
                continue
            for k in range(n := max(1, round(long / 8))):  # short enough for one height
                p, q = a + (b - a) * k / n, a + (b - a) * (k + 1) / n
                slabs.append(LineString([p, q]).buffer(half / 10 + 0.3, cap_style="square" if k in (0, n - 1) else "flat"))
                unders.append((h0 + (h1 - h0) * (k + 0.5) / n) / 100 - THICK)
    if not slabs:
        return model
    tree, around, gone = STRtree(slabs), list(model["around"]), set()
    for i, row in enumerate(around):
        ring = Polygon(out_of(row[0], 10))
        ring = ring if ring.is_valid else ring.buffer(0)
        tall, base = row[1] / 10, row[3] / 10
        met = [k for k in tree.query(ring, "intersects") if unders[k] < base + tall + 0.2 and slabs[k].intersection(ring).area > 0.5]
        if not met:
            continue
        over, room = unary_union([slabs[k] for k in met]), min(unders[k] for k in met) - base
        share = over.intersection(ring).area / max(ring.area, 1)
        if room >= HEAD and (share > 0.45 or tall - room < 4):
            around[i] = [row[0], math.floor((room - 0.2) * 10), *row[2:]]
            continue
        left = max(parts(ring.difference(over.buffer(0.4, join_style="mitre")).simplify(0.15), "Polygon"), key=lambda p: p.area, default=None)
        if left is not None and left.area > 25 and left.area > 0.35 * ring.area:
            around[i] = [into(left.exterior.coords[:-1], 10), *row[1:]]
        elif room >= HEAD:
            around[i] = [row[0], math.floor((room - 0.2) * 10), *row[2:]]
        else:
            gone.add(i)
    return {**model, "around": around, "gone": gone}


CAR, SPAN, OVER = 1.1, 5.8, 8  # metres: half the width that a car needs, and the room below a house that stands over a street; the style of such a house


def opened(model: dict) -> dict:
    """Without houses in the way of the cars: a house that reaches into a lane loses that corner, one that a street runs through stands over it,
    and where neither will do the lane ends before the house and goes on behind it."""
    around, gone, known = list(model["around"]), model.get("gone", ()), model.get("homes", {})
    lanes_, slabs = [], []  # number of the drive, how fast, the part of it that lies on the ground, where that begins
    for d, (_, speed, _, flat, _, *high) in enumerate(model["street"]["drives"]):
        deck, on = (high + [0, []])[:2] if high else (0, [])
        if deck:
            continue
        line, at = LineString(out_of(flat, 100)), 0.0
        for a, b in [*((a / 10, b / 10) for a, b in zip(on[1::2], on[2::2])), (line.length, line.length)]:
            if a - at > 1:
                lanes_.append((d, speed, part := substring(line, at, a), at))
                slabs.append(part.buffer(CAR, cap_style="flat"))
            at = max(at, b)
    if not slabs:
        return model
    tree, dress, shut = STRtree(slabs), {i: (use, look) for i, use, look in model["dress"]}, {}
    for i, row in enumerate(around):
        if i in gone or (dress.get(i, (0,))[0] or row[2]) == 7:
            continue
        ring = Polygon(out_of(row[0], 10))
        ring = ring if ring.is_valid else ring.buffer(0)
        met = [k for k in tree.query(ring, "intersects") if slabs[k].intersection(ring).area > 0.3]
        if not met:
            continue
        way = unary_union([slabs[k] for k in met])
        left = max(parts(ring.difference(way.buffer(0.1, join_style="mitre")).simplify(0.1), "Polygon"), key=lambda p: p.area, default=None)
        if left is not None and left.area > 20 and left.area > (0.9 if i in known else 0.6) * ring.area:
            around[i] = [into(left.exterior.coords[:-1], 10), *row[1:]]
        elif i not in known and row[1] / 10 > SPAN + 3 and any(lanes_[k][1] >= 8 and lanes_[k][2].intersection(ring).length > 10 for k in met):
            dress[i] = (OVER, dress.get(i, (0, 0))[1])
        else:
            for k in met:
                d, _, line, start = lanes_[k]
                for part in parts(line.intersection(ring.buffer(CAR)), "LineString"):
                    a, b = sorted(start + line.project(Point(part.coords[n])) for n in (0, -1))
                    shut.setdefault(d, []).append((a - 3, b + 3))
    drives = []
    for d, (bus, speed, share, flat, gates, *high) in enumerate(model["street"]["drives"]):
        if d not in shut:
            drives.append(model["street"]["drives"][d])
            continue
        line, at = LineString(out_of(flat, 100)), 0.0
        for a, b in [*sorted(shut[d]), (line.length, line.length)]:
            if a - at > 45:
                part, more = substring(line, at, a), list(high)
                if len(more) > 1 and more[1]:
                    ends = [v for p, q in zip(more[1][1::2], more[1][2::2]) if q > at * 10 and p < a * 10 for v in (max(0, round(p - at * 10)), round(min(q, a * 10) - at * 10))]
                    more[1] = [more[1][0], *ends] if ends else []
                drives.append([bus, speed, share, into(part.coords, 100), [[round(s - at * 10), *rest] for s, *rest in gates if at * 10 < s < a * 10], *more])
            at = max(at, b)
    return {**model, "around": around, "dress": [[i, *v] for i, v in dress.items()], "street": {**model["street"], "drives": drives}}


class Ground:
    """The heights of a finished model: the finest of its grids that reaches there."""

    def __init__(self, model: dict):
        g = model["ground"]
        self.n = g["side"]
        self.grids = [(size, np.frombuffer(base64.b64decode(h), dtype="<i2").reshape(self.n + 1, -1) / unit) for size, unit, h in zip(g["sizes"], g["units"], g["heights"])]

    def at(self, x: np.ndarray, y: np.ndarray) -> np.ndarray:
        out, left = np.zeros(len(x)), np.ones(len(x), dtype=bool)
        for size, h in self.grids:
            here = left & (np.maximum(abs(x), abs(y)) < self.n * size / 2)
            u, v = x[here] / size + self.n / 2, y[here] / size + self.n / 2
            i, j = u.astype(int), v.astype(int)
            a, b = u - i, v - j
            under = h[j, i] + (h[j, i + 1] - h[j, i]) * a + (h[j + 1, i] - h[j, i]) * b  # the triangles that the walk stands on
            over = h[j + 1, i + 1] + (h[j + 1, i] - h[j + 1, i + 1]) * (1 - a) + (h[j, i + 1] - h[j + 1, i + 1]) * (1 - b)
            out[here] = np.where(a + b <= 1, under, over)
            left &= ~here
        return out


SEEN = 4  # tiles beyond the last one that is built whose houses are drawn from afar
BASE = ("looks", "trades", "floor", "listed", "view", "step")  # the same in every tile


def load(folder: Path, name: str) -> dict:
    import brotli

    return unfold(json.loads(brotli.decompress((folder / f"{name}.json.br").read_bytes())))


def save(path: Path, data: object) -> int:
    import brotli

    path.parent.mkdir(exist_ok=True)
    raw = brotli.compress(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(), quality=11)
    path.write_bytes(raw)
    return len(raw)


def split(folder: Path, name: str, step: int, lent: list[tuple[int, int]]) -> tuple[dict, dict, int, list, dict]:
    """The files of one tile, and of the unbuilt ones that it has to show. Gives back the far parts, what every tile has, where a walk begins and the landmarks as seen from tile 0,0."""
    import brotli

    i, j = map(int, name.split("_"))
    model = pared(load(folder, name))
    model["homes"] = dwellings(model, i, j, step, folder.parent / "homes.json")
    model = opened(model)
    ground, far, size = Ground(model), {}, 0
    from tour_core import GROUNDS, graft, held

    whole = model
    for key, made in held(folder).items():
        if name in GROUNDS[key].tiles:
            whole = graft(whole, key, made, i, j)
    if whole is not model:  # its rows have other numbers
        whole = {**whole, "homes": dwellings(whole, i, j, step, folder.parent / "homes.json")}
    whole = {**whole, "yards": yards(whole, i, j, step, folder.parent / "yards.json")}
    for piece, cx, cy in cuts(i, j, step):
        size += save(folder / "n" / f"{piece}.json.br", near(whole, ground, cx, cy))
    for a, b in ((i, j), *lent):
        parts_ = mid(model, ground, step, (a - i) * step, (b - j) * step, whole.get("own"))
        size += save(folder / "m" / f"{a}_{b}.json.br", parts_["mid"])
        far[f"{a}_{b}"] = parts_["far"]
    landmarks = {row[0]: [row[0], round(row[1] + i * step, 1), round(row[2] + j * step, 1), *row[3:]] for row in model["landmarks"]}
    return far, {key: model[key] for key in BASE}, size, landing(model), landmarks


def landing(model: dict) -> list[int]:
    """Where a visit to the tile begins: on the way closest to the middle that is neither in the water nor on or under a bridge."""
    points = np.frombuffer(base64.b64decode(model["paths"][0]), dtype="<i2").reshape(-1, 2) / 10
    pairs = np.frombuffer(base64.b64decode(model["paths"][1]), dtype="<u2").reshape(-1, 2)
    wet = [Polygon(out_of(p[0], 10), [h for r in p[1:] if len(h := out_of(r, 10)) > 2]).buffer(3) for p in (*model["water"], *model.get("pools", ())) if len(p[0]) > 5]
    over = [LineString(line).buffer(half / 10 + 3) for kind, half, flat, *_ in model.get("decks", ()) if kind < 4 and len(line := out_of(flat, 10)) > 1]  # not the paths by the water
    bad = unary_union(wet + over)
    order = np.argsort(np.hypot(*points[pairs[:, 0]].T) + np.hypot(*points[pairs[:, 1]].T)) if len(pairs) else []
    for a, b in pairs[order]:
        (x, y), (u, v) = points[a], points[b]
        if not bad.intersects(LineString([(x, y), (u, v)])) and math.dist((x, y), (u, v)) > 0.5:
            return [round(x), round(y), round(math.degrees(math.atan2(u - x, v - y)))]
    return model["start"]


def grounds(folder: Path) -> dict[str, dict]:
    """The estates that were made by hand: their name, where their metres count from, and the near pieces with ground of theirs."""
    from tour_core import GROUNDS, held

    out = {}
    for key, made in held(folder).items():
        ax, ay = made["at"]
        plots = [Polygon([(x + ax, y + ay) for x, y in p]) for p in made["plots"]]
        x0, y0, x1, y1 = unary_union(plots).bounds
        span = lambda a, b: range(int(a // SIDE), int(b // SIDE) + 3)
        square = lambda i, j: box(i * SIDE - SIDE, j * SIDE - SIDE, i * SIDE, j * SIDE)
        out[key] = {"name": made["name"], "at": made["at"], "tile": GROUNDS[key].tiles[0], "start": made["start"], "blocks": len(made["blocks"]),
                    "near": [f"{i}_{j}" for i in span(x0, x1) for j in span(y0, y1) if any(square(i, j).intersects(p) for p in plots)]}  # fmt: skip
    return out


def main() -> None:
    ask = argparse.ArgumentParser()
    ask.add_argument("--jobs", type=int, default=4)
    ask.add_argument("--only", nargs="*", default=[])
    ask = ask.parse_args()
    folder = Path(os.environ.get("TOUR_TILES") or Path(__file__).resolve().parents[1] / "web_mobile/assets/tour/t")
    listed = json.loads((folder / "tiles.json").read_text(encoding="utf-8"))
    step, names = listed["step"], [n for n in {"0_0": 0, **listed["tiles"]} if (folder / f"{n}.json.br").exists()]
    built = {tuple(map(int, n.split("_"))) for n in names}
    lent: dict[str, list] = {n: [] for n in names}  # each unbuilt tile to the nearest built one
    for a in range(min(i for i, _ in built) - SEEN, max(i for i, _ in built) + SEEN + 1):
        for b in range(min(j for _, j in built) - SEEN, max(j for _, j in built) + SEEN + 1):
            if (a, b) not in built:
                i, j = min(built, key=lambda t: (math.hypot(t[0] - a, t[1] - b), t))
                if max(abs(i - a), abs(j - b)) <= SEEN:
                    lent[f"{i}_{j}"].append((a, b))
    only = {t.strip() for t in ask.only}  # " -1,2": a leading space keeps argparse from taking it for an option
    todo = [n for n in names if not only or n.replace("_", ",") in only]
    blocks: dict[str, dict] = {}
    starts, landmarks = {}, {}
    if ask.only:  # the others keep what they have
        import brotli

        old = json.loads(brotli.decompress((folder / "pieces.json.br").read_bytes()))
        starts, landmarks = old["starts"], {row[0]: row for row in old["landmarks"]}
        blocks = {p.name.split(".")[0]: json.loads(brotli.decompress(p.read_bytes())) for p in (folder / "f").glob("*.br")}
    with ProcessPoolExecutor(ask.jobs) as pool:
        for n, (far, base, size, start, seen) in zip(todo, pool.map(split, [folder] * len(todo), todo, [step] * len(todo), [lent[n] for n in todo])):
            print(n, size // 1024, "KB", flush=True)
            starts[n] = start
            landmarks |= seen
            for tile, part in far.items():
                a, b = map(int, tile.split("_"))
                blocks.setdefault(f"{a // BLOCK}_{b // BLOCK}", {})[tile] = part
    size = sum(save(folder / "f" / f"{name}.json.br", part) for name, part in blocks.items())
    row = {"near": sorted(p.name.split(".")[0] for p in (folder / "n").glob("*.br")), "mid": sorted(p.name.split(".")[0] for p in (folder / "m").glob("*.br")), "far": sorted(blocks), "side": SIDE, "block": BLOCK, "starts": starts, "cores": grounds(folder), "landmarks": list(landmarks.values()), **base}
    size += save(folder / "pieces.json.br", row)
    whole = json.loads((folder / "tiles.json").read_text(encoding="utf-8"))  # tells the browser that it can walk on without loading screens
    (folder / "tiles.json").write_text(json.dumps({"pieces": 1, **whole}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("far", size // 1024, "KB,", len(row["near"]), "near pieces")


if __name__ == "__main__":
    main()
