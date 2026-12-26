// 서울성모병원 본관의 안: 서쪽 유리벽을 따라 세 층이 트인 로비, 그 안쪽의 접수·수납 창구와 대기 의자, 2층으로 오르는 에스컬레이터.
// 겉의 자리와 유리벽은 겉모습(tour-site-seocho.js의 stmary)에 맞추고, 안은 큰 병원 로비의 흔한 꼴로 지었다. 사람은 그리지 않는다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae3";
import * as D from "./tour-decor.js?v=20261227bangbae3";

// 문은 서쪽 유리벽 [a -55.55, b 0]. 남쪽 큰 문은 땅이 바닥보다 높아 쓰지 못했다. 바닥은 문 앞 땅과 같다
export const SITE = {
  name: "서울성모병원", short: "서울성모병원", at: [899.68, -521.27], n: [-0.9761, -0.2172], wide: 9, tall: 4.4,
  sure: "실제: 서쪽이 유리벽인 낮은 몸과 그 크기(겉모습). 어림: 로비 안의 모든 것(높이, 창구와 의자, 에스컬레이터, 층의 수, 색, 문의 자리, 성모상). 안을 찍은 사진과 도면을 찾지 못했다",
};

const X0 = -28, X1 = 15, Y1 = 15, BACK = 33, HI = 13.4, LOW = 4.1, F2 = 5, F3 = 9.6, SLAB = 0.5; // 로비의 좌우, 트인 곳의 안쪽 끝, 창구 뒤 벽, 천장들과 위층 바닥
const [LX0, LX1, LY] = [-17.6, -13.4, 11.1]; // 에스컬레이터가 닿는 2층의 내민 바닥

const white = skin("#F2F0EA"), panel = skin("#E8E4DB", "stone", { gloss: 0.3 }), floor = skin("#DAD5CB", "marble", { gloss: 0.8, size: 1.2 }), wood = skin("#C19A6B", "grain", { gloss: 0.3 }), slats = skin("#B98E5E", "ribs", { gloss: 0.2 }), frame = skin("#8E9698", "metal", { gloss: 0.5 }), steel = skin("#C9CDCE", "metal", { gloss: 0.6 }), dark = skin("#3A4044", "plain", { gloss: 0.4 }), glow = skin("#FFF6E8", "plain", { emit: 0.95 });
const blue = skin("#2D6A9A", "plain", { gloss: 0.3 }), teal = skin("#4F8F93", "cloth"), mint = skin("#A9CBBE", "plain", { gloss: 0.2 }), screen = skin("#16324A", "plain", { emit: 0.35, gloss: 0.6 }), stone = skin("#F4F1EA", "stone", { gloss: 0.35 });

export function build(n) {
  n.step = 2.2;
  const hall = n.room("중앙 로비", box4(X0, 0, X1, Y1), { high: HI }); glass(n); atrium(n); escalators(n); furnish(n);
  const desk = n.room("접수 · 수납", box4(X0, Y1, X1, BACK), { high: LOW, dark: true }); counters(n);
  const upper = n.room("2층 복도", box4(X0, Y1, X1, 21.5), { floor: F2, high: F3 - SLAB - F2, dark: true }); gallery(n);
  n.link(hall, desk, 170); n.link(hall, upper, 170);
  n.in(hall); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.6, tall: 2.7, face: [SITE.wide, SITE.tall] });
  return n;
}

// 서쪽 유리벽과 문
function glass(n) {
  const G = SITE.wide / 2, T = 2.7, g = 1.8, H = SITE.tall;
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.09], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.09, h1 - 0.06, "#A9C0C0"); };
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * G), Math.max(e * g, e * G), 0.1, 0, T); n.bar([e * G, 0.1], [e * g, 0.1], 0, T); n.box(e * (G + 0.12) - 0.12, 0.02, 0, e * (G + 0.12) + 0.12, 0.3, H, frame, { faces: "NSEW" }); }
  n.box(-G, 0.02, T, G, 0.2, T + 0.14, frame, { faces: "NSTB" }); for (const [a, b] of [[-G, -g], [-g, g], [g, G]]) pane(a, b, 0.1, T + 0.14, H);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => pane(-g, 0, 0.17, 0, T)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => pane(0, g, 0.17, 0, T));
  n.pane([-G, 0.02], [G, 0.02], 0.05, H, { glass: false, panes: 4, open: 0.88, sky: 0.42 }); n.pane([-G - 0.24, 0.1], [G + 0.24, 0.1], H + 0.1, HI, { panes: 4, open: 0.9, sky: 0.42 }); n.box(-G - 0.24, 0.02, H, G + 0.24, 0.24, H + 0.14, frame, { faces: "NTB" }); n.bar([-G - 0.24, 0.1], [G + 0.24, 0.1], T, HI);
  for (const [a, b, k] of [[X0, -G - 0.24, 10], [G + 0.24, X1, 4]]) { n.pane([a, 0.1], [b, 0.1], 0.12, HI, { panes: k, open: 0.9, sky: 0.42 }); n.bar([a, 0.1], [b, 0.1], 0, HI); n.box(a, 0.04, 0, b, 0.26, 0.12, frame, { faces: "NT" }); for (let i = 0; i <= k; i++) { const x = a + ((b - a) * i) / k; n.box(x - 0.06, 0.02, 0, x + 0.06, 0.3, HI, frame, { faces: "NEW" }); } }
  for (const x of [-2.37, 2.37]) n.box(x - 0.06, 0.02, H, x + 0.06, 0.3, HI, frame, { faces: "NEW" }); for (const h of [H, 8.9]) for (const [a, b] of h === H ? [[X0, -G], [G, X1]] : [[X0, X1]]) n.box(a, 0.04, h, b, 0.22, h + 0.12, frame, { faces: "NTB" });
  n.box(-2.4, 0.5, 0, 2.4, 3.2, 0.012, skin("#5C6164", "rug"), { faces: "T" });
}

// 트인 로비의 바닥, 벽, 천장
function atrium(n) {
  const lines = [["#2D6A9A", -0.55], ["#D98A3C", 0], ["#5B9A6A", 0.55]];
  n.flat(box4(X0, 0, X1, Y1), 0, floor); for (const [hex, x] of lines) n.box(x - 0.09, 3.6, 0.003, x + 0.09, Y1, 0.006, skin(hex), { faces: "T" }); // 창구로 이끄는 색 줄
  n.wall([X0, Y1], [X0, 0], 0, HI, panel, [], { step: 2.8 }); n.wall([X1, 0], [X1, Y1], 0, HI, panel, [], { step: 2.8 });
  // 높은 양끝 벽: 나무 살 띠와 물결처럼 높이가 다른 색판
  for (const e of [-1, 1]) n.put(e > 0 ? X1 : X0, 7.5, 0, e * 90, () => { for (let i = 0; i < 15; i++) { const x = -6.6 + i * 0.93, a = 5.2 + Math.sin(i * 0.55 + e) * 0.7, b = 10.6 + Math.sin(i * 0.42) * 1.1; n.box(x, 0, a, x + 0.72, 0.07, b, i % 4 === 2 ? mint : slats, { faces: "NEWTB", step: 3 }); } });
  n.put(X1, 7.5, 0, 90, () => n.sign(0, 0.03, 4.35, 5.2, 0.62, "서울성모병원", { ink: "#1F5E93", weight: 700 }));
  // 나무 살 천장과 하늘빛 우물
  const wells = [-22.4, -11.4, 0, 9.6].map((x) => box4(x - 3.6, 3.2, x + 3.6, 10.6)); n.flat(box4(X0, 0, X1, Y1), HI, wood, { down: true, holes: wells, step: 3 });
  for (const w of wells) { w.forEach((a, i) => { const b = w[(i + 1) % 4]; n.sheet([...b, HI], [...a, HI], [...a, HI + 0.9], [...b, HI + 0.9], white); }); n.flat(w, HI + 0.9, skin("#EEF4F6", "plain", { emit: 0.6 }), { down: true, step: 8 }); const [x0, y0] = w[0], [x1, y1] = w[2]; for (let i = 1; i < 6; i++) { const x = x0 + ((x1 - x0) * i) / 6; n.box(x - 0.05, y0, HI + 0.1, x + 0.05, y1, HI + 0.5, wood, { faces: "EWB" }); } n.lamp((x0 + x1) / 2, (y0 + y1) / 2, HI + 0.06, { wide: 6, deep: 6, power: 13, warm: 0.4, show: false }); }
  // 가는 기둥이 세 층을 꿰뚫는다
  for (const x of [-25, -19, -10.6, 5.6, 12.6]) { n.lathe(x, Y1 + 0.75, [[0.5, 0], [0.5, 0.16], [0.42, 0.18], [0.42, LOW]], white, { n: 16 }); n.lathe(x, Y1 + 0.75, [[0.42, F2], [0.42, F3 - SLAB]], white, { n: 16 }); n.stop(box4(x - 0.42, Y1 + 0.33, x + 0.42, Y1 + 1.17), LOW); n.stop(box4(x - 0.42, Y1 + 0.33, x + 0.42, Y1 + 1.17), F3 - SLAB, F2); }
  // 위층의 바닥 끝과 난간: 2층은 에스컬레이터 자리가 트였다
  for (const [f, low, cuts] of [[F2, LOW, [[X0, LX0], [LX1, X1]]], [F3, F3 - SLAB, [[X0, X1]]]]) {
    n.sheet([X0, Y1, low], [X1, Y1, low], [X1, Y1, f + 0.12], [X0, Y1, f + 0.12], white, { step: 3 }); n.box(X0, Y1 - 0.05, f - 0.36, X1, Y1, f - 0.2, slats, { faces: "STB" });
    for (const [a, b] of cuts) { n.clear([a, Y1 + 0.08], [b, Y1 + 0.08], f + 0.12, f + 1.08, "#A9C0C0"); n.rod([a, Y1 + 0.08, f + 1.12], [b, Y1 + 0.08, f + 1.12], 0.035, steel, { n: 6 }); n.bar([a, Y1 + 0.08], [b, Y1 + 0.08], f - 0.5, f + 1.15); }
  }
  // 3층은 보이기만 한다
  n.flat(box4(X0, Y1, X1, 19.5), F3, floor, { step: 4 }); n.wall([X1, 19.5], [X0, 19.5], F3, HI, panel, [], { stop: false, step: 3 }); n.flat(box4(X0, Y1, X1, 19.5), HI, white, { down: true, step: 3 }); for (const e of [X0, X1]) e > 0 ? n.wall([e, Y1], [e, 19.5], F3, HI, panel, [], { stop: false }) : n.wall([e, 19.5], [e, Y1], F3, HI, panel, [], { stop: false });
  for (const x of [-22, -11, 0, 10]) { n.lamp(x, 17.2, HI - 0.02, { wide: 5, deep: 0.3, power: 7, warm: 0.5 }); n.put(x, 19.5, F3, 180, () => { n.box(-0.95, 0, 0, 0.95, 0.05, 2.2, wood, { faces: "NEWT" }); n.box(-0.01, 0.05, 0, 0.01, 0.055, 2.2, dark, { faces: "N" }); }); }
}

// 2층으로 오르내리는 에스컬레이터 두 대와 그 끝의 내민 바닥
function escalators(n) {
  const long = F2 * 1.75 + 2.4; for (const y of [12, 13.55]) n.put(LX1 + long, y, 0, 90, () => D.escalator(n, { wide: 1, rise: F2 }));
  n.box(LX0, LY, F2 - SLAB, LX1, Y1, F2, white, { faces: "SEWB", step: 2 }); n.flat(box4(LX0, LY, LX1, Y1), F2, floor); n.deck(box4(LX0, LY, LX1 + 0.1, Y1 + 0.4), F2); n.box(LX0, LY - 0.04, F2 - 0.36, LX1, LY, F2 - 0.2, slats, { faces: "STB" });
  const rail = (a, b) => { n.clear(a, b, F2 + 0.05, F2 + 1.08, "#A9C0C0"); n.rod([...a, F2 + 1.12], [...b, F2 + 1.12], 0.035, steel, { n: 6 }); n.bar(a, b, F2 - 0.5, F2 + 1.15); };
  rail([LX0 + 0.06, Y1], [LX0 + 0.06, LY + 0.06]); rail([LX0 + 0.06, LY + 0.06], [LX1, LY + 0.06]); rail([LX1, LY + 0.06], [LX1, 11.4]); rail([LX1, 14.2], [LX1, Y1]);
  n.lathe(LX0 + 0.7, LY + 0.7, [[0.3, 0], [0.24, 0.05], [0.24, F2 - SLAB]], white, { n: 12 }); n.stop(box4(LX0 + 0.45, LY + 0.45, LX0 + 0.95, LY + 0.95), F2 - SLAB);
  n.lamp((LX0 + LX1) / 2, 13, F2 - SLAB - 0.02, { wide: 2, deep: 0.3, power: 3, warm: 0.5 });
  n.box(LX1 + 1.2, 12.77, 0, LX1 + 1.24, 12.78, 0.01, white, { faces: "T" }); n.bar([LX1 + long, 12.6], [LX1 + long, 12.95], 0, 1);
}

// 이어 붙인 대기 의자. 앉으면 +y를 본다
function chairs(n, count, s = teal) {
  const w = 0.58, L = (count * w) / 2; n.box(-L + 0.1, -0.03, 0.34, L - 0.1, 0.03, 0.4, steel, { faces: "NSEWB" });
  for (const x of [-L + 0.35, L - 0.35]) { n.box(x - 0.03, -0.03, 0.03, x + 0.03, 0.03, 0.34, steel, { faces: "NSEW" }); n.box(x - 0.03, -0.3, 0, x + 0.03, 0.3, 0.035, steel, { faces: "NSEWT" }); }
  for (let i = 0; i < count; i++) { const x = -L + (i + 0.5) * w; n.box(x - 0.26, -0.22, 0.4, x + 0.26, 0.25, 0.46, s, { faces: "NSEWT" }); n.sheet([x + 0.26, -0.2, 0.5], [x - 0.26, -0.2, 0.5], [x - 0.26, -0.3, 0.9], [x + 0.26, -0.3, 0.9], s); n.sheet([x - 0.26, -0.24, 0.5], [x + 0.26, -0.24, 0.5], [x + 0.26, -0.34, 0.9], [x - 0.26, -0.34, 0.9], s); n.sheet([x + 0.26, -0.3, 0.9], [x - 0.26, -0.3, 0.9], [x - 0.26, -0.34, 0.9], [x + 0.26, -0.34, 0.9], s); }
  n.stop(box4(-L, -0.32, L, 0.26), 0.9); n.hide(-L, -0.3, 0.38, L, 0.25, 0.47);
}

// 유리벽 앞의 긴 화분: 키가 다른 나무 넷
function grove(n, seed) {
  n.box(-1.3, -0.36, 0, 1.3, 0.36, 0.46, stone, { faces: "NSEW", stop: true }); n.box(-1.22, -0.28, 0.4, 1.22, 0.28, 0.41, skin("#5A4B3C", "rug"), { faces: "T" }); for (const [a, b, c, d] of [[-1.3, -0.36, 1.3, -0.28], [-1.3, 0.28, 1.3, 0.36], [-1.3, -0.28, -1.22, 0.28], [1.22, -0.28, 1.3, 0.28]]) n.box(a, b, 0.4, c, d, 0.46, stone, { faces: "T" });
  [2.3, 1.7, 2.6, 1.9].forEach((t, i) => n.put(-0.95 + i * 0.63, -0.22, 0.06, 0, () => D.plant(n, t, Math.abs(Math.sin(seed * 3 + i)))));
}

// 안내대, 무인 수납기, 의자, 나무, 성모상, 승강기
function furnish(n) {
  n.put(7.4, 8.4, 0, 0, () => { // 둥근 안내대
    n.lathe(0, 0, [[2, 0], [2, 0.12]], dark, { n: 32 }); n.lathe(0, 0, [[2.1, 0.12], [2.1, 1.02]], slats, { n: 32 }); n.lathe(0, 0, [[2.2, 1.02], [2.2, 1.08], [1.5, 1.08], [1.5, 0.78], [1.3, 0.78]], stone, { n: 32 }); n.stop(Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.5236) * 2.15, Math.sin(i * 0.5236) * 2.15]), 1.08); n.hide(-1.5, -1.5, 0, 1.5, 1.5, 1);
    n.lathe(0, 0, [[2.1, 3.1], [2.1, 3.5]], blue, { n: 32 }); n.lathe(0, 0, [[1.9, 3.1], [2.1, 3.1]], glow, { n: 32 }); n.lathe(0, 0, [[2.1, 3.5], [0, 3.5]], white, { n: 32 }); for (const a of [45, 135, 225, 315]) n.rod([Math.cos((a * Math.PI) / 180) * 1.7, Math.sin((a * Math.PI) / 180) * 1.7, 1.08], [Math.cos((a * Math.PI) / 180) * 1.95, Math.sin((a * Math.PI) / 180) * 1.95, 3.12], 0.035, steel, { n: 6, cap: false });
    for (const a of [0, 90, 180, 270]) n.put(0, 0, 0, a, () => { n.sign(0, 2.13, 3.3, 1.1, 0.3, "안내", { ink: "#FFFFFF", weight: 700 }); if (a !== 90) n.box(-0.25, 1.42, 0.86, 0.25, 1.46, 1.2, dark, { faces: "NSEWT" }); });
  });
  // 무인 수납기 여섯
  for (let i = 0; i < 6; i++) n.put(X0 + 0.05, 3.2 + i * 1.25, 0, -90, () => { n.box(-0.36, 0, 0, 0.36, 0.42, 1.05, white, { faces: "NEWT" }); n.box(-0.36, 0, 1.05, 0.36, 0.24, 1.75, blue, { faces: "NEWT" }); n.sheet([0.3, 0.41, 1.07], [-0.3, 0.41, 1.07], [-0.3, 0.25, 1.62], [0.3, 0.25, 1.62], screen); n.stop(box4(-0.36, 0, 0.36, 0.42), 1.7); });
  n.put(X0, 6.3, 0, -90, () => { n.box(-3.9, 0, 2.2, 3.9, 0.08, 2.75, blue, { faces: "NEWTB" }); n.sign(0, 0.1, 2.47, 4.6, 0.36, "무인 접수 · 수납", { ink: "#FFFFFF", weight: 700 }); });
  // 로비의 의자는 유리벽을 등지고 놓인다
  for (const x of [-22.4, -17.2, -12, -7]) for (const y of [3, 5.2]) n.put(x, y, 0, 0, () => chairs(n, 6, y > 4 ? mint : teal));
  for (const x of [-24.8, -14.6, -6.2, 6.6, 12.6]) n.put(x, 1.15, 0, 0, () => grove(n, x));
  // 오른쪽 벽: 승강기 셋과 성모상
  for (let i = 0; i < 3; i++) n.put(X1, 4.2 + i * 2.5, 0, 90, () => { n.box(-0.75, 0, 0, 0.75, 0.05, 2.3, steel, { faces: "NEWT" }); n.box(-0.01, 0.05, 0, 0.01, 0.055, 2.2, dark, { faces: "N" }); n.box(-0.24, 0, 2.42, 0.24, 0.04, 2.62, screen, { faces: "NEWTB" }); n.box(1.02, 0, 1, 1.14, 0.03, 1.3, steel, { faces: "NEWTB" }); });
  n.put(X1, 6.7, 0, 90, () => n.sign(0, 0.03, 3.05, 2.6, 0.38, "승강기", { ink: "#2D5A7C", weight: 700 }));
  n.put(X1, 12, 0, 90, () => { // 벽을 판 자리 앞에 선 흰 조각: 베일과 긴 옷자락만 매만진 꼴
    n.box(-1, 0, 0.7, 1, 0.05, 3.9, wood, { faces: "NEWTB" }); n.box(-0.5, 0.05, 0, 0.5, 0.95, 0.95, stone, { faces: "NEWT", stop: true });
    n.lathe(0, 0.5, [[0.3, 0.95], [0.29, 1.05], [0.22, 1.6], [0.17, 2.05], [0.2, 2.3], [0.1, 2.45], [0.06, 2.52]], stone, { n: 14, squash: 0.8 }); n.lathe(0, 0.5, [[0, 2.46], [0.09, 2.52], [0.11, 2.64], [0, 2.78]], stone, { n: 12 }); n.lathe(0, 0.47, [[0.34, 1.2], [0.27, 2.2], [0.15, 2.5], [0.145, 2.68], [0, 2.84]], stone, { n: 12, from: 160, to: 380 });
    for (const e of [-1, 1]) n.rod([e * 0.19, 0.52, 2.24], [e * 0.2, 0.7, 1.98], 0.055, stone, { n: 7 }); for (const e of [-1, 1]) n.rod([e * 0.2, 0.7, 1.98], [e * 0.02, 0.76, 2.14], 0.045, stone, { n: 7, r2: 0.03 }); // 모은 두 손
    n.lamp(0, 1.1, 3.85, { wide: 0.3, deep: 0.3, power: 1.4, warm: 0.7 });
  });
  // 길잡이판
  n.put(-3.4, 8.6, 0, 0, () => { n.box(-0.55, -0.08, 0, 0.55, 0.08, 2.3, blue, { faces: "NSEWT", stop: true }); for (const a of [0, 180]) n.put(0, 0, 0, a, () => [["1층", "접수 · 수납"], ["2층", "외래 진료"], ["3층", "검사실"]].forEach(([p, q], i) => { n.sign(-0.32, 0.09, 1.95 - i * 0.36, 0.34, 0.17, p, { ink: "#FFFFFF", weight: 700 }); n.sign(0.16, 0.09, 1.95 - i * 0.36, 0.62, 0.15, q, { ink: "#E6F1F6" }); })); });
}

// 접수와 수납 창구, 대기 의자
function counters(n) {
  const y = 28.4, a = -24.4, b = 11.4, k = 16, w = (b - a) / k;
  n.flat(box4(X0, Y1, X1, BACK), 0, floor); n.flat(box4(X0, Y1, X1, BACK), LOW, white, { down: true, step: 2.6 }); n.wall([X0, BACK], [X0, Y1], 0, LOW, panel); n.wall([X1, Y1], [X1, BACK], 0, LOW, panel); n.wall([X1, BACK], [X0, BACK], 0, LOW, skin("#DDE6E3", "plain"));
  n.box(a, y, 0, b, y + 0.12, 0.74, slats, { faces: "SEW", step: 3 }); n.box(a - 0.06, y - 0.12, 0.74, b + 0.06, y + 0.75, 0.8, stone, { faces: "NSEWTB", step: 3 }); n.stop(box4(a - 0.06, y - 0.12, b + 0.06, y + 0.75), 0.8); n.hide(a, y, 0, b, y + 0.7, 0.78); n.box(a, y - 0.03, 0.02, b, y, 0.12, dark, { faces: "S" });
  // 창구 위의 머리판과 번호
  n.box(a - 0.3, y - 0.3, 2.75, b + 0.3, y + 0.5, 3.45, blue, { faces: "NSEWTB", step: 3 }); n.box(a, y - 0.22, 2.735, b, y + 0.1, 2.745, glow, { faces: "B" }); for (const x of [a - 0.18, b + 0.18]) n.box(x - 0.12, y - 0.1, 0, x + 0.12, y + 0.4, 2.75, white, { faces: "NSEW", stop: true });
  const names = [[0, 5, "접수"], [5, 11, "수납"], [11, 14, "입원 · 퇴원"], [14, 16, "제증명"]];
  for (const [p, q, t] of names) n.put(a + ((p + q) / 2) * w, y - 0.31, 0, 180, () => n.sign(0, 0.01, 3.1, Math.min(3.4, (q - p) * w - 0.6), 0.44, t, { ink: "#FFFFFF", weight: 700 }));
  for (let i = 0; i < k; i++) {
    const x = a + (i + 0.5) * w; n.put(x, y - 0.2, 0, 180, () => { n.box(-0.34, 0, 2.34, 0.34, 0.06, 2.68, dark, { faces: "NSEWTB" }); n.sign(-0.16, 0.07, 2.51, 0.26, 0.24, String(i + 1), { ink: "#FFD98A", glow: 1, weight: 700 }); n.sign(0.15, 0.07, 2.51, 0.3, 0.15, i % 3 ? "호출" : "대기", { ink: "#9FE0B0", glow: 1 }); });
    if (i) n.box(a + i * w - 0.02, y - 0.1, 0.8, a + i * w + 0.02, y + 0.6, 1.3, mint, { faces: "NSEWT" });
    n.box(x + 0.2, y + 0.35, 0.92, x + 0.72, y + 0.38, 1.26, dark, { faces: "NSEWT" }); n.box(x + 0.42, y + 0.36, 0.8, x + 0.5, y + 0.4, 0.92, dark, { faces: "NSEW" }); n.box(x - 0.6, y + 0.1, 0.8, x - 0.3, y + 0.4, 0.83, white, { faces: "SEWT" });
    n.put(x, y - 0.62, 0, 0, () => { n.box(-0.22, -0.2, 0.42, 0.22, 0.2, 0.48, teal, { faces: "NSEWTB" }); n.rod([0, 0, 0], [0, 0, 0.42], 0.03, steel, { n: 6, cap: false }); n.lathe(0, 0, [[0.22, 0], [0.2, 0.03], [0, 0.04]], steel, { n: 10 }); n.stop(box4(-0.2, -0.2, 0.2, 0.2), 0.48); });
    n.put(x, y + 1.25, 0, 180, () => { n.box(-0.24, -0.22, 0.44, 0.24, 0.24, 0.5, dark, { faces: "NSEWTB" }); n.box(-0.22, -0.28, 0.56, 0.22, -0.24, 1, dark, { faces: "NSEWT" }); n.rod([0, 0, 0.05], [0, 0, 0.44], 0.03, steel, { n: 5, cap: false }); });
  }
  for (const [p, q] of [[X0, a - 0.06], [b + 0.06, X1]]) { n.box(p, y + 0.1, 0, q, y + 0.16, LOW, panel, { faces: "NS", step: 2.4 }); n.bar([p, y + 0.13], [q, y + 0.13], 0, LOW); n.put((p + q) / 2, y + 0.1, 0, 180, () => { n.box(-0.55, 0, 0, 0.55, 0.05, 2.15, wood, { faces: "NEWT" }); n.box(0.36, 0.05, 0.95, 0.44, 0.1, 1.1, steel, { faces: "NEWTB" }); n.sign(0, 0.03, 2.4, 1.6, 0.24, p < -20 ? "외래 진료실" : "약국", { ink: "#2D5A7C", weight: 700 }); }); }
  for (let i = 0; i < 9; i++) n.put(a + 2 + i * 3.98, BACK, 0, 180, () => { n.box(-1.6, 0, 0, 1.6, 0.45, 1.15, white, { faces: "NEWT" }); for (const x of [-0.8, 0, 0.8]) n.box(x - 0.01, 0.45, 0.05, x + 0.01, 0.455, 1.1, frame, { faces: "N" }); for (let j = 0; j < 4; j++) n.box(-1.5 + j * 0.8, 0.05, 1.15, -0.95 + j * 0.8, 0.36, 1.5, skin(["#8FB4C6", "#D9C9A8", "#A9CBBE", "#C7B4C9"][(i + j) % 4], "books", { size: 0.3 }), { faces: "NEWT" }); });
  // 대기 의자: 창구를 보고 앉는다. 가운데 길은 비운다
  for (const x of [-22.6, -17.6, -12.6, -7.6, 5.2, 10.4]) for (const yy of [19, 21.2, 23.4]) n.put(x, yy, 0, 0, () => chairs(n, 7, (x + yy) % 2 > 1 ? mint : teal));
  for (const x of [-20, -10, 0, 9]) n.put(x, 24.9, 0, 180, () => { n.box(-1.1, -0.05, 2.75, 1.1, 0.05, 3.65, dark, { faces: "NSEWTB" }); n.sheet([1.04, 0.06, 2.81], [-1.04, 0.06, 2.81], [-1.04, 0.06, 3.59], [1.04, 0.06, 3.59], screen); n.sign(0, 0.07, 3.4, 1.7, 0.2, "번호표 순서", { ink: "#CFE6F2", glow: 1 }); n.sign(0, 0.07, 3.06, 1.5, 0.36, `${Math.abs(x) * 3 + 107} · ${(Math.abs(x) % 9) + 1}번`, { ink: "#FFFFFF", glow: 1, weight: 700 }); for (const e of [-0.9, 0.9]) n.rod([e, 0, 3.65], [e, 0, LOW], 0.02, steel, { n: 4, cap: false }); });
  for (const x of [-1.6, 1.6]) n.put(x, 18.6, 0, 180, () => { n.box(-0.24, -0.18, 0, 0.24, 0.18, 1.1, white, { faces: "NSEW", stop: true }); n.sheet([0.24, 0.18, 1.1], [-0.24, 0.18, 1.1], [-0.24, -0.18, 1.32], [0.24, -0.18, 1.32], screen); n.sign(0, 0.19, 0.8, 0.4, 0.14, "번호표", { ink: "#2D5A7C", weight: 700 }); });
  for (const x of [-23, -14, -5, 4, 12]) for (const yy of [17.8, 22.4, 26.6]) n.lamp(x, yy, LOW - 0.02, { wide: 3.4, deep: 0.3, power: 4.6, warm: 0.45 }); for (const x of [-18, -5, 7]) n.lamp(x, 30.6, LOW - 0.02, { wide: 5, deep: 0.4, power: 4.6, warm: 0.45 });
}

// 2층 복도: 진료실 문이 늘어섰다
function gallery(n) {
  const y1 = 21.5, top = F3 - SLAB; n.flat(box4(X0, Y1, X1, y1), F2, floor); n.flat(box4(X0, Y1, X1, y1), top, white, { down: true, step: 2.6 }); n.wall([X1, y1], [X0, y1], F2, top, panel); n.wall([X0, y1], [X0, Y1], F2, top, panel); n.wall([X1, Y1], [X1, y1], F2, top, panel);
  ["내과", "외과", "안과", "소아청소년과", "정형외과", "이비인후과"].forEach((t, i) => n.put(-24 + i * 6.6, y1, F2, 180, () => { n.box(-1.5, 0, 0, 1.5, 0.04, 2.5, mint, { faces: "NEWT" }); n.box(-1, 0.04, 0, 1, 0.08, 2.15, wood, { faces: "NEWT" }); n.box(-0.01, 0.08, 0, 0.01, 0.085, 2.15, dark, { faces: "N" }); for (const x of [-0.14, 0.14]) n.box(x - 0.02, 0.08, 0.85, x + 0.02, 0.13, 1.35, steel, { faces: "NEWTB" }); n.sign(0, 0.05, 2.78, 2.2, 0.32, t, { ink: "#2D5A7C", weight: 700 }); }));
  for (const x of [-20.7, -14.1, -0.9, 5.7]) n.put(x, y1 - 0.45, F2, 180, () => chairs(n, 5)); for (const x of [-23, -12.5, -2, 9]) n.lamp(x, 18.4, top - 0.02, { wide: 5, deep: 0.3, power: 5.6, warm: 0.5 }); n.put(13.8, 20.4, F2, 0, () => D.plant(n, 1.8, 0.4));
}
