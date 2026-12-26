// 3D 임장에서 내가 조종하는 사람: 어깨가 벌어진 근육질의 남자. 몸에 붙는 티에 짧은 재킷, 카고바지, 목이 높은 운동화.
// 몸과 옷과 동작은 scripts/build_hero.py 로 묶은 tour/hero.bin 에서 읽는다(CC0, Quaternius). 걷고 뛰고 뛰어오르는 것은 그 동작을 섞고,
// 주먹과 겨눔도 그 동작이다. 발차기와 퀵보드의 다리만 행인과 같은 뼈대(tour-body.js)의 자세를 옮겨 온다.
// 살갗의 땀구멍과 옷의 주름은 MakeHuman의 CC0 자료에서 옮겨 그림 두 장에 담았다. 살은 빛이 번지고, 머리카락은 결을 따라 빛난다.
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, FloatType, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, NearestFilter, RGBAFormat, Vector3 } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bangbae1";
import { blob, flatShadow, posed, rigOf, spot } from "./tour-body.js?v=20261227bangbae1";
import { ease, Herd, mix } from "./tour-mold.js?v=20261227bangbae1";
import { easel, soon, tier } from "./tour-tier.js?v=20261227bangbae1";
import { rgb } from "./tour-world.js?v=20261227bangbae1";

// 팔을 내린 기본 자세에서의 어깨, 팔꿈치, 손목. hero.bin의 rest와 같다
export const HERO = { rig: rigOf([0.212, 1.4755, -0.0654], [0.3242, 1.2511, -0.0771], [0.429, 1.0347, -0.0384]) };

// 퀵보드 손잡이를 쥔 손(s: 왼쪽 1, 오른쪽 -1). 탈것이 기울면 같이 기운다
const BAR = [0.21, 1.082, 0.372];
export function handlebar({ bank = 0 }, s, want) {
  const c = Math.cos(bank), n = Math.sin(bank);
  return { at: [BAR[0] * s * c - BAR[1] * n, BAR[1] * c + BAR[0] * s * n, BAR[2]], want, fist: true };
}

// ── 자료 ────────────────────────────────────────────────────

let kept = null;
const picture = (name) => new Promise((done, fail) => { const p = new Image(); p.onload = () => done(p); p.onerror = () => fail(new Error(name)); p.src = new URL(`./tour/${name}?v=20261227bangbae1`, import.meta.url).href; });
export const fetchHero = () => (kept ||= Promise.all([
  fetch(new URL("./tour/hero.bin?v=20261227bangbae1", import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
  picture("hero.webp"), picture("hero-fine.webp"),
]).then(([raw, picture, fine]) => ({ ...unpack(raw), picture, fine })).catch((e) => { kept = null; throw e; }));

function unpack(raw) {
  const long = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))), base = 4 + long, KIND = { i2: Int16Array, i1: Int8Array, u2: Uint16Array, u1: Uint8Array, u4: Uint32Array };
  const mesh = Object.fromEntries(Object.entries(head.mesh).map(([k, [at, n, kind]]) => [k, new KIND[kind](raw, base + at, n)])), count = head.bones.length;
  const clips = Object.fromEntries(Object.entries(head.clips).map(([k, c]) => [k, { ...c, spin: new Int16Array(raw, base + c.spin, c.frames * count * 4), move: new Float32Array(raw, base + c.move, c.frames * 3), down: new Float32Array(raw, base + c.down, c.frames * 2) }]));
  return { ...head, mesh, clips };
}

// ── 회전 셈 ─────────────────────────────────────────────────
// 사원수는 [x, y, z, w]

const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const back = (a) => [-a[0], -a[1], -a[2], a[3]];
const even = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]; };
const blend = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -k : k, j = 1 - k; return even([a[0] * j + b[0] * s, a[1] * j + b[1] * s, a[2] * j + b[2] * s, a[3] * j + b[3] * s]); };
const about = (x, y, z) => { const l = Math.hypot(x, y, z), s = l < 1e-6 ? 0.5 : Math.sin(l / 2) / l; return [x * s, y * s, z * s, Math.cos(l / 2)]; }; // 축과 각을 한데 적은 것에서
const spun = (q, [x, y, z]) => { const [a, b, c, w] = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x); return [x + w * u + b * t - c * v, y + w * v + c * u - a * t, z + w * t + a * v - b * u]; };
const unit = (a) => { const l = Math.hypot(...a) || 1e-6; return a.map((v) => v / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const toward = (a, b) => { const c = cross(a, b); return even([...c, 1 + Math.max(-0.999, dot(a, b))]); }; // a를 보던 것이 b를 보게
function read(m) { // 3×4 행렬에서 회전만
  const t = m[0] + m[5] + m[10];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(m[9] - m[6]) / s, (m[2] - m[8]) / s, (m[4] - m[1]) / s, s / 4]; }
  if (m[0] > m[5] && m[0] > m[10]) { const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2; return [s / 4, (m[1] + m[4]) / s, (m[2] + m[8]) / s, (m[9] - m[6]) / s]; }
  if (m[5] > m[10]) { const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2; return [(m[1] + m[4]) / s, s / 4, (m[6] + m[9]) / s, (m[2] - m[8]) / s]; }
  const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2;
  return [(m[2] + m[8]) / s, (m[6] + m[9]) / s, s / 4, (m[4] - m[1]) / s];
}
function write(q, at, from) { // 회전 q로 돌리고 from이 at에 오게 하는 3×4 행렬
  const [x, y, z, w] = q, m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0, 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0, 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0];
  for (let i = 0; i < 3; i++) m[i * 4 + 3] = at[i] - (m[i * 4] * from[0] + m[i * 4 + 1] * from[1] + m[i * 4 + 2] * from[2]);
  return m;
}
const hold = (v, a, b) => Math.min(b, Math.max(a, v)), drift = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), part = (v) => v - Math.floor(v), ONE = [0, 0, 0, 1];

// ── 걸음 ────────────────────────────────────────────────────

const STEEP = 1.2; // hero-fine.webp에 담은 가장 가파른 기울기(build_hero.py와 같다)
const GAITS = ["walk", "jog", "sprint"], TURN = Math.PI * 2, LEAP = [6, 27, 0.717]; // 뛰어오르는 동작에서 발이 떨어지고 닿는 장면, 제자리에서 뛸 때 떠 있는 시간(초)
const share = (speed) => { const run = ease(1.5, 3.4, speed), dash = ease(4.6, 7.2, speed); return [1 - run, run * (1 - dash), dash]; };

// ── 색 ──────────────────────────────────────────────────────

const BONES_HEAD = (at) => /* glsl */ `
attribute vec4 aJoint, aWeight, aTag; attribute vec2 aUv;
uniform sampler2D uBones; uniform vec4 uHide, uMood; uniform vec3 uSway; // uMood: 감은 눈, 찌푸림, 미소, 곁눈질
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm; varying vec3 vWay;
mat4x3 boneAt(float b) { int o = int(b + .5) * 3; vec4 r0 = texelFetch(uBones, ivec2(o, 0), 0), r1 = texelFetch(uBones, ivec2(o + 1, 0), 0), r2 = texelFetch(uBones, ivec2(o + 2, 0), 0); return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w); }
mat4x3 skinAt() { return boneAt(aJoint.x) * aWeight.x + boneAt(aJoint.y) * aWeight.y + boneAt(aJoint.z) * aWeight.z + boneAt(aJoint.w) * aWeight.w; }
const vec2 THIGHS = vec2(${at.thigh_l}., ${at.thigh_r}.);
float thigh(float b, vec3 p, vec3 out_) { p.y -= .13; return max(0., dot(boneAt(b) * vec4(p, 1.) - skinAt() * vec4(p, 1.), out_)); }
uniform float uTime;`;
const MOVE = /* glsl */ `
vec3 rest_ = position * ${(32767 / 16000).toFixed(6)};
if (rest_.z > .03 && rest_.y > 1.6 && rest_.y < 1.78) { // 눈썹과 입가의 표정
  float s = sign(rest_.x), b = abs(rest_.x), brow = aTag.x < .002 ? smoothstep(.013, .004, abs(rest_.y - 1.7365)) * smoothstep(.072, .058, b) : 0.; // 눈썹은 살갗에 그려져 있다
  rest_.y += brow * uMood.y * mix(-.0055, .0015, smoothstep(.008, .055, b)); rest_.x -= brow * s * uMood.y * .002;
  if (aTag.x < .002) { vec2 m = vec2(b - .026, rest_.y - 1.638) / vec2(.014, .01); float k = exp(-dot(m, m)) * uMood.z; rest_ += vec3(s * .0015, .0034, -.0008) * k; }
}
mat4x3 skin = skinAt(); transformed = skin * vec4(rest_, 1.); vRest = rest_; vWay = mat3(skin) * vec3(0., .5, .85);
#ifdef USE_INSTANCING
vWay = mat3(instanceMatrix) * vWay;
#endif
 vUv2 = aUv; vShine = aTag.z; vPart = floor(aTag.x * 255. + .5); vArm = smoothstep(.2, .3, abs(rest_.x));
{ // 옷자락과 머리카락은 늦게 따라온다. 옷자락은 바깥으로만 크게 날리고, 몸 안쪽으로는 바지를 파고들지 않을 만큼만 밀린다
  float k = aTag.y; k *= k; vec3 lag = uSway;
  if (vPart > 5.5 && vPart < 6.5) { vec3 out_ = normalize(mat3(skin) * vec3(rest_.x, 0., rest_.z + .012)); lag -= out_ * min(dot(lag, out_), 0.) * .88;
    float low = smoothstep(1.02, .92, rest_.y) * smoothstep(.05, -.03, rest_.z), l = smoothstep(-.04, .04, rest_.x); // 뒤로 뻗은 허벅지는 뒷단을 밀어낸다
    if (low > 0.) transformed += out_ * low * mix(.6, 1.1, smoothstep(0., -.07, rest_.z)) * (l * thigh(THIGHS.x, rest_, out_) + (1. - l) * thigh(THIGHS.y, rest_, out_)); k *= mix(1., .3, smoothstep(.0, .07, rest_.z)); }
  transformed += lag * k; transformed += (skin * vec4(normal, 0.)) * k * .012 * length(lag) * 8. * sin(uTime * 17. + rest_.x * 13. + rest_.y * 9.); }`;

const HEAD = /* glsl */ `
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm; varying vec3 vWay;
uniform sampler2D uSkin, uFine; uniform vec4 uHide, uMood; int part; vec3 grain; float metal = 0., along_ = 0.;
float seam(float d, float w, float px) { return 1. - smoothstep(w, w + px, abs(d)); }
float knit(vec2 q) { return sin(q.x) * sin(q.y); }`;
const COLOR = /* glsl */ `
part = int(vPart + .5);
if (uHide.z > .5 && (vArm < .5 || uHide.z > 1.5)) discard; // 1인칭에서는 두 팔만 보이거나(1), 그림자만 남는다(2)
if ((part == 0 || part == 9) && abs(vRest.x) > .712 && (vRest.x > 0. ? uHide.x : uHide.y) > .5) discard; // 총을 쥔 손은 따로 그린다
if ((part == 4 || part == 8 || (part == 5 && vRest.y > .985)) && (vRest.z < -.01 || abs(vRest.x) > .142)) discard; // 재킷이 늘 덮는 곳은 비집고 나오지 않게 그리지 않는다
vec4 ink = texture2D(uSkin, vUv2); grain = part == 1 || part == 2 || part == 3 || part > 6 ? vec3(.5, .5, 1.) : texture2D(uFine, vUv2).rgb;
if (part == 3) { float sharp = (ink.a - .4) / max(fwidth(ink.a), .02) + .5; if (sharp < .5) discard; }
vec3 p = vRest, c; p.y -= .02;
vec2 dent = vec2(0.); // 천의 올과 박음질이 만드는 기울기(가로, 위)
float a = abs(p.x), px = length(fwidth(p)) * .6, near_ = smoothstep(.0011, .0003, px);
float dust = texture2D(uNoise, p.xy * 3.1 + p.z * 2.3).r - .5, fuzz = texture2D(uNoise, p.xy * 23. + p.zx * 17.).a - .5;
if (part == 0) {
  c = ink.rgb; c *= c * (c * .305306011 + .682171111) + .012522878; // 그림은 눈에 보이는 밝기로 적혀 있다
} else if (part == 1) {
  vec2 e = vUv2 - .5, o = e; e.x -= uMood.w; float r = length(e), turn_ = atan(e.y, e.x);
  c = mix(vec3(.62, .57, .54), vec3(.42, .30, .27), smoothstep(.11, .25, r));
  float ray = .5 + .5 * sin(turn_ * 23. + sin(turn_ * 7.) * 2.);
  vec3 iris = mix(${rgb("#6E4325")}, ${rgb("#301A0E")}, .35 + .4 * ray - .3 * smoothstep(.085, .05, r)) * mix(.65, 1.25, smoothstep(.05, -.07, -e.y));
  c = mix(c, iris, smoothstep(.1, .09, r));
  c = mix(c, vec3(.012, .008, .007), max(smoothstep(.042, .036, r), .75 * smoothstep(.074, .094, r) * smoothstep(.106, .094, r)));
  c *= mix(.32, 1., smoothstep(-.12, -.035, o.y));
  c = mix(c, vec3(1.1), smoothstep(.02, .012, length(e - vec2(.034, -.04)))); // 눈에 맺힌 빛
  float lid = o.y - mix(-.2, .1, uMood.x) - .9 * o.x * o.x; // 눈꺼풀이 위에서 내려온다
  float shut = smoothstep(.006, -.006, lid); c = mix(c, vec3(.42, .225, .145), shut); c = mix(c, vec3(.03, .015, .012), smoothstep(.022, .014, abs(lid)) * step(.02, uMood.x));
  metal = 1. - shut;
} else if (part == 2) c = ${rgb("#1B1310")};
else if (part == 3) { c = mix(${rgb("#120D0B")}, ${rgb("#2E211B")}, smoothstep(.12, .8, ink.g)); along_ = ink.g; }
else if (part == 4) { c = ${rgb("#2C2F36")} * (1. + .3 * dust + .35 * fuzz); dent = vec2(sin(p.x * 5200.) * .16, 0.) * near_; }
else if (part == 5) {
  c = ${rgb("#464C59")};
  float twill = sin((p.y * 1.7 + (abs(p.z + .04) > abs(a - .115) ? p.x : p.z)) * 3600.);
  c *= 1. + .32 * dust + .3 * fuzz + .1 * twill * near_; dent.y = twill * .14 * near_;
  c *= 1. + .16 * smoothstep(.3, .75, abs(p.y - .52) < .13 ? 1. - abs(p.y - .52) / .13 : 0.) * smoothstep(-.03, .05, p.z); // 무릎은 조금 바랬다
  float side_ = p.z + .036, on_ = step(.13, a) * step(.1, p.y); // 바깥 옆선과 주머니
  c *= 1. - .55 * on_ * seam(side_, .0009, px); c = mix(c, c * 1.5, .5 * on_ * near_ * seam(side_ - .005, .0005, px) * step(.35, fract(p.y * 260.)));
  if (a > .12) c *= 1. - .35 * smoothstep(.012, 0., abs(p.y - .594)) * step(p.y, .601) * step(abs(p.z + .035), .05); // 주머니 밑의 그늘
  if (a > .128 && p.y > .585 && p.y < .79) {
    vec2 q = abs(vec2(p.z + .035, p.y - .688)) - vec2(.05, .087); float box = max(q.x, q.y), in_ = step(box, 0.), flap = p.y - .742;
    c *= 1. - .6 * seam(box, .0012, px); c *= 1. - .6 * seam(flap, .0012, px) * in_; c *= 1. - .22 * smoothstep(.0, -.012, flap) * smoothstep(-.03, -.002, flap) * in_;
    float stitch = max(seam(box + .005, .0005, px), seam(flap - .005, .0005, px) * in_) * step(.35, fract((q.x > q.y ? p.y : p.z) * 260.)); c = mix(c, c * 1.6, .55 * stitch * near_);
    float stud = length(vec2(p.z + .035, p.y - .752)); if (stud < .006) { c = ${rgb("#9A7A45")} * mix(.5, 1., smoothstep(.006, .004, stud)); metal = 1.; }
  }
  c *= mix(.62, 1., smoothstep(.105, .17, p.y));
}
else if (part == 6) {
  float raglan = a - .238 + .6 * (p.y - 1.29), up = step(1.29, p.y), arm_ = smoothstep(-px, px, raglan) * up; // 목에서 겨드랑이로 비스듬히 달린 소매
  c = mix(${rgb("#D9D3C6")}, ${rgb("#1E2A47")}, arm_);
  c *= 1. + mix(.2, .34, arm_) * dust + .34 * fuzz; // 모직의 보풀
  c *= 1. - .45 * up * seam(abs(raglan) - .0052, .0008, px);
  float cord = up * smoothstep(.0036 + px, .0036, abs(raglan)); c = mix(c, ${rgb("#B8873A")} * (1. + .25 * fuzz), cord); dent.x += cord * clamp(raglan / .0036, -1., 1.) * .5 * near_ * sign(p.x);
  if (p.z < -.02 && p.y > 1.12 && p.y < 1.34) { float v_ = p.y - 1.17 - a * .75; c = mix(c, ${rgb("#1E2A47")} * (1. + .4 * fuzz), smoothstep(px, -px, abs(v_ - .05) - .011) * step(a, .115)); c = mix(c, ${rgb("#B8873A")} * (1. + .4 * fuzz), smoothstep(px, -px, abs(v_ - .02) - .0045) * step(a, .115)); c *= 1. - .35 * step(a, .117) * max(seam(abs(v_ - .05) - .0118, .0006, px), seam(abs(v_ - .02) - .0052, .0006, px)); } // 등판의 꺾인 두 줄은 덧댄 천이다
  float q = (a > .3 ? atan(p.y - 1.455, p.z + .07) * 14. : atan(p.x, p.z) * 26.), rib = .5 + .5 * cos(q * 6.2832), fine_ = smoothstep(.004, .001, px);
  float cuff = max(max(step(.386, a), step(p.y, .945)), step(1.512, p.y) * step(a, .13));
  if (cuff > .5) { c = ${rgb("#18203A")} * mix(.9, .55 + .6 * rib, fine_) * (1. + .3 * fuzz); dent.x += sin(q * 6.2832) * .5 * fine_; } // 시보리
  c = mix(c, ${rgb("#B8873A")}, max(seam(a - .389, .0018, px) * step(.3, a), seam(p.y - .941, .0018, px) * step(a, .3)));
  if (p.z > .0 && a < .2) { // 앞섶: 안으로 접어 박은 단과 똑딱단추
    float edge = a - (.062 + .05 * smoothstep(1.45, .95, p.y) - .02 * smoothstep(1.47, 1.55, p.y));
    c *= 1. - .3 * seam(edge - .021, .0006, px) * step(cuff, .5);
    float row_ = (p.y - .975) / .098, k = floor(row_ + .5); vec2 s_ = vec2(edge - .0105, (row_ - k) * .098); float stud = length(s_);
    if (k > -.5 && k < 5.5 && stud < .0062) { c = ${rgb("#A88B55")} * mix(.45, 1., smoothstep(.0062, .0045, stud)); metal = 1.; dent = vec2(s_.x * sign(p.x), s_.y) / .0062 * .8; }
  }
  if (!gl_FrontFacing) { c = ${rgb("#7E3A22")} * (1. + .3 * dust); dent = vec2(0.); } // 안감
}
else if (part == 7) {
  float y = vRest.y, top = .033 + .008 * smoothstep(.09, .14, p.z), f = a - .122;
  vec3 rubber = ${rgb("#D3CEC2")} * (1. + .25 * dust), canvas = (y > .15 ? ${rgb("#1E2A47")} : ${rgb("#26292F")}) * (1. + .3 * dust + .4 * fuzz);
  float weave = knit(vec2(p.z, y + a) * 2600.); canvas *= 1. + .16 * weave * near_;
  c = y > top ? canvas : rubber;
  if (y > top && p.z > .085) { c = rubber; metal = .12; c *= 1. - .3 * seam(p.z - .0865, .0012, px); }
  c *= 1. - .5 * seam(y - top, .0011, px); // 밑창과 천의 이음
  c = mix(c, ${rgb("#1E2A47")}, seam(y - top + .009, .0016, px) * step(y, top));
  c = mix(c, ${rgb("#B8873A")}, seam(y - .15, .0028, px));
  if (y > .07 && p.z > -.06 && p.z < .07 && abs(f) < .026) { // 혀와 끈
    float l = fract((p.z - y * .8) * 44.) - .5, lace = smoothstep(.3, .2, abs(l)); c = mix(c * .8, ${rgb("#D3CEC2")} * (1. - .35 * abs(l) * 3.) * (.92 + .12 * sin(f * 3500.) * near_), lace * step(abs(f), .022));
    c = mix(c, ${rgb("#8F8468")}, smoothstep(.0032, .0022, length(vec2(abs(f) - .0235, l / 44.))));
  }
  c *= mix(.72, 1., smoothstep(.0, .03, y));
  if (y < .011) c = ${rgb("#1B2338")};
}
else if (part == 8) { c = ${rgb("#3B2417")} * (1. + .35 * dust + .2 * fuzz); c *= 1. - .3 * seam(abs(p.y - .985) - .0145, .0006, px); metal = .22; if (p.z > .06 && a < .026) { c = ${rgb("#A58A55")}; metal = 1.; if (a < .017 && abs(p.y - .985) < .009) { c = ${rgb("#2E1C12")}; metal = .22; } } }
else { c = ${rgb("#191A1E")} * (1. + .5 * dust + .5 * fuzz); c = mix(c, ${rgb("#B8873A")}, seam(a - .722, .0022, px)); c *= 1. - .4 * seam(a - .748, .0007, px); metal = .06; } // 가죽
diffuseColor.rgb = max(c, 0.);
open = grain.b * mix(.4, 1., smoothstep(.1, .85, vShine));
sunny = mix(.75, 1., smoothstep(.0, .5, vShine));
if (part != 1 && part != 2) { // 땀구멍, 주름, 천의 올, 머리카락의 결
  vec3 face_ = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz) * (gl_FrontFacing ? 1. : -1.);
  vec3 dx_ = dFdx(vAt), dy_ = dFdy(vAt), r1 = cross(dy_, face_), r2 = cross(face_, dx_); vec2 w = vUv2;
  if (part > 6) w = vec2(part == 7 ? vRest.z : vRest.x, -vRest.y);
  vec2 ux = dFdx(w), uy = dFdy(w); vec3 T = r1 * ux.x + r2 * uy.x, B = r1 * ux.y + r2 * uy.y;
  float l = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  vec2 g = (grain.xy * 2. - 1.) * ${STEEP} * (part == 0 ? .8 : part == 3 || part > 6 ? 0. : 1.) + dent + (part > 3 ? vec2(fuzz, -fuzz) * .3 * near_ : vec2(0.));
  if (dot(T, T) + dot(B, B) > 1e-16) bent = normalize(face_ + (T * g.x - B * g.y) * l);
}`;

// 사람다운 빛: 살은 그늘의 가장자리로 붉은빛이 번지고 기름기가 돌며, 머리카락은 결을 따라, 쇠와 가죽과 눈은 또렷하게 빛난다
const LIGHT = /* glsl */ `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), h = normalize(v + uSun);
  float facing = dot(n, uSun), nv = max(dot(n, v), 0.), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), whole = max(dot(uSunColor, vec3(.333)), 1e-3);
  float shade = facing > .02 ? clamp(dot(sunHit, vec3(.333)) / (whole * max(facing, .02)), 0., 1.) : 0., skim = pow(1. - nv, 5.);
  outgoingLight *= mix(1.32, 1., max(smoothstep(0., .3, facing) * shade, uNight)); // 그늘에서도 사람은 배경보다 조금 밝게 선다
  outgoingLight *= mix(1., .82 + .28 * n.y, uNight); outgoingLight /= 1. + .9 * uNight * dot(outgoingLight, vec3(.333)); // 가로등은 위에서 비추고, 바로 밑에서도 살이 하얗게 날아가지 않는다
  vec3 sky = mix(uHorizon * .5, uHorizon, clamp(n.y * .5 + .5, 0., 1.));
  if (part == 0) {
    outgoingLight += diffuseColor.rgb * RECIPROCAL_PI * uSunColor * shade * smoothstep(.02, .1, facing) * vec3(.1, .03, .014) * exp(-3.5 * max(facing, 0.));
    float f = .028 + .97 * pow(1. - vh, 5.);
    outgoingLight += uSunColor * shade * max(facing, 0.) * f * (pow(nh, 22.) * .7 + pow(nh, 90.) * 1.) * smoothstep(.04, .2, diffuseColor.r);
    outgoingLight += sky * (.01 + .16 * skim) * open;
  } else if (part == 1) {
    outgoingLight += (uSunColor * shade * pow(nh, 420.) * 1.4 + sky * (.03 + .25 * skim)) * metal;
  } else if (part == 3) {
    vec3 w = vWay - n * dot(n, vWay); w /= max(length(w), 1e-4); float s = dot(w, h), t = dot(w, normalize(h + n * .3)), k = smoothstep(.15, .8, along_);
    outgoingLight += (uSunColor * shade * max(facing + .25, 0.) * (pow(max(1. - s * s, 0.), 60.) * vec3(.0052, .0043, .0037) + vec3(1., .72, .5) * pow(max(1. - t * t, 0.), 14.) * .005) + sky * .013) * (.45 + .75 * k) * open;
  } else if (metal > .5) outgoingLight = outgoingLight * .55 + diffuseColor.rgb * (sky * 1.1 + uSunColor * shade * pow(nh, 50.) * 2.2);
  else {
    outgoingLight += (diffuseColor.rgb * .5 + .015) * sky * skim * open * smoothstep(.3, .9, vShine); // 천의 보풀에 걸리는 빛
    outgoingLight += (uSunColor * shade * max(facing, 0.) * pow(nh, 34.) * .3 + sky * (.05 + .3 * skim)) * metal * open; // 가죽과 고무
  }
}`;

// 기기가 버틸 만큼 줄인 그림
function fitted(picture, wide) {
  if (picture.width <= wide) return picture;
  const c = easel();
  c.width = c.height = wide;
  const x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(picture, 0, 0, wide, wide);
  return c;
}

// ── 사람 ────────────────────────────────────────────────────

const PROC = { pelvis: 0, spine_03: 1, Head: 2, clavicle_l: 1, clavicle_r: 1, upperarm_l: 3, lowerarm_l: 4, hand_l: 4, upperarm_r: 5, lowerarm_r: 6, hand_r: 6, thigh_l: 7, calf_l: 8, foot_l: 9, ball_l: 13, thigh_r: 10, calf_r: 11, foot_r: 12, ball_r: 14 };

export class Hero {
  constructor(data) {
    const { bones, parent, bind, rest, lower, mesh, clips, picture, fine } = data, n = bones.length;
    Object.assign(this, { names: bones, parent, bind, rest, lower, clips, n, frames: [] });
    this.at = Object.fromEntries(bones.map((name, i) => [name, i]));
    this.offset = rest.map((v, i) => (parent[i] < 0 ? v : less(v, rest[parent[i]])));
    this.finger = bones.map((name) => /^(index|middle|ring|pinky|thumb)/.test(name));
    this.fist = Array.from({ length: n }, (_, b) => this.key(clips.fist, 0, b));
    // 주먹을 쥐었을 때 손아귀의 가운데가 손목에서 어디인지. 손잡이와 운전대는 손목이 아니라 여기로 쥔다
    this.palm = ["l", "r"].map((s) => {
      const wrist = this.at[`hand_${s}`], turned = { [wrist]: ONE }, put = { [wrist]: [0, 0, 0] };
      for (let b = wrist + 1; b < n && this.finger[b]; b++) { const up = parent[b]; turned[b] = times(turned[up], this.fist[b]); put[b] = plus(put[up], spun(turned[up], this.offset[b])); }
      const hold_ = ["index_01", "index_03", "middle_01", "middle_03", "ring_01", "ring_03"].map((k) => put[this.at[`${k}_${s}`]]);
      return [0, 1, 2].map((j) => hold_.reduce((sum, v) => sum + v[j], 0) / hold_.length);
    });
    this.limb = this.names.map((name) => /pelvis|thigh|calf|foot|ball/.test(name));
    this.wide = n * 3;
    this.values = new Float32Array(this.wide * 4);
    this.bones = new DataTexture(this.values, this.wide, 1, RGBAFormat, FloatType);
    this.bones.magFilter = this.bones.minFilter = NearestFilter;
    const paint = (p, wide) => Object.assign(soon(new CanvasTexture(fitted(p, wide))), { flipY: false, anisotropy: 4, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    this.skin = paint(picture, tier.body);
    this.fine = paint(fine, tier.level > 1 ? tier.body : tier.body / 2); // 잔주름과 땀구멍은 폰에서 늘 이만큼 줄어 보인다
    this.sway = new Vector3();
    this.reset();

    const geometry = () => {
      const g = new BufferGeometry(), put = (name, key, size, norm) => g.setAttribute(name, new BufferAttribute(mesh[key], size, norm));
      put("position", "at", 4, true); put("normal", "normal", 4, true); put("aUv", "uv", 2, true); put("aJoint", "joint", 4, false); put("aWeight", "weight", 4, true); put("aTag", "tag", 4, true);
      g.setIndex(new BufferAttribute(mesh.index, 1));
      return g;
    };
    this.hide = { value: [0, 0, 0, 0] };
    this.mood = { value: [0, 0, 0, 0] };
    const uniforms = { uBones: { value: this.bones }, uSway: { value: this.sway }, uHide: this.hide, uMood: this.mood, uSkin: { value: this.skin }, uFine: { value: this.fine } }, head = BONES_HEAD(this.at);
    const material = dress(new MeshLambertMaterial(), "hero", { uniforms, vertexHead: head, vertex: MOVE, head: HEAD, color: COLOR, light: LIGHT }), move = material.onBeforeCompile;
    material.side = 2;
    material.onBeforeCompile = (s) => {
      move(s);
      s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = mat3(skinAt()) * normal;");
    };
    this.herd = new Herd(geometry(), material, 1);
    const own = (mesh_, order) => { mesh_.instanceMatrix = this.herd.mesh.instanceMatrix; mesh_.frustumCulled = false; if (order) mesh_.renderOrder = order; return mesh_; };
    this.shadow = own(new InstancedMesh(this.herd.mesh.geometry, flatShadow("hero-shadow", uniforms, head, MOVE), 1), 8);
    this.shadow.receiveShadow = true;
    this.blob = own(blob(1), 7);
    this.group = [this.herd.mesh, this.shadow, this.blob];
  }

  reset() { Object.assign(this, { act: null, acting: 0, plant: 0, acted: null, from: null, done: "", since: 1, tick: 0, look: { wait: 2, shut: 0, turn: 1, to: 0 }, own: 0, clock: 0, up: 0, flown: 0, gone: 9, grip: 0, pace: 0, stand: 1, pins: [0, 1].map(() => ({ on: false, x: 0, y: 0, off: [0, 0] })), drag: [0, 0, 0], pull: [0, 0, 0], was: null }); this.sway?.set(0, 0, 0); }

  key({ spin, frames }, f, b) { const o = (hold(f, 0, frames - 1) * this.n + b) * 4; return [spin[o] / 32767, spin[o + 1] / 32767, spin[o + 2] / 32767, spin[o + 3] / 32767]; }

  // 동작 clip의 t번째 장면(소수도 된다)
  sample(clip, t, out) {
    const { frames, loop, move, down } = clip, i = Math.floor(t), k = t - i, a = loop ? ((i % frames) + frames) % frames : hold(i, 0, frames - 1), c = loop ? (a + 1) % frames : Math.min(frames - 1, a + 1);
    out.spin = this.parent.map((_, b) => blend(this.key(clip, a, b), this.key(clip, c, b), k));
    out.move = [0, 1, 2].map((j) => mix(move[a * 3 + j], move[c * 3 + j], k));
    out.down = [0, 1].map((j) => mix(down[a * 2 + j], down[c * 2 + j], k));
    return out;
  }

  // 초마다 걸음이 얼마나 도는지. 동작마다 재어 둔 보폭에 맞춰 발이 미끄러지지 않게 한다
  stride(speed) {
    if (speed < 0.02) return 0;
    const w = share(speed), long = GAITS.reduce((s, g, i) => s + this.clips[g].long * w[i], 0) * mix(0.72, 1, ease(0.3, 1.4, speed));
    return (speed / long) * TURN;
  }

  // me를 움직인 뒤 dt마다 부른다
  move(me, dt) {
    if (this.was && Math.hypot(me.x - this.was.x, me.y - this.was.y) > 2 + me.speed * dt * 2) this.reset(); // 다른 곳으로 옮겨졌다. 퀵보드는 한 장면에 2m 넘게도 간다
    const other = me.ride > 0.02 || me.kick || me.sit ? 1 : 0;
    this.own = Math.abs(this.own - other) < 0.004 ? other : drift(this.own, other, other ? 13 : 8, dt);
    this.grip = drift(this.grip, me.hands || me.ride > 0.5 || me.play ? 1 : 0, 16, dt);
    if (me.play) this.act = me.play;
    this.acting = drift(this.acting, me.play ? me.play.k : 0, me.play ? 22 : 9, dt);
    this.plant = drift(this.plant, me.play && (me.play.f > 0 || this.stand > 0.5) && !me.up && me.ride < 0.02 ? 1 : 0, me.play?.f > 0 ? 20 : 9, dt); // 다리까지 그 동작을 하는 정도
    this.feel(me, dt);
    this.clock += dt;
    this.pace = drift(this.pace, me.speed, 9, dt);
    this.stand = drift(this.stand, me.speed < 0.32 ? 1 : 0, 9, dt);
    this.flown = me.up ? this.flown + dt : 0;
    this.gone = me.up ? 0 : this.gone + dt;
    this.up = drift(this.up, me.up ? 1 : 0, me.up ? 22 : 11, dt);
    // 옷자락과 머리카락은 몸을 늦게 따라온다: 빨라지는 쪽의 반대로 쏠리고, 달리면 뒤로 날린다
    const was = this.was || { x: me.x, y: me.y, vx: me.vx, vy: me.vy, vh: me.vh, face: me.face }, sin = Math.sin(me.turn), cos = Math.cos(me.turn), into = (x, y) => [cos * x + sin * y, sin * x - cos * y];
    if (dt > 0) {
      const [ax, az] = into((me.vx - was.vx) / dt, (me.vy - was.vy) / dt), [vx, vz] = into(me.vx, me.vy), turn = Math.atan2(Math.sin(me.face - was.face), Math.cos(me.face - was.face)) / dt, beat = Math.sin(me.step * 2), go = Math.min(1, me.speed / 5);
      const want = [hold(-ax * 0.006 - vx * 0.008 + turn * 0.012, -0.075, 0.075), hold(-(me.vh || 0) * 0.012 + beat * 0.012 * go, -0.05, 0.05), hold(-az * 0.006 - vz * 0.011, -0.085, 0.05)];
      const h = Math.min(dt, 0.05) / 3;
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) { this.pull[i] += (140 * (want[i] - this.drag[i]) - 11 * this.pull[i]) * h; this.drag[i] += this.pull[i] * h; }
      this.sway.set(...this.drag);
    }
    this.was = { x: me.x, y: me.y, vx: me.vx, vy: me.vy, vh: me.vh, face: me.face };
    this.fresh = this.tick = dt;
  }

  // 표정: 몇 초마다 눈을 깜빡이고 곁눈질한다. 싸울 때는 찌푸리고, 서 있을 때는 옅게 웃는다
  feel(me, dt) {
    const m = this.mood.value, f = this.look, hard = me.play || me.kick ? 1 : 0, busy = Math.min(1, me.speed / 6);
    if ((f.wait -= dt) < 0) { f.shut = 0.16; f.wait = Math.random() < 0.18 ? 0.28 : 1.8 + Math.random() * 3.6; }
    if ((f.turn -= dt) < 0) { f.turn = 1 + Math.random() * 2.6; f.to = hard || Math.random() < 0.55 ? 0 : (Math.random() - 0.5) * 0.09; }
    f.shut = Math.max(0, f.shut - dt);
    m[0] = Math.max(0.12 * hard, Math.min(1, Math.sin((f.shut / 0.16) * Math.PI) * 1.6));
    m[1] = drift(m[1], Math.max(hard, busy * 0.45), 9, dt);
    m[2] = drift(m[2], hard ? -0.9 : 0.75 * (1 - busy), 5, dt);
    m[3] = drift(m[3], f.to, 26, dt);
  }

  // 걷고 뛰고 서고 뛰어오르는 동작을 섞는다
  stroll(p) {
    const idle = this.sample(this.clips.idle, (this.clock / this.clips.idle.time) * this.clips.idle.frames, {}), out = { spin: idle.spin, move: idle.move, down: idle.down }, go = 1 - this.stand;
    out.move = plus(out.move, [0, 0.034, 0]); // 서 있을 때는 다리를 거의 편다
    out.spin[this.at.Head] = times(about(-0.1, 0, 0), out.spin[this.at.Head]);
    if (go > 0.002) {
      const t = part(p.step / TURN), w = share(Math.max(0.3, this.pace));
      let sum = 0;
      GAITS.forEach((name, i) => {
        if (w[i] < 0.004) return;
        const clip = this.clips[name], s = this.sample(clip, t * clip.frames, {}), k = w[i] / (sum += w[i]);
        if (sum === w[i]) this.step = s; else { this.step.spin = this.step.spin.map((q, b) => blend(q, s.spin[b], k)); this.step.move = this.step.move.map((v, j) => mix(v, s.move[j], k)); this.step.down = this.step.down.map((v, j) => mix(v, s.down[j], k)); }
      });
      const small = go * mix(0.75, 1, ease(0.4, 1.2, this.pace));
      out.spin = out.spin.map((q, b) => blend(q, this.step.spin[b], small));
      out.move = out.move.map((v, j) => mix(v, this.step.move[j], small));
      out.down = this.step.down;
    }
    if (this.act && this.acting > 0.002) { // 주먹과 겨눔. 걸으면서는 허리 위만 한다
      const clip = this.clips[this.act.name], s = this.sample(clip, clip.loop ? (this.clock / clip.time) * clip.frames : this.act.f * (clip.frames - 1), {}), k = this.acting, low = k * this.plant;
      if (this.act.name !== this.done) { this.from = this.acted; this.done = this.act.name; this.since = 0; } // 다른 동작으로 넘어갈 때도 이어지게
      const ease_ = Math.min(1, (this.since += this.tick) / 0.09);
      if (this.from && ease_ < 1) { s.spin = s.spin.map((q, b) => blend(this.from.spin[b], q, ease_)); s.move = s.move.map((v, j) => mix(this.from.move[j], v, ease_)); }
      this.acted = s;
      out.spin = out.spin.map((q, b) => blend(q, s.spin[b], this.limb[b] ? low : k));
      out.move = out.move.map((v, j) => mix(v, s.move[j], low));
      out.down = out.down.map((v, j) => mix(v, s.down[j], low));
    }
    if (this.up > 0.002) {
      const clip = this.clips.leap, f = Math.min(LEAP[1] - 2, LEAP[0] + (this.flown / LEAP[2]) * (LEAP[1] - LEAP[0])), at = this.flown > 0 ? (this.last = f) : this.last ?? LEAP[1], s = this.sample(clip, at, {}), k = this.up;
      out.spin = out.spin.map((q, b) => blend(q, s.spin[b], k * (go > 0.5 && /spine|neck|Head|pelvis/.test(this.names[b]) ? 0.6 : 1)));
      out.move = out.move.map((v, j) => mix(v, s.move[j], k));
    }
    return out;
  }

  draw([p]) {
    this.herd.clear();
    this.frames = [];
    if (p) {
      this.pose(p);
      this.hide.value.splice(0, 4, ...(p.hide || [0, 0, 0, 0]));
      this.herd.add(p.x, p.h, p.y, p.size || 1, p.turn);
    }
    this.herd.done();
    this.blob.count = this.shadow.count = this.herd.mesh.count;
    this.bones.needsUpdate = true;
  }

  pose(p) {
    const { at, parent, rest, n } = this, own = this.own, free = 1 - own, s = this.stroll(p), local = s.spin, near = (1 - this.up) * free, rooted = this.stand * (1 - this.acting * this.plant);
    let move = s.move;
    const frames = own > 0.001 ? posed(p, HERO.rig) : null;
    // 쏠림, 고개, 내려선 무릎은 동작 위에 얹는다
    const [ahead, side] = p.lean || [0, 0], sink = p.sink || 0, look = p.glance || 0, add = (name, x, y, z) => { local[at[name]] = times(about(x, y, z), local[at[name]]); };
    const sway = (p.side || 0) * (1 - this.stand) * free, [tx, ty, tz] = p.twist || [0, 0, 0], tilt = (p.tilt || 0) * (p.aim || 0); // 겨눈 채 옆으로 걸으면 골반만 가는 쪽으로 돈다
    add("pelvis", 0, sway, 0);
    const chest = mix(0.06, mix(0.18, 0.24, ease(1.5, 4, this.pace)), 1 - this.stand) * free * (1 - this.up) * (1 - this.acting) * (1 - (p.aim || 0)); // 동작에 밴 구부정한 등을 편다
    add("spine_01", -chest * 0.5, 0, 0);
    add("spine_02", -chest * 0.5, 0, 0);
    add("neck_01", chest * 0.45, 0, 0);
    add("spine_01", -0.42 * (p.aim || 0) * (1 - this.stand) * Math.min(1, this.pace / 4), -sway * 0.5, 0); // 뛰면서 겨눌 때는 가슴을 세운다
    add("spine_02", -tilt * 0.3 + tz * own, -sway * 0.5 + (tx + ty) * own * 0.5, 0);
    add("pelvis", ahead * 0.8 - sink * 0.5, 0, side * 0.9);
    add("spine_02", ahead * 0.4 - sink * 1.1, look * 0.18, side * 0.15);
    add("spine_03", 0, look * 0.14, 0);
    add("neck_01", -ahead * 0.4 + sink * 0.5, look * 0.24, -side * 0.35);
    add("Head", -ahead * 0.4 + sink * 0.4, look * 0.36, -side * 0.35);
    move = [move[0] - Math.sin(side) * 0.72 * (1 - this.stand), move[1] + (sink + (p.drop || 0)) * (1 - this.up), move[2] + Math.sin(ahead) * 0.55];
    if (frames) { // 뼈 열다섯 개의 자세를 이 몸의 뼈로 옮긴다
      const turned = frames.map(read), world = new Array(n);
      for (let b = 0; b < n; b++) {
        const name = this.names[b], f = PROC[name];
        world[b] = f !== undefined ? turned[f] : name === "spine_01" ? blend(turned[0], turned[1], 0.35) : name === "spine_02" ? blend(turned[0], turned[1], 0.7) : name === "neck_01" ? blend(turned[1], turned[2], 0.5) : null;
        if (!world[b]) continue; // 손가락은 동작의 것을 쓴다
        const up = parent[b], q = up < 0 ? world[b] : times(back(world[up]), world[b]);
        local[b] = blend(local[b], q, own * (this.limb[b] ? 1 : /spine|neck|Head/.test(name) ? 0.45 : 0)); // 팔은 손이 갈 자리로 뻗는다
      }
      const hip = spot(frames[0], HERO.rig.pivot[0]);
      move = [mix(move[0], hip[0], own), mix(move[1], (hip[1] - 0.96) * 1.05, own), mix(move[2], hip[2], own)];
    }
    if (this.grip > 0.01) for (let b = 0; b < n; b++) if (this.finger[b]) local[b] = blend(local[b], this.fist[b], this.grip);

    const spin = this.spin = new Array(n), joint = this.joint = new Array(n);
    const chain = (from = 0) => { for (let b = from; b < n; b++) { const up = parent[b]; spin[b] = up < 0 ? local[b] : times(spin[up], local[b]); joint[b] = up < 0 ? plus(rest[b], move) : plus(joint[up], spun(spin[up], this.offset[b])); } };
    chain();

    // 발: 서 있을 때는 딛고 선 자리에, 걸을 때는 닿은 자리에 붙잡아 둔다
    const sin = Math.sin(p.turn), cos = Math.cos(p.turn), out = (x, z) => [p.x + cos * x + sin * z, p.y + sin * x - cos * z], into = (x, y) => [cos * (x - p.x) + sin * (y - p.y), sin * (x - p.x) - cos * (y - p.y)], dt = this.fresh || 0;
    this.fresh = 0;
    const goals = ["l", "r"].map((s_, i) => {
      const thigh = at[`thigh_${s_}`], calf = at[`calf_${s_}`], foot = at[`foot_${s_}`], pin = this.pins[i], plan = p.feet?.[i], now = joint[foot], goal = [...now];
      let turn = null;
      if (near > 0.01 && plan) {
        const moving = 1 - rooted, ball = joint[at[`ball_${s_}`]], [wx, wy] = out(ball[0], ball[2]), touch = s.down[i] < 0.0055 && !p.up && moving > 0.3;
        if (touch && !pin.on) { pin.x = wx + pin.off[0]; pin.y = wy + pin.off[1]; }
        pin.on = touch;
        if (touch) { pin.off = [pin.x - wx, pin.y - wy]; const far = Math.hypot(...pin.off); if (far > 0.24) { pin.off = pin.off.map((v) => (v * 0.24) / far); pin.x = wx + pin.off[0]; pin.y = wy + pin.off[1]; } } else pin.off = pin.off.map((v) => v * Math.exp(-dt * 11));
        const [bx, bz] = into(wx + pin.off[0], wy + pin.off[1]), gx = now[0] + bx - ball[0], gz = now[2] + bz - ball[2], rise = plan.y - 0.09, k = rooted;
        goal[0] = mix(now[0], mix(gx, plan.x, k), near); goal[2] = mix(now[2], mix(gz, plan.z - 0.03, k), near);
        goal[1] = now[1] - (sink + (p.drop || 0)) * near + mix(p.under?.[i] || 0, 0, k) * near;
        goal[1] = mix(goal[1], rest[foot][1] + rise, k * near);
        if (k > 0.01) turn = [blend(spin[foot], times(about(0, plan.yaw, 0), about(-plan.pitch, 0, 0)), k * near), blend(spin[at[`ball_${s_}`]], times(about(0, plan.yaw, 0), about(-plan.pitch - plan.toe, 0, 0)), k * near)];
      }
      if (frames && own > 0.01) { const a = spot(frames[i ? 12 : 9], HERO.rig.pivot[i ? 12 : 9]), k = own * (1 - (p.air || 0)); [a[0], (a[1] - 0.09) * 1.05 + rest[foot][1], a[2]].forEach((v, j) => { goal[j] = mix(goal[j], v, k); }); }
      return { thigh, calf, foot, ball: at[`ball_${s_}`], goal, turn };
    });
    // 다리가 닿지 않으면 골반이 내려온다
    const long = (Math.hypot(...this.offset[goals[0].calf]) + Math.hypot(...this.offset[goals[0].foot])) * 0.997;
    let low = 0;
    if (near > 0.3) goals.forEach(({ thigh, goal }, i) => { if (rooted < 0.5 && !this.pins[i].on) return; const h = joint[thigh], flat = Math.hypot(goal[0] - h[0], goal[2] - h[2]); low = Math.max(low, h[1] - goal[1] - Math.sqrt(Math.max(0.2, long * long - flat * flat))); });
    if (low > 0) { move = [move[0], move[1] - Math.min(low, 0.2) * near, move[2]]; chain(); }
    for (const { thigh, calf, foot, ball, goal, turn } of goals) {
      const keep = [spin[foot], spin[ball]];
      this.bend(thigh, calf, foot, goal);
      [spin[foot], spin[ball]] = turn || keep;
      joint[ball] = plus(joint[foot], spun(spin[foot], this.offset[ball]));
    }
    // 두 손: 옮겨 온 자세의 손목이 있던 자리로 가져간다
    if (p.hands || frames) ["l", "r"].forEach((s_, i) => {
      const hand = p.hands?.[i] || (frames && p.ride > 0.02 ? handlebar(p, i ? -1 : 1, p.ride) : null);
      if (!hand) return;
      const goal = hand.at, k = Math.min(1, hand.want), wrist = at[`hand_${s_}`], was = joint[wrist];
      for (let t = hand.fist ? 3 : 1; t > 0; t--) {
        const palm = hand.fist ? spun(spin[at[`lowerarm_${s_}`]], this.palm[i]) : [0, 0, 0];
        this.bend(at[`upperarm_${s_}`], at[`lowerarm_${s_}`], wrist, was.map((v, j) => mix(v, goal[j] - palm[j], k)));
      }
      const first = wrist + 1, q = spin[at[`lowerarm_${s_}`]];
      spin[wrist] = blend(spin[wrist], q, k);
      for (let b = first; b < n && this.finger[b]; b++) { spin[b] = times(spin[parent[b]], local[b]); joint[b] = plus(joint[parent[b]], spun(spin[parent[b]], this.offset[b])); }
    });
    for (let b = 0; b < n; b++) this.values.set(write(times(spin[b], this.lower[b]), joint[b], this.bind[b]), b * 12);
    const F = (name) => write(spin[at[name]], joint[at[name]], rest[at[name]]);
    this.frames = [["pelvis", "spine_03", "Head", "upperarm_l", "lowerarm_l", "upperarm_r", "lowerarm_r"].map(F)];
  }

  // 두 마디(upper, fore)를 굽혀 끝마디를 goal로 가져간다. 굽는 쪽은 지금 자세를 따른다
  bend(upper, fore, end, goal) {
    const { spin, joint, offset } = this, from = joint[upper], A = Math.hypot(...offset[fore]), B = Math.hypot(...offset[end]), to = less(goal, from), far = Math.hypot(...to) || 1e-6, dir = to.map((v) => v / far), long = hold(far, Math.abs(A - B) + 0.01, (A + B) * 0.9992);
    const line = unit(less(joint[end], from)), knee = less(joint[fore], from), off = plus(knee, line, -dot(knee, line)), q = toward(line, dir), side = Math.hypot(...off) > 1e-4 ? unit(spun(q, off)) : unit(cross([1, 0, 0], dir)), a = (A * A - B * B + long * long) / (2 * long), h = Math.sqrt(Math.max(0, A * A - a * a));
    const mid = plus(plus(from, dir, a), side, h), tip = plus(from, dir, long), turned = times(q, spin[upper]), lower_ = times(q, spin[fore]);
    spin[upper] = even(times(toward(unit(spun(turned, offset[fore])), unit(less(mid, from))), turned));
    spin[fore] = even(times(toward(unit(spun(lower_, offset[end])), unit(less(tip, mid))), lower_));
    joint[fore] = mid;
    joint[end] = tip;
  }
}
