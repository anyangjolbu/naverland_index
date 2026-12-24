// 3D 임장에서 내가 조종하는 사람: 어깨가 벌어진 근육질의 남자. 몸에 붙는 검은 반팔과 청바지, 짧게 친 머리.
// 행인(tour-body.js)과 같은 뼈와 셰이더를 쓰고, 모양과 색만 여기서 정한다. 내려받는 모델 파일이 없다.
import { BufferAttribute, BufferGeometry } from "./vendor/three.js?v=188c";
import { rigOf } from "./tour-body.js?v=20261225f";
import { brick, ease, melt, mix, mold, tube } from "./tour-mold.js?v=20261225f";
import { rgb } from "./tour-world.js?v=20261225f";

const SHOULDER = [0.21, 1.424, -0.006], ELBOW = [0.325, 1.194, -0.018], WRIST = [0.417, 1.004, 0.016];
const rig = rigOf(SHOULDER, ELBOW, WRIST);

const mirror = (f) => (x, y, z) => f(Math.abs(x), y, z);
const join = (k, ...fields) => (x, y, z) => { let d = fields[0](x, y, z); for (let i = 1; i < fields.length; i++) d = melt(d, fields[i](x, y, z), k); return d; };
const egg = (cx, cy, cz, rx, ry, rz, tilt = 0) => { // 기울 수 있는 달걀꼴 살덩이. tilt는 앞에서 본 기울기
  const c = Math.cos(tilt), s = Math.sin(tilt), r = Math.min(rx, ry, rz);
  return (x, y, z) => { const a = x - cx, b = y - cy, u = (a * c + b * s) / rx, v = (b * c - a * s) / ry, w = (z - cz) / rz, l = Math.hypot(u, v, w), m = Math.hypot(u / rx, v / ry, w / rz) || 1 / r; return (l * (l - 1)) / m; };
};
const dent = (d, hole, k) => -melt(-d, hole, k); // 파낸다

// ── 몸 ──────────────────────────────────────────────────────

const on = (a, b, t, push = [0, 0, 0]) => a.map((v, i) => v + (b[i] - v) * t + push[i]);
const limb = (a, b, t0, t1, r0, r1, push0, push1 = push0) => tube(...on(a, b, t0, push0), ...on(a, b, t1, push1), r0, r1);

const chest = join(0.06, tube(0, 1.2, -0.004, 0, 1.35, -0.012, 0.122, 0.134, 1.3, 0.9), tube(0, 1.0, 0, 0, 1.15, 0, 0.122, 0.123, 1.28, 0.93));
const MEAT = [ // 몸통에 붙는 근육: [모양, 번지는 폭]
  [mirror(egg(0.088, 1.352, 0.078, 0.104, 0.072, 0.046, 0.2)), 0.034], // 가슴
  [mirror(tube(0.158, 1.33, -0.04, 0.105, 1.13, -0.03, 0.06, 0.036)), 0.06], // 넓은등근
  [mirror(tube(0.03, 1.525, -0.028, 0.185, 1.442, -0.018, 0.038, 0.046)), 0.06], // 등세모근
  [mirror(egg(0.088, 1.36, -0.098, 0.075, 0.085, 0.04, -0.2)), 0.035], // 어깨뼈
  [mirror(tube(0.036, 1.24, -0.098, 0.034, 1.04, -0.088, 0.03, 0.028)), 0.03], // 척추 옆
];
const SIXPACK = [1.215, 1.155, 1.095].map((y) => mirror(egg(0.034, y, 0.098, 0.034, 0.029, 0.017)));
const delt = mirror(join(0.03, egg(0.214, 1.418, -0.008, 0.063, 0.064, 0.067), limb(SHOULDER, ELBOW, 0.05, 0.55, 0.06, 0.044, [0.012, 0.004, 0])));
const arm = mirror(join(0.022,
  limb(SHOULDER, ELBOW, 0, 1, 0.052, 0.041, [0, 0, 0]),
  limb(SHOULDER, ELBOW, 0.36, 0.78, 0.044, 0.037, [-0.002, 0, 0.029], [-0.002, 0, 0.022]), // 위팔두갈래근
  limb(SHOULDER, ELBOW, 0.25, 0.72, 0.045, 0.038, [0.008, 0.004, -0.028], [0.004, 0.002, -0.02]), // 위팔세갈래근
  limb(ELBOW, WRIST, 0, 1, 0.042, 0.0295, [0, 0, 0]),
  limb(ELBOW, WRIST, 0.1, 0.45, 0.037, 0.031, [0.012, 0.006, 0.012], [0.007, 0.003, 0.006]), // 아래팔 바깥쪽
  limb(ELBOW, WRIST, 0.12, 0.42, 0.034, 0.028, [-0.012, -0.006, 0.004], [-0.007, -0.003, 0.002])));
const U = ELBOW.map((v, i) => v - SHOULDER[i]), LONG = U[0] ** 2 + U[1] ** 2 + U[2] ** 2, along = (x, y, z) => ((Math.abs(x) - SHOULDER[0]) * U[0] + (y - SHOULDER[1]) * U[1] + (z - SHOULDER[2]) * U[2]) / LONG; // 어깨 0, 팔꿈치 1
const SLEEVE = 0.6;

function torso(x, y, z) {
  let d = chest(x, y, z);
  for (const [f, k] of MEAT) d = melt(d, f(x, y, z), k);
  for (const f of SIXPACK) d = melt(d, f(x, y, z), 0.012);
  return d;
}
const groove = tube(0, 1.42, 0.142, 0, 1.31, 0.146, 0.012, 0.014), spine = tube(0, 1.44, -0.152, 0, 1.06, -0.128, 0.014, 0.018);
function shirt(x, y, z) {
  let d = torso(x, y, z);
  d = dent(d, groove(x, y, z), 0.03); // 가슴골
  d = dent(d, spine(x, y, z), 0.045); // 등골
  d = melt(d, delt(x, y, z), 0.05) - 0.003;
  const t = along(x, y, z);
  if (t > -0.2) d = melt(d, Math.max(arm(x, y, z) - 0.0065, (t - SLEEVE) * 0.257), 0.012);
  return Math.max(d, 0.945 - y);
}
const bare = (x, y, z) => Math.max(arm(x, y, z), (SLEEVE - 0.08 - along(x, y, z)) * 0.257);
const hip = tube(0, 0.925, -0.002, 0, 0.99, 0, 0.124, 0.119, 1.24, 0.94), seat = mirror(egg(0.074, 0.925, -0.072, 0.082, 0.088, 0.07));
const thigh = mirror(join(0.03, tube(0.092, 0.9, 0, 0.097, 0.52, 0.006, 0.094, 0.068), tube(0.108, 0.8, 0.026, 0.104, 0.64, 0.024, 0.066, 0.052))), shin = mirror(join(0.03, tube(0.097, 0.52, 0.008, 0.1, 0.1, -0.018, 0.066, 0.064), tube(0.1, 0.41, -0.026, 0.1, 0.27, -0.028, 0.051, 0.043)));
const slack = (x, y, z) => 0.0028 * Math.sin(y * 74 + 5 * z + 9 * x) * (ease(0.62, 0.52, y) * ease(0.4, 0.5, y) + 1.5 * ease(0.27, 0.14, y)); // 오금과 발목에 잡히는 주름
const jeans = (x, y, z) => Math.max(melt(melt(hip(x, y, z), seat(x, y, z), 0.05), melt(thigh(x, y, z), shin(x, y, z), 0.03), 0.045) + slack(x, y, z), y - 0.992, 0.072 - y);
const belt = (x, y, z) => Math.max(hip(x, y, z) - 0.006, Math.abs(y - 0.972) - 0.018);
const boot = mirror((x, y, z) => Math.max(join(0.04, tube(0.1, 0.064, -0.052, 0.108, 0.052, 0.14, 0.054, 0.046, 1), tube(0.1, 0.12, -0.02, 0.101, 0.075, 0.03, 0.045, 0.048))(x, y, z), 0.004 - y));
const sole = mirror((x, y, z) => Math.max(tube(0.1, 0.02, -0.055, 0.109, 0.02, 0.145, 0.057, 0.051)(x, y, z), 0.002 - y, y - 0.03));

// 힘을 뺀 채 가볍게 말아 쥔 왼손. 아래팔의 끝에 붙는다
function hand() {
  const less = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], arrow = less(WRIST, ELBOW), l = Math.hypot(...arrow), u = arrow.map((v) => v / l), side = [0, 0, 1].map((v, i) => v - u[i] * u[2]), m = Math.hypot(...side), b = side.map((v) => v / m), c = cross(b, u); // 손끝 쪽, 엄지 쪽, 손등 쪽
  const at = (p, q, r) => WRIST.map((v, i) => v + u[i] * p + b[i] * q + c[i] * r), out = (x, y, z) => { const d = [x - WRIST[0], y - WRIST[1], z - WRIST[2]]; return [u, b, c].map((e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2]); };
  const line = (points, r) => join(0.004, ...points.slice(1).map((q, i) => tube(...at(...points[i]), ...at(...q), r * (1 - i * 0.06), r * (0.94 - i * 0.06))));
  const block = brick(0.05, 0, 0.002, 0.04, 0.041, 0.0155, 0.0145), palm = (x, y, z) => block(...out(x, y, z)), wrist = tube(...at(-0.03, 0, 0), ...at(0.03, 0, 0), 0.0295, 0.028), heel = tube(...at(0.02, 0.026, -0.012), ...at(0.05, 0.034, -0.014), 0.017, 0.014);
  const fingers = [0.031, 0.0105, -0.0105, -0.03].map((q, i) => { const s = [1, 1.07, 1, 0.82][i], w = i * 0.004; return line([[0.086 - w * 0.6, q, 0.004], [0.086 + 0.032 * s - w, q * 1.02, -0.012 - w], [0.086 + 0.035 * s - w * 1.3, q * 0.98, -0.039 - w], [0.086 + 0.014 * s - w, q * 0.94, -0.052 - w]], [0.0104, 0.0106, 0.01, 0.0088][i]); });
  const thumb = line([[0.024, 0.034, -0.008], [0.056, 0.052, -0.024], [0.084, 0.05, -0.036], [0.104, 0.043, -0.044]], 0.012), low = at(0.045, 0, -0.012).map((v) => v - 0.105), high = low.map((v) => v + 0.21);
  return [join(0.007, join(0.02, palm, wrist, heel), thumb, ...fingers), low, high];
}

// ── 머리 ────────────────────────────────────────────────────
// 눈, 눈썹, 입의 자리는 tour-face.js의 얼굴과 같다. 턱과 목이 굵고 광대와 눈두덩이 두드러진다

const SKULL = [0, 1.66, 0.008, 0, 1.64, 0.018, 0.0905, 0.0885, 0.85, 1.03], JAW = [0, 1.607, 0.028, 0, 1.586, 0.046, 0.0545, 0.048, 0.95, 0.98], NECK = [0, 1.43, -0.014, 0, 1.59, -0.006, 0.0655, 0.0565, 1, 1];
const [skull, jaw, neck] = [SKULL, JAW, NECK].map((t) => tube(...t));
const rough = (x, y, z) => melt(melt(skull(x, y, z), jaw(x, y, z), 0.045), neck(x, y, z), 0.022);
const FLESH = [
  [mirror(tube(0.0475, 1.597, 0.008, 0.043, 1.572, 0.032, 0.0195, 0.0165)), 0.02], // 턱의 모서리
  [mirror(tube(0.0425, 1.571, 0.034, 0.013, 1.551, 0.077, 0.013, 0.014)), 0.022], // 턱선
  [mirror(tube(0.009, 1.549, 0.079, 0.004, 1.552, 0.081, 0.0155, 0.0155)), 0.016], // 턱끝
  [mirror(tube(0.053, 1.635, 0.05, 0.041, 1.629, 0.065, 0.019, 0.0175)), 0.024], // 광대
  [mirror(tube(0.01, 1.677, 0.0985, 0.047, 1.677, 0.079, 0.011, 0.01)), 0.02], // 눈썹뼈
  [mirror(tube(0.056, 1.56, -0.012, 0.018, 1.45, 0.043, 0.015, 0.012)), 0.022], // 목빗근
  [tube(0, 1.517, 0.052, 0, 1.507, 0.052, 0.0075, 0.007), 0.02], // 울대뼈
  [mirror(tube(0.012, 1.588, 0.092, 0.018, 1.588, 0.088, 0.012, 0.011)), 0.02], // 입 둘레
];
const NOSE = [[tube(0, 1.665, 0.0995, 0, 1.6235, 0.1185, 0.0062, 0.0082), 0.014], [tube(0, 1.6185, 0.119, 0, 1.6165, 0.1185, 0.0097, 0.0097), 0.01], [mirror(tube(0.0092, 1.6125, 0.1085, 0.0102, 1.6135, 0.105, 0.0062, 0.0062)), 0.008], [tube(-0.0145, 1.5907, 0.1015, 0.0145, 1.5907, 0.1015, 0.0052, 0.0052), 0.009], [tube(-0.0105, 1.582, 0.1015, 0.0105, 1.582, 0.1015, 0.0062, 0.0062), 0.009]];
const socket = mirror(tube(0.027, 1.654, 0.117, 0.04, 1.653, 0.111, 0.0175, 0.0165)), hollow = mirror(tube(0.066, 1.605, 0.0935, 0.058, 1.587, 0.101, 0.022, 0.018)), eyeball = mirror(tube(0.0325, 1.6525, 0.0775, 0.0325, 1.6525, 0.0775, 0.0128, 0.0128)), ledge = tube(-0.012, 1.571, 0.1075, 0.012, 1.571, 0.1075, 0.0055, 0.0055);

function skin(x, y, z) {
  let d = rough(x, y, z);
  if (z < -0.05 || y < 1.43) return d;
  for (const [f, k] of FLESH) d = melt(d, f(x, y, z), k);
  if (z < 0.03) return d;
  d = dent(d, hollow(x, y, z), 0.026); // 볼은 살짝 꺼진다
  d = dent(d, socket(x, y, z), 0.014);
  d = melt(d, eyeball(x, y, z), 0.004);
  for (const [f, k] of NOSE) d = melt(d, f(x, y, z), k);
  return dent(d, ledge(x, y, z), 0.01);
}
// 머리카락의 두께: 옆과 뒤는 짧게 치고, 위는 앞으로 갈수록 도톰하게 쓸어 넘겼다. 얼굴 쪽은 0보다 작아 드러난다
function thick(x, y, z) {
  const a = Math.abs(x), bare = ease(0.052, 0.074, z + 0.35 * Math.max(0, 0.05 - a)) * ease(1.728, 1.706, y - 1.1 * x * x) + ease(0.024, 0.04, z) * ease(1.7, 1.68, y) + ease(1.6, 1.575, y);
  const top = ease(1.69, 1.752, y) * mix(1, ease(1.712, 1.752, y), ease(0.03, 0.07, z)), wave = Math.sin(x * 150 + 22 * Math.sin(z * 17 + 1) + z * 26) * 0.0017 + Math.sin(x * 73 - z * 95) * 0.0014;
  return 0.0018 + top * (0.016 + 0.017 * ease(-0.03, 0.075, z) + wave) - 0.014 * Math.min(1, bare);
}
const HEAD = (x, y, z) => { const s = skin(x, y, z); return y < 1.57 ? s : Math.min(s, rough(x, y, z) - thick(x, y, z)); };

const f = (v) => v.toFixed(5), glsl = ([ax, ay, az, bx, by, bz, ra, rb, wide, deep]) => `tube(p, vec3(${f(ax)}, ${f(ay)}, ${f(az)}), vec3(${f(bx)}, ${f(by)}, ${f(bz)}), ${f(ra)}, ${f(rb)}, vec2(${f(wide)}, ${f(deep)}))`;

// ── 떠내기 ──────────────────────────────────────────────────
// 부위: 0 살과 머리, 1 귀, 2 셔츠, 3 바지, 4 신발, 5 허리띠, 6 맨팔과 손

const bend = (z) => ease(0.075, 0.135, z);
function bones(kind, x, y, z) {
  const right = x < 0, a = Math.abs(x), upper = right ? 5 : 3, leg = right ? 10 : 7, t = along(x, y, z);
  if (kind < 2) return [1, 2, ease(1.47, 1.565, y + 0.25 * Math.max(0, z))];
  if (kind === 6) return t < 0.55 ? [1, upper, 1] : [upper, upper + 1, ease(0.83, 1.17, t)];
  if (kind === 2) { const own = y > 1.15 && a > 0.1 ? ease(-0.05, 0.035, torso(x, y, z) - Math.min(delt(x, y, z), arm(x, y, z))) * ease(-0.36, 0.3, t) : 0; return own > 0.001 ? [1, upper, own] : [0, 1, ease(1.0, 1.2, y)]; }
  if (kind === 5) return [0, 1, 0];
  if (kind === 4) return [leg + 2, right ? 14 : 13, bend(z)];
  return y > 0.72 ? [0, leg, ease(0.99, 0.82, y) * ease(0, 0.05, a)] : y > 0.25 ? [leg, leg + 1, ease(0.575, 0.445, y)] : [leg + 1, leg + 2, 0.6 * ease(0.13, 0.07, y)];
}

const made = new Map();
function carve(rough) { // rough면 그림자에 쓸 성긴 몸
  const s = rough ? 0.034 : 0.0118, at = [], normal = [], index = [], part = [], bone = [];
  const add = (mesh, kind, flip = false) => {
    const own = at.length / 3, n = mesh.at.length / 3, side = flip ? -1 : 1;
    for (let i = 0; i < mesh.index.length; i += 3) index.push(own + mesh.index[i], own + mesh.index[i + (flip ? 2 : 1)], own + mesh.index[i + (flip ? 1 : 2)]);
    for (let i = 0; i < n; i++) { const x = mesh.at[i * 3] * side, y = mesh.at[i * 3 + 1], z = mesh.at[i * 3 + 2]; at.push(x, y, z); normal.push(mesh.normal[i * 3] * side, mesh.normal[i * 3 + 1], mesh.normal[i * 3 + 2]); part.push(kind); bone.push(...bones(kind, x, y, z)); }
  };
  add(mold(shirt, [-0.42, 0.93, -0.19], [0.42, 1.56, 0.19], s), 2);
  add(mold(jeans, [-0.23, 0.05, -0.19], [0.23, 1.01, 0.16], s), 3);
  const left = (field, low, high, step, kind) => { const mesh = mold(field, low, high, step); add(mesh, kind); add(mesh, kind, true); }; // 왼쪽을 떠내 오른쪽으로 뒤집는다
  const [fist, low, high] = hand();
  left((x, y, z) => Math.min(boot(x, y, z), sole(x, y, z)), [0.02, -0.02, -0.13], [0.2, 0.2, 0.22], rough ? 0.03 : 0.0095, 4);
  left(bare, [0.2, 0.96, -0.1], [0.46, 1.34, 0.09], rough ? 0.024 : 0.0092, 6);
  left(fist, low, high, rough ? 0.018 : 0.0056, 6);
  add(mold(HEAD, [-0.12, 1.42, -0.14], [0.12, 1.8, 0.15], rough ? 0.024 : 0.0054), 0);
  if (!rough) {
    add(mold(belt, [-0.2, 0.93, -0.16], [0.2, 1.01, 0.16], 0.009), 5);
    const lobe = tube(0.083, 1.6525, -0.008, 0.08, 1.628, 0.001, 0.0168, 0.0108, 0.46), hole = tube(0.093, 1.648, -0.003, 0.0895, 1.636, 0.002, 0.0075, 0.006);
    left((x, y, z) => dent(lobe(x, y, z), hole(x, y, z), 0.006), [0.066, 1.604, -0.034], [0.102, 1.68, 0.022], 0.0055, 1);
  }
  const n = part.length;
  return { position: new Float32Array(at), normal: new Float32Array(normal), aPart: new Float32Array(part), aBone: new Float32Array(bone), aTrim: new Float32Array(n * 3), index };
}

function geometry(rough = false) {
  if (!made.has(rough)) made.set(rough, carve(rough));
  const { index, ...rest } = made.get(rough), g = new BufferGeometry();
  for (const name in rest) g.setAttribute(name, new BufferAttribute(rest[name], name === "aPart" ? 1 : 3));
  g.setIndex(index);
  return g;
}

// ── 색 ──────────────────────────────────────────────────────

const HEAD_CODE = /* glsl */ `
float heroHair(vec3 p, float px) { // 머리카락이면 1. 이마의 선과 구레나룻, 옆으로 갈수록 옅어지는 짧은 머리
  float wisp = (texture2D(uNoise, vec2(p.x * 22., p.y * 6. + p.z * 11.)).a - .5) * .008, w = px + .0012;
  float brow = 1.715 - 1.1 * p.x * p.x + wisp; // 이마의 선
  float side = mix(1.7, 1.628, smoothstep(.052, .03, p.z)) + wisp;       // 관자놀이에서 구레나룻으로
  float low = p.z > .012 ? mix(side, brow, smoothstep(.046, .066, p.z)) : mix(1.58 + wisp, 1.662, smoothstep(-.036, -.022, p.z) * smoothstep(.05, .07, abs(p.x)));
  return smoothstep(-w, w, p.y - low);
}
vec3 heroFace(vec3 p, vec3 c, vec3 lock, float cry, float px) {
  float x = abs(p.x), y = p.y, side = p.x < 0. ? -1. : 1.;
  float grain = texture2D(uNoise, p.xy * 31.).a, blot = texture2D(uNoise, p.xy * 5. + .3).g;
  c *= .95 + .1 * blot;
  c *= 1. - .3 * smoothstep(.024, .004, length((vec2(x, y) - vec2(.026, 1.6605)) * vec2(.8, 1.35)));  // 눈두덩 밑의 그늘
  c *= 1. - .6 * smoothstep(.0048, .0012, length((vec2(x, y) - vec2(.0068, 1.6062)) * vec2(1., 1.5)));  // 콧구멍
  c *= 1. - .22 * smoothstep(.01, .002, abs(y - 1.602)) * smoothstep(.017, .005, x);
  c = mix(c, c * vec3(1.05, .87, .83), .25 * smoothstep(.03, .0, length(vec2(x - .047, y - 1.622))));
  // 면도 자국: 턱과 코밑과 볼 아래
  float beard = smoothstep(1.607, 1.588, y + .55 * max(0., .045 - x) * step(.02, x)) * smoothstep(1.525, 1.55, y) * (1. - .75 * smoothstep(.022, .012, x) * smoothstep(.013, .007, abs(y - 1.5875)));
  beard = max(beard, smoothstep(.0225, .017, x) * smoothstep(.0065, .003, abs(y - 1.5995)) * .8) * step(-.02, p.z);
  c = mix(c, mix(c * vec3(.62, .62, .66), lock, .25), beard * (.34 + .34 * grain));
  // 눈썹: 짙고 곧다
  vec2 b = vec2(x - .0325, y - 1.6722 - .0035 * max(cry, 0.));
  float thick = .0041 * (1. - .72 * smoothstep(.0, .021, b.x)) * smoothstep(-.0225, -.0165, b.x);
  c = mix(c, lock * .55, .93 * line(b.y - b.x * .13 + max(0., b.x - .008) * .42, thick, px) * smoothstep(.0225, .018, abs(b.x)) * (.78 + .22 * grain));
  // 눈
  vec2 e = vec2(x - .0322, y - 1.6525);
  e.y -= e.x * .11;
  float beat = fract(uTime * .19), wink = max(smoothstep(0., .008, beat) * smoothstep(.03, .016, beat), smoothstep(-.2, -.8, cry));
  float bow = 1. - e.x * e.x / (.0152 * .0152), arch = sqrt(max(bow, 0.)), low = -.0036 * arch, top = mix((.0047 + .002 * max(cry, 0.)) * arch, low + .0004, wink);
  float seen = smoothstep(-px, px, min(top - e.y, e.y - low)) * step(0., bow);
  vec2 g = e - vec2(side * .0017 * sin(uTime * .6), .0008);
  float ring = length(g);
  vec3 ball = vec3(.7, .67, .64) * mix(.42, 1., smoothstep(0., .005, top - e.y));
  ball = mix(ball, mix(vec3(.01), vec3(.075, .038, .022), smoothstep(.0022, .0038, ring)), smoothstep(.006 + px, .006 - px, ring));
  ball += .8 * smoothstep(.0012, .0004, length(g - vec2(-.0016, .0017))) * step(px, .0012);
  c = mix(c, ball, seen);
  float lash = step(abs(e.x), .0165);
  c = mix(c, vec3(.025, .015, .012), lash * .95 * line(e.y - top - .0005, .0013, px));
  c = mix(c, c * .6, lash * .7 * line(e.y - low, .0005, px));
  c = mix(c, c * .55, lash * .6 * line(e.y - top - .0031, .0005, px));
  // 입: 붉은 기가 적고 꾹 다물었다
  float m = y - 1.5866, q = x / .0238, lip = max(0., 1. - q * q), upper = (.0040 - .0012 * smoothstep(.006, .0, x)) * lip, lower = -.0062 * max(0., 1. - q * q * 1.15);
  c = mix(c, ${rgb("#A5665A")}, .62 * smoothstep(-px, px, min(upper - m, m - lower)) * step(q, 1.));
  c = mix(c, vec3(.1, .03, .028), .9 * line(m + .0002 - x * x * 1.6 * (1. - 2. * max(cry, 0.)), .0008, px) * step(q, 1.04));
  if (cry > .02) { vec2 o = vec2(x, m + .0045 * cry) / vec2(.0135, .0112 * cry); c = mix(c, vec3(.05, .012, .01), smoothstep(1.08, .94, length(o))); }
  return c;
}`;

const COLOR = /* glsl */ `
int part = int(vPart + .5);
vec3 p = vRest, c;
if (vHide.z > .5 && (vArm < .5 || vHide.z > 1.5)) discard; // 1인칭에서는 두 팔만 보이거나(1), 그림자만 남는다(2)
float reachAt = dot(vec3(abs(p.x), p.yz) - vec3(${WRIST.map(f).join(", ")}), vec3(.435, -.898, .16)); // 손목에서 손끝 쪽으로
if (part == 6 && reachAt > .004 && (p.x > 0. ? vHide.x : vHide.y) > .5) discard; // 주먹이나 총을 쥔 손은 따로 그린다
float px = length(fwidth(p)) * .6, hairy = 0., gloss = 0.;
vec4 lay = texture2D(uNoise, p.xy * 2.1 + p.z * .7);
if (part < 2 || part == 6) {
  c = ${rgb("#C8987A")} * (.93 + .14 * lay.g);
  gloss = 1.;
  if (part == 6) {
    c = mix(c, c * vec3(1.04, .86, .8), smoothstep(.075, .1, reachAt) * .5); // 손마디
    c *= 1. - .1 * smoothstep(.4, .7, texture2D(uNoise, vec2(p.y * 1.4, p.z * 9. + p.x * 3.)).r);
  } else if (p.y > 1.41) {
    vec3 lock = ${rgb("#1D1816")};
    float strand = texture2D(uNoise, vec2(p.x * 6. + p.z * .8, p.y * 1.1 + p.z * .6)).r * .5 + texture2D(uNoise, vec2(p.x * 15., p.z * 1.7)).a * .5;
    if (part == 0 && p.z > .03 && p.y > 1.52 && px < .012) c = heroFace(p, c, lock, vHide.w, px);
    if (part == 0) {
      hairy = heroHair(p, px);
      float close = smoothstep(1.715, 1.65, p.y) * smoothstep(.06, .02, p.z); // 옆과 뒤는 살이 비친다
      c = mix(c, mix(lock * (.5 + 1.1 * strand), mix(lock, c, .16 + .34 * smoothstep(1.69, 1.6, p.y)), close), hairy);
      gloss *= 1. - hairy;
    } else c *= mix(1., .68, smoothstep(.089, .083, abs(p.x)) * smoothstep(.018, .004, length(p.yz - vec2(1.642, -.001))));
    c *= 1. - .35 * smoothstep(1.565, 1.535, p.y) * smoothstep(.0, .05, p.z) * smoothstep(1.47, 1.52, p.y); // 턱 밑의 그늘
  }
} else if (part == 2) {
  float neck = p.y > 1.4 ? .079 - length((p.xz - vec2(0., .004)) * vec2(.95, .94)) : -1.;
  if (p.z < .0) neck = min(neck, .077 - length(p.xz + vec2(0., .012))); // 목둘레
  float cuff = dot(vec3(abs(p.x), p.yz) - vec3(${SHOULDER.map(f).join(", ")}), vec3(${U.map((v) => f(v / LONG)).join(", ")}));
  c = ${rgb("#4B5057")} * (.9 + .2 * lay.b) * (.96 + .08 * texture2D(uNoise, p.xy * 23.).a);
  c *= 1. - .3 * smoothstep(.0016, .0, abs(neck + .016)) - .35 * smoothstep(.006, .0, abs(cuff - ${f(SLEEVE - 0.075)})) * step(.2, abs(p.x));
  if (neck > 0.) { c = ${rgb("#C8987A")} * (.93 + .14 * lay.g) * mix(.62, 1., smoothstep(0., .012, neck)); gloss = 1.; }
} else if (part == 3) {
  float worn = smoothstep(.09, .02, abs(abs(p.x) - .1)) * smoothstep(.0, .06, p.z) * smoothstep(.5, .72, p.y) * smoothstep(.93, .8, p.y);
  c = mix(${rgb("#39414F")}, ${rgb("#667083")}, .5 * worn + .1 * lay.b) * (.88 + .24 * texture2D(uNoise, vec2(p.x + p.z, p.y * .35) * 21.).a);
  c *= 1. - .4 * smoothstep(.003, .0, abs(p.z + .004)) * step(.12, abs(p.x)); // 옆선
  if (p.z < -.05 && p.y > .8) { vec2 k = vec2(abs(p.x) - .082, p.y - .895), h = abs(k) - vec2(.045, .05 - .25 * max(0., .02 - abs(k.x)) * step(k.y, 0.)); float edge = max(h.x, h.y); c *= 1. - .45 * smoothstep(.0025, .0, abs(edge)); } // 뒷주머니
  c *= mix(.7, 1., smoothstep(.0, .012, p.y - .078));
} else if (part == 5) { c = ${rgb("#3A2A20")}; if (p.z > .09 && abs(p.x) < .022) { c = ${rgb("#A9A59C")}; gloss = 2.; } }
else {
  c = p.y < .03 ? ${rgb("#E4E0D8")} : ${rgb("#1E1F22")};
  if (p.y > .03 && p.z > .02 && p.z < .1 && abs(abs(p.x) - .104) < .02) c = mix(c, ${rgb("#D8D5CE")}, .85 * smoothstep(.35, .15, abs(fract(p.z * 62.) - .5))); // 끈
}
{ // 옷의 잔주름과 살결만큼 결을 기울인다
  float k = part == 2 ? .22 : part == 3 ? .3 : part < 2 && hairy > .5 ? .16 : 0.;
  vec2 q = part < 2 ? vec2(p.x * 9., p.z * 1.6 + p.y) : part == 3 ? vec2(p.x * 2. + p.z * 2., p.y * 2.6) : vec2(p.x * 1.5 + p.z, p.y * 2.2 + p.x);
  float e = .012;
  vec2 slope = vec2(texture2D(uNoise, q + vec2(e, 0.)).r - texture2D(uNoise, q - vec2(e, 0.)).r, texture2D(uNoise, q + vec2(0., e)).r - texture2D(uNoise, q - vec2(0., e)).r);
  vec3 n = normalize((vec4(vNormal, 0.) * viewMatrix).xyz), right = normalize(vec3(n.z, .001, -n.x) + 1e-4), up = cross(n, right);
  bent = normalize(n - (right * slope.x + up * slope.y) * k * smoothstep(.02, .004, px));
}
diffuseColor.rgb = c;`;

// 만화처럼 끊어지는 명암: 햇빛을 세 단으로 나누고, 그늘은 살은 붉게 옷은 푸르게 물들인다. 남이 드리운 그림자(cast)는 그대로 받는다
const LIGHT = `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), half_ = normalize(v + uSun);
  float flesh = step(.5, gloss) * step(gloss, 1.5), facing = dot(n, uSun), whole = max(dot(uSunColor, vec3(.333)), 1e-3);
  float shade = smoothstep(.02, .12, facing) * clamp(dot(sunHit, vec3(.333)) / (whole * max(facing, .05)), 0., 1.);
  float lit = smoothstep(.1, .1 + mix(.09, .05, flesh), facing) * shade, full = smoothstep(.56, .68, facing) * shade;
  float edge = lit * (1. - lit) * 4.;
  vec3 sun = uSunColor * (lit * .66 + full * .2) * mix(vec3(1.), vec3(1.16, .9, .82), edge * flesh);
  outgoingLight += diffuseColor.rgb * RECIPROCAL_PI * (sun - sunHit);
  outgoingLight *= mix(mix(vec3(.9, .96, 1.12), vec3(1.1, .95, .93), flesh), vec3(1.), lit);
  float rim = smoothstep(.62, .78, 1. - max(dot(n, v), 0.)) * smoothstep(-.35, .35, facing);
  outgoingLight += (diffuseColor.rgb * .8 + .03) * (uHorizon * .4 + uSunColor * .12 * shade) * rim; // 해를 등진 테두리에 걸리는 빛
  outgoingLight += uSunColor * shade * flesh * .014 * smoothstep(.93, .96, dot(n, half_)); // 살갗의 윤기
  if (gloss > 1.5) outgoingLight += uSunColor * shade * .12 * smoothstep(.9, .94, dot(n, half_)); // 버클
  if (hairy > .5) { vec3 along = normalize(vec3(0., .5, 1.) - n * dot(n, vec3(0., .5, 1.))); float s = dot(along, half_); outgoingLight += (uSunColor * shade * .035 + uHorizon * .02) * smoothstep(.86, .93, 1. - s * s + (texture2D(uNoise, vec2(vRest.x * 14., .5)).a - .5) * .12); } }`; // 머리에 띠처럼 걸리는 윤기

// 외곽선: 같은 몸을 조금 부풀려 뒷면만 그린다. 얼굴 안쪽에는 선이 서지 않게 가늘게 한다
const LINE = { width: 0.0021, color: `part < 1.5 || part > 5.5 ? (vRest.y > 1.69 ? vec3(.006, .005, .005) : vec3(.075, .026, .018)) : part > 2.5 && part < 3.5 ? vec3(.012, .015, .024) : vec3(.012, .013, .016)` };

export const HERO = { rig, geometry, head: HEAD_CODE, color: COLOR, light: LIGHT, line: LINE };
