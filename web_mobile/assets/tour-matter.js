// 3D 임장의 사진 재료: 아스팔트, 잔디, 보도블록, 벽돌, 콘크리트, 나무껍질, 잎, 구름.
// 그림은 scripts/build_matter.py가 CC0 사진을 묶어 만든다. 여기서는 받아서 텍스처로 올리고, 셰이더에서 꺼내 쓰는 함수를 둔다.
import { soon, tier } from "./tour-tier.js?v=20261226inside17";
import {
  BufferAttribute, BufferGeometry, Color, DataArrayTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping,
  RGBAFormat, RGFormat, SRGBColorSpace, Vector3,
} from "./vendor/three.js?v=188c";

const CELL = 512, COLUMNS = 4; // 묶은 그림에서 재료 한 칸의 화소와 한 줄에 놓은 칸의 수

// 재료의 차례. 묶은 그림의 칸 차례와 같다
export const MATTER = { asphalt: 0, grass: 1, block: 2, slab: 3, brown: 4, red: 5, concrete: 6, plaster: 7, soil: 8, bark: 9, pine: 10, parquet: 11 };
// 잔가지 그림의 차례: 느티나무, 회양목, 양버즘나무, 소나무, 은행나무, 철쭉, 긴 풀, 겨울 가지
export const LEAF = { elm: 0, box: 1, plane: 2, pine: 3, ginkgo: 4, azalea: 5, reed: 6, bare: 7 };
// 칸 하나가 실제로 몇 m인지와, 높낮이를 얼마나 세게 볼지
const SPAN = [2.4, 1.5, 1.9, 1.75, 2.2, 1.25, 2.8, 3.2, 2.2, 0.9, 1.1, 1.6];
const RISE = [0.7, 1.5, 1.5, 1.0, 1.3, 1.2, 0.5, 0.5, 0.9, 2.2, 2.4, 1.3];

export const matter = { uSkin: { value: null }, uGrain: { value: null }, uMean: { value: [] } };

export const foliage = { uLeaf: { value: null } };

let sheets = null;

// 그림 세 장을 받아 둔다. 3D 자료와 같이 시작해 기다리는 시간을 줄인다
export function fetchMatter() {
  sheets ||= Promise.all(["matter", "leaves", "clouds"].map(async (name) => {
    const picture = new Image();
    picture.src = new URL(`./tour/${name}.webp?v=20261224d`, import.meta.url).href;
    await picture.decode().catch(() => new Promise((done, fail) => { if (picture.complete && picture.naturalWidth) done(); else { picture.onload = done; picture.onerror = fail; } })); // 큰 그림은 풀지 못한다고 할 때가 있다. 그릴 때 풀면 된다
    return picture;
  })).catch((error) => { sheets = null; throw error; });
  return sheets;
}

// 그림에서 [x, y]의 w×h 화소를 가로 wide, 세로 tall로 줄여 읽는다
const reader = () => {
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
  return { read(picture, x, y, w, h, wide = w, tall = h) {
    if (canvas.width !== wide || canvas.height !== tall) { canvas.width = wide; canvas.height = tall; ctx.imageSmoothingQuality = "high"; } else ctx.clearRect(0, 0, wide, tall);
    ctx.drawImage(picture, x, y, w, h, 0, 0, wide, tall);
    return ctx.getImageData(0, 0, wide, tall).data;
  }, close() { canvas.width = canvas.height = 1; } };
};

export function shrink(picture, by) { // 그림을 by분의 1로 줄인 화폭
  if (by === 1) return picture;
  const canvas = document.createElement("canvas"), w = canvas.width = picture.naturalWidth / by, h = canvas.height = picture.naturalHeight / by, ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, 0, 0, w, h);
  return canvas;
}

// 묶은 그림을 줄여 담을 때 이웃 칸의 색이 가장자리로 번진다. 밝기는 그대로 두고 색만 조금 안쪽에서 가져온다
function clean(d, CELL) {
  const RIM = 5, last = CELL - 1, into = (v) => Math.min(last - RIM, Math.max(RIM, v)), light = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 + 1;
  for (let j = 0; j < CELL; j++) for (let u = 0; u < CELL; u++) {
    if (j >= RIM && j <= last - RIM && u === RIM) u = last - RIM + 1;
    const i = (j * CELL + u) * 4, from = (into(j) * CELL + into(u)) * 4, k = Math.min(1.6, Math.max(0.5, light(i) / light(from)));
    for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[from + c] * k);
  }
  return d;
}

const linear = Float32Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

function finish(texture, anisotropy) {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return soon(texture);
}

export async function loadMatter(renderer) {
  const [solid, leaves, clouds] = await fetchMatter(), many = SPAN.length, rows = Math.ceil(many / COLUMNS), n = tier.matter, size = n * n, { read, close } = reader();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const skin = new Uint8Array(size * 4 * many), grain = new Uint8Array(size * 2 * many), mean = [];
  for (let k = 0; k < many; k++) {
    const x = (k % COLUMNS) * CELL, y = Math.floor(k / COLUMNS) * CELL, color = clean(read(solid, x, y, CELL, CELL, n, n), n), high = read(solid, x, y + rows * CELL, CELL, CELL, n, n), rise = 0.16 * RISE[k] * (n / CELL); // 줄인 그림에서는 이웃이 그만큼 멀다
    const tall = new Float32Array(size), sum = [0, 0, 0];
    for (let i = 0; i < size; i++) tall[i] = high[i * 4];
    for (let j = 0, i = 0; j < n; j++) {
      const up = ((j + n - 1) % n) * n, down = ((j + 1) % n) * n, row = j * n;
      for (let u = 0; u < n; u++, i++) {
        const left = (u + n - 1) % n, right = (u + 1) % n, o = (k * size + i) * 4, p = (k * size + i) * 2;
        for (let c = 0; c < 3; c++) { const v = color[i * 4 + c]; skin[o + c] = v; sum[c] += linear[v]; }
        skin[o + 3] = high[i * 4];
        // 이웃과의 높이 차이로 면이 기운 쪽을 구한다
        const across = (tall[row + right] - tall[row + left]) * 2 + tall[up + right] - tall[up + left] + tall[down + right] - tall[down + left];
        const along = (tall[down + u] - tall[up + u]) * 2 + tall[down + right] - tall[up + right] + tall[down + left] - tall[up + left];
        grain[p] = Math.max(0, Math.min(255, 127.5 - across * rise));
        grain[p + 1] = Math.max(0, Math.min(255, 127.5 - along * rise));
      }
    }
    mean.push(new Vector3(...sum.map((v) => v / size)));
    if (k % 3 === 2) await new Promise((done) => setTimeout(done));
  }
  const skins = new DataArrayTexture(skin, n, n, many);
  skins.format = RGBAFormat;
  skins.colorSpace = SRGBColorSpace;
  matter.uSkin.value = finish(skins, anisotropy);
  const grains = new DataArrayTexture(grain, n, n, many);
  grains.format = RGFormat;
  matter.uGrain.value = finish(grains, anisotropy);
  matter.uMean.value = mean;
  // 잎은 색과 있는 곳을 합쳐 한 장으로 올린다
  const w = leaves.naturalWidth, h = leaves.naturalHeight / 2, wide = w / tier.leaf, high = h / tier.leaf, color = read(leaves, 0, 0, w, h, wide, high), solidity = read(leaves, 0, h, w, h, wide, high);
  close();
  for (let i = 0; i < color.length; i += 4) color[i + 3] = solidity[i];
  const spray = new DataTexture(new Uint8Array(color.buffer), wide, high, RGBAFormat);
  spray.colorSpace = SRGBColorSpace;
  foliage.uLeaf.value = finish(spray, Math.min(4, anisotropy));
  return { clouds, dispose() { for (const u of [matter.uSkin, matter.uGrain, foliage.uLeaf]) { u.value?.dispose(); u.value = null; } } };
}

// 셰이더에서 재료를 꺼낸다. at은 면 위의 자리(m)이고 오른쪽과 위가 +이다
export const MATTER_GLSL = /* glsl */ `
uniform mediump sampler2DArray uSkin, uGrain;
uniform vec3 uMean[${SPAN.length}];
const float SPAN[${SPAN.length}] = float[](${SPAN.map((v) => v.toFixed(3)).join(", ")});
vec2 tilt = vec2(0.); // 면의 결이 기운 정도. 빛을 받을 때 쓴다
struct Skin { vec3 color; float high; vec2 slope; };
Skin skinOf(int k, vec2 at, vec2 dx, vec2 dy) {
  vec2 s = vec2(1., -1.) / SPAN[k];
  vec3 p = vec3(at * s, float(k));
  vec4 c = textureGrad(uSkin, p, dx * s, dy * s);
  vec2 g = textureGrad(uGrain, p, dx * s, dy * s).rg * 2. - 1.;
  return Skin(c.rgb, c.a, vec2(g.x, -g.y));
}
// 제 색을 평균으로 나눈 무늬. 다른 색을 곱해 칠한 벽처럼 쓴다
vec3 patternOf(int k, vec3 c) { return c / max(uMean[k], vec3(.004)); }
`;

export const hex = (value) => { const c = new Color(value); return [c.r, c.g, c.b]; };

// 화면을 다 덮는 세모
export function cover() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return geometry;
}
