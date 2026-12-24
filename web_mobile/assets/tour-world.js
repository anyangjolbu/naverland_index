// 3D 임장의 움직이지 않는 세상: 단지, 다리, 지하보도, 현관, 난간.
// 자료(tour/<단지>.json)의 좌표는 동쪽 x, 북쪽 y이고, 세계에서는 (x, 높이, -y)에 놓인다.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, Group, Mesh, MeshLambertMaterial, NearestFilter,
  RGBAFormat, ShapeUtils, SRGBColorSpace, Vector2, Vector4,
} from "./vendor/three.js?v=188b";
import { dress } from "./tour-air.js?v=20261224h";

export const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const rgb = (hex) => { const c = new Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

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
      if (i === 0) { const p = at(0); pile.wall(p.left, p.right, p.f - 0.6, p.f + 0.02, ground0); } // 길과 바닥이 만나는 턱 밑으로 하늘이 비치지 않게 막는다
      if (i === pts.length - 2) { const p = at(n); pile.wall(p.right, p.left, p.f - 0.6, p.f + 0.02, ground0); }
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
