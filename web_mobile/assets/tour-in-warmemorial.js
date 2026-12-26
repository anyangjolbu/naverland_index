// 전쟁기념관 안: 유리문에서 앞홀을 지나면 천장의 둥근 구멍 위로 그림을 두른 돔이 열린 중앙홀이다.
// 곧장 가면 흉상이 늘어선 길 끝에 검은 물그릇이 놓인 호국추모실, 오른쪽은 거북선이 선 전쟁역사실, 왼쪽은 비행기가 걸린 대형장비실이다.
// 중앙홀의 가운데 C(0, 40.9)는 겉모습의 돔 가운데와 같다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside11";
import * as D from "./tour-decor.js?v=20261226inside11";

export const SITE = {
  name: "전쟁기념관", short: "전쟁기념관", at: [-1490.97, 3364.46], n: [0.05286, -0.9986], h: 4.81, wide: 6, tall: 3.2, porch: 3.6,
  sure: "실제: 중앙홀 천장의 둥근 구멍과 그림을 두른 돔, 방사형 등, 호국추모실의 검은 물그릇과 고리와 산 새김, 돌벽의 높은 홀에 선 거북선, 흰 기둥 사이에 비행기가 걸리고 전차가 선 대형장비실(공개된 사진). 어림: 방의 자리와 모든 치수, 배와 비행기와 전차의 생김새, 흉상의 수. 돔의 그림은 색과 결만 본떠 새로 그렸고, 유엔실과 6·25전쟁실은 짓지 않았다",
};

const RAD = Math.PI / 180, CY = 40.9, R = 14.5, LOW = -5.2, on = (r, t, y = CY) => [Math.sin(t * RAD) * r, y - Math.cos(t * RAD) * r], run = (f, a, b, k) => Array.from({ length: k + 1 }, (_, i) => f(a + ((b - a) * i) / k)); // on: 남쪽(문 쪽)에서 오른쪽으로 t도
const GRANITE = skin("#8F9091", "dots", { gloss: 0.85, size: 1.2 }), STONE = skin("#BDB4A4", "stone", { gloss: 0.25, size: 1.6 }), LIGHTSTONE = skin("#C4C1B9", "stone", { gloss: 0.25, size: 1.5 }), DARKST = skin("#4A4038", "marble", { gloss: 0.6, size: 1.6 }), BLACK = skin("#141313", "plain", { gloss: 0.6 }), WHITE = skin("#DAD8D2", "plain", { gloss: 0.2 }), GLOW = skin("#FFF6E4", "plain", { emit: 1 }), STEEL = skin("#A9ACAD", "metal", { gloss: 0.7 }), IRON = skin("#55524C", "metal", { gloss: 0.5 }), COPPER = skin("#B5673A", "metal", { gloss: 0.7 });
const WOOD = skin("#5C3B24", "plank", { gloss: 0.3, size: 0.32 }), WOOD2 = skin("#74492A", "plank", { gloss: 0.3, size: 0.4 }), BEAM = skin("#3E2818", "grain", { gloss: 0.3 }), SAIL = skin("#A67C48", "cloth"), OLIVE = skin("#5C6238", "plain", { gloss: 0.3 }), OLIVE2 = skin("#474C2C", "plain", { gloss: 0.3 }), SILVER = skin("#A9AFB3", "metal", { gloss: 0.7 }), RUBBER = skin("#232321", "plain", { gloss: 0.2 });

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
const both = (n, a, b, c, d, s) => { n.sheet(a, b, c, d, s); n.sheet(b, a, d, c, s); }, steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); }, turnOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
const ball = (n, x, y, h, r, s, k = 10) => n.lathe(x, y, Array.from({ length: 7 }, (_, i) => [Math.max(0, Math.sin((i / 6) * Math.PI)) * r, h - Math.cos((i / 6) * Math.PI) * r]), s, { n: k });

// ── 앞홀 ────────────────────────────────────────────────────

const [SX, SY] = on(R, 20), LH = 8.4; // 중앙홀로 트인 자리의 반폭과 y, 앞홀의 천장
function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.35, t = 0.24;
  n.flat(box4(-W, 0, W, t), 0.002, GRANITE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, STEEL, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], IRON); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], IRON); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], IRON);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}
function front(n) {
  const F = 0.24, X = 15, Y = 27, room = n.room("전쟁기념관 앞홀", [[-3, 0.02], [3, 0.02], [3, F], [X, F], [X, Y], [SX, Y], [SX, SY + 0.05], [-SX, SY + 0.05], [-SX, Y], [-X, Y], [-X, F], [-3, F]], { high: LH }); n.step = 2;
  n.flat(box4(-X, F, X, Y), 0, GRANITE); n.flat(box4(-SX, Y, SX, SY), 0, GRANITE); n.flat(box4(-X, F, X, Y), LH, WHITE, { down: true, step: 3 }); door(n);
  for (const [a, b] of [[-X, -3], [3, X], [-3, 3]]) {
    const low = a === -3 ? SITE.tall + 0.12 : 0.12; n.pane([a, F], [b, F], low, LH - 0.4, { panes: a === -3 ? 3 : 6, open: 0.8 }); n.bar([a, F], [b, F], a === -3 ? low : 0, LH);
    for (const x of steps(a, b, 2)) n.box(x - 0.04, F, low, x + 0.04, F + 0.14, LH - 0.4, STEEL, { faces: "NEW" }); for (const h of a === -3 ? [low - 0.12] : [0, 3.2, 5.8]) n.box(a, F, h, b, F + 0.12, h + 0.1, STEEL, { faces: "NTB", step: 4 });
  }
  n.wall([-X, F], [X, F], LH - 0.4, LH, STONE); n.wall([X, F], [X, Y], 0, LH, STONE); n.wall([-X, Y], [-X, F], 0, LH, STONE); n.wall([X, Y], [SX, Y], 0, LH, STONE); n.wall([-SX, Y], [-X, Y], 0, LH, STONE); n.wall([SX, Y], [-SX, Y], 6.4, LH, STONE); n.wall([SX, Y], [SX, SY], 0, 6.4, DARKST); n.wall([-SX, SY], [-SX, Y], 0, 6.4, DARKST); n.flat(box4(-SX, Y, SX, SY), 6.4, DARKST, { down: true });
  n.flat(box4(-0.35, 1, 0.35, Y), 0.004, BLACK, { step: 6 }); for (const y of [7, 14, 21]) n.flat(box4(-X, y - 0.15, X, y + 0.15), 0.003, DARKST, { step: 6 });
  for (const s of [-1, 1]) for (const y of [7, 14, 21]) { n.box(s * 9.4 - 0.6, y - 0.6, 0, s * 9.4 + 0.6, y + 0.6, LH, STONE, { faces: "NSEW", stop: true, step: 3 }); n.box(s * 9.4 - 0.64, y - 0.64, 0, s * 9.4 + 0.64, y + 0.64, 0.3, DARKST, { faces: "NSEWT" }); }
  for (const x of [-5.4, 0, 5.4]) for (const y of steps(2, 26, 4)) n.box(x - 1.5, y - 0.07, LH - 0.03, x + 1.5, y + 0.07, LH - 0.005, GLOW, { faces: "B" });
  for (const [x, y] of [[-6, 6], [6, 6], [0, 13], [-6, 20], [6, 20]]) n.lamp(x, y, LH - 0.1, { wide: 2, deep: 0.3, power: 9, warm: 0.4, show: false });
  n.put(-X + 2, 10, 0, 90, () => D.reception(n, { wide: 6, deep: 0.8, hex: "#5B4632", top: "#CFCBC1" })); n.put(-X + 0.02, 10, 0, -90, () => n.sign(0, 0.02, 3.4, 4, 0.5, "안내", { ink: "#3A332A", weight: 800 }));
  n.put(X - 0.02, 13, 0, 90, () => { n.box(-7, 0, 1.4, 7, 0.08, 5, DARKST, { faces: "NEWTB", step: 4 }); n.sign(0, 0.1, 4.1, 11, 0.8, "전쟁을 기억하여 평화를 지킨다", { ink: "#EDE3CF", weight: 700 }); n.sign(0, 0.1, 2.9, 12, 0.34, "곧장 호국추모실   왼쪽 대형장비실   오른쪽 전쟁역사실", { ink: "#CDBE9F" }); });
  for (const s of [-1, 1]) n.put(s * 7, 24.6, 0, 0, () => { n.box(-1.1, -0.25, 0.36, 1.1, 0.25, 0.44, BEAM, { faces: "NSEWTB", stop: true }); for (const x of [-0.9, 0.9]) n.box(x - 0.06, -0.2, 0, x + 0.06, 0.2, 0.36, IRON, { faces: "NSEW" }); });
  n.put(0, Y - 0.02, 0, 180, () => n.sign(0, 0, 7.3, 7, 0.7, "중앙홀", { ink: "#3A332A", weight: 800 }));
  return room;
}

// ── 중앙홀 ──────────────────────────────────────────────────

const TURNS = [20, 30, 40, 50, 60, 70, 80, 100, 110, 120, 130, 140, 150, 160, 166, 194, 200, 210, 220, 230, 240, 250, 260, 280, 290, 300, 310, 320, 330, 340], ROUND = TURNS.map((t) => on(R, t)), EH = 4.4, NH = 5, CH = 7;
function dome(n) {
  const room = n.room("중앙홀", [on(R, 0), on(R, 10), ...ROUND, on(R, 350)], { high: 21, dark: true }); n.step = 2.2;
  n.flat(ROUND, 0, GRANITE); n.flat(ROUND, CH, WHITE, { down: true, step: 3, holes: [run((t) => on(8.4, t), 0, 345, 23)] });
  ROUND.forEach((a, i) => { const b = ROUND[(i + 1) % ROUND.length], t = TURNS[i], low = t === 340 ? 6.4 : t === 80 || t === 260 ? EH : t === 166 ? NH : 0; n.wall(a, b, low, CH, low || i % 3 === 1 ? DARKST : STONE); });
  const ray = (t, r0, r1, w, h, s, up) => { const p = (r, e) => { const [x, y] = on(r, t); return [x + Math.cos(t * RAD) * e, y + Math.sin(t * RAD) * e, h]; }; up ? n.sheet(p(r0, w), p(r0, -w), p(r1, -w), p(r1, w), s) : n.sheet(p(r0, -w), p(r0, w), p(r1, w), p(r1, -w), s); };
  for (let t = 0; t < 360; t += 15) ray(t, 9.4, 13.6, 0.07, CH - 0.012, GLOW, false); for (let t = 7.5; t < 360; t += 15) ray(t, 4.6, 12.5, t % 45 === 7.5 ? 0.16 : 0.05, 0.004, BLACK, true);
  // 돔: 안으로 기운 벽에 푸른 붓질과 붉은 붓질이 소용돌이치고, 꼭대기에 흰 살과 둥근 빛
  n.lathe(0, CY, [[8.4, CH + 0.7], [8.4, CH]], WHITE, { n: 24 }); n.lathe(0, CY, [[11.4, CH + 0.7], [8.4, CH + 0.7]], WHITE, { n: 24 }); n.lathe(0, CY, [[8.38, CH + 0.12], [8.38, CH + 0.02]], GLOW, { n: 24 });
  const K = 72, M = 10, r = dice(1994), P = (t, e, d = 0) => [...on(11.4 - 5 * e ** 1.15 - d, t), CH + 0.7 + 10.2 * e - d * 0.4], HUE = { b: ["#2E5E94", "#3F7DB4", "#1F3F70", "#6FA3C8", "#27517F"], r: ["#A83434", "#C24A40", "#7E242B", "#D8735C", "#B23A3A"], g: ["#4A5058", "#7C8084", "#2C3137", "#A39D92", "#575C60"], t: ["#A58A62", "#8C7450", "#CBB48A", "#6F5B40", "#9A8058"] };
  const tone = (t, e) => { const w = (t + e * 70 + 14 * Math.sin(e * 9 + t * 0.05) + r() * 14 + 720) % 360; return skin(HUE[w < 140 ? "b" : w < 165 ? "t" : w < 268 ? "r" : w < 285 ? "t" : "g"][Math.floor(r() * 5)], "cloth", { emit: 0.05 }); }, lean = (t) => { const [x, y] = on(-0.9, t); return [x, y, -0.42]; };
  const net = Array.from({ length: M + 1 }, (_, q) => Array.from({ length: K + 1 }, (_, k) => n.dot(P((k * 360) / K, q / M), lean((k * 360) / K), k, q, tone((k * 360) / K, q / M)))); for (let q = 0; q < M; q++) for (let k = 0; k < K; k++) n.heap.quad(net[q][k + 1], net[q][k], net[q + 1][k], net[q + 1][k + 1]);
  for (let k = 0; k < 270; k++) { const t0 = r() * 360, e0 = 0.03 + r() * 0.86, far = 16 + r() * 34, rise = 0.1 + r() * 0.24, bend = r() * 0.12, w = 0.022 + r() * 0.045, c = tone(t0, e0), at = (v, m) => { const e = Math.min(0.985, Math.max(0.01, e0 + rise * v * v + bend * Math.sin(v * 6) + m * w * Math.sin(Math.PI * Math.min(1, 0.12 + v)))); return P(t0 + far * v, e, 0.03 + (k % 9) * 0.01); }, L = run((v) => [at(v, 1), at(v, -1)].map((p) => n.dot(p, lean(t0 + far * v), v * 5, 0, c)), 0, 1, 8); for (let v = 0; v < 8; v++) n.heap.quad(L[v + 1][1], L[v][1], L[v][0], L[v + 1][0]); }
  n.lathe(0, CY, [[1.9, 20.4], [4, 19.6], [6, 18.3], [6.5, 17.85]], skin("#C9C5BB", "plain", { emit: 0.08 }), { n: 24 }); n.lathe(0, CY, [[0, 20.35], [1.9, 20.35]], GLOW, { n: 20 });
  for (let t = 0; t < 360; t += 30) { const [x0, y0] = on(1.9, t), [x1, y1] = on(6.2, t); n.rod([x0, y0, 20.2], [x1, y1, 18.0], 0.13, WHITE, { n: 5, cap: false }); if (t % 60 === 0) for (const d of [-9, 9]) ray(t + d, 5.6, 6.1, 0.3, 18.0, GLOW, false); }
  // 한가운데: 검은 둥근 단 위의 금빛 보리밭
  n.lathe(0, CY, [[3.3, 0], [3.3, 0.82], [3.05, 0.9], [2.9, 0.86], [2.9, 0.62], [0, 0.62]], BLACK, { n: 32 }); n.stop(run((t) => on(3.35, t), 0, 345, 23), 1.9);
  for (let i = 0; i < 150; i++) { const a = r() * 360, q = Math.sqrt(r()) * 2.7, [x, y] = on(q, a), h = 0.95 + r() * 0.3, w = 0.09; n.sheet([x - w, y, 0.62], [x + w, y, 0.62], [x + w * 0.4, y, h], [x - w * 0.4, y, h], skin(i % 3 ? "#C79A34" : "#8E8A3C", "leaf", { emit: 0.1 })); }
  for (let t = 0; t < 360; t += 22.5) { const a = on(3.2, t), b = on(3.2, t + 22.5); n.clear(a, b, 0.92, 1.75, "#B9CCC8"); n.rod([...a, 1.78], [...b, 1.78], 0.02, STEEL, { n: 4, cap: false }); }
  for (const [a, b, h, s] of [[80, 100, EH, "전쟁역사실 · 거북선"], [260, 280, EH, "대형장비실"], [166, 194, NH, "호국추모실"]]) { const p = on(R, a), q = on(R, b); n.put((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h, turnOf(p, q), () => n.sign(0, 0.03, 0.9, 4.4, 0.5, s, { ink: "#F0E6D2", weight: 800, glow: 0.4 })); }
  for (let t = 45; t < 360; t += 90) n.lamp(...on(11, t), CH - 0.1, { wide: 1, deep: 1, power: 16, warm: 0.4, show: false }); n.lamp(0, CY, 17, { wide: 2, deep: 2, power: 46, warm: 0.25, show: false }); n.lamp(0, CY, 8.6, { wide: 2, deep: 2, power: 20, warm: 0.4, up: true, show: false });
  return room;
}

// ── 호국추모실 ──────────────────────────────────────────────

const HY = 83, HR = 11, [NX, NY] = on(R, 166), GAP = Math.asin(NX / HR) / RAD, HS = HY - Math.cos(GAP * RAD) * HR;
function memorial(n) {
  const amber = skin("#8A5C32", "tile", { gloss: 0.4, size: 1.1 }), floor = skin("#6B4A2C", "marble", { gloss: 0.8, size: 1.2 }), path = n.room("추모의 길", [[-NX, NY - 0.9], [NX, NY - 0.9], [NX, HS + 0.1], [-NX, HS + 0.1]], { high: NH, dark: true }); n.step = 2;
  n.flat(box4(-NX, NY, NX, HS), 0, floor); n.flat(box4(-NX, NY, NX, HS), NH, skin("#2A211A", "plain"), { down: true }); n.wall([NX, NY], [NX, HS], 0, NH, STONE); n.wall([-NX, HS], [-NX, NY], 0, NH, STONE);
  for (const s of [-1, 1]) for (const y of steps(NY + 1.2, HS - 1, 3)) n.put(s * (NX - 0.02), y, 0, s > 0 ? 90 : -90, () => bust(n)); for (const y of steps(NY, HS, 5)) { n.box(-0.9, y - 0.05, NH - 0.03, 0.9, y + 0.05, NH, GLOW, { faces: "B" }); n.lamp(0, y, NH - 0.1, { wide: 1, deep: 0.3, power: 5, warm: 0.75, show: false }); }
  const ts = [GAP, ...run((t) => t, 24, 336, 26), 360 - GAP], ring = ts.map((t) => on(HR, t, HY)), room = n.room("호국추모실", ring, { floor: -0.72, high: 10, dark: true });
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; i < ring.length - 1 ? n.wall(a, b, -0.72, 6.5, amber) : n.wall(a, b, NH, 6.5, amber); }); n.bar(ring[ring.length - 1], ring[0], -0.8, -0.05);
  n.flat(ring, 0, floor, { holes: [run((t) => on(7, t, HY), 0, 345, 23)] }); const half = (r0, r1, h) => { for (const [p, q] of [[-1, 181], [179, 361]]) n.deck([...run((t) => on(r0, t, HY), p, q, 14), ...run((t) => on(r1, t, HY), q, p, 14)], h); }; half(HR + 0.6, 6.98, 0);
  for (let k = 0; k < 4; k++) { const r0 = 7 - k * 0.5, h = -0.18 * (k + 1); n.lathe(0, HY, [[r0, h + 0.18], [r0, h], [r0 - 0.5, h]], floor, { n: 24 }); half(r0, r0 - 0.52, h); }
  n.lathe(0, HY, [[5, -0.72], [5, -0.86]], floor, { n: 24 }); n.lathe(0, HY, [[5, -0.8], [0, -0.8]], skin("#4A2A12", "plain", { gloss: 1 }), { n: 24 }); n.stop(run((t) => on(5, t, HY), 0, 345, 23), 0.5, -0.9);
  n.lathe(0, HY, [[1, -0.82], [2, -0.5], [2.75, 0], [3.2, 0.6], [3.35, 1.0], [3.2, 1.03], [3.08, 0.95]], skin("#100E0D", "plain", { gloss: 0.95 }), { n: 36 }); n.lathe(0, HY, [[3.1, 0.94], [0, 0.95]], skin("#3A2210", "plain", { gloss: 1 }), { n: 30 }); // 물을 채운 검은 반구
  // 벽에 새긴 산줄기
  const r = dice(66), ridge = Array.from({ length: 49 }, (_, i) => [72 + i * 4.5, 0.03 + (1.5 + 0.8 * Math.sin(i * 0.42) + 0.5 * Math.sin(i * 1.1 + 1) + r() * 0.35) * Math.min(1, i / 7, (48 - i) / 7)]); for (const [o, k, c] of [[0.1, 1, "#A8703C"], [0.17, 0.62, "#8E5A2E"]]) web(n, [ridge.map(([t, h]) => [...on(HR - o, t, HY), h * k]), ridge.map(([t]) => [...on(HR - o, t, HY), 0.02])], skin(c, "stone", { gloss: 0.3, size: 1.4 }));
  // 해를 뜻하는 구릿빛 고리
  { const [x, y] = on(8.9, 214, HY); n.put(x, y, 0, 214, () => { const g = [[2.25, 0.3], [2.25, -0.3], [1.75, -0.3], [1.75, 0.3], [2.25, 0.3]].map(([q, d]) => run((t) => [Math.cos(t * RAD) * q, d, 1.95 + Math.sin(t * RAD) * q], -90, 270, 30)); for (let k = 0; k < 4; k++) { web(n, [g[k], g[k + 1]], COPPER); web(n, [g[k + 1], g[k]], COPPER); } n.stop(box4(-1.4, -0.35, 1.4, 0.35), 0.4); n.stop(box4(-2.3, -0.35, -1.6, 0.35), 4); n.stop(box4(1.6, -0.35, 2.3, 0.35), 4); }); }
  // 낮은 돔과 처마의 숨은 빛
  n.lathe(0, HY, [[1.3, 9.4], [5, 8.8], [8.6, 7.6], [10.1, 6.9], [10.1, 6.48], [11.3, 6.48]], skin("#7A4E2A", "plain", { gloss: 0.2 }), { n: 28 }); n.lathe(0, HY, [[0, 9.35], [1.3, 9.35]], GLOW, { n: 20 }); n.lathe(0, HY, [[10.08, 6.64], [10.08, 6.52]], skin("#FFC46E", "plain", { emit: 1 }), { n: 28 });
  n.lamp(0, HY, 9.2, { wide: 1.6, deep: 1.6, power: 26, warm: 0.95, show: false }); for (const t of [100, 145, 215, 260]) n.lamp(...on(8.6, t, HY), 5.8, { wide: 0.3, deep: 0.3, power: 9, warm: 1, show: false }); n.lamp(...on(6.5, 214, HY), 0.4, { wide: 0.4, deep: 0.4, power: 4, warm: 1, up: true, show: false });
  n.link(path, room, 20); return path;
}
function bust(n) { // 돌받침 위의 청동 흉상. 벽에서 +y를 본다
  const B = skin("#4E3A24", "metal", { gloss: 0.6 }); n.box(-0.75, 0, 0, 0.75, 0.05, 3.4, DARKST, { faces: "NEWT" }); n.box(-0.28, 0.12, 0, 0.28, 0.68, 1.2, skin("#7A7268", "marble", { gloss: 0.6, size: 1.4 }), { faces: "NEWST", stop: true });
  n.lathe(0, 0.4, [[0.12, 1.2], [0.14, 1.26], [0.3, 1.42], [0.29, 1.56], [0.1, 1.64], [0.075, 1.74]], B, { n: 10, squash: 0.62 }); n.lathe(0, 0.42, [[0.07, 1.72], [0.1, 1.76], [0.122, 1.85], [0.128, 1.94], [0.11, 2.03], [0.06, 2.08], [0, 2.09]], B, { n: 12, squash: 1.18 }); n.rod([0, 0.555, 1.93], [0, 0.6, 1.875], 0.012, B, { r2: 0.024, n: 5 }); for (const e of [-1, 1]) n.rod([e * 0.12, 0.42, 1.86], [e * 0.135, 0.41, 1.93], 0.022, B, { n: 5 });
  n.sheet([0.2, 0.682, 0.7], [-0.2, 0.682, 0.7], [-0.2, 0.682, 0.9], [0.2, 0.682, 0.9], skin("#B99A5B", "metal", { gloss: 0.6 })); n.lamp(0, 1.1, 3.2, { wide: 0.1, deep: 0.1, power: 0.9, warm: 0.8, show: false });
}

// ── 전쟁역사실과 대형장비실: 둘 다 2층 발코니로 들어가 계단으로 내려간다 ──

const X0 = 18, X1 = 62, Y0 = 27.5, Y1 = 54.3, BX = 22.6; // 방의 네모와 발코니의 끝
const side = (s, a, b, c, d) => box4(Math.min(s * a, s * c), Math.min(b, d), Math.max(s * a, s * c), Math.max(b, d));
function wing(n, s, name, high, wall, under) { // s가 1이면 오른쪽, -1이면 왼쪽
  const [px, py] = on(R, 80), qy = 2 * CY - py, W = Y1 - Y0, room = n.room(name, side(s, X0 - 0.05, Y0, X1, Y1), { floor: LOW, high: high - LOW, dark: true }); n.step = 2.4;
  const go = (a, b, ...rest) => (s > 0 ? n.wall(a, b, ...rest) : n.wall([-b[0], b[1]], [-a[0], a[1]], ...rest)), hole = s > 0 ? [Y1 - qy, Y1 - py] : [py - Y0, qy - Y0]; void W;
  n.flat(side(s, X0, Y0, X1, Y1), LOW, under, { step: 4 }); go([X0, Y1], [X0, Y0], LOW, high, wall, [[...hole, 0, EH]]); go([X1, Y0], [X1, Y1], LOW, high, wall); go([X0, Y0], [X1, Y0], LOW, high, wall); go([X1, Y1], [X0, Y1], LOW, high, wall);
  // 중앙홀에서 오는 짧은 길
  const way = n.room(name, side(s, px - 0.35, py, X0 + 0.05, qy), { high: EH, dark: true }); n.flat(side(s, px, py, X0, qy), 0, GRANITE); n.flat(side(s, px, py, X0, qy), EH, WHITE, { down: true }); go([px, py], [X0, py], 0, EH, STONE); go([X0, qy], [px, qy], 0, EH, STONE); n.lamp(s * 16.2, CY, EH - 0.05, { wide: 1.4, deep: 0.3, power: 5, warm: 0.4 }); n.link(way, room, 20); n.in(room);
  // 2층 발코니, 유리 난간, 계단
  n.deck(side(s, X0 - 0.1, Y0, BX, Y1), 0); n.flat(side(s, X0, Y0, BX, Y1), 0.003, GRANITE); n.flat(side(s, X0, Y0, BX, Y1), -0.45, WHITE, { down: true }); n.box(Math.min(s * BX, s * (BX - 0.2)), Y0, -0.45, Math.max(s * BX, s * (BX - 0.2)), Y1, 0.06, WHITE, { faces: "EWT" });
  const at = 30.6, U = 1.7; for (const [a, b] of [[Y0, at - U], [at + U, Y1]]) { const x = s * (BX - 0.1); n.clear([x, a], [x, b], 0.06, 0.98, "#B6C8C6"); n.rod([x, a, 1.02], [x, b, 1.02], 0.035, STEEL, { n: 6 }); for (const y of steps(a, b, 2)) n.rod([x, y, 0], [x, y, 1], 0.02, STEEL, { n: 5, cap: false }); n.bar([x, a], [x, b], -0.5, 1.1); }
  const count = 32, deep = 0.3, L = count * deep; n.put(s * (BX + L), at, LOW, s * 90, () => {
    D.stairs(n, { wide: 2 * U, count, up: -LOW / count, deep, skinOf: GRANITE }); n.sheet([U, 0.5, 0], [-U, 0.5, 0], [-U, L, -LOW - 0.42], [U, L, -LOW - 0.42], WHITE, { step: 3 });
    for (const k of [-1, 1]) { const x = k * U; both(n, [x, 0.5, 0], [x, L, -LOW - 0.42], [x, L, -LOW + 0.1], [x, 0, 0.25], WHITE); n.rod([x, 0, 1], [x, L, -LOW + 1], 0.03, STEEL, { n: 6 }); for (let i = 0; i <= 5; i++) n.rod([x, (L * i) / 5, (-LOW * i) / 5], [x, (L * i) / 5, (-LOW * i) / 5 + 1], 0.018, STEEL, { n: 4, cap: false }); for (let i = 0; i < 8; i++) n.stop(box4(x - 0.06, (L * i) / 8, x + 0.06, (L * (i + 1)) / 8), (-LOW * (i + 1)) / 8 + 0.9, Math.max(0, (-LOW * i) / 8 - 0.5)); }
  });
  return room;
}
function history(n) {
  const H = 12, room = wing(n, 1, "전쟁역사실", H, LIGHTSTONE, skin("#C9C6BE", "marble", { gloss: 0.8, size: 1.4 })), sky = box4(26, 36.5, 58, 45.3); n.flat(box4(X0, Y0, X1, Y1), H, WHITE, { down: true, step: 4, holes: [sky] });
  // 한가운데의 긴 천창
  n.flat(sky, H + 1, skin("#EAF3FA", "plain", { emit: 0.8 }), { down: true, step: 6 }); sky.forEach((a, i) => { const b = sky[(i + 1) % 4]; n.sheet([...b, H], [...a, H], [...a, H + 1], [...b, H + 1], WHITE, { step: 6 }); }); for (const x of steps(26, 58, 2.7)) n.box(x - 0.06, 36.5, H + 0.7, x + 0.06, 45.3, H + 0.98, IRON, { faces: "EWB", step: 9 });
  // 흰 돌과 회색 돌이 세모로 엇갈린 바닥
  const c = 3.35; for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) { const x = X0 + i * c, y = Y0 + j * c, u = Math.min(x + c, X1), v = Math.min(y + c, Y1); n.flat((i + j) % 2 ? [[x, y], [u, y], [u, v]] : [[x, y], [u, y], [x, v]], LOW + 0.004, skin((i * 3 + j) % 4 ? "#74787C" : "#4E5256", "marble", { gloss: 0.8, size: 1.4 }), { step: 9 }); }
  // 양옆 벽: 층마다 난 빈 창과 난간, 2층과 3층 사이의 네모난 새김돌, 벽기둥
  for (const [y, w] of [[Y0, 0], [Y1, 180]]) for (const x of steps(33, X1, 4.8)) n.put(x, y, 0, w, () => {
    for (const [h, t] of [[LOW, 3.6], [0.2, 3.6], [7, 3.4]]) { n.box(-1.35, 0, h, 1.35, 0.03, h + t, h === LOW ? BLACK : skin("#33373B", "plain", { gloss: 0.8 }), { faces: "N" }); for (const e of [-1.35, 1.35]) n.box(e - 0.12, 0, h, e + 0.12, 0.16, h + t, WHITE, { faces: "NEW", step: 4 }); n.box(-1.47, 0, h + t, 1.47, 0.2, h + t + 0.18, WHITE, { faces: "NEWTB" }); if (h > 0) for (const z of [0.35, 0.65, 0.95]) n.rod([-1.25, 0.16, h + z], [1.25, 0.16, h + z], 0.022, IRON, { n: 4, cap: false }); }
    n.box(-1.1, 0, 4.3, 1.1, 0.12, 6.5, skin("#8E8B84", "stone", { gloss: 0.2 }), { faces: "NEWTB" }); for (const [r0, r1] of [[0.62, 0.72], [0.9, 0.98]]) { const e = (q, t) => [Math.cos(t * RAD) * q, 0.135, 5.4 + Math.sin(t * RAD) * q]; for (let t = 0; t < 360; t += 30) n.sheet(e(r1, t + 30), e(r1, t), e(r0, t), e(r0, t + 30), skin("#5E5B55", "stone")); } n.box(-0.05, 0.12, 4.4, 0.05, 0.15, 6.4, skin("#5E5B55", "stone"), { faces: "N" });
    n.box(2.15, 0, LOW, 2.65, 0.18, H, LIGHTSTONE, { faces: "NEW", step: 5 }); n.box(-2.4, 0, -0.75, 2.4, 0.22, -0.4, WHITE, { faces: "NTB", step: 5 });
  });
  n.put(X1, CY, 0, 90, () => { for (const h of [-0.4, 4.4]) { n.box(-6, 0, h, 6, 1.6, h + 1.15, WHITE, { faces: "NEWTB", step: 4 }); n.box(-5.6, 0.02, h + 1.15, 5.6, 0.05, h + 3.4, BLACK, { faces: "N", step: 5 }); } n.box(-5, 0, LOW, 5, 0.06, LOW + 3.6, DARKST, { faces: "NEWT" }); n.sign(0, 0.08, LOW + 2.4, 8, 0.9, "나라를 지킨 배", { ink: "#E9D9B4", weight: 800 }); n.sign(0, 0.08, LOW + 1.5, 8, 0.32, "거북선 모형 · 조선 수군의 싸움배", { ink: "#CDB98F" }); });
  n.put(43, CY, LOW, -90, () => ship(n));
  for (const [x, y, w] of [[57, 32.4, 90], [57, 49.4, 90], [36, 51.6, 180]]) n.put(x, y, LOW, w, () => { n.box(-1.4, -0.5, 0, 1.4, 0.5, 0.75, BLACK, { faces: "NSEWT", stop: true }); n.rod([-1, 0, 1.02], [0.9, 0, 1.12], 0.13, skin("#6A5A34", "metal", { gloss: 0.6 }), { r2: 0.1, n: 10 }); for (const e of [-0.8, -0.2, 0.5]) n.rod([e, 0, 1.03 + e * 0.05], [e + 0.08, 0, 1.03 + e * 0.05], 0.16, skin("#5A4C2C", "metal", { gloss: 0.6 }), { n: 10 }); for (const e of [-0.6, 0.6]) n.box(e - 0.08, -0.2, 0.75, e + 0.08, 0.2, 0.92, BEAM); });
  for (const [x, y] of [[27, 35], [27, 47], [39, 35], [39, 47], [52, 35], [52, 47]]) n.lamp(x, y, H - 0.2, { wide: 1.6, deep: 1.6, power: 38, warm: 0.25, show: false }); n.lamp(33, CY, 4, { wide: 0.6, deep: 0.6, power: 12, warm: 0.6, show: false });
  return room;
}
function ship(n) { // 거북선: 앞은 -y. 받침 위에 올린 큰 모형
  const ys = [-6.2, -5, -3, 0, 3, 5, 6.2], hs = [0.6, 0.75, 1.3, 2, 2.7], half = (y, h) => (1.25 + 0.85 * ((h - 0.6) / 2.1) ** 0.6) * (1 - 0.3 * (Math.abs(y) / 6.2) ** 2.2), P = (s, y, h) => [s * half(y, h), y * (1 + 0.05 * ((h - 0.6) / 2.1)), h + 0.5 * (Math.abs(y) / 6.2) ** 3 * (1 - (h - 0.6) / 2.1)];
  for (const s of [1, -1]) { const g = hs.map((h) => ys.map((y) => P(s, y, h))); web(n, s > 0 ? g : g.reverse(), WOOD); } for (const y of [-6.2, 6.2]) web(n, hs.map((h) => (y > 0 ? [P(1, y, h), P(-1, y, h)] : [P(-1, y, h), P(1, y, h)])), BEAM);
  for (const s of [1, -1]) for (const h of [1.3, 2]) for (let i = 0; i < 6; i++) { const a = P(s * 1.01, ys[i], h), b = P(s * 1.01, ys[i + 1], h); n.rod(a, b, 0.06, BEAM, { n: 5, cap: false }); }
  // 방패판: 포 구멍과 둥근 쇠못
  n.box(-2.55, -6.3, 2.68, 2.55, 6.2, 2.86, BEAM, { faces: "NSEWB", step: 3 }); n.box(-2.5, -6.2, 2.86, 2.5, 6.1, 3.95, WOOD2, { faces: "NSEW", step: 3 }); n.box(-2.58, -6.3, 3.9, 2.58, 6.2, 4.04, BEAM, { faces: "NSEW", step: 3 });
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
    const y = -5.1 + i * 1.7, x = s * 2.51; n.box(Math.min(x, x + s * 0.03), y - 0.28, 3.12, Math.max(x, x + s * 0.03), y + 0.28, 3.62, BLACK, { faces: "EW" }); n.box(Math.min(x, x + s * 0.06), y + 0.78, 2.86, Math.max(x, x + s * 0.06), y + 0.92, 3.95, BEAM, { faces: "NSEW" }); if (i % 2 === 0) n.rod([x, y, 3.36], [s * 2.95, y, 3.4], 0.1, skin("#6A5A34", "metal", { gloss: 0.6 }), { n: 8 });
    n.rod([s * 2.2, y + 0.4, 2.6], [s * 4.3, y + 0.75, 0.55], 0.045, WOOD2, { n: 5 }); n.box(s * 4.3 - 0.09, y + 0.5, 0.05, s * 4.3 + 0.09, y + 1.0, 0.75, WOOD2, { faces: "NSEW" });
  }
  for (const x of [-1.5, 1.5]) n.box(x - 0.3, -6.24, 3.1, x + 0.3, -6.19, 3.7, BLACK, { faces: "S" });
  // 등딱지: 육각 무늬의 둥근 지붕과 송곳
  const arc = run((t) => [Math.cos(t * RAD) * 2.56, 4.02 + Math.sin(t * RAD) * 1.25], 0, 180, 10), back = skin("#4A5546", "tile", { gloss: 0.4, size: 0.55 }), low = (h, y) => h - 0.35 * (Math.abs(y) / 6.2) ** 3 * (h - 4); web(n, arc.map(([x, h]) => run((y) => [x * (1 - 0.1 * (Math.abs(y) / 6.2) ** 3), y, low(h, y)], -6.25, 6.15, 8)), back);
  for (const y of [-6.25, 6.15]) { const m = [0, Math.sign(y), 0], o = n.dot([0, y, 4.05], m, 0, 0, WOOD2), e = arc.map(([x, h]) => n.dot([x * 0.9, y, low(h, y)], m, x, h, WOOD2)); for (let i = 0; i + 1 < e.length; i++) y < 0 ? n.heap.face(o, e[i], e[i + 1]) : n.heap.face(o, e[i + 1], e[i]); }
  n.box(-0.28, -6, 5.16, 0.28, 5.9, 5.3, BEAM, { faces: "NSEWT", step: 4 }); for (const t of [30, 55, 125, 150]) for (const y of run((v) => v, -5.2, 5.2, 7)) { const x = Math.cos(t * RAD) * 2.56, h = 4.02 + Math.sin(t * RAD) * 1.25; n.rod([x, y, h - 0.05], [x * 1.1, y, h + 0.26], 0.045, IRON, { r2: 0.004, n: 4, cap: false }); }
  // 용머리
  const DRG = skin("#24464A", "plain", { gloss: 0.5 }), neck = [[-5.9, 3.6, 0.42], [-6.7, 4.0, 0.4], [-7.2, 4.6, 0.38], [-7.5, 5.1, 0.36]]; for (let i = 0; i < 3; i++) n.rod([0, neck[i][0], neck[i][1]], [0, neck[i + 1][0], neck[i + 1][1]], neck[i][2], DRG, { r2: neck[i + 1][2], n: 9 });
  n.soft(-0.42, -8.3, 5.0, 0.42, -7.2, 5.62, 0.16, DRG, { under: true }); n.soft(-0.34, -8.75, 5.2, 0.34, -8.1, 5.5, 0.12, DRG, { under: true }); n.soft(-0.3, -8.6, 4.86, 0.3, -7.8, 5.04, 0.07, DRG, { under: true }); n.box(-0.26, -8.55, 5.04, 0.26, -7.9, 5.18, skin("#B23A2A", "plain"), { faces: "SEW" });
  for (const s of [1, -1]) { ball(n, s * 0.28, -7.95, 5.62, 0.12, skin("#F0E6C8", "plain", { gloss: 0.8 }), 8); n.rod([s * 0.2, -7.5, 5.6], [s * 0.5, -6.8, 6.25], 0.07, skin("#D8C48A", "plain"), { r2: 0.02, n: 6 }); for (const y of [-8.6, -8.4, -8.2]) n.box(s * 0.26 - 0.03, y - 0.03, 5.06, s * 0.26 + 0.03, y + 0.03, 5.22, WHITE); n.rod([s * 0.3, -8.6, 5.35], [s * 0.75, -8.5, 5.0], 0.02, skin("#D8C48A", "plain"), { n: 4 }); }
  { const e = run((t) => n.dot([Math.cos(t) * 0.5, -6.62, 1.95 + Math.sin(t) * 0.5], [0, -1, 0], 0, 0, DRG), 0, Math.PI * 1.875, 15); for (let i = 1; i < 15; i++) n.heap.face(e[0], e[i], e[i + 1]); for (const s of [-1, 1]) n.box(s * 0.2 - 0.08, -6.66, 2.02, s * 0.2 + 0.08, -6.62, 2.16, skin("#E8D8A0", "plain"), { faces: "S" }); }
  // 돛대 둘과 대나무 살을 댄 돛
  for (const [y, h, w, t] of [[-1.9, 11.6, 4.4, 5.4], [2.8, 10.4, 3.6, 4.7]]) { n.rod([0, y, 4.6], [0, y, h], 0.13, BEAM, { r2: 0.08, n: 8 }); n.put(0, y - 0.18, 0, 24, () => { const b = h - t - 0.5, g = run((v) => run((u) => [u * w, -0.28 * Math.sin((u + 0.5) * Math.PI), b + v * t], -0.5, 0.5, 4), 0, 1, 1); web(n, g, SAIL); web(n, [...g].reverse(), SAIL); for (const v of run((e) => e, 0, 1, 7)) n.rod([-w / 2, -0.08, b + v * t], [w / 2, -0.08, b + v * t], 0.035, BEAM, { n: 4 }); }); }
  n.rod([1.3, 5.6, 4.4], [1.3, 5.6, 8.6], 0.05, BEAM, { n: 6 }); n.box(1.34, 5.58, 6.9, 2.6, 5.62, 8.5, BLACK, { faces: "NSEWTB" }); n.sign(1.97, 5.63, 7.7, 1.1, 0.95, "龜", { ink: "#E8E2D0", weight: 800 }); n.put(1.97, 5.57, 0, 180, () => n.sign(0, 0, 7.7, 1.1, 0.95, "龜", { ink: "#E8E2D0", weight: 800 }));
  // 받침과 줄
  for (const y of [-4, 0, 4]) { n.box(-1.6, y - 0.15, 0, 1.6, y + 0.15, 0.62, BEAM, { faces: "NSEWT" }); for (const s of [1, -1]) n.rod([s * 2.2, y, 0], [s * 1.7, y, 1.6], 0.09, BEAM, { n: 5 }); } n.stop(box4(-4.7, -7.4, 4.7, 7), 4);
  const rope = [[-5.4, -9.4], [0, -9.8], [5.4, -9.4], [5.6, -4.5], [5.6, 0], [5.6, 4.5], [5.4, 8], [0, 8.2], [-5.4, 8], [-5.6, 4.5], [-5.6, 0], [-5.6, -4.5]], RED = skin("#C9602A", "cloth"); rope.forEach((a, i) => { const b = rope[(i + 1) % 12], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.7], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(-0.05 * (b[1] - a[1])) / l, (0.05 * (b[0] - a[0])) / l]; n.lathe(...a, [[0.16, 0], [0.15, 0.03], [0.03, 0.05], [0.03, 0.92], [0, 0.95]], STEEL, { n: 8 }); n.rod([...a, 0.84], m, 0.02, RED, { n: 4, cap: false }); n.rod(m, [...b, 0.84], 0.02, RED, { n: 4, cap: false }); n.stop([[a[0] - u[0], a[1] - u[1]], [b[0] - u[0], b[1] - u[1]], [b[0] + u[0], b[1] + u[1]], [a[0] + u[0], a[1] + u[1]]], 0.9); });
}
function weapons(n) { // 대형장비실: 회색 바닥의 흰 줄, 흰 기둥, 매달린 비행기와 전차
  const H = 9.5, room = wing(n, -1, "대형장비실", H, WHITE, skin("#7E8180", "plain", { gloss: 0.8 })), PAINT = skin("#E2E2DB", "plain", { gloss: 0.4 });
  n.flat(side(-1, X0, Y0, X1, Y1), H, skin("#26282A", "plain"), { down: true, step: 4 }); for (const x of steps(X0, X1, 5.5)) n.box(-x - 0.12, Y0, H - 0.6, -x + 0.12, Y1, H - 0.1, IRON, { faces: "EWB", step: 5 }); for (const y of steps(Y0, Y1, 6.7)) n.box(-X1, y - 0.1, H - 0.45, -X0, y + 0.1, H - 0.15, IRON, { faces: "NSB", step: 6 });
  for (const y of [34.4, 47.4]) for (let x = 30; x < 60; x += 2.4) n.flat(side(-1, x, y - 0.09, x + 1.4, y + 0.09), LOW + 0.004, PAINT, { step: 9 }); for (const x of [33.6, 46]) n.flat(side(-1, x - 0.07, 34.4, x + 0.07, 47.4), LOW + 0.004, PAINT, { step: 9 });
  for (const x of [32.2, 45.4, 57.6]) for (const y of [36, 46]) { n.lathe(-x, y, [[0.55, LOW], [0.55, H - 0.45]], WHITE, { n: 18 }); n.stop(run((t) => [-x + Math.cos(t * RAD) * 0.55, y + Math.sin(t * RAD) * 0.55], 0, 324, 9), H); }
  for (const [y, w] of [[Y0, 0], [Y1, 180]]) for (const [k, x] of steps(36, 60, 6).entries()) n.put(-x, y, 0, w, () => { n.box(-2.4, 0, LOW + 0.9, 2.4, 0.1, LOW + 3.6, skin(k % 2 ? "#3B4A3A" : "#4A4F55", "plain", { gloss: 0.3 }), { faces: "NEWTB", step: 4 }); n.box(-2.2, 0.1, LOW + 1.1, 0.4, 0.115, LOW + 3.4, skin(["#8A8578", "#6F7468", "#9A927F", "#777C80"][k % 4], "stone"), { faces: "N" }); n.sign(1.4, 0.12, LOW + 2.9, 1.6, 0.34, ["전차", "야포", "항공기", "수송"][k % 4], { ink: "#F2EDE0", weight: 800 }); for (let e = 0; e < 5; e++) n.box(0.7, 0.1, LOW + 2.4 - e * 0.2, 2.1 - (e % 2) * 0.4, 0.112, LOW + 2.44 - e * 0.2, skin("#C9C5BA", "plain"), { faces: "N" }); });
  for (const s of [Y0, Y1]) n.box(-X1, Math.min(s, s + (s === Y0 ? 0.25 : -0.25)), 2.6, -BX, Math.max(s, s + (s === Y0 ? 0.25 : -0.25)), 3.1, skin("#C9C7C1", "plain"), { faces: "NSTB", step: 6 });
  // 끝벽: 산과 하늘을 그린 배경, 그 앞의 모래밭
  n.put(-X1, CY, 0, -90, () => { n.box(-9, 0, LOW, 9, 0.05, 1.6, skin("#A0A4A5", "plain"), { faces: "NEWT", step: 5 }); const r = dice(50); for (const [d, k, c] of [[0.07, 3.6, "#6E726F"], [0.09, 1.9, "#4F534F"]]) { const g = run((x) => [x, k + k * 0.35 * Math.sin(x * 0.5 + k) + r() * 0.5], -9, 9, 18); web(n, [g.map(([x]) => [x, d, LOW]), g.map(([x, h]) => [x, d, LOW + h])].reverse(), skin(c, "stone")); } n.sign(0, 0.1, 2.6, 9, 0.7, "HEAVY WEAPONS", { ink: "#3A3D40", weight: 800 }); });
  n.flat(run((t) => [-55 + Math.cos(t * RAD) * 5.4, CY + Math.sin(t * RAD) * 6.4], 0, 345, 23), LOW + 0.05, skin("#9A7A4E", "rug"));
  n.put(-54.5, 38, LOW + 0.05, -60, () => tank(n, OLIVE, 0)); n.put(-55, 44.6, LOW + 0.05, -105, () => tank(n, OLIVE2, 1)); n.put(-39, 50.4, LOW, -80, () => tank(n, OLIVE, 1)); n.put(-50.8, 31, LOW, -75, () => tank(n, OLIVE2, 0)); n.put(-36, 40, LOW, -70, () => gun(n));
  n.put(-39.6, 41.2, 1.6, -62, () => plane(n)); n.put(-52, 47.6, 3.9, -118, () => scout(n));
  n.put(-X0 - 0.02, 48.5, 0, 90, () => n.sign(0, 0, 3.2, 5, 0.6, "대형장비실", { ink: "#3A3D40", weight: 800 }));
  for (const [x, y] of [[27, 34], [27, 48], [39, 32], [39, 50], [51, 34], [51, 48], [45, 41]]) { n.lamp(-x, y, H - 0.7, { wide: 1.4, deep: 1.4, power: 27, warm: 0.3, show: false }); n.box(-x - 0.8, y - 0.2, H - 0.7, -x + 0.8, y + 0.2, H - 0.62, GLOW, { faces: "B" }); }
  return room;
}
function tank(n, s, k) { // 앞은 +y. k가 1이면 각진 포탑과 긴 포
  for (const e of [1, -1]) {
    const x0 = Math.min(e * 0.85, e * 1.4), x1 = Math.max(e * 0.85, e * 1.4), P = [[-2.6, 0.75], [-2.1, 0.1], [2, 0.1], [2.7, 0.75], [2.3, 1.02], [-2.3, 1.02]]; P.forEach((a, i) => { const b = P[(i + 1) % 6]; both(n, [x1, ...a], [x0, ...a], [x0, ...b], [x1, ...b], RUBBER); });
    for (const [x, m] of [[x0, -1], [x1, 1]]) { const d = P.map((p) => n.dot([x, ...p], [m, 0, 0], p[0], p[1], RUBBER)); for (let i = 1; i < 5; i++) m > 0 ? n.heap.face(d[0], d[i], d[i + 1]) : n.heap.face(d[0], d[i + 1], d[i]); }
    for (let i = 0; i < 5; i++) n.rod([e * 1.38, -1.8 + i * 0.9, 0.48], [e * 1.46, -1.8 + i * 0.9, 0.48], 0.34, s, { n: 10 }); n.box(Math.min(e * 0.8, e * 1.45), -2.5, 1.04, Math.max(e * 0.8, e * 1.45), 2.4, 1.1, s, { faces: "NSEWT" });
  }
  both(n, [1.2, 2.75, 0.6], [-1.2, 2.75, 0.6], [-1.2, 1.7, 1.55], [1.2, 1.7, 1.55], s); both(n, [-1.2, -2.7, 0.6], [1.2, -2.7, 0.6], [1.2, -2.3, 1.55], [-1.2, -2.3, 1.55], s); n.box(-1.2, -2.3, 0.6, 1.2, 1.7, 1.55, s, { faces: "EWT" });
  if (k) n.lathe(0, -0.1, [[1.02, 1.55], [0.98, 1.8], [0.72, 2.3], [0, 2.34]], s, { n: 6, squash: 1.15 }); else n.lathe(0, -0.1, [[0.95, 1.55], [1.02, 1.85], [0.8, 2.22], [0.4, 2.36], [0, 2.38]], s, { n: 16 }); n.lathe(-0.3, -0.5, [[0.3, 2.3], [0.3, 2.5], [0, 2.54]], s, { n: 10 });
  const far = k ? 4.4 : 3.6; n.rod([0, 0.6, 1.95], [0, far, 2.08], 0.1, s, { r2: 0.075, n: 8 }); n.rod([0, far, 2.08], [0, far + 0.35, 2.09], 0.13, s, { n: 8 }); n.box(-0.35, 0.55, 1.7, 0.35, 0.95, 2.2, s, { faces: "NEWTB" });
  for (const e of [1, -1]) { const m = [e, 0, 0], o = n.dot([e * 1.205, 0, 1.32], m, 0, 0, WHITE), q = Array.from({ length: 11 }, (_, i) => { const t = (i * 36 + 90) * RAD, r = i % 2 ? 0.09 : 0.23; return n.dot([e * 1.205, Math.cos(t) * r, 1.32 + Math.sin(t) * r], m, 0, 0, WHITE); }); for (let i = 0; i < 10; i++) e > 0 ? n.heap.face(o, q[i], q[i + 1]) : n.heap.face(o, q[i + 1], q[i]); } // 옆의 흰 별
  n.stop(box4(-1.5, -2.8, 1.5, 2.8), 2.4);
}
function gun(n) { // 두 바퀴의 야포
  for (const e of [1, -1]) { n.rod([e * 0.72, 0, 0.5], [e * 0.95, 0, 0.5], 0.5, RUBBER, { n: 14 }); n.rod([e * 0.95, 0, 0.5], [e * 0.97, 0, 0.5], 0.26, OLIVE, { n: 12 }); n.rod([e * 0.2, -0.2, 0.55], [e * 0.9, -3, 0.12], 0.08, OLIVE, { n: 6 }); both(n, [e * 0.15, 0.35, 0.5], [e * 0.95, 0.3, 0.55], [e * 0.85, 0.15, 1.6], [e * 0.15, 0.2, 1.65], OLIVE); }
  n.rod([0, -0.9, 0.95], [0, 2.6, 1.35], 0.12, OLIVE, { r2: 0.08, n: 9 }); n.stop(box4(-1.1, -3, 1.1, 1.4), 1.4);
}
const tube = (n, line, s, k = 12) => web(n, line.map(([y, r, h, w = 1]) => run((t) => [Math.cos(t * RAD) * r * w, y, h + Math.sin(t * RAD) * r], 360, 0, k)), s); // 앞뒤로 긴 몸통. line은 뒤에서 앞으로
function mark(n, x, y, h, r, up) { const s = up ? 1 : -1; for (const [c, a] of [["#C23A34", 0], ["#24529A", 180]]) { const k = skin(c, "plain"), e = run((t) => n.dot([x + Math.cos((t + a) * RAD) * r, y + Math.sin((t + a) * RAD) * r, h + s * 0.012], [0, 0, s], 0, 0, k), 0, 180, 8); for (let i = 1; i < 8; i++) up ? n.heap.face(e[0], e[i], e[i + 1]) : n.heap.face(e[0], e[i + 1], e[i]); } }
function wingOf(n, root, tip, span, y, h, rise, s, thick = 0.16) { // 좌우의 날개
  for (const e of [1, -1]) { const P = [[0.2, y + root / 2, h], [span, y + tip / 2 - 0.15, h + rise], [span, y - tip / 2 - 0.15, h + rise], [0.2, y - root / 2, h]], U = P.map(([x, v, z]) => [e * x, v, z + thick * 0.6]), B = P.map(([x, v, z]) => [e * x, v, z - thick * 0.4]); e > 0 ? (n.sheet(U[3], U[2], U[1], U[0], s), n.sheet(B[0], B[1], B[2], B[3], s)) : (n.sheet(U[0], U[1], U[2], U[3], s), n.sheet(B[3], B[2], B[1], B[0], s)); for (let i = 0; i < 3; i++) both(n, B[i], B[i + 1], U[i + 1], U[i], s); }
}
function plane(n) { // 은빛 훈련기: 낮은 날개, 별 모양 엔진, 긴 유리 덮개. 앞은 +y
  const VIEW = skin("#3C4C55", "plain", { gloss: 1 }), RED = skin("#C8502E", "plain");
  tube(n, [[-4.3, 0.05, 0.2], [-3.6, 0.22, 0.15], [-1.8, 0.48, 0.05], [0, 0.66, 0], [1.6, 0.72, 0], [2.6, 0.7, 0], [3.1, 0.68, 0], [3.35, 0.5, 0], [3.36, 0.02, 0]], SILVER); tube(n, [[-1.6, 0.1, 0.5, 1], [-1.1, 0.42, 0.55, 0.9], [0, 0.5, 0.62, 0.9], [1.1, 0.42, 0.55, 0.9], [1.6, 0.1, 0.5, 1]], VIEW, 10); for (const y of [-1, -0.4, 0.2, 0.8]) n.rod([-0.42, y, 0.85], [0.42, y, 0.85], 0.03, SILVER, { n: 4 }); tube(n, [[3.2, 0.72, 0], [3.38, 0.72, 0], [3.4, 0.55, 0]], skin("#26282A", "metal"));
  wingOf(n, 2.3, 1.2, 6.2, 0.9, -0.42, 0.55, SILVER); wingOf(n, 1.1, 0.7, 1.95, -3.7, 0.25, 0, SILVER, 0.08); for (const e of [1, -1]) { mark(n, e * 4.4, 0.8, 0.1, 0.5, true); mark(n, e * 4.4, 0.8, -0.16, 0.5, false); }
  both(n, [0, -4.4, 0.2], [0, -3.0, 0.4], [0, -3.7, 1.75], [0, -4.4, 1.7], SILVER); for (const x of [0.012, -0.012]) both(n, [x, -4.35, 1.2], [x, -3.35, 1.2], [x, -3.7, 1.74], [x, -4.35, 1.69], RED);
  n.rod([0, 3.36, 0], [0, 3.75, 0], 0.16, SILVER, { r2: 0.05, n: 8 }); for (const t of [35, 215]) { const c = Math.cos(t * RAD), z = Math.sin(t * RAD), q = (l, w) => [c * l - z * w, 3.6, z * l + c * w]; both(n, q(0.1, 0.09), q(0.1, -0.09), q(1.35, -0.07), q(1.35, 0.07), BLACK); }
  for (const e of [1, -1]) { n.rod([e * 1.3, 1.2, -0.4], [e * 1.3, 1.35, -1.35], 0.06, SILVER, { n: 6 }); n.rod([e * 1.22, 1.35, -1.4], [e * 1.38, 1.35, -1.4], 0.32, RUBBER, { n: 12 }); }
  for (const [x, y] of [[1.6, 1], [-1.6, 1], [0, -2.6]]) n.rod([x, y, 0.1], [x, y, 7.3], 0.012, IRON, { n: 3, cap: false });
}
function scout(n) { // 연둣빛 연락기: 높은 날개. 앞은 +y
  const G = skin("#7F9A6A", "plain", { gloss: 0.4 }); tube(n, [[-3.4, 0.06, 0.2], [-2, 0.28, 0.05], [0, 0.52, 0], [1.2, 0.52, -0.05], [2, 0.4, -0.1], [2.05, 0.02, -0.1]], G, 10); tube(n, [[-0.7, 0.2, 0.4], [-0.2, 0.42, 0.42], [0.9, 0.42, 0.4], [1.2, 0.2, 0.3]], skin("#3C4C55", "plain", { gloss: 1 }), 8); wingOf(n, 1.5, 1.2, 5, 0.5, 0.86, 0.12, G, 0.12); wingOf(n, 0.9, 0.6, 1.5, -3, 0.22, 0, G, 0.06); both(n, [0, -3.5, 0.2], [0, -2.5, 0.25], [0, -3, 1.3], [0, -3.5, 1.25], G);
  for (const e of [1, -1]) { n.rod([e * 0.4, 0.6, -0.2], [e * 2.3, 0.5, 0.85], 0.03, G, { n: 5 }); n.rod([e * 0.4, 0.9, -0.3], [e * 0.95, 1, -0.95], 0.04, G, { n: 5 }); n.rod([e * 0.9, 1, -1], [e * 1.02, 1, -1], 0.24, RUBBER, { n: 10 }); mark(n, e * 3.6, 0.5, 1.03, 0.4, true); mark(n, e * 3.6, 0.5, 0.88, 0.4, false); n.rod([e * 1.2, 0.5, 0.9], [e * 1.2, 0.5, 5], 0.012, IRON, { n: 3, cap: false }); } both(n, [-0.95, 2.2, -0.16], [0.95, 2.2, -0.16], [0.95, 2.2, -0.04], [-0.95, 2.2, -0.04], BEAM);
}

export function build(n) {
  const a = front(n), b = dome(n), c = memorial(n), d = history(n), e = weapons(n);
  n.link(a, b, 60); n.link(b, c, 25); n.link(b, d, 15); n.link(b, e, 15);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.7, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
