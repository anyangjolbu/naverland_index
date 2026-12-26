"""공개 모델이 없는 차를 실제 치수(길이, 폭, 높이, 축간거리)와 눈으로 본 생김새대로 직접 빚어 web_mobile/assets/tour/cars/<이름>.bin 으로 굽는다.

    python scripts/sculpt_cars.py [이름 …]

남의 모델이나 도면을 베끼지 않았다. 곡선과 윤곽은 모두 여기 적힌 숫자에서 나온다(빚는 법은 scripts/sculpt.py).
"""
from __future__ import annotations

import sys

import numpy as np
from brand_mesh import finish, plate_quad
from sculpt import AMBER, BLACK, DARK, GLOSS, GREY, RED, SILVER, STEEL, WHITE, Car, ball, bar, box, curve, hoop, inside, slab, smax, smin, soft, wheel

CARS = {}
LAMP, SMOKE = (0.17, 0.175, 0.19), (0.16, 0.012, 0.016)  # 불이 들지 않는 전조등 속, 불이 들지 않는 미등 렌즈


def car(f):
    CARS[f.__name__] = f
    return f


def glass(poly, view, **k):
    return dict(view=view, poly=poly, part=1, tone=DARK, name="glass", weight=2, **k)


def paint_black(poly, view, tone=GLOSS, **k):
    return dict(view=view, poly=poly, part=4, tone=tone, **k)


def lamp(poly, view="front", tone=LAMP, part=6, **k):
    return dict(view=view, poly=poly, part=part, tone=tone, name="lamp", weight=3, **{"round": 0.012, **k})


def seams(c, doors, hood=(), trunk=(), wide=0.0065):
    """문틈 doors는 옆에서 본 꺾은선들, 보닛은 위에서 본 꺾은선들, 트렁크는 뒤에서 본 꺾은선들"""
    for view, lines in (("side", doors), ("top", hood), ("rear", trunk)):
        for line in lines:
            c.tape(line, view, wide)


def handles(c, spots, tone=None, long=0.2, flush=False):
    """문손잡이. tone이 없으면 차의 빛깔로 칠한다"""
    for z, y in spots:
        if flush:
            c.tape([(z - long / 2, y), (z + long / 2, y + 0.004)], "side", 0.026, 0.0015, 4, (0.02, 0.02, 0.022))
            c.tape([(z - long / 2 + 0.006, y), (z + long / 2 - 0.006, y + 0.004)], "side", 0.018, 0.003, 0 if tone is None else 5, tone or SILVER)
            continue
        at, _ = c.lay([(z, y), (z + 0.01, y)], "side", 1)
        v, f = ball([at[0][0] + 0.016, y, z], [0.012, 0.0135, long / 2], 3.2, 8, 12)
        c.both(v, f, 0 if tone is None else 5, tone or SILVER, far=0, weight=0.6)


def mirrors(c, z, y, out=0.13, size=(0.095, 0.066, 0.07), low=False, tone=None):
    """옆거울: 뿌리, 몸, 뒤를 보는 거울"""
    at, _ = c.lay([(z, y - (0.05 if low else 0)), (z + 0.01, y - (0.05 if low else 0))], "side", 1)
    x = at[0][0]
    v, f = ball([x + out, y + 0.012, z - 0.01], size, 2.7, 12, 18)
    v[:, 2] += (v[:, 0] - x) * -0.12
    c.both(v, f, 0 if tone is None else 4, tone or SILVER, weight=1.5)
    v, f = ball([x + out * 0.42, y - 0.03, z], [out * 0.5, 0.014, 0.034], 2.4, 6, 10)
    c.both(v, f, 4, GLOSS, far=0)
    v, f = box([x + out, y + 0.014, z - size[2] - 0.012 - out * 0.12], [size[0] * 1.6, size[1] * 1.45, 0.012])
    c.both(v, f, 5, (0.55, 0.58, 0.62), far=0)


def plates(c, front=0.42, rear=0.6, wide=0.52, high=0.11):
    for y, face in ((front, 1), (rear, -1)):
        if y is None:
            continue
        at, ok = c.cast([[x, y + dy, face * (c.s["long"] / 2 + 0.1)] for x in (0, 0.22) for dy in (-0.05, 0.05)], [0, 0, -face], 1.0)
        c.chunks.append(plate_quad((at[ok][:, 2] * face).max() * face + face * 0.008, y, face, high, wide))


def badge(c, v, f, y, face, part=5, tone=SILVER, z=None, lift=0.004, x=0.0, **k):
    """앞(1)이나 뒤(-1)의 겉면에 붙이는 표지. v는 앞면이 +z인 평면 조각"""
    at, ok = c.cast([[x, y, face * (c.s["long"] / 2 + 0.1)]], [0, 0, -face], 1.6)
    n, _ = c.slope(at)
    n = n[0]
    side = np.cross([0, 1, 0], n)
    side /= np.linalg.norm(side)
    up = np.cross(n, side)
    w = np.asarray(v) @ np.stack([side, up, n]) + at[0] + n * lift
    c.block(w, f, part, tone, weight=4, far=0, **k)


def antenna(c, z=None, tone=None):
    """지붕 뒤쪽의 지느러미"""
    z = c.s["heel"] + 0.3 if z is None else z
    at, _ = c.cast([[0, c.s["tall"] + 0.1, z]], [0, -1, 0])
    v, f = ball([0, at[0][1] + 0.012, z], [0.022, 0.036, 0.085], 2, 8, 12)
    v[:, 2] -= np.maximum(0, v[:, 1] - at[0][1]) * 1.1
    c.block(v, f, 0 if tone is None else 4, tone or SILVER, far=0)


def spots_of(c, inset=0.0):
    return [(side * (wx - inset), wz, r, 1.0) for wz, r, wx in [(w[0], w[1], w[2] - 0.115) for w in c.wheels] for side in (1, -1)]


# ── 흔한 꼴 ─────────────────────────────────────────────────


def three_box(long, wide, tall, front, rear, r, nose_y=0.68, hood=0.90, cowl=(1.18, 0.97), belt=(0.96, 1.03), boot=(-1.78, 1.07), lip=1.06, peak=-0.2, rake=1.95, slope=2.35, **over):
    """세단의 곡선들. nose_y 보닛 앞 끝의 높이, hood 앞바퀴 위의 보닛, cowl 앞유리 아래 끝 (앞뒤, 높이), belt 옆유리 아랫선의 앞과 뒤 높이, boot 뒷유리 아래 끝 (앞뒤, 높이), lip 트렁크 끝의 높이,
    peak 지붕이 가장 높은 자리, rake와 slope 앞유리와 뒷유리가 1m 오르는 동안 뒤로(앞으로) 가는 길이"""
    L, half = long / 2, wide / 2
    (cz, cy), (bz, by) = cowl, boot
    up = tall - cy
    head = cz - rake * (up - 0.07)  # 앞유리가 지붕을 만나는 자리
    down = tall - by
    heel = bz + slope * (down - 0.12)
    s = dict(
        long=long, half=half, tall=tall, wheels=[[front, r, half - 0.022], [rear, r, half - 0.016]],
        plan=[(L, half * 0.87), (L - 0.36, half * 0.95), (front, half * 0.985), (front - 0.7, half * 0.99), (0, half * 0.993), (rear + 0.4, half * 0.998), (rear, half), (rear - 0.5, half * 0.975), (-L, half * 0.885)],
        shoulder=[(L, nose_y - 0.05), (front, hood - 0.19), (0, belt[0] - 0.2), (rear, belt[1] - 0.17), (-L, lip - 0.18)],
        sill=[(L, 0.24), (-L, 0.26)],
        belt=[(L - 0.3, hood - 0.06), (cz, belt[0] - 0.02), (cz - 0.5, belt[0]), (0, belt[0] + (belt[1] - belt[0]) * 0.35), (rear + 0.5, belt[1] - 0.012), (rear, belt[1]), (-L + 0.3, belt[1] + 0.01)],
        glass=[(cz + 0.2, half - 0.18), (cz - 0.2, half - 0.142), (cz - 0.7, half - 0.112), (0, half - 0.105), (rear + 0.5, half - 0.12), (rear, half - 0.18), (bz - 0.1, half - 0.27)],
        deck=[(L + 0.04, nose_y - 0.05), (L - 0.07, nose_y), (L - 0.24, nose_y + 0.5 * (hood - nose_y)), (front + 0.12, hood - 0.015), (front - 0.12, hood + 0.02), (cz, cy), (cz - 0.3, cy + 0.015), (bz + 0.25, by - 0.012), (bz, by), (-L + 0.22, lip), (-L - 0.04, lip - 0.015)],
        nose=[(0.15, L - 0.20), (0.25, L - 0.09), (0.38, L - 0.03), (0.52, L), (nose_y - 0.02, L - 0.012), (nose_y + 0.09, L - 0.12), (nose_y + 0.24, L - 0.4)],
        tail=[(0.2, -L + 0.24), (0.35, -L + 0.08), (0.55, -L + 0.015), (0.75, -L + 0.005), (lip - 0.13, -L + 0.025), (lip, -L), (lip + 0.12, -L + 0.07)],
        screen=[(cy - 0.12, cz + 0.12 * rake * 1.12), (cy, cz), (cy + up * 0.35, cz - up * 0.35 * rake), (cy + up * 0.7, cz - up * 0.71 * rake), (tall - 0.03, head - 0.12), (tall + 0.02, head - 0.42)],
        back=[(by - 0.12, bz - 0.12 * slope), (by, bz), (by + down * 0.35, bz + down * 0.34 * slope), (by + down * 0.68, bz + down * 0.69 * slope), (tall - 0.05, heel + 0.22), (tall + 0.02, heel + 0.75)],
        roof=[(head + 0.4, tall - 0.13), (head, tall - 0.028), (peak + 0.12, tall - 0.001), (peak - 0.2, tall - 0.002), (heel + 0.15, tall - 0.045), (heel - 0.2, tall - 0.115), (bz, by + 0.06)],
        tumble=0.40, bow=0.24, crown=0.045, screen_bow=0.22, back_bow=0.16, nose_plan=(0.10, 0.24), tail_plan=(0.08, 0.17), tuck=0.07, lean=0.05, header=head, heel=heel,
        round=dict(side=0.11, nose=0.08, tail=0.06, roof=0.12, pillar=0.05, back=0.07, join=0.028),
    )
    turned = {k: over.pop(k) for k in list(over) if k == "round"}
    s.update(over)
    s["round"] = {**s["round"], **turned.get("round", {})}
    return s


def two_box(long, wide, tall, front, rear, r, tail_top=1.15, gate=(-0.05, 0.42), **over):
    """SUV와 해치백의 곡선들. tail_top 뒷유리 아래 끝의 높이, gate 뒷유리의 (아래 끝이 뒤 끝에서 들어온 길이, 위로 가며 더 들어온 길이)"""
    L = long / 2
    low, lean = -L + 0.06 - gate[0], gate[1]
    s = three_box(long, wide, tall, front, rear, r, boot=(low, tail_top), lip=tail_top, slope=lean / max(0.2, tall - 0.1 - tail_top), **over)
    head, z0 = s["header"], low + lean
    if "roof" not in over:
        s["roof"] = [(head + 0.4, tall - 0.14), (head, tall - 0.03), (head - 0.35, tall - 0.002), (head - 0.8, tall - 0.002), (z0 + 0.35, tall - 0.045), (z0, tall - 0.085), (z0 - 0.2, tall - 0.11)]
    if "back" not in over:
        s["back"] = [(tail_top - 0.12, low - 0.04), (tail_top, low), (tail_top + 0.18, low + lean * 0.36), (tall - 0.16, z0 - 0.05), (tall - 0.08, z0 + 0.06), (tall + 0.02, z0 + 0.35)]
    if "deck" not in over:
        d = [q for q in s["deck"] if q[0] > s["wheels"][0][0] - 0.8]
        s["deck"] = [*d, (0.2, s["belt"][3][1] + 0.02), (low + 0.4, tail_top - 0.02), (low, tail_top), (-L - 0.04, tail_top - 0.02)]
    s["glass"] = over.get("glass", [(s["screen"][1][1] + 0.2, wide / 2 - 0.18), (s["screen"][1][1] - 0.2, wide / 2 - 0.145), (s["screen"][1][1] - 0.7, wide / 2 - 0.115), (0, wide / 2 - 0.108), (rear, wide / 2 - 0.125), (low + 0.2, wide / 2 - 0.165), (low - 0.2, wide / 2 - 0.2)])
    return s


def windows(s, rear_cut=0.12, top_gap=0.082, lift=0.022, pillar=0.088, kink=0.0, tip=None, notch=None):
    """옆유리의 윤곽을 앞유리와 지붕과 뒷유리의 곡선에서 셈한다. rear_cut 뒷유리와의 사이(뒤 기둥의 두께), kink 뒤 아래 모서리가 앞으로 꺾인 길이, tip 뒤 끝의 (앞뒤, 높이)를 손으로 정할 때"""
    c = {k: curve(s[k]) for k in ("belt", "roof", "screen", "back", "glass")}
    half = s["half"]
    zs = np.linspace(-s["long"] / 2, s["long"] / 2, 400)
    low = c["belt"](zs) + lift
    top = c["roof"](zs) - top_gap
    side = lambda y, z: (c["glass"](z) - s["tumble"] * (y - c["belt"](z))) / half
    ys = np.linspace(s["tall"] * 0.5, s["tall"], 120)
    fr = np.array([c["screen"](y) - s["screen_bow"] * side(y, c["screen"](y)) ** 2 - 0.06 * side(y, c["screen"](y)) ** 4 - pillar for y in ys])
    re = np.array([c["back"](y) + s["back_bow"] * side(y, c["back"](y)) ** 2 + rear_cut for y in ys])
    order = np.argsort(fr)
    top = np.minimum(top, np.interp(zs, fr[order], ys[order]))
    order = np.argsort(re)
    top = np.minimum(top, np.interp(zs, re[order], ys[order]))
    ok = np.flatnonzero(top > low + 0.02)
    z, hi, lo = zs[ok], top[ok], low[ok]
    if tip:
        cut = z > tip[0]
        z, hi, lo = z[cut], hi[cut], lo[cut]
    pick = np.unique(np.linspace(0, len(z) - 1, 16).round().astype(int))
    upper = [(float(z[i]), float(hi[i])) for i in pick[::-1]]
    lower = [(float(z[i]) + (kink * (1 - k / 3) if k < 3 else 0), float(lo[i])) for k, i in enumerate(pick[::3])]
    return upper + ([tip] if tip else []) + lower


def cabin(s, b=-0.12, roof=None, quarter=None, screen=None, back=None, rim=None, **k):
    """유리들: 앞유리, 뒷유리, 옆유리, 그 사이의 검은 기둥 b. roof면 지붕을 검게 칠한다. rim이면 옆유리 둘레에 그 폭의 테(크롬이나 검정)를 남긴다"""
    side = windows(s, **k)
    cy, tall, half = s["screen"][1][0], s["tall"], s["half"]
    at = lambda y, z: curve(s["glass"])(z) - s["tumble"] * (y - curve(s["belt"])(z))
    w0, w1 = at(cy, s["screen"][1][1]) - 0.045, at(tall - 0.07, s["header"]) - 0.075
    by = s["back"][1][0]
    b0, b1 = at(by + 0.03, s["back"][1][1] + 0.1) - 0.075, at(tall - 0.1, s["back"][3][1]) - 0.1
    out = []
    if roof:
        out.append(dict(view="top", poly=[(-0.1, s["header"] - 0.03), (w1 + 0.045, s["header"] - 0.06), (w1 + 0.03, roof), (-0.1, roof - 0.04)], part=1, tone=DARK, name="roof", round=0.02))
    out += [
        glass(screen or [(-0.1, cy + 0.015), (w0, cy + 0.015), (w1, tall - 0.066), (-0.1, tall - 0.045)], "screen", round=0.03),
        glass(back or [(-0.1, by + 0.035), (b0, by + 0.035), (b1, tall - 0.115), (-0.1, tall - 0.095)], "back", round=0.035),
        glass(side, "side", round=0.012),
    ]
    if b is not None:
        out.append(paint_black([(b + 0.045, cy - 0.1), (b - 0.015, tall), (b - 0.105, tall), (b - 0.045, cy - 0.1)], "side", on=["glass"]))
    if quarter:
        out.append(paint_black([(quarter + 0.012, cy - 0.1), (quarter + 0.012 + 0.05, tall), (quarter - 0.025 + 0.05, tall), (quarter - 0.025, cy - 0.1)], "side", on=["glass"]))
    return out, side


def doors(c, a, b, d, low=0.31, wheel=None):
    """앞문의 앞 금 a, 두 문 사이 b, 뒷문의 뒤 금 d(바퀴집을 돌아 내려간다)"""
    belt, (wz, r, _) = c.c["belt"], c.wheels[1]
    arc = r + 0.115
    turn = [(wz + arc * np.cos(t), r + arc * np.sin(t)) for t in np.linspace(1.15, 0.05, 6)]
    turn = [q for q in turn if q[0] > d - 0.02]
    seams(c, [[(a + 0.02, float(belt(a)) - 0.01), (a + 0.035, float(belt(a)) - 0.2), (a, low + 0.12), (a - 0.05, low)], [(b, float(belt(b)) + 0.02), (b + 0.01, 0.7), (b - 0.01, low)], [(d, float(belt(d)) + 0.015), (d + 0.03, float(belt(d)) - 0.14), *turn, (wz + arc - 0.01, low)], [(a - 0.05, low), (wz + arc - 0.01, low)]])


def hood(c, wide=0.72, front=None):
    z0, z1 = c.s["screen"][1][1] + 0.1, front or c.s["long"] / 2 - 0.13
    seams(c, [], [[(wide, z0), (wide + 0.015, (z0 + z1) / 2), (wide - 0.05, z1 - 0.12), (wide - 0.16, z1)]])


def lid(c, wide, top, low):
    """트렁크의 금"""
    seams(c, [], [], [[(wide, top), (wide - 0.02, (top + low) / 2), (wide - 0.08, low), (0, low)]])


def bars(c, x0, x1, y0, y1, count, slant=0.0, wide=0.011, tone=SILVER, part=5, ridge=0.006, shape=None):
    """그릴의 세로 창살 count 줄(왼쪽 반). shape(x)이면 그 자리의 (아래, 위)"""
    for x in np.linspace(x0, x1, count):
        lo, hi = shape(x) if shape else (y0, y1)
        c.tape([(x, lo), (x + slant, hi)], "front", wide, 0.002, part, tone, sides=(1, -1) if x > 0.004 else (1,), ridge=ridge, weight=2)


def rows(c, ys, x, wide=0.01, tone=SILVER, part=5, ridge=0.005, view="front", shape=None):
    """가로 창살. shape(y)이면 그 높이에서 한가운데부터의 반 폭"""
    for y in ys:
        c.tape([(0, y), (shape(y) if shape else x, y)], view, wide, 0.002, part, tone, ridge=ridge, weight=2)


def soft_line(line, r):
    return soft(line, r)


def under(low=0.255, tone=BLACK):
    return paint_black([(3, 0.1), (3, low), (-3, low + 0.015), (-3, 0.1)], "side", tone=tone)


# ── 테슬라 ──────────────────────────────────────────────────


def tesla_t(k=0.045):
    """T 엠블럼"""
    return slab([(-k, k * 0.95), (-k * 0.5, k * 1.12), (0, k * 1.17), (k * 0.5, k * 1.12), (k, k * 0.95), (k * 0.86, k * 0.62), (k * 0.36, k * 0.72), (k * 0.3, k * 0.6), (0, -k * 1.15), (-k * 0.3, k * 0.6), (-k * 0.36, k * 0.72), (-k * 0.86, k * 0.62)], 0.003)


@car
def model3():
    s = dict(
        long=4.72, half=0.925, tall=1.441,
        wheels=[[1.515, 0.336, 0.905], [-1.36, 0.336, 0.912]],
        plan=[(2.36, 0.80), (2.0, 0.875), (1.5, 0.908), (0.8, 0.915), (0, 0.918), (-0.8, 0.922), (-1.4, 0.925), (-1.9, 0.905), (-2.36, 0.83)],
        shoulder=[(2.3, 0.60), (1.5, 0.69), (0, 0.72), (-1.3, 0.80), (-2.3, 0.84)],
        sill=[(2.4, 0.24), (-2.4, 0.26)],
        belt=[(2.0, 0.80), (1.1, 0.93), (0.7, 0.955), (0, 0.975), (-0.8, 1.0), (-1.4, 1.03), (-1.9, 1.05)],
        glass=[(1.3, 0.74), (1.0, 0.775), (0.5, 0.805), (0, 0.815), (-0.8, 0.795), (-1.4, 0.735), (-1.9, 0.64)],
        deck=[(2.40, 0.60), (2.30, 0.665), (2.15, 0.74), (1.9, 0.82), (1.5, 0.905), (1.1, 0.965), (0.8, 0.98), (-1.5, 1.05), (-1.8, 1.075), (-2.1, 1.085), (-2.28, 1.09), (-2.4, 1.08)],
        nose=[(0.15, 2.17), (0.25, 2.27), (0.38, 2.335), (0.52, 2.36), (0.64, 2.345), (0.75, 2.25), (0.9, 2.0)],
        tail=[(0.2, -2.12), (0.35, -2.26), (0.6, -2.325), (0.85, -2.325), (1.0, -2.345), (1.08, -2.35), (1.2, -2.30)],
        screen=[(0.85, 1.30), (0.97, 1.10), (1.1, 0.86), (1.25, 0.555), (1.38, 0.25), (1.46, 0.0)],
        back=[(0.95, -2.12), (1.08, -1.83), (1.18, -1.56), (1.28, -1.25), (1.37, -0.88), (1.45, -0.4)],
        roof=[(0.7, 1.36), (0.35, 1.405), (0.0, 1.437), (-0.3, 1.441), (-0.7, 1.415), (-1.1, 1.345), (-1.5, 1.23), (-1.9, 1.09)],
        tumble=0.40, bow=0.28, crown=0.05, screen_bow=0.26, back_bow=0.20,
        nose_plan=(0.13, 0.30), tail_plan=(0.10, 0.20), tuck=0.075, lean=0.05,
        ridges=[([(1.1, 0.60), (1.6, 0.60), (2.2, 0.50)], 0.010, 0.10)],
        creases=[([(1.0, 0.47), (0, 0.44), (-0.95, 0.46)], 0.012, 0.16, 0.05)],
        round=dict(side=0.13, nose=0.10, tail=0.07, roof=0.12, pillar=0.05, back=0.08, join=0.03),
    )
    side = [(0.93, 0.965), (0.60, 1.14), (0.28, 1.29), (0.02, 1.358), (-0.35, 1.372), (-0.75, 1.335), (-1.08, 1.245), (-1.40, 1.10), (-1.34, 1.055), (-0.8, 1.025), (0, 0.997)]
    s["areas"] = [
        paint_black([(-0.1, 1.40), (0.57, 1.36), (0.62, 1.05), (0.7, -3), (-0.1, -3)], "top", name="top", only=lambda v, n: (v[:, 2] > -1.7) & (v[:, 2] < 0.40) & (v[:, 1] > 1.06) & (np.abs(v[:, 0]) < 0.585 - 0.03 * ((v[:, 2] + 0.3) / 1.2) ** 2)) | dict(part=1, tone=DARK),
        glass([(-0.1, 0.985), (0.70, 0.985), (0.655, 1.12), (0.50, 1.40), (-0.1, 1.42)], "screen", round=0.03),
        glass([(-0.1, 1.09), (0.62, 1.09), (0.57, 1.24), (0.53, 1.42), (-0.1, 1.45)], "back", round=0.03),
        glass(side, "side", round=0.02),
        paint_black([(-0.095, 0.9), (-0.155, 1.42), (-0.245, 1.42), (-0.185, 0.9)], "side", on=["glass"]),
        paint_black([(2.6, 0.1), (2.6, 0.245), (-2.6, 0.262), (-2.6, 0.1)], "side", tone=BLACK),
        paint_black([(-0.1, 0.1), (1.6, 0.1), (1.6, 0.21), (0.86, 0.225), (0.70, 0.235), (0.62, 0.345), (0.42, 0.36), (-0.1, 0.36)], "front", tone=BLACK, deep=0.02, round=0.01),
        lamp([(0.43, 0.617), (0.47, 0.652), (0.72, 0.705), (1.05, 0.788), (1.13, 0.778), (1.06, 0.735), (0.88, 0.672), (0.66, 0.627)]),
        paint_black([(-0.1, 0.1), (1.6, 0.1), (1.3, 0.24), (0.82, 0.30), (0.66, 0.42), (-0.1, 0.43)], "rear", tone=BLACK),
        lamp([(0.40, 0.915), (0.46, 0.985), (0.95, 1.0), (1.17, 0.965), (1.10, 0.845), (0.78, 0.815), (0.56, 0.86)], "rear", SMOKE, 7),
    ]
    c = Car(s).build()
    c.tape([(0.47, 0.645), (0.72, 0.695), (1.04, 0.775)], "front", 0.016, 0.002, 6, WHITE, far=1)
    c.tape([(0.47, 0.925), (0.52, 0.968), (0.95, 0.98), (1.13, 0.95), (1.07, 0.865), (0.82, 0.84)], "rear", 0.022, 0.002, 7, RED, far=2)
    c.tape([(-0.17, 0.862), (0.17, 0.862)], "rear", 0.024, 0.002, 5, SILVER, sides=(1,))
    seams(c, [[(0.93, 0.965), (0.955, 0.80), (0.90, 0.45), (0.84, 0.30)], [(-0.185, 0.99), (-0.175, 0.70), (-0.20, 0.30)], [(0.84, 0.30), (-0.20, 0.30), (-0.86, 0.31)], [(-1.14, 1.04), (-1.10, 0.86), (-0.98, 0.70), (-0.90, 0.55), (-0.86, 0.31)]],
          [[(0.735, 1.02), (0.76, 1.4), (0.74, 1.9), (0.66, 2.14)]], [[(0.60, 1.08), (0.56, 1.0), (0.44, 0.93), (0.40, 0.80), (0, 0.79)]])
    handles(c, [(0.02, 0.86), (-0.94, 0.885)], flush=True)
    mirrors(c, 0.72, 0.985, 0.125)
    plates(c, 0.50, 0.70)
    badge(c, *tesla_t(0.036), 0.615, 1)
    dark = (0.17, 0.17, 0.18)
    return c, dict(count=5, rim=0.72, tone=dark, dish=0.012, lip=(0.32, 0.32, 0.34), spoke=[(bar(0.12, 0.70, 0.18, 0.34, 0.0), dark), (bar(0.30, 0.70, 0.03, 0.055, 0.25, 0.36), STEEL)])


@car
def modely():
    s = two_box(4.751, 1.92, 1.624, 1.49, -1.40, 0.36, nose_y=0.80, hood=1.0, cowl=(1.22, 1.075), belt=(1.07, 1.14), peak=-0.2, rake=1.72, tail_top=1.19, gate=(0.0, 1.0),
        roof=[(0.75, 1.50), (0.35, 1.575), (0.0, 1.615), (-0.35, 1.624), (-0.8, 1.60), (-1.2, 1.53), (-1.6, 1.425), (-2.0, 1.29), (-2.25, 1.19)],
        back=[(1.05, -2.30), (1.19, -2.13), (1.28, -1.94), (1.38, -1.70), (1.48, -1.38), (1.58, -0.95), (1.64, -0.5)],
        creases=[([(1.0, 0.52), (0, 0.49), (-0.95, 0.51)], 0.012, 0.16, 0.05)], flare=(0.022, 0.11), round=dict(side=0.14, nose=0.12, tail=0.07))
    panes, side = cabin(s, -0.13, roof=-1.72, rear_cut=0.13, top_gap=0.088, kink=0.0)
    s["areas"] = [
        *panes,
        under(0.29),
        paint_black([(-0.1, 0.1), (1.7, 0.1), (1.7, 0.25), (0.92, 0.27), (0.80, 0.40), (0.60, 0.42), (0.5, 0.37), (-0.1, 0.37)], "front", tone=BLACK, deep=0.02),
        lamp([(0.62, 0.585), (0.66, 0.655), (0.94, 0.675), (1.0, 0.62), (0.94, 0.56), (0.68, 0.55)], tone=(0.3, 0.31, 0.33)),
        paint_black([(-0.1, 0.1), (1.7, 0.1), (1.35, 0.27), (0.85, 0.36), (0.7, 0.47), (-0.1, 0.48)], "rear", tone=BLACK),
        paint_black([(-0.1, 0.985), (0.92, 0.985), (1.22, 1.03), (1.22, 1.06), (0.9, 1.04), (-0.1, 1.04)], "rear", tone=(0.06, 0.02, 0.022)),
    ]
    c = Car(s).build()
    c.tape([(0, 0.795), (0.45, 0.795), (0.85, 0.81), (1.12, 0.845)], "front", 0.022, 0.003, 6, WHITE, far=2)
    c.tape([(0.68, 0.64), (0.92, 0.655)], "front", 0.012, 0.002, 6, WHITE, far=0)
    c.tape([(0, 1.012), (0.9, 1.012), (1.2, 1.045)], "rear", 0.026, 0.003, 7, RED, far=2)
    c.tape([(-0.16, 0.93), (0.16, 0.93)], "rear", 0.022, 0.002, 5, SILVER, sides=(1,))
    doors(c, 0.86, -0.15, -1.17, 0.34)
    hood(c, 0.76, 2.2)
    lid(c, 0.62, 1.15, 0.72)
    handles(c, [(0.03, 0.965), (-0.96, 0.99)], flush=True)
    mirrors(c, 0.74, 1.115, 0.125)
    plates(c, 0.52, 0.80)
    badge(c, *tesla_t(0.038), 0.72, 1)
    dark = (0.15, 0.15, 0.16)
    return c, dict(count=5, rim=0.72, tone=dark, dish=0.015, lip=(0.3, 0.3, 0.32), spoke=[(bar(0.1, 0.70, 0.15, 0.17, 0.0, 0.1), dark), (bar(0.25, 0.70, 0.05, 0.09, -0.14, -0.2), (0.42, 0.42, 0.44))])


@car
def cybertruck():
    """접은 강철판: 곡선 없이 평면들이 만난다"""
    L = 2.84
    line = lambda a, b, q: (b[0] - a[0], b[1] - a[1], q)  # 옆에서 본 두 점을 잇는 평면

    def plane(a, b, z, y):  # a에서 b로 갈 때 오른쪽이 안
        dz, dy = b[0] - a[0], b[1] - a[1]
        return ((z - a[0]) * -dy + (y - a[1]) * dz) / np.hypot(dz, dy)

    def solid(p):
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        r = 0.012
        prow, apex, stern = (2.79, 0.985), (0.40, 1.79), (-2.80, 1.265)
        f = smax(-plane(prow, apex, z, y), -plane(apex, stern, z, y), 0.02)
        f = smax(f, -plane((2.86, 0.55), prow, z, y), r)
        f = smax(f, -plane((2.55, 0.33), (2.86, 0.55), z, y), r)
        f = smax(f, -plane(stern, (-2.74, 0.62), z, y), r)
        f = smax(f, -plane((-2.80, 0.62), (-2.5, 0.42), z, y), r)
        crease = 1.02 + (0.6 - z) * 0.022
        wide = 1.012 - 0.030 * np.maximum(0, z - 1.6) ** 1.2 - 0.012 * np.maximum(0, -z - 1.9)
        up, down = np.maximum(0, y - crease), np.maximum(0, crease - y)
        k = 0.47
        f = smax(f, (x - (wide - k * (y - crease))) / np.hypot(1, k), r)
        f = smax(f, (x - (wide - 0.10 * (crease - y))) / np.hypot(1, 0.1), r)
        return smax(f, 0.42 - y, r)

    def arch(dz, y, r):  # 각진 바퀴집
        return inside(np.stack([dz, y], 1), [(-0.62, 0.2), (-0.56, 0.62), (-0.30, 0.955), (0.30, 0.955), (0.56, 0.62), (0.62, 0.2)])

    s = dict(long=2 * L, half=1.016, tall=1.79, wheels=[[1.80, 0.447, 0.985], [-1.835, 0.447, 0.985]], solid=solid, arch=arch, nose=[(0.3, 2.86), (0.6, 2.86)], tail=[(0.3, -2.80), (0.6, -2.80)], middle=0.4, belt=[(3, 1.1), (-3, 1.1)], roof=[(-3, 1.2), (0.4, 1.79), (3, 0.9)])
    ring = lambda wz: [(wz - 0.72, 0.2), (wz - 0.655, 0.66), (wz - 0.35, 1.035), (wz + 0.35, 1.035), (wz + 0.655, 0.66), (wz + 0.72, 0.2)]
    s["areas"] = [
        paint_black([(3, 0.1), (3, 0.50), (2.5, 0.50), (-2.6, 0.52), (-3, 0.62), (-3, 0.1)], "side", tone=DARK),
        paint_black(ring(1.80), "side", tone=DARK), paint_black(ring(-1.835), "side", tone=DARK),
        dict(view="top", poly=[(-0.1, 2.08), (0.80, 1.86), (0.605, 0.44), (-0.1, 0.44)], part=1, tone=DARK, name="glass"),
        dict(view="top", poly=[(-0.1, 0.37), (0.60, 0.37), (0.70, -0.95), (-0.1, -0.95)], part=1, tone=DARK, name="glass"),
        paint_black([(-0.1, -1.02), (0.70, -1.02), (0.80, -2.70), (-0.1, -2.70)], "top", tone=(0.09, 0.09, 0.1)),
        glass([(1.66, 1.12), (0.42, 1.70), (-0.98, 1.475), (-1.10, 1.17), (-0.2, 1.155), (1.0, 1.125)], "side"),
        paint_black([(-0.03, 1), (-0.12, 1.8), (-0.21, 1.8), (-0.12, 1)], "side", on=["glass"]),
        paint_black([(-0.1, 0.1), (1.6, 0.1), (1.6, 0.545), (0.9, 0.545), (0.8, 0.60), (-0.1, 0.60)], "front", tone=DARK),
        lamp([(0.44, 0.625), (0.44, 0.665), (0.82, 0.675), (0.87, 0.64), (0.82, 0.618)], round=0.0),
        paint_black([(-0.1, 0.1), (1.6, 0.1), (1.6, 0.66), (0.9, 0.66), (0.86, 0.70), (-0.1, 0.70)], "rear", tone=DARK),
        paint_black([(-0.1, 1.165), (1.4, 1.165), (1.4, 1.225), (-0.1, 1.225)], "rear", tone=(0.07, 0.02, 0.022)),
    ]
    c = Car(s).build(0.0125)
    c.tape([(0, 0.955), (0.90, 0.955), (0.985, 0.955)], "front", 0.026, 0.003, 6, WHITE, far=2)
    c.tape([(0.46, 0.648), (0.82, 0.654)], "front", 0.016, 0.003, 6, WHITE, far=1)
    c.tape([(0, 1.195), (1.08, 1.195)], "rear", 0.030, 0.003, 7, RED, far=2)
    seams(c, [[(1.18, 1.10), (1.16, 0.75), (1.05, 0.53)], [(-0.09, 1.15), (-0.07, 0.53)], [(-1.16, 1.16), (-1.14, 0.53)], [(1.05, 0.53), (-1.14, 0.53)]], [[(0.86, 1.9), (0.9, 2.55)], [(0, 2.1), (0.86, 1.95)]], [[(0.80, 1.16), (0.80, 0.71)]], 0.009)
    for z in np.linspace(-1.2, -2.6, 9):  # 짐칸 덮개의 살
        c.tape([(0, z), (0.70 + (-1.02 - z) * 0.058, z)], "top", 0.012, 0.002, 4, (0.02, 0.02, 0.022))
    mirrors(c, 1.18, 1.20, 0.17, (0.10, 0.085, 0.06), tone=GLOSS)
    c.tape([(0, 2.05), (0.10, 1.35), (0.16, 0.75)], "top", 0.03, 0.004, 4, GLOSS, sides=(1,), weight=1)  # 하나뿐인 커다란 와이퍼
    plates(c, 0.74, 0.86)
    dark = (0.13, 0.13, 0.14)
    return c, dict(count=7, rim=0.66, wide=0.29, tone=dark, dish=0.0, lip=(0.2, 0.2, 0.21), spoke=[(bar(0.05, 0.62, 0.06, 0.42), dark), (bar(0.42, 0.60, 0.10, 0.16), (0.36, 0.36, 0.38))])


# ── 롤스로이스 ──────────────────────────────────────────────


@car
def rollsroyce():
    """고스트: 신전 같은 그릴과 길고 높은 보닛, 앞뒤가 마주 열리는 문"""
    s = three_box(5.546, 1.99, 1.571, 1.86, -1.435, 0.385, nose_y=0.985, hood=1.075, cowl=(0.98, 1.125), belt=(1.075, 1.10), boot=(-1.98, 1.135), lip=1.075, peak=-0.35, rake=1.62, slope=1.95,
        nose=[(0.15, 2.63), (0.25, 2.70), (0.4, 2.745), (0.6, 2.768), (0.85, 2.768), (0.98, 2.745), (1.08, 2.60), (1.2, 2.3)],
        deck=[(2.83, 0.955), (2.72, 0.985), (2.5, 1.025), (1.86, 1.075), (1.3, 1.105), (0.98, 1.125), (0.7, 1.13), (-1.7, 1.13), (-1.98, 1.135), (-2.45, 1.09), (-2.65, 1.05), (-2.83, 0.99)],
        nose_plan=(0.05, 0.17), tail_plan=(0.05, 0.15), tuck=0.04, lean=0.035, tumble=0.36, flare=(0.012, 0.10), crown=0.035,
        creases=[([(2.3, 0.93), (0, 0.945), (-2.4, 0.96)], 0.010, 0.05, 0.12)], round=dict(side=0.10, nose=0.07, tail=0.07, roof=0.11))
    grille = lambda f, p: smin(f, smax(smax(np.abs(p[:, 0]) - 0.345, np.abs(p[:, 1] - 0.745) - 0.255, 0.02), np.abs(p[:, 2] - 2.60) - 0.195, 0.02), 0.01)
    s["tools"] = [grille]
    panes, side = cabin(s, -0.27, quarter=-1.44, rear_cut=0.17, top_gap=0.085, kink=0.05)
    s["areas"] = [
        *panes, under(0.27, DARK),
        dict(view="front", poly=[(-0.1, 0.50), (0.345, 0.50), (0.345, 0.998), (-0.1, 0.998)], part=5, tone=SILVER, name="frame", only=lambda v, n: v[:, 2] > 2.70),
        paint_black([(-0.1, 0.535), (0.312, 0.535), (0.312, 0.955), (-0.1, 0.955)], "front", tone=(0.05, 0.05, 0.055), deep=0.03, on=["frame"]),
        lamp([(0.50, 0.735), (0.50, 0.875), (0.90, 0.895), (1.02, 0.885), (1.02, 0.745)], round=0.022),
        paint_black([(-0.1, 0.24), (0.62, 0.24), (0.62, 0.40), (-0.1, 0.40)], "front", tone=BLACK, deep=0.02, round=0.02),
        paint_black([(0.70, 0.27), (0.74, 0.42), (1.02, 0.44), (1.04, 0.30)], "front", tone=BLACK, deep=0.02, round=0.02),
        lamp([(0.74, 0.735), (0.72, 1.0), (0.94, 1.0), (1.05, 0.985), (1.05, 0.745)], "rear", SMOKE, 7, round=0.03),
        paint_black([(-0.1, 0.2), (0.80, 0.2), (0.80, 0.33), (-0.1, 0.33)], "rear", tone=BLACK, round=0.02),
    ]
    c = Car(s).build()
    for x in np.linspace(0, 0.295, 12):  # 신전의 기둥 같은 세로 창살
        for sx in ((1,) if x < 0.01 else (1, -1)):
            c.block(*box([sx * x, 0.745, 2.788], [0.011, 0.42, 0.022]), 5, SILVER, weight=2, far=1)
    c.block(*box([0, 0.745, 2.758], [0.60, 0.41, 0.004]), 4, (0.12, 0.12, 0.125), far=2)
    c.tape([(0.525, 0.765), (0.525, 0.86), (0.88, 0.876), (1.0, 0.868), (1.0, 0.765), (0.525, 0.755)], "front", 0.017, 0.003, 6, WHITE, far=1)
    c.tape([(0.77, 0.77), (0.755, 0.965), (0.93, 0.968), (1.02, 0.955), (1.02, 0.78), (0.77, 0.765)], "rear", 0.022, 0.003, 7, RED, far=2)
    c.tape([(0, 0.415), (0.64, 0.415)], "front", 0.014, 0.003, 5, SILVER, ridge=0.004)
    c.tape([(0, 1.02), (0.70, 1.01)], "rear", 0.022, 0.003, 5, SILVER, ridge=0.004)
    doors(c, 0.68, -0.30, -1.23, 0.32)
    c.loop(dict(poly=side, view="side", round=0.01), wide=0.017, high=0.003, part=5, tone=SILVER, ridge=0.004)
    seams(c, [], [[(0.30, 2.72), (0.34, 2.0), (0.62, 1.1)], [(0.36, 2.70), (0.80, 2.3), (0.86, 1.6), (0.84, 1.06)]], [[(0.70, 1.09), (0.69, 0.80), (0.60, 0.52), (0, 0.52)]])
    handles(c, [(-0.13, 0.985), (-0.50, 0.985)], SILVER, 0.24)
    mirrors(c, 0.60, 1.135, 0.14, (0.105, 0.075, 0.075))
    plates(c, 0.45, 0.68)
    c.tape([(2.0, 0.42), (-1.0, 0.42)], "side", 0.012, 0.003, 5, SILVER, ridge=0.003)
    # 보닛 끝에 앞으로 몸을 숙인 날개옷의 조각상
    lean = np.array([[1, 0, 0], [0, 0.82, -0.57], [0, 0.57, 0.82]])
    for mid, size in (((0, 1.022, 2.68), (0.02, 0.014, 0.02)), ((0, 1.065, 2.69), (0.012, 0.045, 0.014)), ((0, 1.112, 2.712), (0.0085, 0.010, 0.0095))):
        c.block(*ball(mid, size, 2, 8, 10, lean), 5, SILVER, weight=6, far=0)
    for sx in (1, -1):
        v, f = slab([(0, 0), (0.052 * sx, 0.052), (0.062 * sx, 0.030), (0.040 * sx, 0.0), (0, -0.030)], 0.004)
        turn = np.array([[0.75, 0, 0.66 * sx], [0, 1, 0], [-0.66 * sx, 0, 0.75]])
        c.block(v @ turn.T @ lean.T + [0, 1.085, 2.69], f, 5, SILVER, weight=6, far=0)
    v, f = slab([(-0.016, -0.026), (0.016, -0.026), (0.016, 0.026), (-0.016, 0.026)], 0.003)
    badge(c, v, f, 0.94, 1, tone=(0.12, 0.13, 0.2))
    badge(c, v, f, 0.93, -1, tone=(0.12, 0.13, 0.2))
    return c, dict(count=10, rim=0.76, wide=0.27, tone=SILVER, dish=0.02, deep=0.025, spoke=[(bar(0.13, 0.74, 0.075, 0.125), None)], cap=(0.12, 0.13, 0.2))


# ── 일본 차 ────────────────────────────────────────────────


def ovals(k, *parts):
    """타원 고리들 [가로, 세로, 두께, x, y]을 한 조각으로"""
    vs, fs, at = [], [], 0
    for a, b, w, x, y in parts:
        v, f = hoop(a * k, b * k, w * k, 0.004, 26)
        vs.append(v + [x * k, y * k, 0])
        fs.append(f + at)
        at += len(v)
    return np.vstack(vs), np.vstack(fs)


@car
def camry():
    """캠리(2024~): 망치머리상어 같은 앞모습, ㄷ자 주간등, 아래를 가득 채운 사다리꼴 그릴"""
    s = three_box(4.92, 1.84, 1.445, 1.485, -1.34, 0.336, nose_y=0.735, hood=0.90, cowl=(1.20, 0.985), belt=(0.965, 1.055), boot=(-1.80, 1.09), lip=1.085, rake=1.98, slope=2.3,
        creases=[([(1.7, 0.80), (0.4, 0.80), (-1.0, 0.845), (-2.2, 0.90)], 0.014, 0.05, 0.14), ([(0.9, 0.40), (-0.95, 0.44)], 0.010, 0.10, 0.04)], flare=(0.02, 0.10), nose_plan=(0.10, 0.26))
    panes, side = cabin(s, -0.14, quarter=-1.20, rear_cut=0.10, kink=0.06)
    s["areas"] = [
        *panes, under(0.25),
        paint_black([(-0.1, 0.20), (0.90, 0.20), (0.93, 0.27), (0.70, 0.515), (-0.1, 0.515)], "front", tone=BLACK, deep=0.025, round=0.02),
        lamp([(0.50, 0.655), (0.44, 0.705), (0.86, 0.755), (1.22, 0.815), (1.30, 0.80), (1.10, 0.70), (0.84, 0.645)]),
        paint_black([(-0.1, 0.672), (0.50, 0.672), (0.47, 0.695), (-0.1, 0.695)], "front", tone=GLOSS),
        paint_black([(0.92, 0.33), (0.96, 0.53), (1.06, 0.56), (1.05, 0.34)], "front", tone=BLACK, deep=0.015, round=0.01),
        lamp([(0.46, 0.865), (0.44, 0.965), (0.88, 0.985), (1.22, 0.965), (1.18, 0.87), (0.80, 0.83)], "rear", SMOKE, 7),
        paint_black([(-0.1, 0.2), (1.0, 0.2), (0.86, 0.36), (0.72, 0.42), (-0.1, 0.42)], "rear", tone=BLACK, round=0.02),
    ]
    c = Car(s).build()
    c.tape([(1.20, 0.795), (0.85, 0.738), (0.52, 0.692)], "front", 0.014, 0.003, 6, WHITE, far=1)
    c.tape([(0.86, 0.735), (0.80, 0.690), (0.88, 0.665), (1.08, 0.715)], "front", 0.014, 0.003, 6, WHITE, far=1)
    rows(c, np.linspace(0.245, 0.475, 7), 0, 0.012, (0.16, 0.16, 0.17), 4, 0.006, shape=lambda y: 0.905 - max(0, y - 0.27) * 0.92)
    c.tape([(1.17, 0.945), (0.86, 0.96), (0.50, 0.945), (0.52, 0.88), (0.82, 0.852), (1.14, 0.885)], "rear", 0.020, 0.003, 7, RED, far=2)
    c.tape([(0, 0.93), (0.44, 0.93)], "rear", 0.014, 0.003, 5, SILVER)
    doors(c, 0.86, -0.17, -1.13)
    c.loop(dict(poly=side, view="side", round=0.01), wide=0.012, high=0.002, part=4, tone=GLOSS)
    hood(c, 0.72, 2.33)
    lid(c, 0.62, 1.09, 0.76)
    handles(c, [(0.0, 0.865), (-0.98, 0.90)])
    mirrors(c, 0.74, 1.02, 0.125)
    plates(c, 0.335, 0.62)
    badge(c, *ovals(0.058, (1, 0.66, 0.13, 0, 0), (0.36, 0.62, 0.11, 0, 0.0), (0.68, 0.28, 0.11, 0, 0.33)), 0.70, 1)
    badge(c, *ovals(0.052, (1, 0.66, 0.13, 0, 0), (0.36, 0.62, 0.11, 0, 0.0), (0.68, 0.28, 0.11, 0, 0.33)), 0.985, -1)
    antenna(c)
    return c, dict(count=5, rim=0.71, tone=STEEL, dish=0.02, spoke=[(bar(0.13, 0.70, 0.075, 0.095, 0.03, 0.115), None), (bar(0.13, 0.70, 0.075, 0.095, -0.03, -0.115), None), (bar(0.3, 0.70, 0.02, 0.11), DARK)])


def lexus_l(k):
    v, f = ovals(k, (1, 0.72, 0.13, 0, 0))
    w, g = slab([(0.12 * k, 0.52 * k), (-0.42 * k, -0.40 * k), (0.62 * k, -0.40 * k), (0.70 * k, -0.24 * k), (-0.12 * k, -0.24 * k), (0.30 * k, 0.52 * k)], 0.004)
    return np.vstack([v, w]), np.vstack([f, g + len(v)])


@car
def lexuses():
    """ES 300h: 모래시계 같은 스핀들 그릴, 화살촉 주간등, L자 미등, 뒤로 길게 눕는 지붕"""
    s = three_box(4.975, 1.865, 1.445, 1.49, -1.38, 0.341, nose_y=0.72, hood=0.90, cowl=(1.16, 0.975), belt=(0.955, 1.055), boot=(-1.88, 1.10), lip=1.10, rake=2.0, slope=2.65, peak=-0.18,
        creases=[([(1.8, 0.78), (0.3, 0.77), (-1.0, 0.82), (-2.2, 0.92)], 0.014, 0.06, 0.16), ([(0.9, 0.36), (-1.0, 0.42)], 0.012, 0.10, 0.04)], flare=(0.018, 0.10), nose_plan=(0.11, 0.24),
        nose=[(0.15, 2.29), (0.25, 2.40), (0.38, 2.455), (0.5, 2.487), (0.62, 2.475), (0.72, 2.435), (0.82, 2.33), (0.96, 2.05)])
    panes, side = cabin(s, -0.14, quarter=-1.30, rear_cut=0.12, kink=0.08)
    spindle = [(-0.1, 0.20), (0.50, 0.20), (0.56, 0.24), (0.335, 0.52), (0.31, 0.56), (0.40, 0.70), (0.37, 0.735), (-0.1, 0.735)]
    s["areas"] = [
        *panes, under(0.25),
        paint_black(spindle, "front", tone=(0.055, 0.055, 0.06), deep=0.03, round=0.015),
        lamp([(0.50, 0.625), (0.47, 0.70), (0.66, 0.735), (0.98, 0.79), (1.28, 0.825), (1.20, 0.745), (0.98, 0.665), (0.72, 0.64)]),
        paint_black([(0.72, 0.29), (0.86, 0.47), (1.06, 0.55), (1.08, 0.40), (0.98, 0.30)], "front", tone=BLACK, deep=0.02, round=0.015),
        lamp([(0.42, 0.93), (0.40, 0.985), (0.82, 1.005), (1.24, 0.985), (1.30, 0.94), (1.02, 0.79), (0.86, 0.80), (0.78, 0.905)], "rear", SMOKE, 7),
        paint_black([(-0.1, 0.2), (0.78, 0.2), (0.70, 0.33), (-0.1, 0.33)], "rear", tone=BLACK, round=0.02),
        dict(view="rear", poly=[(0.80, 0.27), (0.76, 0.345), (0.96, 0.375), (0.98, 0.30)], part=5, tone=STEEL, round=0.012),
    ]
    c = Car(s).build()
    edge = lambda x: (0.215, 0.715) if x < 0.315 else (0.215, max(0.24, 0.52 - (x - 0.335) * 1.25))
    bars(c, 0.0, 0.46, 0, 0, 12, 0, 0.012, (0.5, 0.51, 0.53), 5, 0.006, shape=edge)
    c.tape(soft_line([(0, 0.74), (0.37, 0.74), (0.405, 0.70), (0.315, 0.56), (0.34, 0.52), (0.565, 0.24), (0.50, 0.195), (0, 0.195)], 0.015), "front", 0.022, 0.004, 5, SILVER, ridge=0.006, far=1, weight=3)
    c.tape([(1.20, 0.76), (0.98, 0.685), (0.72, 0.655), (0.54, 0.640), (0.66, 0.662)], "front", 0.014, 0.003, 6, WHITE, far=1)
    for x in (0.60, 0.74, 0.88):
        c.tape([(x, 0.70 + (x - 0.6) * 0.17), (x + 0.075, 0.714 + (x - 0.6) * 0.17)], "front", 0.034, 0.003, 6, WHITE)
    c.tape([(0.46, 0.96), (0.82, 0.975), (1.22, 0.955), (0.98, 0.82), (0.88, 0.82)], "rear", 0.020, 0.003, 7, RED, far=2)
    c.tape([(0, 0.955), (0.42, 0.955)], "rear", 0.014, 0.003, 5, SILVER)
    doors(c, 0.83, -0.17, -1.17)
    c.loop(dict(poly=side, view="side", round=0.01), wide=0.013, high=0.002, part=5, tone=SILVER, ridge=0.003)
    hood(c, 0.70, 2.30)
    lid(c, 0.60, 1.10, 0.74)
    handles(c, [(0.0, 0.86), (-1.0, 0.90)], SILVER)
    mirrors(c, 0.70, 1.015, 0.13)
    plates(c, 0.36, 0.63)
    badge(c, *lexus_l(0.066), 0.625, 1)
    badge(c, *lexus_l(0.05), 1.03, -1)
    antenna(c)
    return c, dict(count=10, rim=0.72, tone=SILVER, dish=0.025, spoke=[(bar(0.13, 0.71, 0.05, 0.07, 0.0, 0.03), None), (bar(0.45, 0.71, 0.015, 0.05, 0.03, -0.055), DARK)])


# ── 독일 차 ────────────────────────────────────────────────


def star(k):
    """세 꼭지 별과 고리"""
    pts = []
    for i in range(3):
        a, b = np.pi / 2 + i * 2 * np.pi / 3, np.pi / 2 + (i + 0.5) * 2 * np.pi / 3
        pts += [(np.cos(a) * k * 0.97, np.sin(a) * k * 0.97), (np.cos(b) * k * 0.15, np.sin(b) * k * 0.15)]
    v, f = slab(pts, 0.006)
    w, g = hoop(k * 1.06, k * 1.06, k * 0.13, 0.006, 30)
    return np.vstack([v, w]), np.vstack([f, g + len(v)])


def roundel(c, y, face, k=0.041):
    """검은 테 안에 푸른색과 흰색이 엇갈린 둥근 표지"""
    disc = lambda r, a, b, z: ([(0, 0, z), *[(np.cos(t) * r, np.sin(t) * r, z) for t in np.linspace(a, b, 9)]], [(0, i, i + 1) for i in range(1, 9)])
    for i in range(4):
        v, f = disc(k * 0.66, i * np.pi / 2, (i + 1) * np.pi / 2, 0.004)
        badge(c, np.array(v), np.array(f), y, face, 4, (0.03, 0.30, 0.62) if i % 2 else (0.92, 0.93, 0.94))
    badge(c, *hoop(k, k, k * 0.34, 0.003, 26), y, face, 4, GLOSS)
    badge(c, *hoop(k * 1.05, k * 1.05, k * 0.07, 0.005, 26), y, face, 5, SILVER)


@car
def bmw5():
    """5시리즈(G30): 두 콩팥 그릴, 천사눈, L자 미등"""
    s = three_box(4.963, 1.868, 1.479, 1.60, -1.375, 0.350, nose_y=0.745, hood=0.93, cowl=(1.02, 1.01), belt=(0.975, 1.045), boot=(-1.86, 1.105), lip=1.095, peak=-0.35, rake=1.88, slope=2.2,
        creases=[([(1.8, 0.86), (0.4, 0.855), (-1.0, 0.885), (-2.25, 0.945)], 0.013, 0.05, 0.12), ([(1.0, 0.40), (-1.0, 0.42)], 0.012, 0.12, 0.04)], flare=(0.018, 0.10), nose_plan=(0.10, 0.22),
        ridges=[([(1.05, 0.40), (1.7, 0.36), (2.4, 0.26)], 0.010, 0.05)])
    panes, side = cabin(s, -0.28, quarter=-1.36, rear_cut=0.12, kink=0.13)
    s["areas"] = [
        *panes, under(0.25),
        dict(view="front", poly=[(0.018, 0.555), (0.018, 0.76), (0.06, 0.785), (0.345, 0.765), (0.375, 0.73), (0.335, 0.58), (0.28, 0.545)], part=4, tone=(0.04, 0.04, 0.045), deep=0.03, round=0.03, name="kidney"),
        lamp([(0.44, 0.615), (0.43, 0.735), (0.74, 0.775), (1.12, 0.815), (1.22, 0.80), (1.10, 0.70), (0.86, 0.62)]),
        paint_black([(-0.1, 0.225), (0.50, 0.225), (0.56, 0.27), (0.50, 0.43), (-0.1, 0.43)], "front", tone=BLACK, deep=0.02, round=0.02),
        paint_black([(0.62, 0.26), (0.66, 0.42), (1.0, 0.47), (1.02, 0.34), (0.88, 0.26)], "front", tone=BLACK, deep=0.02, round=0.02),
        lamp([(0.46, 0.87), (0.45, 0.975), (0.82, 0.995), (1.26, 0.975), (1.30, 0.92), (1.12, 0.83), (0.82, 0.80), (0.78, 0.865)], "rear", SMOKE, 7),
        paint_black([(-0.1, 0.2), (0.98, 0.2), (0.88, 0.34), (-0.1, 0.34)], "rear", tone=BLACK, round=0.02),
        dict(view="rear", poly=[(0.60, 0.285), (0.58, 0.35), (0.82, 0.36), (0.84, 0.295)], part=5, tone=STEEL, round=0.01),
    ]
    c = Car(s).build()
    bars(c, 0.05, 0.335, 0.58, 0.755, 8, 0, 0.011, (0.5, 0.5, 0.52), 5, 0.006, shape=lambda x: (0.57 + max(0, x - 0.27) * 0.35, 0.765))
    c.tape(soft_line([(0.018, 0.555), (0.018, 0.76), (0.06, 0.785), (0.345, 0.765), (0.375, 0.73), (0.335, 0.58), (0.28, 0.545), (0.018, 0.555)], 0.03), "front", 0.020, 0.004, 5, SILVER, ridge=0.006, far=1)
    for x, y, k in ((0.60, 0.685, 0.046), (0.83, 0.705, 0.046)):  # 천사눈: 아래가 트인 고리
        t = np.linspace(-0.6, np.pi + 0.6, 12)
        c.tape([(x + np.cos(a) * k * 1.15, y + np.sin(a) * k * 0.95) for a in t], "front", 0.013, 0.003, 6, WHITE, far=1)
        c.tape([(x - 0.02, y), (x + 0.02, y)], "front", 0.034, 0.002, 6, (0.75, 0.77, 0.8))
    c.tape([(0.50, 0.955), (0.84, 0.97), (1.24, 0.95)], "rear", 0.016, 0.003, 7, RED, far=1)
    c.tape([(0.50, 0.89), (0.80, 0.885), (0.86, 0.835), (1.10, 0.86)], "rear", 0.026, 0.003, 7, RED, far=2)
    doors(c, 0.70, -0.30, -1.20)
    c.loop(dict(poly=side, view="side", round=0.01), wide=0.013, high=0.002, part=5, tone=SILVER, ridge=0.003)
    hood(c, 0.72, 2.34)
    lid(c, 0.62, 1.10, 0.78)
    handles(c, [(-0.13, 0.885), (-1.04, 0.915)])
    mirrors(c, 0.56, 1.035, 0.13)
    plates(c, 0.47, 0.70)
    roundel(c, 0.80, 1)
    roundel(c, 1.015, -1)
    antenna(c)
    return c, dict(count=5, rim=0.74, tone=SILVER, dish=0.03, spoke=[(bar(0.12, 0.73, 0.06, 0.06, 0.02, 0.13), None), (bar(0.12, 0.73, 0.06, 0.06, -0.02, -0.13), None)], cap=(0.05, 0.12, 0.25))


def rings(k):
    """이어진 네 고리"""
    return ovals(k, *[(1, 1, 0.2, x, 0) for x in (-2.25, -0.75, 0.75, 2.25)])


@car
def audia6():
    """A6(C8): 넓고 낮은 육각 그릴과 네 고리, 옆으로 이어진 미등 줄"""
    s = three_box(4.95, 1.886, 1.457, 1.555, -1.37, 0.350, nose_y=0.725, hood=0.915, cowl=(1.10, 0.995), belt=(0.965, 1.035), boot=(-1.86, 1.09), lip=1.085, peak=-0.3, rake=1.95, slope=2.3,
        creases=[([(1.9, 0.79), (0, 0.81), (-2.2, 0.86)], 0.013, 0.04, 0.10), ([(1.0, 0.42), (-1.0, 0.44)], 0.010, 0.12, 0.04)], flare=(0.026, 0.09), nose_plan=(0.09, 0.22))
    panes, side = cabin(s, -0.22, quarter=-1.34, rear_cut=0.12, kink=0.05)
    hexa = [(-0.1, 0.30), (0.42, 0.30), (0.555, 0.52), (0.50, 0.665), (0.44, 0.69), (-0.1, 0.69)]
    s["areas"] = [
        *panes, under(0.25),
        paint_black(hexa, "front", tone=(0.045, 0.045, 0.05), deep=0.03, round=0.015),
        lamp([(0.62, 0.615), (0.60, 0.70), (0.90, 0.755), (1.20, 0.79), (1.30, 0.775), (1.22, 0.69), (1.02, 0.63)]),
        paint_black([(0.66, 0.27), (0.70, 0.50), (1.02, 0.535), (1.06, 0.38), (0.96, 0.28)], "front", tone=BLACK, deep=0.02, round=0.02),
        lamp([(0.44, 0.88), (0.42, 0.955), (0.86, 0.975), (1.30, 0.955), (1.32, 0.90), (1.14, 0.835), (0.80, 0.835)], "rear", SMOKE, 7),
        paint_black([(-0.1, 0.2), (0.95, 0.2), (0.90, 0.35), (-0.1, 0.35)], "rear", tone=BLACK, round=0.02),
        dict(view="rear", poly=[(0.60, 0.27), (0.58, 0.335), (0.86, 0.345), (0.88, 0.28)], part=5, tone=STEEL, round=0.006),
    ]
    c = Car(s).build()
    rows(c, np.linspace(0.345, 0.655, 7), 0, 0.013, (0.52, 0.53, 0.55), 5, 0.006, shape=lambda y: 0.43 + (y - 0.30) * 0.56 if y < 0.52 else 0.548 - (y - 0.52) * 0.36)
    c.tape(soft_line([(0, 0.695), (0.445, 0.695), (0.505, 0.668), (0.56, 0.52), (0.425, 0.295), (0, 0.295)], 0.015), "front", 0.018, 0.004, 5, SILVER, ridge=0.005, far=1)
    c.tape([(0.64, 0.63), (1.0, 0.648), (1.22, 0.705)], "front", 0.014, 0.003, 6, WHITE, far=1)
    for x in (0.68, 0.82, 0.96, 1.10):
        c.tape([(x, 0.655 + (x - 0.68) * 0.06), (x + 0.012, 0.70 + (x - 0.68) * 0.11)], "front", 0.022, 0.003, 6, WHITE)
    c.tape([(0, 0.935), (0.46, 0.94), (0.86, 0.955), (1.28, 0.938)], "rear", 0.013, 0.003, 7, RED, far=1)
    for x in np.linspace(0.52, 1.22, 9):
        c.tape([(x, 0.865), (x + 0.012, 0.93)], "rear", 0.022, 0.003, 7, RED, far=1)
    doors(c, 0.78, -0.24, -1.20)
    c.loop(dict(poly=side, view="side", round=0.01), wide=0.013, high=0.002, part=5, tone=SILVER, ridge=0.003)
    hood(c, 0.74, 2.33)
    lid(c, 0.60, 1.09, 0.74)
    handles(c, [(-0.07, 0.865), (-1.02, 0.885)])
    mirrors(c, 0.64, 1.02, 0.13)
    plates(c, 0.40, 0.66)
    badge(c, *rings(0.046), 0.60, 1, lift=0.012)
    badge(c, *rings(0.036), 1.02, -1)
    antenna(c)
    return c, dict(count=5, rim=0.75, tone=SILVER, dish=0.03, spoke=[(bar(0.12, 0.74, 0.07, 0.05, 0.02, 0.17, 0.02), None), (bar(0.12, 0.74, 0.07, 0.05, -0.02, -0.17, -0.02), None), (bar(0.12, 0.74, 0.04, 0.055), None)])


def main():
    from sculpt_more import CARS as more

    every = {**CARS, **more}
    for name in sys.argv[1:] or list(every):
        c, style = every[name]()
        finish(name, c.chunks, wheel(style), spots_of(c), look=style)


if __name__ == "__main__":
    main()
