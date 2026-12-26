// 서울 바깥쪽의 큰 건물 1: 서울식물원 온실, 현충원의 현충문과 현충탑과 현충관, 뚝섬 자벌레
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, inset, mass, mix, plant, sheet, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { court, LIME, put, ridge } from "./tour-site-hanok.js?v=20261227bangbae3";
import { hip, stairs } from "./tour-site-stone.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const CHALK = paint("#DAD8CF", MADE.stone), GRANITE = paint("#B9B5AA", MADE.stone), COAL = paint("#26282A", MADE.stone), BRONZE = paint("#4A4338", MADE.metal);
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
// 아래 고리에서 위 고리로 좁아지거나 벌어지는 덩어리. h1을 묶음으로 주면 꼭대기가 비스듬하다
const taper = (m, r0, h0, r1, h1, skin, roof = skin) => { const up = (i) => (Array.isArray(h1) ? h1[i] : h1); r0.forEach((p, i) => { const j = (i + 1) % r0.length; m.plate([[...p, h0], [...r0[j], h0], [...r1[j], up(j)], [...r1[i], up(i)]], skin); }); if (roof) m.plate(r1.map((p, i) => [...p, up(i)]), roof); };
// 점들을 부드럽게 잇는 줄(두 점 사이를 k토막으로)
const flow = (pts, k) => pts.slice(1).flatMap((q, i) => { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 2)]; return Array.from({ length: k }, (_, s) => { const t = s / k; return p.map((v, j) => 0.5 * (2 * v + (q[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * q[j] - b[j]) * t * t + (3 * v - a[j] - 3 * q[j] + b[j]) * t ** 3)); }); }).concat([pts[pts.length - 1]]);

// ── 서울식물원 온실: 가장자리가 물결치며 솟고 가운데가 접시처럼 꺼진 둥근 유리집 ──
export function botanic(m) {
  put(m, -14040.5, 6999.6, 0); const n = m.lod > 1 ? 32 : m.lod ? 48 : 96, TAU = Math.PI * 2, rim = (t) => 23.6 + 2.1 * Math.cos(t * 8), far = (t) => 47 + 2.2 * Math.cos(t * 8), at = (t, r, h) => [Math.cos(t) * r, Math.sin(t) * r, h], round = (f) => Array.from({ length: n + 1 }, (_, j) => f((j / n) * TAU));
  const side = (t, s, d = 0) => at(t, 43.4 + (far(t) - 43.4) * s ** 1.3 + d, 0.6 + (rim(t) - 0.6) * s), dish = (t, q, up = 0) => { const r = far(t) - 1.8 + (7.4 - far(t) + 1.8) * q, k = Math.max(0, r - 7.4) / 38; return at(t, r, 12.6 + 10.2 * k ** 1.7 + 2.1 * Math.cos(t * 8) * k ** 3 + up); };
  sheet(m, (m.lod > 1 ? [0, 1] : [0, 0.3, 0.65, 1]).map((s) => round((t) => side(t, s))), "otDome", { windows: true, closed: true, units: Array.from({ length: n + 1 }, (_, j) => (j * 278.4) / n) });
  sheet(m, (m.lod > 1 ? [0, 0.5, 1] : [0, 0.18, 0.38, 0.6, 0.82, 1]).map((q) => round((t) => dish(t, q))), "otEtfe", { windows: true, closed: true, units: (i, j) => (j * 192) / n });
  sheet(m, [[-0.1, -0.5], [1.3, 0], [1.3, 0.9], [-0.9, 1.25], [-2, -0.9]].map(([d, h]) => round((t) => at(t, far(t) + d, rim(t) + h))), "otWhite", { closed: true });
  m.lathe(0, 0, [[45, -4], [45, 0.55], [43.2, 0.62]], GRANITE, { n: m.lod ? 24 : 48 }); m.solid(circle(0, 0, 44, 20), 24); m.lathe(0, 0, [[8.3, 12.2], [8.3, 13.5], [6.9, 13.7], [6.9, 12.5], [0, 12.6]], "otWhite", { n: m.lod ? 12 : 28 });
  // 식물문화센터: 온실 북쪽에 붙은 낮은 집과 흰 네모 집
  const low = [[-14.5, -16.4], [39.5, -16.4], [30.5, -1.1], [15.9, 0.2], [14.6, 9.2], [19.1, 9.3], [20.8, 20.5], [5.6, 21.2], [5.1, 11.2], [-1.7, 11.5], [5.5, 5]], tall = [[-36, 1.9], [-14.5, -16.4], [5.5, 5], [-14.7, 23.2]];
  const annex = () => { put(m, -14041.5, 7073.5, 2.86); m.ring(low, -4, 0, GRANITE, { blank: true }); m.ring(low, 0, 5.2, "jcHall"); m.ring(inset(low, -0.7), 5.2, 7, "otWhite"); m.cap(inset(low, -0.7), 5.2, WHITE, { down: true, dim: 0.3 }); m.cap(inset(low, -0.7), 7, "roofGreen"); m.solid(low, 7); m.ring(tall, -4, 0, GRANITE, { blank: true }); mass(m, tall, 0, 4.4, "jcHall", { roof: null }); mass(m, tall, 4.4, 17.6, "otCity", { roof: "ntsRoof", under: WHITE }); m.solid(tall, 17.6); };
  if (!near(m)) { annex(); return; }
  // 세모로 엮은 흰 살과 허리띠, 지붕의 살
  const k = m.lod ? 24 : 48; for (let i = 0; i < k; i++) for (const s of [-1, 1]) { const t = (i / k) * TAU; m.rod(side(t, 0, 0.2), side(t + (s * TAU) / 32, 1, 0.25), m.lod ? 0.2 : 0.13, WHITE, { sides: 4 }); }
  for (let i = 0; i < 16; i++) { const t = ((i + 0.5) / 16) * TAU; m.rod(side(t, 0, 0.5), side(t, 1, 0.4), 0.34, WHITE, { sides: m.lod ? 4 : 6 }); if (!m.lod) for (let q = 0; q < 4; q++) m.rod(dish(t, q / 4, 0.15), dish(t, (q + 1) / 4, 0.15), 0.2, WHITE, { sides: 4 }); }
  if (!m.lod) { for (const s of [0.33, 0.66]) sheet(m, [round((t) => side(t, s, 0.24)), round((t) => side(t, s + 0.014, 0.24))], WHITE, { closed: true }); for (const q of [0.25, 0.5, 0.75]) sheet(m, [round((t) => dish(t, q, 0.16)), round((t) => dish(t, q + 0.012, 0.16))], WHITE, { closed: true }); }
  // 동쪽 문간
  const gate = rect(41, -7.5, 51.5, 7.5); m.ring(gate, -3, 0, GRANITE); m.ring(gate, 0, 4.4, "jcHall"); m.prism(inset(gate, -0.9), 4.4, 5.5, "otWhite", "otWhite", { under: WHITE }); m.wall([51.58, -3.3], [51.58, 3.3], 0, 2.9, "door", { v: 0 }); m.solid(gate, 5.5); m.sign("서울식물원", 52.4, 0, 5.75, 0, 1.7, { ink: "#4C6B57", glow: 2.6, most: 13 }); m.sign("SEOUL BOTANIC PARK", 52.45, 0, 4.62, 0, 0.62, { ink: "#4C6B57", glow: 1.6, most: 12, out: 0.05 }); m.pool(56, 0, 9, 0.7);
  for (let i = 0; i < 16; i++) { const t = (i / 16) * TAU; m.line(side(t, 0.02, 0.4), side(t, 0.5, 0.4), "warm", { power: 0.35, size: 0.06 }); }
  { const g = rect(7, 43, 15, 58.5); m.ring(g, 0, 4.6, "hallGlass"); m.cap(g, 4.6, "otWhite"); m.solid(g, 4.6); }
  annex(); for (const [p, q] of [[low[0], low[1]], [low[1], low[2]]]) m.wash(p, q, 5, 1, "warm", { power: 0.25 }); m.sign("식물문화센터", 13, -17.1, 5.5, -90, 1, { ink: "#4C6B57", glow: 2, most: 12 }); plant(m, 16.5, [[-14, 3, 11, 8, 3, "otWhite"]]); plant(m, 7, [[24, -9, 8, 5, 1.6, "louver"]]); awning(m, [31, -16.4], [38, -16.4], 4, 3.6, { skin: WHITE, posts: 2, light: 0.8 });
}

// 흰 회로 마루를 바른 맞배지붕: 가운데 [a, b], 처마 끝의 폭 W와 깊이 D, 처마 높이 E, 솟은 높이 rise
function tiled(m, a, b, W, D, E, rise, fat = 0.62) {
  const N = near(m) ? (m.lod ? 3 : 6) : 2, ts = Array.from({ length: N + 1 }, (_, i) => i / N), us = near(m) ? [-1, -0.7, -0.35, 0, 0.35, 0.7, 1] : [-1, 0, 1], H = (t, u = 1) => E + rise * t * (0.62 + 0.38 * t) + 0.45 * Math.abs(u) ** 2.6, B = (s, t) => b - s * (D / 2) * (1 - t);
  for (const s of [1, -1]) { sheet(m, ts.map((t) => us.map((u) => [a + (u * s * W) / 2, B(s, t), H(t, u)])), "otTile", { units: (i, j) => (us[j] * W) / 2 }); m.wall([a - (s * W) / 2, B(s, 0)], [a + (s * W) / 2, B(s, 0)], E - 0.4, E + 0.06, CHALK); const x = a + s * (W / 2 - 0.5); m.plate([...ts.map((t) => [x, B(-s, t), H(t) - 0.05]), ...ts.slice(0, -1).reverse().map((t) => [x, B(s, t), H(t) - 0.05])], "otPlaster"); }
  m.cap(rect(a - W / 2 + 0.2, b - D / 2, a + W / 2 - 0.2, b + D / 2), E - 0.4, "otRafter", { down: true, dim: 0.15 }); if (!near(m)) return;
  ridge(m, us.map((u) => [a + (u * W) / 2, b, H(1, u) - 0.1]), fat, fat * 1.35, LIME); for (const s of [1, -1]) for (const e of [1, -1]) ridge(m, ts.filter((_, i) => i % 2 === 0 || i === N).reverse().map((t) => [a + s * (W / 2 - 0.3), B(e, t), H(t)]), fat * 0.7, fat * 0.7, LIME);
}

// ── 현충문: 기둥과 공포까지 모두 희고, 푸른빛 도는 기와를 얹은 문 ──
export function hyeonchungmun(m) {
  put(m, -1828, -560, 142.6); level(m, 0, -13); const F = 1.1, T = 6.3, base = rect(-10.8, -8.6, 10.8, 8.6); m.ring(base, -4, F, "gidan"); m.cap(base, F, "paving"); m.solid(base, F); m.deck(base, F);
  for (const s of [-1, 1]) { const w = rect(s * 14.45 - 5.35, -3.3, s * 14.45 + 5.35, 3.3), g = rect(s * 15.6 - 5, -4.2, s * 15.6 + 5, 4.2); m.ring(g, -4, F - 0.15, "gidan"); m.cap(g, F - 0.15, "paving"); m.ring(w, F - 0.2, F + 1, "otBrick"); m.ring(w, F + 1, 4.6, "otWing"); m.solid(w, 7); tiled(m, s * 14.6, 0, 12.4, 9.6, 4.9, 2.7, 0.45); m.box(s * 8.7, 0, 0.5, 11.4, F, 5.7, "otBrick", { roof: null }); m.solid(rect(s * 8.7 - 0.3, -6, s * 8.7 + 0.3, 6), T); }
  tiled(m, 0, 0, 22, 17, 8.2, 4.8); taper(m, rect(-9, -6.3, 9, 6.3), T, rect(-9.9, -7.6, 9.9, 7.6), 7.82, "otBracket", null);
  for (const b of [-6, 0, 6]) m.box(0, b, 17.8, 0.5, 5.4, T, "otBeam"); for (const s of [-1, 1]) m.box(s * 8.7, 0, 0.62, 12.4, 5.7, T, "otBeam"); if (!near(m)) return;
  m.cap(rect(-8.5, -5.8, 8.5, 5.8), T - 0.05, "otRafter", { down: true, dim: 0.2 }); for (const b of [-6, 0, 6]) for (const a of [-8.7, -2.9, 2.9, 8.7]) { m.column(a, b, 0.44, F + 0.25, 5.45, CHALK, { n: m.lod ? 6 : 14 }); m.box(a, b, 1.2, 1.2, F, F + 0.25, GRANITE); if (!m.lod && Math.abs(b) > 1) for (const e of [-1, 1]) m.box(a + e * 0.75, b, 1, 0.3, 5, 5.42, CHALK); }
  stairs(m, -8, 8, -8.6, -11, F, { cheek: 0.6 }); stairs(m, -8, 8, 8.6, 11, F, { cheek: 0.6 }); m.box(0, -7.95, 4.6, 0.24, 6.05, 7.7, COAL); m.box(0, -7.88, 4.9, 0.16, 5.92, 7.83, CHALK); m.sign("현충문", 0, -8.08, 6.35, -90, 1.05, { ink: "#EDEBE2", glow: 0.7, most: 4, out: 0.05 });
  if (m.lod) return;
  // 문 앞을 지키는 돌 호랑이 한 쌍
  for (const s of [-1, 1]) { const a = s * 13, b = -12.5, G = m.foot(a, b); m.box(a, b, 1.7, 2.8, G - 1, G + 1.3, GRANITE); m.lathe(a, b + 0.35, [[0.5, G + 1.3], [0.66, G + 1.75], [0.48, G + 2.6], [0.3, G + 3]], GRANITE, { n: 9, smooth: true }); m.lathe(a, b - 0.1, [[0.05, G + 2.72], [0.4, G + 2.95], [0.43, G + 3.25], [0.05, G + 3.6]], GRANITE, { n: 9, smooth: true }); for (const e of [-0.25, 0.25]) m.rod([a + e, b - 0.6, G + 1.3], [a + e, b - 0.1, G + 2.7], 0.15, GRANITE, { sides: 6 }); }
  m.wash([-8.6, -6.45], [8.6, -6.45], 5.4, 7.8, "warm", { power: 0.3 }); for (const s of [-1, 1]) { m.wash([s * 14.45 - 5.3, -3.4], [s * 14.45 + 5.3, -3.4], F, 4.6, "warm", { power: 0.25 }); m.pool(s * 5, -10, 8, 0.5); }
}

// ── 현충탑: 둥근 돌 원반 위에 십자로 솟은 화강석 탑과 양옆으로 둘러선 돌벽 ──
export function hyeonchungtap(m) {
  put(m, -1875, -628, 142.6); level(m, 0, -17); const F = 1.4, S = "otTap", D = F + 5.1, TURN = [(s, o) => [s, -o], (s, o) => [o, s], (s, o) => [-s, o], (s, o) => [-o, -s]];
  // 탑: 앞뒤의 좁은 날이 가장 높고, 양옆의 날은 바깥이 조금 치켜 올라간다
  taper(m, rect(-0.85, -3.3, 0.85, 3.3), D, rect(-0.7, -2.15, 0.7, 2.15), F + 29.6, S); for (const s of [-1, 1]) taper(m, rect(Math.min(0, s * 3.25), -1, Math.max(0, s * 3.25), 1), D, rect(Math.min(0, s * 2.1), -0.8, Math.max(0, s * 2.1), 0.8), s < 0 ? [F + 28.9, F + 28, F + 28, F + 28.9] : [F + 28, F + 28.9, F + 28.9, F + 28], S); taper(m, rect(-2.35, -2.35, 2.35, 2.35), D, rect(-1.5, -1.5, 1.5, 1.5), F + 27.2, S);
  // 원반 위에 꽃받침처럼 벌어진 각진 돌판
  const leaf = (t, turn, w0, w1, o0, o1, tall) => { const c = Math.cos(turn), s = Math.sin(turn), at = (w, o) => { const [a, b] = t(w, o); return [a * c - b * s, a * s + b * c]; }; taper(m, [at(-w0, o0 + 1), at(w0, o0 + 1), at(w0, 1.6), at(-w0, 1.6)], D - 0.05, [at(-w1, o1), at(w1, o1), at(w1, 1.6), at(-w1, 1.6)], D + tall, S); };
  for (const t of TURN) { leaf(t, 0, 2.7, 3.9, 3.6, 5.5, 1.75); if (near(m)) leaf(t, Math.PI / 4, 1.7, 2.7, 4.2, 6.2, 2.35); }
  m.lathe(0, 0, [[6.4, F + 3.1], [7.6, F + 3.25], [7.9, F + 3.5], [7.9, F + 4.9], [7.7, F + 5.1], [0, F + 5.12]], S, { n: m.lod ? 16 : 44 }); m.lathe(0, 0, [[5.7, F], [5.7, F + 3.2]], COAL, { n: m.lod ? 12 : 28 }); m.solid(circle(0, 0, 5.7, 14), F + 8);
  // 제단과 돌계단
  const T = [[-14.5, 6], [-14.5, -3], [-11.6, -12.5], [11.6, -12.5], [14.5, -3], [14.5, 6]]; m.ring(T, -5, F, "gidan"); m.cap(T, F, "paving"); m.solid(T, F); m.deck(T, F); stairs(m, -11.6, 11.6, -12.5, -16.2, F, { cheek: 0.7 });
  // 탑을 감싸는 거친 돌벽과 그 뒤의 낮은 집(잔디 지붕)
  for (const s of [-1, 1]) {
    const k = m.lod ? 5 : 12, [t0, t1] = s > 0 ? [20, 71] : [109, 160], high = (i) => { const d = i / k; return 4.1 + 1.9 * (s > 0 ? 1 - d : d); }, front = arc(0, -22, 26.6, t1, t0, k), back = arc(0, -22, 27.7, t0, t1, k), rear = arc(0, -22, 36.5, t0, t1, k), ring = [...rear, ...front];
    m.bend(front, -5, high, "otRelief"); m.bend(back, 3.2, (i) => high(k - i), S); sheet(m, [front, back.slice().reverse()].map((l) => l.map((p, i) => [...p, high(i)])), S); m.bend(rear, -5, 3.9, S); m.wall(rear[k], front[0], -5, high(0), S, { lowB: -5, highB: high(0) }); m.wall(front[k], rear[0], -5, high(k), S); m.cap(ring, 3.4, "lawn"); m.solid(ring, 4);
    if (m.lod) continue; const [ca, cb] = [s * 23.6, -15.2], G = m.foot(ca, cb); m.box(ca, cb, 5, 2.6, G - 2, G + 1.5, GRANITE); // 벽 끝의 청동 군상
    for (let i = 0; i < 5; i++) { const a = ca - 1.8 + i * 0.9, b = cb + (i % 2 ? 0.45 : -0.35), h = G + 1.5 + (i === 2 ? 0.7 : 0), lean = (i - 2) * 0.12; m.lathe(a, b, [[0.34, h - 0.7], [0.3, h + 0.5], [0.24, h + 0.95], [0.38, h + 1.5], [0.1, h + 1.85]], BRONZE, { n: 7, smooth: true }); m.lathe(a, b, [[0.02, h + 1.78], [0.17, h + 1.95], [0.15, h + 2.12], [0.02, h + 2.26]], BRONZE, { n: 6, smooth: true }); m.rod([a, b, h + 1.6], [a + lean * 3 + 0.35, b - 0.3, h + (i === 2 ? 2.8 : 2.1)], 0.09, BRONZE, { sides: 5 }); }
    m.wash(front[2], front[k - 2], 0, 5, "warm", { power: 0.25 });
  }
  court(m, -4, -71, 8, -16.4, "paving"); if (m.lod) return;
  m.box(0, -5.6, 7.6, 0.6, F, F + 3.05, COAL); m.box(0, -5.7, 7.8, 0.7, F, F + 0.5, GRANITE); for (const s of [-1, 1]) m.box(s * 4.6, -4.9, 1.4, 1.6, F, F + 3.15, S); m.sign("현충탑", 0, -5.95, F + 1.5, -90, 0.9, { ink: "#D8D4C6", glow: 0.8, most: 4, out: 0.05 });
  m.box(0, -9.6, 2.6, 1.6, F, F + 0.5, GRANITE); m.lathe(0, -9.6, [[0.2, F + 0.8], [0.62, F + 1], [0.72, F + 1.4], [0.55, F + 1.65], [0.62, F + 1.75]], BRONZE, { n: 12, smooth: true }); for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; m.rod([Math.cos(t) * 0.5, -9.6 + Math.sin(t) * 0.5, F + 0.5], [Math.cos(t) * 0.4, -9.6 + Math.sin(t) * 0.4, F + 1], 0.07, BRONZE, { sides: 5 }); }
  for (const r of [rect(-1.3, -3.4, 1.3, 3.4), rect(-3.3, -1.3, 3.3, 1.3)]) r.forEach((p, i) => m.wash(p, r[(i + 1) % 4], D + 1.8, F + 24, "white", { power: 0.28 })); m.pool(0, -9, 10, 0.6); m.rim(circle(0, 0, 8, 24), F + 3.6, "warm", { power: 0.5, size: 0.05 });
}

// ── 현충관: 흰 둥근 기둥이 늘어선 콘크리트 강당에 넓은 두 겹 처마와 작은 기와지붕 ──
export function hyeonchunggwan(m) {
  put(m, -1373.5, -610.6, 222.99); level(m, 0, -23, 0.5); const W = "ntsWhite", K = rect(-18.6, -16.4, 17.4, 3.8), deck = rect(-20.2, -21, 19.2, 4), up = rect(-16, -14.4, 14.8, 3.2), hall = rect(-11.9, 3.2, 13.2, 24.6), F = 5.2;
  m.ring(rect(-19.6, -20.4, 18.6, 3.9), -4, 0, "gidan"); m.cap(rect(-19.6, -20.4, 18.6, 3.9), 0, "paving"); m.deck(rect(-19.6, -20.4, 18.6, 3.9), 0.02); m.solid(K, F); m.ring(K, 0, F - 0.7, "otBrick"); m.prism(deck, F - 0.7, F, W, "deckRoof", { under: WHITE }); m.ring(up, F, 10, "otHall"); m.solid(up, 11);
  m.prism(inset(up, -2.8), 10, 10.6, W, "ntsRoof", { under: WHITE }); m.prism(inset(up, -1.9), 10.6, 11.2, W, "ntsRoof"); m.ring(hall, -4, 13.4, W); m.cap(hall, 12.8, "ntsRoof"); m.solid(hall, 13.4); hip(m, -11.5, -12, 10.3, 0.4, 12, 4.6, "otTile", { eave: 0.9 }); if (!near(m)) return;
  ridge(m, [[-5.5, -5.8, 16.4], [4.3, -5.8, 16.4]], 0.5, 0.7, LIME); m.ring(rect(-11.5, -12, 10.3, 0.4), 11, 12, W); for (let i = 0; i < 8; i++) { const a = -18.9 + i * 5.26; m.column(a, -19.4, 0.42, 0, F - 0.7, CHALK, { n: m.lod ? 6 : 14, head: [0.8, 0.6] }); } for (const s of [-1, 1]) for (const b of [-13, -6.5, 0]) m.column(s > 0 ? 18.3 : -19.3, b, 0.42, 0, F - 0.7, CHALK, { n: m.lod ? 6 : 14, head: [0.8, 0.6] });
  for (const [s, e] of [[-13, -6.4], [-3.4, 2.4], [5.4, 12]]) m.wall([s, -16.5], [e, -16.5], 0, F - 0.8, "hallGlass"); if (m.lod) return; m.wall([-2.6, -16.6], [1.6, -16.6], 0, 2.8, "door", { v: 0 });
  stairs(m, -8, 7, -20.4, -22.2, 0.5, { cheek: 0.5 }); m.box(-0.5, -21.15, 6, 0.2, F - 0.75, F + 0.75, COAL); m.sign("현충관", -0.5, -21.28, F - 0.4, -90, 0.85, { ink: "#EDEBE2", glow: 0.8, most: 4, out: 0.04 });
  for (const h of [0.55, 1.05]) deck.forEach((p, i) => { const q = deck[(i + 1) % 4]; if (i !== 2) m.rod([...p, F + h], [...q, F + h], 0.045, STEEL, { sides: 4 }); }); for (let i = 0; i <= 13; i++) m.rod([-20.2 + i * 3.03, -21, F], [-20.2 + i * 3.03, -21, F + 1.05], 0.05, STEEL, { sides: 4 }); m.pool(-0.5, -20, 9, 0.6); m.wash([-18, -16.6], [17, -16.6], F - 0.8, 0, "warm", { power: 0.28 });
}

// ── 뚝섬 자벌레: 기둥 위에 떠서 역에서 강가로 굽이쳐 내려온 긴 관 ──
export function jabeolle(m) {
  put(m, 6299, 2657, 0); level(m, -22, -17); // 역 쪽에서부터: [바깥쪽 x, y, 안쪽 x, y, 바닥, 꼭대기]
  const knots = [[6380.4, 2773.4, 6371.4, 2776.5, 3.4, 8], [6368.6, 2739.1, 6359.2, 2743.8, 3.2, 8], [6356.9, 2704.8, 6347, 2711.2, 3.1, 8.1], [6345.1, 2670.5, 6334.9, 2678.5, 3, 8.3], [6333.3, 2636.2, 6322.7, 2645.8, 3, 9.8], [6327.1, 2625.1, 6318, 2638.7, 3.2, 11], [6317.5, 2616.6, 6311.1, 2633.5, 3.4, 12], [6305.6, 2611.8, 6302.9, 2631, 3.5, 12.6], [6292.8, 2611.3, 6294.3, 2631.5, 3.5, 12.8], [6280.6, 2615, 6286.4, 2634.8, 3.5, 12.8], [6270.3, 2622.6, 6280.1, 2640.5, 3.4, 12.6], [6263.1, 2633.2, 6276.1, 2648.1, 3.3, 12.3], [6260, 2644.8, 6275, 2656.6, 3.2, 12], [6260.7, 2656.9, 6275.5, 2660.8, 3.2, 11.6], [6264.6, 2667.4, 6276.4, 2667.4, 3.7, 10.6]].map(([a, b, c, d, lo, hi]) => [a - 6299, b - 2657, c - 6299, d - 2657, lo, hi]);
  const way = flow(knots, m.lod > 1 ? 1 : m.lod ? 2 : 4), K = m.lod > 1 ? 8 : m.lod ? 12 : 20, soft = (x) => Math.sign(x) * Math.abs(x) ** 0.78;
  const skin = ([a, b, c, d, lo, hi], t, off = 0) => { const w = Math.hypot(a - c, b - d) / 2, u = [(a - c) / 2 / w, (b - d) / 2 / w], o = soft(Math.cos(t)) * (w + off); return [(a + c) / 2 + u[0] * o, (b + d) / 2 + u[1] * o, (lo + hi) / 2 + soft(Math.sin(t)) * ((hi - lo) / 2 + off)]; }, turn = (j) => -Math.PI / 2 + (j / K) * Math.PI * 2, loop = (s, off) => Array.from({ length: K + 1 }, (_, j) => skin(s, turn(j), off));
  sheet(m, way.map((s) => loop(s)), "otPod"); const first = way[0], last = way[way.length - 1]; m.plate(loop(first).slice(0, K).reverse(), "hallGlass"); m.plate(loop(last).slice(0, K), "hallGlass"); if (!near(m)) return;
  for (const [s, i] of [[first, 0], [last, 1]]) sheet(m, i ? [loop(s, 0.35), loop(s, -0.5)] : [loop(s, -0.5), loop(s, 0.35)], WHITE); // 유리로 막은 두 끝의 흰 테
  // 강을 보는 크고 작은 둥근 창: [길을 따라(매듭), 관을 두른 각, 길이의 반, 각의 반]
  const at = (k) => { const x = Math.max(0, Math.min(way.length - 1.001, (k / (knots.length - 1)) * (way.length - 1))), i = Math.floor(x); return way[i].map((v, j) => v + (way[i + 1][j] - v) * (x - i)); };
  for (const [k, t, dk, dt] of [[8.5, 1.12, 0.62, 0.42], [11.6, 1.02, 0.5, 0.3], [6.2, 0.02, 0.75, 0.42], [9.9, 0.02, 0.8, 0.42], [12.3, 0.05, 0.45, 0.4], [7.6, 3.12, 0.8, 0.4], [2, 0.02, 0.5, 0.45], [3.1, 3.12, 0.45, 0.45]]) for (const [grow, off, look] of [[1.13, 0.09, STEEL], [1, 0.2, "otDome"]]) { const N = m.lod ? 5 : 9; sheet(m, Array.from({ length: N }, (_, i) => { const x = -0.998 * Math.cos((i / (N - 1)) * Math.PI), half = Math.sqrt(1 - x * x) * dt * grow; return Array.from({ length: 7 }, (_, j) => skin(at(k + x * dk * grow), t - half + (half * j) / 3, off)); }), look, { windows: look === "otDome" }); }
  // 벌어진 다리와 배 밑의 불빛
  for (const k of [0.6, 1.5, 2.5, 3.6, 5, 6.6, 8.2, 9.8, 11.3, 12.8]) { const s = at(k), [p, q] = [-2.05, -1.09].map((t) => skin(s, t)), mid = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; for (const e of [p, q]) { const f = mix(mid, e, 1.5), G = m.foot(...f); m.rod([...f, G - 1], [e[0], e[1], e[2] + 0.5], 0.36, "otWhite", { thin: 0.46, sides: m.lod ? 4 : 8 }); if (!m.lod) m.posts.push([...m.at(f), 0.4, 3 + m.base]); } if (!m.lod) m.pool(...mid, 8, 0.5); }
  if (m.lod) return; for (const t of [-0.75, Math.PI + 0.75]) for (let i = 0; i + 2 < way.length; i += 2) m.line(skin(way[i], t, 0.12), skin(way[i + 2], t, 0.12), "white", { power: 0.55, size: 0.05 });
  // 안쪽 마당의 둥근 계단집과 층계
  { const [a, b] = [-14.5, -13.5]; m.lathe(a, b, [[2.7, -1], [2.7, 0.3], [2.6, 0.3], [2.6, 8.6], [2.9, 8.6], [2.9, 9.2], [0, 9.3]], "greenhouse", { n: 18 }); m.solid(circle(a, b, 2.7, 10), 9); const p = skin(at(10), Math.PI), r = [a - 1.4, b - 1.4]; m.box((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 6, 2.4, 5, 8, "greenhouse", { turn: 60, roof: WHITE, under: WHITE }); }
  { const p = skin(last, Math.PI / 2), z = last[4] + 0.2; for (let i = 0; i < 12; i++) m.box(p[0], p[1] + 1 + i * 0.55, 4, 0.58, z - (i + 1) * 0.3 - 0.25, z - (i + 1) * 0.3, WHITE); m.deck(rect(p[0] - 2, p[1] + 0.6, p[0] + 2, p[1] + 7.4), 0.4); }
  { const s = at(7.6), e = skin(s, 0); m.sign("뚝섬 자벌레", e[0], e[1] - 0.5, 9.7, -84, 1.7, { ink: "#4E5A5E", glow: 2.8, most: 11 }); const f = skin(at(2.9), 0); m.sign("자벌레", f[0] + 0.3, f[1], 5.2, -19, 1.3, { ink: "#4E5A5E", glow: 2.6, most: 6 }); }
}
