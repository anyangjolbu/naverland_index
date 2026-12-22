"""The map files are built by hand with scripts/build_subway.py and build_basemap.py. These catch a bad build."""

import json
import math
import re
from collections import defaultdict

import pytest

from server.config import WEB_MOBILE_DIR

ASSETS = WEB_MOBILE_DIR / "assets"


def decode(text: str) -> list[tuple[float, float]]:
    values, i = [], 0
    while i < len(text):
        bits = shift = 0
        while True:
            b = ord(text[i]) - 63
            i += 1
            bits |= (b & 31) << shift
            shift += 5
            if b < 32:
                break
        values.append(~(bits >> 1) if bits & 1 else bits >> 1)
    points, lat, lng = [], 0, 0
    for dlat, dlng in zip(values[::2], values[1::2]):
        lat, lng = lat + dlat, lng + dlng
        points.append((lat / 1e5, lng / 1e5))
    return points


def metres(a, b) -> float:
    return math.hypot((b[1] - a[1]) * 88_300, (b[0] - a[0]) * 110_950)


@pytest.fixture(scope="module")
def subway() -> dict:
    return json.loads((ASSETS / "subway.json").read_text(encoding="utf-8"))


def lines_at(subway: dict, name: str) -> list[set[str]]:
    return [{subway["lines"][i]["name"] for i in s[3]} for s in subway["stations"] if s[0] == name]


@pytest.mark.parametrize(
    ("name", "lines"),
    [
        ("잠실", {"2호선", "8호선"}),
        ("고속터미널", {"3호선", "7호선", "9호선"}),
        ("왕십리", {"2호선", "5호선", "경의중앙선", "수인분당선"}),
        ("판교", {"신분당선", "경강선"}),
        ("수서", {"3호선", "수인분당선", "GTX-A"}),
        ("부천시청", {"7호선"}),  # drawn as a building in OpenStreetMap, not as a point
    ],
)
def test_known_stations_have_their_lines(subway, name, lines):
    assert lines_at(subway, name) == [lines]


def test_stations_of_one_name_that_lie_apart_stay_apart(subway):
    assert sorted(map(sorted, lines_at(subway, "신촌"))) == [["2호선"], ["경의중앙선"]]
    assert len(lines_at(subway, "양평")) == 2


def test_every_line_is_drawn_and_has_stations(subway):
    assert len(subway["lines"]) == 24
    served = {i for s in subway["stations"] for i in s[3]}
    for i, line in enumerate(subway["lines"]):
        assert i in served, line["name"]
        assert re.fullmatch(r"#[0-9A-F]{6}", line["color"]), line["name"]
        assert all(len(decode(path)) > 1 for path in line["paths"]), line["name"]


def test_exits_lie_by_their_station_and_names_are_plain_text(subway):
    assert len(subway["stations"]) > 600
    for name, lat, lng, on, exits in subway["stations"]:
        assert on, name
        assert not re.search(r"[<>&\"']", name), name  # names go into the page as they are
        assert all(metres((lat, lng), e) < 700 for e in decode(exits)), name


def test_every_complex_has_a_station_in_reach(subway):
    stations = [(s[1], s[2]) for s in subway["stations"]]
    for file in ("complexes_seoul_2008.json", "complexes_gyeonggi.json"):
        for c in json.loads((WEB_MOBILE_DIR.parent / file).read_text(encoding="utf-8")):
            nearest = min(metres((c["lat"], c["lng"]), s) for s in stations)
            assert nearest < 8000, (c["complex_name"], round(nearest))


def test_base_map_covers_the_listed_complexes():
    base = json.loads((ASSETS / "basemap.json").read_text(encoding="utf-8"))
    near = json.loads((ASSETS / "basemap-near.json").read_text(encoding="utf-8"))
    assert set(base) == {"water", "wood", "park", "highway", "primary", "secondary", "tertiary"}
    assert set(near) == {"site", "ramp", "street"}
    # The Han river at 잠실대교, and the sea between 송도 and 영종도, are water. 강남역 is not.
    def wet(lat, lng):
        return sum(winding(decode(ring), lat, lng) for rings in base["water"] for ring in rings) != 0

    assert wet(37.5235, 127.0925) and wet(37.37, 126.55) and not wet(37.4979, 127.0276)


def winding(ring, lat, lng) -> int:
    turns = 0
    for (a, b), (c, d) in zip(ring, ring[1:]):
        if (b > lng) != (d > lng) and lat < (c - a) * (lng - b) / (d - b) + a:
            turns += 1 if d > b else -1
    return turns


def test_each_script_is_loaded_under_one_address():
    """Two addresses of one module would be two copies of it, each with its own state."""
    addresses = defaultdict(set)
    for file in [WEB_MOBILE_DIR / "index.html", *ASSETS.glob("*.js")]:
        for name, version in re.findall(r"([\w-]+\.(?:js|json|css))\?v=(\w+)", file.read_text(encoding="utf-8")):
            addresses[name].add(version)
    assert {name: v for name, v in addresses.items() if len(v) > 1} == {}
