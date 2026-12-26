"""The paths along the rivers of a tile of the 3D walk, as surfaces of their own.

The ground of the walk is a net of eight metres that falls off to the water within a cell or two of the shore. A path that runs there would go up and
down with the net. So the cycleways by the water, and every path that the fall of a shore reaches, are laid on top of the ground like the decks of
bridges: level across, rounded lengthways, on the height the ground would have without the water.
"""

from __future__ import annotations

import heapq
import math
from collections import defaultdict

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
from shapely import STRtree, distance, line_locate_point, points
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union


CYCLE, WALK = 4, 5  # after the kinds of tour_level.py
PATHS = ("cycleway", "footway", "path", "pedestrian")
REACH = 540  # metres from the middle of the tile: further than its pieces go, so that two tiles agree on their border
RIVER, STREAM = 260, 45  # metres from the shore that belong to it
EVERY = 4.0  # metres between two heights
GENTLE = {CYCLE: 0.05, WALK: 0.12}  # how a path climbs where the ground rises under it
STEEP = {CYCLE: 0.12, WALK: 0.4}  # and at most, where it has to come down to a road
PARK = -5.0  # metres: the lawns by the 한강, of build_tour.py, with a little for the roundness of the ground
OVER = 0.04  # metres that a path lies above the ground at least
WIDE = 2.0  # half of a cycleway in the parks of the 한강, which has a lane each way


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


def _line(flat: list[int]) -> np.ndarray:
    p = np.cumsum(np.array(flat, dtype=np.int64).reshape(-1, 2), axis=0) / 10
    return p[np.r_[True, (np.diff(p, axis=0) != 0).any(axis=1)]]


def _dense(p: np.ndarray, every: float) -> np.ndarray:
    out = [p[:1]]
    for a, b in zip(p, p[1:]):
        n = max(1, math.ceil(math.dist(a, b) / every))
        out.append(a + (b - a) * (np.arange(1, n + 1) / n)[:, None])
    return np.concatenate(out)


def _aside(p: np.ndarray) -> np.ndarray:
    """The unit vectors to the right of a line at its points."""
    u = np.gradient(p, axis=0)
    u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
    return np.stack([u[:, 1], -u[:, 0]], axis=1)


def _thin(p: np.ndarray, h: np.ndarray, aside: float, up: float) -> np.ndarray:
    """The numbers of the points that a line needs: left out are those that lie on it within aside metres, and within up metres of its height."""
    keep, stack = np.zeros(len(p), dtype=bool), [(0, len(p) - 1)]
    keep[[0, -1]] = True
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        d, long = p[b] - p[a], max(math.dist(p[a], p[b]), 1e-9)
        q = p[a + 1 : b] - p[a]
        t = np.clip(q @ d / long**2, 0, 1)
        off = np.maximum(np.hypot(*(q - t[:, None] * d).T) / aside, np.abs(h[a + 1 : b] - h[a] - t * (h[b] - h[a])) / up)
        k = int(np.argmax(off))
        if off[k] > 1:
            keep[a + 1 + k] = True
            stack += [(a, a + 1 + k), (a + 1 + k, b)]
    return np.flatnonzero(keep)


def ribbons(roads: list, decks: list, firm, ground, river, pools: list) -> list[list]:
    """Rows of kind, half the width, the points and the height at each, from the rows of roads and decks of the tile (metres in tenths, one after the other).
    firm(x, y) is the ground without the water, ground(x, y) the ground as it will be drawn."""
    here = box(-REACH, -REACH, REACH, REACH)
    wet, shore = river.intersection(here.buffer(RIVER)), unary_union([p for p in pools if p.intersects(here.buffer(STREAM))])
    lines = []
    for name, width, flat, level, *_ in roads:
        p = _line(flat)
        if name not in PATHS or level or len(p) < 2 or not (s := LineString(p)).intersects(here):
            continue
        by_river = not wet.is_empty and s.distance(wet) < RIVER
        if not by_river and (shore.is_empty or s.distance(shore) > STREAM):
            continue
        q = _dense(p, EVERY)
        half = max(width / 20, WIDE) if name == "cycleway" and by_river else width / 20
        side = _aside(q) * half
        low, high = np.min([ground(*(q + side * k).T) for k in (-1, 0, 1)], axis=0), firm(*q.T)
        kind = CYCLE if name == "cycleway" else WALK
        if kind == CYCLE or (high - low > 0.25).any():
            lines.append((kind, half, q, by_river))
    if not lines:
        return []
    first = np.cumsum([0, *(len(q) for _, _, q, _ in lines)])
    at = np.concatenate([q for _, _, q, _ in lines])
    of = np.repeat(np.arange(len(lines)), np.diff(first))
    halves, kinds = np.array([half for _, half, *_ in lines])[of], np.array([kind for kind, *_ in lines])[of]
    aside = np.concatenate([_aside(q) for _, _, q, _ in lines]) * halves[:, None]
    top = np.max([ground(*(at + aside * k).T) for k in (-1, -0.5, 0, 0.5, 1)], axis=0) + OVER
    low = np.array([by for *_, by in lines])[of]
    want = np.maximum(np.where(low, np.minimum(firm(*at.T), PARK), firm(*at.T)) + OVER, top)  # by the river as low as the park beside it, so that no high wall holds it up

    # what belongs together: a point and the next on its line, and the points of two paths that touch
    pairs = [(a, a + 1) for a in range(len(at) - 1) if of[a] == of[a + 1]]
    touch: dict = {}
    for a, b in cKDTree(at).query_pairs(2 * halves.max() + 1.2, output_type="ndarray"):
        if of[a] != of[b] and (d := math.dist(at[a], at[b])) < halves[a] + halves[b] + 0.8:
            for one, two in ((a, b), (b, a)):
                if d < touch.get((one, of[two]), (9, 0))[0]:
                    touch[one, of[two]] = d, two
    pairs += list({(min(a, b), max(a, b)) for (a, _), (_, b) in touch.items()})
    links = defaultdict(list)
    for a, b in pairs:
        d, one = max(math.dist(at[a], at[b]), 0.05), kinds[a] if kinds[a] == kinds[b] else WALK
        links[a].append((b, d, one))
        links[b].append((a, d, one))

    # the heights that are given: on a road, and at a bridge
    fixed: dict[int, float] = {}
    ends = np.unique(np.concatenate([first[:-1], first[1:] - 1]))
    drives = [(LineString(p), width / 20) for name, width, flat, level, *_ in roads if name not in (*PATHS, "steps") and not level and len(p := _line(flat)) > 1]
    if drives:
        tree, spots = STRtree([s for s, _ in drives]), points(at)
        for a, b in tree.query(spots, predicate="dwithin", distance=14).T:
            if drives[b][0].distance(spots[a]) < drives[b][1] + 1.2:
                fixed[a] = float(top[a])
    for kind, half, flat, high, *_ in decks:
        p = _line(flat)
        if kind == 2 or len(p) < 2:
            continue
        for q, h in ((p[0], high[0] / 100), (p[-1], high[-1] / 100)):
            near = ends[np.hypot(*(at[ends] - q).T) < 2.5]
            fixed.update({int(k): max(h, float(top[k])) for k in near if abs(h - want[k]) < 3})
        if kind == 0:  # one that crosses the end of a bridge lies on it
            s = LineString(p)
            for k in np.flatnonzero(distance(points(at), s) < half / 10 + halves + 0.3):
                h = float(np.interp(line_locate_point(s, Point(at[k])), np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))], np.array(high) / 100))
                if abs(h - want[k]) < 1.6:
                    fixed[int(k)] = top[k] = max(h + 0.02, float(top[k]))

    under = spread(dict(fixed), links, STEEP.get, 1)
    under = np.array([under.get(k, 1e9) for k in range(len(at))])

    def eased(high: np.ndarray) -> np.ndarray:
        """No lower than the ground, and up and down as gently as it goes."""
        lift = spread(dict(enumerate(np.maximum(high, top).tolist())), links, GENTLE.get, -1)
        return np.maximum(np.minimum([lift[k] for k in range(len(at))], under), top)

    high = eased(want)

    a, b = np.array(pairs).T if pairs else np.zeros((2, 0), dtype=int)
    near = 1 / np.maximum(np.hypot(*(at[a] - at[b]).T), 0.5)
    web = coo_matrix((np.r_[near, near], (np.r_[a, b], np.r_[b, a])), shape=(len(at), len(at))).tocsr()
    web = diags(1 / np.maximum(np.asarray(web.sum(axis=1)).ravel(), 1e-9)) @ web
    alone = np.asarray(web.sum(axis=1)).ravel() < 0.5
    keep = np.fromiter(fixed, dtype=int)
    held = high[keep].copy()
    for turns in (60, 30, 12, 3):  # round it, lift it out of the ground where it sank in, and round that again
        for _ in range(turns):
            high = np.where(alone, high, 0.4 * high + 0.6 * (web @ high))
            high[keep] = held
        high = eased(high) if turns > 3 else np.maximum(high, top)

    rows = []
    for n, (kind, half, q, _) in enumerate(lines):
        h = high[first[n] : first[n + 1]]
        some = _thin(q, h, 0.07, 0.025)
        q, h = q[some], h[some]
        for _ in range(3):  # between the points too it stays above the ground
            fine, part = _dense(q, 1.0), []
            for k, (u, v) in enumerate(zip(q, q[1:])):
                m = max(1, math.ceil(math.dist(u, v)))
                part += [(k, (i + 1) / m) for i in range(m)]
            k, t = np.array([(0, 0.0), *part]).T
            k = k.astype(int)
            side = _aside(fine) * half
            miss = np.max([ground(*(fine + side * o).T) for o in (-1, 0, 1)], axis=0) + 0.02 - (h[k] * (1 - t) + h[np.minimum(k + 1, len(h) - 1)] * t)
            if miss.max() <= 0.005:
                break
            more = np.zeros(len(h))
            np.maximum.at(more, k, miss)
            np.maximum.at(more, np.minimum(k + 1, len(h) - 1), miss)
            h = h + np.maximum(more, 0)
        rows.append([kind, half, q, h])
    return rows
