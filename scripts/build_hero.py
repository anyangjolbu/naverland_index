"""사람의 몸, 동작, 껍질을 다루는 함수들. 주인공을 만드는 build_man.py와 거리의 사람을 만드는 build_folk.py가 같이 쓴다.

numpy, scipy, Pillow가 필요하다. 작업 폴더에는 아래 두 묶음을 받아 둔다. 둘 다 Quaternius가 만든 CC0(공유 저작물)이다.

    universal-base-characters.zip   https://quaternius.itch.io/universal-base-characters  (몸, 얼굴, 머리 모양)
    universal-animation-library.zip https://quaternius.itch.io/universal-animation-library (동작)
"""
import io
import json
import struct
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree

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


def load(folder):
    body = zipfile.ZipFile(folder / "universal-base-characters.zip")
    moves = zipfile.ZipFile(folder / "universal-animation-library.zip")
    one = lambda box, end: next(n for n in box.namelist() if n.endswith(end))
    man = Gltf(body, one(body, "Godot - UE/Superhero_Male_FullBody.gltf"))
    hair = Gltf(body, one(body, "Origin at 0/glTF (Godot)/Hair_SimpleParted.gltf"))
    clips = Gltf(moves, one(moves, "Unreal-Godot/UAL1_Standard.glb"))
    colour = Image.open(io.BytesIO(body.read(one(body, "Base Characters/Textures/T_Superhero_Male_Ligh.png")))).convert("RGB")
    lock = Image.open(io.BytesIO(body.read(one(body, "Base Characters/Textures/T_Hair_1_BaseColor.png")))).convert("L")
    return man, hair, clips, colour, lock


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
