// 서울특별시청 신청사 안: 물결처럼 휜 유리벽의 흰 쇠그물 아래로 높은 로비가 길게 뻗고, 맞은편은 일곱 층 높이의 수직정원이다. 풍선이 뭉친 흰 기둥이 유리벽 곁에 떠 있다.
// 긴 에스컬레이터 둘을 갈아타면 수직정원 꼭대기의 하늘광장에 닿는다. 자리는 겉모습(tour-site-cityhall.js)의 [a 동쪽, b 북쪽]을 그대로 쓴다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside17";
import * as D from "./tour-decor.js?v=20261226inside17";

export const SITE = {
  name: "서울특별시청", short: "서울시청", at: [-1344.11, 6673.1], n: [0.01047, -0.99995], wide: 9, tall: 3.55,
  sure: "실제: 휜 유리벽과 흰 쇠그물, 1층에서 7층까지 28m를 덮은 수직정원과 가로로 파인 흰 발코니, 풍선 뭉치 꼴의 흰 조형물, 초록 유리 난간의 긴 에스컬레이터, 은빛 방울 방, 맨 위층의 하늘광장과 기운 기둥(서울시가 올린 사진과 공용 사진). 어림: 문과 안내대의 자리, 에스컬레이터의 수와 자리(두 번에 오르게 줄였다), 모든 치수, 가게와 안내판의 글",
};

const SKYLIGHT = 0.3, TAU = Math.PI * 2, OUT = [-33, 27.63]; // 겉모습의 가운데가 문에서 보아 놓인 자리
const dark = skin("#54595D", "tile", { gloss: 0.82, size: 1.2 }), pale = skin("#D5D6D3", "tile", { gloss: 0.6, size: 1.4 }), white = skin("#EDEFEE", "plain", { gloss: 0.25 }), panel = skin("#D3D8DA", "tile", { gloss: 0.4, size: 1.8 }), steel = skin("#E3E7E8", "metal", { gloss: 0.4 }), back = skin("#BFC7CA", "metal", { gloss: 0.3 }), grey = skin("#7D8488", "metal", { gloss: 0.5 }), black = skin("#1E2123", "plain", { gloss: 0.4 }), copper = skin("#7C3F26", "metal", { gloss: 0.6 }), wood = skin("#7A5638", "grain", { gloss: 0.35 }), soil = skin("#3B3128", "plain"), glow = skin("#FFF6E6", "plain", { emit: 1 }), lit = skin("#E8DCC0", "plain", { emit: 0.35 }), pit = skin("#2C3134", "plain", { gloss: 0.5 }), sea = "#A9CFC6";
const GREEN = ["#4E7F35", "#5F9440", "#3D6C2F", "#6F9B43", "#57883A", "#80A84C"].map((c) => skin(c, "leaf"));

const sub = (p, q) => p.map((v, k) => v - q[k]), add = (p, q, k = 1) => p.map((v, i) => v + q[i] * k), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((e) => e / l); }, mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), soft = (t) => t * t * (3 - 2 * t);

// 점 그물. 보이는 쪽은 (줄을 따라 가는 방향)×(다음 줄로 가는 방향). s가 함수면 점마다 빛깔이 다르다
function web(n, grid, s, heap = n.heap) {
  const rows = grid.length, cols = grid[0].length; let far = 0;
  const ids = grid.map((row, j) => { if (j) far += Math.hypot(...sub(row[cols >> 1], grid[j - 1][cols >> 1])); let along = 0; return row.map((p, i) => { if (i) along += Math.hypot(...sub(p, row[i - 1])); return n.dot(p, unit(cross(sub(row[Math.min(cols - 1, i + 1)], row[Math.max(0, i - 1)]), sub(grid[Math.min(rows - 1, j + 1)][i], grid[Math.max(0, j - 1)][i]))), along, far, s.call ? s(i, j) : s, heap); }); });
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
}
// N 쪽에서만 보이는 반쪽 관과 납작한 살
function half(n, p, q, N, r, s) {
  const d = unit(sub(q, p)), w = unit(cross(d, N)), m = cross(w, d), l = Math.hypot(...sub(q, p)), o = [w, m, w.map((v) => -v)], row = (e, v) => o.map((k, i) => n.dot(add(e, k, r), k, i * r, v, s)), A = row(p, 0), B = row(q, l);
  n.heap.quad(A[0], B[0], B[1], A[1]); n.heap.quad(A[1], B[1], B[2], A[2]);
}
function slat(n, p, q, N, r, s) { const w = unit(cross(unit(sub(q, p)), N)); n.sheet(add(p, w, r), add(q, w, r), add(q, w, -r), add(p, w, -r), s); }

// ── 유리 물결 ─────────────────────────────────────────────

const WEST = [[-7, 0], [-8.4, 6], [-12, 12.5], [-17.6, 19], [-23, 25], [-26.6, 29.6], [-27, 32.4], [-24.4, 35], [-18, 37], [-7, 38.8], [8, 39.6], [24.4, 38]], EAST = [[-24.4, 0], [-20.4, 5], [-17.4, 10.5], [-17.8, 16], [-20.4, 21], [-23.4, 25], [-24.4, 27.6], [-22.6, 30.2], [-17, 32.4], [-7, 34.6], [8, 35.8], [24.4, 34.6]];
// 겉모습과 같은 셈: a 자리에서 r째 줄(0 바닥 ~ 8 처마 위 ~ 11 뒤)의 [a, b, 높이]
function skinAt(a, r) {
  const t = (a + 53) / 106, k = soft(t), one = (i) => { const p = WEST[i], q = EAST[i], sway = i > 1 && i < 9 ? Math.sin(t * Math.PI * 1.6) * 1.4 : 0; return [p[0] + (q[0] - p[0]) * k + sway, p[1] + (q[1] - p[1]) * k]; }, i = Math.min(10, Math.floor(r)), [p, q] = [one(i), one(i + 1)]; return [a, p[0] + (q[0] - p[0]) * (r - i), p[1] + (q[1] - p[1]) * (r - i)];
}
function inward(a, r) { const e = 0.35, u = sub(skinAt(a + 1, r), skinAt(a - 1, r)), v = sub(skinAt(a, Math.min(11, r + e)), skinAt(a, Math.max(0, r - e))); return unit(cross(v, u)); }
const inside = (a, r, d) => { const p = add(skinAt(a, r), inward(a, r), d); return [p[0], p[1], Math.max(0, p[2])]; };
const DOOR = [26.5, 39.5], COLS = [...Array.from({ length: 19 }, (_, i) => -52.6 + (i * 79.1) / 19), 26.5, 30.8, 35.2, 39.5, 43.9, 48.2, 52.6], ROWS = [0, 0.5, 1, 1.55, 2.1, 2.7, 3.3, 3.95, 4.6, 5.4, 6.2, 7, 8];
function wave(n) {
  const G = ROWS.map((r) => COLS.map((a) => inside(a, r, 0.25))), I = ROWS.map((r) => COLS.map((a) => inside(a, r, 1.35))), N = ROWS.map((r) => COLS.map((a) => inward(a, r))), hole = (i, j) => j < 2 && COLS[i] > DOOR[0] - 1 && COLS[i] < DOOR[1] - 1;
  const glass = skin("#A9C4C2", "plain", { gloss: 1 });
  for (let j = 0; j + 1 < ROWS.length; j++) for (let i = 0; i + 1 < COLS.length; i++) { if (!hole(i, j)) n.sheet(G[j][i + 1], G[j][i], G[j + 1][i], G[j + 1][i + 1], glass, { heap: n.glass }); }
  // 문 상자 속으로는 살을 넣지 않는다
  const seen = (i, j, i2, j2) => { const a = (COLS[i] + COLS[i2]) / 2, r = (ROWS[j] + ROWS[j2]) / 2; return !(a > DOOR[0] + 0.1 && a < DOOR[1] - 0.1 && r < 0.98); };
  for (let j = 0; j < ROWS.length; j++) for (let i = 0; i < COLS.length; i++) {
    const flip = (i + j) % 2; for (const [p, q] of [[[i, j], [i + 1, j]], [[i, j], [i, j + 1]], flip ? [[i, j], [i + 1, j + 1]] : [[i + 1, j], [i, j + 1]]]) {
      if (p[0] >= COLS.length || q[0] >= COLS.length || q[1] >= ROWS.length || !seen(p[0], p[1], q[0], q[1])) continue;
      slat(n, G[p[1]][p[0]], G[q[1]][q[0]], N[j][i], 0.09, back); half(n, I[p[1]][p[0]], I[q[1]][q[0]], N[j][i], 0.15, steel);
    }
    // 두 겹을 잇는 빗살
    if (i + 1 < COLS.length && seen(i, j, i + 1, j)) n.rod(G[j][i], I[j][i + 1], 0.08, steel, { n: 3, cap: false });
    if (j + 1 < ROWS.length && seen(i, j, i, j + 1)) n.rod(G[j][i], I[j + 1][i], 0.08, steel, { n: 3, cap: false });
  }
  // 바닥의 돌 턱. 유리에 몸이 닿지 않게 한다
  for (let i = 0; i + 1 < COLS.length; i++) { const [a, b] = [COLS[i], COLS[i + 1]]; if (a > DOOR[0] - 1 && a < DOOR[1] - 1) continue; const p = skinAt(a, 0)[1] + 1.5, q = skinAt(b, 0)[1] + 1.5; n.sheet([b, q, 0], [a, p, 0], [a, p, 0.32], [b, q, 0.32], black); n.sheet([a, p, 0.32], [a, p - 1.6, 0.32], [b, q - 1.6, 0.32], [b, q, 0.32], black); n.stop([[a, p - 2.2], [b, q - 2.2], [b, q], [a, p]], 3); }
  // 하늘빛: 휜 유리를 곧은 창 여덟 짝으로 어림한다
  for (const [a, b] of [[-52, -26], [-26, 0], [0, 26], [26, 52]]) for (const [r, lo, hi] of [[1.6, 0.4, 13], [5, 14, 31]]) n.pane([a, skinAt(a, r)[1]], [b, skinAt(b, r)[1]], lo, hi, { glass: false, panes: 6, open: 0.8, sky: SKYLIGHT });
}

// ── 수직정원 ──────────────────────────────────────────────

const LEAN = 0.24, TOP = 27.4, foot = (a) => { const P = [[-53, 5.4], [-20, 1], [0, -2.6], [20, -6], [53, -9.6]]; let i = 0; while (i < P.length - 2 && a > P[i + 1][0]) i++; const [p, q] = [P[i], P[i + 1]]; return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); };
const HILLS = [[-40, -32], [-20, -12], [0, 8], [19, 27], [41, 50]], DIPS = [[-52.6, -40], [-32, -20], [-12, 0], [8, 19], [27, 41], [50, 52.6]], LEVELS = [4.8, 8.6, 12.4, 16.2, 20, 23.8], GATE = [27, 41];
const face = (a, h, o = 0) => [a, foot(a) + 1.2 + h * LEAN + o, h];
function garden(n) {
  const roll = dice(7), leafy = (p, r) => { // 겉으로 비어져 나온 잎 뭉치
    const t = roll() * TAU, c = Math.cos(t) * r, s = Math.sin(t) * r, u = [c, -roll() * r * 0.5, s], v = [-s * 0.8, -roll() * r * 0.5, c * 0.8]; n.sheet(add(add(p, u, -1), v, -1), add(add(p, u), v, -1), add(add(p, u), v), add(add(p, u, -1), v), GREEN[Math.floor(roll() * GREEN.length)]); };
  HILLS.forEach(([a0, a1], k) => { // 불룩한 언덕 기둥
    const cols = 11, rows = 21, wob = (i, j) => Math.sin(i * 12.99 + j * 78.2 + k * 37.7) * 0.3, P = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => { const u = i / cols, h = (TOP * j) / rows, puff = Math.sin(Math.PI * u) ** 0.5 * (2.9 - (h / TOP) * 1.1), a = a0 + (a1 - a0) * (0.5 + (u - 0.5) * (1 + 0.05 * Math.sin(j * 0.9 + k))); return [a, foot(a) + 1.6 + h * LEAN - puff + (i && i < cols ? wob(i, j) : 0), h]; }));
    web(n, P, (i, j) => GREEN[Math.floor(Math.abs(Math.sin(i * 7.7 + j * 3.1 + k) * 41)) % 5]); n.flat([...P[rows].map((p) => p.slice(0, 2)), [a1, foot(a1) + 9], [a0, foot(a0) + 9]], TOP - 0.02, GREEN[1], { step: 9 });
    for (let c = 0; c < 190; c++) { const j = Math.floor(roll() * rows), i = Math.floor(roll() * cols), p = mix(mix(P[j][i], P[j][i + 1], roll()), mix(P[j + 1][i], P[j + 1][i + 1], roll()), roll()); if (p[2] > 0.5) leafy(add(p, [0, -0.12, 0]), 0.14 + roll() * 0.2); }
    n.stop([[a0, foot(a0) + 3], [a0, foot(a0) + 0.7], [(a0 * 3 + a1) / 4, foot(a0) - 1.4], [(a0 + a1 * 3) / 4, foot(a1) - 1.4], [a1, foot(a1) + 0.7], [a1, foot(a1) + 3]], 3);
  });
  DIPS.forEach(([a0, a1], k) => { // 언덕 사이: 층마다 흰 턱, 잎 난간, 안쪽의 창
    const [l, r] = [a0 - 0.6, a1 + 0.6].map((a) => Math.max(-52.6, Math.min(52.6, a))), open = a0 === GATE[0];
    const shut = (lo, hi) => { for (const [a, p, q] of [[l + 0.05, -0.35, 1.75], [r - 0.05, 1.75, -0.35]]) if (Math.abs(a) < 52) n.sheet(face(a, lo, p), face(a, lo, q), face(a, hi, q), face(a, hi, p), GREEN[2], { step: 9 }); }; if (!open) shut(0, 4.6); // 파인 곳의 양 끝을 막는다
    LEVELS.forEach((h, j) => { const next = LEVELS[j + 1] ?? TOP, mid = h + 1.9; shut(h - 0.3, next - 0.2);
      n.sheet(face(l, h - 0.3, -0.35), face(r, h - 0.3, -0.35), face(r, h + 0.1, -0.35), face(l, h + 0.1, -0.35), white); n.sheet(face(l, h - 0.3, 2.4), face(r, h - 0.3, 2.4), face(r, h - 0.3, -0.35), face(l, h - 0.3, -0.35), white);
      const cols = Math.max(2, Math.round((r - l) / 1.6)); web(n, [0.1, 0.9, 1.75].map((z, m) => Array.from({ length: cols + 1 }, (_, i) => face(l + ((r - l) * i) / cols, h + z, -0.3 - (m === 1 ? 0.35 : 0) + Math.sin(i * 5.3 + j * 3 + k) * 0.12))), (i, m) => GREEN[(i * 3 + m * 2 + j + k) % 5]);
      n.sheet(face(l, mid - 0.2, -0.3), face(r, mid - 0.2, -0.3), face(r, mid - 0.2, 1.7), face(l, mid - 0.2, 1.7), white); const w = (j + k) % 3 ? pit : lit; n.sheet(face(l, mid - 0.2, 1.7), face(r, mid - 0.2, 1.7), face(r, next - 0.3, 1.7 - LEAN), face(l, next - 0.3, 1.7 - LEAN), w);
      for (let i = 1; i < (r - l) / 2; i++) { const a = l + i * 2; n.sheet(face(a, mid - 0.2, 1.64), face(a + 0.1, mid - 0.2, 1.64), face(a + 0.1, next - 0.3, 1.62 - LEAN), face(a, next - 0.3, 1.62 - LEAN), back); }
      for (let i = 0; i < (r - l) * 1.6; i++) leafy(face(l + (r - l) * roll(), h + 0.3 + roll() * 1.5, -0.65), 0.14 + roll() * 0.18); });
    if (open) return; // 가운데의 큰 길은 passage가 짓는다
    n.sheet(face(l, 0, 1.4), face(r, 0, 1.4), [r, foot(r) + 2.7, 4.5], [l, foot(l) + 2.7, 4.5], k % 2 ? pit : lit); for (let i = 0; i <= (r - l) / 1.8; i++) { const a = l + i * 1.8; n.box(a, foot(a) + 2.3, 0, a + 0.1, foot(a) + 2.5, 4.5, black, { faces: "SEW", step: 9 }); }
    n.stop([[l, foot(l) + 4], [l, foot(l) + 2.1], [r, foot(r) + 2.1], [r, foot(r) + 4]], 3);
  });
}

// ── 바닥, 천장, 양 끝 ─────────────────────────────────────

const SKY = [-24, 50], BACK = 16.6, brow = (a) => foot(a) + 1 + TOP * LEAN; // 하늘광장의 동서 끝, 뒷벽, 앞 가장자리
function shell(n) {
  const X = [...Array.from({ length: 28 }, (_, i) => -52.6 + (i * 105.2) / 27), 26.89, 26.91, 39.09, 39.11].sort((p, q) => p - q), rows = (f, g, k) => Array.from({ length: k + 1 }, (_, j) => X.map((a) => { const p = f(a), q = g(a); return [a, p + ((q - p) * j) / k, 0]; }));
  web(n, rows((a) => (a > 26.9 && a < 39.1 ? -21.53 : skinAt(a, 0)[1] + 0.2),  (a) => foot(a) + 3.2, 9), dark);
  // 처마 뒤의 흰 천장
  web(n, [8, 8.6, 9.3, 10, 10.6].map((r) => X.slice().reverse().map((a) => { const p = skinAt(a, r); return [a, Math.min(p[1], 17.4), p[2] - 0.7]; })), panel);
  for (let i = 0; i < 9; i++) { const a = -46 + i * 11.5, p = skinAt(a, 8.7), q = skinAt(a, 9.9); n.sheet([a - 0.16, q[1], q[2] - 0.78], [a + 0.16, q[1], q[2] - 0.78], [a + 0.16, p[1], p[2] - 0.78], [a - 0.16, p[1], p[2] - 0.78], glow); }
  for (const e of [-1, 1]) { // 양 끝의 벽: 물결의 옆모습대로 자른 은빛 판
    const a = e * 52.6, P = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => { const p = skinAt(a, r); return [a, p[1] + 0.2, p[2]]; }), Q = P.map((p) => [a, 17.4, p[2]]), G = [P, P.map((p, i) => mix(p, Q[i], 0.5)), Q]; web(n, e > 0 ? G : G.reverse(), panel); n.bar([a, -28], [a, 18], 0, TOP + 8);
  }
  // 하늘광장이 닿지 않는 두 끝: 수직정원 위의 흰 벽
  for (const [l, r] of [[-52.6, SKY[0]], [SKY[1], 52.6]]) { n.sheet([l, brow(l) + 1.75, TOP - 1.4], [r, brow(r) + 1.75, TOP - 1.4], [r, brow(r) + 1.75, TOP + 11.5], [l, brow(l) + 1.75, TOP + 11.5], panel, { step: 3 }); n.sheet([l, brow(l) - 1.4, TOP - 0.04], [r, brow(r) - 1.4, TOP - 0.04], [r, brow(r) + 1.75, TOP - 0.04], [l, brow(l) + 1.75, TOP - 0.04], white, { step: 4 }); }
}

// ── 큰 길과 안내대 ────────────────────────────────────────

function passage(n, lobby) {
  const [l, r] = GATE, f = (a) => foot(a) + 1, E = 9, H = 4.48, room = n.room("시민 안내", [[l, f(l)], [r, f(r)], [r, E], [l, E]], { high: H, dark: true });
  n.flat([[l, f(l) + 1.6], [r, f(r) + 1.6], [r, E], [l, E]], 0.002, dark, { step: 2.5 }); n.flat([[l, f(l)], [r, f(r)], [r, E], [l, E]], H, white, { down: true, step: 2.5 });
  n.wall([r, f(r)], [r, E], 0, H, wood, [], { step: 3 }); n.wall([l, E], [l, f(l)], 0, H, wood, [], { step: 3 }); n.wall([r, E], [l, E], 0, H, panel, [], { step: 3 });
  for (const a of [30, 38]) for (const b of [-4.2, 3]) { n.lathe(a, b, [[0.42, 0], [0.42, H]], copper, { n: 12 }); n.stop(box4(a - 0.4, b - 0.4, a + 0.4, b + 0.4), 3); }
  for (const a of [28.6, 34, 39.4]) for (const b of [-4, 1, 6]) n.lamp(a, b, H - 0.02, { wide: 0.7, deep: 0.7, power: 3.6, warm: 0.45 });
  n.put(34, 4.6, 0, 180, () => { n.box(-3, -0.45, 0, 3, 0.45, 1.05, white, { faces: "NEWS" }); n.box(-3.1, -0.55, 1.05, 3.1, 0.55, 1.11, black); n.box(-3.02, 0.455, 0.12, 3.02, 0.47, 0.2, glow, { faces: "N" }); n.stop(box4(-3.1, -0.55, 3.1, 0.55), 1.2); n.sign(0, 0.475, 0.62, 1.2, 0.34, "안내", { ink: "#2B2F31", weight: 700 }); });
  n.put(34, E - 0.02, 0, 180, () => { n.box(-4.6, 0, 1.2, 4.6, 0.1, 3.9, black, { faces: "NEWTB" }); n.sheet([4.5, 0.11, 1.3], [-4.5, 0.11, 1.3], [-4.5, 0.11, 3.8], [4.5, 0.11, 3.8], skin("#2F6FB5", "screen", { emit: 0.7 })); n.sign(0, 0.125, 2.7, 6.4, 0.72, "서울에 오신 것을 환영합니다", { ink: "#FFFFFF", glow: 1, weight: 700 }); n.sign(0, 0.125, 1.95, 4, 0.34, "Welcome to Seoul", { ink: "#DDEBFA", glow: 1 }); });
  n.link(room, lobby, 50); n.in(lobby);
}

// ── 풍선 기둥 ─────────────────────────────────────────────

const ART = [8.5, -11.2];
function balloons(n) {
  const [x, y] = ART, roll = dice(19), W = ["#F4F6F8", "#E6ECF2", "#FFFFFF"].map((c) => skin(c, "plain", { gloss: 0.75, emit: 0.12 })), B = ["#8FB6F2", "#5E86EE", "#7B6FE6", "#79CBE6"].map((c) => skin(c, "plain", { gloss: 0.75, emit: 0.3 })), wide = (h) => 1.75 + 0.35 * Math.sin(h * 0.62) + (h < 4 ? (4 - h) * 0.12 : 0) + (h > 19 ? (h - 19) * 0.3 : 0);
  const line = [[0.3, 2.4]]; for (let h = 2.8; h < 23; h += 2) line.push([wide(h) - 0.15, h]); n.lathe(x, y, line, skin("#CBD6E6", "plain", { emit: 0.1 }), { n: 14 });
  const count = 520; for (let i = 0; i < count; i++) { // 겉에서 보이는 반쪽만 만든다
    const h = 2.5 + (i / count) * 20.2, t = i * 2.39996, r = (wide(h) + (roll() - 0.4) * 0.3) * (h < 2.9 ? 0.7 : 1), o = unit([Math.cos(t), Math.sin(t), h < 3 ? -0.9 : (roll() - 0.5) * 0.6]), c = [x + Math.cos(t) * r, y + Math.sin(t) * r, h], u = unit(cross(o, [0, 0, 1])), v = cross(o, u), z = 0.34 + roll() * 0.16, s = roll() < 0.42 - Math.abs(h - 7) * 0.035 ? B[Math.floor(roll() * 4)] : W[i % 3];
    const top = n.dot(add(c, o, z), o, 0, 0, s), ring = (k) => Array.from({ length: 6 }, (_, j) => { const w = (j / 6) * TAU, d = o.map((q, g) => q * Math.cos(k) + (u[g] * Math.cos(w) + v[g] * Math.sin(w)) * Math.sin(k)); return n.dot(add(c, d, z), d, 0, 0, s); }), p = ring(0.85), q = ring(1.65);
    for (let j = 0; j < 6; j++) { const m = (j + 1) % 6; n.heap.face(top, p[j], p[m]); n.heap.quad(p[j], q[j], q[m], p[m]); }
  }
  // 맨 위에 버섯처럼 퍼진 투명한 실타래
  const fine = skin("#EEF1F2", "plain", { gloss: 0.8, emit: 0.18 }); for (let i = 0; i < 290; i++) { const t = i * 2.39996, e = 0.05 + (i / 290) * 1.55, l = 3 + roll() * 1.6, a = [x + Math.cos(t) * 1.5, y + Math.sin(t) * 1.5, 21.8 + roll()], b = add(a, [Math.cos(t) * Math.sin(e) * l, Math.sin(t) * Math.sin(e) * l, Math.cos(e) * l]), w = unit(cross(sub(b, a), [Math.cos(t + 1), Math.sin(t + 1), 0.3])), g = [add(a, w, 0.06), add(b, w, 0.05), add(b, w, -0.05), add(a, w, -0.06)]; n.sheet(...g, fine); n.sheet(...g.reverse(), fine); }
  for (const p of [-0.6, 0.6]) n.rod([x + p, y, 22], [x + p, y, skinAt(x, 9)[2] - 2], 0.02, grey, { n: 3, cap: false });
  n.lathe(x, y, [[2.6, 0], [2.6, 0.16], [0, 0.16]], black, { n: 24 }); n.stop(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i * TAU) / 12) * 2.6, y + Math.sin((i * TAU) / 12) * 2.6]), 3);
}

// ── 오르는 길 ─────────────────────────────────────────────

const A = 13.5, E1 = { a: -10, b: -4.4 }, E2 = { a: -38.4, b: -7.4 }, RUN = A * 1.75 + 2.4, BRIDGE = [-12, -8.7, -3];
const rail = (n, a, b, h) => { // 유리 난간. a에서 b로 갈 때 왼쪽이 빈 곳
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], q = (p, o) => [p[0] + m[0] * o, p[1] + m[1] * o];
  n.clear(q(a, -0.1), q(b, -0.1), h + 0.08, h + 1.06, sea); n.rod([...q(a, -0.1), h + 1.1], [...q(b, -0.1), h + 1.1], 0.035, grey, { n: 4, cap: false }); for (let i = 0; i <= l / 2.4; i++) { const p = [a[0] + ((b[0] - a[0]) * i * 2.4) / l, a[1] + ((b[1] - a[1]) * i * 2.4) / l]; n.rod([...q(p, -0.1), h], [...q(p, -0.1), h + 1.1], 0.025, grey, { n: 3, cap: false }); }
  n.stop([q(a, 0.02), q(b, 0.02), q(b, -0.2), q(a, -0.2)], h + 1.15, h - 0.2);
};
// 에스컬레이터와 층 사이의 발판. 양옆은 낮은 막이
const step = (n, x0, x1, b, h) => { n.flat(box4(x0, b - 0.78, x1, b + 0.78), h + 0.004, grey, { step: 9 }); n.box(x0, b - 0.78, h - 0.7, x1, b + 0.78, h, white, { faces: "NSB", step: 9 }); n.deck(box4(x0 - 0.2, b - 0.78, x1 + 0.2, b + 0.78), h); for (const s of [-1, 1]) n.stop(box4(x0, b + (s > 0 ? 0.62 : -0.8), x1, b + (s > 0 ? 0.8 : -0.62)), h + 1.1, h - 0.2); };
function climb(n) {
  for (const [at, h, deg] of [[E1, 0, 90], [E2, A, -90]]) n.put(at.a, at.b, h, deg, () => {
    const rise = h ? TOP - A : A; D.escalator(n, { wide: 1.1, rise, long: RUN, hex: "#D9DEDF" });
    for (const e of [-1, 1]) { const x = e * 0.66; for (const [a, p, b, q] of [[0, 0, 1.2, 0], [1.2, 0, RUN - 1.2, rise], [RUN - 1.2, rise, RUN, rise]]) { n.sheet([x, a, p + 0.16], [x, b, q + 0.16], [x, b, q + 1], [x, a, p + 1], skin("#6FB8A4", "plain", { gloss: 1 }), { heap: n.glass }); n.rod([x, a, p + 1.02], [x, b, q + 1.02], 0.05, skin("#1F7F6B", "plain", { gloss: 0.4 }), { n: 6, cap: false }); } }
    if (!h) for (const [a, b, t] of [[2.3, 3.5, 0.5], [3.5, 5, 1.2], [5, 6.4, 2]]) n.stop(box4(-0.7, a, 0.7, b), t); // 낮은 밑으로 기어들지 않게
  });
  // 서쪽의 넓은 층: 풍선과 수직정원을 마주 본다
  const e = -37.8, g = (a) => foot(a) + 1 + A * LEAN, S = [[-52.6, -10.2], [e, -10.2], [e, g(e) + 0.4], [-52.6, g(-52.6) + 0.4]]; n.flat(S, A, dark, { step: 2.5 }); n.flat(S, A - 0.7, panel, { down: true, step: 3 }); n.deck(S, A); for (const [p, q] of [[S[0], S[1]], [S[1], S[2]]]) n.sheet([...p, A - 0.7], [...q, A - 0.7], [...q, A], [...p, A], white, { step: 4 });
  rail(n, [e, E2.b - 0.8], [e, -10.2], A); rail(n, [e, E1.b - 0.75], [e, E2.b + 0.8], A); rail(n, [e, g(e)], [e, E1.b + 0.75], A); rail(n, [e, -10.2], [-52.4, -10.2], A); step(n, e, E1.a - RUN, E1.b, A);
  n.stop([[-52.6, g(-52.6) + 3], [-52.6, g(-52.6) - 0.6], [e, g(e) - 0.6], [e, g(e) + 3]], A + 3, A - 0.5);
  for (const [a, b] of [[-41, -2], [-49, 1]]) { n.rod([a + 3, b + 1, 0], [a, b, A - 0.7], 0.42, steel, { n: 10, cap: false }); n.stop(box4(a + 2.4, b + 0.5, a + 3.5, b + 1.5), 2.6); }
  n.put(-45.4, -1.6, A, -90, () => { n.box(-3.4, -0.35, 0, 3.4, 0.35, 0.1, black, { faces: "NSEWT" }); ["안", "녕", "서", "울"].forEach((t, i) => { const q = 2.4 - i * 1.6; n.box(q - 0.7, -0.2, 0.1, q + 0.7, 0.2, 1.6, skin(["#2C9A5A", "#C9355A", "#F0B92E", "#2E68C8"][i], "plain", { gloss: 0.4 }), { faces: "NSEWT" }); n.sign(q, 0.21, 0.85, 1.05, 1.1, t, { ink: "#FFFFFF", weight: 800 }); n.put(q, -0.21, 0, 180, () => n.sign(0, 0, 0.85, 1.05, 1.1, "안녕서울"[3 - i], { ink: "#FFFFFF", weight: 800 })); }); n.stop(box4(-3.4, -0.35, 3.4, 0.35), 1.6); });
}

// ── 하늘광장 ──────────────────────────────────────────────

function plaza(n) {
  const [w, e] = SKY, [x0, y0, x1] = BRIDGE, rim = [[w, brow(w)], [x0, brow(x0)], [x0, y0], [x1, y0], [x1, brow(x1)], [20, brow(20)], [e, brow(e)]], ring = [...rim, [e, BACK], [w, BACK]], room = n.room("하늘광장", ring, { floor: TOP, high: 6.6 });
  n.flat(ring, TOP, pale, { step: 2.6 }); n.deck(ring, TOP); n.flat(box4(x0, y0, x1, brow(x1) + 1.6), TOP - 0.8, panel, { down: true, step: 3 });
  for (let i = 0; i + 1 < rim.length; i++) { const [p, q] = [rim[i], rim[i + 1]]; n.sheet([...p, TOP - 0.8], [...q, TOP - 0.8], [...q, TOP], [...p, TOP], white, { step: 4 }); if (p[0] !== q[0] && i !== 2) n.sheet([p[0], p[1] + 2.2, TOP - 0.8], [q[0], q[1] + 2.2, TOP - 0.8], [...q, TOP - 0.8], [...p, TOP - 0.8], white, { step: 4 });
    if (i === 1) { rail(n, [x0, E2.b + 0.78], [x0, brow(x0)], TOP); rail(n, [x0, y0], [x0, E2.b - 0.78], TOP); } else rail(n, q, p, TOP); }
  step(n, E2.a + RUN, x0, E2.b, TOP);
  const roof = (a, b) => { let r = 8; while (r < 10.8 && skinAt(a, r)[1] < b) r += 0.1; return skinAt(a, r)[2] - 0.7; };
  n.wall([e, BACK], [w, BACK], TOP, TOP + 11, panel, [], { step: 3 }); n.wall([e, brow(e)], [e, BACK], TOP, TOP + 10, panel, [], { step: 3 }); n.wall([w, BACK], [w, brow(w)], TOP, TOP + 11, panel, [], { step: 3 }); n.wall([w - 0.1, brow(w)], [w - 0.1, brow(w) + 2], TOP - 0.1, TOP + 11, panel, [], { step: 3 });
  for (const a of [-20, 5, 15, 26, 37, 47]) { const p = [a, brow(a) + 1.4], q = [a + 2.2, brow(a) - 5.6]; n.rod([...p, TOP], [...q, roof(q[0], q[1])], 0.4, white, { n: 12, cap: false }); n.lathe(p[0], p[1], [[0.62, TOP], [0.62, TOP + 0.05], [0, TOP + 0.05]], grey, { n: 14 }); n.stop(box4(p[0] - 0.4, p[1] - 1.2, p[0] + 0.7, p[1] + 0.4), TOP + 2.4, TOP); }
  // 카페: 나무 판매대와 흰 차양, 유리 진열장
  n.put(12, BACK, TOP, 180, () => { n.box(-7, 0, 0, 7, 0.4, 3, wood, { faces: "N" }); n.box(-7.4, 0, 3, 7.4, 3, 3.5, white, { faces: "NSEWTB", step: 3 }); n.box(-6, 2.3, 0, 6, 3.1, 1.05, wood, { faces: "NEW" }); n.box(-6.1, 2.2, 1.05, 6.1, 3.2, 1.11, black); n.stop(box4(-6.1, 0, 6.1, 3.2), 1.2); n.clear([5.6, 3], [1.2, 3], 1.11, 1.6, "#BFD2D0"); for (let i = 0; i < 9; i++) n.lathe(1.6 + i * 0.45, 2.7, [[0.13, 1.12], [0.14, 1.2], [0.08, 1.26], [0, 1.27]], skin(["#B9783F", "#E9C99A", "#7A4A2C"][i % 3], "plain"), { n: 8 }); for (let i = 0; i < 4; i++) { n.box(-6.4 + i * 1.7, 0.42, 1.7, -5 + i * 1.7, 0.45, 2.7, black, { faces: "N" }); for (let k = 0; k < 4; k++) n.box(-6.2 + i * 1.7, 0.455, 1.9 + k * 0.18, -5.5 + i * 1.7 + (k % 2) * 0.2, 0.46, 1.94 + k * 0.18, white, { faces: "N" }); } n.sign(0, 3.02, 3.25, 3.4, 0.34, "하늘광장 카페", { ink: "#2B2F31", weight: 700 }); for (const q of [-4, 0, 4]) n.lamp(q, 1.6, 2.98, { wide: 0.5, deep: 0.5, power: 3, warm: 0.7 }); });
  const seat = (x, y, t, c) => n.put(x, y, TOP, t, () => { n.soft(-0.25, -0.24, 0.42, 0.25, 0.24, 0.5, 0.04, c, { n: 1, under: true }); n.sheet([-0.23, -0.2, 0.5], [0.23, -0.2, 0.5], [0.21, -0.27, 0.86], [-0.21, -0.27, 0.86], c); n.sheet([0.23, -0.22, 0.5], [-0.23, -0.22, 0.5], [-0.21, -0.29, 0.86], [0.21, -0.29, 0.86], c); for (const [p, q] of [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]) n.rod([p, q, 0], [p, q, 0.42], 0.018, wood, { n: 3, cap: false }); }), olive = skin("#7F9A66", "cloth"), oak = skin("#C6A06E", "grain", { gloss: 0.3 });
  for (let i = 0; i < 9; i++) { const x = -1 + i * 5.2 + (i % 2) * 0.6, y = brow(x) + 3.4 + (i % 2) * 2; n.lathe(x, y, [[0.42, TOP + 0.72], [0.42, TOP + 0.75], [0, TOP + 0.75]], oak, { n: 14 }); n.rod([x, y, TOP], [x, y, TOP + 0.72], 0.03, black, { n: 5, cap: false }); n.stop(box4(x - 0.4, y - 0.4, x + 0.4, y + 0.4), TOP + 0.8, TOP); for (const [k, t] of [[1, 90], [-1, -90]]) { seat(x + k * 0.72, y, t, i % 3 ? olive : oak); n.stop(box4(x + k * 0.72 - 0.24, y - 0.24, x + k * 0.72 + 0.24, y + 0.24), TOP + 0.5, TOP); } }
  n.put(-14, BACK - 0.02, TOP, 180, () => { n.sign(0, 0, 3.1, 5.4, 0.9, "하늘광장", { ink: "#3C4448", weight: 800 }); n.sign(0, 0, 2.3, 4, 0.32, "Sky Plaza", { ink: "#6A7276" }); });
  n.put(30, BACK - 0.02, TOP, 180, () => { for (let i = 0; i < 4; i++) { const x = -5.4 + i * 3.6; n.box(x - 1.3, 0, 1.1, x + 1.3, 0.04, 2.9, black, { faces: "NEWTB" }); n.sheet([x + 1.24, 0.045, 1.16], [x - 1.24, 0.045, 1.16], [x - 1.24, 0.045, 2.84], [x + 1.24, 0.045, 2.84], skin(["#6D8FB8", "#C08A5A", "#7DA06C", "#A9748E"][i], "art")); } n.sign(0, 0.02, 3.5, 3.4, 0.4, "시민이 그린 서울", { ink: "#3C4448", weight: 700 }); });
  for (const [x, y] of [[-21, 14.6], [0, 14.6], [24, 14.6], [46, 14.4]]) n.put(x, y, TOP, 0, () => { D.plant(n, 1.9, 0.5); n.stop(box4(-0.3, -0.3, 0.3, 0.3), 1); });
  for (let i = 0; i < 6; i++) { const a = -17 + i * 12, b = Math.max(brow(a) + 4, 5); n.lamp(a, b, roof(a, b) - 0.1, { wide: 2.4, deep: 0.3, power: 22, warm: 0.3 }); }
  for (const [a, b] of [[-20, 14], [14, 48]]) n.pane([a, skinAt(a, 6)[1] + 1], [b, skinAt(b, 6)[1] + 1], TOP - 6, TOP + 5, { glass: false, panes: 6, open: 0.8, sky: SKYLIGHT * 1.6 });
  return room;
}

// ── 떠 있는 것과 놓인 것 ──────────────────────────────────

const LIFT = [46, -15];
function bubble(n) { // 지붕에 매달린 은빛 방울 방
  const c = [27, -14.6, 26.2], R = [12, 5.2, 4], silver = skin("#D9DFE2", "metal", { gloss: 0.35 }), P = (i, j, o = 1) => { const u = -Math.PI / 2 + (Math.PI * i) / 10, v = (TAU * j) / 18; return [c[0] + Math.sin(u) * R[0] * o, c[1] + Math.cos(u) * Math.cos(v) * R[1] * o, c[2] + Math.cos(u) * Math.sin(v) * R[2] * o]; };
  web(n, Array.from({ length: 11 }, (_, i) => Array.from({ length: 19 }, (_, j) => P(Math.min(9.98, Math.max(0.02, i)), j))), silver);
  for (let i = 1; i < 10; i++) for (let j = 0; j < 18; j++) { const p = P(i, j, 1.006), N = unit(sub(p, c)); slat(n, p, P(i, j + 1, 1.006), N, 0.05, grey); if (i < 9) slat(n, p, P(i + 1, j + (i % 2 ? 0.5 : -0.5), 1.006), N, 0.05, grey); }
  for (const [a, b] of [[19, -4], [27, -5], [35, -6]]) n.rod([a, b + 4, TOP - 1], [a, -13, 29], 0.32, steel, { n: 8, cap: false });
}
function things(n) {
  // 동쪽 끝의 승강기 탑: 흰 관을 엮은 틀 속에 붉은 칸
  const [x, y] = LIFT, w = 1.3, C = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (const [p, q] of C) n.rod([x + p, y + q, 0], [x + p, y + q, 31], 0.13, steel, { n: 5, cap: false }); for (let h = 3.2; h < 31; h += 3) C.forEach((p, i) => { const q = C[(i + 1) % 4]; n.rod([x + p[0], y + p[1], h], [x + q[0], y + q[1], h], 0.07, steel, { n: 3, cap: false }); }); n.box(x - 1.05, y - 1.05, 12.4, x + 1.05, y + 1.05, 15.2, skin("#B7202C", "plain", { gloss: 0.6 })); n.box(x - 1, y - 1, 0, x + 1, y + 1, 2.4, grey, { faces: "NSEWT" }); n.stop(box4(x - 1.5, y - 1.5, x + 1.5, y + 1.5), 3);
  // 유리벽 곁의 검은 화분과 나무
  const roll = dice(41); for (const a of [-31, -23, -3, 18.5, 23, 43.5]) { const b = skinAt(a, 0)[1] + 3.1; n.put(a, b, 0, -9, () => { n.box(-1.5, -0.7, 0, 1.5, 0.7, 0.85, black, { faces: "NSEW" }); n.flat(box4(-1.5, -0.7, 1.5, 0.7), 0.8, soil, { step: 9 }); n.stop(box4(-1.6, -0.8, 1.6, 0.8), 1.2);
    for (const e of [-0.8, 0.75]) { const t = 2.7 + roll() * 0.9; n.rod([e, 0, 0.8], [e + 0.1, 0.05, t], 0.05, wood, { n: 4, cap: false }); } for (let i = 0; i < 46; i++) { const low = i < 14, h = low ? 0.9 + roll() * 0.5 : 1.7 + roll() * 2, t = roll() * TAU, r = roll() * (low ? 0.6 : 0.75), e = low ? (roll() - 0.5) * 2.6 : i % 2 ? -0.75 : 0.8, z = 0.13 + roll() * 0.13, p = [e + Math.cos(t) * r, Math.sin(t) * r * 0.8, h], q = roll() * TAU, u = [Math.cos(q) * z, Math.sin(q) * z, (roll() - 0.5) * z], v = [-Math.sin(q) * z * 0.5, Math.cos(q) * z * 0.5, z * 0.8], f = [add(add(p, u, -1), v, -1), add(add(p, u), v, -1), add(add(p, u), v), add(add(p, u, -1), v)], s = GREEN[Math.floor(roll() * 6)]; n.sheet(...f, s); n.sheet(...f.reverse(), s); } }); }
  // 청사 모형을 넣은 유리 상자와 안내판
  n.put(20, -13, 0, 160, () => { n.box(-1.7, -1, 0, 1.7, 1, 0.7, black, { faces: "NSEWT" }); web(n, [[0.42, 0.72], [0.5, 0.86], [0.34, 1], [0.05, 1.08], [-0.5, 1.02], [-0.5, 0.72]].map(([b, h]) => Array.from({ length: 9 }, (_, i) => [1.2 - i * 0.3, b + Math.sin(i * 0.7) * 0.07, h])), skin("#B8C7CC", "plain", { gloss: 0.8 })); n.box(-0.8, 0.62, 0.7, 0.9, 0.82, 0.88, skin("#CFC8BA", "plain"), { faces: "NEWST" }); for (const [a, b] of [[[1.6, 0.9], [-1.6, 0.9]], [[-1.6, -0.9], [1.6, -0.9]], [[-1.6, 0.9], [-1.6, -0.9]], [[1.6, -0.9], [1.6, 0.9]]]) n.clear(a, b, 0.7, 1.7, "#C3D3D1"); n.stop(box4(-1.75, -1.05, 1.75, 1.05), 1.7); n.sign(0, 1.01, 0.35, 1.5, 0.22, "서울시청 모형", { ink: "#E9ECEC" }); });
  n.put(27.5, -15.5, 0, 217, () => { for (const e of [-1, 1]) n.rod([e * 0.95, 0, 0], [e * 0.95, 0, 2.7], 0.04, grey, { n: 5 }); n.box(-0.95, -0.05, 1.1, 0.95, 0.05, 2.7, black); n.sign(0, 0.06, 2.4, 1.5, 0.26, "서울특별시청", { ink: "#FFFFFF", weight: 700 }); ["8·9층  하늘광장", "1~7층  수직정원", "1층  시민 안내", "에스컬레이터는 왼쪽 안"].forEach((t, i) => n.sign(0, 0.06, 2.05 - i * 0.24, 1.5, 0.17, t, { ink: "#DDE6E2" })); n.stop(box4(-1, -0.1, 1, 0.1), 2.6); });
  n.put(-7.4, -6.3, 0, -90, () => { n.rod([0, 0, 0], [0, 0, 1.5], 0.035, grey, { n: 6 }); n.box(-0.75, -0.03, 1.5, 0.75, 0.03, 2.05, skin("#1F7F6B", "plain", { gloss: 0.4 })); n.sign(0, 0.04, 1.78, 1.3, 0.3, "하늘광장 가는 길", { ink: "#FFFFFF", weight: 700 }); n.stop(box4(-0.1, -0.1, 0.1, 0.1), 2); });
  for (const [a, b] of [[-27, -7.2], [14, -8.6], [37, -14]]) n.put(a, b, 0, a < 0 ? 100 : 80, () => { n.soft(-0.4, -1.5, 0.1, 0.4, 1.5, 0.45, 0.1, white, { n: 1 }); n.stop(box4(-0.4, -1.5, 0.4, 1.5), 0.5); });
}

// ── 문 ────────────────────────────────────────────────────

function entry(n) { // 유리 물결을 뚫고 나온 문 상자
  const G = SITE.wide / 2, T = 2.6, g = 2, W = 6.1, L = 6.1, H = 4.2;
  n.flat(box4(-G, 0, G, 0.25), 0, dark); n.flat(box4(-W, 0.25, W, L), 0, dark, { step: 2 }); n.flat(box4(-W, 0.25, W, L), H, white, { down: true, step: 2 }); n.wall([-W, 0.25], [W, 0.25], 0, H, white, [[W - G, W + G, 0, SITE.tall]]); n.wall([W, 0.25], [W, L], 0, H, panel); n.wall([-W, L], [-W, 0.25], 0, H, panel);
  for (const e of [-1, 1]) { n.sheet(...(e > 0 ? [[G, 0, 0], [G, 0.25, 0], [G, 0.25, SITE.tall], [G, 0, SITE.tall]] : [[-G, 0.25, 0], [-G, 0, 0], [-G, 0, SITE.tall], [-G, 0.25, SITE.tall]]), grey); n.bar([e * G, 0], [e * G, 0.25], 0, SITE.tall); } n.sheet([-G, 0.25, SITE.tall], [G, 0.25, SITE.tall], [G, 0, SITE.tall], [-G, 0, SITE.tall], grey);
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.1], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, grey, { faces: d - b > c - a ? "NSEW" : "NSTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.1, h1 - 0.06, "#B4C2C2"); };
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * G), Math.max(e * g, e * G), 0.1, 0, T); n.bar([e * G, 0.1], [e * g, 0.1], 0, T); } n.box(-G, 0.03, T, G, 0.17, T + 0.12, grey, { faces: "NSTB" }); for (let i = 0; i < 3; i++) pane(-G + i * 3, -G + (i + 1) * 3, 0.1, T + 0.12, SITE.tall);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.15], [0, 0.15]], gate: true }, () => { pane(-g, -g / 2, 0.17, 0, T); pane(-g / 2, 0, 0.17, 0, T); }); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.15], [g, 0.15]], gate: true }, () => { pane(0, g / 2, 0.17, 0, T); pane(g / 2, g, 0.17, 0, T); });
  n.box(-2.4, 0.5, 0, 2.4, 3.4, 0.012, skin("#4B4F52", "rug"), { faces: "T" }); for (const x of [-3.4, 3.4]) for (const y of [1.8, 4.6]) n.lamp(x, y, H - 0.02, { wide: 2, deep: 0.25, power: 3, warm: 0.3 });
  // 로비에서 보이는 상자의 겉
  const X = 6.5, y0 = 3.2, U = 4.85; n.box(-X, y0, 0, -W, L, U, white, { faces: "NW", step: 3 }); n.box(W, y0, 0, X, L, U, white, { faces: "NE", step: 3 }); n.sheet([W, L, H], [-W, L, H], [-W, L, U], [W, L, U], white, { step: 3 }); n.sheet([-X, y0, U], [X, y0, U], [X, L, U], [-X, L, U], white, { step: 3 });
  n.put(0, L + 0.01, 0, 0, () => n.sign(0, 0, 4.52, 2.6, 0.32, "나가는 곳", { ink: "#3C4448", weight: 700 }));
}

export function build(n) {
  n.step = 2; const door = n.room("정문", box4(-6.1, 0, 6.1, 6.1), { high: 4.2, dark: true }); entry(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 4, tall: 2.6, face: [SITE.wide, SITE.tall] });
  n.put(...OUT, 0, 0, () => {
    const F = (a) => skinAt(a, 0)[1] + 0.3, B = (a, d = 2.4) => [a, foot(a) + d], ring = [[-52.6, -10.8], [-30, -11], [-10, F(-10)], [10, F(10)], [26.9, -21.53], [39.1, -21.53], [40, F(40)], [52.6, F(52.6)], B(52.6), B(41.6), B(41, 1.05), B(27, 1.05), B(26.4), B(20), B(0), B(-20), B(-36), [-36.2, 9], [-52.6, 11]];
    const lobby = n.room("에코플라자", ring, { high: 34 }); n.link(door, lobby, 50);
    shell(n); wave(n); garden(n); passage(n, lobby); balloons(n); climb(n); bubble(n); things(n);
    for (let i = 0; i < 9; i++) { const a = -46 + i * 11.5; n.lamp(a, skinAt(a, 8.2)[1] + 3, skinAt(a, 8.4)[2] - 1.4, { wide: 1.2, deep: 1.2, power: 75, warm: 0.3, show: false }); } for (const [a, b] of [[-48, -7], [-42, 2]]) n.lamp(a, b, A - 0.72, { wide: 1, deep: 1, power: 9, warm: 0.35 });
    const sky = plaza(n); n.link(sky, lobby, 200); n.in(lobby);
  });
  return n;
}
