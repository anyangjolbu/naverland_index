// 한강대로와 한남동의 큰 건물: 서울드래곤시티, 하이브, LS용산타워, 리움미술관, 블루스퀘어
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, helipad, inset, mass, mix, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, INK = paint("#1F2225", MADE.metal), RUST = paint("#4A372B", MADE.metal), SOOTY = paint("#2D2C2B", MADE.concrete);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; };

// ── 서울드래곤시티: 나란히 선 세 탑과, 꼭대기에서 두 탑을 잇는 하늘다리 ──
export function dragoncity(m) {
  put(m, -2790, 2838, -12.7, 60, 30); level(m, -50, -22); const F = "dragonFin", G = "dragonGlass", low = 25;
  const A = rect(-110, -13.8, -66.6, 9.3), B = rect(-66.6, -13.8, -36.5, 16.4), P = rect(-36.5, -13.8, 34, 19.8), C = rect(34, -13.8, 100.3, 19.8);
  for (const [r, h] of [[A, 127], [B, 139], [C, 147]]) { m.ring(r, -5, 0, "dragonBase", { blank: true }); mass(m, r, 0, low, "dragonBase", { roof: null }); mass(m, r, low, h, F, { roof: "roof", side: (i) => (i % 2 ? { skin: "dragonSide" } : null) }); m.solid(r, h); }
  m.ring(P, -5, 0, "dragonBase", { blank: true }); mass(m, P, 0, low, "dragonBase", { roof: "deckRoof" }); m.solid(P, low);
  // 하늘다리: 유리 상자가 두 탑 사이에 비스듬히 걸린다
  const s0 = [-36.5, 107], s1 = [34, 112], t1 = [34, 128], t0 = [-36.5, 123], b0 = -11, b1 = 13;
  m.wall([-36.5, b0], [34, b0], s0[1], t0[1], G, { lowB: s1[1], highB: t1[1] }); m.wall([34, b1], [-36.5, b1], s1[1], t1[1], G, { lowB: s0[1], highB: t0[1] }); m.plate([[-36.5, b0, t0[1]], [34, b0, t1[1]], [34, b1, t1[1]], [-36.5, b1, t0[1]]], "dragonRoof"); m.plate([[34, b0, s1[1]], [-36.5, b0, s0[1]], [-36.5, b1, s0[1]], [34, b1, s1[1]]], WHITE, { dim: 0.3 });
  if (!near(m)) return;
  for (const [b, e] of [[b0 - 0.4, -1], [b1 + 0.4, 1]]) for (const [p, q] of [[s0, s1], [t0, t1]]) m.rod([p[0], b, p[1]], [q[0], b, q[1]], 0.7, WHITE, { sides: 4 }); for (let i = 0; i < 6; i++) { const a = -36.5 + i * 11.75, k = (h0, h1, t) => h0 + (h1 - h0) * t; for (const b of [b0 - 0.4, b1 + 0.4]) m.rod([a, b, k(s0[1], s1[1], i / 6)], [a + 11.75, b, k(t0[1], t1[1], (i + 1) / 6)], 0.4, WHITE, { sides: 4 }); }
  for (const [r, h] of [[A, 127], [B, 139], [C, 147]]) { m.ring(inset(r, -0.5), h - 5, h + 0.6, "dragonFrame"); m.cap(inset(r, -0.5), h - 5, WHITE, { down: true, dim: 0.3 }); m.ring(inset(r, -0.45), low - 0.6, low + 0.8, WHITE); }
  plant(m, 146, [[68, 3, 40, 18, 4.4, "louver"]]); plant(m, 126, [[-90, -2, 26, 12, 4, "louver"]]); plant(m, 138, [[-52, 2, 18, 16, 4, "louver"]]); helipad(m, 88, 3, 146.3, 6);
  m.sign("SEOUL DRAGON CITY", 67, -14.4, 142.2, -90, 4.6, { ink: "#3A4246", glow: 3, most: 60 }); m.sign("Grand Mercure", -88, -14.4, 122.8, -90, 3, { ink: "#3A4246", glow: 3, most: 30 }); m.sign("NOVOTEL", -51.5, -14.4, 134.8, -90, 3, { ink: "#3A4246", glow: 3, most: 24 }); m.sign("SEOUL DRAGON CITY", 67, 20.4, 142.2, 90, 4.6, { ink: "#3A4246", glow: 3, most: 60 });
  awning(m, [-28, -13.8], [26, -13.8], 7, 6.4, { skin: WHITE, posts: 6, light: 1 }); m.sign("SEOUL DRAGON CITY", 0, -14, 9.4, -90, 1.8, { ink: "#F4F1E6", glow: 2.6, most: 30 }); awning(m, [30, 19.8], [-34, 19.8], 5, 6.4, { skin: WHITE, posts: 6, light: 1 });
  for (const b of [b0 - 0.6, b1 + 0.6]) m.line([-36.5, b, s0[1]], [34, b, s1[1]], "warm", { power: 0.7, size: 0.16 }); m.spot([98, -12, 151], "red", { size: 2.2, blink: 2.4 }); m.spot([-108, -12, 131], "red", { size: 2.2, blink: 2.1 });
}

// ── 하이브: 흰 띠를 두른 진회색 유리 상자 ──
export function hybe(m) {
  put(m, -2617.7, 2043.2, -36.15, 50, 40); level(m, -30, 0); const G = "hybeGlass", R = [[-25.9, -19.1], [25.4, -19.1], [25.6, 19.4], [-25.4, 19.4]], H = 96; m.ring(R, -5, 0, "hybeBase", { blank: true }); mass(m, R, 0, 12, "hybeBase", { roof: null }); mass(m, R, 12, H, G, { roof: "roof" }); m.solid(R, H);
  const K = rect(-26.6, -54, 25, -20.2); m.ring(K, -5, 0, "hybeBase", { blank: true }); mass(m, K, 0, 14, "hybeBase", { roof: "deckRoof" }); m.solid(K, 14); if (!near(m)) return;
  R.forEach((p, i) => { const q = R[(i + 1) % 4], n = i % 2 ? 4 : 5; for (let k = 0; k <= n; k++) { const [a, b] = mix(p, q, k / n); m.box(a, b, 0.7, 0.7, 11.4, H + 1.2, "hybeFrame"); } }); for (const h of [11.4, 40, 68, H]) m.ring(inset(R, -0.36), h, h + 1.2, "hybeFrame"); m.cap(inset(R, -0.36), 11.4, WHITE, { down: true, dim: 0.35 });
  plant(m, H - 1, [[-6, 2, 24, 16, 5, "louver"]]); helipad(m, 14, 2, H, 6.5); m.sign("HYBE", -26.4, 0, H - 9, 180, 5, { ink: "#F6F6F4", glow: 3.2, most: 24 }); m.sign("HYBE", 0, -19.6, H - 9, -90, 5, { ink: "#F6F6F4", glow: 3.2, most: 24 }); m.sign("HYBE", 0, 19.9, H - 9, 90, 5, { ink: "#F6F6F4", glow: 3.2, most: 24 }); awning(m, [-25.4, 12], [-25.9, -12], 4, 5.4, { skin: INK, posts: 3, light: 1 }); m.sign("HYBE INSIGHT", -26, 0, 7.4, 180, 1.2, { ink: "#F6F6F4", glow: 2.4, most: 16 });
}

// ── LS용산타워: 은빛 알루미늄과 푸른 띠창, 모서리를 엇갈려 깎은 탑 ──
export function lsyongsan(m) {
  put(m, -2315.1, 2406.1, 8, 60, 40); level(m, -46, -24); const S = "lsBand", H = 118, R = [[-24.2, 38.8], [-29.6, 33.3], [-30, -2.9], [-43.6, -17.2], [-38.4, -22.2], [35, -22.2], [35.2, -3.5], [49.1, 10.2], [44.1, 15.5], [-1.5, 15.6]];
  m.ring(R, -5, 0, "lsBase", { blank: true }); mass(m, R, 0, 9.4, "lsBase", { roof: null }); // 서쪽과 동쪽의 날개는 낮고, 가운데가 높다
  const mid = [[-30, -22.2], [35, -22.2], [35.1, -9], [35.2, 15.5], [-1.5, 15.6], [-29.8, 15.6]], west = [[-43.6, -17.2], [-38.4, -22.2], [-30, -22.2], [-30, -2.9]], east = [[35.2, -3.5], [49.1, 10.2], [44.1, 15.5], [35.2, 15.5]], north = [[-29.8, 15.6], [-1.5, 15.6], [-24.2, 38.8], [-29.6, 33.3]];
  mass(m, mid, 9.4, H, S, { roof: "roof" }); m.solid(R, 60); m.solid(mid, H);
  for (const [r, h, k] of [[west, 104, 2], [east, 104, 0], [north, 96, 1]]) { m.ring(r, 9.4, h, S, (i) => (i === (k === 2 ? 2 : k === 0 ? 3 : 0) ? null : {})); const far = k === 2 ? [0, 1] : k === 0 ? [1, 2] : [2, 3], up = (i) => (far.includes(i) ? h : h + 11); m.plate(r.map((p, i) => [...p, up(i)]), "lsSlope"); r.forEach((p, i) => { const j = (i + 1) % 4; if (up(i) !== h || up(j) !== h) m.wall(p, r[j], h, up(i), "lsPanel", { lowB: h, highB: up(j) }); }); }
  if (!near(m)) return;
  plant(m, H - 1, [[0, -4, 36, 18, 5.4, "lsPanel"]]); helipad(m, 22, -12, H + 0.2, 6); m.sign("LS YONGSAN TOWER", 2, -22.3, H - 6, -90, 3, { ink: "#EFF3F4", glow: 2.8, most: 44 }); m.sign("LS", -29.4, 4, H - 8, 180, 4.4, { ink: "#C7413A", glow: 3, most: 10 }); awning(m, [-18, -22.2], [16, -22.2], 6, 6.6, { skin: STEEL, posts: 5, light: 1 });
}

// ── 리움미술관: 보타의 붉은 벽돌 원뿔, 누벨의 검은 쇠 상자들, 콜하스의 검은 콘크리트 ──
export function leeum(m) {
  // 보타
  put(m, 422.8, 3575.8, 20.7, 40, 20); level(m, 8, -18); const T = "bottaBrick", H = 17.5, n = m.lod > 1 ? 14 : m.lod ? 24 : 48, C = [9, -4]; m.lathe(...C, [[8, -4], [8, 0.6], [12, H]], T, { n }); m.solid(Array.from({ length: 16 }, (_, i) => { const t = (i / 8) * Math.PI; return [C[0] + Math.cos(t) * 9.5, C[1] + Math.sin(t) * 9.5]; }), H); m.lathe(...C, [[10.4, H], [10.4, H - 2.6]], T, { n }); m.cap(Array.from({ length: n }, (_, i) => [C[0] + Math.cos((i / n) * Math.PI * 2) * 10.4, C[1] + Math.sin((i / n) * Math.PI * 2) * 10.4]), H - 2.6, "lawn"); m.lathe(...C, [[12, H - 0.02], [10.4, H]], T, { n });
  const X = rect(-28.7, -1.6, 1, 9.7); m.ring(X, -6, 13.5, T); m.cap(X, 13, "bottaTop"); m.solid(X, 13.5); if (near(m)) { for (let i = 0; i < 24; i++) { const t = ((i + 0.5) / 24) * Math.PI * 2; m.box(C[0] + Math.cos(t) * 11.2, C[1] + Math.sin(t) * 11.2, 1.6, 1.45, H, H + 1.5, T, { turn: (t * 180) / Math.PI }); } for (let i = 0; i < 7; i++) { const a = -26 + i * 3.6; m.box(a, -1.7, 0.7, 0.16, 3, 12, INK); m.box(a, 4, 1.4, 9, 13, 14.6, T); } m.ring(inset(X, -0.12), 12.6, 13.6, T); }
  // 누벨: 유리벽에서 크고 작은 쇠 상자가 튀어나온다
  put(m, 470.6, 3567.4, -23.08, 30, 36); level(m, 0, -26); const N = [[-25.7, 0.3], [-15.8, -20.1], [16.2, -21], [16.2, 24.6], [-10.1, 23.3], [-8.7, 4.6]], h = 15; m.ring(N, -4, h, "nouvelGlass"); m.cap(N, h, "nouvelRoof"); m.solid(N, h);
  if (near(m)) { const list = [[1, 1.5, 7, 7, 13.4, 3.4], [1, 9.5, 5, 2, 7.6, 2.2], [1, 16, 8, 5.4, 14.2, 4.2], [1, 9.6, 4.6, 9.4, 13, 1.6], [1, 26, 5, 2.4, 9.6, 2.8], [2, 4, 9, 5, 13.4, 3.4], [2, 15, 6, 2, 9, 2.2], [2, 24, 10, 7, 14, 3.8], [2, 37, 6, 3, 10, 2.6], [3, 5, 8, 5, 13, 3], [3, 16, 6, 3, 9, 2], [4, 5, 9, 6, 12.6, 2.4], [0, 3, 8, 5, 13, 3], [0, 13, 7, 2, 9.6, 2.6]]; for (const [i, s, w, lo, hi, d] of list) { const p = N[i], q = N[(i + 1) % 6], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = mix(p, q, s / l), b = mix(p, q, Math.min(1, (s + w) / l)), e = [((q[1] - p[1]) / l) * d, ((p[0] - q[0]) / l) * d], ring = [a, [a[0] + e[0], a[1] + e[1]], [b[0] + e[0], b[1] + e[1]], b], k = (s * 7 + i) % 3 ? "nouvelBox" : RUST; m.prism(ring, lo, hi, k, k, { under: k }); } }
  // 콜하스: 검은 콘크리트와 유리, 낮고 넓은 지붕
  put(m, 407.6, 3534.9, 2.7, 50, 30); level(m, 0, -21); const K = [[-31.2, -12.6], [-27.7, -16.9], [25.8, -16.9], [31.1, 11.5], [20.2, 17.1], [6.6, 19.9], [-5.1, 18.2], [-26.4, 11.9], [-28.8, 8.7]], t = 13; m.ring(K, -4, 0, SOOTY); m.ring(K, 0, 5.4, "koolGlass"); m.ring(K, 5.4, t, "koolBlack"); m.cap(K, t - 0.5, "koolRoof"); m.solid(K, t); if (near(m)) { m.box(4, 1, 20, 4, t - 0.5, t + 0.9, "greenhouse", { roof: "greenhouse" }); m.sign("LEEUM", -14, -17, 9.4, -90, 1.8, { ink: "#EDEDEA", glow: 2.6, most: 12 }); awning(m, [-20, -16.9], [-6, -16.9], 3.4, 4.8, { skin: INK, light: 0.9 }); m.box(8, -16.6, 12, 1.4, 5.4, 11.6, "koolGlass"); }
}

// ── 블루스퀘어: 콘크리트 공연장과 푸른 유리 복도 ──
export function bluesquare(m) {
  put(m, 745, 3838, 84.91, 58, 50); level(m, 0, -44); const S = "bsqWall", A = rect(-29.7, -23, 28.8, 23), H = 19; m.ring(A, -6, 0, S, { blank: true }); mass(m, A, 0, H, S, { roof: "deckRoof" }); m.solid(A, H); const E = rect(-29.7, -32, 28.8, -23); m.ring(E, -6, 0, "bsqBase"); m.ring(E, 0, 15, "bsqBlue"); m.cap(E, 15, "greenhouse"); m.solid(E, 15);
  const B = [[-65.1, -54.2], [-61.4, -57.8], [-59.1, -57.8], [-44.5, -72.5], [-27.6, -72.6], [-27.6, -41.9], [-43.4, -41.8], [-43.4, -5.2], [-52.9, -5.3], [-52.4, -41.8], [-65.1, -41.8]]; m.ring(B, -8, 0, S, { blank: true }); m.ring(B, 0, 13, S, (i) => (i > 1 && i < 5 ? { skin: "bsqBlue" } : {})); m.cap(B, 12.6, "ntsTan"); m.solid(B, 13); if (!near(m)) return;
  m.cap(rect(-12, -8, 8, 10), H - 1.05, "ntsWhite"); plant(m, H - 1, [[18, 2, 10, 30, 3, "louver"], [-20, -14, 14, 8, 3.4, S]]); m.sign("BLUE SQUARE", 0, -32.2, 10.8, -90, 2.6, { ink: "#1E3F6B", glow: 3.2, most: 30 }); for (const a of [-20, 14]) m.wall([a - 4, -32.15], [a + 4, -32.15], 1.4, 9.6, "poster"); m.sign("BLUE SQUARE", -36, -72.8, 8.4, -90, 1.6, { ink: "#1E3F6B", glow: 3, most: 14 }); awning(m, [-12, -32], [12, -32], 4, 5, { skin: STEEL, posts: 4, light: 1 }); m.wash([-29.7, -32.1], [28.8, -32.1], 0, 15, "#4C7FE0", { power: 0.1 });
}
