"""3D 임장에 쓰는 사진 재료를 내려받아 web_mobile/assets/tour/ 아래의 그림 두 장으로 묶는다.

    python scripts/build_matter.py <작업 폴더>

Pillow와 numpy가 필요하다. 재료는 모두 CC0(공유 저작물)이다: 바닥과 벽은 ambientCG(https://ambientcg.com),
하늘은 Poly Haven(https://polyhaven.com). 이미 받은 재료는 작업 폴더에서 다시 쓴다.

    matter.webp  위쪽은 색, 아래쪽은 같은 차례의 높이. 칸 하나가 512픽셀이고 이어 붙여도 티가 안 난다
    clouds.webp  지평선부터 머리 위까지의 구름. 빨강은 구름의 짙기, 초록은 밝기

차례를 바꾸면 tour-matter.js의 MATTER도 같이 고친다.
"""
import io
import json
import math
import sys
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

AGENT = {"User-Agent": "tour-texture-fetch/1.0 (one-time download of public domain textures)"}
OUT = Path(__file__).resolve().parent.parent / "web_mobile" / "assets" / "tour"
CELL = 512
COLUMNS = 4

# 재료 이름, 잘라 쓰는 몫(가로, 세로), 틈새를 어둡게 하는 정도
MATTER = [
    ("Asphalt025C", 1, 1, 0.6),
    ("Grass004", 1, 1, 0.7),
    ("PavingStones099", 1, 1, 0.8),
    ("PavingStones126A", 0.5, 0.5, 0.9),
    ("Bricks074", 1, 1, 0.8),
    ("Bricks051", 1, 1, 0.8),
    ("Concrete034", 1, 1, 0.7),
    ("Plaster001", 1, 1, 0.6),
    ("Ground103", 1, 1, 0.8),
    ("Bark012", 1, 1, 0.9),
    ("Bark014", 1, 1, 0.9),
    ("PavingStones109", 1, 1, 0.8),
]
SKY = "kloofendal_48d_partly_cloudy_puresky"


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=180).read()


def material(root, name):
    """ambientCG 재료 하나를 새 폴더에 푼다."""
    folder = root / name
    if not folder.exists() or not any(folder.iterdir()):
        pack = zipfile.ZipFile(io.BytesIO(fetch(f"https://ambientcg.com/get?file={name}_1K-JPG.zip")))
        folder.mkdir(parents=True, exist_ok=True)
        for item in pack.infolist():
            base = Path(item.filename).name
            if base.lower().endswith((".jpg", ".png")) and item.file_size < 40_000_000:
                (folder / base).write_bytes(pack.read(item))
    return folder


def picture(folder, kind, mode):
    found = sorted(folder.glob(f"*_{kind}.*"))
    return Image.open(found[0]).convert(mode) if found else None


def tile(root, name, wide, high, deep):
    folder = material(root, name)
    color = picture(folder, "Color", "RGB")
    size = color.size
    box = (0, 0, round(size[0] * wide), round(size[1] * high))
    if size[0] == 2 * size[1]:  # 가로로 긴 재료는 위아래로 두 번 이어 정사각형으로 쓴다
        twice = lambda im: twin(im)
        size, box = (size[0], size[0]), (0, 0, size[0], size[0])
    else:
        twice = lambda im: im
    shrink = lambda im: twice(im).crop(box).resize((CELL, CELL), Image.LANCZOS)
    rgb = np.asarray(shrink(color), np.float32) / 255
    gap = picture(folder, "AmbientOcclusion", "L")
    if gap is not None:
        shade = np.asarray(shrink(gap), np.float32)[..., None] / 255
        rgb = rgb * (1 - deep * 0.6 * (1 - shade / max(np.percentile(shade, 90), 0.01)).clip(0, 1))
    height = np.asarray(shrink(picture(folder, "Displacement", "L")), np.float32)
    low, top = np.percentile(height, [0.5, 99.5])
    height = ((height - low) / max(top - low, 1)).clip(0, 1)
    return Image.fromarray((rgb.clip(0, 1) * 255).round().astype(np.uint8)), Image.fromarray((height * 255).round().astype(np.uint8))


def twin(im):
    out = Image.new(im.mode, (im.width, im.height * 2))
    out.paste(im, (0, 0))
    out.paste(im, (0, im.height))
    return out


def pack_matter(root):
    with ThreadPoolExecutor(2) as pool:
        tiles = list(pool.map(lambda m: tile(root, *m), MATTER))
    rows = math.ceil(len(tiles) / COLUMNS)
    sheet = Image.new("RGB", (CELL * COLUMNS, CELL * rows * 2))
    for i, (color, height) in enumerate(tiles):
        at = (i % COLUMNS * CELL, i // COLUMNS * CELL)
        sheet.paste(color, at)
        sheet.paste(height.convert("RGB"), (at[0], at[1] + rows * CELL))
    return sheet


def read_hdr(raw):
    """Radiance .hdr 파일을 (높이, 폭, 3) 실수 배열로 읽는다."""
    head, _, rest = raw.partition(b"\n\n")
    size, _, body = rest.partition(b"\n")
    _, high, _, wide = size.split()
    high, wide = int(high), int(wide)
    data, at, out = np.frombuffer(body, np.uint8), 0, np.zeros((high, wide, 4), np.uint8)
    for y in range(high):
        if tuple(data[at:at + 2]) != (2, 2):
            raise ValueError("줄마다 줄여 쓴 HDR만 읽는다")
        at += 4
        for k in range(4):
            x = 0
            while x < wide:
                n = int(data[at])
                if n > 128:
                    out[y, x:x + n - 128, k] = data[at + 1]
                    x += n - 128
                    at += 2
                else:
                    out[y, x:x + n, k] = data[at + 1:at + 1 + n]
                    x += n
                    at += 1 + n
    scale = np.ldexp(1.0, out[..., 3].astype(np.int32) - 136)
    return out[..., :3].astype(np.float32) * scale[..., None].astype(np.float32)


def pack_clouds(root):
    file = root / f"{SKY}.hdr"
    if not file.exists():
        files = json.loads(fetch(f"https://api.polyhaven.com/files/{SKY}"))
        file.write_bytes(fetch(files["hdri"]["4k"]["hdr"]["url"]))
    sky = read_hdr(file.read_bytes())
    sky = sky[: sky.shape[0] // 2][::-1]  # 0번 줄이 지평선, 마지막 줄이 머리 위
    light = sky @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    sun = np.unravel_index(np.argmax(light), light.shape)
    # 맑은 하늘은 파랑이 빨강보다 훨씬 세고 구름은 셋이 비슷하다. 같은 높이의 맑은 하늘과 견줘 구름의 짙기를 잰다
    ratio = sky[..., 0] / np.maximum(sky[..., 2], 1e-6)
    clear = np.percentile(ratio, 12, axis=1, keepdims=True)
    thick = ((ratio - clear * 1.06) / np.maximum(0.93 - clear * 1.06, 0.05)).clip(0, 1) ** 0.85
    bright = light / np.percentile(light[thick > 0.6], 92)
    print("sun", sun, "of", light.shape, "clouds cover", round(float((thick > 0.4).mean()), 2))
    # 해가 가운데에 오게 돌린다. 해 둘레의 눈부신 자리는 구름으로 치지 않는다
    roll = light.shape[1] // 2 - sun[1]
    thick, bright = np.roll(thick, roll, 1), np.roll(bright, roll, 1)
    v, u = np.mgrid[0:light.shape[0], 0:light.shape[1]]
    near = np.hypot((u - light.shape[1] / 2) * np.cos(v / light.shape[0] * math.pi / 2), v - sun[0]) * 90 / light.shape[0]
    thick *= np.clip((near - 5) / 7, 0, 1)
    rgb = np.stack([thick, (bright / 1.25).clip(0, 1) ** 0.5, thick * 0], -1)
    return Image.fromarray((rgb * 255).round().astype(np.uint8))


def main():
    root = Path(sys.argv[1])
    wanted = sys.argv[2:] or ["matter", "clouds"]
    root.mkdir(parents=True, exist_ok=True)
    makers = {"matter": (pack_matter, 62), "clouds": (pack_clouds, 55)}
    for name in wanted:
        began = time.time()
        make, quality = makers[name]
        sheet = make(root)
        file = OUT / f"{name}.webp"
        sheet.save(file, quality=quality, method=6)
        print(f"{file.name}: {sheet.size[0]}x{sheet.size[1]}, {file.stat().st_size // 1024} KB, {time.time() - began:.1f} s", flush=True)


if __name__ == "__main__":
    main()
