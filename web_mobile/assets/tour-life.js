// 3D 임장의 불빛: 등불이 닿는 바닥, 등 둘레로 번지는 빛, 신호등의 렌즈.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, LinearFilter,
  MeshLambertMaterial, ShaderMaterial,
} from "./vendor/three.js?v=188c";
<<<<<<< HEAD
import { AIR, air, dress } from "./tour-air.js?v=20261225yard";
import { behind, easel, soon, tier } from "./tour-tier.js?v=20261225yard";
=======
import { AIR, air, dress } from "./tour-air.js?v=20261225stream";
import { behind, easel, soon, tier } from "./tour-tier.js?v=20261225stream";
>>>>>>> origin/main

const TONES = { red: [1, 0.035, 0.02], yellow: [1, 0.42, 0.02], green: [0.03, 0.95, 0.42], left: [0.03, 0.95, 0.42] };

// 불빛이 닿는 바닥을 그린 그림. lamps: [{x, y, reach, power}], glows: 가게 앞을 밝히는 간판 [x, y, 벽을 따라가는 방향 x, y, 폭, 색]
export function drawLight(shape, lamps, glows, box = [-960, -960, 1920]) {
  const canvas = easel(), size = tier.glow, px = size / box[2];
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: behind });
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, size, size);
  ctx.globalCompositeOperation = "lighter";
  const pool = (x, y, r, power) => {
    const cx = (x - box[0]) * px, cy = size - (y - box[1]) * px, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * px);
    g.addColorStop(0, `rgba(255,234,210,${power})`);
    g.addColorStop(0.45, `rgba(255,234,210,${power * 0.36})`);
    g.addColorStop(1, "rgba(255,234,210,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r * px, cy - r * px, r * px * 2, r * px * 2);
  };
  for (const { x, y, reach, power } of lamps) pool(x, y, reach, power);
  for (const { door: [x, y, nx, ny] } of shape.blocks) pool(x + nx * 5.2, y + ny * 5.2, 12, 0.95);
  for (const [x, y, ux, uy, wide, tone] of glows) { // 가게와 간판에서 새어 나온 빛
    ctx.save();
    ctx.translate((x - box[0]) * px, size - (y - box[1]) * px);
    ctx.transform(ux, -uy, uy, ux, 0, 0);
    ctx.scale(wide * 0.8 * px, 5.5 * px);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, a] of [[0, 0.44], [0.4, 0.24], [1, 0]]) { g.addColorStop(at, `rgba(255,236,210,${a})`); }
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(0, 0, 0.55, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  return canvas;
}

export function pourLight(shape, lamps, glows) {
  const map = new CanvasTexture(drawLight(shape, lamps, glows));
  map.minFilter = LinearFilter;
  map.generateMipmaps = false;
  air.uLamps.value = soon(map);
  air.uLampBox.value.set(-960, -960, 1920);
}

const square = () => {
  const quad = new BufferGeometry();
  quad.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  quad.setAttribute("normal", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  return quad;
};

// 사람과 화살표와 숫자 꼴의 거리 함수. 신호등의 렌즈 안에 뜬다
const FIGURE = /* glsl */ `
const int LIT[10] = int[10](63, 6, 91, 79, 102, 109, 125, 7, 127, 111); // 숫자마다 켜지는 조각
const vec4 BARS[7] = vec4[7](vec4(-.16, .6, .16, .6), vec4(.24, .5, .24, .1), vec4(.24, -.1, .24, -.5), vec4(-.16, -.6, .16, -.6), vec4(-.24, -.1, -.24, -.5), vec4(-.24, .5, -.24, .1), vec4(-.16, 0., .16, 0.));
float bone(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a, e = p - a; return length(e - d * clamp(dot(e, d) / dot(d, d), 0., 1.)) - r; }
float digit(vec2 p, int n) { float d = 9.; for (int i = 0; i < 7; i++) if (((LIT[n] >> i) & 1) == 1) d = min(d, bone(p, BARS[i].xy, BARS[i].zw, .085)); return d; }
float figure(vec2 p, float kind, float number) {
  float d = length(p) - .9;
  if (kind > 4.5) { int n = int(number * 100. + .5); d = min(n > 9 ? digit(p + vec2(.45, 0.), n / 10) : 9., digit(p - vec2(.45, 0.), n % 10)); }
  else if (kind > 2.5) {
    d = min(length(p - vec2(0., .6)) - .17, bone(p, vec2(0., .3), vec2(0., -.05), .17));
    if (kind < 3.5) d = min(d, min(bone(p, vec2(-.09, 0.), vec2(-.1, -.72), .075), min(bone(p, vec2(.09, 0.), vec2(.1, -.72), .075), min(bone(p, vec2(-.2, .3), vec2(-.27, -.1), .06), bone(p, vec2(.2, .3), vec2(.27, -.1), .06))))); // 선 사람
    else d = min(d, min(bone(p, vec2(0., -.05), vec2(-.34, -.68), .08), min(bone(p, vec2(0., -.05), vec2(.3, -.66), .08), min(bone(p, vec2(-.1, .32), vec2(-.38, 0.), .06), bone(p, vec2(.1, .32), vec2(.36, .06), .06))))); // 걷는 사람
  } else if (kind > 1.5) d = min(bone(p, vec2(.55, 0.), vec2(-.2, 0.), .13), max(abs(p.y) - (p.x + .72) * .85, p.x + .12)); // 왼쪽 화살표
  return d;
}`;

// 등과 신호등: 렌즈는 켜진 것만 빛나고, 밤에는 등마다 둘레로 빛이 번진다
export class Lamps {
  // lamps: [{x, y, h, size}], lenses: [{x, y, h, nx, ny, r, color, light, group, walk}]
  constructor(lamps, lenses) {
    const lit = lamps.filter((l) => l.size), many = lit.length + lenses.length, tones = (n) => { const a = new InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(DynamicDrawUsage); return a; };
    this.lenses = lenses;
    this.first = lit.length;
    const quad = square();
    quad.setAttribute("aTone", (this.halos = tones(many)));
    this.halo = new InstancedMesh(quad, new ShaderMaterial({
      uniforms: { ...air }, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: `attribute vec4 aTone; varying vec2 vQ; varying vec3 vAt; varying vec3 vTone; uniform float uNight;
        void main() { vQ = position.xy; vec4 o = viewMatrix * vec4(instanceMatrix[3].xyz, 1.); float far = min(-o.z, 300.), r = instanceMatrix[0].x * (1. + far * .007), on = (aTone.a > 1. ? .1 + .9 * uNight : aTone.a * uNight) * mix(1., .4, far / 300.); // 멀리서 줄지어 겹치면 뭉쳐 보인다

          vTone = aTone.rgb * on; vAt = instanceMatrix[3].xyz; o.xyz += vec3(position.xy * r, .35); gl_Position = projectionMatrix * o; if (on < .02) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `${AIR} varying vec2 vQ; varying vec3 vTone; void main() { float d = max(0., 1. - length(vQ)); gl_FragColor = vec4(vTone * (pow(d, 3.) * .5 + pow(d, 14.) * 1.6), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }), many);
    const put = (i, size, x, h, y) => this.halo.instanceMatrix.array.set([size, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, h, -y, 1], i * 16);
    lit.forEach(({ x, y, h, size }, i) => { put(i, size, x, h, y); this.halos.array.set([1, 0.8, 0.58, 1], i * 4); });
    lenses.forEach(({ x, y, h, nx, ny }, i) => put(this.first + i, 0.62, x + nx * 0.1, h, y + ny * 0.1));
    this.halo.frustumCulled = false;
    this.halo.renderOrder = 60;

    const disc = square();
    disc.setAttribute("aTone", (this.tones = tones(Math.max(1, lenses.length))));
    this.glass = new InstancedMesh(disc, dress(new MeshLambertMaterial(), "lenses", {
      vertexHead: "attribute vec4 aTone; varying vec2 vQ; flat varying vec4 vTone;", vertex: "vQ = position.xy; vTone = aTone;",
      head: `varying vec2 vQ; flat varying vec4 vTone; ${FIGURE}`,
      color: `float kind = floor(vTone.a), on = fract(vTone.a) * 2., w = fwidth(vQ.x) + 1e-3, shown = smoothstep(w, -w, figure(vQ, kind, vTone.r));
        if (kind < 4.5 && length(vQ) > 1.) discard;
        vec3 tint = kind > 4.5 ? vec3(.03, .95, .42) : vTone.rgb;
        vec2 dots = fract(vQ * 6.5) - .5;
        shown *= kind > 4.5 ? on : mix(1., .35 + 1.1 * smoothstep(.45, .2, length(dots)), smoothstep(.09, .03, w)); // 가까이서는 LED 알갱이가 보인다
        diffuseColor.rgb = mix(vec3(.02), tint * .05 + .008, shown);`,
      light: `outgoingLight += tint * on * shown * 1.7;`,
    }), Math.max(1, lenses.length));
    lenses.forEach(({ x, y, h, nx, ny, r }, i) => { // 렌즈의 앞은 (nx, ny) 쪽이다
      const m = [-ny * r, 0, -nx * r, 0, 0, r, 0, 0, nx, 0, -ny, 0, x + nx * 0.004, h, -(y + ny * 0.004), 1];
      this.glass.instanceMatrix.array.set(m, i * 16);
    });
    this.glass.count = lenses.length;
    this.glass.frustumCulled = false;
    this.group = [this.halo, this.glass];
    this.shown = "";
  }

  // 신호가 바뀐 때에만 다시 적는다. signals: tour-drive.js의 Signals
  show(signals) {
    const now = this.lenses.map((l) => signals.lens(l)), key = now.join();
    if (key === this.shown) return;
    this.shown = key;
    this.lenses.forEach(({ color, walk }, i) => {
      const on = +(now[i] > 0), kind = color === "count" ? 5 : walk ? (color === "red" ? 3 : 4) : color === "left" ? 2 : 1, tone = kind === 5 ? [now[i] / 100, 0, 0] : TONES[color];
      this.tones.array.set([...tone, kind + on * 0.5], i * 4);
      this.halos.array.set([...tone, kind === 5 ? 0 : on * 1.5], (this.first + i) * 4);
    });
    this.tones.needsUpdate = this.halos.needsUpdate = true;
  }
}
