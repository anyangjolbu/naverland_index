// 3D 임장의 길바닥에 그려진 것: 차선, 횡단보도, 정지선, 글자와 화살표, 점자블록, 길가의 콘크리트 도랑, 맨홀, 빗물받이, 가로수 보호판.
// 어디에 무엇이 있는지는 단지 자료(street)에 있다. 여기서는 땅에 얇게 덮는 면을 만들고, 땅의 세모를 따라 잘라 붙여 어디서도 뜨거나 묻히지 않게 한다.
import { BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RedFormat } from "./vendor/three.js?v=188c";
import { easel, soon } from "./tour-tier.js?v=20261226inside17";
import { dress } from "./tour-air.js?v=20261226inside17";
import { dice } from "./tour-mold.js?v=20261226inside17";
import { cutAt, cutsOf, rgb } from "./tour-world.js?v=20261226inside17";

const GRID = 8; // 가장 촘촘한 땅의 칸(m). 칸의 금은 이 수의 배수 자리에 있다
const DRIVE = new Set(["primary", "secondary", "tertiary", "residential", "unclassified", "trunk", "motorway", "trunk_link", "motorway_link", "primary_link", "secondary_link", "tertiary_link", "living_street"]);
export const PAINT = { white: 0, yellow: 1, blue: 2, red: 3, hatch: 4, word: 5, gutter: 6, line: 7, dot: 8, lid: 9, drain: 10, pit: 11, joint: 12, bump: 13, box: 14, cap: 15 };
const COLORS = [PAINT.white, PAINT.yellow, PAINT.blue, PAINT.red, PAINT.joint]; // 자료에 적힌 색의 순서. 마지막은 고가도로의 이음매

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

// 횡단보도마다 찻길을 건너는 구간과, 그 양 끝에서 보도가 찻길로 내려가는 비탈을 편다
export function crossings({ street }) {
  const walks = [], ramps = [];
  for (const { a, b, half, yellow } of street.walks) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = [-v[1], v[0]]; // t는 건너는 쪽의 왼쪽으로 흐르는 찻길 방향
    walks.push({ at: (s) => [a[0] + v[0] * s, a[1] + v[1] * s], v, t, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], from: 0, to: l, half, yellow });
    for (const [[x, y], sign] of [[a, -1], [b, 1]]) ramps.push({ x, y, t, n: [v[0] * sign, v[1] * sign], half, deep: 1.35 });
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

export class Paint {
  constructor(ground, room = 128) {
    this.ground = ground;
    this.room = room;
    this.tiles = new Map(); // 128m 칸마다 따로 모아 먼 곳은 그리지 않는다
  }

  // poly는 위에서 볼 때 시계 반대 방향. uv(x, y)는 면 위의 자리이고, low면 찻길 높이에 붙인다
  add(poly, uv, style, low) {
    const { ground, room } = this, [mx, my] = room > 128 ? [0, 0] : poly[0], key = Math.floor(mx / 128) * 1000 + Math.floor(my / 128);
    const tile = this.tiles.get(key) || this.tiles.set(key, { at: [], mark: [], index: [], x: (Math.floor(mx / 128) + 0.5) * 128, y: (Math.floor(my / 128) + 0.5) * 128 }).get(key);
    let parts = [poly];
    for (const n of [[1, 0], [0, 1], [1, 1]]) {
      parts = parts.flatMap((part) => {
        const along = part.map(([x, y]) => (x * n[0] + y * n[1]) / GRID), first = Math.floor(Math.min(...along) + 1e-4) + 1, last = Math.ceil(Math.max(...along) - 1e-4) - 1, out = [];
        let rest = part;
        for (let k = first; k <= last && rest; k++) { const [a, b] = split(rest, n, k * GRID); if (!b) break; out.push(a); rest = b; }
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

  // 나란한 두 줄 사이를 채우는 띠. 자리 값은 차가 달리는 쪽으로 잰 길이와, 왼쪽 줄 0에서 오른쪽 줄 1까지다
  band(one, two, style) {
    const u = [one[1][0] - one[0][0], one[1][1] - one[0][1]], back = u[0] * (two[0][1] - one[0][1]) - u[1] * (two[0][0] - one[0][0]) > 0; // two가 왼쪽이면 차는 거꾸로 달린다
    let along = 0;
    for (let i = 0; i < one.length - 1; i++) {
      const [a, b, c, d] = [one[i], one[i + 1], two[i + 1], two[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, m = Math.hypot(c[0] - d[0], c[1] - d[1]) || 1, wx = (c[0] - d[0]) / m, wy = (c[1] - d[1]) / m, from = along;
      this.add(back ? [a, b, c, d] : [d, c, b, a], (x, y) => {
        const left = Math.abs((x - a[0]) * uy - (y - a[1]) * ux), right = Math.abs((x - d[0]) * wy - (y - d[1]) * wx), s = from + (x - a[0]) * ux + (y - a[1]) * uy;
        return [back ? -s : s, left / (left + right || 1)];
      }, style, true);
      along += l;
    }
  }

  geometry({ at, mark, index }) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    geometry.setAttribute("aMark", new BufferAttribute(new Float32Array(mark), 3));
    geometry.setIndex(index);
    return geometry;
  }

  sheet() { const [tile] = this.tiles.values(); return tile ? this.geometry(tile) : null; } // 칸을 나누지 않았을 때(room이 넓을 때)의 한 장

  meshes(material) {
    const group = new Group();
    for (const tile of this.tiles.values()) {
      const { x, y } = tile, mesh = new Mesh(this.geometry(tile), material);
      mesh.receiveShadow = true;
      mesh.renderOrder = 1;
      mesh.userData.at = [x, y];
      group.add(mesh);
    }
    return group;
  }
}

// 꺾인 줄: 길이와, 꺾이는 곳에서 오른쪽으로 벌리는 방향을 미리 셈해 둔다
export class Line {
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
export function runs(line, ok, step = 0.5, least = 1) {
  const out = [];
  let from = null;
  for (let s = 0; ; s += step) {
    const end = s >= line.long, good = ok(Math.min(s, line.long));
    if (good && from === null) from = Math.min(s, line.long);
    if ((!good || end) && from !== null) { const to = good ? line.long : s - step; if (to - from >= least) out.push([from, to]); from = null; }
    if (end) return out;
  }
}

// 길에 쓰인 글자를 한 장에 모은다. 달리는 쪽으로 길게 늘여 쓰고, 윗줄이 먼 쪽이다
const CELL = [256, 512], ACROSS = 4;
class Words {
  constructor(list) {
    this.list = [...new Set(list)];
    const canvas = easel(), rows = Math.max(1, Math.ceil(this.list.length / ACROSS)), [w, h] = CELL, wide = canvas.width = w * ACROSS, high = canvas.height = h * rows, c = canvas.getContext("2d", { willReadFrequently: true });
    this.rows = rows;
    c.fillStyle = "#fff";
    c.textBaseline = "alphabetic";
    c.font = '700 100px "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
    this.list.forEach((text, k) => {
      const lines = text.split("/"), each = h / lines.length;
      lines.forEach((line, i) => {
        const { width, actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = c.measureText(line), room = lines.length > 1 ? 0.86 : 0.94;
        c.save();
        c.translate((k % ACROSS) * w + 8, Math.floor(k / ACROSS) * h + each * i + (each * (1 - room)) / 2);
        c.scale((w - 16) / width, (each * room) / (up + down));
        c.fillText(line, 0, up);
        c.restore();
      });
    });
    const { data } = c.getImageData(0, 0, wide, high), bytes = new Uint8Array(wide * high);
    for (let i = 0; i < bytes.length; i++) bytes[i] = data[i * 4 + 3];
    canvas.width = canvas.height = 1;
    this.map = new DataTexture(bytes, wide, high, RedFormat);
    this.map.magFilter = LinearFilter;
    this.map.minFilter = LinearMipmapLinearFilter;
    this.map.anisotropy = 8;
    this.map.generateMipmaps = this.map.needsUpdate = true;
    soon(this.map);
  }

  // 글자판의 자리(왼쪽에서 0~1, 먼 쪽에서 0~1)를 그림의 자리로
  spot(text, s, t) { const k = this.list.indexOf(text); return [((k % ACROSS) + s) / ACROSS, (Math.floor(k / ACROSS) + t) / this.rows]; }
}

// said: 자료에 없어도 글자판에 넣어 둘 글자(tour-park.js)
export function layRoads(shape, ground, streets, { walks, ramps }, said = []) {
  const { street } = shape, paint = new Paint(ground), luck = dice(61), { box } = ground, seen = (x, y) => x > box[0] && y > box[1] && x < box[2] && y < box[3];
  const tar = (x, y) => seen(x, y) && ground.kindAt(x, y) === 0, main = (x, y) => streets.over(x, y).some(([o]) => o.road.kind !== "service");
  const onWalk = (x, y, pad) => walks.some(({ mid, v, t, from, to, half }) => {
    const px = x - mid[0], py = y - mid[1];
    return Math.abs(px * t[0] + py * t[1]) < half + pad && Math.abs(px * v[0] + py * v[1]) < (to - from) / 2 + 1;
  });
  const cuts = cutsOf(shape, ground).filter((c) => c.car), sunk = (x, y) => !!cutAt(cuts, x, y, 0.5);
  const curbs = ground.curbs.map(({ pts }) => new Line(pts)); // 줄이 나아가는 쪽의 왼쪽이 찻길이다

  for (const line of curbs) for (const [a, b] of runs(line, (s) => { const { x, y } = line.spot(s, -0.9); return seen(x, y) && main(x, y) && !sunk(x, y); }, 1, 2)) paint.strip(line, a, b, -0.27, 0.54, PAINT.gutter, true); // 길가의 콘크리트 도랑

  const drawn = [];
  for (const { color, wide, on, off, pts, gone } of street.lines) { // gone: 앞 조각에서 점선이 이만큼 지나 왔다
    const line = new Line(pts), style = COLORS[color];
    if (color === 3) drawn.unshift(() => paint.strip(line, 0, line.long, 0, wide, style, true)); // 붉은 바탕은 다른 선 밑에 깐다
    else if (!on) drawn.push(() => paint.strip(line, 0, line.long, 0, wide, style, true));
    else drawn.push(() => { for (let s = gone ? on + off - gone : 0; s + on <= line.long + 0.1; s += on + off) paint.strip(line, s, Math.min(line.long, s + on), 0, wide, style, true); });
  }
  for (const draw of drawn) draw();
  for (const [one, two] of street.bands) paint.band(one, two, PAINT.hatch);

  for (const { at, t, from, to, half, yellow } of walks) { // 횡단보도
    const many = Math.floor(to - from - 0.7), first = from + (to - from - many + 0.5) / 2;
    for (let k = 0; k < many; k++) {
      const a = at(first + k), b = at(first + k + 0.5), corner = (p, o) => [p[0] + t[0] * o, p[1] + t[1] * o];
      if (seen(...a) && seen(...b)) paint.add([corner(a, half), corner(a, -half), corner(b, -half), corner(b, half)], (x, y) => [x, y], yellow ? PAINT.yellow : PAINT.white, true);
    }
  }
  const words = new Words([...street.marks.map((m) => m.what).filter((w) => !(w in SIGNS)), ...said]);
  for (const { what, x, y, u, size } of street.marks) {
    if (!seen(x, y)) continue;
    if (what in SIGNS) SIGNS[what](paint, x, y, u, size);
    else {
      const long = what.includes("/") ? 4.8 : 2.6, at = (s, o) => [x + u[0] * s + u[1] * o, y + u[1] * s - u[0] * o], a = long / 2, b = size / 2;
      paint.add([at(-a, b), at(a, b), at(a, -b), at(-a, -b)], (px, py) => words.spot(what, ((px - x) * u[1] - (py - y) * u[0]) / size + 0.5, 0.5 - ((px - x) * u[0] + (py - y) * u[1]) / long), PAINT.word, true);
    }
  }

  for (const { x, y, t, n, half, deep } of ramps) { // 비탈 바로 뒤의 점형블록
    const b = deep + 0.32;
    if (seen(x, y)) paint.slab(x + n[0] * b, y + n[1] * b, t, half * 2 - 0.4, 0.6, PAINT.dot, false);
  }
  for (const pts of street.guides) { // 보도를 따라 이어지는 선형블록과 그 끝의 점형블록
    const line = new Line(pts);
    for (const [a, b] of runs(line, (s) => { const { x, y } = line.spot(s); return seen(x, y) && ground.kindAt(x, y) === 1; }, 0.6, 5)) {
      paint.strip(line, a, b, 0, 0.3, PAINT.line, false);
      for (const s of [a, b]) { const { x, y, u } = line.spot(s); paint.slab(x, y, u, 0.6, 0.6, PAINT.dot, false); }
    }
  }
  for (let i = 0; i < shape.trees.length; i += 3) { // 보도에 심은 나무의 보호판
    const x = shape.trees[i], y = shape.trees[i + 1];
    if (!seen(x, y) || ![[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([a, b]) => ground.kindAt(x + a, y + b) === 1)) continue;
    const [[seg] = []] = streets.over(x + 1.6, y).concat(streets.over(x - 1.6, y), streets.over(x, y + 1.6), streets.over(x, y - 1.6));
    paint.slab(x, y, seg?.u || shape.turn, 1.3, 1.3, PAINT.pit, false);
  }
  for (const { kind, width, pts } of streets.roads) { // 맨홀
    if (kind === "service" || width < 5.5 || !pts.some(([x, y]) => seen(x, y))) continue;
    const line = new Line(pts);
    for (let s = 9 + luck() * 20; s < line.long - 4; s += 24 + luck() * 38) {
      const { x, y, u } = line.spot(s, (luck() - 0.5) * (width - 3.4));
      if (tar(x, y) && tar(x + 0.6, y) && tar(x - 0.6, y) && !onWalk(x, y, 0.4) && !sunk(x, y)) paint.slab(x, y, u, 0.76, 0.76, PAINT.lid, true);
    }
  }
  for (const line of curbs) for (let s = 4 + luck() * 14; s < line.long - 2; s += 16 + luck() * 12) { // 빗물받이: 경계석을 따라 도랑 안에
    const { x, y, u } = line.spot(s, -0.26);
    if (main(x, y) && !onWalk(x, y, 1) && !sunk(x, y)) paint.slab(x, y, u, 0.92, 0.36, PAINT.drain, true);
  }
  const group = paint.meshes(paintMaterial(words.map));
  group.userData.words = words.map;
  group.userData.book = words;
  return group;
}

// 고가도로에 그은 선. ground는 그 길바닥의 높이(at)를 아는 것
export function layStripes(lines, ground) {
  const paint = new Paint(ground);
  for (const { color, wide, on, off, pts } of lines) {
    const line = new Line(pts);
    if (!on) paint.strip(line, 0, line.long, 0, wide, COLORS[color], true);
    else for (let s = 0; s + on <= line.long; s += on + off) paint.strip(line, s, s + on, 0, wide, COLORS[color], true);
  }
  return paint.meshes(paintMaterial(null));
}

// 글자가 아닌 표시. (x, y)는 가운데, u는 달리는 쪽
const SIGNS = {
  stop: (paint, x, y, u, size) => paint.slab(x, y, u, 0.45, size, PAINT.white, true),
  on: (paint, x, y, u) => arrow(paint, x, y, u, "on"),
  left: (paint, x, y, u) => arrow(paint, x, y, u, "left"),
  right: (paint, x, y, u) => arrow(paint, x, y, u, "right"),
  diamond(paint, x, y, u) { // 앞에 횡단보도가 있다
    const at = ([s, o]) => [x + u[0] * s + u[1] * o, y + u[1] * s - u[0] * o], out = [[2.5, 0], [0, 0.75], [-2.5, 0], [0, -0.75]], into = [[1.75, 0], [0, 0.52], [-1.75, 0], [0, -0.52]];
    out.forEach((p, i) => { const k = (i + 1) % 4; paint.add([p, into[i], into[k], out[k]].map(at), (a, b) => [a, b], PAINT.white, true); });
  },
};

function arrow(paint, x, y, u, kind) {
  const at = ([s, o]) => [x + u[0] * s + u[1] * o, y + u[1] * s - u[0] * o], put = (poly) => paint.add(poly.map(at), (a, b) => [a, b], PAINT.white, true);
  const straight = kind !== "left";
  put([[-2.4, -0.08], [-2.4, 0.08], [straight ? 1 : 0.3, 0.08], [straight ? 1 : 0.3, -0.08]]);
  if (straight) put([[1, -0.42], [1, 0.42], [2.5, 0]]);
  for (const [side, on] of [[-1, kind === "left"], [1, kind === "right"]]) {
    if (!on) continue;
    const turned = (list) => (side > 0 ? list : list.map(([s, o]) => [s, -o]).reverse());
    put(turned([[0.1, 0.52], [0.32, 0.52], [-0.28, 0.08], [-0.5, 0.08]]));
    put(turned([[0.21, 1.22], [0.66, 0.5], [-0.24, 0.5]]));
  }
}

export function paintMaterial(words) {
  return dress(new MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -24 }), "road-paint", {
    uniforms: { uWords: { value: words } },
    vertexHead: "attribute vec3 aMark; varying vec2 vMark; flat varying float vSort;",
    vertex: "vMark = aMark.xy; vSort = aMark.z;",
    head: "uniform sampler2D uWords; varying vec2 vMark; flat varying float vSort;",
    color: /* glsl */ `
      vec2 q = vMark, g = vAt.xz; int kind = int(vSort + .5);
      float far = distance(cameraPosition, vAt), wear = texture2D(uNoise, g * .23).g * .6 + texture2D(uNoise, g * .9).a * .4, old = smoothstep(.45, .75, texture2D(uNoise, g * .05).b);
      vec3 c; float a = 1.;
      if (kind < ${PAINT.gutter}) { // 칠: 바퀴에 닳아 군데군데 벗겨졌다
        c = kind == ${PAINT.yellow} ? vec3(.60, .36, .045) : kind == ${PAINT.blue} ? vec3(.105, .20, .37) : vec3(.62, .61, .58);
        a = mix(.93, .62, old) * mix(1., smoothstep(.22, .42, wear), .75);
        if (kind == ${PAINT.word}) a *= smoothstep(.36, .62, texture2D(uWords, q).r);
        if (kind == ${PAINT.hatch}) { // 달리는 쪽을 보고 벌어지는 꺾은 줄
          float s = (q.x - (q.y < .34 ? (.34 - q.y) * 1.5 : (q.y - .34) * 1.65)) / 2.1;
          a *= band(s, .40, .51, fwidth(q.x) / 2.1 + 1e-4) * smoothstep(0., .02, q.y) * smoothstep(1., .98, q.y);
        }
        if (kind == ${PAINT.red}) { // 어린이보호구역의 붉은 포장. 알갱이가 거칠고 바퀴 자국은 거뭇하다
          c = vec3(.255, .052, .036) * mix(.72, 1.16, wear) * mix(1., .78, old) * (1. - .28 * smoothstep(.62, .9, texture2D(uNoise, vec2(q.x * .008, q.y * .21)).r));
          a = .96;
        }
      } else if (kind == ${PAINT.gutter}) { // 길가의 콘크리트 도랑. 경계석 쪽으로 때가 끼고, 2m마다 이음매가 있다
        c = vec3(.275, .27, .255) * mix(.74, 1.12, wear) * mix(1.04, .74, smoothstep(.05, .27, q.y + .12 * (wear - .5)));
        c *= 1. - .55 * (1. - band(q.x / 2., .006, .994, fwidth(q.x) / 2. + 1e-4));
        a = smoothstep(-.27, -.255 + fwidth(q.y), q.y);
      } else if (kind < ${PAINT.lid}) { // 점자블록: 30cm 판에 올록볼록한 줄이나 점
        vec2 cell = q / .3, f = fract(cell), w = fwidth(cell) + 1e-4;
        c = vec3(.52, .33, .055) * (.8 + .3 * hash(floor(cell) + 7.)) * mix(.72, 1.08, wear);
        c *= 1. - .5 * (1. - band(cell.x, .02, .98, w.x) * band(cell.y, .02, .98, w.y));
        float bump = kind == ${PAINT.line} ? band(cell.y * 4., .28, .72, w.y * 4.) * band(cell.x, .06, .94, w.x) : smoothstep(.34, .22, length(fract(cell * 5.) - .5)), clear = smoothstep(.5, .12, max(w.x, w.y) * 4.);
        c *= mix(1., mix(.84, 1.2, bump), clear);
      } else if (kind == ${PAINT.lid}) { // 맨홀
        float r = length(q), t = band(q.x * 14., .2, .7, fwidth(q.x) * 14.) * band(q.y * 14., .2, .7, fwidth(q.y) * 14.);
        c = mix(vec3(.10, .095, .09), vec3(.035), smoothstep(.31, .32, r) * smoothstep(.35, .34, r)) * mix(1.25, .7, t * step(r, .3)) * mix(.8, 1.2, wear);
        a = smoothstep(.38, .37, r);
      } else if (kind == ${PAINT.drain}) { // 빗물받이
        float slot = band(q.x * 17., .3, .8, fwidth(q.x) * 17.) * step(abs(q.y), .13) * step(abs(q.x), .42);
        c = mix(vec3(.13, .125, .12), vec3(.008), slot) * mix(.75, 1.2, wear);
      } else if (kind == ${PAINT.joint}) { // 다리 토막 사이의 쇠 이음매
        c = vec3(.05) * mix(.7, 1.4, wear);
      } else if (kind == ${PAINT.bump}) { // 과속방지턱: 가운데에서 꺾인 흰색과 노란색 빗금. 앞뒤 비탈의 밝기가 다르다
        float s = (q.x + abs(q.y) * .8) / 1.04, w = fwidth(s) + 1e-4;
        c = mix(vec3(.60, .36, .045), vec3(.62, .61, .58), band(s * .5, .0, .5, w * .5));
        c *= mix(.78, 1.16, smoothstep(-1.7, 1.7, q.x)) * mix(.8, 1.05, wear);
        a = mix(.94, .7, old) * mix(1., smoothstep(.2, .4, wear), .7) * smoothstep(1.8, 1.74, abs(q.x));
      } else if (kind == ${PAINT.box}) { // 네모난 통신구 뚜껑 두 짝. 둘레는 콘크리트다
        vec2 e = vec2(.58, .31) - abs(q); float edge = min(e.x, e.y), t = band(q.x * 11., .15, .75, fwidth(q.x) * 11.) * band(q.y * 11., .15, .75, fwidth(q.y) * 11.);
        c = mix(vec3(.23, .225, .21), mix(vec3(.105, .10, .092), vec3(.075), t), step(.07, edge)) * mix(.75, 1.2, wear);
        c *= 1. - .8 * max(smoothstep(.012, .004, abs(edge - .07)), smoothstep(.012, .004, abs(q.x)) * step(.07, edge));
      } else if (kind == ${PAINT.cap}) { // 작은 밸브 뚜껑
        float r = length(q);
        c = mix(vec3(.13, .125, .115), vec3(.03), smoothstep(.115, .12, r) * smoothstep(.14, .135, r)) * mix(.8, 1.2, wear);
        a = smoothstep(.17, .16, r);
      } else { // 가로수 보호판(${PAINT.pit}). 가운데는 흙이다
        float r = length(q), turn = atan(q.y, q.x) * 3.8197, slot = band(turn, .3, .75, fwidth(r) * 3. / max(r, .1)) * smoothstep(.27, .29, r) * smoothstep(.56, .54, r) * step(.02, abs(r - .42));
        c = mix(vec3(.085, .07, .058), vec3(.012), slot) * mix(.75, 1.3, wear);
        c = mix(${rgb("#4A3A2A")} * mix(.5, 1.1, wear), c, smoothstep(.23, .24, r));
      }
      diffuseColor.rgb = c;
      diffuseColor.a = a;`,
    light: "outgoingLight = rained(outgoingLight, .8, .8);",
  });
}
