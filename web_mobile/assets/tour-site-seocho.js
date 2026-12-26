// 서초동 법조타운과 반포대로의 큰 건물: 대법원, 법원종합청사, 공소청 청사(2026년 10월 2일까지 검찰청), 서울성모병원, 국립중앙도서관, 사랑의교회.
// 윤곽은 건축물대장의 도형이고, 층과 처마의 자리는 거리와 하늘에서 찍은 사진의 비율로 재었다.
import { arc, rect } from "./tour-mason.js?v=20261227bangbae2";
import { awning, DARK, facade, helipad, layers, mass, mix, out, plant, shift, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const GOLD = paint("#B99A55", MADE.metal), BRONZE = paint("#4B4038", MADE.metal), SKY = paint("#6E97A8", MADE.glass), STONE = paint("#CFC9BC", MADE.stone);
const mirror = (ring) => ring.map(([a, b]) => [-a, b]).reverse();
// 넓은 돌계단: 벽 p-q 앞으로 n칸을 내려간다
const stairs = (m, p, q, n, low, high, skin) => { if (m.lod) return; const h = (high - low) / n; for (let i = 0; i < n; i++) { const d = out(p, q, 0.36 * (i + 1)), e = out(p, q, 0.36 * i), top = high - h * i, a = shift(p, d), b = shift(q, d); m.wall(a, b, low, top, skin); const r = [a, b, shift(q, e), shift(p, e)]; m.cap(r, top, skin); m.deck(r, top); } }; // 단마다 딛고 오른다
// 돌기둥처럼 벽에 반쯤 박힌 둥근 기둥
const half = (m, a, b, r, low, high, skin) => m.lathe(a, b, [[r, low], [r, high], [0, high]], skin, { n: m.lod ? 8 : 20 });

// ── 대법원: 가운데 솟은 돌탑, 두 팔을 벌린 듯한 날개, 안으로 휜 현관 벽 ──
export function supreme(m) {
  m.frame(994.3, -1546.7, 0.9336, 0.3582, 24.9, 0.27);
  const body = rect(-42.5, -22, 42.6, 1), front = rect(-24, -23.4, 24, -20), tower = rect(-29, -20, 29, 3), wing = [[-67.6, -67.3], [-64.6, -70.4], [-52.5, -58.1], [-42.4, -56], [-42.5, 34], [-52.5, 36.4], [-64.6, 48.5], [-67.6, 45.7]];
  m.plinth(rect(-68, -70, 68, 52), "scStone", 9);
  body.forEach((a, i) => layers(m, a, body[(i + 1) % 4], [[0, 5.6, i ? "scStone" : "artGlass"], [5.6, 19, "scRow"]])); m.cap(body, 19, "roof");
  if (m.lod < 2) for (let a = -40; a <= 40; a += 5) if (Math.abs(a) > 13) m.box(a, -22.2, 1.5, 1, 0, 5.6, "scStone");
  tower.forEach((a, i) => m.wall(a, tower[(i + 1) % 4], 19, 66, "scGrid", { v: 0 })); m.cap(tower, 66, "roof");
  mass(m, front, 5.6, 46, "scGrid", { lip: 0, v: 0.4 });
  for (const s of [-1, 1]) mass(m, rect(s < 0 ? -26.8 : 2.8, -18.6, s < 0 ? -2.8 : 26.8, 1.6), 66, 76, "scTall", { lip: 1.6 });
  m.box(0, -8, 5.6, 17, 66, 69, "scStone", { roof: "roof" });
  helipad(m, 14.8, -8.5, 74.6, 7); plant(m, 74.4, [[-15, -8, 12, 11, 3]]);
  mass(m, rect(-23, 1, 23, 52), 0, 15, "scRow", { roof: "roofGreen" });
  for (const r of [wing, mirror(wing)]) mass(m, r, 0, 17, "scStripe", { roof: "roofGreen", side: (i) => { const [a, b] = r[i], c = r[(i + 1) % r.length]; return Math.abs(b - c[1]) > 80 ? { skin: "scRow", v: 2.6 } : null; } });
  // 안으로 휜 현관 벽. 가운데에 유리문이 있다
  const n = m.lod ? 8 : 26, bow = (r, from, to, k = n) => arc(0, -50, r, from, to, k);
  m.bend(bow(17, 148, 106), 0, 10, "scStone"); m.bend(bow(17, 74, 32), 0, 10, "scStone"); m.bend(bow(17, 106, 74, 8), 5.4, 10, "scStone"); m.bend(bow(18.2, 106, 74, 8), 0, 5.4, "door", { m: 1, v: 0 });
  m.bend(bow(18.4, 32, 148), 0, 10, "scStone"); m.cap([...bow(17, 148, 32), ...bow(18.4, 32, 148)], 10, "scStone");
  m.cap([...bow(17, 106, 74, 8), ...bow(18.2, 74, 106, 8)], 5.4, STONE, { down: true });
  for (const [t, k] of [[148, 1], [32, -1]]) { const p = bow(17, t, t, 1)[0], q = bow(18.4, t, t, 1)[0]; k > 0 ? m.wall(q, p, 0, 10, "scStone") : m.wall(p, q, 0, 10, "scStone"); }
  if (!m.lod) {
    awning(m, [-5.4, -33.4], [5.4, -33.4], 7, 4.9, { thick: 0.45, skin: BRONZE, posts: 2, r: 0.3, light: 0.9 });
    m.wash([-14, -40.4], [-6, -34], 0.4, 9, "warm", { power: 0.7 }); m.wash([6, -34], [14, -40.4], 0.4, 9, "warm", { power: 0.7 });
    for (let a = -21; a < 21; a += 7) m.wash([a, -23.5], [a + 7, -23.5], 6, 30, "warm", { power: 0.35 });
    // 앞뜰: 둥근 잔디밭과 조형물
    const h = m.foot(0, -66); m.lathe(0, -66, [[12, h - 2], [12, h + 0.35], [0, h + 0.5, "lawn"]], "scStone", { n: 40, squash: 1.25 }); m.rod([0, -66, h], [0, -66, h + 8], 0.55, BRONZE, { thin: 0.12 }); m.lathe(0, -66, [[3.2, h + 0.4], [3.2, h + 1.1], [0, h + 1.1]], "scStone", { n: 24 });
  }
  m.sign("자유 · 평등 · 정의", 0, -33.05, 6.7, 270, 1.8, { ink: "#4B4038", glow: 1.1, most: 13 });
  m.solid(rect(-42.5, -23, 42.6, 52), 19); for (const r of [wing, mirror(wing)]) m.solid(r, 17);
}

// ── 서울법원종합청사: 세로로 골이 진 쌍둥이 탑, 네 개의 돌기둥, 반달 모양 현관 ──
export function court(m) {
  m.frame(1543.7, -1136.6, 0.9405, 0.3398, 24.7, 0.61);
  const H = 80, B = 22, wing = rect(-94.2, -35, 103.5, -14), stone = "courtStone";
  m.plinth(wing, stone, 12);
  // 앞의 긴 몸: 아래는 기둥 사이가 깊게 비고 위에 작은 창이 늘어선다
  for (const [p, q] of [[wing[0], [-13.7, -35]], [[8.8, -35], wing[1]]]) {
    layers(m, p, q, [[5.4, 11.6, "courtBig"], [11.6, 20.4, "courtSmall"], [20.4, B, stone]]);
    const d = out(p, q, -3.4); m.wall(shift(p, d), shift(q, d), 0, 5.4, "artGlass"); m.cap([p, q, shift(q, d), shift(p, d)], 5.4, STONE, { down: true, dim: 0.35 }); m.cap([p, q, shift(q, d), shift(p, d)], 0.05, "paving");
    if (m.lod < 2) { const n = Math.round((q[0] - p[0]) / 6.4); for (let i = 0; i <= n; i++) { const e = mix(p, q, Math.min(0.992, Math.max(0.008, i / n))); m.box(e[0], e[1] + 0.8, 1.3, 1.6, 0, 5.4, stone); } }
  }
  layers(m, wing[1], wing[2], [[0, 11.6, stone], [11.6, 20.4, "courtSmall"], [20.4, B, stone]]); layers(m, wing[3], wing[0], [[0, 11.6, stone], [11.6, 20.4, "courtSmall"], [20.4, B, stone]]);
  m.wall([103.5, -14], [53, -14], 0, B, "courtSmall"); m.wall([-59, -14], [-94.2, -14], 0, B, "courtSmall");
  m.wall([-13.7, -30], [8.8, -30], 0, B, stone); m.wall([-13.7, -35], [-13.7, -30], 0, B, stone); m.wall([8.8, -30], [8.8, -35], 0, B, stone);
  m.cap([[-94.2, -35], [-13.7, -35], [-13.7, -30], [8.8, -30], [8.8, -35], [103.5, -35], [103.5, -14], [-94.2, -14]], B - 0.8, "roof");
  m.ring(rect(-94.6, -35.4, 103.9, -13.6), B - 1, B, stone, (i) => (i === 0 ? null : {})); for (const [a, b] of [[-94.6, -13.7], [8.8, 103.9]]) m.box((a + b) / 2, -35.1, b - a, 1.4, B - 1, B + 0.2, stone, { under: STONE });
  for (const a of [-90, -61.2, -32.3, 27.4, 56.4, 85.4]) half(m, a, -35, 2.5, 0, B - 1, stone);
  // 뒤의 낮은 몸
  mass(m, rect(-59, 13, 53, 32), 0, B, "courtSmall", { roof: "roof" }); mass(m, rect(-87.4, 11.3, -59, 31.6), 0, B, "courtSmall", { roof: "roof" }); mass(m, rect(53, 12, 81.8, 32.5), 0, B, "courtSmall", { roof: "roofGreen" }); mass(m, rect(-22.7, 32, 16.8, 45.8), 0, 13, "courtSmall", { roof: "roofGreen" });
  // 두 탑
  for (const [a, b] of [[-59, -9], [3, 53]]) {
    const r = rect(a, -15, b, 13);
    r.forEach((p, i) => {
      const q = r[(i + 1) % 4];
      if (i % 2) { facade(m, p, q, B - 1, H, stone, []); if (m.lod < 2) m.wall(mix(p, q, 0.42), mix(p, q, 0.58), B, H - 7, "bottaSlot"); }
      else { const s = mix(p, q, 0.032), t = mix(p, q, 0.968); m.wall(p, s, B - 1, H, stone); m.wall(t, q, B - 1, H, stone); layers(m, s, t, [[B - 1, H - 10.2, "courtSlot", { v: 0 }], [H - 10.2, H - 5.8, "courtSmall"], [H - 5.8, H, stone]]); }
    });
    m.cap(r, H - 1.2, "roof"); r.forEach((p, i) => m.wall(r[(i + 1) % 4], p, H - 1.2, H, stone));
    m.ring(rect(a - 0.5, -15.5, b + 0.5, 13.5), H - 2.2, H - 0.6, stone); m.cap(rect(a - 0.5, -15.5, b + 0.5, 13.5), H - 2.2, STONE, { down: true });
    m.box((a + b) / 2, -1, 26, 12, H - 1.2, H + 3, "louver", { roof: "roof" });
  }
  helipad(m, 28, -1, H + 3.6, 6.5);
  for (const [a, b, r] of [[-9.4, -13, 2.7], [-9.4, 10.6, 2.7], [3.4, -13, 2.7], [3.4, 10.6, 2.7], [-60.2, -1, 3], [54.2, -1, 3]]) half(m, a, b, r, 0, H + (r < 3 ? 2 : -3), stone);
  m.cap(rect(-9, -14, 3, 13), B - 0.8, "roof"); m.box(-3, -1, 12.4, 17, 64, 76, "bottaSlot", { roof: "roof", under: DARK });
  // 반달 현관
  const door = [[-13.7, -36.6], [8.8, -36.6]], w = 22.5, top = Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI; return [w / 2 + Math.cos(t) * w / 2, 12.4 + Math.sin(t) * w / 2]; });
  slab(m, ...door, [[0, 0], [4, 0], [4, 7.4], [w - 4, 7.4], [w - 4, 0], [w, 0], ...top], 6.4, stone);
  m.wall([-9.7, -33.4], [4.8, -33.4], 0, 7.4, "door", { m: 1, v: 0 });
  if (m.lod < 2) {
    // 가운데의 둥근 문장
    const c = [-2.45, -36.7], ringOf = (r, k = 40) => Array.from({ length: k }, (_, i) => { const t = (i / k) * Math.PI * 2; return [c[0] + Math.cos(t) * r, c[1], 15.4 + Math.sin(t) * r]; });
    m.plate(ringOf(4.4), paint("#DAD4C6", MADE.stone)); m.plate(ringOf(3.7).map(([a, b, h]) => [a, b - 0.06, h]), paint("#3F6B5E", MADE.metal)); m.plate(ringOf(2.6).map(([a, b, h]) => [a, b - 0.12, h]), GOLD); m.plate(ringOf(1.9).map(([a, b, h]) => [a, b - 0.18, h]), paint("#3F6B5E", MADE.metal));
  }
  if (!m.lod) {
    awning(m, [-11, -36.6], [6, -36.6], 9, 6, { thick: 0.4, skin: STEEL, under: SKY, posts: 4, r: 0.24, light: 1 });
    stairs(m, [-24, -46], [19, -46], 10, -1.7, 0, "paving");
    for (let a = -90; a < 100; a += 14.4) if (a < -18 || a > 8) m.wash([a, -35.1], [a + 14.4, -35.1], 5.6, 19, "warm", { power: 0.4 });
    for (const [a, b] of [[-59, -9], [3, 53]]) for (let k = a; k < b - 5; k += 10) m.wash([k, -15.1], [k + 10, -15.1], B, B + 26, "warm", { power: 0.28 });
  }
  m.sign("법원종합청사", -2.45, -36.6, 8.1, 270, 1.5, { ink: "#4B4038", glow: 1.2, most: 14 });
  m.solid(rect(-94, -35, 103, -14), B); m.solid(rect(-88, -14, 82, 32), B);
}

// ── 공소청: 흰 돌 격자의 공소청(옛 대검찰청), 갈색 돌의 서울중앙지방공소청(옛 서울중앙지검), 띠창의 서울광역공소청(옛 서울고검) ──
export function spo(m) {
  m.frame(990, -1373.1, 0.9297, 0.3684, 21.8, 0.19);
  const H = 71.3, ring = rect(-39.9, -11.8, 39.9, 11.8), core = rect(-37, -9, 37, 9);
  m.plinth(ring, "scStone", 8);
  ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; i % 2 ? facade(m, a, b, 9, H, "scStone", [[9.8, 13.8, 13, 60]]) : layers(m, a, b, [[9, H - 9, "spoGrid", { v: 0.4 }], [H - 9, H, "spoTall"]]); if (i % 2 && m.lod < 2) { const d = out(a, b, -1); m.wall(shift(mix(a, b, 9.8 / 23.6), d), shift(mix(a, b, 13.8 / 23.6), d), 13, 60, "bottaSlot"); } });
  m.cap(ring, H - 1.2, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, H - 1.2, H, "scStone"));
  m.cap(ring, 9, STONE, { down: true, dim: 0.3 }); m.ring(core, 0, 9, "hallGlass");
  for (let a = -39; a <= 39; a += 5.57) for (const b of [-11, 11]) m.box(a, b, 1.3, 1.5, 0, 9, "scStone");
  if (!m.lod) { awning(m, [-8, -11.8], [8, -11.8], 9, 5.4, { posts: 4, r: 0.35, light: 1 }); for (let a = -38; a < 38; a += 9.5) m.wash([a, -11.9], [a + 9.5, -11.9], 9, 30, "warm", { power: 0.35 }); }
  helipad(m, 22, 0, H, 7); plant(m, H - 1.2, [[-14, 0, 34, 12, 4.4]]);
  m.sign("공소청", 0, -11.9, 9.6, 270, 1.7, { ink: "#33414C", glow: 1.2, most: 8 });
  m.solid(ring, H);
}

export function dpo(m) {
  m.frame(1241.6, -1245.5, 0.932, 0.3624, 26.5, 0.77);
  const H = 72.3, ring = rect(-62, -14, 47, 8), low = [[-77, -30], [-17.9, -30], [-17.8, -38.8], [9.8, -38.8], [9.8, -30], [69.1, -30], [69.1, 6], [50.1, 6], [50.1, 15], [-77, 15]];
  m.plinth(low, "dpoStone", 10);
  mass(m, low, 0, 9, "dpoGrid", { roof: "lawn", v: 0.6 }); mass(m, rect(9, 15, 62.3, 43.7), 0, 12, "dpoGrid", { roof: "roof" }); mass(m, rect(-43.9, 15, -17, 34.3), 0, 8, "dpoGrid", { roof: "roof" });
  ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; if (i % 2) { m.wall(a, b, 9, H, "dpoStone"); if (m.lod < 2) m.wall(mix(a, b, 0.41), mix(a, b, 0.59), 12, H - 8, "dpoGrid", { n: 1, u: 0.5 }); } else layers(m, a, b, [[9, H - 5, "dpoGrid", { v: 0.4 }], [H - 5, H, "dpoStone"]]); });
  m.cap(ring, H - 1.4, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, H - 1.4, H, "dpoStone"));
  helipad(m, -40, -3, H, 7); m.box(0, -3, 62, 10, H - 1.4, H + 2.4, "louver", { roof: "roof" });
  if (!m.lod) { m.wall([-16, -38.86], [8, -38.86], 0, 5.2, "door", { m: 1, v: 0 }); awning(m, [-14, -38.8], [6, -38.8], 8, 5.4, { posts: 4, r: 0.35, light: 1 }); for (let a = -60; a < 44; a += 13) m.wash([a, -14.1], [a + 13, -14.1], 9, 30, "warm", { power: 0.35 }); }
  m.sign("서울중앙지방공소청", -4, -38.85, 6.3, 270, 1.5, { ink: "#EFE7D8", most: 18 });
  m.solid(low, 9); m.solid(ring, H);
}

export function hpo(m) {
  m.frame(1148.8, -1224, 0.9416, 0.3366, 20.6, 0.41);
  const ring = rect(-33, -8.4, 33, 8.4), H = 70;
  m.plinth(ring, "scStone", 8);
  ring.forEach((a, i) => { const b = ring[(i + 1) % 4]; i % 2 ? m.wall(a, b, 0, H, "scStone") : layers(m, a, b, [[0, 5, "hallGlass"], [5, H - 4, "hpoBand", { v: 0.2 }], [H - 4, H, "scStone"]]); });
  m.cap(ring, H - 1.2, "roof"); ring.forEach((a, i) => m.wall(ring[(i + 1) % 4], a, H - 1.2, H, "scStone")); plant(m, H - 1.2, [[4, 0, 30, 9, 4]]);
  if (!m.lod) awning(m, [-8, -8.4], [8, -8.4], 6, 5, { posts: 2, r: 0.3, light: 0.9 });
  m.sign("서울광역공소청", 0, -8.45, H - 3.4, 270, 2, { ink: "#33414C", glow: 1.2, most: 20 });
  m.solid(ring, H);
}

// ── 서울성모병원: 푸른 띠창을 두른 얇고 높은 병동, 흰 상자와 비스듬한 유리의 낮은 몸 ──
export function stmary(m) {
  m.frame(953.9, -509.2, 0.9761, 0.2172, 7.4, 0.34);
  const H = 91, P = 26.5, panel = "smPanel";
  // 낮은 몸: 서쪽은 앞으로 기운 유리, 위에 흰 상자가 얹혀 있다
  const west = [[-55, 45], [-55, -16]], lean = [[-58.4, 45], [-58.4, -16]];
  m.bend(west, 0, P, "smGlass", { tops: lean, m: 6, v: 0 }); m.wall([-55, -16], [52, -16], 0, P, "smStone"); m.wall([52, -16], [52, 60], 0, P, "smStone"); m.wall([52, 60], [-55, 60], 0, P, "smStone"); m.wall([-55, 60], [-55, 45], 0, P, panel);
  m.plate([[-55, -16, 0], [-55, -16, P], [-58.4, -16, P]], "smGlass", { both: true }); m.plate([[-55, 45, 0], [-58.4, 45, P], [-55, 45, P]], "smGlass", { both: true });
  m.cap([[-58.4, -16], [52, -16], [52, 60], [-55, 60], [-55, 45], [-58.4, 45]], P - 0.4, "roof");
  mass(m, rect(-61, 22, -20, 63), P, P + 9.6, "smStrip", { roof: "roof", under: WHITE }); mass(m, rect(-52, 12, -14, 40), P, P + 4.8, panel, {}); mass(m, rect(6, 14, 48, 58), P, P + 5, "smStone", {});
  // 병동 두 짝과 가운데의 흰 심
  for (const [a, b, s, t] of [[-55, -5, -16, 9], [0, 48, -17.6, 7.6]]) {
    const r = rect(a, s, b, t);
    r.forEach((p, i) => {
      const q = r[(i + 1) % 4];
      if (i % 2) { const k = mix(p, q, 0.36), n = mix(p, q, 0.64); m.wall(p, k, P, H, "smBand"); m.wall(n, q, P, H, "smBand"); const d = out(p, q, -1.2); m.wall(shift(k, d), shift(n, d), P, H, "smGlass"); m.wall(k, shift(k, d), P, H, WHITE); m.wall(shift(n, d), n, P, H, WHITE); }
      else m.wall(p, q, P, H - 5, "smBand", { v: 0 });
      if (i % 2 === 0) m.wall(p, q, H - 5, H, panel);
    });
    m.cap(r, H - 1.4, "roof"); r.forEach((p, i) => m.wall(r[(i + 1) % 4], p, H - 1.4, H, panel));
    for (const [i, h] of [[0, 3.2], [2, 3.2]]) { const p = r[i], q = r[(i + 1) % 4]; slab(m, p, q, [[0, H], [b - a, H], [b - a, H + h], [0, H + h]], 0.6, panel); } // 옥상에 솟은 테
  }
  m.box(-2.5, -4, 5.4, 28, P, H + 4.6, panel, { roof: "roof" }); if (m.lod < 2) m.wall([-3.6, -18.06], [-1.4, -18.06], P + 3, H, "smGlass");
  helipad(m, 28, -5, H + 0.4, 7.5); plant(m, H - 1.4, [[-32, -3, 26, 12, 4]]);
  // 남쪽 몸: 주황색 벽을 세워 넣은 흰 상자
  const south = rect(-36.8, -55.6, 49.2, -42); mass(m, south, 0, 24, "smStone", { roof: "terrace", side: (i) => (i === 3 ? { skin: panel } : null) });
  slab(m, [-41, -56.4], [50, -56.4], [[0, 0], [91, 0], [91, 25], [0, 30]], 0.8, "smOrange"); mass(m, rect(-36.4, -55, -18, -42.6), 24, 28.5, panel, {}); mass(m, rect(20, -56, 54.6, -20), 0, 21, "smStone", { roof: "terrace" });
  mass(m, rect(-54.6, -45, -36.8, -16), 0, 13, "smStone", { roof: "lawn" }); m.cap(rect(-36.8, -42, 20, -16), 9, "lawn"); m.lathe(-46, -24, [[4.4, 0], [6.4, 17], [0, 17]], "bottaSlot", { n: 24 });
  if (!m.lod) {
    awning(m, [-28, -56.4], [18, -56.4], 9, 5.2, { posts: 6, r: 0.3, light: 1 }); m.wall([-26, -56.5], [14, -56.5], 0, 4.8, "door", { m: 1, v: 0 });
    for (let a = -52; a < 46; a += 14) m.wash([a, -17.7], [a + 14, -17.7], P, P + 24, "white", { power: 0.3 });
  }
  m.sign("서울성모병원", 24, -17.65, H - 4.2, 270, 3.4, { ink: "#1F5E93", glow: 2.4, most: 30 }); m.sign("서울성모병원", -55.05, -3.5, H - 5.4, 180, 2.6, { ink: "#1F5E93", glow: 2.4, most: 22 });
  m.solid(rect(-55, -16, 52, 61), P); m.solid(rect(-54, -56, 54, -16), 21);
}

export function annex(m) { // 서울성모병원 별관: 흰 판에 작은 창이 촘촘한 건물들
  m.frame(1003.2, -783.1, 0.9754, 0.2205, 17.2, 0.52);
  const wall = "annex";
  m.plinth(rect(-54, -55, 41, 67), wall, 4);
  mass(m, rect(-21.8, 30.6, 41.2, 67), 0, 36.5, wall, { roof: "roofGreen" }); mass(m, rect(-19.8, 8, 41.3, 30.6), 0, 41, wall, { roof: "roofGreen" }); mass(m, rect(4, -53, 41.5, 8), 0, 30, wall, { roof: "roofGreen" });
  mass(m, rect(-29.5, -53, 4, 8), 0, 26, wall, { roof: "terrace" }); mass(m, rect(-54.5, -31.5, -29.5, 12), 0, 22, wall, { roof: "roofGreen" }); mass(m, rect(-46, -46.6, -32.2, -31.5), 0, 14, wall, { roof: "roof" });
  plant(m, 39.8, [[6, 19, 26, 10, 4], [32, 20, 9, 12, 5]]);
  if (!m.lod) { m.wall([-54.56, 8], [-54.56, -28], 0, 4, "hallGlass"); awning(m, [-54.5, 2], [-54.5, -20], 5, 4.2, { posts: 3, light: 0.9 }); }
  m.sign("가톨릭대학교 성의교정", -54.5, -9, 18.2, 180, 1.8, { ink: "#1F5E93", glow: 1.8, most: 24 });
  m.solid(rect(-54, -53, 41, 67), 22);
}

export function lab(m) { // 의과학연구원: 산기슭에 선 흰 탑
  m.frame(1107.4, -635.3, 0.9831, 0.1832, 18.2, 0.93);
  const body = [[-18, -14.5], [-8, -24.5], [15.5, -24.5], [15.5, 11.8], [4.8, 26], [2, 62.3], [-18.4, 62.2]];
  m.plinth(body, "smPanel", 9); mass(m, rect(-11, -50.8, 23.1, -24.5), 0, 58, "labGlass", { roof: "roof", side: (i) => (i === 0 ? { skin: "smPanel" } : null) });
  mass(m, body, 0, 74.5, "labGlass", { roof: "roof", side: (i) => (i === 5 || i === 0 ? { skin: "smPanel" } : null) });
  plant(m, 73.4, [[-8, 30, 14, 40, 4.5]]); m.solid(body, 70); m.solid(rect(-11, -50.8, 23.1, -24.5), 58);
}

// ── 국립중앙도서관: 굵은 돌기둥 사이의 푸른 유리, 앞으로 내민 돌 띠와 큰 글씨 ──
export function library(m) {
  m.frame(787.2, -964.2, 0.9359, 0.3523, 23.4, 0.66);
  const A = 31.4, B = 44.8, body = rect(-A + 3, -B + 3, A - 3, B - 3), stone = "libStone", H = 36;
  m.plinth(rect(-A, -B, A, B), stone, 9);
  m.cap(rect(-A, -B, A + 4, B), 1.2, "paving"); m.ring(rect(-A, -B, A + 4, B), -5, 1.2, stone); m.deck(rect(-A, -B, A + 4, B), 1.2);
  body.forEach((a, i) => { const b = body[(i + 1) % 4]; layers(m, a, b, [[1.2, 7, i === 1 ? "artGlass" : "libSide"], [7, 17.4, "libGlass", { v: 0.2 }], [17.4, 19.2, stone], [19.2, 21.8, "libRibbon"], [21.8, 24, stone]]); });
  // 위로 갈수록 내민 두 겹의 돌 띠
  const over = (d) => rect(-A - d, -B - d, A + d, B + d), one = over(0.4), two = over(2.2);
  m.cap(one, 23.4, STONE, { down: true, dim: 0.25 }); m.ring(one, 23.4, 26.6, stone); m.cap(one, 26.6, stone);
  m.ring(over(-1.2), 26.6, 29.4, "libRibbon", { v: 0.1 });
  m.cap(two, 29.4, STONE, { down: true, dim: 0.25 }); m.ring(over(1.4), 29.4, 30.2, STONE); m.ring(two, 30.2, H, stone); m.cap(two, 30.2, STONE, { down: true }); m.cap(two, H - 1, "roof"); two.forEach((a, i) => m.wall(two[(i + 1) % 4], a, H - 1, H, stone));
  if (m.lod < 2) {
    for (const s of [1, -1]) for (let i = 0; i <= 9; i++) m.box(s * (A - 1.5), -B + 1.4 + (i * (2 * B - 2.8)) / 9, 3, 1.7, 1.2, 23.4, stone);
    for (const s of [1, -1]) for (let i = 1; i < 7; i++) m.box(-A + 1.5 + (i * (2 * A - 3)) / 7, s * (B - 1.5), 1.7, 3, 1.2, 23.4, stone);
  }
  m.block(rect(-14, -26, 12, 26), H - 1, H + 3.4, stone, "roofGreen", 0.6);
  if (!m.lod) {
    m.wall([A - 2.94, -26], [A - 2.94, 26], 1.2, 4.4, "door", { v: 0 }); stairs(m, [A + 4, -34], [A + 4, 34], 7, 0, 1.2, "paving");
    for (let b = -40; b < 40; b += 9.6) { m.wash([A + 0.1, b], [A + 0.1, b + 9.6], 1.4, 20, "warm", { power: 0.5 }); m.pool(A + 7, b + 5, 9, 0.7); }
  }
  m.sign("국립중앙도서관", A + 2.2, 0, 31.4, 0, 3.2, { ink: "#1E3A6E", glow: 2, most: 34 });
  m.solid(rect(-A, -B, A, B), H);
}

export function digital(m) { // 디지털도서관: 잔디 마당 밑에 묻힌 몸, 길 쪽으로 기운 돌벽과 유리 세모
  m.frame(856.3, -926.6, 0.9383, 0.3459, 22.3, 0.16);
  const ring = [[-31.8, -58.1], [32.1, -54.8], [33.9, 13], [38.7, 34.2], [39.4, 41.9], [-31.8, 65.6]], H = 17.4;
  m.plinth(ring, "libStone", 7);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; m.wall(a, b, 0, H + 0.9, "libStone"); m.wall(b, a, H, H + 0.9, "libStone"); });
  m.cap(ring, H, "lawn");
  const p = ring[1], q = ring[2];
  if (m.lod < 2) {
    const d = out(p, q, 0.1), at = (s, h) => [...shift(mix(p, q, s), d), h];
    m.plate([at(0.12, 0), at(0.97, 0), at(0.97, 15.4), at(0.72, 15.4)], "artGlass"); m.plate([at(0.72, 0), at(0.97, 0), at(0.97, 4.2), at(0.72, 4.2)].map(([a, b, h]) => [a + 0.05, b, h]), "door", { v: 0 });
    m.lathe(-15, 20, [[7, H], [7, H + 0.8], [5.4, H + 0.8], [5.4, H + 0.3], [0, H + 0.4, "clear"]], "libStone", { n: 32 }); // 마당의 둥근 천창
  }
  if (!m.lod) { for (let s = 0.1; s < 0.9; s += 0.2) { const a = mix(p, q, s), b = mix(p, q, s + 0.2), d = out(p, q, 0.2); m.wash(shift(a, d), shift(b, d), 0.3, 12, "warm", { power: 0.5 }); } }
  m.sign("국립중앙도서관 디지털도서관", ...mix(p, q, 0.24), 14.6, 0, 1.5, { ink: "#4B4038", glow: 1.4, most: 26 });
  m.solid(ring, H); m.deck(ring, H);
}

// ── 사랑의교회: 금빛 가로살을 두른 둥근 유리 탑 둘과 그 사이의 마당 ──
export function sarang(m) {
  m.frame(1205.1, -1733.1, 0.9212, 0.3892, 13, 0.85);
  const south = [[-13.1, -57], [-8.7, -60.7], [2, -61.8], [13.9, -61.6], [17.4, -60.4], [20.2, -57.6], [21.2, -54.2], [19.7, -11.2], [17.1, -15.6], [11.8, -20.6], [7.4, -22.7], [2.7, -22.5], [-4.8, -17], [-9.1, -6.3], [-13.1, -6]], north = [[-13.1, 30], [-7.7, 30], [-7, 45], [-3.8, 52], [-0.8, 54.9], [3.3, 56.4], [9.9, 54.9], [10.1, 79.7], [4.7, 83.8], [-1.6, 85.8], [-7.9, 85.4], [-13.1, 83.1]];
  for (const [r, H] of [[south, 60], [north, 44]]) {
    m.ring(r, 0, 9.4, "churchGlass", { v: 0, u: 0, n: 99 });
    m.ring(r, 9.4, H - 8, "goldFin", { v: 0, u: 0, n: 99, m: 99 });
    m.ring(r, H - 8, H, "churchGlass", { v: 0, u: 0, n: 99 }); m.cap(r, H - 1.2, "roof");
    r.forEach((a, i) => m.wall(r[(i + 1) % r.length], a, H - 1.2, H, STEEL));
    m.solid(r, H);
  }
  mass(m, rect(-13.1, -6, -8.4, 30), 0, 33, "churchGlass", {});
  plant(m, 58.8, [[3, -42, 16, 20, 3.4]]); plant(m, 42.8, [[-2, 70, 12, 16, 3]]);
  if (!m.lod) { // 두 탑 사이의 마당: 유리로 내려가는 예배당 어귀
    const h = m.foot(4, 16); m.box(5, 16, 13, 30, h, h + 4.4, "hallGlass", { roof: "clear" }); m.rod([14, 2, h], [14, 2, h + 17], 0.35, STEEL); m.rod([11.6, 2, h + 12.6], [16.4, 2, h + 12.6], 0.3, STEEL); m.pool(5, 16, 18, 1);
  }
  m.sign("사랑의교회", 21, -34, 52.5, 358, 3, { most: 17 }); m.sign("SaRang Church", 3, -61.9, 52.5, 270, 2.4, { most: 16 });
}
