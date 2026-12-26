// 국립국악원 예악당 안: 나무 기둥과 서까래의 로비를 지나 뒷문을 열면, 기와를 얹은 낮은 토담이 객석을 가르고 머리 위에 방패연 꼴의 음향 반사판이 떠 있다.
// 무대에는 궁중음악의 악기가 놓여 있다: 편종, 편경, 건고, 좌고, 축과 어, 가야금과 거문고.
// 객석의 줄은 무대 안쪽의 한 점 O(10, 62)를 가운데로 돈다. pol(r, t)는 O에서 r, 가운데에서 오른쪽으로 t도인 자리다. 무대탑은 겉모습의 탑 아래에 있다.
import { box4, dice, skin } from "./tour-nook.js?v=20261227inside3";
import * as D from "./tour-decor.js?v=20261227inside3";

export const SITE = {
  name: "국립국악원 예악당", short: "예악당", at: [1286.84, -3140.8], n: [-0.35301, 0.93562], wide: 5, tall: 3,
  sure: "실제: 658석쯤의 객석, 토담 모양으로 가른 자리, 무대 위 방패연 모양의 음향 반사판, 이어진 1·2층과 3층 발코니석(국립국악원 안내). 어림: 객석과 로비의 사진을 찾지 못해 모든 치수와 줄 수, 색과 마감, 로비와 문의 자리는 지어낸 것이다. 악기는 모양만 본떴고, 3층은 보이기만 한다",
};

const RAD = Math.PI / 180, CX = 10, O = 62, pol = (r, t) => [CX + Math.sin(t * RAD) * r, O - Math.cos(t * RAD) * r], run = (f, a, b, k) => Array.from({ length: k + 1 }, (_, i) => f(a + ((b - a) * i) / k)), steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };
const LX0 = -20, LX1 = 26, F = 0.24, LY = 13, LH = 7.4, BACK = 13.6, MOUTH = 36, EDGE = 35.4, DEEP = 48.4, HALF = (y) => (y <= 20 ? 14 : 14 - ((y - 20) * 3) / 16), DOORS = [CX - 6, CX + 6];
const lim = (r) => { let t = 0; while (t < 40 && Math.abs(pol(r, t)[0] - CX) < HALF(pol(r, t)[1])) t += 0.25; return t; }; // 그 줄이 옆벽에 닿는 각도
const GRANITE = skin("#A8A296", "stone", { gloss: 0.6, size: 1.2 }), PLASTER = skin("#CFC6B2", "plain", { gloss: 0.1 }), PILLAR = skin("#7A3B22", "grain", { gloss: 0.35 }), TIMBER = skin("#8A5C36", "grain", { gloss: 0.3 }), DARK = skin("#4A2F1C", "grain", { gloss: 0.3 }), EARTH = skin("#B08A5C", "stone", { gloss: 0.05, size: 0.55 }), CLAY = skin("#B8935F", "plain", { gloss: 0.05 }), TILE = skin("#3F4346", "ribs", { gloss: 0.25 }), RIDGE = skin("#33373A", "plain", { gloss: 0.3 }), PAPER = skin("#EFE6D0", "plain", { emit: 0.35 }), GLOW = skin("#FFF0D2", "plain", { emit: 1 });
const FLOOR = skin("#5E4630", "plank", { gloss: 0.35 }), CARPET = skin("#6A3A2A", "rug"), BOARDS = skin("#B98D56", "plank", { gloss: 0.45, size: 0.16 }), SHELL = skin("#C39A63", "grain", { gloss: 0.35 }), BLACK = skin("#171412", "plain", { gloss: 0.2 }), RED = skin("#8E1E1C", "tile", { gloss: 0.3, size: 0.9 }), GOLD = skin("#C79C44", "metal", { gloss: 0.7 }), LACQ = skin("#A32A20", "plain", { gloss: 0.6 }), GREEN = skin("#2F6B54", "plain", { gloss: 0.4 }), BLUE = skin("#2C4F8C", "plain", { gloss: 0.3 }), YELLOW = skin("#D8A83A", "plain", { gloss: 0.3 }), HIDE = skin("#E4D8BE", "plain", { gloss: 0.2 }), JADE = skin("#8FA79A", "marble", { gloss: 0.5 }), INK = skin("#2A2420", "plain", { gloss: 0.5 }), WHITE = skin("#E4DFD2", "plain", { gloss: 0.2 });
const both = (n, a, b, c, d, s) => { n.sheet(a, b, c, d, s); n.sheet(b, a, d, c, s); }, turnOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;

// 토담: 흙벽에 돌을 박고 기와를 얹은 낮은 담. a에서 b로, 바닥 h
function dam(n, a, b, h, tall, { thick = 0.3, stop = true } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = thick / 2, e = w + 0.13; n.put(a[0], a[1], h, turnOf(a, b), () => {
    n.box(0, -w, 0, l, w, tall, EARTH, { faces: "NSEW", stop, step: 2 }); const z = tall + 0.17; n.sheet([0, -e, tall], [l, -e, tall], [l, 0, z], [0, 0, z], TILE); n.sheet([l, e, tall], [0, e, tall], [0, 0, z], [l, 0, z], TILE); for (const [x, s] of [[0, -1], [l, 1]]) { const p = [n.dot([x, -e * s, tall], [s, 0, 0], 0, 0, RIDGE), n.dot([x, e * s, tall], [s, 0, 0], 0, 0, RIDGE), n.dot([x, 0, z], [s, 0, 0], 0, 0, RIDGE)]; s > 0 ? n.heap.face(p[1], p[2], p[0]) : n.heap.face(p[0], p[1], p[2]); }
    n.box(0, -e, tall - 0.03, l, e, tall, RIDGE, { faces: "NSB", step: 3 }); n.rod([0, 0, z + 0.02], [l, 0, z + 0.02], 0.045, RIDGE, { n: 6 });
  });
}

// ── 로비 ────────────────────────────────────────────────────

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = SITE.wide / 2, T = SITE.tall, g = 1.3, t = F, S = DARK;
  n.flat(box4(-W, 0, W, t), 0.002, GRANITE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.07, T], [b - 0.07, 0, b, T], [a, 0, b, 0.14], [a, T - 0.1, b, T]]) n.box(p, y - 0.025, q, r, y + 0.025, s, S, { faces: "NSEWTB" }); n.clear([a + 0.07, y], [b - 0.07, y], 0.14, T - 0.1, "#B5BBB0"); };
  for (const e of [-W, W]) for (const [p, q] of [[0, t], [t, 0]]) n.sheet([e, p, 0], [e, q, 0], [e, q, T], [e, p, T], S); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], S);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}
function lantern(n, x, y, h) { // 청사초롱: 위는 붉고 아래는 푸르다
  n.rod([x, y, h + 0.62], [x, y, LH - 0.3], 0.012, INK, { n: 4, cap: false }); n.lathe(x, y, [[0.25, h + 0.22], [0.25, h + 0.62]], skin("#C5352B", "cloth", { emit: 0.55 }), { n: 12 }); n.lathe(x, y, [[0.25, h], [0.25, h + 0.22]], skin("#2F5FA8", "cloth", { emit: 0.5 }), { n: 12 }); n.lathe(x, y, [[0, h], [0.25, h]], GLOW, { n: 12 }); for (const z of [0, 0.62]) n.lathe(x, y, [[0.27, h + z - 0.02], [0.27, h + z + 0.02], [0.1, h + z + 0.03]], DARK, { n: 12 }); n.rod([x, y, h - 0.35], [x, y, h], 0.02, LACQ, { n: 5 });
}
function lobby(n) {
  const wins = [-16.4, -11.45, -6.47, -1.5, 3.5, 8.5], ring = [[-2.5, 0.02], [2.5, 0.02], [2.5, F], [12, F], [LX1, 2.3], [LX1, LY], [LX0, LY], [LX0, F], [-2.5, F]], room = n.room("예악당 로비", ring.map(([x, y]) => [x, y === LY ? BACK + 0.05 : y]), { high: LH }); n.step = 2.2;
  n.flat(ring.slice(3, 8), 0, GRANITE); n.flat(ring.slice(3, 8), LH, PLASTER, { down: true, step: 3 }); door(n);
  n.wall([LX0, F], [12, F], 0, 3.2, PLASTER, [[-2.5 - LX0, 2.5 - LX0, 0, SITE.tall]]); n.wall([LX0, F], [12, F], 3.2, LH, PLASTER, wins.map((x) => [x - LX0, x + 2.6 - LX0, 3.4, 5.6])); n.wall([12, F], [LX1, 2.3], 0, LH, PLASTER); n.wall([LX1, 2.3], [LX1, LY], 0, LH, PLASTER); n.wall([LX0, LY], [LX0, F], 0, LH, PLASTER);
  for (const x of wins) { n.pane([x, F - 0.02], [x + 2.6, F - 0.02], 3.4, 5.6, { panes: 4, open: 0.8 }); for (const [a, b, c, d] of [[-0.12, 3.28, 2.72, 3.4], [-0.12, 5.6, 2.72, 5.72], [-0.12, 3.4, 0, 5.6], [2.6, 3.4, 2.72, 5.6]]) n.box(x + a, F, b, x + c, F + 0.08, d, TIMBER, { faces: "NEWTB" }); for (const u of [0.43, 0.87, 1.3, 1.73, 2.17]) n.box(x + u - 0.018, F, 3.4, x + u + 0.018, F + 0.04, 5.6, TIMBER, { faces: "NEW" }); for (const h of [3.85, 4.5, 5.15]) n.box(x, F, h - 0.018, x + 2.6, F + 0.035, h + 0.018, TIMBER, { faces: "NTB" }); }
  // 나무 기둥, 들보와 서까래
  for (const x of [-13, -6.5, 0, 6.5, 13, 20]) for (const y of [4.4, 9.2]) { if (x === 0 && y < 5) continue; n.lathe(x, y, [[0.42, 0], [0.42, 0.16], [0.33, 0.24]], WHITE, { n: 14 }); n.lathe(x, y, [[0.29, 0.22], [0.27, LH - 0.7]], PILLAR, { n: 14 }); n.box(x - 0.5, y - 0.2, LH - 0.95, x + 0.5, y + 0.2, LH - 0.7, TIMBER, { faces: "NSEWB" }); n.stop(run((t) => [x + Math.cos(t * RAD) * 0.4, y + Math.sin(t * RAD) * 0.4], 0, 315, 7), 3); }
  for (const y of [4.4, 9.2]) n.box(LX0, y - 0.16, LH - 0.7, LX1, y + 0.16, LH - 0.28, TIMBER, { faces: "NSB", step: 4 }); for (const x of steps(LX0, LX1, 0.95)) n.rod([x, x > 12 ? F + (x - 12) * 0.147 : F, LH - 0.14], [x, LY, LH - 0.14], 0.11, TIMBER, { n: 6, cap: false });
  for (const x of [-9.75, -3.25, 3.25, 9.75, 16.5]) lantern(n, x, 6.8, 4.1);
  // 객석으로 드는 벽: 토담 위에 회벽, 두 짝 문 둘과 이름
  n.wall([LX1, LY], [LX0, LY], 0, 3, EARTH, DOORS.map((x) => [LX1 - x - 1.1, LX1 - x + 1.1, 0, 2.4])); n.wall([LX1, LY], [LX0, LY], 3, LH, PLASTER);
  n.put(0, LY, 0, 180, () => { const e = 0.42; for (const [p, q] of [[-LX1, -LX0]]) { n.sheet([q, e, 2.82], [p, e, 2.82], [p, 0, 3.2], [q, 0, 3.2], TILE, { step: 4 }); n.sheet([p, e, 2.8], [q, e, 2.8], [q, 0, 2.8], [p, 0, 2.8], RIDGE, { step: 4 }); n.sheet([q, e, 2.76], [p, e, 2.76], [p, e, 2.83], [q, e, 2.83], RIDGE, { step: 4 }); } n.sign(-CX, 0.05, 4.6, 5.4, 1.15, "예악당", { ink: "#4A2A16", weight: 800 }); n.sign(-CX, 0.05, 3.65, 5, 0.36, "국악 전용 공연장", { ink: "#6A5136" }); });
  DOORS.forEach((x, i) => n.put(x, LY, 0, 180, () => { for (const e of [-1, 1]) n.box(e * 1.18 - 0.1, 0, 0, e * 1.18 + 0.1, 0.1, 2.5, DARK, { faces: "NEW" }); n.box(-1.28, 0, 2.4, 1.28, 0.1, 2.56, DARK, { faces: "NEWTB" }); n.sign(0, 0.12, 2.48, 1.9, 0.13, i ? "객석 오른쪽 문" : "객석 왼쪽 문", { ink: "#F0E2C0", weight: 700 }); }));
  // 표 받는 곳, 의자, 전시된 북
  n.put(24, 8, 0, 90, () => D.reception(n, { wide: 5, deep: 0.8, hex: "#7A4E2C", top: "#D8D0BE" })); n.put(LX1 - 0.02, 8, 0, 90, () => n.sign(0, 0.02, 3.2, 3.4, 0.45, "안내 · 매표", { ink: "#4A2A16", weight: 800 }));
  for (const x of [-10, -4]) n.put(x, 11.9, 0, 180, () => { n.box(-1.3, -0.25, 0.36, 1.3, 0.25, 0.45, TIMBER, { faces: "NSEWTB", stop: true }); for (const e of [-1, 1]) n.box(e - 0.08, -0.2, 0, e + 0.08, 0.2, 0.36, DARK, { faces: "NSEW" }); });
  n.box(-19, 5, 0, -16.6, 8.2, 0.3, DARK, { faces: "NSEWT", stop: true }); n.put(-17.8, 6.6, 0.3, -90, () => greatDrum(n)); n.put(LX0 + 0.02, 6.6, 0, -90, () => { n.box(-2.4, 0, 1, 2.4, 0.05, 4.6, skin("#6E2A20", "cloth"), { faces: "NEWTB" }); n.sign(0, 0.07, 5.2, 4.6, 0.5, "우리 소리, 우리 춤", { ink: "#4A2A16", weight: 700 }); });
  for (const x of [-15, -5, 5, 14, 22]) n.lamp(x, 8, LH - 0.35, { wide: 1, deep: 0.6, power: 14, warm: 0.6, show: false }); n.lamp(-17.8, 6.6, LH - 0.4, { wide: 0.3, deep: 0.3, power: 4, warm: 0.7, show: false });
  return room;
}

// ── 객석 ────────────────────────────────────────────────────

const WALK = -2.24, PIT = WALK - 1.08, DAIS = PIT + 0.9, ROOF = 10.6, OPEN = 9.4, TOP = 6.2, UPH = 4.2; // 가운데 통로, 맨 앞, 무대, 천장, 무대 입구의 반폭과 위, 3층 앞줄
const BODY = [[CX - 14, BACK], [CX + 14, BACK], [CX + 14, 20], [CX + 11, MOUTH], [CX + OPEN, MOUTH], [CX + 7.6, DEEP], [CX - 7.6, DEEP], [CX - OPEN, MOUTH], [CX - 11, MOUTH], [CX - 14, 20]];
const arc = (n, line, s, t, k = 10) => n.lathe(CX, O, line, s, { from: -t - 90, to: t - 90, n: k }), WAYS = 7.3; // 두 통로의 각도
function bank(n, { r0, count, pitch = 0.95, h0, up, walk = true, cap = 60 }) { // 무대를 감싼 한 구역. r0는 맨 앞줄, h0는 그 바닥
  for (let k = 0; k < count; k++) {
    const r = r0 + k * pitch, h = h0 + k * up, t = lim(r + 0.15), a = r - pitch + 0.15, b = r + 0.15, gap = (0.62 / r) / RAD, end = Math.min(cap + k * 1.2, t - (0.95 / r) / RAD);
    arc(n, [[b, h + up], [b, h], [a, h]], FLOOR, t); if (walk) n.deck([...run((e) => pol(b + 0.04, e), -t - 1.5, t + 1.5, 10), ...run((e) => pol(a - 0.04, e), t + 1.5, -t - 1.5, 10)], h);
    for (const [p, q, m] of [[-end, -WAYS - gap, 2], [-WAYS + gap, WAYS - gap, 3], [WAYS + gap, end, 2]]) D.row(n, run((e) => pol(r, e), p, q, m), h, { hex: "#8C3A2A", back: "#6A4426", wide: 0.55, tall: 0.9, stop: walk });
  }
}
function hall(n) {
  const room = n.room("예악당", BODY, { floor: PIT, high: ROOF - PIT, dark: true }); n.step = 2.4;
  n.wall([CX - 14, BACK], [CX + 14, BACK], 0, ROOF, SHELL, DOORS.map((x) => [x - CX + 14 - 1.1, x - CX + 14 + 1.1, 0, 2.4])); n.bar([CX - 14, BACK], [CX + 14, BACK], PIT, -0.05);
  for (const x of DOORS) { n.wall([x - 1.1, BACK], [x - 1.1, LY], 0, 2.4, DARK); n.wall([x + 1.1, LY], [x + 1.1, BACK], 0, 2.4, DARK); n.flat(box4(x - 1.1, LY, x + 1.1, BACK), 0.003, FLOOR); n.flat(box4(x - 1.1, LY, x + 1.1, BACK), 2.4, DARK, { down: true }); n.deck(box4(x - 1.1, LY - 0.1, x + 1.1, BACK + 0.1), 0); n.put(x, BACK, 0, 0, () => { for (const e of [-1, 1]) n.box(e * 1.18 - 0.08, 0, 0, e * 1.18 + 0.08, 0.05, 2.5, DARK, { faces: "NEW" }); n.sign(0, 0.04, 2.62, 0.5, 0.18, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 }); }); }
  // 옆벽: 아래는 토담, 위는 문살과 나무판이 번갈아 선다
  for (const s of [-1, 1]) for (const [a, b] of [[[14, BACK], [14, 20]], [[14, 20], [11, MOUTH]]]) {
    const p = [CX + s * a[0], a[1]], q = [CX + s * b[0], b[1]], go = (lo, hi, sk) => (s > 0 ? n.wall(p, q, lo, hi, sk) : n.wall(q, p, lo, hi, sk)); go(PIT, 1.7, EARTH); go(1.7, ROOF, SHELL); const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    n.put(...(s > 0 ? p : q), 0, turnOf(s > 0 ? p : q, s > 0 ? q : p), () => { n.sheet([l, 0.34, 1.64], [0, 0.34, 1.64], [0, 0, 1.98], [l, 0, 1.98], TILE, { step: 3 }); n.sheet([0, 0.34, 1.62], [l, 0.34, 1.62], [l, 0, 1.62], [0, 0, 1.62], RIDGE, { step: 4 }); n.sheet([l, 0.34, 1.58], [0, 0.34, 1.58], [0, 0.34, 1.65], [l, 0.34, 1.65], RIDGE, { step: 4 });
      for (const x of steps(0, l, 2.7)) { n.box(x - 0.95, 0, 2.7, x + 0.95, 0.05, 8.6, PAPER, { faces: "N", step: 4 }); for (const u of [-0.95, -0.57, -0.19, 0.19, 0.57, 0.95]) n.box(x + u - 0.03, 0, 2.7, x + u + 0.03, 0.12, 8.6, DARK, { faces: "NEW", step: 7 }); for (const h of [2.66, 3.4, 4.2, 5.6, 7.0, 7.8, 8.56]) n.box(x - 1, 0, h - 0.035, x + 1, 0.12, h + 0.035, DARK, { faces: "NTB" }); } });
  }
  // 바닥: 앞 두 단씩 완만하고 통로 뒤는 가파르다
  const r1 = 29.3, m1 = r1 + 0.95 * 8 + 0.15, r2 = m1 + 1.55 + 0.8, tb = lim(45.9), rear = [[CX - 14, BACK], [CX + 14, BACK], ...run((e) => pol(r2 + 0.95 * 7 + 0.15, e), tb, -tb, 10)];
  n.flat([[CX - 14, 20], [CX + 14, 20], [CX + 11, MOUTH], [CX - 11, MOUTH]], PIT, FLOOR); bank(n, { r0: r1, count: 9, h0: PIT, up: 0.12, cap: 14 }); const tm = lim(m1 + 0.8); arc(n, [[m1 + 1.6, WALK], [m1, WALK]], CARPET, tm); n.deck([...run((e) => pol(m1 + 1.7, e), -tm - 1, tm + 1, 10), ...run((e) => pol(m1 - 0.06, e), tm + 1, -tm - 1, 10)], WALK); bank(n, { r0: r2, count: 8, h0: WALK, up: 0.28 });
  n.flat(rear, 0, CARPET); n.deck([[CX - 14.2, BACK - 0.1], [CX + 14.2, BACK - 0.1], ...run((e) => pol(r2 + 0.95 * 7 + 0.11, e), tb + 1, -tb - 1, 10)], 0);
  // 객석을 가르는 토담: 통로 바깥쪽을 따라 층지고, 가운데 통로 앞을 두른다
  for (const s of [-1, 1]) { const T = (r) => s * (WAYS + (0.6 / r) / RAD); for (const [r0, k, h0, up] of [[r1, 9, PIT, 0.12], [r2, 8, WALK, 0.28]]) for (let i = 0; i < k; i += 3) { const m = Math.min(k, i + 3), a = r0 + i * 0.95 - 0.75, b = r0 + m * 0.95 - 0.83; dam(n, pol(a, T(a)), pol(b, T(b)), h0 + i * up, 0.72 + (m - i) * up * 0.6); } }
  for (const [p, q, k] of [[-lim(m1) + 2, -WAYS - 1.1, 3], [-WAYS + 1.1, WAYS - 1.1, 4], [WAYS + 1.1, lim(m1) - 2, 3]]) { const e = run((t) => pol(m1 + 0.2, t), p, q, k); for (let i = 0; i < k; i++) dam(n, e[i], e[i + 1], WALK - 0.1, 0.9); }
  // 3층 발코니석. 앞은 토담 꼴의 난간
  const rf = 40.6, t3 = lim(rf), t4 = lim(45.6); bank(n, { r0: rf + 0.95, count: 5, h0: UPH, up: 0.36, walk: false }); arc(n, [[rf + 0.3, UPH], [rf + 0.3, UPH + 0.8], [rf, UPH + 0.84], [rf - 0.02, UPH - 0.35], [rf + 0.4, UPH - 0.55]], CLAY, t3, 16); arc(n, [[rf + 0.42, UPH + 0.84], [rf + 0.14, UPH + 1.04], [rf - 0.14, UPH + 0.84]], TILE, t3, 16); arc(n, [[rf + 0.4, UPH - 0.55], [46.2, 3.1]], SHELL, t3, 12); const under = [[CX - 14, BACK], [CX + 14, BACK], ...run((e) => pol(46.2, e), lim(46.2), -lim(46.2), 10)]; n.flat(under, 3.1, SHELL, { down: true }); n.flat([[CX - 14, BACK], [CX + 14, BACK], ...run((e) => pol(rf + 0.95 * 5 + 0.15, e), t4, -t4, 10)], UPH + 5 * 0.36, FLOOR);
  for (const e of steps(-t3, t3, 6)) for (const r of [42.6, 45.4]) { const [x, y] = pol(r, e), h = UPH - 0.55 - ((r - rf - 0.4) / (46.2 - rf - 0.4)) * (UPH - 0.55 - 3.1) - 0.03; n.box(x - 0.13, y - 0.13, h, x + 0.13, y + 0.13, h + 0.02, GLOW, { faces: "B" }); } for (const e of [-11, 0, 11]) n.lamp(...pol(43.6, e), 3.2, { wide: 1, deep: 0.4, power: 5, warm: 0.6, show: false });
  // 천장: 어두운 나무 우물반자와 방패연 꼴의 음향 반사판
  n.flat(BODY.slice(0, 4).concat(BODY.slice(8)), ROOF, skin("#5A4230", "tile", { gloss: 0.1, size: 1.2 }), { down: true, step: 3 });
  for (const y of [18.6, 21.6, 24.6]) for (const x of [-9, -3, 3, 9]) n.box(CX + x - 0.18, y - 0.18, ROOF - 0.04, CX + x + 0.18, y + 0.18, ROOF - 0.01, GLOW, { faces: "B" });
  const r = dice(11), M = (c) => skin(c, "plain", { gloss: 0.2 }), [CR, CB, CG, CY] = ["#9A5346", "#566E8C", "#5F7F6B", "#BE9C58"].map(M), dress = [[CR, CY], [CB, CR], [CG, CY], [CR, CB], [CY, CG]]; let i = 0; for (const [y, h, tilt, xs] of [[33.6, 8.1, 24, [-6.2, 0, 6.2]], [29.6, 9.1, 16, [-7.6, -2.55, 2.55, 7.6]], [25.4, 9.7, 9, [-6.2, 0, 6.2]]]) for (const x of xs) kite(n, CX + x, y, h + r() * 0.15, tilt, dress[i++ % 5]);
  for (const [x, y] of [[-8, 18], [8, 18], [-7, 26], [7, 26], [0, 22]]) n.lamp(CX + x, y, ROOF - 0.3, { wide: 1.2, deep: 1.2, power: 24, warm: 0.6, show: false });
  stage(n); return room;
}
function kite(n, x, y, h, tilt, [c1, c2]) { // 방패연: 가운데 둥근 구멍, 대나무 살, 아래쪽의 색동 치마. 아래에서 올려다본다
  const W = 1.95, L = 2.45, R = 0.62, K = 20, c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD), P = (u, v, d = 0) => [x + u, y + v * c + d * s, h + v * s - d * c], m = [0, s, -c], edge = (t) => { const a = Math.cos(t), b = Math.sin(t), k = Math.min(W / Math.max(1e-6, Math.abs(a)), L / Math.max(1e-6, Math.abs(b))); return [a * k, b * k]; }, S = skin("#F1EBDB", "plain", { emit: 0.12 });
  const T = [...run((t) => t, 0, 2 * Math.PI, K), Math.atan2(L, W), Math.PI - Math.atan2(L, W), Math.PI + Math.atan2(L, W), 2 * Math.PI - Math.atan2(L, W)].sort((a, b) => a - b), A = T.map((t) => n.dot(P(Math.cos(t) * R, Math.sin(t) * R), m, 0, 0, S)), B = T.map((t) => n.dot(P(...edge(t)), m, 0, 0, S)); for (let i = 0; i + 1 < T.length; i++) { n.heap.quad(B[i + 1], B[i], A[i], A[i + 1]); }
  const flat = (a, b, d, e, sk) => n.sheet(P(d, b, 0.012), P(a, b, 0.012), P(a, e, 0.012), P(d, e, 0.012), sk); flat(-W, -L, 0, -L * 0.42, c1); flat(0, -L, W, -L * 0.42, c2); flat(-W, -L * 0.42, W, -L * 0.36, INK); flat(-W, L * 0.86, W, L, c2); // 치마와 머리
  for (const [a, b] of [[[-W, -L], [W, L]], [[W, -L], [-W, L]], [[0, -L], [0, L]], [[-W, 0], [W, 0]], [[-W, L], [W, L]], [[-W, -L], [W, -L]], [[-W, -L], [-W, L]], [[W, -L], [W, L]]]) n.rod(P(...a, 0.03), P(...b, 0.03), 0.03, TIMBER, { n: 4, cap: false });
  n.lathe(x, y, [[0, h + 0.42], [0.3, h + 0.42]], GLOW, { n: 10 }); for (const [a, b] of [[-W, L], [W, L], [-W, -L], [W, -L]]) { const p = P(a, b); n.rod(p, [p[0], p[1], ROOF], 0.012, INK, { n: 3, cap: false }); }
}

// ── 무대 ────────────────────────────────────────────────────

function stage(n) {
  const L = CX - OPEN, Rr = CX + OPEN, floor = [[CX - 9.4, EDGE], [CX + 9.4, EDGE], [Rr, MOUTH], [CX + 7.6, DEEP], [CX - 7.6, DEEP], [L, MOUTH]]; n.step = 1.8;
  n.flat(floor, DAIS, BOARDS); n.deck([[CX - 9.5, EDGE], [CX + 9.5, EDGE], [CX + 9.5, MOUTH], [CX + 7.8, DEEP + 0.1], [CX - 7.8, DEEP + 0.1], [CX - 9.5, MOUTH]], DAIS); n.wall([CX + 9.4, EDGE], [CX - 9.4, EDGE], PIT, DAIS, DARK); n.bar([CX - 11, EDGE], [CX + 11, EDGE], PIT, DAIS - 0.05);
  for (const s of [-1, 1]) { const x = CX + s * 10.2; n.box(x - 0.8, EDGE, PIT, x + 0.8, MOUTH, DAIS, DARK, { faces: "ST" }); n.deck(box4(x - 0.85, EDGE, x + 0.85, MOUTH), DAIS); for (let k = 0; k < 5; k++) { const h = PIT + 0.18 * (k + 1), y = EDGE - 1.5 + k * 0.3; n.box(CX + s * 8.95 - 0.55, y, PIT, CX + s * 8.95 + 0.55, EDGE, h, TIMBER, { faces: "SEWT" }); n.deck(box4(CX + s * 8.95 - 0.55, y, CX + s * 8.95 + 0.55, EDGE + 0.05), h); } }
  // 무대 틀: 옻칠한 기둥과 기와를 얹은 처마
  for (const s of [-1, 1]) { const a = [CX + s * 11, MOUTH], b = [CX + s * OPEN, MOUTH]; s > 0 ? n.wall(a, b, DAIS, ROOF, SHELL) : n.wall(b, a, DAIS, ROOF, SHELL); n.lathe(CX + s * (OPEN + 0.1), MOUTH - 0.25, [[0.34, DAIS], [0.3, DAIS + 0.3], [0.28, TOP]], PILLAR, { n: 14 }); n.stop(run((t) => [CX + s * (OPEN + 0.1) + Math.cos(t * RAD) * 0.35, MOUTH - 0.25 + Math.sin(t * RAD) * 0.35], 0, 315, 7), 3); }
  n.wall([Rr, MOUTH], [L, MOUTH], TOP, ROOF, SHELL); n.box(CX - 11, MOUTH - 0.4, TOP - 0.1, CX + 11, MOUTH, TOP + 0.5, TIMBER, { faces: "NSB", step: 3 }); n.sheet([CX - 11, MOUTH - 1.1, TOP + 0.5], [CX + 11, MOUTH - 1.1, TOP + 0.5], [CX + 11, MOUTH, TOP + 1.2], [CX - 11, MOUTH, TOP + 1.2], TILE, { step: 3 }); n.box(CX - 11, MOUTH - 1.12, TOP + 0.4, CX + 11, MOUTH - 1.02, TOP + 0.52, RIDGE, { faces: "SB", step: 4 }); n.sheet([CX - 11, MOUTH, TOP + 0.5], [CX + 11, MOUTH, TOP + 0.5], [CX + 11, MOUTH - 1.1, TOP + 0.42], [CX - 11, MOUTH - 1.1, TOP + 0.42], TIMBER, { step: 3 });
  for (const x of steps(CX - 10.6, CX + 10.6, 0.66)) n.rod([x, MOUTH - 1.05, TOP + 0.36], [x, MOUTH, TOP + 0.4], 0.06, GREEN, { n: 5 });
  // 나무 반향벽과 금빛 틀의 붉은 비단 판
  n.wall([Rr, MOUTH], [CX + 7.6, DEEP], DAIS, TOP + 0.4, SHELL); n.wall([CX - 7.6, DEEP], [L, MOUTH], DAIS, TOP + 0.4, SHELL); n.wall([CX + 7.6, DEEP], [CX - 7.6, DEEP], DAIS, TOP + 0.4, SHELL); n.flat([[L, MOUTH], [Rr, MOUTH], [CX + 7.6, DEEP], [CX - 7.6, DEEP]], TOP + 0.3, SHELL, { down: true });
  n.put(CX, DEEP, DAIS, 180, () => { for (let k = -2; k <= 2; k++) { const x = k * 2.9, h = 6.4 - Math.abs(k) * 0.5; n.box(x - 1.38, 0.05, 0.3, x + 1.38, 0.12, h, RED, { faces: "NEWT", step: 2 }); for (const [a, b, c, d] of [[-1.42, 0.2, -1.32, h + 0.06], [1.32, 0.2, 1.42, h + 0.06], [-1.42, 0.2, 1.42, 0.32], [-1.42, h - 0.04, 1.42, h + 0.08]]) n.box(x + a, 0.04, b, x + c, 0.17, d, GOLD, { faces: "NEWTB" }); } });
  for (const s of [-1, 1]) for (const y of [39, 42, 45]) { const x = CX + s * (OPEN - ((y - MOUTH) * (OPEN - 7.6)) / (DEEP - MOUTH)); n.box(Math.min(x, x - s * 0.18), y - 0.14, DAIS, Math.max(x, x - s * 0.18), y + 0.14, TOP + 0.3, DARK, { faces: "NSEW", step: 4 }); }
  for (const y of [38, 41, 44]) for (const x of [-5, -1.7, 1.7, 5]) n.box(CX + x - 0.14, y - 0.14, TOP + 0.24, CX + x + 0.14, y + 0.14, TOP + 0.27, GLOW, { faces: "B" }); for (const [x, y] of [[-4.5, 39.5], [4.5, 39.5], [0, 43.5]]) n.lamp(CX + x, y, TOP + 0.1, { wide: 1, deep: 1, power: 17, warm: 0.6, show: false });
  // 악기. 앞은 객석 쪽
  const at = (x, y, f, t = 180) => n.put(CX + x, y, DAIS, t, () => f(n)); n.flat(box4(CX - 4.6, 37.4, CX + 4.6, 41.2), DAIS + 0.006, skin("#C9B684", "cloth")); for (const [a, b, c, d] of [[-4.6, 37.4, 4.6, 37.55], [-4.6, 41.05, 4.6, 41.2], [-4.6, 37.55, -4.45, 41.05], [4.45, 37.55, 4.6, 41.05]]) n.flat(box4(CX + a, b, CX + c, d), DAIS + 0.01, INK);
  at(-4.1, 44.6, bells, 172); at(4.1, 44.6, stones, 188); at(0, 45.4, greatDrum); at(-6.6, 41.4, sitDrum, 150); at(6.6, 41.8, chuk, 200); at(6.7, 39.4, tiger, 215);
  for (const [k, x] of [-3.5, -1.2, 1.2, 3.5].entries()) at(x, 38.6, (m) => zither(m, k % 2)); for (const x of [-2.4, 0, 2.4]) at(x, 40.3, hourglass);
}
function cushion(n, x, y, s) { n.soft(x - 0.32, y - 0.32, 0, x + 0.32, y + 0.32, 0.09, 0.04, s); }
function frame(n, w, tall, foot) { // 악기를 거는 틀: 받침, 기둥, 가로대 둘, 위의 색깃
  for (const e of [-1, 1]) { n.soft(e * w - 0.17, -0.42, 0, e * w + 0.17, 0.42, 0.26, 0.09, foot); n.box(e * w - 0.045, -0.045, 0.2, e * w + 0.045, 0.045, tall, LACQ, { faces: "NSEW" }); n.lathe(e * w, 0, [[0.07, tall], [0.09, tall + 0.08], [0, tall + 0.2]], GOLD, { n: 7 }); n.rod([e * (w + 0.05), 0, tall - 0.04], [e * (w + 0.42), 0, tall + 0.14], 0.045, GREEN, { r2: 0.02, n: 6 }); n.rod([e * (w + 0.4), 0, tall + 0.12], [e * (w + 0.4), 0, tall - 0.75], 0.022, skin("#C2453A", "cloth"), { n: 5 }); }
  for (const h of [tall - 0.1, tall * 0.56]) n.box(-w, -0.05, h - 0.06, w, 0.05, h + 0.06, LACQ, { faces: "NSTB" }); for (let k = -2; k <= 2; k++) { const x = k * w * 0.42; n.lathe(x, 0, [[0.05, tall - 0.04], [0.09, tall + 0.1], [0.03, tall + 0.2], [0.06, tall + 0.27], [0, tall + 0.34]], [GOLD, BLUE, LACQ][(k + 3) % 3], { n: 6 }); }
  n.stop(box4(-w - 0.4, -0.45, w + 0.4, 0.45), tall);
}
function bells(n) { frame(n, 1.25, 1.95, WHITE); for (const h of [1.79, 1.03]) for (let i = 0; i < 8; i++) { const x = -1.03 + i * 0.294, k = 1 - i * 0.03; n.rod([x, 0, h - 0.14], [x, 0, h], 0.015, GOLD, { n: 4, cap: false }); n.lathe(x, 0, [[0.1 * k, h - 0.46], [0.112 * k, h - 0.34], [0.1 * k, h - 0.2], [0.06 * k, h - 0.14], [0, h - 0.13]], skin("#8A6A32", "metal", { gloss: 0.6 }), { n: 9 }); } }
function stones(n) { frame(n, 1.25, 1.95, skin("#D8D8D0", "plain", { gloss: 0.3 })); for (const h of [1.79, 1.03]) for (let i = 0; i < 8; i++) { const x = -1.03 + i * 0.294; n.rod([x, 0, h - 0.12], [x, 0, h], 0.012, LACQ, { n: 4, cap: false }); const a = [[-0.12, h - 0.42], [-0.04, h - 0.44], [0.01, h - 0.2], [0.13, h - 0.26], [0.13, h - 0.17], [0, h - 0.1], [-0.05, h - 0.12]]; for (const y of [0.025, -0.025]) { const m = [0, Math.sign(y), 0], p = a.map(([u, z]) => n.dot([x + u, y, z], m, u, z, JADE)), o = n.dot([x - 0.02, y, h - 0.18], m, 0, 0, JADE); for (let j = 0; j < 7; j++) y > 0 ? n.heap.face(o, p[(j + 1) % 7], p[j]) : n.heap.face(o, p[j], p[(j + 1) % 7]); } } }
function barrel(n, x, h, r, l, s, k = 18) { // 앞뒤(y)로 누운 북통과 두 가죽
  const line = [[-l / 2, r * 0.86], [-l / 4, r], [l / 4, r], [l / 2, r * 0.86]], ids = line.map(([y, q], j) => run((t) => n.dot([x + Math.cos(t) * q, y, h + Math.sin(t) * q], [Math.cos(t), 0, Math.sin(t)], t * q, y, s), 0, 2 * Math.PI, k)); for (let j = 0; j < 3; j++) for (let i = 0; i < k; i++) n.heap.quad(ids[j][i + 1], ids[j][i], ids[j + 1][i], ids[j + 1][i + 1]);
  for (const e of [-1, 1]) for (const [q, d, sk] of [[r * 0.86, 0, HIDE], [r * 0.4, 0.006, LACQ], [r * 0.2, 0.012, BLUE]]) { const y = e * (l / 2 + d), m = [0, e, 0], o = n.dot([x, y, h], m, 0, 0, sk), p = run((t) => n.dot([x + Math.cos(t) * q, y, h + Math.sin(t) * q], m, 0, 0, sk), 0, 2 * Math.PI, k); for (let i = 0; i < k; i++) e > 0 ? n.heap.face(o, p[i + 1], p[i]) : n.heap.face(o, p[i], p[i + 1]); }
}
function greatDrum(n) { // 건고: 기둥에 꿴 큰 북, 두 층의 지붕, 꼭대기의 흰 학
  for (const t of [45, 135]) { const c = Math.cos(t * RAD) * 0.85, s = Math.sin(t * RAD) * 0.85; n.rod([-c, -s, 0.12], [c, s, 0.12], 0.08, LACQ, { n: 6 }); for (const e of [-1, 1]) n.soft(e * c - 0.16, e * s - 0.16, 0, e * c + 0.16, e * s + 0.16, 0.26, 0.08, YELLOW); } n.rod([0, 0, 0.1], [0, 0, 3.3], 0.07, LACQ, { n: 8 }); barrel(n, 0, 1.6, 0.62, 1.25, LACQ);
  for (const [w, h] of [[0.85, 2.5], [0.6, 2.95]]) { n.box(-w, -w, h, w, w, h + 0.24, h > 2.7 ? GREEN : LACQ, { faces: "NSEWB" }); n.box(-w - 0.06, -w - 0.06, h + 0.22, w + 0.06, w + 0.06, h + 0.3, GOLD, { faces: "NSEWTB" }); for (const a of [-1, 1]) for (const b of [-1, 1]) n.rod([a * w, b * w, h], [a * w, b * w, h - 0.5], 0.03, [BLUE, YELLOW][(a + b + 2) >> 1 & 1], { n: 5 }); for (const e of steps(-w, w, 0.28)) { n.box(e - 0.05, w, h + 0.05, e + 0.05, w + 0.01, h + 0.17, GOLD, { faces: "N" }); n.box(e - 0.05, -w - 0.01, h + 0.05, e + 0.05, -w, h + 0.17, GOLD, { faces: "S" }); } }
  n.soft(-0.1, -0.24, 3.3, 0.1, 0.2, 3.5, 0.08, WHITE, { under: true }); n.rod([0, 0.18, 3.44], [0, 0.34, 3.74], 0.035, WHITE, { r2: 0.025, n: 6 }); n.rod([0, 0.34, 3.74], [0, 0.52, 3.72], 0.03, INK, { r2: 0.006, n: 5 }); for (const s of [-1, 1]) both(n, [s * 0.08, 0.1, 3.42], [s * 0.08, -0.2, 3.42], [s * 0.6, -0.3, 3.66], [s * 0.5, 0, 3.68], WHITE); n.stop(box4(-0.75, -0.75, 0.75, 0.75), 3);
}
function sitDrum(n) { for (const e of [-1, 1]) { n.box(e * 0.62 - 0.05, -0.05, 0.1, e * 0.62 + 0.05, 0.05, 1.5, LACQ, { faces: "NSEW" }); n.box(e * 0.62 - 0.07, -0.35, 0, e * 0.62 + 0.07, 0.35, 0.12, LACQ, { faces: "NSEWT" }); } n.box(-0.72, -0.05, 1.42, 0.72, 0.05, 1.54, LACQ, { faces: "NSEWTB" }); n.lathe(0, 0, [[0.08, 1.54], [0.12, 1.64], [0, 1.8]], GOLD, { n: 7 }); barrel(n, 0, 0.82, 0.46, 0.34, BLUE, 16); n.stop(box4(-0.75, -0.38, 0.75, 0.38), 1.6); }
function chuk(n) { n.box(-0.55, -0.55, 0, 0.55, 0.55, 0.1, LACQ, { faces: "NSEWT" }); const a = 0.3, b = 0.42; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) n.sheet([p[0] * a, p[1] * a, 0.1], [q[0] * a, q[1] * a, 0.1], [q[0] * b, q[1] * b, 0.75], [p[0] * b, p[1] * b, 0.75], GREEN); n.flat(box4(-b, -b, b, b), 0.75, GREEN); n.lathe(0, 0, [[0.09, 0.755], [0, 0.755]], INK, { n: 10 }); n.rod([0, 0, 0.6], [0.1, 0, 1.25], 0.03, LACQ, { r2: 0.045, n: 7 }); n.stop(box4(-0.55, -0.55, 0.55, 0.55), 1.2); }
function tiger(n) { const S = skin("#E2DCCB", "plain"); n.box(-0.75, -0.32, 0, 0.75, 0.32, 0.28, GREEN, { faces: "NSEWT" }); n.soft(-0.55, -0.17, 0.28, 0.4, 0.17, 0.6, 0.12, S); n.soft(0.32, -0.16, 0.36, 0.68, 0.16, 0.68, 0.11, S, { under: true }); for (let i = 0; i < 9; i++) n.box(-0.48 + i * 0.085, -0.05, 0.58, -0.44 + i * 0.085, 0.05, 0.68, INK); for (const e of [-1, 1]) { n.box(0.6, e * 0.08 - 0.02, 0.55, 0.69, e * 0.08 + 0.02, 0.59, INK); n.rod([0.42, e * 0.11, 0.64], [0.4, e * 0.13, 0.75], 0.04, S, { r2: 0.015, n: 5 }); } n.rod([-0.52, 0, 0.45], [-0.75, 0, 0.7], 0.04, S, { r2: 0.02, n: 6 }); n.stop(box4(-0.75, -0.32, 0.75, 0.32), 0.8); }
function zither(n, dark) { // 가야금(밝은 오동나무)과 거문고(짙은 것): 비스듬히 놓인 긴 울림통과 줄, 안족
  const W = dark ? skin("#5A3822", "grain", { gloss: 0.4 }) : skin("#A8743E", "grain", { gloss: 0.4 }), a = 0.24, low = (x) => 0.12 + (x + 0.78) * 0.07; const P = (x, y, d) => [x, y, low(x) + d]; n.put(0, 0.35, 0, 8, () => {
    n.sheet(P(-0.78, -a / 2, 0.1), P(0.78, -a / 2, 0.1), P(0.78, a / 2, 0.1), P(-0.78, a / 2, 0.1), W); for (const [p, q] of [[[-0.78, -a / 2], [0.78, -a / 2]], [[0.78, -a / 2], [0.78, a / 2]], [[0.78, a / 2], [-0.78, a / 2]], [[-0.78, a / 2], [-0.78, -a / 2]]]) n.sheet(P(...p, 0), P(...q, 0), P(...q, 0.1), P(...p, 0.1), DARK); const k = dark ? 6 : 8; for (let i = 0; i < k; i++) { const y = -a / 2 + 0.03 + (i * (a - 0.06)) / (k - 1); n.box(-0.7, y - 0.0025, low(0) + 0.128, 0.7, y + 0.0025, low(0) + 0.131, WHITE, { faces: "T" }); n.box(-0.35 + i * 0.09, y - 0.012, low(-0.35 + i * 0.09) + 0.1, -0.33 + i * 0.09, y + 0.012, low(0) + 0.13, HIDE, { faces: "NSEW" }); } });
  cushion(n, 0, -0.35, dark ? BLUE : LACQ); n.stop(box4(-0.8, -0.65, 0.8, 0.6), 0.5);
}
function hourglass(n) { // 장구: 허리가 잘록한 통
  const line = [[-0.32, 0.22], [-0.3, 0.2], [-0.08, 0.06], [0.08, 0.06], [0.3, 0.2], [0.32, 0.22]], k = 14, h = 0.24, ids = line.map(([x, q]) => run((t) => n.dot([x, Math.cos(t) * q, h + Math.sin(t) * q], [0, Math.cos(t), Math.sin(t)], t * q, x, LACQ), 0, 2 * Math.PI, k)); for (let j = 0; j < 5; j++) for (let i = 0; i < k; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  for (const e of [-1, 1]) { const m = [e, 0, 0], o = n.dot([e * 0.325, 0, h], m, 0, 0, HIDE), p = run((t) => n.dot([e * 0.325, Math.cos(t) * 0.24, h + Math.sin(t) * 0.24], m, 0, 0, HIDE), 0, 2 * Math.PI, k); for (let i = 0; i < k; i++) e > 0 ? n.heap.face(o, p[i], p[i + 1]) : n.heap.face(o, p[i + 1], p[i]); } for (let i = 0; i < 7; i++) { const t = (i / 7) * 2 * Math.PI; n.rod([-0.32, Math.cos(t) * 0.22, h + Math.sin(t) * 0.22], [0.32, Math.cos(t + 0.45) * 0.22, h + Math.sin(t + 0.45) * 0.22], 0.007, WHITE, { n: 3, cap: false }); }
  cushion(n, 0, -0.6, YELLOW); n.stop(box4(-0.35, -0.3, 0.35, 0.3), 0.5);
}

export function build(n) {
  const a = lobby(n), b = hall(n); n.link(a, b, 10);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.6, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
