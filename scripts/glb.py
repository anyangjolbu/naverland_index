"""GLB(3D 모델 파일)를 읽어 온 세상 자리로 편 부품의 목록으로 돌려준다. Draco로 눌러 담은 것도 푼다(그때만 DracoPy가 든다). scripts/build_brands.py 가 쓴다."""
import json, struct, io
from pathlib import Path
import numpy as np
TYPE = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
NORMAL = {5120: 127.0, 5121: 255.0, 5122: 32767.0, 5123: 65535.0}
def qmat(q):
    x, y, z, w = q
    return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
class Glb:
    def __init__(s, path):
        raw = Path(path).read_bytes(); n = struct.unpack("<I", raw[12:16])[0]; s.j = json.loads(raw[20:20+n]); s.data = raw[28+n:]; s.cache = {}
    def view(s, i):
        if i in s.cache: return s.cache[i]
        v = s.j["bufferViews"][i]; r = (s.data[v.get("byteOffset", 0): v.get("byteOffset", 0) + v["byteLength"]], v.get("byteStride"))
        s.cache[i] = r; return r
    def acc(s, i):
        a = s.j["accessors"][i]; d, stride = s.view(a["bufferView"]); dt = np.dtype(TYPE[a["componentType"]]); k = WIDTH[a["type"]]; st = stride or dt.itemsize * k; o = a.get("byteOffset", 0); c = a["count"]
        b = np.frombuffer(d, "u1")[o:]; rows = np.lib.stride_tricks.as_strided(b, (c, dt.itemsize * k), (st, 1)); r = rows.copy().view(dt).reshape(c, k)
        if a.get("normalized"): r = np.maximum(r / NORMAL[a["componentType"]], -1)
        return r if k > 1 else r[:, 0]
    def worlds(s):
        N = s.j["nodes"]; par = [-1] * len(N)
        for i, n in enumerate(N):
            for c in n.get("children", []): par[c] = i
        out = [None] * len(N)
        def go(i):
            if out[i] is None:
                n = N[i]
                if "matrix" in n: m = np.array(n["matrix"], float).reshape(4, 4).T
                else: m = np.eye(4); m[:3, :3] = qmat(n.get("rotation", [0, 0, 0, 1])) * np.array(n.get("scale", [1, 1, 1]), float); m[:3, 3] = n.get("translation", [0, 0, 0])
                out[i] = m if par[i] < 0 else go(par[i]) @ m
            return out[i]
        for i in range(len(N)): go(i)
        s.par = par; return out
    def path(s, i):
        r = []
        while i >= 0: r.append(s.j["nodes"][i].get("name", "?")); i = s.par[i]
        return "/".join(r[::-1])
    def parts(s):
        import DracoPy
        W = s.worlds(); out = []
        for ni, node in enumerate(s.j["nodes"]):
            if "mesh" not in node: continue
            M = W[ni]; T = M[:3, :3]
            for p in s.j["meshes"][node["mesh"]]["primitives"]:
                if p.get("mode", 4) != 4: continue
                ex = p.get("extensions", {}).get("KHR_draco_mesh_compression"); A = p["attributes"]
                if ex:
                    bv = s.j["bufferViews"][ex["bufferView"]]; m = DracoPy.decode(s.data[bv.get("byteOffset", 0): bv.get("byteOffset", 0) + bv["byteLength"]]); v = np.asarray(m.points, float); f = np.asarray(m.faces).reshape(-1, 3)
                    def at(name):
                        if name not in ex["attributes"]: return None
                        a = m.get_attribute_by_unique_id(ex["attributes"][name]); return None if a is None else np.asarray(a["data"], float)
                    n, uv, co = at("NORMAL"), at("TEXCOORD_0"), at("COLOR_0"); v = at("POSITION") if at("POSITION") is not None else v
                else:
                    v = s.acc(A["POSITION"]).astype(float); f = s.acc(p["indices"]).reshape(-1, 3) if "indices" in p else np.arange(len(v)).reshape(-1, 3); n = s.acc(A["NORMAL"]).astype(float) if "NORMAL" in A else None; uv = s.acc(A["TEXCOORD_0"]).astype(float) if "TEXCOORD_0" in A else None; co = s.acc(A["COLOR_0"]).astype(float) if "COLOR_0" in A else None
                v = v @ T.T + M[:3, 3]
                if n is not None: n = n @ np.linalg.inv(T); n /= np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))
                f = f.astype(np.int64)
                if np.linalg.det(T) < 0: f = f[:, [0, 2, 1]]
                out.append(dict(node=ni, name=s.path(ni), mat=p.get("material", -1), v=v, n=n, uv=uv, color=co, f=f))
        return out
    def image(s, i):
        from PIL import Image
        im = s.j["images"][i]; d, _ = s.view(im["bufferView"]); return Image.open(io.BytesIO(d))
    def base(s, mi): # 재질의 바탕빛: 색과 그림
        m = s.j["materials"][mi] if mi >= 0 else {}; q = m.get("pbrMetallicRoughness", {}); sg = m.get("extensions", {}).get("KHR_materials_pbrSpecularGlossiness"); t = q.get("baseColorTexture"); c = q.get("baseColorFactor", [1, 1, 1, 1])
        if sg: t, c = sg.get("diffuseTexture"), sg.get("diffuseFactor", [1, 1, 1, 1])
        img = None
        if t:
            tx = s.j["textures"][t["index"]]; src = tx.get("source", tx.get("extensions", {}).get("EXT_texture_webp", {}).get("source")); img = src
        return m.get("name", "?"), c, img, q.get("metallicFactor", 1), q.get("roughnessFactor", 1), m.get("alphaMode", "OPAQUE"), m.get("emissiveFactor")
