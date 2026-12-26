// 종로의 큰 건물: 국립현대미술관 서울과 종친부, 헌법재판소, 조계사, 천도교 중앙대교당, 운현궁과 양관, 서울역사박물관, 경희궁
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 위키미디어의 사진을 보고 만들었다. 사진이 모자란 뒷면과 옥상은 어림이다.
import { circle, rect } from "./tour-mason.js?v=20261226jong1";
import { awning, inset, long, mass, mix, out, plant, sheet, shift, slab, WHITE } from "./tour-site-kit.js?v=20261226jong1";
import { balustrade, court, fence, GRANITE, hall, house, put, WOOD, wing } from "./tour-site-hanok.js?v=20261226jong1";
import { cornice, dome, gable, pillar, stairs } from "./tour-site-stone.js?v=20261226jong1";
import { MADE, paint } from "./tour-world.js?v=20261226roof4";

const near = (m) => m.lod < 2, PI = Math.PI, INK = paint("#25282A", MADE.metal), SMOKE = paint("#59666C", 0.16), CREAM = paint("#CBC3B1", MADE.stone), PLASTER = paint("#D9D6CD", MADE.stone), POLE = paint("#A9ADAE", MADE.metal), BRASS = paint("#A5884F", MADE.metal);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const from = (x, y, deg) => { const c = Math.cos((deg * PI) / 180), s = Math.sin((deg * PI) / 180); return (a, b) => [x + a * c - b * s, y + a * s + b * c]; }; // 큰 터의 틀에서 잰 자리를 세상의 자리로
const post = (m, a, b, r, high) => { const [x, y] = m.at([a, b]); m.posts.push([x, y, r, high + m.base]); };

// 둥근 무지개의 꼴 [[벽을 따라 m, 높이], ...]과, 그 둘레를 두르는 띠
const round = (s0, s1, low, spring, n = 8) => { const c = (s0 + s1) / 2, r = (s1 - s0) / 2; return [[s0, low], [s1, low], ...Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((PI * i) / n) * r, spring + Math.sin((PI * i) / n) * r])]; };
const hoop = (s0, s1, spring, wide, n = 8) => { const c = (s0 + s1) / 2, r = (s1 - s0) / 2, line = (k) => Array.from({ length: n + 1 }, (_, i) => [c + Math.cos((PI * i) / n) * k, spring + Math.sin((PI * i) / n) * k]); return [...line(r + wide), ...line(r).reverse()]; };
// 벽 p-q에 붙인 판
const stick = (m, p, q, shape, skin, off = 0.06) => { const l = long(p, q), d = out(p, q, off); m.plate(shape.map(([s, h]) => [...shift(mix(p, q, s / l), d), h]), skin); };
// 벽 p-q에 늘어선 둥근 무지개문. 뒤가 뚫려 있다
function arcade(m, p, q, n, low, spring, top, pier, thick, skin) {
  const w = long(p, q) / n, k = m.lod ? 4 : 8;
  for (let i = 0; i < n; i++) { const s = i * w, e = s + w, r = w / 2 - pier; slab(m, p, q, [[s, low], [s + pier, low], ...Array.from({ length: k + 1 }, (_, j) => [s + w / 2 - Math.cos((PI * j) / k) * r, spring + Math.sin((PI * j) / k) * r]), [e - pier, low], [e, low], [e, top], [s, top]], thick, skin); }
}
// 층마다 안으로 좁아지는 네모 지붕. levels [[안으로 m, 높이], ...]
function tent(m, [a0, b0, a1, b1], levels, skin, top = skin) {
  const at = (d) => rect(a0 + d, b0 + d, a1 - d, b1 - d), list = m.lod > 1 ? [levels[0], levels.at(-1)] : levels;
  list.slice(1).forEach(([d, h], i) => { const [e, k] = list[i], low = at(e), high = at(d); low.forEach((p, j) => { const n = (j + 1) % 4; m.plate([[...p, k], [...low[n], k], [...high[n], h], [...high[j], h]], skin); }); });
  const [d, h] = list.at(-1); m.cap(at(d), h, top);
}
// 여덟아홉 칸으로 꺾인 큰 글자의 세로 간판: 위에서 아래로 한 자씩
const column = (m, text, a, b, h, face, one, more) => [...text].forEach((c, i) => m.sign(c, a, b, h + one * (text.length - 1 - i), face, one * 0.78, { most: one, ...more }));

// ── 국립현대미술관 서울 ──
// 붉은 벽돌의 옛 기무사 건물이 길가에 서고, 그 뒤로 상앗빛 도판을 두른 낮은 상자들이 여러 마당을 둘러싼다. a는 동쪽, b는 북쪽
const MMCA = [-1191.7, 8065.8, -8.95], yard = from(...MMCA);
export function mmca(m) {
  put(m, ...MMCA, 60, 60); const zero = m.base, T = "mmcaTile", G = "mmcaGlass", R = "mmcaRoof", seat = (a, b) => { m.base = zero; level(m, a, b); };
  const box = (ring, h, skin = T, roof = R) => { m.ring(ring, -4, 0, skin, { blank: true }); mass(m, ring, 0, h, skin, { roof, lip: 0.9 }); m.solid(ring, h); };
  // 옛 기무사(경성의학전문학교 부속의원, 1933): 세 층의 긴 벽돌 건물. 북서쪽 모서리가 둥글다
  seat(-49, -35); const K = [[-46.8, -78.5], [-31.4, -78.5], [-30.2, 9.1], [-43.4, 9.2], [-45.3, 8.2], [-46.2, 6.2]], H = 12.6;
  m.ring(K, -4, 0.7, "mmcaStone", { blank: true }); m.ring(K, 0.7, H, "gimuBrick"); m.cap(K, H - 0.6, "roof"); m.solid(K, H + 0.8);
  if (near(m)) {
    for (const [h, k] of [[4.5, 0.22], [8.5, 0.22], [H, 0.8]]) { const e = inset(K, h === H ? -0.3 : -0.1); m.prism(e, h, h + k, "mmcaStone", null, { under: PLASTER }); m.cap(e, h + k, PLASTER, { holes: h === H ? [[...inset(K, 0.35)]] : [] }); }
    m.ring([...inset(K, 0.35)].reverse(), H - 0.6, H + 0.8, PLASTER); m.box(-39, -46.5, 7, 5, H - 0.6, H + 2.8, "mmcaStone", { roof: "roof" }); plant(m, H - 0.6, [[-36, -64, 6, 4, 1.6], [-37, -14, 8, 4, 1.5]]);
    const W = -47.1; m.box(W, -33, 1.2, 9, 0, H + 1.7, "gimuPlain", { roof: PLASTER }); for (let i = 0; i < 3; i++) m.wall([W - 0.66, -30.4 - i * 1.8], [W - 0.66, -31.6 - i * 1.8], 5.2, H - 0.4, G, { n: 1, m: 2 });
    m.box(W - 2, -33, 4.6, 7.4, 3.9, 4.6, PLASTER); for (const b of [-36.1, -29.9]) m.box(W - 3.7, b, 0.7, 0.7, -1, 3.9, PLASTER); m.wall([W - 0.68, -30.6], [W - 0.68, -35.4], 0, 3.4, "door"); m.sign("국립현대미술관 서울", W - 4.35, -33, 4.02, 180, 0.42, { ink: "#33383A", glow: 1.6, most: 6 }); if (!m.lod) m.pool(W - 4, -33, 8, 0.8);
  }
  // 서쪽 큰 상자: 남쪽 끝을 뚫어 삼청로와 미술관마당을 잇는 문을 냈다
  seat(-36, 32); const P = rect(-34, 38.6, -8.6, 66), top = 12.4, gate = 7.6; box(P, top);
  m.ring(rect(-34, 29.2, -8.6, 31.2), -3, top, T); m.cap(rect(-34, 29.2, -8.6, 31.2), top, T); m.solid(rect(-34, 29.2, -8.6, 31.2), top);
  for (const r of [rect(-34, 31.2, -29.5, 38.6), rect(-13, 31.2, -8.6, 38.6)]) m.prism(r, gate, top, T, T, { under: PLASTER });
  if (near(m)) {
    m.wall([-8.6, 38.52], [-34, 38.52], -1, gate, PLASTER); m.wall([-34, 31.28], [-8.6, 31.28], -1, gate, PLASTER); m.wall([-34, 38.5], [-8.6, 38.5], -1, top - 0.8, PLASTER); m.wall([-8.6, 31.3], [-34, 31.3], -1, top - 0.8, PLASTER);
    const w = (b0, b1, h, k, skin, off = 0.08, more) => m.wall([-34 - off, b1], [-34 - off, b0], h, k, skin, more); // 삼청로 쪽 벽에 붙이는 것
    w(39.6, 60, 0, 3.4, G, 0.08, { m: 1 }); w(46.4, 50.2, 0, 3.3, "door", 0.14); m.box(-34.5, 49.8, 1.4, 20.8, 3.4, 3.65, INK); for (const [b, k] of [[53.6, 0], [57.2, 1], [60.8, 2]]) w(b - 1.55, b + 1.55, 3.9, 11.6, k === 1 ? INK : "mmcaBanner", 0.12); column(m, "현대미술", -34.14, 57.2, 5.2, 180, 1.4, { ink: "#E9E6DC", glow: 1.4 }); for (const b of [43, 47.6]) w(b - 1.05, b + 1.05, 6, 8.2, G, 0.06, { n: 1, m: 1 });
    m.box(-13, 45, 7, 3, top - 0.9, top + 0.5, "greenhouse", { roof: "greenhouse" }); m.box(-15, 57, 4, 6, top - 0.9, top + 1, "louver"); if (!m.lod) { m.pool(-38, 35, 8, 0.9); m.pool(-22, 35, 8, 0.8); m.pool(-38, 49, 8, 0.9); m.wash([-34.1, 66], [-34.1, 38.6], 3.6, top, "warm", { power: 0.2 }); }
    // 문 앞의 검은 표지
    const [a, b] = [-45, 33]; m.box(a, b, 0.5, 2.3, m.foot(a, b) - 0.5, m.foot(a, b) + 5.4, INK); column(m, "국립현대미술관", a - 0.26, b + 0.5, m.foot(a, b) + 0.7, 180, 0.52, { ink: "#EDEBE4", glow: 2.2 }); m.sign("MMCA", a - 0.26, b, m.foot(a, b) + 4.5, 180, 0.55, { ink: "#EDEBE4", glow: 2.2, most: 2 }); m.solid(rect(a - 0.3, b - 1.2, a + 0.3, b + 1.2), 5);
  }
  // 북서쪽의 작은 상자와 유리 모퉁이, 북쪽 동
  seat(-40, 64); m.ring(rect(-42, 62, -33.9, 66), -3, 4, G); m.cap(rect(-42, 62, -33.9, 66), 4, "ntsWhite"); box([[-42, 66], [-24, 66], [-24, 72], [-17.4, 72], [-17.4, 88.6], [-42, 88.6]], 8.8, T, "ntsTan"); if (near(m)) { m.prism(rect(-42.2, 65.8, -36.6, 71), -1, 8.3, G, "ntsWhite"); m.box(-29, 81, 10, 8, 7.9, 9.5, "greenhouse", { roof: "greenhouse" }); }
  seat(8, 74); box([[-15.8, 66.2], [38.4, 66.2], [38.4, 89], [24, 89], [24, 82.3], [-15.8, 82.3]], 10.8); if (near(m)) { plant(m, 9.9, [[-6, 74, 9, 6, 2.2], [6, 75, 11, 7, 2.8, "louver"], [17, 73, 6, 5, 1.8]]); m.wall([-6, 66.12], [14, 66.12], 0.2, 7.4, G, { m: 2 }); for (let i = 0; i < 6; i++) m.wall([22 - i * 6, 82.38], [18.6 - i * 6, 82.38], 5.6, 7.6, G, { n: 2, m: 1 }); }
  // 동쪽 동: 종친부 쪽으로 팔을 뻗는다
  seat(30, 40); box([[15.6, 40.2], [46.2, 40.2], [46.2, 56], [76, 56], [76, 65], [15.6, 65]], 11.4); if (near(m)) { m.cap(rect(30.5, 41, 37.5, 48.6), 10.62, INK); plant(m, 10.5, [[27, 59, 9, 5, 2], [23, 51, 6, 4, 1.4], [40, 60, 5, 4, 1.6]]); m.wall([18, 40.12], [44, 40.12], 0, 4, G, { m: 1 }); m.wall([46.28, 42], [46.28, 54], 5.2, 8.6, G, { m: 1 }); m.wall([50, 55.92], [74, 55.92], 0.6, 3.6, G, { m: 1 }); if (!m.lod) m.pool(31, 37, 11, 0.7); }
  // 안마당을 남쪽에서 막는 낮은 유리 복도
  seat(4, 38); m.ring(rect(-8.6, 36, 15.6, 40.2), -3, 4, G); m.prism(rect(-9.2, 33.8, 20, 40.6), 4, 4.6, "mmcaStone", "ntsWhite", { under: WHITE }); m.solid(rect(-8.6, 36, 15.6, 40.2), 4.6);
  // 미술관마당과 남쪽 동
  if (near(m)) { m.base = zero; court(m, -29.8, -9.6, 15, 29, "mmcaPave"); court(m, 16, -2, 50, 29, "lawn"); court(m, -52, 29, -8.6, 38.6, "mmcaPave", { lift: 0.07 }); m.box(15.5, 9, 0.5, 34, m.foot(15.5, 9) - 1, m.foot(15.5, 9) + 0.75, "mmcaStone"); }
  seat(-8, -9); box(rect(-30.2, -29.6, 14.4, -10.2), 10.2); if (near(m)) { m.wall([13, -10.12], [-29, -10.12], 0, 4.4, G, { m: 1 }); m.wall([6, -10.12], [-20, -10.12], 6, 8.6, G, { m: 1 }); m.box(-8, -9.4, 43, 1.8, 4.4, 4.8, INK); m.wall([-9, -10.02], [-14, -10.02], 0, 3.4, "door"); plant(m, 9.3, [[-14, -19, 5, 7, 1.3], [-22, -24, 4, 3, 1.8]]); if (!m.lod) for (const a of [-22, -8, 6]) m.pool(a, -6, 9, 0.8); }
  seat(30, 0); box(rect(14.4, -35.8, 48.1, -2.4), 12.8); if (near(m)) { m.prism(rect(14.2, -36, 21.6, -29), 0, 13.2, G, "greenhouse"); m.wall([46, -2.32], [18, -2.32], 0, 4.2, G, { m: 1 }); m.wall([48.18, -30], [48.18, -7], 1, 4.6, G, { m: 1 }); m.wall([40, -2.3], [34, -2.3], 6.4, 10.8, G, { m: 1 }); m.cap(rect(40.6, -31, 47, -6), 12, "ntsWhite"); m.box(34.5, -21, 3, 3, 11.9, 13.6, "louver"); }
  // 회색 지붕의 공연장, 옛 건물과 새 건물 사이의 서울박스
  seat(24, -84); box([[11.6, -83.3], [37.8, -83.3], [38, -50.2], [40.8, -50.2], [40.8, -40.2], [11.6, -40.2]], 11.6, T, "mmcaSeam");
  seat(-10, -79); m.ring(rect(-31.4, -78.4, 11.6, -54), -3, 5.4, T); m.cap(rect(-31.4, -78.4, 11.6, -54), 5.4, R); m.solid(rect(-31.4, -78.4, 11.6, -54), 5.4); m.ring(rect(-24, -54, 6.4, -30.4), 0, 14.2, G); m.cap(rect(-24, -54, 6.4, -30.4), 14.2, "ntsWhite"); m.solid(rect(-31.4, -54, 11.6, -29.6), 14); m.cap(rect(-31.4, -54, 11.6, -29.6), 7.6, "ntsWhite");
  if (near(m)) { m.ring(inset(rect(-24, -54, 6.4, -30.4), -0.3), 13.6, 14.7, INK); for (let i = 0; i < 3; i++) m.box(-28, -50 + i * 7.6, 6, 5.4, 7.6, 9.2, WHITE, { roof: "greenhouse" }); for (let i = 0; i < 3; i++) m.box(8 + i * 1.6 - 0.6, -44, 0.7, 14, 7.6, 8.7, WHITE); m.box(-10, -66, 13, 9, 5.4, 6.2, PLASTER, { roof: "lawn" }); plant(m, 5.4, [[-25, -67, 6, 4, 1.6], [4, -70, 6, 4, 1.8, "louver"]]); m.wall([-28, -78.48], [8, -78.48], 0.6, 3.8, G, { m: 1 }); if (!m.lod) m.pool(-10, -82, 10, 0.6); }
}

// ── 종친부 경근당과 옥첩당: 넓은 월대를 앞에 두고 서쪽을 본다 ──
export function jongchinbu(m) {
  const o = { ny: 3, bracket: 0.55, eave: 2.1, white: true, beasts: 3, lift: 0.8 };
  house(m, ...yard(73.8, 17.7), 265.5, 25.4, 14.6, { ...o, nx: 7, foot: 1.1, tall: 3.7, rise: 4.7, title: "敬 近 堂", titleWide: 2.4, wash: true }); const pad = rect(-10, -14.2, 10, -6.6); m.ring(pad, -2, 0.85, "gidan"); m.cap(pad, 0.85, "paving"); m.solid(pad, 0.85); m.deck(pad, 0.85); if (near(m)) for (const a of [-6.4, 0, 6.4]) stairs(m, a - 1.3, a + 1.3, -14.2, -15.4, 0.85, { cheek: 0.35, step: 0.28 });
  house(m, ...yard(79.4, -9.8), 261.3, 18.4, 13.4, { ...o, nx: 5, foot: 0.8, tall: 3.4, rise: 4.1, title: "玉 牒 堂", titleWide: 2.2 });
  wing(m, ...yard(79.6, 2.4), 7, 4.4, 81, null, { foot: 0.7, tall: 2.7 }); if (near(m)) { put(m, ...MMCA); court(m, 50, -24, 62, 34, "courtSand"); }
}

// ── 헌법재판소: 아홉 송이 무궁화를 새긴 화강석 궁전. 옥상 뜰 가운데에 푸른 돔이 있다 ──
const JUDGE = [-822.9, 7957.9, 109.08], FLOWER = paint("#BFBCB3", MADE.stone), RELIEF = paint("#A5A29A", MADE.stone), HEDGE = paint("#465336"), PATINA = paint("#8DA899", MADE.metal);
const disc = (a, b, h, r, n, turn = 0) => circle(0, 0, r, n).map(([x, y]) => { const c = Math.cos(turn), s = Math.sin(turn); return [a + x * c - y * s, b, h + x * s + y * c]; });
function hibiscus(m, a, b, h, r) { // 앞(-b)을 보는 무궁화 돋을새김
  m.plate(disc(a, b, h, r, 12), RELIEF); for (let i = 0; i < 5; i++) { const t = PI / 2 + (i * PI * 2) / 5; m.plate(disc(a + Math.cos(t) * r * 0.52, b - 0.07, h + Math.sin(t) * r * 0.52, r * 0.4, 6, t), FLOWER); } m.plate(disc(a, b - 0.12, h, r * 0.2, 5), RELIEF);
}
export function constitution(m) {
  put(m, ...JUDGE, 80, 38); level(m, 0, -24); const S = "judgeStone", A = rect(-41, -19.2, 40.4, 19.1), F = -19.2, B = 3.6, U = 13.4, V = 15.2, X = 18, H = 20.5, n = (i) => (i % 2 ? { n: 8 } : { n: 18 }), at = (k) => -41 + 3.62 + k * 4.12;
  m.ring(A, -4, B, "judgeBase"); mass(m, A, B, U, "judgeTall", { roof: null, side: n }); m.ring(A, U, V, S); mass(m, A, V, X, "judgeAttic", { roof: null, side: n }); m.ring(A, X, H, S); m.cap(A, H - 1, "judgeGarden"); m.solid(A, H);
  for (const s of [-1, 1]) { // 양 끝의 낮은 날개와 둥근 끝
    const a0 = s < 0 ? -48 : 40.4, r = rect(a0, -11, a0 + 7.6, 11.4); m.ring(r, -4, B, "judgeBase"); mass(m, r, B, U, "judgeTall", { roof: null }); m.ring(r, U, V, S); m.cap(r, V, "deckRoof"); m.solid(r, V);
    const c = s < 0 ? -48 : 48; m.lathe(c, 0, [[5.2, -4], [5.2, B, S], [5, U, "judgeTall"], [5.4, U + 0.1, S], [5.4, V, S], [0, V, "deckRoof"]], S, { from: s < 0 ? 90 : -90, to: s < 0 ? 270 : 90, n: m.lod ? 6 : 12 });
  }
  if (near(m)) {
    for (const [h, k, d] of [[U, 0.6, 0.65], [V - 0.35, 0.35, 0.3], [X, 0.55, 0.6], [H - 0.35, 0.35, 0.25]]) { const e = inset(A, -d); m.prism(e, h, h + k, S, null, { under: FLOWER }); m.cap(e, h + k, FLOWER, { holes: [[...inset(A, 0.45)]] }); } m.ring([...inset(A, 0.45)].reverse(), H - 1, H, S);
    for (let k = 0; k < 19; k++) for (const [b, d] of [[F, -1], [19.1, 1]]) { if (d > 0 && m.lod) continue; m.box(at(k), b + d * 0.22, 1.36, 0.44, B, U, S, { roof: null }); if (d < 0 && !m.lod) m.box(at(k), b - 0.3, 1.56, 0.62, U - 0.55, U, S, { roof: null }); }
    if (!m.lod) for (let k = 1; k < 18; k += 2) hibiscus(m, at(k), F - 0.08, 16.55, 0.98);
    // 현관: 여섯 칸을 가로지른 돌띠와 그 밑의 검은 차양
    m.box(0, F - 0.55, 25.4, 1.2, 6.9, 8.3, S, { under: FLOWER }); m.wall([-12.3, F - 0.1], [12.3, F - 0.1], 0, 3.6, "hallGlass", { m: 1 }); for (let k = 6; k < 13; k++) m.box(at(k), F - 0.65, 1.5, 1.3, 0, 6.9, S, { roof: null }); m.wall([-3.3, F - 0.18], [3.3, F - 0.18], 0, 3.2, "door"); awning(m, [-13.6, F - 0.4], [13.6, F - 0.4], 8.4, 4, { thick: 0.85, skin: INK, under: paint("#4B4F51", 0.1), posts: 4, r: 0.3, light: 1 });
    // 옥상의 뜰과 돔: 흰 돌집 위에 청록색 둥근 지붕
    const Q = rect(-17, -8.4, 17, 8.4); m.ring(Q, H - 1, H + 3.4, S); m.cap(Q, H + 3.4, "ntsWhite"); m.lathe(0, 0, [[7.6, H + 3.4], [7.6, H + 4.7], [7.2, H + 4.9]], S, { n: m.lod ? 14 : 28 }); dome(m, 0, 0, 7.2, H + 4.9, 5, PATINA, { top: 1.2, n: 28 }); if (!m.lod) for (let i = 0; i < 16; i++) { const t = (i / 16) * PI * 2, p = (k) => [Math.cos(t) * 7.26 * Math.cos(k), Math.sin(t) * 7.26 * Math.cos(k), H + 4.9 + 5.04 * Math.sin(k)]; for (let j = 0; j < 3; j++) m.rod(p(j * 0.45), p((j + 1) * 0.45), 0.07, PATINA, { sides: 3 }); }
    for (const a of [-24.5, 22.5]) m.cap(rect(a - 4.4, -7.4, a + 4.4, 6.6), H - 0.9, INK); m.box(-13, 13.5, 6, 4, H - 1, H + 1.6, "louver"); m.box(12, 13.5, 5, 4, H - 1, H + 1.6, "louver"); if (!m.lod) for (let i = 0; i < 30; i++) { const a = -38 + ((i * 7.37) % 76), b = i % 3 ? -14.6 + ((i * 1.9) % 3.6) : 14 + ((i * 1.3) % 3), r = 0.8 + ((i * 0.37) % 0.8); m.lathe(a, b, [[r * 0.7, H - 1.1], [r, H - 0.6 + r * 0.6], [r * 0.6, H - 0.6 + r * 1.5], [0, H - 0.6 + r * 1.9]], HEDGE, { n: 6, smooth: true }); }
  } else { m.box(0, 0, 34, 17, H - 1, H + 3.4, S); dome(m, 0, 0, 7.2, H + 3.4, 6.4, PATINA); return; }
  // 앞뜰: 물이 흐르는 돋을새김 돌담, 깃대, 돌기둥 문
  const low = m.foot(0, -48), wall = [[-22, -47.2], [-12, -49], [0, -49.6], [12, -49], [20, -47.2]]; wall.slice(1).forEach((q, i) => { const p = wall[i], r = [p, q, [q[0], q[1] + 0.7], [p[0], p[1] + 0.7]]; m.prism(r, low - 1, low + 1.7, i === 1 || i === 2 ? "judgeRelief" : S, FLOWER); m.solid(r, low + 1.7); }); for (let i = 0; i < 6 && !m.lod; i++) m.lathe(-17.5 + i * 6.6, -51.4, [[0.5, low - 0.2], [0.8, low + 0.35], [0.5, low + 0.9], [0, low + 1.05]], HEDGE, { n: 8, smooth: true });
  for (const [a, c, d] of [[-10, "#D6D6D2", 1], [10, "#3B5480", 1]]) { const g = m.foot(a, -34); m.rod([a, -34, g - 0.3], [a, -34, g + 11], 0.08, POLE, { thin: 0.05 }); m.plate([[a + 0.1, -34, g + 8.7], [a + 2.7 * d, -34, g + 8.4], [a + 2.7 * d, -34, g + 10.3], [a + 0.1, -34, g + 10.6]], paint(c, 0.05), { both: true }); }
  for (const [a, w, t] of [[-13.4, 2.3, 3.7], [-7.4, 2.7, 4.5], [7.4, 2.7, 4.5], [13.4, 2.3, 3.7]]) { const g = m.foot(a, -62); m.box(a, -62, w + 0.3, w + 0.3, g - 1, g + 0.5, "judgeRock"); m.box(a, -62, w, w, g + 0.5, g + t, "judgeRock"); m.box(a, -62, w + 0.5, w + 0.5, g + t, g + t + 0.3, GRANITE); m.box(a, -62, w * 0.45, w * 0.45, g + t + 0.3, g + t + 1, paint("#E3DDC9", 0.7), { roof: GRANITE }); m.solid(rect(a - w / 2, -62 - w / 2, a + w / 2, -62 + w / 2), g + t); if (!m.lod && w > 2.5) { m.box(a, -62 - w / 2 - 0.05, 0.72, 0.1, g + 1, g + 3.9, INK); column(m, "헌법재판소", a, -62 - w / 2 - 0.1, g + 1.12, 270, 0.54, { ink: "#D8B866", glow: 1.4 }); } }
  for (const s of [-1, 1]) { const g = m.foot(s * 10, -62); if (!m.lod) for (let i = 0; i < 11; i++) m.box(s * 10.4 - 1.75 + i * 0.35, -62, 0.09, 0.09, g + 0.1, g + 2, INK, { roof: null }); m.box(s * 10.4, -62, 3.6, 0.12, g + 1.75, g + 1.9, INK); m.box(s * 10.4, -62, 3.6, 0.12, g + 0.2, g + 0.35, INK); const a0 = s < 0 ? -30.6 : 14.7, a1 = s < 0 ? -14.7 : 46, k = m.foot((a0 + a1) / 2, -62); m.prism(rect(a0, -62.4, a1, -61.8), k - 1.4, k + 2.5, S, GRANITE); m.solid(rect(a0, -62.4, a1, -61.8), k + 2.5); }
  if (!m.lod) { for (const a of [-30, -18, 18, 30]) m.wash([a - 6, F - 0.3], [a + 6, F - 0.3], 0, U, "warm", { power: 0.2 }); m.pool(0, -58, 10, 0.8); }
}

// ── 헌법재판소 별관: 돌기둥이 둘러선 네모난 세 층 집 ──
export function constitutionannex(m) {
  put(m, -764.8, 7924.6, 109.62, 36, 39); level(m, -4, -22); const S = "judgeStone", A = rect(-18.2, -19.8, 18.2, 19.8), H = 11.8; m.ring(A, -4, 0, S); mass(m, A, 0, H, "judgeFin", { roof: "judgeGarden", lip: 0.8 }); m.solid(A, H);
  if (!near(m)) return; const E = inset(A, -1.5); for (const [h, k] of [[7.9, 0.6], [H - 0.7, 1]]) { m.prism(E, h, h + k, S, null, { under: FLOWER }); m.cap(E, h + k, FLOWER, { holes: [[...inset(A, h > 9 ? 0.6 : -0.02)]] }); }
  E.forEach((p, i) => { const q = E[(i + 1) % 4], n = Math.round(long(p, q) / 3.3), d = out(p, q, -0.4); for (let k = 0; k < n; k++) { if (m.lod && i > 1) continue; const [a, b] = shift(mix(p, q, k / n), d); m.box(a, b, 0.75, 0.75, -2, H - 0.7, S, { roof: null }); post(m, a, b, 0.4, H); } }); plant(m, H - 0.8, [[-4, 2, 10, 8, 3.4, S], [6, 6, 7, 8, 1.8, "louver"], [-3, -9, 12, 4, 1.4, "louver"]]);
  m.wall([-6, -19.88], [6, -19.88], 0, 3.6, "hallGlass", { m: 1 }); m.sign("헌법재판소 별관", 0, -21.4, 8.02, 270, 0.4, { ink: "#4A4A46", glow: 1.4, most: 8 }); if (!m.lod) { m.pool(0, -23, 10, 0.8); m.wash([-18, -19.9], [18, -19.9], 0, 8, "warm", { power: 0.25 }); }
}

// ── 조계사 ──
const LAMPS = ["#A8403A", "#C39A3F", "#46698C", "#5A8355", "#B65A80", "#C07A3E"].map((h) => paint(h, 0.95)), PAPER = paint("#D9D2BF", 0.9), STUPA = paint("#C6C0B3", MADE.stone), BRONZE = paint("#5E6B5C", MADE.metal), HIDE = paint("#B98C55", 0.05), BARK = paint("#5B4C3F");
const lamp = (m, a, b, h, r, skin) => m.lathe(a, b, [[r * 0.15, h - r * 0.8], [r, h - r * 0.1], [r * 0.72, h + r * 0.55], [r * 0.2, h + r * 0.8]], skin, { n: 5, smooth: true });
const bead = (m, a, b, h, r, skin) => m.lathe(a, b, [[0, h - r * 0.85], [r, h], [0, h + r * 0.85]], skin, { n: 5, smooth: true });
// 마당 위에 줄줄이 매단 연등. 줄마다 빛깔이 다르고 가운데가 조금 처진다
function lamps(m, a0, a1, b0, b1, high, { step = 1.75, gap = 2.2, hue = 0 } = {}) {
  if (m.lod > 1) return; const n = Math.round((a1 - a0) / step), k = Math.round((b1 - b0) / gap), g = m.foot((a0 + a1) / 2, (b0 + b1) / 2), top = g + high;
  for (let j = 0; j <= k; j++) {
    const b = b0 + ((b1 - b0) * j) / k, skin = LAMPS[(j + hue) % LAMPS.length], dip = (a) => top - 0.55 * Math.sin((PI * (a - a0)) / (a1 - a0));
    if (m.lod) { for (let i = 0; i < 4; i++) { const p = a0 + ((a1 - a0) * i) / 4, q = p + (a1 - a0) / 4; m.plate([[p, b, dip(p) - 0.3], [q, b, dip(q) - 0.3], [q, b, dip(q) + 0.2], [p, b, dip(p) + 0.2]], skin, { both: true }); } continue; }
    for (let i = 0; i < 4; i++) { const p = a0 + ((a1 - a0) * i) / 4, q = p + (a1 - a0) / 4; m.rod([p, b, dip(p) + 0.4], [q, b, dip(q) + 0.4], 0.015, INK, { sides: 3 }); } for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; lamp(m, a, b, dip(a), 0.42, skin); }
  }
  for (const a of [a0 - 0.6, (a0 + a1) / 2, a1 + 0.6]) for (const b of [b0, b1]) { const f = m.foot(a, b); m.rod([a, b, f - 0.3], [a, b, top + 0.6], 0.07, paint("#6F7B4B"), { sides: 5 }); post(m, a, b, 0.12, top); }
}
const lantern = (m, a, b, h, s) => { const z = (k) => h + k * s; m.lathe(a, b, [[0.62 * s, z(-0.4)], [0.62 * s, z(0.3)], [0.2 * s, z(0.5)], [0.2 * s, z(1.7)], [0.5 * s, z(1.95)], [0.32 * s, z(2.08)], [0.32 * s, z(2.72)], [0.78 * s, z(2.76)], [0.2 * s, z(3.14)], [0.12 * s, z(3.5)], [0, z(3.6)]], STUPA, { n: m.lod ? 6 : 8 }); if (!m.lod) m.lathe(a, b, [[0.33 * s, z(2.2)], [0.33 * s, z(2.62)]], paint("#FFDFA6", 1.6), { n: 4 }); post(m, a, b, 0.5 * s, z(3)); };
const TEMPLE = [-1077.5, 7501.8, 2.65], shrine = from(...TEMPLE);
// 대웅전과 앞마당의 연등
export function jogyesa(m) {
  house(m, ...TEMPLE, 41.4, 27.8, { nx: 7, ny: 4, foot: 1.9, apron: 1.5, tall: 5.4, bracket: 1.7, eave: 3.9, rise: 7.6, f: 0.4, lift: 1.5, beasts: 5, big: 1.5, r: 0.42, steps: [1, 3], door: "danGold", title: "大 雄 殿", titleWide: 4.8, ink: "#D9B65A", board: "#121212", wash: true }); put(m, ...TEMPLE); const F = -13;
  if (!near(m)) return; for (const a of [-13, 13]) { const g = m.foot(a, F - 2.2); stairs(m, a - 2, a + 2, F + 0.4, F - 2.8, g + 1.6, { cheek: 0.4, step: 0.3 }); lantern(m, a * 0.55, F - 3.4, m.foot(a * 0.55, F - 3.4), 1.15); }
  court(m, -24, -42, 21.5, -13, "courtSand"); court(m, 21.5, -17, 60, 19, "courtSand"); 
}
// 앞마당의 연등과 늙은 회화나무
export function jogyelamps(m) {
  put(m, ...TEMPLE); lamps(m, -18, 19, -37, -18.4, 6.2); if (!near(m)) return;
  const [a, b] = [12, -27.4], g = m.foot(a, b), twig = (p, q, r, t) => m.rod(p, q, r, BARK, { thin: t, sides: m.lod ? 4 : 7 }); m.box(a, b, 4.2, 4.2, g - 0.5, g + 0.35, GRANITE, { roof: "courtSand" }); twig([a, b, g], [a + 0.5, b + 0.2, g + 6.4], 0.95, 0.7); post(m, a, b, 0.95, g + 8);
  const crown = (x, y, h, r) => m.lathe(x, y, [[0, h - r * 0.62], [r * 0.72, h - r * 0.42], [r, h], [r * 0.68, h + r * 0.5], [0, h + r * 0.72]], "pine", { n: m.lod ? 5 : 9, smooth: true });
  for (let i = 0; i < 6; i++) { const t = i * 1.13 + 0.4, d = 3.6 + (i % 3), top = g + 11.5 + ((i * 1.7) % 4), p = [a + 0.5 + Math.cos(t) * d, b + 0.2 + Math.sin(t) * d, top], s = [a + 0.5, b + 0.2, g + 5.4 + (i % 2)]; twig(s, p, 0.42, 0.16); crown(p[0], p[1], top + 0.6, 2.5 + (i % 2) * 0.5); for (const k of [-0.7, 0.8]) { const c = s.map((v, j) => v + (p[j] - v) * 0.6), e = [c[0] + Math.cos(t + k) * 2.6, c[1] + Math.sin(t + k) * 2.6, c[2] + 2.2]; m.lod || twig(c, e, 0.15, 0.06); if (!m.lod) crown(e[0], e[1], e[2] + 0.4, 1.7 + (i % 3) * 0.25); } } crown(a + 0.6, b, g + 17, 3);
  if (!m.lod) for (const p of [-14, 0, 14]) m.pool(p, -27, 10, 0.8);
}
// 극락전
export function geungnakjeon(m) {
  house(m, -1110.7, 7496.6, 78, 36.6, 15, { nx: 9, ny: 3, foot: 1, tall: 4.4, bracket: 1, eave: 2.4, rise: 4.8, lift: 0.9, title: "極 樂 殿", titleWide: 3, ink: "#D9B65A", wash: true });
}
// 범종루와 팔각십층탑
export function jogyetower(m) {
  put(m, -1116.9, 7469.9, 75.9, 12, 12); const at = m.base, up = 3.9, L = rect(-5, -5, 5, 5); m.ring(L, -2, up - 0.3, "danLime"); m.solid(L, up); m.prism(rect(-5.8, -5.8, 5.8, 5.8), up - 0.3, up, WOOD, WOOD, { under: WOOD }); balustrade(m, rect(-5.5, -5.5, 5.5, 5.5), up, { every: 1.4, tall: 0.95, skin: HIDE }); if (near(m)) { m.lathe(0.8, 0, [[0.98, up + 0.7], [0.96, up + 1], [0.86, up + 2.1], [0.6, up + 2.6], [0, up + 2.8]], BRONZE, { n: 16, smooth: true }); m.rod([-3, -0.7, up + 1.7], [-3, 0.6, up + 1.7], 0.95, HIDE, { sides: 14 }); }
  m.base = at + up; hall(m, { w: 9, d: 8.4, nx: 3, ny: 2, foot: 0, steps: [], tall: 3, bracket: 0.9, eave: 2.1, rise: 3.8, lift: 0.8, open: true, title: "梵 鐘 樓", titleWide: 2.2 });
  put(m, ...shrine(34.5, -5), 2.65); const g = m.foot(0, 0), eight = (r) => circle(0, 0, r, 8), pod = rect(-3.4, -3.4, 3.4, 3.4); m.prism(pod, g - 1, g + 0.6, "gidan", "paving"); m.solid(pod, g + 0.6); m.deck(pod, g + 0.6); m.lathe(0, 0, [[2.2, g + 0.6], [2.2, g + 1.1], [1.7, g + 1.4], [1.5, g + 2.2], [2, g + 2.6], [2, g + 2.8], [0, g + 2.8]], STUPA, { n: 8 }); m.solid(eight(2.1), g + 14); let z = g + 2.8;
  for (let i = 0; i < 10; i++) { const w = 1.24 - i * 0.082, t = i ? 0.42 : 1.15, e = w + 0.5 - i * 0.02; m.lathe(0, 0, [[w, z], [w, z + t], [e, z + t + 0.12], [e, z + t + 0.24], [w - 0.06, z + t + 0.5]], STUPA, { n: 8 }); z += t + 0.5; } m.lathe(0, 0, [[0.4, z - 0.02], [0.44, z + 0.3], [0.1, z + 0.5], [0.3, z + 0.9], [0.08, z + 1.3], [0.04, z + 2.4], [0, z + 2.5]], BRASS, { n: 8 }); if (!m.lod) { m.spot([0, -5, g + 0.4], [0, 0, g + 9], 0.9); m.pool(0, -4, 7, 0.6); balustrade(m, pod, g + 0.6, { every: 1.7, tall: 0.8, gaps: [[0, 2.5, 4.3]], skin: STUPA }); }
}
// 일주문: 우정국로 쪽을 보고, 처마 밑에 다섯 빛깔 연등을 늘어뜨린다
export function jogyesagate(m) {
  house(m, -1008.2, 7496.1, 93.15, 20, 11.2, { nx: 3, ny: 1, foot: 0.3, apron: 0.9, tall: 5.6, bracket: 1.5, eave: 3, rise: 4.6, lift: 1.1, big: 1.2, r: 0.42, open: true, steps: [] }); if (!near(m)) return;
  for (const a of [-7, -7 / 3, 7 / 3, 7]) for (const b of [-2.6, 2.6]) { m.lathe(a, b, [[0.6, 0.3], [0.56, 2.5], [0.42, 2.56]], GRANITE, { n: m.lod ? 6 : 10 }); post(m, a, b, 0.6, 6); }
  const f = -3.85; m.plate([[-4.9, f, 5.85], [4.9, f, 5.85], [4.9, f - 0.3, 7.5], [-4.9, f - 0.3, 7.5]], paint("#6E3A30", 0.1), { both: true }); m.plate([[-4.6, f - 0.05, 5.98], [4.6, f - 0.05, 5.98], [4.6, f - 0.31, 7.36], [-4.6, f - 0.31, 7.36]], paint("#15171A")); m.sign("大韓佛敎總本山曹溪寺", 0, f - 0.32, 6.3, 270, 0.82, { ink: "#D9B65A", glow: 0.8, most: 8.4 });
  if (m.lod) return; for (let j = 0; j < 5; j++) for (let i = 0; i < 22; i++) { const u = i / 21, a = -8.6 + 17.2 * u; bead(m, a, -5.3 + j * 0.22, 5.55 - j * 0.42 - 0.35 * Math.sin(u * PI), 0.25, LAMPS[[0, 3, 4, 2, 1][j]]); } for (let i = 0; i < 12; i++) bead(m, -6.4 + i * 1.16, 0.9, 5, 0.3, PAPER); m.pool(0, 0, 9, 1); m.pool(0, -8, 8, 0.8);
  put(m, ...TEMPLE); lamps(m, 27, 57, -8, 0.4, 5.6, { step: 2, gap: 2.8, hue: 2 }); m.pool(42, -4, 12, 0.8);
}

// ── 천도교 중앙대교당(1921): 붉은 벽돌과 화강석, 가운데에 높은 탑 ──
const CHD = "chdBrick", SASH = paint("#D5D1C6", 0.04), REDBRICK = paint("#8A4B3A");
// 창 하나: 유리와 흰 창살, 위에 벽돌과 돌을 번갈아 두른 무지개
function light(m, p, q, s0, s1, low, spring, { rows = 2, rim = 0.32, sill = true, teeth = REDBRICK } = {}) {
  const n = m.lod ? 3 : 7, r = (s1 - s0) / 2, c = s0 + r; stick(m, p, q, round(s0, s1, low, spring, n), SMOKE, 0.05); stick(m, p, q, hoop(s0, s1, spring, rim, n), CREAM, 0.07); if (m.lod) return;
  const bar = (a0, a1, h, k) => stick(m, p, q, [[a0, h], [a1, h], [a1, k], [a0, k]], SASH, 0.08); bar(c - 0.05, c + 0.05, low, spring + r); bar(s0, s0 + 0.09, low, spring); bar(s1 - 0.09, s1, low, spring); for (let i = 0; i <= rows; i++) bar(s0, s1, low + ((spring - low) * i) / rows - 0.04, low + ((spring - low) * i) / rows + 0.05);
  for (let i = 0; i < 4 && teeth; i++) { const t0 = (PI * (i * 2 + 0.6)) / 7.6, t1 = t0 + 0.3, at = (t, k) => [c + Math.cos(t) * k, spring + Math.sin(t) * k]; stick(m, p, q, [at(t0, r + 0.02), at(t0, r + rim), at(t1, r + rim), at(t1, r + 0.02)], teeth, 0.085); } if (sill) bar(s0 - 0.15, s1 + 0.15, low - 0.2, low);
}
export function cheondogyo(m) {
  put(m, -728.6, 7644.9, 10.79, 20, 36); level(m, 0, -22); const G = "chdStone", E = 10.4, F = -17.9, N = rect(-9.4, -10.2, 9.4, 15.2), W = rect(-10.5, F, 10.5, -10.2), D = rect(-7.3, 15.2, 7.3, 19.4);
  for (const [r, h] of [[N, 8.6], [W, E], [D, 6.4]]) { m.ring(r, -4, 1.5, G); m.ring(r, 1.5, h, CHD); m.solid(r, h + 3); }
  // 지붕: 예배당은 길이로, 앞채는 가로로 용마루를 놓는다
  const turn = (f) => { const [x, y] = [m.ux, m.uy]; [m.ux, m.uy] = [-y, x]; f(); [m.ux, m.uy] = [x, y]; }; // 돌린 틀에서 a는 뒤쪽(b), b는 왼쪽(-a)
  turn(() => gable(m, -12, -9.4, 15.2, 9.4, 8.6, 5.4, "chdRoof", { eave: 0.45, wall: CHD })); turn(() => gable(m, 15.2, -7.3, 19.4, 7.3, 6.4, 2.6, "chdRoof", { eave: 0.4, wall: CHD })); gable(m, -10.2, F + 0.3, 10.2, -10.2, E + 0.3, 3, "chdRoof", { eave: 0.1, wall: CHD });
  tower(m, F, G); if (!near(m)) return;
  m.ring(inset(W, -0.18), -1, 1.5, G); m.ring(inset(N, -0.18), -1, 1.5, G); m.cap(inset(W, -0.18), 1.5, CREAM); m.cap(inset(N, -0.18), 1.5, CREAM);
  // 앞채의 처마 돌띠와 양옆의 계단진 박공
  cornice(m, W, E - 0.7, 0.9, G, 0.45); for (let i = 0; i < 18 && !m.lod; i++) for (const s of [-1, 1]) m.box(s * (4.6 + i * 0.33), F - 0.12, 0.16, 0.2, E - 0.95, E - 0.68, CREAM);
  for (const s of [-1, 1]) { const x = s * 10.55, y0 = F - 0.15, y1 = -10, c = (y0 + y1) / 2, pts = [[y0, E - 0.1], [y0, E + 1.1], [y0 + 1, E + 1.1], [c - 0.7, E + 3.7], [c + 0.7, E + 3.7], [y1 - 1, E + 1.1], [y1, E + 1.1], [y1, E - 0.1]], p = s > 0 ? [[x, y0], [x, y1]] : [[x, y1], [x, y0]], l = y1 - y0, u = pts.map(([y, h]) => [s > 0 ? y - y0 : y1 - y, h]); slab(m, p[0], p[1], s > 0 ? [...u].reverse() : u, 0.5, CHD, CREAM);
    const a = [x - s * 0.05, s > 0 ? F : -10.2], b = [x - s * 0.05, s > 0 ? -10.2 : F]; for (const o of [1.2, 4.6]) { light(m, a, b, o, o + 1.7, 5.7, 7.9); light(m, a, b, o + 0.25, o + 1.45, 2, 3.4, { rows: 1 }); } stick(m, a, b, [[l / 2 - 0.35, E + 1], [l / 2 + 0.05, E + 1], [l / 2 + 0.05, E + 2.2], [l / 2 - 0.35, E + 2.2]], SMOKE); }
  // 앞면의 창, 벽돌 모서리의 흰 돌
  const P = [-10.5, F], Q = [10.5, F]; for (const s of [-1, 1]) for (const a of [5.7, 8.4]) { const o = 10.5 + s * a; light(m, P, Q, o - 0.75, o + 0.75, 5.7, 7.8); stick(m, P, Q, [[o - 0.65, 2], [o + 0.65, 2], [o + 0.65, 3.7], [o - 0.65, 3.7]], SMOKE); stick(m, P, Q, [[o - 0.95, 3.7], [o + 0.95, 3.7], [o + 0.95, 4.1], [o - 0.95, 4.1]], CREAM); if (!m.lod) { stick(m, P, Q, [[o - 0.05, 2], [o + 0.05, 2], [o + 0.05, 3.7], [o - 0.05, 3.7]], SASH, 0.09); stick(m, P, Q, [[o - 0.65, 2.8], [o + 0.65, 2.8], [o + 0.65, 2.9], [o - 0.65, 2.9]], SASH, 0.09); } }
  for (const s of [-1, 1]) for (let i = 0; i < (m.lod ? 0 : 3); i++) m.box(s * 10.28, F + 0.22, 0.62, 0.62, E - 3.4 + i * 0.75, E - 3.05 + i * 0.75, CREAM, { roof: null }); m.box(-7.6, F - 0.06, 5.8, 0.12, 4.9, 5.2, CREAM); m.box(7.6, F - 0.06, 5.8, 0.12, 4.9, 5.2, CREAM);
  // 옆면: 칸마다 버팀벽과 둥근 창
  for (const s of [-1, 1]) { const p = [s * 9.4, s > 0 ? -10.2 : 15.2], q = [s * 9.4, s > 0 ? 15.2 : -10.2], w = 25.4 / 7; for (let i = 0; i < 7; i++) { const o = i * w; light(m, p, q, o + w / 2 - 0.8, o + w / 2 + 0.8, 3.4, 6.2, { rows: 3 }); if (i) { const b = mix(p, q, o / 25.4)[1]; m.box(s * 9.8, b, 0.8, 0.85, -1, 6.6, CHD); const [x0, x1] = [s * 10.25, s * 9.4], y = [b - 0.47, b + 0.47]; m.plate(s > 0 ? [[x0, y[0], 6.6], [x0, y[1], 6.6], [x1, y[1], 7.8], [x1, y[0], 7.8]] : [[x0, y[1], 6.6], [x0, y[0], 6.6], [x1, y[0], 7.8], [x1, y[1], 7.8]], CREAM); for (const e of y) m.plate([[x0, e, 6.6], [x1, e, 6.6], [x1, e, 7.8]], CHD, { both: true }); } } m.box(s * 9.55, 2.5, 0.35, 25.4, 8.2, 8.6, CREAM); }
  // 뒤쪽 제단칸의 창
  for (const [p, q, list] of [[[7.3, 19.4], [-7.3, 19.4], [3, 7.3, 11.6]], [[7.3, 15.2], [7.3, 19.4], [2.1]], [[-7.3, 19.4], [-7.3, 15.2], [2.1]]]) for (const c of list) light(m, p, q, c - 0.6, c + 0.6, 2.6, 4.6);
  stick(m, [9.4, 15.2], [-9.4, 15.2], disc(9.4, 0, 11.4, 0.9, m.lod ? 8 : 14).map(([a, , h]) => [a, h]), CREAM); stick(m, [9.4, 15.2], [-9.4, 15.2], disc(9.4, 0, 11.4, 0.62, m.lod ? 6 : 12).map(([a, , h]) => [a, h]), SMOKE, 0.09);
  // 깃대 셋
  for (const [i, c] of [[0, "#D6D6D2"], [1, "#A8443B"], [2, "#D6D6D2"]]) { const a = 13 + i * 1.2, b = -20 - i * 0.5, g = m.foot(a, b); m.rod([a, b, g - 0.3], [a, b, g + 9], 0.06, POLE, { sides: 5 }); m.plate([[a, b, g + 7.2], [a + 1.9, b - 0.3, g + 6.9], [a + 1.9, b - 0.3, g + 8.4], [a, b, g + 8.7]], paint(c, 0.05), { both: true }); }
  if (!m.lod) { m.pool(0, -24, 10, 0.8); m.wash([-10.5, F - 0.1], [-4.4, F - 0.1], 0, E, "warm", { power: 0.24 }); m.wash([4.4, F - 0.1], [10.5, F - 0.1], 0, E, "warm", { power: 0.24 }); m.wash([-4, F - 1.8], [4, F - 1.8], 4, 20, "warm", { power: 0.24 }); } court(m, -10.5, -40, 11, -20.5, "mmcaPave", { lift: 0.07 });
}
// 가운데의 탑: 돌문, 어깨의 둥근 기둥, 큰 무지개창, 층층이 좁아져 청동 지붕으로 끝난다
function tower(m, F, G) {
  const f = F - 1.6, T = rect(-3.5, f, 3.5, F + 5.4), S = 19.4, K = rect(-2.7, f + 0.7, 2.7, F + 4.6), Z = 22.2; m.ring(T, 5, S, CHD); m.cap(T, S, CREAM); m.ring(T, -3, 5, G); m.ring(K, S, Z, CHD); m.solid(rect(-4.6, f - 0.4, 4.6, F), S); m.solid(T, Z + 2);
  tent(m, [-3, f + 0.4, 3, F + 4.9], [[0, Z], [0, Z + 0.35], [0.4, Z + 1.2], [1.05, Z + 1.9], [1.9, Z + 2.25]], "chdCap"); m.lathe(0, F + 1.9 - 1.15, [[0.62, Z + 2.2], [0.56, Z + 2.8], [0.7, Z + 2.9], [0.36, Z + 3.3], [0.24, Z + 4.2], [0.36, Z + 4.4], [0.12, Z + 4.8], [0.04, Z + 6], [0, Z + 6.1]], BRONZE, { n: m.lod ? 6 : 12, smooth: true }); if (!near(m)) return;
  const P = [-3.5, f], Q = [3.5, f], n = m.lod ? 4 : 10;
  // 돌문: 겹겹이 들어간 무지개와 계단
  const D = f - 0.5; for (let i = 0; i < 4; i++) { const r = 1.55 + i * 0.32, y = D + 0.42 - i * 0.17; m.plate([[-4.5, y, -1], [-r, y, -1], ...Array.from({ length: n + 1 }, (_, j) => [-Math.cos((PI * j) / n) * r, y, 2.9 + Math.sin((PI * j) / n) * r]), [r, y, -1], [4.5, y, -1], [4.5, y, 6.4], [-4.5, y, 6.4]], i === 3 ? G : CREAM); }
  for (const s of [-1, 1]) m.wall(...(s > 0 ? [[4.5, D - 0.01], [4.5, F]] : [[-4.5, F], [-4.5, D - 0.01]]), -1, 6.4, G); m.cap(rect(-4.5, D - 0.05, 4.5, F), 6.4, CREAM); m.plate([[-1.6, f - 0.04, 0.6], [1.6, f - 0.04, 0.6], [1.6, f - 0.04, 4.6], [-1.6, f - 0.04, 4.6]], paint("#4A3326", 0.05)); m.plate([[-0.04, f - 0.06, 0.7], [0.04, f - 0.06, 0.7], [0.04, f - 0.06, 4.4], [-0.04, f - 0.06, 4.4]], INK); stairs(m, -2.6, 2.6, D, D - 1.7, 0.75, { cheek: 0.6, step: 0.2, skin: "chdStone" });
  if (!m.lod) { column(m, "천도교중앙대교당", -3.6, D - 0.06, 1.4, 270, 0.36, { ink: "#4A3A24", glow: 1 }); m.pool(0, D - 3, 6, 0.8); }
  // 양 어깨: 끝이 둥근 기둥에 새긴 흰 꽃줄
  for (const s of [-1, 1]) { const a0 = s < 0 ? -4.7 : 3.2, a1 = a0 + 1.5; slab(m, [a0, D + 0.25], [a1, D + 0.25], round(0, 1.5, 5.8, 13.2, m.lod ? 3 : 8), 2.6, CHD); stick(m, [a0, D + 0.25], [a1, D + 0.25], round(0.32, 1.18, 7, 13.1, m.lod ? 3 : 6), CREAM, 0.06); if (!m.lod) for (let i = 0; i < 9; i++) m.lathe((a0 + a1) / 2, D + 0.16, [[0.05, 7.3 + i * 0.68], [0.24, 7.5 + i * 0.68], [0.06, 7.85 + i * 0.68]], PLASTER, { n: 6 }); }
  // 창: 세 칸의 넓은 창, 작은 짝창, 큰 무지개창, 꼭대기의 작은 창 셋
  stick(m, P, Q, [[1.7, 6.9], [5.3, 6.9], [5.3, 9.3], [1.7, 9.3]], SMOKE); stick(m, P, Q, [[1.5, 9.3], [5.5, 9.3], [5.5, 9.65], [1.5, 9.65]], CREAM, 0.08); if (!m.lod) { for (const s of [1.7, 2.85, 4.05, 5.2]) stick(m, P, Q, [[s, 6.9], [s + 0.1, 6.9], [s + 0.1, 9.3], [s, 9.3]], SASH, 0.08); stick(m, P, Q, [[1.7, 8.3], [5.3, 8.3], [5.3, 8.42], [1.7, 8.42]], SASH, 0.08); }
  for (const s of [2.45, 3.75]) light(m, P, Q, s - 0.05, s + 0.85, 10.9, 12.1, { rows: 1, rim: 0.2 });
  const big = (p, q, c) => { stick(m, p, q, hoop(c - 1.55, c + 1.55, 16, 0.6, n), CREAM, 0.1); for (const e of [c - 2.15, c + 1.55]) stick(m, p, q, [[e, 13.9], [e + 0.6, 13.9], [e + 0.6, 16], [e, 16]], CREAM, 0.1); light(m, p, q, c - 1.55, c + 1.55, 14.1, 16, { rows: 2, rim: 0.12, sill: false }); stick(m, p, q, [[c - 2.3, 13.5], [c + 2.3, 13.5], [c + 2.3, 13.9], [c - 2.3, 13.9]], CREAM, 0.14); };
  big(P, Q, 3.5); big([3.5, f], [3.5, F + 5.4], 3.5); big([-3.5, F + 5.4], [-3.5, f], 3.5); for (const [a, b] of [[-3.1, f + 0.4], [3.1, f + 0.4], [-3.1, F + 5], [3.1, F + 5]]) { m.box(a, b, 1.1, 1.1, S - 1.4, S + 1, CHD, { roof: CREAM }); m.box(a, b, 1.2, 1.2, S - 0.5, S - 0.2, CREAM); m.box(a * 0.86, b + (b < F ? 0.45 : -0.45), 0.8, 0.8, S + 1, S + 1.9, CHD, { roof: CREAM }); }
  const p = [-2.7, f + 0.7], q = [2.7, f + 0.7]; for (const s of [0.75, 2.25, 3.75]) light(m, p, q, s, s + 0.9, S + 0.5, S + 1.6, { rows: 1, rim: 0.16 }); m.ring(inset(K, -0.12), Z - 0.5, Z, CREAM);
}

// ── 운현궁 양관(1910년대): 두 모서리의 낮은 탑과 배흘림 슬레이트 지붕을 얹은 바로크풍 돌집 ──
const YANG = "yangStone", SLATE = "yangSlate";
export function yanggwan(m) {
  put(m, -552.8, 7751.1, 15.26, 21, 22); level(m, 0, -16); const F = -10, B = 1.4, E = 11.2, A = [[-10.5, F], [-5.6, F], [-5.6, F + 0.9], [5.6, F + 0.9], [5.6, F], [10.5, F], [10.5, 11.7], [-10.5, 11.7]], hole = { 0: [[0.6, 4.3, 7, 10.2, 1.5, SMOKE]], 4: [[0.6, 4.3, 7, 10.2, 1.5, SMOKE]] };
  m.ring(inset(A, -0.15), -3, B, "gateStone"); m.cap(inset(A, -0.15), B, CREAM); mass(m, A, B, E, YANG, { holes: hole, inside: PLASTER, floor: PLASTER, roof: null }); m.solid(A, E + 2);
  // 지붕: 뒤의 낮은 지붕, 가운데의 부른 지붕, 모서리 탑의 오목한 지붕
  const Y = E + 0.9, towers = [[-10.3, F + 0.2, -5.5, F + 5], [5.5, F + 0.2, 10.3, F + 5]], low = m.lod ? [[0, Y], [0.9, Y + 3.4]] : [[0, Y], [0.45, Y + 0.9], [0.75, Y + 2], [0.95, Y + 3.4]];
  m.cap(A, Y - 0.05, CREAM); tent(m, [-10, F + 4.6, 10, 11.2], [[0, Y], [0.6, Y + 1.5], [3.4, Y + 2.7]], SLATE); tent(m, [-4.7, F + 1.1, 4.7, 1.5], [[0, Y], [0.08, Y + 1.5], [0.5, Y + 2.9], [1.3, Y + 3.9], [2.2, Y + 4.3]], SLATE, INK); for (const t of towers) tent(m, t, low, SLATE, INK);
  if (!near(m)) return;
  cornice(m, A, E, 0.9, YANG, 0.6); const e = inset(A, -0.25); m.prism(e, 6.2, 6.6, YANG, null, { under: CREAM }); m.cap(e, 6.6, CREAM, { holes: [[...inset(A, 0.02)]] });
  // 용마루의 쇠 장식과 꼭지, 타원 지붕창
  const crest = ([a0, b0, a1, b1], h, d) => { if (m.lod) return; const r = rect(a0 + d, b0 + d, a1 - d, b1 - d); r.forEach((p, i) => { const q = r[(i + 1) % 4], n = Math.max(2, Math.round(long(p, q) / 0.6)); m.rod([...p, h + 0.45], [...q, h + 0.45], 0.03, INK, { sides: 3 }); for (let k = 0; k < n; k++) { const c = mix(p, q, k / n); m.rod([...c, h], [...c, h + (k ? 0.62 : 1.5)], k ? 0.03 : 0.06, INK, { thin: 0.01, sides: 3 }); } }); };
  for (const t of towers) crest(t, low.at(-1)[1], 1); crest([-4.7, F + 1.1, 4.7, 1.5], Y + 4.3, 2.25);
  const eye = (a, b, h, r) => { m.box(a, b + 0.5, r * 2.5, 1.2, h - r * 1.1, h + r * 0.4, YANG); m.plate(disc(a, b - 0.12, h, r * 1.3, m.lod ? 8 : 14), YANG); m.plate(disc(a, b - 0.17, h, r * 0.82, m.lod ? 6 : 12), SMOKE); }; for (const a of [-7.9, 7.9]) eye(a, F + 0.55, Y + 1.7, 0.55);
  // 가운데의 큰 조개 장식 지붕창
  const D = F + 0.85, n = m.lod ? 5 : 12; slab(m, [-2.4, D], [2.4, D], round(0, 4.8, Y - 0.2, Y + 1.2, n), 1.6, YANG); slab(m, [-1.7, D - 0.1], [1.7, D - 0.1], round(0, 3.4, Y + 0.1, Y + 1.2, n), 0.3, CREAM); if (!m.lod) for (let i = 1; i < 10; i++) { const t = (PI * i) / 10; m.rod([0, D - 0.16, Y + 1.1], [Math.cos(t) * 1.6, D - 0.2, Y + 1.2 + Math.sin(t) * 1.6], 0.05, YANG, { thin: 0.12, sides: 4 }); } m.lathe(0, D + 0.6, [[0.3, Y + 3.5], [0.45, Y + 3.9], [0.12, Y + 4.4], [0, Y + 5]], CREAM, { n: 8 });
  // 서쪽의 굽은 박공
  slab(m, [-10.5, 7.2], [-10.5, 1.2], [[0, E], [6, E], [6, Y + 0.6], [5.3, Y + 1.2], [4.9, Y + 2.4], [3.9, Y + 3.3], [2.1, Y + 3.3], [1.1, Y + 2.4], [0.7, Y + 1.2], [0, Y + 0.6]], 0.6, YANG); m.wall([-10.58, 5.2], [-10.58, 3.2], Y + 0.4, Y + 2.4, SMOKE);
  // 창: 앞면 모서리 탑은 아래에 둥근 창, 위에 두 칸 무지개 난간방
  const panes = (p, q, c, w, h, k, arch) => { arch ? light(m, p, q, c - w, c + w, h, k, { rows: 2, rim: 0.28, teeth: null }) : (stick(m, p, q, [[c - w - 0.22, h - 0.22], [c + w + 0.22, h - 0.22], [c + w + 0.22, k + 0.3], [c - w - 0.22, k + 0.3]], CREAM, 0.05), stick(m, p, q, [[c - w, h], [c + w, h], [c + w, k], [c - w, k]], SMOKE, 0.08), m.lod || (stick(m, p, q, [[c - 0.05, h], [c + 0.05, h], [c + 0.05, k], [c - 0.05, k]], SASH, 0.1), stick(m, p, q, [[c - w, k - 0.9], [c + w, k - 0.9], [c + w, k - 0.8], [c - w, k - 0.8]], SASH, 0.1))); };
  for (const a of [-10.5, 5.6]) { const p = [a, F], q = [a + 4.9, F]; panes(p, q, 1.5, 0.6, 2.5, 4.6, true); panes(p, q, 3.4, 0.6, 2.5, 4.6, true); arcade(m, [a + 0.6, F - 0.05], [a + 4.3, F - 0.05], 2, 6.9, 9, 10.3, 0.28, 0.5, YANG); m.box(a + 2.45, F - 0.2, 4.1, 0.4, 6.6, 7.6, "empireRail", { roof: CREAM }); for (const s of [0.25, 4.65]) m.box(a + s, F - 0.12, 0.6, 0.35, B, E, YANG, { roof: null }); }
  for (const [p, q, list] of [[[10.5, F], [10.5, 11.7], [2, 5.4, 8.8, 12.4, 15.8, 19.4]], [[-10.5, 11.7], [-10.5, F], [2.4, 6, 9, 13.4, 16.6, 19.6]], [[10.5, 11.7], [-10.5, 11.7], [2.6, 6.6, 10.5, 14.4, 18.4]]]) for (const c of list) { panes(p, q, c, 0.62, 2.5, 5.2, false); panes(p, q, c, 0.62, 7.5, 9.6, !m.lod); }
  // 현관: 세 면이 무지개로 뚫린 돌 포치, 위는 난간을 두른 발코니
  const P0 = -15.4, G = 5.4; arcade(m, [-3.1, P0], [3.1, P0], 1, -0.6, 3, G, 0.95, 0.8, YANG); for (const [p, q] of [[[3.1, P0], [3.1, D]], [[-3.1, D], [-3.1, P0]]]) arcade(m, p, q, 1, -0.6, 2.8, G, 1.25, 0.8, YANG); const R = rect(-3.4, P0 - 0.3, 3.4, D); m.prism(R, G, G + 0.5, YANG, CREAM, { under: PLASTER }); m.solid(rect(-3.1, P0, -2.1, P0 + 0.9), 6); m.solid(rect(2.1, P0, 3.1, P0 + 0.9), 6); m.ring(inset(R, 0.25), G + 0.5, G + 1.4, "empireRail", (i) => (i === 2 ? null : {})); m.ring([...inset(R, 0.5)].reverse(), G + 0.5, G + 1.4, "empireRail", (i) => (i === 0 ? null : {})); for (const [a, b] of [[-3.1, P0], [3.1, P0]]) m.box(a, b, 0.7, 0.7, G + 0.5, G + 1.7, YANG, { roof: CREAM });
  m.wall([-1.5, D - 0.08], [1.5, D - 0.08], 0, 3.8, "door"); const p = [-5.6, D], q = [5.6, D]; light(m, p, q, 4.3, 6.9, 6.7, 8.9, { rows: 2, rim: 0.4, teeth: null }); for (const a of [-3.4, -2.6, 2.6, 3.4]) pillar(m, a, D - 0.45, 0.24, 6.6, E, CREAM); for (const c of [1.1, 10.1]) { panes(p, q, c, 0.5, 2.5, 5, false); panes(p, q, c, 0.5, 7.4, 9.6, true); }
  if (!m.lod) { m.pool(0, -18, 8, 0.8); m.wash([-10.4, F - 0.2], [-5.6, F - 0.2], 0, E, "warm", { power: 0.24 }); m.wash([5.6, F - 0.2], [10.4, F - 0.2], 0, E, "warm", { power: 0.24 }); }
}

// ── 운현궁: 단청을 하지 않은 한옥들. a는 동쪽, b는 북쪽인 큰 터의 틀 ──
const UNHYEON = [-583, 7762, 16.2], lane = from(...UNHYEON), MILK = paint("#D3CCB9", MADE.stone), home = { plain: true, door: "hanokSash", bracket: 0.12, foot: 0.9, tall: 3.1, lift: 0.55, big: 0.6, board: "#D8D2C2", ink: "#26221C" }, shed = { foot: 0.45, tall: 2.6, wall: "palaceWall", door: "hanokSash" };
const abode = (m, a, b, W, D, turn, o) => house(m, ...lane(a, b), UNHYEON[2] + turn, W, D, { ...home, ...o }), annexes = (m, list) => { for (const [a, b, W, D, turn, inner, o] of list) wing(m, ...lane(a, b), W, D, UNHYEON[2] + turn, inner, { ...shed, ...o }); };
// 노락당과 그 앞의 행랑, 뒤의 이로당(가운데가 빈 네모 집)
export function norakdang(m) {
  abode(m, -9, -10.4, 28, 13, 0, { nx: 10, ny: 3, foot: 1.1, tall: 3.5, bracket: 0.4, rise: 4.3, title: "老 樂 堂", titleWide: 2.3, wash: true, steps: [0, 2] });
  abode(m, -13.5, 22, 19.4, 8.4, 0, { nx: 7, ny: 2, foot: 0.8, rise: 2.9, title: "二 老 堂", titleWide: 1.9 }); abode(m, -13.5, 34.6, 19.4, 7.2, 180, { nx: 7, ny: 2, rise: 2.6 }); annexes(m, [[-20.4, 28.3, 8, 6.2, 90, null], [-6.6, 28.3, 8, 6.2, -90, null], [-5, 6.4, 20, 6, 0, 0], [5.6, -8, 14, 5, 90, null]]);
  put(m, ...UNHYEON); court(m, -26, -23, 8, 18, "courtSand");
}
// 노안당: 마당을 앞에 둔 사랑채. 동쪽으로 누마루가 꺾여 나온다
export function noandang(m) {
  abode(m, -8.4, -39.5, 19.4, 10.6, 0, { nx: 6, ny: 3, foot: 1, tall: 3.4, bracket: 0.3, rise: 3.8, title: "老 安 堂", titleWide: 2.2, wash: true }); abode(m, 1.6, -39.8, 19, 8.2, -90, { nx: 6, ny: 2, foot: 1, tall: 3.3, rise: 3 }); annexes(m, [[-21.8, -26, 26, 5.4, 0, null], [-3, -26, 4.4, 6, 0, null, { tall: 3.4, bay: 4.4, door: "hanokWood" }], [6, -26, 11, 5.4, 0, null], [-22.4, -42.5, 17, 5.6, 90, null]]);
  put(m, ...UNHYEON); court(m, -19, -55, 9, -29, "courtSand"); fence(m, [[-40, -56.5], [11, -56.5], [16.8, -20], [16.8, 30], [2, 38.5], [-32, 39.5], [-58, 40.5]], { high: 2.2, thick: 0.5, skin: "palaceWall" });
}
// 길가의 수직사와 솟을대문, 앞마당
export function unhyeongung(m) {
  annexes(m, [[-64, 6.4, 38, 6, -90, null], [-64, -31, 22.6, 6, -90, null], [-54.5, -48.4, 22.5, 5.6, 0, 2]]);
  put(m, ...lane(-64.2, -16.2), UNHYEON[2] - 90, 7, 7); const T = 4.7; hall(m, { w: 5.2, d: 4.8, nx: 1, ny: 1, foot: 0.25, tall: T, bracket: 0.12, eave: 1.1, roof: "matbae", rise: 2, plain: true, open: true, steps: [], apron: 0.6 }); for (const s of [-1, 1]) m.wall(...(s > 0 ? [[2.6, -2.4], [2.6, 2.4]] : [[-2.6, 2.4], [-2.6, -2.4]]), 0, T, "palaceWall"); if (near(m)) { for (const s of [-1, 1]) m.wall(...(s > 0 ? [[2.45, 2.4], [2.45, -2.4]] : [[-2.45, -2.4], [-2.45, 2.4]]), 0.2, T, MILK); for (const s of [-1, 1]) m.plate([[s * 2.4, 0.3, 0.25], [s * 2.2, 2.3, 0.25], [s * 2.2, 2.3, 3.6], [s * 2.4, 0.3, 3.6]], WOOD, { both: true }); m.sign("雲峴宮", 0, -2.95, 4.05, 270, 0.6, { ink: "#26221C", glow: 0.6, most: 2.2 }); m.plate([[-1.3, -2.92, 3.9], [1.3, -2.92, 3.9], [1.3, -3, 4.85], [-1.3, -3, 4.85]], paint("#D8D2C2")); m.pool(0, 6, 7, 0.7); }
  abode(m, -52.6, 12.6, 14, 9.4, 90, { nx: 4, ny: 2, rise: 2.8 }); abode(m, -41.5, 32.6, 20, 7.8, 0, { nx: 6, ny: 2, rise: 2.7 }); annexes(m, [[-49.2, 26.4, 6, 5.4, 90, null]]);
  put(m, ...UNHYEON); court(m, -60.4, -45, -29, 26, "courtSand"); fence(m, [[-66.8, -45], [-66.8, -51.5]], { high: 2.4, thick: 0.5 }); fence(m, [[-66.8, 26], [-66.8, 40.5], [-58, 40.5]], { high: 2.4, thick: 0.5 }); for (const [a, b] of [[-29, -20], [-28, 2]]) fence(m, [[a, b], [a, b + 15]], { high: 1.9, thick: 0.45 });
}

// ── 서울역사박물관: 붉은 쇠기둥의 유리 현관 좌우로 한쪽만 둥근 지붕이 층층이 늘어선다. a는 동쪽, b는 북쪽 ──
const RUST = paint("#6A3530", MADE.metal), STRIP = paint("#CFCEC6", MADE.stone), SLATEBLACK = paint("#2A2D30", MADE.stone);
export function seoulhistory(m) {
  put(m, -2088.9, 7124.8, 0, 90, 120); level(m, 46, 0); const P = "smhPanel", V = "smhVault", U = "smhGlass", H = 10.6, R = 4;
  // 둥근 지붕 한 줄. side 1은 북쪽으로, -1은 남쪽으로 굽어 내린다
  const wave = (a0, a1, b0, b1, side) => {
    const r = rect(a0, b0, a1, b1), D = b1 - b0 - 0.9, n = m.lod > 1 ? 2 : m.lod ? 4 : 8, high = side > 0 ? b0 : b1, at = (i) => { const t = ((PI / 2) * i) / n; return [high + side * (0.9 + D * Math.cos(t)), H + R * Math.sin(t)]; }, pts = Array.from({ length: n + 1 }, (_, i) => at(i)), [x, y] = side > 0 ? [a1, a0] : [a0, a1];
    m.ring(r, -9, 0, P); m.ring(r, 0, H, P); m.solid(r, H + R); sheet(m, pts.map(([b, h]) => [[x, b, h], [y, b, h]]), V); m.cap(rect(a0, Math.min(high, high + side * 0.9), a1, Math.max(high, high + side * 0.9)), H + R, STRIP);
    m.wall(side > 0 ? [a0, b0] : [a1, b1], side > 0 ? [a1, b0] : [a0, b1], H, H + R, m.lod > 1 ? P : U); for (const a of [a0, a1]) { const line = [[a, high, H], ...pts.map(([b, h]) => [a, b, h]), [a, high, H + R]]; m.plate((a === a1) === (side > 0) ? line : [...line].reverse(), P); }
    if (!near(m)) return; const k = Math.max(1, Math.round((a1 - a0) / 21)); for (let i = 0; i <= k; i++) { const w = 2.2, a = Math.min(a1 - w, Math.max(a0, a0 + ((a1 - a0) * i) / k - w / 2)), up = pts.map(([b, h]) => [b, h + 0.12]), row = up.map(([b, h]) => (side > 0 ? [[a + w, b, h], [a, b, h]] : [[a, b, h], [a + w, b, h]])); sheet(m, row, STRIP); } // 칸 사이의 흰 띠
  };
  for (const [a0, a1, b0, b1, s] of [[-36, 42, 15, 27, 1], [-36, 28, 27.3, 39.5, 1], [-45, 6.5, 39.8, 52, 1], [-30, 43, -33, -20.8, -1], [-24, 36, -45, -33.3, -1], [-21, 36, -57, -45.3, -1], [-10, 28, -69, -57.3, -1]]) wave(a0, a1, b0, b1, s);
  for (const [a0, b0, a1, b1] of [[-46, 15.2, -36, 26], [-45.5, 27.5, -36, 39.4], [-34, -45, -24, -33.4]]) { const r = rect(a0, b0, a1, b1); m.ring(r, -9, 0, P); m.block(r, 0, H - 0.4, P, "ntsTan", 0.7); m.solid(r, H); }
  // 가운데 홀과 서쪽의 유리 다리, 그 사이의 안뜰
  const C = rect(6, -20.7, 43.5, 14.9), T = 12.2; m.ring(C, -6, 0, P); mass(m, C, 0, T, P, { roof: "ntsTan", lip: 0.8, holes: { 1: [[4.2, 31.4, 0, 6.4, 5, "hallGlass"]] }, inside: STRIP, floor: "paving" }); m.solid(rect(6, -20.7, 38.4, 14.9), T); m.solid(rect(38.4, -20.7, 43.5, -16.5), T); m.solid(rect(38.4, 10.7, 43.5, 14.9), T); const W = rect(-32, -20.7, -27, 14.9); m.ring(W, -8, 0, P); m.prism(W, 0, 8.4, U, "ntsWhite"); m.solid(W, 8.4); if (!near(m)) return;
  for (const [a, w, b0, b1] of [[17.2, 6.4, -13, 11], [32, 4.6, -14, 12], [39.4, 4.6, -14, 12]]) { m.box(a, (b0 + b1) / 2, w, b1 - b0, T - 0.8, T + 0.5, STRIP, { roof: "greenhouse" }); if (!m.lod) for (let i = 0; i < 5; i++) { const b = b0 + 0.4 + ((b1 - b0) * i) / 5, l = a - w / 2 + 0.3, r = a + w / 2 - 0.3; m.plate([[l, b, T + 0.5], [r, b, T + 0.5], [r, b + 3.6, T + 1.7], [l, b + 3.6, T + 1.7]], "greenhouse"); m.plate([[r, b + 3.6, T + 0.5], [l, b + 3.6, T + 0.5], [l, b + 3.6, T + 1.7], [r, b + 3.6, T + 1.7]], STRIP); } } m.cap(rect(28.8, -18, 35.2, 13), T - 0.72, STRIP);
  court(m, -27, -20.7, 6, 14.9, "paving"); m.wall([5.92, 13], [5.92, -19], 0, 5, "hallGlass", { m: 1 });
  // 동쪽 앞면: 위의 푸른 유리띠, 붉은 쇠기둥, 회색 이름띠
  const X = 43.5; m.wall([X + 0.1, -20.4], [X + 0.1, 14.6], 7.6, 11.4, U); m.box(X + 0.5, -2.9, 1, 35.6, 6.4, 7.5, paint("#8D918F", MADE.metal), { under: STRIP }); for (let i = 0; i < 8; i++) { const b = -20.4 + i * 5; for (const [d, w] of [[0.35, 0.14], [0.65, 0.42], [0.95, 0.14]]) m.box(X + d + 0.4, b, d === 0.65 ? 0.5 : 0.1, d === 0.65 ? 0.12 : w * 3, -0.5, T - 0.2, RUST, { roof: RUST }); post(m, X + 1, b, 0.35, T); } m.box(X + 0.8, -2.9, 1, 36, T - 0.2, T + 0.25, RUST, { under: RUST });
  m.sign("서울역사박물관", X + 1.02, -7, 6.62, 0, 0.72, { ink: "#2A2C2C", glow: 1.6, most: 9 }); m.sign("SEOUL MUSEUM OF HISTORY", X + 1.02, 4, 6.68, 0, 0.5, { ink: "#2A2C2C", glow: 1.6, most: 12 }); m.wall([X - 4.9, -3], [X - 4.9, 3], 0, 3.2, "door");
  // 양옆 벽의 큰 걸개와 지붕 끝의 글자
  for (const [a, b, c, k] of [[43, -31.4, "#394A5E", "상설전시"], [43, -26.2, "#7C4438", "서울역사"], [42, 17.4, "#5D6A57", "기획전시"], [42, 22.2, "#39424B", "도시모형"]]) { m.wall([a + 0.12, b], [a + 0.12, b + 3.8], 1.4, 8.8, paint(c, 0.05)); column(m, k, a + 0.16, b + 1.9, 2.4, 0, 1.2, { ink: "#E4DFD2", glow: 1.2 }); }
  for (const b of [-32.7, -21.1]) m.box(43.3, b, 0.5, 0.5, -0.5, H, RUST); for (const b of [15.3, 26.7]) m.box(42.3, b, 0.5, 0.5, -0.5, H, RUST); m.box(43.3, -26.9, 0.5, 12, H - 0.3, H + 0.1, RUST); m.box(42.3, 21, 0.5, 11.8, H - 0.3, H + 0.1, RUST); m.sign("서울역사박물관", 43.6, -27, H + 0.35, 0, 1.25, { ink: "#E8E5DC", glow: 2.6, most: 10 });
  // 광장: 물이 흐르는 검은 돌 지도와 시계탑
  court(m, 44.2, -24, 86, 30, "mmcaPave", { lift: 0.07 }); const f = m.foot(74, -14); m.box(74, -14, 9, 8, f - 0.8, f + 0.5, SLATEBLACK); m.cap(rect(70, -17.5, 78, -10.5), f + 0.56, paint("#4C5558", MADE.glass)); m.solid(rect(69.5, -18, 78.5, -10), f + 0.5); if (!m.lod) for (const [p, q] of [[[70, -13.2], [73, -14.6]], [[73, -14.6], [76, -14]], [[76, -14], [78, -15.4]]]) m.rod([...p, f + 0.57], [...q, f + 0.57], 0.14, paint("#8FA0A3", 0.2), { sides: 4 });
  const g = m.foot(84, 4); m.box(84, 4, 1.3, 1.3, g - 0.6, g + 5.6, SLATEBLACK); m.box(84, 4, 1.9, 1.9, g + 5.6, g + 7.4, SLATEBLACK); m.solid(rect(83.3, 3.3, 84.7, 4.7), g + 7); if (!m.lod) { column(m, "서울역사박물관", 84.68, 4, g + 0.7, 0, 0.62, { ink: "#EDEBE4", glow: 2 }); column(m, "서울역사박물관", 83.32, 4, g + 0.7, 180, 0.62, { ink: "#EDEBE4", glow: 2 }); for (const s of [-1, 1]) { const x = 84 + s * 0.98; m.plate(circle(4, g + 6.5, 0.72, 16).map(([b, h]) => [x, s > 0 ? b : 8 - b, h]), paint("#E6E3D8", 0.7)); m.rod([x + s * 0.03, 4, g + 6.5], [x + s * 0.03, 4.1, g + 7.05], 0.03, SLATEBLACK, { sides: 3 }); m.rod([x + s * 0.03, 4, g + 6.5], [x + s * 0.03, 4.36, g + 6.4], 0.04, SLATEBLACK, { sides: 3 }); }
    m.pool(48, -10, 10, 0.9); m.pool(48, 4, 10, 0.9); m.pool(74, -14, 8, 0.6); m.wash([X + 0.2, -20], [X + 0.2, 14], 7.6, 11.6, "white", { power: 0.24 }); }
}

// ── 경희궁 ──
const KYUNG = [-2292.5, 7226.8, 31.6], hill = from(...KYUNG), royal = { white: true, beasts: 5, bracket: 1, lift: 0.95 };
// 정문 흥화문
export function heunghwamun(m) {
  house(m, -2151.4, 7017.4, 35.7, 20.4, 13.4, { ...royal, nx: 3, ny: 2, roof: "ujin", foot: 0.7, apron: 1.2, tall: 4.7, eave: 2.5, rise: 5, open: true, r: 0.34, title: "興 化 門", titleWide: 3.2, ink: "#DCD6C6", steps: [0, 2], deep: 4, wash: true }); if (!near(m)) return;
  const w = (20.4 - 5) / 3; for (let i = 0; i < 3; i++) { const a = -w * 1.5 + i * w; m.wall([a, 0], [a + w, 0], 3.7, 5.2, "danBoard", { blank: true }); m.wall([a + w, 0.1], [a, 0.1], 3.7, 5.2, "danBoard", { blank: true }); for (const s of [-1, 1]) { const x = s < 0 ? a + 0.3 : a + w - 0.3; m.plate([[x, 0.1, 0.72], [x - s * 0.5, 2.3, 0.72], [x - s * 0.5, 2.3, 3.7], [x, 0.1, 3.7]], "danBoard", { both: true }); } } for (const s of [-1, 1]) { m.wall(...(s > 0 ? [[w * 1.5, -4.1], [w * 1.5, 4.1]] : [[-w * 1.5, 4.1], [-w * 1.5, -4.1]]), 0.7, 4.6, "danLime", { blank: true }); m.solid(rect(s > 0 ? w * 1.5 - 0.2 : -w * 1.5 - 0.2, -4.2, s > 0 ? w * 1.5 + 0.2 : -w * 1.5 + 0.2, 4.2), 5); }
  fence(m, [[-26, 0], [-10.6, 0]], { high: 3 }); fence(m, [[10.6, 0], [26, 0]], { high: 3 });
}
// 숭정문과 앞마당을 두른 행각. 비탈을 따라 층층이 올라간다
export function sungjeongmun(m) {
  house(m, -2263, 7177.6, 31.8, 19.8, 14.4, { ...royal, nx: 3, ny: 2, foot: 1.5, tall: 4.2, eave: 2.4, rise: 4.8, open: true, title: "崇 政 門", titleWide: 2.8, deep: 6, steps: [0, 2] }); if (near(m)) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = -7.5 + i * 5; m.plate([[s < 0 ? a + 0.3 : a + 4.7, 0, 1.55], [s < 0 ? a + 0.7 : a + 4.3, 2.2, 1.55], [s < 0 ? a + 0.7 : a + 4.3, 2.2, 5], [s < 0 ? a + 0.3 : a + 4.7, 0, 5]], "danBoard", { both: true }); }
  const go = (a, b, W, turn, inner) => wing(m, ...hill(a, b), W, 7.6, KYUNG[2] + turn, inner, { tall: 3, foot: 0.7 }); for (let i = 0; i < 6; i++) { const b = -51 + i * 14.4; go(-28.5, b, 14.2, 90, 0); go(32, b, 14.2, -90, 0); } for (const [a, W] of [[-15.2, 19], [20, 16]]) go(a, -57.6, W, 0, 2);
}
// 숭정전: 두 단의 월대 위에 선 정전, 품계석이 늘어선 마당
export function sungjeongjeon(m) {
  put(m, ...KYUNG); level(m, 0, -20, 0.2); const zero = m.base, tiers = [[rect(-17.5, -20, 17.5, 13), 1.35], [rect(-15.2, -17.2, 15.2, 12), 2.7]]; for (const [r, h] of tiers) { m.ring(r, -6, h, "gidan"); m.cap(r, h, "paving"); m.solid(r, h); m.deck(r, h); balustrade(m, inset(r, 0.25), h, { every: 2.6, tall: 1, gaps: [[0, r[1][0] - 3.2, r[1][0] + 3.2], [2, 0, 40]] }); } for (const [b, h] of [[-20, 0], [-17.2, 1.35]]) { m.base = zero + h; stairs(m, -2.7, 2.7, b, b - 2.3, 1.35, { cheek: 0.5, step: 0.27 }); }
  m.base = zero + 2.7; hall(m, { ...royal, w: 20.6, d: 15.2, nx: 5, ny: 4, foot: 0.7, apron: 0.9, tall: 4.7, bracket: 1.4, eave: 2.9, rise: 6.4, lift: 1.2, door: "danDoor", title: "崇 政 殿", titleWide: 3, ink: "#DCD6C6", wash: true, steps: [0] });
  put(m, ...KYUNG); if (!near(m)) return; court(m, -24, -53, 27, -22, "courtSand"); court(m, -1.9, -53, 1.9, -22.3, "paving", { step: 4, lift: 0.22 }); if (m.lod) return; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * 4.4, b = -26 - i * 2.8, g = m.foot(a, b); m.box(a, b, 0.42, 0.24, g - 0.3, g + 1, GRANITE); } for (const a of [-9, 9]) m.pool(a, -36, 10, 0.6);
}
// 뒤쪽의 자정전과 태령전, 태령문
export function jajeongjeon(m) {
  house(m, -2308.6, 7240.6, 33, 17.4, 13.4, { ...royal, nx: 3, ny: 3, foot: 1.7, tall: 3.6, eave: 2.1, rise: 4.4, beasts: 3, deep: 6, title: "資 政 殿", titleWide: 2.4 }); house(m, -2348.3, 7231.7, 33, 19, 12.1, { ...royal, nx: 5, ny: 2, foot: 1.6, tall: 3.4, eave: 1.9, rise: 4, beasts: 3, deep: 6, title: "泰 寧 殿", titleWide: 2.4 }); wing(m, -2335.9, 7207.9, 16.6, 5.4, 32.7, null, { foot: 0.7 });
}
