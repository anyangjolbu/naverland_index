// 3D 임장의 경관조명. 요즘 아파트가 밤에 켜는 옥상의 줄등, 옆벽을 훑는 빛, 모서리를 따라 오르내리는 줄등, 하늘다리의 미디어파사드다.
// 그림 없이 셰이더로만 그리고 단지 전체를 한 번에 그려서, 불이 아무리 많아도 그래픽 메모리는 거의 늘지 않는다.
//   line   줄등. 어디서 보아도 눈 쪽을 보는 띠라서 멀리서도 끊기지 않고 둘레로 빛이 번진다
//   wash   벽을 위나 아래에서 비춘 빛. 등을 step(m)마다 놓으면 등마다 빛기둥이 선다
//   wave   물결치는 LED 화면
//   spot   점 하나로 보이는 등(옥상의 붉은 항공장애등처럼 깜박일 수 있다)
// 자동으로 지은 새 아파트에는 tour-town.js가 light()로 단지마다 다른 조명을 입힌다. 공들여 짓는 단지는 tour-acro.js처럼 저마다 적는다.
import { AdditiveBlending, DoubleSide, Mesh, ShaderMaterial } from "./vendor/three.js?v=188c";
import { AIR, air } from "./tour-air.js?v=20261227bangbae3";
import { paint, Pile } from "./tour-world.js?v=20261227bangbae3";

const LINE = 0, SPOT = 1, WASH = 2, WAVE = 3;

// 등의 빛깔
export const HUE = {
  white: "#E9F1FF", pure: "#FFF6E8", warm: "#FFD9A0", gold: "#FFBE66", amber: "#FF9E3D", cyan: "#9FE4FF", violet: "#B79CFF", red: "#FF2A1C",
};
const ink = (hue, power) => { const [r, g, b] = paint(HUE[hue] || hue); return [r * power, g * power, b * power]; };

export class Glow extends Pile {
  constructor(room = 6000) {
    super(room);
    this.pools = []; // 바닥에 고인 빛: { x, y, reach, power }
  }

  // a에서 b까지([x, y, 높이]) 켜진 줄등. size는 줄의 굵기(반), halo는 번지는 거리(m)
  line(a, b, hue = "warm", { power = 1, size = 0.05, halo = 0.9 } = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d);
    if (long < 0.05) return;
    const look = [...ink(hue, power * 3.2), halo], put = (p, side, s) => this.point(p[0], p[2], p[1], d[0] / long, d[2] / long, d[1] / long, side, s, LINE, size, look);
    this.quad(put(a, -1, 0), put(a, 1, 0), put(b, 1, long), put(b, -1, long));
  }

  path(points, hue, look, closed = false) { for (let i = 0; i + (closed ? 0 : 1) < points.length; i++) this.line(points[i], points[(i + 1) % points.length], hue, look); }

  // 고리(지붕의 가장자리)를 따라 높이 h에 두른 줄등. out만큼 바깥이고 least(m)보다 짧은 변은 건너뛴다
  rim(walls, h, hue, { out = 0.08, least = 0.6, ...look } = {}) {
    for (const f of walls) if (f.long >= least) this.line([f.a[0] + f.nx * out, f.a[1] + f.ny * out, h], [f.b[0] + f.nx * out, f.b[1] + f.ny * out, h], hue, look);
  }

  // 벽 f의 s0~s1을 높이 from에서 to 쪽으로 비춘다. from이 to보다 높으면 위에서 아래로 내려오는 빛이다
  wash(f, s0, s1, from, to, hue = "warm", { power = 1, step = 0, out = 0.07 } = {}) {
    const reach = Math.abs(to - from), look = [...ink(hue, power), step], put = (s, h) => this.point(f.a[0] + f.ux * s + f.nx * out, h, f.a[1] + f.uy * s + f.ny * out, f.nx, 0, f.ny, s - s0, Math.abs(h - from), WASH, reach, look);
    this.quad(put(s0, from), put(s1, from), put(s1, to), put(s0, to));
  }

  // wash와 같은 빛을 기울거나 굽은 면에 비춘다: 아래 끝 a, b와 위 끝 c, d([x, y, 높이], a-b-c-d로 한 바퀴). 빛은 아래에서 올라온다. n은 바깥 방향 [x, y]
  sweep([a, b, c, d], [nx, ny], hue = "warm", { power = 1, out = 0.07 } = {}) {
    const reach = Math.max(d[2] - a[2], c[2] - b[2], 0.1), look = [...ink(hue, power), 0], put = (p, u, v) => this.point(p[0] + nx * out, p[2], p[1] + ny * out, nx, 0, ny, u, v, WASH, reach, look), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.quad(put(a, 0, 0), put(b, long, 0), put(c, long, c[2] - b[2]), put(d, 0, d[2] - a[2]));
  }

  // 네 점 [x, y, 높이]에 걸친 LED 화면. wide와 tall은 그 크기(m)
  wave([a, b, c, d], wide, tall, power = 1) {
    const look = [power, 0, 0, tall], put = (p, u, v) => this.point(p[0], p[2], p[1], 0, 1, 0, u, v, WAVE, wide, look);
    this.quad(put(a, 0, 0), put(b, wide, 0), put(c, wide, tall), put(d, 0, tall));
  }

  spot([x, y, h], hue = "red", { power = 1, size = 1.2, blink = 0 } = {}) {
    const look = [...ink(hue, power * 3), size], put = (u, v) => this.point(x, h, y, 0, 1, 0, u, v, SPOT, blink, look);
    this.quad(put(-1, -1), put(1, -1), put(1, 1), put(-1, 1));
  }

  pool(x, y, reach = 8, power = 0.6) { this.pools.push({ x, y, reach, power }); }

  mesh() {
    const mesh = new Mesh(this.geometry(), glowMaterial());
    mesh.frustumCulled = false;
    mesh.renderOrder = 58;
    return mesh;
  }
}

export const glowMaterial = () => new ShaderMaterial({ uniforms: { ...air }, vertexShader: VERTEX, fragmentShader: `${AIR}\n${FRAGMENT}`, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });

// 벽에 붙은 면이 벽에 파묻히지 않게 눈 쪽으로 조금 당긴다. 멀수록 깊이의 눈금이 성겨 더 당긴다
const VERTEX = /* glsl */ `
attribute vec4 aWall, aLook;
varying vec4 vWall;
varying vec3 vTint, vAt;
varying vec2 vSize;
uniform float uNight;
void main() {
  vec3 p = position, to = p - cameraPosition;
  float far = length(to), kind = aWall.z, push = .05 + far * far * 1.1e-6;
  to /= far;
  vWall = aWall;
  vTint = aLook.rgb * smoothstep(.12, .5, uNight);
  vSize = vec2(aLook.a, 1.);
  if (kind < 1.5) { // 줄등과 점: 눈을 보고 선 띠
    float r = max(aLook.a, far * .0024);
    vSize = vec2(r, aLook.a / r);
    vec3 side = cross(normal, to), up = cross(to, normalize(side + vec3(1e-6)));
    p += normalize(side + vec3(1e-6)) * aWall.x * r;
    if (kind > .5) p += up * aWall.y * r;
    push += r * .8;
  }
  vAt = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p - to * min(push, far * .4), 1.);
  if (uNight < .1) gl_Position = vec4(2., 2., 2., 1.);
}`;

const FRAGMENT = /* glsl */ `
varying vec4 vWall;
varying vec3 vTint;
varying vec2 vSize;
void main() {
  int kind = int(vWall.z + .5);
  vec3 c = vTint;
  vec2 w = fwidth(vWall.xy) + 1e-5;
  if (kind == ${LINE}) {
    float d = abs(vWall.x), thick = vWall.w / vSize.x, core = clamp((min(d + w.x * .5, thick) - max(d - w.x * .5, -thick)) / w.x, 0., 1.), soft = max(1. - d, 0.);
    c *= core + (.022 / (d + .16) - .019) * soft * vSize.y;
  } else if (kind == ${SPOT}) {
    float d = max(1. - length(vWall.xy), 0.), on = vWall.w > .01 ? smoothstep(-.2, .5, sin(uTime * vWall.w)) : 1.;
    c *= (pow(d, 9.) * 2. + d * d * d * .3) * on;
  } else if (kind == ${WASH}) {
    float gap = vSize.x, v = vWall.y, x = gap > .01 ? (fract(vWall.x / gap) - .5) * gap : 0., wide = .16 + v * .16, fall = clamp(1. - v / vWall.w, 0., 1.);
    float beam = gap > .01 ? mix(.3, 1., exp(-x * x / (wide * wide))) : 1.;
    c *= fall * fall * (beam + (gap > .01 ? 1.3 * exp(-v * 1.1 - x * x * 7.) : .5 * exp(-v * .5))) * (.82 + .3 * texture2D(uNoise, vWall.xy * .07).r);
  } else { // 미디어파사드: 푸른빛과 보랏빛이 물결친다
    vec2 p = vWall.xy;
    float a = sin(p.x * .34 + p.y * .5 + uTime * .55 + 1.6 * sin(p.y * .42 - uTime * .31)), b = sin(p.x * .21 - p.y * .37 - uTime * .4 + 1.4 * sin(p.x * .27 + uTime * .23)), near = smoothstep(.16, .04, max(w.x, w.y));
    vec3 blue = mix(vec3(.02, .06, .55), vec3(.10, .62, 1.), smoothstep(-.5, 1., a)), tone = mix(blue, vec3(.55, .16, .95), smoothstep(.1, .95, b) * .8) + vec3(.55, .9, 1.) * pow(max(a * b, 0.), 3.);
    vec2 bead = smoothstep(vec2(.5), vec2(.2), abs(fract(p * 6.) - .5));
    c = tone * c.r * mix(1., .35 + 1.5 * bead.x * bead.y, near);
  }
  c *= exp(-airThick(length(vAt - cameraPosition)));
  float peak = max(max(c.r, c.g), c.b) + 1e-5, shown = 1. - exp(-peak * 1.5);
  gl_FragColor = vec4(mix(c / peak, vec3(1.), .55 * smoothstep(.8, 3.5, peak)) * shown, 1.); // 밝아도 빛깔이 바래지 않게
  #include <colorspace_fragment>
}`;

// ── 새 아파트의 경관조명 ────────────────────────────────────

// 단지마다의 조명. hat 옥탑 지붕 밑의 간접등, crown 꼭대기 난간을 두른 줄등, side 옆벽을 훑는 빛, edge 모서리를 오르는 줄등, rain 위쪽 몇 층에만 길이가 다르게 내려오는 줄등, foot 아랫단 돌 위의 줄등
const SCHEMES = {
  firstige: { hat: "pure", side: "pure", foot: "warm" },
  xi: { hat: "white", edge: "white", crown: "white" },
  hillstate: { hat: "gold", crown: "gold", foot: "gold" },
  prugio: { hat: "pure", side: "warm" },
  onebailey: { hat: "cyan", crown: "warm", foot: "warm" },
  pentas: { hat: "gold", edge: "gold", foot: "gold" },
};
const MADE = [
  { hat: "warm", crown: "warm", side: "warm", foot: "warm" },
  { hat: "white", edge: "white", foot: "warm" },
  { hat: "gold", rain: "gold", foot: "gold" },
  { hat: "white", crown: "white", side: "white" },
  { hat: "pure", rain: "white", side: "pure" },
];
const mix = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// 같은 단지의 동은 가까이 모여 있으므로 자리로 고르면 이웃한 동끼리 같은 조명을 켠다
export function schemeOf(name, [x, y]) {
  return SCHEMES[name] || MADE[Math.floor(mix(Math.round(x / 260), Math.round(y / 260)) * MADE.length)];
}

// 아파트 한 동에 조명을 켠다. walls는 벽(kind가 side면 창이 거의 없는 옆벽), base와 top은 땅과 꼭대기, first와 story는 1층 위의 높이와 한 층의 높이,
// hats는 옥탑의 지붕 { walls, low, high }. near가 아니면 멀리서 보이는 것만 켠다
export function light(glow, scheme, { walls, base, top, first, story, seed = 0.5, stone = 3 }, hats = [], near = true) {
  const { hat, crown, side, edge, rain, foot } = scheme, tall = top - base, fat = near ? 0.055 : 0.09, halo = near ? 1 : 1.6;
  if (hat) for (const { walls: ring, low, high } of hats) {
    glow.rim(ring, high + 0.1, hat, { power: near ? 0.8 : 0.4, size: fat, halo: halo * 1.3, out: 0.5 });
    if (near) for (const f of ring) glow.wash(f, 0, f.long, high - 0.05, low - 1, hat, { power: 0.5 });
  }
  if (crown) glow.rim(walls, top - 0.25, crown, { power: near ? 0.6 : 0.3, size: fat, halo, least: near ? 1.2 : 8 });
  walls.forEach((f, i) => {
    const blank = f.kind === "side" && f.long > 5;
    if (side && blank) {
      const reach = Math.min(30, tall * 0.42);
      glow.wash(f, 0.3, f.long - 0.3, base + 0.6, base + 0.6 + reach, side, { power: near ? 0.62 : 0.4, step: near ? 2.4 : 0 });
      glow.wash(f, 0.3, f.long - 0.3, top - 0.4, top - 0.4 - reach * 0.75, side, { power: near ? 0.55 : 0.45, step: near ? 2.4 : 0 });
    }
    if (edge && (blank || (f.long > 5 && f.long < 9))) for (const s of near ? [0.12, f.long - 0.12] : [f.long / 2]) {
      const p = [f.a[0] + f.ux * s + f.nx * 0.1, f.a[1] + f.uy * s + f.ny * 0.1];
      glow.line([...p, first + story * (stone - 1)], [...p, top - 0.3], edge, { power: near ? 0.6 : 0.35, size: fat, halo });
    }
    if (rain && near && f.long > 9) for (let s = 1.2, k = 0; s < f.long - 0.6; s += 3.1, k++) {
      const luck = mix(k + i * 7, seed * 91), p = [f.a[0] + f.ux * s + f.nx * 0.12, f.a[1] + f.uy * s + f.ny * 0.12];
      if (luck > 0.35) glow.line([...p, top - 0.4], [...p, top - 0.4 - story * (1.5 + luck * luck * 9)], rain, { power: 0.7, size: 0.045, halo: 0.7 });
    }
  });
  if (foot && near) glow.rim(walls, first + story * (stone - 1) + 0.05, foot, { power: 0.55, size: 0.045, halo: 0.8, least: 2 });
  if (near) for (const f of walls) for (let s = 4; s < f.long - 1; s += 9) glow.pool(f.a[0] + f.ux * s + f.nx * 2.4, f.a[1] + f.uy * s + f.ny * 2.4, 6.5, 0.5); // 화단에서 벽을 비추는 등
  if (tall > 70) glow.spot([...walls[0].a, top + 1.2], "red", { size: near ? 1.3 : 2.2, blink: 2.4 }); // 항공장애등
}
