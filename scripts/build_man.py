"""3D 임장에서 내가 조종하는 사람을 실제 인체 자료로 빚어 web_mobile/assets/tour/hero.bin, hero.webp, hero-fine.webp 로 만든다.

    python scripts/build_man.py <작업 폴더>

numpy, scipy, Pillow가 필요하다. 작업 폴더에는 아래 묶음을 받아 둔다. 쓰는 것은 모두 CC0(공유 저작물)이다.

    makehuman/mpfb2.zip                    https://github.com/makehumancommunity/mpfb2 (몸, 생김새 조절값, 뼈대. 프로그램은 쓰지 않는다)
    makehuman/makehuman_system_assets.zip  https://static.makehumancommunity.org/assets/assetpacks/ (살갗, 눈, 머리, 옷)
    makehuman/shoes01.zip                  (같은 곳. 목이 짧은 구두)
    universal-base-characters.zip, universal-animation-library.zip  (build_hero.py와 같다. 동작과 그 뼈대)

동작은 Quaternius의 뼈대로 만든 것이다. 새 몸의 뼈가 그 뼈대와 같은 쪽을 보게 돌리는 회전을 lower에 담아 두므로 동작은 고치지 않고 그대로 쓴다.
"""
import gzip
import io
import json
import os
import re
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from build_hero import OUT, Bones, ease, load, motion, normals, quaternion, shade, sprinkle, turn

SKIN, EYE, BROW, HAIR, LASH, SUIT, SHOE = range(7)
LOCKS = os.environ.get("HAIR", "short01")
TALL = 1.84  # 맨발의 키(m)
HANG = 0.13  # 팔을 모으는 각(rad)
BACK = 0.04  # 몸의 가운데가 디딘 자리에 오게 뒤로 옮긴다

# 생김새: 어깨가 넓고 근육이 잡힌 서른 살 안팎의 한국 남자. 이름은 MakeHuman의 조절값이고 lr은 왼쪽과 오른쪽을 함께 바꾼다
SHAPE = {
    "macrodetails/asian-male-young": 1,
    "macrodetails/universal-male-young-maxmuscle-averageweight": 0.72,
    "macrodetails/universal-male-young-averagemuscle-averageweight": 0.28,
    "macrodetails/height/male-young-maxmuscle-averageweight-maxheight": 0.3,
    "macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions": 0.75,
    "torso/torso-vshape-incr": 0.35,
    "torso/measure-shoulder-dist-incr": 0.25,
    "chin/chin-width-incr": 0.25,
    "chin/chin-prominent-incr": 0.3,
    "chin/chin-bones-incr": 0.35,
    "head/head-square": 0.15,
    "head/head-fat-decr": 0.35,
    "head/head-scale-horiz-decr": 0.2,
    "forehead/forehead-scale-vert-decr": 0.6,
    "nose/nose-width2-decr": 0.35,
    "nose/nose-width3-decr": 0.3,
    "nose/nose-hump-incr": 0.2,
    "nose/nose-scale-depth-incr": 0.3,
    "cheek/lr-cheek-bones-incr": 0.25,
    "eyes/lr-eye-scale-incr": 0.2,
    "eyes/lr-eye-trans-up": 0.1,
    "mouth/mouth-scale-horiz-decr": 0.15,
    "neck/neck-scale-horiz-incr": 0.3,
}
MOODS = {"blink": ["eye-left-closure", "eye-right-closure"], "frown": ["eyebrows-left-down", "eyebrows-right-down"], "smile": ["mouth-corner-puller"]}

# 그림 한 장(2048²)에 모아 놓는 자리: (원본에서 잘라 낼 곳 0~1), (놓을 자리와 크기 px)
SIZE = 2048
PLACES = {
    "head": ((0.632, 0.17, 1.0, 0.872), (4, 4, 712, 1428)),
    "arm": ((0.0, 0.0, 0.765, 0.27), (4, 1440, 712, 250)),
    "hand": ((0.36, 0.785, 0.78, 1.0), (4, 1698, 662, 344)),
    "suit": ((0.0, 0.0, 1.0, 1.0), (724, 4, 1016, 1016)),
    "hair": ((0.0, 0.0, 1.0, 1.0), (724, 1028, 760, 760)),
    "shoe": ((0.0, 0.0, 1.0, 1.0), (1492, 1028, 552, 552)),
    "eye": ((0.0, 0.0, 1.0, 1.0), (1748, 4, 296, 296)),
    "brow": ((0.0, 0.0, 1.0, 1.0), (1748, 308, 296, 296)),
    "lash": ((0.0, 0.0, 1.0, 1.0), (1748, 612, 296, 296)),
}


class Box:
    def __init__(self, path):
        self.zip = zipfile.ZipFile(path)
        self.names = self.zip.namelist()

    def __call__(self, end):
        return self.zip.read(next(n for n in self.names if n.endswith(end)))

    def picture(self, end, mode="RGBA"):
        return Image.open(io.BytesIO(self(end))).convert(mode)


class Obj:
    """점, 그림 자리, 삼각형. 묶음의 이름은 삼각형마다 적는다."""

    def __init__(self, text):
        at, uv, face, spot, group, name = [], [], [], [], [], ""
        for line in text.splitlines():
            w = line.split()
            if not w:
                continue
            if w[0] == "v":
                at.append(w[1:4])
            elif w[0] == "vt":
                uv.append(w[1:3])
            elif w[0] == "g":
                name = w[1] if len(w) > 1 else ""
            elif w[0] == "f":
                c = [[int(k or 0) - 1 for k in (v.split("/") + ["0"])[:2]] for v in w[1:]]
                for i in range(1, len(c) - 1):
                    t = (c[0], c[i], c[i + 1])
                    face.append([k[0] for k in t])
                    spot.append([k[1] for k in t])
                    group.append(name)
        self.at, self.uv = np.array(at, float), np.array(uv, float)
        self.face, self.spot, self.group = np.array(face), np.array(spot), np.array(group)


class Cloth:
    """몸의 점 세 개에 매달린 것(mhclo): 몸이 바뀌면 따라 바뀐다."""

    def __init__(self, box, folder, name=None):
        name = name or folder.rsplit("/", 1)[-1]
        text = box(f"{folder}/{name}.mhclo").decode("utf8", "replace")
        self.scale = [tuple(float(v) for v in re.search(rf"^{a}_scale (.*)$", text, re.M)[1].split()) for a in "xyz"]
        rows, gone, mode = [], [], None
        for line in text.splitlines():
            w = line.split()
            if not w or w[0] == "#":
                continue
            if w[0] in ("verts", "delete_verts", "weights"):
                mode = w[0]
            elif mode == "verts" and re.match(r"^-?\d", w[0]):
                rows.append([int(w[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(w) == 1 else [float(v) for v in w])
            elif mode == "delete_verts":
                k = 0
                while k < len(w):
                    if k + 2 < len(w) and w[k + 1] == "-":
                        gone += range(int(w[k]), int(w[k + 2]) + 1)
                        k += 3
                    else:
                        gone.append(int(w[k]))
                        k += 1
        rows = np.array(rows, float)
        self.on, self.share, self.off, self.gone = rows[:, :3].astype(int), rows[:, 3:6], rows[:, 6:9], gone
        self.obj = Obj(box(f"{folder}/{re.search(r'^obj_file (.*)$', text, re.M)[1].strip().rsplit('/', 1)[-1]}").decode("utf8", "replace"))
        assert len(self.obj.at) == len(rows), folder

    def blend(self, values):
        return np.einsum("ij,ijk->ik", self.share, values[self.on])

    def fit(self, body):
        k = [abs(body[int(a), i] - body[int(b), i]) / long for i, (a, b, long) in enumerate(self.scale)]
        return self.blend(body) + self.off * k


def target(box, name, n):
    out = np.zeros((n, 3))
    for line in gzip.decompress(box(f"data/targets/{name}.target.gz")).decode().splitlines():
        w = line.split()
        if len(w) == 4 and w[0] != "#":
            out[int(w[0])] = [float(v) for v in w[1:]]
    return out


def shaped(box, base):
    at = base.copy()
    for name, k in SHAPE.items():
        for one in ([name.replace("/lr-", f"/{s}-") for s in "lr"] if "/lr-" in name else [name]):
            at += target(box, one, len(base)) * k
    return at


def skeleton(box, base, at, old, folder):
    """새 몸의 뼈 자리와 무게. 이름과 차례는 동작을 만든 뼈대를 따른다."""
    rig = json.loads(box("rig.game_engine.json"))
    held = json.loads(box("weights.game_engine.json"))["weights"]
    spots = {g: np.unique(base.face[base.group == g]) for g in np.unique(base.group)}
    end = lambda e: at[spots[e["cube_name"]]].mean(0) if e["strategy"] == "CUBE" else np.mean([at[i] for i in e["vertex_indices"]], 0)
    key = lambda n: "head" if n == "Head" else n
    bones = object.__new__(Bones)
    bones.names, bones.parent = old.names, old.parent
    bones.bind = np.array([end(rig[key(n)]["head"]) for n in old.names])
    tips = np.array([end(rig[key(n)]["tail"]) for n in old.names])
    weight = np.zeros((len(at), len(old.names)))
    for k, n in enumerate(old.names):
        for i, w in held[key(n)]:
            weight[i, k] = w
    # 새 몸의 뼈를 동작을 만든 뼈대가 팔을 뻗고 선 자세와 같은 쪽으로 돌린다
    ix, same = old.names.index, [np.eye(3)] * len(old.names)
    child = {}
    for k, p in enumerate(old.parent):
        child.setdefault(p, k)
    for s in "lr":
        for a, b in (("thigh", "calf"), ("calf", "foot"), ("upperarm", "lowerarm"), ("lowerarm", "hand")):
            k, t = ix(f"{a}_{s}"), ix(f"{b}_{s}")
            up = same[old.parent[k]] if a in ("calf", "lowerarm") else np.eye(3)
            same[k] = turn(up @ (bones.bind[t] - bones.bind[k]), old.bind[t] - old.bind[k]) @ up
        frame = lambda p: (lambda x, y: np.stack([x, np.cross(y, x) / np.linalg.norm(np.cross(y, x)), np.cross(x, np.cross(y, x) / np.linalg.norm(np.cross(y, x)))], 1))((lambda v: v / np.linalg.norm(v))(p[ix(f"middle_01_{s}")] - p[ix(f"hand_{s}")]), p[ix(f"index_01_{s}")] - p[ix(f"pinky_01_{s}")])
        hand = frame(old.bind) @ frame(bones.bind).T
        same[ix(f"hand_{s}")] = hand
        for finger in ("thumb", "index", "middle", "ring", "pinky"):
            for j in (1, 2, 3):
                k = ix(f"{finger}_0{j}_{s}")
                up = same[old.parent[k]]
                if j < 3:
                    n = ix(f"{finger}_0{j + 1}_{s}")
                    same[k] = turn(up @ (bones.bind[n] - bones.bind[k]), old.bind[n] - old.bind[k]) @ up
                else:
                    same[k] = up
    def ease_in(n):  # 팔을 벌리고 서지 않게 옆구리로 조금 모은다
        s = {"l": -1, "r": 1}.get(n[-1], 0) if re.match(r"(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_", n) else 0
        c, d = np.cos(HANG), np.sin(HANG) * s
        return np.array([[c, -d, 0], [d, c, 0], [0, 0, 1]])

    bones.lower = [ease_in(n) @ low @ m for n, low, m in zip(old.names, old.lower, same)]
    bones.rest = bones.bind.copy()
    for k, p in enumerate(bones.parent):
        if p >= 0:
            bones.rest[k] = bones.rest[p] + bones.lower[p] @ (bones.bind[k] - bones.bind[p])
    return bones, weight


def split(at, uv, face, spot, place, **more):
    """그림 자리가 다른 점을 나누고, 모아 놓은 그림의 자리로 옮긴다."""
    pair = np.stack([face.ravel(), spot.ravel()], 1)
    used, index = np.unique(pair, axis=0, return_inverse=True)
    v = used[:, 0]
    n = normals(at, face)
    q = np.stack([uv[used[:, 1], 0], 1 - uv[used[:, 1], 1]], 1)
    q = np.concatenate([put(q[i : i + 1], place[i] if isinstance(place, list) else place) for i in range(len(q))]) if isinstance(place, list) else put(q, place)
    return dict(at=at[v], normal=n[v], uv=q, index=index.reshape(-1, 3), **{k: m[v] for k, m in more.items()})


def put(uv, name):
    (x0, y0, x1, y1), (x, y, w, h) = PLACES[name]
    return np.stack([x + (uv[:, 0] - x0) / (x1 - x0) * w, y + (uv[:, 1] - y0) / (y1 - y0) * h], 1) / SIZE


def join(parts):
    start = np.cumsum([0] + [len(q["at"]) for q in parts])
    out = {k: np.concatenate([q[k] for q in parts]) for k in parts[0] if k != "index"}
    out["index"] = np.concatenate([q["index"] + s for q, s in zip(parts, start)])
    return out


# ── 그림 ────────────────────────────────────────────────────

def bleed(picture, rounds=5):
    """비치는 곳의 색을 가까운 털의 색으로 채워 테두리가 희거나 검게 뜨지 않게 한다."""
    v = np.asarray(picture.convert("RGBA"), float) / 255
    c, a = v[..., :3] * v[..., 3:], v[..., 3:]
    out, have = c.copy(), a.copy()
    for k in range(rounds):
        s = 2.0**k * 1.5
        c2, a2 = np.stack([gaussian_filter(c[..., i], s) for i in range(3)], -1), gaussian_filter(a[..., 0], s)[..., None]
        need = 1 - np.clip(have, 0, 1)
        fill = a2 > 1e-3
        out += np.where(fill, c2 / np.maximum(a2, 1e-3), 0) * need * fill
        have = np.where(fill, 1, have)
    return Image.fromarray((np.clip(np.concatenate([out, a], -1), 0, 1) * 255).astype("u1"), "RGBA")


def slopes(height, strength):
    """높이 그림에서 겉면의 기울기를 낸다."""
    dy, dx = np.gradient(height)
    return np.clip(0.5 - dx * strength, 0, 1), np.clip(0.5 + dy * strength, 0, 1)


def spread(q, name):
    """머리 그림의 화소마다 그 자리가 몸의 어디인지 적은 지도. 얼굴에 눈썹과 머리 뿌리를 그려 넣을 때 쓴다."""
    x, y, w, h = PLACES[name][1]
    where = np.full((h, w, 3), np.nan)
    p, at = q["uv"] * SIZE - [x, y], q["at"]
    for f in q["index"]:
        a, b, c = p[f]
        low, high = np.floor(np.min([a, b, c], 0)).astype(int) - 1, np.ceil(np.max([a, b, c], 0)).astype(int) + 2
        low, high = np.maximum(low, 0), np.minimum(high, [w, h])
        area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(area) < 1e-6 or (high <= low).any():
            continue
        gx, gy = np.meshgrid(np.arange(low[0], high[0]) + 0.5, np.arange(low[1], high[1]) + 0.5)
        u = ((gx - a[0]) * (c[1] - a[1]) - (gy - a[1]) * (c[0] - a[0])) / area
        v = ((b[0] - a[0]) * (gy - a[1]) - (b[1] - a[1]) * (gx - a[0])) / area
        on = (u > -0.02) & (v > -0.02) & (u + v < 1.02)
        where[low[1] : high[1], low[0] : high[0]][on] = at[f[0]] + u[on][:, None] * (at[f[1]] - at[f[0]]) + v[on][:, None] * (at[f[2]] - at[f[0]])
    return where


def brush(where, brow, hair, eye):
    """얼굴에 얹을 색과 짙기: 눈썹, 이마선의 잔머리, 턱의 옅은 수염 자국."""
    h, w = where.shape[:2]
    on = ~np.isnan(where[..., 0])
    p = where[on]
    ink, thick = np.zeros((h, w, 3)), np.zeros((h, w))
    rng = np.random.default_rng(9)
    # 이마선: 머리카락 덩이의 끝에서 살 쪽으로 몇 mm를 가는 털로 흐린다
    d = np.full((h, w), 1.0)
    d[on] = cKDTree(sprinkle(hair["at"], hair["normal"], hair["index"], 0.002)[0]).query(p, workers=-1)[0]
    strand = gaussian_filter(rng.normal(0, 1, (h, w)), (0.7, 3.2))
    strand = np.clip(0.5 + strand / strand.std() * 0.32, 0, 1)
    root = np.clip(ease(0.013, 0.003, d) * 1.5 - strand * 0.75, 0, 1)
    jaw = np.zeros((h, w))
    y, z, a = p[:, 1] - eye[1], p[:, 2] - eye[2], np.abs(p[:, 0])
    beard = ease(-0.052, -0.068, y) * ease(-0.135, -0.115, y) * ease(-0.085, -0.045, z) * (1 - ease(0.024, 0.016, a) * ease(-0.062, -0.066, y) * ease(-0.088, -0.084, y))
    jaw[on] = beard
    dots = gaussian_filter(rng.normal(0, 1, (h, w)), 0.8)
    jaw = gaussian_filter(jaw, 14) * np.clip(0.5 + dots / dots.std() * 0.25, 0, 1) * 0.2
    # 눈썹
    points, _, pick, share = sprinkle(brow["at"], brow["normal"], brow["index"], 0.00022)
    spot = (brow["uv"][brow["index"][pick]] * share).sum(1)
    dist, i = cKDTree(points).query(p, workers=-1)
    (_, (x0, y0, wide, high)), picture = PLACES["brow"], brow["picture"]
    u = np.clip(((spot[i, 0] * SIZE - x0) / wide * picture.shape[1]).astype(int), 0, picture.shape[1] - 1)
    v = np.clip(((spot[i, 1] * SIZE - y0) / high * picture.shape[0]).astype(int), 0, picture.shape[0] - 1)
    hairs = np.zeros((h, w))
    hairs[on] = picture[v, u] * ease(0.005, 0.003, dist)
    hairs = np.clip(gaussian_filter(hairs, 0.7) * 1.7, 0, 0.93)
    for tone, k in ((np.array([70, 66, 68]), jaw), (np.array([26, 21, 19]), root * 0.92), (np.array([30, 23, 20]), hairs)):
        ink = ink * (1 - k[..., None]) + tone * k[..., None]
        thick = thick * (1 - k) + k
    return np.concatenate([ink / np.maximum(thick, 1e-3)[..., None], thick[..., None] * 255], -1)


def paint(assets, lashes, shoes, make_up):
    sheet = Image.new("RGBA", (SIZE, SIZE), (128, 100, 80, 255))
    fine = np.zeros((SIZE, SIZE, 3), "f4")
    fine[..., :2], fine[..., 2] = 0.5, 1

    def lay(name, picture, bump=None, shadow=None):
        (x0, y0, x1, y1), (x, y, w, h) = PLACES[name]
        crop = lambda im: im.crop([round(v * s) for v, s in zip((x0, y0, x1, y1), im.size * 2)]).resize((w, h), Image.LANCZOS)
        # 가장자리를 몇 칸 늘려 밉맵에서 옆 그림이 새지 않게
        for d in (3, 2, 1):
            for p in ((-d, 0), (d, 0), (0, -d), (0, d)):
                sheet.paste(crop(picture), (max(0, x + p[0]), max(0, y + p[1])))
        sheet.paste(crop(picture), (x, y))
        if bump is not None:
            fine[y : y + h, x : x + w, :2] = np.stack([np.asarray(crop(Image.fromarray((b * 255).astype("u1"))), "f4") / 255 for b in bump], -1)
        if shadow is not None:
            fine[y : y + h, x : x + w, 2] = np.asarray(crop(shadow), "f4") / 255

    skin = assets.picture("skins/young_asian_male/young_lightskinned_male_diffuse3.png")
    grey = np.asarray(skin.convert("L"), "f4") / 255
    pore = slopes(gaussian_filter(grey, 0.8) - gaussian_filter(grey, 6), 5)
    for name in ("head", "arm", "hand"):
        lay(name, skin, pore)
    suit = assets.picture("male_casualsuit06_diffuse.png", "RGB")
    ao = assets.picture("male_casualsuit06_ao.png", "L")
    c = np.asarray(suit, "f4") / 255
    v = np.arange(c.shape[0])[:, None] / c.shape[0]
    tee = np.broadcast_to(v < 0.43, c.shape[:2]) & (np.abs(c - 0.815).max(-1) < 2)
    weave = np.random.default_rng(5).normal(0, 1, c.shape[:2])
    cloth = 1 + 0.035 * gaussian_filter(weave, (0.6, 1.6)) * 2 + 0.05 * gaussian_filter(weave, 40) * 60
    c = np.where(tee[..., None], np.array([0.2, 0.21, 0.225]) * cloth[..., None], (c * 0.45 + c.mean(-1, keepdims=True) * 0.55) * [0.36, 0.39, 0.45])
    n = np.asarray(assets.picture("male_casualsuit06_normal.png", "RGB"), "f4") / 255
    lay("suit", Image.fromarray((np.clip(c, 0, 1) * 255).astype("u1")).convert("RGBA"), (n[..., 0], n[..., 1]), ao)
    boot = shoes.picture("toigo_ankle_boots_male/boots_ankle_male_diffuse.png") if any("boots_ankle_male_diffuse.png" in n for n in shoes.names) else shoes.picture(next(n for n in shoes.names if "toigo_ankle_boots_male" in n and n.endswith(".png") and "norm" not in n.lower()))
    lay("shoe", boot)
    lay("hair", bleed(assets.picture(f"{LOCKS}_diffuse.png")))
    lay("eye", assets.picture("eyes/materials/brown_eye.png"))
    x, y, w, h = PLACES["head"][1]
    over = Image.fromarray(np.clip(make_up, 0, 255).astype("u1"), "RGBA")
    sheet.paste(over, (x, y), over)
    sheet.putalpha(Image.composite(sheet.getchannel("A"), Image.new("L", sheet.size, 255), Image.fromarray(np.uint8(np.arange(SIZE)[None] * np.ones((SIZE, 1)) > 720) * 255)))
    lay("lash", bleed(lashes))
    sheet.save(OUT / "hero.webp", quality=88, method=6, exact=True)
    Image.fromarray((np.clip(fine, 0, 1) * 255).astype("u1")).resize((1024, 1024), Image.LANCZOS).save(OUT / "hero-fine.webp", quality=88, method=6)


# ── 묶기 ────────────────────────────────────────────────────

def main(folder):
    make = folder / "makehuman"
    core, assets, shoes = (Box(make / f"{n}.zip") for n in ("mpfb2", "makehuman_system_assets", "shoes01"))
    man, _, clips, _, _ = load(folder)
    old = Bones(man)
    base = Obj(core("3dobjs/base.obj").decode())
    at = shaped(core, base.at)
    moods = {}
    for k, names in MOODS.items():
        moods[k] = sum(target(core, f"expression/units/asian/{n}", len(at)) for n in names)
    skin_face = base.group == "body"
    body_points = np.unique(base.face[skin_face])
    k = TALL / np.ptp(at[body_points, 1])
    boots = Cloth(shoes, "clothes/toigo_ankle_boots_male")
    under = boots.fit(at)[:, 1].min()
    settle = lambda p: (p - [0, under, 0]) * k - [0, 0, BACK]
    bones, weight = skeleton(core, base, at, old, folder)
    bones.bind = settle(bones.bind)
    bones.rest = bones.rest.copy()
    for i, p in enumerate(bones.parent):
        bones.rest[i] = bones.bind[i] if p < 0 else bones.rest[p] + bones.lower[p] @ (bones.bind[i] - bones.bind[p])
    bare = weight.sum(1) < 1e-6
    tree = cKDTree(at[~bare])
    weight[bare] = weight[~bare][tree.query(at[bare])[1]]
    mood = np.concatenate([moods[k_] for k_ in MOODS], 1) * k

    suit = Cloth(assets, "clothes/male_casualsuit06")
    wear = {HAIR: (Cloth(assets, f"hair/{LOCKS}"), "hair"), EYE: (Cloth(assets, "eyes/low-poly"), "eye"), BROW: (Cloth(assets, "eyebrows/eyebrow009"), "brow"), LASH: (Cloth(assets, "eyelashes/eyelashes01"), "lash"), SUIT: (suit, "suit"), SHOE: (boots, "shoe")}
    gone = np.zeros(len(at), bool)
    gone[suit.gone + boots.gone] = True
    # 옷 바로 밑에 숨은 살은 비집고 나오지 않게 뺀다. 목과 소매의 구멍 가까이는 남긴다
    top, skin_at = settle(suit.fit(at)), settle(at)
    f = suit.obj.face
    e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    e, count = np.unique(e, axis=0, return_counts=True)
    rim = cKDTree(top[np.unique(e[count == 1])])
    d, i = cKDTree(top).query(skin_at)
    over = ((top[i] - skin_at) * normals(top, f)[i]).sum(1)
    gone |= (d < 0.04) & (over > -0.012) & (rim.query(skin_at)[0] > 0.035)
    keep = skin_face & ~gone[base.face].any(1)
    parts = []

    def add(kind, q):
        n = len(q["at"])
        w = q["weight"]
        w = np.where(w == np.sort(w, 1)[:, -4:-3], w, w) / np.maximum(w.sum(1, keepdims=True), 1e-9)
        q = {**q, "weight": w, "part": np.full(n, kind), "sway": np.zeros(n), "shine": np.ones(n)}
        parts.append(q)
        print("part", kind, "points", n, "faces", len(q["index"]))

    uv = np.stack([base.uv[:, 0], 1 - base.uv[:, 1]], 1)
    centre = uv[base.spot].mean(1)
    pieces = []
    for name in ("head", "arm", "hand"):
        (x0, y0, x1, y1), _ = PLACES[name]
        here = keep & (centre[:, 0] > x0) & (centre[:, 0] < x1) & (centre[:, 1] > y0) & (centre[:, 1] < y1)
        if here.any():
            pieces.append((name, here))
    left = keep.copy()
    whole = normals(settle(at), base.face[skin_face])
    skins = []
    for name, here in pieces:
        here = here & left
        left &= ~here
        q = split(settle(at), base.uv, base.face[here], base.spot[here], name, weight=weight, mood=mood, whole=whole)
        q["normal"] = q.pop("whole")
        skins.append(q)
    if left.any():
        c = settle(at)[base.face[left]].mean(1)
        print("skin faces without a picture", left.sum(), "from", c.min(0).round(2), "to", c.max(0).round(2), "uv", centre[left].min(0).round(2), centre[left].max(0).round(2))
    add(SKIN, join(skins))
    for kind, (cloth, name) in wear.items():
        p = settle(cloth.fit(at))
        o = cloth.obj
        w, m = cloth.blend(weight), cloth.blend(mood)
        w = np.maximum(w, 0)
        if kind in (HAIR, EYE, BROW, LASH):
            w[:] = 0
            w[:, bones.names.index("Head")] = 1
        if kind in (EYE, HAIR, SUIT, SHOE):
            m[:] = 0
        face_, spot_ = o.face, o.spot
        if kind == LASH:  # 아래 속눈썹은 인형 같아 보이므로 뺀다
            c = p[face_].mean(1)
            top = c[:, 1] > p[:, 1].min() + 0.42 * np.ptp(p[:, 1])
            face_, spot_ = face_[top], spot_[top]
        q = split(p, o.uv, face_, spot_, name, weight=w, mood=m)
        if kind == BROW:
            brow = q  # 살갗 그림에 그려 넣는다
        else:
            add(kind, q)
    face_map = None
    if "still" not in sys.argv:
        hair = next(q for q in parts if q["part"][0] == HAIR)
        brow["picture"] = np.asarray(assets.picture("eyebrows/eyebrow009/eyebrow009.png").getchannel("A"), float) / 255
        globe = next(q for q in parts if q["part"][0] == EYE)["at"]
        face_map = brush(spread(skins[0], "head"), brow, hair, globe[globe[:, 0] > 0].mean(0))
    shade([q for q in parts if q["part"][0] not in (BROW, LASH, EYE)])
    all_ = join(parts)
    p = all_["at"]
    names = bones.names
    arm = sum(all_["weight"][:, i] for i, n in enumerate(names) if re.match(r"(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)", n))
    hand = sum(all_["weight"][:, i] for i, n in enumerate(names) if re.match(r"(hand|index|middle|ring|pinky|thumb)", n))
    eyes = [p[(all_["part"] == EYE) & (p[:, 0] * s > 0)] for s in (1, -1)]
    eye = [((e.min(0) + e.max(0)) / 2).round(5).tolist() for e in eyes]

    n = len(p)
    order = np.argsort(-all_["weight"], 1)[:, :4]
    w = np.take_along_axis(all_["weight"], order, 1)
    w = np.floor(w / w.sum(1, keepdims=True) * 255 + 0.5)
    w[:, 0] += 255 - w.sum(1)
    blocks, size = [], 0
    at_ = lambda name: names.index(name)
    head = {"bones": names, "parent": bones.parent, "bind": bones.bind.round(5).tolist(), "rest": bones.rest.round(5).tolist(), "lower": [quaternion(m).round(6).tolist() for m in bones.lower], "eye": eye, "mesh": {}, "clips": {}}

    def store(v):
        nonlocal size
        raw = v.tobytes()
        raw += b"\0" * (-len(raw) % 4)
        blocks.append(raw)
        size += len(raw)
        return size - len(raw)

    byte = lambda v: np.clip(np.round(v * 255), 0, 255).astype("u1")
    far = np.abs(all_["mood"]).max()
    head["mood"] = round(float(far), 6)
    m = np.round(all_["mood"] / far * 127).astype("i1")
    mesh = {
        "at": (np.round(np.c_[p, np.zeros(n)] * 16000).astype("<i2"), 4),
        "normal": (np.round(np.c_[all_["normal"], np.zeros(n)] * 127).astype("i1"), 4),
        "uv": (np.round(np.clip(all_["uv"], 0, 1) * 65535).astype("<u2"), 2),
        "joint": (order.astype("u1"), 4), "weight": (w.astype("u1"), 4),
        "tag": (np.stack([all_["part"].astype("u1"), byte(hand), byte(all_["shine"]), byte(arm)], 1), 4),
        "blink": (np.c_[m[:, 0:3], np.zeros(n, "i1")], 4), "frown": (np.c_[m[:, 3:6], np.zeros(n, "i1")], 4), "smile": (np.c_[m[:, 6:9], np.zeros(n, "i1")], 4),
        "index": (all_["index"].astype("<u2"), 1),
    }
    assert n < 65536
    for key, (v, wide) in mesh.items():
        head["mesh"][key] = [store(v), v.size, v.dtype.str.strip("<|=")]
    guide = object.__new__(Bones)
    guide.names, guide.parent, guide.lower = old.names, old.parent, old.lower
    guide.bind = bones.bind + [0, 0.02, 0]  # motion은 여기서 밑창 두께를 뺀다
    for key, c in motion(clips, guide).items():
        head["clips"][key] = {"frames": len(c["spin"]), "time": round(c["time"], 4), "loop": c["loop"], "long": round(c["long"], 4), "spin": store(np.round(c["spin"] * 32767).astype("<i2")), "move": store(c["move"].astype("<f4")), "down": store(c["down"].astype("<f4"))}
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    (OUT / "hero.bin").write_bytes(struct.pack("<I", len(text)) + text + b"".join(blocks))
    if "still" not in sys.argv:
        paint(assets, assets.picture("eyelashes/eyelashes01/eyelashes01.png"), shoes, face_map)
    print("points", n, "faces", len(all_["index"]), "bytes", size + len(text), "mood", far, "eye", eye, "top", p[:, 1].max())
    for name in ("pelvis", "upperarm_l", "lowerarm_l", "hand_l", "thigh_l", "calf_l", "foot_l", "ball_l", "Head"):
        print(name, "bind", bones.bind[at_(name)].round(4).tolist(), "rest", bones.rest[at_(name)].round(4).tolist(), "old", old.rest[at_(name)].round(4).tolist())


if __name__ == "__main__":
    main(Path(sys.argv[1]))
