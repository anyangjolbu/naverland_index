// 3D 임장의 건물 안을 짓는 연장. 방의 면과 가구를 모으고, 창과 등에서 오는 빛을 점마다 셈해 구워 넣는다.
// 자리는 그 건물 안의 자리 [x, y, 높이]이고 단위는 m다. 화면 뒤의 일꾼(tour-nook-maker.js)에서 돌므로 화면은 멈추지 않는다.
// 점 하나는 36바이트: 자리 3, 방향, 면 위의 자리(m) 2, 색과 무늬, 매끈함·밝기·칸의 크기·씨앗, 구운 빛(창·등·그늘·방 번호)
import { ShapeUtils, Vector2 } from "./vendor/three.js?v=188c";

// 무늬의 번호. 그리는 법은 tour-skins.js의 셰이더에 있다
export const KIND = { plain: 0, plank: 1, tile: 2, marble: 3, cloth: 4, grain: 5, paper: 6, metal: 7, mirror: 8, rug: 9, brick: 10, stone: 11, art: 12, screen: 13, books: 14, leaf: 15, sheer: 16, herring: 17, dots: 18, ribs: 19, seats: 20, pack: 21, bottles: 22, print: 23, packs: 24 };
const seen = new Map();
// 겉감 하나: 색, 무늬, 매끈함(0~1), 스스로 내는 빛(0~1), 칸의 크기(m)
// 거울(mirror)은 아래(sheet)에서 자리를 적어 두고 tour-inside.js가 그 안을 한 번 더 그린다
export function skin(hex, kind = "plain", { gloss = 0, emit = 0, size = 0, seed = 0 } = {}) {
  const key = `${hex}${kind}${gloss}${emit}${size}${seed}`;
  if (!seen.has(key)) seen.set(key, { r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16), kind: KIND[kind] ?? 0, gloss: Math.round(gloss * 255), emit: Math.round(emit * 255), size: Math.min(255, Math.round(size * 20)), seed: Math.round(seed * 255) });
  return seen.get(key);
}
export const tint = (hex, k) => `#${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(k < 0 ? parseInt(hex.slice(i, i + 2), 16) * (1 + k) : parseInt(hex.slice(i, i + 2), 16) + (255 - parseInt(hex.slice(i, i + 2), 16)) * k))).toString(16).padStart(2, "0")).join("")}`; // 밝게(+) 어둡게(-)
export const dice = (seed) => { let s = (Math.abs(Math.round(seed)) * 48271 + 11) % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export const SKY = 0.6, LAMP = 2; // 구운 빛 255가 뜻하는 세기
const grown = (list, size) => { const more = new list.constructor(size); more.set(list); return more; };
const unit = (v) => { const l = Math.hypot(...v) || 1e-9; return v.map((x) => x / l); };
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
export const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
export const box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const span = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step - 0.01)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };

class Heap { // 면을 모으는 더미
  constructor(room = 6000) {
    Object.assign(this, { count: 0, used: 0, spots: new Float32Array(room * 3), turns: new Int8Array(room * 4), uvs: new Float32Array(room * 2), looks: new Uint8Array(room * 4), mats: new Uint8Array(room * 4), bakes: new Uint8Array(room * 4), index: new Uint32Array(room * 2) });
  }
  point(x, y, h, nx, ny, nh, u, v, s, room) {
    const i = this.count;
    if (i * 3 === this.spots.length) { const n = Math.ceil(i * 1.6); this.spots = grown(this.spots, n * 3); this.uvs = grown(this.uvs, n * 2); for (const k of ["turns", "looks", "mats", "bakes"]) this[k] = grown(this[k], n * 4); }
    this.spots.set([x, h, -y], i * 3); this.turns.set([nx * 127, nh * 127, -ny * 127, 0], i * 4); this.uvs.set([u, v], i * 2);
    this.looks.set([s.r, s.g, s.b, s.kind], i * 4); this.mats.set([s.gloss, s.emit, s.size, s.seed], i * 4); this.bakes[i * 4 + 3] = room;
    return this.count++;
  }
  face(a, b, c) { if (this.used + 3 > this.index.length) this.index = grown(this.index, Math.ceil(this.index.length / 2) * 3); this.index[this.used++] = a; this.index[this.used++] = b; this.index[this.used++] = c; }
  quad(a, b, c, d) { this.face(a, b, c); this.face(a, c, d); }
  give() { const n = this.count, out = { count: n, position: this.spots.slice(0, n * 3), normal: this.turns.slice(0, n * 4), uv: this.uvs.slice(0, n * 2), look: this.looks.slice(0, n * 4), mat: this.mats.slice(0, n * 4), bake: this.bakes.slice(0, n * 4), index: n > 65535 ? this.index.slice(0, this.used) : new Uint16Array(this.index.subarray(0, this.used)) }; return out; }
}

export class Nook {
  constructor({ step = 0.4 } = {}) {
    Object.assign(this, { step, heap: new Heap(12000), glass: new Heap(400), rooms: [], bars: [], solids: [], decks: [], hides: [], panes: [], lamps: [], leaves: [], spots: [], links: [], signs: [], mirrors: [], now: 0, stack: [], ox: 0, oy: 0, oh: 0, c: 1, s: 0 });
  }

  // ── 자리 ──────────────────────────────────────────────────

  // 방을 연다. ring은 안쪽 면의 고리(시계 반대 방향), 이 뒤에 놓는 것은 모두 이 방의 것이다. dark면 창이 없어 늘 등을 켜 두는 곳
  room(name, ring, { floor = 0, high = 2.4, use = "", dark = false } = {}) {
    this.rooms.push({ name, ring: ring.map((p) => this.at(p[0], p[1]).slice(0, 2)), floor: this.oh + floor, high, use, dark, sum: [0, 0, 0] });
    return (this.now = this.rooms.length - 1);
  }
  in(i) { this.now = i; return this; }
  // 가구처럼 제자리에서 재어 만든 것을 (x, y, h)에 turn(도, 시계 반대 방향)만큼 돌려 놓는다
  put(x, y, h, turn, run) {
    const was = [this.ox, this.oy, this.oh, this.c, this.s], a = (turn * Math.PI) / 180, [p, q, r] = this.at(x, y, h), c = Math.cos(a), s = Math.sin(a);
    Object.assign(this, { ox: p, oy: q, oh: r, c: was[3] * c - was[4] * s, s: was[4] * c + was[3] * s });
    try { return run(this); } finally { [this.ox, this.oy, this.oh, this.c, this.s] = was; }
  }
  at(x, y, h = 0) { return [this.ox + x * this.c - y * this.s, this.oy + x * this.s + y * this.c, this.oh + h]; }
  way(x, y) { return [x * this.c - y * this.s, x * this.s + y * this.c]; }
  dot(p, n, u, v, s, heap = this.heap) { const [x, y, h] = this.at(p[0], p[1], p[2]), [nx, ny] = this.way(n[0], n[1]); return heap.point(x, y, h, nx, ny, n[2], u, v, s, this.now); }

  // 되돌릴 자리를 적어 둔다. 놓아 보니 길을 막으면 back으로 없던 일로 한다
  mark() { const { heap, glass } = this; return { h: heap.count, i: heap.used, g: glass.count, j: glass.used, lists: ["bars", "solids", "hides", "lamps", "spots", "leaves", "signs"].map((k) => [k, this[k].length]) }; }
  back(m) { Object.assign(this.heap, { count: m.h, used: m.i }); Object.assign(this.glass, { count: m.g, used: m.j }); for (const [k, n] of m.lists) this[k].length = n; }

  // ── 면 ────────────────────────────────────────────────────

  // 네 모서리의 판. 보이는 쪽에서 시계 반대 방향이고, 첫 변이 u다. step보다 길면 빛이 부드럽게 번지게 나눈다
  sheet(a, b, c, d, s, { step = 0, heap = this.heap, u = 0, v = 0 } = {}) {
    if (s.kind === KIND.mirror && heap === this.heap) { const [p, q, t] = [this.at(...a), this.at(...b), this.at(...d)]; this.mirrors.push({ a: q.slice(0, 2), b: p.slice(0, 2), low: p[2], high: t[2], room: this.now }); }
    const p = b.map((x, i) => x - a[i]), q = d.map((x, i) => x - a[i]), n = unit(cross(p, q)), long = Math.hypot(...p), tall = Math.hypot(...q), nu = step ? Math.max(1, Math.ceil(long / step - 0.01)) : 1, nv = step ? Math.max(1, Math.ceil(tall / step - 0.01)) : 1, ids = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = i / nu, m = j / nv; ids.push(this.dot([0, 1, 2].map((e) => (a[e] * (1 - k) + b[e] * k) * (1 - m) + (d[e] * (1 - k) + c[e] * k) * m), n, u + long * k, v + tall * m, s, heap)); }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) heap.quad(ids[j * w + i], ids[j * w + i + 1], ids[(j + 1) * w + i + 1], ids[(j + 1) * w + i]);
  }

  // 벽: a에서 b로 갈 때 왼쪽에서 보인다. holes는 [처음, 끝, 아래, 위](벽을 따라 잰 m와 높이)
  wall(a, b, low, high, s, holes = [], { step = this.step, stop = true } = {}) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.005) return;
    const ux = (b[0] - a[0]) / long, uy = (b[1] - a[1]) / long, n = [-uy, ux, 0], list = holes.map(([p, q, l, h]) => [Math.max(0, p), Math.min(long, q), Math.max(low, l), Math.min(high, h)]).filter(([p, q, l, h]) => q - p > 0.01 && h - l > 0.01);
    const cut = (from, to, marks, size) => { const all = [...new Set([from, ...marks, to].map((v) => +v.toFixed(4)))].sort((p, q) => p - q); return all.flatMap((v, i) => (i ? span(all[i - 1], v, size).slice(1) : [v])); };
    const xs = cut(0, long, list.flatMap((h) => [h[0], h[1]]), step), hs = cut(low, high, list.flatMap((h) => [h[2], h[3]]), step), ids = hs.map((h) => xs.map((x) => this.dot([a[0] + ux * x, a[1] + uy * x, h], n, x, h - low, s)));
    for (let j = 0; j + 1 < hs.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
      const x = (xs[i] + xs[i + 1]) / 2, h = (hs[j] + hs[j + 1]) / 2;
      if (!list.some(([p, q, l, k]) => x > p && x < q && h > l && h < k)) this.heap.quad(ids[j][i + 1], ids[j][i], ids[j + 1][i], ids[j + 1][i + 1]);
    }
    if (!stop) return;
    // 몸과 빛을 막는 자리. 문이 난 곳은 비운다
    let from = 0;
    const lay = (to) => { if (to - from > 0.02) this.bar([a[0] + ux * from, a[1] + uy * from], [a[0] + ux * to, a[1] + uy * to], low, high); };
    for (const [p, q, l, h] of [...list].sort((m, k) => m[0] - k[0])) {
      lay(p); from = Math.max(from, q);
      if (l > low + 0.4) this.bar([a[0] + ux * p, a[1] + uy * p], [a[0] + ux * q, a[1] + uy * q], low, l);
      if (h < high - 0.05) this.bar([a[0] + ux * p, a[1] + uy * p], [a[0] + ux * q, a[1] + uy * q], h, high);
    }
    lay(long);
  }

  // 고리를 두른 벽. holes(i)는 변마다의 구멍, skinOf는 겉감이나 변마다 겉감을 고르는 함수
  round(ring, low, high, skinOf, holes = () => [], more = {}) { ring.forEach((a, i) => { const s = typeof skinOf === "function" ? skinOf(i) : skinOf; if (s) this.wall(a, ring[(i + 1) % ring.length], low, high, s, holes(i) || [], more); }); }

  // 위를 보는 판(down이면 아래). 가로세로로만 꺾인 고리는 바둑판으로, 아니면 삼각형으로 잘게 나눈다. holes는 뚫린 고리들
  flat(ring, h, s, { down = false, step = this.step, holes = [] } = {}) {
    const n = [0, 0, down ? -1 : 1], all = [ring, ...holes], high = typeof h === "function" ? h : () => h, straight = all.every((r) => r.every(([x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return Math.abs(x - a) < 1e-4 || Math.abs(y - b) < 1e-4; })), ids = new Map();
    const dot = (x, y) => { const k = `${x.toFixed(3)},${y.toFixed(3)}`; if (!ids.has(k)) ids.set(k, this.dot([x, y, high(x, y)], n, x, y, s)); return ids.get(k); };
    if (straight) {
      const cut = (k) => { const v = [...new Set(all.flat().map((p) => +p[k].toFixed(4)))].sort((a, b) => a - b); return v.flatMap((e, i) => (i ? span(v[i - 1], e, step).slice(1) : [e])); }, xs = cut(0), ys = cut(1);
      for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
        const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
        if (!inRing(x, y, ring) || holes.some((r) => inRing(x, y, r))) continue;
        const q = [dot(xs[i], ys[j]), dot(xs[i + 1], ys[j]), dot(xs[i + 1], ys[j + 1]), dot(xs[i], ys[j + 1])];
        down ? this.heap.quad(q[3], q[2], q[1], q[0]) : this.heap.quad(...q);
      }
      return;
    }
    const flat = all.flat(), split = (a, b, c, deep) => {
      const l = [Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1])], m = Math.max(...l);
      if (m <= step * 1.5 || deep > 14) { const t = [dot(...a), dot(...b), dot(...c)]; (down ? this.heap.face(t[0], t[2], t[1]) : this.heap.face(...t)); return; }
      const k = l.indexOf(m), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], o = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      split(p, o, r, deep + 1); split(o, q, r, deep + 1);
    };
    for (const t of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), holes.map((r) => r.map((p) => new Vector2(...p))))) { const [a, b, c] = t.map((i) => flat[i]); (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? split(a, b, c, 0) : split(a, c, b, 0); }
  }

  // 네모 덩어리. faces는 만들 면: N(+y) S(-y) E(+x) W(-x) T(위) B(아래). skins로 면마다 다른 겉감
  box(x0, y0, h0, x1, y1, h1, s, { faces = "NSEWT", step = 0, skins = {}, stop = false, hide = false } = {}) {
    const f = (k, ...p) => { if (faces.includes(k)) this.sheet(...p, skins[k] || s, { step }); };
    f("S", [x0, y0, h0], [x1, y0, h0], [x1, y0, h1], [x0, y0, h1]);
    f("N", [x1, y1, h0], [x0, y1, h0], [x0, y1, h1], [x1, y1, h1]);
    f("E", [x1, y0, h0], [x1, y1, h0], [x1, y1, h1], [x1, y0, h1]);
    f("W", [x0, y1, h0], [x0, y0, h0], [x0, y0, h1], [x0, y1, h1]);
    f("T", [x0, y0, h1], [x1, y0, h1], [x1, y1, h1], [x0, y1, h1]);
    f("B", [x0, y1, h0], [x1, y1, h0], [x1, y0, h0], [x0, y0, h0]);
    if (stop) this.stop(box4(x0, y0, x1, y1), h1, h0);
    if (hide || stop) this.hide(x0, y0, h0, x1, y1, h1);
  }

  // 모서리를 둥글린 덩어리: 소파, 매트리스, 방석. r은 둥근 반지름, n은 나누는 수
  soft(x0, y0, h0, x1, y1, h1, r, s, { n = 2, puff = 0, stop = false, hide = false, under = false } = {}) {
    r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2, (h1 - h0) / 2);
    const X = [x0 + r, x1 - r], Y = [y0 + r, y1 - r], H = [h0 + r, h1 - r], rows = [], m = 4 * (n + 1), ring = (t) => { // t: -90~90도의 띠
      const c = Math.cos(t), v = Math.sin(t), h = (v < 0 ? H[0] : H[1]) + v * r;
      return Array.from({ length: m + 1 }, (_, k) => {
        const q = Math.floor(k / (n + 1)) % 4, a = ((q + (k % (n + 1)) / n) * Math.PI) / 2, cx = q === 0 || q === 3 ? X[1] : X[0], cy = q < 2 ? Y[1] : Y[0];
        return this.dot([cx + Math.cos(a) * c * r, cy + Math.sin(a) * c * r, h], [Math.cos(a) * c, Math.sin(a) * c, v], (cx + Math.cos(a) * c * r) * Math.abs(Math.sin(a)) + (cy + Math.sin(a) * c * r) * Math.abs(Math.cos(a)), h, s);
      });
    };
    for (let i = under ? 0 : n; i <= 2 * n; i++) { if (i === n) { rows.push(ring(-0.0001), ring(0.0001)); continue; } rows.push(ring((((i / (2 * n)) * 2 - 1) * Math.PI) / 2)); }
    if (!under) rows.unshift((() => { const c = 1; return Array.from({ length: m + 1 }, (_, k) => { const q = Math.floor(k / (n + 1)) % 4, a = ((q + (k % (n + 1)) / n) * Math.PI) / 2, cx = q === 0 || q === 3 ? X[1] : X[0], cy = q < 2 ? Y[1] : Y[0]; return this.dot([cx + Math.cos(a) * c * r, cy + Math.sin(a) * c * r, h0], [Math.cos(a), Math.sin(a), 0], (cx + Math.cos(a) * r) * Math.abs(Math.sin(a)) + (cy + Math.sin(a) * r) * Math.abs(Math.cos(a)), h0, s); }); })());
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < m; k++) this.heap.quad(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]);
    const top = (h, up) => { // 가운데가 봉긋한 윗면
      const nx = puff ? 4 : 1, ny = puff ? 4 : 1, at = (i, j) => { const u = i / nx, v = j / ny, z = puff * 16 * u * (1 - u) * v * (1 - v), gx = puff * 16 * (1 - 2 * u) * v * (1 - v) / (X[1] - X[0] || 1), gy = puff * 16 * u * (1 - u) * (1 - 2 * v) / (Y[1] - Y[0] || 1); return this.dot([X[0] + (X[1] - X[0]) * u, Y[0] + (Y[1] - Y[0]) * v, h + z * up], unit([-gx, -gy, up]), X[0] + (X[1] - X[0]) * u, Y[0] + (Y[1] - Y[0]) * v, s); };
      const ids = Array.from({ length: (nx + 1) * (ny + 1) }, (_, k) => at(k % (nx + 1), Math.floor(k / (nx + 1))));
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i].map((k) => ids[k]); up > 0 ? this.heap.quad(...q) : this.heap.quad(...q.reverse()); }
    };
    top(h1, 1); if (under) top(h0, -1);
    if (stop) this.stop(box4(x0, y0, x1, y1), h1, h0);
    if (hide || stop) this.hide(x0, y0, h0, x1, y1, h1);
  }

  // 둥근 막대: 두 끝 [x, y, h], 반지름 r에서 r2로
  rod(p, q, r, s, { r2 = r, n = 8, cap = true } = {}) {
    const d = unit(q.map((v, i) => v - p[i])), long = Math.hypot(...q.map((v, i) => v - p[i])), u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), w = cross(d, u); let last = null; const rim = [];
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2, m = u.map((v, i) => v * Math.cos(t) + w[i] * Math.sin(t)), now = [this.dot(p.map((v, i) => v + m[i] * r), m, t * r, 0, s), this.dot(q.map((v, i) => v + m[i] * r2), m, t * r, long, s)];
      if (last) this.heap.quad(last[0], now[0], now[1], last[1]);
      last = now; rim.push(q.map((v, i) => v + m[i] * r2));
    }
    if (cap && r2 > 0.004) { const o = this.dot(q, d, 0, 0, s), e = rim.map((v) => this.dot(v, d, v[0] - q[0], v[1] - q[1], s)); for (let k = 0; k < n; k++) this.heap.face(o, e[k], e[k + 1]); }
  }

  // 돌림꼴: [x, y]를 축으로 [[반지름, 높이], ...]을 돌린다. 아래에서 위로 적으면 바깥에서 보인다
  lathe(x, y, line, s, { n = 20, from = 0, to = 360, squash = 1 } = {}) {
    const turns = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1; return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), far = [0];
    for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    let last = null;
    for (let k = 0; k <= n; k++) {
      const t = ((from + ((to - from) * k) / n) * Math.PI) / 180, c = Math.cos(t), z = Math.sin(t), now = line.map(([r, h], i) => this.dot([x + c * r, y + z * r * squash, h], unit([c * turns[i][0], (z * turns[i][0]) / squash, turns[i][1]]), t * Math.max(r, 0.05), far[i], s));
      if (last) for (let i = 0; i + 1 < line.length; i++) this.heap.quad(last[i], now[i], now[i + 1], last[i + 1]);
      last = now;
    }
  }

  // ── 막는 것, 빛, 문 ───────────────────────────────────────

  bar(a, b, low, high) { const [x0, y0, h] = this.at(a[0], a[1], low), [x1, y1] = this.at(b[0], b[1]); this.bars.push([x0, y0, x1, y1, h, h + high - low, this.now]); } // 벽: 몸과 빛과 눈을 막는다
  stop(ring, top, low = 0) { this.solids.push({ ring: ring.map((p) => this.at(p[0], p[1]).slice(0, 2)), top: this.oh + top, low: this.oh + low }); } // 가구: 몸만 막는다
  deck(ring, top, to = null) { // 딛는 바닥. to를 주면 비탈이다: top과 to가 [x, y, 높이]이고 그 사이를 고르게 오른다
    const tilt = to && [this.at(...top), this.at(...to)];
    this.decks.push({ ring: ring.map((p) => this.at(p[0], p[1]).slice(0, 2)), top: tilt ? null : this.oh + top, tilt });
  }
  hide(x0, y0, h0, x1, y1, h1) { const [x, y, h] = this.at((x0 + x1) / 2, (y0 + y1) / 2, h0); this.hides.push([x, y, this.c, this.s, (x1 - x0) / 2, (y1 - y0) / 2, h, h + h1 - h0]); } // 빛을 막는 덩어리

  // 유리와 그리로 드는 하늘빛. a에서 b로 갈 때 왼쪽이 방 안이다. open은 유리가 차지하는 몫, panes는 짝의 수
  pane(a, b, low, high, { open = 0.88, panes = 2, glass = true, sky = 1, bars = 0, out = null } = {}) {
    const [x0, y0, h] = this.at(a[0], a[1], low), [x1, y1] = this.at(b[0], b[1]);
    this.panes.push({ a: [x0, y0], b: [x1, y1], low: h, high: h + high - low, room: this.now, open, panes, sky, bars, out });
    if (glass) { const s = skin("#9FB4B2", "plain", { gloss: 1 }); this.sheet([...a, low], [...b, low], [...b, high], [...a, high], s, { heap: this.glass }); }
  }
  // 유리판(칸막이, 샤워부스). 양쪽에서 보인다
  clear(a, b, low, high, hex = "#A9BDBB", gloss = 1) { const s = skin(hex, "plain", { gloss }); this.sheet([...a, low], [...b, low], [...b, high], [...a, high], s, { heap: this.glass }); }

  // 등. face: 빛나는 면이 네모(wide×deep)면 그 넓이로, 아니면 점으로 비춘다. power는 밝기, warm은 0 희다 1 노랗다
  lamp(x, y, h, { wide = 0.1, deep = 0.1, power = 1, warm = 0.5, up = false, show = true, seen = true } = {}) {
    const [p, q, r] = this.at(x, y, h);
    this.lamps.push({ x: p, y: q, h: r, wide, deep, power, warm, up, room: this.now, seen });
    if (show && !up) { const s = skin(warm > 0.6 ? "#FFE3BC" : "#FFF6EA", "plain", { emit: 1 }); this.sheet([x - wide / 2, y + deep / 2, h], [x + wide / 2, y + deep / 2, h], [x + wide / 2, y - deep / 2, h], [x - wide / 2, y - deep / 2, h], s); }
  }

  // 방과 방이 트인 곳: 빛이 옆방으로 번진다
  link(i, j, area) { this.links.push([i, j, area]); }
  // 글자판: (x, y, h)가 가운데이고 앞은 +y를 본다. key가 있으면 층수처럼 나중에 바뀌는 글자다
  sign(x, y, h, wide, tall, text, { ink = "#2B2A28", paper = "", key = "", glow = 0, weight = 600 } = {}) { const [p, q, r] = this.at(x, y, h), [nx, ny] = this.way(0, 1); this.signs.push({ x: p, y: q, h: r, nx, ny, wide, tall, text, ink, paper, key, glow, weight, room: this.now }); }
  spot(name, x, y, h = 0, more = {}) { const [p, q, r] = this.at(x, y, h); this.spots.push({ name, x: p, y: q, h: r, room: this.now, ...more }); }

  // 움직이는 문짝은 따로 모은다. run 안에서 만든 면이 문짝 하나가 된다. hinge는 [x, y], 여닫이면 swing(도), 미닫이면 slide [dx, dy]
  leaf(name, { hinge = [0, 0], swing = 0, slide = null, stop = null, open = 0, ...more }, run) {
    const { heap, glass } = this, own = new Heap(400), clear = new Heap(40), way = slide && this.way(...slide), [hx, hy, hh] = this.at(...hinge, 0);
    Object.assign(this, { heap: own, glass: clear });
    try { this.put(hinge[0], hinge[1], 0, 0, run); } finally { Object.assign(this, { heap, glass }); }
    this.leaves.push({ name, hinge: [hx, hy, hh], swing, slide: way, open, room: this.now, own, clear, stop: stop && stop.map((p) => this.at(p[0], p[1])), ...more });
  }

  // ── 빛 굽기 ───────────────────────────────────────────────

  // 막는 것들을 1m 바둑판에 나눠 적는다. 빛줄기는 지나는 칸만 살핀다
  sort() {
    const { bars, hides } = this, list = [...bars.map(([a, b, c, d]) => [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]), ...hides.map(([x, y, c, s, w, d]) => { const p = Math.abs(c) * w + Math.abs(s) * d, q = Math.abs(s) * w + Math.abs(c) * d; return [x - p, y - q, x + p, y + q]; })];
    const x0 = Math.floor(Math.min(...list.map((b) => b[0]), ...this.panes.map((w) => Math.min(w.a[0], w.b[0])))) - 1, y0 = Math.floor(Math.min(...list.map((b) => b[1]), ...this.panes.map((w) => Math.min(w.a[1], w.b[1])))) - 1, nx = Math.ceil(Math.max(...list.map((b) => b[2]))) + 2 - x0, ny = Math.ceil(Math.max(...list.map((b) => b[3]))) + 2 - y0, cells = Array.from({ length: nx * ny }, () => []);
    list.forEach((b, i) => { for (let u = Math.floor(b[0] - 0.02 - x0); u <= Math.floor(b[2] + 0.02 - x0); u++) for (let v = Math.floor(b[1] - 0.02 - y0); v <= Math.floor(b[3] + 0.02 - y0); v++) cells[v * nx + u].push(i); });
    const from = new Int32Array(nx * ny + 1), ids = []; cells.forEach((c, i) => { from[i] = ids.length; ids.push(...c); }); from[nx * ny] = ids.length;
    this.grid = { x0, y0, nx, ny, from, ids: Int32Array.from(ids), n: bars.length, B: Float64Array.from(bars.flatMap((b) => b.slice(0, 6))), H: Float64Array.from(hides.flat()), seen: new Int32Array(list.length), stamp: 0, last: 0 };
  }

  // 막는 것 i가 (x, y, h)에서 (dx, dy, dh)로 가는 빛을 가로막는지
  bars_(i, x, y, h, dx, dy, dh) {
    const g = this.grid;
    if (i < g.n) {
      const B = g.B, o = i * 6, ax = B[o] - x, ay = B[o + 1] - y, ex = B[o + 2] - B[o], ey = B[o + 3] - B[o + 1], k = dx * ey - dy * ex;
      if (k > -1e-9 && k < 1e-9) return false;
      const t = (ax * ey - ay * ex) / k; if (t < 0.012 || t > 0.985) return false;
      const u = (ax * dy - ay * dx) / k; if (u < 0 || u > 1) return false;
      const z = h + dh * t; return z > B[o + 4] && z < B[o + 5];
    }
    const H = g.H, o = (i - g.n) * 8, c = H[o + 2], s = H[o + 3], ox = (x - H[o]) * c + (y - H[o + 1]) * s, oy = -(x - H[o]) * s + (y - H[o + 1]) * c, vx = dx * c + dy * s, vy = -dx * s + dy * c;
    let a = 0.012, b = 0.985, p, q;
    if (vx > -1e-9 && vx < 1e-9) { if (ox < -H[o + 4] || ox > H[o + 4]) return false; } else { p = (-H[o + 4] - ox) / vx; q = (H[o + 4] - ox) / vx; if (p > q) { const m = p; p = q; q = m; } if (p > a) a = p; if (q < b) b = q; if (a > b) return false; }
    if (vy > -1e-9 && vy < 1e-9) { if (oy < -H[o + 5] || oy > H[o + 5]) return false; } else { p = (-H[o + 5] - oy) / vy; q = (H[o + 5] - oy) / vy; if (p > q) { const m = p; p = q; q = m; } if (p > a) a = p; if (q < b) b = q; if (a > b) return false; }
    if (dh > -1e-9 && dh < 1e-9) { if (h < H[o + 6] || h > H[o + 7]) return false; } else { p = (H[o + 6] - h) / dh; q = (H[o + 7] - h) / dh; if (p > q) { const m = p; p = q; q = m; } if (p > a) a = p; if (q < b) b = q; }
    return a < b;
  }

  // (x, y, h)에서 (p, q, r)이 보이는지
  sees(x, y, h, p, q, r) {
    const g = this.grid, dx = p - x, dy = q - y, dh = r - h, { x0, y0, nx, ny, from, ids, seen } = g, stamp = ++g.stamp;
    if (g.last >= 0 && this.bars_(g.last, x, y, h, dx, dy, dh)) return false; // 바로 앞의 빛을 막은 것이 이 빛도 막기 쉽다
    let u = Math.floor(x - x0), v = Math.floor(y - y0); const u1 = Math.floor(p - x0), v1 = Math.floor(q - y0), su = dx > 0 ? 1 : -1, sv = dy > 0 ? 1 : -1, ix = dx ? Math.abs(1 / dx) : 1e9, iy = dy ? Math.abs(1 / dy) : 1e9; let tx = dx ? (dx > 0 ? x0 + u + 1 - x : x - x0 - u) * ix : 1e9, ty = dy ? (dy > 0 ? y0 + v + 1 - y : y - y0 - v) * iy : 1e9;
    for (let guard = 0; guard < 64; guard++) {
      if (u >= 0 && v >= 0 && u < nx && v < ny) for (let k = from[v * nx + u], e = from[v * nx + u + 1]; k < e; k++) { const i = ids[k]; if (seen[i] === stamp) continue; seen[i] = stamp; if (this.bars_(i, x, y, h, dx, dy, dh)) { g.last = i; return false; } }
      if (u === u1 && v === v1) break;
      if (tx < ty) { if (tx > 1) break; u += su; tx += ix; } else { if (ty > 1) break; v += sv; ty += iy; }
    }
    return true;
  }

  // grain: 1m를 몇으로 나눠 같은 자리로 볼지. 잔물건이 많은 가게는 성기게 보아 빨리 굽는다
  bake({ fine = 1, grain = 80 } = {}) {
    this.sort();
    const { rooms, panes, lamps } = this, near = rooms.map((_, i) => new Set([i])), heaps = [this.heap, ...this.leaves.map((l) => l.own)], lift = 0.02;
    for (let k = 0; k < 2; k++) { const was = near.map((s) => new Set(s)); for (const [i, j] of this.links) { was[j].forEach((v) => near[i].add(v)); was[i].forEach((v) => near[j].add(v)); } }
    const suns = panes.filter((w) => w.sky > 0).map((w) => { // 창마다 빛이 드는 점들
      const long = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), tall = w.high - w.low, nu = Math.max(1, Math.min(6, Math.round((long / 0.8) * fine))), nv = Math.max(1, Math.min(4, Math.round((tall / 0.8) * fine))), n = [-(w.b[1] - w.a[1]) / long, (w.b[0] - w.a[0]) / long], list = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = (i + 0.5) / nu, x = w.a[0] + (w.b[0] - w.a[0]) * k, y = w.a[1] + (w.b[1] - w.a[1]) * k; list.push([x + n[0] * 0.03, y + n[1] * 0.03, w.low + (tall * (j + 0.5)) / nv]); }
      return { ...w, n, list, area: (long * tall * w.open * w.sky) / list.length, room: w.room };
    });
    const probe = [[0, 0, 1], ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.6]; })], REACH = 0.85;
    const cast = new Map(), lit = heaps.map((heap) => {
      const { count, spots, turns, bakes } = heap, out = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const nx = turns[i * 4] / 127, nh = turns[i * 4 + 1] / 127, ny = -turns[i * 4 + 2] / 127, room = bakes[i * 4 + 3], x = spots[i * 3] + nx * lift, h = spots[i * 3 + 1] + nh * lift, y = -spots[i * 3 + 2] + ny * lift, key = `${Math.round(x * grain)},${Math.round(y * grain)},${Math.round(h * grain)},${turns[i * 4]},${turns[i * 4 + 1]},${turns[i * 4 + 2]},${room}`, had = cast.get(key);
        if (had) { out[i * 3] = had[0]; out[i * 3 + 1] = had[1]; out[i * 3 + 2] = had[2]; continue; }
        let sky = 0, glow = 0, open = 0;
        for (const w of suns) {
          if (!near[room]?.has(w.room)) continue;
          for (const [p, q, r] of w.list) {
            const dx = p - x, dy = q - y, dh = r - h, dd = dx * dx + dy * dy + dh * dh, d = Math.sqrt(dd) || 1e-3, s = (nx * dx + ny * dy + nh * dh) / d, e = -(w.n[0] * dx + w.n[1] * dy) / d;
            if (s <= 0.01 || e <= 0.01) continue;
            const up = dh / d, part = (s * e * w.area * (up > 0 ? 1 : 0.42 + 0.58 * Math.max(0, 1 + up * 4))) / (Math.PI * (dd + w.area * 0.35));
            if (part > 0.0015 && this.sees(x, y, h, p, q, r)) sky += part;
          }
        }
        for (const l of lamps) {
          if (!near[room]?.has(l.room)) continue;
          const dx = l.x - x, dy = l.y - y, dh = l.h - h, dd = dx * dx + dy * dy + dh * dh, d = Math.sqrt(dd) || 1e-3, s = (nx * dx + ny * dy + nh * dh) / d, e = l.up ? -dh / d : dh / d;
          if (s <= 0.01 || e <= 0.02) continue;
          const part = (l.power * s * (l.wide * l.deep > 0.04 ? e : 0.35 * e + 0.65 * e ** 6 * 1.6)) / (dd + 0.25 + l.wide * l.deep * 0.4);
          if (part > 0.012 && this.sees(x, y, h, l.x, l.y, l.h - (l.up ? -0.04 : 0.04))) glow += part;
        }
        // 구석과 가구 밑의 그늘
        const tx = Math.abs(nh) > 0.9 ? 1 : 0, a = unit(cross([nx, ny, nh], tx ? [1, 0, 0] : [0, 0, 1])), b = cross([nx, ny, nh], a);
        for (const [u, v, w] of probe) { const vx = a[0] * u + b[0] * v + nx * w, vy = a[1] * u + b[1] * v + ny * w, vh = a[2] * u + b[2] * v + nh * w, r = rooms[room], z = h + vh * REACH; if ((!r || (z > r.floor - 0.01 && z < r.floor + r.high + 0.01)) && this.sees(x, y, h, x + vx * REACH, y + vy * REACH, z)) open++; }
        const ao = open / probe.length;
        cast.set(key, [sky, glow, ao]);
        out[i * 3] = sky; out[i * 3 + 1] = glow; out[i * 3 + 2] = ao;
        const r = rooms[room]; if (r) { r.sum[0] += sky; r.sum[1] += glow; r.sum[2]++; }
      }
      return out;
    });
    // 벽과 바닥에서 되비친 빛: 방마다 고르게 퍼지고, 트인 문으로 옆방에 번진다
    const base = rooms.map((r) => r.sum.slice(0, 2).map((v) => (v / Math.max(1, r.sum[2])) * 1.35)), size = rooms.map((r) => { const a = Math.abs(r.ring.reduce((s, [x, y], i) => { const [u, v] = r.ring[(i + 1) % r.ring.length]; return s + x * v - u * y; }, 0) / 2), l = r.ring.reduce((s, p, i) => { const q = r.ring[(i + 1) % r.ring.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0); return a * 2 + l * r.high; });
    let glow = base.map((v) => [...v]);
    for (let k = 0; k < 3; k++) { const next = base.map((v) => [...v]); for (const [i, j, area] of this.links) for (const c of [0, 1]) { next[i][c] += (glow[j][c] * area * 1.6) / size[i]; next[j][c] += (glow[i][c] * area * 1.6) / size[j]; } glow = next; }
    this.soft_ = glow;
    heaps.forEach((heap, n) => {
      const out = lit[n], { bakes, count } = heap;
      for (let i = 0; i < count; i++) {
        const room = bakes[i * 4 + 3], g = glow[room] || [0.02, 0.05], ao = 0.32 + 0.68 * out[i * 3 + 2], sky = out[i * 3] + g[0] * ao, lamp = out[i * 3 + 1] + g[1] * ao;
        bakes[i * 4] = Math.min(255, Math.round(Math.sqrt(sky / SKY) * 255)); bakes[i * 4 + 1] = Math.min(255, Math.round(Math.sqrt(lamp / LAMP) * 255)); bakes[i * 4 + 2] = Math.round(ao * 255);
        if (rooms[room]?.dark || g[0] < 0.006) bakes[i * 4 + 3] = room + 128; // 창이 없어 늘 불을 켜 두는 방
      }
    });
    return this;
  }

  // 화면 쪽으로 넘길 것
  give() {
    const given = [], take = (heap) => { const g = heap.give(); for (const k of ["position", "normal", "uv", "look", "mat", "bake", "index"]) given.push(g[k].buffer); return g; };
    const out = { solid: take(this.heap), glass: this.glass.used ? take(this.glass) : null, leaves: this.leaves.map(({ own, clear, ...l }) => ({ ...l, solid: take(own), glass: clear.used ? take(clear) : null })), rooms: this.rooms.map(({ sum, ...r }, i) => ({ ...r, dark: r.dark || (this.soft_?.[i]?.[0] ?? 1) < 0.006, light: this.soft_?.[i] || [0.2, 0.2] })), bars: this.bars, solids: this.solids, decks: this.decks, panes: this.panes, lamps: this.lamps, spots: this.spots, signs: this.signs, mirrors: this.mirrors, count: this.heap.count };
    return [out, given];
  }
}
