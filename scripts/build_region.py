"""Builds a whole district for the 3D 임장, tile by tile: web_mobile/assets/tour/t/<tile>.json.br and the list of them, tiles.json

    pip install osmium shapely pillow brotli duckdb
    python scripts/build_region.py buildings work                            once: every building of Seoul that Overture Maps has, about a minute
    python scripts/build_region.py cut south-korea.osm.pbf 서초구 work       once per district: cuts it out of the extract, about two minutes
    python scripts/build_region.py 서초구 work [shops.zip] [--only 1,-1 2,0] [--jobs 6]

The tiles are squares of STEP metres, counted from 아크로리버파크, which is tile 0,0 and stays the model that build_tour.py
makes with its hand-written facades. A model reaches beyond its square on every side, so the one next door takes over
before the detail ends. Districts can be built one by one or at the same time: a tile on a border belongs to the district
that has most of it, and the list is put together from what each district wrote.

OpenStreetMap has the complexes and the big buildings of Seoul, but in many quarters hardly any of the houses between them.
Those come from the buildings of East Asia that Shi et al. drew from satellite pictures (CC BY 4.0, doi:10.5281/zenodo.8174931),
as Overture Maps hands them out. They have no heights, and some have been torn down since, so the map wins wherever it knows better.

A tile that is there already is left alone unless --only names it, so a build that was stopped goes on where it was.
"""

from __future__ import annotations

import argparse
import json
import math
import pickle
import re
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

import build_tour as one
from tour_fold import packed
from tour_streets import WIDTH as ROADS

STEP = 800  # metres from one tile to the next
HOME = "107613"  # the model of tile 0,0
MARGIN = 6500  # metres of the surroundings that a model needs
OUT = one.OUT / "t"
HERE = Path(__file__).resolve().parent
BASE = one.Frame(one.PLACES[HOME].lat, one.PLACES[HOME].lng)
CODES = {  # file names are the numbers of the districts, for not every library can open a Korean name on Windows
    "종로구": 11110, "중구": 11140, "용산구": 11170, "성동구": 11200, "광진구": 11215, "동대문구": 11230, "중랑구": 11260, "성북구": 11290, "강북구": 11305,
    "도봉구": 11320, "노원구": 11350, "은평구": 11380, "서대문구": 11410, "마포구": 11440, "양천구": 11470, "강서구": 11500, "구로구": 11530, "금천구": 11545,
    "영등포구": 11560, "동작구": 11590, "관악구": 11620, "서초구": 11650, "강남구": 11680, "송파구": 11710, "강동구": 11740,
}  # fmt: skip
LINES = {  # the sign and colour of each metro line, by the first figure of the station's number
    "1": ("1호선", "1", "#0052A4"), "2": ("2호선", "2", "#00A84D"), "3": ("3호선", "3", "#EF7C1C"), "4": ("4호선", "4", "#00A5DE"), "5": ("5호선", "5", "#996CAC"),
    "6": ("6호선", "6", "#CD7C2F"), "7": ("7호선", "7", "#747F00"), "8": ("8호선", "8", "#E6186C"), "9": ("9호선", "9", "#BDB092"), "D": ("신분당선", "신", "#D4003B"),
}  # fmt: skip


def outline(district: str):
    """The district in metres from tile 0,0."""
    rings = json.loads((HERE / "districts.json").read_text(encoding="utf-8"))[district]
    return unary_union([Polygon([BASE.xy(lat, lng) for lng, lat in ring]) for ring in rings]).buffer(0)


def tiles_of(district: str) -> list[tuple[int, int]]:
    """The tiles of which the district has more than any other."""
    names = json.loads((HERE / "districts.json").read_text(encoding="utf-8"))
    shapes = {n: outline(n) for n in names}
    mine = shapes[district]
    x0, y0, x1, y1 = (round(v / STEP) for v in mine.bounds)
    out = []
    for i in range(x0 - 1, x1 + 2):
        for j in range(y0 - 1, y1 + 2):
            square = box((i - 0.5) * STEP, (j - 0.5) * STEP, (i + 0.5) * STEP, (j + 0.5) * STEP)
            share = {n: s.intersection(square).area for n, s in shapes.items() if s.intersects(square)}
            if share and max(share, key=share.get) == district and share[district] > 0.1 * STEP**2:
                out.append((i, j))
    return out


def cut(pbf: Path, district: str, work: Path) -> None:
    """The district and what can be seen from it, as one file that every tile reads."""
    import osmium
    from osmium.osm import NODE, RELATION, WAY

    x0, y0, x1, y1 = outline(district).bounds
    (south, west), (north, east) = BASE.back(x0 - MARGIN - STEP, y0 - MARGIN - STEP), BASE.back(x1 + MARGIN + STEP, y1 + MARGIN + STEP)
    small, ids = work / f"{CODES[district]}.osm.pbf", osmium.IdTracker()
    inside = lambda p: south <= p.lat <= north and west <= p.lon <= east
    for o in osmium.FileProcessor(str(pbf), NODE):
        if inside(o.location):
            ids.add_node(o.id)
    with osmium.BackReferenceWriter(str(small), ref_src=str(pbf), overwrite=True, relation_depth=1) as out:
        for o in osmium.FileProcessor(str(pbf), WAY).with_filter(ids.contains_filter()):
            out.add(o)
            ids.add_way(o.id)
        for o in osmium.FileProcessor(str(pbf), RELATION).with_filter(ids.contains_filter()):
            if o.tags.get("type") == "multipolygon" or "building" in o.tags:
                out.add(o)
        for o in osmium.FileProcessor(str(pbf), NODE).with_filter(osmium.filter.EmptyTagFilter()):
            if inside(o.location):
                out.add(o)


RELEASE = "2026-12-16.0"  # of Overture Maps
SMALL = ((900, 90), (1500, 260), (2600, 700))  # beyond so many metres, smaller buildings are not drawn. As in build_tour.neighbours


def fetch_buildings(work: Path) -> None:
    import duckdb

    base = duckdb.connect()
    base.execute("install httpfs; load httpfs; install spatial; load spatial; set s3_region = 'us-west-2'")
    base.execute(
        f"""copy (select sources[1].dataset as source, ST_AsWKB(geometry) as shape, bbox.xmin as x0, bbox.ymin as y0, bbox.xmax as x1, bbox.ymax as y1
        from read_parquet('s3://overturemaps-us-west-2/release/{RELEASE}/theme=buildings/type=building/*.parquet')
        where bbox.xmin > 126.7 and bbox.xmax < 127.25 and bbox.ymin > 37.37 and bbox.ymax < 37.76 and sources[1].dataset <> 'OpenStreetMap') to '{(work / "buildings.parquet").as_posix()}' (format parquet)"""
    )


def houses(found: dict[str, list], work: Path) -> list[Polygon]:
    """The buildings that the map lacks, in metres from tile 0,0."""
    import duckdb
    import shapely

    xy = np.array([p for _, p in found["points"]])
    (south, west), (north, east) = BASE.back(*xy.min(axis=0)), BASE.back(*xy.max(axis=0))
    rows = duckdb.sql(f"select shape from '{(work / 'buildings.parquet').as_posix()}' where x0 > {west} and x1 < {east} and y0 > {south} and y1 < {north}").fetchall()
    all_ = shapely.from_wkb([bytes(r[0]) for r in rows])
    all_ = shapely.transform(all_, lambda c: np.column_stack([(c[:, 0] - BASE.lng) * BASE.kx, (c[:, 1] - BASE.lat) * BASE.ky]))
    all_ = shapely.get_parts(shapely.make_valid(all_))
    all_ = all_[(shapely.get_type_id(all_) == 3) & (shapely.area(all_) > 25)]
    known = [(t, one.shape(p)) for _, t, p in found["areas"]]
    built = [s for t, s in known if t.get("building", "no") != "no"]
    homes = [s for t, s in known if t.get("building") == "apartments"]
    tree = shapely.STRtree(homes)
    # a complex that was built after the picture was taken, or is being built now: what stood there before is gone
    renewed = [s for t, s in known if "building" not in t and (t.get("landuse") == "construction" or t.get("landuse") == "residential" and len(tree.query(s, "contains")) > 2)]
    gone = shapely.STRtree(all_).query([s.buffer(1) for s in built] + renewed + [s for t, s in known if t.get("natural") == "water"], "intersects")[1]
    ways = [LineString(line).buffer(2) for t, line, _ in found["lines"] if t.get("highway") in ROADS and not t.get("tunnel") and not t.get("bridge")]
    gone = np.concatenate([gone, shapely.STRtree(all_).query(ways, "intersects")[1]])
    crowd = np.bincount(tree.query(all_, "dwithin", 30)[0], minlength=len(all_))  # among the blocks of a complex without an outline
    kept = np.ones(len(all_), dtype=bool)
    kept[gone] = False
    return list(all_[kept & (crowd < 2)])


class Region:
    """All that the map has, in metres from tile 0,0, with the box round each thing to find it quickly."""

    def __init__(self, found: dict[str, list]):
        self.found = found
        rings = {"areas": lambda o: [c for outer, _ in o[2] for c in outer], "lines": lambda o: o[1], "points": lambda o: [o[1]]}
        self.boxes = {}
        for kind, points in rings.items():
            rows = np.empty((len(found[kind]), 4))
            for n, o in enumerate(found[kind]):
                xy = np.array(points(o))
                rows[n] = *xy.min(axis=0), *xy.max(axis=0)
            self.boxes[kind] = rows
        more = found.get("houses", [])
        self.houses = np.array([(*h.representative_point().coords[0], h.area) for h in more]).reshape(-1, 3)

    def around(self, x: float, y: float, reach: float = MARGIN) -> dict[str, list]:
        """What lies within reach, in metres from x, y."""
        move = lambda line: [(a - x, b - y) for a, b in line]
        near = {k: np.flatnonzero((b[:, 0] < x + reach) & (b[:, 2] > x - reach) & (b[:, 1] < y + reach) & (b[:, 3] > y - reach)) for k, b in self.boxes.items()}
        far = np.hypot(self.houses[:, 0] - x, self.houses[:, 1] - y)
        seen = far < reach
        for metres, least in SMALL:
            seen &= (far < metres) | (self.houses[:, 2] >= least)
        more = [("s", {"building": "yes"}, [(move(self.found["houses"][n].exterior.coords), [])]) for n in np.flatnonzero(seen)]
        return {
            "areas": more + [(i, t, [(move(outer), [move(h) for h in holes]) for outer, holes in p]) for i, t, p in (self.found["areas"][n] for n in near["areas"])],
            "lines": [(t, move(p), nodes) for t, p, nodes in (self.found["lines"][n] for n in near["lines"])],
            "points": [(t, (p[0] - x, p[1] - y)) for t, p in (self.found["points"][n] for n in near["points"])],
        }


def place_of(found: dict[str, list], i: int, j: int, district: str) -> one.Place:
    """What build_tour.py wants to be told by hand, as far as the map has it."""
    lat, lng = BASE.back(i * STEP, j * STEP)
    home = one.PLACES[HOME]
    within = outline(district).buffer(60)  # a tile on the border is not named after a town on the other side
    towns = [(math.hypot(*p), t["name"]) for t, p in found["points"] if within.contains(Point(p[0] + i * STEP, p[1] + j * STEP)) and t.get("place") in ("quarter", "neighbourhood", "suburb") and re.fullmatch(r"[가-힣]+\d*(동|가)", t.get("name", ""))]
    dong = min(towns, default=(0, district))[1]
    stations = {t["name"].removesuffix("역"): (p, t) for t, p in found["points"] if t.get("railway") == "station" and t.get("name") and (t.get("subway") == "yes" or t.get("station") in ("subway", "light_rail"))}
    doors = [(t["description"].split("역")[0], t["ref"], p) for t, p in found["points"] if t.get("railway") == "subway_entrance" and t.get("ref") and "역" in t.get("description", "") and max(map(abs, p)) < 520]
    here = {s: [r for n, r, _ in doors if n == s] for s in {n for n, *_ in doors} if s in stations}
    station = max(here, key=lambda s: (len(here[s]), -math.hypot(*stations[s][0])), default="")
    line = LINES.get((re.findall(r"[1-9D]", stations[station][1].get("ref", "")) or ["2"])[0], LINES["2"]) if station else ("", "", "#888888")
    return one.Place(
        f"{dong}", lat, lng, "", dong=f"{district} {dong}", station=station, line=line, exits=tuple(here.get(station, ())), embankment=home.embankment, yard=(-540, -540, 1080),
        looks=home.looks,
    )


def row_of(found: dict[str, list], place: one.Place, i: int, j: int) -> dict:
    """What the list says of a tile. away: how far its station is, in metres."""
    spots = [math.hypot(*p) for t, p in found["points"] if place.station and t.get("railway") == "station" and t.get("name", "").removesuffix("역") == place.station]
    return {"at": [i, j], "name": place.name, "dong": place.dong, "station": place.station, "away": round(min(spots, default=0))}


region: Region | None = None  # in each worker
trade: tuple[list[tuple], str] | None = None


def wake(found: Path, shops: Path | None) -> None:
    global region, trade
    region = Region(pickle.loads(found.read_bytes()))
    trade = pickle.loads(shops.read_bytes()) if shops else None


def tile(i: int, j: int, district: str, work: Path) -> tuple[str, dict, float]:
    start = time.time()
    found = region.around(i * STEP, j * STEP)
    place = place_of(found, i, j, district)
    model = one.build(found, place, work, trade, say=lambda text: None)
    name = f"{i}_{j}"
    (OUT / f"{name}.json.br").write_bytes(packed(model))
    return name, row_of(found, place, i, j), time.time() - start


def write_list() -> int:
    """tiles.json: every tile there is, whichever district wrote it."""
    rows = {}
    for part in sorted(OUT.glob("*.part.json")):
        rows |= json.loads(part.read_text(encoding="utf-8"))
    rows = {k: v for k, v in rows.items() if (OUT / f"{k}.json.br").exists()}
    (OUT / "tiles.json").write_text(json.dumps({"step": STEP, "home": HOME, "tiles": dict(sorted(rows.items()))}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(rows)


def main() -> None:
    if sys.argv[1:2] == ["cut"]:
        cut(Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4]))
        return
    if sys.argv[1:2] == ["buildings"]:
        fetch_buildings(Path(sys.argv[2]))
        return
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ask.add_argument("district", choices=CODES)
    ask.add_argument("work", type=Path)
    ask.add_argument("shops", type=Path, nargs="?")
    ask.add_argument("--only", nargs="*", default=[])
    ask.add_argument("--jobs", type=int, default=6)
    todo = ask.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    kept = todo.work / f"{CODES[todo.district]}.pickle"
    if not kept.exists():
        found = one.read(todo.work / f"{CODES[todo.district]}.osm.pbf", BASE)
        kept.write_bytes(pickle.dumps(found | {"houses": houses(found, todo.work)}))
    stores = todo.work / f"{CODES[todo.district]}.shops" if todo.shops else None
    if stores and not stores.exists():
        x0, y0, x1, y1 = outline(todo.district).bounds
        (south, west), (north, east) = BASE.back(x0 - 2 * STEP, y0 - 2 * STEP), BASE.back(x1 + 2 * STEP, y1 + 2 * STEP)
        stores.write_bytes(pickle.dumps(one.stock(todo.shops, west, south, east, north)))
    part = OUT / f"{CODES[todo.district]}.part.json"
    rows = json.loads(part.read_text(encoding="utf-8")) if part.exists() else {}
    asked = [tuple(int(v) for v in t.split(",")) for t in todo.only]
    want = asked or [t for t in tiles_of(todo.district) if t != (0, 0) and "{}_{}".format(*t) not in rows]
    print(len(want), "tiles", flush=True)
    failed = []
    with ProcessPoolExecutor(min(todo.jobs, max(1, len(want))), initializer=wake, initargs=(kept, stores)) as pool:
        jobs = {pool.submit(tile, i, j, todo.district, todo.work): (i, j) for i, j in want}
        for job in as_completed(jobs):
            try:
                name, row, took = job.result()
            except Exception as error:  # the others go on
                failed.append(jobs[job])
                print(jobs[job], "failed:", type(error).__name__, error, flush=True)
                continue
            rows[name] = row
            part.write_text(json.dumps(dict(sorted(rows.items())), ensure_ascii=False, indent=0), encoding="utf-8")
            print(f"{name:8} {row['dong']} {row['station']}  {(OUT / f'{name}.json.br').stat().st_size // 1024} KB  {took:.0f} s", flush=True)
    print(write_list(), "tiles in the list")
    if failed:
        raise SystemExit(f"not built: {failed}")


if __name__ == "__main__":
    main()
