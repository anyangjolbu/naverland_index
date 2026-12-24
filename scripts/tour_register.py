"""The buildings of Seoul and Gyeonggi for the tiles of the 3D 임장, from the state's GIS건물통합정보 (국토교통부, CC BY).

The outlines come from the state's topographic map, and the use, the floors, the height and the year from the building register.
The files need a login: V-World > 공간정보 다운로드 > GIS건물통합정보 > 서울특별시 (and 경기도), 전체데이터, SHP.
OpenStreetMap keeps the word where the register is behind (a new complex) and lends its names."""

from __future__ import annotations

import pickle
import re
import zipfile
from pathlib import Path

import numpy as np
import shapely

import build_tour as one

FIELDS = ("A8", "A13", "A16", "A24", "A25", "A26")  # use, day of the permit to use, height, name, block, floors
KINDS = {  # the first two figures of the use: the kind of building as OpenStreetMap would call it
    "01": "house", "02": "apartments", "03": "retail", "04": "retail", "Z3": "retail", "05": "civic", "06": "church", "07": "commercial", "09": "hospital", "10": "education",
    "14": "office", "15": "hotel", "16": "commercial", "24": "office",
}  # fmt: skip


NEW = r"디에이치|[래레]미안|아크로|자이|푸르지오|힐스테이트|롯데캐슬|[e이]편한|더샵|아이파크|센트레빌|SK ?뷰|써밋|르엘|호반|포레|파크|재건축|재개발|정비"


def collect(files: list[Path], frame: one.Frame, reach: tuple[float, float, float, float], out: Path) -> int:
    """Every building within reach (metres in the frame), as shapes and their tags."""
    import shapefile
    from pyproj import Transformer

    turn = Transformer.from_crs(5186, 4326, always_xy=True)
    (south, west), (north, east) = frame.back(reach[0], reach[1]), frame.back(reach[2], reach[3])
    x0, y0, x1, y1 = Transformer.from_crs(4326, 5186, always_xy=True).transform_bounds(west, south, east, north)
    shapes, rows = [], []
    for file in files:
        with zipfile.ZipFile(file) as pack:
            pack.extractall(out.parent / file.stem)
        name = next((out.parent / file.stem).glob("*.shp"))
        with shapefile.Reader(str(name.with_suffix("")), encoding="cp949", encodingErrors="replace") as table:
            records = table.iterRecords(fields=FIELDS)
            for s, r in zip(table.iterShapes(), records):
                if not s.points or s.bbox[2] < x0 or s.bbox[0] > x1 or s.bbox[3] < y0 or s.bbox[1] > y1:
                    continue
                parts = [*s.parts, len(s.points)]
                rings = [s.points[a:b] for a, b in zip(parts, parts[1:]) if b - a > 3]
                outer = [ring for ring in rings if shapely.is_ccw(shapely.linearrings(ring)) == False]  # noqa: E712  holes run the other way
                for ring in outer or rings[:1]:
                    shapes.append(ring)
                    rows.append(tuple(r))
    count = np.array([len(r) for r in shapes])
    lng, lat = turn.transform(*np.array([p for r in shapes for p in r]).T)
    at = np.column_stack([(lng - frame.lng) * frame.kx, (lat - frame.lat) * frame.ky])
    polygons = shapely.polygons(shapely.linearrings(at, indices=np.repeat(np.arange(len(count)), count)))
    good = shapely.is_valid(polygons)
    polygons[~good] = [max(one.pieces(shapely.make_valid(p)), key=lambda g: g.area, default=shapely.Polygon()) for p in polygons[~good]]
    kept = shapely.area(polygons) > 12
    out.write_bytes(pickle.dumps((shapely.to_wkb(polygons[kept]), [r for r, k in zip(rows, kept) if k])))
    return int(kept.sum())


def tags_of(row: tuple, area: float) -> dict[str, str]:
    use, day, height, name, block, floors = row
    kind, floors, tags = KINDS.get(use[:2], "yes"), int(floors or 0), {}
    if kind == "apartments" and 0 < floors < 6:
        kind = "terrace"  # 연립 and 다세대
    if kind == "education":
        kind = "school" if re.search(r"학교|유치원", f"{name}{block}") or floors < 7 and area > 700 else "yes"
    if not floors:  # sheds, and what the register does not know
        floors = 1 if area < 60 else 2 if area < 130 else 0
    story = 3.9 if kind in ("office", "hotel", "hospital", "commercial") else 3.7 if kind in ("retail", "church", "civic", "school") else 3.15 if kind == "apartments" else 3.0
    if floors:
        usual = floors * story + (2 if kind == "apartments" else 1)
        height = float(height or 0)
        tags = {"building:levels": str(floors), "height": f"{height if 0.75 * usual < height < 1.5 * usual else usual:.1f}"}  # some were typed wrongly
    if re.match(r"(19|20)\d\d", day or ""):
        tags["start_date"] = day[:4]
    name = (name or "").strip()
    if kind in ("apartments", "terrace") and re.search(r"\d+", block or ""):
        tags["name"] = re.search(r"\d+", block)[0] + "동"
    elif name and kind not in ("house", "terrace"):
        tags["name"] = name
    return {"building": kind, **tags}


def renewed(areas: list, shapes: np.ndarray, floors: np.ndarray, size: np.ndarray) -> tuple[list, set[int], set[int], set[int]]:
    """The grounds that were built over after the register was drawn: their buildings on the map are right, and the register still has the old ones.
    Gives the grounds, the buildings of the map to keep, the grounds that lie bare, and those buildings of the register that are gone."""
    grounds = [(n, one.shape(p)) for n, (_, t, p) in enumerate(areas) if "building" not in t and (t.get("landuse") == "construction" or t.get("landuse") == "residential" and t.get("name"))]
    blocks = [n for n, (_, t, _) in enumerate(areas) if t.get("building") in one.HOMES]
    drawn = np.array([one.shape(areas[n][2]) for n in blocks], dtype=object)
    inside, old, tree = shapely.STRtree(shapely.point_on_surface(drawn)), shapely.STRtree(shapely.point_on_surface(shapes)), shapely.STRtree(shapes)
    found, keep, bare, gone = [], set(), set(), set()
    for n, ground in grounds:
        tags = areas[n][1]
        there, stale = inside.query(ground, "contains"), old.query(ground, "contains")
        if tags["landuse"] == "construction":
            gone.update(stale.tolist())
            continue
        if ground.area < 9000 or not len(stale):
            continue
        if len(there) >= 2:
            same = 0  # blocks that both have
            for block in drawn[there]:
                k = tree.query(block, "intersects")
                both = shapely.area(shapely.intersection(shapes[k], block))
                same += len(k) > 0 and (both / (size[k] + block.area - both)).max() > 0.35
            if same < 0.4 * len(there):
                found.append(n)
                keep.update(blocks[k] for k in there)
                gone.update(stale.tolist())
        elif re.search(NEW, tags["name"]) and floors[stale].max() < 6 and len(stale) > 8:
            bare.add(n)
            gone.update(stale.tolist())
    return found, keep, bare, gone


def merge(areas: list, path: Path) -> list:
    """The areas of the map with the buildings of the register. Both in metres from the same point."""
    shapes, rows = pickle.loads(path.read_bytes())
    reg = shapely.from_wkb(shapes)
    seen = shapely.box(*np.array([(min(x for x, _ in o), min(y for _, y in o), max(x for x, _ in o), max(y for _, y in o)) for _, _, p in areas for o, _ in p if len(o) < 40]).T)
    x0, y0, x1, y1 = shapely.total_bounds(seen)
    near = shapely.intersects(reg, shapely.box(x0, y0, x1, y1))
    reg, rows = reg[near], [r for r, k in zip(rows, near) if k]
    size = shapely.area(reg)
    tags = [tags_of(r, a) for r, a in zip(rows, size)]
    floors = np.array([int(t.get("building:levels", 0)) for t in tags])
    kept = np.ones(len(reg), dtype=bool)
    tree = shapely.STRtree(reg)

    a, b = tree.query(reg, "intersects")  # the register has some buildings twice, or an old one below the new one
    a, b = a[a != b], b[a != b]
    covered = shapely.area(shapely.intersection(reg[a], reg[b])) > 0.6 * size[a]
    a, b = a[covered], b[covered]
    kept[a[(floors[a] < floors[b]) | (floors[a] == floors[b]) & ((size[a] < size[b]) | (size[a] == size[b]) & (a > b))]] = False

    fresh, stay, bare, gone = renewed(areas, reg, floors, size)
    print(len(fresh), "complexes newer than the register:", ", ".join(areas[n][1]["name"] for n in fresh))
    print("bare:", ", ".join(areas[n][1]["name"] for n in bare))
    kept[list(gone)] = False
    town = [n for n, (_, t, _) in enumerate(areas) if t.get("building", "no") != "no"]
    known = np.array([one.shape(areas[n][2]) for n in town], dtype=object)
    drop = set()
    a, b = tree.query(known, "intersects")
    common = shapely.area(shapely.intersection(known[a], reg[b]))
    for n in np.unique(a):
        mine, old = areas[town[n]][1], b[(a == n) & kept[b]]
        share = common[(a == n) & kept[b]]
        whole, levels = known[n].area, one.number(mine.get("building:levels")) or 0
        deep = old[share > 0.4 * size[old]]
        if town[n] in stay or share.sum() < 0.35 * whole:
            continue
        if mine.get("building") in one.HOMES and levels > 7 and (not len(deep) or floors[deep].max() < 6):  # built after the register was drawn
            kept[deep] = False
            continue
        if mine.get("building") == "roof":
            continue
        drop.add(town[n])
        if len(deep):
            best = deep[np.argmax(size[deep])]
            if mine.get("name") and size[best] > 0.3 * whole:
                tags[best]["name"] = mine["name"]
            if mine.get("building") in one.SCHOOLS and tags[best]["building"] in ("yes", "civic"):
                tags[best]["building"] = mine["building"]
            if not floors[best] and levels:
                tags[best] |= {k: mine[k] for k in ("building:levels", "height") if k in mine}

    out = []
    for n, (i, t, p) in enumerate(areas):
        if n in stay and not t.get("building:levels"):  # nobody has counted them: as high as such complexes are
            t = {**t, "building:levels": str(21 + int(one.shape(p).area * 7) % 9)}
        if n in stay:
            t = {"start_date": "2020", **t}
        if n in bare:  # the site is drawn with what is being built there
            t = {**t, "landuse": "construction"}
        if n not in drop:
            out.append((i, t, p))
    for n in np.flatnonzero(kept):
        out.append((f"r{n}", tags[n], [(list(reg[n].exterior.coords), [])]))
    return out
