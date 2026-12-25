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
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

# scratch pylibs 지원 (fast_simplification 이 별도 경로에 있을 때)
try:
    import fast_simplification
except ImportError:
    fast_simplification = None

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


def decimate_part(verts: np.ndarray, faces: np.ndarray, target_tris: int, weld_eps: float = 1.5e-4, keep_border: bool = True, max_weld: float = 0.008):
    """서브메시 단위 QEM 경량화: 경계(휠아치·유리·범퍼 테두리)를 먼저 보존하며 부드럽게 축소한다."""
    if len(faces) == 0:
        return np.zeros((0, 3), np.float64), np.zeros((0, 3), np.int32)
    v, f = weld(verts, faces, weld_eps)
    if len(f) <= target_tris or target_tris <= 0:
        return v, f.astype(np.int32)
    if fast_simplification is None:
        raise RuntimeError("fast_simplification 패키지가 필요합니다.")
    goal = max(4, int(target_tris))
    cur_v, cur_f = v.astype(np.float64), f.astype(np.int32)
    if keep_border:
        # 1단계: 열린 경계(휠아치, 창틀, 범퍼 끝선)를 100% 지키면서 내부 고밀도 면부터 축소
        nv, nf = fast_simplification.simplify(cur_v, cur_f, target_count=goal, agg=6.5, preserve_border=True)
        if len(nf) > 0:
            cur_v, cur_f = nv.astype(np.float64), nf.astype(np.int32)
        if max_weld <= 0.0002:
            # LOD 0 정밀 파츠는 경계(휠아치·범퍼)가 절대 무너지지 않도록 여기서 멈춘다
            return cur_v, cur_f
    # 2단계: 아직 목표보다 많이 크면 부드러운 agg로 추가 축소
    for agg in (5.0, 6.5, 8.0):
        if len(cur_f) <= int(goal * 1.15):
            break
        nv, nf = fast_simplification.simplify(cur_v, cur_f, target_count=goal, agg=agg, preserve_border=False)
        if len(nf) == 0:
            break
        cur_v, cur_f = nv.astype(np.float64), nf.astype(np.int32)
    # 3단계: LOD 1/2에서만 미세 부품 정리용 제한적 용접
    eps = max(weld_eps * 4, 0.002)
    while len(cur_f) > int(goal * 1.5) and eps <= max_weld:
        cur_v, cur_f = weld(cur_v, cur_f, eps)
        if len(cur_f) > goal:
            nv, nf = fast_simplification.simplify(cur_v, cur_f, target_count=goal, agg=7.5)
            if len(nf) > 0:
                cur_v, cur_f = nv.astype(np.float64), nf.astype(np.int32)
        eps *= 2.0
    return cur_v, cur_f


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
            sv, sf = decimate_part(bv, bf, b_t, keep_border=True, max_weld=0.015)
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
            sv, sf = decimate_part(gv, gf, g_t, keep_border=True, max_weld=0.015)
            v, n, f, uv = crease_normals(sv, sf, None, angle_deg=50.0)
        chunks.append({"v": v, "n": n, "f": f, "uv": uv, "part": 1, "shade": 0.92})

        # 바퀴 4개 (part 2 — vertex 회전·조향 연동)
        for name, winfo in wheels.items():
            wv, wuv, wf = tx[name]
            if w_t == 0 or len(wf) <= w_t:
                v, n, f, uv = crease_normals(wv, wf, wuv, angle_deg=45.0)
            else:
                sv, sf = decimate_part(wv, wf, w_t, keep_border=False, max_weld=0.02)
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

def build_porsche(glb_path: Path):
    j, data = load_glb(glb_path)
    wm = world_mats(j)

    # 모든 메시를 world 좌표로 추출 (coat, 바닥 Plane 제외)
    items = []
    for ni, node in enumerate(j["nodes"]):
        if "mesh" not in node:
            continue
        m = j["meshes"][node["mesh"]]
        mname = m.get("name", "")
        for p in m["primitives"]:
            mi = p.get("material")
            mname_mat = j["materials"][mi].get("name", "") if mi is not None else ""
            if mname_mat in ("coat", "Material"):
                continue
            V = read_acc(j, data, p["attributes"]["POSITION"])
            V = (V @ wm[ni][:3, :3].T) + wm[ni][:3, 3]
            F = read_acc(j, data, p["indices"]).reshape(-1, 3).astype(np.int32)
            # 행렬식이 음수이면 삼각형 뒤집기
            if np.linalg.det(wm[ni][:3, :3]) < 0:
                F = F[:, [0, 2, 1]]
            items.append({"mesh": mname, "mat": mname_mat, "v": V, "f": F})

    all_v = np.vstack([it["v"] for it in items])
    # 실차 길이 4.50m (원본 ~4.379m)
    scale = 4.50 / (all_v[:, 2].max() - all_v[:, 2].min())
    cx = float((all_v[:, 0].min() + all_v[:, 0].max()) * 0.5)
    cz = float((all_v[:, 2].min() + all_v[:, 2].max()) * 0.5)
    ymin = float(all_v[:, 1].min())

    for it in items:
        v = it["v"].copy()
        v[:, 0] = (v[:, 0] - cx) * scale
        v[:, 1] = (v[:, 1] - ymin) * scale
        v[:, 2] = (v[:, 2] - cz) * scale
        it["v"] = v

    all_tx = np.vstack([it["v"] for it in items])
    print(f"Porsche scaled: size={np.round(all_tx.max(0)-all_tx.min(0), 3)}")

    # 바퀴(Cylinder.000 = 직진 뒤바퀴, Cylinder.001 = 원본에서 약간 꺾인 앞바퀴)와 일반 파츠 분리
    # 앞바퀴는 회전 시 흔들림이 없도록 직진 상태의 뒤바퀴 메시를 앞축 중심(wz=+1.230)으로 옮겨 대칭 배치한다.
    rear_wheels: dict[tuple[int, int], list[tuple[np.ndarray, np.ndarray]]] = {}
    body_groups: dict[int, list[tuple[np.ndarray, np.ndarray]]] = {}
    rear_boxes: dict[int, list[np.ndarray]] = {}
    front_z_pts: list[np.ndarray] = []

    for it in items:
        mn, mat, v, f = it["mesh"], it["mat"], it["v"], it["f"]
        if mn.startswith("Cylinder.000") or mn.startswith("Cylinder.001"):
            is_front = mn.startswith("Cylinder.001")
            tri_cx = v[f].mean(axis=1)[:, 0]
            if is_front:
                if mat == "rubber":
                    front_z_pts.append(v[f.ravel()])
                elif mat == "Material.001":
                    # 앞 브레이크 캘리퍼는 정적 part 12로 유지 (조향 각도 살짝 펴서 앞바퀴 안쪽에 정렬)
                    body_groups.setdefault(12, []).append((v, f))
                continue
            for sgn in (1, -1):
                mask = tri_cx >= 0 if sgn > 0 else tri_cx < 0
                if not np.any(mask):
                    continue
                sub_f = f[mask]
                if mat in ("rubber", "plastic"):
                    if mat == "rubber":
                        rear_boxes.setdefault(sgn, []).append(v[sub_f.ravel()])
                    rear_wheels.setdefault((sgn, 2), []).append((v, sub_f))
                elif mat == "silver":
                    rear_wheels.setdefault((sgn, 3), []).append((v, sub_f))
                elif mat == "Material.001":
                    body_groups.setdefault(12, []).append((v, sub_f))
            continue

        # 차체 파츠 분류
        if mat == "paint":
            part = 0
        elif mat == "window":
            part = 1
        elif mat == "glass":
            part = 1
        elif mat == "lights":
            part = 6
        elif mat == "tex_shiny":
            part = 7 if v[:, 2].mean() < 0 else 8
        elif mat == "silver" or mat == "logo":
            part = 5
        elif mat == "license":
            part = 9
        else:
            part = 4
        body_groups.setdefault(part, []).append((v, f))

    # 뒤바퀴 정보로 앞·뒤 4바퀴 모두 직진 정렬 구성
    fz_all = np.vstack(front_z_pts)
    front_wz = float((fz_all[:, 2].min() + fz_all[:, 2].max()) * 0.5)
    wheel_groups: dict[tuple[str, int, int], list[tuple[np.ndarray, np.ndarray]]] = {}
    w_info: dict[tuple[str, int], tuple[float, float, float]] = {}
    for sgn in (1, -1):
        pts = np.vstack(rear_boxes[sgn])
        rwx = float((pts[:, 0].min() + pts[:, 0].max()) * 0.5)
        rwz = float((pts[:, 2].min() + pts[:, 2].max()) * 0.5)
        wr = float((pts[:, 1].max() - pts[:, 1].min()) * 0.5)
        fwx = sgn * (abs(rwx) - 0.008)
        w_info[("R", sgn)] = (rwx, rwz, wr)
        w_info[("F", sgn)] = (fwx, front_wz, wr)
        print(f"  Porsche wheel ('R', {sgn:+d}): wx={rwx:+.3f}, wz={rwz:+.3f}, wr={wr:.3f}")
        print(f"  Porsche wheel ('F', {sgn:+d}): wx={fwx:+.3f}, wz={front_wz:+.3f}, wr={wr:.3f}")
        for part in (2, 3):
            pairs = rear_wheels[(sgn, part)]
            wheel_groups[("R", sgn, part)] = pairs
            # 앞바퀴는 뒤바퀴를 앞축으로 이동 (폭만 0.90배로 살짝 좁힘)
            shifted = []
            for v, f in pairs:
                fv = v.copy()
                fv[:, 0] = (fv[:, 0] - rwx) * 0.90 + fwx
                fv[:, 2] = (fv[:, 2] - rwz) + front_wz
                shifted.append((fv, f))
            wheel_groups[("F", sgn, part)] = shifted

    def merge_vf(pairs):
        vs, fs = [], []
        off = 0
        for v, f in pairs:
            vs.append(v)
            fs.append(f + off)
            off += len(v)
        return np.vstack(vs), np.vstack(fs)

    # LOD별 목표 삼각형 수 (파츠별) — 서브메시별로 경계 보존(preserve_border)하며 비례 축소해 앞유리·뒷유리·휠아치·범퍼가 절대 무너지지 않게 한다
    budgets = [
        # LOD 0 (~17,500 tris, 원본 65만 tris 대비 37배 경량화 + 911 곡선·원형 휠 완벽 보존)
        {0: 9200, 1: 1600, 4: 1800, 5: 700, 6: 420, 7: 550, 8: 90, 9: 20, 12: 240, "w2": 420, "w3": 480},
        # LOD 1 (~4,800 tris)
        {0: 2400, 1: 420, 4: 500, 5: 180, 6: 120, 7: 160, 8: 24, 9: 16, 12: 0, "w2": 130, "w3": 130},
        # LOD 2 (~1,150 tris)
        {0: 540, 1: 140, 4: 120, 5: 0, 6: 40, 7: 48, 8: 0, 9: 0, 12: 0, "w2": 48, "w3": 36},
    ]

    lods = []
    for lv, bud in enumerate(budgets):
        chunks = []
        mw = (0.0001, 0.006, 0.03)[lv]  # LOD 0에서는 절대 파괴적 용접을 하지 않는다
        for part, pairs in body_groups.items():
            target = bud.get(part, 0)
            if target <= 0:
                continue
            # 각 서브메시의 원본 삼각형 비율대로 예산을 나누고(최소 하한 보장) 개별 축소
            weights = [max(1, len(f)) ** 0.75 for _, f in pairs]
            wsum = sum(weights)
            ang = 68.0 if part in (0, 1) else 42.0
            sh = 0.94 if part == 0 else 0.92 if part in (1, 5, 6, 7, 8, 9) else 0.55 if part == 4 else 0.9
            sub_vs, sub_fs = [], []
            off = 0
            for (sv0, sf0), wgt in zip(pairs, weights):
                sub_goal = max(min(len(sf0), 60 if lv == 0 else 20), int(round(target * (wgt / wsum))))
                sv, sf = decimate_part(
                    sv0, sf0, sub_goal,
                    weld_eps=1.5e-4 if part != 9 else 1e-5,
                    keep_border=(lv < 2),
                    max_weld=mw,
                )
                if len(sf) == 0:
                    continue
                sub_vs.append(sv)
                sub_fs.append(sf + off)
                off += len(sv)
            if not sub_fs:
                continue
            v_merged = np.vstack(sub_vs)
            f_merged = np.vstack(sub_fs)
            v, n, f, _ = crease_normals(v_merged, f_merged, None, angle_deg=ang)
            chunks.append({"v": v, "n": n, "f": f, "part": part, "shade": sh})

        for (axle, sgn, part), pairs in wheel_groups.items():
            target = bud[f"w{part}"]
            if target <= 0:
                continue
            # 타이어(rubber)와 안쪽 배럴(plastic)을 각기 경계 보존 축소해 휠 살 사이가 메워지지 않게 한다
            sub_vs, sub_fs = [], []
            off = 0
            for sv0, sf0 in pairs:
                sv, sf = decimate_part(
                    sv0, sf0, max(120 if lv == 0 else 24, target // max(1, len(pairs))),
                    weld_eps=2e-4,
                    keep_border=(lv == 0),
                    max_weld=(0.0005, 0.005, 0.025)[lv],
                )
                if len(sf) == 0:
                    continue
                sub_vs.append(sv)
                sub_fs.append(sf + off)
                off += len(sv)
            if not sub_fs:
                continue
            v, n, f, _ = crease_normals(np.vstack(sub_vs), np.vstack(sub_fs), None, angle_deg=55.0)
            chunks.append({"v": v, "n": n, "f": f, "part": part, "shade": 0.88 if part == 3 else 0.52, "wheel": w_info[(axle, sgn)]})

        packed = pack_lod(chunks, want_uv=False)
        print(f"  Porsche LOD {lv}: verts={len(packed['pos'])}, tris={len(packed['idx']) // 3}")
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
