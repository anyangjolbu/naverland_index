// 63빌딩: 금빛 1층 로비에서 엘리베이터를 타고 60층 전망대로 올라간다.
// 60층은 2026년 6월에 다시 연 '63 스카이 피크닉'의 기사와 후기를 따랐다: 거울이 가득한 데크, 떠 있는 빛의 공, 사방이 화면인 방, 창가의 찻집. 한강 쪽 창은 겉모습처럼 금빛이다.
import { box4, dice, skin } from "./tour-nook.js?v=20261226inside10";
import * as D from "./tour-decor.js?v=20261226inside10";
import { CAR, lift } from "./tour-home.js?v=20261226inside10";

export const SITE = {
  name: "63빌딩", short: "63빌딩", at: [-4759.95, 1513.76], n: [-0.61291, 0.79016], h: 0, wide: 7, tall: 3.8,
  floors: [{ name: "로비", short: "1", hello: "엘리베이터를 타면 60층 전망대로 올라가요." }, { name: "60층 전망대", short: "60", h: 240, hello: "땅에서 약 240m예요. 금빛 창 너머가 한강이에요." }],
  sure: "실제: 전망대는 2024년에 닫은 63아트를 이어 2026년 6월 4일 '63 스카이 피크닉'으로 다시 열었고(기사), 60층이며, 거울 데크와 빛의 공, 사방이 화면인 방, 찻집이 있다. 건물 높이 249m와 금빛 유리, 60층 둘레의 윤곽. 어림: 바닥 높이 240m(기사는 약 250m로 적는다), 1층과 60층의 방 배치와 모든 치수. 안쪽 사진을 구하지 못해 생김새는 글로만 짐작했다. 63층 옥상은 짓지 않았고 전시벽의 그림은 지어냈다",
};

const GOLD = skin("#C79A45", "metal", { gloss: 0.8 }), DEEP = skin("#6E5226", "metal", { gloss: 0.6 }), BRONZE = skin("#3A2F22", "metal", { gloss: 0.5 }), FRAME = skin("#8A6630", "metal", { gloss: 0.7 }), LINE = skin("#FFF1D2", "plain", { emit: 1 }), BLACK = skin("#17181A", "plain", { gloss: 0.5 }), WHITE = skin("#F1EEE8", "plain", { gloss: 0.2 }), STEEL = skin("#B4B9BC", "metal", { gloss: 0.7 }), GRASS = skin("#6F9A4A", "rug"), TINT = "#D9A648";
const RAD = Math.PI / 180, steps = (a, b, gap) => { const k = Math.max(1, Math.round((b - a) / gap)); return Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k); };
const ball = (n, x, y, h, r, s, k = 14) => n.lathe(x, y, Array.from({ length: 9 }, (_, i) => [Math.max(0, Math.sin((i / 8) * Math.PI)) * r, h - Math.cos((i / 8) * Math.PI) * r]), s, { n: k });

export function build(n, { floor = 0 } = {}) { return floor ? deck(n) : lobby(n); }

// ── 1층 로비 ────────────────────────────────────────────────

const LX = 21, LY = 28.6, LH = 6.4, CORE1 = [-10, 14, 10, 23];
function lobby(n) {
  n.step = 1.7; const F = 0.6, room = n.room("63빌딩 로비", [[-3.5, 0.02], [3.5, 0.02], [3.5, F], [LX, F], [LX, LY], [-LX, LY], [-LX, F], [-3.5, F]], { high: LH }), stone = skin("#BFAF94", "marble", { gloss: 0.85, size: 1.6 }), wall = skin("#D8CCB6", "marble", { gloss: 0.5, size: 1.8 }), [c0, d0, c1, d1] = CORE1;
  n.flat(box4(-LX, F, LX, LY), 0, stone, { holes: [box4(...CORE1)] }); n.flat(box4(-3.5, 0, 3.5, F), 0.002, stone); n.flat(box4(-LX, F, LX, LY), LH, WHITE, { down: true, step: 3 });
  for (const y of [6.8, 12.6]) n.flat(box4(-LX, y - 0.14, LX, y + 0.14), 0.004, skin("#7A5C3A", "marble", { gloss: 0.85 }));
  // 앞벽: 바닥부터 금빛 유리, 짙은 틀
  for (const e of [-1, 1]) { const a = e < 0 ? -LX : 3.5, b = e < 0 ? -3.5 : LX; n.pane([a, F], [b, F], 0.35, LH - 0.5, { panes: 8, open: 0.8, glass: false }); n.clear([a, F + 0.02], [b, F + 0.02], 0.35, LH - 0.5, TINT); n.bar([a, F], [b, F], 0, LH); n.box(a, F, 0, b, F + 0.22, 0.35, BRONZE, { faces: "NT" }); n.box(a, F, LH - 0.5, b, F + 0.22, LH, BRONZE, { faces: "NB" }); for (const x of steps(a, b, 2.2)) n.box(x - 0.06, F, 0.35, x + 0.06, F + 0.2, LH - 0.5, BRONZE, { faces: "NEW" }); n.box(a, F, 3.2, b, F + 0.12, 3.28, BRONZE, { faces: "NTB" }); }
  n.wall([-3.5, F], [3.5, F], SITE.tall, LH, wall); entrance(n, F);
  n.wall([LX, F], [LX, LY], 0, LH, wall); n.wall([LX, LY], [-LX, LY], 0, LH, wall); n.wall([-LX, LY], [-LX, F], 0, LH, wall);
  // 엘리베이터가 든 금빛 심: 가운데 한 대만 움직인다
  n.round([[c0, d1], [c1, d1], [c1, d0], [c0, d0]], 0, LH, (i) => (i === 2 ? skin("#B98D3E", "metal", { gloss: 0.7 }) : wall), (i) => (i === 2 ? [[c1 - CAR.door / 2, c1 + CAR.door / 2, 0, CAR.tall]] : []));
  n.put(0, d0, 0, 0, () => lift(n, room, { hex: "#8C6B3E" })); n.in(room);
  n.put(0, d0, 0, 180, () => {
    for (const x of steps(-10, 10, 0.5)) if (![0, 3.2, 6.4].some((c) => Math.abs(Math.abs(x) - c) < 0.95)) n.box(x - 0.045, 0, 0, x + 0.045, 0.07, LH, GOLD, { faces: "NEW", step: 7 }); else n.box(x - 0.045, 0, 2.75, x + 0.045, 0.07, LH, GOLD, { faces: "NEWB", step: 4 });
    for (const x of [-6.4, -3.2, 3.2, 6.4]) { n.box(x - 0.68, 0, 0, x + 0.68, 0.05, 2.3, DEEP, { faces: "NEWT" }); for (const e of [-1, 1]) n.box(x + (e < 0 ? -0.53 : 0.01), 0.05, 0.01, x + (e < 0 ? -0.01 : 0.53), 0.065, 2.12, skin("#D9B25F", "metal", { gloss: 0.85 }), { faces: "NEW" }); n.sign(x, 0.056, 2.21, 0.4, 0.11, x < 0 ? "B" : "A", { ink: "#FFF0CC", glow: 0.6 }); }
    for (const e of [-1, 1]) n.box(e * 0.8 - 0.1, 0, 0, e * 0.8 + 0.1, 0.05, 2.5, DEEP, { faces: "NEWT" }); n.box(-0.7, 0, 2.42, 0.7, 0.05, 2.5, DEEP, { faces: "NTB" });
    n.sign(0, 0.09, 3.5, 7, 0.62, "63 SKY PICNIC", { ink: "#FFF6E0", weight: 800, glow: 0.7 }); n.sign(0, 0.09, 2.95, 3.4, 0.24, "60층 전망대 가는 엘리베이터", { ink: "#FFF6E0", glow: 0.4 });
    n.sheet([9.9, 0.08, LH - 0.5], [-9.9, 0.08, LH - 0.5], [-9.9, 0.08, LH - 0.42], [9.9, 0.08, LH - 0.42], LINE);
  });
  // 천장: 금빛 테를 두른 우물 셋
  for (const x of [-13.6, 0, 13.6]) { const b = box4(x - 5.4, 2.4, x + 5.4, 12.4), i = box4(x - 5.1, 2.7, x + 5.1, 12.1); n.flat(b, LH - 0.02, GOLD, { down: true, holes: [i], step: 4 }); n.flat(i, LH - 0.03, skin("#FFF3DC", "plain", { emit: 0.55 }), { down: true, step: 5 }); for (const u of [-3.4, -1.7, 0, 1.7, 3.4]) n.box(x + u - 0.05, 2.7, LH - 0.16, x + u + 0.05, 12.1, LH - 0.03, GOLD, { faces: "EWB", step: 5 }); for (const y of [5, 9.6]) n.lamp(x, y, LH - 0.2, { wide: 1.6, deep: 1.6, power: 4, warm: 0.45, show: false }); }
  for (const [x, y] of [[-15.5, 18], [15.5, 18], [-15.5, 25.6], [15.5, 25.6], [0, 25.8]]) { n.lamp(x, y, LH - 0.05, { wide: 1.2, deep: 1.2, power: 7, warm: 0.45 }); }
  for (const x of [-12.2, 12.2]) for (const y of [7, 13.6]) { n.lathe(x, y, [[0.5, 0], [0.5, LH]], skin("#CDBB98", "marble", { gloss: 0.7, size: 1.2 }), { n: 20 }); for (const h of [0, 0.22, LH - 0.3]) n.lathe(x, y, [[0.54, h], [0.54, h + 0.08], [0.5, h + 0.08]], GOLD, { n: 20 }); n.stop(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 36 * RAD) * 0.5, y + Math.sin(i * 36 * RAD) * 0.5]), LH); }
  // 왼쪽: 표를 바꾸는 창구. 오른쪽: 소풍 이야기를 하는 전시대와 화면
  n.put(-LX + 0.02, 8, 0, -90, () => { n.sign(0, 0.03, 3.5, 6, 0.5, "티켓 교환", { ink: "#5A4220", weight: 800 }); for (const x of [-3, 0, 3]) { n.box(x - 1.2, 0.02, 1.9, x + 1.2, 0.08, 2.9, BLACK, { faces: "NEWTB" }); n.sheet([x + 1.14, 0.085, 1.95], [x - 1.14, 0.085, 1.95], [x - 1.14, 0.085, 2.85], [x + 1.14, 0.085, 2.85], skin(["#C98320", "#C2583A", "#2F6DA8"][(x + 3) / 3], "plain", { emit: 0.3 })); n.sign(x, 0.09, 2.55, 2, 0.24, ["전망대", "영상관", "옥상 피크닉"][(x + 3) / 3], { ink: "#FFFFFF", weight: 700 }); } });
  n.put(-LX + 2.6, 8, 0, 90, () => D.reception(n, { wide: 8, deep: 0.8, hex: "#B28A4A", top: "#F0E8D8" }));
  for (const y of [5.4, 8, 10.6]) n.put(-LX + 2.25, y, 1.05, -90, () => { n.box(-0.24, -0.02, 0.08, 0.24, 0.02, 0.4, BLACK); n.box(-0.03, -0.02, 0, 0.03, 0.02, 0.08, BLACK); });
  n.put(LX - 0.02, 8, 0, 90, () => { n.box(-4.6, 0, 1, 4.6, 0.08, 4.4, BLACK, { faces: "NEWTB" }); ["#23356E", "#5A4E94", "#B0628C", "#EE8F62", "#F8C06A", "#FBE0A0"].forEach((c, i) => n.sheet([4.5, 0.085, 4.3 - (i + 1) * 0.535], [-4.5, 0.085, 4.3 - (i + 1) * 0.535], [-4.5, 0.085, 4.3 - i * 0.535], [4.5, 0.085, 4.3 - i * 0.535], skin(c, "plain", { emit: 0.7 }))); town(n, -4.5, 4.5, 1.09, 0.09, 7, 1.5); n.sign(0, 0.1, 3.6, 6, 0.5, "하늘에서 즐기는 소풍", { ink: "#FFFFFF", weight: 800, glow: 0.8 }); });
  n.soft(14.4, 5.8, 0, 18.6, 10.2, 0.3, 0.12, GRASS, { stop: true }); n.put(16.4, 8, 0.29, 20, () => { basket(n); n.box(-1.5, -0.9, 0, -0.45, 0.6, 0.02, skin("#D9483B", "rug"), { faces: "T" }); for (let i = 0; i < 3; i++) n.box(-1.5 + i * 0.35 + 0.1, -0.9, 0.021, -1.5 + i * 0.35 + 0.2, 0.6, 0.024, WHITE, { faces: "T" }); parasol(n, 1.1, 0.7); });
  for (const [x, y] of [[-8.8, 13.2], [8.8, 13.2], [-19.6, 2], [19.6, 2], [-19.6, 26.8], [19.6, 26.8]]) n.put(x, y, 0, x * 9, () => D.plant(n, 1.9, 0.3 + (x + 20) / 60));
  for (const [x, y, w] of [[-16, 18.6, 90], [16, 18.6, -90]]) n.put(x, y, 0, w, () => D.sofa(n, { wide: 2.6, hex: "#B9A382" })); n.box(-2, 0.9, 0, 2, 3, 0.012, skin("#5B4A33", "rug"), { faces: "T" });
  n.spot("gate", 0, 0, 0, { way: n.way(0, 1), wide: 3, tall: 2.6, face: [SITE.wide, SITE.tall] });
  return n;
}
function entrance(n, F) { // 금빛 틀의 유리문
  const w = 3.5, g = 1.5, T = 2.6, top = SITE.tall, leaf = (a, b, y, h0, h1) => { for (const [p, q, r, s] of [[a, h0, a + 0.06, h1], [b - 0.06, h0, b, h1], [a, h0, b, h0 + 0.09], [a, h1 - 0.07, b, h1]]) n.box(p, y - 0.03, q, r, y + 0.03, s, GOLD, { faces: "NSEWTB" }); n.clear([a + 0.06, y], [b - 0.06, y], h0 + 0.09, h1 - 0.07, "#C9B98C"); };
  n.sheet([-w, F, 0], [-w, 0, 0], [-w, 0, top], [-w, F, top], DEEP); n.sheet([w, 0, 0], [w, F, 0], [w, F, top], [w, 0, top], DEEP); n.sheet([-w, F, top], [w, F, top], [w, 0, top], [-w, 0, top], DEEP);
  for (const e of [-1, 1]) { leaf(Math.min(e * g, e * w), Math.max(e * g, e * w), 0.1, 0, T); n.bar([e * w, 0.1], [e * g, 0.1], 0, T); n.bar([e * w, 0], [e * w, F], 0, top); }
  n.box(-w, 0.02, T, w, 0.18, T + 0.16, GOLD, { faces: "NSTB" }); leaf(-w, 0, 0.1, T + 0.16, top); leaf(0, w, 0.1, T + 0.16, top);
  n.leaf("gateL", { slide: [-g + 0.08, 0], stop: [[-g, 0.14], [0, 0.14]], gate: true }, () => leaf(-g, 0, 0.16, 0, T)); n.leaf("gateR", { slide: [g - 0.08, 0], stop: [[0, 0.14], [g, 0.14]], gate: true }, () => leaf(0, g, 0.16, 0, T));
  n.pane([-w, 0.02], [w, 0.02], 0.05, top, { glass: false, panes: 4, open: 0.85 });
}
// 화면 속의 도시: 제자리 +y를 보는 얇은 건물 그림. 창마다 불이 켜졌다
function town(n, x0, x1, h, y, seed, tall = 1.6) { const r = dice(seed); let x = x0; while (x < x1 - 0.2) { const w = Math.min(x1 - x, 0.3 + r() * 0.6), t = tall * (0.25 + r() * 0.75); n.sheet([x + w - 0.03, y, h], [x, y, h], [x, y, h + t], [x + w - 0.03, y, h + t], skin(r() < 0.5 ? "#141B38" : "#1E2446", "plain", { emit: 0.25 })); for (let k = 0; k < 3; k++) if (t > 0.3) { const v = h + 0.1 + r() * (t - 0.25), u = x + 0.04 + r() * (w - 0.2); n.sheet([u + 0.09, y + 0.004, v], [u, y + 0.004, v], [u, y + 0.004, v + 0.06], [u + 0.09, y + 0.004, v + 0.06], skin(r() < 0.7 ? "#FFD688" : "#A8D4FF", "plain", { emit: 1 })); } x += w; } }
function basket(n) { n.box(-0.24, -0.16, 0, 0.24, 0.16, 0.26, skin("#B78949", "ribs"), { faces: "NSEWT" }); n.box(-0.26, -0.18, 0.24, 0.26, 0.18, 0.3, skin("#9A6E36", "grain"), { faces: "NSEWT" }); for (let i = 0; i < 6; i++) { const p = (k) => [Math.cos((k / 6) * Math.PI) * 0.2, 0, 0.3 + Math.sin((k / 6) * Math.PI) * 0.2]; n.rod(p(i), p(i + 1), 0.014, skin("#9A6E36", "grain"), { n: 5, cap: false }); } }
function parasol(n, x, y) { n.rod([x, y, 0], [x, y, 2.2], 0.025, WHITE, { n: 8 }); for (let i = 0; i < 12; i++) { const s = skin(i % 2 ? "#F4EFE4" : "#E8B23E", "plain", {}); n.lathe(x, y, [[1.25, 1.9], [0.7, 2.18], [0, 2.32]], s, { n: 2, from: i * 30, to: i * 30 + 30 }); n.lathe(x, y, [[0, 2.3], [0.7, 2.16], [1.25, 1.88]], s, { n: 2, from: i * 30, to: i * 30 + 30 }); } }

// ── 60층 ────────────────────────────────────────────────────

const SHARD = ["#7F9BB2", "#A9C0D0", "#D8E2E6", "#B8934A", "#574E45", "#8C97A0"].map((c) => skin(c, "metal", { gloss: 1 })); // 하늘과 금빛 틀과 어두운 천장이 비친 거울 조각
const CY = 15.9, A = 26.65, B = 11.85, IN = 25.05, SLOT = 4.95, UP = 4, CORE = [-9, 11, 9, 21]; // 겉모습의 236~249m 윤곽 안쪽 0.35m. 양 끝은 가운데가 안으로 팼다
const RING = [[-A, CY - B], [A, CY - B], [A, CY - SLOT], [IN, CY - SLOT], [IN, CY + SLOT], [A, CY + SLOT], [A, CY + B], [-A, CY + B], [-A, CY + SLOT], [-IN, CY + SLOT], [-IN, CY - SLOT], [-A, CY - SLOT]];
const SIGHTS = [["N서울타워", -500, 4987], ["북한산", -1404, 16927], ["롯데월드타워", 9593.7, 690.5], ["관악산", -2620, -6800], ["국회의사당", -7054, 2838], ["여의도 금융가", -5947, 2115], ["국립중앙박물관", -1207, 1963], ["예술의전당", 1000, -2700]];
function deck(n) {
  n.step = 1.9; const room = n.room("60층 전망대", RING, { high: UP }), [c0, d0, c1, d1] = CORE, slab = skin("#2B2620", "marble", { gloss: 0.7, size: 1.4 });
  n.flat(RING, 0, skin("#8E8273", "marble", { gloss: 0.8, size: 1.5 }), { holes: [box4(...CORE)] }); n.flat(RING, UP, skin("#2A2725", "plain", { gloss: 0.3 }), { down: true, step: 3 });
  // 둘레의 창: 북쪽 한강 쪽은 짙은 금빛
  RING.forEach((a, i) => {
    const b = RING[(i + 1) % 12], l = Math.hypot(b[0] - a[0], b[1] - a[1]), way = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (t) => [a[0] + u[0] * t, a[1] + u[1] * t]; n.bar(a, b, 0, UP);
    if (l < 2) { n.wall(a, b, 0, UP, DEEP); return; } const parts = l > 40 ? 4 : 1, k = Math.round(l / parts / 1.9);
    for (let p = 0; p < parts; p++) n.pane(at((l * p) / parts), at((l * (p + 1)) / parts), 0.3, UP - 0.35, { panes: k, open: 0.88, glass: false });
    n.put(a[0], a[1], 0, way, () => { n.clear([0, 0.03], [l, 0.03], 0.3, UP - 0.35, i === 0 ? TINT : "#C9B078"); for (let j = 0; j <= k * parts; j++) { const x = Math.min(l - 0.06, Math.max(0.06, (l * j) / (k * parts))); n.box(x - 0.06, -0.05, 0, x + 0.06, 0.2, UP, FRAME, { faces: "NEW", step: 4 }); } n.box(0, -0.05, 0, l, 0.24, 0.3, BRONZE, { faces: "NT" }); n.box(0, -0.05, UP - 0.38, l, 0.2, UP, BRONZE, { faces: "NB", step: 3 }); n.box(0, 0.24, 0.02, l, 0.25, 0.05, GOLD, { faces: "N" }); });
  });
  sights(n);
  // 가운데 심: 앞은 엘리베이터와 화면 방의 문, 뒤는 전시벽
  n.round([[c0, d1], [c1, d1], [c1, d0], [c0, d0]], 0, UP, slab, (i) => (i === 2 ? [[c1 - 7, c1 - 5, 0, 2.6], [c1 - CAR.door / 2, c1 + CAR.door / 2, 0, CAR.tall]] : []));
  n.put(0, d0, 0, 0, () => lift(n, room, { hex: "#8C6B3E" })); n.in(room);
  n.put(0, d0, 0, 180, () => { for (const e of [-1, 1]) n.box(e * 1.05 - 0.42, 0, 0, e * 1.05 + 0.42, 0.05, 2.7, GOLD, { faces: "NEWT" }); n.sign(0, 0.02, 3.2, 5, 0.6, "63 SKY PICNIC", { ink: "#FFE9BC", weight: 800, glow: 0.8 }); n.sign(-6, 0.02, 2.86, 2.6, 0.26, "하늘 영상관", { ink: "#FFE9BC", weight: 700, glow: 0.6 }); n.box(5.2, 0, 0, 6.3, 0.05, 2.25, DEEP, { faces: "NEWT" }); n.box(5.95, 0.05, 1.0, 6.08, 0.1, 1.06, STEEL); n.sign(5.75, 0.02, 2.5, 2.4, 0.22, "옥상으로 가는 계단 (닫힘)", { ink: "#E9DCC0" }); n.sheet([8.9, 0.012, 3.68], [-8.9, 0.012, 3.68], [-8.9, 0.012, 3.76], [8.9, 0.012, 3.76], LINE); });
  const show = cinema(n); n.link(room, show, 3); n.in(room);
  exhibit(n, d1); mirrors(n); lights(n); cafe(n);
  // 창가의 잔디 깔개와 소풍 자리
  for (const [x, w] of [[-5.4, 2.6], [5.4, 2.6]]) { n.soft(x - w, 5.1, 0, x + w, 7, 0.1, 0.05, GRASS); n.put(x, 6.1, 0.1, x * 3, () => { basket(n); for (const e of [-1, 1]) n.soft(e * 1.2 - 0.4, -0.4, 0, e * 1.2 + 0.4, 0.4, 0.32, 0.14, skin(e < 0 ? "#D9694B" : "#E8C25A", "fabric"), { stop: true }); }); }
  for (const x of steps(-24, 24, 4)) { n.box(x - 0.9, 8.96, UP - 0.03, x + 0.9, 9.04, UP - 0.005, LINE, { faces: "B" }); n.lamp(x, 9, UP - 0.05, { wide: 1.4, deep: 0.1, power: 1.8, warm: 0.5, show: false }); if (Math.abs(x) < 20) { n.box(x - 0.9, 24.36, UP - 0.03, x + 0.9, 24.44, UP - 0.005, LINE, { faces: "B" }); n.lamp(x, 24.4, UP - 0.05, { wide: 1.4, deep: 0.1, power: 1.8, warm: 0.5, show: false }); } }
  return n;
}
function sights(n) { // 창가의 난간과, 그쪽에 무엇이 보이는지 적은 판
  const [nx, ny] = SITE.n, gap = 0.5;
  for (const y of [CY - B + gap, CY + B - gap]) { n.rod([-A + 1, y, 0.98], [A - 1, y, 0.98], 0.028, GOLD, { n: 8 }); for (const x of steps(-A + 1, A - 1, 3.2)) n.rod([x, y, 0], [x, y, 0.98], 0.018, BRONZE, { n: 6, cap: false }); n.stop(box4(-A + 1, y - 0.03, A - 1, y + 0.03), 1); }
  for (const [name, X, Y] of SIGHTS) { const dx = X + 4750.2, dy = Y - 1501.2, far = Math.hypot(dx, dy), u = (dy * nx - dx * ny) / far, v = -(dx * nx + dy * ny) / far, t = Math.min((A - 1.6) / Math.abs(u), (B - gap - 0.08) / Math.abs(v)), end = Math.abs(u) * t > A - 1.7, x = u * t, y = CY + v * t, w = end ? (u > 0 ? 90 : -90) : v > 0 ? 180 : 0; n.put(x, y, 0, w, () => { n.box(-0.6, -0.02, 1.0, 0.6, 0.03, 1.3, BLACK, { faces: "NSEWTB" }); n.sign(0, 0.034, 1.2, 1.1, 0.13, name, { ink: "#FFF3D6", weight: 700 }); n.sign(0, 0.034, 1.07, 1.1, 0.085, `${(far / 1000).toFixed(1)}km`, { ink: "#E2B65C" }); if (end) n.rod([0, 0, 0], [0, 0, 1], 0.02, BRONZE); }); }
  for (const x of [-16.5, -1.8, 9.6]) n.put(x, 5.6, 0, 0, () => { n.lathe(0, 0, [[0.2, 0], [0.18, 0.04], [0.05, 0.08], [0.045, 1.12]], STEEL, { n: 12 }); n.box(-0.13, -0.22, 1.12, 0.13, 0.2, 1.38, GOLD, { faces: "NSEWTB" }); for (const e of [-0.06, 0.06]) { n.rod([e, -0.2, 1.27], [e, -0.4, 1.28], 0.045, BLACK); n.rod([e, 0.2, 1.27], [e, 0.27, 1.27], 0.03, BLACK); } n.stop(box4(-0.2, -0.2, 0.2, 0.2), 1.4); });
}
function cinema(n) { // 벽과 천장과 바닥이 모두 화면인 방: 해 질 녘 네 도시의 불빛
  const [x0, y0, x1, y1] = [2.8, 11.25, 8.75, 20.7], H = 3.8, room = n.room("하늘 영상관", [[5, 11], [7, 11], [7, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0], [5, y0]], { high: H, floor: 0.01, dark: true }), hues = ["#141E4C", "#33307A", "#7A4590", "#C95F80", "#F2925E", "#FACB72"];
  n.flat(box4(5, 11, 7, y0), 0.002, BLACK); for (const [x, s] of [[5, 1], [7, -1]]) n.wall(s > 0 ? [x, y0] : [x, 11], s > 0 ? [x, 11] : [x, y0], 0, 2.6, BLACK); n.flat(box4(5, 11, 7, y0), 2.6, BLACK, { down: true });
  const R = box4(x0, y0, x1, y1); n.flat(R, 0, skin("#0E1430", "plain", { gloss: 0.9, emit: 0.1 })); n.flat(R, H, skin("#141E4C", "plain", { emit: 0.35 }), { down: true });
  R.forEach((a, i) => { const b = R[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); hues.forEach((c, k) => { const h1 = H - (k * H) / 6, h0 = h1 - H / 6; n.wall(a, b, h0, h1, skin(c, "plain", { emit: 0.6, gloss: 0.6 }), i ? [] : [[7 - 2 - x0, 7 - x0, 0, 2.6]].map(([p, q]) => [p, q, h0, Math.min(h1, 2.6)]).filter((o) => o[3] > o[2])); }); n.put(b[0], b[1], 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, () => { if (i) town(n, -l, 0, 0, 0.03, 31 + i * 7, 2.5); else { town(n, -1.7, 0, 0, 0.03, 5, 2.2); town(n, -l, -l + 2.1, 0, 0.03, 6, 2.2); } }); });
  const r = dice(77); for (let i = 0; i < 9; i++) { const x = x0 + 0.4 + i * 0.64; n.flat(box4(x, y0 + 0.2, x + 0.05, y1 - 0.2), 0.004, skin("#FFC873", "plain", { emit: 0.8 }), { step: 9 }); } for (let i = 0; i < 13; i++) { const y = y0 + 0.4 + i * 0.7; n.flat(box4(x0 + 0.2, y, x1 - 0.2, y + 0.04), 0.005, skin(i === 6 ? "#58B4F0" : "#E98B5B", "plain", { emit: 0.7 }), { step: 9 }); } for (let i = 0; i < 40; i++) { const x = x0 + 0.3 + r() * 5.3, y = y0 + 0.3 + r() * 8.8; n.flat(box4(x, y, x + 0.03, y + 0.03), H - 0.006, LINE, { down: true }); }
  for (const y of [13.5, 16, 18.5]) n.lamp((x0 + x1) / 2, y, 2.6, { wide: 1, deep: 1, power: 1.6, warm: 0.6, show: false });
  return room;
}
function exhibit(n, y) { // 전시벽: 건물의 세 때를 적은 판과 지어낸 하늘 그림
  n.put(0, y, 0, 0, () => {
    n.box(-8.8, 0, 0.3, 8.8, 0.06, 3.4, skin("#968C7C", "plain", { gloss: 0.15 }), { faces: "NEWTB" }); n.sheet([8.7, 0.012, 3.5], [-8.7, 0.012, 3.5], [-8.7, 0.012, 3.58], [8.7, 0.012, 3.58], LINE);
    n.sign(0, 0.07, 3.08, 6, 0.34, "금빛 탑이 본 하늘", { ink: "#2E2110", weight: 800 });
    const P = [["#C08A2C", "#B0562A", "#6E2C40"], ["#4F86AC", "#34648F", "#9C8F78"], ["#1D2150", "#4B3172", "#B86038"], ["#A8935A", "#7C9360", "#3F6A4B"]];
    P.forEach((c, i) => { const x = [6.9, 3.1, -3.1, -6.9][i]; n.box(x - 1.45, 0.06, 0.95, x + 1.45, 0.11, 2.75, DEEP, { faces: "NEWTB" }); for (let k = 0; k < 3; k++) n.sheet([x + 1.38, 0.115, 2.68 - (k + 1) * 0.553], [x - 1.38, 0.115, 2.68 - (k + 1) * 0.553], [x - 1.38, 0.115, 2.68 - k * 0.553], [x + 1.38, 0.115, 2.68 - k * 0.553], skin(c[k], "plain", {})); const d = Array.from({ length: 16 }, (_, k) => n.dot([x + 0.5 - i * 0.3 + Math.cos(k * 22.5 * RAD) * 0.32, 0.12, 1.95 + Math.sin(k * 22.5 * RAD) * 0.32], [0, 1, 0], 0, 0, skin(["#FFF2CF", "#FFFFFF", "#FFD27A", "#F28E6A"][i], "plain", { emit: 0.1 }))); for (let k = 1; k < 15; k++) n.heap.face(d[0], d[k + 1], d[k]); n.lamp(x, 1.1, UP - 0.1, { wide: 0.2, deep: 0.2, power: 0.8, warm: 0.5 }); });
    // 한가운데: 탑의 그림자와 세 해
    n.sheet([0.42, 0.075, 0.6], [-0.42, 0.075, 0.6], [-0.3, 0.075, 2.7], [0.3, 0.075, 2.7], GOLD); for (let k = 1; k < 9; k++) n.sheet([0.36, 0.08, 0.6 + k * 0.23], [-0.36, 0.08, 0.6 + k * 0.23], [-0.36, 0.08, 0.615 + k * 0.23], [0.36, 0.08, 0.615 + k * 0.23], DEEP); [["1985", "문을 열다"], ["249m", "땅에서 꼭대기까지"], ["2026", "전망대가 다시 열리다"]].forEach(([a, b], i) => { n.sign(i % 2 ? 1.02 : -1.02, 0.07, 2.4 - i * 0.62, 1, 0.26, a, { ink: "#2E2110", weight: 800 }); n.sign(i % 2 ? 1.02 : -1.02, 0.07, 2.2 - i * 0.62, 1, 0.1, b, { ink: "#2E2A22" }); });
  });
}
function mirrors(n) { // 서쪽: 바닥에서 천장까지 거울 기둥이 선 데크. 천장에는 작은 거울이 매달려 흔들린다
  const r = dice(63); for (const x of [11.4, 13.6, 15.8, 18, 20.2, 22.4]) for (const y of [12.2, 14.6, 17, 19.4]) { if (r() < 0.12) continue; const X = x + (r() - 0.5) * 0.7, Y = y + (r() - 0.5) * 0.7, w = 0.13 + r() * 0.1; n.put(X, Y, 0, r() * 90, () => { for (const t of [0, 90, 180, 270]) n.put(0, 0, 0, t, () => { const c = Math.floor(r() * 2) + 1, m = 9; for (let i = 0; i < c; i++) for (let k = 0; k < m; k++) { const a = -w + (2 * w * i) / c, b = a + (2 * w) / c, h0 = (UP * k) / m, h1 = (UP * (k + 1)) / m, e = 0.004 + r() * 0.008; n.sheet([b, w + e, h0], [a, w, h0], [a, w + e, h1], [b, w, h1], SHARD[Math.floor(r() * 6)]); } }); n.box(-w - 0.02, -w - 0.02, 0, w + 0.02, w + 0.02, 0.05, GOLD, { faces: "NSEWT" }); }); n.stop(box4(X - w, Y - w, X + w, Y + w), UP); }
  for (let i = 0; i < 90; i++) { const x = 10.6 + r() * 13.4, y = 11.4 + r() * 9.4, h = 2.75 + r() * 1.0, s = 0.09 + r() * 0.08; n.put(x, y, 0, r() * 180, () => { n.box(-s, -0.006, h - s, s, 0.006, h + s, SHARD[i % 6], { faces: "NS" }); }); }
  n.put(9.02, CY, 0, -90, () => n.sheet([4.6, 0.02, 0.1], [-4.6, 0.02, 0.1], [-4.6, 0.02, 3.6], [4.6, 0.02, 3.6], skin("#C6CFD1", "mirror", { gloss: 1 })));
  for (const [x, y] of [[13, 13.4], [17, 18.2], [21.4, 15.8]]) n.lamp(x, y, UP - 0.05, { wide: 0.5, deep: 0.5, power: 2.6, warm: 0.3, show: false });
}
function lights(n) { // 동쪽: 서울을 배경으로 떠 있는 빛의 공들
  const r = dice(26), hues = ["#F2A51E", "#F0662E", "#E0387A", "#6A4FE0", "#1E8FE6", "#22B98A"], done = []; let k = 0;
  for (let i = 0; i < 200 && done.length < 26; i++) { const x = -24 + r() * 13, y = 11.6 + r() * 9, R = 0.14 + r() ** 2 * 0.42, h = 0.7 + r() * 2.7; if (h + R > UP - 0.1 || h - R < 0.15 || done.some(([p, q, , s]) => Math.hypot(p - x, q - y) < s + R + 0.75)) continue; done.push([x, y, h, R]); const c = hues[k++ % 6]; ball(n, x, y, h, R, skin(c, "plain", { emit: 0.55, gloss: 0.9 }), R > 0.3 ? 18 : 12); if (h - R < 1.9) n.stop(box4(x - R, y - R, x + R, y + R), h + R, Math.max(0, h - R)); if (R > 0.24) n.lathe(x, y, [[R + 0.22, 0.004], [R + 0.1, 0.0045]], skin(c, "plain", { emit: 0.7 }), { n: 20 }); }
  n.put(-9.02, CY, 0, 90, () => { n.sign(0, 0.02, 2.6, 5, 0.6, "빛의 공", { ink: "#FFE9BC", weight: 800, glow: 0.8 }); n.sign(0, 0.02, 2.1, 5, 0.2, "가까이 다가가 보세요", { ink: "#E2CFA6" }); });
  for (const [x, y] of [[-13.5, 14], [-20, 17.6]]) n.lamp(x, y, 2.4, { wide: 0.8, deep: 0.8, power: 3, warm: 0.6, show: false });
}
function cafe(n) { // 남쪽 창가의 찻집
  n.put(-15.5, 21.9, 0, 0, () => { D.reception(n, { wide: 5, deep: 0.75, hex: "#7A5A34", top: "#EFE7D8" }); n.box(-1.9, 0.12, 1.07, -1.1, 0.6, 1.5, STEEL, { faces: "NSEWT" }); for (const x of [-0.2, 0.25, 0.7]) n.lathe(x, 0.35, [[0.05, 1.06], [0.06, 1.2], [0.05, 1.2], [0, 1.08]], WHITE, { n: 12 }); n.box(1.2, 0.1, 1.07, 2.2, 0.62, 1.42, skin("#F2D9A6", "plain", { emit: 0.4 }), { faces: "NSEWT" }); }); n.put(-15.5, 21.6, 0, 0, () => n.sign(0, 0, 2.9, 3, 0.4, "하늘 찻집", { ink: "#FFE9BC", weight: 800, glow: 0.8 })); n.box(-18, 21.5, 2.62, -13, 21.56, 3.18, DEEP, { faces: "NSEWTB" }); for (const x of [-17.8, -13.2]) n.rod([x, 21.53, 3.18], [x, 21.53, UP], 0.015, BLACK, { n: 6, cap: false });
  for (const [x, y] of [[-21.5, 25.2], [-17.6, 25.2], [-13.7, 25.2], [12.2, 25.2], [16.2, 25.2], [20.2, 25.2], [13.6, 7], [18, 7], [-12.6, 7], [-21, 7]]) { n.lathe(x, y, [[0.26, 0], [0.24, 0.03], [0.035, 0.05], [0.035, 0.7], [0.38, 0.72], [0.38, 0.75], [0, 0.75]], skin("#C79A45", "metal", { gloss: 0.6 }), { n: 18 }); n.stop(box4(x - 0.3, y - 0.3, x + 0.3, y + 0.3), 0.75); for (const e of [-1, 1]) n.put(x + e * 0.72, y, 0, e * 90, () => D.chair(n, { hex: e < 0 ? "#D8C3A0" : "#8FA878", leg: "#4A3826" })); }
}
