"""Builds the model behind the 3D 임장 screen: web_mobile/assets/tour/<complex>.json

    pip install osmium shapely pillow                              (needed only here, not by the server)
    python scripts/build_tour.py south-korea.osm.pbf 107613 shops.zip
                                                                   extract: https://download.geofabrik.de/asia/south-korea.html
                                                                   shops: https://www.data.go.kr/data/15083033/fileData.do

Cutting the surroundings out of the extract takes two or three minutes. The cut is kept next to it as
<extract>.<complex>.cut.pickle, so running again to change the model takes under a minute. Delete it for new data.

What is in the model:
  * the blocks of the complex with every wing and its floors, the buildings, roads, paths, water and parks around it
  * the streets with their real width, kerbs, lanes, crossings, lights, lamps and trees (see tour_streets.py)
  * the ground, with the river bed, the riverside park and the hills on the horizon
  * for every window bay on every floor: how many degrees of the river can be seen, and how long the sun shines in on
    the shortest day. Other buildings are counted, trees, noise barriers and balconies are not.
  * the names of the shops in the buildings nearby and the floor each is on, for the signs. Without shops.zip there are none.

Map data (c) OpenStreetMap contributors, ODbL: the screen has to say so. Hills: GEDTM30 (OpenGeoHub, CC BY 4.0), see
tour_terrain.py. Shops: 소상공인시장진흥공단 상가(상권)정보, open data without restrictions on use.
"""

from __future__ import annotations

import base64
import csv
import io
import json
import math
import pickle
import random
import re
import sys
import time
import zipfile
from collections import Counter, defaultdict
from dataclasses import dataclass, field, replace
from datetime import date
from functools import lru_cache
from pathlib import Path

import numpy as np
from shapely import STRtree, contains_xy, get_coordinates, point_on_surface, points, prepare
from shapely.affinity import rotate
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import nearest_points, unary_union

import tour_pieces
import tour_terrain
from tour_plans import PLANS
from tour_level import driven, shaped
from tour_level import near as raised
from tour_paths import ribbons
from tour_streets import FAST, WIDTH, Avenue, Flyover, SchoolZone, Streets, lanes_of, lines_of

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web_mobile" / "assets" / "tour"


WATER, PARK, BANK = -11.0, -5.5, 3.0


@dataclass(frozen=True)
class Dip:
    """A street below the ground, from where it leaves the surface to where it is back."""

    name: str
    line: tuple  # metres east and north, height of the floor; None is the height of the ground there
    half: float
    marks: tuple = ()  # lines on the floor: metres to the right of its middle, 1 for yellow, 1 for dashes
    car: int = 1  # 0 for a way on foot
    clear: float = 4.2  # from the floor to the ceiling
    wall: str = ""  # the colour of its bricks, plain concrete without
    sign: str = ""  # over the way in
    fast: bool = False  # a fast road: in a tile tour_level.py digs it, with those before and behind it

    @property
    def way(self) -> LineString:
        return LineString([p[:2] for p in self.line])


@dataclass(frozen=True)
class Place:
    name: str
    lat: float  # the middle of the model
    lng: float
    site: str  # OpenStreetMap id of the grounds
    levels: dict[tuple[str, str], int] = field(default_factory=dict)  # (grounds, block) -> floors the map does not have
    floors: dict[str, int] = field(default_factory=dict)  # OpenStreetMap id of a piece of a building, or of the building for what is left without its pieces -> floors the map has wrong
    dong: str = ""
    station: str = ""
    line: tuple[str, ...] = ()  # the metro line: name, sign, colour
    exits: tuple[str, ...] = ()
    booth: str = ""  # the exit with a telephone box next to it
    river_gate: str = ""  # the underpass to the riverside
    embankment: str = ""  # the road on the river wall
    offset: tuple = (0, 0)  # metres from 아크로리버파크, where tour_plans.py counts from
    underpass: str = ""  # a street that dips below the gardens
    underpass_half: float = 6.4  # metres from its middle to its walls
    yard: tuple[int, int, int] = (-390, -480, 1080)  # where the ground is drawn in detail: west and south edge, metres along each side
    widths: dict[str, float] = field(default_factory=dict)  # carriageways that the room between the grounds does not tell
    drives: tuple = ()  # ways into the grounds, wider than the map says: metres east and north of both ends, metres of asphalt
    squares: tuple = ()  # more paved ground: metres east and north of its middle, degrees it looks to, metres across and deep
    groves: tuple = ()  # metres east and north of a point in each park that is thick with trees
    avenues: tuple[Avenue, ...] = ()  # main roads with bus lanes in the middle
    zones: tuple[SchoolZone, ...] = ()  # streets with a red coat; a primary school gets one by itself
    banks: tuple = ()  # raised ground under a road: metres to its edge, then points (metres east and north, height). It falls one metre in two beside them
    pits: tuple = ()  # low ground: metres east and north of its middle, metres around it, height
    dips: tuple[Dip, ...] = ()  # more streets that go below others
    landings: tuple = ()  # where a bridge ends on the raised ground: its name, a point there, the direction over the river
    lawns: tuple = ()  # planted ground the map leaves out: its kind, points around it. The streets are cut out of it
    moves: tuple = ()  # points of the map that leave no room for what is built between them: from where, to where
    flyovers: tuple[Flyover, ...] = ()  # elevated roads in the middle of a street
    boards: tuple = ()  # blue signs over a main road: its name, metres from its start, side (1 drives on from the start), the places ahead
    fountain: str = ""  # jets along a bridge
    start: tuple = ()  # where a visit begins: metres east and north of the middle, degrees to look
    spots: tuple = ()  # places by the river to walk to: name, note, metres east and north, degrees to look
    sights: tuple = ()  # more names to read from the windows: name, metres east and north, height
    looks: tuple = ()  # how the walls of a neighbouring complex or building look: name on the map, windows, colours (see tour-town.js)

    @property
    def tile(self) -> bool:
        """A square of a district without a complex of its own (see build_region.py): nothing in it is written by hand."""
        return not self.site


def beside(place: Place, dx: float, dy: float) -> dict:
    """What was measured by hand of the roads round a place, as seen from a middle dx metres east and dy north of its own."""
    to = lambda p: (p[0] - dx, p[1] - dy, *p[2:])
    return {
        "underpass": place.underpass, "underpass_half": place.underpass_half,
        "banks": tuple((half, *map(to, line)) for half, *line in place.banks), "pits": tuple(map(to, place.pits)),
        "dips": tuple(replace(d, line=tuple(map(to, d.line))) for d in place.dips),
        "landings": tuple((name, to(at), way) for name, at, way in place.landings),
        "lawns": tuple((kind, tuple(map(to, ring))) for kind, ring in place.lawns),
        "moves": tuple((to(a), to(b)) for a, b in place.moves),
        "flyovers": tuple(replace(f, start=to(f.start)) for f in place.flyovers),
    }


PLACES = {
    "107613": Place(
        "아크로리버파크", 37.50632, 126.99402, "w412614475",
        levels={("w412477947", str(n)): v for n, v in {101: 32, 102: 32, 103: 31, 104: 30, 105: 35, 106: 35}.items()},
        # counted on aerial pictures: the south wings of 105 and 110 have 31 floors, the north wings of 105 and 106 are as high as that of 110, the piece between the wings of 111 as the low one
        floors={"w543323177": 31, "w543323179": 31, "r7766717": 20, "w543646528": 20, "r7770398": 14},
        dong="반포동", station="신반포", line=("9호선", "9", "#B79A5B"), exits=("1", "2", "3", "4"), booth="2",
        river_gate="반포안내센터 나들목", embankment="올림픽대로", underpass="신반포지하보차도", fountain="달빛무지개분수",
        start=(-6, -154, 330),  # on the way from the station, with blocks rising on both sides
        spots=(("반포한강공원", "편의점 앞", 12, 236, 29), ("세빛섬 앞", "", 144, 514, -20), ("잠수교", "", 366, 498, -21), ("서래섬", "", -250, 214, 11)),
        widths={"신반포로15길": 13.2, "신반포로16길": 16.0, "반포대로": 13.4},
        drives=((-24.7, -109.2, -54.4, -125.8, 7.4), (88.0, -47.9, 65.2, -7.8, 9.4), (5.6, 108.1, 21.2, 81.4, 7.4), (205.2, 21.7, 235.1, 37.9, 7.0)),  # gates 1, 2 and 3, and that of 원베일리, down to the car parks
        squares=((80.4, -34.0, 331, 27, 15),),  # around the main gate
        groves=((205, 250),),  # between the river road and the complexes
        avenues=(
            Avenue(
                "신반포로",
                platforms=(("신반포역.세화여중고", 1, 838, 903), ("신반포역", -1, 949, 1015), ("구반포역", 1, 326, 392.5), ("구반포역", -1, 401.5, 467)),
                pockets=((1, 1118, 1174),), gaps=((900, 952), (1172, 1204), (1451, 1506)), crossings=(397,),
                signals=(("구반포역", 393, 401), ("신반포역 사거리", 903, 949), ("신반포로19길", 1174, 1204), ("반포대로", 1454, 1503)), words=("고속/터미널", "이수/교차로"),
            ),
        ),
        # 반포대로 climbs to the bridge on raised ground, with the ramps of the riverside road beside it. Heights from photographs
        banks=(
            (25, (505, 170, 0), (495, 200, 0.2), (484, 230, 0.7), (472, 260, 1.5), (456, 301, 2.9), (445.5, 333, 4.3), (434, 360, 5.8), (426, 381, 6.9), (417.5, 400, 7.7), (412.5, 412, 8), (410.5, 417, 8)),
            (4.5, (403.6, 412.2, 8), (402, 398, 8), (395, 388, 7.9), (380, 382.4, 7.3), (272.6, 321.5, 3.3)),
            (4.5, (392.5, 385, 7.8), (398.6, 376.4, 7.5), (398.7, 368.1, 6.6), (393, 364.2, 6), (365, 344.7, 3.5)),
            (4.5, (427, 326.4, 4), (418.5, 339.9, 4), (408, 346.7, 3.9), (387, 351.7, 3.7), (365, 344.7, 3.5), (273.5, 299.3, 3)),
            (4.5, (417, 422.4, 8), (430.6, 415.2, 8), (448.2, 417.3, 7.4), (468.7, 429.1, 6.4), (569.6, 484.8, 3.2)),
            (4.5, (448.2, 417.3, 7.4), (442.2, 409.3, 7.6), (446, 402.1, 7.5), (457, 396.5, 7.2)),
            (4.5, (427.9, 399.5, 7.9), (443, 398, 7.6), (457, 396.5, 7.2), (472.6, 402.8, 6.3), (561, 451, 3.2)),
            (4.5, (458.3, 333.3, 4.3), (455.2, 356.8, 5.5), (456.2, 377.3, 6.4), (465.3, 396.7, 6.6), (472.6, 402.8, 6.3)),
        ),
        pits=((382, 481.5, 21, PARK), (400, 464, 1, PARK)),  # the roundabout under the bridge, and where the foot tunnel comes out
        dips=(
            Dip("잠수교 가는 길", ((469.9, 264.6, None), (463.3, 282.2, 0.6), (447, 323.6, -1.9), (388.8, 465.8, PARK)), 4.3, marks=((0, 1, 0),), clear=5.2, wall="#5C4037", sign="잠수교"),
            Dip("잠수교 보행로", ((469.2, 284.5, None), (452.9, 325.9, 0.2), (396.2, 464.8, PARK)), 1.7, car=0, clear=2.9, wall="#5C4037"),
            Dip("올림픽대로", ((270, 305, None), (382.7, 370.3, 2), (454.7, 407.7, 2), (575, 473.6, None)), 8.9, marks=((-3.3, 0, 1), (0, 0, 1), (3.3, 0, 1)), fast=True),
        ),
        lawns=(("garden", ((454, 268), (441, 301), (439, 313), (425, 365), (418.5, 392), (428, 398), (446, 359), (458, 333), (478, 284), (484, 268))),),
        landings=(("반포대교", (411, 413), (-0.342, 0.94)),),
        moves=(
            ((483.5, 219.6), (485.1, 222)), ((469, 259.5), (471.5, 260.4)), ((460.8, 281.3), (463.3, 282.2)), ((444.7, 322.8), (452.8, 309)), ((475.1, 261.4), (476.9, 262)), ((461.5, 294.7), (465.1, 295)), ((449.7, 324.6), (452.9, 325.9)), ((397.7, 456.3), (395.6, 466.2)),
            ((390.4, 383.3), (389.5, 385.6)), ((393.5, 383.1), (392.5, 385)), ((382, 379), (380, 382.4)), ((363.1, 347.8), (365, 344.7)),
            ((455.5, 399.1), (457, 396.5)), ((462.9, 402.3), (465, 398.8)), ((470.5, 406.5), (472.6, 402.8)), ((559.9, 452.7), (561, 451)),
        ),
        flyovers=(
            # from photographs: as high as a bus needs over the crossroads, piers for eight spans, walls below the two ramps
            Flyover("강남터미널고가도로", "반포대로", (529.6, 106.2), 504, slopes=((0, 0), (90, 0.0376), (180, 0.0376), (250, 0), (301, 0), (361, -0.048), (424, -0.048), (504, 0)), open=(214, 377)),
        ),
        zones=(SchoolZone("신반포로15길", red=((14, 62), (88, 152), (176, 206)), crossings=(64, 86, 110, 134, 154, 174)),),
        boards=(("신반포로", 806, 1, ("고속터미널",)), ("신반포로", 1262, -1, ("구반포역", "이수교차로")), ("신반포로", 210, 1, ("신반포역", "고속터미널")), ("신반포로", 560, -1, ("이수교차로",))),
        sights=(("세빛섬", 171, 684, 18), ("서래섬", -396, 165, 4), ("반포대교", 230, 850, 14), ("잠수교", 330, 610, -2), ("동작대교", -1010, 640, 16), ("한남대교", 1750, 2080, 14)),
        looks=(
            ("래미안원베일리", "curtain", "onebailey"), ("래미안원펜타스", "modern", "pentas"), ("신반포센트럴자이", "modern", "xi"), ("반포 힐스테이트", "modern", "hillstate"),
            ("래미안 퍼스티지", "painted", "firstige"), ("반포푸르지오", "painted", "prugio"), ("신반포2차", "slab", "shin2"),
            ("신반포상가", "old", "arcade"), ("원베일리 스퀘어", "mall", "mall"), ("나인반포", "mall", "mall"), ("래미안퍼스티지중심상가", "mall", "mall2"), ("래미안퍼스티지신반포역상가", "office", "granite"),
            ("반포성당", "church", "chapel1"), ("남서울교회", "church", "chapel1"), ("신반포교회", "church", "chapel2"), ("남서울교회 비전센터", "office", "brick1"),
        ),
    ),
}

# What one looks for from a window: name, where, metres from its foot to the top, and how it is drawn
LANDMARKS = [
    ("N서울타워", 37.55125, 126.98828, 236, "tower"), ("롯데월드타워", 37.51258, 127.10252, 555, "spire"), ("63빌딩", 37.51983, 126.94022, 0, ""),
    ("국립중앙박물관", 37.52394, 126.98046, 0, ""), ("관악산", 37.4451, 126.9641, 0, ""), ("북한산", 37.6400, 126.9780, 0, ""), ("청계산", 37.4227, 127.0425, 0, ""),
]  # fmt: skip

# Heights in metres above the ground of the complex
# The heights in the building register go up 3.1 m per floor in every block, with 2.5 m below the first floor
FLOOR, PLINTH, EYE = 3.1, 2.5, 1.5
BAY = 3.4  # metres of wall per window
VIEW = 60  # degrees to either side that can be seen from inside a room

Ring = list[tuple[float, float]]  # metres east and north of the middle


# ── reading the map ─────────────────────────────────────────────────────────

AREA_KEYS = ("building", "building:part", "landuse", "leisure", "amenity", "natural", "man_made", "place", "waterway")
LINE_KEYS = ("highway", "railway", "man_made", "waterway")
REACH = (6300, 6300)  # metres east-west and north-south that are cut out


class Frame:
    """Degrees to metres around a point."""

    def __init__(self, lat: float, lng: float):
        self.lat, self.lng = lat, lng
        self.kx, self.ky = 111_320 * math.cos(math.radians(lat)), 110_990

    def xy(self, lat: float, lng: float) -> tuple[float, float]:
        return (lng - self.lng) * self.kx, (lat - self.lat) * self.ky

    def back(self, x: float, y: float) -> tuple[float, float]:
        return self.lat + y / self.ky, self.lng + x / self.kx


def cut(pbf: Path, frame: Frame) -> dict[str, list]:
    """Areas, lines and points with their tags, in metres."""
    import osmium
    from osmium.osm import NODE, RELATION, WAY

    small = pbf.with_name(pbf.name + ".box.osm.pbf")
    ids = osmium.IdTracker()
    (south, west), (north, east) = frame.back(-REACH[0], -REACH[1]), frame.back(*REACH)
    for o in osmium.FileProcessor(str(pbf), NODE):
        if south <= o.location.lat <= north and west <= o.location.lon <= east:
            ids.add_node(o.id)
    with osmium.BackReferenceWriter(str(small), ref_src=str(pbf), overwrite=True, relation_depth=1) as out:
        for o in osmium.FileProcessor(str(pbf), WAY).with_filter(ids.contains_filter()):
            out.add(o)
            ids.add_way(o.id)
        for o in osmium.FileProcessor(str(pbf), RELATION).with_filter(ids.contains_filter()):
            if o.tags.get("type") == "multipolygon" or "building" in o.tags:
                out.add(o)
        for o in osmium.FileProcessor(str(pbf), NODE).with_filter(osmium.filter.EmptyTagFilter()):
            if south <= o.location.lat <= north and west <= o.location.lon <= east:
                out.add(o)
    found = read(small, frame)
    small.unlink()
    return found


def read(pbf: Path, frame: Frame) -> dict[str, list]:
    import osmium

    found: dict[str, list] = {"areas": [], "lines": [], "points": []}
    ring = lambda nodes: [frame.xy(n.lat, n.lon) for n in nodes]
    for o in osmium.FileProcessor(str(pbf)).with_areas(osmium.filter.KeyFilter(*AREA_KEYS)).with_locations():
        tags = dict(o.tags)
        if o.is_area():
            polygons = [(ring(outer), [ring(inner) for inner in o.inner_rings(outer)]) for outer in o.outer_rings()]
            if polygons and any(k in tags for k in AREA_KEYS):
                found["areas"].append((("w" if o.from_way() else "r") + str(o.orig_id()), tags, polygons))
        elif o.is_way() and any(k in tags for k in LINE_KEYS):
            nodes = [n for n in o.nodes if n.location.valid()]
            if len(nodes) > 1:
                found["lines"].append((tags, ring(nodes), [n.ref for n in nodes]))
        elif o.is_node() and tags:
            found["points"].append((tags, frame.xy(o.location.lat, o.location.lon)))
    return found


def load(pbf: Path, complex_no: str, frame: Frame) -> dict[str, list]:
    kept = pbf.with_name(f"{pbf.name}.{complex_no}.cut.pickle")
    if not kept.exists():
        kept.write_bytes(pickle.dumps(cut(pbf, frame)))
    return pickle.loads(kept.read_bytes())


@lru_cache(maxsize=None)
def _shape(_: int, kept: Kept) -> Polygon | MultiPolygon:
    polygons = kept.it
    return unary_union([Polygon(outer, inner).buffer(0) for outer, inner in polygons])


class Kept:
    """Holds on to a list, so that its id stays its own while its shape is remembered."""

    def __init__(self, it):
        self.it = it

    def __hash__(self):
        return id(self.it)

    def __eq__(self, other):
        return self.it is other.it


def shape(polygons) -> Polygon | MultiPolygon:
    """The same list is asked for again and again. forget() before the next place."""
    return _shape(id(polygons), Kept(polygons))


forget = _shape.cache_clear


def pieces(geometry) -> list[Polygon]:
    if geometry.is_empty:
        return []
    return [g for g in getattr(geometry, "geoms", [geometry]) if isinstance(g, Polygon) and g.area > 0.5]


def pieces_of_line(geometry) -> list[list[tuple[float, float]]]:
    return [list(g.coords) for g in getattr(geometry, "geoms", [geometry]) if not g.is_empty]


def number(text: str | None) -> float | None:
    found = re.match(r"\s*(\d+(?:\.\d+)?)", text or "")
    return float(found.group(1)) if found else None


# ── buildings ───────────────────────────────────────────────────────────────


@dataclass
class Prism:
    """Walls straight up from the ground on a simple outline without holes."""

    ring: Ring  # counterclockwise, first point not repeated
    top: float
    levels: int = 0
    base: float = 0.0
    bays: list[int] = field(default_factory=list)  # windows side by side on each wall


def ring_of(polygon: Polygon, slack: float = 0.0) -> Ring:
    """Holes are left out. Points on a straight wall go."""
    line = orient(Polygon(polygon.exterior).simplify(slack), 1.0).exterior.coords[:-1]
    return [(round(x, 1), round(y, 1)) for x, y in line]


def height_of(level: int) -> float:
    """The upper edge of a floor."""
    return PLINTH + level * FLOOR


def blocks(found: dict[str, list], place: Place) -> list[dict]:
    """The blocks of the complex, each as the prisms of its wings and what stands on the roof."""
    site = next(shape(p) for i, _, p in found["areas"] if i == place.site).buffer(3)
    prepare(site)
    whole = [({**t, "id": i}, shape(p)) for i, t, p in found["areas"] if t.get("building") == "apartments" and "building:part" not in t]
    whole = [(t, s) for t, s in whole if t.get("name", "").isdigit() and site.contains(s.representative_point())]
    parts = [(place.floors.get(i) or int(number(t.get("building:levels")) or 0), shape(p)) for i, t, p in found["areas"] if "building:part" in t]
    # An outline may leave out a tower of its block: what stands on the grounds outside every outline goes to the block next to it
    drawn = unary_union([s for _, s in whole])
    for part in [s for levels, s in parts if levels and site.contains(s) and s.intersection(drawn).area < 0.5 * s.area]:
        n = min(range(len(whole)), key=lambda n: whole[n][1].distance(part))
        whole[n] = whole[n][0], unary_union([whole[n][1], part])
    out = []
    for tags, outline in sorted(whole, key=lambda b: int(b[0]["name"])):
        mine = [(levels, s) for levels, s in parts if levels and s.intersection(outline).area > 0.6 * s.area]
        top_level = max([int(tags["building:levels"]), *(levels for levels, _ in mine)])
        rest = outline.difference(unary_union([s for _, s in mine]).buffer(0.05)) if mine else outline
        mine += [(place.floors.get(tags["id"]) or int(tags["building:levels"]), piece) for piece in pieces(rest.buffer(-0.3).buffer(0.3)) if piece.area > 12]
        wings = [Prism(ring_of(piece, 0.15), round(height_of(levels) + 1.2, 1), levels) for levels, s in mine for piece in pieces(s)]
        # Lift rooms and the crown: up to the registered height, set back from the walls of the highest wings
        register, highest = float(tags["height"]), max(wings, key=lambda w: (w.levels, Polygon(w.ring).area))
        roof = max(pieces(Polygon(highest.ring).buffer(-3.2)), key=lambda p: p.area, default=None)
        crown = [Prism(ring_of(roof, 0.6), register)] if roof is not None and register > highest.top + 1 else []
        out.append({
            "name": tags["name"], "levels": top_level, "height": register, "homes": int(tags["building:flats"]),
            "wings": wings, "crown": crown, "shape": outline,
        })  # fmt: skip
    return out


HOMES = ("apartments", "residential")
SCHOOLS = ("school", "university", "college", "kindergarten")
LOW = {  # floors of buildings the map gives no height for
    "school": 5, "university": 5, "kindergarten": 2, "church": 4, "house": 2, "detached": 2, "roof": 1, "garage": 1, "garages": 1,
    "service": 1, "commercial": 5, "retail": 3, "office": 8, "apartments": 12, "dormitory": 5, "hospital": 8, "hotel": 12,
}  # fmt: skip


def style(tags: dict, height: float) -> int:
    """0 plain, 1 newer apartments, 2 older apartments, 3 glass, 4 school."""
    kind = tags.get("building", "")
    year = number(tags.get("start_date")) or 0
    if kind in (*HOMES, "dormitory"):
        return 1 if height > 48 or year >= 2004 else 2
    if kind in ("office", "hotel", "hospital") or (height > 34 and kind in ("commercial", "retail", "yes")):
        return 3
    return 4 if kind in SCHOOLS else 0


def use(tags: dict, style: int, has_shops: bool) -> int:
    """What the style does not say: 5 church, 6 shops, 7 a roof on posts. Otherwise 0."""
    kind = tags.get("building", "")
    if kind == "roof":
        return 7
    if kind in ("church", "cathedral", "chapel") or tags.get("amenity") == "place_of_worship":
        return 5
    return 6 if (style == 0 and kind in ("commercial", "retail")) or (style in (0, 3) and has_shops) else 0


def neighbours(found: dict[str, list], place: Place, own, trade: dict) -> list[dict]:
    """Buildings around the complex. The further away, the bigger one has to be."""
    grown = [(k + 1, shape(p)) for i, t, p in found["areas"] for k, (name, *_) in enumerate(place.looks) if "building" not in t and re.sub(r"\s*아파트$", "", t.get("name", "")) == name]
    grounds = {i: shape(p) for i, _, p in found["areas"] if i in {g for g, _ in place.levels}}
    luck = random.Random(7)
    out = []
    buildings = [(t, shape(p)) for _, t, p in found["areas"] if t.get("building", "no") != "no"]
    buildings = [(t, s) for t, s in buildings if not s.is_empty and not s.intersects(own)]
    owner: dict[int, list] = defaultdict(list)  # the shops go to the building closest to where the list puts them
    open_to = [(n, s) for n, (t, s) in enumerate(buildings) if t["building"] not in (*HOMES, *SCHOOLS, "church", "roof") and s.distance(Point(0, 0)) < 900]
    houses = STRtree([s for _, s in open_to])
    for spot, found_here in trade.items() if open_to else ():
        close = houses.query_nearest(Point(spot), max_distance=12)
        if len(close):
            owner[open_to[min(close)][0]] += found_here
    for n, (tags, outline) in enumerate(buildings):
        at, area = outline.representative_point(), outline.area
        far = math.hypot(at.x, at.y)
        kind = tags["building"]
        levels = number(tags.get("building:levels"))
        for (grounds_id, block), floors in place.levels.items():
            if tags.get("name") == block and grounds[grounds_id].contains(at):
                levels = floors
        here = sorted(owner[n], key=lambda s: (s[1], s[2] == 0, s[0])) if n in owner else None  # by floor, estate agents last
        height = number(tags.get("height")) or (levels * (FLOOR + 0.05) + 2 if levels else None)
        if height is None and here and len(here) > 5:  # as high as the highest shop
            height = max(floor for _, floor, _ in here) * 3.6 + 1.7
        if height is None:
            floors = LOW.get(kind) or (3 if area < 180 else 4 if area < 500 else 5)
            height = floors * 3.3 + (luck.uniform(-1.5, 2.5) if far > 700 else 1)
        if far > 900 and area < 90 or far > 1500 and area < 260 and height < 25 or far > 2600 and area < 700 and height < 40 or far > 4300 and height < 62 or far > 6200:
            continue
        slack = 0.3 if far < (350 if place.tile else 700) else 0.8 if far < 700 else 1.2 if far < 1600 else 3.0
        for piece in pieces(outline):
            ring = ring_of(piece, slack)
            for more in (0.3, 1.0, None):  # a narrow neck can close when the corners are rounded
                if len(ring) < 3 or Polygon(ring).is_valid:
                    break
                ring = ring_of(max(pieces(piece.buffer(-0.15).buffer(0.15)), key=lambda g: g.area, default=piece), slack + more) if more else ring_of(piece.convex_hull)
            if len(ring) >= 3 and Polygon(ring).area > 20:
                look = next((k for k, s in grown if far < 1100 and s.contains(at)), 0) if kind in HOMES else next((k for k, (name, *_) in enumerate(place.looks, 1) if name == tags.get("name")), 0)
                looks_like = style(tags, height)
                out.append({"ring": ring, "height": round(height, 1), "style": looks_like, "use": use(tags, looks_like, bool(here)), "far": far, "name": tags.get("name", ""), "levels": int(levels or 0), "at": (at.x, at.y), "look": look, "luck": int(area * 100) % 997, "shops": here or []})  # fmt: skip
                here = None  # one set of signs, on the first piece
    return sorted(out, key=lambda b: b["far"])


# ── shops ───────────────────────────────────────────────────────────────────

TRADES = tuple(  # part of the trade in the open list, the small line on the sign, and the kind of sign (see tour-signs.js)
    (word, label, kind)
    for kind, words in enumerate((
        "부동산 중개=부동산",
        "동물병원 치과 한의원 피부/비뇨기과=피부·비뇨기과 내과/소아과=내과·소아과 외과_의원=외과 이비인후과 안과 신경/정신과=신경·정신과 산부인과 의원",
        "약국",
        "독서실/스터디=스터디카페 입시·교과 미술학원=미술 음악학원=음악 외국어학원=외국어 예술/스포츠=예술·스포츠 교육기관=교육",
        "백반/한정식=한식 분식 칼국수 간이_음식점=음식점 일식 중국집=중화요리 베트남식=베트남_음식 찌개류=탕·찌개 횟집=회 구이/찜=구이 부침개=전 경양식=양식",
        "카페 빵/도넛=베이커리 떡/한과=떡·한과 토스트=토스트·샌드위치 아이스크림",
        "미용실=헤어 네일숍=네일 피부_관리실=피부_관리 체형/비만=체형_관리 마사지 화장품",
        "여성_의류=여성복 기타_의류=의류 신발 가방 액세서리=잡화 한복",
        "의류/이불=옷수선 세탁소=세탁",
        "슈퍼마켓 정육점=정육 채소/과일=채소·과일 반찬 건강보조식품=건강식품 곡물=쌀·잡곡",
        "편의점",
        "요가/필라테스=요가·필라테스 태권도 레크리에이션_교육=스포츠_교육 헬스장=헬스 골프 당구장=당구 테니스장=테니스 종합_스포츠=스포츠",
        "꽃집=꽃 시계/귀금속=시계·귀금속 문구/회화용품=문구 서점 안경 장난감=완구 예술품=갤러리 사진촬영=사진 인테리어 침구 주방 핸드폰=휴대폰 가전제품=가전 철물 주류_소매=주류 복권 가발 애완동물=애견용품 자전거 전기용품=조명 컴퓨터 기념품",
        "치킨 피자 요리_주점=주점",
    ))
    for word, label in (w.replace("_", " ").split("=") if "=" in w else (w.replace("_", " "),) * 2 for w in ((words,) if kind == 0 else words.split(" ")))
)
BRANDS = {"씨유": "CU", "지에스25뉴한강": "GS25", "지에스25": "GS25", "파리바게트": "파리바게뜨", "세븐": "세븐일레븐", "세븐반포래미안": "세븐일레븐", "세븐반포3호점주": "세븐일레븐", "롯데쇼핑롯데슈퍼": "롯데슈퍼", "카페라움": "카페 라움", "한강르네상스반포": "GS25"}
PLACES_IN_NAMES = r"(?:신|뉴)?(?:반포|래미안|원베일리|퍼스티지|고속|잠원|서초)"


def sign(name: str, branch: str) -> str:
    """What the sign of a shop would say: the list runs names, branches and owners together."""
    name = re.sub(r"\(.*?\)|주식회사|^\d층|^엘에스네트웍스", "", name).strip()
    if branch.startswith(("반포", "초지", "잠원")):
        name = re.sub(r"(?<=.)신주?$", "", name)  # 이마트24신 + 반포점
    short = re.sub(rf"\s*{PLACES_IN_NAMES}[가-힣0-9 ]*점$", "", name)
    short = re.sub(r"(?<=[가-힣A-Z0-9]{2})\s*(?:반포)?(?:래미안)?원베일리$", "", short) if not short.startswith("원베일리") else short
    name = short if len(short) > 1 else name
    name = BRANDS.get(name, name)
    name = re.sub(r"(공인중개사)사무소$", r"\1", name)
    return re.sub(r"\s+", " ", name).strip()


def stock(path: Path, west: float = 0, south: float = 0, east: float = 180, north: float = 90) -> tuple[list[tuple], str]:
    """The rows of the list within the box: lat, lng, name, branch, trade, floor. And the month of the list."""
    with zipfile.ZipFile(path) as pack:
        korean = lambda name: name if "서울" in name else name.encode("cp437", "ignore").decode("cp949", "ignore")
        file = next(i for i in pack.infolist() if "서울" in korean(i.filename))
        year, month = re.search(r"(20\d\d)(\d\d)", korean(file.filename)).groups()
        rows = csv.reader(io.TextIOWrapper(pack.open(file), encoding="utf-8", errors="replace"))
        lat, lng, *rest = map(next(rows).index, ("위도", "경도", "상호명", "지점명", "상권업종소분류명", "층정보"))
        found = [(float(row[lat]), float(row[lng]), *(row[k] for k in rest)) for row in rows]
    return [r for r in found if south < r[0] < north and west < r[1] < east], f"{year}년 {int(month)}월"


def shops(trade: Path | tuple[list[tuple], str] | None, frame: Frame) -> tuple[dict[tuple[float, float], list], str]:
    """Shops within 750 m that have a sign on the street: where the building is -> [name, floor, trade]. And the month of the list.
    trade is the list itself, or what stock() read from it."""
    out: dict[tuple[float, float], list] = defaultdict(list)
    if trade is None:
        return out, ""
    rows, listed = stock(trade) if isinstance(trade, Path) else trade
    for lat, lng, called, branch, trade, storey in rows:
        x, y = frame.xy(lat, lng)
        if math.hypot(x, y) > 750:
            continue
        name = sign(called, branch)
        kind = next((k for k, (word, *_) in enumerate(TRADES) if word in trade), None)
        if kind is None or not 2 <= len(name) <= 14 or re.search(r"\d{3}|없음|출장|24시|법인|입주자|매점$|부설|교회$|^프반포|르네상스반포카페", name):  # numbers may be telephone numbers
            continue
        text = storey.strip()
        floor = int(text) if text.isdigit() and int(text) < 12 else -1 if text.startswith(("B", "지")) else 0
        out[round(x, 1), round(y, 1)].append([name, floor or (2 if TRADES[kind][2] in (1, 3, 11) else 1), kind])
    for at, found in out.items():
        seen: set[str] = set()
        out[at] = [s for s in found if not (s[0] in seen or seen.add(s[0]))]
    return out, listed


# ── what can be seen, and the sun ───────────────────────────────────────────


def walls(prisms: list[Prism]) -> np.ndarray:
    """x0, y0, x1, y1, top of every wall."""
    rows = [(*a, *b, p.top) for p in prisms for a, b in zip(p.ring, p.ring[1:] + p.ring[:1])]
    return np.array(rows, dtype=np.float64)


def crossings(origins: np.ndarray, directions: np.ndarray, edges: np.ndarray, reach: float) -> np.ndarray:
    """Distance from each origin along its direction to each edge, infinite where it is missed. Shape (rays, edges)."""
    ax, ay, bx, by = edges[:, 0], edges[:, 1], edges[:, 2], edges[:, 3]
    ex, ey = bx - ax, by - ay
    dx, dy = directions[:, 0:1], directions[:, 1:2]
    px, py = ax - origins[:, 0:1], ay - origins[:, 1:2]
    cross = dx * ey - dy * ex
    with np.errstate(divide="ignore", invalid="ignore"):
        along = (px * ey - py * ex) / cross
        on = (px * dy - py * dx) / cross
    return np.where((np.abs(cross) > 1e-9) & (on >= 0) & (on < 1) & (along > 0.05) & (along < reach), along, np.inf)


def sun(day: date, minute: int, lat: float, lng: float) -> tuple[float, float]:
    """Azimuth from north and altitude in radians, ``minute`` in Korean time. Good to about a tenth of a degree."""
    n = (day - date(2000, 1, 1)).days + (minute / 60 - 9) / 24 - 0.5
    mean, anomaly = math.radians((280.46 + 0.9856474 * n) % 360), math.radians((357.528 + 0.9856003 * n) % 360)
    ecliptic = mean + math.radians(1.915) * math.sin(anomaly) + math.radians(0.02) * math.sin(2 * anomaly)
    tilt = math.radians(23.439 - 4e-7 * n)
    ascension = math.atan2(math.cos(tilt) * math.sin(ecliptic), math.cos(ecliptic))
    declination = math.asin(math.sin(tilt) * math.sin(ecliptic))
    sidereal = math.radians((280.46062 + 360.98564737 * n + lng) % 360)
    hour, phi = sidereal - ascension, math.radians(lat)
    altitude = math.asin(math.sin(phi) * math.sin(declination) + math.cos(phi) * math.cos(declination) * math.cos(hour))
    azimuth = math.atan2(-math.sin(hour), math.tan(declination) * math.cos(phi) - math.sin(phi) * math.cos(hour))
    return azimuth % math.tau, altitude


STEP = 5  # minutes
WINTER = date(2026, 12, 22)


@dataclass
class Bays:
    """Every window bay of the complex: where it is, which way it faces and the floors above each other."""

    at: np.ndarray  # (bays, 2), just outside the wall
    facing: np.ndarray  # radians from north
    floors: np.ndarray
    inside: np.ndarray  # height up to which another wing stands against the wall


def bays_of(own: list[dict]) -> Bays:
    """The bays in the order the screen builds them: block, wing, wall, bay. Each wing is told how many its walls have."""
    at, facing, floors, inside = [], [], [], []
    everything = [(i, w, Polygon(w.ring)) for i, b in enumerate(own) for w in b["wings"]]
    for i, b in enumerate(own):
        for w in b["wings"]:
            for (x0, y0), (x1, y1) in zip(w.ring, w.ring[1:] + w.ring[:1]):
                length = math.hypot(x1 - x0, y1 - y0)
                nx, ny = (y1 - y0) / length, -(x1 - x0) / length  # outwards, as the ring runs counterclockwise
                w.bays.append(0 if length < 2.2 else max(1, math.floor(length / BAY + 0.5)))
                for k in range(w.bays[-1]):
                    t = (k + 0.5) / w.bays[-1]
                    p = x0 + (x1 - x0) * t + nx * 0.3, y0 + (y1 - y0) * t + ny * 0.3
                    at.append(p)
                    facing.append(math.atan2(nx, ny) % math.tau)
                    floors.append(w.levels)
                    inside.append(max([o.top for j, o, s in everything if j == i and o is not w and s.contains(Point(p))], default=0.0))
    return Bays(np.array(at), np.array(facing), np.array(floors), np.array(inside))


def river_heights(bays: Bays, edges: np.ndarray, river: np.ndarray) -> np.ndarray:
    """How high the eye has to be to see water, for every bay and every degree to the left and right."""
    turns = np.radians(np.arange(-VIEW, VIEW) + 0.5)
    out = np.full((len(bays.at), len(turns)), np.inf)
    for b, (at, facing) in enumerate(zip(bays.at, bays.facing)):
        directions = np.stack([np.sin(facing + turns), np.cos(facing + turns)], axis=1)
        shores = np.sort(crossings(np.repeat(at[None], len(turns), axis=0), directions, river, 6000), axis=1)[:, :12]
        wet = np.isfinite(shores[:, 1])
        if not wet.any():
            continue
        front = edges[in_front(at, facing, edges)]
        near = crossings(np.repeat(at[None], wet.sum(), axis=0), directions[wet], front, 1400)
        for far_shore in shores[wet, 1::2].T:  # in at one shore, out at the next
            d = far_shore[:, None]
            with np.errstate(invalid="ignore", divide="ignore"):
                part = near / d
                need = np.where(near < d, (front[:, 4] - WATER * part) / (1 - part), -np.inf)
            out[b, wet] = np.minimum(out[b, wet], np.where(np.isfinite(far_shore), need.max(axis=1, initial=-np.inf), np.inf))
    return out


def in_front(at: np.ndarray, facing: float, edges: np.ndarray) -> np.ndarray:
    ahead = lambda x, y: (x - at[0]) * math.sin(facing) + (y - at[1]) * math.cos(facing) > 0
    return ahead(edges[:, 0], edges[:, 1]) | ahead(edges[:, 2], edges[:, 3])


def shadow_heights(bays: Bays, edges: np.ndarray, day: date, place: Place) -> tuple[np.ndarray, list[int]]:
    """How high up the shadow reaches on every bay at every moment of the day. Infinite with the sun behind the wall."""
    minutes = [m for m in range(5 * 60, 20 * 60, STEP) if sun(day, m, place.lat, place.lng)[1] > math.radians(1)]
    out = np.full((len(bays.at), len(minutes)), np.inf)
    for k, m in enumerate(minutes):
        azimuth, altitude = sun(day, m, place.lat, place.lng)
        front = np.cos(azimuth - bays.facing) > 0.02
        directions = np.repeat([[math.sin(azimuth), math.cos(azimuth)]], front.sum(), axis=0)
        near = crossings(bays.at[front], directions, edges, 2500)
        out[front, k] = np.where(np.isfinite(near), edges[:, 4] - near * math.tan(altitude), -np.inf).max(axis=1)
    return out, minutes


def longest(lit: np.ndarray) -> np.ndarray:
    """The longest run of true values along the last axis."""
    best = run = np.zeros(lit.shape[:-1], dtype=int)
    for k in range(lit.shape[-1]):
        run = np.where(lit[..., k], run + 1, 0)
        best = np.maximum(best, run)
    return best


def cells(own: list[dict], around: list[dict], river, bank, place: Place) -> dict[str, list[int]]:
    """For every bay and floor, bay by bay from the ground up. 255 stands for a wall inside the building."""
    bays = bays_of(own)
    solid = [p for b in own for p in b["wings"] + b["crown"]] + [Prism(b["ring"], b["height"]) for b in around if b["far"] < 1400]
    edges = walls(solid)
    rail = [(*a, *b, BANK + 1) for line in pieces_of_line(bank) for a, b in zip(line, line[1:])]  # the road along the bank
    edges = np.concatenate([edges, np.array(rail)]) if rail else edges
    shore = np.array([(*a, *b) for g in pieces(river) for line in (g.exterior, *g.interiors) for a, b in zip(line.coords, line.coords[1:])])
    eye_to_water = river_heights(bays, edges, shore)
    winter, at = shadow_heights(bays, edges, WINTER, place)
    day, noon = (np.array([a <= m < b for m in at]) for a, b in ((8 * 60, 16 * 60), (9 * 60, 15 * 60)))
    out: dict[str, list[int]] = {"river": [], "sun": [], "run": []}
    for b in range(len(bays.at)):
        eyes = PLINTH + np.arange(bays.floors[b]) * FLOOR + EYE
        hidden = eyes < bays.inside[b]
        lit = eyes[:, None] > winter[b][None]
        values = {
            "river": (eyes[:, None] >= eye_to_water[b][None]).sum(axis=1),
            "sun": lit[:, day].sum(axis=1),
            "run": longest(lit[:, noon]),
        }
        for k, v in values.items():
            out[k] += np.where(hidden, 255, np.minimum(v, 254)).tolist()
    return out


# ── the ground ──────────────────────────────────────────────────────────────


def tile_heights(place: Place, folder: Path):
    """Height above the sea of the ground without its houses. The file is made by tour_terrain.py."""
    if not (folder / "bare.npz").exists():
        raise SystemExit(f"{folder / 'bare.npz'} is missing: see scripts/tour_terrain.py")
    bare = tour_terrain.bare(folder)
    x0, y0 = place.offset if place.tile else tour_terrain.metres(place.lng, place.lat)
    return lambda x, y: bare(x + x0, y + y0)


def step(x, a: float, b: float):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hills(sea: np.ndarray) -> np.ndarray:
    """Height above the quarters by the river, which lie level. What rises a metre or two there is not worth a slope."""
    high = np.maximum(sea - tour_terrain.LEVEL, 0)
    return high * high / (high + 6)


class Ground:
    """Height of the ground. The hills come from the terrain, the banks of the river from the map."""

    def __init__(self, found: dict[str, list], place: Place, river, tiles, pools=()):
        self.pools, self.levels = list(pools), {}
        self.tiles = tiles
        self.river = river
        self.banks, self.pits = place.banks, place.pits
        lines = [LineString(p) for t, p, _ in found["lines"] if t.get("name") == place.embankment and not t.get("tunnel")]
        self.wall = unary_union([s for s in lines if s.distance(Point(0, 0)) < 2300])
        self.all = place.tile  # on a tile the hills begin right at the middle
        self.south = self._riverside(river)

    def _riverside(self, river):
        """The strip between the road on the bank and the water."""
        wall, most = self.wall, 900_000
        if self.all:  # where the road ends the land goes round it: a line from each end to the water keeps the two sides apart
            ends = Counter(c for part in lines_of(self.wall) for c in (part.coords[0], part.coords[-1]))
            wall, most = unary_union([wall, *(LineString(nearest_points(Point(c), river)) for c, n in ends.items() if n == 1 and 3 < Point(c).distance(river) < 700)]), 1_200_000
        bank = river.buffer(700)  # what reaches further inland is not the riverside
        strip = box(-2200, -1500, 2200, 1500).difference(wall.buffer(1.5)).difference(river)
        return unary_union([p for p in pieces(strip) if p.distance(river) < 2 and p.distance(self.wall) < 4 and (self.all or not p.contains(Point(0, 0)) and p.centroid.y > -900) and p.area < most and (not self.all or p.difference(bank).area < 0.1 * p.area)])

    def _still(self, pool) -> float:
        """A pond is level: as high as the lower parts of its shore."""
        if pool.wkb not in self.levels:
            edge = np.array(pool.exterior.coords)
            self.levels[pool.wkb] = float(np.percentile(hills(self.tiles(edge[:, 0], edge[:, 1])), 20))
        return self.levels[pool.wkb]

    def _shaped(self, x: np.ndarray, y: np.ndarray, out: np.ndarray) -> np.ndarray:
        """With the ground that was dug out and piled up under the roads."""
        for x0, y0, wide, low in self.pits:
            d = np.hypot(x - x0, y - y0)
            out = np.where(d < wide + 10, np.minimum(out, low + (out - low) * step(d, wide, wide + 10)), out)
        for half, *line in self.banks:
            for k, ((ax, ay, ah), (bx, by, bh)) in enumerate(zip(line, line[1:])):
                long = math.dist((ax, ay), (bx, by))
                ux, uy = (bx - ax) / long, (by - ay) / long
                s, aside = (x - ax) * ux + (y - ay) * uy, np.abs((y - ay) * ux - (x - ax) * uy)
                t = np.clip(s, 0, long)
                over = np.abs(s - t)
                last = (s < 0) & (k == 0) | (s > long) & (k == len(line) - 2)  # the ends are cut square, the corners are round
                away = np.where(last, np.hypot(np.maximum(aside - half, 0), over), np.maximum(np.hypot(aside, over) - half, 0))
                out = np.maximum(out, np.where(away < 20, ah + (bh - ah) * t / long - away * 0.5, -99))
        return out

    def firm(self, x: np.ndarray, y: np.ndarray) -> np.ndarray:
        """As if there were no water in it: what bridges and paths are built on. The land falls off toward a shore, a path along it does not."""
        from shapely import distance, points

        far = np.hypot(x, y)
        out = hills(self.tiles(x, y)) * (1 if self.all else step(far, 700, 1900))  # none next to the complex
        spots = points(x, y)
        near = far < 2300
        if near.any():
            p = spots[near]
            road = distance(p, self.wall)
            low = distance(p, self.south) < 0.5
            h = out[near]
            h = np.where(road < 60, np.maximum(h, BANK * (1 - step(road, 15, 27))), h)
            h = np.where(low, BANK + (PARK - BANK) * step(road, 15, 42) + (out[near] if self.all else 0), h)  # a hill by the water stays one
            out[near] = h
        return self._shaped(x, y, out)

    def at(self, x: np.ndarray, y: np.ndarray) -> np.ndarray:
        from shapely import distance, points

        far, spots, out = np.hypot(x, y), points(x, y), self.firm(x, y)
        for pool in self.pools:
            x0, y0, x1, y1 = pool.bounds
            k = np.nonzero((x > x0 - 14) & (x < x1 + 14) & (y > y0 - 14) & (y < y1 + 14))[0]
            if not len(k):
                continue
            off = distance(spots[k], pool)  # the bank begins a cell away, so that the water lies flat
            level = self._still(pool) if pool.area > 0.12 * pool.length**2 / 12.6 else out[k]
            out[k] = np.where(off < 14, np.minimum(out[k], level - 1.8 + (out[k] - level + 1.8) * step(off, 5, 14)), out[k])
        shore = distance(spots, self.river.boundary)
        wet = contains_xy(self.river, x, y)
        cell = np.where(far < 1100, 10, np.where(far < 2300, 24, 70))
        out = np.where(wet, WATER, np.maximum(WATER, out - (out - WATER) * (1 - step(shore, 0, cell))))
        return out


RINGS = (8, 16, 32, 64, 128, 256)  # metres between the points of each square, one around the other
SIDE = 176  # cells along each square; the finest one has to reach beyond the yard on every side


def squares(ground: Ground, unit: int) -> list[str]:
    """Heights on nested squares, in parts of a metre on the finest and in half metres on the others. Between two of them the finer one follows the coarser."""
    out = []
    for size in RINGS:
        line = (np.arange(SIDE + 1) - SIDE / 2) * size
        x, y = np.meshgrid(line, line)
        h = ground.at(x.ravel(), y.ravel()).reshape(x.shape)
        if size != RINGS[-1]:
            for edge in (h[0], h[-1], h[:, 0], h[:, -1]):
                edge[1::2] = (edge[:-1:2] + edge[2::2]) / 2
        out.append(pack(np.round(h * (unit if size == RINGS[0] else 2)).astype("<i2")))
    return out


def pack(values) -> str:
    return base64.b64encode(np.asarray(values).tobytes()).decode()


# ── things on the ground ────────────────────────────────────────────────────

FOOTWAY = {"pedestrian": 5, "footway": 2.6, "path": 2.2, "cycleway": 3.2, "steps": 2.6}  # metres


def footways(found: dict[str, list], net: Streets) -> list[tuple[str, float, list, int, bool]]:
    """Paths, without the parts that run on the asphalt. Rows like those of the streets."""
    out = []
    for tags, line, _ in found["lines"]:
        kind, s = tags.get("highway"), LineString(line)
        if kind not in FOOTWAY or tags.get("footway") == "crossing" or tags.get("crossing") or s.distance(Point(0, 0)) > 750:
            continue
        level = -1 if tags.get("tunnel") else 1 if tags.get("bridge") else 0
        for part in lines_of(s.difference(net.town)) if level == 0 else [s]:
            if part.length > 1.5:
                out.append((kind, min(number(tags.get("width")) or FOOTWAY[kind], 20), list(part.simplify(0.2).coords), level, False))
    return out


def planned(found: dict[str, list], name: str):
    """The ground of a complex with a plan."""
    return unary_union([shape(p) for _, t, p in found["areas"] if "building" not in t and re.sub(r"\s*아파트$", "", t.get("name", "")) == name])


def plans_at(place: Place) -> dict:
    """The plans of the grounds in reach, their ways in metres from the middle of the place."""
    dx, dy = place.offset
    if math.hypot(dx, dy) > 1300:
        return {}
    return {name: replace(plan, ways=tuple((wide, *((x - dx, y - dy) for x, y in points)) for wide, *points in plan.ways)) for name, plan in PLANS.items()}


def repave(found: dict[str, list], plans: dict) -> None:
    """The paths of a ground with a plan take the place of those the map has there."""
    for name, plan in plans.items():
        ground = planned(found, name)
        kept = []
        for tags, line, nodes in found["lines"]:
            if tags.get("highway") not in ("footway", "path", "pedestrian", "steps") or tags.get("tunnel") or tags.get("bridge") or not ground.intersects(LineString(line)):
                kept.append((tags, line, nodes))
            else:
                kept += [(tags, list(part.coords), []) for part in lines_of(LineString(line).difference(ground)) if part.length > 3]
        found["lines"] = kept + [({"highway": "footway", "width": str(wide)}, list(points), []) for wide, *points in plan.ways]


def roads(net: Streets) -> list[tuple[str, float, list, int, bool, int, bool]]:
    """Kind, width, line, level (-1 under the ground, 1 on a bridge), whether cars only go along the line, lanes on each side, and whether it is an avenue."""
    order = list(WIDTH)
    rows = [(s.kind, s.width, list(s.line.simplify(0.02 if s.line.distance(Point(0, 0)) < 620 else 1.0).coords), s.level, s.oneway, lanes_of(s)[0], bool(s.avenue)) for s in net.streets]
    return sorted(rows, key=lambda r: -order.index(r[0]))


def waters(found: dict[str, list], river) -> list[Polygon]:
    """The ponds and streams besides the river itself."""
    all_of = [shape(p) for _, t, p in found["areas"] if t.get("natural") == "water" and t.get("name") != "한강" and t.get("water") != "wastewater" and "building" not in t]
    near = [s for s in all_of if not s.is_empty and (far := s.distance(Point(0, 0))) < 6000 and s.area > (120 if far < 900 else 1500 if far < 1500 else 20000)]
    return [p for p in pieces(unary_union(near).intersection(box(-6000, -6000, 6000, 6000)).difference(river.buffer(0.5)).simplify(0.6)) if p.area > 100]


def floats(found: dict[str, list], river) -> list[dict]:
    """Small islands on the river that are built, like 세빛섬: they float, and are not green."""
    out = []
    houses = None
    bed = unary_union([Polygon(g.exterior) for g in pieces(river)])
    for _, tags, polygons in found["areas"]:
        if tags.get("place") != "islet":
            continue
        s = shape(polygons)
        if s.area < 8000 and s.distance(Point(0, 0)) < 1500 and bed.buffer(5).contains(s.centroid):
            houses = houses or [shape(p) for _, t, p in found["areas"] if "building" in t]  # thousands, for the few tiles that have such an island
            on = [h for h in houses if s.contains(h.representative_point())]
            out.append({"name": tags.get("name", ""), "shape": s, "houses": [ring_of(piece, 0.5) for h in on for piece in pieces(h)]})
    return out


def greens(found: dict[str, list], site_id: str) -> list[tuple[str, Polygon]]:
    """Areas to colour, biggest first."""
    kinds = {
        ("leisure", "park"): "park", ("leisure", "garden"): "garden", ("leisure", "playground"): "playground", ("leisure", "pitch"): "pitch",
        ("landuse", "grass"): "park", ("landuse", "forest"): "wood", ("natural", "wood"): "wood", ("natural", "grassland"): "garden",
        ("landuse", "cemetery"): "wood", ("landuse", "residential"): "site", ("landuse", "construction"): "works", ("amenity", "school"): "school",
        ("landuse", "greenfield"): "park", ("landuse", "village_green"): "park", ("leisure", "nature_reserve"): "wood", ("place", "islet"): "park",
        ("natural", "scrub"): "park", ("amenity", "parking"): "parking", ("landuse", "flowerbed"): "garden",
    }  # fmt: skip
    out = []
    for i, tags, polygons in found["areas"]:
        if "building" in tags:
            continue
        kind = next((v for (k, value), v in kinds.items() if tags.get(k) == value), None)
        if not kind:
            continue
        s = shape(polygons)
        if tags.get("place") == "islet" and s.area < 8000:  # floats
            continue
        far = s.distance(Point(0, 0)) if not s.is_empty else 9e9
        if far > (4600 if kind in ("park", "wood") else 1300) or s.area < (60 if far < 600 else 1500 if far < 1300 else 9000):
            continue
        out.append(("home" if i == site_id else kind, s.simplify(0.2 if far < 500 else 2 if far < 1300 else 8)))
    return sorted(out, key=lambda g: -g[1].area)


def plant(found, place: Place, own_shapes, around: list[dict], lines, areas, river, ground: Ground, under: list[dict], net: Streets) -> np.ndarray:
    """Trees: x, y, height in tenths. The map has only a few, the rest is placed at random where grass would be."""
    luck = random.Random(3)
    site = Polygon() if place.tile else next(shape(p) for i, _, p in found["areas"] if i == place.site)
    paved = {"footway": 1.9, "path": 1.8, "cycleway": 2.4, "service": 3.4, "steps": 2}
    solid = unary_union([own_shapes.buffer(3.2)] + [Polygon(b["ring"]).buffer(2.5) for b in around if b["far"] < 1200])
    streets = unary_union([LineString(p).buffer(max(paved[k], w / 2 + 0.6) if k in paved else w / 2 + 1.5) for k, w, p, level, *_ in lines if level >= 0 and LineString(p).distance(Point(0, 0)) < 1300] + [net.tar.buffer(2)])
    play = unary_union([s for k, s in areas if k in ("playground", "pitch", "works", "parking", "school") and s.distance(Point(0, 0)) < 1300])
    open_lawn = unary_union([shape(p) for _, t, p in found["areas"] if t.get("natural") == "grassland" and shape(p).distance(Point(0, 0)) < 400])
    blocked = unary_union([solid, streets, play, open_lawn, river.buffer(3), net.above.buffer(3)])
    prepare(blocked)
    out: list[tuple[float, float, float]] = []

    def scatter(area, every: float, low: float, high: float, gap: float) -> None:
        kept: dict[tuple[int, int], list] = defaultdict(list)
        if area.is_empty:
            return
        prepare(area)
        x0, y0, x1, y1 = area.bounds
        for _ in range(int((x1 - x0) * (y1 - y0) / every * 2.2)):
            x, y = luck.uniform(x0, x1), luck.uniform(y0, y1)
            key = int(x // gap), int(y // gap)
            if any(math.hypot(x - a, y - b) < gap for i in (-1, 0, 1) for j in (-1, 0, 1) for a, b in kept[key[0] + i, key[1] + j]):
                continue
            if contains_xy(area, x, y) and not contains_xy(blocked, x, y):
                kept[key].append((x, y))
                out.append((x, y, luck.uniform(low, high)))

    scatter(site.buffer(-1), 34, 4.5, 10.5, 4.4)
    river_park = ground.south.intersection(box(-1000, -700, 1100, 900)).buffer(-3)
    scatter(river_park, 520, 6, 12, 7)
    islets = unary_union([shape(p) for _, t, p in found["areas"] if t.get("place") == "islet" and shape(p).area > 8000] or [Point(9e5, 9e5).buffer(1)])
    scatter(islets.intersection(box(-1000, -700, 1100, 900)).buffer(-4), 150, 6, 13, 6)
    plans = plans_at(place)
    known = unary_union([planned(found, name) for name in plans])
    for plan in plans.values():  # in rows along the avenues
        for wide, *points in plan.ways:
            for side in (1, -1) if wide >= 7 else ():
                row = LineString(points).parallel_offset(wide / 2 + 1.7, "left" if side > 0 else "right")
                for s in np.arange(4 + side, row.length - 3, 8.0):
                    p = row.interpolate(s)
                    if known.contains(p) and not contains_xy(blocked, p.x, p.y):
                        out.append((p.x, p.y, luck.uniform(7, 9)))
    rows = unary_union([Point(x, y).buffer(5) for x, y, _ in out if known.contains(Point(x, y))])
    scatter(known.buffer(-2).difference(rows), 74, 4.5, 9.5, 5.2)
    others = unary_union([s for k, s in areas if k in ("site", "park", "garden", "wood") and s.distance(Point(0, 0)) < 900]).difference(site.buffer(4)).difference(river_park).difference(islets).difference(known.buffer(3))
    groves = unary_union([s for k, s in areas if k == "park" and any(s.contains(Point(at)) for at in place.groves)]).difference(site.buffer(4)).difference(river_park).difference(known)
    scatter(groves.buffer(-2), 62, 6, 11.5, 4.8)
    scatter(others.difference(groves).buffer(-2).intersection(Point(0, 0).buffer(620)), 330, 6, 12, 7.5)
    out += net.trees(luck)  # along the streets
    return np.round(np.array([t for t in out if not dug(t[0], t[1], ground, under) and all(dip.way.distance(Point(t[:2])) > dip.half + 0.8 for dip in place.dips)]) * 10).astype("<i2")


def dug(x: float, y: float, ground: Ground, under: list[dict]) -> bool:
    """Whether the open way down into a tunnel leaves no ground to stand on here."""
    for t in under:
        for a, b, high, low in zip(t["line"], t["line"][1:], t["floor"], t["floor"][1:]):
            length = math.dist(a, b)
            ux, uy = (b[0] - a[0]) / length, (b[1] - a[1]) / length
            along, aside = (x - a[0]) * ux + (y - a[1]) * uy, (y - a[1]) * ux - (x - a[0]) * uy
            if 0 <= along <= length and abs(aside) < t["half"] + 1.2 and float(ground.at(np.array([x]), np.array([y]))[0]) < high + (low - high) * along / length + (t.get("clear", 4.2 if t["car"] else 2.9) + 0.2):
                return True
    return False


def at_door(x: float, y: float, door: list[float]) -> bool:
    """Whether something would stand in the way at the entrance of a block, below its canopy or just before it."""
    dx, dy = x - door[0], y - door[1]
    return -1 < dx * door[2] + dy * door[3] < 9 and abs(dy * door[2] - dx * door[3]) < 5.8


def bridges(found: dict[str, list], place: Place) -> list[dict]:
    """Decks over the river, with the height of the road and how fast it climbs at the ends. A tile has them among its other decks."""
    if place.tile:
        return []
    decks = {"반포대교": (8.0, 1.6), "잠수교": (-5.9, 1.4), "동작대교": (8.5, 2.6), "한남대교": (8.5, 2.6)}
    out = []
    for _, tags, polygons in found["areas"]:
        if tags.get("man_made") == "bridge" and tags.get("name") in decks:
            top, thick = decks[tags["name"]]
            whole = shape(polygons)
            for name, (x, y), (ux, uy) in place.landings:
                if name == tags["name"]:
                    corner = lambda s, o: (x + ux * s - uy * o, y + uy * s + ux * o)
                    whole = whole.intersection(Polygon([corner(0, -300), corner(3000, -300), corner(3000, 300), corner(0, 300)]))
            for piece in pieces(whole):
                out.append({"name": tags["name"], "ring": ring_of(piece, 0.4), "top": top, "thick": thick})
    return out


def jets(found: dict[str, list], name: str) -> list[int]:
    """The two ends of a row of fountains along a bridge."""
    ring = next((p[0][0] for _, t, p in found["areas"] if name and t.get("name") == name), None)
    if not ring:
        return []
    a, b = max(((a, b) for a in ring for b in ring), key=lambda e: math.dist(*e))
    return tenths([a, b])


def landmarks(frame: Frame, ground: Ground) -> list[list]:
    """Name, metres east and north, height of the foot, height of the thing, how to draw it."""
    out = []
    for name, lat, lng, high, look in LANDMARKS:
        x, y = frame.xy(lat, lng)
        out.append([name, round(x), round(y), round(float(ground.at(np.array([x]), np.array([y]))[0])), high, look])
    return out


# ── for walking around ──────────────────────────────────────────────────────


def doors(own: list[dict], lines) -> None:
    """Where to step into each block. The map does not say, so it is the wall closest to a path."""
    ways = [LineString(p) for k, _, p, level, *_ in lines if level == 0 and k in ("footway", "path", "pedestrian", "service", "residential")]
    ways = unary_union([w for w in ways if w.distance(Point(0, 0)) < 400])
    solid = unary_union([Polygon(w.ring) for b in own for w in b["wings"]])
    prepare(solid)
    for b in own:
        best = None
        for w in b["wings"]:
            for (x0, y0), (x1, y1) in zip(w.ring, w.ring[1:] + w.ring[:1]):
                length = math.hypot(x1 - x0, y1 - y0)
                nx, ny = (y1 - y0) / length, -(x1 - x0) / length
                out = Point((x0 + x1) / 2 + nx * 2, (y0 + y1) / 2 + ny * 2)
                if length < 4 or solid.distance(out) < 1.5:
                    continue
                far = ways.distance(out) - min(length, 12) * 0.4
                if best is None or far < best[0]:
                    best = far, (x0 + x1) / 2, (y0 + y1) / 2, nx, ny
        b["door"] = [round(v, 2) for v in best[1:]]


def entries(around: list[dict], place: Place) -> list[dict]:
    """The doors of the blocks with a plan: the building, the wall and the metres along it, and like for the blocks of the complex the spot and where it looks to."""
    out = []
    for i, b in enumerate(around):
        plan = PLANS.get(place.looks[b["look"] - 1][0]) if b["look"] else None
        for wall, s in plan.doors.get(b["name"].replace("동", ""), ()) if plan else ():
            a, c = b["ring"][wall], b["ring"][(wall + 1) % len(b["ring"])]
            long = math.dist(a, c)
            ux, uy = (c[0] - a[0]) / long, (c[1] - a[1]) / long
            assert 1 < s < long - 1, (b["name"], wall, s, long)
            out.append({"row": [i, wall, round(s * 100)], "name": f"{b['name']} ({place.looks[b['look'] - 1][0]})", "door": [a[0] + ux * s, a[1] + uy * s, uy, -ux]})
    return out


def approaches(own: list[dict], around: list[dict], lines, net: Streets) -> list[tuple[str, float, list, int, bool]]:
    """A paved way from the square before each door to the path or street next to it. Rows like those of the footways."""
    ways = [LineString(p) for k, _, p, level, *_ in lines if level == 0 and k in ("footway", "path", "pedestrian", "service", "residential")]
    ways = [w for w in ways if w.distance(Point(0, 0)) < 400]
    solid = unary_union([Polygon(w.ring) for b in own for w in b["wings"]] + [Polygon(b["ring"]) for b in around if b["far"] < 400])
    prepare(solid)
    out = []
    for b in own:
        x, y, nx, ny = b["door"]
        front, found = Point(x + nx * 7, y + ny * 7), []
        for w in ways:
            if w.distance(front) < 45:
                for s in np.arange(0, w.length + 0.5):
                    to = w.interpolate(s)
                    long = front.distance(to)
                    ahead = ((to.x - front.x) * nx + (to.y - front.y) * ny) / max(long, 0.1)
                    found.append((long * (1.5 - 0.5 * ahead), long, to))
        to = next((to for _, long, to in sorted(found, key=lambda f: f[0]) if long < 0.5 or solid.distance(LineString([front, to])) > 2), None)
        if to is None:
            print("no way to the door of", b["name"])
            continue
        for part in lines_of(LineString([(x + nx * 3, y + ny * 3), front, to]).difference(net.town)):
            if part.length > 1:
                out.append(("footway", 3.2, list(part.coords), 0, False))
    return out


def spurs(gates: list[dict], around: list[dict], lines, net: Streets) -> list[tuple[str, float, list, int, bool]]:
    """Short ways from the doors of the neighbours: straight on to the next path, or with one right angle."""
    ways = unary_union([LineString(p) for k, _, p, level, *_ in lines if level == 0 and k in ("footway", "path", "pedestrian") and LineString(p).distance(Point(0, 0)) < 700])
    solid = unary_union([Polygon(b["ring"]) for b in around if b["far"] < 700])
    prepare(solid)
    out, left = [], list(gates)
    for g in left:  # what finds no path comes again at the end, when the others have theirs
        x, y, nx, ny = g["door"]
        found = []
        for ahead in np.arange(2.4, 34, 0.4):
            p = x + nx * ahead, y + ny * ahead
            if solid.distance(LineString([(x + nx * 1.9, y + ny * 1.9), p])) < 1.4:
                break
            if ways.distance(Point(p)) < 0.3:
                found.append((ahead, [p]))
                break
            for side in (1, -1) if ahead > 3 else ():
                aside = LineString([p, (p[0] - ny * side * 46, p[1] + nx * side * 46)])
                hits = aside.intersection(ways)
                if not hits.is_empty:
                    far = aside.project(Point(min((c for h in getattr(hits, "geoms", [hits]) for c in h.coords), key=lambda c: math.dist(c, p))))
                    if far > 1 and solid.distance(LineString([p, aside.interpolate(far)])) > 1.6:
                        found.append((ahead + far + 3, [p, aside.interpolate(far).coords[0]]))
        if not found:
            if left.count(g) == 1:
                left.append(g)
            else:
                print("no way to the door of", g["name"])
            continue
        spur = LineString([(x + nx * 0.3, y + ny * 0.3), *min(found)[1]])
        ways = ways.union(spur)
        for part in lines_of(spur.difference(net.town)):
            if part.length > 1:
                out.append(("footway", 3.0, list(part.coords), 0, False))
    return out


def moved(found: dict[str, list], place: Place) -> dict[str, list]:
    """The map, with a few of its points put a little further apart."""
    def to(p):
        return next((b for a, b in place.moves if math.dist(a, p) < 0.3), p)

    if not place.moves:
        return {**found, "lines": list(found["lines"])}
    return {**found, "lines": [(t, [to(p) for p in line] if math.hypot(*line[0]) < 2000 else line, n) for t, line, n in found["lines"]]}


def tunnels(found: dict[str, list], place: Place, ground: Ground) -> list[dict]:
    """Ways below the ground: the line of the floor with its heights, and half the width."""

    def meets(at, u, floor: float) -> float:
        """Metres to go on from the end of the tunnel until the ground is as low as its floor."""
        steps = np.arange(0, 45.0)
        high = ground.at(at[0] + u[0] * steps, at[1] + u[1] * steps) - floor
        return float(steps[np.argmax(high < 0.2)]) + 2 if (high < 0.2).any() else 45.0

    line = lambda name: next(p for t, p, _ in found["lines"] if t.get("name") == name and t.get("tunnel"))
    out = []
    if place.river_gate:
        gate = sorted(line(place.river_gate), key=lambda p: math.hypot(*p))  # from the complex to the river
        a, b = gate[0], gate[-1]
        u = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
        before, after = meets(a, (-u[0], -u[1]), 0.0), meets(b, u, PARK)
        points = [(a[0] - u[0] * before, a[1] - u[1] * before), a, b, (b[0] + u[0] * after, b[1] + u[1] * after)]
        out.append({"name": place.river_gate, "line": points, "floor": [0.0, 0.0, PARK, PARK], "half": 2.6, "car": 0})
    if place.underpass:
        a, b = line(place.underpass)[0], line(place.underpass)[-1]
        length, ramp = math.dist(a, b), 36
        ux, uy = (b[0] - a[0]) / length, (b[1] - a[1]) / length
        points = [(a[0] - ux * ramp, a[1] - uy * ramp), a, b, (b[0] + ux * ramp, b[1] + uy * ramp)]
        out.append({"name": place.underpass, "line": points, "floor": [0.0, -4.4, -4.4, 0.0], "half": place.underpass_half, "car": 1})
    for dip in place.dips:
        if place.tile and dip.fast:
            continue
        points = [p[:2] for p in dip.line]
        floor = [round(float(ground.at(np.array([p[0]]), np.array([p[1]]))[0]), 2) if p[2] is None else p[2] for p in dip.line]
        out.append({"name": dip.name, "line": points, "floor": floor, "half": dip.half, "car": dip.car, "marks": dip.marks, "clear": dip.clear, "wall": dip.wall, "sign": dip.sign})
    return out


def begin(points, pairs) -> tuple[int, int, int]:
    """Where a visit to a tile begins: on the way closest to the middle, looking along it."""
    if not pairs:
        return 0, 0, 0
    a, b = min(pairs, key=lambda e: math.hypot(*points[e[0]]) + math.hypot(*points[e[1]]))
    (x, y), (u, v) = points[a], points[b]
    return round(x), round(y), round(math.degrees(math.atan2(u - x, v - y)))


def zones(found: dict[str, list], site_id: str) -> list[list]:
    """Names for where one is standing: grounds, gardens and parks from small to big, then streets."""
    out = []
    for i, tags, polygons in found["areas"]:
        name = tags.get("name")
        if not name or "building" in tags or not any(k in tags for k in ("leisure", "landuse", "natural", "amenity", "place", "tourism")) or tags.get("natural") == "water":
            continue
        s = shape(polygons)
        if s.is_empty or s.distance(Point(0, 0)) > 650 or s.area > 900_000 or tags.get("type") == "multipolygon" and tags.get("place") is None and s.area > 400_000:
            continue
        out.append([re.sub(r"\s*아파트$", "", name), round(s.area), flat(s.simplify(1.5))])
    streets: dict[str, list] = defaultdict(list)
    for tags, line, _ in found["lines"]:
        if tags.get("name") and tags.get("highway") in ("residential", "tertiary", "secondary", "primary", "trunk", "pedestrian", "cycleway", "footway") and LineString(line).distance(Point(0, 0)) < 650:
            streets[tags["name"]].append(tenths(LineString(line).simplify(1.5).coords))
    return [sorted(out, key=lambda z: z[1]), sorted(streets.items())]


# ── writing it down ─────────────────────────────────────────────────────────


def tenths(ring) -> list[int]:
    """x, y, x, y in decimetres, each as the step from the point before."""
    out, last = [], (0, 0)
    for x, y in ring:
        p = round(x * 10), round(y * 10)
        out += [p[0] - last[0], p[1] - last[1]]
        last = p
    return out


def flat(geometry) -> list[list[list[int]]]:
    return [[tenths(line.coords[:-1]) for line in (p.exterior, *p.interiors)] for p in pieces(geometry)]


def fine(points) -> list[int]:
    """Like tenths, but in centimetres: a painted line shows it when a point is off by a hand."""
    out, last = [], (0, 0)
    for x, y in points:
        p = round(x * 100), round(y * 100)
        out += [p[0] - last[0], p[1] - last[1]]
        last = p
    return out


def thin(points, slack: float = 0.012):
    return LineString(points).simplify(slack).coords


def turn(u) -> float:
    """A direction as degrees from north."""
    return round(math.degrees(math.atan2(u[0], u[1])) % 360, 1)


PAINTS = {"white": 0, "yellow": 1, "blue": 2, "red": 3}


def street_things(found: dict[str, list], net: Streets) -> dict[str, list]:
    """Everything the streets are made of, besides the lines of their middles."""
    near = [(t, at) for t, at in found["points"] if math.hypot(*at) < 900]
    spot = lambda at: [round(at[0], 2), round(at[1], 2)]
    paved = unary_union([s.line.buffer(s.half + (5.4 if s.avenue else 3.0)) for s in net.streets if s.level == 0 and s.kind not in (*FAST, "service", "living_street") and s.line.distance(Point(0, 0)) < 1000])
    squares = [rotate(box(x - wide / 2, y - deep / 2, x + wide / 2, y + deep / 2), -deg) for x, y, deg, wide, deep in net.place.squares]
    paved = unary_union([paved, *squares, *(Point(x + ux * 3, y + uy * 3).buffer(7.5) for x, y, ux, uy in net.exits.values())]).simplify(0.3)
    return {
        "tar": [[fine(line.coords[:-1]) for line in (p.exterior, *p.interiors)] for p in pieces(net.tar)],
        "pave": flat(paved),
        "walks": [[*spot(w.a), *spot(w.b), w.half, w.junction, int(w.yellow)] for w in net.walks],
        "lines": [[PAINTS[c], round(wide * 100), round(on * 10), round(off * 10), fine(thin(pts))] for c, wide, on, off, pts in net.lines],
        "bands": [[fine(one), fine(two)] for b in net.avenues for one, two in b.bands],
        "marks": [[what, *spot((x, y)), turn(u), round(size, 2)] for what, x, y, u, size in net.marks if net.yard.contains(Point(x, y))],
        "guides": [fine(line.coords) for line in net.guides],
        "fences": [fine(thin(pts)) for b in net.avenues for pts in b.fence],
        "isles": [[name, side, *spot(a), *spot(b)] for b_ in net.avenues for name, side, _, a, b in b_.isles],
        "lamps": [[*spot((x, y)), turn((nx, ny)), tall, arm] for x, y, nx, ny, tall, arm in net.lamps],
        "masts": [[*spot((x, y)), turn((ux, uy)), junction, group, arm, lanes] for x, y, ux, uy, junction, group, arm, lanes in net.masts],
        "posts": [[*spot((x, y)), turn((nx, ny)), junction, group] for x, y, nx, ny, junction, group in net.posts],
        "lights": [[name, round(x, 1), round(y, 1)] for name, x, y in net.junctions],
        "stops": [[*spot((x, y)), turn((ux, uy)), name] for x, y, ux, uy, name in net.shelters],
        "drives": [[bus, speed, share, fine(pts), [[round(s * 10), junction, group] for s, junction, group in gates], *([deck, [part[0], *(round(s * 10) for s in part[1:])] if part else []] if deck or part else [])] for bus, speed, share, pts, gates, deck, part in net.drives],
        "flyovers": [{"name": p.name, "line": fine(line.coords), "rise": [round(h * 100) for h in rise], "half": p.half, "rim": p.rim, "thick": p.thick, "open": p.open, "piers": [round(s, 1) for s in net.piers(p, line)]} for p, line, rise in net.flyovers],
        "strolls": [tenths(line.coords) for line in net.strolls],
        "boards": [[*spot(b.at(s, side * (b.plan.half + 0.95))), turn(b.way(s) if side > 0 else tuple(-v for v in b.way(s))), list(lines)] for name, s, side, lines in net.place.boards for b in net.avenues if b.plan.name == name],
        "bikes": [[*spot(at), t.get("name", "")] for t, at in near if t.get("amenity") == "bicycle_rental"],
        "gates": [[*spot(at), t["name"]] for t, at in near if t.get("amenity") == "parking_entrance" and t.get("name")],
    }


def rivers(found: dict[str, list], place: Place) -> tuple:
    """The 한강 without its islands, and what floats on it."""
    nowhere = box(-8990, -8990, -8980, -8980)  # where the river is out of sight
    river = max((shape(p) for _, t, p in found["areas"] if t.get("name") == "한강" and t.get("natural") == "water"), key=lambda s: s.area, default=nowhere)
    if place.tile:  # the map has the river in several parts
        river = unary_union([nowhere, *(shape(p) for _, t, p in found["areas"] if t.get("name") == "한강" and t.get("natural") == "water")])
    river = river.intersection(box(-9000, -9000, 9000, 9000)).simplify(0.4)
    river = nowhere if river.is_empty else river
    return river, floats(found, river)


def feet(ground: Ground, rings: list) -> np.ndarray:
    """How high each building stands: the ground at a point well inside."""
    at = get_coordinates(point_on_surface([Polygon(r) for r in rings])) if rings else np.empty((0, 2))
    return ground.at(at[:, 0], at[:, 1])


def spans(rows: list, ground: Ground, heights: dict, river, roads: list, pools: list) -> list[list]:
    """The bridges (rows of tour_level.py), and the paths along the water: kind, half the width in decimetres, the line, the heights in centimetres, and the lanes
    of a road and whether it lies on the ground, and half the width at each point where it gets narrower. heights: the ground as it is written down."""
    drawn = tour_pieces.Ground({"ground": heights})
    decks = [[kind, round(half * 10), tenths(p), [round(float(h) * 100) for h in high], *([lanes, low] if kind == 0 else []), *([[round(h * 10) for h in full]] if isinstance(full, list) else [])] for kind, half, p, high, lanes, _, _, full, low in rows]
    return decks + [[kind, round(half * 10), tenths(p), [round(float(h) * 100) for h in high]] for kind, half, p, high in ribbons(roads, decks, ground.firm, drawn.at, river, pools)]


def bends(p: np.ndarray, slack: float) -> list[int]:
    """Which points a line needs to stay within this of itself."""
    out, todo = {0, len(p) - 1}, [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        far, u = p[a + 1 : b] - p[a], p[b] - p[a]
        t = np.clip(far @ u / max(u @ u, 1e-9), 0, 1)
        off = np.linalg.norm(far - t[:, None] * u, axis=1)
        k = int(np.argmax(off))
        if off[k] > slack:
            out.add(a + 1 + k)
            todo += [(a, a + 1 + k), (a + 1 + k, b)]
    return sorted(out)


def underpasses(rows: list, shapes: list) -> list[dict]:
    """Those of the fast roads, as tunnels() has the others. With the roads that lie on them, lids: their walls end below those."""
    out = []
    for _, half, p, z, lanes, name in (r for r in shapes if r[0] == 2 and min(np.hypot(*r[2].T)) < 1300):
        n, edge = abs(lanes), half - 0.75
        marks = [[-edge, 1, 0], [edge, 0, 0], *([-edge + 2 * edge * k / n, 0, 1] for k in range(1, n))] if lanes > 0 else [[-edge, 0, 0], [0, 1, 0], [edge, 0, 0]]
        keep = bends(np.c_[p, z], 0.04)  # each straight part is one hole for the shader of the ground
        out.append({"name": f"{name} 지하차도".strip(), "line": [tuple(map(float, q)) for q in p[keep]], "floor": [round(float(h) + tour_pieces.CURB, 2) for h in z[keep]], "half": half, "car": 1, "clear": 4.6, "wall": "#B9B7AF", "marks": [[round(o, 2), *more] for o, *more in marks], "dug": 1})
        way, lids = LineString(p), []
        for kind, wide, q, h, _, _, _, full, _ in rows:
            if kind == 0 and isinstance(full, list):  # it gets narrower
                lids += [[round(r * 10), tenths(q[k : k + 2]), [round(float(v) * 100) for v in h[k : k + 2]]] for k, r in enumerate(full[1:]) if way.distance(LineString(q[k : k + 2])) < half + r + 1.5]
            elif kind == 0 and way.distance(LineString(q)) < half + wide + 1.5:
                on = np.flatnonzero(way.distance(points(q)) < half + wide + 14)
                if len(on):
                    on = slice(max(0, on[0] - 1), on[-1] + 2)
                    lids.append([round(wide * 10), tenths(q[on]), [round(float(v) * 100) for v in h[on]]])
        out[-1]["lids"] = lids
    return out


def cleared(trees: str, below: list[dict], shapes: list) -> str:
    """The trees that do not stand in the way of an underpass, nor on a road that was moved."""
    at = np.frombuffer(base64.b64decode(trees), dtype="<i2").reshape(-1, 3)
    roads = [LineString(r[2]).buffer(r[1] - 0.2) for r in shapes if r[0] == 1 and min(np.hypot(*r[2].T)) < 1300]
    if below or roads:
        at = at[~contains_xy(unary_union([*roads, *(LineString(t["line"]).buffer(t["half"] + 1.5) for t in below)]), at[:, 0] / 10, at[:, 1] / 10)]
    return pack(at)


def grounded(found: dict[str, list], place: Place, folder: Path) -> tuple[dict, Ground, object, list]:
    """What the heights of a tile come from: its things, its ground, the river and the other waters."""
    found = moved(found, place)
    repave(found, plans_at(place))
    river, islands = rivers(found, place)
    river = unary_union([river, *(i["shape"].buffer(1) for i in islands)])
    pools = waters(found, river)
    ground = Ground(found, place, river, tile_heights(place, folder / "terrain"), pools)
    return found, ground, river, pools


def relaid(model: dict, found: dict[str, list], place: Place, folder: Path) -> dict:
    """A tile that is built already, with only its bridges, the ground of its fast roads, the lanes on both and the paths by its waters worked out again."""
    _, ground, river, pools = grounded(found, place, folder)
    was = model.get("was") or [model["ground"], model["street"]["drives"]]  # how it lay before the roads were cut into it
    rows, shapes = raised(folder, *place.offset)
    heights = shaped(was[0], shapes)
    below = underpasses(rows, shapes)
    return {**model, "was": was, "ground": heights, "street": {**model["street"], "drives": driven(was[1], rows, shapes), "flyovers": []}, "decks": spans(rows, ground, heights, river, model["roads"], pools), "trees": cleared(model["trees"], below, shapes), "tunnels": [t for t in model["tunnels"] if not t.get("dug") and t["name"] not in {dip.name for dip in place.dips if dip.fast}] + [{**t, "line": tenths(t["line"])} for t in below]}


def lifted(model: dict, found: dict[str, list], place: Place, folder: Path) -> dict:
    """A tile that is built already, on the ground as it is now. Only what has a height is worked out again, in a seventh of the time."""
    found, ground, river, pools = grounded(found, place, folder)
    base = feet(ground, [np.cumsum(np.array(row[0]).reshape(-1, 2), axis=0) / 10 for row in model["around"]])
    old = {t["name"]: t for t in model["tunnels"]}
    rows, shapes = raised(folder, *place.offset)
    was = [{"side": SIDE, "sizes": RINGS, "units": [10] + [2] * (len(RINGS) - 1), "heights": squares(ground, 10)}, (model.get("was") or [0, model["street"]["drives"]])[1]]
    heights = shaped(was[0], shapes)
    return {
        **model,
        "around": [[*row[:3], round(float(h) * 10), *row[4:]] for row, h in zip(model["around"], base)],
        "ground": heights,
        "was": was,
        "street": {**model["street"], "drives": driven(was[1], rows, shapes), "flyovers": []},
        "decks": spans(rows, ground, heights, river, model["roads"], pools),
        "tunnels": [{**old[t["name"]], "floor": t["floor"]} for t in tunnels(found, place, ground)] + [{**t, "line": tenths(t["line"])} for t in underpasses(rows, shapes)],
        "landmarks": landmarks(Frame(place.lat, place.lng), ground),
    }


def build(found: dict[str, list], place: Place, folder: Path, trade: Path | None = None, say=None) -> dict:
    start = time.time()
    found = moved(found, place)
    repave(found, plans_at(place))
    say = say or (lambda text: print(f"{time.time() - start:5.1f} s  {text}", flush=True))
    frame = Frame(place.lat, place.lng)
    own = [] if place.tile else blocks(found, place)
    shapes = unary_union([b["shape"] for b in own])
    river, islands = rivers(found, place)
    stores, listed = shops(trade, frame)
    around = neighbours(found, place, unary_union([shapes, *(i["shape"] for i in islands)]), stores)
    say(f"{len(own)} blocks with {sum(b['homes'] for b in own)} homes, {len(around)} buildings around")
    river = unary_union([river, *(i["shape"].buffer(1) for i in islands)])  # the river goes on below them
    pools = waters(found, river) if place.tile else []
    ground = Ground(found, place, river, tile_heights(place, folder / "terrain"), pools)
    values = cells(own, around, river, ground.wall.intersection(box(-900, -900, 900, 900)).simplify(1), place) if own else {"river": [], "sun": [], "run": []}
    say(f"{len(values['river'])} windows")

    unit = 10 if place.tile else 100  # a tile may hold a mountain, and ten centimetres fold up smaller
    grids = squares(ground, unit)
    base = feet(ground, [b["ring"] for b in around])
    say("ground")
    x0, y0, side = place.yard
    tagged = [(t, shape(p)) for _, t, p in found["areas"] if "building" not in t and min(math.hypot(*c) for c in p[0][0]) < 1500]
    solid = unary_union([Polygon(w.ring) for b in own for w in b["wings"]] + [Polygon(b["ring"]) for b in around if b["far"] < 1200 and b["use"] != 7])
    decks = bridges(found, place)
    net = Streets(found, place, tagged, solid, (x0, y0, x0 + side, y0 + side), [Polygon(b["ring"]) for b in decks])
    for deck in decks:  # the map draws a bridge we drive up to a little too narrow for its outer lanes
        if any(name == deck["name"] for name, *_ in place.landings):
            whole = Polygon(deck["ring"])
            lanes = [s.line.buffer(s.half + 0.7, cap_style="flat") for s in net.streets if s.level > 0 and s.line.intersection(whole).length > 0.9 * s.line.length > 300]
            deck["ring"] = ring_of(max(pieces(unary_union([whole, *lanes])), key=lambda p: p.area), 0.4)
    points, pairs = net.web(found)
    say(f"{len(net.streets)} streets, {len(net.walks)} crossings, {len(points)} points to walk along")
    lines, areas = roads(net) + footways(found, net), greens(found, place.site)
    areas += [(kind, piece) for kind, points in place.lawns for piece in pieces(Polygon(points).difference(net.tar.buffer(1.2)))]
    doors(own, lines)
    gates = [] if place.tile else entries(around, place)  # the doors were read off outlines as fine as those in the middle
    steps = approaches(own, around, lines, net) + spurs(gates, around, lines, net)
    under = tunnels(found, place, ground) + underpasses(*(raised(folder, *place.offset) if place.tile else ([], [])))
    trees = plant(found, place, shapes, around, lines, areas, unary_union([river, *pools]), ground, under, net)
    lines += steps
    say(f"{len(trees)} trees, {len(lines)} roads and paths, {len(areas)} areas")

    free = unary_union([LineString(p).buffer(2.5) for _, _, p, *_ in steps] + [Point(b["door"][:2]).buffer(5) for b in gates])
    trees = trees[[not any(at_door(x / 10, y / 10, b["door"]) for b in own) and not contains_xy(free, x / 10, y / 10) for x, y, _ in trees]]
    heights = {"side": SIDE, "sizes": RINGS, "units": [unit] + [2] * (len(RINGS) - 1), "heights": grids}
    rows, shapes = raised(folder, *place.offset) if place.tile else ([], [])
    things = street_things(found, net)
    was, heights = [heights, things["drives"]], shaped(heights, shapes)
    ways = [[k, round(w * 10), tenths(p), level, int(oneway), *(int(v) for v in more)] for k, w, p, level, oneway, *more in lines]
    schools = {t["name"]: shape(p).centroid for _, t, p in found["areas"] if t.get("amenity") == "school" and t.get("name")}

    return {
        "name": place.name, "tile": int(place.tile), "lat": place.lat, "lng": place.lng, "floor": [PLINTH, FLOOR, EYE], "bay": BAY, "view": VIEW * 2, "step": STEP,
        "blocks": [
            {
                "name": b["name"], "levels": b["levels"], "door": b["door"],
                "wings": [{"ring": tenths(w.ring), "top": w.top, "levels": w.levels, "bays": w.bays} for w in b["wings"]],
                "crown": [{"ring": tenths(c.ring), "top": c.top} for c in b["crown"]],
            }
            for b in own
        ],
        "cells": {k: pack(np.array(v, dtype=np.uint8)) for k, v in values.items()},
        "around": [[tenths(b["ring"]), round(b["height"] * 10), b["style"], round(float(h) * 10), *([b["luck"]] if place.tile else [])] for b, h in zip(around, base)],
        "dress": [[i, b["use"], b["look"]] for i, b in enumerate(around) if b["use"] or b["look"]],
        "looks": [list(look) for look in place.looks],
        "labels": [[i, b["name"].replace("동", "")] for i, b in enumerate(around) if b["look"] and b["name"].replace("동", "").isdigit()],
        "entries": [b["row"] for b in gates],
        "trades": [[label, kind] for _, label, kind in TRADES],
        "shops": [[i, b["shops"]] for i, b in enumerate(around) if b["shops"]],
        "listed": listed,
        "yard": place.yard,
        "street": {**things, "drives": driven(things["drives"], rows, shapes), **({"flyovers": []} if place.tile else {})},
        **({"was": was} if place.tile else {}),
        "names": [[b["name"], round(b["at"][0]), round(b["at"][1]), round(b["height"])] for b in around if b["name"] and b["far"] < 700 and not b["name"].replace("동", "").isdigit()],
        "ground": heights,
        **({"pools": flat(unary_union(pools))} if pools else {}),
        **({"decks": spans(rows, ground, heights, river, ways, pools)} if place.tile else {}),
        "water": flat(river.intersection(box(-8200, -8200, 8200, 8200)).simplify(1.5)),
        "areas": [[k, flat(s)] for k, s in areas],
        "roads": ways,
        "bridges": [{**b, "ring": tenths(b["ring"])} for b in decks],
        "trees": pack(trees),
        "exits": {ref: [round(x, 1), round(y, 1), turn((ux, uy))] for ref, (x, y, ux, uy) in net.exits.items()},
        "dong": place.dong, "station": place.station, "line": place.line, "booth": place.booth, "start": place.start or begin(points, pairs), "spots": place.spots, "sights": place.sights,
        "paths": [pack(np.round(np.array(points) * 10).astype("<i2")), pack(np.array(pairs, dtype="<u2"))],
        "tunnels": [{**t, "line": tenths(t["line"])} for t in under],
        "rails": [tenths(line) for line in pieces_of_line(ground.wall.buffer(15.5).boundary.intersection(box(-700, -700, 700, 700)).simplify(0.8)) if LineString(line).length > 30],
        "footbridges": [
            [round((number(t.get("width")) or 4) * 10), tenths(p)] for t, p, _ in found["lines"]
            if t.get("highway") in ("footway", "pedestrian") and not t.get("tunnel") and LineString(p).distance(Point(0, 0)) < 900 and LineString(p).intersection(river).length > 8
        ],
        "floats": [{"name": i["name"], "ring": tenths(ring_of(max(pieces(i["shape"]), key=lambda g: g.area), 0.3)), "houses": [tenths(h) for h in i["houses"]]} for i in islands],
        "fountain": jets(found, place.fountain),
        "landmarks": landmarks(frame, ground),
        "zones": zones(found, place.site),
        "schools": sorted(([name, round(at.x), round(at.y)] for name, at in schools.items() if math.hypot(at.x, at.y) < 700), key=lambda s: math.hypot(*s[1:])),
    }  # fmt: skip


def main() -> None:
    if len(sys.argv) not in (3, 4) or sys.argv[2] not in PLACES:
        raise SystemExit(__doc__)
    pbf, complex_no = Path(sys.argv[1]), sys.argv[2]
    place = PLACES[complex_no]
    model = build(load(pbf, complex_no, Frame(place.lat, place.lng)), place, pbf.parent, Path(sys.argv[3]) if len(sys.argv) > 3 else None)
    OUT.mkdir(exist_ok=True)
    out = OUT / f"{complex_no}.json"
    out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(out, out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
