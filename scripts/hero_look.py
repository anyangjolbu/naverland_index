"""주인공의 겉모습: 살갗의 사진 결, 가닥가닥 빗은 머리카락, 옷의 주름. build_hero.py 가 쓴다.
생김새와 옷은 그대로 두고, MakeHuman의 CC0 자료에서 땀구멍과 천의 주름만 옮겨 와 그림 두 장(hero.webp: 색, hero-fine.webp: 겉면의 기울기와 그늘)에 모은다."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from makehuman import Box, Cloth, Obj, target

SIZE = 2048
STEEP = 1.2  # 그림에 담을 수 있는 가장 가파른 기울기
# 살갗: (원본 그림에서 잘라 낼 곳 0~1), (놓을 자리와 크기 px)
SKINS = {
    "face": ((0.0, 0.0, 0.372, 0.352), (2, 2, 1176, 1112)),
    "ears": ((0.232, 0.278, 0.487, 0.52), (1184, 2, 522, 494)),
    "neck": ((0.7, 0.004, 0.996, 0.282), (2, 1120, 604, 567)),
    "chest": ((0.066, 0.58, 0.216, 0.754), (1712, 652, 230, 266)),
    "hands": ((0.36, 0.0, 0.708, 0.314), (1184, 500, 522, 482)),
    "arm_r": ((0.724, 0.338, 1.0, 0.622), (1712, 2, 311, 320)),
    "arm_l": ((0.724, 0.634, 1.0, 0.92), (1712, 326, 311, 322)),
}
# 옷: 몸통이나 팔다리를 둘러 펼친 그림. 가로는 한 바퀴에 조금 더(WRAP), 세로는 위가 위다
CLOTH = {"leg_l": (610, 1120, 400, 800), "leg_r": (1014, 1120, 400, 800), "torso": (1420, 1120, 624, 520), "sleeve_l": (1420, 1644, 310, 200), "sleeve_r": (1734, 1644, 310, 200)}
WRAP = 0.1
STRANDS, LOCKS, UNDER = (1420, 1120, 624, 720), 6, (40, 1740)  # 머리카락 다발 여섯 가지. 옷의 자리에 겹쳐 두지만 이쪽은 색, 저쪽은 기울기라 부딪치지 않는다
ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, float) - a) / (b - a), 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


# ── 살갗 ────────────────────────────────────────────────────

def place(uv, index):
    """원본 그림의 자리를 새로 모은 그림의 자리로 옮긴다. 이어진 조각은 통째로 한 자리에 놓는다."""
    out, n = np.zeros_like(uv), len(uv)
    _, group = connected_components(coo_matrix((np.ones(len(index) * 2), (np.r_[index[:, 0], index[:, 0]], np.r_[index[:, 1], index[:, 2]])), (n, n)), False)
    for g in np.unique(group[index[:, 0]]):
        v = np.flatnonzero(group == g)
        name = next(k for k, (r, _) in SKINS.items() if (uv[v] >= np.array(r[:2]) - 2e-3).all() and (uv[v] <= np.array(r[2:]) + 2e-3).all())
        (x0, y0, x1, y1), (x, y, w, h) = SKINS[name]
        out[v] = np.stack([x + (uv[v, 0] - x0) / (x1 - x0) * w, y + (uv[v, 1] - y0) / (y1 - y0) * h], 1) / SIZE
    return out


def spread(at, uv, index, box):
    """그림의 화소마다 그 자리가 몸의 어디인지 적는다. 빈 곳은 가까운 값으로 채운다."""
    x, y, w, h = box
    out = np.full((h, w, at.shape[1]), np.nan)
    p = uv * SIZE - [x, y]
    for f in index:
        t = p[f]
        low, high = np.maximum(np.floor(t.min(0)).astype(int), 0), np.minimum(np.ceil(t.max(0)).astype(int) + 1, [w, h])
        a, b, c = t
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(area) < 1e-9 or (high <= low).any():
            continue
        gx, gy = np.meshgrid(np.arange(low[0], high[0]) + 0.5, np.arange(low[1], high[1]) + 0.5)
        u = ((gx - a[0]) * (c[1] - a[1]) - (gy - a[1]) * (c[0] - a[0])) / area
        v = ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / area
        on = (u > -0.02) & (v > -0.02) & (u + v < 1.02)
        out[low[1] : high[1], low[0] : high[0]][on] = at[f[0]] + u[on][:, None] * (at[f[1]] - at[f[0]]) + v[on][:, None] * (at[f[2]] - at[f[0]])
    lost = np.isnan(out[..., 0])
    i = distance_transform_edt(lost, return_distances=False, return_indices=True)
    return out[i[0], i[1]], lost


def look_up(picture, uv):
    """그림에서 0~1 자리의 값을 부드럽게 읽는다."""
    h, w = picture.shape[:2]
    spot = [np.clip(uv[..., 1], 0, 1) * h - 0.5, np.clip(uv[..., 0], 0, 1) * w - 0.5]
    return np.stack([map_coordinates(picture[..., k], spot, order=1, mode="nearest") for k in range(picture.shape[2])], -1)


class Model:
    """MakeHuman의 남자: 살갗 사진과 청바지, 데님 재킷의 주름을 빌려 온다."""

    def __init__(self, folder):
        core, self.box = Box(folder / "makehuman/mpfb2.zip"), Box(folder / "makehuman/makehuman_system_assets.zip")
        self.base = Obj(core("3dobjs/base.obj").decode())
        n = len(self.base.at)
        self.at = self.base.at + target(core, "macrodetails/caucasian-male-young", n) + target(core, "macrodetails/universal-male-young-averagemuscle-averageweight", n)

    def skin(self):
        on = self.base.group == "body"
        return Surface(self.at, self.base.face[on], self.base.uv * [1, -1] + [0, 1], self.base.spot[on])

    def suit(self, name):
        cloth = Cloth(self.box, f"clothes/{name}")
        return Surface(cloth.fit(self.at) / 9.71, cloth.obj.face, cloth.obj.uv * [1, -1] + [0, 1], cloth.obj.spot), np.asarray(self.box.picture(f"{name}_normal.png", "RGB"), float) / 127.5 - 1


class Surface:
    def __init__(self, at, face, uv, spot):
        self.at, self.face, self.uv, self.spot = at, face, uv, spot
        n = np.zeros_like(at)
        a, b, c = (at[face[:, k]] for k in range(3))
        flat = np.cross(b - a, c - a)
        for k in range(3):
            np.add.at(n, face[:, k], flat)
        self.normal = unit(n)

    def near(self, points, k=6):
        """가장 가까운 삼각형과 그 안의 자리."""
        t = self.at[self.face]
        area = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1)
        seeds = [t.mean(1)] + [t[:, i] * 0.7 + t.mean(1) * 0.3 for i in range(3)]
        _, i = cKDTree(np.concatenate(seeds)).query(points, k, workers=-1)
        i = i % len(t)
        best, pick, share = np.full(len(points), np.inf), np.zeros(len(points), int), np.zeros((len(points), 3))
        for j in range(k):
            a, b, c = (t[i[:, j], m] for m in range(3))
            e, f, g = b - a, c - a, points - a
            d00, d01, d11, d20, d21 = (np.einsum("ij,ij->i", *p) for p in ((e, e), (e, f), (f, f), (g, e), (g, f)))
            det = np.maximum(d00 * d11 - d01 * d01, 1e-18)
            v, w = np.clip((d11 * d20 - d01 * d21) / det, 0, 1), np.clip((d00 * d21 - d01 * d20) / det, 0, 1)
            over = np.maximum(v + w, 1)
            s = np.stack([1 - (v + w) / over, v / over, w / over], 1)
            d = np.linalg.norm(points - np.einsum("ij,ijk->ik", s, t[i[:, j]]), axis=1)
            on = d < best
            best[on], pick[on], share[on] = d[on], i[on, j], s[on]
        return pick, share, best


# 두 얼굴에서 서로 같은 곳: (가운데에서 옆으로, 아래로) — 눈초리, 눈구석, 눈 위와 아래, 콧방울, 코끝, 코밑, 콧대, 입꼬리, 윗입술, 입술 사이, 아랫입술, 턱끝, 이마, 턱모서리, 관자놀이
OURS = [(207, 180), (74, 210), (140, 177), (140, 218), (75, 380), (0, 385), (0, 418), (0, 190), (112, 495), (0, 473), (0, 500), (0, 538), (0, 672), (0, -60), (240, 520), (285, 60), (140, 120)]
THEIRS = [(188, 303), (85, 306), (137, 286), (137, 321), (72, 470), (0, 482), (0, 506), (0, 300), (98, 600), (0, 568), (0, 595), (0, 640), (0, 765), (0, 40), (235, 640), (290, 180), (137, 236)]


def across(body, model):
    """우리 얼굴의 자리를 MakeHuman 얼굴의 자리로 옮기는 함수."""
    tall, skin = 9.71183, model.skin()
    head = skin.at[np.unique(skin.face)]
    top = head[:, 1].max() - 0.125 * tall
    ends = []
    for at, marks, k, y0, z0 in ((body, OURS, 1.0, 1.68, 0.0), (skin, THEIRS, tall, top, 0.0)):
        front = at.at[np.unique(at.face)]
        front = front[at.normal[np.unique(at.face)][:, 2] > 0.1]
        tree = cKDTree(front[:, :2])
        spots = []
        for x, y in marks:
            for s in (1, -1) if x else (1,):
                q = np.array([s * x / 700 * 0.17 * k, y0 + (0.5 - y / 700) * 0.17 * k])
                near = tree.query(q, 6)[1]
                spots.append([*q, np.median(np.sort(front[near, 2])[-3:])])
        ends.append(np.array(spots))
    return skin, RBFInterpolator(ends[0], ends[1], smoothing=1e-6, kernel="linear", degree=1)


def skin_picture(q, colour, normal, model, brow, lash, hair):
    """살갗의 색과 기울기."""
    ours = Surface(q["at"], q["index"], None, None)
    theirs, warp = across(ours, model)
    photo = np.asarray(model.box.picture("skins/young_asian_male/young_lightskinned_male_diffuse3.png", "RGB"), float) / 255
    grey = photo.mean(2)
    pore = gaussian_filter(grey, 1.0) - gaussian_filter(grey, 7)
    photo = np.dstack([photo, pore])
    old, bump = np.asarray(colour, float) / 255, np.asarray(normal, float)[..., :3] / 127.5 - 1
    sheet, fine = np.full((SIZE, SIZE, 3), [0.62, 0.45, 0.36]), np.zeros((SIZE, SIZE, 3), "f4")
    rng, tone = np.random.default_rng(4), None
    for name, ((x0, y0, x1, y1), box) in SKINS.items():
        x, y, w, h = box
        where, lost = spread(q["at"], q["uv"], q["index"][inside(q, box)], box)
        gx, gy = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        source = np.stack([x0 + gx * (x1 - x0), y0 + gy * (y1 - y0)], -1)
        paint_, n = look_up(old, source), look_up(bump, source)
        slope = n[..., :2] / np.maximum(n[..., 2:], 0.35) * (0.5 if name in ("arm_l", "arm_r", "neck", "chest") else 1)
        cloud = gaussian_filter(rng.normal(0, 1, (h, w)), 1.1) * 3 + gaussian_filter(rng.normal(0, 1, (h, w)), 9) * 18
        light = paint_.mean(2)
        relief = light / gaussian_filter(light, 40)
        p = where.reshape(-1, 3)
        if name in ("face", "ears", "neck"):
            to = warp(p)
            pick, share, far = theirs.near(to)
            spot = np.einsum("ij,ijk->ik", share, theirs.uv[theirs.spot[pick]]).reshape(h, w, 2)
            got = look_up(photo, spot)
            c, fur = got[..., :3], got[..., 3]
            # 사진의 눈알 자리(분홍)는 둘레의 살로 메운다
            raw = gaussian_filter((c[..., 0] - c[..., 1] > 0.33).astype(float), 1.5) > 0.12
            raw &= (where[..., 1] > 1.69) & (where[..., 2] > 0.02)
            i = distance_transform_edt(raw, return_distances=False, return_indices=True)
            c = np.where(raw[..., None], gaussian_filter(c[i[0], i[1]], (4, 4, 0)), c)
            if name == "face":
                tone = np.median(c[150:900, 200:980].reshape(-1, 3), 0)
            c = c / tone
        else:
            fur = cloud * 0.004
            c = np.ones((h, w, 3))
        plain = np.clip(relief, 0.8, 1.15)[..., None] ** [0.35, 0.6, 0.7] * (1 + 0.018 * np.clip(cloud, -2.5, 2.5))[..., None] ** [0.6, 1, 1.1]
        # 목 아래로는 사진의 이음매가 보이지 않게 고른 살빛으로 넘어간다
        k = ease(1.585, 1.635, where[..., 1]) if name in ("face", "ears", "neck") else np.zeros((h, w))
        c = plain * (1 - k[..., None]) + c * k[..., None]
        out = c * TAN
        slope = slope + np.stack([-np.gradient(fur, axis=1), np.gradient(fur, axis=0)], -1) * 7
        if name in ("face", "ears"):
            out, slope = make_up(name, where, lost, out, slope, brow, lash, hair, rng)
        sheet[y : y + h, x : x + w] = out
        fine[y : y + h, x : x + w, :2] = slope
        fine[y : y + h, x : x + w, 2] = np.clip(1 - 0.0 * light, 0, 1)
    return sheet, fine


TAN = np.array([0.775, 0.588, 0.458])  # 볕에 그을린 살빛


def inside(q, box):
    x, y, w, h = box
    p = q["uv"][q["index"]] * SIZE
    return ((p > [x - 2, y - 2]) & (p < [x + w + 2, y + h + 2])).all((1, 2))


def make_up(name, where, lost, colour, slope, brow, lash, hair, rng):
    """눈썹의 털, 이마선의 머리 뿌리, 면도한 자국, 속눈썹의 뿌리를 그려 넣는다."""
    h, w = where.shape[:2]
    p, y, a, z = where.reshape(-1, 3), where[..., 1], np.abs(where[..., 0]), where[..., 2]
    grain = gaussian_filter(rng.normal(0, 1, (h, w)), 0.7)
    grain = np.clip(0.5 + grain / grain.std() * 0.3, 0, 1)
    # 면도한 자국: 턱과 코밑에 푸르스름한 점
    jaw = ease(1.668, 1.654, y) * ease(1.585, 1.61, y) * ease(0.005, 0.035, z) * (1 - ease(0.034, 0.026, a) * ease(1.626, 1.632, y) * ease(1.653, 1.648, y))
    jaw = gaussian_filter(jaw, 9) * (0.06 + 0.17 * grain)
    colour = colour * (1 - jaw[..., None]) + np.array([0.29, 0.235, 0.22]) * jaw[..., None]
    # 머리 뿌리: 머리카락이 덮은 곳과 그 언저리
    d = cKDTree(hair).query(p, workers=-1)[0].reshape(h, w)
    line = gaussian_filter(rng.normal(0, 1, (h, w)), (3.5, 0.8))
    line = np.clip(0.5 + line / line.std() * 0.35, 0, 1)
    root = np.clip(ease(0.0085, 0.0015, d) * 1.5 - line * 0.7, 0, 1) * ease(1.655, 1.675, y)
    colour = colour * (1 - 0.9 * root[..., None]) + np.array([0.115, 0.09, 0.08]) * 0.9 * root[..., None]
    if name != "face":
        return colour, slope
    # 속눈썹의 뿌리와 쌍꺼풀진 골: 눈알의 둘레를 따라 짙어진다
    d = cKDTree(lash).query(p, workers=-1)[0].reshape(h, w)
    shut = 0.6 * ease(0.0026, 0.0004, d) + 0.22 * ease(0.0075, 0.001, d)
    colour = colour * (1 - shut[..., None]) + np.array([0.16, 0.095, 0.075]) * shut[..., None]
    # 눈썹: 옛 눈썹이 있던 자리에 털을 한 올씩
    d, i = cKDTree(brow).query(p, workers=-1)
    mask = (d.reshape(h, w) < 0.0032) & ~lost
    dx, dy = np.gradient(where, axis=1), np.gradient(where, axis=0)
    ys, xs = np.nonzero(mask)
    side = np.sign(where[ys, xs, 0])
    inner, outer = np.abs(brow[:, 0]).min(), np.abs(brow[:, 0]).max()
    big = 3
    ink = Image.new("L", (w * big, h * big), 0)
    pen = ImageDraw.Draw(ink)
    # 가운데 줄에서 멀수록 성기게
    slot = np.round((np.abs(brow[:, 0]) - inner) / (outer - inner) * 24).astype(int)
    mid = np.array([[brow[slot == s, 1].min(), brow[slot == s, 1].max()] if (slot == s).any() else [np.nan, np.nan] for s in range(25)])
    for c in range(2):
        ok = ~np.isnan(mid[:, c])
        mid[:, c] = gaussian_filter(np.interp(np.arange(25), np.flatnonzero(ok), mid[ok, c]), 1.5)
    for j in rng.permutation(len(ys))[:4200]:
        q, s = where[ys[j], xs[j]], side[j]
        t = np.clip((abs(q[0]) - inner) / (outer - inner), 0, 1)
        low, high = np.interp(t * 24, np.arange(25), mid[:, 0]), np.interp(t * 24, np.arange(25), mid[:, 1])
        v = (q[1] - low) / max(high - low, 1e-4)
        if not 0.03 < v < 0.9 or rng.random() > (1.2 - abs(v - 0.45) * 1.6) * (0.45 + 0.55 * ease(0, 0.16, t)) * (1 - 0.45 * ease(0.75, 1, t)):
            continue
        way = np.array([s * 1.0, 1.0 - 1.35 * ease(0, 0.3, t) - 0.45 * t + 1.3 * (0.45 - v) * ease(0, 0.2, t) + rng.normal(0, 0.12), 0])
        way = way / np.linalg.norm(way) * rng.uniform(0.005, 0.0085) * (1 - 0.3 * t)
        trail = [np.array([xs[j], ys[j]], float)]
        for _ in range(4):
            c = np.clip(np.round(trail[-1]).astype(int), 0, [w - 1, h - 1])
            step = np.linalg.lstsq(np.stack([dx[c[1], c[0]], dy[c[1], c[0]]], 1), way / 4, rcond=None)[0]
            trail.append(trail[-1] + np.clip(step, -14, 14))
            way = way + np.array([0, -0.0006, 0])
        for k in range(4):
            pen.line([tuple(trail[k] * big), tuple(trail[k + 1] * big)], fill=int(rng.uniform(150, 215) * (1 - 0.2 * k)), width=[5, 5, 4, 2][k])
    hairs = np.asarray(ink.resize((w, h), Image.LANCZOS), float) / 255
    under = np.clip(gaussian_filter(hairs, 3.2) * 1.05, 0, 0.8)
    cover = np.clip(1 - (1 - hairs) * (1 - under), 0, 0.96)[..., None]
    colour = colour * (1 - cover) + np.array([0.062, 0.045, 0.04]) * cover
    slope = slope + np.stack([-np.gradient(hairs, axis=1), np.gradient(hairs, axis=0)], -1) * 0.5
    return colour, slope


def finer(q, near):
    """머리와 목의 삼각형을 넷으로 나누고, 결을 따라 둥글게 부풀린다."""
    q = {k: v.copy() for k, v in q.items()}
    on = (np.abs(q["at"][q["index"]][..., 0]) < near).all(1)
    f = q["index"][on]
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    pair, i = np.unique(e, axis=0, return_inverse=True)
    i = i.reshape(3, -1)
    a, b = pair.T
    more = {k: (v[a] + v[b]) / 2 for k, v in q.items() if k not in ("index", "part")}
    more["part"] = q["part"][a]
    down = lambda p, k: p - np.einsum("ij,ij->i", p - q["at"][k], q["normal"][k])[:, None] * q["normal"][k]
    more["at"] = more["at"] * 0.35 + 0.65 * (down(more["at"], a) + down(more["at"], b)) / 2
    more["normal"] = unit(more["normal"])
    n = len(q["at"])
    m = i + n
    fresh = np.concatenate([np.stack([f[:, 0], m[0], m[2]], 1), np.stack([m[0], f[:, 1], m[1]], 1), np.stack([m[2], m[1], f[:, 2]], 1), np.stack([m[0], m[1], m[2]], 1)])
    out = {k: np.concatenate([q[k], more[k]]) for k in more}
    out["index"] = np.concatenate([q["index"][~on], fresh])
    return out


# ── 머리카락 ────────────────────────────────────────────────

def flow(p, n):
    """머리카락이 빗긴 쪽: 옆과 뒤는 짧게 내려가고, 위는 앞의 가르마에서 솟아 양옆 뒤로 넘어간다."""
    top, left = ease(1.757, 1.775, p[:, 1])[:, None], (p[:, 0] > -0.026 + 0.12 * np.maximum(0, 0.02 - p[:, 2]))[:, None]
    rise = 1.25 * np.clip(n[:, 2], 0, 1)
    over = np.where(left, np.stack([0.8 + 0 * rise, rise - 0.3, -0.62 + 0 * rise], 1), np.stack([-0.6 + 0 * rise, rise - 0.25, -0.75 + 0 * rise], 1))
    short = np.stack([-0.15 * np.sign(p[:, 0]) * ease(-0.05, -0.1, p[:, 2]), -0.9 + 0 * rise, -0.55 * ease(-0.09, -0.04, p[:, 2])], 1)
    d = over * top + short * (1 - top)
    return unit(d - np.einsum("ij,ij->i", d, n)[:, None] * n)


def locks(hull, sprinkle):
    """머리 덩이의 겉을 따라 누운 가는 다발."""
    rng = np.random.default_rng(21)
    points, normal, _, _ = sprinkle(hull["at"], hull["normal"], hull["index"], 0.0016)
    out_ = np.einsum("ij,ij->i", unit(points - [0, 1.75, -0.03]), normal) > 0.05
    points, normal = points[out_], unit(normal[out_])
    tree = cKDTree(points)
    smooth = unit(normal[tree.query(points, 40)[1]].sum(1))
    order, taken, seeds = rng.permutation(len(points)), [], []
    gap = np.where(points[:, 1] > 1.772, 0.0064, 0.0062)
    open_ = np.ones(len(points), bool)
    for i in order:
        if open_[i]:
            seeds.append(i)
            open_[tree.query_ball_point(points[i], gap[i])] = False
    x, y, w, h = STRANDS
    verts, norms, uvs, tris, sway = [], [], [], [], []
    for i in seeds:
        p, top = points[i].copy(), points[i, 1] > 1.768
        long, wide, steps = (rng.uniform(0.045, 0.075), rng.uniform(0.0075, 0.0125), 6) if top else (rng.uniform(0.012, 0.02), rng.uniform(0.007, 0.0105), 2)
        lift, lean = rng.uniform(0.0004, 0.0028) if top else rng.uniform(0.0, 0.0009), rng.normal(0, 0.16 if top else 0.1)
        k, way, row = int(rng.integers(LOCKS)), None, []
        for s in range(steps + 1):
            t = s / steps
            d, j = tree.query(p)
            n = smooth[j]
            p = points[j] + n * 0.0002 + (p - points[j]) * min(0.3, 0.0012 / max(d, 1e-6))  # 덩이의 겉을 벗어나 삐치지 않는다
            go = flow(p[None], n[None])[0]
            across_ = np.cross(n, go)
            go = unit(go + across_ * lean)
            way = go if way is None else unit(way * 0.45 + go * 0.55)
            edge = unit(np.cross(n, way))
            up = lift * np.sin(np.pi * min(1, t * 1.15)) + 0.0006 + (0.0008 * t if top else 0.0004 * t)
            half = wide / 2 * (1 - 0.35 * t)
            for e in (-1, 1):
                row.append((p + n * (up - 0.0012 * (1 - 0 * t)) + edge * e * half, unit(n + edge * e * 0.35), [x + (k + 0.5 + e * 0.47) / LOCKS * w, y + t * (h - 6) + 3], 0.35 * t if top else 0))
            p = p + way * long / steps
        base = len(verts)
        for v, n, u, s in row:
            verts.append(v), norms.append(n), uvs.append(u), sway.append(s)
        for s in range(steps):
            a = base + s * 2
            tris += [[a, a + 1, a + 2], [a + 1, a + 3, a + 2]]
    print("locks", len(seeds), "faces", len(tris))
    return np.array(verts), np.array(norms), np.array(uvs) / SIZE, np.array(tris), np.array(sway)


def strands():
    """머리카락 다발의 그림: 가는 올이 끝에서 모이고 흩어진다."""
    x, y, w, h = STRANDS
    rng, big, one = np.random.default_rng(8), 3, w // LOCKS
    tone, cover = Image.new("L", (w * big, h * big), 96), Image.new("L", (w * big, h * big), 0)
    ink, mask = ImageDraw.Draw(tone), ImageDraw.Draw(cover)
    for k in range(LOCKS):
        tufts = rng.uniform(0.2, 0.8, 5)
        for j in range(120):
            a = rng.uniform(0.07, 0.93)
            tuft = tufts[np.abs(tufts - a).argmin()]
            end, pull, bow, light = rng.uniform(0.72, 0.995), rng.uniform(0.25, 0.8), rng.normal(0, 0.05), int(np.clip(rng.normal(118, 34), 40, 225))
            t = np.linspace(rng.uniform(0, 0.16) if j < 95 else rng.uniform(0, 0.4), end, 22)
            xs = a + (tuft - a) * pull * t**2 + bow * np.sin(t * 3)
            for m in range(21):
                line = [((k + np.clip(xs[m + i], 0.03, 0.97)) * one * big, t[m + i] * h * big) for i in (0, 1)]
                fat = max(1, round(6.5 * (1 - max(0, (t[m] - end + 0.3) / 0.3)) + 0.4))
                ink.line(line, fill=light, width=fat), mask.line(line, fill=255, width=fat)
    tone, cover = (np.asarray(v.resize((w, h), Image.LANCZOS), float) / 255 for v in (tone, cover))
    root = ease(0.0, 0.03, (np.arange(h) / h))[:, None]
    return tone * (0.55 + 0.45 * ease(0, 0.3, np.arange(h) / h))[:, None], cover * root


# ── 옷의 주름 ───────────────────────────────────────────────

LEG = np.array([[0.112, 1.02, -0.036], [0.112, 0.76, -0.03], [0.113, 0.55, -0.032], [0.114, 0.14, -0.078]])


def round_(name, p):
    """옷의 자리를 둘러 펼친 자리로: 한 바퀴의 각(0~1)과 높이(0~1), 그때의 가운데."""
    s = -1 if name.endswith("_r") else 1
    if name.startswith("leg"):
        y = p[:, 1]
        c = np.stack([np.interp(-y, -LEG[:, 1], LEG[:, k]) for k in (0, 2)], 1)
        a, t = np.arctan2(p[:, 2] - c[:, 1], -(p[:, 0] * s - c[:, 0])), (y - 0.1) / 0.96  # 솔기는 가랑이 안쪽
    elif name == "torso":
        a, t = np.arctan2(p[:, 0], -(p[:, 2] + 0.03)), (p[:, 1] - 0.9) / 0.72
        a = np.arctan2(-np.sin(a), -np.cos(a))  # 솔기는 열린 앞섶
    else:
        a, t = np.arctan2(p[:, 1] - 1.478, -(p[:, 2] + 0.068)), 1 - (p[:, 0] * s - 0.2) / 0.24
    return np.stack([a / (2 * np.pi) + 0.5, t], 1)


def wrap(q, names):
    """옷의 점에 그림 자리를 매긴다. names: 삼각형의 가운데를 보고 자리의 이름을 고르는 함수."""
    pick = names(q["at"][q["index"]].mean(1))
    old, uv, new = [], [], []
    for name in np.unique(pick):
        f = q["index"][pick == name]
        x, y, w, h = CLOTH[name]
        r = round_(name, q["at"])[f]
        u = r[..., 0]
        u = np.where((np.ptp(u, axis=1) > 0.5)[:, None] & (u < 0.5), u + 1, u)
        spot = np.stack([x + (u + WRAP / 2) / (1 + WRAP) * w, y + (1 - np.clip(r[..., 1], 0.004, 0.996)) * h], -1) / SIZE
        key = np.concatenate([f.reshape(-1, 1), np.round(spot.reshape(-1, 2) * 1e6).astype(int)], 1)
        key, i = np.unique(key, axis=0, return_inverse=True)
        new.append(i.reshape(-1, 3) + sum(map(len, old)))
        old.append(key[:, 0])
        uv.append(key[:, 1:] / 1e6)
    old = np.concatenate(old)
    out = {k: v[old] for k, v in q.items() if k != "index"}
    out["uv"], out["index"] = np.concatenate(uv), np.concatenate(new)
    return out


def borrowed(name, model, w, h):
    """청바지의 다리와 데님 재킷의 소매에서 주름만 옮겨 온다. 각과 높이가 같은 곳끼리 짝짓는다."""
    cloth, bump = model.suit("male_casualsuit05")
    s, leg = -1 if name.endswith("_r") else 1, name.startswith("leg")
    mid_uv, mid = cloth.uv[cloth.spot].mean(1), cloth.at[cloth.face].mean(1)
    if leg:
        on = (mid_uv[:, 0] < 0.59) & (mid_uv[:, 1] > 0.555) & (mid[:, 0] * s > -0.004)
    else:
        on = (mid_uv[:, 0] > 0.31) & (mid_uv[:, 0] < 0.83) & (mid_uv[:, 1] > 0.27) & (mid_uv[:, 1] < 0.55) & (mid[:, 0] * s > 0)
    f, t = cloth.face[on], cloth.spot[on]
    p = cloth.at[f] * [s, 1, 1]
    flat = p.reshape(-1, 3)
    if leg:
        way, low, high = np.array([0, 1.0, 0]), flat[:, 1].min(), flat[:, 1].max()
        side = np.array([1.0, 0, 0])
    else:  # 소매가 뻗은 쪽
        c = flat.mean(0)
        way = np.linalg.svd(flat - c, full_matrices=False)[2][0]
        way = way * -np.sign(way[0])  # 어깨 쪽이 위
        side = unit(np.array([0, 1.0, 0]) - way * way[1])
        low, high = (flat @ way).min(), (flat @ way).max()
    other = np.cross(way, side)
    tall = lambda v: v @ way
    cuts = np.linspace(low, high, 25)
    level = tall(flat)
    axis = []
    for a, b in zip(cuts[:-1], cuts[1:]):
        r = flat[(level >= a) & (level <= b)]
        axis.append([(r @ v).min() / 2 + (r @ v).max() / 2 if len(r) else np.nan for v in (side, other)])
    axis = np.array(axis)
    for k in range(2):
        ok = ~np.isnan(axis[:, k])
        axis[:, k] = gaussian_filter(np.interp(np.arange(24), np.flatnonzero(ok), axis[ok, k]), 1.5)
    mids = (cuts[:-1] + cuts[1:]) / 2
    # 촘촘히 뿌린 점마다 각, 높이, 기울기
    n_ = 60 if leg else 40
    g = np.random.default_rng(3).dirichlet([1, 1, 1], n_)
    at = np.einsum("sk,fkj->fsj", g, p).reshape(-1, 3)
    uv = np.einsum("sk,fkj->fsj", g, cloth.uv[t]).reshape(-1, 2)
    normal = unit(np.einsum("sk,fkj->fsj", g, cloth.normal[f] * [s, 1, 1]).reshape(-1, 3))
    e1, e2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]
    d1, d2 = cloth.uv[t[:, 1]] - cloth.uv[t[:, 0]], cloth.uv[t[:, 2]] - cloth.uv[t[:, 0]]
    det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]
    det = np.where(np.abs(det) < 1e-12, 1e-12, det)
    T = np.repeat(unit((e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det[:, None]), n_, 0)
    V = np.repeat(unit((e2 * d1[:, :1] - e1 * d2[:, :1]) / det[:, None]), n_, 0)
    b = look_up(bump, uv)
    tilt = (T * b[:, :1] - V * b[:, 1:2]) / np.maximum(b[:, 2:], 0.4)
    lv = tall(at)
    c = np.stack([np.interp(lv, mids, axis[:, k]) for k in range(2)], 1)
    a_, b_ = at @ side - c[:, 0], at @ other - c[:, 1]
    # 우리 옷의 각과 같은 뜻으로
    if leg:
        angle = np.arctan2(at[:, 2] - c[:, 1] * np.sign(other[2]), -(at[:, 0] - c[:, 0]))
        around = unit(np.stack([np.sin(angle), 0 * angle, np.cos(angle)], 1))
        high_ = np.interp(lv, [low, 0.47 * high + 0.53 * low, high], [0.02, 0.5, 0.965])
    else:
        angle = np.arctan2(a_, -b_ * np.sign(other[2]))
        up_, back_ = side, other * np.sign(other[2])
        around = np.cos(angle)[:, None] * up_ + np.sin(angle)[:, None] * back_
        high_ = np.interp(lv, [low, high], [-0.55, 1.05])
    around = unit(around - normal * np.einsum("ij,ij->i", around, normal)[:, None])
    axial = unit(way - normal * (normal @ way)[:, None])
    value = np.stack([np.einsum("ij,ij->i", tilt, around), np.einsum("ij,ij->i", tilt, axial)], 1)
    size = 1.0 if leg else 0.55
    tree = cKDTree(np.stack([np.cos(angle) * 0.085 * size, np.sin(angle) * 0.085 * size, high_ * size], 1))
    gx, gy = np.meshgrid((np.arange(w) + 0.5) / w * (1 + WRAP) - WRAP / 2, 1 - (np.arange(h) + 0.5) / h)
    q = (gx.ravel() - 0.5) * 2 * np.pi
    d, i = tree.query(np.stack([np.cos(q) * 0.085 * size, np.sin(q) * 0.085 * size, gy.ravel() * size], 1), 6, workers=-1)
    k = 1 / (d + 5e-4)
    out = (value[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1).reshape(h, w, 2)
    print(name, "folds", np.abs(out).mean().round(3), "far", d[:, 0].max().round(3))
    return gaussian_filter(out, (0.8, 0.8, 0))


def draped(w, h):
    """재킷 몸통의 주름: 겨드랑이에서 비스듬히 늘어지고, 아랫단 위에서 잡힌다."""
    rng, high = np.random.default_rng(12), np.zeros((h, w))
    gx, gy = np.meshgrid((np.arange(w) + 0.5) / w * (1 + WRAP) - WRAP / 2, 1 - (np.arange(h) + 0.5) / h)
    around, tall = 1.15, 0.72  # 한 바퀴와 높이의 길이(m)

    def fold(a, b, bend, wide, deep):
        nonlocal high
        t = np.linspace(0, 1, 90)[:, None]
        line = np.array(a) * (1 - t) + np.array(b) * t + np.array(bend) * np.sin(np.pi * t)
        near, along = np.full((h, w), 9.0), np.zeros((h, w))
        for i, (u, v) in enumerate(line):
            for turn in (-1, 0, 1):
                d = np.hypot((gx - u + turn) * around, (gy - v) * tall)
                on = d < near
                near[on], along[on] = d[on], i / 89
        high += 0.8 * deep * np.exp(-((near / (wide * (0.6 + 0.8 * along))) ** 2)) * ease(0, 0.18, along) * ease(1, 0.55, along)

    for side in (0.27, 0.73):  # 겨드랑이의 각
        s = 1 if side > 0.5 else -1
        for _ in range(9):
            fold((side + rng.normal(0, 0.012), 0.70 + rng.normal(0, 0.03)), (side + rng.uniform(-0.2, 0.2), rng.uniform(0.2, 0.5)), (rng.normal(0, 0.012), rng.normal(0, 0.02)), rng.uniform(0.007, 0.012), rng.uniform(0.002, 0.0045) * rng.choice([1, 1, -0.7]))
        for _ in range(5):  # 옆구리에서 가로로 눌린 주름
            v = rng.uniform(0.12, 0.42)
            fold((side + s * 0.02, v), (side + rng.choice([-1, 1]) * rng.uniform(0.07, 0.14), v + rng.normal(0, 0.04)), (0, rng.normal(0, 0.012)), rng.uniform(0.006, 0.009), rng.uniform(0.0018, 0.0035))
    for _ in range(26):  # 시보리 위로 모인 주름
        u = rng.uniform(0, 1)
        fold((u, 0.062), (u + rng.normal(0, 0.02), rng.uniform(0.11, 0.24)), (rng.normal(0, 0.006), 0), rng.uniform(0.005, 0.009), rng.uniform(0.0015, 0.0034))
    high += gaussian_filter(np.random.default_rng(2).normal(0, 1, (h, w)), (26, 14), mode="wrap") * 0.09
    return np.stack([-np.gradient(high, axis=1) / (around * (1 + WRAP) / w), np.gradient(high, axis=0) / (tall / h)], -1)


def fold_picture(fine, folder_model):
    for name, (x, y, w, h) in CLOTH.items():
        s = draped(w, h) if name == "torso" else borrowed(name, folder_model, w, h) * (1.25 if name.startswith("leg") else 1.1)
        fine[y : y + h, x : x + w, :2] = s
        # 기울기를 거꾸로 쌓아 골의 깊이를 어림하고, 골을 조금 어둡게
        fx, fy = np.fft.fftfreq(w)[None], np.fft.fftfreq(h)[:, None]
        gx, gy = np.fft.fft2(-s[..., 0]), np.fft.fft2(s[..., 1])
        deep = np.real(np.fft.ifft2((gx * fx + gy * fy) / (2j * np.pi * np.where(fx**2 + fy**2 < 1e-9, 1, fx**2 + fy**2))))
        deep = deep - gaussian_filter(deep, 16)
        fine[y : y + h, x : x + w, 2] = np.clip(1 + deep / (deep.std() * 2) * (0.07 if name == "torso" else 0.17), 0.55, 1)


def save(out, sheet, fine):
    x, y, w, h = STRANDS
    alpha = np.ones((SIZE, SIZE))
    sheet[UNDER[1] - 12 : UNDER[1] + 12, UNDER[0] - 12 : UNDER[0] + 12] = 0.4
    tone, cover = strands()
    sheet[y : y + h, x : x + w] = tone[..., None]
    alpha[y : y + h, x : x + w] = cover
    byte = lambda v: (np.clip(v, 0, 1) * 255 + 0.5).astype("u1")
    Image.fromarray(byte(np.dstack([sheet, alpha])), "RGBA").save(out / "hero.webp", quality=88, method=6, exact=True)
    packed = np.dstack([0.5 + 0.5 * fine[..., 0] / STEEP, 0.5 + 0.5 * fine[..., 1] / STEEP, fine[..., 2]])
    Image.fromarray(byte(packed)).save(out / "hero-fine.webp", quality=86, method=6)
