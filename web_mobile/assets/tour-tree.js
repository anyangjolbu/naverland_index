// 3D 임장의 나무와 풀. 줄기에서 큰가지와 잔가지로 갈라지는 뼈대를 세우고, 가지 끝마다 잎 사진이 달린 잔가지를 둘러 붙인다.
// 가까운 나무는 그대로, 조금 먼 나무는 성기게, 더 먼 나무는 옆과 위에서 미리 찍어 둔 그림으로 그린다. 바뀔 때는 0.4초 동안 점묘로 섞는다.
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshDepthMaterial, MeshLambertMaterial, OrthographicCamera, Scene,
  ShaderMaterial, Vector4, WebGLRenderTarget,
} from "./vendor/three.js?v=188c";
import { air, dress, SHADE } from "./tour-air.js?v=20261227afar3";
import { foliage, LEAF, MATTER, matter, MATTER_GLSL } from "./tour-matter.js?v=20261227afar3";
import { tier } from "./tour-tier.js?v=20261227afar3";
import { dice, ease, Herd, mix } from "./tour-mold.js?v=20261227afar3";
import { Streets } from "./tour-road.js?v=20261227afar3";
import { inside, rgb } from "./tour-world.js?v=20261227afar3";

// 계절(새잎의 싱그러움, 단풍, 앙상함), 그리고 눈과 사람 사이를 가로막는 잎을 비켜 주는 거리(m)
export const season = { uSeason: { value: [1, 0, 0] }, uNear: { value: 1.5 } };

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ── 나무의 종류 ─────────────────────────────────────────────

// 키를 1로 본 치수다. fork: 갈라지는 높이, rise: 큰가지가 솟는 각(도), low와 wide: 수관의 아래와 반지름, round: 수관의 높이마다의 폭,
// fat: 줄기의 반지름, puffs와 puff: 잎 뭉치의 수와 반지름, card: 잔가지 사진의 크기, lead: 줄기가 꼭대기까지 곧게 가는 정도
const dome = (a, b, k) => (t) => Math.sin(Math.PI * mix(a, b, t)) ** k;
const KINDS = [
  { name: "느티나무", leaf: LEAF.elm, fork: 0.22, limbs: 6, rise: 64, low: 0.27, wide: 0.41, round: dome(0.14, 0.89, 0.72), fat: 0.0185, puffs: 31, puff: 0.108, card: 0.138, lead: 0 },
  { name: "양버즘나무", leaf: LEAF.plane, fork: 0.3, limbs: 6, rise: 52, low: 0.31, wide: 0.31, round: dome(0.17, 0.92, 0.66), fat: 0.021, puffs: 27, puff: 0.1, card: 0.15, lead: 0.72 },
  { name: "은행나무", leaf: LEAF.ginkgo, fork: 0.2, limbs: 10, rise: 50, low: 0.21, wide: 0.27, round: (t) => mix(0.72, 1, ease(0, 0.24, t)) * (1 - 0.8 * ease(0.2, 1.08, t)), fat: 0.0165, puffs: 31, puff: 0.082, card: 0.118, lead: 0.93 },
  { name: "소나무", leaf: LEAF.pine, fork: 0.5, limbs: 11, rise: 14, low: 0.52, wide: 0.3, round: (t) => 1 - 0.62 * t, fat: 0.0155, puffs: 24, puff: 0.108, card: 0.125, lead: 0.97, plate: 0.42 },
  { name: "단풍나무", leaf: LEAF.plane, fork: 0.13, limbs: 5, rise: 58, low: 0.24, wide: 0.46, round: dome(0.24, 0.87, 0.6), fat: 0.016, puffs: 27, puff: 0.115, card: 0.13, lead: 0 },
  { name: "조형소나무", leaf: LEAF.pine, fork: 0.42, limbs: 7, rise: 10, low: 0.42, wide: 0.41, round: (t) => 1 - 0.45 * t, fat: 0.022, puffs: 14, puff: 0.158, card: 0.114, lead: 0.9, plate: 0.25 },
  { name: "공작단풍", leaf: LEAF.plane, fork: 0.36, limbs: 7, rise: 34, low: 0.14, wide: 0.54, round: dome(0.06, 0.92, 0.48), fat: 0.032, puffs: 27, puff: 0.138, card: 0.122, lead: 0 },
  { name: "배롱나무", leaf: LEAF.box, fork: 0.5, limbs: 12, rise: 54, low: 0.46, wide: 0.48, round: dome(0.15, 0.92, 0.68), fat: 0.0185, puffs: 28, puff: 0.134, card: 0.13, lead: 0 },
];
export const SCULPT = 5; // 조형소나무
const PLANE = 1, PINE = 3, LACE = 6, CRAPE = 7;

// 3점·4점 베지어 곡선으로 구불구불한 줄기와 가지를 만든다
function curve(pts, steps) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    if (pts.length === 3) {
      out.push([0, 1, 2].map((k) => u * u * pts[0][k] + 2 * u * t * pts[1][k] + t * t * pts[2][k]));
    } else {
      out.push([0, 1, 2].map((k) => u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k]));
    }
  }
  return out;
}

// 조형소나무 뼈대: 세 가지 다른 꼴(굵은 S자, 크게 기운 꼴, 웅장한 쌍간)
// 줄기는 2.4~3m 높이(0.32~0.34)에서 (0, 0)을 매끄럽게 지나 버팀목에 정확히 안긴다
function sculptFrame(seed, variant) {
  const k = KINDS[SCULPT], luck = dice(seed + variant * 97), limbs = [], puffs = [];
  const trunkSpecs = [
    // 0: 매끈하게 굽이치는 S자 조형소나무 (접선 연속으로 꺾임 없이 흐른다)
    {
      low: [[0.03, 0, 0.01], [0.025, 0.17, 0.01], [0.0, 0.33, 0.0]],
      high: [[0.0, 0.33, 0.0], [-0.075, 0.52, -0.03], [-0.15, 0.68, -0.02], [0.03, 0.89, 0.01]],
      arms: [
        [0.44, 0.25, 0.42, -0.03, 1.2],
        [0.52, 2.65, 0.39, 0.0, 1.14],
        [0.61, 4.45, 0.35, 0.02, 1.08],
        [0.7, 1.35, 0.31, 0.03, 1.02],
        [0.78, 3.45, 0.26, 0.04, 0.96],
        [0.85, 5.55, 0.21, 0.04, 0.9],
      ],
      crowns: [[0.03, 0.92, 0.01, 1.28], [-0.08, 0.88, 0.06, 0.92]],
    },
    // 1: 한쪽으로 우아하게 기울며 반대편의 긴 낮은 가지가 균형을 잡는다
    {
      low: [[-0.03, 0, -0.01], [-0.025, 0.17, -0.01], [0.0, 0.33, 0.0]],
      high: [[0.0, 0.33, 0.0], [0.075, 0.51, 0.03], [0.18, 0.7, 0.04], [0.12, 0.87, -0.02]],
      arms: [
        [0.42, 3.15, 0.39, -0.02, 1.2],
        [0.5, 0.65, 0.35, -0.01, 1.12],
        [0.59, 5.05, 0.36, 0.01, 1.08],
        [0.67, 2.15, 0.32, 0.02, 1.04],
        [0.75, 4.1, 0.27, 0.03, 0.96],
        [0.82, 0.15, 0.22, 0.04, 0.9],
      ],
      crowns: [[0.12, 0.9, -0.02, 1.28], [0.01, 0.86, 0.07, 0.92]],
    },
    // 2: 중간에서 둘로 갈라져 층층이 구름 판을 띄우는 쌍간 조형소나무 (사진 13 오른쪽)
    {
      low: [[-0.02, 0, 0.01], [-0.02, 0.17, 0.005], [0.0, 0.33, 0.0]],
      high: [[0.0, 0.33, 0.0], [0.06, 0.51, -0.015], [0.13, 0.71, -0.03], [0.06, 0.89, -0.01]],
      fork: [[0.02, 0.41, -0.005], [-0.14, 0.53, -0.05], [-0.26, 0.68, -0.05], [-0.23, 0.78, -0.02]],
      arms: [
        [0.48, 0.45, 0.38, -0.01, 1.16],
        [0.58, 4.7, 0.35, 0.02, 1.1],
        [0.67, 1.85, 0.32, 0.03, 1.04],
        [0.76, 3.65, 0.26, 0.04, 0.96],
        [0.84, 5.7, 0.21, 0.04, 0.92],
      ],
      forkArms: [
        [0.55, 2.75, 0.28, 0.0, 1.08],
        [0.92, 3.85, 0.2, 0.03, 1.0],
      ],
      crowns: [[0.06, 0.92, -0.01, 1.24], [-0.23, 0.81, -0.02, 1.14]],
    },
  ];
  const spec = trunkSpecs[variant % 3];
  const stemPts = [...curve(spec.low, 4), ...curve(spec.high, 9).slice(1)];
  const stemFat = stemPts.map((p, i) => {
    const t = i / (stemPts.length - 1), flare = i === 0 ? 1.9 : i === 1 ? 1.42 : i === 2 ? 1.14 : 1;
    return k.fat * Math.max(0.24, 1 - t ** 1.12 * 0.76) * flare;
  });
  limbs.push([stemPts, stemFat, 0]);
  const sampleStem = (pts, fats, h) => {
    for (let i = 0; i < pts.length - 1; i++) {
      if (h <= pts[i + 1][1] || i === pts.length - 2) {
        const s = Math.min(1, Math.max(0, (h - pts[i][1]) / Math.max(1e-5, pts[i + 1][1] - pts[i][1])));
        return [lerp(pts[i], pts[i + 1], s), mix(fats[i], fats[i + 1], s)];
      }
    }
    return [pts[0], fats[0]];
  };

  const addArm = (base, r0, ang, reach, rise, size) => {
    const ca = Math.cos(ang), sa = Math.sin(ang), bend = (luck() < 0.5 ? -1 : 1) * 0.075;
    const p1 = [base[0] + ca * reach * 0.36 - sa * bend, base[1] - 0.042, base[2] + sa * reach * 0.36 + ca * bend];
    const p2 = [base[0] + ca * reach * 0.74 + sa * bend * 0.45, base[1] + rise * 0.32 - 0.014, base[2] + sa * reach * 0.74 - ca * bend * 0.45];
    const end = [base[0] + ca * reach, base[1] + rise + 0.028, base[2] + sa * reach];
    const path = curve([base, p1, p2, end], 6), w0 = Math.min(r0 * 0.68, k.fat * 0.62);
    const width = path.map((_, j) => w0 * mix(1, 0.28, j / 6));
    limbs.push([path, width, 1]);
    // 가지 끝에서 옆으로 갈라져 납작한 잎 판을 받치는 작은 가지들
    const tip = path[path.length - 1], pre = path[path.length - 3];
    for (const side of [-1, 1]) {
      const sa2 = ang + side * mix(0.6, 0.9, luck()), sr = 0.095 * size;
      const subEnd = [pre[0] + Math.cos(sa2) * sr, pre[1] + 0.024, pre[2] + Math.sin(sa2) * sr];
      limbs.push([[pre, lerp(pre, subEnd, 0.5), subEnd], [width[4] * 0.76, width[4] * 0.48, 0.0024], 2]);
    }
    puffs.push({ c: [tip[0], tip[1] + 0.016, tip[2]], out: unit([ca, 0.35, sa]), size, pad: true });
    if (reach > 0.29) {
      const side = (luck() < 0.5 ? -1 : 1) * 0.07;
      puffs.push({ c: [lerp(p1, p2, 0.55)[0] - sa * side, lerp(p1, p2, 0.55)[1] + 0.045, lerp(p1, p2, 0.55)[2] + ca * side], out: unit([ca, 0.5, sa]), size: size * 0.82, pad: true });
    }
  };

  for (const [h, ang, reach, rise, size] of spec.arms) {
    const [base, r0] = sampleStem(stemPts, stemFat, h);
    addArm(base, r0, ang + (luck() - 0.5) * 0.16, reach * mix(0.95, 1.06, luck()), rise, size);
  }
  if (spec.fork) {
    const fPts = curve(spec.fork, 7), fFat = fPts.map((_, i) => k.fat * mix(0.68, 0.25, i / 7));
    limbs.push([fPts, fFat, 1]);
    for (const [s, ang, reach, rise, size] of spec.forkArms) {
      const idx = Math.min(fPts.length - 1, Math.round(s * (fPts.length - 1)));
      addArm(fPts[idx], fFat[idx], ang, reach, rise, size);
    }
  }
  for (const [cx, cy, cz, size] of spec.crowns) {
    puffs.push({ c: [cx, cy, cz], out: [0, 1, 0], size, pad: true });
  }
  return { ...k, kind: SCULPT, limbs, puffs, middle: [0, 0.66, 0] };
}

// 공작단풍 뼈대: 짧은 구불구불한 줄기에서 매끈한 우산 지붕처럼 퍼져 땅 가까이 늘어지는 수관
function laceFrame(seed) {
  const k = KINDS[LACE], luck = dice(seed), limbs = [], puffs = [];
  const leanX = (luck() - 0.5) * 0.16, leanZ = (luck() - 0.5) * 0.16;
  const trunk = curve([[0, 0, 0], [leanX * 0.5, 0.15, leanZ * 0.5], [leanX, 0.32, leanZ], [leanX * 0.65, 0.44, leanZ * 0.65]], 8);
  const tFat = trunk.map((_, i) => k.fat * (i === 0 ? 1.65 : i === 1 ? 1.25 : 1) * mix(1, 0.58, i / 8));
  limbs.push([trunk, tFat, 0]);
  const hub = trunk[trunk.length - 1], turn = luck() * TAU;

  for (let i = 0; i < 7; i++) {
    const a = turn + (i / 7) * TAU + (luck() - 0.5) * 0.22, ca = Math.cos(a), sa = Math.sin(a);
    const reach = mix(0.42, 0.5, luck()), peak = mix(0.7, 0.79, luck()), drop = mix(0.18, 0.28, luck());
    const start = lerp(trunk[5], hub, luck());
    const p1 = [start[0] + ca * reach * 0.38, peak, start[2] + sa * reach * 0.38];
    const p2 = [start[0] + ca * reach * 0.82, mix(peak, drop, 0.3), start[2] + sa * reach * 0.82];
    const end = [start[0] + ca * reach, drop, start[2] + sa * reach];
    const path = curve([start, p1, p2, end], 7), r0 = k.fat * 0.44;
    limbs.push([path, path.map((_, j) => r0 * mix(1, 0.2, j / 7)), 1]);
    // 우산 지붕·어깨·늘어진 자락이 틈 없이 이어지도록 배치
    puffs.push({ c: [path[2][0], path[2][1] + 0.02, path[2][2]], out: unit([ca * 0.45, 0.9, sa * 0.45]), size: mix(1.02, 1.18, luck()), droop: 0.28 });
    puffs.push({ c: [path[5][0], path[5][1] + 0.01, path[5][2]], out: unit([ca, 0.3, sa]), size: mix(1.0, 1.18, luck()), droop: 0.68 });
    puffs.push({ c: [end[0] * 0.98, Math.max(0.14, end[1] - 0.03), end[2] * 0.98], out: unit([ca, -0.2, sa]), size: mix(0.95, 1.12, luck()), droop: 1.0 });
    // 가지 사이 빈틈을 메우는 중간 늘어짐 뭉치
    const midA = a + Math.PI / 7, midR = reach * 0.84;
    if (i < 5) puffs.push({ c: [hub[0] + Math.cos(midA) * midR, mix(0.32, 0.5, luck()), hub[2] + Math.sin(midA) * midR], out: unit([Math.cos(midA), 0.12, Math.sin(midA)]), size: mix(0.92, 1.08, luck()), droop: 0.85 });
    for (const s of [-1, 1]) {
      const sa2 = a + s * 0.36, q0 = path[4], q1 = [q0[0] + Math.cos(sa2) * 0.14, q0[1] - 0.05, q0[2] + Math.sin(sa2) * 0.14], q2 = [q0[0] + Math.cos(sa2) * 0.2, Math.max(0.12, q0[1] - 0.24), q0[2] + Math.sin(sa2) * 0.2];
      limbs.push([[q0, q1, q2], [0.0055, 0.0034, 0.0018], 2]);
    }
  }
  puffs.push({ c: [hub[0], 0.76, hub[2]], out: [0, 1, 0], size: 1.24, droop: 0.12 });
  return { ...k, kind: LACE, limbs, puffs, middle: [hub[0], 0.44, hub[2]] };
}

// 배롱나무 뼈대: 땅에서 매끈한 줄기 5개가 우아하게 휘며 벌어져 오르고 위에 풍성한 둥근 수관
function crapeFrame(seed) {
  const k = KINDS[CRAPE], luck = dice(seed), limbs = [], puffs = [];
  const stems = 5, turn = luck() * TAU;
  for (let i = 0; i < stems; i++) {
    const a = turn + (i / stems) * TAU + (luck() - 0.5) * 0.28, ca = Math.cos(a), sa = Math.sin(a);
    const rootR = mix(0.018, 0.036, luck()), spread = mix(0.19, 0.28, luck()), topH = mix(0.5, 0.62, luck());
    const sway = (i % 2 ? 1 : -1) * 0.065;
    const p0 = [ca * rootR, 0, sa * rootR];
    const p1 = [ca * (rootR + spread * 0.4) - sa * sway, topH * 0.42, sa * (rootR + spread * 0.4) + ca * sway];
    const p2 = [ca * spread, topH, sa * spread];
    const path = curve([p0, p1, p2], 6), r0 = k.fat * mix(0.82, 1.1, luck());
    limbs.push([path, path.map((_, j) => r0 * (j === 0 ? 1.42 : 1) * mix(1, 0.46, j / 6)), 0]);
    for (let b = 0; b < 2; b++) {
      const ba = a + (b ? 0.52 : -0.52) + (luck() - 0.5) * 0.22, reach = mix(0.18, 0.28, luck()), endH = mix(0.72, 0.91, luck());
      const base = path[b ? 5 : 4];
      const mid = [base[0] + Math.cos(ba) * reach * 0.55, mix(base[1], endH, 0.56), base[2] + Math.sin(ba) * reach * 0.55];
      const end = [base[0] + Math.cos(ba) * reach, endH, base[2] + Math.sin(ba) * reach];
      limbs.push([curve([base, mid, end], 4), [r0 * 0.45, r0 * 0.35, r0 * 0.24, r0 * 0.16, 0.0024], 1]);
      puffs.push({ c: [end[0], end[1] + 0.015, end[2]], out: unit([end[0], end[1] - 0.5, end[2]]), size: mix(1.0, 1.22, luck()) });
      puffs.push({ c: [mid[0] * 1.08, mid[1] + 0.025, mid[2] * 1.08], out: unit([mid[0], mid[1] - 0.46, mid[2]]), size: mix(0.88, 1.06, luck()) });
    }
  }
  // 수관 안쪽과 꼭대기를 풍성하게 메우는 뭉치들
  for (let i = 0; i < 8; i++) {
    const a = turn + i * 0.785 + 0.25, r = i < 3 ? 0.06 : mix(0.12, 0.25, luck());
    const c = [Math.cos(a) * r, i < 3 ? mix(0.84, 0.93, luck()) : mix(0.68, 0.82, luck()), Math.sin(a) * r];
    puffs.push({ c, out: unit([c[0], 0.85, c[2]]), size: mix(0.98, 1.15, luck()) });
  }
  return { ...k, kind: CRAPE, limbs, puffs, middle: [0, 0.72, 0] };
}

// 뼈대: 가지는 [지나는 점들, 점마다의 굵기, 몇 번째로 갈라졌는지], 뭉치는 { c: 가운데, out: 나무에서 바깥쪽 }
function frame(kind, seed, variant = 0) {
  if (kind === SCULPT) return sculptFrame(seed, variant);
  if (kind === LACE) return laceFrame(seed);
  if (kind === CRAPE) return crapeFrame(seed);
  const k = KINDS[kind], luck = dice(seed), pine = kind === PINE, limbs = [], puffs = [], trunk = [], fat = [];
  const top = k.lead || k.fork + 0.1, bend = pine ? 0.03 : 0.012, sway = [luck() * TAU, luck() * TAU];
  const stem = (h) => [bend * Math.sin(h * 5.2 + sway[0]) * ease(0, 0.3, h), h, bend * Math.sin(h * 4.1 + sway[1]) * ease(0, 0.3, h)];
  const thick = (h) => k.fat * (k.lead ? Math.max(0.12, 1 - (h / top) ** 1.25 * 0.9) : 1 - 0.2 * (h / top));
  for (const h of [0, 0.016, 0.05, 0.11]) { trunk.push(stem(h)); fat.push(thick(h) * [1.75, 1.32, 1.08, 1][trunk.length - 1]); }
  for (let i = 1; i <= 6; i++) { const h = mix(0.11, top, i / 6); trunk.push(stem(h)); fat.push(thick(h)); }
  limbs.push([trunk, fat, 0]);
  const middle = [0, k.low + (1 - k.low) * 0.42, 0], turn = luck() * TAU;

  for (let i = 0; i < k.limbs; i++) {
    const t = (i + 0.5) / k.limbs, a = turn + (k.lead ? i * 2.39996 : (i / k.limbs) * TAU) + (luck() - 0.5) * 0.5;
    const from = k.lead ? mix(k.fork, top - 0.07, pine ? t ** 0.85 : t) : k.fork + 0.02 + luck() * 0.06, h = (from - k.low) / (1 - k.low);
    const reach = k.lead ? k.wide * k.round(Math.max(0, h + 0.12)) * mix(0.68, 0.95, luck()) : k.wide * mix(0.52, 0.72, luck()), rise = (k.rise + (luck() - 0.5) * 16) * RAD * (k.lead && !pine ? mix(0.85, 1.2, t) : 1);
    const base = stem(from), up = pine ? mix(-0.02, 0.09, t) + (luck() - 0.4) * 0.04 : Math.min(0.97 - from, Math.tan(rise) * reach * (k.lead ? 0.62 : 0.78)), end = [base[0] + Math.cos(a) * reach, from + up, base[2] + Math.sin(a) * reach];
    const lift = pine ? -0.02 : 0.07 * (k.lead ? 0.4 : 1), path = [], width = [], r = Math.min(thick(from) * 0.62, k.fat * (k.lead ? 0.44 : 0.52));
    for (let j = 0; j <= 5; j++) {
      const s = j / 5, bow = Math.sin(s * Math.PI), wag = (luck() - 0.5) * 0.022 * bow;
      path.push([mix(base[0], end[0], s) - Math.sin(a) * wag, mix(base[1], end[1], s) + lift * bow * (k.lead ? 1 : 1 - s) + (luck() - 0.5) * 0.012 * bow, mix(base[2], end[2], s) + Math.cos(a) * wag]);
      width.push(r * mix(1, 0.3, s));
    }
    limbs.push([path, width, 1]);
    if (pine) for (const s of [0.55, 0.98]) { // 소나무의 잎은 가지 위에 납작한 판으로 얹힌다
      const at = lerp(base, end, s), side = (luck() - 0.5) * 0.12;
      puffs.push({ c: [at[0] - Math.sin(a) * side, at[1] + 0.022, at[2] + Math.cos(a) * side], out: [Math.cos(a), 0.4, Math.sin(a)], size: mix(0.8, 1.12, luck()) });
    }
  }
  if (pine) for (let i = 0; i < 2; i++) puffs.push({ c: [stem(0.95)[0] + (i - 0.5) * 0.09, 0.93 + i * 0.03, stem(0.95)[2] + (luck() - 0.5) * 0.08], out: [0, 1, 0], size: 1 });
  else for (let i = 0; i < k.puffs; i++) {
    const t = ((i + 0.5) / k.puffs) ** 0.92, a = i * 2.39996 + luck() * 0.7, r = Math.max(0, k.wide * k.round(t) - k.puff * 0.5) * (i % 5 === 4 ? 0.45 : mix(0.78, 1, luck())), h = mix(k.low + k.puff * 0.45, 1 - k.puff * 0.75, t);
    const c = [Math.cos(a) * r, h + (luck() - 0.5) * 0.05, Math.sin(a) * r];
    puffs.push({ c, out: unit(add(c, middle, -1)), size: mix(0.82, 1.16, luck()) });
  }
  // 뭉치마다 가장 가까운 가지에서 잔가지를 낸다
  const roots = limbs.flatMap(([path, width, rank]) => path.map((p, i) => ({ p, r: width[i], rank, i, way: unit(add(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)], -1)) }))).filter(({ rank, i, p }) => (rank ? i > 0 : k.lead && p[1] > k.fork));
  for (const { c } of puffs) {
    let best = roots[0], least = 1e9;
    for (const root of roots) { const cost = far(root.p, c) + 2.6 * Math.max(0, root.p[1] - c[1] + 0.03) + 0.16 * (1 - dot(root.way, unit(add(c, root.p, -1)))); if (cost < least) { least = cost; best = root; } }
    const bow = lerp(best.p, c, 0.5);
    limbs.push([[best.p, [bow[0], bow[1] - 0.012 + (luck() - 0.5) * 0.02, bow[2]], c], [Math.min(best.r * 0.6, 0.0052), 0.0034, 0.0016], 2]);
  }
  return { ...k, kind, limbs, puffs, middle };
}

// ── 점과 면 ─────────────────────────────────────────────────

// aTone의 첫째 값은 밝기이고 0보다 작으면 나무껍질이다. 둘째 값은 잔가지마다 다른 0~1의 수이고
class Body {
  constructor() { Object.assign(this, { at: [], normal: [], uv: [], tone: [], index: [] }); }

  limb(path, width, sides, shade = 1, lobes = false) {
    const first = this.at.length / 3, last = path.length - 1;
    let side = null, long = 0;
    path.forEach((p, i) => {
      const dir = unit(add(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)], -1));
      side = side ? unit(add(side, dir, -dot(side, dir))) : unit(cross(dir, Math.abs(dir[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const next = cross(dir, side);
      if (i) long += far(p, path[i - 1]);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * TAU, out = add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], next, Math.sin(a));
        this.at.push(...add(p, out, width[i] * (lobes && i < 2 ? 1 + 0.2 * Math.sin(a * 5 + 1) : 1)));
        this.normal.push(...out);
        this.uv.push(a * width[0] * 0.8, long);
        this.tone.push(-shade, 0);
        if (i < last && k < sides) { const o = first + i * (sides + 1) + k; this.index.push(o, o + 1, o + sides + 2, o, o + sides + 2, o + sides + 1); }
      }
    });
  }

  // 밑동 p에서 grow 쪽으로 자란 잔가지 사진 한 장. face는 사진이 보는 쪽, soft는 빛을 받는 쪽, swell은 사진 한 장이 공처럼 둥글게 빛을 받는 정도다
  // fold는 사진을 대각선으로 접어 두 세모가 서로 다른 쪽을 보게 하는 정도, tile은 사진 한 장에 되풀이해 담는 잔가지의 수(한 변)다
  card(p, grow, face, soft, size, shade, luck, wide = size, swell = 0.55, fold = 0, tile = 1) {
    const n = this.at.length / 3, across = unit(cross(grow, face)), hub = add(p, grow, size * 0.5);
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = add(add(p, across, (s - 0.5) * wide), grow, t * size);
      this.at.push(...add(q, face, (s === t ? -fold : fold) * size));
      this.normal.push(...unit(add(soft, add(q, hub, -1), swell / size)));
      this.uv.push((luck < 0.5 ? s : 1 - s) * tile, t * tile);
      this.tone.push(shade, luck);
    }
    this.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  geometry() {
    const g = new BufferGeometry(), part = (name, values, size) => g.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
    part("position", this.at, 3);
    part("normal", this.normal, 3);
    part("uv", this.uv, 2);
    part("aTone", this.tone, 2);
    g.setIndex(this.index);
    return g;
  }
}

// 자세한 정도마다: 줄기, 큰가지, 잔가지의 모서리 수, 뭉치마다의 잔가지 사진 수와 크기의 배수
const DETAIL = [[9, 6, 4, 12, 1], [5, 3, 0, 4, 1.72], [3, 0, 0, 2, 2.2]];

function treeGeometry(tree, level) {
  const [trunk, limb, twig, baseCards, grown] = DETAIL[level], body = new Body(), luck = dice(77 + tree.kind * 13), { middle, plate = 1 } = tree;
  const sculpt = tree.kind === SCULPT, lace = tree.kind === LACE, crape = tree.kind === CRAPE;
  const cards = sculpt ? [56, 12, 5][level] : lace ? [25, 7, 4][level] : crape ? [20, 6, 4][level] : baseCards;
  const deep = (p) => ease(0.12, 1, Math.hypot(p[0] - middle[0], (p[1] - middle[1]) * 0.85, p[2] - middle[2]) / tree.wide); // 수관 속은 어둡다
  for (const [path, width, rank] of tree.limbs) {
    const sides = [crape ? Math.min(trunk, 7) : trunk, limb, twig][rank];
    if (!sides) continue;
    const thin = level && path.length > 4 ? path.map((p, i) => [p, width[i]]).filter((_, i) => (rank ? i % 2 === 1 || !i : i !== 1 && i !== 2 && i % 2 === 1) || i === 0 || i === path.length - 1) : path.map((p, i) => [p, width[i]]);
    body.limb(thin.map((v) => v[0]), thin.map((v) => v[1]), sides, rank ? mix(0.62, 0.9, deep(path[path.length - 1])) : 1, !level && !rank && !crape);
  }
  for (const { c, out, size: big, pad, droop = 0 } of tree.puffs) {
    const r = tree.puff * big, turn = luck() * TAU;
    for (let i = 0; i < cards; i++) {
      if (pad) {
        // 조형소나무의 납작하고 넓은 잎 판: 위는 둥글고 아래는 평평하게 깔린다
        const rf = Math.sqrt((i + 0.5) / cards), a = turn + i * 2.39996;
        const domeY = (1 - rf * rf) * 0.9 - 0.16, horiz = [Math.cos(a) * rf, 0, Math.sin(a) * rf];
        const p = [c[0] + horiz[0] * r, c[1] + domeY * r * plate + (luck() - 0.5) * 0.012, c[2] + horiz[2] * r];
        const d = unit([Math.cos(a) * rf * 0.85, 0.35 + (1 - rf) * 0.85, Math.sin(a) * rf * 0.85]);
        const tang = [-Math.sin(a), (luck() - 0.45) * 0.25, Math.cos(a)];
        const grow = unit(add(add(d, tang, (luck() - 0.5) * 1.15), [Math.cos(a), 0.15, Math.sin(a)], 0.5));
        const face = unit(add(d, grow, -dot(d, grow)));
        const size = tree.card * grown * mix(0.86, 1.18, luck()) * (level ? 0.96 : 1), foot = add(p, grow, -size * 0.42);
        const soft = unit([Math.cos(a) * rf * 0.55, 0.65 + (1 - rf) * 0.5, Math.sin(a) * rf * 0.55]);
        const padShade = mix(0.42, 1.08, ease(-0.18, 0.8, domeY)) * mix(0.9, 1.08, luck());
        body.card(foot, grow, face, soft, size, padShade, luck(), size * 1.12, 0.12);
        continue;
      }
      const y = 1 - (2 * (i + 0.5)) / cards, a = turn + i * 2.39996, s = Math.sqrt(1 - y * y);
      const d = unit(add(add([Math.cos(a) * s, y, Math.sin(a) * s], out, 0.55), [0, 1, 0], plate < 1 ? 0.75 : lace ? 0.08 : 0.28)), around = unit(add([luck() - 0.5, luck() - 0.35, luck() - 0.5], d, 0));
      const slide = unit(add(around, d, -dot(around, d)));
      const grow = lace
        ? unit(add(add([d[0] * 0.55, d[1] * 0.35 - droop * 0.85, d[2] * 0.55], slide, 0.45), [0, -0.35 * droop, 0], 1))
        : unit(add(add([d[0] * 0.62, d[1] * 0.62 * (plate < 1 ? 0.5 : 1), d[2] * 0.62], slide, 0.78), [0, 1, 0], plate < 1 ? 0.12 : 0.1));
      const face = unit(add(d, grow, -dot(d, grow)));
      const p = add(c, [d[0], d[1] * plate, d[2]], r * mix(0.25, 0.85, luck())), size = tree.card * grown * mix(0.84, 1.16, luck()), foot = add(p, grow, -size * (lace ? 0.24 : 0.42));
      const soft = unit(add(add([d[0] * 0.6, d[1] * 0.6, d[2] * 0.6], out, 0.5), [0, 1, 0], 0.26));
      let cardLuck = luck();
      // 배롱나무는 바깥·윗쪽 잔가지에 분홍 꽃송이가 군데군데 핀다
      if (crape) cardLuck = d[1] > -0.15 && deep(p) > 0.42 && luck() < 0.46 ? mix(0.66, 0.99, luck()) : mix(0.01, 0.58, luck());
      body.card(foot, grow, face, soft, size, mix(0.56, 1, deep(p)) * mix(0.74, 1, (d[1] + 1) / 2) * mix(0.88, 1.1, luck()), cardLuck, size, tree.kind === PINE ? 0.18 : 0.55, tree.kind === PLANE ? (cardLuck < 0.5 ? 0.2 : -0.2) : 0, tree.kind === PLANE && level ? 2 : 1); // 양버즘나무는 잎이 커서 모로 선 사진이 붓자국처럼 보인다. 접어서 한쪽이 모로 서도 다른 쪽은 보이게 하고, 큰 사진을 쓰는 성긴 나무도 잎은 실제 크기로 둔다
    }
  }
  return body.geometry();
}

// ── 잎과 껍질의 색 ──────────────────────────────────────────

const PAINT = /* glsl */ `
uniform sampler2D uLeaf;
uniform vec3 uSeason;
const int CELL[8] = int[](${KINDS.map((k) => k.leaf).join(", ")});
const vec3 FALL[8] = vec3[](${["#B8702E", "#A98A45", "#E3B22C", "#4D592E", "#A23A24", "#455229", "#82231E", "#A6622B"].map(rgb).join(", ")});
const vec3 BARK[8] = vec3[](${["#7E7469", "#B0A78F", "#81776A", "#6A5548", "#746A60", "#4A413A", "#4F4640", "#ABA08F"].map(rgb).join(", ")});
const float LIGHT[8] = float[](.22, .189, .164, .073, .189, .073, .189, .114); // 잎 그림의 평균 밝기
// 잔가지 사진에서 잎의 색과 있는 곳을 꺼낸다. q는 사진 안의 자리, luck은 잔가지마다 다른 수
vec4 leafAt(int kind, vec2 q, float luck) {
  bool conifer = kind == ${PINE} || kind == ${SCULPT};
  bool bare = !conifer && fract(luck * 7.31) < uSeason.z;
  float crapeBloom = (1. - smoothstep(.4, .7, uSeason.x)) * (1. - smoothstep(.1, .45, uSeason.y)) * (1. - smoothstep(.05, .25, uSeason.z)); // 배롱나무는 여름에 핀다
  bool crapeFlower = kind == ${CRAPE} && crapeBloom > .05 && luck > .62;
  int cell = bare ? ${LEAF.bare} : crapeFlower ? ${LEAF.azalea} : CELL[kind];
  vec2 dx = dFdx(q), dy = dFdy(q), r = q;
  if (conifer || kind == 0 || kind == 2 || kind == 4) { r = fract(q * 2.); if (mod(floor(q.x * 2.) + floor(q.y * 2.), 2.) > .5) r.x = 1. - r.x; dx *= 2.; dy *= 2.; } // 솔잎과 잎이 작은 나무(느티, 은행, 단풍)는 사진 한 장에 네 송이를 담아 실제 크기로 줄인다
  else if (kind == ${PLANE}) { r = fract(q); if (mod(floor(q.x) + floor(q.y), 2.) > .5) r.x = 1. - r.x; } // 양버즘나무는 성긴 나무만 네 송이다(q가 0~2)
  vec4 t = textureGrad(uLeaf, (vec2(float(cell % 4), float(cell / 4)) + vec2(r.x, 1. - r.y)) * vec2(.25, .5), dx * vec2(.25, .5), dy * vec2(.25, .5));
  t.a *= 1. + max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * 262144.)) * (bare ? .4 : conifer ? .13 : .24); // 작게 줄여도 성겨 보이지 않게
  if (bare) return vec4(t.rgb * 1.25, t.a * step(fract(luck * 13.7), .5));
  float l = dot(t.rgb, vec3(.2126, .7152, .0722)) / (crapeFlower ? .149 : LIGHT[kind]), turned = clamp(uSeason.y * 1.7 - luck * .7 + uSeason.z * 1.6, 0., 1.);
  // 톤매핑 채도 증폭(+26%)을 감안해 실제 사진(13·18)의 차분한 올리브빛 소나무, 적자색 공작단풍, 여름빛 배롱나무에 맞춘다
  vec3 olive = mix(${rgb("#28361F")}, ${rgb("#4A5B31")}, smoothstep(.44, 1.48, l)) * mix(.7, 1.1, clamp(l * .72, 0., 1.));
  vec3 c;
  if (kind == ${SCULPT}) c = olive;
  else if (kind == ${PINE}) c = mix(t.rgb * vec3(1.05, 1.12, 1.), olive, .48);
  else if (kind == ${LACE}) {
    c = mix(${rgb("#3A2426")}, ${rgb("#5C3834")}, smoothstep(.46, 1.42, l)) * mix(.60, 1.14, clamp(l * .72, 0., 1.));
    t.a = smoothstep(.16, .76, t.a); // 잘게 갈라진 공작단풍 잎의 하늘거리는 가장자리
  } else if (kind == ${CRAPE}) {
    vec3 foliageCol = mix(${rgb("#34472A")}, ${rgb("#566B3C")}, smoothstep(.45, 1.4, l)) * mix(.66, 1.12, clamp(l * .72, 0., 1.));
    if (crapeFlower) {
      float petal = smoothstep(.02, .11, t.r - t.g);
      vec3 pink = mix(${rgb("#9E4268")}, ${rgb("#D66B95")}, smoothstep(.42, 1.35, l));
      c = mix(foliageCol, pink, petal * crapeBloom);
    } else c = foliageCol;
  } else c = mix(t.rgb, vec3(l * LIGHT[kind]), kind == 1 || kind == 4 ? .38 : .26) * mix(vec3(.58, .67, .60), vec3(.71, .77, .60), uSeason.x) * mix(.8, 1.16, fract(luck * 5.77)); // 서울의 여름 가로수는 형광빛이 아니라 차분한 풀빛이고, 가지마다 밝기가 다르다
  c = mix(c, FALL[kind] * l, turned * (conifer ? .08 : kind == ${LACE} ? .85 : 1.));
  return vec4(c, t.a);
}
vec3 barkAt(int kind, vec3 pattern, float up, float spot) {
  bool conifer = kind == ${PINE} || kind == ${SCULPT};
  vec3 c = conifer ? mix(BARK[kind], ${rgb("#6E5443")}, smoothstep(.24, .58, up)) : BARK[kind];
  if (kind == 1) c = mix(c, mix(${rgb("#7F8461")}, ${rgb("#D8D0B8")}, step(.56, spot)), step(.44, abs(spot - .5) + .36)); // 버즘처럼 벗겨진 얼룩
  if (kind == ${CRAPE}) c = mix(c, mix(${rgb("#8E806F")}, ${rgb("#D5CCB9")}, step(.52, spot)), step(.36, abs(spot - .5) + .26)); // 배롱나무의 매끈한 얼룩
  return c * mix(vec3(1.), pattern, kind == 1 ? .5 : kind == ${CRAPE} ? .32 : .95);
}
vec3 treeTint(vec4 luck) { return mix(vec3(.86, .9, .92), vec3(1.14, 1.08, .98), luck.x) * mix(vec3(1.), vec3(mix(.78, 1.16, luck.z), mix(1.1, .86, luck.z), .9), uSeason.y * .6); }`;

const BODY_HEAD = `attribute vec2 aTone; attribute vec4 aLuck; uniform float uTime; uniform sampler2D uNoise; varying vec4 vLeaf; varying vec2 vTone; varying vec4 vLuck; varying vec3 vOut;`;
// aSince는 이 단계로 나타난 시각이고, 0보다 작으면 이 단계에서 물러난 시각이다. vKeep은 점묘에서 남길 [아래, 위]이며 두 단계가 서로 빈틈없이 맞물린다
const BLEND = `attribute float aSince; varying vec2 vKeep;
vec2 blend(float now) { float t = clamp((now - abs(aSince)) * 2.4, 0., 1.); return aSince < 0. ? vec2(t, 2.) : vec2(-1., t >= 1. ? 2. : t); }`;
const BODY = /* glsl */ `
vec3 o = instanceMatrix[3].xyz; float tall = instanceMatrix[1].y, away = distance(o.xz, cameraPosition.xz);
vLeaf = vec4(aTone.x < 0. && aTone.y < 1.5 ? uv * tall : uv, position.y, 0.); vTone = aTone; vLuck = aLuck; vOut = normalize(mat3(instanceMatrix) * normal);
vKeep = blend(uTime);
if (vKeep.x >= 1.) transformed *= 0.;
vec3 way = vec3(.82, 0., .57) * mat3(instanceMatrix) / tall; // 나무가 어느 쪽으로 돌아 서 있든 모두 바람을 따라 같은 쪽으로 휜다
float gust = smoothstep(.3, .8, textureLod(uNoise, (o.xz - uTime * vec2(4.1, 2.85)) * .011, 0.).r); // 초속 5m로 동네를 지나가는 돌풍
float wind = (.25 + 1.5 * gust) * (1. + .22 * sin(uTime * 1.35 + aLuck.x * 6.3));
transformed += way * .011 * wind * position.y * position.y;
if (aTone.x > 0.) transformed.xyz += sin(uTime * vec3(2.9, 2.3, 3.4) + position.zxy * 23. + aTone.y * 40. + o.x) * .0032 * min(uv.y, 1.);`;

const GRAIN = `fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))`; // 화소마다 고르게 흩어진 0~1

const BODY_COLOR = /* glsl */ `
float grain = ${GRAIN};
if (grain < vKeep.x || grain >= vKeep.y) discard;
int kind = int(vLuck.y + .5);
if (vTone.x < 0.) {
  int barkKind = kind == ${PINE} || kind == ${SCULPT} ? ${MATTER.pine} : ${MATTER.bark};
  vec2 q = vLeaf.xy; Skin a = skinOf(barkKind, q, dFdx(q), dFdy(q));
  diffuseColor.rgb = barkAt(kind, patternOf(barkKind, a.color), vLeaf.z, texture2D(uNoise, q * vec2(1.6, .55)).r) * -vTone.x * mix(.7, 1., smoothstep(0., .035, vLeaf.z));
  vec3 n = normalize(vOut), t = normalize(cross(vec3(0., 1., .02), n));
  bent = normalize(n + (t * a.slope.x + cross(n, t) * a.slope.y) * exp(-distance(cameraPosition, vAt) / 16.) * (kind == ${CRAPE} ? .28 : 1.));
} else {
  vec4 t = leafAt(kind, vLeaf.xy, vTone.y);
  float facing = abs(dot(normalize(cross(dFdx(vAt), dFdy(vAt))), normalize(vAt - cameraPosition)));
  if (kind == ${PLANE}) t.a = min(t.a, 1.) * smoothstep(-.08, .08, facing - .41 - .09 * sin(vLeaf.x * 19. + vTone.y * 40.) * sin(vLeaf.y * 17. + vTone.y * 23.)); // 잎이 큰 양버즘나무는 두세 배로 눌린 잎부터 뺀다. 잎만 한 얼룩마다 빠지는 때가 달라 사진이 통째로 사라지지 않는다
  else t.a *= smoothstep(.08, .34, facing); // 모로 선 사진은 실처럼 보이므로 뺀다
  diffuseColor = vec4(t.rgb * treeTint(vLuck) * vTone.x, t.a * mix(.3, 1., smoothstep(uNear * .8, uNear + .6, distance(vAt, cameraPosition))));
}`;

// 해를 등진 잎은 빛이 비쳐 노르스름하게 밝다
const THROUGH = `if (vTone.x > 0.) outgoingLight += diffuseColor.rgb * (sunHit * .3 + uSunColor * .08) * vec3(1.1, 1., .5) * pow(max(dot(normalize(vAt - cameraPosition), uSun), 0.), 2.);`;
const KEEP = "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"; // 잎은 앞뒤가 없으므로 뒷면에서도 바깥을 보는 방향을 그대로 쓴다
const smooth = (material) => { const first = material.onBeforeCompile; material.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", KEEP); }; return material; };

// ── 먼 나무의 그림 ──────────────────────────────────────────

// 종류마다 옆에서 둘, 비스듬히 위에서 하나, 거의 위에서 하나. 왼쪽 절반은 색, 오른쪽 절반은 면의 방향이다. [돌린 각, 내려다보는 각(도), 담은 폭]
const VIEWS = [[0, 0, 1.15], [2.2, 0, 1.15], [0.9, 36, 1.36], [0.4, 74, 1.16]];

class Album {
  constructor(renderer, geometries) {
    this.renderer = renderer;
    this.target = new WebGLRenderTarget(tier.tree * KINDS.length * 2, tier.tree * VIEWS.length, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
    this.scene = new Scene();
    this.camera = new OrthographicCamera(0, KINDS.length * 2, VIEWS.length, 0, -4, 4);
    this.material = [0, 1].map((side) => new ShaderMaterial({
      uniforms: { ...matter, ...foliage, ...season, uSide: { value: side } }, side: DoubleSide,
      vertexShader: `attribute vec2 aTone; varying vec3 vLeaf, vN; varying vec2 vTone; flat varying float vKind; uniform float uSide;
        void main() { vLeaf = vec3(aTone.x < 0. ? uv * 9. : uv, position.y); vTone = aTone; vKind = floor(modelMatrix[3].x - uSide * ${KINDS.length}.); vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
      fragmentShader: `${MATTER_GLSL}${PAINT}
        varying vec3 vLeaf, vN; varying vec2 vTone; flat varying float vKind; uniform float uSide;
        void main() {
          int kind = int(vKind + .5); vec3 c;
          if (vTone.x < 0.) { vec2 q = vLeaf.xy; int k = kind == ${PINE} || kind == ${SCULPT} ? ${MATTER.pine} : ${MATTER.bark}; c = barkAt(kind, patternOf(k, textureGrad(uSkin, vec3(q / SPAN[k], float(k)), dFdx(q), dFdy(q)).rgb), vLeaf.z, .5) * -vTone.x; }
          else { vec4 t = leafAt(kind, vLeaf.xy, vTone.y); if (t.a < .42) discard; c = t.rgb * vTone.x; }
          gl_FragColor = vec4(uSide < .5 ? sqrt(c) : normalize(vN) * .5 + .5, 1.);
        }`,
    }));
    geometries.forEach((geometry, kind) => VIEWS.forEach(([turn, up, wide], row) => this.material.forEach((material, side) => {
      const mesh = new Mesh(geometry, material);
      // 나무를 돌리고 앞으로 숙여, 옆에서 보는 한 대의 사진기로 여러 각도를 한 번에 찍는다
      mesh.rotation.set(up * RAD, turn, 0);
      mesh.scale.setScalar(1 / wide);
      mesh.position.set(kind + side * KINDS.length + 0.5, row + 0.5 - (Math.cos(up * RAD) * 0.5) / wide, 0);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    })));
  }

  shoot() {
    const { renderer, target } = this, before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    if (this.shot) target.dispose(); // 깊이까지 새로 갖춘다
    this.shot = true;
    renderer.setRenderTarget(target);
    renderer.setClearAlpha(0);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const own = renderer.properties.get(target), depth = own.__webglDepthbuffer, gl = renderer.getContext();
    if (depth) { // 앞뒤를 가리는 깊이는 찍을 때만 쓴다. 쥐고 있으면 그림만큼의 메모리가 든다
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
      gl.deleteRenderbuffer(depth);
      own.__webglDepthbuffer = null;
    }
    renderer.setClearAlpha(alpha);
    renderer.setRenderTarget(before);
  }

  dispose() { this.target.dispose(); for (const m of this.material) m.dispose(); }
}

const FAR_HEAD = `attribute vec4 aLuck; uniform float uTime; varying vec2 vCell; varying vec4 vLuck; varying vec3 vRight, vRise, vToward;`;
const FAR = /* glsl */ `
vec3 o = instanceMatrix[3].xyz, eye = normalize(cameraPosition - o - vec3(0., instanceMatrix[1].y * .5, 0.));
float row = eye.y < .32 ? step(.5, aLuck.w) : eye.y < .8 ? 2. : 3., up = row < 1.5 ? 0. : row < 2.5 ? ${(VIEWS[2][1] * RAD).toFixed(4)} : ${(VIEWS[3][1] * RAD).toFixed(4)}, wide = row < 1.5 ? ${VIEWS[0][2]} : row < 2.5 ? ${VIEWS[2][2].toFixed(2)} : ${VIEWS[3][2]};
float flip = fract(aLuck.w * 7.7) < .5 ? -1. : 1.;
vec3 back = normalize(vec3(eye.x, 0., eye.z) + 1e-5);
vRight = vec3(back.z, 0., -back.x); vRise = vec3(0., cos(up), 0.) - back * sin(up); vToward = back * cos(up) + vec3(0., sin(up), 0.);
vCell = vec2(aLuck.y + clamp(position.x * flip + .5, .015, .985), row + position.y + .5); vLuck = vec4(aLuck.xyz, flip);
vKeep = blend(uTime);
transformed = vKeep.x >= 1. ? vec3(0.) : vec3(0., .5, 0.) + (vRight * position.x + vRise * position.y) * wide;`;

const farColor = () => /* glsl */ `
float grain = ${GRAIN};
if (grain < vKeep.x || grain >= vKeep.y) discard;
vec2 q = vCell / vec2(${KINDS.length * 2}., ${VIEWS.length}.);
vec4 t = texture2D(uAlbum, q); vec3 m = texture2D(uAlbum, q + vec2(.5, 0.)).rgb / max(t.a, .02) * 2. - 1.;
vec2 dx = dFdx(vCell), dy = dFdy(vCell);
diffuseColor.a = t.a * (1. + .3 * max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * ${tier.tree * tier.tree}.)));
vec3 c = t.rgb / max(t.a, .02);
diffuseColor.rgb = c * c * treeTint(vLuck);
bent = normalize(vRight * m.x * vLuck.w + vRise * m.y + vToward * m.z);
sunny = .8;`;

// ── 심기 ────────────────────────────────────────────────────

const NEAR = 27, MIDDLE = 88, WIDE = 2600; // 자세한 나무, 성긴 나무, 그림을 그리는 거리(m)

function flock(geometry, material, most, options) { // 나타나고 물러난 시각을 함께 지닌 덩어리
  const herd = new Herd(geometry, material, most, options);
  herd.since = new InstancedBufferAttribute(new Float32Array(most).fill(-1e6), 1);
  herd.since.setUsage(DynamicDrawUsage);
  geometry.setAttribute("aSince", herd.since);
  return herd;
}

export class Trees {
  constructor(shape, ground, renderer) {
    const seeds = [31, 12, 8, 45, 27, 61, 73, 89];
    const trees = KINDS.map((_, kind) => frame(kind, seeds[kind], 0)), full = trees.map((t) => treeGeometry(t, 0)), some = trees.map((t) => treeGeometry(t, 1)), few = trees.map((t) => treeGeometry(t, 2));
    // 조형소나무는 서로 다른 세 꼴을 둔다
    const sculptMore = [1, 2].map((v) => frame(SCULPT, seeds[SCULPT], v));
    const sculptFull = sculptMore.map((t) => treeGeometry(t, 0)), sculptSome = sculptMore.map((t) => treeGeometry(t, 1)), sculptFew = sculptMore.map((t) => treeGeometry(t, 2));
    const uniforms = { ...matter, ...foliage, ...season }, skin = smooth(dress(new MeshLambertMaterial({ side: DoubleSide, alphaTest: 0.42, alphaToCoverage: true }), "trees", {
      uniforms, vertexHead: `${BODY_HEAD}\n${BLEND}`, vertex: BODY, head: `${MATTER_GLSL}${PAINT}\nuniform float uNear; varying vec4 vLeaf; varying vec2 vTone, vKeep; varying vec4 vLuck; varying vec3 vOut;`, color: BODY_COLOR, light: THROUGH,
    }));
    this.near = full.map((g) => flock(g, skin, 240));
    this.some = some.map((g) => flock(g, skin, 480));
    this.sculptNear = [this.near[SCULPT], ...sculptFull.map((g) => flock(g, skin, 160))];
    this.sculptSome = [this.some[SCULPT], ...sculptSome.map((g) => flock(g, skin, 320))];

    // 그림자만 그리는 나무. 또렷한 그림자 안에서는 성긴 나무, 그 밖에서는 더 성긴 나무로 넉넉하다
    const depth = new MeshDepthMaterial({ side: DoubleSide, alphaTest: 0.4 });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLeaf, vTone; flat varying float vKind; attribute vec2 aTone; attribute vec4 aLuck;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeaf = uv; vTone = aTone; vKind = aLuck.y;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${PAINT}\nvarying vec2 vLeaf, vTone; flat varying float vKind;`).replace("#include <map_fragment>", "if (vTone.x > 0.) diffuseColor.a = leafAt(int(vKind + .5), vLeaf, vTone.y).a;");
    };
    depth.customProgramCacheKey = () => "trees-depth";
    const makeShade = (g, most) => {
      const herd = new Herd(g.clone(), skin, most, { shadow: true });
      herd.mesh.customDepthMaterial = depth;
      herd.mesh.layers.set(SHADE);
      return herd;
    };
    this.shade = [some, few].map((list, i) => list.map((g) => makeShade(g, i ? 2400 : 700)));
    this.sculptShade = [
      [this.shade[0][SCULPT], ...sculptSome.map((g) => makeShade(g, 320))],
      [this.shade[1][SCULPT], ...sculptFew.map((g) => makeShade(g, 600))],
    ];

    this.album = new Album(renderer, full);
    const card = new BufferGeometry();
    card.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    card.setAttribute("normal", new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    card.setIndex([0, 1, 2, 0, 2, 3]);
    const picture = dress(new MeshLambertMaterial({ alphaTest: 0.4, alphaToCoverage: true, side: DoubleSide }), "far-trees", {
      uniforms: { ...uniforms, uAlbum: { value: this.album.target.texture } }, vertexHead: `${FAR_HEAD}\n${BLEND}`, vertex: FAR, head: `uniform sampler2D uAlbum; uniform vec3 uSeason; varying vec2 vCell, vKeep; varying vec4 vLuck; varying vec3 vRight, vRise, vToward;\n${PAINT.slice(PAINT.indexOf("vec3 treeTint("))}`, color: farColor(),
    }), first = picture.onBeforeCompile;
    // 그림은 나무 한가운데에 선 판이라 제 그림자에 묻힌다. 해 쪽으로 수관만큼 나와서 그림자를 읽는다
    picture.onBeforeCompile = (s) => { first(s); s.vertexShader = s.vertexShader.replace("#include <shadowmap_vertex>", "worldPosition.xyz += uSun * instanceMatrix[1].y * .75;\n#include <shadowmap_vertex>").replace("#include <common>", "#include <common>\nuniform vec3 uSun;"); };
    this.far = flock(card, picture, 5200);

    this.all = this.plant(shape, ground);
    this.worn = "";
    this.extra = [...this.sculptNear.slice(1), ...this.sculptSome.slice(1)];
    this.extraShade = [...this.sculptShade[0].slice(1), ...this.sculptShade[1].slice(1)];
    this.group = [...this.near, ...this.some, ...this.extra, this.far, ...this.shade.flat(), ...this.extraShade].map((h) => h.mesh);
  }

  // 자리마다 어울리는 나무를 고른다. 길가에는 길마다 한 가지로 줄지어 심고, 단지에는 소나무와 단풍나무를 섞는다. 공들여 가꾸는 땅(shape.plots)에는 조형소나무, 공작단풍, 배롱나무를 심는다
  // at: 이 나무들이 든 조각의 한가운데. 나무마다 제 자리로 주사위를 굴려, 한 그루를 빼도 다른 나무가 바뀌지 않고 가까이서나 멀리서나 같은 나무가 선다
  plant(shape, ground, [cx, cy] = [0, 0]) {
    const trees = shape.trees || [], streets = new Streets({ roads: shape.roads || [] }), out = [];
    const plots = (shape.areas || []).filter(([kind]) => ["site", "home"].includes(kind)).flatMap(([, polygons]) => polygons.map(([ring]) => ring));
    const boxes = plots.map((ring) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
    const fine = (x, y) => (shape.plots || []).some(({ ring }) => inside(x, y, ring));
    const name = (road) => { let sum = 7; for (const c of road.name || `${road.kind}${Math.round(road.width)}`) sum = (sum * 31 + c.charCodeAt(0)) % 9973; return sum; };
    for (let i = 0; i < trees.length; i += 3) {
      const x = trees[i], y = trees[i + 1], luck = dice((Math.round((x - cx) * 10) + 4096) * 8192 + Math.round((y - cy) * 10) + 4096), free = shape.elbow ? shape.elbow(x, y) : 99;
      if (!free) continue; // 건물 안
      let tall = trees[i + 2], kind;
      const near = [[3, 0], [-3, 0], [0, 3], [0, -3]].flatMap(([a, b]) => streets.over(x + a, y + b)).find(([s]) => ["primary", "secondary", "tertiary", "residential"].includes(s.road.kind)), r = luck();
      if (i >= shape.pines) kind = SCULPT; // 조경에 딸린 소나무(tour-yard.js)
      else if (near) kind = [1, 2, 0][name(near[0].road) % 3];
      else if (fine(x, y)) kind = r < 0.3 ? SCULPT : r < 0.54 ? 0 : r < 0.68 ? 4 : r < 0.8 ? LACE : r < 0.9 ? CRAPE : r < 0.96 ? 2 : PINE;
      else if (boxes.some((b, k) => x > b[0] && y > b[1] && x < b[2] && y < b[3] && inside(x, y, plots[k]))) kind = r < 0.3 ? PINE : r < 0.62 ? 0 : r < 0.84 ? 4 : r < 0.93 ? 2 : 1;
      else kind = r < 0.5 ? 0 : r < 0.66 ? 1 : r < 0.8 ? PINE : r < 0.92 ? 4 : 2;
      if (kind === PINE) tall *= 1.18;
      if (kind === 4) tall *= 0.68;
      if (kind === 2) tall *= 1.1;
      if (kind === SCULPT) tall = mix(6.4, 9.6, (tall - 4) / 7);
      if (kind === LACE) tall = mix(2, 3.1, luck());
      if (kind === CRAPE) tall = mix(3.6, 5.6, luck());
      tall *= Math.max(0.5, Math.min(1, free / 0.9 / (tall * KINDS[kind].wide))); // 벽에 바짝 붙은 나무는 가지를 친 만큼 작다
      out.push({ x, y, h: ground.at(x, y) - 0.06, tall, kind, turn: luck() * TAU, a: luck(), c: luck(), d: luck(), level: -1, old: -1, since: -9 });
    }
    const luck = dice(77);
    for (const [x, y, tall, kind, h] of shape.garden || []) {
      out.push({ x, y, h: h ?? ground.at(x, y) - 0.06, tall, kind, turn: luck() * TAU, a: luck(), c: luck(), d: luck(), level: -1, old: -1, since: -9 });
    }
    return out;
  }

  // 계절이 바뀌면 먼 나무의 그림을 새로 찍는다
  wear(values) {
    season.uSeason.value = values;
    if (this.worn === String(values)) return;
    this.worn = String(values);
    this.album.shoot();
  }

  // 눈의 자리에서 가까운 나무만 잎까지 그린다. high면 위에서 내려다보는 중이다
  sort(x, y, high = false) {
    const { near, some, far, extra, sculptNear, sculptSome } = this, now = air.uTime.value, jump = !this.last || Math.hypot(x - this.last[0], y - this.last[1]) > 60; // 멀리 건너뛰면 섞지 않고 바로 바꾼다
    this.last = [x, y];
    for (const h of [...near, ...some, ...extra, far]) h.clear();
    const put = (t, level, since) => {
      const v = Math.floor(t.a * 3) % 3;
      const herd = level > 1 ? far : t.kind === SCULPT ? (level ? sculptSome : sculptNear)[v] : (level ? some : near)[t.kind], i = herd.mesh.count;
      herd.add(t.x, t.h, t.y, t.tall, level > 1 ? 0 : t.turn, t.a, t.kind, t.c, t.d);
      if (herd.mesh.count > i) herd.since.array[i] = since;
    };
    for (const t of this.all) {
      const d = Math.hypot(t.x - x, t.y - y), slack = t.level === 2 ? 0 : 2; // 경계에서 오락가락하지 않게 물러날 때는 조금 더 기다린다
      if (d > WIDE) continue;
      const level = high ? 2 : d < NEAR + (t.level ? 0 : 2) ? 0 : d < MIDDLE + slack * 2 ? 1 : 2;
      if (level !== t.level) { t.old = t.level; t.since = jump ? now - 9 : now; t.level = level; }
      put(t, level, Math.max(0.001, t.since));
      if (t.old >= 0 && now - t.since < 0.42) put(t, t.old, -Math.max(0.001, t.since));
    }
    for (const h of [...near, ...some, ...extra, far]) h.since.needsUpdate = true;
    for (const h of [...near, ...some, ...extra, far]) h.done();
  }

  // 그림자를 다시 만들 때, 그 둘레의 나무를 고른다. bare면 고르지 않는다: 나무는 비를 막지 못한다
  castFrom(x, y, bare = false) {
    for (const h of [...this.shade.flat(), ...this.extraShade]) h.clear();
    if (!bare) for (const t of this.all) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d >= 700) continue;
      const tier = d < 165 ? 0 : 1;
      const herd = t.kind === SCULPT ? this.sculptShade[tier][Math.floor(t.a * 3) % 3] : this.shade[tier][t.kind];
      herd.add(t.x, t.h, t.y, t.tall, t.turn, t.a, t.kind, t.c, t.d);
    }
    for (const h of [...this.shade.flat(), ...this.extraShade]) h.done();
  }

  dispose() { this.album.dispose(); }
}

// ── 풀 ──────────────────────────────────────────────────────

// 발 둘레의 풀. 사람을 따라다니며 풀밭인 곳에만 돋는다
export class Grass {
  constructor() {
    const at = [], normal = [], tip = [], index = [], luck = dice(8);
    for (let i = 0; i < 9; i++) {
      const a = luck() * 6.3, r = luck() * 0.15, x = Math.cos(a) * r, z = Math.sin(a) * r, b = luck() * 6.3, w = 0.006, h = mix(0.045, 0.1, luck()), lean = mix(0.015, 0.05, luck()), n = at.length / 3;
      const c = Math.cos(b), s = Math.sin(b);
      at.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x - s * lean, h, z + c * lean);
      normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      tip.push(0, 0, 1);
      index.push(n, n + 1, n + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("aTone", new BufferAttribute(new Float32Array(tip), 1));
    geometry.setIndex(index);
    this.herd = new Herd(geometry, dress(new MeshLambertMaterial({ side: DoubleSide }), "grass", {
      uniforms: season,
      vertexHead: `uniform float uTime; attribute float aTone; attribute vec4 aLuck; varying float vTone; varying vec4 vLuck;`,
      vertex: `vTone = aTone; vLuck = aLuck; vec3 o = instanceMatrix[3].xyz; float d = distance(o.xz, cameraPosition.xz);
        transformed *= smoothstep(11.5, 6., d); transformed.x += aTone * sin(uTime * 2.3 + o.x * 2. + o.z) * .012;`,
      head: `varying float vTone; varying vec4 vLuck; uniform vec3 uSeason;`,
      color: `diffuseColor.rgb = mix(mix(${rgb("#4E6C2C")}, ${rgb("#93AB55")}, vTone * .7 + vLuck.x * .3), ${rgb("#B09C66")}, uSeason.z * .75);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(${rgb("#48552B")}, ${rgb("#8B8A52")}, vTone * .6 + vLuck.x * .4), vLuck.y * .8); // 그늘에서 자란 풀은 가늘고 누르스름하다`,
    }), 7000);
    smooth(this.herd.mesh.material);
    this.last = [1e9, 1e9];
  }

  // bare(x, y)가 참인 곳(지하보도로 도려낸 땅)에는 심지 않는다
  follow(x, y, ground, on, bare = () => false) {
    if (!on) { if (this.herd.mesh.count) { this.herd.clear(); this.herd.done(); this.last = [1e9, 1e9]; } return; }
    if (Math.hypot(x - this.last[0], y - this.last[1]) < 1.5) return;
    this.last = [x, y];
    this.herd.clear();
    const step = 0.26, n = 46, i0 = Math.round(x / step), j0 = Math.round(y / step);
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) {
      const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, a = s - Math.floor(s), t = Math.sin(i * 269.5 + j * 183.3) * 23421.631, b = t - Math.floor(t);
      const px = (i + a - 0.5) * step, py = (j + b - 0.5) * step;
      if ((px - x) ** 2 + (py - y) ** 2 > 140 || a > 0.9 || ground.kindAt(px, py) !== 2 || [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([u, v]) => ground.kindAt(px + u, py + v) !== 2) || bare(px, py)) continue;
      const wild = ground.wildAt?.(px, py); // 숲에는 풀이 드문드문 길게 난다
      if (wild && a > 0.22) continue;
      const size = mix(0.7, 1.3, b);
      this.herd.add(px, ground.at(px, py) - 0.01, py, size, a * 9, b, wild ? 1 : 0, 0, 0, size * (wild ? 2.2 : 1));
    }
    this.herd.done();
  }
}
