// 서울시청 앞: 물결처럼 굽은 유리 신청사와 옛 청사(서울도서관), 성공회성당, 환구단 황궁우
import { circle, rect } from "./tour-mason.js?v=20261226inside10";
import { DARK, out, sheet, shift, WHITE } from "./tour-site-kit.js?v=20261226inside10";
import { balustrade, GRANITE, put, RED, TILES } from "./tour-site-hanok.js?v=20261226inside10";
import { cornice, gable, hip, spire, stairs, STONE, VERDE } from "./tour-site-stone.js?v=20261226inside10";
import { MADE, paint } from "./tour-world.js?v=20261226inside10";

const TEAL = paint("#1C6E72"), SILVER = paint("#B9C1C1", MADE.metal), FRAME = paint("#56676A", MADE.metal), INK = paint("#14161A"), OAK = paint("#6B4526", 0.05);
const soft = (t) => t * t * (3 - 2 * t);

// ── 서울시청 신청사: 앞으로 쏟아질 듯 굽은 파도 ──
const WEST = [[-7, 0], [-8.4, 6], [-12, 12.5], [-17.6, 19], [-23, 25], [-26.6, 29.6], [-27, 32.4], [-24.4, 35], [-18, 37], [-7, 38.8], [8, 39.6], [24.4, 38]];
const EAST = [[-24.4, 0], [-20.4, 5], [-17.4, 10.5], [-17.8, 16], [-20.4, 21], [-23.4, 25], [-24.4, 27.6], [-22.6, 30.2], [-17, 32.4], [-7, 34.6], [8, 35.8], [24.4, 34.6]];
export function cityhall(m) {
  put(m, -1377.4, 6700.4, 0.6, 106, 49); const W = 53, n = m.lod > 1 ? 5 : m.lod ? 9 : 22, at = (i, t) => { const k = soft(t), [p, q] = [WEST[i], EAST[i]], sway = Math.sin(t * Math.PI * 1.6) * 1.4; return [-W + 2 * W * t, p[0] + (q[0] - p[0]) * k + (i > 1 && i < 9 ? sway : 0), p[1] + (q[1] - p[1]) * k]; }, line = (i) => Array.from({ length: n + 1 }, (_, j) => at(i, j / n));
  sheet(m, [0, 1, 2, 3, 4, 5].map(line), "cityWave", { windows: true }); sheet(m, [5, 6, 7, 8].map(line), "cityEave"); sheet(m, [8, 9, 10, 11].map(line), "cityRoof");
  const back = line(11); for (let j = 0; j < n; j += m.lod ? n : 2) { const p = back[Math.min(n, j + 2)], q = back[j], e = m.lod ? back[n] : p; m.wall([e[0], e[1]], [q[0], q[1]], -2, e[2], "cityBack", { highB: q[2] }); }
  for (const [t, s] of [[0, -1], [1, 1]]) { const pts = WEST.map((_, i) => at(i, t)), poly = [...pts, [pts[0][0], 24.4, 0]]; m.plate(s < 0 ? poly : [...poly].reverse(), "cityEnd"); }
  if (m.lod < 2) { // 서쪽 끝의 은빛 방울과 옥상의 기계실
    const [c, r] = [[-W + 2.5, -15.5, 29.4], [6.4, 6.6, 4.6]], k = m.lod ? 6 : 12; sheet(m, Array.from({ length: k + 1 }, (_, i) => { const u = -Math.PI / 2 + (Math.PI * i) / k; return Array.from({ length: k * 2 + 1 }, (_, j) => { const v = (Math.PI * j) / k; return [c[0] + Math.cos(v) * Math.cos(u) * r[0], c[1] + Math.sin(v) * Math.cos(u) * r[1], c[2] + Math.sin(u) * r[2]]; }); }), SILVER, { closed: true });
    for (const [a, w] of [[-32, 26], [1, 26], [33, 22]]) m.box(a, 11, w, 12, 34, 40.6 - (a + 40) * 0.02, "cityBack", { roof: "roof" });
  }
  if (!m.lod) { // 아랫부분의 세모 유리창 살
    const rows = [0, 1, 2, 3].map((i) => Array.from({ length: 19 }, (_, j) => { const p = at(i, (j + (i % 2) * 0.5) / 19.5); return [p[0], p[1] - 0.12, p[2]]; }));
    rows.forEach((r, i) => r.forEach((p, j) => { if (j < 18) m.rod(p, r[j + 1], 0.09, FRAME, { sides: 4 }); const up = rows[i + 1]; if (!up) return; m.rod(p, up[j], 0.09, FRAME, { sides: 4 }); const q = i % 2 ? up[j + 1] : up[j - 1]; if (q) m.rod(p, q, 0.09, FRAME, { sides: 4 }); }));
  }
  const E = 33; m.box(E, -24.5, 13, 6, -1, 4.8, TEAL); m.solid(rect(E - 6.5, -27.5, E + 6.5, -21.5), 4.8); m.box(E, -27.52, 9.5, 0.08, -1, 3.1, DARK); if (m.lod < 2) m.wall([E - 4.6, -27.6], [E + 4.6, -27.6], 0, 3, "door", { v: 0 }); m.sign("서울특별시청", E, -27.5, 3.5, 270, 0.85, { ink: "#FFFFFF", glow: 1.6 });
  m.solid([[-W, -6], [0, -12], [W, -22], [W, 24.4], [-W, 24.4]], 38); if (!m.lod) for (const a of [-20, 0, 16, 33, 46]) m.pool(a, -29, 9, 0.6);
}

// ── 서울도서관(1926년에 지은 옛 청사) ──
export function library(m) {
  put(m, -1421.9, 6689.7, 1.3, 70, 60); const H = 17.4, B = 4.9;
  const ring = [[-42.8, 7], [-42.6, -25.9], [-41.8, -29.2], [-32, -41.9], [-27.6, -44.1], [-10.8, -44.5], [7.7, -45], [25.6, -45.3], [28.4, -43.8], [40.1, -30.6], [28.4, -20.4], [20.1, -29.9], [-22.4, -28.6], [-27.5, -22.6], [-27.3, 7]];
  m.ring(ring, -2, B, "oldHallBase"); m.ring(ring, B, H - 1.7, "oldHall"); m.ring(ring, H - 1.7, H, "oldHallTop"); m.cap(ring, H - 0.9, "roof"); m.solid(ring, H);
  if (m.lod < 2) { const lip = ring.map((a, i) => { const p = ring[(i + ring.length - 1) % ring.length], q = ring[(i + 1) % ring.length], [x, y] = out(p, q, 0.35); return shift(a, [x, y]); }); m.ring(lip, B - 0.1, B + 0.4, "oldHallTop"); m.ring(lip, H - 1.9, H - 1.4, "oldHallTop"); }
  const mid = rect(-11.4, -46, 8.2, -29); m.ring(mid, -2, 6.8, "oldHallWhite"); m.ring(mid, 6.8, H + 1.2, "oldHall"); m.ring(mid, H + 1.2, H + 2.4, "oldHallTop"); m.cap(mid, H + 1.6, "roof"); m.prism(rect(-10.6, -29.2, 8.9, -3.5), -2, 12, "oldHall", "roof");
  // 문과 걸개판, 시계
  const c = -1.6, F = -46.05; if (m.lod < 2) {
    for (const [w, h, d] of [[9.4, 5.6, 0], [8.4, 5.1, 0.05], [7.4, 4.6, 0.1]]) m.plate([[c - w / 2, F - d, 0], [c + w / 2, F - d, 0], [c + w / 2, F - d, h], [c - w / 2, F - d, h]], d ? STONE : GRANITE); for (const a of [-2.2, 0, 2.2]) m.box(c + a, F - 0.16, 1.9, 0.1, 0.5, 3.9, OAK);
    stairs(m, c - 5, c + 5, F, F - 1.6, 0.5, { cheek: 0 }); m.box(c, F - 0.2, 17.2, 0.4, 7.9, 15.2, WHITE); m.sign("어서 오세요, 서울입니다", c, F - 0.4, 10.6, 270, 2, { ink: "#23415E", glow: 0.9, most: 15.4 });
    const disc = (r, d, k) => m.plate(circle(0, 0, r, 20).map(([x, y]) => [c + x, F - d, 17.9 + y]), k); disc(1.5, 0.1, STONE); disc(1.3, 0.16, INK); disc(1.1, 0.2, paint("#E9E6DA", 0.6)); disc(0.86, 0.24, INK); if (!m.lod) { m.box(c, F - 0.3, 0.1, 0.04, 17.9, 18.6, WHITE); m.box(c + 0.25, F - 0.3, 0.55, 0.04, 17.85, 17.96, WHITE); }
  }
  // 가운데 탑과 푸른 지붕
  const tower = (r, lo, hi, skin) => { const q = r * 0.28, p = [[-r + q, -r], [r - q, -r], [r, -r + q], [r, r - q], [r - q, r], [-r + q, r], [-r, r - q], [-r, -r + q]].map(([a, b]) => [a + c, b - 37]); m.prism(p, lo, hi, skin, "oldHallTop"); return p; };
  tower(7.2, H, 20.4, "oldHallTop"); tower(6.2, 20.4, 24.6, "oldHallTower"); const top = tower(5.6, 24.6, 26.4, "oldHallTop"); if (m.lod < 2) spire(m, top, 26.4, 2.6, VERDE); if (m.lod < 2) m.lathe(c, -37, [[0.9, 28.2], [0.7, 29.4], [0.8, 29.5], [0.3, 30.4], [0.07, 30.6], [0.05, 33]], VERDE, { n: 8 });
  if (!m.lod) { for (let i = 2; i < 9; i++) m.wash(ring[i], ring[i + 1], 0.2, B + 1, "warm", { power: 0.75, step: 3 }); for (const a of [-20, -8, 5, 18]) m.pool(a, -50, 9, 0.5); m.rim(top, 26.5, "warm", { power: 0.5 }); }
}

// ── 대한성공회 서울주교좌성당: 화강석과 붉은 벽돌의 로마네스크 ──
export function anglican(m) {
  put(m, -1590.7, 6740.4, -26.1, 50, 30); const R = "terraTile", S = "angliStone", A = "angliArch";
  const nave = rect(-23, -4.6, 0, 4.4); for (const s of [1, -1]) { const [b0, b1] = s > 0 ? [4.4, 8] : [-8.6, -4.6], r = rect(-23, b0, 0, b1); m.ring(r, -3, 5.6, A); m.plate(s > 0 ? [[0, b1 + 0.5, 5.4], [-23, b1 + 0.5, 5.4], [-23, b0, 8], [0, b0, 8]] : [[-23, b0 - 0.5, 5.4], [0, b0 - 0.5, 5.4], [0, b1, 8], [-23, b1, 8]], R); m.solid(r, 8); }
  m.ring(nave, -3, 11.4, A); gable(m, -23.2, -4.6, 0, 4.4, 11.4, 3.4, R, { wall: S }); m.solid(nave, 14); m.box(-26, 0, 6, 9, -3, 7.4, S); gable(m, -29, -4.5, -23, 4.5, 7.4, 2.6, R, { wall: S });
  const wing = rect(-1, -20, 17, 20.5); m.ring(rect(0.5, -20, 13, 20.6), -3, 10.8, A); m.solid(wing, 14); // 옆으로 뻗은 익랑: 용마루가 b쪽
  for (const [b0, b1] of [[-20, 0], [0, 20.6]]) { const c = 6.7, e = 6.8; m.plate([[c + e, b0 - 0.4, 10.5], [c + e, b1 + 0.4, 10.5], [c, b1 + 0.4, 14.6], [c, b0 - 0.4, 14.6]], R); m.plate([[c - e, b1 + 0.4, 10.5], [c - e, b0 - 0.4, 10.5], [c, b0 - 0.4, 14.6], [c, b1 + 0.4, 14.6]], R); }
  m.plate([[0.5, -20, 10.8], [13, -20, 10.8], [6.7, -20, 14.4]], S); m.plate([[13, 20.6, 10.8], [0.5, 20.6, 10.8], [6.7, 20.6, 14.4]], S);
  const T = rect(1.6, -5.2, 11.8, 5); m.ring(T, 10, 17.6, S); m.ring(T, 17.6, 22.4, "angliBell"); cornice(m, T, 22.4, 0.8, S, 0.45); hip(m, 1.6, -5.2, 11.8, 5, 23.2, 3, R, { eave: 0.6 }); if (m.lod < 2) { m.rod([6.7, -0.1, 26], [6.7, -0.1, 28.4], 0.08, INK, { sides: 4 }); m.box(6.7, -0.1, 0.12, 1.2, 27.4, 27.6, INK); }
  const apse = [[13, -5.4], [24, -5.4], [28.6, -2.6], [30.6, 0.8], [28.6, 4], [24, 6.6], [13, 6.6]]; m.ring(apse, -3, 9.8, S); m.ring(apse, 9.8, 13.6, "angliBell"); cornice(m, apse, 13.6, 0.7, S, 0.4); spire(m, apse, 14.3, 2.6, R, { cross: 1.8 }); m.solid(apse, 14); if (!m.lod) for (let i = 1; i < 5; i++) m.wash(apse[i], apse[i + 1], 0, 14, "warm", { power: 0.8 });
  for (const b of [-6.4, 7.6]) { m.box(24, b, 3.4, 3.4, -3, 13.4, S); m.box(24, b, 3, 3, 13.4, 16.2, "angliBell"); hip(m, 22.3, b - 1.7, 25.7, b + 1.7, 16.2, 1.1, R, { eave: 0.3 }); }
}

// ── 환구단 황궁우: 세 겹 지붕의 여덟 모 집 ──
export function hwangudan(m) {
  put(m, -1266.6, 6514.2, 17.8, 14, 14); const o = { n: 8, from: 22.5, to: 382.5 }, base = circle(0, 0, 9.6, 8), two = circle(0, 0, 8, 8), turn = (r) => r.map(([a, b]) => { const c = Math.cos(Math.PI / 8), s = Math.sin(Math.PI / 8); return [a * c - b * s, a * s + b * c]; }), [p, q] = [turn(base), turn(two)];
  m.prism(p, -2, 1.1, "gidan", "paving"); m.prism(q, 1.1, 2.1, "gidan", "paving"); m.solid(p, 1.1); m.solid(q, 2.1); m.deck(p, 1.1); m.deck(q, 2.1); balustrade(m, p, 1.1, { every: 1.9, gaps: [[5, 2.2, 5.2]] }); balustrade(m, q, 2.1, { every: 1.8, gaps: [[5, 1.6, 4.6]] });
  let h = 2.1; const roof = (r, e, y, rise, to) => { m.lathe(0, 0, [[r + 0.3, y - 0.9], [e - 0.15, y]], "rafter", o); m.lathe(0, 0, [[e - 0.15, y], [e, y + 0.3]], "makse", o); m.lathe(0, 0, [[e, y + 0.3], [(e + to) / 2 + 0.1, y + 0.3 + rise * 0.38], [to, y + 0.3 + rise]], "giwa", o); if (m.lod < 2) for (let k = 0; k < 8; k++) { const t = ((22.5 + k * 45) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); m.rod([c * e, s * e, y + 0.45], [c * to, s * to, y + 0.42 + rise], 0.17, TILES, { sides: 5 }); } };
  m.lathe(0, 0, [[5.4, h], [5.4, h + 3.4]], "danDoor", o); m.lathe(0, 0, [[5.5, h + 3.4], [5.5, h + 4], [6.3, h + 4.7]], "danBeam", o); if (m.lod < 2) for (let k = 0; k < 8; k++) { const t = ((22.5 + k * 45) * Math.PI) / 180; m.lathe(Math.cos(t) * 5.5, Math.sin(t) * 5.5, [[0.25, h], [0.24, h + 4]], RED, { n: 7, smooth: true }); }
  roof(6.2, 7.8, h + 4.7, 1.6, 4.5); h += 6.5; m.lathe(0, 0, [[4.3, h], [4.3, h + 1.5], [5, h + 2.1]], "danBeam", o); roof(4.9, 6.3, h + 2.1, 1.4, 3.4); h += 3.8; m.lathe(0, 0, [[3.2, h], [3.2, h + 1.4], [3.9, h + 2]], "danSash", o); roof(3.8, 5.2, h + 2, 3, 0.3); if (m.lod < 2) m.lathe(0, 0, [[0.5, h + 5], [0.65, h + 5.5], [0.25, h + 5.9], [0.45, h + 6.3], [0, h + 7]], GRANITE, { n: 8, smooth: true }); m.solid(circle(0, 0, 5.4, 8), 20);
}
