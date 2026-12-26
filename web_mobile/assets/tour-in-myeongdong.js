// 명동성당의 안: 종탑 밑의 현관을 지나 여덟 칸의 신랑과 양옆 측랑, 익랑, 둥근 제단까지.
// 잿빛 벽돌의 묶음 기둥과 뾰족 아치, 갈비뼈가 드러난 크림색 천장, 제단 뒤의 높은 색유리창과 열두 사도 그림, 짙은 나무 의자는 공개된 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261226inside11";

// 문은 겉모습(tour-site-namsan.js의 myeongdong)의 종탑 앞면 [a 41.4, b 0]. 안의 y는 41.4 - a
export const SITE = {
  name: "명동성당", short: "명동성당", at: [-610.74, 6352.62], n: [-0.5008, 0.8656], h: 26.82, wide: 3.4, tall: 4.4,
  sure: "길이 69m 너비 28m의 십자꼴에 신랑과 두 측랑, 벽돌 묶음 기둥과 갈비 천장, 제단의 색유리창과 사도 그림, 나무 의자는 안내판과 공개된 사진을 따랐다. 칸은 겉모습의 창에 맞춘 여덟이고 천장 높이, 색유리의 무늬, 의자의 수, 뒤쪽 성가대석과 오르간은 어림",
};

const W = 5, A0 = 5.9, A1 = 10.9, TX = 15.2, BAY = 5.1, Y0 = 9.15, Y1 = 49.95, C0 = 50.2, C1 = 61.2, SP = 10.4, SA = 5.2; // 신랑 반폭, 측랑, 익랑 끝, 한 칸, 칸의 처음과 끝, 익랑의 앞뒤, 신랑과 측랑의 홍예 시작 높이
const APSE = [[W, C1], [4.05, 67.3], [1.6, 70.8], [-1.6, 70.8], [-4.05, 67.3], [-W, C1]];

const grey = skin("#8D8E88", "brick", { gloss: 0.1 }), rib = skin("#8A8B86", "stone"), lime = skin("#EAE3D3"), floorS = skin("#D8CFBE", "tile", { gloss: 0.5, size: 0.6 }), pew = skin("#5B2F20", "grain", { gloss: 0.4 }), oakD = skin("#3A2118", "grain", { gloss: 0.3 }), iron = skin("#1D1C1C", "metal", { gloss: 0.4 }), brass = skin("#B48A45", "metal", { gloss: 0.7 });
const marble = skin("#EDE9E0", "marble", { gloss: 0.6, size: 1.2 }), red = skin("#8C2323", "rug"), gold = skin("#C79A3E", "metal", { gloss: 0.6 }), bulb = skin("#FFEFC8", "plain", { emit: 1 }), lead = skin("#23262B"), black = skin("#141517", "plain", { gloss: 0.6 }), dim = skin("#4B4C49");
const GLASS = ["#2F5FA8", "#B8362E", "#D9A83A", "#3E8A5C", "#7A4B9A", "#D9D2B8"].map((hex) => skin(hex, "plain", { gloss: 0.3, emit: 0.42 })), PALE = skin("#CBD8DC", "plain", { gloss: 0.3, emit: 0.5 });

export function build(n) {
  n.step = 2;
  const porch = n.room("종탑 밑 현관", box4(-3.3, 0, 3.3, 8), { high: 8, dark: true }); entry(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3, tall: 4.2, face: [SITE.wide, SITE.tall] });
  const church = n.room("명동성당", [[-A1, 8], [A1, 8], [A1, C0], [TX, C0], [TX, C1], ...APSE, [-TX, C1], [-TX, C0], [-A1, C0]], { high: 15.4, dark: true });
  shell(n); for (let k = 0; k < 8; k++) for (const e of [-1, 1]) bay(n, Y0 + (k + 0.5) * BAY, e, k); for (let k = 0; k <= 8; k++) for (const e of [-1, 1]) pier(n, e, Y0 + k * BAY, k);
  for (let k = 0; k < 8; k++) vault(n, 0, Y0 + (k + 0.5) * BAY, W, BAY / 2, SP, 5, 11.9, 3.4);
  crossing(n); apse(n); altar(n); pews(n); rear(n);
  n.link(porch, church, 14); n.in(porch);
  return n;
}

// ── 뾰족 아치와 갈비 천장 ───────────────────────────────────

const arch = (half, s) => Math.sqrt(Math.max(0, 4 * half * half - (half + Math.min(half, Math.abs(s))) ** 2)) / (half * Math.sqrt(3)); // 두 원호가 만나는 아치. 어깨 0, 꼭대기 1
const deg = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
function web(n, grid, s) { // 점들의 그물. (i쪽)×(j쪽)이 보이는 쪽
  const sub = (p, q) => p.map((v, k) => v - q[k]), rows = grid.length, cols = grid[0].length;
  const ids = grid.map((row, j) => row.map((p, i) => { const u = sub(row[Math.min(cols - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(grid[Math.min(rows - 1, j + 1)][i], grid[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1; return n.dot(p, c.map((e) => e / l), p[0], p[1], s); }));
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
}
const line = (n, pts, r, s = rib) => { for (let i = 0; i + 1 < pts.length; i++) n.rod(pts[i], pts[i + 1], r, s, { n: 4, cap: false }); };
// 한 칸의 천장: 가운데 (cx, cy), 반폭 hx와 hy. x를 가로지르는 아치(f0, 솟음 fr)와 y를 가로지르는 아치(g0, gr)가 만난다
function vault(n, cx, cy, hx, hy, f0, fr, g0, gr, { ribs = true, nx = 12, ny = 6 } = {}) {
  const top = (u, v) => Math.max(f0 + fr * arch(hx, u), gr ? g0 + gr * arch(hy, v) : -9);
  web(n, Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => { const u = -hx + (2 * hx * i) / nx, v = hy - (2 * hy * j) / ny; return [cx + u, cy + v, top(u, v)]; })), lime);
  if (!ribs) return; const N = 8, run = (p, q) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t; return [cx + u, cy + v, Math.min(top(u, v), f0 + fr * arch(1, 1 - 2 * Math.min(t, 1 - t)) * 1.02) - 0.02]; });
  line(n, run([-hx, -hy], [hx, hy]), 0.1); line(n, run([-hx, hy], [hx, -hy]), 0.1); line(n, Array.from({ length: 11 }, (_, i) => { const u = -hx + (hx * i) / 5; return [cx + u, cy - hy, f0 + fr * arch(hx, u) - 0.04]; }), 0.17);
}
// 가운데가 원점, +y를 보는 벽: 반폭 half의 뾰족 아치가 뚫리고 top까지 찬다. band는 둘레의 벽돌 띠, deep이면 아치 밑면도 만든다
function pierced(n, span, half, spring, rise, top, look, { band = 0.32, deep = 0, N = 12, over = null } = {}) {
  const h = (s) => spring + rise * arch(half, s), hi = (s) => (over ? over(s) : top), p = (s, z, y = 0) => [s, y, z];
  for (const e of [-1, 1]) { const [a, b] = e < 0 ? [-span, -half] : [half, span]; if (b - a > 0.01) n.sheet(p(b, spring), p(a, spring), p(a, hi(a)), p(b, hi(b)), look); }
  for (let i = 0; i < N; i++) {
    const a = -half + (2 * half * i) / N, b = -half + (2 * half * (i + 1)) / N; n.sheet(p(b, h(b)), p(a, h(a)), p(a, hi(a)), p(b, hi(b)), look);
    if (deep) n.sheet(p(a, h(a), 0), p(b, h(b), 0), p(b, h(b), -deep), p(a, h(a), -deep), grey);
    if (band) { const o = (s) => [s * (1 + band / half), h(s) + band * (0.25 + 0.75 * (1 - Math.abs(s) / half)) * (Math.abs(s) >= half ? 0 : 1.15)]; const [q, r] = [o(b), o(a)]; n.sheet(p(b, h(b), 0.04), p(a, h(a), 0.04), [r[0], 0.04, r[1]], [q[0], 0.04, q[1]], grey); }
  }
}
// 색유리창: 벽(y=0) 앞에 벽돌 테와 색유리를 붙인다. +y를 본다
function lancet(n, w, low, high, { look = null, seed = 0, cols = 2, rows = 6, saint = false } = {}) {
  const a = w / 2, t = high - w * 0.85, shape = (k, y, s) => { n.sheet([a + k, y, low - k], [-a - k, y, low - k], [-a - k, y, t], [a + k, y, t], s); for (const e of [-1, 1]) { const o = [[e * (a + k), t], [e * (a + k) * 0.66, t + (high + k - t) * 0.66], [0, high + k], [0, t]].map(([x, z]) => [x, y, z]); if (e < 0) n.sheet(...o, s); else n.sheet(o[3], o[2], o[1], o[0], s); } };
  shape(0.24, 0.03, grey); shape(0.05, 0.05, lead); shape(-0.01, 0.06, look || PALE); const cw = w / cols, rh = (t - low) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = -a + (i + 0.5) * cw, z = low + (j + 0.5) * rh, g = GLASS[(i * 2 + j * 3 + seed) % 5]; if (saint && j % 2 && cols === 2) continue; const r = Math.min(cw, rh) * 0.42; n.sheet([x + r, 0.07, z], [x, 0.07, z - rh * 0.42], [x - r, 0.07, z], [x, 0.07, z + rh * 0.42], g); n.sheet([x + r * 0.45, 0.08, z], [x, 0.08, z - rh * 0.18], [x - r * 0.45, 0.08, z], [x, 0.08, z + rh * 0.18], GLASS[(i + j + seed + 2) % 6]); }
  if (saint) for (let j = 1; j < rows; j += 2) { const z = low + (j + 0.5) * rh; n.sheet([a * 0.7, 0.075, z - rh * 0.5], [-a * 0.7, 0.075, z - rh * 0.5], [-a * 0.4, 0.075, z + rh * 0.3], [a * 0.4, 0.075, z + rh * 0.3], GLASS[(j + seed) % 5]); n.sheet([a * 0.2, 0.085, z + rh * 0.3], [-a * 0.2, 0.085, z + rh * 0.3], [-a * 0.2, 0.085, z + rh * 0.52], [a * 0.2, 0.085, z + rh * 0.52], GLASS[5]); }
  for (let j = 1; j < rows; j++) n.box(-a, 0.06, low + j * rh - 0.012, a, 0.09, low + j * rh + 0.012, lead, { faces: "N" }); for (let i = 1; i < cols; i++) n.box(-a + i * cw - 0.012, 0.06, low, -a + i * cw + 0.012, 0.09, t + w * 0.4, lead, { faces: "N", step: 6 });
}

// ── 현관과 큰 벽 ────────────────────────────────────────────

function entry(n) {
  const T = 4.4, g = 1.6, X = 3.3;
  n.flat(box4(-X, 0.25, X, 8.5), 0, floorS); n.flat(box4(-1.7, 0, 1.7, 0.25), 0, rib); n.wall([-X, 0.25], [X, 0.25], 0, 8, grey, [[X - 1.7, X + 1.7, 0, T]]); n.wall([X, 0.25], [X, 8], 0, 8, lime); n.wall([-X, 8], [-X, 0.25], 0, 8, lime); vault(n, 0, 4.1, X, 3.9, 5, 2.9, 5, 2.9);
  n.wall([X, 7.98], [-X, 7.98], 0, 3, lime, [[X - 1.9, X + 1.9, 0, 3]]); n.put(0, 7.98, 0, 180, () => pierced(n, X, 1.9, 3, 2.2, 8, lime, { deep: 0.44 })); n.bar([-X, 8.2], [X, 8.2], 5.2, 15);
  for (const e of [-1, 1]) { const x = e * 1.7, y = e * 1.9; if (e > 0) { n.sheet([x, 0, 0], [x, 0.25, 0], [x, 0.25, T], [x, 0, T], rib); n.sheet([y, 7.98, 0], [y, 8.42, 0], [y, 8.42, 3], [y, 7.98, 3], grey); } else { n.sheet([x, 0.25, 0], [x, 0, 0], [x, 0, T], [x, 0.25, T], rib); n.sheet([y, 8.42, 0], [y, 7.98, 0], [y, 7.98, 3], [y, 8.42, 3], grey); } n.bar([x, 0], [x, 0.25], 0, T); n.bar([y, 7.98], [y, 8.45], 0, 4); }
  n.sheet([-1.7, 0.25, T], [1.7, 0.25, T], [1.7, 0, T], [-1.7, 0, T], rib);
  const door = (v) => { n.box(0, -0.04, 0.02, v, 0.04, T - 0.05, oakD, { faces: "NSEW" }); for (const h of [0.3, 1.5, 2.7]) for (const y of [-0.05, 0.04]) n.box(0.12, y, h, v - 0.12, y + 0.01, h + 0.95, pew, { faces: "NS" }); for (const h of [0.2, 2.6, 3.9]) n.box(0.02, -0.055, h, v * 0.8, 0.055, h + 0.06, iron, { faces: "NS" }); };
  for (const e of [-1, 1]) n.put(e * 1.66, 0.28, 0, 90 - e * 8, () => { door(1.55); n.stop([[0, -0.05], [1.55, -0.05], [1.55, 0.05], [0, 0.05]], T); }); // 안으로 열어 둔 나무문
  n.pane([-1.65, 0.02], [1.65, 0.02], 0.05, 4.3, { glass: false, panes: 1, open: 1 }); n.lamp(0, 4.1, 5.6, { power: 24, warm: 0.7, show: false }); n.lathe(0, 4.1, [[0, 5], [0.22, 5.15], [0.26, 5.5], [0.12, 5.7], [0, 5.75]], bulb, { n: 10 }); n.rod([0, 4.1, 5.7], [0, 4.1, 7.8], 0.015, iron, { n: 5 });
  for (const e of [-1, 1]) { n.put(e * X, 4.6, 0, e * 90, () => { n.box(-0.7, 0, 0.9, 0.7, 0.05, 2.3, oakD, { faces: "NSEWTB" }); n.sheet([0.6, 0.055, 1], [-0.6, 0.055, 1], [-0.6, 0.055, 2.2], [0.6, 0.055, 2.2], marble); n.sign(0, 0.06, 2.02, 0.9, 0.16, e < 0 ? "명동 주교좌 성당" : "알림", { ink: "#2B2A28", weight: 700 }); n.sign(0, 0.06, 1.62, 1, 0.12, e < 0 ? "1892년 정초 · 1898년 축성" : "조용히 들어와 주세요", { ink: "#4A4742" }); }); n.lathe(e * 2.5, 6.9, [[0.16, 0], [0.09, 0.1], [0.08, 0.8], [0.26, 0.92], [0.28, 1.02], [0.2, 1.0], [0, 0.96]], marble, { n: 12 }); n.stop(box4(e * 2.5 - 0.2, 6.7, e * 2.5 + 0.2, 7.1), 1); } // 성수대
}

function shell(n) {
  n.flat([[-A1, 8.4], [A1, 8.4], [A1, C0], [TX, C0], [TX, C1], ...APSE, [-TX, C1], [-TX, C0], [-A1, C0]], 0, floorS, { step: 3 }); const T = { step: 3 };
  // 측랑의 바깥벽, 입구 쪽 벽, 익랑
  n.wall([A1, 8.4], [A1, C0], 0, 9.2, lime, [], T); n.wall([-A1, C0], [-A1, 8.4], 0, 9.2, lime, [], T); n.wall([-A1, 8.4], [A1, 8.4], 0, 3, lime, [[A1 - 1.9, A1 + 1.9, 0, 3]], T); n.put(0, 8.4, 0, 0, () => pierced(n, A1, 1.9, 3, 2.2, 15.6, lime));
  for (const e of [-1, 1]) {
    const x = e * TX, w = (a, b, l, h, s, m = {}) => (e > 0 ? n.wall(a, b, l, h, s, [], { ...T, ...m }) : n.wall(b, a, l, h, s, [], { ...T, ...m }));
    w([x, C0], [x, C1], 0, 15.6, lime); w([x, C1], [e * W, C1], 0, 15.6, lime); w([e * A1, C0], [x, C0], 0, 15.6, lime);
    // 측랑이 익랑으로 트이는 아치 위의 벽. 익랑 쪽에서 보인다
    n.put(e * 8.4, C0, 0, 0, () => pierced(n, 2.5, 2.35, SA, 3.4, 15.6, lime, { deep: 0.25 }));
    n.put(e * TX, (C0 + C1) / 2, 0, e * 90, () => lancet(n, 3.2, 5.4, 13.6, { cols: 4, rows: 7, seed: e + 2 })); n.pane(e > 0 ? [TX, C0 + 4] : [-TX, C1 - 4], e > 0 ? [TX, C1 - 4] : [-TX, C0 + 4], 5.4, 13, { glass: false, panes: 2, open: 0.4 });
    for (const y of [C0 + 0.2, C1 - 0.2]) for (const u of [TX - 0.2]) n.rod([e * u, y, 0], [e * u, y, SP], 0.2, grey, { n: 8, cap: false });
  }
  for (const [a, b, l, h] of [[[A1, Y0], [A1, Y1], 2.2, 7], [[-A1, Y1], [-A1, Y0], 2.2, 7], [[W, Y0], [W, Y1], 11.9, 14.2], [[-W, Y1], [-W, Y0], 11.9, 14.2]]) n.pane(a, b, l, h, { glass: false, panes: 8, open: 0.3, sky: 0.9 });
}

// 신랑 옆벽 한 칸: 뾰족 아치, 작은 아치 줄, 높은창. 그 너머 측랑의 천장과 창
function bay(n, y, e, k) {
  const h = (s) => 11.9 + 3.4 * arch(BAY / 2, s);
  n.put(e * W, y, 0, e * 90, () => {
    pierced(n, BAY / 2, 2, SA, 3.5, 0, lime, { deep: 0.9, over: h }); n.box(-BAY / 2, 0, 9.05, BAY / 2, 0.12, 9.25, rib, { faces: "NTB", step: 6 });
    for (const x of [-1.35, -0.45, 0.45, 1.35]) { n.sheet([x + 0.32, 0.02, 9.45], [x - 0.32, 0.02, 9.45], [x - 0.32, 0.02, 10.5], [x + 0.32, 0.02, 10.5], dim); n.sheet([x + 0.32, 0.02, 10.5], [x - 0.32, 0.02, 10.5], [x, 0.02, 10.95], [x, 0.02, 10.95], dim); n.rod([x + 0.45, 0.07, 9.3], [x + 0.45, 0.07, 10.5], 0.06, rib, { n: 5, cap: false }); n.rod([x - 0.4, 0.06, 10.5], [x, 0.06, 11.08], 0.05, rib, { n: 5, cap: false }); n.rod([x + 0.4, 0.06, 10.5], [x, 0.06, 11.08], 0.05, rib, { n: 5, cap: false }); }
    lancet(n, 1.15, 11.75, 14.2, { cols: 2, rows: 3, seed: k + (e > 0 ? 3 : 0) });
  });
  n.put(e * A0, y, 0, e * -90, () => pierced(n, BAY / 2, 2, SA, 3.5, 9.2, lime, { band: 0.3 }));
  vault(n, e * (A0 + A1) / 2, y, (A1 - A0) / 2, BAY / 2, SA, 3.6, SA, 3.6, { nx: 8, ny: 6 });
  n.put(e * A1, y, 0, e * 90, () => { lancet(n, 1.6, 2.3, 6.9, { cols: 3, rows: 6, seed: k * 2 + (e > 0 ? 1 : 0) }); n.put(1.75, 0, 0, 0, () => { n.box(-0.24, 0, 1.6, 0.24, 0.05, 2.3, oakD, { faces: "NSEWTB" }); n.sheet([0.19, 0.055, 1.65], [-0.19, 0.055, 1.65], [-0.19, 0.055, 2.25], [0.19, 0.055, 2.25], skin("#C9B78E", "art", { seed: 0.1 + k * 0.1 })); }); });
}
// 묶음 기둥: 네모난 벽돌 몸에 둥근 기둥이 붙고, 신랑 쪽 셋은 천장까지 올라간다
function pier(n, e, y, k) {
  const x = e * 5.45, cap = (px, py, h, r) => n.lathe(px, py, [[r, h - 0.35], [r * 1.5, h - 0.12], [r * 1.5, h]], rib, { n: 6 });
  n.box(x - 0.45, y - 0.45, 0, x + 0.45, y + 0.45, SA + 0.1, grey, { faces: "NSEW", step: 2.7 }); n.box(x - 0.62, y - 0.62, 0, x + 0.62, y + 0.62, 0.35, rib, { faces: "NSEWT" }); n.box(x - 0.55, y - 0.55, SA - 0.3, x + 0.55, y + 0.55, SA - 0.12, rib, { faces: "NSEWTB" }); n.stop(box4(x - 0.55, y - 0.55, x + 0.55, y + 0.55), SA); n.hide(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, SA + 2);
  for (const [dx, dy, r, top] of [[-e * 0.5, 0, 0.17, SP], [-e * 0.42, -0.36, 0.1, SP], [-e * 0.42, 0.36, 0.1, SP], [e * 0.48, 0, 0.14, SA], [0, 0.46, 0.14, SA], [0, -0.46, 0.14, SA]]) { n.rod([x + dx, y + dy, 0.3], [x + dx, y + dy, top], r, grey, { n: 8, cap: false }); if (top > SA || dy === 0) cap(x + dx, y + dy, top + 0.05, r); }
  n.rod([e * (A1 - 0.06), y, 0], [e * (A1 - 0.06), y, SA], 0.16, grey, { n: 8, cap: false }); cap(e * (A1 - 0.06), y, SA + 0.05, 0.16);
  if (k > 0 && k < 8) n.put(x - e * 0.62, y, 4.35, e * 90, () => { n.rod([0, 0, 0.1], [0, 0.55, 0], 0.025, brass, { n: 5 }); for (let i = 0; i < 5; i++) { const t = (i * Math.PI) / 2.5, p = [Math.cos(t) * 0.3, 0.6 + Math.sin(t) * 0.3]; n.rod([0, 0.6, -0.1], [...p, 0.05], 0.014, brass, { n: 4, cap: false }); n.lathe(...p, [[0.03, 0.05], [0.045, 0.12], [0, 0.26]], bulb, { n: 5 }); } n.lathe(0, 0.6, [[0, -0.3], [0.1, -0.16], [0.04, 0.02], [0.07, 0.3], [0, 0.42]], brass, { n: 7 }); n.lamp(0, 0.6, 0.3, { power: 7.5, warm: 0.7, show: false }); });
}

// 십자의 한가운데와 두 팔, 제단으로 트이는 큰 아치
function crossing(n) {
  const y = (C0 + C1) / 2, hy = (C1 - C0) / 2; vault(n, 0, y, W, hy, SP, 5, SP, 5, { ny: 12 });
  for (const e of [-1, 1]) { const m = (e * (W + TX)) / 2, hx = (TX - W) / 2; web(n, Array.from({ length: 13 }, (_, j) => [0, 1, 2, 3].map((i) => { const v = hy - (2 * hy * j) / 12; return [m - hx + (2 * hx * i) / 3, y + v, SP + 5 * arch(hy, v)]; })), lime); line(n, Array.from({ length: 13 }, (_, i) => { const v = -hy + (hy * i) / 6; return [e * W, y + v, SP + 5 * arch(hy, v) - 0.04]; }), 0.2); for (const q of [C0 + 0.25, C1 - 0.25]) { n.box(e * 5.4 - 0.5, q - 0.5, 0, e * 5.4 + 0.5, q + 0.5, SP, grey, { faces: "NSEW", step: 2.7, stop: true }); for (const [dx, dy] of [[-0.55, 0], [0.55, 0], [0, 0.55], [0, -0.55]]) n.rod([e * 5.4 + dx, q + dy, 0], [e * 5.4 + dx, q + dy, SP], 0.15, grey, { n: 8, cap: false }); n.box(e * 5.4 - 0.7, q - 0.7, SP - 0.3, e * 5.4 + 0.7, q + 0.7, SP, rib, { faces: "NSEWTB" }); }
    // 익랑 안벽의 작은 제단: 벽돌 아치, 둥근 장미창, 성상
    n.put(e * 10.4, C1, 0, 180, () => {
      const ring = (r, d, s) => { for (let i = 0; i < 12; i++) { const p = (t) => [Math.cos((t * Math.PI) / 6) * r, d, 7.4 + Math.sin((t * Math.PI) / 6) * r]; n.sheet([0, d, 7.4], p(i + 1), p(i), p(i), s); } }; ring(1.15, 0.03, grey); ring(0.9, 0.05, lead); for (let i = 0; i < 8; i++) { const t = (i * Math.PI) / 4, u = Math.cos(t) * 0.55, v = 7.4 + Math.sin(t) * 0.55; n.sheet([u + 0.2, 0.07, v], [u, 0.07, v - 0.2], [u - 0.2, 0.07, v], [u, 0.07, v + 0.2], GLASS[i % 6]); } n.sheet([0.22, 0.07, 7.4], [0, 0.07, 7.18], [-0.22, 0.07, 7.4], [0, 0.07, 7.62], GLASS[2]);
      n.box(-1.5, 0, 0, 1.5, 1.6, 0.18, rib, { faces: "NEWT" }); n.box(-1.1, 0.3, 0.18, 1.1, 1.1, 1.15, marble, { faces: "NEWT", stop: true }); n.box(-0.35, 0.05, 1.15, 0.35, 0.5, 2.6, marble, { faces: "NEWT" }); statue(n, 0, 0.35, 2.6, 1.9, e > 0 ? "#6D8CB8" : "#7A5236"); for (const x of [-0.8, 0.8]) n.lathe(x, 0.6, [[0.07, 1.15], [0.03, 1.25], [0.03, 1.6], [0, 1.72]], brass, { n: 6 });
    });
  }
}
function statue(n, x, y, h, tall, robe) { const t = tall; n.lathe(x, y, [[0.2 * t, h], [0.17 * t, h + 0.3 * t], [0.13 * t, h + 0.6 * t], [0.15 * t, h + 0.74 * t], [0.05 * t, h + 0.82 * t]].map(([r, z]) => [r * 0.8, z]), skin(robe, "cloth"), { n: 10 }); n.lathe(x, y, [[0, h + 0.8 * t], [0.055 * t, h + 0.86 * t], [0.06 * t, h + 0.92 * t], [0, h + t]], skin("#E9D3BC"), { n: 8 }); }

// ── 제단 ────────────────────────────────────────────────────

// 다섯 모로 굽은 벽: 밑은 짙은 나무 자리와 사도 그림, 위는 높은 색유리창, 갈비는 한 점으로 모인다
function apse(n) {
  const top = [0, C1 + 2.6, 15.2], wood = skin("#4A3524", "ribs", { gloss: 0.25 }), robes = ["#A8432F", "#3E6C57", "#B98A3C", "#55618F", "#8C5A7A"];
  APSE.slice(0, 5).forEach((a, i) => {
    const b = APSE[i + 1], l = long(a, b);
    n.wall(a, b, 0, 11.6, lime, [], { step: 3 }); n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, deg(a, b), () => {
      const w = l - 0.36, m = Math.max(2, Math.round(w / 0.78)), s = w / m; n.box(-w / 2, 0, 0, w / 2, 0.3, 2.2, wood, { faces: "NT" });
      for (let k = 0; k < m; k++) { const x = -w / 2 + (k + 0.5) * s, q = s * 0.38; n.box(x - s / 2, 0, 2.2, x + s / 2, 0.08, 4.5, oakD, { faces: "NT" }); n.sheet([x + q, 0.09, 2.35], [x - q, 0.09, 2.35], [x - q, 0.09, 3.75], [x + q, 0.09, 3.75], gold); n.sheet([x + q, 0.09, 3.75], [x - q, 0.09, 3.75], [x, 0.09, 4.3], [x, 0.09, 4.3], gold); n.sheet([x + q * 0.62, 0.1, 2.4], [x - q * 0.62, 0.1, 2.4], [x - q * 0.36, 0.1, 3.5], [x + q * 0.36, 0.1, 3.5], skin(robes[(k * 2 + i) % 5])); n.sheet([x + 0.08, 0.105, 3.48], [x - 0.08, 0.105, 3.48], [x - 0.08, 0.105, 3.72], [x + 0.08, 0.105, 3.72], skin("#E2C3A0")); n.lathe(x + s / 2, 0.1, [[0.035, 2.2], [0.035, 4.5], [0, 4.85]], gold, { n: 5 }); }
      const u = i === 0 || i === 4 ? 1.35 : 1.5; lancet(n, u, 5.4, 11.4, { cols: 2, rows: 9, saint: true, seed: i * 2 });
    });
    n.rod([...a, 0], [...a, 11], 0.17, grey, { n: 8, cap: false }); line(n, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [a[0] + (top[0] - a[0]) * t, a[1] + (top[1] - a[1]) * t, 11 + (top[2] - 11) * arch(1, 1 - t)]; }), 0.1);
    // 천장: 벽머리에서 한 점으로
    const R = 7, g = Array.from({ length: R + 1 }, (_, j) => Array.from({ length: 5 }, (_, k) => { const t = j / R, p = [b[0] + ((a[0] - b[0]) * k) / 4, b[1] + ((a[1] - b[1]) * k) / 4]; return [p[0] + (top[0] - p[0]) * t, p[1] + (top[1] - p[1]) * t, 11 + (top[2] - 11) * arch(1, 1 - t) + 0.6 * (1 - Math.abs(k - 2) / 2) * (1 - t)]; })); web(n, g, lime);
    if (i > 0 && i < 4) n.pane(a, b, 5.5, 11, { glass: false, panes: 2, open: 0.45 });
  });
  n.lamp(0, C1 + 2.4, 11.5, { power: 24, warm: 0.6, show: false }); n.lamp(0, C1 + 5.5, 7, { power: 9, warm: 0.65, show: false });
  // 큰 아치에서 갈비가 모이는 점까지의 세모난 천장
  web(n, [1, 0.5, 0].map((t) => Array.from({ length: 13 }, (_, i) => { const u = -W + (W * i) / 6, k = Math.abs(u) / W, h = SP + 5 * arch(W, u); return [u, C1 + 2.6 * (1 - k) * t, h + (11 + 4.2 * arch(1, k) - h) * t]; })), lime);
}
function altar(n) {
  // 두 단 높인 제단과 붉은 깔개, 흰 제대, 뒤의 높은 고딕 제대와 성모상
  for (const [w, y0, y1, h] of [[4.7, 57.2, 66.6, 0.17], [4.3, 58, 66.4, 0.34], [2.4, 63.6, 67.4, 0.68]]) { n.box(-w, y0, 0, w, y1, h, rib, { faces: "SEWT" }); n.deck(box4(-w, y0, w, y1), h); } n.box(-1.5, 56, 0.35, 1.5, 65.4, 0.352, red, { faces: "T" }); n.flat(box4(-4, 58.4, 4, 63.4), 0.349, red);
  n.box(-1.35, 60, 0.35, 1.35, 60.95, 1.3, marble, { faces: "NSEW", stop: true }); n.box(-1.55, 59.88, 1.3, 1.55, 61.07, 1.4, marble, { faces: "NSEWTB" }); n.box(-1.45, 59.86, 0.95, 1.45, 59.88, 1.41, skin("#2F6B4A", "cloth"), { faces: "S" }); n.box(-1.2, 59.9, 1.4, 1.2, 61, 1.42, skin("#F4F1EA", "cloth"), { faces: "NSEWT" }); for (const x of [-1.25, -1.05, 1.05, 1.25]) n.lathe(x, 60.2, [[0.05, 1.42], [0.02, 1.5], [0.02, 1.75], [0.028, 1.76], [0.028, 1.95], [0, 2]], marble, { n: 6 });
  const y = 66.3; n.box(-1.7, y - 0.9, 0.68, 1.7, y + 0.6, 1.7, marble, { faces: "NSEWT", stop: true }); n.box(-2, y - 0.2, 1.7, 2, y + 0.6, 2.5, marble, { faces: "NSEWT" }); n.box(-0.5, y - 0.4, 1.7, 0.5, y + 0.4, 4, marble, { faces: "NSEWT" }); n.box(-0.24, y - 0.42, 1.85, 0.24, y - 0.4, 2.5, gold, { faces: "S" });
  for (const x of [-1.7, -1.05, 1.05, 1.7]) { n.box(x - 0.17, y - 0.15, 2.5, x + 0.17, y + 0.25, 3.3, marble, { faces: "NSEW" }); n.lathe(x, y + 0.05, [[0.26, 3.3], [0.12, 3.7], [0, 4.3]], marble, { n: 6 }); } n.box(-0.32, y - 0.1, 4, 0.32, y + 0.35, 4.15, marble, { faces: "NSEWT" }); statue(n, 0, y + 0.1, 4.15, 1.7, "#8FA9CC"); for (const e of [-1, 1]) { n.rod([e * 0.55, y + 0.1, 4], [e * 0.55, y + 0.1, 5.6], 0.05, marble, { n: 6 }); n.rod([e * 0.55, y + 0.1, 5.6], [0, y + 0.1, 6.5], 0.05, gold, { n: 5 }); } for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.42 + Math.sign(i - 2.5) * 0.35; n.lathe(x, y - 0.6, [[0.06, 1.7], [0.02, 1.8], [0.025, 2.4], [0, 2.46]], gold, { n: 5 }); }
  // 왼쪽 기둥에 매달린 나무 설교대와 지붕, 독서대, 텔레비전
  n.put(-4.1, 49.3, 0, 0, () => { n.lathe(0, 0, [[0.12, 0], [0.12, 1.5], [0.7, 2], [0.75, 2.1], [0.72, 3], [0.78, 3.05]], oakD, { n: 8 }); n.lathe(0, 0, [[0.95, 4.5], [0.98, 4.7], [0.5, 5.2], [0.12, 6.4], [0, 7]], oakD, { n: 8 }); n.lathe(0, 0, [[0, 4.52], [0.95, 4.5]], pew, { n: 8 }); n.stop(box4(-0.3, -0.3, 0.3, 0.3), 3); }); n.box(2.7, 59, 0.35, 3.3, 59.4, 1.45, oakD, { faces: "NSEWT", stop: true }); n.sheet([2.6, 58.9, 1.45], [3.4, 58.9, 1.45], [3.4, 59.5, 1.7], [2.6, 59.5, 1.7], oakD);
  for (const e of [-1, 1]) { for (const [px, py] of [[e * 6.6, 24.45], [e * 6.6, 39.75]]) n.put(px, py, 0, 0, () => { n.rod([0, 0, 0], [0, 0, 2.6], 0.03, iron, { n: 6 }); n.box(-0.55, -0.05, 2.1, 0.55, 0.02, 2.75, black, { faces: "NSEWTB" }); n.stop(box4(-0.1, -0.1, 0.1, 0.1), 2.6); }); n.lamp(e * 10, 55.7, 9, { power: 20, warm: 0.6, show: false }); }
  n.lamp(0, 55.7, 11.5, { power: 24, warm: 0.6, show: false });
}

// 나무 의자: 신랑의 두 줄과 측랑의 두 줄
function pews(n) {
  const row = (x0, x1, y) => { n.box(x0, y - 0.03, 0.42, x1, y + 0.03, 0.92, pew, { faces: "NS", step: 5 }); n.box(x0, y - 0.05, 0.92, x1, y + 0.06, 0.96, pew, { faces: "NST", step: 5 }); n.box(x0, y + 0.03, 0.4, x1, y + 0.44, 0.45, pew, { faces: "TN", step: 5 }); for (const x of [x0, x1 - 0.06]) { n.box(x, y - 0.1, 0, x + 0.06, y + 0.46, 0.62, pew, { faces: "EWT" }); n.box(x, y - 0.1, 0.62, x + 0.06, y + 0.1, 1.04, pew, { faces: "EWT" }); } };
  const put = (x0, x1, from, to) => { for (let y = from, k = 0; y < to; y += 1.02, k++) { n.put(0, 0, 0, 0, () => row(x0, x1, y)); if (k % 3 === 0) n.box(x0 + 0.6, y - 0.18, 0.86, x0 + 0.86, y - 0.05, 0.9, marble, { faces: "ST" }); } n.stop(box4(x0, from - 0.1, x1, to), 0.98); };
  for (const [a, b] of [[14.4, 30.6], [32.4, 48.6]]) { put(1.15, 4.55, a, b); put(-4.55, -1.15, a, b); put(6.5, 9.6, a, b); put(-9.6, -6.5, a, b); }
}

// 뒤쪽: 문 위의 성가대석과 파이프 오르간
function rear(n) {
  const h = 5.6, y1 = 13; n.box(-4.9, 8.4, h, 4.9, y1, h + 0.3, oakD, { faces: "NB", step: 3 }); n.flat(box4(-4.9, 8.4, 4.9, y1), h + 0.3, pew); for (const x of [-3.4, 3.4]) { n.rod([x, y1 - 0.3, 0], [x, y1 - 0.3, h], 0.14, oakD, { n: 8 }); n.stop(box4(x - 0.15, y1 - 0.45, x + 0.15, y1 - 0.15), h); }
  n.box(-4.9, y1 - 0.12, h + 0.3, 4.9, y1, h + 1.35, oakD, { faces: "NST", step: 3 }); for (let i = 0; i < 16; i++) { const x = -4.6 + i * 0.613; n.sheet([x + 0.22, y1 + 0.01, h + 0.45], [x - 0.22, y1 + 0.01, h + 0.45], [x - 0.22, y1 + 0.01, h + 0.95], [x + 0.22, y1 + 0.01, h + 0.95], pew); n.sheet([x + 0.22, y1 + 0.01, h + 0.95], [x - 0.22, y1 + 0.01, h + 0.95], [x, y1 + 0.01, h + 1.22], [x, y1 + 0.01, h + 1.22], pew); }
  const tin = skin("#C9CCCB", "metal", { gloss: 0.7 }); n.box(-3.6, 8.45, h + 0.3, 3.6, 9.9, h + 2.3, oakD, { faces: "NEWT" }); for (let i = 0; i < 25; i++) { const x = (i - 12) * 0.28, t = 3.2 + 1.9 * Math.abs(Math.cos((i - 12) * 0.262)); n.rod([x, 9.75, h + 2.3], [x, 9.75, h + 2.3 + t], 0.105, tin, { n: 7 }); } for (const x of [-3.7, -1.2, 1.2, 3.7]) { n.box(x - 0.1, 9.55, h + 2.3, x + 0.1, 9.95, h + 6.6, oakD, { faces: "NSEW" }); n.lathe(x, 9.75, [[0.16, h + 6.6], [0.05, h + 7.1], [0, h + 7.5]], oakD, { n: 6 }); }
  n.lamp(0, 11.2, h - 0.02, { wide: 1.2, deep: 0.3, power: 3, warm: 0.7 }); n.lamp(0, 12.4, 11, { power: 14, warm: 0.6, show: false });
}
