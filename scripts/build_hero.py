"""3D 임장에서 내가 조종하는 사람의 몸, 옷, 동작을 묶어 web_mobile/assets/tour/hero.bin 과 hero.webp, hero-fine.webp 로 만든다.

    python scripts/build_hero.py <작업 폴더>

numpy, scipy, Pillow가 필요하다. 작업 폴더에는 아래 두 묶음을 받아 둔다. 둘 다 Quaternius가 만든 CC0(공유 저작물)이다.

    universal-base-characters.zip   https://quaternius.itch.io/universal-base-characters  (몸, 얼굴, 머리 모양)
    universal-animation-library.zip https://quaternius.itch.io/universal-animation-library (동작)

옷은 여기서 만든다: 몸에서 잰 거리(SDF)를 부풀려 겉면을 떠내고, 가까운 살의 뼈 무게를 물려준다. 팔을 옆으로 뻗은 자세 그대로다.
"""
import io
import json
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import hero_look as look

OUT = Path(__file__).resolve().parent.parent / "web_mobile" / "assets" / "tour"
TYPE = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


class Gltf:
    def __init__(self, box, name):
        raw = box.read(name)
        if name.endswith(".glb"):
            n = struct.unpack("<I", raw[12:16])[0]
            self.json, self.data = json.loads(raw[20 : 20 + n]), [raw[28 + n :]]
        else:
            self.json = json.loads(raw)
            self.data = [box.read(name.rsplit("/", 1)[0] + "/" + b["uri"]) for b in self.json["buffers"]]
        self.nodes = self.json["nodes"]
        self.names = [n.get("name") for n in self.nodes]
        self.parent = [-1] * len(self.nodes)
        for i, n in enumerate(self.nodes):
            for c in n.get("children", []):
                self.parent[c] = i

    def read(self, i):
        a = self.json["accessors"][i]
        v = self.json["bufferViews"][a["bufferView"]]
        kind, k = np.dtype(TYPE[a["componentType"]]), WIDTH[a["type"]]
        start, step = v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or kind.itemsize * k
        raw = np.frombuffer(self.data[v["buffer"]], np.uint8, step * (a["count"] - 1) + kind.itemsize * k, start)
        rows = np.lib.stride_tricks.as_strided(raw, (a["count"], kind.itemsize * k), (step, 1))
        out = np.frombuffer(rows.tobytes(), kind).reshape(-1, k).astype(float)
        return out / np.iinfo(kind).max if a.get("normalized") else out

    def world(self, over=None):
        done = [None] * len(self.nodes)

        def go(i):
            if done[i] is None:
                n = {**self.nodes[i], **(over or {}).get(i, {})}
                m = np.eye(4)
                m[:3, :3] = matrix(np.array(n.get("rotation", [0, 0, 0, 1]))) * np.array(n.get("scale", [1, 1, 1]))
                m[:3, 3] = n.get("translation", [0, 0, 0])
                done[i] = m if self.parent[i] < 0 else go(self.parent[i]) @ m
            return done[i]

        for i in range(len(self.nodes)):
            go(i)
        return done


def matrix(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def quaternion(m):
    k = np.array([[m[0, 0] - m[1, 1] - m[2, 2], 0, 0, 0], [m[0, 1] + m[1, 0], m[1, 1] - m[0, 0] - m[2, 2], 0, 0], [m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], m[2, 2] - m[0, 0] - m[1, 1], 0], [m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], m[0, 0] + m[1, 1] + m[2, 2]]]) / 3
    q = np.linalg.eigh(k)[1][:, -1]
    return q if q[3] >= 0 else -q


def turn(a, b):  # a를 보던 것이 b를 보게 하는 회전
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), a @ b
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


# ── 겉면 떠내기 ─────────────────────────────────────────────

def nets(far, low, s):
    """격자의 거리 값에서 겉면을 떠낸다(surface nets). 점과 삼각형을 돌려준다."""
    inside = far < 0
    n = np.array(far.shape)
    cell = np.zeros(n - 1, int)
    total, count = np.zeros((*(n - 1), 3)), np.zeros(n - 1)
    grid = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).astype(np.float32)
    for axis in range(3):
        a, b = [slice(None)] * 3, [slice(None)] * 3
        a[axis], b[axis] = slice(0, -1), slice(1, None)
        p, q = far[tuple(a)], far[tuple(b)]
        cut = inside[tuple(a)] != inside[tuple(b)]
        t = np.where(cut, p / np.where(p == q, 1, p - q), 0)
        at = grid[tuple(a)].copy()
        at[..., axis] += t
        others = [k for k in range(3) if k != axis]
        for du in (0, 1):
            for dv in (0, 1):
                src = [slice(None)] * 3
                src[others[0]] = slice(du, n[others[0]] - 1 + du)
                src[others[1]] = slice(dv, n[others[1]] - 1 + dv)
                c = cut[tuple(src)]
                total += np.where(c[..., None], at[tuple(src)], 0)
                count += c
    has = count > 0
    cell[has] = np.arange(has.sum())
    points = total[has] / count[has][:, None] * s + low
    faces = []
    for axis in range(3):
        a, b = [slice(None)] * 3, [slice(None)] * 3
        a[axis], b[axis] = slice(0, -1), slice(1, None)
        p, q = inside[tuple(a)], inside[tuple(b)]
        u, v = [(1, 2), (2, 0), (0, 1)][axis]
        for where, flip in ((p & ~q, False), (~p & q, True)):
            i = np.argwhere(where)
            i = i[(i[:, u] > 0) & (i[:, v] > 0) & (i[:, u] < n[u] - 1) & (i[:, v] < n[v] - 1)]
            du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]
            c = [cell[tuple((i - x * du - y * dv).T)] for x, y in ((1, 1), (0, 1), (0, 0), (1, 0))]
            if flip:
                c = c[::-1]
            faces += [np.stack([c[0], c[1], c[2]], 1), np.stack([c[0], c[2], c[3]], 1)]
    return points, np.concatenate(faces)


def relax(points, faces, times, k=0.5):
    """이웃의 가운데로 조금씩 옮겨 격자의 결을 지운다."""
    i, j = faces[:, [0, 1, 2]].ravel(), faces[:, [1, 2, 0]].ravel()
    m = coo_matrix((np.ones(len(i) * 2), (np.r_[i, j], np.r_[j, i])), (len(points),) * 2).tocsr()
    m.data[:] = 1
    m = diags(1 / np.maximum(1, np.asarray(m.sum(1)).ravel())) @ m
    for t in range(times):
        points = points + (m @ points - points) * (k if t % 2 == 0 else -k * 1.04)
    return points, m


def normals(points, faces):
    a, b, c = points[faces].transpose(1, 0, 2)
    n = np.zeros_like(points)
    face = np.cross(b - a, c - a)
    for k in range(3):
        np.add.at(n, faces[:, k], face)
    return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]


def trim(points, faces, value):
    """값이 0보다 큰 쪽을 선을 따라 곧게 잘라 낸다."""
    points, made, out = list(points), {}, []

    def cut(i, j):
        k = (min(i, j), max(i, j))
        if k not in made:
            t = value[k[0]] / (value[k[0]] - value[k[1]])
            made[k] = len(points)
            points.append(points[k[0]] + (points[k[1]] - points[k[0]]) * t)
        return made[k]

    for f in faces.tolist():
        ring = []
        for i, j in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            if value[i] <= 0:
                ring.append(i)
            if (value[i] <= 0) != (value[j] <= 0):
                ring.append(cut(i, j))
        out += [[ring[0], ring[k], ring[k + 1]] for k in range(1, len(ring) - 1)]
    used, index = np.unique(np.array(out), return_inverse=True)
    return np.array(points)[used], index.reshape(-1, 3)


def thin(points, faces, goal):
    """모양이 덜 상하는 모서리부터 합쳐 삼각형을 goal개까지 줄인다(quadric error metrics)."""
    import heapq
    a, b, c = points[faces].transpose(1, 0, 2)
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1)
    n /= np.maximum(area, 1e-15)[:, None]
    plane = np.c_[n, -(n * a).sum(1)]
    q = np.einsum("i,ij,ik->ijk", area, plane, plane)
    Q = np.zeros((len(points), 4, 4))
    for k in range(3):
        np.add.at(Q, faces[:, k], q)
    # 가장자리는 제 선을 지킨다
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    _, first, count = np.unique(np.sort(e, 1), axis=0, return_index=True, return_counts=True)
    rim = first[count == 1]
    side = points[e[rim, 1]] - points[e[rim, 0]]
    wall = np.cross(side, n[rim % len(faces)])
    wall /= np.maximum(np.linalg.norm(wall, axis=1), 1e-12)[:, None]
    wall = np.c_[wall, -(wall * points[e[rim, 0]]).sum(1)]
    q = 3 * np.einsum("i,ij,ik->ijk", (side**2).sum(1), wall, wall)
    for k in range(2):
        np.add.at(Q, e[rim, k], q)
    edge = np.zeros(len(points), bool)
    edge[e[rim].ravel()] = True
    edge = edge.tolist()
    P, Q = [tuple(p) for p in points.tolist()], [tuple(m[np.triu_indices(4)]) for m in Q]
    F = [list(f) for f in faces.tolist()]
    around = [set() for _ in P]
    for i, f in enumerate(F):
        for v in f:
            around[v].add(i)
    stamp, alive, left = [0] * len(P), [True] * len(F), len(F)

    def cost(q, p):
        x, y, z = p
        return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]

    def best(u, v):
        q = tuple(i + j for i, j in zip(Q[u], Q[v]))
        pu, pv = P[u], P[v]
        far = sum((i - j) ** 2 for i, j in zip(pu, pv))
        options = [pu, pv, tuple((i + j) / 2 for i, j in zip(pu, pv))]
        c, p = min((cost(q, p), p) for p in options)
        return c + far * 2e-9, p, q

    heap = []
    for u, v in {(min(i, j), max(i, j)) for f in F for i, j in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0]))}:
        c, p, _ = best(u, v)
        heap.append((c, u, v, 0, 0, p))
    heapq.heapify(heap)

    def face(i, v, p):
        w = [p if x == v else P[x] for x in F[i]]
        e, g = [w[1][k] - w[0][k] for k in range(3)], [w[2][k] - w[0][k] for k in range(3)]
        return e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]

    while left > goal and heap:
        c, u, v, su, sv, p = heapq.heappop(heap)
        if stamp[u] != su or stamp[v] != sv:
            continue
        both = around[u] & around[v]
        near = lambda x: {w for i in around[x] for w in F[i]}
        if len(both) not in (1, 2) or len(near(u) & near(v)) != 2 + len(both) or (len(both) == 2 and edge[u] and edge[v]):
            continue
        if len(both) == 2 and edge[u] != edge[v]:
            p = P[u] if edge[u] else P[v]
        ok = True
        for x in (u, v):
            for i in around[x] - both:
                m, n_ = face(i, x, P[x]), face(i, x, p)
                l = sum(k * k for k in n_) ** 0.5 * sum(k * k for k in m) ** 0.5
                if sum(k * h for k, h in zip(m, n_)) < 0.25 * l or l == 0:
                    ok = False
                    break
            if not ok:
                break
        if not ok:
            continue
        Q[u] = tuple(i + j for i, j in zip(Q[u], Q[v]))
        P[u] = p
        edge[u] = edge[u] or edge[v]
        for i in both:
            alive[i] = False
            for w in F[i]:
                around[w].discard(i)
        left -= len(both)
        for i in around[v]:
            F[i][F[i].index(v)] = u
            around[u].add(i)
        around[v] = set()
        stamp[u] += 1
        stamp[v] = -1
        for w in near(u) - {u}:
            stamp_w = stamp[w]
            c, p, _ = best(u, w)
            heapq.heappush(heap, (c, u, w, stamp[u], stamp_w, p))
    out = np.array([f for f, k in zip(F, alive) if k])
    used, index = np.unique(out, return_inverse=True)
    return np.array(P)[used], index.reshape(-1, 3)


# ── 재료 읽기 ───────────────────────────────────────────────

LIFT = 0.02  # 밑창만큼 몸을 올린다
U_DOWN, F_DOWN = np.array([0.115, -0.23, -0.012]), np.array([0.092, -0.19, 0.034])  # 팔을 내린 기본 자세에서 위팔과 아래팔이 뻗는 쪽
FACES = {4: 4400, 5: 8600, 6: 9000, 7: 5200, 8: 700}  # 옷마다 남길 삼각형의 수
SKIN, EYE, BROW, HAIR, TEE, PANTS, JACKET, SHOE, BELT, GLOVE = range(10)


def load(folder):
    body = zipfile.ZipFile(folder / "universal-base-characters.zip")
    moves = zipfile.ZipFile(folder / "universal-animation-library.zip")
    one = lambda box, end: next(n for n in box.namelist() if n.endswith(end))
    man = Gltf(body, one(body, "Godot - UE/Superhero_Male_FullBody.gltf"))
    hair = Gltf(body, one(body, "Origin at 0/glTF (Godot)/Hair_SimpleParted.gltf"))
    clips = Gltf(moves, one(moves, "Unreal-Godot/UAL1_Standard.glb"))
    colour = Image.open(io.BytesIO(body.read(one(body, "Base Characters/Textures/T_Superhero_Male_Ligh.png")))).convert("RGB")
    bump = Image.open(io.BytesIO(body.read(one(body, "Base Characters/Textures/Normals Unity - Godot/T_Superhero_Male_Normal.png")))).convert("RGB")
    return man, hair, clips, colour, bump


class Bones:
    """끝마디와 뿌리를 뺀 뼈대. 자리는 팔을 뻗은 자세(bind)와 팔을 내린 자세(rest)의 둘을 안다."""

    def __init__(self, man):
        skin = man.json["skins"][0]
        world = man.world()
        names = [man.names[j] for j in skin["joints"]]
        self.names = [n for n in names if "leaf" not in n and n != "root"]
        node = [man.names.index(n) for n in self.names]
        self.parent = []
        for i in node:
            up = man.names[man.parent[i]]
            self.parent.append(self.names.index(up) if up in self.names else -1)
        self.bind = np.array([world[i][:3, 3] for i in node]) + [0, LIFT, 0]
        self.to = [self.names.index(n) if n in self.names else (0 if n == "root" else self.names.index(man.names[man.parent[man.names.index(n)]])) for n in names]
        at = self.names.index
        self.lower = [np.eye(3)] * len(self.names)
        for side, s in (("l", 1), ("r", -1)):
            flip = np.array([s, 1, 1])
            up, fore, hand = at(f"upperarm_{side}"), at(f"lowerarm_{side}"), at(f"hand_{side}")
            a = turn(self.bind[fore] - self.bind[up], U_DOWN * flip)
            b = turn(a @ (self.bind[hand] - self.bind[fore]), F_DOWN * flip) @ a
            self.lower[up] = a
            for k, p in enumerate(self.parent):
                if k == fore or (k > fore and self.lower[p] is not self.lower[0] and p != up and p >= fore):
                    self.lower[k] = b
        self.rest = self.bind.copy()
        for k, p in enumerate(self.parent):
            if p >= 0:
                self.rest[k] = self.rest[p] + self.lower[p] @ (self.bind[k] - self.bind[p])


def piece(gltf, mesh, bones, kind):
    q = gltf.json["meshes"][mesh]["primitives"][0]
    a = q["attributes"]
    at = gltf.read(a["POSITION"]) + [0, LIFT, 0]
    weight = np.zeros((len(at), len(bones.names)))
    if "JOINTS_0" in a:
        j, w = gltf.read(a["JOINTS_0"]).astype(int), gltf.read(a["WEIGHTS_0"])
        for k in range(4):
            np.add.at(weight, (np.arange(len(at)), np.array(bones.to)[j[:, k]]), w[:, k])
    else:
        weight[:, bones.names.index("Head")] = 1
    return dict(at=at, normal=gltf.read(a["NORMAL"]), uv=gltf.read(a["TEXCOORD_0"]), index=gltf.read(q["indices"]).astype(int).reshape(-1, 3), weight=weight, part=np.full(len(at), kind), sway=np.zeros(len(at)), shine=np.ones(len(at)))


def sprinkle(at, normal, index, step=0.004):
    """겉면에 고르게 뿌린 점과 그 자리의 방향."""
    a, b, c = at[index].transpose(1, 0, 2)
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    rng = np.random.default_rng(3)
    pick = np.repeat(np.arange(len(index)), np.maximum(1, np.ceil(area / step**2)).astype(int))
    r = np.sqrt(rng.random(len(pick)))
    s = rng.random(len(pick))
    w = np.stack([1 - r, r * (1 - s), r * s], 1)[..., None]
    return (at[index[pick]] * w).sum(1), (normal[index[pick]] * w).sum(1), pick, w


# ── 옷 ──────────────────────────────────────────────────────

class Room:
    """몸에서 잰 거리를 담은 격자."""

    def __init__(self, cloud, low, high, s):
        self.low, self.s = np.array(low, float), s
        self.shape = np.ceil((np.array(high) - low) / s).astype(int) + 1
        self.x, self.y, self.z = [a.astype(np.float32) for a in np.meshgrid(*[low[k] + np.arange(self.shape[k]) * s for k in range(3)], indexing="ij")]
        self.a = np.abs(self.x)
        p = np.stack([self.x, self.y, self.z], -1).reshape(-1, 3)
        points, normal = cloud
        d, i = cKDTree(points).query(p, workers=-1)
        side = np.einsum("ij,ij->i", p - points[i], normal[i])
        self.d = np.where(side < 0, -d, d).reshape(self.shape).astype(np.float32)

    def soft(self, size):
        return gaussian_filter(self.d, size / self.s)


def tube(r, a, b, ra, rb, wide=1.0, deep=1.0):
    """두 점 사이의 굵기가 바뀌는 통. 왼쪽에 놓고 오른쪽에 비친다."""
    p = np.stack([r.a - a[0], r.y - a[1], r.z - a[2]], -1)
    d = np.subtract(b, a)
    t = np.clip(p @ d / max(d @ d, 1e-9), 0, 1)
    q = p - t[..., None] * d
    return np.sqrt((q[..., 0] / wide) ** 2 + q[..., 1] ** 2 + (q[..., 2] / deep) ** 2) - (ra + (rb - ra) * t)


def melt(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def clothes(cloud):
    out = []

    def sew(r, far, kind, smooth=4, cut=None):
        at, index = nets(np.pad(far, 1, constant_values=1), r.low - r.s, r.s)
        at, _ = relax(at, index, smooth)
        if cut is not None:
            at, index = trim(at, index, cut(at[:, 0], at[:, 1] - LIFT, at[:, 2]))
            _, group = connected_components(coo_matrix((np.ones(len(index) * 2), (np.r_[index[:, 0], index[:, 0]], np.r_[index[:, 1], index[:, 2]])), (len(at),) * 2), False)
            index = index[group[index[:, 0]] == np.bincount(group).argmax()]  # 떨어져 나온 조각은 버린다
            used, index = np.unique(index, return_inverse=True)
            at, index = at[used], index.reshape(-1, 3)
        fine = cKDTree(at), normals(at, index)
        at, index = thin(at, index, FACES[kind])
        normal = fine[1][fine[0].query(at, 6)[1]].sum(1)  # 결은 촘촘할 때의 것을 쓴다
        out.append((kind, at, index, normal / np.linalg.norm(normal, axis=1)[:, None]))

    top = Room(cloud, [-0.46, 0.86, -0.24], [0.46, 1.64, 0.2], 0.0095)
    a, y, z = top.a, top.y - LIFT, top.z
    tight, loose = top.soft(0.009), top.soft(0.02)
    wave = np.sin
    # 몸에 붙는 티
    neck = np.sqrt((a / 0.135) ** 2 + ((y - 1.58) / 0.1) ** 2 + ((z + 0.02) / 0.15) ** 2) - 1
    d = tight - 0.0045 - 0.004 * ease(1.12, 1.0, y) - 0.0016 * wave(y * 95 + 14 * a + 6 * z) * ease(1.2, 1.08, y)
    sew(top, np.maximum.reduce([d, a - 0.335, 0.975 - y, -neck * 0.09]), TEE)

    # 앞을 연 짧은 재킷. 소매는 팔꿈치 위까지 걷었다
    waist = np.sqrt((a / 1.32) ** 2 + ((z + 0.012) / 0.98) ** 2) - (0.146 + 0.03 * ease(1.12, 0.9, y))  # 허리에서는 몸에 붙지 않고 곧게 떨어진다
    d = melt(np.minimum(loose - 0.016, tight - 0.015) - 0.004 * ease(1.42, 1.48, y), np.maximum(waist, y - 1.33), 0.05)
    fold = 0.0035 * wave(a * 120 + 22 * y) * ease(0.24, 0.31, a) + 0.004 * wave(y * 60 + 30 * a) * ease(1.12, 1.0, y) * ease(0.02, 0.1, np.abs(z))
    cuff = 0.0075 * ease(0.372, 0.378, a) + 0.004 * ease(0.955, 0.95, y)
    d = d - fold - cuff
    ring = np.sqrt((a / 0.93) ** 2 + ((z + 0.05 - 0.25 * (y - 1.52)) / 1.0) ** 2) - (0.1 + 0.2 * np.maximum(0, y - 1.53))
    d = melt(d, np.maximum(ring, 1.44 - y), 0.014)  # 세운 깃

    def cut(x, y, z):  # 앞을 열고, 소매와 아랫단과 깃의 끝을 자른다. 한 겹이라 안쪽은 안감이 된다
        a = np.abs(x)
        front = np.where(z > -0.01, 0.062 + 0.05 * ease(1.45, 0.95, y) - 0.02 * ease(1.47, 1.55, y) - a, -1)
        return np.maximum.reduce([a - 0.416, 0.905 - y, front, np.where(a < 0.15, y - 1.57 + 0.3 * np.maximum(0, z) - 0.6 * np.maximum(0, a - 0.1), -1)])

    sew(top, d, JACKET, 6, cut)

    leg = Room(cloud, [-0.27, 0.05, -0.24], [0.27, 1.08, 0.18], 0.0095)
    a, y, z = leg.a, leg.y - LIFT, leg.z
    tight, loose = leg.soft(0.012), leg.soft(0.022)
    slack = 0.009 + 0.010 * ease(0.95, 0.7, y) * ease(0.4, 0.58, y) - 0.006 * ease(0.55, 0.42, y)
    crease = 0.0045 * wave(y * 88 + 20 * a + 9 * z) * (ease(0.66, 0.56, y) * ease(0.42, 0.52, y)) + 0.005 * wave(y * 105 + 12 * z) * ease(0.27, 0.16, y) + 0.003 * wave(y * 60 - 40 * a) * ease(0.8, 0.9, y) * ease(0.99, 0.93, y)
    pocket = 0.013 * ease(0.128, 0.142, a) * ease(0.6, 0.607, y) * ease(0.775, 0.768, y) * ease(0.055, 0.045, np.abs(z + 0.035))
    straight = np.minimum(tube(leg, (0.112, 0.74, -0.03), (0.113, 0.53, -0.032), 0.087, 0.079), tube(leg, (0.113, 0.53, -0.032), (0.114, 0.12, -0.078), 0.079, 0.062))  # 무릎 아래로 곧게 떨어지는 통
    d = melt(np.minimum(tight - 0.003 - 0.003 * ease(0.42, 0.55, y), loose - slack), straight, 0.03) - crease - pocket
    middle = 0.0105 - a + 0.3 * np.maximum(0, y - 0.86)  # 두 가랑이가 붙지 않게
    sew(leg, np.maximum.reduce([d, y - 1.0, 0.105 - y, np.where(y < 0.86, middle * 0.8, -1)]), PANTS, 5)
    sew(leg, np.maximum(np.abs(leg.soft(0.016) - 0.0165) - 0.005, np.abs(y - 0.985) - 0.019), BELT, 3)

    foot = Room(cloud, [-0.23, -0.02, -0.2], [0.23, 0.26, 0.2], 0.0068)
    f = foot
    y = f.y
    upper = melt(tube(f, (0.116, 0.07, -0.1), (0.126, 0.047, 0.062), 0.047, 0.037, 1.0), tube(f, (0.126, 0.045, 0.062), (0.123, 0.036, 0.106), 0.038, 0.024, 1.25), 0.03)
    shaft = tube(f, (0.115, 0.1, -0.086), (0.115, 0.17, -0.086), 0.046, 0.042, 0.95, 1.05)
    tongue = tube(f, (0.117, 0.13, -0.03), (0.116, 0.175, -0.04), 0.022, 0.02, 1.5, 0.7)
    boot = np.maximum.reduce([melt(melt(upper, shaft, 0.045), tongue, 0.02), 0.012 - y, y - 0.17 - 0.12 * np.maximum(0, f.z + 0.06)])
    plan = np.minimum(tube(f, (0.116, 0.02, -0.1), (0.126, 0.02, 0.066), 0.049, 0.046), tube(f, (0.126, 0.02, 0.066), (0.123, 0.02, 0.112), 0.046, 0.029, 1.2))
    arch = 0.007 * ease(-0.075, -0.04, f.z) * ease(0.03, -0.01, f.z)
    sole = np.maximum.reduce([plan, y - 0.033 - 0.008 * ease(0.09, 0.14, f.z), arch - y + 0.001])
    sew(foot, np.minimum(boot, sole), SHOE, 3)
    return out


def dress_up(bones, body):
    points, normal, pick, w = sprinkle(body["at"], body["normal"], body["index"])
    weight = (body["weight"][body["index"][pick]] * w).sum(1)
    tree, at = cKDTree(points), bones.names.index
    made = []
    for kind, p, index, n in clothes((points, normal)):
        d, i = tree.query(p, 24, workers=-1)
        k = 1 / (d + 0.012) ** 2
        own = (weight[i] * (k / k.sum(1, keepdims=True))[..., None]).sum(1)
        if kind != SHOE:
            m = relax(p, index, 1)[1]
            for _ in range(10 if kind == JACKET else 5):
                own = 0.5 * own + 0.5 * (m @ own)
        y, sway = p[:, 1] - LIFT, np.zeros(len(p))
        if kind != SHOE:  # 허리와 아랫단은 다리를 따라가지 않고 골반에 매달린다. 바지는 허리만 그렇다
            hang = (ease(0.88, 0.97, y) if kind == PANTS else ease(1.08, 0.95, y))[:, None]
            still = np.zeros_like(own)
            still[:, at("pelvis")], still[:, at("spine_01")] = 0.75, 0.25
            own = own * (1 - hang) + still * hang
        if kind == JACKET:
            open_ = ease(0.0, 0.08, p[:, 2]) * ease(0.2, 0.08, np.abs(p[:, 0]))
            sway = np.maximum(ease(1.2, 0.9, y), 0.45 * open_ * ease(1.42, 1.1, y)) * ease(0.24, 0.2, np.abs(p[:, 0]))
        if kind == SHOE:
            own[:] = 0
            bend = ease(0.045, 0.1, p[:, 2])
            for s, side in ((1, "l"), (-1, "r")):
                here = p[:, 0] * s > 0
                calf = 0.55 * ease(0.13, 0.21, p[:, 1])
                own[here, at(f"ball_{side}")] = bend[here]
                own[here, at(f"calf_{side}")] = calf[here]
                own[here, at(f"foot_{side}")] = (1 - bend - calf)[here]
        if kind == PANTS:  # 두 다리의 무게가 섞이지 않게
            for s, side in ((1, "l"), (-1, "r")):
                over = ease(0.0, 0.03, p[:, 0] * s) * ease(0.93, 0.85, y)
                for name in ("thigh", "calf", "foot", "ball"):
                    own[:, at(f"{name}_{side}")] *= 1 - ease(0.0, 0.03, -p[:, 0] * s) * ease(0.93, 0.85, y)
        own /= np.maximum(own.sum(1, keepdims=True), 1e-9)
        made.append(dict(at=p, normal=n, uv=np.zeros((len(p), 2)), index=index, weight=own, part=np.full(len(p), kind), sway=sway, shine=np.ones(len(p))))
    return made


def glove(bones, body):
    """손가락 끝을 드러낸 장갑: 손바닥과 첫 마디를 조금 부풀려 덮는다."""
    p, a = body["at"], np.abs(body["at"][:, 0])
    tip = sum(body["weight"][:, k] for k, n in enumerate(bones.names) if n.endswith(("_02_l", "_03_l", "_02_r", "_03_r")) and not n.startswith("spine"))
    on = (a > 0.7) & (tip < 0.5)
    keep = on[body["index"]].all(1)
    out = {k: v.copy() for k, v in body.items()}
    out["index"] = body["index"][keep]
    edge = np.clip(1 - 2 * tip, 0, 1) * ease(0.695, 0.715, a)
    out["at"] = p + body["normal"] * (0.0009 + 0.0022 * edge)[:, None]
    out["part"][:] = GLOVE
    return out


def lash_line(at, on):
    """속눈썹 띠의 아랫선. 옆으로 3mm 안에서 가장 낮은 곳을 잇는다."""
    p = at[on]
    return np.array([p[np.abs(p[:, 0] - x) < 0.003, 1].min() for x in p[:, 0]])


def tidy(q):
    """쓰지 않는 점을 버린다."""
    used, index = np.unique(q["index"], return_inverse=True)
    return {k: (index.reshape(-1, 3) if k == "index" else v[used]) for k, v in q.items()}


# ── 동작 ────────────────────────────────────────────────────

LOOPS = {"idle": ("Idle_Loop", 2, 0), "walk": ("Walk_Loop", 1, 1.25), "jog": ("Jog_Fwd_Loop", 1, 5.34), "sprint": ("Sprint_Loop", 1, 5.81), "aim": ("Pistol_Idle_Loop", 3, 0)}
ONCE = {"leap": ("Jump_Start", 1, 0), "fist": ("Punch_Jab", 3, 0), "jab": ("Punch_Jab", 1, 0), "cross": ("Punch_Cross", 1, 0)}


def motion(gltf, bones):
    """동작을 팔을 내린 자세에서 잰 뼈마다의 회전으로 옮긴다."""
    skin = gltf.json["skins"][0]
    inverse = gltf.read(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    joint = {gltf.names[j]: (j, np.linalg.inv(m)) for j, m in zip(skin["joints"], inverse)}
    node = [joint[n][0] for n in bones.names]
    base = [joint[n][1] for n in bones.names]
    leg = (bones.bind[bones.names.index("thigh_l")][1] - LIFT - 0.086) / (base[bones.names.index("thigh_l")][1, 3] - 0.104)
    clips = {c["name"]: c for c in gltf.json["animations"]}
    made = {}
    for key, (name, skip, long) in {**LOOPS, **ONCE}.items():
        tracks, end = [], 0
        for c in clips[name]["channels"]:
            s = clips[name]["samplers"][c["sampler"]]
            t, v = gltf.read(s["input"])[:, 0], gltf.read(s["output"])
            end = max(end, t[-1])
            tracks.append((c["target"]["node"], c["target"]["path"], t, v))
        loop = key in LOOPS
        n = round(end * 30 / skip)
        times = np.arange(n if loop else n + 1) * end / n
        spins, moves, feet = [], [], []
        for t in times:
            over = {}
            for i, path, keys, v in tracks:
                j = min(max(np.searchsorted(keys, t, "right") - 1, 0), max(len(keys) - 2, 0))
                u = np.clip((t - keys[j]) / (keys[j + 1] - keys[j]), 0, 1) if len(keys) > 1 else 0
                a, b = v[j], v[min(j + 1, len(v) - 1)]
                over.setdefault(i, {})[path] = a * (1 - u) + (b if path != "rotation" or a @ b >= 0 else -b) * u
            world = gltf.world(over)
            ortho = lambda m: m / np.linalg.norm(m, axis=0)
            turned = [ortho(world[i][:3, :3]) @ ortho(b[:3, :3]).T @ low.T for i, b, low in zip(node, base, bones.lower)]
            spins.append([quaternion(turned[k] if p < 0 else turned[p].T @ turned[k]) for k, p in enumerate(bones.parent)])
            moves.append((world[node[0]][:3, 3] - base[0][:3, 3]) * leg)
            feet.append([world[joint[f"{part}_{s}"][0]][:3, 3] for s in "lr" for part in ("foot", "ball")])
        spins, moves, feet = np.array(spins), np.array(moves), np.array(feet)
        for f in range(1, len(spins)):
            flip = (spins[f] * spins[f - 1]).sum(-1) < 0
            spins[f][flip] *= -1
        down = np.stack([np.minimum(feet[:, i, 1] - 0.104, feet[:, i + 1, 1] - 0.015) for i in (0, 2)], 1)
        if long:  # 왼발이 닿는 때를 맨 앞으로
            on = down[:, 0] < 0.03
            first = next(f for f in range(n) if on[f] and not on[f - 1])
            spins, moves, down, feet = [np.roll(v, -first, 0) for v in (spins, moves, down, feet)]
            print(key, n, "first", first, "left down", np.round((down[:, 0] < 0.03).mean(), 2), "right starts", next(f for f in range(n) if down[f, 1] < 0.03 and down[f - 1, 1] >= 0.03) / n)
        made[key] = dict(spin=spins, move=moves, down=down, time=float(end), loop=loop, long=long * leg)
    made["fist"] = {**made["fist"], "spin": made["fist"]["spin"][:1], "move": made["fist"]["move"][:1], "down": made["fist"]["down"][:1]}
    return made


# ── 묶기 ────────────────────────────────────────────────────

def shade(parts):
    """움푹한 곳일수록 어둡게: 살갗에서 바깥으로 나가며 다른 겉면까지의 틈을 잰다."""
    clouds = [sprinkle(q["at"], q["normal"], q["index"], 0.007)[:2] for q in parts]
    points = np.concatenate([c[0] for c in clouds])
    normal = np.concatenate([c[1] for c in clouds])
    tree = cKDTree(points)
    for q in parts:
        dark = 0
        for far, w in ((0.012, 0.35), (0.028, 0.35), (0.06, 0.3)):
            at = q["at"] + q["normal"] * far
            d, i = tree.query(at, workers=-1)
            behind = np.einsum("ij,ij->i", at - points[i], normal[i]) < 0
            dark = dark + w * np.clip(1 - np.where(behind, 0, d) / far, 0, 1)
        q["shine"] = 1 - dark


def main(folder):
    man, hair, clips, colour, bump = load(folder)
    bones = Bones(man)
    body, eyes, brows = piece(man, 2, bones, SKIN), piece(man, 1, bones, EYE), piece(man, 0, bones, BROW)
    hull = piece(hair, 0, bones, HAIR)
    for s in (1, -1):  # 눈동자의 가운데가 (0.5, 0.5)에 오게 한다
        here = np.flatnonzero(eyes["at"][:, 0] * s > 0)
        front = here[eyes["at"][here, 2].argmax()]
        eyes["uv"][here] = np.clip(0.5 + (eyes["uv"][here] - np.round(eyes["uv"][front] * 2) / 2) * [s, 1], 0, 1)
    # 눈썹 덩이는 털로 그려 넣고, 눈꺼풀 끝의 속눈썹만 남긴다
    f = brows["index"]
    _, group = connected_components(coo_matrix((np.ones(len(f) * 2), (np.r_[f[:, 0], f[:, 0]], np.r_[f[:, 1], f[:, 2]])), (len(brows["at"]),) * 2), False)
    low = np.array([brows["at"][group == g, 1].mean() for g in range(group.max() + 1)])[group]
    brow = brows["at"][low > 1.7265]
    brows["index"] = f[(low <= 1.7265)[f].all(1)]
    lash = np.flatnonzero(low <= 1.7265)
    brows["at"][lash, 1] -= 0.5 * np.maximum(0, brows["at"][lash, 1] - lash_line(brows["at"], lash))  # 눈화장처럼 굵지 않게
    lash = sprinkle(brows["at"], brows["normal"], brows["index"], 0.0004)[0]
    # 머리: 덩이는 속으로 조금 들이고 그 위에 가는 다발을 눕힌다
    v, n, uv, tri, sway = look.locks(hull, sprinkle)
    hull = look.finer(hull, 1)
    hull["at"] = hull["at"] - hull["normal"] * 0.0022
    hull["uv"][:] = np.array(look.UNDER) / look.SIZE
    hull["sway"] = 0.3 * ease(1.77, 1.85, hull["at"][:, 1])
    head = np.zeros((len(v), len(bones.names)))
    head[:, bones.names.index("Head")] = 1
    comb = dict(at=v, normal=n, uv=uv, index=tri, weight=head, part=np.full(len(v), HAIR), sway=np.maximum(sway, 0) * 0.6, shine=np.ones(len(v)))
    worn = dress_up(bones, body)
    y, a = body["at"][:, 1] - LIFT, np.abs(body["at"][:, 0])
    show = ((y > 1.47) & (a < 0.13)) | (a > 0.3) | ((y > 1.42) & (a < 0.1) & (body["at"][:, 2] > -0.02))
    gloves = glove(bones, body)
    body["index"] = body["index"][show[body["index"]].any(1)]
    body = tidy(body)
    body["uv"] = look.place(body["uv"], body["index"])
    body = look.finer(body, 0.2)
    names = {JACKET: lambda p: np.where((np.abs(p[:, 0]) > 0.255) & (p[:, 1] > 1.3), np.where(p[:, 0] > 0, "sleeve_l", "sleeve_r"), "torso"), TEE: lambda p: np.full(len(p), "torso"), PANTS: lambda p: np.where(p[:, 0] > 0, "leg_l", "leg_r")}
    worn = [look.wrap(q, names[q["part"][0]]) if q["part"][0] in names else q for q in worn]
    parts = [tidy(q) for q in (body, eyes, brows, hull, comb, gloves, *worn)]
    model = look.Model(folder)
    sheet, fine = look.skin_picture(parts[0], colour, bump, model, brow, lash, sprinkle(hull["at"], hull["normal"], hull["index"], 0.002)[0])
    look.fold_picture(fine, model)
    look.save(OUT, sheet, fine)
    shade(parts)
    parts[1]["shine"][:] = parts[2]["shine"][:] = 1
    for q in parts:
        if q["part"][0] == TEE:
            q["shine"][:] = 1  # 재킷이 덮은 곳에 얼룩이 지지 않게
    for q in parts:
        print("part", q["part"][0], "points", len(q["at"]), "faces", len(q["index"]))

    n = sum(len(q["at"]) for q in parts)
    start = np.cumsum([0] + [len(q["at"]) for q in parts])
    all_ = {k: np.concatenate([q[k] for q in parts]) for k in parts[0] if k != "index"}
    index = np.concatenate([q["index"] + s for q, s in zip(parts, start)]).astype("<u4" if n > 65535 else "<u2")
    order = np.argsort(-all_["weight"], 1)[:, :4]
    w = np.take_along_axis(all_["weight"], order, 1)
    w = np.floor(w / w.sum(1, keepdims=True) * 255 + 0.5)
    w[:, 0] += 255 - w.sum(1)
    blocks, head = [], {"bones": bones.names, "parent": bones.parent, "bind": bones.bind.round(5).tolist(), "rest": bones.rest.round(5).tolist(), "lower": [quaternion(m).round(6).tolist() for m in bones.lower], "mesh": {}, "clips": {}}
    size = 0

    def put(v):
        nonlocal size
        raw = v.tobytes()
        raw += b"\0" * (-len(raw) % 4)
        blocks.append(raw)
        size += len(raw)
        return size - len(raw)

    byte = lambda v: np.clip(np.round(v * 255), 0, 255).astype("u1")
    mesh = {
        "at": (np.round(np.c_[all_["at"], np.zeros(n)] * 16000).astype("<i2"), 4),
        "normal": (np.round(np.c_[all_["normal"], np.zeros(n)] * 127).astype("i1"), 4),
        "uv": (np.round((all_["uv"] % 1.00001) * 65535).astype("<u2"), 2),
        "joint": (order.astype("u1"), 4), "weight": (w.astype("u1"), 4),
        "tag": (np.stack([all_["part"].astype("u1"), byte(all_["sway"]), byte(all_["shine"]), np.zeros(n, "u1")], 1), 4),
        "index": (index, 1),
    }
    for k, (v, wide) in mesh.items():
        head["mesh"][k] = [put(v), v.size, v.dtype.str.strip("<|=")]
    for k, c in motion(clips, bones).items():
        head["clips"][k] = {"frames": len(c["spin"]), "time": round(c["time"], 4), "loop": c["loop"], "long": round(c["long"], 4), "spin": put(np.round(c["spin"] * 32767).astype("<i2")), "move": put(c["move"].astype("<f4")), "down": put(np.concatenate([c["down"]]).astype("<f4"))}
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    (OUT / "hero.bin").write_bytes(struct.pack("<I", len(text)) + text + b"".join(blocks))
    print("points", n, "faces", len(index), "bytes", size + len(text), "rest", {k: bones.rest[bones.names.index(k)].round(4).tolist() for k in ("upperarm_l", "lowerarm_l", "hand_l", "thigh_l")})


if __name__ == "__main__":
    main(Path(sys.argv[1]))
