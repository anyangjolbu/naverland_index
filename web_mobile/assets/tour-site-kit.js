// 큰 건물의 모양을 적을 때 함께 쓰는 꼴: 지도 윤곽을 건물의 자리로 옮기기, 파인 곳이 있는 벽, 꼭대기, 차양, 헬기장.
import { area, circle, rect } from "./tour-mason.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const vary = (p, q) => q.map((v, i) => v - p[i]), crossed = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d], even = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export const out = (p, q, d) => { const l = long(p, q) || 1e-6; return [((q[1] - p[1]) / l) * d, ((p[0] - q[0]) / l) * d]; }; // 벽 p-q의 바깥으로 d
export const shift = (p, [a, b]) => [p[0] + a, p[1] + b];
export const STEEL = paint("#8E979C", MADE.metal), WHITE = paint("#DEE1E0", MADE.metal), DARK = paint("#23262A", MADE.metal), BLACK = paint("#17191B", 0.5);

// 0_0에서 잰 자리들을 지금 건물의 자리 [a, b]로
export const plot = (m, pts) => pts.map(([x, y]) => { const dx = x - m.ox - m.x, dy = y - m.oy - m.y; return [dx * m.ux + dy * m.uy, dy * m.ux - dx * m.uy]; });

// 고리를 안으로 d만큼 줄인다(음수면 넓힌다)
export function inset(ring, d) {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], [ax, ay] = out(a, p, -d), [bx, by] = out(p, b, -d), k = 1 + (ax * bx + ay * by) / (d * d || 1);
    return Math.abs(k) < 0.15 ? shift(p, [ax, ay]) : [p[0] + (ax + bx) / k, p[1] + (ay + by) / k];
  });
}

// 구멍이 있는 벽 a-b. holes: [[처음, 끝, 아래, 위], ...](벽을 따라 잰 m와 높이). 창의 줄은 끊기지 않고 이어진다
export function facade(m, a, b, low, high, skin, holes = [], more = {}) {
  const l = long(a, b), list = holes.map(([s, t, h, k]) => [Math.max(0, s), Math.min(l, t), Math.max(low, h), Math.min(high, k)]).filter(([s, t, h, k]) => t - s > 0.01 && k - h > 0.01);
  if (!list.length) { m.wall(a, b, low, high, skin, more); return; }
  const [u, v, n, rows] = m.grid(skin, l, high - low, more), levels = [...new Set([low, high, ...list.flatMap(([, , h, k]) => [h, k])])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < levels.length; i++) {
    const [h, k] = [levels[i], levels[i + 1]], cut = list.filter(([, , p, q]) => p < k - 0.005 && q > h + 0.005).sort((p, q) => p[0] - q[0]);
    let from = 0;
    const lay = (to) => { if (to - from > 0.02) m.wall(mix(a, b, from / l), mix(a, b, to / l), h, k, skin, { ...more, n, m: rows, u: -(u + from), v: -(v + h - low) }); };
    for (const [s, t] of cut) { if (s > from) lay(s); from = Math.max(from, t); }
    lay(l);
  }
}

// 덩어리 하나: 벽과 지붕, 그리고 벽을 파낸 곳
//   corners [[모서리 번호, 앞 벽을 따라 m, 뒷 벽을 따라 m, 아래, 위], ...] 모서리를 도려낸다
//   holes { 벽 번호: [[처음, 끝, 아래, 위, 깊이], ...] } 벽 한가운데를 판다
//   inside 파인 안쪽의 겉감, side(i) 벽마다 다른 겉감이나 설정, roof가 null이면 지붕 없이
export function mass(m, ring, low, high, skin, { corners = [], holes = {}, inside = DARK, roof = "roof", lip = 1.1, side = () => null, under = null, floor = inside, ...more } = {}) {
  const n = ring.length, cuts = ring.map((_, i) => (holes[i] || []).map((h) => h.slice(0, 4)));
  if (m.lod < 2) for (const [i, before, after, h, k] of corners) { const p = (i + n - 1) % n, l = long(ring[p], ring[i]); cuts[p].push([l - before, l, h, k]); cuts[i].push([0, after, h, k]); }
  ring.forEach((a, i) => { const own = side(i) || {}; facade(m, a, ring[(i + 1) % n], low, high, own.skin || skin, m.lod < 2 ? cuts[i] : [], { ...more, ...own }); });
  if (m.lod < 2) {
    for (const [i, before, after, h, k] of corners) {
      const p = ring[i], a = mix(p, ring[(i + n - 1) % n], before / long(p, ring[(i + n - 1) % n])), b = mix(p, ring[(i + 1) % n], after / long(p, ring[(i + 1) % n])), c = [a[0] + b[0] - p[0], a[1] + b[1] - p[1]], bed = area([a, p, b, c]) > 0 ? [a, p, b, c] : [c, b, p, a];
      m.wall(a, c, h, k, inside); m.wall(c, b, h, k, inside);
      if (h > low + 0.01) m.cap(bed, h, floor);
      if (k < high - 0.01) m.cap(bed, k, inside, { down: true, dim: 0.35 });
    }
    for (const [i, list] of Object.entries(holes)) for (const [s, t, h, k, deep = 3, back = inside] of list) {
      const a = ring[i], b = ring[(+i + 1) % n], l = long(a, b), p = mix(a, b, s / l), q = mix(a, b, t / l), d = out(a, b, -deep), r = shift(p, d), e = shift(q, d);
      m.wall(r, e, h, k, back); m.wall(p, r, h, k, inside); m.wall(e, q, h, k, inside);
      if (h > low + 0.01) m.cap([p, q, e, r], h, floor);
      m.cap([p, q, e, r], k, inside, { down: true, dim: 0.35 });
    }
  }
  if (under) m.cap(ring, low, under, { down: true, dim: 0.35 });
  if (!roof) return ring;
  if (m.lod > 1 || lip < 0.05) m.cap(ring, high, roof);
  else { m.cap(ring, high - lip, roof); ring.forEach((a, i) => m.wall(ring[(i + 1) % n], a, high - lip, high, typeof skin === "string" ? "roof" : skin, { blank: true })); }
  return ring;
}

// 옥상의 기계실과 냉각탑. boxes: [[a, b, 폭, 깊이, 높이, 겉감], ...]
export const plant = (m, h, boxes) => { if (m.lod < 2) for (const [a, b, wide, deep, tall, skin = "louver"] of boxes) m.box(a, b, wide, deep, h, h + tall, skin, { roof: "roof" }); };

// 헬기장: 옥상보다 조금 높은 판에 동그라미와 H
export function helipad(m, a, b, h, r = 8, skin = "roofGreen") {
  if (m.lod) return;
  const mark = paint("#E8E6DA", MADE.stone), put = (a0, b0, a1, b1) => m.cap(rect(a + a0, b + b0, a + a1, b + b1), h + 0.08, mark);
  m.box(a, b, r * 2.3, r * 2.3, h - 0.5, h, skin);
  m.cap(circle(a, b, r, 28), h + 0.05, mark); m.cap(circle(a, b, r - 0.6, 28), h + 0.07, skin);
  put(-r * 0.38, -r * 0.5, -r * 0.2, r * 0.5); put(r * 0.2, -r * 0.5, r * 0.38, r * 0.5); put(-r * 0.2, -r * 0.09, r * 0.2, r * 0.09);
}

// 벽 p-q에서 내민 차양. 두께 thick, 기둥은 posts개
export function awning(m, p, q, deep, h, { thick = 0.5, skin = STEEL, under = WHITE, posts = 0, from = 0, to = 1, r = 0.18, light = null } = {}) {
  const a = mix(p, q, from), b = mix(p, q, to), d = out(p, q, deep), c = shift(b, d), e = shift(a, d), ring = [a, e, c, b];
  const flat = area(ring) > 0 ? ring : [...ring].reverse();
  m.prism(flat, h, h + thick, skin, skin, { under });
  if (posts && m.lod < 2) for (let i = 0; i < posts; i++) { const s = mix(e, c, posts > 1 ? 0.04 + (0.92 * i) / (posts - 1) : 0.5), t = shift(s, out(p, q, -0.5)); m.column(t[0], t[1], r, 0, h, skin); }
  if (light && !m.lod) for (let i = 0; i < 5; i++) { const s = mix(mix(a, b, (i + 0.5) / 5), mix(e, c, (i + 0.5) / 5), 0.55); m.pool(s[0], s[1], 7, light); }
}

// 로비: 유리벽과 문. 벽 p-q 앞으로 조금 나온다
export function lobby(m, p, q, tall, { skin = "hallGlass", door = 0.5, wide = 6 } = {}) {
  const l = long(p, q), a = mix(p, q, door - wide / 2 / l), b = mix(p, q, door + wide / 2 / l), d = out(p, q, 0.06);
  m.wall(p, q, 0, tall, skin);
  if (m.lod) return;
  m.wall(shift(a, d), shift(b, d), 0, 2.9, "door", { v: 0 });
}

// 모서리를 세로로 긋는 야간의 빛
export const edges = (m, ring, low, high, hue = "white", more = {}) => { for (const p of ring) m.line([...p, low], [...p, high], hue, more); };

// 서 있는 판: 벽 p-q에 그린 모양 [[벽을 따라 m, 높이], ...](바깥에서 볼 때 시계 반대 방향)을 안쪽으로 thick만큼 두껍게
export function slab(m, p, q, shape, thick, skin, edge = skin) {
  const l = long(p, q), d = out(p, q, -thick), at = ([s, h], back) => [...(back ? shift(mix(p, q, s / l), d) : mix(p, q, s / l)), h];
  m.plate(shape.map((x) => at(x, false)), skin); m.plate(shape.map((x) => at(x, true)).reverse(), skin);
  if (m.lod < 2) shape.forEach((x, i) => { const y = shape[(i + 1) % shape.length]; m.plate([at(x, false), at(x, true), at(y, true), at(y, false)], edge); });
}

// 층층이 다른 겉감을 두른 벽: bands [[아래, 위, 겉감, 설정], ...]
export const layers = (m, a, b, bands) => { for (const [low, high, skin, more] of bands) m.wall(a, b, low, high, skin, more); };

// 휘어진 넓은 면(지붕, 그물 천장, 배흘림 탑). rows[i][j] = [a, b, 높이]: 바깥에서 볼 때 j는 오른쪽, i는 위쪽. 이음매는 j를 따라 되풀이된다(turn이면 i를 따라)
//   units 자리마다 정해 둔 u(m)의 묶음이나 (i, j)에서 구하는 함수. 위로 갈수록 좁아지는 벽에서 창의 줄이 함께 모인다. windows 겉감의 창을 넣는다. whole 무늬가 면 전체의 크기를 알아야 하는 겉감. closed 첫 줄과 끝 줄이 만나는 고리
export function sheet(m, rows, skin, { dim = 0, both = false, turn = false, units = null, windows = false, closed = false, whole = false } = {}) {
  const pile = m.pileOf(skin), look = m.lookOf(skin, dim), R = rows.length, C = rows[0].length, far = (p, q) => Math.hypot(...vary(p, q)), v = rows.map(() => new Float64Array(C));
  const wide = Array.isArray(units) ? units[C - 1] : rows[0].reduce((s, p, j) => (j ? s + far(rows[0][j - 1], p) : 0), 0), mid = C >> 1, tall = rows.reduce((s, r, i) => (i ? s + far(rows[i - 1][mid], r[mid]) : 0), 0), [u0, v0, n, rowsIn] = windows ? m.grid(skin, wide, tall) : [0, 0, whole ? wide : 0, whole ? tall : 0];
  const ids = rows.map((row, i) => { let u = 0; return row.map((p, j) => {
    if (typeof units === "function") u = units(i, j); else if (j) u = units ? units[j] : u + far(row[j - 1], p);
    if (i) v[i][j] = v[i - 1][j] + far(rows[i - 1][j], p);
    const left = j ? row[j - 1] : closed ? row[C - 2] : row[0], right = j < C - 1 ? row[j + 1] : closed ? row[1] : row[C - 1], k = even(crossed(vary(left, right), vary(rows[Math.max(0, i - 1)][j], rows[Math.min(R - 1, i + 1)][j])));
    return m.point(pile, p, k, turn ? v[i][j] : u + u0, turn ? u : v[i][j] + v0, n, rowsIn, look);
  }); });
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) pile.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]);
  if (both) sheet(m, rows.map((r) => [...r].reverse()), skin, { dim: dim || 0.3, turn });
}

// 가장자리에서 안으로 휘어 드는 둥근 지붕이나 벽: path [[a, b, 바깥쪽 a, 바깥쪽 b], ...]의 점마다 section [[안으로 m, 높이], ...]을 세운다
export const roll = (path, section) => section.map(([d, h]) => path.map(([a, b, x, y]) => [a - x * d, b - y * d, typeof h === "function" ? h(a, b) : h]));
// 모서리가 둥근 네모의 둘레와 바깥쪽 방향. open이면 a0쪽 벽을 비워 둔다
export function rounded(a0, b0, a1, b1, r, n = 6, open = false) {
  const turn = (a, b, from) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + (90 * i) / n) * Math.PI) / 180; return [a + Math.cos(t) * r, b + Math.sin(t) * r, Math.cos(t), Math.sin(t)]; });
  if (open) return [[a0, b0, 0, -1], [(a0 + a1 - r) / 2, b0, 0, -1], ...turn(a1 - r, b0 + r, -90), ...turn(a1 - r, b1 - r, 0), [(a0 + a1 - r) / 2, b1, 0, 1], [a0, b1, 0, 1]];
  const all = [...turn(a1 - r, b0 + r, -90), ...turn(a1 - r, b1 - r, 0), ...turn(a0 + r, b1 - r, 90), ...turn(a0 + r, b0 + r, 180)];
  return [...all, all[0]];
}
