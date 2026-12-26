"""Where the gate of every apartment complex of Seoul stands, and where its playground, pavilion and exercise corner are.

    python scripts/tour_yards.py data/tour_work/seoul

reads the <district>.pickle files of build_region.py and homes.json of tour_homes.py, and writes yards.json:
{"gates": [[x, y, heading into the complex, half the width there is, name of homes.json, blocks], ...], "spots": [[what, x, y, heading], ...]}, metres from the same point as
the tiles. tour_pieces.py puts it into the near pieces and web_mobile/assets/tour-gate.js builds it.

A gate stands where a road of the complex crosses the edge of its ground, as near as possible to the widest street outside.
"""

from __future__ import annotations

import json
import math
import pickle
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely
from shapely.geometry import LineString, MultiPoint, Point

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tour_fresh import FRESH, metres  # noqa: E402
from tour_homes import clean, shape  # noqa: E402

LEAST = 3  # blocks that make a complex with a gate
STREET = {"trunk": 6, "primary": 6, "secondary": 5, "tertiary": 4, "unclassified": 2, "residential": 2, "living_street": 1}
WAY = {"service", "residential", "living_street", "unclassified"}
SETBACK = 5  # metres from the edge of the ground to the gate
FRONT = 9, 6  # half the width that a gate takes, and how far it reaches along the road
ROOM = {"playground": 9.0, "pavilion": 6.5, "gym": 6.0}  # radius


def read(work: Path) -> tuple[list, list, list, list]:
    """Everything that matters here, once each: the named grounds, the roads, the footprints and what must stay free."""
    plots, roads, built, wet, seen = [], [], [], [], set()
    for path in sorted(work.glob("11*.pickle")):
        data = pickle.loads(path.read_bytes())
        for key, tags, polygons in data["areas"]:
            if key in seen:
                continue
            seen.add(key)
            if tags.get("building", "no") != "no":
                built.append(shape(polygons))
            elif tags.get("landuse") == "residential" and tags.get("name"):
                plots.append((clean(tags["name"]), shape(polygons)))
            elif tags.get("leisure") in ("pitch", "playground", "swimming_pool", "track") or tags.get("amenity") in ("parking", "school", "kindergarten") or tags.get("natural") == "water":
                wet.append(shape(polygons))
        for tags, line, *_ in data["lines"]:
            kind = tags.get("highway")
            if not kind or tags.get("tunnel") == "yes" or len(line) < 2 or kind in ("motorway", "corridor"):
                continue
            key = kind, round(line[0][0]), round(line[0][1]), round(line[-1][0]), round(line[-1][1]), len(line)
            if key not in seen:
                seen.add(key)
                roads.append((kind, tags.get("service"), LineString(line), tags.get("bridge") == "yes"))
        print(path.stem, len(plots), len(roads), len(built), flush=True)
    return plots, roads, built, wet


def complexes(homes: dict, plots: list) -> list[tuple[int, shapely.Geometry, int]]:
    """Each complex as (name, its ground, how many blocks)."""
    groups: dict[tuple, list] = defaultdict(list)
    for x, y, _, _, name in homes["blocks"]:
        if homes["names"][name][0]:
            groups[(name, round(x / 900), round(y / 900))].append((x, y))
    tree, out, taken = shapely.STRtree([p for _, p in plots]), [], set()
    for (name, *_), spots in sorted(groups.items(), key=lambda g: -len(g[1])):
        points = MultiPoint(spots)
        found = [k for k in tree.query(points, "intersects") if k not in taken and plots[k][1].area < 1.5e6]
        best = max(found, key=lambda k: (shapely.contains_xy(plots[k][1], *np.array(spots).T).sum(), -plots[k][1].area), default=None)
        if best is not None and shapely.contains_xy(plots[best][1], *np.array(spots).T).sum() >= max(1, len(spots) * 0.5):
            taken.add(best)
            ground = plots[best][1]
        elif len(spots) >= LEAST and best is None:
            ground = points.convex_hull.buffer(28, join_style="mitre")
        else:
            continue
        if len(spots) >= LEAST or (len(spots) == 2 and ground.area > 6000):
            out.append((name, ground, len(spots)))
    return out


def crossings(ground: shapely.Geometry, inner: list, outer: list) -> list[tuple[float, float, float, float]]:
    """Where roads run into the ground, best first: (score, x, y, heading inwards)."""
    edge, found = ground.boundary, []
    for line in inner:
        for at in shapely.get_parts(edge.intersection(line)):
            if at.geom_type != "Point":
                continue
            s = line.project(at)
            for way in (1, -1):
                inside, deep = line.interpolate(s + way * SETBACK), line.interpolate(s + way * (SETBACK + 14))
                room = (line.length - s) if way > 0 else s
                if room < SETBACK + 3 or not ground.contains(inside) or not ground.buffer(1).contains(deep):
                    continue
                back = line.interpolate(s + way * (SETBACK - 3))
                ahead = line.interpolate(s + way * min(room, SETBACK + 5))
                heading = math.degrees(math.atan2(ahead.x - back.x, ahead.y - back.y))
                wide = max((rank - street.distance(at) / 12 for rank, street in outer if street.distance(at) < 40), default=-1)
                if wide > 0:
                    found.append((wide + min(room, 80) / 80, inside.x, inside.y, heading))
    return sorted(found, reverse=True)


def footprint(x: float, y: float, heading: float, wide: float, long: float) -> shapely.Geometry:
    a = math.radians(heading)
    u, n = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
    return shapely.Polygon([(x + u[0] * p * long + n[0] * q * wide, y + u[1] * p * long + n[1] * q * wide) for p, q in ((-1, -1), (-1, 1), (1, 1), (1, -1))])


def lawns(ground: shapely.Geometry, busy: shapely.Geometry, blocks: int) -> list[list]:
    """The open corners of a complex, the roomiest first, and what stands there."""
    wants = ["playground"] * min(4, max(1, blocks // 7)) + ["pavilion"] * min(3, max(1, blocks // 9)) + ["gym"] * min(3, blocks // 8)
    wants = sorted(wants, key=lambda w: -ROOM[w])
    x0, y0, x1, y1 = ground.bounds
    step = 4 if ground.area < 1e5 else 6
    xs, ys = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step))
    xs, ys = xs.ravel(), ys.ravel()
    inside = shapely.contains_xy(ground, xs, ys)
    points = shapely.points(xs[inside], ys[inside])
    if not len(points):
        return []
    room = np.minimum(shapely.distance(points, busy), shapely.distance(points, ground.boundary) - 1)
    middle, out = ground.centroid, []
    for what in wants:
        good = np.flatnonzero(room >= ROOM[what] + 0.5)
        if not len(good):
            continue
        k = good[np.argmax(np.minimum(room[good], ROOM[what] + 5) - shapely.distance(points[good], middle) / 40)]
        x, y = points[k].x, points[k].y
        side = shapely.shortest_line(points[k], busy)
        (ax, ay), (bx, by) = side.coords
        out.append([what, round(x, 1), round(y, 1), round(math.degrees(math.atan2(bx - ax, by - ay))) % 360])  # it looks at the way or the house next to it
        room = np.minimum(room, shapely.distance(points, points[k]) - ROOM[what] - 25)
    return out


def main() -> None:
    work = Path(sys.argv[1])
    homes = json.loads((work / "homes.json").read_text(encoding="utf-8"))
    plots, roads, built, wet = read(work)
    road_tree, house_tree, wet_tree = shapely.STRtree([r[2] for r in roads]), shapely.STRtree(built), shapely.STRtree(wet)
    gates, spots, mine = [], [], complexes(homes, plots)
    own, laid = set(), set()
    for new in FRESH:  # these are written down with the complex
        if not (new.gates or new.spots or new.own_gates):  # only its ways
            continue
        name, to = homes["names"].index([new.name, new.year]), metres(new.marks)
        for at, ahead, wide in new.gates:
            (x, y), (a, b) = to([at, ahead])
            gates.append([round(x, 1), round(y, 1), round(math.degrees(math.atan2(a - x, b - y))) % 360, wide, name, len(new.blocks)])
        for what, at, turn in new.spots:
            spots.append([what, *(round(v, 1) for v in to([at])[0]), turn])
            laid.add(name)
        if new.own_gates:
            own.add(name)
    for name, ground, blocks in mine:
        near = [roads[k] for k in road_tree.query(ground.buffer(45))]
        inner = [line for kind, service, line, high in near if kind in WAY and service != "parking_aisle" and not high and line.intersects(ground)]
        outer = [(STREET[kind], line) for kind, _, line, high in near if kind in STREET and not high and line.intersection(ground).length < line.length * 0.5]
        houses = shapely.union_all([built[k] for k in house_tree.query(ground.buffer(5))])
        kept: list = []
        for score, x, y, heading in [] if name in own else crossings(ground, inner, outer):
            if len(kept) >= (1 if blocks < 8 else 2 if blocks < 25 else 3):
                break
            if any(math.hypot(x - a, y - b) < 90 for a, b, *_ in kept) or any(math.hypot(x - a, y - b) < 45 for a, b, *_ in gates):
                continue
            for wide in (FRONT[0], 7, 5.5):  # narrower where a house stands close
                if not footprint(x, y, heading, wide, FRONT[1] / 2).intersects(houses):
                    kept.append([round(x, 1), round(y, 1), round(heading) % 360, wide, name, blocks])
                    break
        gates += kept
        ways = shapely.union_all([line.buffer(3.5 if kind in WAY else 9 if kind in STREET else 1.2) for kind, _, line, _ in near])
        busy = shapely.union_all([houses, ways, *(wet[k] for k in wet_tree.query(ground)), *(Point(g[0], g[1]).buffer(14) for g in kept)])
        if name not in laid:
            spots += lawns(ground, busy, blocks)
    (work / "yards.json").write_text(json.dumps({"gates": gates, "spots": spots}, separators=(",", ":")), encoding="utf-8")
    print(len(mine), "complexes,", len(gates), "gates,", len(spots), "spots")


if __name__ == "__main__":
    main()
