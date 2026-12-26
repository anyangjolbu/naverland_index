// 3D 임장에서 내가 조종하는 사람: 어깨가 벌어진 근육질의 서른 살 안팎 한국 남자. 몸에 붙는 티에 청바지, 목이 짧은 구두.
// 몸과 살갗과 옷은 scripts/build_man.py 가 MakeHuman의 CC0 자료로 빚어 tour/hero.bin 과 그림 두 장에 담는다. 동작은 Quaternius의 CC0 동작이다. 걷고 뛰고 뛰어오르는 것은 그 동작을 섞고,
// 주먹과 겨눔도 그 동작이다. 발차기와 퀵보드의 다리만 행인과 같은 뼈대(tour-body.js)의 자세를 옮겨 온다. 살은 빛이 번지고, 머리카락은 결을 따라 빛난다.
import { BufferAttribute, BufferGeometry, CanvasTexture, DataTexture, FloatType, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, NearestFilter, RGBAFormat } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261226inside2";
import { blob, flatShadow, posed, rigOf, spot } from "./tour-body.js?v=20261226inside2";
import { ease, Herd, mix } from "./tour-mold.js?v=20261226inside2";
import { easel, soon, tier } from "./tour-tier.js?v=20261226inside2";

// 팔을 내린 기본 자세에서의 어깨, 팔꿈치, 손목. hero.bin의 rest와 같다
export const HERO = { rig: rigOf([0.222, 1.498, -0.0284], [0.3147, 1.2305, -0.0416], [0.401, 0.9711, 0.0024]) };

// 퀵보드 손잡이를 쥔 손(s: 왼쪽 1, 오른쪽 -1). 탈것이 기울면 같이 기운다
const BAR = [0.21, 1.082, 0.372];
export function handlebar({ bank = 0 }, s, want) {
  const c = Math.cos(bank), n = Math.sin(bank);
  return { at: [BAR[0] * s * c - BAR[1] * n, BAR[1] * c + BAR[0] * s * n, BAR[2]], want, fist: true };
}

// ── 자료 ────────────────────────────────────────────────────

let kept = null;
const picture = (name) => new Promise((done, fail) => { const p = new Image(); p.onload = () => done(p); p.onerror = () => fail(new Error(name)); p.src = new URL(`./tour/${name}?v=20261226inside2`, import.meta.url).href; });
export const fetchHero = () => (kept ||= Promise.all([
  fetch(new URL("./tour/hero.bin?v=20261226inside2", import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }),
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

const GAITS = ["walk", "jog", "sprint"], TURN = Math.PI * 2, LEAP = [6, 27, 0.717]; // 뛰어오르는 동작에서 발이 떨어지고 닿는 장면, 제자리에서 뛸 때 떠 있는 시간(초)
const share = (speed) => { const run = ease(1.5, 3.4, speed), dash = ease(4.6, 7.2, speed); return [1 - run, run * (1 - dash), dash]; };

// ── 색 ──────────────────────────────────────────────────────

// 겉면의 갈래: 0 살, 1 눈, 2 눈썹, 3 머리카락, 4 속눈썹, 5 옷, 6 구두. aTag는 갈래, 손인 정도, 그늘, 팔인 정도
const BONES_HEAD = (eyes, far) => /* glsl */ `
attribute vec4 aJoint, aWeight, aTag; attribute vec3 aBlink, aFrown, aSmile; attribute vec2 aUv;
uniform sampler2D uBones; uniform vec4 uHide, uMood; // uMood: 감은 눈, 찌푸림, 미소, 곁눈질
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm, vHand;
mat4x3 boneAt(float b) { int o = int(b + .5) * 3; vec4 r0 = texelFetch(uBones, ivec2(o, 0), 0), r1 = texelFetch(uBones, ivec2(o + 1, 0), 0), r2 = texelFetch(uBones, ivec2(o + 2, 0), 0); return mat4x3(r0.x, r1.x, r2.x, r0.y, r1.y, r2.y, r0.z, r1.z, r2.z, r0.w, r1.w, r2.w); }
mat4x3 skinAt() { return boneAt(aJoint.x) * aWeight.x + boneAt(aJoint.y) * aWeight.y + boneAt(aJoint.z) * aWeight.z + boneAt(aJoint.w) * aWeight.w; }
vec3 restAt() {
  vec3 r = position * ${(32767 / 16000).toFixed(6)} + (aBlink * uMood.x + aFrown * uMood.y + aSmile * uMood.z) * ${far.toFixed(6)};
  if (aTag.x * 255. > .5 && aTag.x * 255. < 1.5) { vec3 e = r.x > 0. ? vec3(${eyes[0]}) : vec3(${eyes[1]}); r -= e; float c = cos(uMood.w), s = sin(uMood.w); r = vec3(c * r.x + s * r.z, r.y, c * r.z - s * r.x) + e; } // 눈알은 제자리에서 돈다
  return r;
}`;
const MOVE = /* glsl */ `
vec3 rest_ = restAt(); mat4x3 skin = skinAt(); transformed = skin * vec4(rest_, 1.);
vRest = rest_; vUv2 = aUv; vShine = aTag.z; vPart = floor(aTag.x * 255. + .5); vHand = aTag.y; vArm = aTag.w;`;

const HEAD = /* glsl */ `
varying vec3 vRest; varying vec2 vUv2; varying float vShine; flat varying float vPart; varying float vArm, vHand;
uniform sampler2D uSkin, uFine; uniform vec4 uHide, uMood; int part; vec3 grain;`;
const hide = (gone) => /* glsl */ `
part = int(vPart + .5);
if (${gone}) discard;
if (part == 0 && vHand > .5 && (vRest.x > 0. ? uHide.x : uHide.y) > .5) discard; // 총을 쥔 손은 따로 그린다`;
const COLOR = /* glsl */ `${hide("uHide.z > .5 && (vArm < .5 || uHide.z > 1.5)")} // 1인칭에서는 두 팔만 보이거나(1), 그림자만 남는다(2)
vec4 ink = texture2D(uSkin, vUv2); grain = texture2D(uFine, vUv2).rgb;
if (part == 2 || part == 3 || part == 4) { float sharp = (ink.a - .42) / max(fwidth(ink.a), .02) + .5; if (sharp < .5) discard; }
vec3 c = ink.rgb;
c *= c * (c * .305306011 + .682171111) + .012522878; // 그림은 눈에 보이는 밝기로 적혀 있다
if (part == 0) c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .86) * vec3(.9, .9, .92);
else if (part == 1) c = mix(vec3(dot(c, vec3(.4, .5, .1))), c, .55) * .9;
else if (part == 2) c = c * .5;
else if (part == 3) c = c * vec3(1.15, 1., .9);
else if (part == 4) c = vec3(.012, .009, .008);
diffuseColor.rgb = c;
open = grain.b * mix(.35, 1., smoothstep(.1, .85, vShine));
sunny = mix(.8, 1., smoothstep(.0, .5, vShine));
{ // 땀구멍과 천의 올을 겉면의 기울기로
  vec3 face_ = normalize((vec4(normalize(vNormal), 0.) * viewMatrix).xyz) * (gl_FrontFacing ? 1. : -1.);
  vec3 px = dFdx(vAt), py = dFdy(vAt); vec2 ux = dFdx(vUv2), uy = dFdy(vUv2);
  vec3 r1 = cross(py, face_), r2 = cross(face_, px), T = r1 * ux.x + r2 * uy.x, B = r1 * ux.y + r2 * uy.y;
  float l = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  vec2 g = (grain.xy * 2. - 1.) * (part == 0 ? .5 : part == 5 ? 1. : 0.);
  bent = normalize(face_ + (T * g.x - B * g.y) * l);
}`;

// 사람다운 빛: 살은 그늘의 가장자리로 붉은빛이 번지고 기름기가 돌며, 머리카락은 결을 따라, 구두와 눈은 또렷하게 빛난다
const LIGHT = (eyes) => /* glsl */ `{ vec3 v = normalize(cameraPosition - vAt), n = normalize((vec4(normal, 0.) * viewMatrix).xyz), h = normalize(v + uSun);
  float facing = dot(n, uSun), nv = max(dot(n, v), 0.), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.), whole = max(dot(uSunColor, vec3(.333)), 1e-3);
  float shade = facing > .02 ? clamp(dot(sunHit, vec3(.333)) / (whole * max(facing, .02)), 0., 1.) : 0., skim = pow(1. - nv, 5.);
  outgoingLight *= mix(1.3, 1., max(smoothstep(0., .3, facing) * shade, uNight)); // 그늘에서도 사람은 배경보다 조금 밝게 선다
  outgoingLight *= mix(1., .82 + .28 * n.y, uNight); outgoingLight /= 1. + .9 * uNight * dot(outgoingLight, vec3(.333)); // 가로등은 위에서 비추고, 바로 밑에서도 살이 하얗게 날아가지 않는다
  vec3 sky = mix(uHorizon * .5, uHorizon, clamp(n.y * .5 + .5, 0., 1.));
  if (part == 0) {
    outgoingLight += diffuseColor.rgb * RECIPROCAL_PI * uSunColor * shade * smoothstep(.02, .1, facing) * vec3(.34, .09, .04) * exp(-3.5 * max(facing, 0.));
    float f = .028 + .97 * pow(1. - vh, 5.);
    outgoingLight += uSunColor * shade * max(facing, 0.) * f * (pow(nh, 22.) * 1.1 + pow(nh, 90.) * 1.6) * grain.b;
    outgoingLight += sky * (.012 + .16 * skim) * open;
  } else if (part == 1) {
    outgoingLight *= mix(.5, 1., smoothstep(.0065, -.001, vRest.y - (vRest.x > 0. ? vec3(${eyes[0]}) : vec3(${eyes[1]})).y));
    outgoingLight += uSunColor * shade * pow(nh, 420.) * 1.2 + sky * (.03 + .25 * skim);
  } else if (part == 3 || part == 2) {
    vec3 along = normalize(vec3(0., .5, 1.) - n * dot(n, vec3(0., .5, 1.))); float s = dot(along, h), t = dot(along, normalize(h + n * .25));
    outgoingLight += (uSunColor * shade * max(facing + .2, 0.) * (pow(max(1. - s * s, 0.), 70.) * .012 + vec3(1., .85, .75) * pow(max(1. - t * t, 0.), 16.) * .008) + sky * .012) * (part == 3 ? 1. : .2) * smoothstep(.0, .1, ink.g);
  } else if (part == 5) outgoingLight += (diffuseColor.rgb * .5 + .02) * sky * skim * open * smoothstep(.3, .9, vShine); // 천의 보풀에 걸리는 빛
  else if (part == 6) outgoingLight += uSunColor * shade * max(facing, 0.) * pow(nh, 40.) * .12 + sky * (.015 + .12 * skim);
}`;

// ── 사람 ────────────────────────────────────────────────────

const PROC = { pelvis: 0, spine_03: 1, Head: 2, clavicle_l: 1, clavicle_r: 1, upperarm_l: 3, lowerarm_l: 4, hand_l: 4, upperarm_r: 5, lowerarm_r: 6, hand_r: 6, thigh_l: 7, calf_l: 8, foot_l: 9, ball_l: 13, thigh_r: 10, calf_r: 11, foot_r: 12, ball_r: 14 };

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

export class Hero {
  constructor(data) {
    const { bones, parent, bind, rest, lower, mesh, clips, picture, fine, eye, mood } = data, n = bones.length;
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
    const paint = (picture, wide) => Object.assign(soon(new CanvasTexture(fitted(picture, wide))), { flipY: false, anisotropy: 4, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
    this.skin = paint(picture, tier.body);
    this.fine = paint(fine, tier.body / 2);
    this.reset();

    const geometry = () => {
      const g = new BufferGeometry(), put = (name, key, size, norm) => g.setAttribute(name, new BufferAttribute(mesh[key], size, norm));
      put("position", "at", 4, true); put("normal", "normal", 4, true); put("aUv", "uv", 2, true); put("aJoint", "joint", 4, false); put("aWeight", "weight", 4, true); put("aTag", "tag", 4, true); put("aBlink", "blink", 4, true); put("aFrown", "frown", 4, true); put("aSmile", "smile", 4, true);
      g.setIndex(new BufferAttribute(mesh.index, 1));
      return g;
    };
    this.hide = { value: [0, 0, 0, 0] };
    this.mood = { value: [0, 0, 0, 0] };
    const uniforms = { uBones: { value: this.bones }, uHide: this.hide, uMood: this.mood, uSkin: { value: this.skin }, uFine: { value: this.fine } }, eyes = eye.map((e) => e.map((v) => v.toFixed(5)).join(", ")), head = BONES_HEAD(eyes, mood);
    const material = dress(new MeshLambertMaterial(), "hero", { uniforms, vertexHead: head, vertex: MOVE, head: HEAD, color: COLOR, light: LIGHT(eyes) }), move = material.onBeforeCompile;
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

  reset() { Object.assign(this, { act: null, acting: 0, plant: 0, acted: null, from: null, done: "", since: 1, tick: 0, look: { wait: 2, shut: 0, turn: 1, to: 0 }, own: 0, clock: 0, up: 0, flown: 0, gone: 9, grip: 0, pace: 0, stand: 1, pins: [0, 1].map(() => ({ on: false, x: 0, y: 0, off: [0, 0] })), was: null }); }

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
    this.was = { x: me.x, y: me.y };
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
    m[2] = drift(m[2], hard ? -0.5 : 0.22 * (1 - busy), 5, dt);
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
