// 서울역의 안: 광장 쪽 문을 지나 계단과 에스컬레이터를 오르면 선로 위에 활처럼 휘어 앉은 맞이방이다.
// 높은 유리벽과 은빛 관을 엮은 트러스 지붕, 여러 관을 묶은 기둥, 파란 띠의 표 사는 곳, 열차 안내 전광판, 난간이 휘어 도는 위층 맞이방과 나무 의자는 공개된 사진의 모습을 따랐다.
import { dice, skin } from "./tour-nook.js?v=20261227inside3";
import * as D from "./tour-decor.js?v=20261227inside3";

// 겉모습(tour-site-station.js의 station)은 가운데 [2.5, 73.2]를 두른 반지름 131~167, 각 236~306도의 활꼴. 문은 306도 끝벽의 [반지름 148.1]
export const SITE = {
  name: "서울역", short: "서울역", at: [-1967.84, 5321.27], n: [0.809, 0.5878], h: 12.4, wide: 9, tall: 3.4,
  sure: "선로 위에 휘어 앉은 맞이방, 높은 유리벽과 은빛 관 트러스 지붕, 묶음 기둥, 유리벽 밑의 표 사는 곳과 전광판, 위층 맞이방의 유리 난간과 나무 의자는 공개된 사진을 따랐다. 크기는 겉모습에 맞췄고 가게와 문의 자리, 계단은 어림. 전광판에는 시각을 적지 않았다",
};

const RD = 148.1, OUT = 166.2, IN = 131.8, F0 = 9, F1 = 50, UP = 6.6, DEEP = 141.2, TOP = UP + 4.9, G0 = 17; // 문의 반지름, 바깥벽과 안벽, 큰 바닥이 시작하고 끝나는 각, 큰 바닥 높이, 위층의 앞끝과 높이와 첫 각
const P = (r, f) => { const t = (f * Math.PI) / 180; return [RD - r * Math.cos(t), r * Math.sin(t)]; }, roof = (r) => 23.6 - ((r - 146) / 28) ** 2 * 4.6 + 0.2, bow = (r, a, b, k = Math.max(1, Math.round((b - a) / 2.5))) => Array.from({ length: k + 1 }, (_, i) => P(r, a + ((b - a) * i) / k)), band = (r0, r1, a, b, k) => [...bow(r0, a, b, k), ...bow(r1, a, b, k).reverse()]; // band: 바깥 r0, 안 r1

const granite = skin("#A29D92", "tile", { size: 0.9, gloss: 0.6 }), line = skin("#A98B66", "tile", { size: 0.45, gloss: 0.4 }), wallS = skin("#A9A69B", "tile", { size: 1.2, gloss: 0.2 }), white = skin("#E6E8E6", "metal", { gloss: 0.4 }), pipe = skin("#C6CAC6", "metal", { gloss: 0.5 }), deckS = skin("#7C8383", "metal"), blue = skin("#1D3F8F", "plain", { gloss: 0.4 }), black = skin("#17191C", "plain", { gloss: 0.6 }), dark = skin("#2C3033", "metal", { gloss: 0.4 }), wood = skin("#B07B4A", "grain", { gloss: 0.4 }), lit = skin("#FFE9C4", "plain", { emit: 0.5 }), cool = skin("#E8F1FA", "plain", { emit: 0.55 }), yellow = skin("#E5B62C"), steel = skin("#B9BEC0", "metal", { gloss: 0.7 });

const front = (n, x0, x1, l, h, y, s, m) => n.sheet([x1, y, l], [x0, y, l], [x0, y, h], [x1, y, h], s, m); // +y를 보는 네모
// 활꼴 벽: side 1이면 가운데(안쪽)를, -1이면 바깥쪽을 본다
function curve(n, r, a, b, low, high, s, { side = 1, k = Math.max(1, Math.round((b - a) / 2.5)), stop = false } = {}) { const p = bow(r, a, b, k); for (let i = 0; i < k; i++) { const [u, v] = side > 0 ? [p[i + 1], p[i]] : [p[i], p[i + 1]], h = typeof high === "function" ? high(r) : high; stop ? n.wall(u, v, low, h, s, [], { step: 6 }) : n.sheet([...v, low], [...u, low], [...u, h], [...v, h], s); } }
// 활꼴 바닥
function floor(n, r0, r1, a, b, h, s, { down = false, k = Math.max(1, Math.round((b - a) / 2)), m = Math.max(1, Math.round((r0 - r1) / 5)) } = {}) { const g = Array.from({ length: k + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => { const p = P(r0 + ((r1 - r0) * j) / m, a + ((b - a) * i) / k), z = typeof h === "function" ? h(r0 + ((r1 - r0) * j) / m) : h; return n.dot([...p, z], [0, 0, down ? -1 : 1], p[0], p[1], s); })); for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) { const q = [g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]]; down ? n.heap.quad(q[3], q[2], q[1], q[0]) : n.heap.quad(...q); } }
const on = (n, r, f, h, turn, run) => { const [x, y] = P(r, f); n.put(x, y, h, turn - f, run); }; // turn 0이면 +y가 안으로 더 들어가는 쪽, 90이면 바깥벽 쪽, -90이면 안벽 쪽

export function build(n) {
  n.step = 5;
  n.room("서울역 맞이방", [...bow(IN, 0, F1, 14), ...bow(OUT, 0, F1, 14).reverse()], { high: 23, dark: true });
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 8.6, tall: 3.3, face: [SITE.wide, SITE.tall] });
  shell(n); face(n); climb(n); truss(n); tickets(n); boards(n); lounge(n); below(n); tracks(n); seats(n);
  return n.in(0);
}

function shell(n) {
  floor(n, OUT, IN, 0, F0, 0, granite); floor(n, OUT, IN, F0, F1, UP, granite); n.deck(band(OUT + 0.3, IN - 0.3, F0, F1 + 0.2, 16), UP); floor(n, 149.2, 148.8, F0 + 1, F1, UP + 0.006, line); floor(n, 157.4, 157.1, F0 + 1, F1, UP + 0.006, yellow);
  curve(n, OUT, 0, F0, 0, 6.9, wallS, { stop: true }); curve(n, OUT, F0, 26, UP, UP + 4.6, wallS, { stop: true }); curve(n, OUT, F1 / 9, F0, 6.9, UP + 4.6, wallS, { stop: true }); curve(n, OUT, 26, F1, UP, UP + 0.35, dark); for (let i = 0; i < 10; i++) n.bar(P(OUT, 26 + (i + 1) * 2.4), P(OUT, 26 + i * 2.4), UP, UP + 12); curve(n, IN, 0, F1, 0, () => 22.6, wallS, { side: -1, stop: true });
  // 큰 유리벽: 바깥쪽을 두르고, 표 사는 곳 위와 난간 밑까지
  for (let i = 0; i < 9; i++) { const a = (i * F1) / 9, b = ((i + 1) * F1) / 9, low = b <= F0 ? 6.9 : b < 27 ? UP + 4.6 : UP + 0.35; n.pane(P(OUT, b), P(OUT, a), low, 21, { panes: 4, sky: 0.55 }); const q = bow(OUT - 0.12, a, b, 4); q.forEach((p, k) => k && n.rod([...p, low], [...p, roof(OUT)], k === 4 ? 0.16 : 0.07, white, { n: k === 4 ? 7 : 4, cap: false })); for (const h of [low, low + 2.6, 11.2, 13.8, 16.4, 19, 21]) if (h >= low) for (let k = 0; k < 4; k++) n.rod([...q[k], h], [...q[k + 1], h], h === low ? 0.14 : 0.06, white, { n: 4, cap: false }); }
  // 안쪽 끝의 막음벽
  const a = P(OUT, F1), b = P(IN, F1); n.wall(b, a, UP, 19, wallS, [], { step: 6 }); const K = 6; for (let i = 0; i < K; i++) { const r = OUT + ((IN - OUT) * i) / K, q = OUT + ((IN - OUT) * (i + 1)) / K; n.sheet([...P(q, F1), 19], [...P(r, F1), 19], [...P(r, F1), roof(r)], [...P(q, F1), roof(q)], wallS); }
  on(n, 152, F1 - 0.15, UP, 180, () => { n.box(-7, 0, 0, 7, 0.3, 4.4, blue, { faces: "NEWT" }); for (const x of [-4.4, 0, 4.4]) { front(n, x - 1.7, x + 1.7, 0, 3, 0.32, cool); n.rod([x, 0.36, 0], [x, 0.36, 3], 0.05, white, { n: 4 }); } n.sign(0, 0.32, 3.7, 9, 0.8, "서부역 · 공항철도 방면", { ink: "#FFFFFF", weight: 800 }); });
}
// 광장 쪽 끝벽: 아래는 문, 위는 지붕까지 유리
function face(n) {
  const x0 = RD - OUT, x1 = RD - IN, g = 4.5, T = 3.4; n.wall([x0, 0.3], [x1, 0.3], 0, 6.9, wallS, [[-x0 - g, -x0 + g, 0, T]]); for (const e of [-1, 1]) { const q = [[e * g, 0], [e * g, 0.3]], [a, b] = e > 0 ? q : [q[1], q[0]]; n.sheet([...a, 0], [...b, 0], [...b, T], [...a, T], white); n.bar(...q, 0, T); } n.flat([[-g, 0], [g, 0], [g, 0.4], [-g, 0.4]], 0.004, dark); n.sheet([-g, 0.3, T], [g, 0.3, T], [g, 0, T], [-g, 0, T], white); n.box(-g - 0.4, 0.3, T, g + 0.4, 0.55, T + 0.9, blue, { faces: "NEWTB" }); n.sign(0, 0.57, T + 0.46, 7, 0.6, "나가는 곳 · 서울역 광장", { ink: "#FFFFFF", weight: 800 });
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) if (Math.abs(x) > 3) n.box(x - 0.06, 0.1, 0, x + 0.06, 0.22, T, steel, { faces: "NSEW" });
  n.pane([x0, 0.15], [x1, 0.15], 6.9, 19.4, { panes: 8, sky: 0.55 }); for (let i = 0; i <= 12; i++) { const x = x0 + ((x1 - x0) * i) / 12, r = RD - x; n.rod([x, 0.3, 6.9], [x, 0.3, roof(r)], i % 3 ? 0.07 : 0.17, white, { n: i % 3 ? 4 : 7, cap: false }); if (i) { const p = x - (x1 - x0) / 12; n.sheet([x, 0.2, 19.4], [p, 0.2, 19.4], [p, 0.2, roof(RD - p)], [x, 0.2, roof(r)], deckS); } } for (const h of [6.9, 9.4, 11.9, 14.4, 16.9, 19.4]) n.rod([x0, 0.3, h], [x1, 0.3, h], h === 6.9 ? 0.2 : 0.07, white, { n: 5, cap: false });
  n.pane([-g, 0.05], [g, 0.05], 0.05, T - 0.1, { glass: false, panes: 4 }); n.box(x0, 0.3, 6.7, x1, 1.1, 6.95, white, { faces: "NTB" });
}

// 광장 높이에서 큰 바닥으로 오르는 계단과 에스컬레이터
function climb(n) {
  const long = UP * 1.75 + 2.4; on(n, RD, F0, 0, 0, () => { n.put(0, -12, 0, 0, () => { D.stairs(n, { wide: 6, count: 40, up: UP / 40, deep: 0.3, skinOf: skin("#BDB8AC", "stone", { gloss: 0.35 }) }); for (const e of [-1, 1]) { const q = [[e * 3, 0, 0], [e * 3, 12, 0], [e * 3, 12, UP], [e * 3, 0, 0.1]]; e > 0 ? n.sheet(...q, wallS) : n.sheet(q[1], q[0], q[3], q[2], wallS); } }); for (const x of [-5.4, 5.4]) n.put(x, -long, 0, 0, () => D.escalator(n, { wide: 1.1, rise: UP, long })); });
  // 큰 바닥의 앞끝: 밑의 벽과 위의 난간
  const at = (r) => P(r, F0), cut = [OUT, RD + 6.4, RD - 6.4, IN]; n.sheet([...at(OUT), 0], [...at(IN), 0], [...at(IN), UP], [...at(OUT), UP], wallS); const lip = (r) => { const [x, y] = at(r); return [x, y - 0.03]; }; n.sheet([...lip(OUT), UP - 0.9], [...lip(IN), UP - 0.9], [...lip(IN), UP], [...lip(OUT), UP], blue); for (const [a, b] of [[cut[0], cut[1]], [cut[2], cut[3]]]) { n.bar(at(a), at(b), 0, UP + 1.15); guard(n, [at(a), at(b)], UP); } n.bar(at(cut[1]), at(cut[2]), 0, UP - 1.2); // 계단과 에스컬레이터 사이로 큰 바닥 밑에 들어가지 못하게
  for (const [r, w] of [[RD + 4.2, 1], [RD - 4.2, 1]]) guard(n, [at(r + 0.45), at(r - 0.45)], UP);
  on(n, RD, F0, UP + 3.6, 180, () => { n.box(-5, -0.15, 0, 5, 0.15, 1, blue, { faces: "NSEWTB" }); n.sign(0, 0.17, 0.5, 9.4, 0.72, "↑ 맞이방 · 타는 곳 · 표 사는 곳", { ink: "#FFFFFF", weight: 800 }); for (const x of [-4.4, 4.4]) n.rod([x, 0, 1], [x, 0, 13], 0.04, pipe, { n: 4, cap: false }); });
  for (const [r, w, s] of [[160, "물품 보관함", "#D9A62E"], [137, "관광 안내", "#2E7F6A"]]) on(n, r, F0, 0, 180, () => { n.box(-5, 0, 0, 5, 0.3, 3.2, skin(s), { faces: "NEWT" }); for (let i = 0; i < 6; i++) front(n, -4.6 + i * 1.55, -3.25 + i * 1.55, 0.2, 2.4, 0.32, i % 2 ? steel : white); n.sign(0, 0.33, 2.8, 5, 0.52, w, { ink: "#FFFFFF", weight: 800 }); });
}
function guard(n, line, h) { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; n.clear(a, b, h + 0.08, h + 1); n.rod([...a, h + 1.08], [...b, h + 1.08], 0.055, wood, { n: 6, cap: false }); n.rod([...a, h], [...a, h + 1.05], 0.03, steel, { n: 4, cap: false }); n.bar(a, b, h, h + 1.15); } n.rod([...line[line.length - 1], h], [...line[line.length - 1], h + 1.05], 0.03, steel, { n: 4, cap: false }); }

// 지붕: 은빛 골판과 관을 엮은 트러스, 네 관을 묶은 기둥이 가지를 벌려 받친다
function truss(n) {
  floor(n, OUT, IN, 0, F1, roof, deckS, { down: true, k: 20, m: 8 }); const rs = Array.from({ length: 9 }, (_, i) => OUT + ((IN - OUT) * i) / 8), low = (r) => roof(r) - 1.9 + Math.abs(r - 149) * 0.03;
  for (let k = 0; k <= 15; k++) { const f = 0.6 + (k * (F1 - 1.2)) / 15, top = rs.map((r) => [...P(r, f), roof(r) - 0.22]), bot = rs.slice(0, -1).map((r, i) => { const m = (r + rs[i + 1]) / 2; return [...P(m, f), low(m)]; }); for (let i = 0; i < 8; i++) { n.rod(top[i], top[i + 1], 0.16, pipe, { n: 5, cap: false }); n.rod(top[i], bot[i], 0.095, pipe, { n: 4, cap: false }); n.rod(bot[i], top[i + 1], 0.095, pipe, { n: 4, cap: false }); if (i < 7) n.rod(bot[i], bot[i + 1], 0.16, pipe, { n: 5, cap: false }); }
    if (k < 15) { const g = f + (F1 - 1.2) / 15, h = (f + g) / 2; for (const i of [1, 3, 5, 7]) { const m = (rs[i - 1] + rs[i]) / 2, a = [...P(m, f), low(m)], b = [...P(m, g), low(m)], c = [...P(m, h), roof(m) - 0.25]; n.rod(a, b, 0.09, pipe, { n: 4, cap: false }); n.rod(a, c, 0.06, pipe, { n: 4, cap: false }); n.rod(c, b, 0.06, pipe, { n: 4, cap: false }); } } }
  for (const f of [4.2, 12.8, 21, 29.2, 37.4, 45.6]) for (const r of f < F0 ? [159.5, 137] : [154.4, 146]) { const b = f < F0 ? 0 : UP; on(n, r, f, 0, 0, () => { for (const [x, y] of [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]]) { n.rod([x, y, b], [x, y, 16.4], 0.19, white, { n: 7, cap: false }); n.rod([x, y, 16.3], [x * 7.4, y * 9, low(r) + 0.1], 0.13, white, { n: 6, cap: false }); } for (const h of [b + 5.4, b + 8.4]) n.box(-0.62, -0.62, h, 0.62, 0.62, h + 0.14, white, { faces: "NSEWTB" }); if (f > F0 && r > 150) { n.box(-0.7, -0.7, b, 0.7, 0.7, b + 3.3, dark, { faces: "NSEW" }); for (const t of [0, 180]) n.put(0, 0, b, t, () => front(n, -0.58, 0.58, 0.5, 3, 0.72, skin(f % 3 > 1 ? "#7FB7D9" : "#E8C89A", "art", { seed: f / 60 + t / 720, emit: 0.2 }))); } n.stop([[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]], 16, b); }); }
  for (let k = 0; k < 9; k++) for (const r of [159, 148.5, 138]) n.lamp(...P(r, 3 + k * 5.5), 17.6, { wide: 0.9, deep: 0.9, power: 26, warm: 0.35 });
}

// 표 사는 곳: 유리벽 밑의 긴 창구, 파란 띠
function tickets(n) {
  const A = 11.5, B = 25; curve(n, OUT - 2.6, A, B, UP, UP + 1.05, skin("#D8D4CA", "marble", { gloss: 0.5 }), { stop: true }); floor(n, OUT - 2, OUT - 2.75, A, B, UP + 1.07, white, { m: 1 }); curve(n, OUT - 0.5, A, B, UP + 0.2, UP + 3, cool); curve(n, OUT - 2.7, A, B, UP + 3, UP + 3.85, blue); floor(n, OUT, OUT - 2.7, A, B, UP + 3, white, { down: true, m: 1 }); floor(n, OUT, OUT - 2.7, A, B, UP + 3.86, wallS, { m: 1 });
  for (const f of [A, B]) { const a = [...P(OUT, f)], b = [...P(OUT - 2.6, f)]; n.sheet([...a, UP], [...b, UP], [...b, UP + 3.85], [...a, UP + 3.85], wallS); n.sheet([...b, UP], [...a, UP], [...a, UP + 3.85], [...b, UP + 3.85], wallS); n.bar(a, b, UP, UP + 3.8); }
  for (let i = 0; i < 13; i++) { const f = A + 0.52 + i * 1.04; on(n, OUT - 2.6, f, UP, -90, () => { n.box(-0.05, -0.7, 1.05, 0.05, 0.02, 2.2, steel, { faces: "NEW" }); n.box(1.0, -0.62, 1.2, 1.5, -0.56, 1.56, black, { faces: "NSEWT" }); front(n, 0.5, 1.8, 3.05, 3.05 + 0.02, 0.12, lit); if (i % 2 === 0) n.box(0.75, 0.02, 2.35, 1.55, 0.06, 2.75, black, { faces: "NSEWTB" }); if (i % 2 === 0) n.sign(1.15, 0.07, 2.55, 0.4, 0.34, `${i / 2 + 1}`, { ink: "#FF6A3A", glow: 1.4, weight: 800 }); }); }
  for (const f of [14, 18.2, 22.4]) on(n, OUT - 2.72, f, UP, -90, () => { n.sign(0, 0, 3.43, 6.4, 0.6, "표 사는 곳  Tickets", { ink: "#FFFFFF", weight: 800 }); });
  // 줄 서는 띠
  for (let i = 0; i < 9; i++) { const f = A + 1.4 + i * 1.35, p = P(OUT - 5.2, f), q = P(OUT - 5.2, f + 1.35); n.lathe(...p, [[0.17, UP], [0.17, UP + 0.04], [0.03, UP + 0.06], [0.03, UP + 0.95], [0, UP + 0.97]], steel, { n: 7 }); if (i % 3 !== 2) for (const s of [[p, q], [q, p]]) n.sheet([...s[0], UP + 0.82], [...s[1], UP + 0.82], [...s[1], UP + 0.88], [...s[0], UP + 0.88], blue); }
  // 스스로 표를 사는 기계
  for (let i = 0; i < 5; i++) on(n, 160, 27.4 + i * 0.62, UP, -90, () => { n.box(-0.45, -0.6, 0, 0.45, 0, 1.75, white, { faces: "NSEWT", stop: true }); n.sheet([0.34, 0.012, 0.98], [-0.34, 0.012, 0.98], [-0.34, 0.012, 1.55], [0.34, 0.012, 1.55], skin("#3D7CC9", "screen", { emit: 0.6, seed: i / 7 })); n.box(-0.45, -0.6, 1.75, 0.45, 0.02, 2.05, blue, { faces: "NSEWT" }); });
}

// 열차 안내 전광판: 시각은 적지 않는다
function boards(n) {
  const rows = ["KTX        부산", "KTX        포항", "KTX        진주", "ITX-새마을     부산", "무궁화호      부산"]; const one = (r, f, turn, h, legs) => on(n, r, f, h, turn, () => { n.box(-2.7, -0.22, 0, 2.7, 0.22, 2.5, black, { faces: "NSEWTB" }); n.box(-2.8, -0.26, 2.5, 2.8, 0.26, 2.62, steel, { faces: "NSEWTB" }); for (const t of [0, 180]) n.put(0, 0, 0, t, () => { n.sign(0, 0.235, 2.22, 3.6, 0.38, "열차 출발 안내", { ink: "#7CFF6A", glow: 1.5, weight: 800 }); if (legs || !t) rows.forEach((a, i) => n.sign(0, 0.235, 1.78 - i * 0.36, 3.2, 0.3, a, { ink: i < 3 ? "#FF5A3C" : "#7CFF6A", glow: 1.5, weight: 700 })); }); if (legs) for (const x of [-1.6, 1.6]) { n.rod([x, 0, -h + UP], [x, 0, 0], 0.13, white, { n: 7, cap: false }); n.stop([[x - 0.2, -0.2], [x + 0.2, -0.2], [x + 0.2, 0.2], [x - 0.2, 0.2]], 0.1, -h + UP); } else for (const x of [-2, 2]) n.rod([x, 0, 2.6], [x, 0, 11], 0.05, pipe, { n: 4, cap: false }); });
  one(150, 15.6, 180, UP + 3, true); one(151, 33.4, 180, UP + 4.4, false);
  // 둥근 안내대와 지붕에서 내려온 깃발
  on(n, 149, 37.6, UP, 0, () => { n.lathe(0, 0, [[1.9, 0], [1.9, 1.02], [2.02, 1.04], [2.02, 1.1], [1.45, 1.1], [1.45, 0]], white, { n: 20 }); n.lathe(0, 0, [[1.92, 0.35], [1.92, 0.7]], blue, { n: 20 }); n.rod([0, 0, 0], [0, 0, 3.4], 0.12, white, { n: 8 }); n.lathe(0, 0, [[1.5, 3.1], [1.5, 3.7], [0, 3.72]], blue, { n: 20 }); n.lathe(0, 0, [[0, 3.1], [1.5, 3.1]], white, { n: 20 }); for (const t of [0, 90, 180, 270]) n.put(0, 0, 0, t, () => n.sign(0, 1.53, 3.4, 1.1, 0.46, "안내", { ink: "#FFFFFF", weight: 800 })); n.stop(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.628) * 2, Math.sin(i * 0.628) * 2]), 1.1); });
  ["#2F63B5", "#3E9C8F", "#D8A13A", "#B9474F"].forEach((c, i) => on(n, 159.6, 16.9 + i * 8.2, UP + 6.2, 0, () => { const s = skin(c, "cloth"); for (const t of [0, 180]) n.put(0, 0, 0, t, () => { front(n, -0.75, 0.75, 0, 3.4, 0.02, s); front(n, -0.75, 0.75, 0.3, 0.9, 0.03, white); }); n.rod([-0.85, 0, 3.4], [0.85, 0, 3.4], 0.04, pipe, { n: 5 }); for (const x of [-0.7, 0.7]) n.rod([x, 0, 3.4], [x, 0, 8.6], 0.015, dark, { n: 4, cap: false }); }));
  // 유리벽에 건 큰 화면
  for (const [f, c, k] of [[13.4, "#C64B7C", 0.2], [17.6, "#3B6FC4", 0.5], [21.8, "#D08A2E", 0.8]]) on(n, OUT - 0.3, f, UP + 5, -90, () => { n.box(-5.2, -0.1, 0, 5.2, 0.06, 2.7, black, { faces: "NEWTB" }); n.sheet([5.05, 0.08, 0.12], [-5.05, 0.08, 0.12], [-5.05, 0.08, 2.58], [5.05, 0.08, 2.58], skin(c, "art", { emit: 0.45, seed: k })); });
}

// 위층 맞이방: 안벽을 따라 떠 있고, 휘어 도는 유리 난간과 나무 의자
function lounge(n) {
  const E = G0 + 4.4, r = 143; floor(n, DEEP, IN, G0, F1, TOP, granite); floor(n, DEEP, IN, G0, F1, TOP - 0.7, white, { down: true }); curve(n, DEEP, G0, F1, TOP - 0.7, TOP, white, { side: -1 }); n.deck(band(DEEP, IN - 0.3, G0, F1, 14), TOP); const s = P(DEEP, G0), t = P(IN, G0); n.sheet([...t, TOP - 0.7], [...s, TOP - 0.7], [...s, TOP], [...t, TOP], white); guard(n, [t, s], TOP);
  // 에스컬레이터가 닿는 디딤판
  floor(n, r + 1, DEEP, E, E + 1.3, TOP, granite, { m: 1 }); floor(n, r + 1, DEEP, E, E + 1.3, TOP - 0.7, white, { down: true, m: 1 }); n.deck(band(r + 1, DEEP - 0.2, E - 0.1, E + 1.3, 2), TOP); curve(n, r + 1, E, E + 1.3, TOP - 0.7, TOP, white, { k: 1, side: -1 }); guard(n, [P(DEEP, E), P(DEEP, G0 + 2.2), s].reverse(), TOP); guard(n, [P(r + 1, E), P(r + 1, E + 1.3), P(DEEP, E + 1.3), ...bow(DEEP, E + 1.3, F1, 11).slice(1)], TOP);
  const rise = TOP - UP, long = rise * 1.75 + 2.4; on(n, r, E, UP, 0, () => n.put(0, -long, 0, 0, () => D.escalator(n, { wide: 1.1, rise, long })));
  for (let i = 0; i < 6; i++) on(n, 137.2, 25 + i * 4, TOP, 90, () => bench(n));
  for (let i = 0; i < 6; i++) on(n, 134.6, 23 + i * 4, TOP, 90, () => bench(n)); on(n, IN, 35, TOP, 90, () => { n.sign(0, 0.03, 4.6, 7, 0.9, "맞이방", { ink: "#1D3F8F", weight: 800 }); }); for (let i = 0; i < 6; i++) on(n, IN, 21.5 + i * 5.2, TOP, 90, () => { front(n, -4.4, 4.4, 0.4, 3, 0.04, i % 2 ? lit : cool); n.box(-4.6, 0, 3, 4.6, 0.5, 3.6, [blue, dark, skin("#7A4B2E")][i % 3], { faces: "NEWTB" }); n.sign(0, 0.52, 3.3, 3, 0.44, ["카페", "간식", "책방", "쉼터", "국수", "차"][i], { ink: "#FFFFFF", weight: 800 }); for (const x of [-4.4, -1.5, 1.5, 4.4]) n.box(x - 0.06, 0, 0, x + 0.06, 0.12, 3, dark, { faces: "NEW" }); });
}
function bench(n) { for (const y of [-0.42, 0.06]) n.box(-1.5, y, 0.42, 1.5, y + 0.36, 0.47, wood, { faces: "NSEWTB" }); n.box(-1.5, -0.04, 0.6, 1.5, 0.04, 0.85, wood, { faces: "NSEWTB" }); for (const x of [-1.1, 1.1]) { n.rod([x, -0.4, 0], [x, 0, 0.44], 0.03, steel, { n: 4, cap: false }); n.rod([x, 0.4, 0], [x, 0, 0.44], 0.03, steel, { n: 4, cap: false }); n.rod([x, 0, 0.44], [x, 0, 0.85], 0.03, steel, { n: 4, cap: false }); } n.stop([[-1.5, -0.45], [1.5, -0.45], [1.5, 0.45], [-1.5, 0.45]], 0.85); }

// 위층 밑의 가게
function below(n) {
  const names = ["편의점", "약국", "빵집", "커피", "도시락", "특산품", "책방"], hues = ["#2F7F5B", "#2C62A8", "#B06A2E", "#5B3A28", "#B8342E", "#7C6A2A", "#4C4F8A"]; for (let i = 0; i < 7; i++) { const f = 12.4 + i * 5.3; on(n, IN + 0.05, f, UP, 90, () => { const w = 5.6, k = skin(hues[i]); n.box(-w, 0, 0, w, 0.9, 4.1, wallS, { faces: "NEWT", step: 4 }); front(n, -w + 0.4, w - 0.4, 0.45, 2.9, 0.93, i % 2 ? cool : lit); front(n, -1, 1, 0, 2.7, 0.95, skin("#FFF3DC", "plain", { emit: 0.35 })); n.box(-w, 0.9, 3, w, 1.25, 3.85, k, { faces: "NEWTB" }); n.sign(0, 1.27, 3.42, 4.4, 0.62, names[i], { ink: "#FFFFFF", weight: 800 }); for (const x of [-w + 0.4, -3, -1, 1, 3, w - 0.4]) n.box(x - 0.05, 0.9, 0, x + 0.05, 1, 3, dark, { faces: "NEW" }); for (const x of [-4, -2, 2, 4]) n.box(x - 0.7, 1.3, 0, x + 0.7, 1.9, 0.9, [k, wood][Math.abs(x) >> 2], { faces: "NSEWT", stop: true }); n.stop([[-w, 0], [w, 0], [w, 1], [-w, 1]], 4); }); }
  for (let i = 0; i < 6; i++) n.lamp(...P(136.6, 20 + i * 5.4), TOP - 0.72, { wide: 1.6, deep: 0.5, power: 7, warm: 0.5 });
}

// 타는 곳으로 내려가는 문과 선로를 내려다보는 난간
function tracks(n) {
  for (const f of [31.4, 36.6, 41.8, 47]) on(n, OUT - 0.2, f, UP, -90, () => { n.box(-3.4, 0, 2.9, 3.4, 0.5, 3.9, blue, { faces: "NSEWTB" }); n.sign(0, 0.52, 3.4, 6.2, 0.7, "타는 곳  Platforms", { ink: "#FFFFFF", weight: 800 }); for (const x of [-3.3, 3.3]) n.box(x - 0.1, 0.05, 0, x + 0.1, 0.4, 2.9, white, { faces: "NSEW" }); for (const x of [-2.4, -0.8, 0.8, 2.4]) { n.box(x - 0.12, 1.2, 0, x + 0.12, 2.6, 0.95, steel, { faces: "NSEWT", stop: true }); n.box(x - 0.1, 1.22, 0.95, x + 0.1, 1.5, 1.05, skin("#4FD07A", "plain", { emit: 0.6 }), { faces: "NSEWT" }); } });
  guard(n, bow(OUT - 0.75, 26.4, F1 - 0.4, 9), UP);
}
function seats(n) { for (const [r, f] of [[153, 19], [153, 24.4], [148, 25.2], [153, 28.4], [153, 34], [148, 33.3], [153, 40], [148, 41.5], [153, 43]]) for (const d of [-1.7, 1.7]) on(n, r + d, f, UP, 0, () => bench(n)); const roll = dice(7); for (const [r, f] of [[156, 12.4], [141.8, 12.2], [156.4, 48.6], [147, 48.4]]) on(n, r, f, UP, roll() * 360, () => { n.lathe(0, 0, [[0.5, 0], [0.62, 0.7], [0.54, 0.7], [0, 0.62]], white, { n: 10 }); D.plant(n, 2.3, roll()); n.stop([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 1); }); }
