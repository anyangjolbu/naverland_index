"""The line and the height of every bridge, elevated road, footbridge and raised railway of the city, worked out at once: levels.pickle in the work folder.

    pip install clarabel
    python scripts/build_region.py levels work tiles        tiles: any built tiles with the ground as it is now, about ten minutes

The map says which way runs on a bridge, not how high. What it does say is what crosses what, what joins what and where a deck meets the street. So every
deck is a string pulled tight, with the stiffness of a road: it is held where it meets a street, it clears what runs below it, it climbs no steeper than such
a way does, and a ramp lies in one surface with the road it leaves for as long as the two touch. The main road decides, the ramp follows. All of it is one
problem with one solution, so the tiles, which take their part of it, agree along their borders.
"""

from __future__ import annotations

import base64
import heapq
import math
import pickle
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

import numpy as np
from scipy import sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from shapely import STRtree, contains_xy, points, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

ROAD, FOOT, RAIL = 0, 1, 2
BIG = ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link")
FAST = ("motorway", "trunk", "motorway_link", "trunk_link")
SMALL = ("secondary_link", "tertiary", "tertiary_link", "residential", "unclassified", "living_street", "service")
WALKED = ("footway", "path", "pedestrian", "cycleway", "steps")
TRACKS = ("rail", "subway", "light_rail")
WIDTH = {"motorway": 16, "trunk": 14, "primary": 14, "secondary": 12, "tertiary": 9, "residential": 7.5, "unclassified": 7, "living_street": 6, "service": 5}  # of the carriageway, 7 for the links
RANK = {k: n for n, k in enumerate(("motorway", "trunk", "primary", "secondary", "tertiary", "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link", "unclassified", "residential", "living_street", "service"))}
LEVEL = {"반포대교": 8.0, "반포대로": 8.0}  # known heights over the river
LOW = {"잠수교": (-5.9, 5.2)}  # height and half the width: close to the water, as low as the park it starts from
ROOM, TIER, OVER_RIVER = 5.8, 6.0, 9.0  # metres from a street to the deck above it, from deck to deck, from the river
WALK_ROOM = {ROAD: 3.8, FOOT: 3.2, RAIL: 4.1}  # from a path to a deck above it, by the kind of the deck
EVERY = 10.0  # metres from one point to the next
STEEP = {ROAD: 0.065, FOOT: 0.13, RAIL: 0.03}  # a link may be a little steeper
STIFF = {ROAD: 45.0, FOOT: 5.0, RAIL: 70.0}  # metres over which a grade changes
LANE = 3.3
LONGEST = 450.0  # metres of an underpass that is dug; longer ones stay closed
COVER = 5.3  # metres from the floor of an underpass to the street above it
SUNK = 0.25  # metres that the ground lies below a fast road, which is a surface of its own
CLASH = 2.2  # metres between two decks that a car does not fit through
DEAR = (12.0, 150.0, 5.0, 40.0)  # what a metre costs: steeper than it should be, much steeper, less room than a lorry needs, less than a car needs


def kind_of(tags: dict) -> int | None:
    way = tags.get("highway")
    return ROAD if way in BIG + SMALL else FOOT if way in WALKED else RAIL if tags.get("railway") in TRACKS else None


def number(text) -> float | None:
    try:
        return float(str(text).split(";")[0].split()[0])
    except (ValueError, IndexError):
        return None


def layer(tags: dict) -> int:
    return max(1, int(number(tags.get("layer")) or 1))


def wide(tags: dict) -> float:
    """The carriageway in metres."""
    lanes = number(tags.get("lanes"))
    return min(20.0, number(tags.get("width")) or (lanes * LANE + 1 if lanes else WIDTH.get(tags.get("highway"), 7)))


class Way:
    """A way of the map on a bridge, or a fast road on the ground or in an underpass. at: the numbers of its points among all."""

    def __init__(self, tags: dict, line: list, nodes: list, ground: bool = False, dug: bool = False):
        self.ground, self.dug = ground, dug  # a fast road on the ground: the ground is cut and filled for it. Or one below it
        self.fast = ground and tags.get("highway") in FAST  # the other streets on the ground are those that a bridge goes on in: they climb to it gently
        self.lay = np.empty(0, dtype=bool)  # where a road on the ground is drawn and driven as a surface of its own, because the ground is a net of eight metres
        self.tags, self.kind, self.nodes, self.raw = tags, kind_of(tags), nodes, np.array(line, dtype=float)
        self.name, self.layer, self.steps = tags.get("name", ""), min(-1, int(number(tags.get("layer")) or -1)) if dug else 0 if ground else layer(tags), tags.get("highway") == "steps"
        self.link = tags.get("highway", "").endswith("_link")
        self.rank = RANK.get(tags.get("highway"), 20)
        if self.kind == ROAD:
            self.half, self.lanes = wide(tags) / 2 + 0.7, max(1, round((wide(tags) - 1) / LANE))
        else:
            self.half, self.lanes = 2.5 if self.kind == RAIL else 1.5 if tags["highway"] != "cycleway" else 2.0, 0
        if self.name in LOW:
            self.half, self.lanes = LOW[self.name][1], 2
        self.oneway = tags.get("oneway") == "yes" or tags.get("highway") == "motorway" or tags.get("junction") == "roundabout"
        self.at: np.ndarray = np.empty(0, dtype=int)


# ── what the map has ────────────────────────────────────────────────────────


def gather(work: Path, codes) -> tuple[list[Way], list[tuple], object, set, list[tuple]]:
    """The ways on bridges, those on the ground (tags, line, nodes), the river, the nodes where a tunnel ends and the short underpasses of the fast roads."""
    seen, ups, ground, river, mouths, dug = set(), [], [], [], set(), []
    for code in codes:
        found = pickle.loads((work / f"{code}.pickle").read_bytes())
        for tags, line, nodes in found["lines"]:
            kind = kind_of(tags)
            if kind is None or len(nodes) != len(line) or len(line) < 2 or (key := (nodes[0], nodes[1], nodes[-1], len(nodes))) in seen:
                continue
            seen.add(key)
            if tags.get("tunnel") not in (None, "no", "building_passage"):
                if tags.get("highway") in FAST:
                    dug.append((tags, np.array(line, dtype=float), nodes))
                elif kind == ROAD:
                    mouths |= {nodes[0], nodes[-1]}
            elif tags.get("bridge") not in (None, "no"):
                ups.append(Way(tags, line, nodes))
            else:
                ground.append((tags, np.array(line, dtype=float), nodes))
        for _, tags, polygons in found["areas"]:
            if tags.get("name") == "한강" and tags.get("natural") == "water":
                river += [Polygon(outer, holes).buffer(0) for outer, holes in polygons]
        del found
    boss = {n: n for *_, nodes in dug for n in (nodes[0], nodes[-1])}  # those that go on in each other are one underpass

    def top(n):
        while boss[n] != n:
            n = boss[n]
        return n

    for *_, nodes in dug:
        boss[top(nodes[0])] = top(nodes[-1])
    long = defaultdict(float)
    for _, line, nodes in dug:
        long[top(nodes[0])] += LineString(line).length
    mouths |= {n for *_, nodes in dug if long[top(nodes[0])] > LONGEST for n in (nodes[0], nodes[-1])}
    dug = [d for d in dug if long[top(d[2][0])] <= LONGEST]
    on = {n for w in ups if w.kind == FOOT for n in w.nodes}
    stairs = [g for g in ground if g[0].get("highway") == "steps" and not on.isdisjoint((g[2][0], g[2][-1])) and LineString(g[1]).length < 60]  # they belong to the footbridge
    mine = {id(g[2]) for g in stairs}
    return ups + [Way(t, p, n) for t, p, n in stairs], [g for g in ground if id(g[2]) not in mine], unary_union(river), mouths, dug


# ── the lines ───────────────────────────────────────────────────────────────


def curve(p: np.ndarray, before: np.ndarray | None, after: np.ndarray | None) -> list[np.ndarray]:
    """The points between each two of a line on a smooth curve through all of them, about EVERY metres apart."""
    far = lambda a, b: max(math.dist(a, b), 1e-6) ** 0.5
    q = [before if before is not None else 2 * p[0] - p[1], *p, after if after is not None else 2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        t0, t1, t2 = far(a, b), far(b, c), far(c, d)
        m = (c - b) + t1 * ((b - a) / t0 - (c - a) / (t0 + t1))
        n = (c - b) + t1 * ((d - c) / t2 - (d - b) / (t1 + t2))
        t = np.linspace(0, 1, max(1, math.ceil(math.dist(b, c) / EVERY)) + 1)[1:-1, None]
        out.append((2 * t**3 - 3 * t**2 + 1) * b + (t**3 - 2 * t**2 + t) * m + (3 * t**2 - 2 * t**3) * c + (t**3 - t**2) * n)
    return out


def onward(p: np.ndarray, k: int) -> np.ndarray:
    """The way out along a line from its end k (0 or -1), as a unit vector."""
    q = p if k == 0 else p[::-1]
    far = np.hypot(*(q - q[0]).T)
    d = q[min(len(q) - 1, int(np.argmax(far > 6)) or len(q) - 1)] - q[0]
    return d / max(np.hypot(*d), 1e-9)


def joints(ups: list[Way], ground: list[tuple]) -> dict:
    """For each end of a way what goes straight on there: (its line from the node on, the number of the way on a bridge or None)."""
    ends = defaultdict(list)
    for n, w in enumerate(ups):
        for i, node in enumerate(w.nodes):
            if i < len(w.raw) - 1:
                ends[node].append((w.kind, w.rank, w.raw[i:], n))
            if i:
                ends[node].append((w.kind, w.rank, w.raw[i::-1], n))
    wanted = {w.nodes[k] for w in ups for k in (0, -1)}
    for tags, p, nodes in ground:
        for i, node in enumerate(nodes):
            if node in wanted:
                kind, rank = kind_of(tags), RANK.get(tags.get("highway"), 20)
                if i < len(p) - 1:
                    ends[node].append((kind, rank, p[i:], None))
                if i:
                    ends[node].append((kind, rank, p[i::-1], None))
    out = {}
    for n, w in enumerate(ups):
        for k in (0, -1):
            mine = onward(w.raw, k)
            best = min((((1 + mine @ onward(p, 0)) + 0.02 * abs(rank - w.rank), m, a) for a, (kind, rank, p, m) in enumerate(ends[w.nodes[k]]) if kind == w.kind and m != n), default=None, key=lambda b: b[0])
            if best and best[0] < 0.4:
                out[n, k] = ends[w.nodes[k]][best[2]][2], best[1]
    return out


def laid(ups: list[Way], ground: list[tuple]) -> np.ndarray:
    """Numbers the points of all ways, those at a node of the map only once, and rounds the corners. Gives where they lie."""
    on = joints(ups, ground)
    number_of, spots = {}, []
    for n, w in enumerate(ups):
        next_to = [on[n, k][0][1] if (n, k) in on else None for k in (0, -1)]
        between, at = curve(w.raw, *next_to) if w.kind != FOOT and not w.ground else [w.raw[i] + (w.raw[i + 1] - w.raw[i]) * np.linspace(0, 1, max(1, math.ceil(math.dist(w.raw[i], w.raw[i + 1]) / EVERY)) + 1)[1:-1, None] for i in range(len(w.raw) - 1)], []
        for i, node in enumerate(w.nodes):
            if node not in number_of:
                number_of[node] = len(spots)
                spots.append(w.raw[i])
            at.append(number_of[node])
            if i < len(between):
                at += range(len(spots), len(spots) + len(between[i]))
                spots += list(between[i])
        w.at = np.array([a for k, a in enumerate(at) if not k or a != at[k - 1]])
        w.marks = [number_of[node] for node in w.nodes]
    p = np.array(spots)
    # a ruler that gives a little: the map is a few decimetres off here and there
    streets = {node for _, _, nodes in ground for node in nodes}
    held = np.array([node in streets for node in number_of])
    weight = np.zeros(len(p))
    rows, cols, vals, right = [], [], [], []

    def bend(a, b, c, soft):
        d0, d1 = max(math.dist(p[a], p[b]), 0.5), max(math.dist(p[b], p[c]), 0.5)
        k, r = soft**2 / math.sqrt((d0 + d1) / 2), len(right)
        rows.extend((r, r, r))
        cols.extend((a, b, c))
        vals.extend((k / d0, -k / d0 - k / d1, k / d1))
        right.append((0.0, 0.0))

    for n, w in enumerate(ups):
        long = np.hypot(*np.diff(p[w.at], axis=0).T)
        weight[w.at[1:]] += long / 2
        weight[w.at[:-1]] += long / 2
        if w.kind == FOOT or w.ground:  # these lie as the map has them
            weight[w.at] += 1e6
            continue
        soft = 7.0 if w.link else 11.0
        for a, b, c in zip(w.at, w.at[1:], w.at[2:]):
            bend(a, b, c, soft)
        for k, near in ((0, w.at[1]), (-1, w.at[-2])):
            if (n, k) in on and (m := on[n, k][1]) is not None and (m > n or w.at[k] not in ups[m].at[[0, -1]]):
                i = int(np.flatnonzero(ups[m].at == w.at[k])[0])
                there = [a for a in (i - 1, i + 1) if 0 <= a < len(ups[m].at)]
                far = max(there, key=lambda a: (p[ups[m].at[a]] - p[w.at[k]]) @ (p[w.at[k]] - p[near]) / max(math.dist(p[ups[m].at[a]], p[w.at[k]]), 1e-9))
                bend(near, w.at[k], ups[m].at[far], soft)
    for node, a in number_of.items():
        if node in streets:
            weight[a] += 1e5
    web = sparse.csr_matrix((vals, (rows, cols)), shape=(len(right), len(p)))
    left = sparse.diags(np.maximum(weight, 1e-3)) + web.T @ web
    moved = np.stack([spsolve(left.tocsc(), np.maximum(weight, 1e-3) * p[:, k]) for k in (0, 1)], axis=1)
    step = moved - p
    far = np.hypot(*step.T)
    return p + step * np.minimum(1, 1.2 / np.maximum(far, 1e-9))[:, None]


# ── what lies beside, below and above ───────────────────────────────────────


class Path_:
    """A line that a point can be measured against."""

    def __init__(self, p: np.ndarray, ids: np.ndarray | None):
        self.p, self.ids = p, ids
        d = np.diff(p, axis=0)
        self.long = np.maximum(np.hypot(*d.T), 1e-9)
        self.d = d / self.long[:, None]

    def near(self, q: np.ndarray) -> tuple[float, int, float, np.ndarray]:
        """How far a point is off, the piece of the line it is beside, how far along that (0 to 1) and which way that goes."""
        r = q - self.p[:-1]
        t = np.clip((r * self.d).sum(axis=1), 0, self.long)
        off = np.hypot(*(r - self.d * t[:, None]).T)
        k = int(np.argmin(off))
        return float(off[k]), k, float(t[k] / self.long[k]), self.d[k]


def follow(ups, start: int, at_node: int, sign: int, ends: dict, most: float, p) -> tuple[list[int], list[int]]:
    """The points from a node on along a way and what goes on from it, with the way of each."""
    w, i = ups[start], int(np.flatnonzero(ups[start].at == at_node)[0])
    ids, of, long, n, seen = [at_node], [start], 0.0, start, {start}
    while True:
        w = ups[n]
        part = w.at[i + 1 :] if sign > 0 else w.at[:i][::-1]
        for a in part:
            long += math.dist(p[ids[-1]], p[a])
            ids.append(int(a))
            of.append(n)
            if long > most:
                return ids, of
        if len(ids) < 2:
            return ids, of
        last, u = ids[-1], p[ids[-1]] - p[ids[-2]]
        best, turn = None, 0.8
        for m, j in ends.get(last, ()):
            v = ups[m]
            if m in seen or v.kind != w.kind:
                continue
            for s in (1, -1):
                if 0 <= j + s < len(v.at):
                    d = p[v.at[j + s]] - p[last]
                    c = float(u @ d) / max(np.hypot(*u) * np.hypot(*d), 1e-9)
                    if c > turn:
                        best, turn = (m, j, s), c
        if not best:
            return ids, of
        n, i, sign = best
        seen.add(n)


def solve(ups: list[Way], ground: list[tuple], river, mouths: set, p: np.ndarray, land, say=print) -> tuple[np.ndarray, dict]:
    """The height of each point."""
    import clarabel

    count = len(p)
    soil = land(*p.T)
    ends = defaultdict(list)  # where decks have a point in common
    for n, w in enumerate(ups):
        for i, a in enumerate(w.at):
            ends[int(a)].append((n, i))
    node_at = {node: a for w in ups for node, a in zip(w.nodes, w.marks)}
    paved = {id(w.nodes) for w in ups if w.ground}
    roads = [(t, LineString(q), nodes, wide(t) / 2, RANK.get(t.get("highway"), 20)) for t, q, nodes in ground if kind_of(t) == ROAD and id(nodes) not in paved]
    tracks = [(t, LineString(q), nodes, 2.5, 0) for t, q, nodes in ground if kind_of(t) == RAIL]
    walks = [(t, LineString(q), nodes, 1.5, 30) for t, q, nodes in ground if kind_of(t) == FOOT and t.get("highway") != "steps" and t.get("footway") not in ("sidewalk", "crossing")]
    beside = defaultdict(list)
    for group in (roads, tracks, walks):
        for g in group:
            for node in g[2]:
                if node in node_at:
                    beside[node_at[node]].append(g)
    of = [[] for _ in range(count)]
    for n, w in enumerate(ups):
        for a in w.at:
            of[a].append(n)

    # where a deck is held: at a street, and where the map ends
    held: dict[int, float] = {}
    straight = joints(ups, ground)
    through = lambda a, n, k: (n, k) in straight and straight[n, k][1] is not None or any(m != n and not ups[m].ground and ups[m].kind == ups[n].kind and 0 < i < len(ups[m].at) - 1 for m, i in ends[a])
    loose = []  # streets that begin on a deck without a word of the map
    for n, w in enumerate(ups):
        for k, a, node in ((0, int(w.at[0]), w.nodes[0]), (-1, int(w.at[-1]), w.nodes[-1])):
            if w.dug:
                continue
            if w.ground:  # where it runs into a street
                if any(g[0].get("highway") != "service" for g in beside[a] if kind_of(g[0]) == ROAD) and not through(a, n, k):
                    held[a] = soil[a] + 0.05
                continue
            meets = [g for g in beside[a] if kind_of(g[0]) == w.kind] or (w.steps and [None])
            if meets and not w.steps and through(a, n, k):
                loose.append(a)
                continue
            if meets and not (w.steps and any(not ups[m].steps for m, _ in ends[a])):
                held[a] = soil[a] + 0.05
            elif w.kind == ROAD and len(ends[a]) == 1 and node not in mouths and not beside[a]:
                held[a] = soil[a] + 0.05
    say(f"{len(ups)} ways, {count} points, {len(held)} held, {len(set(loose))} streets that begin in the middle of a deck")

    on_street = {}  # (point next to an end, the end): how the street that goes on there climbs
    for (n, k), (line, m) in straight.items():
        a, near = int(ups[n].at[k]), int(ups[n].at[1 if k == 0 else -2])
        if m is None and not ups[n].ground and a in held and not ups[n].steps:
            far = np.hypot(*(line - line[0]).T)
            i = min(len(line) - 1, max(1, int(np.searchsorted(far, 14))))
            q = line[0] + (line[i] - line[0]) * min(1, 14 / max(far[i], 1e-9))
            on_street[near, a] = float(np.clip((land(q[:1], q[1:])[0] - soil[a]) / max(math.dist(q, line[0]), 1), -0.08, 0.08))

    # one surface: from a node on, for as long as two that part there touch
    same, one = [], defaultdict(set)  # (point, two points of the other and how far between them), and which ways are one at a point
    level = {}  # points in one surface with a street
    for a, met in ends.items():
        rows = []
        for n, i in met:
            w = ups[n]
            if w.kind == RAIL or w.steps:
                continue
            rows += [(w.rank, -w.half, n, s) for s in (1, -1) if 0 <= i + s < len(w.at)]
        if len(rows) < 2 and not beside[a]:
            continue
        rows.sort()
        paths = [(follow(ups, n, a, s, ends, 320, p), n) for _, _, n, s in rows]
        for x in range(1, len(paths)):
            (ids, whose), n = paths[x]
            for y in range(x):
                (lead, theirs), m = paths[y]
                if len(lead) < 2 or len(ids) < 2 or ids[1] == lead[1] or ups[n].kind != ups[m].kind:
                    continue
                u, v = p[ids[1]] - p[a], p[lead[1]] - p[a]
                if u @ v < 0.4 * np.hypot(*u) * np.hypot(*v):
                    continue
                line = Path_(p[lead], np.array(lead))
                done = False
                for q, w in zip(ids[1:], whose[1:]):
                    off, k, t, _ = line.near(p[q])
                    if off > ups[w].half + ups[theirs[k + 1]].half - 0.4 or q in lead or k == len(lead) - 2 and t == 1:
                        break
                    same.append((q, lead[k], lead[k + 1], t, off, w, theirs[k + 1]))
                    one[q] |= {theirs[k + 1]}
                    one[lead[k]].add(w)
                    one[lead[k + 1]].add(w)
                    done = True
                if done:
                    break
        for (ids, whose), n in paths if a in held or beside[a] else ():
            for g in beside[a]:
                if kind_of(g[0]) != ups[n].kind or a not in held:
                    continue
                for q, w in zip(ids[1:], whose[1:]):
                    spot = points(p[q])
                    off = g[1].distance(spot)
                    s = g[1].project(spot)
                    if off > ups[w].half + g[3] - 0.4 or not 0.5 < s < g[1].length - 0.5:
                        break
                    level[q] = soil[q] + 0.05

    # what it has to clear
    need, lid = np.full(count, -99.0), np.full(count, 999.0)
    floor = np.full(count, -99.0)
    inner = river.buffer(-12)
    prepare(inner)
    wet = contains_xy(inner, *p.T)
    known = {}
    trees = [(STRtree([g[1] for g in group]) if group else None, group) for group in (roads, tracks, walks)]
    decks = STRtree([LineString(p[w.at]) for w in ups])
    lines = [LineString(p[w.at]) for w in ups]
    over, beside_each, flats = {}, defaultdict(list), []
    landing = [p[[a for a in w.at[[0, -1]] if any(ups[m].ground and not ups[m].dug and not ups[m].fast for m, _ in ends[a])]] for w in ups]  # where a bridge comes down to a street
    lands = lambda n, q: len(landing[n]) and np.hypot(*(landing[n] - q).T).min() < 90
    for n, w in enumerate(ups):
        q = p[w.at]
        way = np.gradient(q, axis=0) if len(q) > 1 else np.ones((1, 2))
        way /= np.maximum(np.hypot(*way.T), 1e-9)[:, None]
        if w.kind != RAIL and not w.steps and not w.ground:
            np.maximum.at(floor, w.at, _footing(q, way, w.half, land) + 0.05)
        if w.steps:
            continue
        if w.ground:
            wet[w.at] = False
        if w.name in LOW:
            np.maximum.at(need, w.at[wet[w.at]], LOW[w.name][0])
            known.update({int(a): LOW[w.name][0] for a in w.at[wet[w.at]]})
        elif w.name in LEVEL:
            low = [int(a) for a in w.at if wet[a] or any(int(e) in held and abs(soil[e] - LEVEL[w.name]) < 2 and math.dist(p[e], p[a]) < 260 for e in w.at[[0, -1]])]
            known.update({a: LEVEL[w.name] for a in low})
        else:
            np.maximum.at(need, w.at[wet[w.at]], OVER_RIVER)
        spot = points(q)
        for group in trees[:2] if w.dug else ():  # an underpass: what runs over it
            if group[0] is None:
                continue
            for a, b in group[0].query(spot, predicate="dwithin", distance=w.half + 8).T:
                g = group[1][b]
                s = g[1].project(spot[a])
                if g[1].distance(spot[a]) > w.half + g[3] or not 0 < s < g[1].length:
                    continue
                f, foot, e = (g[1].interpolate(min(g[1].length, max(0, t))) for t in (s - 2, s, s + 2))
                v = np.array([e.x - f.x, e.y - f.y])
                if abs(v @ way[a]) < 0.87 * np.hypot(*v):
                    lid[w.at[a]] = min(lid[w.at[a]], float(land(np.array([foot.x]), np.array([foot.y]))[0]) - COVER)
        for group, room in () if w.ground else zip(trees, (ROOM, ROOM + (0.6 if w.kind == ROAD else 0), WALK_ROOM[w.kind])):
            if group[0] is None:
                continue
            for a, b in group[0].query(spot, predicate="dwithin", distance=w.half + 6).T:
                g = group[1][b]
                k = int(w.at[a])
                if k in known:
                    continue
                off = g[1].distance(spot[a])
                if off > w.half + g[3] - 1 or k in level or k in held:
                    continue
                if any(math.dist(p[node_at[node]], q[a]) < 70 for node in g[2] if node in node_at and n in of[node_at[node]]):
                    continue
                s = g[1].project(spot[a])
                f, e = g[1].interpolate(max(0, s - 2)), g[1].interpolate(min(g[1].length, s + 2))
                v = np.array([e.x - f.x, e.y - f.y])
                if abs(v @ way[a]) > 0.87 * np.hypot(*v) and (off > w.half + g[3] - 3 or lands(n, q[a])):
                    continue  # side by side, and the map is not that exact
                foot = g[1].interpolate(s)
                need[k] = max(need[k], float(land(np.array([foot.x]), np.array([foot.y]))[0]) + room)
        for a, m in decks.query(spot, predicate="dwithin", distance=w.half + 12).T:
            v, k = ups[m], int(w.at[a])
            if m == n or v.steps or m in one[k] or k in v.at:
                continue
            off = lines[m].distance(spot[a])
            lap = w.half + v.half - off
            halves = w.ground and v.ground and w.layer == v.layer and w.rank == v.rank and w.name and w.name == v.name and not w.dug
            if lap < (-1.5 if halves else 0.2):
                continue
            i, t, u = _along(p[v.at], q[a])
            if (w.ground or v.ground) and (i == 0 and t == 0 or i == len(v.at) - 2 and t == 1):
                continue  # it lies beyond the end
            cross = abs(u @ way[a]) < 0.87
            if halves and u @ way[a] < -0.87:  # the other half of the same street lies beside it, not above or below
                flats.append((k, int(v.at[i]), int(v.at[i + 1]), t, 0.0, True))
            if lap < 0.2:
                continue
            if any(math.dist(p[c], q[a]) < 70 for c in (v.at[0], v.at[-1], w.at[0], w.at[-1]) if c in v.at and c in w.at) and not cross:
                continue
            if not cross:
                beside_each[n].append((off, lap, m, k, u @ way[a]))
            if w.ground and v.ground and cross and w.layer == v.layer:
                if lap > 0.5 and not w.dug:
                    flats.append((k, int(v.at[i]), int(v.at[i + 1]), t, 0.0, True))  # a crossing on the ground is one surface
                continue
            if not cross and lap < 3.2 and (w.kind == RAIL) != (v.kind == RAIL):
                continue  # tracks between the two halves of a bridge
            if not cross and w.ground != v.ground and (lands(n, q[a]) or lands(m, q[a])):
                continue  # the other half of a bridge that comes down
            if cross or lap > 2.4 or w.layer != v.layer:
                over[k, m] = (n, int(v.at[i]), int(v.at[i + 1]), t, cross, lap)

    # two that lie side by side share the room between them
    for n, w in enumerate(ups):
        if w.kind != ROAD or w.name in LOW:
            continue
        rows = [r for r in beside_each[n] if ups[r[2]].kind == ROAD and ups[r[2]].name not in LOW and (ups[r[2]].layer == w.layer or r[1] < 2.4)]
        if len(rows) < 3:
            continue
        slim = []
        for off, lap, m, _, face in rows:  # against the traffic there is a wall between them, with it none
            v = ups[m]
            slim.append(off * w.full / (w.full + v.full) + (-0.12 if face < 0 else 0.1))
        some = float(np.percentile(slim, 15))
        w.half = max(min(w.half, some), min(w.full, 0.72 * w.full), 2.4)
    for w in ups:
        if w.kind == ROAD:
            w.lanes = max(1, min(w.lanes, int((2 * w.half - 1.0) / 3.05)))

    # what no road can climb to from where it is held is not asked for: it would only make a cliff
    can = {a: h for a, h in held.items()}
    queue = [(h, a) for a, h in can.items()]
    heapq.heapify(queue)
    roads_of = defaultdict(list)
    for w in ups:
        for a, b in zip(w.at, w.at[1:]):
            rise = math.dist(p[a], p[b]) * _grade(w) * (1.1 if w.steps else 1.6)
            roads_of[int(a)].append((int(b), rise))
            roads_of[int(b)].append((int(a), rise))
    while queue:
        h, a = heapq.heappop(queue)
        if h > can.get(a, 1e9):
            continue
        for b, rise in roads_of[a]:
            if h + rise < can.get(b, 1e9):
                can[b] = h + rise
                heapq.heappush(queue, (h + rise, b))
    most = np.array([can.get(a, 1e9) for a in range(count)])
    need = np.where(need > most + 1.5, -99.0, np.minimum(need, most))

    same = [(q, i, j, t) for q, i, j, t, off, w, v in same if off <= ups[w].half + ups[v].half]  # those that still touch
    order = {}
    z = None
    for turn in range(3):
        above = list(flats)  # (upper point, two points of the lower, how far between, how much)
        for (k, m), (n, i, j, t, cross, lap) in over.items():
            w, v = ups[n], ups[m]
            pair = (min(n, m), max(n, m))
            if w.layer != v.layer:
                up = w.layer > v.layer
            elif z is None:
                continue
            else:
                order.setdefault(pair, (z[k] >= z[i]) == (n == pair[0]))
                up = order[pair] == (n == pair[0])
            if not cross and lap - (w.full + v.full - w.half - v.half) < 0.3:
                continue  # made narrower, they pass each other
            if not cross and w.layer == v.layer:
                if up and turn:
                    above.append((k, i, j, t, 0.0, True))
                continue
            room = COVER if v.dug or w.dug else TIER if ROAD in (w.kind, v.kind) or RAIL in (w.kind, v.kind) else 3.4
            if (v if up else w).kind == FOOT:
                room = WALK_ROOM[(w if up else v).kind] + 0.6
            above.append((k, i, j, t, room if up else -room, False))
        z = _balance(ups, p, soil, held | level, known, need, lid, floor, same, above, ends, on_street, clarabel)
        say(f"round {turn + 1}: {len(above)} crossings of decks, heights {z.min():.1f} to {z.max():.1f}")
    return z, {"held": held, "level": level, "same": same, "above": above, "need": need, "floor": floor, "soil": soil, "loose": loose}


def _along(line: np.ndarray, q: np.ndarray) -> tuple[int, float, np.ndarray]:
    _, k, t, u = Path_(line, None).near(q)
    return k, t, u


def _footing(xy: np.ndarray, way: np.ndarray, half: float, land) -> np.ndarray:
    """The ground that a deck must not sink into, at its points: the highest between it and the halfway to the next, from edge to edge. At the ends only
    that in the middle, where the road goes on."""
    side = np.stack([way[:, 1], -way[:, 0]], axis=1) * half
    out = land(*xy.T)
    if len(xy) > 2:
        mid, across = (xy[1:] + xy[:-1]) / 2, (side[1:] + side[:-1]) / 2
        between = np.max([land(*(mid + across * k).T) for k in (-0.9, 0, 0.9)], axis=0)
        here = np.max([land(*(xy + side * k).T) for k in (-0.9, 0.9)], axis=0)
        out[1:-1] = np.max([out[1:-1], here[1:-1], between[:-1], between[1:]], axis=0)
    return out


def _grade(w: Way) -> float:
    return 0.6 if w.steps else STEEP[w.kind] * (1.0 if w.kind != ROAD else 0.65 if w.rank < 2 else 1.25 if w.link or w.rank > 9 else 1)


def _balance(ups, p, soil, held, known, need, lid, floor, same, above, ends, on_street, clarabel) -> np.ndarray:
    """The tight strings. Least bending and least length, and what may not be is dear."""
    count = len(p)
    P_rows, P_cols, P_vals = [], [], []  # rows whose squares are added up

    def square(cols, vals):
        r = square.n
        P_rows.extend([r] * len(cols))
        P_cols.extend(cols)
        P_vals.extend(vals)
        square.n += 1

    square.n = 0
    goal = []
    edges, limits = [], []
    for w in ups:
        q = p[w.at]
        d = np.maximum(np.hypot(*np.diff(q, axis=0).T), 0.3)
        if w.ground and not w.dug:
            near = np.sqrt(np.r_[d, 0] + np.r_[0, d]) * (0.02 if w.fast else 0.04)
            for a, k in zip(w.at, near):
                square((a,), (k,))
                goal.append(k * (soil[a] + 0.05))
        grade = _grade(w)
        stiff = 1.5 if w.steps else STIFF[w.kind] * (0.5 if w.link else 1)
        for a, b, s in zip(w.at, w.at[1:], d):
            square((a, b), (1 / math.sqrt(s), -1 / math.sqrt(s)))
            goal.append(0)
            edges.append((a, b))
            limits.append((s * grade, s * grade * (1.1 if w.steps else 1.6)))
        for a, b, c, s, t in zip(w.at, w.at[1:], w.at[2:], d, d[1:]):
            k = stiff / math.sqrt((s + t) / 2)
            square((a, b, c), (k / s, -k / s - k / t, k / t))
            goal.append(0)
    seen = set()
    for a, met in ends.items():  # and across a node, from one way to the next
        arms = [(n, int(ups[n].at[i + s])) for n, i in met for s in (1, -1) if 0 <= i + s < len(ups[n].at) and not ups[n].steps]
        for x, (n, b) in enumerate(arms):
            for m, c in arms[x + 1 :]:
                if n == m or ups[n].kind != ups[m].kind or (b, a, c) in seen:
                    continue
                u, v = p[a] - p[b], p[c] - p[a]
                s, t = max(np.hypot(*u), 0.3), max(np.hypot(*v), 0.3)
                if u @ v > 0.8 * s * t:
                    k = STIFF[ups[n].kind] * 0.7 / math.sqrt((s + t) / 2)
                    square((b, a, c), (k / s, -k / s - k / t, k / t))
                    goal.append(0)
                    seen |= {(b, a, c), (c, a, b)}
    for (b, a), rise in on_street.items():  # and into the street, which has a slope of its own
        s = max(math.dist(p[a], p[b]), 0.3)
        square((b, a), (6.0 / s, -6.0 / s))
        goal.append(-6.0 * rise)
    for a, h in known.items():
        if a not in held:
            square((a,), (12.0,))
            goal.append(12.0 * h)
    for a in range(count):
        square((a,), (0.003,))
        goal.append(0.003 * (max(need[a], floor[a], -20) + 1))
    # below: rows A x + s = b with s in a cone
    A_rows, A_cols, A_vals, b = [], [], [], []

    def row(cols, vals, value):
        r = len(b)
        A_rows.extend([r] * len(cols))
        A_cols.extend(cols)
        A_vals.extend(vals)
        b.append(value)

    for a, h in held.items():
        row((a,), (1.0,), h)
    taken = set(held)
    for q, i, j, t in same:
        if q not in taken and q not in (i, j):
            row((q, i, j), (1.0, -(1 - t), -t), 0.0)
            taken.add(q)
    equal = len(b)
    extra, price = count, []

    def slack(cost):
        nonlocal extra
        price.append(cost)
        extra += 1
        return extra - 1

    def clear(cols, vals, room):
        """So much room above something: what a lorry needs is wanted, what a car needs is a must."""
        e, f = slack(DEAR[2]), slack(DEAR[3])
        row((*cols, e, f), (*vals, -1.0, -1.0), -room)
        row((e,), (-1.0,), 0.0)
        row((e,), (1.0,), 2.4)
        row((f,), (-1.0,), 0.0)

    for (a, c), (most, last) in zip(edges, limits):  # a little steeper is dear, much steeper is out of the question
        e, f = slack(DEAR[0]), slack(DEAR[1])
        row((a, c, e, f), (1.0, -1.0, -1.0, -1.0), most)
        row((c, a, e, f), (1.0, -1.0, -1.0, -1.0), most)
        row((e,), (-1.0,), 0.0)
        row((e,), (1.0,), last - most)
        row((f,), (-1.0,), 0.0)
    for a in range(count):
        if a in held:
            continue
        if floor[a] > -90:
            e = slack(6.0)
            row((a, e), (-1.0, -1.0), -floor[a])
            row((e,), (-1.0,), 0.0)
        if need[a] > -90 and need[a] > floor[a]:
            clear((a,), (-1.0,), need[a])
        if lid[a] < 990:
            clear((a,), (1.0,), -lid[a])
    for k, i, j, t, room, flat in above:
        if flat:
            e = slack(4.0)
            row((k, i, j, e), (1.0, -(1 - t), -t, -1.0), 0.0)
            row((k, i, j, e), (-1.0, 1 - t, t, -1.0), 0.0)
        elif room > 0:
            clear((k, i, j), (-1.0, 1 - t, t), room)
        else:
            clear((k, i, j), (1.0, -(1 - t), -t), -room)
        if flat:
            row((e,), (-1.0,), 0.0)
    J = sparse.csr_matrix((P_vals, (P_rows, P_cols)), shape=(square.n, extra))
    goal = np.array(goal, dtype=float)
    P = sparse.triu(J.T @ J + sparse.diags(np.r_[np.zeros(count), np.full(extra - count, 1e-6)])).tocsc()
    c = np.r_[np.zeros(count), price] - J.T @ goal
    A = sparse.csc_matrix((A_vals, (A_rows, A_cols)), shape=(len(b), extra))
    settings = clarabel.DefaultSettings()
    settings.verbose = False
    settings.max_iter = 120
    found = clarabel.DefaultSolver(P, c, A, np.array(b, dtype=float), [clarabel.ZeroConeT(equal), clarabel.NonnegativeConeT(len(b) - equal)], settings).solve()
    if "Solved" not in str(found.status):
        print("the heights are not settled:", found.status)
    return np.array(found.x)[:count]


# ── all of it ───────────────────────────────────────────────────────────────


def terrain(tiles: Path, step: float = 800.0):
    """land(x, y): the ground as the tiles have it written down, each asked for what lies nearest to it."""
    import json

    from tour_pieces import Ground, load

    names = [tuple(map(int, f.name.split(".")[0].split("_"))) for f in tiles.glob("*_*.json.br")]
    where, kept = np.array(names, dtype=float) * step, {}

    def ground(k: int):
        if k not in kept:
            kept[k] = Ground({"ground": (model := load(tiles, "{}_{}".format(*names[k]))).get("was", [model["ground"]])[0]})
        return kept[k]

    tree = cKDTree(where)

    def land(x, y):
        x, y = np.atleast_1d(np.asarray(x, dtype=float)), np.atleast_1d(np.asarray(y, dtype=float))
        own = tree.query(np.stack([x, y], axis=1))[1]
        out = np.zeros(len(x))
        for k in np.unique(own):
            here = own == k
            out[here] = ground(int(k)).at(x[here] - where[k][0], y[here] - where[k][1])
        return out

    land.where = where
    return land


def cut_by(ups: list[Way], p: np.ndarray, z: np.ndarray, soil: np.ndarray, floor: np.ndarray) -> list[list]:
    """How the ground is shaped for the roads, see shaped(): 1 if the ground becomes what is given here, 0 if only no higher, 2 for an underpass, over which it
    stays as it is. Then half the width, the points and the heights, and of an underpass the lanes and the name."""
    out, going = [], defaultdict(int)
    for w in ups:
        if w.kind == ROAD:
            for k in (0, -1):
                going[w.at[k]] += w.dug or not w.ground or bool(w.lay[k])
    for w in ups:
        if w.kind != ROAD:
            continue
        if w.dug:
            out.append([2, w.half, p[w.at], z[w.at], w.lanes if w.oneway else -w.lanes, w.name])
        elif w.ground:
            far = np.r_[0, np.cumsum(np.hypot(*np.diff(p[w.at], axis=0).T))]
            bare = [far[~w.lay], *([far[[k]]] for k in (0, -1) if going[w.at[k]] < 2)]  # where it is ground, and where it runs out into a street
            bare = np.concatenate([np.ravel(b) for b in bare])
            off = np.min(np.abs(far[:, None] - bare), axis=1) if len(bare) else np.full(len(far), 99.0)
            out.append([1, w.full, p[w.at], z[w.at] - SUNK * np.where(w.lay, np.clip(off / 24, 0, 1), 0)])
        else:
            deep = floor[w.at] - z[w.at] > 0.02
            deep = deep | np.r_[deep[1:], False] | np.r_[False, deep[:-1]]
            for part in np.split(np.arange(len(deep)), np.flatnonzero(np.diff(deep.astype(int))) + 1):
                if deep[part[0]] and len(part) > 1:
                    out.append([0, w.half, p[w.at[part]], z[w.at[part]]])
    return out


def rows_of(ups: list[Way], p: np.ndarray, z: np.ndarray) -> list[list]:
    """The decks: kind (3 for stairs), half the width, the points, the heights, the lanes (less than 0 with traffic both ways, 0 where none are painted), the
    name, the class of the way, half the width that the map gives it, and 1 if it lies on the ground."""
    row = lambda w, at: [3 if w.steps else w.kind, round(w.half, 2), p[at], z[at], w.lanes if w.oneway else -w.lanes, w.name, w.tags.get("highway", ""), round(w.full, 2), int(w.ground)]
    out = [row(w, w.at) for w in ups if not w.ground]
    for w in ups:
        if w.ground and not w.dug:
            for part in np.split(np.arange(len(w.at)), np.flatnonzero(np.diff(w.lay.astype(int))) + 1):
                if w.lay[part[0]] and len(part) > 1:
                    out.append(row(w, w.at[part]))
    bare = [row(w, w.at[part]) for w in ups if w.ground and not w.dug for part in np.split(np.arange(len(w.at)), np.flatnonzero(np.diff(w.lay.astype(int))) + 1) if not w.lay[part[0]] and len(part) > 1]
    return out + tapers(out, bare)


def tapers(rows: list[list], bare: list[list] = ()) -> list[list]:
    """Where a wide road on a deck goes on as one or two narrow ones it does not get narrow at once: a piece of road that gets narrower little by little
    until the outer edges of what follows are reached. bare: the streets that it may go on as, which are no decks. Such a row has half the width at each of its points in the place of the width on the map."""
    ends, out = defaultdict(list), []
    for real, (kind, half, pts, high, *_, low) in [*((True, r) for r in rows), *((False, r) for r in bare)]:
        if kind == ROAD and len(pts) > 1:
            for p, h in ((np.array(pts, dtype=float), np.array(high)), (np.array(pts[::-1], dtype=float), np.array(high[::-1]))):
                ends[tuple(np.round(p[0], 1))].append((half, p, h, np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))], low, real))
    dots = [(q, half, float(np.interp(math.dist(p[0], q), [0, max(math.dist(*p), 1e-9)], h))) for kind, half, pts, high, *_ in rows if kind == ROAD for *p, h in zip(pts, pts[1:], zip(high, high[1:])) for q in np.linspace(p[0], p[1], 2 + int(math.dist(*p) / 4))]
    tree = cKDTree([q for q, _, _ in dots]) if dots else None
    for met in ends.values():
        for wide, p, _, _, low, real in met:
            if not real:
                continue
            u = (p[0] - p[1]) / max(math.dist(p[0], p[1]), 1e-9)
            on = [w for w in met if w[1] is not p and (w[1][1] - w[1][0]) @ u > 0.88 * math.dist(w[1][0], w[1][1])]
            if not on or max(w[0] for w in on) > wide - 0.4:
                continue
            side, half, s, spine, halves, tops = np.array([u[1], -u[0]]), wide, 0.0, [], [], []
            while half > 1:
                e, was = s + 6, half
                if any(w[3][-1] < e for w in on):
                    break
                spots = [[np.array([np.interp(t, w[3], w[1][:, k]) for k in (0, 1)]) for t in (s, e)] for w in on]
                highs = [[float(np.interp(t, w[3], w[2])) for t in (s, e)] for w in on]
                a, b = (np.mean([q[k] for q in spots], axis=0) for k in (0, 1))
                off = [((q[1] - b) @ side, w[0]) for q, w in zip(spots, on)]
                goal = min(max(o + r for o, r in off), max(r - o for o, r in off))
                if half <= goal + 0.05:
                    break
                half = max(half - 0.4, goal)
                high = [float(np.mean([h[k] for h in highs])) - 0.01 for k in (0, 1)]
                about = [(dots[k], (np.array(dots[k][0]) - a) @ (b - a) / max(math.dist(a, b), 1e-9) ** 2) for k in tree.query_ball_point((a + b) / 2, was + 8)]
                if any(-0.5 < t < 1.5 and math.dist(q, a + (b - a) * t) < was + r and 0.2 < abs(h - high[0] - (high[1] - high[0]) * t) < CLASH for (q, r, h), t in about):
                    break  # those that follow part in height
                if not spine:
                    spine, halves, tops = [a], [was], [high[0]]
                spine, halves, tops, s = [*spine, b], [*halves, half], [*tops, high[1]], e
            if spine:
                out.append([ROAD, wide, np.array(spine), np.array(tops), 0, "", "", halves, int(low and all(w[4] for w in on))])
    return out


def work_out(work: Path, tiles: Path, codes, say=print) -> tuple[list[list], list[list], tuple]:
    land = terrain(tiles)
    ups, ground, river, mouths, dug = gather(work, codes)
    lo, hi = land.where.min(axis=0) - 5000, land.where.max(axis=0) + 5000
    ups = [w for w in ups if (w.raw.max(axis=0) > lo).all() and (w.raw.min(axis=0) < hi).all()]
    ups += [Way(t, q, n, True) for t, q, n in ground if t.get("highway") in FAST and (q.max(axis=0) > lo + 4500).all() and (q.min(axis=0) < hi - 4500).all()]
    ups += [Way(t, q, n, True, True) for t, q, n in dug if (q.max(axis=0) > lo + 4500).all() and (q.min(axis=0) < hi - 4500).all()]
    streets, begun = {}, defaultdict(list)
    for w in ups:
        if w.kind == ROAD and not w.ground:
            for k in (0, -1):
                begun[w.nodes[k]].append(onward(w.raw, k))
    for t, q, nodes in ground:
        if kind_of(t) == ROAD and t["highway"] not in (*FAST, "service", "living_street") and not begun.keys().isdisjoint(nodes):
            for i, node in enumerate(nodes):
                if node in begun and any(u @ onward(side, 0) < -0.85 for u in begun[node] for side in (q[i:], q[i::-1]) if len(side) > 1):
                    streets[id(nodes)] = (t, q, nodes)
    ups += [Way(t, q, n, True) for t, q, n in streets.values()]
    met = {node for t, _, nodes in ground if kind_of(t) == FOOT or kind_of(t) == ROAD and t["highway"] not in (*FAST, "service") for node in nodes}
    for w in ups:
        w.full = w.half
    p = laid(ups, ground)
    below = [(LineString(p[w.at]), w.half) for w in ups if w.dug]
    for w in ups:
        if w.ground and not w.dug:
            far = np.r_[0, np.cumsum(np.hypot(*np.diff(p[w.at], axis=0).T))]
            w.lay = np.full(len(far), w.fast and (w.link or met.isdisjoint(w.nodes)))
            if w.link:  # but not where one walks or drives across
                where = dict(zip(w.marks, w.nodes))
                for k in range(1, len(far) - 1):
                    if where.get(w.at[k]) in met:
                        w.lay &= abs(far - far[k]) > 14
            for part in np.split(np.arange(len(far)), np.flatnonzero(np.diff(w.lay.astype(int))) + 1):
                if far[part[-1]] - far[part[0]] < 30 and far[-1] > 30:
                    w.lay[part] = False
            line = LineString(p[w.at])
            for other, half in below:  # over an underpass it is always one, there the ground is cut
                if line.distance(other) < w.half + half + 14:
                    close = other.distance(points(p[w.at])) < w.half + half + 14
                    w.lay |= close | np.r_[close[1:], False] | np.r_[False, close[:-1]]
    near = STRtree([LineString(p[w.at]).buffer(30) for w in ups])
    on = {n for w in ups for n in w.nodes}
    ground = [g for g in ground if not on.isdisjoint(g[2]) or len(near.query(LineString(g[1]), predicate="intersects"))]
    say(f"{len(ground)} ways on the ground below or beside them")
    z, notes = solve(ups, ground, river, mouths, p, land, say)
    return rows_of(ups, p, z), cut_by(ups, p, z, notes["soil"], notes["floor"]), (ups, ground, p, z, notes)


# ── what a tile takes of it ─────────────────────────────────────────────────


@lru_cache(maxsize=1)
def levels(work: Path) -> tuple:
    rows, shapes = pickle.loads((work / "levels.pickle").read_bytes())
    box_of = lambda p: (*p.min(axis=0), *p.max(axis=0))
    return rows, shapes, np.array([box_of(r[2]) for r in rows]), np.array([box_of(r[2]) for r in shapes])


def near(work: Path, x: float, y: float) -> tuple[list, list]:
    """The decks that are drawn from x, y, and how the ground is shaped there, both in metres from that point."""
    rows, shapes, box, area = levels(work)
    far = lambda b: np.hypot(np.maximum(np.maximum(b[:, 0] - x, x - b[:, 2]), 0), np.maximum(np.maximum(b[:, 1] - y, y - b[:, 3]), 0))
    move = lambda r: [r[0], r[1], r[2] - (x, y), *r[3:]]
    seen = lambda r, d: d < (4500 if r[0] == RAIL or r[6] in BIG else 1300 if r[0] == ROAD else 950)
    d = far(box)
    return [move(rows[n]) for n in np.flatnonzero(d < 4500) if seen(rows[n], d[n])], [move(shapes[n]) for n in np.flatnonzero(far(area) < 1500)]


def shaped(ground: dict, shapes: list) -> dict:
    """The ground of a tile cut and filled for its roads: level from edge to edge of a fast road and a little beyond, and no higher than what a deck needs."""
    from tour_pieces import pack

    if not shapes:
        return ground
    parts, of = [], []
    for n, (_, _, p, z, *_) in enumerate(shapes):
        for k in range(len(p) - 1):
            if math.dist(p[k], p[k + 1]) > 0.05:
                parts.append((p[k], p[k + 1], z[k], z[k + 1]))
                of.append(n)
    lines, of = STRtree([LineString(q[:2]) for q in parts]), np.array(of)
    a, b, za, zb = (np.array([q[k] for q in parts]) for k in range(4))
    half, whole = np.array([shapes[n][1] for n in of]), (what := np.array([shapes[n][0] for n in of])) > 0
    side, out = ground["side"], {**ground, "units": list(ground["units"]), "heights": list(ground["heights"])}
    for ring in (0, 1):
        cell, unit = ground["sizes"][ring], ground["units"][ring]
        h = np.frombuffer(base64.b64decode(ground["heights"][ring]), dtype="<i2").astype(float) / unit
        line = (np.arange(side + 1) - side / 2) * cell
        x, y = (v.ravel() for v in np.meshgrid(line, line))
        flat, slope = cell * 1.1, 14.0 + cell / 2
        k, m = lines.query(points(x, y), predicate="dwithin", distance=float(half.max()) + flat + slope)
        d = b[m] - a[m]
        t = np.clip(((x[k] - a[m, 0]) * d[:, 0] + (y[k] - a[m, 1]) * d[:, 1]) / (d**2).sum(axis=1), 0, 1)
        off = np.hypot(x[k] - a[m, 0] - d[:, 0] * t, y[k] - a[m, 1] - d[:, 1] * t) - half[m]
        z = za[m] + (zb[m] - za[m]) * t
        dry = h[k] > -10.4
        new = h.copy()
        # a road on the ground: the nearest one counts
        on = whole[m] & dry & (off < flat + slope)
        order = np.argsort(-off[on])
        near_, own = np.full(len(h), 1e9), np.full(len(h), np.nan)
        near_[k[on][order]], own[k[on][order]] = off[on][order], np.where(what[m] == 2, np.nan, z)[on][order]
        here = (near_ < 1e8) & ~np.isnan(own)
        u = np.clip((near_[here] - flat) / slope, 0, 1)
        u = u * u * (3 - 2 * u)
        new[here] = own[here] * (1 - u) + h[here] * u
        # below a deck: no higher than its underside allows
        low = ~whole[m] & dry & (off < flat + slope)
        np.minimum.at(new, k[low], z[low] - 0.45 + np.maximum(0, off[low] - flat) * 0.6)
        low = (what[m] == 1) & dry & (off < flat)
        np.minimum.at(new, k[low], z[low] + 0.1)
        fine = 100 if abs(new).max() < 320 else 30
        changed = abs(new - h) > 0.004
        out["units"][ring], out["heights"][ring] = fine, pack(np.round(np.where(changed, new, h) * fine))
    return out


def driven(drives: list, rows: list, shapes: list = ()) -> list:
    """The lanes of a tile (rows as street_things() in build_tour.py writes them) on the decks as they are now: beside their middle, and none that is not painted there."""
    from tour_pieces import into, out_of

    decks = [r for r in rows if r[0] == ROAD and r[4]]
    first = len(decks)  # from here on they are underpasses
    decks += [[ROAD, *r[1:6], "", r[1], 1] for r in shapes if r[0] == 2 and r[4]]
    dug = unary_union([LineString(r[2]).buffer(r[1] - 0.5, cap_style="flat") for r in decks[first:]])
    if not decks:
        return drives
    parts = [(n, k) for n, r in enumerate(decks) for k in range(len(r[2]) - 1) if math.dist(r[2][k], r[2][k + 1]) > 0.05]
    tree = STRtree([LineString(decks[n][2][k : k + 2]) for n, k in parts])
    out = []
    for row in drives:
        bus, speed, share, flat, gates, *high = row
        line, (over, part) = LineString(out_of(flat, 100)), (*high, 0, [])[:2] if len(high) != 1 else (high[0], [])
        if part and part[0] == -1 and line.intersection(dug).length > 20:  # an underpass drawn by hand, which is cut out of the ground now
            part = []
            row = [bus, speed, share, flat, gates, over, part, *high[2:]]
        if part and part[0] > 0:  # on an elevated road of tour_streets.py, which is a deck now
            part = [0, *part[1:]]
            row = [bus, speed, share, flat, gates, over, part, *high[2:]]
        if bus or over or part and part[0] != 0 or line.length < 5:
            out.append(row)
            continue
        s = np.unique(np.r_[np.arange(0, line.length, 8.0), line.length, [line.project(Point(c)) for c in line.coords]])
        q = np.array([line.interpolate(v).coords[0] for v in s])
        u = np.gradient(q, axis=0)
        u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
        move, on, gone = np.zeros_like(q), np.zeros(len(q), dtype=bool), 0.0
        best, deep = np.full(len(q), 9.0), np.zeros(len(q), dtype=bool)
        up = np.array([any(f / 10 - 1 < v < e / 10 + 1 for f, e in zip(part[1::2], part[2::2])) for v in s]) if part else np.zeros(len(q), dtype=bool)  # where it is on a bridge
        for a, m in tree.query(points(q), predicate="dwithin", distance=11).T:
            n, k = parts[m]
            _, half, p, _, lanes, *_, full, low = decks[n]
            if low == up[a]:
                continue
            d = p[k + 1] - p[k]
            long = math.hypot(*d)
            v = d / long
            along, face = float((q[a] - p[k]) @ v), float(u[a] @ v)
            if not -1 < along < long + 1 or (face if lanes > 0 else abs(face)) < 0.9:
                continue
            aside = float((q[a][0] - p[k][0]) * v[1] - (q[a][1] - p[k][1]) * v[0])
            if abs(aside) - full > min(0.6, best[a]):
                continue
            best[a], deep[a] = abs(aside) - full, n >= first
            was, now = full - 0.7, half - 0.7
            if lanes > 0:
                old = max(1, round((2 * was - 1) / LANE))
                i = min(old - 1, max(0, int((aside + was - 0.5) / ((2 * was - 1) / old))))
                want = -now + 0.3 + (2 * now - 0.6) / lanes * (i + 0.5)
                on[a], over = True, i >= lanes
            else:
                want, over = aside * now / was, False
                on[a] = True
            gone += 8.0 if over else 0
            move[a] = np.array([v[1], -v[0]]) * (want - aside)
        if gone > 40:
            continue
        if on.any():
            i = np.flatnonzero(on)
            for a in np.flatnonzero(~on):  # and gently back to where it runs on the ground
                j = i[np.argmin(abs(s[i] - s[a]))]
                t = min(1.0, abs(s[j] - s[a]) / 40)
                move[a] = move[j] * (1 - t * t * (3 - 2 * t))
            new = LineString(q + move).simplify(0.04)
            k, spans = new.length / line.length, [[f / 10, e / 10] for f, e in zip(part[1::2], part[2::2])]
            for run in np.split(i, np.flatnonzero(np.diff(i) > 1) + 1):
                spans.append([max(0.0, s[run[0]] - 4), min(line.length, s[run[-1]] + 4)])
            whole = []
            for f, e in sorted(spans):
                if whole and f < whole[-1][1] + 9:
                    whole[-1][1] = max(whole[-1][1], e)
                else:
                    whole.append([f, e])
            way = (-4 if part else -3) if deep.any() else 0 if part else -2  # -2: it never leaves the ground, whatever bridge runs above it. -3: nor this one, but for an underpass. -4: over a bridge and through an underpass
            out.append([bus, speed, share, into(np.array(new.coords), 100), [[round(g[0] * k), *g[1:]] for g in gates], over, [way, *(round(v * k * 10) for span in whole for v in span)], *high[2:]])
        else:
            out.append(row)
    return out
