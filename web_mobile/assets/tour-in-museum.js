// 국립중앙박물관 안: 열린마당 쪽 문에서 둥근 으뜸홀로 들어서면, 하늘빛이 드는 긴 역사의 길 끝에 경천사 십층석탑이 서 있다.
// 역사의 길 양옆으로 선사·고대관과 중·근세관의 첫 방이 열려 있다. 진열장의 유물은 이 파일에서 간단히 빚은 꼴이다.
import { box4, skin } from "./tour-nook.js?v=20261227bangbae2";
import * as D from "./tour-decor.js?v=20261227bangbae2";

export const SITE = {
  name: "국립중앙박물관", short: "국립중앙박물관", at: [-1221.7, 1949.29], n: [-0.99915, 0.04118], h: 3.7, wide: 6, tall: 2.9,
  sure: "실제: 둥근 으뜸홀, 천창 아래로 곧게 뻗은 역사의 길, 밝은 돌벽에 깊이 판 창과 기운 창턱, 2·3층의 다리, 주황 테의 전시실 문, 끝의 유리벽, 돌단 위 경천사 십층석탑의 높이 13.5m와 짜임(아래 세 층은 亞자꼴, 위 일곱 층은 네모꼴). 어림: 홀의 지름과 길의 폭과 길이, 층 높이, 창의 자리. 2·3층은 모습만 있고, 전시실은 둘만 줄여 지었다. 디지털 광개토대왕릉비는 없다",
};

const RAD = Math.PI / 180, CY = 22, R = 19, IN = 15.6, F2 = 6.4, F3 = 12.8, TOP = 19, SKY = 21.2; // 으뜸홀의 가운데와 반지름, 발코니의 안쪽 반지름, 2층과 3층, 천장, 천창
const HALF = 8, GO = CY + Math.sqrt(R * R - HALF * HALF), END = 128, OPEN = 92, SIDE = 15, TOWER = 104; // 역사의 길: 폭의 절반, 시작과 끝, 석탑 둘레가 넓어지는 자리, 석탑의 자리
const WALL = skin("#DDD6C8", "tile", { gloss: 0.18, size: 1.6 }), LOW = skin("#D5CBB8", "marble", { gloss: 0.6, size: 1.8 }), FLOOR = skin("#D8CCB4", "tile", { gloss: 0.55, size: 1.2 }), RINGS = skin("#B9A98C", "tile", { gloss: 0.55, size: 1.2 }), WARM = skin("#CDB794", "tile", { gloss: 0.2, size: 1.6 }), CEIL = skin("#EFEAE0", "plain", { emit: 0.05 });
const STEEL = skin("#8E99A3", "metal", { gloss: 0.5 }), DARK = skin("#2C2E30", "metal", { gloss: 0.5 }), GLOW = skin("#A9CCEE", "plain", { emit: 0.55 }), LOUVER = skin("#A9C6E6", "ribs", { emit: 0.42 }), BULB = skin("#FFF4DE", "plain", { emit: 1 }), ORANGE = skin("#B4602C", "grain", { gloss: 0.3 }), RAIL = skin("#B98548", "grain", { gloss: 0.4 }), DEEP = skin("#4B443B", "plain"), PANEL = skin("#3B3A3C", "plain", { gloss: 0.3 });
const GRANITE = skin("#3A3E42", "stone", { gloss: 0.6 }), CARPET = skin("#7E2741", "rug"), ROOM = skin("#3A3F47", "paper"), PLANK = skin("#7B6248", "plank", { gloss: 0.3 }), BLACK = skin("#17181A", "plain", { gloss: 0.3 });

const arc = (r, from, to, k) => Array.from({ length: k + 1 }, (_, i) => { const t = (from + ((to - from) * i) / k) * RAD; return [Math.cos(t) * r, CY + Math.sin(t) * r]; });
const steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };
const spots = (n, list, h, r = 0.13) => { for (const [x, y] of list) n.sheet([x - r, y + r, h - 0.01], [x + r, y + r, h - 0.01], [x + r, y - r, h - 0.01], [x - r, y - r, h - 0.01], BULB); };
const GAP = Math.asin(HALF / R) / RAD, MOUTH = Math.asin(4 / R) / RAD; // 역사의 길과 문간이 홀의 벽을 여는 각의 절반

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = 3, T = SITE.tall, g = 1.25, t = 0.24;
  n.flat(box4(-W - 1, 0, W + 1, t), 0.002, DARK);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, DARK, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#A9BBB8"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], DARK); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], DARK); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], DARK);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.wall([-4, 0.24], [4, 0.24], 0, 5, WALL, [[1, 7, 0, T]]); n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}

// 유리 난간: a→b의 왼쪽과 오른쪽 모두에서 보인다
function rail(n, a, b, h) { n.clear(a, b, h, h + 0.95, "#BFD0CC"); n.rod([...a, h + 1.02], [...b, h + 1.02], 0.045, RAIL, { n: 5, cap: false }); }

// ── 으뜸홀 ──────────────────────────────────────────────────

function hall(n) {
  const ring = [[-4, 0.02], [4, 0.02], ...arc(R, -90 + MOUTH, 270 - MOUTH, 48)], room = n.room("으뜸홀", ring, { high: SKY, dark: true });
  n.step = 1.7; door(n);
  n.flat(box4(-4, 0.02, 4, CY - Math.cos(MOUTH * RAD) * R + 0.02), 0, FLOOR); n.flat(box4(-4, 0.24, 4, CY - Math.cos(MOUTH * RAD) * R), 5, CEIL, { down: true });
  n.wall([4, 0.24], [4, 3.42], 0, 5, WALL); n.wall([-4, 3.42], [-4, 0.24], 0, 5, WALL);
  // 바닥의 동그란 무늬
  const bands = [[0, 2.2, RINGS], [2.2, 2.6, GRANITE], [2.6, 8.4, FLOOR], [8.4, 9.2, RINGS], [9.2, 14.6, FLOOR], [14.6, 15.2, RINGS], [15.2, R, FLOOR]];
  for (const [p, q, s] of bands) n.lathe(0, CY, [[q, 0], [p, 0]], s, { n: 48 });
  // 벽: 문간과 역사의 길 자리를 비우고 두른다
  for (const [from, to] of [[-90 + MOUTH, 90 - GAP], [90 + GAP, 270 - MOUTH]]) { const p = arc(R, from, to, 20); for (let i = 0; i < 20; i++) n.wall(p[i], p[i + 1], 0, TOP, i % 5 === 2 ? LOW : WALL); }
  { const p = arc(R, 270 - MOUTH, 270 + MOUTH, 4); for (let i = 0; i < 4; i++) n.wall(p[i], p[i + 1], 5, TOP, WALL); }
  // 2층과 3층의 둥근 발코니. 역사의 길 앞에서는 다리가 된다
  for (const h of [F2, F3]) {
    n.lathe(0, CY, [[IN, h + 0.25], [IN, h - 0.95], [R, h - 0.95]], WALL, { n: 48 }); n.lathe(0, CY, [[R, h - 0.95], [R, h + 0.25]], WALL, { n: 8, from: 90 - GAP, to: 90 + GAP });
    const p = arc(IN + 0.1, 0, 360, 24); for (let i = 0; i < 24; i++) rail(n, p[i], p[i + 1], h + 0.25);
    spots(n, arc(17.3, 0, 345, 23), h - 0.95);
    const q = arc(R - 0.1, 90 - GAP, 90 + GAP, 4); for (let i = 0; i < 4; i++) rail(n, q[i], q[i + 1], h + 0.25);
    for (const d of [20, 45, 135, 160, 200, 225, 315, 340]) n.put(Math.cos(d * RAD) * (R - 0.02), CY + Math.sin(d * RAD) * (R - 0.02), h + 0.25, d + 90, () => { n.sheet([1.3, 0.02, 0], [-1.3, 0.02, 0], [-1.3, 0.02, 3.4], [1.3, 0.02, 3.4], DEEP); n.sheet([1.1, 0.03, 2.7], [-1.1, 0.03, 2.7], [-1.1, 0.03, 3.1], [1.1, 0.03, 3.1], BULB); });
  }
  // 천장: 넓은 테와 그 안의 둥근 천창
  n.lathe(0, CY, [[12.4, SKY], [12.4, TOP], [R, TOP]], CEIL, { n: 48 }); n.lathe(0, CY, [[0, SKY], [12.4, SKY]], GLOW, { n: 32 });
  for (const r of [4.2, 8.4, 12.3]) { const p = arc(r, 0, 360, 24); for (let i = 0; i < 24; i++) n.rod([...p[i], SKY - 0.25], [...p[i + 1], SKY - 0.25], 0.13, STEEL, { n: 4, cap: false }); }
  for (let i = 0; i < 24; i++) { const c = Math.cos(i * 15 * RAD), s = Math.sin(i * 15 * RAD), r = i % 2 ? 4.2 : 0; n.rod([c * r, CY + s * r, SKY - 0.25], [c * 12.3, CY + s * 12.3, SKY - 0.25], 0.1, STEEL, { n: 4, cap: false }); }
  spots(n, [...arc(14.4, 0, 345, 23), ...arc(17, 7.5, 352.5, 23)], TOP, 0.16);
  for (let d = 0; d < 360; d += 60) n.lamp(Math.cos(d * RAD) * 8, CY + Math.sin(d * RAD) * 8, TOP - 1, { wide: 4, deep: 4, power: 66, warm: 0.15, show: false });
  for (let d = 30; d < 360; d += 60) if (d !== 90) n.lamp(Math.cos(d * RAD) * 17, CY + Math.sin(d * RAD) * 17, F2 - 1.1, { wide: 1.4, deep: 1.4, power: 9, warm: 0.6, show: false });
  // 안내대와 표지, 앉을 자리, 나무
  n.put(-11.2, CY, 0, -90, () => { D.reception(n, { wide: 6.4, hex: "#C9BCA3" }); n.box(-3.2, -2.9, 0, 3.2, -2.7, 2.9, PANEL, { faces: "NSEWT", stop: true }); n.sign(0, -2.68, 2.35, 3, 0.42, "안내", { ink: "#F4EEE2", weight: 700 }); n.sign(0, -2.68, 1.78, 5.6, 0.26, "1층 선사·고대관  중·근세관     2층 서화관     3층 조각·공예관  세계문화관", { ink: "#CFC7B8" }); });
  n.put(15.6, CY, 0, 90, () => { n.box(-2.6, 0, 0, 2.6, 0.24, 3.4, PANEL, { faces: "NSEWT", stop: true }); n.sign(0, 0.26, 2.6, 4.6, 0.6, "국립중앙박물관", { ink: "#F4EEE2", weight: 700 }); n.sign(0, 0.26, 1.95, 4.4, 0.3, "National Museum of Korea", { ink: "#CFC7B8" }); n.sign(0, 0.26, 1.3, 4.4, 0.26, "상설전시관 · 관람료 없음", { ink: "#E2A36F" }); });
  for (const d of [-38, 38, 142, 218]) n.put(Math.cos(d * RAD) * 16.4, CY + Math.sin(d * RAD) * 16.4, 0, d + 90, () => bench(n)); for (const d of [-54, 56, 124, 234]) n.put(Math.cos(d * RAD) * 17.2, CY + Math.sin(d * RAD) * 17.2, 0, d, () => D.plant(n, 2.6, d / 360 + 1));
  return room;
}
function bench(n, l = 1.5) { n.box(-l, -0.3, 0.1, l, 0.3, 0.44, LOW, { faces: "NSEWT" }); n.box(-l + 0.1, -0.22, 0, l - 0.1, 0.22, 0.1, DARK, { faces: "NSEW" }); n.stop(box4(-l, -0.3, l, 0.3), 0.44); }

// ── 역사의 길 ───────────────────────────────────────────────

// 벽에 깊이 판 창: 옆은 곧고 턱은 안으로 솟는다. e는 벽이 선 쪽(-1 왼쪽, 1 오른쪽)
function slot(n, e, y0, y1, h0, h1, { deep = 1.1, slope = 0.9, back = DEEP, x = HALF } = {}) {
  const p = e * x, q = e * (x + deep), f = (a, b, c, d, s) => (e > 0 ? n.sheet(a, b, c, d, s, { step: 2.4 }) : n.sheet(b, a, d, c, s, { step: 2.4 }));
  f([p, y1, h0 + 0], [q, y1, h0 + slope], [q, y1, h1], [p, y1, h1], WALL); f([q, y0, h0 + slope], [p, y0, h0], [p, y0, h1], [q, y0, h1], WALL); // 옆면
  f([q, y1, h0 + slope], [q, y0, h0 + slope], [q, y0, h1], [q, y1, h1], back); f([p, y1, h0], [p, y0, h0], [q, y0, h0 + slope], [q, y1, h0 + slope], LOW); f([q, y1, h1], [q, y0, h1], [p, y0, h1], [p, y1, h1], WALL);
}
// 옆벽 한 켜: spans는 [y0, y1, 아래, 위] 구멍들
const flank = (n, e, y0, y1, low, high, s, spans) => (e > 0 ? n.wall([HALF, y0], [HALF, y1], low, high, s, spans.map(([a, b, c, d]) => [a - y0, b - y0, c, d])) : n.wall([-HALF, y1], [-HALF, y0], low, high, s, spans.map(([a, b, c, d]) => [y1 - b, y1 - a, c, d])));
const EDGE = 14.6; // 옆벽의 위 끝. 그 너머는 3층 복도
const GATE = { 1: [48, 52], [-1]: [47.5, 50.5] }; // 전시실로 드는 문

function path(n) {
  const ring = [[-HALF, GO - 1.6], [HALF, GO - 1.6], [HALF, OPEN], [SIDE, OPEN], [SIDE, END], [-SIDE, END], [-SIDE, OPEN], [-HALF, OPEN]], room = n.room("역사의 길", ring, { high: SKY, dark: true });
  n.step = 2;
  n.flat([[-HALF, GO], ...arc(R, 90 - GAP, 90 + GAP, 4).reverse().slice(1, -1), [HALF, GO], [HALF, OPEN], [SIDE, OPEN], [SIDE, END], [-SIDE, END], [-SIDE, OPEN], [-HALF, OPEN]], 0, FLOOR);
  // 오른쪽 벽: 아래는 주황 테의 문과 윤나는 돌, 위는 줄지은 깊은 창
  const slim = steps(55, 78, 2.9).map((y) => [y - 0.65, y + 0.65, 7.4, 13]), wide = [[81, 83.6, 7.4, 13], [86.4, 89, 7.4, 13]], nook = [[80.6, 82.6, 0, 3.6], [85, 87, 0, 3.6]];
  flank(n, 1, GO, OPEN, 0, F2, WALL, [[...GATE[1], 0, 3.4], ...nook]); flank(n, 1, GO, OPEN, F2, EDGE, WALL, [...slim, ...wide]);
  for (const [a, b, c, d] of [...slim, ...wide]) slot(n, 1, a, b, c, d); for (const [a, b, c, d] of nook) { slot(n, 1, a, b, c, d, { slope: 0, deep: 0.9 }); n.bar([HALF, a], [HALF, b], 0, d); }
  // 왼쪽 벽: 높고 좁은 문간 셋과 큰 창
  const tall = [[...GATE[-1], 0, 4.2], [52.5, 55.5, 0, 4.6], [57.5, 60.5, 0, 4.6], [83, 86, 0, 4.6]], big = [[48, 55, 7.6, 12], [58.4, 63, 7.6, 12], ...[67, 69.4, 71.8, 74.2, 76.6].map((y) => [y - 0.55, y + 0.55, 9.6, 13]), [82, 88, 7.6, 12]];
  flank(n, -1, GO, OPEN, 0, F2, WALL, tall); flank(n, -1, GO, OPEN, F2, EDGE, WALL, big);
  for (const [a, b, c, d] of big) slot(n, -1, a, b, c, d, { slope: b - a > 2 ? 1.1 : 0.7, back: b - a > 2 ? WARM : DEEP }); for (const [a, b, c, d] of tall.slice(1)) { slot(n, -1, a, b, c, d, { slope: 0, deep: 1.3, back: PANEL }); n.bar([-HALF, a], [-HALF, b], 0, d); }
  for (const y of [50, 53, 84, 86.5]) n.put(-HALF - 0.75, y, 8.45, 0, () => D.plant(n, 1.3, y / 90));
  // 벽 앞으로 나온 윤나는 돌 덩어리
  for (const [e, a, b, h] of [[-1, 64, 80, 8.6], [1, 62, 76, 5.4]]) { const x0 = e * (HALF - 0.7), x1 = e * HALF; n.box(Math.min(x0, x1), a, 0, Math.max(x0, x1), b, h, LOW, { faces: e > 0 ? "NSWT" : "NSET", step: 2, stop: true }); n.bar(e > 0 ? [x0, a] : [x0, b], e > 0 ? [x0, b] : [x0, a], 0, h); }
  // 벽 위의 3층 복도: 물러난 벽과 낮은 천장, 작은 등
  for (const e of [-1, 1]) {
    const a = e * HALF, b = e * 13, w = (p, q, low, high, s) => (e > 0 ? n.wall(p, q, low, high, s) : n.wall(q, p, low, high, s));
    w([b, GO], [b, OPEN], EDGE - 1, TOP, WARM); n.wall([Math.min(a, b), GO], [Math.max(a, b), GO], EDGE - 1, TOP, WARM, [], { stop: false }); n.wall([Math.max(a, b), OPEN - 0.02], [Math.min(a, b), OPEN - 0.02], EDGE - 1, TOP, WARM, [], { stop: false }); n.sheet(...(e > 0 ? [[a, GO, EDGE], [a + 0.7, GO, EDGE + 0.5], [a + 0.7, OPEN, EDGE + 0.5], [a, OPEN, EDGE]] : [[a, OPEN, EDGE], [a - 0.7, OPEN, EDGE + 0.5], [a - 0.7, GO, EDGE + 0.5], [a, GO, EDGE]]), WALL, { step: 2.4 }); // 비스듬히 깎은 벽머리
    n.flat(box4(Math.min(e * 5.4, e * SIDE), GO - 1, Math.max(e * 5.4, e * SIDE), END), TOP, CEIL, { down: true }); spots(n, steps(GO + 1, END - 1, 3.4).flatMap((y) => [[e * 6.6, y], [e * 9, y], [e * 11.4, y]]), TOP, 0.12);
    n.sheet(...(e > 0 ? [[5.4, GO - 1, TOP], [5.4, END, TOP], [5.4, END, SKY], [5.4, GO - 1, SKY]] : [[-5.4, END, TOP], [-5.4, GO - 1, TOP], [-5.4, GO - 1, SKY], [-5.4, END, SKY]]), LOUVER, { step: 4 });
  }
  // 천창: 푸른 빛판과 가로지르는 살
  n.flat(box4(-5.4, GO - 1, 5.4, END), SKY, GLOW, { down: true, step: 4 }); n.wall([-5.4, GO - 1], [5.4, GO - 1], TOP, SKY, LOUVER, [], { stop: false }); n.wall([5.4, END], [-5.4, END], TOP, SKY, LOUVER, [], { stop: false });
  steps(GO, END, 2.1).forEach((y, i) => (i % 3 ? n.box(-5.4, y - 0.05, SKY - 0.5, 5.4, y + 0.05, SKY - 0.38, STEEL, { faces: "NSB" }) : n.box(-5.4, y - 0.25, TOP + 0.1, 5.4, y + 0.25, TOP + 0.9, STEEL, { faces: "NSB" }))); for (const x of [-1.8, 1.8]) n.box(x - 0.05, GO, SKY - 0.5, x + 0.05, END, SKY - 0.38, STEEL, { faces: "EWB" });
  // 빛: 천창에서 내리는 흰 빛과 벽을 씻는 따뜻한 빛
  for (const y of [46, 58, 70, 82, 95, 108, 121]) n.lamp(0, y, TOP - 0.6, { wide: 6, deep: 5, power: 78, warm: 0.1, show: false }); for (const e of [-1, 1]) for (const y of [50, 66, 82]) n.lamp(e * 11, y, TOP - 0.3, { wide: 1.5, deep: 4, power: 15, warm: 0.7, show: false });
  yard(n); gates(n);
  for (const [x, y] of [[6.8, 57], [6.8, 78.6], [-6.6, 82]]) n.put(x, y, 0, 90, () => bench(n)); for (const [x, y] of [[6.9, 45.4], [-6.9, 62.2], [6.9, 90.6], [-7, 89.6]]) n.put(x, y, 0, 0, () => D.plant(n, 2.4, y / 50));
  return room;
}

function yard(n) { // 석탑 둘레의 넓은 자리와 끝의 유리벽
  n.wall([HALF, OPEN], [SIDE, OPEN], 0, TOP, WALL); n.wall([-SIDE, OPEN], [-HALF, OPEN], 0, TOP, WALL); n.wall([SIDE, OPEN], [SIDE, END], 0, TOP, WARM); n.wall([-SIDE, END], [-SIDE, OPEN], 0, TOP, WARM);
  // 2층과 3층의 발코니와 끝을 가로지르는 다리
  for (const h of [F2, F3]) {
    for (const e of [-1, 1]) { const x0 = Math.min(e * 11.6, e * SIDE), x1 = Math.max(e * 11.6, e * SIDE); n.box(x0, OPEN, h - 0.95, x1, END, h + 0.25, WALL, { faces: e > 0 ? "WB" : "EB", step: 2.4 }); rail(n, [e * 11.7, OPEN], [e * 11.7, 116], h + 0.25); spots(n, steps(OPEN, 116, 3.2).map((y) => [e * 13.3, y]), h - 0.95); for (const y of [97, 104, 111]) n.box(e > 0 ? SIDE - 0.05 : -SIDE, y - 1.1, h + 0.25, e > 0 ? SIDE : -SIDE + 0.05, y + 1.1, h + 3.4, DEEP, { faces: e > 0 ? "W" : "E" }); }
    n.box(-11.6, 116, h - 0.95, 11.6, 120, h + 0.25, WALL, { faces: "NSB", step: 2.4 }); rail(n, [-11.6, 116.1], [11.6, 116.1], h + 0.25); spots(n, steps(-10, 10, 2.6).map((x) => [x, 118]), h - 0.95);
  }
  for (const e of [-1, 1]) for (const y of [96, 103, 110]) n.put(e * (SIDE - 0.02), y, 0, e * 90, () => { n.box(-1.1, 0, 0, 1.1, 0.06, 2.6, DEEP, { faces: "NEWT" }); for (const s of [-1, 1]) n.box(s * 1.1 - 0.06, 0, 0, s * 1.1 + 0.06, 0.12, 2.7, STEEL, { faces: "NEWT" }); });
  // 유리벽 너머의 밝은 뜰
  n.sheet([-SIDE, END, 0], [SIDE, END, 0], [SIDE, END, TOP], [-SIDE, END, TOP], skin("#DCE8EE", "plain", { emit: 0.7 }), { step: 5 }); [["#9DB58F", 7.5, 0.34], ["#7F9C6E", 5, 0.26], ["#5F7F52", 2.6, 0.2]].forEach(([c, t, e], k) => { const s = skin(c, "plain", { emit: e }), q = (i) => t + Math.sin(i * 1.7 + k * 2.1) * 0.22 + Math.sin(i * 0.6 + k) * 0.5, y = END - 0.1 - k * 0.1; for (let i = 0; i < 20; i++) { const a = -SIDE + i * 1.5; n.sheet([a, y, 0], [a + 1.5, y, 0], [a + 1.5, y, q(i + 1)], [a, y, q(i)], s, { step: 9 }); } }); // 세 겹의 숲 n.bar([SIDE, END], [-SIDE, END], 0, TOP);
  for (const x of [-12.5, -9.6, -6, -2.6, 1.4, 4.8, 8.4, 12]) n.put(x, END - 1.5, 0, x * 40, () => D.plant(n, 4 + ((x * 7) % 2), Math.abs(x) / 13));
  for (let i = 0; i <= 12; i++) { const x = -SIDE + (i * SIDE) / 6; n.box(x - 0.06, 124.6, 0, x + 0.06, 124.9, TOP, STEEL, { faces: "SEW" }); } for (const h of [2.7, 5.3, 8.6, 10.6, 14.4, 16.6]) n.box(-SIDE, 124.65, h - 0.05, SIDE, 124.85, h + 0.05, STEEL, { faces: "STB" }); n.clear([-SIDE, 124.75], [SIDE, 124.75], 0, TOP, "#C3D6D8"); n.bar([SIDE, 124.7], [-SIDE, 124.7], 0, 0.6); n.stop(box4(-SIDE, 124.6, SIDE, 124.9), TOP);
  pagoda(n);
  for (const e of [-1, 1]) for (const y of [97, 112]) n.lamp(e * 13, y, F2 - 1.1, { wide: 1, deep: 1, power: 8, warm: 0.65, show: false });
}

// ── 경천사 십층석탑 ─────────────────────────────────────────

const ARM = [[1, 0.42], [0.8, 0.42], [0.8, 0.8], [0.42, 0.8], [0.42, 1]]; // 亞자꼴의 네 가운데 하나
const star = (r) => [0, 1, 2, 3].flatMap((k) => ARM.map(([a, b]) => { const [x, y] = [a * r, b * r]; return [[x, y], [-y, x], [-x, -y], [y, -x]][k]; }));
const four = (r) => [[r, -r], [r, r], [-r, r], [-r, -r]];
function pagoda(n) {
  const STONE = [skin("#A8A49C", "stone", { size: 0.8 }), skin("#8C8880", "stone", { size: 0.7 }), skin("#6F6B65", "stone", { size: 0.5 })];
  n.put(0, TOWER, 0, 0, () => {
    n.flat(box4(-6.6, -6.6, 6.6, 6.6), 0.012, CARPET); n.box(-4.3, -4.3, 0, 4.3, 4.3, 0.86, GRANITE, { faces: "NSEWT", step: 1.4, stop: true }); n.box(-3.2, -3.2, 0.86, 3.2, 3.2, 0.96, skin("#B9B6AE", "stone"), { faces: "NSEWT" }); for (const [a, b] of [[[-4.3, -4.3], [4.3, -4.3]], [[4.3, -4.3], [4.3, 4.3]], [[4.3, 4.3], [-4.3, 4.3]], [[-4.3, 4.3], [-4.3, -4.3]]]) n.bar(b, a, 0, 0.86);
    // 고리 둘 사이를 잇는 옆면
    const skirt = (p, h0, q, h1, s, lift = 0) => p.forEach((a, i) => { const j = (i + 1) % p.length, up = (v) => (lift && Math.abs(Math.abs(v[0]) - Math.abs(v[1])) < 0.02 ? lift : 0); n.sheet([...p[i], h0 + up(p[i])], [...p[j], h0 + up(p[j])], [...q[j], h1], [...q[i], h1], s); });
    const cap = (p, h, s) => n.flat(p, h, s, { step: 9 });
    let h = 0.96;
    // 세 겹의 받침: 겹마다 위아래로 내민 띠
    for (const [r, t] of [[2.35, 0.9], [2.16, 0.8], [1.98, 0.76]]) { skirt(star(r), h, star(r), h + 0.16, STONE[0]); skirt(star(r), h + 0.16, star(r - 0.16), h + 0.24, STONE[0]); skirt(star(r - 0.16), h + 0.24, star(r - 0.16), h + t - 0.26, STONE[1]); skirt(star(r - 0.16), h + t - 0.26, star(r - 0.02), h + t - 0.16, STONE[2]); skirt(star(r - 0.02), h + t - 0.16, star(r - 0.02), h + t, STONE[0]); cap(star(r - 0.02), h + t, STONE[0]); h += t; }
    // 한 층: 난간 띠, 부처를 새긴 몸돌, 받침, 기와 지붕. 모서리는 살짝 들린다
    const floor = (ring, r, t, eave) => {
      skirt(ring(r + 0.1), h, ring(r + 0.1), h + t * 0.14, STONE[0]); cap(ring(r + 0.1), h + t * 0.14, STONE[0]); skirt(ring(r), h + t * 0.14, ring(r), h + t * 0.62, STONE[1]);
      if (r > 0.9) for (const d of [0, 90, 180, 270]) n.put(0, 0, 0, d, () => { for (const x of ring === star ? [-0.24, 0, 0.24] : [-0.45, -0.15, 0.15, 0.45]) n.box(x * r - 0.07 * r, -r - 0.05, h + t * 0.2, x * r + 0.07 * r, -r, h + t * 0.54, STONE[0], { faces: "SEWT" }); });
      skirt(ring(r), h + t * 0.62, ring(r + eave), h + t * 0.72, STONE[2]); skirt(ring(r + eave), h + t * 0.72, ring(r + eave), h + t * 0.79, STONE[0], t * 0.07); skirt(ring(r + eave), h + t * 0.79, ring(r * 0.86), h + t, STONE[1], t * 0.07); h += t;
    };
    for (const [r, t] of [[1.62, 1.68], [1.5, 1.5], [1.38, 1.42]]) floor(star, r, t, 0.3); for (let i = 0; i < 7; i++) floor(four, 1.02 - i * 0.065, 0.92 - i * 0.045, 0.24 - i * 0.012);
    n.lathe(0, 0, [[0.34, h - 0.04], [0.4, h + 0.08], [0.2, h + 0.2], [0.3, h + 0.34], [0.14, h + 0.5], [0.2, h + 0.62], [0.02, h + 0.95]], STONE[0], { n: 10 });
    for (const [x, y, t] of [[0, -5.3, 0]]) n.put(x, y, 0, 180 + t, () => { n.box(-0.7, -0.05, 0, 0.7, 0.05, 1.02, DARK, { faces: "NSEW", stop: true }); n.sheet([0.75, 0.3, 0.95], [-0.75, 0.3, 0.95], [-0.75, -0.2, 1.2], [0.75, -0.2, 1.2], GRANITE); n.sign(0, 0.06, 0.78, 1.3, 0.16, "경천사 십층석탑", { ink: "#F2EDE2", weight: 700 }); n.sign(0, 0.06, 0.56, 1.3, 0.1, "국보 · 고려 1348년 · 높이 약 13.5m", { ink: "#CFC9BC" }); });
  });
  for (const [x, y] of [[-5.8, 98.6], [5.8, 98.6], [5.8, 109.4], [-5.8, 109.4]]) n.lamp(x, y, 9.5, { power: 20, warm: 0.35, show: false });
}

// ── 전시실 둘 ───────────────────────────────────────────────

function gates(n) { // 전시실의 문: 오른쪽은 기운 주황 테, 왼쪽은 돌벽 그대로
  const [a, b] = GATE[1]; for (const [y0, y1] of [[a - 0.9, a], [b, b + 0.9]]) { n.box(HALF - 0.9, y0, 0, HALF, y1, 3.4, ORANGE, { faces: "NSW", stop: true }); } n.box(HALF - 1.5, a - 0.9, 3.4, HALF, b + 0.9, 4.5, ORANGE, { faces: "NSWTB" }); n.sheet([HALF - 1.5, b + 0.9, 4.5], [HALF - 1.5, a - 0.9, 4.5], [HALF, a - 0.9, 5.5], [HALF, b + 0.9, 5.5], ORANGE);
  n.put(HALF - 1.52, (a + b) / 2, 0, 90, () => { n.sign(0, 0.01, 4.08, 3.4, 0.42, "선사 · 고대관", { ink: "#FFF3E0", weight: 700 }); n.sign(0, 0.01, 3.66, 3.4, 0.2, "Prehistory and Ancient History", { ink: "#F0CDA8" }); });
  const [c, d] = GATE[-1]; n.put(-HALF + 0.02, (c + d) / 2, 0, -90, () => n.sign(0, 0.01, 5.2, 3.2, 0.42, "중 · 근세관", { ink: "#4A443B", weight: 700 }));
  for (const [e, y0, y1, t] of [[1, a, b, 3.4], [-1, c, d, 4.2]]) { const p = e * HALF, q = e * 8.6; n.flat(box4(Math.min(p, q), y0, Math.max(p, q), y1), 0.004, GRANITE); n.flat(box4(Math.min(p, q), y0, Math.max(p, q), y1), t, WALL, { down: true }); const L = Math.min(p, q), M = Math.max(p, q); n.wall([L, y0], [M, y0], 0, t, WALL); n.wall([M, y1], [L, y1], 0, t, WALL); }
}

const GOLD = skin("#E0B24A", "metal", { gloss: 0.85, emit: 0.12 }), CELADON = skin("#8FB3A0", "plain", { gloss: 0.8 }), MOON = skin("#EFEDE6", "plain", { gloss: 0.7 }), CLAY = skin("#A87450", "stone"), GREY = skin("#7E7C78", "stone"), BRONZE = skin("#5E7362", "metal", { gloss: 0.3 });
const THINGS = {
  comb: () => (n) => { n.lathe(0, 0, [[0.03, 0.08], [0.16, 0.3], [0.21, 0.52], [0.22, 0.62], [0.2, 0.62]], CLAY, { n: 16 }); for (const h of [0.36, 0.44, 0.52]) n.lathe(0, 0, [[0.19 + (h - 0.36) * 0.16, h], [0.195 + (h - 0.36) * 0.16, h + 0.02]], DEEP, { n: 16 }); n.lathe(0, 0, [[0.12, 0], [0.12, 0.1]], BLACK, { n: 12 }); },
  crown: () => (n) => { // 금관: 띠와 나뭇가지꼴 세움 장식 셋
    n.lathe(0, 0, [[0.17, 0.12], [0.17, 0.2]], GOLD, { n: 20 }); n.lathe(0, 0, [[0.168, 0.2], [0.168, 0.12]], GOLD, { n: 20 }); n.lathe(0, 0, [[0.12, 0], [0.12, 0.12]], BLACK, { n: 14 });
    for (const [t, tall] of [[0, 0.36], [42, 0.34], [-42, 0.34]]) n.put(0, 0, 0, t, () => { const y = 0.165; n.box(-0.012, y, 0.2, 0.012, y + 0.006, 0.2 + tall, GOLD, { faces: "NSEWT" }); for (const k of [0.3, 0.55, 0.8]) { n.box(-0.07, y, 0.2 + tall * k, 0.07, y + 0.006, 0.215 + tall * k, GOLD, { faces: "NSTB" }); for (const e of [-1, 1]) n.box(e * 0.07 - 0.008, y, 0.2 + tall * k, e * 0.07 + 0.008, y + 0.006, 0.26 + tall * k, GOLD, { faces: "NSEWT" }); } });
    for (const e of [-1, 1]) { n.rod([e * 0.14, -0.08, 0.2], [e * 0.24, -0.1, 0.42], 0.008, GOLD, { n: 4 }); n.rod([e * 0.24, -0.1, 0.42], [e * 0.19, -0.1, 0.56], 0.007, GOLD, { n: 4 }); n.rod([e * 0.16, 0.06, 0.12], [e * 0.16, 0.08, -0.02 + 0.03], 0.007, GOLD, { n: 4 }); }
  },
  vase: () => (n) => n.lathe(0, 0, [[0.1, 0], [0.09, 0.08], [0.15, 0.3], [0.2, 0.46], [0.16, 0.58], [0.06, 0.62], [0.05, 0.68], [0.08, 0.7]], CELADON, { n: 20 }),
  moon: () => (n) => n.lathe(0, 0, [[0.12, 0], [0.13, 0.03], [0.22, 0.12], [0.265, 0.26], [0.22, 0.4], [0.13, 0.49], [0.14, 0.53], [0.12, 0.53]], MOON, { n: 22 }),
  bell: () => (n) => { n.lathe(0, 0, [[0.19, 0.06], [0.195, 0.2], [0.17, 0.42], [0.1, 0.52], [0, 0.55]], BRONZE, { n: 18 }); n.rod([-0.05, 0, 0.55], [0.05, 0, 0.62], 0.015, BRONZE, { n: 5 }); for (const x of [-0.13, 0.13]) n.box(x - 0.03, -0.1, 0, x + 0.03, 0.1, 0.06, BLACK); },
  rider: () => (n) => { n.soft(-0.13, -0.3, 0.2, 0.13, 0.3, 0.44, 0.09, GREY); for (const [x, y] of [[-0.08, -0.22], [0.08, -0.22], [-0.08, 0.22], [0.08, 0.22]]) n.rod([x, y, 0], [x, y, 0.26], 0.035, GREY, { n: 6 }); n.rod([0, 0.24, 0.4], [0, 0.38, 0.62], 0.06, GREY, { n: 7 }); n.rod([0, 0.36, 0.62], [0, 0.52, 0.56], 0.045, GREY, { n: 7 }); n.soft(-0.08, -0.1, 0.42, 0.08, 0.08, 0.68, 0.05, GREY); n.lathe(0, 0, [[0.05, 0.68], [0.06, 0.74], [0.12, 0.76], [0.02, 0.88]], GREY, { n: 9 }); },
};
function kase(n, x, y, turn, kind, name, w = 0.55) { // 유리 진열장 하나
  n.put(x, y, 0, turn, () => { n.box(-w, -w, 0, w, w, 0.95, BLACK, { faces: "NSEWT", stop: true }); const c = w - 0.03; for (const [a, b] of [[[-c, -c], [c, -c]], [[c, -c], [c, c]], [[c, c], [-c, c]], [[-c, c], [-c, -c]]]) n.clear(a, b, 0.95, 2.15, "#B9C8C6"); n.box(-w, -w, 2.15, w, w, 2.2, BLACK, { faces: "NSEWTB" }); n.sheet([-c, c, 2.14], [c, c, 2.14], [c, -c, 2.14], [-c, -c, 2.14], skin("#FFF2DA", "plain", { emit: 0.5 })); n.stop(box4(-w, -w, w, w), 2.2); n.put(0, 0, 0.98, 0, () => THINGS[kind]()(n)); n.sign(0, w + 0.004, 0.72, w * 1.7, 0.11, name, { ink: "#E9E2D3" }); });
}
function gallery(n, e, name, title, words, list) { // 어두운 전시실: 가운데는 유리장, 벽에는 불 켜진 긴 장
  const [y0, y1] = GATE[e], a = Math.min(e * 8.6, e * 25.3), b = Math.max(e * 8.6, e * 25.3), low = 45.6, up = 64, H = 4.4, room = n.room(name, box4(e > 0 ? HALF : a, low, e > 0 ? b : -HALF, up), { high: H, dark: true }); n.step = 1.9;
  n.flat(box4(a, low, b, up), 0, PLANK); n.flat(box4(a, low, b, up), H, skin("#26282C", "plain"), { down: true }); n.wall([a, low], [b, low], 0, H, ROOM); n.wall([b, up], [a, up], 0, H, ROOM);
  n.wall([b, low], [b, up], 0, H, ROOM, e < 0 ? [[y0 - low, y1 - low, 0, 4.2]] : []); n.wall([a, up], [a, low], 0, H, ROOM, e > 0 ? [[up - y1, up - y0, 0, 3.4]] : []);
  const far = e * 25.3; n.put(far, (low + up) / 2, 0, e * 90, () => { n.box(-7, 0, 0, 7, 0.9, 0.8, BLACK, { faces: "NEWT", stop: true }); n.box(-7, 0, 2.9, 7, 0.95, 3.2, BLACK, { faces: "NEWTB" }); n.sheet([7, 0.03, 0.8], [-7, 0.03, 0.8], [-7, 0.03, 2.9], [7, 0.03, 2.9], skin("#D9CDB4", "paper", { emit: 0.14 }), { step: 2 }); n.clear([7, 0.88], [-7, 0.88], 0.8, 2.9, "#B9C8C6"); n.stop(box4(-7, 0, 7, 0.9), 3.2); list.slice(5).forEach((k, i) => n.put(-5.4 + i * 2.15, 0.46, 0.82, 0, () => THINGS[k]()(n))); });
  list.slice(0, 5).forEach(([k, label], i) => kase(n, e * [15, 19.6, 13.2, 17.4, 21.6][i], [54.8, 50.4, 60, 60, 58][i], e * 90, k, label, k === "crown" ? 0.66 : 0.55));
  n.put(e * 13.6, low, 0, 0, () => { n.sign(0, 0.02, 2.6, 5, 0.62, title, { ink: "#F2E9D8", weight: 800 }); n.sign(0, 0.02, 1.95, 5.4, 0.24, words, { ink: "#BDB4A2" }); }); n.put(e * 12.2, 56, 0, 90, () => bench(n, 1));
  for (const [x, y] of [[12, 50], [19, 50], [12, 59], [19, 59], [24, 55]]) n.lamp(e * x, y, H - 0.1, { wide: 0.6, deep: 0.6, power: 9, warm: 0.6, show: false }); spots(n, [12, 16, 20, 24].flatMap((x) => [48, 52, 56, 60].map((y) => [e * x, y])), H, 0.07);
  return room;
}

export function build(n) {
  const a = hall(n), b = path(n);
  const c = gallery(n, 1, "선사·고대관", "선사 · 고대관", "빗살무늬토기에서 신라의 금관까지", [["crown", "금관 · 신라"], ["comb", "빗살무늬토기 · 신석기"], ["rider", "말 탄 사람 토기 · 신라"], ["bell", "청동 종 · 고대"], ["comb", "토기 · 신석기"], "comb", "bell", "rider", "comb", "bell", "comb"]);
  const d = gallery(n, -1, "중·근세관", "중 · 근세관", "고려의 청자와 조선의 백자", [["vase", "청자 매병 · 고려"], ["moon", "달항아리 · 조선"], ["vase", "청자 병 · 고려"], ["moon", "백자 항아리 · 조선"], ["bell", "범종 · 고려"], "vase", "moon", "vase", "moon", "bell", "vase"]);
  n.link(a, b, 200); n.link(b, c, 13); n.link(b, d, 13);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.5, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
