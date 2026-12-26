// 사랑의교회의 안: 마당의 유리 로비에서 에스컬레이터를 타고 11m를 내려가 지하의 큰 본당으로 든다.
// 부채꼴로 휜 참나무 긴 의자와 초록 방석, 나무 띠를 두른 넓은 발코니, 접힌 흰 천장과 네모 등이 흩어진 갈색 타원, 앞벽의 청록 색유리와 넓은 화면은 공개된 사진의 모습을 따랐다.
import { box4, inRing, skin } from "./tour-nook.js?v=20261227inside3";
import * as D from "./tour-decor.js?v=20261227inside3";

// 문은 겉모습(tour-site-seocho.js의 sarang)에서 두 탑 사이 마당에 선 유리 집의 동쪽 면 [a 11.5, b 16]. 바닥은 마당의 땅과 같다
export const SITE = {
  name: "사랑의교회", short: "사랑의교회", at: [1209.47, -1713.89], n: [0.9212, 0.3892], wide: 9, tall: 4,
  sure: "실제: 지하에 있는 기둥 없는 부채꼴 본당과 6,500석 안팎의 규모(언론과 설계사 자료), 휜 참나무 의자와 초록 방석, 발코니의 나무 띠, 접힌 천장과 타원, 색유리, 넓은 화면(사진). 어림: 그려 넣은 자리의 수(약 5,800석), 치수와 층의 깊이, 로비와 에스컬레이터의 자리, 십자가의 꼴과 자리, 파이프오르간(사진에서 찾지 못했다)",
};

const X = 14.4, BACK = 12.4, HI = 4.15, WELL = 5.8, Y0 = 5.2, F = -11, LONG = 21.65, Y1 = Y0 + LONG, FH = -7, FX = 26; // 유리 로비, 내려가는 구멍, 지하 로비의 바닥과 천장
const PY = 73.5, RAD = Math.PI / 180, R1 = 38.6, R2 = 39.3, ROWS = 22, UP = 0.17, GAP = 0.93, FRONT = F - UP * ROWS, STAGE = FRONT + 1.1, TOP = -0.7; // 본당: 부채꼴의 가운데, 뒷벽의 안팎, 1층 줄, 맨 앞 바닥, 강단, 천장
const B0 = 30.6, BF = -6.6, BR = 45.4, BUP = 0.24, BROWS = 14, W0 = [17, 80.5], W1 = [45.05, 68.8], END = 84.5; // 발코니의 앞끝과 바닥, 뒷벽, 줄. 앞쪽 비스듬한 벽의 두 끝, 강단 뒷벽
const AISLES = [-70, -50, -30, -10, 10, 30, 50, 70], DOORS = [-30, -10, 10, 30];

const polar = (r, d) => [Math.sin(d * RAD) * r, PY - Math.cos(d * RAD) * r], curve = (r, a, b, k) => Array.from({ length: k + 1 }, (_, i) => polar(r, a + ((b - a) * i) / k));
const HALL = [...curve(BR + 0.5, -84, 84, 24), W0, [15, END], [-15, END], [-W0[0], W0[1]]];
const reach = (r) => { let d = 60; while (d < 130 && inRing(...polar(r, d + 0.25), [[0, 0], [60, 0], [60, 62.6], W1, W0, [0, W0[1]]])) d += 0.25; return d; }; // 그 반지름이 앞쪽 벽에 닿는 각도
const luck = (i) => Math.abs((Math.sin(i * 12.9898) * 43758.5) % 1);

const white = skin("#F3F0E8"), stone = skin("#D9D3C6", "marble", { gloss: 0.75, size: 1.2 }), lime = skin("#DDD5C4", "stone", { gloss: 0.2 }), cream = skin("#E8DDC8", "stone", { gloss: 0.1 }), frame = skin("#3B3E40", "metal", { gloss: 0.5 }), glow = skin("#FFF4DF", "plain", { emit: 0.95 }), black = skin("#111214", "plain", { gloss: 0.7 });
const oak = skin("#BE8B52", "grain", { gloss: 0.35 }), honey = skin("#A97440", "grain", { gloss: 0.3 }), brown = skin("#6B4426", "grain", { gloss: 0.3 }), green = skin("#4C7355", "seats", { size: 0.5 }), carpet = skin("#544A42", "rug"), aisle = skin("#3B3431", "rug"), brass = skin("#C6A15A", "metal", { gloss: 0.6 }), pipe = skin("#C9CCCB", "metal", { gloss: 0.65 });

export function build(n) {
  n.step = 2.2;
  const lobby = n.room("유리 로비", [[-X, 0], [X, 0], [X, BACK], [WELL, BACK], [WELL, Y0], [-WELL, Y0], [-WELL, BACK], [-X, BACK]], { high: HI }); glasshouse(n);
  const shaft = n.room("본당으로 내려가는 길", box4(-WELL, Y0, WELL, Y1 + 0.05), { floor: F, high: HI - F, dark: true }); down(n);
  const a = Math.asin(FX / R2) / RAD, foyer = n.room("지하 로비", [[-FX, Y1 + 0.05], [FX, Y1 + 0.05], polar(R2, a), ...[a, 36, 24, 16, 4, -4, -16, -24, -36, -a].map((d) => polar(R2 - 0.35, d)), polar(R2, -a)], { floor: F, high: FH - F, dark: true }); below(n, a);
  const hall = n.room("본당", [...curve(R1 + 0.35, -reach(R1), reach(R1), 26), W0, [15, END], [-15, END], [-W0[0], W0[1]]], { floor: FRONT, high: TOP - FRONT, dark: true });
  bowl(n); balcony(n); shell(n); ceiling(n); chancel(n);
  n.link(lobby, shaft, 60); n.link(shaft, foyer, 45); n.link(foyer, hall, 24);
  n.in(lobby); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.6, tall: 2.7, face: [SITE.wide, SITE.tall] });
  return n;
}

// ── 유리 로비 ───────────────────────────────────────────────

function glasshouse(n) {
  const G = SITE.wide / 2, T = 2.7, g = 1.8;
  n.flat([[-X, 0], [X, 0], [X, BACK], [WELL, BACK], [WELL, Y0], [-WELL, Y0], [-WELL, BACK], [-X, BACK]], 0, stone);
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.09], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.09, h1 - 0.06, "#A9BFC0"); };
  // 정면: 가운데 네 짝, 양옆은 붙박이 유리
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * G), Math.max(e * g, e * G), 0.1, 0, T); n.bar([e * G, 0.1], [e * g, 0.1], 0, T); n.box(e * (G + 0.1) - 0.1, 0.02, 0, e * (G + 0.1) + 0.1, 0.24, HI, frame, { faces: "NSEW" }); const a = Math.min(e * (G + 0.2), e * X), b = Math.max(e * (G + 0.2), e * X); n.pane([a, 0.1], [b, 0.1], 0.1, HI, { panes: 4, open: 0.9, sky: 0.4 }); n.bar([a, 0.1], [b, 0.1], 0, HI); for (let i = 1; i <= 4; i++) { const x = e * (G + 0.2 + i * 2.42); n.box(x - 0.05, 0.04, 0, x + 0.05, 0.2, HI, frame, { faces: "NEW" }); } n.box(a, 0.06, 0, b, 0.18, 0.1, frame, { faces: "NT" }); n.box(a, 0.06, T, b, 0.16, T + 0.08, frame, { faces: "NTB" }); }
  n.box(-G, 0.02, T, G, 0.2, T + 0.14, frame, { faces: "NSTB" }); for (const [a, b] of [[-G, -g], [-g, g], [g, G]]) pane(a, b, 0.1, T + 0.14, HI - 0.1);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => pane(-g, 0, 0.17, 0, T)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => pane(0, g, 0.17, 0, T));
  n.pane([-G, 0.02], [G, 0.02], 0.05, HI - 0.1, { glass: false, panes: 4, open: 0.88, sky: 0.4 });
  // 양옆의 유리벽
  for (const e of [-1, 1]) { const x = e * X; e > 0 ? n.pane([x, 0.2], [x, BACK], 0.1, HI, { panes: 5, open: 0.9, sky: 0.4 }) : n.pane([x, BACK], [x, 0.2], 0.1, HI, { panes: 5, open: 0.9, sky: 0.4 }); n.bar([x, 0], [x, BACK], 0, HI); for (let i = 0; i <= 5; i++) { const y = 0.2 + i * 2.42; n.box(Math.min(x, x - e * 0.16), y - 0.05, 0, Math.max(x, x - e * 0.16), y + 0.05, HI, frame, { faces: e > 0 ? "NSW" : "NSE" }); } n.box(Math.min(x, x - e * 0.12), 0.2, 0, Math.max(x, x - e * 0.12), BACK, 0.1, frame, { faces: e > 0 ? "WT" : "ET" }); }
  // 안쪽 돌벽과 유리 지붕을 흉내 낸 빛 천장
  n.wall([X, BACK], [-X, BACK], 0, HI, lime); n.flat(box4(-X, 0, X, BACK), HI, skin("#E9F0F2", "plain", { emit: 0.3 }), { down: true, step: 5 });
  for (let i = 0; i <= 9; i++) { const x = -X + i * 3.2; n.box(x - 0.06, 0.1, HI - 0.26, x + 0.06, BACK, HI, frame, { faces: "EWB" }); } for (const y of [3.1, 6.2, 9.3]) n.box(-X, y - 0.04, HI - 0.16, X, y + 0.04, HI, frame, { faces: "NSB" });
  for (const x of [-10, 0, 10]) for (const y of [3.4, 9]) n.lamp(x, y, HI - 0.3, { wide: 4, deep: 1.6, power: 2.4, warm: 0.3, show: false });
  n.put(0, BACK, 0, 180, () => { n.sign(0, 0.03, 3.1, 4.6, 0.72, "사랑의교회", { ink: "#5A4632", weight: 700 }); n.sign(0, 0.03, 2.42, 4.4, 0.3, "본당은 아래층입니다", { ink: "#7A6A58" }); });
  // 구멍 둘레의 유리 난간
  for (const e of [-1, 1]) { const x = e * (WELL + 0.08); n.clear([x, Y0], [x, BACK], 0.08, 1.02, "#A9BFC0"); n.box(x - 0.04, Y0, 0, x + 0.04, BACK, 0.08, frame, { faces: "EWT" }); n.rod([x, Y0, 1.06], [x, BACK, 1.06], 0.035, pipe, { n: 6 }); n.bar([x, Y0], [x, BACK], -0.6, 1.15); }
  // 안내대와 긴 의자, 나무
  n.put(-10.4, BACK - 0.7, 0, 180, () => { D.reception(n, { wide: 4.2, hex: "#A97440", top: "#EDE7DA" }); n.sign(0, 0.86, 0.62, 1.2, 0.34, "안내", { ink: "#FFF6E4", weight: 700 }); });
  n.put(10.4, BACK - 0.05, 0, 180, () => { n.box(-2.1, 0, 0.7, 2.1, 0.06, 2.5, oak, { faces: "NEWTB" }); [["1층", "안내 · 마당"], ["지하 2층", "본당 1층"], ["지하 1층", "본당 발코니"]].forEach(([a, b], i) => { n.sign(-1.3, 0.08, 2.15 - i * 0.55, 1.1, 0.28, a, { ink: "#FFFFFF", weight: 700 }); n.sign(0.7, 0.08, 2.15 - i * 0.55, 2.2, 0.26, b, { ink: "#FFF2DC" }); }); });
  for (const e of [-1, 1]) for (const y of [3.4, 7.4]) n.put(e * 12.6, y, 0, e * 90, () => { n.soft(-1.2, -0.3, 0.16, 1.2, 0.3, 0.44, 0.06, skin("#7F8C7C", "cloth"), { n: 1, under: true, stop: true }); n.box(-1, -0.22, 0, 1, 0.22, 0.16, frame, { faces: "NSEW" }); });
  for (const [x, y] of [[-13.4, 1.2], [13.4, 1.2], [-13.4, 10], [13.4, 10]]) n.put(x, y, 0, 0, () => D.plant(n, 2.2, 0.4));
  n.box(-2, 0.5, 0, 2, 2.8, 0.012, skin("#5A5650", "rug"), { faces: "T" });
}

// 에스컬레이터 넷과 가운데 계단
function down(n) {
  const deepStep = 0.267, up = 11 / 66, y = Y0 + 1.2, half = 33 * deepStep, tread = skin("#CFC8BA", "stone", { gloss: 0.35 });
  for (const x of [-4.9, -3.3, 3.3, 4.9]) n.put(x, Y0, 0, 0, () => D.escalator(n, { wide: 1, rise: F, long: LONG }));
  // 계단: 서른세 단씩 두 번 내려간다. 거꾸로 돌려 아래에서 위로 짓는다
  n.flat(box4(-2.35, Y0, 2.35, y), 0, stone); n.deck(box4(-2.35, Y0 - 0.3, 2.35, y + 0.05), 0);
  for (const [foot, h] of [[y + half, F / 2], [y + half * 2 + 1.6, F]]) n.put(0, foot, h, 180, () => D.stairs(n, { wide: 4.5, count: 33, up, deep: deepStep, skinOf: tread, rail: false }));
  const line = [[Y0 + 0.1, 0], [y, 0], [y + half, F / 2], [y + half + 1.6, F / 2], [y + half * 2 + 1.6, F]];
  for (const e of [-1, 1]) for (let i = 0; i + 1 < line.length; i++) { // 계단 옆의 돌 띠와 난간
    const [a, p] = line[i], [b, q] = line[i + 1], x = e * 2.25, l = Math.min(x, e * 2.62), t = Math.max(x, e * 2.62), z = 0.14; n.sheet([l, a, p + z], [t, a, p + z], [t, b, q + z], [l, b, q + z], lime, { step: 3 }); n.sheet(...(e > 0 ? [[x, b, q - 0.2], [x, a, p - 0.2], [x, a, p + z], [x, b, q + z]] : [[x, a, p - 0.2], [x, b, q - 0.2], [x, b, q + z], [x, a, p + z]]), lime, { step: 3 });
    const o = e * 2.62; n.sheet(...(e > 0 ? [[o, a, p - 3], [o, b, q - 3], [o, b, q + z], [o, a, p + z]] : [[o, b, q - 3], [o, a, p - 3], [o, a, p + z], [o, b, q + z]]), lime, { step: 3 });
    const X1 = e * 2.42, k = Math.max(1, Math.round((b - a) / 1.6)); n.rod([X1, a, p + 0.98], [X1, b, q + 0.98], 0.024, pipe, { n: 6, cap: false }); for (let j = 0; j < k; j++) { const f = j / k; n.rod([X1, a + (b - a) * f, p + (q - p) * f + z], [X1, a + (b - a) * f, p + (q - p) * f + 0.98], 0.014, pipe, { n: 5, cap: false }); } n.bar([X1, a], [X1, b], Math.min(p, q), Math.max(p, q) + 1);
  }
  n.flat(box4(-2.25, y + half, 2.25, y + half + 1.6), F / 2, tread); n.deck(box4(-2.35, y + half - 0.1, 2.35, y + half + 1.7), F / 2);
  n.flat(box4(-WELL, Y0, WELL, Y1 + 0.05), F, stone, { step: 6 }); n.bar([-WELL, Y1 - 2.85], [WELL, Y1 - 2.85], F - 0.1, F + 0.5); /* 에스컬레이터 밑으로는 들어가지 못한다 */ n.wall([-WELL, Y0], [WELL, Y0], F, 0, lime, [], { stop: false, step: 6 });
  for (const e of [-1, 1]) { const x = e * WELL; e > 0 ? n.wall([x, Y0], [x, Y1 + 0.05], F, 0, lime) : n.wall([x, Y1 + 0.05], [x, Y0], F, 0, lime); n.bar([e * 2.35, Y0], [e * 2.58, Y0], -0.5, 1); n.box(Math.min(x, x - e * 0.06), Y0 + 1, F, Math.max(x, x - e * 0.06), Y1, F + 0.15, frame, { faces: e > 0 ? "W" : "E" }); }
  // 비스듬한 천장: 흰 판과 빛줄
  const c0 = 16, roof = [[BACK, -0.45], [c0, -0.45], [Y1 + 0.05, FH]]; n.sheet([-WELL, BACK, 0], [-WELL, BACK, -0.45], [WELL, BACK, -0.45], [WELL, BACK, 0], white);
  for (let i = 0; i < 2; i++) { const [a, p] = roof[i], [b, q] = roof[i + 1]; n.sheet([-WELL, b, q], [WELL, b, q], [WELL, a, p], [-WELL, a, p], white, { step: 2.4 }); }
  const at = (yy) => -0.45 + ((yy - c0) * (FH + 0.45)) / (Y1 - c0); for (const x of [-4.1, 0, 4.1]) n.sheet([x - 0.12, Y1 - 0.4, at(Y1 - 0.4) - 0.02], [x + 0.12, Y1 - 0.4, at(Y1 - 0.4) - 0.02], [x + 0.12, c0 + 0.3, at(c0 + 0.3) - 0.02], [x - 0.12, c0 + 0.3, at(c0 + 0.3) - 0.02], glow);
  for (const [x, list, power] of [[0, [13.4, 18, 23], 26], [-4.1, [14, 21], 24], [4.1, [14, 21], 24], [-5.66, [13.6, 19, 24.6], 9], [5.66, [13.6, 19, 24.6], 9]]) for (const yy of list) n.lamp(x, yy, Math.min(-0.5, at(yy) - 0.06), { wide: x ? 0.2 : 2, deep: 0.8, power, warm: 0.6, show: false }); // 난간이 빛을 막으니 줄마다 따로 비춘다
  // 벽을 따라 내려가는 빛줄과 구절
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const yy = 7.6 + i * 2.6, h = -(yy - 6.4) * 0.571 + 1.9; n.put(e * WELL, yy, h, e * 90, () => { n.box(-0.05, 0, -0.9, 0.05, 0.05, 0.9, brass, { faces: "NEWTB" }); n.box(0.09, 0, -0.9, 0.13, 0.03, 0.9, glow, { faces: "NEW" }); }); }
}

// 두 벽 사이의 문길 하나. d는 각도
function gate(n, d, w, tall) {
  const u = [Math.cos(d * RAD), Math.sin(d * RAD)], k = Math.cos(6 * RAD), a = polar(R1 * k, d), b = polar(R2 * k, d), at = (p, s) => [p[0] + u[0] * s, p[1] + u[1] * s], [L, l, R, r] = [at(b, -w), at(a, -w), at(b, w), at(a, w)];
  n.wall(R, r, F, F + tall, honey, [], { step: 9 }); n.wall(l, L, F, F + tall, honey, [], { step: 9 }); n.sheet([...L, F + 0.004], [...R, F + 0.004], [...r, F + 0.004], [...l, F + 0.004], carpet); n.sheet([...l, F + tall], [...r, F + tall], [...R, F + tall], [...L, F + tall], honey); n.deck([at(b, -w), at(b, w), at(polar(R1 * k - 0.6, d), w), at(polar(R1 * k - 0.6, d), -w)], F);
}
const DW = 1.25, DT = 2.7, VERT = [-36, -24, -16, -4, 4, 16, 24, 36], isDoor = (a, b) => DOORS.includes((a + b) / 2);
const doorIn = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [[l / 2 - DW, l / 2 + DW, F, F + DT]]; };

// ── 지하 로비 ───────────────────────────────────────────────

function below(n, a) {
  const y = Y1 + 0.05, arc = [-a, ...VERT, a], pts = arc.map((d) => polar(R2, d)), floor = [[-FX, y], [FX, y], ...[...pts].reverse()];
  n.flat(floor, F, stone); n.flat(floor, FH, white, { down: true });
  for (let i = 0; i + 1 < arc.length; i++) { const p = pts[i], q = pts[i + 1]; n.wall(q, p, F, FH, isDoor(arc[i], arc[i + 1]) ? honey : cream, isDoor(arc[i], arc[i + 1]) ? doorIn(p, q) : []); }
  n.wall([FX, y], [FX, pts.at(-1)[1]], F, FH, cream); n.wall([-FX, pts[0][1]], [-FX, y], F, FH, cream); n.wall([-FX, y], [-WELL, y], F, FH, lime); n.wall([WELL, y], [FX, y], F, FH, lime);
  DOORS.forEach((d, i) => { gate(n, d, DW, DT); n.put(...polar(R2 * Math.cos(6 * RAD), d), F, d + 180, () => { n.sign(0, 0.04, 3.1, 1.9, 0.4, `본당 ${i + 1}문`, { ink: "#FFF3DD", weight: 700 }); for (const e of [-1, 1]) { n.box(e * DW - 0.07, 0, 0, e * DW + 0.07, 0.05, DT + 0.1, brass, { faces: "NEWT" }); n.put(e * (DW + 0.05), 0.06, 0, e * 6, () => { const s = e > 0 ? [0, 1.2] : [-1.2, 0]; n.box(s[0], 0, 0.02, s[1], 0.06, DT - 0.04, oak, { faces: "NEWT" }); n.box(e * 0.95 - 0.02, 0.06, 0.8, e * 0.95 + 0.02, 0.12, 1.7, brass, { faces: "NEWTB" }); }); } }); });
  // 천장의 빛줄, 기둥
  for (const x of [-21, -13, -5, 5, 13, 21]) n.lamp(x, 31.2, FH - 0.02, { wide: 5, deep: 0.3, power: 9.5, warm: 0.6 });
  for (const e of [-1, 1]) n.lamp(e * 21, 37.4, FH - 0.02, { wide: 4, deep: 0.3, power: 8, warm: 0.6 });
  for (const x of [-16.5, -8.2, 8.2, 16.5]) { n.lathe(x, 29.6, [[0.5, F], [0.5, F + 0.2], [0.42, F + 0.22], [0.42, FH]], lime, { n: 16 }); n.stop(box4(x - 0.42, 29.18, x + 0.42, 30.02), FH, F); }
  // 안내대, 주보대, 의자, 화면
  for (const e of [-1, 1]) {
    n.put(e * 11.6, y + 0.5, F, 0, () => { D.reception(n, { wide: 3.6, hex: "#A97440", top: "#EDE7DA" }); n.sign(0, 0.86, 0.62, 1.4, 0.32, e < 0 ? "새가족 안내" : "예배 안내", { ink: "#FFF6E4", weight: 700 }); });
    n.put(e * 20.6, y, F, 0, () => { n.box(-2.2, 0, 1, 2.2, 0.07, 3.1, black, { faces: "NEWTB" }); n.sheet([2.12, 0.075, 1.06], [-2.12, 0.075, 1.06], [-2.12, 0.075, 3.04], [2.12, 0.075, 3.04], skin(e < 0 ? "#2F5D7C" : "#4A6B4C", "plain", { emit: 0.35 })); n.sign(0, 0.09, 2.3, 3.4, 0.42, e < 0 ? "예배 시간 안내" : "함께 부르는 찬송", { ink: "#FFFFFF", weight: 700 }); n.sign(0, 0.09, 1.65, 3.2, 0.26, e < 0 ? "입장은 시작 10분 전까지" : "본당에서는 조용히 걸어 주세요", { ink: "#E6EEF2" }); });
    n.put(e * FX, 33, F, e * 90, () => { n.box(-1.1, 0, 0, 1.1, 0.06, 2.5, pipe, { faces: "NEWT" }); n.box(-0.01, 0.06, 0, 0.01, 0.065, 2.5, black, { faces: "N" }); n.sign(0, 0.04, 2.85, 2, 0.3, "승강기 · 발코니", { ink: "#4B4038", weight: 700 }); });
    n.put(e * 24.4, 38, F, e * 90, () => { n.soft(-1.4, -0.32, 0.16, 1.4, 0.32, 0.45, 0.06, skin("#4C7355", "cloth"), { n: 1, under: true, stop: true }); n.box(-1.2, -0.24, 0, 1.2, 0.24, 0.16, frame, { faces: "NSEW" }); });
    n.put(e * 24.8, 28.4, F, 0, () => D.plant(n, 2, 0.4));
  }
}

// ── 본당 1층 ────────────────────────────────────────────────

const A = 117, K = 26; // 부채꼴의 바닥과 단은 모두 같은 각도에서 꺾는다. 벽 뒤로 넘친 끝은 보이지 않는다
const band = (n, p, q, s, a, b, k) => n.lathe(0, PY, [p, q], s, { n: k, from: a - 90, to: b - 90 }); // [반지름, 높이] 둘을 이어 부채꼴로 돌린 면

// 휜 긴 의자 한 줄: 통로와 통로 사이를 잇는다
function pews(n, r, h, last, { stop = true } = {}) {
  const w = (0.68 / r) / RAD, ends = [-last, ...AISLES.flatMap((d) => [d - w, d + w]), last];
  for (let i = 0; i + 1 < ends.length; i += 2) {
    const [a, b] = [ends[i], ends[i + 1]]; if (b - a < 2) continue;
    const k = b - a > 9 ? 2 : 1;
    band(n, [r - 0.03, h + 0.9], [r - 0.11, h + 0.45], oak, a, b, k); band(n, [r - 0.11, h + 0.45], [r - 0.55, h + 0.47], green, a, b, k); band(n, [r - 0.55, h + 0.47], [r - 0.53, h + 0.1], honey, a, b, k); band(n, [r + 0.05, h + 0.02], [r + 0.02, h + 0.9], honey, a, b, k); band(n, [r + 0.02, h + 0.9], [r - 0.03, h + 0.9], oak, a, b, k);
    for (const [d, e] of [[a, -1], [b, 1]]) { const p = polar(r + 0.05, d), q = polar(r - 0.55, d), m = [[...p, h], [...q, h], [...q, h + 0.62], [...p, h + 0.92]]; n.sheet(...(e > 0 ? m : [m[1], m[0], m[3], m[2]]), honey); }
    if (stop) n.stop([...curve(r + 0.05, a, b, k), ...curve(r - 0.5, a, b, k).reverse()], h + 0.9, h);
  }
}

const rowR = (k) => 36.9 - GAP * k, rowH = (k) => F - UP * (k + 1);
function bowl(n) {
  const tier = (r0, r1, h, top) => { // 한 단: 바닥과 뒤쪽 단의 앞면
    const E = A, k = K, w = (0.68 / r1) / RAD; band(n, [r0, h], [r1, h], carpet, -E, E, k); band(n, [r0, top], [r0, h], honey, -E, E, k); n.deck([...curve(r0 + 0.05, -E, E, k), ...curve(r1 - 0.05, -E, E, k).reverse()], h);
    for (const d of AISLES) { band(n, [r0, h + 0.006], [r1, h + 0.006], aisle, d - w, d + w, 1); band(n, [r0 + 0.004, top + 0.006], [r0 - 0.05, top + 0.007], brass, d - w, d + w, 1); }
  };
  const E = reach(R1); band(n, [R1 + 0.13, F], [rowR(0) + 0.12, F], aisle, -A, A, K); n.deck([...curve(R1 + 0.3, -A, A, K), ...curve(rowR(0) + 0.07, -A, A, K).reverse()], F);
  for (let k = 0; k < ROWS; k++) { tier(rowR(k) + 0.12, rowR(k) - GAP + 0.12, rowH(k), k ? rowH(k - 1) : F); pews(n, rowR(k), rowH(k), Math.min(86, reach(rowR(k)) - 4)); }
  // 맨 앞의 평평한 바닥
  const r = rowR(ROWS - 1) - GAP + 0.12; band(n, [r, FRONT], [14.4, FRONT], carpet, -A, A, K); band(n, [14.4, FRONT], [12, FRONT], carpet, -A, A, K);
  // 뒷벽: 문 넷
  const arc = [-E, -70, -53, ...VERT, 53, 70, E], pts = arc.map((d) => polar(R1, d));
  for (let i = 0; i + 1 < arc.length; i++) { const door = isDoor(arc[i], arc[i + 1]); n.wall(pts[i], pts[i + 1], F, FH - 0.2, door ? honey : cream, door ? doorIn(pts[i], pts[i + 1]) : []); }
  for (const d of DOORS) n.put(...polar(R1 * Math.cos(6 * RAD), d), F, d, () => n.sign(0, 0.03, DT + 0.25, 0.62, 0.22, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 }));
}

// ── 발코니 ─────────────────────────────────────────────────

function balcony(n) {
  const k = K, E = A, under = BF - 0.6;
  band(n, [B0 + 0.35, under], [R1, under], white, -E, E, k); // 밑면
  band(n, [B0, BF - 0.3], [B0 + 0.35, under], brown, -E, E, k); band(n, [B0, BF + 0.1], [B0, BF - 0.3], glow, -E, E, k); band(n, [B0 - 0.12, BF + 0.8], [B0 - 0.12, BF + 0.1], oak, -E, E, k); band(n, [B0 - 0.12, BF + 0.1], [B0, BF + 0.1], brown, -E, E, k); band(n, [B0 + 0.12, BF + 0.8], [B0 - 0.12, BF + 0.8], honey, -E, E, k); band(n, [B0 + 0.12, BF], [B0 + 0.12, BF + 0.8], honey, -E, E, k); // 나무 띠를 두른 앞 난간
  band(n, [B0 - 0.02, BF + 0.98], [B0 - 0.05, BF + 0.94], brass, -E, E, k);
  let r = B0 + 0.12;
  for (let i = 0; i < BROWS; i++) { const c = 31.5 + GAP * i, h = BF + BUP * i, e = reach(c); band(n, [c + 0.12, h], [r, h], carpet, -A, A, K); band(n, [c + 0.12, h + BUP], [c + 0.12, h], honey, -A, A, K); pews(n, c, h, Math.min(83, e - 3), { stop: false }); r = c + 0.12; }
  const tail = BF + BUP * BROWS; band(n, [BR + 0.05, tail], [r, tail], aisle, -A, A, K); band(n, [BR, TOP], [BR, tail], cream, -A, A, K);
  for (const d of [-60, -40, -20, 0, 20, 40, 60]) n.put(...polar(BR - 0.05, d), tail, d, () => { n.box(-0.9, 0, 0, 0.9, 0.05, 2.1, honey, { faces: "NEWT" }); n.box(-0.01, 0.05, 0, 0.01, 0.055, 2.1, brown, { faces: "N" }); });
  for (let i = 0; i < 15; i++) for (const q of [32.6, 35.6]) { const [x, y] = polar(q, -77 + i * 11); n.sheet([x - 0.12, y + 0.12, under - 0.01], [x + 0.12, y + 0.12, under - 0.01], [x + 0.12, y - 0.12, under - 0.01], [x - 0.12, y - 0.12, under - 0.01], glow); }
  for (const d of [-72, -48, -24, 0, 24, 48, 72]) n.lamp(...polar(34.4, d), under - 0.03, { wide: 3, deep: 1.4, power: 6, warm: 0.7, show: false });
}

// ── 벽과 천장 ───────────────────────────────────────────────

const along = (e, t, o = 0) => { const l = Math.hypot(W1[0] - W0[0], W1[1] - W0[1]), u = [(W1[0] - W0[0]) / l, (W1[1] - W0[1]) / l]; return [e * (W0[0] + u[0] * t + u[1] * o), W0[1] + u[1] * t - u[0] * o]; }; // 비스듬한 앞벽을 강단 쪽 끝에서 t만큼 간 자리. o는 벽에서 나온 길이
const TILT = Math.atan2(W0[1] - W1[1], W1[0] - W0[0]) / RAD;
function shell(n) {
  for (const e of [-1, 1]) {
    const a = along(e, 0), b = along(e, 30.4), c = [e * 15, END]; e > 0 ? n.wall(b, a, FRONT, TOP, cream, [], { step: 2.6 }) : n.wall(a, b, FRONT, TOP, cream, [], { step: 2.6 }); e > 0 ? n.wall(a, c, FRONT, TOP, oak, [], { step: 2.6 }) : n.wall(c, a, FRONT, TOP, oak, [], { step: 2.6 });
    // 좁고 높은 청록 색유리 여섯
    for (let i = 0; i < 6; i++) n.put(...along(e, 13.6 + i * 2.7), 0, 180 - e * TILT, () => {
      const w = 0.55, lo = FRONT + 2.4, hi = -2.2 - i * 0.12; n.box(-w - 0.1, 0, lo - 0.1, w + 0.1, 0.09, hi + 0.1, frame, { faces: "NEWTB" });
      for (let j = 0; j < 14; j++) for (let m = 0; m < 2; m++) { const g = luck(i * 31 + j * 7 + m * 3 + e), z0 = lo + ((hi - lo) * j) / 14, z1 = lo + ((hi - lo) * (j + 1)) / 14 - 0.05, x = m ? 0.02 : -w, x1 = m ? w : -0.02; n.sheet([x1, 0.1, z0], [x, 0.1, z0], [x, 0.1, z1], [x1, 0.1, z1], skin(["#1D6F86", "#2F9A93", "#174E7C", "#6CC0AE", "#B9DDBB"][Math.floor(g * 5)], "plain", { emit: 0.12, gloss: 0.5 })); }
    });
  }
  n.wall([15, END], [-15, END], STAGE, TOP, skin("#A97440", "ribs", { gloss: 0.25 }), [], { step: 2.6 });
}

function ceiling(n) {
  const fold = [[BR + 0.6, TOP], [41.5, TOP - 0.1], [39.4, TOP - 0.75], [34.2, TOP], [32, TOP - 0.8], [26.4, TOP], [24, TOP - 0.8], [0, TOP - 0.1]]; // 접힌 흰 판
  for (let i = 0; i + 1 < fold.length; i++) band(n, fold[i + 1], fold[i], white, -112, 112, 22);
  n.flat([[-17.5, PY - 1], [17.5, PY - 1], [17.5, END], [-17.5, END]], TOP - 0.12, white, { down: true, step: 4 });
  for (let i = 0; i < 17; i++) for (const r of [28.6, 36.4]) { const d = -80 + i * 10, [x, y] = polar(r, d), h = TOP - (r < 30 ? 0.32 : 0.33) - 0.04; n.sheet([x - 0.16, y + 0.16, h], [x + 0.16, y + 0.16, h], [x + 0.16, y - 0.16, h], [x - 0.16, y - 0.16, h], glow); }
  // 네모 등이 흩어진 갈색 타원
  const c = [0, 58.5], q = 0.62, h = TOP - 1.25, R = 20; n.lathe(...c, [[R, h], [R, h + 0.5]], brown, { n: 44, squash: q }); n.lathe(...c, [[0, h], [R * 0.5, h], [R, h]], brown, { n: 44, squash: q }); n.lathe(...c, [[R + 0.02, h + 0.5], [R + 0.7, h + 0.62]], glow, { n: 44, squash: q });
  for (let i = 0; i < 34; i++) { const r = Math.sqrt((i + 0.6) / 34) * 17.6, a = i * 2.39996, x = c[0] + Math.cos(a) * r, y = c[1] + Math.sin(a) * r * q, w = 0.35 + luck(i + 4) * 0.75, t = 0.07; n.put(x, y, h - 0.03, 0, () => { for (const [p, s, u, v] of [[-w, -w, w, -w + t], [-w, w - t, w, w], [-w, -w, -w + t, w], [w - t, -w, w, w]]) n.sheet([p, v, 0], [u, v, 0], [u, s, 0], [p, s, 0], glow); }); }
  for (const [x, y] of [[-10, 58.5], [0, 53], [0, 64], [10, 58.5]]) n.lamp(x, y, h - 0.05, { wide: 6, deep: 4, power: 56, warm: 0.55, show: false });
  for (const d of [-75, -50, -25, 0, 25, 50, 75]) n.lamp(...polar(36.4, d), TOP - 0.85, { wide: 5, deep: 2, power: 15, warm: 0.5, show: false }); for (const d of [-68, 68]) n.lamp(...polar(26, d), TOP - 0.9, { wide: 6, deep: 4, power: 34, warm: 0.5, show: false });
  for (const x of [-9, 0, 9]) n.lamp(x, 74.5, TOP - 0.2, { wide: 4, deep: 1.4, power: 30, warm: 0.6, show: false });
}

// ── 강단 ───────────────────────────────────────────────────

function chancel(n) {
  const S = STAGE, edge = curve(12.5, -84, 84, 16), ring = [...edge, W0, [15, END], [-15, END], [-W0[0], W0[1]]], wood = skin("#C99A62", "plank", { gloss: 0.45, size: 0.14 });
  n.flat(ring, S, wood); n.deck(ring, S); band(n, [12.5, FRONT], [12.5, S], honey, -84, 84, 16); for (const e of [-1, 1]) { const p = polar(12.5, e * 84), q = [e * W0[0], W0[1]]; const [a, b] = e > 0 ? [p, q] : [q, p]; n.sheet([...a, FRONT], [...b, FRONT], [...b, S], [...a, S], honey); const s = [e * 0.4, -0.1]; n.stop([p, q, [q[0] - s[0], q[1]], [p[0] - s[0], p[1]]], S - 0.3, FRONT); }
  for (const [a, b] of [[-84, -36], [36, 84]]) n.stop([...curve(12.5, a, b, 6), ...curve(12.1, a, b, 6).reverse()], S - 0.3, FRONT);
  for (let i = 0; i < 4; i++) { const h = S - 0.22 * (i + 1), r = 12.5 + 0.32 * (i + 1); band(n, [r, h], [r - 0.32, h], wood, -36, 36, 10); band(n, [r, h - 0.22], [r, h], brown, -36, 36, 10); n.deck([...curve(r, -36, 36, 10), ...curve(r - 0.36, -36, 36, 10).reverse()], h); } for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const r = 12.5 + 0.32 * (i + 1), p = polar(r - 0.32, e * 36), q = polar(r, e * 36), [a, b] = e > 0 ? [q, p] : [p, q]; n.sheet([...a, FRONT], [...b, FRONT], [...b, S - 0.22 * (i + 1)], [...a, S - 0.22 * (i + 1)], brown); }
  // 성가대석: 네 단
  for (let k = 0; k < 4; k++) { const y = 78 + k * 1.05, h = S + 0.32 * (k + 1); n.box(-9.5, y - 0.6, S, 9.5, k === 3 ? END : y + 0.45, h, honey, { faces: "SEWT", step: 5 }); D.row(n, [[9, y + 0.15], [0, y + 0.15], [-9, y + 0.15]], h, { hex: "#4C7355", back: "#A97440", stop: false }); }
  n.box(-9.6, 77.1, S, 9.6, 77.2, S + 0.95, oak, { faces: "NSEW", step: 3 }); n.box(-9.66, 77.06, S + 0.95, 9.66, 77.24, S + 1.02, brown, { faces: "NSEWTB" }); n.stop(box4(-9.6, 77, 9.6, END), S + 3, S);
  // 넓은 화면
  n.put(0, END, 0, 180, () => { const lo = S + 4.1, hi = S + 9.9; n.box(-7.9, 0, lo - 0.14, 7.9, 0.2, hi + 0.14, black, { faces: "NEWTB" }); for (let i = 0; i < 18; i++) { const t = i / 17, hex = `#${[[86, 12], [142, 26], [140, 48]].map(([a, b]) => Math.round(a + (b - a) * Math.sqrt(t)).toString(16).padStart(2, "0")).join("")}`, z = (j) => lo + ((hi - lo) * j) / 18; n.sheet([7.75, 0.21, z(i)], [-7.75, 0.21, z(i)], [-7.75, 0.21, z(i + 1)], [7.75, 0.21, z(i + 1)], skin(hex, "plain", { emit: 0.55 })); } n.sign(0, 0.24, S + 7.3, 9.6, 1.1, "함께 드리는 예배", { ink: "#FFFFFF", glow: 1, weight: 700 }); });
  // 나무 십자가: 뒤에 빛을 두른다
  n.put(-11.6, END - 0.25, S + 3.2, 180, () => { const c = [[-0.2, 0, 0.2, 6], [-1.45, 3.75, 1.45, 4.15]]; for (const [a, b, p, q] of c) { n.sheet([p + 0.13, 0.02, b - 0.13], [a - 0.13, 0.02, b - 0.13], [a - 0.13, 0.02, q + 0.13], [p + 0.13, 0.02, q + 0.13], glow); n.box(a, 0.1, b, p, 0.42, q, brown, { faces: "NEWTB" }); } });
  // 양쪽 벽의 파이프오르간
  for (const e of [-1, 1]) n.put(...along(e, 6), 0, 180 - e * TILT, () => {
    const lo = S + 2.6; n.box(-5, 0, lo - 1.5, 5, 0.9, lo, honey, { faces: "NEWTB", step: 3 }); n.box(-5, 0.9, lo - 0.16, 5, 0.94, lo - 0.06, brass, { faces: "NTB" });
    for (let i = 0; i < 25; i++) { const x = -4.7 + i * 0.392, t = Math.abs(((i % 8) - 4) / 4), tall = 3.4 + (1 - t) * 2.8 + (i > 8 && i < 16 ? 1 : 0), r = 0.12 + (1 - t) * 0.045; n.lathe(x, 0.5, [[0.03, lo], [r, lo + 0.7], [r, lo + tall]], pipe, { n: 8 }); n.box(x - r * 0.5, 0.5 + r, lo + 0.74, x + r * 0.5, 0.5 + r + 0.012, lo + 0.86, black, { faces: "N" }); }
    for (const x of [-5, -1.6, 1.6, 5]) n.box(x - 0.09, 0.1, lo, x + 0.09, 0.8, lo + 7.4, honey, { faces: "NEWT", step: 4 });
  });
  // 강대상, 그랜드피아노, 오르간 연주대, 꽃
  n.put(0, 66.5, S, 0, () => { n.box(-0.55, -0.25, 0, 0.55, 0.3, 1.02, oak, { faces: "NSEW", stop: true }); n.sheet([-0.65, -0.32, 1.18], [0.65, -0.32, 1.18], [0.65, 0.36, 1.02], [-0.65, 0.36, 1.02], brown); n.box(-0.05, -0.27, 0.35, 0.05, -0.25, 0.85, brass, { faces: "S" }); n.box(-0.2, -0.27, 0.62, 0.2, -0.25, 0.71, brass, { faces: "S" }); for (const x of [-0.25, 0.25]) n.rod([x, 0.1, 1.06], [x * 0.5, 0.25, 1.5], 0.01, black, { n: 4 }); });
  n.put(-8, 71, S, -35, () => { const ring2 = [[-0.75, 0], [0.75, 0], [0.75, 1.1], [0.3, 1.8], [-0.35, 2.1], [-0.75, 1.9]]; n.flat(ring2, 1, black); ring2.forEach((a, i) => { const b = ring2[(i + 1) % 6]; n.sheet([...a, 0.68], [...b, 0.68], [...b, 1], [...a, 1], black); }); n.stop(ring2, 1); n.box(-0.7, -0.26, 0.66, 0.7, 0, 0.74, skin("#F4F2EC"), { faces: "SEWT" }); for (const [x, y] of [[-0.6, 0.15], [0.6, 0.15], [-0.35, 1.75]]) n.rod([x, y, 0], [x, y, 0.68], 0.05, black, { n: 6, cap: false }); n.sheet([-0.75, 0.3, 1.02], [-0.7, 1.9, 1.02], [0.35, 1.7, 1.9], [0.3, 0.3, 1.9], black); n.sheet([0.3, 0.3, 1.9], [0.35, 1.7, 1.9], [-0.7, 1.9, 1.02], [-0.75, 0.3, 1.02], black); n.box(-0.4, -0.95, 0.4, 0.4, -0.55, 0.5, black, { faces: "NSEWTB", stop: true }); for (const x of [-0.34, 0.34]) n.rod([x, -0.75, 0], [x, -0.75, 0.42], 0.025, black, { n: 5 }); });
  n.put(8.2, 71.6, S, 215, () => { n.box(-0.95, 0, 0, 0.95, 0.7, 1.15, honey, { faces: "NSEW", stop: true }); n.box(-1, -0.05, 1.15, 1, 0.75, 1.2, brown, { faces: "NSEWTB" }); for (let i = 0; i < 3; i++) n.box(-0.75, 0.7 + i * 0.1, 0.72 + (2 - i) * 0.09, 0.75, 1.02 + i * 0.02, 0.76 + (2 - i) * 0.09, skin("#F4F2EC"), { faces: "NEWT" }); n.box(-0.6, 1.4, 0.44, 0.6, 1.75, 0.5, brown, { faces: "NSEWTB", stop: true }); });
  for (const [x, y] of [[-11.2, 75.4], [11.2, 75.4], [-13, 79], [13, 79]]) n.put(x, y, S, 0, () => D.plant(n, 2.1, 0.4));
  for (const e of [-1, 1]) n.put(e * 3, 65.2, S, 0, () => { // 강대상 옆의 낮은 꽃꽂이
    n.lathe(0, 0, [[0.2, 0], [0.34, 0.22], [0.36, 0.24], [0, 0.24]], brown, { n: 12, squash: 0.6 });
    for (let i = 0; i < 20; i++) { const t = i * 2.4, q = Math.sqrt((i + 0.5) / 20), x = Math.cos(t) * q * 0.52, y = Math.sin(t) * q * 0.3, h = 0.3 + (1 - q) * 0.5 + luck(i) * 0.08, w = 0.075 + luck(i + 5) * 0.03; n.lathe(x, y, [[0, h - w], [w, h], [0, h + w]], skin(["#EFE9DA", "#5F7F4D", "#D9A0A6", "#6F8D58", "#E8CF8E"][i % 5], "leaf"), { n: 6 }); }
  });
}
