"""Builds the map background from an OpenStreetMap extract: web_mobile/assets/basemap.json (water, green, bigger
roads) and basemap-near.json (streets and apartment sites around the listed complexes, loaded on zooming in).

    pip install osmium shapely                                (needed only here, not by the server)
    python scripts/build_basemap.py south-korea.osm.pbf       extract: https://download.geofabrik.de/asia/south-korea.html

Reading the extract takes a few minutes and about 1.5 GB of memory. The result is kept next to it as
<extract>.features.pickle, so running again to adjust the drawing takes seconds. Delete that file for new data.

The data is (c) OpenStreetMap contributors, ODbL. The map has to say so.
"""

from __future__ import annotations

import json
import math
import pickle
import sys
from collections import defaultdict
from pathlib import Path

from build_subway import encode
from shapely import STRtree, clip_by_rect, make_valid, prepare, segmentize
from shapely.geometry import LineString, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, polygonize, unary_union

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "web_mobile" / "assets"
WEST, SOUTH, EAST, NORTH = 126.43, 37.15, 127.57, 37.77  # a little more than the map can show

ROADS = {
    "motorway": "highway", "trunk": "highway", "motorway_link": "ramp", "trunk_link": "ramp",
    "primary": "primary", "secondary": "secondary", "tertiary": "tertiary",
    "residential": "street", "unclassified": "street", "living_street": "street",
}
AREAS = {
    ("natural", "water"): "water", ("waterway", "riverbank"): "water", ("landuse", "reservoir"): "water",
    ("natural", "wood"): "wood", ("landuse", "forest"): "wood", ("leisure", "nature_reserve"): "wood",
    ("leisure", "park"): "park", ("leisure", "golf_course"): "park", ("landuse", "cemetery"): "park",
    ("landuse", "residential"): "site",
}

Ring = list[tuple[float, float]]  # lat, lng


def in_view(points: Ring) -> bool:
    lats, lngs = [p[0] for p in points], [p[1] for p in points]
    return min(lats) < NORTH and max(lats) > SOUTH and min(lngs) < EAST and max(lngs) > WEST


def read_extract(pbf: Path) -> dict[str, list]:
    """kind -> lines, or (outer ring, inner rings) for areas."""
    import osmium

    found: dict[str, list] = defaultdict(list)
    keys = osmium.filter.KeyFilter("highway", "waterway", "natural", "landuse", "leisure")
    for o in osmium.FileProcessor(str(pbf)).with_locations().with_areas(keys).with_filter(keys):
        tags = o.tags
        if o.is_way():
            kind = ROADS.get(tags.get("highway", ""))
            if not kind and tags.get("natural") == "coastline":
                kind = "coast"
            if not kind and tags.get("waterway") in ("river", "canal"):
                kind = "river"
            if kind:
                line = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
                if len(line) > 1 and in_view(line):
                    found[kind].append(line)
        elif o.is_area():
            kind = next((v for (k, value), v in AREAS.items() if tags.get(k) == value), None)
            if kind:
                for outer in o.outer_rings():
                    ring = [(n.lat, n.lon) for n in outer]
                    if in_view(ring):
                        found[kind].append((ring, [[(n.lat, n.lon) for n in inner] for inner in o.inner_rings(outer)]))
    return dict(found)


def load(pbf: Path) -> dict[str, list]:
    kept = pbf.with_name(pbf.name + ".features.pickle")
    if kept.exists():
        return pickle.loads(kept.read_bytes())
    found = read_extract(pbf)
    kept.write_bytes(pickle.dumps(found))
    return found


# ── drawing ─────────────────────────────────────────────────────────────────
# Work happens in metres on a flat plane: x east of 127°E, y north of 37.46°N.

M_LAT, M_LNG = 110_950, 111_320 * math.cos(math.radians(37.46))
STEP_M, MIN_TWIN_M = 20, 90  # how finely roads are compared, and how long a twin has to run alongside
NEAR_M = 1500  # streets and sites are kept only this close to a listed complex


def flat(points: Ring) -> list[tuple[float, float]]:
    return [((lng - 127) * M_LNG, (lat - 37.46) * M_LAT) for lat, lng in points]


def packed(coords) -> str:
    return encode([(y / M_LAT + 37.46, x / M_LNG + 127) for x, y in coords])


def shapes_of(items: list) -> list:
    return [make_valid(Polygon(flat(outer), [flat(i) for i in inner if len(i) > 3])) for outer, inner in items if len(outer) > 3]


def smooth(shape, gap: float, sliver: float):
    """Closes gaps narrower than twice `gap`, then drops slivers thinner than twice `sliver`."""
    return shape.buffer(gap, 2).buffer(-gap - sliver, 2).buffer(sliver, 2)


def draw_areas(shapes: list, tolerance: float, smallest: float) -> list[list[str]]:
    """Rings per polygon. Holes run the other way round, so overlapping polygons can share one nonzero fill."""
    out = []
    for shape in shapes:
        shape = shape.simplify(tolerance, preserve_topology=False)
        for p in getattr(shape, "geoms", [shape]):
            if p.geom_type == "Polygon" and p.area >= smallest:
                p = orient(Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area >= smallest]))
                out.append([packed(ring.coords) for ring in (p.exterior, *p.interiors)])
    return out


def sea(coast: list[Ring], view):
    """Coastlines have land on their left. Cut the view along them and keep the pieces on their right."""
    lines = [flat(c) for c in coast]
    pieces = list(polygonize(unary_union([*(LineString(line).intersection(view) for line in lines), view.boundary])))
    right_side = []
    for line in lines:
        for a, b in sorted(zip(line, line[1:]), key=lambda ab: -math.dist(*ab))[:5]:
            length = math.dist(a, b)
            right_side.append(Point((a[0] + b[0]) / 2 + (b[1] - a[1]) / length, (a[1] + b[1]) / 2 - (b[0] - a[0]) / length))
    wet = set(STRtree(pieces).query(right_side, predicate="within")[1])
    return unary_union([pieces[i] for i in wet])


class Drawn:
    """Points of the roads drawn so far, to find roads that run alongside them."""

    def __init__(self, reach: float) -> None:
        self.reach = reach
        self.cells: dict[tuple[int, int], list[tuple[float, float]]] = defaultdict(list)

    def add(self, points) -> None:
        for x, y in points:
            self.cells[int(x // self.reach), int(y // self.reach)].append((x, y))

    def near(self, x: float, y: float, reach: float) -> bool:
        i, j = int(x // self.reach), int(y // self.reach)
        return any(
            math.hypot(x - a, y - b) <= reach
            for di in (-1, 0, 1) for dj in (-1, 0, 1) for a, b in self.cells.get((i + di, j + dj), ())
        )


def without_twins(lines: list, drawn: Drawn, reach: float) -> list:
    """Drops the second carriageway and roads hidden under a bigger one. Crossings are short, so they stay."""
    kept = []
    for line in sorted(lines, key=lambda g: -g.length):
        points = list(segmentize(line, STEP_M).coords)
        far = [0.0]
        for a, b in zip(points, points[1:]):
            far.append(far[-1] + math.dist(a, b))
        hidden = [drawn.near(*p, reach) for p in points]
        runs = []  # stretches of points that are all hidden or all visible
        start = 0
        for i in range(1, len(points) + 1):
            if i == len(points) or hidden[i] != hidden[start]:
                runs.append((start, i - 1, hidden[start] and far[i - 1] - far[start] >= MIN_TWIN_M))
                start = i
        piece: list[tuple[float, float]] = []
        for first, last, twin in runs:
            if twin:  # the piece before it reaches to its first point, and the next one starts at its last
                kept.append([*piece, points[first]])
                piece = [points[last]]
            else:
                piece += points[first : last + 1]
                drawn.add(points[first : last + 1])
        kept.append(piece)
    return [LineString(k) for k in kept if len(k) > 1]


def draw_lines(lines: list, tolerance: float, shortest: float) -> list[str]:
    joined = linemerge(lines)
    return [packed(g.simplify(tolerance).coords) for g in getattr(joined, "geoms", [joined]) if g.length >= shortest]


def lines_in(items: list[Ring], area) -> list:
    """Whole roads first joined end to end, then cut to the area."""
    joined = linemerge([LineString(flat(i)) for i in items])
    prepare(area)
    out = []
    for line in getattr(joined, "geoms", [joined]):
        if area.contains(line):
            out.append(line)
        elif area.intersects(line):
            cut = line.intersection(area)
            out += [g for g in getattr(cut, "geoms", [cut]) if g.geom_type == "LineString"]
    return out


def listed_complexes() -> list[tuple[float, float]]:
    found = [(37.5115, 127.086), (37.4795, 127.0565)]  # 잠실, 개포: their TOP 100 complexes have no coordinates on file
    for name in ("complexes_seoul_2008.json", "complexes_gyeonggi.json"):
        found += [(c["lat"], c["lng"]) for c in json.loads((ROOT / name).read_text(encoding="utf-8")) if c.get("lat")]
    return found


def build(found: dict[str, list]) -> tuple[dict, dict]:
    corners = flat([(SOUTH, WEST), (NORTH, EAST)])
    view = box(*corners[0], *corners[1])
    around = unary_union([Point(p).buffer(NEAR_M) for p in flat(listed_complexes())])
    around = around.buffer(700).buffer(-700)  # close the gaps between neighbours
    prepare(around)

    # The river comes in pieces, cut at every weir. Joined and smoothed first, it leaves no seams or teeth.
    water = smooth(unary_union([*shapes_of(found["water"]), sea(found["coast"], view)]), 14, 5)
    wood = smooth(unary_union([g.simplify(8) for g in shapes_of(found["wood"])]), 60, 60)
    park = [clip_by_rect(g, *view.bounds) for g in shapes_of(found["park"])]
    base = {
        "water": draw_areas([clip_by_rect(water, *view.bounds)], 5, 15_000),
        "wood": draw_areas([clip_by_rect(wood, *view.bounds)], 22, 200_000),
        "park": draw_areas(park, 9, 12_000),
    }
    near = {"site": draw_areas([g for g in shapes_of(found["site"]) if around.intersects(g)], 3, 3_000)}

    drawn = Drawn(28)
    for data, kind, reach, tolerance, shortest, area in (
        (base, "highway", 28, 5, 60, view), (base, "primary", 28, 5, 60, view), (base, "secondary", 26, 5, 60, view),
        (base, "tertiary", 20, 6, 80, view), (near, "ramp", 16, 4, 60, around), (near, "street", 13, 3, 45, around),
    ):
        data[kind] = draw_lines(without_twins(lines_in(found[kind], area), drawn, reach), tolerance, shortest)
    return base, near


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    for name, data in zip(("basemap.json", "basemap-near.json"), build(load(Path(sys.argv[1])))):
        out = ASSETS / name
        out.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8", newline="\n")
        parts = ", ".join(f"{kind} {len(json.dumps(items)) // 1024} KB" for kind, items in data.items())
        print(f"{name}: {out.stat().st_size // 1024} KB ({parts})")


if __name__ == "__main__":
    main()
