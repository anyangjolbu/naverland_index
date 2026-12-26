"""The bridges, elevated roads, footbridges and raised railways of a tile of the 3D walk.

The map says which way runs on a bridge, not how high. So every end that meets a street lies on the ground, whatever is crossed below gets room,
and between the two a deck climbs no steeper than such a way does. Two that run side by side on the same ground, like the halves of a wide bridge
or a ramp before it leaves the road, are one surface: they get the same heights.
"""

from __future__ import annotations

import heapq
import math
from collections import defaultdict

import numpy as np
from scipy.spatial import cKDTree
from shapely import STRtree, contains_xy, line_interpolate_point, line_locate_point, points
from shapely.geometry import LineString, Point
from shapely.ops import unary_union

ROAD, FOOT, RAIL = 0, 1, 2
BIG = ("motorway", "trunk", "primary", "secondary", "motorway_link", "trunk_link", "primary_link")
SMALL = ("secondary_link", "tertiary", "tertiary_link", "residential", "unclassified", "living_street", "service")
WALKED = ("footway", "path", "pedestrian", "cycleway", "steps")
TRACKS = ("rail", "subway", "light_rail")
LEVEL = {"반포대교": 8.0, "반포대로": 8.0}  # known heights: what crosses below does not lift them
LOW = {"잠수교": (-5.9, 2.7)}  # height and half the width: close to the water, as low as the park it starts from
CLIMB = {ROAD: 0.07, FOOT: 0.14, RAIL: 0.035}
ROOM, TIER, OVER_RIVER = 5.8, 6.0, 9.0  # metres from a street to the deck above it, from deck to deck, from the river
WALK_ROOM = {ROAD: 3.8, FOOT: 3.2, RAIL: 4.1}  # from a path to a deck above it, by the kind of the deck
SHARED = {ROAD: 1.4, FOOT: 0.6, RAIL: 0.6}  # metres that two decks side by side may overlap before they have to be one surface; with less they are made narrower
CLASH = 2.2  # metres between two decks that a car does not fit through
MOUTH = 45  # metres before a tunnel where the ground of the map is that of the hill above it
LANES = 0.87  # the cosine of the angle up to which two ways run side by side


def kind_of(tags: dict) -> int | None:
    way = tags.get("highway")
    return ROAD if way in BIG + SMALL else FOOT if way in WALKED else RAIL if tags.get("railway") in TRACKS else None


def layer(tags: dict) -> int:
    try:
        return max(1, int(tags.get("layer", 1)))
    except ValueError:
        return 1


def spread(start: dict, links: dict, cost, sign: int) -> dict:
    """The lowest value each point gets from the others when it grows on the way (sign 1), or the highest when it falls (sign -1)."""
    best, heap = dict(start), [(sign * v, n, k) for n, (k, v) in enumerate(start.items())]
    turn = len(heap)
    heapq.heapify(heap)
    while heap:
        v, _, k = heapq.heappop(heap)
        if v > sign * best[k] + 1e-9:
            continue
        for other, long, kind in links[k]:
            w = v + long * cost(kind)
            if other not in best or w < sign * best[other] - 1e-9:
                best[other] = sign * w
                turn += 1
                heapq.heappush(heap, (w, turn, other))
    return best


def side_by_side(ways: list, halves: list[float], samples: list) -> list[tuple]:
    """Where decks overlap: the number of a way and of its point, that of the way beside it, the metres along that one, by how much, whether the two have
    to be one surface, and whether they only cross."""
    tree, out = STRtree([w[2] for w in ways]), []
    for n, (kind, tags, line, nodes, far) in enumerate(ways):
        if kind is None or far > 1300:
            continue
        at = samples[n][1]
        way = np.gradient(at, axis=0) if len(at) > 1 else np.ones((1, 2))
        way /= np.maximum(np.hypot(*way.T), 1e-9)[:, None]
        spot = points(at)
        for a, m in tree.query(spot, predicate="dwithin", distance=halves[n] + max(halves)).T:
            other, theirs, beside, joined, _ = ways[m]
            if m == n or other is None or RAIL in (kind, other) and kind != other:
                continue
            same = layer(tags) == layer(theirs) or tags.get("name") and tags["name"] == theirs.get("name") or set(nodes) & set(joined)
            s = float(line_locate_point(beside, spot[a]))
            foot, ahead = line_interpolate_point(beside, s), line_interpolate_point(beside, [max(0, s - 2), min(beside.length, s + 2)])
            u = np.array([ahead[1].x - ahead[0].x, ahead[1].y - ahead[0].y])
            over = halves[n] + halves[m] - foot.distance(spot[a])
            crossing = abs(u @ way[a]) <= LANES * np.hypot(*u)
            if over > 0:
                out.append((n, int(a), int(m), s, over, bool(same) and not crossing and over > SHARED[max(kind, other)], crossing))
    return out


def footing(xy: np.ndarray, half: float, land) -> np.ndarray:
    """The ground that a deck must not sink into, at its points: the highest between it and the halfway to the next, from edge to edge. At the ends only
    that in the middle, where the road goes on."""
    way = np.gradient(xy, axis=0) if len(xy) > 1 else np.ones((1, 2))
    way /= np.maximum(np.hypot(*way.T), 1e-9)[:, None]
    side = np.stack([way[:, 1], -way[:, 0]], axis=1) * half
    out = land(*xy.T)
    if len(xy) > 2:
        mid, across = (xy[1:] + xy[:-1]) / 2, (side[1:] + side[:-1]) / 2
        between = np.max([land(*(mid + across * k).T) for k in (-0.9, 0, 0.9)], axis=0)
        here = np.max([land(*(xy + side * k).T) for k in (-0.9, 0.9)], axis=0)
        out[1:-1] = np.max([out[1:-1], here[1:-1], between[:-1], between[1:]], axis=0)
    return out


def decks(found: dict, net, dry, river, land) -> list[list]:
    """Rows of kind, half the width, the points and the height at each. dry(x, y) is the ground without its waters, land(x, y) the ground as it is drawn."""
    flown = {plan.name for plan in net.place.flyovers}  # built by themselves
    ways, ground, walks, beside, mouths = [], [], [], defaultdict(list), set()
    for tags, line, nodes in found["lines"]:
        kind = kind_of(tags)
        if kind == ROAD and tags.get("tunnel") not in (None, "no") and len(nodes) == len(line):
            mouths |= {nodes[0], nodes[-1]}
        if kind is None or tags.get("tunnel") or len(nodes) != len(line) or tags.get("name") in flown:
            continue
        s = LineString(line)
        far = s.distance(Point(0, 0))
        up = tags.get("bridge") not in (None, "no")
        if far > 4500 or up and far > (4500 if kind == RAIL or tags.get("highway") in BIG else 1300 if kind == ROAD else 950):
            continue
        if up:
            ways.append((kind, tags, s, nodes, far))
        else:
            for n in nodes:
                beside[n].append((kind, tags.get("highway") == "steps", tags, s, nodes, far))
            if kind != FOOT and tags.get("highway") != "service":
                ground.append((s, set(nodes), 3 if kind == RAIL else 5))
            elif kind == FOOT and far < 1300 and tags.get("highway") != "steps" and tags.get("footway") not in ("sidewalk", "crossing"):
                walks.append((s, set(nodes), 1.5))
    on = {n for kind, _, _, nodes, _ in ways if kind == FOOT for n in nodes}
    seen = set()
    for n in on:  # the stairs that lead up to a footbridge belong to it
        for kind, stairs, tags, s, nodes, far in beside[n]:
            if stairs and id(nodes) not in seen and s.length < 60:
                seen.add(id(nodes))
                ways.append((FOOT, tags, s, nodes, far))
    if not ways:
        return []
    stairs = {id(w[3]) for w in ways if w[1].get("highway") == "steps"}

    tree, trodden, high = STRtree([s for s, *_ in ground]), STRtree([s for s, *_ in walks]), STRtree([w[2] for w in ways])
    links: dict = defaultdict(list)
    spots: dict = {}
    need: dict = {}
    soil: dict = {}
    fixed: set = set()
    ends: dict = defaultdict(list)
    rows, samples = [], []
    inner = river.buffer(-12)
    for n, (kind, tags, s, nodes, far) in enumerate(ways):
        steps = id(nodes) in stairs
        if kind == ROAD:
            width, _ = net._wide(tags["highway"], tags.get("name", ""), tags, s, 1, tags.get("oneway") == "yes")
            half = width / 2 + 0.7
        else:
            half = 2.5 if kind == RAIL else 1.5 if tags["highway"] != "cycleway" else 2.0
        most, keys, at = 12 if far < 1300 else 40, [], []
        coords = list(s.coords)
        for i, (p, node) in enumerate(zip(coords, nodes)):
            keys.append(node)
            at.append(p[:2])
            if i + 1 < len(coords):
                q = coords[i + 1]
                parts = math.ceil(math.dist(p, q) / most)
                for k in range(1, parts):
                    keys.append((n, i, k))
                    at.append((p[0] + (q[0] - p[0]) * k / parts, p[1] + (q[1] - p[1]) * k / parts))
        xy = np.array(at)
        low = dry(xy[:, 0], xy[:, 1])
        away = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
        dark = np.zeros(len(xy), dtype=bool)
        for node, s in ((nodes[0], away), (nodes[-1], away[-1] - away)):
            if kind == ROAD and node in mouths:  # it comes out of a hill: no higher in there than a little further out
                dark |= s < MOUTH
                low = np.where(s < MOUTH, np.minimum(low, low[np.argmin(np.abs(s - MOUTH))]), low)
        want = low + 0.25
        own = set(nodes)
        name = tags.get("name")
        if name in LEVEL:
            want = np.maximum(want, LEVEL[name])
        elif name in LOW:
            want = np.maximum(land(xy[:, 0], xy[:, 1]) + 0.1, LOW[name][0])
            half = LOW[name][1]
        elif not steps:
            wet = contains_xy(inner, xy[:, 0], xy[:, 1])
            want = np.where(wet, OVER_RIVER + (layer(tags) - 1) * TIER, want)
            spot = points(xy)
            for index, others, room in ((tree, ground, ROOM), (trodden, walks, WALK_ROOM[kind]), (high, ways, TIER)):
                for a, b in index.query(spot, predicate="dwithin", distance=half + 4).T:
                    if index is not high:
                        line, theirs, wide = others[b]
                        tall = room + (layer(tags) - 1) * TIER
                    else:
                        line, theirs, wide = others[b][2], set(others[b][3]), 4
                        tall = room * layer(tags)
                        if b == n or layer(others[b][1]) >= layer(tags):
                            continue
                    if not own & theirs and line.distance(spot[a]) < half + wide - 1:
                        want[a] = max(want[a], low[a] + tall)
        floor = footing(xy, half, land) + 0.05 if far < 1300 and kind != RAIL and not steps else np.full(len(xy), -99.0)
        floor[dark] = -99
        for k, p, g, w, f in zip(keys, at, low, want, floor):
            spots[k] = (p, float(g))
            need[k] = max(need.get(k, -99), float(w), float(f))
            soil[k] = max(soil.get(k, -99), float(f))
        slope = 0.6 if steps else CLIMB[kind]
        for a, b, p, q in zip(keys, keys[1:], at, at[1:]):
            links[a].append((b, math.dist(p, q), slope))
            links[b].append((a, math.dist(p, q), slope))
        for node, end in ((nodes[0], at[0]), (nodes[-1], at[-1])):
            if steps and node not in on:
                fixed.add(node)
            if any(other == kind and id(theirs) not in seen for other, _, _, _, theirs, _ in beside[node]):
                fixed.add(node)
            ends[node].append((kind, end))
        rows.append([kind, half, keys, steps])
        samples.append((keys, xy))
    for node, met in ends.items():  # one that leads nowhere on the map, like into a tunnel, comes down too
        if len(met) == 1 and node not in mouths and met[0][0] == ROAD and math.hypot(*met[0][1]) < 1200:
            fixed.add(node)
    halves = [row[1] for row in rows]
    touching = side_by_side([(None if steps else w[0], *w[1:]) for w, (_, _, _, steps) in zip(ways, rows)], halves, samples)
    along = [np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))] for _, xy in samples]
    pairs, crossings = [p[:4] for p in touching if p[5]], [p for p in touching if p[6]]
    touching = [p[:6] for p in touching if not p[6]]
    for n, a, m, s in pairs:
        k = int(np.argmin(np.abs(along[m] - s)))
        one, two = samples[n][0][a], samples[m][0][k]
        if one != two:
            off = abs(float(along[m][k]) - s), CLIMB[ROAD]
            links[one].append((two, *off))
            links[two].append((one, *off))
    for n, a, m, s, over, one in touching:  # on a slope the higher of two that touch holds up both
        if over > 0.4:
            k = int(np.argmin(np.abs(along[m] - s)))
            here, there = samples[n][0][a], samples[m][0][k]
            if abs(soil[here] - soil[there]) < 2.5:
                soil[here] = soil[there] = need[here] = need[there] = max(soil[here], soil[there])
    need = {k: max(v, soil[k]) for k, v in need.items()}
    lift = spread(need, links, lambda slope: 0.03, -1)
    under = spread({k: spots[k][1] for k in fixed}, links, lambda slope: slope, 1)
    tall = {k: max(min(lift[k], under.get(k, 1e9)), soil[k]) for k in spots}
    first = lambda n: (rows[n][0], -rows[n][1], -ways[n][2].length, n)  # the wider one leads, a path follows the road
    done = set()
    for n, a, m, s in sorted(pairs, key=lambda p: (first(p[0]), p[1], first(p[2]))):
        if (n, a) not in done and first(m) < first(n):
            done.add((n, a))
            if samples[n][0][a] not in samples[m][0]:
                tall[samples[n][0][a]] = float(np.interp(s, along[m], [tall[k] for k in samples[m][0]]))
    level = lambda m, s: float(np.interp(s, along[m], [tall[k] for k in samples[m][0]]))
    for _ in range(3):  # two that meet at nearly the same height, whatever the map says about their layers, are made to meet
        up, down = {}, {}
        for n, a, m, s, over, *_ in [p for p in touching if p[5]] + crossings:
            k, foot = samples[n][0][a], rows[n][0] == FOOT and rows[m][0] == ROAD
            gap = level(m, s) - tall[k]
            if 0.1 < gap < CLASH and (foot or rows[m][0] != FOOT):
                up[k] = max(up.get(k, 0), gap)
            elif foot and -CLASH < gap < -0.1:
                down[k] = max(down.get(k, 0), -gap)
        for way, by in ((1, up), (-1, down)):
            for k, v in spread(by, links, lambda slope: 0.08, -1).items() if by else ():
                if v > 0:
                    tall[k] += way * v
        if not up and not down:
            break
    for n, a, m, s, over, one in touching:
        if not one and over < 0.5 * min(halves[n], halves[m]) and 0.3 < abs(tall[samples[n][0][a]] - float(np.interp(s, along[m], [tall[k] for k in samples[m][0]]))) < TIER:
            rows[n][1] = max(min(rows[n][1], halves[n] - over / 2 - 0.05), 0.8 * halves[n])
    firm = {k for kind, _, keys, steps in rows if kind != FOOT and not steps for k in keys}
    for _ in range(4):  # the last metre of a footpath down a bank is a slope and not a ladder
        for (kind, _, keys, steps), (_, xy) in zip(rows, samples):
            for a, b, p, q in zip(keys, keys[1:], xy, xy[1:]) if kind == FOOT or steps else ():
                top, foot = (a, b) if tall[a] > tall[b] else (b, a)
                if top not in firm:
                    tall[top] = min(tall[top], tall[foot] + 0.7 * max(math.dist(p, q), 1))
    out = []
    for kind, half, keys, steps in rows:
        out.append([3 if steps else kind, round(half, 1), [spots[k][0] for k in keys], [tall[k] for k in keys]])
    return out + tapers(out)


def tapers(rows: list[list]) -> list[list]:
    """Where a wide road on a deck goes on as one or two narrow ones it does not get narrow at once: short pieces of road, each a little narrower than the
    one before, until the outer edges of what follows are reached."""
    ends, out = defaultdict(list), []
    for n, (kind, half, pts, high) in enumerate(rows):
        if kind == ROAD and len(pts) > 1:
            for p, h in ((np.array(pts, dtype=float), np.array(high)), (np.array(pts[::-1], dtype=float), np.array(high[::-1]))):
                ends[tuple(np.round(p[0], 1))].append((half, p, h, np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]))
    dots = [(q, half, float(np.interp(math.dist(p[0], q), [0, max(math.dist(*p), 1e-9)], h))) for kind, half, pts, high in rows if kind == ROAD for *p, h in zip(pts, pts[1:], zip(high, high[1:])) for q in np.linspace(p[0], p[1], 2 + int(math.dist(*p) / 4))]
    tree = cKDTree([q for q, _, _ in dots]) if dots else None
    for met in ends.values():
        for wide, p, _, _ in met:
            u = (p[0] - p[1]) / max(math.dist(p[0], p[1]), 1e-9)
            on = [w for w in met if w[1] is not p and (w[1][1] - w[1][0]) @ u > 0.88 * math.dist(w[1][0], w[1][1])]
            if not on or max(w[0] for w in on) > wide - 0.4:
                continue
            side, half, s = np.array([u[1], -u[0]]), wide, 0.0
            while half > 1:
                half, e = half - 0.4, s + 6
                if any(w[3][-1] < e for w in on):
                    break
                spots = [[np.array([np.interp(t, w[3], w[1][:, k]) for k in (0, 1)]) for t in (s, e)] for w in on]
                highs = [[float(np.interp(t, w[3], w[2])) for t in (s, e)] for w in on]
                a, b = (np.mean([q[k] for q in spots], axis=0) for k in (0, 1))
                off = [((q[1] - b) @ side, w[0]) for q, w in zip(spots, on)]
                if half <= min(max(o + r for o, r in off), max(r - o for o, r in off)):
                    break
                high = [float(np.mean([h[k] for h in highs])) - 0.01 for k in (0, 1)]
                about = [(dots[k], (np.array(dots[k][0]) - a) @ (b - a) / max(math.dist(a, b), 1e-9) ** 2) for k in tree.query_ball_point((a + b) / 2, half + 8)]
                if any(-0.5 < t < 1.5 and math.dist(q, a + (b - a) * t) < half + r and 0.2 < abs(h - high[0] - (high[1] - high[0]) * t) < CLASH for (q, r, h), t in about):
                    break  # those that follow part in height
                out.append([ROAD, round(half, 1), [tuple(a), tuple(b)], high])
                s = e
    return out
