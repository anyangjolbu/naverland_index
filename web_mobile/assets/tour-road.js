// 3D 임장의 길바닥에 그려진 것: 차선, 횡단보도, 정지선, 화살표, 점자블록, 맨홀, 빗물받이, 가로수 보호판.
// 모두 땅에 얇게 덮는 면이고, 땅의 세모를 따라 잘라 붙여 어디서도 뜨거나 묻히지 않는다.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshLambertMaterial } from "./vendor/three.js?v=188b";
import { dress } from "./tour-air.js?v=20261224h";
import { dice } from "./tour-mold.js?v=20261224h";
import { inside, rgb } from "./tour-world.js?v=20261224h";

const GRID = 8, HALF = 512; // 가장 촘촘한 땅의 칸(m)과 그 땅의 절반
const STREET = new Set(["primary", "secondary", "tertiary", "residential", "unclassified"]);
const DRIVE = new Set([...STREET, "trunk", "motorway", "trunk_link", "motorway_link", "primary_link", "secondary_link", "tertiary_link", "living_street"]);
const PAINT = { white: 0, yellow: 1, line: 2, dot: 3, lid: 4, drain: 5, pit: 6 };

const cross = ([ax, ay], [bx, by]) => ax * by - ay * bx;

// ── 찻길을 선으로 본 지도 ───────────────────────────────────

export class Streets {
  constructor(shape) {
    this.roads = shape.roads.filter((r) => r.level === 0 && (DRIVE.has(r.kind) || r.kind === "service"));
    this.cells = new Map();
    for (const road of this.roads) road.pts.slice(1).forEach((b, i) => {
      const a = road.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.01) return;
      const s = { road, a, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l, half: road.width / 2 }, pad = s.half + 1.5;
      for (let i = Math.floor((Math.min(a[0], b[0]) - pad) / 16); i <= Math.floor((Math.max(a[0], b[0]) + pad) / 16); i++) {
        for (let j = Math.floor((Math.min(a[1], b[1]) - pad) / 16); j <= Math.floor((Math.max(a[1], b[1]) + pad) / 16); j++) {
          const key = i * 10007 + j;
          (this.cells.get(key) || this.cells.set(key, []).get(key)).push(s);
        }
      }
    });
  }

  // (x, y)를 덮는 길의 토막들: [토막, 길 가장자리에서 안으로 들어온 깊이]
  over(x, y) {
    const out = [];
    for (const s of this.cells.get(Math.floor(x / 16) * 10007 + Math.floor(y / 16)) || []) {
      const px = x - s.a[0], py = y - s.a[1], t = Math.min(s.l, Math.max(0, px * s.u[0] + py * s.u[1])), deep = s.half - Math.hypot(px - s.u[0] * t, py - s.u[1] * t);
      if (deep > 0) out.push([s, deep]);
    }
    return out;
  }

  on(x, y) { return this.over(x, y).length > 0; }
}

// 횡단보도마다 찻길을 건너는 구간과, 그 양 끝에서 보도가 찻길로 내려가는 비탈을 찾는다
export function crossings(shape, streets) {
  const walks = [], ramps = [];
  for (const { kind, pts, level } of shape.roads) {
    if (kind !== "crossing" || level) continue;
    pts.slice(1).forEach((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], runs = [];
      for (let s = -3; s <= l + 3; s += 0.1) {
        const on = streets.on(a[0] + v[0] * s, a[1] + v[1] * s), last = runs[runs.length - 1];
        if (on && last?.open) last.to = s; else if (on) runs.push({ from: s, to: s, open: true }); else if (last) last.open = false;
      }
      runs.filter((r) => r.to - r.from > 3 && r.from < l && r.to > 0).forEach((r) => {
        const at = (s) => [a[0] + v[0] * s, a[1] + v[1] * s], mid = at((r.from + r.to) / 2), [seg] = streets.over(...mid).sort((p, q) => q[1] - p[1])[0] || [];
        if (!seg || Math.abs(cross(v, seg.u)) < 0.5 || walks.some((w) => Math.hypot(w.mid[0] - mid[0], w.mid[1] - mid[1]) < 3)) return;
        const t = cross(v, seg.u) > 0 ? seg.u : seg.u.map((n) => -n); // 건너는 쪽의 왼쪽으로 흐르는 찻길 방향
        walks.push({ at, v, t, mid, from: r.from, to: r.to, half: 2.2 });
        for (const [s, sign] of [[r.from, -1], [r.to, 1]]) {
          if (runs.some((o) => o !== r && Math.abs((sign > 0 ? o.from : o.to) - s) < 3.4)) continue; // 좁은 중앙섬
          const n = [t[1] * sign, -t[0] * sign], [x, y] = at(s);
          ramps.push({ x, y, t, n, half: 2.2, deep: 1.35 });
        }
      });
    });
  }
  return { walks, ramps };
}

// ── 땅에 붙이는 얇은 면 ─────────────────────────────────────

// 볼록한 다각형을 직선 dot(p, n) = k 의 양쪽으로 가른다
function split(poly, [nx, ny], k) {
  const low = [], high = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = p[0] * nx + p[1] * ny - k, b = q[0] * nx + q[1] * ny - k;
    if (a <= 1e-6) low.push(p);
    if (a >= -1e-6) high.push(p);
    if ((a < -1e-6 && b > 1e-6) || (a > 1e-6 && b < -1e-6)) { const t = a / (a - b), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; low.push(m); high.push(m); }
  });
  return [low, high].filter((r) => r.length > 2);
}

class Paint {
  constructor(ground) {
    this.ground = ground;
    this.tiles = new Map(); // 128m 칸마다 따로 모아 먼 곳은 그리지 않는다
  }

  // poly는 위에서 볼 때 시계 반대 방향. uv(x, y)는 면 위의 자리이고, low면 찻길 높이에 붙인다
  add(poly, uv, style, low) {
    const { ground } = this, [mx, my] = poly[0], key = Math.floor(mx / 128) * 1000 + Math.floor(my / 128);
    const tile = this.tiles.get(key) || this.tiles.set(key, { at: [], mark: [], index: [], x: (Math.floor(mx / 128) + 0.5) * 128, y: (Math.floor(my / 128) + 0.5) * 128 }).get(key);
    let parts = [poly];
    for (const n of [[1, 0], [0, 1], [1, 1]]) {
      const base = HALF * (n[0] + n[1]);
      parts = parts.flatMap((part) => {
        const along = part.map(([x, y]) => (x * n[0] + y * n[1] + base) / GRID), first = Math.floor(Math.min(...along) + 1e-4) + 1, last = Math.ceil(Math.max(...along) - 1e-4) - 1, out = [];
        let rest = part;
        for (let k = first; k <= last && rest; k++) { const [a, b] = split(rest, n, k * GRID - base); if (!b) break; out.push(a); rest = b; }
        return rest ? [...out, rest] : out;
      });
    }
    for (const part of parts) {
      const first = tile.at.length / 3;
      for (const [x, y] of part) { tile.at.push(x, ground.at(x, y) + 0.007 - (low ? ground.sink(x, y) : 0), -y); tile.mark.push(...uv(x, y), style); }
      for (let i = 2; i < part.length; i++) tile.index.push(first, first + i - 1, first + i);
    }
  }

  // 가운데 (x, y), 방향 u, 길이와 폭이 정해진 네모. 자리 값은 가운데가 0이고 단위는 m
  slab(x, y, u, long, wide, style, low) {
    const at = (s, o) => [x + u[0] * s - u[1] * o, y + u[1] * s + u[0] * o], a = long / 2, b = wide / 2;
    this.add([at(-a, -b), at(a, -b), at(a, b), at(-a, b)], (px, py) => [(px - x) * u[0] + (py - y) * u[1], (py - y) * u[0] - (px - x) * u[1]], style, low);
  }

  // 꺾인 줄을 따라가는 띠. from과 to는 줄을 따라 잰 자리
  strip(line, from, to, off, wide, style, low) {
    const { pts, at } = line;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = Math.max(from, at[i]), b = Math.min(to, at[i + 1]);
      if (b - a < 0.02) continue;
      const l = at[i + 1] - at[i], corner = (s, o) => { // 꺾이는 곳에서는 이웃 토막과 같은 점을 쓴다
        const n = line.side(s <= at[i] + 1e-6 ? i : s >= at[i + 1] - 1e-6 ? i + 1 : -1, i), t = (s - at[i]) / l;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + n[0] * o, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + n[1] * o];
      };
      const u = [(pts[i + 1][0] - pts[i][0]) / l, (pts[i + 1][1] - pts[i][1]) / l], [ox, oy] = pts[i];
      this.add([corner(a, off + wide / 2), corner(b, off + wide / 2), corner(b, off - wide / 2), corner(a, off - wide / 2)], (x, y) => [at[i] + (x - ox) * u[0] + (y - oy) * u[1], (x - ox) * u[1] - (y - oy) * u[0] - off], style, low);
    }
  }

  meshes(material) {
    const group = new Group();
    for (const { at, mark, index, x, y } of this.tiles.values()) {
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
      geometry.setAttribute("aMark", new BufferAttribute(new Float32Array(mark), 3));
      geometry.setIndex(index);
      const mesh = new Mesh(geometry, material);
      mesh.receiveShadow = true;
      mesh.renderOrder = 1;
      mesh.userData.at = [x, y];
      group.add(mesh);
    }
    return group;
  }
}

// 꺾인 줄: 길이와, 꺾이는 곳에서 오른쪽으로 벌리는 방향을 미리 셈해 둔다
class Line {
  constructor(pts) {
    this.pts = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05);
    this.at = [0];
    this.pts.slice(1).forEach((b, i) => this.at.push(this.at[i] + Math.hypot(b[0] - this.pts[i][0], b[1] - this.pts[i][1])));
    this.long = this.at[this.at.length - 1];
    const right = this.right = this.pts.slice(1).map((b, i) => { const l = this.at[i + 1] - this.at[i]; return [(b[1] - this.pts[i][1]) / l, (this.pts[i][0] - b[0]) / l]; });
    this.bend = this.pts.map((_, i) => {
      const a = right[Math.max(0, i - 1)], b = right[Math.min(right.length - 1, i)], m = [a[0] + b[0], a[1] + b[1]], d = 1 + a[0] * b[0] + a[1] * b[1];
      return d < 0.5 ? b : [m[0] / d, m[1] / d];
    });
  }

  side(corner, part) { return corner < 0 ? this.right[part] : this.bend[corner]; }

  spot(s, off = 0) {
    let i = 0;
    while (i < this.at.length - 2 && this.at[i + 1] < s) i++;
    const a = this.pts[i], n = this.right[i], t = s - this.at[i], u = [-n[1], n[0]];
    return { x: a[0] + u[0] * t + n[0] * off, y: a[1] + u[1] * t + n[1] * off, u, n };
  }
}

// 줄을 step(m)마다 짚어 ok인 구간만 이어서 돌려준다
function runs(line, ok, step = 0.5, least = 1) {
  const out = [];
  let from = null;
  for (let s = 0; ; s += step) {
    const end = s >= line.long, good = ok(Math.min(s, line.long));
    if (good && from === null) from = Math.min(s, line.long);
    if ((!good || end) && from !== null) { const to = good ? line.long : s - step; if (to - from >= least) out.push([from, to]); from = null; }
    if (end) return out;
  }
}

export function layRoads(shape, ground, streets, { walks, ramps }) {
  const paint = new Paint(ground), luck = dice(61), { box } = ground, seen = (x, y) => x > box[0] && y > box[1] && x < box[2] && y < box[3];
  const onWalk = (x, y, pad) => walks.some(({ mid, v, t, from, to, half }) => {
    const px = x - mid[0], py = y - mid[1];
    if (Math.abs(px) > 40 || Math.abs(py) > 40) return false;
    const side = cross(v, t);
    return Math.abs(v[0] * py - v[1] * px) / side < half + pad && Math.abs(px * t[1] - py * t[0]) / side < (to - from) / 2 + 1;
  });
  const sunk = (x, y) => shape.tunnels.some(({ pts, half, car }) => car && pts.slice(1).some((q, i) => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, s = (x - p[0]) * ux + (y - p[1]) * uy; return s > 0 && s < l && Math.abs((x - p[0]) * uy - (y - p[1]) * ux) < half + 0.5; }));

  for (const road of streets.roads) {
    const { kind, width, oneway } = road;
    if (kind === "service" || width < 5.5 || !road.pts.some(([x, y]) => seen(x, y))) continue;
    const line = new Line(road.pts), half = width / 2, main = !["residential", "unclassified", "living_street", "tertiary_link"].includes(kind);
    // 이 자리의 선이 다른 길에 묻히는지. edge면 나란한 길과 겹친 가장자리도 뺀다
    const free = (off, edge) => (s) => {
      const { x, y, u } = line.spot(s, off);
      if (!seen(x, y) || onWalk(x, y, 0.5) || sunk(x, y)) return false;
      const own = half - Math.abs(off);
      return streets.over(x, y).every(([o, deep]) => o.road === road || o.road.kind === "service" || (Math.abs(cross(u, o.u)) < 0.34 ? deep < (edge ? 0.25 : own) : false));
    };
    const solid = (off, wide, style, edge = false) => { for (const [a, b] of runs(line, free(off, edge))) paint.strip(line, a, b, off, wide, style, true); };
    const dashed = (off, on = 3, rest = 5) => { for (const [a, b] of runs(line, free(off), 0.5, 2)) for (let s = Math.ceil(a / (on + rest)) * (on + rest); s + on <= b; s += on + rest) paint.strip(line, s, s + on, off, 0.14, PAINT.white, true); };
    if (oneway) {
      const lanes = Math.max(1, Math.round((width - 1) / 3.3)), lane = (width - 1) / lanes;
      for (let k = 1; k < lanes; k++) dashed(-half + 0.5 + lane * k);
      solid(half - 0.35, 0.14, kind === "trunk" ? PAINT.white : PAINT.yellow, true);
      solid(-half + 0.35, 0.14, PAINT.yellow, true);
    } else {
      const lanes = Math.max(1, Math.round((half - 0.6) / 3.2)), lane = (half - 0.6) / lanes;
      if (lanes > 1) for (const s of [-1, 1]) solid(s * 0.14, 0.13, PAINT.yellow); else solid(0, 0.14, PAINT.yellow);
      for (let k = 1; k < lanes; k++) for (const s of [-1, 1]) dashed(s * lane * k);
      if (main) for (const s of [-1, 1]) solid(s * (half - 0.35), 0.13, PAINT.yellow, true);
    }
    for (let s = 9 + luck() * 20; s < line.long - 4; s += 24 + luck() * 38) { // 맨홀
      const off = (luck() - 0.5) * (width - 2.4), { x, y, u } = line.spot(s, off);
      if (seen(x, y) && !onWalk(x, y, 0.4) && !sunk(x, y)) paint.slab(x, y, u, 0.76, 0.76, PAINT.lid, true);
    }
  }

  // 횡단보도와 정지선, 차로 화살표
  for (const { at, v, t, from, to, half } of walks) {
    const many = Math.floor(to - from - 0.5), first = from + (to - from - many + 0.5) / 2;
    for (let k = 0; k < many; k++) {
      const s = first + k, a = at(s), b = at(s + 0.5), corner = (p, o) => [p[0] + t[0] * o, p[1] + t[1] * o];
      if (![a, b].every((p) => [-half, half].every((o) => seen(...corner(p, o)) && streets.on(...corner(p, o))))) continue;
      paint.add([corner(a, -half), corner(b, -half), corner(b, half), corner(a, half)], (x, y) => [x, y], PAINT.white, true);
    }
    const passed = new Set();
    for (let s = from; s <= to; s += 0.2) for (const [seg, deep] of streets.over(...at(s))) {
      const { road } = seg;
      if (passed.has(road) || road.kind === "service" || deep < road.width / 2 - 0.25 || Math.abs(cross(v, seg.u)) < 0.6) continue;
      passed.add(road);
      const c = at(s), w = road.width / 2, lean = 1 / Math.abs(cross(v, seg.u));
      for (const way of road.oneway ? [1] : [1, -1]) { // 그 방향으로 달려와 멈추는 쪽
        const u = seg.u.map((n) => n * way), n = [u[1], -u[0]], left = road.oneway ? -w + 0.55 : 0.35, right = w - 0.55, stop = half + 2 + (lean - 1) * w;
        const spot = (back, off) => [c[0] - u[0] * back + n[0] * off, c[1] - u[1] * back + n[1] * off];
        const clear = (back) => [left, right].every((o) => { const p = spot(back, o); return seen(...p) && !sunk(...p) && streets.over(...p).some(([q]) => Math.abs(cross(q.u, u)) < 0.3) && streets.over(...p).every(([q]) => q.road.kind === "service" || Math.abs(cross(q.u, u)) < 0.5); });
        if (right - left < 2 || ![stop, stop + 4, stop + 9].every(clear)) continue;
        const [x, y] = spot(stop, (left + right) / 2);
        paint.slab(x, y, u, 0.42, right - left, PAINT.white, true);
        const lanes = Math.max(1, Math.round((right - left) / 3.3)), lane = (right - left) / lanes;
        if (road.kind.endsWith("link") || road.kind === "residential") continue;
        for (let k = 0; k < lanes; k++) arrow(paint, spot(stop + 7, left + lane * (k + 0.5)), u, lanes === 1 ? "both" : k === 0 ? "left" : k === lanes - 1 ? "right" : "on");
      }
    }
  }
  for (const { x, y, t, n, half, deep } of ramps) { // 비탈 바로 뒤의 점형블록
    const b = deep + 0.32;
    if (seen(x, y)) paint.slab(x + n[0] * b, y + n[1] * b, t, half * 2 - 0.4, 0.6, PAINT.dot, false);
  }

  // 큰길 보도를 따라 이어지는 선형블록
  const trunks = [], cells = new Map(), put = (x0, y0, x1, y1, test) => {
    for (let i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (let j = Math.floor(y0 / 8); j <= Math.floor(y1 / 8); j++) { const key = i * 10007 + j; (cells.get(key) || cells.set(key, []).get(key)).push(test); }
  };
  for (let i = 0; i < shape.trees.length; i += 3) {
    const x = shape.trees[i], y = shape.trees[i + 1];
    if (!seen(x, y)) continue;
    trunks.push([x, y]);
    put(x - 0.6, y - 0.6, x + 0.6, y + 0.6, (a, b) => Math.hypot(a - x, b - y) < 0.6);
  }
  for (const ring of [...shape.around.map((a) => a.ring), ...shape.blocks.flatMap((b) => b.wings.map((w) => w.ring))]) {
    if (!seen(...ring[0])) continue;
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    put(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (a, b) => inside(a, b, ring));
  }
  const paved = (x, y) => ground.kindAt(x, y) === 1, blocked = (x, y) => (cells.get(Math.floor(x / 8) * 10007 + Math.floor(y / 8)) || []).some((test) => test(x, y));
  for (const road of streets.roads) {
    if (!["primary", "secondary", "tertiary"].includes(road.kind) || !road.pts.some(([x, y]) => seen(x, y))) continue;
    const line = new Line(road.pts);
    for (const side of road.oneway ? [1] : [1, -1]) {
      const off = side * (road.width / 2 + 2.05);
      const ok = (s) => { const { x, y, n } = line.spot(s, off); return seen(x, y) && [-0.4, 0, 0.4].every((o) => paved(x + n[0] * o, y + n[1] * o)) && !blocked(x, y); };
      for (const [a, b] of runs(line, ok, 0.6, 6)) {
        paint.strip(line, a, b, off, 0.3, PAINT.line, false);
        for (const s of [a, b]) { const { x, y, u } = line.spot(s, off); paint.slab(x, y, u, 0.6, 0.6, PAINT.dot, false); }
      }
    }
  }
  for (const [x, y] of trunks) if ([[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => paved(x + a, y + b))) { // 보도에 심은 나무의 보호판
    const [[seg] = []] = streets.over(x + 1.6, y).concat(streets.over(x - 1.6, y), streets.over(x, y + 1.6), streets.over(x, y - 1.6));
    paint.slab(x, y, seg?.u || shape.turn, 1.3, 1.3, PAINT.pit, false);
  }
  for (const { pts } of ground.curbs) { // 빗물받이: 경계석을 따라 찻길 쪽에
    const line = new Line(pts);
    for (let s = 4 + luck() * 14; s < line.long - 2; s += 16 + luck() * 12) {
      const { x, y, u } = line.spot(s, -0.24);
      if (streets.over(x, y).some(([o]) => o.road.kind !== "service") && !onWalk(x, y, 1) && !sunk(x, y)) paint.slab(x, y, u, 0.92, 0.36, PAINT.drain, true);
    }
  }
  return paint.meshes(paintMaterial());
}

// 차로 화살표. (x, y)는 화살표의 가운데, u는 달리는 쪽
function arrow(paint, [x, y], u, kind) {
  const at = ([s, o]) => [x + u[0] * s + u[1] * o, y + u[1] * s - u[0] * o], put = (poly) => paint.add(poly.map(at), (a, b) => [a, b], PAINT.white, true);
  const straight = kind !== "left";
  put([[-2.4, -0.08], [-2.4, 0.08], [straight ? 1 : 0.3, 0.08], [straight ? 1 : 0.3, -0.08]]);
  if (straight) put([[1, -0.42], [1, 0.42], [2.5, 0]]);
  for (const [side, on] of [[-1, kind === "left" || kind === "both"], [1, kind === "right" || kind === "both"]]) {
    if (!on) continue;
    const turned = (list) => (side > 0 ? list : list.map(([s, o]) => [s, -o]).reverse());
    put(turned([[0.1, 0.52], [0.32, 0.52], [-0.28, 0.08], [-0.5, 0.08]]));
    put(turned([[0.21, 1.22], [0.66, 0.5], [-0.24, 0.5]]));
  }
}

function paintMaterial() {
  return dress(new MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }), "road-paint", {
    vertexHead: "attribute vec3 aMark; varying vec2 vMark; flat varying float vSort;",
    vertex: "vMark = aMark.xy; vSort = aMark.z;",
    head: "varying vec2 vMark; flat varying float vSort;",
    color: /* glsl */ `
      vec2 q = vMark, g = vAt.xz; int kind = int(vSort + .5);
      float far = distance(cameraPosition, vAt), wear = texture2D(uNoise, g * .23).g * .6 + texture2D(uNoise, g * .9).a * .4;
      vec3 c; float a = 1.;
      if (kind < 2) { // 칠: 바퀴에 닳아 군데군데 벗겨졌다
        c = kind == 0 ? vec3(.62, .61, .58) : vec3(.60, .36, .045);
        a = mix(.93, .62, smoothstep(.45, .75, texture2D(uNoise, g * .05).b)) * mix(1., smoothstep(.22, .42, wear), .75);
      } else if (kind < 4) { // 점자블록: 30cm 판에 올록볼록한 줄이나 점
        vec2 cell = q / .3, f = fract(cell), w = fwidth(cell) + 1e-4;
        c = vec3(.52, .33, .055) * (.8 + .3 * hash(floor(cell) + 7.)) * mix(.72, 1.08, wear);
        c *= 1. - .5 * (1. - band(cell.x, .02, .98, w.x) * band(cell.y, .02, .98, w.y));
        float bump = kind == 2 ? band(cell.y * 4., .28, .72, w.y * 4.) * band(cell.x, .06, .94, w.x) : smoothstep(.34, .22, length(fract(cell * 5.) - .5)), clear = smoothstep(.5, .12, max(w.x, w.y) * 4.);
        c *= mix(1., mix(.84, 1.2, bump), clear);
      } else if (kind == 4) { // 맨홀
        float r = length(q), t = band(q.x * 14., .2, .7, fwidth(q.x) * 14.) * band(q.y * 14., .2, .7, fwidth(q.y) * 14.);
        c = mix(vec3(.10, .095, .09), vec3(.035), smoothstep(.31, .32, r) * smoothstep(.35, .34, r)) * mix(1.25, .7, t * step(r, .3)) * mix(.8, 1.2, wear);
        a = smoothstep(.38, .37, r);
      } else if (kind == 5) { // 빗물받이
        float slot = band(q.x * 17., .3, .8, fwidth(q.x) * 17.) * step(abs(q.y), .13) * step(abs(q.x), .42);
        c = mix(vec3(.13, .125, .12), vec3(.008), slot) * mix(.75, 1.2, wear);
      } else { // 가로수 보호판. 가운데는 흙이다
        float r = length(q), turn = atan(q.y, q.x) * 3.8197, slot = band(turn, .3, .75, fwidth(r) * 3. / max(r, .1)) * smoothstep(.27, .29, r) * smoothstep(.56, .54, r) * step(.02, abs(r - .42));
        c = mix(vec3(.085, .07, .058), vec3(.012), slot) * mix(.75, 1.3, wear);
        c = mix(${rgb("#4A3A2A")} * mix(.5, 1.1, wear), c, smoothstep(.23, .24, r));
      }
      diffuseColor.rgb = c;
      diffuseColor.a = a;`,
  });
}
