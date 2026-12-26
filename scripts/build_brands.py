"""깃허브에 공개된 자동차 모델을 게임에 맞게 줄여 web_mobile/assets/tour/cars/<이름>.bin 으로 굽는다.

    python scripts/build_brands.py <models 폴더> [이름 …]

필요한 파일과 만든 이(모두 스스로 만든 모델이라 밝힌 것만 골랐다):
- <models>/ferrari/car.glb  Ferrari 458 by vicent091036, three.js 예제(MIT)에 실린 것
- <models>/bmwm3/car.glb    BMW M3 E30 by Martin Trafas (sketchfab.com/Bexxie), CC BY 4.0
- <models>/benze/car.glb    Mercedes-Benz E-Class (W212) by Peter_D (sketchfab.com/better_peter), CC BY 4.0

Draco로 눌러 담긴 것이 있어 DracoPy가 든다.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from brand_mesh import chunk, finish, plate_quad
from build_exotics import around_views, seen_faces
from glb import Glb
from scipy.interpolate import PchipInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

BLACK, DARK, GREY, SILVER, STEEL = (0.05, 0.05, 0.055), (0.13, 0.13, 0.14), (0.35, 0.35, 0.37), (0.72, 0.73, 0.75), (0.55, 0.56, 0.58)
RED, AMBER, WHITE = (0.62, 0.03, 0.04), (0.85, 0.42, 0.05), (0.88, 0.9, 0.93)


def load(path, long, flip=False, thin=1.0):
    """모델을 실제 길이 long(m)에 맞추고 앞이 +z가 되게 돌린 부품들. thin은 폭에 곱하는 수"""
    g = Glb(path)
    items = []
    for p in g.parts():
        name, color, image, *_ = g.base(p["mat"])
        turn = np.array([-1, 1, -1]) if flip else np.ones(3)
        n = p["n"] * turn if p["n"] is not None else None
        items.append(dict(node=str(p["name"]), mat=str(name), v=p["v"] * turn, n=n, f=p["f"], uv=p["uv"], color=np.array(color[:3], float) ** (1 / 2.2), image=image))
    every = np.vstack([it["v"] for it in items])
    lo, hi = every.min(0), every.max(0)
    k = long / (hi[2] - lo[2])
    for it in items:
        it["v"] = (it["v"] - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * [k * thin, k, k]
    return g, items


def tint(g, it):
    """재질의 그림에서 꼭짓점마다의 빛깔을 떠 온다."""
    im = np.asarray(g.image(it["image"]).convert("RGB"), float) / 255
    uv = np.mod(it["uv"], 1)
    return im[np.clip((uv[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((uv[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]


def pieces(it):
    """이어진 조각마다의 면"""
    _, same = np.unique(np.round(it["v"] * 2e4).astype(np.int64), axis=0, return_inverse=True)
    q = same.reshape(-1)[it["f"]]
    _, tag = connected_components(coo_matrix((np.ones(len(q) * 2), (np.r_[q[:, 0], q[:, 1]], np.r_[q[:, 1], q[:, 2]])), (q.max() + 1,) * 2), directed=False)
    tag = tag[q[:, 0]]
    order = np.argsort(tag, kind="stable")
    return [it["f"][k] for k in np.split(order, np.flatnonzero(np.diff(tag[order])) + 1)]


def visible(chunks, keep=(9,)):
    """겉에서 끝내 보이지 않는 면을 버리고, 뒤집힌 판은 바로 세운다. 유리는 바깥 면만 남긴다."""
    at, vs, fs = 0, [], []
    for c in chunks:
        vs.append(c["v"])
        fs.append(c["f"] + at)
        at += len(c["v"])
    sight, wrong, inner = seen_faces(np.vstack(vs), np.vstack(fs), around_views(-0.12))
    cut, out = np.cumsum([0] + [len(c["f"]) for c in chunks]), []
    for i, c in enumerate(chunks):
        see, back = sight[cut[i] : cut[i + 1]] | (c["part"] in keep), wrong[cut[i] : cut[i + 1]]
        v, f = c["v"], c["f"]
        if c["part"] == 1:
            see &= ~inner[cut[i] : cut[i + 1]]
        elif c["part"] not in keep:  # 밖에서 보이는 쪽이 앞이다. 앞뒤로 겹쳐 놓은 판은 한 장만 남긴다
            back = back ^ inner[cut[i] : cut[i + 1]]
            key = np.sort(np.unique(np.round(v * 1e4).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)[f], 1)
            first = np.zeros(len(f), bool)
            order = np.lexsort((~see, key[:, 2], key[:, 1], key[:, 0]))
            first[order[np.r_[True, (key[order][1:] != key[order][:-1]).any(1)]]] = True
            see &= first
        n = c["n"] if c["n"] is not None else None
        tone = np.vstack([c["tone"]] * 2) if c["tone"].ndim == 2 else c["tone"]
        if n is not None:
            out.append({**c, "v": np.vstack([v, v]), "n": np.vstack([n, -n]), "f": np.vstack([f[see & ~back], f[see & back][:, [0, 2, 1]] + len(v)]), "tone": tone})
        else:
            out.append({**c, "f": np.vstack([f[see & ~back], f[see & back][:, [0, 2, 1]]])})
    for c in out:  # 법선이 면과 반대쪽을 보는 판(양면으로 보이게 만든 것)은 법선을 돌려세운다
        if c["n"] is not None and len(c["f"]):
            v, f = c["v"], c["f"]
            face, vote = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), np.zeros(len(v))
            for k in range(3):
                np.add.at(vote, f[:, k], np.einsum("ij,ij->i", c["n"][f[:, k]], face))
            c["n"] = np.where(vote[:, None] < 0, -c["n"], c["n"])
    return [c for c in out if len(c["f"])]


def rim_of(chunks):
    """바퀴 하나의 부품들에서 밖에서 보이는 면만 남긴다."""
    at, vs, fs = 0, [], []
    for c in chunks:
        vs.append(c["v"])
        fs.append(c["f"] + at)
        at += len(c["v"])
    sight, _, _ = seen_faces(np.vstack(vs), np.vstack(fs), np.array([d for d in around_views(-1.0, 60) if d[0] > -0.2]), 0.009, 0.009)
    cut = np.cumsum([0] + [len(c["f"]) for c in chunks])
    return [{**c, "f": c["f"][sight[cut[i] : cut[i + 1]]]} for i, c in enumerate(chunks) if sight[cut[i] : cut[i + 1]].any()]


def wheel_of(items, pick, looks):
    """바퀴 하나를 한가운데가 원점, 반지름이 1, 바깥이 +x가 되게 옮긴다. looks: 재질 이름 → (부품, 빛깔). 두께는 미터 그대로 둔다"""
    got = [(it, looks[it["mat"]]) for it in items if it["mat"] in looks and pick(it)]
    tyre = np.vstack([it["v"][it["f"]].reshape(-1, 3) for it, look in got if look[0] == 2])
    lo, hi = tyre.min(0), tyre.max(0)
    mid, r = (lo + hi) / 2, (hi[1] - lo[1]) / 2
    face = np.sign(mid[0])
    out = []
    for it, (part, tone, *rest) in got:
        v, n, f = (it["v"] - mid) * [face, 1 / r, 1 / r], it["n"] * [face, 1, 1], it["f"] if face > 0 else it["f"][:, [0, 2, 1]]
        out.append(chunk(v, f, part, tone, n=n, weight=rest[0] if rest else 1))
    return rim_of(out), mid, r


def sort(g, items, look):
    """재질과 자리를 보고 부품으로 나눈다. look(it)이 (부품, 빛깔[, 무게])을 돌려주면 쓰고 None이면 버린다. 빛깔 자리에 "그림"을 적으면 모델의 그림에서 떠 온다"""
    out = []
    for it in items:
        said = look(it)
        for f, (part, tone, *rest) in said if isinstance(said, list) else [(it["f"], said)] if said else []:
            out.append(chunk(it["v"], f, part, tint(g, it) if isinstance(tone, str) else tone, n=it["n"], weight=rest[0] if rest else 1))
    return out


# ── 차마다의 차림표 ─────────────────────────────────────────


def loft(*lines, rows=6, cols=30):
    """앞뒤로 흐르는 줄 [[앞뒤 자리, 높이, 왼쪽 자리], …]들 사이에 편 판(왼쪽)과 그 거울상"""
    t = np.linspace(0, 1, cols)
    row = [np.stack([PchipInterpolator(np.linspace(0, 1, len(q)), np.array(q, float)[:, k])(t) for k in (2, 1, 0)], 1) for q in lines]
    s = np.linspace(0, 1, rows)
    grid = PchipInterpolator(np.linspace(0, 1, len(row)), np.array(row), axis=0)(s) if len(row) > 2 else row[0][None] * (1 - s[:, None, None]) + row[1][None] * s[:, None, None]
    v = grid.reshape(-1, 3)
    f = np.array([t for i in range(rows - 1) for j in range(cols - 1) for a in [i * cols + j] for t in ((a, a + 1, a + cols), (a + 1, a + cols + 1, a + cols))])
    return np.vstack([v, v * [-1, 1, 1]]), np.vstack([f, f[:, [0, 2, 1]] + len(v)])


def ferrari(path):
    g, items = load(path, 4.527, flip=True)
    wheel, mid, r = wheel_of(items, lambda it: "wheel_rl" in it["node"], {"Tires": (2, BLACK), "metal_gray": (3, SILVER), "Ferrari_Yellow": (3, (0.95, 0.76, 0.05), 4), "Interior_dark": (3, DARK)})
    for c in wheel:  # 브레이크 판은 휠보다 어둡다
        if c["part"] == 3 and c["v"][c["f"]].reshape(-1, 3)[:, 0].max() < 0.075 and len(c["f"]) < 3700:
            c["tone"] = np.array(GREY)

    def look(it):
        node = it["node"].split("/")[-1]
        if "wheel" in it["node"]:
            return None
        return {"body": (0, SILVER), "chrome": (5, SILVER), "metal": (5, STEEL), "grills": (4, BLACK), "wipers": (4, BLACK), "plastic_gray": (4, DARK), "carbon fibre": (4, BLACK), "lights_red": (7, RED, 2), "brakes": (7, RED, 2), "leds": (6, WHITE, 2), "lights": (6, WHITE, 2), "yellow_trim": (5, (0.95, 0.76, 0.05), 5), "blue": (4, DARK), "glass": (1, DARK)}.get(node)

    f, b = mid[2], None
    fronts = [it for it in items if "wheel_fl" in it["node"] and it["mat"] == "Tires"][0]["v"]
    b = (fronts.min(0) + fronts.max(0)) / 2
    spots = [(abs(b[0]), b[2], r, 0.92), (-abs(b[0]), b[2], r, 0.92), (abs(mid[0]), f, r, 1), (-abs(mid[0]), f, r, 1)]
    # 원본은 지붕을 연 스파이더다. 지붕을 닫은 모습으로 지붕과 옆유리, 뒷유리를 덧댄다
    edge = [(0.24, 1.175, 0.575), (0.0, 1.185, 0.578), (-0.3, 1.178, 0.57), (-0.62, 1.15, 0.52)]
    over = [
        chunk(*loft([(0.18, 1.236, 0), (-0.05, 1.246, 0), (-0.3, 1.243, 0), (-0.62, 1.205, 0)], [(0.2, 1.222, 0.34), (-0.02, 1.232, 0.34), (-0.3, 1.228, 0.34), (-0.62, 1.19, 0.32)], edge, rows=10), 0, SILVER),
        chunk(*loft([(0.8, 0.852, 0.822), (0.6, 0.945, 0.735), (0.4, 1.05, 0.662), (0.22, 1.16, 0.59), (0.0, 1.176, 0.588), (-0.3, 1.168, 0.58), (-0.6, 1.13, 0.565)], [(0.8, 0.845, 0.826), (0.6, 0.845, 0.826), (0.4, 0.848, 0.826), (0.2, 0.852, 0.824), (0.0, 0.86, 0.82), (-0.3, 0.9, 0.8), (-0.6, 0.95, 0.765)]), 1, DARK, weight=2),
        chunk(*loft([(-0.63, 1.2, 0), (-0.63, 1.195, 0.2), (-0.63, 1.17, 0.5)], [(-0.72, 1.0, 0), (-0.72, 1.0, 0.25), (-0.72, 1.0, 0.52)], cols=12), 1, DARK),
    ]
    return visible(sort(g, items, look) + over), wheel, spots


def bmwm3(path):
    g, items = load(path, 4.345)
    looks = {"BMW_E30_M3_TIRE": (2, BLACK), "BMW_E30_M3_RIM": (3, SILVER), "Brake_Disc": (3, GREY)}
    wheel, mid, r = wheel_of(items, lambda it: it["v"][:, 2].mean() < 0 < it["v"][:, 0].mean(), looks)

    def look(it):
        if it["mat"] in looks or it["mat"] in ("Brembo_Calipers", "Logo_Plane"):
            return None
        if it["mat"] == "BMW_E30_M3_LENS":  # 등의 유리: 그림의 빛깔로 미등, 방향지시등, 전조등을 가른다
            t = tint(g, it)[it["f"][:, 0]]
            red, amber, back = (t[:, 0] > 0.35) & (t[:, 1] < 0.25), (t[:, 0] > 0.5) & (t[:, 1] >= 0.25) & (t[:, 2] < 0.35), it["v"][it["f"][:, 0]][:, 2] < 0
            return [(it["f"][back & ~amber], (7, RED, 2)), (it["f"][amber], (8, AMBER, 2))]
        return {"BMW_E30_M3_PAINT": (0, SILVER), "BMW_E30_M3_PLASTIC": (4, BLACK), "BMW_E30_M3_CHROME": (5, SILVER, 2), "BMW_E30_M3_BLACKOUT": (4, BLACK), "BMW_E30_M3_TAILLIGHT_REFLECTOR": (7, RED), "BMW_E30_M3_HEADLIGHT_REFLECTOR": (6, WHITE, 2), "BMW_E30_M3_EMBLEMS": (5, "그림", 4), "BMW_E30_M3_SIDE_MIRROR": (5, SILVER), "BMW_E30_M3_WINDOWS": (1, DARK)}.get(it["mat"])

    front = [it for it in items if it["mat"] == "BMW_E30_M3_TIRE" and it["v"][:, 2].mean() > 0][0]["v"]
    fz = (front[:, 2].min() + front[:, 2].max()) / 2
    x = abs(mid[0])
    return visible(sort(g, items, look)), wheel, [(x - 0.012, fz, r, 1), (-x + 0.012, fz, r, 1), (x, mid[2], r, 1), (-x, mid[2], r, 1)]


def benze(path):
    g, items = load(path, 4.879, flip=True)
    looks = {"mat_tires": (2, BLACK), "mat_wheels": (3, SILVER)}
    wheel, mid, r = wheel_of(items, lambda it: it["v"][:, 2].mean() < 0 < it["v"][:, 0].mean(), looks)

    def look(it):
        c = it["v"][it["f"]].reshape(-1, 3).mean(0)
        if it["mat"] in ("mat_lights_glass", "mat_lights_glass2"):
            return (7, RED, 2) if c[2] < 0 else None
        if it["mat"] == "mat_lights":
            return (6, WHITE, 2) if c[2] > 0 else (7, RED)
        return {"mat_body": (0, SILVER), "mat_plastic": (4, BLACK), "mat_chrome": (5, SILVER, 2), "mat_rubber": (4, BLACK), "mat_bottom": (4, BLACK), "mat_glass": (1, DARK)}.get(it["mat"])

    front = np.vstack([it["v"] for it in items if it["mat"] == "mat_tires" and it["v"][:, 2].mean() > 0])
    fz, x = (front[:, 2].min() + front[:, 2].max()) / 2, abs(mid[0])
    return visible(sort(g, items, look)), wheel, [(x, fz, r, 1), (-x, fz, r, 1), (x, mid[2], r, 1), (-x, mid[2], r, 1)]


# 멀리서 볼 바퀴와, 단계마다 껍데기를 새로 씌울 칸의 크기(m). 가까이에서도 씌우는 차는 원본이 잘게 잘려 있거나 촘촘한 그물이 많다
LOOKS = dict(ferrari=dict(count=5, rim=0.79, wide=0.27), bmwm3=dict(count=15, rim=0.70, wide=0.25), benze=dict(count=5, rim=0.81, wide=0.25))
SHELLS = dict(ferrari=(None, 0.016, 0.03), bmwm3=(None, 0.016, 0.022), benze=(None, 0.016, 0.022))
CARS = dict(ferrari=ferrari, bmwm3=bmwm3, benze=benze)
PLATES = dict(ferrari=[(2.24, 0.35, 1), (-2.2, 0.52, -1)], bmwm3=[(2.2, 0.42, 1), (-2.1, 0.62, -1)], benze=[(2.43, 0.45, 1), (-2.4, 0.78, -1)])


def seat_plate(body, z, y, face):
    """번호판을 그 높이의 겉면 바로 앞에 세운다."""
    p = np.vstack([c["v"][c["f"]].reshape(-1, 3) for c in body])
    near = p[(np.abs(p[:, 0]) < 0.24) & (np.abs(p[:, 1] - y) < 0.055)]
    return plate_quad((near[:, 2] * face).max() * face + face * 0.006 if len(near) else z, y, face)


def main():
    src, names = Path(sys.argv[1]), sys.argv[2:] or list(CARS)
    for name in names:
        body, wheel, spots = CARS[name](src / name / "car.glb")
        body += [seat_plate(body, *spot) for spot in PLATES[name]]
        p = np.vstack([c["v"][c["f"]].reshape(-1, 3) for c in body if c["part"] == 0])
        z = (p[:, 2].min() + 0.5, p[:, 2].max() - 0.26)  # 그릴과 바퀴집 너머로 건너편이 비치지 않게 속에 어두운 상자를 둔다
        core = np.array([[x, y, k] for x in (-0.6, 0.6) for y in (0.25, 0.5) for k in z])
        body.append(chunk(core, np.array([[0, 1, 3], [0, 3, 2], [4, 7, 5], [4, 6, 7], [1, 5, 7], [1, 7, 3], [0, 6, 4], [0, 2, 6], [2, 3, 7], [2, 7, 6]]), 4, (0.03, 0.03, 0.034), weight=0.3, shade=0.6, far=1))
        print(name, "칠한 몸의 크기", np.round(np.ptp(p, 0), 3), "바퀴", [tuple(round(float(k), 3) for k in s) for s in spots])
        finish(name, body, wheel, spots, liner=0.095, look=LOOKS[name], shell=SHELLS[name])


if __name__ == "__main__":
    main()
