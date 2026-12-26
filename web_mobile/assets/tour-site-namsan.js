// 명동성당과 N서울타워
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside11";
import { DARK, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside11";
import { put } from "./tour-site-hanok.js?v=20261226inside11";
import { gable, IRON, spire, stairs, STONE } from "./tour-site-stone.js?v=20261226inside11";
import { MADE, paint } from "./tour-world.js?v=20261226inside11";

const PANE = paint("#3A4650", MADE.glass), CON = paint("#D9D8D2", MADE.concrete), RED = paint("#B5473A", 0.05);

// ── 명동성당: 붉은 벽돌과 잿빛 벽돌의 1898년 고딕 성당 ──
export function myeongdong(m) {
  put(m, -589.9, 6316.6, 120.05, 74, 34); const B = "mdBrick", G = "mdGrey", C = "mdCopper";
  // 뾰족한 창: 벽 앞(b쪽 s)에 잿빛 테두리와 유리를 붙인다
  const lancet = (a, b, w, low, high, s) => { if (m.lod > 1) return; const pts = (k, d) => { const t = high - w * 0.9, l = [[-w / 2 - k, low - k], [w / 2 + k, low - k], [w / 2 + k, t], [w * 0.32 + k * 0.7, t + w * 0.5 + k * 0.4], [0, high + k * 1.4], [-w * 0.32 - k * 0.7, t + w * 0.5 + k * 0.4], [-w / 2 - k, t]].map(([x, h]) => [a + x * (s < 0 ? 1 : -1), b + s * d, h]); return l; }; m.plate(pts(0.34, 0.05), G); m.plate(pts(0, 0.1), PANE); if (!m.lod) { m.box(a, b + s * 0.13, 0.1, 0.06, low, high - 0.3, STONE); for (let h = low + 1; h < high - w; h += 1.1) m.box(a, b + s * 0.13, w, 0.05, h, h + 0.05, IRON); } };
  const rose = (a, b, r, h, s) => { if (m.lod > 1) return; const disc = (R, d, k) => m.plate(arc(0, 0, R, 0, 336, 15).map(([x, y]) => [a, b + x * s, h + y]).map(([x, y, z]) => [x + s * d, y, z]), k); disc(r + 0.4, 0.06, G); disc(r, 0.12, PANE); };
  // 큰 방: 가운데 신랑과 양옆의 낮은 측랑
  const nave = rect(-20, -5.3, 34, 5.3); m.ring(nave, -4, 16.6, B); gable(m, -20, -5.3, 34, 5.3, 16.6, 6.6, C, { wall: B, eave: 0.5 }); m.solid(nave, 23);
  for (const s of [1, -1]) {
    const r = s > 0 ? rect(-8.6, 5.3, 33, 11.2) : rect(-8.6, -11.2, 33, -5.3); m.ring(r, -4, 8.4, B); m.solid(r, 11); m.plate(s > 0 ? [[33.3, 11.6, 8.2], [-8.6, 11.6, 8.2], [-8.6, 5.3, 11.6], [33.3, 5.3, 11.6]] : [[-8.6, -11.6, 8.2], [33.3, -11.6, 8.2], [33.3, -5.3, 11.6], [-8.6, -5.3, 11.6]], C); m.plate(s > 0 ? [[33, 5.3, 8.4], [33, 11.2, 8.4], [33, 5.3, 11.6]] : [[33, -11.2, 8.4], [33, -5.3, 8.4], [33, -5.3, 11.6]], B);
    for (let k = 0; k < 8; k++) { const a = -6 + k * 5.1; lancet(a, s * 11.2, 1.7, 2.2, 7.2, s); lancet(a, s * 5.3, 1.5, 12.2, 15.6, s); if (m.lod < 2 && k < 7) { m.box(a + 2.55, s * 11.6, 0.9, 1, -4, 7.2, G); m.box(a + 2.55, s * 11.5, 0.7, 0.7, 7.2, 8, G); m.box(a + 2.55, s * 5.5, 0.6, 0.5, 11, 16.6, G); } }
    // 가로지르는 익랑
    const t = s > 0 ? rect(-20, 5.3, -8.6, 15.6) : rect(-20, -15.6, -8.6, -5.3), end = s * 15.6, c = -14.3; m.ring(t, -4, 16.6, B); m.solid(t, 22); const e = 6.2, y = s * 16; for (const q of [1, -1]) { const p = [[c + q * e, 0, 16.2], [c + q * e, y, 16.2], [c, y, 23.2], [c, 0, 23.2]]; m.plate(q * s > 0 ? p : [...p].reverse(), C); } m.plate(s > 0 ? [[-8.6, end, 16.6], [-20, end, 16.6], [c, end, 23]] : [[-20, end, 16.6], [-8.6, end, 16.6], [c, end, 23]], B);
    lancet(c, end, 3.4, 5.4, 14.6, s); lancet(c, end, 1.5, 0.2, 3.4, s); if (m.lod < 2) for (const a of [-20, -8.6]) { m.box(a, end, 1.5, 1.5, -4, 17.6, G); spire(m, rect(a - 0.75, end - 0.75, a + 0.75, end + 0.75), 17.6, 2.8, C); }
    // 정면의 낮은 박공과 작은 탑
    const f = s > 0 ? rect(33, 4, 36.5, 11.4) : rect(33, -11.4, 36.5, -4); m.ring(f, -4, 12, B); m.cap(f, 12, C); m.solid(f, 12); m.plate(s > 0 ? [[36.55, 4, 12], [36.55, 11.4, 12], [36.55, 7, 15.4]] : [[36.55, -11.4, 12], [36.55, -4, 12], [36.55, -7, 15.4]], B, { both: true }); if (m.lod < 2) { m.box(35.6, s * 11, 1.6, 1.6, -4, 14, G); spire(m, rect(34.8, s * 11 - 0.8, 36.4, s * 11 + 0.8), 14, 3.6, C); const at = (k, h, x) => [36.58 + x, s * 7.4 + k, h]; m.plate([at(-1.1, 0.3, 0.05), at(1.1, 0.3, 0.05), at(1.1, 3, 0.05), at(0, 4.6, 0.05), at(-1.1, 3, 0.05)], G); m.plate([at(-0.8, 0.3, 0.1), at(0.8, 0.3, 0.1), at(0.8, 2.8, 0.1), at(0, 4, 0.1), at(-0.8, 2.8, 0.1)], IRON); } rose(36.55, s * 7.4, 1.1, 8.2, 1);
  }
  // 제단 쪽의 둥근 끝
  const apse = [[-20, -5.3], [-20, 5.3], [-26.5, 5.3], [-30.6, 2.6], [-30.6, -2.6], [-26.5, -5.3]], amb = [[-20, -12], [-20, 12], [-27, 12], [-31, 6], [-31, -6], [-27, -12]]; m.ring(apse, -4, 16.6, B); spire(m, apse, 16.6, 6.4, C, { cross: 1.6 }); m.ring(amb, -4, 7.4, B); m.solid(amb, 12); amb.forEach((p, i) => { const q = amb[(i + 1) % 6], r = apse[i], t = apse[(i + 1) % 6]; if (i) m.plate([[...p, 7.4], [...q, 7.4], [...t, 10.4], [...r, 10.4]], C); });
  // 종탑: 시계와 여덟 모 첨탑
  const T = rect(33.4, -4.1, 41.4, 4.1); m.ring(T, -4, 28.6, B); m.solid(T, 44); if (m.lod < 2) for (const a of [33.4, 41.4]) for (const b of [-4.1, 4.1]) { m.box(a, b, 1.8, 1.8, -4, 29.4, G); m.lathe(a, b, [[1, 29.4], [1, 31.6], [1.2, 31.8]], G, { n: 8 }); m.lathe(a, b, [[1.2, 31.8], [0, 35.4]], C, { n: 8 }); }
  for (const h of [11.4, 20.6, 28]) m.ring(rect(33.1, -4.4, 41.7, 4.4), h, h + 0.6, G); const o = circle(37.4, 0, 4, 8); m.ring(o, 28.6, 31.4, G); spire(m, o, 31.4, 13.6, C); m.rod([37.4, 0, 44.6], [37.4, 0, 47.6], 0.1, IRON, { sides: 4 }); m.box(37.4, 0, 0.12, 1.4, 46.2, 46.4, IRON);
  if (m.lod < 2) {
    const at = (k, h, x) => [41.4 + x, k, h], door = (w, low, t, x, skin) => m.plate([at(-w, low, x), at(w, low, x), at(w, t, x), at(w * 0.6, t + w * 0.8, x), at(0, t + w * 1.35, x), at(-w * 0.6, t + w * 0.8, x), at(-w, t, x)], skin); door(2.5, 0.4, 4, 0.06, G); door(2, 0.4, 3.9, 0.12, STONE); door(1.6, 0.4, 3.8, 0.18, IRON); door(1.7, 13, 17, 0.06, G); door(1.3, 13.2, 16.8, 0.12, PANE); door(1.2, 24.4, 26, 0.06, G);
    for (const [x, y] of [[1, 0], [0, 1], [0, -1]]) { const p = (r, d) => arc(0, 0, r, 0, 336, 15).map(([u, v]) => (x ? [41.4 + d, u, 23 + v] : [37.4 - u * y, y * (4.1 + d), 23 + v])); m.plate(p(1.6, 0.08), STONE); m.plate(p(1.35, 0.14), paint("#EDE9DA", 0.7)); if (!m.lod && x) { m.box(41.58, 0, 0.05, 0.1, 23, 24.1, IRON); m.box(41.58, 0.35, 0.05, 0.75, 22.95, 23.05, IRON); } } for (const s of [1, -1]) lancet(37.4, s * 4.1, 1.7, 14, 19.4, s);
    for (let i = m.lod ? 6 : 0; i < 9; i++) { const far = 42.7 + i * 0.32, r = rect(41.3, -3 - i * 0.12, far, 3 + i * 0.12), top = 0.4 - i * 0.17; m.prism(r, -2.5, top, STONE, STONE); m.deck(r, top); } // 문 앞의 돌계단
  }
  if (!m.lod) { m.pool(46, 0, 12, 0.9); for (const s of [1, -1]) for (const a of [-14, 4, 22]) m.pool(a, s * 15, 9, 0.5); }
}

// ── N서울타워 ──
export function ntower(m) {
  put(m, -500, 4987, 0, 20, 20); const F = 8.1, plaza = [[-48.1, -6.4], [-39, -36.8], [19.4, -20.7], [18.7, -16.3], [23.7, -15], [20.2, 5.2], [11.2, 3.1], [9.2, 11.6], [11, 12.1], [7.5, 25.6], [3.5, 24.7], [-0.3, 38.7], [-39.2, 28.4], [-31.5, 0.7], [-38.7, -1.4], [-38, -3.9]];
  // 탑의 밑을 두른 서울타워플라자: 비탈에 선 유리 건물의 지붕이 마당이다. 땅이 마당만큼 높은 서쪽(13번 변부터)은 트여 있고 나머지는 난간으로 막는다
  m.prism(plaza, -14, F, "ntDrum", "paving"); m.deck(plaza, F); plaza.forEach((p, i) => { const q = plaza[(i + 1) % 16]; if (i > 12) return; m.fence(p, q, -99, F + 1.1); if (m.lod < 2) { m.wall(p, q, F, F + 1.1, "empireRail"); m.wall(q, p, F, F + 1.1, "empireRail"); } });
  const n = m.lod > 1 ? 10 : m.lod ? 20 : 40, L = (pts, skin, more = {}) => m.lathe(0, 0, pts, skin, { n, smooth: false, ...more });
  L([[13, -6], [13, 11.6], [13.4, 11.8], [13.4, 12.8]], "ntDrum"); m.cap(circle(0, 0, 13.4, n), 12.4, "roofGreen"); m.solid(circle(0, 0, 13, 10), 13);
  L([[5.6, 8], [5.1, 36], [4.6, 62], [4.2, 104]], "ntShaft", { smooth: true }); m.solid(circle(0, 0, 5.4, 8), 140);
  for (const [h, r] of [[36, 8.6], [50, 9]]) { L([[5, h - 1.6], [r, h], [r, h + 0.6]], STEEL); m.cap(circle(0, 0, r, n), h + 0.6, DARK); if (m.lod < 2) { for (let k = 0; k < (m.lod ? 8 : 24); k++) { const t = (k / (m.lod ? 8 : 24)) * Math.PI * 2; m.rod([Math.cos(t) * r, Math.sin(t) * r, h + 0.6], [Math.cos(t) * r, Math.sin(t) * r, h + 2], 0.07, WHITE, { sides: 4 }); } L([[r, h + 1.95], [r, h + 2.1]], WHITE); L([[r - 0.1, h + 2.1], [r - 0.1, h + 1.95]], WHITE); } } L([[6.8, 38], [6.8, 48.6]], "ntCage");
  // 전망대: 밑이 좁은 접시, 네 층의 유리, 지붕
  L([[4.2, 103], [7.4, 106], [10.2, 109.6]], "ntUnder"); L([[10.2, 109.6], [10.4, 113.6]], "ntGlass"); L([[10.4, 113.6], [10.9, 114], [10.9, 114.7], [10.2, 115]], WHITE); L([[10.2, 115], [9.9, 119.4]], "ntGlass"); L([[9.9, 119.4], [10.4, 119.8], [10.4, 120.4], [9.6, 120.7]], WHITE); L([[9.6, 120.7], [9.2, 125]], "ntGlass"); L([[9.2, 125], [9.7, 125.3], [9.7, 126], [8.8, 126.2]], WHITE); L([[8.8, 126.2], [8.3, 130]], "ntGlass"); L([[8.3, 130], [8.8, 130.3], [8.8, 131], [6, 132.4], [4.4, 132.6], [4.2, 139.6], [0, 140.4]], WHITE);
  // 철탑: 붉고 흰 칸이 번갈아 놓인다
  for (let k = 0; k < 7; k++) { const h0 = 140 + k * 10.4, h1 = h0 + 10.4, r0 = 3.4 - k * 0.38, r1 = r0 - 0.38, S = k % 2 ? CON : RED; if (m.lod > 1) { L([[r0, h0], [r1, h1]], S, { n: 5 }); continue; } for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2 + 0.785, u = t + Math.PI / 2, p = (r, a, h) => [Math.cos(a) * r, Math.sin(a) * r, h]; m.rod(p(r0, t, h0), p(r1, t, h1), 0.2, S, { sides: 4 }); if (!m.lod) { m.rod(p(r0, t, h0), p(r1, u, h1), 0.1, S, { sides: 4 }); m.rod(p(r0, u, h0), p(r1, t, h1), 0.1, S, { sides: 4 }); } m.rod(p(r0, t, h0), p(r0, u, h0), 0.13, S, { sides: 4 }); } L([[r0 * 0.42, h0], [r1 * 0.42, h1]], S, { n: 6 }); } m.rod([0, 0, 212], [0, 0, 236.5], 0.42, CON, { thin: 0.1 }); if (!m.lod) for (const h of [212.6, 176, 140]) m.spot([0, 0, h], "red", { size: 2.4 });
  if (!m.lod) { m.rim(circle(0, 0, 10.95, 40), 114.4, "white", { power: 0.8 }); m.rim(circle(0, 0, 9.75, 40), 125.7, "white", { power: 0.8 }); for (let k = 0; k < 6; k++) { const t = (k * Math.PI) / 3; m.pool(Math.cos(t) * 17, Math.sin(t) * 17, 10, 0.8); } }
}

// ── 남산 팔각정 ──
export function octagon(m) {
  put(m, -532, 5024, 10, 10, 10); const o = { n: 8, from: 22.5, to: 382.5 }, base = circle(0, 0, 8.4, 8), turn = base.map(([a, b]) => [a * 0.9239 - b * 0.3827, a * 0.3827 + b * 0.9239]); m.prism(turn, -3, 1.3, "gidan", "paving"); m.solid(turn, 1.3); m.deck(turn, 1.3); stairs(m, -2.4, 2.4, -7.7, -10, 1.3, { cheek: 0.4 });
  for (let k = 0; k < 8; k++) { const t = ((22.5 + k * 45) * Math.PI) / 180; m.lathe(Math.cos(t) * 5.6, Math.sin(t) * 5.6, [[0.3, 1.3], [0.28, 5.4]], paint("#8E3B2C", 0.05), { n: 8, smooth: true }); m.solid(circle(Math.cos(t) * 5.6, Math.sin(t) * 5.6, 0.3, 6), 5.4); }
  m.lathe(0, 0, [[5.7, 4.9], [5.7, 5.6], [6.8, 6.4]], "danBeam", o); m.lathe(0, 0, [[5.4, 5.6], [5.4, 4.9]], "danBeam", o); m.lathe(0, 0, [[5.6, 5.5], [8.5, 6.9]], "rafter", o); m.lathe(0, 0, [[8.5, 6.9], [8.7, 7.25]], "makse", o); m.lathe(0, 0, [[8.7, 7.25], [4.6, 9], [0.4, 12]], "giwa", o); if (m.lod < 2) m.lathe(0, 0, [[0.5, 11.9], [0.6, 12.6], [0.2, 13], [0.4, 13.5], [0, 14.4]], STONE, { n: 8, smooth: true }); if (!m.lod) m.pool(0, 0, 9, 0.8);
}
