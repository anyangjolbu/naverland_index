"""MakeHuman의 CC0 자료를 읽는다: 살갗의 결과 천의 주름을 build_hero.py 가 옮겨 쓴다."""
import gzip
import io
import re
import zipfile

import numpy as np
from PIL import Image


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
