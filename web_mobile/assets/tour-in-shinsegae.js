// 신세계백화점 강남점의 안: 북쪽 정문에서 들어선 1층과 가운데 트인 보이드, 에스컬레이터로 오르는 2층.
// 아이보리빛 홈 기둥과 소용돌이 주두, 흰 우물천장, 둥근 발코니와 유리 난간, 청동 아치 줄은 2021~2026년에 신문에 실린 사진의 모습을 따랐다.
// 매장 이름은 상표 대신 무엇을 파는지로 적는다.
import { box4, skin, tint } from "./tour-nook.js?v=20261227bangbae3";
import * as D from "./tour-decor.js?v=20261227bangbae3";

// 문은 겉모습(tour-site-banpo.js의 shinsegae)의 북쪽 검은 유리문 한가운데 [a 30, b -8.2]
export const SITE = {
  name: "신세계백화점 강남점", short: "신세계 강남점", at: [890.96, -112.14], n: [-0.3543, 0.9351], wide: 10, tall: 4.6,
  sure: "1층이 화장품 전문관이고 아이보리 기둥·우물천장·둥근 발코니·청동 아치가 있는 것은 보도 사진과 기사를 따랐다. 매장 이름은 지어낸 안내 글자이고 매장과 기둥의 자리, 보이드의 크기, 층 높이, 넓이, 에스컬레이터 자리, 2층 모습은 어림. 1층과 2층 사이의 메자닌은 뺐다",
};

const SIDE = 17.2, WIDE = 22.8, REAR = 44, HI = 5.6, F2 = 6.2, TOP = 10.6; // 통로의 반폭, 매장까지의 반폭, 뒤쪽 매장 앞, 1층 천장, 2층 바닥, 2층 천장
const arc = (x, y, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
// 보이드: 문 쪽은 모서리만 둥글고 안쪽 끝은 크게 둥근 발코니다. 그 가운데 곧은 토막(LAND)에 에스컬레이터가 닿는다
const VOID = [...arc(6.5, 19.5, 2.5, -90, 0, 3), ...arc(0, 30, 9, 0, 77, 7), ...arc(0, 30, 9, 103, 180, 7), ...arc(-6.5, 19.5, 2.5, 180, 270, 3)], LAND = 11, FAR = 38.77;

const ivory = skin("#F1EBDF", "plain", { gloss: 0.12 }), trim = skin("#E6DCCA", "plain", { gloss: 0.15, emit: 0.06 }), white = skin("#F6F3EC", "plain", { emit: 0.1 }), dentil = skin("#EDE6D8", "ribs"), marble = skin("#F0EBE1", "marble", { gloss: 0.85, size: 1.2 }), stone = skin("#D8D2C6", "marble", { gloss: 0.4, size: 1.6 });
const bronze = skin("#8E6C48", "metal", { gloss: 0.45 }), gold = skin("#C39A57", "metal", { gloss: 0.7 }), black = skin("#17181A", "plain", { gloss: 0.7 }), warm = skin("#FFEBD0", "plain", { emit: 0.7 }), bright = skin("#FFF8EC", "plain", { emit: 0.9 }), rail = skin("#C9CCCB", "metal", { gloss: 0.7 });

export function build(n) {
  n.step = 1.6;
  const first = n.room("1층 화장품", box4(-WIDE, 0, WIDE, 49.8), { high: TOP, dark: true }); // 문턱(y 0~0.25)까지 이 방이어야 2층 높이로 튀지 않는다
  shell(n); entrance(n);
  for (const e of [-1, 1]) { for (const y of [8.5, 16, 23.5, 31, 38.5]) column(n, e * 11.6, y); column(n, e * 5.6, 8.5); column(n, e * 5.6, 41.4); }
  balcony(n); ride(n);
  const names = [["화장품", "cream"], ["향수", "walnut"], ["시계·보석", "noir"], ["스킨케어", "green"], ["핸드백", "blush"], ["선글라스", "cream"], ["메이크업", "blush"], ["시계", "navy"], ["스카프", "walnut"], ["보석", "noir"]];
  names.forEach(([name, look], i) => { const e = i < 5 ? 1 : -1; n.put(e * WIDE, 4.625 + (i % 5) * 8.75, 0, e * 90, () => shop(n, name, look, { wide: 8.75, seed: (i * 0.37) % 1 })); });
  [["남성 화장품", "navy"], ["화장품 편집관", "cream"], ["구두", "walnut"]].forEach(([name, look], i) => n.put(11.45 - i * 11.45, 49.6, 0, 180, () => shop(n, name, look, { wide: 11.45, seed: 0.2 + i * 0.3 })));
  front(n);
  const hues = [["메이크업", "#D8D59C"], ["향수", "#2A2B33", "#EAD9B0"], ["립", "#C96F62", "#FFF4EA"], ["스킨케어", "#DDE3DF"], ["크림", "#EFE3CF"], ["네일", "#E3B9B2"], ["선케어", "#D9A45C"], ["클렌징", "#A9BFC6"], ["남성", "#3B4A5C", "#EFE6D2"], ["헤어", "#7D5A41", "#F4E4C6"]];
  const stands = [[8.6, 3.6, 90, 0], [-8.6, 9.6, 0, 3], [8.6, 9.6, 0, 1], [11.6, 12.2, 90, 4], [-11.6, 12.2, -90, 2], [11.6, 19.8, 90, 5], [-11.6, 19.8, -90, 6], [11.6, 27.2, 90, 7], [-11.6, 27.2, -90, 8], [11.6, 34.8, 90, 9], [-11.6, 34.8, -90, 0], [5.3, 30, -90, 3], [-5.3, 30, 90, 1], [5.3, 24.4, -90, 6], [-5.3, 24.4, 90, 5]];
  stands.forEach(([x, y, turn, k], i) => { const [name, hex, ink] = hues[k]; n.put(x, y, 0, turn, () => counter(n, name, hex, { ink, seed: (i * 0.29) % 1, w: Math.abs(x) < 6 ? 3.6 : 4.2, d: Math.abs(x) < 6 ? 2.2 : 2.4, ribs: i % 4 === 2 })); });
  for (const e of [-1, 1]) { n.put(e * 5.6, 7.86, 0, 180, () => banner(n)); n.put(e * 11.6, 15.36, 0, 180, () => banner(n)); }
  const second = upstairs(n);
  n.link(first, second, 260); n.in(first);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.6, tall: 2.7, face: [SITE.wide, SITE.tall] });
  return n;
}

// 바닥과 벽, 우물천장
function shell(n) {
  n.flat(box4(-SIDE, 0.25, SIDE, REAR), 0, marble); n.flat(box4(-5, 0, 5, 0.25), 0, marble);
  n.wall([-SIDE, 0.25], [SIDE, 0.25], 0, HI, ivory, [[SIDE - 5, SIDE + 5, 0, 4.6]]);
  const wells = []; for (const x of [-14, -8.4, -2.8, 2.8, 8.4, 14]) { for (const y of [3.6, 8.8, 14]) wells.push([x, y, 4.4, 4.2]); wells.push([x, 41.5, 4.4, 3.4]); }
  for (const x of [-13.1, 13.1]) for (const y of [19.4, 24.8, 30.2, 35.6]) wells.push([x, y, 5.6, 4.2]);
  const cut = ([x, y, w, d]) => box4(x - w / 2, y - d / 2, x + w / 2, y + d / 2);
  n.flat(box4(-SIDE, 0.25, SIDE, REAR), HI, white, { down: true, holes: [VOID, ...wells.map(cut)], step: 2.4 });
  for (const w of wells) {
    const r = cut(w), [x, y, wide, deep] = w; r.forEach((a, i) => { const b = r[(i + 1) % 4]; n.sheet([...b, HI], [...a, HI], [...a, HI + 0.1], [...b, HI + 0.1], dentil); n.sheet([...b, HI + 0.1], [...a, HI + 0.1], [...a, HI + 0.34], [...b, HI + 0.34], trim); });
    n.flat(r, HI + 0.34, white, { down: true, step: 3 });
    n.box(x - wide / 2 + 0.55, y - deep / 2 + 0.55, HI + 0.26, x + wide / 2 - 0.55, y + deep / 2 - 0.55, HI + 0.34, white, { faces: "NSEWB" }); // 가운데 도드라진 판
    n.lamp(x, y, HI + 0.25, { wide: wide * 0.62, deep: 0.2, power: 6, warm: 0.45 });
  }
}

// 북쪽 정문: 유리벽 가운데의 미닫이 유리문
function entrance(n) {
  const W = 5, TT = 4.6, T = 2.7, g = 1.8, frame = skin("#8F9698", "metal", { gloss: 0.6 }), pane = (x0, x1, y, h0 = 0, h1 = T) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.08], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.08, h1 - 0.06, "#A9BBB8"); };
  n.sheet([-W, 0.25, 0], [-W, 0, 0], [-W, 0, TT], [-W, 0.25, TT], frame); n.sheet([W, 0, 0], [W, 0.25, 0], [W, 0.25, TT], [W, 0, TT], frame); n.sheet([-W, 0.25, TT], [W, 0.25, TT], [W, 0, TT], [-W, 0, TT], frame);
  for (const e of [-1, 1]) { for (const [a, b] of [[g, 3.4], [3.4, W]]) { pane(Math.min(e * a, e * b), Math.max(e * a, e * b), 0.1); } n.bar([e * W, 0.1], [e * g, 0.1], 0, T); }
  n.box(-W, 0.02, T, W, 0.18, T + 0.14, frame, { faces: "NSTB" }); for (const [a, b] of [[-W, -g], [-g, g], [g, W]]) pane(a, b, 0.1, T + 0.14, TT);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => pane(-g, 0, 0.16)); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => pane(0, g, 0.16));
  n.pane([-W, 0.02], [W, 0.02], 0.05, TT, { glass: false, panes: 6, open: 0.88 });
  n.box(-2.2, 0.5, 0, 2.2, 3, 0.012, skin("#4A4744", "rug"), { faces: "T" });
}

// 홈을 판 아이보리 기둥: 네모 받침, 홈통, 양쪽으로 말린 소용돌이 주두
function column(n, x, y) {
  n.put(x, y, 0, 0, () => {
    n.box(-0.62, -0.62, 0, 0.62, 0.62, 0.62, ivory, { faces: "NSEWT" }); n.box(-0.68, -0.68, 0, 0.68, 0.68, 0.14, trim, { faces: "NSEWT" });
    n.lathe(0, 0, [[0.58, 0.62], [0.58, 0.72], [0.5, 0.8], [0.46, 0.86]], trim, { n: 16 });
    const N = 20, r = 0.45, at = (k, R, h) => { const t = (k / N) * Math.PI * 2; return [Math.cos(t) * R, Math.sin(t) * R, h]; };
    for (let k = 0; k < N; k++) { n.sheet(at(k, r, 0.86), at(k + 0.55, r - 0.055, 0.86), at(k + 0.55, r - 0.09, 4.86), at(k, r - 0.04, 4.86), ivory); n.sheet(at(k + 0.55, r - 0.055, 0.86), at(k + 1, r, 0.86), at(k + 1, r - 0.04, 4.86), at(k + 0.55, r - 0.09, 4.86), ivory); }
    n.lathe(0, 0, [[0.41, 4.84], [0.5, 4.92], [0.5, 4.98]], trim, { n: 16 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { n.rod([a * 0.5, 0, 5.02], [a * 0.5, b * 0.56, 5.02], 0.17, ivory, { n: 12 }); n.rod([a * 0.5, b * 0.5, 5.02], [a * 0.5, b * 0.58, 5.02], 0.075, trim, { n: 8 }); }
    n.box(-0.56, -0.52, 4.98, 0.56, 0.52, 5.18, ivory, { faces: "NSEWB" }); n.box(-0.72, -0.72, 5.18, 0.72, 0.72, 5.34, trim, { faces: "NSEWB" }); n.box(-0.8, -0.8, 5.34, 0.8, 0.8, HI, ivory, { faces: "NSEWB" });
    n.stop(box4(-0.66, -0.66, 0.66, 0.66), 5); n.hide(-0.42, -0.42, 0, 0.42, 0.42, 5.2);
  });
}

// 보이드의 가장자리: 도리를 두른 두꺼운 바닥 끝과 유리 난간
function balcony(n) {
  VOID.forEach((a, i) => {
    const b = VOID[(i + 1) % VOID.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, off = (p, d, h) => [p[0] + nx * d, p[1] + ny * d, h];
    n.wall(a, b, HI, F2 + 0.12, ivory, [], { stop: false, step: 3 });
    for (const [d, h0, h1, s] of [[0.1, HI - 0.02, HI + 0.12, trim], [0.05, HI + 0.12, HI + 0.2, dentil], [0.12, F2 - 0.02, F2 + 0.12, trim]]) { n.sheet(off(b, d, h0), off(a, d, h0), off(a, d, h1), off(b, d, h1), s); n.sheet(off(b, d, h1), off(a, d, h1), off(a, -0.04, h1), off(b, -0.04, h1), s); n.sheet(off(b, 0, h0), off(a, 0, h0), off(a, d, h0), off(b, d, h0), s); }
    if (i === LAND) return; // 에스컬레이터가 닿는 곳은 비운다
    n.clear(a, b, F2 + 0.12, F2 + 1.02); n.rod([...a, F2 + 1.05], [...b, F2 + 1.05], 0.035, rail, { n: 6, cap: false });
    n.stop([off(a, 0.04, 0), off(b, 0.04, 0), off(b, -0.06, 0), off(a, -0.06, 0)].map((p) => p.slice(0, 2)), F2 + 1.05, F2);
  });
}

// 나란한 에스컬레이터 두 대와 그 옆에 늘어선 청동 아치
function ride(n) {
  const long = F2 * 1.75 + 2.4, y0 = FAR + 0.02 - long, back = y0 + 8.4, up = (y) => ((y - y0 - 1.2) / (long - 2.4)) * F2 - 0.6; // up: 디딤판 밑면의 높이
  for (const x of [-1.02, 1.02]) n.put(x, y0, 0, 0, () => D.escalator(n, { wide: 1, rise: F2, long }));
  for (const e of [-1, 1]) { const y1 = y0 + 2.3, p = [e * 1.72, y1, 0], q = [e * 1.72, back, 0], r = [e * 1.72, back, up(back)], s = [e * 1.72, y1, 0.03]; if (e > 0) n.sheet(p, q, r, s, stone); else n.sheet(q, p, s, r, stone); }
  n.wall([-1.72, back], [1.72, back], 0, up(back), stone); // 뒤로 돌아가면 돌벽이 밑을 막는다
  for (const [a, p, b, q] of [[0, 0, 1.2, 0], [1.2, 0, long - 1.2, F2], [long - 1.2, F2, long, F2]]) n.sheet([-0.3, y0 + a, p + 0.17], [0.3, y0 + a, p + 0.17], [0.3, y0 + b, q + 0.17], [-0.3, y0 + b, q + 0.17], rail);
  for (const e of [-1, 1]) { for (let k = 0; k < 6; k++) n.put(e * 2.75, y0 + 1.6 + k * 1.7, 0, 90, () => arch(n)); n.stop(box4(e * 2.75 - 0.2, y0 + 0.8, e * 2.75 + 0.2, y0 + 10.9), 3.6); }
}
// 폭 1.5, 꼭대기 3.6, 두께 0.34의 아치 하나. 밑은 낮은 돌벽
function arch(n) {
  const R = 0.72, r = 0.58, H = 2.86, t = 0.17, N = 9, P = (R0, k) => { const a = Math.PI * (k / N); return [Math.cos(a) * R0, H + Math.sin(a) * R0]; };
  n.box(-0.85, -t, 0, 0.85, t, 1.05, stone, { faces: "NST" });
  for (const e of [-1, 1]) n.box(Math.min(e * r, e * R), -t, 1.05, Math.max(e * r, e * R), t, H, bronze, { faces: "NSEW" });
  for (let k = 0; k < N; k++) {
    const [a, b, c, d] = [P(r, k), P(R, k), P(R, k + 1), P(r, k + 1)], f = ([x, h], y) => [x, y, h];
    n.sheet(f(a, -t), f(b, -t), f(c, -t), f(d, -t), bronze); n.sheet(f(b, t), f(a, t), f(d, t), f(c, t), bronze); n.sheet(f(b, -t), f(b, t), f(c, t), f(c, -t), bronze); n.sheet(f(a, t), f(a, -t), f(d, -t), f(d, t), bronze);
  }
}

// 2층: 보이드를 두른 회랑
function upstairs(n) {
  const X = 17, S = 6, ring = [[0, S], [X, S], [X, REAR], [-X, REAR], [-X, S], [0, S], [0, 17], ...[...VOID].reverse(), [0, 17]], box = box4(-X, S, X, REAR), room = n.room("2층 패션", ring, { floor: F2, high: TOP - F2 + 0.8, dark: true });
  n.flat(box, F2, marble, { holes: [VOID], step: 2.2 });
  const well = VOID.map(([x, y]) => [x * 0.86, 28 + (y - 28) * 0.88]); // 천장에도 보이드를 닮은 우묵한 자리가 있다
  n.flat(box, TOP, white, { down: true, holes: [well], step: 2.4 });
  well.forEach((a, i) => { const b = well[(i + 1) % well.length]; n.sheet([...b, TOP], [...a, TOP], [...a, TOP + 0.14], [...b, TOP + 0.14], dentil); n.sheet([...b, TOP + 0.14], [...a, TOP + 0.14], [...a, TOP + 0.75], [...b, TOP + 0.75], bright); });
  n.flat(well, TOP + 0.75, skin("#F3EFE6", "tile", { size: 1.5, emit: 0.3 }), { down: true, step: 2.4 });
  n.round(box, F2, TOP, ivory);
  for (const [x, y] of [[-13, 10], [-4.5, 11], [4.5, 11], [13, 10], [-13, 20], [13, 20], [-13, 30], [13, 30], [-13, 40], [-4.5, 41.5], [4.5, 41.5], [13, 40]]) n.lamp(x, y, TOP - 0.01, { wide: 2.4, deep: 0.5, power: 7, warm: 0.45 });
  for (const y of [21, 28, 35]) n.lamp(0, y, TOP + 0.6, { wide: 4, deep: 3, power: 26, warm: 0.4, show: false });
  const rows = [["핸드백", "#2B2A2C"], ["여성 의류", "#6A5140"], ["구두", "#8C2F33"], ["시계·보석", "#23304A"], ["가죽 소품", "#4B5B4C"]];
  rows.forEach(([name, hex], i) => { for (const e of [-1, 1]) n.put(e * X, S + 3.8 + i * 7.6, F2, e * 90, () => window2(n, rows[(i + (e > 0 ? 0 : 2)) % 5][0], rows[(i + (e > 0 ? 0 : 2)) % 5][1], 7.6, i / 5)); if (i < 4) { const x = -X + 4.25 + i * 8.5; n.put(-x, REAR, F2, 180, () => window2(n, name, hex, 8.5, i / 4)); n.put(x, S, F2, 0, () => window2(n, rows[4 - i][0], rows[4 - i][1], 8.5, i / 4)); } });
  for (const [R, h] of [[2.9, 8.6], [2, 9.3]]) { n.lathe(0, 23, [[R, h], [R + 0.03, h], [R + 0.03, h + 0.16], [R, h + 0.16]], gold, { n: 28 }); n.lathe(0, 23, [[R - 0.1, h - 0.3], [R, h - 0.3], [R, h], [R - 0.1, h]], warm, { n: 28 }); for (let k = 0; k < 4; k++) { const t = (k * Math.PI) / 2 + 0.4; n.rod([Math.cos(t) * R, 23 + Math.sin(t) * R, h + 0.16], [Math.cos(t) * R * 0.6, 23 + Math.sin(t) * R * 0.6, TOP + 0.75], 0.008, gold, { n: 4, cap: false }); } } // 보이드에 매단 고리 등
  return room;
}

// ── 매장 ────────────────────────────────────────────────────

const LOOKS = { // 벽, 바닥, 간판, 글자, 진열장
  noir: { wall: "#26262A", floor: ["#1E1E21", "marble"], sign: "#151517", ink: "#F3E6CC", case_: "#1B1B1E" },
  walnut: { wall: "#7B4A2E", floor: ["#C9B8A2", "tile"], sign: "#5D3520", ink: "#F6E3BE", case_: "#8A5434" },
  cream: { wall: "#EADFCB", floor: ["#E5D9C6", "marble"], sign: "#E9DEC8", ink: "#6A5334", case_: "#F2EADA" },
  green: { wall: "#5E7A66", floor: ["#D8D2C4", "tile"], sign: "#3F5B4A", ink: "#F2EBD6", case_: "#496554" },
  blush: { wall: "#D9B3A8", floor: ["#EFE4DC", "marble"], sign: "#C99A8E", ink: "#FFF6EE", case_: "#E7CCC3" },
  navy: { wall: "#27324A", floor: ["#CFC8BC", "marble"], sign: "#1D2740", ink: "#E9D9B4", case_: "#2E3B58" },
};
const goods = (seed) => skin("#FFFFFF", "books", { seed, gloss: 0.3 });

// 벽을 따라 늘어선 매장 하나. 등이 y=0, 앞은 +y. 앞쪽에 간판을 두른 보가 있고 그 위에 아치 창 셋
function shop(n, name, look, { wide = 8.6, deep = WIDE - SIDE, seed = 0.3, arches = true } = {}) {
  const k = LOOKS[look], W = wide / 2, p = 0.32, wall = skin(k.wall, look === "walnut" ? "grain" : "plain", { gloss: 0.25 }), sign = skin(k.sign, "plain", { gloss: 0.4 }), box = skin(k.case_, look === "walnut" ? "grain" : "plain", { gloss: 0.45 }), low = 3.05, band = 4.15;
  n.flat(box4(-W, 0, W, deep), 0.004, skin(k.floor[0], k.floor[1], { gloss: 0.7, size: 0.6 }), { step: 3 });
  n.flat(box4(-W, 0, W, deep - 0.3), low + 0.25, white, { down: true, step: 4 });
  n.wall([-W + p, 0], [W - p, 0], 0, low + 0.25, wall, [], { step: 3 });
  for (const e of [-1, 1]) { const x = e * (W - p); if (e < 0) n.wall([x, deep - 0.3], [x, 0], 0, low + 0.25, wall, [], { step: 3 }); else n.wall([x, 0], [x, deep - 0.3], 0, low + 0.25, wall, [], { step: 3 }); }
  for (const e of [-1, 1]) { const a = Math.min(e * W, e * (W - p - 0.12)), b = Math.max(e * W, e * (W - p - 0.12)); n.box(a, deep - 0.42, 0, b, deep + 0.1, low, ivory, { faces: "NEW", stop: true }); n.box(a - 0.05, deep - 0.45, 0, b + 0.05, deep + 0.15, 0.5, trim, { faces: "NEWT" }); n.box(a - 0.05, deep - 0.45, low - 0.22, b + 0.05, deep + 0.16, low, trim, { faces: "NEWB" }); }
  n.box(-W, deep - 0.3, low, W, deep + 0.06, band, sign, { faces: "NSB" }); n.box(-W, deep - 0.05, band, W, deep + 0.2, band + 0.16, trim, { faces: "NTB" }); n.sheet([W, deep + 0.065, low + 0.02], [-W, deep + 0.065, low + 0.02], [-W, deep + 0.065, low + 0.07], [W, deep + 0.065, low + 0.07], gold);
  n.sign(0, deep + 0.075, (low + band) / 2 + 0.02, 2.6, 0.5, name, { ink: k.ink, glow: 0.6, weight: 600 });
  n.wall([-W, deep], [W, deep], band + 0.16, HI, ivory, [], { step: 3 });
  if (arches) for (const x of [-2.8, 0, 2.8]) n.put(x, deep, band + 0.3, 0, () => fan(n));
  // 뒷벽의 불 켠 진열장 셋
  for (const x of [-W * 0.6, 0, W * 0.6]) { const w = W * 0.25; n.box(x - w - 0.06, 0, 0.4, x + w + 0.06, 0.06, 2.75, box, { faces: "NEWTB" }); n.sheet([x + w, 0.065, 0.5], [x - w, 0.065, 0.5], [x - w, 0.065, 2.65], [x + w, 0.065, 2.65], warm); for (let j = 0; j < 4; j++) { const h = 0.55 + j * 0.53; n.box(x - w, 0.065, h, x + w, 0.32, h + 0.03, box, { faces: "NTB" }); n.box(x - w * 0.9, 0.1, h + 0.03, x + w * 0.9, 0.24, h + (j % 2 ? 0.24 : 0.32), goods(seed + j * 0.13), { faces: "NT" }); } }
  n.stop(box4(-W, 0, W, 0.34), 2.7);
  for (const x of [-W * 0.45, W * 0.45]) n.put(x, deep * 0.52, 0, 0, () => showcase(n, 2.1, 0.75, box, seed));
  n.lamp(0, deep * 0.5, low + 0.24, { wide: wide * 0.5, deep: 0.3, power: 4.5, warm: 0.6 });
}
// 유리 진열장: 밑은 겉감, 위는 유리 상자와 작은 물건
function showcase(n, w, d, s, seed) {
  const a = w / 2, b = d / 2; n.box(-a, -b, 0, a, b, 0.72, s, { faces: "NSEW" }); n.box(-a, -b, 0.72, a, b, 0.75, warm, { faces: "T" });
  n.box(-a * 0.85, -b * 0.5, 0.75, a * 0.85, b * 0.3, 0.86, goods(seed), { faces: "NSTEW" });
  for (const [p, q] of [[[-a, b], [a, b]], [[-a, -b], [a, -b]]]) n.clear(p, q, 0.75, 1.02); n.sheet([-a, -b, 1.02], [a, -b, 1.02], [a, b, 1.02], [-a, b, 1.02], skin("#A9BDBB", "plain", { gloss: 1 }), { heap: n.glass });
  for (const e of [-1, 1]) n.box(-a, e * b - 0.012, 1.01, a, e * b + 0.012, 1.035, gold, { faces: "NSTB" });
  n.stop(box4(-a, -b, a, b), 1.03); n.hide(-a, -b, 0, a, b, 0.72);
}
// 벽 위쪽의 부채꼴 아치 창
function fan(n) {
  const N = 6, r = 0.92, R = 1.06, P = (q, k, y) => { const t = Math.PI * (k / N); return [Math.cos(t) * q, y, Math.sin(t) * q]; }, glass = skin("#4B5052", "metal", { gloss: 0.5 }), o = [0, 0.012, 0];
  for (let k = 0; k < N; k++) { n.sheet(o, P(r, k + 1, 0.012), P(r, k + 1, 0.012), P(r, k, 0.012), glass); }
  for (let k = 0; k < N; k++) { n.sheet(P(R, k, 0.06), P(r, k, 0.06), P(r, k + 1, 0.06), P(R, k + 1, 0.06), trim); n.sheet(P(r, k, 0.06), P(r, k, 0), P(r, k + 1, 0), P(r, k + 1, 0.06), trim); }
  for (let k = 1; k < 4; k++) { const t = (Math.PI * k) / 4; n.rod([0, 0.03, 0], [Math.cos(t) * r, 0.03, Math.sin(t) * r], 0.014, trim, { n: 4, cap: false }); }
}

// ── 통로의 화장품 계산대 ────────────────────────────────────

// ㄷ자 계산대와 불 켠 뒷판. 가운데가 원점이고 앞은 +y
function counter(n, name, hex, { w = 4.2, d = 2.6, ink = "#4B3B26", seed = 0.4, ribs = false } = {}) {
  const a = w / 2, b = d / 2, s = skin(hex, ribs ? "ribs" : "plain", { gloss: 0.4 }), top = skin("#F4F0E8", "marble", { gloss: 0.7, size: 1.1 }), slab = (x0, y0, x1, y1) => { n.box(x0 + 0.05, y0 + 0.05, 0, x1 - 0.05, y1 - 0.05, 0.1, black, { faces: "NSEW" }); n.box(x0, y0, 0.1, x1, y1, 0.92, s, { faces: "NSEW" }); n.box(x0 - 0.03, y0 - 0.03, 0.92, x1 + 0.03, y1 + 0.03, 0.97, top, { faces: "NSEWT" }); };
  slab(-a, b - 0.62, a, b); slab(-a, -b + 0.4, -a + 0.55, b - 0.62); slab(a - 0.55, -b + 0.4, a, b - 0.62);
  for (const x of [-a * 0.5, a * 0.5]) { n.sheet([x + a * 0.38, b + 0.004, 0.3], [x - a * 0.38, b + 0.004, 0.3], [x - a * 0.38, b + 0.004, 0.78], [x + a * 0.38, b + 0.004, 0.78], warm); n.box(x - a * 0.34, b + 0.004, 0.3, x + a * 0.34, b + 0.03, 0.5, goods(seed + x), { faces: "NTEW" }); } // 앞판의 불 켠 칸
  n.box(-a * 0.86, b - 0.42, 0.97, a * 0.86, b - 0.2, 1.08, goods(seed), { faces: "NSTEW" }); for (const e of [-1, 1]) n.box(e * (a - 0.28) - 0.1, -b + 0.6, 0.97, e * (a - 0.28) + 0.1, b - 0.8, 1.12, goods(seed + 0.3), { faces: "NSTEW" });
  for (const x of [-a * 0.62, 0, a * 0.62]) { n.rod([x, b - 0.52, 0.97], [x, b - 0.52, 1.18], 0.012, gold, { n: 5, cap: false }); n.sheet([x + 0.13, b - 0.5, 1.12], [x - 0.13, b - 0.5, 1.12], [x - 0.13, b - 0.54, 1.44], [x + 0.13, b - 0.54, 1.44], rail); n.sheet([x - 0.13, b - 0.51, 1.12], [x + 0.13, b - 0.51, 1.12], [x + 0.13, b - 0.55, 1.44], [x - 0.13, b - 0.55, 1.44], s); } // 거울
  n.box(-a, -b, 0, a, -b + 0.36, 2.25, s, { faces: "NSEWT" }); n.box(-a - 0.04, -b - 0.04, 2.25, a + 0.04, -b + 0.4, 2.33, gold, { faces: "NSEWTB" });
  for (const e of [-1, 1]) n.sheet([e * a * 0.52 + a * 0.36, -b + 0.365, 1.02], [e * a * 0.52 - a * 0.36, -b + 0.365, 1.02], [e * a * 0.52 - a * 0.36, -b + 0.365, 1.78], [e * a * 0.52 + a * 0.36, -b + 0.365, 1.78], warm);
  for (const h of [1.05, 1.42]) n.box(-a * 0.86, -b + 0.36, h, a * 0.86, -b + 0.52, h + 0.22, goods(seed + h), { faces: "NTEW" });
  n.sign(0, -b + 0.37, 2.02, 1.3, 0.25, name, { ink, glow: 0.3 });
  n.put(0, -b - 0.004, 0, 180, () => { n.sheet([a * 0.8, 0, 0.55], [-a * 0.8, 0, 0.55], [-a * 0.8, 0, 1.95], [a * 0.8, 0, 1.95], skin("#FFF3E4", "plain", { emit: 0.45 })); n.sheet([a * 0.74, 0.004, 0.6], [-a * 0.74, 0.004, 0.6], [-a * 0.74, 0.004, 1.9], [a * 0.74, 0.004, 1.9], skin(tint(hex, 0.35), "art", { seed, emit: 0.2 })); });
  for (const x of [-a * 0.4, a * 0.4]) { n.lathe(x, b + 0.45, [[0.17, 0], [0.17, 0.02], [0.025, 0.05], [0.025, 0.56]], gold, { n: 8 }); n.lathe(x, b + 0.45, [[0.17, 0.56], [0.18, 0.62], [0, 0.64]], skin("#EDE3D3", "cloth"), { n: 10 }); }
  n.stop(box4(-a, -b, a, b), 1.4); n.hide(-a, -b, 0, a, -b + 0.36, 2.3); n.hide(-a, b - 0.62, 0, a, b, 0.92);
}

// 기둥 위에서 늘어뜨린 천: 남색에서 산호색으로 물든다
function banner(n) {
  const c = ["#1F2A52", "#2C3260", "#5A3F66", "#9A5662", "#D9775E", "#E88F6C"]; c.forEach((hex, i) => { const h = 4.7 - i * 0.42, s = skin(hex, "cloth"); n.sheet([0.36, 0.02, h - 0.42], [-0.36, 0.02, h - 0.42], [-0.36, 0.02, h], [0.36, 0.02, h], s); });
  n.rod([-0.42, 0, 4.72], [0.42, 0, 4.72], 0.018, gold, { n: 5 }); n.sign(0, 0.026, 4.2, 0.6, 0.18, "BEAUTY", { ink: "#F4E9DA", weight: 400 });
}

// 북쪽 문 양옆의 벽: 불 켠 광고판과 쇼핑백 모양의 안내대
function front(n) {
  for (const e of [-1, 1]) for (const [x, seed] of [[7.6, 0.15], [11.4, 0.55], [15.2, 0.8]]) n.put(e * x, 0.25, 0, 0, () => { n.box(-1.5, 0, 0.5, 1.5, 0.08, 3.6, gold, { faces: "NEWTB" }); n.sheet([1.42, 0.085, 0.58], [-1.42, 0.085, 0.58], [-1.42, 0.085, 3.52], [1.42, 0.085, 3.52], skin(e > 0 ? "#E9C9B8" : "#C9D3DC", "art", { seed, emit: 0.35 })); n.box(-1.6, 0, 4.1, 1.6, 0.1, 4.3, trim, { faces: "NEWTB" }); });
  n.put(0, 0.26, 0, 0, () => { n.sign(0, 0.02, 5.1, 4.4, 0.5, "신세계백화점 강남점", { ink: "#8A6A3C", weight: 700 }); });
  n.put(-6.2, 5.6, 0, -58, () => { D.reception(n, { wide: 2.6, deep: 0.7, hex: "#C9A877", top: "#F1ECE2" }); n.sign(0, 0.72, 0.62, 1.1, 0.22, "안내", { ink: "#4A3820" }); });
  n.put(6.6, 5.2, 0, 50, () => { n.box(-0.42, -0.06, 0, 0.42, 0.06, 1.95, black, { stop: true }); n.sheet([0.36, 0.062, 0.6], [-0.36, 0.062, 0.6], [-0.36, 0.062, 1.88], [0.36, 0.062, 1.88], skin("#28415E", "screen", { emit: 0.35 })); ["층별 안내", "2F 여성 패션", "1F 화장품·보석", "B1 식품관", "↑ 에스컬레이터"].forEach((t, i) => n.sign(0, 0.066, 1.74 - i * 0.24, 0.62, i ? 0.11 : 0.15, t, { ink: "#F4F1E8", glow: 0.8 })); });
}

// 2층의 매장 얼굴: 어두운 틀 안의 불 켠 진열창과 가방 몇 개
function window2(n, name, hex, wide, seed) {
  const W = wide / 2 - 0.35, s = skin(hex, "plain", { gloss: 0.4 }); n.box(-wide / 2, 0, 0, -W, 0.3, 3.7, ivory, { faces: "NE" }); n.box(W, 0, 0, wide / 2, 0.3, 3.7, ivory, { faces: "NW" });
  n.box(-W, 0, 2.95, W, 0.22, 3.7, s, { faces: "NB" }); n.box(-W, 0, 0, W, 0.2, 0.35, s, { faces: "NT" }); n.sheet([W, 0.02, 0.35], [-W, 0.02, 0.35], [-W, 0.02, 2.95], [W, 0.02, 2.95], skin("#FFE9CC", "plain", { emit: 0.5 }));
  for (const h of [1.1, 1.75, 2.35]) { n.box(-W * 0.9, 0.02, h, W * 0.9, 0.2, h + 0.03, gold, { faces: "NTB" }); for (let i = 0; i < 6; i++) { const x = -W * 0.75 + (i * W * 1.5) / 5, c = ["#3A2A22", "#B9553C", "#D9C3A0", "#22252B", "#8C6A4A", "#5D6B55"][(i + Math.round(seed * 10) + Math.round(h * 2)) % 6]; n.box(x - 0.15, 0.04, h + 0.03, x + 0.15, 0.17, h + 0.24, skin(c, "plain", { gloss: 0.5 }), { faces: "NTEW" }); } }
  n.clear([W, 0.21], [-W, 0.21], 0.35, 2.95); n.sign(0, 0.235, 3.32, 1.34, 0.32, name, { ink: "#F6EAD2", glow: 0.5 }); n.stop(box4(-wide / 2, 0, wide / 2, 0.3), 3);
}
