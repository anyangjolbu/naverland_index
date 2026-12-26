// 3D 임장의 거리 시설: 가로등, 신호등, 버스 승차대, 울타리, 지하철 출입구, 공중전화, 도로명판 같은 것.
// 함수마다 kit = { solid, glass, boards }에 모양을 보탠다. solid와 glass는 tour-world.js의 Pile이고, boards는 글자판 목록이다.
// at = { x, y, h, u, n }: 동쪽 x, 북쪽 y, 바닥 높이 h(m), u는 길을 따라가는 방향, n은 찻길 쪽. 점은 [동, 북, 높이]로 적는다.
import { tier } from "./tour-tier.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const TAU = Math.PI * 2, RAD = Math.PI / 180, UP = [0, 0, 1];

// ── 벡터 ────────────────────────────────────────────────────

const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const mul = (p, s) => [p[0] * s, p[1] * s, p[2] * s];
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const size = (p) => Math.hypot(p[0], p[1], p[2]);
const unit = (p) => { const l = size(p); return l > 1e-9 ? mul(p, 1 / l) : [0, 0, 0]; };
const lerp = (a, b, t) => a + (b - a) * t;
const sum = (...ps) => ps.reduce(add);

const steel = (hex) => paint(hex, MADE.metal);
const stone = (hex) => paint(hex, MADE.stone);
const wood = (hex) => paint(hex, MADE.wood);
const shade = (look, f) => [look[0] * f, look[1] * f, look[2] * f, look[3]];

// ── 면을 쌓는 도구 ──────────────────────────────────────────

const put = (pile, p, n, u, v, look) => pile.point(p[0], p[2], p[1], n[0], n[2], n[1], u, v, 1, 1, look);
const dim = (pile, from) => pile.mark(from, -2); // 해가 덜 드는 안쪽

// at 둘레의 자리: a는 u 쪽, b는 n 쪽, z는 위로(m)
function place(at) {
  const U = [at.u[0], at.u[1], 0], N = [at.n[0], at.n[1], 0];
  return { U, N, L: [-U[1], U[0], 0], P: (a, b = 0, z = 0) => [at.x + U[0] * a + N[0] * b, at.y + U[1] * a + N[1] * b, at.h + z] };
}
const xy = (p) => [p[0], p[1]];

function newell(ring) {
  let n = [0, 0, 0];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; n = add(n, [(a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1])]); });
  return n;
}

function fan(pile, ring, n, look, flip) {
  const e1 = unit(sub(ring[1], ring[0])), e2 = cross(n, e1), ids = ring.map((p) => put(pile, p, n, dot(sub(p, ring[0]), e1), dot(sub(p, ring[0]), e2), look));
  for (let j = 1; j < ring.length - 1; j++) flip ? pile.face(ids[0], ids[j + 1], ids[j]) : pile.face(ids[0], ids[j], ids[j + 1]);
}

// 볼록한 판 한 장. toward 쪽을 보고, back이 있으면 뒷면도 만든다
function card(pile, ring, toward, look, back = null) {
  let n = newell(ring);
  if (dot(n, toward) < 0) { ring = ring.slice().reverse(); n = mul(n, -1); }
  n = unit(n);
  fan(pile, ring, n, look, false);
  if (back) fan(pile, ring, mul(n, -1), back, true);
}

// 볼록한 고리 ring을 to만큼 밀어낸 덩이. ends: 1 밑면, 2 윗면(밀어낸 쪽). grain이면 나뭇결이 to를 따라간다
function slab(pile, ring, to, look, ends = 3, grain = false) {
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
  if (ends & 1) fan(pile, ring, mul(n, -1), look, true);
  if (ends & 2) fan(pile, ring.map((p) => add(p, to)), n, look, false);
}

// 가운데 c, 두 축 A, B 위의 네모. 모서리를 반지름 r로 k번 꺾어 둥글린다
function rect(c, A, B, w, d, r = 0, k = 1) {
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

// 2차원 꼴 [[가로, 세로], …]을 c에서 축 A, B로 편다
const lay = (c, A, B, shape) => shape.map(([s, t]) => add(c, add(mul(A, s), mul(B, t))));

// 땅에 선 덩이: 가운데 (a, b), 높이 z부터 tall만큼. la는 u 쪽 길이, lb는 n 쪽 길이
const block = (pile, F, a, b, z, la, lb, tall, look, r = 0, k = 1, ends = 2) => slab(pile, rect(F.P(a, b, z), F.U, F.N, la, lb, r, k), [0, 0, tall], look, ends);

// 둥근 관: pts [[x, y, h], …]를 따라 반지름 r(수 또는 점마다), look은 하나 또는 토막마다. sides는 둘레의 모 수.
// ends: 1 시작 마개, 2 끝 마개. tilt: 점마다 고리를 기울이는 양(m), 비스듬한 띠가 된다. arc: [처음, 끝] 각도만 감는 껍질
function tube(pile, pts, r, look, sides = 8, { ends = 3, tilt = null, arc = null, inside = false, closed = false, top = null } = {}) {
  if (closed) pts = [...pts, pts[0]];
  const m = pts.length, rs = Array.isArray(r) ? (closed ? [...r, r[0]] : r) : pts.map(() => r), many = Array.isArray(look[0]);
  const lookOf = (k) => (many ? look[Math.min(k, look.length - 1)] : look);
  const dirs = [], lens = [];
  for (let k = 0; k < m - 1; k++) { const d = sub(pts[k + 1], pts[k]), l = size(d); lens.push(l); dirs.push(l > 1e-6 ? mul(d, 1 / l) : null); }
  for (let k = 1; k < dirs.length; k++) if (!dirs[k]) dirs[k] = dirs[k - 1];
  for (let k = dirs.length - 2; k >= 0; k--) if (!dirs[k]) dirs[k] = dirs[k + 1];
  if (!dirs[0]) return;
  const before = (k) => (k > 0 ? dirs[k - 1] : closed ? dirs[m - 2] : null), after = (k) => (k < m - 1 ? dirs[k] : closed ? dirs[0] : null);
  const T = pts.map((_, k) => { const a = before(k) || after(k), b = after(k) || before(k), t = add(a, b); return size(t) > 1e-6 ? unit(t) : b; });
  const E1 = [], E2 = [];
  let e1 = unit(cross(Math.abs(T[0][2]) > 0.9 ? [1, 0, 0] : UP, T[0]));
  for (const t of T) { e1 = unit(sub(e1, mul(t, dot(e1, t)))); E1.push(e1); E2.push(cross(t, e1)); }
  const turn = (j) => (arc ? arc[0] + ((arc[1] - arc[0]) * j) / sides : (j / sides) * TAU);
  const rings = pts.map((c, k) => {
    const a = before(k), b = after(k), bend = a && b && dot(a, b) < 0.9999 ? unit(sub(b, a)) : null, stretch = bend ? 1 / Math.max(0.3, dot(T[k], a)) - 1 : 0;
    return Array.from({ length: sides + 1 }, (_, j) => {
      const cs = Math.cos(turn(j)), out = add(mul(E1[k], cs), mul(E2[k], Math.sin(turn(j))));
      let q = mul(out, rs[k]);
      if (bend) q = add(q, mul(bend, dot(q, bend) * stretch)); // 꺾이는 곳은 비스듬히 잘라 굵기를 지킨다
      if (tilt) q = add(q, mul(T[k], tilt[k] * cs));
      return [add(c, q), out];
    });
  });
  let v = 0;
  for (let k = 0; k < m - 1; k++) {
    const l = lens[k], d = dirs[k], slope = l > 1e-6 ? (rs[k + 1] - rs[k]) / l : 0, flat = l <= 1e-6, side = rs[k] > rs[k + 1] ? 1 : -1, tone = lookOf(k), A = [], B = [];
    const normal = (out) => { const q = flat ? mul(T[k], side) : unit(sub(out, mul(d, slope))); return inside ? mul(q, -1) : q; };
    for (let j = 0; j <= sides; j++) {
      const [pa, oa] = rings[k][j], [pb, ob] = rings[k + 1][j], u = turn(j) * Math.max(rs[k], 0.01);
      A.push(put(pile, pa, normal(oa), u, v, tone));
      B.push(put(pile, pb, normal(ob), u, v + l, tone));
    }
    for (let j = 0; j < sides; j++) {
      let q = [A[j], A[j + 1], B[j + 1], B[j]];
      if (rs[k] < 1e-4) q = [q[0], q[2], q[3]];
      else if (rs[k + 1] < 1e-4) q = [q[0], q[1], q[2]];
      if (inside) q.reverse();
      q.length === 3 ? pile.face(...q) : pile.quad(...q);
    }
    v += l;
  }
  const cap = (k, n, flip, tone) => {
    const ids = rings[k].slice(0, sides).map(([q]) => put(pile, q, n, 0, 0, tone));
    for (let j = 1; j < sides - 1; j++) flip ? pile.face(ids[0], ids[j + 1], ids[j]) : pile.face(ids[0], ids[j], ids[j + 1]);
  };
  if (!arc && !closed) {
    if (ends & 1 && rs[0] > 0.004) cap(0, mul(T[0], -1), true, lookOf(0));
    if (ends & 2 && rs[m - 1] > 0.004) cap(m - 1, T[m - 1], false, top || lookOf(m - 2));
  }
}

// 곧게 선 둥근 것: prof [[반지름, 높이], …]
const lathe = (pile, F, a, b, prof, look, sides = 8, o = {}) => tube(pile, prof.map(([, z]) => F.P(a, b, z)), prof.map(([r]) => r), look, sides, { ends: 2, ...o });

// 곧게 선 관에서 dir 쪽의 각도(arc에 쓴다)
const facing = (dir) => Math.atan2(dir[0], -dir[1]);

// 받침판과 네 귀의 볼트
function footing(pile, F, w, look = steel("#4E5256"), nut = steel("#767A7E")) {
  block(pile, F, 0, 0, 0, w, w, 0.032, look, w * 0.12, 1, 2);
  for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) block(pile, F, s * (w / 2 - 0.07), t * (w / 2 - 0.07), 0.032, 0.044, 0.044, 0.034, nut, 0, 1, 2);
}

// 신호등 렌즈 위의 챙: 겉과 안 두 겹
function visor(pile, c, d, r, deep, look, inner) {
  const end = add(c, mul(d, deep)), arc = [-28 * RAD, 208 * RAD];
  tube(pile, [c, end], r, look, 5, { arc });
  tube(pile, [c, end], r - 0.008, inner, 5, { arc, inside: true });
}

// 선을 따라 step(m)보다 촘촘히 고른 점. 꼭짓점을 모두 지나고 점마다 그 자리의 방향 u를 붙인다
function along(pts, step) {
  const out = [];
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) return;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.ceil(l / step - 0.01));
    for (let k = out.length ? 1 : 0; k <= n; k++) out.push({ x: a[0] + (u[0] * l * k) / n, y: a[1] + (u[1] * l * k) / n, u });
  });
  return out;
}

// 거의 곧게 이어지는 가운데 점을 뺀다
const trim = (pts) => pts.filter((p, i) => i === 0 || i === pts.length - 1 || dot(unit(sub(p, pts[i - 1])), unit(sub(pts[i + 1], p))) < 0.99998);

const board = (kit, p, n, tall, text, o = {}) => kit.boards.push({ text, x: p[0], y: p[1], h: p[2], nx: n[0], ny: n[1], tall, ...o });

// 한글을 로마자로(국어의 로마자 표기법을 줄여서). 도로명판과 출입구 간판의 둘째 말에 쓴다
const HEAD = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const MID = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const TAIL = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];
function roman(text) {
  const end = /(대로|로|길)$/.exec(text), stem = end && text.length > end[1].length ? text.slice(0, -end[1].length) : text;
  const say = (s) => [...s].map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c < 0 || c > 11171 ? ch : HEAD[Math.floor(c / 588)] + MID[Math.floor((c % 588) / 28)] + TAIL[c % 28];
  }).join("");
  const word = say(stem);
  return word.charAt(0).toUpperCase() + word.slice(1) + (stem !== text ? `-${say(end[1])}` : "");
}

// ── 빛: 가로등과 보행등 ─────────────────────────────────────

export function roadLamp(kit, at, { tall = 10, arm = 2.6, banner = false } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, body = steel("#494E54"), foot = steel("#3C4045"), dirt = steel("#43474B"), head = steel("#545960");
  footing(p, F, 0.44);
  // 기둥은 위로 갈수록 가늘고, 꼭대기에서 부드럽게 휘어 찻길 위로 5도 들린 팔이 된다
  const R = 0.85, e = 85 * RAD, be = R * (1 - Math.cos(e)), ls = Math.max(0.2, (arm - 0.3 - be) / Math.sin(e)), z0 = tall + 0.01 - R * Math.sin(e) - ls * Math.cos(e);
  const pts = [F.P(0, 0, 0.03), F.P(0, 0, 0.28), F.P(0, 0, 1.1), F.P(0, 0, z0)], rs = [0.145, 0.106, 0.101, 0.062];
  for (let i = 1; i <= 4; i++) { const t = (e * i) / 4; pts.push(F.P(0, R * (1 - Math.cos(t)), z0 + R * Math.sin(t))); rs.push(lerp(0.062, 0.046, i / 4)); }
  pts.push(F.P(0, be + ls * Math.sin(e), z0 + R * Math.sin(e) + ls * Math.cos(e)));
  rs.push(0.042);
  tube(p, pts, rs, [foot, dirt, body], 8, { ends: 0 });
  // 밑동의 점검구: 테두리와 문짝
  const back = facing(mul(N, -1));
  tube(p, [F.P(0, 0, 0.42), F.P(0, 0, 0.94)], 0.108, steel("#32363A"), 3, { arc: [back - 0.55, back + 0.55] });
  tube(p, [F.P(0, 0, 0.45), F.P(0, 0, 0.91)], 0.113, steel("#4B5056"), 3, { arc: [back - 0.46, back + 0.46] });
  // 납작한 LED 등기구: 팔 끝에서 앞으로 넓어지는 납작한 판
  const end = pts[pts.length - 1], A = unit(add(mul(N, Math.sin(e)), [0, 0, Math.cos(e)])), lid = unit(cross(U, A))[2] > 0 ? unit(cross(U, A)) : unit(cross(A, U));
  const shape = [[-0.08, 0.058], [0.18, 0.135], [0.54, 0.155], [0.68, 0.075], [0.68, -0.075], [0.54, -0.155], [0.18, -0.135], [-0.08, -0.058]];
  const low = sub(end, mul(lid, 0.032));
  slab(p, lay(low, A, U, shape), mul(lid, 0.062), head, 3);
  card(p, lay(sub(add(low, mul(A, 0.36)), mul(lid, 0.003)), A, U, shape.slice(1, 7).map(([s, t]) => [(s - 0.36) * 0.85, t * 0.76])), mul(lid, -1), paint("#F5ECDC", 1.45));
  // 관리번호판 (파란 띠 + 또렷한 흰 바탕 10-19)
  const tag = F.P(0, 0.104, 2.35);
  card(p, rect(tag, U, UP, 0.115, 0.185), N, paint("#204B96"));
  board(kit, add(tag, [N[0] * 0.004, N[1] * 0.004, -0.04]), N, 0.072, "10-19", { paper: "#ECEFF1", ink: "#1B3F7D", most: 0.108 });
  if (banner) { // 보도 쪽으로 내건 깃발
    for (const z of [3.2, 4.85]) tube(p, [F.P(0, -0.085, z), F.P(0, -0.74, z)], 0.016, body, 4, { ends: 0 });
    const c = F.P(0, -0.42, 4.02);
    card(p, rect(c, N, UP, 0.56, 1.58), U, paint("#2A6886"), paint("#2A6886"));
    for (const s of [1, -1]) {
      const q = add(c, mul(U, s * 0.004));
      board(kit, add(q, [0, 0, 0.12]), mul(U, s), 0.2, "서초구", { paper: "#2A6886", ink: "#F3F1EA", most: 0.5 });
      board(kit, add(q, [0, 0, -0.14]), mul(U, s), 0.12, "SEOCHO", { paper: "#2A6886", ink: "#D9E9EE", most: 0.46 });
    }
  }
  return { light: sub(add(low, mul(A, 0.34)), mul(lid, 0.01)) };
}

export function walkLamp(kit, at, { tall = 4 } = {}) {
  const p = kit.solid, F = place(at), z = tall - 0.12;
  lathe(p, F, 0, 0, [[0.115, 0], [0.11, 0.045], [0.064, 0.18], [0.044, z + 0.02]], [steel("#373B40"), steel("#41464C"), steel("#4E5359")], 8, { ends: 0 });
  // 현대식 원판 LED 보행등: 하부 은은한 확산판 + 빛나는 링 + 2단 짙은 갓
  lathe(p, F, 0, 0, [[0, z], [0.27, z], [0.32, z + 0.028], [0.32, z + 0.062], [0.24, z + 0.085], [0.06, z + 0.13]], [paint("#F5ECDC", 1.4), paint("#EFE6D4", 1.1), steel("#4C5157"), steel("#41464C"), steel("#3A3F45")], 10);
  return { light: F.P(0, 0, z - 0.01) };
}

// ── 신호등 ──────────────────────────────────────────────────

// 신호등은 -u 쪽을 본다(u 쪽으로 달려오는 차가 본다). 팔은 n 쪽으로 뻗는다
export function signalMast(kit, at, { arm = 7, lanes = 3 } = {}) {
  const p = kit.solid, F = place(at), { U, N, L } = F, body = steel("#7E8488"), dirt = steel("#6F7478"), black = paint("#1E2023"), lenses = [];
  footing(p, F, 0.6);
  lathe(p, F, 0, 0, [[0.205, 0.03], [0.164, 0.34], [0.16, 1.0], [0.128, 6.95], [0.112, 7.04], [0, 7.14]], [steel("#686D71"), dirt, body], 10);
  // 팔 연결 칼라와 볼트 플랜지 + 기둥 단자함
  lathe(p, F, 0, 0, [[0.178, 6.0], [0.178, 6.54]], steel("#70767B"), 10, { ends: 3 });
  block(p, F, 0, -0.17, 1.65, 0.16, 0.09, 0.28, steel("#6D7378"), 0.015, 1, 3);
  tube(p, [F.P(0, 0.17, 6.27), F.P(0, arm, 6.4)], [0.095, 0.062], body, 8, { ends: 2 });
  tube(p, [F.P(0, 0.12, 6.92), F.P(0, arm * 0.55, 6.36 + arm * 0.55 * 0.019)], 0.02, body, 6, { ends: 0 }); // 당김줄
  const spots = lanes >= 3 && arm > 4.5 ? [arm - 0.85, arm * 0.42] : [arm - 0.85];
  for (const b of spots) {
    const c = F.P(0, b, 5.98), z = 6.4 + ((b - 0.17) / (arm - 0.17)) * 0.13 - 0.07;
    slab(p, rect(sub(c, mul(U, 0.12)), N, UP, 1.28, 0.36, 0.055, 1), mul(U, 0.24), black, 3);
    // 뒷판 + 서울 표준 흰색 반사 테두리
    slab(p, rect(add(c, mul(U, 0.05)), N, UP, 1.62, 0.64, 0.05, 1), mul(U, 0.024), paint("#232528"), 3);
    card(p, rect(add(c, mul(U, 0.047)), N, UP, 1.56, 0.58), mul(U, -1), paint("#D8DCE0", 0.2));
    card(p, rect(add(c, mul(U, 0.044)), N, UP, 1.48, 0.5), mul(U, -1), paint("#1E2023"));
    for (const s of [-0.38, 0.38]) tube(p, [add(c, add(mul(N, s), [0, 0, 0.17])), add(c, add(mul(N, s), [0, 0, z - 5.98]))], 0.022, body, 6, { ends: 0 });
    ["red", "yellow", "left", "green"].forEach((color, i) => {
      const at2 = add(sub(c, mul(U, 0.125)), mul(L, 0.45 - i * 0.3));
      visor(p, at2, mul(U, -1), 0.162, 0.21, black, paint("#2A2C2F"));
      lenses.push({ x: at2[0], y: at2[1], h: at2[2], nx: -U[0], ny: -U[1], r: 0.135, color });
    });
  }
  return { lenses };
}

// 보행 신호등: n 쪽(길 건너편)을 본다. 위 빨강, 아래 초록, 옆에 남은 시간, 기둥에 음향신호기
export function walkSignal(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, body = steel("#7C8286"), black = paint("#1E2023");
  lathe(p, F, 0, 0, [[0.11, 0], [0.105, 0.04], [0.074, 0.24], [0.07, 0.8], [0.064, 3.32], [0, 3.4]], [steel("#5E6368"), steel("#696E72"), steel("#72777B"), body, body], 8);
  const c = F.P(0, 0.19, 2.72);
  slab(p, rect(sub(c, mul(N, 0.11)), U, UP, 0.38, 0.8, 0.045, 1), mul(N, 0.22), black, 3);
  block(p, F, 0, 0.07, 2.55, 0.1, 0.06, 0.34, body, 0, 1, 3); // 걸쇠
  const lenses = [];
  for (const [s, color] of [[0.19, "red"], [-0.19, "green"]]) {
    const q = add(c, add(mul(N, 0.112), [0, 0, s]));
    visor(p, q, N, 0.155, 0.13, black, paint("#2A2C2F"));
    lenses.push({ x: q[0], y: q[1], h: q[2], nx: N[0], ny: N[1], r: 0.13, color });
  }
  // 남은 시간 표시기: 초록 옆의 세로 상자 + 차양. 숫자는 렌즈로 뜬다
  const t = add(c, add(mul(U, 0.31), [0, 0, -0.19]));
  slab(p, rect(sub(t, mul(N, 0.06)), U, UP, 0.2, 0.4, 0.03, 1), mul(N, 0.12), black, 3);
  card(p, rect(add(t, add(mul(N, 0.085), [0, 0, 0.195])), U, N, 0.19, 0.09), UP, black, paint("#282B2E"));
  const q = add(t, mul(N, 0.064));
  lenses.push({ x: q[0], y: q[1], h: q[2], nx: N[0], ny: N[1], r: 0.095, color: "count" });
  // 음향신호기: 보도 쪽을 보는 노란 상자와 단추, 스피커 구멍
  const box = F.P(0, -0.07, 1.22);
  slab(p, rect(box, U, UP, 0.17, 0.3, 0.03, 1), mul(N, -0.1), paint("#E0B235"), 3);
  slab(p, rect(add(box, [N[0] * -0.1, N[1] * -0.1, -0.055]), U, UP, 0.075, 0.075, 0.025, 1), mul(N, -0.025), steel("#3B3F44"), 2);
  card(p, rect(add(box, [N[0] * -0.102, N[1] * -0.102, 0.075]), U, UP, 0.11, 0.065), mul(N, -1), paint("#2A2D30"));
  return { lenses };
}

// ── 버스 승차대 ─────────────────────────────────────────────

// at은 승차대의 가운데. 뒷벽이 -n 쪽, 지붕이 찻길 쪽으로 나간다. median이면 at은 중앙 승강장의 가운데다
export function busStop(kit, at, { long = 9, name = "신반포역", median = false } = {}) {
  const p = kit.solid, g = kit.glass, L = long, half = L / 2;
  if (median) { // 중앙버스전용차로 승강장: 연석, 점자블록, 양 끝의 계단형 노랑·검정 충격흡수대, 뒤쪽 난간
    const M = place(at);
    block(p, M, 0, 0, 0, L, 3, 0.25, stone("#9E9C96"), 0.05, 1, 2);
    block(p, M, 0, 1.12, 0.25, L - 1.1, 0.3, 0.014, paint("#DCAD28"), 0, 1, 2);
    block(p, M, 0, 1.46, 0.25, L - 0.16, 0.06, 0.005, paint("#E2E0D8"), 0, 1, 2);
    for (const s of [-1, 1]) { // 양 끝 노랑·검정 충격흡수시설 (완충 드럼 + 전면 경사 반사판)
      const yellow = paint("#E4B624", 0.25), black = paint("#232529"), x0 = s * (half + 0.22);
      lathe(p, M, x0, 0, [[0.53, 0], [0.51, 0.23], [0.49, 0.46], [0.47, 0.69], [0.45, 0.92]], [black, yellow, black, yellow], 10, { ends: 2, top: yellow });
      block(p, M, x0 + s * 0.44, 0, 0.14, 0.12, 0.68, 0.66, yellow, 0.02, 1, 3);
      for (const z of [0.24, 0.44, 0.64]) card(p, rect(M.P(x0 + s * 0.505, 0, z), M.N, UP, 0.62, 0.09), mul(M.U, s), black);
    }
    sideFence(kit, [xy(M.P(-half + 0.5, -1.42)), xy(M.P(half - 0.5, -1.42))], () => at.h + 0.25);
  }
  const sb = median ? -0.42 : 0, z0 = median ? 0.25 : 0, F = place({ ...at, x: at.x + at.n[0] * sb, y: at.y + at.n[1] * sb, h: at.h + z0 }), { U, N } = F;
  const frame = steel("#393E44"), dark = steel("#2D3136"), trimSteel = steel("#585E64"), glassy = paint("#6E888B");
  const count = Math.max(2, Math.ceil((L - 0.6) / 3.1) + 1), posts = Array.from({ length: count }, (_, i) => -half + 0.3 + ((L - 0.6) * i) / (count - 1));
  for (const a of posts) {
    block(p, F, a, -0.82, 0, 0.11, 0.11, 2.66, frame, 0.025, 1, 0);
    block(p, F, a, -0.82, 0, 0.24, 0.22, 0.025, trimSteel, 0.02, 1, 2);
    // 앞으로 날렵하게 뻗은 캔틸레버 지붕 보
    slab(p, [F.P(a - 0.045, -1.04, 2.58), F.P(a - 0.045, 0.94, 2.66), F.P(a - 0.045, 0.94, 2.74), F.P(a - 0.045, -1.04, 2.77)], mul(U, 0.09), frame, 3);
  }
  // 유리 지붕, 테두리, 세로 장선 2줄, 밤에 밝히는 천장 LED 바
  card(g, rect(F.P(0, -0.04, 2.775), U, N, L + 0.12, 2.02), UP, paint("#7F989B"));
  block(p, F, 0, 0.96, 2.62, L + 0.14, 0.065, 0.16, dark, 0, 1, 3);
  block(p, F, 0, -1.04, 2.64, L + 0.14, 0.065, 0.15, dark, 0, 1, 3);
  for (const s of [-1, 1]) block(p, F, s * (half + 0.04), -0.04, 2.64, 0.065, 1.96, 0.14, dark, 0, 1, 3);
  for (const b of [-0.35, 0.38]) block(p, F, 0, b, 2.68, L - 0.04, 0.04, 0.055, frame, 0, 1, 3);
  // 천장 LED 등기구 (밤에 승차대 안이 환하게 보이도록)
  card(p, rect(F.P(0, 0.12, 2.675), U, N, L - 0.6, 0.14), [0, 0, -1], paint("#F5EFE2", 1.45));
  card(p, rect(F.P(0, 0.88, 2.65), U, N, L - 0.5, 0.06), [0, 0, -1], paint("#F4ECDC", 1.35));
  // 뒷벽 유리, 반투명 시선 띠(양면), 유리 고정 클램프, 아래위 가로 살
  posts.slice(1).forEach((a, i) => {
    const m = (a + posts[i]) / 2, w = a - posts[i] - 0.11;
    card(g, rect(F.P(m, -0.82, 1.2), U, UP, w, 2.12), N, glassy);
    card(g, rect(F.P(m, -0.808, 1.42), U, UP, w, 0.085), N, paint("#D8E1E3"), paint("#D8E1E3"));
    for (const s of [-1, 1]) for (const z of [0.35, 2.08]) block(p, F, m + s * (w / 2 - 0.05), -0.82, z, 0.05, 0.075, 0.05, trimSteel, 0, 1, 3);
  });
  for (const z of [0.12, 2.26]) block(p, F, 0, -0.82, z, L - 0.6, 0.06, 0.06, frame, 0, 1, 3);
  // 앞쪽 끝의 옆 유리
  const side = -half + 0.3;
  card(g, rect(F.P(side, -0.38, 1.2), N, UP, 0.84, 2.12), U, glassy);
  block(p, F, side, 0.07, 0, 0.065, 0.065, 2.62, frame, 0, 1, 0);
  for (const z of [0.12, 2.26]) block(p, F, side, -0.38, z, 0.06, 0.84, 0.06, frame, 0, 1, 3);
  // 다른 끝의 시티라이트 광고판: 밤에 켜지는 양면 라이트박스
  const ad = half - 0.3;
  block(p, F, ad, -0.2, 0, 0.24, 1.34, 0.09, dark, 0.02, 1, 2);
  slab(p, rect(F.P(ad, -0.2, 0.09), U, N, 0.22, 1.32, 0.045, 2), [0, 0, 2.24], steel("#3D4248"), 2);
  for (const s of [-1, 1]) {
    const face = F.P(ad + s * 0.114, -0.2, 0);
    card(p, rect(add(face, [0, 0, 1.62]), N, UP, 1.12, 1.12), mul(U, s), paint("#D8633C", 1.2));
    card(p, rect(add(face, [0, 0, 0.8]), N, UP, 1.12, 0.52), mul(U, s), paint("#EFE9DD", 1.2));
    board(kit, add(face, [U[0] * s * 0.004, U[1] * s * 0.004, 1.42]), mul(U, s), 0.19, "SEOUL MY SOUL", { paper: "#D8633C", ink: "#F7F1E6", most: 1.0 });
    board(kit, add(face, [U[0] * s * 0.004, U[1] * s * 0.004, 0.7]), mul(U, s), 0.1, "서울특별시", { paper: "#EFE9DD", ink: "#33383D", most: 0.82 });
  }
  // 노선도판: 뒷면이 깔끔한 짙은 금속 케이스 + 전면 야간 점등 노선도
  const map = -half + 1.35;
  block(p, F, map, -0.77, 0.92, 1.16, 0.05, 1.0, dark, 0.015, 1, 3);
  card(p, rect(F.P(map, -0.742, 1.42), U, UP, 1.06, 0.9), N, paint("#E8EAE5", 0.75));
  card(p, rect(F.P(map, -0.74, 1.79), U, UP, 1.06, 0.14), N, paint("#214B8C", 0.75));
  [["#2660C4", 1.56], ["#389A48", 1.39], ["#D04339", 1.22]].forEach(([hex, z]) => card(p, rect(F.P(map, -0.739, z), U, UP, 0.94, 0.028), N, paint(hex, 0.4)));
  board(kit, F.P(map, -0.738, 1.73), N, 0.1, "노선 안내", { paper: "#214B8C", ink: "#F3F5F7", most: 0.64 });
  board(kit, F.P(map, -0.738, 1.02), N, 0.095, "143  401  406  740", { paper: "#E8EAE5", ink: "#1F4B9A", most: 0.96 });
  // 나무 의자와 팔걸이 칸막이
  const benchX = 0.35, seat = wood("#96653E");
  for (const b of [-0.69, -0.585, -0.48]) slab(p, lay(F.P(benchX - 1.5, b, 0.45), N, UP, [[-0.044, -0.034], [0.044, -0.034], [0.044, -0.008], [0.036, 0], [-0.036, 0], [-0.044, -0.008]]), mul(U, 3), seat, 3, true);
  for (const s of [-1.2, 0, 1.2]) slab(p, lay(F.P(benchX + s, 0, 0), N, UP, [[-0.74, 0], [-0.66, 0], [-0.48, 0.41], [-0.74, 0.41]]), mul(U, 0.05), frame, 3);
  for (const s of [-0.45, 0.45]) block(p, F, benchX + s, -0.58, 0.45, 0.028, 0.24, 0.13, trimSteel, 0, 1, 2);
  // 지붕 위 정류장 이름판: 날렵한 상단 라이트박스
  const sign = F.P(0, 0.88, 2.82);
  for (const s of [-0.8, 0.8]) block(p, F, s, 0.88, 2.74, 0.05, 0.06, 0.1, dark, 0, 1, 0);
  slab(p, rect(add(sign, add(mul(N, -0.05), [0, 0, 0.2])), U, UP, 2.35, 0.4, 0.035, 1), mul(N, 0.1), paint("#243344"), 3);
  for (const s of [-1, 1]) {
    card(p, rect(add(sign, [N[0] * s * 0.052, N[1] * s * 0.052, 0.2]), U, UP, 2.24, 0.32), mul(N, s), paint("#1E3148", 0.95));
    board(kit, add(sign, [N[0] * s * 0.055, N[1] * s * 0.055, 0.065]), mul(N, s), 0.27, name, { paper: "#1E3148", ink: "#F3F4F1", most: 2.15 });
  }
  // 도착 안내 화면(BIT): 지붕 아래에 매달려 앞뒤로 보이며 파란 상단 띠 + 밝은 LED 도착 정보
  const bis = F.P(-half + 1.9, 0.58, 2.08);
  slab(p, rect(sub(bis, mul(U, 0.05)), N, UP, 1.02, 0.42, 0.035, 1), mul(U, 0.1), dark, 3);
  for (const s of [-1, 1]) {
    card(p, rect(add(bis, mul(U, s * 0.053)), N, UP, 0.94, 0.34), mul(U, s), paint("#14191D", 0.35));
    card(p, rect(add(bis, add(mul(U, s * 0.055), [0, 0, 0.135])), N, UP, 0.94, 0.07), mul(U, s), paint("#1E509E", 1.1));
    board(kit, add(bis, [U[0] * s * 0.058, U[1] * s * 0.058, -0.14]), mul(U, s), 0.105, "143  3분  ·  401  7분", { paper: "#14191D", ink: "#FFB84A", most: 0.88 });
    board(kit, add(bis, [U[0] * s * 0.058, U[1] * s * 0.058, -0.015]), mul(U, s), 0.105, "740  곧 도착", { paper: "#14191D", ink: "#7CE68E", most: 0.88 });
  }
  for (const s of [-0.36, 0.36]) tube(p, [add(bis, add(mul(N, s), [0, 0, 0.21])), add(bis, add(mul(N, s), [0, 0, 0.54]))], 0.013, dark, 6, { ends: 0 });
  return {};
}

// ── 울타리와 담장 ───────────────────────────────────────────

// 중앙분리대: 노랑과 검정 띠를 두른 기둥 둘씩, 가는 가로대 셋
export function medianFence(kit, pts, heightOf) {
  const p = kit.solid, dark = steel("#272A30"), yellow = paint("#DFB224", 0.22), rail = steel("#2D3036");
  const railPts = along(pts, 4);
  // 기둥 쌍은 약 3m 간격으로 고르게 배치 (사진의 2개씩 쌍기둥 + 노랑 반사띠 2줄)
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.2) return;
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.floor((l + 0.4) / 3.1));
    for (let k = 0; k < n; k++) {
      const d = ((k + 0.5) / n) * l, x = a[0] + u[0] * d, y = a[1] + u[1] * d;
      for (const s of [-0.062, 0.062]) {
        const px = x + u[0] * s, py = y + u[1] * s, h = heightOf(px, py);
        tube(p, [[px, py, h], [px, py, h + 1.02]], 0.039, dark, 8, { ends: 2, top: dark });
        for (const [z0, z1] of [[0.48, 0.62], [0.73, 0.87]]) {
          tube(p, [[px, py, h + z0], [px, py, h + z1]], 0.0415, yellow, 8, { ends: 0, tilt: [0.025, 0.025] });
        }
      }
    }
  });
  for (const z of [0.26, 0.55, 0.84]) tube(p, trim(railPts.map(({ x, y }) => [x, y, heightOf(x, y) + z])), 0.015, rail, 6, { ends: 0 });
}

// 보도 난간: 짙은 회색 강관. 맨 위 가로대는 두 끝에서 부드럽게 땅으로 꺾여 내려간다
export function sideFence(kit, pts, heightOf) {
  const p = kit.solid, grey = steel("#464C53"), dirt = steel("#3C4046"), spots = along(pts, 1.9);
  if (spots.length < 2) return;
  const first = spots[0], last = spots[spots.length - 1], h0 = heightOf(first.x, first.y), h1 = heightOf(last.x, last.y);
  const top = [
    [first.x, first.y, h0 - 0.02], [first.x, first.y, h0 + 0.14], [first.x, first.y, h0 + 0.86],
    [first.x + first.u[0] * 0.04, first.y + first.u[1] * 0.04, h0 + 0.94],
    [first.x + first.u[0] * 0.12, first.y + first.u[1] * 0.12, h0 + 0.98],
  ];
  for (const { x, y } of spots.slice(1, -1)) top.push([x, y, heightOf(x, y) + 0.98]);
  top.push(
    [last.x - last.u[0] * 0.12, last.y - last.u[1] * 0.12, h1 + 0.98],
    [last.x - last.u[0] * 0.04, last.y - last.u[1] * 0.04, h1 + 0.94],
    [last.x, last.y, h1 + 0.86], [last.x, last.y, h1 + 0.14], [last.x, last.y, h1 - 0.02],
  );
  const path = trim(top);
  tube(p, path, 0.026, path.map((_, i) => (i === 0 || i === path.length - 2 ? dirt : grey)), 8, { ends: 0 });
  for (const z of [0.34, 0.66]) tube(p, trim(spots.map(({ x, y }) => [x, y, heightOf(x, y) + z])), 0.016, grey, 6, { ends: 0 });
  for (const { x, y } of spots.slice(1, -1)) {
    const h = heightOf(x, y);
    tube(p, [[x, y, h - 0.02], [x, y, h + 0.14], [x, y, h + 0.97]], 0.023, [dirt, grey], 8, { ends: 0 });
  }
}

// 돌기둥 사이의 유리판과 낮은 돌 받침 (사진 왼쪽의 반포 단지 유리 돌담장)
export function glassWall(kit, pts, heightOf, { tall = 2.6 } = {}) {
  const p = kit.solid, g = kit.glass, rock = stone("#787977"), top = stone("#878885"), base = stone("#6D6E6B"), frame = steel("#32373B"), pane = paint("#354F4D");
  pts.slice(1).forEach((b, i) => {
    const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.5) return;
    const at0 = { x: a[0], y: a[1], h: 0, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: [(a[1] - b[1]) / l, (b[0] - a[0]) / l] }, F = place(at0), n = Math.max(1, Math.round(l / 4.2));
    const H = (s) => heightOf(...xy(F.P(s)));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const s = (l * k) / n, h = H(s);
      block(p, F, s, 0, h - 0.1, 0.56, 0.56, tall - 0.02, rock, 0, 1, 0);
      block(p, F, s, 0, h + tall - 0.12, 0.61, 0.61, 0.09, top, 0, 1, 3);
    }
    for (let k = 0; k < n; k++) {
      const s0 = (l * k) / n + 0.28, s1 = (l * (k + 1)) / n - 0.28, m = (s0 + s1) / 2, w = s1 - s0, h = Math.min(H(s0), H(s1)), up = tall - 0.26;
      block(p, F, m, 0, h - 0.1, w, 0.34, 0.5, base, 0, 1, 2);
      block(p, F, m, 0, h + 0.4, w, 0.065, 0.04, frame, 0, 1, 2);
      card(g, rect(F.P(m, 0, h + 0.44 + (up - 0.44) / 2), F.U, UP, w, up - 0.44), F.N, pane);
      block(p, F, m, 0, h + up, w, 0.07, 0.05, frame, 0, 1, 3);
      for (const t of [1 / 3, 2 / 3]) block(p, F, s0 + w * t, 0, h + 0.44, 0.042, 0.055, up - 0.44, frame, 0, 1, 0);
    }
  });
}

// ── 지하철 출입구 ───────────────────────────────────────────

// u가 들어가는 쪽이다. 짙은 화강석 앞 틀 뒤로 유리 옆벽과 유리 지붕이 이어지고, 안에는 내려가는 계단과 에스컬레이터가 있다.
// 땅을 파지 않으므로 계단통 바닥과 1.2m 아래의 안벽을 어둡게 칠하고, 난간이 바닥 속으로 내려가게 해서 깊이를 보인다
export function metroExit(kit, at, { ref = "2", station = "신반포", line = ["9", "#B79A5B"], deep = 7 } = {}) {
  const p = kit.solid, g = kit.glass, F = place(at), { U, N, L } = F, D = Math.max(4.5, deep), P = 1.28, H = 3.32, E = 2.94, W = 2.18;
  const rock = stone("#393B40"), joint = paint("#24262A"), pale = stone("#787773"), nose = paint("#494A4D");
  const frame = steel("#303438"), steelish = steel("#A4A8AC"), rubber = paint("#212225");
  // 앞 틀: 짙은 화강석 두 기둥과 상인방, 지붕 덮개, 수평 석재 줄눈 띠
  for (const s of [-1, 1]) {
    block(p, F, P / 2, s * (W - 0.3), 0, P, 0.6, H, rock, 0.018, 1, 0);
    for (const z of [0.68, 1.34, 2.0, 2.66]) {
      card(p, rect(F.P(-0.005, s * (W - 0.3), z), N, UP, 0.56, 0.018), mul(U, -1), joint);
      card(p, rect(F.P(P / 2, s * (W + 0.005), z), U, UP, P - 0.04, 0.018), mul(N, s), joint);
    }
  }
  block(p, F, P / 2, 0, 2.46, P, 2 * W - 1.2, H - 2.46, rock, 0, 1, 1);
  block(p, F, P / 2 - 0.02, 0, H, P + 0.1, 2 * W + 0.1, 0.09, frame, 0.025, 1, 3);
  block(p, F, P - 0.24, 0, 2.22, 0.28, 2 * W - 1.2, 0.24, steel("#5C6065"), 0, 1, 1); // 셔터 통
  // 입구 천장 매입등 3구 (낮에도 은은, 밤에 밝음)
  for (const b of [-0.95, 0, 0.95]) card(p, rect(F.P(P / 2 - 0.22, b, 2.456), U, N, 0.18, 0.62), [0, 0, -1], paint("#F2ECE0", 1.85));
  // 간판: 보 앞의 검은 띠와 9호선/출구번호/역명
  card(p, rect(F.P(-0.012, 0, 2.86), N, UP, 3.08, 0.52), mul(U, -1), paint("#1A1C1F"));
  const sign = F.P(-0.017, 0, 2.65);
  board(kit, add(sign, mul(L, 1.2)), mul(U, -1), 0.42, ref, { paper: "#E5AD35", ink: "#1C1E21" });
  board(kit, add(sign, mul(L, -0.24)), mul(U, -1), 0.4, `${station}  ${roman(station)}`, { paper: "#1A1C1F", ink: "#F1F1EE", badge: line, most: 2.28 });
  // 도로쪽 옆면 간판 띠
  card(p, rect(F.P(P / 2, W + 0.01, 2.84), U, UP, P - 0.08, 0.44), N, paint("#1A1C1F"));
  board(kit, F.P(P / 2, W + 0.015, 2.67), N, 0.34, `${ref}번 출구`, { paper: "#1A1C1F", ink: "#F1F1EE", badge: line, most: P - 0.14 });
  // 보도쪽(-N) 앞기둥의 금연구역 표지(흰 테두리 + 파란 원형 마크 + 빨간 하단)와 위쪽 작은 장치함 (사진 exit.png 참고)
  const nsC = F.P(-0.012, -(W - 0.3), 1.54);
  card(p, rect(nsC, N, UP, 0.3, 0.42), mul(U, -1), paint("#C43632"));
  card(p, rect(add(nsC, [U[0] * -0.002, U[1] * -0.002, 0.055]), N, UP, 0.24, 0.23), mul(U, -1), paint("#ECEAE3"));
  card(p, rect(add(nsC, [U[0] * -0.004, U[1] * -0.004, 0.055]), N, UP, 0.16, 0.16, 0.065, 2), mul(U, -1), paint("#2B70B2"));
  board(kit, add(nsC, [U[0] * -0.005, U[1] * -0.005, -0.17]), mul(U, -1), 0.11, "금연구역", { paper: "#C43632", ink: "#F4F1EA", most: 0.26 });
  block(p, F, -0.04, -(W - 0.3), 1.82, 0.08, 0.22, 0.14, paint("#202226"), 0, 1, 3);
  // 유리 옆벽: 낮은 화강석 받침, 짙은 유리, 수직 살, 가로 바, 처마 보, 천장 등
  const m = Math.max(2, Math.round((D - P) / 1.4));
  for (const s of [-1, 1]) {
    block(p, F, (P + D) / 2, s * (W - 0.15), 0, D - P, 0.3, 0.42, rock, 0, 1, 2);
    card(g, rect(F.P((P + D) / 2, s * (W - 0.12), 0.42 + (E - 0.66) / 2), U, UP, D - P, E - 0.66), mul(N, s), paint("#4E6868"));
    for (let i = 0; i <= m; i++) block(p, F, P + ((D - P) * i) / m, s * (W - 0.12), 0.42, 0.065, 0.085, E - 0.66, frame, 0.012, 1, 0);
    block(p, F, (P + D) / 2, s * (W - 0.13), E - 0.24, D - P, 0.3, 0.26, frame, 0.02, 1, 3);
    block(p, F, (P + D) / 2, s * (W - 0.12), 1.08, D - P, 0.045, 0.045, frame, 0, 1, 3);
    card(p, rect(F.P((P + D) / 2, s * (W - 0.38), E - 0.245), U, N, D - P - 0.35, 0.08), [0, 0, -1], paint("#F2ECE0", 1.8));
  }
  card(g, rect(F.P((P + D) / 2, 0, E + 0.01), U, N, D - P, 2 * W - 0.1), UP, paint("#5E7A7A"));
  for (let i = 1; i < m; i++) block(p, F, P + ((D - P) * i) / m, 0, E - 0.12, 0.075, 2 * W - 0.3, 0.12, frame, 0, 1, 3);
  block(p, F, D - 0.15, 0, 0, 0.3, 2 * W, E + 0.02, rock, 0.018, 1, 2);
  // 문턱의 3단 화강석 계단과 계단참 (침수 방지 턱 + 미끄럼 방지 선)
  const stepW = 2 * W - 1.2;
  for (let k = 0; k < 3; k++) {
    const a0 = k * 0.28, h1 = (k + 1) * 0.11;
    block(p, F, a0 + 0.14, 0, 0, 0.28, stepW, h1, pale, 0, 1, 2);
    card(p, rect(F.P(a0 + 0.04, 0, h1 + 0.002), U, N, 0.045, stepW - 0.06), UP, nose);
  }
  block(p, F, (0.84 + P + 0.5) / 2, 0, 0, P - 0.34, stepW, 0.33, pale, 0, 1, 2);
  block(p, F, P + 0.25, 0, 0, 0.5, 2 * W - 0.6, 0.33, pale, 0, 1, 2);
  // 계단통 안: 내려가는 계단 + 에스컬레이터 + 어두운 내벽 + 아래층 불빛
  const from = p.count, a0 = P + 0.5, a1 = D - 0.3, K = 12, inner = W - 0.3;
  card(p, rect(F.P((a0 + a1) / 2, 0, 0.33), U, N, a1 - a0, 2 * inner), UP, paint("#1E2023"));
  for (let k = 0; k < K; k++) {
    const s = a0 + 0.05 + ((a1 - a0 - 0.1) * k) / K, d = ((a1 - a0) / K) * 0.72, f = 1 - (0.84 * k) / K;
    card(p, rect(F.P(s + d / 2, -0.94, 0.332 + k * 0.0004), U, N, d, 1.82), UP, shade(stone("#6A6965"), f));
    card(p, rect(F.P(s + 0.03, -0.94, 0.333 + k * 0.0004), U, N, 0.045, 1.82), UP, shade(paint("#9B988D"), f));
  }
  for (let k = 0; k < 10; k++) { // 에스컬레이터 디딤판과 노랑 안전선
    const s = a0 + 0.6 + ((a1 - a0 - 0.8) * k) / 10, f = 1 - (0.8 * k) / 10;
    card(p, rect(F.P(s, 0.92, 0.333), U, N, 0.045, 1.16), UP, shade(steel("#6C7176"), f));
    card(p, rect(F.P(s + 0.05, 0.92, 0.333), U, N, 0.02, 1.12), UP, shade(paint("#CFA72E"), f));
  }
  for (const s of [-1, 1]) card(p, rect(F.P((P + D) / 2 + 0.1, s * inner, 0.33 + 0.48), U, UP, D - P - 0.45, 0.96), mul(N, -s), paint("#1E2024"));
  card(p, rect(F.P(D - 0.305, 0, 0.75), N, UP, 2 * inner, 0.86), mul(U, -1), paint("#212328"));
  block(p, F, D - 0.45, 0, 0.92, 0.28, 2 * inner, 0.34, paint("#26292E"), 0, 1, 1); // 아래 지하 통로 상부 보
  dim(p, from);
  // 아래 승강장 쪽으로 내려가는 천장 간접등 띠 (상부 보 아래에서 은은히 비치는 조명)
  for (let k = 0; k < 2; k++) {
    card(p, rect(F.P(D - 0.31, -0.94 + k * 1.86, 0.74), N, UP, 1.15, 0.1), mul(U, -1), paint("#EADFC8", 1.75));
    card(p, rect(F.P(D - 0.31, -0.94 + k * 1.86, 0.54), N, UP, 1.25, 0.07), mul(U, -1), paint("#BFA988", 1.55));
  }
  // 밤에도 입구 안쪽이 따뜻하게 비치도록 기둥 안쪽 벽 상단 간접등
  for (const s of [-1, 1]) card(p, rect(F.P(P / 2, s * (W - 0.605), 2.18), U, UP, P - 0.35, 0.09), mul(N, -s), paint("#F0E4CC", 1.3));
  // 에스컬레이터 난간: 손잡이가 앞에서 둥글게 돌아 바닥 속으로 내려간다
  const an = P + 0.76, zn = 0.94, top = 1.27, far = D - 0.52, slope = (top - 0.44) / (far - (P + 1.26)), cut = P + 1.26 + (top - 0.08 - 0.42) / slope;
  for (const b of [0.24, 1.6]) {
    const loop = [-90, -45, 0, 45, 90].map((q) => F.P(an - 0.33 * Math.cos(q * RAD), b, zn + 0.33 * Math.sin(q * RAD)));
    tube(p, [...loop, F.P(P + 1.26, b, top), F.P(far, b, 0.44)], 0.038, rubber, 6, { ends: 3 });
    card(g, [F.P(an, b, 0.42), F.P(Math.min(cut, far - 0.1), b, 0.42), F.P(P + 1.26, b, top - 0.08), F.P(an, b, top - 0.08)], N, paint("#809A9C"));
    slab(p, [F.P(an - 0.4, b - 0.06, 0.33), F.P(far, b - 0.06, 0.33), F.P(far, b - 0.06, 0.36), F.P(an - 0.4, b - 0.06, 0.47)], mul(N, 0.12), steelish, 3);
  }
  // 계단 스테인리스 손잡이와 지지대
  for (const b of [-1.84, -0.94]) tube(p, [F.P(P + 0.36, b, 1.2), F.P(P + 0.96, b, 1.2), F.P(D - 0.48, b, 0.48)], 0.022, steelish, 6, { ends: 3 });
  for (const a of [P + 0.62, P + 2.2]) tube(p, [F.P(a, -0.94, 0.33), F.P(a, -0.94, a < P + 1 ? 1.2 : 0.94)], 0.018, steelish, 6, { ends: 0 });
  // 앞에 선 세로 표지 기둥 (사진 exit.png: 끝까지 짙은 숯회색 기둥, 위쪽에 노랑 9호선 사각 마크 + 2 + 신반포)
  const pa = -1.05, pb = W - 0.44;
  block(p, F, pa, pb, 0, 0.28, 0.44, 0.05, steel("#25282C"), 0.02, 1, 2);
  block(p, F, pa, pb, 0.05, 0.18, 0.36, 3.45, steel("#2E3136"), 0.025, 1, 2);
  for (const s of [-1, 1]) {
    const face = F.P(pa + s * 0.092, pb), n = mul(U, s), z = (h) => add(face, [0, 0, h]);
    // 밤에도 글자판 배경과 이질감이 없도록 균일한 어두운 전면 패널
    card(p, rect(add(face, [0, 0, 1.85]), N, UP, 0.32, 3.16), n, paint("#1E2125"));
    card(p, rect(add(face, [U[0] * s * 0.002, U[1] * s * 0.002, 3.19]), N, UP, 0.24, 0.24), n, paint(line[1], 0.9));
    board(kit, add(z(3.08), mul(n, 0.005)), n, 0.22, line[0], { paper: line[1], ink: "#1E2125", most: 0.22 });
    board(kit, add(z(2.58), mul(n, 0.004)), n, 0.38, ref, { paper: "#1E2125", ink: "#EAB338", most: 0.3 });
    [...station].forEach((ch, i) => board(kit, add(z(2.22 - i * 0.31), mul(n, 0.004)), n, 0.28, ch, { paper: "#1E2125", ink: "#F0F1EE", most: 0.3 }));
    board(kit, add(z(2.22 - station.length * 0.31 - 0.04), mul(n, 0.004)), n, 0.12, roman(station), { paper: "#1E2125", ink: "#C2C6CA", most: 0.3 });
    // 하단 노선 안내 작은 노랑 아이콘 띠
    card(p, rect(add(face, [U[0] * s * 0.002, U[1] * s * 0.002, 0.95]), N, UP, 0.12, 0.12), n, paint("#D8A62E", 0.5));
  }
  const at2 = (a, b) => xy(F.P(a, b));
  return {
    walls: [[at2(0, -W), at2(D, -W)], [at2(0, W), at2(D, W)], [at2(D, -W), at2(D, W)], [at2(0.9, -W), at2(0.9, W)]],
    front: { at: at2(-1.6, 0), face: Math.atan2(U[0], U[1]) },
  };
}

// ── 길가의 작은 것들 ────────────────────────────────────────

// 빨간 공중전화 (사진 phone.png: 붉은 수직 기둥 + 짙은 회색 가로대 + 어두운 남색 상단 띠 + 115·안내 스티커)
export function phoneBooth(kit, at) {
  const p = kit.solid, g = kit.glass, F = place(at), { U, N } = F;
  const red = steel("#BC2328"), bar = steel("#2F3338"), navy = steel("#27313D"), cap = steel("#8C9298");
  const w = 0.86, half = w / 2, top = 2.18;
  block(p, F, 0, 0, 0, w + 0.05, w + 0.05, 0.055, steel("#2B2E33"), 0.015, 1, 2);
  for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) block(p, F, s * (half - 0.055), t * (half - 0.055), 0.055, 0.11, 0.11, top - 0.055, red, 0.02, 1, 0);
  block(p, F, 0, 0, top, w + 0.03, w + 0.03, 0.26, navy, 0.015, 1, 1);
  block(p, F, 0, 0, top + 0.26, w + 0.08, w + 0.08, 0.045, cap, 0.02, 1, 3);
  card(p, rect(F.P(0, 0, top - 0.005), U, N, 0.34, 0.34), [0, 0, -1], paint("#F4EAD6", 1.35)); // 내부 천장등
  const walls = [[N, half - 0.045, U], [U, half - 0.045, N], [mul(U, -1), half - 0.045, N]];
  for (const [n, o, along] of walls) {
    const c = (z) => add(F.P(0, 0, z), mul(n, o));
    for (const [z, t] of [[0.055, 0.065], [0.98, 0.06]]) slab(p, rect(c(z), along, n, w - 0.2, 0.048), [0, 0, t], bar, 3);
    for (const [z, t] of [[0.12, 0.86], [1.04, 1.14]]) card(g, rect(c(z + t / 2), along, UP, w - 0.2, t), n, paint("#588688"));
  }
  // 내부 공중전화기 (은회색 본체, 액정, 버튼판, 카드/동전 투입구, 수화기, 선반)
  const ph = F.P(0, half - 0.085, 1.38), front = mul(N, -1), out = add(ph, mul(front, 0.14));
  slab(p, rect(ph, U, UP, 0.29, 0.5, 0.035, 1), mul(front, 0.14), steel("#9EA4A9"), 3);
  card(p, rect(add(out, [0, 0, 0.13]), U, UP, 0.18, 0.075), front, paint("#3A5252", 0.75));
  card(p, rect(add(out, [0, 0, -0.04]), U, UP, 0.14, 0.14), front, paint("#45494D"));
  card(p, rect(add(out, [0, 0, -0.17]), U, UP, 0.18, 0.055), front, paint("#2B2E32")); // 동전 반환구·카드구
  const hs = add(ph, add(mul(U, 0.185), mul(front, 0.08)));
  tube(p, [add(hs, [0, 0, -0.17]), add(hs, [0, 0, -0.11]), add(hs, [0, 0, 0.09]), add(hs, [0, 0, 0.15])], [0.032, 0.02, 0.02, 0.032], paint("#2A2D31"), 6, { ends: 3 });
  tube(p, [add(hs, [0, 0, -0.19]), add(hs, add(mul(U, -0.03), [0, 0, -0.31])), add(ph, add(mul(U, 0.09), add(mul(front, 0.07), [0, 0, -0.25])))], 0.008, paint("#2A2D31"), 4, { ends: 0 });
  block(p, F, 0, half - 0.2, 1.0, 0.48, 0.24, 0.028, steel("#8A9095"), 0, 1, 3);
  // 옆유리 상단 스티커 두 장 (파랑 115 + 노랑·흰 안내 스티커, 사진 phone.png 참고)
  const stBase = add(F.P(0, 0, 1.84), mul(U, -(half - 0.042)));
  card(p, rect(add(stBase, mul(N, 0.14)), N, UP, 0.15, 0.21), mul(U, -1), paint("#1E50A6"));
  card(p, rect(add(stBase, add(mul(N, 0.14), [U[0] * -0.001, U[1] * -0.001, -0.07])), N, UP, 0.15, 0.065), mul(U, -1), paint("#E4C53B"));
  board(kit, add(stBase, add(mul(N, 0.14), add(mul(U, -0.004), [0, 0, 0.01]))), mul(U, -1), 0.075, "115", { paper: "#1E50A6", ink: "#F2F4F6", most: 0.13 });
  card(p, rect(add(stBase, mul(N, -0.06)), N, UP, 0.15, 0.21), mul(U, -1), paint("#D8D1A8"));
  card(p, rect(add(stBase, add(mul(N, -0.06), [U[0] * -0.001, U[1] * -0.001, -0.07])), N, UP, 0.15, 0.065), mul(U, -1), paint("#C8A836"));
  card(p, rect(add(stBase, add(mul(N, -0.06), [U[0] * -0.002, U[1] * -0.002, 0.03])), N, UP, 0.065, 0.065), mul(U, -1), paint("#2B2E31"));
  // 상단 4면 공중전화 / TELEPHONE 표지
  for (const [n, label] of [[N, "공중전화"], [mul(N, -1), "공중전화"], [U, "TELEPHONE"], [mul(U, -1), "TELEPHONE"]]) {
    board(kit, add(F.P(0, 0, top + 0.055), mul(n, half + 0.018)), n, 0.15, label, { paper: "#27313D", ink: "#DE3C36", most: w - 0.12 });
  }
  return {};
}

// 회녹색 지상변압기: 문은 -n(보도) 쪽
export function powerBox(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, green = steel("#73857B"), lw = 1.5, ld = 0.74;
  block(p, F, 0, 0, 0, lw + 0.2, ld + 0.2, 0.14, stone("#93928A"), 0.03, 1, 2);
  block(p, F, 0, 0, 0.14, lw, ld, 0.16, steel("#556159"), 0.04, 1, 0);
  block(p, F, 0, 0, 0.3, lw, ld, 0.92, green, 0.04, 1, 0);
  block(p, F, 0, 0, 1.22, lw + 0.08, ld + 0.08, 0.05, steel("#7E9087"), 0.04, 1, 3);
  block(p, F, 0, 0, 1.27, lw - 0.02, ld - 0.02, 0.04, steel("#84968D"), 0.1, 1, 2);
  const face = (s) => mul(N, s * (ld / 2 + 0.003));
  for (const a of [-0.36, 0.36]) {
    card(p, rect(add(F.P(a, 0, 0.73), face(-1)), U, UP, 0.66, 0.8), mul(N, -1), steel("#7B8D83"));
    block(p, F, a + (a < 0 ? 0.25 : -0.25), -(ld / 2 + 0.018), 0.66, 0.028, 0.036, 0.16, steel("#424745"), 0, 1, 3);
    for (const z of [0.46, 0.98]) card(p, rect(add(F.P(a + (a < 0 ? -0.32 : 0.32), 0, z), face(-1.01)), U, UP, 0.025, 0.07), mul(N, -1), steel("#4D5651")); // 경첩
  }
  card(p, rect(add(F.P(0, 0, 0.73), face(-1.01)), U, UP, 0.02, 0.82), mul(N, -1), paint("#38403C"));
  card(p, rect(add(F.P(0, 0, 0.73), face(-1.015)), U, UP, 0.07, 0.09), mul(N, -1), steel("#464D4A")); // 자물쇠 걸이
  card(p, rect(add(F.P(0, 0, 0.73), face(1)), U, UP, 1.3, 0.8), N, steel("#7B8D83"));
  for (const s of [-1, 1]) for (const z of [0.88, 0.97, 1.06]) card(p, rect(F.P(s * (lw / 2 + 0.003), 0, z), N, UP, 0.44, 0.036), mul(U, s), paint("#363E3A"));
  const tag = add(F.P(0, 0, 1.1), face(-1.02));
  card(p, rect(tag, U, UP, 0.36, 0.1), mul(N, -1), paint("#E9C233"));
  board(kit, add(tag, [N[0] * -0.004, N[1] * -0.004, -0.045]), mul(N, -1), 0.085, "고압전기 위험", { paper: "#E9C233", ink: "#B3221B", most: 0.34 });
  board(kit, add(F.P(0.5, 0, 1.08), face(-1.02)), mul(N, -1), 0.07, "한국전력", { paper: "#73857B", ink: "#E8ECE8", most: 0.3 });
  return {};
}

// 교통신호 제어기: 문은 -n 쪽
export function signalBox(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, grey = steel("#949A9E");
  block(p, F, 0, 0, 0, 0.78, 0.58, 0.18, stone("#929089"), 0.02, 1, 2);
  block(p, F, 0, 0, 0.18, 0.62, 0.42, 0.14, steel("#73787B"), 0.03, 1, 0);
  block(p, F, 0, 0, 0.32, 0.62, 0.42, 1.06, grey, 0.03, 1, 0);
  slab(p, lay(F.P(-0.36, 0, 1.38), N, UP, [[-0.27, 0], [0.27, 0], [0.27, 0.05], [0, 0.125], [-0.27, 0.05]]), mul(U, 0.72), steel("#A2A8AC"), 3);
  const face = add(F.P(0, 0, 0.85), mul(N, -0.213));
  card(p, rect(face, U, UP, 0.54, 0.98), mul(N, -1), paint("#62676B")); // 문 테두리 틈
  card(p, rect(add(face, mul(N, -0.002)), U, UP, 0.51, 0.94), mul(N, -1), steel("#9CA2A6"));
  block(p, F, 0.2, -0.225, 0.78, 0.028, 0.028, 0.15, steel("#4D5255"), 0, 1, 3);
  // 상단 수동조작함 작은 문 + 하단 통풍구
  card(p, rect(add(face, add(mul(U, 0.12), add(mul(N, -0.004), [0, 0, 0.31]))), U, UP, 0.19, 0.2), mul(N, -1), paint("#585D61"));
  card(p, rect(add(face, add(mul(U, 0.12), add(mul(N, -0.006), [0, 0, 0.31]))), U, UP, 0.165, 0.175), mul(N, -1), steel("#979DA1"));
  for (const z of [-0.34, -0.29]) card(p, rect(add(face, add(mul(N, -0.004), [0, 0, z])), U, UP, 0.34, 0.024), mul(N, -1), paint("#4A4F52"));
  for (const s of [-1, 1]) for (const z of [1.12, 1.19]) card(p, rect(F.P(s * 0.313, 0, z), N, UP, 0.24, 0.024), mul(U, s), paint("#4D5256"));
  board(kit, add(face, [N[0] * -0.007, N[1] * -0.007, 0.06]), mul(N, -1), 0.06, "교통신호제어기", { paper: "#9CA2A6", ink: "#282E32", most: 0.38 });
  return {};
}

// 스테인리스 차단봉 (바닥 링 + 은회색 몸통 + 노랑 반사띠 + 완만한 둥근 머리)
export function bollard(kit, at) {
  const F = place(at);
  lathe(kit.solid, F, 0, 0, [[0.106, 0], [0.095, 0.055], [0.095, 0.62], [0.096, 0.72], [0, 0.768]], [steel("#43484D"), steel("#8C9499"), paint("#E2B326", 0.4), steel("#9EA5AA")], 8, { ends: 0 });
  return {};
}

// 서울 가로 쓰레기통: 일반(네모 투입구)과 재활용(둥근 컵 투입구) 두 칸, 입구는 -n(보도) 쪽
export function trashBin(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, front = mul(N, -1);
  block(p, F, 0, 0, 0, 0.68, 0.35, 0.07, steel("#33363A"), 0.025, 1, 0);
  block(p, F, 0, 0, 0.07, 0.8, 0.46, 0.14, steel("#4E5358"), 0.06, 2, 0);
  block(p, F, 0, 0, 0.21, 0.8, 0.46, 0.65, steel("#666B71"), 0.06, 2, 0);
  block(p, F, 0, 0, 0.86, 0.84, 0.5, 0.055, steel("#464B50"), 0.07, 2, 3);
  slab(p, lay(F.P(-0.38, 0, 0.915), N, UP, [[-0.22, 0], [0.22, 0], [0.16, 0.055], [-0.16, 0.055]]), mul(U, 0.76), steel("#50555B"), 3);
  card(p, rect(F.P(0, -0.233, 0.52), U, UP, 0.016, 0.62), front, paint("#303438")); // 가운데 분할 홈
  // 왼쪽 일반쓰레기(둥근 네모 투입구) + 오른쪽 재활용(원형 투입구)
  const cL = F.P(-0.19, -0.233, 0), cR = F.P(0.19, -0.233, 0);
  card(p, rect(add(cL, [0, 0, 0.68]), U, UP, 0.25, 0.125, 0.045, 1), front, paint("#1E2023"));
  card(p, rect(add(cR, [0, 0, 0.68]), U, UP, 0.15, 0.15, 0.07, 2), front, paint("#1E2023"));
  [[-0.19, "#2D5B9E", "일반쓰레기"], [0.19, "#2B8C52", "재활용"]].forEach(([a, hex, text]) => {
    const c = F.P(a, -0.233, 0);
    card(p, rect(add(c, [0, 0, 0.51]), U, UP, 0.29, 0.09), front, paint(hex));
    board(kit, add(c, [N[0] * -0.004, N[1] * -0.004, 0.472]), front, 0.075, text, { paper: hex, ink: "#F1F3F1", most: 0.27 });
  });
  return {};
}

// 나무 의자: n 쪽을 보고 앉는다
export function bench(kit, at, { back = true } = {}) {
  const p = kit.solid, F = place(at), { U, N, P } = F, frame = steel("#373B40"), seat = wood("#94643E"), long = 1.8;
  const slat = (c, A, B) => slab(p, lay(c, A, B, [[-0.042, -0.034], [0.042, -0.034], [0.042, -0.008], [0.034, 0], [-0.034, 0], [-0.042, -0.008]]), mul(U, long), seat, 3, true);
  for (const b of [-0.15, -0.05, 0.05, 0.15]) slat(P(-long / 2, b, 0.45), N, UP);
  const lean = 12 * RAD, A = add(mul(UP, Math.cos(lean)), mul(N, -Math.sin(lean))), B = add(mul(N, Math.cos(lean)), mul(UP, Math.sin(lean)));
  if (back) for (const t of [0.17, 0.29, 0.41]) slat(add(P(-long / 2, -0.24, 0.42), mul(A, t)), mul(A, -1), B);
  for (const a of [-0.78, 0.78]) {
    const side = (shape) => slab(p, lay(P(a - 0.024, 0, 0), N, UP, shape), mul(U, 0.048), frame, 3);
    side([[0.13, 0], [0.2, 0], [0.18, 0.41], [0.12, 0.41]]);
    side([[-0.22, 0], [-0.15, 0], [-0.15, 0.41], [-0.22, 0.41]]);
    side([[-0.24, 0.37], [0.21, 0.37], [0.21, 0.41], [-0.24, 0.41]]);
    if (back) side([[-0.25, 0.41], [-0.19, 0.41], [-0.19 - 0.5 * Math.sin(lean), 0.41 + 0.5 * Math.cos(lean)], [-0.25 - 0.5 * Math.sin(lean), 0.41 + 0.5 * Math.cos(lean)]]);
  }
  // 가운데 날렵한 철제 팔걸이 (앞 기둥 + 수평 손받침, 비틀림 없이 깔끔하게)
  slab(p, lay(P(-0.018, 0, 0.45), N, UP, [[-0.2, 0.16], [0.15, 0.16], [0.15, 0.195], [-0.2, 0.195]]), mul(U, 0.036), frame, 3);
  slab(p, lay(P(-0.018, 0, 0.45), N, UP, [[0.11, 0], [0.15, 0], [0.15, 0.16], [0.11, 0.16]]), mul(U, 0.036), frame, 3);
  return {};
}

// 파란 도로명판과 기둥: 판은 ±u 쪽을 본다
export function streetSign(kit, at, { text = "신반포로" } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, body = steel("#82888D"), blue = "#1B4B9A";
  lathe(p, F, 0, 0, [[0.072, 0], [0.046, 0.2], [0.044, 0.6], [0.04, 3.22], [0, 3.27]], [steel("#6D7378"), steel("#787E83"), body, body], 8);
  tube(p, [F.P(0, 0.03, 3.04), F.P(0, 1.02, 3.04)], 0.024, body, 6, { ends: 2 });
  const c = F.P(0, 0.57, 2.84);
  for (const s of [0.24, 0.88]) tube(p, [F.P(0, s, 3.02), F.P(0, s, 2.97)], 0.013, steel("#6A7075"), 6, { ends: 0 });
  slab(p, rect(sub(c, mul(U, 0.012)), N, UP, 0.92, 0.27, 0.025, 1), mul(U, 0.024), paint("#E8ECEF"), 3);
  for (const s of [-1, 1]) {
    const f = add(c, mul(U, s * 0.0125)), n = mul(U, s);
    card(p, rect(f, N, UP, 0.86, 0.22), n, paint(blue));
    // 사진 sign.png 오른쪽 끝의 작은 흰 방향 화살표 표시
    card(p, lay(add(f, add(mul(N, 0.34), mul(n, 0.002))), N, UP, [[0.045, 0], [-0.02, 0.036], [-0.02, -0.036]]), n, paint("#E8EDF2"));
    board(kit, add(f, [U[0] * s * 0.002 - N[0] * 0.04, U[1] * s * 0.002 - N[1] * 0.04, -0.004]), n, 0.125, text, { paper: blue, ink: "#F3F5F7", most: 0.68 });
    board(kit, add(f, [U[0] * s * 0.002 - N[0] * 0.04, U[1] * s * 0.002 - N[1] * 0.04, -0.09]), n, 0.065, roman(text), { paper: blue, ink: "#DCE5F2", most: 0.58 });
  }
  return {};
}

// 길 위로 뻗은 파란 이정표: 판은 -u 쪽(달려오는 차)을 본다
export function guideSign(kit, at, { lines = ["이수교차로", "고속터미널"], arm = 6 } = {}) {
  const p = kit.solid, F = place(at), { U, N, L } = F, body = steel("#81878C"), blue = "#1A4B9A";
  footing(p, F, 0.68);
  lathe(p, F, 0, 0, [[0.235, 0.03], [0.194, 0.4], [0.19, 1.1], [0.158, 7.55], [0, 7.62]], [steel("#6B7176"), steel("#757B80"), body, body], 10);
  for (const z of [6.25, 7.25]) tube(p, [F.P(0, 0.15, z), F.P(0, arm, z)], [0.086, 0.068], body, 8, { ends: 2 });
  const wide = Math.min(arm - 0.8, 4.6), tall = 0.48 + 0.56 * lines.length, cb = arm - 0.15 - wide / 2, c = F.P(-0.16, cb, 6.75);
  slab(p, rect(c, N, UP, wide, tall, 0.07, 1), mul(U, -0.055), paint("#DFE3E6"), 3);
  const face = add(c, mul(U, -0.058)), toward = mul(U, -1);
  card(p, rect(face, N, UP, wide - 0.12, tall - 0.12), toward, paint(blue));
  for (const s of [-0.3, 0.3]) slab(p, rect(F.P(-0.06, cb + s * wide, 6.75 - tall / 2 + 0.06), N, U, 0.08, 0.11), [0, 0, tall - 0.12], steel("#72777B"), 0);
  // 화살표와 글줄: L이 보는 사람 기준 왼쪽(-u를 바라볼 때). 모두 곧장 가는 쪽이다
  if (lines.length > 1) card(p, rect(add(face, [U[0] * -0.002, U[1] * -0.002, 0]), L, UP, wide - 0.24, 0.028), toward, paint("#E7ECEF"));
  lines.forEach((text, i) => {
    const z = (lines.length - 1) * 0.28 - i * 0.56, row = add(face, [U[0] * -0.003, U[1] * -0.003, z]);
    const tip = add(row, mul(L, wide / 2 - 0.52));
    const dir = UP, side = L;
    card(p, lay(add(tip, mul(dir, 0.08)), dir, side, [[0.14, 0], [-0.02, 0.14], [-0.02, -0.14]]), toward, paint("#EEF1F3"));
    card(p, lay(tip, dir, side, [[-0.2, -0.044], [-0.02, -0.044], [-0.02, 0.044], [-0.2, 0.044]]), toward, paint("#EEF1F3"));
    board(kit, add(add(row, mul(L, -0.25)), [0, 0, -0.18]), toward, 0.36, text, { paper: blue, ink: "#F3F5F7", most: wide - 1.25 });
  });
  return {};
}

// 따릉이 한 대: 앞바퀴가 -n 쪽, 흰 차체에 초록 흙받이와 앞 바구니
function bike(p, F, a, b) {
  const f = mul(F.N, -1), s = F.U, base = F.P(a, b), B = (x, y, z) => sum(base, mul(f, x), mul(s, y), [0, 0, z]);
  const frame = steel("#E2E4E1"), green = paint("#2E9C58"), tire = paint("#27282A"), rim = steel("#A9ADB0"), black = paint("#2A2B2D"), R = 0.31;
  for (const x of [-0.52, 0.53]) {
    tube(p, Array.from({ length: 12 }, (_, i) => B(x + Math.cos((i / 12) * TAU) * (R - 0.026), 0, R + Math.sin((i / 12) * TAU) * (R - 0.026))), 0.026, tire, 4, { closed: true });
    tube(p, [B(x, -0.05, R), B(x, 0.05, R)], 0.032, rim, 6, { ends: 3 });
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * Math.PI + 0.3, c = Math.cos(t) * (R - 0.045), q = Math.sin(t) * (R - 0.045);
      tube(p, [B(x + c, 0, R + q), B(x - c, 0, R - q)], 0.004, rim, 3, { ends: 0 });
    }
  }
  const BB = B(-0.06, 0, 0.27), ST = B(-0.25, 0, 0.8), HT = B(0.36, 0, 0.98), HB = B(0.41, 0, 0.78);
  tube(p, [HB, B(0.33, 0, 0.55), B(0.16, 0, 0.33), BB], 0.026, frame, 6, { ends: 0 });
  tube(p, [BB, ST], 0.021, frame, 6, { ends: 0 });
  tube(p, [HB, HT], 0.03, frame, 6, { ends: 3 });
  for (const y of [-0.05, 0.05]) {
    tube(p, [B(0.405, y * 0.5, 0.79), B(0.53, y, R)], 0.014, frame, 6, { ends: 0 });
    tube(p, [BB, B(-0.52, y, R)], 0.014, frame, 6, { ends: 0 });
    tube(p, [B(-0.245, 0, 0.74), B(-0.52, y, R)], 0.012, frame, 6, { ends: 0 });
  }
  tube(p, [ST, B(-0.27, 0, 0.93)], 0.014, rim, 6, { ends: 0 });
  slab(p, lay(B(0, 0, 0.93), f, s, [[-0.37, -0.085], [-0.3, -0.1], [-0.18, -0.045], [-0.1, -0.026], [-0.1, 0.026], [-0.18, 0.045], [-0.3, 0.1], [-0.37, 0.085]]), [0, 0, 0.06], black, 3);
  tube(p, [HT, B(0.33, 0, 1.08)], 0.016, frame, 6, { ends: 0 });
  tube(p, [B(0.23, -0.29, 1.1), B(0.28, -0.19, 1.09), B(0.33, 0, 1.08), B(0.28, 0.19, 1.09), B(0.23, 0.29, 1.1)], 0.013, [black, frame, frame, black], 6, { ends: 3 });
  // 앞 바구니 (따릉이 짙은 바구니 + 정면 초록 띠)
  const k = B(0.56, 0, 0.92), bf = 0.14, bs = 0.18, bh = 0.2, basket = steel("#3D4543");
  for (const [c, A, n] of [[mul(f, bf), s, f], [mul(f, -bf), s, f], [mul(s, bs), f, s], [mul(s, -bs), f, s]]) card(p, rect(add(k, c), A, UP, A === s ? bs * 2 : bf * 2, bh), n, basket, basket);
  card(p, rect(add(k, mul(f, bf + 0.003)), s, UP, bs * 1.8, 0.075), f, green);
  card(p, rect(sub(k, [0, 0, bh / 2]), f, s, bf * 2, bs * 2), UP, basket, basket);
  // 흙받이와 체인 덮개, 뒷바퀴 반사판
  for (const [x, t0, t1] of [[-0.52, 80, 200], [0.53, 15, 105]]) {
    const pts = Array.from({ length: 5 }, (_, i) => { const t = lerp(t0, t1, i / 4) * RAD; return B(x + Math.cos(t) * (R + 0.035), 0, R + Math.sin(t) * (R + 0.035)); });
    pts.slice(1).forEach((q, i) => card(p, [sub(pts[i], mul(s, 0.035)), add(pts[i], mul(s, 0.035)), add(q, mul(s, 0.035)), sub(q, mul(s, 0.035))], cross(sub(q, pts[i]), s), green, green));
  }
  card(p, [B(0.05, 0.075, 0.2), B(0.06, 0.075, 0.33), B(-0.5, 0.075, 0.36), B(-0.56, 0.075, 0.31), B(-0.5, 0.075, 0.26)], s, green, green);
  card(p, rect(B(-0.86, 0, 0.34), s, UP, 0.04, 0.06), mul(f, -1), paint("#D8352E", 0.5));
}

export function bikeDock(kit, at, { bikes = 6 } = {}) {
  const p = kit.solid, F = place(at), gap = 0.75;
  block(p, F, 0, -0.98, 0, gap * bikes + 0.2, 0.34, 0.06, steel("#7E8482"), 0.025, 1, 2);
  for (let i = 0; i < bikes; i++) {
    const a = (i - (bikes - 1) / 2) * gap;
    bike(p, F, a, 0);
    block(p, F, a, -0.98, 0.06, 0.095, 0.11, 0.65, steel("#6A7470"), 0.02, 1, 0);
    block(p, F, a, -0.98, 0.71, 0.125, 0.17, 0.14, paint("#2B9C58"), 0.025, 1, 2);
    card(p, rect(F.P(a, -0.892, 0.78), F.U, UP, 0.08, 0.07), F.N, paint("#1E2422", 0.4));
  }
  return {};
}

// 지상식 소화전: 배출구는 ±u 쪽
export function hydrant(kit, at) {
  const p = kit.solid, F = place(at), red = steel("#B82E28");
  lathe(p, F, 0, 0, [[0.135, 0], [0.102, 0.045], [0.102, 0.38], [0.104, 0.45], [0.1, 0.6], [0, 0.675]], [steel("#8B2420"), red, paint("#E3E0D6", 0.25), red, steel("#A52A25")], 8, { ends: 0 });
  for (const s of [-1, 1]) tube(p, [F.P(s * 0.085, 0, 0.415), F.P(s * 0.185, 0, 0.415)], 0.042, steel("#952622"), 6, { ends: 2 });
  lathe(p, F, 0, 0, [[0.03, 0.655], [0.025, 0.715]], steel("#8D2521"), 4, { ends: 2 });
  return {};
}

// CCTV 기둥: 카메라는 n 쪽으로 뻗은 팔 끝에, 안내판은 보도 쪽에
export function camera(kit, at) {
  const p = kit.solid, F = place(at), { U, N } = F, body = steel("#80868B");
  lathe(p, F, 0, 0, [[0.1, 0], [0.068, 0.22], [0.058, 5.6], [0, 5.66]], [steel("#6C7276"), body, body], 8);
  tube(p, [F.P(0, 0.05, 5.3), F.P(0, 0.72, 5.3)], 0.034, body, 6, { ends: 2 });
  tube(p, [F.P(0, 0.68, 5.3), F.P(0, 0.68, 5.18)], 0.018, steel("#62686D"), 5, { ends: 0 }); // 카메라 목 연결대
  const d = unit(add(mul(N, Math.cos(15 * RAD)), [0, 0, -Math.sin(15 * RAD)])), up = unit(cross(d, U))[2] > 0 ? unit(cross(d, U)) : unit(cross(U, d)), c = sub(F.P(0, 0.62, 5.3), mul(up, 0.1));
  slab(p, rect(c, U, up, 0.14, 0.12, 0.03, 1), mul(d, 0.34), steel("#D6D8D5"), 3);
  card(p, rect(add(c, mul(d, 0.344)), U, up, 0.085, 0.075), d, paint("#1F2326")); // 카메라 렌즈 창
  card(p, rect(add(c, add(mul(d, 0.346), add(mul(U, 0.03), mul(up, 0.025)))), U, up, 0.016, 0.016), d, paint("#E2332C", 1.8)); // 녹화 LED
  card(p, rect(add(c, add(mul(d, 0.18), mul(up, 0.075))), U, d, 0.18, 0.4), up, steel("#CFD1CE"), steel("#CFD1CE"));
  const plate = F.P(0, -0.08, 2.6);
  slab(p, rect(plate, U, UP, 0.3, 0.4), mul(N, -0.02), paint("#E8C02F"), 3);
  for (const [z, text, tall] of [[0.04, "CCTV", 0.12], [-0.12, "녹화중", 0.1]]) board(kit, add(plate, [N[0] * -0.024, N[1] * -0.024, z]), mul(N, -1), tall, text, { paper: "#E8C02F", ink: "#2A2A28", most: 0.27 });
  return {};
}

// ── 골목의 전봇대 ───────────────────────────────────────────

const CEMENT = paint("#8F8C84"), SOOT = paint("#6B6963"), ZINC = steel("#8D9296"), CLAY = paint("#D8D4C8"), RUBBER = paint("#17181A"), PIPE = paint("#5A5D5F"), CAN = paint("#B4B8B7");
const GUARD = [[paint("#D7A21B"), paint("#1D1E20")], [paint("#7C857F"), paint("#6C756F")]]; // 밑동을 감싼 띠: 노랑과 검정의 빗금, 또는 전단지를 못 붙이게 하는 판

// 한국 골목의 콘크리트 전봇대. n은 길 쪽, u는 길을 따라가는 쪽이다. big이면 맨 위에 고압선 완금을, cans면 그 아래에 변압기를 단다.
// 한 조각에 백 개가 넘게 서므로, 메모리가 빠듯한 단계(카카오톡)에서는 모를 줄이고 손톱만 한 것은 뺀다.
// 돌려주는 것: 전선을 거는 자리(high 고압선, low 저압선, soft 통신선. [동, 북, 높이])와 보안등의 자리 light
export function utilityPole(kit, at, { tall = 10, big = false, cans = 0, lamp = true, box = false, band = 0 } = {}) {
  const p = kit.solid, F = place(at), { U, N } = F, thick = big ? 0.19 : 0.165, wide = (z) => thick - z * 0.0065, on = (b, z) => F.P(0, b, z), lean = tier.level < 2, round = lean ? 6 : 8;
  tube(p, [on(0, -0.3), on(0, 0.5), on(0, tall)], [thick, wide(0.5), wide(tall)], [SOOT, CEMENT], round, { ends: 2 });
  const guard = GUARD[band % 2], from = 0.55, n = band % 2 || lean ? 3 : 5, step = 1.5 / n;
  for (let i = 0; i < n; i++) tube(p, [on(0, from + i * step), on(0, from + (i + 1) * step)], wide(from) + 0.012, guard[i % 2], round, { ends: 0, tilt: band % 2 ? null : [0.09, 0.09] });
  card(p, rect(on(wide(2.6) + 0.012, 2.62), U, UP, 0.16, 0.24), N, paint("#E6E4DA")); // 관리번호찰
  card(p, rect(on(wide(2.6) + 0.015, 2.69), U, UP, 0.16, 0.07), N, paint("#2D6A4C"));
  tube(p, [F.P(wide(0) + 0.03, 0, 0), F.P(wide(0) + 0.01, 0, tall * 0.52)], 0.03, PIPE, lean ? 3 : 5, { ends: lean ? 0 : 2 }); // 땅에서 올라오는 전선관
  if (box) block(p, F, 0.02, -wide(3.4) - 0.1, 3.1, 0.34, 0.2, 0.5, paint("#A9ADA9")); // 통신 단자함

  const out = { high: [], low: [], soft: [], light: null }, arm = tall - 0.45;
  if (big) {
    slab(p, rect(on(0.12, arm), N, U, 1.9, 0.075), [0, 0, 0.075], ZINC, 3);
    if (!lean) for (const s of [-0.35, 0.6]) tube(p, [on(0, arm - 0.5), on(s, arm)], 0.014, ZINC, 4, { ends: 0 });
    for (const b of [-0.72, 0.42, 0.98]) { // 애자
      if (lean) tube(p, [on(b, arm + 0.07), on(b, arm + 0.24)], [0.056, 0.028], CLAY, 4, { ends: 0 });
      else tube(p, [on(b, arm + 0.07), on(b, arm + 0.13), on(b, arm + 0.24)], [0.03, 0.062, 0.028], CLAY, 5, { ends: 2 });
      out.high.push(on(b, arm + 0.25));
    }
  }
  const rack = big ? tall - 2.55 : tall - 0.5; // 저압선은 세로로 나란히 건다
  for (let i = 0; i < 3; i++) {
    const z = rack - i * 0.24, b = wide(z) + 0.07;
    tube(p, [on(b, z - 0.05), on(b, z + 0.05)], 0.036, CLAY, lean ? 3 : 5, { ends: lean ? 0 : 3 });
    out.low.push(on(b + 0.035, z));
  }
  for (let i = 0; i < cans; i++) { // 주상변압기
    const a = (i - (cans - 1) / 2) * 0.62, b = -0.52, z = arm - 1.75, r = 0.255;
    tube(p, [F.P(a, b, z), F.P(a, b, z + 0.05), F.P(a, b, z + 0.78), F.P(a, b, z + 0.86)], [r * 0.9, r, r, r * 0.72], CAN, 9);
    for (const s of [-0.09, 0.09]) tube(p, [F.P(a + s, b, z + 0.84), F.P(a + s, b, z + 1.03)], [0.04, 0.022], CLAY, 5, { ends: 2 });
    tube(p, [F.P(a + 0.09, b, z + 1.03), F.P(a + 0.1, b * 0.4, arm - 0.25), on(i - 0.3, arm + 0.2)], 0.009, RUBBER, 3, { ends: 0 });
  }
  if (cans) for (const z of [arm - 1.62, arm - 1.1]) slab(p, rect(F.P(0, -0.2, z), U, N, cans > 1 ? cans * 0.62 : 0.3, 0.28), [0, 0, 0.06], ZINC, 3);

  const soft = Math.min(tall * 0.62, 5.9), side = wide(soft) + 0.06; // 통신선 다발
  for (let i = 0; i < 3; i++) out.soft.push(on(side + (i % 2) * 0.07, soft - i * 0.3));
  const turns = lean ? 6 : 8;
  tube(p, Array.from({ length: turns }, (_, k) => F.P(0.24 * Math.cos((k * TAU) / turns), side + 0.03, soft - 0.62 + 0.27 * Math.sin((k * TAU) / turns))), 0.032, RUBBER, lean ? 3 : 4, { closed: true }); // 둥글게 감아 둔 여분의 선
  tube(p, [F.P(0.42, side, soft - 0.1), F.P(0.84, side, soft - 0.14)], 0.062, RUBBER, lean ? 4 : 6, { ends: lean ? 0 : 3 }); // 접속함

  if (lamp) { // 보안등: 짧은 팔 끝의 납작한 LED
    const z = Math.min(soft - 0.95, 4.9);
    tube(p, [on(wide(z), z), on(0.5, z + 0.24), on(1.15, z + 0.34)], [0.028, 0.026, 0.024], ZINC, lean ? 3 : 5, { ends: 0 });
    slab(p, lay(on(1.02, z + 0.31), N, U, lean ? [[0, 0.09], [0.54, 0.11], [0.54, -0.11], [0, -0.09]] : [[0, 0.075], [0.12, 0.12], [0.5, 0.12], [0.56, 0.06], [0.56, -0.06], [0.5, -0.12], [0.12, -0.12], [0, -0.075]]), [0, 0, 0.07], steel("#5B6167"), 3);
    card(p, rect(on(1.33, z + 0.306), N, U, 0.34, 0.18), [0, 0, -1], paint("#F3F0E6", 1.45));
    out.light = on(1.33, z + 0.28);
  }
  return out;
}
