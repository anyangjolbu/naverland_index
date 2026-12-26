"""The tiles of the 3D walk that scripts/build_region.py makes: every one can be opened, stood in and left for the next."""

import base64
import functools
import json
import math
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

brotli = pytest.importorskip("brotli")
np = pytest.importorskip("numpy")

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from tour_fold import fold, unfold  # noqa: E402

APP = ROOT / "web_mobile" / "assets" / "tour"
TILES = Path(os.environ.get("TOUR_TILES") or APP / "t")  # a build folder has every tile whole, the app only some
LIST = json.loads((TILES / "tiles.json").read_text(encoding="utf-8"))
WHOLE = [name for name in LIST["tiles"] if (TILES / f"{name}.json.br").exists()]
KINDS = set(range(8))
CLEAR = "3_4,3_5,3_6"  # pieces with bridges and ramps: 반포대교 and its ends
RIVERSIDE = "3_6,6_6,7_7"  # pieces with a cycleway by the 한강


def read(name: str) -> dict:
    return json.loads(brotli.decompress((TILES / f"{name}.json.br").read_bytes()))


def numbers(text: str, kind: str = "<i2"):
    return np.frombuffer(base64.b64decode(text), dtype=kind).astype(int)


def corners(ring):
    return np.cumsum(np.array(ring).reshape(-1, 2), axis=0) / 10


def inside(x, y, ring) -> bool:
    odd = False
    for (ax, ay), (bx, by) in zip(ring, np.roll(ring, -1, axis=0)):
        if (ay > y) != (by > y) and x < ax + (bx - ax) * (y - ay) / (by - ay):
            odd = not odd
    return odd


def height(model, k, x, y) -> float:
    side, size = model["ground"]["side"], model["ground"]["sizes"][k]
    grid = numbers(model["ground"]["heights"][k]).reshape(side + 1, side + 1)
    return grid[round(y / size + side / 2), round(x / size + side / 2)] / model["ground"]["units"][k]


def test_the_list_names_the_files():
    assert LIST["step"] == 800 and LIST["home"] == "107613" and "0_0" not in LIST["tiles"]
    assert {p.name.removesuffix(".json.br") for p in TILES.glob("*.br")} - {"pieces", "0_0"} == set(WHOLE)
    assert {name for name, row in LIST["tiles"].items() if row.get("light")} == (set(LIST["tiles"]) - set(WHOLE) if TILES == APP / "t" else set())
    for name, row in LIST["tiles"].items():
        assert name == "{}_{}".format(*row["at"]) and row["dong"].split()[0].endswith("구") and row["name"]
    if LIST.get("pieces"):
        pieces = json.loads(brotli.decompress((TILES / "pieces.json.br").read_bytes()))
        assert {p.name.removesuffix(".json.br") for p in (TILES / "n").glob("*.br")} == set(pieces["near"])
        assert {p.name.removesuffix(".json.br") for p in (TILES / "c").glob("*.br")} == set(pieces["cores"])  # the grounds made by hand stand on pieces like the others
        assert LIST["home"] in pieces["cores"] and pieces["starts"]["0_0"]
        for key, row in pieces["cores"].items():
            assert row["near"] and set(row["near"]) <= set(pieces["near"]) and row["name"] and row["blocks"], key
            made = json.loads(brotli.decompress((TILES / "c" / f"{key}.json.br").read_bytes()))
            assert made["name"] == row["name"] and made["styles"] and made["plots"], key
            for near in row["near"]:
                assert key in json.loads(brotli.decompress((TILES / "n" / f"{near}.json.br").read_bytes()))["cores"], (key, near)
        assert {p.name.removesuffix(".json.br") for p in (TILES / "m").glob("*.br")} == set(pieces["mid"])
        assert {p.name.removesuffix(".json.br") for p in (TILES / "f").glob("*.br")} == set(pieces["far"])
        assert set(pieces["starts"]) - {"0_0"} == set(LIST["tiles"])


def test_everywhere_the_drone_can_land_is_on_its_map():
    """The drone flies wherever there is a middle piece. Every piece that can be walked on must lie there, with a place to stand not far away."""
    if not LIST.get("pieces"):
        pytest.skip("a build folder without pieces")
    pieces = json.loads(brotli.decompress((TILES / "pieces.json.br").read_bytes()))
    mid, starts = set(pieces["mid"]), {tuple(map(int, name.split("_"))) for name in pieces["starts"]}
    for name in pieces["near"]:
        i, j = ((int(v) * 400 + 200) // 800 for v in name.split("_"))  # the tile of its middle
        assert f"{i}_{j}" in mid, name
        assert any((i + a, j + b) in starts for a in range(-2, 3) for b in range(-2, 3)), name


@pytest.mark.parametrize("name", WHOLE)
def test_a_tile_can_be_walked(name):
    assert (TILES / f"{name}.json.br").stat().st_size < 760_000
    folded = read(name)
    assert folded["tile"] == 1 and folded["folded"] == 1 and not folded["blocks"]
    model = unfold(folded)
    count = len(model["around"])
    assert all(0 <= row[0] < len(folded["around"]) for key in ("dress", "labels", "shops") for row in model[key])
    assert {row[2] for row in model["around"]} <= KINDS and all(len(ring) >= 6 and tall > 0 for ring, tall, *_ in model["around"]), count
    at, pairs = numbers(model["paths"][0]).reshape(-1, 2) / 10, numbers(model["paths"][1], "<u2").reshape(-1, 2)
    assert len(at) > 1 and len(pairs) and pairs.max() < len(at) and (pairs[:, 0] != pairs[:, 1]).all()
    x, y, _ = model["start"]
    assert np.hypot(*(at - [x, y]).T).min() < 1.5
    near = [corners(ring) for ring, *_ in model["around"] if abs(ring[0]) < 2500 and abs(ring[1]) < 2500]
    assert not any(inside(x, y, ring) for ring in near)
    reach = model["ground"]["side"] * 8 / 2
    assert reach > 540 + 60


@pytest.mark.parametrize("name", WHOLE)
def test_the_ground_goes_on_in_the_next_tile(name):
    i, j = LIST["tiles"][name]["at"]
    here = None
    for di, dj in ((1, 0), (0, 1)):
        if f"{i + di}_{j + dj}" not in WHOLE:
            continue
        here = here or unfold(read(name))
        there = unfold(read(f"{i + di}_{j + dj}"))
        steps = [abs(height(here, 0, 400 * di + s * dj, 400 * dj + s * di) - height(there, 0, -400 * di + s * dj, -400 * dj + s * di)) for s in range(-400, 401, 80)]
        assert max(steps) <= 1.0, (name, di, dj, steps)


def test_folding_keeps_what_is_near():
    model = json.loads((APP / "107613.json").read_text(encoding="utf-8"))
    back = unfold(json.loads(json.dumps(fold(model))))
    near = len(fold(model)["around"])
    assert back["around"][:near] == model["around"][:near]
    assert back["ground"]["heights"][:3] == model["ground"]["heights"][:3]
    rows = lambda m: sorted(map(tuple, numbers(m["trees"]).reshape(-1, 3).tolist()))
    assert rows(back) == rows(model)

    def ways(m):
        at, pairs = numbers(m["paths"][0]).reshape(-1, 2).tolist(), numbers(m["paths"][1], "<u2").reshape(-1, 2).tolist()
        return sorted(tuple(sorted((tuple(at[a]), tuple(at[b])))) for a, b in pairs)

    assert ways(back) == ways(model)


def test_bridges_are_no_steps():
    """Every deck climbs evenly."""
    seen = 0
    for name in WHOLE:
        model = read(name)
        for kind, half, line, high, *_ in model.get("decks", ()):
            at = np.cumsum(np.array(line).reshape(-1, 2), axis=0) / 10
            assert len(at) == len(high) and half > 0
            long = np.hypot(*np.diff(at, axis=0).T)
            steep = np.abs(np.diff(high)) / 100 / np.maximum(long, 1)
            assert steep.max(initial=0) < (1.5 if kind == 5 else 0.85 if kind else 0.45), (name, kind, at[0])  # a few ramps and ends of footbridges are still steep
            seen += 1
    assert seen > 100


def test_a_path_by_the_water_is_even():
    """The ground falls off to the river within a cell. A cycleway that wanders along that edge is laid level across and climbs gently."""
    pytest.importorskip("scipy")
    pytest.importorskip("shapely")
    from shapely.geometry import box
    from tour_paths import CYCLE, ribbons

    ground = lambda x, y: np.interp(np.asarray(y, dtype=float), [0, 8], [-9.0, -5.0]) + 0.2 * np.sin(np.asarray(x, dtype=float) / 9)
    firm = lambda x, y: np.full(np.shape(x), -5.0)
    line = [(x, 5 + 4 * math.sin(x / 25)) for x in range(-200, 201, 5)]
    flat = [round(v * 10) for v in line[0]] + [round((b - a) * 10) for p, q in zip(line, line[1:]) for a, b in zip(p, q)]
    ((kind, half, at, high),) = ribbons([["cycleway", 30, flat, 0]], [], firm, ground, box(-600, -900, 600, 0), [])
    long = np.hypot(*np.diff(np.array(at), axis=0).T)
    slope = np.diff(high) / long
    assert kind == CYCLE and half >= 1.5
    assert np.abs(slope).max() < 0.06 and np.abs(np.diff(slope)).max() < 0.05
    assert (np.array(high) >= ground(*np.array(at).T)).all()


NODE = shutil.which("node")
if NODE and int(subprocess.run([NODE, "--version"], capture_output=True, text=True).stdout[1:].split(".")[0]) < 22:
    NODE = None  # it cannot read the modules of the app


@pytest.mark.skipif(not NODE, reason="no node 22")
def test_nothing_stands_in_the_way_on_the_bridges():
    """A car goes along every lane of the bridges of some pieces, with the code of the app, and meets no tree, lamp, house or railing."""
    done = subprocess.run([NODE, str(ROOT / "scripts" / "check_decks.mjs"), "--jobs", "2", "--only", CLEAR], capture_output=True, encoding="utf-8", timeout=120)
    assert done.returncode == 0, done.stdout + done.stderr


@pytest.mark.skipif(not NODE, reason="no node 22")
def test_the_cycleways_by_the_river_are_smooth():
    done = subprocess.run([NODE, str(ROOT / "scripts" / "check_decks.mjs"), "--paths", "--jobs", "2", "--only", RIVERSIDE], capture_output=True, encoding="utf-8", timeout=120)
    rough = re.search(r"기우는 1m\) (\d+)곳", done.stdout)
    assert rough and int(rough[1]) < 9, done.stdout + done.stderr  # metres of 1.2 km; it was 240 of every km when the paths lay on the ground


def test_pieces_share_nothing():
    """Two tiles next to each other, cut up: a house stands in one piece only, and lines end at its edge."""
    sys.path.insert(0, str(ROOT / "scripts"))
    import tour_fold
    import tour_pieces

    class Ground:
        def at(self, x, y):
            return x * 0

    seen = set()
    for i, j in ((2, -2), (3, -2)):
        model = tour_fold.unfold(read(f"{i}_{j}"))
        for name, cx, cy in tour_pieces.cuts(i, j, 800):
            piece = tour_pieces.near(model, Ground(), cx, cy)
            for ring, *_ in piece["around"]:
                spot = tuple(np.round(tour_pieces.out_of(ring, 10).mean(axis=0) + [i * 800 + cx, j * 800 + cy]).astype(int))
                assert spot not in seen
                seen.add(spot)
            for *_, line, gates, deck, on, edge in piece["street"]["drives"]:
                assert np.abs(tour_pieces.out_of(line, 100)).max() < 200.02
    assert len(seen) > 100


def test_no_house_stands_in_a_lane():
    """A corner in a lane goes, a station over the street stands on pillars, and before any other house the lane ends and goes on behind it."""
    pytest.importorskip("shapely")
    from tour_pieces import OVER, into, opened, out_of

    block = lambda x0, y0, x1, y1: into([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 10)
    lane = lambda y, speed: [0, speed, 1.0, into([(-300, y), (300, y)], 100), [[100, 1], [5500, 1]], 0, [], 0]
    houses = [[block(-20, 0.5, 0, 20), 90, 0, 0, 1], [block(-40, 90, 60, 110), 170, 0, 0, 2], [block(0, 190, 30, 210), 60, 0, 0, 3], [block(50, 30, 60, 40), 60, 0, 0, 4]]
    made = opened({"around": houses, "dress": [], "street": {"drives": [lane(0, 6), lane(100, 11), lane(200, 6)]}})
    assert out_of(made["around"][0][0], 10)[:, 1].min() > 1.1 and made["around"][1:] == houses[1:]
    assert made["dress"] == [[1, OVER, 0]]
    first, second, *cut = made["street"]["drives"]
    assert [first, second] == [lane(0, 6), lane(100, 11)]
    assert [[round(x) for x in out_of(d[3], 100)[:, 0]] for d in cut] == [[-300, -4], [34, 300]]
    assert [d[4] for d in cut] == [[[100, 1]], [[2159, 1]]]


# ── the big buildings made by hand (tour-sites.js) ──────────────────────────


def sites() -> list[dict]:
    text = (APP.parent / "tour-sites.js").read_text(encoding="utf-8")
    rows = re.findall(r'^  \{ name: "([^"]+)"(?:, short: "[^"]+")?, gu: "([^"]+)", book: "(\w+)", at: (\[.*?\])(?:, stand: (\[.*?\]))?, drops: (\[.*?\])(?:, clear: \[[-\d, ]+\])?(?:, calm: \[\[[-\d, \[\]]+\]\])?(?:, open: \[\[[-\d, \[\]]+\]\])?(?:, bare: \[\[[-\d, \[\]]+\]\])?, parts: (\[.*\]) \},$', text, re.M)
    assert len(rows) == text.count("{ name:"), "a site is written in another way than the others"
    return [{"name": n, "gu": gu, "book": book, "at": json.loads(at), "stand": json.loads(stand or "null"), "drops": json.loads(drops), "parts": json.loads(parts)} for n, gu, book, at, stand, drops, parts in rows]


def centroid(ring) -> tuple[float, float]:
    ox, oy = ring[0]
    s = x = y = 0.0
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        k = (a - ox) * (d - oy) - (c - ox) * (b - oy)
        s, x, y = s + k, x + (a + c - 2 * ox) * k, y + (b + d - 2 * oy) * k
    return (ox + x / (3 * s), oy + y / (3 * s)) if abs(s) > 1e-6 else (ox, oy)


@functools.cache
def near_rings(i: int, j: int) -> list[list[tuple[float, float]]]:
    """The outlines of the plain buildings of one 400 m piece, in metres from tile 0_0."""
    path = TILES / "n" / f"{i}_{j}.json.br"
    out = []
    for flat, *_ in json.loads(brotli.decompress(path.read_bytes()))["around"] if path.exists() else []:
        px = py = 0
        ring = []
        for dx, dy in zip(flat[::2], flat[1::2]):
            px, py = px + dx, py + dy
            ring.append((i * 400 - 200 + px / 10, j * 400 - 200 + py / 10))
        out.append(ring)
    return out


def rings_near(x: float, y: float, r: float):
    for i, j in {(math.floor((x + a) / 400) + 1, math.floor((y + b) / 400) + 1) for a in (-r, r) for b in (-r, r)}:
        yield from near_rings(i, j)


def within(x: float, y: float, ring) -> bool:
    odd = False
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            odd = not odd
    return odd


def test_the_move_menu_sets_you_down_outside_every_building():
    """Inside a plain box the walls vanish and only the ledges of each floor hang in the air. A box that a big building replaces is not there."""
    listed = sites()
    gone = [drop for site in listed for drop in site["drops"]]
    for site in listed:
        if site["stand"]:
            x, y = site["stand"]
            boxes = [ring for ring in rings_near(x, y, 60) if within(x, y, ring)]
            assert not [ring for ring in boxes if not any(math.hypot(centroid(ring)[0] - a, centroid(ring)[1] - b) < r for a, b, r in gone)], site["name"]


def test_the_lights_of_big_buildings_have_known_colours():
    known = set(re.findall(r'(\w+): "#[0-9A-Fa-f]{6}"', (APP.parent / "tour-glow.js").read_text(encoding="utf-8")))
    for book in sorted(APP.parent.glob("tour-site-*.js")):
        text = book.read_text(encoding="utf-8")
        for light in re.finditer(r"m\.(?:wash|spot|pool)\(", text):
            end, deep = light.end(), 1
            while deep:
                deep += (text[end] in "([{") - (text[end] in ")]}")
                end += 1
            for name in re.findall(r'"([a-z]+)"', text[light.end():end]):
                assert name in known, f"{book.name}: {name}"


def test_every_big_building_has_its_shape_and_takes_the_place_of_the_one_on_the_map():
    """A shape without a file leaves a hole in the city, and a wrong place leaves the plain box standing inside the new building."""
    listed = sites()
    assert len({s["name"] for s in listed}) == len(listed)
    recipes = set(re.findall(r"^  (\w+): \{ wall:", (APP.parent / "tour-grand.js").read_text(encoding="utf-8"), re.M))
    towns = json.loads((TILES / "tiles.json").read_text(encoding="utf-8"))["tiles"]
    gus = {row["dong"].split(" ")[0] for row in towns.values()}
    for site in listed:
        assert site["gu"] in gus, site["name"]
        code = (APP.parent / f"tour-site-{site['book']}.js").read_text(encoding="utf-8")
        for shape, _, _, *more in site["parts"]:
            assert f"export function {shape}(m)" in code, shape
            assert [type(v) for v in more] in ([], [bool], [bool, int]), shape  # seen from afar, and how many metres it reaches into the pieces around
        for x, y, r in site["drops"]:
            hit = sum(math.hypot(mx - x, my - y) < r for mx, my in map(centroid, rings_near(x, y, r)))
            assert hit, f"{site['name']}: nothing stands at {x}, {y}"
    # a skin that is not in the table would be drawn as the first one
    words = {w for book in {s["book"] for s in listed} for w in re.findall(r'"([a-z]+[A-Z][A-Za-z0-9]*)"', (APP.parent / f"tour-site-{book}.js").read_text(encoding="utf-8"))}
    assert words <= recipes, words - recipes
