"""Alleys that the map does not have, or has in the wrong place.

    python scripts/tour_lanes.py data/tour_work/seoul

puts what is written down here into every <district>.pickle of build_region.py that reaches there, and can be run again.
Afterwards build the tiles around with build_region.py --only. Metres from tile 0,0, read off the map of the city and
checked with the houses of the state's register, which lie on it to half a metre. How wide an alley is comes from the
walls beside it, unless it is written here.
"""

from __future__ import annotations

import pickle
import sys
from pathlib import Path

Line = list[tuple[float, float]]
REACH = 400  # metres: a district that has a street this near has the alley too

# name, width (0: from the walls), line. 막다른 골목은 안쪽 끝이 뒤에 온다
LANES: list[tuple[str, float, Line]] = [
    # 방배동, 방배천로와 도구로 사이
    ("서초대로", 0, [(-808, -2296), (-804.5, -2322), (-806.5, -2353), (-813.5, -2386)]),
    ("서초대로2길", 0, [(-862, -2463), (-900, -2462.3), (-933, -2460.5)]),
    ("도구로", 0, [(-673, -2453), (-686, -2459)]),
    ("", 2.4, [(-706, -2331), (-733, -2333)]),
    ("", 2.4, [(-706, -2344), (-728, -2346)]),
    ("방배천로4안길", 0, [(-938, -2752.5), (-901, -2753.8)]),
    ("", 2.6, [(-939, -2785), (-901, -2785.5)]),
    ("", 2.4, [(-940, -2819.5), (-908, -2820)]),
    ("", 0, [(-941, -2827), (-969, -2827)]),
    ("", 2.4, [(-883, -2825.5), (-896, -2825.5)]),
    ("방배천로2안길", 0, [(-884, -2834.5), (-839, -2834.5)]),
    ("청두곶9길", 2.6, [(-792.8, -2806), (-792.8, -2835)]),
    ("", 0, [(-820.5, -2805), (-822.5, -2863)]),
    ("", 0, [(-814, -2664.5), (-832, -2664.8), (-849, -2662.6)]),
    ("", 2.4, [(-813.5, -2656), (-797, -2656.5)]),
    ("도구로9길", 0, [(-676.5, -2649), (-679, -2631)]),
    ("", 0, [(-616, -2564), (-638, -2573)]),
    ("도구로", 0, [(-598, -2609), (-620, -2620)]),
    ("", 2.2, [(-628, -2682), (-616, -2700)]),
    ("", 2.2, [(-611, -2734), (-612, -2710)]),
]
ONEWAY: list[tuple[str, tuple[float, float]]] = [  # a street, and which way its cars go
    ("방배천로24길", (1, 0)),
]
GROUNDS: dict[str, Line] = {  # the true outline of a ground of the map
    "w624427135": [(-796.5, -2576), (-753, -2577.5), (-753.5, -2612), (-757, -2617), (-797.5, -2615.5)],  # 햇님어린이공원
}


def put(found: dict[str, list]) -> int:
    """Adds the alleys to the lines of a district. How many are there."""
    ends = [p for tags, line, *_ in found["lines"] if tags.get("highway") and "lane" not in tags for p in (line[0], line[-1])]
    mine = [(n, lane) for n, lane in enumerate(LANES) if any(abs(x - lane[2][0][0]) < REACH and abs(y - lane[2][0][1]) < REACH for x, y in ends)]
    lines = []
    for tags, line, *more in found["lines"]:
        if "lane" in tags:
            continue
        way = next((w for name, w in ONEWAY if tags.get("name") == name and tags.get("highway")), None)
        if way and tags.get("oneway") != "yes":
            tags = {**tags, "oneway": "yes"}
            if (line[-1][0] - line[0][0]) * way[0] + (line[-1][1] - line[0][1]) * way[1] < 0:
                line, more = line[::-1], [nodes[::-1] for nodes in more]
        lines.append((tags, line, *more))
    for n, (name, wide, line) in mine:
        tags = {"highway": "residential" if name else "service", "lane": str(n), **({"name": name} if name else {}), **({"width": str(wide)} if wide else {})}
        lines.append((tags, list(line), [-(9_000_000_000 + n * 100 + k) for k in range(len(line))]))
    found["lines"] = lines
    found["areas"] = [(key, tags, [([*GROUNDS[key], GROUNDS[key][0]], [])] if key in GROUNDS else shape) for key, tags, shape in found["areas"]]
    return len(mine)


def main() -> None:
    for path in sorted(Path(sys.argv[1]).glob("11*.pickle")):
        found = pickle.loads(path.read_bytes())
        if many := put(found):
            path.write_bytes(pickle.dumps(found))
            print(path.stem, many, "alleys", flush=True)


if __name__ == "__main__":
    main()
