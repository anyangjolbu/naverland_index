"""브랜드 차 한 대의 부품들을 게임에 넣을 모양으로 다듬는다: 가까이·조금 멀리·멀리에서 볼 세 가지로 줄이고, 그늘을 굽고, 작은 파일 하나로 묶는다.
scripts/build_brands.py(받은 모델)와 scripts/sculpt_cars.py(직접 빚은 차)가 함께 쓴다.

좌표계는 tour-car.js 와 같다: 앞 +z, 위 +y, 왼쪽(운전석) +x, 바닥 y=0.
부품(chunk)은 사전 하나다: v 자리, f 면, n 법선(없으면 모서리를 보고 짓는다), part 부품 번호, tone 빛깔(sRGB 0~1, 셋이나 꼭짓점마다), weight 무게(클수록 늦게 줄인다), shade 그늘에 곱하는 밝기.
부품 번호: 0 칠, 1 유리, 2 타이어, 3 휠, 4 플라스틱, 5 도금, 6 전조등, 7 미등, 8 방향지시등, 9 번호판(tone 의 앞 두 수가 자리), 11 둘째 빛깔의 칠, 12 캘리퍼
"""
from __future__ import annotations

import json
import struct
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from build_exotics import around_views, crease_normals, drop_crumbs, lend_normals, scatter, weld
from scipy import ndimage
from scipy.sparse import coo_matrix, identity
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

OUT = Path(__file__).resolve().parent.parent / "web_mobile" / "assets" / "tour" / "cars"
GOALS, WHEEL_GOAL = (9000, 1700, 540), 1150  # 몸(가까이, 조금 멀리, 멀리)과 가까이에서 본 바퀴 하나에 남길 삼각형 수


def chunk(v, f, part, tone=(0.5, 0.5, 0.5), n=None, weight=1.0, shade=1.0, far=2):
    """far: 이 부품을 남길 가장 먼 단계(0이면 가까이에서만 보인다)"""
    return dict(v=np.asarray(v, float), f=np.asarray(f, np.int64).reshape(-1, 3), n=n, part=part, tone=np.asarray(tone, float), weight=weight, shade=shade, far=far)


def simplify(v, f, goal, label=None, weight=None):
    """scripts/simplify.mjs 로 줄인다. 자리, 면, 면마다 옛 면의 번호를 돌려준다."""
    if len(f) <= goal:
        return v, f, np.arange(len(f))
    with tempfile.TemporaryDirectory() as room:
        a, b = Path(room) / "a.bin", Path(room) / "b.bin"
        extra = b"" if label is None else label.astype("<u4").tobytes() + weight.astype("<f4").tobytes()
        a.write_bytes(np.array([len(v), len(f), goal, label is not None], "<u4").tobytes() + v.astype("<f8").tobytes() + f.astype("<u4").tobytes() + extra)
        subprocess.run(["node", str(Path(__file__).with_name("simplify.mjs")), str(a), str(b)], check=True)
        raw = b.read_bytes()
    nv, nf = (int(k) for k in np.frombuffer(raw, "<u4", 2))
    at = 8 + nv * 24
    return np.frombuffer(raw, "<f8", nv * 3, 8).reshape(-1, 3).copy(), np.frombuffer(raw, "<u4", nf * 3, at).reshape(-1, 3).astype(np.int64), np.frombuffer(raw, "<u4", nf, at + nf * 12).astype(np.int64)


def with_normals(c):
    """법선이 없는 부품에 모서리를 보고 법선을 지어 준다."""
    if c["n"] is not None or not len(c["f"]):
        return c
    tone = c["tone"]
    v, n, f, _ = crease_normals(c["v"], c["f"], None, 34.0)
    if tone.ndim == 2:
        tone = tone[cKDTree(c["v"]).query(v)[1]]
    return {**c, "v": v, "n": n, "f": f, "tone": tone}


def reduce(chunks, goal, level, whole=False):
    """부품들을 한꺼번에 goal 개까지 줄인다. 모양이 덜 다치는 곳부터 줄므로 삼각형이 굽은 곳에 저절로 모인다."""
    use, vs, fs, tag, heavy, base = [c for c in chunks if c["far"] >= level and len(c["f"])], [], [], [], [], 0
    for i, c in enumerate(use):
        v, f = (c["v"], c["f"]) if whole else drop_crumbs(c["v"], c["f"], (0, 0.03, 0.12)[level])
        vs.append(v)
        fs.append(f + base)
        tag.append(np.full(len(f), i))
        heavy.append(np.full(len(f), c["weight"]))
        base += len(v)
    v, f, tag, heavy = np.vstack(vs), np.vstack(fs), np.concatenate(tag), np.concatenate(heavy)
    for eps in (2e-5,) if whole else ((2e-5, 0.0012, 0.0025), (2e-5, 0.003, 0.006), (2e-5, 0.006, 0.012, 0.02))[level]:  # 조각난 테두리 때문에 덜 줄면 가까운 점을 붙여 가며 다시 줄인다
        q = np.round(v / eps).astype(np.int64)
        _, first, back = np.unique(q, axis=0, return_index=True, return_inverse=True)
        g = back.reshape(-1)[f]
        good = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])
        v, f, tag, heavy = v[first], g[good], tag[good], heavy[good]
        v, f, kept = simplify(v, f, goal, tag, heavy)
        tag, heavy = tag[kept], heavy[kept]
        if len(f) <= goal * 1.1:
            break
    if len(f) > goal * 1.3:
        print("  덜 줄었다:", level, len(f), {(use[i]["part"], *np.round(np.atleast_2d(use[i]["tone"])[0], 2)): int((tag == i).sum()) for i in range(len(use)) if (tag == i).sum() > 300})
    out = []
    for i, c in enumerate(use):
        g = f[tag == i]
        if not len(g):
            continue
        used, g = np.unique(g, return_inverse=True)
        gap = 0.005 if level == 0 else 0.01
        if len(scatter(c["v"], c["f"], gap)[0]) < 24:  # 너무 작은 조각은 제 면의 법선을 쓴다
            bit = with_normals({**c, "v": v[used], "f": g.reshape(-1, 3), "n": None, "tone": c["tone"] if c["tone"].ndim == 1 else c["tone"].mean(0)})
            out.append(bit)
            continue
        w, n, g = lend_normals(v[used], g.reshape(-1, 3), (c["v"], c["n"], c["f"]), gap)
        tone = c["tone"] if c["tone"].ndim == 1 else c["tone"][cKDTree(c["v"]).query(w)[1]]
        out.append({**c, "v": w, "n": n, "f": g, "tone": tone})
    return out


def shadows(points, normals, blockers, count=72, pixel=0.02, slack=0.03):
    """자리마다 하늘이 얼마나 트였는가(0~1). blockers는 가리는 겉면에 뿌린 점들이다. 바닥에서 되비친 빛도 조금 친다."""
    views = around_views(-0.35, count)
    total, seen = np.zeros(len(points)), np.zeros(len(points))
    at = points + normals * 0.012
    for d in views:
        side = np.cross([0, 1, 0] if abs(d[1]) < 0.95 else [1, 0, 0], d)
        side = side / np.linalg.norm(side)
        up = np.cross(d, side)
        x, y, z = blockers @ side, blockers @ up, blockers @ d
        x0, y0 = x.min() - pixel, y.min() - pixel
        i, j = ((x - x0) / pixel).astype(int), ((y - y0) / pixel).astype(int)
        wide = j.max() + 2
        near = np.full((i.max() + 2) * wide, -np.inf)
        np.maximum.at(near, i * wide + j, z)
        p, q = np.clip(((at @ side - x0) / pixel).astype(int), 0, i.max() + 1), np.clip(((at @ up - y0) / pixel).astype(int), 0, wide - 1)
        w = np.maximum(0, normals @ d) * (1 if d[1] > 0 else 0.35)
        total += w
        seen += w * (at @ d >= near[p * wide + q] - slack)
    return np.where(total > 1e-6, seen / np.maximum(total, 1e-6), 0.4)


def disc_liner(wx, wz, wr, sgn, inner=0.42, gap=0.055):
    """바퀴집의 속: 바퀴를 감싸는 어두운 반원통"""
    r, t = wr + gap, np.linspace(-0.25, np.pi + 0.25, 13)
    ring = np.stack([np.zeros(13), wr + np.sin(t) * r, wz + np.cos(t) * r], 1)
    a, b = ring + [sgn * (wx - 0.005), 0, 0], ring + [sgn * inner, 0, 0]
    v = np.vstack([a, b, [[sgn * inner, wr, wz]]])
    f = [q for i in range(12) for q in ((i, 13 + i, i + 1), (i + 1, 13 + i, 14 + i))] + [(26, 14 + i, 13 + i) for i in range(12)]
    f = np.array(f)
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    mid = v[f].mean(1)
    wrong = np.einsum("ij,ij->i", n, np.array([sgn * wx, wr, wz]) - mid) < 0
    f[wrong] = f[wrong][:, [0, 2, 1]]
    return v, f


def plate_quad(z, y, face, high=0.11, wide=0.52, lean=0.0):
    """한국 번호판. face 1이면 앞, -1이면 뒤. lean은 위쪽이 차 안쪽으로 눕는 길이(m)"""
    w, h = wide / 2, high / 2
    v = np.array([[w, y - h, z], [-w, y - h, z], [-w, y + h, z - face * lean], [w, y + h, z - face * lean]])
    f = np.array([[0, 2, 1], [0, 3, 2]]) if face > 0 else np.array([[0, 1, 2], [0, 2, 3]])
    uv = np.array([[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], float)  # 앞에서 보면 차의 왼쪽(+x)이 오른쪽에 보인다
    if face < 0:
        uv[:, 0] = 1 - uv[:, 0]
    return chunk(v, f, 9, uv, n=np.tile([0, lean / high if lean else 0, face], (4, 1)) / np.hypot(1, lean / high), far=1, weight=50)


def tidy(f, label, area, least, rounds):
    """꼬리표가 들쭉날쭉한 금을 고르고, 넓이가 least(m²)보다 작은 섬을 둘레의 꼬리표에 넣는다. 멀리서 볼 모양에서 잔 조각이 삼각형을 다 쓰지 않게 한다."""
    m = len(f)
    edge = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    who = np.tile(np.arange(m), 3)
    order = np.lexsort((edge[:, 1], edge[:, 0]))
    same = (edge[order][1:] == edge[order][:-1]).all(1)
    a, b = who[order][:-1][same], who[order][1:][same]
    near = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), (m, m)).tocsr()
    kinds = label.max() + 1
    hot = lambda: coo_matrix((area, (np.arange(m), label)), (m, kinds)).tocsr()
    for _ in range(rounds):
        votes = hot() * 1.0
        for _ in range(3):
            votes = votes + near @ votes * 0.5
        label = np.asarray(votes.argmax(1)).reshape(-1)
    for _ in range(3):
        keep = label[a] == label[b]
        _, isle = connected_components(coo_matrix((np.ones(keep.sum()), (a[keep], b[keep])), (m, m)), directed=False)
        size = np.bincount(isle, area)
        tiny = size[isle] < least
        if not tiny.any():
            break
        out = tiny[a] ^ tiny[b]
        inner, outer = np.where(tiny[a], a, b)[out], np.where(tiny[a], b, a)[out]
        votes = coo_matrix((np.ones(len(inner)), (isle[inner], label[outer])), (isle.max() + 1, kinds)).tocsr()
        has = np.asarray(votes.sum(1)).reshape(-1) > 0
        best = np.asarray(votes.argmax(1)).reshape(-1)
        label = np.where(tiny & has[isle], best[isle], label)
    return label


def open_to(free, way):
    """칸마다 way 쪽으로 곧게 나가면 막히지 않고 밖에 닿는지"""
    axis = next(k for k in range(3) if way[k])
    out, rest = np.zeros_like(free), [k for k in range(3) if k != axis]
    a, b = np.moveaxis(free, axis, 0), np.moveaxis(out, axis, 0)
    last = np.ones(a.shape[1:], bool)
    for i in range(len(a))[:: -way[axis]]:
        for k, r in enumerate(rest):
            if way[r]:
                last = np.roll(last, -way[r], k)
                edge = [slice(None)] * 2
                edge[k] = -1 if way[r] > 0 else 0
                last[tuple(edge)] = True
        last = a[i] & last
        b[i] = last
    return out


def wrap(chunks, step, shut=3, level=0):
    """조각조각 나뉘거나 구멍 난 모델에 이음매 없는 껍데기를 새로 씌운다. 줄여도 찢어지지 않으므로 멀리서 볼 모양과, 원본이 너무 잘게 나뉜 차에 쓴다.
    shut칸보다 좁은 틈은 메운다. 껍데기의 면마다 가장 가까운 원본의 부품과 빛깔을 물려받는다."""
    pts, norms, owner = [], [], []
    for i, c in enumerate(chunks):
        p, of, share = scatter(c["v"], c["f"], step * 0.55)
        pts.append(p)
        norms.append(np.einsum("ij,ijk->ik", share, c["n"][c["f"][of]]))
        owner.append(np.full(len(p), i))
    pts, norms, owner = np.vstack(pts), np.vstack(norms), np.concatenate(owner)
    pad = shut + 3
    low = pts.min(0) - pad * step
    shape = np.ceil((pts.max(0) - low) / step).astype(int) + pad + 1
    full = np.zeros(shape, bool)
    full[tuple(((pts - low) / step).astype(int).T)] = True
    ball = ndimage.generate_binary_structure(3, 1)
    thick = ndimage.binary_dilation(full, ball, shut)
    outside = np.zeros(shape, bool)
    for way in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, 0, -1), (1, 1, 0), (-1, 1, 0), (0, 1, 1), (0, 1, -1), (1, 0, 1), (1, 0, -1), (-1, 0, 1), (-1, 0, -1), (1, 1, 1), (-1, 1, 1), (1, 1, -1), (-1, 1, -1)):
        outside |= open_to(~thick, way)  # 밖에서 곧게 들여다보이는 칸만 바깥이다. 틈으로 새어 들어간 차 안은 꽉 찬 것으로 친다
    solid = ~ndimage.binary_dilation(outside, ball, shut)
    v, f = nets(ndimage.gaussian_filter(0.5 - solid.astype(np.float32), 0.8), low + step / 2, step)
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, f[:, k], face)
    n /= np.maximum(1e-12, np.linalg.norm(n, axis=1, keepdims=True))
    tree = cKDTree(pts)
    pair = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    web = coo_matrix((np.ones(len(pair) * 2), (np.r_[pair[:, 0], pair[:, 1]], np.r_[pair[:, 1], pair[:, 0]])), (len(v), len(v))).tocsr() + 4 * identity(len(v), format="csr")
    for _ in range(2):  # 원본의 겉면에 바짝 붙인다
        d, near = tree.query(v + n * step * 0.5, k=6)
        w = np.maximum(0, np.einsum("ijk,ik->ij", norms[near], n)) ** 2 / (d + step * 0.2) * (d < step * 2.6)
        total = w.sum(1)
        ok = total > 1e-6
        off = np.einsum("ij,ijk->ik", w, pts[near] - v[:, None]) / np.maximum(total, 1e-6)[:, None]
        push, sure = np.where(ok, np.einsum("ij,ij->i", off, n), 0), ok.astype(float)
        for _ in range(2):  # 이웃과 뜻을 모아 잔물결을 없앤다
            push, sure = web @ push, web @ sure
        v = v + n * np.where(ok, push / np.maximum(sure, 1e-6), 0)[:, None]
    # 법선은 원본에서 빌린다. 칸에서 뜬 겉면의 법선은 잔물결이 남아 비친 하늘이 녹은 것처럼 울퉁불퉁해진다
    d, near = tree.query(v, k=10)
    w = np.maximum(0, np.einsum("ijk,ik->ij", norms[near], n) - 0.35) / (d + step * 0.3)
    lent = np.einsum("ij,ijk->ik", w, norms[near]) + n * 0.02 / step
    for _ in range(2):
        lent = web @ (lent / np.maximum(1e-12, np.linalg.norm(lent, axis=1, keepdims=True)))
    n = lent / np.maximum(1e-12, np.linalg.norm(lent, axis=1, keepdims=True))
    mid = v[f].mean(1)
    fn = face / np.maximum(1e-12, np.linalg.norm(face, axis=1, keepdims=True))
    _, near = tree.query(mid + fn * step * 0.6, k=5)
    votes = np.stack([(owner[near] == i).sum(1) for i in range(len(chunks))], 1).astype(float)
    ring = coo_matrix((np.ones(len(f) * 3), (np.repeat(np.arange(len(f)), 3), f.ravel())), (len(f), len(v))).tocsr()
    for _ in range(2):  # 이웃 면과 뜻을 모아 들쭉날쭉한 금을 고른다
        votes = votes + 0.5 * (ring @ (ring.T @ votes)) / 6
    label = tidy(f, votes.argmax(1), np.linalg.norm(face, axis=1) / 2, (0.0003, 0.003, 0.02)[level], (0, 2, 6)[level])
    keep = ~((fn[:, 1] < -0.6) & (mid[:, 1] < 0.32))  # 바닥 밑은 보이지 않는다
    out = []
    for i, c in enumerate(chunks):
        g = f[keep & (label == i)]
        if not len(g):
            continue
        used, g = np.unique(g, return_inverse=True)
        out.append({**c, "v": v[used], "n": n[used], "f": g.reshape(-1, 3), "tone": c["tone"] if c["tone"].ndim == 1 else c["tone"][cKDTree(c["v"]).query(v[used])[1]]})
    return out


def nets(F, low, step):
    """F = 0 인 겉면을 네모로 뜬다. 음수가 안이다."""
    total, count, faces = np.zeros([k - 1 for k in F.shape] + [3], np.float32), np.zeros([k - 1 for k in F.shape], np.int8), []
    for ax in range(3):
        a, b = np.moveaxis(F, ax, 0)[:-1], np.moveaxis(F, ax, 0)[1:]
        i, j, k = np.nonzero(np.moveaxis((a < 0) != (b < 0), 0, ax))
        fa, fb = np.moveaxis(a, 0, ax)[i, j, k], np.moveaxis(b, 0, ax)[i, j, k]
        at = np.stack([i, j, k], 1).astype(np.float32)
        at[:, ax] += fa / (fa - fb)
        u, v = [(1, 2), (2, 0), (0, 1)][ax]
        ring = []
        for du, dv in ((0, 0), (-1, 0), (-1, -1), (0, -1)):
            c = np.stack([i, j, k], 1)
            c[:, u] += du
            c[:, v] += dv
            ring.append(c)
        fits = [(c >= 0).all(1) & (c < np.array(count.shape)).all(1) for c in ring]
        for c, good in zip(ring, fits):
            np.add.at(total, tuple(c[good].T), at[good])
            np.add.at(count, tuple(c[good].T), 1)
        ok = np.all(fits, 0)
        ids = np.stack([np.ravel_multi_index(c[ok].T, count.shape) for c in ring], 1)
        ids[fb[ok] < 0] = ids[fb[ok] < 0][:, ::-1]
        faces.append(ids)
    used, quad = np.unique(np.vstack(faces), return_inverse=True)
    quad = quad.reshape(-1, 4)
    v = total.reshape(-1, 3)[used] / count.reshape(-1)[used][:, None] * step + np.asarray(low)
    return v.astype(float), np.vstack([quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]])


def plain_wheel(look, level):
    """멀리서 볼 바퀴: 매끈한 통에 살의 빛깔만 칠한다. look: rim 휠의 반지름(타이어가 1), wide 폭(m), count 살의 수, tone 살의 빛깔, gap 살 사이의 빛깔"""
    rim, h, count, tone, gap = look.get("rim", 0.72), look.get("wide", 0.235) / 2, look.get("count", 5), np.array(look.get("tone", (0.72, 0.73, 0.75))), np.array(look.get("gap", (0.1, 0.1, 0.11)))
    n = count * 4 if level == 1 else 10
    while n < 14 and level == 1:
        n *= 2
    t = np.arange(n) / n * 2 * np.pi
    ring = lambda x, r: np.stack([np.full(n, x), np.cos(t) * r, np.sin(t) * r], 1)
    band = lambda a, b: [q for j in range(n) for q in ((a + j, a + (j + 1) % n, b + j), (a + (j + 1) % n, b + (j + 1) % n, b + j))]
    rings = [ring(h - 0.01, rim), ring(h, 0.9), ring(h - 0.03, 1.0), ring(-h, 1.0)] if level == 1 else [ring(h, rim), ring(h - 0.02, 1.0), ring(-h, 1.0)]
    f = [q for k in range(len(rings) - 1) for q in band(k * n, (k + 1) * n)]
    out = [chunk(np.vstack(rings), f, 2, (0.045, 0.045, 0.05))]
    v, f = np.vstack([ring(h - 0.012, rim), [[h - 0.03, 0, 0]]]), [(n, (j + 1) % n, j) for j in range(n)]
    if level == 1:  # 한 살마다 네 쪽: 밝은 두 쪽이 살, 어두운 두 쪽이 틈
        w, g, color = [], [], []
        per = n // count
        for j in range(n):
            lit = j % per < per / 2
            w += [v[j] * [1, 0.98, 0.98], v[(j + 1) % n] * [1, 0.98, 0.98], [h - 0.03, *(v[j, 1:] * 0.12)], [h - 0.03, *(v[(j + 1) % n, 1:] * 0.12)]]
            g += [(4 * j, 4 * j + 2, 4 * j + 1), (4 * j + 1, 4 * j + 2, 4 * j + 3)]
            color += [tone if lit else gap] * 4
        out.append(chunk(w, g, 3, color))
        out.append(chunk(np.vstack([ring(h - 0.028, 0.16), [[h - 0.028, 0, 0]]]), f, 3, tone * 0.8))
        out.append(chunk(np.vstack([ring(h - 0.008, rim), ring(h - 0.008, rim * 0.93)]), [(a, c, b) for a, b, c in band(0, n)], 3, tone))
    else:
        out.append(chunk(v, f, 3, tone * 0.62 + gap * 0.38))
    for c in out:  # 바깥(+x)이나 바퀴 둘레 쪽을 보게 세운다
        a, b, d = (c["v"][c["f"][:, k]] for k in range(3))
        n3, mid = np.cross(b - a, d - a), (a + b + d) / 3
        wrong = np.einsum("ij,ij->i", n3, mid * [0, 1, 1] + [0.6, 0, 0]) < 0
        c["f"][wrong] = c["f"][wrong][:, [0, 2, 1]]
    return [with_normals(c) for c in out]


def merge(chunks):
    """생김새가 같은 부품을 하나로 모은다. 나뉜 채로 두면 그 사이의 금을 지키느라 줄지 않는다."""
    groups = {}
    for i, c in enumerate(chunks):
        groups.setdefault((c["part"], c["weight"], c["shade"], c["far"], *np.round(c["tone"], 3)) if c["tone"].ndim == 1 else i, []).append(c)
    out = []
    for g in groups.values():
        cut = np.cumsum([0] + [len(c["v"]) for c in g])
        out.append({**g[0], "v": np.vstack([c["v"] for c in g]), "n": np.vstack([c["n"] for c in g]), "f": np.vstack([c["f"] + a for c, a in zip(g, cut)])})
    return out


def outward(c, solid):
    """차 속을 보고 있는 면을 밖으로 돌려세운다. 원본이 같은 자리에 안팎 두 장을 겹쳐 둔 판에서 안쪽 것이 남았을 때 생긴다."""
    v, f, n = c["v"], c["f"], c["n"]
    face = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    mid = v[f].mean(1)
    turn = (shadows(mid, face, solid) < 0.12) & (shadows(mid, -face, solid) > 0.3)
    if not turn.any():
        return c
    tone = c["tone"] if c["tone"].ndim == 1 else np.vstack([c["tone"]] * 2)
    return {**c, "v": np.vstack([v, v]), "n": np.vstack([n, -n]), "f": np.vstack([f[~turn], f[turn][:, [0, 2, 1]] + len(v)]), "tone": tone}


def shade_of(c, solid):
    """점마다의 그늘. 점이 문틈 같은 어두운 금에 놓이면 거기 매달린 넓은 면까지 어두워지므로, 면 안쪽으로 몇 cm 들어간 자리에서 재어 넓이대로 섞는다."""
    v, f = c["v"], c["f"]
    corner, mid = f.reshape(-1), np.repeat(v[f].mean(1), 3, 0)
    way = mid - v[corner]
    far = np.linalg.norm(way, axis=1, keepdims=True)
    got = shadows(v[corner] + way * np.minimum(0.5, 0.035 / np.maximum(far, 1e-9)), c["n"][corner], solid)
    heavy = np.repeat(np.linalg.norm(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]), axis=1), 3) + 1e-9
    return np.bincount(corner, got * heavy, len(v)) / np.maximum(np.bincount(corner, heavy, len(v)), 1e-12)


def finish(name, body, wheel, spots, goals=GOALS, wheel_goal=WHEEL_GOAL, liner=True, look=None, shell=(None, None, None)):
    """look: 멀리서 볼 바퀴의 생김새(plain_wheel). shell: 단계마다 껍데기를 새로 씌울 칸의 크기(m). None이면 원본을 바로 줄인다.
    body: 부품들. wheel: 왼쪽 바퀴 하나의 부품들(바퀴 한가운데가 원점, 바깥이 +x). spots: 바퀴 넷 [왼쪽 x, z, 반지름, 두께 배율]을 앞 왼쪽, 앞 오른쪽, 뒤 왼쪽, 뒤 오른쪽 차례로. 파일을 쓰고 세 단계를 돌려준다."""
    body, wheel = [with_normals(c) for c in body], [with_normals(c) for c in wheel]
    if liner:
        for x, z, r, _ in spots:
            v, f = disc_liner(abs(x), z, r, np.sign(x), gap=0.055 if liner is True else liner)
            body.append(with_normals(chunk(v, f, 4, (0.035, 0.035, 0.04), far=1, weight=0.3, shade=0.5)))
    body, wheel = merge(body), merge(wheel)
    placed = lambda c, x, r, wide: (c["v"] * [np.sign(x) * wide, r, r], c["n"] * [np.sign(x), 1, 1], c["f"] if x > 0 else c["f"][:, [0, 2, 1]])
    solid = [scatter(c["v"], c["f"], 0.012)[0] for c in body if c["part"] != 9]
    for x, z, r, wide in spots:
        solid += [scatter(placed(c, x, r, wide)[0] + [x, r, z], c["f"], 0.02)[0] for c in wheel]
    solid = np.vstack(solid)
    body = [outward(c, solid) if c["part"] not in (1, 9) else c for c in body]
    levels = []
    for level in range(3):
        crisp = lambda c: c["part"] == 9 or (level == 0 and c["part"] in (5, 6, 7, 8) and c["weight"] >= 2)  # 가까이에서 볼 등과 도금은 껍데기로 뭉개지 않고 원본 그대로 얹는다
        flat = [c for c in body if crisp(c)]
        use = wrap([c for c in body if not crisp(c) and c["far"] >= level], shell[level], shut=4 if level == 2 else 3, level=level) + flat if shell[level] else body
        parts = reduce(use, goals[level], level, bool(shell[level]))
        for c in parts:
            c["ao"], c["wheel"] = np.ones(len(c["v"])) if c["part"] == 9 else shade_of(c, solid), 0
        rolled = reduce(wheel, wheel_goal, 0) if level == 0 else plain_wheel(look or {}, level)
        for k, (x, z, r, wide) in enumerate(spots):
            for c in rolled:
                v, n, f = placed(c, x, r, wide)
                depth = np.clip((np.abs(v[:, 0]) - np.abs(v[:, 0]).max() + 0.12) / 0.12, 0, 1)  # 휠의 깊은 안쪽일수록 어둡다. 바퀴는 돌므로 자리에 따른 그늘은 굽지 않는다
                parts.append({**c, "v": v + [x, r, z], "n": n, "f": f, "ao": 0.35 + 0.65 * depth, "wheel": k + 1})
        levels.append(pack(parts))
    write(name, levels, spots)
    return levels


def pack(parts):
    pos, norm, part, tone, idx, at = [], [], [], [], [], 0
    for c in parts:
        m = len(c["v"])
        pos.append(np.column_stack([np.round(c["v"] * 4000), np.zeros(m)]))
        norm.append(np.column_stack([np.round(c["n"] * 127), np.zeros(m)]))
        part.append(np.column_stack([np.full(m, c["part"]), np.full(m, c["wheel"]), np.zeros(m), np.zeros(m)]))
        shade = np.clip((0.22 + 0.78 * c["ao"]) * c["shade"], 0, 1)
        tone.append(np.column_stack([np.broadcast_to(np.clip(c["tone"], 0, 1), (m, 3)), shade]) * 255)
        idx.append(c["f"] + at)
        at += m
    assert at < 65536
    return dict(pos=np.vstack(pos).clip(-32767, 32767).astype("<i2"), norm=np.vstack(norm).clip(-127, 127).astype("i1"), part=np.vstack(part).astype("u1"), tone=np.round(np.vstack(tone)).astype("u1"), idx=np.vstack(idx).reshape(-1).astype("<u2"))


def write(name, levels, spots):
    """머리(JSON) 뒤에 배열을 이어 적는다. tour-brand.js 의 openBrand 가 읽는다."""
    head, blob = {"wheels": [[round(x, 4), round(z, 4), round(r, 4)] for x, z, r, _ in spots], "lods": []}, bytearray()
    for level in levels:
        row = {}
        for k, a in level.items():
            blob += b"\0" * (-len(blob) & 3)
            row[k] = [len(blob), int(a.size)]
            blob += a.tobytes()
        head["lods"].append(row)
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-(4 + len(text)) & 3)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.bin").write_bytes(struct.pack("<I", len(text)) + text + bytes(blob))
    print(f"{name}: " + ", ".join(f"점 {len(a['pos'])} 면 {len(a['idx']) // 3}" for a in levels) + f", {(OUT / f'{name}.bin').stat().st_size / 1024:.0f} KB")


def read(name):
    """구운 파일을 도로 편다(눈으로 살필 때)."""
    raw = (OUT / f"{name}.bin").read_bytes()
    n = struct.unpack("<I", raw[:4])[0]
    head, base = json.loads(raw[4 : 4 + n]), 4 + n
    kind, wide = dict(pos="<i2", norm="i1", part="u1", tone="u1", idx="<u2"), dict(pos=4, norm=4, part=4, tone=4, idx=3)
    return head, [{k: np.frombuffer(raw, kind[k], m, base + at).reshape(-1, wide[k]) for k, (at, m) in row.items()} for row in head["lods"]]
