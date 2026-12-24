"""The 3D walk: the data file is built by hand with scripts/build_tour.py, the code runs in the browser without a build
step. These catch a bad build of the data and imports or shader patches that no longer fit together."""

import base64
import json
import math
import re
import struct
from collections import defaultdict

import pytest
from fastapi.testclient import TestClient

from server.config import WEB_MOBILE_DIR
from server.main import create_app

ASSETS = WEB_MOBILE_DIR / "assets"
CODE = {p.name: p.read_text(encoding="utf-8") for p in sorted(ASSETS.glob("tour*.js"))}


def unpack(steps: list[int]) -> list[tuple[float, float]]:
    x = y = 0
    points = []
    for dx, dy in zip(steps[::2], steps[1::2]):
        x, y = x + dx, y + dy
        points.append((x / 10, y / 10))
    return points


def numbers(text: str, kind: str) -> tuple[int, ...]:
    raw = base64.b64decode(text)
    return struct.unpack(f"<{len(raw) // struct.calcsize(kind)}{kind}", raw)


def planted(park: dict) -> list[tuple[float, float]]:
    values = numbers(park["trees"], "h")
    return [(x / 10, y / 10) for x, y in zip(values[::3], values[1::3])]


def inside(point, ring) -> bool:
    x, y = point
    hit = False
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hit = not hit
    return hit


def beside(point, a, b) -> float:
    """Metres from the point to the way from a to b, as long as it is neither before a nor after b."""
    (x, y), (ax, ay), (bx, by) = point, a, b
    long = math.dist(a, b)
    along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long
    return abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long if 0 <= along <= long else math.inf


@pytest.fixture(scope="module")
def park() -> dict:
    return json.loads((ASSETS / "tour" / "107613.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def bays(park) -> list[dict]:
    """Every window bay with its wall and its values from the first floor up, in the order the browser reads them."""
    values = {k: numbers(v, "B") for k, v in park["cells"].items()}
    out, at = [], 0
    for block in park["blocks"]:
        for wing in block["wings"]:
            ring = unpack(wing["ring"])
            assert len(wing["bays"]) == len(ring)
            for (ax, ay), (bx, by), many in zip(ring, ring[1:] + ring[:1], wing["bays"]):
                long = math.hypot(bx - ax, by - ay)
                assert abs(many - long / park["bay"]) < 0.66  # rounded, and none on walls under 2.2 m
                for _ in range(many):
                    span = slice(at, at + wing["levels"])
                    out.append({"block": block["name"], "out": ((by - ay) / long, -(bx - ax) / long), **{k: v[span] for k, v in values.items()}})
                    at += wing["levels"]
    assert {len(v) for v in values.values()} == {at}
    return out


# ── the data ────────────────────────────────────────────────────────────────


def test_the_blocks_are_those_of_the_complex(park):
    assert park["name"] == "아크로리버파크"
    assert [b["name"] for b in park["blocks"]] == [str(n) for n in range(100, 115)]
    assert max(b["levels"] for b in park["blocks"]) == 38
    for block in park["blocks"]:
        assert max(w["levels"] for w in block["wings"]) == block["levels"]


def open_floors(bay: dict, name: str) -> list[int]:  # 255 stands for a wall inside the building
    return [v for v in bay[name] if v != 255]


def test_the_values_of_the_windows_are_possible(park, bays):
    day = 8 * 60 // park["step"]
    for bay in bays:
        assert max(open_floors(bay, "river"), default=0) <= park["view"]
        assert max(open_floors(bay, "sun"), default=0) <= day
        assert all(run <= sun for run, sun in zip(open_floors(bay, "run"), open_floors(bay, "sun")))


def test_higher_floors_see_at_least_as_much(bays):
    for bay in bays:
        for name in ("river", "sun"):
            seen = open_floors(bay, name)
            assert seen == sorted(seen)


def test_the_river_is_north_and_the_winter_sun_south(bays):
    def top(name: str, side: int) -> list[int]:  # what the highest floors get that face north (1) or south (-1)
        return [open_floors(b, name)[-1] for b in bays if b["out"][1] * side > 0.8 and open_floors(b, name)]

    assert max(top("river", 1)) == 120
    assert sum(top("river", 1)) / len(top("river", 1)) > 5 * sum(top("river", -1)) / len(top("river", -1))
    assert max(top("sun", 1)) == 0
    assert max(top("sun", -1)) * 5 > 6 * 60


def test_every_block_has_a_door_that_is_free(park):
    walls = [unpack(w["ring"]) for b in park["blocks"] for w in b["wings"]] + [unpack(a[0]) for a in park["around"]]
    for block in park["blocks"]:
        x, y, nx, ny = block["door"]
        assert math.hypot(nx, ny) == pytest.approx(1, abs=0.02)
        for step in [(x + nx * d, y + ny * d) for d in (1, 2, 3)]:
            assert not any(inside(step, ring) for ring in walls), block["name"]
            assert min(math.dist(step, tree) for tree in planted(park)) > 2, block["name"]


def test_no_tree_stands_in_a_building_or_an_underpass(park):
    trees = planted(park)
    assert len(trees) > 3000
    for ring in [unpack(w["ring"]) for b in park["blocks"] for w in b["wings"]]:
        assert not any(inside(tree, ring) for tree in trees)
    for tunnel in park["tunnels"]:
        line, floor = unpack(tunnel["line"]), tunnel["floor"]
        for a, b, high, low in zip(line, line[1:], floor, floor[1:]):
            if not tunnel["car"] or high != low:  # there are gardens on the covered part of the street
                assert min(beside(tree, a, b) for tree in trees) > tunnel["half"], tunnel["name"]


def test_one_can_walk_from_the_station_to_the_river(park):
    values, pairs = numbers(park["paths"][0], "h"), numbers(park["paths"][1], "H")
    points = [(x / 10, y / 10) for x, y in zip(values[::2], values[1::2])]
    assert max(pairs) < len(points) < 2**16
    joined = defaultdict(list)
    for a, b in zip(pairs[::2], pairs[1::2]):
        joined[a].append(b)
        joined[b].append(a)
    nearest = lambda x, y: min(range(len(points)), key=lambda i: math.dist(points[i], (x, y)))
    reached, queue = set(), [nearest(*park["exits"]["1"])]
    while queue:
        node = queue.pop()
        if node not in reached:
            reached.add(node)
            queue += joined[node]
    goals = {name: (x, y) for name, _, x, y, _ in park["spots"]} | {"start": park["start"][:2], "2": park["exits"]["2"]}
    assert {name for name, at in goals.items() if nearest(*at) not in reached} == set()
    assert park["tunnels"][0]["car"] == 0  # the way under the riverside road


# ── the code ────────────────────────────────────────────────────────────────


def test_each_file_is_imported_under_one_address():
    """A second address for the same file would give the browser a second copy of it, with its own light and time."""
    found = defaultdict(set)
    for text in [*CODE.values(), (ASSETS / "app.js").read_text(encoding="utf-8")]:
        for name, tag in re.findall(r'(?:from|import\() ?"\./((?:vendor/three|tour[\w-]*)\.js)(\?v=\w+)?"', text):
            found[name].add(tag)
    assert set(found) == {*CODE, "vendor/three.js"}
    assert all(len(tags) == 1 and "" not in tags for tags in found.values()), dict(found)


def test_the_library_has_every_name_and_every_place_that_the_code_builds_on():
    three = (ASSETS / "vendor" / "three.js").read_text(encoding="utf-8")
    offered = {part.split(" as ")[-1].strip() for block in re.findall(r"export\s*\{([^}]*)\}", three) for part in block.split(",")}
    for name, text in CODE.items():
        for block in re.findall(r'import \{([^}]*)\} from "\./vendor/three\.js', text):
            missing = {n.strip() for n in block.split(",") if n.strip()} - offered
            assert not missing, (name, missing)
        for place in re.findall(r'\.replace\("([^"]+)",', text):  # an unknown place would be skipped without a word
            assert place in three, (name, place)
    assert "float getSunShadow(" in three
    assert "MIT" in three


def test_every_button_does_something():
    buttons = set(re.findall(r'data-do="(\w+)"', "".join(CODE.values())))
    handled = set(re.findall(r'name === "(\w+)"', CODE["tour.js"])) | {"close"}
    assert buttons - handled == set()
    assert "board" in buttons and "run" not in buttons


def test_the_walk_is_served(tmp_path):
    client = TestClient(create_app(db_path=tmp_path / "empty.db", start_scheduler=False))
    for path in ("tour.js", "tour.css", "tour/107613.json", "tour/107613.webp", "vendor/three.js"):
        assert client.get(f"/mobile/assets/{path}").status_code == 200, path
    assert client.get("/mobile/assets/tour/107613.webp").headers["content-type"] == "image/webp"
    app = client.get("/mobile/assets/app.js").text
    for number in re.findall(r'\{ no: "(\d+)"', app):
        assert (ASSETS / "tour" / f"{number}.json").exists() and (ASSETS / "tour" / f"{number}.webp").exists()
    assert 'id="nav-visit"' in client.get("/").text
