"""Which complex every apartment building of Seoul belongs to, when it was built, how many floors it has and its number.

    python scripts/tour_homes.py data/tour_work/seoul

reads what build_region.py left there (<district>.pickle with the map and the register put together, register.pickle with
the names) and writes homes.json: {"names": [[name, year], ...], "blocks": [[x, y, floors, number, name], ...]}, metres from
the same point as the tiles. tour_pieces.py puts it into the pieces, and web_mobile/assets/tour-homes.js dresses the
buildings by it.
"""

from __future__ import annotations

import json
import pickle
import re
import statistics
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely

LEAST = 5  # floors
LOW = 4, 300  # floors and square metres of the low blocks that stand in an estate


def clean(name: str) -> str:
    name = re.sub(r"\s+", " ", name or "").strip()
    if "?" in name or "\ufffd" in name:  # broken when it was typed in
        return ""
    name = re.sub(r"\s*(제?\s*[가-힣A-Za-z0-9]{1,3}동)$", "", name)
    return re.sub(r"\s*아파트(먼트)?$", "", name).strip()


def shape(polygons: list) -> shapely.Geometry:
    out = shapely.union_all([shapely.make_valid(shapely.Polygon(o)) for o, _ in polygons if len(o) > 3])
    return out


def district(path: Path, names: shapely.STRtree, called: list[tuple[str, str]]) -> list[tuple]:
    """Each apartment building as (x, y, floors, number, complex, year, ground)."""
    areas = pickle.loads(path.read_bytes())["areas"]
    homes, plots = [], []
    for _, tags, polygons in areas:
        kind, floors = tags.get("building", "no"), re.match(r"\d+", tags.get("building:levels", "") or "")
        if kind in ("apartments", "residential", "dormitory") and floors and int(floors[0]) >= LEAST:
            homes.append((tags, shape(polygons), int(floors[0])))
        elif kind == "terrace" and floors and int(floors[0]) >= LOW[0] and (ring := shape(polygons)).area > LOW[1]:
            homes.append((tags, ring, int(floors[0])))
        elif kind == "no" and tags.get("name") and (tags.get("landuse") == "residential" or "아파트" in tags["name"] or tags.get("residential")):
            plots.append((clean(tags["name"]), shape(polygons)))
    plots = [p for p in plots if p[0] and 1200 < p[1].area < 1.5e6]
    tree, out = shapely.STRtree([p for _, p in plots]), []
    for tags, ring, floors in homes:
        at = ring.representative_point()
        inside = min(tree.query(at, "within"), key=lambda k: plots[k][1].area, default=None)
        year = int((tags.get("start_date") or "0")[:4])
        near = names.query(at, "within")
        known = next((called[k] for k in near if called[k][0]), None)
        name = plots[inside][0] if inside is not None else ""
        if not name and known and (not year or abs(int(known[1][:4] or 0) - year) < 2):
            name = known[0]
        number = re.search(r"\d+", tags.get("name", "") or "")
        x0, y0, x1, y1 = ring.bounds
        out.append((round((x0 + x1) / 2, 1), round((y0 + y1) / 2, 1), floors, number[0] if number else "", name, year, inside))
    return out


def main() -> None:
    work = Path(sys.argv[1])
    shapes, rows = pickle.loads((work / "register.pickle").read_bytes())
    mine = [k for k, r in enumerate(rows) if r[0][:2] == "02" and int(r[5] or 0) >= LEAST]
    tree, called = shapely.STRtree(shapely.from_wkb(np.array(shapes, dtype=object)[mine])), [(clean(rows[k][3]), rows[k][1] or "0") for k in mine]
    seen: dict[tuple, tuple] = {}
    for path in sorted(work.glob("11*.pickle")):
        found = district(path, tree, called)
        print(path.stem, len(found), flush=True)
        for b in found:
            seen.setdefault((round(b[0]), round(b[1])), b)
    groups: dict[tuple, list] = defaultdict(list)  # the same name can stand for complexes far apart
    for b in seen.values():
        groups[(b[4], round(b[0] / 900), round(b[1] / 900)) if b[4] else ("", b[0], b[1])].append(b)
    names, blocks, index = [], [], {}
    for (name, *_), members in groups.items():
        years = [b[5] for b in members if b[5]]
        year = int(statistics.median(years)) if years else 0
        k = index.setdefault((name, year), len(index))
        if k == len(names):
            names.append([name, year])
        blocks += [[*b[:4], k] for b in members]
    (work / "homes.json").write_text(json.dumps({"names": names, "blocks": blocks}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(names), "names,", len(blocks), "buildings")


if __name__ == "__main__":
    main()
