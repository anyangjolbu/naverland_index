// 대법원의 안: 돌기둥이 늘어선 중앙홀과 넓은 계단, 2층 대법정 문 위의 정의의 여신상, 법관석 열세 자리의 대법정.
// 여신상의 자세(앉아서 한 손에 저울, 한 손에 법전)와 회색 대리석 벽, 등받이가 높은 붉은 가죽 의자는 신문에 실린 사진을, 동서 벽의 그림과 방청석 수는 대법원의 공개 자료를 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261226inside17";
import * as D from "./tour-decor.js?v=20261226inside17";

// 문은 겉모습(tour-site-seocho.js의 supreme)의 안으로 휜 현관 벽 가운데 [a 0, b -32.55]. 바닥은 문 앞 땅과 같다
export const SITE = {
  name: "대법원", short: "대법원", at: [1005.96, -1577.09], n: [0.3582, -0.9336], wide: 9.8, tall: 6.4,
  sure: "실제: 여신상의 자세와 자리(2층 대법정 문 위), 홀 동쪽의 푸른 그림과 서쪽의 흰 그림, 방청석 310석, 높은 붉은 의자(공개 자료와 보도 사진). 어림: 홀과 법정의 크기, 기둥 수, 계단, 천장과 등, 법정의 가구 배치. 그림과 문장은 그대로 옮기지 않고 색과 꼴만 비슷하게 했다",
};

const X = 20, Y0 = 10.8, Y1 = 33.2, HI = 15, F2 = 5, EDGE = 29, GATE = 6.4; // 중앙홀의 반폭과 앞뒤, 천장, 2층 바닥과 그 앞 끝, 현관의 높이
const POSTS = [13.6, 17.88, 22.12, 26.4]; // 기둥 줄. 그림 앞은 비운다
const CX = 13, C0 = 33.9, C1 = 62, FL = 3.8, HC = 9.4, ROWS = 10, STEP = 0.12, FIRST = 37.4, DEEP = 1.02; // 대법정: 반폭, 앞뒤, 낮은 바닥, 높이, 방청석 줄
const BX = 0, BY = 44, BR = 15, SPAN = 40, RAD = Math.PI / 180, STAGE = FL + 0.9; // 법관석이 놓이는 둥근 줄의 가운데와 반지름, 양끝 각도, 단의 높이

const granite = skin("#DAD6CC", "tile", { gloss: 0.4, size: 1.2 }), smooth = skin("#CFCBC1", "stone", { gloss: 0.35 }), floor = skin("#CFCBC2", "marble", { gloss: 0.8, size: 1.2 }), dark = skin("#6F6C68", "marble", { gloss: 0.8, size: 0.6 }), grey = skin("#A5ABAD", "marble", { gloss: 0.55, size: 1.5 }), white = skin("#F0EDE5"), glow = skin("#FFF3DE", "plain", { emit: 0.7 });
const bronze = skin("#A98438", "metal", { gloss: 0.55 }), old = skin("#6E5426", "metal", { gloss: 0.4 }), frame = skin("#5A4C3C", "metal", { gloss: 0.5 }), wood = skin("#8A5A36", "grain", { gloss: 0.35 }), ribs = skin("#94643E", "ribs", { gloss: 0.25 }), deep = skin("#5C3820", "grain", { gloss: 0.4 }), cream = skin("#E6D8BE", "marble", { gloss: 0.45, size: 1.6 }), red = skin("#96301F", "plain", { gloss: 0.45 }), carpet = skin("#7A6A58", "rug"), black = skin("#141517", "plain", { gloss: 0.8 });

const side = (n, x, y0, y1, low, high, e, s) => (e > 0 ? n.sheet([x, y0, low], [x, y1, low], [x, y1, high], [x, y0, high], s) : n.sheet([x, y1, low], [x, y0, low], [x, y0, high], [x, y1, high], s)); // +x(e 1)나 -x(e -1)를 보는 세로 면
const luck = (i) => Math.abs((Math.sin(i * 12.9898) * 43758.5) % 1);

export function build(n) {
  n.step = 1.8;
  const porch = n.room("현관", box4(-4.9, 0, 4.9, Y0), { high: GATE, dark: true }); entry(n);
  const hall = n.room("중앙홀", box4(-X, Y0, X, Y1), { high: HI, dark: true }); shell(n); columns(n); stairway(n); paintings(n);
  const upper = n.room("2층 대법정 앞", box4(-X, EDGE, X, C0), { floor: F2, high: HI - F2, dark: true }); landing(n); justice(n, 0, Y1 - 0.02, F2 + 4.35);
  const court = n.room("대법정", box4(-CX, C0, CX, C1), { floor: FL, high: HC, dark: true }); courtroom(n);
  n.link(porch, hall, 50); n.link(hall, upper, 300); n.link(upper, court, 10);
  n.in(porch); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.6, tall: 2.8, face: [SITE.wide, SITE.tall] });
  return n;
}

// 유리문과 현관, 검색대
function entry(n) {
  const W = 4.9, T = 2.8, g = 1.8, H = GATE;
  n.flat(box4(-W, 0, W, Y0), 0, floor); n.flat(box4(-W, 0.25, W, Y0), H, white, { down: true, step: 2.6 }); n.wall([W, 0], [W, Y0], 0, H, granite); n.wall([-W, Y0], [-W, 0], 0, H, granite); n.sheet([-W, 0.25, H], [W, 0.25, H], [W, 0, H], [-W, 0, H], frame);
  const pane = (x0, x1, y, h0 = 0, h1 = T) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.09], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.09, h1 - 0.06, "#A9BBB8"); };
  for (const e of [-1, 1]) { for (const [a, b] of [[g, 3.4], [3.4, W]]) pane(Math.min(e * a, e * b), Math.max(e * a, e * b), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); }
  n.box(-W, 0.02, T, W, 0.18, T + 0.16, frame, { faces: "NSTB" }); for (const [a, b] of [[-W, -g], [-g, g], [g, W]]) pane(a, b, 0.1, T + 0.16, H);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => pane(-g, 0, 0.17)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => pane(0, g, 0.17));
  n.pane([-W, 0.02], [W, 0.02], 0.05, H, { glass: false, panes: 6, open: 0.86, sky: 0.7 });
  n.box(-2.4, 0.5, 0, 2.4, 3, 0.012, skin("#4F4C47", "rug"), { faces: "T" }); for (const y of [2.6, 5.4, 8.6]) n.lamp(0, y, H - 0.02, { wide: 3, deep: 0.5, power: 3.4, warm: 0.5 });
  // 금속 탐지 문 둘과 짐 검색대
  for (const x of [-1.05, 1.05]) n.put(x, 7.2, 0, 0, () => { for (const e of [-1, 1]) n.box(e * 0.52 - 0.07, -0.3, 0, e * 0.52 + 0.07, 0.3, 2.15, skin("#C9CBCA", "plain", { gloss: 0.4 }), { faces: "NSEW", stop: true }); n.box(-0.59, -0.3, 2.15, 0.59, 0.3, 2.4, skin("#8F9496", "plain", { gloss: 0.4 }), { faces: "NSEWTB" }); n.box(-0.2, -0.305, 2.22, 0.2, -0.3, 2.33, skin("#49C27A", "plain", { emit: 0.8 }), { faces: "S" }); });
  n.box(-4.2, 6, 0.1, -2.5, 8.6, 0.85, skin("#8F9496", "metal", { gloss: 0.4 }), { faces: "NSEWT", stop: true }); n.box(-4.1, 6.7, 0.85, -2.6, 7.9, 1.55, skin("#D5D7D6", "plain", { gloss: 0.3 }), { faces: "NSEWT" }); n.put(3.4, 7.2, 0, 180, () => D.reception(n, { wide: 1.7, deep: 0.6, hex: "#8A5A36", top: "#CFCBC1" }));
}

// 중앙홀의 바닥, 벽, 우물천장
function shell(n) {
  const c = [0, 14.6];
  n.flat(box4(-X, Y0, X, Y1), 0, floor, { holes: [box4(-8.6, 11.8, -8, 28), box4(8, 11.8, 8.6, 28)], step: 2 }); for (const x of [-8.3, 8.3]) n.flat(box4(x - 0.3, 11.8, x + 0.3, 28), 0, dark, { step: 3 });
  for (const [r, w] of [[2.3, 0.22], [1.5, 0.08]]) n.lathe(...c, [[r, 0.006], [r - w, 0.006]], dark, { n: 40 }); // 바닥의 둥근 무늬
  n.wall([-X, Y0], [X, Y0], 0, HI, granite, [[X - 4.9, X + 4.9, 0, GATE]]); n.wall([X, Y0], [X, Y1], 0, HI, granite); n.wall([-X, Y1], [-X, Y0], 0, HI, granite); n.wall([X, Y1], [-X, Y1], 0, F2, granite, [], {});
  for (const e of [-1, 1]) {
    n.box(e * X - 0.05, Y0, 0, e * X + 0.05, Y1, 0.3, smooth, { faces: e > 0 ? "WT" : "ET" }); n.box(Math.min(e * X, e * (X - 0.3)), Y0, 9, Math.max(e * X, e * (X - 0.3)), Y1, 9.45, smooth, { faces: e > 0 ? "WTB" : "ETB", step: 6 });
    for (const y of POSTS) n.box(Math.min(e * X, e * (X - 0.35)), y - 0.6, 0, Math.max(e * X, e * (X - 0.35)), y + 0.6, HI, smooth, { faces: e > 0 ? "NSW" : "NSE", step: 3 });
    for (const y of [15.75, 20, 24.25, 28.7, 31.6]) n.put(e * X, y, 0, e * 90, () => { n.box(-0.75, 0, 10.2, 0.75, 0.08, 13.8, frame, { faces: "NEWTB" }); n.sheet([0.65, 0.09, 10.3], [-0.65, 0.09, 10.3], [-0.65, 0.09, 13.7], [0.65, 0.09, 13.7], glow); for (const h of [11.4, 12.6]) n.box(-0.65, 0.09, h, 0.65, 0.12, h + 0.06, frame, { faces: "NTB" }); }); // 높은 빛창
  }
  for (const x of [-13.6, -6.2, 6.2, 13.6]) n.box(x - 0.6, Y0, 0, x + 0.6, Y0 + 0.35, HI, smooth, { faces: "NEW", step: 3 }); for (const e of [-1, 1]) n.box(e > 0 ? 4.9 : -X, Y0, 9, e > 0 ? X : -4.9, Y0 + 0.3, 9.45, smooth, { faces: "NTB", step: 6 }); n.box(-4.9, Y0, 9, 4.9, Y0 + 0.3, 9.45, smooth, { faces: "NTB", step: 5 });
  const wells = []; for (const x of [-15.3, -5.2, 5.2, 15.3]) for (const y of [15.75, 20, 24.25, 29.4]) wells.push([x, y, Math.abs(x) > 9 ? 2.9 : 4]);
  const cut = ([x, y, w]) => box4(x - w, y - 1.5, x + w, y + 1.5);
  n.flat(box4(-X, Y0, X, Y1), HI, white, { down: true, holes: wells.map(cut), step: 3 });
  for (const w of wells) { const r = cut(w), q = box4(w[0] - w[2] + 0.7, w[1] - 0.9, w[0] + w[2] - 0.7, w[1] + 0.9); r.forEach((a, i) => { const b = r[(i + 1) % 4]; n.sheet([...b, HI], [...a, HI], [...a, HI + 0.7], [...b, HI + 0.7], smooth); }); n.flat(r, HI + 0.7, white, { down: true, step: 4 }); n.flat(q, HI + 0.62, glow, { down: true, step: 9 }); n.lamp(w[0], w[1], HI + 0.5, { wide: w[2] * 1.5, deep: 1.7, power: 19, warm: 0.45, show: false }); }
}

// 천장까지 솟은 네모 돌기둥
function columns(n) {
  for (const e of [-1, 1]) for (const y of POSTS) n.put(e * 10.4, y, 0, 0, () => {
    const w = 0.62; n.box(-w, -w, 0.6, w, w, HI, granite, { faces: "NSEW", step: 2.4, hide: true }); n.box(-w - 0.14, -w - 0.14, 0, w + 0.14, w + 0.14, 0.45, smooth, { faces: "NSEWT", stop: true }); n.box(-w - 0.07, -w - 0.07, 0.45, w + 0.07, w + 0.07, 0.6, dark, { faces: "NSEWT" });
    for (const a of [0, 90, 180, 270]) n.put(0, 0, 0, a, () => { for (const x of [-0.2, 0.2]) n.box(x - 0.025, w, 0.9, x + 0.025, w + 0.004, HI - 1.4, dark, { faces: "N", step: 7 }); }); // 세로 홈
    n.box(-w - 0.1, -w - 0.1, HI - 1.1, w + 0.1, w + 0.1, HI - 0.9, bronze, { faces: "NSEWTB" }); n.box(-w - 0.22, -w - 0.22, HI - 0.45, w + 0.22, w + 0.22, HI, smooth, { faces: "NSEWB" }); n.stop(box4(-w, -w, w, w), HI);
  });
}

// 2층으로 오르는 넓은 계단: 열다섯 단씩 두 번
function stairway(n) {
  const up = F2 / 30, d = 0.33, W = 4.6, y0 = 17.5, half = 15 * d, y1 = y0 + half, y2 = y1 + 1.6, y3 = y2 + half, tread = skin("#D9D5CB", "stone", { gloss: 0.4 }); // y3 = 29
  n.put(0, y0, 0, 0, () => D.stairs(n, { wide: W * 2, count: 15, up, deep: d, skinOf: tread, rail: false })); n.put(0, y2, F2 / 2, 0, () => D.stairs(n, { wide: W * 2, count: 15, up, deep: d, skinOf: tread, rail: false }));
  n.flat(box4(-W, y1, W, y2), F2 / 2, tread); n.deck(box4(-W, y1 - 0.2, W, y2 + 0.1), F2 / 2); n.deck(box4(-W, y3 - 0.4, W, y3 + 0.3), F2);
  n.box(-1.9, y0 - 0.02, 0.004, 1.9, y0, 0.012, red, { faces: "T" });
  const line = [[y0 - 0.5, 0.95], [y1, F2 / 2 + 0.95], [y2, F2 / 2 + 0.95], [y3, F2 + 0.95]];
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { // 돌 난간벽
    const [a, p] = line[i], [b, q] = line[i + 1], x = e * W, o = e * (W + 0.36);
    n.sheet(...(e > 0 ? [[o, a, 0], [o, b, 0], [o, b, q], [o, a, p]] : [[o, b, 0], [o, a, 0], [o, a, p], [o, b, q]]), granite, { step: 2.4 }); n.sheet(...(e > 0 ? [[x, b, 0], [x, a, 0], [x, a, p], [x, b, q]] : [[x, a, 0], [x, b, 0], [x, b, q], [x, a, p]]), smooth, { step: 2.4 });
    const l = Math.min(x, o) - 0.04, r = Math.max(x, o) + 0.04; n.sheet([l, a, p], [r, a, p], [r, b, q], [l, b, q], dark); n.rod([(x + o) / 2, a, p + 0.1], [(x + o) / 2, b, q + 0.1], 0.035, bronze, { n: 6 });
    if (!i) n.sheet([Math.min(x, o), a, 0], [Math.max(x, o), a, 0], [Math.max(x, o), a, p], [Math.min(x, o), a, p], smooth);
    n.bar([x, a], [x, b], 0, q + 0.3); n.bar([o, a], [o, b], 0, q + 0.3);
  }
  for (const e of [-1, 1]) n.bar([e * W, y0 - 0.5], [e * (W + 0.36), y0 - 0.5], 0, 1.2);
  n.wall([W + 0.36, EDGE], [-W - 0.36, EDGE], 0, F2 - 0.4, granite); // 계단 뒤쪽
}

// 동쪽의 푸른 그림과 서쪽의 흰 그림: 붓으로 겹겹이 칠한 꼴만 흉내 낸다
function paintings(n) {
  const work = (east) => {
    const w = 10.5, h = 4.6, low = 2.5; n.box(-w / 2 - 0.16, 0, low - 0.16, w / 2 + 0.16, 0.12, low + h + 0.16, old, { faces: "NEWTB" });
    const tones = east ? ["#1E3F7A", "#2C5C9E", "#17305F", "#4C84BE", "#2A4F8C", "#7FB0D6"] : ["#E9E5DB", "#D8D3C6", "#F4F1E8", "#C9C4B6", "#E2DBCB", "#BDB9AF"], q = (x0, x1, h0, h1, y, hex) => n.sheet([x1, y, low + h0], [x0, y, low + h0], [x0, y, low + h1], [x1, y, low + h1], skin(hex, "stone", { gloss: 0.25 }));
    for (let i = 0; i < 14; i++) { const x = -w / 2 + (i * w) / 14; q(x, x + w / 14, 0, h, 0.125, tones[(i * 5) % 6]); const a = luck(i + 3) * 2.2; q(x + 0.06, x + w / 14 + 0.2 > w / 2 ? w / 2 : x + w / 14 + 0.2, a, a + 0.7 + luck(i) * 1.7, 0.13, tones[(i * 3 + 1) % 6]); }
    if (east) n.put(1.6, 0.14, low + 3, 0, () => { const o = n.dot([0, 0, 0], [0, 1, 0], 0, 0, skin("#F3D9A0", "plain", { emit: 0.12 })), e = Array.from({ length: 25 }, (_, i) => n.dot([Math.cos((i / 24) * 6.2832) * 0.8, 0, Math.sin((i / 24) * 6.2832) * 0.8], [0, 1, 0], 0, 0, skin("#E9A860"))); for (let i = 0; i < 24; i++) n.heap.face(o, e[i + 1], e[i]); }); // 새벽의 해
    else for (const [x, t] of [[-2.6, 2.6], [-1.5, 3], [-0.4, 3.4], [0.8, 3], [2, 2.5]]) { q(x, x + 0.75, 0.5, t, 0.14, "#8F8A7E"); q(x + 0.2, x + 0.55, t, t + 0.42, 0.14, "#A19B8D"); } // 재판정에 선 이들의 실루엣
  };
  n.put(X - 0.36, 20, 0, 90, () => work(true)); n.put(-X + 0.36, 20, 0, -90, () => work(false));
  for (const e of [-1, 1]) { n.lamp(e * 17.6, 20, 9.4, { wide: 6, deep: 0.3, power: 7, warm: 0.4, show: false }); for (const y of [13.2, 26.9]) n.put(e * 18.4, y, 0, e * 90, () => { n.box(-1.1, -0.3, 0.3, 1.1, 0.3, 0.46, dark, { faces: "NSEWTB", stop: true }); for (const x of [-0.8, 0.8]) n.box(x - 0.12, -0.24, 0, x + 0.12, 0.24, 0.3, smooth, { faces: "NSEW" }); }); }
}

// 2층: 발코니와 대법정 문
function landing(n) {
  n.flat([[-X, EDGE], [X, EDGE], [X, Y1], [-X, Y1]], F2, floor, { step: 2 }); n.deck(box4(-X, EDGE, X, C0), F2); n.flat(box4(-X, EDGE, X, Y1), F2 - 0.4, white, { down: true, step: 2.6 });
  for (const e of [-1, 1]) { // 돌 띠와 청동 난간
    const a = e * 4.96, b = e * X, l = Math.min(a, b), r = Math.max(a, b); n.sheet([l, EDGE, F2 - 0.4], [r, EDGE, F2 - 0.4], [r, EDGE, F2 + 0.14], [l, EDGE, F2 + 0.14], smooth, { step: 2.6 }); n.sheet([l, EDGE, F2 + 0.14], [r, EDGE, F2 + 0.14], [r, EDGE + 0.2, F2 + 0.14], [l, EDGE + 0.2, F2 + 0.14], smooth);
    n.rod([a, EDGE + 0.1, F2 + 1.08], [b, EDGE + 0.1, F2 + 1.08], 0.045, bronze, { n: 7 }); for (let i = 0; i <= 10; i++) { const x = a + ((b - a) * i) / 10; n.rod([x, EDGE + 0.1, F2 + 0.14], [x, EDGE + 0.1, F2 + 1.08], 0.03, old, { n: 5, cap: false }); } n.clear([a, EDGE + 0.1], [b, EDGE + 0.1], F2 + 0.2, F2 + 1, "#A9B4B2"); n.bar([a, EDGE + 0.1], [b, EDGE + 0.1], F2 - 0.4, F2 + 1.1);
    n.lamp(e * 12, 31.2, F2 - 0.42, { wide: 5, deep: 0.6, power: 4, warm: 0.5 });
    n.put(e * 12, Y1, 0, 180, () => { n.box(-1, 0, 0, 1, 0.08, 2.5, wood, { faces: "NEWT" }); n.box(-0.01, 0.08, 0, 0.01, 0.085, 2.5, black, { faces: "N" }); n.sign(0, 0.03, 2.85, 2.2, 0.34, e > 0 ? "법원전시관" : "종합민원실", { ink: "#4B4038", weight: 700 }); });
  }
  // 뒷벽: 가운데는 회색 대리석이고 문이 난다
  const D0 = 1.6, DT = 3.3; for (const [a, b, s] of [[X, 7, granite], [-7, -X, granite]]) n.wall([a, Y1], [b, Y1], F2, HI, s); n.wall([7, Y1], [-7, Y1], F2, HI, grey, [[7 - D0, 7 + D0, F2, F2 + DT]]);
  for (const e of [-1, 1]) { n.box(e * 7 - 0.18, Y1 - 0.12, F2, e * 7 + 0.18, Y1, HI, smooth, { faces: "SEW", step: 3 }); n.box(Math.min(e * D0, e * (D0 + 0.3)), Y1 - 0.1, F2, Math.max(e * D0, e * (D0 + 0.3)), Y1, F2 + DT + 0.3, deep, { faces: "SEW" }); side(n, e * D0, Y1, C0, F2, F2 + DT, -e, deep); n.bar([e * D0, Y1], [e * D0, C0], F2 - 1.2, F2 + DT); }
  n.box(-D0 - 0.3, Y1 - 0.1, F2 + DT, D0 + 0.3, Y1, F2 + DT + 0.3, deep, { faces: "STB" }); n.sheet([-D0, C0, F2 + DT], [D0, C0, F2 + DT], [D0, Y1, F2 + DT], [-D0, Y1, F2 + DT], deep); n.flat(box4(-D0, Y1, D0, C0), F2, dark);
  n.put(0, Y1 - 0.1, 0, 180, () => n.sign(0, 0.02, F2 + DT + 0.15, 1.5, 0.26, "대 법 정", { ink: "#E9CF8C", weight: 700 }));
  for (const e of [-1, 1]) n.put(e * (D0 + 0.06), C0 + 0.05, F2, -e * 78, () => { n.box(-0.03, 0, 0.02, 0.03, 1.5, DT - 0.05, wood, { faces: "NSEWT" }); for (const h of [0.3, 1.8]) for (const x of [-0.034, 0.034]) n.box(x - 0.004, 0.2, h, x + 0.004, 1.3, h + 1.2, deep, { faces: "EW" }); }); // 열어 둔 문짝
  for (const x of [-3.4, 3.4]) n.lamp(x, 31.4, HI - 0.4, { wide: 1.4, deep: 1.4, power: 14, warm: 0.6, show: false });
}

// 정의의 여신상: 앉아서 오른손에 저울을 들고 왼팔에 법전을 안았다. 둘레에 꽃이 핀다
function justice(n, x, y, h) {
  const own = n.at, K = 1.24; // 사람보다 크게 키운다
  n.put(x, y, h, 180, () => {
    n.at = (a, b, c = 0) => own.call(n, a * K, b * K, c * K);
    n.box(-1.35, 0, -0.35, 1.35, 1.3, 0, skin("#E9E6DD", "stone", { gloss: 0.3 }), { faces: "NEWTB" }); n.box(-1.1, 0, -0.62, 1.1, 1.1, -0.35, smooth, { faces: "NEWB" });
    n.put(0, 0.5, 0, 0, () => {
      const m = 16, tube = (rows, s) => { let last = null; for (const [cx, cy, ch, rx, ry, wave = 0] of rows) { const now = Array.from({ length: m + 1 }, (_, i) => { const t = (i / m) * Math.PI * 2, k = 1 + (i % 2 ? wave : -wave), c = Math.cos(t), z = Math.sin(t), l = Math.hypot(c / rx, z / ry) || 1; return n.dot([cx + c * rx * k, cy + z * ry * k, ch], [c / rx / l, z / ry / l, 0.05], t, ch, s); }); if (last) for (let i = 0; i < m; i++) n.heap.quad(last[i], last[i + 1], now[i + 1], now[i]); last = now; } };
      // 치마를 덮은 무릎과 몸통
      tube([[0, 0.42, 0, 0.62, 0.36, 0.06], [0, 0.4, 0.35, 0.56, 0.33, 0.06], [0, 0.4, 0.75, 0.54, 0.34, 0.05], [0, 0.34, 0.95, 0.53, 0.42, 0.03], [0, 0.16, 1.06, 0.47, 0.46, 0.02], [0, -0.02, 1.13, 0.36, 0.28], [0, -0.04, 1.36, 0.29, 0.21], [0, -0.03, 1.62, 0.36, 0.25], [0, -0.03, 1.84, 0.42, 0.22], [0, -0.03, 1.95, 0.3, 0.16], [0, -0.01, 2.02, 0.12, 0.11], [0, 0, 2.14, 0.105, 0.1]], bronze);
      n.lathe(0, -0.03, [[0.315, 1.3], [0.325, 1.34], [0.315, 1.41]], old, { n: 16, squash: 0.74 }); for (const e of [-1, 1]) n.rod([e * 0.3, 0.1, 1.86], [-e * 0.04, 0.24, 1.42], 0.035, old, { n: 5 }); // 허리띠와 깃
      n.lathe(0, 0.03, [[0.02, 2.1], [0.115, 2.16], [0.165, 2.3], [0.17, 2.42], [0.12, 2.55], [0, 2.6]], bronze, { n: 14, squash: 1.08 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; ball(n, Math.cos(a) * 0.155, Math.sin(a) * 0.16, 2.52, 0.06, old); } for (const e of [-1, 1]) { ball(n, e * 0.09, 0, 2.66, 0.09, old); n.rod([e * 0.15, -0.02, 2.44], [e * 0.24, 0.05, 1.84], 0.06, old, { n: 6, r2: 0.03 }); } // 땋아 올린 머리
      n.box(-0.02, 0.19, 2.31, 0.02, 0.225, 2.38, bronze, { faces: "NEWTB" });
      // 저울을 든 팔 (+x)
      n.rod([0.36, -0.02, 1.8], [0.66, 0.08, 2.05], 0.15, bronze, { n: 10, r2: 0.13 }); n.rod([0.66, 0.08, 2.05], [0.62, 0.2, 2.5], 0.13, bronze, { n: 10, r2: 0.065 }); n.rod([0.62, 0.2, 2.46], [0.61, 0.21, 2.6], 0.06, bronze, { n: 8 }); ball(n, 0.61, 0.21, 2.67, 0.095, bronze);
      n.rod([0.61, 0.24, 2.6], [0.61, 0.24, 2.34], 0.014, bronze, { n: 5 }); n.rod([1.02, 0.26, 2.33], [0.2, 0.26, 2.37], 0.022, bronze, { n: 6 });
      for (const [px, ph] of [[1.02, 2.33], [0.2, 2.37]]) { for (let i = 0; i < 3; i++) { const a = i * 2.094; n.rod([px, 0.26, ph], [px + Math.cos(a) * 0.15, 0.26 + Math.sin(a) * 0.15, ph - 0.42], 0.006, bronze, { n: 3, cap: false }); } n.lathe(px, 0.26, [[0.02, ph - 0.5], [0.12, ph - 0.47], [0.165, ph - 0.41], [0.15, ph - 0.41], [0, ph - 0.46]], bronze, { n: 14 }); }
      // 법전을 안은 팔 (-x)
      n.rod([-0.36, -0.02, 1.8], [-0.6, 0.06, 1.38], 0.15, bronze, { n: 10, r2: 0.14 }); n.rod([-0.6, 0.06, 1.38], [-0.5, 0.36, 1.5], 0.14, bronze, { n: 10, r2: 0.07 }); ball(n, -0.5, 0.4, 1.52, 0.075, bronze);
      n.put(-0.5, 0.28, 1.2, 12, () => { n.box(-0.2, -0.06, 0, 0.2, 0.06, 0.72, bronze, { faces: "NSEWTB" }); n.box(-0.18, 0.06, 0.04, 0.18, 0.066, 0.68, old, { faces: "N" }); });
      // 발치의 꽃
      for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const a = luck(i + e * 7 + 20), b = luck(i * 3 + e * 5 + 9), top = 1.15 - 0.055 * i; ball(n, e * (0.66 + a * 0.32), 0.02 + b * 0.5, 0.1 + (i / 12) * top, 0.13, i % 2 ? old : bronze, 6); }
      for (const e of [-1, 1]) n.soft(e * 0.17 - 0.09, 0.62, 0, e * 0.17 + 0.09, 0.9, 0.12, 0.05, bronze, { n: 1 });
    });
  });
  n.at = own;
}
const ball = (n, x, y, h, r, s, m = 8) => n.lathe(x, y, [[0, h - r], [r * 0.72, h - r * 0.7], [r, h], [r * 0.72, h + r * 0.7], [0, h + r]], s, { n: m });

// ── 대법정 ─────────────────────────────────────────────────

function courtroom(n) {
  const top = FL + HC, high = FL + ROWS * STEP, back = FIRST - 0.1; // high = 2층 바닥 높이
  // 벽: 옆은 세로 골의 나무, 법관석 뒤는 크림빛 대리석
  n.wall([-CX, C0], [CX, C0], FL, top, ribs, [[CX - 1.6, CX + 1.6, FL, F2 + 3.3]]); n.wall([CX, C0], [CX, C1], FL, top, wood, [], { step: 2.4 }); n.wall([-CX, C1], [-CX, C0], FL, top, wood, [], { step: 2.4 }); n.wall([CX, C1], [-CX, C1], FL, top, cream);
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) n.put(e * CX, C0 + 2.2 + i * 3.95, FL, e * 90, () => { n.box(-1.45, 0, 1.6, 1.45, 0.07, 6.6, ribs, { faces: "NEWTB", step: 2.6 }); n.box(-1.45, 0.07, 6.72, 1.45, 0.1, 6.8, glow, { faces: "NTB" }); });
  for (const e of [-1, 1]) n.box(e * 7.6 - 0.35, C1 - 0.4, STAGE, e * 7.6 + 0.35, C1, top, wood, { faces: "SEW", step: 3 });
  // 방청석: 뒤에서 앞으로 한 줄에 12cm씩 낮아진다
  n.flat(box4(-CX, C0, CX, back), high, carpet); n.deck(box4(-CX, C0 - 0.3, CX, back + 0.1), high);
  for (let i = 0; i < ROWS; i++) {
    const y = back + i * DEEP, h = high - (i + 1) * STEP; n.sheet([CX, y, h], [-CX, y, h], [-CX, y, h + STEP], [CX, y, h + STEP], deep); n.flat(box4(-CX, y, CX, y + DEEP), h, carpet, { step: 2.6 }); if (i < ROWS - 1) n.deck(box4(-CX, y, CX, y + DEEP), h);
    for (const [a, b] of [[-10.3, -5.35], [-3.575, 3.575], [5.35, 10.3]]) { D.row(n, [[a, y + 0.24], [(a + b) / 2, y + 0.24], [b, y + 0.24]], h, { hex: "#7E3A2C", back: "#5C3820", tall: 0.92 }); for (const x of [a, b]) n.box(x - 0.03, y + 0.18, h, x + 0.03, y + 0.76, h + 0.62, deep, { faces: "NSEWT" }); }
  }
  const front = back + ROWS * DEEP; n.flat(box4(-CX, front, CX, C1), FL, carpet, { step: 2.2 });
  // 방청석과 법대 사이의 낮은 난간. 가운데가 트였다
  for (const e of [-1, 1]) { const a = Math.min(e * 1.1, e * (CX - 1.4)), b = Math.max(e * 1.1, e * (CX - 1.4)); n.box(a, front + 0.5, FL, b, front + 0.62, FL + 0.82, ribs, { faces: "NSEW", step: 3 }); n.box(a - 0.03, front + 0.44, FL + 0.82, b + 0.03, front + 0.68, FL + 0.9, deep, { faces: "NSEWTB" }); n.stop(box4(a, front + 0.46, b, front + 0.66), FL + 0.9, FL); }
  bench(n);
  // 양쪽 당사자석과 가운데 발언대
  for (const e of [-1, 1]) for (const y of [50.2, 52.4]) n.put(e * 5.4, y, FL, -e * 14, () => { n.box(-2, -0.35, 0.7, 2, 0.35, 0.76, wood, { faces: "NSEWTB" }); n.box(-1.95, 0.3, 0, 1.95, 0.34, 0.7, ribs, { faces: "NS" }); for (const x of [-1.95, 1.95]) n.box(x - 0.04, -0.33, 0, x + 0.04, 0.33, 0.7, wood, { faces: "NSEW" }); n.stop(box4(-2, -0.35, 2, 0.35), 0.76); for (const x of [-1.2, 0, 1.2]) { n.put(x, -0.95, 0, 0, () => armchair(n)); n.rod([x + 0.2, 0.1, 0.76], [x + 0.14, 0, 1.08], 0.008, black, { n: 4 }); } });
  n.put(0, 49.6, FL, 0, () => { n.box(-0.36, -0.22, 0, 0.36, 0.22, 1.05, ribs, { faces: "NSEW", stop: true }); n.sheet([-0.42, -0.28, 1.04], [0.42, -0.28, 1.04], [0.42, 0.28, 1.2], [-0.42, 0.28, 1.2], deep); n.rod([0, 0.2, 1.15], [0, 0.02, 1.45], 0.01, black, { n: 4 }); });
  // 천장: 나무 테를 두른 큰 우물과 빛판
  const well = box4(-9, C0 + 3, 9, C1 - 4.6), H = top; n.flat(box4(-CX, C0, CX, C1), H, wood, { down: true, holes: [well], step: 3 }); well.forEach((a, i) => { const b = well[(i + 1) % 4]; n.sheet([...b, H], [...a, H], [...a, H + 1], [...b, H + 1], white, { step: 3 }); }); n.flat(well, H + 1, white, { down: true, step: 3 });
  for (let i = 0; i < 4; i++) for (const x of [-4.5, 4.5]) { const y = C0 + 5.9 + i * 4.85; n.box(x - 3.4, y - 1.5, H + 0.72, x + 3.4, y + 1.5, H + 1, wood, { faces: "NSEW" }); n.flat(box4(x - 3.4, y - 1.5, x + 3.4, y + 1.5), H + 0.72, glow, { down: true, step: 9 }); n.lamp(x, y, H + 0.6, { wide: 6, deep: 2.6, power: 22, warm: 0.6, show: false }); }
  for (const x of [-8, 0, 8]) n.lamp(x, 58.6, H - 0.02, { wide: 3, deep: 0.5, power: 9, warm: 0.7 });
}

const at = (deg, r) => [BX + Math.sin(deg * RAD) * r, BY + Math.cos(deg * RAD) * r];
// 둥글게 휜 법관석: 높은 단 위에 열세 자리
function bench(n) {
  const N = 26, edge = SPAN + 4, ds = Array.from({ length: N + 1 }, (_, i) => -edge + (2 * edge * i) / N), arcOf = (r, h) => ds.map((d) => [...at(d, r), h]), strip = (lo, hi, s) => { for (let i = 0; i < N; i++) n.sheet(lo[i], lo[i + 1], hi[i + 1], hi[i], s, { u: (i * 2 * edge * RAD * BR) / N }); };
  const f = BR - 0.95, T = STAGE + 0.78;
  strip(arcOf(f, FL), arcOf(f, FL + 0.25), deep); strip(arcOf(f + 0.03, FL + 0.25), arcOf(f + 0.03, T + 0.16), ribs); strip(arcOf(f - 0.05, T + 0.16), arcOf(f - 0.05, T + 0.24), deep); strip(arcOf(f - 0.05, T + 0.24), arcOf(f + 0.2, T + 0.24), deep); // 앞판과 그 위의 턱
  strip(arcOf(f + 0.2, T + 0.24).reverse(), arcOf(f + 0.2, T).reverse(), deep); strip(arcOf(f + 0.2, T), arcOf(f + 0.78, T), wood); // 책상
  for (let i = 0; i < N; i++) { const p = at(ds[i], f - 0.05), q = at(ds[i + 1], f - 0.05), r = at(ds[i + 1], f + 0.78), s = at(ds[i], f + 0.78); n.stop([p, q, r, s], T + 0.24, FL); if (i % 2 === 0) n.hide(0, 0, 0, 0.01, 0.01, 0.01); }
  // 뒤의 높은 단
  const ring = [...ds.map((d) => at(d, f + 0.1)), [CX, at(edge, f + 0.1)[1]], [CX, C1], [-CX, C1], [-CX, at(edge, f + 0.1)[1]]], y = at(edge, f)[1]; n.flat([...ring].reverse(), STAGE, carpet, { step: 2.6 }); n.deck(ring, STAGE);
  for (const e of [-1, 1]) { const x = at(edge, f + 0.1)[0]; for (let k = 0; k < 5; k++) { const h = FL + (k * 0.9) / 5, a = Math.min(e * x, e * CX), b = Math.max(e * x, e * CX), z = y - 1.4 + k * 0.33; n.sheet([a, z, h], [b, z, h], [b, z, h + 0.18], [a, z, h + 0.18], deep); n.sheet([a, z, h + 0.18], [b, z, h + 0.18], [b, z + 0.4, h + 0.18], [a, z + 0.4, h + 0.18], carpet); } n.deck([[Math.min(e * x, e * CX), y - 1.7], [Math.max(e * x, e * CX), y - 1.7], [Math.max(e * x, e * CX), y + 0.4], [Math.min(e * x, e * CX), y + 0.4]], [0, y - 1.7, FL], [0, y + 0.1, STAGE]); n.box(Math.min(e * x, e * (x + 0.06)), y - 1.4, FL, Math.max(e * x, e * (x + 0.06)), y + 0.3, FL + 1.9, wood, { faces: "NSEWT", stop: true }); }
  for (let i = 0; i < 13; i++) {
    const d = -SPAN + (2 * SPAN * i) / 12, [x, z] = at(d, BR + 0.95); n.put(x, z, STAGE, 180 - d, () => throne(n, i === 6 ? 1.1 : 1));
    const [a, b] = at(d, f + 0.42); n.put(a, b, T, 180 - d, () => { n.box(-0.24, -0.02, 0.04, 0.24, 0.02, 0.3, black); for (const m of [-0.36, 0.36]) { n.rod([m, 0.1, 0], [m * 0.6, -0.16, 0.36], 0.008, black, { n: 4 }); } n.box(-0.2, -0.32, 0, 0.2, -0.08, 0.015, skin("#E9E4D8"), { faces: "T" }); });
  }
  // 앞의 참여관석과 벽의 둥근 청동판, 국기
  n.box(-2.6, 55.2, FL, 2.6, 55.9, FL + 0.92, ribs, { faces: "NSEW", stop: true }); n.box(-2.66, 55.14, FL + 0.92, 2.66, 55.96, FL + 0.98, deep, { faces: "NSEWTB" }); for (const x of [-1.3, 1.3]) n.put(x, 56.5, FL, 180, () => armchair(n));
  n.put(0, C1, FL + 6.4, 180, () => { const disc = (r, z, s, k = 36) => { const o = n.dot([0, z, 0], [0, 1, 0], 0, 0, s), e = Array.from({ length: k + 1 }, (_, i) => n.dot([Math.cos((i / k) * 6.2832) * r, z, Math.sin((i / k) * 6.2832) * r], [0, 1, 0], 0, 0, s)); for (let i = 0; i < k; i++) n.heap.face(o, e[i + 1], e[i]); }; disc(1.15, 0.05, old); disc(1.04, 0.06, bronze); disc(0.86, 0.07, old); n.sign(0, 0.09, 0, 1.1, 0.8, "법원", { ink: "#F0D79A", weight: 700 }); });
  for (const e of [-1, 1]) n.put(e * 11.2, 60.6, STAGE, 0, () => { n.lathe(0, 0, [[0.2, 0], [0.2, 0.04], [0.02, 0.07], [0.016, 2.7]], bronze, { n: 10 }); ball(n, 0, 0, 2.74, 0.05, bronze); if (e < 0) { n.lathe(0, -0.05, [[0.2, 1.05], [0.17, 1.7], [0.05, 2.62]], skin("#F4F2EC", "cloth"), { n: 12 }); n.lathe(0, -0.055, [[0.176, 1.62], [0.158, 1.85]], skin("#B3313A", "cloth"), { n: 6, from: 200, to: 300 }); n.lathe(0, -0.055, [[0.19, 1.4], [0.176, 1.62]], skin("#1F3F86", "cloth"), { n: 6, from: 200, to: 300 }); } else n.lathe(0, -0.05, [[0.2, 1.05], [0.17, 1.7], [0.05, 2.62]], skin("#3C2A5A", "cloth"), { n: 12 }); });
}

// 위가 둥근 높은 등받이 의자: 깎은 나무 테와 붉은 가죽
function throne(n, k = 1) {
  const curve = (w, low, high) => { const r = w, list = [[w, low]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; list.push([Math.cos(a) * r, high - r * 0.55 + Math.sin(a) * r * 0.55]); } list.push([-w, low]); return list; }, plate = (list, z, s, e) => { const ids = list.map(([x, h]) => n.dot([x, z, h], [0, e, 0], x, h, s)); for (let i = 1; i + 1 < ids.length; i++) e > 0 ? n.heap.face(ids[0], ids[i + 1], ids[i]) : n.heap.face(ids[0], ids[i], ids[i + 1]); };
  const out = curve(0.4 * k, 0.35, 1.5 * k), inn = curve(0.31 * k, 0.5, 1.4 * k); plate(out, -0.02, deep, 1); plate(out, -0.1, deep, -1); plate(inn, 0.01, red, 1); for (let i = 0; i + 1 < out.length; i++) n.sheet([out[i + 1][0], -0.1, out[i + 1][1]], [out[i][0], -0.1, out[i][1]], [out[i][0], -0.02, out[i][1]], [out[i + 1][0], -0.02, out[i + 1][1]], deep);
  n.soft(-0.32, -0.02, 0.36, 0.32, 0.52, 0.5, 0.05, red, { n: 1, under: true }); for (const e of [-1, 1]) { n.box(e * 0.36 - 0.035, -0.02, 0.62, e * 0.36 + 0.035, 0.46, 0.68, deep, { faces: "NSEWTB" }); n.box(e * 0.36 - 0.03, 0.36, 0.36, e * 0.36 + 0.03, 0.42, 0.62, deep, { faces: "NSEW" }); } n.rod([0, 0.24, 0.05], [0, 0.24, 0.36], 0.04, black, { n: 6, cap: false });
  n.stop(box4(-0.38, -0.1, 0.38, 0.5), 1.4);
}
function armchair(n) { // 등이 -y
  n.box(-0.25, -0.24, 0.4, 0.25, 0.24, 0.48, black, { faces: "NSEWTB" }); n.box(-0.24, -0.29, 0.55, 0.24, -0.24, 0.98, black, { faces: "NSEWT" }); n.rod([0, 0, 0.04], [0, 0, 0.4], 0.03, frame, { n: 5, cap: false }); n.stop(box4(-0.24, -0.26, 0.24, 0.24), 0.9);
}
