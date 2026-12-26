// 서울식물원 온실의 안: 동쪽 문간으로 들어가면 가운데가 접시처럼 꺼진 유리 지붕 밑에 열대관이 열리고, 유리 칸막이 너머가 지중해관이다.
// 한가운데 기둥집에서 나무처럼 뻗는 흰 살, 벌집 꼴 지붕, 세모로 엮은 유리벽, 못과 콘크리트 길, 나무 위로 도는 하늘다리는 공개된 사진의 모습을 따랐다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside10";
import * as D from "./tour-decor.js?v=20261226inside10";

// 문은 겉모습(tour-site-outer.js의 botanic)의 동쪽 문간 [a 51.5, b 0]. 안의 x는 b, y는 51.61 - a. 온실의 가운데는 [0, 51.61]
export const SITE = {
  name: "서울식물원 온실", short: "서울식물원", at: [-13988.89, 6999.6], n: [1, 0], h: 0.05, wide: 6.4, tall: 2.9,
  sure: "실제: 가운데가 꺼진 접시 꼴 지붕과 흰 살, 벌집 꼴 지붕 칸, 세모로 엮은 유리벽, 열대관과 지중해관, 못과 떨어지는 물, 콘크리트 길, 하늘다리(스카이워크), 두 관이 다루는 도시(서울시 소식의 글과 공개된 사진). 지붕과 벽의 꼴은 겉모습과 같다. 어림: 두 관을 나누는 자리, 길과 못과 하늘다리의 자리와 높이, 식물의 자리와 수",
};

const CY = 51.61, TAU = Math.PI * 2, rad = (a) => (a * Math.PI) / 180, P = (r, a) => [r * Math.sin(rad(a)), CY - r * Math.cos(rad(a))]; // 각 0은 문 쪽, 90은 들어가며 오른쪽
const wave = (a) => Math.cos(rad(a) * 8), rim = (a) => 23.6 + 2.1 * wave(a), far = (a) => 47 + 2.2 * wave(a);
const side = (a, s, d = -0.3) => [...P(43.4 + (far(a) - 43.4) * s ** 1.3 + d, a), 0.6 + (rim(a) - 0.6) * s]; // 벽: s 0 바닥, 1 꼭대기
const dish = (a, q, up = -0.25) => { const r = far(a) - 1.8 + (7.4 - far(a) + 1.8) * q, k = Math.max(0, r - 7.4) / 38; return [...P(r, a), 12.6 + 10.2 * k ** 1.7 + 2.1 * wave(a) * k ** 3 + up]; }; // 지붕: q 0 가장자리, 1 가운데
const SKY = 5.4, SR = 30, SW = 1.15, S0 = 30, S1 = 150; // 하늘다리의 높이, 반지름, 반폭, 처음과 끝 각

const white = skin("#CDD2D2", "metal", { gloss: 0.3 }), panel = skin("#C4C8C5", "plain", { gloss: 0.25 }), tube = skin("#C6CCCD", "metal", { gloss: 0.3 }), path = skin("#8E8A81", "stone", { gloss: 0.15 }), curb = skin("#77746C", "stone"), soil = skin("#4A3E30", "cloth"), moss = skin("#4E6138", "cloth"), sand = skin("#94815F", "stone"), water = skin("#1F3B36", "plain", { gloss: 0.97 }), steel = D.METAL.steel, dark = skin("#2B3134", "metal", { gloss: 0.5 }), wood = skin("#7B5A3E", "plank", { gloss: 0.25 });
const bark = skin("#6B5744", "cloth"), palmBark = skin("#7A6750", "ribs"), rock = skin("#6A665F", "stone"), greens = ["#335A2A", "#436F32", "#264C2A", "#507A3A", "#2E543A", "#5C8344"].map((h) => skin(h, "leaf")), dusty = ["#62755A", "#6F7F5E", "#566B50"].map((h) => skin(h, "leaf")), cactus = ["#48693F", "#587A4C", "#3C5F3F"].map((h) => skin(h, "ribs")), blooms = ["#D8443C", "#E98C2F", "#D65A9A", "#F0C93A", "#8B5BB5", "#F3EFE6"].map((h) => skin(h, "plain", { gloss: 0.2 }));
const front = (n, x0, x1, l, h, y, s) => n.sheet([x1, y, l], [x0, y, l], [x0, y, h], [x1, y, h], s); // +y를 보는 네모
// 점들의 그물. (i쪽)×(j쪽)이 보이는 쪽이고 both면 양쪽에서 보인다
function web(n, g, s, heap = n.heap, both = false) {
  const sub = (p, q) => p.map((v, k) => v - q[k]), J = g.length, I = g[0].length; for (const f of both ? [1, -1] : [1]) { const id = g.map((row, j) => row.map((p, i) => { const u = sub(row[Math.min(I - 1, i + 1)], row[Math.max(0, i - 1)]), v = sub(g[Math.min(J - 1, j + 1)][i], g[Math.max(0, j - 1)][i]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = (Math.hypot(...c) || 1) * f; return n.dot(p, c.map((e) => e / l), p[0], p[1] + p[2] * 0.7, s, heap); })); for (let j = 0; j + 1 < J; j++) for (let i = 0; i + 1 < I; i++) f > 0 ? heap.quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]) : heap.quad(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]); }
}
const spread = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => a + ((b - a) * i) / k), rod = (n, p, q, r, s, k = 4) => n.rod(p, q, r, s, { n: k, cap: false });

export function build(n) {
  n.step = 4;
  const gate = n.room("서울식물원 온실", box4(-7.2, 0, 7.2, 8.9), { high: 4, dark: true }); lobby(n);
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 6, tall: 2.8, face: [SITE.wide, SITE.tall] });
  const half = (a, b) => [...spread(a, b, 18).map((t) => P(43, -t))].reverse(), hot = n.room("열대관", half(-90, 90), { high: 24 }); ground(n); skinOf(n); ribs(n); hub(n); pond(n); bridge(n); parting(n); tropics(n);
  const dry = n.room("지중해관", half(90, 270), { high: 24 }); south(n);
  n.link(gate, hot, 24); n.link(hot, dry, 600); n.in(gate); return n;
}

// ── 문간 ────────────────────────────────────────────────────

function lobby(n) {
  const X = 7.2, H = 4, g = 3.2, T = 2.9; n.flat(box4(-X, 0, X, 9.2), 0, path, { step: 3 }); n.flat(box4(-X, 0, X, 7.9), H, panel, { down: true, step: 3 }); n.wall([-X, 0.25], [X, 0.25], 0, H, panel, [[X - g, X + g, 0, T]]); n.wall([X, 0.25], [X, 7.9], 0, H, wood); n.wall([-X, 7.9], [-X, 0.25], 0, H, wood); n.wall([X, 7.9], [-X, 7.9], 0, H, panel, [[X - 3.4, X + 3.4, 0, 3.4]]);
  for (const e of [-1, 1]) { const q = [[e * g, 0], [e * g, 0.25]], [a, b] = e > 0 ? q : [q[1], q[0]]; n.sheet([...a, 0], [...b, 0], [...b, T], [...a, T], dark); n.bar(...q, 0, T); n.box(e * g - 0.06, 0.04, 0, e * g + 0.06, 0.2, T, dark, { faces: "NSEW" }); n.box(e * 1.6 - 0.04, 0.08, 0, e * 1.6 + 0.04, 0.16, T, dark, { faces: "NSEW" }); n.clear([e * 1.6, 0.12], [e * g, 0.12], 0.05, T); n.bar([e * 1.6, 0.12], [e * g, 0.12], 0, T); }
  n.sheet([-g, 0.25, T], [g, 0.25, T], [g, 0, T], [-g, 0, T], dark); n.pane([-g, 0.03], [g, 0.03], 0.05, T, { glass: false, panes: 4 });
  for (const x of [-1.9, -0.65, 0.65, 1.9]) n.box(x - 0.1, 5, 0, x + 0.1, 6.3, 0.98, steel, { faces: "NSEWT", stop: true }); n.put(0, 7.87, 0, 180, () => n.sign(0, 0, 3.68, 4.4, 0.42, "온실 들어가는 곳", { ink: "#3E5E49", weight: 800 }));
  n.put(X - 0.02, 4.4, 0, 90, () => { n.box(-2.4, 0.3, 0, 2.4, 1.05, 1.02, panel, { faces: "NEWT", stop: true }); n.sign(0, 0.02, 2.3, 3.4, 0.5, "표 사는 곳", { ink: "#F2EFE6", weight: 800 }); }); n.put(-X + 0.02, 4.4, 0, -90, () => { n.sign(0, 0.02, 2.7, 3.6, 0.55, "서울식물원", { ink: "#F2EFE6", weight: 800 }); n.sign(0, 0.02, 2.2, 3.6, 0.26, "열대관 · 지중해관 · 스카이워크", { ink: "#E3DECF", weight: 700 }); });
  for (const x of [-4, 0, 4]) for (const y of [2.6, 6.6]) n.lamp(x, y, H - 0.02, { wide: 0.9, deep: 0.3, power: 3, warm: 0.45 });
  // 온실 벽을 뚫고 드는 문틀
  const lit = skin("#CDD2D2", "metal", { gloss: 0.3, emit: 0.16 }); for (const e of [-1, 1]) { n.box(Math.min(e * 3.4, e * 6.4), 7.92, 0, Math.max(e * 3.4, e * 6.4), 9.5, 4.9, lit, { faces: "NEW" }); n.bar([e * 3.4, 7.9], [e * 3.4, 9.5], 0, 3.4); n.bar([e * 3.4, 9.5], [e * 6.4, 9.5], 0, 4.9); } n.box(-3.4, 7.92, 3.4, 3.4, 9.5, 4.9, lit, { faces: "NB" }); n.put(0, 9.53, 0, 0, () => n.sign(0, 0, 4.15, 4.4, 0.5, "나가는 곳", { ink: "#3E5E49", weight: 800 }));
}

// ── 유리집: 바닥, 벽, 지붕 ──────────────────────────────────

function ground(n) { n.flat(spread(0, 354, 59).map((a) => P(43.1, -a)), 0, path, { step: 5 }); }
// 화단 한 조각: 낮은 돌턱과 흙. a0~a1도, r0~r1
function bed(n, r0, r1, a0, a1, s, { h = 0.35, block = true, deep = 5 } = {}) {
  const k = Math.max(1, Math.round((a1 - a0) / 6)), as = spread(a0, a1, k), rs = spread(r0, r1, Math.max(1, Math.round((r1 - r0) / deep)));
  web(n, as.map((a) => rs.map((r) => [...P(r, a), h + 0.12 * Math.sin(r * 1.3 + a * 0.4) * (r > r0 && r < r1 ? 1 : 0)])), s); for (let i = 0; i < k; i++) { const [p, q, u, v] = [P(r0, as[i]), P(r0, as[i + 1]), P(r1, as[i]), P(r1, as[i + 1])]; n.sheet([...q, 0], [...p, 0], [...p, h + 0.06], [...q, h + 0.06], curb); if (r1 < 41) n.sheet([...u, 0], [...v, 0], [...v, h + 0.06], [...u, h + 0.06], curb); }
  for (const [a, f] of [[a0, 1], [a1, -1]]) { const p = P(r0, a), q = P(r1, a); f > 0 ? n.sheet([...p, 0], [...q, 0], [...q, h + 0.06], [...p, h + 0.06], curb) : n.sheet([...q, 0], [...p, 0], [...p, h + 0.06], [...q, h + 0.06], curb); }
  if (block) n.stop([...as.map((a) => P(r0, a)), ...[...as].reverse().map((a) => P(r1, a))], h + 0.4);
}
function skinOf(n) {
  const M = 64, as = spread(0, 360, M), glass = skin("#B9CBCC", "plain", { gloss: 0.9 }), film = skin("#DCE6E8", "plain", { gloss: 0.4 }), S = [0.17, 0.4, 0.62, 0.82, 1], Q = [0, 0.15, 0.32, 0.5, 0.7, 0.88, 1];
  web(n, S.map((s) => as.map((a) => side(a, s))), glass, n.glass); web(n, Q.map((q) => as.map((a) => dish(a, q))), film, n.glass);
  // 밑의 흰 턱과 꼭대기의 굵은 테
  for (let i = 0; i < M; i++) { const a = as[i], b = as[i + 1], door = i === 0 || i === M - 1, l = door ? 4.3 : 0; n.sheet([...P(43.1, a), l], [...P(43.1, b), l], side(b, 0.17), side(a, 0.17), i % 2 ? panel : white); if (!door) n.bar(P(43.05, a), P(43.05, b), 0, 5); const u = side(a, 1, -0.9), v = side(b, 1, -0.9); rod(n, [u[0], u[1], u[2] - 0.3], [v[0], v[1], v[2] - 0.3], 0.62, white, 6); }
  // 벽을 세모로 엮은 살과 가로띠
  const K = 48, seg = [0.17, 0.58, 1]; for (let i = 0; i < K; i++) for (const e of [-1, 1]) for (let j = 0; j < 2; j++) { const at = (s) => side((i * 360) / K + e * 11.25 * s, s, -0.45); rod(n, at(seg[j]), at(seg[j + 1]), 0.12, tube); } for (const s of [0.17, 0.58]) for (let i = 0; i < K; i++) rod(n, side(i * 7.5, s, -0.45), side((i + 1) * 7.5, s, -0.45), s < 0.2 ? 0.2 : 0.1, tube);
  // 지붕의 벌집 칸: 줄마다 꺾어 가며 이어 붙인다
  const row = [0.12, 0.27, 0.43, 0.6, 0.78], C = 32, cell = (j, i) => dish((i * 360) / C, row[j] + ((i + j) % 2 ? 0.035 : -0.035), -0.42); for (let j = 0; j < row.length; j++) for (let i = 0; i < C; i++) { if (j === 4 && i % 2) continue; j < 4 ? rod(n, cell(j, i), cell(j, i + 1), 0.13, tube, 5) : rod(n, cell(j, i), cell(j, i + 2), 0.13, tube, 5); if (j < 4 && (i + j) % 2) rod(n, cell(j, i), j === 3 ? dish((i * 360) / C, 0.745, -0.42) : cell(j + 1, i), 0.13, tube, 5); }
  for (let k = 0; k < 12; k++) { const a = 15 + k * 30, p = P(42, a - 14), q = P(42, a + 14); n.pane(p, q, 5, 22, { glass: false, panes: 4, sky: 0.72 }); }
}
// 흰 살: 벽 밑에서 솟아 지붕을 타고 가운데로 모이고, 중간에서 두 갈래로 갈라진다
function ribs(n) {
  const strip = (pts, w) => { const g = pts.map(([p, d, k, o = [0, 0, 0.55]]) => { const [x, y] = [Math.cos(rad(d)), Math.sin(rad(d))], h = w * k; const u = [p[0] - x * h, p[1] - y * h, p[2]], v = [p[0] + x * h, p[1] + y * h, p[2]], back = (q) => q.map((e, i) => e + o[i]); return [back(u), u, v, back(v)]; }); for (let i = 0; i < 3; i++) web(n, g.map((r) => [r[i + 1], r[i]]), white); };
  for (let k = 0; k < 8; k++) { const a = 22.5 + k * 45; strip(spread(0.1, 1, 9).map((q) => [dish(a, q, -1.1), a, 0.75 + 0.9 * q ** 3]), 0.95); for (const e of [-1, 1]) { strip(spread(0, 0.62, 7).map((q) => [dish(a + e * 14 * (1 - q / 0.62) ** 1.4, q * 0.98 + 0.01, -1.05), a, 0.75]), 0.7); const f = a + e * 14; strip(spread(0, 1, 5).map((s) => { const p = side(f, s, -1 - 0.5 * s); return [[p[0], p[1], p[2] - 0.5], f, 0.8, [Math.sin(rad(f)) * 0.55, -Math.cos(rad(f)) * 0.55, 0]]; }), 0.62); } }
}
// 한가운데의 흰 집: 위로 갈수록 벌어져 살과 이어진다
function hub(n) {
  n.lathe(0, CY, [[6.6, 0], [6.6, 3.4], [7, 3.4], [7, 4.2], [6.6, 4.2], [6.6, 9.4], [7.3, 11.2], [8.6, 12.5]], white, { n: 32 }); for (let i = 0; i < 16; i++) { const [x, y] = P(6.62, i * 22.5); n.put(x, y, 0, i * 22.5 + 180, () => { n.box(-1, 0, 5.2, 1, 0.05, 8.6, panel, { faces: "N" }); for (const u of [-0.5, 0.5]) front(n, u - 0.44, u + 0.44, 5.4, 8.4, 0.07, skin("#32484F", "plain", { gloss: 0.9 })); if (i % 2) front(n, -0.95, 0.95, 0, 2.7, 0.03, dark); }); } n.stop(spread(0, 342, 19).map((a) => P(6.8, -a)), 12); n.hide(-4.6, CY - 4.6, 0, 4.6, CY + 4.6, 12);
}

// ── 물길 ────────────────────────────────────────────────────

function pond(n) {
  const roll = dice(23), pad = skin("#5F8F48", "leaf"); for (const e of [-1, 1]) { const [a0, a1] = e > 0 ? [7.5, 84] : [-84, -7.5]; bed(n, 9, 19.6, a0, a1, water, { h: 0.16, deep: 6 }); }
  for (let i = 0; i < 36; i++) { const a = (roll() < 0.5 ? -1 : 1) * (12 + roll() * 66), r = 10.4 + roll() * 7.6, w = 0.3 + roll() * 0.42; n.lathe(...P(r, a), [[w, 0.3], [0, 0.3]], pad, { n: 7 }); if (i % 6 === 0) n.lathe(...P(r + 0.3, a), [[0.05, 0.3], [0.16, 0.46], [0, 0.52]], blooms[i % 12 ? 2 : 5], { n: 5 }); }
  // 못을 건너는 넓은 판돌과 못가의 바위, 가운데 집을 타고 내리는 물
  for (const [x, y, w, d, t] of [[-7.2, 38.2, 2.6, 1.6, 12], [-9.6, 40.4, 2.2, 1.4, 20], [7.6, 38, 2.4, 1.6, -14], [10.2, 40.6, 2.2, 1.4, -24]]) n.put(x, y, 0, t, () => n.box(-w / 2, -d / 2, 0, w / 2, d / 2, 0.42, panel, { faces: "NSEWT" }));
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, a = s * (9 + roll() * 74), r = i % 3 ? 19 - roll() * 0.8 : 9.6 + roll(), k = 0.35 + roll() * 0.55; stone(n, ...P(r, a), k, roll); }
  for (const a of [-52, 52]) { for (let i = 0; i < 9; i++) stone(n, ...P(9.4 + roll() * 1.6, a - 12 + i * 3), 0.7 + roll() * 0.8, roll, 0.4 + roll() * 1.5); const [x, y] = P(7.1, a); n.put(x, y, 0, a + 180, () => { for (let k = 0; k < 4; k++) front(n, -1.4 + k * 0.72, -0.8 + k * 0.72, 0.2, 3.3, 0.35 + (k % 2) * 0.1, skin("#DCEBEC", "sheer", { gloss: 0.6 })); n.box(-1.7, 0, 3.2, 1.7, 0.6, 3.45, rock, { faces: "NEWT" }); }); }
}
function stone(n, x, y, r, roll, up = 0) { const s = 0.7 + roll() * 0.3; n.lathe(x, y, [[r, -0.05 + up * 0.4], [r * 1.05, r * 0.35 + up], [r * 0.6, r * s * 0.8 + up], [0, r * s * 0.95 + up]], rock, { n: 6, from: roll() * 60, to: 360 + 0, squash: 0.75 }); }

// ── 하늘다리 ────────────────────────────────────────────────

function bridge(n) {
  const as = spread(S0, S1, 20), rail = (r, from = 0, to = 20) => { for (let i = from; i < to; i++) { const p = P(r, as[i]), q = P(r, as[i + 1]); rod(n, [...p, SKY + 1.08], [...q, SKY + 1.08], 0.05, white, 5); rod(n, [...p, SKY + 0.6], [...q, SKY + 0.6], 0.022, steel); rod(n, [...p, SKY + 0.3], [...q, SKY + 0.3], 0.022, steel); rod(n, [...p, SKY], [...p, SKY + 1.08], 0.03, steel); n.bar(p, q, SKY, SKY + 1.15); } };
  web(n, as.map((a) => [SR - SW, SR + SW].map((r) => [...P(r, a), SKY])), wood); web(n, as.map((a) => [SR + SW, SR - SW].map((r) => [...P(r, a), SKY - 0.4])), white); for (const [r, f] of [[SR - SW, 1], [SR + SW, -1]]) web(n, as.map((a) => { const p = P(r, a), k = [[...p, SKY - 0.4], [...p, SKY + 0.04]]; return f > 0 ? k : k.reverse(); }), white);
  n.deck([...as.map((a) => P(SR - SW, a)), ...[...as].reverse().map((a) => P(SR + SW, a))], SKY); rail(SR - SW); rail(SR + SW);
  for (let i = 1; i < 20; i += 3) { const [x, y] = P(SR, as[i]); n.lathe(x, y, [[0.2, 0], [0.2, SKY - 0.9], [0.9, SKY - 0.4]], white, { n: 8 }); }
  // 양 끝의 계단
  const run = 34 * 0.3; for (const [a, e] of [[S0, 1], [S1, -1]]) { const p = P(SR, a), d = [Math.cos(rad(S0)), e * Math.sin(rad(S0))], q = [p[0] - d[0] * run, p[1] - d[1] * run]; n.put(...q, 0, (Math.atan2(d[1], d[0]) * 180) / Math.PI - 90, () => { D.stairs(n, { wide: 2.2, count: 34, up: SKY / 34, deep: 0.3, skinOf: skin("#C9CBC7", "metal", { gloss: 0.3 }) }); for (const s of [-1, 1]) { const x = s * 1.1, g = [[x, 0, -0.1], [x, run, SKY - 0.5], [x, run, SKY], [x, 0, 0.16]]; n.sheet(...g, white); n.sheet(...[...g].reverse(), white); } n.sheet([1.1, 0, -0.1], [-1.1, 0, -0.1], [-1.1, run, SKY - 0.5], [1.1, run, SKY - 0.5], white); }); const [sx, sy] = [q[0] - d[0] * 1.3 - 1.6, q[1] - d[1] * 1.3 + e * 1]; board(n, sx, sy, e > 0 ? 180 : 0, "스카이워크", "나무 위로 걷는 하늘다리"); }
}
function board(n, x, y, turn, name, sub) { n.put(x, y, 0, turn, () => { for (const u of [-0.55, 0.55]) n.box(u - 0.03, -0.03, 0, u + 0.03, 0.03, 1.5, dark, { faces: "NSEWT" }); n.box(-0.8, -0.03, 1, 0.8, 0.03, 1.7, dark, { faces: "NSEWTB" }); for (const t of [0, 180]) n.put(0, 0, 0, t, () => { n.sign(0, 0.035, 1.46, 1.45, 0.26, name, { ink: "#F3F1EA", weight: 800 }); n.sign(0, 0.035, 1.17, 1.45, 0.14, sub, { ink: "#CFE0CF", weight: 600 }); }); n.stop([[-0.7, -0.08], [0.7, -0.08], [0.7, 0.08], [-0.7, 0.08]], 1.6); }); }
// 열대관과 지중해관을 나누는 유리벽. 둥근 길이 지나는 두 곳이 트였다
function parting(n) { const H = 4.6; for (const e of [-1, 1]) for (const [a, b] of [[7, 19.6], [23.8, 42.6]]) { const k = Math.round((b - a) / 3.2); for (let i = 0; i <= k; i++) { const x = e * (a + ((b - a) * i) / k); n.box(x - 0.05, CY - 0.05, 0, x + 0.05, CY + 0.05, H, white, { faces: "NSEW" }); } n.box(Math.min(e * a, e * b), CY - 0.06, H, Math.max(e * a, e * b), CY + 0.06, H + 0.14, white, { faces: "NSTB" }); n.clear([e * a, CY], [e * b, CY], 0, H); n.bar([e * a, CY], [e * b, CY], 0, H); }
  for (const e of [-1, 1]) { n.box(Math.min(e * 19.6, e * 23.8), CY - 0.12, 3.2, Math.max(e * 19.6, e * 23.8), CY + 0.12, 3.95, white, { faces: "NSTB" }); n.put(e * 21.7, CY - 0.13, 0, 180, () => n.sign(0, 0, 3.57, 3.4, 0.5, "지중해관", { ink: "#3E5E49", weight: 800 })); n.put(e * 21.7, CY + 0.13, 0, 0, () => n.sign(0, 0, 3.57, 3.4, 0.5, "열대관", { ink: "#3E5E49", weight: 800 })); } }

// ── 식물 ────────────────────────────────────────────────────

// 휘어 내리는 잎 하나: 뿌리에서 t도 쪽으로 len만큼, 솟았다가 처진다
function frond(n, x, y, h, t, len, rise, droop, wide, s, k = 3) { const c = Math.cos(t), z = Math.sin(t), W = [0.35, 1, 0.75, 0.06, 0.02]; web(n, Array.from({ length: k + 1 }, (_, i) => { const u = i / k, w = wide * W[Math.min(4, k === 3 ? i : i * 2 - (i === 2 ? 1 : 0))], r = len * u, H = h + rise * u - droop * u * u; return [[x + c * r - z * w, y + z * r + c * w, H - w * 0.2], [x + c * r + z * w, y + z * r - c * w, H - w * 0.2]]; }), s, n.heap, true); }
function palm(n, x, y, tall, roll, { fan = false, k = 10 } = {}) { const lean = (roll() - 0.5) * 0.6, t0 = roll() * 6, s = greens[Math.floor(roll() * 6)], X = x + lean, len = (fan ? 1.5 : 2.4) + roll() * 0.8; n.rod([x, y, 0], [X, y, tall], 0.17, palmBark, { n: 6, r2: 0.11, cap: false }); for (let i = 0; i < k; i++) { const u = i / k, up = i % 2; frond(n, X, y, tall, t0 + u * TAU * (fan ? 1 : 1) + up * 0.2, len * (up ? 0.85 : 1), up ? 1.5 : 0.7, up ? 1.5 : 1.9, fan ? 0.42 : 0.3, s); } }
function banana(n, x, y, tall, roll) { const t0 = roll() * 6, s = greens[1 + Math.floor(roll() * 5)]; for (let i = 0; i < 6; i++) frond(n, x, y, 0.3 + (i % 2) * 0.2, t0 + i * 1.05, tall * 0.55, tall * (1.25 - (i % 3) * 0.2), tall * 0.55, tall * 0.13, s); }
function bush(n, x, y, r, roll, set = greens) { const s = set[Math.floor(roll() * set.length)], k = 0.8 + roll() * 0.5; n.lathe(x, y, [[r * 0.6, 0.25], [r, r * 0.5 * k + 0.2], [r * 0.72, r * 1.05 * k + 0.2], [0, r * 1.3 * k + 0.2]], s, { n: 6, from: roll() * 60, to: 360 }); }
function fern(n, x, y, r, roll) { const t0 = roll() * 6, s = greens[Math.floor(roll() * 6)]; for (let i = 0; i < 5; i++) frond(n, x, y, 0.3, t0 + i * 1.26, r, r * 1.3, r * 1.1, r * 0.17, s, 3); }
function tree(n, x, y, tall, r, roll, set = greens) { const s = set[Math.floor(roll() * set.length)]; n.rod([x, y, 0], [x + 0.2, y, tall * 0.62], 0.2, bark, { n: 6, r2: 0.12, cap: false }); for (let i = 0; i < 3; i++) { const t = i * 2.6 + roll(), d = i ? r * 0.62 : 0, h = tall * (i ? 0.62 + roll() * 0.14 : 0.78), k = r * (i ? 0.62 : 0.8); n.lathe(x + Math.cos(t) * d, y + Math.sin(t) * d, [[0, h - k * 0.55], [k * 0.85, h - k * 0.2], [k, h + k * 0.25], [k * 0.6, h + k * 0.75], [0, h + k * 0.95]], i % 2 ? s : set[(i + 1) % set.length], { n: 6 }); } }
// 화단 안의 자리인지: 계단과 디딤터를 비켜 간다
const free = (r, a, gap) => { const t = Math.abs(a); if (t < 7 || t > 173) return false; if (a > 0 && r > 28.9 - gap && r < 33.7 + gap && (a < 34 || a > 146)) return false; return !(a > 26 && a < 154 && Math.abs(r - SR) < gap); };
function scatter(n, count, roll, r0, r1, a0, a1, run, gap = 1.7) { for (let i = 0, k = 0; i < count && k < count * 8; k++) { const r = Math.sqrt(r0 * r0 + roll() * (r1 * r1 - r0 * r0)), a = a0 + roll() * (a1 - a0); if (!free(r, a, gap)) continue; run(...P(r, a), i++, r, a); } }

function tropics(n) {
  const roll = dice(77); bed(n, 24.4, 42.7, -87, -8, moss); bed(n, 24.4, 27.6, 8, 32, moss); bed(n, 35.2, 42.7, 8, 32, moss); bed(n, 24.4, 42.7, 33, 87, moss);
  for (const [a0, a1] of [[-86, -9], [9, 86]]) { scatter(n, 13, roll, 26, 40, a0, a1, (x, y) => palm(n, x, y, 5 + roll() * 6.5, roll, { fan: roll() < 0.45 }), 2.6); scatter(n, 8, roll, 25.5, 40, a0, a1, (x, y) => tree(n, x, y, 6 + roll() * 6, 1.7 + roll() * 1.1, roll), 4.2); scatter(n, 14, roll, 25.2, 41, a0, a1, (x, y) => banana(n, x, y, 2 + roll() * 2.2, roll)); scatter(n, 29, roll, 25, 41.8, a0, a1, (x, y) => bush(n, x, y, 0.55 + roll() * 0.75, roll)); scatter(n, 14, roll, 24.9, 30, a0, a1, (x, y) => fern(n, x, y, 0.8 + roll() * 0.5, roll)); scatter(n, 12, roll, 24.8, 27, a0, a1, (x, y, i) => { for (let k = 0; k < 3; k++) n.lathe(x + k * 0.22 - 0.2, y + ((k * 7) % 3) * 0.16, [[0.02, 0.35], [0.02, 0.8], [0.11, 0.92], [0, 1]], blooms[i % 5], { n: 4 }); }); }
  scatter(n, 10, roll, 18.2, 19.3, -80, 80, (x, y) => fern(n, x, y, 0.9, roll)); for (const a of [-70, -30, 34, 72]) palm(n, ...P(17.6, a), 3.6 + roll() * 2, roll, { fan: true, k: 9 });
  board(n, -4.4, 25.4, 180, "열대관", "하노이 · 자카르타 · 상파울루 · 보고타"); bench(n, ...P(20.7, -40), -40); bench(n, ...P(20.7, 40), 40);
}
function bench(n, x, y, a) { n.put(x, y, 0, a, () => { n.box(-1, -0.25, 0.38, 1, 0.25, 0.46, wood, { faces: "NSEWTB" }); for (const u of [-0.8, 0.8]) n.box(u - 0.05, -0.2, 0, u + 0.05, 0.2, 0.38, dark, { faces: "NSEW" }); n.stop(box4(-1, -0.25, 1, 0.25), 0.46); }); }

function south(n) {
  const roll = dice(131); bed(n, 24.4, 42.7, 188, 267, sand); bed(n, 24.4, 27.6, 148, 172, sand); bed(n, 35.2, 42.7, 148, 172, sand); bed(n, 24.4, 42.7, 93, 147, sand); bed(n, 9, 19.6, 96, 172.5, sand); bed(n, 9, 19.6, 187.5, 264, sand);
  // 바오밥, 올리브, 사이프러스, 선인장과 용설란
  const S = [[-172, -94], [94, 172]]; for (const [x, y, k] of [[...P(33, 224), 1], [...P(37.4, 122), 0.9], [...P(14.4, 204), 0.6]]) { n.lathe(x, y, [[1.5 * k, 0], [1.75 * k, 1.6 * k], [1.3 * k, 4.6 * k], [0.7 * k, 6 * k], [0.3 * k, 6.6 * k]], skin("#7E7060", "cloth"), { n: 12 }); for (let i = 0; i < 6; i++) { const t = i * 1.05, c = Math.cos(t), z = Math.sin(t); n.rod([x + c * 0.4 * k, y + z * 0.4 * k, 5.9 * k], [x + c * 2.2 * k, y + z * 2.2 * k, 7.6 * k], 0.2 * k, skin("#7E7060", "cloth"), { n: 5, r2: 0.08, cap: false }); n.lathe(x + c * 2.3 * k, y + z * 2.3 * k, [[0, 7.2 * k], [0.9 * k, 7.6 * k], [0.7 * k, 8.3 * k], [0, 8.6 * k]], dusty[i % 3], { n: 6 }); } }
  for (const [a0, a1] of S) { scatter(n, 8, roll, 25.6, 40, a0, a1, (x, y) => tree(n, x, y, 3.6 + roll() * 2, 1.3 + roll() * 0.6, roll, dusty), 3.4); scatter(n, 6, roll, 33, 41, a0, a1, (x, y) => n.lathe(x, y, [[0.3, 0.2], [0.75, 1.2], [0.6, 4], [0.25, 6.4], [0, 7.4]], greens[2], { n: 7 })); scatter(n, 5, roll, 27, 40, a0, a1, (x, y) => palm(n, x, y, 4 + roll() * 3.5, roll, { fan: true, k: 9 }));
    scatter(n, 13, roll, 24.9, 34, a0, a1, (x, y) => { const t = 1.6 + roll() * 3, s = cactus[Math.floor(roll() * 3)]; pillar(n, x, y, 0, t, 0.2, s); if (roll() < 0.7) for (const e of [-1, 1]) { const h = t * (0.35 + roll() * 0.2); n.rod([x, y, h], [x + e * 0.5, y, h + 0.12], 0.12, s, { n: 6, cap: false }); pillar(n, x + e * 0.5, y, h, h + t * 0.35, 0.13, s); } }); scatter(n, 16, roll, 24.8, 31, a0, a1, (x, y) => { const r = 0.25 + roll() * 0.3; n.lathe(x, y, [[r * 0.7, 0.3], [r, 0.3 + r * 0.7], [r * 0.7, 0.3 + r * 1.4], [0, 0.3 + r * 1.55]], cactus[0], { n: 8 }); }); scatter(n, 15, roll, 24.9, 40, a0, a1, (x, y) => agave(n, x, y, 0.6 + roll() * 0.6, roll)); scatter(n, 19, roll, 25, 41.8, a0, a1, (x, y) => bush(n, x, y, 0.45 + roll() * 0.45, roll, roll() < 0.6 ? dusty : greens)); scatter(n, 14, roll, 24.8, 30, a0, a1, (x, y) => stone(n, x, y, 0.3 + roll() * 0.5, roll, 0.25)); }
  scatter(n, 16, roll, 10.4, 18.8, -172, -97, (x, y, i) => (i % 3 ? agave(n, x, y, 0.7, roll) : bush(n, x, y, 0.7, roll, dusty))); scatter(n, 14, roll, 10.4, 18.8, 97, 172, (x, y, i) => (i % 3 ? pillar(n, x, y, 0, 1.2 + roll() * 2.4, 0.2, cactus[i % 3]) : tree(n, x, y, 3.4, 1.2, roll, dusty)));
  board(n, -4.4, CY + 24.6, 0, "지중해관", "바르셀로나 · 로마 · 아테네 · 이스탄불"); bench(n, ...P(20.7, 140), 140); bench(n, ...P(20.7, 220), 220);
}
const pillar = (n, x, y, h0, h1, r, s) => n.lathe(x, y, [[r * 0.9, h0], [r, h0 + 0.3], [r, h1 - r], [r * 0.6, h1 - r * 0.25], [0, h1]], s, { n: 7 });
function agave(n, x, y, r, roll) { const t0 = roll() * 6, s = dusty[Math.floor(roll() * 3)]; for (let i = 0; i < 7; i++) { const t = t0 + i * 0.898, c = Math.cos(t), z = Math.sin(t), w = r * 0.13, tip = [x + c * r, y + z * r, 0.3 + r * (i % 2 ? 1.1 : 0.7)], a = [x + c * 0.08 - z * w, y + z * 0.08 + c * w, 0.3], b = [x + c * 0.08 + z * w, y + z * 0.08 - c * w, 0.3]; n.sheet(b, a, tip, tip, s); n.sheet(a, b, tip, tip, s); } }
