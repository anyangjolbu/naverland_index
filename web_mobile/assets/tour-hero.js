// 3D 임장에서 내가 조종하는 사람: 어깨가 벌어진 근육질의 남자. 몸에 붙는 티에 짧은 재킷, 카고바지, 목이 높은 운동화.
// 몸과 옷과 동작은 scripts/build_hero.py 로 묶은 tour/hero.bin 에서 읽는다(CC0, Quaternius). 걷고 뛰고 뛰어오르는 것은 그 동작을 섞고,
// 주먹과 겨눔도 그 동작이다. 발차기와 퀵보드의 다리만 행인과 같은 뼈대(tour-body.js)의 자세를 옮겨 온다. 만화처럼 끊어지는 명암과 외곽선으로 그린다.
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, FloatType, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, NearestFilter, RGBAFormat, ShaderMaterial, SRGBColorSpace, Vector3 } from "./vendor/three.js?v=188c";
import { air, dress } from "./tour-air.js?v=20261225songpa";
import { blob, flatShadow, posed, rigOf, spot } from "./tour-body.js?v=20261225songpa";
import { ease, Herd, mix } from "./tour-mold.js?v=20261225songpa";
import { soon } from "./tour-tier.js?v=20261225songpa";
import { rgb } from "./tour-world.js?v=20261225songpa";

// 팔을 내린 기본 자세에서의 어깨, 팔꿈치, 손목. hero.bin의 rest와 같다
export const HERO = { rig: rigOf([0.212, 1.4755, -0.0654], [0.3242, 1.2511, -0.0771], [0.429, 1.0347, -0.0384]) };

// ── 자료 ────────────────────────────────────────────────────

let kept = null;
export const fetchHero = () => (kept ||= Promise.all([
  fetch(new URL("./tour/hero.bin?v=20261225y", import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
  new Promise((done, fail) => { const picture = new Image(); picture.onload = () => done(picture); picture.onerror = () => fail(new Error("hero.webp")); picture.src = new URL("./tour/hero.webp?v=20261225y", import.meta.url).href; }),
]).then(([raw, picture]) => ({ ...unpack(raw), picture })).catch((e) => { kept = null; throw e; }));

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

const GAITS = ["walk", "jog", "sprint"], TURN = Math.PI * 2, LEAP = [6, 27, 0.717]; // 뛰어오르는 동작에서 발이 떨어지고 닿는 장면, 제자리에서 뛸 때 떠 있는 시간(초)
const share = (speed) => { const run = ease(1.5, 3.4, speed), dash = ease(4.6, 7.2, speed); return [1 - run, run * (1 - dash), dash]; };

// ── 색 ──────────────────────────────────────────────────────

const BONES_HEAD = (n) => /* glsl */ `
attribute vec4 aJoint, aWeight, aTag; attribute vec2 aUv;
uniform sampler2D uBones; uniform vec4 uHide, uMood; uniform vec3 uSway; // uMood: 감은 눈, 찌푸림, 미소, 곁눈질
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm;
mat4x3 boneAt(float b) { int o = int(b + .5) * 3; vec4 r0 = texelFetch(uBones, ivec2(o, 0), 0), r1 = texelFetch(uBones, ivec2(o + 1, 0), 0), r2 = texelFetch(uBones, ivec2(o + 2, 0), 0); return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w); }
mat4x3 skinAt() { return boneAt(aJoint.x) * aWeight.x + boneAt(aJoint.y) * aWeight.y + boneAt(aJoint.z) * aWeight.z + boneAt(aJoint.w) * aWeight.w; }
uniform float uTime;`;
const MOVE = /* glsl */ `
vec3 rest_ = position * ${(32767 / 16000).toFixed(6)};
if (rest_.z > .03 && rest_.y > 1.6 && rest_.y < 1.78) { // 눈썹과 입가의 표정
  float s = sign(rest_.x), b = abs(rest_.x), brow = aTag.x * 255. > 1.5 && aTag.x * 255. < 2.5 ? 1. : 0.;
  rest_.y += brow * uMood.y * mix(-.0055, .0015, smoothstep(.008, .055, b)); rest_.x -= brow * s * uMood.y * .002;
  if (aTag.x < .002) { vec2 m = vec2(b - .026, rest_.y - 1.638) / vec2(.014, .01); float k = exp(-dot(m, m)) * uMood.z; rest_ += vec3(s * .0015, .0034, -.0008) * k; }
}
mat4x3 skin = skinAt(); transformed = skin * vec4(rest_, 1.); vRest = rest_; vUv2 = aUv; vShine = aTag.z; vPart = floor(aTag.x * 255. + .5); vArm = smoothstep(.2, .3, abs(rest_.x));
{ float k = aTag.y; k *= k; transformed += uSway * k; transformed += (skin * vec4(normal, 0.)) * k * .012 * length(uSway) * 8. * sin(uTime * 17. + rest_.x * 13. + rest_.y * 9.); }`; // 옷자락과 머리카락은 늦게 따라온다

const HEAD = /* glsl */ `
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm;
uniform sampler2D uSkin; uniform vec4 uHide, uMood; float hairy = 0., gloss = 0., flesh = 0., still = 0.;
float seam(float d, float w, float px) { return 1. - smoothstep(w, w + px, abs(d)); }`;
const hide = (gone) => /* glsl */ `
int part = int(vPart + .5);
if (${gone}) discard;
if ((part == 0 || part == 9) && abs(vRest.x) > .712 && (vRest.x > 0. ? uHide.x : uHide.y) > .5) discard; // 총을 쥔 손은 따로 그린다`;
const COLOR = /* glsl */ `${hide("uHide.z > .5 && (vArm < .5 || uHide.z > 1.5)")} // 1인칭에서는 두 팔만 보이거나(1), 그림자만 남는다(2)
vec3 p = vRest, c; p.y -= .02;
float a = abs(p.x), px = length(fwidth(p)) * .6;
if (part == 0) {
  c = texture2D(uSkin, vUv2).rgb;
  c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .82) * vec3(1.5, 1.42, 1.4);
  c = min(c, vec3(.86, .66, .55));
  if (p.y > 1.7 && a < .1) c = mix(c, ${rgb("#2A1E1A")}, smoothstep(1.735, 1.755, p.y + .35 * max(0., -p.z)) * .85); // 머리카락 밑의 두피
  flesh = 1.; gloss = 1.;
} else if (part == 1) {
  vec2 e = vUv2 - .5, o = e; e.x -= uMood.w; float r = length(e);
  c = mix(vec3(.80, .78, .76), vec3(.52, .47, .47), smoothstep(.1, .24, r));
  vec3 iris = mix(${rgb("#8A5327")}, ${rgb("#2E160B")}, smoothstep(-.09, .08, e.y * -1.)); // 위는 그늘지고 아래는 맑다
  c = mix(c, iris, smoothstep(.112, .104, r));
  c = mix(c, vec3(.02, .012, .01), max(smoothstep(.048, .042, r), smoothstep(.09, .1, r) * smoothstep(.116, .108, r)));
  c = mix(c, vec3(1.3), smoothstep(.026, .02, length(e - vec2(.035, -.042))));
  c *= mix(.55, 1., smoothstep(-.11, -.05, o.y));
  float lid = o.y - mix(-.2, .1, uMood.x) - .9 * o.x * o.x; // 눈꺼풀이 위에서 내려온다
  float shut = smoothstep(.006, -.006, lid); c = mix(c, vec3(.40, .22, .15), shut); flesh = shut; c = mix(c, vec3(.03, .015, .012), smoothstep(.022, .014, abs(lid)) * step(.02, uMood.x));
  still = 1. - shut;
} else if (part == 2) { c = ${rgb("#1C1310")}; still = .6; }
else if (part == 3) { c = mix(${rgb("#100C0B")}, ${rgb("#34261F")}, smoothstep(.35, .8, vUv2.x)); hairy = 1.; }
else if (part == 4) {
  c = ${rgb("#2A2D34")};
  float neck = length((p.xz - vec2(0., .0)) * vec2(1., .8));
}
else if (part == 5) {
  c = ${rgb("#454B59")};
  float out_ = a - .115; // 바깥 옆선과 주머니
  c = mix(c, ${rgb("#1D2028")}, .75 * seam(p.z + .036, .0012, px) * step(.13, a) * step(.1, p.y));
  if (a > .128 && p.y > .585 && p.y < .79) { vec2 q = abs(vec2(p.z + .035, p.y - .688)) - vec2(.05, .087); float box = max(q.x, q.y); c = mix(c, ${rgb("#1D2028")}, .8 * seam(box, .0014, px)); c = mix(c, ${rgb("#1D2028")}, .8 * seam(p.y - .742, .0014, px) * step(box, 0.)); c = mix(c, ${rgb("#C8923C")}, step(length(vec2(p.z + .035, p.y - .752)), .006)); }
  c *= mix(.72, 1., smoothstep(.105, .15, p.y));
}
else if (part == 6) {
  float raglan = a - .238 + .6 * (p.y - 1.29); // 목에서 겨드랑이로 비스듬히 달린 소매
  c = mix(${rgb("#ECE8DF")}, ${rgb("#222D48")}, smoothstep(-px, px, raglan) * step(1.29, p.y));
  c = mix(c, ${rgb("#D09A3E")}, step(1.29, p.y) * smoothstep(.004 + px, .004, abs(raglan)));
  if (p.z < -.02 && p.y > 1.12 && p.y < 1.34) { float v_ = p.y - 1.17 - a * .75; c = mix(c, ${rgb("#222D48")}, smoothstep(px, -px, abs(v_ - .05) - .011) * step(a, .115)); c = mix(c, ${rgb("#D09A3E")}, smoothstep(px, -px, abs(v_ - .02) - .0045) * step(a, .115)); } // 등판의 꺾인 두 줄
  float rib = .82 + .18 * smoothstep(.2, .5, abs(fract((a > .3 ? atan(p.y - 1.455, p.z + .07) * 14. : (atan(p.x, p.z) * 26.))) - .5) * 2.);
  if (a > .386 || p.y < .945 || (p.y > 1.512 && a < .13)) c = ${rgb("#1B2338")} * mix(1., rib, smoothstep(.004, .001, px)); // 시보리
  c = mix(c, ${rgb("#D09A3E")}, max(seam(a - .386, .0022, px) * step(.3, a), seam(p.y - .945, .0022, px) * step(a, .3)));
  if (!gl_FrontFacing) c = ${rgb("#A94A26")}; // 안감
}
else if (part == 7) {
  float top = .033 + .008 * smoothstep(.09, .14, p.z);
  float y = vRest.y;
  c = ${rgb("#ECE8DF")};
  if (y > top) c = y > .15 ? ${rgb("#22304F")} : ${rgb("#2A2D34")};
  if (y > top && p.z > .085) c = ${rgb("#ECE8DF")};
  c = mix(c, ${rgb("#D09A3E")}, seam(y - .15, .0035, px));
  if (y > .07 && p.z > -.06 && p.z < .07 && abs(a - .122) < .024) c = mix(c, ${rgb("#ECE8DF")}, smoothstep(.34, .22, abs(fract((p.z - y * .8) * 48.) - .5))); // 끈
  if (y < .011) c = ${rgb("#22304F")};
}
else if (part == 8) { c = ${rgb("#4A2E1E")}; if (p.z > .06 && a < .026) { c = ${rgb("#D8B25A")}; gloss = 2.; if (a < .017 && abs(p.y - .985) < .009) c = ${rgb("#4A2E1E")}; } }
else { c = ${rgb("#1E2026")}; c = mix(c, ${rgb("#D09A3E")}, seam(a - .722, .003, px)); }
diffuseColor.rgb = c;`;

// 만화처럼 끊어지는 명암: 햇빛을 두 단으로 나누고, 그늘은 살은 붉게 옷은 푸르게 물들인다. 옴폭한 곳(vShine)은 먼저 그늘지고, 남이 드리운 그림자(shade)는 그대로 받는다
const LIGHT = `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), half_ = normalize(v + uSun);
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
  if (gloss > 1.5) outgoingLight += uSunColor * shade * .16 * smoothstep(.88, .92, dot(n, half_));
  if (hairy > .5) { vec3 along = normalize(vec3(0., .55, 1.) - n * dot(n, vec3(0., .55, 1.))); float s = dot(along, half_); outgoingLight += (uSunColor * shade * .026 + uHorizon * .02) * vec3(1., .82, .68) * mix(.3, 1., smoothstep(-.05, .06, vRest.z)) * smoothstep(.945, .97, 1. - s * s + (vUv2.x - .6) * .12); } }`; // 머리에 띠처럼 걸리는 윤기

const INK = /* glsl */ `part == 0 ? vec3(.10, .032, .02) : part == 3 || part == 2 ? vec3(.008, .005, .004) : part == 6 ? vec3(.035, .036, .05) : part == 7 ? vec3(.02, .02, .026) : vec3(.008, .009, .014)`;

// ── 사람 ────────────────────────────────────────────────────

const PROC = { pelvis: 0, spine_03: 1, Head: 2, clavicle_l: 1, clavicle_r: 1, upperarm_l: 3, lowerarm_l: 4, hand_l: 4, upperarm_r: 5, lowerarm_r: 6, hand_r: 6, thigh_l: 7, calf_l: 8, foot_l: 9, ball_l: 13, thigh_r: 10, calf_r: 11, foot_r: 12, ball_r: 14 };

export class Hero {
  constructor(data) {
    const { bones, parent, bind, rest, lower, mesh, clips, picture } = data, n = bones.length;
    Object.assign(this, { names: bones, parent, bind, rest, lower, clips, n, frames: [] });
    this.at = Object.fromEntries(bones.map((name, i) => [name, i]));
    this.offset = rest.map((v, i) => (parent[i] < 0 ? v : less(v, rest[parent[i]])));
    this.finger = bones.map((name) => /^(index|middle|ring|pinky|thumb)/.test(name));
    this.fist = Array.from({ length: n }, (_, b) => this.key(clips.fist, 0, b));
    this.limb = this.names.map((name) => /pelvis|thigh|calf|foot|ball/.test(name));
    this.wide = n * 3;
    this.values = new Float32Array(this.wide * 4);
    this.bones = new DataTexture(this.values, this.wide, 1, RGBAFormat, FloatType);
    this.bones.magFilter = this.bones.minFilter = NearestFilter;
    this.skin = soon(new CanvasTexture(picture));
    Object.assign(this.skin, { flipY: false, colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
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
    const uniforms = { uBones: { value: this.bones }, uSway: { value: this.sway }, uHide: this.hide, uMood: this.mood, uSkin: { value: this.skin } }, head = BONES_HEAD(n);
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
    // 외곽선: 같은 몸을 조금 부풀려 뒷면만 그린다. 멀어져도 화면에서 비슷한 굵기로 보인다. side 1은 뒷면(BackSide)이다
    this.line = own(new InstancedMesh(this.herd.mesh.geometry, new ShaderMaterial({
      side: 1, uniforms: { ...uniforms, uTime: air.uTime, uNight: air.uNight },
      vertexShader: `${head}
        void main() {
          vec3 transformed; ${MOVE}
          vec3 out_ = normalize(mat3(instanceMatrix) * (mat3(skin) * normal)), at = (instanceMatrix * vec4(transformed, 1.)).xyz;
          float far = -(viewMatrix * vec4(at, 1.)).z, thin = vPart < .5 && rest_.z > .03 && rest_.y > 1.58 ? .35 : vPart > .5 && vPart < 1.5 ? 0. : vPart > 1.5 && vPart < 2.5 ? .2 : 1.; // 얼굴 안쪽에는 선이 서지 않게
          at += out_ * .0019 * clamp(far / 3., .35, 4.) * thin;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
          gl_Position.z += .0011 * gl_Position.w * clamp(3. / far, .2, 2.); // 살짝 뒤로 물려 안쪽의 잔선을 숨긴다
        }`,
      fragmentShader: `uniform float uNight; uniform vec4 uHide; varying vec3 vRest; flat varying float vPart; varying float vArm;
        void main() { ${hide("uHide.z > .5")}
          if (part == 1) discard;
          gl_FragColor = vec4((${INK}) * (1. - .7 * uNight), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }), 1));
    this.group = [this.herd.mesh, this.line, this.shadow, this.blob];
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
    this.blob.count = this.shadow.count = this.line.count = this.herd.mesh.count;
    this.bones.needsUpdate = true;
  }

  pose(p) {
    const { at, parent, rest, n } = this, own = this.own, free = 1 - own, s = this.stroll(p), local = s.spin, near = (1 - this.up) * free, rooted = this.stand * (1 - this.acting * this.plant);
    let move = s.move;
    const frames = own > 0.001 ? posed(p, HERO.rig) : null;
    // 쏠림, 고개, 내려선 무릎은 동작 위에 얹는다
    const [ahead, side] = p.lean || [0, 0], sink = p.sink || 0, look = p.look || 0, add = (name, x, y, z) => { local[at[name]] = times(about(x, y, z), local[at[name]]); };
    const sway = (p.side || 0) * (1 - this.stand) * free, [tx, ty, tz] = p.twist || [0, 0, 0], tilt = (p.tilt || 0) * (p.aim || 0); // 겨눈 채 옆으로 걸으면 골반만 가는 쪽으로 돈다
    add("pelvis", 0, sway, 0);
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
      const w = HERO.rig.wrist, hand = p.hands?.[i] || (frames && p.ride > 0.02 ? { at: spot(frames[i ? 6 : 4], [i ? -w[0] : w[0], w[1], w[2]]), want: p.ride } : null);
      if (!hand) return;
      const goal = hand.at, k = Math.min(1, hand.want), wrist = at[`hand_${s_}`], was = joint[wrist];
      this.bend(at[`upperarm_${s_}`], at[`lowerarm_${s_}`], wrist, was.map((v, j) => mix(v, goal[j], k)));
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
