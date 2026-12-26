// 3D 임장의 조경 관목 무리와 조형소나무 버팀목.
// 화단을 겹겹이 둥근 관목 덩이로 빈틈없이 채우고, 가까운 덩이에는 잔가지 사진을 얹어 가까이서는 잎이 낱낱이 보이고 멀어지면 고운 결로 이어진다.
import { BufferAttribute, BufferGeometry, DoubleSide, MeshDepthMaterial, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261226inside15";
import { foliage, LEAF } from "./tour-matter.js?v=20261226inside15";
import { dice, ease, Herd, mix } from "./tour-mold.js?v=20261226inside15";
import { tube, wood } from "./tour-solid.js?v=20261226inside15";
import { season } from "./tour-tree.js?v=20261226inside15";
import { paint, Pile, rgb, stuffMaterial } from "./tour-world.js?v=20261226inside15";

const TAU = Math.PI * 2;
const NEAR = 20, MIDDLE = 58, FAR = 190, TILE = 24; // 잔가지까지, 겉면만, 성긴 겉면을 그리는 거리와 나눠 담는 칸(m)

// 셰이더에서 구별하는 관목 종류 번호: 0 회양목, 1~3 철쭉(분홍·다홍·흰색), 4 눈주목, 5 홍가시, 6 황금사철, 7 산울타리, 8 지피
export const SHADE_ID = { box: 0, azalea: 1, yew: 4, red: 5, gold: 6, hedge: 7, cover: 8 };

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// ── 관목 덩이 모양 (세 단계) ────────────────────────────────

class Shape {
  constructor() { Object.assign(this, { at: [], normal: [], uv: [], tone: [], index: [] }); }

  // 밑동 p에서 grow 쪽으로 뻗은 잔가지 사진 한 장. aTone.x > 0이면 잎 사진이다
  card(p, grow, face, soft, size, shade, luck, wide = size) {
    const n = this.at.length / 3, across = unit(cross(grow, face)), hub = add(p, grow, size * 0.5);
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = add(add(p, across, (s - 0.5) * wide), grow, t * size);
      this.at.push(...q);
      this.normal.push(...unit(add(soft, add(q, hub, -1), 0.42 / size)));
      this.uv.push(luck < 0.5 ? s : 1 - s, t);
      this.tone.push(shade, luck);
    }
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  geometry() {
    const g = new BufferGeometry();
    const part = (name, values, size) => g.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
    part("position", this.at, 3);
    part("normal", this.normal, 3);
    part("uv", this.uv, 2);
    part("aTone", this.tone, 2);
    g.setIndex(this.index);
    return g;
  }
}

// 살짝 눌린 비대칭 반구 겉면. level 0: 겉면 24 + 잔가지 사진 64장(152삼각형), 1: 겉면만(24삼각형), 2: 성긴 겉면(18삼각형)
function moundGeometry(level) {
  const s = new Shape(), luck = dice(41 + level);
  const sides = level === 2 ? 6 : 8;
  const rScale = level === 0 ? 0.482 : 0.502;
  const wobble = (a, h) => 1 + (0.068 * Math.sin(a * 3 + 0.5) + 0.042 * Math.cos(a * 5 - 0.9)) * (1 - h * 0.45);
  const profile = level === 2
    ? [[0.36, 0.72], [0.5, -0.05]]
    : [[0.38, 0.72], [0.495, -0.05]];

  // 꼭대기 점과 고리들 (aTone.x < 0은 겉면, aTone.y는 0~1 높이 몫)
  const addVert = (x, y, z, nx, ny, nz, shade, hFrac) => {
    const id = s.at.length / 3;
    s.at.push(x, y, z);
    s.normal.push(nx, ny, nz);
    s.uv.push(x, z);
    s.tone.push(-shade, hFrac);
    return id;
  };
  const topId = addVert(0, level === 0 ? 0.96 : 1.0, 0, 0, 1, 0, 1.02, 1);
  const rows = [];
  for (let j = 0; j < profile.length; j++) {
    const [rad, py] = profile[j], hFrac = Math.max(0, py), row = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU, ca = Math.cos(a), sa = Math.sin(a), wb = wobble(a, hFrac);
      const r = rad * (rScale / 0.5) * wb, y = py * (level === 0 ? 0.96 : 1.0);
      const nrm = unit([ca * (1 - hFrac * 0.52), 0.34 + hFrac * 0.85, sa * (1 - hFrac * 0.52)]);
      row.push(addVert(ca * r, y, sa * r, nrm[0], nrm[1], nrm[2], mix(0.38, 1.0, ease(0, 0.78, hFrac)), hFrac));
    }
    rows.push(row);
  }
  for (let i = 0; i < sides; i++) s.index.push(topId, rows[0][(i + 1) % sides], rows[0][i]);
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < sides; i++) {
      const i2 = (i + 1) % sides;
      s.index.push(rows[j][i], rows[j][i2], rows[j + 1][i2], rows[j][i], rows[j + 1][i2], rows[j + 1][i]);
    }
  }

  // 가까운 단계: 겉면 둘레에 손톱만 한 잎 사진을 64장 둘러 가장자리를 잎으로 삐죽삐죽하게 만든다
  if (level === 0) {
    const cards = 64;
    for (let i = 0; i < cards; i++) {
      const t = (i + 0.5) / cards, y = Math.pow(1 - t, 0.72), a = i * 2.39996 + (luck() - 0.5) * 0.22;
      const ca = Math.cos(a), sa = Math.sin(a), wb = wobble(a, y);
      const rr = Math.sqrt(Math.max(0.02, 1 - y * y * 0.9)) * 0.476 * wb;
      const base = [ca * rr, mix(0.1, 0.94, y), sa * rr];
      const out = unit([ca * (1 - y * 0.42), 0.28 + y * 0.9, sa * (1 - y * 0.42)]);
      const around = [luck() - 0.5, (luck() - 0.25) * 0.8, luck() - 0.5];
      const slide = unit(add(around, out, -dot(around, out)));
      const grow = unit(add(add(out, slide, mix(0.32, 0.72, luck())), [0, 0.3, 0], 1));
      const face = unit(add(out, grow, -dot(out, grow)));
      const size = mix(0.18, 0.24, luck()), foot = add(base, grow, -size * 0.36);
      const soft = unit(add(out, [0, 0.42, 0], 1));
      const shade = mix(0.38, 1.06, ease(0.06, 0.85, y)) * mix(0.82, 1.12, luck());
      s.card(foot, grow, face, soft, size, shade, luck(), size * mix(0.95, 1.12, luck()));
    }
  }
  return s.geometry();
}

// 네모반듯하게 깎은 산울타리 토막: level 0(170삼각형), 1(18삼각형), 2(10삼각형)
function hedgeGeometry(level) {
  const s = new Shape(), luck = dice(83 + level);
  const hx = 0.52, hz = level === 0 ? 0.475 : 0.502, top = level === 0 ? 0.96 : 1.0, bev = level === 2 ? 0 : 0.085;
  const putQuad = (pts, n, sh0, sh1, h0, h1) => {
    const o = s.at.length / 3;
    pts.forEach((p, idx) => {
      const hi = idx >= 2;
      s.at.push(...p);
      s.normal.push(...n);
      s.uv.push(p[0], hi ? p[1] : p[2]);
      s.tone.push(-(hi ? sh1 : sh0), hi ? h1 : h0);
    });
    s.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  putQuad([[-hx + bev, top, hz - bev], [hx - bev, top, hz - bev], [hx - bev, top, -hz + bev], [-hx + bev, top, -hz + bev]], [0, 1, 0], 1.0, 1.0, 1, 1);
  const wallSides = [
    [[[-hx, -0.05, hz], [hx, -0.05, hz], [hx, top - bev, hz], [-hx, top - bev, hz]], [0, 0, 1]],
    [[[hx, -0.05, -hz], [-hx, -0.05, -hz], [-hx, top - bev, -hz], [hx, top - bev, -hz]], [0, 0, -1]],
    [[[hx, -0.05, hz], [hx, -0.05, -hz], [hx, top - bev, -hz], [hx, top - bev, hz]], [1, 0, 0]],
    [[[-hx, -0.05, -hz], [-hx, -0.05, hz], [-hx, top - bev, hz], [-hx, top - bev, -hz]], [-1, 0, 0]],
  ];
  for (const [q, n] of wallSides) putQuad(q, n, 0.44, 0.9, 0.02, 0.92);
  if (bev > 0) {
    putQuad([[-hx, top - bev, hz], [hx, top - bev, hz], [hx - bev, top, hz - bev], [-hx + bev, top, hz - bev]], unit([0, 0.72, 0.7]), 0.92, 1.0, 0.92, 1);
    putQuad([[hx, top - bev, -hz], [-hx, top - bev, -hz], [-hx + bev, top, -hz + bev], [hx - bev, top, -hz + bev]], unit([0, 0.72, -0.7]), 0.92, 1.0, 0.92, 1);
    putQuad([[hx, top - bev, hz], [hx, top - bev, -hz], [hx - bev, top, -hz + bev], [hx - bev, top, hz - bev]], unit([0.7, 0.72, 0]), 0.92, 1.0, 0.92, 1);
    putQuad([[-hx, top - bev, -hz], [-hx, top - bev, hz], [-hx + bev, top, hz - bev], [-hx + bev, top, -hz + bev]], unit([-0.7, 0.72, 0]), 0.92, 1.0, 0.92, 1);
  }
  if (level === 0) {
    const cards = 76;
    for (let i = 0; i < cards; i++) {
      const topSide = i < 30, side = i % 2 ? 1 : -1;
      let p, n, grow, y;
      if (topSide) {
        const px = mix(-0.48, 0.48, ((i * 0.618034) % 1)), pz = (luck() - 0.5) * 0.88;
        p = [px, top - 0.025, pz];
        n = unit([(luck() - 0.5) * 0.3, 1, (luck() - 0.5) * 0.3]);
        grow = unit([(luck() - 0.5) * 0.9, 0.55, (luck() - 0.5) * 0.9]);
        y = 0.96;
      } else {
        const px = mix(-0.48, 0.48, (((i - 30) * 0.618034) % 1));
        y = mix(0.08, 0.92, luck());
        p = [px, y * top, side * (hz - 0.02)];
        n = unit([0, 0.25 + y * 0.3, side]);
        grow = unit([(luck() - 0.5) * 0.75, mix(0.45, 1.0, luck()), side * mix(0.22, 0.55, luck())]);
      }
      const face = unit(add(n, grow, -dot(n, grow))), size = mix(0.18, 0.25, luck());
      s.card(add(p, grow, -size * 0.34), grow, face, unit(add(n, [0, 0.38, 0], 1)), size, mix(0.46, 1.04, ease(0.05, 0.85, y)) * mix(0.86, 1.1, luck()), luck());
    }
  }
  return s.geometry();
}

// 맥문동·수호초 지피: level 0(114삼각형), 1(18삼각형)
function coverGeometry(level) {
  const s = new Shape(), luck = dice(109 + level);
  const sides = 6, rScale = level === 0 ? 0.47 : 0.5;
  const addV = (x, y, z, nx, ny, nz, sh, hf) => {
    const id = s.at.length / 3;
    s.at.push(x, y, z);
    s.normal.push(nx, ny, nz);
    s.uv.push(x, z);
    s.tone.push(-sh, hf);
    return id;
  };
  const topId = addV(0, 0.68, 0, 0, 1, 0, 0.9, 1);
  const r1 = [], r2 = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * TAU, ca = Math.cos(a), sa = Math.sin(a), wb = 1 + 0.09 * Math.sin(a * 3);
    r1.push(addV(ca * 0.32 * (rScale / 0.5) * wb, 0.5, sa * 0.32 * (rScale / 0.5) * wb, ca * 0.35, 0.93, sa * 0.35, 0.8, 0.7));
    r2.push(addV(ca * rScale * wb, -0.04, sa * rScale * wb, ca * 0.65, 0.76, sa * 0.65, 0.42, 0.05));
  }
  for (let i = 0; i < sides; i++) {
    const i2 = (i + 1) % sides;
    s.index.push(topId, r1[i2], r1[i], r1[i], r1[i2], r2[i2], r1[i], r2[i2], r2[i]);
  }
  if (level === 0) {
    const cards = 48;
    for (let i = 0; i < cards; i++) {
      const rf = Math.sqrt((i + 0.5) / cards) * 0.44, a = i * 2.39996;
      const ca = Math.cos(a), sa = Math.sin(a);
      const base = [ca * rf, 0.0, sa * rf];
      const grow = unit([ca * mix(0.22, 0.68, rf * 2.1), mix(0.75, 1.0, luck()), sa * mix(0.22, 0.68, rf * 2.1)]);
      const out = unit([ca * 0.55, 0.84, sa * 0.55]), face = unit(add([-sa, 0.12, ca], grow, -dot([-sa, 0.12, ca], grow)));
      const size = mix(0.72, 1.02, luck());
      s.card(base, grow, face, out, size, mix(0.55, 1.02, luck()), luck(), mix(0.24, 0.36, luck()));
    }
  }
  return s.geometry();
}

// ── 관목 셰이더 (재질 하나로 모든 종류·계절·거리 단계를 처리) ─

const SHRUB_VHEAD = `attribute vec2 aTone; attribute vec4 aLuck; uniform float uTime;
varying vec2 vUv, vTone; varying vec4 vLuck; varying vec3 vOut, vLocal, vScale; varying float vAway;`;

const SHRUB_VERTEX = /* glsl */ `
vec3 orig = instanceMatrix[3].xyz;
float wide = length(instanceMatrix[0].xyz), tall = instanceMatrix[1].y;
vAway = distance(orig.xz, cameraPosition.xz);
vUv = uv; vTone = aTone; vLuck = aLuck;
vScale = vec3(wide, tall, wide);
vOut = normalize(mat3(instanceMatrix) * normal);
// 17m에 가까워지면 잔가지 사진은 점묘로 사라지고 겉면이 살짝 커져 툭 튀지 않는다
if (aTone.x < 0.) {
  float swell = smoothstep(13., 17., vAway) * .045;
  transformed.xz *= 1. + swell;
  transformed.y *= 1. + swell * .8;
}
vLocal = transformed;
// 바람에 아주 조금 흔들린다
float wind = sin(uTime * 1.35 + orig.x * .25 + orig.z * .21 + aLuck.z * 6.28) * .65 + sin(uTime * 2.9 + orig.x * .7 + position.y * 4.) * .35;
float bend = max(0., position.y);
transformed.xz += vec2(.006, .004) * wind * bend * bend;
if (aTone.x > 0.) transformed.xyz += sin(uTime * vec3(2.8, 2.2, 3.3) + position.zxy * 19. + aTone.y * 37. + orig.x) * .0022 * uv.y;
// 멀어지면 땅으로 부드럽게 잦아든다. 그 밖에서는 땅 그림이 화단을 보여 준다
transformed.y *= smoothstep(188., 150., vAway);`;

const SHRUB_HEAD = /* glsl */ `
uniform sampler2D uLeaf;
uniform vec3 uSeason;
varying vec2 vUv, vTone; varying vec4 vLuck; varying vec3 vOut, vLocal, vScale; varying float vAway;

// 칸 안쪽의 잎이 빽빽한 영역만 반사 이어 붙이기(삼각파)로 읽어 테두리 격자 무늬를 없앤다
vec4 atlasInner(int cell, vec2 q) {
  vec2 tri = 1. - abs(fract(q * .5) * 2. - 1.);
  vec2 inner = mix(vec2(.19, .18), vec2(.81, .82), tri);
  vec2 uvCell = (vec2(float(cell % 4), float(cell / 4)) + vec2(inner.x, 1. - inner.y)) * vec2(.25, .5);
  return textureGrad(uLeaf, uvCell, dFdx(q) * vec2(.15, .3), dFdy(q) * vec2(.15, .3));
}

// 관목 종류(0 회양목, 1~3 철쭉, 4 눈주목, 5 홍가시, 6 황금사철, 7 산울타리, 8 지피)의 잎 색과 계절 변화
// 톤매핑의 채도 증폭(+26%)을 감안해 사진 13·18처럼 자연스럽고 차분한 고급 정원 톤으로 맞춘다
vec3 shrubColor(int kind, vec3 raw, float lum, float topMix, float petal, float patchVal, vec4 luck) {
  float spring = uSeason.x, fall = uSeason.y, winter = uSeason.z;
  vec3 base, tip, autumn;
  if (kind == 4) { // 눈주목·눈향: 짙은 상록 침엽 녹색
    base = ${rgb("#152313")}; tip = ${rgb("#2E4121")}; autumn = ${rgb("#1D2C18")};
  } else if (kind == 5) { // 홍가시나무: 짙은 초록 속 + 꼭대기 새순만 차분한 적갈·자주빛
    base = ${rgb("#1F2D18")}; tip = ${rgb("#64382B")}; autumn = ${rgb("#57302A")};
  } else if (kind == 6) { // 황금사철: 자연스러운 올리브·황금 연두
    base = ${rgb("#475820")}; tip = ${rgb("#889438")}; autumn = ${rgb("#6A6A2C")};
  } else if (kind == 8) { // 맥문동·수호초 지피
    base = ${rgb("#172913")}; tip = ${rgb("#365023")}; autumn = ${rgb("#2D3C1E")};
  } else if (kind >= 1 && kind <= 3) { // 철쭉·영산홍 (가을에는 사진 18처럼 차분한 적갈색)
    base = ${rgb("#1D2D16")}; tip = ${rgb("#3A4F25")}; autumn = ${rgb("#4A2C1E")};
  } else if (kind == 7) { // 산울타리(회양목)
    base = ${rgb("#1E2C16")}; tip = ${rgb("#3F5127")}; autumn = ${rgb("#48462A")};
  } else { // 회양목 동글이 (사진 18·14의 짙은 올리브 회양목)
    base = ${rgb("#1F2D16")}; tip = ${rgb("#435629")}; autumn = ${rgb("#4B482B")};
  }
  float newShoot = kind == 5
    ? smoothstep(.66, .95, topMix + spring * .05) * smoothstep(.30, .78, patchVal)
    : smoothstep(.26, .94, topMix) * mix(.65, 1.05, spring);
  vec3 c = mix(base * 2.6, tip, clamp(newShoot, 0., 1.)); // 그늘에서 밑동이 새까매지지 않게 속잎을 밝게 둔다
  c *= mix(.52, 1.30, pow(clamp(lum, 0., 1.45), 1.18));
  float vary = kind == 7 ? .5 : luck.x;
  c *= mix(vec3(.88, .92, .90), vec3(1.12, 1.07, .96), vary);
  float turnRate = kind == 4 || kind == 8 ? .16 : (kind >= 1 && kind <= 3) ? .92 : kind == 5 ? .55 : .40;
  c = mix(c, autumn * mix(.72, 1.18, clamp(lum, 0., 1.3)), clamp(fall * 1.15 + winter * .65, 0., 1.) * turnRate);
  if (kind >= 1 && kind <= 3 && winter > .05) c = mix(c, ${rgb("#3D271B")} * mix(.68, 1.15, lum), winter * .8);
  // 철쭉·영산홍 봄 꽃: 무리마다 분홍(1), 다홍(2), 흰색(3) 한 가지 색
  if (kind >= 1 && kind <= 3 && spring > .12 && petal > .02) {
    float bloom = smoothstep(.12, .65, spring) * smoothstep(.28, .76, patchVal);
    vec3 fCol = kind == 1 ? mix(${rgb("#92405F")}, ${rgb("#C76C8E")}, clamp(lum, 0., 1.2))
              : kind == 2 ? mix(${rgb("#8A3038")}, ${rgb("#B94A54")}, clamp(lum, 0., 1.2))
              : mix(${rgb("#B0ACA2")}, ${rgb("#DCD9D0")}, clamp(lum, 0., 1.2));
    c = mix(c, fCol, petal * bloom * smoothstep(.24, .64, topMix + .14));
  }
  return mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, .86) * vec3(.7, .66, .62); // 사진 18의 짙고 차분한 올리브빛
}`;

const SHRUB_GRAIN = `fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))`;

const SHRUB_COLOR = /* glsl */ `
int kind = int(vLuck.y + .5);
bool isAzalea = kind >= 1 && kind <= 3 && uSeason.x > .12;
int cell = kind == 8 ? ${LEAF.reed} : isAzalea ? ${LEAF.azalea} : ${LEAF.box};
float hFrac = clamp(vLocal.y, 0., 1.);
vec3 nrm = normalize(vOut);
float topMix = clamp(hFrac * .7 + max(nrm.y, 0.) * .42, 0., 1.);
float patchVal = texture2D(uNoise, vAt.xz * 1.15 + vAt.y * .7 + vLuck.xz * 2.1).g;
float baked = mix(1., abs(vTone.x), .42); // 꼴에 적어 둔 그늘. 다 곱하면 밑동이 새까매진다

if (vTone.x < 0.) {
  // 겉면: 삼방향 투영(triplanar)으로 45도 어깨에서도 번짐 없이 또렷한 손톱 크기 잎을 찍고, 잎 사이는 깊은 그늘로 비운다
  vec3 wp = vLocal * vScale;
  vec3 tw = pow(abs(nrm), vec3(4.));
  tw /= (tw.x + tw.y + tw.z + 1e-4);
  float freq = kind == 8 ? 2.6 : 4.2;
  vec2 off = vLuck.xz * 3.7;
  vec4 tx = atlasInner(cell, wp.zy * freq + off);
  vec4 ty = atlasInner(cell, wp.xz * freq + off + vec2(.31, .57));
  vec4 tz = atlasInner(cell, wp.xy * freq + off + vec2(.67, .23));
  vec4 t1 = tx * tw.x + ty * tw.y + tz * tw.z;
  vec2 qTop2 = vec2(wp.x * .74 - wp.z * .67, wp.x * .67 + wp.z * .74) * (freq * 1.24) + vec2(.41, .73);
  vec4 t2 = atlasInner(cell, qTop2);
  float m1 = smoothstep(.26, .66, t1.a);
  float m2 = smoothstep(.24, .64, t2.a);
  vec3 raw = mix(t2.rgb * .60, t1.rgb, m1);
  float coverMask = max(m1, m2 * .78);
  float lum = dot(raw, vec3(.2126, .7152, .0722)) / (isAzalea ? .149 : .114);
  float petal = isAzalea ? smoothstep(.06, .16, raw.r - raw.g) : 0.;
  vec3 col = shrubColor(kind, raw, lum, topMix, petal, patchVal, vLuck);
  float micro = (texture2D(uNoise, wp.xz * 8.5).a * tw.y + texture2D(uNoise, wp.xy * 8.5).a * tw.z + texture2D(uNoise, wp.zy * 8.5).a * tw.x);
  float macro = texture2D(uNoise, vAt.xz * .45 + (kind == 7 ? 0. : vLuck.x * 2.)).r;
  float crevice = mix(.42, 1.06, coverMask) * mix(.78, 1.14, m1);
  float valleyAO = mix(.66, 1.0, smoothstep(0., .62, hFrac)) * mix(kind == 7 ? .9 : .8, 1.0, smoothstep(-.05, .52, nrm.y));
  diffuseColor = vec4(col * crevice * mix(.74, 1.26, micro) * mix(.88, 1.12, macro) * valleyAO * baked, 1.);
  vec3 jitter = vec3(tx.a - .5, (micro - .5) * .85, tz.a - .5) * (.72 * exp(-vAway / 48.));
  bent = normalize(nrm + jitter);
  open = mix(.8, 1.25, smoothstep(0., .56, hFrac));
} else {
  // 가까운 단계의 삐죽한 잔가지 잎 사진: 13~17m 사이에서 점묘로 녹아 없어진다
  float fade = smoothstep(17., 13., vAway);
  if (fade < .02 || ${SHRUB_GRAIN} > fade) discard;
  vec2 q = vUv;
  vec4 t = texture2D(uLeaf, (vec2(float(cell % 4), float(cell / 4)) + vec2(q.x, 1. - q.y)) * vec2(.25, .5));
  vec2 dx = dFdx(q), dy = dFdy(q);
  t.a *= 1. + max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * 262144.)) * .26;
  t.a *= smoothstep(.08, .32, abs(dot(normalize(cross(dFdx(vAt), dFdy(vAt))), normalize(vAt - cameraPosition))));
  float lum = dot(t.rgb, vec3(.2126, .7152, .0722)) / (isAzalea ? .149 : .114);
  float petal = isAzalea ? smoothstep(.06, .16, t.r - t.g) : 0.;
  vec3 col = shrubColor(kind, t.rgb, lum, topMix, petal, patchVal, vLuck);
  float valleyAO = mix(.86, 1.0, smoothstep(0., .58, hFrac)) * mix(kind == 7 ? .95 : .88, 1.0, smoothstep(-.05, .52, nrm.y));
  float speck = mix(.80, 1.22, texture2D(uNoise, vUv * 4.5 + vTone.y * 7.3).a);
  diffuseColor = vec4(col * speck * valleyAO * baked, t.a);
  open = mix(.9, 1.25, smoothstep(0., .54, hFrac));
}`;

const SHRUB_LIGHT = `
{
  vec3 viewDir = normalize(vAt - cameraPosition), sn = normalize(dot(bent, bent) > .01 ? bent : vOut);
  float sheen = pow(max(dot(reflect(viewDir, sn), uSun), 0.), 22.) * .08 * smoothstep(.2, .85, sn.y) * (1. - uNight);
  outgoingLight += diffuseColor.rgb * sunHit * sheen;
  if (vTone.x > 0.) outgoingLight += diffuseColor.rgb * (sunHit * .26 + uSunColor * .06) * vec3(1.12, 1.04, .55) * pow(max(dot(viewDir, uSun), 0.), 2.);
}`;
const KEEP = "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;";

function shrubMaterial() {
  const mat = dress(new MeshLambertMaterial({ side: DoubleSide, alphaTest: 0.42, alphaToCoverage: true }), "shrubs", {
    uniforms: { ...foliage, ...season },
    vertexHead: SHRUB_VHEAD,
    vertex: SHRUB_VERTEX,
    head: SHRUB_HEAD,
    color: SHRUB_COLOR,
    light: SHRUB_LIGHT,
  });
  const first = mat.onBeforeCompile;
  mat.onBeforeCompile = (s) => {
    first(s);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", KEEP);
  };
  return mat;
}

function shrubDepthMaterial() {
  const depth = new MeshDepthMaterial({ side: DoubleSide, alphaTest: 0.42 });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, foliage, season);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aTone; attribute vec4 aLuck; varying vec2 vUv, vTone; flat varying float vKind;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvUv = uv; vTone = aTone; vKind = aLuck.y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uLeaf; uniform vec3 uSeason; varying vec2 vUv, vTone; flat varying float vKind;")
      .replace("#include <map_fragment>", `if (vTone.x > 0.) {
        int kind = int(vKind + .5);
        int cell = kind == 8 ? ${LEAF.reed} : (kind >= 1 && kind <= 3 && uSeason.x > .12) ? ${LEAF.azalea} : ${LEAF.box};
        diffuseColor.a = texture2D(uLeaf, (vec2(float(cell % 4), float(cell / 4)) + vec2(vUv.x, 1. - vUv.y)) * vec2(.25, .5)).a;
      }`);
  };
  depth.customProgramCacheKey = () => "shrubs-depth";
  return depth;
}

// ── 관목 무리 관리 ──────────────────────────────────────────

const ROW = 11; // x, y, 땅 높이, 폭, 키, 종류, 방향, 흔들림 셋, 맨 바깥 줄인지

// 심을 덩이들을 TILE로 나눠 숫자로 담는다
export function rowsOf(spots) {
  const tiles = new Map();
  for (const s of spots) { const key = `${Math.floor(s.x / TILE)}.${Math.floor(s.y / TILE)}`; (tiles.get(key) || tiles.set(key, []).get(key)).push(s); }
  const count = (test) => spots.filter(test).length, hedges = count((s) => s.shade === SHADE_ID.hedge), covers = count((s) => s.shade === SHADE_ID.cover);
  return {
    hedges, covers, mounds: spots.length - hedges - covers,
    tiles: [...tiles.values()].map((list) => ({
      x: (Math.floor(list[0].x / TILE) + 0.5) * TILE, y: (Math.floor(list[0].y / TILE) + 0.5) * TILE,
      rows: Float32Array.from(list.flatMap((s) => [s.x, s.y, s.h, s.wide, s.tall, s.shade, s.turn, s.luck, s.hue, s.phase, s.rim ? 1 : 0])),
    })),
  };
}

export class Shrubs {
  // spots: rowsOf에 넣기 전이나 넣은 뒤의 것 { x, y, h, wide, tall, shade, turn, luck, hue, phase, rim } (tour-bed.js의 bedsOf), pines: 버팀목을 세울 조형소나무 { x, y, h, tall, turn }
  constructor(spots, pines = []) {
    const { tiles, hedges, covers, mounds } = Array.isArray(spots) ? rowsOf(spots) : spots;
    this.tiles = tiles;
    const skin = shrubMaterial(), depth = shrubDepthMaterial();
    const make = (geometry, most, shadow) => {
      const herd = new Herd(geometry, skin, Math.max(1, most), { shadow });
      if (shadow) herd.mesh.customDepthMaterial = depth;
      return herd;
    };
    this.mound = [make(moundGeometry(0), Math.min(mounds, 1300), true), make(moundGeometry(1), Math.min(mounds, 6000), true), make(moundGeometry(2), Math.min(mounds, 12000), false)];
    this.hedge = [make(hedgeGeometry(0), Math.min(hedges, 400), true), make(hedgeGeometry(1), Math.min(hedges, 1200), true), make(hedgeGeometry(2), hedges, false)];
    this.cover = [make(coverGeometry(0), Math.min(covers, 700), false), make(coverGeometry(1), Math.min(covers, 3000), false)];
    const pile = new Pile(700);
    prop({ solid: pile }, { x: 0, y: 0, h: 0 }, { tall: 8 });
    this.pines = pines;
    this.stakes = new Herd(pile.geometry(), stuffMaterial(), Math.max(1, Math.min(pines.length, 110)), { shadow: true });
    this.herds = [...this.mound, ...this.hedge, ...this.cover, this.stakes];
    this.group = this.herds.map((h) => h.mesh);
    this.last = null;
  }

  // 벤치처럼 나중에 놓은 것의 자리를 비운다. rooms: [x, y, 반지름]
  cut(rooms) {
    for (const [x, y, r] of rooms) for (const t of this.tiles) if (Math.hypot(t.x - x, t.y - y) < TILE + r) for (let i = 0; i < t.rows.length; i += ROW) if (Math.hypot(t.rows[i] - x, t.rows[i + 1] - y) < r + t.rows[i + 3] * 0.42) t.rows[i + 3] = 0;
  }

  // 눈이 2m쯤 움직일 때마다 가까운 것은 자세히, 먼 것은 성기게 다시 나눈다. high면 하늘에서 내려다보는 중이고, 그때는 땅 그림에 찍힌 것으로 넉넉하다
  sort(x, y, high = false) {
    if (this.last && this.last[2] === high && Math.hypot(this.last[0] - x, this.last[1] - y) < 1.8) return;
    this.last = [x, y, high];
    for (const h of this.herds) h.clear();
    for (const { x: cx, y: cy, rows } of this.tiles) {
      const away = Math.hypot(cx - x, cy - y) - TILE * 0.71;
      if (away > FAR) continue;
      for (let i = 0; i < rows.length; i += ROW) {
        const px = rows[i], py = rows[i + 1], d = Math.hypot(px - x, py - y), shade = rows[i + 5], level = high ? 2 : d < NEAR ? 0 : d < MIDDLE ? 1 : 2;
        if (d > FAR || !rows[i + 3] || (level === 2 && !high && d > 110 && !rows[i + 10])) continue; // 아주 먼 곳은 길가의 줄만 남긴다
        if (shade === SHADE_ID.cover && level === 2) continue;
        (shade === SHADE_ID.cover ? this.cover : shade === SHADE_ID.hedge ? this.hedge : this.mound)[level].add(px, rows[i + 2], py, rows[i + 3], rows[i + 6], rows[i + 7], shade, rows[i + 8], rows[i + 9], rows[i + 4]);
      }
    }
    if (!high) for (const p of this.pines) if (Math.hypot(p.x - x, p.y - y) < 72) this.stakes.add(p.x, p.h + 0.05, p.y, p.tall / 8, p.turn);
    for (const h of this.herds) h.done();
  }
}

// ── 조형소나무 삼각 나무 버팀목 (220삼각형 이하) ────────────

export function prop(kit, { x, y, h = 0 }, { tall = 8, turn = 0 } = {}) {
  const pile = kit.solid;
  const meet = Math.min(3.0, Math.max(2.4, tall * 0.34));
  const footR = Math.min(1.45, Math.max(0.92, meet * 0.43));
  const topR = Math.min(0.24, Math.max(0.15, tall * 0.025));
  const poleLook = wood("#C4A576");
  const ropeLook = paint("#9E8354");
  const tieLook = paint("#68502E");
  const posts = [], bracePts = [];

  // 껍질 벗긴 둥근 통나무 셋: 땅에서 비스듬히 올라 2.4~3m 높이에서 줄기를 감싸고 위쪽으로 살짝 삐죽 나온다
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * TAU) / 3, ca = Math.cos(a), sa = Math.sin(a);
    const fx = x + ca * footR, fy = y + sa * footR;
    const tx = x + ca * topR, ty = y + sa * topR;
    const dx = tx - fx, dy = ty - fy, dz = meet;
    const over = 0.28 / Math.hypot(dx, dy, dz);
    const bot = [fx - dx * 0.04, fy - dy * 0.04, h - 0.08];
    const tip = [tx + dx * over, ty + dy * over, h + meet + dz * over];
    tube(pile, [bot, tip], [0.048, 0.036], poleLook, 6, { ends: 2 }); // 16 x 3 = 48삼각형
    // 가로 연결목이 닿는 자리(만나는 곳 아래 22cm)
    const s = 1 - 0.22 / meet;
    bracePts.push([fx + dx * s, fy + dy * s, h + meet - 0.22]);
    // 줄기와 만나는 자리에 새끼줄 묶음
    const w0 = [tx - dx * 0.03, ty - dy * 0.03, h + meet - 0.08];
    const w1 = [tx + dx * 0.03, ty + dy * 0.03, h + meet + 0.08];
    tube(pile, [w0, w1], [0.056, 0.056], tieLook, 6, { ends: 0 }); // 12 x 3 = 36삼각형
    posts.push([fx, fy, 0.06, meet]);
  }

  // 세 통나무를 묶는 가로 버팀대 (원베일리 07)
  for (let i = 0; i < 3; i++) {
    tube(pile, [bracePts[i], bracePts[(i + 1) % 3]], [0.026, 0.026], poleLook, 6, { ends: 0 }); // 12 x 3 = 36삼각형
  }

  // 줄기를 감싼 마대와 세 겹 새끼줄 감기 (48 + 36 + 36 + 28 + 48 = 196삼각형, 220 이하)
  const cr = topR + 0.014;
  tube(pile, [[x, y, h + meet - 0.19], [x, y, h + meet + 0.19]], [cr, cr], ropeLook, 8, { ends: 3 }); // 28삼각형
  for (const off of [-0.12, 0, 0.12]) {
    tube(pile, [[x, y, h + meet + off - 0.028], [x, y, h + meet + off + 0.028]], [cr + 0.018, cr + 0.018], tieLook, 8, { ends: 0 }); // 16 x 3 = 48삼각형
  }
  // 총 48 + 36 + 36 + 44 + 32 = 196삼각형 (220 이하)
  return { posts };
}
