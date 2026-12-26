// 비 오는 날: 눈 둘레에 떨어지는 빗줄기와 바닥에 튀는 물방울. 젖은 길에 비치는 빛은 tour-air.js의 rained가, 흐린 하늘은 Air.set이 맡는다.
// 빗줄기의 자리는 그래픽 장치가 시각만 보고 셈하므로 프로세서는 거의 하는 일이 없다. 비는 눈을 따라다니는 상자 안에만 있고, 상자를 나간 줄기는 맞은편에서 다시 들어온다.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, Mesh, MeshLambertMaterial, ShaderMaterial } from "./vendor/three.js?v=188c";
import { AIR, air, dress, roofs } from "./tour-air.js?v=20261226inside11";
import { Herd } from "./tour-mold.js?v=20261226inside11";
import { tier } from "./tour-tier.js?v=20261226inside11";

const STREAKS = [1200, 2600, 4000, 9000], DROPS = [0, 260, 420, 1000]; // 기기 단계마다 빗줄기와 물방울의 수
const LIFE = 0.24, REACH = 15; // 물방울이 튀는 시간(초), 물방울을 놓는 거리(m)

const LAMP = /* glsl */ `
vec3 lampBy(vec3 p) { // 그 자리의 등불
  vec2 q = (vec2(p.x, -p.z) - uLampBox.xy) / uLampBox.z;
  if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return vec3(0.);
  vec3 l = textureLod(uLamps, q, 0.).rgb;
  return l * l * uNight;
}`;

const UNDER = `uniform sampler2DShadow uRoof; uniform mat4 uRoofAt[2];\n${roofs("uRoof", "uRoofAt")}`;

const FALL = /* glsl */ `
attribute vec4 aSeed;
uniform float uClose, uFine;
varying vec3 vTint; varying vec2 vEdge; varying float vThin;
${LAMP}
${UNDER}
void main() {
  vec3 room = vec3(18., 12., 18.), drop = vec3(1.5, -8.6 - 2.2 * aSeed.w, -1.1);
  vec3 p = mod(aSeed.xyz * room + drop * uTime - cameraPosition, room) - room * .5 + cameraPosition;
  vec3 look = p - cameraPosition; float far = length(look);
  float wide = max(.0022, far * uFine * .9); // 화소보다 가는 줄기는 한 화소로 그리고 그만큼 옅게 한다
  vec3 way = normalize(drop), side = normalize(cross(way, look));
  vAt = p - way * position.y * (.26 + .16 * aSeed.w) + side * position.x * wide;
  vEdge = position.xy;
  vThin = .0022 / wide * smoothstep(uClose, uClose + 1., far) * smoothstep(9., 5.5, far) * (1. - max(roofOver(p), roofOver(p - way * .7))); // 천장에 막 닿은 줄기도 지운다
  vTint = uHorizon * mix(1.35, .8, uNight) + .05 + lampBy(vAt) * 2.2; // 가로등 곁을 지나는 비는 환하다
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;
const FALL_INK = /* glsl */ `
varying vec3 vTint; varying vec2 vEdge; varying float vThin;
void main() {
  gl_FragColor = vec4(vTint, .62 * smoothstep(.5, 1., uWet) * vThin * smoothstep(0., .25, vEdge.y) * smoothstep(1., .5, vEdge.y));
  if (gl_FragColor.a < .004) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SPLASH = /* glsl */ `
attribute vec4 aSpot;
varying vec2 vEdge; varying float vAge; varying vec3 vTint;
${LAMP}
${UNDER}
void main() {
  vAge = (uTime - aSpot.w) / ${LIFE.toFixed(2)};
  float size = vAge > 0. && vAge < 1. ? 1. - step(.5, roofOver(aSpot.xyz + vec3(0., .5, 0.))) : 0.;
  vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
  vAt = aSpot.xyz + (side * position.x * .05 + vec3(0., position.y * .042, 0.)) * size;
  vEdge = position.xy;
  vTint = uHorizon * mix(1.3, .8, uNight) + .04 + lampBy(vAt) * 2.;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;
const SPLASH_INK = /* glsl */ `
varying vec2 vEdge; varying float vAge; varying vec3 vTint;
void main() { // 바닥에서 벌어지는 작은 왕관. 가운데가 먼저 비고 끝이 흩어진다
  float r = length(vEdge * vec2(1., 1.15)), ring = exp(-pow((r - .12 - .7 * vAge) / .17, 2.)) * mix(.45, 1., smoothstep(.1, .75, abs(vEdge.x) + .2 * vEdge.y));
  gl_FragColor = vec4(vTint, smoothstep(.5, 1., uWet) * .5 * ring * (1. - vAge) * (1. - vAge) * smoothstep(1., .85, r));
  if (gl_FragColor.a < .01) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const ink = (vertex, fragment, uniforms = {}) => new ShaderMaterial({ uniforms: { ...air, ...uniforms }, vertexShader: `${AIR}\n${vertex}`, fragmentShader: `${AIR}\n${fragment}`, transparent: true, depthWrite: false, side: 2 });

function sheet(count, name) { // 네모 하나를 count번 그린다
  const g = Object.assign(new BufferGeometry(), { isInstancedBufferGeometry: true, instanceCount: count }), each = new InstancedBufferAttribute(new Float32Array(count * 4), 4); // 우리 three.js에는 InstancedBufferGeometry가 빠져 있지만 그리는 쪽은 이 표시를 본다
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute(name, each);
  return [g, each];
}

// ── 우산 ── 여덟 폭 우산 하나. 원점은 쥔 손이고, 펼친 지붕은 머리 뒤로 조금 기운다
function brolly() {
  const spots = [], turns = [], part = [], tip = 0.8, back = -0.13, rings = [[0, 0], [0.2, -0.022], [0.37, -0.082], [0.5, -0.18]], at = (k, i) => { const t = (i / 8) * Math.PI * 2, [r, y] = rings[k]; return [Math.cos(t) * r, tip + y + Math.sin(t) * r * 0.13, back + Math.sin(t) * r]; };
  const face = (a, b, c, p) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const v of [a, b, c]) { spots.push(...v); turns.push(...n.map((q) => q / l)); part.push(p); } };
  for (let i = 0; i < 8; i++) for (let k = 1; k < 4; k++) { const [a, b, c, d] = [at(k - 1, i), at(k - 1, i + 1), at(k, i + 1), at(k, i)]; if (k > 1) face(a, b, c, 1); face(a, c, d, 1); }
  const pole = (x, z, r, lo, hi, p) => { const corner = (i, y, f) => { const t = (i / 4) * Math.PI * 2; return [x + Math.cos(t) * r, y, z * f + Math.sin(t) * r]; }; for (let i = 0; i < 4; i++) { const [a, b, c, d] = [corner(i, lo, 0), corner(i, hi, 1), corner(i + 1, hi, 1), corner(i + 1, lo, 0)]; face(a, b, c, p); face(a, c, d, p); } };
  pole(0, back, 0.006, -0.02, tip + 0.045, 0); // 대
  pole(0, 0, 0.013, -0.11, 0.03, 0); // 손잡이
  const g = new BufferGeometry();
  for (const [name, list, n] of [["position", spots, 3], ["normal", turns, 3], ["aPart", part, 1]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
  return g;
}
const cloth = () => dress(new MeshLambertMaterial({ side: 2 }), "brolly", {
  vertexHead: "attribute vec4 aLuck; attribute float aPart; varying vec4 vCloth;", vertex: "vCloth = vec4(aLuck.rgb, aPart);", head: "varying vec4 vCloth;",
  color: "diffuseColor.rgb = vCloth.w > .5 ? vCloth.rgb * (gl_FrontFacing ? 1. : .62) : vec3(.035);",
});
// 검정과 남색이 절반이고, 비닐우산은 희끄무레하다
const HUES = [[0.012, 0.012, 0.014], [0.014, 0.014, 0.016], [0.02, 0.022, 0.026], [0.012, 0.02, 0.055], [0.016, 0.03, 0.075], [0.05, 0.054, 0.06], [0.4, 0.42, 0.44], [0.46, 0.47, 0.48], [0.27, 0.022, 0.026], [0.3, 0.22, 0.13], [0.06, 0.11, 0.075], [0.5, 0.33, 0.05]];
const EMPTY = new Set(["parcel", "back", "cane"]); // 우산을 들 손이 없는 사람

export class Rain {
  constructor(scene, folk) { // folk: 시민의 수
    const [fall, seeds] = sheet(STREAKS[tier.level], "aSeed"), drops = DROPS[tier.level];
    for (let i = 0; i < seeds.array.length; i++) seeds.array[i] = Math.random();
    this.close = { value: 0.6 };
    this.falls = new Mesh(fall, ink(FALL, FALL_INK, { uClose: this.close }));
    if (drops) {
      const [splash, spots] = sheet(drops, "aSpot");
      spots.setUsage(DynamicDrawUsage);
      spots.array.fill(-9);
      this.spots = spots;
      this.drops = new Mesh(splash, ink(SPLASH, SPLASH_INK));
    }
    for (const mesh of [this.falls, this.drops]) if (mesh) { mesh.frustumCulled = false; mesh.renderOrder = 60; mesh.visible = false; scene.add(mesh); }
    this.brollies = new Herd(brolly(), cloth(), folk);
    scene.add(this.brollies.mesh);
    Object.assign(this, { next: 0, due: 0, wait: 0, under: false, power: 0 }); // power: 빗줄기의 세기
  }

  // 사람들을 그리기 전에 우산을 쥐여 주고(draw가 손을 올린다), 그린 뒤에 그 손에 우산을 놓는다. 열에 하나는 그냥 맞고 간다
  lend(rows) { const wet = this.power > 0.04; for (const [p] of rows) p.brolly = wet && !!p.luck && p.luck[1] < 0.9 && !EMPTY.has(p.look?.hold); }
  open(rows) {
    const { brollies } = this, wide = Math.min(1, Math.max(0, (this.power - 0.04) / 0.4));
    brollies.clear();
    if (wide > 0) for (const [p] of rows) if (p.brolly && p.grip) {
      const [x, y, z] = p.grip, { size } = p.look, c = Math.cos(p.turn) * size, s = Math.sin(p.turn) * size;
      brollies.add(p.x + x * c + z * s, p.h + y * size, p.y + x * s - z * c, size * (0.25 + 0.75 * wide), p.turn, ...HUES[Math.floor(p.luck[1] * 1.111 * HUES.length) % HUES.length], 0, size);
    }
    brollies.done();
  }

  // eye: 눈, floor(x, y, h): 디딜 곳과 머리 위 천장, inside: 건물 안인지, close: 이 거리(m) 안에는 빗줄기를 그리지 않는다(차 안, 창가), low: 물방울이 보일 만큼 낮은지
  // buried: 눈이 땅 밑(지하보도)에 있는지
  move(dt, time, { eye, me, floor, inside, close, low, buried }) {
    const wet = this.power = Math.max(0, air.uWet.value - 0.5) * 2, { drops, spots } = this;
    if (wet > 0 && (this.wait -= dt) < 0) { this.wait = 0.2; this.under = inside || (low && (floor(eye.x, eye.y, eye.h - 1.2).roof < 1e8 || (!!me && floor(me.x, me.y, me.h + 0.2).roof < 1e8))); } // 다리 밑과 지하보도에서는 소리가 먹먹하다
    this.close.value = close;
    this.falls.visible = wet > 0.02 && !inside && !buried; // 지붕 밑의 줄기는 셰이더가 roofOver로 지운다
    if (!drops) return;
    drops.visible = wet > 0.1 && low && !inside && !buried;
    if (!drops.visible) return;
    const { array } = spots, count = array.length / 4, from = this.next;
    this.due = Math.min(count / 4, this.due + (count / LIFE) * dt);
    const born = Math.floor(this.due);
    this.due -= born;
    for (let k = 0; k < born; k++) {
      const turn = eye.heading + (Math.random() - 0.5) * 1.7, far = 1.6 + (REACH - 1.6) * Math.sqrt(Math.random()), x = eye.x + Math.sin(turn) * far, y = eye.y + Math.cos(turn) * far, f = floor(x, y, me ? me.h + 0.6 : eye.h - 1);
      array.set([x, f.h + 0.012, -y, time - Math.random() * dt], this.next * 4);
      this.next = (this.next + 1) % count;
    }
    if (!born) return;
    spots.clearUpdateRanges();
    if (from + born <= count) spots.addUpdateRange(from * 4, born * 4);
    spots.needsUpdate = true;
  }
}
