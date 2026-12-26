// 비 오는 날: 눈 둘레에 떨어지는 빗줄기와 바닥에 튀는 물방울. 젖은 길에 비치는 빛은 tour-air.js의 rained가, 흐린 하늘은 Air.set이 맡는다.
// 빗줄기의 자리는 그래픽 장치가 시각만 보고 셈하므로 프로세서는 거의 하는 일이 없다. 비는 눈을 따라다니는 상자 안에만 있고, 상자를 나간 줄기는 맞은편에서 다시 들어온다.
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from "./vendor/three.js?v=188c";
import { AIR, air } from "./tour-air.js?v=20261226rain1";
import { tier } from "./tour-tier.js?v=20261226rain1";

const STREAKS = [700, 1500, 2400, 6000], DROPS = [0, 220, 360, 900]; // 기기 단계마다 빗줄기와 물방울의 수
const LIFE = 0.24, REACH = 15; // 물방울이 튀는 시간(초), 물방울을 놓는 거리(m)

const LAMP = /* glsl */ `
vec3 lampBy(vec3 p) { // 그 자리의 등불
  vec2 q = (vec2(p.x, -p.z) - uLampBox.xy) / uLampBox.z;
  if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1.) return vec3(0.);
  vec3 l = textureLod(uLamps, q, 0.).rgb;
  return l * l * uNight;
}`;

const FALL = /* glsl */ `
attribute vec4 aSeed;
uniform float uClose, uFine;
varying vec3 vTint; varying vec2 vEdge; varying float vThin;
${LAMP}
void main() {
  vec3 room = vec3(22., 15., 22.), drop = vec3(1.5, -8.6 - 2.2 * aSeed.w, -1.1);
  vec3 p = mod(aSeed.xyz * room + drop * uTime - cameraPosition, room) - room * .5 + cameraPosition;
  vec3 look = p - cameraPosition; float far = length(look);
  float wide = max(.0022, far * uFine * .9); // 화소보다 가는 줄기는 한 화소로 그리고 그만큼 옅게 한다
  vec3 way = normalize(drop), side = normalize(cross(way, look));
  vAt = p - way * position.y * (.26 + .16 * aSeed.w) + side * position.x * wide;
  vEdge = position.xy;
  vThin = .0022 / wide * smoothstep(uClose, uClose + 1., far) * smoothstep(11., 7., far);
  vTint = uHorizon * mix(1.35, .8, uNight) + .05 + lampBy(vAt) * 2.2; // 가로등 곁을 지나는 비는 환하다
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;
const FALL_INK = /* glsl */ `
varying vec3 vTint; varying vec2 vEdge; varying float vThin;
void main() {
  gl_FragColor = vec4(vTint, .62 * uWet * vThin * smoothstep(0., .25, vEdge.y) * smoothstep(1., .5, vEdge.y));
  if (gl_FragColor.a < .004) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const SPLASH = /* glsl */ `
attribute vec4 aSpot;
varying vec2 vEdge; varying float vAge; varying vec3 vTint;
${LAMP}
void main() {
  vAge = (uTime - aSpot.w) / ${LIFE.toFixed(2)};
  float size = vAge > 0. && vAge < 1. ? 1. : 0.;
  vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
  vAt = aSpot.xyz + (side * position.x * .085 + vec3(0., position.y * .075, 0.)) * size;
  vEdge = position.xy;
  vTint = uHorizon * mix(1.3, .8, uNight) + .04 + lampBy(vAt) * 2.;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;
const SPLASH_INK = /* glsl */ `
varying vec2 vEdge; varying float vAge; varying vec3 vTint;
void main() { // 바닥에서 벌어지는 작은 왕관. 가운데가 먼저 비고 끝이 흩어진다
  float r = length(vEdge * vec2(1., 1.15)), ring = smoothstep(.2, .02, abs(r - .18 - .72 * vAge)), bits = .55 + .45 * sin(atan(vEdge.y, vEdge.x) * 13. + vAt.x * 40.);
  gl_FragColor = vec4(vTint, uWet * .75 * ring * bits * (1. - vAge));
  if (gl_FragColor.a < .01) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const ink = (vertex, fragment, uniforms = {}) => new ShaderMaterial({ uniforms: { ...air, ...uniforms }, vertexShader: `${AIR}\n${vertex}`, fragmentShader: `${AIR}\n${fragment}`, transparent: true, depthWrite: false, side: 2 });

function sheet(count, name) { // 네모 하나를 count번 그린다
  const g = new InstancedBufferGeometry(), each = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  g.setAttribute("position", new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute(name, each);
  g.instanceCount = count;
  return [g, each];
}

export class Rain {
  constructor(scene) {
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
    Object.assign(this, { next: 0, due: 0, wait: 0, under: false });
  }

  // eye: 눈, floor(x, y, h): 디딜 곳과 머리 위 천장, inside: 건물 안인지, close: 이 거리(m) 안에는 빗줄기를 그리지 않는다(차 안, 창가), low: 물방울이 보일 만큼 낮은지
  move(dt, time, { eye, floor, inside, close, low }) {
    const wet = air.uWet.value, { drops, spots } = this;
    if (wet > 0 && (this.wait -= dt) < 0) { this.wait = 0.2; this.under = inside || (low && floor(eye.x, eye.y, eye.h - 1.2).roof < 1e8); } // 다리 밑이나 지하보도에는 비가 들지 않는다
    this.close.value = close;
    this.falls.visible = wet > 0.02 && !this.under;
    if (!drops) return;
    drops.visible = wet > 0.3 && low && !inside;
    if (!drops.visible) return;
    const { array } = spots, count = array.length / 4, from = this.next;
    this.due = Math.min(count / 4, this.due + (count / LIFE) * dt);
    const born = Math.floor(this.due);
    this.due -= born;
    for (let k = 0; k < born; k++) {
      const turn = eye.heading + (Math.random() - 0.5) * 1.7, far = 1.6 + (REACH - 1.6) * Math.sqrt(Math.random()), x = eye.x + Math.sin(turn) * far, y = eye.y + Math.cos(turn) * far, f = floor(x, y, eye.h - 1);
      array.set([x, f.h + 0.012, -y, f.roof < 1e8 ? -9 : time - Math.random() * dt], this.next * 4);
      this.next = (this.next + 1) % count;
    }
    if (!born) return;
    spots.clearUpdateRanges();
    if (from + born <= count) spots.addUpdateRange(from * 4, born * 4);
    spots.needsUpdate = true;
  }
}
