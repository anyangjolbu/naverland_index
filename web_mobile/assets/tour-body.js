// 3D 임장의 사람: 몸의 모양, 뼈, 자세와 걸음, 바닥에 눕는 그림자.
// 거리 함수(SDF)로 모양을 정의하고 겉면을 떠내서 만든다. 내려받는 모델 파일이 없다.
import {
  BufferAttribute, BufferGeometry, DataTexture, EqualStencilFunc, FloatType, IncrementStencilOp, InstancedMesh, KeepStencilOp, MeshLambertMaterial,
  NearestFilter, RGBAFormat, ShaderMaterial, ShadowMaterial,
} from "./vendor/three.js?v=188c";
import { air, dress } from "./tour-air.js?v=20261225e";
import { FACE_HEAD, headMesh, SHORT } from "./tour-face.js?v=20261225e";
import { carriage, NARROW, stepping } from "./tour-gait.js?v=20261225e";
import { brick, ease, Herd, melt, mix, mold, tube } from "./tour-mold.js?v=20261225e";
import { rgb } from "./tour-world.js?v=20261225e";

const BONES = 15, WIDE = BONES * 3 + 1; // 골반, 가슴, 머리, 왼 위팔·아래팔, 오른 위팔·아래팔, 왼 허벅지·정강이·발, 오른 허벅지·정강이·발, 왼 발끝, 오른 발끝. 끝의 한 칸에는 숨길 곳을 적는다
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11, 9, 12], LEAN = 0.455; // LEAN: 팔이 몸통에 붙지 않게 벌린 채로 떠내고, 움직일 때 내린다

// 뼈대: 어깨, 팔꿈치, 손목의 자리를 주면 나머지는 누구나 같다
export function rigOf(shoulder, elbow, wrist) {
  const flip = ([x, y, z]) => [-x, y, z], leg = [[0.09, 0.93, 0], [0.096, 0.51, 0.008], [0.1, 0.09, -0.02]], toe = [0.102, 0.03, 0.105], long = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  return { shoulder, elbow, wrist, upper: long(shoulder, elbow), fore: long(elbow, wrist), pivot: [[0, 0.96, 0], [0, 1.1, 0], [0, 1.5, 0], shoulder, elbow, flip(shoulder), flip(elbow), ...leg, ...leg.map(flip), toe, flip(toe)] };
}
const FOLK = rigOf([0.185, 1.405, 0], [0.3, 1.175, -0.012], [0.392, 0.985, 0.022]), { shoulder: SHOULDER, elbow: ELBOW, wrist: WRIST } = FOLK;

const made = new Map(); // 한 번 떠낸 몸은 그림자를 그릴 때 다시 쓴다

// s: 몸을 떠내는 칸의 크기, face: 머리를 떠내는 칸의 크기(m)
function personGeometry(s, face) {
  const key = `${s} ${face}`, geometry = new BufferGeometry();
  if (!made.has(key)) made.set(key, carve(s, face));
  const { index, ...rest } = made.get(key);
  for (const name in rest) geometry.setAttribute(name, new BufferAttribute(rest[name], 3 - 2 * (name === "aPart")));
  geometry.setIndex(index);
  return geometry;
}

function carve(s, face) {
  // 부위: 0 살과 머리카락, 1 귀, 2 겉옷, 3 바지, 4 신발, 5 가방
  const m = (f) => (x, y, z) => f(Math.abs(x), y, z);
  const palm = m(tube(0.398, 0.968, 0.026, 0.424, 0.912, 0.042, 0.034, 0.033, 0.66, 1.08)), fingers = m(tube(0.424, 0.912, 0.042, 0.434, 0.868, 0.064, 0.03, 0.021, 0.7, 1.1)), thumb = m(tube(0.4, 0.945, 0.052, 0.402, 0.912, 0.082, 0.014, 0.012));
  const torso = [tube(0, 1.02, 0, 0, 1.34, 0.004, 0.128, 0.142, 1.3, 0.94), tube(0, 1.03, 0, 0, 1.08, 0, 0.136, 0.13, 1.24, 0.96)];
  const yoke = tube(-0.135, 1.408, -0.008, 0.135, 1.408, -0.008, 0.07, 0.07), hood = tube(-0.055, 1.475, -0.062, 0.055, 1.475, -0.062, 0.062, 0.062, 1, 0.92), collar = tube(0, 1.45, -0.002, 0, 1.486, 0.002, 0.08, 0.069);
  const upper = m(tube(...SHOULDER, ...ELBOW, 0.066, 0.055)), fore = m(tube(...ELBOW, ...WRIST, 0.054, 0.042)), cuff = m(tube(0.372, 1.026, 0.016, 0.383, 1.004, 0.02, 0.044, 0.044));
  const hip = tube(0, 0.93, 0, 0, 0.99, 0, 0.122, 0.12, 1.22, 0.98), thigh = m(tube(0.086, 0.91, 0, 0.096, 0.51, 0.008, 0.088, 0.064)), shin = m(tube(0.096, 0.51, 0.008, 0.1, 0.12, -0.014, 0.063, 0.055));
  const shoe = m((x, y, z) => Math.max(melt(tube(0.1, 0.062, -0.05, 0.108, 0.05, 0.142, 0.052, 0.045, 0.98)(x, y, z), tube(0.1, 0.1, -0.03, 0.1, 0.06, 0.02, 0.046, 0.05)(x, y, z), 0.05), 0.004 - y));
  const bag = brick(0, 1.23, -0.205, 0.135, 0.185, 0.075, 0.055), pocket = brick(0, 1.15, -0.275, 0.1, 0.08, 0.035, 0.028), band = [[0.118, 1.37, -0.16], [0.13, 1.468, -0.06], [0.128, 1.464, 0.04], [0.121, 1.4, 0.088], [0.123, 1.22, 0.132], [0.166, 1.1, 0.06], [0.125, 1.07, -0.15]], straps = band.slice(1).map((b, i) => m(tube(...band[i], ...b, 0.019, 0.019, 1.2, 1)));
  const parts = {
    0: (x, y, z) => melt(melt(palm(x, y, z), fingers(x, y, z), 0.02), thumb(x, y, z), 0.012),
    2: (x, y, z) => {
      let d = melt(torso[0](x, y, z), torso[1](x, y, z), 0.05);
      d = melt(d, yoke(x, y, z), 0.07);
      d = melt(d, melt(upper(x, y, z), fore(x, y, z), 0.03), 0.04);
      return Math.min(melt(melt(d, hood(x, y, z), 0.03), collar(x, y, z), 0.02), cuff(x, y, z));
    },
    3: (x, y, z) => melt(hip(x, y, z), melt(thigh(x, y, z), shin(x, y, z), 0.03), 0.04),
    4: shoe,
  }, body = Object.entries(parts).map(([k, f]) => [+k, f]);
  const nearest = (x, y, z) => { let best = 9, kind = 0; for (const [k, f] of body) { const d = f(x, y, z); if (d < best) { best = d; kind = k; } } return kind; };
  // 머리와 가방은 따로 떠내야 경계가 깨끗하고, 가방을 안 멘 사람의 등이 뚫리지 않는다
  const trunk = mold((x, y, z) => { let d = 9; for (const [, f] of body) d = Math.min(d, f(x, y, z)); return d; }, [-0.5, -0.03, -0.2], [0.5, 1.62, 0.24], s), head = headMesh(face), pack = mold((x, y, z) => Math.min(melt(bag(x, y, z), pocket(x, y, z), 0.02), ...straps.map((f) => f(x, y, z))), [-0.22, 1, -0.36], [0.22, 1.54, 0.2], s * 0.72);
  const at = [], normal = [], index = [], part = [], trim = [];
  for (const [mesh, kind] of [[trunk, (i, x, y, z) => nearest(x, y, z)], [head, (i) => (head.ear[i] ? 1 : 0)], [pack, () => 5]]) {
    const own = at.length / 3, n = mesh.at.length / 3;
    index.push(...mesh.index.map((i) => i + own));
    at.push(...mesh.at);
    normal.push(...mesh.normal);
    trim.push(...(mesh.trim || new Array(n * 3).fill(0)));
    for (let i = 0; i < n; i++) part.push(kind(i, mesh.at[i * 3], mesh.at[i * 3 + 1], mesh.at[i * 3 + 2]));
  }
  const n = at.length / 3, bone = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = at[i * 3], y = at[i * 3 + 1], z = at[i * 3 + 2], k = part[i], right = x < 0, a = Math.abs(x);
    let b = [0, 0, 0];
    const arm = right ? 5 : 3, leg = right ? 10 : 7;
    if (k < 2 && y > 1.4) b = [1, 2, ease(1.45, 1.55, y)];
    else if (k === 0 || (k === 2 && Math.min(upper(x, y, z), fore(x, y, z), cuff(x, y, z)) < Math.min(torso[0](x, y, z), yoke(x, y, z)))) {
      const u = [0, 1, 2].map((j) => ELBOW[j] - SHOULDER[j]), t = ((a - SHOULDER[0]) * u[0] + (y - SHOULDER[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1]); // 어깨 0, 팔꿈치 1
      b = t < 0.6 ? [1, arm, ease(-0.25, 0.3, t)] : [arm, arm + 1, ease(0.84, 1.14, t)];
    }
    else if (k === 2) b = [0, 1, ease(1.0, 1.2, y)];
    else if (k === 5) b = [1, 1, 0];
    else if (k === 4) b = [leg + 2, right ? 14 : 13, ease(0.075, 0.135, z)];
    else b = y > 0.75 ? [0, leg, ease(0.96, 0.82, y) * ease(0, 0.05, a)] : y > 0.25 ? [leg, leg + 1, ease(0.57, 0.45, y)] : [leg + 1, leg + 2, ease(0.13, 0.07, y)];
    bone.set(b, i * 3);
  }
  return { position: new Float32Array(at), normal: new Float32Array(normal), aPart: new Float32Array(part), aBone: bone, aTrim: new Float32Array(trim), index };
}

// ── 자세 ────────────────────────────────────────────────────
// 몸의 축: x는 그 사람의 왼쪽, y는 위, z는 앞. 뼈마다의 행렬은 세 줄 네 칸이다

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1e-6; return a.map((v) => v / l); };
const less = (a, b) => a.map((v, i) => v - b[i]);
export const spot = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];

// 뼈마다 돌린 각(x축, y축, z축, 떠낼 때 벌어져 있던 각)에서 행렬을 만든다
function frame(angles, lift, { pivot: PIVOT }) {
  const world = [];
  for (let b = 0; b < BONES; b++) {
    const [ax, ay, wide, lean = 0] = angles[b] || [0, 0, 0], az = wide - lean, [px, py, pz] = PIVOT[b];
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    const r = [cy * cz + sy * sx * sz, sy * sx * cz - cy * sz, sy * cx, cx * sz, cx * cz, -sx, cy * sx * sz - sy * cz, sy * sz + cy * sx * cz, cy * cx];
    if (lean) { const cl = Math.cos(lean), sl = Math.sin(lean); for (let k = 0; k < 3; k++) { const u = r[k], v = r[3 + k]; r[k] = cl * u - sl * v; r[3 + k] = sl * u + cl * v; } }
    const t = [px - (r[0] * px + r[1] * py + r[2] * pz), py - (r[3] * px + r[4] * py + r[5] * pz), pz - (r[6] * px + r[7] * py + r[8] * pz)];
    if (b === 0) { t[0] += lift[0]; t[1] += lift[1]; t[2] += lift[2]; }
    const p = world[PARENT[b]];
    let m = [r[0], r[1], r[2], t[0], r[3], r[4], r[5], t[1], r[6], r[7], r[8], t[2]];
    if (p) m = [0, 1, 2].flatMap((i) => { const o = i * 4; return [0, 1, 2, 3].map((j) => p[o] * m[j] + p[o + 1] * m[4 + j] + p[o + 2] * m[8 + j] + (j === 3 ? p[o + 3] : 0)); });
    world.push(m);
  }
  return world;
}

// 뼈 m을 돌려 v를 보던 쪽이 w를 보게 하고, 그 뼈의 축을 at에 놓는다
function swing(m, pivot, at, v, w) {
  const x = v[1] * w[2] - v[2] * w[1], y = v[2] * w[0] - v[0] * w[2], z = v[0] * w[1] - v[1] * w[0], c = dot(v, w), f = 1 / (1 + Math.max(c, -0.99));
  const q = [c + x * x * f, x * y * f - z, x * z * f + y, x * y * f + z, c + y * y * f, y * z * f - x, x * z * f - y, y * z * f + x, c + z * z * f];
  const r = [0, 1, 2].map((i) => [0, 1, 2].map((j) => q[i * 3] * m[j] + q[i * 3 + 1] * m[4 + j] + q[i * 3 + 2] * m[8 + j]));
  return r.flatMap((row, i) => [...row, at[i] - dot(row, pivot)]);
}

// 손목을 goal로 가져간다. want(0~1)는 걷던 자세에서 그리로 옮겨 간 정도, pole은 팔꿈치가 향하는 쪽
function reach(world, upper, { at: goal, want = 1, pole = [0.55, -1, -0.25] }, { pivot: PIVOT, wrist: WRIST, upper: UPPER, fore: FORE }) {
  if (want < 0.002) return;
  const fore = upper + 1, s = upper === 3 ? 1 : -1, wrist = [WRIST[0] * s, WRIST[1], WRIST[2]], from = spot(world[1], PIVOT[upper]), elbow = spot(world[fore], PIVOT[fore]), hand = spot(world[fore], wrist);
  const to = goal.map((v, i) => mix(hand[i], v, want) - from[i]), far = Math.hypot(...to) || 1e-6, dir = to.map((v) => v / far), long = Math.min(far, (UPPER + FORE) * 0.996);
  const a = (UPPER ** 2 - FORE ** 2 + long ** 2) / (2 * long), out = Math.sqrt(Math.max(0, UPPER ** 2 - a ** 2)), was = unit(less(elbow, from));
  const hint = was.map((v, i) => mix(v, pole[i] * (i ? 1 : s), Math.min(1, want * 1.4))), along = dot(hint, dir), side = unit(hint.map((v, i) => v - dir[i] * along));
  const bent = from.map((v, i) => v + dir[i] * a + side[i] * out), is = unit(less(bent, from)), end = from.map((v, i) => v + dir[i] * long);
  world[upper] = swing(world[upper], PIVOT[upper], from, was, is);
  const turned = swing(world[fore], PIVOT[fore], bent, was, is);
  world[fore] = swing(turned, PIVOT[fore], bent, unit(less(spot(turned, wrist), bent)), unit(less(end, bent)));
}

// 땅에 닿을 수 있는 곳: [뼈, 떠낸 모양에서의 자리]. 눕거나 웅크린 몸은 이 가운데 가장 낮은 곳이 땅에 닿게 놓는다
const TOUCH = [[0, 0, 0.93, -0.125], [0, 0, 0.95, 0.12], [1, 0.14, 1.36, -0.08], [1, -0.14, 1.36, -0.08], [1, 0, 1.3, 0.135], [2, 0, 1.66, -0.13], [2, 0, 1.62, 0.11],
  ...[1, -1].flatMap((s) => { const arm = s > 0 ? 4 : 6, leg = s > 0 ? 8 : 11; return [[arm, 0.31 * s, 1.15, -0.05], [arm, 0.43 * s, 0.87, 0.06], [leg, 0.096 * s, 0.51, 0.07], [leg + 1, 0.1 * s, 0.005, -0.08], [leg + 1, 0.108 * s, 0.005, 0.18]]; })];

function settle(world, want) {
  const low = Math.min(...TOUCH.map(([b, ...at]) => spot(world[b], at)[1])) * want;
  for (const m of world) m[7] -= low;
}

// 다리를 구부려 발목을 goal로 가져간다. want(0~1)는 자세의 각대로 둔 다리에서 옮겨 간 정도
const across = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const bone = (h, d, h0, d0, pivot, at) => { // 뼈의 축 d0과 무릎이 접히는 축 h0을 d와 h로 돌린다
  const n = across(h, d), n0 = across(h0, d0), r = [0, 1, 2].map((i) => [0, 1, 2].map((j) => h[i] * h0[j] + d[i] * d0[j] + n[i] * n0[j]));
  return r.flatMap((row, i) => [...row, at[i] - dot(row, pivot)]);
};
const ankles = (goal, want, was) => goal.map((v, i) => mix(was[i], v, want));

function tread(world, thigh, goal, want, rig) {
  const { pivot } = rig, [P, K, A] = [pivot[thigh], pivot[thigh + 1], pivot[thigh + 2]], hip = spot(world[0], P), foot = world[thigh + 2], end = ankles([goal.x, goal.y, goal.z], want, spot(foot, A));
  const L1 = Math.hypot(...less(K, P)), L2 = Math.hypot(...less(A, K)), to = less(end, hip), far = Math.hypot(...to) || 1e-6, dir = to.map((v) => v / far), long = Math.min(far, (L1 + L2) * 0.9985), a = (L1 ** 2 - L2 ** 2 + long ** 2) / (2 * long), out = Math.sqrt(Math.max(0, L1 ** 2 - a ** 2));
  const yaw = goal.yaw * 0.7, was = [world[thigh][2], world[thigh][6], world[thigh][10]], ahead = [mix(was[0], Math.sin(yaw), want), mix(was[1], 0.25, want), mix(was[2], Math.cos(yaw), want)]; // 무릎은 발끝이 보는 쪽으로 굽는다
  const h = unit(across(ahead, dir)), front = across(dir, h), knee = hip.map((v, i) => v + dir[i] * a + front[i] * out), ankle = hip.map((v, i) => v + dir[i] * long);
  const rest = (from, till) => { const d = unit(less(till, from)), x = [1, 0, 0].map((v, i) => v - d[0] * d[i]); return [unit(x), d]; };
  world[thigh] = bone(h, unit(less(knee, hip)), ...rest(P, K), P, hip);
  world[thigh + 1] = bone(h, unit(less(ankle, knee)), ...rest(K, A), K, knee);
  // 발은 땅에 맞춘다: 벌린 각 yaw, 기울기 pitch, 발끝이 꺾인 정도 toe
  const cy = Math.cos(goal.yaw), sy = Math.sin(goal.yaw), turned = (p) => { const c = Math.cos(p), s = Math.sin(p); return [[cy, sy * s, sy * c], [0, c, -s], [-sy, cy * s, cy * c]]; };
  const toward = (r, m) => { if (want > 0.999) return r; const x = unit(r.map((row, i) => mix(m[i * 4], row[0], want))), z0 = r.map((row, i) => mix(m[i * 4 + 2], row[2], want)), z = unit(z0.map((v, i) => v - x[i] * dot(z0, x))), y = across(z, x); return [0, 1, 2].map((i) => [x[i], y[i], z[i]]); };
  const set = (b, r, at) => { world[b] = r.flatMap((row, i) => [...row, at[i] - dot(row, pivot[b])]); }, T = thigh === 7 ? 13 : 14, tip = world[T];
  set(thigh + 2, toward(turned(-goal.pitch), foot), ankle);
  set(T, toward(turned(-goal.pitch - goal.toe), tip), spot(world[thigh + 2], pivot[T]));
}

// 정해 둔 자세. 뼈 번호마다 [앞뒤, 좌우, 벌림]이고, 오른쪽은 왼쪽을 뒤집는다
const both = (upper, fore, thigh, shin, foot = [0, 0, 0]) => { const flip = ([x, y = 0, z = 0]) => [x, -y, -z]; return { 3: upper, 4: fore, 5: flip(upper), 6: flip(fore), 7: thigh, 8: shin, 9: foot, 10: flip(thigh), 11: flip(shin), 12: flip(foot) }; };
const BACK = { 0: [-1.5, 0.1, 0], 1: [0.05, 0, 0.05], 2: [0.1, 0.4, 0], ...both([-0.2, 0, 0.75], [-0.5, 0, 0], [-0.32, 0, 0.12], [0.6, 0, 0], [0.5, 0, 0]), 5: [-0.35, 0, -1.15], 6: [-1.1, 0, 0], 10: [0, 0, -0.17], 11: [0.12, 0, 0] };
const SIT = { 0: [-0.5, 0, 0], 1: [0.5, 0.1, 0], 2: [0.25, 0, 0], ...both([0.95, 0, -0.1], [-0.25, 0, 0], [-1.2, 0.15, 0.1], [1.45, 0, 0], [-0.1, 0, 0]), 5: [-0.5, 0, 0.2], 6: [-0.9, 0, 0] };
const FRONT = { 0: [1.52, 0.08, 0], 1: [0.02, 0, 0], 2: [-0.15, 0.9, 0], ...both([-2.1, 0, 0.5], [-1.0, 0, 0], [0, 0, 0.12], [0.1, 0, 0], [0.9, 0, 0]), 10: [-0.45, 0, -0.35], 11: [0.95, 0, 0] };
const PUSH = { 0: [1.15, 0, 0], 1: [0.1, 0, 0], 2: [-0.5, 0, 0], ...both([-1.2, 0, 0.1], [-0.3, 0, 0], [-1.0, 0, 0.08], [1.7, 0, 0], [0.7, 0, 0]) };
const KNEEL = { 0: [0.3, 0, 0], 1: [0.42, 0, 0], 2: [-0.1, 0, 0], ...both([-0.75, 0, -0.1], [-0.7, 0, 0], [-1.75, 0, 0.1], [1.85, 0, 0], [-0.35, 0, 0]), 10: [-0.45, 0, -0.05], 11: [1.75, 0, 0], 12: [0.75, 0, 0] };
const COWER = { 0: [0.42, 0, 0], 1: [0.62, 0, 0], 2: [0.55, 0, 0], ...both([-1.4, 0, 0], [-1.6, 0, 0], [-2.05, 0.1, 0.12], [2.35, 0, 0], [-0.55, 0, 0]) };
const HURT = { 1: [-0.42, 0.25, 0.06], 2: [-0.38, 0.2, 0], ...both([-0.75, 0, 0.35], [-0.9, 0, 0], [-0.22, 0, 0.06], [0.42, 0, 0], [-0.2, 0, 0]), 10: [0.3, 0, -0.05], 11: [0.35, 0, 0] };
const COCK = { 0: [0.05, 0.25, 0], 1: [0.12, 0, 0], 7: [0.06, 0, 0.04], 8: [0.18, 0, 0], 9: [-0.2, 0, 0], 10: [-1.75, 0, -0.04], 11: [2.05, 0, 0], 12: [-0.2, 0, 0] };
const KICK = { 0: [-0.42, 0.3, 0], 1: [-0.12, 0.1, 0], 2: [0.3, 0, 0], 7: [0.35, 0, 0.05], 8: [0.2, 0, 0], 9: [-0.15, 0, 0], 10: [-1.32, 0, -0.03], 11: [0.12, 0, 0], 12: [-0.55, 0, 0] };
const BRACE = { 7: [-0.3, 0.12, 0.1], 8: [0.34, 0, 0], 9: [-0.05, 0, 0], 10: [0.2, -0.2, -0.12], 11: [0.24, 0, 0], 12: [-0.3, 0, 0] }; // 겨누거나 때릴 때 벌려 딛는 발

const over = (a, pose, k) => { for (const b in pose) a[b] = a[b].map((v, i) => (i < 3 ? mix(v, pose[b][i] || 0, k) : v)); };
const copy = (a) => Object.fromEntries(Object.entries(a).map(([b, v]) => [b, [...v]]));

// 퀵보드에 선 자세: 두 발을 앞뒤로 딛고 손잡이를 잡는다
const RIDE = [[0.12, -0.34, 0], [0.1, 0.26, 0], [-0.16, 0.08, 0], [-0.5, 0, -0.33], [-0.62, 0, 0], [-0.5, 0, 0.33], [-0.62, 0, 0], [-0.58, 0.12, -0.08], [0.42, 0, 0], [0.1, 0.2, 0], [-0.02, 0.1, 0.07], [0.42, 0, 0], [-0.44, 0.24, 0]];

// 뛰어오를 때와 내려올 때의 팔다리
const LEAP = { 3: [0.5, 0, 0.1], 4: [-0.9, 0, 0], 5: [-1.15, 0, -0.1], 6: [-1.2, 0, 0], 7: [-1.15, 0, 0], 8: [1.35, 0, 0], 9: [0.25, 0, 0], 10: [0.3, 0, 0], 11: [0.45, 0, 0], 12: [0.75, 0, 0] };
const DROP = { 3: [-0.35, 0, 0.55], 4: [-0.75, 0, 0], 5: [-0.5, 0, -0.55], 6: [-0.75, 0, 0], 7: [-0.62, 0, 0.05], 8: [0.8, 0, 0], 9: [0.1, 0, 0], 10: [-0.18, 0, -0.05], 11: [0.55, 0, 0], 12: [0.2, 0, 0] };

// 걸음 위에 뜬 몸(air)과 퀵보드에 선 몸(ride, bank는 기운 각)을 얹는다
function gait(p) {
  const { air = 0, ride = 0, bank = 0, lean, sink = 0, drop = 0, look = 0 } = p, own = p.luck[3] > 0.5, made = carriage(p.step, p.speed * (1 - ride), p.still, own), { angles: a, lift } = made, on = 1 - ride;
  if (own) {
    const [ahead, side] = lean ? lean.map((v) => v * on) : [0, 0];
    a[0][0] += ahead * 0.75 - sink * 0.5 * on; a[0][2] += side * 0.8;
    a[1][0] += ahead * 0.4 - sink * 1.3 * on; a[1][2] += side * 0.2;
    a[2][0] += -ahead * 0.8 + sink * 1.1 * on; a[2][2] -= side * 0.65; a[2][1] += look * 0.62; a[1][1] += look * 0.3 * on;
    a[3][2] -= sink * 1.2 * on; a[5][2] += sink * 1.2 * on;
    lift[0] -= Math.sin(side) * 0.72; lift[2] += Math.sin(ahead) * 0.6; lift[1] += (sink + drop) * on - (1 - Math.cos(side)) * 0.9;
  }
  if (air > 0) {
    const up = ease(-2.2, 2.6, p.vh || 0);
    over(a, DROP, air * (1 - up * 0.999));
    over(a, LEAP, air * up);
    a[1][0] += air * mix(0.16, -0.05, up);
    lift[1] = mix(lift[1], -0.02, air);
  }
  if (ride > 0) {
    const long = (thigh, knee) => 0.42 * Math.cos(thigh) + 0.42 * Math.cos(thigh + knee), crouch = long(RIDE[7][0], RIDE[8][0]) - 0.84;
    RIDE.forEach((v, b) => { a[b] = a[b].map((x, i) => (i < 3 ? mix(x, v[i], ride) : x)); });
    a[0][2] += bank * ride;
    [-Math.sin(bank) * 1.1, crouch + 0.15 - (1 - Math.cos(bank)) * 1.1, -0.03].forEach((v, i) => { lift[i] = mix(lift[i], v, ride); });
  }
  return made;
}

// 사람 p의 지금 자세를 뼈마다의 행렬로 만든다. 걸음 위에 차례로 얹는 것들은 모두 0~1이다.
// fall 쓰러진 정도(front면 엎어진다), rise 일어난 정도, cower 웅크림, fear 손을 듦, hurt 맞고 휘청임, kick 발차기(0.4까지 무릎을 들고 1에서 다 뻗는다),
// aim 겨눔(tilt는 위아래 각), brace 발을 벌려 버팀, side는 보는 쪽에서 잰 걷는 쪽의 각, hands는 [왼손, 오른손]이 갈 자리
function posed(p, rig) {
  const { fall = 0, rise = 0, cower = 0, fear = 0, hurt = 0, kick = 0, aim = 0, tilt = 0, twist } = p, brace = (p.brace || 0) * Math.max(0, 1 - p.speed / 1.2) * (1 - (p.ride || 0));
  const { angles: a, lift, g, t } = gait(p), posing = Math.max(fall, cower, Math.min(1, kick * 2.5), brace);
  if (p.side) { // 골반은 가는 쪽으로, 가슴은 보는 쪽으로
    const s = p.side * (1 - (p.ride || 0));
    a[0][1] += s; a[1][1] -= s * 0.85; a[2][1] -= s * 0.15;
  }
  if (brace) over(a, BRACE, brace);
  if (aim) {
    a[1][0] += aim * (0.1 - tilt * 0.3); a[2][0] -= aim * (0.05 + tilt * 0.4); a[2][1] *= 1 - aim;
  }
  if (twist) { a[0][1] += twist[0]; a[1][1] += twist[1]; a[1][0] += twist[2]; a[2][1] -= twist[0] + twist[1]; }
  if (hurt) over(a, HURT, hurt);
  if (kick) { over(a, COCK, Math.min(1, kick / 0.4)); if (kick > 0.4) over(a, KICK, (kick - 0.4) / 0.6); }
  if (cower) over(a, COWER, cower);
  if (fall) {
    const stood = copy(a), keys = (p.front ? [FRONT, PUSH, KNEEL] : [BACK, SIT, KNEEL]).map((pose) => { const out = copy(stood); over(out, pose, 1); return out; });
    const at = Math.min(2.999, rise * 3), i = Math.floor(at);
    over(a, rise ? keys[i] : keys[0], rise ? 1 : fall);
    if (rise) over(a, keys[i + 1] || stood, ease(0, 1, at - i));
  }
  const world = frame(a, lift, rig), firm = (1 - posing) * (1 - (p.air || 0)) * (1 - (p.ride || 0)) * (1 - hurt * 0.6); // firm: 발이 땅을 따라가는 정도
  if (posing) settle(world, posing);
  if (firm > 0.002) {
    const feet = p.feet || [0, 1].map((i) => { const s = i ? -1 : 1, { z, y, pitch, toe, down } = stepping(g, (t + i * 0.5) % 1), side = p.side || 0, x = NARROW(g) * s; return { x: Math.cos(side) * x + Math.sin(side) * z, z: Math.cos(side) * z - Math.sin(side) * x, y, pitch, toe, down, yaw: s * 0.1 * (1 - g.run) - side }; });
    let low = 0; // 딛은 발에 다리가 닿지 않으면 골반이 내려온다
    feet.forEach((f, i) => { if (!f.down) return; const [x, y, z] = spot(world[0], rig.pivot[i ? 10 : 7]), long = 0.8405 * 0.996, flat = Math.hypot(f.x - x, f.z - z); low = Math.max(low, y - f.y - Math.sqrt(Math.max(0.2, long * long - flat * flat))); });
    if (low > 0) for (const m of world) m[7] -= Math.min(low, 0.16) * firm;
    feet.forEach((f, i) => tread(world, i ? 10 : 7, f, firm, rig));
  }
  if (cower > 0.02) for (const [upper, s] of [[3, 1], [5, -1]]) reach(world, upper, { at: spot(world[2], [0.1 * s, 1.73, 0.02]), want: cower, pole: [0.8, -0.5, 0.7] }, rig);
  if (fear > 0.02) for (const [upper, s] of [[3, 1], [5, -1]]) reach(world, upper, { at: spot(world[1], [0.3 * s, 1.76, 0.13]), want: fear, pole: [1, -0.4, 0.05] }, rig);
  p.hands?.forEach((hand, i) => { if (hand) reach(world, 3 + i * 2, hand, rig); });
  return world;
}

const PERSON_VERTEX_HEAD = /* glsl */ `
attribute float aPart; attribute vec3 aBone, aTrim; attribute vec4 aLuck;
uniform sampler2D uBones;
varying vec3 vRest; varying float vArm; flat varying float vPart; flat varying vec4 vLuck, vHide;
${SHORT}
mat4x3 boneAt(float b) { // 세 줄로 적힌 3×4 행렬
  int o = int(b + .5) * 3;
  vec4 r0 = texelFetch(uBones, ivec2(o, gl_InstanceID), 0), r1 = texelFetch(uBones, ivec2(o + 1, gl_InstanceID), 0), r2 = texelFetch(uBones, ivec2(o + 2, gl_InstanceID), 0);
  return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w);
}`;
const PERSON_MOVE = `mat4x3 skin = boneAt(aBone.x) * (1. - aBone.z) + boneAt(aBone.y) * aBone.z; transformed = skin * vec4(position + aTrim * shortHair(aLuck), 1.); vRest = position; vPart = aPart; vLuck = aLuck;
  vHide = texelFetch(uBones, ivec2(${BONES * 3}, gl_InstanceID), 0); vArm = aBone.y > 2.5 && aBone.y < 6.5 ? (aBone.x > 2.5 ? 1. : aBone.z) : 0.;`;

const PERSON_COLOR = /* glsl */ `
int part = int(vPart + .5);
if (part == 3 || part == 4) part = vRest.y > .096 + .012 * smoothstep(-.02, .08, vRest.z) ? 3 : 4; // 바짓단은 곧게 자른다
if (part == 2 || part == 3) part = abs(vRest.x) < .24 && vRest.y < 1. ? (vRest.y > .957 ? 2 : 3) : part; // 겉옷의 아랫단과 소매 끝도 곧게
if (part != 1 && part < 3 && abs(vRest.x) > .3 && vRest.y < 1.06) part = dot(vec3(abs(vRest.x), vRest.yz) - vec3(.392, .985, .022), vec3(.43, -.889, .159)) > .004 ? 0 : 2;
float luck = vLuck.x, own = vLuck.w; // own이 1이면 내가 조종하는 사람
vec3 p = vRest, c;
if (vHide.z > .5 && (vArm < .5 || vHide.z > 1.5)) discard; // 1인칭에서는 두 팔만 보이거나(1), 그림자만 남는다(2)
if (part == 0 && p.y < 1.2 && (p.x > 0. ? vHide.x : vHide.y) > .5) discard; // 주먹이나 총을 쥔 손은 따로 그린다
vec3 coat = own > .5 ? ${rgb("#2F3A4A")} : luck < .2 ? ${rgb("#26282C")} : luck < .36 ? ${rgb("#7A6A58")} : luck < .5 ? ${rgb("#8E9398")} : luck < .62 ? ${rgb("#D8D0C2")} : luck < .74 ? ${rgb("#3E5470")} : luck < .86 ? ${rgb("#7C3B36")} : ${rgb("#4F6150")};
vec3 pants = own > .5 ? ${rgb("#3B4048")} : vLuck.y < .4 ? ${rgb("#34405A")} : vLuck.y < .7 ? ${rgb("#2B2C30")} : ${rgb("#8A7C66")};
float hairy = 0.;
if (part < 2) {
  float px = length(fwidth(p)) * .6;
  vec3 flesh = own > .5 ? ${rgb("#D9A583")} : mix(${rgb("#CF9874")}, ${rgb("#E6BC9E")}, fract(vLuck.z * 5.3));
  c = flesh;
  if (p.y > 1.4) {
    float shade = fract(vLuck.y * 7.7), strand = texture2D(uNoise, vec2(atan(p.x, p.z + .012) * 2.2, p.y * .7)).r * .55 + texture2D(uNoise, vec2(atan(p.x, p.z + .012) * 5., p.y * .55)).a * .45;
    vec3 lock = own > .5 || shade < .55 ? ${rgb("#2A2220")} : shade < .8 ? ${rgb("#3C2C22")} : shade < .93 ? ${rgb("#5C4333")} : ${rgb("#8F8B86")};
    if (p.z > .035 && p.y > 1.545 && px < .012) c = faceAt(p, c, lock, vHide.w, vLuck.x, px);
    if (part == 0) hairy = hairAt(p, shortHair(vLuck), px); else c *= mix(1., .72, smoothstep(.088, .082, abs(p.x)) * smoothstep(.018, .004, length(p.yz - vec2(1.64, .003))));
    c = mix(c, lock * (.55 + .9 * strand), hairy);
  }
}
else if (part == 2) {
  c = coat * (.94 + .12 * texture2D(uNoise, p.xy * 2.3 + p.z).g);
  float quilt = own > .5 && p.y < 1.4 ? smoothstep(.0, .12, abs(fract(p.y * 9.5) - .5) * 2.) : 1.; // 누빈 겉옷
  c *= mix(.62, 1., quilt);
  if (p.z > .05 && abs(p.x) < .006 && p.y < 1.45) c = mix(c, vec3(.55), .6);
  if (own > .5 && p.y > 1.43) c = mix(c, ${rgb("#C9BFAE")}, .85);
} else if (part == 3) c = pants * (.92 + .16 * texture2D(uNoise, p.xy * 4.1).b) * (1. - .25 * smoothstep(.004, .0, abs(p.z)) * step(.06, abs(p.x)));
else if (part == 4) c = p.y < .028 ? ${rgb("#EDEAE3")} : own > .5 ? ${rgb("#E9E4DA")} : vLuck.y < .5 ? ${rgb("#E4E1DA")} : ${rgb("#33302E")};
else {
  if (own < .5 && vLuck.z < .55) discard; // 가방은 멘 사람만
  c = own > .5 ? ${rgb("#D9822B")} : luck < .5 ? ${rgb("#2E3136")} : ${rgb("#6D5B48")};
  c *= p.z < -.262 && p.z > -.268 ? .5 : 1.;
  if (abs(p.y - 1.335) < .006 && p.z < -.1) c *= .45;
  if (p.z > -.12) c *= .62;
}
diffuseColor.rgb = c;`;

// 움직이는 것의 그림자: 같은 몸을 해의 반대쪽 땅바닥에 납작하게 눕힌다. 건물 그늘 안에서는 저절로 사라진다
export function flatShadow(name, uniforms = {}, head = "", move = "") {
  const flat = new ShadowMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilZPass: IncrementStencilOp, stencilFail: KeepStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  flat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform vec3 uSun;\n${head}`)
      .replace("#include <skinning_vertex>", `${move}
        mat4 put = modelMatrix;
        #ifdef USE_INSTANCING
          put = put * instanceMatrix;
        #endif
        vec3 stood = (put * vec4(transformed, 1.)).xyz; float foot = put[3].y + .02;
        stood -= uSun * (stood.y - foot) / max(uSun.y, .09);`)
      .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(stood, 1.); gl_Position = projectionMatrix * mvPosition;")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(stood, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;")
      .replace("opacity * ( 1.0 - getShadowMask() )", ".5 * getShadowMask() * (1. - uNight)");
  };
  flat.customProgramCacheKey = () => name;
  return flat;
}

// 몸을 두르는 외곽선. 멀어져도 화면에서 비슷한 굵기로 보이게 거리만큼 부풀린다
// side 1은 뒷면(BackSide)이다. 줄여 묶은 라이브러리에는 그 이름이 없다
function inked(herd, uniforms, line, most) {
  const ink = new ShaderMaterial({
    side: 1, uniforms: { ...uniforms, uNight: air.uNight },
    vertexShader: `${PERSON_VERTEX_HEAD}
      void main() {
        vec3 transformed; ${PERSON_MOVE}
        vec3 out_ = normalize(mat3(instanceMatrix) * (mat3(skin) * normal)), at = (instanceMatrix * vec4(transformed, 1.)).xyz;
        float far = -(viewMatrix * vec4(at, 1.)).z, face = aPart < .5 ? smoothstep(.04, .08, position.z) * step(position.y, 1.7) : 0.;
        at += out_ * ${line.width.toFixed(5)} * clamp(far / 3., .35, 4.) * (1. - .6 * face);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
      }`,
    fragmentShader: `uniform float uNight; varying vec3 vRest; varying float vArm; flat varying float vPart; flat varying vec4 vLuck, vHide;
      void main() {
        float part = vPart;
        if (vHide.z > .5) discard;
        if (part > 5.5 && (vRest.x > 0. ? vHide.x : vHide.y) > .5 && vRest.y < 1.03) discard;
        gl_FragColor = vec4((${line.color}) * (1. - .7 * uNight), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(herd.mesh.geometry, ink, most);
  mesh.instanceMatrix = herd.mesh.instanceMatrix;
  mesh.frustumCulled = false;
  return mesh;
}

export const LOOSE = [0.046, 0.036]; // 멀리 있는 사람을 떠내는 칸

export class People {
  // look: 옷과 몸이 따로 있는 사람(tour-hero.js). 주지 않으면 행인이다
  constructor(most, fine, face, look = null) {
    this.most = most;
    this.rig = look?.rig || FOLK;
    this.values = new Float32Array(WIDE * most * 4);
    this.frames = []; // 방금 그린 사람들의 뼈
    this.bones = new DataTexture(this.values, WIDE, most, RGBAFormat, FloatType);
    this.bones.magFilter = this.bones.minFilter = NearestFilter;
    const geometry = look ? look.geometry() : personGeometry(fine, face), uniforms = { uBones: { value: this.bones } };
    const material = dress(new MeshLambertMaterial(), look ? "hero" : "people", {
      uniforms, vertexHead: PERSON_VERTEX_HEAD, vertex: PERSON_MOVE,
      head: `varying vec3 vRest; varying float vArm; flat varying float vPart; flat varying vec4 vLuck, vHide;\n${SHORT}\n${FACE_HEAD}\n${look?.head || ""}`, color: look?.color || PERSON_COLOR,
      light: look?.light || `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz); outgoingLight += diffuseColor.rgb * uHorizon * pow(1. - max(dot(n, v), 0.), 3.) * .5;
        if (hairy > .5) { vec3 along = normalize(vec3(0., 1., 0.) - n * n.y); float s = dot(along, normalize(v + uSun)); outgoingLight += sunHit * (diffuseColor.rgb * 1.6 + .012) * pow(max(0., 1. - s * s), 40.) * .3; } }`, // 머릿결을 가로지르는 윤기
    });
    const move = material.onBeforeCompile;
    material.onBeforeCompile = (s) => {
      move(s);
      // 방향도 뼈를 따라 돈다
      s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = mat3(boneAt(aBone.x) * (1. - aBone.z) + boneAt(aBone.y) * aBone.z) * normal;");
    };
    this.herd = new Herd(geometry, material, most);

    const flat = look ? look.geometry(true) : personGeometry(...LOOSE); // 그림자는 성긴 몸으로도 티가 나지 않는다
    flat.setAttribute("aLuck", this.herd.luck);
    this.shadow = new InstancedMesh(flat, flatShadow("people-shadow", uniforms, PERSON_VERTEX_HEAD, PERSON_MOVE), most);
    this.shadow.instanceMatrix = this.herd.mesh.instanceMatrix;
    this.shadow.frustumCulled = false;
    this.shadow.receiveShadow = true;
    this.shadow.renderOrder = 8;

    // 발밑에 늘 있는 옅은 그늘
    const quad = new BufferGeometry();
    quad.setAttribute("position", new BufferAttribute(new Float32Array([-0.42, 0.03, 0.42, 0.42, 0.03, 0.42, 0.42, 0.03, -0.42, -0.42, 0.03, -0.42]), 3));
    quad.setIndex([0, 1, 2, 0, 2, 3]);
    this.blob = new InstancedMesh(quad, new ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `varying vec2 vQ; void main() { vQ = position.xz / .42; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `varying vec2 vQ; void main() { gl_FragColor = vec4(0., 0., 0., .42 * pow(max(0., 1. - length(vQ)), 1.4)); }`,
    }), most);
    this.blob.instanceMatrix = this.herd.mesh.instanceMatrix;
    this.blob.frustumCulled = false;
    this.blob.renderOrder = 7;
    this.group = [this.herd.mesh, this.shadow, this.blob];
    if (look?.line) this.group.push(this.line = inked(this.herd, uniforms, look.line, most));
  }

  // shades: 앞에서부터 몇 명까지 땅에 그림자를 눕히는지. list: [{x, y, h, turn, step, speed, still, air, size, luck: [넷], hide: [왼손, 오른손, 몸통]}]와 posed()가 읽는 값들
  draw(list, shades = list.length) {
    this.herd.clear();
    this.frames = list.slice(0, this.most).map((p, i) => {
      const world = posed(p, this.rig), row = i * WIDE * 4;
      world.forEach((m, b) => this.values.set(m, row + b * 12));
      this.values.set(p.hide || NONE, row + BONES * 12);
      this.values[row + BONES * 12 + 3] = p.cry || 0; // 표정
      this.herd.add(p.x, p.h, p.y, p.size || 1, p.turn, ...p.luck);
      return world;
    });
    this.herd.done();
    this.blob.count = this.herd.mesh.count;
    this.shadow.count = Math.min(shades, this.blob.count);
    if (this.line) this.line.count = this.blob.count;
    this.bones.needsUpdate = true;
  }
}

const NONE = [0, 0, 0, 0];
