// 덕수궁: 대한문과 중화전, 함녕전과 석어당, 정관헌, 석조전과 서관, 돈덕전, 그리고 돌담길
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside11";
import { mix } from "./tour-site-kit.js?v=20261226inside11";
import { court, fence, GRANITE, hall, house, put, SOOT, wing } from "./tour-site-hanok.js?v=20261226inside11";
import { cornice, crown, hip, pediment, pillar, row, stairs, STONE } from "./tour-site-stone.js?v=20261226inside11";
import { MADE, paint } from "./tour-world.js?v=20261226inside11";

const AX = -12.8, TEAL = paint("#3E7F74", 0.1), GOLD = paint("#B08A36", 0.12), BASIN = paint("#4C93B5"), LEAD = paint("#4A5257", MADE.metal);
const land = (m) => m.frame(0, 0, 1, 0, 0, 0.5);

// ── 중화전과 중화문, 박석 깐 마당 ──
export function junghwajeon(m) {
  put(m, -1691.6, 6604.2, AX, 30, 22); const low = rect(-17.6, -17.8, 17.6, 13), high = rect(-15, -14.4, 15, 11), up = [1, 1.95];
  if (m.lod < 2) {
    m.ring(low, -1.5, up[0], "gidan"); m.cap(low, up[0], "paving"); m.ring(high, up[0], up[1], "gidan"); m.cap(high, up[1], "paving"); for (const [r, h] of [[low, up[0]], [high, up[1]]]) { m.solid(r, h); m.deck(r, h); }
    for (const [b, h] of [[-17.8, up[0]], [-14.4, up[1]]]) stairs(m, -3.6, 3.6, b, b - 1.4, h - (h > 1.5 ? 0.95 : 0), { cheek: 0.6 });
    if (!m.lod) { for (let k = 0; k < 3; k++) m.box(0, -14.4 - 0.23 - k * 0.46, 6.4, 0.46, up[0], up[1] - (k + 1) * 0.24, "gidan"); for (const s of [1, -1]) m.lathe(s * 12.6, -12.2, [[0.45, up[1]], [0.55, 2.4], [0.85, 2.9], [0.76, 3.5], [0.92, 3.65], [0.2, 3.7]], SOOT, { n: 12, smooth: true }); }
  }
  const at = m.base; m.base = at + up[1];
  hall(m, { w: 22.4, d: 15.4, nx: 5, ny: 4, foot: 0.65, apron: 1, tall: 4.9, bracket: 1.6, eave: 3.9, rise: 6.4, G: 9.6, f: 0.4, lift: 1.3, white: true, beasts: 7, big: 1.35, r: 0.32, door: "danGold", title: "中 和 殿", titleWide: 4.2, ink: "#D9B65A", board: "#121212" }); m.base = at;
  court(m, -21, -62, 21, -17.8, "paving"); court(m, -3.3, -62, 3.3, -19.4, "gidan", { lift: 0.17 }); if (!m.lod) for (const s of [1, -1]) for (let k = 0; k < 12; k++) { const p = [s * 5.4, -22 - k * 2.9], h = m.foot(...p); m.box(...p, 0.4, 0.24, h, h + 0.8, GRANITE); }
  house(m, -1706.7, 6536.9, AX, 21.4, 14.3, { nx: 3, ny: 2, foot: 1, tall: 4.2, bracket: 1.15, eave: 3, rise: 4.4, lift: 0.9, white: true, beasts: 5, open: true, steps: [0, 2], title: "中 和 門", titleWide: 3.2, ink: "#D9B65A", board: "#121212" });
}

// ── 준명당과 즉조당, 석어당 ──
export function seogeodang(m) {
  house(m, -1703.2, 6660.4, -13, 21, 11, { nx: 6, ny: 3, foot: 1, tall: 3.4, bracket: 0.35, eave: 1.7, rise: 3.6, white: true, beasts: 3, title: "浚 眀 堂", titleWide: 2.2 }); house(m, -1680.6, 6655.2, -13, 21.6, 11.4, { nx: 7, ny: 3, foot: 1, tall: 3.4, bracket: 0.35, eave: 1.7, rise: 3.6, white: true, beasts: 3, title: "卽 阼 堂", titleWide: 2.2 });
  house(m, -1664.7, 6638.2, AX, 25, 12.4, { plain: true, nx: 8, ny: 3, foot: 0.9, tall: 3.2, bracket: 0.05, eave: 1.8, rise: 3.4, lift: 0.6, white: true, beasts: 3, door: "hanokSash", upper: { w: 16.4, d: 5.2, tall: 1.7, nx: 6, ny: 2, bracket: 0.05, eave: 1.8, door: "hanokSash" }, title: "昔 御 堂", titleWide: 1.9 });
  house(m, -1759.9, 6526.7, -10.8, 15.9, 10.9, { nx: 4, ny: 3, foot: 0.6, tall: 3 }); land(m); court(m, -1716, 6630, -1676, 6646, "courtSand");
}

// ── 함녕전과 덕홍전, 행각과 광명문 ──
export function hamnyeongjeon(m) {
  house(m, -1597.4, 6616.9, AX, 31.4, 15, { nx: 9, ny: 4, foot: 1, tall: 3.7, bracket: 0.45, eave: 2.1, rise: 4.7, white: true, beasts: 5, title: "咸 寧 殿", titleWide: 2.6 }); house(m, -1631.1, 6619.4, -14, 17.7, 14.8, { nx: 3, ny: 4, foot: 0.9, tall: 3.7, bracket: 0.7, eave: 2.1, rise: 4.4, white: true, beasts: 5, title: "德 弘 殿", titleWide: 2.4 });
  for (const [x, y, w, d, deg, side] of [[-1577.4, 6613.2, 69.4, 8.2, 76.6, 2], [-1615.7, 6591, 55.3, 8.4, -13.4, 2], [-1649.6, 6606.5, 23.6, 6.6, 76, 0], [-1589.5, 6643.8, 26, 7, -13, 0]]) wing(m, x, y, w, d, deg, side, { tall: 3, foot: 0.6 });
  house(m, -1605.9, 6557.3, -13, 15.9, 10.3, { nx: 3, ny: 2, foot: 0.8, tall: 3.7, bracket: 1, eave: 2.3, rise: 3.4, lift: 0.7, white: true, beasts: 5, open: true, steps: [0, 2], title: "光 明 門", titleWide: 2.8 });
  put(m, -1613, 6606, AX, 60, 20); court(m, -29, -8, 29, 6, "courtSand");
}

// ── 정관헌: 서양식 회랑을 두른 정자 ──
export function jeonggwanheon(m) {
  put(m, -1620.3, 6675.5, -3.3, 20, 14); const W = 19, D = 13.4, base = rect(-W / 2, -D / 2, W / 2, D / 2); m.ring(base, -2, 1.1, "gidan"); m.cap(base, 1.1, "paving"); m.solid(base, 1.1); m.deck(base, 1.1); stairs(m, -1.6, 1.6, -D / 2, -D / 2 - 1.6, 1.1, { cheek: 0.5 });
  m.ring(rect(-5.6, -1.4, 5.6, D / 2 - 1.6), 1.1, 5.1, "deonBrick"); m.solid(rect(-5.6, -1.4, 5.6, D / 2 - 1.6), 6);
  if (m.lod < 2) { for (const [p, q, n] of [[[-7, -3.8], [7, -3.8], 6]]) row(m, p, q, n, 0.3, 1.1, 5, STONE);
    const edge = rect(-W / 2 + 0.35, -D / 2 + 0.35, W / 2 - 0.35, D / 2 - 0.35), n = [7, 5, 7, 5]; edge.forEach((p, i) => { const q = edge[(i + 1) % 4]; m.wall(p, q, 4.25, 4.95, "danBeam", { blank: true }); if (m.lod) return; for (let k = 0; k < n[i]; k++) { const [a, b] = mix(p, q, k / n[i]); m.box(a, b, 0.17, 0.17, 1.1, 4.3, TEAL); m.box(a, b, 0.6, 0.6, 4.05, 4.3, TEAL); if (i || k !== 3) { const [c, d] = mix(p, q, (k + 1) / n[i]); m.wall([a, b], [c, d], 1.25, 2.05, GOLD); m.wall([c, d], [a, b], 1.25, 2.05, GOLD); } } }); }
  hip(m, -W / 2, -D / 2, W / 2, D / 2, 4.95, 2.8, "giwaGreen", { eave: 0.9 });
}

// ── 대한문 ──
export function daehanmun(m) {
  put(m, -1542.7, 6516.3, 78.8, 18, 11); hall(m, { w: 12.6, d: 5.8, nx: 3, ny: 2, foot: 0.7, apron: 1.2, tall: 4.6, bracket: 1.3, eave: 3, roof: "ujin", rise: 4, G: 6.4, lift: 0.95, white: true, beasts: 6, big: 1, open: true, steps: [0, 2], title: "大 漢 門", titleWide: 4.4, ink: "#17171A", board: "#E9E4D6" }); m.wall([-6.3, 0.5], [6.3, 0.5], 0.7, 4.6, "gatePanel"); m.wall([6.3, 0.5], [-6.3, 0.5], 0.7, 4.6, "gatePanel");
  land(m); const o = { high: 3.7, thick: 1 };
  fence(m, [[-1540.6, 6526.6], [-1534, 6545], [-1524, 6572], [-1521, 6600]], o); fence(m, [[-1544.8, 6506.6], [-1594, 6508.8], [-1600, 6509]], o);
}
// 돌담길을 따라 두른 궁장
export function eastWall(m) { land(m); fence(m, [[-1521, 6600], [-1521, 6683], [-1560, 6683.4], [-1600, 6683]], { high: 3.7, thick: 1 }); }
export function southWall(m) { land(m); fence(m, [[-1600, 6509], [-1624.8, 6508.3], [-1715.3, 6495.6], [-1761.8, 6492], [-1771.6, 6495.6], [-1787.9, 6522.4], [-1793, 6536.6]], { high: 3.7, thick: 1 }); }
export function northWall(m) { land(m); fence(m, [[-1600, 6683], [-1605, 6683], [-1633, 6688], [-1662, 6694.5], [-1700.5, 6709.5], [-1714, 6727.6], [-1744.7, 6728.8], [-1755.5, 6756.4], [-1764.5, 6773], [-1777.8, 6785.4], [-1823, 6785.5], [-1829, 6781], [-1811.3, 6702], [-1809, 6684]], { high: 3.7, thick: 1 }); }

// ── 석조전: 기둥이 늘어선 황제의 서양식 궁전 ──
export function seokjojeon(m) {
  put(m, -1747.6, 6667.5, 0.4, 48, 26); const W = 24.4, F = -10.4, B = 13, L = 3.9, T = 13.4;
  const pod = rect(-W, F, W, B), core = rect(-W + 3.6, F + 3.6, W - 3.6, B); m.ring(pod, -2, L, "empireBase"); m.cap(pod, L, "paving"); m.ring(core, L, T, "empireHall"); m.solid(pod, 16);
  row(m, [-W + 0.7, F + 0.7], [-11.4, F + 0.7], 5, 0.5, L, T); row(m, [11.4, F + 0.7], [W - 0.7, F + 0.7], 5, 0.5, L, T); for (const s of [1, -1]) row(m, [s * (W - 0.7), F + 4.6], [s * (W - 0.7), B - 0.7], 6, 0.5, L, T);
  if (m.lod < 2) for (const h of [L, 8.6]) { const e = rect(-W + 0.35, F + 0.35, W - 0.35, B); for (const i of [0, 1, 3]) { const p = e[i], q = e[(i + 1) % 4], tall = 0.95; if (h > L) { m.wall(p, q, h - 0.45, h, "empireStone"); m.wall(q, p, h - 0.45, h, "empireStone"); } m.wall(p, q, h, h + tall, "empireRail"); m.wall(q, p, h, h + tall, "empireRail"); } if (h > L) { m.cap(rect(-W, F, W, F + 3.6), h - 0.45, STONE, { down: true, dim: 0.3 }); m.cap(rect(-W, F, W, F + 3.6), h, "paving"); for (const s of [1, -1]) { const r = s > 0 ? rect(W - 3.6, F, W, B) : rect(-W, F, -W + 3.6, B); m.cap(r, h - 0.45, STONE, { down: true, dim: 0.3 }); m.cap(r, h, "paving"); } } }
  if (m.lod < 2) m.cap(pod, T, STONE, { down: true, dim: 0.3 });
  cornice(m, pod, T, 2, "empireStone", 0.8); m.cap(pod, T + 2, "roof"); crown(m, pod, T + 2, { urns: 4.6 });
  // 앞으로 나온 여섯 기둥과 삼각 박공
  const P = F - 3.4, por = rect(-10.4, P, 10.4, F); m.prism(por, -2, L, "empireBase", "paving"); row(m, [-9.6, P + 0.8], [9.6, P + 0.8], 6, 0.6, L, T); for (const s of [1, -1]) if (m.lod < 2) pillar(m, s * 9.6, F + 0.7, 0.55, L, T);
  if (m.lod < 2) m.cap(por, T, STONE, { down: true, dim: 0.3 }); cornice(m, por, T, 2, "empireStone", 0.8); m.cap(por, T + 2, "roof"); pediment(m, -10.8, 10.8, P + 0.1, T + 2, 4, 9, "empireStone", {});
  stairs(m, -8.4, 8.4, P, P - 6.6, L, { cheek: 1.1 });
  if (!m.lod) { for (let i = 0; i < 7; i++) m.pool(-19.5 + i * 6.5, F - 6, 7, 0.5); m.wash([-W + 3.6, F + 3.5], [W - 3.6, F + 3.5], L, T, "warm", { power: 0.55 }); }
  for (const [a, b, w, d, h] of [[-9, 4, 6, 5, 2.2], [0, 6, 5, 9, 2.4], [12, 3, 8, 4, 1.8]]) if (m.lod < 2) m.box(a, b, w, d, T + 1.8, T + 2 + h, "deonRoof");
  // 앞뜰의 분수대
  put(m, -1741, 6610, 0.4, 10, 14); if (m.lod < 2) { const edge = [...arc(0, 0, 8, 20, 160, 10, 9.6), ...arc(0, 0, 8, 200, 340, 10, 9.6)], [inner, outer] = [0.93, 1].map((k) => edge.map(([a, b]) => [a * k, b * k])); m.ring(outer, -1, 0.5, GRANITE); m.ring([...inner].reverse(), -0.2, 0.5, GRANITE); m.cap(outer, 0.5, GRANITE, { holes: [[...inner].reverse()] }); m.cap(inner, 0.28, BASIN); if (!m.lod) { m.lathe(0, 0, [[1.3, 0], [1.2, 1.4], [0.5, 1.6], [0.35, 2.7], [1.9, 3.1], [2, 3.3], [0.2, 3.2]], LEAD, { n: 16, smooth: true }); for (const [a, b] of [[4.6, 0], [-4.6, 0], [0, 5.6], [0, -5.6]]) m.lathe(a, b, [[0.55, 0], [0.45, 0.9], [0.25, 1.3], [0.35, 1.7], [0, 1.9]], LEAD, { n: 8, smooth: true }); } }
  land(m); court(m, -1757, 6644, -1737, 6652, "paving"); if (!m.lod) for (let i = 0; i < 9; i++) for (const y of [6650.5]) { const x = -1771 + i * 5.9; if (Math.abs(x + 1747.5) > 9) m.box(x, y, 4.6, 1.8, m.foot(x, y) - 0.5, m.foot(x, y) + 1.2, "pine"); }
}
// ── 석조전 서관(국립현대미술관) ──
export function seogwan(m) {
  put(m, -1790.2, 6611.2, 90.4, 80, 14); const W = 41, D = 7.6, L = 3.2, T = 11.6, body = rect(-W, -D, W, D); m.ring(body, -2, L, "empireBase"); m.ring(body, L, T, "empireHall"); m.solid(body, 14); cornice(m, body, T, 1.6, "empireStone", 0.6); m.cap(body, T + 1.5, "roof"); crown(m, body, T + 1.6, { skin: "empireStone", tall: 0.8 });
  const P = -D - 4.6, por = rect(-8.6, P, 8.6, -D); m.prism(por, -2, L, "empireBase", "paving"); row(m, [-7.8, P + 0.8], [7.8, P + 0.8], 6, 0.55, L, T); if (m.lod < 2) m.cap(por, T, STONE, { down: true, dim: 0.3 }); cornice(m, por, T, 1.6, "empireStone", 0.7); m.cap(por, T + 1.6, "roof"); pediment(m, -9, 9, P + 0.1, T + 1.6, 3.2, 6, "empireStone"); stairs(m, -7, 7, P, P - 5.4, L, { cheek: 1 });
  if (m.lod < 2) for (const s of [1, -1]) for (const b of [-3, 3]) hip(m, s > 0 ? 9 : -38, b - 2.2, s > 0 ? 38 : -9, b + 2.2, T + 1.7, 1.3, "deonRoof", { eave: 0.1 }); if (!m.lod) m.sign("국립현대미술관 덕수궁", 0, P, T + 0.35, 270, 0.7, { ink: "#3A3530", glow: 0.2, out: 0.75 });
}

// ── 돈덕전 ──
export function dondeokjeon(m) {
  put(m, -1797.1, 6752, 2, 36, 28); const H = 10.4, body = rect(-16, -9, 16, 12); m.ring(body, -2, 0.9, "empireStone"); m.ring(body, 0.9, H, "deonBrick"); m.solid(body, 14); cornice(m, body, H, 0.8, "empireStone", 0.5); hip(m, -16, -9, 16, 12, H + 0.8, 5.2, "deonRoof", { eave: 0.7 });
  for (const [a, b, r] of [[-16, -9, 3.1], [16, -9, 3.1]]) { m.lathe(a, b, [[r, -2], [r, 0.9]], "empireStone", { n: m.lod ? 8 : 16 }); m.lathe(a, b, [[r, 0.9], [r, H + 1.4]], "deonBrick", { n: m.lod ? 8 : 16 }); m.lathe(a, b, [[r + 0.5, H + 1.3], [r * 0.6, H + 4.4], [0, H + 7.4]], "deonRoof", { n: m.lod ? 8 : 16 }); m.solid(circle(a, b, r, 8), 12); }
  const P = -13.4, por = rect(-6.4, P, 6.4, -9); if (m.lod < 2) { row(m, [-5.6, P + 0.6], [5.6, P + 0.6], 4, 0.42, 0.5, 5, paint("#9A5140", MADE.brick)); m.box(0, (P - 9) / 2, 12.8, -9 - P, -1, 0.5, "gidan"); m.prism(por, 5, 5.6, "empireStone", "paving", { under: "empireStone" }); m.ring(por, 5.6, 6.6, "empireRail"); if (!m.lod) for (const a of [-10, -3.4, 3.4, 10]) { m.box(a, -9.6, 1.9, 2.4, H + 1.2, H + 3.2, "empireStone"); hip(m, a - 0.95, -10.8, a + 0.95, -8.4, H + 3.2, 0.9, "deonRoof", { eave: 0.2 }); } } else m.prism(por, -1, 6, "deonBrick");
  land(m); court(m, -1812, 6706, -1782, 6736, "courtSand");
}
