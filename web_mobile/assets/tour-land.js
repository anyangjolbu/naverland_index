// 3D 임장의 땅: 높낮이, 사진 재료를 입힌 바닥, 보도보다 낮은 찻길, 그 둘레의 경계석.
// 땅은 두 겹이다. 위 겹은 보도와 풀밭이고 찻길 자리는 뚫려 있다. 아래 겹은 그만큼 낮은 찻길이고, 둘 사이의 턱을 경계석이 메운다.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, NearestFilter, UnsignedShort5551Type,
  RGBAFormat, RGFormat, SRGBColorSpace, Vector3, Vector4,
} from "./vendor/three.js?v=188c";
import { easel, soon, tier, upload } from "./tour-tier.js?v=20261227bangbae3";
import { dress } from "./tour-air.js?v=20261227bangbae3";
import { MATTER, matter, MATTER_GLSL } from "./tour-matter.js?v=20261227bangbae3";
import { CURB, paintGround } from "./tour-paint.js?v=20261227bangbae3";
import { crossings, layRoads, Streets } from "./tour-road.js?v=20261227bangbae3";
import { season } from "./tour-tree.js?v=20261227bangbae3";
import { bytes, cutAt, cutsOf, inside, rgb } from "./tour-world.js?v=20261227bangbae3";

// ── 땅 높이 ────────────────────────────────────────────────

const reader = (side) => (g, s, x, y) => {
  const wide = side + 1, half = (side * s) / 2, u = (x + half) / s, v = (y + half) / s, i = Math.min(side - 1, Math.floor(u)), j = Math.min(side - 1, Math.floor(v)), a = u - i, b = v - j, o = j * wide + i;
  return a + b <= 1 ? g[o] + (g[o + 1] - g[o]) * a + (g[o + wide] - g[o]) * b : g[o + wide + 1] + (g[o + wide] - g[o + wide + 1]) * (1 - a) + (g[o + 1] - g[o + wide + 1]) * (1 - b);
};

// 조각의 땅. 눈금이 하나뿐이고, 밖으로 나가면 끝의 높이로 본다
export function firmGround(grid, side, size) {
  const half = (side * size) / 2, keep = (v) => Math.min(half, Math.max(-half, v)), all = reader(side), read = (g, s, x, y) => all(g, s, keep(x), keep(y));
  return { at: (x, y) => read(grid, size, x, y), grids: [grid], side, sizes: [size], read, firm: true };
}

export function groundOf({ ground }, firm = false) {
  const { side, sizes } = ground;
  const grids = ground.heights.map((h, k) => Float32Array.from(new Int16Array(bytes(h).buffer), (v) => v / (ground.units?.[k] ?? 2)));
  // 화면의 삼각형과 같은 대각선으로 나눠야 발이 땅에 묻히지 않는다
  const read = reader(side);
  if (firm) return firmGround(grids[0], side, sizes[0]); // 조각에는 눈금이 하나뿐이다
  const at = (x, y) => {
    for (let k = 0; k < sizes.length; k++) if (Math.abs(x) < (side * sizes[k]) / 2 && Math.abs(y) < (side * sizes[k]) / 2) return read(grids[k], sizes[k], x, y);
    return 0;
  };
  return { at, grids, side, sizes, read };
}

export function landGeometry({ grids, side, sizes }) {
  const wide = side + 1, count = wide * wide;
  const at = new Float32Array(sizes.length * count * 3), normal = new Float32Array(at.length), index = [];
  sizes.forEach((s, k) => {
    const g = grids[k], first = k * count;
    for (let j = 0; j < wide; j++) {
      for (let i = 0; i < wide; i++) {
        const o = j * wide + i, p = (first + o) * 3;
        at[p] = (i - side / 2) * s;
        at[p + 1] = g[o];
        at[p + 2] = (side / 2 - j) * s;
        const west = g[j * wide + Math.max(0, i - 1)], east = g[j * wide + Math.min(side, i + 1)];
        const south = g[Math.max(0, j - 1) * wide + i], north = g[Math.min(side, j + 1) * wide + i];
        const nx = (west - east) / (2 * s), nz = (north - south) / (2 * s), l = Math.hypot(nx, 1, nz);
        normal[p] = nx / l;
        normal[p + 1] = 1 / l;
        normal[p + 2] = nz / l;
      }
    }
    // 안쪽의 더 촘촘한 땅이 놓이는 자리는 비운다
    const hole = k ? (side * sizes[k - 1]) / s / 2 : 0;
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        if (Math.abs(i + 0.5 - side / 2) < hole && Math.abs(j + 0.5 - side / 2) < hole) continue;
        const o = first + j * wide + i;
        index.push(o, o + 1, o + wide, o + wide + 1, o + wide, o + 1);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  return geometry;
}

// 찻길이 지나는 칸만 골라 낮게 깐 땅
function roadGeometry({ grids: [g], side, sizes: [s], low, lies }, whole) {
  const wide = side + 1, at = new Float32Array(wide * wide * 3), index = [];
  for (let o = 0; o < wide * wide; o++) at.set([((o % wide) - side / 2) * s, g[o] - low[o], (side / 2 - Math.floor(o / wide)) * s], o * 3);
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) if (lies[j * side + i]) { const o = j * wide + i; index.push(o, o + 1, o + wide, o + wide + 1, o + wide, o + 1); }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.setAttribute("normal", new BufferAttribute(whole.getAttribute("normal").array.slice(0, at.length), 3));
  geometry.setIndex(index);
  return geometry;
}

// ── 땅의 생김새 ─────────────────────────────────────────────

// 땅 그림은 가까울수록 촘촘한 세 장을 겹친다: [서쪽 끝, 남쪽 끝, 한 변(m)], 색 그림과 종류 그림의 크기. 가장 촘촘한 장의 자리는 단지마다 다르다
const sheetsOf = ({ yard }) => { const [fine, kinds] = tier.ground, far = tier.level > 2 ? 2048 : 1024; return [[yard, fine, kinds], [[-1228.8, -1228.8, 2457.6], far, 1024], [[-8192, -8192, 16384], far, 1024]]; };
const LAY = 1024; // 포장의 결을 적은 그림의 크기

const LAND = /* glsl */ `
${MATTER_GLSL}
uniform sampler2D uLand0, uLand1, uLand2, uKind0, uKind1, uKind2, uLay;
uniform vec3 uBox0, uBox1, uBox2, uSeason;
uniform vec4 uYard, uCutA[CUTS], uCutB[CUTS];
uniform float uLow;
varying vec3 vUp;
float water = 0., lawn = 0., wild = 0.;
// 멀어서 세우지 않은 낮은 집들. 지붕 그림을 집의 높이만큼 띄워, 시선이 먼저 닿는 지붕이나 벽의 색을 돌려준다. back: 시선이 1m 내려올 때 옮겨 가는 자리
vec4 huddle(vec2 q, vec2 back, vec2 dx, vec2 dy) {
  const float HIGH = 7.5;
  for (int i = 0; i < 6; i++) {
    vec2 at = q + back * HIGH * (1. - float(i) / 6.) / uBox1.z;
    vec4 sort = textureGrad(uKind1, at, dx, dy);
    float roof = smoothstep(.35, .6, sort.a * sort.g);
    if (roof < .02) continue;
    vec3 tone = textureGrad(uLand1, at, dx, dy).rgb;
    if (i > 0) { // 벽: 벽돌집, 흰 집, 회색 집
      float h = hash(floor((at * uBox1.z + uBox1.xy) / 11.));
      tone = (h < .2 ? ${rgb("#7E5344")} : h < .68 ? ${rgb("#A79F93")} : ${rgb("#85857F")}) * (.58 + .1 * float(i & 1)); // 층마다 창이 늘어선 그늘
    }
    return vec4(tone * .94, roof);
  }
  return vec4(0.);
}
// 먼 숲의 우듬지. 나무 하나만 한 동그라미를 두 겹으로 흩어 놓는다. 0은 나무 사이의 그늘, 1은 해를 받는 꼭대기
float puffs(vec2 p) {
  float top = 0.;
  for (int i = 0; i < 2; i++) {
    vec2 g = (i == 0 ? p : mat2(.8, .6, -.6, .8) * p + 3.7) / (i == 0 ? 8.5 : 10.3), c = floor(g), f = fract(g) - .5;
    float h = hash(c + float(i) * 31.), h2 = fract(h * 57.3);
    f -= (vec2(h, h2) - .5) * .56;
    top = max(top, smoothstep(.56, .1, length(f + uSun.xz * vec2(-.12, .12))) * mix(.62, 1., fract(h * 91.7)));
  }
  return top;
}
float rim(vec2 q) { vec2 e = min(q, 1. - q); return min(e.x, e.y); }
float tarOf(vec3 k) { return 1. - min(k.r * 2.83 + k.g + k.b, 1.); }
// 재료의 무늬만. 1이 그 재료의 평균 밝기다
vec3 inkOf(int k, vec2 at, vec2 dx, vec2 dy) { vec2 s = vec2(1., -1.) / SPAN[k]; return patternOf(k, textureGrad(uSkin, vec3(at * s, float(k)), dx * s, dy * s).rgb); }`;

const LAND_COLOR = /* glsl */ `
vec2 p = vec2(vAt.x, -vAt.z);
for (int i = 0; i < CUTS; i++) { // 지하보도로 내려가는 길은 땅을 도려낸다
  if (uCutB[i].x <= 0.) break;
  vec2 a = uCutA[i].xy, d = uCutA[i].zw - a, e = p - a;
  float l = length(d), t = dot(e, d) / (l * l);
  if (t >= 0. && t <= 1. && abs(e.x * d.y - e.y * d.x) / l < uCutB[i].x) discard;
}
float far = distance(cameraPosition, vAt);
vec2 gx = dFdx(p), gy = dFdy(p), q0 = (p - uBox0.xy) / uBox0.z, q1 = (p - uBox1.xy) / uBox1.z, q2 = (p - uBox2.xy) / uBox2.z;
float in0 = smoothstep(.001, .012, rim(q0)), in1 = smoothstep(0., .02, rim(q1)), in2 = smoothstep(0., .02, rim(q2));
vec3 land = ${rgb("#9C978E")}, k = vec3(0., 1., 0.);
if (in1 < 1. && in2 > 0.) {
  land = mix(land, textureGrad(uLand2, q2, gx / uBox2.z, gy / uBox2.z).rgb, in2);
  vec4 sort = textureGrad(uKind2, q2, gx / uBox2.z, gy / uBox2.z);
  k = mix(k, sort.rgb, in2);
  wild = sort.a * in2;
}
if (in0 < 1. && in1 > 0.) {
  land = mix(land, textureGrad(uLand1, q1, gx / uBox1.z, gy / uBox1.z).rgb, in1);
  vec4 sort = textureGrad(uKind1, q1, gx / uBox1.z, gy / uBox1.z);
  k = mix(k, sort.rgb, in1);
  wild = mix(wild, sort.a, in1);
}
if (in0 > 0.) {
  vec4 fine = textureGrad(uKind0, q0, gx / uBox0.z, gy / uBox0.z);
  wild = mix(wild, fine.a, in0);
  vec2 shift = vec2(0.);
  if (far < 70.) { // 그림의 흐린 가장자리를 피해 제 쪽 안의 색을 가져온다
    float s = .45 / uBox0.z;
    vec3 ex = textureLod(uKind0, q0 + vec2(s, 0.), 0.).rgb - textureLod(uKind0, q0 - vec2(s, 0.), 0.).rgb;
    vec3 ey = textureLod(uKind0, q0 + vec2(0., s), 0.).rgb - textureLod(uKind0, q0 - vec2(0., s), 0.).rgb;
    float own = uLow > .5 ? tarOf(fine.rgb) : max(fine.g, fine.b);
    vec2 to = uLow > .5 ? -vec2(max(ex.g, ex.b), max(ey.g, ey.b)) : fine.b > fine.g ? vec2(ex.b, ey.b) : vec2(ex.g, ey.g);
    shift = to / max(length(to), .001) * smoothstep(1., .6, own) * .8 / uBox0.z * smoothstep(.02, .1, length(to));
  }
  land = mix(land, textureGrad(uLand0, q0 + shift, gx / uBox0.z, gy / uBox0.z).rgb, in0);
  k = mix(k, fine.rgb, in0);
}
if (uLow < .5 && far > 700. && in0 < .5) {
  vec2 back = vec2(cameraPosition.x - vAt.x, vAt.z - cameraPosition.z) / max(cameraPosition.y - vAt.y, 12.);
  vec4 house = in1 > .5 ? huddle(q1, back, gx / uBox1.z, gy / uBox1.z) : vec4(0.);
  if (in1 < .5 && k.g > .5) { // 지붕 그림도 없는 곳: 있을 법한 집들
    vec2 cell = mat2(.94, .34, -.34, .94) * p / vec2(15., 12.), f = abs(fract(cell) - .5); float h = hash(floor(cell));
    house = vec4(h < .22 ? ${rgb("#7E5344")} : h < .55 ? ${rgb("#A79F93")} : h < .75 ? ${rgb("#4C6E5E")} : ${rgb("#85857F")}, smoothstep(.5, .36, max(f.x, f.y)) * .8);
    house.rgb = mix(house.rgb, ${rgb("#85807A")}, smoothstep(5., 16., max(length(gx), length(gy))));
    land *= .72;
  }
  house.a *= smoothstep(700., 800., far);
  land = mix(land, house.rgb, house.a);
  k = mix(k, vec3(0., 1., 0.), house.a);
}
float other = min(k.r * 2.83, 1.), tar = tarOf(k);
bool yard = p.x > uYard.x && p.y > uYard.y && p.x < uYard.z && p.y < uYard.w; // 찻길이 낮게 깔리는 곳
if (uLow > .5 ? !yard : yard && tar > .43) discard;
float turf = 0., paved = 0., rest = 1.;
if (uLow < .5) {
  float edge = max(max(fwidth(k.g), fwidth(k.b)) * .7, .03);
  turf = smoothstep(-edge, edge, k.b - max(k.g, max(other, tar)));
  paved = (1. - turf) * smoothstep(-edge, edge, k.g - max(other, tar));
  rest = 1. - turf - paved;
  water = smoothstep(.5 - edge, .5 + edge, k.r);
}
lawn = turf;
float near = exp(-far / 24.), mid = exp(-far / 130.);
const mat2 SPIN = mat2(.8, .6, -.6, .8);
vec2 o = SPIN * p, ox = SPIN * gx, oy = SPIN * gy; // 다른 방향으로 한 번 더 겹쳐 되풀이되는 티를 없앤다
vec4 n1 = texture2D(uNoise, p * .013), n2 = texture2D(uNoise, p * .11), n3 = texture2D(uNoise, o * .037);
vec2 many = vec2(textureSize(uLay, 0)), slot = floor(q0 * many);
vec2 lay = in0 > .5 ? texelFetch(uLay, ivec2(slot), 0).rg : vec2(uTurn, 0.), slope = vec2(0.);
float turn = lay.x * 3.14159265;
vec2 u = vec2(cos(turn), sin(turn)), w = vec2(-u.y, u.x), s = vec2(dot(p, u), dot(p, w)), sx = vec2(dot(gx, u), dot(gx, w)), sy = vec2(dot(gy, u), dot(gy, w)); // 길이 뻗은 쪽을 따라 잰 자리
vec3 c = vec3(0.);
if (turf > .003) {
  Skin blade = skinOf(${MATTER.grass}, p, gx, gy);
  vec3 g = mix(patternOf(${MATTER.grass}, blade.color), inkOf(${MATTER.grass}, o * .23, ox * .23, oy * .23), .42 + .3 * smoothstep(4., 40., far));
  float patch0 = n1.r * .42 + n2.g * .3 + n3.b * .28;
  vec3 green = land * mix(vec3(.70, .78, .62), vec3(1.26, 1.14, 1.), smoothstep(.2, .8, patch0));
  vec3 straw = ${rgb("#A48C58")} * mix(.72, 1.12, patch0); // 잔디는 겨울에 누렇게 마른다
  green = mix(green, straw, max(uSeason.z * .92, uSeason.y * smoothstep(.35, .75, patch0) * .6));
  green *= mix(1., .62, smoothstep(.36, .5, max(k.g, max(other, tar))) * mid); // 흙이 드러난 가장자리
  green *= mix(vec3(1.), g, .9);
  wild = smoothstep(.25, .75, wild + (n2.r - .5) * .7);
  if (wild > .01) { // 숲 바닥: 흙 위에 낙엽이 덮이고, 군데군데 풀이 돋는다
    float shade = clamp(dot(land, vec3(.2126, .7152, .0722)) / .108, .4, 1.25), sprout = smoothstep(.5, .66, n3.g * .5 + n2.b * .3 + n1.b * .2) * (1. - uSeason.z);
    Skin earth = skinOf(${MATTER.soil}, p, gx, gy);
    vec3 litter = mix(${rgb("#3A3229")}, ${rgb("#605342")}, patch0 * .7 + n2.r * .3) * mix(vec3(1.), mix(patternOf(${MATTER.soil}, earth.color), inkOf(${MATTER.soil}, o * .23, ox * .23, oy * .23), .4), .9);
    if (far < 30.) for (int i = 0; i < 3; i++) { // 발 둘레에서는 잎 하나하나가 보인다
      float t = float(i) * 1.1 + .3, size = .052 + float(i) * .016;
      vec2 e = mat2(cos(t), sin(t), -sin(t), cos(t)) * p / size, f = fract(e) - .5; float h = hash(floor(e) + float(i) * 17.), h2 = fract(h * 57.31), a = h2 * 6.2832;
      f = mat2(cos(a), sin(a), -sin(a), cos(a)) * (f - (vec2(fract(h * 91.7), h2) - .5) * .4) * mix(.85, 1.7, fract(h * 13.9));
      float w = (fwidth(e.x) + fwidth(e.y)) * .7, leaf = smoothstep(.36 + w, .36 - w, length(f * vec2(1., mix(1.35, 2.7, fract(h * 71.3)) + f.x * 1.6)) + sin(f.x * 46. + h * 9.) * .022) * step(.34, h); // 참나무 잎처럼 가장자리가 물결진다
      litter = mix(litter, mix(mix(${rgb("#35291F")}, ${rgb("#85704F")}, pow(fract(h * 33.7), 1.5)), ${rgb("#7E5030")}, step(.9, h2) * .6) * (.9 + .16 * smoothstep(.0, .03, abs(f.y)) - .22 * smoothstep(-.1, .3, f.y)), leaf * smoothstep(30., 12., far) * .9);
    }
    float brush = smoothstep(50., 240., far) * .74 * (1. - uSeason.z) * (1. - .5 * uSeason.y); // 위에서 멀리 내려다보면 흙보다 나무 밑의 덤불이 더 보인다
    green = mix(green, mix(mix(litter * shade, green * .8, sprout * .75), green * vec3(.64, .72, .58), brush), wild);
    blade.slope = mix(blade.slope, earth.slope, wild * .7);
  }
  float crowns = smoothstep(420., 1000., far) * mix(.38, .85, wild); // 나무를 심지 않는 먼 산은 우듬지로 덮인 빛깔이고, 공원과 단지의 뜰에도 군데군데 나무 빛깔이 돈다
  if (crowns > 0.) {
    float puff = mix(puffs(p), .52, smoothstep(2.5, 9., max(length(gx), length(gy))));
    vec3 leaf = mix(mix(${rgb("#4C5E2E")}, ${rgb("#66753A")}, n1.r), mix(${rgb("#A8702E")}, ${rgb("#A9552B")}, n1.g), uSeason.y * .9);
    green = mix(green, mix(leaf, ${rgb("#5E5347")}, uSeason.z * .85) * mix(.42, 1.3, puff), crowns);
  }
  c += turf * green;
  slope += turf * blade.slope * near * 1.3;
}
if (paved > .003) {
  int look = lay.y > .68 ? 0 : int(lay.y * 3. + .5), kind = look == 1 ? ${MATTER.slab} : look == 2 ? ${MATTER.block} : ${MATTER.parquet};
  Skin a = skinOf(kind, s, sx, sy);
  vec2 cell = look == 1 ? floor(s / vec2(.58333, .29167)) : floor(s / vec2(.8, .4));
  vec3 tile = land * mix(vec3(1.), patternOf(kind, a.color), .92) * (1. + (hash(cell) - .5) * (look == 1 ? .22 : .1) * mid);
  tile *= mix(.80, 1.13, smoothstep(.15, .85, n2.r * .45 + n1.g * .35 + n3.r * .2)); // 때와 물 자국
  if (far < 22.) { vec2 g = p / .62, f = fract(g) - .5; float h = hash(floor(g)); tile *= 1. - .5 * step(.86, h) * smoothstep(.034, .022, length(f - (vec2(h, fract(h * 7.3)) - .5) * .7)) * near; } // 껌 자국
  float band0 = smoothstep(.37, .385, k.b) * step(max(other, tar), k.b) * mid; // 풀밭과 만나는 곳의 경계석
  float joint = 1. - band(s.x, .012, .988, fwidth(s.x) + 1e-4) * .9;
  tile = mix(tile, ${rgb("#A5A199")} * mix(.82, 1.1, n2.b) * (1. - joint * .5 * near), band0);
  c += paved * tile;
  slope += paved * (1. - band0) * (a.slope.x * u + a.slope.y * w) * near * .9;
}
if (rest > .003) {
  if (uLow > .5 || tar > other) { // 아스팔트: 바퀴 자국, 덧댄 자리, 실금
    Skin a = skinOf(${MATTER.asphalt}, p, gx, gy);
    vec3 road = vec3(.98, 1., 1.02) * dot(land, vec3(.2126, .7152, .0722)) * mix(vec3(1.), mix(patternOf(${MATTER.asphalt}, a.color), inkOf(${MATTER.asphalt}, o * .19, ox * .19, oy * .19), .45), .75);
    road *= mix(.87, 1.13, texture2D(uNoise, vec2(s.x * .006, s.y * .16)).r) * mix(.88, 1.1, n2.b * .5 + n3.g * .5);
    vec2 g = vec2(s.x / 11., s.y / 3.1), f = fract(g); float h = hash(floor(g) + 3.);
    if (h > .86) { vec2 e = min(f, 1. - f) * vec2(11., 3.1) - vec2(h - .8, .12); float at = min(e.x, e.y); road *= 1. - .2 * smoothstep(-.02, .02, at) - .25 * smoothstep(.05, .0, abs(at)) * mid; }
    float crack = abs(texture2D(uNoise, p * .045).g + texture2D(uNoise, o * .19).r * .3 - .66);
    road *= 1. - .38 * smoothstep(.005, .001, crack) * smoothstep(.55, .75, n1.b) * near;
    if (lay.y > .68) { // 차로: 바퀴가 지나는 두 줄은 닳아 반들거리고, 그 사이로 기름이 떨어진다
      float off = (lay.y * 255. - 215.) / 21. + dot(q0 - (slot + .5) / many, w) * uBox0.z, side = abs(off) - .72;
      float rut = exp(-side * side / .045) * smoothstep(.2, .7, n3.r), oil = exp(-off * off / .058) * smoothstep(.34, .66, n2.g);
      road *= 1. - (.3 * rut + .2 * oil) * smoothstep(110., 50., far);
      a.slope *= 1. - .5 * rut;
    }
    c += rest * road;
    slope += rest * a.slope * near * .8;
  } else { // 흙마당, 고무 바닥, 자전거길
    float warm = land.g / max(land.r, .001), earth = smoothstep(.6, .68, warm) * smoothstep(1.1, .95, warm);
    vec3 dirt = mix(inkOf(${MATTER.soil}, p, gx, gy), inkOf(${MATTER.soil}, o * .21, ox * .21, oy * .21), .5), grit = inkOf(${MATTER.asphalt}, p * 1.3, gx * 1.3, gy * 1.3);
    c += rest * land * mix(mix(vec3(1.), grit, .55), dirt, earth * .8) * mix(.86, 1.12, n2.r * .5 + n3.b * .5);
  }
}
lawn *= 1. - wild * .8;
if (far < 60.) bent = normalize(vUp + vec3(slope.x, 0., -slope.y) * smoothstep(60., 30., far));
diffuseColor.rgb = c;`;

const LAND_LIGHT = /* glsl */ `
if (lawn > .003) { // 해를 보고 서면 풀잎이 비쳐 밝고, 등지면 짙다
  vec3 v = normalize(vAt - cameraPosition);
  outgoingLight *= 1. + lawn * (.3 * pow(max(dot(normalize(v.xz + 1e-4), normalize(uSun.xz + 1e-4)), 0.), 2.) - .06) * (1. - uNight) * smoothstep(1., .5, uSun.y);
}
outgoingLight = rained(outgoingLight, 1. - min(lawn * 1.4, 1.) * .97, mix(.56, .84, lawn));
if (water > .003) {
  vec3 v = normalize(vAt - cameraPosition);
  // 물결은 서로 비껴 놓인 네 겹이고, 멀어서 뭉개진 잔물결은 거칠기로 남는다
  vec2 w = vAt.xz, wx = dFdx(w), wy = dFdy(w), r = vec2(0.);
  float gust = mix(.5, 1.25, smoothstep(.25, .8, texture2D(uNoise, mat2(.31, .95, -.95, .31) * w * .0017 + uTime * .0006).r * .6 + texture2D(uNoise, mat2(.77, -.64, .64, .77) * w * .0046 - uTime * .0009).b * .4)); // 바람이 스치는 곳은 거칠고, 아닌 곳은 잔잔하다
  r += (textureGrad(uNoise, mat2(.96, .28, -.28, .96) * w * vec2(.043, .027) + uTime * vec2(.0075, .002), wx * .035, wy * .035).xy - .5) * .30;
  r += (textureGrad(uNoise, mat2(.62, -.78, .78, .62) * w * vec2(.13, .083) + uTime * vec2(-.017, .006), wx * .11, wy * .11).yz - .5) * .55;
  r += (textureGrad(uNoise, mat2(.17, .98, -.98, .17) * w * vec2(.37, .24) + uTime * vec2(.036, .021), wx * .3, wy * .3).zx - .5) * .62;
  r += (textureGrad(uNoise, mat2(.88, .47, -.47, .88) * w * vec2(.95, .71) + uTime * vec2(-.071, .058), wx * .8, wy * .8).xz - .5) * .34;
  r *= gust * .3;
  float rough = gust * smoothstep(20., 500., far), low = max(-v.y, 0.);
  vec3 n = normalize(vec3(r.x, 1., r.y)), m = reflect(v, n);
  m.y = sqrt(m.y * m.y + .012) + rough * .13;
  m = normalize(m);
  float f = .02 + .98 * pow(1. - clamp(dot(-v, n) + rough * .11, 0., 1.), 5.);
  vec3 wet = ${rgb("#38544F")} * (uHorizon * .42 + sunHit * .05 + .012); // 강물 속에서 되돌아오는 탁한 빛
  wet = mix(wet, skyWhole(m, 5.), clamp(f, 0., .95));
  vec3 facet = normalize(uSun - v); // 해를 되비추는 물결의 기울기. 그런 물결이 많은 곳일수록 반짝인다
  vec2 lean = facet.xz / max(facet.y, .05) - r;
  float wide = .0022 + rough * .0075;
  wet += uSunColor * min(exp(-dot(lean, lean) / wide) * .05 / (wide * 22.) * (.04 + f), 3.) * (1. - uNight) * step(.01, uSun.y);
  if (uNight > .01) { // 건너편 불빛이 물에 길게 비친다
    float side = atan(m.x, m.z) * 60.;
    float lamp = (smoothstep(.55, .9, texture2D(uNoise, vec2(side * .021, .3)).r) * .55 + smoothstep(.6, .9, texture2D(uNoise, vec2(side * .09, .57)).g) * 1.2) * exp(-m.y * 6.5) * (.6 + .8 * smoothstep(.3, .7, r.x * 4. + .5));
    wet += mix(vec3(1., .66, .34), vec3(.7, .85, 1.), step(.5, texture2D(uNoise, vec2(side * .013, .8)).g)) * lamp * uNight * .62;
  }
  outgoingLight = mix(outgoingLight, wet, water);
}`;

// 땅이 무엇인지 cell(m) 칸으로 적어 둔다: 0 찻길, 1 포장, 2 풀, 3 물, 4 흙마당과 놀이터, 자전거길
const sortOf = (r, g, b) => (r > 127 ? 3 : b > 127 ? 2 : g > 127 ? 1 : r > 60 ? 4 : 0);
function pixelsOf(canvas, n) {
  const copy = easel();
  copy.width = copy.height = n;
  const ctx = copy.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, n, n);
  const { data } = ctx.getImageData(0, 0, n, n);
  copy.width = copy.height = 1;
  return data;
}

function kindOf(canvas, [x0, y0, span], cell) {
  const n = Math.round(span / cell), d = pixelsOf(canvas, n), out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) out[i] = sortOf(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  return (x, y) => {
    const i = Math.floor(((x - x0) / span) * n), j = n - 1 - Math.floor(((y - y0) / span) * n);
    return i < 0 || j < 0 || i >= n || j >= n ? 1 : out[j * n + i];
  };
}

// 가장자리를 몇 칸에 걸쳐 고르게 편다. 그래야 사이를 이은 줄이 물결치지 않고 곧다
function even(d, n) {
  const all = new Uint32Array(d.buffer, d.byteOffset, n * n), odd = 0xff00ff, line = new Uint32Array(n), next = new Uint32Array(n); // 네 색을 두 색씩 한 번에 셈한다
  for (const [step, first] of [[1, n], [n, 1]]) for (let j = 0; j < n; j++) {
    const from = j * first;
    let same = true;
    for (let i = 0, o = from, v = all[from]; i < n; i++, o += step) { line[i] = all[o] & odd; next[i] = (all[o] >>> 8) & odd; if (all[o] !== v) same = false; }
    if (same) continue;
    for (let i = 2, o = from + 2 * step; i < n - 2; i++, o += step) {
      const a = (line[i - 2] + line[i + 2] + (line[i - 1] + line[i + 1]) * 4 + line[i] * 6 + 0x80008) >>> 4, b = (next[i - 2] + next[i + 2] + (next[i - 1] + next[i + 1]) * 4 + next[i] * 6 + 0x80008) >>> 4;
      all[o] = (a & odd) | ((b & odd) << 8);
    }
  }
  return d;
}

// 촘촘한 종류 그림을 읽어 땅에 적는다: 무엇인지(kindAt), 찻길이 얼마나 낮은지(low, sink), 발이 얼마나 내려가는지(drop).
// 돌려주는 것은 셰이더가 쓸, 남쪽부터 적은 그림이다
function sinkRoads(ground, canvas, [x0, y0, span], ramps) {
  const n = canvas.width, cell = span / n, d = even(pixelsOf(canvas, n), n), sheet = new Uint16Array(n * n), kinds = new Uint8Array(n * n), tar = new Uint8Array(n * n), lawn = new Uint8Array(n * n), { side, sizes: [size] } = ground, wide = side + 1, inset = ground.firm ? (span - side * size) / 2 - 0.3 : 12, box = ground.box = [x0 + inset, y0 + inset, x0 + span - inset, y0 + span - inset];
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { // 그림은 북쪽부터, 적는 것은 남쪽부터다
    const at = ((n - 1 - j) * n + i) * 4, r = d[at], g = d[at + 1], b = d[at + 2];
    const dark = tar[o] = 255 - Math.min(255, r * 2.83 + g + b), most = Math.max(dark, g, b, r * 2.83);
    const wild = r > 10 && b > 240; // 숲 바닥(tour-paint.js의 WILD)
    kinds[o] = r > 127 ? 3 : dark === most ? 0 : g === most ? 1 : b === most ? (wild ? 10 : 2) : 4;
    lawn[o] = b;
    sheet[o] = (wild ? 0 : ((r * 31 + 127) / 255) << 11) | (((g * 31 + 127) / 255) << 6) | (((b * 31 + 127) / 255) << 1) | wild; // 화소마다 두 바이트. 32단계면 가장자리의 자리가 3cm 안에서 맞는다
  }
  const low = ground.low = new Float32Array(wide * wide), lies = ground.lies = new Uint8Array(side * side);
  for (let o = 0; o < low.length; o++) {
    const x = ((o % wide) - side / 2) * size, y = (Math.floor(o / wide) - side / 2) * size, t = Math.min(1, Math.max(0, Math.min(x - box[0], y - box[1], box[2] - x, box[3] - y) / 14));
    low[o] = ground.firm ? CURB : CURB * t * t * (3 - 2 * t); // 조각은 옆 조각과 이어지므로 끝까지 낮다
  }
  const part = (v, from, d) => Math.min(side - 1, Math.max(0, Math.floor((from + (v + 0.5) * cell + d) / size + side / 2)));
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) if (tar[o] > 40) for (const dy of [-0.7, 0.7]) for (const dx of [-0.7, 0.7]) lies[part(j, y0, dy) * side + part(i, x0, dx)] = 1; // 경계석 밑까지 깐다
  feel(ground, { n, x0, y0, span, kinds, tar, ramps });
  ground.curbs = outline(tar, n, x0, y0, cell, box);
  ground.lawns = outline(lawn, n, x0, y0, cell, box); // 관목을 두를 풀밭의 가장자리
  const texture = new DataTexture(sheet, n, n, RGBAFormat, UnsignedShort5551Type);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

// 땅을 발로 느끼는 셈: 무엇인지(kindAt), 찻길이 얼마나 낮은지(sink), 발이 얼마나 내려가는지(drop). ground에 low와 box가 있어야 한다
export function feel(ground, { n, x0, y0, span, kinds, tar, ramps }) {
  const cell = span / n, { low, box, sizes: [size] } = ground;
  Object.assign(ground, { felt: { n, x0, y0, span, kinds, tar, ramps } });
  ground.kindAt = (x, y) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); return i < 0 || j < 0 || i >= n || j >= n ? 1 : kinds[j * n + i] & 7; };
  ground.wildAt = (x, y) => { const i = Math.floor((x - x0) / cell), j = Math.floor((y - y0) / cell); return i >= 0 && j >= 0 && i < n && j < n && kinds[j * n + i] > 7; }; // 숲 바닥인지
  const within = (x, y) => x > box[0] && y > box[1] && x < box[2] && y < box[3];
  ground.sink = (x, y) => (within(x, y) ? ground.read(low, size, x, y) : 0);
  const slopes = new Map();
  for (const ramp of ramps) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = (Math.floor(ramp.x / 8) + i) * 10007 + Math.floor(ramp.y / 8) + j; (slopes.get(key) || slopes.set(key, []).get(key)).push(ramp); }
  ground.drop = (x, y) => {
    if (!within(x, y)) return 0;
    const u = (x - x0) / cell - 0.5, v = (y - y0) / cell - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * n + i;
    const t = (tar[o] * (1 - a) * (1 - b) + tar[o + 1] * a * (1 - b) + tar[o + n] * (1 - a) * b + tar[o + n + 1] * a * b) / 255;
    if (t < 0.4) return 0;
    let part = Math.min(1, (t - 0.4) * 6);
    for (const r of slopes.get(Math.floor(x / 8) * 10007 + Math.floor(y / 8)) || []) {
      const px = x - r.x, py = y - r.y, f = (px * r.n[0] + py * r.n[1]) / r.deep;
      if (f > 0 && f < 1.1 && Math.abs(px * r.t[0] + py * r.t[1]) < r.half) part = Math.max(0, 1 - f);
    }
    return ground.read(low, size, x, y) * part;
  };
  ground.foot = (x, y) => ground.at(x, y) - ground.drop(x, y);
}

// ── 경계석 ──────────────────────────────────────────────────

// 찻길(또는 풀밭)의 가장자리를 줄로 잇는다. 줄이 나아가는 쪽의 왼쪽이 그 안쪽이다
function outline(tar, n, x0, y0, cell, box) {
  const next = new Map(), i0 = Math.ceil((box[0] - x0) / cell), i1 = Math.floor((box[2] - x0) / cell) - 1, j0 = Math.ceil((box[1] - y0) / cell), j1 = Math.floor((box[3] - y0) / cell) - 1;
  // 칸의 네 귀(왼쪽 아래부터 시계 반대로 1, 2, 4, 8)가 찻길인지에 따라, 어느 변에서 어느 변으로 줄이 지나는지
  const PASS = { 1: "bl", 2: "rb", 3: "rl", 4: "tr", 5: "bltr", 6: "tb", 7: "tl", 8: "lt", 9: "bt", 10: "rblt", 11: "rt", 12: "lr", 13: "br", 14: "lb" };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
    const o = j * n + i, code = (tar[o] > 127) + 2 * (tar[o + 1] > 127) + 4 * (tar[o + n + 1] > 127) + 8 * (tar[o + n] > 127);
    if (code === 0 || code === 15) continue;
    const id = { b: o * 2, t: (o + n) * 2, l: o * 2 + 1, r: (o + 1) * 2 + 1 }, way = PASS[code];
    for (let k = 0; k < way.length; k += 2) next.set(id[way[k]], id[way[k + 1]]);
  }
  const spot = (id) => {
    const o = id >> 1, up = id & 1, i = o % n, j = (o - i) / n, a = tar[o], b = tar[up ? o + n : o + 1], t = (127.5 - a) / (b - a);
    return [x0 + (i + 0.5 + (up ? 0 : t)) * cell, y0 + (j + 0.5 + (up ? t : 0)) * cell];
  };
  const ends = new Set(next.values()), out = [];
  const follow = (first) => {
    const ids = [first];
    for (let id = first; next.has(id);) { const to = next.get(id); next.delete(id); ids.push(to); id = to; }
    const pts = thin(ids.map(spot), 0.05);
    let long = 0;
    for (let i = 1; i < pts.length; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (long > 2.5) out.push({ pts, loop: ids[0] === ids[ids.length - 1] });
  };
  for (const id of [...next.keys()]) if (!ends.has(id)) follow(id);
  for (const id of [...next.keys()]) if (next.has(id)) follow(id);
  return out;
}

// 곧은 줄의 가운데 점을 덜어 낸다. 줄에서 most(m)까지 벗어나도 된다
function thin(pts, most) {
  const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = pts[a], dx = pts[b][0] - ax, dy = pts[b][1] - ay, l = Math.hypot(dx, dy);
    let best = most, at = -1;
    for (let i = a + 1; i < b; i++) { const px = pts[i][0] - ax, py = pts[i][1] - ay, d = l > 0.01 ? Math.abs(px * dy - py * dx) / l : Math.hypot(px, py); if (d > best) { best = d; at = i; } }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const STONE = 0.17; // 경계석의 폭(m)

export function curbMaterial() {
  return dress(new MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -2 }), "curb", {
    uniforms: matter, vertexHead: "attribute vec3 aStone; varying vec3 vStone, vFace;", vertex: "vStone = aStone; vFace = normal;", head: `${MATTER_GLSL}\nvarying vec3 vStone, vFace;`,
    color: /* glsl */ `
      vec2 q = vStone.xy, dx = dFdx(q), dy = dFdy(q); float far = distance(cameraPosition, vAt), near = exp(-far / 26.);
      bool slope = vStone.z > .5;
      Skin a = skinOf(slope ? ${MATTER.parquet} : ${MATTER.concrete}, q, dx, dy);
      vec3 c = (slope ? ${rgb("#98928A")} : ${rgb("#A8A59E")}) * patternOf(slope ? ${MATTER.parquet} : ${MATTER.concrete}, a.color) * mix(.84, 1.08, texture2D(uNoise, vAt.xz * .21).g);
      if (!slope) { // 1m짜리 화강석. 모서리는 닳아 둥글고, 찻길 쪽은 때가 탔다
        c *= mix(1., .72 + .56 * texture2D(uNoise, vec2(q.x, q.y + vAt.y) * 2.3).a, near) * (1. + (hash(vec2(floor(q.x), 4.)) - .5) * .16);
        c *= 1. - (1. - band(q.x, .008, .992, fwidth(q.x) + 1e-4)) * .6;
        c *= mix(.62, 1., smoothstep(-.13, -.01, q.y));
        bent = normalize(vFace + vec3(0., step(q.y, 0.), 0.) * exp(q.y * 70.) + vec3(0., 0., 0.));
      }
      diffuseColor.rgb = c;`,
    light: "outgoingLight = rained(outgoingLight, vFace.y > .5 ? .7 : 0., .72);",
  });
}

function buildCurbs(ground, shape, ramps) {
  const { sizes: [size], side } = ground, HALF = (side * size) / 2, tiles = new Map();
  const tileOf = (x, y) => { const i = Math.floor(x / 128), j = Math.floor(y / 128), key = i * 1000 + j; return tiles.get(key) || tiles.set(key, { at: [], normal: [], stone: [], index: [], x: (i + 0.5) * 128, y: (j + 0.5) * 128 }).get(key); };
  const cuts = cutsOf(shape, ground).filter((c) => c.car), sunk = (x, y) => { const c = cutAt(cuts, x, y, 0.6); return c && c.low + c.fall * ((x - c.a[0]) * c.ux + (y - c.a[1]) * c.uy) < ground.at(x, y) - 0.2; };
  for (const { pts, loop } of ground.curbs) {
    // 땅의 세모가 바뀌는 자리마다 끊어 땅에 딱 붙인다
    const spots = [];
    pts.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = pts[i], dx = bx - ax, dy = by - ay, cuts = [0];
      for (const [p, d] of [[ax + HALF, dx], [ay + HALF, dy], [ax + ay + HALF * 2, dx + dy]]) {
        if (Math.abs(d) < 1e-6) continue;
        for (let k = Math.ceil(Math.min(p, p + d) / size); k <= Math.floor(Math.max(p, p + d) / size); k++) { const t = (k * size - p) / d; if (t > 0.02 && t < 0.98) cuts.push(t); }
      }
      cuts.sort((a, b) => a - b).forEach((t, k) => { if (!k || t - cuts[k - 1] > 0.01) spots.push([ax + dx * t, ay + dy * t, i]); });
    });
    spots.push([...pts[pts.length - 1], pts.length - 2]);
    const right = pts.slice(1).map((b, i) => { const l = Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]) || 1; return [(b[1] - pts[i][1]) / l, (pts[i][0] - b[0]) / l]; });
    const out = ([x, y, i], k) => { // 꺾이는 곳에서 바깥으로 벌리는 방향
      const corner = x === pts[i][0] && y === pts[i][1], before = corner ? (i ? right[i - 1] : loop ? right[right.length - 1] : right[i]) : right[i], after = k === spots.length - 1 && loop ? right[0] : right[i], d = 1 + before[0] * after[0] + before[1] * after[1];
      return d < 0.6 ? after : [(before[0] + after[0]) / d, (before[1] + after[1]) / d];
    };
    let along = 0, tile = null, last = -1;
    spots.forEach((s, k) => {
      const [x, y] = s, h = ground.at(x, y), low = h - ground.sink(x, y) - 0.05, n = out(s, k), l = Math.hypot(...n) || 1, before = spots[k - 1];
      if (before) along += Math.hypot(x - before[0], y - before[1]);
      const put = (to) => {
        const first = to.at.length / 3, bx = x + n[0] * STONE, by = y + n[1] * STONE;
        to.at.push(x, low, -y, x, h + 0.008, -y, x, h + 0.008, -y, bx, ground.at(bx, by) + 0.008, -by);
        for (const [a, b, c] of [[-n[0] / l, 0, n[1] / l], [-n[0] / l, 0, n[1] / l], [0, 1, 0], [0, 1, 0]]) to.normal.push(a, b, c);
        to.stone.push(along, low - h, 0, along, 0, 0, along, 0.001, 0, along, STONE, 0);
        return first;
      };
      if (before) {
        const mx = (x + before[0]) / 2, my = (y + before[1]) / 2, here = tileOf(mx, my);
        if (sunk(mx, my)) { tile = null; last = -1; return; }
        let from = last;
        if (here !== tile || last < 0) { // 앞 점을 이 칸에 다시 놓는다
          const [px, py] = before, ph = ground.at(px, py), pn = out(before, k - 1), pl = Math.hypot(...pn) || 1, was = along - Math.hypot(x - px, y - py), plow = ph - ground.sink(px, py) - 0.05, bx = px + pn[0] * STONE, by = py + pn[1] * STONE;
          from = here.at.length / 3;
          here.at.push(px, plow, -py, px, ph + 0.008, -py, px, ph + 0.008, -py, bx, ground.at(bx, by) + 0.008, -by);
          for (const [a, b, c] of [[-pn[0] / pl, 0, pn[1] / pl], [-pn[0] / pl, 0, pn[1] / pl], [0, 1, 0], [0, 1, 0]]) here.normal.push(a, b, c);
          here.stone.push(was, plow - ph, 0, was, 0, 0, was, 0.001, 0, was, STONE, 0);
        }
        const to = put(here);
        here.index.push(from, from + 1, to, to, from + 1, to + 1, from + 2, from + 3, to + 2, to + 2, from + 3, to + 3);
        tile = here;
        last = to;
      }
    });
  }
  for (const { x, y, t, n, half, deep } of ramps) { // 횡단보도 앞에서 찻길로 내려가는 비탈
    const to = tileOf(x, y), first = to.at.length / 3, wide = half + 0.1, normal = [-n[0] * CURB / deep, 1, n[1] * CURB / deep];
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= 4; i++) {
      const o = (i / 4 - 0.5) * 2 * wide, f = j / 3, b = f * (deep + 0.1) - 0.03, px = x + t[0] * o + n[0] * b, py = y + t[1] * o + n[1] * b;
      to.at.push(px, ground.at(px, py) - ground.sink(px, py) * Math.max(0, 1 - f * 1.07) + 0.012, -py);
      to.normal.push(...normal);
      to.stone.push(o, b, 1);
    }
    const flip = t[0] * n[1] - t[1] * n[0] < 0;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const o = first + j * 5 + i; flip ? to.index.push(o, o + 5, o + 1, o + 1, o + 5, o + 6) : to.index.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); }
  }
  const material = curbMaterial();
  const group = new Group();
  for (const { at, normal, stone, index, x, y } of tiles.values()) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("aStone", new BufferAttribute(new Float32Array(stone), 3));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.userData.at = [x, y];
    group.add(mesh);
  }
  return group;
}

// 보도블록을 놓은 쪽(반 바퀴를 0~255로)과 종류(0 거리, 85 단지의 석재, 170 공원)를 적은 그림. 블록은 가까운 길이 뻗은 쪽을 따라 놓는다
function layOf(shape, [x0, y0, span], base, n = LAY) {
  const cell = span / n, out = new Uint8Array(n * n * 2), best = new Float32Array(n * n).fill(1e9), code = (ux, uy) => Math.round(((Math.atan2(uy, ux) / Math.PI + 2) % 1) * 255);
  const sites = shape.areas.filter(([kind]) => kind === "site" || kind === "home").flatMap(([, polygons]) => polygons.map(([ring]) => ring)), parks = shape.areas.filter(([kind]) => ["park", "wood", "garden"].includes(kind)).flatMap(([, polygons]) => polygons.map(([ring]) => ring));
  for (let o = 0; o < n * n; o++) out[o * 2] = code(...base);
  for (const [rings, look] of [[parks, 170], [sites, 85]]) for (const ring of rings) { // 고리 안을 줄마다 채운다
    for (let j = 0; j < n; j++) {
      const y = y0 + (j + 0.5) * cell, hits = [];
      ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y) hits.push(ax + ((bx - ax) * (y - ay)) / (by - ay)); });
      hits.sort((a, b) => a - b);
      for (let k = 0; k + 1 < hits.length; k += 2) for (let i = Math.max(0, Math.ceil((hits[k] - x0) / cell - 0.5)); i <= Math.min(n - 1, Math.floor((hits[k + 1] - x0) / cell - 0.5)); i++) out[(j * n + i) * 2 + 1] = look;
    }
  }
  for (const { kind, width, pts, level } of shape.roads) {
    if (level) continue;
    const half = width / 2, reach = ["footway", "path", "pedestrian", "cycleway", "steps", "crossing"].includes(kind) ? 1.6 : 4.2;
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, pad = half + reach, look = code(ux, uy);
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - pad - x0) / cell)), i1 = Math.min(n - 1, Math.ceil((Math.max(a[0], b[0]) + pad - x0) / cell)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - pad - y0) / cell)), j1 = Math.min(n - 1, Math.ceil((Math.max(a[1], b[1]) + pad - y0) / cell));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
        const px = x0 + (k + 0.5) * cell - a[0], py = y0 + (j + 0.5) * cell - a[1], t = Math.min(l, Math.max(0, px * ux + py * uy)), d = Math.hypot(px - ux * t, py - uy * t) - half, o = j * n + k;
        if (d < reach && d < best[o]) { best[o] = d; out[o * 2] = look; }
      }
    });
  }
  const lane = new Float32Array(n * n).fill(1.9); // 차로 한가운데에서 옆으로 떨어진 거리를 175~255에 적는다
  for (const { pts, deck } of shape.street?.drives || []) if (!deck) pts.slice(1).forEach((b, i) => {
    const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.01) return;
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, look = code(ux, uy), t = (look / 255) * Math.PI, sign = ux * Math.cos(t) + uy * Math.sin(t) < 0 ? -1 : 1, slot = (v, from) => Math.min(n - 1, Math.max(0, Math.floor((v - from) / cell)));
    for (let j = slot(Math.min(a[1], b[1]) - 1.9, y0); j <= slot(Math.max(a[1], b[1]) + 1.9, y0); j++) for (let k = slot(Math.min(a[0], b[0]) - 1.9, x0); k <= slot(Math.max(a[0], b[0]) + 1.9, x0); k++) {
      const px = x0 + (k + 0.5) * cell - a[0], py = y0 + (j + 0.5) * cell - a[1], s = px * ux + py * uy, d = (py * ux - px * uy) * sign, o = j * n + k;
      if (s < -cell || s > l + cell || Math.abs(d) >= lane[o]) continue;
      lane[o] = Math.abs(d);
      out[o * 2] = look;
      out[o * 2 + 1] = 215 + Math.round(d * 21);
    }
  });
  const texture = new DataTexture(out, n, n, RGFormat);
  texture.magFilter = texture.minFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export const landMaterial = (uniforms, low) => dress(new MeshLambertMaterial(), "land", {
  uniforms: { ...uniforms, uLow: { value: low } }, vertexHead: "varying vec3 vUp;", vertex: "vUp = normal;", head: `#define CUTS ${uniforms.uCutA.value.length}\nuniform float uTurn;\n${LAND}`, color: LAND_COLOR, light: LAND_LIGHT,
});
export const NO_CUTS = (many = 1) => ({ uCutA: { value: Array.from({ length: many }, () => new Vector4(9e4, 9e4, 9e4 + 1, 9e4)) }, uCutB: { value: Array.from({ length: many }, () => new Vector4()) } }); // 지하보도가 없는 동네. 셰이더의 배열은 비어 있을 수 없다

// 땅의 둘레에 치마를 두른다. 옆의 성긴 땅과 높이가 조금 달라도 틈이 보이지 않는다. holds(i, j)는 그 칸에 땅이 있는지
export function skirt(geometry, side, holds = () => true, deep = 2.5) {
  const wide = side + 1, at = [...geometry.getAttribute("position").array], normal = [...geometry.getAttribute("normal").array], index = [...geometry.index.array], drop = (o) => { const n = at.length / 3; at.push(at[o * 3], at[o * 3 + 1] - deep, at[o * 3 + 2]); normal.push(...normal.slice(o * 3, o * 3 + 3)); return n; };
  for (let k = 0; k < side; k++) for (const [i, j, a, b] of [[k, 0, k, k + 1], [k, side - 1, side * wide + k + 1, side * wide + k], [0, k, (k + 1) * wide, k * wide], [side - 1, k, k * wide + side, (k + 1) * wide + side]]) if (holds(i, j)) { const c = drop(a), d = drop(b); index.push(a, c, b, b, c, d); }
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  out.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  out.setIndex(new BufferAttribute(at.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  return out;
}

// 조각 하나의 땅(tour-maker.js). 그림은 화소로, 겉면은 꼴로 돌려준다
// garden(그림): 땅이 무엇인지 적은 뒤, 화단을 그림에 찍는다
export function layPiece(shape, ground, box, fine, kinds, garden = () => {}, said = []) {
  const streets = new Streets(shape), walks = crossings(shape), { color, kind } = paintGround(shape, box, fine, kinds, walks.ramps), sheet = sinkRoads(ground, kind, box, walks.ramps);
  garden(color);
  const rows = pixelsOf(color, fine), up = new Uint8Array(rows.length), line = fine * 4;
  for (let j = 0; j < fine; j++) up.set(rows.subarray(j * line, (j + 1) * line), (fine - 1 - j) * line); // 남쪽부터
  const { side, lies } = ground, whole = landGeometry(ground);
  return { color: up, kind: sheet.image.data, lay: layOf(shape, box, shape.turn, fine).image.data, top: skirt(whole, side), road: skirt(roadGeometry(ground, whole), side, (i, j) => lies[j * side + i]), curbs: buildCurbs(ground, shape, walks.ramps), marks: layRoads(shape, ground, streets, walks, said) };
}

// garden(그림, 자리): 땅이 무엇인지 적은 뒤, 색 그림을 올리기 전에 부른다. 화단을 셈해 그림에 찍는다
export function layLand(shape, ground, renderer, garden = () => {}) {
  const SHEETS = sheetsOf(shape), streets = new Streets(shape), walks = crossings(shape), [ux, uy] = shape.turn, uniforms = { ...matter, uSeason: season.uSeason, uTurn: { value: (Math.atan2(uy, ux) / Math.PI + 2) % 1 } }, used = [];
  SHEETS.forEach(([box, size, kindSize], i) => {
    const { color, kind } = paintGround(shape, box, Math.min(size, renderer.capabilities.maxTextureSize), kindSize, i === 0 ? walks.ramps : []);
    const fine = i === 0 ? sinkRoads(ground, kind, box, walks.ramps) : null;
    if (fine) garden(color, box);
    if (i === 2) ground.farKind = kindOf(kind, box, 16);
    const sheet = (canvas, look) => {
      const texture = fine && !look ? fine : new CanvasTexture(canvas);
      if (look) texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (texture === fine) canvas.width = canvas.height = 1;
      used.push(soon(texture));
      upload(renderer); // 큰 화폭을 여러 장 쥐고 있지 않게 그리는 대로 올리고 비운다
      return { value: texture };
    };
    uniforms[`uLand${i}`] = sheet(color, true);
    uniforms[`uKind${i}`] = sheet(kind, false);
    uniforms[`uBox${i}`] = { value: new Vector3(...box) };
  });
  used.push((uniforms.uLay = { value: soon(layOf(shape, SHEETS[0][0], shape.turn)) }).value);
  uniforms.uYard = { value: new Vector4(...ground.box) };
  const cuts = cutsOf(shape, ground).map(({ a, ux, uy, from, to, half }) => [new Vector4(a[0] + ux * from, a[1] + uy * from, a[0] + ux * to, a[1] + uy * to), new Vector4(half, 0, 0, 0)]);
  if (!cuts.length) cuts.push([new Vector4(9e4, 9e4, 9e4 + 1, 9e4), new Vector4()]); // 지하보도가 없는 동네. 셰이더의 배열은 비어 있을 수 없다
  uniforms.uCutA = { value: cuts.map((c) => c[0]) };
  uniforms.uCutB = { value: cuts.map((c) => c[1]) };
  const layer = (geometry, low) => {
    const mesh = new Mesh(geometry, landMaterial(uniforms, low));
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
  const whole = landGeometry(ground), top = layer(whole, 0), road = layer(roadGeometry(ground, whole), 1), group = new Group();
  const curbs = buildCurbs(ground, shape, walks.ramps), marks = layRoads(shape, ground, streets, walks);
  group.add(top, road, curbs, marks);
  group.userData.textures = used;
  // 먼 경계석과 차선은 그리지 않는다. high면 위에서 내려다보는 중이다
  const follow = (x, y, high) => { for (const [part, far] of [[curbs, 190], [marks, 330]]) for (const mesh of part.children) { const [a, b] = mesh.userData.at; mesh.visible = high || Math.hypot(a - x, b - y) < far + 90; } };
  return { group, follow };
}
