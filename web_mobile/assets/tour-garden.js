// 3D 임장의 단지 안 조경: 석가산 폭포, 지그재그 수경, 벽천 테라스, 파빌리온, 모자이크 조형물, 코르텐강, 판석길, 정원등, 놀이터, 운동시설, 주차 경사로, 식재.
// kit = { solid, glass, water, rock, leaf, boards }, at = { x, y, h, u: [ux, uy], n: [nx, ny] } (u는 오른쪽, n은 앞 = u의 왼쪽).
// 만든 것마다 walls(막히는 선), posts(기둥: x, y, 반지름, 높이), decks(딛는 곳: 고리, 높이), lights(x, y, 높이, 세기), trees(소나무: x, y, 키), keep(나무와 풀을 비울 고리)를 돌려준다.
import { DoubleSide, MeshLambertMaterial } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae3";
import {
  add, block, board, card, cross, dice, dot, empty, keepBox, led, lerp, metal, mix3, mul, pane, place, put, RAD, rect, size, slab, stone, sub, TAU, tint, tube, unit, UP, wallBox, wood, xy,
} from "./tour-solid.js?v=20261227bangbae3";
import { paint, Pile, PILE_FRAGMENT, PILE_HEAD, PILE_VERTEX } from "./tour-world.js?v=20261227bangbae3";

function boulder(pile, center, rx, ry, rz, yaw, look, rng, { lon = 10, lat = 6, sharp = 0.24, flat = 0.24, crag = 0.14, moss = null } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const planes = Array.from({ length: 5 }, () => {
    const a = rng() * TAU, b = (rng() - 0.35) * 1.35;
    return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b), 0.66 + rng() * 0.28];
  });
  const p1 = rng() * TAU, p2 = rng() * TAU, p3 = rng() * TAU, p4 = rng() * TAU;
  const pt = (u, v) => {
    const th = u * TAU, phi = (v - 0.5) * Math.PI;
    const dx = Math.cos(th) * Math.cos(phi), dy = Math.sin(th) * Math.cos(phi), dz = Math.sin(phi);
    let r = 1 + sharp * Math.sin(th * 3 + p1) * Math.cos(phi * 2 + p2)
      + sharp * 0.55 * Math.cos(th * 5 - phi * 3 + p3)
      + crag * Math.sin(th * 7 + dz * 4 + p4);
    // 수직·사선 화강암 절리(바위 결)
    r *= 1 - 0.1 * Math.abs(Math.sin(dz * 6.5 + dx * 2.2 + p2));
    for (const [ax, ay, az, lim] of planes) {
      const d = dx * ax + dy * ay + dz * az;
      if (d > lim) r *= 1 - (d - lim) * 0.68;
    }
    let lx = dx * rx * r, ly = dy * ry * r, lz = dz * rz * r;
    if (lz < -rz * (1 - flat)) lz = -rz * (1 - flat) + (lz + rz * (1 - flat)) * 0.12;
    if (lz > rz * 0.82) lz = rz * 0.82 + (lz - rz * 0.82) * 0.4;
    return [center[0] + lx * c - ly * s, center[1] + lx * s + ly * c, center[2] + lz];
  };
  const grid = [];
  for (let j = 0; j <= lat; j++) {
    const row = [];
    for (let i = 0; i < lon; i++) row.push(pt(i / lon, j / lat));
    grid.push(row);
  }
  const top = pt(0, 1), bot = pt(0, 0);
  const putTri = (a, b, d) => {
    const n = unit(cross(sub(b, a), sub(d, a)));
    if (size(n) < 1e-6) return;
    const midZ = (a[2] + b[2] + d[2]) / 3;
    let tone = look;
    if (moss && n[2] > 0.58 && midZ > center[2] + rz * 0.12 && rng() > 0.22) tone = tint(moss, 0.86 + rng() * 0.24);
    else tone = tint(look, 0.84 + Math.max(0, n[2]) * 0.24 + (rng() - 0.5) * 0.08);
    // 비스듬히 바위 결 좌표를 넣어 stuffMaterial의 노이즈가 천연 암석 얼룩처럼 번지게 한다
    const id0 = put(pile, a, n, (a[0] + a[1]) * 1.4, a[2] * 1.8, tone);
    const id1 = put(pile, b, n, (b[0] + b[1]) * 1.4, b[2] * 1.8, tone);
    const id2 = put(pile, d, n, (d[0] + d[1]) * 1.4, d[2] * 1.8, tone);
    pile.face(id0, id1, id2);
  };
  for (let j = 1; j < lat - 1; j++) {
    for (let i = 0; i < lon; i++) {
      const i2 = (i + 1) % lon;
      putTri(grid[j][i], grid[j][i2], grid[j + 1][i2]);
      putTri(grid[j][i], grid[j + 1][i2], grid[j + 1][i]);
    }
  }
  for (let i = 0; i < lon; i++) {
    const i2 = (i + 1) % lon;
    putTri(grid[lat - 1][i], grid[lat - 1][i2], top);
    putTri(grid[1][i2], grid[1][i], bot);
  }
}

// 꺾은선을 부드러운 곡선으로 다듬어 일정 간격으로 자른다
function smoothLine(pts, step) {
  if (pts.length < 2) return pts.slice();
  const fine = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(1, Math.round(seg / (step * 0.35)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      fine.push([x, y]);
    }
  }
  const lens = [0];
  for (let i = 1; i < fine.length; i++) lens.push(lens[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const total = lens[lens.length - 1];
  const count = Math.max(1, Math.round(total / step)), out = [];
  for (let k = 0; k <= count; k++) {
    const s = (total * k) / count;
    let i = 0;
    while (i < lens.length - 2 && lens[i + 1] < s) i++;
    const t = (s - lens[i]) / Math.max(1e-6, lens[i + 1] - lens[i]);
    out.push([lerp(fine[i][0], fine[i + 1][0], t), lerp(fine[i][1], fine[i + 1][1], t)]);
  }
  return out;
}

// ── 3D 노이즈와 세분 정이십면체 바위 ────────────────────────

function hash3(ix, iy, iz) {
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const c000 = hash3(ix, iy, iz), c100 = hash3(ix + 1, iy, iz);
  const c010 = hash3(ix, iy + 1, iz), c110 = hash3(ix + 1, iy + 1, iz);
  const c001 = hash3(ix, iy, iz + 1), c101 = hash3(ix + 1, iy, iz + 1);
  const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
  const x00 = lerp(c000, c100, u), x10 = lerp(c010, c110, u);
  const x01 = lerp(c001, c101, u), x11 = lerp(c011, c111, u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1;
}

function fbm3(x, y, z) {
  return noise3(x, y, z) * 0.56 + noise3(x * 2.07 + 17.3, y * 2.07 - 9.1, z * 2.07 + 5.7) * 0.29
    + noise3(x * 4.21 - 6.4, y * 4.21 + 13.8, z * 4.21 - 11.2) * 0.15;
}

const ICO_CACHE = [];
function icoSphere(divs) {
  if (ICO_CACHE[divs]) return ICO_CACHE[divs];
  const phi = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ].map(unit);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let s = 0; s < divs; s++) {
    const mid = new Map(), next = [];
    const getMid = (a, b) => {
      const k = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (mid.has(k)) return mid.get(k);
      const id = verts.length;
      verts.push(unit(add(verts[a], verts[b])));
      mid.set(k, id);
      return id;
    };
    for (const [a, b, c] of faces) {
      const ab = getMid(a, b), bc = getMid(b, c), ca = getMid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  return (ICO_CACHE[divs] = { verts, faces });
}

// 세분 정이십면체에 다중 노이즈·비스듬한 층리·갈라진 틈을 입히고, 방향은 매끈하게 섞되 모서리만 살린 바위
function cragRock(pile, center, rx, ry, rz, yaw, look, rng, {
  divs = 2, waterY = 0.28, moss = 0.8, kind = 0, flat = 0.24, crag = 0.25,
} = {}) {
  const { verts, faces } = icoSphere(divs);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ox = rng() * 60 - 30, oy = rng() * 60 - 30, oz = rng() * 60 - 30;
  // 비스듬한 층리(결) 축과 갈라진 틈(절리) 평면
  const dipAng = kind === 1 ? 0.18 + rng() * 0.12 : 0.48 + rng() * 0.34;
  const dipYaw = rng() * TAU;
  const strata = unit([Math.cos(dipYaw) * Math.sin(dipAng), Math.sin(dipYaw) * Math.sin(dipAng), Math.cos(dipAng)]);
  const fissures = Array.from({ length: kind === 2 ? 1 : 4 }, () => {
    const a = rng() * TAU, b = kind === 0 ? (rng() - 0.5) * 0.65 : (rng() - 0.4) * 0.9;
    return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b), (rng() - 0.5) * 0.55];
  });
  const facets = Array.from({ length: kind === 0 ? 5 : kind === 1 ? 3 : 1 }, () => {
    const a = rng() * TAU, b = (rng() - 0.32) * 1.15;
    return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b), kind === 0 ? 0.62 + rng() * 0.22 : 0.70 + rng() * 0.20];
  });

  const pts = [], crevices = [];
  for (const [dx, dy, dz] of verts) {
    const nMacro = fbm3(dx * 1.75 + ox, dy * 1.75 + oy, dz * 1.75 + oz);
    const nMid = noise3(dx * 3.4 - oy, dy * 3.4 + oz, dz * 3.4 - ox);
    const nFine = noise3(dx * 6.2 + oz, dy * 6.2 - ox, dz * 6.2 + oy);
    const st = dx * strata[0] + dy * strata[1] + dz * strata[2];
    // 절벽 바위(kind=0)는 계단식 층리 단차가 뚜렷하게, 물가 황갈색 바위(kind=1)는 풍화된 거친 화강암 결
    const wave1 = Math.sin(st * (kind === 0 ? 8.8 : 5.2) + nMacro * 2.2);
    const stepStrata = Math.sign(wave1) * Math.pow(Math.abs(wave1), 0.72);
    const layer = kind === 0
      ? stepStrata * 0.095 + Math.sin(st * 18.5 + nMid * 1.8) * 0.036
      : stepStrata * 0.042 + nMid * 0.048;
    let r = 1 + nMacro * crag + nMid * (crag * 0.38) + nFine * (crag * 0.16) + layer;
    // 완만한 암석 절단면 (각진 절리감은 살리되 종이접기처럼 꺾이지 않게)
    for (const [ax, ay, az, lim] of facets) {
      const d = dx * ax + dy * ay + dz * az;
      if (d > lim) {
        const ex = d - lim;
        r -= (ex * ex) / (ex + 0.14) * (kind === 0 ? 0.68 : 0.44);
      }
    }
    // 갈라진 틈 (안쪽으로 패이며 crevice 값에 기록)
    let crev = Math.max(0, -nMacro * 0.45 - nMid * 0.28);
    for (const [ax, ay, az, off] of fissures) {
      const dist = Math.abs(dx * ax + dy * ay + dz * az - off + nMacro * 0.15);
      const cut = Math.exp(-(dist * dist) / (kind === 0 ? 0.010 : 0.015));
      r -= cut * (kind === 0 ? 0.17 : 0.09);
      crev = Math.max(crev, cut);
    }
    let lx = dx * rx * r, ly = dy * ry * r, lz = dz * rz * r;
    if (lz < -rz * (1 - flat)) lz = -rz * (1 - flat) + (lz + rz * (1 - flat)) * 0.14;
    if (kind === 1 && lz > rz * 0.74) lz = rz * 0.74 + (lz - rz * 0.74) * 0.38;
    pts.push([center[0] + lx * c - ly * s, center[1] + lx * s + ly * c, center[2] + lz]);
    crevices.push(Math.min(1, crev));
  }

  // 면 방향과 꼭짓점 평균 방향을 구해 매끈하게 섞되, 꺾임이 큰 모서리만 살린다
  const fNorms = [], vSum = verts.map(() => [0, 0, 0]);
  for (const [a, b, d] of faces) {
    const raw = cross(sub(pts[b], pts[a]), sub(pts[d], pts[a]));
    const fn = unit(raw);
    fNorms.push(fn);
    vSum[a] = add(vSum[a], raw);
    vSum[b] = add(vSum[b], raw);
    vSum[d] = add(vSum[d], raw);
  }
  const vNorms = vSum.map(unit);
  const creaseCos = kind === 0 ? 0.87 : kind === 1 ? 0.82 : 0.65;
  for (let f = 0; f < faces.length; f++) {
    const [ia, ib, id] = faces[f], fn = fNorms[f];
    if (size(fn) < 1e-6) continue;
    const ids = [ia, ib, id].map((vi) => {
      const vn = vNorms[vi], sharp = dot(fn, vn) < creaseCos;
      const nrm = unit(mix3(vn, fn, sharp ? 0.78 : 0.14));
      return put(pile, pts[vi], nrm, waterY, crevices[vi], look, moss, kind);
    });
    pile.face(ids[0], ids[1], ids[2]);
  }
}

// ── 바위 전용 재질 (삼방향 노이즈, 층리 줄무늬, 이끼, 물가 40cm 젖음) ─

const SMOOTH_VHEAD = `attribute vec4 aWall, aLook; varying vec4 vWall, vLook; varying vec3 vFace;`;
const SMOOTH_FHEAD = `varying vec4 vWall, vLook; varying vec3 vFace;`;

const ROCK_HEAD = /* glsl */ `
${SMOOTH_FHEAD}
float wetness = 0.;
vec4 triNoise(vec3 p, vec3 tw) {
  return texture2D(uNoise, p.yz) * tw.x + texture2D(uNoise, p.xz) * tw.y + texture2D(uNoise, p.xy) * tw.z;
}`;

const ROCK_COLOR = /* glsl */ `
vec3 rn = normalize(vFace);
vec3 tw = pow(abs(rn), vec3(4.));
tw /= (tw.x + tw.y + tw.z + 1e-4);
float waterY = vWall.x, crev = clamp(vWall.y, 0., 1.), mossAllow = clamp(vWall.z, 0., 1.), kind = vWall.w;
vec4 nCoarse = triNoise(vAt * .28, tw);
vec4 nMid = triNoise(vAt * .88 + nCoarse.rgb * .22, tw);
vec4 nFine = triNoise(vAt * 3.4, tw);
vec4 nMicro = triNoise(vAt * 7.8, tw);
// 비스듬한 암석 층리(결) 줄무늬와 밝은 석영 맥 (사진 06·19의 뚜렷한 회백색·암회색 줄무늬!)
vec3 sp = vec3(vAt.x * .58 + vAt.y * .92, vAt.y * 1.65 - vAt.z * .56, vAt.z * .64 + vAt.x * .48);
float band1 = triNoise(sp * vec3(.36, 1.25, .36) + nCoarse.rgb * .28, tw).g;
float band2 = triNoise(sp * vec3(.82, 2.35, .82) + nMid.rgb * .18, tw).r;
float strata = smoothstep(.24, .82, band1 * .65 + band2 * .35);
float vein = smoothstep(.70, .92, band2) * (1. - step(.5, kind));
float ridge = pow(1. - abs(nMid.g * 2. - 1.), 4.6);
float microCrack = pow(1. - abs(nFine.r * 2. - 1.), 6.0);
float crack = clamp(crev * .74 + ridge * (kind < .5 ? .62 : .42) + microCrack * .28, 0., 1.);
vec3 col = vLook.rgb;
// 굵은 얼룩 + 비스듬한 줄무늬 + 고운 화강암 알갱이
col *= mix(.72, 1.24, nCoarse.r);
col = mix(col * vec3(.90, .93, 1.00), col * vec3(1.10, 1.02, .90), nCoarse.b);
col *= mix(kind < .5 ? .64 : .78, kind < .5 ? 1.34 : 1.18, strata);
col = mix(col, col * 1.44 + vec3(.08, .08, .07), vein * .54);
col *= mix(kind < .5 ? .72 : .68, kind < .5 ? 1.26 : 1.28, nFine.a * .60 + nMicro.a * .40);
col *= 1. - crack * (kind < .5 ? .58 : .46);
// 위를 보는 면의 이끼 패치 (자연스런 짙은 숲이끼)
float hWater = vAt.y - waterY;
float upMask = smoothstep(.46, .78, rn.y);
float mossPatch = smoothstep(.42, .68, nCoarse.b * .58 + nMid.r * .42);
float mossAmt = upMask * mossPatch * smoothstep(.28, .62, hWater) * mossAllow * (1. - crack * .55);
vec3 mossCol = mix(vec3(.13, .20, .07), vec3(.24, .32, .11), nFine.g) * mix(.82, 1.18, nMicro.a);
col = mix(col, mossCol, mossAmt * .88);
// 물과 만나는 아래 40cm(및 폭포 뒷벽) 젖은 암석 띠
float wetLine = .40 + (nCoarse.r - .5) * .10;
float bandWet = 1. - smoothstep(wetLine - .12, wetLine + .03, hWater);
wetness = clamp(max(bandWet, vLook.a * .75), 0., 1.);
col *= mix(1., .44, wetness);
diffuseColor.rgb = col;
// 거친 암석 표면 요철 방향 (바위가 매끈한 찰흙처럼 보이지 않게!)
float roughScale = kind < .5 ? .34 : .36;
vec3 bump = (vec3(nMid.r - .5, nMid.g - .5, nMid.b - .5) * roughScale + vec3(nFine.r - .5, nFine.g - .5, nFine.b - .5) * .22) * (1. - mossAmt * .65);
bent = normalize(rn + bump);`;

const ROCK_LIGHT = /* glsl */ `
if (wetness > .02) {
  vec3 v = normalize(vAt - cameraPosition), n = normalize(dot(bent, bent) > .01 ? bent : vFace), r = reflect(v, n);
  float fres = .04 + .96 * pow(1. - abs(dot(v, n)), 4.);
  float spec = pow(max(dot(r, uSun), 0.), 42.);
  r.y = abs(r.y) + .05;
  outgoingLight = mix(outgoingLight, skyWhole(normalize(r), 2.0) * .68, clamp(fres * .24 * wetness, 0., .24));
  outgoingLight += uSunColor * spec * .13 * wetness;
}`;

// 산에 흩어 놓는 바위의 꼴 하나. 반지름이 1쯤이고, 같은 seed면 divs가 달라도 같은 바위다
export function crag(seed, divs) {
  const pile = new Pile(1000);
  cragRock(pile, [0, 0, 0], 1, 0.82, 0.72, 0, paint("#91897C"), dice(seed), { divs, waterY: -99, moss: 0.45, kind: 1, crag: 0.34, flat: 0.2 });
  return pile.geometry();
}

export function rockMaterial(herd = false) { // herd: 같은 꼴을 돌려 가며 여럿 놓을 때
  return dress(new MeshLambertMaterial(), herd ? "wild_rock" : "garden_rock", {
    vertexHead: SMOOTH_VHEAD,
    vertex: PILE_VERTEX + (herd ? "vFace = normalize(mat3(instanceMatrix) * normal);" : ""),
    head: ROCK_HEAD,
    color: ROCK_COLOR,
    light: ROCK_LIGHT,
  });
}

// ── 풀·식재 재질 (양면, 바람 흔들림, 햇빛 투과) ────────────

const LEAF_VHEAD = /* glsl */ `
attribute vec4 aWall, aLook;
uniform float uTime;
varying vec4 vWall, vLook;
varying vec3 vFace;`;

const LEAF_VERTEX = /* glsl */ `
vWall = aWall;
vLook = aLook;
vFace = normal;
float sway = aWall.x * aWall.x * max(aLook.a, 0.);
if (sway > .001) {
  vec3 wp = (modelMatrix * vec4(transformed, 1.)).xyz;
  float gust = sin(uTime * 1.65 + wp.x * .38 + wp.z * .31 + aWall.y) * .65
             + sin(uTime * 3.15 + wp.x * .95 - wp.z * .72 + aWall.y * 1.7) * .35;
  transformed.x += gust * .068 * sway;
  transformed.z += cos(uTime * 1.45 + wp.z * .42 + aWall.y * 1.3) * .046 * sway;
  transformed.y -= abs(gust) * .018 * sway;
}`;

const LEAF_COLOR = /* glsl */ `
float tAlong = clamp(vWall.x, 0., 1.);
float across = abs(vWall.w);
float n = texture2D(uNoise, vAt.xz * .85 + vAt.y * .45).g;
float vein = 1. + .08 * smoothstep(.22, .0, across) * step(.05, across);
float rootAO = mix(.74, 1.04, smoothstep(.0, .28, tAlong));
diffuseColor.rgb = vLook.rgb * mix(.88, 1.12, n) * vein * rootAO;`;

const LEAF_LIGHT = /* glsl */ `
vec3 vDir = normalize(vAt - cameraPosition);
float backSun = pow(max(dot(vDir, uSun), 0.), 2.4);
float wrap = max(dot(normalize(vFace), uSun) * .5 + .5, 0.);
float trans = clamp(vWall.z, 0., 1.) * (.35 + .65 * clamp(vWall.x, 0., 1.));
outgoingLight += diffuseColor.rgb * uSunColor * (backSun * .52 + wrap * .11) * vec3(1.16, 1.10, .66) * trans * (1. - uNight);`;

export function leafMaterial() {
  return dress(new MeshLambertMaterial({ side: DoubleSide }), "garden_leaf", {
    vertexHead: LEAF_VHEAD,
    vertex: LEAF_VERTEX,
    head: SMOOTH_FHEAD,
    color: LEAF_COLOR,
    light: LEAF_LIGHT,
  });
}

// ── 풀·수생식물·이끼언덕 (kit.leaf에 담는다) ────────────────

function leafBlade(lp, base, dir2, tall, wBase, wMid, reach, drop, colBase, colTip, {
  segs = 1, sway = 0.8, trans = 0.7, phase = 0, cup = 0,
} = {}) {
  const side = [-dir2[1], dir2[0], 0];
  const steps = segs === 2 ? [0, 0.38, 0.74, 1] : [0, 0.52, 1];
  const ws = segs === 2 ? [wBase, wMid, wMid * 0.58, 0] : [wBase, wMid, 0];
  const rowIds = [];
  for (let k = 0; k < steps.length; k++) {
    const t = steps[k];
    const rOut = reach * Math.pow(t, 1.25);
    const z = tall * (t - drop * t * t * t);
    const c = [base[0] + dir2[0] * rOut, base[1] + dir2[1] * rOut, base[2] + z];
    const dz = tall * (1 - 3 * drop * t * t), dr = reach * 1.25 * Math.pow(Math.max(t, 0.05), 0.25);
    const tang = unit([dir2[0] * dr, dir2[1] * dr, dz]);
    const nrm = unit(cross(side, tang));
    const col = [lerp(colBase[0], colTip[0], Math.pow(t, 0.85)), lerp(colBase[1], colTip[1], Math.pow(t, 0.85)), lerp(colBase[2], colTip[2], Math.pow(t, 0.85)), sway];
    if (k === steps.length - 1) {
      rowIds.push([put(lp, c, nrm, 1, phase, col, trans, 0)]);
    } else {
      const hw = ws[k] * 0.5;
      const lift = [0, 0, cup * hw];
      const pL = add(sub(c, mul(side, hw)), lift), pR = add(add(c, mul(side, hw)), lift);
      rowIds.push([
        put(lp, pL, nrm, t, phase, col, trans, -1),
        put(lp, pR, nrm, t, phase, col, trans, 1),
      ]);
    }
  }
  for (let k = 0; k < steps.length - 2; k++) {
    lp.quad(rowIds[k][0], rowIds[k][1], rowIds[k + 1][1], rowIds[k + 1][0]);
  }
  const last = rowIds.length - 2;
  lp.face(rowIds[last][0], rowIds[last][1], rowIds[last + 1][0]);
}

export function plants(kit, spots) {
  const lp = kit.leaf || kit.solid, out = empty();
  if (!spots || !spots.length) return out;
  spots.forEach(([x, y, h, kind, scale = 1], idx) => {
    const rng = dice(101 + idx * 37 + Math.round(x * 13 + y * 29));
    const phase = rng() * TAU;
    if (kind === "억새") {
      // 1.2m 억새: 분수처럼 풍성하게 휘는 가는 잎 40가닥(3삼각형씩 = 120) + 휘는 은빛 이삭 6줄기(5삼각형씩 = 30) = 150삼각형
      const cBase = paint("#3E5822"), cTipA = paint("#C5D686"), cTipB = paint("#DFE5A8");
      const pBase = paint("#9E9E7A"), pTip = paint("#F2EEE0");
      for (let i = 0; i < 40; i++) {
        const outer = i >= 12;
        const ang = (i / 40) * TAU + (rng() - 0.5) * 0.45;
        const rad = Math.sqrt(rng()) * 0.16 * scale;
        const dir = [Math.cos(ang), Math.sin(ang)];
        const tall = (outer ? 0.68 + rng() * 0.48 : 0.96 + rng() * 0.34) * scale;
        const reach = (outer ? 0.58 + rng() * 0.46 : 0.32 + rng() * 0.32) * scale;
        const drop = outer ? 0.74 + rng() * 0.28 : 0.48 + rng() * 0.22;
        const tip = i % 3 === 0 ? cTipB : cTipA;
        leafBlade(lp, [x + dir[0] * rad, y + dir[1] * rad, h - 0.02], dir, tall, 0.042 * scale, 0.032 * scale, reach, drop, cBase, tip, {
          segs: 1, sway: 1.0, trans: 0.96, phase: phase + rng() * 1.1,
        });
      }
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + rng() * 0.65, rad = rng() * 0.10 * scale;
        const dir = [Math.cos(ang), Math.sin(ang)];
        const tall = (1.16 + rng() * 0.24) * scale, reach = (0.48 + rng() * 0.28) * scale;
        leafBlade(lp, [x + dir[0] * rad, y + dir[1] * rad, h - 0.01], dir, tall, 0.012 * scale, 0.048 * scale, reach, 0.72 + rng() * 0.18, pBase, pTip, {
          segs: 2, sway: 1.18, trans: 0.96, phase: phase + i * 0.6, cup: 0.12,
        });
      }
    } else if (kind === "맥문동") {
      // 0.3m 맥문동: 짙은 녹색 둥글게 퍼지는 잎 28가닥(3삼각형씩 = 84삼각형)
      const cBase = paint("#1E3818"), cTip = paint("#527A33");
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * TAU + (rng() - 0.5) * 0.4;
        const rad = Math.sqrt(rng()) * 0.15 * scale;
        const dir = [Math.cos(ang), Math.sin(ang)];
        const tall = (0.28 + rng() * 0.14) * scale, reach = (0.26 + rng() * 0.19) * scale;
        leafBlade(lp, [x + dir[0] * rad, y + dir[1] * rad, h - 0.015], dir, tall, 0.042 * scale, 0.032 * scale, reach, 0.64 + rng() * 0.24, cBase, cTip, {
          segs: 1, sway: 0.42, trans: 0.64, phase: phase + rng() * 0.7,
        });
      }
    } else if (kind === "비비추") {
      // 0.35m 비비추: 넓은 잎 18장(5삼각형씩 = 90삼각형)
      const cBase = paint("#274621"), cTipA = paint("#709640"), cTipB = paint("#88AC4E");
      for (let i = 0; i < 18; i++) {
        const outer = i >= 6;
        const ang = (i / 18) * TAU * 1.618 + rng() * 0.4;
        const rad = (outer ? 0.09 : 0.03) * scale;
        const dir = [Math.cos(ang), Math.sin(ang)];
        const tall = (outer ? 0.28 + rng() * 0.12 : 0.38 + rng() * 0.12) * scale;
        const reach = (outer ? 0.35 + rng() * 0.16 : 0.20 + rng() * 0.10) * scale;
        leafBlade(lp, [x + dir[0] * rad, y + dir[1] * rad, h - 0.015], dir, tall, 0.050 * scale, 0.17 * scale, reach, outer ? 0.56 : 0.34, cBase, i % 3 === 0 ? cTipB : cTipA, {
          segs: 2, sway: 0.36, trans: 0.70, phase: phase + rng() * 0.5, cup: 0.20,
        });
      }
    } else if (kind === "옥잠") {
      // 물가의 넓은 잎(수련·연잎형 수생 군락, 사진 06 중앙!): 18장(5삼각형씩 = 90삼각형)
      const cBase = paint("#203F1E"), cTip = paint("#6E9A42");
      for (let i = 0; i < 18; i++) {
        const floating = i < 7;
        const ang = (i / 18) * TAU * 1.618 + rng() * 0.45;
        const rad = (floating ? 0.20 + rng() * 0.30 : 0.06 + rng() * 0.16) * scale;
        const dir = [Math.cos(ang), Math.sin(ang)];
        const tall = (floating ? 0.09 + rng() * 0.08 : 0.44 + rng() * 0.36) * scale;
        const reach = (floating ? 0.38 + rng() * 0.18 : 0.28 + rng() * 0.20) * scale;
        leafBlade(lp, [x + dir[0] * rad, y + dir[1] * rad, h - 0.02], dir, tall, 0.064 * scale, 0.24 * scale, reach, floating ? 0.76 : 0.38, cBase, cTip, {
          segs: 2, sway: floating ? 0.14 : 0.50, trans: 0.76, phase: phase + rng() * 0.6, cup: 0.24,
        });
      }
    } else {
      // 이끼언덕: 부드러운 12각 납작 초록 둔덕(36삼각형) + 둥글게 감싸는 작은 잎 24장(72삼각형) = 108삼각형
      const rx = (0.64 + rng() * 0.22) * scale, ry = (0.54 + rng() * 0.20) * scale, rz = (0.12 + rng() * 0.05) * scale;
      const yaw = rng() * TAU, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const cEdge = paint("#28401A"), cMid = paint("#3E5E23"), cTop = paint("#567A2F");
      const rings = 2, sides = 12, grid = [];
      const topId = put(lp, [x, y, h + rz], UP, 1, phase, [cMid[0], cMid[1], cMid[2], 0], 0.28, 0);
      for (let j = 1; j <= rings; j++) {
        const t = j / rings, row = [];
        const upF = Math.cos(t * Math.PI * 0.5), radF = Math.sin(t * Math.PI * 0.5);
        for (let i = 0; i < sides; i++) {
          const ang = (i / sides) * TAU;
          const bump = 1 + 0.10 * Math.sin(ang * 3 + phase) + 0.07 * Math.cos(ang * 5 - phase);
          const lx = Math.cos(ang) * rx * radF * bump, ly = Math.sin(ang) * ry * radF * bump;
          const wx = x + lx * cs - ly * sn, wy = y + lx * sn + ly * cs;
          const wz = h - 0.04 + (rz + 0.04) * Math.pow(upF, 0.78);
          const nrm = unit([Math.cos(ang) * radF * 0.45, Math.sin(ang) * radF * 0.45, Math.max(0.45, upF)]);
          const col = [lerp(cEdge[0], cMid[0], upF), lerp(cEdge[1], cMid[1], upF), lerp(cEdge[2], cMid[2], upF), 0];
          row.push(put(lp, [wx, wy, wz], nrm, upF, phase, col, 0.28, 0));
        }
        grid.push(row);
      }
      for (let i = 0; i < sides; i++) lp.face(topId, grid[0][i], grid[0][(i + 1) % sides]);
      for (let i = 0; i < sides; i++) {
        const i2 = (i + 1) % sides;
        lp.quad(grid[0][i], grid[1][i], grid[1][i2], grid[0][i2]);
      }
      for (let i = 0; i < 24; i++) {
        const ang = i * 2.39996 + phase, rf = Math.sqrt((i + 0.5) / 24) * 0.88;
        const lx = Math.cos(ang) * rx * rf, ly = Math.sin(ang) * ry * rf;
        const px = x + lx * cs - ly * sn, py = y + lx * sn + ly * cs;
        const pz = h + rz * Math.max(0.08, Math.cos(rf * Math.PI * 0.48)) - 0.015;
        const dir = [Math.cos(ang + (rng() - 0.5) * 0.6), Math.sin(ang + (rng() - 0.5) * 0.6)];
        leafBlade(lp, [px, py, pz], dir, (0.13 + rng() * 0.09) * scale, 0.086 * scale, 0.118 * scale, (0.16 + rng() * 0.12) * scale, 0.84 + rng() * 0.16, cMid, cTop, {
          segs: 1, sway: 0.16, trans: 0.46, phase: phase + i * 0.35,
        });
      }
    }
  });
  return out;
}

// ── 물 재질 (고인 물 + 폭포·물안개·동심원 물결 + 벽천 + 밤 청색 조명) ─

const WATER_COLOR = /* glsl */ `
float mode = vLook.a;
bool falling = mode < -.1;
bool ripple = !falling && mode > .5;
float blueGlow = clamp(vWall.z, 0., 1.2);
float depthHint = vWall.w;
float foam = 0., waterAlpha = .64;
vec3 waterBase = vLook.rgb;
vec3 wn = normalize(vFace);

if (!falling) {
  vec2 uv1 = vWall.xy * .24 + vec2(uTime * .055, -uTime * .038);
  vec2 uv2 = vWall.xy * .58 + vec2(-uTime * .072, uTime * .061);
  float n1 = texture2D(uNoise, uv1).r;
  float n2 = texture2D(uNoise, uv2).g;
  float n3 = texture2D(uNoise, vWall.xy * .96 + vec2(uTime * .04, uTime * .08)).b;
  if (depthHint > 2.2) {
    // 폭포 아래 피어오르는 부드러운 흰 물안개
    float mistP = clamp((depthHint - 2.2) * 1.4, 0., 1.);
    float wisp1 = texture2D(uNoise, vWall.xy * .52 + vec2(uTime * .05, -uTime * .28)).r;
    float wisp2 = texture2D(uNoise, vWall.xy * 1.15 + vec2(-uTime * .07, -uTime * .44)).g;
    float puff = smoothstep(.22, .78, wisp1 * .55 + wisp2 * .45);
    foam = clamp(mistP * puff, 0., 1.);
    waterBase = mix(vec3(.82, .89, .93), vec3(.95, .96, .97), foam);
    waterAlpha = clamp(mistP * (.18 + .44 * puff), 0., .60);
  } else if (ripple) {
    // 폭포 아래에서 둥글게 퍼져 나가는 자연스런 동심원 물결
    float rad = vWall.x, ang = vWall.y;
    float nr = texture2D(uNoise, vec2(rad * .52, ang * .45) + vec2(-uTime * .08, uTime * .04)).r;
    float nBreak = texture2D(uNoise, vAt.xz * .82 + vec2(uTime * .04, -uTime * .06)).g;
    float wave = sin(rad * 10.5 - uTime * 4.4 + nr * 1.9);
    float fade = smoothstep(.55, 1.05, rad) * (1. - smoothstep(2.0, 4.9, rad));
    float slope = cos(rad * 10.5 - uTime * 4.4 + nr * 1.9) * fade;
    wn = normalize(vFace + vec3(cos(ang) * slope * .36, 0., -sin(ang) * slope * .36));
    bent = wn;
    float crest = smoothstep(.46, .92, wave) * fade * smoothstep(.14, .68, nBreak);
    foam = crest * .58;
    waterBase = mix(vLook.rgb, vec3(.92, .95, .97), foam);
    waterAlpha = clamp(fade * (.15 + .48 * crest), 0., .58);
  } else {
    wn = normalize(vFace + vec3((n1 - .5) * .18 + (n2 - .5) * .12, 0., (n2 - .5) * .18 - (n3 - .5) * .12));
    bent = wn;
    float caustic = smoothstep(.52, .86, n2 * .6 + n3 * .4) * (1. - uNight * .75) * (1. - clamp(depthHint, 0., 1.) * .5);
    waterBase = mix(waterBase, waterBase * 1.48 + vec3(.08, .11, .06), caustic * .46);
    if (depthHint > 1.3) { // 부드러운 거품 분수와 낙수 거품 띠
      float radial = clamp((depthHint - 1.3) * 1.2, 0., 1.);
      float puff = smoothstep(.22, .82, n2 * .52 + n3 * .48);
      foam = clamp(radial * (.42 + .58 * puff), 0., 1.);
      waterBase = mix(vec3(.68, .80, .86), vec3(.91, .94, .95), foam);
      waterAlpha = mix(.10, .82, foam);
    } else {
      waterAlpha = mix(.34, .74, clamp(depthHint, 0., 1.));
    }
  }
} else {
  // 떨어지는 물: 아래로 흐르는 흰 물줄기와 바위 턱 거품 / 흑색 계단 벽천 가로 물보라 띠
  float speed = 1.55 + clamp(-mode, 0., 2.) * .45;
  vec2 s1 = vec2(vWall.x * 1.55, vWall.y * .24 + uTime * speed);
  vec2 s2 = vec2(vWall.x * 3.90 + .31, vWall.y * .52 + uTime * speed * 1.35);
  float str1 = texture2D(uNoise, s1).r;
  float str2 = texture2D(uNoise, s2).g;
  float fine = texture2D(uNoise, vec2(vWall.x * 6.8, vWall.y * .92 + uTime * speed * 1.75)).a;
  float streak = smoothstep(.22, .80, str1 * .55 + str2 * .45);
  float stepped = step(1.05, depthHint);
  float ledgeBoost = (1. - stepped) * smoothstep(.45, .95, depthHint) * .48;
  float stepBand = pow(.5 + .5 * sin(vWall.y * 34.5 + str1 * 2.2), 2.4);
  float trickle = smoothstep(.32, .78, str2 * .65 + fine * .35);
  foam = clamp(mix(streak * .74 + fine * .34 + ledgeBoost, .22 + stepBand * .66 + trickle * .36, stepped), 0., 1.);
  waterBase = mix(vLook.rgb, vec3(.91, .94, .96), foam * .92);
  waterAlpha = mix(stepped > .5 ? .24 : .32, .94, foam);
  bent = normalize(vFace + vec3((str2 - .5) * .24, (str1 - .5) * .18, (fine - .5) * .24));
}
diffuseColor = vec4(waterBase, waterAlpha);`;

const WATER_LIGHT = /* glsl */ `
vec3 viewDir = normalize(vAt - cameraPosition);
vec3 wNorm = normalize(dot(bent, bent) > .01 ? bent : vFace);
vec3 refl = reflect(viewDir, wNorm);
float fres = .06 + .94 * pow(1. - abs(dot(viewDir, wNorm)), 4.);
float sunSpec = pow(max(dot(refl, uSun), 0.), falling ? 48. : 210.);
refl.y = abs(refl.y) + .025;
vec3 env = skyWhole(normalize(refl), falling ? 1.8 : .7);
if (!falling) {
  if (depthHint > 2.2) {
    outgoingLight += vec3(.88, .92, .95) * foam * (.25 + .22 * (1. - uNight));
    outgoingLight += vec3(.18, .54, .98) * uNight * blueGlow * .75;
  } else {
    outgoingLight = mix(outgoingLight, env * .94, clamp(fres * (1. - foam * .75) * (ripple ? .55 : .9), 0., .9));
    outgoingLight += uSunColor * sunSpec * (1. - foam * .55) * .76;
    if (depthHint <= 1.3 && !ripple) diffuseColor.a = clamp(max(diffuseColor.a, fres * .86), .26, .95);
    vec3 poolGlow = vec3(.14, .50, .98) * uNight * (blueGlow * 1.12 + clamp(mode, 0., 1.) * .18);
    outgoingLight += poolGlow * (.8 + .2 * sin(uTime * 2.4 + vWall.x * 2.1));
  }
} else {
  outgoingLight = mix(outgoingLight, env * .88, clamp(fres * .38 * (1. - foam * .45), 0., .5));
  outgoingLight += uSunColor * sunSpec * .42 + vec3(.88, .92, .95) * foam * (.22 + .24 * (1. - uNight));
  outgoingLight += vec3(.20, .56, .99) * uNight * blueGlow * (.72 + .28 * foam);
}`;

export function waterMaterial() {
  return dress(new MeshLambertMaterial({ transparent: true, depthWrite: false, side: DoubleSide }), "garden_water", {
    vertexHead: PILE_HEAD,
    vertex: PILE_VERTEX,
    head: PILE_FRAGMENT,
    color: WATER_COLOR,
    light: WATER_LIGHT,
  });
}

// ── 1. 석가산 폭포와 연못 (사진 06, 13, 19, 14000삼각형 이내) ─

export function rockFalls(kit, at, { wide = 22, deep = 16, seed = 3 } = {}) {
  const p = kit.solid, rPile = kit.rock || kit.solid, w = kit.water;
  const F = place(at), { U, N } = F, out = empty(), rng = dice(seed);
  const sx = wide / 22, sy = deep / 16, waterZ = 0.28, waterY = (at.h || 0) + waterZ;

  // 1) 연못 바닥 + 맑은 물속 자갈·물가 자갈 (0.1~0.4m)
  const pondPts = [
    [9.4, -5.6], [3.0, -6.4], [-3.8, -6.2], [-9.2, -4.6], [-9.6, 0.8],
    [-7.6, 5.4], [-1.4, 6.2], [5.4, 5.8], [9.4, 3.2], [9.8, -1.8],
  ].map(([a, b]) => F.P(a * sx, b * sy, 0.02));
  card(p, pondPts, UP, paint("#48533D"));

  const cobbleCols = [paint("#827B6A"), paint("#6E6F60"), paint("#92836C"), paint("#63695C"), paint("#7A7464")];
  // 물속 바닥 자갈 (24개, sub=0 각 20삼각형 = 480)
  for (let i = 0; i < 24; i++) {
    const a = lerp(-4.8, 5.8, rng()) * sx, b = lerp(-3.8, 4.8, rng()) * sy;
    cragRock(rPile, F.P(a, b, 0.05), (0.14 + rng() * 0.22) * sx, (0.12 + rng() * 0.19) * sy, 0.07 + rng() * 0.07, rng() * TAU, cobbleCols[i % cobbleCols.length], rng, {
      divs: 0, waterY, moss: 0, kind: 2, flat: 0.45, crag: 0.10,
    });
  }
  // 물가·호안 앞쪽 물속·수변 자갈 (16개, 큰 호안 바위와 겹치지 않게 물쪽으로 배치, sub=1 각 80삼각형 = 1280)
  const rimPebbles = [
    [6.1, 2.1], [5.1, 3.2], [4.0, 4.0], [2.7, 4.4], [1.4, 4.7], [0.2, 4.9],
    [4.1, 0.5], [3.2, -0.4], [0.5, -1.2], [-0.8, -4.4], [-7.5, 3.2], [2.4, 1.9],
    [6.6, 1.2], [5.5, 2.6], [3.6, 3.6], [2.1, 4.2],
  ];
  rimPebbles.forEach(([a, b], i) => {
    const rad = 0.18 + rng() * 0.22;
    cragRock(rPile, F.P(a * sx, b * sy, 0.16 + rng() * 0.1), rad * sx, rad * 0.85 * sy, rad * 0.62, rng() * TAU, cobbleCols[i % cobbleCols.length], rng, {
      divs: 1, waterY, moss: 0.25, kind: 2, flat: 0.36, crag: 0.12,
    });
  });

  // 2) 석가산 뼈대 대형 암반 (2~4m, 6덩이 x 320 = 1920삼각형) + 틈을 메우는 중간 바위 (0.8~1.5m, 11덩이 x 320 = 3520삼각형)
  const cliffCols = [
    paint("#7B7F7D"), paint("#6A6F6E"), paint("#8A8D87"), paint("#5F6465"), paint("#8E8A81"), paint("#707573"),
  ];
  const wetCol = paint("#5B6165", 0.55); // 폭포 뒷벽만 젖은 암벽

  // 대형 뼈대 바위: 폭포 협곡(a ≈ 2.6, b ≈ -2.0~-3.5) 앞을 시원하게 열어 3.8m 주 폭포가 통째로 보이게 한다 (사진 06!)
  const heroRocks = [
    [6.5, -1.6, 1.55, 2.25, 1.90, 2.00, false, 0.90], // 좌측 거대 주봉 기단
    [4.6, -2.8, 2.15, 1.75, 1.45, 2.25, false, 0.72], // 폭포 좌측 직벽 거암
    [0.8, -3.1, 1.95, 1.65, 1.40, 2.10, false, 0.68], // 폭포 우측 직벽 거암
    [2.7, -3.75, 2.05, 1.75, 1.15, 2.25, true, 0.35], // 폭포 뒷벽 직립 암반 (폭포 바로 뒤!)
    [7.5, 0.45, 1.05, 2.00, 1.65, 1.38, false, 0.94], // 좌전방 어깨 암반
    [5.2, -1.9, 3.28, 1.70, 1.38, 1.38, false, 0.96], // 상부 기암 봉우리 (~4.6m)
  ];
  heroRocks.forEach(([a, b, z, rx, ry, rz, isWet, moss], i) => {
    const tone = isWet ? wetCol : cliffCols[i % cliffCols.length];
    cragRock(rPile, F.P(a * sx, b * sy, z), rx * sx, ry * sy, rz, rng() * TAU, tone, rng, {
      divs: 2, waterY, moss, kind: 0, flat: 0.20, crag: 0.27,
    });
  });

  // 중간 크기 암석(0.8~1.5m): 폭포 물줄기 바로 아래·뒤쪽 바위 턱과 뼈대 틈새 (폭포 앞을 막지 않음!)
  const midRocks = [
    [2.65, -3.15, 2.52, 0.85, 0.56, 0.42, true, 0.08], // 폭포 상부 1단 바위 턱 (물줄기가 이 위로 넘어 떨어짐!)
    [2.60, -2.82, 1.38, 0.92, 0.55, 0.44, true, 0.08], // 폭포 하부 2단 바위 턱!
    [4.35, -1.05, 0.85, 0.98, 0.82, 0.95, false, 0.65], // 좌측 보조폭포 턱
    [0.95, -2.35, 0.88, 0.78, 0.66, 0.82, false, 0.55], // 우측 보조폭포 턱
    [3.35, -2.95, 3.62, 1.05, 0.85, 0.78, false, 0.90], // 정상부 우측 봉우리
    [6.15, 1.35, 0.68, 1.08, 0.88, 0.78, false, 0.88], // 좌측 중턱
    [-0.85, -4.2, 0.78, 1.18, 0.92, 0.88, false, 0.75], // 우뒤편 자연석 기슭
    [-2.95, -5.2, 0.48, 0.95, 0.76, 0.58, false, 0.65],
    [-8.4, -2.6, 0.44, 0.92, 0.78, 0.54, false, 0.65],
    [-8.9, 0.8, 0.40, 0.88, 0.76, 0.48, false, 0.55],
    [1.75, 1.65, 0.22, 0.72, 0.56, 0.30, false, 0.60], // 연못 중앙 작은 바위섬 (사진 06 중앙!)
  ];
  midRocks.forEach(([a, b, z, rx, ry, rz, isWet, moss], i) => {
    const tone = isWet ? wetCol : cliffCols[(i + 2) % cliffCols.length];
    cragRock(rPile, F.P(a * sx, b * sy, z), rx * sx, ry * sy, rz, rng() * TAU, tone, rng, {
      divs: 2, waterY, moss, kind: 0, flat: 0.24, crag: 0.23,
    });
  });

  // 3) 물가의 둥근 황갈색 호안 바위 (사진 06 왼쪽 아래! 윗면은 거칠고 건조한 황갈색, 아래 40cm만 젖음)
  const ochreCols = [paint("#A79278"), paint("#B49E82"), paint("#98856D"), paint("#AD977D")];
  const shoreOchre = [
    [8.1, 2.35, 0.50, 1.35, 1.10, 0.72, 0],
    [7.0, 3.85, 0.44, 1.28, 1.00, 0.64, 1],
    [5.4, 4.85, 0.38, 1.20, 0.94, 0.58, 2],
    [3.7, 5.45, 0.32, 1.06, 0.84, 0.50, 3],
    [2.1, 5.75, 0.28, 0.88, 0.74, 0.44, 1],
    [-7.6, 4.15, 0.32, 0.94, 0.78, 0.46, 2],
  ];
  shoreOchre.forEach(([a, b, z, rx, ry, rz, ci], i) => {
    cragRock(rPile, F.P(a * sx, b * sy, z), rx * sx, ry * sy, rz, rng() * TAU, ochreCols[ci], rng, {
      divs: 2, waterY, moss: i < 2 ? 0.36 : 0.16, kind: 1, flat: 0.34, crag: 0.19,
    });
  });

  // 4) 꺾인 회색 석재 수변 데크 + 지지 기둥 + 벤치 + 디딤돌 (사진 06·13 우측!)
  const deckTop = stone("#D4D6D7"), deckEdge = stone("#4B4E50"), pierLook = stone("#35383B");
  const deckSegs = [
    [-2.4, 5.8, -5.6, 1.8, 1.95],
    [-5.6, 1.8, -3.6, -2.4, 1.75],
    [-3.6, -2.4, -7.8, -4.6, 2.3],
  ];
  for (const [a0, b0, a1, b1, dw] of deckSegs) {
    const p0 = F.P(a0 * sx, b0 * sy, 0.38), p1 = F.P(a1 * sx, b1 * sy, 0.38);
    const dir = unit(sub(p1, p0)), side = unit(cross(UP, dir)), hw2 = (dw * Math.min(sx, sy)) / 2;
    const ext0 = sub(p0, mul(dir, hw2 * 0.42)), ext1 = add(p1, mul(dir, hw2 * 0.42));
    const ring = [sub(ext0, mul(side, hw2)), add(ext0, mul(side, hw2)), add(ext1, mul(side, hw2)), sub(ext1, mul(side, hw2))];
    slab(p, ring, [0, 0, 0.14], deckEdge, 3, false, deckTop);
    out.decks.push([ring.map(xy), 0.52]);
    for (const t of [0.22, 0.78]) {
      const c = mix3(p0, p1, t);
      slab(p, rect([c[0], c[1], at.h + 0.02], dir, side, 0.36, dw * 0.56), [0, 0, 0.36], pierLook, 0);
    }
  }
  block(p, F, -7.8 * sx, -2.2 * sy, 0.52, 1.65 * sx, 0.56 * sy, 0.44, stone("#C6C9CA"), 0.02, 1, 3);
  block(p, F, -8.4 * sx, -3.8 * sy, 0.52, 0.56 * sx, 1.55 * sy, 0.44, stone("#C6C9CA"), 0.02, 1, 3);

  const stepStone = stone("#B9BBBB");
  for (let i = 0; i < 6; i++) {
    const t = i / 5, a = lerp(-0.8, 3.2, t) * sx, b = lerp(5.0, 4.2, t) * sy + Math.sin(t * Math.PI) * 0.45 * sy;
    const ang = t * 0.4 + (rng() - 0.5) * 0.35;
    const A = [Math.cos(ang), Math.sin(ang), 0], B = [-Math.sin(ang), Math.cos(ang), 0];
    const top = rect(F.P(a, b, 0.04), A, B, 0.88, 0.64, 0.18, 2);
    slab(p, top, [0, 0, 0.34], stepStone, 2);
    out.decks.push([top.map(xy), 0.38]);
  }

  // 5) 연못 수면 (맑은 청록·올리브빛 연못 + 폭포 낙수점·분수 3곳 밤 수중 청색 조명!)
  const waterTint = paint("#3A5545", 0.18);
  const glowSpots = [
    [2.55 * sx, -1.75 * sy, 1.2, 2.8],
    [1.3 * sx, -0.15 * sy, 1.0, 1.9],
    [-0.1 * sx, -1.65 * sy, 0.88, 1.7],
    [-1.4 * sx, -3.0 * sy, 0.78, 1.6],
  ];
  const nxW = 12, nyW = 10, wGrid = [];
  for (let j = 0; j <= nyW; j++) {
    const row = [];
    for (let i = 0; i <= nxW; i++) {
      const a = lerp(-9.1, 9.1, i / nxW) * sx, b = lerp(-5.8, 5.7, j / nyW) * sy;
      let gl = 0;
      for (const [ga, gb, gp, gr] of glowSpots) gl += gp * Math.exp(-((a - ga) * (a - ga) + (b - gb) * (b - gb)) / (gr * gr));
      const edge = Math.min(1 - Math.abs(i / nxW - 0.5) * 2, 1 - Math.abs(j / nyW - 0.5) * 2);
      const depth = Math.min(0.95, edge * 1.35);
      row.push(put(w, F.P(a, b, waterZ), UP, a, b, waterTint, Math.min(1.2, gl), depth));
    }
    wGrid.push(row);
  }
  for (let j = 0; j < nyW; j++) for (let i = 0; i < nxW; i++) {
    w.quad(wGrid[j][i], wGrid[j][i + 1], wGrid[j + 1][i + 1], wGrid[j + 1][i]);
  }

  // 6) 바위 턱을 타고 꺾이며 갈라져 떨어지는 폭포 물줄기 5가닥 + 흰 거품 + 물안개 + 동심원 물결
  const fallLook = paint("#CAE0E8", -1.4);
  const streams = [
    // 바위 턱을 타고 꺾이며 떨어지는 5가닥 물줄기 (가닥 사이 암벽이 비쳐 보임! 사진 06!)
    [[2.58, -2.74, 3.86, 0.19, 0.25], [2.60, -2.42, 2.74, 0.24, 0.92], [2.56, -2.06, 1.62, 0.28, 0.95], [2.54, -1.68, waterZ - 0.04, 0.36, 0.96]],
    [[2.00, -2.72, 3.64, 0.13, 0.25], [1.96, -2.38, 2.48, 0.17, 0.88], [1.92, -2.00, 1.38, 0.20, 0.90], [1.88, -1.64, waterZ - 0.04, 0.26, 0.94]],
    [[3.18, -2.66, 3.52, 0.13, 0.25], [3.24, -2.30, 2.38, 0.17, 0.86], [3.28, -1.94, 1.32, 0.21, 0.88], [3.32, -1.58, waterZ - 0.04, 0.26, 0.92]],
    [[4.35, -1.30, 2.50, 0.14, 0.25], [4.18, -0.78, 1.52, 0.19, 0.88], [3.95, -0.35, waterZ - 0.04, 0.25, 0.92]],
    [[1.15, -2.18, 2.28, 0.13, 0.25], [1.04, -1.78, 1.32, 0.18, 0.86], [0.92, -1.42, waterZ - 0.04, 0.25, 0.90]],
  ];
  for (const pts of streams) {
    // 꺾임 사이를 부드럽게 2등분해 자연스런 포물 낙하 곡선을 만든다
    const fine = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const A = pts[k], B = pts[k + 1];
      for (let j = k ? 1 : 0; j <= 2; j++) {
        const t = j / 2;
        const kick = Math.sin(t * Math.PI) * 0.08; // 바위 턱에서 앞으로 튕겨 나감
        fine.push([
          lerp(A[0], B[0], t), lerp(A[1], B[1], t) + kick,
          lerp(A[2], B[2], t * t * 0.35 + t * 0.65),
          lerp(A[3], B[3], t), lerp(A[4], B[4], t),
        ]);
      }
    }
    const rows = [];
    let along = 0;
    for (let k = 0; k < fine.length; k++) {
      const [a, b, z, hw, foamH] = fine[k];
      const pt = F.P(a * sx, b * sy, z);
      if (k > 0) {
        const prev = F.P(fine[k - 1][0] * sx, fine[k - 1][1] * sy, fine[k - 1][2]);
        along += size(sub(pt, prev));
      }
      const nextPt = k < fine.length - 1 ? F.P(fine[k + 1][0] * sx, fine[k + 1][1] * sy, fine[k + 1][2]) : pt;
      const prevPt = k > 0 ? F.P(fine[k - 1][0] * sx, fine[k - 1][1] * sy, fine[k - 1][2]) : pt;
      const d = unit(sub(nextPt, prevPt));
      const fwd = unit([d[0], d[1], 0]);
      const side = size(fwd) > 0.1 ? unit(cross(UP, fwd)) : U;
      const nrm = unit(add(mul(N, 0.85), [0, 0, 0.45]));
      const gl = Math.pow(k / (fine.length - 1), 1.8) * 1.15;
      rows.push([
        put(w, sub(pt, mul(side, hw * sx)), nrm, 0, -along, fallLook, gl, foamH),
        put(w, add(pt, mul(N, 0.06)), nrm, hw, -along, fallLook, gl, foamH),
        put(w, add(pt, mul(side, hw * sx)), nrm, hw * 2, -along, fallLook, gl, foamH),
      ]);
    }
    for (let k = 0; k < rows.length - 1; k++) {
      w.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
      w.quad(rows[k][1], rows[k][2], rows[k + 1][2], rows[k + 1][1]);
    }
  }

  // 폭포 떨어진 자리의 흰 거품 띠 + 피어오르는 물안개 + 둥글게 퍼지는 동심원 물결
  const splashSpots = [
    [2.56, -1.62, 1.55, 1.10],
    [1.92, -1.58, 0.90, 0.90],
    [3.28, -1.54, 0.90, 0.90],
    [3.95, -0.35, 0.78, 0.68],
    [0.92, -1.42, 0.74, 0.64],
  ];
  for (const [sa, sb, sr, spow] of splashSpots) {
    const c = F.P(sa * sx, sb * sy, waterZ + 0.02), sides = 12;
    const cId = put(w, add(c, [0, 0, 0.24]), UP, sa, sb, paint("#EFF6F8", 0.45), 1.18 * spow, 2.18);
    const rIds = Array.from({ length: sides }, (_, j) => {
      const ang = (j / sides) * TAU;
      const q = add(c, [Math.cos(ang) * sr * sx, Math.sin(ang) * sr * 0.78 * sy, 0.015]);
      return put(w, q, UP, q[0], q[1], paint("#A8C8D2", 0.18), 0.74 * spow, 1.35);
    });
    for (let j = 0; j < sides; j++) w.face(cId, rIds[j], rIds[(j + 1) % sides]);
  }
  // 폭포 아래 물안개 (교차 수직 반투명 안개판 3장, depthHint > 2.2)
  const mistC = F.P(2.58 * sx, -1.56 * sy, waterZ + 0.02);
  for (const [ang, mw, mh] of [[0, 3.0 * sx, 1.18], [0.52, 2.4 * sx, 0.96], [-0.52, 2.4 * sx, 0.96]]) {
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const ax = add(mul(U, cs), mul(N, sn)), nm = add(mul(N, cs), mul(U, -sn));
    const q0 = sub(mistC, mul(ax, mw * 0.5)), q1 = add(mistC, mul(ax, mw * 0.5));
    w.quad(
      put(w, q0, nm, 0, 0, paint("#E8F2F6", 0.25), 0.95, 2.95),
      put(w, q1, nm, mw, 0, paint("#E8F2F6", 0.25), 0.95, 2.95),
      put(w, add(q1, [0, 0, mh]), nm, mw, mh, paint("#E8F2F6", 0.25), 0.35, 2.22),
      put(w, add(q0, [0, 0, mh]), nm, 0, mh, paint("#E8F2F6", 0.25), 0.35, 2.22),
    );
  }
  // 폭포 아래쪽 둥글게 퍼지는 동심원 물결 (mode = 0.72)
  const ripC = F.P(2.55 * sx, -1.62 * sy, waterZ + 0.018);
  const ripRings = [0.65, 1.45, 2.45, 3.65, 4.95], ripSides = 16;
  const ripGrid = ripRings.map((rad) => Array.from({ length: ripSides }, (_, j) => {
    const ang = (j / ripSides) * TAU;
    const q = add(ripC, [Math.cos(ang) * rad * sx, Math.sin(ang) * rad * sy, 0]);
    const gl = Math.exp(-(rad * rad) / 6.5) * 1.1;
    return put(w, q, UP, rad, ang, paint("#4E6F64", 0.72), gl, 0.45);
  }));
  for (let k = 0; k < ripRings.length - 1; k++) for (let j = 0; j < ripSides; j++) {
    const j2 = (j + 1) % ripSides;
    w.quad(ripGrid[k][j], ripGrid[k + 1][j], ripGrid[k + 1][j2], ripGrid[k][j2]);
  }

  // 7) 연못 속 부드러운 둥근 거품 분수 3개 (사진 06!)
  for (const [fa, fb, fp] of glowSpots.slice(1)) {
    const c = F.P(fa, fb, waterZ + 0.015), sides = 12;
    const tip = put(w, add(c, [0, 0, 0.42]), UP, fa, fb, paint("#E2EEF2", 0.45), fp * 1.1, 2.05);
    const mid = Array.from({ length: sides }, (_, j) => {
      const ang = (j / sides) * TAU, r = 0.36;
      return put(w, add(c, [Math.cos(ang) * r, Math.sin(ang) * r, 0.24]), UP, fa + Math.cos(ang) * r, fb + Math.sin(ang) * r, paint("#C2DCE6", 0.32), fp * 0.9, 1.75);
    });
    const outer = Array.from({ length: sides }, (_, j) => {
      const ang = (j / sides) * TAU, r = 0.88;
      return put(w, add(c, [Math.cos(ang) * r, Math.sin(ang) * r, 0.01]), UP, fa + Math.cos(ang) * r, fb + Math.sin(ang) * r, paint("#80A4B2", 0.12), fp * 0.55, 1.31);
    });
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      w.face(tip, mid[j], mid[j2]);
      w.quad(mid[j], outer[j], outer[j2], mid[j2]);
    }
    out.lights.push([...add(c, [0, 0, 0.18]), 0.58]);
  }
  out.lights.push([...F.P(2.55 * sx, -1.8 * sy, 0.45), 0.82]);

  // 8) 물가와 바위 틈의 풀·수생식물·이끼언덕 심기 (사진 06, 13! 34포기 <= 40)
  const plantList = [
    // 사진 06 좌전경 황갈색 바위 사이 억새·비비추·맥문동·이끼언덕 (풍성하게!)
    [8.2, 4.3, 0.04, "억새", 1.12], [7.1, 5.2, 0.04, "억새", 1.05], [5.8, 5.8, 0.04, "억새", 0.95], [8.9, 3.6, 0.04, "억새", 0.95],
    [8.8, 2.9, 0.06, "이끼언덕", 1.25], [7.9, 5.6, 0.04, "이끼언덕", 1.20], [4.6, 6.0, 0.04, "이끼언덕", 1.10], [6.4, 5.6, 0.04, "이끼언덕", 1.15],
    [6.4, 4.3, 0.10, "비비추", 1.15], [4.7, 5.2, 0.08, "비비추", 1.10], [3.3, 5.8, 0.06, "비비추", 1.05], [7.5, 4.6, 0.08, "비비추", 1.05],
    [6.8, 3.1, 0.14, "맥문동", 1.05], [5.5, 4.1, 0.12, "맥문동", 1.05], [4.1, 4.9, 0.10, "맥문동", 1.0],
    [2.7, 5.5, 0.08, "맥문동", 1.0], [8.5, 1.5, 0.22, "맥문동", 1.05], [9.2, 2.2, 0.06, "맥문동", 1.05],
    // 사진 06 연못 중앙 바위섬의 옥잠 (물가 넓은 잎!)
    [1.65, 1.72, waterZ, "옥잠", 1.32], [2.15, 1.45, waterZ, "옥잠", 1.10], [1.35, 1.35, waterZ, "옥잠", 1.00],
    // 석가산 물가와 바위 선반 (바위 표면에 밀착!)
    [4.4, 0.2, waterZ + 0.02, "억새", 0.92], [3.9, 0.9, waterZ, "옥잠", 0.98],
    [6.8, 0.1, 1.55, "이끼언덕", 0.95], [5.7, -0.9, 2.05, "맥문동", 0.95], [5.2, -0.4, 1.05, "비비추", 0.95],
    [0.2, -3.7, 0.42, "비비추", 1.05], [-1.5, -5.0, 0.18, "억새", 0.98], [-3.4, -5.8, 0.10, "맥문동", 1.0],
    // 우측 수변 데크 바깥쪽 화단 (사진 13!)
    [-8.9, -1.2, 0.10, "억새", 1.08], [-9.2, 2.0, 0.06, "억새", 1.00], [-8.4, 3.3, 0.10, "비비추", 1.08],
    [-7.8, 5.0, 0.04, "이끼언덕", 1.12], [-8.8, -3.5, 0.10, "이끼언덕", 1.12],
  ];
  plants(kit, plantList.map(([a, b, z, k, sc]) => {
    const q = F.P(a * sx, b * sy, z);
    return [q[0], q[1], q[2], k, sc];
  }));

  // 석가산 위와 호안에 심을 조형 소나무
  for (const [a, b, tall] of [[5.4, -1.8, 5.2], [7.2, -0.5, 4.6], [1.6, -3.5, 5.0], [8.6, -2.5, 6.0], [-6.4, -5.8, 5.8], [-9.2, -1.6, 5.4]]) {
    out.trees.push([...xy(F.P(a * sx, b * sy)), tall, "소나무"]);
  }

  wallBox(out.walls, F, 4.6 * sx, -1.2 * sy, 8.8 * sx, 7.6 * sy);
  out.keep = keepBox(F, 0, 0, wide + 1.2, deep + 1.2);
  return out;
}

// ── 2. 백색 지그재그 기하학 경사형 수경 캐스케이드 (사진 12, 3000삼각형 이내) ─

export function zigzag(kit, at, { wide = 14, deep = 9 } = {}) {
  const p = kit.solid, w = kit.water, F = place(at), { U, N } = F, out = empty();
  const sx = wide / 14, sy = deep / 9;
  const offWhite = paint("#E4E2DA"), whiteShade = paint("#D7D5CC"), riserStone = stone("#9D998E");
  const darkTile = stone("#383C40"), blackGran = stone("#292C30"), pebbleBed = paint("#686A5B");

  // 1) 하단 자갈 수반 바닥 + 백색 경계턱 + 좌측(뷰어 왼쪽 = +U) 앞 백색 블록 (사진 12!)
  block(p, F, 0, 3.05 * sy, 0, wide, 2.75 * sy, 0.04, pebbleBed, 0, 1, 2);
  block(p, F, 0, 4.35 * sy, 0, wide + 0.24, 0.28 * sy, 0.26, offWhite, 0, 1, 3);
  for (const s of [-1, 1]) block(p, F, s * (wide / 2 - 0.14), 3.05 * sy, 0, 0.34, 2.75 * sy, 0.36, offWhite, 0, 1, 3);
  // 좌전경 백색 돌출 받침대 (사진 12 좌하단!)
  block(p, F, 6.25 * sx, 3.15 * sy, 0, 1.65 * sx, 1.55 * sy, 0.58, offWhite, 0, 1, 3);

  // 2) 중간 흑색 정사각 타일 수경 데크 + 전면 흑색 인피니티 위어 (사진 12 중앙!)
  const deckH = 0.52;
  block(p, F, 0, 0.85 * sy, 0, wide - 0.45, 2.6 * sy, deckH, blackGran, 0, 1, 3, false, darkTile);
  // 흑색 타일 격자 줄눈 (사진 12의 반짝이는 0.7m 정사각 흑색 타일!)
  const cols = Math.max(10, Math.round(wide / 0.78));
  for (let i = 1; i < cols; i++) {
    const a = lerp(-wide / 2 + 0.3, wide / 2 - 0.3, i / cols);
    card(p, rect(F.P(a, 0.85 * sy, deckH + 0.005), U, N, 0.028, 2.48 * sy), UP, paint("#24272A"));
  }
  for (let j = 1; j <= 3; j++) {
    const b = lerp(-0.35 * sy, 2.05 * sy, j / 4);
    card(p, rect(F.P(0, b, deckH + 0.005), U, N, wide - 0.55, 0.028), UP, paint("#24272A"));
  }

  // 3) 백색 지그재그 경사 슬래브 (앞에서 볼 때 오른쪽 = -U 쪽에 수로 계곡이 파여 있음, 사진 12!)
  const backB = -4.1 * sy, backH = 2.02;
  // +U(뷰어 좌측) → -U(뷰어 우측) 순서로 지그재그 앞 윤곽 정의
  const frontZig = [
    [6.6, 0.52, 0.48],
    [5.0, -0.04, 0.58],
    [3.4, 0.42, 0.56],
    [1.8, -0.22, 0.72],
    [0.2, 0.16, 0.68],
    [-1.2, -0.42, 0.86],
    [-2.1, 0.22, 0.82],
    [-2.8, -1.75, 1.04], // 뷰어 우측 수로 골짜기!
    [-3.7, -0.18, 0.86],
    [-5.1, 0.32, 0.68],
    [-6.6, -0.12, 0.56],
  ];

  // 지그재그 전면 회색 석재 수직 벽 + 상단 백색 코핑 + 경사 백색 상판 (card()로 바깥 법선 자동 보정!)
  for (let i = 0; i < frontZig.length - 1; i++) {
    const [a0, b0, h0] = frontZig[i], [a1, b1, h1] = frontZig[i + 1];
    const p0 = F.P(a0 * sx, b0 * sy, deckH), p1 = F.P(a1 * sx, b1 * sy, deckH);
    const t0 = F.P(a0 * sx, b0 * sy, deckH + h0), t1 = F.P(a1 * sx, b1 * sy, deckH + h1);
    const rim0 = add(t0, [0, 0, -0.13]), rim1 = add(t1, [0, 0, -0.13]);
    // 바깥 법선 (전면 +N 방향 성분 포함)
    const edge = sub(p1, p0);
    let outN = unit(cross(UP, edge));
    if (dot(outN, N) < -0.5) outN = mul(outN, -1);
    // 하단 따뜻한 회색 석재 수직벽 + 상단 백색 코핑 테두리 + 얇은 수직 줄눈
    card(p, [p0, p1, rim1, rim0], outN, riserStone);
    card(p, [rim0, rim1, t1, t0], outN, offWhite);
    // 모서리 백색 수직 기둥선 (사진 12의 꺾임마다 선명한 백색 모서리 테두리!)
    if (i === 5 || i === 6 || i === 8) {
      block(p, F, a0 * sx, b0 * sy, deckH, 0.16, 0.16, h0, offWhite, 0, 1, 3);
    }

    // 경사 백색 상판
    const ba0 = lerp(4.1, -4.3, (6.6 - a0) / 13.2) * sx;
    const ba1 = lerp(4.1, -4.3, (6.6 - a1) / 13.2) * sx;
    const r0 = F.P(ba0, backB, backH), r1 = F.P(ba1, backB, backH);
    const drop = i === 7 ? -0.34 : 0;
    card(p, [t0, t1, add(r1, [0, 0, drop]), add(r0, [0, 0, drop])], UP, i === 7 ? whiteShade : offWhite);
  }

  // 좌우 사선 경사 측면벽 (사진 12의 깔끔한 백색 경사 측벽!)
  const lF0 = F.P(6.6 * sx, 0.52 * sy, 0), lFT = F.P(6.6 * sx, 0.52 * sy, deckH + 0.48);
  const lB0 = F.P(4.1 * sx, backB, 0), lBT = F.P(4.1 * sx, backB, backH);
  card(p, [lF0, lB0, lBT, lFT], U, offWhite);
  // 좌측 경사 상단 두꺼운 코핑 테두리
  slab(p, [lFT, lBT, add(lBT, mul(U, -0.35)), add(lFT, mul(U, -0.35))], [0, 0, 0.08], offWhite, 3);

  const rF0 = F.P(-6.6 * sx, -0.12 * sy, 0), rFT = F.P(-6.6 * sx, -0.12 * sy, deckH + 0.56);
  const rB0 = F.P(-4.3 * sx, backB, 0), rBT = F.P(-4.3 * sx, backB, backH);
  card(p, [rB0, rF0, rFT, rBT], mul(U, -1), offWhite);
  slab(p, [rBT, rFT, add(rFT, mul(U, 0.35)), add(rBT, mul(U, 0.35))], [0, 0, 0.08], offWhite, 3);
  card(p, [lB0, rB0, rBT, lBT], mul(N, -1), riserStone);

  // 뷰어 우측(-U) 상단 지그재그 계단식 물길 단차 (사진 12 중우측!)
  const stepBlocks = [
    [-2.0, -3.3, 1.78, 1.7, 0.78],
    [-2.5, -2.5, 1.56, 1.85, 0.82],
    [-3.1, -1.7, 1.34, 1.75, 0.78],
  ];
  for (const [sa, sb, sz, sw, sd] of stepBlocks) {
    block(p, F, sa * sx, sb * sy, deckH, sw * sx, sd * sy, sz - deckH, riserStone, 0, 1, 3, false, offWhite);
    block(p, F, sa * sx, sb * sy, sz - 0.11, sw * sx + 0.03, sd * sy + 0.03, 0.11, offWhite, 0, 1, 3);
  }

  // 상단 중앙 회색 석재 소나무 화분 (사진 12 & 항공사진 crop02_east!)
  block(p, F, 0.6 * sx, -3.6 * sy, backH - 0.06, 2.55 * sx, 1.15 * sy, 0.36, stone("#6A6D70"), 0, 1, 3);
  card(p, rect(F.P(0.6 * sx, -3.6 * sy, backH + 0.31), U, N, 2.2 * sx, 0.82 * sy), UP, paint("#4E473D"));
  out.trees.push([...xy(F.P(0.6 * sx, -3.6 * sy)), 4.8, "소나무"]);

  // 4) 물: 우측 지그재그 수로를 타고 흑색 타일 위를 흘러 하단 자갈 수반으로 낙수!
  const fallLook = paint("#CCE0E8", -1.15), poolLook = paint("#475852", 0.2);
  const putWaterStrip = (pa, pb, wa, wb, modeLook, glowA, glowB) => {
    const d = unit(sub(pb, pa)), s = unit(cross(UP, d)), nrm = unit(cross(d, s));
    const len = size(sub(pb, pa));
    w.quad(
      put(w, sub(pa, mul(s, wa / 2)), nrm, 0, len, modeLook, glowA, 0.5),
      put(w, add(pa, mul(s, wa / 2)), nrm, wa, len, modeLook, glowA, 0.5),
      put(w, add(pb, mul(s, wb / 2)), nrm, wb, 0, modeLook, glowB, 0.5),
      put(w, sub(pb, mul(s, wb / 2)), nrm, 0, 0, modeLook, glowB, 0.5),
    );
  };
  putWaterStrip(F.P(-2.2 * sx, -3.5 * sy, 1.84), F.P(-2.9 * sx, -1.2 * sy, deckH + 0.06), 0.9 * sx, 1.45 * sx, fallLook, 0.15, 0.5);
  putWaterStrip(F.P(-2.9 * sx, -1.2 * sy, deckH + 0.06), F.P(-3.4 * sx, 2.12 * sy, deckH + 0.04), 1.5 * sx, 2.4 * sx, fallLook, 0.35, 0.72);
  // 흑색 타일 위 반짝이는 얇은 수막
  w.quad(
    put(w, F.P(-6.5 * sx, -0.1 * sy, deckH + 0.026), UP, -6.5, -0.1, poolLook, 0.14, 0.24),
    put(w, F.P(6.5 * sx, -0.1 * sy, deckH + 0.026), UP, 6.5, -0.1, poolLook, 0.14, 0.24),
    put(w, F.P(6.5 * sx, 2.15 * sy, deckH + 0.026), UP, 6.5, 2.15, poolLook, 0.35, 0.24),
    put(w, F.P(-6.5 * sx, 2.15 * sy, deckH + 0.026), UP, -6.5, 2.15, poolLook, 0.55, 0.24),
  );
  // 전면 흑색 위어 낙수 폭포 (우측 주 폭포 + 좌측 얇은 물줄기, 사진 12!)
  putWaterStrip(F.P(-3.4 * sx, 2.16 * sy, deckH + 0.02), F.P(-3.4 * sx, 2.30 * sy, 0.14), 2.5 * sx, 2.7 * sx, fallLook, 0.35, 0.98);
  putWaterStrip(F.P(2.4 * sx, 2.16 * sy, deckH + 0.02), F.P(2.4 * sx, 2.26 * sy, 0.14), 2.8 * sx, 2.9 * sx, paint("#B4CCD6", -0.8), 0.2, 0.6);
  // 하단 자갈 수반 수면
  w.quad(
    put(w, F.P(-6.7 * sx, 2.14 * sy, 0.18), UP, -6.7, 2.14, paint("#586759", 0.2), 0.95, 0.34),
    put(w, F.P(6.7 * sx, 2.14 * sy, 0.18), UP, 6.7, 2.14, paint("#586759", 0.2), 0.72, 0.34),
    put(w, F.P(6.7 * sx, 4.22 * sy, 0.18), UP, 6.7, 4.22, paint("#586759", 0.2), 0.15, 0.34),
    put(w, F.P(-6.7 * sx, 4.22 * sy, 0.18), UP, -6.7, 4.22, paint("#586759", 0.2), 0.18, 0.34),
  );

  // 양옆 화단과 상단 화분 주변 식재 (사진 12, 16포기 <= 40)
  const zigPlants = [
    [7.35, 1.0, 0.04, "억새", 0.95], [6.8, -1.2, 0.04, "이끼언덕", 1.0], [5.8, -3.0, 0.04, "맥문동", 1.0],
    [7.2, -0.2, 0.04, "비비추", 1.05], [6.4, -2.2, 0.04, "비비추", 1.0], [7.5, 2.3, 0.04, "맥문동", 0.95],
    [-7.35, 0.6, 0.04, "억새", 0.95], [-6.7, -1.4, 0.04, "이끼언덕", 1.0], [-5.8, -3.0, 0.04, "맥문동", 1.0],
    [-7.1, -0.4, 0.04, "비비추", 1.0], [-6.2, -2.4, 0.04, "비비추", 0.95], [-7.4, 2.1, 0.04, "맥문동", 0.95],
    [1.4, -3.6, backH + 0.28, "맥문동", 0.85], [-0.2, -3.6, backH + 0.28, "맥문동", 0.85],
    [0.6, -3.9, backH + 0.28, "이끼언덕", 0.72], [3.2, -4.4, 0.05, "억새", 1.0],
  ];
  plants(kit, zigPlants.map(([a, b, z, k, sc]) => {
    const q = F.P(a * sx, b * sy, z);
    return [q[0], q[1], q[2], k, sc];
  }));

  out.lights.push([...F.P(-3.2 * sx, 2.38 * sy, 0.34), 0.76], [...F.P(2.2 * sx, 2.38 * sy, 0.34), 0.52]);
  wallBox(out.walls, F, 0, 0.2 * sy, wide + 0.2, deep + 0.2);
  out.keep = keepBox(F, 0, 0.2 * sy, wide + 1.4, deep + 1.2);
  return out;
}

// ── 3. 흑색 계단형 벽천 + 야외 목재 테라스 + 파라솔 (사진 15, 3000삼각형 이내) ─

export function waterWall(kit, at, { wide = 12, tall = 2.6 } = {}) {
  const p = kit.solid, w = kit.water, F = place(at), { U, N } = F, out = empty();
  const hw = wide / 2, paleGran = stone("#C8CACB"), darkStep = stone("#2B2E31"), coping = stone("#787C80");
  const deckWood = wood("#9E714C"), tableWood = wood("#7E5032"), frameSteel = metal("#2E3135");
  const canopyBeige = paint("#B89F84"), canopyLight = paint("#C8B298");

  // 1) 경사진 밝은 회색 화강석 좌우 측벽과 옹벽 몸체 (사진 15: 굵고 단단한 사선 화강석 날개벽!)
  const cheekW = 0.62, frontB = -1.2, slopeRun = tall * 0.44, backB = -4.2;
  const wallCore = [
    F.P(-hw, frontB, 0), F.P(-hw, frontB - slopeRun, tall),
    F.P(-hw, backB, tall * 0.62), F.P(-hw, backB, 0),
  ];
  slab(p, wallCore, mul(U, cheekW), paleGran, 3);
  slab(p, wallCore.map((q) => add(q, mul(U, wide - cheekW))), mul(U, cheekW), paleGran, 3);
  const coreIn = [
    F.P(-hw + cheekW, frontB - 0.14, 0), F.P(-hw + cheekW, frontB - slopeRun - 0.06, tall - 0.08),
    F.P(-hw + cheekW, backB, tall * 0.6), F.P(-hw + cheekW, backB, 0),
  ];
  slab(p, coreIn, mul(U, wide - cheekW * 2), paleGran, 3);

  // 2) 흑색 계단형 벽천 (14단 어두운 현무암/화강석 계단 + 반짝이는 계단 물막, 사진 15!)
  const steps = 14, innerW = wide - cheekW * 2 - 0.06;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    const z0 = t0 * (tall - 0.12), z1 = t1 * (tall - 0.12);
    const bFront = frontB - t0 * slopeRun, bBack = frontB - t1 * slopeRun;
    block(p, F, 0, (bFront + bBack) / 2, z0, innerW, Math.abs(bFront - bBack) + 0.14, z1 - z0 + 0.01, i % 2 ? darkStep : tint(darkStep, 1.12), 0, 1, 2);
  }
  // 계단 위로 반짝이며 흐르는 폭포 물막 (앞면 법선 +N/+UP, depthHint = 1.6 → 가로 흰 물결!)
  const fallLook = paint("#5C6C72", -1.4);
  const wA0 = F.P(-innerW / 2, frontB - slopeRun + 0.06, tall - 0.12);
  const wA1 = F.P(innerW / 2, frontB - slopeRun + 0.06, tall - 0.12);
  const wB0 = F.P(-innerW / 2, frontB + 0.07, 0.16);
  const wB1 = F.P(innerW / 2, frontB + 0.07, 0.16);
  const fNorm = unit(add(mul(N, 0.91), [0, 0, 0.41]));
  w.quad(
    put(w, wB0, fNorm, 0, 0, fallLook, 0.95, 1.6),
    put(w, wB1, fNorm, innerW, 0, fallLook, 0.95, 1.6),
    put(w, wA1, fNorm, innerW, tall, fallLook, 0.15, 1.6),
    put(w, wA0, fNorm, 0, tall, fallLook, 0.15, 1.6),
  );

  // 3) 벽천 앞 길쭉한 반사 수조 (자갈 바닥 + 회색 코핑 + 맑은 수면)
  const basinD = 1.55, bMid = frontB + basinD / 2;
  block(p, F, 0, bMid, 0, wide + 0.2, basinD, 0.04, paint("#585F59"), 0, 1, 2);
  block(p, F, 0, frontB + basinD + 0.14, 0, wide + 0.56, 0.28, 0.24, coping, 0, 1, 3);
  for (const s of [-1, 1]) block(p, F, s * (hw + 0.14), bMid, 0, 0.28, basinD + 0.28, 0.24, coping, 0, 1, 3);
  const poolTint = paint("#495E5C", 0.22);
  w.quad(
    put(w, F.P(-hw, frontB, 0.17), UP, -hw, frontB, poolTint, 0.95, 0.36),
    put(w, F.P(hw, frontB, 0.17), UP, hw, frontB, poolTint, 0.95, 0.36),
    put(w, F.P(hw, frontB + basinD, 0.17), UP, hw, frontB + basinD, poolTint, 0.3, 0.36),
    put(w, F.P(-hw, frontB + basinD, 0.17), UP, -hw, frontB + basinD, poolTint, 0.3, 0.36),
  );

  // 4) 수조 앞 넓은 목재 야외 테라스 데크 (사진 15 우측!)
  const deckB0 = frontB + basinD + 0.28, deckD = 4.6, deckMid = deckB0 + deckD / 2;
  block(p, F, 0, deckMid, 0, wide + 0.6, deckD, 0.14, deckWood, 0, 1, 2, true);
  out.decks.push([keepBox(F, 0, deckMid, wide + 0.6, deckD), 0.14]);
  for (let i = 1; i < 12; i++) {
    const b = lerp(deckB0 + 0.12, deckB0 + deckD - 0.12, i / 12);
    card(p, rect(F.P(0, b, 0.144), U, N, wide + 0.54, 0.018), UP, paint("#583E29"));
  }

  // 5) 슬랫 목재 탁자 + 팔걸이 의자 + 8살 캔틸레버 베이지 파라솔 3세트 (사진 15!)
  const sets = [-3.6, 0, 3.6].filter((a) => Math.abs(a) < hw - 1.4);
  for (let idx = 0; idx < sets.length; idx++) {
    const a = sets[idx], b = deckMid - 0.18, z0 = 0.14;
    // 5쪽 나무 살대 상판 탁자 + 사각 철골 테두리
    for (let s = -2; s <= 2; s++) {
      block(p, F, a + s * 0.18, b, z0 + 0.71, 0.145, 0.9, 0.042, tableWood, 0, 1, 3, false);
    }
    block(p, F, a, b, z0 + 0.67, 0.92, 0.92, 0.038, frameSteel, 0, 1, 3);
    for (const [sa, sb] of [[-0.41, -0.41], [0.41, -0.41], [0.41, 0.41], [-0.41, 0.41]]) {
      block(p, F, a + sa, b + sb, z0, 0.044, 0.044, 0.68, frameSteel, 0, 1, 0);
    }
    // 의자 2개씩 (슬랫 좌판 + 슬랫 등받이 + 검은 철골 팔걸이, 사진 15!)
    for (const s of [-1, 1]) {
      const ca = a + s * 0.8;
      for (const ds of [-0.14, 0, 0.14]) {
        block(p, F, ca + ds, b, z0 + 0.43, 0.115, 0.44, 0.032, tableWood, 0, 1, 3, false);
      }
      for (const dz of [0.56, 0.7]) {
        block(p, F, ca + s * 0.21, b, z0 + dz, 0.035, 0.44, 0.1, tableWood, 0, 1, 3, false);
      }
      for (const sb of [-0.21, 0.21]) {
        block(p, F, ca + s * 0.2, b + sb, z0, 0.032, 0.032, 0.82, frameSteel, 0, 1, 0);
        block(p, F, ca - s * 0.2, b + sb, z0, 0.032, 0.032, 0.62, frameSteel, 0, 1, 0);
        block(p, F, ca, b + sb, z0 + 0.6, 0.42, 0.034, 0.032, frameSteel, 0, 1, 3);
      }
    }
    // 캔틸레버 대형 베이지 사각 파라솔 (8개 살대 + 상단 환기캡, 사진 15!)
    const pb = b + 1.58, mastTop = z0 + 2.58;
    block(p, F, a, pb, z0, 0.62, 0.62, 0.14, stone("#36393C"), 0.03, 1, 2);
    tube(p, [F.P(a, pb, z0 + 0.12), F.P(a, pb, mastTop)], 0.046, frameSteel, 6, { ends: 2 });
    tube(p, [F.P(a, pb, z0 + 1.62), F.P(a, b + 0.18, mastTop + 0.16)], 0.032, frameSteel, 6, { ends: 0 });
    tube(p, [F.P(a, pb, mastTop), F.P(a, b, mastTop + 0.26)], 0.036, frameSteel, 6, { ends: 2 });
    const apex = F.P(a, b, mastTop + 0.6), span = 1.54, eaveZ = mastTop + 0.08;
    const corners = [
      F.P(a - span, b - span, eaveZ), F.P(a + span, b - span, eaveZ),
      F.P(a + span, b + span, eaveZ), F.P(a - span, b + span, eaveZ),
    ];
    const mids = [
      F.P(a, b - span, eaveZ + 0.05), F.P(a + span, b, eaveZ + 0.05),
      F.P(a, b + span, eaveZ + 0.05), F.P(a - span, b, eaveZ + 0.05),
    ];
    const cloth = idx % 2 ? canopyLight : canopyBeige, under = tint(cloth, 0.84);
    for (let k = 0; k < 4; k++) {
      const c0 = corners[k], c1 = corners[(k + 1) % 4];
      card(p, [c0, c1, apex], UP, cloth, under);
      tube(p, [F.P(a, b, mastTop + 0.22), c0], 0.018, frameSteel, 4, { ends: 0 });
      tube(p, [F.P(a, b, mastTop + 0.22), mids[k]], 0.014, frameSteel, 4, { ends: 0 });
    }
    // 상단 작은 2중 환기 갓
    const capApex = add(apex, [0, 0, 0.12]);
    for (let k = 0; k < 4; k++) {
      card(p, [mix3(apex, corners[k], 0.22), mix3(apex, corners[(k + 1) % 4], 0.22), capApex], UP, cloth, under);
    }
    out.posts.push([...xy(F.P(a, pb)), 0.28, 2.75]);
  }

  // 벽천 좌우 가장자리와 뒤쪽 옹벽 위 화단 식재 (사진 15, 11포기 <= 40, 총 3000삼각형 이내)
  const wallPlants = [
    [-hw - 0.65, frontB + 0.3, 0.04, "억새", 0.95], [-hw - 0.72, frontB - 0.8, 0.04, "비비추", 1.05],
    [-hw - 0.68, frontB + 1.2, 0.04, "맥문동", 1.0],
    [hw + 0.65, frontB + 0.3, 0.04, "억새", 0.95], [hw + 0.72, frontB - 0.8, 0.04, "비비추", 1.05],
    [hw + 0.68, frontB + 1.2, 0.04, "맥문동", 1.0],
    [-hw * 0.62, frontB - slopeRun - 0.45, tall - 0.12, "이끼언덕", 1.08], [0, frontB - slopeRun - 0.45, tall - 0.12, "이끼언덕", 1.15],
    [hw * 0.62, frontB - slopeRun - 0.45, tall - 0.12, "이끼언덕", 1.08],
    [-hw * 0.32, frontB - slopeRun - 0.55, tall - 0.04, "억새", 0.95], [hw * 0.32, frontB - slopeRun - 0.55, tall - 0.04, "억새", 0.95],
  ];
  plants(kit, wallPlants.map(([a, b, z, k, sc]) => {
    const q = F.P(a, b, z);
    return [q[0], q[1], q[2], k, sc];
  }));

  out.lights.push([...F.P(-wide * 0.28, frontB + 0.5, 0.32), 0.68], [...F.P(wide * 0.28, frontB + 0.5, 0.32), 0.68]);
  wallBox(out.walls, F, 0, (backB + frontB + basinD) / 2, wide + 0.3, Math.abs(backB - (frontB + basinD)) + 0.2);
  out.keep = keepBox(F, 0, (backB + deckB0 + deckD) / 2, wide + 1.4, (deckB0 + deckD - backB) + 1.0);
  return out;
}

// ── 4. 평지붕 파빌리온 (사진 14, 1800삼각형 이내) ───────────

export function pavilion(kit, at, { wide = 9, deep = 5 } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, out = empty();
  const hw = wide / 2, hd = deep / 2, roofH = 2.95, roofT = 0.22;
  const fascia = metal("#C6C7C4"), steelCol = metal("#4A4F54");
  // 사진 14처럼 밝은 적갈색 목재 천장 널 + 널마다 미묘한 밝기 차이와 또렷한 줄눈
  const soffitPlanks = [wood("#D29F76"), wood("#C69168"), wood("#DAA87F"), wood("#BF8A62")];
  const plankSeam = paint("#5B3A24");
  const wallCedar = wood("#A46C4A"), wallCedar2 = wood("#955F3F"), benchCedar = wood("#B58059");
  const floorStone = stone("#CCCED0"), benchStone = stone("#D6D7D5"), warmLed = led("#F5DFB0", 1.38);

  // 앞(+N)에서 볼 때 왼쪽(+U)으로 지붕이 길게 캔틸레버 돌출, 오른쪽(-U)에 기둥 열주와 목재 벽 (사진 14!)
  block(p, F, -0.45, 0, 0, wide - 0.9, deep, 0.14, floorStone, 0.04, 1, 2);
  out.decks.push([keepBox(F, -0.45, 0, wide - 0.9, deep), 0.14]);

  // 얇은 평지붕 (좌측 +U 쪽으로 1.2m 캔틸레버!) + 밝은 적갈색 목재 천장 널(줄눈 포함) + 간접등
  block(p, F, 0, 0, roofH, wide + 0.45, deep + 0.32, roofT, fascia, 0.03, 1, 3);
  const plankN = 14, soffitW = wide + 0.16, soffitD = deep + 0.04, pitch = soffitD / plankN;
  card(p, rect(F.P(0, 0, roofH - 0.004), U, N, soffitW, soffitD), [0, 0, -1], plankSeam);
  for (let i = 0; i < plankN; i++) {
    const b = -soffitD / 2 + (i + 0.5) * pitch;
    const tone = soffitPlanks[(i * 3 + (i % 2)) % soffitPlanks.length];
    card(p, rect(F.P(0, b, roofH - 0.012), U, N, soffitW - 0.02, pitch - 0.022), [0, 0, -1], tone, null, true);
  }
  card(p, rect(F.P(-0.35, 0, roofH - 0.018), U, N, wide - 1.9, 0.14), [0, 0, -1], warmLed);

  // 전면(+N) 및 우측(-U) 다크그레이 철골 기둥 열주 (사진 14의 일정 간격 얇은 사각 기둥!)
  const colsFront = 5;
  for (let i = 0; i <= colsFront; i++) {
    const a = lerp(hw - 1.55, -hw + 0.25, i / colsFront);
    block(p, F, a, hd - 0.2, 0.14, 0.11, 0.11, roofH - 0.14, steelCol, 0, 1, 0);
    out.posts.push([...xy(F.P(a, hd - 0.2)), 0.12, roofH]);
  }
  for (const b of [-hd + 0.2, 0]) {
    block(p, F, -hw + 0.25, b, 0.14, 0.11, 0.11, roofH - 0.14, steelCol, 0, 1, 0);
    out.posts.push([...xy(F.P(-hw + 0.25, b)), 0.12, roofH]);
  }
  // 뒷면 기둥 + 밝은 적갈색 목재 벽체 (뒷벽 + 우측 -U 반쪽 가림벽, 사진 14!)
  for (const a of [hw - 1.55, -0.2, -hw + 0.25]) {
    block(p, F, a, -hd + 0.2, 0.14, 0.13, 0.13, roofH - 0.14, steelCol, 0, 1, 0);
  }
  block(p, F, -0.6, -hd + 0.2, 0.14, wide - 1.95, 0.14, roofH - 0.16, wallCedar, 0, 1, 2, true);
  block(p, F, -hw + 0.25, -hd * 0.38, 0.14, 0.14, deep * 0.46, roofH - 0.16, wallCedar2, 0, 1, 2, true);
  for (let k = 1; k <= 8; k++) {
    const z = 0.14 + ((roofH - 0.2) * k) / 9;
    card(p, rect(F.P(-0.6, -hd + 0.275, z), U, UP, wide - 2.0, 0.02), N, plankSeam);
  }

  // 안쪽 긴 목재 상판 벤치 + 앞쪽 밝은 화강석 모듈 블록 의자 3개 + 스테인리스 가드 바 (사진 14!)
  const benchW = wide - 2.6, benchA = -0.5;
  block(p, F, benchA, -hd + 0.82, 0.14, benchW, 0.62, 0.44, benchStone, 0.02, 1, 3);
  block(p, F, benchA, -hd + 0.82, 0.58, benchW - 0.1, 0.54, 0.045, benchCedar, 0.015, 1, 3, true);
  for (let i = 0; i < 3; i++) {
    const a = lerp(hw - 2.35, -hw + 1.35, i / 2);
    block(p, F, a, 0.72, 0.14, 1.35, 0.58, 0.44, benchStone, 0.02, 1, 3);
    tube(p, [F.P(a - 0.5, 0.52, 0.58), F.P(a - 0.5, 0.52, 0.82), F.P(a + 0.5, 0.52, 0.82), F.P(a + 0.5, 0.52, 0.58)], 0.018, metal("#8C9094"), 5, { ends: 0 });
  }

  out.lights.push([...F.P(-0.35, 0, roofH - 0.1), 0.74]);
  wallBox(out.walls, F, -0.6, -hd + 0.2, wide - 1.75, 0.3);
  out.keep = keepBox(F, 0, 0, wide + 1.0, deep + 1.0);
  return out;
}

// ── 5. 잔디마당 원색 타일 모자이크 추상 조형물 (사진 20, 2500삼각형 이내) ─

export function mosaic(kit, at, { seed = 1 } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, out = empty(), rng = dice(seed);

  // 타일 모자이크 색채: 주홍, 라임연두, 코발트 블루, 석재질감 청회색/크림 (줄눈 느낌이 살아나게!)
  const red = stone("#C64123"), lime = stone("#B2CA2C"), blue = stone("#4474B2");
  const slate = stone("#677C8B"), cream = stone("#DFDDD4"), teal = stone("#439692");

  // 둥근 모서리 중첩 U자 아치 조형물 (사진 20 좌전경 주홍 아치 & 우전경 라임 아치!)
  function nestedArch(ca, cb, yaw, w, h, d, colors) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const A = add(mul(U, c), mul(N, s)), B = add(mul(N, c), mul(U, -s));
    const base = F.P(ca, cb, 0);
    const bands = colors.length;
    for (let k = 0; k < bands; k++) {
      const t0 = k / bands, t1 = (k + 1) / bands;
      const bw = lerp(w, w * 0.34, t0), bh = lerp(h, h * 0.54, t0);
      const iw = lerp(w, w * 0.34, t1), ih = lerp(h, h * 0.54, t1);
      const bd = d * (1 - k * 0.02);
      const colW = (bw - iw) / 2, topH = bh - ih, col = colors[k];
      const rad = Math.min(0.08, colW * 0.45);
      const putPart = (la, lz, pw, ph, rNow = rad) => {
        const ctr = add(base, add(mul(A, la), [0, 0, lz]));
        slab(p, rect(ctr, A, B, pw, bd, rNow, 2), [0, 0, ph], col, 3);
      };
      putPart(-(iw + colW) / 2, 0, colW + 0.015, bh - topH * 0.4);
      putPart((iw + colW) / 2, 0, colW + 0.015, bh - topH * 0.4);
      putPart(0, bh - topH, bw, topH, Math.min(0.12, topH * 0.42));
    }
    out.posts.push([...xy(base), w * 0.5, h]);
  }

  // 앞(+N)에서 바라볼 때 화면 좌측 = +U (주홍 아치!), 화면 우측 = -U (라임 아치!) — 사진 20과 동일 좌우 배치!
  // 1) 좌전경 주홍·청회색 중첩 아치
  nestedArch(2.35, 1.08, -0.26 + (rng() - 0.5) * 0.12, 1.34, 1.38, 0.54, [red, slate, red, slate, cream]);

  // 2) 우전경 대형 라임·청회색 중첩 아치
  nestedArch(-2.45, 0.92, 0.3 + (rng() - 0.5) * 0.12, 1.48, 1.62, 0.58, [lime, slate, lime, blue, slate]);

  // 3) 중앙 우측(-U) 초승달/불꽃 곡선 모자이크 조형 (사진 20 중우측!)
  {
    const cx = -1.05, cy = -0.32, segs = 14;
    const cPts = [], cRad = [], cCols = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, ang = lerp(-25, 175, t) * RAD;
      const rr = 0.62, px = cx - Math.cos(ang) * rr * 0.9, pz = 0.68 - Math.sin(ang) * rr * 0.85;
      cPts.push(F.P(px, cy + Math.sin(t * Math.PI) * 0.16, Math.max(0.08, pz)));
      cRad.push(0.11 + Math.sin(t * Math.PI) * 0.14);
      cCols.push(i % 3 === 0 ? red : i % 3 === 1 ? teal : cream);
    }
    tube(p, cPts, cRad, cCols, 8, { ends: 3 });
    const fPts = [F.P(cx - 0.1, cy, 0.42), F.P(cx - 0.24, cy, 0.86), F.P(cx - 0.08, cy, 1.26)];
    tube(p, fPts, [0.16, 0.18, 0.06], [red, cream], 7, { ends: 3 });
    out.posts.push([...xy(F.P(cx, cy)), 0.55, 1.3]);
  }

  // 4) 중앙 호리병/꽃병 토템 + 앞쪽 3개의 라임-파랑 달걀형 날개 (사진 20 중앙!)
  {
    const vx = 0.52, vy = -0.75;
    const prof = [[0.22, 0], [0.3, 0.32], [0.26, 0.66], [0.16, 0.94], [0.24, 1.22], [0.18, 1.38]];
    tube(p, prof.map(([, z]) => F.P(vx, vy, z)), prof.map(([r]) => r), [blue, lime, cream, blue, lime], 10, { ends: 2 });
    for (let k = -1; k <= 1; k++) {
      const fx = vx + 0.48 - k * 0.34, fy = vy + 0.58 + Math.abs(k) * 0.06, fh = 0.84 - Math.abs(k) * 0.12;
      tube(p, [F.P(fx, fy, 0), F.P(fx, fy, fh * 0.45), F.P(fx, fy, fh * 0.82), F.P(fx, fy, fh)], [0.12, 0.16, 0.12, 0.04], k === 0 ? [lime, blue, lime] : [blue, lime, cream], 8, { ends: 2 });
    }
    out.posts.push([...xy(F.P(vx, vy)), 0.65, 1.4]);
  }

  // 5) 뒤쪽 계단형 라임-하늘 블록 + 좌측 파란 줄무늬 원형 덩이 + 뒤 파랑 큐브 (사진 20 배경!)
  for (let k = 0; k < 3; k++) {
    block(p, F, -0.15 - k * 0.34, -1.55, 0, 0.36, 0.38, 0.42 + k * 0.34, k % 2 ? blue : lime, 0.05, 1, 3);
  }
  boulder(p, F.P(1.75, -0.95, 0.4), 0.48, 0.42, 0.46, 0.4, blue, rng, { lon: 9, lat: 5, sharp: 0.05, flat: 0.3, crag: 0.02 });
  nestedArch(1.45, -1.75, -0.4, 0.92, 0.88, 0.56, [blue, cream, slate]);

  out.lights.push([...F.P(0, 0.2, 0.25), 0.55]);
  out.keep = keepBox(F, 0, -0.2, 7.6, 5.4);
  return out;
}

// ── 6. 코르텐강 곡선 엣지 (사진 14, 1m당 8삼각형 이내 + 뒤쪽 낮은 관목) ─

export function corten(kit, pts, { tall = 0.28, h = () => 0 } = {}) {
  const p = kit.solid, out = empty();
  if (!pts || pts.length < 2) return out;
  const line = smoothLine(pts, 1.35), lip = 0.056, soilW = 0.96, shadeW = 0.14;
  // 판 사이는 자연스럽게 이어지되 한 판 안에서 어두운 밤색~따뜻한 녹 주황 얼룩이 번지게 한다 (사진 14!)
  const rusts = [
    wood("#5E3018"), wood("#70391C"), wood("#542B16"), wood("#793F1E"), wood("#64331A"), wood("#6B371B"),
  ];
  const topRusts = [wood("#945023"), wood("#A25826"), wood("#864720"), wood("#9A5324")];
  const soilCol = paint("#3A2E23"), turfShade = paint("#4C5E31");

  const norms = line.map((q, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });

  // 1.35m 토막당 5면(10삼각형) = 7.4삼각형/m (한도 8/m 이내): 하단 그늘면, 상단 녹얼룩면, 얇은 윗두께, 뒤쪽 흙, 잔디쪽 바닥 그늘
  let dist = 0;
  const shrubSpots = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], na = norms[i], nb = norms[i + 1];
    const ha = h(a[0], a[1]), hb = h(b[0], b[1]), seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (seg < 1e-4) continue;
    const tone = rusts[(i * 5 + (i % 3)) % rusts.length];
    const darkBase = tint(tone, 0.58);
    const topTone = topRusts[(i * 3 + 1) % topRusts.length];
    const dir = [(b[0] - a[0]) / seg, (b[1] - a[1]) / seg], outN = [dir[1], -dir[0], 0];
    const midZ = tall * 0.36;
    const a0 = [a[0], a[1], ha - 0.03], b0 = [b[0], b[1], hb - 0.03];
    const am = [a[0], a[1], ha + midZ], bm = [b[0], b[1], hb + midZ];
    const a1 = [a[0], a[1], ha + tall], b1 = [b[0], b[1], hb + tall];
    const a2 = [a[0] + na[0] * lip, a[1] + na[1] * lip, ha + tall], b2 = [b[0] + nb[0] * lip, b[1] + nb[1] * lip, hb + tall];
    const aS0 = [a[0] + na[0] * lip, a[1] + na[1] * lip, ha + tall - 0.05], bS0 = [b[0] + nb[0] * lip, b[1] + nb[1] * lip, hb + tall - 0.05];
    const aS1 = [a[0] + na[0] * (lip + soilW), a[1] + na[1] * (lip + soilW), ha + tall + 0.05];
    const bS1 = [b[0] + nb[0] * (lip + soilW), b[1] + nb[1] * (lip + soilW), hb + tall + 0.05];
    const aG0 = [a[0] - na[0] * 0.01, a[1] - na[1] * 0.01, ha + 0.010], bG0 = [b[0] - nb[0] * 0.01, b[1] - nb[1] * 0.01, hb + 0.010];
    const aG1 = [a[0] - na[0] * shadeW, a[1] - na[1] * shadeW, ha + 0.007], bG1 = [b[0] - nb[0] * shadeW, b[1] - nb[1] * shadeW, hb + 0.007];
    // u는 3.8배, v는 0.55배 → stuffMaterial wood 노이즈가 어두운 밤색~주황 녹 얼룩으로 강하게 번진다
    const u0 = dist * 3.8, u1 = (dist + seg) * 3.8;
    p.quad(put(p, a0, outN, u0, 0, darkBase), put(p, b0, outN, u1, 0, darkBase), put(p, bm, outN, u1, 0.20, darkBase), put(p, am, outN, u0, 0.20, darkBase));
    p.quad(put(p, am, outN, u0, 0.20, tone), put(p, bm, outN, u1, 0.20, tone), put(p, b1, outN, u1, 0.52, tone), put(p, a1, outN, u0, 0.52, tone));
    p.quad(put(p, a1, UP, u0, 0.60, topTone), put(p, b1, UP, u1, 0.60, topTone), put(p, b2, UP, u1, 0.72, topTone), put(p, a2, UP, u0, 0.72, topTone));
    p.quad(put(p, aS0, UP, dist, 0, soilCol), put(p, bS0, UP, dist + seg, 0, soilCol), put(p, bS1, UP, dist + seg, soilW, soilCol), put(p, aS1, UP, dist, soilW, soilCol));
    p.quad(put(p, aG1, UP, dist, 0, turfShade), put(p, bG1, UP, dist + seg, 0, turfShade), put(p, bG0, UP, dist + seg, shadeW, turfShade), put(p, aG0, UP, dist, shadeW, turfShade));
    dist += seg;
  }

  // 뒤쪽 흙 화단에 촘촘한 낮은 관목·초화 식재 (사진 14, 최대 38포기 <= 40)
  const totalLen = Math.max(0.1, dist);
  const count = Math.min(38, Math.max(6, Math.round(totalLen / 0.85)));
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count, fIdx = t * (line.length - 1);
    const i0 = Math.min(line.length - 2, Math.floor(fIdx)), frac = fIdx - i0;
    const px = lerp(line[i0][0], line[i0 + 1][0], frac), py = lerp(line[i0][1], line[i0 + 1][1], frac);
    const nx = lerp(norms[i0][0], norms[i0 + 1][0], frac), ny = lerp(norms[i0][1], norms[i0 + 1][1], frac);
    const off = lip + 0.36 + (k % 3) * 0.15;
    const sx = px + nx * off, sy = py + ny * off;
    const kind = k % 4 === 0 ? "비비추" : k % 3 === 1 ? "맥문동" : "이끼언덕";
    const sc = kind === "이끼언덕" ? 1.24 + (k % 3) * 0.12 : 1.18 + (k % 3) * 0.12;
    shrubSpots.push([sx, sy, h(sx, sy) + tall - 0.02, kind, sc]);
  }
  plants(kit, shrubSpots);
  out.keep = [...line.map(xy), ...line.map((q, i) => [q[0] + norms[i][0] * (lip + soilW), q[1] + norms[i][1] * (lip + soilW)]).reverse()];
  return out;
}

// ── 7. 밝은 회색 화강석 판석 띠 (사진 14, 1m당 6삼각형 이내) ─

export function slabPath(kit, pts, { wide = 1.6, h = () => 0 } = {}) {
  const p = kit.solid, out = empty();
  if (!pts || pts.length < 2) return out;
  const line = smoothLine(pts, 0.6), half = wide / 2, lift = 0.030, groutZ = 0.024, gap = 0.016;
  // 판석마다 미묘하게 다른 밝은 회색 화강석 (사진 14처럼 판별 명도 차이와 자연스런 석재 결)
  const tones = [
    paint("#DFE1E0"), paint("#C1C4C6"), paint("#D4D6D6"), paint("#E4E5E4"),
    paint("#BCC0C2"), paint("#CFD1D2"), paint("#DADBDA"), paint("#C7CACB"),
  ];
  const groutCol = paint("#6B6E71"), edgeCol = paint("#989B9E");

  const norms = line.map((q, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l, dx / l];
  });

  // 0.6m 판석마다 윗면 2삼각형(3.33/m) + 4판(2.4m)마다 바탕 줄눈·양옆 턱 6삼각형(2.5/m) = 5.83삼각형/m (<= 6/m!)
  const baseStride = 4;
  for (let i = 0; i < line.length - 1; i += baseStride) {
    const j = Math.min(line.length - 1, i + baseStride);
    const a = line[i], b = line[j], na = norms[i], nb = norms[j];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (seg < 1e-4) continue;
    const al = [a[0] + na[0] * half, a[1] + na[1] * half], ar = [a[0] - na[0] * half, a[1] - na[1] * half];
    const bl = [b[0] + nb[0] * half, b[1] + nb[1] * half], br = [b[0] - nb[0] * half, b[1] - nb[1] * half];
    const hal = h(al[0], al[1]), har = h(ar[0], ar[1]), hbl = h(bl[0], bl[1]), hbr = h(br[0], br[1]);
    const gAL = [al[0], al[1], hal + groutZ], gAR = [ar[0], ar[1], har + groutZ];
    const gBL = [bl[0], bl[1], hbl + groutZ], gBR = [br[0], br[1], hbr + groutZ];
    p.quad(put(p, gAR, UP, 0, 0, groutCol), put(p, gBR, UP, seg, 0, groutCol), put(p, gBL, UP, seg, wide, groutCol), put(p, gAL, UP, 0, wide, groutCol));
    const lN = [na[0], na[1], 0], rN = [-na[0], -na[1], 0];
    p.quad(put(p, [al[0], al[1], hal - 0.02], lN, 0, 0, edgeCol), put(p, gAL, lN, 0, groutZ, edgeCol), put(p, gBL, lN, seg, groutZ, edgeCol), put(p, [bl[0], bl[1], hbl - 0.02], lN, seg, 0, edgeCol));
    p.quad(put(p, gAR, rN, 0, groutZ, edgeCol), put(p, [ar[0], ar[1], har - 0.02], rN, 0, 0, edgeCol), put(p, [br[0], br[1], hbr - 0.02], rN, seg, 0, edgeCol), put(p, gBR, rN, seg, groutZ, edgeCol));
  }
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], na = norms[i], nb = norms[i + 1];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (seg < 1e-4) continue;
    const t0 = Math.min(0.15, (gap * 0.5) / seg), t1 = 1 - t0;
    const pa = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], pb = [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)];
    const npa = [lerp(na[0], nb[0], t0), lerp(na[1], nb[1], t0)], npb = [lerp(na[0], nb[0], t1), lerp(na[1], nb[1], t1)];
    const al = [pa[0] + npa[0] * (half - 0.01), pa[1] + npa[1] * (half - 0.01)];
    const ar = [pa[0] - npa[0] * (half - 0.01), pa[1] - npa[1] * (half - 0.01)];
    const bl = [pb[0] + npb[0] * (half - 0.01), pb[1] + npb[1] * (half - 0.01)];
    const br = [pb[0] - npb[0] * (half - 0.01), pb[1] - npb[1] * (half - 0.01)];
    const tone = tones[(i * 5 + (i % 3) * 2) % tones.length], u = (i % 9) * 4.2;
    p.quad(
      put(p, [ar[0], ar[1], h(ar[0], ar[1]) + lift], UP, u, 0, tone),
      put(p, [br[0], br[1], h(br[0], br[1]) + lift], UP, u + 4.2, 0, tone),
      put(p, [bl[0], bl[1], h(bl[0], bl[1]) + lift], UP, u + 4.2, wide * 4.5, tone),
      put(p, [al[0], al[1], h(al[0], al[1]) + lift], UP, u, wide * 4.5, tone),
    );
  }
  return out;
}

// ── 8. 어두운 회색 원통형 정원등 (사진 05, 18, 120삼각형 이내) ─

export function lantern(kit, at) {
  const p = kit.solid, F = place(at), out = empty();
  const pole = metal("#3A3E43"), collar = metal("#2B2E32"), glowBand = led("#F5EFE2", 1.46);
  const pts = [F.P(0, 0, 0), F.P(0, 0, 0.12), F.P(0, 0, 0.14), F.P(0, 0, 2.58), F.P(0, 0, 2.64), F.P(0, 0, 3.04), F.P(0, 0, 3.22)];
  const rad = [0.095, 0.095, 0.072, 0.072, 0.068, 0.068, 0.078];
  tube(p, pts, rad, [collar, collar, pole, collar, glowBand, collar], 8, { ends: 2 });
  out.posts.push([at.x, at.y, 0.11, 3.25]);
  out.lights.push([...F.P(0, 0, 2.86), 0.72]);
  return out;
}

// ── 9. 어린이놀이터 세 가지 (kind = 0, 1, 2, 4500삼각형 이내) ─

export function playground(kit, at, { kind = 0 } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, out = empty();
  const k = ((kind % 3) + 3) % 3;

  const palettes = [
    // 0: 숲속 목재 캐빈 (세이지 그린 + 따뜻한 오트밀 + 테라코타)
    { pad: "#6F8F69", pad2: "#C98F48", accent: "#B46D55", wood: "#9A7250", roof: "#677D6D", slide: "#C27556", steel: "#43484D", rope: "#C4B79C" },
    // 1: 모던 피라미드 네트·웨이브 (슬레이트 블루 + 모래 베이지 + 차콜)
    { pad: "#4F7C99", pad2: "#D3A23F", accent: "#5A768A", wood: "#8D684B", roof: "#526B7E", slide: "#668599", steel: "#3C4148", rope: "#C9C2B3" },
    // 2: 스카이 타워·스파이럴 (테라코타 클레이 + 웜그레이 + 딥슬레이트, 사진 02 놀이터3 톤!)
    { pad: "#A9573F", pad2: "#4A7D84", accent: "#54768A", wood: "#956D4D", roof: "#4B687C", slide: "#BA6F55", steel: "#3D4145", rope: "#C6BAA4" },
  ];
  const pal = palettes[k];
  const padLook = paint(pal.pad), pad2Look = paint(pal.pad2), accentLook = paint(pal.accent);
  const timber = wood(pal.wood), roofLook = paint(pal.roof), slideLook = metal(pal.slide);
  const frame = metal(pal.steel), rope = paint(pal.rope), curb = stone("#B6B8B6");

  // 공통: 둥근 고무 바닥 + 외곽 화강석 테두리 + 둥근 고무 바닥 둔덕(마운드)
  const padW = 13.6, padD = 10.0;
  block(p, F, 0, 0, 0, padW + 0.3, padD + 0.3, 0.08, curb, 2.3, 3, 2);
  block(p, F, 0, 0, 0.06, padW, padD, 0.04, padLook, 2.2, 3, 2);
  block(p, F, k === 1 ? 0.4 : -1.0, -0.4, 0.096, 7.8, 5.8, 0.015, pad2Look, 1.9, 3, 2);

  function mound(ca, cb, rx, ry, rz, tone) {
    const rings = 4, sides = 12, apex = F.P(ca, cb, 0.1 + rz), grid = [];
    for (let j = 1; j <= rings; j++) {
      const t = j / rings, z = 0.1 + rz * Math.cos(t * Math.PI * 0.5), r = Math.sin(t * Math.PI * 0.5);
      const row = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * TAU, ca2 = Math.cos(ang), sa2 = Math.sin(ang);
        const q = F.P(ca + ca2 * rx * r, cb + sa2 * ry * r, z);
        const nrm = unit(add(add(mul(U, ca2 * r / rx), mul(N, sa2 * r / ry)), [0, 0, Math.max(0.25, Math.cos(t * Math.PI * 0.5) / rz)]));
        row.push(put(p, q, nrm, q[0], q[1], tone));
      }
      grid.push(row);
    }
    const topId = put(p, apex, UP, apex[0], apex[1], tone);
    for (let i = 0; i < sides; i++) p.face(topId, grid[0][i], grid[0][(i + 1) % sides]);
    for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) {
      const i2 = (i + 1) % sides;
      p.quad(grid[j][i], grid[j + 1][i], grid[j + 1][i2], grid[j][i2]);
    }
  }

  function springRider(ra, rb, col) {
    tube(p, [F.P(ra, rb, 0.1), F.P(ra, rb, 0.44)], 0.056, frame, 6, { ends: 0 });
    block(p, F, ra, rb, 0.44, 0.64, 0.22, 0.34, col, 0.09, 2, 3);
    block(p, F, ra, rb, 0.46, 0.34, 0.28, 0.08, timber, 0.03, 1, 3);
    tube(p, [F.P(ra + 0.22, rb - 0.18, 0.76), F.P(ra + 0.22, rb + 0.18, 0.76)], 0.018, frame, 5, { ends: 3 });
    out.posts.push([...xy(F.P(ra, rb)), 0.35, 0.85]);
  }

  function swingSet(swA, swB, basket = false) {
    const swW = 2.9, swH = 2.5;
    for (const s of [-1, 1]) {
      const topP = F.P(swA + s * (swW / 2), swB, swH);
      for (const sb of [-0.84, 0.84]) tube(p, [F.P(swA + s * (swW / 2 + 0.18), swB + sb, 0.08), topP], 0.048, frame, 6, { ends: 0 });
      out.posts.push([...xy(F.P(swA + s * (swW / 2), swB)), 0.6, swH]);
    }
    tube(p, [F.P(swA - swW / 2 - 0.12, swB, swH), F.P(swA + swW / 2 + 0.12, swB, swH)], 0.054, frame, 6, { ends: 3 });
    if (basket) {
      // 바구니 그네(둥근 그물 안장) + 일반 그네 1석
      const bc = swA - 0.55;
      for (const [da, db] of [[-0.4, -0.35], [0.4, -0.35], [0.4, 0.35], [-0.4, 0.35]]) {
        tube(p, [F.P(bc + da * 0.55, swB, swH - 0.04), F.P(bc + da, swB + db, 0.62)], 0.012, rope, 4, { ends: 0 });
      }
      tube(p, Array.from({ length: 12 }, (_, i) => F.P(bc + Math.cos((i / 12) * TAU) * 0.52, swB + Math.sin((i / 12) * TAU) * 0.44, 0.62)), 0.045, accentLook, 5, { closed: true });
      card(p, Array.from({ length: 10 }, (_, i) => F.P(bc + Math.cos((i / 10) * TAU) * 0.48, swB + Math.sin((i / 10) * TAU) * 0.4, 0.6)), UP, rope, rope);
      const c2 = swA + 0.72;
      for (const o of [-0.2, 0.2]) tube(p, [F.P(c2 + o, swB, swH - 0.04), F.P(c2 + o, swB, 0.56)], 0.012, metal("#7E848A"), 4, { ends: 0 });
      block(p, F, c2, swB, 0.52, 0.5, 0.22, 0.05, roofLook, 0.03, 1, 3);
    } else {
      for (const sa of [-0.65, 0.65]) {
        const c = swA + sa;
        for (const o of [-0.22, 0.22]) tube(p, [F.P(c + o, swB, swH - 0.04), F.P(c + o, swB, 0.56)], 0.012, metal("#7E848A"), 4, { ends: 0 });
        block(p, F, c, swB, 0.52, 0.52, 0.22, 0.05, accentLook, 0.03, 1, 3);
      }
    }
  }

  function chuteSlide(pts, sW = 0.64) {
    const sideH = 0.22;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1], d = unit(sub(p1, p0)), s = unit(cross(UP, d)), u2 = unit(cross(d, s));
      const q0 = sub(p0, mul(s, sW / 2)), q1 = add(p0, mul(s, sW / 2));
      const q2 = add(p1, mul(s, sW / 2)), q3 = sub(p1, mul(s, sW / 2));
      card(p, [q0, q1, q2, q3], u2, slideLook, tint(slideLook, 0.8));
      for (const [e0, e1, sn] of [[q0, q3, mul(s, -1)], [q1, q2, s]]) {
        card(p, [e0, e1, add(e1, mul(u2, sideH)), add(e0, mul(u2, sideH))], sn, accentLook, accentLook);
      }
    }
  }

  function playTower(ca, cb, w, d, hDeck, roofType) {
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const pa = ca + sa * (w / 2 - 0.08), pb = cb + sb * (d / 2 - 0.08);
      tube(p, [F.P(pa, pb, 0.08), F.P(pa, pb, hDeck + 1.55)], 0.068, timber, 6, { ends: 2 });
      out.posts.push([...xy(F.P(pa, pb)), 0.14, hDeck + 1.5]);
    }
    block(p, F, ca, cb, hDeck - 0.1, w, d, 0.12, timber, 0.05, 1, 3, true);
    for (const sb of [-1, 1]) {
      block(p, F, ca, cb + sb * (d / 2 - 0.06), hDeck + 0.72, w - 0.16, 0.06, 0.06, frame, 0, 1, 3);
      for (let s = -2; s <= 2; s++) {
        if (sb === 1 && s === 0) continue;
        tube(p, [F.P(ca + s * (w * 0.18), cb + sb * (d / 2 - 0.06), hDeck), F.P(ca + s * (w * 0.18), cb + sb * (d / 2 - 0.06), hDeck + 0.74)], 0.02, frame, 4, { ends: 0 });
      }
    }
    const rz = hDeck + 1.52;
    if (roofType === 0) {
      const ridge = [F.P(ca, cb - d * 0.68, rz + 0.82), F.P(ca, cb + d * 0.68, rz + 0.82)];
      for (const s of [-1, 1]) slab(p, [F.P(ca + s * (w * 0.68), cb - d * 0.68, rz), F.P(ca + s * (w * 0.68), cb + d * 0.68, rz), ridge[1], ridge[0]], [0, 0, 0.08], roofLook, 3);
    } else if (roofType === 1) {
      for (let i = 0; i < 6; i++) {
        const t0 = i / 6, t1 = (i + 1) / 6;
        const x0 = lerp(-w * 0.68, w * 0.68, t0), x1 = lerp(-w * 0.68, w * 0.68, t1);
        const z0 = rz + Math.sin(t0 * Math.PI) * 0.68, z1 = rz + Math.sin(t1 * Math.PI) * 0.68;
        slab(p, [F.P(ca + x0, cb - d * 0.64, z0), F.P(ca + x1, cb - d * 0.64, z1), F.P(ca + x1, cb + d * 0.64, z1), F.P(ca + x0, cb + d * 0.64, z0)], [0, 0, 0.07], roofLook, 3);
      }
    } else {
      slab(p, [
        F.P(ca - w * 0.72, cb - d * 0.7, rz + 0.62), F.P(ca + w * 0.72, cb - d * 0.7, rz + 0.04),
        F.P(ca + w * 0.72, cb + d * 0.7, rz + 0.04), F.P(ca - w * 0.72, cb + d * 0.7, rz + 0.62),
      ], [0, 0, 0.09], roofLook, 3);
    }
  }

  if (k === 0) {
    // kind 0: 숲속 목재 캐빈 쌍타워 + 흔들다리 + 등반 그물 + 직선 미끄럼틀 + 2인 그네 + 흔들놀이
    mound(3.2, 2.7, 1.65, 1.3, 0.56, pad2Look);
    mound(-4.5, 2.7, 1.35, 1.1, 0.44, accentLook);
    playTower(-2.9, -1.2, 1.8, 1.8, 1.65, 0);
    playTower(0.45, -1.2, 1.6, 1.6, 1.5, 0);
    // 흔들다리
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6, sag = Math.sin(t * Math.PI) * 0.18;
      block(p, F, lerp(-2.0, -0.35, t), -1.2, lerp(1.65, 1.5, t) - 0.06 - sag, 0.18, 1.15, 0.05, timber, 0, 1, 3, true);
    }
    for (const s of [-0.56, 0.56]) {
      const rPts = Array.from({ length: 6 }, (_, i) => F.P(lerp(-2.0, -0.35, i / 5), -1.2 + s, lerp(1.65, 1.5, i / 5) + 0.72 - Math.sin((i / 5) * Math.PI) * 0.22));
      tube(p, rPts, 0.022, rope, 5, { ends: 0 });
    }
    const sPts = Array.from({ length: 8 }, (_, i) => {
      const t = i / 7;
      return F.P(-2.9, -0.3 + t * 2.95, Math.max(0.22, lerp(1.65, 0.24, Math.pow(t, 0.88))));
    });
    chuteSlide(sPts, 0.64);
    tube(p, [F.P(-2.9, 2.6, 0.08), sPts[7]], 0.045, frame, 5, { ends: 0 });
    // 그물 등반대
    const nBot = F.P(-5.3, -1.2, 0.1), nTop = F.P(-3.8, -1.2, 1.65);
    for (const sb of [-0.62, 0.62]) tube(p, [add(nBot, mul(N, sb)), add(nTop, mul(N, sb))], 0.042, frame, 6, { ends: 2 });
    for (let i = 1; i <= 4; i++) { const m = mix3(nBot, nTop, i / 5); tube(p, [add(m, mul(N, -0.6)), add(m, mul(N, 0.6))], 0.018, rope, 4, { ends: 0 }); }
    for (const sb of [-0.3, 0, 0.3]) tube(p, [add(nBot, mul(N, sb)), add(nTop, mul(N, sb))], 0.018, rope, 4, { ends: 0 });
    for (let i = 0; i < 5; i++) block(p, F, 1.3 + i * 0.28, -1.2, 0.1 + ((i + 0.5) / 5) * 1.32, 0.26, 0.9, 0.06, timber, 0, 1, 3, true);
    swingSet(4.3, -1.5, false);
    springRider(-1.4, 3.1, accentLook);
    springRider(0.3, 3.3, roofLook);
  } else if (k === 1) {
    // kind 1: 3D 피라미드 로프 정글짐 + 아치 지붕 2열 웨이브 미끄럼틀 + 바구니 그네 + 흔들놀이
    mound(-4.6, 2.5, 1.55, 1.25, 0.54, accentLook);
    mound(4.2, 2.9, 1.45, 1.15, 0.46, pad2Look);
    // 중앙-좌측 대형 3D 피라미드 로프 정글짐 (높이 3.6m!)
    const pcA = -2.8, pcB = -0.75, pH = 3.6, pR = 2.15;
    tube(p, [F.P(pcA, pcB, 0.08), F.P(pcA, pcB, pH)], [0.09, 0.065], frame, 8, { ends: 2 });
    out.posts.push([...xy(F.P(pcA, pcB)), 0.3, pH]);
    const apex = F.P(pcA, pcB, pH - 0.12);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU;
      tube(p, [F.P(pcA + Math.cos(ang) * pR, pcB + Math.sin(ang) * pR, 0.1), apex], 0.02, rope, 4, { ends: 0 });
    }
    for (const f of [0.22, 0.44, 0.66, 0.84]) {
      const rNow = pR * (1 - f) + 0.12, zNow = lerp(0.25, pH - 0.25, f);
      const ring = Array.from({ length: 8 }, (_, i) => F.P(pcA + Math.cos((i / 8) * TAU) * rNow, pcB + Math.sin((i / 8) * TAU) * rNow, zNow));
      tube(p, ring, 0.018, iModColor(f, rope, accentLook), 4, { closed: true });
    }
    // 우측 아치 지붕 조합놀이대 + 2열 웨이브 미끄럼틀 + 로프 사다리
    playTower(1.3, -1.2, 2.1, 1.85, 1.75, 1);
    for (const sa of [-0.42, 0.42]) {
      const sPts = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return F.P(1.3 + sa, -0.25 + t * 3.1, Math.max(0.22, lerp(1.75, 0.24, t) + Math.sin(t * TAU) * 0.11));
      });
      chuteSlide(sPts, 0.56);
    }
    for (let i = 0; i < 6; i++) block(p, F, 2.4 + i * 0.26, -1.2, 0.1 + ((i + 0.5) / 6) * 1.55, 0.24, 0.95, 0.06, timber, 0, 1, 3, true);
    swingSet(4.5, -1.2, true);
    springRider(-1.2, 3.15, accentLook);
    springRider(0.4, 3.3, roofLook);
  } else {
    // kind 2: 전망 스카이타워(경사 날개지붕) + 곡선 미끄럼틀 + 인공암벽 + 흔들다리 + 2인 그네 + 시소 (사진 02 놀이터3 톤!)
    mound(3.6, 2.6, 1.65, 1.3, 0.58, accentLook);
    mound(-4.6, 2.4, 1.4, 1.15, 0.45, pad2Look);
    playTower(-2.3, -1.35, 2.0, 2.0, 1.95, 2);
    playTower(1.1, -1.1, 1.55, 1.55, 1.35, 1);
    // 경사 흔들다리
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6, sag = Math.sin(t * Math.PI) * 0.16;
      block(p, F, lerp(-1.25, 0.3, t), -1.2, lerp(1.95, 1.35, t) - 0.06 - sag, 0.2, 1.1, 0.05, timber, 0, 1, 3, true);
    }
    for (const s of [-0.54, 0.54]) {
      tube(p, Array.from({ length: 6 }, (_, i) => F.P(lerp(-1.25, 0.3, i / 5), -1.2 + s, lerp(1.95, 1.35, i / 5) + 0.72 - Math.sin((i / 5) * Math.PI) * 0.18)), 0.022, rope, 5, { ends: 0 });
    }
    // 곡선 와이드 미끄럼틀
    const cPts = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9;
      return F.P(-2.3 - Math.sin(t * Math.PI * 0.85) * 1.15, -0.3 + t * 3.25, Math.max(0.22, lerp(1.95, 0.24, Math.pow(t, 0.85))));
    });
    chuteSlide(cPts, 0.72);
    // 경사 암벽 등반판 + 컬러 홀드 8개
    slab(p, [F.P(-4.6, -1.9, 0.1), F.P(-4.6, -0.7, 0.1), F.P(-3.3, -0.7, 1.95), F.P(-3.3, -1.9, 1.95)], [0, 0, 0.08], paint("#7E8487"), 3);
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6, sb = i % 2 ? -1.55 : -1.05;
      block(p, F, lerp(-4.5, -3.35, t), sb, lerp(0.22, 1.82, t), 0.12, 0.14, 0.08, i % 2 ? accentLook : roofLook, 0.03, 1, 3);
    }
    // 시소 (앞쪽)
    const ssA = -0.3, ssB = 3.1;
    block(p, F, ssA, ssB, 0.08, 0.16, 0.24, 0.44, frame, 0.02, 1, 2);
    tube(p, [F.P(ssA - 1.35, ssB, 0.32), F.P(ssA + 1.35, ssB, 0.74)], 0.055, accentLook, 6, { ends: 3 });
    for (const [sa, sz] of [[-1.2, 0.36], [1.2, 0.72]]) {
      block(p, F, ssA + sa, ssB, sz, 0.32, 0.28, 0.06, timber, 0.03, 1, 3);
      tube(p, [F.P(ssA + sa * 0.75, ssB - 0.14, sz + 0.22), F.P(ssA + sa * 0.75, ssB + 0.14, sz + 0.22)], 0.016, frame, 5, { ends: 3 });
    }
    swingSet(4.4, -1.4, false);
    springRider(1.6, 3.25, roofLook);
  }

  // 보호자 휴게 벤치
  block(p, F, 4.9, 3.2, 0.1, 2.0, 0.54, 0.44, timber, 0.03, 1, 3, true);
  block(p, F, 4.9, 3.45, 0.54, 2.0, 0.08, 0.38, timber, 0.02, 1, 3, true);

  out.keep = keepBox(F, 0, 0, padW + 0.9, padD + 0.9);
  return out;
}

const iModColor = (f, a, b) => (f > 0.5 ? b : a);

// ── 10. 주민운동시설 (철봉, 허리돌리기, 역기 내리기, 벤치, 1800삼각형 이내) ─

export function gym(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, out = empty();
  const pad = paint("#A9ACA8"), curb = stone("#787C80"), frame = metal("#3A3F45");
  const chrome = metal("#BCC2C8"), sage = metal("#5E7C74"), seatWood = wood("#916846");

  // 1) 탄성 바닥 패드 + 화강석 경계석
  block(p, F, 0, 0, 0, 9.6, 5.8, 0.08, curb, 0.48, 2, 2);
  block(p, F, 0, 0, 0.06, 9.2, 5.4, 0.03, pad, 0.42, 2, 2);

  // 2) 3단 철봉 (좌측)
  const barX = [-3.65, -2.35, -1.05, 0.25], barH = [1.85, 2.15, 2.4];
  barX.forEach((a, i) => {
    const topZ = i === 0 ? barH[0] : i === 3 ? barH[2] : Math.max(barH[i - 1], barH[i]);
    block(p, F, a, -0.95, 0.08, 0.22, 0.22, 0.04, frame, 0.03, 1, 2);
    tube(p, [F.P(a, -0.95, 0.1), F.P(a, -0.95, topZ + 0.08)], 0.048, frame, 7, { ends: 2 });
    out.posts.push([...xy(F.P(a, -0.95)), 0.12, topZ]);
  });
  for (let i = 0; i < 3; i++) {
    tube(p, [F.P(barX[i], -0.95, barH[i]), F.P(barX[i + 1], -0.95, barH[i])], 0.024, chrome, 6, { ends: 0 });
  }

  // 3) 2인 허리돌리기 (중앙 우측)
  const twA = 1.9, twB = -0.85;
  block(p, F, twA, twB, 0.08, 0.34, 0.34, 0.04, frame, 0.04, 1, 2);
  tube(p, [F.P(twA, twB, 0.1), F.P(twA, twB, 1.52)], 0.064, frame, 8, { ends: 2 });
  for (const s of [-1, 1]) {
    tube(p, [F.P(twA + s * 0.54, twB, 0.09), F.P(twA + s * 0.54, twB, 0.16)], 0.25, sage, 10, { ends: 2 });
    tube(p, [F.P(twA, twB, 0.12), F.P(twA + s * 0.54, twB, 0.12)], 0.032, frame, 5, { ends: 0 });
    const hPts = [
      F.P(twA, twB, 1.16), F.P(twA + s * 0.36, twB - 0.18, 1.2),
      F.P(twA + s * 0.4, twB, 1.26), F.P(twA + s * 0.36, twB + 0.18, 1.2), F.P(twA, twB, 1.16),
    ];
    tube(p, hPts, 0.022, chrome, 5, { ends: 0 });
  }
  out.posts.push([...xy(F.P(twA, twB)), 0.45, 1.55]);

  // 4) 역기 내리기 / 렛풀다운 (우측)
  const lpA = 3.7, lpB = -0.65;
  block(p, F, lpA, lpB, 0.08, 0.36, 0.36, 0.04, frame, 0.04, 1, 2);
  tube(p, [F.P(lpA, lpB, 0.1), F.P(lpA, lpB, 2.2)], 0.068, frame, 8, { ends: 2 });
  tube(p, [F.P(lpA, lpB, 0.38), F.P(lpA, lpB + 0.54, 0.42)], 0.042, frame, 6, { ends: 0 });
  block(p, F, lpA, lpB + 0.54, 0.44, 0.44, 0.4, 0.06, sage, 0.06, 1, 3);
  block(p, F, lpA, lpB + 0.24, 0.62, 0.38, 0.07, 0.56, sage, 0.06, 1, 3);
  tube(p, [F.P(lpA, lpB - 0.24, 2.1), F.P(lpA, lpB + 0.58, 1.94)], 0.038, frame, 6, { ends: 3 });
  tube(p, [F.P(lpA - 0.48, lpB + 0.58, 1.88), F.P(lpA + 0.48, lpB + 0.58, 1.88)], 0.024, chrome, 6, { ends: 3 });
  for (const s of [-0.48, 0.48]) tube(p, [F.P(lpA + s, lpB + 0.58, 1.88), F.P(lpA + s, lpB + 0.58, 1.72)], 0.022, paint("#282B2E"), 5, { ends: 2 });
  out.posts.push([...xy(F.P(lpA, lpB)), 0.5, 2.25]);

  // 5) 슬랫 목재 벤치 2개 (앞쪽)
  for (const ba of [-2.05, 2.15]) {
    for (const s of [-0.74, 0.74]) block(p, F, ba + s, 1.58, 0.08, 0.07, 0.46, 0.38, frame, 0, 1, 0);
    for (const sb of [-0.14, 0, 0.14]) block(p, F, ba, 1.58 + sb, 0.45, 1.88, 0.115, 0.045, seatWood, 0.01, 1, 3, true);
    for (const sz of [0.58, 0.74]) block(p, F, ba, 1.82, sz, 1.88, 0.045, 0.12, seatWood, 0.01, 1, 3, true);
    wallBox(out.walls, F, ba, 1.58, 1.88, 0.52);
  }

  out.keep = keepBox(F, 0, 0, 10.0, 6.2);
  return out;
}

// ── 11. 지하주차장 진입로 캐노피 (사진 04 문주 안쪽, 1500삼각형 이내) ─

export function rampRoof(kit, at, { wide = 7.5, long = 14 } = {}) {
  const p = kit.solid, g = kit.glass, F = place(at), { U, N } = F, out = empty();
  const hw = wide / 2, hl = long / 2;
  const darkMetal = metal("#292C30"), frameHi = metal("#3F444A"), granWall = stone("#46494B");
  const tunnelDeep = paint("#1E2024"), glassTint = pane("#465D68");
  const yellow = paint("#DFB228"), black = paint("#24262A"), warmStrip = led("#F5E2B8", 1.75);

  // 1) 양쪽 화강석 옹벽 + 상단 검은 금속·유리 난간
  const wallT = 0.44;
  for (const s of [-1, 1]) {
    const wa = s * (hw + wallT / 2);
    const wallRing = [
      F.P(wa - wallT / 2, hl, 0), F.P(wa - wallT / 2, -hl, 0),
      F.P(wa - wallT / 2, -hl, 1.25), F.P(wa - wallT / 2, hl, 0.52),
    ];
    slab(p, wallRing, mul(U, wallT), granWall, 3);
    for (let i = 0; i <= 4; i++) {
      const b = lerp(hl - 0.3, -hl + 0.3, i / 4), bz = lerp(0.52, 1.25, i / 4);
      block(p, F, wa, b, bz, 0.06, 0.06, 0.95, darkMetal, 0, 1, 2);
    }
    tube(p, [F.P(wa, hl - 0.3, 1.47), F.P(wa, -hl + 0.3, 2.2)], 0.028, frameHi, 5, { ends: 3 });
    card(g, [F.P(wa, hl - 0.3, 0.6), F.P(wa, -hl + 0.3, 1.32), F.P(wa, -hl + 0.3, 2.12), F.P(wa, hl - 0.3, 1.4)], mul(U, s), glassTint);
    wallBox(out.walls, F, wa, 0, wallT + 0.1, long);
  }

  // 2) 아래로 내려가는 어두운 경사로 표현 (땅을 파지 않으므로 바닥 위 +0.025m에서 뒤로 갈수록 어두워지는 콘크리트 홈 + 깊은 지하 어귀!)
  const strips = 10;
  for (let i = 0; i < strips; i++) {
    const b0 = lerp(hl, -hl, i / strips), b1 = lerp(hl, -hl, (i + 1) / strips);
    const f = 1 - (i / strips) * 0.68;
    const shadeTone = [0.24 * f, 0.25 * f, 0.27 * f, 0];
    card(p, [F.P(-hw, b0, 0.025), F.P(hw, b0, 0.025), F.P(hw, b1, 0.025), F.P(-hw, b1, 0.025)], UP, shadeTone);
    // 미끄럼 방지 가로 홈
    card(p, rect(F.P(0, (b0 + b1) / 2, 0.032), U, N, wide - 0.5, 0.07), UP, [0.34 * f, 0.36 * f, 0.38 * f, 0]);
  }
  // 양쪽 노랑·검정 안전 연석 + 노란 중앙선
  for (const s of [-1, 1]) {
    block(p, F, s * (hw - 0.12), 0, 0.025, 0.24, long - 0.2, 0.16, paint("#484B4E"), 0, 1, 2);
  }
  card(p, rect(F.P(0, 0, 0.036), U, N, 0.14, long - 0.4), UP, yellow);
  // 뒤쪽 어두운 지하주차장 터널 어귀 + 상부 깊은 보 + 안쪽 천장 간접등
  card(p, [F.P(-hw, -hl + 0.08, 0.02), F.P(hw, -hl + 0.08, 0.02), F.P(hw, -hl + 0.08, 2.85), F.P(-hw, -hl + 0.08, 2.85)], N, tunnelDeep);
  block(p, F, 0, -hl + 0.25, 2.75, wide + wallT * 2, 0.68, 1.12, darkMetal, 0, 1, 3);
  card(p, rect(F.P(0, -hl + 0.14, 2.35), U, UP, wide * 0.56, 0.14), N, led("#E8CFA0", 1.35));
  wallBox(out.walls, F, 0, -hl, wide + 0.4, 0.5);

  // 3) 검은 금속 포털 프레임 + 유리 캐노피 지붕 (사진 04 우측 안쪽!)
  const roofH = 3.85, frames = 5;
  for (let i = 0; i < frames; i++) {
    const b = lerp(hl - 0.5, -hl + 0.6, i / (frames - 1));
    const hNow = lerp(roofH, roofH - 0.24, i / (frames - 1));
    for (const s of [-1, 1]) block(p, F, s * (hw + wallT / 2), b, 0.5, 0.24, 0.28, hNow - 0.5, darkMetal, 0, 1, 0);
    block(p, F, 0, b, hNow - 0.22, wide + wallT * 2 + 0.34, 0.24, 0.24, darkMetal, 0, 1, 3);
  }
  for (const s of [-1, 1]) {
    slab(p, [
      F.P(s * (hw + wallT / 2 + 0.08), hl, roofH - 0.24), F.P(s * (hw + wallT / 2 + 0.08), -hl, roofH - 0.48),
      F.P(s * (hw + wallT / 2 + 0.08), -hl, roofH - 0.22), F.P(s * (hw + wallT / 2 + 0.08), hl, roofH + 0.02),
    ], mul(U, -s * 0.22), frameHi, 3);
  }
  card(g, [
    F.P(-hw - 0.1, hl, roofH + 0.02), F.P(hw + 0.1, hl, roofH + 0.02),
    F.P(hw + 0.1, -hl, roofH - 0.22), F.P(-hw - 0.1, -hl, roofH - 0.22),
  ], UP, glassTint);
  for (const sa of [-hw * 0.45, hw * 0.45]) {
    card(p, [
      F.P(sa - 0.08, hl - 1.0, roofH - 0.25), F.P(sa + 0.08, hl - 1.0, roofH - 0.25),
      F.P(sa + 0.08, -hl + 1.0, roofH - 0.47), F.P(sa - 0.08, -hl + 1.0, roofH - 0.47),
    ], [0, 0, -1], warmStrip);
  }

  // 4) 입구 높이 제한 표지와 검정/노랑 줄무늬 바 (높이제한 2.5m)
  const barZ = 2.68, barB = hl - 0.45;
  for (let i = 0; i < 8; i++) {
    const a0 = lerp(-hw + 0.4, hw - 0.4, i / 8), a1 = lerp(-hw + 0.4, hw - 0.4, (i + 1) / 8);
    block(p, F, (a0 + a1) / 2, barB, barZ, a1 - a0, 0.12, 0.15, i % 2 ? yellow : black, 0, 1, 3);
  }
  for (const s of [-1, 1]) tube(p, [F.P(s * (hw - 1.1), barB, barZ + 0.15), F.P(s * (hw - 1.1), barB, roofH - 0.22)], 0.015, frameHi, 4, { ends: 0 });
  block(p, F, 0, barB + 0.06, roofH - 0.62, 3.2, 0.09, 0.56, darkMetal, 0.02, 1, 3);
  board(kit, F.P(0, barB + 0.115, roofH - 0.54), N, 0.4, "높이제한 2.5m", { paper: "#22262A", ink: "#F2C638", most: 3.0, glow: 1.15 });

  out.lights.push([...F.P(0, 2.0, roofH - 0.35), 0.72], [...F.P(0, -3.5, roofH - 0.5), 0.68]);
  out.keep = keepBox(F, 0, 0, wide + 1.4, long + 1.2);
  return out;
}
