"""3D 임장에 쓰는 사진 재료를 내려받아 web_mobile/assets/tour/ 아래의 그림 세 장으로 묶는다.

    python scripts/build_matter.py <작업 폴더>

Pillow와 numpy가 필요하다. 재료는 모두 CC0(공유 저작물)이다: 바닥, 벽, 나무껍질, 잎은 ambientCG(https://ambientcg.com),
하늘은 Poly Haven(https://polyhaven.com). 이미 받은 재료는 작업 폴더에서 다시 쓴다.

    matter.webp  위쪽은 색, 아래쪽은 같은 차례의 높이. 칸 하나가 512픽셀이고 이어 붙여도 티가 안 난다
    leaves.webp  위쪽은 잔가지의 색, 아래쪽은 잎이 있는 곳
    clouds.webp  지평선부터 머리 위까지의 구름. 빨강은 구름의 짙기, 초록은 밝기

차례를 바꾸면 tour-matter.js의 MATTER와 LEAF도 같이 고친다.
"""
import io
import json
import math
import random
import sys
import time
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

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
        kind = "PNG" if name.startswith("LeafSet") else "JPG"
        pack = zipfile.ZipFile(io.BytesIO(fetch(f"https://ambientcg.com/get?file={name}_1K-{kind}.zip")))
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


def cut_leaves(folder):
    """잎 재료 한 장을 잎 하나씩으로 나눈다. 잎자루가 아래를 보게 세운다."""
    color, alpha = picture(folder, "Color", "RGB"), picture(folder, "Opacity", "L")
    small = 4
    grid = np.asarray(alpha)[::small, ::small] > 100
    label, parts = np.zeros(grid.shape, bool), []
    for start in zip(*np.nonzero(grid)):
        if label[start]:
            continue
        stack, cells = [start], []
        label[start] = True
        while stack:
            a, b = stack.pop()
            cells.append((a, b))
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < grid.shape[0] and 0 <= d < grid.shape[1] and grid[c, d] and not label[c, d]:
                    label[c, d] = True
                    stack.append((c, d))
        parts.append(np.array(cells))
    out = []
    for cells in parts:
        if len(cells) < 180:
            continue
        (y0, x0), (y1, x1) = cells.min(0) * small - 6, cells.max(0) * small + 10
        box = (max(0, x0), max(0, y0), min(color.width, x1), min(color.height, y1))
        out.append(Image.merge("RGBA", (*color.crop(box).split(), alpha.crop(box))))
    return out


SIDE = CELL * 2  # 두 배로 그려서 줄인다


class Spray:
    """잔가지 하나를 그리는 종이. 가지는 아래 가운데에서 위로 자란다. 자리와 길이는 종이 한 변을 1로 잰다."""

    def __init__(self, seed):
        self.luck = random.Random(seed)
        self.cell = Image.new("RGBA", (SIDE, SIDE), (0, 0, 0, 0))
        self.draw = ImageDraw.Draw(self.cell)

    def twig(self, a, b, wide, color):
        self.draw.line([(a[0] * SIDE, (1 - a[1]) * SIDE), (b[0] * SIDE, (1 - b[1]) * SIDE)], fill=color, width=max(1, round(wide * SIDE)))

    def put(self, leaf, x, y, angle, tall, tone):
        """잎자루 끝을 (x, y)에 놓고 angle(위에서 오른쪽으로 잰 도)로 눕힌다."""
        high = max(4, round(tall * SIDE))
        leaf = leaf.resize((max(2, round(leaf.width * high / leaf.height)), high), Image.LANCZOS)
        r, g, b, a = leaf.split()
        leaf = Image.merge("RGBA", (*[c.point(lambda v, t=t: min(255, int(v * t))) for c, t in zip((r, g, b), tone)], a))
        pad = Image.new("RGBA", (high * 2 + 4, high * 2 + 4), (0, 0, 0, 0))
        pad.paste(leaf, (pad.width // 2 - leaf.width // 2, pad.height // 2 - high))
        pad = pad.rotate(-angle, Image.BICUBIC)
        self.cell.alpha_composite(*self.fit(pad, x, y))

    def fit(self, pad, x, y):
        left, top = round(x * SIDE - pad.width / 2), round((1 - y) * SIDE - pad.height / 2)
        cut = (max(0, -left), max(0, -top), min(pad.width, SIDE - left), min(pad.height, SIDE - top))
        if cut[0] >= cut[2] or cut[1] >= cut[3]:
            return Image.new("RGBA", (1, 1), (0, 0, 0, 0)), (0, 0)
        return pad.crop(cut), (max(0, left), max(0, top))

    def tone(self, depth):
        """뒤쪽(0)은 어둡고 앞쪽(1)은 밝다. 잎마다 노란 기도 조금씩 다르다."""
        light, warm = 0.5 + 0.55 * depth + self.luck.uniform(-0.08, 0.08), self.luck.uniform(-0.06, 0.08)
        return light * (1 + warm), light, light * (1 - warm)


def branches(paper, many, spread_angle, long):
    """가운데 줄기와 곁가지. [밑동, 끝, 방향(도)]의 목록"""
    luck, out, spine = paper.luck, [], []
    for i in range(13):
        t = i / 12
        spine.append((0.5 + math.sin(t * 2.6) * 0.035 - 0.02 * t, 0.01 + 0.8 * t))
    for a, b in zip(spine, spine[1:]):
        out.append((a, b, 0))
    for i in range(many):
        t = 0.1 + 0.86 * i / (many - 1)
        k = min(11, int(t * 12))
        f = t * 12 - k
        base = (spine[k][0] + (spine[k + 1][0] - spine[k][0]) * f, spine[k][1] + (spine[k + 1][1] - spine[k][1]) * f)
        hand = 1 if i % 2 else -1
        angle = hand * (spread_angle * (1 - 0.35 * t) + luck.uniform(-9, 9))
        reach = long * (1.05 - 0.62 * abs(t - 0.32) ** 0.9) * luck.uniform(0.82, 1.1)
        reach = min(reach, (0.9 - base[1]) / math.cos(math.radians(angle)), 0.42 / max(abs(math.sin(math.radians(angle))), 0.01))
        out.append((base, (base[0] + math.sin(math.radians(angle)) * reach, base[1] + math.cos(math.radians(angle)) * reach), angle))
    return out


def leafy(leaves, seed, many=15, spread_angle=62, long=0.46, size=0.085, gap=0.034, lean=48, bark=(92, 74, 52, 255)):
    paper = Spray(seed)
    luck, spots = paper.luck, []
    for a, b, angle in branches(paper, many, spread_angle, long):
        paper.twig(a, b, 0.006 if angle == 0 else 0.0035, bark)
        reach = math.dist(a, b)
        n = max(1, int(reach / gap))
        for i in range(n):
            t = (i + 0.6) / n
            if angle == 0 and a[1] < 0.12:
                continue
            spots.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, angle + (1 if (i + (angle > 0)) % 2 else -1) * (lean + luck.uniform(-16, 16))))
        spots.append((*b, angle + luck.uniform(-12, 12)))
    luck.shuffle(spots)
    for i, (x, y, angle) in enumerate(spots):
        paper.put(luck.choice(leaves), x, y, angle, size * luck.uniform(0.72, 1.15), paper.tone(i / len(spots)))
    return paper


def fan_leaf(luck):
    """은행잎 하나."""
    s = 220
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    half, notch = luck.uniform(50, 62), luck.uniform(0.04, 0.22)
    d.line([(s / 2, s), (s / 2, s * 0.62)], fill=(150, 160, 70, 255), width=5)
    steps = 46
    for i in range(steps):
        a0, a1 = [math.radians(-half + 2 * half * (i + k) / steps) for k in (0, 1.15)]
        mid = abs((i + 0.5) / steps - 0.5) * 2
        r = s * 0.6 * (1 - notch * math.exp(-(mid / 0.12) ** 2) - 0.05 * mid + 0.02 * math.sin(i * 1.7))
        v = 1 + 0.09 * math.sin(i * 2.9) + luck.uniform(-0.04, 0.04)
        d.polygon([(s / 2, s * 0.64), *[(s / 2 + math.sin(a) * r, s * 0.64 - math.cos(a) * r) for a in (a0, a1)]], fill=(int(118 * v), int(150 * v), int(52 * v), 255))
    return im


def flower(luck):
    """철쭉꽃 하나."""
    s = 200
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k in luck.sample(range(5), 5):
        a, v = k * 1.2566 + luck.uniform(-0.1, 0.1), luck.uniform(0.86, 1.08)
        c, n = (s / 2 + math.cos(a) * 46, s / 2 + math.sin(a) * 46), 18
        ring = [(c[0] + math.cos(a) * math.cos(t) * 50 - math.sin(a) * math.sin(t) * 36, c[1] + math.sin(a) * math.cos(t) * 50 + math.cos(a) * math.sin(t) * 36) for t in (i / n * 6.283 for i in range(n))]
        d.polygon(ring, fill=(int(222 * v), int(70 * v), int(138 * v), 255), outline=(176, 40, 104, 255))
        d.line([(s / 2, s / 2), (c[0] + math.cos(a) * 34, c[1] + math.sin(a) * 34)], fill=(190, 46, 112, 255), width=4)
    d.ellipse([s / 2 - 13, s / 2 - 13, s / 2 + 13, s / 2 + 13], fill=(168, 34, 90, 255))
    for k in range(6):
        a = luck.uniform(0, 6.28)
        d.line([(s / 2, s / 2), (s / 2 + math.cos(a) * 34, s / 2 + math.sin(a) * 34)], fill=(250, 196, 214, 255), width=3)
    return im


def pine(seed):
    paper = Spray(seed)
    luck, tufts = paper.luck, []
    for a, b, angle in branches(paper, 13, 56, 0.4):
        paper.twig(a, b, 0.012 if angle == 0 else 0.007, (104, 72, 52, 255))
        if angle:
            for t in (0.45, 0.75, 1.0):
                tufts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, angle))
        elif a[1] > 0.3:
            tufts.append((*b, luck.uniform(-20, 20)))
    luck.shuffle(tufts)
    for i, (x, y, angle) in enumerate(tufts):
        depth = i / len(tufts)
        for _ in range(74):
            a, l = math.radians(angle + luck.gauss(0, 46)), luck.uniform(0.07, 0.125)
            v = (0.42 + 0.62 * depth) * luck.uniform(0.7, 1.15)
            paper.twig((x, y), (x + math.sin(a) * l, y + math.cos(a) * l), 0.0026, (int(84 * v), int(112 * v), int(58 * v), 255))
    return paper


def bare(seed):
    """잎이 진 겨울 가지."""
    paper = Spray(seed)
    luck = paper.luck

    def grow(x, y, angle, long, wide, left, hand=1):
        for _ in range(4):
            angle += luck.uniform(-8, 8) - angle * 0.06
            nx, ny = x + math.sin(math.radians(angle)) * long / 4, y + math.cos(math.radians(angle)) * long / 4
            v = luck.uniform(0.8, 1.15)
            paper.twig((x, y), (nx, ny), wide, (int(104 * v), int(90 * v), int(76 * v), 255))
            x, y, hand = nx, ny, -hand
            if left and luck.random() < 0.9:
                grow(x, y, angle + hand * luck.uniform(26, 50), long * luck.uniform(0.5, 0.7), wide * 0.62, left - 1, hand)
        if left:
            grow(x, y, angle * 0.6, long * 0.6, wide * 0.7, left - 1, hand)

    grow(0.5, 0.01, 0, 0.4, 0.011, 4)
    return paper


def blades(seed):
    """길게 자란 풀."""
    paper = Spray(seed)
    luck = paper.luck
    for i in range(210):
        x, lean, tall, wide = 0.5 + luck.gauss(0, 0.17), luck.gauss(0, 0.22), luck.uniform(0.35, 0.96), luck.uniform(0.004, 0.0085)
        v = (0.45 + 0.6 * i / 210) * luck.uniform(0.85, 1.1)
        left, right = [], []
        for k in range(9):
            t = k / 8
            cx, cy, w = x + lean * t * t, tall * (t - 0.12 * abs(lean) * 3 * t * t), wide * (1 - t) + 0.0006
            left.append(((cx - w) * SIDE, (1 - cy) * SIDE))
            right.append(((cx + w) * SIDE, (1 - cy) * SIDE))
        dry = luck.random() < 0.18
        paper.draw.polygon(left + right[::-1], fill=tuple(int(c * v) for c in ((168, 150, 92) if dry else (104, 132, 58))) + (255,))
    return paper


def pack_leaves(root):
    """잔가지 여덟 가지. 차례와 이름은 tour-matter.js의 LEAF와 같다."""
    luck = random.Random(4)
    elm, box, plane = [cut_leaves(material(root, name)) for name in ("LeafSet014", "LeafSet001", "LeafSet010")]
    ginkgo = [fan_leaf(luck) for _ in range(5)]
    azalea = leafy(box, 8, many=17, size=0.075, gap=0.03)
    for _ in range(46):
        a, r = luck.uniform(0, 6.28), math.sqrt(luck.random()) * 0.4
        azalea.put(flower(luck), 0.5 + math.cos(a) * r, 0.5 + math.sin(a) * r - 0.06, luck.uniform(0, 360), 0.13, azalea.tone(luck.uniform(0.5, 1)))
    papers = {
        "elm": leafy(elm, 1),
        "box": leafy(box, 2, many=19, size=0.07, gap=0.026),
        "plane": leafy(plane, 3, many=9, long=0.4, size=0.2, gap=0.09, lean=58),
        "pine": pine(5),
        "ginkgo": leafy(ginkgo, 6, many=13, size=0.115, gap=0.045, lean=62),
        "azalea": azalea,
        "reed": blades(9),
        "bare": bare(12),
    }
    rows = math.ceil(len(papers) / COLUMNS)
    sheet = Image.new("RGB", (CELL * COLUMNS, CELL * rows * 2))
    for k, paper in enumerate(papers.values()):
        color, alpha = spread(paper.cell.resize((CELL, CELL), Image.LANCZOS))
        at = (k % COLUMNS * CELL, k // COLUMNS * CELL)
        sheet.paste(color, at)
        sheet.paste(alpha.convert("RGB"), (at[0], at[1] + rows * CELL))
    return sheet


def spread(cell):
    """잎이 없는 곳까지 잎 색을 번지게 해, 줄여 그릴 때 가장자리에 어두운 테가 생기지 않게 한다."""
    rgba = np.array(cell, np.float32) / 255
    rgba[:4, :, 3] = rgba[:, :4, 3] = rgba[:, -4:, 3] = 0  # 옆 칸으로 번지지 않게 가장자리를 비운다
    alpha = rgba[..., 3:]
    sums, weights = rgba[..., :3] * alpha, alpha.copy()
    levels = [(sums, weights)]
    while levels[-1][0].shape[0] > 1:
        s, w = levels[-1]
        levels.append((s.reshape(s.shape[0] // 2, 2, s.shape[1] // 2, 2, 3).sum((1, 3)), w.reshape(w.shape[0] // 2, 2, w.shape[1] // 2, 2, 1).sum((1, 3))))
    below = levels[-1][0] / np.maximum(levels[-1][1], 1e-6)
    for s, w in reversed(levels[:-1]):
        up = below.repeat(2, 0).repeat(2, 1)
        full = np.minimum(w, 1)
        below = s / np.maximum(w, 1e-6) * full + up * (1 - full)
    return Image.fromarray((below.clip(0, 1) * 255).round().astype(np.uint8)), Image.fromarray((alpha[..., 0] * 255).round().astype(np.uint8))


def main():
    root = Path(sys.argv[1])
    wanted = sys.argv[2:] or ["matter", "leaves", "clouds"]
    root.mkdir(parents=True, exist_ok=True)
    makers = {"matter": (pack_matter, 62), "leaves": (pack_leaves, 72), "clouds": (pack_clouds, 55)}
    for name in wanted:
        began = time.time()
        make, quality = makers[name]
        sheet = make(root)
        file = OUT / f"{name}.webp"
        sheet.save(file, quality=quality, method=6)
        print(f"{file.name}: {sheet.size[0]}x{sheet.size[1]}, {file.stat().st_size // 1024} KB, {time.time() - began:.1f} s", flush=True)


if __name__ == "__main__":
    main()
