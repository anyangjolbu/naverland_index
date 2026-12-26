// 동대문디자인플라자(DDP): 은빛 판을 이어 붙인 물결 같은 건물. 가장자리의 고리를 따라 배부른 벽을 말아 올리고, 지붕은 세 개의 기운 판으로 잇는다
import { area, circle } from "./tour-mason.js?v=20261227bangbae2";
import { sheet } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const EDGE = [[-95.3, -47.7], [-94.2, -62.7], [-89.8, -71.1], [-80.1, -83.2], [-60.6, -99.4], [-51.9, -103.5], [-38.1, -106.2], [-17.8, -104.4], [-2.9, -100.4], [68.9, -75.8], [84.5, -68], [88.7, -63.8], [90.1, -59], [89, -54.5], [84.3, -47.4], [80.2, -44.8], [-25.9, -44.8], [-28.6, -43], [-27, -40], [27.4, -17.3], [34.6, -12.1], [41.2, -4.8], [50, 12], [54.4, 30.2], [61.9, 112.8], [54.3, 151.7], [50, 159.6], [41.4, 162.5], [32.7, 159.1], [21.9, 146], [15.2, 135.3], [-15.6, 52.2], [-14.8, 43.4], [-3.5, 31.5], [-3.4, 29], [-26.4, 24.7], [-35.1, 21.8], [-43.3, 18], [-51.5, 12.2], [-58.8, 5.8], [-84, -23.8], [-92.6, -37.9]];
const flat = ([p, q, r]) => { const [a, b, c] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [d, e, f] = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], n = [b * f - c * e, c * d - a * f, a * e - b * d]; return (x, y) => p[2] - (n[0] * (x - p[0]) + n[1] * (y - p[1])) / n[2]; };
const P = [-14, 38, 21.5], Q = [56, 22, 21.5], M = [-27, -44, 25], N = [-45, -110, 28], north = flat([P, Q, [48, 158, 5]]), mid = flat([P, Q, N]), east = flat([[M[0], M[1], mid(M[0], M[1])], [N[0], N[1], mid(N[0], N[1])], [88, -58, 5.5]]);
const side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), high = (x, y) => (side(P, Q, x, y) > 0 ? north(x, y) : x > -46 && side(M, N, x, y) > 0 && y < -38 ? Math.min(east(x, y), mid(x, y)) : mid(x, y));

// 고리를 고르게 다시 찍고 모난 데를 문지른다
function smooth(ring, step) {
  let pts = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / step)); for (let k = 0; k < n; k++) pts.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  for (let t = 0; t < Math.round(16 / step); t++) pts = pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return [(a[0] + b[0] + p[0] * 2) / 4, (a[1] + b[1] + p[1] * 2) / 4]; });
  return pts;
}
export function ddp(m) {
  put(m, 1379.9, 6714.1, 5.25, 40, 40); const step = m.lod > 1 ? 16 : m.lod ? 8 : 4, ring = smooth(EDGE, step), n = ring.length, near = (i) => ring[(i + n) % n];
  const path = ring.map((p, i) => { const a = near(i - 1), b = near(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0], p[1], (b[1] - a[1]) / l, (a[0] - b[0]) / l]; }), at = ([a, b, x, y], d) => [a - x * d, b - y * d];
  // 안으로 들어간 끝을 먼저 찾아 매끈하게 다듬고, 그 높이에 맞추어 벽을 만다
  let lip = path.map((p) => at(p, 12)); for (let t = 0; t < 3; t++) lip = lip.map((p, i) => { const a = lip[(i + n - 1) % n], b = lip[(i + 1) % n]; return [(a[0] + b[0] + p[0] * 2) / 4, (a[1] + b[1] + p[1] * 2) / 4]; });
  const tall = lip.map(([a, b]) => Math.max(3.4, high(a, b))), over = ([a, b]) => { const w = (x, y, r, k) => Math.max(0, 1 - Math.hypot(a - x, b - y) / r) * k; return 2.2 + w(-92, -50, 60, 5.5) + w(-20, 30, 34, 4) + w(40, 0, 40, 3.5) + w(-30, -44, 30, 3); };
  const cut = m.lod > 1 ? [0, 0.42, 0.8, 1] : m.lod ? [0, 0.2, 0.45, 0.7, 0.9, 1] : [0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.77, 0.88, 0.96, 1], rows = cut.map((t) => { const line = path.map((p, i) => { const h = tall[i], foot = over(p) * Math.min(1, h / 14), pull = t < 0.45 ? foot * Math.pow(1 - t / 0.45, 1.6) : 0, k = t < 0.5 ? 0 : (t - 0.5) / 0.5, s = 1 - Math.sqrt(Math.max(0, 1 - k * k)), [x, y] = at(p, pull), l = lip[i]; return [x + (l[0] - p[0]) * s, y + (l[1] - p[1]) * s, t < 0.5 ? h * 0.52 * (t / 0.5) - (t ? 0 : 1.5) : h * (0.52 + 0.48 * Math.sin((k * Math.PI) / 2))]; }); return [...line, line[0]]; });
  sheet(m, rows, "ddp", { closed: true });
  // 지붕: 물매가 다른 세 조각
  const roof = lip.map(([a, b], i) => [a, b, tall[i]]), part = (keep, cutA, cutB) => { const out = []; roof.forEach((p, i) => { const q = roof[(i + 1) % n], s = side(cutA, cutB, p[0], p[1]) * keep, t = side(cutA, cutB, q[0], q[1]) * keep; if (s >= 0) out.push(p); if (s * t < 0) { const k = s / (s - t), x = p[0] + (q[0] - p[0]) * k, y = p[1] + (q[1] - p[1]) * k; out.push([x, y, p[2] + (q[2] - p[2]) * k]); } }); return out; };
  const top = part(1, P, Q), rest = part(-1, P, Q); m.plate(top, "ddpRoof"); m.plate(rest, "ddpRoof");
  // 지붕의 잔디밭: 사진에서 본 세 밭
  const field = (pts, up = 0.5) => { const r = smooth(pts, m.lod ? 14 : 7).map(([a, b]) => [a, b]), g = area(r) > 0 ? r : [...r].reverse(); m.plate(g.map(([a, b]) => [a, b, high(a, b) + up]), "ddpGrass"); };
  field([[33, 145], [44, 146], [50, 128], [47, 104], [27, 87], [6, 62], [2, 66], [20, 116]]); field([[49, 98], [44, 38], [32, 32], [10, 40], [3, 52], [25, 78]]); field([[-28, 14], [-8, 22], [24, 20], [31, 8], [20, -6], [-44, -30], [-54, -22], [-48, -4]]);
  m.solid(ring, 20); if (m.lod) return;
  // 바닥에서 올려 비추는 빛과 장미 등불의 자리
  for (let i = 0; i < n; i += 7) { const [a, b, x, y] = path[i]; m.pool(a + x * 4, b + y * 4, 11, 0.75); }
  m.sign("DDP", -95.4, -62, 6, 180, 3.4, { ink: "#FFFFFF", glow: 2.4 });
}

// ── 서울성곽 옆 이간수문 자리의 옛 야구장 조명탑 ──
export function mast(m) {
  put(m, 1462, 6838, 40, 10, 8); const W = paint("#E5E6E4", MADE.metal), L = paint("#FFF6DC", 1.2); for (const s of [-2.2, 2.2]) m.rod([s, 0, -1], [s * 0.7, 0, 36], 0.42, W, { thin: 0.26 }); for (let h = 4; h < 36; h += 4) m.rod([-2.1 + h * 0.018, 0, h], [2.1 - h * 0.018, 0, h], 0.14, W, { sides: 5 });
  for (let r = 0; r < 6; r++) { m.box(0, 0, 9, 0.5, 36.6 + r * 1.5, 36.9 + r * 1.5, W); if (!m.lod) for (let k = -4; k <= 4; k++) m.lathe(k, -0.5, [[0, 37 + r * 1.5], [0.42, 37 + r * 1.5], [0.42, 37.9 + r * 1.5], [0, 37.9 + r * 1.5]], L, { n: 8 }); } m.solid(circle(0, 0, 2.6, 8), 36);
}
