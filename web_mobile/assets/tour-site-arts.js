// 서초동의 문화 건물: 예술의전당(오페라하우스, 음악당, 미술관, 서예박물관)과 국립국악원.
// 윤곽은 건축물대장의 도형이고, 처마와 기둥의 자리는 광장과 하늘에서 찍은 사진의 비율로 재었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const RAD = Math.PI / 180;
const long = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const polar = (a, b, r, deg) => [a + Math.cos(deg * RAD) * r, b + Math.sin(deg * RAD) * r];
const DARK = paint("#23282A", MADE.metal), COPPER = "copper", STONE = "artStone", LAMP = paint("#FFE2B0", 1.6);

// 네모난 등이 모인 광장의 등대
function lantern(m, a, b) {
  const h = m.foot(a, b);
  m.rod([a, b, h], [a, b, h + 8.4], 0.16, DARK, { thin: 0.1 });
  for (const [k, r] of [[0, 0.44], [1, 0.44]]) for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) m.box(a + p * r, b + q * r, 0.52, 0.52, h + 7.3 + k * 1.1, h + 7.95 + k * 1.1, LAMP);
  m.pool(a, b, 15, 0.9);
  m.posts.push([...m.at([a, b]), 0.2, m.base + h + 8]);
}

// 오페라하우스: 갓을 쓴 둥근 몸, 갓모자 밑의 기둥 회랑, 동쪽의 네모난 무대탑
export function opera(m) {
  m.frame(1744, -3003, 1, 0, 51.2, 0.44);
  const near = !m.lod, n = near ? 96 : 40, from = 28, to = 284; // 동쪽은 무대가 차지해 둥근 벽이 끊긴다
  const door = [170, 206]; // 광장을 보는 어귀
  const ring = (list, skin, more = {}) => m.lathe(0, 0, list, skin, { from, to, n, ...more });
  m.lathe(0, 0, [[50.4, -9], [50.4, 7.2]], STONE, { from, to: door[0], n: near ? 60 : 24 });
  m.lathe(0, 0, [[50.4, -9], [50.4, 7.2]], STONE, { from: door[1], to, n: near ? 36 : 12 });
  m.lathe(0, 0, [[50.4, -4], [50.4, 0]], STONE, { from: door[0], to: door[1], n: 12 });
  m.lathe(0, 0, [[44.6, 0], [44.6, 5.6]], "artDoor", { from: door[0], to: door[1], n: 12 });
  m.lathe(0, 0, [[50.4, 5.6], [50.4, 7.2]], STONE, { from: door[0], to: door[1], n: 12 });
  m.lathe(0, 0, [[44.6, 5.6], [50.4, 5.6]], "artSoffit", { from: door[0], to: door[1], n: 12, dim: 0.3 });
  for (const d of door) { const p = polar(0, 0, 44.6, d), q = polar(0, 0, 50.4, d); d === door[0] ? m.wall(q, p, 0, 5.6, STONE) : m.wall(p, q, 0, 5.6, STONE); }
  ring([[50.4, 7.2], [50, 7.5, STONE], [46.6, 10.2, "artSkirt"]], "artSkirt", { v: 0, m: 1 });
  ring([[46.6, 10.2], [46.6, 15.2]], STONE);
  ring([[46.6, 15.2], [41.8, 15.2]], "paving");
  ring([[41.8, 15.2], [41.8, 21.9]], "artHall", { m: 1 });
  // 갓: 살이 있는 처마 밑, 얇은 끝, 녹슨 구리 지붕
  m.lathe(0, 0, [[41.8, 21.9], [50.6, 20.7]], "artSoffit", { n, dim: 0.12 });
  m.lathe(0, 0, [[50.6, 20.7], [51.2, 20.9, "copperDark"], [51.2, 21.5, "copperDark"], [49.6, 22.9], [46.4, 24.5], [42.6, 25.6], [40.2, 25.9]], COPPER, { n, smooth: true });
  m.lathe(0, 0, [[40.2, 25.9], [40.2, 25.5, "artPale"], [33.6, 25.5, "artPale"], [33.6, 26.9], [32, 27.1], [31.4, 26.5]], COPPER, { n });
  m.cap(circle(0, 0, 31.6, near ? 48 : 24), 26.5, "artPale");
  m.lathe(1, -1, [[13.6, 26.5], [13.6, 28.3], [10.6, 28.6], [10.2, 29.4], [10, 31.4]], STONE, { n: near ? 40 : 20 });
  m.lathe(1, -1, [[10, 31.4], [8.3, 31.6], [7.9, 32], [6.7, 38.6], [6.3, 39.6], [5.2, 40.2], [0, 40.5]], COPPER, { n: near ? 40 : 20, smooth: true });

  if (near) {
    for (let d = from + 3; d < to; d += 6.4) m.column(...polar(0, 0, 45.3, d), 0.82, 15.2, 21.6, STONE);
    for (let d = door[0] + 5; d < door[1]; d += 8.6) m.column(...polar(0, 0, 49.2, d), 0.8, 0, 5.6, STONE);
    // 어귀 위로 둥글게 내민 발코니와 처마
    const [cx, cy] = polar(0, 0, 45, 188);
    m.lathe(cx, cy, [[12.5, 5.9], [12.5, 8.4], [0, 8.8, "artPale"]], STONE, { from: 108, to: 268, n: 28 });
    m.lathe(cx, cy, [[2, 5.92], [12.5, 5.92]], "artGlassCeil", { from: 108, to: 268, n: 28, dim: 0 });
    for (const d of [128, 158, 188, 218, 248]) m.column(...polar(cx, cy, 11.4, d), 0.62, 0, 5.92, STONE);
    const [ex, ey] = polar(0, 0, 41.6, 222);
    m.lathe(ex, ey, [[6, 10.4], [7.6, 11], [7.6, 15.2], [7.2, 15.2], [7.2, 15]], STONE, { from: 130, to: 314, n: 22 });
    for (let d = from; d < to; d += 8) { const p = polar(0, 0, 50.7, d), q = polar(0, 0, 50.7, d + 8); m.wash(q, p, 0.4, 7, "amber", { power: 0.55, step: 7 }); }
    for (let d = from + 6; d < to; d += 6.4) { const p = polar(0, 0, 41.95, d), q = polar(0, 0, 41.95, d + 6.4); m.wash(q, p, 21.8, 15.4, "gold", { power: 0.8 }); }
    for (let d = 0; d < 360; d += 24) { const p = polar(1, -1, 10.75, d), q = polar(1, -1, 10.75, d + 24); m.wash(q, p, 28.6, 32, "gold", { power: 1 }); const r = polar(1, -1, 7.9, d), s = polar(1, -1, 7.9, d + 24); m.wash(s, r, 31.9, 36.5, "gold", { power: 0.45 }); }
    m.rim(arc(0, 0, 45.6, from, to, 64), 15.35, "gold", { power: 0.7, size: 0.05 }, false);
    for (let d = 60; d < 280; d += 20) m.pool(...polar(0, 0, 56, d), 11, 0.7);
    m.sign("오페라하우스", ...polar(cx, cy, 12.5, 188), 6.5, 188, 1.5, { ink: "#4B4038", glow: 1.2, most: 9 });
  }

  // 무대: 비스듬히 솟은 북쪽 벽, 두 개의 네모 탑, 낮은 뒷무대
  const back = [[31.4, 72.9], [26, 62], [44, 28.4], [44, -23.2], [13, -46], [6.9, -67.7], [14.3, -65.3], [17.9, -75.2], [27.2, -72.1], [40, -65.8], [55.6, -53.3], [66.7, -39], [73.1, -25.5], [77.3, -7.1], [80, -5.9], [78.1, -0.9], [77.7, 3.9], [88.1, 8], [83.3, 20.7], [92.7, 24.3], [84.5, 45.9], [75.2, 42.4], [70.3, 55.4], [59.9, 51.4], [55, 60.2], [43.3, 66.5]];
  m.plinth(back, STONE, 12);
  m.block(back, 0, 14.6, STONE, "artPale", 0.8);
  m.block([[33, 34], [60, 46], [87, 15], [50, -1]].reverse(), 14, 33, STONE, "artPale", 1);
  m.block([[2, -39], [30, -30], [43, -62], [14, -72]].reverse(), 14, 33, STONE, "artPale", 1);
  m.block([[52, -3], [80, 2], [77, -30], [48, -26]].reverse(), 14, 21.5, STONE, "artPale", 1);
  for (const [p, q, low, high] of [[[31.4, 72.9], [26, 62], 12, 29], [[42, 67], [36, 55], 12, 24]]) { // 하늘로 비스듬히 오르는 벽
    const n = [(q[1] - p[1]) / long(p, q), (p[0] - q[0]) / long(p, q)], r = [p[0] - n[0] * 1.6, p[1] - n[1] * 1.6], s = [q[0] - n[0] * 1.6, q[1] - n[1] * 1.6];
    m.wall(p, q, 0, high, STONE, { highB: low, blank: true }); m.wall(s, r, 0, low, STONE, { highB: high, blank: true });
    m.wall(r, p, 0, high, STONE, { blank: true }); m.wall(q, s, 0, low, STONE, { blank: true });
    m.plate([[...q, low], [...s, low], [...r, high], [...p, high]], STONE);
  }
  const round = arc(0, 0, 50.4, from, to, 40);
  m.solid([...round, ...back.slice(6).filter((_, i) => i < 14)], 20);
}

// 음악당: 부채꼴 지붕이 낮게 깔리고 그 위로 연주홀이 비스듬히 솟는다
export function concert(m) {
  m.frame(1498.5, -3002.7, 0.9347, 0.3553, 51.3, 0.28);
  const near = !m.lod, W = 117.8, cx = 58.9, cy = 21.5, R = 98.7, a0 = 233.4, a1 = 306.6, n = near ? 40 : 16;
  const line = (r, side, back, k = n) => [...arc(cx, cy, r, a0 + side, a1 - side, k), [W - back * 0.5 + (r - R) * 0.8, 0.5 - back + (r > R ? (r - R) * 2 : 0)], [back * 0.5 - (r - R) * 0.8, 0.5 - back + (r > R ? (r - R) * 2 : 0)]];
  const skin = line(R - 4.5, 1.6, 0), eave = line(R + 4.6, -1.8, 0), top = line(R - 8, 4.5, 8);
  m.plinth(skin, STONE, 9);
  // 유리 로비와 끝의 돌벽
  m.ring(skin, 0, 10.4, "artHall", (i) => (i < n ? { m: 1, v: 0 } : { skin: STONE }));
  const wall = (s, e) => { const p = arc(cx, cy, R + 0.6, s, e, 10), q = arc(cx, cy, R - 0.2, s, e, 10).reverse(); m.bend(p, -3, 6.4, STONE); m.bend(q, -3, 6.4, STONE); m.cap([...p, ...q], 6.4, STONE); m.wall(q[10], p[0], -3, 6.4, STONE); m.wall(p[10], q[0], -3, 6.4, STONE); };
  wall(a0 + 0.6, a0 + 17); wall(a1 - 17, a1 - 0.6);
  // 처마: 밑은 살이 있고 끝은 얇고, 구리 지붕이 둥글게 오른다
  const loop = (lower, low, upper, high, skinOf, more = {}) => m.bend(lower, low, high, skinOf, { tops: upper, closed: true, ...more });
  const mid = line(R - 1, 1, 3.5), mid2 = line(R - 5, 3, 6.4);
  m.bend(skin, 10.4, 11.05, "artSoffit", { tops: eave, closed: true, dim: 0.1 });
  loop(eave, 11.05, eave, 11.55, "copperDark");
  loop(eave, 11.55, mid, 13.9, "copperSeam"); loop(mid, 13.9, mid2, 15.1, "copperSeam"); loop(mid2, 15.1, top, 15.5, "copperSeam");
  m.cap(top, 15.5, "artPale");
  // 연주홀: 뒤에서 앞으로 치솟는 부채꼴. 아랫단은 조금 더 넓다
  const hall = (r, half, back, wide) => [...arc(cx, cy + 3, r, 270 - half, 270 + half, near ? 18 : 8), [cx + wide, back], [cx - wide, back]];
  const low = hall(83, 25.6, -12, 17), high = hall(79, 24.4, -11, 13.5), slope = (b) => 34.5 + (b + 75) * -0.36;
  m.ring(low, 15, 20.4, STONE); m.cap(low, 20.4, "copperDark");
  high.forEach((p, i) => { const q = high[(i + 1) % high.length]; m.wall(p, q, 20, slope(p[1]), STONE, { highB: slope(q[1]) }); });
  { // 기운 지붕: 부챗살로 접은 어두운 금속판
    const k = near ? 18 : 8, front = high.slice(0, k + 1), end = Array.from({ length: k + 1 }, (_, i) => [cx - 13.5 + (27 * i) / k, -11]);
    for (let i = 0; i < k; i++) m.plate([[...front[i], slope(front[i][1]) - 0.5], [...front[i + 1], slope(front[i + 1][1]) - 0.5], [...end[i + 1], slope(-11) - 0.5], [...end[i], slope(-11) - 0.5]], "hallRoof");
    front.forEach((p, i) => { if (i < k) { const q = front[i + 1]; m.wall(q, p, slope(q[1]) - 0.6, slope(q[1]), STONE, { highB: slope(p[1]) }); } });
  }
  if (near) {
    for (let d = a0 + 3; d < a1 - 1; d += 4.7) m.column(...polar(cx, cy, R - 2.4, d), 0.72, 0, 10.75, STONE, { head: [1.7, 1.5] });
    const [fx, fy] = polar(cx, cy + 3, 83, 270); // 홀 앞면 가운데의 돌출창과 둥근 어깨
    m.box(fx, fy, 15, 4, 15.2, 21.4, "copperDark"); m.wall([fx - 7, fy - 2.05], [fx + 7, fy - 2.05], 15.8, 20.6, "artGlass"); m.vault([fx, fy - 3], [fx, fy + 3], 15, 21.4, 1.8, COPPER, { ends: "copperDark" });
    m.box(fx, polar(cx, cy + 3, 79, 270)[1], 3, 1.6, 22, 29, "copperDark"); m.wall([fx - 1.2, fy + 3.1], [fx + 1.2, fy + 3.1], 22.6, 28.4, DARK);
    for (const s of [-1, 1]) { const [px, py] = polar(cx, cy + 3, 83.1, 270 + s * 18), t = (270 + s * 18) * RAD, u = [-Math.sin(t) * 2, Math.cos(t) * 2]; m.wall([px - u[0], py - u[1]], [px + u[0], py + u[1]], 16.6, 19.4, DARK); }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { // 돌벽의 둥근 부조
      const deg = s < 0 ? a0 + 4 + k * 2.5 : a1 - 4 - k * 2.5, [px, py] = polar(cx, cy, R + 0.72, deg), t = deg * RAD, side = [-Math.sin(t), Math.cos(t)], at = (r, w, o) => [px + side[0] * Math.cos(w) * r + Math.cos(t) * o, py + side[1] * Math.cos(w) * r + Math.sin(t) * o, 4.1 + Math.sin(w) * r];
      for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2, v = ((i + 1) / 16) * Math.PI * 2; m.plate([at(0.98, w, 0), at(1.12, w, 0.1), at(1.12, v, 0.1), at(0.98, v, 0)].reverse(), STONE); m.plate([at(0, 0, 0.06), at(0.98, v, 0), at(0.98, w, 0)].reverse(), STONE); }
    }
    const canopy = arc(cx, cy, R + 2.6, 255, 285, 12), inner = arc(cx, cy, R - 4.4, 255, 285, 12); // 문 위의 낮은 유리 처마
    m.bend(canopy, 3.3, 3.55, "teal", {}); for (let i = 0; i < 12; i++) m.plate([[...canopy[i], 3.55], [...canopy[i + 1], 3.55], [...inner[i + 1], 3.7], [...inner[i], 3.7]], "teal", { both: true });
    for (let i = 0; i < n; i++) { const d = (k) => a0 + 1.6 + ((a1 - a0 - 3.2) * k) / n, p = polar(cx, cy, R - 4.4, d(i)), q = polar(cx, cy, R - 4.4, d(i + 1)); m.wash(p, q, 10.3, 3, "gold", { power: 0.9 }); }
    m.rim(arc(cx, cy, R + 4, a0, a1, 24), 11.0, "gold", { power: 0.8, size: 0.05, halo: 1.6 }, false);
    high.slice(0, 18).forEach((p, i) => { const to = Math.min(slope(p[1]), slope(high[i + 1][1])) - 0.1; m.wash(p, high[i + 1], 20.6, to, "#A24DF0", { power: 0.75 }); }); // 밤에는 홀이 보랏빛으로 물든다
    low.slice(0, 18).forEach((p, i) => m.wash(p, low[i + 1], 15.4, 20.3, "#B070F0", { power: 0.5 }));
    for (let d = a0 + 4; d < a1; d += 8) m.pool(...polar(cx, cy, R + 7, d), 12, 0.8);
    m.sign("음악당", ...polar(cx, cy, R + 0.6, a1 - 5), 5, a1 - 5, 0.95, { ink: "#4B4038", glow: 0.9 });
  }
  m.solid(line(R + 0.6, 0.6, 0, 16), 20);
}

// 톱니꼴로 물러나는 미술관. 짧은 이는 돌기둥, 긴 벽 사이는 검은 유리다
function gallery(m, ring, high, dark, cubes) {
  m.plinth(ring, STONE, 8);
  m.ring(ring, 0, high, STONE, (i, a, b) => { const l = long(a, b), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; return dark(n, l) ? { skin: "artGlass" } : {}; });
  m.cap(ring, high - 0.9, "artPale");
  if (!m.lod) ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, high - 0.9, high, STONE, { blank: true }));
  for (const [a, b, w, d, h, turn = 20.6] of cubes) m.box(a, b, w, d, high - 1, h, STONE, { turn, roof: "artPale" });
  m.solid(ring, high);
}

export function hangaram(m) { // 한가람미술관
  m.frame(0, 0, 1, 0, 38.8, 0.6);
  const ring = [[1795, -2856.7], [1726.7, -2882.4], [1730, -2890.9], [1724.7, -2892.9], [1726.5, -2897.6], [1731.8, -2895.6], [1733.6, -2900.1], [1741.6, -2897.1], [1744.9, -2905.6], [1753.3, -2902.5], [1756.5, -2910.9], [1781.8, -2901.4], [1791.4, -2926.5], [1799.8, -2923.3], [1803, -2931.6], [1811.4, -2928.6], [1814.4, -2936.7], [1832.2, -2930], [1806.6, -2861.9], [1802.4, -2863.6], [1800.7, -2859.3], [1796.5, -2861]];
  gallery(m, ring, 21.5, ([x, y], l) => l > 20 && y < 0, [[1735, -2888, 9, 9, 27], [1747, -2893, 8, 9, 25], [1760, -2899, 9, 8, 28.6], [1797, -2912, 9, 10, 27.4], [1806, -2921, 8, 8, 25], [1819, -2926, 11, 9, 24], [1775, -2875, 22, 14, 24.4]]);
  if (m.lod) return;
  m.sign("한가람미술관", 1769, -2905.9, 15.6, -110, 1.7, { ink: "#4B4038", glow: 1.2, most: 20 });
  posterOn(m, [1758, -2910.3], [1766, -2907.3], 15.5, 21, 0.17);
}

export function design(m) { // 한가람디자인미술관
  m.frame(0, 0, 1, 0, 43.2, 0.15);
  const ring = [[1677.1, -2901], [1617.4, -2923.7], [1619.2, -2928.2], [1615.3, -2929.7], [1616.6, -2933.8], [1612.4, -2935.5], [1616, -2944.8], [1619.9, -2943.3], [1621.6, -2947.6], [1625.6, -2946.1], [1627.4, -2950.3], [1631.4, -2948.8], [1633.3, -2952.8], [1637.2, -2951.3], [1638.9, -2955.5], [1643.1, -2953.9], [1644.8, -2958.1], [1648.9, -2956.6], [1650.6, -2960.6], [1654.6, -2959.1], [1656.5, -2963.2], [1660.5, -2961.7], [1662.2, -2965.7], [1671.7, -2962.1], [1665.1, -2945.2], [1673.6, -2942], [1670.5, -2933.7], [1679, -2930.3], [1675.7, -2922.3], [1684, -2918.9], [1682.3, -2914.5], [1687.6, -2912.4], [1685.8, -2907.7], [1680.4, -2909.4]];
  gallery(m, ring, 16.6, ([x, y], l) => l > 8 && l < 20 && x > 0.5, [[1667, -2953, 8, 14, 21.6], [1671, -2937, 8, 9, 23.4], [1679, -2921, 8, 10, 20.4], [1620, -2935, 6, 10, 19.4], [1645, -2920, 24, 12, 19]]);
  if (m.lod) return;
  m.sign("한가람디자인미술관", 1668.4, -2953.6, 11.6, -21, 1.4, { ink: "#4B4038", glow: 1.1, most: 15 });
}

function posterOn(m, p, q, low, high, seed) { // 벽에서 조금 띄운 걸개그림
  const l = long(p, q), n = [((q[1] - p[1]) / l) * 0.14, ((p[0] - q[0]) / l) * 0.14], old = m.seed;
  m.seed = seed;
  m.wall([p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], low, high, "poster");
  m.seed = old;
}

// 비타민스테이션: 큰길에서 보이는 흰 부챗살 아치와 긴 유리벽
export function vitamin(m) {
  m.frame(1687.2, -2912.5, 0.8, 0.6, 35.9, 0.8);
  const L = 49, near = !m.lod;
  m.plinth(rect(0, -14, L, 0), STONE, 6);
  m.prism(rect(0, -14, L, 0), 0, 5.6, "teal", "paving", { m: 2 });
  m.box(L / 2, 0.3, L + 1, 0.6, 5.6, 7.4, "tealBand");
  const c = [L / 2, -1.6], at = (r, k, o) => [c[0] + Math.cos(k) * r, c[1] + o, 7.4 + Math.sin(k) * r], WHITE = paint("#ECEBE6"), N = near ? 28 : 12;
  for (let i = 0; i < N; i++) {
    const s = (i / N) * Math.PI, t = ((i + 1) / N) * Math.PI;
    for (const [o, flip] of [[1.4, false], [-1.4, true]]) { const q = [at(9.4, s, o), at(12.4, s, o), at(12.4, t, o), at(9.4, t, o)]; m.plate(flip ? q : [...q].reverse(), WHITE); }
    m.plate([at(12.4, s, 1.4), at(12.4, s, -1.4), at(12.4, t, -1.4), at(12.4, t, 1.4)], WHITE); m.plate([at(9.4, s, -1.4), at(9.4, s, 1.4), at(9.4, t, 1.4), at(9.4, t, -1.4)], WHITE);
  }
  m.plate(Array.from({ length: 15 }, (_, i) => at(9.4, (i / 14) * Math.PI, 0)).reverse(), "teal", { both: true });
  if (near) {
    for (let k = 1; k < 8; k++) m.rod(at(2.4, (k / 8) * Math.PI, 0.1), at(9.4, (k / 8) * Math.PI, 0.1), 0.12, WHITE);
    m.sign("예술의전당", 11, 0.6, 5.85, 90, 1.5, { glow: 2.6 }); m.sign("Seoul Arts Center", 37, 0.6, 5.9, 90, 1.35, { glow: 2.6 });
    for (let a = 4; a < L; a += 10) m.pool(a, 5, 11, 0.8);
    for (let i = 0; i < 24; i++) m.line(at(9.3, (i / 24) * Math.PI, 1.45), at(9.3, ((i + 1) / 24) * Math.PI, 1.45), "white", { power: 0.8 });
  }
  m.solid(rect(0, -14, L, 0), 7);
}

// 서예박물관: 둥글게 나온 가운데 몸에 띠창을 두르고, 꼭대기에 돌고리를 얹었다
export function calligraphy(m) {
  m.frame(1593.4, -3087.2, 0.9336, 0.3583, 51.1, 0.92); // a는 서에서 동, b의 음수쪽이 산
  const near = !m.lod, H = 17;
  m.plinth(rect(-68, -38, 47, 0), STONE, 9);
  m.block(rect(-32, -36, -11, -1.5), 0, H, STONE, "artPale", 0.8);
  m.block(rect(11, -34, 24, -1.5), 0, H + 0.6, STONE, "artPale", 0.8);
  m.block(rect(24, -30, 46, -8), 0, 11, STONE, "artPale", 0.8);
  m.block(rect(-68, -36, -32, -5), 0, 12.6, STONE, "artPale", 0.8);
  const bulge = arc(0, -13, 17, 130, 50, near ? 22 : 10).reverse(); // 바깥(b+)으로 부른 벽
  for (const [low, high, skin] of [[0, 5.2, STONE], [5.2, 7.6, "artRibbon"], [7.6, 10.6, STONE], [10.6, 13.4, "artRibbon"], [13.4, 17.4, STONE]]) m.bend(bulge, low, high, skin, { m: 1, v: 0 });
  m.cap([...bulge, [-11, -20], [11, -20]], 17.4, "artPale");
  // 돌고리와 그 뒤로 뻗은 둥근 구리 지붕
  const at = (r, k, o) => [Math.cos(k) * r, -3.4 + o, 17.4 + Math.sin(k) * r], N = near ? 24 : 12;
  for (let i = 0; i < N; i++) {
    const s = (i / N) * Math.PI, t = ((i + 1) / N) * Math.PI;
    m.plate([at(5.6, t, 1.8), at(8.9, t, 1.8), at(8.9, s, 1.8), at(5.6, s, 1.8)], STONE); m.plate([at(5.6, s, -1.8), at(8.9, s, -1.8), at(8.9, t, -1.8), at(5.6, t, -1.8)], STONE);
    m.plate([at(8.9, s, 1.8), at(8.9, s, -1.8), at(8.9, t, -1.8), at(8.9, t, 1.8)].reverse(), STONE, { both: true }); m.plate([at(5.6, s, -1.8), at(5.6, s, 1.8), at(5.6, t, 1.8), at(5.6, t, -1.8)].reverse(), STONE, { both: true });
  }
  m.vault([0, -7], [0, -33], 16, 14.6, 7.4, COPPER, { ends: "copperDark" });
  if (!near) { m.solid(rect(-68, -36, 46, 2), 16); return; }
  // 유리로 된 뾰족한 창 셋과 청록 유리 처마
  for (const a of [-40, -48, -56]) { m.plate([[a, -5, 1], [a + 3.2, -1.6, 1], [a + 3.2, -3.4, 13.4], [a, -5, 13.4]].reverse(), "artGlass", { both: true }); m.plate([[a + 3.2, -1.6, 1], [a + 6.4, -5, 1], [a + 6.4, -5, 13.4], [a + 3.2, -3.4, 13.4]].reverse(), "artGlass", { both: true }); }
  m.prism(rect(-60, -1.4, 13, 4.6), 0, 4, "teal", "tealBand", { m: 1, v: 0 });
  m.box(-23.5, 4.9, 73, 0.9, 4, 5, "tealBand");
  m.sign("서예박물관", -4, 5.35, 4.12, 90, 0.95, { glow: 2.2 }); m.sign("Calligraphy Art Museum", 7, 5.35, 4.16, 90, 0.8, { glow: 2.2 });
  posterOn(m, [23, -1.5], [12, -1.5], 3, 16.4, 0.66);
  for (const [p, q] of [[[-11, -1.5], [-32, -1.5]], [[24, -1.5], [11, -1.5]]]) m.wash(p, q, 5.2, 16.5, "gold", { power: 0.55, step: 5 });
  for (let a = -56; a < 40; a += 14) m.pool(a, 9, 12, 0.7);
  m.solid(rect(-68, -36, 46, 4.6), 16);
}

// 국립예술단체 연습동
export function studios(m) {
  m.frame(0, 0, 1, 0, 68.1, 0.5);
  const ring = [[1600.8, -3148.3], [1611.7, -3180.9], [1648.6, -3166], [1658.9, -3202], [1665.9, -3197], [1667.1, -3200.1], [1690.8, -3191.8], [1679, -3118.3]];
  m.plinth(ring, STONE, 8);
  m.block(ring, 0, 13, "artRows", "artPale", 0.8, { lip: STONE });
  m.lathe(1658, -3142, [[11, 12.2], [11, 17.5], [9.6, 17.5], [9.6, 16.6], [0, 17]], STONE, { n: m.lod ? 16 : 32 });
  m.solid(ring, 13);
}

// 광장: 잔디, 음악분수, 네모난 등, 유리 카페
export function plaza(m) {
  m.frame(1660, -3012, 0.9336, 0.3583, 0, 0.1);
  if (m.lod) return;
  for (const [a, b] of [[-14, -14], [4, -6], [24, 10], [-32, 6], [-12, 22], [-56, -44], [-84, -58]]) lantern(m, a, b);
  // 분수: 물받이와 밤에 빛깔이 켜지는 물줄기
  const f = rect(-6, -46, 34, -38), h = Math.max(...f.map(([a, b]) => m.foot(a, b))) + 0.1, water = paint("#6E8B93", MADE.metal);
  m.prism(f, h - 2.5, h + 0.55, STONE, STONE);
  m.cap(rect(-5.4, -45.4, 33.4, -38.6), h + 0.58, water);
  for (let i = 0; i < 26; i++) { const a = -4 + i * 1.44, tall = 2.4 + 2.6 * Math.abs(Math.sin(i * 0.42)); m.rod([a, -42, h + 0.5], [a, -42, h + 0.5 + tall * 0.3], 0.05, paint("#E8F1F3"), { thin: 0.01, sides: 4 }); m.line([a, -42, h + 0.6], [a, -42, h + tall], ["#8E7BFF", "#5FC8FF", "#FF7BD0"][i % 3], { power: 0.7, size: 0.05, halo: 0.6 }); }
  // 유리 카페(모차르트502 자리)
  const c = [-12, 4], g = m.foot(...c);
  m.box(...c, 7, 24, g - 2, g + 0.2, STONE); m.box(...c, 6.6, 23.6, g + 0.2, g + 4.4, "teal", { roof: "teal", m: 1, v: 0 });
  m.solid(rect(c[0] - 3.5, c[1] - 12, c[0] + 3.5, c[1] + 12), g + 4.4); m.solid(f, h + 0.55);
}

// 국립국악원: 돌벽 위에 낮은 기와 지붕. 모서리가 살짝 들린다
function hanok(m, ring, high, lift = 4.2) {
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), out = ring.map(([a, b]) => { const l = long(c, [a, b]); return [c[0] + (a - c[0]) * (1 + 3 / l), c[1] + (b - c[1]) * (1 + 3 / l)]; }), top = ring.map(([a, b]) => [c[0] + (a - c[0]) * 0.42, c[1] + (b - c[1]) * 0.42]);
  m.plinth(ring, "gugak", 7);
  m.ring(ring, 0, high, "gugakWall", (i, a, b) => (long(a, b) > 12 ? {} : { blank: true }));
  m.bend(ring, high, high + 0.3, "eaveWood", { tops: out, closed: true, dim: 0.2 });
  m.bend(out, high + 0.3, high + 0.75, "eaveWood", { closed: true });
  m.bend(out, high + 0.75, high + lift, "giwa", { tops: top, closed: true });
  m.cap(top, high + lift, "giwa");
  m.solid(ring, high);
}
export function gugak(m) {
  m.frame(0, 0, 1, 0, 59.6, 0.33);
  const main = [[1245.2, -3185.2], [1261.6, -3228.5], [1329.2, -3203], [1312, -3143], [1303.1, -3134.7], [1270.5, -3147], [1245.5, -3160.1]];
  hanok(m, main, 13.6, 6);
  m.block([[1262, -3172], [1272, -3199], [1302, -3188], [1292, -3161]], 14, 25, "gugak", "artPale", 0.8);
  m.frame(0, 0, 1, 0, 52, 0.71); hanok(m, [[1357.3, -3139.4], [1393, -3126.2], [1379.5, -3090.4], [1343.7, -3104.2]], 11.5, 5);
  m.frame(0, 0, 1, 0, 62.8, 0.24); hanok(m, [[1360.2, -3235.1], [1395.2, -3221.6], [1382, -3186.4], [1346.7, -3199.7]], 9, 4.6);
  if (m.lod) return;
  m.frame(0, 0, 1, 0, 59.6, 0.33);
  // 예악당 문 앞의 차양: 지도에 4m 높이로 있는 얇은 지붕
  const eave = [[1277.8, -3141.5], [1294.2, -3135.4], [1295.5, -3137.9], [1279.1, -3144]], g = Math.max(...eave.map((p) => m.foot(...p)));
  m.prism(eave, g + 3.6, g + 4.05, "eaveWood", "giwa", { under: "eaveWood" });
  for (const t of [0.04, 0.32, 0.68, 0.96]) { const a = 1278 + 16.2 * t, b = -3141.7 + 6.1 * t; m.rod([a, b, m.foot(a, b) - 0.3], [a, b, g + 3.6], 0.17, paint("#5A3A28"), { sides: 8 }); m.solid(rect(a - 0.2, b - 0.2, a + 0.2, b + 0.2), g + 3.6); }
  m.sign("국립국악원 예악당", 1286.8, -3140.6, 10.2, 69, 1.6, { ink: "#3A3128", glow: 1.4 });
}
