// 경복궁: 광화문과 흥례문, 근정전과 경회루, 침전과 동궁, 향원정과 건청궁, 동십자각, 국립민속박물관과 국립고궁박물관
import { circle, rect } from "./tour-mason.js?v=20261226cards21";
import { mix, sheet } from "./tour-site-kit.js?v=20261226cards21";
import { balustrade, bastion, court, fence, GRANITE, hall, house, LIME, PINE, put, RED, ridge, SOOT, TILES, wing } from "./tour-site-hanok.js?v=20261226cards21";
import { MADE, paint } from "./tour-world.js?v=20261226cards21";

const BARK = paint("#6E4836"), AX = -2.7, UP = 87.3, POND = paint("#2F4A40", MADE.stone), DUST = "courtSand"; // 궁의 축: 동쪽에서 2.7도 기울었다
const land = (m) => m.frame(0, 0, 1, 0, 0, 0.5);

// 해태: 광화문 앞을 지키는 돌짐승
const haetae = (m, a, b) => { m.box(a, b, 1.7, 2.9, 0, 1.7, GRANITE); m.lathe(a, b + 0.3, [[0.75, 1.7], [0.85, 2.5], [0.55, 3.3], [0, 3.5]], GRANITE, { n: 10, smooth: true }); m.lathe(a, b - 0.55, [[0.2, 2.6], [0.62, 3.0], [0.66, 3.5], [0.35, 3.95], [0, 4.05]], GRANITE, { n: 10, smooth: true }); };

// ── 광화문과 월대, 앞마당과 앞쪽 궁장 ──
export function gwanghwamun(m) {
  put(m, -1517, 7725.6, -1.4, 30, 14); const H = 7.6;
  bastion(m, 31, 14.4, H, [[0, 2.8, 3.1], [-8.6, 2.45, 2.75], [8.6, 2.45, 2.75]], "gateStone", { trim: "gidan" });
  for (const [a, b, c, d] of [[-15.5, -7.2, 15.5, -7.2], [15.5, -7.2, 15.5, 7.2], [15.5, 7.2, -15.5, 7.2], [-15.5, 7.2, -15.5, -7.2]]) { // 여장: 검은 벽돌에 흰 무늬판
    m.wall([a, b], [c, d], H, H + 1.35, "brickWall"); m.wall([c, d].map((v, i) => v - Math.sign(i ? d + b : a + c) * (Math.abs(i ? d + b : a + c) > 1 ? 0.6 : 0)), [a, b].map((v, i) => v - Math.sign(i ? d + b : a + c) * (Math.abs(i ? d + b : a + c) > 1 ? 0.6 : 0)), H, H + 1.35, "brickWall");
    if (m.lod < 2) { const l = Math.hypot(c - a, d - b), n = Math.round(l / 2.7), nx = (d - b) / l, ny = (a - c) / l; for (let k = 0; k < n; k++) { const p = mix([a, b], [c, d], (k + 0.3) / n), q = mix([a, b], [c, d], (k + 0.7) / n); m.wall([p[0] + nx * 0.04, p[1] + ny * 0.04], [q[0] + nx * 0.04, q[1] + ny * 0.04], H + 0.22, H + 1.12, LIME); if (!m.lod) { const o = mix([a, b], [c, d], (k + 0.5) / n), g = (r, e) => circle(0, 0, r, 10).map(([s, t]) => [o[0] + nx * e + ((c - a) / l) * s, o[1] + ny * e + ((d - b) / l) * s, H + 0.67 + t]); m.plate(g(0.3, 0.06), TILES); m.plate(g(0.2, 0.08), LIME); } } }
  }
  m.cap(rect(-15.5, -7.2, 15.5, 7.2), H + 0.02, "paving");
  for (const s of [1, -1]) { // 안쪽에서 문루로 오르는 돌계단
    const top = 15.5, foot = 25; m.plate([[s * top, 7.2, 0], [s * top, 7.2, H], [s * foot, 7.2, 0]].map((p, i, a) => (s > 0 ? a[(i * 2) % 3] : p)), "gateStone", { both: true }); m.plate((s > 0 ? [[top, 3.4, H], [foot, 3.4, 0], [foot, 7.2, 0], [top, 7.2, H]] : [[-foot, 3.4, 0], [-top, 3.4, H], [-top, 7.2, H], [-foot, 7.2, 0]]), "gidan"); m.solid(s > 0 ? rect(top, 3.4, foot - 3, 7.2) : rect(-foot + 3, 3.4, -top, 7.2), 5);
    if (!m.lod) m.rod([s * top, 7.1, H + 0.7], [s * foot, 7.1, 0.7], 0.16, GRANITE, { sides: 6 });
  }
  const at = m.base; m.base = at + H;
  hall(m, { w: 25.6, d: 7.8, nx: 3, ny: 2, foot: 0.35, apron: 0.6, steps: [], tall: 3.3, bracket: 1.25, eave: 3.7, rise: 4.4, roof: "ujin", G: 13, lift: 1.05, white: true, beasts: 7, open: true, big: 1.1, upper: { w: 22.6, d: 5.6, tall: 1.9, nx: 3, ny: 2, bracket: 1.1, eave: 3.9 }, title: "光 化 門", titleWide: 4.2, ink: "#D9B65A", board: "#121212" });
  m.base = at;
  if (!m.lod) { for (const a of [-8.6, 0, 8.6]) m.pool(a, -9.5, 9, 0.7); }
  // 월대: 문 앞으로 길게 나온 돌 바닥과 난간
  const deck = rect(-14.5, -56, 14.5, -7.2), high = 0.55; if (m.lod < 2) { m.ring(deck, -2, high, "gidan"); m.cap(deck, high, "paving"); m.deck(deck, high); m.cap(rect(-3.4, -56, 3.4, -7.2), high + 0.03, GRANITE); balustrade(m, [[14.5, -56], [14.5, -9]], high, { gaps: [[1, 0, 99]] }); balustrade(m, [[-14.5, -9], [-14.5, -56]], high, { gaps: [[1, 0, 99]] }); }
  if (!m.lod) { m.box(0, -56.6, 20, 1.2, -1, 0.28, GRANITE); haetae(m, -17.8, -52); haetae(m, 17.8, -52); }
  // 앞마당
  land(m); court(m, -1571, 7738, -1455, 7833, DUST); court(m, -1518.5, 7734, -1509.5, 7831, "paving", { lift: 0.14 });
  fence(m, [[-1568, 7836.5], [-1571.5, 7797]], { high: 4 }); fence(m, [[-1572, 7787], [-1572.4, 7734]], { high: 4 }); fence(m, [[-1458.4, 7731], [-1457.4, 7786]], { high: 4 }); fence(m, [[-1456.6, 7795], [-1452.6, 7833]], { high: 4 });
  // 궁장: 문의 양쪽에서 부드럽게 휘어 나간다
  fence(m, [[-1595, 7727.2], [-1541.5, 7725]], { high: 5, thick: 1.6 }); fence(m, [[-1492.5, 7724], [-1449, 7723.2], [-1400, 7725.4], [-1374.8, 7728.6], [-1345, 7732.5], [-1323, 7744], [-1312, 7758], [-1298, 7782], [-1291.2, 7809.7]], { high: 5, thick: 1.6 });
  for (const [x, y, w, d, deg, inner] of [[-1548.5, 7746, 16.7, 6.7, 87.5, 0], [-1486.8, 7742, 12, 6.7, 87.5, 2], [-1572.1, 7792.5, 9.6, 8, 86.8, null], [-1457, 7790.5, 8, 7, 87, null], [-1429.5, 7733.4, 27, 6, 1, 2]]) wing(m, x, y, w, d, deg, inner, { tall: 3 });
  for (const [x, y, w, d, deg, inner] of [[-1382, 7756, 38, 8, -2, 0], [-1382, 7740, 38, 6.5, -2, 2], [-1365, 7748, 12, 6, 88, null]]) wing(m, x, y, w, d, deg, inner, { tall: 2.8 });
}

// ── 동십자각: 길 한가운데 홀로 남은 망루 ──
export function dongsip(m) {
  put(m, -1290.3, 7746.3, 13.5, 13, 13); const base = rect(-5.6, -5.6, 5.6, 5.6); m.ring(base, -2, 5.2, "oldStone"); m.ring(rect(-5.8, -5.8, 5.8, 5.8), 4.5, 5, GRANITE); m.cap(rect(-5.8, -5.8, 5.8, 5.8), 5, "paving"); m.ring(base, 5, 6.3, "brickWall"); m.ring([...rect(-5.2, -5.2, 5.2, 5.2)].reverse(), 5, 6.3, "brickWall"); m.solid(base, 12);
  m.base += 5; hall(m, { w: 6, d: 6, nx: 3, ny: 3, foot: 0.4, apron: 0.5, steps: [], tall: 2.6, bracket: 0.8, eave: 2, rise: 3, roof: "ujin", G: 0.35, lift: 0.75, white: true, plainRidge: true, beasts: 4, open: true });
  if (m.lod < 2) m.lathe(0, 0, [[0.6, 9.3], [0.75, 9.8], [0.3, 10.2], [0.45, 10.6], [0, 11.2]], GRANITE, { n: 10, smooth: true });
}

// ── 흥례문과 근정문 사이 ──
export function heungnyemun(m) {
  house(m, -1513.3, 7839.8, AX, 21.4, 14, { nx: 3, ny: 2, foot: 1, tall: 4, bracket: 1, eave: 2.7, rise: 3.6, roof: "ujin", G: 7.6, lift: 0.85, white: true, beasts: 5, open: true, steps: [0, 2], upper: { w: 13.6, d: 5.6, tall: 1.5, nx: 3, ny: 2, bracket: 0.9, eave: 2.8 }, title: "興 禮 門", titleWide: 3 });
  house(m, -1508.6, 7927.1, AX, 20.6, 13.6, { nx: 3, ny: 2, foot: 1.1, tall: 4, bracket: 1, eave: 2.7, rise: 3.6, roof: "ujin", G: 7.2, lift: 0.85, white: true, beasts: 5, open: true, steps: [0, 2], upper: { w: 12.8, d: 5.4, tall: 1.5, nx: 3, ny: 2, bracket: 0.9, eave: 2.8 }, title: "勤 政 門", titleWide: 3 });
  for (const [x, y, w, d, deg, inner] of [[-1565.7, 7867.7, 62, 9.1, 87.6, 0], [-1545, 7841.8, 42, 10.6, -2.4, 2], [-1457.8, 7880.5, 90, 10.4, 87.2, 2], [-1482.4, 7838.3, 41, 10.6, -2.8, 2], [-1538.2, 7928.6, 40, 10.6, AX, 2], [-1479.3, 7926.2, 40, 9.8, AX, 2]]) wing(m, x, y, w, d, deg, inner, { tall: 3.4, foot: 0.7 });
  house(m, -1563.8, 7908.7, UP, 21, 13, { nx: 3, ny: 2, foot: 0.8, tall: 4, open: true, steps: [0, 2], eave: 2, lift: 0.5 });
  house(m, -1586.2, 7941.9, AX, 20.2, 12, { nx: 5, ny: 3, foot: 0.9 }); house(m, -1425.1, 7941.5, AX, 19, 12.6, { nx: 5, ny: 3, foot: 0.9 });
  for (const [x, y, w, d, deg, inner] of [[-1409.8, 7936, 34, 5.4, 88, 2], [-1424, 7921.4, 26, 4.6, AX, 2], [-1440, 7936, 34, 5, 88, 0]]) wing(m, x, y, w, d, deg, inner, { tall: 2.6 });
  put(m, -1511, 7884, AX, 90, 74); court(m, -47, -39, 47, 38, DUST); court(m, -5, -39, 5, 38, "paving", { lift: 0.14 });
  const y = 0; m.box(-26, y, 36, 5, -1.2, m.foot(-26, y) + 0.16, POND); m.box(26, y, 36, 5, -1.2, m.foot(26, y) + 0.16, POND); if (!m.lod) { for (const s of [-1, 1]) for (const b of [-2.8, 2.8]) m.box(s * 26, y + b, 36, 0.6, -1.2, m.foot(s * 26, y) + 0.45, GRANITE); m.box(0, y, 9.6, 7.4, -1, 0.5, "gidan"); m.deck(rect(-4.8, -3.7, 4.8, 3.7), 0.5); for (const s of [-1, 1]) balustrade(m, [[s * 4.6, -3.7], [s * 4.6, 3.7]], 0.5, { every: 1.8, gaps: [[1, 0, 99]] }); }
}

// ── 근정전 ──
export function geunjeongjeon(m) {
  put(m, -1504.2, 8017.5, AX, 40, 30); const low = rect(-26.7, -34.7, 26.7, 21.6), high = rect(-21.8, -28.6, 21.8, 18.6), gate = [[0, 23, 30.4], [2, 24, 29.4], [1, 25, 31], [3, 25, 31]], gate2 = [[0, 18.6, 25], [2, 18.6, 25], [1, 20, 26], [3, 20, 26]];
  if (m.lod < 2) {
    m.ring(low, -1.5, 1.35, "gidan"); m.cap(low, 1.35, "paving"); m.ring(high, 1.35, 2.7, "gidan"); m.cap(high, 2.7, "paving");
    for (const [r, h] of [[low, 1.35], [high, 2.7]]) { m.solid(r, h); m.deck(r, h); if (!m.lod) m.ring(r.map(([a, b]) => [a + Math.sign(a) * 0.16, b + Math.sign(b) * 0.16]), h - 0.22, h, GRANITE); }
    balustrade(m, low, 1.35, { gaps: gate }); balustrade(m, high, 2.7, { gaps: gate2 });
    if (!m.lod) for (const [b, dir, h, wide] of [[-34.7, -1, 1.35, 7.4], [-28.6, -1, 2.7, 6.4], [21.6, 1, 1.35, 5.4]]) for (let i = 1; i < 5; i++) { const step = rect(-wide / 2, Math.min(b, b + dir * 0.36 * i) , wide / 2, Math.max(b, b + dir * 0.36 * i)); m.prism(step, h - 1.6, h - i * 0.27, "gidan"); m.deck(step, h - i * 0.27); }
    if (!m.lod) for (const s of [1, -1]) for (const [a, h, b] of [[26.7, 1.35, -6.6], [21.8, 2.7, -5.6]]) for (let i = 1; i < 5; i++) { const x0 = s * a, x1 = s * (a + 0.36 * i), step = rect(Math.min(x0, x1), b - 3, Math.max(x0, x1), b + 3); m.prism(step, h - 1.6, h - i * 0.27, "gidan"); m.deck(step, h - i * 0.27); }
    if (!m.lod) for (const s of [1, -1]) { m.lathe(s * 17, -20.5, [[0.5, 2.7], [0.62, 3.2], [0.95, 3.7], [0.85, 4.3], [1.02, 4.45], [0.2, 4.5]], SOOT, { n: 12, smooth: true }); } // 정
  }
  const at = m.base; m.base = at + 2.7;
  hall(m, { w: 30.1, d: 21, nx: 5, ny: 5, foot: 0.75, apron: 1.6, tall: 5.7, bracket: 1.75, eave: 4.7, rise: 7.2, G: 11.6, f: 0.4, lift: 1.5, white: true, beasts: 7, big: 1.5, r: 0.34, upper: { w: 24.6, d: 15.4, tall: 2.3, nx: 5, ny: 5, bracket: 1.6, eave: 4.7 }, title: "勤 政 殿", titleWide: 4.6, ink: "#D9B65A", board: "#121212", wash: true });
  m.base = at; if (!m.lod) m.wash([-27, -34.9], [27, -34.9], 0, 1.3, "warm", { power: 0.7 });
  // 조정: 박석 깐 마당과 어도, 품계석
  court(m, -49, -84, 49, 36, "paving"); court(m, -4.2, -84, 4.2, -36, "gidan", { lift: 0.18 }); if (!m.lod) for (const s of [1, -1]) for (let k = 0; k < 12; k++) { const p = [s * 6.4, -38.5 - k * 3.1], h = m.foot(...p); m.box(...p, 0.42, 0.24, h, h + 0.85, GRANITE); }
  // 행각: 두 겹으로 마당을 두르고, 양옆의 융문루와 융무루가 지붕 위로 솟는다
  for (const [x, y, w, d, deg, inner] of [[-1559.4, 7994.2, 140, 9.6, UP, 0], [-1451.8, 7989.6, 139, 10.3, UP, 2], [-1532, 8058, 48, 9.1, AX, 0], [-1473, 8055.3, 48, 9.1, AX, 0]]) wing(m, x, y, w, d, deg, inner, { tall: 3.4, foot: 0.7 });
  for (const [x, y] of [[-1560, 7981], [-1451.4, 7976]]) { put(m, x, y, UP, 8, 8); m.base += 4.2; hall(m, { w: 8, d: 7, nx: 3, ny: 2, foot: 0, tall: 2.6, bracket: 0.6, eave: 2, rise: 3.2, lift: 0.6, white: true, steps: [] }); }
  house(m, -1502.2, 8056.9, AX, 11.4, 9.8, { nx: 3, ny: 2, foot: 0.7, tall: 4.2, open: true, steps: [0, 2], lift: 0.4 });
}

// ── 사정전, 강녕전, 교태전: 편전과 침전 ──
export function inner(m) {
  house(m, -1501.1, 8077.2, AX, 25.5, 19.3, { nx: 5, ny: 3, foot: 1.3, tall: 4.4, bracket: 1.2, eave: 3.1, rise: 5.6, lift: 1, white: true, beasts: 5, title: "思 政 殿", titleWide: 3 });
  house(m, -1469.6, 8077.8, AX, 18.4, 12, { nx: 6, ny: 4, tall: 3.4 }); house(m, -1531.5, 8080.8, AX, 17.9, 13, { nx: 6, ny: 4, tall: 3.4 });
  house(m, -1498.2, 8127, AX, 41.6, 19.6, { nx: 11, ny: 5, foot: 1.4, tall: 3.9, bracket: 0.5, eave: 2.7, rise: 5.4, white: true, plainRidge: true, beasts: 5, title: "康 寧 殿", titleWide: 2.8 });
  put(m, -1498.2, 8127, AX, 40, 19); if (m.lod < 2) { const front = rect(-9, -19.6, 9, -9.4); m.ring(front, -1, 1.2, "gidan"); m.cap(front, 1.2, "paving"); m.solid(front, 1.2); m.deck(front, 1.2); }
  house(m, -1465, 8112.6, 86.8, 20.1, 13, { nx: 7, ny: 4, tall: 3.4 }); house(m, -1532.7, 8116.3, 87, 20.6, 13, { nx: 7, ny: 4, tall: 3.4 });
  house(m, -1468.7, 8133.2, AX, 14.7, 10.8, { nx: 4, ny: 3, tall: 3.2 }); house(m, -1526.9, 8136.6, AX, 14.8, 10.9, { nx: 4, ny: 3, tall: 3.2 });
  house(m, -1496.5, 8170.7, AX, 32.6, 15.4, { nx: 9, ny: 4, foot: 1.2, tall: 3.8, eave: 2.4, rise: 4.8, white: true, plainRidge: true, beasts: 5, title: "交 泰 殿", titleWide: 2.6 });
  house(m, -1535.5, 8179.4, AX, 20.3, 13.5, { nx: 6, ny: 4 }); house(m, -1538.9, 8151.7, AX, 21.3, 13.8, { nx: 8, ny: 4 });
  for (const [x, y, w, d, deg, side] of [[-1550.3, 8101.8, 80, 6.6, UP, 0], [-1449.3, 8099.1, 82, 7.3, UP, 2], [-1528.4, 8096.3, 42, 6.4, AX, 0], [-1472, 8093.8, 44, 6.5, AX, 0], [-1552.9, 8162.4, 57, 6.5, UP, 0], [-1522, 8162, 39.3, 7.7, 87.8, 0], [-1512, 8145.4, 16, 6.8, AX, 2], [-1480, 8144, 24, 6.6, AX, 2], [-1467.4, 8157, 32, 6.8, 87.8, 2], [-1470.7, 8175, 10, 7, AX, 0], [-1482.3, 8186.7, 15, 7.7, AX, null]]) wing(m, x, y, w, d, deg, side, { tall: 2.9, foot: 0.6 });
  for (const [x, y, w, d] of [[-1500, 8095.1, 13, 7.4], [-1497.6, 8144.7, 12, 7.6]]) house(m, x, y, AX, w, d, { nx: 3, ny: 2, foot: 0.6, tall: 4.1, open: true, steps: [0, 2], lift: 0.35, eave: 1.3 });
  put(m, -1500, 8112, AX, 90, 90); court(m, -46, -50, 46, -14, DUST); court(m, -46, -12, 46, 30, DUST);
  if (m.lod < 2) for (let k = 0; k < 3; k++) { put(m, -1497, 8186 + k * 3.4, AX, 30, 4); m.box(0, 0, 34 - k * 3, 3.4, -1, 0.9 + k * 0.9, "gidan", { roof: "lawn" }); if (!m.lod && k === 1) for (const a of [-9, -3, 3, 9]) m.lathe(a, 0, [[0.62, 1.8], [0.62, 3.9], [0.85, 4], [0.7, 4.3], [0.4, 5]], "brickWall", { n: 6 }); } // 아미산 굴뚝
}

// ── 동궁, 소주방, 자경전 ──
export function east(m) {
  house(m, -1416.2, 8071.6, AX, 23, 15, { nx: 7, ny: 4, foot: 1, tall: 3.6, eave: 2, white: true, beasts: 3 }); house(m, -1377.3, 8071.6, AX, 20.5, 14, { nx: 6, ny: 3, foot: 0.9, tall: 3.4 });
  for (const [x, y, w, d, deg, side] of [
    [-1432.3, 8064.5, 34, 6.2, UP, 0], [-1415, 8082.2, 40, 6.2, AX, 0], [-1398.9, 8064, 36, 6.2, UP, 2], [-1415, 8047, 40, 6, AX, null], [-1415.5, 8033.2, 40, 6, AX, null], [-1434, 8040, 12, 6, UP, null], [-1399.5, 8040, 12, 6, UP, null],
    [-1390.5, 8064, 34, 6, UP, 0], [-1376, 8080.8, 36, 6, AX, 0], [-1360.3, 8051, 61, 6.2, UP, 2], [-1376.5, 8047.6, 34, 6, AX, null], [-1378, 8036.4, 32, 6, AX, null],
    [-1436, 8117, 23, 6, UP, 0], [-1426, 8126, 26, 6, AX, 0], [-1416, 8117, 23, 6, UP, 2], [-1426, 8108.8, 26, 6, AX, 2], [-1402.4, 8116, 23, 6, UP, 0], [-1389.6, 8124.8, 31, 6.4, AX, 0], [-1377, 8116, 23, 6, UP, 2], [-1389.6, 8107.6, 31, 6, AX, 2], [-1404.4, 8100.3, 66, 5.8, AX, null],
    [-1407.3, 8142.7, 22, 6, UP, 0], [-1394.5, 8150.8, 38, 6, AX, 0], [-1382.8, 8142.7, 22, 6, UP, 2], [-1395.5, 8134.7, 38, 6, AX, 2], [-1368.5, 8146, 11, 9, UP, null],
    [-1428.6, 8198, 30, 7, UP, 0], [-1404, 8184.7, 56, 6.6, AX, 2], [-1379.8, 8198, 30, 6.6, UP, 2],
  ]) wing(m, x, y, w, d, deg, side, { tall: 2.8, foot: 0.6 });
  house(m, -1403.2, 8212.6, -1.6, 47.3, 13, { nx: 10, ny: 4, foot: 1.1, tall: 3.8, eave: 2.2, white: true, beasts: 3, title: "慈 慶 殿", titleWide: 2.6 }); house(m, -1421.4, 8224.6, 88.4, 15, 10, { nx: 4, ny: 3 });
  land(m); for (const r of [[-1429, 8050, -1402, 8079], [-1388, 8050, -1363, 8078], [-1425, 8188, -1383, 8206]]) court(m, ...r, DUST);
}

// 섬에 둥글게 우거진 소나무 몇 그루
const pines = (m, x, y, h, r) => { for (let k = 0; k < (m.lod ? 3 : 6); k++) { const t = k * 2.4, d = r * (0.35 + 0.6 * ((k * 0.618) % 1)), a = x + Math.cos(t) * d, b = y + Math.sin(t) * d, tall = 7 + ((k * 7) % 5) * 0.8; if (!m.lod) m.rod([a, b, h - 0.3], [a + 0.7, b + 0.3, h + tall * 0.75], 0.24, BARK, { thin: 0.12, sides: 5 }); for (let i = 0; i < (m.lod ? 1 : 5); i++) { const u = i * 1.9 + k, e = i ? 1.5 : 0, f = m.lod ? 0.75 : 0.62 + i * 0.09, w = (m.lod ? 3.4 : 2.1) - i * 0.12, p = a + 0.5 + Math.cos(u) * e, q = b + Math.sin(u) * e, z = h + tall * f; m.lathe(p, q, [[0, z - w * 0.18], [w * 0.8, z - w * 0.1], [w, z + w * 0.08], [w * 0.62, z + w * 0.34], [0, z + w * 0.42]], "pine", { n: m.lod ? 6 : 8, smooth: true }); } } };

// ── 경회루와 수정전 ──
export function gyeonghoeru(m) {
  land(m); const level = m.foot(-1575, 8094) - 0.55, pond = [[-1693.4, 8094.8], [-1566.9, 8089.8], [-1563, 8202.1], [-1689.7, 8208]]; m.ring([...pond].reverse(), level - 1, level + 1.1, "gidan");
  if (m.lod < 2) pond.forEach((a, i) => ridge(m, [a, pond[(i + 1) % 4]].map((p) => [...p, level + 0.9]), 0.8, 0.25, GRANITE));
  if (!m.lod) pond.forEach((a, i) => m.fence(a, pond[(i + 1) % 4], level - 1, level + 1.9));
  for (const [x, y, w, d] of [[-1650.5, 8162.5, 18, 17], [-1652, 8134.5, 17, 16]]) { m.box(x, y, w, d, level - 1, level + 0.9, "gidan", { roof: "lawn", turn: -2.7 }); pines(m, x, y, level + 0.9, w * 0.36); }
  put(m, -1592.4, 8151, AX, 1, 1); m.base = level; const isle = rect(-22.5, -28, 19, 19.6), W = 34.4, D = 28.5, H = 5.5;
  m.ring(isle, -1, 1.15, "gidan"); m.cap(isle, 1.15, "paving"); if (m.lod < 2) { m.deck(isle, 1.15); m.solid(isle, 1.15); balustrade(m, isle, 1.15, { every: 2.6, gaps: [[1, 13, 18.4], [1, 25, 30.4], [1, 37, 42.4]] }); for (const b of [-12.3, -0.3, 11.7]) { m.box(23.4, b, 9.6, 4.6, 0.55, 1.15, "gidan"); m.deck(rect(18, b - 2.3, 29, b + 2.3), 1.15); if (!m.lod) for (const s of [-2.2, 2.2]) m.rod([19.4, b + s, 2], [28, b + s, 2], 0.13, GRANITE, { sides: 6 }); } }
  m.base += 1.15; const cols = [];
  for (let i = 0; i <= 7; i++) for (let j = 0; j <= 5; j++) cols.push([-W / 2 + (i * W) / 7, -D / 2 + (j * D) / 5, i % 7 === 0 || j % 5 === 0]);
  for (const [a, b, edge] of cols) if (edge) m.lathe(a, b, [[0.62, 0], [0.5, H - 0.4]], GRANITE, { n: 4, from: 45, to: 405 }); else if (!m.lod) m.lathe(a, b, [[0.46, 0], [0.38, H - 0.4]], GRANITE, { n: 10, smooth: true });
  for (const [a, b] of cols) if (!m.lod) m.posts.push([...m.at([a, b]), 0.5, H + m.base]);
  const floor = rect(-W / 2 - 0.7, -D / 2 - 0.7, W / 2 + 0.7, D / 2 + 0.7); m.ring(floor, H - 0.4, H + 0.3, "danBeam"); m.cap(floor, H - 0.4, "danCoffer", { down: true, dim: 0.25 }); m.cap(floor, H + 0.3, "danBoard");
  if (m.lod < 2) floor.forEach((a, i) => { const b = floor[(i + 1) % 4], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4); m.wall(a, b, H + 0.3, H + 0.75, RED); m.rod([...a, H + 1.25], [...b, H + 1.25], 0.08, RED, { sides: 5 }); if (!m.lod) for (let k = 0; k < n; k++) m.box(...mix(a, b, k / n), 0.1, 0.1, H + 0.7, H + 1.25, PINE); });
  m.base += H; hall(m, { w: W, d: D, nx: 7, ny: 5, foot: 0.3, apron: 0.3, deep: 0, steps: [], tall: 4, bracket: 0.9, eave: 4.1, rise: 9.4, f: 0.36, G: 13.4, lift: 1.4, white: true, beasts: 8, big: 1.6, open: true, title: "慶 會 樓", titleWide: 4 });
  if (!m.lod) { for (const [a, b] of [[-W / 2, -D / 2], [W / 2, D / 2]]) { const s = Math.sign(b); m.wash([-s * -a, b - s * -0.8].map((v, i) => (i ? b + s * 0.9 : s < 0 ? -W / 2 : W / 2)), [s < 0 ? W / 2 : -W / 2, b + s * 0.9], -H, 4.5, "warm", { power: 1 }); m.wash([a + s * 0.9, s < 0 ? D / 2 : -D / 2], [a + s * 0.9, s < 0 ? -D / 2 : D / 2], -H, 4.5, "warm", { power: 1 }); } }
  house(m, -1596.5, 8065.5, AX, 32, 17.4, { nx: 10, ny: 4, foot: 1.4, tall: 4, eave: 2.4, rise: 5, white: true, beasts: 5, title: "修 政 殿", titleWide: 2.8 });
}

// ── 흥복전과 함화당, 집경당 ──
export function north(m) {
  house(m, -1493.5, 8256.2, 0.3, 30, 13.4, { nx: 9, ny: 4, foot: 1, tall: 3.7, eave: 2.2 }); house(m, -1489.5, 8264.4, 90, 12, 8, { nx: 3, ny: 2 });
  for (const [x, y, w, d, deg, side] of [[-1522, 8251, 54, 6.4, 90.6, 0], [-1496, 8276.4, 56, 6.2, 0.6, 0], [-1469.3, 8265, 26, 6, 90.6, 2]]) wing(m, x, y, w, d, deg, side, { tall: 2.8, foot: 0.6 });
  house(m, -1503, 8354, -1, 26, 11, { nx: 7, ny: 3, foot: 1 }); house(m, -1531, 8359.5, -1, 22, 10.5, { nx: 6, ny: 3, foot: 1 }); wing(m, -1534.4, 8333.5, 39, 7, 0, null, { tall: 2.8 }); wing(m, -1502, 8332.4, 25, 6.4, 0, null, { tall: 2.8 }); wing(m, -1517.5, 8348, 18, 6, 90, null, { tall: 2.8 });
  land(m); court(m, -1516, 8224, -1474, 8249, DUST);
}

// ── 향원정과 건청궁 ──
export function hyangwonjeong(m) {
  land(m); const pond = [[-1539.4, 8477], [-1535, 8397], [-1529.9, 8394.3], [-1457.4, 8407.6], [-1455.3, 8411], [-1465.2, 8452.3], [-1476, 8467.6]], level = Math.min(...pond.map((p) => m.foot(...p))) - 0.4; m.ring([...pond].reverse(), level - 1, level + 1.6, "gidan"); if (!m.lod) pond.forEach((a, i) => m.fence(a, pond[(i + 1) % 7], level - 1, level + 2.2));
  m.lathe(-1498, 8440.2, [[14, level - 1], [13.4, level + 0.9, "gidan"], [12.6, level + 1, "gidan"], [7, level + 2, "lawn"], [0, level + 2.1, "lawn"]], "gidan", { n: m.lod ? 14 : 28 });
  put(m, -1498, 8440.2, 0, 1, 1); m.base = level + 2; const n = 6, six = (list, skin, o = {}) => m.lathe(0, 0, list, skin, { n, ...o }), ring = (r) => circle(0, 0, r, 6);
  six([[5.4, 0], [5.4, 0.7]], "gidan"); m.cap(ring(5.4), 0.7, "paving"); for (const [h, r] of [[0.7, 3.4], [4.3, 3.2]]) { ring(r).forEach((a, i, all) => { const b = all[(i + 1) % 6]; m.wall(a, b, h + 0.3, h + 2.9, "danDoor", { blank: true }); m.wall(a, b, h + 2.9, h + 3.4, "danBeam", { blank: true }); if (m.lod < 2) m.lathe(a[0], a[1], [[0.2, h], [0.2, h + 3.4]], RED, { n: 6, smooth: true }); }); six([[r + 1.1, h], [r + 1.1, h + 0.3], [r, h + 0.3]], RED); if (m.lod < 2) { six([[r + 1.15, h + 0.95], [r + 1.15, h + 1.1]], RED); six([[r + 1.12, h + 0.3], [r + 1.12, h + 0.62]], "danBeam"); } }
  if (m.lod < 2) { six([[3.2, 7.7], [4, 8.4]], "gongpo"); six([[5.6, 8.05], [3.9, 8.45]], "rafter", { dim: 0.2 }); }
  six([[5.6, 8.05], [5.7, 8.35, "makse"], [4.3, 8.95], [2.8, 9.9], [1.4, 11.3], [0.4, 12.9]], "giwa"); m.lathe(0, 0, [[0.45, 12.7], [0.75, 13.1], [0.4, 13.5], [0.62, 13.9], [0.2, 14.4], [0, 15]], PINE, { n: 10, smooth: true });
  if (m.lod < 2) for (const [a, b] of ring(1)) ridge(m, [[0.4, 12.9], [1.4, 11.35], [2.8, 9.98], [4.3, 9.05], [5.75, 8.55]].map(([r, h]) => [a * r, b * r, h]), 0.3, 0.3, "ridgeTile");
  // 취향교: 북쪽으로 놓인 흰 나무다리
  land(m); const from = [-1494, 8452], to = [-1486, 8474], k = m.lod ? 4 : 10, up = (t) => level + 1 + 1.3 * Math.sin(Math.PI * t), side = [0.952 * 1.1, -0.306 * 1.1], path = (s) => Array.from({ length: k + 1 }, (_, i) => { const p = mix(from, to, i / k); return [p[0] + side[0] * s, p[1] + side[1] * s, up(i / k)]; });
  sheet(m, [path(1), path(-1)], LIME, { both: true }); if (m.lod < 2) for (const s of [1, -1]) { const line = path(s); for (let i = 0; i < k; i++) { m.rod([line[i][0], line[i][1], line[i][2] + 0.95], [line[i + 1][0], line[i + 1][1], line[i + 1][2] + 0.95], 0.07, LIME, { sides: 4 }); m.rod([line[i][0], line[i][1], level - 0.6], [line[i][0], line[i][1], line[i][2] + 1.1], 0.09, LIME, { sides: 4 }); } }
  // 건청궁: 장안당과 곤녕합. 단청을 하지 않은 사대부집
  for (const [x, y, w, d, deg] of [[-1503.5, 8518, 27, 12, 2.7], [-1479.7, 8536.4, 26, 12, 3.6], [-1485.8, 8524, 15, 9, 93]]) house(m, x, y, deg, w, d, { nx: Math.round(w / 3), ny: 3, foot: 0.9, tall: 3.3 });
  for (const [x, y, w, d, deg, inn] of [[-1461.8, 8528.8, 60, 6, 94.2, 2], [-1477, 8498.5, 28, 5.6, 4, null], [-1478, 8518.8, 22, 5, 4, null], [-1476, 8555.2, 20, 5.2, 4, 0], [-1509, 8499.5, 30, 5.4, 3, null]]) wing(m, x, y, w, d, deg, inn, { tall: 2.6 });
  land(m); fence(m, [[-1516, 8500], [-1515, 8570], [-1466, 8573]], { high: 2.6 });
}

// ── 국립민속박물관: 돌 축대 위에 오층탑과 전각을 본떠 얹은 콘크리트 건물 ──
const tiers = (m, w, d, h, count, { shrink, tall, eave, last = 4, top = "paljak", ...o }) => { // 층마다 줄어드는 기와지붕
  const at = m.base; m.base = at + h; let up = 0, W = w, D = d;
  for (let k = 0; k < count; k++) { const end = k === count - 1; if (!end) { hall(m, { w: W, d: D, nx: 5, ny: 5, foot: 0, tall, bracket: 0.55, eave, rise: 1.7, roof: "ujin", G: Math.max(0.6, W / 2 - D * 0.12), lift: 0.7, steps: [], plainRidge: true, n: 8, ...o }); } else hall(m, { w: W, d: D, nx: 5, ny: 5, foot: 0, tall, bracket: 0.55, eave, rise: last, roof: top, lift: 0.7, steps: [], plainRidge: top === "ujin", G: top === "ujin" ? 0.4 : undefined, n: 10, ...o }); up = tall + 0.55 + 1.15; m.base += up; W -= shrink; D -= shrink; }
  const high = m.base - at; m.base = at; return high;
};
export function folk(m) {
  put(m, -1338.5, 8325, -3.6, 30, 50); const white = "folkWhite", blocks = "folkStone";
  const step = [[rect(-17.5, -25, 25.5, 28), 9.6, blocks], [rect(-15, -11, 18.5, 30), 13.4, white], [rect(-13.4, 2.4, 13, 32), 17.2, white]]; let from = -3;
  for (const [r, h, skin] of step) { m.block(r, from, h, skin, "gidan", 0.05); m.solid(r, h); from = h - 0.1; if (m.lod < 2) { m.ring(r.map(([a, b]) => [a + Math.sign(a) * 0.4, b + (b < 0 ? -0.4 : 0.4)]), h - 0.6, h, LIME); balustrade(m, r, h, { every: 3.2, skin: LIME, gaps: [[0, 13, 23]] }); } }
  // 가운데로 곧장 오르는 돌계단과 무지개문
  const run = (b0, h0, b1, h1, half) => { const n = m.lod ? 1 : Math.max(2, Math.round((h1 - h0) / 0.55)); for (let i = 0; i < n; i++) m.box(0, b0 + ((b1 - b0) * (i + 0.5)) / n, half * 2, Math.abs(b1 - b0) / n + 0.02, -1, h0 + ((h1 - h0) * (i + 1)) / n, "gidan"); if (!m.lod) for (const s of [1, -1]) m.rod([s * half, b0, h0 + 0.9], [s * half, b1, h1 + 0.9], 0.22, LIME, { sides: 6 }); };
  run(-46, 0, -33, 5.4, 5.6); m.box(0, -29, 12.4, 8, -1, 5.4, blocks); run(-29, 5.4, -20, 9.6, 3.6); run(-16.5, 9.6, -9, 13.4, 3.4); run(-3.5, 13.4, 4, 17.2, 3.2); m.solid(rect(-6, -46, 6, -25), 5); if (m.lod < 2) m.plate([[-2.6, -33.05, 0.2], [2.6, -33.05, 0.2], ...circle(0, 2.6, 2.6, 16).slice(0, 9).map(([a, h]) => [a, -33.05, h])], SOOT);
  tiers(m, 14.5, 14.5, 17.2, 5, { shrink: 2.1, tall: 1.5, eave: 2.7, last: 2.6, top: "ujin", tile: "giwaGreen" }); const crown = 17.2 + 5 * 3.2 + 1.8; if (m.lod < 2) { put(m, -1338.5, 8325, -3.6, 30, 50); }
  const c = [0, 0]; m.lathe(c[0], c[1] + 0, [[0.9, crown], [0.95, crown + 0.7], [0.35, crown + 1], [0.6, crown + 1.6], [0.3, crown + 2], [0.5, crown + 2.6], [0.24, crown + 3], [0.4, crown + 3.5], [0.1, crown + 4], [0, crown + 6.5]], SOOT, { n: 8, smooth: true });
  // 전시동
  put(m, -1321, 8371, -4, 60, 40);
  for (const [r, h] of [[rect(-55, -20, -31, 27), 12.5], [rect(-31, -16, 22, 22), 10.5], [rect(17, -17, 61, 21), 12.5], [rect(9, -39, 57, -17), 8.5], [rect(58, -40, 80, 3), 8]]) { m.block(r, -3, h, white, "roof", 0.9); m.solid(r, h); if (!m.lod) m.ring(r.map(([a, b]) => [a + (a < (r[0][0] + r[1][0]) / 2 ? -0.35 : 0.35), b + (b < (r[0][1] + r[2][1]) / 2 ? -0.35 : 0.35)]), h - 0.8, h - 0.2, LIME); }
  const centre = [m.x + m.ox, m.y + m.oy], spot = (a, b) => { const [x, y] = m.at([a, b]); return [x + m.ox, y + m.oy]; }, base = m.base, [wx, wy] = spot(-43, 17), [ex, ey] = spot(34, 2);
  put(m, ex, ey, -4, 1, 1); m.base = base; tiers(m, 19, 21, 12.5, 2, { tile: "giwaGreen", shrink: 4, tall: 2.6, eave: 2.6, last: 5 });
  put(m, wx, wy, -4, 1, 1); m.base = base; tiers(m, 26, 14, 12.5, 2, { tile: "giwaGreen", shrink: 3.4, tall: 2.2, eave: 2.4, last: 4 }); return centre;
}

// ── 국립고궁박물관: 기와지붕을 두른 네모난 집과 가운데의 큰 모임지붕 ──
export function royal(m) {
  put(m, -1691, 7799.5, 0.6, 46, 48); const hall2 = rect(-23, -24, 23, 24); m.block(hall2, -2, 11.5, "royalStone", "gidan", 0.1); m.solid(hall2, 16);
  const at = m.base; m.base = at + 11.5; hall(m, { w: 40, d: 42, nx: 9, ny: 9, foot: 0, steps: [], tall: 1.4, bracket: 0.4, eave: 2.6, rise: 12, roof: "ujin", G: 0.6, lift: 0.5, plainRidge: true }); m.base = at;
  const big = (x, y, deg, W, D, o = {}) => { put(m, x, y, deg, W, D); hall(m, { w: W - 4, d: D - 4, nx: Math.round(W / 5), ny: Math.round(D / 5), foot: 1, tall: 6.4, bracket: 0.7, eave: 2, rise: D * 0.3, lift: 0.7, door: "royalStone", steps: [], ...o }); };
  big(-1724, 7799, 90.6, 62, 17, { roof: "ujin" }); big(-1691, 7827, 0.6, 52, 11); big(-1643.5, 7830, 0.6, 29, 20, { tall: 8, white: true, beasts: 5, title: "국립고궁박물관", titleWide: 9 }); big(-1643.5, 7802, 90.6, 24, 19); big(-1645, 7779, 90.6, 26, 11); big(-1656, 7764.5, 0.6, 30, 10);
  land(m); fence(m, [[-1595, 7727.2], [-1666, 7730], [-1717, 7735.3], [-1731, 7742], [-1736.4, 7755], [-1738, 7799], [-1745.8, 7849], [-1754.5, 7888], [-1763, 7950], [-1765, 8000]], { high: 4.4, thick: 1.4 });
}

// 서쪽 궁장과 영추문, 창고
export function yeongchumun(m) {
  put(m, -1762.7, 8041.1, 94.9, 15, 10); bastion(m, 17, 9, 5.4, [[0, 2.2, 2.4]], "gateStone"); m.ring(rect(-8.5, -4.5, 8.5, 4.5), 5.4, 6.4, "brickWall"); m.base += 5.4; hall(m, { w: 11.4, d: 4.6, nx: 3, ny: 2, foot: 0.3, apron: 0.4, steps: [], tall: 2.6, bracket: 0.7, eave: 2.2, rise: 2.6, roof: "ujin", G: 5, lift: 0.7, white: true, beasts: 4, open: true, title: "迎 秋 門", titleWide: 2.6 });
  land(m); fence(m, [[-1765, 8000], [-1764, 8032]], { high: 4.4, thick: 1.4 }); fence(m, [[-1764.5, 8050], [-1780, 8133.7], [-1786, 8211], [-1787.5, 8339.5], [-1786, 8400]], { high: 4.4, thick: 1.4 });
  wing(m, -1616, 8016.9, 23.5, 11, 88.8, null, { tall: 3.4 }); put(m, -1729.9, 7959.6, 91.9, 60, 30); hall(m, { w: 56, d: 17, nx: 14, ny: 4, foot: 0.8, tall: 7.4, bracket: 0.3, eave: 1.6, rise: 5, door: "folkWhite", steps: [], tile: "giwa" });
  for (const [x, y] of [[-1640.3, 7984.2], [-1651.5, 7984.7], [-1662.6, 7984.9], [-1673.8, 7984.9]]) wing(m, x, y, 25.8, 10, 88.2, null, { tall: 3.2 });
}
export function eastWall(m) { land(m); fence(m, [[-1291.2, 7809.7], [-1288.6, 7928], [-1288.6, 8082], [-1283.4, 8180], [-1258, 8197], [-1241, 8272.6], [-1229, 8330], [-1219.5, 8391]], { high: 4.4, thick: 1.4 }); }
