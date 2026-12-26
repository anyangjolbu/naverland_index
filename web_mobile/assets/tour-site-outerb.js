// 서울 바깥쪽의 큰 건물 2: 가든파이브 툴과 라이프, 씨드큐브 창동, 롯데몰 은평, 원그로브
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, helipad, inset, mass, mix, out, plant, plot, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { court, put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const LEAVES = paint("#4C6038"), WALK = paint("#B5AFA1", MADE.stone), INK = paint("#2A2D30", MADE.metal);
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const face = (p, q) => { const d = out(p, q, 1); return (Math.atan2(d[1], d[0]) * 180) / Math.PI; }, tag = (m, text, p, q, t, h, tall, more) => m.sign(text, ...mix(p, q, t), h, face(p, q), tall, more); // 벽 p-q에 붙인 이름
// 아래 고리에서 위 고리로 좁아지는 덩어리
const taper = (m, r0, h0, r1, h1, skin, roof = skin) => { r0.forEach((p, i) => { const j = (i + 1) % r0.length; m.plate([[...p, h0], [...r0[j], h0], [...r1[j], h1], [...r1[i], h1]], skin); }); if (roof) m.cap(r1, h1, roof); };
// 점들을 부드럽게 잇는 줄(두 점 사이를 k토막으로)
const flow = (pts, k) => pts.slice(1).flatMap((q, i) => { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 2)]; return Array.from({ length: k }, (_, s) => { const t = s / k; return p.map((v, j) => 0.5 * (2 * v + (q[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * q[j] - b[j]) * t * t + (3 * v - a[j] - 3 * q[j] + b[j]) * t ** 3)); }); }).concat([pts[pts.length - 1]]);
// 벽 p-q의 s에서 t까지(0~1) 앞으로 d만큼 내민 판
const strip = (m, p, q, s, t, h, k, skin, d, top = "otGray") => { const o = out(p, q, d), [u, v] = [mix(p, q, s), mix(p, q, t)]; m.prism([u, [u[0] + o[0], u[1] + o[1]], [v[0] + o[0], v[1] + o[1]], v], h, k, skin, top, { under: top }); };

// 반듯한 변과 휘어진 변이 이어진 덩어리. straight의 끝에서 curve를 지나 straight의 처음으로 돌아온다(시계 반대 방향)
function bowed(m, straight, curve, low, high, skin, glass, k = 4) {
  const line = flow([straight[straight.length - 1], ...curve, straight[0]], m.lod > 1 ? 1 : m.lod ? 2 : k); straight.slice(0, -1).forEach((p, i) => m.wall(p, straight[i + 1], low, high, skin)); m.bend(line, low, high, glass); return [...straight, ...line.slice(1, -1)];
}
// 덩어리 위에 두른 흰 테와 그 안의 지붕
function crowned(m, ring, h, tall, wide, floor, skin = "otWhite") {
  const o = inset(ring, -0.55); m.ring(o, h, h + tall, skin); if (!near(m)) { m.cap(o, h + tall, floor); return; } const i = inset(ring, wide); m.cap(o, h, WHITE, { down: true, dim: 0.3 }); m.cap(o, h + tall, skin, { holes: [i] }); m.ring([...i].reverse(), h + tall - 1.6, h + tall, skin); m.cap(i, h + tall - 1.6, floor);
}
const bush = (m, a, b, h, r) => m.lathe(a, b, [[r * 0.5, h], [r, h + r * 0.9], [r * 0.7, h + r * 1.8], [0, h + r * 2.3]], LEAVES, { n: 6, smooth: true });

// ── 가든파이브 툴: 테라코타 띠벽에 굵은 흰 테를 두른, 길고 뾰족한 공구상가 ──
export function gardentool(m) {
  put(m, 11045.5, -3072.2, 120.7); level(m, 40, -16); const at = (...p) => plot(m, p), P = 12.6, H = 47.4, T = "otTerra";
  const foot = at([10977.2, -2943.4], [10967, -2955.7], [10949, -2968], [10933.5, -2986.9], [10970.2, -3049], [10998.2, -3100.4], [11017.9, -3116.8], [11072, -3138.7], [11165.3, -3172.9], [11177.9, -3137.7], [11184, -3127.6], [11101.8, -3092], [11095, -3080.4], [11070.9, -3071.1], [11058.2, -3076.9]);
  m.ring(foot, -7, 0, "deckRoof", { blank: true }); m.ring(foot, 0, 5.4, "otPier"); m.ring(foot, 5.4, P, T); m.cap(foot, P, "deckRoof"); m.solid(foot, P);
  const [a0, a1, a2, a3, a4, a5] = at([11038, -3116], [11097, -3141], [10977, -2944], [10943, -2987], [10940.5, -2994], [10984, -3060]), A = bowed(m, [a0, a1, a2, a3, a4, a5], at([10991, -3065], [11004, -3070], [11014, -3079], [11023, -3092], [11031, -3106]), P, H, T, "otBlue");
  const [b0, b1, b2, b3, b4, b5, b6] = at([11075, -3083], [11110, -3141], [11118, -3148], [11152, -3156], [11162, -3151], [11181, -3128], [11095, -3091]), B = [b0, b1, b2, b3, b4, b5, b6]; m.ring(B, P, H, T, (i) => (i === 0 || i === 3 ? { skin: "otBlue" } : {})); for (const r of [A, B]) { crowned(m, r, H, 4, 2.4, "otMoss"); m.solid(r, H + 4); }
  const core = at([11070.3, -3072.4], [11076, -3083.6], [11097, -3091.4], [11092.4, -3080.4]); mass(m, core, P, 41, "otGray", { roof: "ntsRoof" }); if (!near(m)) return;
  // 두 건물 사이의 다리와 유리 틈, 벽을 끊는 세로 유리와 잿빛 띠
  for (const [t, h] of [[0.2, 18], [0.2, 33], [0.62, 23], [0.62, 38]]) { const p = mix(b0, b1, t), n = out(b0, b1, 1), q = [p[0] + n[0] * 11, p[1] + n[1] * 11], w = [n[1] * 1.8, -n[0] * 1.8]; m.prism([[p[0] - w[0], p[1] - w[1]], [q[0] - w[0], q[1] - w[1]], [q[0] + w[0], q[1] + w[1]], [p[0] + w[0], p[1] + w[1]]].reverse(), h, h + 3.6, "greenhouse", "otWhite", { under: WHITE }); }
  for (const [s, t] of [[0.16, 0.24], [0.45, 0.53], [0.76, 0.84]]) strip(m, a1, a2, s, t, 5.4, H, "otBlue", 0.9); for (const [s, t] of [[0.2, 0.3], [0.66, 0.76]]) { strip(m, a4, a5, s, t, P, H, "otBlue", 0.9); strip(m, b5, b6, s, t, P, H, "otBlue", 0.9); } for (const [p, q] of [[a1, a2], [a4, a5], [a0, a1], [b5, b6]]) for (const h of [17.1, 27.1, 37.1]) strip(m, p, q, 0.004, 0.996, h, h + 1.1, "otGray", 0.3);
  // 지붕: 가로살 천창과 두 줄의 환기창, 유리 지붕
  const R = H + 2.4, sky = rect(49.5, 20.2, 105.5, 40.2); m.prism(sky, R, R + 1.4, "otGray"); for (let i = 0; i < 5; i++) m.box(57 + i * 10.3, 29.5, 7.6, 14, R + 1.4, R + 3.4, "louver"); for (const [x0, x1] of [[54, 91], [-2, 34]]) { m.prism(rect(x0, -5.3, x1, 3.2), R, R + 0.9, "otWhite"); for (let i = 0; i < 9; i++) m.box(x0 + ((i + 0.5) * (x1 - x0)) / 9, -1, 2.4, 6.6, R + 0.9, R + 2, "louver"); }
  { const g = at([11118, -3146], [11131, -3131], [11161, -3143], [11150, -3154]).reverse(); m.prism(g, R, R + 2, "otGray"); taper(m, inset(g, 2.5), R + 2, inset(g, 8), R + 4.6, "greenhouse"); }
  // 북서쪽과 남동쪽의 둥근 차 오름길
  for (const [a, b, r, h] of [[139, 41.4, 10.4, 17], [-142.5, -101, 8.8, 13]]) { m.lathe(a, b, [[r, -4], [r, h], [r - 0.4, h], [r - 0.4, h - 1.1], [r - 5.4, h - 1.1], [r - 5.4, h], [r - 5.8, h], [r - 5.8, -2]], "otRamp", { n: m.lod ? 14 : 32 }); m.solid(circle(a, b, r, 14), h); }
  if (m.lod) return; const ink = { ink: "#F1EEE6", glow: 3, most: 46 }; tag(m, "GARDEN5 TOOL", a1, a2, 0.62, H + 0.75, 2.5, { ...ink, ink: "#5B4A42", out: 0.7 }); tag(m, "가든파이브 툴", a4, a5, 0.5, H + 0.7, 2.6, { ...ink, ink: "#5B4A42", out: 0.7 }); tag(m, "가든파이브 툴", b5, b6, 0.45, H + 0.7, 2.6, { ...ink, ink: "#5B4A42", out: 0.7 }); tag(m, "GARDEN5", a1, a2, 0.3, 7.2, 2.2, { ...ink, out: 0.5 });
  const [p, q] = [foot[14], foot[0]]; awning(m, p, q, 4, 5, { from: 0.3, to: 0.55, skin: WHITE, light: 0.9 }); awning(m, foot[10], foot[11], 4, 5, { from: 0.35, to: 0.65, skin: WHITE, light: 0.9 }); for (const [u, v] of [[foot[4], foot[3]], [foot[7], foot[8]]]) m.pool(...mix(u, v, 0.5), 9, 0.5);
}

// ── 가든파이브 라이프: 둥근 마당을 둘러싼 네 덩어리와 가운데의 유리 지붕, 옥상 정원 ──
export function gardenlife(m) {
  put(m, 11566, -3190, 0); level(m, 0, 0); const H = 45.6, L = "otLife", G = "otCourt", k = 4;
  const lots = [[[[-16.5, 26], [-50, 120], [-114.2, 88.8], [-85.2, 20.6]], [[-64.5, 26.5], [-47.5, 24], [-34.5, 12.5], [-23.5, 15]]], [[[42.5, -9], [63.5, -9], [72.5, -3], [101.3, 6.4], [69.4, 89]], [[52.5, 77], [38.5, 62], [32.5, 42], [31.5, 24], [40.5, 7]]], [[[31.5, -68], [37.7, -87.8], [61, -87.8], [80, -85.6], [105.6, -79], [123, -71.7], [99, -10.6], [70.5, -20]], [[42.5, -25], [30.5, -28], [23.5, -38], [22.5, -50]]], [[[-56.5, 8], [-72.5, 10], [-101, -1.6], [-105.2, -58.4], [-4, -79.6], [-2.5, -44]], [[-24.5, -35], [-35.5, -23], [-41.5, -2]]]];
  const rings = lots.map(([s, c]) => { s.slice(0, -1).forEach((p, i) => m.wall(p, s[i + 1], -6, 0, "otGray", { blank: true })); const r = bowed(m, s, c, 0, H, L, G, k); crowned(m, r, H, 3.6, 1.3, "paving"); m.solid(r, H + 3); return r; });
  // 북쪽과 남쪽을 잇는 휘어진 집, 동쪽과 서쪽 틈을 건너는 다리
  const band = (r0, r1, t0, t1, low, high, skin, roof) => { const n = m.lod ? 5 : 12, o = arc(0, 0, r1, t0, t1, n), i = arc(0, 0, r0, t1, t0, n), ring = [...o, ...i]; m.bend(o, low, high, skin); m.bend(i, low, high, skin); m.cap(ring, high - 0.05, roof); if (low > 1) { m.cap(ring, low, WHITE, { down: true, dim: 0.3 }); m.wall(o[n], i[0], low, high, WHITE); m.wall(i[n], o[0], low, high, WHITE); } else m.solid(ring, high); return ring; };
  band(51, 70.6, 58, 117, 0, H - 1, G, "paving"); band(49, 61, 265, 298, 0, 15, G, "terrace"); band(61, 66, 336, 354, 33, 38, G, "otWhite"); band(58, 64, 156, 172, 15, 20, G, "otWhite"); band(66, 70, 156, 171, 33, 38, G, "otWhite"); if (!near(m)) { m.lathe(0, -1, [[36, 24], [36, 26], [0, 31]], "otSky", { n: 14 }); return; }
  for (const h of [H - 1.2, 21]) m.bend(arc(0, 0, 70.9, 60, 114, m.lod ? 5 : 12), h, h + 1.5, "otWhite");
  // 가운데의 둥근 유리 지붕: 북서쪽 한 귀는 비어 있다
  const C = [0, -1], N = m.lod ? 16 : 36, dome = [[34.6, 25.4], [23.6, 28.3], [12.6, 30.2], [1.6, 31.2]]; m.lathe(...C, dome, "otSky", { from: 165, to: 435, n: N }); m.lathe(...C, [...dome].reverse().map(([r, h]) => [r, h - 0.15]), "otSky", { from: 165, to: 435, n: N, dim: 0.2 }); m.lathe(...C, [[33.8, 23.8], [36.4, 23.8], [36.4, 25.5], [33.8, 25.5], [33.8, 23.8]], "otTruss", { n: m.lod ? 20 : 48 });
  for (let i = 0; i < 13; i++) { const t = ((165 + i * 22.5) * Math.PI) / 180, on = (r, h) => [C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r, h + 0.12]; for (let j = 0; j < 3; j++) m.rod(on(...dome[j]), on(...dome[j + 1]), 0.2, WHITE, { sides: 4 }); if (i % 2 === 0) { const [a, b] = on(35, 0); m.column(a, b, 0.55, 0, 23.9, "otWhite", { n: m.lod ? 6 : 12 }); } } if (!m.lod) for (const [r, h] of [dome[1], dome[2]]) m.lathe(...C, [[r + 0.15, h + 0.05], [r - 0.15, h + 0.2]], WHITE, { from: 165, to: 435, n: N });
  court(m, -36, -36, 36, 36, "paving", { step: 12, lift: 0.07 });
  // 반듯한 벽마다 가게 층과 세로 유리, 허리띠
  for (const r of rings) r.forEach((p, i) => { const q = r[(i + 1) % r.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 13) return; strip(m, p, q, 0.01, 0.99, 0, 5.1, "otPier", 0.3); if (d < 28) return; strip(m, p, q, 0.42, 0.6, 5.6, H, "otCourt", 0.8); strip(m, p, q, 0.02, 0.98, 22.6, 23.7, "otWhite", 0.35, "otWhite"); });
  // 옥상 정원: 잔디와 길, 나무, 헬기장
  const R = H + 2.02; m.cap(inset([[-44, 98], [-100, 78], [-80, 32], [-45, 34], [-30, 58]], 1), R, "lawn"); m.cap(rect(-62, 84, -40, 88), R + 0.05, WALK); m.cap(circle(56, 56, 11, 14, 15), R, "lawn"); m.cap(circle(76, 14, 10, 14, 7), R, "terrace"); m.cap(inset([[36, -40], [68, -26], [92, -18], [108, -60], [98, -74], [45, -80]], 1), R, "otSand"); m.cap([[-96, -10], [-98, -52], [-30, -66], [-36, -40], [-66, -4]], R, "lawn"); helipad(m, 85, -60, R + 0.12, 7, "otSand"); for (let i = 0; i < 7; i++) m.box(-74 + i * 5, -14 - i * 5.4, 15, 2, R, R + 1.1, LEAVES, { turn: 8 });
  plant(m, R, [[-91, 60, 5, 13, 3.4, "otWhite"], [-50, 20, 8, 5, 3, "otWhite"], [86, 34, 5, 9, 3.2, "otWhite"], [52, -4, 7, 5, 3, "louver"], [-14, -62, 9, 6, 3.4, "otWhite"], [101, -34, 6, 8, 3.2, "louver"], [-3, 61, 24, 4, 1.8, "otWhite"]]); if (m.lod) return;
  for (const [p, q, n] of [[[-54, 113], [-104, 90], 8], [[-26, 66], [-46, 108], 6], [[-94, 66], [-82, 36], 4], [[-94, -8], [-98, -50], 5], [[-90, -56], [-20, -70], 8], [[60, 72], [90, 14], 5], [[45, 40], [42, 14], 3], [[112, -44], [116, -66], 3]]) for (let i = 0; i < n; i++) { const [a, b] = mix(p, q, i / (n - 1)); bush(m, a + ((i * 7) % 3) - 1, b + ((i * 5) % 3) - 1, R, 1.1 + ((i * 3) % 4) * 0.2); }
  const [nw, ne, se, sw] = rings, more = { ink: "#5C4C44", glow: 3, most: 44, out: 0.7 }; tag(m, "가든파이브 라이프", nw[1], nw[2], 0.5, H + 0.6, 2.4, more); tag(m, "GARDEN5 LIFE", ne[3], ne[4], 0.5, H + 0.6, 2.4, more); tag(m, "GARDEN5 LIFE", sw[3], sw[4], 0.5, H + 0.6, 2.4, more); tag(m, "가든파이브", se[5], se[6], 0.45, H + 0.6, 2.4, more); m.sign("GARDEN5", 0, 70.9, 9, 90, 2.4, { ink: "#F3F1EA", glow: 3, most: 18 });
  for (const [r, i] of [[nw, 1], [ne, 3], [se, 5], [sw, 3]]) awning(m, r[i], r[i + 1], 3.6, 5.2, { from: 0.4, to: 0.6, skin: WHITE, light: 0.9 }); m.rim(circle(...C, 36.6, 28), 25.6, "white", { power: 0.6, size: 0.07 }); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; m.pool(Math.cos(t) * 24, Math.sin(t) * 24, 11, 0.6); }
}

// ── 씨드큐브 창동: 흰 세로 살과 짙은 유리로 된 높은 탑, 갈색 살을 두른 두 사무동 ──
export function seedcube(m) {
  put(m, 4933.3, 16440.7, 108.22); level(m, -20, -35); const P = 14.4, H = 166.2, B = "otBronze", G = "otSeedGlass", T = rect(-35, -3, -2.5, 29.5), S = rect(-51, -30.9, -9.5, -8.2), N = rect(14, -30.9, 71, -8.2), L = rect(-9.5, -30.2, 14, -13), W = rect(30.8, -8.2, 58, 13.8), base = [[-49.6, -8.2], [1, -8.2], [2.8, 46.7], [-47.8, 48.6]];
  m.ring(base, -7, 0, "otGray", { blank: true }); m.ring(base, 0, P, "jcHall"); m.cap(base, P, "deckRoof"); m.solid(base, P);
  mass(m, T, P, H, "otSeedDark", { roof: "roof", lip: 2, side: (i) => (i === 3 || i === 1 ? { skin: "otSeedFin" } : null) }); m.solid(T, H);
  for (const [r, h, cut] of [[S, 80, [[0, 8, 13, 8.4, 29.4]]], [N, 75.6, [[1, 14, 7, 8.4, 21]]]]) { m.ring(r, -7, 0, "otGray", { blank: true }); m.ring(r, 0, 8.4, "jcHall"); mass(m, r, 8.4, h, B, { corners: cut, inside: G, roof: "asanSolar", lip: 1.6 }); m.solid(r, h); }
  mass(m, L, 8.4, 63, B, { roof: "deckRoof", under: WHITE }); m.ring(W, -7, 0, "otGray", { blank: true }); mass(m, W, 0, 67.2, G, { roof: "roof" }); m.solid(W, 67); if (!near(m)) return;
  // 탑: 남북의 흰 세로 살, 동서의 가는 흰 그물 띠, 꼭대기의 흰 틀
  const [t0, t1, t2, t3] = T; for (const [p, q] of [[t3, t0], [t1, t2]]) { for (let i = 0; i < 9; i++) strip(m, p, q, 0.17 + i * 0.094, 0.17 + i * 0.094 + 0.028, P, H + 1.5, "otWhite", 0.75, "otWhite"); strip(m, p, q, 0.05, 0.12, P, H - 4, "otSeedDark", 0.25, "otWhite"); }
  for (const [p, q] of [[t0, t1], [t2, t3]]) for (const s of [0.25, 0.68]) { strip(m, p, q, s, s + 0.05, P, H, "otLattice", 0.4, "otWhite"); strip(m, p, q, s + 0.07, s + 0.078, P, H, "otWhite", 0.4, "otWhite"); }
  m.ring(inset(T, -0.3), H - 1.4, H + 1.6, "otWhite"); m.ring([...inset(T, 0.4)].reverse(), H - 2, H + 1.6, "otWhite"); for (let i = 0; i < 6; i++) { const a = -33.5 + i * 5.9; for (const b of [-1.6, 28.1]) m.box(a, b, 0.5, 0.5, H - 2, H + 4.6, WHITE); } for (const b of [-1.6, 28.1]) m.box(-18.8, b, 31, 0.6, H + 4.2, H + 5, WHITE); plant(m, H - 2, [[-18.7, 22.5, 27, 7, 6.4, "louver"], [-29, 6, 6, 8, 4, "otGray"]]); helipad(m, -16, 7, H + 2.4, 7, "roof"); m.box(-16, 7, 12, 12, H - 2, H + 1.9, "otGray");
  // 사무동에서 튀어나오고 파인 상자들(네모난 씨앗), 지붕의 틀과 헬기장
  for (const [p, q, s, t, h, k, d] of [[N[0], N[1], 0.1, 0.3, 46.2, 58.8, 1.4], [N[0], N[1], 0.62, 0.86, 29.4, 42, 1.4], [S[0], S[1], 0.5, 0.86, 50.4, 63, 1.4], [N[1], N[2], 0.2, 0.8, 42, 54.6, 1.4], [S[3], S[0], 0.2, 0.7, 42, 54.6, 1.4]]) strip(m, p, q, s, t, h, k, G, d, "otBronzeTrim"); for (const [r, h] of [[S, 80], [N, 75.6], [W, 67.2]]) m.ring(inset(r, -0.12), h - 0.7, h + 0.25, r === W ? "otWhite" : "otBronzeTrim");
  plant(m, 74, [[43, -13, 14, 9, 3.6, "otGray"], [24, -20, 10, 12, 1.4, "louver"]]); helipad(m, 43, -13, 78, 5, "roof"); plant(m, 78.4, [[-30, -13, 34, 7, 3.2, "otGray"]]); plant(m, 66, [[46, 5, 16, 10, 3, "louver"]]);
  if (m.lod) return; const more = { ink: "#F4F3EE", glow: 3.2, most: 26, out: 0.9 }; tag(m, "SEED CUBE", t0, t1, 0.48, H - 7, 3, { ...more, out: 0.3 }); tag(m, "씨드큐브 창동", t2, t3, 0.48, H - 7, 3, { ...more, out: 0.3 }); tag(m, "씨드큐브 창동", N[0], N[1], 0.5, 68, 2.6, { ...more, out: 0.3 }); tag(m, "SEED CUBE CHANGDONG", base[2], base[3], 0.5, 10.4, 1.8, { ...more, out: 0.2 });
  awning(m, S[0], S[1], 4, 5.6, { from: 0.4, to: 0.8, skin: INK, light: 0.9 }); awning(m, N[0], N[1], 4, 5.6, { from: 0.2, to: 0.6, skin: INK, light: 0.9 }); awning(m, base[2], base[3], 6, 6, { from: 0.25, to: 0.75, skin: WHITE, posts: 5, light: 1 });
  m.line([T[0][0], T[0][1] - 0.5, P], [T[0][0], T[0][1] - 0.5, H], "white", { power: 0.5, size: 0.12 }); for (const [a, b] of [[-34, -2], [-3.5, 28.5]]) m.spot([a, b, H + 6], "red", { size: 2, blink: 2.4 });
}

// ── 롯데몰 은평: 밝은 판과 유리를 섞은 긴 상자. 북쪽 옥상에 잔디 운동장이 있다 ──
export function lotteunpyeong(m) {
  put(m, -6722.7, 14559.2, 93.5); level(m, -20, -42); const H = 44, S = [[45, 37.9], [-128.3, 39.6], [-129.4, -18], [40.8, -18], [40.8, -31.9], [53.1, -49.2], [122.1, -47.9], [121.8, 11.8]], C = [[115, 23], [106.2, 31.5], [97, 38.5], [87, 42.5], [74, 43.2], [59, 40.6]], E = rect(-129.6, -33.6, 40.7, -18.1);
  S.slice(0, -1).forEach((p, i) => m.wall(p, S[i + 1], -14, 0, "otGray", { blank: true })); m.bend(flow([S[7], ...C, S[0]], 2), -14, 0, "otGray", { blank: true }); const R = bowed(m, S, C, 0, H, "otMall", "otMall", 3); crowned(m, R, H, 3.4, 1.5, "ntsRoof"); m.solid(R, H + 2);
  m.ring(E, -14, 0, "otGray", { blank: true }); mass(m, E, 0, 34.6, "otMall", { roof: "deckRoof", side: (i) => (i === 2 ? { skin: "otGray", blank: true } : null) }); m.solid(E, 34.6); if (!near(m)) return;
  // 동쪽 큰길 쪽: 가게 층의 유리, 층을 엇갈려 내민 흰 상자와 유리 상자
  const [e0, e1] = E, [n0, n1, n2, n3] = [S[4], S[5], S[6], S[7]]; for (const [p, q, s, t] of [[e0, e1, 0.01, 0.99], [n0, n1, 0.05, 0.95], [n1, n2, 0.02, 0.98], [E[3], e0, 0.05, 0.95], [S[1], S[2], 0.02, 0.98], [n2, n3, 0.02, 0.98]]) strip(m, p, q, s, t, 0, 6.2, "otPier", 0.35, "otWhite");
  for (const [p, q, s, t, h, k, skin, d] of [[e0, e1, 0.03, 0.2, 8, 31, "otCourt", 1.6], [e0, e1, 0.24, 0.45, 12, 26, "otWhite", 1.1], [e0, e1, 0.5, 0.6, 7, 34.4, "otCourt", 1.6], [e0, e1, 0.65, 0.95, 16, 30, "otWhite", 1.1], [n1, n2, 0.06, 0.34, 8, 40, "otCourt", 1.4], [n1, n2, 0.42, 0.92, 21, 38, "otWhite", 1.1], [S[1], S[2], 0.14, 0.86, 8, 41, "otCourt", 1.6], [S[0], S[1], 0.08, 0.3, 14, 34, "otWhite", 1], [S[0], S[1], 0.4, 0.52, 7, 43, "otCourt", 1.4], [S[0], S[1], 0.62, 0.92, 18, 36, "otWhite", 1]]) strip(m, p, q, s, t, h, k, skin, d, "otWhite");
  for (const h of [13, 27]) m.bend(flow([S[7], ...C, S[0]].map(([a, b]) => [a + (a > 80 ? 0.4 : 0), b + 0.4]), m.lod ? 1 : 2), h, h + 1.1, "otWhite");
  // 옥상: 잔디 운동장과 놀이터, 냉각탑, 가로살 지붕
  const Z = H + 1.8, line = paint("#D9DDD2"), F = [64, -42, 105, 0]; m.cap(rect(...F), Z + 0.05, "turf"); for (const [a0, b0, a1, b1] of [[F[0], F[1], F[2], F[1] + 0.2], [F[0], F[3] - 0.2, F[2], F[3]], [F[0], -21.1, F[2], -20.9], [F[0], F[1], F[0] + 0.2, F[3]], [F[2] - 0.2, F[1], F[2], F[3]]]) m.cap(rect(a0, b0, a1, b1), Z + 0.09, line); for (let i = 0; i < 4; i++) for (const b of [F[1] - 0.6, F[3] + 0.6]) m.rod([F[0] + i * 13.6, b, Z], [F[0] + i * 13.6, b, Z + 5], 0.09, STEEL, { sides: 4 }); m.cap(circle(84, 20, 17, 16, 11), Z + 0.05, "terrace"); for (const [a, b, w, d, h] of [[78, 16, 5, 4, 2.6], [90, 22, 4, 6, 3.4], [66, 28, 8, 3, 2.4]]) m.box(a, b, w, d, Z, Z + h, "otWhite");
  m.box(25, 1.5, 38, 42, Z, Z + 0.7, "otGray"); for (let i = 0; i < 3; i++) for (let j = 0; j < (m.lod ? 1 : 4); j++) m.box(12 + i * 12, -13 + j * 9.5, 8.6, 7, Z + 0.7, Z + 3.6, "louver"); for (let i = 0; i < 6; i++) m.box(-8 - i * 18, -4, 9, 14, Z, Z + 1.1, "louver"); plant(m, Z, [[-26, 22, 32, 9, 4.6, "otWhite"], [-84, 20, 22, 8, 3, "otGray"], [48, 30, 6, 10, 4, "otWhite"]]); plant(m, 33.6, [[24, -26, 14, 9, 3.4, "louver"], [-40, -26, 12, 8, 2.6, "otGray"]]);
  if (m.lod) return; const red = { ink: "#C9493F", glow: 3.2, most: 40, out: 0.8 }; tag(m, "LOTTE MALL", S[1], S[2], 0.5, H - 0.1, 3, red); tag(m, "LOTTE MALL", e0, e1, 0.8, 20, 4, { ...red, out: 1.3 }); tag(m, "롯데몰 은평", n1, n2, 0.67, 27, 4.2, { ...red, out: 1.3 }); tag(m, "LOTTE MALL", S[0], S[1], 0.77, 25, 4, { ...red, out: 1.2 }); tag(m, "롯데몰", E[3], e0, 0.5, 26, 2.8, { ...red, most: 12, out: 0.3 });
  for (const [p, q, s, t, d] of [[S[1], S[2], 0.2, 0.8, 7], [e0, e1, 0.48, 0.62, 4], [e0, e1, 0.04, 0.18, 4], [n1, n2, 0.08, 0.3, 4]]) awning(m, p, q, d, 6.4, { from: s, to: t, skin: WHITE, posts: d > 5 ? 5 : 0, light: 0.9 });
}

// ── 원그로브: 가로 줄무늬를 두른 네 덩어리가 가운데 뜰을 네모나게 둘러싼 업무시설 ──
export function onegrove(m) {
  put(m, -14887.5, 6092.2, -6.77); const H = 48.4, lots = [[[-112, 6], [-67, 6], [-67, 30], [-20, 30], [-20, 74.8], [-112, 74.8]], [[12, 30], [66, 30], [66, 4], [111.5, 4], [111.5, 74.8], [12, 74.8]], [[14, -74.2], [110.5, -74.2], [110.5, -6], [66, -6], [66, -30], [14, -30]], [[-112, -74.2], [-17, -74.2], [-17, -30], [-67, -30], [-67, -3], [-112, -3]]];
  const outer = ([a, b], [c, d]) => Math.abs(a + c) / 2 > 105 || Math.abs(b + d) / 2 > 70;
  for (const r of lots) { m.ring(r, -4, 0, "otGray", { blank: true }); m.ring(r, 0, 5.2, "jcHall"); m.ring(r, 5.2, H, "otGrove", (i, p, q) => (outer(p, q) ? (p[1] < -70 && q[1] < -70 ? { skin: "otGroveSouth" } : {}) : { skin: "otCourt" })); crowned(m, r, H, 1.9, 0.7, "roof"); m.solid(r, H); }
  // 위쪽 층을 바깥 줄에서 잇는 다리
  for (const [a0, b0, a1, b1] of [[-20.6, 69, 12.6, 74.4], [-17.6, -73.8, 14.6, -68.4], [-111.6, -3.6, -106, 6.6], [105, -6.6, 110.1, 4.6]]) { const r = rect(a0, b0, a1, b1); m.prism(r, 36.4, H + 1.4, "otGrove", "otWhite", { under: WHITE }); if (near(m)) m.prism(r, 5.2, 6.3, "otWhite", "otWhite", { under: WHITE }); }
  // 가운데 뜰의 낮은 가게 두 채
  const inns = [rect(17, 3, 63, 25), rect(-56, 6, -18, 26)]; for (const r of inns) { m.ring(r, -2, 0, "otGray", { blank: true }); m.ring(r, 0, 5.2, "hallGlass"); m.prism(inset(r, -1.2), 5.2, 6, "otWhite", "lawn", { under: WHITE }); m.solid(r, 6); } if (!near(m)) return;
  court(m, -64, -28, 64, 29, "paving", { step: 32, lift: 0.07 }); for (const r of lots) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (!outer(p, q)) return; for (const [s, t] of [[0.3, 0.37], [0.63, 0.7]]) strip(m, p, q, s, t, 5.2, H, "otBlue", 0.5, "otWhite"); strip(m, p, q, 0.004, 0.996, 4.9, 6, "otWhite", 0.45, "otWhite"); });
  // 옥상을 가득 채운 기계와 헬기장
  const Z = H + 0.3, pads = [[-88, 34], [-88, -28], [92, -34]]; for (const [a, b, w, d, h, skin] of [[-90, 58, 30, 14, 4.4, "otGray"], [-48, 62, 38, 12, 3.6, "otWhite"], [-46, 42, 32, 10, 3, "louver"], [-76, 24, 9, 26, 3.4, "louver"], [30, 60, 24, 16, 3.8, "otWhite"], [64, 42, 40, 9, 3, "louver"], [92, 56, 22, 20, 4.4, "otGray"], [76, 22, 10, 24, 3.4, "louver"], [98, 20, 12, 14, 3.6, "otWhite"], [40, -40, 44, 9, 3, "louver"], [44, -60, 44, 14, 3.8, "otWhite"], [94, -58, 20, 18, 4.4, "otGray"], [76, -20, 9, 20, 3.2, "louver"], [-46, -40, 44, 9, 3, "louver"], [-42, -60, 36, 14, 3.8, "otWhite"], [-88, -56, 24, 20, 4.4, "otGray"]]) plant(m, Z, [[a, b, w, d, h, skin]]); for (const [a, b] of pads) { m.box(a, b, 14, 14, Z, Z + 4.4, "otGray"); helipad(m, a, b, Z + 4.9, 5.6, "roof"); }
  if (m.lod) return; const mark = (a, b, h, dir) => { for (let i = 0; i < 5; i++) for (const s of i === 2 ? [0] : [-1, 1]) m.box(a + (dir % 180 ? s * 3.9 : 0), b + (dir % 180 ? 0 : s * 3.9), dir % 180 ? (s ? 3.4 : 11) : 0.2, dir % 180 ? 0.2 : s ? 3.4 : 11, h + i * 0.85, h + i * 0.85 + 0.45, INK); }, ink = { ink: "#39444A", glow: 3, most: 30 }; // 가로줄로 된 무늬와 이름
  mark(-40, -74.9, 41.4, -90); m.sign("ONE GROVE", -40, -74.4, 37.4, -90, 2.2, { ...ink, out: 0.5 }); mark(112.2, 40, 41.4, 0); m.sign("ONE GROVE", 111.5, 40, 37.4, 0, 2.2, { ...ink, out: 0.6 }); m.sign("원그로브", -1.5, -74, 41, -90, 2.8, { ...ink, ink: "#F3F3EF", out: 0.3 }); m.sign("ONE GROVE", -4, 74.6, 41, 90, 2.4, { ...ink, ink: "#F3F3EF", out: 0.3 }); mark(-112.7, -40, 41.4, 180); m.sign("ONE GROVE", -112, -40, 37.4, 180, 2.2, { ...ink, out: 0.6 });
  for (const [r, i] of [[lots[2], 0], [lots[3], 0], [lots[0], 4], [lots[1], 3]]) awning(m, r[i], r[i + 1], 3.6, 4.2, { from: 0.4, to: 0.6, skin: WHITE, light: 0.9 }); for (const [a, b, r] of [[-60, -8, 1.9], [-30, -16, 2.2], [0, 6, 2], [6, -20, 1.8], [30, -14, 2.1], [52, -18, 1.8], [-8, 22, 1.9], [-40, 0, 1.8]]) { m.tree(a, b, r * 4.2, 4, 0.5); m.box(a, b, 3.4, 3.4, 0.05, 0.5, WALK); } for (const [a, b] of [[-1, -50], [-1, 0], [-88, 1], [40, -14]]) m.pool(a, b, 11, 0.6);
}
