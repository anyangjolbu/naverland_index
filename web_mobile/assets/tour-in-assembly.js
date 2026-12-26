// 국회의사당의 안: 앞 계단 위의 정문에서 붉은 중앙계단을 올라 돔 아래의 로텐더홀로, 거기서 왼쪽 문으로 본회의장에 든다.
// 본회의장의 부채꼴 책상과 흰 의자, 짙은 나무 골 벽, 금빛 테를 두른 둥근 빛천장, 크림색 앞벽의 금빛 문장, 붉은 의장석은 공개된 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261226inside17";
import * as D from "./tour-decor.js?v=20261226inside17";

// 문은 겉모습(tour-site-assembly.js의 assembly)에서 7m 들어간 정문 벽 [a 0, b -36.2]. 바닥은 계단 위의 기단(땅에서 4.6m)이다
export const SITE = {
  name: "국회의사당", short: "국회의사당", at: [-7031.54, 2809.75], n: [0.6149, -0.7886], h: 7.05, wide: 12, tall: 5.2, porch: 7.6,
  sure: "실제: 본회의장의 부채꼴 책상과 흰 의자, 나무 골 벽, 금빛 테의 둥근 빛천장, 앞벽의 문장과 의장석, 방청석, 붉은 카펫의 중앙계단과 갈색 대리석 벽(공개된 사진), 돔 아래 로텐더홀의 자리(위키백과). 어림: 치수, 로텐더홀의 바닥 무늬와 기둥과 천장(사진을 찾지 못했다), 본회의장이 로텐더홀의 왼쪽인 것, 의석 수(약 290석)",
};

const F = 5.2, W = 13, Y1 = 10.6, WS = 7.2, Y2 = 21.3, HW = 15, Y3 = 51.1, CY = 36.2, HI = 18.4, DRUM = 9; // 로텐더홀 바닥, 정현관, 계단, 로텐더홀의 반폭과 끝, 돔의 가운데, 천장과 둥근 우물의 반지름
const PX = -51, R1 = 27, R2 = 31, WALL = 9, LIP = 23.2, GAL = 4.7, TOP = 13.4, ROWS = 11, STEP = 0.12, GAP = 1.6, FRONT = -ROWS * STEP, RAD = Math.PI / 180; // 본회의장(제자리 좌표): 부채꼴의 가운데, 아래와 위의 뒷벽, 의장석 벽, 방청석의 앞끝과 바닥, 천장, 의석 줄
const AISLES = [-60, -40, -20, 0, 20, 40, 60], END = 81;

const cream = skin("#DDD0B8", "marble", { gloss: 0.5, size: 1.6 }), brown = skin("#9A6B48", "marble", { gloss: 0.6, size: 1.4 }), floor = skin("#D8CDB9", "marble", { gloss: 0.85, size: 1.2 }), dark = skin("#5A4335", "marble", { gloss: 0.8, size: 0.7 }), white = skin("#F2EEE4"), glow = skin("#FFF3DC", "plain", { emit: 0.95 }), red = skin("#A81E26", "rug"), bronze = skin("#6B5334", "metal", { gloss: 0.5 }), gold = skin("#C49A44", "metal", { gloss: 0.6 }), black = skin("#17181A", "plain", { gloss: 0.6 });
const slat = skin("#6E5342", "ribs", { gloss: 0.15 }), deep = skin("#4A3428", "grain", { gloss: 0.25 }), honey = skin("#C98A45", "grain", { gloss: 0.45 }), honeyDark = skin("#A5622E", "grain", { gloss: 0.4 }), ivory = skin("#E9E0CB", "plain", { gloss: 0.35 }), grey = skin("#8B9195", "rug"), pale = skin("#EFE4C8", "stone", { gloss: 0.1 }), screen = skin("#7FA3CC", "plain", { emit: 0.55 }), wine = skin("#8E1B36", "cloth"), granite = skin("#3F4144", "marble", { gloss: 0.7, size: 0.8 });

const polar = (r, d) => [Math.sin(d * RAD) * r, -Math.cos(d * RAD) * r], curve = (r, a, b, k) => Array.from({ length: k + 1 }, (_, i) => polar(r, a + ((b - a) * i) / k));
const band = (n, p, q, s, a, b, k) => n.lathe(0, 0, [p, q], s, { n: k, from: a - 90, to: b - 90 }); // [반지름, 높이] 둘을 이어 돌린 면. 위에서 아래로, 바깥에서 안으로 적으면 가운데에서 보인다
const disc = (n, x, y, h, r, s, { k = 40, down = false, r0 = 0 } = {}) => n.lathe(x, y, down ? [[r0, h], [r, h]] : [[r, h], [r0, h]], s, { n: k });

export function build(n) {
  n.step = 2;
  const lobby = n.room("정현관", box4(-W, 0, W, Y1), { high: 5.6, dark: true }); entry(n);
  const stair = n.room("중앙계단", box4(-WS, Y1, WS, Y2), { high: 11.6, dark: true }); climb(n);
  const hall = n.room("로텐더홀", box4(-HW, Y2, HW, Y3), { floor: F, high: HI - F, dark: true }); rotunda(n);
  const pass = n.room("본회의장 앞", box4(PX + R1 * 0.93, CY - 4.2, -HW, CY + 4.2), { floor: F, high: 4, dark: true }); passage(n);
  let court; n.put(PX, CY, F, 90, () => { court = n.room("본회의장", [...curve(R1, -96, 96, 24), [24, WALL], [-24, WALL]], { floor: FRONT, high: TOP - FRONT, dark: true }); chamber(n); gallery(n); crown(n); chair(n); });
  n.link(lobby, stair, 60); n.link(stair, hall, 90); n.link(hall, pass, 10); n.link(pass, court, 10);
  n.in(lobby); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 5.6, tall: 2.9, face: [SITE.wide, SITE.tall] });
  return n;
}

// ── 정현관 ─────────────────────────────────────────────────

function entry(n) {
  const G = SITE.wide / 2, T = 2.9, g = 2.8, H = 5.6;
  n.flat(box4(-W, 0.25, W, Y1), 0, floor); n.flat(box4(-G, 0, G, 0.25), 0, dark); n.flat(box4(-W, 0.25, W, Y1), H, white, { down: true, step: 2.6 });
  n.wall([-W, 0.25], [W, 0.25], 0, H, cream, [[W - G, W + G, 0, SITE.tall]]); n.wall([W, 0.25], [W, Y1], 0, H, cream); n.wall([-W, Y1], [-W, 0.25], 0, H, cream); n.wall([W, Y1], [WS, Y1], 0, H, brown); n.wall([-WS, Y1], [-W, Y1], 0, H, brown);
  for (const e of [-1, 1]) { n.sheet(...(e > 0 ? [[G, 0, 0], [G, 0.25, 0], [G, 0.25, SITE.tall], [G, 0, SITE.tall]] : [[-G, 0.25, 0], [-G, 0, 0], [-G, 0, SITE.tall], [-G, 0.25, SITE.tall]]), bronze); n.bar([e * G, 0], [e * G, 0.25], 0, SITE.tall); } n.sheet([-G, 0.25, SITE.tall], [G, 0.25, SITE.tall], [G, 0, SITE.tall], [-G, 0, SITE.tall], bronze);
  const pane = (x0, x1, y, h0, h1) => { for (const [a, b, c, d] of [[x0, h0, x0 + 0.07, h1], [x1 - 0.07, h0, x1, h1], [x0, h0, x1, h0 + 0.12], [x0, h1 - 0.08, x1, h1]]) n.box(a, y - 0.03, b, c, y + 0.03, d, bronze, { faces: "NSEWTB" }); n.clear([x0 + 0.07, y], [x1 - 0.07, y], h0 + 0.12, h1 - 0.08, "#B0B5A6"); };
  for (const e of [-1, 1]) { pane(Math.min(e * g, e * 4.4), Math.max(e * g, e * 4.4), 0.1, 0, T); pane(Math.min(e * 4.4, e * G), Math.max(e * 4.4, e * G), 0.1, 0, T); n.bar([e * G, 0.1], [e * g, 0.1], 0, T); }
  n.box(-G, 0.02, T, G, 0.2, T + 0.2, bronze, { faces: "NSTB" }); for (let i = 0; i < 6; i++) pane(-G + i * 2, -G + (i + 1) * 2, 0.1, T + 0.2, SITE.tall);
  n.leaf("gateL", { slide: [-g + 0.1, 0], stop: [[-g, 0.15], [0, 0.15]], gate: true }, () => { pane(-g, -g / 2, 0.18, 0, T); pane(-g / 2, 0, 0.18, 0, T); }); n.leaf("gateR", { slide: [g - 0.1, 0], stop: [[0, 0.15], [g, 0.15]], gate: true }, () => { pane(0, g / 2, 0.18, 0, T); pane(g / 2, g, 0.18, 0, T); });
  n.pane([-G, 0.02], [G, 0.02], 0.05, SITE.tall, { glass: false, panes: 6, open: 0.82, sky: 0.6 });
  // 붉은 길과 검색대
  n.box(-3.4, 1.2, 0, 3.4, Y1 + 0.02, 0.012, red, { faces: "T", step: 2.4 }); n.box(-3.4, Y1 - 0.6, 0.012, 3.4, Y1 - 0.2, 0.02, skin("#E0B432", "ribs"), { faces: "T" });
  for (const e of [-1, 1]) { n.put(e * 5.2, 5.2, 0, 0, () => { for (const x of [-0.5, 0.5]) n.box(x - 0.07, -0.3, 0, x + 0.07, 0.3, 2.1, skin("#C7C9C8", "plain", { gloss: 0.4 }), { faces: "NSEW", stop: true }); n.box(-0.57, -0.3, 2.1, 0.57, 0.3, 2.34, bronze, { faces: "NSEWTB" }); }); n.put(e * 9.6, 6.4, 0, 180, () => { D.reception(n, { wide: 3.4, hex: "#7A5238", top: "#D8CDB9" }); n.sign(0, 0.88, 0.6, 1.3, 0.3, e < 0 ? "안내" : "참관 접수", { ink: "#F3E3C0", weight: 700 }); }); n.put(e * (W - 0.7), 2, 0, 0, () => D.plant(n, 2, 0.4)); }
  for (const e of [-1, 1]) for (const y of [2.6, 8.4]) { n.box(e * 8 - 0.4, y - 0.4, 0, e * 8 + 0.4, y + 0.4, H, brown, { faces: "NSEW", step: 2.8, stop: true }); }
  for (const x of [-9.6, 0, 9.6]) for (const y of [3.4, 7.8]) n.lamp(x, y, H - 0.02, { wide: 2.6, deep: 0.6, power: 4.6, warm: 0.6 });
}

// 붉은 카펫을 깐 중앙계단. 양옆은 갈색 대리석이다
function climb(n) {
  const count = 32, up = F / count, d = 0.31, y0 = Y2 - 0.35 - count * d, H = 11.6;
  n.flat(box4(-WS, Y1, WS, y0 + 0.05), 0, red); for (const e of [-1, 1]) n.put(e * WS * 0.5, y0, 0, 0, () => D.stairs(n, { wide: WS, count, up, deep: d, skinOf: red, rail: false }));
  n.flat(box4(-WS, y0 + count * d, WS, Y2), F, red); n.deck(box4(-WS, y0 + count * d - 0.3, WS, Y2 + 0.1), F);
  n.wall([WS, Y1], [WS, Y2], 0, H, brown); n.wall([-WS, Y2], [-WS, Y1], 0, H, brown); n.wall([-WS, Y1], [WS, Y1], 5.6, H, cream); n.flat(box4(-WS, Y1, WS, Y2), H, white, { down: true, step: 2.4 });
  for (const e of [-1, 1]) { const x = e * (WS - 0.12); n.rod([x, y0 - 0.2, 0.9], [x, y0 + count * d, F + 0.9], 0.04, honeyDark, { n: 7 }); for (const y of [y0 + 1, y0 + 5, y0 + 9]) { const h = ((y - y0) / d) * up + 0.9; n.rod([e * WS, y, h - 0.05], [x, y, h - 0.05], 0.018, bronze, { n: 5 }); } }
  for (const e of [-1, 1]) for (const y of [12.4, 15.8, 19.2]) n.lamp(e * 3.6, y, H - 0.02, { wide: 3, deep: 0.4, power: 8, warm: 0.55 });
}

// ── 로텐더홀 ────────────────────────────────────────────────

const lattice = (n, a, b, h) => { // 짙은 창살 난간. a에서 b로 갈 때 왼쪽이 트인 쪽
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.put(a[0], a[1], h, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, () => { n.box(0, -0.06, 0, l, 0.06, 0.12, bronze, { faces: "NT" }); n.box(0, -0.06, 1, l, 0.06, 1.1, honeyDark, { faces: "NSTB" }); const k = Math.round(l / 0.7); for (let i = 0; i <= k; i++) { const x = (l * i) / k; n.box(x - 0.02, -0.02, 0.12, x + 0.02, 0.02, 1, bronze, { faces: "NEW" }); if (i < k) n.sheet([x + 0.55, 0, 0.3], [x + 0.15, 0, 0.3], [x + 0.15, 0, 0.82], [x + 0.55, 0, 0.82], bronze); } });
};
function rotunda(n) {
  const ring = box4(-HW, Y2, HW, Y3), c = [0, CY], hole = Array.from({ length: 40 }, (_, i) => [c[0] + Math.cos((i / 40) * 2 * Math.PI) * DRUM, c[1] + Math.sin((i / 40) * 2 * Math.PI) * DRUM]);
  n.flat(ring, F, floor);
  // 바닥: 둥근 띠와 여덟 갈래 별
  for (const [r, w, s] of [[11.4, 0.7, dark], [10.2, 0.2, brown], [6.6, 0.45, dark], [2.1, 0.3, brown]]) disc(n, ...c, F + 0.006, r, s, { r0: r - w, k: 56 });
  for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8, R = i % 2 ? 4.4 : 6, q = Math.PI / 16, at = (r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, F + 0.007]; n.sheet(at(2.1, t - q), at(R, t), at(R, t), at(2.1, t), i % 2 ? brown : dark); n.sheet(at(2.1, t), at(R, t), at(R, t), at(2.1, t + q), i % 2 ? dark : brown); }
  // 벽: 아래는 갈색 띠, 위로 두 층의 난간이 뚫린다
  const levels = [[F + 5, F + 8.2], [F + 9.4, F + 12.2]], open = [[3.2, 8.6], [12.2, 17.6], [21.2, 26.6]];
  const side = (a, b, door) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), holes = levels.flatMap(([p, q]) => open.map(([s, t]) => [s, t, p, q])); if (door) holes.push([l / 2 - door[0], l / 2 + door[0], F, F + door[1]]); n.wall(a, b, F, HI, cream, holes, { step: 3, stop: false }); const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = [-u[1], u[0]], P = (s, o) => [a[0] + u[0] * s - m[0] * o, a[1] + u[1] * s - m[1] * o];
    if (door) { n.bar(a, P(l / 2 - door[0], 0), F, HI); n.bar(P(l / 2 + door[0], 0), b, F, HI); n.bar(a, b, F + door[1], HI); } else n.bar(a, b, F, HI);
    for (const [p, q] of levels) for (const [s, t] of open) { n.wall(P(s, 1.8), P(t, 1.8), p, q, honeyDark, [], { stop: false, step: 9 }); n.sheet([...P(s, 1.8), p], [...P(t, 1.8), p], [...P(t, 0), p], [...P(s, 0), p], floor); n.sheet([...P(s, 0), q], [...P(t, 0), q], [...P(t, 1.8), q], [...P(s, 1.8), q], glow); n.wall(P(s, 0), P(s, 1.8), p, q, cream, [], { stop: false, step: 9 }); n.wall(P(t, 1.8), P(t, 0), p, q, cream, [], { stop: false, step: 9 }); lattice(n, P(s, 0.05), P(t, 0.05), p); }
    n.put(a[0], a[1], 0, Math.atan2(u[1], u[0]) / RAD, () => { for (const h of [F + 4.3, F + 8.7]) n.box(0, 0, h, l, 0.16, h + 0.4, brown, { faces: "NTB", step: 5 }); }); };
  side([HW, Y2], [HW, Y3], [1.7, 3.2]); side([HW, Y3], [-HW, Y3]); side([-HW, Y3], [-HW, Y2], [1.7, 3.2]);
  n.wall([-HW, Y2], [HW, Y2], F, HI, cream, [[HW - WS, HW + WS, F, 11.4]], { step: 3 }); n.box(-WS, Y2, 11.3, WS, Y2 + 0.14, 11.8, brown, { faces: "NB" });
  // 둥근 우물을 받치는 네모 기둥 여덟
  for (const e of [-1, 1]) for (const [x, y] of [[11.6, Y2 + 3.4], [11.6, Y3 - 3.3], [11.6, CY - 5.2], [11.6, CY + 5.2]]) { n.box(e * x - 0.65, y - 0.65, F, e * x + 0.65, y + 0.65, HI, brown, { faces: "NSEW", step: 3.4, stop: true }); n.box(e * x - 0.75, y - 0.75, F, e * x + 0.75, y + 0.75, F + 0.35, dark, { faces: "NSEWT" }); n.box(e * x - 0.78, y - 0.78, HI - 0.6, e * x + 0.78, y + 0.78, HI, gold, { faces: "NSEWB" }); }
  // 천장과 돔 아래의 둥근 빛
  for (let i = 0; i < 40; i++) { const a = hole[i], b = hole[(i + 1) % 40], out = ([x, y]) => { const dx = x - c[0], dy = y - c[1], k = Math.min(HW / Math.max(1e-6, Math.abs(dx)), (dy > 0 ? Y3 - CY : CY - Y2) / Math.max(1e-6, Math.abs(dy))); return [c[0] + dx * k, c[1] + dy * k]; }; n.sheet([...a, HI], [...b, HI], [...out(b), HI], [...out(a), HI], white); }
  n.lathe(...c, [[DRUM, HI + 2.4], [DRUM, HI]], gold, { n: 40 }); n.lathe(...c, [[DRUM + 0.9, HI + 2.4], [DRUM, HI + 2.4]], glow, { n: 40 }); n.lathe(...c, [[DRUM - 1.4, HI + 4.6], [DRUM + 0.9, HI + 2.4]], white, { n: 40 }); n.lathe(...c, [[DRUM - 1.8, HI + 5.2], [DRUM - 1.4, HI + 4.6]], gold, { n: 40 }); disc(n, ...c, HI + 5.2, DRUM - 1.8, skin("#FFF6E2", "plain", { emit: 0.85 }), { down: true, k: 40 });
  for (let i = 0; i < 16; i++) { const t = (i * Math.PI) / 8; n.rod([c[0] + Math.cos(t) * 1.6, c[1] + Math.sin(t) * 1.6, HI + 5.1], [c[0] + Math.cos(t) * (DRUM - 1.8), c[1] + Math.sin(t) * (DRUM - 1.8), HI + 5.1], 0.07, gold, { n: 4, cap: false }); } for (const r of [1.6, 4.4]) n.lathe(...c, [[r, HI + 5.05], [r + 0.16, HI + 5.05]], gold, { n: 40 });
  for (const [x, y] of [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5]]) n.lamp(c[0] + x, c[1] + y, HI + 0.3, { wide: 5, deep: 5, power: 62, warm: 0.5, show: false }); for (const e of [-1, 1]) for (const y of [Y2 + 2.4, CY, Y3 - 2.4]) n.lamp(e * 13.2, y, HI - 0.03, { wide: 1.4, deep: 1.4, power: 17, warm: 0.6 });
  // 두 회의장의 문패와 닫힌 맞은편 문, 붉은 길
  n.box(-WS + 0.6, Y2, F + 0.008, WS - 0.6, Y2 + 2.6, F + 0.014, red, { faces: "T" });
  n.put(-HW, CY, F, -90, () => { for (const e of [-1, 1]) n.box(e * 1.86 - 0.16, 0, 0, e * 1.86 + 0.16, 0.12, 3.4, deep, { faces: "NEWT" }); n.box(-2.02, 0, 3.2, 2.02, 0.12, 3.5, deep, { faces: "NEWTB" }); n.sign(0, 0.05, 3.86, 2.3, 0.46, "본회의장", { ink: "#6B4A1E", weight: 700 }); });
  n.put(HW, CY, F, 90, () => { n.box(-1.86, -0.02, 0, 1.86, 0.1, 3.4, deep, { faces: "NEWT" }); for (const e of [-1, 1]) { n.box(e * 0.86 - 0.78, 0.1, 0.05, e * 0.86 + 0.78, 0.15, 3.15, honeyDark, { faces: "NEWT" }); n.box(e * 0.18 - 0.03, 0.15, 0.9, e * 0.18 + 0.03, 0.21, 1.9, gold, { faces: "NEWTB" }); } n.sign(0, 0.05, 3.86, 5.2, 0.42, "예산결산특별위원회 회의장", { ink: "#6B4A1E", weight: 700 }); n.bar([-1.8, 0.05], [1.8, 0.05], 0, 3.2); });
  for (const e of [-1, 1]) n.put(e * 9.2, Y3 - 0.7, F, 180, () => { n.box(-1.6, -0.3, 0.34, 1.6, 0.3, 0.48, dark, { faces: "NSEWTB", stop: true }); for (const x of [-1.2, 1.2]) n.box(x - 0.14, -0.24, 0, x + 0.14, 0.24, 0.34, brown, { faces: "NSEW" }); });
}

// 로텐더홀에서 본회의장으로 드는 짧은 길
function passage(n) {
  const x0 = PX + R1 * Math.cos(9 * RAD), a = CY - 4.2, b = CY + 4.2; n.flat([[x0 + 0.25, a], [-HW, a], [-HW, b], [x0 + 0.25, b]], F, grey); n.flat([[x0 + 0.25, a], [-HW, a], [-HW, b], [x0 + 0.25, b]], F + 4, white, { down: true });
  n.wall([x0 + 0.2, a], [-HW - 0.25, a], F, F + 4, slat); n.wall([-HW - 0.25, b], [x0 + 0.2, b], F, F + 4, slat); n.wall([-HW - 0.25, a], [-HW - 0.25, b], F, F + 4, cream, [[2.5, 5.9, F, F + 3.2]]); n.wall([x0 + 0.25, b], [x0 + 0.25, a], F, F + 4, slat, [[4.2 - 1.6, 4.2 + 1.6, F, F + 2.9]]);
  for (const e of [-1, 1]) { const y = CY + e * 1.7; n.sheet(...(e > 0 ? [[-HW, y, F], [-HW - 0.25, y, F], [-HW - 0.25, y, F + 3.2], [-HW, y, F + 3.2]] : [[-HW - 0.25, y, F], [-HW, y, F], [-HW, y, F + 3.2], [-HW - 0.25, y, F + 3.2]]), deep); n.bar([-HW, y], [-HW - 0.25, y], F, F + 3.2); const z = CY + e * 1.6; n.sheet(...(e > 0 ? [[x0 + 0.25, z, F], [x0 - 0.1, z, F], [x0 - 0.1, z, F + 2.9], [x0 + 0.25, z, F + 2.9]] : [[x0 - 0.1, z, F], [x0 + 0.25, z, F], [x0 + 0.25, z, F + 2.9], [x0 - 0.1, z, F + 2.9]]), deep); n.bar([x0 - 0.1, z], [x0 + 0.25, z], F, F + 2.9); }
  n.sheet([-HW - 0.25, CY - 1.7, F + 3.2], [-HW - 0.25, CY + 1.7, F + 3.2], [-HW, CY + 1.7, F + 3.2], [-HW, CY - 1.7, F + 3.2], deep); n.sheet([x0 - 0.1, CY - 1.6, F + 2.9], [x0 - 0.1, CY + 1.6, F + 2.9], [x0 + 0.25, CY + 1.6, F + 2.9], [x0 + 0.25, CY - 1.6, F + 2.9], deep); n.flat(box4(-HW - 0.25, CY - 1.7, -HW, CY + 1.7), F + 0.003, dark); n.flat(box4(x0 - 0.3, CY - 1.6, x0 + 0.25, CY + 1.6), F + 0.003, grey); n.deck(box4(x0 - 0.5, CY - 1.6, x0 + 0.4, CY + 1.6), F);
  for (const x of [-22.4, -18]) n.lamp(x, CY, F + 3.98, { wide: 0.5, deep: 4, power: 4, warm: 0.6 });
}

// ── 본회의장 (제자리 좌표: 의장석 쪽이 +y, 부채꼴의 가운데가 원점) ──

const rowR = (k) => 24.2 - GAP * k, rowH = (k) => -STEP * (k + 1), A = 99, K = 22;
function chamber(n) {
  // 바닥: 뒤에서 앞으로 한 줄에 12cm씩 낮아진다
  band(n, [R1 + 0.2, 0], [rowR(0) + 0.5, 0], grey, -A, A, K); n.deck([...curve(R1 + 0.4, -A, A, K), ...curve(rowR(0) + 0.45, -A, A, K).reverse()], 0);
  for (let k = 0; k < ROWS; k++) {
    const r0 = rowR(k) + 0.5, r1 = r0 - GAP, h = rowH(k); band(n, [r0, h], [r1, h], grey, -A, A, K); band(n, [r0, h + STEP], [r0, h], grey, -A, A, K); n.deck([...curve(r0 + 0.05, -A, A, K), ...curve(r1 - 0.05, -A, A, K).reverse()], h); desks(n, rowR(k), h);
  }
  const r = rowR(ROWS - 1) + 0.5 - GAP; band(n, [r, FRONT], [0, FRONT], grey, -A, A, K); n.flat(box4(-24.2, 0, 24.2, WALL), FRONT - 0.004, grey, { step: 3 });
  // 아래쪽 뒷벽: 방청석 밑의 짙은 나무 골
  const arc = [-96, -84, -66, -57, -48, -39, -30, -21, -9, 9, 21, 30, 39, 48, 57, 66, 84, 96];
  for (let i = 0; i + 1 < arc.length; i++) { const p = polar(R1, arc[i]), q = polar(R1, arc[i + 1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), mid = arc[i] === -9; n.wall(p, q, FRONT, GAL, slat, mid ? [[l / 2 - 1.6, l / 2 + 1.6, FRONT, 2.9]] : [], { step: 3 }); }
  for (const d of [-75, -43.5, 43.5, 75]) n.put(...polar(R1 * 0.997, d), Math.abs(d) > 70 ? rowH(1) : 0, d, () => { n.box(-1.1, 0, 0, 1.1, 0.06, 2.6, deep, { faces: "NEWT" }); n.box(-0.01, 0.06, 0, 0.01, 0.065, 2.6, black, { faces: "N" }); n.sign(0, 0.03, 2.82, 0.62, 0.22, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 }); });
  // 옆벽과 앞벽
  const s = polar(R1, 96), t = polar(R2, 96); for (const e of [-1, 1]) { const p = [e * s[0], s[1]], q = [e * 24, WALL], P = [e * t[0], t[1]]; e > 0 ? n.wall(p, q, FRONT, GAL, slat) : n.wall(q, p, FRONT, GAL, slat); e > 0 ? n.wall(P, q, GAL, TOP, slat, [], { step: 3 }) : n.wall(q, P, GAL, TOP, slat, [], { step: 3 }); }
  n.wall([24, WALL], [-24, WALL], FRONT, TOP, slat, [], { step: 2.4 });
}

// 한 줄의 책상과 의자. 통로 일곱이 여덟 토막으로 나눈다
function desks(n, r, h) {
  const w = (0.6 / r) / RAD, ends = [-END, ...AISLES.flatMap((d) => [d - w, d + w]), END];
  for (let i = 0; i < ends.length; i += 2) {
    const a = ends[i], b = ends[i + 1], long = (b - a) * RAD * r, count = Math.floor(long / 1.12), k = long > 3 ? 3 : 2, f = r - 0.98, g = r - 0.42; if (!count) continue;
    band(n, [f, h + 0.86], [f, h], honey, a, b, k); n.lathe(0, 0, [[f, h], [f, h + 0.86]].reverse(), honey, { n: 1, from: a - 90, to: a - 90 }); // 앞판
    band(n, [f + 0.12, h + 0.86], [f, h + 0.86], honeyDark, a, b, k); band(n, [g, h + 0.74], [f + 0.1, h + 0.74], honey, a, b, k); n.lathe(0, 0, [[f + 0.1, h + 0.74], [f + 0.1, h + 0.86]], honeyDark, { n: k, from: a - 90, to: b - 90 }); n.lathe(0, 0, [[g, h + 0.66], [g, h + 0.74]], honeyDark, { n: k, from: a - 90, to: b - 90 }); n.lathe(0, 0, [[f + 0.03, h], [f + 0.03, h + 0.74]], honeyDark, { n: k, from: a - 90, to: b - 90 });
    for (const [d, e] of [[a, -1], [b, 1]]) { const p = polar(g, d), q = polar(f, d), m = [[...p, h], [...q, h], [...q, h + 0.86], [...p, h + 0.74]]; n.sheet(...(e > 0 ? m : [m[1], m[0], m[3], m[2]]), honey); }
    n.stop([...curve(g + 0.72, a, b, k), ...curve(f, a, b, k).reverse()], h + 0.95, h);
    for (let j = 0; j < count; j++) { const d = a + ((j + 0.5) * (b - a)) / count; n.put(...polar(r, d), h, d, () => {
      n.sheet([0.25, 0.04, 0.46], [-0.25, 0.04, 0.46], [-0.24, -0.06, 0.98], [0.24, -0.06, 0.98], ivory); n.sheet([-0.27, -0.06, 0.4], [0.27, -0.06, 0.4], [0.25, -0.15, 0.98], [-0.25, -0.15, 0.98], ivory); n.sheet([0.24, -0.06, 0.98], [-0.24, -0.06, 0.98], [-0.25, -0.15, 0.98], [0.25, -0.15, 0.98], ivory); n.sheet([-0.27, 0.02, 0.46], [0.27, 0.02, 0.46], [0.27, 0.44, 0.47], [-0.27, 0.44, 0.47], ivory); n.sheet([-0.27, -0.06, 0.4], [-0.27, -0.06, 0.46], [-0.27, 0.44, 0.47], [-0.27, 0.44, 0.4], honeyDark); n.sheet([0.27, 0.44, 0.4], [0.27, 0.44, 0.47], [0.27, -0.06, 0.46], [0.27, -0.06, 0.4], honeyDark);
      n.sheet([-0.17, 0.68, 0.76], [0.17, 0.68, 0.76], [0.17, 0.76, 0.98], [-0.17, 0.76, 0.98], screen); n.sheet([0.17, 0.765, 0.76], [-0.17, 0.765, 0.76], [-0.17, 0.765, 0.98], [0.17, 0.765, 0.98], black);
    }); }
  }
}

// 방청석: 앞으로 내민 둥근 발코니. 보이기만 한다
function gallery(n) {
  band(n, [LIP, GAL + 0.9], [LIP, GAL - 0.5], deep, -84, 84, 28); band(n, [LIP + 0.25, GAL + 0.9], [LIP, GAL + 0.9], granite, -84, 84, 28); band(n, [LIP, GAL - 0.5], [LIP + 0.01, GAL - 0.5], deep, -84, 84, 28); n.lathe(0, 0, [[LIP, GAL - 0.5], [R1 + 0.1, GAL - 0.5]], white, { n: 28, from: -174, to: -6 }); n.lathe(0, 0, [[LIP + 0.25, GAL], [LIP + 0.25, GAL + 0.9]], deep, { n: 28, from: -174, to: -6 }); band(n, [LIP - 0.01, GAL + 0.62], [LIP - 0.01, GAL + 0.54], gold, -84, 84, 28);
  for (const e of [-1, 1]) { const p = polar(LIP, e * 84), q = polar(R2, e * 84), m = [[...p, GAL - 0.5], [...q, GAL - 0.5], [...q, GAL + 0.9], [...p, GAL + 0.9]]; n.sheet(...(e > 0 ? m : [m[1], m[0], m[3], m[2]]), deep, { step: 3 }); }
  let r = LIP + 0.25; for (let k = 0; k < 6; k++) { const c = 24.6 + k * 1.02, h = GAL + k * 0.36, out = k < 5 ? c + 0.14 : R2; band(n, [out, h], [r, h], grey, -84, 84, 22); if (k < 5) band(n, [out, h + 0.36], [out, h], deep, -84, 84, 22); for (const [a, b] of [[-82, -52], [-49, -26], [-23, -1.6], [1.6, 23], [26, 49], [52, 82]]) if (k < 5) D.row(n, curve(c, a, b, 3), h, { hex: "#E3DAC4", back: "#CFC4AA", wide: 0.56, tall: 0.82, stop: false }); r = out; }
  band(n, [R2 - 2.4, TOP], [R2 - 0.5, TOP - 1], slat, -A, A, 28); band(n, [R2 - 0.5, TOP - 1], [R2, TOP - 2.8], slat, -A, A, 28); band(n, [R2, TOP - 2.8], [R2, GAL], slat, -A, A, 28); // 벽이 천장으로 둥글게 말려 오른다
  for (const d of [-66, -40, -14, 14, 40, 66]) n.lamp(...polar(25.2, d), GAL - 0.53, { wide: 0.6, deep: 0.6, power: 3.2, warm: 0.6 });
}

// 금빛 주름 테를 두른 둥근 빛천장
function crown(n) {
  const c = [0, -9.5], r = 9.6, ring = Array.from({ length: 48 }, (_, i) => (i / 48) * 2 * Math.PI), at = (t, q, h) => [c[0] + Math.cos(t) * q, c[1] + Math.sin(t) * q, h];
  for (let i = 0; i < 48; i++) { const a = ring[i], b = ring[(i + 1) % 48], out = (t) => { const x = Math.cos(t), y = Math.sin(t), k = Math.min(31 / Math.max(1e-6, Math.abs(x)), (y > 0 ? WALL - c[1] : 22) / Math.max(1e-6, Math.abs(y))); return [c[0] + x * k, c[1] + y * k, TOP]; }; n.sheet(at(a, r + 0.7, TOP), at(b, r + 0.7, TOP), out(b), out(a), deep); }
  const fold = skin("#D9A83E", "ribs", { gloss: 0.5, emit: 0.3 }), lit = skin("#FFEFC6", "plain", { emit: 0.8 }), wire = skin("#7A5A2C", "metal", { gloss: 0.5 }), h = TOP + 1.7;
  n.lathe(...c, [[r, TOP + 1.8], [r + 0.15, TOP + 0.4], [r + 0.7, TOP - 0.35]], fold, { n: 64 }); n.lathe(...c, [[r + 0.7, TOP - 0.35], [r + 0.78, TOP + 0.02]], wire, { n: 64 }); disc(n, ...c, h, r + 0.02, lit, { down: true, k: 48 });
  // 세모 그물과 알전구
  const s = 1.5, on = (x, y) => Math.hypot(x, y) < r - 0.1; for (const t of [0, 60, 120]) { const u = [Math.cos(t * RAD), Math.sin(t * RAD)], m = [-u[1], u[0]]; for (let i = -7; i <= 7; i++) { const o = i * s * 0.866, l = Math.sqrt(Math.max(0, r * r - o * o)); if (l > 0.5) { const p = [c[0] + m[0] * o - u[0] * l, c[1] + m[1] * o - u[1] * l], q = [c[0] + m[0] * o + u[0] * l, c[1] + m[1] * o + u[1] * l], w = [m[0] * 0.07, m[1] * 0.07]; n.sheet([p[0] + w[0], p[1] + w[1], h - 0.06], [q[0] + w[0], q[1] + w[1], h - 0.06], [q[0] - w[0], q[1] - w[1], h - 0.06], [p[0] - w[0], p[1] - w[1], h - 0.06], wire); } } }
  for (let j = -7; j <= 7; j++) for (let i = -9; i <= 9; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * s, y = j * s * 0.866; if (on(x, y)) n.lathe(c[0] + x, c[1] + y, [[0, h - 0.52], [0.13, h - 0.4], [0.05, h - 0.08]], glow, { n: 5 }); }
  for (let i = 0; i < 30; i++) { const t = (i / 30) * 2 * Math.PI, q = i % 2 ? 12.4 : 14.6, [x, y] = at(t, q, 0); if (y < WALL - 0.6 && Math.hypot(x, y) < 27.6) n.sheet([x - 0.13, y + 0.13, TOP - 0.01], [x + 0.13, y + 0.13, TOP - 0.01], [x + 0.13, y - 0.13, TOP - 0.01], [x - 0.13, y - 0.13, TOP - 0.01], glow); }
  for (const [x, y] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) n.lamp(c[0] + x, c[1] + y, TOP + 0.1, { wide: 6, deep: 6, power: 52, warm: 0.7, show: false }); for (const [x, y] of [[-20, -6], [20, -6], [-13, -19], [13, -19], [-14, 5], [14, 5], [0, -24]]) n.lamp(x, y, TOP - 0.05, { wide: 1, deep: 1, power: 13, warm: 0.7, show: false }); n.lamp(0, 4.4, TOP - 0.05, { wide: 4, deep: 0.6, power: 24, warm: 0.6, show: false });
}

// 앞벽의 문장과 의장석, 발언대와 둥근 속기사석
function chair(n) {
  const P = FRONT + 0.75, y = WALL;
  // 위로 살짝 좁아지는 크림색 벽과 금빛 문장
  n.sheet([-7.2, y - 0.25, FRONT], [7.2, y - 0.25, FRONT], [6.7, y - 0.25, 9.4], [-6.7, y - 0.25, 9.4], pale, { step: 1.8 }); for (const e of [-1, 1]) { const m = [[e * 7.2, y - 0.25, FRONT], [e * 7.2, y, FRONT], [e * 6.7, y, 9.4], [e * 6.7, y - 0.25, 9.4]]; n.sheet(...(e > 0 ? m : [m[1], m[0], m[3], m[2]]), pale); } n.sheet([-6.7, y - 0.25, 9.4], [6.7, y - 0.25, 9.4], [6.7, y, 9.4], [-6.7, y, 9.4], pale);
  n.put(0, y - 0.25, 5.4, 180, () => {
    const face = (r, z, s, k = 36, wave = 0, lobes = 5) => { const o = n.dot([0, z, 0], [0, 1, 0], 0, 0, s), e = Array.from({ length: k + 1 }, (_, i) => { const t = (i / k) * 2 * Math.PI, q = r * (1 + wave * Math.cos(lobes * (t - Math.PI / 2))); return n.dot([Math.cos(t) * q, z, Math.sin(t) * q], [0, 1, 0], 0, 0, s); }); for (let i = 0; i < k; i++) n.heap.face(o, e[i + 1], e[i]); };
    face(1.25, 0.06, skin("#6E3A24", "grain", { gloss: 0.4 })); face(1.12, 0.07, gold); face(1.02, 0.08, skin("#6E3A24", "grain", { gloss: 0.4 })); face(0.84, 0.1, gold, 60, 0.13); face(0.42, 0.12, skin("#5A3418")); face(0.36, 0.13, gold); n.sign(0, 0.15, 0, 0.56, 0.36, "국회", { ink: "#5A3418", weight: 700 }); // 무궁화 꼴의 둥근 판
  });
  // 양옆의 전광판과 위쪽의 유리방
  for (const e of [-1, 1]) { n.put(e * 12.6, y, 2.4, 180, () => { n.box(-3, 0, 0, 3, 0.18, 3.2, black, { faces: "NEWTB" }); n.sheet([2.86, 0.19, 0.12], [-2.86, 0.19, 0.12], [-2.86, 0.19, 3.08], [2.86, 0.19, 3.08], skin("#1D3558", "plain", { emit: 0.4 })); n.sign(0, 0.21, 1.9, 4, 0.6, "제1회의장", { ink: "#EAF2FF", glow: 1, weight: 700 }); n.sign(0, 0.21, 1, 3.6, 0.36, "본회의 준비 중", { ink: "#BFD4F0", glow: 1 }); }); n.put(e * 20, y, 4.2, 180, () => { n.box(-2.6, 0, 0, 2.6, 0.1, 2, black, { faces: "NEWTB" }); n.sheet([2.5, 0.11, 0.1], [-2.5, 0.11, 0.1], [-2.5, 0.11, 1.9], [2.5, 0.11, 1.9], skin("#8FB0C4", "plain", { emit: 0.3, gloss: 0.8 })); for (const x of [-0.85, 0.85]) n.box(x - 0.04, 0.11, 0, x + 0.04, 0.16, 2, black, { faces: "NEW" }); }); }
  // 단: 두 턱을 올라 의장석에 이른다
  n.box(-9, 5, FRONT, 9, y - 0.25, FRONT + 0.38, grey, { faces: "SEWT", step: 3 }); n.box(-8, 5.6, FRONT + 0.38, 8, y - 0.25, P, grey, { faces: "SEWT", step: 3 }); n.deck(box4(-9, 5, 9, y), FRONT + 0.38); n.deck(box4(-8, 5.6, 8, y), P);
  const desk = (x0, x1, yy, h, low) => { n.box(x0, yy, low, x1, yy + 0.7, h, deep, { faces: "NSEW", stop: true }); n.box(x0 - 0.06, yy - 0.06, h, x1 + 0.06, yy + 0.78, h + 0.07, deep, { faces: "NSEWTB" }); const k = Math.max(1, Math.round((x1 - x0) / 1.1)), w = (x1 - x0) / k; for (let i = 0; i < k; i++) n.box(x0 + i * w + 0.1, yy - 0.03, low + 0.14, x0 + (i + 1) * w - 0.1, yy, h - 0.1, wine, { faces: "SEWTB" }); };
  desk(-1.6, 1.6, 6.4, P + 1.35, P); for (const e of [-1, 1]) { desk(e > 0 ? 1.8 : -4.4, e > 0 ? 4.4 : -1.8, 6.1, P + 1.02, P); desk(e > 0 ? 4.6 : -7.4, e > 0 ? 7.4 : -4.6, 5.8, P + 0.8, P); for (const x of [2.5, 3.7]) seat(n, e * x, 7.25, P); for (const x of [5.4, 6.6]) seat(n, e * x, 7, P); }
  // 의장 의자: 등받이가 높은 밝은 갈색 가죽
  n.put(0, 7.55, P, 180, () => { const hide = skin("#B5713A", "plain", { gloss: 0.4 }); n.box(-0.7, -0.6, 0, 0.7, 0.55, 0.3, deep, { faces: "NSEWT" }); n.soft(-0.36, -0.08, 0.6, 0.36, 0.5, 0.8, 0.06, hide, { n: 1, under: true }); n.box(-0.36, -0.24, 0.7, 0.36, -0.1, 2, hide, { faces: "NSEWT" }); n.box(-0.42, -0.26, 1.96, 0.42, -0.08, 2.1, deep, { faces: "NSEWTB" }); for (const e of [-1, 1]) n.box(e * 0.4 - 0.05, -0.2, 0.7, e * 0.4 + 0.05, 0.4, 1.02, deep, { faces: "NSEWT" }); n.rod([0, 0.2, 0.3], [0, 0.2, 0.6], 0.06, black, { n: 6, cap: false }); n.stop(box4(-0.45, -0.3, 0.45, 0.5), 2); });
  // 발언대와 짙은 돌로 두른 둥근 자리
  n.lathe(0, 1.5, [[3.1, FRONT], [3.1, FRONT + 0.78]], granite, { n: 30, from: -190, to: 10 }); n.lathe(0, 1.5, [[3.1, FRONT + 0.78], [2.55, FRONT + 0.78]], granite, { n: 30, from: -190, to: 10 }); n.lathe(0, 1.5, [[2.55, FRONT + 0.78], [2.55, FRONT]], granite, { n: 30, from: -190, to: 10 }); { const p = (r) => Array.from({ length: 13 }, (_, i) => { const t = ((-190 + (200 * i) / 12) * Math.PI) / 180; return [Math.cos(t) * r, 1.5 + Math.sin(t) * r]; }); n.stop([...p(3.1), ...p(2.5).reverse()], FRONT + 0.78, FRONT); }
  n.box(-0.9, 0.9, FRONT, 0.9, 1.5, FRONT + 0.72, honeyDark, { faces: "NSEWT", stop: true }); for (const x of [-0.5, 0.5]) seat(n, x, 2.1, FRONT);
  n.put(0, 4.3, FRONT, 0, () => { n.box(-0.75, -0.55, 0, 0.75, 0.6, 0.3, deep, { faces: "NSEWT" }); n.box(-0.55, -0.3, 0.3, 0.55, 0.2, 1.35, deep, { faces: "NSEW", stop: true }); n.sheet([-0.66, -0.38, 1.46], [0.66, -0.38, 1.46], [0.66, 0.26, 1.32], [-0.66, 0.26, 1.32], deep); n.box(-0.4, -0.33, 0.5, 0.4, -0.3, 1.2, wine, { faces: "S" }); for (const x of [-0.2, 0.2]) n.rod([x, -0.1, 1.4], [x * 0.6, 0.12, 1.82], 0.012, black, { n: 4 }); });
  // 국기
  n.put(-6.2, 8.1, P, 0, () => { n.lathe(0, 0, [[0.24, 0], [0.24, 0.05], [0.025, 0.09], [0.02, 3.3]], gold, { n: 10 }); n.lathe(0, 0, [[0, 3.28], [0.06, 3.35], [0, 3.42]], gold, { n: 8 }); n.lathe(0, -0.06, [[0.24, 1.3], [0.2, 2.1], [0.05, 3.2]], skin("#F4F2EC", "cloth"), { n: 12 }); n.lathe(0, -0.07, [[0.21, 2.02], [0.18, 2.3]], skin("#B3313A", "cloth"), { n: 6, from: 200, to: 310 }); n.lathe(0, -0.07, [[0.235, 1.74], [0.21, 2.02]], skin("#1F3F86", "cloth"), { n: 6, from: 200, to: 310 }); });
}
function seat(n, x, y, h) { n.put(x, y, h, 180, () => { n.box(-0.26, -0.2, 0.4, 0.26, 0.24, 0.48, ivory, { faces: "NSEWT" }); n.box(-0.25, -0.26, 0.5, 0.25, -0.18, 1, ivory, { faces: "NSEWT" }); n.stop(box4(-0.25, -0.25, 0.25, 0.22), 0.9); }); }
