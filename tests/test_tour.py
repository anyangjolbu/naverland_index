"""The 3D walk: the data file is built by hand with scripts/build_tour.py, the code runs in the browser without a build
step. These catch a bad build of the data and imports or shader patches that no longer fit together."""

import base64
import json
import math
import re
import shutil
import struct
import subprocess
import sys
from collections import defaultdict

import pytest
from fastapi.testclient import TestClient

from server.config import WEB_MOBILE_DIR
from server.main import create_app

ASSETS = WEB_MOBILE_DIR / "assets"
ROOT = WEB_MOBILE_DIR.parent
NODE = shutil.which("node")
if NODE and int(re.match(r"v(\d+)", subprocess.run([NODE, "-v"], capture_output=True, text=True).stdout or "v0")[1]) < 22:
    NODE = None
CODE = {p.name: p.read_text(encoding="utf-8") for p in sorted(ASSETS.glob("tour*.js"))}


def unpack(steps: list[int], unit: int = 10) -> list[tuple[float, float]]:
    x = y = 0
    points = []
    for dx, dy in zip(steps[::2], steps[1::2]):
        x, y = x + dx, y + dy
        points.append((x / unit, y / unit))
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


class Flat:
    """The ground inside some shapes with holes: its edges are sorted by rows, for there are thousands of them."""

    def __init__(self, shapes):
        self.rows = defaultdict(list)
        for ring in (r for shape in shapes for r in shape):
            for a, b in zip(ring, ring[1:] + ring[:1]):
                for row in range(int(min(a[1], b[1]) // 5), int(max(a[1], b[1]) // 5) + 1):
                    self.rows[row].append((a, b))

    def __contains__(self, point) -> bool:
        x, y = point
        return sum((ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax for (ax, ay), (bx, by) in self.rows[int(y // 5)]) % 2 == 1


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
def tar(park) -> Flat:
    """What the cars drive on. The kerbs run along its edge."""
    return Flat([[unpack(ring, 100) for ring in shape] for shape in park["street"]["tar"]])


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


def test_the_wings_are_those_the_walls_were_written_for(park):
    """tour-acro.js names the walls of a wing by their number: with another outline its words would land on other walls."""
    corners_and_floors = {b["name"]: [(len(w["ring"]) // 2, w["levels"]) for w in b["wings"]] for b in park["blocks"]}
    tower = lambda top: [(4, top - 1), (6, top - 1), (6, top - 1), (8, top - 1), (18, top)]
    assert corners_and_floors["103"] == tower(35)
    assert sorted(corners_and_floors["109"]) == corners_and_floors["114"] == tower(38)
    assert {name: wings for name, wings in corners_and_floors.items() if name not in ("103", "109", "114")} == {
        "100": [(24, 21), (6, 17), (21, 21)], "101": [(22, 22), (16, 26)], "102": [(49, 22)], "104": [(14, 32), (20, 16), (11, 33)],
        "105": [(12, 31), (6, 3), (19, 20)], "106": [(24, 33), (14, 20)], "107": [(28, 13), (16, 19)], "108": [(14, 13), (18, 19)],
        "110": [(12, 31), (12, 20), (6, 3)], "111": [(24, 22), (10, 14), (18, 14)], "112": [(24, 14), (16, 19)], "113": [(14, 13), (18, 19)],
    }  # fmt: skip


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
            assert min(math.dist(step, tree) for tree in planted(park)) > 2, block["name"]
        for step in [(x - ny * side + nx * d, y + nx * side + ny * d) for side in (-4.8, 0, 4.8) for d in (1, 3.4, 7)]:  # the lobby and the plants beside it
            assert not any(inside(step, ring) for ring in walls), block["name"]


def test_a_paved_way_leads_to_every_door(park):
    ways = [unpack(line) for kind, _, line, level, *_ in park["roads"] if kind == "footway" and level == 0]
    for block in park["blocks"]:
        x, y, nx, ny = block["door"]
        way = [line for line in ways if math.dist(line[0], (x + nx * 3, y + ny * 3)) < 0.2]
        assert len(way) == 1, block["name"]
        assert min(beside(tree, a, b) for tree in planted(park) for a, b in zip(way[0], way[0][1:])) > 2.3, block["name"]


def test_the_doors_read_from_a_plan_lie_on_their_walls_and_on_a_path(park):
    """The lobbies of the neighbours are built where these rows say: the building, the wall and centimetres along it."""
    ways = [(width / 20, unpack(line)) for kind, width, line, level, *_ in park["roads"] if kind == "footway" and level == 0]
    ways = [(half, a, b) for half, line in ways for a, b in zip(line, line[1:])]
    names = dict(park["labels"])
    assert len({names[i] for i, _, _ in park["entries"]}) >= 23
    for i, wall, s in park["entries"]:
        ring = unpack(park["around"][i][0])
        a, b = ring[wall], ring[(wall + 1) % len(ring)]
        long = math.dist(a, b)
        assert 1 < s / 100 < long - 1, names[i]
        ux, uy = (b[0] - a[0]) / long, (b[1] - a[1]) / long
        before = a[0] + ux * s / 100 + uy * 2.2, a[1] + uy * s / 100 - ux * 2.2
        assert not inside(before, ring), names[i]
        assert min(beside(before, *way) - half for half, *way in ways) < 1, names[i]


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
    reached, queue = set(), [nearest(*park["exits"]["1"][:2])]
    while queue:
        node = queue.pop()
        if node not in reached:
            reached.add(node)
            queue += joined[node]
    goals = {name: (x, y) for name, _, x, y, _ in park["spots"]} | {"start": park["start"][:2]} | {name: at[:2] for name, at in park["exits"].items()}
    assert {name for name, at in goals.items() if nearest(*at) not in reached} == set()
    assert park["tunnels"][0]["car"] == 0  # the way under the riverside road


def test_nothing_that_belongs_on_the_pavement_stands_on_the_road(park, tar):
    street = park["street"]
    for name, (x, y, _) in park["exits"].items():
        assert (x, y) not in tar, name  # the station stood in the middle of the road once
    for what in ("lamps", "masts", "posts", "stops", "boards"):
        assert street[what] and [at for at in street[what] if (at[0], at[1]) in tar] == [], what
    assert [at for at in street["bikes"] if (at[0], at[1]) in tar] == []
    assert [tree for tree in planted(park) if tree in tar] == []


def test_the_crossings_lead_from_kerb_to_kerb(park, tar):
    street = park["street"]
    assert len(street["walks"]) > 20
    for ax, ay, bx, by, half, light, group in street["walks"]:
        long = math.dist((ax, ay), (bx, by))
        ux, uy = (bx - ax) / long, (by - ay) / long
        for x, y, out in ((ax, ay, -0.3), (bx, by, 0.3)):
            assert (x + ux * out, y + uy * out) not in tar and (x - ux * out, y - uy * out) in tar, (ax, ay)
        assert half > 1 and -1 <= light < len(street["lights"]) and group in (0, 1)


def test_the_lanes_lie_on_the_road(park, tar):
    under = [(unpack(t["line"]), t["half"]) for t in park["tunnels"] if t["car"]]
    lanes = [(bus, unpack(line, 100)) for bus, _, _, line, *_ in park["street"]["drives"]]
    assert sum(bus for bus, _ in lanes) == 2  # one each way in the middle of 신반포로
    for _, line in lanes:
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            many = int(math.dist((ax, ay), (bx, by)) // 5) + 1
            for x, y in [(ax + (bx - ax) * i / many, ay + (by - ay) * i / many) for i in range(many)]:
                if math.hypot(x, y) < 400 and (x, y) not in tar:
                    assert any(beside((x, y), a, b) < half for way, half in under for a, b in zip(way, way[1:])), (x, y)


def test_the_flyover_clears_the_crossroads_and_comes_down_to_the_street(park, tar):
    (fly,) = park["street"]["flyovers"]
    line, rise = unpack(fly["line"], 100), [h / 100 for h in fly["rise"]]
    at = [0.0]
    for a, b in zip(line, line[1:]):
        at.append(at[-1] + math.dist(a, b))
    assert len(line) == len(rise) and 480 < at[-1] < 520 and rise[0] == rise[-1] == 0
    assert max(abs(b - a) / (t - s) for a, b, s, t in zip(rise, rise[1:], at, at[1:])) < 0.055  # a road for buses
    for (x, y), h, s in zip(line, rise, at):
        if fly["open"][0] <= s <= fly["open"][1] and (x, y) in tar:
            assert h - fly["thick"] > 3.5, (x, y)  # cars pass below
    crossroads = [h for (x, y), h in zip(line, rise) if math.dist((x, y), (614, -151)) < 14]
    assert crossroads and min(crossroads) - fly["thick"] >= 4.7
    piers = [min(zip(at, line), key=lambda p: abs(p[0] - s))[1] for s in fly["piers"]]
    assert len(piers) > 4 and all(p not in tar for p in piers)
    edge = fly["half"] + fly["rim"]
    near = lambda p: min(beside(p, a, b) for a, b in zip(line, line[1:]))
    assert all(near(p) > edge for p in planted(park))
    for what in ("lamps", "masts"):
        assert all(near(p[:2]) > edge for p in park["street"][what]), what
    below = [min(zip(line, rise), key=lambda q: math.dist(q[0], p[:2]))[1] for p in park["street"]["posts"] if near(p[:2]) <= edge]
    assert all(h > 5.5 for h in below)  # lights for those who cross stand no higher than 3.4 m


def test_two_lanes_each_way_run_on_the_flyover_and_the_others_beside_it(park):
    (fly,) = park["street"]["flyovers"]
    line, edge = unpack(fly["line"], 100), fly["half"] + fly["rim"]
    near = lambda p: min(beside(p, a, b) for a, b in zip(line, line[1:]))
    drives = [(unpack(d[3], 100), d[5] if len(d) > 5 else 0) for d in park["street"]["drives"]]
    high = [pts for pts, deck in drives if deck]
    assert len(high) == 4 and sum(p[0][1] > p[-1][1] for p in high) == 2
    assert all(min(near(p), min(math.dist(p, q) for q in line)) < fly["half"] - 1 for pts in high for p in pts)
    fence = [p for p, h in zip(line, fly["rise"]) if 100 < h < 550]  # between its walls, not where the crossroads pass below
    for pts, deck in drives:
        for a, b in zip(pts, pts[1:]) if not deck else ():
            for t in range(int(math.dist(a, b) // 3) + 1):
                p = tuple(u + (v - u) * min(1, 3 * t / math.dist(a, b)) for u, v in zip(a, b))
                assert min(math.dist(p, q) for q in fence) > edge, p


def test_the_avenue_climbs_to_the_bridge_and_dives_to_the_other(park):
    """The ground is as high as the deck where the bridge ends, and the streets below it have room."""
    side, size, unit = park["ground"]["side"], park["ground"]["sizes"][0], park["ground"]["units"][0]
    heights = numbers(park["ground"]["heights"][0], "h")

    def ground(x, y):  # the nearest corner
        return heights[round(y / size + side / 2) * (side + 1) + round(x / size + side / 2)] / unit

    deck = next(b for b in park["bridges"] if b["name"] == "반포대교")
    assert abs(ground(416, 400) - deck["top"]) < 0.6
    assert ground(505, 160) < 0.6
    ways = {t["name"]: t for t in park["tunnels"]}
    middle = unpack(ways["올림픽대로"]["line"])[1:3]
    assert ground(*((a + b) / 2 for a, b in zip(*middle))) > max(ways["올림픽대로"]["floor"][1:3]) + 4.2 + 0.15
    assert min(ways["잠수교 가는 길"]["floor"]) == -5.5
    kinds = {row[6][0] for row in park["street"]["drives"] if len(row) > 6 and row[6]}
    assert -1 in kinds and 1 + park["bridges"].index(deck) in kinds  # cars know that they are below or above


def test_the_fine_ground_reaches_beyond_the_painted_yard(park):
    """Where the painted ground ends inside the finest squares there would be a hole to look through."""
    script = (ROOT / "scripts" / "build_tour.py").read_text(encoding="utf-8")
    side, step = int(re.search(r"^SIDE = (\d+)", script, re.M)[1]), int(re.search(r"^RINGS = \((\d+)", script, re.M)[1])
    x, y, long = park["yard"]
    assert min(-x, -y, x + long, y + long) > 380
    assert side * step / 2 > max(-x, -y, x + long, y + long)


def test_the_main_road_is_as_wide_as_in_reality(park, tar):
    (x, y, along), (px, py, _) = park["exits"]["1"], park["exits"]["4"]  # on both sides of 신반포로
    ux, uy = math.sin(math.radians(along + 90)), math.cos(math.radians(along + 90))
    assert 28 < (px - x) * ux + (py - y) * uy < 36
    assert 22 < sum((x + ux * d / 4, y + uy * d / 4) in tar for d in range(140)) / 4 < 32


def test_the_shops_are_in_buildings_that_are_drawn(park):
    assert sum(len(shops) for _, shops in park["shops"]) > 400
    assert len({at for at, _ in park["shops"]}) == len(park["shops"])
    uses = {at: use for at, use, _ in park["dress"]}
    for at, shops in park["shops"]:
        _, height, style, _ = park["around"][at]
        assert style not in (1, 2, 4) and uses.get(at) == 6, (at, style)  # homes, schools, churches and roofs on posts have no shop signs
        for name, floor, trade in shops:
            assert name.strip() == name and 0 < len(name) <= 24, name
            assert floor == -1 or 1 <= floor <= height / 10 / 2.4 + 1, (name, floor, height)
            assert 0 <= trade < len(park["trades"])


def test_no_phone_number_got_into_the_data(park):
    names = [name for _, shops in park["shops"] for name, *_ in shops]
    assert [n for n in names if len(re.sub(r"\D", "", n)) >= 7] == []


def test_every_named_building_has_a_costume_that_the_code_knows(park):
    town, facade = CODE["tour-town.js"], CODE["tour-facade.js"]
    kits = set(re.findall(r"^  (\w+): \{ front:", town, re.M)) | set(re.findall(r'\?\.\[1\] === "(\w+)"', town))
    paints = set(re.findall(r'^  (\w+): \["#', facade, re.M))
    assert {kit for _, kit, _ in park["looks"]} <= kits and {paint for *_, paint in park["looks"]} <= paints
    looks = {at: look for at, _, look in park["dress"] if look}
    assert set(looks.values()) == set(range(1, len(park["looks"]) + 1))
    assert {use for _, use, _ in park["dress"]} == {0, 5, 6, 7}  # church, shops, a roof on posts; 0: the style says it all
    for at, number in park["labels"]:
        assert re.fullmatch(r"\d{1,3}", number) and at in looks
    assert {kind for _, kind in park["trades"]} <= set(range(14))


# ── the code ────────────────────────────────────────────────────────────────


def test_each_file_is_imported_under_one_address():
    """A second address for the same file would give the browser a second copy of it, with its own light and time."""
    found = defaultdict(set)
    for text in [*CODE.values(), (ASSETS / "app.js").read_text(encoding="utf-8")]:
        for name, tag in re.findall(r'(?:from|import\(|new URL\() ?"\./((?:vendor/three|tour[\w-]*)\.js)(\?v=\w+)?"', text):
            found[name].add(tag)
    rooms = {name for name in CODE if re.match(r"tour-(plan|in)-", name)}  # the worker fetches them by the names in tour-plans.js and tour-in.js
    assert set(found) | {"tour-maker.js", "tour-nook-maker.js"} | rooms == {*CODE, "vendor/three.js"}  # the workers are opened by their address, not imported
    assert len(set(re.findall(r"tour-[\w-]+\.js\?v=(\w+)", "".join(text for name, text in CODE.items() if name in rooms or name in ("tour-inside.js", "tour-nook-maker.js"))))) == 1  # the worker brings a plan with its own tag
    assert all(len(tags) == 1 and "" not in tags for tags in found.values()), dict(found)


def test_the_library_has_every_name_and_every_place_that_the_code_builds_on():
    three = (ASSETS / "vendor" / "three.js").read_text(encoding="utf-8")
    offered = {part.split(" as ")[-1].strip() for block in re.findall(r"export\s*\{([^}]*)\}", three) for part in block.split(",")}
    for name, text in CODE.items():
        for block in re.findall(r'import \{([^}]*)\} from "\./vendor/three\.js', text):
            missing = {n.strip() for n in block.split(",") if n.strip()} - offered
            assert not missing, (name, missing)
        for place in re.findall(r'\.replace\("([^"]+)",', text):  # an unknown place would be skipped without a word
            assert place in three or place.replace("\\n", "\n") in CODE["tour-car.js"], (name, place)  # tour-brand.js changes the shader of tour-car.js
    assert "float getSunShadow(" in three
    assert "MIT" in three


def test_the_files_offer_each_other_every_name_they_ask_for():
    """One missing name and the browser loads none of them."""
    offered = {}
    for name, text in CODE.items():
        listed = re.findall(r"^export (?:async )?(?:function|class) (\w+)", text, re.M)
        for line in re.findall(r"^export (?:const|let) (.*)", text, re.M):
            listed += re.findall(r"(?:^|, )(\w+) = ", line)
        offered[name] = set(listed)
    for name, text in CODE.items():
        for block, other in re.findall(r'import \{([^}]*)\} from "\./(tour[\w-]*\.js)', text):
            asked = {part.split(" as ")[0].strip() for part in block.split(",") if part.strip()}
            assert asked <= offered[other], (name, other, asked - offered[other])


STYLES = sorted(name for name, text in CODE.items() if "\nconst paints = {" in text and "\nfunction plan(" in text)  # a file for each complex built by hand


@pytest.mark.parametrize("name", STYLES)
def test_the_walls_are_written_in_words_that_the_code_knows(name):
    """A row of windows is a line of text, like "corner wide mid*2 _ stair:3.6@silver^o". An unknown word would stop the whole tour."""
    text = CODE[name]
    named = lambda what: set(re.findall(r"^  (\w+): ", re.search(rf"^const {what} = {{$(.*?)^}};", text, re.M | re.S)[1], re.M))
    cells, paints = named("cells") | {"_"}, named("paints")
    assert len(cells) > 15 and len(paints) > 10
    known = re.compile(r"((?:[a-z]\w*~?|_)(?:/[a-z]\w*~?)*)(?:\*\d+)?(?::[\d.]+)?(?:@(\w+))?(?:\^(?:[\d.]+|o))?")
    zone = re.compile(r"=\d+|\^-?\d+|\||#\w+")  # floors of stone, from which floor on, the next stretch, the paint of a stretch
    lines = []
    for line in re.findall(r'"([^"]*)"', re.sub(r"//.*", "", text[text.index("\nconst paints = {") :])):
        words = line.split()
        if re.search(r"[@_:*|]", line) and all(known.fullmatch(word) or zone.fullmatch(word) for word in words):
            lines.append(line)
    assert len(lines) > 60
    for word in (word for line in lines for word in line.split()):
        if zone.fullmatch(word):
            assert not word.startswith("#") or word[1:] in paints, word
            continue
        found = known.fullmatch(word)
        assert {part.rstrip("~") for part in found[1].split("/")} <= cells, word
        assert found[2] is None or found[2] in paints, word
    clothes = re.findall(r'clothe\("(\w+)", (?:"(\w+)")?', text)
    assert {cell for cell, _ in clothes} <= cells
    assert {*re.findall(r'flat\("(\w+)"', text), *(color for _, color in clothes if color)} <= paints


def test_no_line_of_a_wall_is_misspelt():
    """The test above passes over what does not look like a line at all, so in the first file every text of the walls must."""
    text = CODE["tour-acro.js"]
    lines = re.findall(r'"([^"]*)"', re.sub(r"//.*", "", text[text.index("const GROUPS = ") : text.index("function plan(")]))
    assert len(lines) > 180
    word = r"(?:[a-z]\w*~?|_)(?:/[a-z]\w*~?)*(?:\*\d+)?(?::[\d.]+)?(?:@\w+)?(?:\^(?:[\d.]+|o))?|=\d+|\^-?\d+|\||#\w+"
    assert [part for line in lines for part in line.split() if not re.fullmatch(word, part)] == []


def test_every_home_is_dressed_in_words_that_the_code_knows():
    """tour-homes.js dresses all apartments of Seoul: a cell or a paint it does not know would stop the tour anywhere in the city."""
    text = CODE["tour-homes.js"]
    cells = set(re.findall(r"^  (\w+): ", re.search(r"^const cells = {$(.*?)^};", text, re.M | re.S)[1], re.M)) | {"_"}
    rules = re.sub(r"//.*", "", text[text.index("const FRONT = ") : text.index("function roles(")])
    words = [word for line in re.findall(r'"([^"]*)"|`([^`]*)`', rules) for word in re.sub(r"\$\{.*?\}", " ", line[0] or line[1]).split()]
    assert len(words) > 80
    for word in words:
        found = re.fullmatch(r"(\w+)(?::[\d.]+)?(?:@(\w*))?", word)
        assert found and found[1] in cells, word
        assert found[2] in (None, "", "stair", "pier", "dark", "accent", "wall", "para", "stone"), word
    cards = CODE["tour-cards.js"]
    assert "import " not in cards  # the worker, the page and the tests all read it
    assert len(re.findall(r"#[0-9A-Fa-f]{6}", cards)) > 200
    assert not re.search(r'"#(?![0-9A-Fa-f]{6}")', cards)


def test_every_mark_on_the_road_has_a_look():
    road = CODE["tour-road.js"]
    looks = {name: int(n) for name, n in re.findall(r"(\w+): (\d+)", re.search(r"const PAINT = \{([^}]*)\}", road)[1])}
    assert sorted(looks.values()) == list(range(len(looks)))
    assert set(re.findall(r"PAINT\.(\w+)", road)) == set(looks)


def test_no_shader_uses_a_name_that_the_language_keeps_for_itself():
    """Such a shader does not compile, and the browser only says so on the console."""
    kept = "active asm cast class common double enum extern external filter fixed flat goto half input interface long namespace noinline output partition public resource sample short sizeof static superp template this typedef union unsigned using volatile"
    pattern = rf"\b(?:float|int|bool|[iub]?vec[234]|mat[234]|Skin) (?:\w+(?: = [^;,]*)?, )*({kept.replace(' ', '|')})\b"
    assert {name: found for name, text in CODE.items() if (found := re.findall(pattern, text))} == {}


def test_every_attribute_a_shader_reads_is_given():
    """A shader reads zeros from one that is not, and says nothing."""
    asked = {name for text in CODE.values() for names in re.findall(r"\battribute \w+ ([\w, ]+);", text) for name in names.split(", ")}
    given = set(re.findall(r'(?<=")a[A-Z]\w*(?=")|\ba[A-Z]\w*(?=: )', "".join(CODE.values())))
    assert "aDentA" in asked and asked - given == set()


def test_every_car_has_all_its_numbers():
    kinds = CODE["tour-car.js"].count("often:")
    soft, engine = re.search(r"const SOFT = \[([^\]]+)\], ENGINE = \[(.+?)\];", CODE["tour-drive.js"]).groups()
    tops = CODE["tour-drive.js"].split("const TOPS = [")[1].split("\n];")[0]
    assert len(soft.split(",")) == engine.count("[") == len(re.findall(r"^  \[\[", tops, re.M)) == kinds


def test_every_vehicle_can_be_driven_at_the_speed_of_a_city():
    """Each vehicle class has distinct speed/acceleration limits within safe streaming speed and matching door geometry."""
    kinds = CODE["tour-car.js"].count("often:")
    rides = re.findall(r"^  \{ (name: .+) \},$", re.search(r"export const RIDES = \[\n(.*?)\n\];", CODE["tour-wheel.js"], re.S)[1], re.M)
    assert len(rides) == kinds and len({tuple(re.findall(r"(\w+): ", ride)) for ride in rides}) == 1
    tops = {re.search(r'name: "([^"]+)"', r)[1]: int(re.search(r"top: (\d+)", r)[1]) for r in rides}
    assert all(50 <= v <= 240 for v in tops.values())
    assert tops["버스"] < tops["트럭"] < tops["경차"] < tops["승용차"] < tops["스포츠카"] < tops["GT 쿠페"] < tops["포르쉐 911"] < tops["아벤타도르"]
    doors = re.search(r"export const DOORS = \[\n(.*?)\n\];", CODE["tour-car.js"], re.S)[1]
    assert len(re.findall(r"^  (?:\{|null)", doors, re.M)) == kinds


def brands():
    """The rows of tour-brands.js: the text of each, and its name, file, look-alike, share of the street and paints."""
    text = CODE["tour-brands.js"]
    lists = {name: re.findall(r'"([^"]+)"', row) for name, row in re.findall(r"\b([A-Z]+) = \[([^\]]*)\]", text)}
    rows = []
    for row in re.findall(r'^  (\{ name: "[^"]+", file: .+\}),$', text, re.M):
        given = {key: re.findall(r'"([^"]+)"', inline) if inline else lists[word] for key, inline, word in re.findall(r"(paints|drivers): (?:\[(.*?)\]|(\w+))", row)}
        rows.append({"row": row, "name": re.search(r'name: "([^"]+)"', row)[1], "file": re.search(r'file: "(\w+)"', row)[1], "like": int(re.search(r"like: (\d+)", row)[1]), "often": float(re.search(r"often: ([\d.]+)", row)[1]), **given})
    return rows


def test_an_old_phone_has_the_rain_too():
    """OffscreenCanvas가 없는 옛 폰은 이어 걷는 길(flow)이 아니라 build의 길로 연다. 비를 다루는 것이 없으면 3D가 아예 열리지 않는다"""
    build, flow = (ASSETS / "tour.js").read_text(encoding="utf-8").split("  flow(step, load, gone) {")
    assert build.count("this.shower = new Rain(") == 1 and flow.count("this.shower = new Rain(") == 1


def test_every_brand_car_is_whole():
    """One row, one baked file and one set of measures each; the numbers of the kinds travel between players, so none may be missing."""
    rows, people = brands(), wardrobe()[0]
    sizes = json.loads("{" + ",".join(f'"{name}": {body}' for name, body in re.findall(r"^  (\w+): (\{.*\}),?$", CODE["tour-brand-sizes.js"], re.M)) + "}")
    files = {p.stem: p for p in (ROOT / "web_mobile" / "assets" / "tour" / "cars").glob("*.bin")}
    assert len(rows) >= 29 and [r["file"] for r in rows] == list(dict.fromkeys(r["file"] for r in rows))
    assert {r["file"] for r in rows} == set(sizes) == set(files)
    assert {"벤츠", "BMW", "아우디", "롤스로이스", "벤틀리", "페라리", "토요타", "렉서스", "테슬라", "현대", "기아", "제네시스"} <= {r["name"].split()[0] for r in rows}
    assert {"테슬라 모델 3", "테슬라 모델 Y", "사이버트럭"} <= {r["name"] for r in rows}
    for r in rows:
        size, row = sizes[r["file"]], r["row"]
        long, wide, tall = size["size"]
        assert 3.4 < long < 6 and 1.5 < wide < 2.2 and 1.1 < tall < 2.1, r["name"]
        assert len(size["wheels"]) == 4 and all(0.28 < w[2] < 0.46 and abs(w[0]) < wide / 2 and abs(w[1]) < long / 2 for w in size["wheels"]), r["name"]
        assert all(a[0] > b[0] for a, b in zip(size["tops"], size["tops"][1:], strict=False)), r["name"]
        eye = [float(v) for v in re.search(r"eye: \[(.*?)\]", row)[1].split(",")]
        assert 0.25 < eye[0] < wide / 2 and tall - 0.5 < eye[1] < tall - 0.1, r["name"]
        assert len(r["paints"]) == 8 and all(re.fullmatch(r"#[0-9A-F]{6}", c) for c in r["paints"]) and set(r["drivers"]) <= set(people), r["name"]
        assert 50 <= int(re.search(r"top: (\d+)", row)[1]) <= 240 and 0 < r["often"] <= 0.06 and r["like"] in (0, 1, 2, 3, 11), r["name"]


def test_brand_cars_are_light_enough_for_a_phone():
    """Three levels of detail in one small file; whole numbers only, so nothing has to be worked out on the way to the graphics card."""
    for path in (ROOT / "web_mobile" / "assets" / "tour" / "cars").glob("*.bin"):
        raw = path.read_bytes()
        long = int.from_bytes(raw[:4], "little")
        lods = json.loads(raw[4:4 + long])["lods"]
        faces = [lod["idx"][1] // 3 for lod in lods]
        assert len(raw) < 520_000 and len(faces) == 3 and faces[0] < 15_000 and faces[1] < 4_600 and faces[2] < 800, path.stem
        assert all(lod["pos"][1] // 4 < 65_536 for lod in lods), path.stem


def test_the_server_lets_every_kind_of_car_through():
    top = int(re.search(r"^CAR_RANGE = \(-1, (\d+)\)", (ROOT / "server" / "multiplayer.py").read_text(encoding="utf-8"), re.M)[1])
    assert CODE["tour-car.js"].count("often:") + len(brands()) - 1 <= top


def test_every_vehicle_has_an_engine_of_its_own():
    """The engine is a model of cylinders and pipes on the audio thread; no oscillator buzz and no loud hiss of wind."""
    motor, sound, wheel = CODE["tour-motor.js"], CODE["tour-sound.js"], CODE["tour-wheel.js"]
    made = set(re.findall(r"^  (\w+): \{ .*?idle: ", motor, re.M))
    assert set(re.findall(r'voice: "(\w+)"', wheel + CODE["tour-brands.js"])) == made
    assert 'registerProcessor("tour-motor"' in motor and "createScriptProcessor" in sound  # with and without an audio worklet
    assert not re.search(r"^import ", motor, re.M)  # the audio thread loads this one file only
    assert "new Gearbox(r)" in wheel and "sound.pop(" in wheel
    assert len(set(re.findall(r"tour-motor\.js\?v=(\w+)", "".join(CODE.values())))) == 1


def test_the_hero_and_the_citizens_do_not_share_the_word_look():
    """A citizen's look is an outfit. The hero's head once wrote a number there, and posed() threw on every frame."""
    given = re.search(r"Object\.assign\(me, \{ lean: .*?\}\)", CODE["tour-gait.js"])[0]
    assert "glance: " in given and " look: " not in given
    assert "p.glance" in CODE["tour-hero.js"] and "p.look" not in CODE["tour-hero.js"]
    assert not re.search(r"\bme\.look\b", "".join(CODE.values()))


def test_both_pedals_are_on_the_screen():
    assert set(re.findall(r'data-pedal="(\w+)"', CODE["tour-hud.js"])) == set(re.search(r"this\.pedals = \{ (\w+): 0, (\w+): 0 \}", CODE["tour-hud.js"]).groups())


def test_a_finger_on_the_screen_shoots_where_the_crosshair_points():
    """Only a mouse shoots at the spot that was pressed."""
    assert 'this.onTap(f.x, f.y, e.pointerType !== "mouse")' in CODE["tour-hud.js"]
    assert "if (touch) this.fight.shoot(); else this.fight.shootAt(px, py);" in CODE["tour.js"]
    assert "this.look = null;" in re.search(r"\n  shoot\(\) \{(.*?)\n  \}", CODE["tour-fight.js"], re.S)[1]


def test_nothing_knocks_the_hero_over():
    """People in the street fall and get up; the one who is played stays on their feet, and cars break instead."""
    assert re.search(r"\bp\.fall\b", CODE["tour-folk.js"])
    assert {name: found for name, text in CODE.items() if (found := re.findall(r"\bme\.(?:fall|rise|down)\b|\btumble\(", text))} == {}


def test_the_pictures_have_a_square_for_every_material():
    script = (ROOT / "scripts" / "build_matter.py").read_text(encoding="utf-8")
    packed = re.findall(r'^    \("(\w+)", [\d.]+, [\d.]+, [\d.]+\),$', script, re.M)
    named = re.search(r"export const MATTER = \{([^}]*)\}", CODE["tour-matter.js"])[1].split(",")
    assert [int(n.split(":")[1]) for n in named] == list(range(len(packed)))
    for list_name in ("SPAN", "RISE"):
        assert len(re.search(rf"const {list_name} = \[([^\]]*)\]", CODE["tour-matter.js"])[1].split(",")) == len(packed)
    head = (ASSETS / "tour" / "matter.webp").read_bytes()[:30]
    assert head[12:16] == b"VP8 "
    wide, high = struct.unpack("<2H", head[26:30])
    assert (wide, high) == (4 * 512, 2 * 512 * math.ceil(len(packed) / 4))


def test_the_leaf_picture_has_a_square_for_every_spray():
    script = (ROOT / "scripts" / "build_matter.py").read_text(encoding="utf-8")
    papers = re.findall(r'^        "(\w+)": \w+', script[script.index("    papers = {"):], re.M)
    cells = re.findall(r"(\w+): (\d)", re.search(r"export const LEAF = \{([^}]*)\}", CODE["tour-matter.js"])[1])
    assert cells == [(name, str(i)) for i, name in enumerate(papers)]
    wide, high = struct.unpack("<2H", (ASSETS / "tour" / "leaves.webp").read_bytes()[26:30])
    assert (wide, high) == (4 * 512, 2 * 512 * math.ceil(len(papers) / 4))
    tree = CODE["tour-tree.js"]
    kinds = re.findall(r'^  \{ name: "[^"]+", leaf: LEAF\.(\w+)', tree, re.M)
    assert kinds and set(kinds) <= set(papers)
    for name in ("CELL", "FALL", "LIGHT", "BARK"):
        assert f" {name}[{len(kinds)}] = " in tree, name


def test_every_button_does_something():
    buttons = set(re.findall(r'data-do="(\w+)"', "".join(CODE.values())))
    handled = set(re.findall(r'name === "(\w+)"', CODE["tour.js"])) | {"close", "again"}
    assert buttons - handled == set()
    assert "board" in buttons and "run" not in buttons


def test_every_sound_that_is_asked_for_is_made():
    """An unknown name would stop the frame it is played in."""
    fight, wheel, folk, sound = (CODE[f"tour-{name}.js"] for name in ("fight", "wheel", "folk", "sound"))
    made = set(re.findall(r"^  (\w+)\(s, t, out\)", sound, re.M))
    asked = set(re.findall(r'this\.event\("(\w+)"', folk))
    for call in re.findall(r"sound\.play\((.+?), (?:null|spot|\[)", fight + wheel):
        asked |= set(re.findall(r'"(\w+)"', re.sub(r'=== "\w+"', "", call)))
    assert len(made) > 12 and asked == made
    assert set(re.findall(r"(\w+): ", re.search(r"const ECHO = \{([^}]*)\}", sound)[1])) <= made


def test_what_people_shout_fits_in_a_bubble():
    said = re.search(r"const SAY = \{(.*?)\n\};", CODE["tour-folk.js"], re.S)[1]
    kinds = dict(re.findall(r"^  (\w+): \[(.*)\],$", said, re.M))
    asked = set(re.findall(r'this\.say\(p, "(\w+)"\)', CODE["tour-folk.js"])) | {"flee", "cower"}  # the last two go by the mood
    asked |= set(re.findall(r'says: "(\w+)"', CODE["tour-look.js"])) | {"robbed"}  # what a driver shouts when the car is taken
    assert asked == set(kinds)
    for words in kinds.values():
        assert all(0 < len(text) <= 12 for text in re.findall(r'"([^"]+)"', words))


def wardrobe():
    """The kinds of people in tour-look.js, each with the names of the parts it may wear, the driver lists, and the parts that are made."""
    look, script = CODE["tour-look.js"], (ROOT / "scripts" / "build_folk.py").read_text(encoding="utf-8")
    people = {}
    for found in re.finditer(r"^  (\w+): \(d\) => ", look, re.M):
        name, row = found[1], look[found.end():]
        at = row.index("parts: [") + 7
        depth, end = 0, at
        while True:
            depth += {"[": 1, "]": -1}.get(row[end], 0)
            end += 1
            if not depth:
                break
        people[name] = set(re.findall(r'"(\w+)"', row[at:end]))
    drivers = json.loads(re.search(r"export const DRIVERS = (\[\[.*?\])(?:, \.\.\.BRANDS.*)?\];", look)[1] + "]")
    parts = script[script.index("def wardrobe(t):"):script.index("WIDE, TALL, SPAN, LOW, HIGH =")]
    return people, drivers, set(re.findall(r'"(\w+)": lambda', parts)) | set(re.findall(r'"(\w+)"', re.search(r"for n in (\(.*?\))", parts)[1]))


def test_everyone_wears_clothes_that_are_made():
    """An unknown part would stop the picture the moment that person walks in."""
    people, _, made = wardrobe()
    assert len(people) == 44 and {name: worn - made for name, worn in people.items() if worn - made} == {}
    look, body = CODE["tour-look.js"], CODE["tour-body.js"]
    held = set(re.findall(r'"(\w+)"', re.search(r"held = \[(.*?)\]", look)[1]))
    assert held <= made
    poses = set(re.findall(r"(\w+): \[", re.search(r"const HOLD = \{(.*?)\n\};", body, re.S)[1])) | set(re.findall(r"(\w+): [\d.]+", re.search(r"const LONG = \{(.*?)\}", body)[1]))
    asked = {h for row in re.findall(r"hold: (?:d\.any\(\[(.*?)\]\)|(\"\w+\"))", look) for h in re.findall(r'"(\w+)"', "".join(row))}
    assert held <= poses and asked <= poses and len(asked) > 7
    cloths = set(re.findall(r"(\w+): \d+", re.search(r"export const CLOTH = \{(.*?)\}", look)[1]))
    worn = {w for row in re.findall(r"(?:weave|stitch|cloth): (?:d\.any\(\[(.*?)\]\)|(\"\w+\"))", look) for w in re.findall(r'"(\w+)"', "".join(row))}
    assert worn <= cloths and set(re.findall(r"CLOTH\.(\w+)", body)) <= cloths


def test_the_driver_matches_the_vehicle():
    """A taxi driver gets out of a taxi and a rider falls off a motorbike, never a student with a backpack out of a taxi."""
    people, drivers, _ = wardrobe()
    cars = re.findall(r'^    name: "([^"]+)", size:', CODE["tour-car.js"], re.M)
    assert len(drivers) == len(cars) and all(set(row) <= set(people) for row in drivers)
    assert "...BRANDS.map((b) => b.drivers)]" in CODE["tour-look.js"]  # the brand cars bring their own drivers
    by = dict(zip(cars, drivers, strict=True))
    assert (by["택시"], by["탑차"], by["버스"], by["오토바이"]) == (["taxi"], ["trucker"], ["bus"], ["rider"])
    assert "helmet" in people["rider"] and "backpack" not in set().union(*(people[n] for row in (by["택시"], by["탑차"], by["버스"]) for n in row))
    street = set(re.findall(r"(\w+): \d+", re.search(r"const STREET = \{(.*?)\}", CODE["tour-look.js"])[1]))
    shops = CODE["tour-shops.js"]
    staff = set(re.findall(r'"(\w+)"', re.search(r"const STAFF = \{(.*?)\};", shops)[1]))
    guests = set(re.findall(r'"(\w+)"', re.search(r"const (COLD = .*?);\n", shops)[1]))
    assert staff | guests <= set(people) and not staff & street
    assert street | staff | {n for row in drivers for n in row} == set(people)  # everyone is seen somewhere


def test_every_fitted_shop_has_a_room_and_every_act_a_way_to_move():
    """A trade named in one file only would leave an empty front, and an unknown act would stop the picture."""
    food, show, front, sheet = (CODE[f"tour-{name}.js"] for name in ("shop-food", "shops", "stores", "shop-prints"))
    room = CODE["tour-shop.js"] + food + CODE["tour-shop-kit.js"]
    plans = set(re.findall(r"\w+", re.search(r"const PLANS = \{(.*?)\};", CODE["tour-shop.js"])[1]))
    fitted = re.findall(r'(?:"([^"]+)"|(\w+)): \["(\w+)", [\d.]+(?:, "(\w+)")?\]', re.search(r"const FITTED = \{(.*?)\};", front, re.S)[1])
    styles = set(re.findall(r"^  (\w+): \[", re.search(r"const DINERS = \{\n(.*?)\n\};", food, re.S)[1], re.M))
    assert {plan for _, _, plan, _ in fitted} == plans and len(fitted) >= 20
    assert {style for _, _, plan, style in fitted if plan == "diner"} == styles
    dishes = {d for row in re.findall(r"food: \[(.*?)\]", food) for d in re.findall(r'"(\w+)"', row)}
    assert len(dishes) > 5 and dishes - {"grill"} <= set(re.findall(r"^  (\w+): \{ own\(", food, re.M))  # what lies on a grill belongs to its table
    acts = set(re.findall(r"^  (\w+)\(p, t(?:, dt)?\) \{", re.search(r"const ACTS = \{\n(.*?)\n\};", show, re.S)[1], re.M))
    asked = set(re.findall(r'who\(n, "(\w+)"', room)) | {a for pair in re.findall(r'who\(n, [^"()]*\? "(\w+)" : "(\w+)"', room) for a in pair}
    assert asked <= acts and set(re.findall(r"(\w+): \[", re.search(r"const STAFF = \{(.*?)\};", show)[1])) <= acts and len(acts) >= 18
    prints = set(re.findall(r"(\w+): \[\d+, \d+, \d+, \d+\]", sheet))
    used = set(re.findall(r'print\(n, "(\w+)"', room)) | set(re.findall(r'(?:menu|poster): "(\w+)"', food))
    assert used <= prints and set(re.findall(r'(?:on|board|shot)\("(\w+)"', sheet)) == prints
    wide, tall = map(int, re.search(r"const SHEET = \[(\d+), (\d+)\]", sheet).groups())
    spots = {name: tuple(map(int, at)) for name, *at in re.findall(r"(\w+): \[(\d+), (\d+), (\d+), (\d+)\]", sheet)}
    assert all(x + w <= wide and y + h <= tall for x, y, w, h in spots.values())
    assert not [(a, b) for a, (x, y, w, h) in spots.items() for b, (u, v, k, m) in spots.items() if a < b and x < u + k and u < x + w and y < v + m and v < y + h]


def test_citizens_stay_light_enough_for_a_phone():
    raw = (ASSETS / "tour" / "folk.bin.br").read_bytes()
    assert len(raw) < 1_000_000 and (ASSETS / "tour" / "folk.webp").stat().st_size < 40_000


def test_every_level_of_quality_has_all_its_numbers():
    rows = re.search(r"const TIERS = \[\n(.*?)\n\];", CODE["tour-tier.js"], re.S)[1]
    levels = [dict(re.findall(r"(\w+): (\[[^\]]*\]|[\w.]+)", re.sub(r"//.*", "", row))) for row in re.findall(r"\{(.*?)\n  \}", rows, re.S)]
    assert len(levels) == 4 and len({tuple(level) for level in levels}) == 1
    asked = set(re.findall(r"\btier\.(\w+)", "".join(text for name, text in CODE.items() if name != "tour-tier.js"))) - {"level", "js"}
    assert asked == set(levels[0])
    for key in ("shadow", "matter", "tree", "glow", "letter", "folk", "cars"):
        assert [float(level[key]) for level in levels] == sorted(float(level[key]) for level in levels), key


def test_no_shader_is_written_before_the_quality_is_known():
    """Texts at the top of a file are filled in when it is read, and the quality is chosen later."""
    for name, text in CODE.items():
        for head in re.findall(r"^(?:export )?const [^\n]*?= (?:/\* glsl \*/ )?`(.*?)`;", text, re.M | re.S):
            assert "${tier." not in head, name


def test_every_picture_goes_to_the_graphics_card_at_once():
    """What waits for the first frame goes up together with everything else, and a phone gives up."""
    small = {"tour-body.js": 1, "tour-hero.js": 1, "tour-tower.js": 1, "tour-signs.js": 3, "tour-land.js": 1}  # poses, marks on windows, places of letters and the strip they are baked from; one line for two sheets
    for name, text in CODE.items():
        made = len(re.findall(r"new (?:Canvas|Data|DataArray)Texture\(", text))
        handed = len(re.findall(r"\b(?:soon|still|finish|initTexture|slices)\(", text)) - len(re.findall(r"function (?:soon|still|finish|slices)\(", text))
        assert made <= handed + small.get(name, 0), name


def test_nothing_stops_the_picture_while_driving():
    """New tiles stand while the car goes on: big pictures go up in slices, the worker draws the letters of the signs, and shaders are not built again for each tile or door."""
    stream, signs, inside, tour = CODE["tour-stream.js"], CODE["tour-signs.js"], CODE["tour-inside.js"], CODE["tour.js"]
    assert not re.search(r"tray\.push\([^\n]*this\.load\(", stream) and "bakeLetters" not in stream
    assert "this.tray.shift()()" not in stream.replace(stream[stream.index("  tick() {"):stream.index("  // 그 자리를 먼저 짓는다")], "")  # everything at once only through empty(), which waits for the worker
    baker = signs[signs.index("export class Baker {"):signs.index("export function bakeLetters(")]
    assert "new ShaderMaterial(" not in baker and "ovenOf(renderer)" in baker
    build = inside[inside.index("export class Inside {"):]
    assert "compileAsync(" in build and "this.passing()" in build and not re.search(r"\bcompile\(", build)
    assert "s.dispose(this.kept)" in CODE["tour-shops.js"] and "this.kept = s.mesh.material" in CODE["tour-shops.js"]  # one shop's shader stays when all shops are left behind
    idle = re.search(r"const idle = (.+);", tour)[1]
    assert "!this.wheel?.driving" in idle and "!this.multi?.riding" in idle  # a held pedal is not an idle screen


@pytest.mark.skipif(not NODE, reason="needs node 22 or later")
def test_a_sliced_picture_arrives_whole():
    """Every row of every level goes up once, in small parts, and the source is let go afterwards."""
    code = """
      import { slices } from "./tour-feed.js"; import { RedFormat, RGFormat, UnsignedShort5551Type } from "./vendor/three.js";
      const gl = { RED: 1, RG: 2, RGBA: 4 };
      for (const [wide, format, type, levels, mips] of [[2048, null, null, 1, true], [2048, RGFormat, null, 1, false], [1024, null, null, 6, false], [2048, null, UnsignedShort5551Type, 1, false], [2048, RedFormat, null, 1, true], [256, null, null, 1, true]]) {
        const each = type ? 1 : format === RedFormat ? 1 : format === RGFormat ? 2 : 4, kind = type ? Uint16Array : Uint8Array;
        const steps = Array.from({ length: levels }, (_, i) => ({ data: new kind((wide >> i) ** 2 * each), width: wide >> i, height: wide >> i }));
        const t = { image: steps[0], mipmaps: levels > 1 ? [...steps] : [], format: format ?? 1023, type, generateMipmaps: mips, source: { dataReady: true } }, rows = steps.map(({ height }) => new Uint8Array(height));
        let whole = 0, made = 0, most = 0;
        const state = { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {}, texSubImage2D(target, level, x, y, w, h, f, ty, data, from) {
          if (w !== steps[level].width || data !== steps[level].data || from !== y * w * each || from + w * h * each > data.length) throw new Error("wrong place");
          for (let i = y; i < y + h; i++) rows[level][i]++; sent += w * h * each * data.BYTES_PER_ELEMENT;
        } };
        let sent = 0;
        const jobs = slices({ getContext: () => ({ ...gl, generateMipmap() { made++; } }), state, properties: { get: () => ({ __webglTexture: 1 }) }, initTexture() { if (t.source.dataReady) whole++; } }, t);
        for (const job of jobs) { sent = 0; job(); most = Math.max(most, sent); }
        const cut = wide > 256;
        if (cut ? whole || rows.some((r) => r.some((n) => n !== 1)) || made !== +mips || jobs.length < 4 : whole !== 1 || jobs.length !== 1) throw new Error(`${wide} ${format} ${whole} ${made} ${jobs.length}`);
        if (most > 1 << 19 || t.image.data || t.mipmaps.length || !t.source.dataReady) throw new Error("not let go");
      }
      console.log("whole");
    """
    done = subprocess.run([NODE, "--input-type=module", "-e", code], cwd=ASSETS, capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert done.returncode == 0 and "whole" in done.stdout, done.stderr[-1500:]


def test_a_lost_picture_is_noticed_from_the_first_moment():
    text = CODE["tour.js"]
    build = text[text.index("  async build("):text.index("  guard() {")]
    assert build.index("this.guard()") < build.index("new WebGLRenderer(")
    assert build.count("Promise.race(") == 2 and "compileAsync" not in text


def test_gunshots_draw_blood_and_disable_rising():
    """Gunshots spray blood and leave puddles; heavily wounded pedestrians stay down instead of getting back up."""
    assert "blood(at, dir" in CODE["tour-burst.js"] and "pool(x, y, h)" in CODE["tour-burst.js"]
    assert "burst.blood(" in CODE["tour-fight.js"] and "burst.pool(" in CODE["tour-fight.js"]
    assert "if (!p.dead && p.clock > p.rest)" in CODE["tour-folk.js"]


def test_open_doors_reveal_three_d_cabin():
    """Opening a car door cuts out the door opening and shows the 3D cabin with the opened side's inner panel hidden."""
    assert "if (gate > .5) discard;" in CODE["tour-car.js"]
    assert "c.doorL.visible = !(car.open[0] > 0.02);" in CODE["tour-cabin.js"]
    assert "car.open[0] > 0.02 || car.open[1] > 0.02" in CODE["tour-wheel.js"]


def test_exotic_car_credits_are_shown():
    """Attribution for CC BY Aventador and CC BY-SA 4.0 Porsche 911 is accessible inside the 3D tour."""
    hud = CODE["tour-hud.js"]
    assert "Ignition Labs" in hud and "CC BY 4.0" in hud
    assert "Karol Miklas" in hud and "CC BY-SA 4.0" in hud


def test_real_cars_stay_light_and_the_driver_sees_out():
    """The two real cars fit a phone, and the back of their glass is not drawn, so it does not block the view from inside."""
    raw = (ASSETS / "tour" / "exotics.bin").read_bytes()
    head = json.loads(raw[4 : 4 + int.from_bytes(raw[:4], "little")])
    assert len(raw) < 1_400_000
    for name, most in {"aventador": (11_000, 2_600, 700), "porsche": (31_000, 6_000, 1_500)}.items():
        assert all(lod["idx"][1] // 3 <= top for lod, top in zip(head[name], most, strict=True)), name
    assert "mat.side" not in CODE["tour-car.js"]


def test_cars_follow_hill_slope_and_gravity():
    """Traffic and driven cars tilt in pitch & roll to hug hills, cast sloped shadows, and feel gravity on slopes."""
    drive, wheel, body = CODE["tour-drive.js"], CODE["tour-wheel.js"], CODE["tour-body.js"]
    assert "wantNose = hold(Math.atan2(hf - hr, body.base)" in drive
    assert "tipHerd(under, -car.nose, roadTilt)" in drive
    assert "flatShadow(\"car-shadow\", {}, \"\", \"\", true)" in drive
    assert "dot(stood - put[3].xyz, sn)" in body
    assert "-9.8 * Math.sin(car.nose)" in wheel
    assert "wantTilt = hold(Math.atan2((fl + rl) * 0.5 - (fr + rr) * 0.5" in wheel


def test_alleys_look_like_seoul():
    """Poles, wires and things on the walls are made in every near piece, and lamps light the ground they stand on, however high the hill."""
    maker, stream, air, alley = CODE["tour-maker.js"], CODE["tour-stream.js"], CODE["tour-air.js"], CODE["tour-alley.js"]
    near = maker[maker.index("async function near("):]
    assert near.index("stringAlleys(") < near.index("hangWalls(") < near.index('out.pile("stuff", stuff)')
    assert near.index("stringAlleys(") < near.index("footing.post(")  # nobody walks through a pole
    assert "wire: wireMaterial()" in stream and '"pane", "wire"' in stream
    assert "vAt.y - uLampFoot.x - s.a * uLampFoot.y" in air
    assert "uLampFoot" in stream and "uLampFoot" in CODE["tour-life.js"]
    assert "Math.random" not in alley + CODE["tour-wall.js"]  # two pieces that share a road must agree on its poles


def test_cars_stand_in_the_alleys_without_blocking_them():
    """Parked cars are placed in every near piece, off the lanes and doorsteps, share the bodies of the moving cars, and can be taken."""
    maker, park, drive, wheel = CODE["tour-maker.js"], CODE["tour-park.js"], CODE["tour-drive.js"], CODE["tour-wheel.js"]
    near = maker[maker.index("async function near("):]
    assert near.index("hangWalls(") < near.index("parkCars(") < near.index("parked: out.give(lot.rows)")
    for kept in ("street.drives", "street.strolls", "of paths", "of doors", "street.walks", "street.stops", "props.posts"):
        assert kept in park, kept
    assert "Math.random" not in park  # a piece built again must hold the same cars
    assert len(re.findall(r"cars: \d+, rest: \d+", CODE["tour-tier.js"])) == 4  # every device has its own number of them
    assert "cars.wake(" in wheel and "wake(car)" in drive  # touched or taken, it turns into a car that drives
    assert "Uint16Array(to - from)" in maker  # big heaps are cut up, which pays for the memory
    assert "__dbg" not in park + maker and "console.warn('LOT'" not in maker


def test_things_of_daily_life_stand_in_the_alleys():
    """Pots, cones and boxes are put where no car, walker or door needs the room, cost one shape per kind, and bags come out at night only."""
    maker, park, strew, clutter, tour = (CODE[f"tour{name}.js"] for name in ("-maker", "-park", "-strew", "-clutter", ""))
    assert "bits: out.give(lot.bits)" in maker and "poles: wires.poles" in maker
    assert park.index("keep(d.pts, LANE)") < park.index("rows.length > MOST") < park.index("strew(shape.around")  # after the cars, on the same free ground
    assert "(floor ??= k) === k" in strew
    assert "Math.random" not in strew  # a piece built again must hold the same things
    kinds = dict(re.findall(r"(\w+): (\d+)", re.search(r"BIT = \{ (.*?) \}", strew)[1]))
    assert sorted(map(int, kinds.values())) == list(range(len(kinds)))
    assert len(re.findall(r"\[[\d., ]+\]", re.search(r"SIZE = \[(.*)\];", strew)[1])) == len(kinds)
    assert len(re.findall(r"^  \(s\) => \{", clutter, re.M)) == len(kinds)
    assert "minute >= DUSK || minute < DAWN" in clutter and "BIT.bag && !night" in clutter
    assert not re.search(r'from "\./tour-(drive|body)\.js', strew)  # the worker builds places, not shapes
    assert "new Clutter()" in tour and "this.clutter?.move(" in tour


def test_old_houses_stand_behind_garden_walls():
    """Walls go up before the cars are parked, off the lanes and paths, and nobody gets locked into a yard: a jump clears them."""
    maker, park, fence, walk, world, town = (CODE[f"tour-{name}.js"] for name in ("maker", "park", "fence", "walk", "world", "town"))
    assert "stuff, age: (x, y) => ageOf(" in maker and "export const ageOf" in town
    assert park.index("keep(d.pts, LANE)") < park.index("raiseFences({") < park.index("── 골목 가장자리 ──") < park.index("── 건물 앞 ──") < park.index("strew(shape.around")
    assert "Math.random" not in fence  # a piece built again must hold the same walls
    assert 'plan.kit === "villa"' in fence and 'w.foot === "garage"' in fence  # houses only, and never across a ground floor car park
    blocks = re.findall(r"base \+ (\d[\d.]*)", "".join(line for line in fence.splitlines() if "props.walls.push" in line or "const ledge" in line))
    jump = 4.3 ** 2 / (2 * 12)  # tour.js: the speed of a jump, and how fast it is lost
    assert blocks and all(float(high) < jump + 0.4 for high in blocks)  # tour-walk.js: a wall lower than the feet + 0.4 m is passed over
    assert "Math.max(w.high, w.top)" in walk  # but the camera does not look through
    assert "tile: -6" in world and "made == 6" in world


def test_round_things_share_their_points():
    """A pole or a water tank of n sides needs 4n + 2 points, not 10n: there are hundreds of them in every piece."""
    rod = CODE["tour-world.js"].split("  rod(a, b, ra, rb", 1)[1].split("\n  }\n", 1)[0]
    assert "this.quad(low[k], low[k + 1], high[k + 1], high[k])" in rod
    assert not re.search(r"this\.(quad|face)\(put\(", rod)


def test_ground_and_shade_use_values_that_were_free():
    """Wheel tracks and dirt at the foot of walls cost no memory: they hide in numbers nobody else reads."""
    land, world, air = (CODE[f"tour-{name}.js"] for name in ("land", "world", "air"))
    looks = [int(n) for n in re.findall(r"\[(?:parks|sites), (\d+)\]", land)]
    middle, step, reach = 215, 21, 1.9  # value on the middle of a lane, per metre, metres to both sides
    assert f"= {middle} + Math.round(d * {step})" in land and f"(lay.y * 255. - {middle}.) / {step}." in land and f".fill({reach})" in land
    low, high = middle - round(reach * step), middle + round(reach * step)
    assert max(looks) < low and high <= 255  # parks and yards keep their own numbers
    assert max(looks) / 255 < 0.68 < low / 255 and land.count("lay.y > .68") == 2
    assert "-1 - Math.max(-0.9," in world and "if (vWall.z < -.05)" in world  # lengths of walls are never below zero
    for name in ("fence", "wall"):
        code = CODE[f"tour-{name}.js"]
        assert "stuff.foot(" in code and code.index("= stuff.count") < code.index("stuff.foot(")
    assert "indirectDiffuse *= bounced(" in air and "smoothstep(.02, .2, uSun.y)" in air  # nothing bounces at night
    dim = float(re.search(r"uSunColor\.value\.multiplyScalar\(([\d.]+)\)", CODE["tour-inside.js"])[1])  # the hero in a room is drawn with this much sun
    strongest = max(float(n) for n in re.findall(r'^  \[-?\d+, (?:"#\w+", ){4}([\d.]+),', air, re.M))
    assert strongest > 5 and strongest * dim <= 0.28 and "smoothstep(.28, .6, dot(uSunColor" in air  # so nothing bounces indoors either


def test_hills_have_a_forest_floor_bushes_and_rocks():
    wild, maker, paint, land = CODE["tour-wild.js"], CODE["tour-maker.js"], CODE["tour-paint.js"], CODE["tour-land.js"]
    # the wood is marked in the ground picture and read back by the shader and by the walker
    assert 'const WILD = "rgb(20,0,255)"' in paint and "ground.wildAt = " in land
    # rocks are placed once, when a piece is built, so that the big ones also stop bodies and cars
    assert "rocksOf(ground, [ox, oy], SIDE / 2, shape.trees" in maker and "if (rocks[i + 4] > 0.6) footing.post(" in maker
    assert "Math.random" not in wild  # the same spot always grows the same thing
    # a city street costs nothing: whole blocks without a wood are passed over
    assert "if (!AROUND.some(([u, v]) => ground.wildAt(" in wild and "if (!on) {" in wild


def test_the_hand_built_towers_stand_as_far_as_the_city():
    import brotli

    core, maker, stream = CODE["tour-core.js"], CODE["tour-maker.js"], CODE["tour-stream.js"]
    # 탑과 마당을 따로 세운다. 탑은 먼 도시가 보이는 데까지 서 있고, 마당은 그 땅과 함께 오간다
    assert "export class Hull" in core and "async function hull(id)" in maker and "d <= FAR[tier.level]) out.push({ kind: \"hull\"" in stream
    assert "gap(gx, gy, box) > FAR[tier.level] + 900) this.strip(id)" in stream
    # 탑이 서면 그 자리의 흔한 집들을 감춘다. 중간 거리의 것도 먼 거리의 것도
    assert "mesh.userData.core ? !this.hulls.has(mesh.userData.core)" in stream and "&& !this.hulls.has(mesh.userData.core);" in stream
    # 먼 집 가운데 어느 것이 단지의 것인지 가리는 땅의 금은 단지의 자료와 같다
    plots = json.loads(re.sub(r",(\s*[\]}])", r"\1", re.search(r"PLOTS = \{ 107613: (\[.*?\n\]) \}", core, re.S)[1]))
    real = json.loads(brotli.decompress((ASSETS / "tour/t/c/107613.json.br").read_bytes()))
    assert real["at"] == [0, 0] and [len(r) for r in plots] == [len(r) for r in real["plots"]]
    assert all(abs(a - b) <= 0.51 for r, s in zip(plots, real["plots"]) for p, q in zip(r, s) for a, b in zip(p, q))


def test_wires_hang_on_poles_and_leaves_stay_outside():
    alley, tree, maker = CODE["tour-alley.js"], CODE["tour-tree.js"], CODE["tour-maker.js"]
    # 금 위의 전봇대는 제 줄이 없어도 선다. 옆 조각의 줄이 거기에 걸려 있다
    assert ".seam = true;" in alley and "if (!p.tied.length && !p.seam) continue;" in alley
    # 네 조각이 만나는 모퉁이에는 두지 않는다. 그 길을 모르는 셋째 조각에 떨어질 수 있다
    assert "Math.min(Math.abs(x), Math.abs(y)) > HALF - 9 ? null :" in alley
    # 나무는 벽까지의 거리에 맞춰 작아지고, 주사위는 나무마다 제 자리로 굴린다. 한 그루를 빼도 다른 나무는 그대로다
    assert "export function elbow(rings)" in alley and maker.count("elbow: elbow(") + maker.count("shape.elbow = elbow(") == 2
    assert "KINDS[kind].wide)));" in tree and "luck = dice((Math.round((x - cx) * 10)" in tree


def test_a_building_signs_each_side_once():
    homes = CODE["tour-homes.js"]
    # 한 동이 자료에 두 채로 나뉘어 있어도 한쪽에 이름과 번호가 한 번만 있다
    assert "function ends(blocks)" in homes and "export function raiseHomes(blocks, glow, renderer) { ends(blocks);" in homes
    assert "block.ends.forEach(([i, k]) => {" in homes and "`${block.title} ${block.number}`" in homes


def test_the_name_on_the_screen_is_the_dong_you_stand_in():
    import sys

    sys.path.insert(0, str(ROOT / "scripts"))
    import tour_dongs as dongs

    found = dongs.read()
    here = lambda lat, lng: dongs.name_at(found, (lng - dongs.LNG) * dongs.KX, (lat - dongs.LAT) * dongs.KY)  # noqa: E731
    assert here(37.5318, 126.9142) == "영등포구 여의도동" and here(37.5786, 126.9770) == "종로구 세종로"
    assert here(37.5063, 126.9940) == "서초구 반포동" and here(37.5125, 127.1025) == "송파구 신천동" and here(37.30, 126.99) == ""
    assert len(found["names"]) == 467  # 서울의 법정동
    rows = json.loads((dongs.TILES / "tiles.json").read_text(encoding="utf-8"))["tiles"]
    assert dongs.rename({k: dict(v) for k, v in rows.items()}, found) == []  # 갈 동네의 목록도 같은 이름이다
    assert "dongAt(x, y) || data.dong" in CODE["tour-walk.js"] and "./tour/dongs.json.br" in CODE["tour-tiles.js"]


def test_far_and_near_look_alike_and_change_softly():
    afar, veil, stream, maker, paint, facade, land = (CODE[f"tour-{n}.js"] for n in ("afar", "veil", "stream", "maker", "paint", "facade", "land"))
    # 먼 아파트는 가까이에서와 같은 색 카드와 벽의 구실을 쓴다
    assert "import { homeOf, roles }" in afar and "raiseAfar(pile, b, whole)" in CODE["tour-town.js"]
    assert "b.ring = slim(b.ring" in maker  # 먼 건물의 안 보이는 꺾임을 펴서 메모리를 되돌린다
    # 새 모습을 겹쳐 올린 뒤에 있던 모습을 걷는다. 베낀 재료는 있던 재료와 셰이더가 같아야 해서 섞는 법을 미리 적어 둔다
    assert "customProgramCacheKey: base.customProgramCacheKey" in veil and "export const ready" in veil
    assert "ready(skin.material)" in stream and "ready(material)" in stream and "ready(m)" in stream
    assert "this.veil.leave(p.group.children, () => this.clear(p))" in stream and "this.veil.dispose()" in stream
    # 아직 다 짓지 않은 구역을 맨 포장으로 비워 두지 않는다
    assert "!mids.has(tile) && here(o)" in maker and "shape.guess" in paint and "ROOFED" in paint
    assert "homely" in facade and "HATS" in facade and "float brush" in land


def test_a_lamp_stands_once_and_its_glow_keeps_its_size():
    props, maker, life = CODE["tour-props.js"], CODE["tour-maker.js"], CODE["tour-life.js"]
    # two neighbouring pieces both know the path that crosses their border; only one of them owns the lamp
    assert "|| !own(x, y) ||" in props and "x >= -SIDE / 2 && x < SIDE / 2 && y >= -SIDE / 2 && y < SIDE / 2" in maker
    assert ".14 + far * .046" in life


def test_pictures_hold_no_more_memory_than_they_show():
    tree, word, hero = CODE["tour-tree.js"], CODE["tour-word.js"], CODE["tour-hero.js"]
    # the depth buffer of the far trees' picture is needed only while it is taken (4 MB on a phone)
    assert "gl.deleteRenderbuffer(depth)" in tree and "if (this.shot) target.dispose();" in tree
    # the lettering keeps only the height the letters need, not the blank rim of the board
    line, ink, size = (int(re.search(rf"\b{k} = (\d+)", word).group(1)) for k in ("LINE", "INK", "SIZE"))
    assert size + 8 <= ink < line and "(row + 1) * INK" in word and "step(abs(vSpot.y" in word
    # the KakaoTalk tier gets the hero's fine creases at half size
    assert "paint(fine, tier.level > 1 ? tier.body : tier.body / 2)" in hero


def test_rain_stops_at_a_roof_and_costs_nothing_on_a_dry_day():
    """The rain is a choice: with the sun out nothing of it is drawn, and it never falls indoors or under a bridge."""
    rain, air, body, tour, hud, sound = (CODE[name] for name in ("tour-rain.js", "tour-air.js", "tour-body.js", "tour.js", "tour-hud.js", "tour-sound.js"))
    assert 'data-do="dry"' in hud and 'data-do="rain"' in hud
    assert "if (fall < .01) return c;" in air and "uNight > .3 && uWet < .5" in air  # no wet road on a dry day, no stars behind rain clouds
    pour = tour[tour.index("  pour(dt) {"):].split("\n  }\n")[0]
    assert "if (!was && !goal) return" in pour and "falls.visible = false" in pour
    assert "this.falls.visible = wet > 0.02 && !inside && !buried" in rain and "drops.visible = wet > 0.1 && low && !inside && !buried" in rain
    roof = re.search(r"this\.under = .*", rain)[0]
    assert roof.startswith("this.under = inside ||") and "floor(eye.x" in roof and "floor(me.x" in roof  # the eye may hang outside the bridge that covers the walker
    # while it rains the sun's shadow map looks along the falling rain, so whatever it cannot see is under a roof
    drop = [float(v) for v in re.search(r"drop = vec3\(([\d.-]+), ([\d.-]+) - [\d.]+ \* aSeed\.w, ([\d.-]+)\)", rain).groups()]
    light = [float(v) for v in re.search(r"if \(falling\) this\.sun\.position\.set\(([\d.-]+), ([\d.-]+), ([\d.-]+)\)", air).groups()]
    assert light[0] == -drop[0] and light[2] == -drop[2] and 0 < light[1] + drop[1] < 2.2
    assert "roofOver(p)" in rain and "roofOver(aSpot.xyz" in rain and "* (1. - roofed)" in air and "if (!bare) for (const t of this.all)" in CODE["tour-tree.js"]
    assert "trees.castFrom(box.x, -box.z, sky.falling)" in tour and "if (falling !== this.falling) { this.falling = falling; shade = true; }" in air
    streaks, drops = (json.loads(re.search(rf"{name} = (\[[\d, ]+\])", rain)[1]) for name in ("STREAKS", "DROPS"))
    assert len(streaks) == len(drops) == 4 and streaks == sorted(streaks) and streaks[1] <= 3000 and drops[0] == 0  # one number for each kind of device
    assert "InstancedBufferGeometry," not in rain and "isInstancedBufferGeometry: true" in rain  # our three.js leaves the class out
    lend, handed, drawn = (tour.index(f"this.{call}(rows)") for call in ("shower.lend", "people.draw", "shower.open"))
    assert lend < handed < drawn  # the arm goes up before the umbrella is put into the hand
    assert "p.grip = null;" in body and all(f'"{hold}"' in re.search(r"EMPTY = new Set\((.*?)\)", rain)[1] for hold in ("parcel", "back", "cane"))
    assert '"lowpass"' in sound[sound.index("  rain(power, under)"):][:1600]


def test_roofs_differ_from_quarter_to_quarter():
    """The deck of a house comes from the house and its quarter alone, so it stays the same near and far and on every visit."""
    roof, town, facade, world = (CODE[f"tour-{name}.js"] for name in ("roof", "town", "facade", "world"))
    assert "Math.random" not in roof
    decks = set(re.findall(r'\["(deck\w+)", (?:\d|paint)', roof))
    assert len(decks) >= 12 and all(f'["{name}", "#' in facade for name in decks)  # every deck has a colour
    lists = re.search(r"const LISTS = \{(.*?)\};", roof)[1]
    assert not re.search(r"\b(modern|curtain|painted|slab|church)\b", lists)  # apartments and churches keep their own roofs
    assert "sheet: -7" in world and "made == 7" in world
    assert "dice(b.luck * 509 + 1009)" in town and "dice(b.luck * 389 + 2003)" in town  # dice of its own: the walls below stay as they were
    assert "pile.cap(ring, rough ? top : roof, floor)" in town
    assert "seen = plot(ring.map(([x, y]) => [snap(x), snap(y)]))" in roof and "snap(ring[0][0])" in town  # far houses are rounded to a metre: choose from the same numbers


def test_low_houses_are_not_all_alike():
    """The walls of the alleys: enough kinds, every one of them known to the code, and the same from near and from afar."""
    town, facade = CODE["tour-town.js"], CODE["tour-facade.js"]
    kits = dict(re.findall(r"^  (\w+): \{ (front:.*) \},?$", town, re.M))
    paints = set(re.findall(r'^  (\w+): \["#', facade, re.M))
    rows = {name: (wide, story, cuts) for name, wide, story, cuts in re.findall(r"^  (\w+): \{ wide: ([\d.]+), story: ([\d.]+), cuts: \[([^\]]*)\]", facade, re.M)}
    assert len(rows) <= 40  # the numbers from 40 on are the roof and the plain walls
    picks = {}
    for table in ("HOUSES", "STORES"):
        body = re.search(rf"const {table} = \[\n(.*?)\n\];", town, re.S)[1]
        picks[table] = re.findall(r'\["(\w+)", "(\w+)", ([\d., ]+)\]', body)
        assert len(picks[table]) >= 12 and len({paint for _, paint, _ in picks[table]}) >= 10
        for kit, paint, numbers in picks[table]:
            assert kit in kits and paint in paints and len(numbers.split(",")) == (5 if table == "HOUSES" else 3), (kit, paint)
    for kit in {kit for kit, _, _ in picks["HOUSES"]}:  # the outdoor units, pipes and doors on the walls count on the grid of the villa
        front = re.search(r'front: "(\w+)"', kits[kit])[1]
        assert rows[front] == rows["villa"] and (kit == "villa" or 'kind: "villa"' in kits[kit])
    for table, column in (("HOUSES", 0), ("HOUSES", 1), ("HOUSES", 2), ("STORES", 0)):
        shares = [float(numbers.split(",")[column]) for _, _, numbers in picks[table]]
        assert max(shares) < sum(shares) * 0.25  # no wall takes over a street
    maker = CODE["tour-maker.js"]
    assert maker.count("raiseFar(") == maker.count("base.looks, [px, py]") == 3 and re.search(r"raiseTown\(.*\[px, py\]\)", maker)


SLIDES = re.findall(r'\{ img: "(load-[\w-]+\.webp)", wide: "(load-[\w-]+\.webp)", v: "(\w+)", cls: "(poster|cut)[ \w]*", tag: "([^"]+)" \}', CODE["tour-hud.js"])


def test_loading_screen_has_gta_slides_and_seamless_entry():
    """The 3D loading curtain opens on the GTA poster, goes on to cuts taken in the game, and matches the visit-wait before it."""
    hud, app = CODE["tour-hud.js"], (ASSETS / "app.js").read_text(encoding="utf-8")
    assert SLIDES[0][:2] == ("load-1-m.webp", "load-1-w.webp") and len([s for s in SLIDES if s[3] == "cut"]) >= 4
    assert "GRAND TREND APARTMENT" in hud and "tour-load-pct" in hud
    for name in SLIDES[0][:2]:  # one address in all three places, so the poster is fetched once
        assert f"{name}?v={SLIDES[0][2]}" in app and f"{name}?v={SLIDES[0][2]}" in (ASSETS.parent / "index.html").read_text(encoding="utf-8")
    assert {p.name for p in (ASSETS / "tour").glob("load-*.webp")} == {name for s in SLIDES for name in s[:2]}
    assert max((ASSETS / "tour" / name).stat().st_size for s in SLIDES for name in s[:2]) < 260_000


@pytest.mark.skipif(not NODE, reason="needs node 22 or later")
def test_feet_stand_on_the_paving_of_landmarks():
    """Courtyards are drawn a few cm above the ground: feet stand on what is drawn, and no step that was open gets blocked."""
    done = subprocess.run([NODE, str(ROOT / "scripts" / "check_floors.mjs"), "--only", "palace,deoksu,jongno,gates,seodaemun", "--jobs", "4"], capture_output=True, text=True, encoding="utf-8", timeout=200)
    found = re.search(r"묻히는 넓이 (\d+)㎡.*새로 막히는 걸음 (\d+)", done.stdout)
    assert done.returncode == 0 and "못 지음" not in done.stdout and found, (done.stdout + done.stderr)[-2000:]
    assert int(found[1]) < 3500 and int(found[2]) == 0, done.stdout[-2000:]


@pytest.mark.skipif(not NODE, reason="needs node 22 or later")
def test_a_visitor_is_set_down_on_the_steps_and_not_under_them():
    """The list, the drone and a friend's link put people on the terraces of landmarks; under them there is no way to the door."""
    body = re.search(r"\n  (standHigh\(x, y, near = null\) \{.*?\n  \})\n", CODE["tour.js"].replace("\r\n", "\n"), re.S)[1]
    code = f"""
import {{ Footing }} from {json.dumps((ASSETS / "tour-walk.js").as_uri())};
const box = [[-5, -5], [5, -5], [5, 5], [-5, 5]], tour = {{ {body} }};
const at = (land, tops, near) => {{
  tour.ground = {{ at: () => land, foot: () => land }};
  tour.footing = Object.assign(Object.create(Footing.prototype), {{ ground: tour.ground, tunnels: [], cuts: [], decks: [], flyovers: [], movers: [], solids: [], spans: null }});
  for (const top of tops) tour.footing.deck(box, top);
  return [tour.standHigh(0, 0, near), tour.standHigh(20, 0, near)];
}};
console.log(JSON.stringify([at(2.9, [7.05]), at(18.8, [20.42, 21.77]), at(18.8, [20.42, 21.77], 20.4), at(2.9, [7.05], 2.9), at(-11, [-5.1]), at(0, [-6])]));"""
    done = subprocess.run([NODE, "--input-type=module", "-"], input=code, capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert done.returncode == 0, done.stderr[-2000:]
    assert json.loads(done.stdout) == [[7.05, 2.9], [21.77, 18.8], [20.42, 18.8], [2.9, 2.9], [-5.1, -11], [-6, 0]]
    multi, app = CODE["tour-multi.js"], (ASSETS / "app.js").read_text(encoding="utf-8")
    assert multi.count('u.searchParams.set("h", this.tour.me.h.toFixed(1));') == 2 and 'q.has("h")' in multi and 'q.has("h")' in app


def test_loading_screen_holds_few_pictures_at_a_time():
    """A phone builds the complex while the pictures turn: only the first is in the page, and the rest come and go one by one."""
    body = CODE["tour-hud.js"].split("export function curtain(")[1]
    assert '${i ? "" : art(s, true)}' in body and 'fetchpriority="low"' in body
    assert "el.replaceChildren()" in body and ".decode().then(" in body


def test_seamless_streaming_integrates_exotics_and_crossing():
    """Streaming mode loads exotic cars, prefetches flow tiles, handles 0_0 crossing, drone rush, empty footpath tiles, and wheel bounds."""
    tour, stream, wheel, folk = CODE["tour.js"], CODE["tour-stream.js"], CODE["tour-wheel.js"], CODE["tour-folk.js"]
    assert "new Garage(tier.cars, this.exotics, tier.rest)" in tour[tour.index("  flow("):]
    assert "tiles.flow(soon)" in tour
    assert "this.closest()" in tour and "this.stream.rush(" in tour
    assert "this.stream?.dispose();" in tour
    assert "footing.beyond(x, y)" in wheel and "EDGE" not in wheel
    assert "cancelRush()" in stream and "this.mind({ x, y })" in stream
    assert "if (!this.list.length || !this.spots.length) return;" in folk
    weave = CODE["tour-drive.js"].split("  rewire(")[1].split("  size(")[0]
    assert "home: null" not in weave and "stale: true" in weave  # new lanes must not deal out all the cars anew


def test_new_complexes_are_put_in_from_their_plan():
    pytest.importorskip("shapely")
    sys.path.insert(0, str(ROOT / "scripts"))
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    from tour_fresh import FRESH, metres, put

    for new in FRESH:
        to = metres(new.marks)
        for pixel, at in new.marks.items():
            assert math.dist(to([pixel])[0], at) < 5  # the plan lies on the map
        parts = {}  # a block whose lines end at different storeys is drawn in parts: "101-1", "101-2"
        for name, (_, line) in new.blocks.items():
            parts.setdefault(name.split("-")[0], []).append(Polygon(to(line)))
        assert all(p.is_valid and p.area > 50 for one in parts.values() for p in one)
        assert all(a.intersection(b).area < 1 for one in parts.values() for i, a in enumerate(one) for b in one[:i])
        blocks = [unary_union(one) for one in parts.values()] + [Polygon(to(line)) for _, line in new.shops.values()]
        assert all(b.is_valid and 120 < b.area < 4000 for b in blocks)
        assert not any(a.intersects(b) for i, a in enumerate(blocks) for b in blocks[:i])
        found = {"areas": [(new.ground, {"landuse": "construction"}, [([(0, 0), (1, 0), (1, 1), (0, 0)], [])])], "lines": []}
        assert put(found, new) and put(found, new)  # twice does not put it there twice
        assert len(found["areas"]) == 1 + len(new.blocks) + len(new.shops) + len(new.water) and len(found["lines"]) == len(new.roads)
        assert found["areas"][0][1]["landuse"] == "residential"


def test_the_drone_flies_on_across_the_city():
    """The drone is not tied to the spot where the walker stands: it goes on over the whole map and lands wherever it is."""
    tour, stream = CODE["tour.js"], CODE["tour-stream.js"]
    hover, roam = (re.search(rf"\n  {name}\(.*?\n  \}}\n", tour, re.S)[0] for name in ("hover", "roam"))
    assert "this.roam(" in hover and "1500" not in hover and "this.me" not in hover + roam
    assert "stream.mapped(" in roam and "stream.limit(" in roam  # stops at the end of the map, slows down for ground that is not there yet
    assert "speed <= SWIFT" in stream and "o.vx" in roam  # a fast drone does not order pieces it has passed before they are built
    assert "this.strayed()" in tour[tour.index('if (name === "drone") {'):]
    here = re.search(r"\n  here\(\).*?\n  \}\n", tour, re.S)[0]
    assert "shore(" in here  # a picture lost far away comes back there


def test_every_book_of_plans_and_every_open_building_is_on_its_list():
    """scripts/tour_rooms.mjs writes the two lists. A name without a file would leave the visitor at a closed door."""
    plans = re.findall(r'^  \["([^"]+)","([\w-]+)",(\d+),', CODE["tour-plans.js"], re.M)
    assert {book for _, book, _ in plans} == {name[:-3] for name in CODE if name.startswith("tour-plan-")}
    for book in {book for _, book, _ in plans}:
        rows = re.findall(r'^\s+(?:\{ )?name: (\[[^\]]+\]|"[^"]+")', CODE[f"{book}.js"], re.M)  # one plan may serve a complex the map splits in two
        names = [name for row in rows for name in re.findall(r'"([^"]+)"', row)]
        assert names == [name for name, other, _ in plans if other == book], book
        assert len(re.findall(r"\bsure: [012]\b", CODE[f"{book}.js"])) >= len(names), book  # what is real and what is a guess is told on the screen
    sites = [json.loads(line.strip().rstrip(",")) for line in CODE["tour-in.js"].splitlines() if line.startswith('  {"file"')]
    assert {site["file"] for site in sites} == {name[:-3] for name in CODE if name.startswith("tour-in-")}
    for site in sites:
        assert site["name"] and site["sure"] and abs(math.hypot(*site["n"]) - 1) < 0.01 and site["wide"] > 1 and site["tall"] > 1.9, site["file"]


@pytest.mark.skipif(not NODE, reason="needs node 22 or later")
def test_every_room_of_every_home_can_be_walked_to():
    done = subprocess.run([NODE, str(ROOT / "scripts" / "tour_rooms.mjs"), "walk"], capture_output=True, text=True, encoding="utf-8", timeout=300)
    assert done.returncode == 0 and "막힌 곳이 있는 집 0채" in done.stdout, (done.stdout + done.stderr)[-2000:]


def test_the_walk_is_served(tmp_path):
    client = TestClient(create_app(db_path=tmp_path / "empty.db", start_scheduler=False))
    slides = [f"tour/{name}" for s in SLIDES for name in s[:2]]
    for path in (*CODE, "tour.css", "tour/107613.json", "tour/hero.bin", "tour/hero.webp", "tour/hero-fine.webp", "tour/folk.bin.br", "tour/folk.webp", "tour/exotics.bin", "tour/aventador.webp", *slides, "vendor/three.js"):
        assert client.get(f"/mobile/assets/{path}").status_code == 200, path
    tiles_meta = client.get("/mobile/assets/tour/t/tiles.json")
    assert tiles_meta.status_code == 200 and tiles_meta.json().get("pieces") == 1
    pieces_res = client.get("/mobile/assets/tour/t/pieces.json.br")
    assert pieces_res.status_code == 200 and pieces_res.headers.get("content-encoding") == "br"
    for kind in ("n", "m", "f"):
        sample = next((ASSETS / "tour" / "t" / kind).glob("*.br"))
        res = client.get(f"/mobile/assets/tour/t/{kind}/{sample.name}")
        assert res.status_code == 200 and res.headers.get("content-encoding") == "br", (kind, sample.name)
    for name in ("107613", *re.search(r'Promise\.all\(\[([^\]]*)\]', CODE["tour-matter.js"])[1].replace('"', "").split(", ")):
        assert client.get(f"/mobile/assets/tour/{name}.webp").headers["content-type"] == "image/webp", name
    app = client.get("/mobile/assets/app.js").text
    for number in re.findall(r'\{ no: "(\d+)"', app):
        assert (ASSETS / "tour" / f"{number}.json").exists() and (ASSETS / "tour" / f"{number}.webp").exists()
    assert 'id="nav-visit"' in client.get("/").text
