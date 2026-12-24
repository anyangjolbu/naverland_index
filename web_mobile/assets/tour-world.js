// 3D 임장의 움직이지 않는 세상: 땅과 강, 단지, 둘레 건물, 다리, 지하보도.
// 자료(tour/<단지>.json)의 좌표는 동쪽 x, 북쪽 y이고, 세계에서는 (x, 높이, -y)에 놓인다.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, Group, Mesh, MeshLambertMaterial, NearestFilter,
  RGBAFormat, ShapeUtils, SRGBColorSpace, Vector2, Vector3, Vector4,
} from "./vendor/three.js?v=188";
import { dress } from "./tour-air.js?v=20261224c";
import { paintGround } from "./tour-paint.js?v=20261224c";

export const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const rgb = (hex) => { const c = new Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ── 땅 높이 ────────────────────────────────────────────────

export function groundOf({ ground }) {
  const { side, sizes } = ground, wide = side + 1;
  const grids = ground.heights.map((h) => new Int16Array(bytes(h).buffer));
  const at = (x, y) => {
    for (let k = 0; k < sizes.length; k++) {
      const s = sizes[k], half = (side * s) / 2;
      if (Math.abs(x) >= half || Math.abs(y) >= half) continue;
      const u = (x + half) / s, v = (y + half) / s, i = Math.min(side - 1, Math.floor(u)), j = Math.min(side - 1, Math.floor(v));
      const a = u - i, b = v - j, g = grids[k], o = j * wide + i;
      // 화면의 삼각형과 같은 대각선으로 나눠야 발이 땅에 묻히지 않는다
      return (a + b <= 1 ? g[o] + (g[o + 1] - g[o]) * a + (g[o + wide] - g[o]) * b
        : g[o + wide + 1] + (g[o + wide] - g[o + wide + 1]) * (1 - a) + (g[o + 1] - g[o + wide + 1]) * (1 - b)) / 2;
    }
    return 0;
  };
  return { at, grids, side, sizes };
}

function landGeometry({ grids, side, sizes }) {
  const wide = side + 1, count = wide * wide;
  const at = new Float32Array(sizes.length * count * 3), normal = new Float32Array(at.length), index = [];
  sizes.forEach((s, k) => {
    const g = grids[k], first = k * count;
    for (let j = 0; j < wide; j++) {
      for (let i = 0; i < wide; i++) {
        const o = j * wide + i, p = (first + o) * 3;
        at[p] = (i - side / 2) * s;
        at[p + 1] = g[o] / 2;
        at[p + 2] = (side / 2 - j) * s;
        const west = g[j * wide + Math.max(0, i - 1)], east = g[j * wide + Math.min(side, i + 1)];
        const south = g[Math.max(0, j - 1) * wide + i], north = g[Math.min(side, j + 1) * wide + i];
        const nx = (west - east) / (4 * s), nz = (north - south) / (4 * s), l = Math.hypot(nx, 1, nz);
        normal[p] = nx / l;
        normal[p + 1] = 1 / l;
        normal[p + 2] = nz / l;
      }
    }
    // 안쪽의 더 촘촘한 땅이 놓이는 자리는 비운다
    const hole = k ? (side * sizes[k - 1]) / s / 2 : 0;
    for (let j = 0; j < side; j++) {
      for (let i = 0; i < side; i++) {
        if (Math.abs(i + 0.5 - side / 2) < hole && Math.abs(j + 0.5 - side / 2) < hole) continue;
        const o = first + j * wide + i;
        index.push(o, o + 1, o + wide, o + wide + 1, o + wide, o + 1);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(at, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  return geometry;
}

// 땅 그림은 가까울수록 촘촘한 세 장을 겹친다: [서쪽 끝, 남쪽 끝, 한 변(m)], 색 그림과 종류 그림의 크기
const SHEETS = [[[-420, -380, 921.6], 4096, 2048], [[-1228.8, -1228.8, 2457.6], 2048, 1024], [[-8192, -8192, 16384], 2048, 1024]];

const LAND = /* glsl */ `
uniform sampler2D uLand0, uLand1, uLand2, uKind0, uKind1, uKind2;
uniform vec3 uBox0, uBox1, uBox2;
uniform vec2 uTurn;
uniform vec4 uCutA[CUTS], uCutB[CUTS];
float water = 0.;
float rim(vec2 q) { vec2 e = min(q, 1. - q); return min(e.x, e.y); }
float asphaltOf(vec3 k) { return 1. - max(k.r, max(k.g, k.b)); }`;

const LAND_COLOR = /* glsl */ `
vec2 p = vec2(vAt.x, -vAt.z);
for (int i = 0; i < CUTS; i++) { // 지하보도로 내려가는 길은 땅을 도려낸다
  vec2 a = uCutA[i].xy, d = uCutA[i].zw - a, e = p - a;
  float l = length(d), t = dot(e, d) / (l * l);
  if (t > 0. && t < 1. && abs(e.x * d.y - e.y * d.x) / l < uCutB[i].z && vAt.y < mix(uCutB[i].x, uCutB[i].y, t) + uCutB[i].w) discard;
}
float far = distance(cameraPosition, vAt);
vec2 gx = dFdx(p), gy = dFdy(p), q0 = (p - uBox0.xy) / uBox0.z, q1 = (p - uBox1.xy) / uBox1.z, q2 = (p - uBox2.xy) / uBox2.z;
float in0 = smoothstep(.001, .012, rim(q0)), in1 = smoothstep(0., .02, rim(q1)), in2 = smoothstep(0., .02, rim(q2));
vec3 land = ${rgb("#A9A79F")}, k = vec3(0., 1., 0.);
if (in1 < 1. && in2 > 0.) {
  land = mix(land, textureGrad(uLand2, q2, gx / uBox2.z, gy / uBox2.z).rgb, in2);
  k = mix(k, textureGrad(uKind2, q2, gx / uBox2.z, gy / uBox2.z).rgb, in2);
}
if (in0 < 1. && in1 > 0.) {
  land = mix(land, textureGrad(uLand1, q1, gx / uBox1.z, gy / uBox1.z).rgb, in1);
  k = mix(k, textureGrad(uKind1, q1, gx / uBox1.z, gy / uBox1.z).rgb, in1);
}
if (in0 > 0.) {
  vec3 fine = textureGrad(uKind0, q0, gx / uBox0.z, gy / uBox0.z).rgb;
  vec2 shift = vec2(0.);
  if (far < 70.) { // 발밑에서는 가장자리를 매끈하게 펴고, 그림의 흐린 가장자리를 피해 제 쪽 안의 색을 가져온다
    float s = .45 / uBox0.z, e = .19 / uBox0.z;
    vec3 even = (textureLod(uKind0, q0 + vec2(e, e), 0.).rgb + textureLod(uKind0, q0 + vec2(-e, e), 0.).rgb + textureLod(uKind0, q0 + vec2(e, -e), 0.).rgb + textureLod(uKind0, q0 - vec2(e, e), 0.).rgb) * .25;
    fine = mix(even, fine, smoothstep(40., 70., far));
    vec3 ex = textureLod(uKind0, q0 + vec2(s, 0.), 0.).rgb - textureLod(uKind0, q0 - vec2(s, 0.), 0.).rgb;
    vec3 ey = textureLod(uKind0, q0 + vec2(0., s), 0.).rgb - textureLod(uKind0, q0 - vec2(0., s), 0.).rgb;
    float own = max(max(fine.g, fine.b), asphaltOf(fine));
    vec2 to = fine.b > .5 ? vec2(ex.b, ey.b) : fine.g > .5 ? vec2(ex.g, ey.g) : -vec2(max(ex.g, ex.b), max(ey.g, ey.b));
    shift = to / max(length(to), .001) * clamp((1. - own) * 2., 0., 1.) * .5 / uBox0.z * step(.05, length(to));
  }
  land = mix(land, textureGrad(uLand0, q0 + shift, gx / uBox0.z, gy / uBox0.z).rgb, in0);
  k = mix(k, fine, in0);
}
vec3 soft = max(fwidth(k) * .7, .03);
k = smoothstep(.5 - soft, .5 + soft, k);
water = k.r;
float turf = k.b * (1. - k.r), paved = k.g * (1. - k.b) * (1. - k.r), near = exp(-far / 24.), mid = exp(-far / 130.);
vec2 o = mat2(.8, .6, -.6, .8) * p; // 다른 방향으로 한 번 더 겹쳐 되풀이되는 티를 없앤다
vec4 n1 = texture2D(uNoise, p * .013), n2 = texture2D(uNoise, p * .11), n3 = texture2D(uNoise, p * .61), n4 = texture2D(uNoise, o * .37), grain = texture2D(uNoise, p * .83);
float speck = (grain.a - .5) * near;
vec3 grass = land * mix(vec3(.60, .67, .50), vec3(1.10, 1.06, .92), n1.r * .3 + n2.g * .35 + n4.b * .2 + n3.b * .15) * (1. + speck * 1.1);
vec2 s = vec2(dot(p, uTurn), dot(p, vec2(-uTurn.y, uTurn.x)));
vec2 t = vec2(s.x / .6 + .5 * mod(floor(s.y / .3), 2.), s.y / .3), tw = vec2(fwidth(s.x) / .6, fwidth(s.y) / .3) + 1e-4;
float joint = 1. - band(t.x, .01, .99, tw.x) * band(t.y, .02, .98, tw.y);
vec3 tile = land * (1. + (hash(floor(t)) - .5) * .2 * mid) * (1. - joint * .34 * mid) * mix(.9, 1.08, n2.r) * (1. + speck * .3);
vec3 road = land * mix(.84, 1.1, n2.b * .5 + n4.r * .5) * (1. + speck * .75);
diffuseColor.rgb = mix(mix(road, tile, paved), grass, turf);`;

const LAND_LIGHT = /* glsl */ `
if (water > .003) {
  vec3 v = normalize(vAt - cameraPosition);
  float calm = 1. / (1. + far * .0045);
  vec2 w = vAt.xz, r = (texture2D(uNoise, w * .017 + uTime * vec2(.004, .002)).xy - .5) * .5 + (texture2D(uNoise, w * .071 - uTime * vec2(.006, .009)).yz - .5) * .7
    + (texture2D(uNoise, w * .29 + uTime * vec2(.021, -.013)).zx - .5) * .55 * calm;
  vec3 n = normalize(vec3(r.x * .34, 1., r.y * .34)), m = reflect(v, n);
  m.y = abs(m.y) + .02;
  m = normalize(m);
  float f = .03 + .97 * pow(1. - max(dot(-v, n), 0.), 4.);
  vec3 wet = mix(${rgb("#2C4A4F")} * (uHorizon * .55 + .02), skyColor(m), clamp(f, 0., .92));
  wet += uSunColor * (pow(max(dot(m, uSun), 0.), 340.) * 2.6 + pow(max(dot(m, uSun), 0.), 40.) * .05);
  if (uNight > .01) { // 건너편 불빛이 물에 길게 비친다
    float side = atan(m.x, m.z) * 60.;
    float lamp = smoothstep(.62, .9, texture2D(uNoise, vec2(side * .021, .3)).r) * exp(-m.y * 9.);
    wet += mix(vec3(1., .66, .34), vec3(.7, .85, 1.), step(.5, texture2D(uNoise, vec2(side * .013, .8)).g)) * lamp * uNight * .32;
  }
  outgoingLight = mix(outgoingLight, wet, water);
}`;

// 땅이 무엇인지 cell(m) 칸으로 적어 둔다: 0 아스팔트, 1 포장, 2 풀, 3 물, 4 놀이터나 공사장
function kindOf(canvas, [x0, y0, span], cell) {
  const n = Math.round(span / cell), small = document.createElement("canvas");
  small.width = small.height = n;
  const ctx = small.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, n, n);
  const d = ctx.getImageData(0, 0, n, n).data, out = new Uint8Array(n * n);
  for (let i = 0; i < out.length; i++) { const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; out[i] = r > 127 ? 3 : b > 127 ? 2 : g > 127 ? 1 : r > 60 ? 4 : 0; }
  return (x, y) => {
    const i = Math.floor(((x - x0) / span) * n), j = n - 1 - Math.floor(((y - y0) / span) * n);
    return i < 0 || j < 0 || i >= n || j >= n ? 1 : out[j * n + i];
  };
}

export function layLand(data, shape, ground, renderer) {
  const uniforms = { uTurn: { value: new Vector2(...shape.turn) } }, used = [];
  SHEETS.forEach(([box, size, kindSize], i) => {
    const { color, kind } = paintGround(shape, box, Math.min(size, renderer.capabilities.maxTextureSize), kindSize);
    if (i === 0) ground.kindAt = kindOf(kind, box, 1);
    if (i === 2) ground.farKind = kindOf(kind, box, 16);
    const sheet = (canvas, look) => {
      const texture = new CanvasTexture(canvas);
      if (look) texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      texture.onUpdate = () => { canvas.width = canvas.height = 1; }; // 올린 뒤에는 원본이 필요 없다
      used.push(texture);
      return { value: texture };
    };
    uniforms[`uLand${i}`] = sheet(color, true);
    uniforms[`uKind${i}`] = sheet(kind, false);
    uniforms[`uBox${i}`] = { value: new Vector3(...box) };
  });
  const cuts = shape.tunnels.flatMap(({ pts, floor, half, car }) => pts.slice(1).map((b, i) => [new Vector4(...pts[i], ...b), new Vector4(floor[i], floor[i + 1], half, car ? 4.2 : 2.9)]));
  uniforms.uCutA = { value: cuts.map((c) => c[0]) };
  uniforms.uCutB = { value: cuts.map((c) => c[1]) };
  const material = dress(new MeshLambertMaterial(), "land", { uniforms, head: `#define CUTS ${cuts.length}\n${LAND}`, color: LAND_COLOR, light: LAND_LIGHT });
  const mesh = new Mesh(landGeometry(ground), material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.textures = used;
  return mesh;
}

// ── 면을 모으는 상자 ────────────────────────────────────────

const STRIDE = 14; // 자리 3, 방향 3, 벽 위의 자리(벽 따라 m, 위로 m, 벽 길이, 벽 높이) 4, 생김새 4

export class Pile {
  constructor(room = 4096) {
    this.data = new Float32Array(room * STRIDE);
    this.index = new Uint32Array(room * 2);
    this.count = 0;
    this.used = 0;
  }

  point(x, h, y, nx, nh, ny, u, v, long, high, look) {
    if ((this.count + 1) * STRIDE > this.data.length) { const more = new Float32Array(this.data.length * 2); more.set(this.data); this.data = more; }
    const d = this.data, o = this.count * STRIDE;
    d[o] = x; d[o + 1] = h; d[o + 2] = -y;
    d[o + 3] = nx; d[o + 4] = nh; d[o + 5] = -ny;
    d[o + 6] = u; d[o + 7] = v; d[o + 8] = long; d[o + 9] = high;
    d[o + 10] = look[0]; d[o + 11] = look[1]; d[o + 12] = look[2]; d[o + 13] = look[3];
    return this.count++;
  }

  face(a, b, c) {
    if (this.used + 3 > this.index.length) { const more = new Uint32Array(this.index.length * 2); more.set(this.index); this.index = more; }
    this.index[this.used++] = a; this.index[this.used++] = b; this.index[this.used++] = c;
  }

  quad(a, b, c, d) { this.face(a, b, c); this.face(a, c, d); }

  // 바깥에서 볼 때 a가 왼쪽인 벽
  wall([ax, ay], [bx, by], low, high, look, lowB = low, highB = high) {
    const long = Math.hypot(bx - ax, by - ay) || 1e-6, nx = (by - ay) / long, ny = (ax - bx) / long, tall = high - low;
    const p = (x, y, h, u, v) => this.point(x, h, y, nx, 0, ny, u, v, long, tall, look);
    this.quad(p(ax, ay, low, 0, 0), p(bx, by, lowB, long, 0), p(bx, by, highB, long, highB - lowB), p(ax, ay, high, 0, tall));
  }

  // 위를 보는 면. down이면 아래를 보는 면
  cap(ring, h, look, down = false) {
    const high = typeof h === "function" ? h : () => h;
    const first = ring.map(([x, y]) => this.point(x, high(x, y), y, 0, down ? -1 : 1, 0, x, y, 0, 0, look))[0];
    for (const [a, b, c] of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) down ? this.face(first + a, first + c, first + b) : this.face(first + a, first + b, first + c);
  }

  prism(ring, low, high, look, roof = look) {
    ring.forEach((a, i) => this.wall(a, ring[(i + 1) % ring.length], low, high, look));
    this.cap(ring, high, roof);
  }

  // 가운데 (x, y), 긴 쪽 방향이 (cos, sin)인 네모 기둥. bottom이면 바닥 면도 만든다
  box(x, y, [cos, sin], long, deep, low, high, look, bottom = false, roof = look) {
    const corner = (a, b) => [x + (cos * a * long) / 2 - (sin * b * deep) / 2, y + (sin * a * long) / 2 + (cos * b * deep) / 2];
    const ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    this.prism(ring, low, high, look, roof);
    if (bottom) this.cap(ring, low, look, true);
  }

  // a에서 b까지 둥근 막대. 두 끝은 [x, y, 높이]이고 굵기(반지름)는 ra에서 rb로 바뀐다
  rod(a, b, ra, rb, look, sides = 8) {
    const to = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...to) || 1e-6, d = to.map((v) => v / long);
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const side = cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]), l = Math.hypot(...side), u = side.map((v) => v / l), w = cross(d, u);
    const put = (p, n, v, s) => this.point(p[0], p[2], p[1], n[0], n[2], n[1], v, s, long, ra, look), rim = [];
    for (let k = 0; k <= sides; k++) {
      const c = Math.cos((k / sides) * Math.PI * 2), s = Math.sin((k / sides) * Math.PI * 2), n = u.map((v, i) => v * c + w[i] * s);
      rim.push([a.map((v, i) => v + n[i] * ra), b.map((v, i) => v + n[i] * rb), n, (k / sides) * Math.PI * 2 * ra]);
    }
    for (let k = 0; k < sides; k++) {
      const [p, q, n, v] = rim[k], [r, s, m, t] = rim[k + 1];
      this.quad(put(p, n, v, 0), put(r, m, t, 0), put(s, m, t, long), put(q, n, v, long));
      if (rb > 0.004) this.face(put(b, d, 0, 0), put(q, d, 0, 0), put(s, d, 0, 0));
      if (ra > 0.004) { const back = d.map((x) => -x); this.face(put(a, back, 0, 0), put(r, back, 0, 0), put(p, back, 0, 0)); }
    }
  }

  geometry() {
    const { count, data } = this, out = new BufferGeometry();
    const part = (name, from, size) => {
      const values = new Float32Array(count * size);
      for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) values[i * size + k] = data[i * STRIDE + from + k];
      out.setAttribute(name, new BufferAttribute(values, size));
    };
    part("position", 0, 3);
    part("normal", 3, 3);
    part("aWall", 6, 4);
    part("aLook", 10, 4);
    out.setIndex(new BufferAttribute(this.index.slice(0, this.used), 1));
    this.data = this.index = null;
    return out;
  }
}

export const PILE_HEAD = `attribute vec4 aWall, aLook; varying vec4 vWall; flat varying vec4 vLook; varying vec3 vFace;`;
export const PILE_VERTEX = `vWall = aWall; vLook = aLook; vFace = normal;`;
export const PILE_FRAGMENT = `varying vec4 vWall; flat varying vec4 vLook; varying vec3 vFace;`;

export const GLASS = /* glsl */ `
float glass = 0., lamp = 0.;
vec3 behind = vec3(0.);
vec3 throughGlass(vec3 c, float shine) { // 유리에 비친 하늘을 얹는다
  if (glass < .003) return c;
  vec3 v = normalize(vAt - cameraPosition), n = normalize(vFace), r = reflect(v, n);
  float f = shine + (1. - shine) * pow(1. - abs(dot(v, n)), 4.);
  r.y = abs(r.y) + .03;
  return mix(c, mix(behind, skyColor(normalize(r)) * .92, clamp(f, 0., 1.)), glass);
}`;

// ── 둘레 건물 ───────────────────────────────────────────────

const TOWN_COLOR = /* glsl */ `
int style = int(vLook.x + .5);
float seed = vLook.y, far = distance(cameraPosition, vAt), detail = exp(-far / 220.);
vec3 skin;
if (vLook.w > .5) { // 지붕
  skin = seed < .42 && vLook.z < 40. ? mix(${rgb("#6F9A7C")}, ${rgb("#7FA08A")}, hash(vec2(seed, 2.))) : mix(${rgb("#A7A59E")}, ${rgb("#8F8E89")}, hash(vec2(seed, 5.)));
  skin *= mix(.82, 1.1, texture2D(uNoise, vWall.xy * .045).r);
} else {
  float pick = hash(vec2(seed, 9.)), wide = vWall.z, tall = vWall.w;
  float bayWide = 3.5, story = 3.15;
  vec4 hole = vec4(.18, .82, .3, .8);
  vec3 trim = vec3(0.);
  if (style == 1) {
    skin = pick < .4 ? ${rgb("#DAD4C8")} : pick < .7 ? ${rgb("#D3D2CE")} : ${rgb("#CDBFA9")};
    trim = pick < .5 ? ${rgb("#7E7468")} : ${rgb("#8C8F93")};
    hole = vec4(.08, .92, .2, .88);
  } else if (style == 2) {
    skin = pick < .55 ? ${rgb("#DCD6CA")} : pick < .8 ? ${rgb("#D2CBBB")} : ${rgb("#CFC4B4")};
    trim = pick < .4 ? ${rgb("#B49B7C")} : pick < .7 ? ${rgb("#93A3A6")} : ${rgb("#A98F86")};
    hole = vec4(.03, .97, .36, .92);
  } else if (style == 3) {
    skin = pick < .5 ? ${rgb("#8C959C")} : ${rgb("#A8A9A6")};
    trim = ${rgb("#5C656C")};
    bayWide = 1.8; story = 3.9;
    hole = vec4(.05, .95, .1, .94);
  } else if (style == 4) {
    skin = pick < .5 ? ${rgb("#C39A78")} : ${rgb("#D8CDB8")};
    trim = ${rgb("#A5765A")};
    bayWide = 4.4; story = 3.6;
    hole = vec4(.1, .9, .3, .82);
  } else {
    skin = pick < .3 ? ${rgb("#A5755E")} : pick < .5 ? ${rgb("#C9BBA2")} : pick < .7 ? ${rgb("#B3B0A9")} : pick < .88 ? ${rgb("#D9D4CA")} : ${rgb("#8E6F5F")};
    trim = skin * .8;
  }
  if (style == 1 || style == 2) if (wide < 14.5) hole = vec4(.36, .64, .42, .82); // 아파트 옆벽에는 창이 적다
  float bays = max(1., floor(wide / bayWide + .5)), floors = max(1., floor(tall / story + .2));
  vec2 g = vec2(vWall.x / wide * bays, vWall.y / tall * floors), w = max(fwidth(vWall.xy) * vec2(bays / wide, floors / tall), 1e-4);
  float blur = smoothstep(.25, 1.1, max(w.x, w.y));
  vec2 cell = floor(g);
  float grid = band(g.x, hole.x, hole.y, w.x) * band(g.y, hole.z, hole.w, w.y);
  if (wide < 2.2) grid = 0.;
  skin *= mix(.88, 1.08, texture2D(uNoise, vWall.xy * .021 + seed).g);
  if (style == 1) { skin = mix(skin, trim, band(g.x / 4., .0, .1, w.x / 4.) * .85); skin = mix(skin, skin * .8, band(g.y, .0, .07, w.y)); }
  if (style == 2) skin = mix(skin, trim, step(tall - 2.2, vWall.y) * .7);
  if (style == 4) skin = mix(skin, trim, band(g.y, .0, .16, w.y) * .7);
  if (style == 3) skin = mix(skin, trim, band(g.y, .94, 1., w.y));
  glass = grid;
  behind = mix(vec3(.035, .042, .05), vec3(.2, .19, .17), step(.72, hash(cell + seed * 31.)) * (1. - blur) * .6);
  if ((style == 0 || style == 3) && vWall.y < 3.7 && tall > 6.) { // 1층 가게와 간판
    float shop = floor(vWall.x / 5.2), sx = fract(vWall.x / 5.2), bright = hash(vec2(shop, seed * 77.));
    glass = band(vWall.x / 5.2, .05, .95, w.x) * step(.35, vWall.y) * step(vWall.y, 2.75);
    behind = vec3(.09, .08, .07) + vec3(.5, .42, .3) * uNight * step(.35, bright) * .9;
    vec3 sign = bright < .2 ? ${rgb("#B5382E")} : bright < .38 ? ${rgb("#2D5F9E")} : bright < .52 ? ${rgb("#2F7D53")} : bright < .66 ? ${rgb("#D9A32B")} : bright < .84 ? ${rgb("#ECE9E1")} : ${rgb("#33373B")};
    float board = step(2.85, vWall.y) * step(vWall.y, 3.55) * step(.04, sx) * step(sx, .96);
    skin = mix(skin, sign, board * detail * .9);
    lamp += board * uNight * detail * .8 * step(.3, bright);
  }
  float crowd = hash(floor(cell / vec2(3., 2.)) + seed * 19.); // 창이 화소보다 작아지면 몇 집을 묶어 듬성듬성 밝힌다
  float lit = mix(step(1. - uLit, hash(cell * 1.7 + seed * 57.)), uLit * crowd * crowd * 1.1, blur);
  behind += mix(vec3(1., .74, .44), vec3(.8, .9, 1.), step(.7, hash(cell + seed * 13.)) * (1. - blur)) * lit * .62;
  skin *= mix(.72, 1., smoothstep(0., 5., vWall.y));
}
diffuseColor.rgb = skin;`;

export function buildTown(data, shape, ground) {
  const near = new Pile(40000), far = new Pile(90000);
  shape.around.forEach(({ ring, base, height, style }, i) => {
    const [x, y] = ring[0], pile = Math.hypot(x, y) < 1000 ? near : far, seed = ((i * 0.6180339) % 1) + 0.001;
    // 언덕의 건물은 땅속에서부터 올린다
    pile.prism(ring, base - (base > 6 ? 10 : 1), base + height, [style, seed, height, 0], [style, seed, height, 1]);
  });
  // 지도에서 건물을 받아 온 범위 밖의 먼 동네는 있을 법한 크기의 상자로 어림해 채운다
  let seed = 7;
  const luck = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), SPAN = 130, EDGE = 2560;
  for (let i = -47; i <= 47; i++) for (let j = -47; j <= 47; j++) {
    const a = luck(), b = luck(), c = luck(), d = luck(), x = (i + 0.2 + a * 0.6) * SPAN, y = (j + 0.2 + b * 0.6) * SPAN, away = Math.hypot(x, y);
    if (away < EDGE || away > 6100 || [2, 3].includes(ground.farKind(x, y))) continue;
    const base = ground.at(x, y), turn = Math.sin(Math.round(x / 700) * 3.1 + Math.round(y / 700) * 5.7) * 3, tall = base > 34 ? 8 + c * 7 : c < 0.42 ? 38 + d * 48 : 9 + d * 16;
    for (const k of tall > 30 ? [-32, 32] : [-26, 0, 26]) {
      const px = x - Math.sin(turn) * k, py = y + Math.cos(turn) * k;
      if ([2, 3].includes(ground.farKind(px, py))) continue;
      far.box(px, py, [Math.cos(turn), Math.sin(turn)], tall > 30 ? 46 : 34, tall > 30 ? 13 : 17, base - 8, base + tall * (0.9 + luck() * 0.2), [tall > 30 ? 1 : 0, a * 0.98 + 0.01, tall, 0], false, [0, a, tall, 1]);
    }
  }
  const material = dress(new MeshLambertMaterial(), "town", {
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + GLASS, color: TOWN_COLOR,
    light: `outgoingLight = throughGlass(outgoingLight, .16) + diffuseColor.rgb * lamp;`,
  });
  return [near, far].map((pile, i) => {
    const mesh = new Mesh(pile.geometry(), material);
    mesh.castShadow = i === 0;
    mesh.receiveShadow = i === 0;
    mesh.frustumCulled = false;
    return mesh;
  });
}

// ── 단지 ────────────────────────────────────────────────────

const TOWER_HEAD = /* glsl */ `
uniform sampler2D uCells, uMarks;
uniform int uShow;
uniform vec4 uPick;
const float DEEP = 4.4;
// 창 안쪽 방. 유리를 지난 시선이 벽, 천장, 바닥 가운데 먼저 닿는 곳의 색이다. at은 유리 위의 자리(m), size는 방의 폭과 높이
vec3 room(vec2 at, vec2 size, vec3 ray, float luck, float on) {
  vec3 to = 1. / (abs(ray) + 1e-4);
  float tx = (ray.x > 0. ? size.x - at.x : at.x) * to.x, ty = (ray.y > 0. ? size.y - at.y : at.y) * to.y, tz = DEEP * to.z, t = min(min(tx, ty), tz);
  vec3 hit = vec3(at, 0.) + ray * t;
  vec3 c = t == ty ? (ray.y > 0. ? vec3(.78, .76, .72) : ${rgb("#9A7B5C")}) : mix(vec3(.74, .70, .64), vec3(.60, .62, .62), step(.6, luck)) * (t == tz ? .92 : .8);
  if (t == tz && hit.x > size.x * .25 && hit.x < size.x * .7 && hit.y < 1.0 && luck > .35) c = vec3(.30, .27, .24) * (.6 + luck);
  vec3 bulb = vec3(size.x * .5, size.y - .1, DEEP * .5) - hit;
  float glow = on * (.55 + 1.1 / (.7 + dot(bulb, bulb)));
  return c * (mix(vec3(1., .78, .52), vec3(.92, .95, 1.), step(.72, luck)) * glow * .62 + (uHorizon * .30 + uSunColor * .02) * exp(-hit.z * .42) * (1. - uNight * .9));
}
vec3 riverColor(float v) { return v < .5 ? ${rgb("#B9B1A4")} : mix(${rgb("#CFE0F2")}, ${rgb("#0F4FB4")}, pow(clamp(v / 120., 0., 1.), .8)); }
vec3 sunColor(float v) { return v < .5 ? ${rgb("#8792A0")} : mix(${rgb("#F5E8CB")}, ${rgb("#E06A00")}, pow(clamp(v / 96., 0., 1.), .9)); }`;

const TOWER_COLOR = /* glsl */ `
int kind = int(vLook.w + .5);
float far = distance(cameraPosition, vAt), painted = 0.;
vec2 px = fwidth(vWall.xy);
float stain = texture2D(uNoise, vWall.xy * .037).r, dust = texture2D(uNoise, vWall.xy * .61).g;
vec3 ivory = ${rgb("#DDD3C2")}, bronze = ${rgb("#6A5746")}, sand = ${rgb("#BFAE95")}, stone = ${rgb("#A3988A")};
vec3 skin = ivory;
if (kind == 0) {
  float wide = vWall.z / vLook.y, x = vWall.x / wide, y = (vWall.y - 2.5) / 3.1;
  float wx = max(px.x / wide, 1e-4), wy = max(px.y / 3.1, 1e-4), blur = smoothstep(.2, .9, max(wx, wy));
  float bay = vLook.x + floor(x), level = floor(y), type = hash(vec2(bay, 3.7));
  vec2 f = vec2(fract(x), fract(y));
  bool lives = y >= 0. && y < vLook.z;
  vec4 hole = type < .56 ? vec4(.09, .91, .15, .94) : type < .87 ? vec4(.2, .8, .33, .9) : vec4(.36, .64, .42, .86);
  float slab = band(y, 0., .125, wy), column = 1. - band(x, .085, .915, wx);
  skin = mix(type < .56 ? sand : mix(ivory, sand, .55), ivory, max(slab, column));
  if (type >= .56 && type < .87) skin = mix(skin, bronze, band(x, .2, .8, wx) * band(y, .15, .33, wy) * .75);
  if (lives) {
    float open = band(x, hole.x, hole.y, wx) * band(y, hole.z, hole.w, wy);
    float sx = .05 / wide, sy = .05 / 3.1;
    float pane = band(x, hole.x + sx, hole.y - sx, wx) * band(y, hole.z + sy, hole.w - sy, wy);
    if (type < .56) pane *= 1. - band(x, .5 - sx * .6, .5 + sx * .6, wx) - band(x, .29 - sx * .3, .29 + sx * .3, wx) * .7;
    skin = mix(skin, bronze * .55, open);
    glass = clamp(pane, 0., 1.);
    float luck = hash(vec2(bay * 1.31, level * 2.17)), on = mix(step(1. - uLit, hash(vec2(level * 1.3, bay * .7))), uLit, blur);
    vec3 n = normalize(vFace), v = normalize(vAt - cameraPosition);
    vec3 plain = vec3(.052, .055, .06) + vec3(1., .78, .52) * on * .5;
    if (far < 190. && blur < 1.) {
      vec3 along = vec3(n.z, 0., -n.x);
      behind = room(vec2(f.x * wide, f.y * 3.1), vec2(wide, 2.95), vec3(dot(v, along), v.y, max(-dot(v, n), .02)), luck, on);
      float drawn = .06 + .3 * hash(vec2(level * 3.1, bay * 2.3)), edge = min(f.x - hole.x, hole.y - f.x) / (hole.y - hole.x);
      float cloth = smoothstep(drawn + .01, drawn - .01, edge) * step(.3, luck), fold = .82 + .18 * sin(f.x * wide * 42.);
      behind = mix(behind, vec3(.66, .63, .57) * fold * ((uHorizon * .42 + uSunColor * .035) * (1. - uNight * .92) + vec3(1., .78, .54) * on * .34), cloth);
      if (type < .56) behind = mix(behind, behind * .55 + uHorizon * .12 * (1. - uNight), band(y, hole.z, .43, wy) * .55); // 유리 난간
      behind = mix(behind, plain, max(blur, smoothstep(120., 190., far)));
    } else behind = plain;
    if (uShow > 0) {
      vec4 c = texelFetch(uCells, ivec2(int(bay), int(level)), 0) * 255., m = texelFetch(uMarks, ivec2(int(bay), int(level)), 0);
      if (c.r < 254.5) {
        vec3 tint = uShow == 1 ? riverColor(c.r) : uShow == 2 ? sunColor(c.g) : mix(ivory * .92, m.rgb, m.a);
        float frame = 1. - band(x, .04, .96, wx) * band(y, .05, .95, wy);
        skin = mix(skin, tint, .94) * (1. - frame * .3);
        painted = uShow == 3 ? m.a : 1.;
        glass *= .1;
      }
      if (uPick.z > .5 && abs(bay - uPick.x) < .5 && abs(level - uPick.y) < .5) { skin = vec3(1., .82, .2); painted = 1.; glass = 0.; }
    }
    if (level > vLook.z - 1.5) skin = mix(skin, bronze * 1.5, slab * .8);
  } else if (y < 0.) { // 1층 아래의 돌벽
    vec2 q = vec2(vWall.x / 1.2 + .5 * mod(floor(vWall.y / .6), 2.), vWall.y / .6);
    skin = stone * (.9 + .2 * hash(floor(q))) * (1. - (1. - band(q.x, .008, .992, px.x / 1.2 + 1e-4) * band(q.y, .016, .984, px.y / .6 + 1e-4)) * .35 * exp(-far / 90.));
  }
} else if (kind == 2) skin = mix(${rgb("#A9A6A0")}, ${rgb("#8D8B86")}, stain); // 지붕
else if (kind == 3) { // 꼭대기
  float r = band(vWall.x / .9, .0, .5, px.x / .9 + 1e-4);
  skin = mix(bronze * 1.25, ivory, r);
  lamp = (.25 + .75 * r) * uNight * .5 * smoothstep(0., 9., vWall.y);
} else if (kind == 4) skin = bronze;
skin *= mix(.93, 1.05, stain) * mix(.96, 1.03, dust);
if (kind != 2) skin *= mix(.74, 1., smoothstep(-.5, 4.5, vAt.y));
diffuseColor.rgb = skin;`;

export function buildTowers(data, shape) {
  const [plinth, story] = data.floor, main = new Pile(12000), walls = [], group = new Group();
  let bay = 0;
  shape.blocks.forEach((block, b) => {
    const relief = new Pile(6000);
    block.wings.forEach(({ ring, top, levels, bays }, w) => {
      ring.forEach((a, i) => {
        const c = ring[(i + 1) % ring.length], long = Math.hypot(c[0] - a[0], c[1] - a[1]), n = bays[i]; // 벽마다의 창 수. 여기서 다시 세면 브라우저마다 반올림이 달라 아래의 값이 밀린다
        main.wall(a, c, 0, top, [bay, n, levels, n ? 0 : 1]);
        if (!n) return;
        const ux = (c[0] - a[0]) / long, uy = (c[1] - a[1]) / long, nx = uy, ny = -ux;
        walls.push({ block: b, wing: w, a, c, long, bays: n, first: bay, levels, top, nx, ny });
        bay += n;
        // 가까이서 올려다볼 때 보이는 기둥과 층 사이 띠
        const strip = (from, to, low, high, out, look) => {
          const p = (s, o) => [a[0] + ux * s + nx * o, a[1] + uy * s + ny * o];
          relief.wall(p(from, out), p(to, out), low, high, look);
          relief.wall(p(from, 0), p(from, out), low, high, look);
          relief.wall(p(to, out), p(to, 0), low, high, look);
          if (high < top - 0.1) relief.cap([p(from, 0), p(from, out), p(to, out), p(to, 0)], high, look);
          relief.cap([p(from, 0), p(from, out), p(to, out), p(to, 0)], low, look, true);
        };
        const wide = long / n;
        for (let k = 0; k <= n; k++) strip(Math.max(0, k * wide - 0.17), Math.min(long, k * wide + 0.17), plinth - 0.4, top, 0.34, [0, 0, 0, 1]);
        for (let f = 0; f <= levels; f++) strip(0, long, plinth + f * story - 0.06, plinth + f * story + 0.3, f % 4 ? 0.2 : 0.42, [0, 0, 0, f === levels ? 4 : 1]);
      });
      main.cap(ring, top - 1.1, [0, 0, 0, 2]);
      ring.forEach((a, i) => main.wall(ring[(i + 1) % ring.length], a, top - 1.1, top, [0, 0, 0, 1])); // 난간벽 안쪽
    });
    for (const { ring, top } of block.crown) main.prism(ring, Math.max(...block.wings.map((w) => w.top)) - 1.2, top, [0, 0, 0, 3], [0, 0, 0, 2]);
    block.relief = relief;
  });
  // 칸마다 한강이 보이는 각도와 햇빛 시간: 가로가 칸, 세로가 층
  const floors = Math.max(...walls.map((w) => w.levels)), cells = new Uint8Array(bay * floors * 4).fill(255);
  const { river, sun, run } = Object.fromEntries(Object.entries(data.cells).map(([k, v]) => [k, bytes(v)]));
  let from = 0;
  for (const wall of walls) {
    wall.cell = from;
    for (let k = 0; k < wall.bays; k++) for (let f = 0; f < wall.levels; f++, from++) cells.set([river[from], sun[from]], (f * bay + wall.first + k) * 4);
  }
  if (from !== river.length) throw new Error("창의 수가 자료와 다르다");
  const sheet = (values) => {
    const texture = new DataTexture(values, bay, floors, RGBAFormat);
    texture.magFilter = texture.minFilter = NearestFilter;
    texture.needsUpdate = true;
    return texture;
  };
  const marks = sheet(new Uint8Array(bay * floors * 4));
  const uniforms = { uCells: { value: sheet(cells) }, uMarks: { value: marks }, uShow: { value: 0 }, uPick: { value: new Vector4() } };
  const material = dress(new MeshLambertMaterial(), "towers", {
    uniforms, vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + GLASS + TOWER_HEAD, color: TOWER_COLOR,
    light: `outgoingLight = throughGlass(outgoingLight, .1) + diffuseColor.rgb * (lamp + painted * uNight * .5);`,
  });
  const body = new Mesh(main.geometry(), material);
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  shape.blocks.forEach((block) => {
    const mesh = new Mesh(block.relief.geometry(), material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    block.relief = mesh;
    group.add(mesh);
  });
  return { group, walls, uniforms, marks, floors, bays: bay, values: { river, sun, run } };
}

// ── 다리, 지하보도, 현관 ────────────────────────────────────

// 생김새 네 값은 빨강, 초록, 파랑, 밤에 켜지는 세기. aWall의 뒤 두 값은 어둡게 할 몫과 늘 켜져 있는 세기로 쓴다
export function stuffMaterial() {
  return dress(new MeshLambertMaterial(), "stuff", {
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT,
    color: `diffuseColor.rgb = vLook.rgb * mix(.9, 1.07, texture2D(uNoise, vWall.xy * .19).r) * (vWall.w < -1.5 ? .5 : 1.);`,
    light: `if (abs(vWall.w + 1.) < .4) outgoingLight = diffuseColor.rgb * vec3(1., .91, .78) * .6; // 지하보도 안은 밤낮없이 등불로 밝다
      outgoingLight += vLook.rgb * vLook.a * (vLook.a > 1.5 ? 1. : uNight);`,
  });
}

export const paint = (hex, glow = 0) => { const c = new Color(hex); return [c.r, c.g, c.b, glow]; };

function dark(pile, build) { // 해가 들지 않는 지하보도 안
  const from = pile.count;
  build();
  for (let i = from; i < pile.count; i++) pile.data[i * STRIDE + 9] = -1;
}

export function buildBridges(pile, shape, ground) {
  const deck = paint("#6F7275"), side = paint("#B9B6AE"), rail = paint("#D5D3CB"), leg = paint("#A5A29A");
  for (const { ring, top, thick } of shape.bridges) {
    pile.cap(ring, top, deck);
    pile.cap(ring, top - thick, side, true);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], over = ground.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < top - 1.2;
      pile.wall(a, b, top - thick, top + (over ? 0.95 : 0), side);
      if (over) pile.wall(b, a, top, top + 0.95, rail);
    });
    // 다리 기둥: 가장 먼 두 점을 잇는 줄을 따라가며 폭을 재서 세운다
    let ends = [ring[0], ring[1]], most = 0;
    for (const a of ring) for (const b of ring) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > most) { most = l; ends = [a, b]; } }
    const ux = (ends[1][0] - ends[0][0]) / most, uy = (ends[1][1] - ends[0][1]) / most;
    for (let s = 20; s < most - 10; s += top > 0 ? 48 : 24) {
      const x = ends[0][0] + ux * s, y = ends[0][1] + uy * s, hits = [];
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length], da = (a[0] - x) * ux + (a[1] - y) * uy, db = (b[0] - x) * ux + (b[1] - y) * uy;
        if (da < 0 !== db < 0) { const t = da / (da - db); hits.push((a[0] + (b[0] - a[0]) * t - x) * -uy + (a[1] + (b[1] - a[1]) * t - y) * ux); }
      });
      if (hits.length !== 2) continue;
      const m = (hits[0] + hits[1]) / 2, wide = Math.abs(hits[0] - hits[1]), px = x - uy * m, py = y + ux * m, foot = ground.at(px, py);
      if (foot < top - thick - 2) pile.box(px, py, [-uy, ux], wide * (top > 0 ? 0.62 : 0.8), top > 0 ? 3 : 1.4, foot - 1, top - thick, leg);
    }
  }
  for (const { half, a, dir, from, to } of spans(shape, ground)) {
    const at = (s, o = 0) => [a[0] + dir[0] * s - dir[1] * o, a[1] + dir[1] * s + dir[0] * o];
    pile.box(...at((from + to) / 2), dir, to - from, half * 2, FOOTBRIDGE - 0.5, FOOTBRIDGE, paint("#A08C74"), true);
    for (const s of [-1, 1]) {
      pile.box(...at((from + to) / 2, s * half), dir, to - from, 0.06, FOOTBRIDGE + 0.98, FOOTBRIDGE + 1.05, paint("#6E665C"), true);
      for (let k = from; k <= to; k += 1.6) pile.box(...at(k, s * half), dir, 0.05, 0.05, FOOTBRIDGE, FOOTBRIDGE + 1, paint("#6E665C"));
    }
  }
}

export const FOOTBRIDGE = -5.1; // 강 위로 걷는 다리의 높이

export const inside = (x, y, ring) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};

// 물 위를 걷는 다리의 곧은 토막들: a에서 dir로 from부터 to(m)까지. 뭍에 닿는 끝은 땅이 다리만큼 높아지는 곳까지 늘이고,
// 섬 바닥 위를 도는 산책길은 섬이 대신하므로 뺀다
export function spans(shape, ground) {
  const isle = (p) => shape.floats.some(({ ring }) => inside(...p, ring));
  return shape.footbridges.flatMap(({ half, pts }) => pts.slice(1).map((b, i) => {
    const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    if (isle(a) && isle(b) && isle([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) return null;
    const reach = (p, sign) => { let s = 0; while (s < 12 && !isle(p) && ground.at(p[0] + dir[0] * s * sign, p[1] + dir[1] * s * sign) < FOOTBRIDGE - 0.55) s += 0.5; return s + 0.6; };
    return { half, a, b, dir, from: i ? -half : -reach(a, -1), to: i < pts.length - 2 ? l + half : l + reach(b, 1) };
  })).filter(Boolean);
}

export function buildTunnels(pile, shape, ground) {
  for (const { pts, floor, half, car } of shape.tunnels) {
    const clear = car ? 4.2 : 2.9, ground0 = paint(car ? "#5F6266" : "#B4AA9A"), wall = paint(car ? "#A9A79F" : "#D8CFBF"), top = paint("#8F8C85"), strip = paint("#FFE9C4", 2.4);
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = Math.ceil(l / 1.5);
      const at = (k) => {
        const s = (l * k) / n, x = a[0] + ux * s, y = a[1] + uy * s, f = floor[i] + ((floor[i + 1] - floor[i]) * k) / n;
        const left = [x - uy * half, y + ux * half], right = [x + uy * half, y - ux * half];
        return { x, y, f, left, right, hl: ground.at(...left), hr: ground.at(...right), covered: Math.min(ground.at(...left), ground.at(...right), ground.at(x, y)) > f + clear + 0.15 };
      };
      for (let k = 0; k < n; k++) {
        const p = at(k), q = at(k + 1), roofed = p.covered && q.covered;
        const build = () => {
          const h = [p.f, p.f, q.f, q.f].map((v) => v + 0.02), ring = [p.left, p.right, q.right, q.left];
          const v = ring.map(([x, y], j) => pile.point(x, h[j], y, 0, 1, 0, x, y, 0, 0, ground0));
          pile.quad(v[0], v[1], v[2], v[3]);
          const high = (s, t) => (roofed ? s.f + clear : Math.max(t, s.f) + 0.9);
          pile.wall(q.right, p.right, q.f, high(q, q.hr), wall, p.f, high(p, p.hr));
          pile.wall(p.left, q.left, p.f, high(p, p.hl), wall, q.f, high(q, q.hl));
          if (!roofed) return;
          const c = ring.map(([x, y], j) => pile.point(x, (j < 2 ? p.f : q.f) + clear, y, 0, -1, 0, x, y, 0, 0, top));
          pile.quad(c[3], c[2], c[1], c[0]);
          if (k % 4 === 1) for (const s of car ? [-0.5, 0.5] : [0]) pile.box((p.x + q.x) / 2 - uy * half * s, (p.y + q.y) / 2 + ux * half * s, [ux, uy], 1.3, 0.22, (p.f + q.f) / 2 + clear - 0.12, (p.f + q.f) / 2 + clear - 0.02, strip, true);
        };
        roofed ? dark(pile, build) : build();
        if (!roofed) { // 밖에서 보이는 난간벽
          pile.wall(p.right, q.right, p.hr - 1, p.hr + 0.9, wall, q.hr - 1, q.hr + 0.9);
          pile.wall(q.left, p.left, q.hl - 1, q.hl + 0.9, wall, p.hl - 1, p.hl + 0.9);
        }
        if (p.covered !== q.covered) { // 입구의 보
          const e = p.covered ? p : q, high = Math.max(e.hl, e.hr, ground.at(e.x, e.y)) + 0.9;
          pile.box(e.x, e.y, [-uy, ux], half * 2 + 1.4, 0.8, e.f + clear, Math.max(high, e.f + clear + 1), paint(car ? "#9B988F" : "#CBBFAA"), true);
        }
      }
    });
  }
}

export function buildDoors(pile, shape) {
  const bronze = paint("#4E4137"), stone = paint("#B7AB99"), light = paint("#FFDDAA", 1.9), glass = paint("#5C6468", 0.5);
  for (const { door } of shape.blocks) {
    const [x, y, nx, ny] = door, dir = [-ny, nx], at = (out, side = 0) => [x + nx * out - ny * side, y + ny * out + nx * side];
    pile.box(...at(1.1), dir, 5, 2.2, 0, 3.2, stone);
    pile.box(...at(2.24), dir, 2.6, 0.12, 0.12, 2.6, glass);
    for (const s of [-1.34, 0, 1.34]) pile.box(...at(2.3, s), dir, 0.09, 0.1, 0.1, 2.68, bronze);
    pile.box(...at(2.3), dir, 2.8, 0.1, 2.6, 2.72, bronze);
    pile.box(...at(2.4), dir, 6.4, 4.6, 3.2, 3.62, bronze, true);
    for (const s of [-1.6, 0, 1.6]) pile.box(...at(3.4, s), dir, 0.5, 0.5, 3.12, 3.19, light, true);
    for (const s of [-2.9, 2.9]) pile.box(...at(4.4, s), dir, 0.26, 0.26, 0, 3.2, bronze);
  }
}

export function buildRails(pile, shape, ground) {
  const wall = paint("#BDBAB1"), pipe = paint("#7F8A8C");
  for (const line of shape.rails) {
    line.slice(1).forEach((b, i) => {
      const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.ceil(l / 10);
      for (let k = 0; k < n; k++) {
        const s = (l * (k + 0.5)) / n, x = a[0] + dir[0] * s, y = a[1] + dir[1] * s, h = ground.at(x, y);
        if (shape.tunnels.some((t) => Math.abs(across(t, x, y)) < t.half + 1 && h < 0.5)) continue;
        pile.box(x, y, dir, l / n + 0.05, 0.3, h - 1, h + 0.75, wall);
        pile.box(x, y, dir, l / n + 0.05, 0.08, h + 0.95, h + 1.05, pipe, true);
      }
    });
  }
}

export const across = ({ pts }, x, y) => { // 지하보도 가운데 줄에서 옆으로 떨어진 거리. 앞뒤로 벗어나면 아주 먼 값
  const a = pts[0], b = pts[pts.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l);
  return t < 0 || t > 1 ? 1e9 : ((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / l;
};

// 벽 위쪽에 붙이는 동 번호판과 현관의 작은 번호판
export function buildSigns(shape, towers) {
  const { blocks } = shape, columns = 4, rows = Math.ceil(blocks.length / columns), canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = rows * 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#54463A";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#FBF3E2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 104px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  blocks.forEach((b, i) => ctx.fillText(b.name, (i % columns) * 256 + 128, Math.floor(i / columns) * 128 + 70));
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const at = [], normal = [], uv = [], index = [];
  const board = (i, x, y, h, nx, ny, wide) => {
    const n = at.length / 3, tall = wide / 2, u = (i % columns) / columns, v = 1 - Math.floor(i / columns) / rows;
    for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { // 바깥에서 볼 때 왼쪽 아래부터
      at.push(x - (ny * a * wide) / 2, h + b * tall, -(y + (nx * a * wide) / 2));
      normal.push(nx, 0, -ny);
      uv.push(u + (a > 0 ? 1 / columns : 0), v - (b ? 0 : 1 / rows));
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  blocks.forEach(({ door: [x, y, nx, ny], wings }, i) => {
    board(i, x + nx * 4.72, y + ny * 4.72, 3.66, nx, ny, 1.7);
    const best = Math.max(...wings.map((w) => w.top)), used = [];
    const wide = towers.walls.filter((w) => w.block === i && w.top > best - 14 && w.long > 5).sort((a, b) => b.long - a.long);
    for (const w of wide) {
      if (used.length === 4) break;
      if (used.some((o) => o.nx * w.nx + o.ny * w.ny > 0.5)) continue;
      used.push(w);
      const size = Math.min(8, w.long * 0.75);
      board(i, (w.a[0] + w.c[0]) / 2 + w.nx * 0.5, (w.a[1] + w.c[1]) / 2 + w.ny * 0.5, w.top - size / 2 - 0.4, w.nx, w.ny, size);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, dress(new MeshLambertMaterial({ map }), "signs", { light: `outgoingLight += diffuseColor.rgb * uNight * .9;` }));
  mesh.receiveShadow = true;
  return mesh;
}
