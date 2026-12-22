"""Builds web_mobile/assets/subway.json (lines, stations, exits) from OpenStreetMap.

    python scripts/build_subway.py              download and build, needed only when a line or station opens
    python scripts/build_subway.py --raw DIR    keep the downloads in DIR and reuse them

The data is (c) OpenStreetMap contributors, ODbL. The map has to say so.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "web_mobile" / "assets" / "subway.json"
SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
MAX_AGE = timedelta(days=30)  # the mirrors are sometimes months behind
VIEW, CLIP = "37.16,126.45,37.75,127.55", "37.10,126.40,37.85,127.62"  # south,west,north,east
RAIL = r'relation["type"="route"]'
QUERIES = {
    "lines": f"""[out:json][timeout:120];
({RAIL}["route"~"^(subway|light_rail)$"]({VIEW});
 {RAIL}["route"="train"]["name"~"경의|경춘|수인|신분당|공항철도|서해선|경강선|광역급행|GTX"]({VIEW}););
out body geom({CLIP});""",
    "stations": f"""[out:json][timeout:90];
(nwr["railway"~"^(station|halt)$"]({CLIP}); node["railway"="subway_entrance"]({CLIP}););
out center;""",
}

# name, badge, official colour, pattern for the OSM route names. The order is the order of the badges.
LINES = [
    ("1호선", "1", "#0052A4", r"수도권 전철 1호선"),
    ("2호선", "2", "#00A84D", r"서울 지하철 2호선"),
    ("3호선", "3", "#EF7C1C", r"전철 3호선"),
    ("4호선", "4", "#00A5DE", r"전철 4호선"),
    ("5호선", "5", "#996CAC", r"지하철 5호선"),
    ("6호선", "6", "#CD7C2F", r"지하철 6호선"),
    ("7호선", "7", "#747F00", r"지하철 7호선"),
    ("8호선", "8", "#E6186C", r"지하철 8호선"),
    ("9호선", "9", "#BDB092", r"지하철 9호선"),
    ("신분당선", "신분당", "#D4003B", r"신분당선"),
    ("수인분당선", "수인분당", "#F5A200", r"수인·분당선"),
    ("경의중앙선", "경의중앙", "#77C4A3", r"경의·중앙선"),
    ("공항철도", "공항", "#0090D2", r"공항철도 일반열차"),
    ("GTX-A", "GTX-A", "#9A6292", r"광역급행|GTX"),
    ("경춘선", "경춘", "#0C8E72", r"경춘선"),
    ("서해선", "서해", "#81A914", r"서해선:"),
    ("경강선", "경강", "#003DA5", r"경강선"),
    ("우이신설선", "우이신설", "#B7C452", r"우이신설선"),
    ("신림선", "신림", "#6789CA", r"신림선"),
    ("김포골드라인", "김포골드", "#A17E46", r"김포 골드라인"),
    ("용인경전철", "용인", "#509F22", r"용인 경전철"),
    ("의정부경전철", "의정부", "#FDA600", r"^의정부경전철: (발곡|탑석) → (발곡|탑석)"),
    ("인천1호선", "인천1", "#7CA8D5", r"인천 도시철도 1호선"),
    ("인천2호선", "인천2", "#ED8B00", r"인천 도시철도 2호선"),
]

SAME_TRACK_M = 80  # the two directions of a line, and branches where they still run together
MIN_BRANCH_M = 300
TOLERANCE_M = 5
STOP_TO_STATION_M = 450
EXIT_TO_STATION_M = 450
SAME_STATION_M = 700  # nodes of one name closer than this are one station with a transfer

Point = tuple[float, float]  # lat, lng


def position(element: dict) -> Point:
    """A few stations are drawn as buildings, not points. Those come with a centre."""
    at = element.get("center", element)
    return at["lat"], at["lon"]


def metres(a: Point, b: Point) -> float:
    x = (b[1] - a[1]) * 111_320 * math.cos(math.radians((a[0] + b[0]) / 2))
    return math.hypot(x, (b[0] - a[0]) * 110_950)


def download(name: str, query: str) -> bytes:
    """The public servers are often full, so take turns and wait longer each round."""
    for attempt in range(12):
        url = SERVERS[attempt % len(SERVERS)]
        request = urllib.request.Request(
            url, urllib.parse.urlencode({"data": query}).encode(), {"User-Agent": "subway-overlay-build/1.0"}
        )
        try:
            raw = urllib.request.urlopen(request, timeout=150).read()
            answer = json.loads(raw)
            as_of = datetime.fromisoformat(answer["osm3s"]["timestamp_osm_base"])
            if answer["elements"] and datetime.now(timezone.utc) - as_of < MAX_AGE:
                return raw
            problem = f"{len(answer['elements'])} elements, data of {as_of:%Y-%m-%d}"
        except (OSError, ValueError) as e:
            problem = f"{type(e).__name__}: {e}"
        print(f"{name}: {url}: {problem[:100]}", file=sys.stderr)
        time.sleep(5 * 2 ** (attempt // len(SERVERS)))
    raise SystemExit(f"{name}: no server answered. Try again later.")


# ── tracks ──────────────────────────────────────────────────────────────────


def join_ways(members: list[dict]) -> list[list[Point]]:
    """Consecutive ways of a route as long polylines. The clip leaves nulls, which end a piece."""
    pieces: list[list[Point]] = []
    for m in members:
        if m["type"] != "way" or not m.get("geometry") or m.get("role", "").startswith("platform"):
            continue
        runs: list[list[Point]] = [[]]
        for p in m["geometry"]:
            if p:
                runs[-1].append((p["lat"], p["lon"]))
            elif runs[-1]:
                runs.append([])
        for run in (r for r in runs if len(r) > 1):
            last = pieces[-1] if pieces else None
            if last and run[0] == last[-1]:
                last += run[1:]
            elif last and run[-1] == last[-1]:
                last += run[-2::-1]
            elif last and run[0] == last[0]:
                last.reverse()
                last += run[1:]
            elif last and run[-1] == last[0]:
                last.reverse()
                last += run[-2::-1]
            else:
                pieces.append(run)
    return pieces


def densify(line: list[Point], step: float = 40) -> list[Point]:
    out = [line[0]]
    for a, b in zip(line, line[1:]):
        n = max(1, math.ceil(metres(a, b) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out


class Near:
    """Answers whether a point lies close to anything added before."""

    def __init__(self, radius: float) -> None:
        self.radius = radius
        self.dlat = radius / 110_950
        self.dlng = radius / (111_320 * math.cos(math.radians(37.5)))
        self.cells: dict[tuple[int, int], list[Point]] = defaultdict(list)

    def _cell(self, p: Point) -> tuple[int, int]:
        return int(p[0] / self.dlat), int(p[1] / self.dlng)

    def add(self, points: list[Point]) -> None:
        for p in points:
            self.cells[self._cell(p)].append(p)

    def __contains__(self, p: Point) -> bool:
        i, j = self._cell(p)
        return any(
            metres(p, q) <= self.radius
            for di in (-1, 0, 1)
            for dj in (-1, 0, 1)
            for q in self.cells.get((i + di, j + dj), ())
        )


def tracks(routes: list[dict]) -> list[list[Point]]:
    """One drawable set of tracks for a line: the longest route, then only what other routes add to it."""
    candidates = [join_ways(r["members"]) for r in routes]
    candidates.sort(key=lambda ps: -sum(metres(a, b) for p in ps for a, b in zip(p, p[1:])))
    seen, out = Near(SAME_TRACK_M), []
    for pieces in candidates:
        fresh: list[list[Point]] = []
        for piece in pieces:
            run: list[Point] = []
            previous: Point | None = None
            for p in densify(piece):
                if p in seen:
                    if run:
                        fresh.append([*run, p])  # one shared point at each end keeps the branch connected
                    run = []
                else:
                    if not run and previous:
                        run.append(previous)
                    run.append(p)
                previous = p
            if run:
                fresh.append(run)
        fresh = [f for f in fresh if sum(metres(a, b) for a, b in zip(f, f[1:])) >= MIN_BRANCH_M]
        for f in fresh:
            seen.add(f)
        out += fresh
    return [simplify(t, TOLERANCE_M) for t in out]


def simplify(line: list[Point], tolerance: float) -> list[Point]:
    """Douglas-Peucker, without recursion because a line has thousands of points."""
    keep, stack = {0, len(line) - 1}, [(0, len(line) - 1)]
    while stack:
        first, last = stack.pop()
        a, b = line[first], line[last]
        k = math.cos(math.radians(a[0])) * 111_320
        bx, by = (b[1] - a[1]) * k, (b[0] - a[0]) * 110_950
        length = math.hypot(bx, by)
        worst, index = tolerance, None
        for i in range(first + 1, last):
            px, py = (line[i][1] - a[1]) * k, (line[i][0] - a[0]) * 110_950
            d = abs(px * by - py * bx) / length if length else math.hypot(px, py)
            if d > worst:
                worst, index = d, i
        if index is not None:
            keep.add(index)
            stack += [(first, index), (index, last)]
    return [line[i] for i in sorted(keep)]


# ── stations ────────────────────────────────────────────────────────────────


def station_name(tags: dict) -> str:
    name = re.sub(r"\s*\(.*?\)", "", tags.get("name:ko") or tags["name"]).strip()
    return name if name in ("서울역",) or not name.endswith("역") else name[:-1]


def group_stations(nodes: list[dict]) -> list[dict]:
    """Nodes of one name lying together, one node per line at a transfer, become one station."""
    out: list[dict] = []
    for n in nodes:
        name, at = station_name(n["tags"]), position(n)
        for s in out:
            if s["name"] == name and any(metres(at, q) <= SAME_STATION_M for q in s["nodes"]):
                s["nodes"].append(at)
                break
        else:
            out.append({"name": name, "nodes": [at], "lines": {}, "exits": []})
    return out


def nearest(stations: list[dict], at: Point, limit: float) -> dict | None:
    best = min(stations, key=lambda s: min(metres(at, q) for q in s["nodes"]))
    return best if min(metres(at, q) for q in best["nodes"]) <= limit else None


def encode(points: list[Point]) -> str:
    """Google's polyline encoding, 5 decimals (about a metre)."""
    out, before = [], (0, 0)
    for lat, lng in points:
        now = (round(lat * 1e5), round(lng * 1e5))
        for value in (now[0] - before[0], now[1] - before[1]):
            value = ~(value << 1) if value < 0 else value << 1
            while value >= 0x20:
                out.append(chr((0x20 | (value & 0x1F)) + 63))
                value >>= 5
            out.append(chr(value + 63))
        before = now
    return "".join(out)


def build(lines_raw: dict, stations_raw: dict) -> dict:
    nodes = stations_raw["elements"]
    stations = group_stations([n for n in nodes if n["tags"].get("railway") in ("station", "halt") and "name" in n["tags"]])
    lines = []
    for index, (name, badge, colour, pattern) in enumerate(LINES):
        routes = [r for r in lines_raw["elements"] if re.search(pattern, r["tags"].get("name", ""))]
        if not routes:
            raise SystemExit(f"{name}: no route matches {pattern!r}")
        paths = tracks(routes)
        lines.append({"name": name, "badge": badge, "color": colour, "paths": [encode(p) for p in paths]})
        for route in routes:
            for m in route["members"]:
                if m["type"] == "node" and "stop" in m.get("role", "") and m.get("lat"):
                    at = (m["lat"], m["lon"])
                    station = nearest(stations, at, STOP_TO_STATION_M)
                    if station:
                        station["lines"].setdefault(index, []).append(at)
                    else:
                        print(f"{name}: no station within {STOP_TO_STATION_M} m of {at}", file=sys.stderr)
        served = sorted(s["name"] for s in stations if index in s["lines"])
        km = sum(metres(a, b) for p in paths for a, b in zip(p, p[1:])) / 1000
        print(f"{name}: {len(served)} stations, {km:.0f} km in {len(paths)} pieces, {sum(map(len, paths))} points")

    stations = [s for s in stations if s["lines"]]
    for n in nodes:
        if n["tags"].get("railway") == "subway_entrance":
            station = nearest(stations, position(n), EXIT_TO_STATION_M)
            if station:
                station["exits"].append(position(n))

    rows = []
    for s in sorted(stations, key=lambda s: s["name"]):
        # The middle of the platforms: station nodes are often placed at one end or on a building.
        stops = [p for at in s["lines"].values() for p in at]
        centre = (sum(p[0] for p in stops) / len(stops), sum(p[1] for p in stops) / len(stops))
        rows.append([s["name"], round(centre[0], 5), round(centre[1], 5), sorted(s["lines"]), encode(s["exits"])])
    return {
        "source": "© OpenStreetMap contributors, ODbL",
        "as_of": lines_raw["osm3s"]["timestamp_osm_base"][:10],
        "lines": lines,
        "stations": rows,  # name, lat, lng, indexes into lines, exits
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--raw", type=Path, help="folder with (or for) lines.json and stations.json")
    raw_dir = parser.parse_args().raw
    raw = {}
    for name, query in QUERIES.items():
        file = raw_dir / f"{name}.json" if raw_dir else None
        if file and file.exists():
            raw[name] = json.loads(file.read_bytes())
            continue
        content = download(name, query)
        if file:
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_bytes(content)
        raw[name] = json.loads(content)
    data = build(raw["lines"], raw["stations"])
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    exits = sum(1 for s in data["stations"] if s[4])
    print(f"{OUT.name}: {OUT.stat().st_size / 1024:.0f} KB, {len(data['stations'])} stations ({exits} with exits)")


if __name__ == "__main__":
    main()
