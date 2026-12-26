// 삼성동 무역센터 일대: 트레이드타워, 파르나스타워와 그랜드 인터컨티넨탈, 코엑스(전시장, 동쪽의 유리 원통, 별마당도서관, 아티움), 아셈타워, 현대백화점, 도심공항, 오크우드, 웨스틴 파르나스, 세븐럭.
// 윤곽은 건축물대장의 도형이고, 층과 어깨의 높이는 하늘과 거리에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside17";
import { awning, BLACK, DARK, facade, helipad, inset, long, mass, mix, out, plant, sheet, shift, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const CX = [0.9281, 0.3723], GOLD = paint("#C9A24A", MADE.metal), YELLOW = paint("#E8C21E", MADE.metal), LAWN = "roofGreen", CREAM = paint("#D9D6CC", MADE.stone);

// ── 트레이드타워: 나란한 두 유리 판. 동쪽 끝이 45도 어깨를 이루며 계단처럼 좁아진다 ──
export function trade(m) {
  m.frame(5911, 442.2, 0.9374, 0.3484, 5.2, 0.31);
  const H = 227, W = -28.5, east = [[27.2, 0], [27.2, 39], [20.5, 47], [20.5, 100], [14, 108], [14, 160], [7, 168], [7, 206], [0, 212], [0, H]], side = [[W, 0], ...east, [W, H]];
  const steps = (b0, b1, line, skin) => line.slice(1).forEach(([c, k], i) => { const [a, h] = line[i]; m.plate([[a, b0, h], [a, b1, h], [c, b1, k], [c, b0, k]], a === c ? skin : "tradeRamp"); });
  for (const [b0, b1, near] of [[-21.5, -7, true], [8, 22.6, false]]) {
    m.plate(side.map(([a, h]) => [a, b0, h]), near ? "tradeGlass" : "tradeSlot");
    m.plate(side.map(([a, h]) => [a, b1, h]).reverse(), near ? "tradeSlot" : "tradeGlass");
    steps(b0, b1, east, "tradePanel");
    m.wall([W, b1], [W, b0], 0, H, "tradePanel");
  }
  // 두 판 사이의 깊은 유리 골과 꼭대기의 이름판
  const slot = [[22.5, 0], [22.5, 41], [16, 49], [16, 102], [9.5, 110], [9.5, 162], [3, 170], [3, 190]];
  steps(-7, 8, slot, "tradeSlot"); m.plate([[3, -7, 190], [3, 8, 190], [5, 8, 190], [5, -7, 190]].reverse(), DARK, { both: true });
  m.wall([5, -7], [5, 8], 190, 206.5, "tradeGlass"); m.wall([-4, -7], [-4, 8], 206.5, 213.5, BLACK); m.cap(rect(-4, -7, 5, 8), 206.5, DARK); m.cap(rect(-4, -7, 0, 8), 213.5, DARK, { down: true });
  m.wall([0, -7], [0, 8], 213.5, H, "tradePanel"); m.wall([-24, 8], [-24, -7], 0, H, "tradeSlot");
  m.cap(rect(W, -21.5, 0, 22.6), H, "roof"); m.block(rect(-33.4, -6.4, -24, 8.6), 0, 212, "tradeSlot", "roof", 0.6);
  m.block(rect(-9.5, -25.1, 8.4, -21.5), 0, 9, "tradePanel");
  m.box(-13, 0.5, 14, 16, H, H + 4.5, "louver", { roof: "roof" }); helipad(m, -20, 14, H + 1.2, 6);
  m.rod([-10, 0, H + 4], [-10, 0, H + 15], 0.75, paint("#B8392F", MADE.metal), { thin: 0.5 }); m.rod([-10, 0, H + 15], [-10, 0, H + 26], 0.42, paint("#E8E4DC", MADE.metal), { thin: 0.12 });
  // 동쪽 바닥으로 흘러내리는 유리 비탈과 붉은 돌 현관
  m.plate([[27.2, -6, 33], [46, -6, 9.4], [46, 7, 9.4], [27.2, 7, 33]], "tradeRamp");
  slab(m, [27.2, -8.2], [48, -8.2], [[0, 0], [20.8, 0], [20.8, 8.4], [0, 34.6]], 2.2, "tradePanel"); slab(m, [48, 9.2], [27.2, 9.2], [[0, 0], [20.8, 0], [20.8, 34.6], [0, 8.4]], 2.2, "tradePanel");
  mass(m, rect(44.5, -9, 50.5, 10), 0, 9.6, "tradePortal", { holes: { 1: [[3, 16, 0, 6, 3.4, "hallGlass"]] }, inside: "tradePortal", roof: "tradePortal", lip: 0 });
  m.sign("TRADE TOWER", 50.5, 0.5, 6.5, 0, 1.9, { most: 15, ink: "#F4F6F7" });
  m.sign("TRADE TOWER", 0, 0.5, H - 9, 0, 6, { most: 36, glow: 3.4 });
  if (!m.lod) { m.pool(54, 0.5, 9, 1); for (const b of [-21.6, 22.7]) m.line([0.1, b, 213], [0.1, b, H], "white", { width: 0.4 }); }
  for (const [a, b, h] of [[W, 7, H], [7, 14, 162], [14, 20.5, 102], [20.5, 27.2, 42]]) m.solid(rect(a, -21.5, b, 22.6), h);
  m.solid(rect(27.2, -8.2, 50.5, 10), 9); m.solid(rect(27.2, -8.2, 36, 9.2), 24);
}

// ── 파르나스타워와 그랜드 인터컨티넨탈 서울 파르나스 ──
export function parnas(m) {
  m.frame(5894.5, 325.7, 0.9328, 0.3603, 5.4, 0.62);
  const H = 183, ring = [[20, -9.5], [49, -9.5], [61.5, 2], [61.5, 24], [50, 36.5], [19, 36.5], [14.5, 32], [14.5, -4]], low = [[-56.8, -38.9], [-39.5, -39], [-39.5, -56], [7, -56.2], [7, -39.4], [24.4, -39.4], [24.4, -13.4], [10.5, -13.4], [10.5, 50], [-43, 50.4], [-43.5, 41.2], [-56.9, 41.2]];
  m.plinth(low, "icStone", 4);
  mass(m, low, 0, 21, "icBase", { roof: "deckRoof", side: (i) => (i === 2 || i === 3 ? { skin: "icStone" } : null) }); m.solid(low, 21);
  // 탑: 아래는 맑은 유리 로비, 위는 가는 창살의 푸른 유리
  m.ring(inset(ring, 2.2), 0, 13, "parnasLow", { v: 0 }); m.ring(ring, 13, 44, "parnasLow"); m.ring(ring, 44, H, "parnas", { v: 0 });
  m.cap(ring, 13, "soffit", { down: true }); m.cap(ring, H - 6, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 8], a, H - 6, H, "tradePanel", { blank: true }));
  if (m.lod < 2) { for (const p of inset(ring, 1)) m.column(p[0], p[1], 0.8, 0, 13, WHITE); m.box(36, 14, 20, 18, H - 6, H - 1, "louver", { roof: "roof" }); helipad(m, 27, 26, H - 2, 6, "roof"); }
  m.block([[10.5, 36.5], [64.6, 36.5], [64.6, 40.6], [10.5, 40.6]], 0, 24, "icStone");
  // 거리 쪽의 크고 납작한 차양
  const roof = rect(47, -23, 75, 11); m.prism(roof, 11.4, 12.6, STEEL, STEEL, { under: "soffit" });
  if (m.lod < 2) for (const p of [[73, -21], [73, -6], [73, 9], [60, -21], [49, -21]]) m.column(p[0], p[1], 0.5, 0, 11.4, STEEL);
  if (!m.lod) for (let i = 0; i < 6; i++) m.pool(52 + (i % 3) * 9, i < 3 ? -16 : 2, 7, 0.9);
  m.sign("PARNAS", 31, -9.5, H - 11, 270, 5.4, { most: 24 }); m.sign("PARNAS", 61.5, 13, H - 11, 0, 5.4, { most: 20 });
  if (m.lod < 2) m.line([55.4, -3.6, 44], [55.4, -3.6, H - 2], "gold", { width: 0.5 });
  // 호텔: 길고 납작한 판. 동쪽 끝은 짙은 돌벽에 긴 광고 띠
  const IC = 108; m.ring(rect(-45, -49, 31, -28), 21, IC, "icGrid", (i) => (i === 1 ? null : i === 3 ? { skin: "icStone" } : {})); m.cap(rect(-45, -49, 31, -28), IC - 1, "roof");
  m.block(rect(31, -50.5, 37.5, -26.5), 0, IC + 3, "icStone"); m.wall([37.62, -46], [37.62, -31], 36, IC - 8, "poster");
  for (const b of [-49.2, -27.8]) m.box(-7, b, 76, 1.4, IC - 1, IC + 2.2, WHITE); m.box(-20, -38.5, 36, 12, IC - 1, IC + 5, "louver", { roof: "roof" }); helipad(m, 15, -38.5, IC + 2, 6);
  m.block(rect(37.5, -48, 51, -39), 0, 15, "icStone"); m.block(rect(24.4, -39, 51, -16), 0, 6, "hallGlass");
  m.sign("GRAND INTERCONTINENTAL", -14, -49, IC - 5, 270, 3.4, { most: 52, ink: "#F3E3BE" });
  if (!m.lod) { awning(m, [-34, -56.1], [2, -56.1], 5, 5.4, { posts: 4, light: 0.9 }); m.wash([37.6, -50], [37.6, -27], 24, 60, "gold", { power: 0.5 }); }
  m.solid(rect(-45, -50, 37.5, -27), IC); m.solid(ring, H - 4); m.solid(rect(10.5, 36.5, 64.6, 40.6), 24);
}

// ── 코엑스 전시장: 활처럼 휜 긴 금속 지붕과 북쪽으로 내민 렌즈꼴 처마 ──
export function coex(m) {
  m.frame(5718.2, 692.3, ...CX, 6, 0.27);
  const n = m.lod > 1 ? 6 : m.lod ? 12 : 20, L = -48, R = 47, mid = (L + R) / 2, half = (R - L) / 2, bow = (a) => 1 - ((a - mid) / half) ** 2, eave = (b) => 22 + ((b + 87) / 175) * 9, top = (a, b) => eave(b) + 7 * bow(a), A = Array.from({ length: n + 1 }, (_, i) => L + ((R - L) * i) / n);
  const body = [[-59, -87], [59, -87], [59, 87], [-59, 87]];
  m.plinth(body, "coexStone", 3);
  // 지붕: 남쪽에서 북쪽으로 조금씩 높아진다
  const B = m.lod > 1 ? [-87, 80] : [-87, -45, 0, 42, 80];
  sheet(m, B.map((b) => A.map((a) => [a, b, top(a, b)])), "coexRoof", { turn: true });
  const lens = Array.from({ length: n + 1 }, (_, i) => { const a = -63 + (126 * i) / n, k = 1 - (a / 63) ** 2; return { a, b: 92 + 17 * k, h: 29.5 + 8.2 * k, inner: Math.max(L, Math.min(R, a)) }; });
  sheet(m, [lens.map(({ inner }, i) => [inner + (i - n / 2) * 0.01, 80, top(inner, 80)]), lens.map(({ a, b, h }) => [a, b, h + 0.5])], "coexRoof", { turn: true });
  sheet(m, [lens.map(({ a, b, h }) => [a, b, h]), lens.map(({ inner }, i) => [inner + (i - n / 2) * 0.01, 80, 27.5])], "coexEave");
  sheet(m, [lens.map(({ a, b, h }) => [a, b, h]), lens.map(({ a, b, h }) => [a, b, h + 0.5])].map((r) => [...r].reverse()), STEEL);
  // 벽: 북쪽은 유리 홀, 양옆은 돌, 남쪽은 막힌 벽
  const glass = arc(mid, 87 - 150, 158, 73.4, 106.6, m.lod ? 6 : 12);
  m.bend(glass, 0, 28, "coexHall", { v: 0 });
  for (const s of [-1, 1]) { const a = s * 45, c = s * 59, r = s > 0 ? rect(a, 60, c, 97) : rect(c, 60, a, 97); m.block(r, 0, 23, "coexStone", "coexStone", 0); }
  m.wall([R, -87], [R, 80], 14, eave(-87), "coexFin", { highB: eave(80), v: 0 }); m.wall([L, 80], [L, -87], 18, eave(80), "coexFin", { highB: eave(-87), v: 0 });
  for (let i = 0; i < n; i++) m.wall([A[i], -87], [A[i + 1], -87], 0, top(A[i], -87), "coexStone", { highB: top(A[i + 1], -87) });
  m.block(rect(R, -87, 59, 62), 0, 15, "coexGlass"); m.block(rect(-59, -87, L, 62), 0, 19, "coexStone");
  if (m.lod < 2) for (let b = -80; b < 58; b += 9.2) m.box(-53.5, b, 7, 5.4, 18.9, 20.6, "louver", { roof: DARK });
  // 톱니 지붕의 낮은 전시장과 남쪽 별관의 흰 지붕
  const saw = rect(-98, -92, -60, 4); m.plinth(saw, "coexStone", 3); m.block(saw, 0, 13, "coexStone", "deckRoof", 0.5); m.solid(saw, 13);
  if (m.lod < 2) for (let k = 0; k < 13; k++) for (const a of [-91, -78, -65]) { const b = -88 + k * 7.1; m.plate([[a - 4.8, b, 12.6], [a + 4.8, b, 12.6], [a + 4.8, b + 3.4, 15.6], [a - 4.8, b + 3.4, 15.6]], "clear"); m.plate([[a + 4.8, b + 3.5, 12.6], [a - 4.8, b + 3.5, 12.6], [a - 4.8, b + 3.4, 15.6], [a + 4.8, b + 3.4, 15.6]], WHITE); for (const s of [-1, 1]) { const p = [[a + s * 4.8, b, 12.6], [a + s * 4.8, b + 3.5, 12.6], [a + s * 4.8, b + 3.4, 15.6]]; m.plate(s > 0 ? p : p.reverse(), WHITE); } }
  const wing = rect(-74, -160, 22, -101), white = paint("#E6E5DF", MADE.metal), W = Array.from({ length: 9 }, (_, i) => -160 + (59 * i) / 8);
  m.plinth(wing, "coexStone", 4); m.ring(wing, 0, 19, "coexStone", (i) => (i % 2 ? { skin: "coexFin" } : {})); m.solid(wing, 20);
  sheet(m, W.map((b) => [[-75, b, 19 + 3 * (1 - ((b + 130.5) / 29.5) ** 2)], [23, b, 19 + 3 * (1 - ((b + 130.5) / 29.5) ** 2)]]), white);
  for (const a of [-75, 23]) m.plate((a > 0 ? W : [...W].reverse()).map((b) => [a, b, 19 + 3 * (1 - ((b + 130.5) / 29.5) ** 2)]), white);
  m.block(rect(-59, -101, 59, -87), 0, 12, "coexGlass", "roofGreen", 0.6);
  if (!m.lod) { // 현관 앞의 둥근 차양과 밤의 빛
    m.lathe(-4, 103, [[0, 5.2], [12, 5.6, "soffit"], [13, 6], [12, 6.4], [0, 7]], STEEL, { n: 36, squash: 0.42 }); for (const a of [-12, 4]) m.column(a, 103, 0.35, 0, 5.4, STEEL); m.pool(-4, 103, 13, 1);
    m.rim(lens.map(({ a, b }) => [a, b]), 30.6, "white", { width: 0.4, power: 0.7 }, false); m.wall([-20, 95.15], [12, 95.15], 0, 2.9, "door", { v: 0 });
  }
  m.sign("COEX", 0, 95.3, 21, 90, 4.2, { most: 20 });
  m.solid(body, 28);
}

// ── 코엑스 동쪽: 둥근 테를 얹은 유리 원통과 길게 이어진 낮은 몰 ──
export function drum(m) {
  m.frame(5818.4, 510.1, ...CX, 5.2, 0.5);
  const [cx, cy] = [51.5, 10], n = m.lod ? 20 : 48, T = 25;
  const hall = rect(-112, -4, 30, 24), link = rect(24.6, -40, 46.4, -4), south = rect(-10, -39, 58, -14), north = [[-8, 40], [54, 40], [56, 118], [-8, 118]];
  for (const [r, h, skin] of [[hall, 10, "hallGlass"], [link, 9, "hallGlass"], [south, 17, "coexGlass"], [north, 18, "coexGlass"]]) { m.plinth(r, "coexStone", 4); m.block(r, 0, h, skin, "deckRoof", 0.7); m.solid(r, h); }
  m.block(rect(-94, -46.5, 62, -40), 0, 6.5, "hallGlass", "roof", 0.4); m.solid(rect(-94, -46.5, 62, -40), 6.5);
  m.block(rect(2, 44, 40, 112), 17, 21, "coexFin", "roofGreen", 0.6);
  // 몰 지붕의 긴 채광창
  if (m.lod < 2) m.vault([-108, 10], [28, 10], 12, 9.4, 3.4, "clear", { ends: "clear" });
  m.lathe(cx, cy, [[35.5, 0], [35.5, T, "coexGlass"]], "coexGlass", { from: -118, to: 118, n, v: 0 });
  m.lathe(cx, cy, [[33, T - 1.4], [41.2, T - 0.4, "soffit"], [41.6, T + 0.4], [41.2, T + 1.2], [32, T + 1.2, STEEL], [32, T - 1.4]], STEEL, { from: -112, to: 112, n });
  const deck = arc(cx, cy, 33, -112, 112, n); m.cap(deck, T - 1.2, "roofGreen"); m.wall(deck[n], deck[0], 0, T + 1, "coexFin");
  if (m.lod < 2) { for (let k = 0; k <= 14; k++) { const t = ((-105 + 15 * k) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); m.rod([cx + c * 36, cy + s * 36, T - 6], [cx + c * 40.6, cy + s * 40.6, T - 0.4], 0.16, WHITE); } m.box(48, 10, 18, 26, T - 1.2, T + 4, "coexFin", { roof: "roof" }); }
  if (!m.lod) { m.lathe(cx, cy, [[35.4, 5.4], [41, 5.8, "soffit"], [41, 6.3], [35.4, 6.6]], STEEL, { from: -24, to: 24, n: 14 }); m.lathe(cx, cy, [[35.62, 0], [35.62, 2.9, "door"]], "door", { from: -16, to: 16, n: 10, v: 0 }); m.pool(cx + 39, cy, 14, 1.1); m.rim(arc(cx, cy, 41.8, -112, 112, 40), T + 0.5, "white", { width: 0.5 }, false); }
  m.sign("coex", cx + 35.7, cy, 8, 0, 4.4, { most: 14 });
  m.solid(arc(cx, cy, 35.5, -118, 118, 18), T);
}

// ── 별마당도서관 위의 돌 덩어리 ──
export function library(m) {
  m.frame(5840.9, 415.2, 0.9114, 0.4116, 6, 0.74);
  const ring = rect(-31.2, -25.2, 31.2, 25.2); m.plinth(ring, "coexStone", 3);
  mass(m, ring, 0, 17.5, "coexStone", { roof: "deckRoof", holes: { 0: [[8, 54, 0, 5, 3, "hallGlass"]], 2: [[8, 54, 0, 5, 3, "hallGlass"]] } }); m.block(rect(-14, -10, 18, 14), 16.4, 24, "coexStone"); m.box(24, -14, 10, 16, 16.4, 22, DARK, { roof: "roof" });
  m.sign("별마당도서관", 0, -25.2, 6.2, 270, 1.7, { most: 14 }); m.solid(ring, 17.5);
}

// ── 코엑스 아티움: 남동쪽 모서리를 통째로 감싼 초대형 전광판 ──
export function artium(m) {
  m.frame(5943.5, 400.7, 0.9274, 0.3742, 4.6, 0.93);
  const low = [[-40.6, -7.2], [4.4, -7.2], [4.4, 21.8], [-40.6, 21.8]], body = rect(4.4, -36.4, 28.4, 22.6), T = 26;
  m.block(low, 0, 21, "coexFin"); m.solid(low, 21);
  m.ring(inset(body, 1.4), 0, 5.4, "hallGlass", { v: 0 }); m.cap(body, 5.4, "soffit", { down: true });
  m.ring(body, 5.4, T, "icStone", (i) => (i < 2 ? null : {}));
  m.wall([28.4, -36.4], [28.4, 22.6], 5.4, T, "led", { u: 0 }); m.wall([4.4, -36.4], [28.4, -36.4], 5.4, T, "led", { u: 24 });
  // 앞으로 길게 뻗은 납작한 지붕
  const lid = [[1, -41], [33.5, -41], [33.5, 25], [1, 25]]; m.plate(lid.map(([a, b]) => [a, b, T + 2.6 + (a > 20 ? 1.2 : 0)]), "roof"); m.plate(lid.map(([a, b]) => [a, b, T + 1.6 + (a > 20 ? 1.2 : 0)]).reverse(), "soffit");
  lid.forEach((p, i) => { const q = lid[(i + 1) % 4], h = (a) => T + 1.6 + (a > 20 ? 1.2 : 0); m.wall(p, q, h(p[0]), h(p[0]) + 1, DARK, { lowB: h(q[0]), highB: h(q[0]) + 1 }); });
  m.ring(inset(body, 2.5), T, T + 2.4, DARK); m.cap(body, T, DARK);
  m.box(12, 0, 12, 22, T + 2.6, T + 6.5, "coexFin", { roof: "roof" });
  m.sign("COEX ARTIUM", 28.6, 12, T + 0.3, 0, 1.4, { most: 14 });
  if (!m.lod) { for (let b = -30; b < 22; b += 13) m.pool(36, b, 13, 1.2); m.pool(16, -44, 13, 1.2); }
  m.solid(body, T);
}

// ── 아셈타워: 어긋나게 맞물린 두 흰 판과 그 모서리를 채운 둥근 유리 창 ──
export function asem(m) {
  m.frame(5807.7, 737.2, 0.928, 0.3725, 5, 0.4);
  const H = 171.3, G = 160, ring = [[-21, -21.6], [0, -21.6], [0, -33.8], [20.9, -33.8], [20.9, 11.9], [0, 11.9], [0, 42.2], [-16.7, 42.2], [-16.7, 24.9], [-21, 24.9]];
  const north = [[20.9, 11.9], [17.4, 24.2], [13.5, 34.4], [6.5, 46.3], [-3.3, 44.6], [-4.9, 42.2]], southBay = [[-15.3, -21.6], [-13.2, -30.5], [-10.6, -37], [-5.8, -44.5], [-2.4, -50], [9.2, -46.9], [9.2, -33.8]];
  m.plinth(ring, "asemPunch", 3); m.ring(ring, 9, H, "asemPunch", (i) => (i === 6 || i === 2 ? { skin: "asemBand" } : i === 1 || i === 5 ? null : {})); m.ring(ring, 0, 9, "hallGlass", { v: 0 });
  m.wall([0, -21.6], [0, -33.8], G - 1, H, "asemPunch"); m.wall([0, 11.9], [0, 42.2], G - 1, H, "asemPunch");
  m.cap(ring, H - 1.2, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, H - 1.2, H, "asemPunch", { blank: true }));
  for (const bay of [north, southBay]) { m.bend(bay.slice(0, 4 + (bay === southBay ? 1 : 0)), 9, G, "asemBay", { v: 0 }); const rest = bay.slice(3 + (bay === southBay ? 1 : 0)); for (let i = 0; i + 1 < rest.length; i++) m.wall(rest[i], rest[i + 1], 9, G, "asemBay", { v: 0 }); for (let i = 0; i + 1 < bay.length; i++) m.wall(bay[i], bay[i + 1], 0, 9, "hallGlass", { v: 0 }); }
  m.cap([...north, [0, 42.2], [0, 11.9]], G, "roof"); m.cap([...southBay, [0, -33.8], [0, -21.6]], G, "roof");
  // 옥상 둘레의 열린 뼈대
  if (m.lod < 2) { const crown = rect(-15, -20, 19, 10); m.box(0, -4, 16, 24, H - 1.2, H + 5, "louver", { roof: "roof" }); for (const p of crown) m.box(p[0], p[1], 1.4, 1.4, H - 1, H + 5.6, WHITE); crown.forEach((p, i) => { const q = crown[(i + 1) % 4]; m.rod([...p, H + 5.2], [...q, H + 5.2], 0.6, WHITE); }); helipad(m, -8, 31, H + 0.6, 6.5); }
  if (!m.lod) { awning(m, [-16.7, 42.3], [-4.9, 42.3].map((v, i) => (i ? 42.2 : v)), -5, 5.6, { light: 0.8 }); awning(m, [20.9, -30], [20.9, 6], 5, 5.6, { posts: 5, light: 0.9 }); }
  m.sign("ASEM TOWER", 20.9, -12, 6.6, 0, 1.6, { most: 16, ink: "#F4F6F7" });
  m.solid(ring, H); m.solid([...north, [0, 42.2], [0, 11.9]], G); m.solid([...southBay, [0, -33.8], [0, -21.6]], G);
}

// ── 현대백화점 무역센터점: 창이 거의 없는 짙은 돌 상자. 꼭대기에 길게 찢어진 창 ──
export function hyundaiStore(m) {
  m.frame(5805.9, 254.7, 0.913, 0.4079, 8.6, 0.55);
  const H = 58, ring = [[-31.8, -17.6], [-14, -17.6], [-14, -31.1], [20.8, -31.1], [20.8, -17.6], [31, -17.6], [31, 30], [-31.8, 30]];
  m.plinth(ring, "hdStone", 4); m.ring(ring, 0, 5.4, "ssgWindow", { v: 0 });
  mass(m, ring, 5.4, H, "hdStone", { inside: DARK, holes: { 2: [[1.5, 33, H - 9, H - 5.5, 0.8, "hdSlit"], [23, 29, 14, H - 14, 1, "louver"]], 7: [[3, 44, H - 9, H - 5.5, 0.8, "hdSlit"]], 5: [[6, 40, 20, 42, 0.3, "led"]], 6: [[6, 56, H - 9, H - 5.5, 0.8, "hdSlit"], [40, 47, 14, H - 14, 1, "louver"]] } });
  // 벽 곳곳에 그은 가는 틈
  if (!m.lod) { const cut = (a, b, list) => { const d = out(a, b, 0.05), l = long(a, b); for (const [s, h] of list) m.wall(shift(mix(a, b, s / l), d), shift(mix(a, b, (s + 7) / l), d), h, h + 0.32, BLACK); }; cut(ring[2], ring[3], [[2, 41], [10, 34], [3, 26], [13, 19], [6, 12]]); cut(ring[7], ring[0], [[4, 40], [22, 33], [8, 25], [30, 18]]); cut(ring[6], ring[7], [[4, 41], [20, 34], [9, 25], [28, 16]]); }
  for (const [a, b] of [[-21, -23.6], [26.8, -24]]) { m.lathe(a, b, [[6.4, 0], [6.4, 5.4, "hallGlass"], [6.4, H - 14, "hdStone"], [6.4, H - 9, "hdSlit"], [6.4, H - 6, "hdStone"], [0, H - 6, "roof"]], "hdStone", { n: m.lod ? 14 : 28, v: 0 }); m.solid(circle(a, b, 6.4, 12), H - 6); }
  plant(m, H - 1.1, [[-6, 12, 30, 18, 5], [18, 4, 12, 20, 4]]);
  m.sign("THE HYUNDAI", 3, -31.1, H - 14, 270, 2.6, { most: 24, ink: "#F1EADB" }); m.sign("현대백화점", 31, 4, H - 13, 0, 3, { most: 20, ink: "#F1EADB" });
  if (!m.lod) { awning(m, [-10, -31.1], [16, -31.1], 3.4, 5.4, { skin: DARK, light: 0.9 }); awning(m, [31, -10], [31, 22], 3.4, 5.4, { skin: DARK, light: 0.9 }); m.pool(36, 6, 16, 0.8); }
  m.solid(ring, H);
}

// ── 한국도심공항: 유리 지붕을 덮은 긴 터미널과 모서리가 깎인 탑 ──
export function airport(m) {
  m.frame(5779, 368.2, 0.9169, 0.3992, 7.6, 0.36);
  const H = 41, ring = [[-23.4, -52], [23.4, -52], [23.4, 52], [-23.4, 52]]; m.plinth(ring, "kcat", 3);
  m.ring(ring, 0, 6, "hallGlass", { v: 0 }); m.ring(ring, 6, H, "kcat"); m.cap(ring, H - 6, "roofGreen"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, H - 6, H, "kcat", { blank: true }));
  m.vault([0, -40], [0, 40], 19, H - 5, 5.5, "clear", { ends: "clear" });
  for (const b of [-47, 47]) { m.box(0, b, 46.6, 1.4, H, H + 5.5, CREAM); m.box(-15, b * 0.93, 1.2, 5, H - 2, H + 5.5, CREAM); m.box(15, b * 0.93, 1.2, 5, H - 2, H + 5.5, CREAM); }
  m.block(rect(-29.4, -32, -23.4, 30), 0, 13, "kcat"); m.solid(ring, H); m.solid(rect(-29.4, -32, -23.4, 30), 13);
  m.sign("CALT 도심공항", 0, -52, H - 5, 270, 2.6, { most: 24, ink: "#1C3F7A", glow: 2.4 });
}
export function airTower(m) {
  m.frame(5682.2, 432.4, ...CX, 8.8, 0.66);
  const H = 114.5, ring = [[-15.2, -14], [-11, -21], [-5.5, -24.3], [5.5, -24.3], [11, -21], [15.2, -14], [15.2, 14], [11, 21], [5.5, 24.3], [-5.5, 24.3], [-11, 21], [-15.2, 14]]; m.plinth(ring, "kcatTower", 3);
  m.ring(ring, 12, H, "kcatTower", (i) => (i === 2 || i === 8 ? { skin: "tradeSlot" } : {})); m.cap(ring, H - 1.2, "roofGreen"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 12], a, H - 1.2, H, "kcatTower", { blank: true }));
  m.ring(inset(ring, 2.4), 0, 12, "hallGlass", { v: 0 }); m.cap(ring, 12, CREAM, { down: true }); if (m.lod < 2) for (const p of ring) m.box(p[0] * 0.94, p[1] * 0.94, 1.5, 1.5, 0, 12, "kcatTower");
  helipad(m, 0, 6, H + 0.4, 6.5); plant(m, H - 1.2, [[0, -10, 14, 12, 4.6]]); m.sign("도심공항타워", 0, 24.4, H - 6, 90, 2.4, { most: 11, ink: "#1C3F7A", glow: 2.4 });
  m.solid(ring, H);
}

// ── 오크우드 프리미어: 밝은 돌에 한쪽 아래만 짙은 돌을 덧댄 호텔 ──
export function oakwood(m) {
  m.frame(5649.4, 511.6, ...CX, 9.6, 0.81);
  const H = 118, ring = rect(-14.3, -33.5, 14.3, 33.5); m.plinth(ring, "oakDark", 3);
  m.ring(inset(ring, 1.8), 0, 13, "hallGlass", { v: 0 }); m.cap(ring, 13, CREAM, { down: true }); if (m.lod < 2) for (const b of [-32.6, -19, -6, 7, 20, 32.6]) for (const a of [-13.4, 13.4]) m.box(a, b, 1.7, 1.7, 0, 13, "oakDark");
  m.ring(ring, 13, 16, "smStrip", { blank: true }); m.ring(ring, 16, H, "oakwood");
  for (const [p, q, h] of [[[-14.36, 33.6], [-14.36, 12], 62], [[-14.36, 12], [-14.36, 1], 40], [[2, 33.56], [-14.4, 33.56], 62]]) m.wall(p, q, 16, h, "oakDark", { u: 0 });
  m.cap(ring, H - 1.2, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, H - 1.2, H, "oakwood", { blank: true })); m.box(0, 0, 18, 40, H - 1.2, H + 4.6, "louver", { roof: "roof" }); helipad(m, 0, 24, H + 1, 6);
  m.sign("OAKWOOD PREMIER", 0, 33.6, H - 5, 90, 1.9, { most: 24, ink: "#F2EFE6" }); if (!m.lod) awning(m, [-14.3, 20], [-14.3, -8], 5, 5.6, { light: 1 });
  m.solid(ring, H);
}

// ── 웨스틴 서울 파르나스: 봉은사 쪽으로 휜 흰 판 ──
export function westin(m) {
  m.frame(5578.2, 720.4, ...CX, 7.6, 0.18);
  const H = 105.7, front = [[15.2, -34.3], [17, -23.6], [17.5, -13.8], [16.8, -1.3], [14.6, 10.5], [11.5, 20.7], [7, 31.1], [3.4, 37.6]], back = [[-7.4, 32.8], [-3.4, 24], [0.6, 12], [2.6, 0], [3, -12], [2.4, -22], [0.6, -32]], ring = [...front, ...back];
  const low = [[-22.4, -32], [15.2, -34.3], ...front.slice(1), [-3, 38], [-14.4, 32.9]]; m.plinth(low, "coexStone", 3); m.block(low, 0, 14, "icBase", "deckRoof", 0.8);
  m.bend(front, 14, H, "westin", { v: 0 }); m.bend(back, 14, H, "westin", { v: 0 }); m.wall(front[7], back[0], 14, H + 3, "asemBay"); m.wall(back[6], front[0], 14, H, "westin");
  m.cap(ring, H - 1.2, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, H - 1.2, H, "westin", { blank: true }));
  m.bend(front.map((p) => [p[0] + 0.5, p[1]]), H - 1, H + 1.6, "westin", { blank: true }); m.bend(front.map((p) => [p[0] - 1, p[1]]), H - 1, H + 1.6, "westin", { flip: true, blank: true });
  plant(m, H - 1.2, [[9, -14, 10, 26, 4.5]]); m.sign("WESTIN", 5.6, 33.4, H - 6, 55, 3, { most: 14, ink: "#F7F4EC" });
  if (!m.lod) { m.lathe(-6, 44, [[0, 5], [10, 5.4, "soffit"], [11, 5.9], [0, 7]], STEEL, { n: 30, squash: 0.6 }); for (const a of [-12, 0]) m.column(a, 44, 0.35, 0, 5.2, STEEL); m.pool(-6, 44, 12, 1); }
  m.solid(ring, H); m.solid(low, 14);
}

// ── 세븐럭 카지노: 짙은 돌벽에 금빛 세모 창 ──
export function sevenluck(m) {
  m.frame(5609.4, 613.9, ...CX, 9, 0.88);
  const H = 24.4, ring = rect(-12.1, -59, 11.3, 60), gate = [[70, 84, 0, 6.4, 7, DARK]]; m.plinth(ring, "sevenStone", 4);
  mass(m, ring, 0, H, "sevenStone", { inside: BLACK, holes: { 3: gate } });
  const at = (s) => 60 - s; // 서쪽 벽을 따라 잰 자리
  if (m.lod < 2) { for (const [s, w, h, t] of [[69.6, 0.9, 0, 7.6], [76.6, 0.9, 0, 7.6], [83.6, 0.9, 0, 7.6]]) m.box(-12.6, at(s), 1, w, h, t, YELLOW); m.box(-12.6, at(77), 1, 15, 6.6, 7.7, YELLOW); }
  if (!m.lod) [[8, 17], [16, 12], [25, 18.5], [33, 14], [42, 19], [50, 12.5], [58, 17], [64, 10], [74, 17.5], [82, 12.5], [90, 18.5], [99, 13], [107, 17.5], [113, 11]].forEach(([s, h], i) => { const b = at(s), k = i % 3 ? 1 : -1; const p = [[-12.2, b + 1.1, h + k * 0.7], [-12.2, b - 1.1, h + k * 0.7], [-12.2, b - 0.3 * k, h - k * 0.9]]; m.plate(k > 0 ? [p[0], p[2], p[1]] : p, GOLD); });
  m.sign("Seven Luck", -12.1, 30, 15.5, 180, 4.6, { most: 22 }); m.sign("CASINO", -12.1, 30, 12.6, 180, 2, { most: 14, ink: "#F0C75A" });
  plant(m, H - 1.1, [[0, -20, 12, 30, 3.4], [0, 26, 12, 22, 2.8]]); if (!m.lod) { awning(m, [-12.1, 40], [-12.1, 22], 4, 5, { skin: DARK, light: 1 }); m.wall([-12.16, 38], [-12.16, 24], 0, 4.6, "hallGlass", { v: 0 }); }
  m.solid(ring, H);
}
