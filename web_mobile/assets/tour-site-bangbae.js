// 방배동: 방배롯데캐슬아르떼의 상가 세 채, 문주 둘과 경비실, 단지를 두른 화강석 담과 쇠 난간, 산울타리와 돌, 햇님어린이공원.
// 자리와 크기는 시의 지도와 항공사진에서, 겉모습은 2026년 7월의 거리 사진에서 읽었다. 높이와 창의 칸 수는 층수와 사진으로 어림했다.
// 담의 줄은 0_0에서 잰 자리로 적는다. 바깥(길)에서 볼 때 왼쪽에서 오른쪽으로 간다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { BLACK, DARK, long, mix, out, shift, sheet, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { court } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const IRON = paint("#1E1F20", MADE.metal), COPING = paint("#B79C8A", MADE.stone), GOLD = paint("#B8924A", MADE.metal), PALE = paint("#C9C0B4", MADE.stone), RAIL = paint("#6F7579", MADE.metal);
const rnd = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const world = (m, x, y) => { m.frame(x, y, 1, 0, 0, 0.37); m.base = m.foot(0, 0); return (pts) => pts.map(([a, b]) => [a - x, b - y]); };

// 줄 pts를 step(m)쯤마다 끊은 토막들 [처음, 끝]
function* runs(pts, step) {
  for (let i = 0; i + 1 < pts.length; i++) { const l = long(pts[i], pts[i + 1]), n = Math.max(1, Math.round(l / step)); for (let k = 0; k < n; k++) yield [mix(pts[i], pts[i + 1], k / n), mix(pts[i], pts[i + 1], (k + 1) / n)]; }
}
const both = (m, p, q, low, high, lowB, highB, skin) => { m.wall(p, q, low, high, skin, { lowB, highB, blank: true }); m.wall(q, p, lowB, highB, skin, { lowB: low, highB: high, blank: true }); };

// 쇠 난간: 가로대 셋과 세로살, 칸마다 가운데에 고리 무늬. foot은 땅에서 난간 밑까지
function railing(m, p, q, h, k, tall) {
  const l = long(p, q), at = (t) => mix(p, q, t), y = (t) => h + (k - h) * t;
  for (const [o, w] of [[0.08, 0.04], [tall - 0.2, 0.03], [tall - 0.02, 0.05]]) { both(m, p, q, h + o, h + o + w, k + o, k + o + w, IRON); }
  const n = Math.max(2, Math.round(l / 0.24));
  for (let i = 1; i < n; i++) { const t = i / n, a = at(t - 0.011 / l), b = at(t + 0.011 / l); both(m, a, b, y(t) + 0.08, y(t) + tall, y(t) + 0.08, y(t) + tall, IRON); }
}

// 화강석 담: 낮은 밑돌 위에 네모 기둥을 세우고 그 사이에 쇠 난간을 건다
function parapet(m, pts, { low = 0.65, tall = 1.05, bay = 3.6, thick = 0.36 } = {}) {
  let last = null;
  for (const [p, q] of runs(pts, bay)) {
    const d = out(p, q, -thick), r = shift(p, d), s = shift(q, d), h = m.foot(...p), k = m.foot(...q), a = h + low, b = k + low;
    m.wall(p, q, Math.min(h, k) - 0.8, a, "bbWall", { lowB: Math.min(h, k) - 0.8, highB: b }); m.wall(s, r, Math.min(h, k) - 0.8, b, "bbWall", { lowB: Math.min(h, k) - 0.8, highB: a });
    m.plate([[...p, a], [...q, b], [...s, b], [...r, a]], COPING);
    if (!m.lod) { const e = (u) => shift(u, [d[0] / 2, d[1] / 2]); railing(m, e(p), e(q), a, b, tall); }
    pier(m, p, d, h, low + tall + 0.14); last = [q, d, k];
    m.fence(p, q, Math.min(h, k) - 1, Math.min(a, b) + tall);
  }
  pier(m, last[0], last[1], last[2], low + tall + 0.14);
}
function pier(m, p, d, h, tall) {
  const t = (Math.atan2(d[1], d[0]) * 180) / Math.PI, [a, b] = shift(p, [d[0] / 2, d[1] / 2]);
  m.box(a, b, 0.56, 0.62, h - 0.8, h + tall, "bbWall", { turn: t, roof: null }); m.box(a, b, 0.68, 0.74, h + tall, h + tall + 0.1, COPING, { turn: t, under: COPING });
}

// 검은 쇠 울타리: 기둥 사이에 난간만
function iron(m, pts, { tall = 1.25, bay = 2.4 } = {}) {
  if (m.lod) return;
  for (const [p, q] of runs(pts, bay)) {
    const h = m.foot(...p), k = m.foot(...q);
    railing(m, p, q, h, k, tall);
    m.box(p[0], p[1], 0.07, 0.07, h - 0.3, h + tall + 0.08, IRON); m.fence(p, q, Math.min(h, k) - 1, Math.max(h, k) + tall);
  }
}

// 네모나게 깎은 산울타리. 줄은 바깥 면이고 안쪽으로 wide만큼 두껍다
function hedge(m, pts, { tall = 1.1, wide = 0.8, skin = "bbHedge", solid = true, step = 0.9 } = {}) {
  const line = []; for (const [p, q] of runs(pts, m.lod ? 6 : step)) { const d = out(p, q, -1); if (!line.length) line.push([p, d]); else { const e = line[line.length - 1][1]; const s = [e[0] + d[0], e[1] + d[1]], l = (s[0] * s[0] + s[1] * s[1]) / 2 || 1; line[line.length - 1][1] = [s[0] / l, s[1] / l]; } line.push([q, d]); }
  const cut = [[0.04, -0.15], [0, tall * 0.35], [0.02, tall - 0.12], [0.13, tall], [wide * 0.5, tall + 0.03], [wide - 0.13, tall], [wide - 0.02, tall - 0.12], [wide, tall * 0.35], [wide - 0.04, -0.15]], e = line.length - 1;
  const rows = cut.map(([o, h], i) => line.map(([p, d], j) => { const w = o + (rnd(p[0], p[1], i) - 0.5) * 0.07; return [p[0] + d[0] * w, p[1] + d[1] * w, m.foot(...p) + h + (h > 0.2 ? (rnd(p[1], p[0], i) - 0.5) * 0.07 : 0)]; }));
  sheet(m, rows, skin);
  if (!m.lod) { m.plate(rows.map((r) => r[0]).reverse(), skin); m.plate(rows.map((r) => r[e]), skin); }
  if (solid) for (let j = 0; j < e; j++) { const p = line[j][0], h = m.foot(...p); m.fence(p, line[j + 1][0], h - 1, h + tall); }
}

// 자연석 쌓기: 크고 작은 돌을 비탈 밑에 잇대어 놓고 그 위로 덩굴을 얹는다
function rocks(m, pts, { tall = 0.8, rows = 1, green = 0.5, big = 1, back = 0 } = {}) {
  if (m.lod) return;
  for (let row = 0; row < rows; row++) for (const [p, q] of runs(pts, (0.98 + row * 0.1) * big)) {
    const c = mix(p, q, 0.5), d = out(p, q, -(0.35 + row * 0.6) * big - back), a = c[0] + d[0], b = c[1] + d[1], k = rnd(a, b), r = (0.42 + k * k * 0.62) * big, h = m.foot(a, b) + row * tall * 0.62, top = tall * (0.5 + 0.35 * k + 0.45 * rnd(b, a));
    const n = 7, ring = (s, up, seed) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + k * 6, w = r * s * (0.72 + 0.5 * rnd(a + i, b, seed)); return [a + Math.cos(t) * w, b + Math.sin(t) * w * 0.86, h + up + (rnd(a, b + i, seed) - 0.5) * 0.24 * r]; }), A = ring(1, -0.35 - row * tall * 0.62, 1), B = ring(1.02, top * 0.55, 2), C = ring(0.62, top, 3);
    for (const [lo, hi] of [[A, B], [B, C]]) for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.plate([lo[i], lo[j], hi[j], hi[i]], "bbRock"); }
    m.plate(C, "bbRock");
    if (rnd(a, b, 5) < green) shrub(m, a + d[0], b + d[1], 0.5 + 0.25 * k, h + top * 0.55);
  }
}
// 둥글게 깎은 관목
function shrub(m, a, b, r, h = m.foot(a, b), skin = "bbHedge") {
  if (!m.lod) m.lathe(a, b, [[r * 0.72, h - 0.1], [r, h + r * 0.38], [r * 0.86, h + r * 0.78], [r * 0.5, h + r * 1.02], [0, h + r * 1.08]], skin, { n: 9, smooth: true });
}

// 줄 앞(길 쪽)으로 deep만큼 깐 보도블록
function pave(m, pts, deep) {
  const line = [pts[0]]; for (const [, q] of runs(pts, 3)) line.push(q);
  sheet(m, [deep, deep / 2, -0.1].map((o) => line.map((p, i) => { const d = out(line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)], o), s = shift(p, d); return [...s, m.foot(...s) + 0.13]; })), "bbPave");
}

// 방패 무늬와 글자: 상가의 옆벽
function shield(m, a, b, h, face, tall) {
  const t = (face * Math.PI) / 180, n = [Math.cos(t), Math.sin(t)], u = [-n[1], n[0]], put = (s, z, o) => [a + u[0] * s * tall + n[0] * o, b + u[1] * s * tall + n[1] * o, h + z * tall];
  const shape = [[0, -0.6], [0.3, -0.32], [0.42, 0.05], [0.42, 0.5], [0, 0.6], [-0.42, 0.5], [-0.42, 0.05], [-0.3, -0.32]];
  m.plate(shape.map(([s, z]) => put(s, z, 0.06)), GOLD); m.plate(shape.map(([s, z]) => put(s * 0.86, z * 0.88, 0.1)), DARK);
  m.plate([[0, -0.36], [0.12, -0.05], [0.3, 0.2], [0.24, 0.34], [0.06, 0.18], [0, 0.4], [-0.06, 0.18], [-0.24, 0.34], [-0.3, 0.2], [-0.12, -0.05]].map(([s, z]) => put(s, z, 0.14)), GOLD);
}

// 상가 한 채. 앞(-b)이 길이고 a는 0에서 L까지. floors 위층의 수, from과 to는 가게가 늘어선 자리, bays 기둥 사이의 수
function mall(m, L, D, { floors = 1, first = 3.7, from, to, bays, story = 3.7, ground = "bbShop" }) {
  const top = first + 1 + floors * story + 1.1, B = rect(from, 0, to, D), w = (to - from) / bays, pierWide = 1.3, step = Math.max(0, 0 - Math.min(m.foot(from, 0), m.foot(to, 0)));
  m.solid(B, top); m.ring(B, -step - 1.5, 0, "bbPier", { blank: true });
  for (const i of [1, 2, 3]) m.wall(B[i], B[(i + 1) % 4], 0, top, "bbPanel");
  for (let f = 0; f < floors && m.lod < 2; f++) for (let i = 0; i < bays; i++) m.wall([from + (i + 0.72) * w, D + 0.03], [from + (i + 0.28) * w, D + 0.03], first + 1.5 + f * story, first + 3.3 + f * story, "bbGlass");
  // 앞: 가게 유리, 간판이 붙는 화강석 띠, 띠창과 짙은 기둥
  m.wall([from, 0.35], [to, 0.35], 0, first, ground, { n: bays * 2, u: 0 }); m.wall([from, 0], [to, 0], first, first + 1, "bbPanel"); m.cap(rect(from, 0, to, 0.35), first, DARK, { down: true });
  m.wall([from, 0.25], [to, 0.25], first + 1, top - 1.1, "bbGlass"); m.wall([from, 0], [to, 0], top - 1.1, top, "bbPanel"); m.cap(rect(from, 0, to, 0.25), first + 1, "bbPanel"); m.cap(rect(from, 0, to, 0.25), top - 1.1, DARK, { down: true });
  m.cap(B, top - 0.9, "roofGreen"); for (let i = 0; i < 4; i++) m.wall(B[(i + 1) % 4], B[i], top - 0.9, top, "bbPanel", { blank: true });
  if (m.lod > 1) return top;
  for (let i = 0; i <= bays; i++) { const a = Math.min(to - pierWide / 2, Math.max(from + pierWide / 2, from + i * w)); m.box(a, 0.1, pierWide, 0.3, first + 1, top - 1.1, "bbPier", { roof: null }); m.box(a, 0.12, 0.6, 0.46, -step - 0.5, first, "bbPier", { roof: null }); }
  if (floors > 1) m.box((from + to) / 2, 0.12, to - from, 0.3, first + 1 + story - 0.25, first + 1 + story + 0.35, "bbPier");
  if (!m.lod) { m.wash([from, 0], [to, 0], first, first + 1, "warm", { power: 0.35 }); for (let i = 0; i < bays; i++) m.pool(from + (i + 0.5) * w, -1.2, 5, 0.55); }
  for (const [a, b, p, q, h] of [[from + 8, D * 0.6, 4, 2.4, 1.7], [to - 9, D * 0.55, 3, 2.2, 1.4]]) m.box(a, b, p, q, top - 0.9, top - 0.9 + h, "louver", { roof: "roof" });
  return top;
}
const names = (m, list, h, face = -90, b = 0) => { for (const [text, a, tall, paper = null, ink = "#F6F3EA"] of list) m.sign(text, a, b, h, face, tall, { ink, paper, glow: 1.6, most: 6 }); };
// 두꺼운 차양 천
const canopy = (m, a0, a1, h, skin) => { if (!m.lod) { m.plate([[a0, 0, h + 0.55], [a0, -1.3, h], [a1, -1.3, h], [a1, 0, h + 0.55]], skin, { both: true }); both(m, [a0, -1.3], [a1, -1.3], h - 0.22, h, h - 0.22, h, skin); } };

export function arteShops(m) {
  // 서쪽 상가(2층): 서쪽 끝에 높은 계단실, 길 쪽으로 가게가 늘어선다
  { const L = 53.5; m.frame(-943, -2607.9, 53.5, -2.1, 0, 0.21); m.base = Math.max(m.foot(1, -1), m.foot(L / 2, -1), m.foot(L - 1, -1)) - 0.05;
    const top = mall(m, L, 7.5, { from: 7.6, to: L, bays: 6 }), S = rect(0, -0.25, 7.6, 7.7), H = top + 2.6;
    m.solid(S, H); m.ring(S, -3, 0, "bbPier", { blank: true }); m.wall(S[3], S[0], 0, H, "bbPanel"); m.wall(S[1], S[2], 0, H, "bbPanel"); m.wall(S[2], S[3], 0, H, "bbPanel"); m.wall(S[0], [1.4, -0.25], 0, H, "bbPanel"); m.wall([6.4, -0.25], S[1], 0, H, "bbPanel"); m.wall([1.4, -0.25], [6.4, -0.25], 0, 3.4, "door"); m.wall([1.4, -0.25], [6.4, -0.25], 3.4, H - 1.4, "bbGlass"); m.wall([1.4, -0.25], [6.4, -0.25], H - 1.4, H, "bbPanel"); m.cap(S, H, "roof");
    if (m.lod < 2) { shield(m, 0, 3.8, H - 2.7, 180, 2.3); m.sign("LOTTE CASTLE", 0, 3.8, H - 5.1, 180, 0.62, { ink: "#3A332C", glow: 0.8 }); m.sign("CASTLE PLAZA", 3.9, -0.25, H - 1.1, -90, 0.6, { ink: "#3A332C", glow: 1 }); }
    if (!m.lod) {
      names(m, [["롯데캐슬부동산", 11.6, 0.82, "#C9641F"], ["방배롯데 E.M 부동산", 19.3, 0.8, "#23569C"], ["MILLIMOOD BARBERSHOP", 27, 0.6, "#2A2320"], ["LIYO LIYO CAFETERIA", 35.2, 0.6, "#E9E3D3", "#6B2B26"], ["아늑홈", 42, 0.8, "#5A5048"], ["롯데캐슬 선운부동산", 49.4, 0.8, "#2C5A3C", "#F4E27A"]], 3.8);
      names(m, [["김수정 헤어캐슬", 13.2, 0.85, null, "#33291F"], ["유앤 PT&필라테스", 30, 0.85, null, "#264A6B"], ["음악학원", 45.4, 0.8, null, "#7A2F2B"]], 8.6);
      canopy(m, 32, 38.6, 2.75, paint("#C9C4B6")); canopy(m, 24.4, 29.6, 2.8, paint("#3A2F28"));
    } }
  // 동쪽 상가 CASTLE PLAZA(2층): 1층은 골이 진 검은 벽에 둥근 창
  { const L = 32.4; m.frame(-841.8, -2613.8, 32.4, -0.3, 0, 0.52); m.base = Math.max(m.foot(1, -1), m.foot(L - 1, -1)) - 0.05;
    const top = mall(m, L, 9.9, { from: 0, to: 22.3, bays: 3, ground: "bbRib" }), S = rect(22.3, -0.25, 31.4, 9.9), H = top + 2.4;
    m.solid(S, H); m.ring(S, -3, 0, "bbPier", { blank: true }); for (const i of [1, 2, 3]) m.wall(S[i], S[(i + 1) % 4], 0, H, "bbPanel"); m.wall(S[0], S[1], 0, 3.3, "door"); m.wall(S[0], S[1], 3.3, H - 1.9, "bbGlass"); m.wall(S[0], S[1], H - 1.9, H, "bbPier"); m.cap(S, H, "roof");
    if (m.lod < 2) { m.sign("CASTLE PLAZA", 26.8, -0.25, H - 1.35, -90, 0.8, { ink: "#EDE8DC", glow: 2 }); shield(m, 31.4, 5, H - 2.7, 0, 2.2); m.sign("LOTTE CASTLE", 31.4, 5, H - 5, 0, 0.6, { ink: "#3A332C", glow: 0.8 }); }
    if (!m.lod) {
      for (const a of [3.2, 6.4, 13.6, 16.8]) { const C = circle(0, 0, 0.62, 18), D2 = circle(0, 0, 0.5, 18); m.plate(C.map(([s, z]) => [a + s, 0.28, 1.75 + z]), STEEL); m.plate(D2.map(([s, z]) => [a + s, 0.25, 1.75 + z]), paint("#9FB6B8", MADE.glass)); }
      m.wall([9, 0.3], [11.6, 0.3], 0, 2.7, "door"); names(m, [["회복교회", 10.3, 0.85, null, "#3B3530"]], 3.8); for (const b of [2, 2.7]) m.box(-0.25, b, 0.4, 0.4, 3.6, top - 0.6, paint("#6A6C6C", MADE.metal));
      m.box(6, -0.9, 3.2, 0.42, 0.36, 0.44, paint("#6B4A35")); m.box(16, -0.9, 3.2, 0.42, 0.36, 0.44, paint("#6B4A35")); for (const a of [4.7, 7.3, 14.7, 17.3]) m.box(a, -0.9, 0.1, 0.36, -0.2, 0.36, DARK);
    } }
  // 북쪽 상가 더코어(3층): 방배천로20길에서 들어간다. 서쪽 끝은 문장이 붙은 돌벽
  { const L = 55.8; m.frame(-869.6, -2499.2, -55.8, 2.1, 0, 0.77); m.base = Math.max(m.foot(1, -1), m.foot(L / 2, -1), m.foot(L - 1, -1)) - 0.05;
    const top = mall(m, L, 7.9, { floors: 2, from: 0, to: L - 5.4, bays: 7, story: 3.5 }), S = rect(L - 2.9, -0.3, L, 8), G = rect(L - 5.4, 0.8, L - 2.9, 7.9), H = top + 1.5;
    m.solid(S, H); m.ring(S, -3, 0, "bbPier", { blank: true }); m.ring(S, 0, H, "bbPanel"); m.cap(S, H, "roof"); m.solid(G, top); m.wall(G[0], G[1], -1, 3.4, "door", { v: 1 }); m.wall(G[0], G[1], 3.4, top, "bbGlass"); m.wall(G[2], G[3], -1, top, "bbPanel"); m.cap(G, top, "roof");
    if (m.lod < 2) { shield(m, L, 3.9, H - 2.5, 0, 2.3); m.sign("LOTTE CASTLE", L, 3.9, H - 4.9, 0, 0.62, { ink: "#3A332C", glow: 0.8 }); }
    if (!m.lod) { names(m, [["캐슬제이부동산", 4, 0.85, "#22365E", "#F2C33A"], ["HAIR PALACE BARBER SHOP", 24.6, 0.6, "#2E3338"], ["ORGA DREAM BEAUTY", 40, 0.6, "#EDE8E4", "#5B4A6A"], ["더코어", 47.4, 0.8, null, "#3A332C"]], 3.8); canopy(m, 20.8, 26.6, 2.8, paint("#2E8C8C")); } }
}

// 문주: 화강석 네모 틀 위에 글자를 세운다. a는 문을 따라, -b가 바깥
function castle(m, L, { deep = 2, tall = 6.4, beam = 1.35, wide = 1.9, hut, lanes }) {
  for (const a of [wide / 2, L - wide / 2]) { const R = rect(a - wide / 2, -deep / 2, a + wide / 2, deep / 2); m.ring(R, -2, tall, "bbGate"); m.solid(R, tall); }
  m.prism(rect(0, -deep / 2, L, deep / 2), tall - beam, tall, "bbGate", COPING, { under: PALE });
  if (m.lod > 1) return;
  for (const [f, b] of [[-90, -deep / 2 + 0.35], [90, deep / 2 - 0.35]]) { for (const [t, s] of [["LOTTE", -1], ["CASTLE", 1]]) m.sign(t, L / 2 + s * (f < 0 ? 2.9 : -2.9), b, tall + 0.05, f, 1.4, { ink: "#4A423A", glow: 1.4, out: 0 }); if (!m.lod) shield(m, L / 2, b, tall + 0.8, f, 1.15); }
  // 경비실: 짙은 유리를 두른 낮은 집
  const [h0, h1, d0, d1] = hut, R = rect(h0, d0, h1, d1); m.ring(R, -1.5, 1.05, "bbGate", { blank: true }); m.ring(R, 1.05, 2.45, "bbGlass", { n: 2 }); m.prism(rect(h0 - 0.4, d0 - 0.4, h1 + 0.4, d1 + 0.4), 2.45, 3.35, "bbPier", "roof", { under: DARK }); m.solid(R, 3.3);
  if (m.lod) return;
  m.sign("방배 롯데캐슬 아르떼", (h0 + h1) / 2, d0 - 0.4, 2.65, -90, 0.42, { ink: "#F0EBDD", glow: 2, most: 6 });
  for (const a of lanes) { m.box(a, 1.4, 0.7, 5, -0.4, 0.16, PALE); m.box(a, 0.4, 0.34, 0.5, 0.16, 1.15, WHITE); m.rod([a, 0.4, 1], [a + 0.5, 0.4, 3.6], 0.045, WHITE); m.box(a, -0.7, 0.36, 0.3, 0.16, 1.5, BLACK); m.solid(rect(a - 0.35, -1.1, a + 0.35, 3.9), 1.1); }
  m.wash([0, -deep / 2], [L, -deep / 2], tall - beam, tall, "warm", { power: 0.7 }); for (const a of [L * 0.3, L * 0.6]) m.pool(a, 0, 8, 0.9);
}

// 길가의 회색 쇠 난간: 가로대 셋
function guard(m, pts) {
  if (!m.lod) for (const [p, q] of runs(pts, 2)) { const h = m.foot(...p) + 0.12, k = m.foot(...q) + 0.12; for (const y of [0.32, 0.58, 0.86]) both(m, p, q, h + y, h + y + 0.06, k + y, k + y + 0.06, RAIL); m.box(p[0], p[1], 0.09, 0.09, h - 0.3, h + 0.98, RAIL); m.fence(p, q, Math.min(h, k) - 1, Math.max(h, k) + 0.95); }
}

// 지하 주차장으로 내려가는 길: 돌 난간벽 위에 둥근 유리 지붕을 씌웠다
function ramp(m, P) {
  const L = P([[-932.5, -2565.2], [-940.5, -2563.4], [-946.4, -2558.6], [-949, -2551.4]]), wide = 6.4, h = m.foot(...L[0]), side = (i, s) => shift(L[i], out(L[Math.max(0, i - 1)], L[Math.min(3, i + 1)], (s * wide) / 2));
  for (let i = 0; i < 3; i++) {
    for (const [p, q] of [[side(i, 1), side(i + 1, 1)], [side(i + 1, -1), side(i, -1)]]) { m.wall(p, q, h - 1.5, h + 1, "bbWall"); m.wall(q, p, h - 1.5, h + 1, "bbWall"); m.fence(p, q, h - 2, h + 3); }
    const ring = [side(i, 1), side(i + 1, 1), side(i + 1, -1), side(i, -1)]; m.cap(ring, h + 0.12, paint("#3B3C3D")); m.vault(L[i], L[i + 1], wide + 0.2, h + 1, 2.3, "clear", { under: "clear", n: 8 });
  }
  const at = (i, k) => { const a = side(i, 1), b = side(i, -1), t = k / 8, r = Math.sin(t * Math.PI); return [...mix(a, b, t), h + 1 + 2.25 * r]; }, arch = (i) => [[...side(i, 1), h], ...Array.from({ length: 9 }, (_, k) => at(i, k)), [...side(i, -1), h]];
  m.plate(arch(3), "bbWall", { both: true }); m.plate(arch(1), BLACK, { both: true }); // 안쪽은 어둡다
}

export function arteGates(m) {
  m.frame(-884.9, -2604.4, 22.8, -1.1, 0, 0.3); m.base = m.foot(10, 0); castle(m, 22.8, { hut: [17, 20.6, -2.6, 2.6], lanes: [9.8] });
  m.frame(-856.6, -2482.2, 0.3, -16.8, 0, 0.6); m.base = m.foot(6, 0); castle(m, 16.8, { tall: 6.2, wide: 1.6, hut: [10.4, 14.6, -1.4, 2.4], lanes: [5.6] });
  // 남문 동쪽: 분홍 화강석 이름 벽, 둥근 관목과 기운 소나무
  const P = world(m, -853, -2612), [p, q] = P([[-856.6, -2610.8], [-850.6, -2611]]), h = Math.min(m.foot(...p), m.foot(...q)), d = out(p, q, -0.6), R = [p, q, shift(q, d), shift(p, d)];
  m.ring(R, h - 0.6, h + 2.3, "bbWall"); m.cap(R, h + 2.3, COPING); m.solid(R, h + 2.3); m.sign("LOTTE CASTLE", 0, 1.05, h + 1.05, -90, 0.42, { ink: "#4A3A30", glow: 0.6, most: 5 }); shield(m, -0.1, 1.05, h + 1.85, -92, 0.5);
  for (const [x, y, r] of [[-860.6, -2612.2, 0.9], [-858.8, -2613.4, 1.05], [-856.7, -2612.7, 0.8], [-854.7, -2613.6, 1.1], [-852.5, -2612.8, 0.9], [-850.4, -2613.4, 1], [-848.4, -2612.6, 0.8], [-859.8, -2610.4, 0.8]]) shrub(m, ...P([[x, y]])[0], r);
  rocks(m, P([[-861.4, -2614], [-849, -2614.7]]), { tall: 0.5, green: 0 });
  for (const [x, y, t, k] of [[-859.5, -2609, 7.5, 3], [-849, -2609.6, 8.5, 3], [-845.6, -2607.6, 9, 3], [-853.5, -2608.4, 7, 4], [-888, -2597, 7, 3], [-885.8, -2599.4, 6.4, 3]]) m.tree(...P([[x, y]])[0], t, k);
}

// 단지 둘레. 서쪽 절반
export function arteWest(m) {
  if (m.lod > 1) return;
  const P = world(m, -900, -2540), T = (list) => { for (const [x, y, t, k] of list) m.tree(...P([[x, y]])[0], t, k); };
  // 서초대로2길: 담과 쇠 난간, 안쪽에 산울타리
  parapet(m, P([[-855.2, -2402], [-855.9, -2440], [-857.2, -2480.5]])); hedge(m, P([[-853.9, -2404], [-854.5, -2440], [-855.6, -2478]]), { tall: 0.8, wide: 0.7, solid: false });
  // 방배천로20길 서쪽: 낮은 돌과 깎은 산울타리
  const W = P([[-940.5, -2494.2], [-962, -2493.4], [-982, -2492.8]]); rocks(m, W, { tall: 0.75 }); hedge(m, W.map(([a, b]) => [a, b - 1.25]), { tall: 1.25 });
  // 서쪽 큰길: 담 없이 비탈진 녹지, 앞에 산울타리 뒤에 낮은 쇠 울타리
  const E = P([[-985.6, -2497], [-986.6, -2540], [-987.6, -2590]]); hedge(m, E, { tall: 0.75, wide: 1.1 }); iron(m, E.map(([a, b]) => [a + 4.4, b]), { tall: 1.1 });
  // 남서 모퉁이: 돌 위의 둥근 산울타리, 그 옆 길가
  const C = P([[-987.8, -2593], [-987.2, -2599], [-984, -2603.4], [-978, -2605.6], [-957.5, -2607.4]]); rocks(m, C, { tall: 0.5, green: 0 }); hedge(m, C.map(([a, b], i) => [a + (i < 3 ? 1 : 0), b + (i > 1 ? 1 : 0)]), { tall: 1.3, wide: 1.4 });
  // 남문과 동쪽 상가 사이, 상가 서쪽
  hedge(m, P([[-848, -2611.2], [-842.6, -2611.4]]), { tall: 1.2 }); iron(m, P([[-849, -2609.8], [-842.4, -2610]]));
  // 방배천로18길과 20길: 보도 가장자리의 난간과, 가게 앞까지 깔린 보도블록
  guard(m, P([[-957, -2610], [-943, -2610.8], [-920, -2612], [-893.5, -2613.4]])); guard(m, P([[-860, -2614.9], [-842, -2615.4], [-823.5, -2615.8]])); guard(m, P([[-816, -2616], [-803, -2616.5]])); guard(m, P([[-871.5, -2493.5], [-900, -2492.4], [-926, -2491.7]]));
  pave(m, P([[-943, -2607.9], [-889.5, -2610], [-885, -2610.4], [-882.6, -2604.6]]), 3); pave(m, P([[-842, -2613.7], [-809, -2614]]), 1.7); pave(m, P([[-869.6, -2499.2], [-925.4, -2497.1]]), 4.6);
  if (m.lod < 2) ramp(m, P);
  // 남쪽 동 앞의 가게 뒤 산울타리
  hedge(m, P([[-934, -2597.6], [-890, -2599.4]]), { tall: 0.9, wide: 0.7 });
  T([[-983.4, -2503, 9, 4], [-984, -2512, 10, 0], [-983.2, -2521, 8, 3], [-984.4, -2531, 10, 0], [-983.6, -2541, 9, 4], [-984.8, -2551, 9, 3], [-984.4, -2561, 11, 0], [-985.4, -2571, 9, 4], [-984.6, -2581, 9, 3], [-984.4, -2593, 8, 4], [-976, -2601.5, 8, 3], [-966, -2603.6, 8, 0], [-978, -2497, 8, 0], [-968, -2497.4, 9, 4], [-956, -2497.6, 8, 3], [-946, -2498, 8, 0], [-862.4, -2499.6, 9, 4], [-866, -2501.4, 8, 0], [-852.2, -2412, 8, 3], [-852.6, -2430, 9, 4], [-853, -2446, 8, 0], [-853.6, -2462, 8, 3]]);
}

// 북쪽 담(방배천로24길)과 그 모퉁이
export function arteNorth(m) {
  if (m.lod > 1) return;
  const P = world(m, -815, -2394);
  parapet(m, P([[-826, -2393.2], [-852, -2392.6], [-855, -2396], [-855.2, -2402]])); parapet(m, P([[-778, -2395.4], [-786, -2393.9], [-799, -2393.7]]));
  const R = P([[-799.4, -2393.7], [-825.6, -2393.2]]); rocks(m, R, { tall: 0.8, rows: 2, green: 0.7 }); hedge(m, R.map(([a, b]) => [a, b - 2]), { tall: 0.9 });
  for (const [x, y, t, k] of [[-849, -2395.6, 8, 3], [-838, -2394.8, 9, 4], [-822, -2397.6, 8, 0], [-812, -2397.4, 9, 3], [-803, -2397.8, 8, 4], [-791, -2395.6, 8, 0], [-782, -2397, 9, 3]]) m.tree(...P([[x, y]])[0], t, k);
}

// 동쪽 절반: 서초대로4길의 자연석과 산울타리, 청두곶길, 햇님어린이공원과 닿는 울타리
export function arteEast(m) {
  if (m.lod > 1) return;
  const P = world(m, -750, -2490), T = (list) => { for (const [x, y, t, k] of list) m.tree(...P([[x, y]])[0], t, k); };
  const A = P([[-699.4, -2539], [-708.6, -2518.4], [-730.6, -2472.4], [-754.6, -2427.4], [-769.4, -2401.4], [-777, -2396]]), back = (d) => A.map((p, i) => shift(p, out(A[Math.max(0, i - 1)], A[Math.min(A.length - 1, i + 1)], -d)));
  rocks(m, A, { tall: 0.85, green: 0.55 }); hedge(m, back(1.3), { tall: 1.45, wide: 1 }); iron(m, back(2.7), { tall: 1.4 });
  const S = P([[-753.4, -2576], [-721, -2558.6], [-701, -2547.4], [-699.4, -2539]]); rocks(m, S, { tall: 0.45, green: 0 }); hedge(m, S.map((p, i) => shift(p, out(S[Math.max(0, i - 1)], S[Math.min(3, i + 1)], -0.9))), { tall: 1.2 });
  // 공원 쪽
  const K = P([[-797.6, -2613.6], [-797, -2575.6], [-754, -2575]].reverse()); iron(m, K, { tall: 1.4 }); hedge(m, K.map((p, i) => shift(p, i ? (i < 2 ? [-0.6, 0.6] : [-0.6, 0]) : [0, 0.6])), { tall: 1.2, wide: 0.7, solid: false });
  iron(m, P([[-808.8, -2613.6], [-798, -2613.8]]), { tall: 1.3 });
  T([[-771, -2407, 9, 0], [-763, -2420, 10, 4], [-756, -2433, 9, 3], [-749, -2446, 10, 0], [-741, -2461, 9, 4], [-733, -2476, 10, 0], [-725.6, -2491, 9, 3], [-718, -2506, 10, 0], [-712, -2519, 9, 4], [-704.6, -2534, 10, 0], [-705, -2545, 8, 3], [-717, -2552.6, 9, 4], [-730, -2560, 9, 0], [-744, -2567.6, 9, 3]]);
  // 햇님어린이공원: 붉은 벽돌 마당, 하얀 둥근 그늘막 셋, 길가의 쇠 난간
  const [[x0, y0], [x1, y1]] = P([[-793, -2614.4], [-764, -2592]]); court(m, x0, y0, x1, y1, "bbBrick", { step: 3.6, lift: 0.07 });
  for (const [x, y] of [[-790, -2598], [-792, -2602.4], [-787.4, -2602.2]]) { const [a, b] = P([[x, y]])[0], h = m.foot(a, b); m.column(a, b, 0.07, h - 0.3, h + 2.7, STEEL); if (m.lod < 2) { m.lathe(a, b, [[2, h + 2.45], [1.1, h + 2.85], [0, h + 3.15]], WHITE, { n: 16, smooth: true }); m.lathe(a, b, [[0, h + 3.1], [1.1, h + 2.8], [2, h + 2.4]], WHITE, { n: 16, dim: 0.3 }); } }
  T([[-794.4, -2612, 9, 0], [-794.6, -2606, 8, 0], [-794.4, -2590, 9, 4], [-793, -2581, 9, 0], [-756.4, -2582, 9, 3], [-756.6, -2589, 9, 3], [-756.4, -2596, 9, 3], [-756.8, -2603, 9, 3], [-757, -2610, 8, 3], [-783, -2612.6, 7, 0], [-772, -2612.8, 7, 0], [-768, -2580, 8, 0]]);
  hedge(m, P([[-759.4, -2615], [-754.8, -2610], [-754.4, -2579]]), { tall: 0.7, wide: 1.4 });
}

// ── 디에이치방배 ── 상가 두 줄(서쪽은 도구로 모퉁이가 4층, 동쪽은 옥상 정원을 인 낮은 상가), 그 사이를 잇는 굽은 지붕, 문주와 주차장 들머리, 큰길 어귀의 자연석 뜰
const FROST = paint("#DDE7E6", MADE.glass), SNOW = paint("#E4E4E0", MADE.stone), COAL = paint("#26282B", MADE.stone);

// 상가의 한 토막. face는 길에서 볼 때 왼쪽에서 오른쪽으로 가는 앞면, back은 거기서 이어 돌아오는 뒷면. lawn이면 옥상이 유리 난간을 두른 정원이다
function arcade(m, face, back, { floors, story = 4.2, bay = 5.6, lawn = false, skin = "hbStone" }) {
  const ring = [...face, ...back], feet = ring.map((p) => m.foot(...p)), base = Math.max(...face.map((p) => m.foot(...p))), low = Math.min(...feet) - 1.5, top = base + 4.8 + (floors - 1) * story + 1.2;
  m.solid(ring, top);
  for (let i = face.length - 1; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; m.wall(p, q, low, top, skin); if (long(p, q) > 7 && m.lod < 2) for (let f = 0; f < floors; f++) { const d = out(p, q, 0.04), y = base + 0.9 + f * story; m.wall(shift(mix(p, q, 0.14), d), shift(mix(p, q, 0.86), d), y, y + 2.5, "hbGlass"); } }
  for (const [p, q] of runs(face, bay)) {
    const d = out(p, q, -0.4), r = shift(p, d), s = shift(q, d), h = Math.min(m.foot(...p), m.foot(...q)), one = base + 4;
    m.wall(r, s, h - 0.6, one, "hbShop", { n: 2, m: Math.max(1, Math.round((one - h) / 4.2)), v: 0.6 });
    if (floors > 1) m.wall(r, s, one + 0.9, top - 1.2, "hbGlass");
    m.wall(p, q, one, one + 0.9, skin); m.wall(p, q, top - 1.2, top, skin);
    if (m.lod > 1) continue;
    m.plate([[...r, one], [...s, one], [...q, one], [...p, one]], DARK, { dim: 0.3 }); m.plate([[...r, top - 1.2], [...s, top - 1.2], [...q, top - 1.2], [...p, top - 1.2]], DARK, { dim: 0.3 });
    const t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, put = (k, w, z, a, b, skin) => { const c = shift(mix(p, q, k), out(p, q, -z / 2 + 0.04)); m.box(c[0], c[1], w, z, a, b, skin, { turn: t, roof: null }); };
    put(0, 0.95, 0.5, low, top - 1.1, skin);
    if (!m.lod) { if (floors > 1) for (const k of [0.3, 0.42, 0.54, 0.66]) put(k, 0.12, 0.42, one + 0.9, top - 1.2, COAL); m.wash(p, q, one, one + 0.9, "warm", { power: 0.3 }); const c = shift(mix(p, q, 0.5), out(p, q, 1.4)); m.pool(c[0], c[1], 5, 0.5); }
  }
  m.cap(ring, top - 0.7, lawn ? "roofGreen" : "roof"); if (m.lod < 2) ring.forEach((p, i) => m.wall(ring[(i + 1) % ring.length], p, top - 0.7, top, skin, { blank: true }));
  if (lawn && m.lod < 2) for (const [p, q] of runs(face, 2.4)) { const d = out(p, q, -0.25), a = shift(p, d), b = shift(q, d); both(m, a, b, top, top + 1.5, top, top + 1.5, FROST); if (!m.lod) m.box(a[0], a[1], 0.05, 0.05, top, top + 1.55, STEEL); }
  return top;
}
// 앞면 위의 글자. k는 p에서 q로 간 만큼
const board = (m, p, q, k, h, tall, text, more = {}) => { const [a, b] = mix(p, q, k), n = out(p, q, 1); m.sign(text, a, b, h, (Math.atan2(n[1], n[0]) * 180) / Math.PI, tall, { ink: "#F4F1E8", glow: 1.8, most: 7, ...more }); };

export function dhShopsWest(m) {
  const P = world(m, -640, -2310), A = P([[-640, -2293.2], [-678.5, -2298.4], [-687, -2302.5], [-690.7, -2307], [-692.3, -2371.5]]), B = P([[-564.4, -2293.1], [-576.3, -2284.6], [-640, -2293.2]]);
  arcade(m, A, P([[-681, -2356.7], [-680, -2319], [-668.8, -2314], [-640, -2301.5]]), { floors: 4 }); arcade(m, B, P([[-640, -2300.5], [-612.5, -2298.8], [-604, -2293.5], [-595, -2298], [-579.5, -2308.5]]), { floors: 3 });
  if (m.lod < 2) { pave(m, A, 5.5); pave(m, B, 5.5); }
  if (m.lod) return;
  const floor = (F) => Math.max(...F.map((p) => m.foot(...p))) + 4.1;
  for (const [i, k, t, paper] of [[3, 0.1, "방배온누리약국", "#2E7D4F"], [3, 0.34, "메가MGC커피", "#F2C230"], [3, 0.58, "이마트에브리데이", "#E9B92C"], [3, 0.84, "아이디헤어", "#3A3634"], [0, 0.3, "몬안베띠", "#5A3A2C"], [0, 0.7, "던킨", "#E9742B"]]) board(m, A[i], A[i + 1], k, floor(A), 0.72, t, { paper });
  board(m, B[1], B[2], 0.12, floor(B), 0.72, "CU", { paper: "#6B3FA0" }); board(m, B[1], B[2], 0.5, floor(B), 0.72, "디에이치 부동산", { paper: "#2C4C7A" });
}
export function dhShopsEast(m) {
  const P = world(m, -455, -2265), C = P([[-450, -2259.4], [-456, -2261.9], [-520.6, -2274.7], [-530.4, -2308]]), D = P([[-375, -2263.1], [-384, -2243.5], [-393.5, -2240.2], [-412.5, -2245.6], [-438, -2254.4], [-450, -2259.4]]);
  arcade(m, C, P([[-529, -2309.4], [-518, -2290], [-503, -2282.3], [-483, -2279.5], [-470, -2270.6], [-462.7, -2274.6], [-450, -2271.5]]), { floors: 2 });
  if (m.lod < 2) { pave(m, C, 5.5); pave(m, D, 5.5); }
  const top = arcade(m, D, P([[-450, -2271.5], [-445.2, -2270], [-437, -2262], [-415, -2260], [-398, -2252.7], [-392.1, -2250.2], [-384, -2267.1]]), { floors: 1, lawn: true });
  if (m.lod < 2) for (const [x, y, t] of [[-389, -2246, 5], [-404, -2247.6, 6], [-419, -2253, 5], [-430, -2256.5, 6]]) m.tree(...P([[x, y]])[0], t, 3, top - 0.7);
  if (!m.lod) { board(m, D[2], D[3], 0.5, top - 0.9, 0.62, "H PLACE", {}); board(m, C[1], C[2], 0.4, top - 1, 0.62, "에이치플레이스", {}); }
  // 두 상가 사이의 광장을 도는 굽은 지붕
  const arc = P(Array.from({ length: 15 }, (_, i) => { const t = Math.PI * (1.02 + (0.94 * i) / 14); return [-543 + Math.cos(t) * 24.5, -2282 + Math.sin(t) * 15]; })), h = Math.max(...arc.map((p) => m.foot(...p))) + 5.2, inner = arc.map((p, i) => shift(p, out(arc[Math.max(0, i - 1)], arc[Math.min(14, i + 1)], 3.6)));
  const edge = (line, y) => line.map(([a, b]) => [a, b, y]);
  sheet(m, [edge(arc, h), edge(arc, h + 1.7), edge(inner, h + 1.7), edge(inner, h), edge(arc, h)], SNOW); m.plate([[...arc[0], h], [...inner[0], h], [...inner[0], h + 1.7], [...arc[0], h + 1.7]], SNOW, { both: true }); m.plate([[...arc[14], h], [...inner[14], h], [...inner[14], h + 1.7], [...arc[14], h + 1.7]], SNOW, { both: true });
  if (m.lod > 1) return;
  for (let i = 1; i < 14; i += 3) { const c = mix(arc[i], inner[i], 0.5), g = m.foot(...c); m.column(c[0], c[1], 0.24, g - 0.4, h, STEEL); m.solid(rect(c[0] - 0.25, c[1] - 0.25, c[0] + 0.25, c[1] + 0.25), h); if (!m.lod) m.pool(c[0], c[1], 6, 0.6); }
}

// 흰 화강석 문틀: p에서 q까지 길을 가로지른다(바깥에서 볼 때 왼쪽에서 오른쪽). 안쪽으로 deep만큼 깊고 윗보의 앞에 글자를 붙인다
function portal(m, p, q, { deep = 5, tall = 5.4, beam = 1.3, leg = 1, text = null, size = 0.8 }) {
  const n = out(p, q, 1), t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, h = Math.max(m.foot(...p), m.foot(...q)), l = long(p, q), at = (s, b) => { const c = mix(p, q, s / l); return [c[0] - n[0] * b, c[1] - n[1] * b]; };
  for (const s of [leg / 2, l - leg / 2]) { const c = at(s, deep / 2), R = m.box(c[0], c[1], leg, deep, h - 3, h + tall - beam, "hbStone", { turn: t, roof: null }); m.solid(R, h + tall); }
  const c = at(l / 2, deep / 2); m.box(c[0], c[1], l + 0.5, deep + 0.4, h + tall - beam, h + tall, "hbStone", { turn: t, roof: SNOW, under: PALE });
  if (m.lod > 1) return h;
  if (text) board(m, p, q, 0.5, h + tall - beam * 0.78, size, text, { ink: "#2B2A28", glow: 1.2, out: 0.24 });
  if (!m.lod) { const g = at(l / 2, deep / 2); m.pool(g[0], g[1], 8, 0.9); m.wash(at(leg, 0), at(l - leg, 0), h + tall - beam, h + tall, "warm", { power: 0.6 }); }
  return h;
}
// 나란히 선 화강석 기둥
const posts = (m, pts, tall, gap = 3.4) => { for (const [p, q] of runs(pts, gap)) { const h = m.foot(...p), t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, R = m.box(p[0], p[1], 0.7, 1.1, h - 0.6, h + tall, "hbStone", { turn: t }); m.solid(R, h + tall); } };
// 길가의 옹벽: 콘크리트 판에 줄눈과 구멍. 위에 유리 난간을 두기도 한다
function bank(m, pts, tall, { rail = false, thick = 0.5 } = {}) {
  for (const [p, q] of runs(pts, 4)) { const d = out(p, q, -thick), r = shift(p, d), s = shift(q, d), h = m.foot(...p), k = m.foot(...q); m.wall(p, q, h - 1, h + tall, "hbBank", { lowB: k - 1, highB: k + tall }); m.wall(s, r, k - 1, k + tall, "hbBank", { lowB: h - 1, highB: h + tall }); m.plate([[...p, h + tall], [...q, k + tall], [...s, k + tall], [...r, h + tall]], SNOW); if (rail && !m.lod) both(m, r, s, h + tall, h + tall + 1.1, k + tall, k + tall + 1.1, FROST); m.fence(p, q, Math.min(h, k) - 1, Math.max(h, k) + tall + 1); }
}

export function dhGates(m) {
  const P = world(m, -640, -2500);
  { const [p, q] = P([[-688.6, -2369.8], [-685.4, -2380.6]]); portal(m, p, q, { deep: 9, tall: 4.6, text: "THE H", size: 0.7 }); posts(m, P([[-693.6, -2374.4], [-690.6, -2370.6], [-684, -2362.4]]), 4.2); }
  { const [p, q] = P([[-576.4, -2631.6], [-570.2, -2645.4]]); portal(m, p, q, { deep: 11, tall: 6.2, beam: 1.5, leg: 1.2, text: "THE H BANGBAE", size: 0.9 }); }
  { const [p, q] = P([[-374.6, -2286.4], [-378.6, -2276.8]]); portal(m, p, q, { deep: 12, tall: 4.4, text: "THE H", size: 0.7 }); posts(m, P([[-371.4, -2275], [-374.6, -2267.6]]), 3.4, 2.6); }
  { const [p, q] = P([[-250.4, -2495.6], [-254.2, -2485.8]]); portal(m, p, q, { deep: 10, tall: 4.8, text: "THE H", size: 0.7 }); }
}

export function dhWest(m) {
  if (m.lod > 1) return;
  const P = world(m, -640, -2500), T = (list) => { for (const [x, y, t, k] of list) m.tree(...P([[x, y]])[0], t, k); };
  // 도구로: 모퉁이 문 남쪽으로 이어지는 옹벽과 그 위의 비탈 뜰
  const W = P([[-689, -2386], [-672, -2425], [-655, -2466], [-645, -2490]]); bank(m, W, 1.7); hedge(m, W.map(([a, b]) => [a + 1.4, b]), { tall: 2.5, wide: 1.4, solid: false, step: 1.8 });
  // 큰길 어귀 양쪽의 자연석 뜰
  rocks(m, P([[-641, -2500], [-637.5, -2512], [-633, -2517.5], [-618, -2510.5], [-604, -2503.4]]), { tall: 1.15, rows: 3, green: 0.7, big: 1.5, back: 1.6 }); rocks(m, P([[-600, -2516], [-614, -2522.6], [-627.6, -2529.6], [-627, -2536], [-620, -2552]]), { tall: 1.15, rows: 3, green: 0.7, big: 1.5, back: 1.6 });
  // 남쪽 옹벽과 문주 사이, 그 아래의 큰 돌
  const V = P([[-610.2, -2564.5], [-598.2, -2590.5], [-583.2, -2620.5], [-577.4, -2628.4]]); bank(m, V, 3.6, { rail: true });
  const R = P([[-566, -2650], [-553, -2674], [-540, -2700], [-526, -2728], [-515, -2751]]); rocks(m, R, { tall: 1.1, rows: 1, green: 0.4, big: 1.5 }); iron(m, R.map(([a, b]) => [a + 2.8, b + 1.4]), { tall: 1.3 });
  T([[-643, -2482, 9, 3], [-635, -2503, 8, 3], [-626, -2508, 9, 3], [-615, -2503.6, 8, 3], [-606, -2521.6, 8, 3], [-617, -2529.6, 9, 3], [-618, -2541, 8, 3], [-610, -2556, 9, 0], [-684, -2392, 9, 3], [-676, -2408, 8, 0], [-668, -2424, 9, 3], [-661, -2441, 8, 4], [-654, -2457, 9, 0], [-598, -2589, 8, 0], [-590, -2605, 9, 3], [-560, -2656, 9, 3], [-550, -2673, 8, 4], [-541, -2690, 9, 0], [-532, -2708, 9, 3], [-523, -2726, 8, 4], [-515, -2743, 9, 0]]);
}
export function dhEast(m) {
  if (m.lod > 1) return;
  const P = world(m, -290, -2430), T = (list) => { for (const [x, y, t, k] of list) m.tree(...P([[x, y]])[0], t, k); };
  // 방배중앙로로 나가는 어귀의 돌 뜰
  rocks(m, P([[-322, -2377.4], [-308, -2370.4], [-301, -2375], [-296, -2385]]), { tall: 1.15, rows: 3, green: 0.6, big: 1.5, back: 1.2 }); rocks(m, P([[-317.4, -2343], [-314.6, -2350], [-317, -2356.4], [-330, -2362.8]]), { tall: 1.15, rows: 3, green: 0.6, big: 1.5, back: 1.2 });
  // 방배중앙로를 따라 낮은 산울타리와 나무
  const N = P([[-318.6, -2342], [-336, -2310], [-352, -2281]]); hedge(m, N, { tall: 0.8, wide: 1.2, step: 1.8 });
  const E = P([[-257, -2473], [-276, -2430], [-294, -2389]]); hedge(m, E, { tall: 0.8, wide: 1.2, step: 1.8 }); hedge(m, P([[-196, -2590], [-220, -2543], [-243, -2500]]), { tall: 0.8, wide: 1.2, step: 1.8 });
  T([[-341, -2307, 9, 3], [-334, -2320, 8, 0], [-327, -2333, 9, 3], [-324, -2371.6, 9, 3], [-312, -2378, 8, 3], [-303, -2383, 9, 3], [-326, -2354, 9, 3], [-299, -2394, 8, 0], [-293, -2407, 9, 4], [-287, -2420, 9, 0], [-281, -2433, 8, 0], [-275, -2447, 9, 4], [-267, -2462, 9, 3], [-248, -2503, 9, 3], [-241, -2517, 8, 0], [-234, -2531, 9, 4], [-227, -2545, 9, 3], [-220, -2559, 9, 0], [-213, -2573, 8, 3], [-206, -2587, 9, 3]]);
}

// ── 래미안원페를라 ── 동광로를 따라 한 층짜리 상가 두 채(벽돌을 엇쌓은 띠), 지하 주차장 들머리마다 놓인 길고 낮은 지붕의 문주
export function opShops(m) {
  const P = world(m, -560, -1650), A = P([[-553, -1649.1], [-556.5, -1639.6], [-564, -1639.6], [-593.5, -1652.1], [-605.2, -1660.1], [-602.5, -1667.1]]), B = P([[-497.5, -1615.6], [-500.5, -1605.9], [-534.7, -1620.4], [-528, -1639.9]]);
  const a = arcade(m, A, P([[-597, -1663.1], [-589, -1660.1], [-573.5, -1656.6], [-559.5, -1653.1]]), { floors: 1, bay: 6, skin: "opBrick" }), b = arcade(m, B, P([[-521, -1635.1], [-513.2, -1631.1], [-514.5, -1623.1]]), { floors: 1, bay: 6, skin: "opBrick" });
  if (m.lod) return;
  for (const [i, k, t, paper] of [[2, 0.1, "원페를라부동산", "#2C4C7A"], [2, 0.32, "동광 세탁", "#D8CBB4"], [2, 0.54, "꽃집", "#E9A5B0"], [2, 0.78, "휴대폰", "#2B6FC4"], [3, 0.5, "메가MGC커피", "#F2C230"], [4, 0.5, "크루아상", "#B4672E"]]) board(m, A[i], A[i + 1], k, a - 1.55, 0.66, t, { paper });
  for (const [k, t, paper] of [[0.16, "공인중개사", "#E0A92B"], [0.42, "분식", "#C93B2C"], [0.7, "미용실", "#3A3634"]]) board(m, B[1], B[2], k, b - 1.55, 0.66, t, { paper });
}
// 길게 누운 지붕: p에서 q까지(바깥에서 볼 때 왼쪽에서 오른쪽). 왼쪽 끝은 이름을 새긴 벽, 가운데 두 기둥 사이로 차가 내려간다
function eaves(m, p, q, { deep = 5, tall = 4.7, flip = false }) {
  const n = out(p, q, 1), t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, l = long(p, q), h = Math.max(m.foot(...p), m.foot(...q)), at = (s, b) => { const c = mix(p, q, (flip ? l - s : s) / l); return [c[0] - n[0] * b, c[1] - n[1] * b]; }, c = at(l / 2, deep / 2);
  m.box(c[0], c[1], l, deep, h + tall - 0.7, h + tall, "hbStone", { turn: t, roof: PALE, under: PALE });
  const w = at(3.2, deep / 2), R = m.box(w[0], w[1], 6, 0.6, h - 1.5, h + tall - 0.7, "opWall", { turn: t, roof: null }); m.solid(R, h + tall);
  if (m.lod > 1) return;
  for (const [s, o] of [[l * 0.36, 0.7], [l * 0.36, deep - 0.7], [l * 0.62, 0.7], [l * 0.62, deep - 0.7], [l - 0.8, deep / 2]]) { const d = at(s, o), Q = m.box(d[0], d[1], 0.8, 0.8, h - 1.5, h + tall - 0.7, "opWall", { turn: t, roof: null }); m.solid(Q, h + tall); }
  const e = at(3.2, deep / 2 - 0.3); for (const [k, text] of [[2.4, "ONE"], [1.7, "PERLA"]]) m.sign(text, e[0], e[1], h + k, (Math.atan2(n[1], n[0]) * 180) / Math.PI, 0.6, { ink: "#4A3C30", glow: 1, most: 4 });
  if (!m.lod) { m.wash(at(0, 0), at(l, 0), h + tall - 0.7, h + tall, "warm", { power: 0.5 }); for (const s of [l * 0.25, l * 0.5, l * 0.8]) { const g = at(s, deep / 2); m.pool(g[0], g[1], 7, 0.8); } }
}
export function opGates(m) {
  const P = world(m, -430, -1760);
  for (const [p, q, more] of [[[-453.6, -1663], [-467.4, -1635.4], {}], [[-466.5, -1807], [-437, -1792.4], {}], [[-377.6, -1848.6], [-389.4, -1822], { flip: true }], [[-366.4, -1812.6], [-353.6, -1839.8], { flip: true }]]) { const [a, b] = P([p, q]); eaves(m, a, b, more); }
  // 모퉁이의 화강석 이름 벽
  const [a, b] = P([[-384.6, -1802.4], [-392.6, -1788.6]]).reverse(), h = Math.min(m.foot(...a), m.foot(...b)), d = out(a, b, -0.6), R = [a, b, shift(b, d), shift(a, d)]; m.ring(R, h - 1, h + 1.5, "hbStone"); m.cap(R, h + 1.5, PALE); m.solid(R, h + 1.5); if (m.lod < 2) board(m, a, b, 0.5, h + 0.7, 0.62, "ONE PERLA", { ink: "#E9E6DE" });
}
