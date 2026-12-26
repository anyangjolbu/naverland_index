// 세종문화회관 대극장 안: 트래버틴 기둥이 선 로비에서 붉은 융단의 굽은 계단이 2층으로 오르고, 뒷문을 열면 주황빛 나무벽의 큰 객석이다.
// 자주색 판에 금빛 박쥐를 붙인 난간, 금빛 문살 창, 붉은 의자와 세 층의 객석, 무대를 볼 때 오른쪽 벽의 파이프오르간은 사진을 보고 지었다.
// 객석의 줄은 무대 안쪽의 한 점 O(0, 72)를 가운데로 돈다. pol(r, t)는 O에서 r, 가운데에서 오른쪽으로 t도인 자리다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside15";
import * as D from "./tour-decor.js?v=20261226inside15";

export const SITE = {
  name: "세종문화회관 대극장", short: "세종대극장", at: [-1572.5, 7358.92], n: [0.99982, 0.0192], h: 13.89, wide: 6, tall: 3, porch: 6.8,
  sure: "실제: 3022석과 세 층의 객석, 무대를 볼 때 오른쪽 벽의 파이프오르간, 주황빛 나무벽과 붉은 의자, 로비의 트래버틴 기둥과 붉은 융단 계단, 자주색 판의 금빛 박쥐와 금빛 문살(공개된 사진). 어림: 모든 치수와 줄 수, 문의 자리, 무대 안. 로비의 샹들리에는 사진을 찾지 못해 문살 모양으로 지어냈다. 3층은 보이기만 한다",
};

const RAD = Math.PI / 180, O = 72, pol = (r, t) => [Math.sin(t * RAD) * r, O - Math.cos(t * RAD) * r], WALL = (y) => (y <= 30 ? 25 : 25 - ((y - 30) * 9.6) / 23.6), run = (f, a, b, k) => Array.from({ length: k + 1 }, (_, i) => f(a + ((b - a) * i) / k));
const lim = (r) => { let t = 0; while (t < 60 && Math.abs(pol(r, t)[0]) < WALL(pol(r, t)[1])) t += 0.25; return t; }; // 그 줄이 옆벽에 닿는 각도
const TRAV = skin("#A98F64", "marble", { gloss: 0.5, size: 1.4 }), PALE = skin("#C9BEA9", "marble", { gloss: 0.5, size: 1.2 }), PLUM = skin("#4A2C50", "cloth"), GOLD = skin("#C49A45", "metal", { gloss: 0.7 }), BRONZE = skin("#5A4526", "metal", { gloss: 0.5 }), LATTICE = skin("#AC8434", "tile", { gloss: 0.7, emit: 0.06, size: 0.22 }), CARPET = skin("#8E1620", "rug"), COFFER = skin("#6B574A", "ribs", { gloss: 0.2 }), GLOW = skin("#FFE7BE", "plain", { emit: 1 }), WHITE = skin("#EFE8DC", "plain", { gloss: 0.3 });
const WOOD = skin("#B23F17", "grain", { gloss: 0.35 }), WOOD2 = skin("#C9521F", "grain", { gloss: 0.35 }), DARK = skin("#6E2310", "grain", { gloss: 0.3 }), CEIL = skin("#C4662F", "grain", { gloss: 0.25, emit: 0.04 }), BLACK = skin("#151313", "plain", { gloss: 0.25 }), FLOOR = skin("#5B1F18", "rug"), SHELL = skin("#D9A55A", "grain", { gloss: 0.35 }), BOARDS = skin("#B98A4E", "plank", { gloss: 0.45, size: 0.14 }), TIN = skin("#B0A084", "metal", { gloss: 0.8 });

// 점 그물. 보이는 쪽은 (줄을 따라 가는 방향)×(다음 줄로 가는 방향)
function web(n, grid, s) {
  const sub = (p, q) => p.map((v, k) => v - q[k]), rows = grid.length, cols = grid[0].length; let far = 0;
  const ids = grid.map((row, j) => { if (j) far += Math.hypot(...sub(row[cols >> 1], grid[j - 1][cols >> 1])); let along = 0; return row.map((p, i) => {
    if (i) along += Math.hypot(...sub(p, row[i - 1]));
    const u = sub(row[Math.min(cols - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(grid[Math.min(rows - 1, j + 1)][i], grid[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1;
    return n.dot(p, c.map((e) => e / l), along, far, s);
  }); });
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
}
// 동그란 판. m은 앞을 보는 쪽
function disc(n, [x, y, h], m, r, s, k = 8) {
  const u = Math.abs(m[2]) > 0.9 ? [1, 0, 0] : [-m[1], m[0], 0], l = Math.hypot(...u), a = u.map((e) => e / l), b = [m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0]];
  const e = Array.from({ length: k }, (_, i) => { const t = (i / k) * Math.PI * 2, c = Math.cos(t) * r, z = Math.sin(t) * r; return n.dot([x + a[0] * c + b[0] * z, y + a[1] * c + b[1] * z, h + a[2] * c + b[2] * z], m, c, z, s); });
  for (let i = 1; i + 1 < k; i++) n.heap.face(e[0], e[i], e[i + 1]);
}
const down = [0, 0, -1], steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };

// ── 로비 ────────────────────────────────────────────────────

const LX = 30, LY = 14, LH = 12.4, TWO = 6.6, BACK = 14.6, EDGE = 10.4, SPLIT = 4.4, LOWER = [-15, -5, 5, 15], UPPER = [-10, 10]; // 2층의 높이, 객석 뒷벽, 2층 난간의 y, 1층과 2층 뒷문의 x
function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.35, t = 0.24;
  n.flat(box4(-W, 0, W, t), 0.002, PALE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, GOLD, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], BRONZE); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], BRONZE); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], BRONZE);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}
function lobby(n) {
  const F = 0.24, ring = [[-LX, F], [LX, F], [LX, LY], [-LX, LY]], room = n.room("세종문화회관 로비", [[-3, 0.02], [3, 0.02], [3, F], [LX, F], [LX, BACK + 0.05], [-LX, BACK + 0.05], [-LX, F], [-3, F]], { high: LH }); n.step = 1.8;
  n.flat(ring, 0, skin("#94703F", "marble", { gloss: 0.8, size: 1.2 })); door(n);
  for (let i = -5; i <= 5; i++) { n.flat(box4(i * 5.2 - 0.16, F, i * 5.2 + 0.16, 10), 0.004, skin("#6E4A2C", "marble", { gloss: 0.8 }), { step: 4 }); } for (const y of [2.6, 7.6]) n.flat(box4(-LX, y - 0.16, LX, y + 0.16), 0.006, skin("#E0CDA6", "marble", { gloss: 0.8 }), { step: 4 });
  // 광장 쪽: 돌기둥 사이의 높은 유리
  for (const [a, b] of [[-23, -13], [-13, -3], [3, 13], [13, 23], [-3, 3]]) { const low = a === -3 ? SITE.tall + 0.12 : 0.12; n.pane([a, F], [b, F], low, 11, { panes: a === -3 ? 3 : 4, open: 0.75 }); n.bar([a, F], [b, F], a === -3 ? low : 0, LH); for (const x of steps(a, b, 2.5)) n.box(x - 0.05, F, low, x + 0.05, F + 0.16, 11, BRONZE, { faces: "NEW" }); for (const h of a === -3 ? [low - 0.12] : [0, 3, 6.6]) n.box(a, F, h, b, F + 0.14, h + 0.12, BRONZE, { faces: "NTB", step: 3 }); }
  n.wall([-23, F], [23, F], 11, LH, TRAV); n.wall([-LX, F], [-23, F], 0, LH, TRAV); n.wall([23, F], [LX, F], 0, LH, TRAV); n.wall([LX, F], [LX, LY], 0, LH, TRAV); n.wall([-LX, LY], [-LX, F], 0, LH, TRAV);
  // 객석 쪽 벽: 1층 문 넷, 2층 문 둘
  const holes = (list, h, t) => list.map((x) => [LX - x - 1.1, LX - x + 1.1, h, h + t]).sort((a, b) => a[0] - b[0]); n.wall([LX, LY], [-LX, LY], 0, SPLIT, TRAV, holes(LOWER, 0, 2.5)); n.wall([LX, LY], [-LX, LY], SPLIT, LH, TRAV, holes(UPPER, TWO, 2.4));
  // 깊은 우물천장: 갈색 골과 사각 등
  n.flat(ring, LH, COFFER, { down: true, step: 3 }); for (const x of [-25, -15, -5, 5, 15, 25]) n.box(x - 0.45, F, LH - 0.8, x + 0.45, EDGE, LH, PALE, { faces: "EWB", step: 4 }); for (const y of [5.4]) n.box(-LX, y - 0.4, LH - 0.72, LX, y + 0.4, LH, PALE, { faces: "NSB", step: 4 });
  for (const x of [-20, -10, 0, 10, 20]) for (const y of [2.9, 8]) { n.flat(box4(x - 1.5, y - 0.8, x + 1.5, y + 0.8), LH - 0.02, GOLD, { down: true, step: 9 }); n.flat(box4(x - 1.3, y - 0.6, x + 1.3, y + 0.6), LH - 0.03, GLOW, { down: true, step: 9 }); }
  for (const x of [-20, 0, 20]) n.lamp(x, 5.4, LH - 1, { wide: 2, deep: 2, power: 13, warm: 0.6, show: false });
  for (const x of [-20, -10, 10, 20]) { n.box(x - 0.6, 4.8, 0, x + 0.6, 6, LH - 0.7, TRAV, { faces: "NSEW", stop: true, step: 3 }); n.box(x - 0.66, 4.74, 0, x + 0.66, 6.06, 0.2, BRONZE, { faces: "NSEWT" }); }
  for (const x of [-15, 0, 15]) chandelier(n, x, 5.4);
  upstairs(n); for (const s of [-1, 1]) flight(n, s);
  // 들어서면 마주 보이는 벽: 금빛 문살 판과 이름
  n.put(0, 13.98, 0, 180, () => { n.box(-3, 0, 0.9, 3, 0.08, 3.3, LATTICE, { faces: "NEWTB", step: 3 }); for (const [a, b, c, d] of [[-3.1, 0.8, 3.1, 0.95], [-3.1, 3.25, 3.1, 3.4], [-3.1, 0.8, -2.95, 3.4], [2.95, 0.8, 3.1, 3.4]]) n.box(a, 0, b, c, 0.14, d, GOLD, { faces: "NSEWTB" }); n.box(-2.1, 0.08, 1.7, 2.1, 0.12, 2.5, PLUM, { faces: "NEWTB" }); n.sign(0, 0.13, 2.1, 3.8, 0.56, "세종대극장", { ink: "#F0CF85", weight: 800 }); });
  // 물품보관소와 안내대
  for (const s of [-1, 1]) n.put(s * 10, 13.98, 0, 180, () => { n.box(-3, 0.06, 1.35, 3, 0.1, 2.9, skin("#3A2A1C", "grain"), { faces: "N" }); n.box(-3.1, 0, 0, 3.1, 1, 1.05, skin("#7A5B34", "grain", { gloss: 0.4 }), { faces: "NEW", stop: true }); n.box(-3.2, -0.02, 1.05, 3.2, 1.08, 1.12, PALE, { faces: "NEWT" }); n.sign(0, 0.12, 3.2, 3, 0.34, s < 0 ? "물품보관소" : "안내 · 매표", { ink: "#5A3A18", weight: 700 }); });
  LOWER.forEach((x, i) => frame(n, x, 0, 2.5, ["1층 왼쪽", "1층 가운데", "1층 가운데", "1층 오른쪽"][i])); UPPER.forEach((x) => frame(n, x, TWO, 2.4, x < 0 ? "2층 왼쪽" : "2층 오른쪽"));
  for (const x of [-24, 24]) n.put(x, 3, 0, x < 0 ? -90 : 90, () => { n.lathe(0, 0, [[0.42, 0], [0.42, 0.7], [0.36, 0.76], [0, 0.76]], PALE, { n: 20 }); D.plant(n, 1.6, 0.4); n.stop(box4(-0.4, -0.4, 0.4, 0.4), 1.2); });
  for (const x of [-19, -5, 5, 19]) n.lamp(x, 12.2, TWO - 0.75, { wide: 0.5, deep: 0.5, power: 5, warm: 0.75 }); for (const x of [-22, -7, 7, 22]) n.lamp(x, 12.4, LH - 0.1, { wide: 0.5, deep: 0.5, power: 6, warm: 0.75 });
  return room;
}
function frame(n, x, h, t, text) { n.put(x, LY, h, 180, () => { for (const e of [-1, 1]) n.box(e * 1.18 - 0.1, 0, 0, e * 1.18 + 0.1, 0.06, t + 0.12, GOLD, { faces: "NEW" }); n.box(-1.28, 0, t, 1.28, 0.06, t + 0.14, GOLD, { faces: "NEWTB" }); n.sign(0, 0.05, t + 0.38, 2.4, 0.28, text, { ink: "#4A2E14", weight: 700 }); }); }
function chandelier(n, x, y) { // 금빛 문살로 짠 등갓을 네 겹으로 포갠 샹들리에
  const h0 = 7.1; n.rod([x, y, h0 + 2.4], [x, y, LH - 0.7], 0.03, GOLD, { n: 6, cap: false });
  for (const [r, h, t] of [[1.5, h0 + 0.9, 0.5], [1.15, h0 + 0.35, 0.5], [0.75, h0 - 0.15, 0.45]]) { n.lathe(x, y, [[r, h], [r, h + t]], skin("#FFDF9E", "plain", { emit: 0.8 }), { n: 16 }); for (const e of [0, t]) n.lathe(x, y, [[r - 0.06, h + e - 0.03], [r + 0.05, h + e - 0.03], [r + 0.05, h + e + 0.03], [r - 0.06, h + e + 0.03]], GOLD, { n: 16 }); n.lathe(x, y, [[0, h], [r, h]], GLOW, { n: 16 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * Math.PI, c = Math.cos(a) * (r + 0.02), z = Math.sin(a) * (r + 0.02); n.rod([x + c, y + z, h], [x + c, y + z, h + t], 0.02, GOLD, { n: 3, cap: false }); } }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * Math.PI; n.rod([x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, h0 + 1.4], [x, y, h0 + 2.5], 0.015, GOLD, { n: 3, cap: false }); n.lathe(x + Math.cos(a) * 1.3, y + Math.sin(a) * 1.3, [[0, h0 + 0.5], [0.07, h0 + 0.62], [0, h0 + 0.86]], GLOW, { n: 6 }); }
  n.lamp(x, y, h0 - 0.25, { wide: 1, deep: 1, power: 5, warm: 0.85, show: false });
}
function bat(n) { // 날개를 편 박쥐. 제자리 +y를 본다
  const half = [[0, 0.17], [0.07, 0.1], [0.2, 0.2], [0.36, 0.12], [0.4, -0.06], [0.3, 0.0], [0.22, -0.1], [0.12, -0.04], [0, -0.18]]; for (const s of [1, -1]) { const o = n.dot([0, 0.03, 0], [0, 1, 0], 0, 0, GOLD), e = half.map(([x, h]) => n.dot([s * x, 0.02, h], [0, 1, 0], x, h, GOLD)); for (let i = 0; i + 1 < e.length; i++) s > 0 ? n.heap.face(o, e[i], e[i + 1]) : n.heap.face(o, e[i + 1], e[i]); }
}
function upstairs(n) { // 로비를 내려다보는 2층: 자주색 판과 금빛 박쥐, 가운데는 금빛 문살 창
  const ring = [[-LX, 12], [-24.4, 12], [-24.4, EDGE], [24.4, EDGE], [24.4, 12], [LX, 12], [LX, LY], [-LX, LY]]; n.deck([...ring.slice(0, 6), [LX, LY + 0.1], [-LX, LY + 0.1]], TWO); n.flat(ring, TWO, CARPET); n.flat(ring, TWO - 0.7, WHITE, { down: true });
  for (const [a, b] of [[[-24.4, EDGE], [24.4, EDGE]], [[24.4, 12], [24.4, EDGE]], [[-24.4, EDGE], [-24.4, 12]], [[-LX, 12], [-28.6, 12]], [[28.6, 12], [LX, 12]]]) n.bar(a, b, TWO - 0.7, TWO + 1.1);
  for (const s of [-1, 1]) { n.box(s * 24.4 - 0.05, EDGE, TWO - 0.72, s * 24.4 + 0.05, 12, TWO + 1, PLUM, { faces: "EW" }); n.box(-LX, 11.96, TWO - 0.72, LX, 12, TWO, PLUM, { faces: "S", step: 4 }); }
  n.put(0, EDGE, 0, 180, () => {
    n.box(-24.45, -0.1, TWO - 0.75, 24.45, 0, TWO + 0.42, PLUM, { faces: "NST", step: 3 }); for (const h of [TWO - 0.78, TWO + 0.36]) n.box(-24.5, -0.12, h, 24.5, 0.05, h + 0.09, GOLD, { faces: "NSTB", step: 5 });
    for (const x of steps(-24.4, 24.4, 1.63)) { n.box(x - 0.86, 0, TWO - 0.7, x - 0.78, 0.03, TWO + 0.36, GOLD, { faces: "NEW" }); n.put(x, 0, TWO - 0.16, 0, () => bat(n)); }
    for (const e of [-1, 1]) { n.rod([e * 8.4, -0.05, TWO + 1.06], [e * 24.4, -0.05, TWO + 1.06], 0.04, GOLD, { n: 6 }); n.sheet([e > 0 ? 24.4 : -8.4, -0.05, TWO + 0.5], [e > 0 ? 8.4 : -24.4, -0.05, TWO + 0.5], [e > 0 ? 8.4 : -24.4, -0.05, TWO + 0.98], [e > 0 ? 24.4 : -8.4, -0.05, TWO + 0.98], LATTICE, { step: 4 }); n.sheet([e > 0 ? 8.4 : -24.4, -0.06, TWO + 0.5], [e > 0 ? 24.4 : -8.4, -0.06, TWO + 0.5], [e > 0 ? 24.4 : -8.4, -0.06, TWO + 0.98], [e > 0 ? 8.4 : -24.4, -0.06, TWO + 0.98], LATTICE, { step: 4 }); }
    n.box(-8.4, -0.08, TWO + 0.45, 8.4, 0, TWO + 3, LATTICE, { faces: "NSEW", step: 3 }); for (const x of steps(-8.4, 8.4, 2.1)) n.box(x - 1.09, 0, TWO + 0.45, x - 1.01, 0.05, TWO + 3, GOLD, { faces: "NEW" }); n.box(-8.45, -0.1, TWO + 3, 8.45, 0.02, TWO + 3.9, PLUM, { faces: "NSEWTB", step: 3 }); for (const h of [TWO + 3, TWO + 3.82]) n.box(-8.5, -0.12, h, 8.5, 0.05, h + 0.09, GOLD, { faces: "NSTB", step: 5 }); for (const x of steps(-8.4, 8.4, 1.68)) n.put(x, 0.02, TWO + 3.46, 0, () => bat(n));
  });
}
function flight(n, s) { // 양 끝에서 굽어 오르는 계단: 흰 디딤판, 붉은 융단, 청동 문살 난간
  const P = [[17.2, 3.1], [21.4, 3.3], [25, 5.2], [26.5, 8.6], [26.5, 12.05]].map(([x, y]) => [s * x, y]), fine = [], far = [0], K = 80, U = 1.85, count = 40, up = TWO / count;
  for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let j = 0; j < 20; j++) { const t = j / 20; fine.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } fine.push(P[4]); for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const all = far[far.length - 1], at = (d) => { let i = 1; while (i < far.length - 1 && far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1]); return [0, 1].map((e) => fine[i - 1][e] + (fine[i][e] - fine[i - 1][e]) * t); }, path = run((d) => { const p = at(d), a = at(Math.max(0, d - 0.1)), b = at(Math.min(all, d + 0.1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: p[0], y: p[1], h: (d / all) * TWO, r: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; }, 0, all, K), off = (p, u, h) => [p.x + p.r[0] * u, p.y + p.r[1] * u, h];
  for (let k = 0; k < count; k++) { const a = path[k * 2], m = path[k * 2 + 1], b = path[k * 2 + 2], h = (k + 1) * up, ring = [off(a, U, 0), off(m, U, 0), off(b, U, 0), off(b, -U, 0), off(m, -U, 0), off(a, -U, 0)].map((p) => p.slice(0, 2)); for (const [u, v, sk] of [[U, 1.25, PALE], [1.25, -1.25, CARPET], [-1.25, -U, PALE]]) { n.sheet(off(a, u, h), off(b, u, h), off(b, v, h), off(a, v, h), sk); n.sheet(off(a, v, h - up), off(a, u, h - up), off(a, u, h), off(a, v, h), sk); } n.deck(ring, h); if (h < 2.4 && h > 0.3) n.stop(ring, h - 0.25, 0); }
  const few = path.filter((_, i) => i % 5 === 0); web(n, [few.map((p) => off(p, U, Math.max(0.01, p.h - 0.5))), few.map((p) => off(p, -U, Math.max(0.01, p.h - 0.5)))].reverse(), WHITE);
  for (const e of [1, -1]) {
    const rows = (l) => { const g = l.map(([o, v]) => few.map((p) => off(p, e * (U + o), Math.max(0, p.h + v)))); return e > 0 ? g : g.reverse(); }; web(n, rows([[0.1, -0.5], [0.1, 0.32], [-0.04, 0.32], [-0.04, 0]]), PALE);
    for (const o of [0.03, 0.02]) web(n, (o === 0.03) === (e > 0) ? [few.map((p) => off(p, e * (U + o), p.h + 0.36)), few.map((p) => off(p, e * (U + o), p.h + 0.95))] : [few.map((p) => off(p, e * (U + o), p.h + 0.95)), few.map((p) => off(p, e * (U + o), p.h + 0.36))], skin("#7A5E30", "tile", { gloss: 0.6, size: 0.18 }));
    for (let i = 1; i < few.length; i++) n.rod(off(few[i - 1], e * (U + 0.03), few[i - 1].h + 1), off(few[i], e * (U + 0.03), few[i].h + 1), 0.05, GOLD, { n: 6, cap: false });
    const f = few[0], curl = run((t) => { const a = t * 1.6 * Math.PI, r = 0.3 * (1 - t * 0.55); return [f.x - f.r[1] * -1 * 0 + f.r[0] * e * (U + 0.03 + 0.0), f.y + f.r[1] * e * (U + 0.03), 0.7 + Math.cos(a) * r, Math.sin(a) * r]; }, 0, 1, 7).map(([x, y, h, d]) => [x + f.r[1] * d, y - f.r[0] * d, h]); for (let i = 1; i < curl.length; i++) n.rod(curl[i - 1], curl[i], 0.05, GOLD, { n: 6, cap: false }); n.rod([curl[0][0], curl[0][1], 0], curl[0], 0.05, GOLD, { n: 6 }); // 난간 끝의 말린 꼴
    for (let i = 0; i + 1 < few.length; i++) { const [a, b] = [few[i], few[i + 1]]; n.stop([off(a, e * (U - 0.06), 0), off(a, e * (U + 0.12), 0), off(b, e * (U + 0.12), 0), off(b, e * (U - 0.06), 0)].map((p) => p.slice(0, 2)), a.h + 1.25, Math.max(0, a.h - 0.4)); }
  }
}

// ── 대극장 ──────────────────────────────────────────────────

const PIT = -3.4, DAIS = -2.3, ROOF = 20.4, OPEN = 12, MOUTH = 53.6, TOP = 8.4, DEEP_ = 69; // 맨 앞 바닥, 무대, 천장 속, 무대 입구의 반폭과 y와 위, 무대 안쪽 벽
const BODY = [[-25, BACK], [25, BACK], [25, 30], [15.4, MOUTH], [OPEN, MOUTH], [8.6, DEEP_], [-8.6, DEEP_], [-OPEN, MOUTH], [-15.4, MOUTH], [-25, 30]];
function bank(n, { r0, count, pitch = 0.97, h0, up, walk }) { // 무대를 감싼 한 층의 객석. r0는 맨 앞줄, h0는 그 바닥
  const ring = (line, s, t, k = 10) => n.lathe(0, O, line, s, { from: -t - 90, to: t - 90, n: k });
  for (let k = 0; k < count; k++) {
    const r = r0 + k * pitch, h = h0 + k * up, t = lim(r + 0.15), a = r - pitch + 0.15, b = r + 0.15, gap = (0.62 / r) / RAD, cuts = [-t + (0.35 / r) / RAD, -19, -7.5, 7.5, 19, t - (0.35 / r) / RAD];
    ring([[b, h + up], [b, h], [a, h]], FLOOR, t); if (walk) n.deck([...run((e) => pol(b + 0.04, e), -t - 1.5, t + 1.5, 10), ...run((e) => pol(a - 0.04, e), t + 1.5, -t - 1.5, 10)], h);
    for (let i = 0; i < 5; i++) { const p = cuts[i] + (i ? gap : 0), q = cuts[i + 1] - (i < 4 ? gap : 0); if (q - p > 1.2) D.row(n, run((e) => pol(r, e), p, q, i === 2 ? 3 : 2), h, { hex: "#B01E22", back: "#7A2E18", wide: 0.56, tall: 0.92, stop: walk }); }
  }
}
function balcony(n, { rf, hf, back, soffit }) { // 앞 난간과 밑면
  const t = lim(rf), ring = (line, s, k = 16) => n.lathe(0, O, line, s, { from: -t - 90, to: t - 90, n: k });
  ring([[rf + 0.3, hf], [rf + 0.3, hf + 0.86], [rf - 0.02, hf + 0.9], [rf - 0.1, hf + 0.5], [rf - 0.02, hf - 0.1], [rf + 0.25, hf - 0.55]], WOOD); ring([[rf - 0.11, hf + 0.56], [rf - 0.115, hf + 0.46]], GOLD); ring([[rf + 0.25, hf - 0.55], [rf + 6, soffit(rf + 6)], [55.5, soffit(55.5)]], WOOD);
  const tb = lim(55.5), rear = [[-25, BACK], [25, BACK], ...run((e) => pol(55.5, e), tb, -tb, 10)]; n.flat(rear, soffit(55.5), DARK, { down: true }); const tw = lim(54.55), top = [[-25, BACK], [25, BACK], ...run((e) => pol(54.55, e), tw, -tw, 10)]; n.flat(top, back, FLOOR);
  for (const e of steps(-t, t, 5)) { disc(n, [...pol(rf - 0.13, e), hf + 0.16], [-Math.sin(e * RAD), Math.cos(e * RAD), 0], 0.2, GOLD); disc(n, [...pol(rf + 3, e), soffit(rf + 3) - 0.09 + (soffit(rf + 3) - (hf - 0.55 + (soffit(rf + 6) - hf + 0.55) * 0.478)) * -1], down, 0.13, GLOW); }
  for (const r of [46, 52]) for (const e of steps(-lim(r), lim(r), 7)) disc(n, [...pol(r, e), soffit(r) - 0.03], down, 0.12, GLOW, 7);
  return top;
}
function hall(n) {
  const room = n.room("대극장", BODY, { floor: PIT, high: ROOF - PIT, dark: true }); n.step = 2.6;
  // 뒷벽과 옆벽
  const gap = (list, h, t) => list.map((x) => [x + 25 - 1.1, x + 25 + 1.1, h, h + t]); n.wall([-25, BACK], [25, BACK], 0, SPLIT, WOOD, gap(LOWER, 0, 2.5)); n.wall([-25, BACK], [25, BACK], SPLIT, ROOF, WOOD, gap(UPPER, TWO, 2.4));
  n.bar([-25, BACK], [25, BACK], PIT, -0.05); // 바닥 밑으로는 새지 않게 막는다
  const way = (x, h, t) => { n.wall([x - 1.1, BACK], [x - 1.1, LY], h, h + t, DARK); n.wall([x + 1.1, LY], [x + 1.1, BACK], h, h + t, DARK); n.flat(box4(x - 1.1, LY, x + 1.1, BACK), h + 0.003, CARPET); n.flat(box4(x - 1.1, LY, x + 1.1, BACK), h + t, DARK, { down: true }); n.deck(box4(x - 1.1, LY - 0.1, x + 1.1, BACK + 0.1), h); n.put(x, BACK, h, 0, () => { for (const e of [-1, 1]) n.box(e * 1.18 - 0.1, 0, 0, e * 1.18 + 0.1, 0.05, t + 0.1, GOLD, { faces: "NEW" }); n.sign(0, 0.04, t + 0.28, 0.5, 0.2, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 }); }); }; for (const x of LOWER) way(x, 0, 2.5); for (const x of UPPER) way(x, TWO, 2.4);
  n.wall([25, BACK], [25, 30], PIT, ROOF, WOOD); n.wall([25, 30], [15.4, MOUTH], PIT, ROOF, WOOD); n.wall([-15.4, MOUTH], [-25, 30], PIT, ROOF, WOOD); n.wall([-25, 30], [-25, BACK], PIT, ROOF, WOOD);
  // 1층: 뒤가 로비와 같은 높이이고 무대로 갈수록 내려간다
  const UP1 = -PIT / 28; bank(n, { r0: 28, count: 28, h0: PIT, up: UP1, walk: true });
  const tb = lim(54.34), rear = [[-25, BACK], [25, BACK], ...run((e) => pol(54.34, e), tb, -tb, 12)]; n.flat(rear, 0, FLOOR); n.deck([[-25, BACK - 0.1], [25, BACK - 0.1], ...run((e) => pol(54.28, e), tb, -tb, 12)], 0);
  const tf = lim(27.2), stage = run((e) => pol(22.5, e), 32.2, -32.2, 14), front = [...run((e) => pol(27.2, e), -tf, tf, 12), [15.4, MOUTH], [12, MOUTH], ...stage, [-12, MOUTH], [-15.4, MOUTH]]; n.flat(front, PIT, FLOOR);
  // 2층과 3층
  const S2 = (r) => 2.65 + ((r - 37) * 3.35) / 18.5, S3 = (r) => 9.3 + ((r - 41.5) * 4.2) / 14;
  bank(n, { r0: 38.3, count: 18, pitch: 0.95, h0: 3.2, up: 3.4 / 18, walk: true }); const mid = balcony(n, { rf: 37, hf: 3.2, back: TWO, soffit: S2 }); n.deck([[-25, BACK - 0.1], [25, BACK - 0.1], ...mid.slice(2).map(([x, y]) => [x * 1.01, y + 0.12])], TWO); { const t = lim(37); n.deck([...run((e) => pol(37.6, e), -t, t, 10), ...run((e) => pol(37, e), t, -t, 10)], 3.2); n.lathe(0, O, [[37.6, 3.2], [37.2, 3.2]], FLOOR, { from: -t - 90, to: t - 90, n: 12 }); const rail = run((e) => pol(37.15, e), -t, t, 10); for (let i = 0; i < 10; i++) n.bar(rail[i], rail[i + 1], 2.6, 4.25); }
  bank(n, { r0: 42.8, count: 13, h0: 9.9, up: 4.4 / 13, walk: false }); balcony(n, { rf: 41.5, hf: 9.9, back: 14.3, soffit: S3 }); { const t = lim(41.5); n.lathe(0, O, [[42, 9.9], [41.7, 9.9]], FLOOR, { from: -t - 90, to: t - 90, n: 12 }); }
  // 천장: 무대에서 뒤로 물결치며 높아지는 주황빛 나무판 여섯과 촘촘한 작은 등
  n.flat(BODY.slice(0, 4).concat([[-15.4, MOUTH], [-25, 30]]), ROOF, BLACK, { down: true, step: 5 });
  for (let k = 0; k < 6; k++) { const r0 = 19.5 + k * 6.1, h0 = 15.4 + k * 0.62, t = lim(r0 + 3) + 1.5, at = (r) => h0 - 0.2 + 0.9 * (Math.abs(r - r0 - 3.1) / 3.1) ** 2.4; n.lathe(0, O, [0, 0.35, 1.2, 3.1, 5, 6, 6.35].map((d) => [r0 + d, at(r0 + d) + (d ? 0 : 0.3)]), CEIL, { from: -t - 90, to: t - 90, n: 14 }); for (const d of [1.5, 4.6]) for (const e of steps(-t + 3, t - 3, ((d < 2 ? 2.7 : 3.1) / r0) / RAD)) disc(n, [...pol(r0 + d, e), at(r0 + d) - 0.03], down, 0.11, GLOW, 6); }
  for (const [r, l, h, p] of [[24, [-28, 0, 28], 14, 34], [32, [-24, 0, 24], 15, 40], [40, [-20, 0, 20], 16, 34], [50, [-14, 14], 17.6, 16]]) for (const e of l) n.lamp(...pol(r, e), h, { wide: 1.2, deep: 1.2, power: p, warm: 0.85, show: false });
  for (const e of [-20, 0, 20]) { n.lamp(...pol(47, e), 3.7, { wide: 0.6, deep: 0.6, power: 11, warm: 0.85, show: false }); n.lamp(...pol(49, e), 10.9, { wide: 0.6, deep: 0.6, power: 9, warm: 0.85, show: false }); } n.lamp(0, 42, 6, { wide: 2, deep: 2, power: 16, warm: 0.85, up: true, show: false });
  blocks(n); organ(n); theatre(n, stage);
  return room;
}
function blocks(n) { // 옆벽에 들쭉날쭉 붙은 네모난 나무 덩이
  const r = dice(1978), len = Math.hypot(9.6, 23.6), turn = Math.atan2(23.6, -9.6) / RAD; for (const s of [1, -1]) n.put(s > 0 ? 25 : -15.4, s > 0 ? 30 : MOUTH, 0, s > 0 ? turn : -turn, () => {
    const u = (l) => (s > 0 ? l : len - l); // l은 뒤에서 무대 쪽으로 잰 길이
    for (let l = 2.4; l < (s > 0 ? 13.4 : 22); l += 1.5) for (let h = 5.2; h < 15; h += 1.35) { if (l < 7 && h > 7.4 && h < 11.5) continue; if (r() < 0.42) continue; const w = 0.62 + r() * 0.3, t = 0.5 + r() * 0.35, d = 0.2 + r() * 0.85, x = u(l + r() * 0.4), z = h + r() * 0.4; n.box(x - w, 0, z - t, x + w, d, z + t, r() < 0.5 ? WOOD2 : WOOD, { faces: "NEWTB", step: 3 }); }
    if (s < 0) { n.box(u(23.4), 0, 1.2, u(14), 0.9, 1.9, WOOD2, { faces: "NEWTB" }); }
    for (const l of [16, 20]) n.box(u(l) - 0.9, 0, PIT, u(l) + 0.9, 0.06, PIT + 2.3, DARK, { faces: "NEWT" });
  });
}
function organ(n) { // 오른쪽 벽: 붉은 턱 위에 선 파이프오르간. 높이가 물결치는 은빛 관이 세 무리로 선다
  const turn = Math.atan2(23.6, -9.6) / RAD; n.put(25, 30, 0, turn, () => {
    const a = 14.2, b = 24.4, base = 2; n.box(a - 0.3, 0, base - 0.75, b + 0.3, 2, base, WOOD2, { faces: "NEWTB" }); n.box(a, 0, base, b, 0.5, 15.2, skin("#2B1A12", "ribs"), { faces: "NEW", step: 4 }); n.box(a - 0.3, 0, base + 1.05, a, 1.7, 14.4, WOOD, { faces: "NEWT", step: 4 }); n.box(b, 0, base, b + 0.3, 1.7, 14.4, WOOD, { faces: "NEWT", step: 4 });
    const pipe = (x, y, h, len, r) => { n.lathe(x, y, [[0.03, h], [r, h + 0.55], [r, h + len]], TIN, { n: 8 }); n.box(x - r * 0.55, y + r * 0.93, h + 0.75, x + r * 0.55, y + r * 1.03, h + 0.95, BLACK, { faces: "N" }); };
    for (let i = 0; i < 11; i++) { const e = Math.abs(i - 5) / 5; pipe(a + 0.75 + i * 0.36, 1.35 - e * 0.35, base + 0.5, 6 + 4.4 * (1 - e) ** 1.4, 0.16); } for (let i = 0; i < 9; i++) { const e = i / 8; pipe(a + 4.95 + i * 0.3, 1.0 + 0.25 * Math.sin(e * Math.PI), base + 1.6, 3.6 + 1.6 * Math.abs(e - 0.5) * 2, 0.13); } for (let i = 0; i < 11; i++) { const e = Math.abs(i - 5) / 5; pipe(a + 7.55 + i * 0.25, 1.35 - e * 0.35, base + 0.5, 8.2 + 3 * (1 - e) ** 1.2, 0.115); }
    for (let i = 0; i < 18; i++) pipe(a + 0.6 + i * 0.54, 0.75, base + 4.6, 4.2 + 1.5 * Math.sin(i * 0.7) + (i % 2) * 0.4, 0.11);
    for (let i = 0; i < 10; i++) n.rod([a + 5 + i * 0.27, 1.0, base + 7.6], [a + 5 + i * 0.27, 2.1, base + 7.75 + Math.abs(i - 4.5) * 0.05], 0.06, GOLD, { n: 6 }); // 앞으로 누운 나팔관
    for (const h of [base + 0.45, base + 1.55]) n.box(a, 0.5, h - 0.12, b, 1.6, h, WOOD, { faces: "NTB" });
    n.lamp((a + b) / 2, 5, 9, { wide: 0.6, deep: 0.6, power: 9, warm: 0.8, show: false });
  });
}
function theatre(n, lip) { // 무대: 밝은 나무로 짠 음향벽 속의 연주 자리
  const H1 = 6.4, floor = [[-OPEN, MOUTH], ...[...lip].reverse(), [OPEN, MOUTH], [8.6, DEEP_], [-8.6, DEEP_]]; n.flat(floor, DAIS, BOARDS); n.deck(floor, DAIS); const g = [...lip].reverse(); for (let i = 0; i + 1 < g.length; i++) n.wall(g[i + 1], g[i], PIT, DAIS, DARK, [], { stop: false }); g.slice(1, -1).forEach((p, i) => n.bar(g[i], g[i + 1], PIT, DAIS - 0.1));
  n.sheet([8.6, DEEP_, DAIS], [OPEN, MOUTH, DAIS], [OPEN, MOUTH, TOP], [8.6, DEEP_, H1], SHELL); n.sheet([-OPEN, MOUTH, DAIS], [-8.6, DEEP_, DAIS], [-8.6, DEEP_, H1], [-OPEN, MOUTH, TOP], SHELL); n.sheet([-8.6, DEEP_, DAIS], [8.6, DEEP_, DAIS], [8.6, DEEP_, H1], [-8.6, DEEP_, H1], SHELL); n.sheet([-OPEN, MOUTH, TOP], [-8.6, DEEP_, H1], [8.6, DEEP_, H1], [OPEN, MOUTH, TOP], SHELL);
  n.bar([OPEN, MOUTH], [8.6, DEEP_], DAIS, TOP); n.bar([8.6, DEEP_], [-8.6, DEEP_], DAIS, TOP); n.bar([-8.6, DEEP_], [-OPEN, MOUTH], DAIS, TOP);
  for (const s of [1, -1]) for (const t of [0.3, 0.62]) { const x = s * (OPEN - 3.4 * t - 0.05), y = MOUTH + 15.4 * t; n.put(x, y, 0, s > 0 ? 102.4 : -102.4, () => { n.box(-0.6, 0, DAIS, 0.6, 0.03, DAIS + 2.3, DARK, { faces: "N" }); }); } for (const t of [0.25, 0.5, 0.75]) { const y = MOUTH + 15.4 * t, w = OPEN - 3.4 * t, h = TOP - 2 * t; n.box(-w, y - 0.1, h - 0.25, w, y + 0.1, h, GLOW, { faces: "B" }); }
  // 무대 입구의 벽과 그 위의 검은 띠
  for (const s of [1, -1]) { const a = s * 15.4, b = s * OPEN; s > 0 ? n.wall([a, MOUTH], [b, MOUTH], PIT, ROOF, WOOD) : n.wall([b, MOUTH], [a, MOUTH], PIT, ROOF, WOOD); } n.wall([OPEN, MOUTH], [-OPEN, MOUTH], TOP, 12.6, BLACK, [], { stop: false }); n.wall([OPEN, MOUTH], [-OPEN, MOUTH], 12.6, ROOF, CEIL, [], { stop: false }); n.box(-OPEN - 0.3, MOUTH - 0.25, DAIS, -OPEN, MOUTH, TOP + 0.3, SHELL, { faces: "SEW" }); n.box(OPEN, MOUTH - 0.25, DAIS, OPEN + 0.3, MOUTH, TOP + 0.3, SHELL, { faces: "SEW" }); n.box(-OPEN, MOUTH - 0.25, TOP, OPEN, MOUTH, TOP + 0.3, SHELL, { faces: "SB", step: 4 });
  // 양옆에서 무대로 오르는 계단
  for (const s of [1, -1]) { for (let k = 0; k < 5; k++) { const y = 50.4 + k * 0.32, h = PIT + (k + 1) * 0.22, b = k < 4 ? y + 0.32 : MOUTH, x0 = s > 0 ? 12.3 : -14.6, x1 = s > 0 ? 14.6 : -12.3; n.box(x0, y, PIT, x1, b, h, k < 4 ? DARK : BOARDS, { faces: "SEWT" }); n.deck(box4(Math.min(x0, s > 0 ? 11.4 : x0), y, Math.max(x1, s > 0 ? x1 : -11.4), b + 0.02), h); } }
  // 피아노와 보면대, 연주 의자
  n.put(-1.2, 55.4, DAIS, 0, () => { const P = [[-0.75, -1.4], [0.75, -1.4], [0.75, 0.1], [0.45, 0.7], [0.1, 1.2], [-0.35, 1.45], [-0.75, 1.35]]; n.flat(P, 1.02, skin("#0E0D0D", "plain", { gloss: 0.95 })); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; n.sheet([...q, 0.66], [...p, 0.66], [...p, 1.02], [...q, 1.02], skin("#0E0D0D", "plain", { gloss: 0.95 })); n.sheet([...p, 0.66], [...q, 0.66], [...q, 1.02], [...p, 1.02], skin("#0E0D0D", "plain", { gloss: 0.95 })); }); n.sheet([-0.75, -1.4, 1.04], [-0.75, 1.35, 1.04], [-1.0, 1.35, 1.95], [-1.0, -1.1, 1.95], skin("#0E0D0D", "plain", { gloss: 0.95 })); n.sheet([-0.75, 1.35, 1.04], [-0.75, -1.4, 1.04], [-1.0, -1.1, 1.95], [-1.0, 1.35, 1.95], skin("#0E0D0D", "plain", { gloss: 0.95 })); n.box(-0.7, -1.62, 0.66, 0.7, -1.4, 0.74, WHITE, { faces: "SEWTB" }); for (const [x, y] of [[-0.6, -1.2], [0.6, -1.2], [-0.4, 1]]) n.rod([x, y, 0], [x, y, 0.66], 0.05, BLACK, { n: 6 }); n.stop(P, 1.1); n.box(-0.45, -2.35, 0.42, 0.45, -1.95, 0.5, BLACK, { faces: "NSEWTB", stop: true }); });
  for (const [r, k] of [[3.4, 5], [5, 7], [6.6, 9]]) for (let i = 0; i < k; i++) { const t = -75 + (150 * i) / (k - 1), x = Math.sin(t * RAD) * r, y = 57.6 + Math.cos(t * RAD) * r; n.box(x - 0.2, y - 0.2, DAIS + 0.42, x + 0.2, y + 0.2, DAIS + 0.47, BLACK, { faces: "NSEWT" }); n.put(x, y, DAIS, -t, () => { n.box(-0.2, 0.18, 0.47, 0.2, 0.22, 0.88, BLACK, { faces: "NSEWT" }); n.sheet([0.22, -0.6, 1.0], [-0.22, -0.6, 1.0], [-0.22, -0.78, 1.28], [0.22, -0.78, 1.28], BLACK); }); }
  for (const [x, y] of [[-5, 57], [5, 57], [0, 63]]) n.lamp(x, y, 6.2, { wide: 1.6, deep: 0.4, power: 17, warm: 0.75, show: false });
}

export function build(n) {
  const a = lobby(n), b = hall(n); n.link(a, b, 20);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.7, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
