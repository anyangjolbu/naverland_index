"""3D 임장의 시민과 운전자가 나눠 입는 몸, 머리, 옷, 모자, 가방을 묶어 web_mobile/assets/tour/folk.bin.br 과 folk.webp 로 만든다.

    python scripts/build_folk.py <작업 폴더> [부위 이름 ...]

작업 폴더와 자료는 build_hero.py와 같다(Quaternius의 CC0 자료 둘). numpy, scipy, Pillow, brotli가 필요하다.
남자와 여자의 몸을 행인의 뼈대(tour-body.js의 rigOf)에 맞춰 팔을 조금 벌린 자세로 옮기고, 옷은 그 몸에서 잰 거리(SDF)를 부풀려 떠낸다.
부위마다 촘촘한 것부터 성긴 것까지 세 벌의 삼각형을 두되 점은 함께 쓴다. 누가 무엇을 입는지는 tour-look.js가 정한다.
이름을 주면 그 부위만 다시 만든다. 나머지는 작업 폴더의 folk_parts에 남겨 둔 것을 쓴다.
"""
import io
import json
import pickle
import struct
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import brotli
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.spatial import cKDTree

import build_hero as hero
from build_hero import OUT, Bones, Gltf, Room, ease, matrix, melt, motion, nets, normals, piece, relax, sprinkle, thin, trim, tube, turn

# 행인의 뼈: 골반, 가슴, 머리, 왼 위팔·아래팔, 오른 위팔·아래팔, 왼 허벅지·정강이·발, 오른 허벅지·정강이·발, 왼 발끝, 오른 발끝, 오른손에 든 것, 왼손에 든 것
SKIN, EYE, BROW, HAIR, TOP, SHIRT, PANTS, SHOE, BAG, TIE, HAT, GLASS, METAL, SOLE, STRAP, LIP = range(16)
RIG = {"m": dict(shoulder=(0.17, 1.402, 0.0), elbow=(0.284, 1.173, -0.012), wrist=(0.376, 0.983, 0.022)), "f": dict(shoulder=(0.15, 1.398, 0.0), elbow=(0.253, 1.17, -0.012), wrist=(0.334, 0.985, 0.022))}
NECK = {"m": (1.45, 1.492, 1.506), "f": (1.437, 1.472, 1.488)}  # 목이 시작되는 높이: 앞, 옆, 뒤
HIP, KNEE, ANKLE, TOE, HEAD = (0.09, 0.93, 0.0), (0.096, 0.51, 0.008), (0.1, 0.09, -0.02), (0.102, 0.03, 0.105), (0.0, 1.5, 0.0)
FILE = {"m": "Superhero_Male_FullBody", "f": "Superhero_Female_FullBody"}


# ── 몸을 행인의 뼈대로 옮기기 ───────────────────────────────

class Body:
    """한 성별의 몸. at은 행인의 기본 자세에서의 자리, weight는 뼈 열다섯 개의 무게."""

    def __init__(self, folder, sex):
        box, moves = zipfile.ZipFile(folder / "universal-base-characters.zip"), zipfile.ZipFile(folder / "universal-animation-library.zip")
        self.box, self.sex, self.rig = box, sex, {k: np.array(v) for k, v in RIG[sex].items()}
        man = Gltf(box, self.one(f"Godot - UE/{FILE[sex]}.gltf"))
        bones = self.bones = Bones(man)
        hero.LOOPS, hero.ONCE = {"idle": ("Idle_Loop", 2, 0)}, {"fist": ("Punch_Jab", 3, 0)}
        self.idle = motion(Gltf(moves, next(n for n in moves.namelist() if n.endswith("Unreal-Godot/UAL1_Standard.glb"))), bones)["idle"]["spin"][0]
        self.moves = self.carry()
        order = {"m": (2, 1, 0), "f": (2, 1, 0)}[sex]
        self.body, self.eyes, self.brows = [self.settle(piece(man, k, bones, kind)) for k, kind in zip(order, (SKIN, EYE, BROW))]
        self.cloud = sprinkle(self.body["at"], self.body["normal"], self.body["index"])
        points, normal, pick, w = self.cloud
        self.cloud_weight = (self.body["weight"][self.body["index"][pick]] * w).sum(1)
        self.tree = cKDTree(points)

    def one(self, end):
        return next(n for n in self.box.namelist() if n.endswith(end))

    def carry(self):
        """뼈마다, 받은 몸의 점을 행인의 기본 자세로 옮기는 함수."""
        b, r, at = self.bones, self.rig, self.bones.names.index
        man = self.sex == "m"
        out = {}

        def trunk(p):
            x, y, z = p[:, 0], p[:, 1] - hero.LIFT, p[:, 2]
            if man:
                ys, yd = [0, 0.971, 1.455, 1.52, 1.6, 2], [-0.04, 0.93, 1.405, 1.467, 1.547, 1.947]
                k = np.interp(y, [0.8, 0.97, 1.1, 1.3, 1.42, 1.5, 1.57, 1.63], [0.87, 0.89, 0.93, 0.87, 0.85, 0.82, 0.86, 0.95])
                deep = np.interp(y, [0.95, 1.1, 1.3, 1.45, 1.56, 1.62], [0.92, 0.98, 0.9, 0.86, 0.9, 1.0])
                back = np.interp(y, [0.95, 1.2, 1.45, 1.58], [0.036, 0.02, 0.03, 0.034])
            else:
                ys, yd = [0, 0.944, 1.418, 1.485, 1.55, 2], [-0.03, 0.93, 1.4, 1.466, 1.531, 1.981]
                k = np.interp(y, [0.8, 0.95, 1.1, 1.3, 1.42, 1.5], [0.94, 0.96, 1.06, 1.02, 1.04, 1.0])
                deep = np.interp(y, [0.95, 1.1, 1.25, 1.45, 1.6], [0.95, 1.06, 0.9, 1.0, 1.0])
                back = np.interp(y, [0.95, 1.2, 1.45, 1.58], [0.046, 0.026, 0.034, 0.034])
            a, high = np.abs(x * k), np.interp(y, ys, yd)
            if man:  # 역도 선수 같은 목덜미를 낮춘다
                high = high - 0.03 * ease(0.035, 0.08, a) * ease(0.21, 0.14, a) * ease(1.4, 1.47, high) * ease(1.57, 1.52, high)
            return np.stack([x * k, high, z * deep + back], 1)

        def limb(at0, to0, axis, goal, long, wide):  # 마디 하나: at0에서 axis로 뻗던 것을 to0에서 goal로 뻗게 하고, 길이와 굵기를 맞춘다
            a = axis / np.linalg.norm(axis)
            spin = turn(a, goal)
            def go(p):
                q = p - at0
                on = q @ a
                return to0 + (np.outer(on * long, a) + (q - np.outer(on, a)) * wide) @ spin.T
            return go

        for n in ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", "clavicle_l", "clavicle_r"):
            out[at(n)] = trunk
        for side, s in (("l", 1), ("r", -1)):
            flip = np.array([s, 1, 1])
            up, fore, hand = at(f"upperarm_{side}"), at(f"lowerarm_{side}"), at(f"hand_{side}")
            S, E, W = r["shoulder"] * flip, r["elbow"] * flip, r["wrist"] * flip
            u, f = b.bind[fore] - b.bind[up], b.bind[hand] - b.bind[fore]
            thick = 0.8 if man else 0.98
            out[up] = limb(b.bind[up], S, u, E - S, np.linalg.norm(E - S) / np.linalg.norm(u), thick)
            out[fore] = limb(b.bind[fore], E, f, W - E, np.linalg.norm(W - E) / np.linalg.norm(f), thick)
            # 손: 숨 쉬며 서 있는 동작의 손가락을 그대로 굳힌다
            q, k = turn(b.lower[fore] @ f, W - E), 0.92 if man else 0.95
            spun, joint = {hand: np.eye(3)}, {hand: b.rest[hand]}
            for i in [hand] + [i for i, p in enumerate(b.parent) if i > hand and b.names[i].endswith(f"_{side}") and any(t in b.names[i] for t in ("index", "middle", "ring", "pinky", "thumb"))]:
                if i != hand:
                    p = b.parent[i]
                    spun[i], joint[i] = spun[p] @ matrix(self.idle[i]), joint[p] + spun[p] @ (b.rest[i] - b.rest[p])
                out[i] = (lambda i, g, j: lambda p: W + ((p - b.bind[i]) @ (g @ b.lower[i]).T + j - b.rest[hand]) @ q.T * k)(i, spun[i], joint[i])
            H, K, A, T = [np.array(v) * flip for v in (HIP, KNEE, ANKLE, TOE)]
            thigh, calf, foot, ball = [at(f"{n}_{side}") for n in ("thigh", "calf", "foot", "ball")]
            u, f = b.bind[calf] - b.bind[thigh], b.bind[foot] - b.bind[calf]
            slim = 0.9 if man else 0.96
            out[thigh] = limb(b.bind[thigh], H, u, K - H, np.linalg.norm(K - H) / np.linalg.norm(u), slim)
            out[calf] = limb(b.bind[calf], K, f, A - K, np.linalg.norm(A - K) / np.linalg.norm(f), slim)
            low = b.bind[foot]
            out[foot] = out[ball] = lambda p, low=low, A=A, s=s: np.stack([A[0] + (p[:, 0] - low[0]) * 0.95, np.maximum(p[:, 1] - hero.LIFT, 0) * (A[1] / (low[1] - hero.LIFT)), A[2] + (p[:, 2] - low[2]) * 0.98], 1)
        return out

    def fold(self, weight):
        """쉰두 개 뼈의 무게를 열다섯 개로 접는다."""
        out = np.zeros((len(weight), 15))
        for i, n in enumerate(self.bones.names):
            side = 0 if n.endswith("_l") else 1
            if n == "pelvis": to = {0: 1}
            elif n == "spine_01": to = {0: 0.55, 1: 0.45}
            elif n.startswith(("spine", "clavicle")): to = {1: 1}
            elif n == "neck_01": to = {1: 0.55, 2: 0.45}
            elif n == "Head": to = {2: 1}
            elif n.startswith("upperarm"): to = {3 + 2 * side: 1}
            elif n.startswith("thigh"): to = {7 + 3 * side: 1}
            elif n.startswith("calf"): to = {8 + 3 * side: 1}
            elif n.startswith("foot"): to = {9 + 3 * side: 1}
            elif n.startswith("ball"): to = {13 + side: 1}
            else: to = {4 + 2 * side: 1}
            for k, v in to.items():
                out[:, k] += weight[:, i] * v
        return out

    def settle(self, q):
        out = np.zeros_like(q["at"])
        for i, go in self.moves.items():
            w = q["weight"][:, i]
            on = w > 0
            if on.any():
                out[on] += go(q["at"][on]) * w[on, None]
        out /= np.maximum(q["weight"].sum(1), 1e-9)[:, None]
        # 그림의 이음매에서 갈라진 점을 붙인다
        key, first, index = np.unique(np.round(out * 2e4).astype(int), axis=0, return_index=True, return_inverse=True)
        faces = index.reshape(-1)[q["index"]]
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 2] != faces[:, 0])]
        at = out[first]
        if q["part"][0] == SKIN:
            at = self.plain(at)
        return dict(at=at, normal=normals(at, faces), index=faces, weight=self.fold(q["weight"][first]), uv=q["uv"], raw_at=out, raw_index=q["index"], kind=int(q["part"][0]))

    def plain(self, at):
        """영웅 같은 얼굴의 콧날과 눈두덩을 조금 눅인다."""
        y, z, a = at[:, 1], at[:, 2], np.abs(at[:, 0])
        eye = 1.642 if self.sex == "m" else 1.638
        nose = np.exp(-(((y - eye + 0.028) / 0.022) ** 2) - (a / 0.016) ** 2) * ease(0.1, 0.13, z)
        brow = np.exp(-(((y - eye - 0.022) / 0.012) ** 2) - ((a - 0.028) / 0.03) ** 2) * ease(0.07, 0.1, z)
        out = at.copy()
        out[:, 2] -= 0.007 * nose + (0.0035 if self.sex == "m" else 0.001) * brow
        return out

    def weigh(self, p, spread=0.012, smooth=0, index=None):
        """가까운 살의 뼈 무게를 물려받는다."""
        d, i = self.tree.query(p, 24, workers=1)
        k = 1 / (d + spread) ** 2
        own = (self.cloud_weight[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
        if smooth:
            m = relax(p, index, 1)[1]
            for _ in range(smooth):
                own = 0.5 * own + 0.5 * (m @ own)
        return own

    def round(self, legs=True):
        """몸통을 높이와 방향마다 가장 먼 살까지의 거리로 적은 표: r[높이, 방향]."""
        points = self.cloud[0]
        w = self.cloud_weight
        on = (w[:, 3:7].sum(1) < 0.45) & (points[:, 1] > 0.4) & (points[:, 1] < 1.5)
        p = points[on]
        ys, n = np.arange(0.4, 1.5, 0.01), 72
        j, i = np.clip(((p[:, 1] - 0.4) / 0.01).round().astype(int), 0, len(ys) - 1), ((np.arctan2(p[:, 0], p[:, 2]) / (2 * np.pi) + 0.5) * n).astype(int) % n
        r = np.zeros((len(ys), n))
        np.maximum.at(r, (j, i), np.hypot(p[:, 0], p[:, 2]))
        for k in range(len(ys)):
            has = r[k] > 0
            if has.any():
                r[k] = np.interp(np.arange(n), np.r_[np.flatnonzero(has) - n, np.flatnonzero(has), np.flatnonzero(has) + n], np.tile(r[k][has], 3))
        return ys, gaussian_filter(np.r_[r[:3][::-1], r, r[-3:][::-1]], (1.5, 2), mode=("nearest", "wrap"))[3:-3]


def polar(table, ys, x, y, z):
    n = table.shape[1]
    wide = np.c_[table, table[:, :1]]
    return map_coordinates(wide, [np.clip((y - ys[0]) / 0.01, 0, len(ys) - 1).ravel(), ((np.arctan2(x, z) / (2 * np.pi) + 0.5) * n - 0.5).ravel() % n], order=1, mode="nearest").reshape(x.shape)


# ── 옷 ──────────────────────────────────────────────────────

class Tailor:
    def __init__(self, folder, sex):
        self.b = Body(folder, sex)
        self.sex, self.man = sex, sex == "m"
        self.points = self.b.cloud[:2]
        self.ys, self.ring = self.b.round()
        self.room = {}

    def space(self, name):
        if name not in self.room:
            low, high, s = {"top": ([-0.5, 0.86, -0.24], [0.5, 1.58, 0.26], 0.0115), "long": ([-0.5, 0.42, -0.28], [0.5, 1.58, 0.3], 0.0125), "leg": ([-0.25, 0.05, -0.2], [0.25, 1.08, 0.22], 0.0105), "head": ([-0.15, 1.36, -0.17], [0.15, 1.84, 0.19], 0.0062), "foot": ([-0.19, -0.02, -0.16], [0.19, 0.34, 0.24], 0.0072)}[name]
            self.room[name] = Room(self.points, low, high, s)
        return self.room[name]

    # 거리 값을 겉면으로 떠내고 goal개의 삼각형으로 줄인다
    def sew(self, r, far, kind, goal, smooth=4, cut=None, weight=None, pull=6, spread=0.012):
        at, index = nets(np.pad(far, 1, constant_values=1), r.low - r.s, r.s)
        at, _ = relax(at, index, smooth)
        if cut is not None:
            at, index = trim(at, index, cut(at[:, 0], at[:, 1], at[:, 2]))
        at, index = whole(at, index, 40)
        fine = cKDTree(at), normals(at, index)
        at, index = thin(at, index, goal)
        normal = fine[1][fine[0].query(at, 5)[1]].sum(1)
        q = dict(at=at, index=index, normal=normal / np.linalg.norm(normal, axis=1)[:, None], kind=kind)
        q["weight"] = weight(q) if weight else self.b.weigh(at, spread, pull, index)
        return q

    # 어깨에서 떨어지는 겉옷의 몸통. off: 살에서 띄운 거리, waist: 허리를 따라가는 정도, flare: 아래로 퍼지는 정도
    def hang(self, r, off, waist=0.0, flare=0.0, top=1.31, belly=0.0):
        t = self.ring + off
        drop = t.copy()
        start = int((top - self.ys[0]) / 0.01)
        for k in range(start - 1, -1, -1):
            drop[k] = np.maximum(drop[k], drop[k + 1])
        t = drop * (1 - waist) + np.maximum(t, 0) * waist + flare * np.clip(1.12 - self.ys, 0, 1)[:, None]
        t = gaussian_filter(t, (1.5, 1.2), mode=("nearest", "wrap"))
        return np.maximum((np.hypot(r.x, r.z) - polar(t, self.ys, r.x, r.y, r.z)) * 0.92, r.y - top)

    def sleeve(self, r, upper, fore, cuff):
        g = self.b.rig
        return np.minimum(tube(r, g["shoulder"], g["elbow"], upper, fore), tube(r, g["elbow"], g["wrist"], fore, cuff))

    def along(self, x, y, z):
        """팔을 따라 잰 자리: 어깨 0, 팔꿈치 1, 손목 2."""
        g, a = self.b.rig, np.abs(x)
        p = np.stack([a, y, z], -1)
        def on(a0, b0):
            d = b0 - a0
            return ((p - a0) @ d) / (d @ d)
        u, f = on(g["shoulder"], g["elbow"]), on(g["elbow"], g["wrist"])
        return np.where(u < 1, np.minimum(u, 1), 1 + np.maximum(f, 0))

    def arm(self, x, y, z):
        """팔에 있는 자리인지(몸통이면 음수). 몸통과 팔 사이의 비스듬한 선으로 가른다."""
        s = self.b.rig["shoulder"]
        return np.abs(x) - s[0] - 0.5 * np.maximum(0, s[1] - 0.09 - y) + 0.45 * np.maximum(0, y - s[1] + 0.09) * 0

    def throat(self, z):
        """옷의 목둘레가 지나가는 높이: 앞이 낮고 뒤가 높다."""
        front, side, back = NECK[self.sex]
        return side - (side - front) * np.clip(z / 0.062, 0, 1.3) + (back - side) * np.clip(-z / 0.07, 0, 1.2)

    # 윗옷. neck: 목둘레를 올리고 내리는 폭. hem: 아랫단의 높이, long: 소매 길이(along의 값), off: 몸통과 소매를 띄운 거리
    def top(self, hem=0.93, long=1.96, off=0.014, sleeve=(0.062, 0.052, 0.043), waist=0.2, flare=0.0, fold=1.0, neck=0.0, vee=0.0, open_=None, collar=0.0, hood=False, goal=1900, kind=TOP, room=None, quilt=0.0, wide=0.0, soft=0.018, cuffs=0.004, patch=None):
        r = self.space(room or ("long" if hem < 0.88 else "top"))
        a, y, z = r.a, r.y, r.z
        d = np.minimum(r.soft(soft) - off, r.soft(0.008) - off * 0.7)
        d = np.where(y > 0.8, d, 1)
        d = melt(d, self.hang(r, off, waist, flare), 0.03)
        t = self.along(r.x, y, z)
        if long > 0.2:
            arm = self.sleeve(r, *sleeve)
            d = melt(d, np.where(y > 0.8, arm, 1), 0.03)
        crease = 0.0032 * fold * (np.sin(y * 62 + 24 * a + 5 * z) * ease(1.16, 1.0, y) * ease(0.02, 0.08, np.abs(z)) * ease(0.24, 0.2, a) + np.sin(t * 17 + z * 40) * ease(0.55, 0.9, t) * ease(1.6, 1.15, t) * ease(0.2, 0.25, a) + 0.8 * np.sin(t * 26) * ease(1.6, 1.9, t) * ease(0.2, 0.25, a))
        if quilt:  # 솜을 넣어 층층이 부푼 옷
            crease = crease * 0.35 + quilt * (np.abs(np.sin(np.pi * np.where(self.arm(r.x, y, z) > 0.03, t * 3.1, (y - 0.03) / 0.075))) ** 0.6 - 0.75)
        d = d - crease - cuffs * ease(long - 0.07, long - 0.05, t) * ease(0.2, 0.25, a)
        if collar:  # 세운 깃
            ring = np.hypot(a, z + 0.01 - 0.2 * (y - 1.45)) - ((0.083 if self.man else 0.071) + wide + 0.14 * np.maximum(0, y - NECK[self.sex][1]))
            d = melt(d, np.maximum(ring, 1.4 - y), 0.016)
        if hood:
            bag = np.sqrt((a / 0.115) ** 2 + ((y - NECK[self.sex][1] + 0.037 + 0.25 * (z + 0.08)) / 0.062) ** 2 + ((z + 0.088) / 0.055) ** 2) - 1
            lip = np.abs(np.sqrt((a / 0.094) ** 2 + ((z + 0.0) / 0.094) ** 2) - 1) * 0.094 - 0.018
            d = melt(d, bag * 0.055, 0.02)
            d = melt(d, np.maximum(lip, np.abs(y - NECK[self.sex][1] + 0.02 + 0.35 * (z + 0.02)) - 0.024), 0.02)

        def cut(x, y, z):
            a = np.abs(x)
            top_ = np.where(a < 0.14, y - self.throat(z) - neck - off * 0.9 - (collar - 0.15 * collar * ease(0.0, 0.05, z)), -1)
            if vee:  # 앞을 튼 목
                top_ = np.maximum(top_, np.where(z > 0, 0.5 * (y - self.throat(z) + vee) - a, -1))
            t = self.along(x, y, z)
            arm = self.arm(x, y, z) > 0.0
            end = np.where(arm & (t > 0.15), (t - long) * 0.22, -1) if long else a - self.b.rig["shoulder"][0] + 0.022 * ease(1.24, 1.33, y) - 0.42 * np.maximum(0, 1.312 - y)  # 소매가 없으면 어깨 안쪽에서 자른다
            low = np.where(arm & (t > 0.5), -1, hem - y)
            out = np.maximum.reduce([top_, end, low])
            if patch:  # 겉옷 사이로 보이는 앞섶만 남긴다
                out = np.maximum.reduce([out, a - patch[0], patch[1] - y, 0.01 - z])
            if open_ is not None:
                out = np.maximum(out, np.where(z > 0.0, open_(y) - a, -1))
            return out

        return self.sew(r, d, kind, goal, 5, cut, self.hung(hem) if hem < 0.8 else None, pull=8)

    def hung(self, hem, stiff=0.35):
        """엉덩이 아래로 내려온 자락의 무게: 골반에 매달려 두 다리를 반쯤 따라간다."""
        def go(q):
            p = q["at"]
            own = self.b.weigh(p, 0.012, 8, q["index"])
            y, x = p[:, 1], p[:, 0]
            arm = own[:, 3:7].sum(1)
            k = (ease(1.0, 0.86, y) * (1 - ease(0.1, 0.5, arm)))[:, None]
            still = np.zeros_like(own)
            side = ease(-0.09, 0.09, x)
            leg = ease(0.93, 0.6, y) * (1 - stiff)
            low = ease(0.58, 0.4, y) * 0.45
            still[:, 0] = 1 - leg
            still[:, 7], still[:, 10] = leg * side * (1 - low), leg * (1 - side) * (1 - low)
            still[:, 8], still[:, 11] = leg * side * low, leg * (1 - side) * low
            return own * (1 - k) + still * k
        return go

    # 바지. knee와 end: 무릎과 밑단의 반지름, hem: 밑단의 높이
    def pants(self, knee=0.07, end=0.062, hem=0.07, off=0.011, rise=1.0, fold=1.0, goal=1500, thigh=0.088, snug=False):
        r = self.space("leg")
        a, y, z = r.a, r.y, r.z
        d = r.soft(0.013) - off
        if not snug:
            straight = np.minimum(tube(r, (0.09, 0.8, -0.002), (0.096, 0.5, 0.0), thigh, knee), tube(r, (0.096, 0.5, 0.0), (0.1, 0.05, -0.012), knee, end))
            d = melt(d, straight, 0.025)
        crease = 0.0036 * fold * (np.sin(y * 84 + 20 * a + 9 * z) * ease(0.64, 0.55, y) * ease(0.4, 0.5, y) + np.sin(y * 104 + 12 * z) * ease(0.24, 0.13, y) + 0.7 * np.sin(y * 58 - 44 * a) * ease(0.8, 0.9, y) * ease(0.99, 0.93, y))
        middle = 0.008 - a + 0.25 * np.maximum(0, y - 0.84)
        if snug:  # 몸에 붙는 바지: 발목까지 살을 따라간다
            crease = crease * 0.25
        d = np.maximum(d - crease, np.where(y < 0.84, middle, -1))

        def weight(q):
            own = self.b.weigh(q["at"], 0.01, 5, q["index"])
            x, y = q["at"][:, 0], q["at"][:, 1]
            for s, ids in ((1, (7, 8, 9, 13)), (-1, (10, 11, 12, 14))):
                own[:, ids] *= (1 - ease(0.0, 0.03, -x * s) * ease(0.93, 0.85, y))[:, None]
            low = ease(0.16, 0.1, y)
            for calf, foot, toe in ((8, 9, 13), (11, 12, 14)):  # 밑단은 정강이를 따라간다
                own[:, calf] += (own[:, foot] + own[:, toe]) * (1 - 0.25 * low)
                own[:, foot] = (own[:, foot] + own[:, toe]) * 0.25 * low
                own[:, toe] = 0
            return own

        return self.sew(r, d, PANTS, goal, 4, lambda x, y, z: np.maximum(y - rise, hem + 0.05 * np.maximum(0, z) * (hem < 0.12) - y), weight)

    # 치마. 허리에서 아랫단까지 둥글게 두른 한 겹
    def skirt(self, hem, wide, pleats=0, rise=1.03, rows=11, cols=40, slim=0.0):
        ys = np.linspace(rise, hem, rows)
        th = np.arange(cols) / cols * 2 * np.pi
        at = []
        for y in ys:
            base = polar(self.ring, self.ys, np.sin(th) * 0.1, np.full(cols, max(y, 0.84)), np.cos(th) * 0.1) + 0.012
            t = (rise - y) / (rise - hem)
            hip = polar(self.ring, self.ys, np.sin(th) * 0.1, np.full(cols, 0.9), np.cos(th) * 0.1) + 0.013
            out = np.where(y > 0.9, base, hip * (1 - slim * ease(0.9, hem, y)))
            goal = np.sqrt((np.sin(th) * wide[0]) ** 2 + (np.cos(th) * wide[1]) ** 2)
            k = ease(0.0, 1.0, t) if not slim else ease(0.25, 1.0, t)
            rad = np.maximum(out * (1 - k) + goal * k, out if y > 0.88 else 0)
            rad = rad + pleats * np.cos(th * cols / 4) * ease(0.15, 0.8, t)
            at.append(np.stack([np.sin(th) * rad, np.full(cols, y), np.cos(th) * rad + 0.004], 1))
        at = np.concatenate(at)
        i, j = np.meshgrid(np.arange(cols), np.arange(rows - 1), indexing="xy")
        a, b = (j * cols + i).ravel(), (j * cols + (i + 1) % cols).ravel()
        index = np.concatenate([np.stack([a, a + cols, b], 1), np.stack([b, a + cols, b + cols], 1)])
        q = dict(at=at, index=index, normal=normals(at, index), kind=PANTS)
        q["weight"] = self.hung(hem, 0.28)(q)
        return q

    # ── 신발 ────────────────────────────────────────────────

    def shoes(self, style):
        r = self.space("foot")
        a, y, z = r.a, r.y, r.z
        t = lambda *v: tube(r, *v)
        if style == "dress":
            upper = melt(t((0.1, 0.05, -0.052), (0.106, 0.042, 0.09), 0.042, 0.038), t((0.106, 0.036, 0.09), (0.104, 0.03, 0.17), 0.037, 0.02, 1.12), 0.03)
            upper = np.maximum(melt(upper, t((0.1, 0.09, -0.045), (0.1, 0.11, -0.04), 0.04, 0.04), 0.03), y - 0.1 - 0.05 * np.maximum(0, z + 0.1) * 0)
            plan = np.minimum(t((0.1, 0.0, -0.054), (0.106, 0.0, 0.09), 0.044, 0.045), t((0.106, 0.0, 0.09), (0.104, 0.0, 0.175), 0.045, 0.022, 1.1))
            sole, high = np.maximum.reduce([plan, y - 0.019, np.where((z > -0.02) & (z < 0.05), 0.007 - y, -1)]), 0.019
        elif style == "flat":
            upper = melt(t((0.1, 0.045, -0.05), (0.106, 0.036, 0.09), 0.036, 0.033), t((0.106, 0.034, 0.09), (0.104, 0.026, 0.158), 0.033, 0.018, 1.15), 0.03)
            upper = np.maximum(upper, y - 0.052 + 0.016 * ease(0.06, 0.0, np.abs(z - 0.02)))
            upper = np.maximum(upper, np.where((y > 0.034) & (z > -0.045) & (z < 0.1), 0.026 - np.hypot(a - 0.103, (z - 0.026) * 0.36), -1))
            plan = np.minimum(t((0.1, 0.0, -0.052), (0.106, 0.0, 0.09), 0.036, 0.037), t((0.106, 0.0, 0.09), (0.104, 0.0, 0.16), 0.037, 0.02, 1.12))
            sole, high = np.maximum(plan, y - 0.013), 0.013
        elif style == "boot":
            upper = melt(t((0.1, 0.055, -0.052), (0.106, 0.05, 0.09), 0.05, 0.045), t((0.106, 0.045, 0.09), (0.106, 0.042, 0.142), 0.044, 0.034, 1.15), 0.03)
            shaft = np.minimum(t((0.1, 0.1, -0.03), (0.099, 0.26, -0.014), 0.054, 0.062), 1)
            upper = np.maximum(melt(upper, shaft, 0.04), y - 0.245)
            plan = np.minimum(t((0.1, 0.0, -0.054), (0.106, 0.0, 0.09), 0.054, 0.052), t((0.106, 0.0, 0.09), (0.106, 0.0, 0.146), 0.052, 0.038, 1.15))
            sole, high = np.maximum.reduce([plan, y - 0.03, np.where((z > -0.012) & (z < 0.04), 0.01 - y, -1)]), 0.03
        else:
            upper = melt(t((0.1, 0.055, -0.05), (0.107, 0.047, 0.09), 0.046, 0.043), t((0.107, 0.042, 0.09), (0.106, 0.038, 0.142), 0.043, 0.032, 1.18), 0.03)
            shaft = t((0.1, 0.09, -0.036), (0.1, 0.115, -0.034), 0.046, 0.046)
            tongue = t((0.1, 0.105, 0.018), (0.1, 0.132, 0.008), 0.02, 0.018, 1.5, 0.7)
            upper = np.maximum(melt(melt(upper, shaft, 0.04), tongue, 0.02), y - 0.118 - 0.18 * np.maximum(0, z))
            plan = np.minimum(t((0.1, 0.0, -0.052), (0.107, 0.0, 0.09), 0.054, 0.052), t((0.107, 0.0, 0.09), (0.106, 0.0, 0.146), 0.052, 0.038, 1.2))
            sole, high = np.maximum(plan, y - 0.034 - 0.008 * ease(0.11, 0.17, z)), 0.034
        d = np.minimum(np.maximum(upper, high * 0.7 - y), np.maximum(sole, -y))

        def weight(q):
            p, own = q["at"], np.zeros((len(q["at"]), 15))
            bend, calf, left = ease(0.055, 0.12, p[:, 2]), 0.7 * ease(0.12, 0.24, p[:, 1]), p[:, 0] > 0
            for here, ids in ((left, (8, 9, 13)), (~left, (11, 12, 14))):
                own[here, ids[2]], own[here, ids[0]], own[here, ids[1]] = (bend * (1 - calf))[here], calf[here], ((1 - bend) * (1 - calf))[here]
            return own

        q = self.sew(r, d, SHOE, {"boot": 760, "flat": 520}.get(style, 640), 2, None, weight)
        q["high"] = high
        return q

    # ── 머리카락과 모자 ─────────────────────────────────────

    def on_head(self, q):
        q["weight"] = np.zeros((len(q["at"]), 15))
        q["weight"][:, 2] = 1
        return q

    def trailing(self, q):  # 어깨까지 내려온 머리는 가슴을 반쯤 따라간다
        k = ease(1.5, 1.41, q["at"][:, 1]) * 0.8
        q["weight"] = np.zeros((len(q["at"]), 15))
        q["weight"][:, 1], q["weight"][:, 2] = k, 1 - k
        return q

    def model(self, name, goal, kind=HAIR, grow=1.0):
        """받은 머리 모양을 이 머리에 얹는다."""
        g = Gltf(self.b.box, self.b.one(f"Origin at 0/glTF (Godot)/{name}.gltf"))
        node = next(i for i, n in enumerate(g.nodes) if "mesh" in n)
        p = g.json["meshes"][0]["primitives"][0]
        m = g.world()[node]
        at = g.read(p["attributes"]["POSITION"]) @ m[:3, :3].T + m[:3, 3]
        if grow != 1:
            c = np.array([0, at[:, 1].mean(), at[:, 2].mean()])
            at = c + (at - c) * grow
        at = self.b.moves[self.b.bones.names.index("Head")](at + [0, hero.LIFT, 0])
        _, first, index = np.unique(np.round(at * 2e4).astype(int), axis=0, return_index=True, return_inverse=True)
        faces = index.reshape(-1)[g.read(p["indices"]).astype(int).reshape(-1, 3)]
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 2] != faces[:, 0])]
        at = at[first]
        fine = cKDTree(at), normals(at, faces)
        if len(faces) > goal:
            at, faces = thin(at, faces, goal)
        n = fine[1][fine[0].query(at, 1)[1]]
        return self.trailing(dict(at=at, index=faces, normal=n, kind=kind))

    # 머리에서 잰 거리로 빚는 머리카락. thick(a, y, z): 두께(m), face: 얼굴이 드러나는 높이의 위 끝, low: 옆과 뒤의 아래 끝
    def locks(self, thick, brow=1.705, low=1.55, side=0.074, goal=1100, groove=0.0022, bumps=0.0, extra=None, room="head", smooth=2, front=0.03, arch=0.0, ragged=0.0):
        r = self.space(room)
        a, y, z = r.a, r.y, r.z
        brow = brow - arch * a * a + ragged * (np.sin(r.x * 150 + 1) + 0.7 * np.sin(r.x * 330 + 2))  # arch: 넘긴 머리의 둥근 이마 선, ragged: 가닥가닥 내려온 앞머리
        skull = r.soft(0.008)
        turn_ = np.arctan2(r.x, z + 0.015)
        d = skull - thick(a, y, z) - groove * np.sin(turn_ * 34 + y * 30) * ease(1.74, 1.68, y) - groove * 0.8 * np.sin(r.x * 260 + z * 40) * ease(1.66, 1.74, y)
        if bumps:
            d = d - bumps * np.sin(r.x * 150 + 1) * np.sin(y * 140 + z * 60) * np.sin(z * 150)
        # 얼굴이 드러나는 자리
        open_ = np.maximum.reduce([a - side - 0.25 * np.maximum(0, 1.62 - y), y - brow - 0.25 * np.maximum(0, 0.03 - a), front - z])
        d = np.maximum(d, -open_)
        d = np.maximum(d, (low(a, z) if callable(low) else low) + 0.7 * ragged * np.sin(turn_ * 23) - y)
        if extra is not None:
            d = melt(d, extra(r), 0.012)
        return self.trailing(self.sew(r, d, HAIR, goal, smooth, None, lambda q: np.zeros((len(q["at"]), 15))))

    def hat(self, style):
        r = self.space("head")
        a, y, z = r.a, r.y, r.z
        skull = r.soft(0.012)
        if style == "cap":
            dome = np.maximum(np.maximum(skull - 0.017, np.sqrt((a / 0.105) ** 2 + ((y - 1.66) / 0.135) ** 2 + ((z - 0.0) / 0.125) ** 2) * 0.11 - 0.11), 1.682 - y - 0.12 * np.minimum(0, z))
            bill = np.maximum.reduce([np.sqrt((a / 0.082) ** 2 + ((z - 0.08) / 0.1) ** 2) * 0.09 - 0.09, np.abs(y - 1.694 + 0.32 * (z - 0.1) + 2.6 * a * a) - 0.0048, 0.05 - z])
            d, goal = np.minimum(dome, bill), 620
        elif style == "guard":  # 챙 달린 제모
            band = np.maximum(skull - 0.014, np.abs(y - 1.7) - 0.028)
            crown = np.sqrt((a / 0.128) ** 2 + ((y - 1.757 - 0.16 * z) / 0.036) ** 2 + ((z - 0.004) / 0.138) ** 2) * 0.045 - 0.045
            bill = np.maximum.reduce([np.sqrt((a / 0.078) ** 2 + ((z - 0.075) / 0.082) ** 2) * 0.08 - 0.08, np.abs(y - 1.676 + 0.62 * (z - 0.1) + 2.2 * a * a) - 0.0045, 0.06 - z])
            d, goal = np.minimum(melt(band, crown, 0.02), bill), 700
        elif style == "flat":  # 헌팅캡
            dome = np.sqrt((a / 0.106) ** 2 + ((y - 1.7 - 0.12 * -z) / 0.062) ** 2 + ((z - 0.02) / 0.138) ** 2) * 0.07 - 0.07
            d, goal = melt(np.maximum(dome, 1.69 - y - 0.05 * np.minimum(0, z)), np.maximum(skull - 0.014, np.abs(y - 1.698) - 0.018), 0.015), 520
        elif style == "fedora":
            crown = np.maximum(np.maximum(skull - 0.02, 1.688 - y), y - 1.79 + 0.02 * ease(0.03, 0.0, a))
            tall = np.maximum(np.sqrt((a / 0.092) ** 2 + ((z + 0.002) / 0.112) ** 2) * 0.1 - 0.1, np.maximum(1.688 - y, y - 1.798 + 0.022 * ease(0.035, 0.0, a)))
            brim = np.maximum(np.sqrt((a / 0.145) ** 2 + (z / 0.165) ** 2) * 0.15 - 0.15, np.abs(y - 1.692 - 1.0 * a * a + 0.4 * np.maximum(0, z) ** 2) - 0.005)
            d, goal = np.minimum(np.minimum(crown, tall), brim), 640
        elif style == "beanie":
            rib = 0.0016 * np.sin(np.arctan2(r.x, z) * 44)
            d, goal = np.maximum(skull - 0.019 - 0.006 * ease(1.72, 1.71, y) - rib - 0.012 * ease(1.72, 1.8, y), 1.683 - y - 0.12 * np.minimum(0, z)), 560
        elif style == "visor":  # 햇빛 가리개 모자
            band = np.maximum(skull - 0.016, np.abs(y - 1.712) - 0.016)
            bill = np.maximum.reduce([np.sqrt((a / 0.104) ** 2 + ((z - 0.07) / 0.125) ** 2) * 0.11 - 0.11, np.abs(y - 1.706 + 0.3 * (z - 0.1) + 2.0 * a * a) - 0.0045, 0.03 - z])
            d, goal = np.minimum(band, bill), 560
        else:  # 얼굴이 트인 오토바이 헬멧
            shell = np.sqrt((a / 0.128) ** 2 + ((y - 1.672) / 0.14) ** 2 + ((z + 0.006) / 0.15) ** 2) * 0.138 - 0.138
            hole = np.maximum.reduce([a - 0.086, y - 1.712, 0.012 - z + 0.25 * np.maximum(0, 1.62 - y)])
            inner = np.maximum(-(skull - 0.012), -1)
            d, goal = np.maximum.reduce([shell, -hole, 1.555 - y - 0.25 * np.minimum(0, z), inner]), 780
        return self.on_head(self.sew(r, d, HAT, goal, 1, None, lambda q: np.zeros((len(q["at"]), 15))))

    # ── 두르고 메는 것 ──────────────────────────────────────

    def scarf(self):
        r = self.space("top")
        a, y, z = r.a, r.y, r.z
        ring = np.sqrt((np.sqrt(r.x**2 + (z - 0.008) ** 2) - (0.086 if self.man else 0.074)) ** 2 + ((y - NECK[self.sex][1] + 0.006 + 0.3 * (z - 0.01)) * 0.8) ** 2) - 0.034 - 0.004 * np.sin(np.arctan2(r.x, z) * 9 + y * 90)
        tail = np.maximum(np.maximum(np.abs(r.x - 0.035) - 0.032, np.abs(r.soft(0.02) - 0.034) - 0.011), np.maximum(1.2 - y, np.maximum(y - 1.45, -z)))
        return self.sew(r, melt(ring, tail, 0.02), TIE, 620, 3)

    def strap(self, planes, off, half=0.017):
        """겉옷 위에 얹히는 끈: 몸에서 off만큼 떨어진 겉면과 비스듬한 판이 만나는 띠."""
        r = self.space("top")
        d = np.abs(r.soft(0.02) - off) - 0.0065
        arm = self.arm(r.x, r.y, r.z)
        best = 1
        for f in planes:
            best = np.minimum(best, np.maximum(f(r), arm))
        return self.sew(r, np.maximum(d, best), STRAP, 420, 2, pull=2)

    def block(self, centre, half, corner, kind, goal, extra=None, s=0.012, weight=1, taper=0.0):
        """모서리가 둥근 가방. weight: 매달린 뼈."""
        lo, hi = np.array(centre) - half - 0.05, np.array(centre) + half + 0.05
        class Box_: pass
        r = Box_()
        r.low, r.s = lo, s
        shape = np.ceil((hi - lo) / s).astype(int) + 1
        r.x, r.y, r.z = np.meshgrid(*[lo[k] + np.arange(shape[k]) * s for k in range(3)], indexing="ij")
        r.a = np.abs(r.x)
        w = 1 - taper * ease(centre[1] - half[1], centre[1] + half[1], r.y)
        q = [np.abs(r.x - centre[0]) / w - half[0] + corner, np.abs(r.y - centre[1]) - half[1] + corner, np.abs(r.z - centre[2]) / w - half[2] + corner]
        d = np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum.reduce(q), 0) - corner
        if extra:
            d = extra(r, d)
        def weigh(q):
            own = np.zeros((len(q["at"]), 17))
            own[:, weight] = 1
            return own
        return self.sew(r, d, kind, goal, 2, None, weigh)


def whole(at, index, least):
    """작은 부스러기를 버린다."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, group = connected_components(coo_matrix((np.ones(len(index) * 2), (np.r_[index[:, 0], index[:, 0]], np.r_[index[:, 1], index[:, 2]])), (len(at),) * 2), False)
    size = np.bincount(group[index[:, 0]], minlength=group.max() + 1)
    index = index[size[group[index[:, 0]]] >= least]
    used, index = np.unique(index, return_inverse=True)
    return at[used], index.reshape(-1, 3)


def pipe(path, r, kind, sides=6, closed=False, wide=1.0, bone=2):
    """점들을 잇는 가는 대롱."""
    path = np.array(path, float)
    n = len(path)
    ahead = np.roll(path, -1, 0) - np.roll(path, 1, 0) if closed else np.gradient(path, axis=0)
    ahead /= np.linalg.norm(ahead, axis=1)[:, None]
    up = np.where(np.abs(ahead[:, 1:2]) > 0.9, [[0, 0, 1.0]], [[0, 1.0, 0]])
    side = np.cross(ahead, up)
    side /= np.linalg.norm(side, axis=1)[:, None]
    over = np.cross(side, ahead)
    th = np.arange(sides) / sides * 2 * np.pi
    r = np.broadcast_to(r, (n,))
    ring = (side[:, None] * (np.cos(th) * wide)[None, :, None] + over[:, None] * np.sin(th)[None, :, None])
    at = (path[:, None] + ring * r[:, None, None]).reshape(-1, 3)
    m = n if closed else n - 1
    i, j = [v.ravel() for v in np.meshgrid(np.arange(m), np.arange(sides), indexing="ij")]
    a, b = i * sides + j, i * sides + (j + 1) % sides
    c, d = ((i + 1) % n) * sides + j, ((i + 1) % n) * sides + (j + 1) % sides
    index = np.concatenate([np.stack([a, b, c], 1), np.stack([b, d, c], 1)])
    if not closed:
        for s, flip in ((0, 1), ((n - 1) * sides, -1)):
            cap = np.array([[s, s + k, s + k + 1] for k in range(1, sides - 1)])
            index = np.concatenate([index, cap[:, ::-flip]])
    out = np.einsum("ij,ij->i", normals(at, index), ring.reshape(-1, 3))
    if out.mean() < 0:
        index = index[:, ::-1]
    weight = np.zeros((len(at), 17))
    weight[:, bone] = 1
    return dict(at=at, index=index, normal=normals(at, index), kind=kind, weight=weight)


def join(*parts):
    out, n = [], 0
    for q in parts:
        q = dict(q)
        w = q["weight"]
        q["weight"] = np.c_[w, np.zeros((len(w), 17 - w.shape[1]))]
        q["index"] = q["index"] + n
        q["kinds"] = q.get("kinds", np.full(len(q["at"]), q["kind"]))
        n += len(q["at"])
        out.append(q)
    return {k: np.concatenate([q[k] for q in out]) for k in ("at", "index", "normal", "weight", "kinds")}


# ── 부위 목록 ───────────────────────────────────────────────

def slender(q):
    """옷자락에 가려질 허벅지는 가늘게 줄여 옷 밖으로 비치지 않게 한다."""
    p, k = q["at"], 1 - 0.5 * ease(0.545, 0.68, q["at"][:, 1])
    side = np.sign(p[:, 0]) * 0.094
    q["at"] = np.stack([side + (p[:, 0] - side) * k, p[:, 1], p[:, 2] * k], 1)
    return q


def bare(t, keep, goal):
    """드러난 살: keep(자리)인 곳만 남긴다."""
    q = t.b.body
    on = keep(q["at"])[q["index"]].all(1)
    used, index = np.unique(q["index"][on], return_inverse=True)
    index = index.reshape(-1, 3)
    at, normal, weight = q["at"][used], q["normal"][used], q["weight"][used]
    if len(index) > goal:
        tree = cKDTree(at)
        at2, index = thin(at, index, goal)
        i = tree.query(at2)[1]
        at, normal, weight = at2, normal[i], weight[i]
    return dict(at=at, index=index, normal=normal, weight=weight, kind=SKIN)


def face(t):
    head = bare(t, lambda p: (p[:, 1] > 1.36) & (np.abs(p[:, 0]) < 0.115 - 0.35 * np.maximum(0, 1.44 - p[:, 1])) & ((p[:, 1] > 1.42) | (p[:, 2] > 0.0)), 2300)
    few = lambda q, n: (lambda at, index: dict(at=at, index=index, normal=normals(at, index), weight=q["weight"][cKDTree(q["at"]).query(at)[1]], kind=q["kind"]))(*thin(q["at"], q["index"], n))
    # 얼굴에 지저분한 그늘이 지지 않게 결을 둥글게 편다
    p = head["at"]
    ball = p - [0, 1.6, -0.01]
    ball[:, 1] *= 0.5
    ball /= np.linalg.norm(ball, axis=1)[:, None]
    k = (ease(0.05, 0.085, p[:, 2]) * ease(1.5, 1.53, p[:, 1]) * ease(0.085, 0.06, np.abs(p[:, 0])) * 0.55)[:, None]
    n = head["normal"] * (1 - k) + ball * k
    head["normal"] = n / np.linalg.norm(n, axis=1)[:, None]
    return join(head, few(t.b.eyes, 260), few(t.b.brows, 260))


def glasses(t, dark):
    eye = t.b.eyes["at"]
    x, y, z = np.abs(eye[:, 0]).mean(), eye[:, 1].mean(), eye[:, 2].max()
    f, parts = 0.0016, []
    th = np.linspace(0, 2 * np.pi, 15)[:-1]
    w, h = (0.027, 0.0215) if dark else (0.0245, 0.0185)
    p = 3.2
    shape = np.stack([np.sign(np.cos(th)) * np.abs(np.cos(th)) ** (2 / p) * w, np.sign(np.sin(th)) * np.abs(np.sin(th)) ** (2 / p) * h], 1)
    wrap = lambda v: z + 0.0105 - 3.4 * np.maximum(0, np.abs(v) - 0.018) ** 2 * 1.6
    for s in (1, -1):
        ring = np.stack([s * x + shape[:, 0], y - 0.001 + shape[:, 1], wrap(s * x + shape[:, 0])], 1)
        parts.append(pipe(ring, 0.0019 if dark else f, GLASS, 5, True))
        n = len(ring)
        c = np.array([[s * x, y - 0.001, wrap(s * x) + 0.0008]])
        if dark:
            at = np.r_[ring, c]
            index = np.array([[i, (i + 1) % n, n] for i in range(n)])
            if normals(at, index)[-1][2] < 0:
                index = index[:, ::-1]
            weight = np.zeros((n + 1, 17)); weight[:, 2] = 1
            parts.append(dict(at=at, index=index, normal=normals(at, index), kind=GLASS, weight=weight))
        far = s * (x + w)
        parts.append(pipe([[far, y + 0.006, wrap(far)], [s * 0.0785, y + 0.007, z - 0.035], [s * 0.081, y + 0.004, z - 0.085], [s * 0.08, y - 0.01, z - 0.1]], f, GLASS, 5))
    parts.append(pipe([[-x + w * 0.96, y + 0.004, wrap(x - w)], [0, y + 0.007, wrap(0) + 0.002], [x - w * 0.96, y + 0.004, wrap(x - w)]], f, GLASS, 5))
    return join(*parts)


def tie(t):
    """넥타이: 셔츠 앞에 얹은 납작한 띠."""
    ys = np.linspace(1.445, 1.04, 9)
    half = np.interp(ys, [1.04, 1.09, 1.41, 1.43, 1.445], [0.004, 0.034, 0.017, 0.02, 0.014])
    z = polar(t.ring, t.ys, np.zeros(9), ys, np.ones(9)) + 0.013
    z[ys > 1.4] = np.interp(ys[ys > 1.4], [1.4, 1.445], [z[ys <= 1.4][0] + 0.002, z[ys <= 1.4][0] - 0.022])
    at = np.concatenate([np.stack([s * half, ys, z + d], 1) for s, d in ((-1, 0), (0, 0.005), (1, 0))])
    index = []
    for c in range(2):
        for i in range(8):
            a, b = c * 9 + i, (c + 1) * 9 + i
            index += [[a, a + 1, b], [b, a + 1, b + 1]]
    index = np.array(index)
    if normals(at, index)[13][2] < 0:
        index = index[:, ::-1]
    return dict(at=at, index=index, normal=normals(at, index), kind=TIE, weight=t.b.weigh(at, 0.02))


def collar(t):
    """셔츠의 깃."""
    r = t.space("head")
    a, y, z = r.a, r.y, r.z
    line = t.throat(z)
    front = ease(0.02, 0.055, z)
    shell = np.abs(r.soft(0.007) - 0.0105) - 0.0052  # 목의 살에서 조금 띄운 띠
    d = np.maximum.reduce([shell, y - line - 0.036 + 0.014 * front, line - 0.004 - 0.026 * front - y, np.hypot(a, z + 0.01) - (0.09 if t.man else 0.077), np.where(z > 0, 0.003 + 0.55 * np.maximum(0, line + 0.02 - y) - a, -1)])
    return t.sew(r, d, SHIRT, 260, 1, pull=2)


def packs(t, name):
    if name in ("backpack", "hiker"):
        big = name == "hiker"
        c, h = ((0, 1.24, -0.225), (0.145, 0.215, 0.085)) if big else ((0, 1.22, -0.205), (0.135, 0.185, 0.07))
        def pocket(r, d):
            low = np.maximum.reduce([np.abs(r.x) - 0.1, np.abs(r.y - c[1] + 0.085) - 0.075, np.abs(r.z - c[2] + h[2] + 0.008) - 0.03]) - 0.004
            d = melt(d, low, 0.02)
            if big:
                lid = np.maximum.reduce([np.abs(r.x) - 0.125, np.abs(r.y - c[1] - h[1] + 0.01) - 0.035, np.abs(r.z - c[2]) - 0.075]) - 0.012
                roll = np.maximum(np.hypot(r.y - c[1] + h[1] + 0.03, r.z - c[2]) - 0.045, np.abs(r.x) - 0.15)
                d = np.minimum(melt(d, lid, 0.015), roll)
            return d
        bag = t.block(c, np.array(h), 0.05, BAG, 620, pocket, taper=0.12)
        bands = t.strap([lambda r: np.maximum(np.abs(r.a - 0.108 - 0.05 * np.clip(1.32 - r.y, 0, 1)) - 0.02, np.maximum(1.1 - r.y, np.where(r.z < -0.05, 1, -1)))], 0.03)
        return join(bag, bands)
    if name == "sling":  # 어깨에서 허리로 비스듬히 멘 가방
        bag = t.block((-0.2, 0.93, 0.03), np.array((0.045, 0.1, 0.13)), 0.03, BAG, 260, weight=0)
        band = t.strap([lambda r: np.maximum(np.abs((r.x * 0.78 + (r.y - 1.2) * -0.62) - 0.005) - 0.018, 0.99 - r.y)], 0.03)
        return join(bag, band)
    raise KeyError(name)


def props(t, name):
    """손에 드는 것. 손잡이가 원점이고, 뼈 15(오른손)에 매달린다."""
    B = 15
    if name == "case":
        box = t.block((0, -0.19, 0), np.array((0.045, 0.14, 0.195)), 0.02, BAG, 200, s=0.014, weight=B)
        return join(box, pipe([[0, -0.055, -0.06], [0, -0.012, -0.05], [0, -0.004, 0], [0, -0.012, 0.05], [0, -0.055, 0.06]], 0.008, BAG, 5, bone=B))
    if name == "tote":
        box = t.block((0, -0.44, 0), np.array((0.05, 0.17, 0.17)), 0.035, BAG, 220, s=0.014, weight=B, taper=0.12)
        loop = lambda x: pipe([[x, -0.29, -0.09], [x * 0.5, -0.12, -0.05], [0, -0.005, 0], [x * 0.5, -0.12, 0.05], [x, -0.29, 0.09]], 0.006, BAG, 4, bone=B)
        return join(box, loop(0.035), loop(-0.035))
    if name == "purse":
        box = t.block((0, -0.2, 0), np.array((0.045, 0.085, 0.125)), 0.025, BAG, 200, s=0.012, weight=B, taper=0.2)
        return join(box, pipe([[0, -0.12, -0.07], [0, -0.03, -0.05], [0, -0.004, 0], [0, -0.03, 0.05], [0, -0.12, 0.07]], 0.006, BAG, 5, bone=B))
    if name == "sacks":  # 장을 본 비닐봉지
        box = t.block((0, -0.27, 0), np.array((0.075, 0.13, 0.115)), 0.06, SHIRT, 260, lambda r, d: d - 0.006 * np.sin(r.x * 70) * np.sin(r.y * 60 + r.z * 50), s=0.014, weight=B, taper=0.35)
        return join(box, pipe([[0, -0.16, -0.05], [0, -0.05, -0.022], [0, -0.004, 0], [0, -0.05, 0.022], [0, -0.16, 0.05]], 0.007, SHIRT, 4, bone=B))
    if name == "cane":
        return join(pipe([[0, -0.012, 0.05], [0, 0.004, 0.02], [0, 0.0, -0.02], [0, -0.03, -0.034], [0, -0.1, -0.034], [0, -0.82, -0.034]], [0.009, 0.0095, 0.0095, 0.0095, 0.009, 0.008], BAG, 6, bone=B))
    if name == "phone":
        return join(t.block((0, 0.045, 0.012), np.array((0.037, 0.078, 0.0052)), 0.004, METAL, 120, s=0.0052, weight=B))
    if name == "cup":
        cup = pipe([[0, -0.062, 0.03], [0, 0.066, 0.03]], [0.027, 0.037], SHIRT, 12, bone=B)
        lid = pipe([[0, 0.066, 0.03], [0, 0.076, 0.03]], [0.039, 0.037], METAL, 12, bone=B)
        return join(cup, lid, pipe([[0.006, 0.07, 0.03], [0.012, 0.135, 0.034]], 0.0035, METAL, 5, bone=B))
    if name == "parcel":  # 두 손으로 안은 택배 상자
        return join(t.block((0, 0, 0), np.array((0.19, 0.12, 0.13)), 0.004, BAG, 120, s=0.016, weight=B))
    raise KeyError(name)


def wardrobe(t):
    """부위의 이름과 만드는 법."""
    m = t.man
    short = lambda a, y, z: 0.012 + 0.012 * ease(1.68, 1.75, y)
    out = {
        "head": lambda: face(t),
        "hand": lambda: bare(t, lambda p: t.along(p[:, 0], p[:, 1], p[:, 2]) * (np.abs(p[:, 0]) > 0.25) > 1.84, 1300),
        "fore": lambda: bare(t, lambda p: (lambda k: (k > 0.45) & (np.abs(p[:, 0]) > 0.2) & (p[:, 1] < 1.36) & (k < 1.9))(t.along(p[:, 0], p[:, 1], p[:, 2])), 420),
        "shin": lambda: slender(bare(t, lambda p: (p[:, 1] < 0.7) & (p[:, 1] > 0.05), 760)),
        "foot": lambda: bare(t, lambda p: p[:, 1] < 0.12, 520),
        # 윗옷
        "tee": lambda: t.top(0.93, 0.78, 0.013, (0.058, 0.062, 0.05), waist=0.25, neck=-0.01, goal=1300),
        "shirt": lambda: t.top(0.95, 1.95, 0.011, (0.054, 0.047, 0.04), waist=0.35, vee=0.055, goal=1700, kind=SHIRT),
        "inner": lambda: t.top(0.93, 0.0, 0.004, waist=0.35 if m else 0.62, neck=-0.004, goal=300, kind=SHIRT, room="top", patch=(0.115, 1.1)),
        "jacket": lambda: t.top(0.9, 1.97, 0.022, (0.06, 0.055, 0.048), waist=0.15, collar=0.033, goal=1900),
        "hoodie": lambda: t.top(0.92, 1.95, 0.023, (0.061, 0.057, 0.049), waist=0.1, hood=True, goal=2100, cuffs=0.0),
        "suit": lambda: t.top(0.855, 1.93, 0.017, (0.056, 0.051, 0.045), waist=0.42 if m else 0.62, neck=0.004, open_=lambda y: -0.006 + 0.072 * ease(1.12, 1.4, y) + 0.05 * ease(0.98, 0.86, y), goal=1900, fold=0.7, room="long"),
        "coat": lambda: t.top(0.5, 1.95, 0.025, (0.061, 0.056, 0.051), waist=0.25 if m else 0.5, flare=0.1, collar=0.02, open_=lambda y: -0.006 + 0.058 * ease(1.2, 1.42, y) + 0.05 * ease(0.8, 0.5, y), goal=2100, fold=0.7),
        "padded": lambda: t.top(0.47, 1.95, 0.036, (0.074, 0.07, 0.059), waist=0.0, flare=0.03, collar=0.05, hood=True, goal=2300, quilt=0.012, wide=0.006),
        "puffer": lambda: t.top(0.93, 1.95, 0.036, (0.074, 0.07, 0.057), waist=0.0, collar=0.05, goal=2100, quilt=0.012, wide=0.006),
        "vest": lambda: t.top(0.92, 0.0, 0.028, waist=0.1, collar=0.028, goal=1100, room="top"),
        "collar": lambda: collar(t),
        "tie": lambda: tie(t),
        "scarf": lambda: t.scarf(),
        # 아래옷
        "slacks": lambda: t.pants(0.068, 0.062),
        "jeans": lambda: t.pants(0.063, 0.055, off=0.009, fold=1.3),
        "loose": lambda: t.pants(0.081, 0.074, off=0.017, fold=1.5, thigh=0.098),
        "shorts": lambda: t.pants(0.09, 0.09, hem=0.56, off=0.017, thigh=0.098, goal=900),
        "slim": lambda: t.pants(off=0.005, hem=0.1, snug=True),
        # 신발
        "sneaker": lambda: t.shoes("sneaker"), "dress": lambda: t.shoes("dress"), "boot": lambda: t.shoes("boot"),
        # 머리카락
        "crop": lambda: t.locks(short, brow=1.708 if m else 1.7, low=lambda a, z: np.where(z > -0.005, 1.652, 1.652 - 0.075 * ease(-0.005, -0.05, z)), side=0.066, goal=900, front=0.012),
        "under": lambda: t.locks(lambda a, y, z: 0.008 + 0 * y, brow=1.72, low=lambda a, z: np.where(z > -0.005, 1.65, 1.65 - 0.075 * ease(-0.005, -0.05, z)), side=0.066, goal=620, front=0.012, groove=0.001),
        # 모자, 안경
        "cap": lambda: t.hat("cap"), "beanie": lambda: t.hat("beanie"), "helmet": lambda: t.hat("helmet"),
        "glasses": lambda: glasses(t, False), "shades": lambda: glasses(t, True),
        # 메는 것
        "backpack": lambda: packs(t, "backpack"), "hiker": lambda: packs(t, "hiker"), "sling": lambda: packs(t, "sling"),
    }
    if m:
        out |= {
            "parted": lambda: t.model("Hair_SimpleParted", 1250), "buzz": lambda: t.model("Hair_Buzzed", 830), "beard": lambda: t.model("Hair_Beard", 700),
            "dandy": lambda: t.locks(lambda a, y, z: 0.01 + 0.026 * ease(1.655, 1.7, y) + 0.006 * ease(0.02, 0.09, z), brow=1.684, ragged=0.0045, low=lambda a, z: np.where(z > -0.005, 1.645, 1.645 - 0.065 * ease(-0.005, -0.05, z)), side=0.07, goal=1200, groove=0.0034, front=0.02),
            "slick": lambda: t.locks(lambda a, y, z: 0.009 + 0.017 * ease(1.69, 1.76, y) * ease(0.12, 0.0, z), brow=1.731, arch=5, low=lambda a, z: np.where(z > -0.005, 1.648, 1.648 - 0.075 * ease(-0.005, -0.05, z)), side=0.062, goal=1000, groove=0.0026, front=0.01),
            "bald": lambda: t.locks(lambda a, y, z: 0.011 - 0.03 * ease(1.695, 1.725, y), brow=1.8, low=lambda a, z: np.where(z > -0.005, 1.645, 1.645 - 0.07 * ease(-0.005, -0.05, z)), side=0.05, goal=700, front=-0.005),
            "guard": lambda: t.hat("guard"), "flatcap": lambda: t.hat("flat"), "fedora": lambda: t.hat("fedora"),
            **{n: (lambda n=n: props(t, n)) for n in ("case", "tote", "purse", "sacks", "cane", "phone", "cup", "parcel")},
        }
    else:
        long_ = lambda r: 0
        out |= {
            "long": lambda: t.model("Hair_Long", 1900), "buns": lambda: t.model("Hair_Buns", 1700),
            "bob": lambda: t.locks(lambda a, y, z: 0.021 + 0.012 * ease(1.62, 1.55, y) + 0.004 * ease(1.68, 1.74, y), brow=1.69, low=1.535, side=0.066, goal=1250, front=0.02, ragged=0.0025),
            "perm": lambda: t.locks(lambda a, y, z: 0.036 + 0.008 * ease(1.66, 1.74, y), brow=1.708, ragged=0.003, low=lambda a, z: np.where(z > 0, 1.622, 1.622 - 0.06 * ease(0, -0.05, z)), side=0.07, goal=1500, groove=0, bumps=0.0085, front=0.02),
            "pony": lambda: t.locks(lambda a, y, z: 0.011 + 0.007 * ease(1.68, 1.75, y), brow=1.723, arch=6, low=lambda a, z: np.where(z > -0.005, 1.655, 1.655 - 0.07 * ease(-0.005, -0.05, z)), side=0.053, goal=1200, front=0.01, room="head", extra=lambda r: np.minimum(tube(r, (0, 1.715, -0.1), (0, 1.66, -0.142), 0.021, 0.032), tube(r, (0, 1.66, -0.142), (0, 1.47, -0.13), 0.032, 0.012)) - 0.003 * np.sin(r.x * 200)),
            "bun": lambda: t.locks(lambda a, y, z: 0.012 + 0.006 * ease(1.68, 1.75, y), brow=1.722, arch=6, low=lambda a, z: np.where(z > -0.005, 1.65, 1.65 - 0.07 * ease(-0.005, -0.05, z)), side=0.053, goal=1100, front=0.01, extra=lambda r: np.sqrt(r.x**2 + (r.y - 1.605) ** 2 + (r.z + 0.108) ** 2) - 0.034 - 0.003 * np.sin(np.arctan2(r.x, r.y - 1.605) * 3 + 40 * np.hypot(r.x, r.y - 1.605))),
            "skirt": lambda: t.skirt(0.52, (0.183, 0.162), slim=0.03), "flared": lambda: t.skirt(0.42, (0.29, 0.26), pleats=0.012), "mini": lambda: t.skirt(0.585, (0.235, 0.2), pleats=0.006, rows=8),
            "flat": lambda: t.shoes("flat"), "visor": lambda: t.hat("visor"),
        }
    return out


# ── 살빛과 얼굴 그림 ────────────────────────────────────────

WIDE, TALL, SPAN, LOW, HIGH = 512, 512, 1.9, 1.47, 1.79  # 얼굴 그림 한 장의 화소, 앞쪽에서 옆으로 벌린 각(라디안), 아래 끝과 위 끝의 높이


def portrait(t):
    """머리의 색을 앞을 가운데 둔 원통에 펴서 옮긴다. 값은 살빛에 대한 비율이다(128이 1)."""
    q = t.b.body
    name = {"m": "Textures/T_Superhero_Male_Ligh.png", "f": "Textures/T_Superhero_Female_Light_BaseColor.png"}[t.sex]
    skin = np.asarray(Image.open(io.BytesIO(t.b.box.read(t.b.one(name)))).convert("RGB"), float) / 255
    at, index, uv = t.b.plain(q["raw_at"]), q["raw_index"], q["uv"]
    index = index[(at[index][:, :, 1].min(1) > 1.42) & (np.abs(at[index][:, :, 0]).max(1) < 0.11)]
    a, b, c = at[index].transpose(1, 0, 2)
    rng = np.random.default_rng(5)
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    pick = np.repeat(np.arange(len(index)), np.maximum(3, np.ceil(area / 0.00042**2)).astype(int))
    r, s = np.sqrt(rng.random(len(pick))), rng.random(len(pick))
    w = np.stack([1 - r, r * (1 - s), r * s], 1)[..., None]
    p, k = (at[index[pick]] * w).sum(1), (uv[index[pick]] * w).sum(1) % 1
    front = p[:, 2] > -0.03
    p, k = p[front], k[front]
    u = np.arctan2(p[:, 0], p[:, 2] + 0.02) / (2 * SPAN) + 0.5
    v = (HIGH - p[:, 1]) / (HIGH - LOW)
    ok = (u > 0) & (u < 1) & (v > 0) & (v < 1)
    p, k, u, v = p[ok], k[ok], u[ok], v[ok]
    colour = np.stack([map_coordinates(skin[..., j], [k[:, 1] * skin.shape[0] - 0.5, k[:, 0] * skin.shape[1] - 0.5], order=1, mode="nearest") for j in range(3)], 1)
    order = np.argsort(np.hypot(p[:, 0], p[:, 2] + 0.02))  # 바깥쪽 겉면이 이긴다
    total, count = np.zeros((TALL, WIDE, 3)), np.zeros((TALL, WIDE))
    out = np.full((TALL, WIDE, 3), np.nan)
    i, j = (v[order] * TALL).astype(int), (u[order] * WIDE).astype(int)
    out[i, j] = colour[order]
    hole = np.isnan(out[..., 0])
    have = np.argwhere(~hole)
    near = cKDTree(have).query(np.argwhere(hole))[1]
    out[hole] = out[tuple(have[near].T)]
    out = gaussian_filter(out, (0.7, 0.7, 0))
    linear = out**2.2
    tone = np.median(linear[int(0.3 * TALL) : int(0.45 * TALL), int(0.4 * WIDE) : int(0.6 * WIDE)].reshape(-1, 3), 0)  # 이마의 살빛
    return np.clip(np.sqrt(linear / tone) * 128, 0, 255).astype(np.uint8)


# ── 묶기 ────────────────────────────────────────────────────

def lower(at, index, goal):
    """점은 그대로 두고 모서리만 합쳐 성긴 삼각형을 만든다."""
    if len(index) <= goal:
        return index
    few, faces = thin(at, index, goal)
    mine = np.unique(index)  # 같은 재질의 점에만 붙인다. 살의 점에 붙은 눈썹은 얼굴의 얼룩이 된다
    near = mine[cKDTree(at[mine]).query(few)[1]]
    faces = near[faces]
    return faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 2] != faces[:, 0])]


def steps(q):
    """삼각형 세 벌. 재질이 섞인 부위는 재질마다 따로 줄인다."""
    out = [q["index"], [], []]
    kinds = q["kinds"]
    for k in np.unique(kinds):
        faces = q["index"][kinds[q["index"][:, 0]] == k]
        n = len(faces)
        eye = k in (EYE, BROW)
        face = k == SKIN and q["at"][:, 1].max() > 1.6  # 눈구멍이 메워지면 눈이 살 밖으로 나온다
        shares = (1, 0.6) if eye else (0.6, 0.32) if face else (0.7, 0.42) if k in (HAT, HAIR) or k == SHIRT and n < 500 else (0.42, 0.2) if k in (TOP, SHIRT) else (0.36, 0.13)
        for level, share in zip((1, 2), shares):
            if level == 2 and (k in (BROW, GLASS, LIP) or (k == STRAP and n < 200)):
                continue
            out[level].append(lower(q["at"], faces, max(int(n * share), 24 if eye else 40)))
    return [out[0]] + [np.concatenate(v) if v else np.zeros((0, 3), int) for v in out[1:]]


def dim(t, q):
    """움푹한 곳일수록 어둡게. 몸과 제 겉면까지의 틈을 잰다."""
    own = sprinkle(q["at"], q["normal"], q["index"], 0.009)
    points, normal = own[0], own[1]
    hang = q["weight"][:, 15:].sum() > 0
    if not hang:
        points, normal = np.r_[points, t.points[0]], np.r_[normal, t.points[1]]
    tree, dark = cKDTree(points), 0
    for far, w in ((0.015, 0.3), (0.035, 0.4), (0.07, 0.3)):
        at = q["at"] + q["normal"] * far
        d, i = tree.query(at, workers=1)
        behind = np.einsum("ij,ij->i", at - points[i], normal[i]) < 0
        dark = dark + w * np.clip(1 - np.where(behind, 0, d) / far, 0, 1)
    return 1 - dark


TAILOR = {}


def make(job):
    folder, sex, name = job
    if sex not in TAILOR:
        TAILOR[sex] = Tailor(Path(folder), sex)
    t = TAILOR[sex]
    if name == "portrait":
        return sex, name, portrait(t)
    if name == "eyes":  # 눈동자의 가운데와, 눈 그림의 단위
        e = t.b.eyes["at"]
        left = e[e[:, 0] > 0]
        front = left[left[:, 2].argmax()]
        return sex, name, [front.tolist(), left.min(0).tolist(), left.max(0).tolist()]
    q = wardrobe(t)[name]()
    if "kinds" not in q:
        q = {**q, "high": q.get("high", 0)}
        high = q["high"]
        q = join(q)
        if high:
            q["kinds"] = np.where(q["at"][:, 1] < high * 0.98, SOLE, SHOE)
            q["kinds"] = np.full(len(q["at"]), SHOE)
    q["shine"] = dim(t, q)
    q["steps"] = steps(q)
    print(sex, name, len(q["at"]), [len(v) for v in q["steps"]], flush=True)
    return sex, name, q


def names(sex):
    class Blank:  # 이름만 알면 된다
        man = sex == "m"
    return list(wardrobe(Blank()))


def pack(done):
    head = {"parts": {}, "eyes": {s: done[s, "eyes"] for s in "mf"}, "face": [SPAN, LOW, HIGH]}
    points, index, n, m = [], [], 0, 0
    for (sex, name), q in done.items():
        if name in ("portrait", "eyes"):
            continue
        used = np.unique(np.concatenate([s.ravel() for s in q["steps"]]))
        to = np.zeros(len(q["at"]), int)
        to[used] = np.arange(len(used))
        order = np.argsort(-q["weight"][used], 1)[:, :4]
        w = np.take_along_axis(q["weight"][used], order, 1)
        w = np.floor(w / w.sum(1, keepdims=True) * 255 + 0.5)
        w[:, 0] += 255 - w.sum(1)
        points.append((q["at"][used], q["normal"][used], order, w, q["kinds"][used], q["shine"][used]))
        rows = []
        for s in q["steps"]:
            f = to[s]
            f = f[np.lexsort((f.max(1), f.min(1)))]
            rows.append([m, f.size])
            index.append(f.ravel())
            m += f.size
        head["parts"][f"{sex}.{name}"] = [n, len(used), rows]
        n += len(used)
    at, normal, joint, weight, kind, shine = [np.concatenate([p[k] for p in points]) for k in range(6)]
    blocks, size = [], 0
    head["mesh"] = {}
    for k, v in {
        "at": np.round(np.c_[at, np.zeros(n)] * 16000).astype("<i2"), "normal": np.round(np.c_[normal, np.zeros(n)] * 127).astype("i1"),
        "joint": joint.astype("u1"), "weight": weight.astype("u1"),
        "tag": np.stack([kind.astype("u1"), np.clip(np.round(shine * 255), 0, 255).astype("u1"), np.zeros(n, "u1"), np.zeros(n, "u1")], 1), "index": np.concatenate(index).astype("<u2"),
    }.items():
        raw = v.tobytes()
        raw += b"\0" * (-len(raw) % 4)
        head["mesh"][k] = [size, v.size, v.dtype.str.strip("<|=")]
        blocks.append(raw)
        size += len(raw)
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    whole_ = struct.pack("<I", len(text)) + text + b"".join(blocks)
    small = brotli.compress(whole_, quality=11, lgwin=22)
    (OUT / "folk.bin.br").write_bytes(small)
    Image.fromarray(np.concatenate([done["m", "portrait"], done["f", "portrait"]], 1)).save(OUT / "folk.webp", quality=88, method=6)
    print("points", n, "index", m, "bytes", len(whole_), "packed", len(small), "picture", (OUT / "folk.webp").stat().st_size)


def main(folder, only):
    keep = folder / "folk_parts"
    keep.mkdir(exist_ok=True)
    jobs = [(str(folder), s, n) for s in "mf" for n in ["portrait", "eyes", *names(s)] if only and (n in only or f"{s}.{n}" in only) or not (keep / f"{s}.{n}.pickle").exists()]
    if jobs:
        with ProcessPoolExecutor(min(8, len(jobs))) as pool:
            for sex, name, q in pool.map(make, jobs, chunksize=max(1, min(6, len(jobs) // 16))):
                (keep / f"{sex}.{name}.pickle").write_bytes(pickle.dumps(q))
    pack({(s, n): pickle.loads((keep / f"{s}.{n}.pickle").read_bytes()) for s in "mf" for n in ["portrait", "eyes", *names(s)]})


if __name__ == "__main__":
    main(Path(sys.argv[1]), set(sys.argv[2:]))
