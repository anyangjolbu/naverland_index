// 3D 임장의 덩어리 만들기: 벡터 셈과, 면·판·네모기둥·둥근 관을 Pile에 쌓는 도구. 조경(tour-garden.js)과 문주(tour-mark.js)가 함께 쓴다.
// 자리 F = place(at)는 at = { x, y, h, u, n }에서 만든다. F.P(a, b, z)는 u로 a, n으로 b, 위로 z만큼 간 점이다.
import { MADE, near, paint } from "./tour-world.js?v=20261227bangbae2";

export const TAU = Math.PI * 2, RAD = Math.PI / 180, UP = [0, 0, 1];

// ── 벡터와 주사위 ───────────────────────────────────────────

export const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
export const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
export const mul = (p, s) => [p[0] * s, p[1] * s, p[2] * s];
export const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
export const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
export const size = (p) => Math.hypot(p[0], p[1], p[2]);
export const unit = (p) => { const l = size(p); return l > 1e-9 ? mul(p, 1 / l) : [0, 0, 0]; };
export const lerp = (a, b, t) => a + (b - a) * t;
export const mix3 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
export const sum = (...ps) => ps.reduce(add);
export const xy = (p) => [p[0], p[1]];

export function dice(seed = 1) {
  let s = ((Math.floor(seed * 9973) % 2147483647) + 2147483647) % 2147483647 || 13;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export const metal = (hex) => paint(hex, MADE.metal);
export const stone = (hex) => paint(hex, MADE.stone);
export const wood = (hex) => paint(hex, MADE.wood);
export const pane = (hex) => paint(hex, MADE.glass);
export const led = (hex, g = 1.35) => paint(hex, g);
export const tint = (look, f) => [Math.min(0.95, look[0] * f), Math.min(0.95, look[1] * f), Math.min(0.95, look[2] * f), look[3]];

export const empty = () => ({ walls: [], posts: [], decks: [], lights: [], trees: [], keep: [] });

// ── 면 쌓기 도구 ────────────────────────────────────────────

export const put = (pile, p, n, u, v, look, w2 = 1, w3 = 1) => pile.point(p[0], p[2], p[1], n[0], n[2], n[1], u, v, w2, w3, look);

export function place(at) {
  const U = [at.u[0], at.u[1], 0], N = [at.n[0], at.n[1], 0];
  return {
    U, N,
    P: (a, b = 0, z = 0) => [at.x + U[0] * a + N[0] * b, at.y + U[1] * a + N[1] * b, (at.h || 0) + z],
  };
}

export function newell(ring) {
  let n = [0, 0, 0];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]);
  });
  return n;
}

export function fan(pile, ring, n, look, flip, grain = false) {
  const e1 = unit(sub(ring[1], ring[0])), e2 = cross(n, e1);
  const ids = ring.map((p) => {
    const s = dot(sub(p, ring[0]), e1), t = dot(sub(p, ring[0]), e2);
    return put(pile, p, n, grain ? t : s, grain ? s : t, look);
  });
  for (let j = 1; j < ring.length - 1; j++) flip ? pile.face(ids[0], ids[j + 1], ids[j]) : pile.face(ids[0], ids[j], ids[j + 1]);
}

export function card(pile, ring, toward, look, back = null, grain = false) {
  let n = newell(ring);
  if (dot(n, toward) < 0) { ring = ring.slice().reverse(); n = mul(n, -1); }
  n = unit(n);
  fan(pile, ring, n, look, false, grain);
  if (back) fan(pile, ring, mul(n, -1), back, true, grain);
}

export function slab(pile, ring, to, look, ends = 3, grain = false, topLook = null) {
  let n = newell(ring);
  if (dot(n, to) < 0) { ring = ring.slice().reverse(); n = mul(n, -1); }
  n = unit(n);
  const deep = size(to);
  let along = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = size(sub(b, a));
    if (l < 1e-7) return;
    const m = unit(cross(sub(b, a), to)), q = (p, s, t) => put(pile, p, m, grain ? t : s, grain ? s : t, look);
    pile.quad(q(a, along, 0), q(b, along + l, 0), q(add(b, to), along + l, deep), q(add(a, to), along, deep));
    along += l;
  });
  if (ends & 1) fan(pile, ring, mul(n, -1), look, true, grain);
  if (ends & 2) fan(pile, ring.map((p) => add(p, to)), n, topLook || look, false, grain);
}

export function rect(c, A, B, w, d, r = 0, k = 1) {
  const corners = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  if (r <= 0) return corners.map(([s, t]) => add(c, add(mul(A, (s * w) / 2), mul(B, (t * d) / 2))));
  const out = [];
  corners.forEach(([s, t], i) => {
    for (let j = 0; j <= k; j++) {
      const g = ((i - 1) * 90 + (90 * j) / k) * RAD;
      out.push(add(c, add(mul(A, s * (w / 2 - r) + Math.cos(g) * r), mul(B, t * (d / 2 - r) + Math.sin(g) * r))));
    }
  });
  return out;
}

export const block = (pile, F, a, b, z, la, lb, tall, look, r = 0, k = 1, ends = 3, grain = false, topLook = null) =>
  slab(pile, rect(F.P(a, b, z), F.U, F.N, la, lb, r, k), [0, 0, tall], look, ends, grain, topLook);

export function tube(pile, pts, r, look, sides = 8, { ends = 3, closed = false } = {}) {
  if (closed) pts = [...pts, pts[0]];
  const m = pts.length, rs = Array.isArray(r) ? (closed ? [...r, r[0]] : r) : pts.map(() => r);
  const many = Array.isArray(look[0]);
  const lookOf = (k) => (many ? look[Math.min(k, look.length - 1)] : look);
  const dirs = [];
  for (let k = 0; k < m - 1; k++) dirs.push(unit(sub(pts[k + 1], pts[k])));
  const T = pts.map((_, k) => {
    const a = k > 0 ? dirs[k - 1] : closed ? dirs[m - 2] : null;
    const b = k < m - 1 ? dirs[k] : closed ? dirs[0] : null;
    return unit(a && b ? add(a, b) : a || b || UP);
  });
  let e1 = unit(cross(Math.abs(T[0][2]) > 0.9 ? [1, 0, 0] : UP, T[0]));
  const E1 = [], E2 = [];
  for (const t of T) { e1 = unit(sub(e1, mul(t, dot(e1, t)))); E1.push(e1); E2.push(cross(t, e1)); }
  const rings = pts.map((c, k) => Array.from({ length: sides + 1 }, (_, j) => {
    const a = (j / sides) * TAU, out = add(mul(E1[k], Math.cos(a)), mul(E2[k], Math.sin(a)));
    return [add(c, mul(out, rs[k])), out];
  }));
  let v = 0;
  for (let k = 0; k < m - 1; k++) {
    const l = size(sub(pts[k + 1], pts[k])), tone = lookOf(k), A = [], B = [];
    for (let j = 0; j <= sides; j++) {
      const [pa, oa] = rings[k][j], [pb, ob] = rings[k + 1][j], u = (j / sides) * TAU * Math.max(rs[k], 0.01);
      A.push(put(pile, pa, oa, u, v, tone));
      B.push(put(pile, pb, ob, u, v + l, tone));
    }
    for (let j = 0; j < sides; j++) pile.quad(A[j], A[j + 1], B[j + 1], B[j]);
    v += l;
  }
  const cap = (k, n, flip, tone) => {
    const ids = rings[k].slice(0, sides).map(([q]) => put(pile, q, n, 0, 0, tone));
    for (let j = 1; j < sides - 1; j++) flip ? pile.face(ids[0], ids[j + 1], ids[j]) : pile.face(ids[0], ids[j], ids[j + 1]);
  };
  if (!closed) {
    if (ends & 1 && rs[0] > 0.004) cap(0, mul(T[0], -1), true, lookOf(0));
    if (ends & 2 && rs[m - 1] > 0.004) cap(m - 1, T[m - 1], false, lookOf(m - 2));
  }
}

export function wallBox(walls, F, a, b, la, lb) {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => xy(F.P(a + (s * la) / 2, b + (t * lb) / 2)));
  for (let i = 0; i < 4; i++) walls.push([c[i], c[(i + 1) % 4]]);
}

export function keepBox(F, a, b, la, lb) {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => xy(F.P(a + (s * la) / 2, b + (t * lb) / 2)));
}

export function board(kit, p, n, tall, text, { paper = null, ink = "#ECECE8", most = 6, glow = 1.0 } = {}) {
  kit.boards.push({ text, x: p[0], y: p[1], h: p[2], nx: n[0], ny: n[1], tall, paper, ink, most, glow });
}

// ── 길을 따라 밀어내기, 고리를 두르기 ──────────────────────

// 2D 단면을 3D 경로의 틀(frames: { p, X, Y, T })을 따라 밀어낸 덩어리
export function sweep(pile, frames, prof, look, { caps = 3, open = false } = {}) {
  const m = frames.length, fn = typeof prof === "function" ? prof : () => prof, rings = [];
  for (let k = 0; k < m; k++) {
    const { p, X, Y } = frames[k], sh = fn(k, k / Math.max(1, m - 1));
    rings.push(sh.map(([sx, sy]) => sum(p, mul(X, sx), mul(Y, sy))));
  }
  const n = rings[0].length, count = open ? n - 1 : n;
  let flip = false;
  if (!open && m > 1) {
    const dir = sub(frames[1].p, frames[0].p);
    if (dot(newell(rings[0]), dir) < 0) flip = true;
  }
  let v = 0;
  for (let k = 0; k < m - 1; k++) {
    const seg = size(sub(frames[k + 1].p, frames[k].p)), A = rings[k], B = rings[k + 1];
    let u = 0;
    for (let j = 0; j < count; j++) {
      const j2 = (j + 1) % n, a0 = A[j], a1 = A[j2], b1 = B[j2], b0 = B[j];
      const e1 = sub(a1, a0), e2 = sub(b0, a0), w = size(e1);
      const raw = flip ? cross(e2, e1) : cross(e1, e2), nm = unit(raw);
      if (size(raw) > 1e-8) {
        const q = (p, s, t) => put(pile, p, nm, s, t, look);
        flip ? pile.quad(q(a0, u, v), q(b0, u, v + seg), q(b1, u + w, v + seg), q(a1, u + w, v)) : pile.quad(q(a0, u, v), q(a1, u + w, v), q(b1, u + w, v + seg), q(b0, u, v + seg));
      }
      u += w;
    }
    v += seg;
  }
  if (!open && (caps & 1)) { const r = flip ? rings[0].slice().reverse() : rings[0]; fan(pile, r, unit(mul(newell(r), -1)), look, true); }
  if (!open && (caps & 2)) { const r = flip ? rings[m - 1].slice().reverse() : rings[m - 1]; fan(pile, r, unit(newell(r)), look, false); }
}

// 평면 곡선 pts(3D)와 고정 축 side로 sweep 틀을 만든다.
// 왼쪽→오른쪽(+N) 아치에서 side = U일 때 X = cross(T, S)가 위쪽/바깥쪽(+UP)을 향한다
export function planeFrames(pts, side) {
  const m = pts.length, S = unit(side), out = [];
  for (let k = 0; k < m; k++) {
    const prev = k > 0 ? unit(sub(pts[k], pts[k - 1])) : null, next = k < m - 1 ? unit(sub(pts[k + 1], pts[k])) : null;
    const T = unit(prev && next ? add(prev, next) : prev || next), X = unit(cross(T, S));
    out.push({ p: pts[k], X, Y: S, T });
  }
  return out;
}

export function chamferRect(w, d, c = 0.06) {
  const hw = w / 2, hd = d / 2, r = Math.min(c, hw * 0.45, hd * 0.45);
  return [[-hw + r, -hd], [hw - r, -hd], [hw, -hd + r], [hw, hd - r], [hw - r, hd], [-hw + r, hd], [-hw, hd - r], [-hw, -hd + r]];
}

export function offsetRing(ring, off) {
  const n = ring.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = ring[(i - 1 + n) % n], b = ring[i], c = ring[(i + 1) % n];
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const n1 = [(b[1] - a[1]) / l1, (a[0] - b[0]) / l1], n2 = [(c[1] - b[1]) / l2, (b[0] - c[0]) / l2];
    const bx = n1[0] + n2[0], by = n1[1] + n2[1], bl = Math.hypot(bx, by) || 1;
    const mx = bx / bl, my = by / bl, k = Math.min(2.0, 1 / Math.max(0.5, mx * n1[0] + my * n1[1]));
    out.push([b[0] + mx * off * k, b[1] + my * off * k]);
  }
  return out;
}

export function ringBand(pile, ring, z0, z1, look) {
  const n = ring.length;
  for (let i = 0; i < n; i++) pile.wall(ring[i], ring[(i + 1) % n], z0, z1, look);
}

export function ringStrip(pile, inner, outer, z, look, down = false) {
  const n = inner.length, nm = down ? [0, 0, -1] : UP, x0 = near(inner[0][0]), y0 = near(inner[0][1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const q = [inner[i], outer[i], outer[j], inner[j]].map(([x, y]) => put(pile, [x, y, z], nm, x - x0, y - y0, look));
    down ? pile.quad(q[0], q[3], q[2], q[1]) : pile.quad(q[0], q[1], q[2], q[3]);
  }
}
