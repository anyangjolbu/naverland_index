// 서울고속버스터미널 경부선 1층의 안: 매표소와 대합실을 지나 유리문 밖 승차장까지.
// 짙은 나무 벽과 긴 매표대, 그 위에 이어진 검은 전광판과 크림색 벽의 흰 글자, 나무 살 칸막이와 길쭉한 천장등, 붉은 바닥의 승차장은 2020년 서울시가 올린 사진의 모습을 따랐다.
import { box4, skin, tint } from "./tour-nook.js?v=20261227inside3";
import * as D from "./tour-decor.js?v=20261227inside3";

// 문은 겉모습(tour-site-banpo.js의 express)의 서쪽 1층 유리벽, 버팀벽 사이의 한가운데 [a 2.8, b -16.5]
export const SITE = {
  name: "서울고속버스터미널", short: "고속터미널", at: [1011.52, -149.48], n: [-0.9347, -0.3555], wide: 9, tall: 4.2, porch: 8.4,
  sure: "매표소의 나무 벽·긴 전광판·글자, 나무 살 칸막이, 승차장의 지붕과 번호판은 서울시가 올린 2020년 사진을 따랐다. 방의 크기와 자리, 천장 높이, 가게, 승차장 번호의 차례는 어림이고 출발 시각과 남은 자리는 지어낸 것",
};

const X = 36, GATE = 23.8, FAR = 40.9, HI = 5.2, LOW = 3.4, [T0, T1, TY] = [-33, -6.5, 14.2], [L0, L1] = [9, 35.8]; // 홀의 반폭, 승차장 유리벽, 승차장 끝, 천장, 대합실 천장, 매표소의 처음과 끝과 앞, 대합실의 처음과 끝

const cream = skin("#EDE3D0"), white = skin("#F5F2EA", "plain", { emit: 0.1 }), tile = skin("#DCD2C1", "tile", { gloss: 0.5, size: 0.6 }), oak = skin("#A9784C", "grain", { gloss: 0.2 }), dark = skin("#3C2B23", "ribs", { gloss: 0.2 }), taupe = skin("#6F675C", "metal", { gloss: 0.5 }), slab = skin("#B7AD9B", "marble", { gloss: 0.7, size: 1.4 }), pillar = skin("#A39A89", "brick", { gloss: 0.15 });
const steel = skin("#C6CACA", "metal", { gloss: 0.6 }), black = skin("#17191C", "plain", { gloss: 0.6 }), board = skin("#101725", "plain", { gloss: 0.5, emit: 0.05 }), bar = skin("#28457E", "plain", { emit: 0.3 }), glow = skin("#FFF6E6", "plain", { emit: 0.95 }), guide = skin("#C48A4E", "ribs"), yellow = skin("#D9A83A", "ribs"), leaf = skin("#5E7F49", "leaf");

export function build(n) {
  n.step = 1.8;
  const hall = n.room("경부선 매표소", [[-X, 0], [X, 0], [X, 6.8], [L0, 6.8], [L0, GATE + 0.1], [-X, GATE + 0.1]], { high: HI, dark: true });
  shell(n); entrance(n); tickets(n);
  n.put(1.2, 11.4, 0, 180, () => hanging(n)); shops(n);
  for (let i = 0; i < 5; i++) n.put(L0 - 0.14, 16.4 + i * 0.95, 0, 90, () => kiosk(n)); for (let i = 0; i < 4; i++) n.put(L0 - 0.14, 8.4 + i * 0.85, 0, 90, () => kiosk(n));
  const rest = n.room("대합실", box4(L0, 6.8, X, GATE + 0.1), { high: LOW, dark: true }); lounge(n); n.link(hall, rest, 40);
  n.in(hall); glazing(n);
  const out = n.room("승차장", box4(-X, GATE + 0.1, X, FAR), { high: 6 }); platform(n); n.link(hall, out, 60); n.link(rest, out, 85);
  n.in(hall);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.4, tall: 2.6, face: [SITE.wide, SITE.tall] });
  return n;
}

// 바닥, 천장, 벽과 기둥
function shell(n) {
  n.flat([[-X, 0.25], [X, 0.25], [X, 6.8], [L0, 6.8], [L0, GATE + 0.1], [-X, GATE + 0.1]], 0, tile); n.flat(box4(-4.5, 0, 4.5, 0.25), 0, tile);
  const strips = []; for (const x of [-30, -22, -14, 14, 22, 30]) strips.push([x, 9.6, 6.6, 0.5]); for (const y of [9.6, 13.6, 17.6, 21]) strips.push([1.2, y, 9, 0.5]);
  const real = strips.filter(([x]) => x < 10), cut = ([x, y, w, d]) => box4(x - w / 2, y - d / 2, x + w / 2, y + d / 2);
  n.flat([[-X, 5.2], [X, 5.2], [X, 6.8], [L0, 6.8], [L0, GATE], [-X, GATE]], HI, white, { down: true, holes: real.map(cut), step: 2.6 }); n.flat(box4(-6.2, 0.25, 6.2, 5.2), HI, white, { down: true, step: 2.6 });
  for (const w of real) { const r = cut(w); r.forEach((a, i) => { const b = r[(i + 1) % 4]; n.sheet([...b, HI], [...a, HI], [...a, HI + 0.16], [...b, HI + 0.16], white); }); n.lamp(w[0], w[1], HI + 0.15, { wide: w[2], deep: 0.5, power: 22, warm: 0.5 }); }
  for (const x of [-20, 20]) n.lamp(x, 5.9, HI - 0.01, { wide: 8, deep: 0.16, power: 6, warm: 0.5 }); n.lamp(0, 3.4, HI - 0.01, { wide: 6, deep: 0.3, power: 7, warm: 0.5 });
  n.wall([-X, 0.25], [X, 0.25], 0, HI, cream, [[X - 4.5, X + 4.5, 0, 4.2]]);
  n.wall([-X, TY + 0.4], [-X, 0.25], 0, HI, cream); n.wall([X, 0.25], [X, 6.8], 0, HI, cream);
  for (const [x, y] of [[-24, 9], [-12, 9], [-5.6, 12.6], [7.8, 7.6], [22.6, 6.95], [30, 6.95], [7.8, 21.6], [-5.4, 21.6]]) n.put(x, y, 0, 0, () => { n.box(-0.42, -0.42, 0, 0.42, 0.42, HI, pillar, { faces: "NSEW", step: 2.6, stop: true }); n.box(-0.46, -0.46, 0, 0.46, 0.46, 0.16, taupe, { faces: "NSEWT" }); });
  // 점자 길: 문에서 승차장까지, 매표대 앞을 따라
  for (const [a, b, c, d] of [[-0.15, 1.6, 0.15, GATE - 0.6], [T0 + 1, 12, -0.15, 12.3], [0.15, 13.2, L0 + 2, 13.5]]) n.flat(box4(a, b, c, d), 0.006, guide, { step: 6 });
}

// 서쪽의 문: 유리벽 가운데의 미닫이 유리문
function entrance(n) {
  const W = 4.5, TT = 4.2, T = 2.6, g = 1.7, frame = skin("#6B6F70", "metal", { gloss: 0.6 });
  for (const e of [-W, W]) for (const [p, q] of [[0, 0.25], [0.25, 0]]) n.sheet([e, p, 0], [e, q, 0], [e, q, TT], [e, p, TT], frame); n.sheet([-W, 0.25, TT], [W, 0.25, TT], [W, 0, TT], [-W, 0, TT], frame);
  for (const e of [-1, 1]) { panel(n, Math.min(e * g, e * W), Math.max(e * g, e * W), 0.1, 0, T, frame); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); }
  n.box(-W, 0.02, T, W, 0.18, T + 0.14, frame, { faces: "NSTB" }); for (const [a, b] of [[-W, -g], [-g, g], [g, W]]) panel(n, a, b, 0.1, T + 0.14, TT, frame);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => panel(n, -g, 0, 0.16, 0, T, frame)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => panel(n, 0, g, 0.16, 0, T, frame));
  n.pane([-W, 0.02], [W, 0.02], 0.05, TT, { glass: false, panes: 6, open: 0.88 });
  n.box(-1.9, 0.5, 0, 1.9, 2.6, 0.012, skin("#4A4744", "rug"), { faces: "T" });
}
function panel(n, x0, x1, y, h0, h1, frame) { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.08], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.08, h1 - 0.06, "#A9BBB8"); }

// ── 매표소 ──────────────────────────────────────────────────

const GO = ["부산 11:00 우등 12석", "동대구 11:05 프리미엄 8석", "대전 11:10 고속 21석", "울산 11:10 우등 5석", "경주 11:20 우등 14석", "포항 11:20 우등 9석", "창원 11:30 우등 17석", "마산 11:30 프리미엄 3석", "청주 11:35 고속 28석", "천안 11:35 고속 19석", "세종 11:40 우등 11석", "구미 11:40 우등 16석", "김해 11:50 우등 7석", "진주 11:50 우등 10석", "강릉 12:00 우등 6석", "속초 12:00 우등 2석", "원주 12:05 고속 24석", "동해 12:10 우등 13석", "안동 12:10 우등 18석", "통영 12:20 우등 매진"];
// 전광판 한 장: 파란 머리줄과 글자 여러 줄. 가운데가 x=0, 앞은 +y
function timetable(n, wide, h0, h1, rows, title = "행선지  출발  등급  잔여석") {
  const w = wide / 2, line = (h1 - h0 - 0.06) / (rows.length + 1); n.sheet([w, 0, h0], [-w, 0, h0], [-w, 0, h1], [w, 0, h1], board); n.sheet([w - 0.03, 0.004, h1 - line], [-w + 0.03, 0.004, h1 - line], [-w + 0.03, 0.004, h1 - 0.03], [w - 0.03, 0.004, h1 - 0.03], bar);
  n.sign(0, 0.008, h1 - 0.02 - line / 2, wide * 0.86, line * 0.68, title, { ink: "#E8EEF8", glow: 0.8 }); rows.forEach((t, i) => n.sign(0, 0.006, h1 - 0.03 - line * (i + 1.5), wide * 0.9, line * 0.74, t, { ink: i % 3 === 1 ? "#F6D77A" : "#DDE8F6", glow: 1 }));
}
function tickets(n) {
  const wide = T1 - T0, back = TY + 3.3;
  // 뒤쪽 벽은 짙은 나무 골, 앞에는 긴 매표대
  n.wall([T1, back], [T0, back], 0, 2.8, dark, [], { step: 2.6 }); n.wall([T0, back], [T0, TY - 0.3], 0, HI, cream); n.wall([T1 - 0.25, TY - 0.3], [T1 - 0.25, back], 0, 2.8, dark);
  n.flat(box4(T0, TY + 0.4, T1, back), 2.8, white, { down: true, step: 3 });
  n.box(T0, TY - 0.62, 0, T1 - 0.6, TY - 0.5, 0.12, black, { faces: "S" }); n.box(T0, TY - 0.7, 0.12, T1 - 0.6, TY + 0.1, 0.98, taupe, { faces: "SEN" }); n.box(T0, TY - 0.8, 0.98, T1 - 0.55, TY + 0.2, 1.05, slab, { faces: "NSET", step: 4 }); n.stop(box4(T0, TY - 0.75, T1 - 0.3, TY + 0.2), 1.05); n.hide(T0, TY - 0.7, 0, T1 - 0.6, TY + 0.1, 1);
  // 위쪽의 크림색 벽과 이어진 전광판, 흰 글자
  n.wall([T1, TY + 0.4], [T0, TY + 0.4], 2.8, HI, cream, [], { step: 2.6, stop: false }); n.bar([T0, TY + 0.4], [T1, TY + 0.4], 2.8, HI); n.box(T0, TY + 0.22, 2.84, T1 - 0.4, TY + 0.4, 4.16, black, { faces: "SETB" });
  for (let i = 0; i < 5; i++) n.put(T0 + 7.7 + i * 4.2, TY + 0.214, 0, 180, () => timetable(n, 4.1, 2.9, 4.1, GO.slice(i * 4, i * 4 + 4)));
  n.put(T0 + 2.9, TY + 0.214, 0, 180, () => { n.sheet([2.6, 0, 2.9], [-2.6, 0, 2.9], [-2.6, 0, 4.1], [2.6, 0, 4.1], skin("#A8CFE8", "plain", { emit: 0.55 })); n.sign(0, 0.006, 3.7, 4, 0.34, "안전띠를 꼭 매 주세요", { ink: "#1E4E8C", glow: 0.4 }); n.sign(0, 0.006, 3.25, 3.4, 0.24, "출발 10분 전까지 승차장으로", { ink: "#28425E", glow: 0.4 }); });
  n.put(-16, TY + 0.39, 0, 180, () => { n.sign(0.9, 0.02, 4.66, 3.2, 0.62, "TICKETS", { ink: "#FFFFFF", glow: 0.9, weight: 700 }); n.sign(-1.75, 0.02, 4.58, 1.4, 0.34, "표사는곳", { ink: "#FFFFFF", glow: 0.9 }); });
  // 창구: 투명 칸막이, 모니터, 의자, 화분
  for (let i = 0; i < 9; i++) n.put(T0 + 1.8 + i * 2.85, TY, 0, 0, () => {
    n.clear([-0.75, -0.45], [0.55, -0.45], 1.12, 1.85); for (const x of [-0.75, 0.55]) n.rod([x, -0.45, 1.05], [x, -0.45, 1.85], 0.014, steel, { n: 5 });
    n.box(0.1, -0.02, 1.12, 0.62, 0.02, 1.46, black, { faces: "NSEWT" }); n.sheet([0.59, 0.024, 1.15], [0.13, 0.024, 1.15], [0.13, 0.024, 1.43], [0.59, 0.024, 1.43], skin("#9CC3DA", "plain", { emit: 0.35 }));
    n.put(-0.1, 0.95, 0, 180, () => { n.box(-0.24, -0.24, 0.42, 0.24, 0.24, 0.5, skin("#54575A", "cloth"), { faces: "NSEWTB" }); n.box(-0.23, -0.3, 0.55, 0.23, -0.23, 1.02, skin("#54575A", "cloth"), { faces: "NSEWT" }); n.rod([0, 0, 0.04], [0, 0, 0.42], 0.03, steel, { n: 5 }); n.box(-0.26, -0.03, 0, 0.26, 0.03, 0.05, black); n.box(-0.03, -0.26, 0, 0.03, 0.26, 0.05, black); });
    if (i % 3 === 1) n.put(1.1, 2.9, 0, 180, () => D.plant(n, 1.3, i / 9)); n.sign(1.15, -0.71, 0.62, 0.3, 0.3, String(i + 1), { ink: "#EFE6D4" });
  });
  for (const x of [-26, -17, -10]) n.put(x, back - 0.01, 0, 180, () => { n.box(-0.3, 0, 2.2, 0.3, 0.05, 2.42, black); n.sign(0, 0.056, 2.31, 0.5, 0.16, "11:02", { ink: "#F2F6FA", glow: 1 }); });
  for (const x of [-28, -20.5, -13]) n.lamp(x, TY + 1.9, 2.79, { wide: 4.5, deep: 0.24, power: 3.2, warm: 0.6 });
  // 매표소의 통로 쪽 옆벽: 불 켠 알림판
  n.wall([T1, GATE], [T1, TY + 0.4], 0, HI, cream); n.wall([T1, TY + 0.4], [T1, TY - 0.3], 2.8, HI, cream, [], { stop: false }); n.box(T1 - 0.25, TY - 0.3, 0, T1, TY + 0.4, 2.8, cream, { faces: "SE", stop: true });
  n.wall([T1 - 0.25, TY - 0.3], [T1, TY - 0.3], 2.8, HI, cream, [], { stop: false }); n.wall([T0, TY + 0.4], [-X, TY + 0.4], 0, HI, cream); n.wall([T0, TY - 0.3], [T0, TY + 0.4], 0, HI, cream, [], { stop: false });
  for (const [y, seed] of [[16.5, 0.75], [19.2, 0.3]]) n.put(T1, y, 0, -90, () => { n.box(-0.85, 0, 0.5, 0.85, 0.1, 3.1, black, { faces: "NEWTB" }); n.sheet([0.78, 0.105, 0.6], [-0.78, 0.105, 0.6], [-0.78, 0.105, 3], [0.78, 0.105, 3], skin(seed > 0.5 ? "#7C4FB0" : "#3E8FB4", "art", { seed, emit: 0.5 })); });
}

// 통로 가운데 매단 출발 안내판. 앞뒤로 보인다
function hanging(n) {
  n.box(-3.4, -0.12, 3.2, 3.4, 0.12, 4.66, black, { faces: "NSEWTB" }); for (const x of [-2.6, 2.6]) n.rod([x, 0, 4.66], [x, 0, HI], 0.03, steel, { n: 5, cap: false });
  for (const t of [0, 180]) n.put(0, 0, 0, t, () => { for (const e of [-1, 1]) n.put(e * 1.66, 0.125, 0, 0, () => timetable(n, 3.2, 3.28, 4.2, GO.slice(e < 0 ? 0 : 8, e < 0 ? 3 : 11))); n.sign(0, 0.13, 4.43, 3.6, 0.3, "경부선 출발 안내  DEPARTURES", { ink: "#FFFFFF", glow: 0.9 }); });
}

// 무인 발권기. 앞은 +y
function kiosk(n) {
  n.box(-0.32, 0, 0, 0.32, 0.42, 1.02, skin("#E9EBEA", "plain", { gloss: 0.4 }), { faces: "NEW" }); n.box(-0.32, 0, 1.02, 0.32, 0.2, 1.82, skin("#2E4C86", "plain", { gloss: 0.5 }), { faces: "NEWT" }); n.sheet([0.32, 0.42, 1.02], [-0.32, 0.42, 1.02], [-0.32, 0.2, 1.24], [0.32, 0.2, 1.24], steel);
  n.sheet([0.27, 0.205, 1.26], [-0.27, 0.205, 1.26], [-0.27, 0.205, 1.66], [0.27, 0.205, 1.66], skin("#BFE0F2", "plain", { emit: 0.6 })); n.box(-0.2, 0.42, 0.55, 0.2, 0.425, 0.7, black, { faces: "N" }); n.stop(box4(-0.32, 0, 0.32, 0.42), 1.8); n.sign(0, 0.21, 1.74, 0.5, 0.1, "무인발권기", { ink: "#FFFFFF", glow: 0.5 });
}

// ── 가게 ────────────────────────────────────────────────────

// 서쪽 벽에 붙은 가게의 껍데기. 등이 y=0, 앞은 +y, 깊이 4.95
function stall(n, wide, name, { sign = "#2F4A3A", ink = "#FFF8E8", wall = "#E8DFCF", floor = "#CFC4B2" } = {}, fill) {
  const W = wide / 2, d = 4.95, s = skin(sign, "plain", { gloss: 0.4 }), w = skin(wall);
  n.flat(box4(-W, 0, W, d), 0.004, skin(floor, "tile", { gloss: 0.5, size: 0.45 }), { step: 3 }); n.flat(box4(-W, 0, W, d), 3.05, white, { down: true, step: 3 });
  n.wall([W, 0], [W, d], 0, 3.05, w, [], { step: 3 }); n.wall([-W, d], [-W, 0], 0, 3.05, w, [], { step: 3 });
  n.wall([W + 0.12, d], [W + 0.12, 0], 0, HI, cream, [], { step: 3 }); n.wall([-W - 0.12, 0], [-W - 0.12, d], 0, HI, cream, [], { step: 3 });
  n.box(-W - 0.12, d - 0.1, 0, -W, d, HI, cream, { faces: "N" }); n.box(W, d - 0.1, 0, W + 0.12, d, HI, cream, { faces: "N" });
  n.wall([-W, d], [W, d], 3.7, HI, cream, [], { step: 3 }); n.box(-W, d - 0.12, 2.75, W, d + 0.08, 3.7, s, { faces: "NSTBEW" }); n.sign(0, d + 0.09, 3.24, 2.6, 0.4, name, { ink, glow: 0.8, weight: 700 });
  n.lamp(0, 2.6, 3.04, { wide: wide * 0.6, deep: 0.3, power: 4.5, warm: 0.6 }); fill(W, d);
}
// 양동이에 꽂은 꽃다발
function flowers(n, x, y, h, hex, tall = 1) {
  n.lathe(x, y, [[0.11, h], [0.14, h + 0.3]], skin("#8F9A97", "metal", { gloss: 0.5 }), { n: 8 }); n.lathe(x, y, [[0.1, h + 0.28], [0.2, h + 0.3 + 0.24 * tall]], leaf, { n: 7 });
  n.lathe(x, y, [[0.2, h + 0.3 + 0.22 * tall], [0.24, h + 0.3 + 0.3 * tall], [0.15, h + 0.3 + 0.42 * tall], [0, h + 0.3 + 0.46 * tall]], skin(hex, "leaf"), { n: 8 });
}
function shops(n) {
  n.put(10.32, 0.25, 0, 0, () => stall(n, 8, "꽃", { sign: "#6D8A5B", wall: "#DCE3D3" }, (W, d) => { // 터미널 위층이 꽃상가라 1층에도 꽃이 있다
    const hue = ["#D9536B", "#F2C84B", "#F4F1EA", "#E79AB4", "#B774C4", "#E8743B", "#F7DDE3"], wood = skin("#9B7A57", "grain"); let k = 0;
    for (const [y0, h] of [[0, 0.95], [0.5, 0.55], [1, 0.18]]) { n.box(-W + 0.4, y0, 0, W - 2.4, y0 + 0.5, h, wood, { faces: "NEWT" }); for (let i = 0; i < 9; i++) flowers(n, -W + 0.75 + i * 0.6, y0 + 0.26, h, hue[k++ % 7], 0.8 + (k % 3) * 0.2); } n.stop(box4(-W + 0.4, 0, W - 2.4, 1.5), 1.6);
    for (let i = 0; i < 5; i++) flowers(n, W - 0.45, 1.4 + i * 0.7, 0, hue[(i * 3) % 7], 1.2); n.stop(box4(W - 0.75, 1.1, W, 4.6), 1);
    n.put(W - 2, 2.2, 0, 0, () => { n.box(-0.7, -0.35, 0, 0.7, 0.35, 0.95, wood, { faces: "NSEWT", stop: true }); flowers(n, -0.35, 0, 0.95, "#F7DDE3", 0.7); }); n.put(-W + 0.5, d - 0.8, 0, 0, () => D.plant(n, 1.7, 0.4)); n.sign(-0.8, 0.02, 2.3, 2.4, 0.3, "꽃다발 · 화분 · 난", { ink: "#3F5637" });
  }));
  const food = skin("#F3C77E", "plain", { emit: 0.35 }), serve = (W, y, hex, names) => { // 유리 진열장이 붙은 계산대와 뒷벽의 불 켠 차림표
    n.box(-W + 0.3, y, 0, W - 1.2, y + 0.7, 1, skin(hex, "ribs", { gloss: 0.3 }), { faces: "NSEW", stop: true }); n.box(-W + 0.25, y - 0.05, 1, W - 1.15, y + 0.75, 1.05, slab, { faces: "NSEWT" });
    n.sheet([W - 1.4, y + 0.704, 0.3], [-W + 0.5, y + 0.704, 0.3], [-W + 0.5, y + 0.704, 0.86], [W - 1.4, y + 0.704, 0.86], food); n.box(-W + 0.6, y + 0.705, 0.42, W - 1.5, y + 0.73, 0.62, skin("#FFFFFF", "books", { seed: 0.3 }), { faces: "NT" });
    n.sheet([W - 0.4, 0.05, 1.95], [-W + 0.4, 0.05, 1.95], [-W + 0.4, 0.05, 2.7], [W - 0.4, 0.05, 2.7], skin("#FFF1D6", "plain", { emit: 0.5 })); names.forEach((t, i) => n.sign(-W + 1.2 + (i * (W * 2 - 2.4)) / (names.length - 1), 0.056, 2.33, 1.2, 0.26, t, { ink: "#6A3A1C" }));
    n.box(-W + 0.4, 0, 0, W - 0.4, 0.6, 0.92, steel, { faces: "NEWT", stop: true });
  };
  n.put(-10.32, 0.25, 0, 0, () => stall(n, 8, "호두과자 · 간식", { sign: "#8A4B24" }, (W) => { serve(W, 2.6, "#B98654", ["호두과자", "어묵", "김밥", "커피"]); }));
  n.put(-19.06, 0.25, 0, 0, () => stall(n, 9, "우동 · 김밥", { sign: "#A3372D" }, (W) => { serve(W, 2, "#8C5A38", ["우동", "김밥", "라면", "덮밥"]); for (const x of [-2.4, 0, 2.4]) n.put(x, 4, 0, 0, () => { n.box(-0.5, -0.3, 0.7, 0.5, 0.3, 0.74, oak, { faces: "NSEWTB" }); n.rod([0, 0, 0], [0, 0, 0.7], 0.04, black, { n: 6, cap: false }); n.stop(box4(-0.5, -0.3, 0.5, 0.3), 0.74); }); }));
  const racks = (W) => { for (const x of [-W + 0.5, W - 0.5]) for (let j = 0; j < 5; j++) { n.box(x - 0.45, 0.6, 0.15 + j * 0.42, x + 0.45, 4, 0.18 + j * 0.42, white, { faces: "NEWT" }); n.box(x - 0.4, 0.65, 0.18 + j * 0.42, x + 0.4, 3.95, 0.45 + j * 0.42, skin("#FFFFFF", "books", { seed: j * 0.17 }), { faces: "NEW" }); } for (const x of [-W + 0.5, W - 0.5]) n.stop(box4(x - 0.45, 0.6, x + 0.45, 4), 2.2);
    n.box(-W + 1.2, 0, 0, W - 1.2, 0.7, 2.2, skin("#D9DEE0", "plain", { gloss: 0.4 }), { faces: "NT", stop: true }); n.sheet([W - 1.3, 0.704, 0.2], [-W + 1.3, 0.704, 0.2], [-W + 1.3, 0.704, 2.05], [W - 1.3, 0.704, 2.05], skin("#EAF6FB", "plain", { emit: 0.6 })); for (let j = 0; j < 4; j++) n.box(-W + 1.35, 0.705, 0.28 + j * 0.45, W - 1.35, 0.72, 0.52 + j * 0.45, skin("#FFFFFF", "books", { seed: 0.5 + j * 0.1 }), { faces: "N" });
    for (let j = 0; j < 3; j++) { n.box(-0.95, 1.85, j * 0.44, 0.95, 3.45, 0.06 + j * 0.44, white, { faces: "NSEWTB" }); n.box(-0.85, 1.95, 0.06 + j * 0.44, 0.85, 3.35, 0.34 + j * 0.44, skin("#FFFFFF", "books", { seed: 0.2 + j * 0.3 }), { faces: "NSEWT" }); } n.stop(box4(-0.95, 1.85, 0.95, 3.45), 1.25); };
  n.put(-29.84, 0.25, 0, 0, () => stall(n, 12.08, "편의점", { sign: "#2D5E9E" }, racks)); n.put(19.06, 0.25, 0, 0, () => stall(n, 9, "여행용품", { sign: "#3B4C6B" }, racks)); n.put(29.84, 0.25, 0, 0, () => stall(n, 12.08, "약 · 건강", { sign: "#2F7D5B" }, racks));
}

// ── 대합실 ──────────────────────────────────────────────────

function lounge(n) {
  const [y0, y1] = [6.8, GATE], mid = [(L0 + L1) / 2, 16], egg = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return [mid[0] + Math.cos(t) * 8.4, mid[1] + Math.sin(t) * 2.6]; }), egg2 = egg.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.94, mid[1] + (y - mid[1]) * 0.8]);
  n.flat(box4(L0, y0, L1, y1 + 0.1), 0, tile);
  n.flat(box4(L0, y0, L1, y1), LOW, white, { down: true, holes: [egg], step: 2.8 }); // 천장의 길쭉한 등
  egg.forEach((a, i) => { const j = (i + 1) % 24; n.sheet([...egg[j], LOW], [...a, LOW], [...egg2[i], LOW + 0.5], [...egg2[j], LOW + 0.5], glow); }); n.flat(egg2, LOW + 0.5, white, { down: true, step: 3 });
  for (const x of [-5, 0, 5]) n.lamp(mid[0] + x, mid[1], LOW + 0.45, { wide: 4, deep: 2, power: 14, warm: 0.55, show: false }); for (const x of [13, 22.4, 31.8]) for (const y of [9, 21.6]) n.lamp(x, y, LOW - 0.01, { wide: 2.4, deep: 0.14, power: 5, warm: 0.6 });
  n.wall([L1, y0], [L1, y1], 0, LOW, oak);
  // 세로 나무 살 칸막이: 사이사이 불빛이 서고 위에는 풀이 자란다
  const slats = (a, b, x, turn) => n.put(x, 0, 0, turn, () => { for (let s = a; s < b; s += 0.24) { const lit = Math.round((s - a) / 0.24) % 10 === 5; if (lit) n.box(s, -0.03, 0.9, s + 0.06, 0.03, 2.9, glow, { faces: "NSEW" }); else n.box(s, -0.09, 0, s + 0.12, 0.09, LOW, oak, { faces: "NSEW" }); } n.bar([a, 0], [b, 0], 0, LOW); });
  slats(y0 + 0.3, 11.6, L0, 90); slats(15.4, GATE - 0.3, L0, 90); // 통로 쪽(가운데가 드나드는 곳)
  for (const [a, b] of [[L0 + 0.1, 17], [20.4, L1]]) n.put(0, y0, 0, 0, () => slats(a, b, 0, 0));
  for (const [a, b, y] of [[7.2, 11.4, 0.35], [15.6, 23.2, 0.35]]) for (let s = a; s < b; s += 0.42) n.box(L0 + y - 0.14, s, 2.55 + ((s * 7) % 1) * 0.2, L0 + y + 0.16, s + 0.4, 2.95 + ((s * 5) % 1) * 0.3, leaf, { faces: "NSEWB" });
  n.wall([L0, y0], [L0, y1], LOW, HI, cream, [], { stop: false, step: 3 }); n.wall([X, y0], [L0, y0], LOW, HI, cream, [], { stop: false, step: 3 });
  n.put(L0 - 0.03, 13.5, 0, 90, () => n.sign(0, 0.05, 3.9, 2.4, 0.5, "대합실", { ink: "#3A2E22", weight: 700 })); n.put(18.7, y0 - 0.03, 0, 180, () => n.sign(0, 0.05, 3.9, 2.4, 0.44, "대합실", { ink: "#3A2E22", weight: 700 }));
  // 등을 맞댄 의자 줄
  const seat = (x0, x1, y, hex) => { D.row(n, [[x0, y - 0.06], [x1, y - 0.06]].reverse(), 0, { hex, back: "#3A3C3F", wide: 0.6, tall: 0.88 }); D.row(n, [[x0, y + 0.06], [x1, y + 0.06]], 0, { hex, back: "#3A3C3F", wide: 0.6, tall: 0.88 }); for (let x = x0 + 0.3; x < x1; x += 1.8) n.box(x - 0.03, y - 0.45, 0, x + 0.03, y + 0.45, 0.32, steel, { faces: "NSEW" }); };
  for (const [y, hex] of [[10, "#45484C"], [13.4, "#A83C2C"], [18.4, "#45484C"], [21.4, "#A83C2C"]]) for (const [a, b] of [[12.2, 20], [22.4, 31.4]]) seat(a, b, y, hex);
  for (const [x, y] of [[21.2, 10], [21.2, 21.4], [32.6, 13.4]]) n.put(x, y, 0, 0, () => D.plant(n, 1.6, x / 40));
  n.put(L1, 15.6, 0, 90, () => { n.box(-2.2, 0, 1.2, 2.2, 0.08, 2.7, black, { faces: "NEWTB" }); n.put(0, 0.085, 0, 0, () => timetable(n, 4.2, 1.26, 2.64, GO.slice(12, 17))); });
}

// ── 승차장 ──────────────────────────────────────────────────

const BAY = 4.1, HOME = ["1 부산", "2 부산", "3 동대구", "4 서대구", "5 울산", "6 경주", "7 포항", "8 창원", "9 마산", "10 진주", "11 구미", "12 대전", "13 세종", "14 천안", "15 청주", "16 강릉", "17 속초"], NOSE = 29.2;
const roof = (y) => 4.5 + (y - GATE) * 0.085; // 바깥으로 갈수록 들리는 지붕

// 홀과 승차장 사이의 유리벽과 저절로 열리는 문 두 짝
function glazing(n) {
  const frame = skin("#5C6062", "metal", { gloss: 0.6 }), T = 2.5, doors = [[-4.4, -1.6], [2, 4.8]], y = GATE + 0.05;
  const bay = (a, b, top) => { panel(n, a, b, y, 0, T, frame); if (top > T + 0.3) panel(n, a, b, y, T, top, frame); n.bar([a, y], [b, y], 0, T); };
  let at = T1; for (const [a, b] of doors) { const m = Math.max(1, Math.round((a - at) / 2.4)); for (let i = 0; i < m; i++) bay(at + ((a - at) * i) / m, at + ((a - at) * (i + 1)) / m, 4); panel(n, a, b, y, T, 4, frame); at = b; }
  for (let i = 0; i < 2; i++) bay(at + ((L0 - at) * i) / 2, at + ((L0 - at) * (i + 1)) / 2, 4); for (let i = 0; i < 10; i++) bay(L0 + ((X - L0) * i) / 10, L0 + ((X - L0) * (i + 1)) / 10, LOW);
  doors.forEach(([a, b], k) => { const m = (a + b) / 2, g = m - a; for (const e of [-1, 1]) n.leaf(`out${k}${e}`, { hinge: [m, y], slide: [e * (g - 0.1), 0], stop: e < 0 ? [[a, y], [m, y]] : [[m, y], [b, y]], auto: 2.6 }, () => panel(n, Math.min(0, e * g), Math.max(0, e * g), 0.06, 0, T - 0.02, frame)); });
  n.wall([L0, GATE], [T1, GATE], 4, HI, cream, [], { stop: false }); // 문 위의 벽
  n.put(0.2, GATE - 0.02, 0, 180, () => { n.box(-4.2, 0, 4.1, 4.2, 0.1, 4.95, skin("#28457E", "plain", { gloss: 0.4, emit: 0.12 }), { faces: "NEWTB" }); n.sign(0, 0.11, 4.62, 5.6, 0.4, "경부선 승차장  1 ~ 17", { ink: "#FFFFFF", glow: 0.9, weight: 700 }); n.sign(0, 0.11, 4.28, 4.4, 0.2, "Boarding Gates  ·  버스 타는 곳", { ink: "#CFE0F6", glow: 0.8 }); });
}
function platform(n) {
  const paving = skin("#8A5B4B", "tile", { gloss: 0.15, size: 0.3 }), asphalt = skin("#56575A", "stone", { gloss: 0.1 }), wall = skin("#D8CDBB", "tile", { gloss: 0.2, size: 0.6 }), sheet = skin("#C3CECB", "ribs", { emit: 0.16 }), iron = skin("#DADDDB", "metal", { gloss: 0.4 }), y0 = GATE + 0.1, curb = NOSE - 0.45;
  n.flat(box4(-X, y0, X, curb), 0, paving); n.sheet([X, curb, -0.16], [-X, curb, -0.16], [-X, curb, 0], [X, curb, 0], slab); n.flat(box4(-X, curb, X, FAR), -0.16, asphalt); n.flat(box4(-X, curb - 0.75, X, curb - 0.45), 0.006, yellow, { step: 6 });
  // 물결판 지붕과 그 밑의 흰 뼈대
  n.sheet([-X, FAR, roof(FAR)], [X, FAR, roof(FAR)], [X, y0, roof(y0)], [-X, y0, roof(y0)], sheet, { step: 3 });
  for (let y = y0 + 1.4; y < FAR; y += 2.6) n.box(-X, y - 0.04, roof(y) - 0.16, X, y + 0.04, roof(y) - 0.04, iron, { faces: "NSB", step: 9 });
  n.wall([L0, y0], [X, y0], LOW, roof(y0), wall, [], { step: 3, stop: false }); n.wall([T1, y0], [L0, y0], 4, roof(y0), wall, [], { step: 3, stop: false }); n.wall([-X, y0], [T1, y0], 0, roof(y0), wall, [], { step: 3 });
  n.wall([-X, FAR], [-X, y0], 0, 5.9, wall, [], { step: 3 }); n.wall([X, y0], [X, FAR], 0, 5.9, wall, [], { step: 3 }); n.bar([X, FAR - 0.1], [-X, FAR - 0.1], -0.2, 1.1);
  HOME.forEach((name, i) => {
    const x = (i - 8) * BAY, p = x - BAY / 2, [no, city] = name.split(" ");
    if (i) { n.rod([p, curb - 0.2, 0], [p, curb - 0.2, roof(curb)], 0.075, iron, { n: 8, cap: false }); n.stop(box4(p - 0.09, curb - 0.29, p + 0.09, curb - 0.11), 4); n.box(p - 0.05, y0 + 0.2, roof(y0) - 0.34, p + 0.05, FAR, roof(y0) - 0.24, iron, { faces: "EWB" }); }
    n.put(x, curb - 0.6, 0, 180, () => { n.box(-0.52, -0.14, 2.72, 0.52, 0.14, 3.5, skin("#7A4A33"), { faces: "NSEWTB" }); for (const t of [0, 180]) n.put(0, 0, 0, t, () => { n.sheet([0.46, 0.145, 2.78], [-0.46, 0.145, 2.78], [-0.46, 0.145, 3.44], [0.46, 0.145, 3.44], skin("#FBFAF4", "plain", { emit: 0.45 })); if (t) return; n.sign(0, 0.15, 3.24, 0.4, 0.34, no, { ink: "#23262A", weight: 700 }); n.sign(0, 0.15, 2.92, 0.8, 0.2, city, { ink: "#23262A" }); }); n.rod([0, 0, 3.5], [0, 0, roof(curb - 0.6) - 0.04], 0.03, iron, { n: 5, cap: false }); });
    if (i % 4 === 2) n.put(x, y0 + 0.02, 0, 0, () => { n.box(-0.9, 0.25, 0.4, 0.9, 0.7, 0.46, oak, { faces: "NSEWTB" }); for (const e of [-1, 1]) n.box(e * 0.7 - 0.05, 0.3, 0, e * 0.7 + 0.05, 0.65, 0.4, taupe, { faces: "NSEW" }); n.stop(box4(-0.9, 0.25, 0.9, 0.7), 0.46); });
  });
  HOME.forEach((name, i) => { if (![2, 7, 12, 15].includes(i)) n.put((i - 8) * BAY, NOSE, -0.16, 0, () => coach(n, ["#C5303A", "#C5303A", "#2F62A8", "#C5303A", "#E0A23A", "#3C8A62"][i % 6], name.split(" ")[1], i % 3)); });
  for (const [x, seed] of [[-31, 0.2], [-22, 0.6], [-13, 0.9]]) n.put(x, y0 + 0.02, 0, 0, () => { n.box(-1.6, 0, 0.6, 1.6, 0.1, 2.8, black, { faces: "NEWTB" }); n.sheet([1.5, 0.105, 0.7], [-1.5, 0.105, 0.7], [-1.5, 0.105, 2.7], [1.5, 0.105, 2.7], skin("#CFE0E6", "art", { seed, emit: 0.4 })); });
  n.pane([X, FAR], [-X, FAR], 0, 5.6, { glass: false, panes: 9, open: 1 }); for (const x of [-27, -9, 9, 27]) n.lamp(x, 26.6, roof(26.6) - 0.2, { wide: 5, deep: 0.16, power: 7, warm: 0.3 });
}
// 고속버스: 코끝이 승강장(y=0)을 보고 서 있다. 길이 11.4, 폭 2.5
function coach(n, hex, city, kind) {
  const W = 1.25, L = 11.4, body = skin("#ECEAE5", "plain", { gloss: 0.7 }), paint = skin(hex, "plain", { gloss: 0.7 }), low = skin(tint(hex, -0.35), "plain", { gloss: 0.6 }), glass = skin("#1C2429", "plain", { gloss: 1 }), lens = skin("#FFFDF2", "plain", { gloss: 1, emit: 0.25 }), tire = skin("#1B1B1C");
  n.box(-W, 0.5, 0.35, W, L, 1.25, kind === 1 ? body : low, { faces: "EWN" }); n.box(-W, 0.5, 1.25, W, L, 1.6, paint, { faces: "EWN" }); n.box(-W + 0.02, 0.5, 1.6, W - 0.02, L, 2.75, glass, { faces: "EWN" }); n.box(-W, 0.5, 2.75, W, L, 3.4, body, { faces: "EWNT" });
  const f = (h0, y0, h1, y1, s, w = W) => n.sheet([-w, y0, h0], [w, y0, h0], [w, y1, h1], [-w, y1, h1], s); // 앞면의 가로띠
  f(0.35, 0.08, 0.62, 0, skin("#33363A")); f(0.62, 0, 1.05, 0, paint); f(1.05, 0, 1.32, 0.02, body); f(1.32, 0.02, 2.95, 0.24, glass); f(2.95, 0.24, 3.4, 0.36, paint); for (const e of [-1, 1]) { const b = [e * W, 0, 0.62], c = [e * W, 0.02, 1.32], t = [e * W, 0.36, 3.4], q = [e * W, 0.5, 3.4], r = [e * W, 0.5, 0.35]; if (e > 0) { n.sheet(b, r, [e * W, 0.5, 1.32], c, body); n.sheet(c, [e * W, 0.5, 1.32], q, t, body); } else { n.sheet(r, b, c, [e * W, 0.5, 1.32], body); n.sheet([e * W, 0.5, 1.32], c, t, q, body); } }
  for (const e of [-1, 1]) { n.sheet([e * 0.86 - 0.26, -0.006, 0.7], [e * 0.86 + 0.26, -0.006, 0.7], [e * 0.86 + 0.26, -0.006, 0.94], [e * 0.86 - 0.26, -0.006, 0.94], lens); n.rod([e * (W + 0.05), 0.2, 2.9], [e * (W + 0.18), -0.32, 2.75], 0.03, tire, { n: 5 }); n.box(e * (W + 0.18) - 0.1, -0.4, 2.2, e * (W + 0.18) + 0.1, -0.3, 2.72, tire, { faces: "NSEWTB" }); for (const y of [2.5, 8.6]) n.rod([e * (W - 0.24), y, 0.5], [e * (W + 0.01), y, 0.5], 0.5, tire, { n: 14 }); }
  n.sheet([-0.62, 0.115, 2.52], [0.62, 0.115, 2.52], [0.62, 0.15, 2.8], [-0.62, 0.15, 2.8], board); n.put(0, 0.1, 0, 180, () => { n.sign(0, 0.03, 2.66, 1.1, 0.22, city, { ink: "#FFC45A", glow: 1 }); });
  n.stop(box4(-W - 0.02, 0, W + 0.02, L), 3.4); n.hide(-W, 0.1, 0.35, W, L, 3.4);
}
