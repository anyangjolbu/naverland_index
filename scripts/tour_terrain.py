"""The bare ground of Seoul for the 3D walk: no hills where the radar saw roofs.

    pip install numpy scipy pillow brotli
    python scripts/tour_terrain.py fetch work        once: cuts the region out of GEDTM30 (30 m, 18 MB)
    python scripts/tour_terrain.py clean work        writes work/terrain/bare.npz, which build_tour.tile_heights reads

GEDTM30 (OpenGeoHub, CC BY 4.0, https://doi.org/10.7717/peerj.19673) is a model of the ground without houses and woods. Round towers, stadiums and
halls some of the building is still in it, up to 30 m. The near pieces know what stands where, so the ground there is taken from its
surroundings: from wide to narrow, each scale adds what the places say that can be trusted. Slopes and mountains keep their detail.
"""

from __future__ import annotations

import base64
import json
import math
import os
import struct
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

URL = "https://s3.opengeohub.org/global/dtm/v1.2/gedtm_rf_m_30m_s_20060101_20151231_go_epsg.4326.3855_v1.2.tif"
WEST, SOUTH, EAST, NORTH = 126.48, 37.18, 127.50, 37.96
LAT, LNG = 37.50632, 126.99402  # tile 0,0, as in build_tour.py
KX, KY = 111_320 * math.cos(math.radians(LAT)), 110_990
CELL, SIDE, PAD = 16, 400, 960  # metres of the clean grid, of a near piece, and round the pieces
LEVEL = 14  # metres above the sea of the quarters by the river, zero in the model
TERRACES = (  # grounds that were levelled for buildings made by hand: metres above the sea, metres until the slope goes on as it was, points around
    (70.3, 45, ((1806, -2985), (1792, -3048), (1642, -3128), (1452, -3062), (1464, -2962), (1600, -2966), (1700, -2966))),  # 예술의전당
)
PIECES = Path(os.environ.get("TOUR_TILES") or Path(__file__).resolve().parents[1] / "web_mobile/assets/tour/t") / "n"
SIZE = {1: "B", 2: "c", 3: "H", 4: "I", 12: "d", 13: "I", 16: "Q"}


def fetch(folder: Path) -> None:
    """Reads the window by ranges out of a cloud-optimized BigTIFF of 1.3 million columns."""

    def part(at: int, n: int) -> bytes:
        request = urllib.request.Request(URL, headers={"Range": f"bytes={at}-{at + n - 1}", "User-Agent": "tour-model-build/1.0"})
        for left in range(3, -1, -1):
            try:
                return urllib.request.urlopen(request, timeout=60).read()
            except OSError:
                if not left:
                    raise
        return b""

    head = part(0, 16)
    assert head[:4] == b"II+\0", "not a BigTIFF"
    head = part(struct.unpack("<Q", head[8:])[0], 4096)
    tags = {}
    for k in range(struct.unpack("<Q", head[:8])[0]):
        row = head[8 + 20 * k : 28 + 20 * k]
        tag, kind, count = struct.unpack("<HHQ", row[:12])
        tags[tag] = kind, count, row[12:]

    def value(tag: int, first: int = 0, count: int = 1) -> tuple:
        kind, many, raw = tags[tag]
        size = struct.calcsize(SIZE[kind])
        data = raw if many * size <= 8 else part(struct.unpack("<Q", raw)[0] + first * size, count * size)
        return struct.unpack(f"<{count}{SIZE[kind]}", data[first * size if many * size <= 8 else 0 :][: count * size])

    (wide,), (tall,), (step, *_), (*_, west, north, _) = value(256), value(322), value(33550, 0, 3), value(33922, 0, 6)
    assert value(259) == (8,) and value(317) == (2,) and value(258) == (32,), "packed in another way"
    columns = -(-wide // tall)
    x0, x1, y0, y1 = int((WEST - west) / step), int((EAST - west) / step) + 1, int((north - NORTH) / step), int((north - SOUTH) / step) + 1
    out = np.zeros((y1 - y0, x1 - x0), np.float32)

    def tile(spot: tuple[int, int]) -> None:
        i, j = spot
        (start,), (long,) = value(324, j * columns + i), value(325, j * columns + i)
        if not long:
            return
        rows = np.frombuffer(zlib.decompress(part(start, long)), "<u4").reshape(tall, tall)
        rows = np.cumsum(rows, axis=1, dtype="<u4").view("<f4")
        xa, xb, ya, yb = max(x0, i * tall), min(x1, i * tall + tall), max(y0, j * tall), min(y1, j * tall + tall)
        out[ya - y0 : yb - y0, xa - x0 : xb - x0] = rows[ya - j * tall : yb - j * tall, xa - i * tall : xb - i * tall]

    with ThreadPoolExecutor(6) as pool:
        list(pool.map(tile, [(i, j) for j in range(y0 // tall, (y1 - 1) // tall + 1) for i in range(x0 // tall, (x1 - 1) // tall + 1)]))
    out[~(np.abs(out) < 5000)] = 0  # the sea
    folder.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(folder / "gedtm30.npz", a=np.round(out * 10).astype(np.int16), west=west + x0 * step, north=north - y0 * step, step=step)
    print(out.shape, "cells, up to", round(float(out.max())), "m")


def metres(lng: float, lat: float) -> tuple[float, float]:
    """From the middle of tile 0,0."""
    return (lng - LNG) * KX, (lat - LAT) * KY


def between(grid: np.ndarray, u: np.ndarray, v: np.ndarray) -> np.ndarray:
    i, j = np.clip(np.floor(u).astype(int), 0, grid.shape[1] - 2), np.clip(np.floor(v).astype(int), 0, grid.shape[0] - 2)
    a, b = np.clip(u - i, 0, 1), np.clip(v - j, 0, 1)
    return (grid[j, i] * (1 - a) + grid[j, i + 1] * a) * (1 - b) + (grid[j + 1, i] * (1 - a) + grid[j + 1, i + 1] * a) * b


def raw(folder: Path):
    """The heights above the sea of GEDTM30 at x, y: metres from the middle of tile 0,0."""
    kept = np.load(folder / "gedtm30.npz")
    grid, west, north, step = kept["a"].astype(np.float32) / 10, float(kept["west"]), float(kept["north"]), float(kept["step"])
    return lambda x, y: between(grid, (LNG + np.asarray(x) / KX - west) / step - 0.5, (north - LAT - np.asarray(y) / KY) / step - 0.5)


def built(path: Path) -> tuple[int, int, np.ndarray, np.ndarray]:
    """How much of each cell of a near piece is built on, and how high."""
    import brotli
    from PIL import Image, ImageDraw

    i, j = map(int, path.name.split(".")[0].split("_"))
    n, fine = SIDE // CELL, 8
    image = Image.new("L", (n * fine, n * fine))
    draw = ImageDraw.Draw(image)
    for flat, height, *_ in sorted(json.loads(brotli.decompress(path.read_bytes()))["around"], key=lambda row: row[1]):
        ring = (np.cumsum(np.array(flat).reshape(-1, 2), axis=0) / 10 + SIDE / 2) * fine / CELL
        if len(ring) > 2:
            draw.polygon([tuple(p) for p in ring], fill=min(255, max(1, height // 10)))
    cells = np.asarray(image).reshape(n, fine, n, fine)
    return i, j, (cells > 0).mean(axis=(1, 3)).astype(np.float32), cells.max(axis=(1, 3)).astype(np.float32)


def smooth(x: np.ndarray, a: float, b: float) -> np.ndarray:
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def clean(folder: Path) -> None:
    from scipy import ndimage as nd

    found = [built(p) for p in sorted(PIECES.glob("*.json.br"))]
    i0, j0, n, pad = min(f[0] for f in found), min(f[1] for f in found), SIDE // CELL, PAD // CELL
    shape = [(max(f[k] for f in found) - low + 1) * n + 2 * pad for k, low in ((1, j0), (0, i0))]
    share, high = np.zeros(shape, np.float32), np.zeros(shape, np.float32)
    for i, j, a, b in found:
        spot = np.s_[(j - j0) * n + pad : (j - j0 + 1) * n + pad, (i - i0) * n + pad : (i - i0 + 1) * n + pad]
        share[spot], high[spot] = a, b
    x0, y0 = (i0 - 1) * SIDE - PAD + CELL / 2, (j0 - 1) * SIDE - PAD + CELL / 2
    x, y = np.meshgrid(x0 + np.arange(shape[1]) * CELL, y0 + np.arange(shape[0]) * CELL)
    seen = raw(folder)(x, y).astype(np.float32)
    blur = lambda a, metres: nd.gaussian_filter(a, metres / CELL, mode="nearest", truncate=3)
    near = lambda mask, metres: nd.distance_transform_edt(~mask) * CELL <= metres

    lab, many = nd.label(nd.binary_opening(share > 0.8))  # floors without a street between them: halls, stadiums, stations
    size = nd.sum_labels(np.ones_like(lab), lab, np.arange(many + 1)) * CELL**2
    size[0] = 0
    trust = np.ones(shape, np.float32)
    for mask, reach, most in ((high > 45, 30, 0.6), (high > 70, 45, 0.25), (high > 95, 70, 0.06), (high > 140, 110, 0.02), (high > 200, 150, 0.02), (size[lab] > 3500, 50, 0.05), (size[lab] > 9000, 90, 0.02)):
        trust = np.where(near(mask, reach), np.minimum(trust, most), trust)
    out = np.full(shape, float(np.average(seen, weights=trust)), np.float32)
    for metres in (1600, 800, 400, 200, 100, 50, 28):
        out += blur(trust * (seen - out), metres) / (blur(trust, metres) + (0.12 if metres < 1000 else 0))
    flat, slope = blur(out, 90), lambda a: np.hypot(*np.gradient(a, CELL))
    out = flat + (out - flat) * smooth(slope(blur(out, 120)), 0.025, 0.07)  # what is left of the houses makes a level quarter bumpy
    wild = np.clip(blur((~near(high > 0, 120)).astype(np.float32), 60) * 2 - 1, 0, 1)
    out += (seen - out) * np.maximum(wild, np.clip((slope(blur(out, 48)) - 0.08) / 0.1, 0, 1)) * np.clip(blur((trust > 0.5).astype(np.float32), 24) * 2 - 1, 0, 1)
    import brotli
    from shapely import distance, points
    from shapely.geometry import MultiPolygon, Polygon

    for made in sorted((PIECES.parent / "c").glob("*.json.br")):  # the grounds made by hand were measured on level ground
        made = json.loads(brotli.decompress(made.read_bytes()))
        away = distance(points(x - made["at"][0], y - made["at"][1]), MultiPolygon([(p,) for p in made["plots"]]).buffer(0))
        out = np.where(away < 400, np.minimum(out, LEVEL) + np.maximum(out - LEVEL, 0) * smooth(away, 60, 400), out)
    for level, reach, around in TERRACES:
        out = level + (out - level) * smooth(distance(points(x, y), Polygon(around)), 6, reach)
    np.savez_compressed(folder / "bare.npz", a=np.round(out * 10).astype(np.int16), x0=x0, y0=y0, cell=CELL)
    print(shape, "cells, lowered by up to", round(float((seen - out).max())), "m")


def bare(folder: Path):
    """The heights above the sea without the buildings, at x, y from the middle of tile 0,0. Beyond the pieces the ground as GEDTM30 has it."""
    kept, wide = np.load(folder / "bare.npz"), raw(folder)
    grid, x0, y0, cell = kept["a"].astype(np.float32) / 10, float(kept["x0"]), float(kept["y0"]), float(kept["cell"])
    x1, y1 = x0 + (grid.shape[1] - 1) * cell, y0 + (grid.shape[0] - 1) * cell

    def at(x: np.ndarray, y: np.ndarray) -> np.ndarray:
        x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
        inside = np.clip(np.minimum(np.minimum(x - x0, x1 - x), np.minimum(y - y0, y1 - y)) / 600, 0, 1)
        out = between(grid, (x - x0) / cell, (y - y0) / cell)
        return np.where(inside < 1, wide(x, y) * (1 - inside) + out * inside, out)

    return at


if __name__ == "__main__":
    {"fetch": fetch, "clean": clean}[sys.argv[1]](Path(sys.argv[2]) / "terrain")
