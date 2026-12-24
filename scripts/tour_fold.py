"""Folds a model of the 3D 임장 small, for the tiles of a whole city. unfold() in web_mobile/assets/tour-tiles.js opens it again.

Only the bulky parts change. Numbers next to each other are close, so what is kept is the step from one to the next, first
all the low bytes and then all the high ones. Buildings far away lose what cannot be seen from there: they stand on whole metres.
"""

from __future__ import annotations

import base64
import json
import math

import numpy as np

FAR = 1300  # metres. Beyond, nothing but its use refers to a building by its number
COARSE = (1, 1, 1, 2, 4, 8)  # half metres by which the heights of each square go up. The outer ones begin 3, 6 and 11 km away


def steps(values) -> str:
    """From each value to the next. A step too long for 16 bits goes round, and so does the sum in the browser."""
    v = np.diff(np.asarray(values, dtype=np.int64).ravel(), prepend=0)
    raw = v.astype("<i2").view(np.uint8).reshape(-1, 2)
    return base64.b64encode(raw[:, 0].tobytes() + raw[:, 1].tobytes()).decode()


def curve(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """An order in which neighbours come one after the other."""
    x, y, key = (x + 40000).astype(np.int64) >> 4, (y + 40000).astype(np.int64) >> 4, np.zeros(len(x), dtype=np.int64)
    for bit in range(13):
        key |= ((x >> bit) & 1) << (2 * bit) | ((y >> bit) & 1) << (2 * bit + 1)
    return np.argsort(key, kind="stable")


def unpacked(text: str, kind: str = "<i2") -> np.ndarray:
    return np.frombuffer(base64.b64decode(text), dtype=kind).astype(np.int64)


def fold_ground(text: str, side: int, unit: int) -> str:
    h = np.round(unpacked(text).reshape(side + 1, side + 1) / unit).astype(np.int64)
    return steps(np.diff(h, axis=0, prepend=0).ravel())


def fold_far(rows: list[list]) -> list[str]:
    """Every building of rows as columns: corners, first corner, the other corners, height, look and base."""
    rings = []
    for ring, *_ in rows:
        at = np.round(np.cumsum(np.array(ring).reshape(-1, 2), axis=0) / 10).astype(np.int64)
        keep = [p for i, p in enumerate(at) if i == 0 or (p != at[i - 1]).any()]
        rings.append(np.array(keep))
    good = [i for i, r in enumerate(rings) if len(r) > 2]
    rows, rings = [rows[i] for i in good], [rings[i] for i in good]
    if not rows:
        return []
    order = curve(np.array([r[0][0] * 10 for r in rings]), np.array([r[0][1] * 10 for r in rings]))
    rows, rings = [rows[i] for i in order], [rings[i] for i in order]
    legs = np.concatenate([np.diff(r, axis=0) for r in rings])
    column = lambda k, by=1: [round(r[k] / by) for r in rows]
    return [bare([len(r) for r in rings]), steps([r[0][0] for r in rings]), steps([r[0][1] for r in rings]), bare(legs[:, 0]), bare(legs[:, 1]), bare(column(1, 10)), bare(column(2)), steps(column(3, 10))]


def bare(values) -> str:
    raw = np.asarray(values, dtype=np.int64).astype("<i2").view(np.uint8).reshape(-1, 2)
    return base64.b64encode(raw[:, 0].tobytes() + raw[:, 1].tobytes()).decode()


def fold(model: dict) -> dict:
    out = dict(model)
    ground = model["ground"]
    out["ground"] = {**ground, "heights": [fold_ground(h, ground["side"], unit) for h, unit in zip(ground["heights"], COARSE)], "steps": COARSE}
    near = next((i for i, (ring, *_) in enumerate(model["around"]) if math.hypot(ring[0], ring[1]) > FAR * 10), len(model["around"]))
    near = max([near, *(row[0] + 1 for key in ("labels", "shops") for row in model[key])])
    uses = {i: use for i, use, _ in model["dress"]}
    out["dress"] = [row for row in model["dress"] if row[0] < near]
    out["around"], out["far"] = model["around"][:near], fold_far([[ring, height, uses.get(i) or look, base] for i, (ring, height, look, base, *_) in enumerate(model["around"]) if i >= near])
    trees = unpacked(model["trees"]).reshape(-1, 3)
    trees = trees[curve(trees[:, 0], trees[:, 1])]
    out["trees"] = [steps(trees[:, k]) for k in range(3)]
    at, pairs = unpacked(model["paths"][0]).reshape(-1, 2), unpacked(model["paths"][1], "<u2").reshape(-1, 2)
    order = curve(at[:, 0], at[:, 1])
    place = np.empty(len(at), dtype=np.int64)
    place[order] = np.arange(len(at))
    pairs = np.sort(place[pairs], axis=1)
    pairs = pairs[np.lexsort((pairs[:, 1], pairs[:, 0]))]
    out["paths"] = [steps(at[order, 0]), steps(at[order, 1]), steps(pairs[:, 0]), bare(pairs[:, 1] - pairs[:, 0])]
    out["folded"] = 1
    return out


def unfold(model: dict) -> dict:
    """What the browser does with it, for the tests. The buildings far away and the outer ground come back rounded."""
    raw = lambda text: np.frombuffer(base64.b64decode(text), dtype=np.uint8).reshape(2, -1)
    plain = lambda text: (raw(text)[0].astype(np.uint16) | raw(text)[1].astype(np.uint16) << 8).astype("<i2").astype(np.int64)
    add = lambda text: (np.cumsum(plain(text)) & 0xFFFF).astype(np.uint16).astype("<i2").astype(np.int64)
    out, side = dict(model), model["ground"]["side"] + 1
    text = lambda values: base64.b64encode(np.asarray(values).astype("<i2").tobytes()).decode()
    out["ground"] = {**model["ground"], "heights": [text(np.cumsum(add(h).reshape(side, side), axis=0) * unit) for h, unit in zip(model["ground"]["heights"], model["ground"]["steps"])]}
    around, at = list(model["around"]), 0
    if model["far"]:
        corners, x, y, dx, dy, height, look, base = (f(c) for f, c in zip((plain, add, add, plain, plain, plain, plain, add), model["far"]))
        for i, n in enumerate(corners):
            legs = np.column_stack([dx[at : at + n - 1], dy[at : at + n - 1]]) * 10
            around.append([[int(x[i]) * 10, int(y[i]) * 10, *legs.ravel().tolist()], int(height[i]) * 10, int(look[i]), int(base[i]) * 10])
            at += n - 1
    out["around"] = around
    out["trees"] = text(np.column_stack([add(t) for t in model["trees"]]))
    px, py, one, two = add(model["paths"][0]), add(model["paths"][1]), add(model["paths"][2]), plain(model["paths"][3])
    pairs = np.column_stack([one, one + two])
    out["paths"] = [text(np.column_stack([px, py])), base64.b64encode((pairs & 0xFFFF).astype("<u2").tobytes()).decode()]
    return out


def packed(model: dict) -> bytes:
    import brotli

    return brotli.compress(json.dumps(fold(model), ensure_ascii=False, separators=(",", ":")).encode(), quality=11, lgwin=22)
