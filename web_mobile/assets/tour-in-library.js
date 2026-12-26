// 국립중앙도서관 본관의 안: 두 층 높이의 화강석 로비, 둥근 안내대와 출입 개찰구, 그 뒤의 낮은 홀과 큰 열람실.
// 로비의 발코니와 금빛 난간, 나무 원통을 얹은 안내대, 양쪽 개찰구는 위키미디어 공용에 실린 방문객 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae2";
import * as D from "./tour-decor.js?v=20261227bangbae2";

// 문은 겉모습(tour-site-seocho.js의 library)의 동쪽 유리문, 가운데 두 기둥 사이 [a 28.5, b 0]. 바닥은 돌 기단 위(24.6)이고 처마 밑 기둥 줄(3m)을 지난다
export const SITE = {
  name: "국립중앙도서관", short: "국립중앙도서관", at: [813.87, -954.16], n: [0.9359, 0.3523], h: 24.6, wide: 7.8, tall: 5.6, porch: 3.5,
  sure: "로비의 2층 발코니와 금빛 난간, 나무 원통 안내대, 개찰구, 밝은 화강석은 공개된 방문객 사진(리모델링 전)을 따랐다. 문의 자리와 층 높이는 겉모습에 맞췄고 로비와 홀의 크기는 어림. 열람실은 높은 서가와 긴 책상을 둔 어림이며 실제 자료실은 층마다 나뉘어 있고 천장이 더 낮다",
};

const W = 14, Y1 = 14.2, HI = 10.4, LOW = 3.6, Y2 = 24.4, OPEN = 8, F2 = 5.1; // 로비의 반폭과 깊이, 로비·홀의 천장, 홀의 끝, 발코니 어귀의 반폭, 2층 바닥
const RW = 20.6, R0 = 24.8, R1 = 56.4, NAVE = 8.2, HN = 8.2, HS = 4.1; // 열람실의 반폭과 앞뒤, 가운데 높은 칸의 반폭, 가운데와 양옆의 천장

const stone = skin("#D8C9B0", "tile", { gloss: 0.32, size: 0.9 }), trim = skin("#C2AF93", "stone", { gloss: 0.3 }), floor = skin("#D9CCB4", "marble", { gloss: 0.72, size: 1.2 }), band = skin("#B49C7E", "marble", { gloss: 0.65, size: 0.6 }), white = skin("#F3EFE6"), cove = skin("#FFF3DE", "plain", { emit: 0.75 });
const wood = skin("#A8794C", "grain", { gloss: 0.3 }), deep = skin("#7A5232", "grain", { gloss: 0.3 }), maple = skin("#C99F6C", "grain", { gloss: 0.3 }), groove = skin("#5B3C24"), brass = skin("#C79F4E", "metal", { gloss: 0.8 }), frame = skin("#575B5C", "metal", { gloss: 0.5 }), inox = skin("#BFC3C4", "metal", { gloss: 0.65 }), carpet = skin("#8E8570", "rug"), black = skin("#141517", "plain", { gloss: 0.8 });

const side = (n, x, y0, y1, low, high, e, s) => (e > 0 ? n.sheet([x, y0, low], [x, y1, low], [x, y1, high], [x, y0, high], s) : n.sheet([x, y1, low], [x, y0, low], [x, y0, high], [x, y1, high], s)); // +x(e 1)나 -x(e -1)를 보는 세로 면

export function build(n) {
  n.step = 1.6;
  const lobby = n.room("1층 로비", box4(-W, 0, W, Y1), { high: HI, dark: true }); front(n); hall(n); balcony(n); walls(n);
  const inner = n.room("1층 안내 홀", box4(-W, Y1, W, Y2), { high: LOW, dark: true }); low(n); desk(n);
  const books = n.room("열람실", box4(-RW, Y2, RW, R1), { high: HN, dark: true }); reading(n);
  n.link(lobby, inner, 58); n.link(inner, books, 13);
  n.in(lobby); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.6, tall: 2.7, face: [SITE.wide, SITE.tall] });
  return n;
}

// 동쪽 유리벽: 바깥의 굵은 돌기둥 사이마다 큰 유리가 있고 가운데 칸에 문이 있다
function front(n) {
  const bays = [[-13.6, -5.75], [-3.9, 3.9], [5.75, 13.6]], T = 2.7, g = 1.8, top = 9.8;
  n.wall([-W, 0.25], [W, 0.25], 0, HI, stone, bays.map(([a, b]) => [a + W, b + W, 0, top]));
  for (const [a, b] of bays) {
    side(n, a, 0, 0.25, 0, top, 1, trim); side(n, b, 0, 0.25, 0, top, -1, trim); n.sheet([a, 0.25, top], [b, 0.25, top], [b, 0, top], [a, 0, top], trim); n.flat(box4(a, 0, b, 0.25), 0, band);
    n.pane([a, 0.02], [b, 0.02], 0.05, top, { glass: false, panes: 4, open: 0.86, sky: 0.65 }); n.clear([a, 0.06], [b, 0.06], a < -5 || a > 5 ? 0 : T + 0.2, top, "#A6B9BA");
    for (let i = 0; i <= 4; i++) { const x = a + 0.03 + ((b - a - 0.06) * i) / 4; n.box(x - 0.035, 0.03, a === -3.9 && i % 4 ? T + 0.1 : 0, x + 0.035, 0.13, top, frame, { faces: "NSEW" }); }
    for (const h of [T + 0.1, 5.4, 5.9]) n.box(a, 0.03, h - 0.05, b, 0.14, h + 0.05, frame, { faces: "NSTB" });
    if (a !== -3.9) n.bar([a, 0.08], [b, 0.08], 0, 1.2);
  }
  // 가운데 칸의 미닫이 유리문
  const leaf = (x0, x1, y) => { for (const [a, b, c, d] of [[x0, 0, x0 + 0.05, T], [x1 - 0.05, 0, x1, T], [x0, 0, x1, 0.1], [x0, T - 0.07, x1, T]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], 0.1, T - 0.07, "#A9BBB8"); };
  for (const e of [-1, 1]) { leaf(Math.min(e * 3.87, e * g), Math.max(e * 3.87, e * g), 0.1); n.bar([e * 3.9, 0.1], [e * g, 0.1], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.16], [0, 0.16]], gate: true }, () => leaf(-g, 0, 0.17)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.16], [g, 0.16]], gate: true }, () => leaf(0, g, 0.17));
  n.box(-2.4, 0.5, 0, 2.4, 2.9, 0.012, skin("#5A564E", "rug"), { faces: "T" });
  for (const x of [-4.82, 4.82]) n.box(x - 0.93, 0.25, 0, x + 0.93, 0.62, HI, stone, { faces: "NEW", step: 2.6, stop: true });
}

// 로비의 바닥과 천장, 옆벽
function hall(n) {
  n.flat(box4(-W, 0.25, W, Y1 + 0.4), 0, floor, { holes: [box4(-W + 1.1, 1.4, -W + 1.5, 12.6), box4(W - 1.5, 1.4, W - 1.1, 12.6)] });
  for (const x of [-W + 1.3, W - 1.3]) n.flat(box4(x - 0.2, 1.4, x + 0.2, 12.6), 0, band);
  for (let y = 3.4; y < 12; y += 0.36) n.box(-0.15, y, 0, 0.15, y + 0.3, 0.008, skin("#D7B24A", "ribs"), { faces: "T" }); // 노란 점자 길
  const wells = []; for (const x of [-9.2, 0, 9.2]) for (const y of [3.4, 7.4, 11.2]) wells.push([x, y]);
  const cut = ([x, y], w = 3.4, d = 1.3) => box4(x - w, y - d, x + w, y + d);
  n.flat(box4(-W, 0.25, W, Y1), HI, white, { down: true, holes: wells.map((p) => cut(p)), step: 3 });
  for (const p of wells) { const r = cut(p); r.forEach((a, i) => { const b = r[(i + 1) % 4]; n.sheet([...b, HI], [...a, HI], [...a, HI + 0.4], [...b, HI + 0.4], wood); }); n.flat(r, HI + 0.4, white, { down: true, step: 4 }); n.lamp(p[0], p[1], HI + 0.34, { wide: 5.4, deep: 0.5, power: 6.5, warm: 0.55 }); }
}

function walls(n) {
  n.wall([W, 0.25], [W, Y1], 0, HI, stone); n.wall([-W, Y1], [-W, 0.25], 0, HI, stone);
  n.wall([W, Y1], [-W, Y1], 0, HI, stone, [[W - OPEN, W + OPEN, 0, 9.6]]);
  for (const e of [-1, 1]) { side(n, e * OPEN, Y1, Y1 + 0.4, 0, F2, -e, trim); n.bar([e * OPEN, Y1], [e * OPEN, Y1 + 0.4], 0, F2); n.box(e * W - 0.03, 0.25, 0, e * W + 0.03, Y1, 0.18, trim, { faces: e > 0 ? "WT" : "ET" }); }
  // 왼벽: 커다란 화면. 오른벽: 한글 낱자를 새긴 돌판
  n.put(-W, 7.4, 0, -90, () => { n.box(-4.3, 0, 1.5, 4.3, 0.12, 5.1, black, { faces: "NEWTB" }); n.sheet([4.15, 0.125, 1.65], [-4.15, 0.125, 1.65], [-4.15, 0.125, 4.95], [4.15, 0.125, 4.95], skin("#2D4F78", "screen", { gloss: 0.6, emit: 0.55 })); n.sign(0, 0.135, 3.9, 6.4, 0.9, "국립중앙도서관", { ink: "#F5F1E6", glow: 1, weight: 700 }); n.sign(0, 0.135, 2.95, 6.2, 0.5, "모든 책이 모이는 곳", { ink: "#CFE0EE", glow: 1 }); n.sign(0, 0.135, 2.25, 5.4, 0.36, "본관 1층 로비 · 열람실은 안쪽", { ink: "#9FBAD0", glow: 1 }); });
  n.put(W, 7.4, 0, 90, () => {
    n.box(-4.2, 0, 1.3, 4.2, 0.14, 6.7, skin("#B9A486", "stone", { gloss: 0.25 }), { faces: "NEWTB", step: 1.8 });
    [..."ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"].forEach((c, i) => n.sign(3.3 - (i % 7) * 1.1, 0.15, 5.2 - Math.floor(i / 7) * 1.7, 1, 1, c, { ink: "#5B4630", weight: 700 }));
    n.sign(0, 0.15, 2.1, 6, 0.42, "우리 말과 글을 모으다", { ink: "#5B4630" });
  });
  for (const [x, y, t, s] of [[-12.9, 1.3, 90, 0.2], [12.9, 1.3, -90, 0.7], [-12.9, 13.2, 90, 0.6], [12.9, 13.2, -90, 0.4]]) n.put(x, y, 0, t, () => D.plant(n, 2.1, s));
  for (const e of [-1, 1]) for (const y of [4.6, 10.2]) n.put(e * 11.3, y, 0, 0, () => bench(n)); // 앉는 자리
  // 안내판 하나와 책 진열대
  n.put(4.6, 9.4, 0, 180, () => { n.box(-0.05, -0.05, 0, 0.05, 0.05, 1.9, inox, { faces: "NSEW" }); n.box(-0.6, 0.05, 0.9, 0.6, 0.09, 1.95, skin("#22364F")); n.sign(0, 0.1, 1.75, 1.06, 0.2, "층별 안내", { ink: "#FFFFFF", weight: 700 }); ["5층 고문헌실", "3·4층 자료실", "2층 문학실", "1층 열린마당"].forEach((t, i) => n.sign(0, 0.1, 1.53 - i * 0.16, 1.06, 0.13, t, { ink: "#D5E0EA" })); n.stop(box4(-0.6, -0.1, 0.6, 0.1), 1.9); });
}
function bench(n) { n.soft(-0.38, -1.3, 0.3, 0.38, 1.3, 0.46, 0.04, skin("#7B6C58", "cloth"), { n: 1, under: true, stop: true }); n.box(-0.28, -1.1, 0, 0.28, 1.1, 0.3, frame, { faces: "NSEW" }); }

// 2층 발코니: 모서리를 접은 돌 띠와 금빛 난간, 그 뒤의 어둑한 2층 홀
function balcony(n) {
  const P = [[OPEN, Y1 + 0.2], [6.6, 13.2], [-6.6, 13.2], [-OPEN, Y1 + 0.2]], back = 19.4, top = 9.6;
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[i + 1], long = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(long / 1.65)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    n.wall(a, b, LOW, 5.35, stone, [], { stop: false }); n.clear(a, b, 5.42, 6.22, "#8FA39A");
    n.rod([...a, 6.3], [...b, 6.3], 0.045, brass, { n: 8 }); n.rod([...a, 5.42], [...b, 5.42], 0.03, brass, { n: 6 });
    for (let j = 0; j <= k; j++) { const [x, y] = at(j / k); n.rod([x, y, 5.35], [x, y, 6.3], 0.03, brass, { n: 6, cap: false }); }
  }
  n.flat([[-OPEN, Y1 + 0.2], [-6.6, 13.2], [6.6, 13.2], [OPEN, Y1 + 0.2], [OPEN, Y1 + 0.42], [-OPEN, Y1 + 0.42]], LOW, white, { down: true, step: 3 });
  n.flat([[-OPEN, Y1 + 0.2], [-6.6, 13.2], [6.6, 13.2], [OPEN, Y1 + 0.2], [OPEN, back], [-OPEN, back]], F2, carpet, { step: 3 });
  for (const e of [-1, 1]) e > 0 ? n.wall([OPEN, Y1], [OPEN, back], F2, top, deep, [], { stop: false }) : n.wall([-OPEN, back], [-OPEN, Y1], F2, top, deep, [], { stop: false });
  n.wall([OPEN, back], [-OPEN, back], F2, top, stone, [], { stop: false }); n.flat(box4(-OPEN, Y1, OPEN, back), top, skin("#C9B79A"), { down: true, step: 3 });
  for (const x of [-4.8, 0, 4.8]) { n.lamp(x, 16.4, top - 0.02, { wide: 0.7, deep: 0.7, power: 4.5, warm: 0.85 }); n.put(x, back - 0.01, F2, 180, () => { n.box(-0.95, 0, 0, 0.95, 0.06, 2.3, deep, { faces: "NEWT" }); n.box(-0.02, 0.06, 0, 0.02, 0.07, 2.3, groove, { faces: "N" }); for (const e of [-1, 1]) n.rod([e * 0.12, 0.12, 0.9], [e * 0.12, 0.12, 1.4], 0.02, brass, { n: 5 }); }); }
  clock(n, 0, 13.18, 4.92);
}
function clock(n, x, y, h) { // 돌 띠에 건 둥근 시계
  n.put(x, y, h, 180, () => { const dial = (r, z, s, m = 24) => { const o = n.dot([0, z, 0], [0, 1, 0], 0, 0, s), e = Array.from({ length: m + 1 }, (_, i) => n.dot([Math.cos((i / m) * 6.2832) * r, z, Math.sin((i / m) * 6.2832) * r], [0, 1, 0], 0, 0, s)); for (let i = 0; i < m; i++) n.heap.face(o, e[i + 1], e[i]); }; dial(0.32, 0.03, black); dial(0.27, 0.036, skin("#F7F5EE", "plain", { emit: 0.15 })); for (const [a, l] of [[60, 0.16], [-55, 0.22]]) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); n.rod([0, 0.045, 0], [s * l, 0.045, c * l], 0.012, black, { n: 4 }); } });
}

// 발코니 밑의 낮은 홀: 네모 등, 엘리베이터, 검색대
function low(n) {
  const y0 = Y1 + 0.4;
  n.wall([-W, y0], [W, y0], 0, LOW, stone, [[W - OPEN, W + OPEN, 0, LOW]]); n.wall([W, y0], [W, Y2], 0, LOW, stone); n.wall([-W, Y2], [-W, y0], 0, LOW, stone);
  n.wall([W, Y2], [-W, Y2], 0, LOW, stone, [[W - 2.4, W + 2.4, 0, 2.95]]);
  n.flat(box4(-W, y0, W, Y2), 0, floor); n.flat(box4(-W, y0, W, Y2), LOW, white, { down: true, step: 2.4 });
  for (const x of [-10.8, -5.4, 5.4, 10.8]) for (const y of [17.4, 21.8]) n.lamp(x, y, LOW - 0.02, { wide: 1.1, deep: 1.1, power: 3, warm: 0.35 });
  n.lamp(0, 20.6, LOW - 0.02, { wide: 2.2, deep: 1.1, power: 3.4, warm: 0.35 });
  for (const y of [17.6, 21]) n.put(-W, y, 0, -90, () => { n.box(-0.85, 0, 0, 0.85, 0.05, 2.45, inox, { faces: "NEWT" }); n.box(-0.62, 0.05, 0, 0.62, 0.056, 2.2, skin("#8D9294", "metal", { gloss: 0.7 }), { faces: "N" }); n.box(-0.006, 0.056, 0, 0.006, 0.058, 2.2, black, { faces: "N" }); n.sign(0, 0.06, 2.33, 0.4, 0.16, "1층", { ink: "#E8A13A", paper: "#17181A", glow: 1 }); });
  n.put(-W, 19.3, 0, -90, () => n.sign(0, 0.02, 2.75, 1.7, 0.24, "엘리베이터", { ink: "#5A4632", weight: 700 }));
  // 자료 검색대: 서서 쓰는 화면 셋
  n.put(W, 19.4, 0, 90, () => { n.box(-2.6, 0, 0, 2.6, 0.62, 1.02, wood, { faces: "NEWT", stop: true, step: 1.4 }); for (const x of [-1.7, 0, 1.7]) { n.box(x - 0.3, 0.2, 1.12, x + 0.3, 0.24, 1.5, black); n.sheet([x + 0.28, 0.245, 1.14], [x - 0.28, 0.245, 1.14], [x - 0.28, 0.245, 1.48], [x + 0.28, 0.245, 1.48], skin("#DCE8F0", "screen", { emit: 0.7 })); n.box(x - 0.03, 0.2, 1.02, x + 0.03, 0.23, 1.14, frame, { faces: "NSEW" }); n.box(x - 0.22, 0.36, 1.02, x + 0.22, 0.52, 1.035, skin("#D8D8D6"), { faces: "NT" }); } n.sign(0, 0.02, 2.2, 1.8, 0.28, "자료 검색", { ink: "#5A4632", weight: 700 }); });
  for (const [x, y, t] of [[-13.2, 23.4, 90], [13.2, 23.4, -90], [-13.2, 15.4, 90], [13.2, 15.4, -90]]) n.put(x, y, 0, t, () => D.plant(n, 1.7, Math.abs(y / 50)));
  for (const e of [-1, 1]) n.put(e * 8.2, Y2 - 0.005, 0, 180, () => { D.picture(n, 2.4, 1.5, 1.05, 0.3 + e * 0.2, "#7A5232"); });
  n.put(0, Y2 - 0.005, 0, 180, () => n.sign(0, 0.02, 3.25, 2.4, 0.36, "열 람 실", { ink: "#5A4632", weight: 700 }));
}

// 나무 원통을 얹은 둥근 안내대와 양쪽 개찰구
function desk(n) {
  const y = 14.4, R = 2.3, drum = (r, low, high, k) => { n.lathe(0, y, [[r, low], [r, high]], wood, { n: 32 }); for (let i = 1; i < k; i++) { const h = low + ((high - low) * i) / k; n.lathe(0, y, [[r + 0.006, h - 0.008], [r + 0.006, h + 0.008]], groove, { n: 32 }); } };
  drum(R, 0.08, 1.02, 6); n.lathe(0, y, [[R - 0.08, 0], [R - 0.08, 0.08]], frame, { n: 32 }); n.lathe(0, y, [[R - 0.5, 1.02], [R + 0.09, 1.02], [R + 0.09, 1.08], [R - 0.45, 1.08], [R - 0.45, 0.8], [0, 0.8]], deep, { n: 32 });
  drum(R, 2.95, 4.2, 6); n.lathe(0, y, [[R - 0.12, 2.7], [R - 0.12, 2.95], [R, 2.95]], black, { n: 32 }); n.lathe(0, y, [[R, 4.2], [0, 4.2]], deep, { n: 32 });
  n.flat(Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * 6.2832) * (R - 0.12), y + Math.sin((i / 24) * 6.2832) * (R - 0.12)]), 2.7, white, { down: true, step: 3 });
  n.lamp(0, y - 1, 2.68, { wide: 1.2, deep: 0.5, power: 1.4, warm: 0.6 }); n.lamp(0, y + 1, 2.68, { wide: 1.2, deep: 0.5, power: 1.4, warm: 0.6 });
  n.put(0, y - R + 0.1, 0, 180, () => n.sign(0, 0.05, 2.825, 1.9, 0.2, "안내 · 이용증 발급", { ink: "#F0962E", glow: 1 }));
  for (const [x, z, t] of [[-0.9, -1.35, 150], [0.9, -1.35, 210], [0, 1.5, 0]]) n.put(x, y + z, 0, t, () => { n.box(-0.26, -0.02, 1.1, 0.26, 0.02, 1.42, black); n.box(-0.03, -0.02, 0.8, 0.03, 0.02, 1.1, frame, { faces: "NSEW" }); });
  n.stop(Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * 6.2832) * (R + 0.08), y + Math.sin((i / 16) * 6.2832) * (R + 0.08)]), 1.08); n.hide(-1.6, y - 1.6, 0, 1.6, y + 1.6, 1);
  // 개찰구: 통로마다 유리 날개가 열려 있다
  for (const e of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const x = e * (3.35 + i * 1.22); n.put(x, 15.3, 0, 0, () => { n.box(-0.12, -0.75, 0, 0.12, 0.75, 0.96, inox, { faces: "NSEW", stop: true }); n.box(-0.13, -0.77, 0.96, 0.13, 0.77, 1, black, { faces: "NSEWT" }); n.box(-0.05, -0.752, 0.6, 0.05, -0.75, 0.75, skin("#3FD07A", "plain", { emit: 0.8 }), { faces: "S" }); if (i < 3) n.clear([e * 0.13, -0.3], [e * 0.16, 0.3], 0.3, 1.15, "#9FC2C4"); }); }
    n.box(Math.min(e * 7.13, e * OPEN), 15.27, 0.1, Math.max(e * 7.13, e * OPEN), 15.33, 0.95, inox, { faces: "NS" }); n.bar([e * 7.1, 15.3], [e * OPEN, 15.3], 0, 1); n.bar([e * R, 15.3], [e * 3.25, 15.3], 0, 1); n.clear([e * 2.2, 15.3], [e * 3.25, 15.3], 0.1, 0.95, "#9FC2C4");
  }
}

// ── 열람실 ─────────────────────────────────────────────────

const KIND = ["000 총류", "100 철학", "200 종교", "300 사회과학", "400 자연과학", "500 기술과학", "600 예술", "700 언어", "800 문학", "900 역사"];

function reading(n) {
  const y0 = R0, mid = (R0 + R1) / 2;
  // 문턱
  n.flat(box4(-2.4, Y2, 2.4, y0), 0, band); side(n, -2.4, Y2, y0, 0, 2.95, 1, deep); side(n, 2.4, Y2, y0, 0, 2.95, -1, deep); n.sheet([-2.4, y0, 2.95], [2.4, y0, 2.95], [2.4, Y2, 2.95], [-2.4, Y2, 2.95], deep);
  for (const x of [-2.4, 2.4]) n.bar([x, Y2], [x, y0], 0, 2.95);
  n.flat(box4(-RW, y0, RW, R1), 0, carpet, { holes: [box4(-1.05, y0, 1.05, R1 - 1.2)] }); n.flat(box4(-1.05, y0, 1.05, R1 - 1.2), 0, floor);
  // 가운데 높은 칸과 양옆의 낮은 칸
  n.wall([-RW, y0], [RW, y0], 0, HN, stone, [[RW - 2.4, RW + 2.4, 0, 2.95]]); n.wall([RW, y0], [RW, R1], 0, HS, white); n.wall([-RW, R1], [-RW, y0], 0, HS, white);
  const glass = [[-6.8, -2.5], [-2.1, 2.1], [2.5, 6.8]]; n.wall([RW, R1], [-RW, R1], 0, HN, stone, glass.map(([a, b]) => [RW + a, RW + b, 0.9, 7.6]));
  for (const [a, b] of glass) { side(n, a, R1, R1 + 0.3, 0.9, 7.6, 1, trim); side(n, b, R1, R1 + 0.3, 0.9, 7.6, -1, trim); n.flat(box4(a, R1, b, R1 + 0.3), 0.9, trim); n.pane([b, R1 + 0.3], [a, R1 + 0.3], 0.9, 7.6, { panes: 3, bars: 0.5 }); for (const x of [a + (b - a) / 3, b - (b - a) / 3]) n.box(x - 0.03, R1 + 0.2, 0.9, x + 0.03, R1 + 0.28, 7.6, frame, { faces: "SEW" }); n.box(a, R1 + 0.2, 4.2, b, R1 + 0.28, 4.28, frame, { faces: "STB" }); }
  for (const e of [-1, 1]) {
    const x = e * NAVE, far = e * (NAVE + 2.3); n.flat(e > 0 ? box4(x, y0, RW, R1) : box4(-RW, y0, x, R1), HS, white, { down: true, step: 2.6 });
    n.wall([x, e > 0 ? y0 : R1], [x, e > 0 ? R1 : y0], HS, HS + 0.5, wood, [], { stop: false });
    // 위층 책 복도: 벽 가득한 책과 금빛 난간
    n.flat(e > 0 ? box4(x, y0, far, R1) : box4(far, y0, x, R1), HS + 0.5, carpet, { step: 5 });
    n.put(far, mid, HS + 0.5, e * 90, () => { const L = R1 - y0, b = 12; for (let t = 0; t < 7; t++) { n.box(-L / 2, 0, t * 0.46, L / 2, 0.3, t * 0.46 + 0.035, maple, { faces: "NB", step: 5.2 }); for (let i = 0; i < b; i++) n.sheet([-L / 2 + ((i + 0.97) * L) / b, 0.2, t * 0.46 + 0.035], [-L / 2 + ((i + 0.03) * L) / b, 0.2, t * 0.46 + 0.035], [-L / 2 + ((i + 0.03) * L) / b, 0.2, t * 0.46 + 0.33 + ((i * 7 + t * 3) % 5) * 0.015], [-L / 2 + ((i + 0.97) * L) / b, 0.2, t * 0.46 + 0.33 + ((i * 7 + t * 3) % 5) * 0.015], skin("#B9A892", "books", { seed: ((i * 5 + t * 7) % 17) / 17 })); } n.wall([-L / 2, 0], [L / 2, 0], 0, HN - HS - 0.5, deep, [], { stop: false, step: 5.2 }); });
    n.clear([e * (NAVE - 0.02), y0], [e * (NAVE - 0.02), R1], HS + 0.55, HS + 1.35, "#8FA39A"); n.rod([e * (NAVE - 0.02), y0, HS + 1.42], [e * (NAVE - 0.02), R1, HS + 1.42], 0.045, brass, { n: 7 });
    for (const y of [30.05, 35.3, 40.55, 45.8, 51.05]) { n.box(x - 0.36, y - 0.36, 0, x + 0.36, y + 0.36, HN, stone, { faces: "NSEW", step: 2.8, stop: true }); n.box(x - 0.4, y - 0.4, 0, x + 0.4, y + 0.4, 0.16, trim, { faces: "NSEWT" }); }
    // 옆 칸의 서가들과 벽서가
    for (let i = 0; i < 12; i++) n.put(e * 14.4, 28.2 + i * 2.25, 0, 0, () => stack(n, 9, i + (e > 0 ? 0 : 12), e));
    n.put(e * RW, mid, 0, e * 90, () => tall(n, R1 - y0 - 1.2, 3.7, e)); n.put(e * 14.6, y0, 0, 0, () => tall(n, 11, 3.7, e + 3));
    for (let i = 0; i < 5; i++) n.lamp(e * 14.4, 29.4 + i * 5.4, HS - 0.02, { wide: 8.6, deep: 0.22, power: 8.5, warm: 0.45 });
  }
  // 가운데 천장: 깊은 나무 우물에 넓은 빛판
  const wells = []; for (const x of [-3.9, 3.9]) for (let i = 0; i < 5; i++) wells.push([x, R0 + 3.3 + i * 6.2]);
  const cut = ([x, y]) => box4(x - 3, y - 2.3, x + 3, y + 2.3);
  n.flat(box4(-NAVE - 2.3, y0, NAVE + 2.3, R1), HN, white, { down: true, holes: wells.map(cut), step: 3 });
  for (const w of wells) { const r = cut(w); r.forEach((a, i) => { const b = r[(i + 1) % 4]; n.sheet([...b, HN], [...a, HN], [...a, HN + 0.5], [...b, HN + 0.5], maple); }); n.flat(r, HN + 0.5, cove, { down: true, step: 5 }); n.lamp(w[0], w[1], HN + 0.44, { wide: 5, deep: 3.8, power: 17, warm: 0.5, show: false }); }
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) n.put(e * 4.25, 30.4 + i * 3.35, 0, 0, () => table(n, 5.6, i * 2 + (e > 0)));
  n.put(0, y0, 0, 0, () => { n.sign(0, 0.02, 5.3, 6.4, 0.7, "조용히 함께 읽는 자리", { ink: "#5A4632", weight: 700 }); n.box(-3.4, 0, 4.72, 3.4, 0.03, 4.75, brass, { faces: "NTB" }); });
  n.put(-5.6, 26.6, 0, 0, () => { D.reception(n, { wide: 3.6, deep: 0.75, hex: "#A8794C", top: "#D9CCB4" }); }); n.put(-5.6, y0, 0, 0, () => n.sign(0, 0.02, 2.6, 2, 0.28, "대출 · 반납", { ink: "#5A4632", weight: 700 }));
}

// 두 쪽 책꽂이. 옆 판에 분류 이름이 붙는다
function stack(n, long, no, e, tall_ = 2.25, tiers = 6) {
  const L = long / 2, up = (tall_ - 0.12) / tiers, bays = 4;
  for (const t of [0, 180]) n.put(0, 0, 0, t, () => {
    for (let i = 0; i < tiers; i++) { const h = 0.1 + i * up; n.box(-L, 0.02, h - 0.025, L, 0.27, h, maple, { faces: "NT" }); for (let k = 0; k < bays; k++) { const a = -L + ((k + 0.02) * long) / bays, b = -L + ((k + 0.9 + ((k * 3 + i + no) % 3) * 0.04) * long) / bays, z = h + up * (0.68 + ((i * 5 + k * 3 + no) % 4) * 0.05); n.sheet([b, 0.21, h], [a, 0.21, h], [a, 0.21, z], [b, 0.21, z], skin("#B9A892", "books", { seed: ((no * 11 + i * 7 + k * 3) % 29) / 29 })); } }
    n.sheet([L, 0.03, 0.1], [-L, 0.03, 0.1], [-L, 0.03, tall_], [L, 0.03, tall_], deep); for (let k = 1; k < bays; k++) { const x = -L + (k * long) / bays; n.box(x - 0.015, 0.02, 0.08, x + 0.015, 0.26, tall_ - 0.04, maple, { faces: "NEW" }); }
  });
  n.box(-L, -0.28, tall_ - 0.04, L, 0.28, tall_, maple, { faces: "NSTB" }); for (const s of [-1, 1]) n.box(s * L - 0.025, -0.3, 0, s * L + 0.025, 0.3, tall_ + 0.02, maple, { faces: "NSEWT" });
  n.put(-e * (L + 0.03), 0, 0, e * 90, () => n.sign(0, 0.005, 1.72, 0.52, 0.17, KIND[no % 10], { ink: "#F6F2E8", paper: "#2E4A3E" }));
  n.stop(box4(-L, -0.3, L, 0.3), tall_); n.hide(-L, -0.26, 0, L, 0.26, tall_);
}

// 벽을 가득 채운 높은 서가와 사다리
function tall(n, long, high, seed) {
  const L = long / 2, tiers = 9, up = (high - 0.1) / tiers, bays = Math.max(3, Math.round(long / 2.6));
  n.sheet([L, 0.03, 0], [-L, 0.03, 0], [-L, 0.03, high], [L, 0.03, high], deep);
  for (let i = 0; i < tiers; i++) { const h = 0.1 + i * up; n.box(-L, 0, h - 0.03, L, 0.34, h, maple, { faces: "NTB", step: 6 }); for (let k = 0; k < bays; k++) { const a = -L + ((k + 0.02) * long) / bays, b = -L + ((k + 0.94) * long) / bays, z = h + up * (0.7 + ((i * 3 + k * 5) % 4) * 0.05); n.sheet([b, 0.24, h], [a, 0.24, h], [a, 0.24, z], [b, 0.24, z], skin("#B9A892", "books", { seed: ((k * 7 + i * 3 + Math.abs(seed) * 5) % 23) / 23 })); } }
  for (let k = 0; k <= bays; k++) { const x = -L + (k * long) / bays; n.box(x - 0.025, 0, 0, x + 0.025, 0.36, high, maple, { faces: "NEW" }); } n.box(-L - 0.04, 0, high, L + 0.04, 0.4, high + 0.1, maple, { faces: "NEWTB", step: 6 });
  n.put(L * 0.3, 0.42, 0, 0, () => { for (const s of [-0.22, 0.22]) n.rod([s, 0.55, 0], [s, 0, high - 0.3], 0.02, deep, { n: 5 }); for (let i = 1; i < 11; i++) { const t = i / 11; n.rod([-0.22, 0.55 * (1 - t), (high - 0.3) * t], [0.22, 0.55 * (1 - t), (high - 0.3) * t], 0.014, deep, { n: 4, cap: false }); } });
  n.stop(box4(-L, 0, L, 0.38), high); n.hide(-L, 0, 0, L, 0.3, high);
}

// 긴 책상: 가운데에 금빛 대를 세운 긴 갓등, 양쪽에 의자 넷씩
function table(n, long, seed) {
  const L = long / 2, D2 = 0.72;
  n.box(-L, -D2, 0.7, L, D2, 0.75, maple, { faces: "NSEWTB", step: 1.4 }); for (const x of [-L + 0.35, L - 0.35]) n.box(x - 0.04, -D2 + 0.12, 0, x + 0.04, D2 - 0.12, 0.7, deep, { faces: "NSEW" }); n.box(-L + 0.35, -0.02, 0.3, L - 0.35, 0.02, 0.62, deep, { faces: "NS" });
  for (const x of [-L * 0.6, L * 0.6]) n.rod([x, 0, 0.75], [x, 0, 1.2], 0.018, brass, { n: 6, cap: false });
  const S = L * 0.78, green = skin("#2F5B48", "plain", { gloss: 0.6 }); for (const e of [-1, 1]) n.sheet(e > 0 ? [S, 0.13, 1.14] : [-S, -0.13, 1.14], e > 0 ? [-S, 0.13, 1.14] : [S, -0.13, 1.14], e > 0 ? [-S, 0, 1.24] : [S, 0, 1.24], e > 0 ? [S, 0, 1.24] : [-S, 0, 1.24], green); n.sheet([-S, 0.12, 1.145], [S, 0.12, 1.145], [S, -0.12, 1.145], [-S, -0.12, 1.145], skin("#FFE9C4", "plain", { emit: 1 }));
  n.lamp(0, 0, 1.13, { wide: S * 1.8, deep: 0.2, power: 0.85, warm: 0.8, show: false });
  const luck = (i) => Math.abs((Math.sin(i * 12.9898 + seed * 78.2) * 43758.5) % 1);
  for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const x = -L + ((i + 0.5) * long) / 4; n.put(x + (luck(i + e) - 0.5) * 0.12, e * (D2 + 0.12 + luck(i * 3 + e) * 0.16), 0, e > 0 ? 180 : 0, () => seat(n)); if (luck(i * 5 + e + 2) > 0.62) n.put(x, e * 0.42, 0.75, luck(i) * 30 - 15, () => { n.box(-0.2, -0.13, 0, 0.2, 0.13, 0.025, skin("#F1ECE0"), { faces: "NSEWT" }); n.box(-0.005, -0.13, 0.025, 0.005, 0.13, 0.028, skin("#B7AE9C"), { faces: "T" }); }); }
  n.stop(box4(-L, -D2, L, D2), 0.8); n.hide(-L, -D2, 0.7, L, D2, 0.75);
}
function seat(n) { // 등이 -y. 책상 쪽(+y)을 보고 앉는다
  n.box(-0.21, -0.4, 0.42, 0.21, 0, 0.46, wood, { faces: "NSEWT" }); n.box(-0.21, -0.43, 0.56, 0.21, -0.4, 0.86, wood, { faces: "NSEWT" });
  for (const x of [-0.18, 0.18]) { n.rod([x, -0.41, 0], [x, -0.41, 0.6], 0.018, deep, { n: 3, cap: false }); n.rod([x, -0.03, 0], [x, -0.03, 0.42], 0.018, deep, { n: 3, cap: false }); }
}
