// 교보문고 강남점의 안: 두 탑 사이 유리 골의 회전문으로 들어서서 에스컬레이터를 타고 지하 1층 서점으로 내려간다.
// 스테인리스 원통에 글자를 새긴 회전문, 붉은 갈색 돌바닥, 칸이 들쭉날쭉한 호두나무 책장, 나무 천장의 네모난 등, 검고 휜 안내판, 짙은 회색의 낮은 서가는 다녀간 이들이 올린 사진의 모습을 따랐다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae3";
import * as D from "./tour-decor.js?v=20261227bangbae3";

// 문은 겉모습(tour-site-gangnam.js의 kyobo)에서 두 탑 사이, 강남대로 쪽 유리 현관의 한가운데 [a 16, b 0]
export const SITE = {
  name: "교보문고 강남점", short: "교보문고 강남점", at: [2673.76, -275.62], n: [0.9349, 0.3549], wide: 10, tall: 4.2, porch: 9,
  sure: "회전문의 꼴과 글자, 붉은 돌바닥, 호두나무 책장과 나무 천장, 검은 안내판의 분야 이름은 공개된 사진을 따랐고 지하 1층부터 서점인 것은 알려진 사실이다. 문의 자리, 방의 크기와 배치, 계단과 에스컬레이터의 자리, 긴 독서 테이블은 어림",
};

const F = -5.4, LOW = -1.3, HI = 5, W = 5.2, V0 = 9.6, WELL = 20, V1 = 24, X = 21, [Y0, Y1] = [2, 38], RAD = Math.PI / 180; // 지하 바닥, 지하 천장, 1층 천장, 현관의 반폭, 뚫린 곳의 처음과 옆벽 끝과 끝, 지하의 반폭과 앞뒤

const granite = skin("#7E4C40", "dots", { gloss: 0.62, size: 0.9 }), walnut = skin("#7A4C2E", "grain", { gloss: 0.3 }), deep = skin("#4A2D1C", "grain", { gloss: 0.25 }), roofing = skin("#A87750", "grain", { gloss: 0.15 }), oak = skin("#9C6A40", "grain", { gloss: 0.3 }), black = skin("#17181A", "plain", { gloss: 0.55 }), gun = skin("#3A3D40", "plain", { gloss: 0.4 });
const steel = skin("#C9CCCC", "metal", { gloss: 0.75 }), brass = skin("#B08A4A", "metal", { gloss: 0.6 }), cream = skin("#E9DFCE"), white = skin("#F4F0E8", "plain", { emit: 0.08 }), slate = skin("#55575A", "stone", { gloss: 0.3 }), leaf = skin("#54743F", "leaf"), pages = skin("#EAE4D6"), carpet = skin("#3F4044", "rug"), glow = skin("#FFF4E0", "plain", { emit: 0.95 });
const luck = (i, seed) => Math.abs((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1);

export function build(n) {
  n.step = 1.8;
  const lobby = n.room("교보문고 1층 어귀", box4(-W, 0, W, V0), { high: HI, dark: true }); upstairs(n); drum(n);
  for (const x of [-3, 0, 3]) n.stop(Array.from({ length: 8 }, (_, i) => [x + Math.cos((i * Math.PI) / 4) * 0.62, Math.sin((i * Math.PI) / 4) * 0.62 - 7.4]), 3); // 문 앞의 줄무늬 기둥은 겉모습이 그리고, 몸은 여기서 막는다
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3.2, tall: 2.4, face: [SITE.wide, SITE.tall] });
  const store = n.room("교보문고 지하 1층", box4(-X, Y0, X, Y1), { floor: F, high: 4.1, dark: true }); shell(n); well(n); furnish(n);
  n.link(lobby, store, 45); n.in(lobby);
  return n;
}

// ── 1층 어귀 ────────────────────────────────────────────────

function upstairs(n) {
  n.flat(box4(-W, 0.2, W, V0), 0, granite); n.flat(box4(-W, 0.2, W, V1), HI, white, { down: true, step: 2.6 });
  n.wall([W, 0.2], [W, V0], 0, HI, walnut); n.wall([-W, V0], [-W, 0.2], 0, HI, walnut); n.wall([-W, 0.2], [W, 0.2], 4.2, HI, cream, [], { stop: false });
  for (const y of [2.2, 7]) n.lamp(0, y, HI - 0.01, { wide: 4, deep: 0.5, power: 7, warm: 0.5 });
  n.put(W, 6.2, 0, 90, () => tall(n, 5.2, 4.7, 0.31)); n.put(-W, 6.4, 0, -90, () => tall(n, 5, 4.7, 0.77));
  n.put(3.4, 5.6, 0, 90, () => table(n, 1.8, 0.9, 0.2)); n.box(-1.9, 4, 0, 1.9, 6.2, 0.012, skin("#3B3533", "rug"), { faces: "T" });
  n.put(0, V0 - 0.5, 0, 180, () => hang(n, HI, 3.1, "교보문고  지하 1층", "Books  ·  B1", 3)); // 내려가는 길 위의 안내판
  for (const [a, b] of [[-W, -4.02], [-2.58, -1.8], [1.8, 2.58], [4.02, W]]) { n.clear([a, V0 - 0.04], [b, V0 - 0.04], 0.04, 1.02); n.rod([a, V0 - 0.04, 1.05], [b, V0 - 0.04, 1.05], 0.03, steel, { n: 6 }); n.bar([a, V0 - 0.04], [b, V0 - 0.04], 0, 1.05); }
}
function panel(n, x0, x1, y, h0, h1, frame) { for (const [a, b, c, d] of [[x0, h0, x0 + 0.05, h1], [x1 - 0.05, h0, x1, h1], [x0, h0, x1, h0 + 0.08], [x0, h1 - 0.06, x1, h1]]) n.box(a, y - 0.025, b, c, y + 0.025, d, frame, { faces: "NSEWTB" }); n.clear([x0 + 0.05, y], [x1 - 0.05, y], h0 + 0.08, h1 - 0.06, "#A9BBB8"); }

// 회전문: 축은 x=-0.75. 사람은 오른쪽 반(x=0)으로 지나고, 가로막던 두 날개는 다가가면 안쪽으로 접힌다
function drum(n) {
  const T = 2.4, TT = 4.2, B = 5, R = 2.1, ax = -0.75, yc = 1.525, P = (deg, r = R) => [ax + Math.sin(deg * RAD) * r, yc - Math.cos(deg * RAD) * r], up = ([x, y], h) => [x, y, h];
  for (const e of [-1, 1]) { const x = e * B; if (e < 0) n.sheet([x, 0.2, 0], [x, 0, 0], [x, 0, TT], [x, 0.2, TT], black); else n.sheet([x, 0, 0], [x, 0.2, 0], [x, 0.2, TT], [x, 0, TT], black); } n.sheet([-B, 0.2, TT], [B, 0.2, TT], [B, 0, TT], [-B, 0, TT], black);
  n.flat(box4(-B, 0, B, 0.2), 0, granite); n.sheet([-B, 0.01, -1], [B, 0.01, -1], [B, 0.01, 0], [-B, 0.01, 0], slate); n.box(-B, 0.06, T, B, 0.2, TT, black, { faces: "NSB", step: 2 }); for (const x of [-3.3, 1.75]) n.box(x - 0.01, 0.055, T, x + 0.01, 0.06, TT, gun, { faces: "S" }); // 문 위의 검은 판
  for (const [a, b] of [[-B, -3.6], [-3.6, P(-48)[0]], [P(48)[0], 2.9], [2.9, B]]) { panel(n, a, b, 0.12, 0, T, black); n.bar([a, 0.12], [b, 0.12], 0, T); } for (const e of [-1, 1]) n.box(Math.min(e * W, e * B), 0.06, 0, Math.max(e * W, e * B), 0.2, TT, black, { faces: "NSEW", stop: true });
  // 둥근 유리벽과 기둥
  for (const e of [-1, 1]) { const arc = Array.from({ length: 6 }, (_, i) => P(e * (48 + i * 16.8))); for (let i = 0; i < 5; i++) { const [p, q] = [arc[i], arc[i + 1]]; n.clear(p, q, 0.1, T); n.bar(p, q, 0, T); n.rod(up(p, 0.05), up(q, 0.05), 0.055, steel, { n: 6 }); } for (const p of [arc[0], arc[5]]) n.rod(up(p, 0), up(p, T), 0.07, steel, { n: 10, cap: false }); }
  const ring = [-48, ...Array.from({ length: 15 }, (_, i) => 48 + i * (264 / 15))].map((d) => P(d)); // 앞쪽만 문 면에 맞춰 곧다
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; n.sheet(up(a, T), up(b, T), up(b, 3.3), up(a, 3.3), steel); }); n.flat(ring, T, black, { down: true }); n.flat(ring, 3.3, gun); n.flat(ring, 0.006, slate); n.lamp(ax, yc, T - 0.01, { wide: 0.5, deep: 0.5, power: 1.6, warm: 0.4 });
  n.box(ax - 1.62, 0.01, T, ax + 1.62, 0.06, 3.3, steel, { faces: "SEWTB" }); n.put(ax, 0.008, 0, 180, () => n.sign(0, 0, 2.85, 1.9, 0.44, "교보문고", { ink: "#FFFFFF", glow: 0.6, weight: 700 })); n.put(ax, yc + R + 0.01, 0, 0, () => n.sign(0, 0.02, 2.85, 1.3, 0.3, "교보문고", { ink: "#3A3D40", weight: 700 }));
  // 날개 넷
  const wing = (l) => { panel(n, 0.05, l, 0, 0.04, T - 0.05, gun); n.rod([0.12, 0.05, 1.02], [l - 0.1, 0.05, 1.02], 0.02, steel, { n: 5 }); };
  n.rod([ax, yc, 0], [ax, yc, T], 0.05, gun, { n: 8, cap: false }); n.put(ax, yc, 0, 90, () => wing(2)); n.put(ax, yc, 0, -90, () => wing(1.36)); n.bar([ax, yc - 1.36], [ax, yc + 2], 0, T);
  n.leaf("gateL", { hinge: [ax, yc], swing: 84, stop: [[ax, yc], [ax + 2, yc]], gate: true }, () => wing(2)); n.leaf("gateR", { hinge: [ax, yc], swing: -84, stop: [[ax - 2, yc], [ax, yc]], gate: true }, () => n.put(0, 0, 0, 180, () => wing(2)));
}

// ── 내려가는 곳 ─────────────────────────────────────────────

function well(n) {
  for (const e of [-1, 1]) {
    const x = e * W, side = (y0, y1, h0, h1, s, more) => (e > 0 ? n.wall([x, y0], [x, y1], h0, h1, s, [], more) : n.wall([x, y1], [x, y0], h0, h1, s, [], more));
    side(V0, WELL, F, HI, deep); side(WELL, V1, LOW, HI, walnut, { stop: false }); n.put(x, (V0 + WELL) / 2, F, e * 90, () => tall(n, WELL - V0, HI - F - 0.3, e * 0.2 + 0.4, 0.62)); // 두 층 높이의 책장
    if (e > 0) n.wall([x + 0.16, WELL], [x + 0.16, V0], F, LOW, deep); else n.wall([x - 0.16, V0], [x - 0.16, WELL], F, LOW, deep); n.box(Math.min(x, x + e * 0.16), WELL - 0.02, F, Math.max(x, x + e * 0.16), WELL, LOW, walnut, { faces: "N" });
    n.put(x + e * 0.16, (V0 + WELL) / 2, F, e * -90, () => tall(n, WELL - V0, 4, e * 0.3 + 0.5)); n.put(e * 3.3, V0 - 0.2, 0, 0, () => D.escalator(n, { wide: 1, rise: F }));
    for (const [at, s] of [[2.58, -e], [4.02, e]]) skirt(n, e * at, s, [[V0, F], [18.9, F], [10.6, -0.6], [V0, -0.6]], deep);
    for (const q of [[[15.84, F], [20.48, F], [20.48, F + 0.17], [15.84, -2.7]], [[14.24, F], [15.84, F], [15.84, -2.7], [14.24, -2.7]], [[V0, F], [14.24, F], [14.24, -2.7], [V0, 0]]]) skirt(n, e * 1.8, e, q, walnut);
    for (const [a, b] of [[1.86, 2.52], [4.08, W - 0.4]]) { const l = Math.min(e * a, e * b), r = Math.max(e * a, e * b); n.box(l, 19.5, F, r, 20.3, F + 0.75, walnut, { faces: "NSEWT", stop: true }); for (let k = 0; k < 3; k++) n.lathe(l + ((k + 0.5) * (r - l)) / 3, 19.7 + (k % 2) * 0.35, [[0.05, F + 0.75], [0.17, F + 0.95], [0.13, F + 1.2], [0, F + 1.32]], leaf, { n: 7 }); }
  }
  const step = skin("#96776A", "stone", { gloss: 0.35 }), up = -F / 32;
  n.put(0, 20.48, F, 180, () => D.stairs(n, { wide: 3.6, count: 16, up, deep: 0.29, skinOf: step })); n.put(0, 14.24, F / 2, 180, () => D.stairs(n, { wide: 3.6, count: 16, up, deep: 0.29, skinOf: step }));
  n.flat(box4(-1.8, 14.24, 1.8, 15.84), F / 2, step); n.deck(box4(-1.8, 14.1, 1.8, 16), F / 2); for (const e of [-1, 1]) { n.rod([e * 1.75, 14.24, F / 2 + 0.9], [e * 1.75, 15.84, F / 2 + 0.9], 0.022, steel, { n: 6 }); n.bar([e * 1.75, 14.24], [e * 1.75, 15.84], F, F / 2 + 1); }
  n.wall([-W, V0], [W, V0], F, 0, deep); n.wall([W, V1], [-W, V1], LOW, HI, walnut, [], { stop: false }); // 맞은편 윗벽의 큰 글자
  n.put(0, V1 - 0.02, 0, 180, () => { for (let x = -4.9; x < 5; x += 0.7) n.box(x - 0.02, 0, LOW + 0.05, x + 0.02, 0.05, HI, deep, { faces: "NEW" }); n.sign(0, 0.07, 1.9, 5.2, 0.98, "교보문고", { ink: "#FFF6E4", glow: 1, weight: 700 }); n.sign(0, 0.07, 0.9, 3.4, 0.26, "지하 1층  소설 · 인문 · 경제 · 어린이", { ink: "#EBD9BC", glow: 0.7 }); });
  for (const y of [11.5, 15.5, 20.5]) n.lamp(0, y, HI - 0.01, { wide: 5, deep: 0.5, power: 13, warm: 0.5 }); for (const e of [-1, 1]) n.lamp(e * 3.3, 22, HI - 0.01, { wide: 1, deep: 1, power: 7, warm: 0.5 });
}
// x에 선 옆판. s가 +1이면 +x를, -1이면 -x를 본다. pts는 [y, 높이] 넷(뒤 아래, 앞 아래, 앞 위, 뒤 위)
function skirt(n, x, s, pts, look) { const [p, q, r, t] = pts.map(([y, h]) => [x, y, h]); if (s > 0) n.sheet(p, q, r, t, look); else n.sheet(q, p, t, r, look); }

// ── 서가와 평대 ─────────────────────────────────────────────

// 벽을 채운 호두나무 책장. 등이 y=0, 앞은 +y. 칸의 높이가 줄마다 다르고 위쪽에는 빈칸과 풀이 섞인다
function tall(n, wide, high, seed, full = 0.86) {
  const d = 0.36, many = Math.max(1, Math.round(wide / 1.35)), w = wide / many, l = -wide / 2;
  n.sheet([-l, 0.02, 0], [l, 0.02, 0], [l, 0.02, high], [-l, 0.02, high], deep, { step: 3 }); n.box(l, 0, 0, -l, d + 0.02, 0.12, deep, { faces: "NT", step: 3 }); n.box(l, 0, high - 0.08, -l, d + 0.02, high, walnut, { faces: "NEWB", step: 3 });
  for (let i = 0; i <= many; i++) n.box(l + i * w - 0.022, 0.02, 0, l + i * w + 0.022, d, high, walnut, { faces: "EWN", step: 4 });
  for (let i = 0; i < many; i++) for (let h = 0.12, k = i * 31; h < high - 0.4; k++) {
    const a = luck(k, seed), size = Math.min(h > 2.2 ? 0.46 + a * 0.4 : 0.36 + a * 0.14, high - 0.08 - h), x0 = l + i * w + 0.03, x1 = x0 + w - 0.06, b = luck(k + 500, seed);
    if (h > 0.13) n.box(x0, 0.02, h - 0.03, x1, d - 0.01, h, walnut, { faces: h > 1.6 ? "NB" : "NT", step: 3 });
    if (b < (h > 2.6 ? full * 0.75 : full)) { const x = x0 + (x1 - x0) * (0.7 + 0.3 * luck(k + 90, seed)), t = h + Math.min(size - 0.07, 0.24 + luck(k + 40, seed) * 0.08); n.sheet([x, d - 0.07, h], [x0, d - 0.07, h], [x0, d - 0.07, t], [x, d - 0.07, t], skin("#FFFFFF", "books", { seed: luck(k + 7, seed) })); if (h < 1.1) n.sheet([x, d - 0.07, t], [x0, d - 0.07, t], [x0, 0.03, t], [x, 0.03, t], pages); }
    else if (h > 1.8 && b > 0.93) for (let j = 0; j < 3; j++) n.lathe(x0 + 0.2 + j * 0.36, 0.2, [[0.05, h], [0.15, h + 0.1], [0.12, h + 0.22], [0, h + 0.3]], leaf, { n: 6 });
    h += size;
  }
  n.stop(box4(l, 0, -l, d), high);
}
// 양쪽에서 고르는 낮은 서가. 가운데가 원점, x를 따라 길다
function low(n, long, seed, { hex = gun, high = 1.42, name = "" } = {}) {
  const l = long / 2, rows = high > 1.2 ? 3 : 2, gap = (high - 0.16) / rows;
  for (const x of [-l, l - 0.03]) n.box(x, -0.36, 0, x + 0.03, 0.36, high, hex, { faces: "NSEW" }); n.box(-l, -0.24, high - 0.04, l, 0.24, high, hex, { faces: "NST" }); n.stop(box4(-l, -0.36, l, 0.36), high); n.hide(-l, -0.2, 0, l, 0.2, high);
  for (const t of [0, 180]) n.put(0, 0, 0, t, () => {
    n.sheet([l, 0.02, 0.1], [-l, 0.02, 0.1], [-l, 0.02, high - 0.04], [l, 0.02, high - 0.04], black);
    for (let j = 0; j < rows; j++) { const h = 0.1 + j * gap; n.box(-l + 0.03, 0.02, h - (j ? 0.03 : 0.1), l - 0.03, 0.34, h, hex, { faces: "NT" }); for (let i = 0; i < 3; i++) { const x0 = -l + 0.05 + (i * (long - 0.1)) / 3, x1 = x0 + ((long - 0.1) / 3) * (0.8 + luck(i + j * 3 + t, seed) * 0.18), top = h + gap * 0.68; n.sheet([x1, 0.27, h], [x0, 0.27, h], [x0, 0.24, top], [x1, 0.24, top], skin("#FFFFFF", "books", { seed: luck(i * 3 + j * 11 + t, seed) })); n.sheet([x1, 0.24, top], [x0, 0.24, top], [x0, 0.05, top], [x1, 0.05, top], pages); } }
  });
  if (name) for (const e of [-1, 1]) n.put(e * l, 0, 0, e * -90, () => { n.box(-0.2, 0, 1.08, 0.2, 0.012, 1.24, white, { faces: "N" }); n.sign(0, 0.016, 1.16, 0.36, 0.12, name, { ink: "#26282B" }); });
}
// 책을 쌓아 둔 나무 평대. 가운데가 원점
const COVER = ["#F2EFE8", "#D9622B", "#2C5C9E", "#F1C644", "#E8E2D4", "#B8323A", "#3C7F6B", "#F4B9C2", "#23262B", "#8FB8D8", "#F7F5EF", "#7A5BA0"];
function table(n, wide, deepness, seed) {
  const a = wide / 2, b = deepness / 2, H = 0.78, nx = Math.floor((wide - 0.1) / 0.34), ny = Math.floor((deepness - 0.06) / 0.33);
  n.box(-a, -b, H - 0.07, a, b, H, oak, { faces: "NSEWTB" }); for (const x of [-a + 0.05, a - 0.13]) for (const y of [-b + 0.05, b - 0.13]) n.box(x, y, 0, x + 0.08, y + 0.08, H - 0.07, oak, { faces: "NSEW" }); n.stop(box4(-a, -b, a, b), H + 0.2);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const k = i * 7 + j, h = H + 0.05 + luck(k, seed) * 0.17, x = (i - (nx - 1) / 2) * 0.34, y = (j - (ny - 1) / 2) * 0.33, hex = COVER[Math.floor(luck(k + 60, seed) * COVER.length)]; n.box(x - 0.11, y - 0.145, H, x + 0.11, y + 0.145, h, pages, { faces: "NSEW" }); n.sheet([x - 0.11, y - 0.145, h], [x + 0.11, y - 0.145, h], [x + 0.11, y + 0.145, h], [x - 0.11, y + 0.145, h], skin(hex, "plain", { gloss: 0.35 })); if (k % 2) n.sheet([x - 0.07, y - 0.02, h + 0.002], [x + 0.07, y - 0.02, h + 0.002], [x + 0.07, y + 0.09, h + 0.002], [x - 0.07, y + 0.09, h + 0.002], skin(COVER[(Math.floor(luck(k + 60, seed) * COVER.length) + 5) % COVER.length])); }
}
// 천장에 매단 검고 휜 안내판. 앞뒤로 읽힌다
function hang(n, top, h, one, two, wide = 2.2) {
  const a = wide / 2, N = 6, bow = (i) => [((i / N) * 2 - 1) * a, 0.13 * (1 - ((i / N) * 2 - 1) ** 2)], H = 0.72;
  for (let i = 0; i < N; i++) { const [p, q] = [bow(i), bow(i + 1)]; n.sheet([q[0], q[1], h], [p[0], p[1], h], [p[0], p[1], h + H], [q[0], q[1], h + H], black); n.sheet([p[0], p[1] - 0.03, h], [q[0], q[1] - 0.03, h], [q[0], q[1] - 0.03, h + H], [p[0], p[1] - 0.03, h + H], black); }
  for (const x of [-a * 0.6, a * 0.6]) n.rod([x, 0.07, h + H], [x, 0.07, top], 0.015, black, { n: 5, cap: false });
  n.sign(0, 0.14, h + 0.47, wide * 0.86, 0.26, one, { ink: "#FFFFFF", glow: 0.7 }); n.sign(0, 0.14, h + 0.2, wide * 0.7, 0.15, two, { ink: "#9CC9EE", glow: 0.7 });
}

// ── 지하 1층 ────────────────────────────────────────────────

function shell(n) {
  n.flat(box4(-X, Y0, X, Y1), F, granite, { step: 2.4 }); n.flat(box4(-X, Y0, X, Y1), LOW, roofing, { down: true, holes: [box4(-W, V0, W, V1)], step: 2.4 });
  n.wall([-X, Y0], [X, Y0], F, LOW, deep, [], { step: 3 }); n.wall([X, Y0], [X, Y1], F, LOW, deep, [], { step: 3 }); n.wall([X, Y1], [-X, Y1], F, LOW, deep, [], { step: 3 }); n.wall([-X, Y1], [-X, Y0], F, LOW, deep, [], { step: 3 }); n.wall([W, V0 - 0.14], [-W, V0 - 0.14], F, LOW, deep, [], { step: 3 });
  for (const e of [-1, 1]) { for (const x of [8.2, 13.4, 18.4]) for (const y of [5, 11, 17, 23, 29.6, 35.2]) n.lamp(e * x, y, LOW - 0.01, { wide: 1.1, deep: 1.1, power: 8, warm: 0.45 }); n.lamp(e * 2.8, 5.8, LOW - 0.01, { wide: 1.1, deep: 1.1, power: 8, warm: 0.45 }); for (const y of [27.4, 33.4]) n.lamp(e * 2.8, y, LOW - 0.01, { wide: 1.1, deep: 1.1, power: 8, warm: 0.45 }); }
  for (const e of [-1, 1]) for (const x of [10.8, 15.9]) { n.flat(box4(e * x - 0.09, Y0 + 0.4, e * x + 0.09, Y1 - 0.4), LOW - 0.006, black, { down: true, step: 6 }); for (let y = 4; y < Y1 - 1; y += 3.4) n.rod([e * x, y, LOW - 0.02], [e * x + e * 0.06, y, LOW - 0.24], 0.05, black, { n: 6 }); } // 검은 홈과 작은 등
}
function furnish(n) {
  // 벽 책장. 뒷벽 가운데는 붉은 벨벳 커튼을 친 자리
  const walls = [[X, 9.5, 14, 90, 0.11], [X, 24.5, 14, 90, 0.83], [-X, 9.5, 14, -90, 0.37], [-X, 26.5, 21, -90, 0.59], [-12.4, Y1, 16.6, 180, 0.21], [12.4, Y1, 16.6, 180, 0.93], [-13.2, Y0, 15, 0, 0.47], [13.2, Y0, 15, 0, 0.67], [0, V0 - 0.14, 10, 180, 0.29]];
  for (const [x, y, wide, turn, seed] of walls) n.put(x, y, F, turn, () => tall(n, wide, 4, seed));
  n.put(0, Y1, F, 180, () => velvet(n));
  // 낮은 서가: 왼쪽은 소설과 에세이, 오른쪽은 경제와 컴퓨터
  [5.6, 8.6, 11.6, 14.6, 17.6].forEach((y, i) => { for (const e of [-1, 1]) for (const [k, x] of [[0, 10.4], [1, 16.6]]) n.put(e * x, y, F, 0, () => low(n, 4.6, 0.1 * i + 0.4 * k + (e > 0 ? 0.05 : 0.33), { name: `${e > 0 ? (i < 3 ? "E" : "D") : "G"}${i * 2 + k + 1}` })); });
  for (const [x, y] of [[-14.2, 28.6], [-14.2, 31.8], [-14.2, 35]]) for (const k of [-2.5, 2.5]) n.put(x + k, y, F, 0, () => low(n, 4.4, 0.07 * y + k * 0.1, { name: `F${Math.round((y - 28.6) / 1.6) + (k > 0 ? 2 : 1)}` }));
  // 평대: 내려서면 바로 새 책이 쌓여 있다
  let k = 0; for (const e of [-1, 1]) for (const [x, y, w] of [[2.6, 25.6, 2.4], [6.8, 25.6, 2.4], [8.9, 21.6, 2.4], [12.4, 21.6, 2.4], [15.9, 21.6, 2.4], [11, 25.2, 2.4], [14.8, 25.2, 2.4]]) n.put(e * x, y, F, 0, () => table(n, w, 1.12, 0.13 * ++k));
  reading(n); kids(n); cashier(n);
  // 기둥과 안내판
  for (const e of [-1, 1]) { for (const [x, y] of [[W + 0.4, V1 + 0.4], [13.5, 19.5], [8.2, 36.6]]) n.put(e * x, y, F, 0, () => { n.box(-0.36, -0.36, 0, 0.36, 0.36, 4.1, walnut, { faces: "NSEW", step: 3, stop: true }); n.box(-0.39, -0.39, 0, 0.39, 0.39, 0.14, black, { faces: "NSEWT" }); }); }
  const board = (x, y, turn, one, two) => n.put(x, y, 0, turn, () => hang(n, LOW, F + 2.75, one, two));
  board(8, 23.2, 90, "E  경제 · 경영", "D  컴퓨터 · 과학"); board(-8, 23.2, -90, "G  소설 · 시 · 에세이", "F  인문 · 역사 · 종교"); board(-4.6, 27.6, 180, "F  종교 · 인문 · 역사", "←  긴 책상"); board(4.6, 27.6, 180, "I  어린이", "H  학습  →"); board(11.8, 27.2, 180, "I  어린이", "Children's Books"); board(-11.8, 27.2, 180, "F  인문 · 역사", "Humanities");
  board(13.5, 10.2, 180, "E  정치 · 사회 · 경제", "E  자기계발"); board(-13.5, 10.2, 180, "G  소설 · 시", "G  외국에세이"); board(5.9, 6.6, 90, "계산대", "Cashier"); board(-5.9, 6.6, -90, "계산대", "Cashier");
  for (const e of [-1, 1]) for (const y of [7.2, 21.6, 33.2]) n.put(e * 6.6, y, 0, 0, () => D.cassette(n, LOW));
}
// 붉은 커튼과 장식장
function velvet(n) {
  const red = skin("#7A1F2B", "cloth"), rich = skin("#8E2230", "plain");
  n.sheet([1.7, 0.03, 0], [-1.7, 0.03, 0], [-1.7, 0.03, 3.1], [1.7, 0.03, 3.1], rich); n.box(-2.1, 0, 3.1, 2.1, 0.4, 4.1, walnut, { faces: "NB" }); n.box(-1, 0.4, 3.2, 1, 0.45, 3.55, black, { faces: "NTBEW" }); n.sign(0, 0.46, 3.375, 1.7, 0.22, "책방지기의 서재", { ink: "#E9C98B", glow: 0.7 });
  for (const h of [0.5, 0.95, 1.4, 1.85, 2.3]) { n.box(-1.2, 0.03, h - 0.03, 1.2, 0.34, h, walnut, { faces: "NTB" }); n.sheet([1.1, 0.26, h], [-1.1, 0.26, h], [-1.1, 0.26, h + 0.29], [1.1, 0.26, h + 0.29], skin("#FFFFFF", "books", { seed: h * 0.31 })); } n.box(-1.25, 0.02, 0, 1.25, 0.36, 0.47, walnut, { faces: "NTEW" });
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) n.rod([e * (1.3 + i * 0.16), 0.36 + (i % 2) * 0.05, 0.05], [e * (1.4 + i * 0.13), 0.36, 3.1], 0.09, red, { n: 7, cap: false }); n.stop(box4(-2.1, 0, 2.1, 0.45), 3);
}
// 긴 독서 테이블: 통나무 상판 하나를 스무 사람이 나눠 쓴다
function reading(n) {
  const y = 31.6, a = 6.2, H = F + 0.74;
  n.flat(box4(-7.4, 29.3, 7.4, 33.9), F + 0.005, carpet, { step: 3 }); n.box(-a, y - 0.7, H - 0.1, a, y + 0.7, H, skin("#94623A", "grain", { gloss: 0.4 }), { faces: "NSEWTB" }); n.stop(box4(-a, y - 0.7, a, y + 0.7), H + 0.1);
  for (const x of [-5.2, -1.8, 1.8, 5.2]) n.box(x - 0.08, y - 0.5, F, x + 0.08, y + 0.5, H - 0.1, deep, { faces: "NSEW" });
  for (const x of [-4.1, 0, 4.1]) { for (const e of [-1, 1]) n.rod([x + e * 1.2, y, H], [x + e * 1.2, y, H + 0.42], 0.016, brass, { n: 6, cap: false }); n.box(x - 1.5, y - 0.09, H + 0.42, x + 1.5, y + 0.09, H + 0.5, brass, { faces: "NSEWT" }); n.sheet([x - 1.46, y + 0.07, H + 0.418], [x + 1.46, y + 0.07, H + 0.418], [x + 1.46, y - 0.07, H + 0.418], [x - 1.46, y - 0.07, H + 0.418], glow); n.lamp(x, y, H + 0.4, { wide: 2.6, deep: 0.1, power: 0.7, warm: 0.75, show: false }); }
  for (let i = 0; i < 10; i++) for (const e of [-1, 1]) { const x = (i - 4.5) * 1.18; n.put(x, y + e * 1.12, F, e > 0 ? 180 : 0, () => D.chair(n, { hex: ["#6E4B35", "#4C5B4B", "#6E4B35"][i % 3], leg: "#4A2F1E" })); if (luck(i * 2 + e, 0.4) > 0.45) { const c = COVER[(i * 3 + e + 12) % 12]; n.put(x + 0.08, y + e * 0.4, H, e > 0 ? 180 : 0, () => { for (const s of [-1, 1]) n.sheet([Math.min(0, s * 0.16), -0.11, s < 0 ? 0.035 : 0.012], [Math.max(0, s * 0.16), -0.11, s < 0 ? 0.012 : 0.035], [Math.max(0, s * 0.16), 0.11, s < 0 ? 0.012 : 0.035], [Math.min(0, s * 0.16), 0.11, s < 0 ? 0.035 : 0.012], pages); n.box(-0.17, -0.12, 0, 0.17, 0.12, 0.008, skin(c), { faces: "NSEWT" }); }); } }
}
// 어린이 책: 밝은 바닥깔개와 낮은 서가, 둥근 걸상
function kids(n) {
  const [cx, cy] = [14.4, 32], pale = skin("#E9D6B0", "grain", { gloss: 0.2 }), ring = (r, k = 24) => Array.from({ length: k }, (_, i) => [cx + Math.cos((i / k) * Math.PI * 2) * r, cy + Math.sin((i / k) * Math.PI * 2) * r * 0.8]);
  n.flat(ring(4.6), F + 0.006, skin("#7FA98C", "rug"), { step: 3 }); n.flat(ring(2.9), F + 0.012, skin("#E8C66A", "rug"), { step: 3 }); n.flat(ring(1.3), F + 0.018, skin("#D9775A", "rug"));
  for (const [x, y, t] of [[11.4, 28.9, 0], [16.8, 28.9, 0], [19, 33.4, 90], [12.2, 35.6, 0], [16.4, 35.8, 0]]) n.put(x, y, F, t, () => low(n, 3.2, x * 0.13, { hex: pale, high: 1.02, name: "I" }));
  [[13, 31.6, "#D9775A"], [15.6, 31.2, "#5E93B5"], [14.6, 33.4, "#E8C66A"], [16.8, 32.8, "#7FA98C"], [12.6, 33.2, "#C78BA8"]].forEach(([x, y, hex]) => { n.lathe(x, y, [[0.2, F + 0.02], [0.25, F + 0.12], [0.25, F + 0.32], [0.2, F + 0.38], [0, F + 0.39]], skin(hex, "cloth"), { n: 14 }); n.stop(box4(x - 0.2, y - 0.2, x + 0.2, y + 0.2), F + 0.39); });
}
// 계산대: 호두나무 골벽에 놋쇠 막대, 검은 상판
function cashier(n) {
  n.put(0, Y0, F, 0, () => {
    n.sheet([5.2, 0.03, 0], [-5.2, 0.03, 0], [-5.2, 0.03, 4.1], [5.2, 0.03, 4.1], skin("#6B442B", "ribs", { gloss: 0.3 }), { step: 3 }); for (let i = 0; i < 26; i++) { const x = -5 + i * 0.4, h = 0.4 + luck(i, 0.3) * 1.6; n.box(x - 0.02, 0.03, h, x + 0.02, 0.06, h + 1.7, brass, { faces: "NEW" }); }
    n.sign(0, 0.09, 3.3, 2.4, 0.42, "바로드림", { ink: "#FFF6E4", glow: 1, weight: 700 }); n.put(0, 1.5, 0, 0, () => D.reception(n, { wide: 7.2, hex: "#4A2D1C", top: "#2B2C2E" }));
    for (const x of [-2.4, 0, 2.4]) { n.box(x + 0.4, 2, 1.08, x + 0.75, 2.2, 1.12, white, { faces: "NSEWT" }); n.rod([x - 0.7, 1.9, 1.08], [x - 0.7, 1.9, 1.9], 0.015, steel, { n: 5 }); n.box(x - 0.95, 1.88, 1.7, x - 0.45, 1.92, 1.92, black, { faces: "NSEWTB" }); n.sign(x - 0.7, 1.925, 1.81, 0.4, 0.16, "계산", { ink: "#9CC9EE", glow: 0.8 }); }
  });
}
