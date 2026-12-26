// 서울 동북쪽(동대문구, 성북구, 광진구, 중랑구, 성동구)의 큰 건물: 청량리역과 롯데백화점, 큰 병원들, 대학의 옛 건물
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside17";
import { awning, helipad, inset, long, mass as body, mix, out, plant, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside17";
import { put } from "./tour-site-hanok.js?v=20261226inside17";
import { gable, pediment, pillar, stairs } from "./tour-site-stone.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const near = (m) => m.lod < 2, INK = paint("#3B3E3F"), TEALGLASS = paint("#6E9C97", MADE.glass), LEAF = paint("#59683F");
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
// 비탈에서 건물이 뜨지 않게, 땅에 선 벽의 밑을 가장 낮은 땅 아래까지 내린다
const root = (m, ring, skin) => { let deep = 0; ring.forEach((p, i) => { for (let k = 0; k < 5; k++) deep = Math.max(deep, -m.foot(...mix(p, ring[(i + 1) % ring.length], k / 5))); }); if (deep > 0.05) m.ring(ring, -deep - 0.8, 0, skin, { blank: true }); };
const mass = (m, ring, low, high, skin, more) => { if (low === 0) root(m, ring, skin); return body(m, ring, low, high, skin, more); };

// ── 롯데백화점 청량리점과 청량리역: 광장에서 넓은 계단을 오르면 청록 유리 상자의 역이 서고, 왼쪽에 은빛 백화점이 길게 솟는다 ──
export function cheongnyangni(m) {
  put(m, 4767.5, 8216.4, 58.48, 60, 60); level(m, -48, 96); const D = 10.6, H = 47.5, S = "dbLtSilver", G = "dbLtGlass", V = "dbLtLouver", T = "dbStGlass", N = "dbLtStone";
  // 선로 위의 기단. 남서쪽은 풀밭을 얹은 인공 땅이고 그 밑으로 선로가 지난다
  const base = [[-101, -70], [101, -70], [101, 54], [-61, 54], [-103, 20]]; m.ring(base, -6, D, "dbLtBase", (i) => (i === 4 ? { skin: "dbStTrack" } : {})); m.cap(base, D, "paving"); m.solid(base, D);
  // 백화점의 몸체: 광장 쪽 앞면은 두 은빛 탑 사이에 긴 유리벽, 그 위에 하늘이 트인 정원과 굵은 보
  const L = rect(-20, -56, 100, 54), F = 54, a0 = 2, a1 = 84, t0 = 34, t1 = 41.8; m.ring(L, D, H, S, (i) => (i === 2 ? null : i === 3 ? { skin: "dbLtSide" } : {})); m.solid(L, H);
  m.wall([-2, F], [-20, F], 0, H, S); m.wall([100, F], [88, F], 0, H, S); for (const a of [a0, a1 + 4]) m.wall([a, F], [a - 4, F], 0, H, V); m.wall([a1, F], [a0, F], 0, t0, G); const back = near(m) ? 42 : F; m.wall([a1, back], [a0, back], t0, H - 0.6, G);
  m.cap([[-20, -56], [100, -56], [100, F], [a1, F], [a1, back], [a0, back], [a0, F], [-20, F]], H - 0.8, "dbLtDeck"); m.box((a0 + a1) / 2, F - 0.5, a1 - a0, 1.4, t1, H, S, { under: WHITE });
  m.box(-10.5, 46.5, 19, 15, H - 0.8, H + 6, V, { roof: "roof" }); m.box(92.5, 48, 13, 12, H - 0.8, H + 5, V, { roof: "roof" }); m.box(37, -9, 86, 18, H - 0.8, H + 5.4, V, { roof: "hallRoof" });
  // 선로 쪽의 유리 지붕을 덮은 긴 통로와 북동쪽의 주차 건물
  const E = rect(-14, -70, 94, -56); m.ring(E, D, 17, S); m.plate([[-14, -70, 17], [94, -70, 17], [94, -56, 22.5], [-14, -56, 22.5]], "dbLtSky"); for (const a of [-17, 97]) m.box(a, -63, 6, 14, D, 25, S, { roof: WHITE });
  const K = [[108, -81], [172, -81], ...arc(138, 16, 34, 0, 90, near(m) ? 9 : 4), [108, 50]]; m.ring(K, -5, 0, N, { blank: true }); m.ring(K, 0, 23, "dbLtPark"); m.cap(K, 21.8, "deckRoof"); m.solid(K, 22); m.ring([...K].reverse(), 21.8, 23, STEEL); m.ring(rect(100, -50, 108.5, 34), 0, 20, "dbLtPark", (i) => (i % 2 ? null : {})); m.cap(rect(100, -50, 108.5, 34), 19, "roof");
  // 광장을 따라 둥글게 휜 갈색 화강석 기단
  const P = [[-35.2, 87], [-35.2, F], [100, F], [89, 55], [79.3, 61.3], [61.7, 63.7], [49.7, 70.5], [39.4, 80.4], [29.5, 85.1], [15.7, 87]]; m.ring(P, -4, 0, N, { blank: true }); m.ring(P, 0, 8.6, "dbLtBrown", (i) => (i === 1 ? null : i === 0 ? { skin: N } : {})); m.cap(P, 8.6, "paving"); m.solid(P, 8.6);
  // 역사: 계단 위에 뜬 청록 유리 상자
  const C = rect(-55, -70, -29, 56); m.ring(C, D + 3, 28, T); m.cap(C, 28, "roof"); m.solid(rect(-55, -70, -29, 48), 28); const R = rect(-82, 32, -61, 60); m.ring(R, -5, D, N); m.ring(R, D, 25.5, T); m.cap(R, 25.5, "roof"); m.solid(R, 25);
  if (!near(m)) { m.box(-42, 40, 32, 36, 28, 32.4, V); return; }
  m.ring(rect(a0, back, a1, F), t0, H, S, (i) => (i % 2 ? {} : null)); m.cap(rect(a0, back, a1, F), t0, "paving"); for (let i = 1; i < 9; i++) { const a = a0 + ((a1 - a0) * i) / 9; m.box(a, F - 0.7, 0.9, 0.9, t0, t1, WHITE); m.box(a, 47.6, 0.9, 11.4, t1 - 1.2, t1, WHITE, { under: WHITE }); if (i % 2) m.tree(a + 4, 51.4, 4.2, 3, t0); }
  m.wall([a0 - 1, F + 0.1], [a1 + 1, F + 0.1], t0, t0 + 1.1, TEALGLASS); m.lathe(40, 26, [[11, H - 0.8], [11, H + 4], [10.4, H + 4], [10.4, H + 3.2], [0, H + 3.4]], S, { n: m.lod ? 14 : 26 }); m.box(14, 30, 19, 17, H - 0.8, H + 3.6, S, { roof: "roofGreen" }); plant(m, H - 0.8, [[88, -50, 16, 12, 5.4, S], [30, -40, 7, 5, 3], [56, -44, 6, 6, 2.8]]); for (const [a, b] of [[12, -34], [44, -30], [68, -38], [80, -30], [62, 24], [4, -46]]) m.tree(a, b, 4.4, 3, H - 0.8);
  m.sign("LOTTE", -11, F, H - 5.6, 90, 2.9, { ink: "#C8313B", glow: 2.8, most: 15 }); ["롯데백화점", "롯데마트", "롯데시네마"].forEach((t, i) => m.sign(t, -11, F, H - 8.8 - i * 2.4, 90, 1.7, { ink: "#5F7898", glow: 2, most: 13 })); m.wall([-5, F + 0.12], [-17, F + 0.12], 17.5, 32, "poster"); m.sign("Hanwha", 94, F, H - 5, 90, 1.9, { ink: "#2B3A52", glow: 2, most: 11 });
  for (const [a, b] of [[-26, 78], [-12, 80], [8, 78], [24, 72], [46, 64]]) m.tree(a, b, 3.6, 3, 8.6);
  // 계단과 에스컬레이터, 양옆의 돌담
  const x0 = -52.9, x1 = -43.4, x2 = -35.2; stairs(m, x0, x1, 62, 87, D, { cheek: 0 }); const land = rect(-61, 53, x2, 62); m.ring(land, -4, D, N); m.cap(land, D + 0.01, "paving"); m.deck(land, D + 0.03); m.solid(rect(-61, 62, x0, 87), D); m.ring(rect(-61, 62, x0, 87), -4, D + 1, N); m.cap(rect(-61, 62, x0, 87), D + 1, "roofGreen");
  m.plate([[x2, 87, 0.3], [x1, 87, 0.3], [x1, 62, D + 0.3], [x2, 62, D + 0.3]], INK); m.solid(rect(x1, 62, x2, 87), 5); for (const a of [x1 + 0.3, (x1 + x2) / 2, x2 - 0.3]) { m.wall([a + 0.3, 88], [a + 0.3, 62], -1, 1.4, STEEL, { highB: D + 1.4 }); m.wall([a - 0.3, 62], [a - 0.3, 88], -1, D + 1.4, STEEL, { highB: 1.4 }); m.plate([[a + 0.3, 88, 1.4], [a - 0.3, 88, 1.4], [a - 0.3, 62, D + 1.4], [a + 0.3, 62, D + 1.4]], INK); }
  for (const [b, h] of [[85, 6.4], [76, 9.6], [67, 12.8]]) { const c = (x1 + x2) / 2; m.box(c, b, 11, 8.6, h, h + 0.25, TEALGLASS, { under: TEALGLASS }); if (m.lod) continue; for (const d of [-3.3, -1.1, 1.1, 3.3]) m.rod([c - 5.3, b + d, h - 0.25], [c + 5.3, b + d, h - 0.25], 0.2, STEEL, { sides: 5 }); m.rod([c, b, h - 6], [c, b, h - 2.8], 0.28, STEEL); for (const [p, q] of [[-3.6, -2.4], [3.6, -2.4], [-3.6, 2.4], [3.6, 2.4]]) m.rod([c, b, h - 2.9], [c + p, b + q, h - 0.4], 0.16, STEEL, { sides: 5 }); }
  if (!m.lod) { for (const a of [x0 + 3.1, x0 + 6.4]) m.rod([a, 87, 1], [a, 62, D + 1], 0.05, STEEL, { sides: 4 }); m.pool(-48, 91, 9, 0.9); m.pool(-39, 91, 8, 0.8); m.pool(-15, 91, 9, 0.8); m.pool(12, 90, 9, 0.8); }
  m.cap(C, D + 3, WHITE, { down: true, dim: 0.3 }); m.wall([-29, 49], [-55, 49], D, D + 3, "door"); m.wall([-55, 49], [-55, -70], D, D + 3, "dbLtBase"); m.wall([-29, -70], [-29, 49], D, D + 3, "dbLtBase"); if (!m.lod) m.pool(-42, 54, 9, 0.9);
  // 유리 상자 위에 얹은 철골 차양: 바깥으로 벌어지는 그물과 갈지자 부재
  const lo = 28.2, hi = 32.6, frame = (p, q, r, s, n) => { const at = (i, k) => { const t = i / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, u = r[0] + (s[0] - r[0]) * t, v = r[1] + (s[1] - r[1]) * t; return [x + (u - x) * k, y + (v - y) * k, lo + (hi - lo) * k]; }; for (const k of m.lod ? [0, 1] : [0, 0.33, 0.67, 1]) m.rod(at(0, k), at(n, k), k % 1 ? 0.06 : 0.17, INK, { sides: 4 }); for (let i = 0; i < n; i++) { m.rod(at(i, i % 2), at(i + 1, (i + 1) % 2), 0.17, INK, { sides: 4 }); if (!m.lod) m.rod(at(i + 0.5, 0), at(i + 0.5, 1), 0.06, INK, { sides: 4 }); } };
  frame([-29, 56], [-55, 56], [-25.5, 60], [-59, 60], 10); frame([-55, 56], [-55, -68], [-60, 60], [-60, -70], m.lod ? 16 : 32); frame([-29, 38], [-29, 56], [-25.5, 38], [-25.5, 60], 6); m.cap([[-60, -70], [-46, -70], [-46, 47], [-25.5, 47], [-25.5, 60], [-60, 60]], hi + 0.1, "dbStMesh"); m.cap([[-60, -70], [-46, -70], [-46, 47], [-25.5, 47], [-25.5, 60], [-60, 60]], hi, "dbStMesh", { down: true, dim: 0.15 });
  m.box(-37, 20, 15, 30, 27.5, 31.5, "dbLtStone", { roof: "deckRoof" }); m.box(-37, -48, 15, 24, 27.5, 31.5, "dbLtStone", { roof: "deckRoof" }); m.box(-24.5, 40, 9, 7, 17, 21, T, { roof: V, under: V });
  m.sign("청량리역", -41.5, 56, 24, 90, 2.3, { ink: "#27427F", glow: 2.6, most: 12 }); m.sign("Cheongnyangni Station 淸凉里驛", -41.5, 56, 22.2, 90, 1.05, { ink: "#27427F", glow: 2.2, most: 16 });
  // 기단 위의 풀밭과 광장의 돌기둥, 돌공
  m.cap([[-98, -66], [-63, -66], [-63, 26], [-84, 24], [-98, 8]], D + 0.06, "lawn"); m.ring(inset(base, 0.2), D, D + 1, "dbLtBase", (i) => (i === 2 || i === 3 ? null : { blank: true })); if (!m.lod) { for (const a of [-18, -26]) m.column(a, 94, 0.9, -1, 6.4, INK); m.lathe(-10, 95, [[0.6, -0.4], [1.5, 0.4], [1.8, 1.4], [1.5, 2.4], [0.8, 3], [0, 3.2]], paint("#8B8782", MADE.stone), { n: 16, smooth: true }); }
  m.wash([a1, F], [a0, F], 9, t0, "white", { power: 0.2 }); m.wash([-29, 56], [-55, 56], D + 3, 28, "white", { power: 0.22 });
}

// 휘어진 살: 왼쪽 줄 L과 오른쪽 줄 R 사이의 띠를 N쪽으로 deep만큼 내민다. 줄은 [[a, b, 높이], ...], N은 점마다의 방향
function rib(m, L, R, N, deep, skin) {
  const lift = (P) => P.map((p, j) => p.map((v, k) => v + N[j][k] * deep)), sub = (p, q) => q.map((v, i) => v - p[i]), up = [lift(L), lift(R)], k = L.length >> 1;
  const face = (X, Y, n) => { const u = sub(X[k - 1], X[k]), w = sub(X[k], Y[k]); (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] > 0 ? sheet(m, [X, Y], skin) : sheet(m, [Y, X], skin); };
  face(...up, N[k]); if (!m.lod) { face(L, up[0], sub(R[k], L[k])); face(R, up[1], sub(L[k], R[k])); }
}

// ── 고려대학교 안암병원: 길가의 낮은 건물을 두른 은빛 가로줄이 끝에서 휘어 올라 그대로 병동의 세로줄이 된다(메디컴플렉스 신관) ──
export function anam(m) {
  put(m, 2852.6, 8983.4, 50.35, 60, 60); level(m, 40, -113); const G = "dbAnGlass", V = "dbAnSide", S = "dbAnSilver", F = -105, B = -14, top = 53, lod = m.lod;
  // 본관(1991): 뒤쪽 비탈 위의 병동 두 채와 그 사이를 잇는 등뼈, 앞의 낮은 진료동
  const u = 10, W = "dbAnOld", O = "dbAnOldWall"; for (const [r, h] of [[rect(7.7, 46, 83.3, 62), 45], [rect(38, 16.6, 83.5, 32.8), 45], [[[-16, -14], [27, -14], [27, 22.6], [38, 22.6], [38, 32.8], [27, 46], [-16, 46]], 34], [rect(-40, -58, 38, -44), 27], [rect(-38, -44, 38, -14), 16], [rect(-70, -14, -16, 42), 15]]) { m.ring(r, -8, u, O); mass(m, r, u, u + h, W, { roof: h < 16 ? "dbAnGarden" : "roof", side: (i) => (h > 40 && i % 2 ? { skin: O } : null) }); m.solid(r, u + h); }
  // 신관의 낮은 몸: 길을 따라 꺾인 앞면, 지붕은 정원
  const P = [[-38, -67], [0, F], [57, F], [57, B], [38, B], [38, -46], [-38, -46]], low = 5.5, R = 22; m.ring([[-36, -64], [1.4, F + 3], [73, F + 3], [73, B], [38, B], [38, -46], [-36, -46]], -9, low, "dbAnLouver", (i) => (i < 3 ? {} : null)); m.cap([...P.slice(0, 2), [74, F], [74, B], ...P.slice(4)], low, WHITE, { down: true, dim: 0.35 }); m.cap(P, R, "paving"); m.solid(P, R); m.wall([-38, -46], [-38, -67], -9, R, S);
  m.wall(P[0], P[1], low, R, G); m.wall(P[1], [44, F], low, R, G);
  // 병동의 몸
  m.solid(rect(57, F, 87, B), 57); m.cap(rect(57, F, 87, B), top, "roof"); m.wall([87, B], [57, B], -4, top + 3, S); m.wall([57, F], [87, F], 30, top, V);
  // 가로줄이 세로줄로 휘는 자리: t는 0이 아래(오른쪽) 줄, 1이 위(왼쪽) 줄
  const n = lod > 1 ? 3 : lod ? 5 : 8, bend = (t, end) => { const h = low + (R - low) * t, a = 87 - 30 * t, r = 13 - 7 * t, arc = Array.from({ length: n }, (_, i) => { const q = ((i / (n - 1)) * Math.PI) / 2; return [a - r + r * Math.sin(q), F, h + r - r * Math.cos(q), -Math.sin(q), Math.cos(q)]; }); return [[44, F, h, 0, 1], ...arc, [a, F, end, -1, 0]]; };
  const rows = Array.from({ length: lod > 1 ? 3 : 7 }, (_, i, l) => bend(i / (lod > 1 ? 2 : 6), 30).map((p) => p.slice(0, 3))); sheet(m, rows, "dbAnBend");
  const line = (t, wide, deep, end, skin = S) => { const p = [[-38, -67, low + (R - low) * t, 0, 1], [0, F, low + (R - low) * t, 0, 1], ...bend(t, end)], k = Math.SQRT1_2, N = p.map((_, i) => (i ? [0, -1, 0] : [-k, -k, 0])), at = (s) => p.map(([a, b, h, x, z]) => [a + (x * wide * s) / 2, b, h + (z * wide * s) / 2]); N[1] = [-0.41, -1, 0]; rib(m, at(1), at(-1), N, deep, skin); };
  line(0, 1.7, 1.5, top + 3.6); line(1, 1.7, 1.5, top + 3.6);
  // 북동쪽 옆면은 밑이 안으로 말려 들고, 정원 쪽 옆면은 밑이 바깥으로 퍼진다
  const curl = (c, h, r, from, to, s, e) => [...Array.from({ length: n }, (_, i) => { const q = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180; return [c + r * Math.cos(q), h + r * Math.sin(q), s * Math.cos(q), s * Math.sin(q)]; }), [e, top, s * Math.cos((to * Math.PI) / 180), 0]], east = curl(74, low + 13, 13, -90, 0, 1, 87), west = curl(49, 30, 8, -90, 0, -1, 57);
  sheet(m, east.map(([a, h]) => [[a, F, h], [a, B, h]]), V, { windows: true }); sheet(m, west.map(([a, h]) => [[a, B, h], [a, F, h]]), V, { windows: true });
  if (lod > 1) { m.ring(rect(57, F, 87, B), top, top + 3.6, S); return; }
  for (const t of lod ? [0.25, 0.5, 0.75] : [0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88]) line(t, 0.42, 0.55, top + 0.6);
  for (const [path, s] of [[east, 1], [west, -1]]) { const k = lod ? 10 : 20; for (let i = 0; i <= k; i++) { const b = F + 0.5 + ((B - F - 1) * i) / k, w = i === 0 || i % 2 === 0 ? 1.4 : 0.6, tall = [...path.slice(0, -1), [path.at(-1)[0], top + 2.6, s, 0]], L = tall.map(([a, h]) => [a, b - w / 2, h]), r = tall.map(([a, h]) => [a, b + w / 2, h]); rib(m, L, r, tall.map(([, , x, z]) => [x, 0, z]), 1.1, S); } }
  for (const a of [57.2, 86.8]) m.box(a, (F + B) / 2, 2.2, B - F + 1.6, top + 2.4, top + 3.7, S, { under: S }); m.box(72, F + 0.4, 27, 1.2, top - 0.4, top + 2.6, S, { roof: S }); m.sign("고려대학교병원", 55.8, F + 25, top - 2.4, 180, 3.6, { ink: "#8E2B3C", glow: 2.8, most: 34 }); m.sign("고려대학교병원", -26, -58, u + 23.6, -90, 2.2, { ink: "#8E2B3C", glow: 2.6, most: 24 }); m.sign("고려대학교 안암병원", 73, F - 0.3, top + 0.7, -90, 1.9, { ink: "#8E2B3C", glow: 2.8, most: 21 }); m.sign("KOREA UNIVERSITY ANAM HOSPITAL", 73, F - 0.3, top - 0.1, -90, 0.6, { ink: "#3A3436", glow: 1.8, most: 19 });
  plant(m, top, [[72, -62, 14, 68, 3, "louver"], [72, -26, 18, 14, 4.4, S]]);
  // 앞면 위에 물러앉은 한 층과, 지붕 정원의 유리 집과 비스듬한 천창
  const U = [[-35, -64.5], [1.6, F + 4.6], [40, F + 4.6], [40, F + 11], [4, F + 11], [-35, -58]]; m.ring(U, R, 28, G, (i) => (i === 2 ? null : {})); m.cap(U, 28, S); m.plate([[40, F + 4.6, R], [50, F + 4.6, R], [40, F + 4.6, 28]], G); m.plate([[50, F + 11, R], [40, F + 11, R], [40, F + 11, 28]], G); m.plate([[50, F + 4.4, R], [50, F + 11, R], [40, F + 11, 28.1], [40, F + 4.4, 28.1]], S);
  { const p = [[-35.3, -64.9], [1.5, F + 4.2], [40.2, F + 4.2]]; for (let i = 0; i < 2; i++) { m.wall(p[i], p[i + 1], 27.2, 28.5, S); const d = out(p[i], p[i + 1], -1); m.plate([[...p[i], 28.5], [...p[i + 1], 28.5], [...shift(p[i + 1], d), 28.5], [...shift(p[i], d), 28.5]], S); } m.rod([40.2, F + 4.1, 28.2], [50.4, F + 4.1, R + 0.2], 0.5, S, { sides: 4 }); }
  const X = rect(8, -62, 32, -46); m.ring(X, R, 36, V); m.cap(X, 36, "roof"); m.solid(X, 36); for (let i = 0; i < 5; i++) { const b = -87 + i * 4.8; m.plate([[36, b, R + 0.2], [36, b + 2.6, R + 0.2], [-10, b + 2.6, R + 4.6], [-10, b, R + 4.6]], "greenhouse"); m.wall([-10, b], [36, b], R, R + 4.6, S, { highB: R + 0.2 }); m.wall([36, b + 2.6], [-10, b + 2.6], R, R + 0.2, S, { highB: R + 4.6 }); m.wall([-10, b + 2.6], [-10, b], R, R + 4.6, S); }
  for (const [a, b, w, d] of [[46, -90, 5, 14], [45, -66, 6, 12], [46, -40, 6, 16], [38, -92, 4, 8]]) m.box(a, b, w, d, R, R + 0.7, "dbAnBed", { roof: "lawn" });
  if (!lod) { for (const [a, b] of [[44, -62], [47, -44], [45, -36]]) m.tree(a, b, 4.2, 4, R + 0.6); for (let i = 0; i < 6; i++) m.column(79, F + 6 + i * 9, 0.75, -6, 9, WHITE); for (const a of [-24, -8, 14, 34, 54]) m.pool(a, a < 0 ? -84 - (a + 38) * 0.75 : F - 4, 9, 0.8); }
  m.sign("고려대학교 안암병원", 30, F + 3 - 0.15, 3.2, -90, 1.2, { ink: "#F2EEE4", glow: 2.4, most: 14 });
}

// ── 씨젠메디칼타워: 흰 세로살을 촘촘히 두른 둥근 모서리의 유리 탑. 앞면에는 살이 비켜난 쐐기꼴 유리 둘이 있다 ──
export function seegene(m) {
  put(m, 6912, 7281, 33, 60, 30); level(m, -8, 24); const T = "dbSgTower", G = "dbSgGlass", H = 98, L = 9, W = 2.35, fin = paint("#D3D6D6", MADE.metal), b1 = 15.1;
  const south = [[-39.2, -3.7], [-30, -9.6], [-21, -15.4], [-13, -19.4], [-5, -21.3], [28.3, -20.7]], north = [[28.3, -20.7], [33.2, -11.4], [35.3, -3], [33.6, 4], [29, 9.7], [23.6, 13.6], [18.1, b1], [-38.4, b1]], ring = [...south, ...north.slice(1)];
  m.bend(south, L, H, T); m.bend(north, L, H, T); m.wall([-38.4, b1], [-39.2, -3.7], L, H, T); m.ring(ring, H, H + 1.4, fin); m.cap(ring, H, "roof"); m.solid(ring, H);
  const low = inset(ring, 2.2); m.ring(low, -4, 0, "dbSgStone", { blank: true }); m.ring(low, 0, L, "dbSgLobby"); m.cap(ring, L, WHITE, { down: true, dim: 0.25 });
  // 살이 없는 쐐기꼴 유리 둘과, 뒷면의 하늘 정원
  const f = b1 + 0.1; m.plate([[-20.3, f, L], [-23.7, f, L], [-30.6, f, H - 1], [-20.3, f, H - 1]], G); m.plate([[19, f, L], [11.7, f, L], [18.6, f, 72], [19, f, 72]], G); m.wall([-6, -21.45], [26, -20.9], 78, 82.4, "dark");
  if (!near(m)) return;
  m.ring([...ring].reverse(), H, H + 1.4, fin); m.cap(inset(ring, 3), H + 0.1, "dbLtDeck"); m.box(-22, 5, 24, 11, H, H + 4.2, "louver", { roof: "roof" }); m.box(-28, -5, 11, 9, H, H + 3.4, WHITE); m.box(22, -3, 9, 17, H, H + 3, "louver", { roof: "roof" }); m.box(-9, -17.5, 1.4, 1.4, H, H + 4, fin);
  m.box(4.8, -21.8, 10.4, 2.2, 30.6, 39.4, WHITE); m.wall([0.6, -23], [9, -22.9], 31.6, 38.4, "dark"); for (let i = 0; i < 4; i++) m.box(1.8 + i * 2, -23.1, 1.6, 0.5, 31.6, 33.2, LEAF); for (let i = 0; i < 9; i++) m.box(-4 + i * 3.5, -21.4, 2.6, 0.6, 78, 79.4 + (i % 3) * 0.4, LEAF);
  m.sign("Seegene Medical Foundation", -3, b1 + 0.35, H - 5, 90, 2.5, { ink: "#B9343E", glow: 3, most: 27 }); m.sign("씨젠의료재단", 10, -21.6, H - 5, -90, 2.5, { ink: "#B9343E", glow: 3, most: 18 }); m.spot([-37, 13, H + 2.4], "red", { size: 2, blink: 2.4 }); m.spot([31, 4, H + 2.4], "red", { size: 2, blink: 2.1 });
  if (m.lod) return;
  // 세로살: 창의 줄에 맞추어 벽 앞에 세운다
  const cut = (a, b) => (b < b1 - 0.4 ? (b < -20 && a > -6 && a < 26 ? [[L, a > -0.6 && a < 10.2 ? 30.6 : 78], [82.4, H + 1.4], ...(a > -0.6 && a < 10.2 ? [[39.4, 78]] : [])] : [[L, H + 1.4]]) : a > -23.7 && a < -20.3 ? [] : a > -30.6 && a <= -23.7 ? [[L, L + ((-23.7 - a) / 6.9) * (H - L)]] : a > 11.7 && a < 19 ? [[L + ((a - 11.7) / 7) * 63, H + 1.4]] : [[L, H + 1.4]]);
  for (const line of [south, north]) {
    const all = line.slice(1).reduce((s, p, i) => s + long(line[i], p), 0), n = Math.floor(all / W + 0.02), off = (all - n * W) / 2; let i = 0, gone = 0;
    for (let k = 0; k < n; k++) { const s = off + k * W + 0.33; while (s > gone + long(line[i], line[i + 1])) { gone += long(line[i], line[i + 1]); i++; } const p = line[i], q = line[i + 1], l = long(p, q), c = mix(p, q, (s - gone) / l), d = out(p, q, 0.55), t = mix([0, 0], [q[0] - p[0], q[1] - p[1]], 0.28 / l), x = [c[0] - t[0], c[1] - t[1]], y = [c[0] + t[0], c[1] + t[1]]; for (const [h, e] of cut(...c)) { m.wall(shift(x, d), shift(y, d), h, e, fin); m.wall(x, shift(x, d), h, e, fin); m.wall(shift(y, d), y, h, e, fin); } }
  }
  for (const a of [-34, -25, -16, -7, 2, 11, 20]) m.column(a, b1 - 0.8, 0.55, -1, L, WHITE); for (const a of [-30, -14, 2, 18]) m.pool(a, b1 + 4, 9, 0.9); m.sign("씨젠메디칼타워", -10, b1 - 2, 5.6, 90, 1.1, { ink: "#F4EFE6", glow: 2.6, most: 12 });
}

// ── 서울의료원: 흰 띠와 청록 유리가 층층이 쌓인 꺾인 병동, 오목하게 휜 유리 로비, 색색의 세로살과 태양광 지붕을 얹은 남쪽 동 ──
export function seoulmc(m) {
  put(m, 9190, 11820, 0, 60, 40); level(m, -84, -4); const B = "dbSmBand", G = "dbSmGlass", P = "dbSmPanel", N = [[-32.6, 25.5], [40.4, 26.6], [35.2, 41], [0.7, 57], [-69, 56.2], [-64.9, 40.4]], H = 58, L = 15.4;
  m.ring(N, -7, 0, P); m.ring(N, 0, L, G); m.solid(N, H); m.cap(N, H - 1, "roof");
  { const [a, b, c, d, e, f] = N, s = mix(a, b, 0.13), t = mix(a, b, 0.9), w = mix(e, f, 0.5); m.wall(s, t, L, H, B); m.wall(a, s, L, H, G); m.wall(t, b, 0, H + 1.4, P); m.wall(b, c, L, H, P); m.wall(c, d, L, H, B); m.wall(d, e, L, H, B); m.wall(e, w, 0, H + 1.4, G); m.wall(w, f, 0, H + 1.4, P); m.wall(f, a, L, H, B); }
  const K = rect(-50, 35, -29, 56); m.ring(K, H - 1, 70, P); m.cap(K, 69, "roof"); // 옥탑
  // 가운데의 낮은 진료동과 서쪽으로 오목하게 휜 로비
  const M = [[-30, -20], [13.9, -24], [57.8, -17], [57.8, 26], [-30, 26]]; m.ring(M, -7, 0, P); m.ring(M, 0, 21, G); m.cap(M, 20, "deckRoof"); m.solid(M, 21);
  const C = [[-50, 33.6], [-42, 24], [-37.6, 12], [-37, -2], [-40, -14], [-48, -25.6]], bed = [...C, [-29, -25.6], [-29, 25]]; m.bend(C, -4, 0, P); m.bend(C, 0, 14.4, G); m.cap(bed, 13.6, "dbLtDeck"); m.solid(bed, 14);
  // 남쪽 동
  const S = [[-71.1, -43.3], [65.9, -43.9], [65.9, -25.7], [-62.6, -25.5]], T = 22; m.ring(S, -7, 0, P); m.ring(S, 0, T, P, (i) => (i === 3 ? { skin: "dbSmSlit" } : i === 2 ? { skin: B } : {})); m.cap(S, T - 1, "roof"); m.solid(S, T); m.wall([-68.6, -43.45], [-20, -43.65], 4.8, T - 1, "dbSmFin"); m.wall([-9, -43.7], [58, -44], 4.8, T - 1, "dbSmFin"); m.wall([-68.6, -43.45], [58, -44], 0.4, 4.4, "dbSmBase");
  if (!near(m)) return;
  for (const h of [H, T]) m.ring(inset(h === H ? N : S, -0.35), h - 1.6, h + 0.8, "dbSmTrim"); m.ring([...N].reverse(), H - 1, H + 0.8, P); m.ring([...S].reverse(), T - 1, T + 0.8, P); m.ring(inset(M, -0.3), 19.6, 21.8, "dbSmTrim"); { const lip = C.map(([a, b]) => [a - 0.5, b]); m.bend(lip, 13, 15.2, "dbSmTrim"); m.bend(lip, 6.4, 7.2, "dbSmTrim"); }
  m.box(-10, 36.5, 17, 17, H - 1, H + 3, P, { roof: "roof" }); helipad(m, -10, 36.5, H + 3.2, 6.4); plant(m, H - 1, [[-58, 48, 9, 12, 5, "louver"], [18, 40, 16, 12, 4, "louver"], [-24, 32, 7, 6, 3]]); plant(m, 20, [[8, 8, 26, 14, 3.6, "louver"], [40, 0, 18, 22, 3, P], [-14, 14, 18, 16, 4.6, P]]); plant(m, T - 1, [[24, -34, 13, 11, 3.4, P], [48, -34, 14, 10, 2.6, "louver"]]);
  // 남쪽 동의 색 세로살, 가운데의 휜 은빛 띠, 지붕의 태양광판
  const hue = ["#8E9A55", "#4F7F9B", "#5C9992", "#A9B2B0", "#7E8F4E", "#456F8E"].map((c) => paint(c, MADE.metal)); for (const [a0, a1] of [[-68, -20.6], [-8.4, 57.4]]) { const n = Math.round((a1 - a0) / 2.2); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = -43.5 - (a + 71) * 0.0044, k = (i * 7 + (i >> 2) * 3) % 6, lo = 4.8 + ((i * 5) % 3) * 4, hi = T - 1.2 - ((i * 3) % 2) * 4, s = hue[k]; m.wall([a - 0.3, b - 0.7], [a + 0.3, b - 0.7], lo, hi, s); if (!m.lod) { m.wall([a - 0.3, b], [a - 0.3, b - 0.7], lo, hi, s); m.wall([a + 0.3, b - 0.7], [a + 0.3, b], lo, hi, s); } } }
  { const y = (i) => -20 + 11 * (i / 6) ** 1.6, line = Array.from({ length: 7 }, (_, i) => [y(i), -44.6]); m.bend(line, 0, T + 2.2, "dbSmTrim"); m.wall([-20, -43.4], [-20, -44.6], 0, T + 2.2, "dbSmTrim"); m.wall([-9, -44.6], [-9, -43.4], 0, T + 2.2, "dbSmTrim"); m.box(-14.5, -40, 11, 9, T - 1, T + 2.2, P); }
  for (let i = 0; i < 9; i++) { const a = -66 + i * 9; if (a > -24 && a < -8) continue; const p = [[a, -44.4, T + 2.4], [a + 7.6, -44.4, T + 2.4], [a + 7.6, -28.4, T + 6.2], [a, -28.4, T + 6.2]]; m.plate(p, "asanSolar"); m.plate([...p].reverse(), STEEL, { dim: 0.3 }); if (!m.lod) for (const q of [p[0], p[1], p[2], p[3]]) m.rod([q[0], q[1] + (q[1] < -40 ? 1.6 : -0.4), T - 1], [q[0], q[1] + (q[1] < -40 ? 1.6 : -0.4), q[2]], 0.14, WHITE, { sides: 4 }); }
  // 들머리의 유리 차양과 글자
  for (let i = 0; i < 4; i++) { const b = 17 - i * 10; m.box(-53, b, 13, 8.6, 5.6 + (i % 2) * 0.5, 5.85 + (i % 2) * 0.5, TEALGLASS, { under: TEALGLASS }); if (!m.lod) { for (const [p, q] of [[-59, -3], [-47, -3]]) m.column(p, b + q, 0.24, -1, 9.4, WHITE); m.rod([-59, b - 3, 8.8], [-47, b - 3, 8.8], 0.12, WHITE, { sides: 4 }); } }
  m.wall([-37.35, 6], [-37.35, -5], 0, 4.6, "door"); m.sign("서울의료원", -66.4, -33.4, T - 4.4, 155.5, 2.5, { ink: "#2C4A6E", glow: 2.6, most: 14, out: 0.3 }); m.sign("서울의료원", -50, 45.5, 64.6, 180, 3, { ink: "#2C4A6E", glow: 2.8, most: 18 }); m.sign("SEOUL MEDICAL CENTER", -39.5, 35, 64.8, -90, 1.5, { ink: "#2C4A6E", glow: 2.4, most: 19 });
  if (!m.lod) { for (const b of [16, 2, -12]) m.pool(-55, b, 10, 0.9); m.wash(N[5], N[0], L, H, "white", { power: 0.16 }); }
}

// ── 국립정신건강센터: 잔살을 낀 격자 벽에 빨간 액자 둘을 건 열두 층 탑, 두 겹으로 어긋난 흰 머리, 양옆의 유리 날개와 둥근 선큰 마당 ──
const RED = paint("#6F3836");
const frame = (m, a, c, b, low, high, deep, w = 0.9) => { m.box((a + c) / 2, b - deep / 2 + 0.05, c - a, deep, high - w, high, RED, { under: RED }); m.box((a + c) / 2, b - deep / 2 + 0.05, c - a, deep, low, low + w, RED, { under: RED }); for (const x of [a + w / 2, c - w / 2]) m.box(x, b - deep / 2 + 0.05, w, deep, low + w, high - w, RED); };
export function ncmh(m) {
  put(m, 8096.4, 6506.3, 97.5, 120, 60); level(m, 20, -42); const N = "dbNcGrid", P = "dbNcPanel", G = "dbNcGlass", F = -38.5, tower = rect(-10, F, 32.5, -14.5), hi = rect(-7, F + 0.4, 12, -15), lo = rect(4.8, F - 0.35, 32.85, -14.2);
  m.ring(tower, -8, 0, P); m.ring(tower, 0, 44.7, N); m.ring(rect(-10, F, 5, -14.5), 44.7, 53.3, N); m.cap(rect(-10, F, 5, -14.5), 53.3, "roof"); m.solid(tower, 50); m.ring(hi, 53.3, 63.4, P); m.ring(lo, 45.5, 56, P); m.cap(hi, 62.6, "roof"); m.cap(lo, 55, "roof"); m.wall([12, -30], [12, -20], 56.5, 61, "dark"); m.wall([1, F - 0.12], [4.8, F - 0.12], 44.7, 53.3, "dbNcPale"); m.wall([1, F + 0.3], [4.7, F + 0.3], 54, 61.6, "dark"); m.ring(inset(lo, 0.7), 44.7, 45.5, TEALGLASS);
  // 두 날개와 뒤채: 유리 벽, 끝의 막힌 벽, 옥상 마당
  mass(m, rect(32.5, -14, 63, 20), 0, 23.5, P, { roof: "deckRoof", side: (i) => (i === 0 ? { skin: G } : {}) }); m.box(61, -14.4, 8, 5, 0, 24.6, P); m.box(48, 2, 15, 12, 22.6, 28.4, P, { roof: "roof" }); mass(m, rect(63, -5.7, 70.5, 12), 0, 12, P);
  mass(m, rect(-63.5, -14.8, -10, -2), 0, 21.5, P, { roof: "roof", side: (i) => (i === 0 || i === 3 ? { skin: G } : {}) }); mass(m, rect(-73.7, -6.3, -63.5, 14.4), 0, 10, P); mass(m, rect(-63, -2, -10, 21), 0, 9, N, { roof: "dbLtDeck" }); for (const [a, c] of [[-60, -48], [-42, -31], [-25, -13]]) mass(m, rect(a, -2, c, 17), 9, 17.5, N, { roof: "roof" });
  mass(m, rect(-15, -14.5, 32.5, 17), 0, 18, N, { roof: "deckRoof" }); mass(m, rect(-15, 17, 23, 32.4), 0, 9, P, { roof: "roofGreen" });
  if (!near(m)) return;
  // 빨간 액자 둘과 아래의 빨간 처마
  frame(m, -8.4, 0.6, F, 26.8, 36.6, 1.5, 0.8); m.wall([-7.6, F - 0.4], [-0.2, F - 0.4], 27.6, 35.8, "dbNcPale"); frame(m, 15.4, 33.7, F, 11.2, 17.2, 1.3, 0.7); m.wall([16.1, F - 0.5], [33, F - 0.5], 11.9, 16.5, G); m.wall([33, F - 0.5], [33, -22.7], 11.9, 16.5, G); for (const h of [11.2, 16.5]) m.box(33.1, -30.8, 1.2, 17.6, h, h + 0.7, RED, { under: RED }); m.box(33.1, -22.4, 1.2, 0.7, 11.9, 16.5, RED); m.box(4, F - 1, 29, 2.4, 5.7, 6.3, RED, { under: RED });
  // 북쪽 날개의 차 대는 지붕, 남쪽의 유리 로비
  const h0 = 5.4; m.prism([[39, -28], [53, -28], [53, -14.4], [39, -14.4]], h0, h0 + 1.1, WHITE); m.cap([[39, -28], [53, -28], [53, -14.4], [39, -14.4]], h0, WHITE, { down: true }); m.box(39.55, -24.5, 0.7, 7, -4, h0, WHITE); m.box(52.4, -27.4, 0.9, 0.9, -4, h0, WHITE); mass(m, rect(-31, -31, -20, -14.8), 0, 5.6, G, { roof: WHITE });
  // 앞마당: 주황 고리 조각과 둥근 선큰
  const ring = Array.from({ length: 17 }, (_, i) => [Math.cos((i / 8) * Math.PI), Math.sin((i / 8) * Math.PI)]), org = paint("#84644A"), Z = m.foot(27, -57), org2 = paint("#74604C"); for (let i = 0; i < 16; i++) m.rod([27 + ring[i][0] * 1.6, -57, Z + 3.4 + ring[i][1] * 2.3], [27 + ring[i + 1][0] * 1.6, -57, Z + 3.4 + ring[i + 1][1] * 2.3], 0.62, org, { sides: 6 }); m.column(27, -57, 2.4, Z - 0.6, Z + 0.3, "dbNcStone"); for (const [a, b] of [[53.4, -52], [-45.6, -53.1]]) { const h = m.foot(a, b); m.lathe(a, b, [[12, h - 1], [12, h + 0.5], [5.6, h + 3.1, "dbNcFan"]], WHITE, { n: 24 }); m.cap(circle(a, b, 5.6, 16), h + 3.1, org2); }
  m.sign("국립정신건강센터", 26, F - 0.8, 50.6, -90, 2.6, { ink: "#2D5C86", glow: 2.8, most: 21 }); m.sign("NCMH", 39.5, -28.3, 5.95, -90, 0.9, { ink: "#2D5C86", glow: 2, most: 6 }); m.sign("국립정신건강센터", -25.5, -31.2, 5, -90, 0.9, { ink: "#F1EEE6", glow: 2.4, most: 9 }); for (const a of [-4, 10, 24, 46]) m.pool(a, F - 5, 10, 0.8);
}

// ── 보건복지행정타운: 가로띠 유리를 두른 스무 층의 넓은 탑과, 마당을 품은 세모난 낮은 집 ──
export function welfaretown(m) {
  put(m, 7987, 6515, 65.81, 90, 60); level(m, 20, -26); const B = "dbBjBand", P = "dbNcPanel", H = 92, t = rect(-57.6, -16, -13, 25.7), low = [[-28.9, -41.5], [-12.9, -41.4], [1.7, -39.6], [15, -35.3], [6.8, -21.6], [1, -12.5], [-9.5, 3.6], [-9.7, 25.7], [-13, 25.7], [-13, -16], [-28.9, -16]], tri = [[29, -8.8], [44.3, -12.5], [53.7, -6.8], [61.7, 0.8], [74.1, 8.4], [63.3, 25.7], [6, 25.7], [6, 12.8], [15.7, 13]], eye = [[34, 4], [50, 5], [57, 18.5], [27, 18.5]];
  m.ring(t, -8, 0, P); m.ring(t, 0, H, P, (i) => ({ skin: i % 2 ? P : B })); for (const [p, q] of [[t[1], t[2]], [t[3], t[0]]]) m.wall(mix(p, q, 0.12), mix(p, q, 0.88), 6, H - 6, "dbBjSide"); m.cap(t, H - 1.2, "roof"); m.solid(t, H);
  m.ring(low, -5, 0, P); m.ring(low, 0, 9, "dbNcGlass"); m.cap(low, 8.4, "deckRoof"); m.solid(low, 9); m.ring(tri, -5, 0, P); m.ring(tri, 0, 13, P, (i) => (i > 0 && i < 4 ? { skin: "dbBjWarm" } : i === 0 ? { skin: "dbNcGlass" } : {})); m.cap(tri, 12.2, "roof", { holes: [eye] }); m.ring([...eye].reverse(), 0, 12.2, "dbNcGlass"); m.cap(eye, 0.02, "paving"); m.solid(tri, 13);
  if (!near(m)) return;
  m.ring([...t].reverse(), H - 1.2, H, P); plant(m, H - 1.2, [[-35, -5, 34, 7, 5, "louver"], [-30, 8, 28, 8, 4.4, P], [-24, 19, 12, 9, 3.4, "louver"]]); helipad(m, -47, 17, H + 2.4, 6.2); for (const [a, b, w, d, h] of [[-20, -30, 9, 9, 3], [-4, -28, 10, 14, 3.4], [-6, -10, 4, 6, 3]]) m.box(a, b, w, d, 8.4, 8.4 + h, "louver", { roof: "roof" });
  for (const a of [-57.3, -13.3]) m.box(a, -16.2, 1, 0.8, 0, H + 0.6, WHITE); m.wall([-57.6, -16.35], [-29, -16.35], 0, 7.5, "hallGlass"); m.box(-43, -18.4, 18, 4.6, 5.6, 6.2, WHITE, { under: WHITE }); m.sign("보건복지행정타운", -43, -20.85, 6.4, -90, 1.3, { ink: "#E9E6DE", glow: 2.6, most: 13 }); for (const [a, b] of [[-56, -15], [-15, 24]]) m.spot([a, b, H + 1.2], "red", { size: 2, blink: 2.3 });
}

// ── 건국대학교병원: 흰 돌띠와 옥빛 띠창의 긴 병동, 가운데에 유리를 끼운 끝벽, 앞에 붙은 청록 유리 상자 ──
export function konkuk(m) {
  put(m, 6883.2, 3802.5, 69.37, 120, 60); level(m, -8, -44); const B = "dbKkBand", S = "dbKkStone", G = "dbKkGlass", grey = paint("#6F706E"), H = 56.7, w = rect(-1.2, -47.1, 26.4, 30);
  m.ring(w, 0, H, S, (i) => (i === 0 ? { lowB: 7.4, skin: S } : {})); m.cap(w, H - 1.2, "roof"); m.solid(w, H); m.ring(w, -5, 0, S);
  for (const [a, b, c, d] of [[-1.35, 28.5, -1.35, -8], [-1.35, -9.4, -1.35, -46], [26.55, -46, 26.55, 28.5]]) m.wall([a, b], [c, d], 7.4, 53, B); m.wall([7.6, -47.25], [17.8, -47.25], 7.4, 50.4, G);
  // 앞의 유리 상자(두 높이)와 남쪽의 낮은 진료동, 북쪽의 낮은 동
  mass(m, rect(-55, -23.8, -28, -2), 0, 31, G, { roof: "deckRoof", lip: 0.8 }); mass(m, rect(-28, -23.8, -1.3, -2), 0, 27, G, { roof: "deckRoof", lip: 0.8 }); mass(m, rect(-55, -2, -1.2, 29.4), 0, 20, S, { roof: "roofGreen", side: (i) => (i === 3 ? { skin: "dbKkLow" } : {}) }); mass(m, rect(26.4, -22.3, 45, 29.4), 0, 14, "dbKkLow", { roof: "roof" }); mass(m, rect(45, 16.5, 77, 29.4), 0, 8, "dbKkLow", { roof: "roof" });
  // 능동로 쪽의 길고 낮은 상가(스타시티 영존)
  mass(m, rect(-87, 34.3, 59, 57.3), 0, 24, "dbKkLow", { roof: "roof" });
  if (!near(m)) return;
  // 병동의 끝벽: 층마다 낀 회색 돌띠, 꼭대기의 네모 통풍창, 가장자리의 흰 틀
  for (let i = 0; i < 11; i++) { const h = 7.4 + i * 4.15 + 1.35; for (const [a, c] of [[-1.2, 6.4], [19, 26.4]]) m.wall([a, -47.2], [c, -47.2], h, h + 1.95, grey); }
  for (const [p, q] of [[[-1.42, 28], [-1.42, -46]], [[26.62, -46], [26.62, 28]]]) for (let i = 0; i < 13; i++) { const a = mix(p, q, (i + 0.32) / 13), c = mix(p, q, (i + 0.68) / 13); m.wall(a, c, 53.4, 55, "louver"); }
  m.ring([...w].reverse(), H - 1.2, H, S); m.wall([-1.5, -8], [-1.5, -9.4], 0, H, grey); plant(m, H - 1.2, [[13, -34, 14, 12, 4, S], [12, -8, 12, 26, 4.6, S], [13, 18, 14, 10, 3.6, "louver"]]); m.lathe(-38, 9, [[8.6, 19], [8.6, 23], [7.6, 23.4], [0.3, 24.2]], grey, { n: 20 }); m.box(-14, 14, 18, 22, 19, 23.6, "dbKkLow", { roof: "roof" }); for (let i = 0; i < 9; i++) m.box(-52 + i * 5.6, 45.8, 3.6, 12, 22.8, 24.8, "louver", { roof: "roof" });
  // 병동 밑을 띄운 기둥과 유리 현관
  m.wall([-1.2, -47.1], [26.4, -47.1], 0, 7.4, "dbKkHall"); for (const a of [0, 8.6, 17, 25.2]) m.box(a, -47.8, 1.5, 1.5, -3, 7.4, S); m.box(12.6, -49.5, 28.6, 5.4, 7.2, 8, WHITE, { under: WHITE }); mass(m, rect(-15, -36, -1.3, -23.8), 0, 13, G, { roof: TEALGLASS }); m.box(-9, -40, 13, 8.4, 4.8, 5.3, TEALGLASS, { under: TEALGLASS });
  m.box(-1.9, 13.6, 0.5, 26, 54.6, 55, WHITE); m.sign("건국대학교병원", -2, 13, 56.2, 180, 3.7, { ink: "#1F4E6B", glow: 3, most: 27 }); m.sign("KONKUK UNIVERSITY MEDICAL CENTER", 12.6, -52.35, 7.6, -90, 0.66, { ink: "#1F4E6B", glow: 1.8, most: 17 }); m.sign("건국대학교병원", -8.2, -36.3, 11, -90, 1.4, { ink: "#1F4E6B", glow: 2.4, most: 11 }); m.sign("스타시티 영존", -20, 57.6, 21, 90, 1.9, { ink: "#EFE9DC", glow: 2.4, most: 15 }); m.spot([25, -46, H + 1], "red", { size: 2, blink: 2.2 });
  // 끝벽 꼭대기의 병원 표
  m.box(12.7, -47.5, 2.6, 0.4, 51.6, 54.2, paint("#2F7E68")); m.box(12.7, -47.75, 1.2, 0.2, 52.3, 53.5, WHITE); for (const a of [-20, -8, 12]) m.pool(a, -54, 10, 0.8);
}

// ── 경희의료원: 가운데가 활처럼 불룩한 흰 발코니 탑, 앞의 긴 세 층 단, 남쪽의 옛 병동들과 후마니타스 암병원, 뜰의 날개 단 흰 조각 ──
// 마루가 b를 따라가는 맞배지붕
const tent = (m, a0, b0, a1, b1, h, rise, skin, wall, eave = 0.6, edge = wall) => { const c = (a0 + a1) / 2, e = (eave * rise) / (c - a0), p = b0 - eave, q = b1 + eave; m.plate([[a0 - eave, q, h - e], [a0 - eave, p, h - e], [c, p, h + rise], [c, q, h + rise]], skin); m.plate([[a1 + eave, p, h - e], [a1 + eave, q, h - e], [c, q, h + rise], [c, p, h + rise]], skin); m.plate([[a0, b0, h], [a1, b0, h], [c, b0, h + rise]], wall); m.plate([[a1, b1, h], [a0, b1, h], [c, b1, h + rise]], wall); if (m.lod < 2) m.plate([[a0 - eave, p, h - e - 0.1], [c, p, h + rise - 0.1], [c, q, h + rise - 0.1], [a0 - eave, q, h - e - 0.1]], edge, { both: true, dim: 0.2 }), m.plate([[c, p, h + rise - 0.1], [a1 + eave, p, h - e - 0.1], [a1 + eave, q, h - e - 0.1], [c, q, h + rise - 0.1]], edge, { both: true, dim: 0.2 }); };
export function khmc(m) {
  put(m, 5108.9, 9745.2, 84.98, 80, 40); level(m, -10, -28); const W = "dbKhWing", K = "dbKhLow", P = "dbKhWall", F = 3.7, L = 12.3, top = 60.4, H = 64.1, tower = rect(-30, -8, 8.5, 17.7), c0 = -23.2, c1 = 1.7, b0 = -10.6, bow = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-18.4 + 15.3 * t, b0 - 0.2 - 2.4 * 4 * t * (1 - t)]; }), front = [[c0, b0], ...bow, [c1, b0]], mid = [...front, [c1, 6], [c0, 6]];
  const pod = [[-46.1, -19], [46.7, -19], [46.7, 9.5], [42, 17.7], [-46.1, 17.7]]; m.ring(pod, -7, 0, P); m.ring(pod, 0, L, K); m.cap(pod, L - 1, "deckRoof"); m.solid(pod, L);
  m.ring(tower, L - 1, top, W, (i) => (i === 0 ? { u: 0 } : { skin: "dbKhSide" })); m.cap(tower, top - 1, "roof"); m.solid(tower, H); m.solid(mid, H); m.wall(front[0], front[1], L - 1, H, W); m.wall(front[9], front[10], L - 1, H, W); m.wall(front[10], [c1, 6], L - 1, H, P); m.wall([c1, 6], [c0, 6], top - 1, H, P); m.wall([c0, 6], front[0], L - 1, H, P);
  const crown = [[c0 - 0.5, b0 - 0.5], ...bow.map(([a, b]) => [a, b - 0.9]), [c1 + 0.5, b0 - 0.5], [c1 + 0.5, 6.5], [c0 - 0.5, 6.5]]; m.bend(crown.slice(0, 11), H + 0.3, H + 4.4, P); m.wall(crown[10], crown[11], H + 0.3, H + 4.4, P); m.wall(crown[11], crown[12], H + 0.3, H + 4.4, P); m.wall(crown[12], crown[0], H + 0.3, H + 4.4, P); m.cap(crown, H + 3.6, "roof");
  if (m.lod) m.bend(bow, L - 1, H, "dbKhBow");
  if (!near(m)) return;
  m.cap(crown, H + 0.3, WHITE, { down: true, dim: 0.3 }); m.ring([...tower].reverse(), top - 1, top, P); m.ring([...pod].reverse(), L - 1, L, P); plant(m, top - 1, [[2, 10, 9, 10, 3.6, P], [-22, 13, 12, 7, 3, "louver"]]); m.box(-10, 0, 9, 6, H + 3.6, H + 7, P, { roof: "roof" });
  if (!m.lod) { // 층마다 불룩한 발코니
    const back = bow.map(([a]) => [a, b0 + 1.4]); m.wall(back[0], back[8], L - 1, H, "dbKhBay"); m.wall(bow[0], back[0], L - 1, H, P); m.wall(back[8], bow[8], L - 1, H, P);
    for (let i = 0; i < 14; i++) { const h = L + i * F, d = [...bow, back[8], back[0]]; m.bend(bow, h - 0.35, h + 1.05, P); if (i) m.cap(d, h - 0.35, P, { down: true, dim: 0.35 }); m.bend([...bow].reverse(), h + 0.1, h + 1.05, P, { blank: true }); m.cap(d, h + 0.05, P, { dim: 0.2 }); }
    for (let i = 1; i < 8; i++) { const b = -8 + i * 3.2; for (const a of [-30.45, 8.95]) m.box(a, b, 0.9, 0.35, L, top - 1.2, P); }
  }
  // 앞 단: 층을 가르는 차양 띠, 들머리, 지붕의 흰 삼각 돛, 십자가를 단 검은 맞배지붕
  for (const h of [4.1, 8.2, L]) m.box(0.3, -19.4, 93.4, 1.3, h - 0.25, h + 0.15, P, { under: P }); for (let i = 0; i <= 14; i++) m.box(-46 + i * 6.62, -19.35, 0.45, 0.8, -5, L, P);
  { const tan = paint("#AD9F85"); m.prism([[-21, -28.5], [5, -28.5], [5, -19], [-21, -19]], 4.3, 5.6, tan); m.cap([[-21, -28.5], [5, -28.5], [5, -19], [-21, -19]], 4.3, tan, { down: true, dim: 0.2 }); for (const a of [-18, -11, -5, 2]) m.box(a, -27.2, 0.9, 0.9, -2, 4.3, tan); m.wall([-17, -19.2], [1, -19.2], 0, 4, "dbKhDoor"); }
  for (let i = 0; i < 9; i++) { const a = 14 + i * 3.3; for (const s of [0, 1]) m.plate(s ? [[a + 2.6, -16.6, L], [a, -16.6, L], [a + 0.4, -18.6, L + 2.3]] : [[a, -16.7, L], [a + 2.6, -16.7, L], [a + 0.4, -18.7, L + 2.3]], WHITE, { both: true }); }
  tent(m, -43.5, -8, -33.5, 8, L + 1.4, 3.9, INK, "dbKhWall"); m.box(-38.5, 0, 10, 16, L - 1, L + 1.4, P); m.box(-38.5, -8.3, 0.22, 0.2, L + 1.8, L + 4.2, WHITE); m.box(-38.5, -8.3, 1.3, 0.2, L + 3.1, L + 3.35, WHITE);
  m.sign("경희의료원", -9, b0 - 4, H + 2.4, -90, 2.7, { ink: "#29508A", glow: 3, most: 17 }); m.lathe(-19.4, b0 - 1.9, [[0.01, H + 1.4], [0.9, H + 1.9], [0.9, H + 2.9], [0.01, H + 3.4]], paint("#40686B"), { n: 10 }); m.spot([-10, -4, H + 5], "red", { size: 2, blink: 2.3 }); if (!m.lod) for (const a of [-30, -8, 14, 34]) m.pool(a, -26, 11, 0.8);
  // 뜰의 흰 조각: 두 팔을 들고 날개를 편 여신
  { const a = -32, b = -51, h = m.foot(a, b), S = paint("#C9C7C0"); m.lathe(a, b, [[2.3, h - 0.6], [2.3, h + 0.5], [1.3, h + 0.8], [1.1, h + 1.7], [1.9, h + 2.4], [2, h + 2.8], [0.2, h + 2.85]], S, { n: 16 }); m.lathe(a, b, [[0.72, h + 2.8], [0.62, h + 4], [0.42, h + 5], [0.5, h + 5.6], [0.42, h + 6.1], [0.13, h + 6.25], [0.13, h + 6.45], [0.26, h + 6.6], [0.24, h + 6.95], [0.02, h + 7.1]], S, { n: 10, smooth: true }); for (const s of [-1, 1]) { m.rod([a + s * 0.4, b, h + 6], [a + s * 1.05, b - 0.5, h + 6.7], 0.13, S); m.rod([a + s * 1.05, b - 0.5, h + 6.7], [a + s * 1.2, b - 0.7, h + 7.9], 0.1, S); m.plate([[a + s * 0.2, b + 0.4, h + 5.2], [a + s * 1.7, b + 0.9, h + 5.5], [a + s * 3, b + 1.3, h + 7.4], [a + s * 1.4, b + 0.8, h + 6.9], [a + s * 0.2, b + 0.4, h + 6.2]], S, { both: true }); } }
}
export function khwest(m) {
  put(m, 5047.5, 9700.2, -3.86, 110, 50); level(m, 60, -10); const B = "dbKhBand", P = "dbKhWall", G = "dbKhGlass", cut = (a0, b0, a1, b1, r = 3) => [[a0, b0], [a1 - r, b0], [a1, b0 + r], [a1, b1 - r], [a1 - r, b1], [a0, b1]];
  for (const [r, h] of [[cut(-37.6, -27.7, 76.7, -6), 24], [cut(-49.5, 2, -15.5, 52), 25], [cut(-37, -61.7, 71, -40), 27]]) { m.ring(r, -8, 0, P); mass(m, r, 0, h, B, { roof: "roof" }); }
  mass(m, rect(-37.6, -6, 76.7, 2.4), 0, 14, B, { roof: "deckRoof" }); mass(m, rect(8, -73, 21, -61.7), 0, 14, B, { roof: "roof" }); mass(m, rect(-60, 20, -49.5, 41), 0, 12, B, { roof: "roof" });
  // 뒤뜰의 낮은 채와 동관
  mass(m, rect(-3, 2.4, 33.5, 40), 0, 13, B, { roof: "deckRoof" }); mass(m, rect(-28, 52.5, 38, 66.6), 0, 24, B, { roof: "roof" });
  // 후마니타스 암병원: 모서리가 둥근 유리 상자에 흰 머리띠
  const C = [[77, -29.5], [103, -29.5], [103, -6], ...arc(95.5, -5, 7.5, 8, 90, 8), [77, 2.5]], T = 28; m.ring(C, -8, 0, P); m.ring(C.slice(0, 3), 0, T - 4.4, G, (i) => (i < 2 ? {} : null)); m.bend(C.slice(2, 12), 0, T - 4.4, G); m.wall(C[11], C[12], 0, T - 4.4, G); m.wall(C[C.length - 1], C[0], 0, T - 4.4, P); m.ring(C, T - 4.4, T + 1.6, P); m.cap(C, T, "dbLtDeck"); m.solid(C, T);
  if (!near(m)) return;
  m.ring([...C].reverse(), T, T + 1.6, P); for (const h of [4.6, 9, 13.4, 17.8]) { m.wall([103.15, -29.5], [103.15, -6], h, h + 0.9, WHITE); m.wall([77, -29.65], [103, -29.65], h, h + 0.9, WHITE); m.bend(arc(95.5, -5, 7.65, 8, 90, 8), h, h + 0.9, WHITE); } for (let i = 0; i < 6; i++) m.box(103.2, -28.6 + i * 4.3, 0.7, 0.4, 4.6, T - 4.4, WHITE);
  plant(m, 23, [[-10, -17, 20, 9, 3.6, P], [40, -17, 26, 9, 3, "louver"]]); plant(m, 26, [[-24, -50, 14, 5, 2.4, "louver"], [6, -50, 13, 5, 2.4, "louver"], [38, -50, 28, 5, 2.4, "louver"]]); plant(m, 24, [[-32, 14, 16, 10, 3.4, P], [-32, 36, 16, 12, 3, "louver"]]); plant(m, 23, [[8, 60, 22, 8, 3, P]]);
  for (let i = 0; i < 13; i++) m.box(-15.2, 4 + i * 3.7, 0.8, 0.5, 0, 25, P); m.sign("후마니타스 암병원", 103.3, -17, T - 1.6, 0, 1.9, { ink: "#29508A", glow: 2.8, most: 17 }); m.sign("Humanitas", 90, -29.7, T - 1.6, -90, 1.9, { ink: "#29508A", glow: 2.8, most: 12 }); m.sign("경희대학교 치과병원", 71.15, -51, 24, 0, 1.4, { ink: "#29508A", glow: 2.2, most: 14 }); m.box(104.6, -18, 3.4, 12, 4.4, 5, WHITE, { under: WHITE }); m.wall([103.1, -23], [103.1, -13], 0, 4.2, "dbKhDoor");
}

// ── 한양대학교 역사관(옛 본관): 거친 돌벽과 초록 지붕, 양 끝의 흰 박공, 가운데의 여섯 기둥 현관, 앞뜰의 사자 ──
const LEAFROOF = paint("#4F5C44"), COPPER = paint("#5E7F6F"), PALE = paint("#C9C6BC"), DUSK = paint("#33383A");
// 벽 앞의 둥근 창: 가운데 a, 폭의 반 w, 아래 low, 아치가 시작하는 높이 spring, 솟은 높이 rise
const archway = (a, w, low, spring, rise, n = 8) => [[a - w, low], [a + w, low], ...Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI; return [a + Math.cos(t) * w, spring + Math.sin(t) * rise]; })];
export function hyold(m) {
  put(m, 4477.9, 5515.2, 250.49, 70, 16); level(m, -2.7, -27); const U = 3.4, C = -2.7, H = 14, S = "dbHyStone", W = "dbHyWin";
  if (near(m)) stairs(m, C - 9, C + 9, -14, -22.4, U, { cheek: 0.9 }); m.base += U;
  const L = rect(-36.6, -9.4, -24.3, 6.2), R = rect(18.8, -10.2, 30.8, 6.2), M = rect(-24.3, -4.5, 18.8, 6.2), E = rect(30.8, -6, 33.9, 6.2), yard = rect(-39, -14, 36, 6);
  m.ring(yard, -7, -0.05, S); m.cap(yard, -0.05, "lawn"); if (near(m)) m.deck(yard, 0);
  for (const r of [L, R, M, E]) { m.ring(r, -7, 0, S); m.ring(r, 0, H, W, (i) => (r === M && i % 2 ? null : r === E && i === 3 ? null : { })); m.solid(r, H + 3); }
  gable(m, -30, -4.5, 33.9, 6.2, H, 3.9, LEAFROOF, { wall: S }); for (const r of [L, R]) tent(m, r[0][0], r[0][1], r[1][0], 6.2, H, 6.5, LEAFROOF, PALE, 0.7);
  // 여섯 기둥의 현관
  const a0 = C - 7.9, a1 = C + 7.9, F = -13; m.box(C, (F - 4.5) / 2, 15.8, F * -1 - 4.5, H - 0.7, H + 0.7, PALE, { under: PALE }); pediment(m, a0, a1, F, H + 0.7, 3.9, 13.5, PALE, { roof: LEAFROOF }); for (let i = 0; i < 6; i++) pillar(m, C - 7.1 + i * 2.84, F + 0.8, 0.58, 0, H - 0.7, PALE);
  if (!near(m)) return;
  m.wall([a0, -4.6], [a1, -4.6], 0, 3.3, "dbHyDoor"); m.box(C, -8.4, 15.4, 7.6, 3.2, 3.6, PALE, { under: PALE }); m.wall([a0 + 0.2, -12.1], [a1 - 0.2, -12.1], 3.6, 4.6, "empireRail"); m.cap(rect(a0, F, a1, -4.5), 0.02, "paving");
  for (const [r, top] of [[L, H], [R, H], [M, H], [E, H]]) { const o = inset(r, -0.25); for (const [h, t] of [[3.35, 0.28], [top - 0.35, 0.45]]) m.ring(o, h, h + t, PALE, (i) => (r === M && i % 2 ? null : {})), m.cap(o, h + t, PALE); }
  for (const r of [L, R]) { // 흰 박공의 검은 테와 둥근 창
    const [p, q] = [r[0], r[1]], c = (p[0] + q[0]) / 2, b = p[1] - 0.12; for (const [x, k] of [[p[0] - 0.7, 1], [q[0] + 0.7, 1]]) m.rod([x, b - 0.6, H - 0.7], [c, b - 0.6, H + 6.6], 0.24, DUSK, { sides: 4 }); m.wall([p[0] - 0.4, b - 0.1], [q[0] + 0.4, b - 0.1], H - 0.1, H + 0.3, DUSK);
    for (const [x, w, low, sp, rise] of [[c, 1.45, H + 0.7, H + 2.6, 1.35], [c - 2.7, 0.62, H + 0.7, H + 1.9, 0.6], [c + 2.7, 0.62, H + 0.7, H + 1.9, 0.6]]) { m.plate(archway(x, w + 0.28, low - 0.2, sp, rise + 0.3).map(([a, h]) => [a, b, h]), DUSK); m.plate(archway(x, w, low, sp, rise).map(([a, h]) => [a, b - 0.05, h]), "dbHyArch"); }
  }
  for (const k of [-21.3, -17.7, -14, 8.2, 11.8, 15.5]) { const b = -4.2, h = H + 0.55, e = 1.15; m.plate([[k - e, b, h], [k + e, b, h], [k, b, h + 1.5]], PALE); m.plate([[k - 0.62, b - 0.06, h + 0.16], [k + 0.62, b - 0.06, h + 0.16], [k, b - 0.06, h + 1.05]], DUSK); m.plate([[k - e, b + 2.2, h + 1.45], [k - e, b, h], [k, b, h + 1.5], [k, b + 2.4, h + 1.6]], LEAFROOF); m.plate([[k + e, b, h], [k + e, b + 2.2, h + 1.45], [k, b + 2.4, h + 1.6], [k, b, h + 1.5]], LEAFROOF); }
  { const a = 2.2 + C - 12, b = -1.6; m.box(a, b, 1.7, 1.2, H + 1, H + 4.6, S); m.box(a, b, 2, 1.5, H + 4.6, H + 4.9, PALE); }
  // 엎드린 사자
  { const a = -3.8, b = -39.4, h = m.foot(a, b), T = paint("#8F8A7D"); m.box(a, b, 4.4, 2, h - 0.5, h + 2.1, S, { roof: PALE }); m.box(a, b, 4.8, 2.4, h + 2.1, h + 2.35, PALE); const z = h + 2.35; m.rod([a - 1.5, b, z + 0.65], [a + 0.9, b, z + 0.85], 0.6, T, { sides: 9 }); m.lathe(a + 1.3, b, [[0.05, z + 0.7], [0.72, z + 1.1], [0.78, z + 1.6], [0.5, z + 2.05], [0.03, z + 2.2]], T, { n: 10, smooth: true }); m.rod([a + 1.5, b, z + 1.45], [a + 2.15, b, z + 1.35], 0.34, T, { sides: 7 }); for (const s of [-0.42, 0.42]) { m.rod([a + 0.7, b + s, z + 0.2], [a + 2.2, b + s, z + 0.17], 0.18, T, { sides: 6 }); m.rod([a - 1.6, b + s * 1.4, z + 0.3], [a - 0.5, b + s * 1.5, z + 0.22], 0.26, T, { sides: 6 }); } m.rod([a - 2, b, z + 0.5], [a - 2.1, b + 0.9, z + 0.15], 0.1, T, { sides: 5 }); }
  if (!m.lod) { for (const a of [a0 + 2, C, a1 - 2]) m.pool(a, -9, 7, 1); m.plate([[C - 5.4, F - 0.08, H + 1.35], [C + 5.4, F - 0.08, H + 1.35], [C, F - 0.08, H + 3.7]], paint("#A9A598")); m.wash([a0, -4.6], [a1, -4.6], 4, 13, "warm", { power: 0.5 }); for (const [a, b, t] of [[-26, -16.5, 6], [18, -17, 7], [27, -18, 7.5], [-17, -16.5, 3.4], [10, -16.8, 5]]) m.tree(a, b, t, 3); }
}

// ── 한양대학교 본관: 돌 아치의 두 층 단, 흰 벽과 옥빛 유리의 위층, 가운데에 구리 종모양 지붕을 인 돌탑 ──
export function hynew(m) {
  put(m, 4460.3, 5584.3, -19.37, 76, 30); level(m, 0, -36); const U = 4.7, S = "dbHyStone", P = "dbHyPale", H = 27.9, foot = [[-40.2, -14.7], [39.8, -14.7], [39.8, -2.8], [36.2, -2.8], [36.2, 11], [-36.6, 11], [-36.6, -2.8], [-40.2, -2.8]];
  if (near(m)) stairs(m, -9, 8.6, -23.5, -35, U, { cheek: 0.9 }); m.base += U; const yard = rect(-41, -23.5, 41, -12); m.ring(yard, -7, 0, S); m.cap(yard, 0, "paving"); if (near(m)) m.deck(yard, 0);
  m.ring(foot, -7, 0, S); m.ring(foot, 0, 9.8, S, (i) => (i ? {} : { skin: "dbHyBase" })); m.cap(foot, 9.2, "deckRoof"); m.solid(foot, 9.8);
  const mid = rect(-36.6, -11.6, 36.2, 11), up = rect(-31, -11.6, 30.6, 11), head = rect(-30, -10, 29.6, 10); m.ring(mid, 9.2, 16.9, P); m.cap(mid, 16.4, "roof"); m.ring(up, 16.4, 20.5, P, { v: 0.5 }); m.cap(up, 20, "roof"); m.ring(head, 20, H, "dbHyTeal"); m.cap(head, H - 0.8, "roof"); m.solid(mid, H); mass(m, rect(-18.7, 11, 18.2, 22.2), 0, 24, P, { roof: "roof" });
  // 돌탑: 가운데의 긴 유리, 종루, 구리 지붕, 뾰족탑
  const box = (r, a, b) => rect(-0.2 - r, b - r, -0.2 + r, b + r), B = -11.2, t = box(5.4, 0, B); m.ring(t, 0, 31, S); m.solid(t, 40); m.wall([-3, -16.7], [2.6, -16.7], 11.4, 29, "dbHyTeal"); m.cap(t, 31, PALE); m.ring(box(4.1, 0, B), 31, 36.6, S); m.cap(box(4.1, 0, B), 36.6, PALE); m.ring(box(3.3, 0, B), 36.6, 40.6, S);
  const roof = [[5.6, 40.6], [5.5, 41], [4.9, 41.7], [4.5, 43.4], [3.6, 45], [1.5, 45.9]]; for (let i = 0; i + 1 < roof.length; i++) for (let k = 0; k < 4; k++) { const [r, h] = roof[i], [q, g] = roof[i + 1], x = box(r * 0.78, 0, B), y = box(q * 0.78, 0, B); m.plate([[...x[k], h], [...x[(k + 1) % 4], h], [...y[(k + 1) % 4], g], [...y[k], g]], COPPER); } m.cap(box(4.37, 0, B), 40.6, COPPER, { down: true });
  m.lathe(-0.2, B, [[1.25, 45.9], [1.25, 46.3], [0.8, 46.3], [0.8, 48.2], [1.3, 48.3], [1, 49.2], [0.12, 50]], COPPER, { n: 8 }); if (near(m)) m.rod([-0.2, B, 50], [-0.2, B, 54], 0.07, DUSK, { sides: 4 });
  // 차 대는 돌 현관
  const F = -22.2, porch = rect(-8.2, F, 7.8, -14.7); m.cap(porch, 11, "deckRoof"); m.cap(porch, 8.9, PALE, { down: true, dim: 0.3 }); const span = (a0, a1, b, spring, crown, top) => m.plate([[a0, b, spring], ...Array.from({ length: 9 }, (_, i) => [a0 + ((a1 - a0) * (i + 0.5)) / 9, b, spring + (crown - spring) * Math.sin(((i + 0.5) / 9) * Math.PI) ** 0.7]), [a1, b, spring], [a1, b, top], [a0, b, top]], S);
  for (const [x, y] of [[-8.2, -5.7], [5.3, 7.8]]) m.prism(rect(x, F, y, F + 2.2), -3, 11, S); span(-5.7, 5.3, F, 5.4, 9.3, 11); m.wall([7.8, F + 2.2], [7.8, -14.7], 6.4, 11, S); m.wall([-8.2, -14.7], [-8.2, F + 2.2], 6.4, 11, S); m.solid(rect(-8.2, F, -5.7, F + 2.2), 11); m.solid(rect(5.3, F, 7.8, F + 2.2), 11);
  if (!near(m)) return;
  m.wall([-8.2, -14.9], [7.8, -14.9], 0, 5.6, "dbHyDoor"); m.ring(inset(porch, -0.2), 10.7, 11.3, PALE); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const c = -0.2 + s * (12 + i * 8.05); for (const e of [-4.02, 4.02]) if (i || e * s > 0) m.box(c + e, -15, 1.5, 0.9, -1, 9.8, S); span(c - 3.3, c + 3.3, -15.1, 6.6, 8.4, 9.8); } { const c = inset(foot, -0.5); m.ring(c, 9.6, 10.1, PALE); m.cap(c, 9.6, PALE, { down: true }); }
  for (const [r, h, t] of [[5.8, 30.6, 0.7], [5.6, 10.8, 0.5], [4.5, 36.2, 0.6], [3.7, 40.1, 0.5]]) { const x = box(r, 0, B); m.prism(x, h, h + t, PALE, PALE, { under: PALE }); } for (const h of [32, 37]) { const low = h === 32, r = low ? 4.16 : 3.36; for (const s of [0, 1]) { const pts = archway(-0.2, low ? 0.95 : 1.05, h + 0.3, h + (low ? 2.4 : 2), 0.95).map(([a, k]) => (s ? [-0.2 - r, B - a - 0.2, k] : [a, B - r, k])); m.plate(pts, low ? TEALGLASS : DUSK); if (s) m.plate(pts.map(([a, b, k]) => [-0.4 - a, b, k]).reverse(), low ? TEALGLASS : DUSK); } }
  if (!m.lod) for (let i = 0; i < 15; i++) { const a = -28.9 + i * 4.1; if (Math.abs(a + 0.2) < 6) continue; m.plate([[a - 1.35, -11.95, 19.75], [a + 1.35, -11.95, 19.75], [a, -11.95, 20.45]], PALE); m.box(a, -11.8, 2.8, 0.35, 19.6, 19.78, PALE); }
  m.sign("한양대학교", 22, -10.2, H - 1.7, -90, 1.6, { ink: "#E8E6DE", glow: 2.6, most: 9 }); if (!m.lod) { for (const a of [-4, 4, -20, 20]) m.pool(a, -19, 9, 0.9); m.wash([-5.6, -16.6], [5.2, -16.6], 11, 30, "warm", { power: 0.4 }); }
}

// ── 한양대학교병원: 흰 가로띠의 긴 본관과 ㄱ자로 붙은 낮은 날개, 끝벽을 지그재그로 오르는 바깥 계단, 동관 ──
export function hyhosp(m) {
  put(m, 4421.8, 5915.5, -88.93, 60, 30); level(m, 22, 46); const B = "dbHhBand", S = "dbHhStone", E = "dbHhEnd", P = 7.6, H = 55.5, A = rect(-41.5, -25.6, 25, -5), W = rect(-12.5, -5, 4.5, 42.8), stair = rect(-13, 34, 5, 43.3);
  const pod = [[-41.5, -25.6], [31, -25.6], [38.7, -19], [38.7, 9], [31, 17.5], [31, 25.5], [5, 25.5], [5, -5], [-41.5, -5]]; m.ring(pod, -9, 0, S); m.ring(pod, 0, P, S); m.cap(pod, P - 0.8, "deckRoof"); m.solid(pod, P);
  m.ring(A, P - 0.8, H, B, (i) => (i % 2 ? { skin: E } : {})); m.ring(A, H, H + 3.4, E); m.cap(A, H + 2.4, "roofGreen"); m.solid(A, H + 3); m.ring(W, -9, 0, S); m.ring(W, 0, 43, B, (i) => (i === 3 ? null : i === 2 ? {} : {})); m.cap(W, 42.2, "roofGreen"); m.solid(W, 43); m.ring(stair, -9, 46, E); m.cap(stair, 45.2, "roof");
  // 뒤로 이어진 채와 동관
  m.ring(rect(-31, -5, -12.5, 56), -12, 0, S); mass(m, rect(-31, -5, -12.5, 56), 0, 25, B, { roof: "deckRoof" }); const Q = rect(-72, 56, -1, 74); m.ring(Q, -22, 0, S); m.ring(Q, 0, 42, B, (i) => (i % 2 ? { skin: E } : {})); m.cap(Q, 41, "roofGreen"); m.solid(Q, 42); m.ring(rect(-1, 50, 14, 78), -14, 0, S); mass(m, rect(-1, 50, 14, 78), 0, 11, S, { roof: "deckRoof" });
  if (!near(m)) return;
  m.ring([...A].reverse(), H + 2.4, H + 3.4, E); m.ring([...W].reverse(), 42.2, 43, E); m.ring([...Q].reverse(), 41, 42, E); helipad(m, -16, -15, H + 4, 6.6); plant(m, H + 2.4, [[-34, -15, 10, 14, 4.4, E], [10, -15, 14, 11, 4, E], [0, -15, 5, 13, 2.4, "louver"]]); plant(m, 41, [[-60, 65, 12, 11, 4, E], [-30, 65, 22, 9, 3, "louver"]]); plant(m, 24, [[-22, 20, 8, 30, 3, "louver"]]); m.box(17, 5, 14, 16, P - 0.8, P + 3.4, "hallGlass", { roof: "roof" });
  // 끝벽의 바깥 계단
  if (!m.lod) { const a = 25; for (let i = 0; i < 13; i++) { const h = P + i * 3.68, x0 = -21.8, x1 = -14.6, up = i % 2; m.box(a + 0.9, (x0 + x1) / 2 - (up ? 3.6 : -3.6), 1.9, 2.2, h + 3.5, h + 3.68, STEEL, { under: STEEL }); m.wall([a + 1.9, x0 - 1.1 + (up ? 0 : 7.2)], [a + 1.9, x0 + 1.1 + (up ? 0 : 7.2)], h + 3.68, h + 4.6, STEEL); for (const d of [0.35, 1.75]) m.plate([[a + d, up ? x1 : x0, h], [a + d, up ? x0 : x1, h + 3.68], [a + d, up ? x0 : x1, h + 4.3], [a + d, up ? x1 : x0, h + 0.6]], STEEL, { both: true }); m.plate([[a + 0.35, up ? x1 : x0, h], [a + 1.75, up ? x1 : x0, h], [a + 1.75, up ? x0 : x1, h + 3.68], [a + 0.35, up ? x0 : x1, h + 3.68]], STEEL, { both: true }); } }
  for (let i = 0; i < 9; i++) for (const s of [0, 1]) m.box(s ? 5.1 : -13.1, 38.6, 0.3, 2.2, P + i * 3.68 + 1.4, P + i * 3.68 + 2.9, "dark");
  // 들머리의 차양과 글자
  awning(m, [14.2, 52], [14.2, 76], 7, 5.2, { thick: 0.7, skin: WHITE, posts: 4 }); m.wall([14.1, 55], [14.1, 73], 0, 4.8, "dbKhDoor"); awning(m, [31.1, 18], [31.1, 25], 5, 4.2, { thick: 0.5, skin: WHITE, posts: 2 });
  m.sign("한양대학교병원", 4, -4.8, H + 1.6, 90, 2.9, { ink: "#26477F", glow: 3, most: 25 }); m.sign("한양대학교병원", 5.3, 38.6, 44, 0, 1.4, { ink: "#26477F", glow: 2.4, most: 8.6 }); m.sign("한양대학교병원", 14.3, 64, 8.4, 0, 1.2, { ink: "#26477F", glow: 2.2, most: 9 }); m.spot([24, -15, H + 4], "red", { size: 2, blink: 2.3 }); if (!m.lod) for (const b of [32, 52, 66]) m.pool(24, b, 10, 0.8);
}

// ── 서울시립대학교 100주년기념관: 창 없는 붉은 벽돌 덩어리(가동), 허공에 내민 회색 돌 상자와 햇빛판(나동), 뒤의 다동 ──
const CONC = paint("#A5A298"), BRICK = "dbUoBrick";
export function uoscentum(m) {
  put(m, 5446, 8645, 3.7, 40, 40); level(m, 14, -50); const P = 4.6, deckRing = [[-33, -33], [2.3, -33], [2.3, -36], [20, -36], [20, 52], [-33, 52]];
  m.ring(deckRing, -9, 0, CONC); m.ring(deckRing, 0, P, "dbUoPod"); m.cap(deckRing, P, "paving"); if (near(m)) m.deck(deckRing, P);
  // 가동
  const G = rect(-20.7, -51, 2.3, -33), T = 22; m.ring(G, -8, 0, BRICK); m.solid(G, T); m.ring(G, 7, T, BRICK, (i) => (i % 2 ? { skin: "dbUoBrickWin" } : i ? {} : { skin: "dbUoWeave" })); m.ring(inset(G, near(m) ? 0.12 : 0), 6.1, 7, CONC); m.cap(G, T - 0.9, "roof"); plant(m, T - 0.9, [[-13, -42, 11, 13, 1.5, "asanSolar"], [-3.5, -39, 7, 7, 3, "louver"]]);
  if (!near(m)) m.ring(G, 0, 6.1, BRICK);
  else { m.ring([...G].reverse(), T - 0.9, T, BRICK); m.ring(G, 0, 6.1, BRICK, (i) => (i ? {} : null)); const [p, q] = [[-20.7, -51], [-8, -51]]; m.wall(p, q, 0, 6.1, BRICK); m.wall([-13.4, -51.05], [-12.5, -51.05], 0.6, 6, "dark"); for (const [x, y] of [[-5.4, -3.2], [-1.6, 0.4]]) m.prism(rect(x, -51, y, -48.4), -1, 6.1, BRICK); m.wall([-8, -48.4], [2.3, -48.4], 0, 6.1, "dbUoHall"); m.wall([-8, -51], [-8, -48.4], 0, 6.1, BRICK); m.cap(rect(-8, -51, 2.3, -48.4), 6.1, CONC, { down: true, dim: 0.4 }); }
  // 콘크리트 차양과 글자, 유리 현관, 바깥 계단
  const roof = rect(-0.5, -52.4, 11.5, -36); m.prism(roof, 6.1, 7.1, CONC, CONC, { under: CONC }); m.box(10.9, -51.9, 0.9, 0.9, -1, 6.1, CONC); m.ring(rect(2.3, -48.6, 9.6, -36), -0.6, 6.1, "dbUoHall", (i) => (i === 3 ? null : {}));
  m.sign("100주년기념관", 6, -52.2, 8, -90, 1.45, { ink: "#5E6467", glow: 1.6, most: 10 }); if (near(m)) { m.rod([0, -51.9, 7.35], [11, -51.9, 7.35], 0.05, STEEL, { sides: 4 }); stairs(m, 12.6, 19.4, -36, -46, P, { cheek: 0.3 }); }
  // 나동: 유리 바닥층 위의 돌 상자
  const N = rect(-34, -9.3, 11.5, 5.7), L = P + 4.1, H = L + 15.6; m.ring(rect(-32, -8, 4.5, 4.6), P, L, "dbUoHall"); m.solid(rect(-32, -8, 4.5, 4.6), L); mass(m, N, L, H, "dbUoStone", { roof: "deckRoof", under: CONC, side: (i) => (i === 0 ? { skin: "dbUoStrip", u: 0 } : i === 1 ? { skin: "dbUoPanel" } : {}) });
  if (near(m)) { m.wall([-34, -9.45], [-8, -9.45], L, H - 0.4, "dbUoBack"); for (let i = 0; i < 4; i++) { const h = L + 0.9 + i * 3.9; m.plate([[-34, -11.2, h], [-8, -11.2, h], [-8, -10.3, h + 2.1], [-34, -10.3, h + 2.1]], "dbUoSolar", { both: true }); for (let k = 0; k < (m.lod ? 0 : 8); k++) m.rod([-34 + k * 3.7, -9.4, h + 1], [-34 + k * 3.7, -11.1, h], 0.07, STEEL, { sides: 4 }); m.box(-21, -10.3, 26, 1.7, h - 0.25, h - 0.12, STEEL, { under: STEEL }); } for (let i = 0; i < 4; i++) m.wall([6.6, -9.42], [8.8, -9.42], L + 1.2 + i * 3.9, L + 2.9 + i * 3.9, "dbUoOne"); for (const a of [-1, 8]) m.column(a, -8.6, 0.28, P, L, CONC); plant(m, H - 1, [[-27, -1, 11, 11, 1.7, "asanSolar"], [-17, -2, 6, 8, 2.6, "louver"]]); m.sign("나", 11.62, 2.8, H - 1.9, 0, 1.4, { ink: "#5E6467", glow: 0.6, most: 1.6 }); }
  // 다동과 옥상 뜰, 가와 나 사이의 넓은 계단
  const D = rect(8.5, 24, 23.5, 51); m.ring(rect(10, 25.5, 22, 50), P, P + 3.6, "dbUoHall"); mass(m, D, P + 3.6, 21, "dbUoPanel", { roof: "roof", under: CONC }); m.solid(D, 21); m.box(21.5, 37.5, 4, 27, -8, P + 3.6, CONC); m.sign("다", 21, 23.9, 18.8, -90, 1.6, { ink: "#5E6467", glow: 0.6, most: 1.8 });
  const hill = rect(-33, -33, -13, -9.3); m.ring(hill, P, P + 3, CONC); m.cap(hill, P + 3, "lawn"); if (near(m)) { m.deck(hill, P + 3); for (let k = 0; k < 9; k++) { const x = -13 + k * 1.15, r = rect(x, -32.8, x + 1.15, -12.2), h = P + 3 - (k + 1) * 0.3; m.cap(r, h, "gidan"); m.wall([x, -12.2], [x, -32.8], h, h + 0.3, "gidan", { flip: true }); m.deck(r, h); } plant(m, P, [[-17, 30, 22, 16, 0.25, "lawn"]]); awning(m, [19.9, -30], [19.9, 20], 0.1, P + 1, { thick: 0.08 }); m.wall([20, -30], [20, 50], P, P + 1.05, "empireRail"); m.wall([19.9, 50], [19.9, -30], P, P + 1.05, "empireRail"); }
  if (!m.lod) { for (const [a, b, h] of [[5, -46, 0], [-3, -50, 0], [4, -4, P], [15, 0, P], [15, 22, P]]) m.pool(a, b, 8, 0.8); m.wash([-20.7, -51.1], [2.3, -51.1], 7, 20, "warm", { power: 0.22 }); for (const [a, b, t] of [[-19, -57, 6], [-10, -56, 5], [16, -24, 5], [16, 12, 5]]) m.tree(a, b, t, 0, b > -40 ? P : undefined); }
}

// ── 서울시립대학교 미래관: 흰 돌의 열네 층 탑, 남쪽 끝의 비스듬한 돌 날개와 유리 띠 ──
export function uosmirae(m) {
  put(m, 5537.9, 8698.2, 3.73, 60, 30); level(m, 25, -32); const H = 56, S = "dbUoTower", T = rect(9, -22, 42, 15.8), low = rect(-56, -8, 9, 15.8);
  m.ring(low, -14, 0, CONC); mass(m, low, 0, 16, S, { side: () => ({ u: 0 }) }); m.solid(low, 16); m.ring(T, -15, 0, CONC); m.solid(T, H); m.ring(T, 0, H, S, (i) => (i === 0 ? { skin: "dbUoTeal" } : i === 1 ? { skin: "dbUoSquare" } : {})); m.cap(T, H - 1, "roof");
  for (const [x, y, k] of [[8.6, 13.4, 3.4], [22.6, 29, 5], [38, 42.4, 3.4]]) { const r = rect(x, -25.2, y, -20), top = (b) => H + k * ((-20 - b) / 5.2); r.forEach((p, i) => { const q = r[(i + 1) % 4]; m.wall(p, q, i === 2 ? H : -8, top(p[1]), "dbUoPlain", { lowB: i === 2 ? H : -8, highB: top(q[1]) }); }); m.plate(r.map((p) => [...p, top(p[1])]), CONC); }
  if (near(m)) { plant(m, H - 1, [[25, 2, 16, 14, 4.5, "dbUoPlain"], [14, 11, 6, 6, 3, "louver"]]); m.box(26, -28, 26, 7, 4.6, 5.3, CONC, { under: CONC }); for (const a of [14, 22, 30, 38]) m.column(a, -31, 0.35, -2, 4.6, CONC); m.wall([13.4, -22.1], [38, -22.1], -3, 4.6, "dbUoHall"); }
  m.sign("서울시립대학교", 8.85, 3, H - 2.4, 180, 2.2, { ink: "#3E4A55", glow: 2.6, most: 18 }); m.sign("UNIVERSITY OF SEOUL", 8.85, 3, H - 4.5, 180, 0.9, { ink: "#3E4A55", glow: 1.4, most: 17 });
}

// ── 서울시립대학교 조형관: 깊은 창의 콘크리트 집, 앞에 옥상 뜰을 얹은 낮은 채 ──
export function uosjh(m) {
  put(m, 5507.9, 8648.2, 4.66, 40, 16); level(m, -12, -28); const N = rect(-22, -1.8, 41.6, 9), G = rect(-20.4, -25, -3.6, -1.8); m.ring(N, -7, 0, CONC); mass(m, N, 0, 17.8, "dbUoGrid"); m.solid(N, 17); m.ring(G, -7, 0, CONC); mass(m, G, 0, 9.6, "dbUoGrid", { roof: "lawn" }); m.solid(G, 9.6); mass(m, rect(-18, 9, 3, 15), -5, 14, "dbUoGrid"); plant(m, 17, [[-12, 4, 9, 6, 3.4, CONC], [31, 4, 9, 7, 3.4, CONC]]); if (!m.lod) for (const [a, b] of [[-16, -20], [-8, -14], [-15, -7]]) m.tree(a, b, 3.5, 4, 9);
}

// ── 서울시립대학교 전농관: 높은 기둥 위에 창 띠를 얹은 흰 콘크리트 집과 모난 모서리 탑 ──
export function uosjn(m) {
  put(m, 5519, 8573, 0, 40, 30); level(m, -32, 0); const C = "dbUoWhite", W = rect(-26, -25, -9.3, 8), N = rect(-9.3, 0.6, 18, 13), E = rect(17, -9, 33, 18.2), H = 12;
  for (const r of [W, N, E]) { m.ring(r, -6, 0, CONC); m.solid(r, H); m.cap(r, H - 0.7, "deckRoof"); } for (const r of [N, E]) m.ring(r, 0, H, "dbUoGrid"); m.ring(W, 0, H, "dbUoGrid", (i) => (i === 3 ? null : {}));
  const n = 7, d = 33 / n; m.wall([-26, 8], [-26, -25], 7.2, H, "dbUoGrid", { v: 0 }); m.wall([-22.6, 8], [-22.6, -25], 0, 7.2, "dbUoHall"); { const s = rect(-26.6, -25, -22.6, 8); m.ring(s, -5, 0.05, CONC); m.cap(s, 0.05, "paving"); if (near(m)) m.deck(s, 0.05); } m.cap(rect(-26, -25, -22.6, 8), 7.2, C, { down: true, dim: 0.3 }); m.wall([-26, -25], [-22.6, -25], 0, 7.2, C); m.wall([-22.6, 8], [-26, 8], 0, 7.2, C);
  if (m.lod < 2) for (let i = 0; i <= n; i++) m.box(-26.2, -25 + i * d + (i ? (i === n ? -0.4 : 0) : 0.4), 0.9, 0.8, -3, H, C);
  m.prism(arc(-19, 11.6, 4.3, 22.5, 382.5, near(m) ? 8 : 6).slice(0, -1), -6, H + 2.2, C, "roof"); m.sign("전농관", -26.7, -8.5, 7.7, 180, 0.8, { ink: "#4B4F50", glow: 0.8, most: 4 }); if (!m.lod) { m.pool(-24, -8, 9, 0.8); for (const b of [-22, 6, 13]) m.tree(-31, b, 4.5, 3); }
}

// ── 서울시립대학교의 1937년 벽돌집들: 긴 경농관과 박물관. 회색 금속 박공지붕 ──
const ends = (m, a0, b0, a1, b1, h, rise, skin) => { const c = (b0 + b1) / 2; m.plate([[a1, b0, h], [a1, b1, h], [a1, c, h + rise]], skin); m.plate([[a0, b1, h], [a0, b0, h], [a0, c, h + rise]], skin); }; // 박공의 세모 벽
const TIN = paint("#7E8385", MADE.metal), CREAM = paint("#C6C2B6");
export function uosold(m) {
  const O = "dbUoOld", B = "dbUoOldWall", E = 3.7, base = m.base; put(m, 5528.2, 8502.8, -0.34, 90, 12); level(m, 0, -14); const main = rect(-54, -6.8, 54.6, 5.6);
  m.ring(main, -5, 0, B); m.ring(main, 0, E, O); m.solid(main, E + 2.5); gable(m, -54, -6.8, 54.6, 5.6, E, 3.5, TIN, { eave: 0.7 }); ends(m, -54, -6.8, 54.6, 5.6, E, 3.5, B);
  for (const [a0, a1, b0, b1] of [[-54, -45.5, -6.9, 9.2], [45.6, 54.6, -6.9, 9]]) { const r = rect(a0, 0, a1, b1); m.ring(r, -5, 0, B); m.ring(r, 0, E, O); m.solid(r, E + 2); tent(m, a0, b0, a1, b1, E, 3.2, TIN, B, 0.5, CREAM); }
  { const r = rect(-7, -7, 7, 12.2); m.ring(r, -5, 0, B); m.ring(r, 0, E + 0.8, O); m.solid(r, E + 3); tent(m, -7, -7.4, 7, 12.2, E + 0.8, 3.6, TIN, B, 0.6, CREAM); const p = rect(-4.4, -11.8, 4.4, -7); m.ring(p, -4, 0.3, B); m.cap(p, 0.3, "gidan"); if (near(m)) m.deck(p, 0.3); tent(m, -4.4, -11.8, 4.4, -6, 3.2, 2, TIN, CREAM, 0.4); if (near(m)) { for (const a of [-3.9, 3.9]) m.box(a, -11.3, 0.6, 0.6, 0, 3.2, B); m.cap(p, 3.18, CREAM, { down: true, dim: 0.2 }); m.wall([-1.7, -7.5], [1.7, -7.5], 0.3, 2.9, "door"); m.wall([-5, -7.45], [5, -7.45], 3.2, 3.4, CREAM); } }
  if (near(m)) { for (const a of [-34, -20, 20, 34]) m.box(a, -0.6, 1.1, 0.9, E + 2.5, E + 4.6, B); }
  // 박물관: 서쪽 박공에 흰 세모 지붕의 현관
  m.base = base; put(m, 5556.1, 8529, -0.56, 50, 11); level(m, -33, 0); const u = 0.9, M = rect(-24.4, -5.7, 26.8, 5.8); m.base += u; m.ring(M, -5, 0, B); m.ring(M, 0, 4.3, O, (i) => (i === 3 ? { skin: B } : {})); m.solid(M, 7); gable(m, -24.4, -5.7, 26.8, 5.8, 4.3, 3.7, TIN, { eave: 0.7 }); ends(m, -24.4, -5.7, 26.8, 5.8, 4.3, 3.7, B);
  const yard = rect(-31, -6.4, -24.4, 6); m.ring(yard, -4, 0, B); m.cap(yard, 0, "dbUoOldWall"); if (near(m)) { m.deck(yard, 0); for (let i = 1; i < 3; i++) { const r = rect(-31 - i * 0.45, -6.4, -31, 6); m.ring(r, -3, -i * 0.3, B); m.cap(r, -i * 0.3, B); m.deck(r, -i * 0.3); } }
  gable(m, -29.6, -4.4, -24.4, 3, 3.3, 2, CREAM, { eave: 0.6, wall: CREAM, thick: 0.4 }); m.cap(rect(-29.9, -5, -24.4, 3.6), 3.1, paint("#7A5B45"), { down: true });
  if (near(m)) { for (const b of [-4, 2.6]) m.lathe(-29.1, b, [[0.42, 0], [0.3, 3.1]], CREAM, { n: 8 }); m.wall([-24.5, 3], [-24.5, -4.4], 0, 3.1, CREAM); m.wall([-24.6, 0.9], [-24.6, -2.3], 0.05, 2.7, "dbUoHall"); m.wall([-24.55, 1.6], [-24.55, -1], 5, 7.4, CREAM); for (const b of [-0.4, 0.3, 1]) m.wall([-24.65, b + 0.2], [-24.65, b - 0.2], 5.3, 6.4, "dark"); m.wall([-24.5, 5.2], [-24.5, 3.9], 0.9, 2.9, "dbUoOne"); m.sign("박물관", -24.7, 0.2, 2.86, 180, 0.4, { ink: "#4A453C", glow: 0.8, most: 1.8 }); if (!m.lod) { m.pool(-29, -0.7, 7, 0.9); m.box(-30.4, -1.8, 0.4, 0.5, 0, 0.9, CREAM); } }
}

// ── 세종대학교 광개토관: ㄱ자로 꺾인 분홍빛 화강석 고층, 옥빛 창, 안쪽 모서리의 금빛 차양과 전광판 ──
export function sjtower(m) {
  put(m, 7001.5, 4874.9, -46.24, 60, 60); level(m, 13, 17); const W = "dbSjWin", S = "dbSjStone", F = 9.6, H = 64.9, T = 67.6, a0 = -27.8, a1 = 44, b0 = -19.5, b1 = 1.9, c = -6.4, e = 35.5, L = [[a0, b0], [a1, b0], [a1, b1], [c, b1], [c, e], [a0, e]];
  m.ring(L, -8, 0, S); m.solid(L, T); m.ring(L, 0, F, "dbSjBase"); m.ring(L, F, H, W, (i) => (i === 1 ? null : {})); m.wall([a1, b0], [a1, b0 + 7], F, H, "dbSjVent"); m.wall([a1, b0 + 7], [a1, b1], F, H, W); m.ring(L, H, T, S); m.cap(L, T - 1, "roof");
  const U = rect(15, b0, a1, b1), K = rect(21, b0 + 3, a1 - 3, b1 - 1.6); m.ring(U, T - 1, 71.6, S); m.cap(U, 71, "roof"); m.ring(K, 71, 75.4, S); m.cap(K, 75, "roof"); m.box(-14, 18, 10, 29, T - 1, T + 2.6, "louver", { roof: "hallRoof" }); m.cap(rect(a0 + 0.5, 2, -19.5, e - 0.5), T - 0.9, "roofGreen"); m.box(1, -9, 15, 13, T - 1, T + 3.4, S, { roof: "hallRoof" });
  // 안쪽 모서리의 들머리
  const p = [c + 9.4, b1], q = [c, b1 + 9.4], tri = [[c, b1], p, q]; m.cap(tri, F, S); m.wall(p, q, 7.8, F, S); m.wall(p, q, 0, 7.8, near(m) ? S : "dbUoHall"); m.solid(tri, F);
  if (near(m)) {
    const o = (r) => [mix(p, q, 0.12), mix(p, q, 0.88)].map(([a, b]) => [a + r * 0.707, b + r * 0.707]); m.wall(...o(0.08), 0, 3.5, "dbUoHall"); m.wall(...o(0.3), 3.7, 7.6, "led"); m.box(3.6, 11.9, 15, 11, 8.1, 9.7, STEEL, { turn: 45, under: paint("#8E7A55", MADE.metal) }); m.box(4.4, 12.7, 13.4, 9.8, 7.75, 8.1, paint("#8E7A55", MADE.metal), { turn: 45, under: paint("#8E7A55", MADE.metal) });
    for (const h of [F, H, T - 0.35]) { const r = inset(L, -0.22); m.ring(r, h - 0.35, h + 0.1, S); m.cap(r, h + 0.1, S); m.cap(r, h - 0.35, S, { down: true, dim: 0.3 }); }
  }
  m.sign("세종대학교", 32, b1 + 0.12, 68.6, 90, 2.9, { ink: "#33383B", glow: 2.6, most: 17 }); m.spot([32, -8, 76], "red", { size: 2, blink: 2.6 }); if (!m.lod) { for (const [a, b] of [[3, 11], [9, 17], [-2, 22], [18, 8]]) m.pool(a, b, 9, 0.9); for (const [a, b, t] of [[24, 8, 9], [33, 9, 8], [-1, 30, 9], [40, 13, 7]]) m.tree(a, b, t, 3); }
}

// ── 세종대학교 애지헌과 종탑: 높은 돌 종탑의 아치 종루와 갈색 뾰족지붕, 곁의 주황 기와 교회당 ──
export function sjbell(m) {
  const S = "dbSjBell", TILE = paint("#86604F"), TRIM = paint("#A69D8F"), base = m.base; put(m, 7056, 4965, 44.5, 9, 9); level(m, -7, -4);
  const sq = (r) => rect(-r, -r, r, r), n = near(m); for (const [r0, r1, h0, h1, skin] of [[4.3, 4.3, -6, 1.2, TRIM], [4, 3.6, 1.2, 35.4, S], [4.25, 4.5, 35.4, 36.9, TRIM], [3.55, 3.55, 36.9, 42.4, S], [4.1, 4.4, 42.4, 43.5, TRIM], [3.5, 3.4, 43.5, 48.4, S], [3.7, 3.9, 48.4, 49, TRIM]]) { const x = sq(r0), y = sq(r1); r0 === r1 ? m.ring(x, h0, h1, skin) : x.forEach((p, i) => { const k = (i + 1) % 4; m.plate([[...p, h0], [...x[k], h0], [...y[k], h1], [...y[i], h1]], skin); }); m.cap(y, h1, skin); if (skin === TRIM && h0 > 9) m.cap(x, h0, skin, { down: true, dim: 0.3 }); }
  sq(3.9).forEach((p, i) => m.plate([[...p, 49], [...sq(3.9)[(i + 1) % 4], 49], [0, 0, 57.4]], TILE)); if (n) m.rod([0, 0, 57], [0, 0, 59.4], 0.08, DUSK, { sides: 4 }); m.solid(sq(4), 57);
  if (n) for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, g = (a, b) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)]; for (const x of [-2.1, 0, 2.1]) { m.plate(archway(x, 0.78, 37.6, 40.5, 0.78).map(([a, h]) => [...g(a, -3.6), h]), DUSK); if (!m.lod) m.plate(archway(x, 0.98, 37.3, 40.5, 1).map(([a, h]) => [...g(a, -3.58), h]), TRIM); } m.plate(Array.from({ length: 14 }, (_, k) => { const u = (k / 14) * Math.PI * 2; return [...g(Math.cos(u) * 1.25, -3.6), 46 + Math.sin(u) * 1.25]; }), paint("#7D6757")); if (!m.lod) m.wash(g(-3.9, -4), g(3.9, -4), 6, 34, "warm", { power: 0.22 }); }
  // 교회당
  m.base = base; put(m, 7059.6, 4942.4, 44.51, 30, 15); level(m, -19, 0); const N = rect(-14.7, -7.5, 15.2, 7.6), E = 5.2; m.ring(N, -7, 0, S); m.ring(N, 0, E, "dbSjNave", (i) => (i % 2 ? { skin: S } : {})); m.solid(N, 9); gable(m, -14.7, -7.5, 15.2, 7.6, E, 5.6, TILE, { eave: 0.6 }); ends(m, -14.7, -7.5, 15.2, 7.6, E, 5.6, S);
  const X = rect(2.2, -10.4, 10.5, 10); m.ring(X, -7, 0, S); m.ring(X, 0, E, "dbSjNave"); m.solid(X, 8); tent(m, 2.2, -10.4, 10.5, 10, E, 3.8, TILE, S, 0.5, TRIM); const P = rect(-18, -3.6, -14.7, 3.6); m.ring(P, -5, 3.3, S); m.solid(P, 5); gable(m, -18, -3.6, -14.7, 3.6, 3.3, 2.6, TILE, { eave: 0.5 }); ends(m, -18, -3.6, -14.7, 3.6, 3.3, 2.6, S);
  if (n) { const disc = (r, x, skin) => m.plate(Array.from({ length: 16 }, (_, k) => { const u = (k / 16) * Math.PI * 2; return [x, -Math.cos(u) * r, 7.4 + Math.sin(u) * r]; }), skin); disc(1.55, -14.76, TRIM); disc(1.25, -14.82, "dbHyArch"); m.plate(archway(0, 1.15, 0, 2, 1).map(([b, h]) => [-18.08, -b, h]), DUSK); if (!m.lod) { m.pool(-21, 0, 7, 0.9); m.box(-14.7, 0, 0.3, 0.3, 11.2, 12.8, TRIM); m.box(-14.7, 0, 0.3, 1.2, 12, 12.25, TRIM); } }
}

// ── 세종대왕기념관: 한옥의 처마를 콘크리트로 옮긴 이층 전시관, 앞뜰의 앉은 세종대왕 동상과 기념탑 ──
const EAVE = paint("#9A9284"), SOFFIT = paint("#5D5047"), GRAN = paint("#8E8C86", MADE.stone), BRONZ = paint("#494C48", 0.05);
export function sejongmem(m) {
  put(m, 4377.8, 9378.4, 0.97, 46, 40); level(m, 2.5, -26); if (near(m)) stairs(m, -3, 8, -21, -24.4, 0.9, { cheek: 0.4 }); m.base += 0.9; const O = [[-23, -15.5], [-17.9, -15.5], [-17.9, -20.3], [17.7, -20.3], [17.7, -15.5], [23, -15.5], [23, 16.2], [13.2, 16.2], [13.2, 21], [-13.4, 21], [-13.4, 16.2], [-23, 16.2]], B = inset(O, 2.3), G = "dbSkGranite", R = "dbSkBrick", n = near(m), top = 8.8;
  m.ring(B, -7, 0, G); m.solid(B, 10); m.ring(B, 0, top, R, (i) => (i === 2 ? null : i === 1 || i === 3 ? { skin: G } : {})); const f = B[2][1], x0 = B[2][0], x1 = B[3][0], w = 11.8, glass = f + (n ? 2.6 : 0);
  for (const [p, q] of [[x0, -w], [w, x1]]) m.wall([p, f], [q, f], 0, top, G); m.wall([-w, glass], [w, glass], 0, 4.3, "dbSkHall"); m.wall([-w, f + (n ? 0.9 : 0)], [w, f + (n ? 0.9 : 0)], 4.3, top, "dbSkUp");
  // 겹처마: 갈색 처마 밑, 위로 갈수록 벌어지는 콘크리트 띠
  const mid = inset(O, 0.55), u = [mid, inset(O, 0.35), O, inset(O, 0.5)], hs = [top - 0.15, top + 0.55, top + 1.15, top + 2]; m.cap(mid, hs[0], SOFFIT, { down: true, dim: 0.15 }); for (let k = 0; k < 3; k++) u[k].forEach((p, i) => { const j = (i + 1) % O.length; m.plate([[...p, hs[k]], [...u[k][j], hs[k]], [...u[k + 1][j], hs[k + 1]], [...u[k + 1][i], hs[k + 1]]], EAVE); }); m.cap(u[3], hs[3], "deckRoof");
  if (n) {
    m.box(14, 0, 7, 8, hs[3], hs[3] + 2.6, EAVE, { roof: "roof" }); for (const [a, b] of [[17.5, -10], [-8, 12]]) m.lathe(a, b, [[0.5, hs[3]], [0.5, hs[3] + 1.5], [0.65, hs[3] + 1.5], [0.65, hs[3] + 1.9]], EAVE, { n: 10 });
    for (let i = 0; i <= 4; i++) { const a = -w + 0.4 + (i * (2 * w - 0.8)) / 4; m.column(a, f + 0.3, 0.42, 0, top, EAVE); } m.cap(rect(-w, f, w, glass), 4.3, EAVE, { down: true, dim: 0.35 }); m.wall([-w, f], [-w, glass], 0, 4.3, G, { flip: true }); m.wall([w, glass], [w, f], 0, 4.3, G, { flip: true });
    m.box(0, f - 0.55, 2 * w + 2.4, 1.5, 4.1, 4.6, EAVE, { under: SOFFIT }); m.box(0, f - 1.15, 2 * w + 2.4, 0.22, 4.6, 5.35, EAVE); if (!m.lod) { for (let a = -17; a < 17.2; a += 0.85) m.box(a, f - 0.95, 0.22, 1.7, top - 0.35, top - 0.14, SOFFIT); for (let i = 0; i < 16; i++) m.box(-w - 0.6 + i * 1.65, f - 1.3, 0.16, 0.12, 4.7, 5.25, EAVE); }
    { const s = rect(-w - 1.2, -21, w + 1.2, glass); m.ring(s, -4, 0.02, G); m.cap(s, 0.02, "paving"); m.deck(s, 0.02); }
  }
  // 서쪽의 낮은 흰 지붕채
  mass(m, rect(-34.6, -21, -27.2, 12), -3, 3.4, CONC, { roof: WHITE, lip: 0.01 });
  // 돌받침 위에 앉은 세종대왕: 오른손을 들고 왼손에 책
  const [ka, kb] = [17.6, -34.2], z0 = m.foot(ka, kb), q = 1.17, K = (a, b) => [ka + a * q, kb + b * q], N = { n: m.lod ? 7 : 18, smooth: true }, Z = z0 + 5.3, up = (h) => Z + h * q; m.box(ka, kb, 11, 10, z0 - 1.6, z0 + 0.25, G, { roof: "paving" }); m.box(ka, kb, 4.7, 4.5, z0, z0 + 0.7, GRAN); m.box(ka, kb, 4.3, 4.1, z0 + 0.7, z0 + 4.8, GRAN); m.box(ka, kb, 4.5, 4.3, z0 + 4.8, Z, GRAN, { under: GRAN }); m.solid(rect(ka - 2.2, kb - 2.1, ka + 2.2, kb + 2.1), Z + 4);
  const box = (a, b, w0, d, h, k) => m.box(...K(a, b), w0 * q, d * q, up(h), up(k), BRONZ, { under: BRONZ }), rod = (a, b, x) => m.rod([...K(a[0], a[1]), up(a[2])], [...K(b[0], b[1]), up(b[2])], x * q, BRONZ), turn = (a, b, line, o = {}) => m.lathe(...K(a, b), line.map(([x, h]) => [x * q, up(h)]), BRONZ, { ...N, ...o }), ball = (a, b, h, x, y = x) => turn(a, b, [[0.01, h - y], [x * 0.72, h - y * 0.7], [x, h], [x * 0.72, h + y * 0.7], [0.01, h + y]]), leaf = (l) => m.plate(l.map(([a, b, h]) => [...K(a, b), up(h)]), BRONZ, { both: true });
  box(0, 0.55, 2.9, 2.2, 0, 1.4); box(0, 1.45, 2.8, 0.35, 1.4, 2.9); for (const s of [1, -1]) { box(s * 1.35, 0.4, 0.28, 2.3, 1.4, 2.1); rod([s * 1.38, 1.5, 2.7], [s * 1.8, 1.4, 3.1], 0.13); ball(s * 1.86, 1.38, 3.16, 0.2); rod([s * 1.36, -0.6, 2.05], [s * 1.5, -0.95, 2.3], 0.13); ball(s * 1.52, -1, 2.35, 0.19); }
  turn(0, 0.35, [[1.15, 1.3], [1.05, 1.8], [0.86, 2.4], [0.96, 2.92], [0.78, 3.28], [0.32, 3.5], [0.25, 3.7]], { squash: 0.72 }); turn(0, -0.62, [[1.5, 0.02], [1.4, 0.45], [1.28, 1.1], [1.22, 1.5], [0.9, 1.86], [0, 1.95]], { squash: 0.76 }); for (const s of [1, -1]) { rod([s * 0.5, 0.1, 1.5], [s * 0.72, -1.12, 1.46], 0.45); ball(s * 0.72, -1.14, 1.45, 0.45); rod([s * 0.74, -1.18, 1.42], [s * 0.72, -1.36, 0.1], 0.36); ball(s * 0.88, 0.3, 2.98, 0.37); box(s * 0.5, -1.72, 0.4, 0.4, 0, 0.24); }
  rod([-0.92, 0.25, 2.95], [-1.42, -0.1, 2.4], 0.3); ball(-1.42, -0.1, 2.4, 0.33); rod([-1.42, -0.1, 2.4], [-1.6, -0.7, 3.1], 0.29); rod([-1.58, -0.66, 3], [-1.64, -0.8, 3.4], 0.13); ball(-1.65, -0.82, 3.5, 0.15, 0.26); rod([0.92, 0.25, 2.95], [1.25, -0.2, 2.2], 0.3); ball(1.25, -0.2, 2.2, 0.32); rod([1.25, -0.2, 2.2], [0.75, -0.95, 2.15], 0.29); ball(0.6, -1.05, 2.12, 0.17); leaf([[-0.5, -1.4, 2.12], [0.3, -1.5, 2.02], [0.3, -0.75, 2.42], [-0.5, -0.7, 2.52]]); leaf([[0.3, -1.5, 2.02], [1.1, -1.35, 2.15], [1.1, -0.65, 2.55], [0.3, -0.75, 2.42]]);
  ball(0, 0.15, 3.95, 0.35, 0.45); turn(0, -0.06, [[0.02, 3.15], [0.16, 3.45], [0.22, 3.72]], { squash: 0.6 }); turn(0, 0.17, [[0.01, 4.08], [0.39, 4.1], [0.39, 4.38], [0.34, 4.52], [0, 4.58]]); turn(0, 0.3, [[0.31, 4.4], [0.3, 4.86], [0, 4.98]]); for (const s of [1, -1]) leaf([[s * 0.12, 0.62, 4.45], [s * 0.4, 0.62, 4.5], [s * 0.34, 0.66, 5.02], [s * 0.12, 0.66, 4.98]]);
  // 세종성왕기념탑: 양 끝이 솟은 받침 위의 뾰족한 화강석 기둥
  { const [ta, tb] = [-24.8, -52], h = m.foot(ta, tb) + 0.45, line = [[-2.6, 3.2], [-2, 3.12], [-1.65, 2.72], [-1.2, 2.4], [1.2, 2.4], [1.65, 2.72], [2, 3.12], [2.6, 3.2]], d = 1.1; m.box(ta, tb, 9, 6.4, h - 3.4, h, GRAN); for (let i = 0; i < 7; i++) { const [x, y] = line[i], [u1, v] = line[i + 1]; m.plate([[ta + x, tb - d, h], [ta + u1, tb - d, h], [ta + u1, tb - d, h + v], [ta + x, tb - d, h + y]], GRAN); m.plate([[ta + u1, tb + d, h], [ta + x, tb + d, h], [ta + x, tb + d, h + y], [ta + u1, tb + d, h + v]], GRAN); m.plate([[ta + x, tb - d, h + y], [ta + u1, tb - d, h + v], [ta + u1, tb + d, h + v], [ta + x, tb + d, h + y]], GRAN); } for (const s of [1, -1]) m.wall([ta + s * 2.6, tb - s * d], [ta + s * 2.6, tb + s * d], h, h + 3.2, GRAN);
    const at = (x, k) => [[ta - x, tb - x, h + k], [ta + x, tb - x, h + k], [ta + x, tb + x, h + k], [ta - x, tb + x, h + k]], seg = (x, k, y, l) => { const v = at(x, k), o = at(y, l); for (let i = 0; i < 4; i++) m.plate([v[i], v[(i + 1) % 4], o[(i + 1) % 4], o[i]], GRAN); }; seg(1.15, 2.4, 1.1, 3.7); seg(1.2, 3.7, 0.55, 13); seg(0.55, 13, 0.02, 13.6); if (n) for (const [x, k, z] of [[0.52, 10, 0.86], [0.34, 10, 0.88]]) m.plate(Array.from({ length: 14 }, (_, i) => { const o = (i / 14) * Math.PI * 2; return [ta - Math.cos(o) * x, tb + z, h + k + Math.sin(o) * x]; }), x > 0.5 ? GRAN : SOFFIT); m.sign("세종성왕기념탑", ta, tb + 1.18, h + 3, 90, 0.3, { ink: "#3E3D3A", glow: 0.4, most: 2 }); m.solid(rect(ta - 2.6, tb - 1.2, ta + 2.6, tb + 1.2), h + 13); }
  if (m.lod) return;
  // 돌난간과 의자, 길가의 돌사람과 돌양
  for (const [a, b, w0, d] of [[0, -4.8, 11, 0.3], [0, 4.8, 11, 0.3], [-5.3, 0, 0.3, 9.6], [5.3, 0, 0.3, 9.6]]) m.box(ka + a, kb + b, w0, d, z0 + 0.75, z0 + 0.98, GRAN, { under: GRAN }); for (const a of [-5.3, -1.8, 1.8, 5.3]) for (const b of [-4.8, 4.8]) { const c = Math.abs(a) > 5; m.box(ka + a, kb + b, c ? 0.62 : 0.4, c ? 0.62 : 0.4, z0, z0 + (c ? 1.15 : 0.78), GRAN); if (c) m.lathe(ka + a, kb + b, [[0.24, z0 + 1.15], [0.2, z0 + 1.5], [0.02, z0 + 1.75]], GRAN, { n: 7, smooth: true }); }
  const OLD = paint("#7F776A"); for (let i = 0; i < 3; i++) { const a = 31 + i * 0.6, b = -44 + i * 7, h = m.foot(a, b); m.lathe(a, b, [[0.55, h - 0.3], [0.5, h + 0.9], [0.56, h + 1.5], [0.3, h + 1.78], [0.3, h + 2], [0.3, h + 2.2], [0.34, h + 2.25], [0.3, h + 2.55], [0, h + 2.6]], OLD, { n: 10, smooth: true }); const c = b + 3, g = m.foot(a, c); m.rod([a, c - 0.6, g + 0.75], [a, c + 0.5, g + 0.75], 0.36, OLD, { sides: 9 }); m.rod([a - 0.15, c + 0.6, g + 0.9], [a - 0.45, c + 0.75, g + 0.7], 0.2, OLD, { sides: 7 }); m.box(a, c, 0.5, 1.1, g - 0.2, g + 0.6, OLD); }
  for (const [a, b] of [[0, f - 3], [-9, f - 3], [9, f - 3], [ka, kb - 7]]) m.pool(a, b, 8, 0.9); m.wash([ka - 2.3, kb - 2.3], [ka + 2.3, kb - 2.3], z0 + 0.5, z0 + 5, "warm", { power: 0.35 });
}
