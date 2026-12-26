// 오래된 도심의 건물들: 성균관 문묘와 명륜당, 마로니에공원의 붉은 벽돌집 둘, 세운상가와 낙원상가, 약현성당과 정동제일교회, 서울시의회, 절두산순교성지, 우정총국과 승동교회, 서울대 정문
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 생김새는 공개된 사진을 보고 만들었다.
import { circle, rect } from "./tour-mason.js?v=20261226inside15";
import { inset, long, mix, out, plant, sheet, shift, slab, STEEL } from "./tour-site-kit.js?v=20261226inside15";
import { court, fence, hall, house, LIME, put, RED, wing } from "./tour-site-hanok.js?v=20261226inside15";
import { spire, stairs } from "./tour-site-stone.js?v=20261226inside15";
import { MADE, paint } from "./tour-world.js?v=20261226inside15";

const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const land = (m) => m.frame(0, 0, 1, 0, 0, 0.4); // 담장처럼 세상의 자리로 적는 것들
const from = (x, y, deg) => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return ([a, b]) => [x + a * c - b * s, y + a * s + b * c]; };
const upon = (p, q, s, d = 0) => shift(mix(p, q, s / long(p, q)), out(p, q, d)); // 벽 p-q를 따라 s, 벽에서 바깥으로 d
const pane = (m, p, q, s, e, low, high, skin, d = 0.05) => m.wall(upon(p, q, s, d), upon(p, q, e, d), low, high, skin); // 벽에 붙인 판
const REDWOOD = paint("#6E2A22", 0.06), CREAM = "#D8D0BA", INK = "#1B1A19", ROCK = paint("#A79C8B", MADE.stone);

// ── 성균관 문묘: 공자를 모신 대성전, 마주 보는 동무와 서무, 남쪽의 신삼문 ──
const royal = { white: true, beasts: 5, board: CREAM, ink: INK };
export function munmyo(m) {
  const T = 13.95, F = 1.6; put(m, 173.6, 8788.2, T, 32, 19.6); level(m, 0, -27, 0.12); const at = m.base;
  // 넓은 월대와 좁은 돌계단 둘, 신삼문에서 오는 박석길
  const yard = rect(-18.4, -23.4, 18.8, 11.6); m.ring(yard, -3, F, "gidan"); m.cap(yard, F, "paving"); m.solid(yard, F); m.deck(yard, F);
  if (near(m)) { for (const s of [-1, 1]) stairs(m, s * 7.8 - 1.5, s * 7.8 + 1.5, -23.4, -26.6, F, { cheek: 0.45 }); m.base = at; court(m, -1.3, -55, 1.3, -27, "paving", { lift: 0.12 }); }
  m.base = at + F; hall(m, { w: 27.2, d: 14.8, nx: 5, ny: 4, foot: 0.4, apron: 0.9, tall: 4.5, bracket: 1.3, eave: 2.4, rise: 5.6, lift: 1, big: 1.2, r: 0.32, ...royal, title: "殿成大", titleWide: 3.6, steps: [], faces: { 0: null, 1: "brickWall", 2: "brickWall", 3: "brickWall" } });
  // 앞을 튼 퇴칸 뒤의 벽: 붉은 널문 셋과 살창 둘
  const B = -4.2, w = 27.2 / 5; for (let i = 0; i < 5; i++) { const a = -13.6 + i * w; m.wall([a, B], [a + w, B], 0.4, 4.9, i % 2 ? "munSlat" : "munDoor", { blank: true }); if (!m.lod) m.lathe(a, B - 0.05, [[0.28, 0.4], [0.27, 4.9]], RED, { n: 8, smooth: true }); }
  m.wash([-13.6, B - 0.35], [13.6, B - 0.35], 0.4, 5, "warm", { power: 0.02 }); if (near(m)) { m.wall([13.6, B], [13.6, -7.4], 0.4, 4.9, "danBoard", { blank: true, dim: 0.2 }); m.wall([-13.6, -7.4], [-13.6, B], 0.4, 4.9, "danBoard", { blank: true, dim: 0.2 }); m.cap(rect(-13.5, -7.4, 13.5, B), 4.85, "danBeam", { down: true, dim: 0.35 }); }
  if (!m.lod) for (let i = 0; i <= 5; i++) m.lathe(-13.6 + i * w, -7.4, [[0.35, 0.4], [0.35, 1.5]], LIME, { n: 8, smooth: true });
  const long = { foot: 0.8, tall: 3.2, eave: 1.3, wall: "brickWall", door: "danSash" };
  wing(m, 209.7, 8766.5, 47.6, 10.6, -76.14, 0, long); wing(m, 150.8, 8752.8, 47.2, 10.8, -76.55, 2, long);
  house(m, 187.8, 8729.2, 13.77, 15.3, 9.7, { nx: 3, ny: 2, foot: 0.9, apron: 0.9, tall: 3.5, bracket: 0.5, eave: 1.7, roof: "matbae", rise: 3.4, lift: 0.3, white: true, steps: [0, 2], open: true, r: 0.27 });
  for (const s of [-1, 1]) m.wall([s * 5.95, -s * 3.1], [s * 5.95, s * 3.1], 0.9, 3.7, "danBoard", { blank: true }), m.wall([s * 5.95, s * 3.1], [s * 5.95, -s * 3.1], 0.9, 3.7, "danBoard", { blank: true, dim: 0.2 });
  for (let i = 0; i < 3; i++) { const a = -5.9 + i * 3.93; m.wall([a, 0], [a + 3.93, 0], 0.9, 3.7, "munDoor", { blank: true }); m.wall([a + 3.93, 0.1], [a, 0.1], 0.9, 3.7, "munDoor", { blank: true }); } m.fence([-6, 0], [6, 0], -1, 5);
  // 묘정비각과 둘레의 작은 집들
  house(m, 199.6, 8751, -75.24, 9.4, 7.6, { nx: 3, ny: 2, foot: 0.6, tall: 3, bracket: 0.6, eave: 1.7, rise: 2.7, lift: 0.7, door: "munSlat", steps: [], plainRidge: true });
  const small = { wall: "brickWall", door: "danSash", foot: 0.4, tall: 2.8, eave: 0.9 }; for (const r of [[158.7, 8725.6, 14, 7.6, 16.4], [202.9, 8796.4, 18.2, 6.5, -75.66], [130.6, 8793.6, 19.4, 7.7, -81.1], [128, 8774.4, 12.7, 6.2, 10.8], [133.1, 8764.8, 17.5, 7.9, 11.5]]) wing(m, ...r, null, small);
  land(m); const wall = { high: 2.3, thick: 0.6, skin: "munWall" };
  fence(m, [[152, 8723.8], [144.6, 8721.9], [139, 8745], [128.4, 8801], [147.5, 8795.4], [172, 8801.6], [199, 8808.2]], wall); fence(m, [[165.7, 8727.6], [180.4, 8727.4]], wall); fence(m, [[195.2, 8731], [220.4, 8737], [213.8, 8767]], wall);
  // 신삼문 안쪽의 은행나무 둘, 측백나무와 회화나무, 소나무
  for (const [x, y, h, k] of [[173, 8733, 21, 2], [203.5, 8737.5, 23, 2], [195, 8761.5, 17, 0], [176.5, 8744, 11, 3], [167, 8748, 12, 3], [173.8, 8763, 13, 3], [196.6, 8769.4, 10, 3], [163, 8737, 14, 4], [148, 8786, 11, 3]]) m.tree(x, y, h, k);
}

// ── 명륜당: 높은 가운데 집과 낮은 두 날개, 마당의 큰 은행나무, 유생이 살던 동재와 서재 ──
export function myeongnyundang(m) {
  const T = 13.2; put(m, 156.1, 8865.1, T, 18, 13); level(m, 0, -19, 0.12); const at = m.base, F = 1.5;
  const front = rect(-11.4, -15.6, 11.8, -4), low = rect(-24.4, -7.2, 24.6, 6.6); m.ring(low, -3, F - 0.5, "gidan"); m.cap(low, F - 0.5, "paving"); m.solid(low, F - 0.5); m.deck(low, F - 0.5); m.ring(front, -3, F, "gidan"); m.cap(front, F, "paving"); m.solid(front, F); m.deck(front, F);
  if (near(m)) { stairs(m, -4.2, 3.4, -15.6, -18.8, F, { cheek: 0 }); for (const s of [-1, 1]) stairs(m, s * 18 - 1.6, s * 18 + 1.6, -7.2, -9.2, F - 0.5, { cheek: 0 }); }
  // 날개 둘: 안쪽 끝은 가운데 집 속으로 들어간다
  for (const [x, y, t, s] of [[140.7, 8862, 13.6, 1], [171.2, 8869.5, 13.7, -1]]) {
    put(m, ...from(x, y, t)([s * 0.8, 0]), t, 14.4, 9.9); m.base = at + F - 0.5; hall(m, { w: 11.6, d: 7.1, nx: 4, ny: 2, foot: 0.45, apron: 0.5, tall: 2.95, bracket: 0.12, eave: 1.4, rise: 2.8, lift: 0.6, steps: [], faces: { 0: null, 1: "danBoard", 2: "danSash", 3: "danBoard" } });
    const e = -s * 5.8, f = -s * 2.9, [p, q] = s > 0 ? [e, f] : [f, e]; m.wall([p, -3.5], [q, -3.5], 0.45, 2.7, "danDoor", { blank: true }); const [u, v] = s > 0 ? [f, 5.8] : [-5.8, f]; m.wall([u, -1.2], [v, -1.2], 0.45, 3.4, "munSash", { blank: true }); if (near(m)) { const side = s > 0 ? [[f, -3.5], [f, -1.2]] : [[f, -1.2], [f, -3.5]]; m.wall(...side, 0.45, 3.4, "danBoard", { blank: true, dim: 0.2 }); m.cap(rect(u, -3.5, v, -1.2), 2.72, "danBeam", { down: true, dim: 0.35 }); }
  }
  put(m, 156.1, 8865.1, T, 18, 13); m.base = at + F; hall(m, { w: 14.7, d: 9.9, nx: 3, ny: 3, foot: 0.45, apron: 0.7, tall: 4, bracket: 0.35, eave: 1.7, roof: "matbae", rise: 4, lift: 0.3, big: 0.9, r: 0.3, ...royal, title: "堂倫明", titleWide: 3.2, titleAt: 3.2, steps: [0], faces: { 0: null, 1: "danBoard", 2: "danSash", 3: "danBoard" } });
  m.wall([-7.3, -1.6], [7.3, -1.6], 0.45, 3.7, "munSash", { blank: true }); m.wash([-7.3, -1.75], [7.3, -1.75], 0.45, 3.7, "warm", { power: 0.06 }); if (near(m)) { m.wall([7.25, -1.6], [7.25, -4.9], 0.45, 3.7, "danBoard", { blank: true, dim: 0.2 }); m.wall([-7.25, -4.9], [-7.25, -1.6], 0.45, 3.7, "danBoard", { blank: true, dim: 0.2 }); m.cap(rect(-7.3, -4.95, 7.3, -1.6), 3.68, "danBeam", { down: true, dim: 0.35 }); }
  if (!m.lod) for (let i = 0; i < 3; i++) { const a = -7.35 + i * 4.9; for (const h of [0.75, 1.2]) m.rod([a + 0.3, -4.95, h], [a + 4.6, -4.95, h], 0.05, REDWOOD, { sides: 4 }); }
  if (near(m)) { m.box(-8.6, -14.6, 0.6, 0.28, 0, 1.25, ROCK); }
  // 동재와 서재: 바깥쪽에 툇마루가 달린 긴 기숙사
  const long = { foot: 0.7, tall: 2.8, eave: 1.2, wall: "danLime", door: "hanokSash", bay: 3.2 }; wing(m, 193.1, 8837.5, 57.2, 9.3, -75.67, 2, long); wing(m, 134.3, 8825.7, 53.6, 9.2, -77.82, 0, long);
  // 돌로 두른 터에 선 은행나무 둘. 하나는 나라에서 지키는 오백 살 나무다
  put(m, 170, 8823, T, 1, 1); level(m, 0, 0); for (const [a, b, r] of [[-6.2, 0.4, 4.4], [6.4, 1.4, 4]]) { const g = m.foot(a, b); if (near(m)) m.lathe(a, b, [[r, g - 0.6], [r, g + 0.4], [r - 0.45, g + 0.4], [r - 0.45, g + 0.22], [0, g + 0.3]], ROCK, { n: m.lod ? 10 : 20 }); }
  if (!m.lod) { const g = 0.5; for (const [p, q] of [[[-12.4, -5.6], [12, -5.6]], [[12, -5.6], [12, 7]], [[12, 7], [-12.4, 7]], [[-12.4, 7], [-12.4, -5.6]]]) for (let i = 0; i < 8; i++) { const u = [p[0] + ((q[0] - p[0]) * i) / 8, p[1] + ((q[1] - p[1]) * i) / 8], v = [p[0] + ((q[0] - p[0]) * (i + 1)) / 8, p[1] + ((q[1] - p[1]) * (i + 1)) / 8], k = m.foot(...u), n = m.foot(...v); m.rod([...u, k - 0.2], [...u, k + 0.85], 0.06, REDWOOD, { sides: 4 }); for (const h of [g - 0.05, g + 0.25]) m.rod([...u, k + h], [...v, n + h], 0.035, REDWOOD, { sides: 4 }); } }
  land(m); for (const [x, y, h, k] of [[163.9, 8822, 26, 2], [175.9, 8825.9, 23, 2], [150, 8846, 13, 0], [180.5, 8851, 12, 4], [147, 8818, 12, 4], [185, 8815, 11, 4], [152, 8886, 13, 0], [143, 8878, 11, 4]]) m.tree(x, y, h, k);
  fence(m, [[126.6, 8803], [121.4, 8852], [128, 8871]], { high: 2.2, thick: 0.6, skin: "munWall" });
}
// ── 명륜당 동쪽과 뒤쪽의 집들: 진사식당, 향관청, 책을 두던 존경각, 활을 두던 육일각 ──
export function hyanggwancheong(m) {
  const lime = { wall: "munWall", door: "hanokSash", foot: 0.4, tall: 2.7, eave: 0.9 }, dine = from(212, 8847.5, -75.89); for (const [a, b, w, d, t, side] of [[0, -5.2, 38.2, 6, 0, 2], [0, 5.2, 38.2, 6, 0, 0], [-16.4, 0, 6.4, 5.6, 90, null], [16.4, 0, 6.4, 5.6, 90, null]]) wing(m, ...dine([a, b]), w, d, -75.89 + t, side, lime);
  wing(m, 230.8, 8855.5, 62.6, 8.6, -78.25, 2, lime); house(m, 201.6, 8869.4, 12.9, 18.4, 8.2, { nx: 5, ny: 2, foot: 0.7, tall: 3, bracket: 0.1, eave: 1.5, rise: 2.7, lift: 0.5, faces: { 0: null } }); m.wall([-7.7, -0.6], [7.7, -0.6], 0.7, 3.7, "munSash", { blank: true }); wing(m, 208.6, 8876.2, 8.4, 5.2, 102.9, null, lime);
  house(m, 166.3, 8887.3, 11.4, 14.6, 9.6, { nx: 3, ny: 2, foot: 0.7, tall: 3.1, bracket: 0.1, eave: 1.4, roof: "matbae", rise: 2.8, lift: 0.2, title: "閣經尊", titleWide: 2, board: CREAM, ink: INK }); house(m, 194.9, 8885.5, 13.2, 14, 8.2, { nx: 4, ny: 2, foot: 0.6, tall: 2.9, bracket: 0.1, eave: 1.3, rise: 2.4, lift: 0.4 });
  for (const r of [[208.2, 8898, 14, 7, 12.1], [178.2, 8890.9, 8.2, 7.6, -79.6], [189, 8907.1, 12.8, 6.2, -81.8], [169.8, 8904.8, 12, 7, -83.8]]) wing(m, ...r, null, lime);
}

// ── 마로니에공원의 붉은 벽돌집 둘(김수근, 1979~1981) ──
const COPING = paint("#3E2C27"), NICHE = paint("#7A4032", MADE.brick), PITCH = paint("#1D1C1C");
const coping = (m, ring, h) => { if (near(m)) { const r = inset(ring, -0.07); m.ring(r, h - 0.16, h + 0.06, COPING); m.cap(r, h + 0.06, COPING, { holes: [inset(ring, 0.3)] }); } };
// 벽돌 덩어리 하나: 벽, 지붕, 검은 갓
const brick = (m, ring, h, skin = "arkoBrick") => { m.ring(ring, -4, h, skin); m.cap(ring, h - (near(m) ? 0.5 : 0), "arkoRoof"); if (near(m)) { const r = inset(ring, 0.3); m.ring([...r].reverse(), h - 0.5, h, "arkoPlain"); coping(m, ring, h); } m.solid(ring, h); };
// 세로로 길쭉한 작은 구멍 n개
const slits = (m, p, q, s, h, n = 3, tall = 0.85) => { if (!m.lod) for (let i = 0; i < n; i++) pane(m, p, q, s + i * 0.42, s + i * 0.42 + 0.16, h, h + tall, PITCH, 0.03); };
// 벽을 비스듬히 파고 들어간 창. 위쪽은 벽돌을 층층이 내밀어 처마를 이룬다
function niche(m, p, q, s, e, low, high, glass, slope = 1.5) {
  if (!near(m)) return; const a = upon(p, q, s, 0.04), b = upon(p, q, e, 0.04), c = upon(p, q, s, 0.22), d = upon(p, q, e, 0.22);
  m.wall(a, b, low, high - slope, "arkoGlass"); if (glass) m.wall(upon(p, q, s, 0.05), upon(p, q, e, 0.05), low, low + glass, NICHE);
  const n = m.lod ? 1 : 5; for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, k = high - slope + slope * u, o = 0.05 + 0.4 * v; m.wall(upon(p, q, s, o), upon(p, q, e, o), k, k + slope / n, NICHE); m.cap([a, upon(p, q, s, o), upon(p, q, e, o), b], k, PITCH, { down: true }); }
  for (const [f, g] of [[a, c], [d, b]]) m.wall(f, g, low, high, NICHE), m.wall(g, f, low, high, NICHE);
  m.wall(upon(p, q, s - 0.18, 0.22), c, low - 0.2, high, "arkoPlain"); m.wall(d, upon(p, q, e + 0.18, 0.22), low - 0.2, high, "arkoPlain"); m.cap([upon(p, q, s - 0.18, 0), upon(p, q, s - 0.18, 0.46), upon(p, q, e + 0.18, 0.46), upon(p, q, e + 0.18, 0)], high, NICHE);
}
export function arkotheater(m) {
  put(m, 792.5, 8309, -45, 40, 40); level(m, -19, -31); const at = m.base; // 비스듬히 앉은 무대 탑과 그 옆
  const fly = rect(-19.8, 9.3, 4.7, 23.9); m.ring(fly, -4, 21, "arkoPlain"); m.cap(fly, 20.4, "deckRoof"); m.solid(fly, 21); coping(m, fly, 21); if (near(m)) { m.box(-12, 16, 3, 2, 20.4, 22, "louver", { roof: "roof" }); m.box(-1, 18, 4, 3, 20.4, 22.4, "louver", { roof: "roof" }); }
  brick(m, [[4.7, 2.5], [17.4, -9], [28, 4], [17.5, 23.9], [4.7, 23.9]], 12.4);
  put(m, 792.5, 8309, 0, 40, 40); m.base = at;
  // 공연장의 비탈진 지붕
  const seat = [[-21.4, -3], [1, -5], [3, 5], [-7, 14.6], [-21.4, 14.6]], tall = (a) => 12.7 + (a + 21.4) * 0.19; seat.forEach((p, i) => { const q = seat[(i + 1) % 5]; m.wall(p, q, 4, tall(p[0]), "arkoPlain", { highB: tall(q[0]) }); }); m.plate(seat.map((p) => [...p, tall(p[0]) - 0.02]), "arkoRoof"); m.solid(seat, 16);
  if (near(m)) { const [p, q] = seat; m.wall(upon(p, q, 0, 0.06), upon(p, q, long(p, q), 0.06), tall(p[0]) - 0.16, tall(p[0]) + 0.06, COPING, { lowB: tall(q[0]) - 0.16, highB: tall(q[0]) + 0.06 }); slits(m, p, q, 3, 11.9); slits(m, p, q, 6.6, 12.5); }
  // 서쪽의 높은 벽돌 탑, 양철 지붕, 우묵한 현관
  const west = [[-33.5, -13.2], [-29.4, -13.2], [-29.4, -1], [-33.4, -1]]; brick(m, west, 14.6); const shed = rect(-34.4, -1, -21.6, 16.2); m.ring(shed, -4, 9.4, "arkoPlain"); m.solid(shed, 10); m.cap(shed, 9.35, "arkoRoof"); for (let i = 0; i < 3; i++) m.vault([-32.2 + i * 4.2, -0.9], [-32.2 + i * 4.2, 16.1], 4.1, 9.4, 1.3, "arkoTin", { n: near(m) ? 6 : 3, ends: "arkoTin" });
  brick(m, rect(-29.4, -7.7, -21.3, -1), 8.9);
  // 한 단씩 앞으로 나오며 높아지는 세 칸과 맨 앞의 뱃머리
  const steps = [[-21.3, -11, -17.9, 10.4], [-17.9, -14.9, -14.3, 11.3], [-14.3, -18.4, -10.7, 12.2]];
  for (const [a0, b, a1, h] of steps) { const r = rect(a0, b, a1, 3); brick(m, r, h); const s0 = 0.62, s1 = a1 - a0 - 0.62; niche(m, r[0], r[1], s0, s1, 5.1, 8.6, 0, 1.5); niche(m, r[0], r[1], s0, s1, 0.9, 3.7, 0, 0.5); }
  const prow = [[-10.7, -23.1], [-6.2, -23.4], [-6.1, 3], [-10.7, 3]]; brick(m, prow, 15.8); m.sign("아르코예술극장", -8.45, -23.26, 14.35, -90, 0.8, { ink: "#F1EDE4", glow: 1.4, most: 4.1 });
  // 동쪽: 낮은 유리문과 창, 다시 솟는 두 벽
  const mid = rect(-6.1, -20.8, 0.8, 4), low = rect(0.8, -19, 14.6, 4), k1 = rect(14.6, -24.3, 20.2, 4.6), k2 = rect(20.2, -26, 24.3, -2), k3 = rect(24.3, -24.6, 29.4, 4.6); brick(m, mid, 13.6); brick(m, low, 9.6); brick(m, k1, 12.8); brick(m, k2, 14.4); brick(m, k3, 10.8);
  if (near(m)) {
    pane(m, mid[0], mid[1], 0.7, 6.1, 0.35, 3.3, "arkoGlass"); for (let i = 0; i < 3; i++) { niche(m, low[0], low[1], 1.6 + i * 4.2, 4 + i * 4.2, 5, 7.9, 0, 0.9); niche(m, low[0], low[1], 1.6 + i * 4.2, 4 + i * 4.2, 0.7, 3.4, 0, 0.4); } slits(m, mid[0], mid[1], 1, 12); slits(m, mid[0], mid[1], 3.4, 12); slits(m, mid[0], mid[1], 1, 6); slits(m, mid[0], mid[1], 3.4, 6); slits(m, k1[0], k1[1], 2, 10.6); slits(m, k3[0], k3[1], 1.6, 8.4); slits(m, west[0], west[1], 1.2, 12.4, 4); slits(m, k3[1], k3[2], 6, 8); slits(m, k3[1], k3[2], 14, 8);
    // 벽돌 현관에 얹은 검은 차양과 둥근 계단
    const booth = rect(-25.8, -21.9, -22.2, -14.6); m.ring(booth, -1, 3.4, "arkoPlain"); m.solid(booth, 4.3); pane(m, booth[0], booth[1], 2, 3.2, 0.5, 2.8, "arkoGlass"); pane(m, booth[1], booth[2], 2, 6, 0.5, 2.8, "arkoGlass"); m.prism(rect(-26.4, -23, -21.5, -7.7), 3.4, 4.3, PITCH, PITCH, { under: PITCH }); m.sign("아르코예술극장", -23.9, -23, 4.4, -90, 0.85, { ink: "#E9E4DA", glow: 1.4, most: 4.8, out: 0.08 }); m.sign("Arko Arts Theater", -23.9, -23, 3.68, -90, 0.3, { ink: "#D8D3C8", glow: 1.2, most: 4 });
    for (let i = 0; i < 3; i++) { const r = 8.4 - i * 1.3; m.lathe(-24.6, -17, [[r, -1], [r, 0.16 * (i + 1)], [0, 0.16 * (i + 1) + 0.01]], "gidan", { from: 165, to: 330, n: m.lod ? 8 : 20 }); }
    // 공원 쪽으로 낮게 두른 벽돌 턱
    for (const [p, q, h] of [[[-20.6, -16.4], [-12.2, -24], 0.8], [[-12.2, -24], [-10.6, -24.2], 0.8], [[-6, -23.4], [0.6, -23.4], 0.75], [[1, -21.6], [14, -21.6], 0.6]]) { const o = out(p, q, 0.35), r = [p, q, shift(q, [-o[0], -o[1]]), shift(p, [-o[0], -o[1]])]; m.prism(r, -1, h, "arkoPlain", NICHE); m.solid(r, h); }
    m.pool(-24, -25, 9, 0.8); m.pool(-2, -24, 8, 0.6);
  }
}
export function arkomuseum(m) {
  put(m, 814.5, 8235.5, 269.48, 60, 14); level(m, -6, -10); // a는 남쪽, -b가 공원이다
  const H = 11.2, north = rect(-33.9, -5.2, -12, 9), knot = rect(-1.3, -5.2, 3, 9), south = rect(3, -8.4, 33.2, 7), tower = rect(27.4, -8.55, 33.35, 7.1), over = rect(-12, -5.2, -1.3, 9), look = (i) => (i === 0 || i === 2 ? "arkoWindow" : "arkoBrick");
  m.ring(north, -3, 0, "arkoPlain"); m.ring(north, 0, H, "arkoWindow", (i) => ({ skin: look(i) })); m.cap(north, H - 0.4, "deckRoof"); m.solid(north, H);
  m.ring(knot, -3, H, "arkoBrick"); m.cap(knot, H - 0.4, "deckRoof"); m.solid(knot, H); m.ring(south, -3, 11.3, "arkoBrick"); m.cap(south, 10.8, "deckRoof"); m.solid(south, 11); m.ring(tower, -3, 13.8, "arkoPlain"); m.cap(tower, 13.3, "deckRoof"); coping(m, tower, 13.8);
  // 가운데는 땅을 비워 공원과 낙산 쪽 골목을 잇는다
  m.wall(over[0], over[1], 5.9, H, "arkoWindow", { m: 1, v: 0.9 }); m.wall(over[2], over[3], 3.3, H, "arkoWindow", { m: 2 }); m.cap(over, H - 0.4, "deckRoof"); m.cap(over, 3.3, NICHE, { down: true, dim: 0.35 }); m.wall([-12, -2.6], [-1.3, -2.6], 3.3, 5.9, "arkoGlass"); m.cap(rect(-12, -5.2, -1.3, -2.6), 5.9, PITCH, { down: true }); m.cap(rect(-12, -5.2, -1.3, -2.6), 3.75, "paving"); m.wall([-12, -5.2], [-1.3, -5.2], 3.3, 3.85, "arkoPlain"); coping(m, rect(-33.9, -5.2, 3, 9), H);
  if (!near(m)) return;
  for (const [p, q] of [[[-12, -5.15], [-1.3, -5.15]]]) { m.wall(p, q, 3.85, 4.75, "clear"); m.rod([...p, 4.78], [...q, 4.78], 0.05, STEEL); } for (const a of [-11.6, -1.7]) m.box(a, 1, 0.5, 1.2, -1, 3.3, "arkoPlain"); m.box(-9.6, 3.2, 4.6, 6, -0.5, 3.3, "arkoGlass"); m.solid(rect(-12, 0.2, -7.3, 6.2), 3.3);
  for (let i = 0; i < 3; i++) m.box(-6.65, -5.4 - i * 0.4, 10.6, 0.4 + 0.01, -0.5, 0.45 - i * 0.15, "gidan"); m.cap(rect(-12, -5.2, -1.3, 9), 0.46, "gidan"); m.deck(rect(-12, -6.4, -1.3, 9), 0.46);
  niche(m, knot[0], knot[1], 1.3, 2.7, 4.6, 6.6, 0, 0.5); niche(m, knot[0], knot[1], 1.3, 2.7, 0.9, 2.8, 0, 0.4); niche(m, tower[0], tower[1], 1.4, 2.9, 5.2, 9.4, 0, 0.4); slits(m, south[0], south[1], 3, 8.6, 4); slits(m, south[0], south[1], 21, 8.6, 4);
  // 남쪽 벽 앞으로 오르는 비탈길의 담
  { const p = [4.6, -11.2], q = [33.4, -11.2], h = [0.55, 3.7]; m.wall(p, q, -3, h[0], "arkoPlain", { highB: h[1] }); m.wall(q, [33.4, -8.4], -3, h[1], "arkoPlain"); m.wall([4.6, -8.4], p, -3, h[0], "arkoPlain"); m.plate([[...p, h[0]], [...q, h[1]], [33.4, -8.4, h[1]], [4.6, -8.4, h[0]]], NICHE); m.solid([p, q, [33.4, -8.4], [4.6, -8.4]], 2.4); }
  m.box(-23.5, -8.2, 20.6, 0.35, -1, 0.75, "arkoPlain", { roof: NICHE }); m.solid(rect(-33.8, -8.4, -13.2, -8), 0.75);
  // 옥상의 유리 천창과 기계실
  m.box(-6, 3.5, 9, 6, H - 0.4, 13.4, "arkoGlass", { roof: "deckRoof" }); m.box(18, 1, 12, 7, 10.8, 12, "arkoTin", { roof: "roofGreen" }); m.box(-24, 4, 7, 4, H - 0.4, 12.4, "louver", { roof: "roof" });
  m.sign("아르코미술관", -3.4, -5.2, 9.75, -90, 0.95, { ink: "#F1EDE4", glow: 1.4, most: 6.4 }); m.sign("Arko Art Center", -3.4, -5.2, 9.1, -90, 0.5, { ink: "#F1EDE4", glow: 1.4, most: 6 }); m.pool(-6.6, -8, 9, 0.8);
}

// ── 세운상가(김수근, 1968): 흰 틀에 붉은 벽돌을 채운 계단꼴 머리, 유리 승강기탑, 양옆의 보행 데크와 다시세운광장 ──
const TARMAC = "oldRoad", CONCRETE = paint("#B9B4A8", MADE.concrete), FRAME = paint("#2B2E30", MADE.metal), AWNINGS = ["#4F6F8C", "#6B7F75", "#8A5A48", "#5B6E86"].map((h) => paint(h));
// 땅을 따라 깐 길. line [[a, b], ...]의 양옆으로 half만큼
const street = (m, line, half, skin, lift = 0.07) => { const side = (k) => line.map((p, i) => { const [x, y] = out(line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)], k), q = [p[0] + x, p[1] + y]; return [...q, m.foot(...q) + lift]; }), [l, r] = [side(-half), side(half)]; for (let i = 0; i + 1 < line.length; i++) m.plate([r[i], r[i + 1], l[i + 1], l[i]], skin); };
const upright = (m, text, a, b, h, face, tall, more) => [...text].forEach((c, i) => m.sign(c, a, b, h - (i + 1) * tall * 1.18, face, tall, { most: tall * 1.3, ...more })); // 위에서 아래로 쓴 글
export function sewoon(m) {
  put(m, 108.7, 6993.1, 185.96, 29, 104); level(m, 0, -58, 0.05); const D = 5.2, T = 14.6, R = 29; // a는 서쪽, -b가 종로 쪽 광장이다
  const low = rect(-14.5, -49, 14.5, 54), high = rect(-12.3, -46, 12.3, 44); m.ring(low, -3, 0, "seunPlain"); m.ring(low, 0, D, "seunShop"); m.ring(low, D, T, "seunSide", (i) => (i ? {} : { skin: "seunPlain" })); m.cap(low, T, "paving"); m.solid(low, T); m.ring(high, T, R, "seunSide", (i) => (i ? { m: 4 } : { skin: "seunPlain" })); m.cap(high, R - 0.9, "deckRoof"); m.ring([...high].reverse(), R - 0.9, R, "seunPlain"); m.solid(high, R);
  // 가운데의 간판 기둥: 검은 가로살 두 줄 사이에 세로로 쓴 이름, 넓은 모자
  m.box(0.45, -47.4, 4.5, 3, 16, R + 0.9, "seunPlain"); m.box(0.35, -47.4, 8.1, 7.2, R + 0.8, R + 1.9, "seunPlain", { under: CONCRETE });
  // 앞면 한가운데의 흰 문틀과 큰 유리
  const gate = rect(-6, -50.8, 7, -46); m.ring(gate, D, 18.4, "seunPlain"); m.cap(gate, 18.4, "paving");
  // 승강기탑과 옥상으로 건너가는 다리
  const lift = rect(-10.4, -54.8, -6.6, -51); m.ring(lift, -1, 36.4, "seunLift"); m.cap(lift, 36.4, FRAME); m.solid(lift, 36);
  // 데크: 앞과 양옆
  const decks = [rect(-22.5, -56, 22.5, -49), rect(-22.5, -49, -14.5, 60), rect(14.5, -49, 22.5, 60)]; for (const q of decks) { m.cap(q, D, "paving"); m.cap(q, D - 0.75, CONCRETE, { down: true, dim: 0.35 }); m.deck(q, D); }
  const rim = [[-22.5, 60], [-22.5, -56], [22.5, -56], [22.5, 60]]; for (let i = 0; i < 3; i++) m.wall(rim[i], rim[i + 1], D - 0.75, D, CONCRETE);
  if (!near(m)) return;
  m.wall([-14.5, 60], [-22.5, 60], D - 0.75, D, CONCRETE); m.wall([22.5, 60], [14.5, 60], D - 0.75, D, CONCRETE);
  for (const [h0, h1, a0, a1] of [[21.3, 23.7, -11.6, -4.6], [18.2, 20.5, -11.6, -4.6], [15.1, 17.4, -11.6, -4.6], [21.3, 23.7, 5.4, 11.6], [18.2, 20.5, 5.4, 11.6], [15.1, 17.4, 7.6, 11.6]]) pane(m, high[0], high[1], a0 + 12.3, a1 + 12.3, h0, h1, "seunBrick", 0.06);
  for (const h of [18.4, 21.4]) for (const a of [-4.1, 3.1]) pane(m, high[0], high[1], a + 12.3, a + 14, h, h + 2.1, "seunGlass", 0.07);
  for (const [h0, h1, a0, a1] of [[8.7, 11.9, -13.6, -6.6], [8.7, 11.9, 7.4, 13.6], [5.3, 7.6, 7.4, 13.6], [5.3, 7.6, -13.6, -6.6]]) pane(m, low[0], low[1], a0 + 14.5, a1 + 14.5, h0, h1, h0 > 6 ? "seunBrick" : "seunGlass", 0.06);
  for (const [h0, h1] of [[13, 15.9], [8.8, 12], [5.3, 7.9]]) pane(m, gate[0], gate[1], 1, 12, h0, h1, "seunGlass", 0.06);
  m.box(0.5, -51.2, 13.6, 0.8, 16.5, 18.3, FRAME); m.sign("Makercity Sewoon", 0.5, -51.6, 16.95, -90, 1, { ink: "#E8E8E4", glow: 2, most: 12 });
  for (const a of [-1.25, 2.15]) pane(m, [-1.8, -48.9], [2.7, -48.9], a + 1.35, a + 2.25, 18.6, R + 0.6, "louver", 0.06); m.box(0.45, -49.05, 2.1, 0.3, 21.6, R + 0.5, paint("#4C4152", 0.05)); upright(m, "세운전자상가", 0.45, -49.3, R + 0.2, -90, 1.02, { ink: "#EDEAE2", glow: 2.2 });
  for (const s of [-1, 1]) m.plate([[0.35 + s * 2.3, -48.9, 25.6], [0.35 + s * 4, -51, R + 0.8], [0.35 + s * 4, -44, R + 0.8], [0.35 + s * 2.3, -46, 25.6]], CONCRETE, { both: true });
  // 넓게 벌어진 테라스와 화분, 유리 난간
  { const w = [[-14.5, -36], [-14.5, -49], [14.5, -49], [14.5, -36]], o = [[-16.4, -36], [-16.4, -50.8], [16.4, -50.8], [16.4, -36]]; for (let i = 0; i < 3; i++) { m.plate([[...w[i], T - 1.6], [...w[i + 1], T - 1.6], [...o[i + 1], T - 0.7], [...o[i], T - 0.7]], CONCRETE); m.wall(o[i], o[i + 1], T - 0.7, T + 0.15, "seunPlain"); m.wall(shift(o[i], [0, 0.05]), shift(o[i + 1], [0, 0.05]), T + 0.15, T + 1.05, "clear"); } m.cap([o[1], o[2], o[3], [14.4, -36], [14.4, -46], [-14.4, -46], [-14.4, -36], o[0]], T + 0.03, "paving"); for (const [a, b, h] of [[-13.6, -48.6, 2.4], [8.6, -49, 1.9], [13.4, -48.4, 2.6], [14.6, -42, 2.2], [-14.6, -41, 2.2]]) m.box(a, b, 1.6, 1.1, T, T + 0.6, CONCRETE), m.tree(a, b, h, 4, T + 0.5); }
  m.box(-8.5, -49, 2.6, 4.2, R - 0.3, R + 2.2, CONCRETE); m.ring(rect(-12.2, -45.9, 12.2, -28), R, R + 1.05, "clear", (i) => (i === 2 ? null : {})); m.cap(rect(-11.6, -45.2, 11.6, -28), R - 0.8, "deckWood");
  // 옥상의 둥근 천창 둘과 냉방기
  for (const [p, q] of [[-24, 2], [8, 38]]) m.vault([0, p], [0, q], 6.4, R - 0.5, 1.9, "seunVault", { n: m.lod ? 4 : 8, ends: "seunPlain" }); plant(m, R - 0.9, [[0, 5, 8, 3.4, 3.4, "seunPlain"], ...(m.lod ? [] : Array.from({ length: 16 }, (_, i) => [i % 2 ? 7 : -7, -22 + (i >> 1) * 8, 3, 1.4, 1.5, "louver"]))]);
  // 데크의 난간과 기둥, 바깥쪽의 지붕 덮인 길
  for (let i = 0; i < 3; i++) { const p = rim[i], q = rim[i + 1], l = long(p, q), d = out(p, q, -0.12), hole = i === 1 ? [[0, 7.3], [11.3, 37.9], [42.5, 45]] : [[0, l]]; for (const [s, e] of hole) { const u = shift(mix(p, q, s / l), d), v = shift(mix(p, q, e / l), d); m.wall(u, v, D, D + 1.1, "clear"); m.rod([...u, D + 1.12], [...v, D + 1.12], 0.045, STEEL, { sides: 4 }); m.fence(u, v, D, D + 1.2); } }
  for (const s of [-1, 1]) { const n = m.lod ? 7 : 14; for (let i = 0; i < n; i++) { const b = -48 + (i * 106) / (n - 1); m.box(s * 21.8, b, 0.7, 0.9, -1, D - 0.7, CONCRETE); m.posts.push([...m.at([s * 21.8, b]), 0.5, D + m.base]); if (!m.lod) m.rod([s * 19.4, b, D], [s * 19.4, b, D + 3], 0.09, STEEL, { sides: 6 }); } m.box(s * 20.4, 5, 3.6, 106, D + 3, D + 3.22, "seunVault", { roof: "seunVault", under: STEEL }); street(m, [[s * 18.3, -47], [s * 18.3, 0], [s * 18.3, 58]], 3.6, TARMAC); if (!m.lod) for (let i = 0; i < 6; i++) m.pool(s * 18, -40 + i * 18, 8, 0.5); }
  for (const a of [-18, -9, 9, 18]) { m.box(a, -55.2, 0.8, 0.8, -1, D - 0.7, CONCRETE); m.posts.push([...m.at([a, -55.2]), 0.5, D + m.base]); } stairs(m, 15.4, 20, -56, -66, D, { cheek: 0.3 }); stairs(m, -15.2, -11.2, -56, -66, D, { cheek: 0.3 });
  // 데크에 늘어선 가게의 차양과 벽에 매단 냉방기
  if (!m.lod) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const b = -42 + i * 8, a = s * 14.55, e = s * 16, p = s > 0 ? [[a, b, D + 3], [e, b, D + 2.45], [e, b + 5, D + 2.45], [a, b + 5, D + 3]] : [[a, b + 5, D + 3], [e, b + 5, D + 2.45], [e, b, D + 2.45], [a, b, D + 3]]; m.plate(p, AWNINGS[(i * 3 + (s > 0 ? 1 : 0)) % 4], { both: true }); for (let k = 0; k < 2; k++) { const h = [T + 1.1, T + 4.4, T + 7.7][(i + k) % 3], c = b + 1.2 + k * 3.3; if (c < 43) m.box(s * 12.65, c, 0.6, 0.95, h, h + 0.75, "seunPlain"); } }
  court(m, -12.5, -104, 17, -66.5, "paving", { lift: 0.1 }); m.sign("세운상가", 0.5, 54, 12, 90, 1.2, { ink: "#4B4E50", glow: 0.6 });
}

// ── 낙원악기상가(1969): 삼일대로 위에 기둥으로 떠 있는 상가와 그 위의 아파트. 찻길은 건물 밑을 지난다 ──
const LANE = paint("#C9C6BB", 0.05), AMBER = paint("#B08A3C", 0.05), SIGNBLUE = paint("#2F5273", 0.08), PURPLE = paint("#4C3D63", 0.08), ORANGE = paint("#99523A", 0.05);
export function nakwon(m) {
  put(m, -540.5, 7375.2, 85.17, 160, 30); level(m, -55, 8); const U = 6.2; // a는 북쪽(안국역), b는 서쪽(인사동)
  const south = rect(-83.5, -5.5, -45, 24.6), front = rect(-85.6, 1.6, -60, 17.7), mall = [[-45, -6.7], [-27.5, -6.7], [-21.3, -19.2], [-16.8, -21.9], [24.5, -21.9], [38.1, -16.5], [40, 20.9], [25.6, 22.7], [-0.8, 23.8], [-45, 23.8]], east = [[-16.8, -21.9], [-18.7, -53], [-3.1, -53.7], [22.4, -31.5], [24.5, -28.2], [24.5, -21.9]], north = [[38.1, -16.5], [53.4, -5.6], [84.4, 11.8], [70, 37.7], [38.5, 21.4]];
  const over = (ring, top, skin, side = () => ({})) => { m.ring(ring, U, top, skin, side); m.cap(ring, U, "nakUnder", { down: true, dim: 0.25 }); m.cap(ring, top - 0.8, "deckRoof"); if (near(m)) m.ring([...ring].reverse(), top - 0.8, top, "nakRib"); };
  over(south, 23, "nakStrip", () => ({ m: 3 })); over(front, 25.4, "nakRib"); over(mall, 21.4, "nakStrip", (i) => (i === 8 ? null : i === 0 ? null : { m: 3 })); over(east, 17.6, "nakStrip", (i) => (i === 5 ? null : { m: 2 })); over(north, 11, "nakRib");
  // 인사동 쪽 앞면: 살구색 가로띠를 두른 벽과 갈색 살창
  m.wall([-0.8, 23.8], [-45, 23.8], U, 21.4, "nakStripe"); const wide = rect(-24, 23, 9, 24.5); m.ring(wide, U + 0.2, 24.6, "nakStripe"); m.cap(wide, 24.6, "roof"); m.wall([-24, 23], [9, 23], 20.6, 24.6, "nakRib"); m.wall([16.5, 23.75], [9, 24.1], U, 23, "nakLouver");
  // 위층의 아파트: 6층부터 15층까지
  const flat = rect(-5.6, -24.6, 22.8, 20.9); m.ring(flat, 20.6, 52.4, "nakFlat", { v: 1.3 }); m.cap(flat, 51.4, "deckRoof"); if (near(m)) m.ring([...flat].reverse(), 51.4, 52.4, "nakRib"); m.box(9, 0, 9, 15, 51.4, 57.6, "nakPlain", { roof: "roof" }); m.box(11, 5, 5, 4.6, 57.4, 61, "nakPlain", { roof: "roof" });
  // 길가에 땅을 딛고 선 부분만 막힌다
  const feet = [rect(-81.5, 19.8, -29.5, 24.2), rect(-15, 14.2, 34, 22.4), [[-17.4, -13], [-17.6, -22], [-18.4, -52.6], [-3.2, -53.2], [22, -31.3], [23.6, -28], [23.6, -13]]]; feet.forEach((r, i) => { m.ring(r, -3, 0, "nakPlain"); m.ring(r, 0, U, i === 2 ? "nakMarket" : "nakShop"); m.solid(r, 21); });
  // 건물 밑의 찻길: 아스팔트와 차선, 기둥
  const road = [[-93, 8.7], [-83, 8.6], [-60, 6.4], [-35, 3.9], [-5.6, 1.4], [23, 0.6], [36, 3.2], [50, 9], [64, 15.6], [78, 23]]; street(m, road, 10.4, TARMAC); street(m, [[-22, 25.5], [-22, 12.4]], 4.4, TARMAC, 0.09); street(m, [[-22, -9.4], [-22.6, -30], [-23.5, -54]], 3.4, TARMAC, 0.09);
  if (near(m)) street(m, road, 0.12, AMBER, 0.12);
  const along = (s) => { let k = 0, l = 0; for (; k + 2 < road.length; k++) { l = long(road[k], road[k + 1]); if (s < l) break; s -= l; } return [mix(road[k], road[k + 1], Math.min(1, s / long(road[k], road[k + 1]))), out(road[k], road[k + 1], 1)]; };
  if (!m.lod) for (let i = 0; i < 17; i++) for (const k of [-5.4, 5.4]) { const [p, d] = along(4 + i * 10), [q] = along(8 + i * 10), o = [d[0] * k, d[1] * k]; street(m, [shift(p, o), shift(q, o)], 0.09, LANE, 0.12); }
  if (near(m)) for (let i = 0; i < 17; i++) { const [p, d] = along(12 + i * 10); for (const k of [-11.2, 0, 11.2]) { const [a, b] = shift(p, [d[0] * k, d[1] * k]); if ((Math.abs(a + 22) < 6 && k) || a > 76) continue; m.box(a, b, k ? 0.95 : 0.8, k ? 0.95 : 0.8, -1.5, U + 0.05, "nakPlain", { roof: null }); m.posts.push([...m.at([a, b]), 0.6, U + m.base]); } if (!m.lod) { for (const k of [-5.6, 5.6]) { const [a, b] = shift(p, [d[0] * k, d[1] * k]); m.box(a, b, 2.4, 0.3, U - 0.16, U - 0.04, paint("#E9E2CC", 1.6)); m.pool(a, b, 9, 0.9); } } }
  if (!near(m)) return;
  // 남쪽 앞면: 영화 간판 셋과 파란 간판
  const [P, Q] = front[3][0] < front[0][0] ? [front[3], front[2]] : [front[3], front[0]], w = long(P, Q); pane(m, P, Q, 0.1, w - 0.1, U + 0.25, U + 4, SIGNBLUE, 0.1); m.sign("낙원악기상가", -85.7, 9.65, U + 1.75, 180, 1.75, { ink: "#EEF0EC", glow: 2.4, most: 14 }); m.sign("지하시장", -85.7, 9.65, U + 0.5, 180, 0.95, { ink: "#EEF0EC", glow: 2.2, most: 8 });
  for (let i = 0; i < 3; i++) { pane(m, P, Q, 0.7 + i * 5.05, 5.3 + i * 5.05, 12, 18.4, STEEL, 0.1); pane(m, P, Q, 0.95 + i * 5.05, 5.05 + i * 5.05, 12.25, 18.15, "poster", 0.18); if (!m.lod) m.rod([-85.7, 17.7 - (3 + i * 5.05), 19.2], [-86.7, 17.7 - (3 + i * 5.05), 19.4], 0.06, STEEL, { sides: 4 }); }
  m.sign("허리우드클래식", -85.6, 13.6, 22.4, 180, 1, { ink: "#6B3B35", glow: 0.9, most: 8 }); pane(m, [-83.5, 24.6], [-83.5, -5.5], 0.2, 6.8, U + 0.3, U + 2.9, PURPLE, 0.12); m.sign("서울생활문화센터", -83.5, 21.1, U + 1.2, 180, 0.72, { ink: "#EDEAF1", glow: 2, most: 5.6, out: 0.22 });
  // 인사동 쪽: 이름, 주황 차양, 길을 건너는 다리와 양쪽 계단
  m.sign("낙원악기상가", -17.4, 24.5, 22.6, 90, 1.25, { ink: "#2E3F5C", glow: 1.4, most: 10 }); m.sign("Nakwon Music Mall", -17.4, 24.5, 21.8, 90, 0.62, { ink: "#33707A", glow: 1.2, most: 10 }); m.sign("nakwon.com", -7.6, 24.5, 22.5, 90, 0.95, { ink: "#9C3E33", glow: 1.2, most: 7 });
  m.box(-20.5, 25, 31, 1.4, 9.4, 10.8, ORANGE); const B0 = 24.9, B1 = 28.4, L = 5; for (const r of [rect(-36, B0, -8, B1)]) { m.cap(r, L, "paving"); m.ring(r, L - 0.9, L + 0.9, "nakPlain"); m.ring([...inset(r, 0.2)].reverse(), L, L + 0.9, "nakPlain"); m.cap(r, L - 0.9, "nakUnder", { down: true, dim: 0.3 }); m.deck(r, L); }
  for (const [p, q] of [[-36, -47], [-8, 3]]) { const s = Math.sign(q - p), n = m.lod ? 1 : 15; for (let i = 0; i < n; i++) { const x0 = p + ((q - p) * i) / n, x1 = p + ((q - p) * (i + 1)) / n, h = L * (1 - (i + 0.5) / n), r = rect(Math.min(x0, x1), B0, Math.max(x0, x1), B1); m.cap(r, h, "gidan"); if (!m.lod) { s > 0 ? m.wall([x0, B0], [x0, B1], h, h + L / n, "gidan") : m.wall([x0, B1], [x0, B0], h, h + L / n, "gidan"); m.deck(r, h); } } for (const b of [B0, B1]) m.plate([[p, b, L - 0.9], [q, b, -0.6], [q, b, 0.8], [p, b, L + 0.9]], "nakPlain", { both: true }); }
  for (const a of [-34.5, -9.5]) { m.box(a, 27.6, 0.8, 0.8, -1, L - 0.8, "nakPlain"); m.posts.push([...m.at([a, 27.6]), 0.5, L + m.base]); }
  // 지붕의 잔디 마당과 기계실
  const lawn = rect(-22, 4, -8, 19); m.cap(lawn, 20.95, "lawn"); m.ring(lawn, 20.6, 21.05, "nakPlain"); m.tree(-18, 8, 4.5, 4, 20.9); m.tree(-12, 15.5, 5, 0, 20.9); plant(m, 20.6, [[-33, 6, 9, 12, 3, "nakPlain"], [30, 5, 6, 9, 2.6, "louver"]]); plant(m, 22.2, [[-70, 20.5, 14, 4, 2, "louver"], [-54, 0, 9, 5, 2.4, "louver"]]); m.box(-64, 9.5, 36, 24, 22.2, 23.9, "nakTin", { roof: "nakTin" });
}

// ── 벽돌 예배당 둘: 약현성당(1892)과 정동제일교회(1897) ──
const PEWTER = paint("#7F91A1", MADE.wood), IVORY = paint("#DAD6CA", MADE.wood), DUSK = paint("#23282B"), PLINTH = paint("#A9A498", MADE.stone), ROOD = paint("#4B4F4E", MADE.metal);
const peak = (s0, s1, h, rise, n, k = 0.6) => Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i <= n ? i / n : 2 - i / n; return [s0 + ((s1 - s0) * i) / (n * 2), h + rise * (k > 0.5 ? u ** k : Math.sqrt(u * (2 - u)))]; }); // 아치의 등줄기. k가 0.5면 반원, 크면 뾰족하다
const onto = (m, p, q, pts, skin, d) => m.plate(pts.map(([s, h]) => [...upon(p, q, s, d), h]), skin); // 벽에 붙인 판. pts는 [벽을 따라 간 거리, 높이]
// 아치창 하나: 벽돌 테, 나무틀, 유리, 살. c는 가운데, w는 폭
function arched(m, p, q, c, w, low, spring, rise, { frame = IVORY, glass = "gothGlass", k = 0.6, bars = 1, trim = 0.13, hood = null, d = 0.05 } = {}) {
  const n = m.lod ? 2 : 4, one = (x, low0) => [[c - w / 2 - x, low0], [c + w / 2 + x, low0], ...peak(c - w / 2 - x, c + w / 2 + x, spring, rise + x, n, k).reverse()];
  if (hood && near(m)) onto(m, p, q, one(trim + 0.2, low - trim), hood, d); if (frame) onto(m, p, q, one(trim, low - trim), frame, d + 0.03); onto(m, p, q, one(0, low), glass, d + 0.06); if (m.lod || !frame) return;
  for (let i = 0; i < bars; i++) { const s = c + ((i + 1) / (bars + 1) - 0.5) * w; pane(m, p, q, s - 0.04, s + 0.04, low, spring + rise * 0.62, frame, d + 0.09); } if (bars) { pane(m, p, q, c - w / 2, c + w / 2, spring - 0.06, spring + 0.06, frame, d + 0.1); pane(m, p, q, c - w / 2, c + w / 2, (low + spring) / 2 - 0.04, (low + spring) / 2 + 0.04, frame, d + 0.1); pane(m, p, q, c - w / 2 - trim - 0.06, c + w / 2 + trim + 0.06, low - trim - 0.12, low - trim, PLINTH, d + 0.08); }
}
// 꽃잎 창
function rose(m, p, q, c, h, radius, petals, frame, glass, d = 0.05) {
  const n = m.lod ? 10 : 20; onto(m, p, q, circle(c, h, radius + 0.17, n), frame, d); onto(m, p, q, circle(c, h, radius, n), glass, d + 0.04); if (m.lod) return;
  for (let i = 0; i < petals; i++) { const u = (i / petals) * Math.PI * 2, x = Math.cos(u), y = Math.sin(u), w = 0.035; onto(m, p, q, [[c + x * 0.2 + y * w, h + y * 0.2 - x * w], [c + x * radius + y * w, h + y * radius - x * w], [c + x * radius - y * w, h + y * radius + x * w], [c + x * 0.2 - y * w, h + y * 0.2 + x * w]], frame, d + 0.07); } onto(m, p, q, circle(c, h, 0.24, 10), frame, d + 0.08);
}
// 박공지붕 한 채. p-q가 박공 쪽 벽이고 안쪽으로 deep만큼 뻗는다
function tent(m, p, q, deep, h, rise, skin, wall, { eave = 0.3, back = false, over = eave, both = false } = {}) {
  const l = long(p, q), e = (eave * rise) / (l / 2), f = (s, d, z) => [...upon(p, q, s, d), z], c = l / 2, top = h + rise;
  m.plate([f(-eave, over, h - e), f(c, over, top), f(c, -deep, top), f(-eave, -deep, h - e)], skin, { both }); m.plate([f(c, over, top), f(l + eave, over, h - e), f(l + eave, -deep, h - e), f(c, -deep, top)], skin, { both });
  if (wall) { m.plate([[...p, h], [...q, h], f(c, 0, top)], wall); if (back) m.plate([f(l, -deep, h), f(0, -deep, h), f(c, -deep, top)], wall); }
  if (near(m) && over) for (const s of [-1, 1]) { const x = s < 0 ? -eave : l + eave, u = f(x, over + 0.01, h - e), v = f(c, over + 0.01, top), w = [v[0], v[1], top - 0.22], z = [u[0], u[1], h - e - 0.22]; m.plate(s < 0 ? [z, w, v, u] : [w, z, u, v], skin); m.plate([f(x, over, h - e - 0.14), f(c, over, top - 0.14), f(c, 0, top - 0.14), f(x, 0, h - e - 0.14)], skin, { both: true, dim: 0.3 }); }
}
// 층층이 물러나는 버팀벽. steps [[높이, 벽에서 나온 길이], ...]
const buttress = (m, a, b, da, db, w, steps, skin) => { let low = -3; for (const [h, reach] of steps) { const c = [a + (da * reach) / 2, b + (db * reach) / 2]; m.box(...c, da ? reach : w, da ? w : reach, low, h, skin, { roof: PLINTH }); low = h; } };
export function yakhyeon(m) {
  put(m, -2343.9, 5864.2, 93.06, 13.4, 27); level(m, 0, -2, 0.1); const W = 6.6, F = -12.8, B = 12.1, H = 5.1, R = 9.9, S = "yakBrick", G = "yakRoof"; // a는 북쪽, -b가 동쪽의 정문이다
  const body = rect(-W, F, W, B), k = (R - H) / W; m.ring(body, -4, 0.45, "yakStone"); m.ring(body, 0.45, H, S); m.solid(body, 6.5);
  // 지붕 두 장과 앞뒤 박공벽. 앞벽은 지붕 위로 조금 솟는다
  for (const s of [-1, 1]) { const e = s * (W + 0.35), h = H - 0.35 * k; m.plate(s < 0 ? [[e, B + 0.1, h], [e, F + 0.3, h], [0, F + 0.3, R], [0, B + 0.1, R]] : [[e, F + 0.3, h], [e, B + 0.1, h], [0, B + 0.1, R], [0, F + 0.3, R]], G); if (near(m)) { s < 0 ? m.wall([e, B + 0.1], [e, F + 0.3], h - 0.2, h, G) : m.wall([e, F + 0.3], [e, B + 0.1], h - 0.2, h, G); m.plate([[s * W, F + 0.3, H - 0.25], [e, F + 0.3, h - 0.2], [e, B, h - 0.2], [s * W, B, H - 0.25]], S, { both: true, dim: 0.3 }); } }
  m.plate([[W, B, H], [-W, B, H], [0, B, R]], S); const up = 0.55; m.plate([[-W, F, H], [W, F, H], [W, F, H + up], [0, F, R + up], [-W, F, H + up]], S); m.plate([[W, F + 0.4, H], [-W, F + 0.4, H], [-W, F + 0.4, H + up], [0, F + 0.4, R + up], [W, F + 0.4, H + up]], S); m.plate([[-W, F, H + up], [0, F, R + up], [0, F + 0.4, R + up], [-W, F + 0.4, H + up]], PLINTH); m.plate([[0, F, R + up], [W, F, H + up], [W, F + 0.4, H + up], [0, F + 0.4, R + up]], PLINTH);
  // 제단 쪽의 세 모 난 벽과 고깔 지붕, 긴 색유리 창
  const apse = [[3.4, B], [1.6, 14.5], [-1.6, 14.5], [-3.4, B]], T = 8.4; for (let i = 0; i < 3; i++) { const [p, q] = [apse[i], apse[i + 1]], l = long(p, q); m.wall(p, q, -4, 0.45, "yakStone"); m.wall(p, q, 0.45, T, S); const o = (x) => [x[0] * 1.1, B + (x[1] - B) * 1.12]; m.plate([[...o(p), T - 0.05], [...o(q), T - 0.05], [0, B - 0.9, R + 0.35]], G); arched(m, p, q, l / 2, 1.1, 2.3, 6.6, 0.6, { frame: PEWTER, glass: "yakStain", k: 0.5, bars: 0, trim: 0.1, hood: "yakDark" }); if (near(m)) pane(m, p, q, 0, l, T - 0.5, T - 0.05, "yakDark", 0.1); }
  m.plate([[3.75, B, T - 0.05], [0, B - 0.9, R + 0.35], [0.4, B - 2.6, R]], G, { both: true }); m.plate([[-3.75, B, T - 0.05], [-0.4, B - 2.6, R], [0, B - 0.9, R + 0.35]], G, { both: true }); m.solid(apse, 8);
  // 종탑
  const b0 = -14.5, b1 = -9.9, A = 2.3, tower = rect(-A, b0, A, b1); m.ring(tower, -4, 0.45, "yakStone"); m.ring(tower, 0.45, 15.2, S); m.solid(tower, 24); const wide = (d) => rect(-A - d, b0 - d, A + d, b1 + d);
  m.ring(wide(0.12), 14.5, 15, "yakDark"); m.cap(wide(0.12), 14.5, "yakDark", { down: true }); m.ring(wide(0.3), 15, 15.7, "yakDark"); m.cap(wide(0.3), 15, "yakDark", { down: true });
  const eave = wide(0.55), neck = wide(-0.75); eave.forEach((p, i) => { const j = (i + 1) % 4; m.plate([[...p, 15.65], [...eave[j], 15.65], [...neck[j], 17.3], [...neck[i], 17.3]], G); }); m.cap(eave, 15.64, "yakDark", { down: true, dim: 0.3 }); spire(m, neck, 17.3, 7.4, G, { cross: 1.7, metal: ROOD });
  if (!near(m)) return;
  for (let i = 0; i < 4; i++) { const p = tower[i], q = tower[(i + 1) % 4]; for (const s of [-0.68, 0.68]) if (i !== 2 || !m.lod) arched(m, p, q, A + s, 0.86, 11.2, 13.3, 0.43, { frame: null, glass: "yakLouver", k: 0.5, bars: 0, trim: 0, hood: "yakDark" }); m.wall(upon(p, q, -0.08, 0.1), upon(p, q, 4.68, 0.1), 10.3, 10.55, PLINTH); const e = eave[i], f = eave[(i + 1) % 4], o = upon(p, q, A, -0.35); tent(m, upon(p, q, A - 0.45, 0.05), upon(p, q, A + 0.45, 0.05), 1, 17.35, 0.75, G, "yakLouver", { eave: 0.12, over: 0.12 }); m.box(...o, i % 2 ? 0.8 : 0.9, i % 2 ? 0.9 : 0.8, 16, 17.35, G); if (!m.lod) for (let j = 0; j < 9; j++) { const c = upon(e, f, 0.5 + j * 0.585, -0.36); m.box(...c, 0.2, 0.2, 14.65, 15, "yakDark", { roof: null }); } }
  for (const s of [-1, 1]) { buttress(m, s * A, b0 + 0.45, s, 0, 0.9, [[5.6, 0.75], [10.1, 0.4]], S); buttress(m, s * (A - 0.45), b0, 0, -1, 0.9, [[5.6, 0.75], [10.1, 0.4]], S); }
  const [p, q] = tower; arched(m, p, q, A, 1.7, 0.42, 3.4, 1.25, { frame: PEWTER, glass: PEWTER, bars: 0, trim: 0.12, hood: "yakDark" }); pane(m, p, q, A - 0.03, A + 0.03, 0.42, 3.5, DUSK, 0.14); pane(m, p, q, A - 0.85, A + 0.85, 3.42, 3.56, S, 0.14); onto(m, p, q, peak(A - 0.72, A + 0.72, 3.6, 0.95, 3).concat([[A + 0.72, 3.6]]).reverse(), "gothGlass", 0.14); if (!m.lod) for (const s of [-0.42, 0.42]) for (const h of [1, 1.9, 2.8]) pane(m, p, q, A + s - 0.24, A + s + 0.24, h, h + 0.5, paint("#6B7D8D", MADE.wood), 0.14);
  rose(m, p, q, A, 8.1, 0.95, 12, PEWTER, "gothGlass"); for (let i = 0; i < 5; i++) { const e = 0.42 - i * 0.3, j = i * 0.34, x = rect(-2.4 - j, b0 - 1.6 - j, 2.4 + j, b0 + 0.1); m.ring(x, e - 0.32, e, "gidan"); m.cap(x, e, "gidan"); m.deck(x, e); }
  // 앞쪽 양 날개의 창과 작은 뾰족기둥
  for (const s of [-1, 1]) { const x = s < 0 ? [body[0], [-A, F]] : [[A, F], body[1]]; arched(m, ...x, s < 0 ? 2 : 2.3, 1.5, 1.5, 3, 0.95, { frame: PEWTER, hood: "yakDark" }); for (const [a, h] of [[W - 0.25, H + 1.5], [W - 2, H + 2.75], [A + 0.3, R - 0.2]]) { m.box(s * a, F + 0.15, 0.55, 0.62, H - 0.4, h, S); if (!m.lod) spire(m, rect(s * a - 0.32, F - 0.2, s * a + 0.32, F + 0.5), h, 0.55, PLINTH); } }
  // 옆벽: 창, 버팀벽, 작은 곁문 집
  for (const s of [-1, 1]) {
    const x = s < 0 ? [body[3], body[0]] : [body[1], body[2]], at = (b) => (s < 0 ? B - b : b - F); for (const b of [1.4, 3.8, 6.2, 8.5, -8.4]) arched(m, ...x, at(b), 1.05, 1.4, 3.2, 0.62, { frame: PEWTER, k: 0.52, hood: "yakDark" });
    for (const b of [0.2, 2.6, 5, 7.4, 9.6, -6.4, -10.4]) buttress(m, s * W, b, s, 0, 0.5, [[2.6, 0.5], [4.1, 0.3]], S); arched(m, ...x, at(10.9), 0.95, 0.4, 2.5, 0.35, { frame: PEWTER, glass: PEWTER, k: 0.5, bars: 0, hood: "yakDark" });
    const c = rect(...(s < 0 ? [-8.8, -4.6, -W, -0.8] : [W, -4.6, 8.8, -0.8])), o = s < 0 ? [c[3], c[0]] : [c[1], c[2]]; m.ring(c, -4, 0.45, "yakStone"); m.ring(c, 0.45, 3.2, S); m.solid(c, 4); tent(m, ...o, 3, 3.2, 1.7, G, S, { eave: 0.25 }); arched(m, ...o, 1.9, 0.8, 1.2, 2.3, 0.4, { frame: PEWTER, k: 0.5, bars: 0, hood: "yakDark" });
  }
  spire(m, rect(-0.2, B - 1.1, 0.2, B - 0.7), R + 0.2, 0.4, G, { cross: 1.2, metal: ROOD }); m.pool(0, -18, 8, 0.7); m.wash([-A, b0], [A, b0], 0.5, 10, "warm", { power: 0.06 });
  for (const [a, b, h, kind] of [[-9.6, 9, 3, 5], [9.4, 7, 3.2, 5], [-5.6, 15.6, 3.4, 4], [5.4, 16, 3.2, 3], [-5.6, -15.6, 2.6, 5], [5.6, -15.8, 2.6, 5], [-13, -13, 13, 0], [12.5, -15, 12, 2], [13, 4, 11, 0], [-12.5, 1.5, 9, 3], [-13.5, 11, 10, 2]]) m.tree(a, b, h, kind);
}
export function jeongdong(m) {
  put(m, -1879.7, 6557.5, 39.84, 26, 23); level(m, 0, -14, 0.1); const W = 11.5, E = -12.9, N = 12.4, H = 4.4, R = 11.6, S = "jeongBrick", G = "jeongRoof"; // a는 정동길 쪽(북동), -b가 마당이다
  const body = rect(E, -W, N, W), k = (R - H) / W, T = E + 9.7, top = 9.1; m.ring(body, -4, H, S); m.solid(body, 7);
  for (const s of [-1, 1]) { const e = s * (W + 0.45), h = H - 0.45 * k, z = s * W; for (const q of s < 0 ? [[[E - 0.1, z, H], [T, z, H], [T, 0, R], [E - 0.1, 0, R]], [[T, e, h], [N - 0.3, e, h], [N - 0.3, 0, R], [T, 0, R]]] : [[[T, z, H], [E - 0.1, z, H], [E - 0.1, 0, R], [T, 0, R]], [[N - 0.3, e, h], [T, e, h], [T, 0, R], [N - 0.3, 0, R]]]) m.plate(q, G); if (near(m)) { s < 0 ? m.wall([T, e], [N - 0.3, e], h - 0.22, h, IVORY) : m.wall([N - 0.3, e], [T, e], h - 0.22, h, IVORY); m.plate([[T, s * W, H - 0.26], [T, e, h - 0.22], [N - 0.4, e, h - 0.22], [N - 0.4, s * W, H - 0.26]], IVORY, { both: true, dim: 0.3 }); } }
  // 앞뒤 박공벽: 북동쪽은 지붕 위로 솟은 갓돌을 얹었다
  m.plate([[E, W, H], [E, -W, H], [E, 0, R]], S); m.ring(rect(E - 1.1, -7.2, E, 7.2), -4, 5.6, S, (i) => (i === 1 ? null : {})); m.plate([[E - 1.2, -7.4, 5.5], [E, -7.4, 6.2], [E, 7.4, 6.2], [E - 1.2, 7.4, 5.5]].reverse(), G); const up = 0.45, x = N - 0.4; m.plate([[N, -W, H], [N, W, H], [N, W, H + up], [N, 0, R + up], [N, -W, H + up]], S); m.plate([[x, W, H], [x, -W, H], [x, -W, H + up], [x, 0, R + up], [x, W, H + up]], S); m.plate([[N, -W, H + up], [N, 0, R + up], [x, 0, R + up], [x, -W, H + up]], PLINTH); m.plate([[N, 0, R + up], [N, W, H + up], [x, W, H + up], [x, 0, R + up]], PLINTH);
  // 양옆으로 난 박공
  for (const s of [-1, 1]) { const p = s < 0 ? [E, -W - 0.06] : [T, W + 0.06], q = s < 0 ? [T, -W - 0.06] : [E, W + 0.06], l = 9.7, reach = (top - H) / k; m.wall(p, q, -4, H, S); m.plate([[...p, H], [...q, H], [...upon(p, q, l / 2, 0), top]], S); const v = [...upon(p, q, l / 2, -reach - 0.1), top], u = [...upon(p, q, l / 2, 0.35), top], y = ((top - H) / (l / 2)) * 0.3; m.plate([[...upon(p, q, -0.3, 0.35), H - y], u, v, [...upon(p, q, -0.3, 0.2), H - y]], G); m.plate([u, [...upon(p, q, l + 0.3, 0.35), H - y], [...upon(p, q, l + 0.3, 0.2), H - y], v], G); if (near(m)) { for (const e of [0, 1]) m.rod([...upon(p, q, e ? l + 0.3 : -0.3, 0.3), H - y - 0.05], [...upon(p, q, l / 2, 0.3), top - 0.05], 0.11, G, { sides: 4 }); arched(m, p, q, l / 2, 1.75, 1.15, 3.3, 1.5, { bars: 2 }); for (const e of [-2.75, 2.75]) arched(m, p, q, l / 2 + e, 1.15, 1.15, 2.7, 0.95, {}); } }
  // 종탑: 문, 꽃잎 창, 두 단의 살창, 네 귀의 흰 꼭지
  const Q = rect(8.4, -12.9, 13.2, -8.1), P = 14.4; m.ring(Q, -4, P, S); m.cap(Q, P - 0.5, "roof"); m.solid(Q, P); if (near(m)) m.ring([...inset(Q, 0.35)].reverse(), P - 0.5, P, S); m.cap(Q, P, PLINTH, { holes: [inset(Q, 0.35)] });
  Q.forEach(([a, b], i) => { const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i], c = [a - o[0] * 0.28, b - o[1] * 0.28]; m.box(...c, 0.76, 0.76, 9.2, P + 0.75, S, { roof: PLINTH }); if (near(m)) { m.lathe(...c, [[0.24, P + 0.75], [0.3, P + 0.95], [0.16, P + 1.1], [0.24, P + 1.3], [0, P + 1.85]], IVORY, { n: m.lod ? 5 : 8 }); m.box(a - o[0] * 0.2, b - o[1] * 0.2, 1, 1, -4, 3.3, "jeongStone", { roof: null }); m.box(a - o[0] * 0.25, b - o[1] * 0.25, 0.8, 0.8, 3.3, 3.75, "jeongStone"); } });
  if (!near(m)) return;
  for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4], c = 2.4; if (i < 2 || !m.lod) for (let j = 0; j < 4; j++) { const s = c + (j - 1.5) * 0.86; pane(m, p, q, s - 0.27, s + 0.27, 9.9, 11.9, "jeongLouver", 0.05); arched(m, p, q, s, 0.54, 12.25, 13.35, 0.27, { frame: null, glass: "jeongLouver", k: 0.5, bars: 0, trim: 0 }); } for (const [h, e] of [[9.2, 0.12], [12, 0.1], [P - 0.32, 0.1]]) m.wall(upon(p, q, -0.1, e), upon(p, q, 4.9, e), h, h + 0.2, "jeongDark"); if (i < 2) { rose(m, p, q, c, 7.2, 0.82, 6, IVORY, "gothGlass"); onto(m, p, q, [[c - 0.9, 9.2], [c + 0.9, 9.2], [c, 10]], S, 0.13); } }
  arched(m, Q[0], Q[1], 2.4, 1.7, 0.4, 2.7, 1.3, { glass: IVORY, bars: 0, hood: "jeongDark" }); onto(m, Q[0], Q[1], peak(1.66, 3.14, 2.85, 1, 3).concat([[3.14, 2.85]]).reverse(), "gothGlass", 0.14); if (!m.lod) { for (const s of [2.05, 2.4, 2.75]) pane(m, Q[0], Q[1], s - 0.035, s + 0.035, s === 2.4 ? 0.4 : 2.85, 3.5, s === 2.4 ? PLINTH : IVORY, 0.17); } arched(m, Q[1], Q[2], 2.4, 1, 1.3, 2.9, 0.8, {});
  for (let i = 0; i < 4; i++) { const e = 0.4 - i * 0.28, j = i * 0.32, r = rect(9.6 - j, -14.2 - j, 12 + j, -12.8); m.ring(r, e - 0.3, e, "gidan"); m.cap(r, e, "gidan"); m.deck(r, e); }
  // 마당 쪽 벽의 창 둘과 작은 문, 반대쪽도 같다
  for (const [p, q, f] of [[body[0], body[1], (a) => a - E], [body[2], body[3], (a) => N - a]]) { arched(m, p, q, f(-1.6), 1.05, 0.5, 2.5, 0.85, { glass: IVORY, bars: 0, hood: "jeongDark" }); onto(m, p, q, peak(f(-1.6) - 0.42, f(-1.6) + 0.42, 2.6, 0.62, 2).concat([[f(-1.6) + 0.42, 2.6]]).reverse(), "gothGlass", 0.14); for (const a of [2.2, 5.9]) arched(m, p, q, f(a), 1.15, 1.15, 2.75, 0.95, {}); for (const a of [0.4, 4]) m.box(a, p[1] - (p[1] < 0 ? 0.1 : -0.1), 0.14, 0.14, -1, H, ROOD, { roof: null }); }
  { const p = body[1], q = body[2]; for (const b of [-3.3, 3.3]) arched(m, p, q, b + W, 1.5, 1.2, 3.5, 1.25, { bars: 2 }); arched(m, p, q, W, 1.6, 0.4, 2.7, 1.2, { glass: IVORY, bars: 0, hood: "jeongDark" }); arched(m, p, q, W + 7.4, 1.15, 1.2, 2.8, 0.95, {}); rose(m, p, q, W, 7.6, 0.85, 6, IVORY, "gothGlass"); m.wall(upon(p, q, 3.6, 0.09), upon(p, q, 23, 0.09), H + 0.4, H + 0.62, "jeongDark"); }
  // 굴뚝 둘
  for (const [a, b, h] of [[T + 0.5, -6.4, 11.4], [N - 0.6, 0, R + 1.7]]) { m.box(a, b, 0.8, 0.8, 6, h, S); m.box(a, b, 1.05, 1.05, h - 0.5, h - 0.2, "jeongDark"); m.box(a, b, 0.6, 0.6, h, h + 0.35, "jeongDark"); }
  court(m, -14, -30, 14, -14.5, "jeongYard", { lift: 0.1 }); for (const a of [-10, -5.5, -1.5, 2.4, 6]) m.tree(a, -14, 2.3, 5); m.tree(16.5, -14, 12, 2); m.tree(17.5, 4, 13, 2); m.tree(-16, -17, 9, 0);
  m.wash(Q[0], Q[1], 0.5, 9, "warm", { power: 0.06 }); m.pool(10.8, -17, 7, 0.7); m.pool(-8, -15, 7, 0.5);
}

// ── 서울시의회 본관(옛 경성부민관, 1935): 태평로를 보고 선 흰 벽의 긴 집과 시계탑 ──
const CLOCK = paint("#4A4F52", MADE.metal), SIGNBLACK = paint("#191B1D"), GILT = "#C9A860";
export function council(m) {
  put(m, -1536.7, 6797.3, 92.36, 60, 40); level(m, -4, -23, 0.05); const S = "couPlain", H = 18.2; // a는 북쪽, -b가 태평로다
  const box = (r, h, skin = S, roof = "deckRoof", more) => { m.ring(r, -4, 0, S); m.ring(r, 0, h, skin, more); m.cap(r, h - (near(m) ? 0.7 : 0), roof); if (near(m)) { m.ring([...inset(r, 0.35)].reverse(), h - 0.7, h, S); m.cap(r, h, PLINTH, { holes: [inset(r, 0.35)] }); } m.solid(r, h); };
  // 북쪽의 긴 몸채: 벽기둥 사이로 세 층의 창이 이어진다
  const main = rect(3, -20.2, 30.7, -3), end = rect(30.7, -20.5, 37.5, -3.2); m.ring(main, -4, 2.7, S); m.wall(main[0], main[1], 2.7, 15.6, "couBay", { n: 11, m: 3, v: 2.7 }); m.wall(main[0], main[1], 15.6, H, S); m.ring(main, 2.7, H, "couBack", (i) => (i === 0 ? null : {})); m.solid(main, H); m.cap(main, H - 0.9, "deckRoof"); box(end, H + 0.5, "couBack", "deckRoof", (i) => (i === 0 ? { skin: S } : {}));
  if (near(m)) { m.ring([...main].reverse(), H - 0.9, H, S); for (let i = 0; i <= 11; i++) m.box(3 + (i * 27.7) / 11, -20.4, 0.62, 0.42, 2.7, 15.9, S); m.box(16.85, -20.35, 27.7, 0.5, 15.8, 16.15, S); for (const h of [3.4, 7.7, 12]) pane(m, end[0], end[1], 2.5, 4.3, h, h + 2.9, "couGlass", 0.05); }
  const slopes = (r, h, rise, skin) => { const [a0, b0] = r[0], [a1, b1] = r[2], c = (b0 + b1) / 2; m.plate([[a0, b0, h], [a1, b0, h], [a1, c, h + rise], [a0, c, h + rise]], skin); m.plate([[a1, b1, h], [a0, b1, h], [a0, c, h + rise], [a1, c, h + rise]], skin); m.plate([[a1, b0, h], [a1, b1, h], [a1, c, h + rise]], S); m.plate([[a0, b1, h], [a0, b0, h], [a0, c, h + rise]], S); }; slopes(rect(4, -17.4, 34.5, -4.4), H - 0.8, 1.9, "couBlue");
  // 가운데의 열주: 네모기둥 여섯 뒤로 깊은 유리벽
  const hall = rect(-14.2, -21, 3, -3); m.ring(hall, -4, 2.7, S, (i) => (i === 3 ? null : {})); m.wall(hall[0], hall[1], 15.5, H + 0.3, S); m.wall([-14.2, -18.9], [3, -18.9], 2.7, 15.5, "couHall"); m.cap(rect(-14.2, -21, 3, -18.9), 2.7, "gidan"); m.cap(rect(-14.2, -21, 3, -18.9), 15.5, S, { down: true, dim: 0.25 }); m.wall([3, -21], [3, -18.9], 2.7, H + 0.3, S); m.cap(hall, H - 0.4, "deckRoof"); m.solid(hall, H); slopes(rect(-13.6, -18.6, 4, -4.4), H - 0.45, 1.7, "couBlue"); for (let i = 0; i < 6; i++) m.box(-12.75 + i * 2.86, -20.45, 0.95, 1, 2.7, 15.5, S, { roof: null }); m.box(-13.85, -20.4, 0.7, 1.1, 2.7, 15.5, S, { roof: null }); m.box(2.6, -20.4, 0.7, 1.1, 2.7, 15.5, S, { roof: null });
  // 뒤쪽의 강당과 무대, 남서쪽의 낮은 집들
  const stage = rect(-18.5, -3, 7.4, 14), rear = rect(-18.6, 14, 7.5, 23.5); m.ring(stage, -4, 17, S); m.solid(stage, 19); tent(m, stage[0], stage[1], 17, 17, 2.6, "couTin", S, { eave: 0.2, back: true }); box(rear, 19.4, S); box(rect(-24.4, -1.4, -18.5, 23.5), 12.5, "couBack"); const wing = [[4.7, 23.5], [4.7, 26], [-5.4, 26.3], [-5.3, 29.1], [-15.3, 37.5], [-24.3, 26.9], [-24.4, 23.5]]; box(wing, 8.4, "couBack");
  const low = rect(-28.1, -13.7, -21.4, -1.4), screen = rect(-30.2, -7.4, -28.1, -1.6); box(low, 15.6, "couBack", "deckRoof", (i) => (i === 0 ? { m: 4 } : {})); box(screen, 13.6);
  // 시계탑: 네 면마다 검은 세로창 세 줄, 물러나는 머리
  const Q = rect(-21.8, -20.8, -14, -13), P = 40.4; m.ring(Q, -4, P, S); m.cap(Q, P, PLINTH); m.solid(Q, 45); const cap1 = inset(Q, 0.45), cap2 = inset(Q, 0.2), cap3 = inset(Q, 1.3); m.ring(cap1, P, 43.4, "couBand"); m.ring(cap2, 43.4, 44.1, S); m.cap(cap2, 43.4, S, { down: true }); m.cap(cap2, 44.1, PLINTH); m.prism(cap3, 44.1, 45.1, S, PLINTH);
  for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4], c = 3.9; for (const s of [-1.42, 0, 1.42]) pane(m, p, q, c + s - 0.33, c + s + 0.33, i > 1 ? 20 : 4.2, 34.2, "couSlot", 0.04); if (!near(m)) continue; for (const s of [-2.1, -0.71, 0.71, 2.1]) { const w = upon(p, q, c + s, 0.08); m.box(...w, i % 2 ? 0.3 : 0.5, i % 2 ? 0.5 : 0.3, i > 1 ? 19.6 : 3.8, 34.6, S); }
    if (i > 1) continue; const h = 37.4, arm = (u, r0, r1, w, d) => { const x = Math.sin(u), y = Math.cos(u); onto(m, p, q, [[c + x * r0 + y * w, h + y * r0 - x * w], [c + x * r1 + y * w, h + y * r1 - x * w], [c + x * r1 - y * w, h + y * r1 + x * w], [c + x * r0 - y * w, h + y * r0 + x * w]], CLOCK, d); m.line([...upon(p, q, c + x * r0, d + 0.05), h + y * r0], [...upon(p, q, c + x * r1, d + 0.05), h + y * r1], "white", { power: 0.9 }); }; for (let j = 0; j < 12; j++) arm((j * Math.PI) / 6, j % 3 ? 1.6 : 1.4, 2.2, 0.12, 0.08); arm(5.24, 0, 0.95, 0.1, 0.1); arm(1.05, 0, 1.45, 0.07, 0.12); }
  if (!near(m)) return;
  // 길가의 붉은 아랫벽
  for (const [p, q] of [[main[0], main[1]], [end[0], end[1]], [end[1], end[2]], [hall[0], hall[1]], [Q[0], Q[1]], [Q[3], Q[0]]]) m.wall(upon(p, q, 0, 0.08), upon(p, q, long(p, q) + 0.08, 0.08), -3, 1.9, "couRed");
  // 남쪽 정문: 검은 차양에 금빛 글씨, 계단, 전광판
  for (let i = 0; i < 6; i++) { const e = 1.35 - i * 0.29, j = i * 0.36, r = rect(-33 - j, -17.6 - j, -21.8, -7.4); m.ring(r, e - 0.4, e, "gidan"); m.cap(r, e, "gidan"); m.deck(r, e); if (!i) m.solid(r, e); }
  m.wall([-28.18, -7.4], [-28.18, -13.7], 1.35, 4.6, "couGlass"); m.wall([-28.1, -13.78], [-21.8, -13.78], 1.35, 4.6, "couGlass"); m.box(-26.8, -12.4, 9.8, 9.8, 4.6, 6.2, SIGNBLACK, { under: PLINTH }); for (const [a, b] of [[-31.2, -16.8], [-22.4, -16.8], [-31.2, -8]]) m.box(a, b, 0.45, 0.45, 1.35, 4.6, SIGNBLACK, { roof: null });
  for (const [a, b, f] of [[-31.72, -12.4, 180], [-26.8, -17.32, 270]]) { m.sign("서울특별시의회", a, b, 5.3, f, 0.7, { ink: GILT, glow: 1.2, most: 7 }); m.sign("Seoul Metropolitan Council", a, b, 4.82, f, 0.32, { ink: GILT, glow: 1.2, most: 7 }); }
  const [u, v] = [screen[3], screen[0]]; pane(m, u, v, 0.5, 5.3, 5.4, 8.6, SIGNBLACK, 0.2); pane(m, u, v, 0.7, 5.1, 5.6, 8.4, paint("#B9CBD6", 0.9), 0.24); m.sign("서울특별시의회", -30.45, -4.5, 6.7, 180, 0.5, { ink: "#26456B", glow: 0.4, most: 4 });
  plant(m, H - 0.6, [[34.2, -8, 4, 5, 2.4, "louver"]]); plant(m, 14.9, [[-25, -6, 4, 3, 2, "louver"]]); for (const [a, h] of [[-9, 9], [2, 10], [12, 9.5], [22, 10], [32, 9]]) m.tree(a, -27.5, h, 2); m.pool(-27, -20, 9, 0.8); m.wash([-21.8, -21.4], [-14, -21.4], 2, 38, "white", { power: 0.02 });
}

// ── 절두산순교성지(이희태, 1967): 강가의 바위 언덕 위에 선 박물관과 갓처럼 둥근 지붕의 성당 ──
const PALE = paint("#C3BFB3", MADE.concrete), EAVES = paint("#4A3930", MADE.wood), SHRUBS = ["#4C5C3A", "#56663F", "#435235"].map((h) => paint(h)), PATINA = paint("#5E8A78", MADE.metal), BRONZE = paint("#4B4A3C", MADE.metal);
const crust = (m, ring, steps, skin) => { for (let i = 0; i + 1 < steps.length; i++) { const p = inset(ring, steps[i][0]), q = inset(ring, steps[i + 1][0]); p.forEach((x, j) => { const k = (j + 1) % p.length; m.plate([[...x, steps[i][1]], [...p[k], steps[i][1]], [...q[k], steps[i + 1][1]], [...q[j], steps[i + 1][1]]], skin); }); } m.cap(inset(ring, steps.at(-1)[0]), steps.at(-1)[1], skin); }; // 가장자리가 둥글게 말린 지붕
const rough = (i, j) => { const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); };
// 언덕의 둘레: [발치 a, b, 윗가장자리 a, b, 높이, 바위면 1]
const CRAG = [[-12, -30, -7, -15, 8.5, 1], [0, -31, -1, -14.5, 6.3, 0], [14, -31, 14, -14.5, 6.3, 0], [28.9, -29, 28.9, -14.5, 6.3, 0], [29.2, 4, 29, 4.6, 11.3, 0], [36, 5, 34.4, 5, 11.4, 0], [40, 15, 34.4, 14, 11.4, 0], [40, 26, 32, 20, 11.4, 0], [30, 34, 24, 20.5, 11.4, 0], [16, 37, 12, 20.5, 11.5, 0], [2, 38, 0.5, 20.5, 12.6, 0], [-12, 37, -10, 21, 13.2, 0], [-25, 34, -20, 20.5, 13.2, 0], [-35, 28, -29, 18.5, 13.2, 0], [-41, 19, -34, 13.5, 13.2, 1], [-45, 8, -36, 7, 13.2, 1], [-45.5, -3, -35, 1, 13.2, 1], [-42.5, -13, -31, -4, 13.2, 1], [-34.5, -22, -25.5, -6.5, 13.2, 1], [-23, -27, -15, -7.6, 12.6, 1]];
const crag = (i, u) => { const [a0, b0, a1, b1, h, rock] = CRAG[i % 20], s = u, z = u * (1.18 - u * 0.18), edge = u > 0.02 && u < 0.98 ? 1 : 0, j = Math.round(u * 6), k = edge * (rock ? 1.2 : 0.7) * (rough(i % 20, j) - 0.5); return [a0 + (a1 - a0) * s + k * Math.sign(a0), b0 + (b1 - b0) * s + k * 0.6 * Math.sign(b0), h * z - (u < 0.01 ? 1.4 : 0) + edge * (rough(j, i % 20) - 0.5) * (rock ? 1 : 0.4)]; };
export function jeoldusan(m) {
  put(m, -7262.5, 4198, 60.83, 34, 22); m.base = m.ground.at(-7225, 4190); const near1 = near(m), L1 = 7, L2 = 11.5, C = 11.4, P = 13.2, S = "jeolBrick"; // a는 북동쪽, -b가 잔디 마당, -a가 한강이다
  // 언덕: 강 쪽은 붉은 바위 벼랑, 나머지는 숲이 우거진 비탈
  const nu = m.lod > 1 ? 2 : m.lod ? 3 : 6, us = Array.from({ length: nu + 1 }, (_, j) => j / nu), band = (from, to) => us.map((u) => Array.from({ length: to - from + 1 }, (_, i) => crag(from + i, u))); sheet(m, band(0, 14), "jeolSlope"); if (!near1) sheet(m, band(14, 20), "jeolRock");
  else { // 바위 벼랑: 모서리가 살도록 낱낱의 조각을 이어 붙인다
    const nv = m.lod ? 6 : 18, spot = (i, j) => { if (i === 0 || i === nv) return crag(i ? 20 : 14, j / nu); const v = (6 * i) / nv, f = Math.floor(Math.min(v, 5.999)), u = j / nu, s = v - f, [x, y] = [CRAG[(14 + f) % 20], CRAG[(15 + f) % 20]], g = (k) => x[k] + (y[k] - x[k]) * s, e = j && j < nu ? 1 : 0, w = 0.55 + 0.45 * Math.sin(v * 2.6), d = e * (2.6 * (rough(i, j + 31) - 0.4) - w), q = u ** (0.8 + 0.5 * rough(i, 77)), a = g(0) + (g(2) - g(0)) * q, b = g(1) + (g(3) - g(1)) * q, l = Math.hypot(a + 22, b - 6); return [a + ((a + 22) / l) * d, b + ((b - 6) / l) * d, j ? g(4) * u + e * (rough(j, i + 13) - 0.5) * 1.3 : -1.4]; };
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const [p, q, x, y] = [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)], tone = rough(i, j + 50); for (const [f, k] of (i + j) % 2 ? [[[p, q, x], 0], [[p, x, y], 0.12]] : [[[p, q, y], 0.1], [[q, x, y], 0]]) m.plate(f, tone > 0.86 && j > 2 ? "jeolSlope" : tone > 0.45 ? "jeolRock" : "jeolCrag", { dim: k }); }
  }
  const flat = (u) => Array.from({ length: 20 }, (_, i) => crag(i, u).slice(0, 2)), rock = [[0.5, 20.5], [-10, 21], [-20, 20.5], [-29, 18.5], [-34, 13.5], [-36, 7], [-35, 1], [-31, -4], [-25.5, -6.5], [-15, -7.6], [-6, -7.6], [-6, 5], [0.5, 5]], yard = rect(0.5, 4.4, 34.4, 20.5); m.solid(flat(0.25), 3.4); m.solid(flat(0.55), 5.4);
  m.cap(rock, P, "jeolSlope"); m.solid(rock, P); m.deck(rock, P); m.plate([[-15, -7.6, 12.6], [-7, -15, 8.5], [-6, -7.6, P]], "jeolRock"); m.cap(yard, C, "paving"); m.solid(yard, C); m.deck(yard, C);
  // 잔디 마당에서 박물관 뒤의 안마당으로 오르는 비탈길
  { const b0 = -37, b1 = 4.4, a0 = 29.4, a1 = 34.4, up = (b) => (C * (b - b0)) / (b1 - b0); m.plate([[a0, b0, 0.08], [a1, b0, 0.08], [a1, b1, C], [a0, b1, C]], "jeolPath"); for (const [a, s] of [[a0, -1], [a1, 1]]) { const p = [a, s > 0 ? b0 : b1], q = [a, s > 0 ? b1 : b0], x = [a - s * 0.25, p[1]], y = [a - s * 0.25, q[1]]; m.wall(p, q, -1, up(p[1]) + 0.75, "gidan", { highB: up(q[1]) + 0.75, lowB: -1 }); m.wall(y, x, up(q[1]), up(q[1]) + 0.75, "gidan", { lowB: up(p[1]), highB: up(p[1]) + 0.75 }); m.plate(s > 0 ? [[...p, up(p[1]) + 0.75], [...q, up(q[1]) + 0.75], [...y, up(q[1]) + 0.75], [...x, up(p[1]) + 0.75]] : [[...p, up(p[1]) + 0.75], [...q, up(q[1]) + 0.75], [...y, up(q[1]) + 0.75], [...x, up(p[1]) + 0.75]], ROCK, { both: true }); } if (!m.lod) for (let i = 0; i < 40; i++) { const x = b0 + ((b1 - b0) * i) / 40, r = rect(a0, x, a1, x + (b1 - b0) / 40), h = up(x + (b1 - b0) / 80); m.solid(r, h); m.deck(r, h); } }
  // 박물관: 기둥이 늘어선 두 층의 난간 마루와 처마가 깊은 흰 지붕
  const core = rect(-4, -10.5, 25.6, 3.2), floor = rect(-5.8, -15.4, 27.9, 4.3); m.ring(rect(-5, -13, 27, 4.2), 2, L1 - 0.5, "gidan"); m.ring(core, L1, 16.4, S); m.solid(rect(-5.5, -14.8, 27.6, 3.2), 17);
  for (const h of [L1, L2]) { m.cap(floor, h, "paving", { holes: [core] }); m.cap(floor, h - 0.5, PALE, { down: true, dim: 0.35 }); floor.forEach((p, i) => { const q = floor[(i + 1) % 4]; if (i === 2) return; m.wall(p, q, h - 0.55, h + 0.12, PALE); for (const z of near1 ? [0.42, 0.86] : [0.6]) { m.wall(p, q, h + z, h + z + 0.26, PALE); if (near1) { const o = out(p, q, -0.12); m.wall(shift(q, o), shift(p, o), h + z, h + z + 0.26, PALE); m.plate([[...p, h + z + 0.26], [...q, h + z + 0.26], [...shift(q, o), h + z + 0.26], [...shift(p, o), h + z + 0.26]], PALE); } } }); }
  crust(m, rect(-6.2, -17.2, 28.7, 5.3), near1 ? [[0, 16.15], [0.04, 16.65], [0.4, 17], [1.3, 17.25]] : [[0, 16.15], [0.3, 17]], "jeolRoof"); m.cap(rect(-6.1, -17.1, 28.6, 5.2), 16.16, EAVES, { down: true, dim: 0.15 }); m.box(12, -6, 14, 7.5, 17, 18.3, "jeolGlass", { roof: "jeolRoof" });
  // 성당: 화강석 앞벽과 기둥, 벽돌 옆벽, 둥근 제단부와 갓 지붕
  const nave = [[-2.6, 4.9], [-2.6, 17], [-20, 15.8], [-20, -0.8], [-6.2, -0.8], [-6.2, 4.9]], hat = [[0.9, 4.7], [0.9, 18.3], [-20, 17.2], [-20, -2.2], [-5.6, -2.2], [-5.6, 4.7]], O = [-22, 7.3], n = m.lod > 1 ? 14 : m.lod ? 22 : 40; m.ring(nave, 12.5, 18.3, S, (i) => (i ? {} : { skin: "jeolStone" })); m.solid(nave, 19); m.ring(hat, 18.15, 18.85, PALE); m.cap(hat, 18.85, "jeolRoof"); m.cap(hat, 18.15, EAVES, { down: true, dim: 0.15 });
  m.lathe(...O, [[8, 12.6], [8, 18.1]], S, { n }); m.lathe(...O, [[8, 18.1], [10.1, 18.05], [10.3, 18.5], [9.6, 19], [6, 19.5], [2.4, 19.7]], "jeolRoof", { n }); m.lathe(...O, [[2.2, 19.6], [2.2, 20.4, EAVES], [3, 20.4], [3.05, 20.7], [2, 21], [0, 21.1]], "jeolRoof", { n: m.lod ? 10 : 20 }); m.solid(circle(...O, 8, 16), 19); m.lathe(...O, [[10.9, 12.4], [11, 13.45], [10.95, 14.35], [10.75, 14.35], [10.75, 13.35], [8, 13.35]], PALE, { n });
  // 종탑: 한쪽 귀가 둥근 콘크리트 판에 동그란 구멍
  const p = [-8.4, -2.6], q = [0.6, -2.6], bends = near1 ? 6 : 2, arcs = Array.from({ length: bends + 1 }, (_, i) => { const u = (i / bends) * (Math.PI / 2); return [5.6 + Math.cos(u) * 1.9, 24.2 + Math.sin(u) * 1.9]; }), shape = [[0.6, 11], [8.7, 11], [7.9, 17], ...arcs, [1.1, 26.4]]; slab(m, p, q, shape, 2.6, "jeolSlab"); m.solid(rect(-7.8, -2.6, 0.2, 0), 26);
  if (near1) { const y = [[...q].map((v, i) => v + (i ? 2.6 : 0)), [p[0], 0]]; for (const [u, v, s] of [[p, q, 5.3], [...y, 3.7]]) { onto(m, u, v, circle(s, 23.6, 0.95, m.lod ? 10 : 20), PALE, 0.03); onto(m, u, v, circle(s, 23.6, 0.78, m.lod ? 10 : 20), DUSK, 0.06); } onto(m, ...y, [[6.3, 18.6], [7.4, 18.6], [7.5, 20.4], [7.2, 21.9], [7.05, 22.6], [6.65, 22.6], [6.5, 21.9], [6.2, 20.4]], PALE, 0.12); onto(m, ...y, circle(6.85, 22.75, 0.26, 10), PALE, 0.16); m.box(-6.9, -1.3, 0.3, 0.3, 26.2, 28.7, PATINA); m.box(-6.9, -1.3, 1.5, 0.3, 27.5, 27.8, PATINA); }
  if (!near1) return;
  const f = [core[0], core[1]], g = [core[2], core[3]]; pane(m, ...f, 0.8, 28.8, 13.9, 15.4, "jeolGlass"); for (let i = 0; i < 7; i++) pane(m, ...f, 1.6 + i * 4.1, 3.6 + i * 4.1, 7.05, 10.2, i % 2 ? "jeolGlass" : "jeolStone"); pane(m, ...g, 1.6, 7.4, C, 14.6, "jeolGlass"); for (const s of [10, 15.4, 20.8]) pane(m, ...g, s, s + 3.4, C + 0.5, 14.4, "jeolGlass"); m.sign("박물관", 21.1, 3.2, 14.75, 90, 0.42, { ink: "#C9C3B4", glow: 0.8 });
  for (let i = 0; i < 8; i++) for (const d of m.lod ? [0] : [-0.36, 0.36]) { const a = -3.6 + i * 4.16 + d, k = { n: m.lod ? 5 : 8, smooth: true }; m.lathe(a, -14.2, [[0.17, L1], [0.17, L2 - 0.5]], PALE, k); m.lathe(a, -14.2, [[0.17, L2], [0.17, 16.2]], PALE, k); if (d >= 0) { m.lathe(a - d, 4.4, [[0.2, C], [0.2, 16.2]], PALE, k); m.box(a - d, -14.6, 0.5, 1.4, L1 - 1.1, L1 - 0.5, PALE); m.box(a - d, -13.6, 0.55, 0.55, 3, L1 - 0.6, PALE, { roof: null }); if (i % 2) m.box(a - d, -17.4, 0.35, 0.9, 16.2, 16.6, PALE); } }
  // 성당의 돌계단과 청동문
  const door = [nave[0], nave[1]]; for (let i = 0; i < 7; i++) { const e = 13.6 - i * 0.32, x = 2 + i * 0.42, s = rect(i ? 2 : -2.6, 4.9, x, 18.6); m.ring(s, e - 0.34, e, "gidan"); m.cap(s, e, "gidan"); m.solid(s, e); m.deck(s, e); } pane(m, ...door, 4, 7.6, 13.6, 16, "jeolBronze"); pane(m, ...door, 4, 7.6, 16, 18, "jeolGlass"); for (const b of [6.4, 9.9, 13.4, 16.9]) m.lathe(-0.3, b, [[0.3, 13.6], [0.3, 18.2]], PALE, { n: m.lod ? 6 : 12, smooth: true }); pane(m, nave[1], nave[2], 2, 13.5, 14.8, 16.7, "jeolRelief", 0.1);
  // 비탈의 나무와 앞쪽의 동글동글한 떨기나무
  for (let i = 0; i < 20; i++) { if (i === 3 || i === 4) continue; const wood = !CRAG[i][5]; for (let j = 0; j < (wood ? 4 : 1); j++) { const u = wood ? 0.12 + j * 0.22 + rough(i, j) * 0.12 : 0.04, v = rough(j, i + 5) * 0.8, [x, y] = [crag(i, u), crag(i + 1, u)], a = x[0] + (y[0] - x[0]) * v, b = x[1] + (y[1] - x[1]) * v, front = i < 3 || i === 19; m.tree(a, b, front ? 2.6 + rough(i, j + 9) * (u < 0.3 ? 2.6 : 1) : 6 + rough(i, j + 9) * 5, front ? [3, 4, 5, 3][j] : [0, 3, 0, 4, 1][(i + j) % 5], x[2] + (y[2] - x[2]) * v - 0.3); } }
  if (!m.lod) for (let i = 0; i < 44; i++) { const u = 0.1 + rough(i, 3) * 0.85, k = i % 2, [x, y] = [crag(1 + k, u), crag(2 + k, u)], v = rough(i, 7), r = 0.7 + rough(i, 5) * 0.6, a = x[0] + (y[0] - x[0]) * v, b = x[1] + (y[1] - x[1]) * v, h = x[2] + (y[2] - x[2]) * v; m.lathe(a, b, [[r * 0.8, h - 0.4], [r, h + r * 0.35], [r * 0.6, h + r * 0.9], [0, h + r * 1.1]], SHRUBS[i % 3], { n: 7, smooth: true }); }
  // 잔디 마당에 선 김대건 신부상
  const [sa, sb] = [30, -44]; m.lathe(sa, sb, [[2.4, -0.5], [2.4, 0.3], [2.35, 0.32], [1.5, 0.35], [1.5, 0.9], [1.15, 1.1], [0.95, 3.4], [1.1, 3.5], [1.1, 3.7], [0, 3.71]], "gidan", { n: m.lod ? 8 : 16 }); m.lathe(sa, sb, [[0.52, 3.7], [0.5, 4.3], [0.36, 5.2], [0.42, 5.75], [0.3, 6.02], [0.12, 6.1], [0.17, 6.25], [0.17, 6.45], [0.13, 6.5]], BRONZE, { n: 10, smooth: true, squash: 0.8 }); m.lathe(sa, sb, [[0.52, 6.44], [0.52, 6.48], [0.17, 6.5], [0.15, 6.85], [0, 6.86]], BRONZE, { n: 12 }); m.rod([sa - 0.36, sb, 5.6], [sa - 0.72, sb - 0.25, 5.35], 0.13, BRONZE, { sides: 5 }); m.rod([sa - 0.72, sb - 0.25, 5.35], [sa - 0.8, sb - 0.4, 5.95], 0.1, BRONZE, { sides: 5 }); m.solid(circle(sa, sb, 1.5, 8), 6);
  m.wash([-22 - 5.7, 7.3 - 5.8], [-22 + 1, 7.3 - 8.2], 13.4, 18, "warm", { power: 0.06 }); m.pool(12, 9, 9, 0.8); m.pool(5, 11.5, 7, 0.8); m.pool(31.8, -22, 7, 0.6);
}

// ── 우정총국(1884): 단청을 입힌 다섯 칸 기와집. 앞마당에는 둥근 무늬를 깔았고 오래된 회화나무가 섰다 ──
export function ujeong(m) {
  put(m, -1007, 7560.8, 4.9, 17, 11); const at = m.base; m.base = at + 0.05; hall(m, { w: 14.4, d: 8.4, nx: 5, ny: 3, foot: 0.75, apron: 0.95, tall: 3.1, bracket: 0.35, eave: 1.75, rise: 3.5, lift: 0.6, big: 0.7, beasts: 0, r: 0.2, title: "局總征郵", titleWide: 2.6, board: "#1D1C1B", ink: "#E6E0D0", steps: [], faces: { 0: "ujSash", 1: "ujSash", 2: "ujSash", 3: "ujSash" } });
  const p = [-7.2, -4.2], q = [7.2, -4.2]; if (near(m)) { pane(m, p, q, 5.95, 8.45, 0.78, 3.4, "munDoor", 0.06); pane(m, p, q, 7.17, 7.23, 0.78, 3.4, DUSK, 0.09); for (let i = 0; i < 2; i++) { const e = 0.5 - i * 0.28, r = rect(-2, -5.55 - i * 0.4, 2, -5.1); m.ring(r, e - 0.4, e, "gidan"); m.cap(r, e, "gidan"); m.deck(r, e); } }
  m.base = at; court(m, -14, -20.5, 14, -5.4, "ujYard", { lift: 0.08 }); if (near(m)) { const n = m.lod ? 16 : 36; for (const [r, skin, z] of [[4.4, "ujDark", 0.13], [3.3, "ujYard", 0.16], [2.1, "ujDark", 0.19], [0.95, "ujYard", 0.22]]) m.plate(circle(0, -13, r, n).map((p) => [...p, m.foot(...p) + z]), skin); m.lathe(-9.6, -10.6, [[2, -0.3], [2, 0.42], [1.75, 0.42], [1.75, 0.2], [0, 0.2]], "gidan", { n: 14 }); }
  m.tree(-9.6, -10.6, 14.5, 0); m.tree(12.5, -9, 7, 0); m.tree(-13.5, 3, 9, 0); m.tree(13, 5, 10, 0); m.wash([-7.2, -4.6], [7.2, -4.6], 0.8, 3.8, "warm", { power: 0.03 }); m.pool(0, -9, 8, 0.6);
}

// ── 승동교회(1912, 앞채는 1959): 인사동 골목 안의 벽돌 예배당과 높은 계단탑, 철골 종탑 ──
const BRASS = paint("#9A8650", MADE.metal), LATTICE = paint("#2C3033", MADE.metal);
export function seungdong(m) {
  put(m, -702.7, 7249.8, 18.8, 21, 34); const S = "seungBrick", G = "seungRoof", N = "seungNew"; // -b가 남남동쪽의 앞마당이다
  const H = 8.8, R = 14.6, body = rect(-10.7, -14, 10.4, 17), front = rect(-5.2, -18.7, 11.6, -12.6), tower = rect(-5.4, -21.6, 0.1, -16.4), side = rect(-13, -15.8, -10.7, -5.2), T = 11.4;
  m.ring(body, -3, H, S); m.solid(body, 12); { const c = -0.15, k = (R - H) / 10.55; for (const s of [-1, 1]) { const e = c + s * 10.95, h = H - 0.4 * k; m.plate(s < 0 ? [[e, 17.3, h], [e, -14.2, h], [c, -14.2, R], [c, 17.3, R]] : [[e, -14.2, h], [e, 17.3, h], [c, 17.3, R], [c, -14.2, R]], G); if (near(m)) s < 0 ? m.wall([e, 17.3], [e, -14.2], h - 0.3, h, "seungDark") : m.wall([e, -14.2], [e, 17.3], h - 0.3, h, "seungDark"); } for (const [a, b, z] of [[body[0], body[1], -14], [body[2], body[3], 17]]) { m.plate([[...a, H], [...b, H], [b[0], z, H + 0.35], [c, z, R + 0.4], [a[0], z, H + 0.35]], S); } }
  // 앞채와 계단탑
  m.ring(front, -3, T, N); m.cap(front, T - 0.4, "roof"); m.solid(front, T); m.ring(tower, -3, 19.6, N); m.cap(tower, 19.2, "roof"); m.solid(tower, 19); m.ring(side, -3, 7.4, S); m.cap(side, 7.4, "roof"); m.solid(side, 7);
  // 뒤쪽에서 양옆으로 난 박공
  for (const s of [-1, 1]) { const x = s < 0 ? -10.95 : 10.65, p = [x, s < 0 ? 16.6 : 9.4], q = [x, s < 0 ? 9.4 : 16.6]; m.wall(p, q, -3, H, S); tent(m, p, q, 6, H, 3.6, G, S, { eave: 0.25 }); }
  if (!near(m)) return;
  for (const [r, h] of [[front, T], [tower, 19.6]]) { const x = inset(r, -0.08); m.ring(x, h - 0.14, h + 0.1, PITCH); m.cap(x, h + 0.1, PITCH, { holes: [inset(r, 0.3)] }); m.ring([...inset(r, 0.3)].reverse(), h - 0.4, h + 0.1, N); }
  // 옛 예배당의 옆벽: 붙임기둥 사이의 길고 둥근 창
  for (const s of [-1, 1]) { const p = s < 0 ? body[3] : body[1], q = s < 0 ? body[0] : body[2], at = (b) => (s < 0 ? 17 - b : b + 14); for (let i = 0; i < 6; i++) { const b = -10.4 + i * 3.45; arched(m, p, q, at(b), 1.35, 1.9, 6.6, 0.68, { frame: "seungDark", glass: "seungGlass", k: 0.5, bars: 0, trim: 0.3 }); } for (let i = 0; i <= 6; i++) { const b = -12.1 + i * 3.45; m.box((s < 0 ? -10.7 : 10.4) + s * 0.14, b, 0.28, 0.62, -2, 7.2, S, { roof: "seungDark" }); m.box((s < 0 ? -10.7 : 10.4) + s * 0.2, b, 0.4, 0.8, 7.2, 7.75, "seungDark"); }
    const x = s < 0 ? -10.95 : 10.65, u = [x, s < 0 ? 16.6 : 9.4], v = [x, s < 0 ? 9.4 : 16.6]; for (const c of [1.9, 5.3]) arched(m, u, v, c, 1.35, 1.9, 6.6, 0.68, { frame: "seungDark", glass: "seungGlass", k: 0.5, bars: 0, trim: 0.3 }); arched(m, u, v, 3.6, 0.9, 8.6, 9.8, 0.45, { frame: null, glass: "seungGlass", k: 0.5, bars: 0, trim: 0 }); }
  arched(m, body[0], body[1], 10.55, 1.3, 11.7, 13, 0.6, { frame: "seungDark", glass: DUSK, k: 0.5, bars: 0 }); m.box(6.4, -10, 0.8, 0.8, 10, 13.7, S, { roof: "seungDark" }); m.box(6.4, -10, 1.05, 1.05, 13.1, 13.4, "seungDark");
  // 앞채의 창, 계단탑의 작은 창과 십자가
  const [a, b] = front, w = (s, e, l, h) => pane(m, a, b, s + 5.2, e + 5.2, l, h, "seungPane"); for (const [l, h] of [[5.3, 7.3], [8.4, 10.4]]) { w(0.5, 5.3, l, h); w(5.9, 7.3, l + 0.3, h - 0.1); } w(5.9, 7.4, 2.4, 4); w(1, 4.6, 1.5, 4); for (const h of [2.6, 5.8, 8.9]) for (const s of [1.2, 2.3]) pane(m, front[1], front[2], s, s + 0.7, h, h + 0.95, "seungPane"); for (let i = 0; i < 6; i++) for (const s of [0.5, 1.3]) pane(m, tower[0], tower[1], s, s + 0.55, 2.2 + i * 2.9, 2.75 + i * 2.9, "seungPane"); for (const s of [1.4, 2.9]) pane(m, tower[1], tower[2], s, s + 1, 18, 18.5, PITCH);
  m.box(-3.6, -21.75, 0.16, 0.16, 18, 22.8, ROOD); m.box(-3.6, -21.75, 1.7, 0.16, 21.3, 21.46, ROOD); m.line([-3.6, -21.9, 18.2], [-3.6, -21.9, 22.7], "red", { power: 0.7 }); m.line([-4.4, -21.9, 21.38], [-2.8, -21.9, 21.38], "red", { power: 0.7 });
  // 놋쇠빛 차양과 계단
  stairs(m, 0.8, 5.4, -20.6, -24.4, 1.5, { cheek: 0.3 }); { const r = rect(0.2, -20.6, 6, -18.7); m.ring(r, -1, 1.5, "gidan"); m.cap(r, 1.5, "gidan"); m.solid(r, 1.5); m.deck(r, 1.5); } const cover = [[0.4, -23], [5.8, -23], [5.8, -18.8], [0.4, -18.8]]; for (const h of [4.5, 4.95]) cover.forEach((p, i) => m.rod([...p, h], [...cover[(i + 1) % 4], h], 0.05, BRASS, { sides: 4 })); if (!m.lod) for (let i = 0; i <= 6; i++) { const x = 0.4 + i * 0.9; m.rod([x, -23, 4.95], [x, -18.8, 4.95], 0.03, BRASS, { sides: 4 }); m.rod([x, -23, 4.5], [x, -23, 4.95], 0.03, BRASS, { sides: 4 }); } m.cap(cover, 5, "clear"); m.cap(cover, 4.99, "clear", { down: true }); for (const x of [0.4, 5.8]) m.rod([x, -23, m.foot(x, -23)], [x, -23, 4.95], 0.07, BRASS, { sides: 6 });
  // 철골 종탑
  { const [x, y] = [14.6, -13.4], k = (h) => 0.95 - h * 0.035, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, h) => [x + c[i % 4][0] * k(h), y + c[i % 4][1] * k(h), h]; for (let i = 0; i < 4; i++) { m.rod(at(i, -0.3), at(i, 9), 0.07, LATTICE, { sides: 4 }); const o = m.at(at(i, 0)); m.posts.push([...o, 0.15, 8 + m.base]); for (let j = 0; j < 5; j++) { const h = 0.4 + j * 1.5; m.rod(at(i, h + 1.5), at(i + 1, h + 1.5), 0.045, LATTICE, { sides: 4 }); if (!m.lod) { m.rod(at(i, h), at(i + 1, h + 1.5), 0.035, LATTICE, { sides: 4 }); m.rod(at(i + 1, h), at(i, h + 1.5), 0.035, LATTICE, { sides: 4 }); } } } tent(m, [x - 0.95, y - 0.95], [x + 0.95, y - 0.95], 1.9, 9, 0.85, LATTICE, null, { eave: 0.3, both: true }); m.lathe(x, y, [[0.42, 7.3], [0.34, 7.7], [0.25, 8.1], [0, 8.2]], BRONZE, { n: 8 }); m.box(x, y, 0.1, 0.1, 9.8, 11.2, ROOD); m.box(x, y, 0.8, 0.1, 10.7, 10.8, ROOD); }
  m.sign("승동교회", 8.8, -18.7, 9.2, -90, 0.7, { ink: "#E7E1D2", glow: 1.2, most: 4 }); m.tree(7.8, -21.4, 3, 5); m.tree(-9.2, -21.5, 9, 0); m.pool(3, -23, 8, 0.8);
}

// ── 서울대학교 정문(1978): "국립 서울대학교"의 ㄱ, ㅅ, ㄷ을 겹쳐 '샤'로 읽히는 강철 문 ──
export function snugate(m) {
  put(m, -4031.3, -4435, 186.8, 17, 4); level(m, 0, 0, 0.05); const X = "snuSteel", D = 2.2, W = 0.8; // a는 서쪽(찻길), -b가 학교 바깥쪽이다
  // ㅅ: 나란한 두 틀과 그 사이의 가는 살, 두 틀을 잇는 토막
  const vee = (b, thick, k) => slab(m, [-8.4, b], [8.4, b], [[-1.5 + k, -2], [-0.2 - k, -2], [8.4, 9.5 + k * 1.5], [17 + k, -2], [18.3 - k, -2], [8.4, 11.2 - k * 1.5]], thick, X); vee(-D, W, 0); vee(D - W, W, 0); if (near(m)) vee(-0.25, 0.5, 0.25);
  if (near(m)) for (const s of [-1, 1]) for (const h of m.lod ? [2, 8] : [1.2, 3.2, 5.2, 7.2, 9.2]) m.box(s * (8.4 - (h + 0.85) / 1.345), 0, 0.5, (D - W) * 2, h, h + 0.42, X);
  // 서쪽 다리에 붙은 높은 기둥: 앞뒤 두 줄기, 꼭대기는 안쪽으로 꺾인 네모 틀, 바깥쪽으로 짧은 틀 둘
  const g = 0.9, a0 = 8.1, a1 = 9.2, top = 18; for (const b of [-D + W / 2, D - W / 2]) { m.box((a0 + a1) / 2, b, a1 - a0, W, -2, top, X); m.box((3.7 + a0) / 2, b, a0 - 3.7, W, top - g, top, X); for (const h of [15.4, 13.4]) m.box((a1 + 10.9) / 2, b, 10.9 - a1, W, h - 0.75, h, X); m.posts.push([...m.at([(a0 + a1) / 2, b]), 0.7, top + m.base], [...m.at([-7.9, b]), 0.8, 2 + m.base], [...m.at([7.4, b]), 0.8, 2 + m.base]); }
  m.box(4.15, 0, g, (D - W) * 2, top - 2, top, X); for (const b of [-D + W / 2, D - W / 2]) m.box(4.15, b, g, W, top - 2, top - g, X); for (const h of [15.4, 13.4]) m.box(10.55, 0, 0.7, (D - W) * 2, h - 0.75, h, X); if (near(m)) for (const h of [3.4, 7.6, 11.6]) m.box((a0 + a1) / 2, 0, 0.6, (D - W) * 2, h, h + 0.5, X);
  // 흰 돌을 깐 마당. 서쪽 가장자리는 찻길을 따라 휜다
  const east = (b) => -20 + (b + 10) * 0.11, west = (b) => (b < 4.6 ? 12.4 : 12.4 - (b - 4.6) * 0.284), floor = (a, b, z) => [a, b, m.foot(a, b) + z];
  const nb = m.lod ? 6 : 18, na = m.lod ? 3 : 6; sheet(m, Array.from({ length: nb + 1 }, (_, i) => { const b = -37 + (92 * i) / nb; return Array.from({ length: na + 1 }, (_, j) => floor(east(b) + ((west(b) - east(b)) * j) / na, b, 0.12)); }), "snuYard"); if (!near(m)) return;
  const INK2 = paint("#6E6F6C", MADE.stone), mark = (pts, skin, z = 0.17) => m.plate(pts.map(([a, b]) => floor(a, b, z)), skin), leaf = (a, b, turn, size) => { const c = Math.cos(turn), s = Math.sin(turn); mark([[-1, 0], [-0.3, -0.32], [0.5, -0.26], [1, 0], [0.5, 0.26], [-0.3, 0.32]].map(([x, y]) => [a + (x * c - y * s) * size, b + (x * s + y * c) * size]), INK2); };
  // 바닥의 교표: 월계관 안의 방패와 펜, 횃불
  { const [a, b] = [-0.4, 11.8]; if (!m.lod) for (let i = 0; i < 22; i++) { const t = -1.35 + (i / 21) * 2.7 - Math.PI / 2, r = i % 2 ? 4.7 : 3.9; leaf(a + Math.cos(t) * r, b + Math.sin(t) * r, t + Math.PI / 2 + (i % 2 ? -0.5 : 0.5) * Math.sign(Math.cos(t)), 0.75); } mark([[-2.6, -2.2], [2.6, -2.2], [2.6, 0.8], [1.6, 2.2], [0, 3], [-1.6, 2.2], [-2.6, 0.8]].map(([x, y]) => [a - x, b - y]), INK2); mark([[-2.2, -0.7], [2.2, -0.7], [2.2, 1.7], [-2.2, 1.7]].map(([x, y]) => [a + x, b + y]), "snuYard", 0.2); for (const [x, y, w] of [[-1.5, 1.05, 0.5], [-0.2, 1.05, 1.6], [-1.2, 0.2, 0.9], [0.9, 0.2, 1.1], [-0.6, -0.35, 1.8]]) mark([[a + x - w / 2, b + y - 0.13], [a + x + w / 2, b + y - 0.13], [a + x + w / 2, b + y + 0.13], [a + x - w / 2, b + y + 0.13]], INK2, 0.23); }
  if (!m.lod) for (let i = 0; i < 34; i++) { const b = -33 + rough(i, 1) * 84, a = east(b) + 1.5 + rough(i, 2) * (west(b) - east(b) - 3); if (Math.hypot(a + 0.4, b - 11.8) > 6.5 && Math.abs(b) > 4) leaf(a, b, rough(i, 3) * 6, 0.5); }
  // 땅 밑으로 난 세모 빛우물
  { const tri = [[0.2, 38.2], [-3.3, 21.5], [4.2, 20.6]], c = m.foot(0.3, 26), r = inset(tri, 0.35), hh = c + 0.45; m.ring(tri, c - 2, hh, "gidan"); m.cap(r, c + 0.3, PITCH); m.ring([...r].reverse(), c, hh, "gidan"); tri.forEach((p, i) => { const j = (i + 1) % 3; m.plate([[...p, hh], [...tri[j], hh], [...r[j], hh], [...r[i], hh]], "gidan"); m.wall(p, tri[j], hh, hh + 1, "clear"); m.wall(tri[j], p, hh, hh + 1, "clear"); }); m.solid(tri, hh + 1); m.rim(r, hh + 0.03, "warm", { power: 0.5 }); }
  // 다리 밑의 돌말뚝, 동쪽의 낮은 돌담, 외등
  for (const [a, b] of [[-10.6, -2.6], [-10.9, 0], [-10.6, 2.6], [-8.6, -4], [-8.6, 4], [-6.4, -3.6], [-6.4, 3.6], [10.9, -2.6], [11.2, 0], [10.6, 2.6], [9, -4], [9, 4], [6.6, -3.6], [6.6, 3.6]]) { const h = m.foot(a, b); m.box(a, b, 0.62, 0.62, h - 0.3, h + 0.62, "gidan"); m.posts.push([...m.at([a, b]), 0.4, h + 0.7 + m.base]); }
  for (let i = 0; i < (m.lod ? 4 : 12); i++) { const n = m.lod ? 4 : 12, b0 = -30 + (78 * i) / n, b1 = -30 + (78 * (i + 1)) / n, r = [[east(b0) - 0.4, b0], [east(b0), b0], [east(b1), b1], [east(b1) - 0.4, b1]], h = m.foot(east(b0), (b0 + b1) / 2); m.prism(r, h - 1.2, h + 0.85, "gidan", "gidan"); m.solid(r, h + 0.85); }
  for (const b of [-26, -8, 12, 30]) { const a = east(b) + 1.2, h = m.foot(a, b); m.rod([a, b, h - 0.2], [a, b, h + 5.4], 0.09, LATTICE, { sides: 6 }); m.box(a + 0.5, b, 1.2, 0.25, h + 5.3, h + 5.42, LATTICE); m.spot([a + 0.9, b, h + 5.25], "warm", { size: 0.7, power: 0.7 }); m.pool(a + 0.9, b, 8, 0.7); m.posts.push([...m.at([a, b]), 0.15, h + 5 + m.base]); } m.pool(-7.5, 0, 6, 1); m.pool(7.5, 0, 6, 1);
}
