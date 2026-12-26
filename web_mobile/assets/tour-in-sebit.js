// 세빛섬 가빛섬 안: 유리문으로 들어서면 높은 로비이고, 에스컬레이터로 오르면 헤링본 마루와 기운 흰 기둥, 샹들리에의 창가 자리가 한강을 본다.
// 그 옆 문을 열면 2층 컨벤션홀이다: 흰 돔 안쪽에 큰 화면을 비추고, 둥근 식탁이 무대를 둘러싼다.
// 강을 보는 유리벽은 겉모습의 유리 꽃잎보다 바깥의 한 평면(x = RIVER)에 두어, 창밖에 제 건물의 유리가 걸리지 않게 한다.
import { box4, dice, skin } from "./tour-nook.js?v=20261227bangbae1";
import * as D from "./tour-decor.js?v=20261227bangbae1";

export const SITE = {
  name: "세빛섬 가빛섬", short: "가빛섬", at: [100.87, 591.7], n: [0.91606, -0.40104], h: -5.16, wide: 4.8, tall: 3.3, porch: 5.6,
  sure: "실제: 2층의 흰 돔 컨벤션홀과 폭 18m 화면, 둥근 식탁, 돔을 두른 턱의 조명, 창가의 헤링본 마루와 기운 흰 기둥, 짙은 나무벽의 벽난로와 샹들리에(세빛섬 누리집의 사진과 안내), 1층 카페와 2층 컨벤션의 층 배치. 어림: 모든 치수와 방의 자리, 로비와 에스컬레이터의 생김새. 강 쪽 말고는 유리벽에 흰 막을 내린 것으로 했고, 3·4층은 짓지 않았다",
};

const RAD = Math.PI / 180, FL = 4.6, TALL = 4.6, LOW = 4.05, RIVER = 36.4, RIVER1 = 33, CX = -12, CY = 19.5, R = 13.3, run = (f, a, b, k) => Array.from({ length: k + 1 }, (_, i) => f(a + ((b - a) * i) / k)), steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); }, turnOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
const at = (r, t) => [CX + Math.cos(t * RAD) * r, CY + Math.sin(t * RAD) * r]; // 홀의 가운데에서 r, 로비 쪽(오른쪽)에서 안쪽으로 t도
const WHITE = skin("#DCDAD5", "plain", { gloss: 0.3 }), PALE = skin("#C9C7C2", "marble", { gloss: 0.7, size: 1.6 }), STEEL = skin("#A9ACAD", "metal", { gloss: 0.7 }), IRON = skin("#4A4E52", "metal", { gloss: 0.5 }), BLIND = skin("#E4E8E8", "sheer", { emit: 0.16 }), HERRING = skin("#6E3A26", "plank", { gloss: 0.5, size: 0.16 }), OAK = skin("#8A6A48", "plank", { gloss: 0.4, size: 0.2 }), PANEL = skin("#4A241A", "grain", { gloss: 0.4 }), PANEL2 = skin("#5E3024", "grain", { gloss: 0.4 }), GLOW = skin("#FFF3DC", "plain", { emit: 1 }), GOLD = skin("#C7A050", "metal", { gloss: 0.7 }), CREAM = skin("#D9CDB4", "marble", { gloss: 0.4 }), CLOTH = skin("#E6E3DC", "cloth"), LEATHER = "#5A1A1C", BLACK = skin("#151517", "plain", { gloss: 0.4 });
const DOME = skin("#B09BDE", "plain", { gloss: 0.15, emit: 0.07 }), BAND = skin("#C4B8DE", "plain", { gloss: 0.2, emit: 0.03 }), NIGHT = skin("#2A2636", "rug"), VIOLET = skin("#9C7BFF", "plain", { emit: 0.9 });
const HALLWAY = [[-5, 3.1], [-2.6, 2.3], [2.6, 1.4], [11, 1.1], [18, 2.1], [26, 4.3], [RIVER, 7], [RIVER, 25], [24, 28.4], [14, 32], [4, 33.4], [-5, 33.4]], VOID = box4(4.7, 8, 11.7, 18.4), arc = (r, a, b, k) => run((t) => at(r, t), a, b, k), TURN = 58, DOORS = [[20, 30], [-30, -20]];

// ── 로비 ────────────────────────────────────────────────────

function door(n) { // 가운데 두 짝이 열리는 유리문. 양옆은 붙박이
  const W = SITE.wide / 2, T = SITE.tall, g = 1.2, t = 0.24;
  n.flat(box4(-W, 0, W, t), 0.002, PALE);
  const leaf = (a, b, y) => { for (const [p, q, r, s] of [[a, 0, a + 0.05, T], [b - 0.05, 0, b, T], [a, 0, b, 0.09], [a, T - 0.07, b, T]]) n.box(p, y - 0.02, q, r, y + 0.02, s, IRON, { faces: "NSEWTB" }); n.clear([a + 0.05, y], [b - 0.05, y], 0.09, T - 0.07, "#9FB9BE"); };
  n.sheet([-W, t, 0], [-W, 0, 0], [-W, 0, T], [-W, t, T], IRON); n.sheet([W, 0, 0], [W, t, 0], [W, t, T], [W, 0, T], IRON); n.sheet([-W, t, T], [W, t, T], [W, 0, T], [-W, 0, T], IRON);
  for (const e of [-1, 1]) { leaf(Math.min(e * W, e * g), Math.max(e * W, e * g), 0.1); n.bar([e * W, 0.1], [e * g, 0.1], 0, T); n.bar([e * W, 0], [e * W, t], 0, T); }
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.14)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.14));
  n.pane([-W, 0.02], [W, 0.02], 0.05, T, { glass: false, panes: 2, open: 0.9 });
}
function glazed(n, a, b, low, high) { // 흰 막을 내린 유리벽: 밝은 막, 가는 창살, 기운 흰 기둥
  n.wall(a, b, low, high, BLIND, [], { step: 3 }); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.put(a[0], a[1], low, turnOf(a, b), () => { for (const x of steps(0, l, 1.5)) n.box(x - 0.03, 0, 0, x + 0.03, 0.1, high - low, STEEL, { faces: "NEW", step: 5 }); for (const h of [0.02, 1.1, high - low - 0.9]) n.box(0, 0, h, l, 0.07, h + 0.06, STEEL, { faces: "NTB", step: 6 }); });
}
function river(n, x, y0, y1, low, high, k) { // 강을 보는 투명한 유리벽
  for (let i = 0; i < k; i++) { const a = y0 + ((y1 - y0) * i) / k, b = y0 + ((y1 - y0) * (i + 1)) / k; n.pane([x, a], [x, b], low + 0.08, high - 0.12, { panes: 4, open: 0.9 }); }
  n.bar([x, y0], [x, y1], low, high); for (const [p, q] of [[low, low + 0.08], [high - 0.12, high]]) n.box(x - 0.12, y0, p, x, y1, q, STEEL, { faces: "WTB", step: 4 }); for (const y of run((v) => v, y0, y1, Math.round((y1 - y0) / 1.5))) n.box(x - 0.1, y - 0.03, low, x, y + 0.03, high, STEEL, { faces: "NSW", step: 5 }); n.box(x - 0.08, y0, low + 1.05, x, y1, low + 1.1, STEEL, { faces: "WTB", step: 5 });
}
const lean = (n, x, y, low, high, dx, dy, r = 0.27) => { n.rod([x, y, low], [x + dx, y + dy, high], r, WHITE, { n: 14, cap: false }); n.stop(run((t) => [x + Math.cos(t * RAD) * r, y + Math.sin(t * RAD) * r], 0, 315, 7), low + 2.4, low); };
function chair(n, x, y, t, h, s, k) { n.put(x, y, h, t, () => { n.box(-0.22, -0.22, 0.4, 0.22, 0.22, 0.48, s, { faces: "NSEWT" }); n.box(-0.22, -0.26, 0.42, 0.22, -0.2, 0.92, s, { faces: "NSEWT" }); if (k) for (const e of [-1, 1]) for (const f of [-1, 1]) n.box(e * 0.19 - 0.018, f * 0.19 - 0.018, 0, e * 0.19 + 0.018, f * 0.19 + 0.018, 0.4, k, { faces: "NSEW" }); else n.box(-0.2, -0.2, 0, 0.2, 0.2, 0.4, s, { faces: "NSEW" }); }); }
function table(n, x, y, h, r, seats, s, k, bloom = true) { // 천을 드리운 둥근 식탁
  n.lathe(x, y, [[r * 0.93, h + 0.03], [r, h + 0.72], [r - 0.03, h + 0.76], [0, h + 0.765]], CLOTH, { n: 18 }); n.stop(run((t) => [x + Math.cos(t * RAD) * r, y + Math.sin(t * RAD) * r], 0, 315, 7), h + 0.76, h);
  for (let i = 0; i < seats; i++) { const t = (i * 360) / seats + 20, c = Math.cos(t * RAD), z = Math.sin(t * RAD); chair(n, x + c * (r + 0.3), y + z * (r + 0.3), t + 90, h, s, k); n.lathe(x + c * (r - 0.28), y + z * (r - 0.28), [[0.13, h + 0.772], [0, h + 0.774]], WHITE, { n: 8 }); }
  if (bloom) { n.lathe(x, y, [[0.06, h + 0.765], [0.035, h + 0.95], [0.09, h + 1.05]], GOLD, { n: 7 }); const q = dice(Math.round(x * 31 + y * 7)); for (let i = 0; i < 9; i++) { const t = q() * 6.28, d = q() * 0.17, z = h + 1.08 + q() * 0.16; n.lathe(x + Math.cos(t) * d, y + Math.sin(t) * d, [[0, z - 0.06], [0.07, z], [0, z + 0.06]], skin(["#E9E4DA", "#D9B7C6", "#6F8A5E"][i % 3], "leaf"), { n: 5 }); } }
}
function chandelier(n, x, y, h, top) { // 유리구슬을 늘어뜨린 작은 샹들리에
  n.rod([x, y, h + 0.7], [x, y, top], 0.015, GOLD, { n: 5, cap: false }); n.lathe(x, y, [[0.05, h - 0.1], [0.1, h + 0.1], [0.03, h + 0.4], [0.07, h + 0.7]], GOLD, { n: 8 }); for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283, c = Math.cos(t), s = Math.sin(t), p = [x + c * 0.55, y + s * 0.55, h + 0.28]; n.rod([x + c * 0.05, y + s * 0.05, h + 0.12], p, 0.012, GOLD, { n: 4, cap: false }); n.lathe(p[0], p[1], [[0.012, h + 0.28], [0.03, h + 0.36], [0, h + 0.44]], GLOW, { n: 5 }); n.lathe(p[0], p[1], [[0, h + 0.05], [0.025, h + 0.13], [0, h + 0.24]], skin("#E8F0F2", "plain", { gloss: 1, emit: 0.35 }), { n: 5 }); n.rod([p[0], p[1], h + 0.28], [x, y, h + 0.62], 0.006, GOLD, { n: 3, cap: false }); } n.lamp(x, y, h - 0.15, { wide: 0.5, deep: 0.5, power: 4.5, warm: 0.7, show: false });
}
function lobby(n) {
  const ring = [[-2.4, 0.02], [2.4, 0.02], [2.4, 1.43], ...HALLWAY.slice(3), HALLWAY[0], [-2.4, 2.23]], room = n.room("가빛섬", ring, { high: FL + TALL }); n.step = 2.2; door(n);
  // 1층: 바닥, 천장, 벽. 왼쪽은 흰 벽, 앞은 막을 내린 유리벽, 오른쪽은 강
  const G = [[-4.8, 3.5], [-2.4, 2.8], [-2.4, 0.24], [2.4, 0.24], [2.4, 1.9], [11, 1.5], [17.5, 2.4], [25, 4.6], [RIVER1, 6.8], [RIVER1, 24], [22, 25], [14, 28], [-4.8, 28]]; n.flat(G, 0, PALE, { step: 3 }); n.flat([[16, 2.6], [25, 4.9], [RIVER1, 7], [RIVER1, 24], [22, 25], [16, 27]], 0.004, OAK, { step: 3 }); n.flat(G, LOW, WHITE, { down: true, step: 3, holes: [VOID] });
  const put = (i, j, f) => f(G[i], G[j]); put(0, 1, (a, b) => n.wall(a, b, 0, LOW, WHITE)); put(1, 2, (a, b) => n.wall(a, b, 0, LOW, WHITE)); put(3, 4, (a, b) => n.wall(a, b, 0, LOW, WHITE)); n.wall([-2.4, 0.24], [2.4, 0.24], SITE.tall, LOW, WHITE); for (const i of [4, 5, 6, 7]) put(i, i + 1, (a, b) => glazed(n, a, b, 0, LOW)); river(n, RIVER1, 6.8, 24, 0, LOW, 2); for (const i of [9, 10, 11]) put(i, i + 1, (a, b) => n.wall(a, b, 0, LOW, WHITE)); put(12, 0, (a, b) => n.wall(a, b, 0, LOW, WHITE));
  // 안내대와 이름
  n.put(-4.78, 11, 0, -90, () => { n.box(-4, 0, 0, 4, 0.08, 3.7, PANEL, { faces: "NEWT", step: 3 }); for (const x of steps(-4, 4, 0.8)) n.box(x - 0.02, 0.08, 0, x + 0.02, 0.1, 3.7, PANEL2, { faces: "NEW", step: 4 }); n.sign(0, 0.12, 2.75, 4.4, 0.85, "가빛섬", { ink: "#F3E9D2", weight: 800, glow: 0.7 }); n.sign(0, 0.12, 2.1, 4.4, 0.24, "1층 로비 · 카페      2층 컨벤션홀", { ink: "#D9C9A6" }); }); n.put(-2.6, 11, 0, 90, () => D.reception(n, { wide: 4.4, deep: 0.8, hex: "#E0DDD6", top: "#5E3024" }));
  for (const [x, y] of [[-3.6, 6.4], [1.2, 20.5], [14, 7.5], [14, 20.5], [23, 9], [23, 21]]) { n.lathe(x, y, [[0.38, 0], [0.38, LOW]], WHITE, { n: 16 }); n.stop(run((t) => [x + Math.cos(t * RAD) * 0.38, y + Math.sin(t * RAD) * 0.38], 0, 315, 7), LOW); }
  // 에스컬레이터 둘과 계단이 2층으로 오른다
  for (const x of [5.6, 7.5]) n.put(x, 8, 0, 0, () => D.escalator(n, { wide: 1, rise: FL, long: 10.45 })); n.put(10.1, 8.9, 0, 0, () => D.stairs(n, { wide: 2.4, count: 29, up: FL / 29, deep: 0.33, skinOf: PALE })); n.stop(box4(4.75, 12.4, 11.5, 18.4), 1.1); n.wall([11.6, 18.36], [4.7, 18.36], 0, LOW, WHITE); n.put(8.2, 7.9, 0, 180, () => { n.box(-0.9, -0.1, LOW - 0.75, 0.9, 0, LOW - 0.25, BLACK, { faces: "NSEWTB" }); n.sign(0, 0.02, LOW - 0.5, 1.6, 0.26, "2층 컨벤션홀 ↑", { ink: "#F2F0E8", weight: 700, glow: 0.8 }); });
  for (const [x, y] of [[-1, 5.5], [2, 14], [2, 24], [13, 5], [13, 14], [13, 24]]) { n.lamp(x, y, LOW - 0.05, { wide: 1, deep: 1, power: 4.6, warm: 0.4 }); } for (const [x, y] of [[19, 7], [19, 15], [19, 23], [28, 10], [28, 20]]) n.lamp(x, y, LOW - 0.05, { wide: 0.6, deep: 0.6, power: 4.5, warm: 0.7 });
  cafe(n); upper(n); return room;
}
function cafe(n) { // 1층 창가의 빵과 차. 강을 보는 자리
  n.put(17.2, 14.5, 0, -90, () => { n.box(-3, -0.45, 0, 3, 0.45, 0.95, WHITE, { faces: "NSEW", stop: true, step: 3 }); n.box(-3.06, -0.5, 0.95, 3.06, 0.5, 1.02, skin("#8A4A2A", "grain", { gloss: 0.4 }), { faces: "NSEWT", step: 3 }); for (const x of steps(-2.9, 2.9, 0.72)) { n.box(x - 0.3, 0.02, 1.02, x + 0.3, 0.42, 1.05, PANEL2, { faces: "NEWST" }); for (let i = 0; i < 6; i++) n.soft(x - 0.25 + (i % 3) * 0.17, 0.07 + (i >> 1) * 0.11, 1.05, x - 0.1 + (i % 3) * 0.17, 0.16 + (i >> 1) * 0.11, 1.13, 0.03, skin(i % 2 ? "#C98B44" : "#B06A2C", "plain")); } n.clear([-3, 0.46], [3, 0.46], 1.02, 1.42); });
  n.put(15.4, 14.5, 0, -90, () => { n.box(-3, -0.1, 0, 3, 0.25, 0.9, PANEL2, { faces: "NSEWT", stop: true, step: 3 }); n.box(-2.4, -0.06, 2.2, 2.4, 0.02, 3.2, BLACK, { faces: "NSEWTB", step: 3 }); n.sign(0, 0.03, 2.9, 2, 0.34, "차와 빵", { ink: "#F4E8CF", weight: 700, glow: 0.7 }); n.sign(0, 0.03, 2.5, 4, 0.18, "커피 · 차 · 과일 음료 · 갓 구운 빵", { ink: "#D8CBB0", glow: 0.6 }); n.box(-0.6, -0.05, 0.9, 0.1, 0.2, 1.35, STEEL, { faces: "NSEWT" }); });
  for (const y of [9, 12, 15, 18, 21]) for (const x of [30.6, 27.2]) { const s = skin("#C9BFA8", "cloth"); n.lathe(x, y, [[0.24, 0], [0.24, 0.03], [0.035, 0.05], [0.035, 0.7]], IRON, { n: 8 }); n.lathe(x, y, [[0.4, 0.7], [0.4, 0.73], [0, 0.735]], skin("#7A4A2C", "grain", { gloss: 0.4 }), { n: 16 }); n.stop(box4(x - 0.35, y - 0.35, x + 0.35, y + 0.35), 0.73); chair(n, x, y - 0.75, 0, 0, s, PANEL2); chair(n, x, y + 0.75, 180, 0, s, PANEL2); n.lathe(x + 0.12, y, [[0.03, 0.735], [0.045, 0.8]], WHITE, { n: 7 }); }
  for (const [x, y] of [[26, 6.6], [20, 24.4]]) n.put(x, y, 0, 0, () => { D.plant(n, 1.7, 0.4); n.stop(box4(-0.3, -0.3, 0.3, 0.3), 1); });
}

// ── 2층 창가 ────────────────────────────────────────────────

function upper(n) {
  const T = FL + TALL; const ring = [...HALLWAY, ...arc(13.6, TURN, -TURN, 12)]; n.flat(ring, FL, HERRING, { step: 3, holes: [VOID] }); n.flat(ring, T, WHITE, { down: true, step: 3 });
  n.deck([[-5.2, 2.9], [-2.6, 2.1], [2.6, 1.2], [11, 0.9], [18, 1.9], [26, 4.1], [RIVER + 0.1, 6.9], [RIVER + 0.1, 8.05], [-5.2, 8.05]], FL); n.deck([[-5.2, 18.35], [RIVER + 0.1, 18.35], [RIVER + 0.1, 25.1], [24, 28.5], [14, 32.1], [4, 33.5], [-5.2, 33.5]], FL); n.deck(box4(11.7, 7.9, RIVER + 0.1, 18.5), FL); n.deck(box4(-5.2, 7.9, 4.7, 18.5), FL);
  for (let i = 0; i < 6; i++) glazed(n, HALLWAY[i], HALLWAY[i + 1], FL, T); river(n, RIVER, 7, 25, FL, T, 3); for (const i of [7, 8, 9, 10]) glazed(n, HALLWAY[i], HALLWAY[i + 1], FL, T); n.wall(HALLWAY[11], at(13.6, TURN), FL, T, PANEL); n.wall(at(13.6, -TURN), HALLWAY[0], FL, T, PANEL);
  // 뚫린 자리의 마구리와 유리 난간
  for (const [a, b] of [[[4.7, 8], [4.7, 18.4]], [[4.7, 18.4], [11.7, 18.4]], [[11.7, 18.4], [11.7, 8]], [[11.7, 8], [4.7, 8]]]) n.sheet([...b, FL - 0.55], [...a, FL - 0.55], [...a, FL], [...b, FL], WHITE); for (const [a, b] of [[[4.6, 18.4], [4.6, 7.9]], [[4.6, 7.9], [11.8, 7.9]], [[11.8, 7.9], [11.8, 18.4]]]) { n.clear(a, b, FL + 0.05, FL + 1, "#B6C8C6"); n.bar(a, b, FL - 0.3, FL + 1.1); n.rod([...a, FL + 1.04], [...b, FL + 1.04], 0.035, STEEL, { n: 6 }); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const k of steps(0, l, 1.8)) { const p = [a[0] + ((b[0] - a[0]) * k) / l, a[1] + ((b[1] - a[1]) * k) / l]; n.rod([...p, FL], [...p, FL + 1.02], 0.02, STEEL, { n: 5, cap: false }); } }
  // 홀의 바깥벽: 짙은 나무 판벽. 문 둘 위에 이름
  const cut = [-TURN, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, TURN]; for (let i = 0; i + 1 < cut.length; i++) { const a = at(13.6, cut[i]), b = at(13.6, cut[i + 1]), gate = DOORS.some(([p]) => p === cut[i]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); n.wall(b, a, gate ? FL + 2.6 : FL, T, PANEL); n.put(b[0], b[1], FL, turnOf(b, a), () => { for (const h of [0, 1, 2.6, 4.3]) if (!gate || h > 2.5) n.box(0, 0, h, l, 0.06, h + 0.14, PANEL2, { faces: "NTB", step: 4 }); for (const x of [0.06, l - 0.06]) n.box(x - 0.07, 0, 0, x + 0.07, 0.08, TALL, PANEL2, { faces: "NEW", step: 5 }); if (gate) n.sign(l / 2, 0.08, 3.1, 1.9, 0.36, "컨벤션홀", { ink: "#F0DFB6", weight: 800, glow: 0.6 }); else if (i % 2 === 1) { n.box(l / 2 - 0.6, 0, 1.3, l / 2 + 0.6, 0.05, 2.45, GOLD, { faces: "NEWTB" }); n.box(l / 2 - 0.52, 0.05, 1.38, l / 2 + 0.52, 0.07, 2.37, skin("#3E4C5C", "plain", { gloss: 1 }), { faces: "N" }); } }); }
  // 벽난로와 가죽 의자, 흰 깔개
  n.put(-1.2, 32.2, FL, 180, () => { n.box(-3.6, -1, 0, 3.6, 0, TALL, PANEL, { faces: "NEW", step: 3 }); n.box(-1.1, 0, 0, 1.1, 0.35, 1.3, CREAM, { faces: "NEWT", stop: true }); n.box(-1.25, 0, 1.3, 1.25, 0.45, 1.42, CREAM, { faces: "NEWTB" }); n.box(-0.6, 0.35, 0.08, 0.6, 0.36, 0.95, BLACK, { faces: "N" }); n.rod([-0.35, 0.4, 0.16], [0.35, 0.4, 0.18], 0.06, PANEL2, { n: 6 }); n.lathe(0, 0.42, [[0.2, 0.2], [0.12, 0.4], [0, 0.62]], skin("#FF8A3A", "plain", { emit: 0.8 }), { n: 6 }); for (const s of [-1, 1]) { n.box(s * 2.4 - 0.9, 0, 0.9, s * 2.4 + 0.9, 0.12, 3.6, PANEL2, { faces: "NEWTB" }); n.box(s * 2.4 - 0.75, 0.12, 1.05, s * 2.4 + 0.75, 0.13, 3.45, skin("#46525A", "plain", { gloss: 1 }), { faces: "N" }); n.box(s * 2.4 - 0.02, 0.13, 1.05, s * 2.4 + 0.02, 0.15, 3.45, PANEL2, { faces: "NEW" }); } });
  n.flat(box4(-3.4, 26.2, 1.4, 30.4), FL + 0.012, skin("#D9D5CC", "rug")); n.put(2.2, 28.6, FL, 90, () => D.sofa(n, { hex: LEATHER, long: 2 })); n.put(-3.9, 28.4, FL, -90, () => D.sofa(n, { hex: LEATHER, long: 1 })); 
  // 강가의 식탁과 기운 기둥, 샹들리에
  for (const y of [8.6, 13, 17.5, 22, 24.6]) lean(n, RIVER - 1.9, y, FL, T, 1.5, 0); for (const y of [10.8, 15.2, 19.8]) table(n, 32.3, y, FL, 0.62, 4, skin("#B9A98A", "cloth"), PANEL2); for (const [x, y] of [[26.5, 9.5], [26.5, 14], [26.5, 18.5], [26.5, 23], [20.5, 7], [20.5, 25.5]]) table(n, x, y, FL, 0.75, 4, skin("#B9A98A", "cloth"), PANEL2);
  for (const [x, y] of [[29.5, 12], [29.5, 20.5], [19, 14], [15.5, 24.5], [15.5, 5.5], [3, 25.5], [2.2, 5.2], [2.4, 14]]) chandelier(n, x, y, FL + 2.9, T);
}

// ── 2층 컨벤션홀 ────────────────────────────────────────────

const LEDGE = FL + 3.75, TOP = FL + 10.8, curve = (e) => [13.25 * Math.cos(e * RAD * 90), LEDGE + 0.4 + (TOP - LEDGE - 0.4) * Math.sin(e * RAD * 90)]; // 돔의 단면. e는 0 턱, 1 꼭대기
function hall(n) {
  const room = n.room("컨벤션홀", arc(R, 0, 350, 35), { floor: FL, high: TOP - FL, dark: true }); n.step = 2.6;
  n.flat(arc(R, 0, 350, 35), FL, NIGHT, { step: 3 }); for (let t = 0; t < 360; t += 10) { const gate = DOORS.some(([p]) => (p + 360) % 360 === t); n.wall(at(R, t), at(R, t + 10), gate ? FL + 2.6 : FL, LEDGE, BAND); }
  for (const [p, q] of DOORS) { const a = at(R, p), b = at(R, q), c = at(13.6, p), d = at(13.6, q); n.wall(a, c, FL, FL + 2.6, PANEL); n.wall(d, b, FL, FL + 2.6, PANEL); n.flat([a, c, d, b], FL + 0.004, HERRING); n.flat([a, c, d, b], FL + 2.6, PANEL, { down: true }); n.deck([at(R - 0.2, p), at(13.8, p), at(13.8, q), at(R - 0.2, q)], FL); n.put(...at(R - 0.02, (p + q) / 2), FL, (p + q) / 2 + 90, () => n.sign(0, 0.02, 2.85, 0.6, 0.2, "비상구", { ink: "#F2FFF6", paper: "#1C7A45", glow: 1 })); }
  // 돔을 두른 턱과 조명, 흰 돔에 비춘 꽃빛
  n.lathe(CX, CY, [[12.35, LEDGE + 0.4], [12.35, LEDGE], [13.35, LEDGE]], BAND, { n: 36 }); n.lathe(CX, CY, [[13.3, LEDGE + 0.4], [12.35, LEDGE + 0.4]], BAND, { n: 36 }); n.lathe(CX, CY, [[12.33, LEDGE + 0.12], [12.33, LEDGE + 0.05]], VIOLET, { n: 36 }); n.lathe(CX, CY, run((e) => curve(1 - e), 0, 1, 9), DOME, { n: 36 });
  for (let t = 5; t < 360; t += 10) { const [x, y] = at(12.15, t); if (Math.abs(t - 180) > 40) { n.rod([x, y, LEDGE + 0.28], [x + (CX - x) * 0.03, y + (CY - y) * 0.03, LEDGE + 0.02], 0.1, BLACK, { n: 7 }); n.lathe(x + (CX - x) * 0.031, y + (CY - y) * 0.031, [[0, LEDGE + 0.005], [0.085, LEDGE + 0.005]], t % 20 === 5 ? VIOLET : GLOW, { n: 7 }); } }
  const spot = (t, e, d = 0.05) => { const [r, h] = curve(e); return [...at(r - d, t), h - d * 0.5]; }, q = dice(18), PETAL = [skin("#E9DEFF", "plain", { emit: 0.75 }), skin("#CDB6F5", "plain", { emit: 0.6 })];
  for (let i = 0; i < 90; i++) { const t = -130 + q() * 260, e = 0.08 + q() * 0.62, s = 0.6 + q() * 0.8; n.sheet(spot(t + s, e), spot(t - s, e), spot(t - s, e + 0.022 * s), spot(t + s, e + 0.022 * s), PETAL[i % 2], { step: 9 }); }
  // 폭 18m의 큰 화면: 강 위의 저녁을 직접 그렸다
  { const A = 41, C = 44, M = 12, e0 = 0.06, e1 = 0.46, hue = (u, v) => { const sun = Math.hypot((u - 0.5) * 2.6, (v - 0.42) * 1.6), wave = v < 0.36 && q() < 0.5; const city = v >= 0.36 && v < 0.36 + 0.1 + 0.12 * Math.abs(Math.sin(u * 23) * Math.sin(u * 7 + 1)); return city ? (q() < 0.3 ? "#FFD98A" : "#2B2350") : wave ? (sun < 0.55 ? "#FFB98A" : "#7C5CC8") : v < 0.36 ? "#3A2C7A" : sun < 0.28 ? "#FFE3B0" : sun < 0.5 ? "#FF9E8A" : sun < 0.8 ? "#C868B8" : "#4B3AA0"; };
    const ids = Array.from({ length: M + 1 }, (_, j) => Array.from({ length: C + 1 }, (_, i) => { const u = i / C, v = j / M, t = 180 + A - u * 2 * A; return n.dot(spot(t, e0 + (e1 - e0) * v, 0.12), [-Math.cos(t * RAD), -Math.sin(t * RAD), -0.3], u, v, skin(hue(u, v), "plain", { emit: 0.85 })); })); for (let j = 0; j < M; j++) for (let i = 0; i < C; i++) n.heap.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]); }
  // 무대: 낮은 단, 검은 뒷막과 세 짝의 화면, 연단
  const stage = [at(12.9, 156), at(12.9, 164), at(12.9, 172), at(12.9, 180), at(12.9, 188), at(12.9, 196), at(12.9, 204), [CX - 8.2, CY - 6.4], [CX - 8.2, CY + 6.4]]; n.flat(stage, FL + 0.6, skin("#2B2A30", "plain", { gloss: 0.8 })); n.deck(stage, FL + 0.6); const X = CX - 8.2; n.wall([X, CY - 6.4], [X, CY + 6.4], FL, FL + 0.6, BLACK); n.wall([X, CY + 6.4], at(12.9, 156), FL, FL + 0.6, BLACK); n.wall(at(12.9, 204), [X, CY - 6.4], FL, FL + 0.6, BLACK); n.box(X, CY - 6.4, FL + 0.5, X + 0.02, CY + 6.4, FL + 0.54, VIOLET, { faces: "E" });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const y = CY + s * 5.2; n.box(X, y - 0.8, FL, X + 0.7 - k * 0.35, y + 0.8, FL + 0.2 * (k + 1), BLACK, { faces: "NSET" }); n.deck(box4(X - 0.05, y - 0.8, X + 0.7 - k * 0.35, y + 0.8), FL + 0.2 * (k + 1)); }
  n.put(CX - 11.5, CY, FL + 0.6, -90, () => { n.box(-5.2, 0, 0, 5.2, 0.12, 3, BLACK, { faces: "NEWT", step: 3 }); for (const k of [-1, 0, 1]) { const x = k * 3.35; n.box(x - 1.55, 0.12, 0.4, x + 1.55, 0.18, 2.75, skin(k ? "#5B46B8" : "#3C2E86", "plain", { emit: 0.75 }), { faces: "NEWTB" }); if (k) for (let i = 0; i < 16; i++) { const u = x - 1.45 + q() * 2.7, v = 0.5 + q() * 2, w = 0.05 + q() * 0.12; n.box(u, 0.18, v, u + w, 0.186, v + w, PETAL[i % 2], { faces: "N" }); } } n.sign(0, 0.2, 1.85, 2.9, 0.5, "한강 위의 하루", { ink: "#FFFFFF", weight: 800, glow: 1 }); n.sign(0, 0.2, 1.25, 2.6, 0.2, "가빛 컨벤션홀", { ink: "#D9CCFF", glow: 1 }); });
  n.put(X - 1.2, CY + 3.6, FL + 0.6, -90, () => { n.box(-0.35, -0.25, 0, 0.35, 0.25, 1.1, WHITE, { faces: "NSEW", stop: true }); n.sheet([-0.4, 0.28, 1.08], [-0.4, -0.3, 1.2], [0.4, -0.3, 1.2], [0.4, 0.28, 1.08], BLACK); n.sheet([0.4, 0.28, 1.08], [0.4, -0.3, 1.2], [-0.4, -0.3, 1.2], [-0.4, 0.28, 1.08], BLACK); n.rod([0, 0, 1.15], [0, -0.15, 1.45], 0.012, BLACK, { n: 4 }); });
  // 둥근 식탁. 가운데로 통로를 남긴다
  for (const [r, list] of [[4, [-140, -100, -60, -22, 22, 60, 100, 140]], [8, [-118, -98, -78, -58, -38, 38, 58, 78, 98, 118]], [10.9, [-8, 8]]]) for (const t of list) { const [x, y] = at(r, t); if (x < CX - 6) continue; table(n, x, y, FL, 0.85, 7, NIGHT2, null); }
  // 천장의 둥근 트러스와 무대등
  for (const [r, h] of [[2.6, 9.1], [2.6, 9.55]]) { const p = run((t) => [...at(r, t), FL + h], 0, 360, 20); for (let i = 0; i < 20; i++) n.rod(p[i], p[i + 1], 0.045, STEEL, { n: 5, cap: false }); } for (let t = 0; t < 360; t += 18) { n.rod([...at(2.6, t), FL + 9.1], [...at(2.6, t + 18), FL + 9.55], 0.02, STEEL, { n: 4, cap: false }); if (t % 36 === 0) { n.rod([...at(2.6, t), FL + 9.05], [...at(2.75, t), FL + 8.65], 0.13, BLACK, { n: 8 }); const [x, y] = at(2.76, t); n.lathe(x, y, [[0, FL + 8.64], [0.11, FL + 8.64]], t % 72 ? VIOLET : GLOW, { n: 8 }); } if (t % 90 === 0) n.rod([...at(2.6, t), FL + 9.55], [...at(2.6, t), FL + 10.7], 0.015, IRON, { n: 3, cap: false }); }
  for (const t of [45, 135, 225, 315]) n.lamp(...at(6.5, t), FL + 7.6, { wide: 0.8, deep: 0.8, power: 15, warm: 0.15, show: false }); n.lamp(CX, CY, FL + 5, { wide: 1, deep: 1, power: 20, warm: 0, up: true, show: false }); n.lamp(CX - 8, CY, FL + 5.6, { wide: 1, deep: 3, power: 11, warm: 0.1, show: false });
  return room;
}
const NIGHT2 = skin("#3A3448", "cloth");

export function build(n) {
  const a = lobby(n), b = hall(n); n.link(a, b, 12);
  n.in(0); n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 2.4, tall: SITE.tall, face: [SITE.wide, SITE.tall] });
  return n;
}
