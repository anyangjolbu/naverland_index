// 3D 임장의 사람: 뼈, 자세와 걸음, 시민을 그리는 셰이더, 바닥에 눕는 그림자.
// 시민의 몸과 옷은 tour-look.js가 읽어 온 부위(tour/folk.bin.br)를 한 벌로 엮어 그린다. 살집, 얼굴, 색은 사람마다 셰이더에서 달라진다.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, EqualStencilFunc, FloatType, Group, IncrementStencilOp, InstancedMesh, KeepStencilOp, LinearFilter, LinearMipmapLinearFilter,
  MeshLambertMaterial, NearestFilter, RGBAFormat, ShaderMaterial, ShadowMaterial,
} from "./vendor/three.js?v=188c";
import { air, dress } from "./tour-air.js?v=20261227afar3";
import { carriage, NARROW, stepping } from "./tour-gait.js?v=20261227afar3";
import { CLOTH } from "./tour-look.js?v=20261227afar3";
import { ease, Herd, mix } from "./tour-mold.js?v=20261227afar3";
import { soon } from "./tour-tier.js?v=20261227afar3";

const BONES = 15, PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 8, 0, 10, 11, 9, 12], LEAN = 0.455; // 골반, 가슴, 머리, 왼 위팔·아래팔, 오른 위팔·아래팔, 왼 허벅지·정강이·발, 오른 허벅지·정강이·발, 왼 발끝, 오른 발끝. LEAN: 팔이 몸통에 붙지 않게 벌린 채로 만들고, 움직일 때 내린다

// 뼈대: 어깨, 팔꿈치, 손목의 자리를 주면 나머지는 누구나 같다
export function rigOf(shoulder, elbow, wrist) {
  const flip = ([x, y, z]) => [-x, y, z], leg = [[0.09, 0.93, 0], [0.096, 0.51, 0.008], [0.1, 0.09, -0.02]], toe = [0.102, 0.03, 0.105], long = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  return { shoulder, elbow, wrist, upper: long(shoulder, elbow), fore: long(elbow, wrist), pivot: [[0, 0.96, 0], [0, 1.1, 0], [0, 1.5, 0], shoulder, elbow, flip(shoulder), flip(elbow), ...leg, ...leg.map(flip), toe, flip(toe)] };
}
const RIG = { m: rigOf([0.17, 1.402, 0], [0.284, 1.173, -0.012], [0.376, 0.983, 0.022]), f: rigOf([0.15, 1.398, 0], [0.253, 1.17, -0.012], [0.334, 0.985, 0.022]) }; // scripts/build_folk.py의 RIG와 같다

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

// 탈것에 앉은 몸통과 다리. 엉덩이와 발과 손이 갈 자리는 tour-wheel.js가 sit과 hands로 알려 준다
const SEAT = { 0: [0.1, 0, 0], 1: [0.16, 0, 0], 2: [-0.2, 0, 0], ...both([-0.45, 0, 0.1], [-0.6, 0, 0], [-1.35, 0, 0.17], [1.4, 0, 0], [0.03, 0, 0]) };

// 뛰어오를 때와 내려올 때의 팔다리
const LEAP = { 3: [0.5, 0, 0.1], 4: [-0.9, 0, 0], 5: [-1.15, 0, -0.1], 6: [-1.2, 0, 0], 7: [-1.15, 0, 0], 8: [1.35, 0, 0], 9: [0.25, 0, 0], 10: [0.3, 0, 0], 11: [0.45, 0, 0], 12: [0.75, 0, 0] };
const DROP = { 3: [-0.35, 0, 0.55], 4: [-0.75, 0, 0], 5: [-0.5, 0, -0.55], 6: [-0.75, 0, 0], 7: [-0.62, 0, 0.05], 8: [0.8, 0, 0], 9: [0.1, 0, 0], 10: [-0.18, 0, -0.05], 11: [0.55, 0, 0], 12: [0.2, 0, 0] };

// 걸음 위에 뜬 몸(air)과 퀵보드에 선 몸(ride, bank는 기운 각)을 얹는다
function gait(p) {
  const { air = 0, ride = 0, bank = 0, lean, sink = 0, drop = 0, glance = 0 } = p, own = p.luck[3] > 0.5, made = carriage(p.step, p.speed * (1 - ride), p.still, own), { angles: a, lift } = made, on = 1 - ride;
  if (own) {
    const [ahead, side] = lean ? lean.map((v) => v * on) : [0, 0];
    a[0][0] += ahead * 0.75 - sink * 0.5 * on; a[0][2] += side * 0.8;
    a[1][0] += ahead * 0.4 - sink * 1.3 * on; a[1][2] += side * 0.2;
    a[2][0] += -ahead * 0.8 + sink * 1.1 * on; a[2][2] -= side * 0.65; a[2][1] += glance * 0.62; a[1][1] += glance * 0.3 * on;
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
  if (p.sit) { // hip: 엉덩이가 놓일 자리, tilt: [앞으로 숙인 각, 옆으로 기운 각]
    const { k, hip, tilt } = p.sit;
    over(a, SEAT, k);
    a[0][0] += tilt[0] * k;
    a[0][2] += tilt[1] * k;
    [hip[0], hip[1] - 0.93, hip[2]].forEach((v, i) => { lift[i] = mix(lift[i], v, k); });
  }
  return made;
}

// ── 손에 든 것 ──────────────────────────────────────────────
// 손이 갈 자리는 가슴의 뼈에서 잰다. [왼손, 오른손]마다 [자리, 팔꿈치가 향하는 쪽]
const HOLD = {
  phone: [null, [[-0.075, 1.235, 0.265], [0.5, -1, -0.1]]], cup: [null, [[-0.15, 1.2, 0.25], [0.6, -1, -0.2]]], strap: [null, [[-0.115, 1.31, 0.15], [0.35, -1, 0.1]]],
  back: [[[0.03, 1.005, -0.185], [1, -0.2, -0.6]], [[-0.04, 0.985, -0.2], [1, -0.2, -0.6]]], parcel: [[[0.17, 1.03, 0.25], [0.5, -1, -0.3]], [[-0.17, 1.03, 0.25], [0.5, -1, -0.3]]],
};
const LONG = { case: 0.34, tote: 0.62, purse: 0.29, sacks: 0.41, cane: 0.83 }; // 손잡이에서 아래 끝까지
const calm = (p) => (1 - Math.max(p.fall || 0, p.cower || 0, p.fear || 0, p.hurt || 0)) * (1 - ease(2, 3.4, p.speed)); // 놀라거나 뛰지 않는 정도

// 굽은 등, 휴대폰을 보는 고개, 짐을 든 팔은 걸음의 각에 얹는다
function burden(a, { stoop = 0, hold, shape: [, fat] }, k) {
  a[3][2] -= (0.075 - fat * 0.04) * k; a[5][2] += (0.075 - fat * 0.04) * k; // 팔을 편히 늘어뜨린다
  a[0][0] += stoop * 0.1 * k; a[1][0] += stoop * 0.3 * k; a[2][0] -= stoop * 0.27 * k;
  if (hold === "phone") { a[2][0] += 0.34 * k; a[2][1] -= 0.08 * k; }
  if (hold in LONG && hold !== "cane") { a[5] = [mix(a[5][0], -0.02, 0.7 * k), a[5][1], a[5][2] - 0.05 * k, a[5][3]]; a[6][0] = mix(a[6][0], -0.1, 0.8 * k); }
}

function grasp(world, p, rig) {
  const { hold } = p.look, k = calm(p);
  p.grip = null;
  if (p.brolly && k > 0.4 && !p.sit?.k) { // 우산을 든 손. 다른 손에 든 것이 없으면 오른손이다(tour-rain.js)
    const s = hold ? 1 : -1, upper = hold ? 3 : 5;
    reach(world, upper, { at: spot(world[1], [0.1 * s, 1.27, 0.21]), want: 1, pole: [0.45, -1, -0.1] }, rig);
    p.grip = spot(world[upper + 1], [rig.wrist[0] * s, rig.wrist[1], rig.wrist[2]].map((v, j) => v + (v - [rig.elbow[0] * s, rig.elbow[1], rig.elbow[2]][j]) * 0.28));
  }
  if (hold === "cane") { const s = Math.sin(p.step - 0.3) * Math.min(1, p.speed); reach(world, 5, { at: [-0.27, 0.835 + 0.02 * Math.max(0, Math.cos(p.step)), 0.17 + 0.13 * s], want: k, pole: [0.8, -0.6, -0.8] }, rig); return; }
  HOLD[hold]?.forEach((hand, i) => { if (hand) reach(world, 3 + i * 2, { at: spot(world[1], hand[0]), want: k, pole: hand[1] }, rig); });
}

// 두 손에 매달린 뼈의 행렬. 늘어뜨린 것은 똑바로 드리우고, 손이 낮아지면(넘어지면) 땅에 눕는다
function held(world, { look: { hold, size }, step, speed }, rig) {
  const out = new Float32Array(HELD * 12), way = unit(less(rig.wrist, rig.elbow));
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const at = spot(world[s > 0 ? 4 : 6], rig.wrist.map((v, j) => (v + way[j] * 0.08) * (j ? 1 : s))), long = LONG[hold] || 0;
    let lean = long ? Math.min(1.5, Math.acos(Math.min(1, Math.max(0, at[1] / long)))) : 0, r = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (hold === "phone") r = [-1, 0, 0, 0, 0.72, 0.69, 0, 0.69, -0.72];
    else if (hold === "parcel") { const o = spot(world[4], [rig.wrist[0], rig.wrist[1], rig.wrist[2]]); at.forEach((v, j) => { at[j] = (v + o[j]) / 2; }); }
    else { if (long && hold !== "cane") lean += 0.12 * Math.sin(step - 0.6) * Math.min(1, speed) ; const c = Math.cos(lean), n = Math.sin(lean); r = [1, 0, 0, 0, c, -n, 0, n, c]; }
    out.set([r[0], r[1], r[2], at[0], r[3], r[4], r[5], at[1], r[6], r[7], r[8], at[2]], i * 12);
  }
  return out;
}

// 사람 p의 지금 자세를 뼈마다의 행렬로 만든다. 걸음 위에 차례로 얹는 것들은 모두 0~1이다.
// fall 쓰러진 정도(front면 엎어진다), rise 일어난 정도, cower 웅크림, fear 손을 듦, hurt 맞고 휘청임, kick 발차기(0.4까지 무릎을 들고 1에서 다 뻗는다),
// aim 겨눔(tilt는 위아래 각), brace 발을 벌려 버팀, side는 보는 쪽에서 잰 걷는 쪽의 각, hands는 [왼손, 오른손]이 갈 자리, sit은 탈것에 앉은 정도 k와 엉덩이(hip)와 두 발(feet)이 놓일 자리
export function posed(p, rig) {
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
  if (p.nod) { a[2][0] += p.nod[0]; a[2][1] += p.nod[1]; } // 고개를 [숙인 각, 왼쪽으로 돌린 각]
  if (hurt) over(a, HURT, hurt);
  if (kick) { over(a, COCK, Math.min(1, kick / 0.4)); if (kick > 0.4) over(a, KICK, (kick - 0.4) / 0.6); }
  if (cower) over(a, COWER, cower);
  if (fall) {
    const stood = copy(a), keys = (p.front ? [FRONT, PUSH, KNEEL] : [BACK, SIT, KNEEL]).map((pose) => { const out = copy(stood); over(out, pose, 1); return out; });
    const at = Math.min(2.999, rise * 3), i = Math.floor(at);
    over(a, rise ? keys[i] : keys[0], rise ? 1 : fall);
    if (rise) over(a, keys[i + 1] || stood, ease(0, 1, at - i));
  }
  if (p.look) burden(a, p.look, calm(p));
  const world = frame(a, lift, rig), firm = (1 - posing) * (1 - (p.air || 0)) * (1 - (p.ride || 0)) * (1 - (p.sit?.k || 0)) * (1 - hurt * 0.6); // firm: 발이 땅을 따라가는 정도
  if (posing) settle(world, posing);
  if (firm > 0.002) {
    const feet = p.feet || [0, 1].map((i) => { const s = i ? -1 : 1, { z, y, pitch, toe, down } = stepping(g, (t + i * 0.5) % 1), side = p.side || 0, x = NARROW(g) * s; return { x: Math.cos(side) * x + Math.sin(side) * z, z: Math.cos(side) * z - Math.sin(side) * x, y, pitch, toe, down, yaw: s * 0.1 * (1 - g.run) - side }; });
    let low = 0; // 딛은 발에 다리가 닿지 않으면 골반이 내려온다
    feet.forEach((f, i) => { if (!f.down) return; const [x, y, z] = spot(world[0], rig.pivot[i ? 10 : 7]), long = 0.8405 * 0.996, flat = Math.hypot(f.x - x, f.z - z); low = Math.max(low, y - f.y - Math.sqrt(Math.max(0.2, long * long - flat * flat))); });
    if (low > 0) for (const m of world) m[7] -= Math.min(low, 0.16) * firm;
    feet.forEach((f, i) => tread(world, i ? 10 : 7, f, firm, rig));
  }
  p.sit?.feet.forEach((f, i) => tread(world, i ? 10 : 7, f, p.sit.k, rig));
  if (cower > 0.02) for (const [upper, s] of [[3, 1], [5, -1]]) reach(world, upper, { at: spot(world[2], [0.1 * s, 1.73, 0.02]), want: cower, pole: [0.8, -0.5, 0.7] }, rig);
  if (fear > 0.02) for (const [upper, s] of [[3, 1], [5, -1]]) reach(world, upper, { at: spot(world[1], [0.3 * s, 1.76, 0.13]), want: fear, pole: [1, -0.4, 0.05] }, rig);
  const flat = p.look ? ease(0.6, 1, fall) * (1 - ease(0, 0.3, rise)) : 0; // 쓰러진 사람의 두 손은 땅에 놓인다
  if (flat) for (const [upper, s] of [[3, 1], [5, -1]]) { const [x, , z] = spot(world[upper + 1], [rig.wrist[0] * s, rig.wrist[1], rig.wrist[2]]); reach(world, upper, { at: [x, 0.05, z], want: flat, pole: [1, 0, 0] }, rig); }
  if (p.look) grasp(world, p, rig);
  p.hands?.forEach((hand, i) => { if (hand) reach(world, 3 + i * 2, hand, rig); });
  return world;
}

// ── 시민을 그리는 셰이더 ────────────────────────────────────
// 사람 하나가 그림의 한 줄이다: 뼈 열일곱 개(열다섯에 두 손에 든 것), 그다음 칸들은 [나이, 살집, 얼굴 폭, 얼굴 길이], [표정, 키, 주사위], 색 열 가지

const HELD = 2, ROW = (BONES + HELD) * 3, HUES = 10, WIDE = ROW + 2 + HUES;
const v3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(", ")})`, own = (row) => `vec4 own(int k) { return texelFetch(uBones, ivec2(${ROW} + k, ${row}), 0); }`;

const VERTEX_HEAD = /* glsl */ `
attribute vec4 aJoint, aWeight, aTag, aLuck;
uniform highp sampler2D uBones;
varying vec3 vRest, vWay; varying float vShine; flat varying int vPart, vRow;
${own("int(aLuck.w + .5)")}
mat4x3 boneAt(float b) { int o = int(b + .5) * 3, r = int(aLuck.w + .5); vec4 r0 = texelFetch(uBones, ivec2(o, r), 0), r1 = texelFetch(uBones, ivec2(o + 1, r), 0), r2 = texelFetch(uBones, ivec2(o + 2, r), 0); return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w); }
mat4x3 skinAt() { mat4x3 m = boneAt(aJoint.x) * aWeight.x; if (aWeight.y > .001) m += boneAt(aJoint.y) * aWeight.y; if (aWeight.z > .001) m += boneAt(aJoint.z) * aWeight.z; if (aWeight.w > .001) m += boneAt(aJoint.w) * aWeight.w; return m; }
vec3 thicken(vec3 p, vec3 a, vec3 b, float k) { vec3 d = b - a; vec3 c = a + d * clamp(dot(p - a, d) / dot(d, d), 0., 1.); return c + (p - c) * k; }
// 살집과 얼굴 생김새를 기본 자세에서 바꾼다. 옷과 머리카락과 모자도 같이 따라간다
vec3 shaped(vec3 p) {
  if (aJoint.x > 14.5) return p;
  vec4 s = own(0), life = own(1);
  float trunk = 0., head = 0., arm = 0., leg = 0., fat = s.y, side = p.x < 0. ? -1. : 1.;
  for (int i = 0; i < 4; i++) { float j = aJoint[i], w = aWeight[i]; if (j < 1.5) trunk += w; else if (j < 2.5) head += w; else if (j < 6.5) arm += w; else leg += w; }
  vec3 q = p, out_ = p;
  float k = smoothstep(.76, .95, p.y) * smoothstep(1.47, 1.28, p.y), belly = exp(-pow((p.y - 1.07) / .135, 2.));
  q.x *= 1. + fat * (.13 * k + .08 * belly);
  q.z = q.z * (1. + fat * .13 * k) + max(fat, 0.) * .085 * belly * smoothstep(-.04, .12, p.z);
  out_ += (q - p) * trunk;
  if (leg > 0.) { float up = smoothstep(.1, .6, p.y) * fat * .2, ax = side * .095; out_ += (vec3(ax * (1. + .1 * fat) + (p.x - ax) * (1. + up), p.y, p.z * (1. + up)) - p) * leg; }
  if (arm > 0.) {
    float f = own(${2 + 5}).w; vec3 S = mix(${v3([...RIG.m.shoulder])}, ${v3([...RIG.f.shoulder])}, f), E = mix(${v3([...RIG.m.elbow])}, ${v3([...RIG.f.elbow])}, f), W = mix(${v3([...RIG.m.wrist])}, ${v3([...RIG.f.wrist])}, f), r = vec3(p.x * side, p.yz);
    float grow = 1. + fat * .24 * smoothstep(W.y - .01, W.y + .05, r.y);
    r = r.y > E.y ? thicken(r, S, E, grow) : thicken(r, E, W, grow);
    out_ += (vec3((r.x + .022 * fat) * side, r.yz) - p) * arm;
  }
  if (head > 0.) {
    float big = 1. + (1. - life.y) * .55;
    q = vec3(p.x * (1. + .04 * s.z + max(fat, 0.) * .09 * smoothstep(1.68, 1.55, p.y)), 1.49 + (p.y - 1.49) * (1. + .025 * s.w), p.z * (1. + .015 * s.z));
    out_ += (vec3(0., 1.49, 0.) + (q - vec3(0., 1.49, 0.)) * big - p) * head;
  }
  return out_;
}
mat4x3 skin;`;
const MOVE = /* glsl */ `
vec3 rest_ = position * ${(32767 / 16000).toFixed(6)};
transformed = skin * vec4(shaped(rest_), 1.); vRest = rest_; vWay = normal; vShine = aTag.y; vPart = int(aTag.x * 255. + .5) + (aJoint.x > 14.5 ? 20 : 0); vRow = int(aLuck.w + .5);`;

const HEAD = ({ eyes, face: [span, low, high] }) => /* glsl */ `
uniform highp sampler2D uBones; uniform sampler2D uFace;
varying vec3 vRest, vWay; varying float vShine; flat varying int vPart, vRow;
${own("vRow")}
float hairy = 0., gloss = 0., flesh = 0., still = 0.;
float seam(float d, float w, float px) { return clamp((w - abs(d)) / px + .5, 0., 1.) * min(1., w * 2. / px); }
float box(vec2 q, vec2 h) { q = abs(q) - h; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
vec3 faceAt(vec3 p, float px, vec4 shape_, float woman, float made, float cry) { // 살빛에 곱할 얼굴의 색. 주름과 벌린 입도 여기서 그린다
  float a = abs(p.x), age = shape_.x;
  vec2 q = vec2(atan(p.x, p.z + .02) / ${(span * 2).toFixed(4)} + .5, (${high.toFixed(4)} - p.y) / ${(high - low).toFixed(4)});
  vec3 f = textureLod(uFace, vec2((clamp(q.x, .004, .996) + woman) * .5, clamp(q.y, 0., 1.)), clamp(log2(px * 1600.), 0., 5.)).rgb * 1.9922;
  f *= f;
  f = mix(f, vec3(1.), .85 * smoothstep(1.685, 1.71, p.y)); // 머리카락 밑의 두피도 살빛이다
  f = mix(f, vec3(dot(f, vec3(.33))), .35);
  float chin = smoothstep(1.6, 1.575, p.y) * (1. - smoothstep(.0, .012, max(a - .026, abs(p.y - 1.567) - .009)));
  f = mix(f, vec3(1., .97, .95), (1. - made) * (woman > .5 ? .55 : .6 * smoothstep(1.6, 1.57, p.y) * (1. - chin))); // 화장이 옅은 얼굴, 말끔히 민 턱
  if (woman > .5) { vec2 m = vec2(a, p.y - 1.5625) / vec2(.024, .0085); f = mix(f, vec3(.72, .3, .3), .55 * made * smoothstep(1.1, .7, length(m))); }
  if (age > .25) {
    float old = smoothstep(.25, 1., age), ey = woman > .5 ? 1.6375 : 1.646, d;
    d = a - .0175 - (1.6 - p.y) * .52; f *= 1. - .34 * old * exp(-d * d / 5e-6) * smoothstep(1.605, 1.597, p.y) * smoothstep(1.562, 1.572, p.y); // 팔자 주름
    d = p.y - (ey - .0165 + 14. * (a - .031) * (a - .031)); f *= 1. - .3 * old * exp(-d * d / 4e-6) * smoothstep(.019, .012, abs(a - .031)); // 눈 밑
    d = abs(fract((p.y + .6 * a * a) * 105.) - .5) - .5; f *= 1. - .3 * old * exp(-d * d / .006) * smoothstep(.052, .036, a) * smoothstep(1.673, 1.679, p.y) * smoothstep(1.712, 1.703, p.y); // 이마
    f *= 1. - .22 * old * smoothstep(.5, .1, abs(fract(atan(p.y - ey, a - .05) * 2.4) - .5)) * smoothstep(.05, .054, a) * smoothstep(.068, .06, a) * smoothstep(.012, .006, abs(p.y - ey)); // 눈가
    f = mix(f, f * vec3(1.03, .93, .88), old * .5 * smoothstep(.45, .62, texture2D(uNoise, p.xy * 6.).g));
  }
  if (cry > .02) { vec2 o = vec2(a, p.y - 1.561 + .003 * cry) / vec2(.0155, .0135 * cry); float gape = smoothstep(1.08, .92, length(o)); f = mix(f, mix(vec3(.06, .015, .012), vec3(.95, .92, .88), smoothstep(.4, .5, o.y) * smoothstep(.95, .8, abs(o.x))), gape); }
  return f;
}
vec3 eyeAt(vec3 p, vec3 skin_, float woman, float cry, float luck) {
  vec2 mid = woman > .5 ? vec2(${eyes.f[0][0].toFixed(4)}, ${eyes.f[0][1].toFixed(4)}) : vec2(${eyes.m[0][0].toFixed(4)}, ${eyes.m[0][1].toFixed(4)}), e = vec2(abs(p.x) - mid.x, p.y - mid.y) / .06, o = e;
  e.x -= (p.x < 0. ? -1. : 1.) * .03 * sin(uTime * .6 + luck * 50.);
  float r = length(e), beat = fract(uTime * .21 + luck * 7.3), wink = max(smoothstep(0., .01, beat) * smoothstep(.036, .02, beat), smoothstep(-.2, -.8, cry));
  vec3 c = mix(vec3(.72, .70, .68), vec3(.46, .41, .40), smoothstep(.1, .24, r));
  c = mix(c, mix(vec3(.10, .045, .02), vec3(.03, .014, .008), smoothstep(-.09, .08, e.y)), smoothstep(.112, .104, r));
  c = mix(c, vec3(.01, .007, .006), max(smoothstep(.05, .044, r), smoothstep(.09, .1, r) * smoothstep(.116, .108, r)));
  c = mix(c, vec3(1.2), smoothstep(.024, .018, length(e - vec2(.035, .042))));
  c *= mix(.5, 1., smoothstep(.12, .05, o.y));
  float shut = smoothstep(-.006, .006, o.y - mix(.17, -.13, wink) + .9 * o.x * o.x);
  still = 1. - shut; flesh = shut;
  return mix(c, skin_ * vec3(.72, .6, .56), shut);
}
vec3 bloom(vec2 g, vec3 c, vec3 e) { // 잔꽃
  vec2 i = floor(g); vec3 h = vec3(hash(i), hash(i + 7.3), hash(i + 19.1)); vec2 q = fract(g) - .5 - (h.xy - .5) * .45; float t = atan(q.y, q.x) + h.z * 6., r = length(q);
  c = mix(c, h.z > .5 ? e : mix(e, c, .45), smoothstep(.03, -.03, r - (.2 + .1 * h.x) * (.6 + .4 * sqrt(abs(cos(t * 2.5))))));
  return mix(c, vec3(.75, .55, .15), smoothstep(.07, .04, r));
}
// 옷감. w는 tour-look.js의 CLOTH, arm은 소매(0보다 크면)와 몸통을 가르는 값, t는 팔을 따라 잰 자리
vec3 cloth(int w, vec3 p, vec3 c, vec3 e, float px, float arm, float t) {
  float a = abs(p.x), u = abs(vWay.x) > abs(vWay.z) ? p.z + .31 : p.x, front = step(.0, p.z) * step(arm, 0.), dark = 0., top = step(.8, p.y); vec3 ink = c * .42;
  c *= .93 + .14 * texture2D(uNoise, vec2(p.x + p.z * .8, p.y) * 2.3).g; // u: 옷감의 결. 앞뒤와 옆에서 따로 잰다
  if (w == ${CLOTH.zip} || w == ${CLOTH.blocks} || w == ${CLOTH.padded} || w == ${CLOTH.safety} || w == ${CLOTH.cargo} && p.y > .95) dark = max(dark, front * seam(a - .0055, .0016, px));
  if (w == ${CLOTH.zip}) { dark = max(dark, .7 * front * seam(box(vec2(a - .1, p.y - 1.04 - (a - .1) * .9), vec2(.0, .045)), .0022, px)); dark = max(dark, .5 * top * seam(p.y - (arm > 0. ? -9. : .945), .0014, px)); }
  if (w == ${CLOTH.suit} || w == ${CLOTH.coat}) {
    float low = w == ${CLOTH.suit} ? 1.12 : 1.2, y = p.y - low, edge = .012 + y * .34 - .7 * y * y * step(.12, y);
    float lapel = front * step(0., y) * step(p.y, 1.47);
    c = mix(c, c * 1.18, lapel * smoothstep(px, -px, a - edge)); dark = max(dark, lapel * seam(a - edge, .0018, px));
    dark = max(dark, lapel * step(a, edge) * step(edge - .032, a) * seam(p.y - 1.385 + (a - edge) * .5, .0017, px));
    if (p.x > 0.) dark = max(dark, .8 * front * seam(p.y - 1.275 - (p.x - .09) * .12, .0022, px) * step(abs(p.x - .092), .026));
    dark = max(dark, .8 * front * seam(p.y - .985 + (a - .1) * .15, .0022, px) * step(abs(a - .1), .038));
    vec2 b = w == ${CLOTH.suit} ? vec2(p.x - .012, p.y - (p.y > 1.035 ? 1.085 : .985)) : vec2(a - .042, mod(p.y - .72, .12) - .06); if (w == ${CLOTH.suit} || p.y < 1.2 && p.y > .84) c = mix(c, vec3(.03, .025, .02), front * smoothstep(px, -px, length(b) - .0075));
    if (w == ${CLOTH.coat}) { float belt = seam(p.y - 1.075, .02, px) * step(arm, 0.); c = mix(c, c * .78, belt); dark = max(dark, .7 * step(arm, 0.) * max(seam(p.y - 1.095, .0012, px), seam(p.y - 1.055, .0012, px))); }
  } else if (w == ${CLOTH.padded}) { float q = arm > .03 ? t * 3.1 : (p.y - .03) / .075; dark = max(dark, .62 * smoothstep(.13, .0, abs(fract(q + .5) - .5))); }
  else if (w == ${CLOTH.check}) { vec2 g = vec2(u, p.y) / .062; float x = band(g.x, .0, .42, px / .062), y = band(g.y, .0, .42, px / .062); c = mix(c, e, .38 * x + .38 * y); c = mix(c, vec3(.75), .3 * max(band(g.x + .3, 0., .06, px / .062), band(g.y + .3, 0., .06, px / .062))); }
  else if (w == ${CLOTH.stripe}) c = mix(c, e, band((arm > 0. ? t * .24 : p.y) / .052, 0., .36, px / .052));
  else if (w == ${CLOTH.pin}) c = mix(c, c * .55 + .02, .5 * band(u / .017, 0., .22, px / .017));
  else if (w == ${CLOTH.flower}) c = mix(bloom(vec2(u, p.y) / .047 + 3., c, e), mix(c, e, .2), smoothstep(.008, .02, px));
  else if (w == ${CLOTH.knit}) { c *= 1. - .3 * smoothstep(.004, .0012, px) * pow(abs(sin(u * 330.)), 2.) ; if (p.y < .965 && arm < 0.) c *= .82 + .18 * step(.5, fract(u * 80.)); if (arm < 0.) c *= 1. - .16 * smoothstep(.0035, .001, abs(fract(u * 14.) - .5) / 14.); }
  else if (w == ${CLOTH.apron}) { // 앞치마: 가슴받이와 목끈, 허리끈, 무릎까지 오는 앞자락
    float bib = max(abs(p.x) - .098 - .05 * smoothstep(1.28, 1.02, p.y), max(p.y - 1.33, .9 - p.y)), lap_ = max(p.y - 1.045, max(.52 - p.y, -.012 - p.z)), strap = abs(a - .098 + max(0., p.y - 1.33) * .42) - .011;
    float on = max(front * smoothstep(px, -px, bib), step(arm, 0.) * smoothstep(px, -px, lap_)); on = max(on, step(arm, 0.) * step(1.32, p.y) * step(p.y, 1.47) * smoothstep(px, -px, strap)); on = max(on, step(arm, 0.) * seam(p.y - 1.04, .011, px));
    vec3 f = e * (.92 + .16 * texture2D(uNoise, vec2(u, p.y) * 3.1).g); f *= 1. - .3 * step(0., p.z) * max(seam(p.y - 1.04, .0125, px), seam(box(vec2(a - .06, p.y - .86), vec2(.05, .055)), .0014, px)); c = mix(c, f, on); dark = max(dark, .4 * front * seam(bib, .0016, px));
  }
  else if (w == ${CLOTH.safety}) {
    if (top > .5) c = mix(c, e * vec3(.98, 1., .9), step(1.27, p.y) * step(arm, 0.) * step(dot(c, vec3(.33)), .2));
    float s_ = max(max(seam(p.y - (top > .5 ? 1.03 : .36), .021, px), top * seam(p.y - 1.19, .021, px)) * step(arm, 0.), max(top * seam(a - .1, .017, px) * step(1.19, p.y) * step(arm, 0.), step(0., arm) * seam(t - 1.25, .085, px * 4.)));
    c = mix(c, vec3(.62, .65, .67), s_); if (s_ > .5) gloss = 2.;
  } else if (w == ${CLOTH.button} || w == ${CLOTH.uniform}) {
    dark = max(dark, .5 * front * seam(p.x - .016, .0011, px)); c = mix(c, vec3(.8), front * smoothstep(px, -px, length(vec2(p.x, mod(p.y, .078) - .039)) - .0052));
    dark = max(dark, .55 * front * seam(box(vec2(a - .078, p.y - 1.262), vec2(.034, .04)), .0012, px)); dark = max(dark, .5 * front * seam(p.y - 1.285, .0012, px) * step(abs(a - .078), .034));
    if (w == ${CLOTH.uniform}) { c = mix(c, vec3(.03, .04, .08), step(1.39, p.y) * step(abs(a - .135), .042)); c = mix(c, e, step(1.39, p.y) * max(seam(a - .15, .003, px), seam(a - .162, .003, px))); vec2 b = vec2(p.x - .078, p.y - 1.325); c = mix(c, e, front * smoothstep(px, -px, length(b * vec2(1., .8)) - .0165)); if (p.x < 0.) c = mix(c, vec3(.7), front * smoothstep(px, -px, box(vec2(p.x + .078, p.y - 1.318), vec2(.026, .006)))); }
  } else if (w == ${CLOTH.blocks}) {
    float yoke = p.y - 1.29 - (p.z > 0. ? a * .25 : -a * .1); c = mix(c, e, smoothstep(-px, px, arm > .02 ? (t < .95 ? 1. : -1.) * .01 : yoke)); dark = max(dark, .6 * seam(yoke, .0014, px) * step(arm, .02));
    c = mix(c, vec3(.85), front * smoothstep(px, -px, box(vec2(p.x - .085, p.y - 1.245), vec2(.018, .005))));
  } else if (w == ${CLOTH.camo}) { vec3 n = texture2D(uNoise, vec2(u, p.y) * 1.7).rgb; c = mix(mix(c, e, step(.52, n.r)), ink, step(.6, n.g)); }
  else if (w == ${CLOTH.mark}) { vec2 q = vec2(p.x, p.y - 1.255); float on = 0., i = floor(q.x / .03); on = step(abs(q.x), .09) * step(abs(q.y), .02) * step(.18, fract(q.x / .03)) * step(hash(vec2(i, 4.)) * .6, .5 + .5 * sin(q.y * 190. + i * 2.)); c = mix(c, e, front * max(on, .9 * step(abs(q.x), .06) * seam(q.y + .032, .003, px))); }
  else if (w == ${CLOTH.denim}) {
    c *= .86 + .28 * texture2D(uNoise, vec2(u * 3., p.y * 14.)).a; c = mix(c, c * 1.55 + .015, .45 * step(0., p.z) * smoothstep(.09, .0, abs(a - .095)) * smoothstep(.28, .0, abs(p.y - .66)));
    c = mix(c, vec3(.42, .24, .09), .55 * step(.1, a) * seam(p.z, .0012, px)); dark = max(dark, .7 * seam(p.y - .97, .0014, px)); dark = max(dark, .7 * front * seam(a - .06 - (.97 - p.y) * .9, .0016, px) * step(.89, p.y)); if (p.z < 0.) dark = max(dark, .6 * seam(box(vec2(a - .075, p.y - .87), vec2(.038, .045)), .0014, px));
  } else if (w == ${CLOTH.side}) { float s_ = top > .5 ? step(.0, arm) * seam(p.z, .008, px) : step(.1, a) * seam(p.z, .008, px); c = mix(c, e, s_); if (top > .5) c = mix(c, e, front * smoothstep(px, -px, abs(box(vec2(p.x - .08, p.y - 1.29), vec2(.004, .012)) - .003) - .002)); }
  else if (w == ${CLOTH.cargo}) {
    if (p.y > .95) { for (int i = 0; i < 2; i++) { vec2 q = vec2(a - .085, p.y - (i > 0 ? 1.27 : 1.06)), h = i > 0 ? vec2(.036, .042) : vec2(.045, .055); dark = max(dark, .75 * front * max(seam(box(q, h), .0016, px), seam(q.y - h.y * .45, .0016, px) * step(abs(q.x), h.x))); } c = mix(c, vec3(.62, .65, .67), step(p.z, 0.) * seam(p.y - 1.2, .012, px)); }
    else { vec2 q = vec2(p.z - .005, p.y - .62); dark = max(dark, .75 * step(.11, a) * max(seam(box(q, vec2(.05, .075)), .0016, px), seam(q.y - .035, .0016, px) * step(abs(q.x), .05))); }
  } else if (top < .5 || p.y < 1.) dark = max(dark, .28 * step(p.y, .9) * step(0., p.z) * seam(a - .1, .0014, px)); // 다린 줄
  return mix(c, ink, dark);
}`;

const COLOR = /* glsl */ `
int part = vPart;
vec4 shape_ = own(0), life = own(1), skin_ = own(7); vec3 p = vRest, c;
float a = abs(p.x), px = length(fwidth(p)) * .6, woman = skin_.w, cry = life.x;
float arm = a - mix(.17, .15, woman) - .5 * max(0., 1.315 - p.y), t = p.y > 1.172 ? (a - mix(.17, .15, woman) + (1.405 - p.y) * 2.) / .575 : 1. + (1.172 - p.y) / .187;
if ((part == 0 || part == 3) && own(10).w >= 0. && p.y > (part == 3 && p.z > .05 ? 1.69 : 1.716) + .1 * max(0., -p.z)) discard; // 모자에 가려진 머리
if (part == 0) {
  c = skin_.rgb; flesh = 1.; gloss = 1.;
  if (p.y > 1.45) c *= faceAt(p, px, shape_, woman, own(6).w, cry); else c *= vec3(1., .97, .95) * mix(1., .9, smoothstep(1.02, .9, p.y) * step(.25, a));
} else if (part == 1) c = eyeAt(p, skin_.rgb, woman, cry, life.z);
else if (part == 2) { c = mix(mix(own(6).rgb, vec3(.03, .02, .016), .4), skin_.rgb, woman > .5 ? .25 : .16); still = .6; }
else if (part == 3) {
  vec4 h = own(6); float turn = atan(p.x, p.z + .012), strand = texture2D(uNoise, vec2(turn * 2.2, p.y * .7)).r * .55 + texture2D(uNoise, vec2(turn * 5., p.y * .55)).a * .45;
  c = h.rgb * (.5 + 1. * strand); hairy = 1.;
} else if (part == 4) c = cloth(int(own(2).w + .5), p, own(2).rgb, own(11).rgb, px, arm, t);
else if (part == 5) c = cloth(int(own(3).w + .5), p, own(3).rgb, own(11).rgb, px, arm, t);
else if (part == 6) c = cloth(int(own(4).w + .5), p, own(4).rgb, own(11).rgb, px, -1., 0.);
else if (part == 7) {
  vec4 s = own(5); c = s.rgb;
  if (s.w > 1.) { float sole = .034 + .008 * smoothstep(.1, .17, p.z); c = mix(c, vec3(.78, .76, .72), smoothstep(px, -px, p.y - sole)); c *= 1. - .5 * seam(p.y - sole, .0012, px); if (p.y > .07 && p.z > .0 && p.z < .085 && abs(a - .103) < .022) c = mix(c, vec3(.8), smoothstep(.36, .24, abs(fract((p.z - p.y * .7) * 52.) - .5))); if (p.z < .05 && p.z > -.03) c = mix(c, own(11).rgb, .8 * seam(p.y - .07 + (p.z - .01) * .5, .004, px) * step(.1, abs(a - .1) * 3.)); }
  else { c *= p.y < .018 ? .35 : 1.; gloss = 1.25; }
} else if (part == 8 || part == 14) { c = own(8).rgb * (part == 14 ? .7 : 1.); if (part == 8) { c *= 1. - .5 * max(seam(p.y - 1.3, .0016, px), seam(box(vec2(p.x, p.y - 1.14), vec2(.1, .07)), .0016, px) * step(p.z, -.2)); c = mix(c, vec3(.75), smoothstep(px, -px, box(vec2(p.x, p.y - 1.175), vec2(.016, .005))) * step(p.z, -.2)); } }
else if (part == 9) { vec4 h = own(9); c = h.rgb; if (h.w > .45) c = mix(c, c * .4 + .12, band((p.x + p.y) / .03, 0., .3, px / .03)); }
else if (part == 10) {
  vec4 h = own(10); c = h.rgb * (.93 + .14 * texture2D(uNoise, p.xy * 3.).g);
  if (int(own(3).w + .5) == ${CLOTH.uniform} || int(own(2).w + .5) == ${CLOTH.uniform}) { c = mix(c, c * .35, step(p.y, 1.715)); if (p.z > .05) c = mix(c, own(11).rgb, smoothstep(px, -px, length(vec2(p.x, (p.y - 1.727) * .85)) - .015)); }
  else if (p.z > .04) c = mix(c, vec3(.8), .85 * step(.4, h.w) * smoothstep(px, -px, box(vec2(p.x, p.y - 1.722), vec2(.02, .008))));
  gloss = int(own(2).w + .5) == ${CLOTH.safety} ? 2. : 0.;
} else if (part == 11) { c = vec3(.018, .017, .018); gloss = 2.; }
else if (part == 25) { c = p.y > -.075 ? mix(vec3(.07, .03, .015), vec3(.55, .5, .46), smoothstep(.045, .052, p.y)) : own(8).w < .5 ? vec3(.68, .70, .72) : vec3(.12, .13, .15); gloss = 2.; }
else if (part == 28) { c = own(8).rgb; if (own(8).w > .5) c *= 1. - .45 * seam(p.y + .16, .002, px); gloss = 1.3; }
else if (part == 32) { c = p.z > .012 && p.y < .12 ? vec3(.02) : vec3(.05, .05, .055); gloss = 2.; }
else c = vec3(.05);
if (!gl_FrontFacing && part > 3 && part < 20) c *= .3;
diffuseColor.rgb = c;`;

// 만화처럼 끊어지는 명암: 햇빛을 두 단으로 나누고, 그늘은 살은 붉게 옷은 푸르게 물들인다. 옴폭한 곳(vShine)은 먼저 그늘지고, 남이 드리운 그림자(shade)는 그대로 받는다
// 셰이더에 flesh(살), hairy(머리카락), gloss(윤기), still(눈처럼 그늘지지 않는 곳)이 있어야 한다. tone은 머릿결의 밝고 어두움
export const cel = (tone) => /* glsl */ `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), half_ = normalize(v + uSun);
  float facing = dot(n, uSun), whole = max(dot(uSunColor, vec3(.333)), 1e-3), deep = (1. - smoothstep(.25, .75, vShine)) * .5 * (1. - still);
  float shade = facing > .03 ? clamp(dot(sunHit, vec3(.333)) / (whole * max(facing, .03)), 0., 1.) : 0.;
  shade = smoothstep(.25, .75, shade);
  float bias = facing - deep, lit = smoothstep(.08, .08 + mix(.05, .035, flesh), bias) * shade, full = smoothstep(.6, .66, bias) * shade * (1. - flesh);
  if (still > .1) lit = max(lit, shade * .8);
  float edge = lit * (1. - lit) * 4.;
  vec3 sun = uSunColor * (lit * .7 + full * .12) * mix(vec3(1.), vec3(1.2, .86, .76), edge * flesh);
  outgoingLight += diffuseColor.rgb * RECIPROCAL_PI * (sun - sunHit);
  outgoingLight *= mix(mix(vec3(.95, .97, 1.05), vec3(1.1, .93, .9), flesh), vec3(1.), lit) * mix(.72, 1., smoothstep(.1, .55, vShine));
  outgoingLight *= mix(1.32, 1., max(shade * step(.03, facing), uNight)); // 그늘에서도 사람은 배경보다 밝게 선다
  float rim = smoothstep(.66, .74, 1. - max(dot(n, v), 0.)) * smoothstep(-.2, .3, facing) * (1. - still);
  outgoingLight += (diffuseColor.rgb * .9 + .02) * (uHorizon * .35 + uSunColor * .13 * shade) * rim; // 테두리에 걸리는 빛
  if (gloss > 1.) outgoingLight += uSunColor * shade * .16 * (gloss - 1.) * smoothstep(.88, .92, dot(n, half_));
  if (hairy > .5) { vec3 along = normalize(vec3(0., .55, 1.) - n * dot(n, vec3(0., .55, 1.))); float s = dot(along, half_); outgoingLight += (uSunColor * shade * .026 + uHorizon * .02) * vec3(1., .82, .68) * mix(.3, 1., smoothstep(-.05, .06, vRest.z)) * smoothstep(.945, .97, 1. - s * s + ${tone}); } }`; // 머리에 띠처럼 걸리는 윤기

// 움직이는 것의 그림자: 같은 몸을 해의 반대쪽 땅바닥에 납작하게 눕힌다. 건물 그늘 안에서는 저절로 사라진다. sloped이면 차처럼 기울어진 바닥 면에 눕힌다
export function flatShadow(name, uniforms = {}, head = "", move = "", sloped = false) {
  const flat = new ShadowMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: EqualStencilFunc, stencilRef: 0, stencilZPass: IncrementStencilOp, stencilFail: KeepStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const project = sloped
    ? `vec3 stood = (put * vec4(transformed, 1.)).xyz, sn = normalize(put[1].xyz);
        stood -= uSun * (dot(stood - put[3].xyz, sn) - .02) / max(dot(uSun, sn), .09);`
    : `vec3 stood = (put * vec4(transformed, 1.)).xyz; float foot = put[3].y + .02;
        stood -= uSun * (stood.y - foot) / max(uSun.y, .09);`;
  flat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform vec3 uSun;\n${head}`)
      .replace("#include <skinning_vertex>", `${move}
        mat4 put = modelMatrix;
        #ifdef USE_INSTANCING
          put = put * instanceMatrix;
        #endif
        ${project}`)
      .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix * vec4(stood, 1.); gl_Position = projectionMatrix * mvPosition;")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(stood, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight, uWet;")
      .replace("opacity * ( 1.0 - getShadowMask() )", ".5 * getShadowMask() * (1. - uNight) * (1. - .92 * smoothstep(0., .5, uWet))");
  };
  flat.customProgramCacheKey = () => name;
  return flat;
}

// 발밑에 늘 있는 옅은 그늘
export function blob(most) {
  const quad = new BufferGeometry();
  quad.setAttribute("position", new BufferAttribute(new Float32Array([-0.42, 0.03, 0.42, 0.42, 0.03, 0.42, 0.42, 0.03, -0.42, -0.42, 0.03, -0.42]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  return new InstancedMesh(quad, new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec2 vQ; void main() { vQ = position.xz / .42; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vQ; void main() { gl_FragColor = vec4(0., 0., 0., .42 * pow(max(0., 1. - length(vQ)), 1.4)); }`,
  }), most);
}

// ── 시민 ────────────────────────────────────────────────────

const NEAR = ["position", "normal", "aJoint", "aWeight", "aTag"], FLAT = 3, KEEP = 110; // 겉면마다 같이 쓰는 점들, 땅에 눕힌 몸의 단계, 간직해 두는 옷차림의 수

// 시민 여럿을 그린다. 점은 한 벌만 올려 두고, 옷차림(look.key)과 단계(가까울수록 촘촘하다)마다 쓸 삼각형만 모아 둔다
export class People {
  // data: fetchFolk()가 읽은 것. kin: 이미 올려 둔 몸을 같이 쓰면서 다르게 그릴 때(tour-shops.js). { people, uniforms, head, place, light }이고, 사람마다 세 칸(p.room)을 더 넘긴다
  constructor(most, data, kin = null) {
    const { mesh } = this.data = data, wide = this.wide = WIDE + (kin ? 3 : 0);
    this.most = most; this.kin = kin;
    this.values = new Float32Array(wide * most * 4);
    this.frames = []; // 방금 그린 사람들의 뼈
    this.bones = new DataTexture(this.values, wide, most, RGBAFormat, FloatType);
    this.bones.magFilter = this.bones.minFilter = NearestFilter;
    this.skin = kin ? kin.people.skin : soon(new CanvasTexture(data.picture));
    if (!kin) Object.assign(this.skin, { flipY: false, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    this.points = kin ? kin.people.points : Object.fromEntries([["position", "at", true], ["normal", "normal", true], ["aJoint", "joint", false], ["aWeight", "weight", true], ["aTag", "tag", true]].map(([name, key, norm]) => [name, new BufferAttribute(mesh[key], 4, norm)]));
    const uniforms = { uBones: { value: this.bones }, uFace: { value: this.skin }, ...kin?.uniforms };
    this.material = dress(new MeshLambertMaterial({ side: 2 }), kin ? "people-kin" : "people", { uniforms, vertexHead: VERTEX_HEAD + (kin?.vertex || ""), vertex: MOVE, placed: kin?.place || "", head: HEAD(data) + (kin?.head || ""), color: (kin?.color || "") + COLOR, light: kin ? kin.light : cel("(texture2D(uNoise, vec2(atan(vRest.x, vRest.z + .012) * 2.2, vRest.y * .7)).r - .5) * .12") });
    const move = this.material.onBeforeCompile;
    this.material.onBeforeCompile = (s) => { move(s); s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "skin = skinAt(); vec3 objectNormal = mat3(skin) * normal;"); }; // 방향도 뼈를 따라 돈다
    this.dark = flatShadow("people-shadow", uniforms, VERTEX_HEAD, `skin = skinAt(); ${MOVE}`);
    this.lumps = new Map();
    this.tick = 0;
    this.bodies = new Group();
    this.blob = blob(most);
    this.under = new Herd(this.blob.geometry, this.blob.material, most); // 발밑의 그늘
    this.under.mesh.renderOrder = 7;
    this.group = [this.bodies, this.under.mesh];
  }

  // 옷차림 look을 level 단계로 그리는 덩이
  lump(look, level) {
    const key = `${level} ${look.key}`;
    let l = this.lumps.get(key);
    if (!l) {
      const { parts, mesh } = this.data, ranges = look.parts.map((name) => [parts[name][0], parts[name][2][Math.min(level, 2)]]), index = new Uint16Array(ranges.reduce((n, [, [, count]]) => n + count, 0)), geometry = new BufferGeometry();
      let o = 0;
      for (const [first, [start, count]] of ranges) for (let i = 0; i < count; i++) index[o++] = mesh.index[start + i] + first;
      for (const name of NEAR) geometry.setAttribute(name, this.points[name]);
      geometry.setIndex(new BufferAttribute(index, 1));
      l = new Herd(geometry, level === FLAT ? this.dark : this.material, 6);
      if (level === FLAT) l.mesh.renderOrder = 8;
      if (this.kin) { l.mesh.renderOrder = this.kin.order; l.mesh.receiveShadow = false; }
      this.bodies.add(l.mesh);
      this.lumps.set(key, l);
    }
    l.used = this.tick;
    return l;
  }

  // 오래 보이지 않은 옷차림은 치운다. 점은 다른 옷차림이 같이 쓰므로 떼어 놓고 버린다
  tidy() {
    if (this.lumps.size <= KEEP) return;
    for (const [key, l] of [...this.lumps].sort((a, b) => a[1].used - b[1].used).slice(0, this.lumps.size - (KEEP >> 1))) {
      if (l.used === this.tick) break;
      for (const name of NEAR) l.mesh.geometry.deleteAttribute(name);
      l.mesh.geometry.dispose();
      l.mesh.dispose();
      this.bodies.remove(l.mesh);
      this.lumps.delete(key);
    }
  }

  // list: [[{x, y, h, turn, step, speed, still, look: dressed()가 고른 사람}와 posed()가 읽는 값들, 단계(0~2), 땅에 그림자를 눕히는지]]
  draw(list) {
    this.tick++;
    for (const l of this.lumps.values()) l.clear();
    this.under.clear();
    this.frames = list.slice(0, this.most).map(([p, level, shade], i) => {
      const { look } = p, rig = RIG[look.sex], world = posed(p, rig), row = i * this.wide * 4, at = [p.x, p.h, p.y, look.size, p.turn, 0, 0, 0, i];
      world.forEach((m, b) => this.values.set(m, row + b * 12));
      this.values.set(held(world, p, rig), row + BONES * 12);
      this.values.set([...look.shape, p.cry || 0, look.size, look.hues[39], look.hold === "cup" ? 1 : 0], row + ROW * 4);
      this.values.set(look.hues, row + (ROW + 2) * 4);
      if (this.kin) this.values.set(p.room, row + WIDE * 4);
      this.lump(look, level).add(...at);
      if (this.kin) return world;
      if (shade) this.lump(look, FLAT).add(...at);
      this.under.add(...at);
      return world;
    });
    for (const l of this.lumps.values()) l.done();
    this.under.done();
    this.bones.needsUpdate = true;
    this.tidy();
  }

  set shaded(on) { for (const [key, l] of this.lumps) if (key[0] === `${FLAT}`) l.mesh.visible &&= on; } // 해가 들지 않는 곳에서는 눕힌 그림자를 끈다

  textures() { return [this.bones, this.skin]; }
}

