// 3D 임장의 나무, 덤불, 풀. 줄기에서 큰가지와 잔가지로 갈라지는 뼈대를 세우고, 가지 끝마다 잎 사진이 달린 잔가지를 둘러 붙인다.
// 가까운 나무는 그대로, 조금 먼 나무는 성기게, 더 먼 나무는 옆과 위에서 미리 찍어 둔 그림으로 그린다. 바뀔 때는 0.4초 동안 점묘로 섞는다.
import {
  BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshDepthMaterial, MeshLambertMaterial, OrthographicCamera, Scene,
  ShaderMaterial, Vector4, WebGLRenderTarget,
} from "./vendor/three.js?v=188b";
import { air, dress, SHADE } from "./tour-air.js?v=20261224m";
import { foliage, LEAF, MATTER, matter, MATTER_GLSL } from "./tour-matter.js?v=20261224m";
import { dice, ease, Herd, mix } from "./tour-mold.js?v=20261224m";
import { Streets } from "./tour-road.js?v=20261224m";
import { inside, rgb } from "./tour-world.js?v=20261224m";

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
];
const PINE = 3, HEDGE = 5, BLOOM = 6; // 덤불도 같은 셰이더로 그린다: 회양목 울타리, 철쭉

// 뼈대: 가지는 [지나는 점들, 점마다의 굵기, 몇 번째로 갈라졌는지], 뭉치는 { c: 가운데, out: 나무에서 바깥쪽 }
function frame(kind, seed) {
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

// aTone의 첫째 값은 밝기이고 0보다 작으면 나무껍질이다. 둘째 값은 잔가지마다 다른 0~1의 수이고, 껍질에서 2이면 덤불의 어두운 속이다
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

  // 밑동 p에서 grow 쪽으로 자란 잔가지 사진 한 장. face는 사진이 보는 쪽, soft는 빛을 받는 쪽이다
  card(p, grow, face, soft, size, shade, luck, wide = size) {
    const n = this.at.length / 3, across = unit(cross(grow, face)), hub = add(p, grow, size * 0.5);
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = add(add(p, across, (s - 0.5) * wide), grow, t * size);
      this.at.push(...q);
      this.normal.push(...unit(add(soft, add(q, hub, -1), 0.55 / size)));
      this.uv.push(luck < 0.5 ? s : 1 - s, t);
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
  const [trunk, limb, twig, cards, grown] = DETAIL[level], body = new Body(), luck = dice(77 + tree.kind * 13), { middle, plate = 1 } = tree;
  const deep = (p) => ease(0.12, 1, Math.hypot(p[0] - middle[0], (p[1] - middle[1]) * 0.85, p[2] - middle[2]) / tree.wide); // 수관 속은 어둡다
  for (const [path, width, rank] of tree.limbs) {
    const sides = [trunk, limb, twig][rank];
    if (!sides) continue;
    const thin = level && path.length > 4 ? path.map((p, i) => [p, width[i]]).filter((_, i) => (rank ? i % 2 === 1 || !i : i !== 1 && i !== 2 && i % 2 === 1) || i === 0 || i === path.length - 1) : path.map((p, i) => [p, width[i]]);
    body.limb(thin.map((v) => v[0]), thin.map((v) => v[1]), sides, rank ? mix(0.62, 0.9, deep(path[path.length - 1])) : 1, !level && !rank);
  }
  for (const { c, out, size: big } of tree.puffs) {
    const r = tree.puff * big, turn = luck() * TAU;
    for (let i = 0; i < cards; i++) {
      const y = 1 - (2 * (i + 0.5)) / cards, a = turn + i * 2.39996, s = Math.sqrt(1 - y * y);
      const d = unit(add(add([Math.cos(a) * s, y, Math.sin(a) * s], out, 0.55), [0, 1, 0], plate < 1 ? 0.75 : 0.28)), around = unit(add([luck() - 0.5, luck() - 0.35, luck() - 0.5], d, 0));
      const slide = unit(add(around, d, -dot(around, d))), grow = unit(add(add([d[0] * 0.62, d[1] * 0.62 * (plate < 1 ? 0.5 : 1), d[2] * 0.62], slide, 0.78), [0, 1, 0], plate < 1 ? 0.12 : 0.1)), face = unit(add(d, grow, -dot(d, grow)));
      const p = add(c, [d[0], d[1] * plate, d[2]], r * mix(0.25, 0.85, luck())), size = tree.card * grown * mix(0.84, 1.16, luck()), foot = add(p, grow, -size * 0.42);
      const soft = unit(add(add([d[0] * 0.6, d[1] * 0.6, d[2] * 0.6], out, 0.5), [0, 1, 0], 0.26));
      body.card(foot, grow, face, soft, size, mix(0.56, 1, deep(p)) * mix(0.74, 1, (d[1] + 1) / 2) * mix(0.88, 1.1, luck()), luck());
    }
  }
  return body.geometry();
}

// 회양목 울타리 한 토막(길이 1, 폭 0.5, 높이 0.5)과 둥근 덤불(지름 1쯤)
function bushGeometry(row) {
  const body = new Body(), luck = dice(row ? 5 : 6), core = (p, n, u, v) => { body.at.push(...p); body.normal.push(...n); body.uv.push(0.5 + u * 0.3, 0.5 + v * 0.3); body.tone.push(-0.5, 2); };
  if (row) {
    const [x, y, z] = [0.52, 0.4, 0.16];
    for (const [n, ring] of [[[0, 1, 0], [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]]], [[0, 0, 1], [[-x, 0, z], [x, 0, z], [x, y, z], [-x, y, z]]], [[0, 0, -1], [[x, 0, -z], [-x, 0, -z], [-x, y, -z], [x, y, -z]]]]) {
      const o = body.at.length / 3;
      ring.forEach((p) => core(p, n, p[0], n[1] ? p[2] : p[1] - 0.2));
      body.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    for (let i = 0; i < 30; i++) {
      const lid = i % 5 < 2, side = i % 2 ? 1 : -1, px = -0.5 + ((i * 0.618) % 1), n = lid ? [0, 1, side * 0.25] : [0, 0.22, side], p = lid ? [px, 0.36, (luck() - 0.5) * 0.3] : [px, -0.04 + ((i * 0.37) % 1) * 0.22, side * 0.175];
      const grow = unit(lid ? [luck() - 0.5, 0.45, side * mix(0.2, 0.9, luck())] : [(luck() - 0.5) * 0.9, 1, side * 0.2]), face = unit(add(n, grow, -dot(n, grow)));
      body.card(p, grow, face, unit(add(n, [0, 1, 0], 0.4)), mix(0.27, 0.34, luck()), lid ? mix(0.86, 1.05, luck()) : mix(0.6, 0.86, p[1] * 5), luck());
    }
  } else {
    const o = body.at.length / 3;
    core([0, 0.36, 0], [0, 1, 0], 0, 0);
    for (let k = 0; k <= 8; k++) for (const [r, h] of [[0.24, 0.27], [0.32, 0]]) core([Math.cos((k / 8) * TAU) * r, h, -Math.sin((k / 8) * TAU) * r], [Math.cos((k / 8) * TAU), 0.4, -Math.sin((k / 8) * TAU)], Math.cos((k / 8) * TAU) * r, Math.sin((k / 8) * TAU) * r);
    for (let k = 0; k < 8; k++) { const a = o + 1 + k * 2; body.index.push(o, a, a + 2, a, a + 1, a + 3, a, a + 3, a + 2); }
    for (let i = 0; i < 24; i++) {
      const y = 1 - (i + 0.5) / 24, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = [Math.cos(a) * s, y, Math.sin(a) * s], around = [luck() - 0.5, luck() - 0.1, luck() - 0.5], slide = unit(add(around, d, -dot(around, d)));
      const grow = unit(add(add([d[0] * 0.7, d[1] * 0.7, d[2] * 0.7], slide, 0.7), [0, 1, 0], 0.35)), face = unit(add(d, grow, -dot(d, grow))), size = mix(0.3, 0.38, luck()), p = add([d[0] * 0.3, 0.04 + d[1] * 0.32, d[2] * 0.3], grow, -size * 0.35);
      body.card(p, grow, face, unit(add(d, [0, 1, 0], 0.4)), size, mix(0.55, 1.05, y), luck());
    }
  }
  return body.geometry();
}

// ── 잎과 껍질의 색 ──────────────────────────────────────────

const PAINT = /* glsl */ `
uniform sampler2D uLeaf;
uniform vec3 uSeason;
const int CELL[7] = int[](${[...KINDS.map((k) => k.leaf), LEAF.box, LEAF.azalea].join(", ")});
const vec3 FALL[7] = vec3[](${["#B8702E", "#A98A45", "#E3B22C", "#6F7F40", "#A23A24", "#7C7A48", "#8C4B34"].map(rgb).join(", ")});
const vec3 BARK[5] = vec3[](${["#7E7469", "#B0A78F", "#81776A", "#6A5548", "#746A60"].map(rgb).join(", ")});
const float LIGHT[7] = float[](.22, .189, .164, .073, .189, .114, .149); // 잎 그림의 평균 밝기
// 잔가지 사진에서 잎의 색과 있는 곳을 꺼낸다. q는 사진 안의 자리, luck은 잔가지마다 다른 수
vec4 leafAt(int kind, vec2 q, float luck) {
  bool bare = kind < 5 && kind != ${PINE} && fract(luck * 7.31) < uSeason.z;
  int cell = bare ? ${LEAF.bare} : kind == ${BLOOM} && uSeason.x < .5 ? ${LEAF.box} : CELL[kind];
  vec4 t = texture2D(uLeaf, (vec2(float(cell % 4), float(cell / 4)) + vec2(q.x, 1. - q.y)) * vec2(.25, .5));
  vec2 dx = dFdx(q), dy = dFdy(q);
  t.a *= 1. + max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * 262144.)) * (bare ? .4 : .24); // 작게 줄여도 성겨 보이지 않게
  if (bare) return vec4(t.rgb * 1.25, t.a * step(fract(luck * 13.7), .5));
  float l = dot(t.rgb, vec3(.2126, .7152, .0722)) / LIGHT[kind], turned = clamp(uSeason.y * 1.7 - luck * .7 + uSeason.z * 1.6, 0., 1.);
  vec3 c = kind == ${PINE} ? t.rgb * vec3(1.05, 1.12, 1.) : kind == ${HEDGE} ? t.rgb * vec3(.74, 1.02, .7) : kind == ${BLOOM} && uSeason.x > .5 ? t.rgb : mix(t.rgb, vec3(l * LIGHT[kind]), kind == 1 || kind == 4 ? .3 : .16) * mix(vec3(.62, .72, .66), vec3(.90, .93, .70), uSeason.x);
  c = mix(c, FALL[kind] * l, turned * (kind == ${PINE} ? .12 : kind == ${HEDGE} ? .25 : 1.));
  if (kind > 4) c = mix(c, FALL[kind] * l * .9, uSeason.z * .6);
  return vec4(c, t.a);
}
vec3 barkAt(int kind, vec3 pattern, float up, float spot) {
  vec3 c = kind == ${PINE} ? mix(BARK[kind], ${rgb("#A8683F")}, smoothstep(.3, .62, up)) : BARK[kind];
  if (kind == 1) c = mix(c, mix(${rgb("#7F8461")}, ${rgb("#D8D0B8")}, step(.56, spot)), step(.44, abs(spot - .5) + .36)); // 버즘처럼 벗겨진 얼룩
  return c * mix(vec3(1.), pattern, kind == 1 ? .5 : .95);
}
vec3 treeTint(vec4 luck) { return mix(vec3(.86, .9, .92), vec3(1.14, 1.08, .98), luck.x) * mix(vec3(1.), vec3(mix(.78, 1.16, luck.z), mix(1.1, .86, luck.z), .9), uSeason.y * .6); }`;

const BODY_HEAD = `attribute vec2 aTone; attribute vec4 aLuck; uniform float uTime; varying vec4 vLeaf; varying vec2 vTone; varying vec4 vLuck; varying vec3 vOut;`;
// aSince는 이 단계로 나타난 시각이고, 0보다 작으면 이 단계에서 물러난 시각이다. vKeep은 점묘에서 남길 [아래, 위]이며 두 단계가 서로 빈틈없이 맞물린다
const BLEND = `attribute float aSince; varying vec2 vKeep;
vec2 blend(float now) { float t = clamp((now - abs(aSince)) * 2.4, 0., 1.); return aSince < 0. ? vec2(t, 2.) : vec2(-1., t >= 1. ? 2. : t); }`;
const BODY = /* glsl */ `
vec3 o = instanceMatrix[3].xyz; float tall = instanceMatrix[1].y, away = distance(o.xz, cameraPosition.xz);
vLeaf = vec4(aTone.x < 0. && aTone.y < 1.5 ? uv * tall : uv, position.y, 0.); vTone = aTone; vLuck = aLuck; vOut = normalize(mat3(instanceMatrix) * normal);
vKeep = blend(uTime);
if (vKeep.x >= 1.) transformed *= 0.;
if (aLuck.y > 4.5) transformed *= smoothstep(84., 74., away); // 덤불은 멀어지면 땅으로 잦아든다
float wind = sin(uTime * 1.1 + o.x * .13 + o.z * .1) * .6 + sin(uTime * 2.7 + o.x * .5 + position.y * 3.) * .4;
transformed.xz += vec2(.010, .007) * wind * position.y * position.y;
if (aTone.x > 0.) transformed.xyz += sin(uTime * vec3(2.9, 2.3, 3.4) + position.zxy * 23. + aTone.y * 40. + o.x) * .0032 * uv.y;`;

const GRAIN = `fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))`; // 화소마다 고르게 흩어진 0~1

const BODY_COLOR = /* glsl */ `
float grain = ${GRAIN};
if (grain < vKeep.x || grain >= vKeep.y) discard;
int kind = int(vLuck.y + .5);
if (vTone.x < 0.) {
  if (vTone.y > 1.5) diffuseColor.rgb = leafAt(${HEDGE}, vLeaf.xy, .5).rgb * -vTone.x;
  else {
    vec2 q = vLeaf.xy; Skin a = skinOf(kind == ${PINE} ? ${MATTER.pine} : ${MATTER.bark}, q, dFdx(q), dFdy(q));
    diffuseColor.rgb = barkAt(kind, patternOf(kind == ${PINE} ? ${MATTER.pine} : ${MATTER.bark}, a.color), vLeaf.z, texture2D(uNoise, q * vec2(1.6, .55)).r) * -vTone.x * mix(.7, 1., smoothstep(0., .035, vLeaf.z));
    vec3 n = normalize(vOut), t = normalize(cross(vec3(0., 1., .02), n));
    bent = normalize(n + (t * a.slope.x + cross(n, t) * a.slope.y) * exp(-distance(cameraPosition, vAt) / 16.));
  }
} else {
  vec4 t = leafAt(kind, vLeaf.xy, vTone.y);
  t.a *= smoothstep(.08, .34, abs(dot(normalize(cross(dFdx(vAt), dFdy(vAt))), normalize(vAt - cameraPosition)))); // 모로 선 사진은 실처럼 보이므로 뺀다
  diffuseColor = vec4(t.rgb * treeTint(vLuck) * vTone.x, t.a * mix(.3, 1., smoothstep(uNear * .8, uNear + .6, distance(vAt, cameraPosition))));
}`;

// 해를 등진 잎은 빛이 비쳐 노르스름하게 밝다
const THROUGH = `if (vTone.x > 0.) outgoingLight += diffuseColor.rgb * (sunHit * .3 + uSunColor * .08) * vec3(1.1, 1., .5) * pow(max(dot(normalize(vAt - cameraPosition), uSun), 0.), 2.);`;
const KEEP = "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"; // 잎은 앞뒤가 없으므로 뒷면에서도 바깥을 보는 방향을 그대로 쓴다
const smooth = (material) => { const first = material.onBeforeCompile; material.onBeforeCompile = (s) => { first(s); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", KEEP); }; return material; };

// ── 먼 나무의 그림 ──────────────────────────────────────────

// 종류마다 옆에서 둘, 비스듬히 위에서 하나, 거의 위에서 하나. 왼쪽 절반은 색, 오른쪽 절반은 면의 방향이다. [돌린 각, 내려다보는 각(도), 담은 폭]
const VIEWS = [[0, 0, 1.15], [2.2, 0, 1.15], [0.9, 36, 1.36], [0.4, 74, 1.16]], SIZE = 256;

class Album {
  constructor(renderer, geometries) {
    this.renderer = renderer;
    this.target = new WebGLRenderTarget(SIZE * KINDS.length * 2, SIZE * VIEWS.length, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true });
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
          if (vTone.x < 0.) { vec2 q = vLeaf.xy; int k = kind == ${PINE} ? ${MATTER.pine} : ${MATTER.bark}; c = barkAt(kind, patternOf(k, textureGrad(uSkin, vec3(q / SPAN[k], float(k)), dFdx(q), dFdy(q)).rgb), vLeaf.z, .5) * -vTone.x; }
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
    renderer.setRenderTarget(target);
    renderer.setClearAlpha(0);
    renderer.clear();
    renderer.render(this.scene, this.camera);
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
vCell = vec2(aLuck.y + position.x * flip + .5, row + position.y + .5); vLuck = vec4(aLuck.xyz, flip);
vKeep = blend(uTime);
transformed = vKeep.x >= 1. ? vec3(0.) : vec3(0., .5, 0.) + (vRight * position.x + vRise * position.y) * wide;`;

const FAR_COLOR = /* glsl */ `
float grain = ${GRAIN};
if (grain < vKeep.x || grain >= vKeep.y) discard;
vec2 q = vCell / vec2(${KINDS.length * 2}., ${VIEWS.length}.);
vec4 t = texture2D(uAlbum, q); vec3 m = texture2D(uAlbum, q + vec2(.5, 0.)).rgb / max(t.a, .02) * 2. - 1.;
vec2 dx = dFdx(vCell), dy = dFdy(vCell);
diffuseColor.a = t.a * (1. + .3 * max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)) * ${SIZE * SIZE}.)));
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
    const trees = KINDS.map((_, kind) => frame(kind, [31, 12, 8, 45, 27][kind])), full = trees.map((t) => treeGeometry(t, 0)), some = trees.map((t) => treeGeometry(t, 1)), few = trees.map((t) => treeGeometry(t, 2));
    const uniforms = { ...matter, ...foliage, ...season }, skin = smooth(dress(new MeshLambertMaterial({ side: DoubleSide, alphaTest: 0.42, alphaToCoverage: true }), "trees", {
      uniforms, vertexHead: `${BODY_HEAD}\n${BLEND}`, vertex: BODY, head: `${MATTER_GLSL}${PAINT}\nuniform float uNear; varying vec4 vLeaf; varying vec2 vTone, vKeep; varying vec4 vLuck; varying vec3 vOut;`, color: BODY_COLOR, light: THROUGH,
    }));
    this.near = full.map((g) => flock(g, skin, 240));
    this.some = some.map((g) => flock(g, skin, 480));
    this.hedges = [flock(bushGeometry(true), skin, 900, { shadow: true }), flock(bushGeometry(false), skin, 700, { shadow: true })];
    for (const h of this.hedges) h.since.array.fill(0);

    // 그림자만 그리는 나무. 또렷한 그림자 안에서는 성긴 나무, 그 밖에서는 더 성긴 나무로 넉넉하다
    const depth = new MeshDepthMaterial({ side: DoubleSide, alphaTest: 0.4 });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLeaf, vTone; flat varying float vKind; attribute vec2 aTone; attribute vec4 aLuck;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeaf = uv; vTone = aTone; vKind = aLuck.y;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${PAINT}\nvarying vec2 vLeaf, vTone; flat varying float vKind;`).replace("#include <map_fragment>", "if (vTone.x > 0.) diffuseColor.a = leafAt(int(vKind + .5), vLeaf, vTone.y).a;");
    };
    depth.customProgramCacheKey = () => "trees-depth";
    for (const h of this.hedges) h.mesh.customDepthMaterial = depth;
    this.shade = [some, few].map((list, i) => list.map((g) => {
      const herd = new Herd(g.clone(), skin, i ? 2400 : 700, { shadow: true });
      herd.mesh.customDepthMaterial = depth;
      herd.mesh.layers.set(SHADE);
      return herd;
    }));

    this.album = new Album(renderer, full);
    const card = new BufferGeometry();
    card.setAttribute("position", new BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    card.setAttribute("normal", new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    card.setIndex([0, 1, 2, 0, 2, 3]);
    const picture = dress(new MeshLambertMaterial({ alphaTest: 0.4, alphaToCoverage: true, side: DoubleSide }), "far-trees", {
      uniforms: { ...uniforms, uAlbum: { value: this.album.target.texture } }, vertexHead: `${FAR_HEAD}\n${BLEND}`, vertex: FAR, head: `uniform sampler2D uAlbum; uniform vec3 uSeason; varying vec2 vCell, vKeep; varying vec4 vLuck; varying vec3 vRight, vRise, vToward;\n${PAINT.slice(PAINT.indexOf("vec3 treeTint("))}`, color: FAR_COLOR,
    }), first = picture.onBeforeCompile;
    // 그림은 나무 한가운데에 선 판이라 제 그림자에 묻힌다. 해 쪽으로 수관만큼 나와서 그림자를 읽는다
    picture.onBeforeCompile = (s) => { first(s); s.vertexShader = s.vertexShader.replace("#include <shadowmap_vertex>", "worldPosition.xyz += uSun * instanceMatrix[1].y * .75;\n#include <shadowmap_vertex>").replace("#include <common>", "#include <common>\nuniform vec3 uSun;"); };
    this.far = flock(card, picture, 4200);

    this.all = this.plant(shape, ground);
    this.bushes = [];
    this.worn = "";
    this.group = [...this.near, ...this.some, ...this.hedges, this.far, ...this.shade.flat()].map((h) => h.mesh);
  }

  // 자리마다 어울리는 나무를 고른다. 길가에는 길마다 한 가지로 줄지어 심고, 단지에는 소나무와 단풍나무를 섞는다
  plant(shape, ground) {
    const luck = dice(77), { trees } = shape, streets = new Streets(shape), out = [], plots = shape.areas.filter(([kind]) => ["site", "home"].includes(kind)).flatMap(([, polygons]) => polygons.map(([ring]) => ring));
    const boxes = plots.map((ring) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
    const name = (road) => { let sum = 7; for (const c of road.name || `${road.kind}${Math.round(road.width)}`) sum = (sum * 31 + c.charCodeAt(0)) % 9973; return sum; };
    for (let i = 0; i < trees.length; i += 3) {
      const x = trees[i], y = trees[i + 1];
      let tall = trees[i + 2], kind;
      const near = [[3, 0], [-3, 0], [0, 3], [0, -3]].flatMap(([a, b]) => streets.over(x + a, y + b)).find(([s]) => ["primary", "secondary", "tertiary", "residential"].includes(s.road.kind)), r = luck();
      if (i >= shape.pines) kind = PINE; // 조경에 딸린 소나무(tour-yard.js)
      else if (near) kind = [1, 2, 0][name(near[0].road) % 3];
      else if (boxes.some((b, k) => x > b[0] && y > b[1] && x < b[2] && y < b[3] && inside(x, y, plots[k]))) kind = r < 0.3 ? PINE : r < 0.62 ? 0 : r < 0.84 ? 4 : r < 0.93 ? 2 : 1;
      else kind = r < 0.5 ? 0 : r < 0.66 ? 1 : r < 0.8 ? PINE : r < 0.92 ? 4 : 2;
      if (kind === PINE) tall *= 1.18;
      if (kind === 4) tall *= 0.68;
      if (kind === 2) tall *= 1.1;
      out.push({ x, y, h: ground.at(x, y) - 0.06, tall, kind, turn: luck() * TAU, a: luck(), c: luck(), d: luck(), level: -1, old: -1, since: -9 });
    }
    return out;
  }

  // 풀밭의 가장자리를 따라 회양목 울타리와 철쭉을 두른다. 군데군데 비워 드나들 틈을 둔다
  hedge(ground, within) {
    const luck = dice(4), put = (row, x, y, size, turn, tall) => this.bushes.push({ row, x, y, h: ground.at(x, y) - 0.03, size, turn, tall, a: luck(), c: luck(), d: luck() });
    for (const { pts } of ground.lawns) {
      let kind = 0, left = 0, rest = 0;
      pts.slice(1).forEach((b, i) => {
        const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
        for (; rest < l; rest += kind === 2 ? 0.82 : 0.98) {
          const step = kind === 2 ? 0.82 : 0.98;
          if (left <= 0) { const r = luck(); kind = r < 0.42 ? 1 : r < 0.68 ? 2 : 0; left = mix(6, 22, luck()); }
          left -= step;
          const x = a[0] + ux * rest - uy * 0.55, y = a[1] + uy * rest + ux * 0.55; // 왼쪽이 풀밭이다
          if (!kind || !within(x, y) || ground.kindAt(x, y) !== 2 || ground.kindAt(x - uy * 0.7, y + ux * 0.7) !== 2) continue;
          if (kind === 1) put(true, x, y, 1.02, Math.atan2(uy, ux), mix(0.98, 1.06, luck()));
          else for (const deep of [0, 0.72]) { const px = x - uy * deep + (luck() - 0.5) * 0.24, py = y + ux * deep + (luck() - 0.5) * 0.24; if (ground.kindAt(px, py) === 2) put(false, px, py, mix(0.86, 1.2, luck()), luck() * TAU, mix(1.05, 1.5, luck())); }
        }
        rest -= l;
      });
    }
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
    const { near, some, far, hedges } = this, now = air.uTime.value, jump = !this.last || Math.hypot(x - this.last[0], y - this.last[1]) > 60; // 멀리 건너뛰면 섞지 않고 바로 바꾼다
    this.last = [x, y];
    for (const h of [...near, ...some, ...hedges, far]) h.clear();
    const put = (t, level, since) => {
      const herd = level > 1 ? far : (level ? some : near)[t.kind], i = herd.mesh.count;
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
    for (const h of [...near, ...some, far]) h.since.needsUpdate = true;
    if (!high) for (const b of this.bushes) if (Math.hypot(b.x - x, b.y - y) < 92) hedges[b.row ? 0 : 1].add(b.x, b.h, b.y, b.size, b.turn, b.a, b.row ? HEDGE : BLOOM, b.c, b.d, b.tall);
    for (const h of [...near, ...some, ...hedges, far]) h.done();
  }

  // 그림자를 다시 만들 때, 그 둘레의 나무를 고른다
  castFrom(x, y) {
    for (const h of this.shade.flat()) h.clear();
    for (const t of this.all) { const d = Math.hypot(t.x - x, t.y - y); if (d < 700) this.shade[d < 165 ? 0 : 1][t.kind].add(t.x, t.h, t.y, t.tall, t.turn, t.a, t.kind, t.c, t.d); }
    for (const h of this.shade.flat()) h.done();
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
      color: `diffuseColor.rgb = mix(mix(${rgb("#4E6C2C")}, ${rgb("#93AB55")}, vTone * .7 + vLuck.x * .3), ${rgb("#B09C66")}, uSeason.z * .75);`,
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
      this.herd.add(px, ground.at(px, py) - 0.01, py, mix(0.7, 1.3, b), a * 9, b);
    }
    this.herd.done();
  }
}
