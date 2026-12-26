"""구운 브랜드 차마다 크기, 바퀴 자리, 옆모습의 높이를 재어 web_mobile/assets/tour-brand-sizes.js 에 적는다. 차를 새로 구울 때마다 돌린다.

    python scripts/brand_sizes.py
"""
from __future__ import annotations

import json
import struct

import numpy as np
from brand_mesh import OUT, read


def measure(name):
    raw = (OUT / f"{name}.bin").read_bytes()
    wheels = json.loads(raw[4 : 4 + struct.unpack("<I", raw[:4])[0]])["wheels"]
    lod = read(name)[1][0]
    p, f = lod["pos"][:, :3] / 4000, lod["idx"]
    kit = lod["part"]
    body = p[f[np.isin(kit[f[:, 0], 0], (0, 1, 4, 11)) & (kit[f[:, 0], 1] == 0)]].reshape(-1, 3)
    paint = p[f[(kit[f[:, 0], 0] == 0)]].reshape(-1, 3)
    wide = 2 * np.quantile(np.abs(paint[paint[:, 1] < 0.82][:, 0]), 0.995)  # 옆거울은 빼고 잰다
    long, tall = max(body[:, 2].max(), -body[:, 2].min()) * 2, np.quantile(body[:, 1], 0.9995)
    zs, tri = np.linspace(long / 2 - 0.03, -long / 2 + 0.03, 60), p[f[kit[f[:, 0], 1] == 0]]
    top = []
    for z in zs:  # 한가운데 가까이의 단면에서 가장 높은 자리
        cut = (tri[:, :, 2].min(1) <= z) & (tri[:, :, 2].max(1) >= z) & (np.abs(tri[:, :, 0]).min(1) < 0.45)
        high = 0.0
        for t in tri[cut]:
            for a, b in ((0, 1), (1, 2), (2, 0)):
                if (t[a, 2] - z) * (t[b, 2] - z) < 0:
                    k = (z - t[a, 2]) / (t[b, 2] - t[a, 2])
                    if abs(t[a, 0] + (t[b, 0] - t[a, 0]) * k) < 0.45:
                        high = max(high, t[a, 1] + (t[b, 1] - t[a, 1]) * k)
        top.append(high)
    line = np.array(list(zip(zs, top)))
    keep, todo = {0, len(line) - 1}, [(0, len(line) - 1)]
    while todo and len(keep) < 12:  # 가장 크게 벗어난 자리부터 남긴다
        todo.sort(key=lambda s: -bend(line, *s)[0])
        a, b = todo.pop(0)
        off, at = bend(line, a, b)
        if off < 0.012:
            break
        keep.add(at)
        todo += [(a, at), (at, b)]
    return dict(size=[round(float(v), 3) for v in (long, wide, tall)], wheels=[[round(x, 3), round(z, 3), round(r, 3)] for x, z, r in wheels], tops=[[round(float(z), 2), round(float(y), 2)] for z, y in line[sorted(keep)]])


def bend(line, a, b):
    if b - a < 2:
        return 0.0, a
    k = (line[a + 1 : b, 0] - line[a, 0]) / (line[b, 0] - line[a, 0])
    off = np.abs(line[a, 1] + (line[b, 1] - line[a, 1]) * k - line[a + 1 : b, 1])
    return float(off.max()), a + 1 + int(off.argmax())


if __name__ == "__main__":
    out = {p.stem: measure(p.stem) for p in sorted(OUT.glob("*.bin"))}
    text = "// scripts/brand_sizes.py 가 구운 차에서 잰 것. 손으로 고치지 않는다.\n// size 길이, 폭, 높이(m), wheels 바퀴 넷 [왼쪽 자리, 앞뒤 자리, 반지름], tops 옆에서 본 윤곽 [앞뒤 자리, 높이]\nexport const SIZES = {\n"
    text += "".join(f"  {k}: {json.dumps(v)},\n" for k, v in out.items()) + "};\n"
    (OUT.parents[1] / "tour-brand-sizes.js").write_text(text, encoding="utf-8", newline="\n")
    print(text)
