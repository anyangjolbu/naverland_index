// 용산: 남산이 내다보이는 큰 문을 낸 국립중앙박물관, 긴 회랑의 전쟁기념관, 유리 북이 선 용산역, 흰 살을 두른 아모레퍼시픽
import { circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { DARK, inset, mass, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { stairs, STONE } from "./tour-site-stone.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const BRONZE = paint("#54604F", 0.12), PANEL = paint("#A9AFB1", MADE.metal);

// ── 국립중앙박물관 ──
export function museum(m) {
  put(m, -1207, 1962.7, -2.36, 408, 100); const H = 27, W = rect(-203, -35, -112, 37), E = rect(-14, -40, 186, 41), L = "nmkLow", S = "nmkWall";
  for (const r of [W, E]) { m.ring(r, -5, 3.6, L); m.solid(r, H); } mass(m, W, 3.6, H - 2, S, { side: (i) => (i === 1 ? { skin: "nmkGlass" } : null) }); mass(m, E, 3.6, H, S, { side: (i) => (i === 3 ? { skin: "nmkGlass" } : null), holes: { 0: [[12, 19, 9, 13, 1.6, "nmkGlass"], [44, 74, 5, 8.4, 1.4, "nmkGlass"], [120, 128, 14, 20, 1.6, "nmkGlass"], [158, 190, 5, 8.4, 1.4, "nmkGlass"]] } });
  // 문루: 두 채를 잇는 두꺼운 지붕과 그 아래의 계단참, 뒤로는 하늘
  const R = rect(-112, -33, -14, 28); m.prism(R, 20.5, H, S, "deckRoof", { under: "nmkCeil" }); m.solids.push({ ring: rect(-112, 4, -14, 28).map((p) => m.at(p)), top: m.base + 4.6 }); const T = rect(-112, 4, -14, 28); m.prism(T, -4, 4.6, L, "paving"); m.deck(T, 4.6); if (m.lod < 2) { stairs(m, -100, -26, 4, -9, 4.6, { cheek: 0.8 }); for (const a of [-88, -63, -38]) m.lathe(a, -29, [[0.95, -1], [0.95, 20.5]], WHITE, { n: 14, smooth: true }); for (const a of [-88, -63, -38]) m.solid(circle(a, -29, 1, 8), 20); }
  m.lathe(-46, -3, [[23, H - 0.2], [23, H + 3.6], [21.6, H + 4.6], [0, H + 6.4]], "nmkDisc", { n: m.lod ? 18 : 48 });
  // 지붕의 긴 유리 등줄과 기계실
  m.vault([-6, 4], [126, 4], 11, H - 1, 3.4, "nmkGlass", { n: 6, ends: STEEL }); if (m.lod < 2) { for (const b of [-26, 30]) m.box(58, b, 104, 8, H - 1.1, H + 0.6, "louver", { roof: "roof" }); plant(m, H - 1.1, [[158, 12, 18, 14, 3.4], [158, -20, 12, 12, 3]]); m.box(-160, 10, 44, 16, H - 3.1, H + 1.6, "louver", { roof: "roof" }); m.box(194, 2, 14, 30, -3, 16, "nmkGlass", { roof: STEEL }); m.sign("국립중앙박물관", 32, -40.1, 21.6, 270, 2.2, { ink: "#4B4A46", glow: 0.7 }); m.sign("NATIONAL MUSEUM OF KOREA", 32, -40.1, 19.2, 270, 0.95, { ink: "#4B4A46", glow: 0.7, most: 40 }); m.wall([-14.1, -8], [-14.1, -20], 0, 4, "door", { v: 0 }); m.wall([-111.8, -20], [-111.8, -8], 0, 4, "door", { v: 0 }); }
  if (!m.lod) { for (let k = 0; k < 9; k++) m.pool(-190 + k * 47, -46, 12, 0.5); for (const a of [-90, -63, -36]) m.pool(a, -20, 16, 1); m.line([-110, -33.2, 20.4], [-16, -33.2, 20.4], "warm", { power: 0.8 }); }
}

// ── 전쟁기념관 ──
export function warmemorial(m) {
  put(m, -1491.5, 3393.4, 3.03, 160, 240); const M = rect(-73, -32, 71, 50), S = "warStone", c = -1, H = 20; mass(m, M, -4, H, S, { side: (i) => (i === 0 || i === 2 ? { skin: "warWall" } : null), holes: { 0: [[56, 88, -1, H, 5]] }, inside: "warStone" }); m.solid(M, H); mass(m, rect(-34, 50, 32, 84), -4, 13, S); m.solid(rect(-34, 50, 32, 84), 13);
  // 가운데: 높은 돌기둥 두 채와 안으로 들어간 유리 문루, 청록 띠
  for (const s of [1, -1]) { const r = rect(Math.min(c + s * 16, c + s * 28), -36.5, Math.max(c + s * 16, c + s * 28), -10); mass(m, r, -4, 27.5, S); m.solid(r, 27); if (m.lod < 2) m.prism(inset(r, -0.4), 24.4, 25.2, STONE, STONE, { under: STONE }); } m.wall([c - 16, -29], [c + 16, -29], -1, 17, "warGlass"); m.wall([c - 16, -31.5], [c + 16, -31.5], 17, 24, S); m.cap(rect(c - 16, -31.5, c + 16, -10), 24, "roof"); m.wall([c + 16, -10], [c - 16, -10], H - 1, 24, S);
  const bows = m.lod ? 7 : 15, bow = Array.from({ length: bows }, (_, i) => { const t = (i / (bows - 1)) * 2 - 1; return [c + t * 15.9, -34.6 - 2.4 * (1 - t * t)]; }); m.bend(bow, 14.4, 18.6, "warTeal"); m.plate([...bow.map(([a, b]) => [a, b, 18.6]), [c + 15.9, -31.4, 18.6], [c - 15.9, -31.4, 18.6]], STEEL); m.plate([...bow.map(([a, b]) => [a, b, 14.4]), [c + 15.9, -29, 14.4], [c - 15.9, -29, 14.4]].reverse(), WHITE);
  m.lathe(c, 12, [[15, H - 1], [15, 25.6], [15.8, 25.7], [15.8, 26.8], [13.4, 27.4]], "warDrum", { n: m.lod ? 16 : 40 }); m.lathe(c, 12, [[13.4, 27.4], [11.2, 30], [7, 32], [3, 32.8]], "warDome", { n: m.lod ? 16 : 40, smooth: true }); m.lathe(c, 12, [[3, 32.6], [3, 34.4], [0, 35.4]], "warDome", { n: 12 }); if (m.lod < 2) m.rod([c, 12, 35.2], [c, 12, 41], 0.12, WHITE, { sides: 5 });
  if (m.lod < 2) { m.sign("전쟁기념관", c, -31.6, 21, 270, 2.4, { ink: "#5A4B34", glow: 1.4 }); stairs(m, c - 26, c + 26, -36.4, -46, 2.4, { cheek: 1 }); m.box(c, -32.6, 52, 7.8, -2, 2.4, "gidan"); m.deck(rect(c - 26, -36.5, c + 26, -28.7), 2.4); m.wall([c - 6, -28.9], [c + 6, -28.9], 2.4, 6.4, "asmDoor"); plant(m, H - 1.1, [[-46, 14, 22, 18, 3], [46, 14, 22, 18, 3]]); }
  // 두 팔처럼 뻗은 회랑: 안쪽은 기둥, 바깥은 이름을 새긴 벽
  for (const s of [1, -1]) { const x = s > 0 ? 66 : -69, w = 4.6, b0 = -139, b1 = -30, wallAt = x + s * 3.4; m.box(x, (b0 + b1) / 2, w * 2 + 1.2, b1 - b0, -3, 0.7, "gidan"); m.deck(rect(x - w - 0.6, b0, x + w + 0.6, b1), 0.7); m.box(wallAt, (b0 + b1) / 2, 0.8, b1 - b0 - 8, 0.7, 7, "warName"); m.solid(rect(wallAt - 0.4, b0 + 4, wallAt + 0.4, b1 - 4), 8); m.prism(rect(x - w - 0.4, b0, x + w + 0.4, b1), 7, 9.4, "warStone", "roof", { under: STONE });
    if (m.lod < 2) { const n = 25; for (let k = 0; k < n; k++) { const b = b0 + 5 + ((b1 - b0 - 10) * k) / (n - 1), a = x - s * 3.9; m.box(a, b, 1.1, 1.1, 0.7, 7, STONE); if (!m.lod) { const [u, v] = m.at([a, b]); m.posts.push([u, v, 0.6, m.base + 7]); if (k % 4 === 2) m.pool(x, b, 6, 0.6); } } } for (const b of [b0 + 1, (b0 + b1) / 2, b1]) { m.lathe(x, b, [[6, -3], [6, 11.4], [6.4, 11.5], [6.4, 12.4], [5.4, 12.5], [5.4, 11.6], [0, 11.6]], "warStone", { n: m.lod ? 12 : 28 }); m.solid(circle(x, b, 6, 10), 12); } }
  if (!m.lod) for (let k = 0; k < 7; k++) m.pool(-66 + k * 22, -40, 11, 0.7);
}
// 6·25 탑: 청동검을 반으로 가른 꼴과 가운데의 심지
export function sword(m) {
  put(m, -1485, 3201, 3.03, 34, 20); for (const [r, lo, hi] of [[13, -1, 0.5], [10.5, 0.5, 1], [8, 1, 1.5]]) { const c = circle(0, 0, r, m.lod ? 14 : 36); m.prism(c, lo, hi, "gidan", "paving"); m.deck(c, hi); } m.solid(circle(0, 0, 3.6, 10), 31);
  const half = [[1.5, 0.5], [2.6, 3], [3, 7], [2.2, 11], [2.7, 15], [2, 20], [1.2, 26], [0.25, 31]]; for (const s of [1, -1]) for (let k = 0; k + 1 < half.length; k++) { const [w, h] = half[k], [v, g] = half[k + 1], z = 1.5, gap = 0.55, t = 1.1 - k * 0.12, u = t - 0.12; const P = [[s * gap, -t, h + z], [s * (gap + w), 0, h + z], [s * (gap + v), 0, g + z], [s * gap, -u, g + z]], Q = [[s * (gap + w), 0, h + z], [s * gap, t, h + z], [s * gap, u, g + z], [s * (gap + v), 0, g + z]], I = [[s * gap, t, h + z], [s * gap, -t, h + z], [s * gap, -u, g + z], [s * gap, u, g + z]]; for (const q of [P, Q, I]) m.plate(s > 0 ? q : [...q].reverse(), BRONZE); }
  m.rod([0, 0, 1.5], [0, 0, 24], 0.34, STEEL, { thin: 0.06, sides: 8 }); if (!m.lod) for (const [a, b] of [[7, -6], [-7, -6], [0, 9]]) m.pool(a, b, 9, 0.9);
}

// ── 용산역과 아이파크몰 ──
export function ipark(m) {
  put(m, -2595, 2596, 42.5, 340, 184); const S = "iparkPanel", H = 33; const main = rect(-172, -42, 160, 72); mass(m, main, -3, 7, "iparkShop", { roof: null }); mass(m, main, 7, H, S); m.solid(main, H); mass(m, rect(-120, 72, 116, 79), -3, 22, S); m.solid(rect(-120, 72, 116, 79), 22);
  const left = [[-109, -87], [-64, -80], [-37, -77], [-37, -42], [-109, -42]], right = rect(36, -97, 108, -42); for (const r of [left, right]) { mass(m, r, -3, 8, "iparkShop", { roof: null }); mass(m, r, 8, 38, S); m.solid(r, 38); }
  // 유리 북: 기둥 위에 떠 있다
  const D = [8, -79], N = { n: m.lod > 1 ? 16 : m.lod ? 24 : 56 }; m.lathe(...D, [[21.5, 11], [21.5, 36]], "iparkDrum", N); m.lathe(...D, [[22.3, 36], [22.3, 37.4], [21.4, 37.4], [21.4, 36.6], [0, 36.8]], PANEL, N); m.lathe(...D, [[0, 10.4], [22.2, 10.4], [22.2, 11.4], [21.5, 11.4]], WHITE, N); mass(m, rect(-37, -62, 36, -42), 10.4, 33, S, { under: WHITE });
  if (m.lod < 2) { for (let h = 15.4; h < 36; h += 5.1) m.lathe(...D, [[21.6, h], [22.4, h + 0.05], [22.4, h + 0.35], [21.6, h + 0.4]], PANEL, N); for (let k = 0; k < 9; k++) { const t = (k / 9) * Math.PI * 2, a = D[0] + Math.cos(t) * 17, b = D[1] + Math.sin(t) * 17; m.column(a, b, 0.75, -1, 10.4, PANEL); m.solid(circle(a, b, 0.8, 6), 10); } stairs(m, -28, 34, -44, -58, 7, { cheek: 0.8 }); m.wall([-20, -42.1], [30, -42.1], 7, 10.4, "door");
    m.sign("용산역", D[0] - 5, D[1] - 22, 31, 262, 4.6, { ink: "#FFFFFF", glow: 2.8, out: 0.6 }); m.sign("Yongsan Station", D[0] - 5, D[1] - 22, 27.6, 262, 1.6, { ink: "#FFFFFF", glow: 2.4, out: 0.6, most: 24 }); m.sign("아이파크몰", 72, -97.1, 33, 270, 4, { ink: "#C8372E", glow: 2.6 }); m.box(56, -97.3, 22, 0.5, 14, 28, DARK); m.wall([45.6, -97.62], [66.4, -97.62], 14.5, 27.5, "led"); m.sign("아이파크몰", -73, -82, 33, 279, 3.6, { ink: "#C8372E", glow: 2.6 });
    for (const [a, b, w, d, t] of [[-120, 20, 60, 70, 6], [-20, 20, 70, 60, 9], [90, 26, 66, 58, 7]]) mass(m, rect(a - w / 2, b - d / 2, a + w / 2, b + d / 2), H - 1, H + t, S); plant(m, H - 1.1, [[-60, 40, 20, 14, 3], [40, -20, 16, 14, 3]]); plant(m, 37, [[80, -70, 22, 18, 3], [-74, -62, 20, 14, 3]]); }
  if (!m.lod) { for (let k = 0; k < 8; k++) m.pool(-100 + k * 29, k > 2 && k < 5 ? -108 : -100, 13, 0.8); m.rim(circle(...D, 22.4, 36), 37.5, "white", { power: 0.7 }); }
}

// ── 아모레퍼시픽 본사: 흰 살을 두른 네모 달항아리와 뚫린 세 정원 ──
export function amore(m) {
  put(m, -2242.8, 2494.6, -36.45, 96, 95); const T = rect(-47.5, -46.8, 47.5, 46.8), H = 110, G = "amoreGlass"; const legs = { 0: [[6, 89, -3, 8.4, 6, "iparkHall"]], 1: [[6, 88, -3, 8.4, 6, "iparkHall"]], 2: [[6, 89, -3, 8.4, 6, "iparkHall"]], 3: [[6, 88, -3, 8.4, 6, "iparkHall"]] };
  const garden = { 0: [[30, 66, 23, 42, 17, G]], 1: [[34, 68, 59, 76, 17, G]], 2: [[24, 62, 23, 42, 17, G], [30, 64, 82, 99, 15, G]], 3: [[26, 60, 42, 60, 17, G]] }, holes = Object.fromEntries([0, 1, 2, 3].map((i) => [i, [...legs[i], ...garden[i]]])); mass(m, T, -3, H, "amoreFin", { holes, inside: "amoreWhite", floor: "deckRoof", roof: null }); const r = rect(-18, -18, 18, 18); m.cap(T, H - 1.2, "roof", { holes: [[...r].reverse()] }); m.solid(T, H); if (m.lod < 2) { T.forEach((p, i) => m.wall(T[(i + 1) % 4], p, H - 1.2, H, "amoreWhite", { blank: true })); m.ring([...r].reverse(), 60, H - 1.2, G); m.cap(r, 60, "deckRoof"); } else m.cap(r, H - 3, G);
  if (m.lod < 2) { for (const [i, list] of Object.entries(garden)) for (const [s, t, h] of list) { const a = T[i], b = T[(+i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]]; for (let k = 0; k < 4; k++) { const u = s + 5 + ((t - s - 10) * k) / 3, x = a[0] + d[0] * u + n[0] * 5, y = a[1] + d[1] * u + n[1] * 5; m.rod([x, y, h], [x, y, h + 3.4], 0.16, paint("#6B5444"), { sides: 5 }); m.lathe(x, y, [[0.2, h + 2.6], [2.1, h + 4.4], [1.7, h + 6.2], [0, h + 7.4]], paint(k % 2 ? "#5E7E46" : "#6D8C4E", 0.06), { n: 7, smooth: true }); } if (!m.lod) m.pool((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 5, 0.2); }
    T.forEach((a, i) => { const b = T[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]]; for (let k = 0; k < 9; k++) { const u = 10 + ((l - 20) * k) / 8, x = a[0] + d[0] * u + n[0] * 1.3, y = a[1] + d[1] * u + n[1] * 1.3; m.column(x, y, 0.7, -2, 8.4, "amoreWhite"); } }); } if (!m.lod) for (const s of [1, -1]) for (const k of [-28, 0, 28]) { m.pool(s * 51, k, 10, 0.8); m.pool(k, s * 51, 10, 0.8); }
}
