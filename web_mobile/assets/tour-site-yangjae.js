// 남부터미널과 양재의 큰 건물: 국제전자센터, 한전아트센터, 현대자동차그룹 본사, LG전자 서초R&D캠퍼스, aT센터.
// 윤곽은 건축물대장의 도형이고, 높이는 2026년에 거리에서 찍은 사진의 올려다본 각도로 재었다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae1";
import { awning, DARK, helipad, inset, layers, long, mass, mix, out, plant, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const SOFFIT = paint("#CFCDC6", MADE.stone), CROWN = paint("#E4E7E8", MADE.metal);
const lipOf = (m, ring, low, high, skin) => ring.forEach((a, i) => m.wall(ring[(i + 1) % ring.length], a, low, high, skin, { blank: true }));

// ── 국제전자센터: 둥글게 휜 흰 백화점 몸, 푸른 유리 원통, 뒤의 높은 사무동 ──
export function ietc(m) {
  m.frame(2101.8, -2395.5, 0.9595, 0.2818, 25.6, 0.47);
  const H = 102, L = 43, tower = [[-32.2, -30.8], [27.4, -30.8], [27.6, -19], [31.2, -19], [31.1, 9.2], [-35.4, 9.3], [-35.7, -18.9], [-31.6, -19]], curve = [[15.2, 34.4], [5.2, 34.8], [-3.2, 34.2], [-7, 33.4], [-12.4, 30.8], [-17.8, 26.9], [-21.4, 22.7], [-24, 17.2], [-25.8, 9.3]], low = [[-25.8, 9.3], [28, 9.3], ...curve.slice(0, -1)];
  m.plinth([...tower.slice(0, 5), ...curve, ...tower.slice(5)], "smPanel", 9);
  mass(m, tower, 0, H, "ietcGrid", { side: (i) => (i === 4 ? { v: 0 } : i === 6 || i === 2 ? { skin: "labGlass" } : null) });
  m.wall([14, 9.4], [2, 9.4], L, H - 4, "labGlass"); m.box(-3, -11, 30, 20, H - 1, H + 7, "smPanel", { roof: "roof" }); plant(m, H - 1.1, [[20, -12, 10, 18, 3.5]]);
  // 휜 몸: 아래는 기둥 사이의 진열창, 가운데는 막힌 벽, 위에는 네모 창 한 줄과 내민 테
  m.wall([28, 9.3], [28, 24], 0, L, "smPanel");
  m.bend(curve, 0, 6, "ssgWindow"); m.bend(curve, 6, 33, "smPanel"); m.bend(curve, 33, 38, "ietcTop", { v: 0 }); m.bend(curve, 38, L, "smPanel");
  m.cap(low, L - 0.8, "roof"); const rim = inset(low, -1.6); m.cap(rim, L - 1.8, SOFFIT, { down: true }); m.ring(rim, L - 1.8, L - 0.9, DARK); m.cap(rim, L - 0.9, "roof");
  if (m.lod < 2) curve.forEach((p, i) => { if (i % 1 === 0) { const q = curve[Math.min(curve.length - 1, i + 1)], o = i + 1 < curve.length ? out(p, q, 0.9) : [-0.9, 0]; m.column(p[0] + o[0], p[1] + o[1], 0.55, 0, 6, "smPanel"); } });
  m.bend(curve.map((p, i) => { const q = curve[Math.min(curve.length - 1, i + 1)], o = i + 1 < curve.length ? out(p, q, 1.8) : [-1.8, 0]; return [p[0] + o[0], p[1] + o[1]]; }), 6, 7.2, "smPanel");
  // 유리 원통과 흰 머리
  m.lathe(24, 29, [[7.4, 0], [7.4, 56, "labGlass"], [8, 56], [8, 64], [7, 64], [7, 63.4], [0, 63.4, "roof"]], "smPanel", { n: m.lod ? 16 : 36, v: 0 });
  if (!m.lod) { for (const [s, t] of [[-16, 29], [-22, 22]]) m.wash([s + 4, t + 3.2], [s, t], 7, 24, "warm", { power: 0.5 }); m.lathe(24, 29, [[8.1, 57.5], [8.1, 58]], paint("#E9F3FF", 1.2), { n: 36 }); }
  m.sign("국제전자센터", -5, 34.2, 25, 97, 3.2, { ink: "#1D3F77", glow: 2, most: 24 }); m.sign("국제전자센터", -3, 9.4, H - 6, 90, 3.6, { ink: "#1D3F77", glow: 2.4, most: 30 });
  m.solid([...tower.slice(0, 5), ...curve, ...tower.slice(5)], L); m.solid(circle(24, 29, 7.6, 14), 60);
}

// ── 한전아트센터: 세로로 골이 진 흰 돌 탑과 그 앞의 둥근 공연장 ──
export function kepco(m) {
  m.frame(2979.6, -2296, 0.8583, -0.5131, 10, 0.58);
  const H = 78, tower = rect(-32.3, -59.4, 28.4, 9.5), hall = [[-0.3, 9.6], [32.3, 9.6], [31, 18.7], [28.3, 30.9], [25.6, 39.6], [22.6, 47.3], [19.6, 55.6], [15.8, 64.1], [11.2, 71.4], [6, 77.8], [-5.3, 66.4], [-4.5, 32.6]], box = [[-33.3, 53.7], [-30.1, 35.7], [-23.5, 36.6], [-22.3, 29.4], [-4.5, 32.6], [-4, 58.8], [-9.9, 57.7], [-11.6, 65.5], [-28.3, 62.5]];
  m.plinth(tower, "courtStone", 6); m.plinth(hall, "courtStone", 6); m.plinth(box, "courtStone", 6);
  mass(m, tower, 0, H, "kepcoSlot", { v: 1.2, holes: { 2: [[13.5, 18.5, 18, H - 6, 2.4, "labGlass"]], 0: [[27, 33, 12, H - 6, 2.4, "labGlass"]] } });
  helipad(m, -10, -14, H, 7.5); m.box(6, -40, 30, 20, H - 1.1, H + 5, "smPanel", { roof: "roof" });
  // 공연장: 위는 흰 돌벽, 아래는 푸른 유리 띠
  const arcOf = hall.slice(1, 10), T = 23;
  m.bend(arcOf, 0, 4.4, "hallGlass", { v: 0 }); m.bend(arcOf, 4.4, 13.2, "smGlass", { v: 0 }); m.bend(arcOf, 13.2, T, "libStone");
  for (const i of [9, 10, 11]) m.wall(hall[i], hall[(i + 1) % 12], 0, T, "libStone"); m.cap(hall, T - 0.8, "roof"); lipOf(m, hall, T - 0.8, T, "libStone");
  m.block(rect(6, 16, 22, 44), T - 1, T + 7, "libStone", "roof", 0.6);
  mass(m, box, 0, 15, "smStone", { roof: "roof" });
  if (!m.lod) {
    const p = hall[8], q = hall[9]; awning(m, p, q, 6, 5, { posts: 3, r: 0.25, light: 1 }); awning(m, [-5.6, 66], [-4.6, 40], 5, 5, { light: 0.8 });
    for (let i = 1; i < 9; i++) { const [a, b] = [hall[i], hall[i + 1]], d = out(a, b, 0.15); m.wash(shift(a, d), shift(b, d), 13.4, 22, "gold", { power: 0.6 }); }
  }
  m.sign("한전아트센터", 24.9, 43.5, 16.6, 20, 2.2, { ink: "#A8843A", glow: 1.6, most: 15 }); m.sign("한국전력공사", -8, 9.55, H - 5, 90, 3.4, { ink: "#20508A", glow: 2.2, most: 28 });
  m.solid(tower, H); m.solid(hall, T); m.solid(box, 15);
}

// ── 현대자동차그룹 본사: 흰 격자와 푸른 유리 모서리의 쌍둥이 탑, 사이의 둥근 유리 지붕 ──
function twin(m, H, name, sizes) {
  const [A, B] = [16.8, 26.5], ring = rect(-A, -B, A, B), P = 17;
  mass(m, sizes, 0, P, "hyBase", { roof: "deckRoof", v: 0.6 }); if (m.lod < 2) m.cap(inset(sizes, 3.4), P - 0.9, "lawn");
  m.ring(inset(ring, 1.6), P - 1, P + 4.4, "artGlass"); m.cap(ring, P + 4.4, SOFFIT, { down: true });
  if (m.lod < 2) for (let i = 0; i < 4; i++) { const a = ring[i], b = ring[(i + 1) % 4], n = i % 2 ? 7 : 5; for (let k = 0; k < n; k++) { const p = mix(a, b, (k + 0.02) / n); m.box(p[0] * 0.965, p[1] * 0.98, 1.2, 1.2, P - 1, P + 4.4, CROWN); } }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], l = long(a, b), c = i % 2 ? 7.2 : 4.6, put = (s, t, skin, more) => m.wall(mix(a, b, s / l), mix(a, b, t / l), P + 4.4, H, skin, more);
    put(0, c, "hyCorner", { u: 0, v: 0, n: 9 }); put(l - c, l, "hyCorner", { u: 0, v: 0, n: 9 });
    if (i % 2) { // 넓은 쪽: 가운데에 푸른 유리 벽이 앞으로 나온다
      const s = l / 2 - 7.6, t = l / 2 + 7.6, d = out(a, b, 1.6), p = mix(a, b, s / l), q = mix(a, b, t / l);
      put(c, s, "hyGrid", { v: 0.3 }); put(t, l - c, "hyGrid", { v: 0.3 }); m.wall(shift(p, d), shift(q, d), P - 1, H + 3, "hyCore", { v: 0 }); m.wall(p, shift(p, d), P - 1, H + 3, "hyCore"); m.wall(shift(q, d), q, P - 1, H + 3, "hyCore"); m.cap(i === 1 ? [shift(p, d), shift(q, d), q, p] : [p, shift(p, d), shift(q, d), q], H + 3, "roof");
    } else put(c, l - c, "hyGrid", { v: 0.3 });
  });
  m.cap(ring, H, "roof");
  m.block(rect(-A + 4.6, -B, A - 4.6, B), H - 0.2, H + 4.6, "smPanel", "roof", 1.2); m.block(rect(-A, -B + 7.2, A, B - 7.2), H - 0.2, H + 4.6, "smPanel", "roof", 1.2); m.box(0, 0, 17, 26, H + 3, H + 8.6, "smPanel", { roof: "roof" }); helipad(m, 0, 0, H + 9.1, 7);
  if (m.lod < 2) m.rod([0, -9, H + 8], [0, -9, H + 21], 0.3, STEEL, { thin: 0.08 });
  for (const [a, b, f] of [[0, B, 90], [0, -B, 270]]) m.sign(name, a, b, H + 0.4, f, 3.8, { ink: "#123E74", glow: 2.6, most: 21 });
  m.solid(sizes, P); m.solid(ring, H);
}

export function hyundai(m) {
  m.frame(4271.4, -4681.2, 0.7321, 0.6812, 7.1, 0.23);
  const W = 14.4;
  twin(m, 100, "KIA", [[-35.8, -30], [35, -30], [35, 31.3], [-18, 31.3], [-18, 27], [-35.8, 27]]);
  // 두 탑 사이의 둥근 유리 지붕
  m.vault([42.2, -31], [42.2, 32], W, 13, 6.5, "hyCore", { ends: "hyCore", n: m.lod ? 6 : 14 }); m.wall([35, -31], [49.4, -31], 0, 13, "hallGlass"); m.wall([49.4, 32], [35, 32], 0, 13, "hallGlass");
  if (!m.lod) { awning(m, [36, -31], [48.6, -31], 7, 6, { posts: 2, r: 0.3, light: 1 }); awning(m, [48.6, 32], [36, 32], 7, 6, { posts: 2, r: 0.3, light: 1 }); }
  m.solid(rect(35, -31, 49.4, 32), 13);
  m.frame(4330.1, -4625.9, 0.7331, 0.6801, 6.9, 0.71);
  twin(m, 100, "HYUNDAI", rect(-31.3, -30.5, 31, 30.7));
}

// ── LG전자 서초R&D캠퍼스: 두 장의 날을 세운 듯한 얇은 탑, 떠 있는 유리 막대, 흙빛 가로살의 연구동 ──
export function lg(m) {
  m.frame(3569.7, -5016.5, 0.7329, 0.6803, 15.7, 0.38);
  const H = 119, fin = "lgFin";
  m.plinth([[-77.4, -24.5], [16, -24.5], [16, -72], [29, -88], [46, -88], [52.7, 50.4], [-38.8, 50.4]], "lgTerra", 8);
  for (const [s, t, h] of [[-71.6, -58.6, H], [-55.4, -43.1, H - 5]]) mass(m, rect(16.1, s, 29.4, t), 0, h, fin, { lip: 0.8 });
  mass(m, rect(17.7, -58.6, 27.8, -55.4), 0, H - 11, "hyCore", { v: 0, u: 0 });
  if (m.lod < 2) for (let h = 14; h < H - 14; h += 13.8) m.box(22.7, -57, 11.6, 3.2, h, h + 0.5, WHITE); // 두 날을 잇는 다리
  mass(m, rect(29.4, -88, 46.3, -43.1), 0, 19, "lgTerra", { roof: "deckRoof" });
  // 떠 있는 유리 막대
  const bar = rect(29, -43.1, 46, 22.1); mass(m, bar, 7.4, 19.4, "lgGlass", { under: SOFFIT, roof: "lawn", v: 0 }); m.ring(rect(33, -42, 42, 21), 0, 7.4, "artGlass"); if (m.lod < 2) for (let b = -40; b < 22; b += 10) for (const a of [30.4, 44.6]) m.column(a, b, 0.45, 0, 7.4, STEEL);
  // 동북쪽 연구동: 가로살을 두른 돌 상자, 끝이 비스듬하다
  const wing = [[-15.5, 22.1], [52.7, 22.1], [52.7, 50.4], [-15.5, 50.4]], low = [0, 0, 0, 0], high = [21, 27, 27, 21];
  wing.forEach((a, i) => { const b = wing[(i + 1) % 4], j = (i + 1) % 4; if (i === 1) m.wall(a, b, low[i], 27, "lgLouver"); else m.wall(a, b, 0, high[i], "lgTerra", { highB: high[j] }); }); m.plate(wing.map((p, i) => [...p, high[i]]), "roof"); if (m.lod < 2) m.plate(inset(wing, 5).map((p, i) => [...p, high[i] + (i === 1 || i === 2 ? -0.2 : 0.6)]), "lawn");
  mass(m, [[-77.4, -24.5], [-3.2, -24.5], [-3.2, 22.1], [-15.5, 22.1], [-15.5, 46.6], [-38.8, 46.5], [-45.9, 33.3], [-55.8, 8.7]], 0, 28, "labGlass", { roof: "roof", side: (i) => (i === 0 ? { skin: "lgLouver" } : null) }); plant(m, 26.9, [[-34, 6, 44, 10, 4], [-30, -10, 60, 12, 2.4]]);
  if (!m.lod) { m.sign("LG전자 서초R&D캠퍼스", 46.4, -66, 9.4, 0, 1.8, { ink: "#FFFFFF", most: 26 }); m.pool(48, -20, 14, 0.8); m.pool(48, 8, 14, 0.8); }
  m.sign("LG", 29.45, -49, H - 13, 0, 4.6, { ink: "#B01943", glow: 2.2, most: 9 });
  m.rim(rect(16.1, -71.6, 29.4, -58.6), H + 0.1, "white", { width: 0.4 });
  m.solid(rect(16, -88, 46.3, -43), 19); m.solid(rect(33, -42, 42, 22), 19); m.solid([[-77.4, -24.5], [-3.2, -24.5], [-3.2, 22.1], [52.7, 22.1], [52.7, 50.4], [-38.8, 46.5], [-55.8, 8.7]], 21);
}

// ── aT센터: 청록 유리 탑과 길게 휜 유리 전시장 ──
export function at(m) {
  m.frame(3984, -4224.6, 0.9971, 0.0766, 3.7, 0.29);
  const H = 62, T = 19, u = [0.805, 0.593], v = [-0.61, 0.79], p1 = [63.5, -34.4], p2 = [37.8, -1.1], go = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k], tower = [go(p1, u, -26), p1, p2, go(p2, u, -26)];
  const hall = [[-33.4, -63.4], [18, -62], [21.3, -12.4], [20.5, 21.7], [18.8, 33.7], [15.6, 50.5], [8.8, 67.3], [3.4, 74.8], [-3.2, 81.3], [-8.4, 85.6], [-14.3, 89], [-20.1, 90.2], [-25.7, 89.1], [-30.9, 84.1], [-33.4, 76.3]];
  const round = hall.slice(2, 14);
  m.wall(hall[0], hall[1], 0, T, "smPanel"); m.wall(hall[1], hall[2], 0, T, "atHall"); m.bend(round, 0, T, "atHall", { v: 0 }); m.wall(hall[13], hall[14], 0, T, "atHall"); m.wall(hall[14], hall[0], 0, T, "smStrip");
  const brim = inset(hall, -1.8); m.cap(brim, T, WHITE, { down: true, dim: 0.2 }); m.ring(brim, T, T + 0.9, CROWN); m.cap(brim, T + 0.9, "hallRoof");
  if (m.lod < 2) for (let i = 0; i < round.length; i++) { const o = i + 1 < round.length ? out(round[i], round[i + 1], 1.2) : [0, 1.2]; m.column(round[i][0] + o[0], round[i][1] + o[1], 0.3, 0, T, STEEL); }
  mass(m, [go(p1, u, -50.7), go(p1, u, -24), go(p2, u, -24), [21.3, -12.4], [18.6, -56]], 0, 8, "hallGlass", { roof: "clear" });
  // 탑: 넓은 쪽은 청록 유리, 좁은 쪽은 흰 벽
  tower.forEach((a, i) => { const b = tower[(i + 1) % 4]; if (i % 2) layers(m, a, b, [[0, 12.4, "hallGlass"], [12.4, H, "atGlass", { v: 0 }]]); else { m.wall(a, mix(a, b, 0.7), 0, H + 1.6, "smPanel"); m.wall(mix(a, b, 0.7), b, 0, H, "annex"); } });
  m.cap(tower, H - 1.2, "roof"); tower.forEach((a, i) => m.wall(tower[(i + 1) % 4], a, H - 1.2, H, "smPanel", { blank: true })); { const c = mix(tower[0], tower[2], 0.5); m.box(c[0], c[1], 14, 24, H - 1.2, H + 3.6, "louver", { roof: "roof", turn: 36.4 }); }
  if (m.lod < 2) { const a = tower[1], b = tower[2], d = out(a, b, 1.6); for (const s of [0.3, 0.7]) { const p = shift(mix(a, b, s), d); m.box(p[0], p[1], 1.6, 1.6, 0, 13.2, CROWN, { turn: 36.4 }); } const p = shift(mix(a, b, 0.29), d), q = shift(mix(a, b, 0.71), d); m.wall(p, q, 11.4, 13.2, CROWN); m.cap([p, q, mix(a, b, 0.71), mix(a, b, 0.29)], 13.2, CROWN); m.cap([mix(a, b, 0.29), p, q, mix(a, b, 0.71)], 11.4, SOFFIT, { down: true }); }
  if (!m.lod) { const a = tower[1], b = tower[2]; m.wall(shift(mix(a, b, 0.36), out(a, b, 0.08)), shift(mix(a, b, 0.64), out(a, b, 0.08)), 0, 4.2, "door", { v: 0 }); const c = shift(mix(a, b, 0.5), out(a, b, 7)); m.pool(c[0], c[1], 12, 1); }
  const s = mix(tower[0], tower[1], 0.36); m.sign("aT Center", s[0], s[1], H - 6, -53.4, 3.4, { ink: "#1B6B4A", glow: 2.2, most: 16 }); const e = mix(tower[2], tower[3], 0.34); m.sign("aT Center", e[0], e[1], H - 6, 126.6, 3.4, { ink: "#1B6B4A", glow: 2.2, most: 16 });
  m.sign("aT센터", 21.5, 12, T - 4, 2, 2.6, { ink: "#FFFFFF", most: 14 });
  m.solid(tower, H); m.solid(hall, T); m.solid([go(p1, u, -50.7), go(p1, u, -24), go(p2, u, -24), [21.3, -12.4], [18.6, -56]], 8);
}
