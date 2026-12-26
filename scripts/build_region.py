"""Builds a whole district for the 3D 임장, tile by tile: web_mobile/assets/tour/t/<tile>.json.br and the list of them, tiles.json

    pip install osmium shapely pillow brotli pyshp pyproj
    python scripts/build_region.py register work AL_D010_11_*.zip AL_D010_41_*.zip        once: the buildings of the state, see tour_register.py
    python scripts/build_region.py cut south-korea.osm.pbf 서초구 work       once per district: cuts it out of the extract, about two minutes
    python scripts/build_region.py levels work tiles        once, and after a change of the map: the line and height of all bridges and fast roads, a quarter of an hour
    python scripts/build_region.py 서초구 work [shops.zip] [--only 1,-1 2,0] [--jobs 6]
    python scripts/build_region.py ground work old-tiles [--only 1,-1] [--jobs 4]      after a change of the ground only: all tiles, 8 s each
    python scripts/build_region.py decks work old-tiles [--only 1,-1] [--jobs 4]       after a change of the bridges or the paths by the water only

The tiles are squares of STEP metres, counted from 아크로리버파크, which is tile 0,0 and stays the model that build_tour.py
makes with its hand-written facades. A model reaches beyond its square on every side, so the one next door takes over
before the detail ends. Districts can be built one by one or at the same time: a tile on a border belongs to the district
that has most of it, and the list is put together from what each district wrote.

OpenStreetMap has the streets, the complexes and the big buildings of Seoul, but in many quarters hardly any of the houses
between them, and few floors. The buildings therefore come from the state's register.

A tile that is there already is left alone unless --only names it, so a build that was stopped goes on where it was.
"""

from __future__ import annotations

import argparse
import json
import os

for many in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):  # before numpy: each worker would keep room for every core
    os.environ.setdefault(many, "1")
import math
import pickle
import re
import sys
import time
from concurrent.futures import FIRST_COMPLETED, ProcessPoolExecutor, wait
from pathlib import Path

import numpy as np
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union

import build_tour as one
import tour_register
from tour_fold import packed, unfold

STEP = 800  # metres from one tile to the next
HOME = "107613"  # the model of tile 0,0
MARGIN = 6500  # metres of the surroundings that a model needs
OUT = Path(os.environ.get("TOUR_TILES") or one.OUT / "t")  # another folder to build in while this one is being released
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


SMALL = ((400, 45), (900, 90), (1300, 260), (2300, 700))  # beyond so many metres, smaller buildings are not drawn. Stricter than build_tour.neighbours: quarters of small houses have thousands of them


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
        size = lambda o: abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(o[2][0][0], o[2][0][0][1:]))) / 2
        self.small = np.array([size(o) if o[1].get("building", "no") != "no" and len(o[2]) == 1 else 1e9 for o in found["areas"]])  # of the buildings

    def around(self, x: float, y: float, reach: float = MARGIN, light: bool = False) -> dict[str, list]:
        """What lies within reach, in metres from x, y. light: without the houses and the single points further off, which no bridge asks for."""
        move = lambda line: [(a - x, b - y) for a, b in line]
        near = {k: np.flatnonzero((b[:, 0] < x + reach) & (b[:, 2] > x - reach) & (b[:, 1] < y + reach) & (b[:, 3] > y - reach)) for k, b in self.boxes.items()}
        x0, y0, x1, y1 = self.boxes["areas"][near["areas"]].T
        far, size = np.hypot(np.maximum(np.maximum(x0 - x, x - x1), 0), np.maximum(np.maximum(y0 - y, y - y1), 0)), self.small[near["areas"]]
        seen = np.all([(far < metres) | (size >= least) for metres, least in SMALL], axis=0)
        if light:
            seen &= (far < 900) | (size == 1e9)
            spots = self.boxes["points"][near["points"]]
            near["points"] = near["points"][(abs(spots[:, 0] - x) < 2500) & (abs(spots[:, 1] - y) < 2500)]
        near["areas"] = near["areas"][seen]
        return {
            "areas": [(i, t, [(move(outer), [move(h) for h in holes]) for outer, holes in p]) for i, t, p in (self.found["areas"][n] for n in near["areas"])],
            "lines": [(t, move(p), nodes) for t, p, nodes in (self.found["lines"][n] for n in near["lines"])],
            "points": [(t, (p[0] - x, p[1] - y)) for t, p in (self.found["points"][n] for n in near["points"])],
        }


def needed(areas: list, spots: list[tuple[int, int]]) -> list:
    """Without the buildings that no tile of the district draws: most of them, and each worker holds the whole list."""
    middle = np.array(spots, dtype=float) * STEP
    out, small = [], []
    for o in areas:
        ring = o[2][0][0]
        if o[1].get("building", "no") == "no" or len(o[2]) > 1:
            out.append(o)
            continue
        size = abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(ring, ring[1:]))) / 2
        reach = next((metres for metres, least in SMALL if size < least), None)
        if reach is None:
            out.append(o)
        else:
            small.append((o, *ring[0], reach + 60))
    if small:
        x, y, reach = np.array([s[1:] for s in small]).T
        seen = np.zeros(len(small), dtype=bool)
        for a, b in middle:
            seen |= np.hypot(x - a, y - b) < reach
        out += [s[0] for s, k in zip(small, seen) if k]
    return out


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
        f"{dong}", lat, lng, "", dong=f"{district} {dong}", station=station, line=line, exits=tuple(here.get(station, ())), embankment=home.embankment, yard=(-540, -540, 1080), offset=(i * STEP, j * STEP),
        looks=home.looks,
        # the tile with the grounds made by hand keeps what was measured there
        **({"widths": {name: home.widths[name] for name in ("신반포로15길", "신반포로16길")}, "zones": home.zones, "drives": home.drives, "squares": home.squares, "groves": home.groves} if (i, j) == (0, 0) else {}),
        **(one.beside(home, i * STEP, j * STEP) if max(abs(i), abs(j)) < 3 else {}),
    )


def row_of(found: dict[str, list], place: one.Place, i: int, j: int) -> dict:
    """What the list says of a tile. away: how far its station is, in metres."""
    spots = [math.hypot(*p) for t, p in found["points"] if place.station and t.get("railway") == "station" and t.get("name", "").removesuffix("역") == place.station]
    return {"at": [i, j], "name": place.name, "dong": place.dong, "station": place.station, "away": round(min(spots, default=0))}


# in each worker
trade: tuple[list[tuple], str] | None = None


def wake(shops: Path | None) -> None:
    global trade
    if shops:
        trade = pickle.loads(shops.read_bytes())


def tile(found: bytes, i: int, j: int, district: str, work: Path) -> tuple[str, dict, float]:
    start = time.time()
    found = pickle.loads(found)
    place = place_of(found, i, j, district)
    model = one.build(found, place, work, trade, say=lambda text: None)
    name = f"{i}_{j}"
    (OUT / f"{name}.json.br").write_bytes(packed(model))
    return name, row_of(found, place, i, j), time.time() - start


def lift(found: bytes, i: int, j: int, district: str, work: Path, old: Path, again=one.lifted) -> tuple[str, float]:
    import brotli

    start, name = time.time(), f"{i}_{j}.json.br"
    found = pickle.loads(found)
    model = unfold(json.loads(brotli.decompress((old / name).read_bytes())))
    (OUT / name).write_bytes(packed(again(model, found, place_of(found, i, j, district), work)))
    return name, time.time() - start


def lift_all(what: str, argv: list[str]) -> None:
    """Puts the tiles of another folder on new ground, or gives them new bridges only. A tile that is in OUT already is left alone unless --only names it."""
    ask = argparse.ArgumentParser(prog=f"build_region.py {what}")
    ask.add_argument("work", type=Path)
    ask.add_argument("old", type=Path)
    ask.add_argument("--only", nargs="*", default=[])
    ask.add_argument("--jobs", type=int, default=4)
    todo = ask.parse_args(argv)
    if OUT.resolve() == todo.old.resolve():
        raise SystemExit("set TOUR_TILES to another folder: the old tiles are the way back")
    OUT.mkdir(parents=True, exist_ok=True)
    only = {t.strip().replace(",", "_") for t in todo.only}
    for district, code in CODES.items():
        part = todo.old / f"{code}.part.json"
        if not part.exists():
            continue
        (OUT / part.name).write_bytes(part.read_bytes())
        rows = [*json.loads(part.read_text(encoding="utf-8")), *(["0_0"] if district == "서초구" else [])]  # that one is not in the list, it has its own model
        names = [n for n in rows if (todo.old / f"{n}.json.br").exists() and (n in only if only else not (OUT / f"{n}.json.br").exists())]
        if not names:
            continue
        region = Region(pickle.loads((todo.work / f"{code}.pickle").read_bytes()))
        with ProcessPoolExecutor(min(todo.jobs, len(names))) as pool:
            jobs = set()
            while jobs or names:
                while names and len(jobs) < todo.jobs + 1:
                    i, j = map(int, names.pop().split("_"))
                    jobs.add(pool.submit(lift, pickle.dumps(region.around(i * STEP, j * STEP, light=what == "decks")), i, j, district, todo.work, todo.old, one.relaid if what == "decks" else one.lifted))
                done, jobs = wait(jobs, return_when=FIRST_COMPLETED)
                for job in done:
                    print(*(f"{v:.0f} s" if isinstance(v, float) else v for v in job.result()), flush=True)
    print(write_list(), "tiles in the list")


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
    if sys.argv[1:2] == ["register"]:
        edges = np.array([outline(d).bounds for d in CODES])
        reach = (*(edges[:, :2].min(axis=0) - MARGIN - STEP), *(edges[:, 2:].max(axis=0) + MARGIN + STEP))
        print(tour_register.collect([Path(p) for p in sys.argv[3:]], BASE, reach, Path(sys.argv[2]) / "register.pickle"), "buildings")
        return
    if sys.argv[1:2] == ["levels"]:
        import tour_level

        start = time.time()
        rows, shapes, _ = tour_level.work_out(Path(sys.argv[2]), Path(sys.argv[3]), CODES.values(), lambda text: print(f"{time.time() - start:5.0f} s  {text}", flush=True))
        (Path(sys.argv[2]) / "levels.pickle").write_bytes(pickle.dumps((rows, shapes)))
        return
    if sys.argv[1:2] in (["ground"], ["decks"]):
        lift_all(*sys.argv[1:2], sys.argv[2:])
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
        kept.write_bytes(pickle.dumps(found | {"areas": needed(tour_register.merge(found["areas"], todo.work / "register.pickle"), tiles_of(todo.district))}))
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
    region = Region(pickle.loads(kept.read_bytes()))  # here only: a worker gets what lies around its tile, a tenth of the memory
    with ProcessPoolExecutor(min(todo.jobs, max(1, len(want))), initializer=wake, initargs=(stores,)) as pool:
        jobs, left = {}, list(want)
        while jobs or left:
            while left and len(jobs) < todo.jobs + 1:
                i, j = left.pop(0)
                jobs[pool.submit(tile, pickle.dumps(region.around(i * STEP, j * STEP)), i, j, todo.district, todo.work)] = i, j
            job = next(iter(wait(jobs, return_when=FIRST_COMPLETED).done))
            at = jobs.pop(job)
            try:
                name, row, took = job.result()
            except Exception as error:  # the others go on
                failed.append(at)
                print(at, "failed:", type(error).__name__, error, str(error.__cause__ or "")[-700:], flush=True)
                continue
            rows[name] = row
            part.write_text(json.dumps(dict(sorted(rows.items())), ensure_ascii=False, indent=0), encoding="utf-8")
            print(f"{name:8} {row['dong']} {row['station']}  {(OUT / f'{name}.json.br').stat().st_size // 1024} KB  {took:.0f} s", flush=True)
    print(write_list(), "tiles in the list")
    if failed:
        raise SystemExit(f"not built: {failed}")


if __name__ == "__main__":
    main()
