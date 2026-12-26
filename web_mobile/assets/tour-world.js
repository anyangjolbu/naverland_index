// 3D 임장의 움직이지 않는 세상을 이루는 것: 면을 모으는 상자, 두루 쓰는 재질, 다리, 지하보도, 난간.
// 자료(tour/<단지>.json)의 좌표는 동쪽 x, 북쪽 y이고, 세계에서는 (x, 높이, -y)에 놓인다.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, MeshLambertMaterial, ShapeUtils, Vector2 } from "./vendor/three.js?v=188c";
import { dress } from "./tour-air.js?v=20261227bridge1";
import { half } from "./tour-tier.js?v=20261227bridge1";

export const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const rgb = (hex) => { const c = new Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ── 면을 모으는 상자 ────────────────────────────────────────

const grown = (list, size) => { const more = new list.constructor(size); more.set(list); return more; };

// 바닥과 지붕의 무늬는 가까운 36m 금에서 잰 자리로 적는다. 지도의 자리를 그대로 쓰면 숫자가 커서 짧게 적을 때 어긋난다
export const near = (v) => Math.round(v / 36) * 36;

// 점마다 자리 3, 방향 4(마지막은 쓰지 않는다), 벽 위의 자리(벽 따라 m, 위로 m, 벽 길이, 벽 높이) 4, 생김새 4를 적는다
export class Pile {
  constructor(room = 4096) {
    this.count = this.used = 0;
    this.spots = new Float32Array(room * 3);
    this.turns = new Int8Array(room * 4);
    this.walls = new Float32Array(room * 4);
    this.looks = new Float32Array(room * 4);
    this.index = new Uint32Array(room * 2);
  }

  point(x, h, y, nx, nh, ny, u, v, long, high, look) {
    const at = this.count * 3, o = this.count * 4;
    if (o === this.walls.length) { const room = Math.ceil(this.count * 1.5); this.spots = grown(this.spots, room * 3); for (const name of ["turns", "walls", "looks"]) this[name] = grown(this[name], room * 4); }
    const { spots, turns, walls, looks } = this;
    spots[at] = x; spots[at + 1] = h; spots[at + 2] = -y;
    turns[o] = Math.round(nx * 127); turns[o + 1] = Math.round(nh * 127); turns[o + 2] = Math.round(ny * -127);
    walls[o] = u; walls[o + 1] = v; walls[o + 2] = long; walls[o + 3] = high;
    looks[o] = look[0]; looks[o + 1] = look[1]; looks[o + 2] = look[2]; looks[o + 3] = look[3];
    return this.count++;
  }

  // from번째 점부터는 벽 높이 자리에 다른 뜻의 값을 적는다
  mark(from, value) { for (let i = from; i < this.count; i++) this.walls[i * 4 + 3] = value; }

  // from번째 점부터는 땅에서 솟은 높이를 적어 둔다. 흙탕물이 튄 자국과 바닥 그늘을 그 높이로 그린다
  foot(from, floor) { for (let i = from; i < this.count; i++) this.walls[i * 4 + 2] = -1 - Math.max(-0.9, this.spots[i * 3 + 1] - floor(this.spots[i * 3], -this.spots[i * 3 + 2])); }
  face(a, b, c) {
    if (this.used + 3 > this.index.length) this.index = grown(this.index, Math.ceil(this.index.length / 2) * 3);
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
    const high = typeof h === "function" ? h : () => h, x0 = near(ring[0][0]), y0 = near(ring[0][1]);
    const first = ring.map(([x, y]) => this.point(x, high(x, y), y, 0, down ? -1 : 1, 0, x - x0, y - y0, 0, 0, look))[0];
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
  rod(a, b, ra, rb, look, sides = 8, lids = 3) { // lids: 막을 끝. 1이면 b, 2이면 a, 3이면 둘 다
    const to = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...to) || 1e-6, d = to.map((v) => v / long);
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const side = cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]), l = Math.hypot(...side), u = side.map((v) => v / l), w = cross(d, u);
    const put = (p, n, v, s) => this.point(p[0], p[2], p[1], n[0], n[2], n[1], v, s, long, ra, look), rim = [], back = d.map((x) => -x);
    for (let k = 0; k <= sides; k++) {
      const c = Math.cos((k / sides) * Math.PI * 2), s = Math.sin((k / sides) * Math.PI * 2), n = u.map((v, i) => v * c + w[i] * s), v = (k / sides) * Math.PI * 2 * ra;
      rim.push([a.map((x, i) => x + n[i] * ra), b.map((x, i) => x + n[i] * rb), n, v]);
    }
    const low = rim.map(([p, , n, v]) => put(p, n, v, 0)), high = rim.map(([, q, n, v]) => put(q, n, v, long)); // 나란한 두 면은 점을 나눠 쓴다
    for (let k = 0; k < sides; k++) this.quad(low[k], low[k + 1], high[k + 1], high[k]);
    if (rb > 0.004 && lids & 1) { const lid = rim.slice(1).map(([, q]) => put(q, d, 0, 0)); for (let k = 1; k < sides - 1; k++) this.face(lid[0], lid[k], lid[k + 1]); }
    if (ra > 0.004 && lids & 2) { const lid = rim.slice(1).map(([p]) => put(p, back, 0, 0)); for (let k = 1; k < sides - 1; k++) this.face(lid[0], lid[k + 1], lid[k]); }
  }

  // 점 하나가 32바이트. 방향은 한 바이트씩, 벽 위의 자리와 생김새는 어긋나지 않는 만큼 16비트로 줄인다
  geometry() {
    const { count } = this, out = new BufferGeometry();
    out.setAttribute("position", new BufferAttribute(this.spots.slice(0, count * 3), 3));
    out.setAttribute("normal", new BufferAttribute(this.turns.slice(0, count * 4), 4, true));
    this.spots = this.turns = null;
    out.setAttribute("aWall", new BufferAttribute(half(this.walls.subarray(0, count * 4), [0.13, 0.13, 0.13, 0.13]), 4)); // 300m 벽에서 13cm
    out.setAttribute("aLook", new BufferAttribute(half(this.looks.subarray(0, count * 4), [0.002, 0.002, 0.005, 0.07]), 4)); // 마지막은 빛의 세기나 땅의 높이
    this.walls = this.looks = null;
    out.setIndex(new BufferAttribute(count > 65535 ? this.index.slice(0, this.used) : new Uint16Array(this.index.subarray(0, this.used)), 1));
    this.index = null;
    return out;
  }
}

// 고리의 벽: 왼쪽 끝 a, 오른쪽 끝 b, 길이, 바깥 방향, 벽을 따라가는 방향, 안으로 꺾인 구석(1 왼쪽, 2 오른쪽)
export function sides(ring) {
  const n = ring.length, dent = ring.map((p, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) < -0.3; });
  return ring.map((a, i) => {
    const b = ring[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long;
    return { a, b, long, ux, uy, nx: uy, ny: -ux, dent: (dent[i] ? 1 : 0) + (dent[(i + 1) % n] ? 2 : 0) };
  });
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

// ── 다리, 지하보도, 난간 ────────────────────────────────────

// 비치는 정도: 면이 하늘과 해를 되비춘다
const GLOSS = /* glsl */ `
vec3 glossy(vec3 c, float gloss, out float edge) {
  vec3 v = normalize(vAt - cameraPosition), n = normalize(vFace), r = reflect(v, n);
  edge = .05 + .95 * pow(1. - abs(dot(v, n)), 4.);
  float sun = pow(max(dot(r, uSun), 0.), 120.);
  r.y = abs(r.y) + .03;
  return mix(c, skyColor(normalize(r)) * .95, clamp(edge * gloss, 0., 1.)) + uSunColor * sun * gloss * .5;
}`;

// 생김새 네 값은 빨강, 초록, 파랑, 밤에 켜지는 세기(1.5보다 크면 늘 켜져 있다). 넷째 값이 0보다 작으면 재질이다.
// aWall의 뒤 두 값은 어둡게 할 몫과 늘 켜져 있는 세기로 쓴다
export const MADE = { glass: -1, metal: -2, stone: -3, wood: -4, brick: -5, tile: -6, sheet: -7 };

export function stuffMaterial() {
  return dress(new MeshLambertMaterial(), "stuff", {
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + GLOSS,
    color: `int made = vLook.a < -.5 ? int(.5 - vLook.a) : 0;
      diffuseColor.rgb = vLook.rgb * mix(.9, 1.07, texture2D(uNoise, vWall.xy * .19).r) * (vWall.w < -1.5 ? .5 : 1.);
      if (made == 3) { // 화강석: 고운 반점과 판 사이의 줄눈
        vec2 q = vWall.xy / vec2(.9, .6), w = fwidth(q) + 1e-4;
        diffuseColor.rgb *= mix(.7, 1.3, smoothstep(.25, .75, texture2D(uNoise, vWall.xy * 3.3).a)) * (.94 + .12 * hash(floor(q)));
        diffuseColor.rgb *= 1. - .45 * (1. - band(q.x, .006, .994, w.x) * band(q.y, .009, .991, w.y));
      } else if (made == 4) diffuseColor.rgb *= mix(.72, 1.18, texture2D(uNoise, vWall.xy * vec2(.35, 5.)).g);
      else if (made == 5) { // 벽돌: 한 켜마다 반 장씩 엇갈린다
        vec2 q = vWall.xy / vec2(.24, .08); q.x += .5 * mod(floor(q.y), 2.);
        vec2 w = fwidth(vWall.xy / vec2(.24, .08)) + 1e-4; float near = smoothstep(.7, .2, max(w.x, w.y));
        diffuseColor.rgb *= mix(1., .82 + .36 * hash(floor(q)), near) * mix(.8, 1.15, texture2D(uNoise, vWall.xy * .07).g);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .28, .25), .7 * near * (1. - band(q.x, .03, .97, w.x) * band(q.y, .07, .93, w.y)));
      } else if (made == 6) { // 기와: 둥근 골이 지붕을 따라 내려오고, 한 켜씩 겹친 자리마다 그늘이 진다
        vec2 q = vWall.xy / vec2(.26, .24), w = fwidth(q) + 1e-4; float near = smoothstep(.8, .25, max(w.x, w.y)), wave = .5 + .5 * cos(q.x * 6.2832);
        diffuseColor.rgb *= mix(.86, mix(.55, 1.15, wave) * mix(1., .66, smoothstep(.72, 1., fract(q.y))) * (.9 + .2 * hash(floor(q + vec2(.5, 0.)))), near);
      } else if (made == 7) { // 골이 진 철판: 한 뼘마다 솟은 줄, 길게 흘러내린 녹과 때
        float q = vWall.x / .3, w = fwidth(q) + 1e-4;
        diffuseColor.rgb *= mix(1., .62 + .5 * smoothstep(0., .22, abs(fract(q) - .5)), smoothstep(.7, .2, w)) * mix(.74, 1.14, texture2D(uNoise, vWall.xy * vec2(.21, .035)).g);
      }
      if (vWall.z < -.05) { // 땅에 닿는 곳: 튄 흙과 그늘
        float up = -1. - vWall.z, drip = textureLod(uNoise, vAt.xz * .094, 0.).g;
        if (abs(vFace.y) < .5) diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .56, .47), .7 * smoothstep(.2 + .6 * drip, .03, up));
        open *= mix(.45, 1., smoothstep(-.05, .8, up));
      }`,
    light: `if (abs(vWall.w + 1.) < .4) outgoingLight = diffuseColor.rgb * vec3(1., .91, .78) * .6; // 지하보도 안은 밤낮없이 등불로 밝다
      if (made > 0 && made < 4) { float edge; outgoingLight = glossy(outgoingLight, made == 1 ? 1. : made == 2 ? .55 : .3, edge); }
      outgoingLight += vLook.rgb * max(vLook.a, 0.) * (vLook.a > 1.5 ? 1. : uNight);`,
  });
}

// 비쳐 보이는 유리: 승차대, 출입구, 담장
export function paneMaterial() {
  return dress(new MeshLambertMaterial({ transparent: true, depthWrite: false, side: DoubleSide }), "panes", {
    vertexHead: PILE_HEAD, vertex: PILE_VERTEX, head: PILE_FRAGMENT + GLOSS,
    color: `diffuseColor = vec4(vLook.rgb, .24);`,
    light: `{ float edge; outgoingLight = glossy(outgoingLight, 1., edge); diffuseColor.a = mix(diffuseColor.a, 1., clamp(edge, 0., 1.)); }`,
  });
}

export const paint = (hex, glow = 0) => { const c = new Color(hex); return [c.r, c.g, c.b, glow]; };

function dark(pile, build) { // 해가 들지 않는 지하보도 안
  const from = pile.count;
  build();
  pile.mark(from, -1);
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
// 보행교 난간이 서는 토막 [[부터, 까지]…]. 섬에 닿거나 다른 보행교와 만나는 데는 트여 있어 걸어서 드나든다
export function railRuns(shape, gaps, gap, side, trim = 0) {
  const { half, a, dir: [ux, uy], from, to } = gap, end = to - trim, o = side * half, out = [];
  const over = (g, x, y) => { const dx = x - g.a[0], dy = y - g.a[1], s = dx * g.dir[0] + dy * g.dir[1]; return s > g.from && s < g.to && Math.abs(dy * g.dir[0] - dx * g.dir[1]) < g.half - 0.05; };
  for (let s = from + trim; s < end - 0.01; s += 0.5) {
    const e = Math.min(s + 0.5, end), m = (s + e) / 2, x = a[0] + ux * m - uy * o, y = a[1] + uy * m + ux * o, last = out[out.length - 1];
    if (shape.floats.some(({ ring }) => inside(x, y, ring)) || gaps.some((g) => g !== gap && over(g, x, y))) continue;
    if (last && s - last[1] < 0.01) last[1] = e; else out.push([s, e]);
  }
  return out;
}

// 지하로 내려가는 길에서 하늘이 보이는 토막들. 땅이 천장보다 넉넉히 높은 데서부터 덮인다
export function cutsOf({ tunnels }, ground) {
  return tunnels.flatMap((t) => t.pts.slice(1).flatMap((b, i) => {
    const { half, clear, floor, car, name } = t, a = t.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = Math.ceil(l / 1.5), covered = [], out = [];
    for (let k = 0; k <= n; k++) { const x = a[0] + (ux * l * k) / n, y = a[1] + (uy * l * k) / n; covered.push([-half, 0, half].every((o) => ground.at(x - uy * o, y + ux * o) > floor[i] + ((floor[i + 1] - floor[i]) * k) / n + clear + 0.15)); }
    for (let k = 0; k < n; k++) if (!(covered[k] && covered[k + 1])) { const last = out[out.length - 1]; if (last && last.to === (l * k) / n) last.to = (l * (k + 1)) / n; else out.push({ name, i, a, ux, uy, half, car, from: (l * k) / n, to: (l * (k + 1)) / n, l, low: floor[i], fall: (floor[i + 1] - floor[i]) / l }); }
    for (const c of out) { if (!c.from && i) c.from = -0.6; if (c.to === l && i < t.pts.length - 2) c.to += 0.6; } // 꺾이는 곳의 바깥쪽까지
    return out;
  }));
}
export const cutAt = (cuts, x, y, pad = 0) => cuts.find((c) => { const s = (x - c.a[0]) * c.ux + (y - c.a[1]) * c.uy; return s >= c.from && s <= c.to && Math.abs((x - c.a[0]) * c.uy - (y - c.a[1]) * c.ux) < c.half + pad; });

// 지하차도의 옆벽을 (x, y)에 h까지 세울 때의 꼭대기. 바닥은 f다. 바로 옆에 얹힌 찻길(lids)로는 솟지 않게 그보다 낮추고, 바로 위를 지나면 그 밑까지 올려 막는다
export function lidOf({ lids = [] }, x, y, f, h) {
  let cap = 1e9, roof = 1e9;
  for (const { half, pts, high } of lids) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], dx = pts[i + 1][0] - ax, dy = pts[i + 1][1] - ay, l = Math.hypot(dx, dy) || 1, s = Math.max(0, Math.min(l, ((x - ax) * dx + (y - ay) * dy) / l)), top = high[i] + ((high[i + 1] - high[i]) * s) / l, off = Math.hypot(x - ax - (dx * s) / l, y - ay - (dy * s) / l);
    if (top > f + 1 && off < half + 1.3) { cap = Math.min(cap, top - 0.1); if (off < half + 0.3 && top < f + 9) roof = Math.min(roof, top - 0.1); }
  }
  return Math.min(cap, roof < 1e9 ? Math.max(h, roof) : h);
}

// 도려낸 자리에서는 지하차도의 바닥이 땅이다. 그 위로 지나는 진입로에 난간이 서게 한다
export function openOf(shape, ground) {
  const cuts = shape.tunnels.some((t) => t.dug) ? cutsOf(shape, ground) : [];
  return cuts.length ? Object.assign(Object.create(ground), { open: (x, y) => !!cutAt(cuts, x, y, 0.4), at: (x, y) => { const h = ground.at(x, y), c = cutAt(cuts, x, y); return c ? Math.min(h, c.low + c.fall * ((x - c.a[0]) * c.ux + (y - c.a[1]) * c.uy)) : h; } }) : ground;
}

export function buildTunnels(pile, shape, ground) {
  for (const { pts, floor, half, car, clear, wall: tone, marks = [], lids } of shape.tunnels) {
    const turns = pts.map((p, i) => { // 꺾이는 곳에서 옆으로 벌리는 방향. 두 토막의 벽이 한 줄로 만난다
      const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; }, m = way(pts[Math.max(0, i - 1)], pts[Math.max(1, i)]), n = way(pts[Math.min(pts.length - 2, i)], pts[Math.min(pts.length - 1, i + 1)]), d = 1 + m[0] * n[0] + m[1] * n[1];
      return [(m[0] + n[0]) / d, (m[1] + n[1]) / d];
    });
    const ground0 = paint(car ? "#414347" : "#B4AA9A"), wall = tone ? paint(tone, MADE.brick) : paint(car ? "#A9A79F" : "#D8CFBF"), top = paint("#8F8C85"), strip = paint("#FFE9C4", 2.4), x0 = near(pts[0][0]), y0 = near(pts[0][1]);
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, n = Math.ceil(l / 1.5);
      const at = (k) => {
        const s = (l * k) / n, x = a[0] + ux * s, y = a[1] + uy * s, f = floor[i] + ((floor[i + 1] - floor[i]) * k) / n;
        const n0 = k === 0 ? turns[i] : k === n ? turns[i + 1] : [-uy, ux], left = [x + n0[0] * half, y + n0[1] * half], right = [x - n0[0] * half, y - n0[1] * half];
        const hl = ground.at(...left), hr = ground.at(...right), low = (p, h) => lidOf({ lids }, ...p, f, h); // 다리나 진입로가 얹힌 자리에서는 벽이 그 위로 솟지 않는다
        return { x, y, f, left, right, hl, hr, tl: low(left, Math.max(hl, f) + 0.9), tr: low(right, Math.max(hr, f) + 0.9), covered: Math.min(hl, hr, ground.at(x, y)) > f + clear + 0.15 };
      };
      if (i === 0) { const p = at(0); pile.wall(p.left, p.right, p.f - 0.6, p.f + 0.02, ground0); } // 길과 바닥이 만나는 턱 밑으로 하늘이 비치지 않게 막는다
      if (i === pts.length - 2) { const p = at(n); pile.wall(p.right, p.left, p.f - 0.6, p.f + 0.02, ground0); }
      for (let k = 0; k < n; k++) {
        const p = at(k), q = at(k + 1), roofed = p.covered && q.covered;
        const build = () => {
          const h = [p.f, p.f, q.f, q.f].map((v) => v + 0.02), ring = [p.left, p.right, q.right, q.left];
          const v = ring.map(([x, y], j) => pile.point(x, h[j], y, 0, 1, 0, x - x0, y - y0, 0, 0, ground0));
          pile.quad(v[0], v[1], v[2], v[3]);
          for (const [off, yellow, dash] of marks) if (!dash || k % 5 < 2) {
            const look = paint(yellow ? "#C9A227" : "#D9D8D2"), put = (e, o) => pile.point(e.x + uy * o, e.f + 0.045, e.y - ux * o, 0, 1, 0, 0, 0, 0, 0, look);
            pile.quad(put(p, off - 0.07), put(p, off + 0.07), put(q, off + 0.07), put(q, off - 0.07));
          }
          const high = (s, t) => (roofed ? s.f + clear : t);
          pile.wall(q.right, p.right, q.f, high(q, q.tr), wall, p.f, high(p, p.tr));
          pile.wall(p.left, q.left, p.f, high(p, p.tl), wall, q.f, high(q, q.tl));
          if (!roofed) return;
          const c = ring.map(([x, y], j) => pile.point(x, (j < 2 ? p.f : q.f) + clear, y, 0, -1, 0, x - x0, y - y0, 0, 0, top));
          pile.quad(c[3], c[2], c[1], c[0]);
          if (k % 4 === 1) for (const s of car ? [-0.5, 0.5] : [0]) pile.box((p.x + q.x) / 2 - uy * half * s, (p.y + q.y) / 2 + ux * half * s, [ux, uy], 1.3, 0.22, (p.f + q.f) / 2 + clear - 0.12, (p.f + q.f) / 2 + clear - 0.02, strip, true);
        };
        roofed ? dark(pile, build) : build();
        if (!roofed) { // 밖에서 보이는 난간벽
          pile.wall(p.right, q.right, p.hr - 1, p.tr, wall, q.hr - 1, q.tr);
          pile.wall(q.left, p.left, q.hl - 1, q.tl, wall, p.hl - 1, p.tl);
        }
        if (p.covered !== q.covered) { // 입구의 보
          const e = p.covered ? p : q, high = Math.max(e.tl, e.tr), most = Math.max(high, e.f + clear + 1), cap = lids?.length ? Math.min(...[-1, -0.5, 0, 0.5, 1].map((o) => lidOf({ lids }, e.x - uy * half * o, e.y + ux * half * o, e.f, most))) : most; // 그 위로 지나는 길에 솟지 않는다
          if (cap > e.f + clear + 0.1) pile.box(e.x, e.y, [-uy, ux], half * 2 + 1.4, 0.8, e.f + clear, cap, tone ? wall : paint(car ? "#9B988F" : "#CBBFAA"), true);
        }
      }
    });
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
  let best = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l), off = ((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / l;
    if (t >= 0 && t <= 1 && Math.abs(off) < Math.abs(best)) best = off;
  }
  return best;
};
