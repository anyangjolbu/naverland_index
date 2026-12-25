"""The streets around a complex for the 3D 임장: from the lines of the map to kerbs, lanes, crossings, trees and walking routes.

The map draws a street as one line, a main road as two, and seldom says how wide it is. What is free between the grounds
and buildings on its two sides says it better: the pavements take their part of that, the rest is for cars. A main road
with bus lanes in the middle is described by an Avenue, because no map has its lanes, platforms and hatching.

Used by build_tour.py. All lengths in metres, x east and y north of the middle of the model.
"""

from __future__ import annotations

import math
import random
from collections import defaultdict
from dataclasses import dataclass, field

import numpy as np
from shapely import STRtree, prepare
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box
from shapely.ops import substring, unary_union

XY = tuple[float, float]

# Width of the carriageway where nothing else is known, and how round the kerb is at a corner
WIDTH = {
    "motorway": 16, "trunk": 14, "primary": 14, "secondary": 12, "tertiary": 9, "motorway_link": 7, "trunk_link": 7, "primary_link": 7,
    "secondary_link": 7, "tertiary_link": 7, "residential": 7.5, "unclassified": 7, "living_street": 6, "service": 5,
}  # fmt: skip
CORNER = {"primary": 9, "secondary": 8, "tertiary": 6.5, "residential": 5, "unclassified": 4.5, "living_street": 3, "service": 2.5}
STREET = ("primary", "secondary", "tertiary", "residential", "unclassified")  # with pavements on both sides
FAST = ("trunk", "motorway", "trunk_link", "motorway_link")
ON_FOOT = ("footway", "path", "pedestrian", "steps", "cycleway", "crossing")
REACH = 620  # how far from the middle streets are worked out in detail
KERB = 0.4  # from the kerb to the first thing standing on the pavement
EXIT = 3.9  # width of a station exit
AVENUE_WALK = 3.6  # half the width of a crossing of a main road


@dataclass(frozen=True)
class Avenue:
    """A main road, across and along. ``s`` counts metres along its middle, from the west or south end."""

    name: str
    bus: float = 3.25  # width of the bus lane next to the middle; 0 where there is none
    lane: float = 3.0
    lanes: int = 2  # ordinary lanes on each side
    strip: float = 0.2  # half the strip that carries the fence
    band: float = 1.3  # hatching between the bus lane and the others
    gutter: float = 0.5
    platforms: tuple = ()  # (name, side: 1 for traffic along s and -1 against it, first and last s)
    pockets: tuple = ()  # (side, first and last s): a lane to turn left instead of the hatching
    gaps: tuple = ()  # (first and last s) without a fence, where streets cross
    crossings: tuple = ()  # s of crossings that the map does not have
    signals: tuple = ()  # (name, first and last s of the junction)
    words: tuple = ("", "")  # written on the lanes: for traffic along s, and against it

    @property
    def inner(self) -> float:  # from the middle to the first ordinary lane
        return self.strip + self.bus + 1.35 + self.band if self.bus else self.strip + 0.3

    @property
    def half(self) -> float:
        return self.inner + self.lane * self.lanes + self.gutter


@dataclass(frozen=True)
class Flyover:
    """An elevated road between the two halves of a wide street. ``s`` counts metres from its north end."""

    name: str
    street: str  # the road on both sides of it
    start: XY  # where it leaves the ground
    long: float
    slopes: tuple  # (s, metres up per metre), straight between them
    open: tuple  # (first and last s) on piers; the rest stands on walls
    half: float = 7.1  # from its middle to the inside of the parapet
    rim: float = 0.4  # width of the parapet
    thick: float = 1.4  # from the road down to the bottom of the girders
    right: float = 13.0  # the carriageway on its right, looking along s
    left: float = 8.4
    beyond: float = 26.0  # the street where its halves have come together
    merge: tuple = (48.0, 24.0)  # metres before and behind it in which the lanes come together

    @property
    def edge(self) -> float:
        return self.half + self.rim


@dataclass(frozen=True)
class SchoolZone:
    """A street with a red coat in front of a school. Metres from the kerb of the main road where it begins."""

    street: str
    red: tuple = ()  # (first and last metre)
    crossings: tuple = ()  # that the map does not have


@dataclass
class Street:
    kind: str
    line: LineString  # the middle of the carriageway
    width: float
    level: int = 0  # -1 under the ground, 1 on a bridge
    oneway: bool = False
    name: str = ""
    avenue: Avenue | None = None
    deck: int = 0  # 1 for the first flyover of the place
    apart: bool = False  # its lanes meet those of a flyover: they are linked one by one, not run on

    @property
    def half(self) -> float:
        return self.width / 2


@dataclass
class Walk:
    """A zebra crossing from kerb a to kerb b."""

    a: XY
    b: XY
    along: XY  # the street
    half: float
    street: Street
    s: float
    junction: int = -1
    yellow: bool = False  # in front of a school

    @property
    def middle(self) -> XY:
        return (self.a[0] + self.b[0]) / 2, (self.a[1] + self.b[1]) / 2

    @property
    def across(self) -> XY:
        l = math.dist(self.a, self.b)
        return (self.b[0] - self.a[0]) / l, (self.b[1] - self.a[1]) / l


@dataclass
class Stop:
    """Where cars wait for a light."""

    a: XY
    b: XY
    way: XY
    junction: int
    group: int  # 0 along the main street, 1 across it
    street: Street


def polygons(geometry) -> list[Polygon]:
    return [g for g in getattr(geometry, "geoms", [geometry]) if isinstance(g, Polygon) and not g.is_empty]


def lines_of(geometry) -> list[LineString]:
    return [g for g in getattr(geometry, "geoms", [geometry]) if isinstance(g, LineString) and g.length > 0.01]


def heading(line: LineString, s: float) -> XY:
    a, b = line.interpolate(max(0.0, s - 0.5)), line.interpolate(min(line.length, s + 0.5))
    l = math.dist(a.coords[0], b.coords[0]) or 1
    return (b.x - a.x) / l, (b.y - a.y) / l


def aside(line: LineString, off: float) -> LineString:
    """The line moved to its right."""
    if abs(off) < 0.01:
        return line
    moved = line.offset_curve(-off, join_style="mitre", mitre_limit=2)
    parts = lines_of(moved)
    return max(parts, key=lambda p: p.length) if parts else line


def smooth(points: list[XY], every: float = 4.0, reach: int = 3) -> LineString:
    """The same way in even steps, its corners rounded. The ends stay."""
    line = LineString(points)
    n = max(2, round(line.length / every))
    at = np.array([line.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)])
    out = at.copy()
    for k in range(1, n):
        r = min(reach, k, n - k)
        out[k] = at[k - r : k + r + 1].mean(axis=0)
    return LineString(out)


def chain(ways: list[tuple[dict, list[XY]]]) -> list[tuple[dict, list[XY]]]:
    """Pieces of the same street, joined end to end where they run straight on."""

    def on(a: XY, b: XY, c: XY, d: XY) -> bool:
        u, v = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1])
        return (u[0] * v[0] + u[1] * v[1]) > 0.5 * math.hypot(*u) * math.hypot(*v)

    rest, out = [(t, list(p)) for t, p in ways], []
    while rest:
        tags, line = rest.pop(0)
        grown = True
        while grown:
            grown = False
            for n, (_, w) in enumerate(rest):
                for way in (w, w[::-1]) if tags.get("oneway") != "yes" else (w,):
                    if math.dist(way[0], line[-1]) < 0.5 and on(line[-2], line[-1], way[0], way[1]):
                        line += way[1:]
                    elif math.dist(way[-1], line[0]) < 0.5 and on(way[-2], way[-1], line[0], line[1]):
                        line = way[:-1] + line
                    else:
                        continue
                    del rest[n]
                    grown = True
                    break
                if grown:
                    break
        out.append((tags, line))
    return out


# ── how wide a street is ────────────────────────────────────────────────────


class Room:
    """What is free on the two sides of a street."""

    def __init__(self, grounds: list[Polygon], houses: list[Polygon]):
        self.items = [(g, 0) for g in grounds] + [(h, 1) for h in houses]
        self.tree = STRtree([g for g, _ in self.items])

    def ray(self, a: XY, b: XY) -> float:
        line, best = LineString([a, b]), 99.0
        for k in self.tree.query(line):
            g, house = self.items[k]
            if not house and g.contains(Point(a)):  # a street across the grounds
                continue
            hit = g.intersection(line)
            if not hit.is_empty:
                best = min(best, hit.distance(Point(a)))
        return best

    def sides(self, line: LineString, every: float = 7.0) -> tuple[float, float]:
        """Metres on the left and on the right, a low median along the way."""
        left, right = [], []
        for s in np.arange(5, max(6.0, line.length - 5), every):
            p, (ux, uy) = line.interpolate(s), heading(line, s)
            left.append(self.ray((p.x, p.y), (p.x - uy * 45, p.y + ux * 45)))
            right.append(self.ray((p.x, p.y), (p.x + uy * 45, p.y - ux * 45)))
        return float(np.percentile(left, 40)), float(np.percentile(right, 40))


def fit(kind: str, left: float, right: float, most: float = 2.0) -> tuple[float, float]:
    """The width of the carriageway and how far its middle lies to the right of the line on the map."""
    normal = WIDTH[kind]
    if left > 20 or right > 20:  # open on one side
        near = min(left, right)
        half = min(normal * 0.6, near - 2) if near < 20 else normal * 0.6
        return max(normal * 0.85, 2 * half), 0.0
    shift = max(-most, min(most, (right - left) / 2))
    pavement = max(2.0, min(4.2, 0.16 * (left + right)))
    return max(normal * 0.85, min(20.0, 2 * (min(left + shift, right - shift) - pavement))), shift


# ── a main road ─────────────────────────────────────────────────────────────


def middle(east: LineString, west: LineString, every: float = 6.0, reach: float = 1100) -> LineString:
    """Halfway between the two lines of a main road, along the first of them."""
    out = []
    for s in np.arange(0, east.length, every):
        p = east.interpolate(s)
        q = west.interpolate(west.project(p))
        if p.distance(q) < 32 and math.hypot(p.x, p.y) < reach:
            out.append(((p.x + q.x) / 2, (p.y + q.y) / 2))
    line = np.array(out)
    for _ in range(3):  # where the two lines bend at different places
        line[1:-1] = line[1:-1] * 0.5 + (line[:-2] + line[2:]) * 0.25
    return LineString(line).simplify(0.05)


@dataclass
class Built:
    """An avenue laid out along its middle line."""

    plan: Avenue
    line: LineString
    fence: list[list[XY]] = field(default_factory=list)
    isles: list[tuple[str, int, Polygon, XY, XY]] = field(default_factory=list)  # name, side, outline, ends of the middle line
    lines: list[tuple] = field(default_factory=list)  # colour, width, dash, gap, points
    bands: list[tuple[list[XY], list[XY]]] = field(default_factory=list)
    marks: list[tuple] = field(default_factory=list)  # what, x, y, direction, size
    stops: dict[int, list[float]] = field(default_factory=dict)  # side -> s of the stop lines

    def at(self, s: float, off: float) -> XY:
        """``off`` metres to the right of the middle."""
        p, (ux, uy) = self.line.interpolate(s), self.way(s)
        return p.x + uy * off, p.y - ux * off

    def way(self, s: float) -> XY:
        a, b = self.line.interpolate(max(0.0, s - 4)), self.line.interpolate(min(self.line.length, s + 4))
        l = math.dist(a.coords[0], b.coords[0])
        return (b.x - a.x) / l, (b.y - a.y) / l

    def run(self, a: float, b: float, off, every: float = 5.0) -> list[XY]:
        """Points from a to b, ``off`` a number or a function of s."""
        steps = np.linspace(a, b, max(2, int(abs(b - a) / every) + 2))
        return [self.at(s, off(s) if callable(off) else off) for s in steps]


ISLE = 2.8  # width of a platform


def ease(t: float) -> float:
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def swing(plan: Avenue, s: float) -> float:
    """How far the fence gives way to the platform on the other side: metres to the right."""
    out = 0.0
    for _, side, a, b in plan.platforms:
        gap = max(a - s, s - b, 0.0)
        out -= side * (ISLE - 0.15) * ease(1 - gap / 42)
    return out


def lay(plan: Avenue, line: LineString, walks: list[tuple[float, float]]) -> Built:
    """Lines, hatching, fence and platforms. ``walks``: s and half the width of every crossing."""
    built, long = Built(plan, line), line.length
    f = lambda s: swing(plan, s)
    open_to = [(s - h - 1, s + h + 1) for s, h in walks] + list(plan.gaps)
    clear = lambda s, pad=0.0: not any(a - pad < s < b + pad for a, b in open_to)

    def spans(ok, step=1.0, least=4.0):
        out, start = [], None
        for s in np.arange(0, long + step, step):
            good = s <= long and ok(s)
            if good and start is None:
                start = s
            if not good and start is not None:
                if s - step - start >= least:
                    out.append((start, s - step))
                start = None
        return out

    for a, b in spans(clear, least=8):
        built.fence.append(built.run(a, b, f))
    # stop lines: 3 m before a crossing, only at junctions with lights
    ends = {1: [], -1: []}
    for s, h in walks:
        for side in (1, -1):
            at = s - side * (h + 2.2)
            if not any(a < at < b for _, a, b in plan.signals):  # not on the way out of a junction
                ends[side].append(at)
    built.stops = ends
    inner, lane, half = plan.inner, plan.lane, plan.half
    for side in (1, -1):
        before = lambda s, reach: any(0 <= (e - s) * side < reach for e in ends[side])
        edge = lambda s, side=side: f(s) + side * (plan.strip + plan.bus)  # the outer edge of the bus lane
        isles = [(a, b) for _, d, a, b in plan.platforms if d == side]
        pocket = [(a, b) for d, a, b in plan.pockets if d == side] + isles
        # yellow along the gutter, white between the lanes: broken, but whole just before a stop line
        for a, b in spans(clear):
            built.lines.append(("yellow", 0.13, 3, 3, built.run(a, b, side * (half - plan.gutter - 0.12))))
        for k in range(1, plan.lanes):
            off = side * (inner + lane * k)
            for a, b in spans(lambda s: clear(s) and not before(s, 32)):
                built.lines.append(("white", 0.14, 3, 5, built.run(a, b, off)))
            for a, b in spans(lambda s: clear(s) and before(s, 32)):
                built.lines.append(("white", 0.14, 0, 0, built.run(a, b, off)))
        if not plan.bus:
            continue
        # the hatching between the bus lane and the first ordinary lane, as wide as the fence leaves room
        wide = lambda s: side * (side * inner - edge(s))
        inside_pocket = lambda s: any(a - 26 < s < b + 1 if side > 0 else a - 1 < s < b + 26 for a, b in pocket)
        room = lambda s: clear(s) and wide(s) > 0.75 and not inside_pocket(s)
        start = lambda s: side * max(inner - plan.band, side * edge(s)) if wide(s) > plan.band else edge(s)
        for a, b in spans(room, least=6):
            one, two = built.run(a, b, start), built.run(a, b, side * inner)
            built.bands.append((one, two))
            built.lines += [("white", 0.13, 0, 0, one), ("white", 0.13, 0, 0, two)]
        for a, b in spans(lambda s: clear(s) and not room(s) and not any(x - 0.5 <= s <= y + 0.5 for x, y in isles), least=2):  # blue where the bus lane touches the others
            built.lines.append(("blue", 0.15, 0, 0, built.run(a, b, lambda s: edge(s) + side * 0.06)))
        for a, b in pocket:  # the lane for turning left
            near, off = (b, a) if side > 0 else (a, b), side * (inner)
            built.lines.append(("white", 0.14, 0, 0, built.run(max(a, b - 34) if side > 0 else a, b if side > 0 else min(b, a + 34), off)))
            built.lines.append(("white", 0.14, 1.2, 1.2, built.run(a, b - 34, off) if side > 0 and b - 34 > a else built.run(a + 34, b, off) if side < 0 and a + 34 < b else built.run(near[0], near[0], off)))
    for name, side, a, b in plan.platforms:
        inner_edge = lambda s: f(s) + side * (plan.strip + plan.bus)
        one, two = built.run(a, b, inner_edge), built.run(a, b, lambda s: inner_edge(s) + side * ISLE)
        ring = Polygon(one + two[::-1]).buffer(-0.35).buffer(0.35, quad_segs=4)
        built.isles.append((name, side, ring, built.at(a, inner_edge(a) + side * ISLE / 2), built.at(b, inner_edge(b) + side * ISLE / 2)))
    # stop lines, arrows and words
    for side in (1, -1):
        for e in ends[side]:
            pocket = any(min(a, b) - 6 <= e <= max(a, b) + 6 for d, a, b in [*plan.pockets, *((d, a, b) for _, d, a, b in plan.platforms)] if d == side)
            first = side * (inner - (2.45 if pocket else 0)) if plan.bus else side * plan.inner
            u = tuple(c * side for c in built.way(e))
            for a, b in ((first, side * (half - plan.gutter)), (f(e) + side * plan.strip, f(e) + side * (plan.strip + plan.bus)) if plan.bus else (0, 0)):
                if abs(b - a) > 1:
                    x, y = built.at(e, (a + b) / 2)
                    built.marks.append(("stop", x, y, u, abs(b - a)))
            for back in (9, 40):
                s = e - side * back
                if not 0 < s < long or not clear(s, 2):
                    continue
                for k in range(plan.lanes):
                    x, y = built.at(s, side * (inner + plan.lane * (k + 0.5)))
                    built.marks.append(("right" if k == plan.lanes - 1 else "on", x, y, u, 0))
                if pocket:
                    x, y = built.at(s, side * (inner - 1.25))
                    built.marks.append(("left", x, y, u, 0))
            for back in (24, 90):
                s = e - side * back
                word = plan.words[0 if side > 0 else 1]
                if word and 0 < s < long and clear(s, 4):
                    for k in range(plan.lanes):
                        x, y = built.at(s, side * (inner + plan.lane * (k + 0.5)))
                        built.marks.append((word, x, y, u, 2.1))
        if plan.bus:
            for s in np.arange(60 if side > 0 else 95, long - 20, 85):
                if clear(s, 8) and not any(a - 4 < s < b + 4 for _, d, a, b in plan.platforms if d == side):
                    x, y = built.at(s, f(s) + side * (plan.strip + plan.bus / 2 + 0.15))
                    built.marks.append(("버스/전용", x, y, tuple(c * side for c in built.way(s)), 1.9))
    return built


# ── all of it ───────────────────────────────────────────────────────────────


class Streets:
    """Everything about the streets that the model holds."""

    def __init__(self, found: dict[str, list], place, areas: list[tuple[dict, Polygon]], solid, yard: tuple[float, float, float, float], bridges: list[Polygon] = ()):
        self.bridges = bridges
        self.place, self.yard = place, box(*yard)
        self.solid = solid
        prepare(self.solid)
        self.grounds = [s for t, s in areas if t.get("landuse") in ("residential", "religious", "commercial", "retail", "education", "grass") or t.get("amenity") in ("school", "place_of_worship", "parking", "kindergarten") or t.get("leisure") in ("park", "garden", "pitch")]
        self.room = Room(self.grounds, polygons(solid))
        self.streets: list[Street] = []
        self.avenues: list[Built] = []
        self.flyovers: list[tuple[Flyover, LineString, list[float]]] = []  # plan, middle line, height above the ground at each of its points
        self.middles: list = []  # between the two directions where a flyover has come down
        self.patches: list = []  # asphalt where a flyover comes down between the lanes
        self.alleys: list[LineString] = []  # so narrow that people and cars share them
        self._lay_out(found)
        for plan in place.flyovers:
            self._fly(plan, found)
        self._surface()
        spans = [(line.buffer(p.edge, cap_style="flat"), unary_union([substring(line, a, b).buffer(p.edge, cap_style="flat") for a, b in ((0, p.open[0]), (p.open[1], line.length))])) for p, line, _ in self.flyovers]
        self.above = unary_union([whole for whole, _ in spans])
        self.solid = unary_union([self.solid, *(walled for _, walled in spans), *(dip.way.buffer(dip.half + 0.6, cap_style="flat") for dip in place.dips if dip.car)])
        prepare(self.solid)
        self.zones = self._school_zones(areas)
        self.walks = self._crossings(found)
        self.junctions, self.stops, self.masts, self.posts = self._lights(found)
        self.exits = self._exits(found)
        self.shelters = self._shelters(found)
        self.lamps = self._lamps()
        self.waits: list[tuple[Street, float, int]] = []  # street, stop line, direction
        self.marks = self._marks()
        self.lines = self._lines()
        self.guides = self._guides()
        self.drives = self._drives()

    # the carriageways

    def _lay_out(self, found) -> None:
        ways: dict[tuple, list] = defaultdict(list)
        high = {p.name for p in self.place.flyovers}
        ends = [Point(p[k]) for t, p, _ in found["lines"] if t.get("name") in high for k in (0, -1)]
        plans = {a.name: a for a in self.place.avenues}
        self.dips = [end for t, p, _ in found["lines"] if t.get("tunnel") and t.get("name") and t["name"] == self.place.underpass for end in (p[0], p[-1])]
        for tags, line, _ in found["lines"]:
            kind, level = tags.get("highway"), -1 if tags.get("tunnel") else 1 if tags.get("bridge") else 0
            if tags.get("name") in high or not tags.get("name") and kind == "primary" and any(e.distance(Point(line[k])) < 1 for e in ends for k in (0, -1)):
                continue  # a flyover is laid out by itself, with what joins it to the street
            if level > 0 and tags.get("name") == self.place.embankment and LineString(line).length < 80:
                level = 0  # a short bridge in the bank is drawn as part of it
            if kind in WIDTH and LineString(line).distance(Point(0, 0)) < (750 if kind == "service" else 1300 if kind in ("residential", "unclassified", "living_street") else 4300):
                ways[kind, tags.get("name", ""), tags.get("oneway") == "yes", level, tags.get("lanes") if kind in FAST else ""].append((tags, line))
        for (kind, name, oneway, level, _), rows in ways.items():
            plan = plans.get(name)
            if plan and level == 0 and oneway:
                self._avenue(plan, kind, rows, found)
                continue
            for tags, line in chain(rows):
                s = LineString(line)
                free = self._alley(kind, s) if self.place.tile and not level else None
                if free:
                    free, shift = free
                    s = aside(s, shift).simplify(0.12)
                    self.alleys.append(s)
                    self.streets.append(Street("service", s, free, level, oneway, name))
                    continue
                width, shift = self._wide(kind, name, tags, s, level, oneway)
                self.streets.append(Street(kind, aside(s, shift).simplify(0.12), width, level, oneway, name))
        for ax, ay, bx, by, wide in self.place.drives:
            self.streets.append(Street("service", LineString([(ax, ay), (bx, by)]), wide, 0, False, ""))

    def _fly(self, plan: Flyover, found) -> None:
        """The flyover, and the street beside it: its halves keep clear of the walls and are cut where they cross an avenue."""
        whole = LineString(max(([p for _, p in chain([(t, p if p[0][1] > p[-1][1] else p[::-1]) for t, p, _ in found["lines"] if t.get("name") == plan.name])]), key=lambda p: LineString(p).length))
        first = whole.project(Point(plan.start))
        axis = smooth(list(substring(whole, first, first + plan.long).coords))
        steps = [axis.project(Point(p)) for p in axis.coords]
        slope = np.interp(np.arange(0, axis.length + 0.5, 0.5), [s for s, _ in plan.slopes], [g for _, g in plan.slopes])
        rise = np.concatenate([[0], np.cumsum((slope[1:] + slope[:-1]) / 4)])
        rise -= rise[-1] * np.linspace(0, 1, len(rise))  # it ends on the ground
        heights = [float(np.interp(s, np.arange(len(rise)) * 0.5, rise)) for s in steps]
        self.flyovers.append((plan, axis, heights))
        self.streets.append(Street("primary", axis, 2 * plan.half, 1, False, plan.name, deck=len(self.flyovers), apart=True))
        aim = lambda s: heading(axis, s)

        def off(s: float, o: float) -> XY:
            p, (ux, uy) = axis.interpolate(s), aim(s)
            return p.x + uy * o, p.y - ux * o

        cross = [b.line for b in self.avenues] or [s.line for s in self.streets if s.level == 0 and s.kind in ("primary", "secondary") and s.name not in ("", plan.name, plan.street)]
        meet: list[list[XY]] = [[], []]  # where the halves are when the flyover begins and ends
        for street in [s for s in self.streets if s.name == plan.street and s.level == 0 and not s.apart]:
            if not street.oneway:
                if min(street.line.distance(Point(axis.coords[k])) for k in (0, -1)) < 900 and street.kind == "primary":
                    street.width = plan.beyond
                continue
            line = street.line
            if line.distance(axis) > 30 or line.length < plan.long / 2:
                continue
            a, b = line.project(Point(axis.coords[0])), line.project(Point(axis.coords[-1]))
            along = 1 if b > a else -1
            wide = plan.right if along > 0 else plan.left
            middle, outer = plan.edge + 0.25 + wide / 2, plan.edge + 0.25 + wide
            north, south = a - along * plan.merge[0], min(line.length, max(0.0, b + along * plan.merge[1]))
            side = [off(s, along * middle) for s in np.arange(4, axis.length - 3, 4)]
            to = along * (outer - street.half)
            up = list(substring(line, *sorted((0 if along > 0 else line.length, north))).coords)
            up = up if along > 0 else up[::-1]  # towards the flyover
            down = list(substring(line, *sorted((south, line.length if along > 0 else 0))).coords) if 1 < south < line.length - 1 else [line.interpolate(south).coords[0]]
            down = down if along > 0 else down[::-1]
            meet[0].append(up[-1])
            meet[1].append(down[0])
            parts = [([*up, off(1, to), off(5, to)], street.width)]
            hits = [LineString(side).intersection(c) for c in cross]
            hits = sorted(LineString(side).project(h.centroid) for h in hits if not h.is_empty)
            cuts = [0.0, *hits, LineString(side).length]
            parts += [(list(substring(LineString(side), p, q).coords), wide) for p, q in zip(cuts, cuts[1:])]
            parts.append(([off(axis.length - 5, to), off(axis.length - 1, to), *down], street.width))
            self.streets.remove(street)
            for k, (points, width) in enumerate(parts):
                if LineString(points).length > 5:
                    ends = k in (0, len(parts) - 1)
                    self.streets.append(Street(street.kind, smooth(points if along > 0 else points[::-1], 4, 3 if ends else 1), width, 0, True, street.name, apart=ends))
        for k, s in ((0, 0.0), (1, axis.length)):
            if len(meet[k]) > 1:
                there = np.mean(meet[k], axis=0)
                into = [off(s + (d if k == 0 else -d), 0) for d in np.arange(48, 0, -4)]  # there is asphalt below the foot of the ramp too
                self.patches.append(LineString([*into, off(s, 0), tuple(there)]).buffer(plan.edge + 0.4, cap_style="flat"))
                self.middles.append(LineString([off(s, 0), tuple(there)]))

    def _wide(self, kind: str, name: str, tags: dict, line: LineString, level: int, oneway: bool) -> tuple[float, float]:
        lanes = number(tags.get("lanes"))
        told = number(tags.get("width")) or (lanes * 3.3 + 1 if lanes else None)
        if name in self.place.widths and not oneway and not told and not level:
            return self.place.widths[name], 0.0
        if self._meets_underpass(line) and not level:
            return 2 * self.place.underpass_half - 0.3, 0.0
        if kind in FAST or level or told or line.distance(Point(0, 0)) > REACH or kind in ("service", "living_street") or oneway:
            return min(20.0, told or self.place.widths.get(name) or WIDTH[kind]), 0.0
        near = line.intersection(Point(0, 0).buffer(REACH + 40))
        return fit(kind, *self.room.sides(max(lines_of(near), key=lambda p: p.length, default=line)), 4.0 if self.place.tile else 2.0)  # the lines of the map are a few metres off the houses of the register

    def _alley(self, kind: str, line: LineString) -> tuple[float, float] | None:
        """The width of a street between walls that has no room for pavements, and how far its middle lies to the right of the line."""
        if kind not in ("residential", "unclassified", "living_street", "service") or line.distance(Point(0, 0)) > REACH or line.length < 8:
            return None
        left, right = self.room.sides(line)
        return (max(2.8, left + right - 0.7), max(-4.0, min(4.0, (right - left) / 2))) if left + right < 11.6 else None

    def _dips(self, street: Street) -> bool:
        """Whether it is the covered part of an underpass that is built."""
        middle = street.line.interpolate(0.5, normalized=True)
        return street.name == self.place.underpass or any(dip.way.distance(middle) < 2 for dip in self.place.dips)

    def _meets_underpass(self, line: LineString) -> bool:
        """The street that goes on below the ground is as wide as the way down."""
        return any(Point(end).distance(Point(line.coords[k])) < 1 for end in self.dips for k in (0, -1))

    def _avenue(self, plan: Avenue, kind: str, rows, found) -> None:
        parts = [LineString(p) for _, p in chain(rows)]
        go = lambda p, sign: (p.coords[-1][0] - p.coords[0][0]) * sign > abs(p.coords[-1][1] - p.coords[0][1]) * 0.2
        east = max((p for p in parts if go(p, 1)), key=lambda p: p.length)
        west = max((p for p in parts if go(p, -1)), key=lambda p: p.length)
        line = middle(east, west)
        line = self._centre(line, plan)
        walks = []
        for tags, p, _ in found["lines"]:
            if tags.get("footway") == "crossing":
                hit = LineString(p).intersection(line)
                if not hit.is_empty:
                    walks.append(round(line.project(hit.centroid), 1))
        walks = sorted({*walks, *plan.crossings})
        built = lay(plan, line, [(s, AVENUE_WALK) for s in walks])
        built.walks = walks
        self.avenues.append(built)
        self.streets.append(Street(kind, line, 2 * plan.half, 0, False, plan.name, plan))
        for p in parts:  # what the two lines do beyond the part that runs side by side
            for rest in lines_of(p.difference(line.buffer(18, cap_style="flat"))):
                if rest.length > 25:
                    self.streets.append(Street(kind, rest.simplify(0.2), self.place.widths.get(plan.name, WIDTH[kind]), 0, True, plan.name))

    def _centre(self, line: LineString, plan: Avenue) -> LineString:
        """The middle moved between the grounds on both sides, by at most a metre and a half."""
        out, moves = [], []
        steps = np.arange(0, line.length, 6.0)
        for s in steps:
            p, (ux, uy) = line.interpolate(s), heading(line, s)
            left, right = (self.room.ray((p.x, p.y), (p.x - uy * d, p.y + ux * d)) for d in (32, -32))
            moves.append((right - left) / 2 if left < 30 and right < 30 else np.nan)
        moves = np.array(moves)
        smooth = [np.nanmedian(moves[max(0, k - 12) : k + 13]) if np.isfinite(moves[max(0, k - 12) : k + 13]).any() else 0.0 for k in range(len(moves))]
        for s, m in zip(steps, np.convolve(np.pad(smooth, 8, mode="edge"), np.ones(17) / 17, mode="valid")):
            p, (ux, uy) = line.interpolate(s), heading(line, s)
            m = max(-1.5, min(1.5, m))
            out.append((p.x + uy * m, p.y - ux * m))
        return LineString(out).simplify(0.04)

    def piers(self, plan: Flyover, axis: LineString) -> list[float]:
        """Where the open part stands on the ground: about every twenty metres, but not on the asphalt or a crossing."""
        a, b = plan.open
        n = round((b - a) / 20)
        never = unary_union([self.tar.buffer(0.9), *(LineString([w.a, w.b]).buffer(w.half + 1, cap_style="flat") for w in self.walks)])
        out = []
        for k in range(1, n):
            for nudge in (0, 2, -2, 4, -4, 6, -6, 8, -8):
                s = a + (b - a) * k / n + nudge
                p, (ux, uy) = axis.interpolate(s), heading(axis, s)
                foot = LineString([(p.x - uy * 4, p.y + ux * 4), (p.x + uy * 4, p.y - ux * 4)]).buffer(0.8)
                if not foot.intersects(never) and all(abs(s - o) > 9 for o in out):
                    out.append(s)
                    break
        return sorted(out)

    # asphalt and kerbs

    def _surface(self) -> None:
        near = [s for s in self.streets if s.level == 0 and s.line.distance(Point(0, 0)) < 1000]
        strip = lambda s: s.line.buffer(s.half, quad_segs=6, cap_style="flat" if s.avenue else "round")
        main = [(s, strip(s)) for s in near if s.kind != "service"]
        # the two halves of a road that the map draws twice belong together
        twins: dict[str, list] = defaultdict(list)
        for s, g in main:
            if s.oneway and s.name and s.kind not in FAST:
                twins[s.name].append(g)
        pairs = [unary_union(g).buffer(3.5).buffer(-3.5) for g in twins.values() if len(g) > 1]
        pairs += self.patches
        tar = unary_union([g for _, g in main] + pairs)
        tar = unary_union([tar, *self._corners([s for s, _ in main])])
        side = unary_union([strip(s) for s in near if s.kind == "service"])
        both = unary_union([tar, side, *self._corners(near, only="service")])
        isles = unary_union([i[2] for b in self.avenues for i in b.isles])
        small = lambda g: unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 14]) for p in polygons(g)])
        self.main = small(tar.difference(isles)).simplify(0.03)  # streets with pavements
        self.tar = small(both.difference(isles)).simplify(0.03)  # and the ways into the grounds
        town = unary_union([g for s, g in main if s.kind not in FAST] + pairs)
        self.town = small(unary_union([town, *self._corners([s for s, _ in main if s.kind not in FAST])]).difference(isles)).simplify(0.03)
        self.fast = unary_union([g for s, g in main if s.kind in FAST])
        self.isles = isles
        self.rims: dict[float, object] = {}
        for g in (self.main, self.tar, self.town, self.fast):
            prepare(g)

    def _corners(self, streets: list[Street], only: str = "") -> list:
        """The kerb goes round a corner in an arc: what that adds to the asphalt at every junction."""
        ends = [Point(c) for s in streets for c in (s.line.coords[0], s.line.coords[-1])]
        nodes: list[Point] = []
        for p in ends:
            if p.distance(Point(0, 0)) < 760 and all(p.distance(q) > 3 for q in nodes):
                nodes.append(p)
        for a, s in enumerate(streets):
            for t in streets[a + 1 :]:
                if s.line.distance(t.line) < 0.5:
                    for hit in getattr(s.line.intersection(t.line), "geoms", [s.line.intersection(t.line)]):
                        if isinstance(hit, Point) and not hit.is_empty and hit.distance(Point(0, 0)) < 760 and all(hit.distance(q) > 3 for q in nodes):
                            nodes.append(hit)
        out = []
        for p in nodes:
            here = sorted((s for s in streets if s.line.distance(p) < s.half + 2), key=lambda s: -s.width)
            if len(here) < 2 or only and not any(s.kind == only for s in here) or not only and any(s.kind in FAST for s in here[:2]):
                continue
            r = min(CORNER.get(here[0].kind, 5), CORNER.get(here[1].kind, 5) * 1.25)
            reach = here[0].half + r * 1.6 + 4
            disc = p.buffer(reach)
            local = unary_union([s.line.intersection(p.buffer(reach + 30)).buffer(s.half, quad_segs=6, cap_style="flat" if s.avenue else "round") for s in here])
            out.append(local.buffer(r, quad_segs=10).buffer(-r, quad_segs=10).intersection(disc))
        return out

    # where one crosses

    def kerb(self, p: XY, n: XY, far: float = 30.0) -> float:
        """How far the asphalt goes from a point on it."""
        line = LineString([p, (p[0] + n[0] * far, p[1] + n[1] * far)]).intersection(self.tar)
        first = [g for g in lines_of(line) if g.distance(Point(p)) < 0.05]
        return first[0].length if first else 0.0

    def _crossings(self, found) -> list[Walk]:
        """Zebra crossings where the map has them, square to the street and from kerb to kerb."""
        out: list[Walk] = []

        def add(street: Street, s: float, half: float) -> None:
            c, u = street.line.interpolate(s), heading(street.line, s)
            n = (-u[1], u[0])
            left, right = self.kerb((c.x, c.y), n), self.kerb((c.x, c.y), (-n[0], -n[1]))
            mid = (c.x + n[0] * (left - right) / 2, c.y + n[1] * (left - right) / 2)
            if not 3.5 < left + right < max(20, 3 * street.half) or any(math.dist(mid, w.middle) < 5 for w in out) or not self.yard.contains(Point(mid)):
                return  # much longer than the street is wide: it would run through a junction
            out.append(Walk((c.x + n[0] * left, c.y + n[1] * left), (c.x - n[0] * right, c.y - n[1] * right), u, half, street, s))

        for built in self.avenues:
            street = next(s for s in self.streets if s.avenue is built.plan)
            for s in built.walks:
                add(street, s, AVENUE_WALK)
        for street, _, at in self.zones:
            for s in at:
                add(street, s, 2.6)
        for tags, line, _ in found["lines"]:
            if tags.get("footway") != "crossing" and tags.get("cycleway") != "crossing" and not tags.get("crossing") or tags.get("tunnel") or tags.get("bridge"):
                continue
            way = LineString(line)
            if not way.intersects(self.yard):
                continue
            for street in self.streets:
                if street.level or street.avenue or way.distance(street.line) > 0.6 or any(b.line.distance(way) < 0.1 and b.line.distance(way.centroid) < 5 for b in self.avenues):
                    continue
                s = street.line.project(way.intersection(street.line).centroid if way.intersects(street.line) else way.interpolate(way.project(street.line.interpolate(street.line.project(way.centroid)))))
                u, v = heading(street.line, s), heading(way, way.project(street.line.interpolate(s)))
                if abs(u[0] * v[1] - u[1] * v[0]) > 0.5:
                    add(street, s, 2.2)
        for w in out:
            w.yellow = any(w.street is street and a - 4 < w.s < b + 4 for street, red, _ in self.zones for a, b in red)
        return out

    def _school_zones(self, areas) -> list[tuple]:
        """Streets with a red coat: the street, from where to where, and crossings to add."""
        out = []
        for plan in self.place.zones:
            street = max((s for s in self.streets if s.name == plan.street and s.kind in STREET), key=lambda s: s.line.length)
            main = min(self.avenues or [s for s in self.streets if s.name == "신반포로"], key=lambda b: b.line.distance(street.line))
            ends = [main.line.distance(Point(street.line.coords[k])) for k in (0, -1)]
            kerb = (main.plan if self.avenues else main).half - min(ends)  # from the end of the line to the kerb
            put = lambda d, street=street, kerb=kerb, first=ends[0] < ends[1]: kerb + d if first else street.line.length - kerb - d
            out.append((street, [tuple(sorted((put(a), put(b)))) for a, b in plan.red], [put(d) for d in plan.crossings]))
        for tags, ground in areas:  # and every primary school
            if tags.get("amenity") != "school" or "초등학교" not in tags.get("name", ""):
                continue
            along = [(s.line.intersection(ground.buffer(s.half + 9)).length, s) for s in self.streets if s.kind in STREET and not (s.level or s.avenue or s.oneway) and all(s is not z for z, *_ in out)]
            front, street = max(along, key=lambda a: a[0], default=(0, None))
            if front > 30:
                middle = street.line.project(street.line.intersection(ground.buffer(street.half + 9)).centroid)
                out.append((street, [(max(12.0, middle - 32), min(street.line.length - 12, middle + 32))], []))
        return out

    # traffic lights

    def _lights(self, found):
        """Junctions with lights: their middle, the stop lines (with the junction and which green they wait for), and the poles."""
        junctions: list[tuple[str, float, float]] = []
        stops: list[Stop] = []
        masts: list[tuple] = []
        posts: list[tuple] = []
        taken: list[Point] = []
        side_of = lambda u: (u[1], -u[0])  # to the right

        def stop(street: Street, at: XY, u: XY, off: tuple[float, float], junction: int, group: int) -> None:
            r = side_of(u)
            a, b = ((at[0] + r[0] * o, at[1] + r[1] * o) for o in off)
            stops.append(Stop(a, b, u, junction, group, street))

        def mast(junction: int, group: int, corner: XY, u: XY, half: float, lanes: int) -> None:
            """On the far side, on the right, looking back at who waits."""
            r = side_of(u)
            p = self.pavement((corner[0] + r[0] * (half + 1.2), corner[1] + r[1] * (half + 1.2)), 0.75)
            if p:
                reach = min(9.0, max(3.4, (p[0] - corner[0]) * r[0] + (p[1] - corner[1]) * r[1] - 1.2))
                masts.append((*p, *u, junction, group, round(reach, 1), lanes))

        for built in self.avenues:
            street = next(s for s in self.streets if s.avenue is built.plan)
            plan = built.plan
            for name, s0, s1 in plan.signals:
                at = built.at((s0 + s1) / 2, 0)
                if not self.yard.contains(Point(at)):
                    continue
                number_ = len(junctions)
                junctions.append((name, *at))
                ends = {1: max((e for e in built.stops[1] if e < s0 + 3), default=None), -1: min((e for e in built.stops[-1] if e > s1 - 3), default=None)}
                for side, e in ends.items():
                    if e is None:
                        continue
                    c, u = built.at(e, 0), tuple(v * side for v in built.way(e))
                    stop(street, c, u, (swing(plan, e) * side - 0.4, plan.half), number_, 0)
                    far = (s1 + 5 if side > 0 else s0 - 5) if ends[-side] is None else ends[-side] + side * 1.2
                    mast(number_, 0, built.at(far, 0), u, plan.half, plan.lanes + 1)
                for other in self.streets:
                    if other is street or other.level or other.kind not in STREET:
                        continue
                    for end, s in ((0, 0.0), (1, other.line.length)):
                        p = other.line.interpolate(s)
                        if built.line.distance(p) > plan.half or not s0 - 8 < built.line.project(p) < s1 + 8:
                            continue
                        out = heading(other.line, s + (3 if end == 0 else -3))
                        out = out if end == 0 else (-out[0], -out[1])  # away from the junction
                        if other.oneway and end == 0:
                            continue  # nobody comes from there
                        u = -out[0], -out[1]
                        own = [w for w in self.walks if w.street is other and abs(w.s - s) < 45]
                        back = max((abs(w.s - s) + w.half + 2 for w in own), default=other.line.project(p) * 0 + plan.half + built.line.distance(p) + 8)
                        c = other.line.interpolate(s + (back if end == 0 else -back))
                        stop(other, (c.x, c.y), u, (-other.half if other.oneway else 0.0, other.half), number_, 1)
                        across = built.line.interpolate(built.line.project(p))
                        reach = plan.half + 3
                        mast(number_, 1, (across.x + u[0] * reach, across.y + u[1] * reach), u, other.half, max(1, lanes_of(other)[0]))
                for w in self.walks:
                    if math.dist(w.middle, at) < 60 and (w.street is street and s0 - 8 < w.s < s1 + 8 or w.street is not street and built.line.distance(Point(w.middle)) < plan.half + 14 and s0 - 14 < built.line.project(Point(w.middle)) < s1 + 14):
                        posts += self._posts(w, number_, 1 if w.street is street else 0)
                        w.junction = number_
                taken.append(LineString([built.at(s0 - 20, 0), built.at(s1 + 20, 0)]).buffer(plan.half + 14))
        for tags, p in found["points"]:  # smaller ones
            here = Point(p)
            if tags.get("highway") != "traffic_signals" or not self.yard.contains(here) or any(t.distance(here) < 25 for t in taken):
                continue
            arms = [s for s in self.streets if s.level == 0 and s.kind in ("tertiary", "residential", "unclassified") and s.line.distance(here) < 4]
            if len(arms) < 2:
                continue
            taken.append(here.buffer(20))
            number_ = len(junctions)
            junctions.append((tags.get("name", ""), *p))
            wide = max(s.half for s in arms)
            first = heading(arms[0].line, arms[0].line.project(here))
            for s in arms:
                at = s.line.project(here)
                for sign in (1, -1):
                    if not 12 < at + sign * 30 < s.line.length - 0 and not 30 < (s.line.length - at if sign > 0 else at):
                        continue
                    d = heading(s.line, min(max(at + sign * 14, 1), s.line.length - 1))
                    out = d[0] * sign, d[1] * sign
                    u = -out[0], -out[1]
                    group = 0 if abs(u[0] * first[0] + u[1] * first[1]) > 0.7 else 1
                    own = [w for w in self.walks if w.street is s and 0 < (w.s - at) * sign < 32]
                    back = max(((w.s - at) * sign + w.half + 2 for w in own), default=wide + 6)
                    c = s.line.interpolate(at + sign * back)
                    stop(s, (c.x, c.y), u, (0.0, s.half), number_, group)
                    ahead = [w for w in self.walks if math.dist(w.middle, p) < 32 and (w.middle[0] - p[0]) * u[0] + (w.middle[1] - p[1]) * u[1] > 6]
                    reach = max((math.dist(w.middle, p) + w.half + 1.4 for w in ahead), default=wide + 3)
                    mast(number_, group, (p[0] + u[0] * reach, p[1] + u[1] * reach), u, s.half, lanes_of(s)[0])
                    for w in own:
                        posts += self._posts(w, number_, 1 - group)
                        w.junction = number_
        return junctions, stops, masts, posts

    def _posts(self, w: Walk, junction: int, group: int) -> list[tuple]:
        """The lights for people, on both sides of a crossing."""
        out = []
        n = w.across
        for (x, y), sign in ((w.a, -1), (w.b, 1)):
            u = w.along[0] * sign, w.along[1] * sign
            p = self.pavement((x + u[0] * (w.half + 0.7) + n[0] * sign * 0.7, y + u[1] * (w.half + 0.7) + n[1] * sign * 0.7), 0.7)
            if p:
                out.append((*p, -n[0] * sign, -n[1] * sign, junction, group))
        return out

    def pavement(self, p: XY, back: float) -> XY | None:
        """The place next to p that is ``back`` metres behind the kerb."""
        rim = self.rims.get(back)
        if rim is None:
            rim = self.rims[back] = unary_union([g.boundary for g in polygons(self.tar.buffer(back))])
        at = rim.interpolate(rim.project(Point(p)))
        return (at.x, at.y) if at.distance(Point(p)) < 9 and not self.solid.contains(at) else None

    # what stands on the pavement

    def side(self, p: XY) -> tuple[XY, XY, XY]:
        """The kerb next to p: the point on it, along it with the street on the left, and towards the street."""
        rim = self.rims.get(0)
        if rim is None:
            rim = self.rims[0] = unary_union([g.boundary for g in polygons(self.main)])
        at = rim.interpolate(rim.project(Point(p)))
        n = at.x - p[0], at.y - p[1]
        if self.main.contains(Point(p)):
            n = -n[0], -n[1]
        l = math.hypot(*n) or 1
        n = n[0] / l, n[1] / l
        return (at.x, at.y), (-n[1], n[0]), n

    def _exits(self, found) -> dict[str, tuple]:
        """Station exits on the pavement next to the kerb: the middle of the way in, and the direction down the stairs."""
        spots = {t["ref"]: p for t, p in found["points"] if t.get("railway") == "subway_entrance" and t.get("description", "").startswith(self.place.station + "역") and t.get("ref") in self.place.exits}
        station = next((p for t, p in found["points"] if t.get("railway") == "station" and t.get("name") == self.place.station), None)
        out = {}
        for ref, p in sorted(spots.items()):
            for built in self.avenues:  # the map may have it a little too far into the street
                s = built.line.project(Point(p))
                c, u = built.line.interpolate(s), built.way(s)
                off = (p[0] - c.x) * u[1] - (p[1] - c.y) * u[0]
                if abs(off) > 40:
                    continue
                sign = 1 if off > 0 else -1
                x, y = built.at(s, sign * (built.plan.half + KERB + EXIT / 2))
                down = u if (station[0] - x) * u[0] + (station[1] - y) * u[1] > 0 else (-u[0], -u[1])
                out[ref] = (x, y, *down)
        return out or self._exits_at_the_kerb(spots, station)

    def _exits_at_the_kerb(self, spots: dict[str, XY], station: XY | None) -> dict[str, tuple]:
        """The same along streets without a plan."""
        out: dict[str, tuple] = {}
        for ref, p in sorted(spots.items()):
            kerb, u, n = self.side(p)
            if math.dist(kerb, p) > 14 or not self.yard.buffer(-20).contains(Point(p)):
                continue
            x, y = kerb[0] - n[0] * (KERB + EXIT / 2), kerb[1] - n[1] * (KERB + EXIT / 2)
            down = u if station and (station[0] - x) * u[0] + (station[1] - y) * u[1] > 0 else (-u[0], -u[1])
            if self.tar.distance(Point(x, y)) > 0.5 and self.solid.distance(Point(x, y)) > EXIT / 2 and all(math.dist((x, y), e[:2]) > 14 for e in out.values()):
                out[ref] = (x, y, *down)
        return out

    def _shelters(self, found) -> list[tuple]:
        """Bus stops at the kerb: the middle of the shelter, along the street, name."""
        out = []
        for tags, p in found["points"]:
            here = Point(p)
            if tags.get("highway") != "bus_stop" or not self.yard.contains(here) or self.isles.distance(here) < 6:
                continue
            kerb, u, n = self.side(p)
            if math.dist(kerb, p) > 16:
                continue
            x, y = kerb[0] - n[0] * 1.75, kerb[1] - n[1] * 1.75
            if self.solid.distance(Point(x, y)) < 1.5 or any(math.dist((x, y), e[:2]) < 9 for e in self.exits.values()):
                continue
            out.append((x, y, *u, tags.get("name", "")))
        return out

    def clear(self, p: Point, pad: float = 0.0) -> bool:
        """Whether something may be put up here: not in front of a crossing, an exit, a stop, a junction or a wall."""
        if self.tar.distance(p) < 0.3 or self.solid.distance(p) < 0.8 + pad / 2 or self.above.distance(p) < 1 + pad:
            return False
        if any(math.dist((p.x, p.y), q) < w.half + 1.6 + pad for w in self.walks for q in (w.a, w.b)):
            return False
        for x, y, ux, uy in self.exits.values():
            s, o = (p.x - x) * ux + (p.y - y) * uy, abs((p.x - x) * uy - (p.y - y) * ux)
            if -4 - pad < s < 9 + pad and o < EXIT / 2 + 0.5 + pad:
                return False
        if any(abs((p.x - x) * ux + (p.y - y) * uy) < 6.5 + pad and abs((p.x - x) * uy - (p.y - y) * ux) < 2.6 for x, y, ux, uy, _ in self.shelters):
            return False
        return all(math.dist((p.x, p.y), q[:2]) > 1.6 + pad for q in (*self.masts, *self.posts))

    def rows(self, back: float) -> list[LineString]:
        """Lines along the kerbs of the streets, ``back`` metres behind them."""
        out = []
        for p in polygons(self.town.buffer(back)):
            for ring in (p.exterior, *p.interiors):
                line = LineString(ring.coords)
                if line.length > 12:
                    out.append(line)
        return out

    def _lamps(self) -> list[tuple]:
        """Street lamps: x, y, towards the street, height, length of the arm."""
        out: list[tuple] = []
        for street in self.streets:
            if street.level or street.kind not in STREET or street.line.distance(Point(0, 0)) > REACH:
                continue
            both = street.width > 13 and not street.oneway
            sides = (1, -1) if both else (1,)
            for side in sides:
                every = 33 if street.avenue else 30 if both else 27
                n = int(street.line.length // every)
                for k in range(n + 1):
                    base = (k + (0.5 if side < 0 else 0.0)) * every + 6
                    if base > street.line.length:
                        continue
                    for nudge in (0, 2.5, -2.5, 5, -5, 7.5, -7.5):  # a little further if something is in the way
                        s = base + nudge
                        if not 0 < s < street.line.length:
                            continue
                        way = side if both or street.oneway else (1 if k % 2 else -1)
                        c, (ux, uy) = street.line.interpolate(s), heading(street.line, s)
                        x, y = c.x + uy * way * (street.half + 0.65), c.y - ux * way * (street.half + 0.65)
                        if self.clear(Point(x, y), 0.4) and all(math.dist((x, y), o[:2]) > 17 for o in out) and math.hypot(x, y) < REACH + 60:
                            tall, arm = (10.5, 2.8) if street.avenue else (9.5, 2.4) if street.width > 11 else (8.0, 1.8)
                            out.append((x, y, -uy * way, ux * way, tall, arm))
                            break
        return out

    def trees(self, luck: random.Random) -> list[tuple[float, float, float]]:
        """Trees along the kerbs, all of one street about as high as the others."""
        out: list[tuple[float, float, float]] = []
        lamps = STRtree([Point(l[:2]) for l in self.lamps])
        for line in self.rows(1.2):
            for s in np.arange(luck.uniform(2, 5), line.length - 3, 7.8):
                p = line.interpolate(s + luck.uniform(-0.3, 0.3))
                if math.hypot(p.x, p.y) > REACH or self.isles.distance(p) < 3 or not self.clear(p, 0.9) or len(lamps.query(p.buffer(2.6), predicate="intersects")):
                    continue
                u = heading(line, s)
                behind = Point(p.x + u[1] * 1.5, p.y - u[0] * 1.5), Point(p.x - u[1] * 1.5, p.y + u[0] * 1.5)
                if any(self.solid.distance(q) < 0.4 for q in behind) or all(self.tar.distance(q) < 0.8 for q in behind):  # a narrow strip between two streets
                    continue
                by = min((r for r in self.streets if r.level == 0 and r.kind in STREET), key=lambda r: r.line.distance(p) - r.half)
                q = by.line.interpolate(by.line.project(p))
                v = heading(by.line, by.line.project(p))
                if by.oneway and by.kind in ("primary", "secondary") and (p.x - q.x) * v[1] - (p.y - q.y) * v[0] < 0:
                    continue
                if all(math.dist((p.x, p.y), t[:2]) > 5 for t in out):
                    big = 9.2 if any(b.line.distance(p) < b.plan.half + 8 for b in self.avenues) else 7.4
                    out.append((p.x, p.y, luck.uniform(big - 1.1, big + 1.3)))
        return out

    # where people walk

    def web(self, found, reach: float = 960) -> tuple[list[XY], list[tuple[int, int]]]:
        """Points and pairs of them: along the kerbs, over the crossings and on the footpaths, never through a wall or down a street."""
        here = Point(0, 0).buffer(reach)
        boxes = [LineString([(x + ux * -1.4, y + uy * -1.4), (x + ux * 8, y + uy * 8)]).buffer(EXIT / 2 + 0.9, cap_style="flat") for x, y, ux, uy in self.exits.values()]
        boxes += [LineString([(x - ux * 5.2, y - uy * 5.2), (x + ux * 5.2, y + uy * 5.2)]).buffer(1.9, cap_style="flat") for x, y, ux, uy, _ in self.shelters]
        edge = unary_union([self.town.buffer(2.1), *boxes]).simplify(0.15)
        flat: list[LineString] = [g.simplify(0.2) for p in polygons(edge) for g in map(LineString, (p.exterior.coords, *(r.coords for r in p.interiors)))]
        rims = unary_union(flat)
        walls, cars, over, around = self.solid.buffer(0.9), self.fast.buffer(1), self.above.buffer(2), Point(0, 0).buffer(700)
        self.strolls = [g for line in flat for g in lines_of(line.difference(walls).difference(cars).difference(over).intersection(around)) if g.length > 25]
        longer = lambda a, b, by=2.6: LineString([(a[0] - (b[0] - a[0]) / math.dist(a, b) * by, a[1] - (b[1] - a[1]) / math.dist(a, b) * by), (b[0] + (b[0] - a[0]) / math.dist(a, b) * by, b[1] + (b[1] - a[1]) / math.dist(a, b) * by)])
        flat += [longer(w.a, w.b) for w in self.walks]
        # over the mouth of a side street without a zebra
        for street in self.streets:
            if street.level or street.kind not in STREET or street.width > 13 or street.line.distance(Point(0, 0)) > reach:
                continue
            for s, sign in ((0.0, 1), (street.line.length, -1)):
                p = street.line.interpolate(s)
                meets = [t for t in self.streets if t is not street and t.level == 0 and t.kind in STREET and t.line.distance(p) < t.half]
                if not meets or any(w.street is street and abs(w.s - s) < 45 for w in self.walks):
                    continue
                at = s + sign * (max(t.half - t.line.distance(p) for t in meets) + 8)
                if 0 < at < street.line.length:
                    c, u = street.line.interpolate(at), heading(street.line, at)
                    left, right = self.kerb((c.x, c.y), (-u[1], u[0])), self.kerb((c.x, c.y), (u[1], -u[0]))
                    if 2 < left + right < 24:
                        flat.append(longer((c.x - u[1] * left, c.y + u[0] * left), (c.x + u[1] * right, c.y - u[0] * right), 3.6))
        steps: list[tuple[list[XY], list[int]]] = []  # ways on another level keep the points of the map
        ends: list[tuple[XY, LineString]] = []
        for tags, line, nodes in found["lines"]:
            kind, way = tags.get("highway"), LineString(line)
            if kind not in (*ON_FOOT, "service", "living_street") or tags.get("foot") == "no" or kind == "service" and tags.get("access") in ("no", "private") or way.distance(Point(0, 0)) > reach:
                continue
            if tags.get("tunnel") or tags.get("bridge"):
                steps.append((line, nodes))
                continue
            zebra = tags.get("footway") == "crossing" or tags.get("cycleway") == "crossing" or tags.get("crossing")
            if tags.get("footway") == "sidewalk" and self.town.distance(way.interpolate(0.5, normalized=True)) < 12:
                continue
            if zebra and way.distance(self.town) < 0.1:
                if math.dist(line[0], line[-1]) > 0.5 and not self.yard.contains(way.centroid):
                    flat.append(longer(line[0], line[-1], 1.5))
                continue
            for part in lines_of(way.difference(self.town).difference(self.fast)):
                flat.append(part)
                ends += [(part.coords[0], part), (part.coords[-1], part)]
        for way in self.alleys:
            way = LineString([longer(*way.coords[:2]).coords[0], *way.coords[1:-1], longer(*way.coords[-2:]).coords[1]])  # moved aside, it may end short of the next
            for part in lines_of(way.difference(self.town).difference(self.fast)):
                flat.append(part)
                ends += [(part.coords[0], part), (part.coords[-1], part)]
        everything = STRtree(flat)
        for p, own in ends:  # what ended in the middle of a pavement goes on to the line along the kerb
            here_ = Point(p)
            if any(flat[k] is not own and flat[k].distance(here_) < 0.05 for k in everything.query(here_.buffer(0.1))) or rims.distance(here_) > 9:
                continue
            to = rims.interpolate(rims.project(here_))
            if here_.distance(to) > 0.05:
                flat.append(LineString([p, (to.x + (to.x - p[0]) * 0.05, to.y + (to.y - p[1]) * 0.05)]))
        walls = self.solid.buffer(0.42)
        prepare(walls)
        at: dict[tuple[int, int], int] = {}
        points: list[XY] = []
        pairs: set[tuple[int, int]] = set()

        def node(p: XY) -> int:
            key = round(p[0] * 5), round(p[1] * 5)  # 20 cm
            if key not in at:
                at[key] = len(points)
                points.append(p)
            return at[key]

        def join(a: int, b: int) -> None:
            if a != b:
                pairs.add((min(a, b), max(a, b)))

        for piece in lines_of(unary_union(flat).intersection(here)):
            for a, b in zip(piece.coords, piece.coords[1:]):
                if not walls.intersects(LineString([a, b])) and not self.fast.intersects(LineString([a, b])):
                    join(node(a), node(b))
        for line, _ in steps:
            row = [node(p) for p in line]
            for a, b in zip(row, row[1:]):
                join(a, b)
        # what hangs together: small islands of paths lead nowhere
        near: dict[int, list[int]] = defaultdict(list)
        for a, b in pairs:
            near[a].append(b)
            near[b].append(a)
        keep: set[int] = set()
        seen: set[int] = set()
        for n in list(near):
            if n in seen:
                continue
            group, stack = {n}, [n]
            while stack:
                for m in near[stack.pop()]:
                    if m not in group:
                        group.add(m)
                        stack.append(m)
            seen |= group
            if sum(math.dist(points[a], points[b]) for a in group for b in near[a]) / 2 > 400:
                keep |= group
        order = {n: i for i, n in enumerate(sorted(keep))}
        return [points[n] for n in sorted(keep)], sorted((order[a], order[b]) for a, b in pairs if a in keep)

    # what is painted on the asphalt

    def _marks(self) -> list[tuple]:
        """Stop lines and arrows of the other streets; the avenues bring their own."""
        out = [m for b in self.avenues for m in b.marks]
        for w in self.walks:
            street = w.street
            if street.avenue or street.kind not in STREET:
                continue
            for sign in (1, -1) if not street.oneway else (1,):
                s = w.s - sign * (w.half + 1.9)
                if not 8 < s < street.line.length - 8 or any(o is not w and abs(math.dist(o.middle, street.line.interpolate(s).coords[0])) < o.half + 3 for o in self.walks):
                    continue
                d = heading(street.line, s)
                u = d[0] * sign, d[1] * sign
                r = u[1], -u[0]
                near = [j for j in self.junctions if math.dist(j[1:], w.middle) < 45]
                if near and (near[0][1] - w.middle[0]) * u[0] + (near[0][2] - w.middle[1]) * u[1] < 0:  # leaving the junction
                    continue
                lanes, wide = lanes_of(street)
                left, right = (-street.half + 0.5, street.half - 0.5) if street.oneway else (0.2, min(street.half - 0.4, lanes * wide))
                c = street.line.interpolate(s)
                if all(self.tar.contains(Point(c.x + r[0] * o, c.y + r[1] * o)) for o in (left + 0.3, right - 0.3)):
                    self.waits.append((street, s, sign))
                    out.append(("stop", c.x + r[0] * (left + right) / 2, c.y + r[1] * (left + right) / 2, u, right - left))
                    if w.junction < 0:  # the sign for a crossing ahead
                        for back in (11, 21):
                            at = s - sign * back
                            c = street.line.interpolate(at)
                            if 6 < at < street.line.length - 6 and all(math.dist((c.x, c.y), o.middle) > 12 for o in self.walks):
                                out += [("diamond", c.x + r[0] * o, c.y + r[1] * o, u, 0) for o in (left + wide * (k + 0.5) for k in range(lanes))]
                    c = street.line.interpolate(s - sign * 6)
                    if 4 < s - sign * 6 < street.line.length - 4 and lanes_of(street)[0] > 1:
                        for k in range(lanes):
                            o = left + wide * (k + 0.5) - (0.2 if not street.oneway else 0)
                            out.append(("left" if k == 0 else "right" if k == lanes - 1 else "on", c.x + r[0] * o, c.y + r[1] * o, u, 0))
        for street, red, _ in self.zones:  # where one drives into a red part
            lanes, wide = lanes_of(street)
            for a, b in red:
                for sign in (1, -1):
                    for what, back, size in (("어린이/보호구역", 7, 2.2), ("30", 16, 1.5)):
                        s = a + back if sign > 0 else b - back
                        c, d = street.line.interpolate(s), heading(street.line, s)
                        if not a < s < b or any(w.street is street and abs(w.s - s) < w.half + 5 for w in self.walks) or any(math.dist((c.x, c.y), m[1:3]) < 5 for m in out):
                            continue
                        u = d[0] * sign, d[1] * sign
                        out += [(what, c.x + u[1] * o, c.y - u[0] * o, u, min(size, wide - 0.6)) for o in (0.1 + wide * (k + 0.5) for k in range(lanes))]
        out = [m for m in out if all(dip.way.distance(Point(m[1:3])) > dip.half + 1 for dip in self.place.dips)]
        return out

    def _lines(self) -> list[tuple]:
        """Lines on the streets: colour, width, dash, gap (0 for a whole line), points. The avenues bring their own."""
        out = [line for b in self.avenues for line in b.lines]
        for street, red, _ in self.zones:  # the coat lies below everything else
            gone = unary_union([LineString([w.a, w.b]).buffer(w.half + 0.35, cap_style="flat") for w in self.walks if w.street is street])
            out += [("red", street.width - 1.1, 0, 0, list(part.coords)) for a, b in red for part in lines_of(substring(street.line, a, b).difference(gone)) if part.length > 1.5]
        kerbs = unary_union([g.boundary for g in polygons(self.tar)]).buffer(0.75)
        zebras = unary_union([LineString([w.a, w.b]).buffer(w.half + 1.9, cap_style="flat") for w in self.walks])
        dug = []  # the way down to the underpass has walls of its own
        for a, b in zip(self.dips[::2], self.dips[1::2]):
            u = (b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b)
            dug.append(LineString([(a[0] - u[0] * 37, a[1] - u[1] * 37), (b[0] + u[0] * 37, b[1] + u[1] * 37)]).buffer(self.place.underpass_half + 0.5, cap_style="flat"))
        dug += [dip.way.buffer(dip.half + 0.5, cap_style="flat") for dip in self.place.dips]
        never = unary_union([zebras, *dug, self.above])
        for middle in self.middles:
            out += [("yellow", 0.13, 0, 0, list(aside(part, side).coords)) for part in lines_of(middle.intersection(self.yard).difference(zebras)) if part.length > 4 for side in (-0.17, 0.17)]
        here = [s for s in self.streets if s.level == 0 and s.kind != "service" and s.line.intersects(self.yard)]
        for street in here:
            if street.avenue or street.kind == "living_street" or street.width < 5.5:
                continue
            half, (lanes, wide), fast = street.half, lanes_of(street), street.kind in FAST
            meets, beside = [], []
            for t in here:
                if t is street or t.line.distance(street.line) > t.half + half:
                    continue
                p = t.line.interpolate(t.line.project(street.line.interpolate(street.line.project(t.line.centroid))))
                u, v = heading(street.line, street.line.project(p)), heading(t.line, t.line.project(p))
                (beside if abs(u[0] * v[1] - u[1] * v[0]) < 0.34 else meets).append(t)
            crossed = unary_union([never, *(t.line.buffer(t.half) for t in meets)])

            def paint(colour: str, thick: float, off: float, on: float = 0, gap: float = 0, edge: bool = False, only=None, least: float = 4) -> None:
                line = aside(street.line, off).intersection(self.yard)
                own = 0.25 if edge else half - abs(off)
                line = line.difference(unary_union([crossed, *(t.line.buffer(t.half - own, cap_style="flat") for t in beside if t.half > own)]))
                line = line.intersection(kerbs) if edge else line
                if only is not None:
                    region, inside = only
                    line = line.intersection(region) if inside else line.difference(region)
                out.extend((colour, thick, on, gap, list(part.coords)) for part in lines_of(line) if part.length > least)

            on, gap = (5, 8) if fast else (3, 5)
            if street.oneway:
                for k in range(1, lanes):
                    paint("white", 0.14, -half + 0.5 + wide * k, on, gap)
                paint("white" if fast else "yellow", 0.13, half - 0.62, edge=True)
                paint("yellow", 0.13, -half + 0.62, edge=True)
                continue
            if lanes > 1:
                paint("yellow", 0.13, 0.14)
                paint("yellow", 0.13, -0.14)
            elif street.width > 6.6:
                paint("yellow", 0.14, 0.0)
            for side in (1, -1):
                before = unary_union([substring(street.line, *sorted((max(0.0, s - sign * 24), s))).buffer(half, cap_style="flat") for w, s, sign in self.waits if w is street and sign == side])
                for k in range(1, lanes):  # whole just before a stop line
                    paint("white", 0.14, side * (0.1 + wide * k), on, gap, only=(before, False))
                    paint("white", 0.14, side * (0.1 + wide * k), only=(before, True))
                if street.width > 7:
                    paint("yellow", 0.13, side * (half - 0.62), *((3, 3) if street.kind in ("residential", "unclassified") else (0, 0)), edge=True)
        return out

    def _guides(self) -> list[LineString]:
        """Where the yellow blocks for the blind lie: in the middle of the wider pavements, along the kerb."""
        boxes = [LineString([(x - ux * 4, y - uy * 4), (x + ux * 9, y + uy * 9)]).buffer(EXIT / 2 + 0.5, cap_style="flat") for x, y, ux, uy in self.exits.values()]
        boxes += [LineString([(x - ux * 6, y - uy * 6), (x + ux * 6, y + uy * 6)]).buffer(2.4, cap_style="flat") for x, y, ux, uy, _ in self.shelters]
        never = unary_union([self.solid.buffer(0.7), self.fast.buffer(3), self.above.buffer(2), *boxes])
        wide = unary_union([s.line.buffer(s.half + 3.4, cap_style="flat") for s in self.streets if s.level == 0 and s.kind in ("primary", "secondary", "tertiary")])
        return [part.simplify(0.04) for line in self.rows(2.05) for part in lines_of(line.intersection(wide).difference(never).intersection(self.yard)) if part.length > 8]

    # where cars drive

    def _drives(self) -> list[tuple]:
        """One line per lane, in the direction of travel: for buses only or not, speed, share of the traffic, points, stop lines on the way."""
        SPEED = {"trunk": 19, "primary": 11, "secondary": 11, "tertiary": 8, "residential": 6}
        out = []
        for built in self.avenues:
            plan, long = built.plan, built.line.length
            for side in (1, -1):
                go = (0.0, long) if side > 0 else (long, 0.0)
                for k in range(plan.lanes):
                    out.append((0, 12, 1.0, built.run(*go, side * (plan.inner + plan.lane * (k + 0.5)), 12)))
                if plan.bus:
                    out.append((1, 11, 0.55, built.run(*go, lambda s: swing(plan, s) + side * (plan.strip + plan.bus / 2 + 0.1), 6)))
        rest = [s for s in self.streets if s.kind in SPEED and not s.avenue and (s.level >= 0 or self._dips(s)) and s.line.distance(Point(0, 0)) < 1000]
        used: set[int] = set()
        for first in rest:
            if id(first) in used:
                continue
            used.add(id(first))
            row = [(first, True)]  # streets, and whether they run along their line
            for front in (True, False):
                while not (first.oneway and not front):
                    street, along = row[-1] if front else row[0]
                    end = street.line.coords[-1] if along == front else street.line.coords[0]
                    out_of = heading(street.line, street.line.length - 2 if along == front else 2.0)
                    out_of = out_of if along == front else (-out_of[0], -out_of[1])
                    best = None
                    for t in rest:
                        if id(t) in used or t.apart or first.apart or t.oneway != first.oneway or (t.kind == "trunk") != (first.kind == "trunk"):
                            continue
                        for way, s in ((True, 0.0), (False, t.line.length)):
                            if t.oneway and not way:
                                continue
                            q = t.line.interpolate(s)
                            into = heading(t.line, 2.0 if way else t.line.length - 2)
                            into = into if way else (-into[0], -into[1])
                            turn = into[0] * out_of[0] + into[1] * out_of[1]
                            if math.dist((q.x, q.y), end) < 5 and turn > 0.75 and (best is None or turn > best[0]):
                                best = turn, t, way
                    if best is None:
                        break
                    used.add(id(best[1]))
                    if front:
                        row.append((best[1], best[2]))
                    else:  # found from its end, it leads towards us
                        row.insert(0, (best[1], not best[2]))
            long = sum(s.line.length for s, _ in row)
            if long < 90:
                continue
            lanes = min(lanes_of(s)[0] for s, _ in row)
            share = 2.4 if first.kind == "trunk" else 0.3 if first.kind == "residential" else 1.0
            for back in (False,) if first.oneway else (False, True):
                for k in range(lanes):
                    pts: list[XY] = []
                    for street, along in row[::-1] if back else row:
                        line = street.line if along != back else LineString(street.line.coords[::-1])
                        n, wide = lanes_of(street)
                        off = -street.half + 0.5 + wide * (k + 0.5) if street.oneway else 0.1 + wide * (k + 0.5)
                        moved = list(aside(line, off).coords)
                        cut = LineString(moved)
                        if cut.length > 12 and len(row) > 1:
                            moved = list(substring(cut, 3, cut.length - 3).coords)
                        pts += moved
                    out.append((0, SPEED[first.kind], share, pts, first.deck, any(s.level < 0 for s, _ in row), any(s.level > 0 for s, _ in row)))
        done = []
        below = [LineString(p).buffer(self.place.underpass_half) for p in zip(self.dips[::2], self.dips[1::2])] + [dip.way.buffer(dip.half) for dip in self.place.dips if dip.car]
        for bus, speed, share, pts, deck, dives, climbs in ((*row, 0, False, False)[:7] for row in out):
            line = LineString(pts).simplify(0.12)
            part = ()  # from where to where it runs below or above other streets: the number of the bridge, or -1 for an underpass
            for which, area in [(-1, a) for a in below if dives] + [(k + 1, a.buffer(1.6)) for k, a in enumerate(self.bridges) if climbs]:  # the outer lanes run on the edge that the map gives a bridge
                inside = line.intersection(area)
                if inside.length > (30 if which < 0 else 60) and (not part or inside.length > part[3]):  # one bridge above another: that which carries the lane from end to end
                    along = [line.project(Point(c)) for piece in lines_of(inside) for c in (piece.coords[0], piece.coords[-1])]
                    part = which, round(min(along), 1), round(max(along), 1), inside.length
            if self.place.tile and climbs and not part and not deck:
                on = line.intersection(unary_union([s.line.buffer(s.half + 1) for s in self.streets if s.level > 0 and s.line.distance(line) < s.half + 1]))
                part = 0, *sorted(round(line.project(Point(c)), 1) for piece in lines_of(on) if piece.length > 3 for c in (piece.coords[0], piece.coords[-1]))  # from and to, for every deck
                part = part if len(part) > 2 else ()
            gates = []
            for stop in () if deck else self.stops:
                hit = line.intersection(LineString([stop.a, stop.b]))
                if hit.is_empty:
                    continue
                s = line.project(hit.centroid)
                u = heading(line, s)
                if u[0] * stop.way[0] + u[1] * stop.way[1] > 0.6:
                    gates.append((round(s, 1), stop.junction, stop.group))
            done.append((bus, speed, share, list(line.coords), sorted(gates), deck, part if part and part[0] == 0 else part[:3]))
        return done


def lanes_of(street: Street) -> tuple[int, float]:
    """Lanes in one direction and how wide each is."""
    if street.oneway:
        n = max(1, round((street.width - 1) / 3.3))
        return n, (street.width - 1) / n
    if street.avenue:
        return street.avenue.lanes, street.avenue.lane
    n = max(1, int((street.half - 0.25) / 3.0))
    return n, min(3.4, (street.half - 0.5) / n)


def number(text: str | None) -> float | None:
    try:
        return float(str(text).split(";")[0].split()[0])
    except (ValueError, IndexError):
        return None
