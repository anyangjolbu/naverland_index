// 예술의전당 한가람미술관 안: 광장을 보는 긴 유리벽의 문에서 로비를 지나 1층의 1전시실과 2전시실로 든다.
// 방의 자리와 크기는 미술관이 공개한 1층 약도를 건물 겉(tour-site-arts.js의 hangaram)의 톱니꼴에 맞추어 재었다.
// 걸린 그림과 조각은 모두 이 파일에서 지어낸 것이다. 실제 작품은 하나도 옮기지 않는다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside15";
import * as D from "./tour-decor.js?v=20261226inside15";

export const SITE = {
  name: "예술의전당 한가람미술관", short: "한가람미술관", at: [1769.15, -2906.18], n: [0.3515, -0.9362], h: 41.25, wide: 6, tall: 2.9,
  sure: "실제: 1층 로비와 1·2전시실, 계단과 승강기의 자리와 크기(공개된 층 약도), 전시실 높이 3.6m, 빛나는 젖빛 유리벽, 회색 타일, 흰 벽과 네모 기둥, 검은 문(공식 사진). 어림: 한쪽이 높은 천장의 높이, 가벽과 등의 자리, 안내대. 2전시실은 남쪽을 8m쯤 줄였다. 그림과 조각은 지어낸 것",
};

const H = 3.6, RAD = Math.PI / 180;
const WHITE = skin("#F3F2EE", "paper"), CEIL = skin("#F6F5F2", "plain", { emit: 0.06 }), TILE = skin("#C3C4C4", "tile", { gloss: 0.4, size: 1.2 }), STONE = skin("#D6D4CE", "tile", { gloss: 0.25, size: 0.9 }), CEMENT = skin("#A9A299", "stone", { gloss: 0.5 }), BLACK = skin("#1D1D1E", "plain", { gloss: 0.35 }), DARK = skin("#2C2C2D", "metal", { gloss: 0.5 });
const OAK = skin("#B79B78", "grain", { gloss: 0.3 }), STEEL = skin("#B9BDC0", "metal", { gloss: 0.75 }), BULB = skin("#FFFBF2", "plain", { emit: 1 }), GRID = skin("#ECEBE8", "plain", { gloss: 0.2 }), MILK = skin("#C4D8D4", "plain", { gloss: 0.7, emit: 0.2 }), MIST = skin("#E6F3EF", "plain", { gloss: 0.7, emit: 0.55 }), SEAM = skin("#8FA5A1", "plain", { gloss: 0.6 });

const down = [0, 0, -1], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
function disc(n, [x, y, h], m, r, s, k = 8, from = 0, to = 360) { // 동그란 판(또는 부채꼴). m은 앞을 보는 쪽
  const a = Math.abs(m[2]) > 0.9 ? [1, 0, 0] : [-m[1], m[0], 0], b = cross(m, a), o = n.dot([x, y, h], m, 0, 0, s), whole = to - from >= 360, e = Array.from({ length: whole ? k : k + 1 }, (_, i) => { const t = (from + ((to - from) * i) / k) * RAD, c = Math.cos(t) * r, z = Math.sin(t) * r; return n.dot([x + a[0] * c + b[0] * z, y + a[1] * c + b[1] * z, h + a[2] * c + b[2] * z], m, c, z, s); });
  for (let i = 0; i < k; i++) n.heap.face(o, e[i], e[(i + 1) % e.length]);
}
const spots = (n, xs, ys, h, r = 0.1) => { for (const x of xs) for (const y of ys) disc(n, [x, y, h - 0.01], down, r, BULB, 7); };
const steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };

// ── 지어낸 그림과 조각 ──────────────────────────────────────

const PALETTES = [["#EFE7D8", "#D9573A", "#2F4A63", "#E2B04A", "#8FA79A"], ["#E9ECEC", "#1F3A5A", "#5C8FB0", "#D8C7A3", "#B4483A"], ["#F2ECE2", "#3C5B46", "#A8B57A", "#D98E5A", "#33312E"], ["#20242C", "#E7D9BC", "#C96A4A", "#6E88A0", "#D9B24C"], ["#EDE4E0", "#8E4A62", "#D7A1A0", "#4E5C74", "#C8B890"], ["#F4F1EA", "#26282B", "#8B8F92", "#C5C2BA", "#B8452F"]];
// 벽에 건 그림 하나: 폭 w, 높이 t, 아래 끝의 높이 h. 앞은 +y. 씨앗마다 꼴과 색이 다르다
function work(n, w, t, h, seed) {
  const roll = dice(seed * 977 + 13), pal = PALETTES[seed % PALETTES.length], color = (i) => skin(pal[i % 5], "cloth"), kind = seed % 5, b = 0.04;
  n.box(-w / 2 - b, 0.003, h - b, w / 2 + b, 0.05, h + t + b, seed % 3 ? skin("#E7E1D5", "grain") : BLACK, { faces: "NEWTB" });
  const rect = (x0, h0, x1, h1, s, y) => n.sheet([x1, y, h + h0], [x0, y, h + h0], [x0, y, h + h1], [x1, y, h + h1], s), L = -w / 2, R = w / 2;
  if (kind === 4) rect(L, 0, R, t, skin("#E8E2D6", "art", { seed: roll(), gloss: 0.1 }), 0.052); else rect(L, 0, R, t, color(0), 0.052);
  if (kind === 0) { let x = L; for (let i = 0; i < 6 && x < R - 0.1; i++) { const d = Math.min(R - x, w * (0.06 + roll() * 0.2)); rect(x, 0, x + d, t * (0.35 + roll() * 0.65), color(1 + ((i + seed) % 4)), 0.056); x += d + w * 0.04 * roll(); } } // 세운 띠
  if (kind === 1) for (let i = 0; i < 4; i++) { const r = Math.min(w, t) * (0.12 + roll() * 0.17), x = L + r + roll() * (w - 2 * r), z = r + roll() * (t - 2 * r); disc(n, [x, 0.056 + i * 0.004, h + z], [0, 1, 0], r, color(1 + i), 20); } // 겹친 동그라미
  if (kind === 2) { const k = Math.min(w * 0.72, t * 0.94), q = Math.min(w, t) * (0.25 + roll() * 0.2); for (let i = 0; i < 4; i++) disc(n, [R, 0.056 + i * 0.004, h], [0, 1, 0], k * (1 - i * (0.2 + roll() * 0.05)), color(1 + i), 12, 0, 90); for (let i = 0; i < 2; i++) disc(n, [L, 0.072 + i * 0.004, h + t], [0, 1, 0], q * (1 - i * 0.45), color(3 + i * 3), 10, 180, 270); } // 두 모서리에서 퍼지는 부채
  if (kind === 3) for (let i = 0; i < 4; i++) { // 겹친 능선
    const top = t * (0.8 - i * 0.18), P = Array.from({ length: 9 }, (_, k) => [R - (w * k) / 8, Math.max(0.03, top + (roll() - 0.5) * t * 0.16)]), y = 0.056 + i * 0.004; for (let k = 0; k < 8; k++) n.sheet([P[k][0], y, h], [P[k + 1][0], y, h], [P[k + 1][0], y, h + P[k + 1][1]], [P[k][0], y, h + P[k][1]], color(1 + i));
  }
  n.box(-w / 2 - 0.34, 0.002, 1.12, -w / 2 - 0.16, 0.012, 1.24, CEIL, { faces: "NEWTB" }); // 이름표 자리
}
const mid = (t) => Math.max(0.5, 1.52 - t / 2); // 그림의 가운데를 눈높이에
const hang = (n, x, y, turn, w, t, seed, h = mid(t)) => n.put(x, y, 0, turn, () => work(n, w, t, h, seed));

function plinth(n, x, y, kind, seed) { // 받침 위의 조각 셋: 쌓은 원반, 감긴 띠, 포갠 상자
  const w = kind === 1 ? 0.34 : 0.3, [a, b] = [skin(["#B8452F", "#2F4A63", "#D8A640"][seed % 3], "plain", { gloss: 0.5 }), skin("#E9E4DA", "stone", { gloss: 0.3 })];
  n.put(x, y, 0, seed * 23, () => {
    n.box(-w, -w, 0, w, w, 0.95, CEIL, { faces: "NSEWT", stop: true });
    if (kind === 0) for (let i = 0; i < 5; i++) { const r = 0.24 - i * 0.036, h = 0.95 + i * 0.16; n.lathe(Math.sin(i * 1.4) * 0.06, Math.cos(i * 1.4) * 0.05, [[0.02, h], [r, h + 0.02], [r, h + 0.13], [0.02, h + 0.16]], i % 2 ? b : a, { n: 14 }); }
    if (kind === 1) for (let i = 0; i < 26; i++) { const p = (k) => { const t = k / 26, q = t * Math.PI * 4; return [Math.cos(q) * 0.2 * (1 - t * 0.5), Math.sin(q) * 0.2 * (1 - t * 0.5), 1 + t * 0.85]; }; n.rod(p(i), p(i + 1), 0.045, a, { n: 6, cap: i === 25 }); }
    if (kind === 2) for (let i = 0; i < 4; i++) n.put(0, 0, 0.95 + i * 0.21, i * 27, () => { const s = 0.2 - i * 0.035; n.box(-s, -s, 0, s, s, 0.21, i % 2 ? b : a, { faces: "NSEWT" }); });
  });
}
const bench = (n, x, y, turn) => n.put(x, y, 0, turn, () => { n.box(-1, -0.24, 0.36, 1, 0.24, 0.44, OAK, { faces: "NSEWTB" }); for (const e of [-0.8, 0.8]) n.box(e - 0.03, -0.2, 0, e + 0.03, 0.2, 0.36, BLACK, { faces: "NSEW" }); n.stop(box4(-1, -0.24, 1, 0.24), 0.44); });

// ── 로비 ────────────────────────────────────────────────────

const G1 = [-3.1, 20.1, 41.2, 36.95], G2 = [32.8, 0.3, 50.3, 18]; // 1전시실과 2전시실의 안쪽 네모. 2전시실은 실제로 문보다 8m쯤 더 남쪽까지 가지만, 문의 바깥쪽(y<0)은 밖으로 치므로 줄였다
const ENTRY = [[-1.5, 1.5], [24, 27]], SIDE = [6.2, 9.2], DOOR = 2.9; // 1전시실의 문 둘, 2전시실의 문
const RING = [[-13.2, 0.02], [13.45, 0.02], [13.45, 0.3], [14.6, 0.3], [14.6, 9.8], [15.3, 9.8], [15.3, 6.9], [22.2, 6.9], [22.2, 9.8], [22.9, 9.8], [22.9, 0.3], [32.4, 0.3], [32.4, 19.7], [-10.1, 19.7], [-10.1, 27.6], [-30.8, 27.6], [-30.8, 18.4], [-22.2, 18.4], [-22.2, 9.3], [-13.2, 9.3]];

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.24;
  n.flat(box4(-W - 0.2, 0, W + 0.2, t), 0.002, DARK);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, DARK, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], DARK); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], DARK); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], DARK);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); n.bar([e * W, t], [e * (W + 0.2), t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.box(-W - 0.2, 0.18, T, W + 0.2, 0.3, T + 0.14, DARK, { faces: "NSTB" });
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

function lobby(n) {
  const hall = n.room("한가람미술관 로비", RING, { high: H });
  n.step = 1.6;
  n.flat(RING, 0, TILE); n.flat(RING, H, CEIL, { down: true }); door(n);
  // 광장을 보는 유리벽: 검은 살과 앉을 수 있는 낮은 턱
  for (const [a, b] of [[-13.2, -8.2], [-8.2, -3.2], [3.2, 8.4], [8.4, 13.45]]) { n.pane([a, 0.03], [b, 0.03], 0.46, H, { panes: 4, open: 0.86 }); n.bar([a, 0.03], [b, 0.03], 0, H); for (let i = 0; i <= 4; i++) { const x = a + ((b - a) * i) / 4; n.box(x - 0.04, 0.04, 0.46, x + 0.04, 0.2, H, DARK, { faces: "NEW" }); } }
  n.pane([-3.2, 0.03], [3.2, 0.03], DOOR + 0.14, H, { panes: 4, open: 0.8 }); n.bar([-3.2, 0.03], [3.2, 0.03], DOOR + 0.1, H);
  for (const [a, b] of [[-13.2, -3.4], [3.4, 13.45]]) { n.box(a, 0.04, 0, b, 0.7, 0.4, DARK, { faces: "NEW", stop: true }); n.box(a, 0.04, 0.4, b, 0.76, 0.47, OAK, { faces: "NEWTB" }); }
  // 바깥쪽의 돌벽과 안쪽의 흰 벽
  const wall = (i, s, holes = []) => n.wall(RING[i], RING[(i + 1) % RING.length], 0, H, s, holes);
  for (const i of [1, 2]) wall(i, STONE); for (const i of [15, 16, 17, 18, 19]) wall(i, STONE);
  wall(10, STONE); for (const i of [5, 6, 7]) wall(i, WHITE);
  wall(11, WHITE, [[SIDE[0] - 0.3, SIDE[1] - 0.3, 0, DOOR]]); wall(12, WHITE, ENTRY.map(([a, b]) => [32.4 - b, 32.4 - a, 0, DOOR])); wall(13, STONE); wall(14, WHITE);
  glassBox(n);
  // 천장: 줄지은 둥근 등과 두 줄의 검은 홈, 둥근 냉난방기
  const lit = (x, y) => (x > -13 || y > 9.6) && (x > -22 || y > 18.7) && !(x > 14.4 && x < 23 && y < 10.1) && !(x > 14 && y < 0.2 && x < 23) && !(y > 19.4 && x > -10.4) && !(y < 0.5 && x < 23);
  for (const x of steps(-30.8, 32.4, 2.35)) for (const y of steps(0.3, 27.6, 2.35)) if (lit(x, y)) disc(n, [x, y, H - 0.01], down, 0.1, BULB, 7);
  for (const y of [6.1, 14.9]) for (const x of [-13, 0.7]) n.sheet([x, y + 0.03, H - 0.005], [x + 13.6, y + 0.03, H - 0.005], [x + 13.6, y - 0.03, H - 0.005], [x, y - 0.03, H - 0.005], BLACK);
  for (const [x, y] of [[-7, 10.5], [7, 10.5], [-18, 14.5], [24.5, 14.5], [27.6, 5], [-22, 23]]) { disc(n, [x, y, H - 0.02], down, 0.55, GRID, 18); disc(n, [x, y, H - 0.03], down, 0.44, DARK, 18); disc(n, [x, y, H - 0.04], down, 0.38, GRID, 18); }
  for (const [x, y] of [[-9.5, 5], [-3.2, 6.5], [3.2, 6.5], [10, 5], [-15, 13], [-9, 15], [-3, 15.6], [3, 15.6], [9, 15.6], [15.5, 15.5], [22, 15.5], [28.6, 16], [27.6, 9.5], [27.6, 3.4], [-18, 17.5], [-14, 24], [-20.5, 24], [-27, 23]]) n.lamp(x, y, H - 0.05, { wide: 1.2, deep: 1.2, power: 10, warm: 0.35, show: false });
  furnish(n);
  return hall;
}

function glassBox(n) { // 계단과 승강기를 감싼 젖빛 유리 상자. 밑에서 빛이 올라온다
  const side = (a, b) => { // a→b의 왼쪽이 앞
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.round(l / 1.15); n.bar(a, b, 0, H);
    n.put(...a, 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => { for (const [h0, h1, s] of [[0, 0.28, MIST], [0.28, 1.1, skin("#D3E6E1", "plain", { gloss: 0.7, emit: 0.36 })], [1.1, H, MILK]]) n.sheet([l, 0, h0], [0, 0, h0], [0, 0, h1], [l, 0, h1], s, { step: 1.6 }); for (let i = 0; i <= k; i++) { const x = (l * i) / k; n.box(x - 0.014, 0, 0, x + 0.014, 0.012, H, SEAM, { faces: "N" }); if (i < k) for (const h of [0.04, 1.2, 2.5]) n.box(x + 0.02, 0, h, x + 0.1, 0.03, h + 0.06, STEEL, { faces: "NEWT" }); } });
  };
  side([14.6, 0.3], [14.6, 9.8]); side([22.9, 9.8], [22.9, 0.3]);
  for (const [a, b] of [[14.6, 15.3], [22.2, 22.9]]) { n.sheet([b, 9.805, 0], [a, 9.805, 0], [a, 9.805, H], [b, 9.805, H], MILK); n.bar([a, 9.8], [b, 9.8], 0, H); }
  // 안쪽: 은빛 승강기 문 둘과 위층으로 오르는 계단의 난간
  n.put(18.75, 6.9, 0, 0, () => {
    for (const x of [-1.25, 1.25]) { n.box(x - 0.72, 0, 0, x + 0.72, 0.05, 2.3, DARK, { faces: "NEWT" }); for (const e of [-1, 1]) n.box(x + Math.min(0, e * 0.55) + 0.006, 0, 0, x + Math.max(0, e * 0.55) - 0.006, 0.07, 2.1, STEEL, { faces: "NEWT" }); }
    n.box(-0.07, 0, 1, 0.07, 0.03, 1.25, STEEL, { faces: "NEWT" }); disc(n, [0, 0.032, 1.13], [0, 1, 0], 0.025, BULB, 8);
    n.sign(0, 0.03, 2.72, 3.4, 0.3, "2층  3 · 4전시실     3층  5 · 6전시실", { ink: "#3A3D3E" });
    for (const e of [-1, 1]) { const x0 = e > 0 ? 2.2 : -3.4; n.box(x0, 0.7, 0.98, x0 + 1.2, 0.76, 1.04, BLACK, { faces: "NSEWTB" }); for (let i = 0; i <= 8; i++) n.box(x0 + i * 0.147, 0.71, 0, x0 + i * 0.147 + 0.02, 0.75, 1, BLACK, { faces: "NSEW" }); n.stop(box4(x0, 0.7, x0 + 1.2, 0.76), 1.04); }
  });
  n.lamp(18.75, 8.4, H - 0.05, { wide: 0.8, deep: 0.4, power: 2.6, warm: 0.3 });
}

function furnish(n) {
  // 전시실의 이름과 전시의 제목(지어낸 것)
  const north = (x, run) => n.put(x, 19.7, 0, 180, run), black = (a, b, y0, y1) => { for (const x of [a, b]) n.box(x - 0.05, y0 - 0.02, 0, x + 0.05, y1 + 0.02, DOOR + 0.05, BLACK, { faces: "NSEW" }); n.box(a - 0.05, y0 - 0.02, DOOR, b + 0.05, y1 + 0.02, DOOR + 0.08, BLACK, { faces: "NSB" }); n.box(a - 0.06, y1, 0, a, y1 + 1.4, DOOR - 0.05, BLACK, { faces: "NSEWT" }); n.box(b, y1, 0, b + 0.06, y1 + 1.4, DOOR - 0.05, BLACK, { faces: "NSEWT" }); for (const x of [a, b]) n.bar([x, y1], [x, y1 + 1.4], 0, DOOR); };
  for (const [a, b] of ENTRY) { black(a, b, 19.7, 20.1); n.flat(box4(a, 19.7, b, 20.1), 0.004, CEMENT); n.wall([a, 20.1], [a, 19.7], 0, DOOR, WHITE); n.wall([b, 19.7], [b, 20.1], 0, DOOR, WHITE); n.flat(box4(a, 19.7, b, 20.1), DOOR, BLACK, { down: true }); }
  north(0, () => n.sign(0, 0.02, 3.27, 1.8, 0.34, "1전시실", { ink: "#1F2122", weight: 700 })); north(25.5, () => n.sign(0, 0.02, 3.27, 1.8, 0.34, "1전시실 출구", { ink: "#1F2122", weight: 700 }));
  north(6.4, () => { n.box(-3.6, 0.004, 0.02, 3.6, 0.02, 3.3, skin("#23394F", "paper"), { faces: "N" }); n.sign(-0.4, 0.03, 2.05, 5, 0.86, "색과 선의 방", { ink: "#F4EFE4", weight: 800 }); n.sign(-0.4, 0.03, 1.3, 5, 0.26, "이 앱에서 지어낸 그림과 조각의 전시", { ink: "#C9D3DB" }); disc(n, [2.7, 0.024, 2.5], [0, 1, 0], 0.5, skin("#D9573A", "paper"), 22); disc(n, [2.95, 0.028, 2.05], [0, 1, 0], 0.32, skin("#E2B04A", "paper"), 20); });
  n.put(32.4, 7.7, 0, 90, () => n.sign(0, 0.02, 3.27, 1.8, 0.34, "2전시실", { ink: "#1F2122", weight: 700 }));
  { const [a, b] = SIDE; n.flat(box4(32.4, a, 32.8, b), 0.004, CEMENT); n.wall([32.4, a], [32.8, a], 0, DOOR, WHITE); n.wall([32.8, b], [32.4, b], 0, DOOR, WHITE); n.flat(box4(32.4, a, 32.8, b), DOOR, BLACK, { down: true }); for (const y of [a, b]) n.box(32.38, y - 0.05, 0, 32.82, y + 0.05, DOOR + 0.05, BLACK, { faces: "NSEW" }); n.box(32.38, a - 0.05, DOOR, 32.82, b + 0.05, DOOR + 0.08, BLACK, { faces: "EWB" }); }
  // 안내대와 표 사는 곳, 사물함, 화장실
  n.put(-17, 27.58, 0, 180, () => { D.reception(n, { wide: 6, hex: "#E3E1DB" }); n.sign(0, 0.03, 2.65, 3, 0.36, "매표소 · 안내", { ink: "#1F2122", weight: 700 }); });
  n.put(-25.6, 27.58, 0, 180, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) n.box(-1.6 + i * 0.8 + 0.01, 0, 0.1 + j * 0.62, -0.8 + i * 0.8 - 0.01, 0.45, 0.1 + (j + 1) * 0.62 - 0.02, skin((i + j) % 3 ? "#CFD3D4" : "#8FA0A8", "plain", { gloss: 0.4 }), { faces: "NEWT" }); n.stop(box4(-1.6, 0, 1.6, 0.45), 2); n.sign(0, 0.03, 2.4, 1.6, 0.24, "물품 보관함", { ink: "#1F2122" }); });
  n.put(-30.78, 23, 0, -90, () => { n.sign(0, 0.03, 2.6, 1.8, 0.28, "화장실", { ink: "#1F2122" }); n.box(-0.6, 0, 0, 0.6, 0.03, 2.2, BLACK, { faces: "NEWT" }); });
  // 1전시실 끝의 승강기와 계단
  n.put(-5.1, 19.7, 0, 180, () => { n.box(-0.75, 0, 0, 0.75, 0.05, 2.3, DARK, { faces: "NEWT" }); for (const e of [-1, 1]) n.box(Math.min(0, e * 0.55) + 0.006, 0, 0, Math.max(0, e * 0.55) - 0.006, 0.07, 2.1, STEEL, { faces: "NEWT" }); });
  n.put(-8.4, 19.7, 0, 180, () => { n.box(-0.95, 0, 0, 0.95, 0.03, 2.3, BLACK, { faces: "NEWT" }); n.sign(0, 0.05, 2.6, 1.2, 0.24, "계단", { ink: "#1F2122" }); });
  for (const [x, y, w, seed] of [[-13.18, 4.6, 2.2, 8], [-22.18, 13.8, 2, 11]]) hang(n, x, y, -90, w, 1.5, seed);
  hang(n, -17.7, 9.32, 0, 2.4, 1.6, 3); hang(n, -26.5, 18.42, 0, 2, 1.4, 16); hang(n, 32.38, 13.8, 90, 2.6, 1.7, 6); hang(n, 32.38, 3, 90, 2.4, 1.7, 12); hang(n, 27.6, 0.32, 0, 3, 1.9, 22); hang(n, 17.4, 19.68, 180, 3.4, 1.9, 13);
  bench(n, -7, 11.5, 0); bench(n, 7.5, 11.5, 0); bench(n, 27.6, 4.6, 0); bench(n, -17.5, 17, 0);
  // 로비 가운데의 큰 조각: 비스듬히 세운 고리 셋
  n.put(-7.5, 15.6, 0, 20, () => { n.lathe(0, 0, [[1.1, 0], [1.1, 0.18], [0, 0.18]], CEIL, { n: 24 }); n.stop(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 36 * RAD) * 1.1, Math.sin(i * 36 * RAD) * 1.1]), 2.4); ["#D9573A", "#2F4A63", "#E2B04A"].forEach((c, i) => { const r = 0.95 - i * 0.24, tilt = (i - 1) * 0.55, s = skin(c, "plain", { gloss: 0.55 }), p = (k) => { const a = (k / 26) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x * Math.cos(tilt), x * Math.sin(tilt), 1.18 + z]; }; for (let k = 0; k < 26; k++) n.rod(p(k), p(k + 1), 0.05, s, { n: 6, cap: false }); }); });
}

// ── 전시실 ──────────────────────────────────────────────────

const TALL = 7, FALL = 31.6; // 1전시실의 바깥쪽 띠는 천장이 높다. 그 경계
function grid(n, [x0, y0, x1, y1], gapX, gapY) { // 천장에 매단 흰 격자와 등
  for (const x of steps(x0, x1, gapX)) n.box(x - 0.04, y0, H, x + 0.04, y1, H + 0.09, GRID, { faces: "EWB" }); for (const y of steps(y0, y1, gapY)) n.box(x0, y - 0.03, H + 0.02, x1, y + 0.03, H + 0.1, GRID, { faces: "NSB" });
  spots(n, steps(x0, x1, gapX), steps(y0, y1, gapY).flatMap((y) => [y - gapY * 0.25, y + gapY * 0.25]), H - 0.01, 0.09);
}
function board(n, a, b, high = 3.3) { // 가벽: a에서 b로 선 흰 벽
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.put(...a, 0, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, () => { n.box(0, -0.17, 0, l, 0.17, high, WHITE, { faces: "NSEWT", step: 1.6 }); n.stop(box4(0, -0.17, l, 0.17), high); n.bar([0, 0.16], [l, 0.16], 0, high); n.bar([0, -0.16], [l, -0.16], 0, high); });
}

function first(n) { // 1전시실: 네모 기둥 줄을 사이에 두고 낮은 쪽과 높은 쪽으로 나뉜다
  const [x0, y0, x1, y1] = G1, room = n.room("1전시실", box4(x0, 19.65, x1, y1), { high: TALL, dark: true }); n.step = 1.7;
  n.flat(box4(...G1), 0, CEMENT);
  n.wall([x0, y0], [x1, y0], 0, 4.4, WHITE, ENTRY.map(([a, b]) => [a - x0, b - x0, 0, DOOR])); n.wall([x1, y0], [x1, y1], 0, TALL, WHITE); n.wall([x1, y1], [x0, y1], 0, TALL, WHITE); n.wall([x0, y1], [x0, y0], 0, TALL, WHITE);
  n.flat(box4(x0, y0, x1, FALL), 4.4, CEIL, { down: true }); n.flat(box4(x0, FALL, x1, y1), TALL, CEIL, { down: true }); n.wall([x0, FALL], [x1, FALL], H, TALL, WHITE); n.sheet([x0, FALL, H], [x1, FALL, H], [x1, FALL - 0.4, H], [x0, FALL - 0.4, H], WHITE, { step: 3 }); n.wall([x1, FALL - 0.4], [x0, FALL - 0.4], H, 4.4, WHITE, [], { stop: false });
  grid(n, [x0, y0, x1, FALL - 0.4], 2.95, 2.75);
  for (const y of [33.2, 35.2]) { n.box(x0, y - 0.03, 6.4, x1, y + 0.03, 6.46, GRID, { faces: "NSB" }); spots(n, steps(x0, x1, 2.2), [y], 6.4, 0.11); }
  for (const x of steps(x0, x1, 4.4)) { n.box(x - 0.03, 33.2, 6.4, x + 0.03, 35.2, 6.46, GRID, { faces: "EWB" }); n.rod([x, 34.2, 6.46], [x, 34.2, TALL], 0.01, GRID, { n: 4, cap: false }); }
  for (const x of [2, 11, 20, 29, 38]) { n.box(x - 0.55, FALL - 0.95, 0, x + 0.55, FALL + 0.15, 4.4, WHITE, { faces: "NSEW", step: 1.7 }); n.stop(box4(x - 0.55, FALL - 0.95, x + 0.55, FALL + 0.15), 4.4); }
  // 가벽과 그림. 문에 들어서면 첫 그림이 바로 보인다
  board(n, [-1.6, 24.6], [4.4, 24.6]); hang(n, 0.2, 24.43, 180, 3, 2, 7); hang(n, 3.2, 24.43, 180, 1.2, 1.6, 15); hang(n, 1.4, 24.77, 0, 3.6, 2, 18);
  board(n, [10, 20.2], [10, 27.2]); hang(n, 9.83, 23.4, 90, 3.4, 1.9, 21); hang(n, 10.17, 22.4, -90, 1.7, 2.1, 26); hang(n, 10.17, 25.2, -90, 1.7, 2.1, 2);
  board(n, [18.5, 23.4], [18.5, 29.8]); hang(n, 18.33, 26.6, 90, 3.8, 2.1, 33); hang(n, 18.67, 25, -90, 1.8, 1.8, 31); hang(n, 18.67, 28, -90, 1.8, 1.8, 10);
  board(n, [31, 20.2], [31, 27.2]); hang(n, 30.83, 23.6, 90, 3.2, 1.9, 24); hang(n, 31.17, 23.6, -90, 3.4, 2, 17);
  for (const [x, w, s] of [[6.6, 3, 5], [13.4, 2.2, 9], [16.6, 1.4, 14], [20.8, 2.4, 20], [34.6, 2.4, 25], [38.4, 2, 28]]) hang(n, x, 20.1, 0, w, 1.7, s);
  for (const [y, w, s] of [[23.4, 2.6, 30], [27.6, 2.4, 4]]) hang(n, x0, y, -90, w, 1.8, s); hang(n, x1, 25, 90, 4, 2.1, 27); hang(n, x1, 34.2, 90, 3.6, 3.4, 23, 0.8); hang(n, x0, 34.2, -90, 3.6, 3.4, 37, 0.8);
  for (const [x, w, t, s] of [[2.6, 5.6, 3.4, 36], [10.6, 4, 3.8, 41], [18.6, 6.4, 3.6, 38], [26.4, 4, 3.8, 32], [34.4, 5.8, 3.4, 43]]) hang(n, x, y1, 180, w, t, s, 0.7);
  for (const [x, y, k, s] of [[7.2, 27.6, 0, 1], [14.3, 24.6, 1, 2], [14.3, 28.8, 2, 3], [25.6, 27.6, 1, 4], [35.6, 28.6, 0, 5], [22.8, 26, 2, 6]]) plinth(n, x, y, k, s);
  for (const x of [6.4, 15.4, 24.4, 33.4]) bench(n, x, 33.6, 0);
  tower(n, 38.6, 34.4);
  for (const x of steps(x0, x1, 7.4)) { for (const y of [23, 28.4]) n.lamp(x, y, H - 0.06, { wide: 1, deep: 1, power: 9.5, warm: 0.4, show: false }); n.lamp(x, 34.2, 6.35, { wide: 1.2, deep: 1.2, power: 27, warm: 0.4, show: false }); }
  return room;
}
function tower(n, x, y) { // 높은 쪽에 세운 큰 조각: 조금씩 돌며 오르는 색 막대의 탑
  n.put(x, y, 0, 0, () => { n.box(-0.9, -0.9, 0, 0.9, 0.9, 0.16, CEIL, { faces: "NSEWT", stop: true }); for (let i = 0; i < 26; i++) n.put(0, 0, 0.16 + i * 0.17, i * 13, () => { const l = 0.85 - i * 0.018; n.box(-l, -0.075, 0, l, 0.075, 0.15, skin(["#D9573A", "#E2B04A", "#EFE7D8", "#5C8FB0", "#2F4A63"][Math.floor(i / 5.3)], "plain", { gloss: 0.45 }), { faces: "NSEWTB" }); }); n.stop(box4(-0.7, -0.7, 0.7, 0.7), 4); });
}

function second(n) { // 2전시실
  const [x0, y0, x1, y1] = G2, room = n.room("2전시실", box4(32.35, y0, x1, y1), { high: 4.4, dark: true }); n.step = 1.7;
  n.flat(box4(...G2), 0, CEMENT); n.flat(box4(...G2), 4.4, CEIL, { down: true });
  n.wall([x0, y0], [x1, y0], 0, 4.4, WHITE); n.wall([x1, y0], [x1, y1], 0, 4.4, WHITE); n.wall([x1, y1], [x0, y1], 0, 4.4, WHITE); n.wall([x0, y1], [x0, y0], 0, 4.4, WHITE, [[y1 - SIDE[1], y1 - SIDE[0], 0, DOOR]]);
  grid(n, G2, 2.9, 2.85);
  for (const [x, y] of [[41.6, 2.4], [41.6, 14.6]]) { n.box(x - 0.5, y - 0.5, 0, x + 0.5, y + 0.5, 4.4, WHITE, { faces: "NSEW", step: 1.7 }); n.stop(box4(x - 0.5, y - 0.5, x + 0.5, y + 0.5), 4.4); }
  board(n, [38.2, 4.8], [38.2, 10.6]); hang(n, 38.03, 7.7, 90, 4.4, 2.2, 43); hang(n, 38.37, 7.7, -90, 4.2, 2.1, 48);
  board(n, [44.2, 5.4], [48.4, 5.4]); hang(n, 46.3, 5.23, 180, 3, 1.9, 46); hang(n, 46.3, 5.57, 0, 3, 1.9, 53); board(n, [44.2, 13], [48.4, 13]); hang(n, 46.3, 13.17, 0, 3.2, 2, 45); hang(n, 46.3, 12.83, 180, 3, 1.9, 51);
  for (const [y, w, s] of [[2.6, 2.4, 52], [9.2, 4, 56], [15.4, 2.6, 54]]) hang(n, x1, y, 90, w, 1.9, s); for (const [x, w, s] of [[36.4, 3, 57], [46.4, 3, 55]]) hang(n, x, y0, 0, w, 1.8, s); for (const [x, w, s] of [[36.6, 3.2, 47], [41.4, 2.6, 61], [46.6, 3, 59]]) hang(n, x, y1, 180, w, 1.8, s); for (const [y, w, s] of [[3, 2.6, 60], [14, 3, 63]]) hang(n, x0, y, -90, w, 1.8, s);
  for (const [x, y, k, s] of [[43.2, 9.2, 1, 8], [40.8, 11.2, 0, 7], [36, 12.6, 2, 9]]) plinth(n, x, y, k, s); bench(n, 47, 9.2, 90); bench(n, 41.4, 5.2, 90);
  for (const x of steps(x0, x1, 8.6)) for (const y of steps(y0, y1, 6.4)) n.lamp(x, y, H - 0.06, { wide: 1, deep: 1, power: 13, warm: 0.4, show: false });
  return room;
}

export function build(n) {
  const hall = lobby(n), a = first(n), b = second(n);
  n.link(hall, a, 17); n.link(hall, b, 8.7);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
