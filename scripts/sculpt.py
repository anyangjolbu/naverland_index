"""치수와 곡선으로 자동차를 빚는다. 쓸 만한 공개 모델이 없는 차를 scripts/sculpt_cars.py 가 이것으로 만든다.

차체는 두 덩어리다. 아래 몸(보닛, 옆구리, 트렁크)과 그 위의 유리집(앞유리, 옆유리, 뒷유리, 지붕). 덩어리마다 옆·앞·뒤·위 네 방향의 곡면이
모서리를 둥글리며 만나고(smax), 두 덩어리는 이음매를 메우며 붙는다(smin). 그렇게 정한 겉면(F = 0)을 삼각형으로 뜬 뒤,
창·등·그릴의 윤곽을 칼로 자르듯 오려 부품으로 나누고, 문틈과 크롬 줄과 엠블럼은 겉면에 붙는 가는 띠와 작은 조각으로 얹는다.

좌표: 앞 +z, 위 +y, 왼쪽 +x, 바닥 y=0. 곡선은 [[자리, 값], …]을 잇는 매끈한 선이다. 옆에서 본 윤곽은 (z, y), 앞뒤에서 본 윤곽은 (s, y)로 적는다.
s는 한가운데에서 모서리를 돌아 옆면까지 이어지는 길이라, 옆으로 감아 도는 등도 한 다각형으로 그릴 수 있다.
"""
from __future__ import annotations

import numpy as np
from brand_mesh import chunk, nets
from scipy.interpolate import PchipInterpolator

BLACK, GLOSS, DARK, GREY = (0.045, 0.045, 0.05), (0.03, 0.03, 0.034), (0.13, 0.13, 0.14), (0.36, 0.37, 0.39)
SILVER, STEEL, WHITE, RED, AMBER = (0.8, 0.81, 0.83), (0.6, 0.61, 0.63), (0.95, 0.96, 0.98), (0.66, 0.03, 0.04), (0.85, 0.42, 0.05)


def curve(points):
    p = np.array(sorted(points, key=lambda q: q[0]), float)
    f, (a, b) = PchipInterpolator(p[:, 0], p[:, 1]), (p[0, 0], p[-1, 0])
    return lambda t: f(np.clip(t, a, b))


def smax(a, b, r):
    h = np.maximum(r - np.abs(a - b), 0)
    return np.maximum(a, b) + h * h / (4 * r)


def smin(a, b, r):
    return -smax(-a, -b, r)


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def inside(q, poly, round_=0.0):
    """다각형 poly까지의 거리. 안이 음수다. round_만큼 모서리를 둥글린다(윤곽은 그대로 두고 모서리만 깎는다)"""
    p = np.asarray(poly, float)
    if round_:
        mid, area = p.mean(0), np.cross(p, np.roll(p, -1, 0)).sum()
        e = np.roll(p, -1, 0) - p
        n = np.stack([e[:, 1], -e[:, 0]], 1) / np.linalg.norm(e, axis=1, keepdims=True) * np.sign(area)
        out = []
        for i in range(len(p)):  # 변마다 안쪽으로 round_만큼 물린 뒤 다시 부풀린다
            a, b = n[i - 1], n[i]
            k = max(0.35, 1 + a @ b)
            out.append(p[i] - (a + b) / k * round_)
        p = np.array(out)
    d2, odd = np.full(len(q), np.inf), np.zeros(len(q), bool)
    for a, b in zip(p, np.roll(p, -1, 0)):
        e, w = b - a, q - a
        t = np.clip((w @ e) / max(e @ e, 1e-12), 0, 1)
        d2 = np.minimum(d2, ((w - t[:, None] * e) ** 2).sum(1))
        cross = (a[1] > q[:, 1]) != (b[1] > q[:, 1])
        with np.errstate(divide="ignore", invalid="ignore"):
            odd ^= cross & (q[:, 0] < (b[0] - a[0]) * (q[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
    return np.where(odd, -1, 1) * np.sqrt(d2) - round_


def surface_nets(field, low, high, step):
    """field가 0인 겉면을 뜬다."""
    axes = [np.arange(int(np.ceil((h - l) / step)) + 1) * step + l for l, h in zip(low, high)]
    F = np.stack([field(np.stack(np.meshgrid(axes[0], axes[1], [z], indexing="ij"), -1).reshape(-1, 3)).reshape(len(axes[0]), len(axes[1])) for z in axes[2]], 2)
    return nets(F.astype(np.float32), low, step)


class Car:
    """spec에 적힌 곡선들로 빚은 차 한 대"""

    def __init__(self, spec):
        self.s = s = spec
        self.c = {k: curve(v) for k, v in s.items() if isinstance(v, list) and v and isinstance(v[0], (list, tuple)) and len(v[0]) == 2 and isinstance(v[0][0], (int, float))}
        self.wheels = s["wheels"]  # [[앞뒤 자리, 반지름, 바깥 면의 왼쪽 자리], 뒤도]
        self.chunks = []

    # ── 겉면 ──────────────────────────────────────────────

    def flank(self, y, z):
        """옆구리의 왼쪽 자리: 어깨에서 가장 넓고 아래와 위로 갈수록 들어간다"""
        c, s = self.c, self.s
        shoulder, sill, belt = c["shoulder"](z), c["sill"](z), c["belt"](z)
        down, up = np.clip((shoulder - y) / np.maximum(shoulder - sill, 0.05), 0, 1.4), np.clip((y - shoulder) / np.maximum(belt - shoulder, 0.02), 0, 1.6)
        x = c["plan"](z) - s.get("tuck", 0.05) * down**2.2 - s.get("lean", 0.05) * up**1.8
        for line, high, over, under in s.get("creases", []):  # 옆구리의 접힌 선: 선 위로 over, 아래로 under의 폭에 걸쳐 high만큼 솟는다
            at = curve(line)(z)
            fade = ramp(line[0][0], line[0][0] + 0.25, z) * (1 - ramp(line[-1][0] - 0.25, line[-1][0], z))
            d = y - at
            x = x + high * fade * np.where(d > 0, np.maximum(0, 1 - d / over) ** 2, np.maximum(0, 1 + d / under) ** 2)
        flare = s.get("flare", (0.018, 0.10))
        for wz, r, _ in self.wheels:  # 바퀴를 감싸며 부푼 흙받이
            d = np.hypot(z - wz, y - r) - (r + s.get("gap", 0.035))
            x = x + flare[0] * np.exp(-((np.maximum(d, 0) / flare[1]) ** 2)) * ramp(r * 0.4, r * 1.1, y + 0.05)
        return x

    def low(self, p):
        x, y, z, c, s = np.abs(p[:, 0]), p[:, 1], p[:, 2], self.c, self.s
        side = x - self.flank(y, z)
        a, b = s.get("nose_plan", (0.10, 0.22)), s.get("tail_plan", (0.08, 0.16))
        k = x / s["half"]
        nose = z - (c["nose"](y) - a[0] * k**2 - a[1] * k**6)
        tail = -z + (c["tail"](y) + b[0] * k**2 + b[1] * k**6)
        deck = y - (c["deck"](z) - s.get("crown", 0.045) * (x / np.maximum(c["plan"](z), 0.3)) ** 2 * (1 + 1.2 * ramp(0.75, 1, x / np.maximum(c["plan"](z), 0.3))))
        for line, high, wide in s.get("ridges", []):  # 보닛의 접힌 선 [[앞뒤 자리, 왼쪽 자리], …]
            at = curve(line)(z)
            deck = deck - high * np.maximum(0, 1 - np.abs(x - at) / wide) ** 1.5 * ramp(line[0][0], line[0][0] + 0.2, z) * (1 - ramp(line[-1][0] - 0.2, line[-1][0], z))
        r = s.get("round", {})
        f = smax(side, deck, r.get("side", 0.10))
        f = smax(f, nose, r.get("nose", 0.10))
        f = smax(f, tail, r.get("tail", 0.09))
        return smax(f, c["bottom"](z) - y if "bottom" in c else s.get("floor", 0.17) - y, r.get("floor", 0.05))

    def high(self, p):
        x, y, z, c, s = np.abs(p[:, 0]), p[:, 1], p[:, 2], self.c, self.s
        belt, up = c["belt"](z), 0
        up = y - belt
        side = x - (c["glass"](z) - s["tumble"] * up - s.get("bow", 0.10) * up**2)
        k = x / s["half"]
        front = z - (c["screen"](y) - s.get("screen_bow", 0.20) * k**2 - 0.06 * k**4)
        back = -z + (c["back"](y) + s.get("back_bow", 0.14) * k**2)
        roof = y - (c["roof"](z) - s.get("roof_bow", 0.06) * k**2)
        r = s.get("round", {})
        f = smax(side, roof, r.get("roof", 0.12))
        f = smax(f, front, r.get("pillar", 0.07))
        f = smax(f, back, r.get("back", 0.08))
        return smax(f, belt - 0.12 - y, 0.02)

    def field(self, p):
        f = self.s["solid"](p) if "solid" in self.s else smin(self.low(p), self.high(p), self.s.get("round", {}).get("join", 0.035))
        x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
        for wz, r, wx in self.wheels:  # 바퀴집
            hole = self.s["arch"](z - wz, y, r) if "arch" in self.s else np.hypot(z - wz, y - r) - (r + self.s.get("gap", 0.035))
            f = smax(f, -np.maximum(hole, (wx - 0.32) - x), 0.012)
        for tool in self.s.get("tools", []):
            f = tool(f, p)
        return f

    def slope(self, p, e=0.002):
        g = np.stack([self.field(p + np.eye(3)[k] * e) - self.field(p - np.eye(3)[k] * e) for k in range(3)], 1) / (2 * e)
        return g / np.maximum(1e-6, np.linalg.norm(g, axis=1, keepdims=True)), np.linalg.norm(g, axis=1)

    def settle(self, p, turns=4):
        """자리들을 겉면 위로 옮긴다"""
        for _ in range(turns):
            n, steep = self.slope(p)
            p = p - n * np.clip(self.field(p) / np.maximum(steep, 0.3), -0.02, 0.02)[:, None]
        return p

    def cast(self, start, way, reach=1.6):
        """start에서 way로 쏜 빛이 처음 겉면에 닿는 자리"""
        start, way = np.atleast_2d(start).astype(float), np.broadcast_to(np.asarray(way, float), np.atleast_2d(start).shape)
        t, done = np.zeros(len(start)), np.zeros(len(start), bool)
        ts = np.linspace(0, reach, 161)
        lo = np.full(len(start), reach)
        for a, b in zip(ts[:-1], ts[1:]):
            hit = ~done & (self.field(start + way * b) < 0)
            lo[hit] = a
            done |= hit
        a, b = lo.copy(), lo + reach / 160
        for _ in range(18):
            m = (a + b) / 2
            deep = self.field(start + way * m[:, None]) < 0
            b, a = np.where(deep, m, b), np.where(deep, a, m)
        return start + way * a[:, None], done

    # ── 오려 내기 ─────────────────────────────────────────

    def map(self, p, n, view):
        """겉면의 자리를 그림판 자리로: 그 방향을 보지 않는 자리는 아주 먼 곳으로 보낸다"""
        x, (long_f, long_b) = np.abs(p[:, 0]), (self.front_at, self.rear_at)
        if view == "side":
            return np.stack([p[:, 2], p[:, 1]], 1), (x > 0.35) & (np.abs(n[:, 0]) > 0.3)
        if view == "front":
            return np.stack([x + np.maximum(0, long_f - p[:, 2]), p[:, 1]], 1), (p[:, 2] > self.wheels[0][0] - 0.1) & (n[:, 1] < 0.93)
        if view == "rear":
            return np.stack([x + np.maximum(0, p[:, 2] - long_b), p[:, 1]], 1), (p[:, 2] < self.wheels[1][0] + 0.35) & (n[:, 1] < 0.97)
        if view == "top":
            return np.stack([x, p[:, 2]], 1), n[:, 1] > 0.25
        if view == "screen":  # 앞유리: 앞에서 본 (왼쪽, 높이)
            return np.stack([x, p[:, 1]], 1), (p[:, 2] > self.middle) & (n[:, 2] > 0.12) & (self.high(p) < 0.012)
        if view == "back":  # 뒷유리
            return np.stack([x, p[:, 1]], 1), (p[:, 2] < self.middle) & (n[:, 2] < -0.1) & (self.high(p) < 0.012)
        raise ValueError(view)

    def build(self, step=0.013):
        s = self.s
        long, half, tall = s["long"] / 2 + 0.05, s["half"] + 0.08, s["tall"] + 0.06
        self.front_at, self.rear_at = max(q[1] for q in s["nose"]), min(q[1] for q in s["tail"])
        self.middle = s["middle"] if "middle" in s else (s["screen"][-1][1] + s["back"][-1][1]) / 2
        v, f = surface_nets(self.field, [-half, 0.08, -long], [half, tall, long], step)
        v = self.settle(v, 3)
        n, _ = self.slope(v)
        label = np.zeros(len(f), int)
        kinds = [dict(part=0, tone=SILVER)]
        for area in s["areas"]:  # 오릴 조각들. 뒤에 적은 것이 앞에 적은 것 위에 온다
            q, ok = self.map(v, n, area["view"])
            g = inside(q, area["poly"], area.get("round", 0.0))
            g = np.where(ok, g, np.maximum(np.abs(g), 0.03))
            if "only" in area:
                g = np.maximum(g, np.where(area["only"](v, n), -1, 1) * 1.0)
            v, n, f, label, g = self.slice(v, n, f, label, g)
            hit = (g[f] <= 1e-9).all(1) & (g[f].min(1) < -1e-9)
            if "on" in area:  # 이미 오린 조각 위에만
                hit &= np.isin(label, [i for i, k in enumerate(kinds) if k.get("name") in area["on"]])
            label[hit] = len(kinds)
            kinds.append(area)
        mid, way = v[f].mean(1), n[f].mean(1)
        for wz, r, wx in self.wheels:  # 바퀴집의 속은 검다
            y, z = mid[:, 1] - r, mid[:, 2] - wz
            gap = s["arch"](z, mid[:, 1], r) if "arch" in s else np.hypot(z, y) - (r + s.get("gap", 0.035))
            inward = (way[:, 1] * y + way[:, 2] * z) / np.maximum(np.hypot(y, z), 1e-6) < -0.45
            label[(np.abs(gap) < 0.02) & inward & (np.abs(mid[:, 0]) < wx - 0.012) | (gap < 0) & (np.abs(mid[:, 0]) < wx - 0.2)] = len(kinds)
        kinds.append(dict(part=4, tone=(0.02, 0.02, 0.022), weight=0.4))
        self.v, self.n, self.f, self.label = v, n, f, label
        for i, k in enumerate(kinds):
            g = f[label == i]
            if not len(g) or k.get("part") is None:
                continue
            used, back = np.unique(g, return_inverse=True)
            w, m, g = v[used], n[used], back.reshape(-1, 3)
            deep = k.get("deep", 0)
            if deep:  # 안으로 파고 둘레에 벽을 세운다
                edge = np.vstack([g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]])
                pair = np.sort(edge, 1)
                _, first, many = np.unique(pair, axis=0, return_index=True, return_counts=True)
                rim = edge[first[many == 1]]
                a, b = w[rim[:, 0]], w[rim[:, 1]]
                sunk = w - m * deep
                wall = np.concatenate([a, b, sunk[rim[:, 1]], sunk[rim[:, 0]]])
                r = len(rim)
                o = np.arange(r)
                self.chunks.append(chunk(wall, np.vstack([np.stack([o, o + r, o + 2 * r], 1), np.stack([o, o + 2 * r, o + 3 * r], 1)]), 4, k.get("wall", GLOSS), weight=0.5, far=1))
                w = sunk
            self.chunks.append(chunk(w, g, k["part"], k.get("tone", (0.5,) * 3), n=m, weight=k.get("weight", 1.0), far=k.get("far", 2)))
        return self

    @staticmethod
    def slice(v, n, f, label, g):
        """g = 0 인 금을 따라 삼각형을 가른다"""
        g = np.where(np.abs(g) < 7e-4, 0.0, g)
        t = g[f]
        cut = (t.min(1) < 0) & (t.max(1) > 0)
        if not cut.any():
            return v, n, f, label, g
        h, hl = f[cut], label[cut]
        edges = np.vstack([h[:, [0, 1]], h[:, [1, 2]], h[:, [2, 0]]])
        cross = g[edges[:, 0]] * g[edges[:, 1]] < 0
        pair, back = np.unique(np.sort(edges, 1)[cross], axis=0, return_inverse=True)
        a, b = g[pair[:, 0]], g[pair[:, 1]]
        k = (a / (a - b))[:, None]
        nv = v[pair[:, 0]] * (1 - k) + v[pair[:, 1]] * k
        nn = n[pair[:, 0]] * (1 - k) + n[pair[:, 1]] * k
        nn /= np.maximum(1e-9, np.linalg.norm(nn, axis=1, keepdims=True))
        mid = np.full(len(edges), -1)
        mid[cross] = back.reshape(-1) + len(v)
        m = len(h)
        mid = np.stack([mid[:m], mid[m : 2 * m], mid[2 * m :]], 1)  # 변 01, 12, 20 위의 새 점
        out, ol = [], []
        for tri, e, lab in zip(h.tolist(), mid.tolist(), hl.tolist()):
            ring = []
            for q in range(3):
                ring.append(tri[q])
                if e[q] >= 0:
                    ring.append(e[q])
            new = [i for i, r in enumerate(ring) if r >= len(v)]
            if len(new) == 2:
                i, j = new
                one, two = ring[i : j + 1], ring[j:] + ring[: i + 1]
            else:  # 금이 꼭짓점을 지난다
                i = new[0]
                zero = next(q for q, r in enumerate(ring) if r < len(v) and g[r] == 0)
                i, j = sorted((i, zero))
                one, two = ring[i : j + 1], ring[j:] + ring[: i + 1]
            for poly in (one, two):
                for q in range(1, len(poly) - 1):
                    out.append((poly[0], poly[q], poly[q + 1]))
                    ol.append(lab)
        return np.vstack([v, nv]), np.vstack([n, nn]), np.vstack([f[~cut], np.array(out)]), np.concatenate([label[~cut], ol]), np.concatenate([g, np.zeros(len(nv))])

    # ── 겉면에 얹는 것 ────────────────────────────────────

    def lay(self, line, view, side=1):
        """그림판의 꺾은선을 겉면 위의 점들로 옮긴다. side: 1 왼쪽, -1 오른쪽"""
        p = np.array(line, float)
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        t = np.linspace(0, d[-1], max(2, int(np.ceil(d[-1] / 0.03)) + 1))
        q = np.stack([np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1])], 1)
        o = np.zeros(len(q))
        if view == "side":
            at, ok = self.cast(np.stack([o + side * (self.s["half"] + 0.12), q[:, 1], q[:, 0]], 1), [-side, 0, 0])
        elif view in ("front", "rear"):
            w = 1 if view == "front" else -1
            end = self.front_at if w > 0 else self.rear_at
            at, ok = np.zeros((len(q), 3)), np.zeros(len(q), bool)
            for i, (s, y) in enumerate(q):  # 앞면과 옆면 가운데 s가 맞는 쪽을 찾는다
                xs = np.linspace(0, self.s["half"] + 0.02, 180)
                hit, good = self.cast(np.stack([xs * side, np.full(180, y), np.full(180, end + w * 0.1)], 1), [0, 0, -w], 1.3)
                arc = xs + np.abs(end - hit[:, 2])
                k = np.argmin(np.where(good, np.abs(arc - abs(s)), 9))
                at[i], ok[i] = hit[k], good[k]
            at = self.settle(at)
        elif view == "top":
            at, ok = self.cast(np.stack([q[:, 0] * side, o + self.s["tall"] + 0.1, q[:, 1]], 1), [0, -1, 0])
        elif view in ("screen", "back"):
            w = 1 if view == "screen" else -1
            at, ok = self.cast(np.stack([q[:, 0] * side, q[:, 1], o + w * (self.s["long"] / 2)], 1), [0, 0, -w], self.s["long"] * 0.8)
        n, _ = self.slope(at)
        return at[ok], n[ok]

    def tape(self, line, view, wide=0.006, high=0.0012, part=4, tone=(0.02, 0.02, 0.022), sides=(1, -1), far=0, weight=3.0, ridge=0.0):
        """겉면에 붙는 띠. ridge만큼 가운데가 솟는다"""
        for side in sides:
            at, n = self.lay(line, view, side)
            if len(at) < 2:
                continue
            way = np.gradient(at, axis=0)
            across = np.cross(way, n)
            across /= np.maximum(1e-9, np.linalg.norm(across, axis=1, keepdims=True))
            rows = [at + across * wide / 2 + n * high, at + n * (high + ridge), at - across * wide / 2 + n * high] if ridge else [at + across * wide / 2 + n * high, at - across * wide / 2 + n * high]
            m, v, f = len(at), np.vstack(rows), []
            for r in range(len(rows) - 1):
                for i in range(m - 1):
                    a, b, c, d = r * m + i, r * m + i + 1, (r + 1) * m + i, (r + 1) * m + i + 1
                    f += [(a, c, b), (b, c, d)]
            f = np.array(f)
            nn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
            if np.einsum("ij,ij->", nn, n[f[:, 0] % m]) < 0:
                f = f[:, [0, 2, 1]]
            self.chunks.append(chunk(v, f, part, tone, n=None if ridge else np.vstack([n] * len(rows)), weight=weight, far=far))

    def loop(self, area, view=None, **k):
        """오린 조각의 둘레를 따라 두른 띠"""
        p = [list(q) for q in area["poly"]]
        self.tape(soft(p + [p[0]], area.get("round", 0.0)), view or area["view"], **k)

    def block(self, v, f, part, tone, **k):
        self.chunks.append(chunk(v, f, part, tone, **k))

    def both(self, v, f, part, tone, **k):
        """왼쪽에 놓은 조각을 오른쪽에도 비춰 놓는다"""
        self.block(v, f, part, tone, **k)
        self.block(np.asarray(v) * [-1, 1, 1], np.asarray(f)[:, [0, 2, 1]], part, tone, **k)


def soft(line, r):
    """꺾은선의 모서리를 r만큼 둥글린다"""
    if not r:
        return line
    p, out = [np.array(q, float) for q in line], []
    ring = np.allclose(p[0], p[-1])
    q = p[:-1] if ring else p
    for i in range(len(q)):
        if not ring and i in (0, len(q) - 1):
            out.append(q[i])
            continue
        a, b, c = q[i - 1], q[i], q[(i + 1) % len(q)]
        u, w = a - b, c - b
        lu, lw = np.linalg.norm(u), np.linalg.norm(w)
        turn = np.arccos(np.clip(u @ w / (lu * lw), -1, 1))
        d = min(r / np.tan(turn / 2), lu * 0.45, lw * 0.45)
        s, e = b + u / lu * d, b + w / lw * d
        for t in np.linspace(0, 1, 6):
            out.append((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e)
    return [list(q) for q in (out + [out[0]] if ring else out)]


# ── 작은 조각들 ─────────────────────────────────────────────


def ball(mid, size, power=2.0, rows=12, cols=20, twist=None):
    """둥근 덩어리. power가 크면 네모에 가까워진다"""
    a, b = np.linspace(-np.pi / 2, np.pi / 2, rows), np.linspace(0, 2 * np.pi, cols, endpoint=False)
    e = 2 / power
    w = lambda t: np.sign(t) * np.abs(t) ** e
    A, B = np.meshgrid(a, b, indexing="ij")
    v = np.stack([w(np.cos(A)) * w(np.cos(B)), w(np.sin(A)), w(np.cos(A)) * w(np.sin(B))], -1).reshape(-1, 3) * size
    if twist is not None:
        v = v @ np.asarray(twist, float).T
    f = []
    for i in range(rows - 1):
        for j in range(cols):
            p, q, r, s = i * cols + j, i * cols + (j + 1) % cols, (i + 1) * cols + j, (i + 1) * cols + (j + 1) % cols
            f += [(p, r, q), (q, r, s)]
    return v + np.asarray(mid, float), np.array(f)


def box(mid, size, twist=None):
    v = np.array([[x, y, z] for x in (-0.5, 0.5) for y in (-0.5, 0.5) for z in (-0.5, 0.5)]) * size
    if twist is not None:
        v = v @ np.asarray(twist, float).T
    f = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (0, 2, 6), (0, 6, 4), (1, 5, 7), (1, 7, 3)])
    return v + np.asarray(mid, float), f


def slab(poly, deep):
    """평면 다각형(오목해도 된다)을 deep 두께로 민 것. 앞면이 +z"""
    p = np.asarray(poly, float)
    if np.cross(p, np.roll(p, -1, 0)).sum() < 0:
        p = p[::-1]
    idx, tris = list(range(len(p))), []
    while len(idx) > 3:
        for k in range(len(idx)):
            a, b, c = p[idx[k - 1]], p[idx[k]], p[idx[(k + 1) % len(idx)]]
            if np.cross(b - a, c - b) <= 1e-12:
                continue
            others = [p[i] for i in idx if i not in (idx[k - 1], idx[k], idx[(k + 1) % len(idx)])]
            if any(np.cross(b - a, q - a) >= 0 and np.cross(c - b, q - b) >= 0 and np.cross(a - c, q - c) >= 0 for q in others):
                continue
            tris.append((idx[k - 1], idx[k], idx[(k + 1) % len(idx)]))
            idx.pop(k)
            break
        else:
            break
    if len(idx) == 3:
        tris.append(tuple(idx))
    n = len(p)
    v = np.vstack([np.column_stack([p, np.full(n, deep)]), np.column_stack([p, np.zeros(n)])])
    f = tris + [t for i in range(n) for t in ((i, i + n, (i + 1) % n), ((i + 1) % n, i + n, (i + 1) % n + n))]
    return v, np.array(f)


def hoop(a, b, wide, deep, n=28, start=0.0, end=2 * np.pi):
    """납작한 고리(타원 a×b). 앞면이 +z"""
    t = np.linspace(start, end, n + 1)
    out, inn = np.stack([np.cos(t) * a, np.sin(t) * b], 1), np.stack([np.cos(t) * (a - wide), np.sin(t) * (b - wide)], 1)
    v = np.vstack([np.column_stack([out, np.zeros(n + 1)]), np.column_stack([(out + inn) / 2, np.full(n + 1, deep)]), np.column_stack([inn, np.zeros(n + 1)])])
    m, f = n + 1, []
    for i in range(n):
        for r in (0, 1):
            p, q, u, w = r * m + i, r * m + i + 1, (r + 1) * m + i, (r + 1) * m + i + 1
            f += [(p, q, u), (q, w, u)]
    return v, np.array(f)


def wheel(style):
    """왼쪽 바퀴 하나: 한가운데가 원점, 반지름 1, 바깥이 +x(미터). style: count 살의 수, rim 휠의 반지름, wide 타이어 폭, spoke(살 한 가닥의 모양), tone, cap"""
    R, W, tone = style.get("rim", 0.72), style.get("wide", 0.235), style.get("tone", SILVER)
    out = []

    def lathe(line, part, color, n=40, **k):
        t = np.linspace(0, 2 * np.pi, n, endpoint=False)
        v = np.concatenate([np.stack([np.full(n, x), np.cos(t) * r, np.sin(t) * r], 1) for x, r in line])
        f = [q for i in range(len(line) - 1) for j in range(n) for q in ((i * n + j, (i + 1) * n + j, i * n + (j + 1) % n), (i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n))]
        out.append(chunk(v, f, part, color, **k))

    h = W / 2
    lathe([(h - 0.012, R), (h + 0.001, R + 0.04), (h + 0.002, 0.86), (h - 0.012, 0.955), (h - 0.035, 0.995), (0, 1.0), (-h + 0.02, 0.99)], 2, BLACK)
    lathe([(h - 0.03, R - 0.045), (h - 0.006, R - 0.03), (h - 0.004, R - 0.005), (h - 0.012, R)], 3, style.get("lip", tone), weight=2)
    lathe([(h - 0.12, 0.001), (h - 0.12, R - 0.05), (h - 0.03, R - 0.045)], 3, style.get("well", (0.09, 0.09, 0.1)), weight=0.7)
    lathe([(h - 0.085, 0.2), (h - 0.085, 0.52)], 3, GREY, weight=0.7, far=0)  # 브레이크 판
    count, deep, dish = style.get("count", 5), style.get("deep", 0.03), style.get("dish", 0.03)
    for i in range(count):
        for line, color in style["spoke"]:  # 살의 윤곽 [바퀴 살 방향(0~R), 옆으로 벌어진 길이]을 안쪽부터. 살은 가운데가 dish만큼 들어간다
            p = np.array(line, float)
            m = len(p)
            x = h - 0.012 - dish * (1 - (p[:, 0] / R)) ** 1.5
            v = np.vstack([np.column_stack([x, p]), np.column_stack([x - deep, p])])
            a, f = np.arange(m // 2), []
            for q in range(m // 2 - 1):  # 윤곽은 한쪽 변을 나갔다가 다른 변으로 돌아온다
                b0, b1, c0, c1 = q, q + 1, m - 1 - q, m - 2 - q
                f += [(b0, b1, c0), (b1, c1, c0)]
            f += [t for q in range(m) for t in ((q, q + m, (q + 1) % m), ((q + 1) % m, q + m, (q + 1) % m + m))]
            f = np.array(f)
            t = 2 * np.pi * i / count + style.get("turn", np.pi / 2)
            c, s = np.cos(t), np.sin(t)
            w = np.column_stack([v[:, 0], v[:, 1] * s + v[:, 2] * c, v[:, 1] * c - v[:, 2] * s])
            n = np.cross(w[f[:, 1]] - w[f[:, 0]], w[f[:, 2]] - w[f[:, 0]])
            if n[: 2 * (m // 2 - 1), 0].sum() < 0:
                f = f[:, [0, 2, 1]]
            out.append(chunk(w, f, 3, color or tone, weight=2))
    lathe([(h - 0.012 - dish, 0.17), (h - dish, 0.15), (h - dish, 0.001)], 3, style.get("hub", tone), n=20)
    lathe([(h - dish + 0.003, 0.085), (h - dish + 0.006, 0.075), (h - dish + 0.006, 0.001)], 3, style.get("cap", GREY), n=16, far=0, weight=2)
    return out


def bar(r0, r1, w0, w1, off=0.0, off1=None, bend=0.0):
    """바퀴살 한 가닥의 윤곽: 안쪽 반지름 r0에서 r1까지, 폭이 w0에서 w1로. off는 옆으로 비킨 길이"""
    off1 = off if off1 is None else off1
    t = np.linspace(0, 1, 4)
    mid, wide = off + (off1 - off) * t + bend * np.sin(np.pi * t), w0 + (w1 - w0) * t
    r = r0 + (r1 - r0) * t
    return [(a, b) for a, b in zip(r, mid - wide / 2)] + [(a, b) for a, b in zip(r[::-1], (mid + wide / 2)[::-1])]
