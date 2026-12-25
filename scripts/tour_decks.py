"""The bridges, elevated roads, footbridges and raised railways of a tile of the 3D walk.

The map says which way runs on a bridge, not how high. So every end that meets a street lies on the ground, whatever is crossed below gets room,
and between the two a deck climbs no steeper than such a way does.
"""

from __future__ import annotations

import heapq
import math
from collections import defaultdict

import numpy as np
from shapely import STRtree, contains_xy, points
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


def decks(found: dict, net, dry, river, land) -> list[list]:
    """Rows of kind, half the width, the points and the height at each. dry(x, y) is the ground without its waters, land(x, y) the ground as it is."""
    flown = {plan.name for plan in net.place.flyovers}  # built by themselves
    ways, ground, beside = [], [], defaultdict(list)
    for tags, line, nodes in found["lines"]:
        kind = kind_of(tags)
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

    tree, high = STRtree([s for s, *_ in ground]), STRtree([w[2] for w in ways])
    links: dict = defaultdict(list)
    spots: dict = {}
    need: dict = {}
    fixed: set = set()
    rows = []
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
            for index, others, room in ((tree, ground, ROOM), (high, ways, TIER)):
                for a, b in index.query(spot, predicate="dwithin", distance=half + 4).T:
                    if index is tree:
                        line, theirs, wide = others[b]
                        tall = room + (layer(tags) - 1) * TIER
                    else:
                        line, theirs, wide = others[b][2], set(others[b][3]), 4
                        tall = room * layer(tags)
                        if b == n or layer(others[b][1]) >= layer(tags):
                            continue
                    if not own & theirs and line.distance(spot[a]) < half + wide - 1:
                        want[a] = max(want[a], low[a] + tall)
        for k, p, g, w in zip(keys, at, low, want):
            spots[k] = (p, float(g))
            need[k] = max(need.get(k, -99), float(w))
        slope = 0.6 if steps else CLIMB[kind]
        for a, b, p, q in zip(keys, keys[1:], at, at[1:]):
            links[a].append((b, math.dist(p, q), slope))
            links[b].append((a, math.dist(p, q), slope))
        for node in (nodes[0], nodes[-1]):
            if steps and node not in on:
                fixed.add(node)
            if any(other == kind and id(theirs) not in seen for other, _, _, _, theirs, _ in beside[node]):
                fixed.add(node)
        rows.append((kind, half, keys, steps))
    lift = spread(need, links, lambda slope: 0.03, -1)
    under = spread({k: spots[k][1] for k in fixed}, links, lambda slope: slope, 1)
    out = []
    for kind, half, keys, steps in rows:
        heights = [min(lift[k], under.get(k, 1e9)) for k in keys]
        out.append([3 if steps else kind, round(half, 1), [spots[k][0] for k in keys], heights])
    return out
