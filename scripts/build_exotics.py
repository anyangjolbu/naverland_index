"""3D 임장의 실제 슈퍼카 2종(람보르기니 아벤타도르 SVJ, 포르쉐 911 카레라 4S)을 모바일·카톡 환경에 맞게
경량화하여 web_mobile/assets/tour/exotics.bin 과 aventador.webp 로 묶는다.

    python scripts/build_exotics.py <models 폴더>

필요한 파일:
- <models>/aventador/car.glb
    Lamborghini Aventador by Ignition Labs (poly.pizza/m/5zUWP5UsLg-), CC BY
- <models>/porsche/free_porsche_911_carrera_4s.glb
    (FREE) Porsche 911 Carrera 4S by Karol Miklas (sketchfab.com/karolmiklas), CC BY-SA 4.0

출력 좌표계: tour-car.js 와 동일 (앞 +z, 위 +y, 왼쪽 +x, 바닥 y=0, 중심 x=0, z=0).
"""
from __future__ import annotations

import io
import json
import math
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

OUT = Path(__file__).resolve().parent.parent / "web_mobile" / "assets" / "tour"
TYPE = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def load_glb(path: Path):
    raw = path.read_bytes()
    n = struct.unpack("<I", raw[12:16])[0]
    j = json.loads(raw[20 : 20 + n])
    return j, raw[28 + n :]


def read_acc(j, data: bytes, idx: int) -> np.ndarray:
    a = j["accessors"][idx]
    v = j["bufferViews"][a["bufferView"]]
    dt = np.dtype(TYPE[a["componentType"]])
    k = WIDTH[a["type"]]
    start = v.get("byteOffset", 0) + a.get("byteOffset", 0)
    step = v.get("byteStride") or dt.itemsize * k
    buf = np.frombuffer(data, np.uint8, step * (a["count"] - 1) + dt.itemsize * k, start)
    rows = np.lib.stride_tricks.as_strided(buf, (a["count"], dt.itemsize * k), (step, 1))
    out = np.frombuffer(rows.tobytes(), dt).reshape(-1, k).astype(np.float64)
    if a.get("normalized") and np.issubdtype(dt, np.integer):
        out = out / np.iinfo(dt).max
    return out


def qmat(q: np.ndarray) -> np.ndarray:
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


def world_mats(j) -> list[np.ndarray]:
    nodes = j["nodes"]
    par = [-1] * len(nodes)
    for i, n in enumerate(nodes):
        for c in n.get("children", []):
            par[c] = i
    done: list[np.ndarray | None] = [None] * len(nodes)

    def go(i: int) -> np.ndarray:
        if done[i] is None:
            n = nodes[i]
            if "matrix" in n:
                m = np.array(n["matrix"], float).reshape(4, 4).T
            else:
                m = np.eye(4)
                m[:3, :3] = qmat(np.array(n.get("rotation", [0, 0, 0, 1]), float)) * np.array(n.get("scale", [1, 1, 1]), float)
                m[:3, 3] = n.get("translation", [0, 0, 0])
            done[i] = m if par[i] < 0 else go(par[i]) @ m
        return done[i]

    for i in range(len(nodes)):
        go(i)
    return done  # type: ignore[return-value]


def weld(verts: np.ndarray, faces: np.ndarray, eps: float = 1e-4):
    """가까운 정점을 합치고 퇴화 삼각형을 제거한다."""
    q = np.round(verts / eps).astype(np.int64)
    _, idx, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    new_v = verts[idx]
    new_f = inv[faces]
    good = (new_f[:, 0] != new_f[:, 1]) & (new_f[:, 1] != new_f[:, 2]) & (new_f[:, 0] != new_f[:, 2])
    return new_v, new_f[good]


def decimate_part(verts: np.ndarray, faces: np.ndarray, target_tris: int, weld_eps: float = 1e-4):
    """scripts/simplify.mjs 로 모양이 덜 다치는 모서리부터 합쳐 target_tris 개까지 줄인다."""
    if len(faces) == 0 or target_tris <= 0:
        return np.zeros((0, 3), np.float64), np.zeros((0, 3), np.int32)
    v, f = weld(verts, faces, weld_eps)
    if len(f) <= target_tris:
        return v, f.astype(np.int32)
    with tempfile.TemporaryDirectory() as room:
        a, b = Path(room) / "a.bin", Path(room) / "b.bin"
        a.write_bytes(np.array([len(v), len(f), target_tris, 0], "<u4").tobytes() + v.astype("<f8").tobytes() + f.astype("<u4").tobytes())
        subprocess.run(["node", str(Path(__file__).with_name("simplify.mjs")), str(a), str(b)], check=True)
        raw = b.read_bytes()
    nv, nf = np.frombuffer(raw, "<u4", 2)
    return np.frombuffer(raw, "<f8", nv * 3, 8).reshape(-1, 3).copy(), np.frombuffer(raw, "<u4", nf * 3, 8 + int(nv) * 24).reshape(-1, 3).astype(np.int32)


def crease_normals(verts: np.ndarray, faces: np.ndarray, uvs: np.ndarray | None = None, angle_deg: float = 42.0):
    """각진 모서리(angle_deg 초과)는 분할하고 매끈한 곡면은 부드럽게 평균한 법선을 만든다."""
    if len(faces) == 0:
        out_uv = np.zeros((0, 2), np.float64) if uvs is not None else None
        return np.zeros((0, 3), np.float64), np.zeros((0, 3), np.float64), np.zeros((0, 3), np.int32), out_uv
    v0 = verts[faces[:, 0]]
    v1 = verts[faces[:, 1]]
    v2 = verts[faces[:, 2]]
    fn = np.cross(v1 - v0, v2 - v0)
    fl = np.linalg.norm(fn, axis=1, keepdims=True)
    good = (fl[:, 0] > 1e-12)
    faces = faces[good]
    fn = fn[good] / fl[good]
    if len(faces) == 0:
        out_uv = np.zeros((0, 2), np.float64) if uvs is not None else None
        return np.zeros((0, 3), np.float64), np.zeros((0, 3), np.float64), np.zeros((0, 3), np.int32), out_uv

    cos_thr = math.cos(math.radians(angle_deg))
    n_f = len(faces)
    # 각 정점별 연결된 면 목록
    v_faces: list[list[int]] = [[] for _ in range(len(verts))]
    for fi in range(n_f):
        a, b, c = faces[fi]
        v_faces[a].append(fi)
        v_faces[b].append(fi)
        v_faces[c].append(fi)

    # 각 (면, 코너)에 대해 임계각 이내의 인접 면 법선을 합산
    corner_n = np.zeros((n_f, 3, 3), np.float64)
    for fi in range(n_f):
        nf = fn[fi]
        for ci in range(3):
            vi = faces[fi, ci]
            adj = v_faces[vi]
            if len(adj) == 1:
                corner_n[fi, ci] = nf
            else:
                ns = fn[adj]
                dots = ns @ nf
                acc = ns[dots >= cos_thr].sum(axis=0)
                l = np.linalg.norm(acc)
                corner_n[fi, ci] = acc / l if l > 1e-9 else nf

    # (정점 위치, 양자화된 법선, UV) 기준으로 중복 정점 합치기
    flat_v = verts[faces].reshape(-1, 3)
    flat_n = corner_n.reshape(-1, 3)
    if uvs is not None:
        flat_uv = uvs[faces].reshape(-1, 2)
        key = np.hstack([
            np.round(flat_v * 1e4).astype(np.int64),
            np.round(flat_n * 32).astype(np.int64),
            np.round(flat_uv * 2048).astype(np.int64),
        ])
    else:
        flat_uv = None
        key = np.hstack([
            np.round(flat_v * 1e4).astype(np.int64),
            np.round(flat_n * 32).astype(np.int64),
        ])
    _, uniq_idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    out_v = flat_v[uniq_idx]
    out_n = flat_n[uniq_idx]
    out_n /= np.maximum(1e-9, np.linalg.norm(out_n, axis=1, keepdims=True))
    out_f = inv.reshape(-1, 3).astype(np.int32)
    out_uv = flat_uv[uniq_idx] if flat_uv is not None else None
    return out_v, out_n, out_f, out_uv


def compute_smooth_normals(verts: np.ndarray, faces: np.ndarray) -> np.ndarray:
    if len(faces) == 0:
        return np.zeros((0, 3), np.float64)
    fn = np.cross(verts[faces[:, 1]] - verts[faces[:, 0]], verts[faces[:, 2]] - verts[faces[:, 0]])
    vn = np.zeros_like(verts)
    np.add.at(vn, faces[:, 0], fn)
    np.add.at(vn, faces[:, 1], fn)
    np.add.at(vn, faces[:, 2], fn)
    l = np.linalg.norm(vn, axis=1, keepdims=True)
    return np.where(l > 1e-12, vn / np.maximum(l, 1e-12), np.array([0.0, 1.0, 0.0]))


def pack_lod(chunks: list[dict], want_uv: bool) -> dict:
    """여러 파츠 청크를 하나의 버퍼 딕셔너리로 합친다."""
    pos_l, norm_l, part_l, wheel_l, uv_l, idx_l = [], [], [], [], [], []
    off = 0
    for ch in chunks:
        v, n, f = ch["v"], ch["n"], ch["f"]
        if len(f) == 0:
            continue
        nv = len(v)
        pos_l.append(v)
        norm_l.append(n)
        p_arr = np.empty((nv, 2), np.float32)
        p_arr[:, 0] = ch["part"]
        p_arr[:, 1] = ch.get("shade", 0.92)
        part_l.append(p_arr)
        w = ch.get("wheel", (0.0, 0.0, 0.0))
        w_arr = np.tile(np.array(w, np.float32), (nv, 1))
        wheel_l.append(w_arr)
        if want_uv:
            uv_l.append(ch["uv"] if ch.get("uv") is not None else np.zeros((nv, 2), np.float32))
        idx_l.append(f.astype(np.uint32) + off)
        off += nv
    pos = np.vstack(pos_l).astype(np.float32)
    norm = np.vstack(norm_l).astype(np.float32)
    part = np.vstack(part_l).astype(np.float32)
    wheel = np.vstack(wheel_l).astype(np.float32)
    idx = np.vstack(idx_l).reshape(-1)
    assert off < 65535, f"vertex count {off} exceeds uint16"
    out = {
        "pos": np.round(pos * 4000.0).clip(-32767, 32767).astype("<i2"),
        "norm": np.round(norm * 127.0).clip(-127, 127).astype("i1"),
        "part": np.column_stack([
            np.round(part[:, 0]).clip(0, 255).astype("u1"),
            np.round(part[:, 1] * 255.0).clip(0, 255).astype("u1"),
        ]),
        "wheel": np.round(wheel * 4000.0).clip(-32767, 32767).astype("<i2"),
        "idx": idx.astype("<u2"),
    }
    if want_uv:
        uv = np.vstack(uv_l).astype(np.float32)
        out["uv"] = np.round(np.clip(uv, 0.0, 1.0) * 65535.0).astype("<u2")
    return out


# ── 람보르기니 아벤타도르 SVJ ───────────────────────────────

def build_aventador(glb_path: Path):
    j, data = load_glb(glb_path)
    wm = world_mats(j)

    # 텍스처 저장 (512x512 WebP)
    bv = j["bufferViews"][j["images"][0]["bufferView"]]
    raw_img = data[bv.get("byteOffset", 0) : bv.get("byteOffset", 0) + bv["byteLength"]]
    img = Image.open(io.BytesIO(raw_img)).convert("RGB")
    img.resize((512, 512), Image.LANCZOS).save(OUT / "aventador.webp", "WEBP", quality=86, method=6)

    # 노드 읽기
    parts = {}
    for ni, node in enumerate(j["nodes"]):
        if "mesh" not in node:
            continue
        p = j["meshes"][node["mesh"]]["primitives"][0]
        V = read_acc(j, data, p["attributes"]["POSITION"])
        V = (V @ wm[ni][:3, :3].T) + wm[ni][:3, 3]
        UV = read_acc(j, data, p["attributes"]["TEXCOORD_0"])
        F = read_acc(j, data, p["indices"]).reshape(-1, 3).astype(np.int32)
        parts[node["name"]] = (V, UV, F)

    # 정렬: 실차 길이 4.90m (원본 ~489.44cm -> 0.01001배), x 중심 = 앞바퀴 중앙, z 중심 = 차체 중앙, 바닥 y=0
    fl, _, _ = parts["Lamborghini_Aventador_Wheel_FL"]
    fr, _, _ = parts["Lamborghini_Aventador_Wheel_FR"]
    body_v, _, _ = parts["Lamborghini_Aventador_Body"]
    cx = ((fl[:, 0].min() + fl[:, 0].max()) * 0.5 + (fr[:, 0].min() + fr[:, 0].max()) * 0.5) * 0.5
    cz = (body_v[:, 2].min() + body_v[:, 2].max()) * 0.5
    ymin = min(v[:, 1].min() for v, _, _ in parts.values())
    scale = 4.90 / (body_v[:, 2].max() - body_v[:, 2].min())

    def xform(v):
        o = v.copy()
        o[:, 0] = (o[:, 0] - cx) * scale
        o[:, 1] = (o[:, 1] - ymin) * scale
        o[:, 2] = (o[:, 2] - cz) * scale
        return o

    tx = {k: (xform(v), uv, f) for k, (v, uv, f) in parts.items()}

    # 휠 중심과 반지름
    wheels = {}
    for name in ("Lamborghini_Aventador_Wheel_FL", "Lamborghini_Aventador_Wheel_FR", "Lamborghini_Aventador_Wheel_RL", "Lamborghini_Aventador_Wheel_RR"):
        wv = tx[name][0]
        wx = float((wv[:, 0].min() + wv[:, 0].max()) * 0.5)
        wz = float((wv[:, 2].min() + wv[:, 2].max()) * 0.5)
        wr = float((wv[:, 1].max() - wv[:, 1].min()) * 0.5)
        wheels[name] = (wx, wz, wr)

    all_v = np.vstack([v for v, _, _ in tx.values()])
    # 거울 제외한 순수 차체 폭 확인
    bv_tx = tx["Lamborghini_Aventador_Body"][0]
    body_w = float(np.percentile(np.abs(bv_tx[:, 0]), 99.0) * 2)
    print(f"Aventador scaled: size={np.round(all_v.max(0)-all_v.min(0), 3)} body_w~{body_w:.3f}")
    for k, w in wheels.items():
        print(f"  {k}: wx={w[0]:+.3f}, wz={w[1]:+.3f}, wr={w[2]:.3f}")

    # 각 LOD 생성: LOD 0 원본 메시·바퀴 UV 100% 유지(10,252 tris, 타이어 UV 번짐 없음), LOD 1 ~2,400 tris, LOD 2 ~520 tris
    lods = []
    for lv, (b_t, g_t, w_t) in enumerate([(0, 0, 0), (1700, 90, 140), (340, 40, 32)]):
        chunks = []
        # 차체 (part 0, UV 텍스처 사용)
        bv, buv, bf = tx["Lamborghini_Aventador_Body"]
        if b_t == 0:
            v, n, f, uv = crease_normals(bv, bf, buv, angle_deg=38.0)
        else:
            sv, sf = decimate_part(bv, bf, b_t)
            tree = cKDTree(bv)
            _, nn = tree.query(sv)
            suv = buv[nn]
            v, n, f, uv = crease_normals(sv, sf, suv, angle_deg=44.0)
        chunks.append({"v": v, "n": n, "f": f, "uv": uv, "part": 0, "shade": 0.94})

        # 유리 + 전조등 렌즈 (part 1)
        gv, guv, gf = tx["Lamborghini_Aventador_Glass"]
        if g_t == 0 or len(gf) <= g_t:
            v, n, f, uv = crease_normals(gv, gf, guv, angle_deg=45.0)
        else:
            sv, sf = decimate_part(gv, gf, g_t)
            v, n, f, uv = crease_normals(sv, sf, None, angle_deg=50.0)
        chunks.append({"v": v, "n": n, "f": f, "uv": uv, "part": 1, "shade": 0.92})

        # 바퀴 4개 (part 2 — vertex 회전·조향 연동)
        for name, winfo in wheels.items():
            wv, wuv, wf = tx[name]
            if w_t == 0 or len(wf) <= w_t:
                v, n, f, uv = crease_normals(wv, wf, wuv, angle_deg=45.0)
            else:
                sv, sf = decimate_part(wv, wf, w_t)
                tree = cKDTree(wv)
                _, nn = tree.query(sv)
                suv = wuv[nn]
                v, n, f, uv = crease_normals(sv, sf, suv, angle_deg=50.0)
            chunks.append({"v": v, "n": n, "f": f, "uv": uv, "part": 2, "shade": 0.9, "wheel": winfo})

        packed = pack_lod(chunks, want_uv=True)
        print(f"  Aventador LOD {lv}: verts={len(packed['pos'])}, tris={len(packed['idx']) // 3}")
        lods.append(packed)

    return lods, wheels


# ── 포르쉐 911 카레라 4S ───────────────────────────────────

def scatter(v: np.ndarray, f: np.ndarray, gap: float, seed: int = 7):
    """면 위에 gap(m)만 한 사이로 고르게 뿌린 점: 자리, 그 점의 면, 면 안에서의 몫 셋"""
    rng = np.random.default_rng(seed)
    a, b, c = (v[f[:, k]] for k in range(3))
    of = np.repeat(np.arange(len(f)), np.maximum(1, np.ceil(np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2 / gap**2)).astype(int))
    u, w = rng.random((2, len(of)))
    over = u + w > 1
    u[over], w[over] = 1 - u[over], 1 - w[over]
    share = np.stack([1 - u - w, u, w], 1)
    return a[of] * share[:, :1] + b[of] * share[:, 1:2] + c[of] * share[:, 2:], of, share


def seen_faces(v: np.ndarray, f: np.ndarray, views: np.ndarray, pixel: float = 0.005, slack: float = 0.004):
    """views의 여러 눈에서 보이는 면과, 통째로 뒤집힌 판의 면, 판의 안쪽을 보는 면. 겉에 가려 안 보이는 속은 버린다."""
    p, of, _ = scatter(v, f, pixel * 0.8)
    p = p.astype(np.float32)
    hits, front = np.zeros(len(f), int), np.zeros(len(f))
    out = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    out /= np.maximum(1e-12, np.linalg.norm(out, axis=1, keepdims=True))
    for d in views:
        side = np.cross([0, 1, 0] if abs(d[1]) < 0.95 else [1, 0, 0], d)
        side = side / np.linalg.norm(side)
        x, y, z = p @ side.astype(np.float32), p @ np.cross(d, side).astype(np.float32), p @ d.astype(np.float32)
        i, j = ((x - x.min()) / pixel).astype(int), ((y - y.min()) / pixel).astype(int)
        cell = i * (j.max() + 1) + j
        near = np.full(cell.max() + 1, -np.inf, np.float32)
        np.maximum.at(near, cell, z)
        lit = np.unique(of[z >= near[cell] - slack])
        hits[lit] += 1
        front[lit] += out[lit] @ d
    # 보이는 면과 맞닿은 면까지 남긴다. 구멍이 숭숭 나면 줄지 않는다
    _, same = np.unique(np.round(v * 2e4).astype(np.int64), axis=0, return_inverse=True)
    lit = np.zeros(same.max() + 1, bool)
    lit[same[f[hits >= 3]]] = True
    # 면의 앞뒤는 이어진 판마다 하나로 본다: 판 전체가 바깥에 앞을 보이는가
    g = same[f]
    _, tag = connected_components(coo_matrix((np.ones(len(g) * 2), (np.r_[g[:, 0], g[:, 1]], np.r_[g[:, 1], g[:, 2]])), (same.max() + 1,) * 2), directed=False)
    face = np.bincount(tag[g[:, 0]], front * np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1), tag.max() + 1)
    wrong = face[tag[g[:, 0]]] < 0
    return lit[g].any(1), wrong, np.where(wrong, -front, front) < 0


def around_views(lowest: float, count: int = 56) -> np.ndarray:
    """위쪽 하늘에 고르게 놓인 눈들. lowest는 가장 낮은 눈의 높이(-1~1)"""
    k = np.arange(count) + 0.5
    y = 1 - (1 - lowest) * k / count
    t = k * math.pi * (3 - math.sqrt(5))
    r = np.sqrt(np.maximum(0, 1 - y * y))
    return np.stack([r * np.cos(t), y, r * np.sin(t)], 1)


def lend_normals(v: np.ndarray, f: np.ndarray, source: tuple[np.ndarray, np.ndarray, np.ndarray], gap: float = 0.005):
    """줄인 면의 꼭짓점마다 원본에서 가까운 자리들의 법선을 빌려 온다. 면이 거칠어도 비치는 빛은 원본의 곡선을 따른다."""
    sv, sn, sf = source
    at, of, share = scatter(sv, sf, gap)
    lent = np.einsum("ij,ijk->ik", share, sn[sf[of]])
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    long = np.linalg.norm(fn, axis=1)
    f, fn = f[long > 1e-12], fn[long > 1e-12] / long[long > 1e-12, None]
    corner, face = v[f].reshape(-1, 3), np.repeat(fn, 3, 0)
    middle = np.repeat(v[f].mean(1), 3, 0)
    dist, near = cKDTree(at).query(corner * 0.92 + middle * 0.08, k=20)  # 꼭짓점에서 면 쪽으로 조금 들어온 자리에서 찾아야 옆 면의 것을 빌리지 않는다
    turn = np.clip(np.einsum("ijk,ik->ij", lent[near], face), 0, 1)
    weight = np.where(turn > 0.5, turn**6, 0) / (dist + gap)
    n = np.einsum("ij,ijk->ik", weight, lent[near]) + face * 1e-6
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    # 한자리에 모인 꼭짓점은 법선이 비슷하면(35도 안) 하나로 합친다
    _, at = np.unique(np.round(corner * 1e5).astype(np.int64), axis=0, return_inverse=True)
    order = np.argsort(at, kind="stable")
    back, pos, norm = np.empty(len(at), int), [], []
    for group in np.split(order, np.flatnonzero(np.diff(at[order])) + 1):
        rest = list(group)
        while rest:
            near = [k for k in rest if n[k] @ n[rest[0]] > 0.82]
            back[near] = len(pos)
            pos.append(corner[near[0]])
            norm.append(n[near].sum(0))
            rest = [k for k in rest if k not in near]
    norm = np.array(norm)
    return np.array(pos), norm / np.linalg.norm(norm, axis=1, keepdims=True), back.reshape(-1, 3).astype(np.int32)


def shrink(v: np.ndarray, f: np.ndarray, goal: int, lv: int):
    """goal 개까지 줄인다. 조각난 테두리 때문에 덜 줄면 가까운 점을 붙여 가며(lv가 멀수록 넓게) 다시 줄인다."""
    v, f = decimate_part(*drop_crumbs(v, f, (0, 0.05, 0.16)[lv]), goal, weld_eps=2e-5)
    for eps in ((), (0.003, 0.006, 0.01), (0.006, 0.012, 0.02, 0.03))[lv]:
        if len(f) <= goal * 1.15:
            break
        v, f = decimate_part(*drop_crumbs(*weld(v, f, eps), 0.05 * lv), goal, weld_eps=2e-5)
    return v, f


def drop_crumbs(v: np.ndarray, f: np.ndarray, least: float):
    """따로 떨어진 조각 가운데 least(m)보다 작은 것을 버린다. 멀리서 보는 차에는 보이지 않고 줄지도 않는다."""
    w, g = weld(v, f, 2e-5)
    if not len(g):
        return w, g
    _, tag = connected_components(coo_matrix((np.ones(len(g) * 2), (np.r_[g[:, 0], g[:, 1]], np.r_[g[:, 1], g[:, 2]])), (len(w), len(w))), directed=False)
    lo, hi = np.full((tag.max() + 1, 3), 9.0), np.full((tag.max() + 1, 3), -9.0)
    np.minimum.at(lo, tag, w)
    np.maximum.at(hi, tag, w)
    return w, g[(np.linalg.norm(hi - lo, axis=1) >= least)[tag[g[:, 0]]]]


# 원본 재질마다의 부품 번호(tour-car.js 와 같다). 전조등과 안개등의 유리 덮개는 게임에서 비치지 않으므로 버려 속의 등이 보이게 한다
PORSCHE_PART = {"paint": 0, "window": 1, "lights": 6, "silver": 5, "logo": 5, "license": 9}
PORSCHE_SHADE = {0: 0.94, 4: 0.55, 5: 0.92, 6: 0.92, 7: 0.92, 8: 0.92, 1: 0.92, 9: 0.92, 12: 0.9}
# 부품마다 남길 삼각형 수: 가까이, 조금 멀리, 멀리
PORSCHE_TRIS = {0: (12500, 2300, 520), 1: (900, 260, 110), 4: (3000, 520, 90), 5: (2600, 260, 0), 6: (900, 150, 30), 7: (700, 150, 44), 8: (120, 24, 0), 9: (14, 14, 0), 12: (300, 0, 0)}
PORSCHE_WHEEL = {("rubber", 2): (420, 110, 36), ("plastic", 2): (420, 70, 0), ("silver", 3): (900, 150, 24)}


def build_porsche(glb_path: Path):
    j, data = load_glb(glb_path)
    wm = world_mats(j)

    items = []
    for ni, node in enumerate(j["nodes"]):
        if "mesh" not in node:
            continue
        m = j["meshes"][node["mesh"]]
        for p in m["primitives"]:
            mat = j["materials"][p["material"]]["name"]
            if mat in ("coat", "Material", "glass") or m["name"].startswith("Cube.002"):  # 겉칠 막, 바닥 판, 등의 유리 덮개, 차와 상관없는 상자
                continue
            turn = wm[ni][:3, :3]
            v = read_acc(j, data, p["attributes"]["POSITION"]) @ turn.T + wm[ni][:3, 3]
            n = read_acc(j, data, p["attributes"]["NORMAL"]) @ np.linalg.inv(turn)
            f = read_acc(j, data, p["indices"]).reshape(-1, 3).astype(np.int32)
            if np.linalg.det(turn) < 0:
                f = f[:, [0, 2, 1]]
            items.append([m["name"], mat, v, n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True)), f])

    every = np.vstack([it[2] for it in items])
    lo, hi = every.min(0), every.max(0)
    scale = 4.50 / (hi[2] - lo[2])  # 실차 길이 4.50m
    for it in items:
        it[2] = (it[2] - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * scale
    print(f"Porsche scaled: size={np.round((hi - lo) * scale, 3)}")

    # 앞바퀴는 원본에서 꺾여 있다. 곧은 뒷바퀴를 앞 축으로 옮겨 쓴다
    body, wheel, front, w_info = {}, {}, [], {}
    for name, mat, v, n, f in items:
        if name.startswith("Cylinder.00"):
            if mat == "Material.001":
                body.setdefault(12, []).append((v, n, f))
            elif name.startswith("Cylinder.001"):
                if mat == "rubber":
                    front.append(v)
            else:
                left = v[f].mean(1)[:, 0] > 0
                wheel[(mat, 2 if mat != "silver" else 3)] = (v, n, f[left])
            continue
        part = PORSCHE_PART.get(mat, 4) if mat != "tex_shiny" else 7 if v[:, 2].mean() < 0 else 8
        body.setdefault(part, []).append((v, n, f))
    tyre = wheel[("rubber", 2)]
    box = tyre[0][tyre[2].ravel()]
    wx, wz, wr = (box[:, 0].min() + box[:, 0].max()) / 2, (box[:, 2].min() + box[:, 2].max()) / 2, (box[:, 1].max() - box[:, 1].min()) / 2
    fz = np.vstack(front)[:, 2]
    fz = (fz.min() + fz.max()) / 2
    for sgn in (1, -1):
        w_info[("R", sgn)], w_info[("F", sgn)] = (sgn * wx, wz, wr), (sgn * (wx - 0.008), fz, wr)
    print("  Porsche wheels:", {k: tuple(round(float(x), 3) for x in w) for k, w in w_info.items()})

    def gather(pairs):
        at = np.cumsum([0] + [len(v) for v, _, _ in pairs])
        return np.vstack([v for v, _, _ in pairs]), np.vstack([n for _, n, _ in pairs]), np.vstack([f + a for a, (_, _, f) in zip(at, pairs)])

    # 겉에서 끝내 보이지 않는 속(칠한 판의 안쪽, 트렁크 속)을 버린다
    whole = {k: gather(p) for k, p in body.items()}
    keys = list(whole)
    at = np.cumsum([0] + [len(whole[k][0]) for k in keys])
    sight, wrong, inner = seen_faces(np.vstack([whole[k][0] for k in keys]), np.vstack([whole[k][2] + a for k, a in zip(keys, at)]), around_views(-0.12))
    cut = np.cumsum([0] + [len(whole[k][2]) for k in keys])
    for i, k in enumerate(keys):
        v, n, f = whole[k]
        keep, back = sight[cut[i]:cut[i + 1]] | (k in (9, 12)), wrong[cut[i]:cut[i + 1]]
        if k == 1:
            keep &= ~inner[cut[i]:cut[i + 1]]  # 유리는 바깥 면만 남긴다. 차 안에서는 뒷면이 그려지지 않아 유리 너머가 보인다
        print(f"  part {k}: {len(f)} -> {keep.sum()} seen, {(keep & back).sum()} turned")
        whole[k] = (np.vstack([v, v]), np.vstack([n, -n]), np.vstack([f[keep & ~back], f[keep & back][:, [0, 2, 1]] + len(v)]))
    joint = gather([wheel[k] for k in wheel])
    sight, _, _ = seen_faces(joint[0], joint[2], np.array([d for d in around_views(-1.0, 90) if d[0] > -0.35]), 0.0025, 0.003)
    cut = np.cumsum([0] + [len(wheel[k][2]) for k in wheel])
    for i, k in enumerate(wheel):
        v, n, f = wheel[k]
        wheel[k] = (v, n, f[sight[cut[i]:cut[i + 1]]])
        print(f"  wheel {k}: {len(f)} -> {len(wheel[k][2])} seen")

    lods = []
    for lv in range(3):
        chunks = []
        for part, (v0, n0, f0) in whole.items():
            v, f = shrink(v0, f0, PORSCHE_TRIS[part][lv], lv)
            if len(f):
                v, n, f = lend_normals(v, f, (v0, n0, f0))
                chunks.append({"v": v, "n": n, "f": f, "part": part, "shade": PORSCHE_SHADE[part]})
                if part in (0, 4) and lv < 2:  # 바퀴집의 안쪽은 바퀴 쪽에서도 보이므로 뒷면을 덧댄다
                    c = v[f].mean(1)
                    well = (np.abs(c[:, 0]) > 0.5) & np.any([np.hypot(c[:, 2] - w[1], c[:, 1] - w[2]) < 0.5 for w in w_info.values()], axis=0) & (c[:, 1] < 0.74)
                    if well.any():
                        used, back = np.unique(f[well][:, [0, 2, 1]], return_inverse=True)
                        chunks.append({"v": v[used], "n": -n[used], "f": back.reshape(-1, 3).astype(np.int32), "part": 4, "shade": 0.4})
        for (mat, part), (v0, n0, f0) in wheel.items():
            v, f = shrink(v0, f0, PORSCHE_WHEEL[(mat, part)][lv], lv)
            if not len(f):
                continue
            v, n, f = lend_normals(v, f, (v0, n0, f0), 0.003)
            for (axle, sgn), at_w in w_info.items():
                w, m = (v - [wx, 0, wz]) * [sgn * (0.9 if axle == "F" else 1), 1, 1] + [at_w[0], 0, at_w[1]], n * [sgn, 1, 1]
                chunks.append({"v": w, "n": m, "f": f if sgn > 0 else f[:, [0, 2, 1]], "part": part, "shade": 0.88 if part == 3 else 0.52, "wheel": at_w})
        packed = pack_lod(chunks, want_uv=False)
        print(f"  Porsche LOD {lv}: verts={len(packed['pos'])}, tris={len(packed['idx']) // 3}", {k: sum(len(c["f"]) for c in chunks if c["part"] == k) for k in sorted({c["part"] for c in chunks})})
        lods.append(packed)
    return lods, w_info


def write_bin(out_path: Path, cars: dict[str, list[dict]]):
    header: dict = {}
    blobs = bytearray()

    def put(arr: np.ndarray):
        raw = arr.tobytes()
        # 4바이트 정렬
        pad = (-len(blobs)) & 3
        if pad:
            blobs.extend(b"\x00" * pad)
        at = len(blobs)
        blobs.extend(raw)
        kind = {
            np.dtype("<i2"): "i2",
            np.dtype("i1"): "i1",
            np.dtype("u1"): "u1",
            np.dtype("<u2"): "u2",
        }[arr.dtype]
        return [at, int(arr.size), kind]

    for name, lods in cars.items():
        header[name] = []
        for lod in lods:
            header[name].append({k: put(v) for k, v in lod.items()})

    head_bytes = json.dumps(header, separators=(",", ":")).encode("utf-8")
    # 4바이트 정렬을 위해 헤더 뒤에 공백 패딩
    hpad = (-(4 + len(head_bytes))) & 3
    if hpad:
        head_bytes += b" " * hpad
    out_path.write_bytes(struct.pack("<I", len(head_bytes)) + head_bytes + bytes(blobs))
    print(f"Wrote {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


def main():
    if len(sys.argv) < 2:
        print("usage: python scripts/build_exotics.py <models_dir>")
        sys.exit(1)
    src = Path(sys.argv[1])
    av_lods, _ = build_aventador(src / "aventador" / "car.glb")
    po_lods, _ = build_porsche(src / "porsche" / "free_porsche_911_carrera_4s.glb")
    write_bin(OUT / "exotics.bin", {"aventador": av_lods, "porsche": po_lods})


if __name__ == "__main__":
    main()
