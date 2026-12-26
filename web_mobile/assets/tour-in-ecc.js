// 이화여대 ECC의 안: 땅을 가른 골짜기의 유리벽에 난 문으로 들어가면, 유리를 따라 길게 뻗은 로비에 흰 기둥과 들보가 줄지어 서고 층마다 난간 두른 복도가 겹친다.
// 유리벽의 고르지 않은 창살과 흰 날개, 흰 들보 사이의 붉은 물관, 세로살 난간, 유리 옆을 오르는 곧은 계단, 보라와 주황의 벽은 공개된 사진의 모습을 따랐다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside15";
import * as D from "./tour-decor.js?v=20261226inside15";

// 문은 겉모습(tour-site-seodaemun.js의 ecc)의 북서쪽 유리벽 [a 21, b 11], 두 날개 사이. 안의 x는 a - 21(언덕 쪽이 +), y는 b - 11
export const SITE = {
  name: "이화여대 ECC", short: "ECC", at: [-4196.61, 6108.45], n: [0.8111, -0.585], h: 28.47, wide: 1.86, tall: 2.9,
  sure: "실제: 골짜기를 따라 선 유리벽과 흰 날개, 흰 기둥과 들보, 붉은 물관, 세로살 난간의 복도, 유리 옆의 곧은 계단, 어두운 마루, 지붕의 뜰을 따라 기우는 천장(공개된 사진). 어림: 층 수(겉모습의 높이에 맞춰 넷 가운데 세 층만), 문의 자리와 번호, 가게와 방의 자리, 치수 전부",
};

const [L, R, A, B] = [-43, 29, 6, 16], [H1, H2] = [3.6, 7.2], [X1, X2] = [-24, 10]; // 양 끝, 트인 로비의 깊이, 뒷벽, 두 층의 높이와 시작
const top = (x) => Math.min(14.6, (14.6 * 1.55 * (x + 133)) / 224) - 4.43; // 지붕의 뜰을 따라 오르는 천장
const sill = (x) => Math.max(0.12, (x < 9 ? 0.012 * x : 0.108 + (x - 9) * 0.066) + 0.22); // 바깥 골짜기 바닥이 오르는 만큼 높아지는 턱
const white = skin("#C6C8C5", "plain", { gloss: 0.2 }), wall = skin("#B7B9B6", "plain", { gloss: 0.15 }), steel = skin("#A9AFB1", "metal", { gloss: 0.45 }), darkSteel = skin("#3C4144", "metal", { gloss: 0.5 }), paving = skin("#7F8285", "stone", { gloss: 0.45, size: 1.2 }), plank = skin("#4B3226", "plank", { gloss: 0.55 }), slat = skin("#5C6063", "metal", { gloss: 0.35, size: 1.2 }), pipe = skin("#B5382E", "plain", { gloss: 0.4 }), plum = skin("#8E6C8C", "tile", { gloss: 0.4, size: 0.6 }), orange = skin("#C4672E", "plain", { gloss: 0.3 }), glow = skin("#F4F7FF", "plain", { emit: 1 }), warm = skin("#FFE2B0", "plain", { emit: 0.8 }), wood = skin("#8A6547", "grain", { gloss: 0.35 }), dim = skin("#2C3336", "plain", { gloss: 0.9 });
const front = (n, x0, x1, l, h, y, s) => n.sheet([x0, y, l], [x1, y, l], [x1, y, h], [x0, y, h], s); // 문 쪽(-y)을 보는 네모

export function build(n) {
  n.step = 2.4; const ring = box4(L, 0, R, B); n.room("ECC", ring, { high: 10, dark: true });
  n.flat(box4(L, 0, R, A), 0, paving, { step: 2 }); n.flat(box4(L, A, R, B), 0, plank);
  glass(n); roof(n); slabs(n); columns(n); climb(n); backs(n); things(n); lights(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 1.8, tall: 2.8, face: [SITE.wide, SITE.tall] }); return n;
}

// ── 골짜기 쪽 유리벽: 세로 틀과 흰 날개, 어긋난 가로살 ──
function glass(n) {
  const roll = dice(41); for (let k = 0; k < 9; k++) {
    const a = L + k * 8, b = a + 8, lo = Math.min(top(a), top(b)), door = a < 0 && b > 0, s = Math.max(sill(a), sill(b)), put = (p, q, l) => n.pane([p, 0.05], [q, 0.05], l, lo, { panes: 1, open: 0.86, sky: 0.8 });
    if (door) { put(a, -1, 0.12); put(1, b, s); n.clear([-1, 0.05], [1, 0.05], 2.95, lo); } else put(a, b, s); if (top(b) > lo + 0.01) n.sheet([b, 0.05, lo], [a, 0.05, lo], [a, 0.05, top(a)], [b, 0.05, top(b)], skin("#B9CBCC", "plain", { gloss: 0.9 }), { heap: n.glass });
  }
  n.bar([L, 0.05], [-0.95, 0.05], 0, 12); n.bar([0.95, 0.05], [R, 0.05], 0, 12); for (let x = L; x < R; x += 2) { const w = [x, Math.min(R, x + 2)], cut = (p, q) => q > p && n.box(p, 0, 0, q, 0.2, Math.max(sill(p), sill(q)), darkSteel, { faces: "NT" }); if (w[1] > -1 && w[0] < 1) { cut(w[0], -1); cut(1, w[1]); } else cut(...w); }
  const posts = []; for (let x = L + 0.05; x < R; x += 0.8 + roll() * 0.55) if (Math.abs(x) > 1.3) posts.push(x); posts.push(-0.98, 0.98); posts.sort((p, q) => p - q);
  posts.forEach((x, i) => { const l = Math.abs(x) < 1 ? 0 : sill(x), fin = i % 3 === 0; n.box(x - 0.035, 0.03, l, x + 0.035, fin ? 0.34 : 0.17, top(x), fin ? white : steel, { faces: "NEW", step: 3 }); const q = posts[i + 1]; if (!q || (x < 0 && q > 0)) return; for (let h = 0.7 + roll() * 1.5; h < top(x) - 0.5; h += 0.9 + roll() * 1.7) n.box(x, 0.04, h - 0.03, q, 0.14, h + 0.03, roll() < 0.3 ? white : steel, { faces: "NTB" }); });
  // 문: 늘 열려 있는 두 짝과 그 위의 틀
  n.box(-1, 0.02, 2.9, 1, 0.26, 3, darkSteel, { faces: "NSTB" }); for (const e of [-1, 1]) { const q = [[e * 0.95, 0], [e * 0.95, 0.3]]; n.box(e > 0 ? 0.93 : -1, 0, 0, e > 0 ? 1 : -0.93, 0.3, 2.95, darkSteel, { faces: "NSEW" }); n.bar(...q, 0, 3); n.put(e * 0.93, 0.32, 0, 90, () => { for (const [i, j, k, h] of [[0, 0.03, 0.06, 2.85], [0.84, 0.03, 0.9, 2.85], [0, 0.03, 0.9, 0.16], [0, 2.75, 0.9, 2.85]]) n.box(i, -0.025, j, k, 0.025, h, darkSteel, { faces: "NSEWTB" }); n.clear([0.06, 0], [0.84, 0], 0.16, 2.75); n.stop([[0, -0.03], [0.9, -0.03], [0.9, 0.03], [0, 0.03]], 2.8); }); }
  n.put(0, 0.36, 0, 0, () => n.sign(0, 0, 3.32, 2.6, 0.32, "나가는 곳 · 골짜기 길", { ink: "#2E3336", weight: 700 }));
}
// ── 지붕: 뜰을 따라 기우는 흰 판과 촘촘한 들보, 그 사이를 지나는 붉은 물관 ──
function roof(n) {
  const flat = 11.5, xs = []; for (let x = L; x < flat; x += (flat - L) / 7) xs.push(x); xs.push(flat, R); for (let i = 0; i + 1 < xs.length; i++) { const [a, b] = [xs[i], xs[i + 1]]; for (const [p, q] of [[0, A], [A, B]]) n.sheet([a, p, top(a)], [a, q, top(a)], [b, q, top(b)], [b, p, top(b)], white); for (const y of [1.6, 4.6]) n.rod([a, y, top(a) - 0.72], [b, y, top(b) - 0.72], 0.055, pipe, { n: 6, cap: false }); }
  for (let x = L + 1.2; x < R; x += 2.4) n.box(x - 0.14, 0, top(x) - 0.55, x + 0.14, B, top(x) + 0.03, white, { faces: "EWB", step: 4 });
  n.wall([L, B], [L, 0], 0, top(L) + 0.1, wall); n.wall([R, 0], [R, B], 0, top(R) + 0.1, wall);
}
// ── 겹친 두 층의 복도 ──
function rail(n, p, q, h) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.round(l / 0.2); n.put(p[0], p[1], 0, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => { for (let i = 0; i <= k; i++) { const x = (l * i) / k; n.box(x - 0.012, -0.025, h, x + 0.012, 0.025, h + 1.08, steel, { faces: "NS", step: 4 }); } n.box(0, -0.035, h + 1.08, l, 0.035, h + 1.12, steel, { faces: "NSTB", step: 4 }); }); n.bar(p, q, h, h + 1.2); }
function slab(n, x0, x1, h) { const r = box4(x0, A, x1, B); n.flat(r, h, plank); n.flat(r, h - 0.5, slat, { down: true }); n.box(x0, A - 0.06, h - 0.55, x1, A, h + 0.05, white, { faces: "STB", step: 4 }); n.box(x0 - 0.06, A - 0.06, h - 0.55, x0, B, h + 0.05, white, { faces: "WTB", step: 4 }); n.deck(r, h); }
function slabs(n) { slab(n, X1, R, H1); slab(n, X2, R, H2); rail(n, [X1, A], [10.6, A], H1); rail(n, [14, A], [R, A], H1); rail(n, [X1, B], [X1, A], H1); rail(n, [X2, A], [20.6, A], H2); rail(n, [24, A], [R, A], H2); rail(n, [X2, B], [X2, A], H2); }
function columns(n) { for (let x = -36; x < R; x += 8) for (const y of [A + 0.4, 12]) { n.box(x - 0.33, y - 0.33, 0, x + 0.33, y + 0.33, top(x), white, { faces: "NSEW", step: 2 }); n.stop(box4(x - 0.33, y - 0.33, x + 0.33, y + 0.33), 11); n.hide(x - 0.25, y - 0.25, 0, x + 0.25, y + 0.25, top(x)); } }
// ── 유리 옆을 곧게 오르는 계단과 로비를 건너는 다리 ──
function climb(n) {
  const look = skin("#8D9092", "stone", { gloss: 0.3 }); for (const [x, h] of [[4, 0], [14, H1]]) {
    n.put(x, 2, h, -90, () => { D.stairs(n, { wide: 1.8, count: 22, up: H1 / 22, deep: 0.3, skinOf: look }); for (const s of [-1, 1]) { const g = [[s * 0.95, 0, -0.12], [s * 0.95, 6.6, H1 - 0.5], [s * 0.95, 6.6, H1], [s * 0.95, 0, 0.18]]; n.sheet(...g, white); n.sheet(...[...g].reverse(), white); } n.sheet([0.95, 0, -0.12], [-0.95, 0, -0.12], [-0.95, 6.6, H1 - 0.5], [0.95, 6.6, H1 - 0.5], white); });
    const [p, q, u] = [x + 6.6, x + 10, h + H1], r = box4(p, 0.9, q, A); n.flat(r, u, plank); n.flat(r, u - 0.4, white, { down: true }); n.box(p, 0.9, u - 0.4, q, A, u + 0.03, white, { faces: "SEW" }); n.deck(r, u); rail(n, [p, 0.95], [q, 0.95], u); rail(n, [p, A], [p, 3.02], u); if (h) rail(n, [q, 0.95], [q, A], u); else { rail(n, [q, 3.02], [q, A], u); }
  }
}

// ── 뒷벽: 층마다 늘어선 가게와 방 ──
function name(n, x, h, w, t, text, ink = "#F2F4F4") { n.put(x, B - 0.03, 0, 180, () => n.sign(0, 0, h, w, t, text, { ink, weight: 800 })); }
function recess(n, x0, x1, back) { const Y = B + 3.4, H = 3; n.wall([x1, Y], [x0, Y], 0, H, back); n.wall([x0, Y], [x0, B], 0, H, wall); n.wall([x1, B], [x1, Y], 0, H, wall); n.flat(box4(x0, B, x1, Y), 0, plank); n.flat(box4(x0, B, x1, Y), H, white, { down: true }); n.box(x0, B - 0.05, H - 0.02, x1, B + 0.1, H + 0.1, darkSteel, { faces: "SB" }); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 6) if (Math.abs(x - (x0 + x1) / 2) > 0.1) n.box(x - 0.03, B - 0.03, 0, x + 0.03, B + 0.05, H, darkSteel, { faces: "SEW" }); const w = (x1 - x0) / 6; for (const [p, q] of [[x0, x0 + 2 * w], [x1 - 2 * w, x1]]) { n.clear([q, B], [p, B], 0, H); n.bar([p, B], [q, B], 0, H); } }
function backs(n) {
  const seg = (x0, x1, l, h, s) => n.wall([x1, B], [x0, B], l, h, s); seg(L, X1, 0, 7, wall); seg(X1, -21, 0, 3.1, wall); seg(-21, -9, 3, 3.1, white); seg(-9, -6, 0, 3.1, wall); seg(-6, 6, 3, 3.1, white); seg(6, 9.5, 0, 3.1, wall); seg(9.5, R, 0, 3.1, plum); seg(X1, 12, H1, 10.2, wall); seg(12, R, H1, H2 - 0.4, orange); seg(12, R, H2, 10.2, wall);
  // 카페와 서점: 불 밝힌 안쪽
  recess(n, -21, -9, wood); n.box(-18.5, B + 1.7, 0, -11.5, B + 2.4, 1.1, skin("#3B2A20", "grain", { gloss: 0.4 }), { faces: "SEWT", stop: true }); for (const h of [1.6, 2.1]) n.box(-18, B + 3.1, h, -12, B + 3.4, h + 0.04, darkSteel, { faces: "SB" }); const roll = dice(9); for (let i = 0; i < 26; i++) n.box(-17.9 + i * 0.22, B + 3.15, i % 2 ? 1.64 : 2.14, -17.8 + i * 0.22, B + 3.27, (i % 2 ? 1.64 : 2.14) + 0.14 + roll() * 0.14, [white, orange, steel][i % 3], { faces: "SEW" }); for (let i = 0; i < 6; i++) n.lathe(-17.5 + i * 1.2, B + 2, [[0.13, 2.1], [0.05, 2.35], [0, 2.4]], white, { n: 8 }); front(n, -18.2, -11.8, 1.2, 1.24, B + 1.69, warm);
  recess(n, -6, 6, skin("#7A5B40", "books", { size: 0.4 })); for (const x of [-3.6, 3.6]) { n.box(x - 1.3, B + 1, 0, x + 1.3, B + 1.8, 0.85, wood, { faces: "NSEWT", stop: true }); for (let i = 0; i < 10; i++) n.box(x - 1.2 + i * 0.24, B + 1.1 + (i % 2) * 0.3, 0.85, x - 1.02 + i * 0.24, B + 1.36 + (i % 2) * 0.3, 0.9 + roll() * 0.12, [orange, plum, white, steel][i % 4], { faces: "SEWT" }); }
  name(n, -15, 3.32, 3, 0.36, "카페", "#2E3336"); name(n, 0, 3.32, 3, 0.36, "서점", "#2E3336");
  // 극장: 보라 벽의 검은 문과 매표대
  for (const x of [15, 19, 23]) { n.box(x - 0.95, B - 0.06, 0, x + 0.95, B, 2.3, darkSteel, { faces: "SEWT" }); for (const e of [-1, 1]) { front(n, x + e * 0.46 - 0.4, x + e * 0.46 + 0.4, 0.05, 2.2, B - 0.065, dim); n.rod([x + e * 0.1, B - 0.1, 0.9], [x + e * 0.1, B - 0.1, 1.4], 0.018, steel, { n: 5 }); } } name(n, 19, 2.72, 5, 0.42, "극장"); n.box(10.4, 13.4, 0, 12.8, 14.2, 1.05, white, { faces: "NSEWT", stop: true }); n.box(10.4, 13.38, 0.3, 12.8, 13.4, 0.8, plum, { faces: "S" }); for (let k = 0; k < 3; k++) { n.box(25.6 + k * 1.1, B - 0.05, 0.8, 26.5 + k * 1.1, B, 2.1, darkSteel, { faces: "SEWTB" }); front(n, 25.66 + k * 1.1, 26.44 + k * 1.1, 0.86, 2.04, B - 0.055, skin(["#4C7FA8", "#B8743C", "#6A8F5A"][k], "art", { seed: k / 3, emit: 0.2 })); }
  // 위층의 열람실과 강의실: 유리 너머로 불빛이 보인다
  const room = (x0, x1, h, text) => { const w = (x1 - x0) / Math.round((x1 - x0) / 1.5); front(n, x0, x1, h + 0.05, h + 2.6, B - 0.02, dim); for (let x = x0; x < x1 - 0.1; x += w) { n.box(x - 0.03, B - 0.08, h, x + 0.03, B, h + 2.6, steel, { faces: "SEW" }); front(n, x + 0.2, x + w - 0.2, h + 2.2, h + 2.26, B - 0.025, warm); front(n, x + 0.15, x + w - 0.15, h + 0.72, h + 0.78, B - 0.025, wood); } n.box(x0, B - 0.09, h + 2.6, x1, B, h + 2.72, steel, { faces: "SB" }); name(n, (x0 + x1) / 2, h + 2.92, 3.4, 0.28, text, h > 5 || x1 < 12 ? "#2E3336" : "#F6F2EA"); };
  room(-22, -10, H1, "강의실"); room(-7, 9, H1, "열람실"); room(14, 27, H1, "세미나실"); room(13, 27, H2, "열람실");
  // 층 이름: 기둥과 끝벽의 큰 글자
  const big = (x, y, h, turn, t, s = 1) => n.put(x, y, 0, turn, () => n.sign(0, 0, h, 1.5 * s, 0.8 * s, t, { ink: "#5B6266", weight: 800 })); big(L + 0.03, 8, 2.4, -90, "B4", 2.2); big(R - 0.03, 3, 2.2, 90, "B4", 2.2); big(R - 0.03, 9, H1 + 1.8, 90, "B3", 1.6); big(R - 0.03, 9, H2 + 1.6, 90, "B2", 1.6);
  for (const [x, h, t] of [[4, 1.9, "B4"], [-4, 1.9, "B4"], [12, H1 + 1.9, "B3"], [20, H2 + 1.7, "B2"]]) n.put(x, A + 0.06, 0, 180, () => n.sign(0, 0, h, 0.6, 0.34, t, { ink: "#4A5054", weight: 800 }));
}

// ── 놓인 것들 ──
function seatOf(n, x, y, t, s) { n.put(x, y, 0, t, () => { n.box(-0.21, -0.2, 0.42, 0.21, 0.2, 0.46, s, { faces: "NSEWTB" }); n.sheet([-0.2, -0.2, 0.5], [0.2, -0.2, 0.5], [0.19, -0.26, 0.82], [-0.19, -0.26, 0.82], s); n.sheet([0.2, -0.2, 0.5], [-0.2, -0.2, 0.5], [-0.19, -0.26, 0.82], [0.19, -0.26, 0.82], s); for (const a of [-0.17, 0.17]) for (const b of [-0.16, 0.16]) n.rod([a, b, 0.42], [a * 1.15, b * 1.2, 0], 0.012, steel, { n: 3, cap: false }); }); }
function things(n) {
  for (const [x, y] of [[-20, 9.2], [-16.4, 9], [-16.2, 13], [-10, 9.4], [-9.6, 13.2], [-20.4, 13.4], [-26, 10], [-30, 13]]) { n.lathe(x, y, [[0.26, 0], [0.24, 0.03], [0.03, 0.05], [0.03, 0.7], [0.42, 0.71], [0.42, 0.74], [0, 0.74]], white, { n: 14 }); for (let k = 0; k < 4; k++) { const a = k * 90 + 40, r = (a * Math.PI) / 180; seatOf(n, x + Math.cos(r) * 0.72, y + Math.sin(r) * 0.72, a + 90, k % 2 ? white : steel); } n.stop(box4(x - 0.75, y - 0.75, x + 0.75, y + 0.75), 0.8); }
  for (const x of [-38, -31, -22, -13]) { n.box(x - 1.3, 1.3, 0.38, x + 1.3, 1.8, 0.46, wood, { faces: "NSEWTB" }); for (const e of [-1, 1]) n.box(x + e * 1.05 - 0.05, 1.36, 0, x + e * 1.05 + 0.05, 1.74, 0.38, darkSteel, { faces: "NSEW" }); n.stop(box4(x - 1.3, 1.3, x + 1.3, 1.8), 0.5); }
  for (const [x, y] of [[-7.4, 4.9], [7.6, 5], [27.5, 5]]) n.put(x, y, 0, 0, () => D.plant(n, 1.9, (x + 50) / 90));
  const box = [2.9, 9.6]; n.box(box[0] - 1.4, box[1] - 0.45, 0, box[0] + 1.4, box[1] + 0.45, 1.02, white, { faces: "NSEWT", stop: true }); n.box(box[0] - 1.4, box[1] - 0.47, 0.1, box[0] + 1.4, box[1] - 0.45, 0.9, skin("#2F6B55", "plain", { gloss: 0.4 }), { faces: "S" }); n.put(box[0], box[1] - 0.48, 0, 180, () => n.sign(0, 0, 0.52, 1.4, 0.3, "안내", { ink: "#FFFFFF", weight: 800 }));
}
function lights(n) {
  const line = (x, y, h, p) => n.lamp(x, y, h, { wide: 3.2, deep: 0.14, power: p, warm: 0.4 }); for (let x = -20; x < R; x += 8) for (const y of [8.8, 13.6]) line(x, y, H1 - 0.52, 6); for (const x of [-40, -32]) for (const y of [8.8, 13.6]) line(x, y, top(x) - 0.6, 7); for (let x = 14; x < R; x += 8) for (const y of [8.8, 13.6]) line(x, y, H2 - 0.52, 6); for (const x of [-20, -12, -4, 4]) line(x, 10, top(x) - 0.6, 6); for (const x of [16, 25]) line(x, 10, 9.55, 6);
  for (const x of [-15, 0]) n.lamp(x, B + 1.4, 2.98, { wide: 5, deep: 0.3, power: 5, warm: 0.75 }); for (let x = -36; x < R; x += 9) n.lamp(x, 3.2, Math.min(top(x) - 0.62, 9.5), { wide: 1.2, deep: 0.16, power: 9, warm: 0.35 });
}
