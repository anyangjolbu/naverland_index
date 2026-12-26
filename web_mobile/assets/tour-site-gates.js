// 한양의 성문: 숭례문과 흥인지문, 그리고 종각의 보신각
import { rect } from "./tour-mason.js?v=20261226inside11";
import { balustrade, bastion, court, flight, GRANITE, hall, parapet, put, rampart, RED } from "./tour-site-hanok.js?v=20261226inside11";

// ── 숭례문 ──
export function sungnyemun(m) {
  put(m, -1647.8, 5956.5, -42.6, 32, 16); const H = 7, w = 33.4, d = 16.6;
  bastion(m, w, d, H, [[0, 2.7, 2.7]], "oldStone", { trim: "gateStone", under: "gateStone" });
  parapet(m, rect(-w / 2, -d / 2, w / 2, d / 2), H, { closed: true, tall: 1.4 });
  const at = m.base; m.base = at + H;
  hall(m, { w: 25.4, d: 8.8, nx: 5, ny: 2, foot: 0.35, apron: 0.7, steps: [], tall: 2.9, bracket: 1.35, eave: 3.8, roof: "ujin", rise: 4.6, G: 11.6, lift: 1.05, white: true, beasts: 7, big: 1.1, door: "gatePanel", beam: 0.9, upper: { w: 23.2, d: 7, tall: 2.1, nx: 5, ny: 2, bracket: 1.3, eave: 4, door: "gatePanel" }, tablet: ["崇", "禮", "門"], hang: [0.5, -0.9, 0.82], board: "#17191A", ink: "#EDEBE2" });
  m.base = at; if (!m.lod) { m.pool(0, -11, 9, 0.7); }
  // 서쪽의 짧은 성벽과 동쪽으로 휘어 내려가는 긴 성벽
  rampart(m, [[-30.5, -9.2], [-24, -5.2], [-w / 2, -3.6]], [[-31, -4.4], [-24, 1.4], [-w / 2, 3.4]], (i) => [4.6, 5.8, H][i], { skin: "fortStone", crown: "fortBlock", tall: 1.1, both: false });
  const line = [[w / 2, -5.2], [20.6, -10.5], [27.5, -23.5], [36.5, -36.8], [41.5, -42]], high = (i) => [H, 6.2, 5.4, 4.4, 3.4][i];
  rampart(m, line, [[w / 2, -1], [23.5, -7.5], [30.6, -21.5], [39, -34.6], [43.6, -39.8]], high, { skin: "fortStone", crown: "fortBlock", tall: 1.1, both: false });
  if (m.lod < 2) for (let i = 1; i < 4; i++) { const p = [[w / 2, -1], [23.5, -7.5], [30.6, -21.5], [39, -34.6], [43.6, -39.8]], q = [[w / 2 + 3, 5], [29.6, -4], [36.6, -18], [44, -31.4], [47, -37]]; m.plate([[...p[i], high(i) - 0.1], [...p[i + 1], high(i + 1) - 0.1], [...q[i + 1], m.foot(...q[i + 1]) + 0.05], [...q[i], m.foot(...q[i]) + 0.05]], "lawn"); }
  flight(m, w / 2, w / 2 + 11, 1.2, 5.6, H, { skin: "gateStone" });
  court(m, -13, -46, 13, -8.4, "courtSand", { lift: 0.08 }); court(m, -4.6, -46, 4.6, -8.4, "paving", { lift: 0.13 }); court(m, -9, 8.4, 9, 15, "paving", { lift: 0.1 });
}

// ── 흥인지문과 옹성 ──
export function heunginjimun(m) {
  const T = ([x, y]) => [y - 2.6, -x - 9.5]; // 지도 윤곽의 자리(동쪽, 북쪽)를 문의 자리로
  put(m, 1373.4, 7194, 99.4, 28, 12); const H = 6.9, w = 28.4, d = 12.8;
  bastion(m, w, d, H, [[0, 2.55, 2.7]], "oldStone", { trim: "gateStone", under: "gateStone" });
  parapet(m, rect(-w / 2, -d / 2, w / 2, d / 2), H, { closed: true, tall: 1.4 });
  const at = m.base; m.base = at + H;
  hall(m, { w: 23, d: 6.8, nx: 5, ny: 2, foot: 0.3, apron: 0.6, steps: [], tall: 2.8, bracket: 1.3, eave: 3.4, roof: "ujin", rise: 4, G: 10, lift: 1, white: true, beasts: 7, big: 1.05, door: "gatePanel", beam: 0.9, upper: { w: 21.2, d: 5.6, tall: 2, nx: 5, ny: 2, bracket: 1.2, eave: 3.5, door: "gatePanel" }, tablet: ["興仁", "之門"], board: "#17191A", ink: "#EDEBE2" });
  m.base = at; if (!m.lod) { m.pool(0, 9.5, 9, 0.7); }
  flight(m, -w / 2, -w / 2 - 14, -d / 2, d / 2 - 4, H, { skin: "oldStone" }); flight(m, w / 2, w / 2 + 8, -d / 2 + 4, d / 2, H, { skin: "oldStone" });
  const outer = [[-3, -19.3], [5.2, -20.1], [11.7, -19.2], [16.8, -16.9], [22.9, -12.1], [25.4, -8.7], [26.8, -3], [27.7, 3.5], [26.3, 10.3], [22.1, 17.6], [19.5, 20.3], [12.9, 23.9]].map(T), inner = [[-3, -13.4], [5.9, -13.8], [9.4, -13.5], [12.4, -12.4], [16, -10.4], [18.2, -7.4], [20.6, -2.6], [21.5, 2.7], [20.9, 6.5], [18.4, 12.4], [16.2, 14.9], [11.8, 17.5]].map(T);
  rampart(m, outer, inner, 6, { skin: "oldStone", crown: "fortBlock", tall: 1.3, ends: true });
  court(m, -12, -27, 13, -d / 2, "courtSand", { lift: 0.08 }); court(m, -4, d / 2, 4, 15, "paving", { lift: 0.1 });
}

// ── 보신각: 위층에 큰 종을 매단 누각 ──
export function bosingak(m) {
  put(m, -913, 7044, -38.2, 18, 14); const w = 16.6, d = 12.6, base = rect(-w / 2 - 2.6, -d / 2 - 2.6, w / 2 + 2.6, d / 2 + 2.6);
  m.ring(base, -2, 1.3, "gidan"); m.cap(base, 1.3, "paving"); m.solid(base, 1.3); m.deck(base, 1.3); balustrade(m, base, 1.3, { gaps: [[0, 8, 13.8], [2, 8, 13.8]] });
  for (const s of [1, -1]) if (!m.lod) for (let i = 1; i < 5; i++) { const b = s * (d / 2 + 2.6 + i * 0.36 - 0.18); m.box(0, b, 5.6, 0.36, -1, 1.3 - i * 0.27, GRANITE); }
  if (m.lod < 2) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if (!m.lod || (i % 5 === 0 && j % 4 === 0)) m.column(-w / 2 + 0.3 + ((w - 0.6) * i) / 5, -d / 2 + 0.3 + ((d - 0.6) * j) / 4, 0.3, 1.3, 5, RED, { n: 8 });
  const floor = rect(-w / 2 - 1.1, -d / 2 - 1.1, w / 2 + 1.1, d / 2 + 1.1); m.prism(floor, 4.9, 5.4, RED, "deckWood", { under: "danCoffer" });
  if (!m.lod) for (let i = 0; i < 4; i++) { const a = floor[i], b = floor[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.9); m.rod([...a, 6.35], [...b, 6.35], 0.07, RED, { sides: 5 }); m.wall(a, b, 5.4, 5.95, RED); m.wall(b, a, 5.4, 5.95, RED); for (let k = 0; k < n; k++) m.rod([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 5.4], [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 6.5], 0.06, RED, { sides: 4 }); }
  const at = m.base; m.base = at + 5.4;
  hall(m, { w, d, nx: 5, ny: 4, foot: 0, steps: [], tall: 3.4, bracket: 1.1, eave: 3, rise: 5, lift: 0.95, white: true, beasts: 5, big: 1, open: true, title: "普 信 閣", titleWide: 3.4, ink: "#D9B65A", board: "#121212" });
  if (m.lod < 2) m.lathe(0, 0, [[1.12, 0.5], [1.14, 1.4], [1.02, 2.4], [0.72, 2.95], [0, 3.1]], "bell", { n: 18, smooth: true });
  m.base = at;
  court(m, -17, -20, 17, -d / 2 - 2.6, "paving", { lift: 0.08 });
}
