// 예술의전당 오페라하우스 안: 기둥 회랑의 유리문에서 둥근 로비를 지나 오페라극장 1층의 맨 뒤로 들어선다.
// 1층 세 구획, 말굽꼴로 감싼 2~4층, 계단처럼 물러나는 옆 박스석은 예술의전당이 공개한 좌석 배치도와 사진을 보고 지었다.
// 문은 겉모습의 바깥 기둥 둘 사이(가운데에서 196.4도)에 낸다. 앞으로 좌우 1.7m가 비어 광장에서 문이 바로 보인다.
// 로비는 건물의 가운데 C(0, YC)를, 객석은 무대 앞의 한 점 P(0, YP)를 가운데로 돈다. 객석의 자리는 [오른쪽 x, 무대에서 객석 쪽으로 d]로 적는다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae2";
import * as D from "./tour-decor.js?v=20261227bangbae2";

export const SITE = {
  name: "예술의전당 오페라하우스", short: "오페라극장", at: [1701.19, -3015.6], n: [-0.9593, -0.2823], h: 50.9, wide: 6, tall: 2.9, porch: 7,
  sure: "실제: 1층 세 구획 24줄과 옆 테라스석, 말굽꼴 2·3·4층, 층마다 셋씩 물러나는 박스석(공개된 좌석 배치도), 주황빛 나무벽과 아치문, 둥근 등이 박힌 크림색 난간, 파란 의자, 해 모양 등이 달린 둥근 천장(공식 사진). 어림: 길이와 높이, 붉은 막과 무대 안, 로비와 계단의 모습",
};

const YC = 44.63, YP = 57, RAD = Math.PI / 180;
const at = (r, f) => [Math.sin(f * RAD) * r, YC - Math.cos(f * RAD) * r]; // 건물 가운데에서 r, 문에서 오른쪽으로 f도
const pol = (r, t) => [Math.sin(t * RAD) * r, YP - Math.cos(t * RAD) * r]; // 무대 앞 점에서 r, 객석 가운데에서 오른쪽으로 t도
const P = (x, d) => [x, YP - d];
const run = (f, a, b, k) => Array.from({ length: k + 1 }, (_, i) => f(a + ((b - a) * i) / k));
const mirror = (list) => list.map(([x, ...rest]) => [-x, ...rest]).reverse(); // 왼쪽. 차례를 뒤집어 안쪽을 보게 한다

const RED = skin("#A8401F", "grain", { gloss: 0.3 }), DEEP = skin("#7A2A17", "grain", { gloss: 0.3 }), GOLD = skin("#CDB78A", "stone", { gloss: 0.25 }), CREAM = skin("#D9C7A2", "plain", { gloss: 0.2 }), DIM = skin("#2A1712"), SLAT = skin("#7E2C18", "ribs", { gloss: 0.2 });
const FLOOR = skin("#8F5733", "plank", { gloss: 0.3, size: 0.12 }), AISLE = skin("#A8633A", "plank", { gloss: 0.3, size: 0.12 }), CARPET = skin("#6E2A20", "rug"), VELVET = skin("#A3141B", "cloth"), FRINGE = skin("#C99B45", "metal", { gloss: 0.5 });
const GLOW = skin("#FFE2B0", "plain", { emit: 0.85 }), BULB = skin("#FFF0D2", "plain", { emit: 1 }), COVE = skin("#FF8A55", "plain", { emit: 0.55 }), SOFFIT = skin("#A14628", "grain", { gloss: 0.2, emit: 0.05 }), BLACK = skin("#191717", "plain", { gloss: 0.25 }), BOARDS = skin("#2B2522", "plank", { gloss: 0.45, size: 0.14 });
const MARBLE = skin("#D3C6B0", "marble", { gloss: 0.72, size: 1 }), LIME = skin("#DACDB6", "stone", { gloss: 0.2 }), WHITE = skin("#F1ECE2"), BRASS = skin("#B08A4C", "metal", { gloss: 0.65 }), IRON = skin("#4A4640", "metal", { gloss: 0.6 });

// 점들의 그물. grid[j][i] = [x, y, 높이]이고 (i쪽)×(j쪽)이 보이는 쪽이다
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
function disc(n, [x, y, h], m, r, s, k = 10) {
  const u = Math.abs(m[2]) > 0.9 ? [1, 0, 0] : [-m[1], m[0], 0], l = Math.hypot(...u), a = u.map((e) => e / l), b = [m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0]], o = n.dot([x, y, h], m, 0, 0, s);
  const e = Array.from({ length: k }, (_, i) => { const t = (i / k) * Math.PI * 2, c = Math.cos(t) * r, z = Math.sin(t) * r; return n.dot([x + a[0] * c + b[0] * z, y + a[1] * c + b[1] * z, h + a[2] * c + b[2] * z], m, c, z, s); });
  for (let i = 0; i < k; i++) n.heap.face(o, e[i], e[(i + 1) % k]);
}
const turnOf = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const down = [0, 0, -1];

// ── 로비 ────────────────────────────────────────────────────

const TALL = 12, FRONT = 5.3, LOW = 4.6, UP = 5.3, R1 = 32.4, R2 = 33.4; // 트인 곳의 천장, 유리 쪽 천장, 2층 밑의 천장, 2층 바닥, 객석 뒷벽의 안팎
const TH = [-38.07, -31, -24, -17.5, -11, -5, 5, 11, 17.5, 24, 31, 38.07], OUTER = TH.map((t) => pol(R2, t)); // 뒷벽이 꺾이는 각도
const GATES = [3, 4, 6, 7], HIGH = [3, 7]; // 1층 뒷문이 난 조각, 2층 문이 난 조각
const doorIn = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [l / 2 - w / 2, l / 2 + w / 2]; };

const SPLIT = 3.6; // 1층 문과 2층 문이 위아래로 난 벽은 나눠 세운다
function holed(n, a, b, k, low, high) { n.wall(a, b, low, SPLIT, RED, GATES.includes(k) ? [[...doorIn(a, b, 2), 0, 2.5]] : []); n.wall(a, b, SPLIT, high, RED, HIGH.includes(k) ? [[...doorIn(a, b, 1.9), UP, UP + 2.4]] : []); }

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.24;
  n.flat([[-W - 0.2, 0], [W + 0.2, 0], [W + 0.2, t], [-W - 0.2, t]], 0, MARBLE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, BRASS, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], IRON); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], IRON); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], IRON);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); n.bar([e * W, t], [e * (W + 0.2), t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.box(-W - 0.2, 0.18, T, W + 0.2, 0.3, T + 0.16, IRON, { faces: "NSTB" });
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

const EDGE = 56, FACE = [-56, -48.6, -41.2, -33.8, -26.4, -19, -11.5, 0, 0, 9.6, 17.4, 25.1, 32.8, 40.5, 48.2, 56].map((f) => at(44.4, f)); FACE[7] = [-3.2, 0.24]; FACE[8] = [3.2, 0.24]; // 바깥쪽 벽: 겉에서 유리인 다섯 칸(-26.4~9.6도)만 유리이고 나머지는 돌

function lobby(n) {
  const ring = [...FACE, ...[...OUTER].reverse()], hall = n.room("오페라하우스 로비", ring, { high: TALL });
  n.step = 1.8;
  n.flat(ring, 0, MARBLE); door(n);
  for (const [r, w] of [[36.2, 0.5], [29.2, 0.35]]) n.lathe(0, YC, [[r + w, 0.004], [r, 0.004]], skin("#8A5B45", "marble", { gloss: 0.7, size: 1 }), { n: 24, from: -90 - EDGE, to: -90 + EDGE }); // 바닥의 붉은 돌 띠
  for (let i = 0; i + 1 < FACE.length; i++) {
    const a = FACE[i], b = FACE[i + 1], long = Math.hypot(b[0] - a[0], b[1] - a[1]), low = i === 7 ? SITE.tall + 0.16 : 0.12;
    if (i < 4 || i > 8) { n.wall(a, b, 0, FRONT, LIME); continue; }
    n.pane(a, b, low, FRONT, { panes: 3, open: 0.8 }); n.bar(a, b, i === 7 ? low : 0, FRONT);
    n.put(...a, 0, turnOf(a, b), () => { for (let j = 0; j <= 3; j++) { const x = (long * j) / 3; n.box(x - 0.05, 0.01, low, x + 0.05, 0.16, FRONT, IRON, { faces: "NEW" }); } for (const h of i === 7 ? [] : [0, 2.95]) n.box(0, 0.01, h, long, 0.13, h + 0.12, IRON, { faces: "NTB" }); });
  }
  // 천장: 유리 쪽은 낮고 가운데는 3층 높이로 트인다
  const RIM = 36.5, arc = run((f) => at(RIM, f), -EDGE, EDGE, 24);
  n.flat([...FACE, ...[...arc].reverse()], FRONT, WHITE, { down: true }); n.flat([...arc, ...[...OUTER].reverse()], TALL, CREAM, { down: true });
  n.lathe(0, YC, [[RIM, TALL], [RIM, 9.2], [RIM, FRONT]], LIME, { n: 24, from: -90 - EDGE, to: -90 + EDGE }); for (let i = 0; i < 24; i += 3) n.bar(arc[i], arc[i + 3], FRONT, TALL);
  n.lathe(0, YC, [[RIM - 0.02, 9.3], [RIM - 0.02, 9.12]], GLOW, { n: 24, from: -90 - EDGE, to: -90 + EDGE });
  for (const s of [1, -1]) { const a = at(44.4, s * EDGE), b = OUTER[s > 0 ? 11 : 0], c = at(RIM, s * EDGE); s > 0 ? (n.wall(a, c, 0, FRONT, LIME), n.wall(c, b, 0, TALL, LIME)) : (n.wall(c, a, 0, FRONT, LIME), n.wall(b, c, 0, TALL, LIME)); }
  // 객석을 감싼 붉은 나무벽
  for (let i = 10; i >= 0; i--) { holed(n, OUTER[i + 1], OUTER[i], i, 0, TALL); }
  for (const f of [-44, -26, 26, 44, -9, 9]) { const [x, y] = at(RIM, f); n.lathe(x, y, [[0.78, 0], [0.78, 0.4], [0.55, 0.5], [0.55, LOW], [0.72, FRONT - 0.3], [0.72, FRONT]], LIME, { n: 14 }); n.stop(run((t) => [x + Math.cos(t) * 0.62, y + Math.sin(t) * 0.62], 0, Math.PI * 1.75, 7), FRONT); }
  for (const f of [-45, -27, -9, 9, 27, 45]) n.lamp(...at(40.4, f), FRONT - 0.02, { wide: 0.7, deep: 0.7, power: 12, warm: 0.78 });
  for (const f of [-42, -14, 14, 42]) n.lamp(...at(33, f), TALL - 0.02, { wide: 0.6, deep: 0.6, power: 38, warm: 0.8 });
  gallery(n, hall); furnish(n);
}

const GF = 28.5, GA = 28; // 2층 로비의 앞 끝과 양끝의 각도
function gallery(n, hall) { // 로비를 내려다보는 2층과 양쪽 계단
  const count = 32, deep = 0.303, in_ = [at(21.97, -GA), ...OUTER.slice(3, 9), at(21.97, GA)], lip = run((f) => at(GF, f), -GA, GA, 10), ring = [...lip, ...[...in_].reverse()], room = n.room("2층 로비", ring, { floor: UP, high: TALL - UP });
  n.link(hall, room, 70);
  n.flat(ring, UP, MARBLE); n.deck([...run((f) => at(GF, f), -GA - 0.2, GA + 0.2, 10), ...[...in_].reverse().map(([x, y]) => [x * 1.01, y + 0.06])], UP);
  n.in(hall);
  n.flat(ring, LOW, WHITE, { down: true });
  n.lathe(0, YC, [[GF - 0.25, LOW], [GF, LOW + 0.12], [GF, UP + 0.02], [GF - 0.12, UP + 0.14]], GOLD, { n: 20, from: -90 - GA, to: -90 + GA });
  for (let i = 0; i < 10; i++) { const [a, b] = [lip[i], lip[i + 1]].map(([x, y]) => [x * 0.997, y + 0.09]); n.clear(a, b, UP + 0.12, UP + 1.0, "#B6C6C4"); n.rod([...a, UP + 1.04], [...b, UP + 1.04], 0.035, BRASS, { n: 6, cap: false }); n.bar(a, b, UP - 0.4, UP + 1.06); }
  for (const s of [-1, 1]) {
    const e = [s * Math.cos(GA * RAD), Math.sin(GA * RAD)], foot = at(25.9, s * GA), L = count * deep;
    n.put(foot[0] + e[0] * L, foot[1] + e[1] * L, 0, s * (90 + GA), () => {
      D.stairs(n, { wide: 2.6, count, up: UP / count, deep, skinOf: MARBLE });
      const t = 0.42; n.sheet([1.3, 0.4, 0], [-1.3, 0.4, 0], [-1.3, L, UP - t], [1.3, L, UP - t], WHITE, { step: 2 });
      for (const k of [-1, 1]) { const x = k * 1.3, q = [[x, 0, 0], [x, 0.6, 0], [x, L, UP - t], [x, L, UP + 0.12], [x, 0, 0.14]]; n.sheet(...(k > 0 ? [q[1], q[2], q[3], q[4]] : [q[4], q[3], q[2], q[1]]), GOLD); }
    });
    for (const [p, q] of [[21.97, 24.5], [27.3, GF]]) { const a = at(p, s * GA), b = at(q, s * GA); n.sheet(...(s > 0 ? [[...a, LOW], [...b, LOW]].reverse() : [[...a, LOW], [...b, LOW]]), ...(s > 0 ? [[...a, UP + 0.12], [...b, UP + 0.12]] : [[...b, UP + 0.12], [...a, UP + 0.12]]), GOLD); n.rod([...a, UP + 1.04], [...b, UP + 1.04], 0.035, BRASS, { n: 6 }); n.clear(a, b, UP + 0.12, UP + 1, "#B6C6C4"); n.bar(a, b, UP - 0.4, UP + 1.06); }
  }
  for (const f of [-18, 0, 18]) n.lamp(...at(25, f), LOW - 0.02, { wide: 0.7, deep: 0.4, power: 5, warm: 0.82 });
  HIGH.forEach((k) => { const a = OUTER[k + 1], b = OUTER[k]; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, UP, turnOf(a, b), () => { frame(n, 1.9, 2.4); n.sign(0, 0.03, 2.75, 1.9, 0.28, k < 5 ? "2층 A · B" : "2층 B · C", { ink: "#FBEFD9" }); }); });
}
function frame(n, w, t) { for (const e of [-1, 1]) n.box(e * (w / 2 + 0.06) - 0.07, 0, 0, e * (w / 2 + 0.06) + 0.07, 0.06, t + 0.13, BRASS, { faces: "NEW" }); n.box(-w / 2 - 0.13, 0, t, w / 2 + 0.13, 0.06, t + 0.13, BRASS, { faces: "NEWTB" }); }

function furnish(n) {
  n.put(...at(GF + 0.03, 0), 0, 180, () => n.sign(0, 0, UP - 0.33, 7.4, 0.46, "오페라극장  OPERA THEATER", { ink: "#4A2A18", weight: 700 }));
  GATES.forEach((k, i) => { const a = OUTER[k + 1], b = OUTER[k]; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, turnOf(a, b), () => { frame(n, 2, 2.5); n.sign(0, 0.03, 2.88, 2, 0.28, ["1층 A", "1층 A · B", "1층 B · C", "1층 C"][i], { ink: "#FBEFD9" }); }); });
  // 트인 곳에 매단 둥근 등
  const [cx, cy] = at(32.6, 0); for (const [r, h] of [[2.5, 8.2], [1.7, 8.9], [0.9, 9.6]]) { n.lathe(cx, cy, [[r, h], [r + 0.12, h + 0.05], [r + 0.12, h + 0.3], [r, h + 0.35]], BRASS, { n: 28 }); n.lathe(cx, cy, [[r - 0.12, h + 0.02], [r, h]], GLOW, { n: 28 }); n.lathe(cx, cy, [[r - 0.02, h + 0.34], [r - 0.02, h]], GLOW, { n: 28 }); for (const t of [0, 120, 240]) n.rod([cx + Math.cos(t * RAD) * r, cy + Math.sin(t * RAD) * r, h + 0.3], [cx, cy, TALL], 0.01, BRASS, { n: 4, cap: false }); }
  n.lamp(cx, cy, 8.1, { wide: 2, deep: 2, power: 22, warm: 0.85, show: false }); n.lamp(cx, cy, 9.8, { wide: 0.6, deep: 0.6, power: 6, warm: 0.85, up: true, show: false });
  for (const s of [-1, 1]) {
    const f = s < 0 ? -30.1 : 28.9; n.put(...at(44.3, f), 0, f, () => { if (s < 0) { D.reception(n, { wide: 5, hex: "#7E4A2C" }); n.sign(0, 0.05, 2.9, 2.6, 0.38, "매표소 · 안내", { ink: "#4A3423" }); } else for (const x of [-2, 0, 2]) D.picture(n, 1.4, 2, 0.8, (x + 4) / 9, "#3A2C22"); });
    const a = at(44.4, s * EDGE), b = at(36.5, s * EDGE); n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, s > 0 ? turnOf(a, b) : turnOf(b, a), () => { n.sign(0, 0.03, 3.4, 4.6, 0.4, s < 0 ? "토월극장" : "자유소극장", { ink: "#4A3423" }); for (const x of [-1.3, 1.3]) D.picture(n, 1.5, 2.1, 0.75, 0.3 + s * 0.2 + x * 0.1, "#3A2C22"); });
    for (const f of [15, 34]) n.put(...at(40.5, s * f), 0, s * f, () => { n.soft(-1.2, -0.4, 0.16, 1.2, 0.4, 0.45, 0.08, skin("#8E2F25", "cloth"), { under: true, stop: true }); n.box(-1, -0.3, 0, 1, 0.3, 0.16, BLACK, { faces: "NSEW" }); });
  }
}
// ── 객석의 벽과 1층 ─────────────────────────────────────────

const PIT = -4.6, DAIS = -2, ROOF = 16.6, WIDE = 15.7, RF = 22.2; // 오케스트라 자리의 바닥, 무대, 천장의 가장자리, 1층의 반폭, 위층 난간의 반지름
const NEAR = [10.8, 2.2], side = (d) => NEAR[0] + ((WIDE - NEAR[0]) * (d - NEAR[1])) / (WIDE - NEAR[1]); // 무대 쪽으로 좁아드는 옆벽
const TI = [-45, -38.07, -31, -24, -17.5, -11, -5, 5, 11, 17.5, 24, 31, 38.07, 45], INNER = TI.map((t) => pol(R1, t));
const rowAt = (k) => 8.2 + (k - 1) * 0.95, rowH = (k) => -0.13 * (24 - k), bow = (d, x) => P(x, d - (x * x) / 60); // 줄은 무대를 감싸게 조금 휜다
const seatRow = (n, path, h, stop = true) => D.row(n, path, h, { hex: "#46559C", back: "#9A5230", wide: 0.55, tall: 0.88, stop });
const LEDGE = 11.5; // 옆 테라스석의 앞 끝

function arch(n, w, t, { s = DIM, rim = GOLD, step = 0 } = {}) { // 벽에 난 아치문. 앞은 +y
  const k = 8, line = (o) => [[w / 2 + o, 0], ...run((a) => [Math.cos(a) * (w / 2 + o), t - w / 2 + Math.sin(a) * (w / 2 + o)], 0, Math.PI, k), [-w / 2 - o, 0]], a = line(0), b = line(0.13), dot = ([x, h], y, m) => n.dot([x, y, h + step], [0, 1, 0], x, h, m);
  const e = a.map((p) => dot(p, 0.02, s)); for (let i = 1; i + 1 < e.length; i++) n.heap.face(e[0], e[i + 1], e[i]);
  const p = a.map((q) => dot(q, 0.04, rim)), q = b.map((r) => dot(r, 0.04, rim)); for (let i = 0; i + 1 < p.length; i++) n.heap.quad(p[i], p[i + 1], q[i + 1], q[i]);
}

function walls(n) {
  // 뒷벽: 1층과 위층이 한 벽이다. 2층 문 둘과 1층 문 넷
  for (let i = 0; i + 1 < INNER.length; i++) { holed(n, INNER[i], INNER[i + 1], i - 1, Math.abs(i - 6) > 4 ? 2.6 : 0, ROOF); }
  const gate = (k, low, w, t) => { // 두 벽 사이의 문길
    const mid = (p, q, s) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(p[0] + q[0]) / 2 + ((q[0] - p[0]) / l) * s, (p[1] + q[1]) / 2 + ((q[1] - p[1]) / l) * s]; }, a = INNER[k + 1], b = INNER[k + 2], c = OUTER[k], d = OUTER[k + 1], L = [mid(a, b, -w / 2), mid(c, d, -w / 2)], R = [mid(a, b, w / 2), mid(c, d, w / 2)];
    n.wall(L[0], L[1], low, low + t, DEEP); n.wall(R[1], R[0], low, low + t, DEEP); n.sheet([...L[1], low], [...R[1], low], [...R[0], low], [...L[0], low], CARPET); n.sheet([...L[0], low + t], [...R[0], low + t], [...R[1], low + t], [...L[1], low + t], DEEP);
    n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, low, turnOf(a, b), () => { frame(n, w, t); n.sign(0, 0.03, t + 0.28, 0.5, 0.2, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 }); });
    if (low) n.deck([...L, R[1], R[0]].map(([x, y]) => [x * 1.0, y]), low);
  };
  for (const k of GATES) gate(k, 0, 2, 2.5); for (const k of HIGH) gate(k, UP, 1.9, 2.4);
  // 조정실의 검은 창
  n.put(0, INNER[6][1], 0, 0, () => { for (const x of [-1.15, 1.15]) n.box(x - 1, 0, 1.35, x + 1, 0.03, 2.35, BLACK, { faces: "NEWTB" }); });
  // 1층 옆벽과, 무대 쪽으로 좁아드는 옆벽. 벽 사이사이의 둥근 기둥과 아치문
  const s0 = P(WIDE, 28.34), s1 = P(WIDE, WIDE), s2 = P(...NEAR);
  n.wall(s0, s1, -3.4, 3.4, RED); n.wall(...mirror([s0, s1]), -3.4, 3.4, RED); n.wall(s1, s2, PIT, ROOF, RED); n.wall(...mirror([s1, s2]), PIT, ROOF, RED);
  for (const s of [-1, 1]) {
    for (const d of [18.8, 22, 25.2]) { const [x, y] = P(s * WIDE, d); n.lathe(x, y, [[0.42, 0], [0.42, 3.4]], RED, { n: 6, from: s > 0 ? 90 : -90, to: s > 0 ? 270 : 90 }); }
    for (const t of [45]) { const a = pol(RF, s * t), b = pol(R1, s * t); s > 0 ? n.wall(b, a, 2.6, ROOF, RED) : n.wall(a, b, 2.6, ROOF, RED); }
  }
}

// 단면 line([벽에서 앞으로 나온 길이, 높이]…, 위에서 아래로)을 path를 따라 민다. 앞은 path의 왼쪽
function sweep(n, path, line, s) {
  const side = path.map((p, i) => { const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
  web(n, line.map(([o, h]) => path.map(([x, y], i) => [x + side[i][0] * o, y + side[i][1] * o, h])), s);
}
const lip = (h) => [[-0.34, h], [-0.34, h + 0.62], [-0.28, h + 0.74], [-0.12, h + 0.78], [0, h + 0.68], [0.05, h + 0.4], [0.04, h], [-0.06, h - 0.3], [-0.3, h - 0.46], [-0.9, h - 0.48]]; // 둥글게 부푼 크림색 난간

function stalls(n) {
  const edge = (d) => (d > 17.8 ? LEDGE : side(Math.min(d, WIDE)) + 0.15), last = rowAt(24) + 0.35;
  const marks = (E) => { const l = [4.45, 5.55, 8.5, 11.5, ...(E > 11.6 ? [E] : [])]; return [...l.map((x) => -x).reverse(), 0, ...l]; };
  const strip = (d0, d1, h) => { // 한 줄의 바닥: 자리 밑과 두 통로
    const E = edge(d1 - 2), xs = marks(E); for (let i = 0; i + 1 < xs.length; i++) { const [a, b] = [xs[i], xs[i + 1]]; n.sheet([...bow(d1, a), h], [...bow(d1, b), h], [...bow(d0, b), h], [...bow(d0, a), h], Math.abs(b - a) < 1.2 ? AISLE : FLOOR); }
    const c = run((x) => x, -E - 0.1, E + 0.1, 8); n.deck([...c.map((x) => bow(d1 + 0.05, x)), ...[...c].reverse().map((x) => bow(d0 - 0.05, x))], h);
  };
  let from = 6.9;
  for (let k = 1; k <= 24; k++) {
    const d = rowAt(k), h = rowH(k), end = k < 24 ? d + 0.15 : last, E = edge(end - 2); strip(from, end, h);
    if (k < 24) { const c = marks(E).map((x) => bow(end, x)); for (let i = 0; i + 1 < c.length; i++) n.sheet([...c[i + 1], h], [...c[i], h], [...c[i], h + 0.13], [...c[i + 1], h + 0.13], DEEP); }
    const W = Math.min(8.3 + (k - 1) * 0.32, 11.05);
    for (const [a, b] of [[-W, -5.6], [-4.4, 4.4], [5.6, W]]) { seatRow(n, run((x) => bow(d, x), a, b, 2), h); for (const x of [a, b]) { const p = bow(d + 0.05, x), q = bow(d - 0.5, x); n.sheet([...q, h], [...p, h], [...p, h + 0.8], [...q, h + 0.6], DEEP); n.sheet([...p, h], [...q, h], [...q, h + 0.6], [...p, h + 0.8], DEEP); } }
    from = end;
  }
  // 맨 뒤의 통로와 양옆의 테라스석은 로비와 같은 높이다
  const cut = (x) => bow(last, x), foot = [P(-WIDE, 28.34), ...INNER.slice(3, 11), P(WIDE, 28.34), P(WIDE, WIDE), P(LEDGE, WIDE), ...run(cut, LEDGE, -LEDGE, 10), P(-LEDGE, WIDE), P(-WIDE, WIDE)];
  n.flat(foot, 0, CARPET); n.deck([P(-WIDE, 28.34), ...OUTER.slice(1, 11).map(([x, y]) => [x, y - 0.1]), P(WIDE, 28.34), P(WIDE, WIDE), P(LEDGE, WIDE), ...run((x) => bow(last - 0.05, x), LEDGE, -LEDGE, 10), P(-LEDGE, WIDE), P(-WIDE, WIDE)], 0);
  for (const s of [1, -1]) {
    const line = [P(LEDGE, 28.2), P(LEDGE, 24), P(LEDGE, 20), P(LEDGE, WIDE + 0.5), P(LEDGE + 0.5, WIDE), P(WIDE, WIDE)], go = s > 0 ? line : mirror(line);
    sweep(n, go, lip(0), GOLD); for (let i = 0; i + 1 < go.length; i++) n.bar(go[i], go[i + 1], -0.5, 0.95);
    const a = P(LEDGE + 0.4, 28.2), b = P(LEDGE + 0.4, WIDE + 0.4), c = P(WIDE, WIDE + 0.4), g = s > 0 ? [a, b, c] : mirror([a, b, c]); n.wall(g[0], g[1], -3.3, -0.3, SLAT); n.wall(g[1], g[2], -3.3, -0.3, SLAT); // 테라스 밑의 세로 살
    for (const d of [18, 21, 24, 27]) { const [x, y] = P(s * (LEDGE - 0.05), d); disc(n, [x, y, 0.22], [-s, 0, 0], 0.21, BULB); }
    for (let d = 17.6; d < 27.6; d += 1.05) for (const [x0, x1] of [[12.3, 13.4], [14, 15.1]]) seatRow(n, s > 0 ? [P(x0, d), P(x1, d + 0.12)] : [P(-x1, d + 0.12), P(-x0, d)], 0);
  }
}

// ── 위층 ────────────────────────────────────────────────────

const slices = [[-44.6, -15.6, 4], [-15.6, -13, 1], [-13, 13, 4], [13, 15.6, 1], [15.6, 44.6, 4]]; // 자리와 통로
function tier(n, { h, up, rows, tail, walk = false }) { // 말굽꼴 한 층: h는 맨 앞줄의 바닥, up은 한 줄의 오름, tail은 맨 뒤 통로의 높이
  const ring = (line, s, a, b, k) => n.lathe(0, YP, line, s, { from: a - 90, to: b - 90, n: k }), bowl = (r) => run((t) => pol(r, t), -45, 45, 14), R = (k) => RF + 1.55 + k * 0.95;
  sweep(n, bowl(RF), lip(h).map(([o, z]) => [o, z]), GOLD);
  ring([[RF + 0.85, h - 0.48], [27, h - 0.4], [R1, tail - 1]], SOFFIT, -45, 45, 14); ring([[R1 - 0.03, tail - 1.02], [R1 - 0.03, tail - 1.1]], COVE, -45, 45, 14); // 밑면과 벽 위의 붉은 빛 띠
  let last = RF + 0.3;
  for (let k = 0; k < rows; k++) {
    const z = h + k * up, end = R(k) + 0.15, top = k < rows - 1 ? z + up : tail;
    slices.forEach(([a, b, m], i) => { ring([[end, top], [end, z + 0.001], [end, z], [last, z]], i % 2 ? AISLE : FLOOR, a, b, m); if (!(i % 2)) seatRow(n, run((t) => pol(R(k), t), a + 0.7, b - 0.7, walk ? 4 : 3), z, walk); });
    if (walk) n.deck([...run((t) => pol(end + 0.05, t), -45, 45, 14), ...run((t) => pol(last - 0.05, t), 45, -45, 14)], z);
    last = end;
  }
  ring([[R1, tail], [last, tail]], CARPET, -45, 45, 14); if (walk) n.deck([...INNER.map(([x, y]) => [x, y - 0.05]), ...run((t) => pol(last - 0.05, t), 45, -45, 14)], tail);
  const rail = bowl(RF + 0.15); for (let i = 0; i < 14; i += 2) { n.rod([...rail[i], h + 0.98], [...rail[i + 2], h + 0.98], 0.03, BRASS, { n: 5, cap: false }); if (walk) n.bar(rail[i], rail[i + 2], h - 0.5, h + 1); }
  for (let i = -6.5; i <= 6.5; i++) { const t = i * 6.6, [x, y] = pol(RF - 0.07, t); disc(n, [x, y, h + 0.24], [-Math.sin(t * RAD), Math.cos(t * RAD), 0], 0.21, BULB); } // 난간에 박힌 둥근 등
  for (const [r, k] of [[RF + 1.3, 8], [27.4, 5], [30.6, 6]]) for (let i = -k; i <= k; i++) disc(n, [...pol(r, (i * 42) / k), h - 0.52 + (r > 27 ? ((r - 27) / (R1 - 27)) * (tail - 0.6 - h) + 0.09 : 0)], down, 0.09, BULB, 6); // 밑면의 작은 등
  for (const k of walk ? [1, 2, 4, 5, 9, 10] : [1, 2, 4, 5, 7, 8, 10, 11].filter((k) => k !== 7 && k !== 5).concat(6)) { const a = INNER[k], b = INNER[k + 1]; n.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, tail, turnOf(a, b), () => arch(n, 1.7, 2.1)); }
}

const wayOut = Math.hypot(WIDE - NEAR[0], WIDE - NEAR[1]), dir = [(WIDE - NEAR[0]) / wayOut, (WIDE - NEAR[1]) / wayOut]; // 옆벽을 따라 무대에서 뒤로 가는 쪽
function boxes(n) { // 옆 박스석: 한 층에 셋씩, 무대로 갈수록 낮고 가운데로 나온다
  for (const s of [1, -1]) {
    const turn = s > 0 ? turnOf(P(WIDE, WIDE), P(...NEAR)) : turnOf(P(-NEAR[0], NEAR[1]), P(-WIDE, WIDE)), spot = (l) => { const [x, y] = P(NEAR[0] + dir[0] * l, NEAR[1] + dir[1] * l); return [s * x, y]; };
    for (const l of [0.45, 4.75, 9.05, 13.4]) n.lathe(...spot(l), [[0.62, PIT + 1], [0.62, 6], [0.62, ROOF]], RED, { n: 8, from: turn, to: turn + 180 });
    for (const floor of [-0.55, 3.6, 7.2, 11]) [2.6, 6.9, 11.2].forEach((l, i) => {
      const h = floor - (2 - i) * 0.42, r = 2.12;
      n.put(...spot(l), h, turn, () => {
        const line = [[r - 0.32, 0], [r - 0.32, 0.62], [r - 0.26, 0.74], [r - 0.1, 0.78], [r + 0.02, 0.68], [r + 0.08, 0.4], [r + 0.06, 0], [r - 0.05, -0.32], [r - 0.35, -0.48], [0.2, -0.5]].reverse();
        n.lathe(0, 0, line, GOLD, { n: 12, from: 0, to: 180 }); n.lathe(0, 0, [[r - 0.32, 0], [0, 0]], CARPET, { n: 12, from: 0, to: 180 });
        for (const t of [60, 120]) { const c = Math.cos(t * RAD), z = Math.sin(t * RAD); disc(n, [c * (r + 0.09), z * (r + 0.09), 0.24], [c, z, 0], 0.21, BULB); }
        for (const t of [45, 90, 135]) disc(n, [Math.cos(t * RAD) * 1.5, Math.sin(t * RAD) * 1.5, -0.51], down, 0.08, BULB, 6);
        for (let t = 0; t < 180; t += 45) n.rod([Math.cos(t * RAD) * (r - 0.15), Math.sin(t * RAD) * (r - 0.15), 0.96], [Math.cos((t + 45) * RAD) * (r - 0.15), Math.sin((t + 45) * RAD) * (r - 0.15), 0.96], 0.025, BRASS, { n: 4, cap: false });
        arch(n, 1.35, 2.25);
        const f = s > 0 ? [[0.95, 0.75], [-0.35, 1.35]] : [[0.35, 1.35], [-0.95, 0.75]]; n.put(0, 0, 0, 0, () => seatRow(n, f, 0, false));
        if (floor < 0) { n.lathe(0, 0, [[r - 0.4, PIT + 1 - h], [r - 0.4, -0.46]], SLAT, { n: 12, from: 0, to: 180 }); n.stop(run((t) => [Math.cos(t) * r, Math.sin(t) * r], 0, Math.PI, 8), 0.9, PIT + 1 - h); }
      });
    });
  }
}

// ── 천장 ────────────────────────────────────────────────────

function ceiling(n) {
  const cd = 17, [cx, cy] = P(0, cd), big = 12.6, arc = run((a) => [cx + Math.cos(a) * big, cy + Math.sin(a) * big], 0, Math.PI * 2, 36).slice(0, 36), front = 4.2;
  n.flat([...INNER, P(WIDE, WIDE), P(side(front) + 0.1, front), P(-side(front) - 0.1, front), P(-WIDE, WIDE)], ROOF, DEEP, { down: true, holes: [arc], step: 3 });
  const ring = (line, s, from = 0, to = 360, k = 36) => n.lathe(cx, cy, line, s, { n: k, from, to });
  // 가운데로 갈수록 한 단씩 높아지는 크림색 고리 셋. 단마다 빛이 새고, 객석 쪽에는 조명을 다는 검은 틈이 있다
  for (const [r0, r1, h] of [[big, 9.3, 16.45], [9, 6.1, 17.5], [5.8, 3.3, 18.6]]) {
    ring([[r1, h - 0.16], [r1 + 0.25, h - 0.3], [r0 - 0.3, h - 0.02], [r0, h + 0.15]], CREAM);
    ring([[r1, h + 0.3], [r1, h - 0.16]], CREAM); ring([[r1 - 0.02, h + 1.2], [r1 - 0.02, h + 0.3]], GLOW, -30, 210, 24); ring([[r1 - 0.02, h + 1.2], [r1 - 0.02, h + 0.3]], BLACK, 210, 330, 12);
    if (r0 < big) ring([[r0, h + 0.15], [r0 + 0.32, h + 0.12]], GLOW);
  }
  for (const [r, h, k, o] of [[11, 16.2, 22, 0], [7.6, 17.22, 16, 0.5], [4.6, 18.35, 10, 0]]) for (let i = 0; i < k; i++) { const a = ((i + o) / k) * Math.PI * 2; disc(n, [cx + Math.cos(a) * r, cy + Math.sin(a) * r, h], down, 0.13, BULB, 7); }
  // 해 모양의 등: 가운데 둥근 빛과 둘러선 꽃잎
  ring([[0, 19.9], [3.3, 19.9]], CREAM); disc(n, [cx, cy, 19.2], down, 1.15, BULB, 20); ring([[1.15, 19.2], [1.25, 19.12], [1.35, 19.24]], BRASS, 0, 360, 24);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = (r, w, h) => [cx + Math.cos(a + w) * r, cy + Math.sin(a + w) * r, h]; n.sheet(p(1.4, 0.22, 19.25), p(2.2, 0.22, 19.45), p(2.2, -0.22, 19.45), p(1.4, -0.22, 19.25), skin("#FFC98A", "plain", { emit: 0.8 })); }
  ring([[2.25, 19.42], [2.4, 19.36], [2.5, 19.5]], BRASS, 0, 360, 24);
  // 실제로 비추는 등
  for (const [r, h, k, p, o] of [[10.6, 16, 8, 19, 0.5], [7, 17, 5, 19, 0.25], [0, 18.8, 1, 34, 0]]) for (let i = 0; i < k; i++) { const a = ((i + o) / k) * Math.PI * 2; n.lamp(cx + Math.cos(a) * r, cy + Math.sin(a) * r, h, { wide: 0.5, deep: 0.5, power: p, warm: 0.85, show: false }); }
  for (const t of [-26, 26]) n.lamp(...pol(27, t), 14.5, { wide: 0.4, deep: 0.4, power: 8, warm: 0.85, show: false });
  for (const [x, d, h, p] of [[0, 17, 9, 26], [-9, 20, 9.5, 9], [9, 20, 9.5, 9]]) n.lamp(...P(x, d), h, { wide: 0.5, deep: 0.5, power: p, warm: 0.85, up: true, show: false }); // 천장을 올려 비춘다
  for (const [z, p] of [[2.9, 2.6], [6.5, 2.2], [10.3, 2.2]]) for (const t of z < 3 ? [-24, -8, 8, 24] : [-30, 0, 30]) n.lamp(...pol(27.5, t), z + 0.3, { wide: 0.3, deep: 0.3, power: p, warm: 0.88, show: false });
}

// ── 무대 ────────────────────────────────────────────────────

const HEAD = 9.6, OPEN = 9.4, BACK = -17; // 무대 문의 높이와 반폭, 뒷벽
function stage(n) {
  const apron = (x) => P(x, 2.7 - (x * x) / 70), rail = (x) => P(x, 6.9 - (x * x) / 60), xs = [-10.9, -9.4, -8.15, -6, -4, -2, 0, 2, 4, 6, 8.15, 9.4, 10.9], S = 12;
  // 무대 바닥과 앞턱, 그 밑의 오케스트라 자리
  const front = xs.map(apron); n.flat([...front, P(14, 0), P(14, BACK), P(-14, BACK), P(-14, 0)], DAIS, BOARDS); n.deck([...front, P(14, 0), P(14, BACK), P(-14, BACK), P(-14, 0)], DAIS);
  for (let i = 0; i < S; i++) n.sheet([...front[i], PIT], [...front[i + 1], PIT], [...front[i + 1], DAIS], [...front[i], DAIS], BLACK); // 앞턱은 객석(-y)에서 보인다
  const E = 12.4, ring = [-E, -11, -9.4, -8.15, -6, -4, -2, 0, 2, 4, 6, 8.15, 9.4, 11, E].map(rail), N = ring.length - 1, pit = [...ring, P(E, 1.2), P(-E, 1.2)]; n.flat(pit, PIT, skin("#3A302B", "plank", { gloss: 0.3, size: 0.12 }));
  for (let i = 0; i < N; i++) n.wall(ring[i], ring[i + 1], PIT, -2.95, BLACK, [], { stop: false }); // 객석 쪽 벽의 안쪽
  const rim = [[-0.02, -2.3], [0.02, -2.18], [0.18, -2.1], [0.34, -2.18], [0.38, -2.4], [0.38, -3.02]]; // 객석과 나누는 크림색 난간. 양옆 한 칸은 무대로 건너는 다리의 자리다
  for (const [i, j] of [[0, 2], [3, N - 3], [N - 2, N]]) { const part = ring.slice(i, j + 1); sweep(n, [...part].reverse(), rim, GOLD); for (let k = i; k < j; k++) { const [p, q] = [ring[k], ring[k + 1]]; n.sheet([...p, -3], [...q, -3], [...q, -2.3], [...p, -2.3], GOLD); n.bar(p, q, PIT, -1.95); } }
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 8.2 : -9.35, x1 = x0 + 1.15, y0 = YP - 5.3, y1 = YP - 1.4;
    n.box(x0, y0, DAIS - 0.16, x1, y1, DAIS, BOARDS, { faces: "SEWTB" }); n.deck(box4(x0, y0, x1, y1), DAIS);
    for (let i = 0; i < 2; i++) { const y = y0 - 0.66 + i * 0.33, h = -2.99 + (i + 1) * 0.33; n.box(x0, y, -3, x1, y0, h, BOARDS, { faces: "SEWT" }); n.deck(box4(x0, y, x1, y0 + 0.05), h); }
    for (const x of [x0, x1]) { n.rod([x, y0 + 0.1, DAIS + 0.9], [x, y1 - 0.4, DAIS + 0.9], 0.02, BRASS, { n: 5 }); for (let y = y0 + 0.1; y < y1 - 0.3; y += 1.13) n.rod([x, y, DAIS], [x, y, DAIS + 0.9], 0.015, BRASS, { n: 4, cap: false }); n.bar([x, y0 - 0.7], [x, y1 + 0.05], PIT, DAIS + 0.95); }
  }
  n.stop([...front, ...[...front].reverse().map(([x, y]) => [x, y + 0.3])], DAIS - 0.55, PIT); for (const s of [-1, 1]) { n.bar(P(s * E, 0.9), P(s * E, 5.4), PIT, DAIS - 0.55); n.bar(P(s * 10.8, 1), P(s * E, 1), PIT, DAIS - 0.55); }
  for (const [i, j] of [[0, 1], [2, 10], [11, 12]]) { const part = front.slice(i, j + 1); n.stop([...part, ...[...part].reverse().map(([x, y]) => [x, y + 0.1])], DAIS + 0.5, DAIS); for (let k = i; k < j; k++) n.rod([...front[k], DAIS + 0.05], [...front[k + 1], DAIS + 0.05], 0.05, GOLD, { n: 5, cap: false }); } // 무대 끝의 낮은 턱. 오케스트라 자리로 떨어지지 않게 막는다
  // 무대 문: 양옆의 크림색 기둥과 위의 휘어진 판
  for (const s of [1, -1]) { const post = [[10.95, 2.4], [10.5, 1.9], [9.9, 1.2], [9.5, 0.5], [OPEN, -0.3], [OPEN, -1.2]].map((p) => P(...p)), go = s > 0 ? post : mirror(post); web(n, [PIT, DAIS, 2, 6, HEAD, 13].map((h) => go.map(([x, y]) => [x, y, h])).reverse(), GOLD); for (let i = 0; i + 1 < go.length; i++) n.bar(go[i], go[i + 1], PIT, HEAD); }
  web(n, [[-1.2, HEAD, OPEN + 0.1], [0, HEAD, OPEN + 0.1], [0.9, 10.1, 9.9], [1.9, 11.6, 10.9], [2.9, 13.8, 11.3], [4.3, ROOF, 11.7]].map(([d, h, w]) => run((x) => [...P(x * w, d), h], -1, 1, 10)), GOLD);
  for (const x of [-6, -2, 2, 6]) disc(n, [...P(x, 1.2), 10.4], down, 0.12, BULB, 6);
  // 무대 안: 검은 벽과 다리막, 푸른 배경막
  n.wall(P(14, 0), P(14, BACK), DAIS, 12, BLACK); n.wall(P(-14, BACK), P(-14, 0), DAIS, 12, BLACK); n.wall(P(14, BACK), P(-14, BACK), DAIS, 12, BLACK); n.flat([P(-14, 0), P(14, 0), P(14, BACK), P(-14, BACK)], 12, BLACK, { down: true, step: 5 });
  for (const s of [-1, 1]) n.wall(s > 0 ? P(OPEN, -0.6) : P(-14, -0.6), s > 0 ? P(14, -0.6) : P(-OPEN, -0.6), DAIS, 12, BLACK, [], { step: 6 });
  n.sheet([...P(OPEN, -0.6), HEAD], [...P(-OPEN, -0.6), HEAD], [...P(-OPEN, -0.6), 12], [...P(OPEN, -0.6), 12], BLACK);
  n.sheet([...P(-11, BACK + 0.8), DAIS], [...P(11, BACK + 0.8), DAIS], [...P(11, BACK + 0.8), 9], [...P(-11, BACK + 0.8), 9], skin("#2E4C86", "plain", { emit: 0.3 }), { step: 3 });
  for (const d of [-4.2, -8, -11.8]) { for (const s of [-1, 1]) { const a = s * 8.2, b = s * 13; n.sheet([...P(Math.min(a, b), d), DAIS], [...P(Math.max(a, b), d), DAIS], [...P(Math.max(a, b), d), 11], [...P(Math.min(a, b), d), 11], BLACK); n.stop([P(Math.min(a, b), d), P(Math.max(a, b), d), P(Math.max(a, b), d - 0.1), P(Math.min(a, b), d - 0.1)], 11, DAIS); } n.sheet([...P(-13, d), 7.2], [...P(13, d), 7.2], [...P(13, d), 11], [...P(-13, d), 11], BLACK); }
  for (const [d, k, p] of [[-2.6, 7.6, 22], [-10, 7.6, 22]]) { n.rod([...P(-8, d), k], [...P(8, d), k], 0.04, IRON, { n: 5 }); for (let x = -7.2; x <= 7.2; x += 1.6) { n.box(x - 0.13, YP - d - 0.12, k - 0.42, x + 0.13, YP - d + 0.12, k - 0.05, BLACK, { faces: "NSEW" }); disc(n, [...P(x, d), k - 0.43], down, 0.1, BULB, 6); } for (const x of [-4, 4]) n.lamp(...P(x, d), k - 0.5, { wide: 0.4, deep: 0.4, power: p, warm: 0.6, show: false }); }
  curtain(n);
  // 오케스트라 자리: 의자와 보면대, 지휘대
  const chair = () => { n.box(-0.21, -0.2, 0.43, 0.21, 0.2, 0.47, BLACK, { faces: "NSEWT" }); n.box(-0.2, -0.24, 0.5, 0.2, -0.2, 0.88, BLACK, { faces: "NST" }); }, stand = () => { n.rod([0, 0, 0], [0, 0, 1], 0.014, IRON, { n: 4, cap: false }); n.sheet([-0.25, 0.015, 0.98], [0.25, 0.015, 0.98], [0.25, 0.135, 1.3], [-0.25, 0.135, 1.3], skin("#EDE7D8")); };
  for (const [y, k, w] of [[4.6, 9, 9.6], [3.5, 8, 8.4]]) for (let i = 0; i < k; i++) { const x = ((i / (k - 1)) * 2 - 1) * w; if (Math.abs(x) < 1) continue; n.put(...P(x, y), PIT, x > 0 ? 75 : -75, () => { chair(); if (i % 2) n.put(0, 0.7, 0, 0, stand); }); }
  n.box(-0.6, YP - 6.2, PIT, 0.6, YP - 5.1, PIT + 0.35, CARPET); n.lamp(...P(-5, 4.4), -2.4, { wide: 0.3, deep: 0.3, power: 2.2, warm: 0.9, show: false }); n.lamp(...P(5, 4.4), -2.4, { wide: 0.3, deep: 0.3, power: 2.2, warm: 0.9, show: false });
}

function curtain(n) { // 양쪽으로 걷어 올린 붉은 막과 위에 드리운 짧은 막
  const M = 30, rows = [0, 0.1, 0.22, 0.34, 0.45, 0.57, 0.69, 0.8, 0.9, 0.97, 1], tall = HEAD - DAIS + 0.2, inner = (t) => (t < 0.34 ? 7.3 - ((0.34 - t) / 0.34) * 0.7 : 7.3 * Math.sqrt(Math.max(0, 1 - ((t - 0.34) / 0.66) ** 2.4)));
  const half = (s) => rows.map((t) => Array.from({ length: M + 1 }, (_, i) => { const k = i / M, a = inner(t), x = a + (OPEN + 0.3 - a) * k; return [s * x, YP + 0.75 - Math.sin(k * 7.5 * Math.PI * 2) * (0.06 + 0.13 * Math.min(1, (OPEN + 0.3 - a) / 6)), DAIS + t * tall]; }));
  const mine = half(1), other = half(-1), back = (g) => g.map((l) => l.filter((_, i) => i % 2 === 0).map(([x, y, h]) => [x, y + 0.03, h]));
  web(n, mine, VELVET); web(n, other.map((l) => [...l].reverse()), VELVET); web(n, back(mine).map((l) => l.reverse()), VELVET); web(n, back(other), VELVET);
  for (const s of [1, -1]) for (let j = 0; j + 1 < rows.length; j++) { const p = [s * inner(rows[j]), YP + 0.66, DAIS + rows[j] * tall], q = [s * inner(rows[j + 1]), YP + 0.66, DAIS + rows[j + 1] * tall]; n.rod(p, q, 0.05, FRINGE, { n: 5, cap: false }); } // 금빛 술
  const K = 60, top = Array.from({ length: K + 1 }, (_, i) => { const k = i / K, x = (k * 2 - 1) * (OPEN + 0.1), w = Math.sin(k * 15 * Math.PI * 2) * 0.09; return [x, YP + 0.42 - w, Math.abs(Math.sin(k * 5 * Math.PI)) ** 0.7]; });
  web(n, [0, 0.12, 0.13, 1].map((t, j) => top.map(([x, y, b]) => [x, y, HEAD + 0.1 - (1 - t) * (0.95 + b * 0.75)])).slice(1), VELVET); web(n, [0, 0.1].map((t) => top.map(([x, y, b]) => [x, y - 0.01, HEAD + 0.1 - (1 - t) * (0.95 + b * 0.75)])), FRINGE);
}

function theater(n) {
  const around = [...run((t) => pol(33.5, t), -38, 38, 12), P(WIDE + 0.2, 24.5), P(WIDE + 0.2, WIDE), P(NEAR[0] + 1.6, NEAR[1]), P(14.1, 0), P(14.1, BACK - 0.1)], ring = [...around, ...mirror(around.slice(13))], hall = n.room("오페라극장", ring, { floor: PIT, high: 24, dark: true });
  n.step = 2.6; walls(n); stalls(n); boxes(n); tier(n, { h: 7.2, up: 0.38, rows: 6, tail: 9.4 }); tier(n, { h: 11, up: 0.44, rows: 6, tail: 13.6 }); ceiling(n); stage(n);
  const upper = n.room("오페라극장 2층", [...run((t) => pol(33.5, t), -46, 46, 14), ...run((t) => pol(RF, t), 46, -46, 14)], { floor: 3.6, high: 13, dark: true });
  n.link(hall, upper, 200); tier(n, { h: 3.6, up: 0.25, rows: 7, tail: UP, walk: true });
}

export function build(n) {
  lobby(n); theater(n);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
