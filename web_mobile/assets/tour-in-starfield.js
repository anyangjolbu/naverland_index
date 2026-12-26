// 별마당도서관 안: 1층 문으로 들어서면 난간 너머로 지하 1층까지 트인 큰 홀이 내려다보이고, 두 층을 뚫고 선 13m 책장 세 채 위로 빛이 새는 둥근 지붕이 덮인다.
import { box4, dice, skin } from "./tour-nook.js?v=20261227inside3";
import * as D from "./tour-decor.js?v=20261227inside3";

export const SITE = {
  name: "별마당도서관", short: "별마당도서관", at: [5850.06, 394.92], n: [0.41159, -0.91137], h: 6.8, wide: 6, tall: 2.9, porch: 3, // 남쪽 벽에서 3m 물러난 유리에 문을 단다
  sure: "실제: 지하 1층과 1층을 뚫은 한 공간, 모서리가 둥근 13m 책장 세 채와 책꽂이마다 켜진 노란 불, 책장 옆의 에스컬레이터, 베이지 띠의 둘레 복도, 엇갈린 판 사이로 빛이 새는 둥근 지붕, 높은 유리벽, 나무 마루, 갓등을 켠 긴 책상. 어림: 책장과 에스컬레이터의 자리와 크기, 층 높이 6m, 지붕의 높이, 가게와 나가는 문의 자리. 책은 무늬로 그렸다",
};

const RAD = Math.PI / 180, X = 30.9, Y0 = 0.02, Y1 = 47.1, B = -6, EDGE = 8.5, TOP = 7, FASCIA = -1.3; // 안쪽 네모, 지하 바닥, 지붕이 벽에 닿는 높이, 책장의 꼭대기, 복도 띠의 아래
const HOLE = [-20.5, 9.5, 20.5, 41], TURN = 6; // 트인 자리와 그 모서리의 반지름
const HALL = skin("#BDB4A4", "marble", { gloss: 0.4, size: 1.2 }), RIM = skin("#4A4037", "marble", { gloss: 0.4, size: 1.2 }), PLANK = skin("#8B6146", "plank", { gloss: 0.35 }), PAVE = skin("#8F8579", "tile", { gloss: 0.3, size: 0.8 }), BEIGE = skin("#CFC0A8", "plain", { gloss: 0.15 }), WOOD = skin("#96623A", "grain", { gloss: 0.3 }), BACK = skin("#2E2119", "plain"), STRIP = skin("#FFD28A", "plain", { emit: 0.95 }), BLACK = skin("#221F1D", "plain", { gloss: 0.3 }), STEEL = skin("#9AA0A3", "metal", { gloss: 0.6 }), GREY = skin("#46494C", "plain", { gloss: 0.3 }), UNDER = skin("#C6B79E", "plain", { emit: 0.05 }), BULB = skin("#FFF1D6", "plain", { emit: 1 }), SHADE = skin("#FFDFA6", "cloth", { emit: 0.95 }), LEATHER = skin("#6E4630", "cloth", { gloss: 0.3 });
const PANELS = [skin("#9DA19F", "ribs", { emit: 0.07, size: 0.3 }), skin("#8E9391", "ribs", { emit: 0.05, size: 0.3 }), skin("#ABAEAB", "ribs", { emit: 0.09, size: 0.3 })], SKYLIT = skin("#E3ECF0", "plain", { emit: 0.6 });

const roof = (x, y) => EDGE + 3.9 * (1 - (x / 31.4) ** 2) * (1 - ((y - 23.6) / 24.1) ** 2);
const steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };
const lerp = (a, b, t) => a + (b - a) * t;
// 모서리가 둥근 네모(시계 반대). 모서리는 k쪽, 곧은 변은 gap마다 나눈다
function pill([x0, y0, x1, y1], r, k = 5, gap = 99) {
  const out = [], push = (p) => { const q = out[out.length - 1]; if (q) { const l = Math.hypot(p[0] - q[0], p[1] - q[1]), m = Math.max(1, Math.round(l / gap)); for (let i = 1; i < m; i++) out.push([lerp(q[0], p[0], i / m), lerp(q[1], p[1], i / m)]); } out.push(p); };
  for (const [cx, cy, t] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]]) for (let i = 0; i <= k; i++) { const a = (t + (90 * i) / k) * RAD; push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  push(out[0]); out.pop(); return out;
}

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.24;
  n.flat(box4(-W - 0.2, 0, W + 0.2, t), 0.002, GREY);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, GREY, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  for (const e of [-W, W]) for (const [p, q] of [[0, t], [t, 0]]) n.sheet([e, p, 0], [e, q, 0], [e, q, T], [e, p, T], GREY); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], GREY);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); n.bar([e * W, t], [e * (W + 0.2), t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.box(-W - 0.2, 0.05, T, W + 0.2, 0.3, T + 0.16, GREY, { faces: "NSTB" });
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

// ── 껍데기: 지붕, 유리벽, 두 층의 바닥 ──────────────────────

function shell(n) {
  // 지붕: 밝은 바탕 아래에 엇갈려 놓인 골판. 틈으로 하늘빛이 샌다
  const down = (x0, y0, x1, y1, up, s) => n.sheet([x0, y1, roof(x0, y1) + up], [x1, y1, roof(x1, y1) + up], [x1, y0, roof(x1, y0) + up], [x0, y0, roof(x0, y0) + up], s);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 12; j++) down(lerp(-X, X, i / 14), lerp(Y0, Y1, j / 12), lerp(-X, X, (i + 1) / 14), lerp(Y0, Y1, (j + 1) / 12), 0.4, SKYLIT);
  const roll = dice(77), rows = 30, wide = (Y1 - Y0) / rows, long = 3.3;
  for (let j = 0; j < rows; j++) for (let x = -X - 3.3 + ((j * 0.82) % long); x < X; x += long) { const a = Math.max(-X, x), b = Math.min(X, x + long - 0.24); if (b - a > 0.2) down(a, Y0 + j * wide + 0.09, b, Y0 + (j + 1) * wide - 0.09, 0, PANELS[Math.floor(roll() * 3)]); }
  // 유리벽과 살, 둥근 쇠기둥
  const low = 2.6, sides = [[[-X, Y1], [-X, Y0], 0, -1], [[X, Y0], [X, Y1], 0, 1], [[X, Y1], [-X, Y1], 1, 0]];
  for (const [a, b] of sides) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const [p, q] of [[a, m], [m, b]]) { n.pane(p, q, low, EDGE, { panes: 8, open: 0.86 }); n.bar(p, q, 0, EDGE); n.wall(p, q, 0, low, BLACK, [], { stop: false }); } }
  for (const [a, b] of [[-X, -3.2], [3.2, X]]) { n.pane([a, Y0], [b, Y0], 0.1, EDGE, { panes: 9, open: 0.86 }); n.bar([a, Y0], [b, Y0], 0, EDGE); n.box(a, 0.03, 0, b, 0.14, 0.1, GREY, { faces: "NT" }); }
  n.pane([-3.2, Y0], [3.2, Y0], SITE.tall + 0.16, EDGE, { panes: 2, open: 0.86 }); n.bar([-3.2, Y0], [3.2, Y0], SITE.tall + 0.1, EDGE);
  const post = (x, y, h0) => n.box(x - 0.04, y - 0.04, h0, x + 0.04, y + 0.04, EDGE + 0.1, STEEL, { faces: "NSEW" });
  for (const x of steps(-X, X, 2.5)) { if (Math.abs(x) > 3.3) post(x, 0.1, 0); post(x, Y1 - 0.1, low); } for (const y of steps(Y0, Y1, 2.5)) for (const e of [-1, 1]) post(e * (X - 0.1), y, low);
  for (const h of [low, 4.6, 6.6, EDGE - 0.04]) { n.box(-X, 0.05, h - 0.04, X, 0.13, h + 0.04, STEEL, { faces: "NTB" }); n.box(-X, Y1 - 0.13, h - 0.04, X, Y1 - 0.05, h + 0.04, STEEL, { faces: "STB" }); for (const e of [-1, 1]) n.box(e * X - 0.13, Y0, h - 0.04, e * X + 0.13, Y1, h + 0.04, STEEL, { faces: e > 0 ? "WTB" : "ETB" }); }
  for (const [x, y] of [[-20, 1.2], [-9, 1.2], [9, 1.2], [20, 1.2], [-20, 45.9], [-7, 45.9], [6, 45.9], [20, 45.9], ...[8, 19, 30, 41].flatMap((v) => [[-29.7, v], [29.7, v]])]) { n.rod([x, y, 0], [x, y, roof(x, y)], 0.22, STEEL, { n: 10, cap: false }); n.stop(box4(x - 0.2, y - 0.2, x + 0.2, y + 0.2), 4); }
  // 1층 둘레 복도와 베이지 띠
  const all = box4(-X, Y0, X, Y1), hole = pill(HOLE, TURN, 6), [a, b, c, d] = HOLE; n.step = 3.1;
  n.flat(all, 0, HALL, { holes: [hole] }); n.flat(pill([a - 0.5, b - 0.5, c + 0.5, d + 0.5], TURN + 0.5, 6), 0.004, RIM, { holes: [hole] }); /* 아래층과 바닥을 달리하고 끝에 짙은 띠를 둘러 어디까지가 복도인지 보인다 */ n.flat(all, FASCIA, UNDER, { down: true, holes: [hole] }); n.flat(all, B, PLANK);
  hole.forEach((p, i) => { const q = hole[(i + 1) % hole.length]; n.wall(p, q, FASCIA, 0.08, BEIGE, [], { stop: false }); });
  for (const r of [box4(-X, Y0, X, b), box4(-X, d, X, Y1), box4(-X, b - 0.05, a, d + 0.05), box4(c, b - 0.05, X, d + 0.05)]) n.deck(r, 0);
  for (const [x, y, s, t] of [[c, b, -1, 1], [c, d, -1, -1], [a, d, 1, -1], [a, b, 1, 1]]) { const p = [[x - s * 0.05, y - t * 0.05]]; for (let i = 0; i <= 6; i++) { const u = (90 * i / 6) * RAD; p.push([x + s * TURN * (1 - Math.sin(u)), y + t * TURN * (1 - Math.cos(u))]); } n.deck(p, 0); }
  // 띠에 박힌 둥근 확성기
  const dot = (x, y, turn) => n.put(x, y, -0.75, turn, () => { const e = Array.from({ length: 10 }, (_, i) => [Math.cos(i * 36 * RAD) * 0.16, 0.012, Math.sin(i * 36 * RAD) * 0.16]); for (let i = 1; i < 9; i++) n.sheet(e[0], e[i + 1], e[i], e[0], BLACK); });
  for (const x of [-9, -5, 3.6]) dot(x, d, 180); for (const x of [-12, -6, 0, 6, 11]) dot(x, b, 0); for (const y of [17, 23, 29, 34]) dot(c, y, 90); for (const y of [28, 33]) dot(a, y, -90);
  // 유리 난간. 에스컬레이터와 책장 자리는 비운다
  const long_ = pill(HOLE, TURN, 6, 2.2), open = (x, y) => (y > d - 0.5 && x > -3.05 && x < 0.25) || (y < b + 0.5 && x > 12.95 && x < 16.25) || CASES.some(({ box: [p, q, r, s] }) => x > p - 0.3 && x < r + 0.3 && y > q - 0.3 && y < s + 0.3);
  const rail = (p, q) => { n.clear(p, q, 0.08, 1.05, "#BCCFCB"); n.rod([...p, 1.1], [...q, 1.1], 0.045, STEEL, { n: 6, cap: false }); const l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [((q[1] - p[1]) / l) * 0.06, (-(q[0] - p[0]) / l) * 0.06]; n.stop([[p[0] - u[0], p[1] - u[1]], [p[0] + u[0], p[1] + u[1]], [q[0] + u[0], q[1] + u[1]], [q[0] - u[0], q[1] - u[1]]], 1.1, 0); };
  long_.forEach((p, i) => { const q = long_[(i + 1) % long_.length], bits = 8; let from = null; for (let k = 0; k <= bits; k++) { const at = (t) => [lerp(p[0], q[0], t / bits), lerp(p[1], q[1], t / bits)], m = k < bits && !open(...at(k + 0.5)); if (m && from === null) from = k; if (!m && from !== null) { rail(at(from), at(k)); from = null; } } });
}

// ── 13m 책장 ────────────────────────────────────────────────

const CASES = [{ box: [4.2, 32, 21.6, 43], r: 4, seed: 1, name: true }, { box: [-20.4, 32.4, -8, 43.4], r: 4.4, seed: 2 }, { box: [-26.4, 12.6, -17.2, 25.2], r: 4, seed: 3 }]; // 위에서 본 네모와 모서리
function tower(n, { box: [x0, y0, x1, y1], r, seed, name }) {
  const roll = dice(seed * 311), ring = pill([x0, y0, x1, y1], r, 4, 1.65), k = ring.length, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rows = 26, gap = (TOP - B - 0.2) / rows;
  const flare = (h) => 0.925 + 0.075 * ((h - B) / (TOP - B)), at = ([x, y], h, d = 0) => { const s = flare(h), u = [x - cx, y - cy], l = Math.hypot(...u); return [cx + u[0] * (s + d / l), cy + u[1] * (s + d / l), h]; }; // 위로 갈수록 조금 벌어진다
  const strip = (h0, d0, h1, d1, s, u = 1) => { let far = 0; const w = ring.map((p, i) => { const a = ring[(i + k - 1) % k], c = ring[(i + 1) % k], t = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...t), m = d0 === d1 ? [t[1] / l, -t[0] / l, 0] : [0, 0, d1 > d0 ? -1 : 1], pt = [n.dot(at(p, h0, d0), m, far, 0, s), n.dot(at(p, h1, d1), m, far, Math.abs(h1 - h0) + Math.abs(d1 - d0), s)]; far += Math.hypot(c[0] - p[0], c[1] - p[1]) * u; return pt; }); for (let i = 0; i < k; i++) { const [a, d] = w[i], [b, c] = w[(i + 1) % k]; n.heap.quad(a, b, c, d); } };
  for (let i = 0; i < 4; i++) strip(lerp(B, TOP, i / 4), -0.02, lerp(B, TOP, (i + 1) / 4), -0.02, BACK);
  strip(B, 0.16, B + 0.2, 0.16, BLACK); strip(TOP - 0.1, 0.17, TOP + 0.12, 0.17, WOOD); strip(TOP + 0.12, 0.17, TOP + 0.12, -1.2, BLACK);
  for (let j = 0; j < rows; j++) {
    const h = B + 0.2 + j * gap; strip(h - 0.045, 0.16, h, 0.16, WOOD); if (h < -4) strip(h, 0.16, h, 0, WOOD);
    if (j % 3 === 2) strip(h - 0.1, 0.13, h - 0.045, 0.13, STRIP); // 세 칸마다 켠 노란 불
    for (let i = 0; i < k; i++) { const p = ring[i], q = ring[(i + 1) % k], t = h + gap * (0.66 + roll() * 0.18), e = roll() < 0.16 ? 0.55 + roll() * 0.3 : 0.975, m = [lerp(p[0], q[0], 0.025), lerp(p[1], q[1], 0.025)], o = [lerp(p[0], q[0], e), lerp(p[1], q[1], e)]; n.sheet(at(m, h, 0.07), at(o, h, 0.07), at(o, t, 0.07), at(m, t, 0.07), skin("#C9B89E", "books", { seed: roll() })); }
  }
  ring.forEach((p, i) => { const q = ring[(i + 1) % k], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [((q[0] - p[0]) / l) * 0.03, ((q[1] - p[1]) / l) * 0.03], a = at(p, B, 0.16), b = at(p, TOP, 0.16); n.sheet([a[0] - t[0], a[1] - t[1], B], [a[0] + t[0], a[1] + t[1], B], [b[0] + t[0], b[1] + t[1], TOP], [b[0] - t[0], b[1] - t[1], TOP], WOOD, { step: 7 }); const c = at(p, 0, 0.17), d = at(q, 0, 0.17); n.bar(d.slice(0, 2), c.slice(0, 2), B, TOP); });
  if (name) n.put(cx - 0.4, y0 + 0.02, 0, 180, () => { for (const [x, w, t] of [[3.1, 1.7, 1.75], [-0.75, 5.8, 1.05]]) n.sign(x, 0.28, 5.55 + (t - 1.05) * 0.3, w, t, x > 3 ? "별" : "마당도서관", { ink: "#FFE9BC", glow: 1, weight: 800 }); });
}

// ── 에스컬레이터와 가구 ─────────────────────────────────────

function ride(n, x, y, rise) { // 나란한 두 대와 짙은 옆판
  const long = 12.9, y0 = 1.2, y1 = long - 1.2, lo = rise > 0 ? 0 : rise, hi = rise > 0 ? rise : 0;
  n.put(x, y, 0, 0, () => {
    for (const e of [-0.85, 0.85]) n.put(e, 0, rise > 0 ? B : 0, 0, () => D.escalator(n, { rise, long, wide: 1, hex: "#8E9295" }));
    const base = rise > 0 ? B : 0, p = rise > 0 ? [y0, y1] : [y1, y0], low = base + lo, top = base + hi; // p[0]은 낮은 끝
    for (const e of [-1, 1]) { const w = e * 1.6, q = [[w, p[0], low], [w, p[1], top - 1.5], [w, p[1], top + 0.1], [w, p[0], low + 0.1]]; (e > 0) === (rise > 0) ? n.sheet(...q, GREY, { step: 3 }) : n.sheet(q[1], q[0], q[3], q[2], GREY, { step: 3 }); }
  });
}
function lampOn(n, x, y, h) { n.lathe(x, y, [[0.09, h], [0.09, h + 0.02], [0.015, h + 0.03], [0.015, h + 0.24]], BLACK, { n: 6 }); n.lathe(x, y, [[0.12, h + 0.22], [0.12, h + 0.56]], SHADE, { n: 9 }); }
function seat(n, x, y, turn) { n.put(x, y, 0, turn, () => { n.box(-0.22, -0.22, 0.42, 0.22, 0.22, 0.48, LEATHER, { faces: "NEWT" }); n.box(-0.22, -0.24, 0.48, 0.22, -0.19, 0.86, LEATHER, { faces: "NST" }); for (const a of [-0.19, 0.19]) n.box(a - 0.015, -0.2, 0, a + 0.015, 0.2, 0.42, BLACK, { faces: "EW" }); }); }
function table(n, long, lights, both = true) { // 갓등을 켠 긴 책상
  const l = long / 2, w = both ? 0.6 : 0.36; n.box(-l, -w, 0.7, l, w, 0.76, WOOD, { faces: "NSEWTB" }); for (const x of [-l + 0.2, l - 0.2]) n.box(x - 0.04, -w + 0.1, 0, x + 0.04, w - 0.1, 0.7, BLACK, { faces: "NSEW" }); n.stop(box4(-l, -w, l, w), 0.76);
  for (const x of steps(-l, l, long / lights)) lampOn(n, x, both ? 0 : 0.18, 0.76);
  for (const x of steps(-l, l, 1.35)) { seat(n, x, -w - 0.24, 0); if (both) seat(n, x, w + 0.24, 180); }
}
function shelves(n, long, seed, { rows = 5, high = 2.4, hex = BLACK, glow = false } = {}) { // 벽에 붙은 낮은 책꽂이. 등이 y=0
  const l = long / 2, roll = dice(seed * 57 + 5), gap = (high - 0.12) / rows, k = Math.max(1, Math.round(long / 1.7));
  n.sheet([l, 0.02, 0], [-l, 0.02, 0], [-l, 0.02, high], [l, 0.02, high], BACK, { step: 2.4 });
  for (let j = 0; j <= rows; j++) { const h = 0.1 + j * gap; n.box(-l, 0.02, h - 0.04, l, 0.36, h, hex, { faces: j > 3 ? "NB" : "NT", step: 6 }); if (glow && j) n.box(-l, 0.3, h - 0.06, l, 0.33, h - 0.04, STRIP, { faces: "NB" }); if (j < rows) for (let i = 0; i < k; i++) { const a = -l + (i * long) / k + 0.04, b = a + (long / k) * (0.6 + roll() * 0.36) - 0.04, t = h + gap * (0.6 + roll() * 0.2); n.sheet([b, 0.27, h], [a, 0.27, h], [a, 0.27, t], [b, 0.27, t], skin("#C9B89E", "books", { seed: roll() })); } }
  for (let i = 0; i <= k; i++) { const x = -l + (i * long) / k; n.box(x - 0.025, 0.02, 0, x + 0.025, 0.37, high, hex, { faces: "NEW" }); } n.stop(box4(-l, 0, l, 0.38), high);
}
function shop(n, wide, name, hex) { // 지하 둘레의 가게: 불 켜진 안과 이름판
  const l = wide / 2, H = FASCIA - B; n.box(-l, 0, H - 0.75, l, 0.3, H, BLACK, { faces: "NEWB" }); n.sign(0, 0.31, H - 0.38, wide * 0.6, 0.42, name, { ink: "#FFE7BE", glow: 0.8, weight: 700 });
  n.sheet([l, 0.03, 0], [-l, 0.03, 0], [-l, 0.03, H - 0.75], [l, 0.03, H - 0.75], skin(hex, "plain", { emit: 0.16 }), { step: 2.4 }); for (const x of steps(-l, l, 1.8)) n.box(x - 0.5, 0.05, 0.9, x + 0.5, 0.25, 1.9, skin("#C9B89E", "books", { seed: Math.abs(Math.sin(x * 9 + wide)) }), { faces: "N" }); for (const h of [0.86, 1.95, 2.7]) n.box(-l + 0.2, 0.05, h, l - 0.2, 0.32, h + 0.04, WOOD, { faces: "NTB" });
  for (let x = -l; x <= l + 0.01; x += wide / Math.round(wide / 2.4)) n.box(x - 0.05, 0, 0, x + 0.05, 0.34, H - 0.75, BLACK, { faces: "NEW" }); n.stop(box4(-l, 0, l, 0.36), H);
}

function upstairs(n) { // 1층: 난간을 따라 앉는 책상과 유리벽 앞의 낮은 책꽂이
  for (const [x, l, s] of [[-24.6, 11, 1], [-13.4, 9.6, 2], [-1.4, 9.4, 3], [13, 11.4, 4], [25, 10.4, 5]]) n.put(x, Y1 - 0.02, 0, 180, () => shelves(n, l, s));
  for (const e of [-1, 1]) for (const [y, l, s] of [[13.4, 9.4, 6], [24.4, 9.4, 7], [35.4, 9.4, 8]]) n.put(e * (X - 0.02), y, 0, e * 90, () => shelves(n, l, s + e * 9));
  for (const x of [-10.4, 6.6]) n.put(x, 8.6, 0, 0, () => table(n, 5.8, 3, false)); n.put(21.5, 27, 0, 90, () => table(n, 9, 4, false)); n.put(-23.2, 5, 0, 0, () => table(n, 6, 3)); n.put(23.4, 5, 0, 0, () => table(n, 6, 3)); n.put(25.8, 14, 0, 90, () => table(n, 6, 3)); n.put(25.8, 38, 0, 90, () => table(n, 6, 3)); n.put(-25.6, 33.5, 0, 90, () => table(n, 7, 3)); n.put(-1.4, 44.2, 0, 0, () => table(n, 5, 3));
  n.put(-6.4, 1.2, 0, 0, () => { n.box(-0.7, -0.06, 0, 0.7, 0.06, 2.3, BLACK, { faces: "NSEWT", stop: true }); n.sign(0, 0.07, 1.86, 1.2, 0.26, "별마당도서관", { ink: "#FFE9BC", weight: 800 }); n.sign(0, 0.07, 1.4, 1.2, 0.14, "1층  책 읽는 자리", { ink: "#D9D0C2" }); n.sign(0, 0.07, 1.16, 1.2, 0.14, "지하 1층  열린 무대 · 안내", { ink: "#D9D0C2" }); });
}
function downstairs(n) { // 지하 1층: 안내대, 무대와 화면, 긴 책상, 책 진열대, 둘레의 가게
  const inner = (x, y, turn, run) => n.put(x, y, B, turn, run), H = FASCIA - B, warm = skin("#8A6A4C", "grain", { gloss: 0.2 });
  n.wall([X, Y1], [-X, Y1], B, FASCIA, warm); n.wall([-X, Y1], [-X, 0.3], B, FASCIA, warm); n.wall([X, 0.3], [X, Y1], B, FASCIA, warm); n.wall([-X, 0.3], [X, 0.3], B, FASCIA, warm);
  n.flat(Array.from({ length: 28 }, (_, i) => [-1.4 + Math.cos((i / 28) * 2 * Math.PI) * 7.4, 27 + Math.sin((i / 28) * 2 * Math.PI) * 6]), B + 0.012, PAVE);
  for (const [x, w, t, c] of [[-24, 11, "책방", "#D9A566"], [-1.6, 9, "코엑스몰", "#E0C08A"], [24.4, 11, "카페", "#D99A5A"]]) inner(x, Y1 - 0.02, 180, () => shop(n, w, t, c));
  for (const [y, w, t, c] of [[9, 12, "찻집", "#D9A566"], [23, 12, "문구", "#E2C79A"], [37, 12, "빵집", "#D99A5A"]]) inner(X - 0.02, y, 90, () => shop(n, w, t, c));
  inner(0, 0.32, 0, () => { shelves(n, 44, 31, { rows: 9, high: H - 0.1, hex: WOOD, glow: true }); });
  // 왼쪽 벽: 책으로 두른 무대
  inner(-X + 0.02, 35, -90, () => { shelves(n, 15, 41, { rows: 9, high: H - 0.1, hex: WOOD, glow: true }); n.box(-5, 0.4, 0, 5, 3.6, 0.45, BLACK, { faces: "NEWT", step: 2 }); n.deck(box4(-5, 0.4, 5, 3.6), 0.45); n.box(-1.7, 0.4, 1.5, 1.7, 0.5, 3.4, BLACK, { faces: "NEWTB" }); n.sheet([1.6, 0.51, 1.6], [-1.6, 0.51, 1.6], [-1.6, 0.51, 3.3], [1.6, 0.51, 3.3], skin("#3E6FA8", "screen", { emit: 0.5, seed: 0.4 })); });
  inner(-X + 0.02, 12, -90, () => shop(n, 14, "잡지", "#D9B27A"));
  // 안내대
  inner(7.4, 22.2, 0, () => { n.box(-2.6, -0.4, 0, 2.6, 0.4, 1.02, WOOD, { faces: "NSEW", stop: true }); n.box(-2.7, -0.46, 1.02, 2.7, 0.46, 1.09, BLACK, { faces: "NSEWTB" }); n.put(0, -0.405, 0, 180, () => n.sign(0, 0.006, 0.6, 2.4, 0.36, "별마당도서관", { ink: "#F6EFE2", weight: 800 })); for (const x of [-2.1, 2.1]) lampOn(n, x, 0, 1.09); });
  for (const [x, y, t] of [[-8, 15.4, 0], [-8, 19.4, 0], [4.4, 14.6, 0]]) inner(x, y, t, () => table(n, 7, 4)); inner(-13.8, 27.4, 90, () => table(n, 5, 3)); inner(17.4, 28, 90, () => table(n, 5, 3));
  for (const [x, y] of [[4.6, 18.4], [-2.4, 11.8], [12.4, 27.4]]) inner(x, y, 0, () => { n.box(-1.5, -0.7, 0, 1.5, 0.7, 0.7, WOOD, { faces: "NSEWT", stop: true }); for (const e of [-1, 1]) n.put(0, 0, 0, e > 0 ? 0 : 180, () => n.sheet([1.4, 0.66, 0.72], [-1.4, 0.66, 0.72], [-1.4, 0.05, 1.1], [1.4, 0.05, 1.1], skin("#C9B89E", "books", { seed: 0.3 + e * 0.2 }))); });
  for (const { box: [a, b, c] } of CASES.slice(0, 2)) inner((a + c) / 2, b - 0.75, 0, () => { n.box(-3.4, -0.35, 0.08, 3.4, 0.35, 0.44, LEATHER, { faces: "NSEWT" }); n.stop(box4(-3.4, -0.35, 3.4, 0.35), 0.44); }); // 책장 앞의 긴 의자
  for (const [x, y] of [[-6.6, 26], [3.4, 25.4], [10.6, 11.6], [18.6, 11.8], [-15, 11.4]]) inner(x, y, 0, () => { n.lathe(0, 0, [[0.55, 0], [0.62, 0.5], [0.5, 0.5]], BLACK, { n: 14 }); n.stop(box4(-0.5, -0.5, 0.5, 0.5), 1.2); for (const t of [0, 120, 240]) n.put(Math.cos(t * RAD) * 0.2, Math.sin(t * RAD) * 0.2, 0.36, t, () => D.plant(n, 1.7, t / 360 + 0.1)); });
}

export function build(n) {
  const room = n.room("별마당도서관", box4(-X, Y0, X, Y1), { floor: B, high: 18.4 });
  shell(n); door(n); for (const c of CASES) tower(n, c);
  ride(n, -1.4, HOLE[3] - 12.9, 6); ride(n, 14.6, HOLE[1], -6); upstairs(n); downstairs(n);
  // 빛: 지붕에서 내리는 흰 빛, 책장을 비추는 노란 빛, 복도 아래의 등
  for (const [x, y] of [[-14, 10], [0, 10], [14, 10], [-14, 25], [0, 25], [14, 25], [-24, 42], [0, 44], [24, 42]]) n.lamp(x, y, 8.2, { wide: 4, deep: 4, power: 54, warm: 0.3, show: false });
  for (const [x, y, p] of [[12.6, 26.5, 22], [-14, 26.5, 20], [-12.6, 19, 18], [4, 20, 20]]) n.lamp(x, y, 2.5, { wide: 2, deep: 2, power: p, warm: 0.85, show: false });
  const spots = (list, h, r) => { for (const [x, y] of list) n.sheet([x - r, y + r, h - 0.01], [x + r, y + r, h - 0.01], [x + r, y - r, h - 0.01], [x - r, y - r, h - 0.01], BULB); };
  spots([...steps(-29, 29, 3).flatMap((x) => [[x, 3], [x, 6.6], [x, 43.4], [x, 45.8]]), ...steps(10, 40, 3).flatMap((y) => [[-28.6, y], [-23, y], [23, y], [28, y]])], FASCIA, 0.1);
  for (const x of [-22, -8, 6, 20]) for (const y of [4.8, 44.6]) n.lamp(x, y, FASCIA - 0.1, { wide: 3, deep: 1, power: 13, warm: 0.7, show: false }); for (const e of [-1, 1]) for (const y of [16, 27, 38]) n.lamp(e * 25.6, y, FASCIA - 0.1, { wide: 1, deep: 3, power: 13, warm: 0.7, show: false });
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
