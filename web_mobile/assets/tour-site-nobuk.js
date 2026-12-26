// 서울 동북쪽 끝(도봉구, 노원구, 강북구, 성북구)의 큰 건물: 구청 둘, 북부 법원과 공소청, 로봇과학관, 서울과기대의 옛 교사, 둘리뮤지엄, 백화점들, 보화각
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { inset, mass as body, mix, out, plant, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { cornice, gable, stairs } from "./tour-site-stone.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, INK = paint("#3A3D3F");
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
// 비탈에서 건물이 뜨지 않게, 땅에 선 벽의 밑을 가장 낮은 땅 아래까지 내린다
const root = (m, ring, skin) => { let deep = 0; ring.forEach((p, i) => { for (let k = 0; k < 5; k++) deep = Math.max(deep, -m.foot(...mix(p, ring[(i + 1) % ring.length], k / 5))); }); if (deep > 0.05) m.ring(ring, -deep - 0.8, 0, skin, { blank: true }); };
const mass = (m, ring, low, high, skin, more) => { if (low === 0) root(m, ring, skin); m.solid(ring, high); return body(m, ring, low, high, skin, more); };
// 벽 p-q의 앞 off에, 벽을 따라 s0에서 s1까지, h0에서 h1까지 덧댄 판
const patch = (m, p, q, s0, s1, h0, h1, skin, off = 0.08, more) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = out(p, q, off); m.wall(shift(mix(p, q, s0 / l), d), shift(mix(p, q, s1 / l), d), h0, h1, skin, more); };

// ── 도봉구청: 화강석 격자창의 높은 탑, 모서리를 두른 하얀 격자 차양, 앞마당 양쪽의 구의회와 둥근 유리 회관 ──
export function dobongoffice(m) {
  put(m, 4690.3, 18024.3, -93.58, 40, 40); level(m, -2, -24); const G = "nbDbGrid", B = "nbDbGlass", C = "nbDbCrown", N = "nbDbStone", K = "nbDbMetal", lo = 18.6, hi = 77.1, top = 85;
  // 탑: 서쪽 앞면의 왼쪽 끝은 푸른 유리 기둥, 모서리마다 가는 유리 띠
  const T = rect(-25, 5, 4, 41); mass(m, T, 0, lo, "nbDbLow", { roof: null }); m.solid(T, top);
  m.wall([-25, 5], [-19.2, 5], lo, hi, B); m.wall([-19.2, 5], [2.8, 5], lo, hi, G); m.wall([2.8, 5], [4, 5], lo, hi, B, { n: 1 }); m.wall([4, 5], [4, 6.2], lo, hi, B, { n: 1 }); m.wall([4, 6.2], [4, 41], lo, hi, G); m.wall([4, 41], [-25, 41], lo, hi, G); m.wall([-25, 41], [-25, 5], lo, hi, G);
  const R = rect(-25, 5, 3, 40); m.wall([3, 5], [3, 40], hi, 81, "nbDbSlot"); m.wall([-16, 5], [3, 5], hi, 81, "nbDbSlot"); m.wall([-25, 5], [-16, 5], hi, top, C); m.wall([-16, 5], [3, 5], 81, top, C); m.wall([3, 5], [3, 40], 81, top, C); m.wall([3, 40], [-25, 40], hi, top, C); m.wall([-25, 40], [-25, 5], hi, top, C); m.cap(R, top - (near(m) ? 1.2 : 0), "roof"); m.box(-19, 12, 11, 12, top - 1.2, top + 3.6, C, { roof: "roof" });
  if (near(m)) {
    m.ring([...R].reverse(), top - 1.2, top, "nbDbCrown"); m.cap(T, hi, "roof");
    // 모서리를 감싸 내민 격자 차양
    const h = 78.7, w0 = -14, s1 = 38, e = 3.6; m.box((w0 + 6.8) / 2, 5 - e, 6.8 - w0, 0.5, h, h + 1.1, WHITE); m.box(6.6, (0.8 + s1) / 2, 0.5, s1 - 0.8, h, h + 1.1, WHITE); m.box((w0 + 3) / 2, 4.5, 3 - w0, 0.4, h, h + 0.7, WHITE); m.box(3.4, 21, 0.4, 33, h, h + 0.7, WHITE);
    const n = m.lod ? 4 : 10, k = m.lod ? 6 : 17; for (let i = 0; i < n; i++) m.box(w0 + 0.3 + ((3 - w0) * i) / n, 3.2, 0.45, 3.4, h + 0.1, h + 0.9, WHITE); for (let i = 0; i < k; i++) m.box(4.8, 3.2 + ((s1 - 3.5) * i) / (k - 1), 3.4, 0.45, h + 0.1, h + 0.9, WHITE);
    plant(m, top - 1.2, [[-6, 28, 12, 9, 3], [-18, 32, 6, 8, 2.4, C]]);
    m.sign("도봉구청", -7.5, 5, top - 3.1, -90, 2.6, { ink: "#2F5C93", glow: 2.8, most: 15 });
  }
  // 북쪽의 낮은 동과 구의회: 분홍빛 화강석 긴 벽, 위는 하늘이 트인 옥상 뜰
  mass(m, rect(-37.4, 5, -25, 40), 0, 12.4, "nbDbSmall", { roof: "deckRoof" }); const Q = rect(-37.4, -56, -13, 5), t1 = 12.8, t2 = 17.4; root(m, Q, N); m.solid(Q, t1); m.wall(Q[0], Q[1], 0, t2, N); m.wall(Q[2], Q[3], 0, t2, N); m.wall(Q[3], Q[0], 0, t2, N);
  m.wall(Q[1], Q[2], 0, 5.4, "nbDbGate"); m.wall(Q[1], Q[2], 5.4, 9.4, "nbDbSmall", { u: 14 }); m.wall(Q[1], Q[2], 9.4, t1, N); m.cap(Q, t1, "paving"); if (near(m)) {
    patch(m, Q[1], Q[2], 12, 60, 9.5, 12.7, "nbDbBand"); m.wall([-13, -56], [-13, -44], t1, t2, N); m.wall([-13, -44], [-13, 5], 16.4, t2, N); m.wall([-13.6, 5], [-13.6, -56], 16.4, t2, N); m.cap(rect(-13.6, -56, -13, 5), t2, N); m.cap(rect(-13.6, -44, -13, 5), 16.4, N, { down: true, dim: 0.3 }); for (let i = 0; i < 6; i++) m.box(-13.3, -36 + i * 7.4, 0.6, 0.8, t1, 16.4, N); m.wall([-13.05, -44], [-13.05, 5], t1, t1 + 1, "nbDbRail"); patch(m, Q[0], Q[1], 14.4, 16.4, 5, 13.4, "nbDbSlot");
    for (const [a, b] of [[-17, -30], [-18, -19], [-16.5, -8], [-31, -14]]) m.tree(a, b, 4.6, 4, t1); m.box(-30, -24, 10, 9, t1, t1 + 3.8, "greenhouse");
    if (!m.lod) m.sign("도봉구의회", -13, -14, 6.6, 0, 1.1, { ink: "#4A3B34", glow: 1.8, most: 8 });
  } else m.wall([-13, -56], [-13, 5], t1, t2, N);
  // 위로 벌어지는 짙은 금속 상자(본회의장)
  const d0 = rect(-37.5, -58.4, -24, -40), d1 = rect(-39, -62, -20.5, -37), z0 = 8, z1 = 19.6; d0.forEach((p, i) => { const q = d0[(i + 1) % 4], r = d1[(i + 1) % 4], s = d1[i]; m.plate([[...p, z0], [...q, z0], [...r, z1], [...s, z1]], K); }); m.cap(d0, z0, K, { down: true, dim: 0.35 }); m.ring(inset(d1, 0.5), z1, z1 + 1.3, "nbDbBand", { v: 0.4 }); m.cap(d1, z1, K); m.prism(inset(d1, -0.3), z1 + 1.3, z1 + 1.9, STEEL, "nbDbRoof", { under: STEEL }); m.ring(rect(-37, -57.5, -25, -56), 0, z0, "nbDbGate");
  // 유리 현관과 앞으로 내민 들보
  mass(m, rect(-13, -11.5, 10, 5), 0, 13, "nbDbLobby", { roof: "nbDbSky", lip: 0.5 }); if (near(m)) {
    m.prism(rect(-13, -25, 9, -24), 8.6, 11.4, C, C, { under: C }); for (const a of [-12.4, -5.4, 1.6, 8.4]) { m.box(a, -24.5, 0.9, 0.9, -1.5, 8.6, C); m.box(a, -17.7, 0.6, 12.6, 9.6, 10.8, C, { under: C }); m.posts.push([...m.at([a, -24.5]), 0.5, 8 + m.base]); } m.prism(rect(-9, -14.6, 6, -11.5), 4.2, 4.6, STEEL, STEEL, { under: WHITE }); patch(m, [-13, -11.5], [10, -11.5], 6, 16, 0, 4.1, "door"); if (!m.lod) { m.pool(-2, -16, 9, 0.9); m.pool(-2, -23, 9, 0.7); }
  }
  // 둥근 유리 회관과 그 뒤의 공연장
  const n = m.lod > 1 ? 14 : m.lod ? 22 : 40, c = [22, -15.4]; m.solid(circle(...c, 13.2, 16), 21); m.lathe(...c, [[12.6, -5], [12.6, 4.6]], "nbDbLobby", { n }); m.lathe(...c, [[13.2, 4.6], [13.2, 20.4]], "nbDbDrum", { n }); m.lathe(...c, [[12.6, 4.6], [13.2, 4.6]], STEEL, { n }); m.lathe(...c, [[13.2, 20.3], [14.6, 20.7], [14.6, 21.6], [11.6, 22.2], [11.6, 21.8], [0, 22.4]], "nbDbRoof", { n });
  if (!m.lod) for (let i = 0; i < 14; i++) { const t = ((150 + i * 15) * Math.PI) / 180; m.rod([c[0] + Math.cos(t) * 13.5, c[1] + Math.sin(t) * 13.5, -2], [c[0] + Math.cos(t) * 13.5, c[1] + Math.sin(t) * 13.5, 20.6], 0.14, STEEL, { sides: 5 }); }
  const H = [[24, -20], [46.3, -22.6], [48.4, 31.7], [46, 37], [20.5, 35.7], [20.5, -4]]; mass(m, H, 0, 17.6, N, { roof: "nbDbRoof", lip: 0.4, side: (i) => (i === 1 ? { skin: "nbDbSmall" } : null) }); if (near(m)) { for (let i = 0; i < 4; i++) m.box(34, -8 + i * 11, 26, 0.5, 17.2, 17.7, "nbDbRoof"); patch(m, H[3], H[4], 2, 24, 3, 13, "nbDbGlass"); }
  mass(m, rect(4, 5, 20.5, 29), 0, 9.6, "nbDbLobby", { roof: "deckRoof" });
  // 앞마당의 고리 조각과 이름돌, 소나무
  if (!m.lod) { const STONEISH = paint("#A9A096", MADE.stone); hoop(m, -8.6, -47, 2.4, 1.2, 2.3, 0.6, 74, STONEISH); hoop(m, -7.6, -42, 2.4, 1.45, 2.3, 0.6, 100, STONEISH); m.lathe(7, -42, [[2.7, -1], [2.2, 1.1], [0.9, 2.3], [0, 2.5]], paint("#77736B", MADE.stone), { n: 7, squash: 0.35 }); m.box(6, -40, 14, 7, -1, 0.35, N, { roof: "lawn" }); }
  for (const [a, b, h] of [[2, -39, 9], [9, -37.5, 10], [13, -43, 8.5], [-1.5, -43, 7.5]]) m.tree(a, b, h, 3); m.wash([-19, 5], [2.8, 5], lo, 40, "white", { power: 0.16 });
}
// 세워 놓은 고리: 바깥 반지름 r, 안 반지름 q, 가운데 높이 h, 두께 w, 고리면이 보는 쪽 face(도)
function hoop(m, a, b, r, q, h, w, face, skin, n = 16) {
  const t = (face * Math.PI) / 180, N = [Math.cos(t), Math.sin(t)], S = [-N[1], N[0]], at = (k, R, o) => { const u = (k / n) * Math.PI * 2; return [a + S[0] * Math.cos(u) * R + N[0] * o, b + S[1] * Math.cos(u) * R + N[1] * o, h + Math.sin(u) * R]; }, e = w / 2;
  for (let k = 0; k < n; k++) { m.plate([at(k, q, e), at(k, r, e), at(k + 1, r, e), at(k + 1, q, e)], skin); m.plate([at(k + 1, q, -e), at(k + 1, r, -e), at(k, r, -e), at(k, q, -e)], skin); m.plate([at(k, r, e), at(k, r, -e), at(k + 1, r, -e), at(k + 1, r, e)], skin); m.plate([at(k, q, -e), at(k, q, e), at(k + 1, q, e), at(k + 1, q, -e)], skin); }
}

// ── 노원구청: 크림빛 타일에 갈색 창띠가 층마다 가로지르는 긴 본관과, 검은 돌출창을 단 남쪽 별관 두 채 ──
export function nowonoffice(m) {
  put(m, 5512.2, 16426.2, 15.82, 30, 30); level(m, 6, -24); const W = "nbNwBand", T = "nbNwTile", D = "nbNwGlass", TEAL = paint("#4E8478", MADE.glass), H = 37.5, body0 = 6.2, top = 33.4;
  const L = rect(-27.5, -8.1, 30.3, 15.9), front = (i) => (i % 2 ? { skin: T } : {}); mass(m, L, 0, body0, T, { roof: null }); mass(m, L, body0, top, W, { roof: null, side: front }); m.ring(L, top, H, T); m.cap(L, H - 1.4, "roofGreen"); m.solid(L, H); if (near(m)) {
    m.ring([...L].reverse(), H - 1.4, H, T); m.prism(inset(L, -0.25), top - 0.1, top + 0.35, T, T, { under: T }); m.cap(rect(-27.5, -8, -16, 15.8), H - 0.1, "roof"); m.box(-20, 4, 11, 13, H - 1.4, H + 3.4, T, { roof: "roof" }); plant(m, H - 1.4, [[4, 10, 20, 8, 2.8, "greenhouse"], [0, -1, 26, 3.4, 1.4, "asanSolar"], [21, 11, 8, 6, 3, T]]);
    m.box(4, -8.5, 40, 0.8, 20.1, 21.3, "asanSolar"); m.wall([30.35, 1], [30.35, 4.5], 8, 32, "nbNwSlit"); // 층을 가로지르는 태양광 판과 옆벽의 가는 창
    m.sign("노원구청", -5, -8.1, H - 3.5, -90, 2.6, { ink: "#2D559B", glow: 2.8, most: 12 }); m.sign("노원구의회", 15.5, -8.1, H - 3.3, -90, 2.2, { ink: "#2D559B", glow: 2.4, most: 12 });
  }
  // 앞으로 내민 유리 로비와 하얀 처마
  const F = rect(-28, -17.9, 18.2, -8.1); mass(m, F, 0, 5.6, "nbDbLobby", { roof: "nbDbSky", lip: 0 }); if (near(m)) { m.prism(rect(-28, -19.6, 19.5, -17.3), 5, 6.4, WHITE, WHITE, { under: WHITE }); for (let i = 0; i < 7; i++) m.column(-3 + i * 3.6, -19.2, 0.16, -1.5, 5, STEEL); m.cap(rect(-5, -17, 5, -9), 5.75, "deckRoof"); patch(m, F[0], F[1], 26, 35, 0, 3.6, "door"); if (!m.lod) { m.pool(3, -23, 10, 0.9); m.pool(14, -23, 9, 0.7); } }
  // 별관: 북쪽 낮은 동에는 돌출창 넷, 남쪽 동은 큰 유리면, 그 사이는 유리 틈
  const N = rect(-26.8, -46.5, -6, -18), U = rect(-26.9, -79.1, -6, -58), G = rect(-25.4, -58, -7.8, -46.5); mass(m, N, 0, 13.6, T, { roof: "nbNwRoof", lip: 0.8 }); mass(m, G, 0, 15, D, { roof: null }); m.cap(G, 15, "nbDbSky"); mass(m, U, 0, 17.5, T, { roof: "nbDbRoof", lip: 0.6 });
  if (near(m)) {
    for (let i = 0; i < 4; i++) m.box(-5.5, -39.5 + i * 5.2, 1.5, 2.5, 4.9, 11.2, D, { roof: INK, under: INK }); patch(m, U[1], U[2], 2.2, 8.4, 3.6, 13.2, D); patch(m, U[1], U[2], 11.8, 14, 3.6, 14.6, D); for (const s of [3, 7.2, 11.6]) patch(m, U[1], U[2], s, s + 1.5, 14.8, 16.3, D);
    patch(m, U[0], U[1], 2, 18.9, 5.4, 13.4, D); patch(m, U[0], U[1], 1.6, 19.3, 0, 3.6, D); m.prism(rect(-7.8, -76, -4.2, -20), 3.5, 3.85, TEAL, TEAL, { under: TEAL }); if (!m.lod) for (let i = 0; i < 8; i++) m.rod([-4.5, -75 + i * 7.6, -4], [-4.5, -75 + i * 7.6, 3.5], 0.1, STEEL, { sides: 5 }); patch(m, U[1], G[2], 0, 32, 0, 3.4, D, 0.06);
    for (let i = 0; i < 4; i++) m.box(-16.5, -76 + i * 4.6, 19, 1.5, 16.9, 18.4, "nbDbRoof", { roof: "nbDbSky" }); if (!m.lod) m.pool(-3, -30, 9, 0.7);
  }
}

// ── 롯데백화점 노원점: 노원역 네거리로 둥글게 휜 유리 모서리와 흰 판을 두른 큰 덩어리, 뒤에는 다리로 이은 주차 건물과 둥근 램프 ──
export function lottenowon(m) {
  put(m, 5929.1, 16502.2, 16.43, 60, 70); level(m, -22, -46); const P = "nbLnPanel", G = "nbLnGlass", V = "nbLnVoid", H = 60, top = 64.6, n = m.lod > 1 ? 5 : m.lod ? 8 : 16;
  const bow = Array.from({ length: n + 1 }, (_, i) => { const t = ((180 + (90 * i) / n) * Math.PI) / 180; return [-9 + Math.cos(t) * 26, -14 + Math.sin(t) * 26]; }), ring = [...bow, [33, -40], [33, 21.5], [32, 21.5], [32, 37], [-35.2, 37]], k = bow.length;
  root(m, ring, P); m.solid(ring, top); m.bend(bow, 0, 5.6, "nbLnShop"); m.bend(bow, 5.6, H, G); m.wall(ring[k - 1], ring[k], 0, 5.6, "nbLnShop"); for (let i = k - 1; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]) > 5; if (i > k - 1) m.wall(p, q, 0, 5.6, long ? "nbLnShop" : P); m.wall(p, q, 5.6, H, P); m.wall(p, q, H, top, V); } m.bend(bow, H, top, V);
  m.cap(ring, H, "roofGreen"); if (near(m)) {
    // 뚫린 난간 띠의 안쪽 면, 층을 긋는 흰 줄
    [...ring].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % r.length], H, top, V)); m.cap(ring, top, WHITE, { holes: [inset(ring, 0.7)] });
    for (const h of [5.4, 58.9]) m.bend(bow.map(([a, b]) => [-9 + (a + 9) * 1.03, -14 + (b + 14) * 1.03]), h, h + 1.2, WHITE);
    // 남쪽: 유리 띠와 층마다 하나씩 뚫린 갈색 창, 동쪽: 짙은 유리 띠와 층마다 뚫린 창 한 줄, 북쪽 끝의 푸른 가로살 띠
    const S0 = ring[k - 1], S1 = ring[k], E0 = ring[k], E1 = ring[k + 1], W0 = ring.at(-1), W1 = ring[0]; patch(m, S0, S1, 0, 9, 5.6, 52, G); for (let i = 0; i < 5; i++) patch(m, S0, S1, 15, 19.5, 19 + i * 6.4, 23 + i * 6.4, "nbLnBrown"); const E2 = ring[k + 2], E3 = ring[k + 3]; patch(m, E0, E1, 24.2, 28.4, 54.6, 58.6, "nbLnBrown"); patch(m, E0, E1, 23, 43, 43.2, 47.4, "nbLnBrown"); patch(m, E0, E1, 47, 54.4, 5.6, H, "nbLnDeep"); for (let i = 0; i < 9; i++) patch(m, E2, E3, 3.6, 5.8, 8 + i * 5.9, 11.2 + i * 5.9, "nbLnBrown"); patch(m, E2, E3, 8.6, 15.4, 5.6, 63.4, "nbLnBlue"); patch(m, W0, W1, 4, 11, 8, 54, G); patch(m, W0, W1, 38, 49, 8, 54, "nbLnSlits"); patch(m, ring[k + 3], W0, 6, 60, 44.5, 48.6, "nbLnBrown");
    plant(m, H, [[-6, 6, 38, 30, 1.6, "asanSolar"], [19, 27, 20, 14, 7, P], [-24, 28, 16, 12, 5.6, P], [22, -28, 14, 10, 4.4], [-28, 4, 6, 20, 4, P]]);
    m.sign("LOTTE", -27.9, -32.9, 52.6, -135, 5.4, { ink: "#C8313B", glow: 3, most: 26, out: 1.2 }); m.sign("롯데백화점", 11, -40, 53.4, -90, 3.6, { ink: "#C8313B", glow: 2.8, most: 26 });
    m.prism([[-37.6, -10], [-35, -10], ...bow.slice(1, -1).map(([a, b]) => [a, b]), [-4, -40], [-4, -43], ...[...bow.slice(1, -1)].reverse().map(([a, b]) => [-9 + (a + 9) * 1.12, -14 + (b + 14) * 1.12])], 5.2, 5.9, STEEL, STEEL, { under: WHITE }); if (!m.lod) for (const [a, b] of [[-31, -36], [-18, -43], [8, -43], [24, -43]]) m.pool(a, b, 9, 0.9);
  }
  // 동쪽의 주차 건물: 옥상 뜰과 북쪽의 하얀 원통 램프
  const K = rect(54.6, -13, 89.5, 67); mass(m, K, 0, 24.6, "nbLnPark", { roof: "nbNwRoof" }); m.lathe(76, 60, [[7.6, -2], [7.6, 31]], WHITE, { n: m.lod ? 14 : 28 }); m.cap(circle(76, 60, 7.6, 20), 30, "nbNwRoof"); m.solid(circle(76, 60, 7.6, 14), 30); if (near(m)) { m.box(44, 0, 23, 6, 14, 18.6, G, { roof: "nbDbRoof", under: STEEL }); for (const [a, b] of [[62, 6], [70, 20], [63, 34], [80, 12], [74, 38]]) m.tree(a, b, 4.2, 4, 23.6); }
}

// ── 서울북부지방법원: 아이보리 돌의 높은 판이 남북으로 서고, 세로살을 두른 남쪽 동과 낮은 동들이 허리를 지른다 ──
export function bukbucourt(m) {
  put(m, 4692.2, 18988, -9.15, 60, 60); level(m, 10, -43); const G = "nbCoGrid", V = "nbCoFin", N = "nbCoStone", lo = 8.8, hi = 57.2, top = 60.8, S = rect(-0.2, -36, 20.5, 33);
  const [S0, S1] = S; mass(m, S, 0, lo, "nbCoBase", { roof: null }); mass(m, S, lo, hi, G, { roof: null, side: (i) => (i % 2 ? null : { skin: N }) }); m.ring(S, hi, top, N); m.cap(S, top - 2.4, "roofGreen"); m.solid(S, top);
  // 남쪽 끝벽: 한가운데 세로로 선 유리 틈과 법원의 둥근 표
  patch(m, S0, S1, 7.6, 13.1, 0, 52.8, "nbCoGlass"); patch(m, S[2], S[3], 7.6, 13.1, lo, 52.8, "nbCoGlass"); if (near(m)) {
    m.ring([...S].reverse(), top - 2.4, top, N); for (const a of [7.2, 13.5]) m.box(a, -36.3, 0.7, 0.9, 0, 54, N); m.box(10.35, -36.3, 7, 0.9, 52.8, 54, N, { under: N }); m.box(8.6, -1, 0.6, 67, top - 2.4, top, N); for (let i = 0; i < 9; i++) m.box(4.2, -31 + i * 7.6, 8.4, 0.6, top - 0.8, top, N); plant(m, top - 2.4, [[14.5, 2, 9, 20, 4.2, N], [4, 12, 6, 16, 1.6, "asanSolar"], [14.5, -22, 8, 9, 2.6]]);
    if (!m.lod) hoop(m, 10.35, -36.3, 1.75, 1.05, 57, 0.3, -90, paint("#8C7443", MADE.metal), 18); m.prism(inset(S, -0.3), hi - 0.35, hi + 0.25, N, N, { under: N });
  }
  // 허리의 낮은 동들
  const W = rect(-61.7, -36.5, -0.2, -14.7), L = rect(-41.6, 17, -0.2, 32.6), E = [[20.5, 10], [57.3, 11], [57.3, 32.6], [20.5, 32.6]]; mass(m, W, 0, 7.6, "nbCoBase", { roof: null }); mass(m, W, 7.6, 33.6, V, { roof: null, side: (i) => (i === 3 ? { skin: N } : null) }); m.ring(W, 33.6, 35.2, N); m.cap(W, 33.9, "roofGreen"); m.solid(W, 35);
  mass(m, L, 0, 26.4, G, { roof: "roofGreen", side: (i) => (i === 3 ? { skin: N } : null) }); mass(m, E, 0, 22, G, { roof: "roofGreen", side: (i) => (i === 1 ? { skin: N } : null) });
  if (near(m)) {
    m.ring([...W].reverse(), 33.9, 35.2, N); m.box(-26, -25, 17, 14, 33.9, 37.4, N, { roof: "deckRoof" }); plant(m, 33.9, [[-45, -25, 7, 18, 2.2, "louver"]]); patch(m, W[3], W[0], 9, 13, 7.6, 32, "nbCoGlass"); m.box(-38, 25, 5, 15, 25.4, 27.6, N, { roof: "roof" }); m.prism([[57.3, 27], [69, 30.4], [57.3, 32.6]], 21.2, 22, N, N, { under: N }); m.box(66.4, 30.2, 0.9, 0.9, -3, 21.2, N);
    // 현관의 넓은 차양과 굵은 기둥
    m.prism(rect(-1.6, -45, 22, -36), 7.6, 8.9, N, N, { under: WHITE }); for (const a of [-0.6, 6.7, 14, 21]) { m.box(a, -44, 1.1, 1.1, -2.5, 7.6, N); m.posts.push([...m.at([a, -44]), 0.7, 7.6 + m.base]); } patch(m, S0, S1, 1, 19.6, 0, 6.6, "nbDbLobby", 0.14); m.sign("서울북부지방법원", 10.2, -45, 7.75, -90, 1.05, { ink: "#4C4334", glow: 2.2, most: 11 }); if (!m.lod) { m.pool(3, -41, 8, 0.9); m.pool(17, -41, 8, 0.9); m.box(10, -44, 27, 18, -3, 0.02, "paving"); }
    m.wash([0, -36.1], [7, -36.1], 9, 34, "warm", { power: 0.16 }); m.wash([13.5, -36.1], [20.4, -36.1], 9, 34, "warm", { power: 0.16 });
  }
}

// ── 서울북부지방공소청(옛 검찰청): 잿빛 돌과 유리의 얇고 높은 판, 남쪽의 기단에는 하얀 옥상 격자, 모서리에 둥근 유리 계단탑 ──
export function bukbuprosec(m) {
  put(m, 4611.9, 18867.1, -8.99, 60, 60); level(m, 40, -30); const G = "nbPrGrid", C = "nbPrGlass", N = "nbPrStone", hi = 61, top = 64.8, T = rect(-16, -12.5, 2.6, 56);
  mass(m, T, 0, 8.4, N, { roof: null }); mass(m, T, 8.4, hi, G, { roof: null, side: (i) => (i === 2 ? { skin: N } : null) }); m.ring(T, hi, top, N); m.cap(T, top - 3, "roofGreen"); m.solid(T, top);
  const p = T[1], q = T[2]; patch(m, p, q, 4, 40, 8.4, hi - 1, C, 0.5); patch(m, T[3], T[0], 20, 46, 8.4, hi - 1, C, 0.3); if (near(m)) {
    for (const s of [4, 40]) m.box(2.9, -12.5 + s, 0.9, 0.9, 6, top + 1.2, N); m.box(3, 9.5, 1.3, 38, hi - 1, hi + 0.6, N, { under: N }); m.ring([...T].reverse(), top - 3, top, N); m.box(-11, 21, 6, 0.6, top - 1, top, N); for (let i = 0; i < 8; i++) m.box(-11.5, -10 + i * 4.2, 8.4, 0.5, top - 0.8, top - 0.1, WHITE); m.box(-7.3, 4.6, 0.6, 34, top - 0.9, top, N); m.box(-6, 24, 8, 21, top - 3, top + 3.8, N, { roof: "roof" }); plant(m, top - 3, [[-12, 44, 6, 14, 2.4, "louver"]]);
    m.sign("서울북부지방공소청", -6.7, -12.5, hi + 0.7, -90, 1.9, { ink: "#33475F", glow: 2.6, most: 17 });
  }
  // 남쪽 기단: 왼쪽은 하늘이 트인 격자, 오른쪽은 한 층 높은 상자
  const P = [[-25.1, -41], [43.3, -41], [43.2, -22.5], [30, -12.6], [-25, -12.4]]; mass(m, P, 0, 14.6, "nbPrBand", { roof: "nbDbRoof", lip: 0.6 }); m.box(32, -31.5, 22.6, 19.2, 14.6, 19.2, N, { roof: "nbNwRoof" }); if (near(m)) {
    const a0 = -24.6, a1 = 20.4, b0 = -40.6, b1 = -28; for (const b of [b0, (b0 + b1) / 2, b1]) m.box((a0 + a1) / 2, b, a1 - a0, 0.6, 18.3, 19.1, WHITE); for (let i = 0; i <= 10; i++) { const a = a0 + 0.3 + ((a1 - a0 - 0.6) * i) / 10; m.box(a, (b0 + b1) / 2, 0.6, b1 - b0, 18.35, 19.05, WHITE); if (i % 2 === 0) for (const b of [b0, b1]) m.box(a, b, 0.6, 0.6, 14, 18.3, WHITE); }
    m.sign("서울북부지방공소청", 43.3, -31.8, 16.2, 0, 1.25, { ink: "#33475F", glow: 2.2, most: 14 });
  }
  // 둥근 유리 계단탑과 현관
  const c = [36.4, -15.2], n = m.lod > 1 ? 10 : m.lod ? 16 : 28; m.lathe(...c, [[6.3, -4], [6.3, 17.4]], "nbPrDrum", { n }); m.lathe(...c, [[6.3, 17.3], [6.9, 17.5], [6.9, 18.2], [3.4, 18.8], [3.4, 19.6], [0, 20.2]], WHITE, { n }); m.solid(circle(...c, 6.3, 14), 18);
  mass(m, rect(-31.5, 17.2, -16, 54.4), 0, 20.4, "nbPrBand", { roof: "roof" }); if (near(m)) { m.box(-24, 38, 8, 26, 19.3, 20.9, "asanSolar"); m.prism(rect(2.6, 8.6, 20, 23.6), 6, 7.2, N, "roofGreen", { under: WHITE }); for (const b of [9.8, 22.4]) m.column(18.6, b, 0.45, -3, 6, N); mass(m, rect(2.6, 10.6, 11, 21.6), 0, 6, "nbDbLobby", { roof: null }); if (!m.lod) { m.pool(15, 16, 10, 1); m.pool(46, -18, 9, 0.8); m.pool(46, -34, 9, 0.7); } patch(m, P[1], P[2], 3, 15, 0, 5.2, "nbDbLobby", 0.14); m.prism(rect(43.3, -39, 48.4, -24.5), 5.2, 5.9, STEEL, STEEL, { under: WHITE }); }
}

// ── 서울로봇인공지능과학관: 은백색 금속판을 이어 붙인 납작한 공. 아래 가장자리가 물결처럼 들려 유리가 드러나고, 꼭대기에는 네모난 하늘 마당 ──
export function robotmuseum(m) {
  put(m, 4902, 16565, 0, 20, 20); level(m, 18, -22); const RX = 23.2, RY = 21.4, C = 8, UP = 11, n = m.lod > 1 ? 20 : m.lod ? 40 : 84, k = m.lod > 1 ? 4 : m.lod ? 6 : 11, rad = Math.PI / 180;
  const gate = -47, wide = (h) => (h > C ? (1 - ((h - C) / UP) ** 2.3) ** (1 / 2.3) : 1 - 0.17 * ((C - h) / C) ** 1.8), rim = C + UP * (1 - 0.44 ** 2.3) ** (1 / 2.3);
  // 들린 자리들: [가운데 각도, 반쪽 너비, 높이]. 사이는 땅까지 내려온 다리다
  const lifts = [[gate, 17, 5.6], [6, 27, 3.7], [76, 34, 3.2], [146, 28, 3.4], [-158, 28, 3.2], [-101, 25, 4]], edge = (t) => { let h = -2.2; for (const [c, w, up] of lifts) { const d = Math.abs(((t - c + 540) % 360) - 180) / w; if (d < 1) h = Math.max(h, -2.2 + (up + 2.2) * (1 - d ** 2.6) ** 0.5); } return h; };
  const at = (t, r, h) => [Math.cos(t * rad) * RX * r, Math.sin(t * rad) * RY * r, h], T = Array.from({ length: n + 1 }, (_, i) => (i * 360) / n);
  const rows = Array.from({ length: k + 1 }, (_, i) => T.map((t) => { const e = edge(t), h = e + (rim - e) * (1 - (1 - i / k) ** 1.7); return at(t, i === k ? 0.44 : wide(h), h); }));
  sheet(m, rows, "nbRaShell", { closed: true, units: (i, j) => (T[j] * rad * 22) }); m.solid(circle(0, 0, RX * 0.84, 20, RY * 0.84), 18); m.lathe(0, 0, [[RX * 0.8, -3], [RX * 0.8, 6.4]], "nbRaGlass", { n: Math.min(n, 48), squash: RY / RX });
  // 옥상: 네모난 하늘 마당과 네 방향으로 뻗은 좁은 천창
  const q = 6.2, top = rim, lid = circle(0, 0, RX * 0.44, n, RY * 0.44); if (!near(m)) { m.cap(lid, top, "nbRaShell"); m.cap(rect(-q, -q, q, q), top + 0.1, INK); return; }
  m.cap(lid, top, "nbRaShell", { holes: [rect(-q, -q, q, q)] }); m.ring([...rect(-q, -q, q, q)].reverse(), top - 4.6, top, "nbRaGlass"); m.cap(rect(-q, -q, q, q), top - 4.6, "paving"); for (const s of [-1, 1]) { m.tree(s * 3, -2.6, 3.4, 4, top - 4.6); m.box(0, s * (q + 0.25), q * 2 + 1, 0.5, top - 0.4, top + 0.35, WHITE); m.box(s * (q + 0.25), 0, 0.5, q * 2 + 1, top - 0.4, top + 0.35, WHITE); }
  if (!m.lod) for (let s = 0; s < 4; s++) for (let i = 0; i < 5; i++) { const o = -4.6 + i * 2.3, l = i % 2 ? 3 : 2.3, c = Math.cos(s * 90 * rad), d = Math.sin(s * 90 * rad), put4 = [[6.9, o - 0.65], [6.9 + l, o - 0.65], [6.9 + l, o + 0.65], [6.9, o + 0.65]].map(([x, y]) => [x * c - y * d, x * d + y * c]); m.cap(put4, top + 0.09, INK); }
  // 가장자리의 안감. 들머리는 따뜻한 빛깔이다
  for (const [c, w] of lifts) { const g = c === gate, s = m.lod ? 6 : 12, line = Array.from({ length: s + 1 }, (_, i) => c - w * 0.995 + (w * 1.99 * i) / s), pick = (r) => line.map((t) => { const e = edge(t); return at(t, r ?? wide(e) - 0.004, e); }); sheet(m, [pick(0.8), pick()], g ? paint("#8D7358", 0.05) : WHITE, { both: true, dim: 0.12 }); if (g) sheet(m, [pick().map(([a, b, h]) => [a * 1.006, b * 1.006, h]), pick().map(([a, b, h]) => [a * 1.012, b * 1.012, h + 0.9])], "nbRaShell"); }
  const [ga, gb] = at(gate, 0.985, 0); m.sign("서울로봇인공지능과학관", ga, gb, 6.7, gate, 1.05, { ink: "#4A535B", glow: 3, most: 12, out: 0.6 });
  if (!m.lod) { const [x, y] = at(-14, 1.17, 0); m.sign("RAIM", x, y, 0.75, -20, 2.1, { ink: "#F2F2EE", glow: 2.2, most: 8 }); m.box(x, y, 0.35, 8, -1, 0.75, INK, { turn: -20 }); m.box(x - 0.95, y + 0.35, 1.2, 10, -1, 2.5, paint("#4C5740"), { turn: -20 }); const [u, v] = at(gate, 0.95, 0); m.pool(u, v, 9, 1); for (const t of [0, 80, 146, -100]) m.pool(...at(t, 0.98, 0).slice(0, 2), 7, 0.5); }
  for (const t of [-70, -26]) { const [a, b] = at(t, 1.02, 0); m.spot([a, b, 0.4], "white", { size: 1.4, power: 0.5 }); }
}

// 가운데가 마당인 네모난 옛 교사: 둘레 벽과 마당 벽, 지붕
function quadrangle(m, A, B, deep, H, skin) {
  const o = rect(-A, -B, A, B), i = inset(o, deep); m.ring(o, 0, H, skin); root(m, o, "nbDaWall"); if (near(m)) { m.ring([...i].reverse(), 0, H, skin); m.cap(o, H, "nbDaRoof", { holes: [i] }); m.ring(inset(o, -0.3), H - 0.15, H + 0.45, "nbDaTrim"); m.cap(inset(o, -0.3), H + 0.45, "nbDaTrim", { holes: [inset(o, 0.35)] }); m.ring([...inset(o, 0.35)].reverse(), H, H + 0.45, "nbDaTrim"); m.cap(inset(o, -0.3), H - 0.15, "nbDaTrim", { down: true, holes: [inset(o, 0.01)] }); } else m.cap(o, H, "nbDaRoof");
  for (const [p, q] of [[[-A, -B], [A, -B + deep]], [[-A, B - deep], [A, B]], [[-A, -B], [-A + deep, B]], [[A - deep, -B], [A, B]]]) m.solid(rect(...p, ...q), H);
}
// ── 서울과학기술대학교 다산관(1942, 옛 경성제국대학 이공학부 본관): 황갈색 타일의 세 층 교사 한가운데에 곧게 선 탑 ──
export function dasanhall(m) {
  put(m, 7420.5, 13999.9, -16.29, 80, 60); level(m, 0, -36); const H = 13.6, F = -27.6, W = "nbDaWall"; quadrangle(m, 44.4, 27, 12, H, "nbDaTile");
  m.prism(rect(-11.2, F - 0.5, 11.2, -20), -3, H + 0.75, W, "nbDaRoof"); patch(m, [-11.2, F - 0.5], [11.2, F - 0.5], 0.7, 21.7, 5.4, 12.8, "nbDaSlot");
  // 탑: 앞뒤 한가운데에 세로로 길게 팬 창 세 줄
  const T = rect(-5.7, -22, 5.7, -14.6); m.ring(T, H, 30.2, W); m.cap(T, 30.2, "nbDaRoof"); m.solid(T, 30); for (const [p, q] of [[T[0], T[1]], [T[2], T[3]]]) patch(m, p, q, 3, 8.4, H + 1.3, 28.6, "nbDaTower"); if (!near(m)) return;
  m.prism(inset(T, -0.18), 29.6, 30.4, "nbDaTrim", "nbDaTrim", { under: "nbDaTrim" }); for (const a of [-2.9, 2.9]) m.box(a, -22.15, 0.4, 0.4, H, 29.6, "nbDaTrim");
  // 현관 차양: 넓은 돌 기둥 넷, 지붕 위는 잔디
  const P = rect(-10.4, F - 9.4, 10.4, F - 0.5); m.prism(P, 4.5, 5.5, "nbDaTrim", "nbDaTrim", { under: "nbDaTrim" }); m.cap(inset(P, 0.5), 5.53, "lawn"); for (const [a, w] of [[-9.1, 2.6], [-3.1, 1.1], [3.1, 1.1], [9.1, 2.6]]) { m.box(a, F - 8.7, w, 1.2, -2, 4.5, "nbDaTrim"); m.solid(rect(a - w / 2, F - 9.3, a + w / 2, F - 8.1), 4.5); } for (const s of [-1, 1]) m.box(s * 9.9, F - 4.6, 1, 7, -2, 4.5, W);
  m.box(0, F - 5, 19, 8.6, -2, 0.16, "gidan"); m.wall([-8.6, F - 0.62], [8.6, F - 0.62], 0.16, 4.4, "door"); m.sign("다산관", 15.6, -27, 4.4, -90, 0.95, { ink: "#4B4136", glow: 1.8, most: 4 }); if (!m.lod) { m.pool(0, F - 7, 8, 0.9); for (let i = 0; i < 3; i++) m.lathe(-24 + i * 24 + (i === 1 ? 30 : 0), -33, [[1.1, -1], [1.2, 0.5], [0, 1.1]], "roofGreen", { n: 9, smooth: true }); }
  m.wash([-5.7, -22.1], [5.7, -22.1], H + 1, 29, "warm", { power: 0.26 });
}
// ── 창학관(옛 이공학부 교사): 같은 타일의 쌍둥이 교사, 가운데는 회색 돌벽을 파고 세운 굵은 네모기둥 넷 ──
export function changhakhall(m) {
  put(m, 7548.9, 13992.9, -16.22, 80, 60); level(m, 0, -36); const H = 13.6, F = -28.3; quadrangle(m, 46.4, 27.3, 12, H, "nbDaTile"); const R = rect(-12.6, F, 12.6, -20); body(m, R, -2, H + 0.5, "nbChStone", { roof: "nbDaRoof", lip: 0, holes: { 0: [[4.4, 20.8, 0.9, 12.2, 2.6, "nbChHall"]] }, inside: "nbChStone" }); m.solid(R, H); if (!near(m)) return;
  for (let i = 0; i < 4; i++) m.box(-7.35 + i * 4.9, F + 0.55, 1.05, 1.1, 0.9, 12.2, "nbDaTrim"); m.prism(rect(-8.6, F - 3.4, 8.6, F), 4.7, 5.2, STEEL, STEEL, { under: WHITE }); patch(m, R[0], R[1], 1, 4, 5, 12.4, "nbDaPair"); patch(m, R[0], R[1], 21.2, 24.2, 5, 12.4, "nbDaPair"); m.cap(rect(-9, F - 1.6, 9, F), 0.9, "gidan"); m.deck(rect(-9, F - 1.6, 9, F + 2.4), 0.92); stairs(m, -9, 9, F - 1.6, F - 4, 0.9, { cheek: 0.5 }); if (!m.lod) m.pool(0, F - 3, 8, 0.8);
}

// ── 대륙관: 잿빛 벽돌의 두 층 집들이 갈색 맞배지붕을 이고 나란히 서고, 가운데에 어깨가 진 네모 탑 ──
export function daeryukhall(m) {
  const B = "nbDrBrick", R = "nbDrRoof", t = -11.03, at = (a, b) => { const c = Math.cos((t * Math.PI) / 180), s = Math.sin((t * Math.PI) / 180); return [7627.1 + a * c - b * s, 13650.5 + a * s + b * c]; }, H = 7.5;
  put(m, 7627.1, 13650.5, t, 40, 12); level(m, 0, -12); const base = m.base, L = rect(-22.5, -6, 22.5, 4.9); mass(m, L, 0, H, B, { roof: null }); gable(m, -22.5, -6, 22.5, 4.9, H, 3.6, R, { eave: 0.7, wall: "nbDrWall" });
  const T = rect(-2.5, -7.4, 2.5, -2.4), C = paint("#A79F92", MADE.stone); m.ring(T, -2, 13, C); m.ring(inset(T, 0.3), 13, 16.6, C); m.cap(T, 13, C); m.cap(inset(T, 0.3), 16.6, C); m.solid(T, 16); if (near(m)) {
    for (let e = 0; e < 4; e++) if (e !== 2) patch(m, T[e], T[(e + 1) % 4], 0.65, 4.35, e ? 11.2 : 3.9, 12.7, "nbDrTower"); for (const [a, b, w, d] of [[-2.75, -4.9, 0.6, 2.2], [2.75, -4.9, 0.6, 2.2], [0, -7.6, 5.7, 0.5]]) m.box(a, b, w, d, 12.7, 13.4, C, { under: C }); m.box(0, -4.9, 4.9, 4.9, 16.4, 16.8, C); m.rod([0, -4.9, 16.8], [0, -4.9, 19], 0.05, INK, { sides: 4 });
    m.box(0, -8.6, 5.6, 2.6, 3.1, 3.6, C, { under: C }); for (const a of [-2.4, 2.4]) m.box(a, -9.5, 0.45, 0.6, -2, 3.1, C); patch(m, T[0], T[1], 0.7, 4.3, 0, 2.9, "door"); m.box(0, -10, 9, 5, -2, 0.1, "paving"); m.ring(inset(L, -0.06), 0, 0.95, "nbDrBase"); if (!m.lod) m.pool(0, -10, 7, 0.8);
    mass(m, rect(-4.1, 4.9, 4.2, 9.3), 0, H - 0.4, B, { roof: R, lip: 0 }); for (const s of [-1, 1]) m.box(s * 26.4, 2.7, 8, 3.6, -2, 3.3, B, { roof: R });
  }
  for (const [a, b, w, d] of [[-38.7, 2.7, 26.1, 16.5], [38.5, 2.4, 26.1, 16.1]]) { put(m, ...at(a, b), t + 90, 20, 10); m.base = Math.max(m.base - 0.4, base); const r = rect(-w / 2, -d / 2, w / 2, d / 2); mass(m, r, 0, H, B, { roof: null }); gable(m, -w / 2, -d / 2, w / 2, d / 2, H, 4.2, R, { eave: 0.7, wall: "nbDrWall" }); if (near(m)) m.ring(inset(r, -0.06), 0, 0.95, "nbDrBase"); }
}

// ── 간송미술관 보화각(1938, 박길룡): 하얗게 칠한 콘크리트 이층집. 앞으로 둥글게 내민 방과 그 위를 두른 유리창, 뒤쪽 옥탑과 굴뚝 ──
export function bohwagak(m) {
  put(m, 254, 9691.7, -37.22, 10, 10); level(m, 5, -9.5); const W = "nbBoWall", P = "nbBoPaint", N = "nbBoPane", top = 8.5, da = 8.2, db = -5.1, n = m.lod ? 12 : 26;
  const B = [[-14.6, -5.1], [5.3, -5.1], [11.1, -5.1], [11.1, -3.8], [15.3, -3.8], [15.3, 4.8], [10.8, 4.8], [10.8, 7.3], [5, 7.3], [5, 5.4], [-14.6, 5.4]], wide = [0, 5, 9, 10];
  mass(m, B, 0, top, P, { inside: WHITE, lip: 0.5, side: (i) => (wide.includes(i) ? { skin: W } : null), holes: { 3: [[0.95, 1.85, 5, 7.3, 0.22, N], [2.45, 3.35, 5, 7.3, 0.22, N], [0.7, 3.5, 0.9, 2.95, 0.22, N]] } });
  // 둥근 방: 아래는 물러앉은 유리 현관, 위는 흰 띠 사이로 두른 창
  const half = { from: 180, to: 360, n }; m.lathe(da, db, [[2.3, -1.5], [2.3, 0, P], [2.3, 2.5, "nbBoDoor"], [2.95, 2.5, P], [2.95, 4.5, P], [2.84, 4.52, P], [2.84, 7.55, "nbBoBay"], [2.95, 7.57, P], [2.95, 8.4, P]], P, half); m.lathe(da, db, [[2.95, 8.4], [2.95, 8.85], [3.12, 8.85], [3.12, 9.1]], P, { n: m.lod ? 16 : 36 }); m.cap(circle(da, db, 3.12, m.lod ? 16 : 36), 9.1, "roof"); m.solid(circle(da, db, 2.3, 14), 9.1);
  const T = rect(8.6, -1.3, 14.4, 4.2); body(m, T, 7.6, 11.6, P, { roof: null, inside: WHITE, holes: { 0: [[1.1, 1.8, 9.5, 11, 0.18, N], [2.1, 2.8, 9.5, 11, 0.18, N], [4.1, 4.8, 9.5, 11, 0.18, N]] } }); m.prism(inset(T, -0.2), 11.6, 11.85, P, "roof", { under: P });
  if (near(m)) { cornice(m, B, 8.38, 0.3, P, 0.2); m.cap(inset(B, 0.35), 8.76, "nbDaRoof"); m.box(12.6, 2.2, 1.2, 1.2, 11.8, 13.5, P); m.box(12.6, 2.2, 1.5, 1.5, 13.9, 14.15, P, { under: P }); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) m.box(12.6 + a, 2.2 + b, 0.2, 0.2, 13.5, 13.9, P); }
  if (!m.lod) { // 현관 앞의 둥근 디딤돌과 마당의 소나무(돌사자 한 쌍은 2026년 7월에 중국으로 돌아갔다)
    m.lathe(da, db, [[3.7, -1.5], [3.7, 0.14]], "nbDaTrim", { from: 180, to: 360, n: 18 }); m.cap([...circle(da, db, 3.7, 36).slice(18), [da + 3.7, db]], 0.14, "nbDaTrim"); m.pool(da, db - 4, 5, 0.6); m.wash([-14.6, -5.1], [5.3, -5.1], 0, 8, "warm", { power: 0.18 });
    for (const [a, b, h, k] of [[-12.5, -11, 7.5, 3], [17.5, -8, 6.5, 3], [-16.5, -2, 6, 3]]) m.tree(a, b, h, k);
  }
}

// ── 둘리뮤지엄: 비탈 아래에 뜬 유리 상자처럼 놓인 둥근 도서관, 그 뒤로 하얀 띠를 두른 삼층 전시관, 옥상의 미로 정원 ──
export function doolymuseum(m) {
  put(m, 2962, 16208, 0, 10, 10); level(m, -3, -33); const P = "nbDoPanel", G = "nbDoGlass", gold = paint("#C99A3A", MADE.metal);
  const L = [[-12, -30.2], [-3, -29], [17, -25], [22, -14], [21.6, -10.6], [17, -7.6], [10, -5.6], [-6, -11], [-14.6, -15], [-18.4, -18.6], [-19.8, -23], [-18.6, -27], [-15.8, -29.5]], I = inset(L, 2.6), lo = 4.2, hi = 10.1, top = 11.5;
  root(m, I, P); m.solid(I, top); m.ring(I, 0, lo, "nbDoHall"); m.cap(L, lo, WHITE, { down: true, dim: 0.25 }); m.bend(L, lo + 0.35, hi, G, { closed: true }); m.bend(inset(L, -0.12), lo, lo + 0.35, WHITE, { closed: true });
  const R = inset(L, -0.35); m.bend(R, hi, top, WHITE, { closed: true }); m.cap(R, hi, WHITE, { down: true, dim: 0.3, holes: [L] }); if (near(m)) { m.cap(R, top, WHITE, { holes: [inset(L, 0.3)] }); m.bend([...inset(L, 0.3)].reverse(), hi + 0.4, top, WHITE, { closed: true }); } m.cap(L, near(m) ? hi + 0.4 : top, "nbDoDeck");
  // 뒤쪽 전시관: 하얀 벽에 띠창, 남쪽은 휘어진 흰 띠 아래의 유리
  const M = [[-12.5, -4], [-10.5, -5.8], [-6, -6.6], [-1, -5.6], [3, -0.4], [7, 2.6], [13, 2.4], [20, 0.6], [35, 4.6], [30, 8.5], [27, 23], [-3, 18], [-4, 7], [-10.5, 2]], f = 5.6, H = 19.4, S = M.slice(3, 9); root(m, M, P); m.solid(M, H + 1.2);
  m.ring(M, 0, f, P); m.ring(M, f, H - 1.4, P, (i) => (i > 2 && i < 8 ? { skin: G } : i === 9 || i === 10 || i === 11 ? { skin: "nbDoBand" } : {})); m.ring(M, H - 1.4, H + 1.2, WHITE); m.cap(M, H, "nbDoDeck"); if (near(m)) { m.ring([...M].reverse(), H, H + 1.2, WHITE); m.bend(S.map((p, i) => shift(p, [0.3, -0.9 - (i > 0 && i < 5 ? 0.5 : 0)])), H - 2.2, H + 1.4, WHITE); m.bend(S.map((p, i) => shift(p, [0.3, -0.8 - (i > 0 && i < 5 ? 0.5 : 0)])), 11.4, 12.5, WHITE); }
  // 두 집을 잇는 하얀 리본
  const C = [[8, -15.5, 10.5], [11.5, -11, 11.1], [14, -6.5, 12.2], [17.5, -2.2, 13.4], [23, 1.8, 14.2]], side = (d, up) => C.map(([a, b, h], i) => { const p = C[Math.max(0, i - 1)], q = C[Math.min(4, i + 1)], [x, y] = out(p, q, d); return [a + x, b + y, h + up]; }); sheet(m, [side(1.4, 0), side(-1.4, 0)], "nbDoDeck", { both: true }); for (const d of [1.4, -1.4]) sheet(m, [side(d, -0.5), side(d, 1.15)], WHITE, { both: true, dim: 0.02 });
  if (!near(m)) return;
  for (const [a, b] of [[14.6, -23.6], [19, -14.4], [6, -25.4], [-15, -27], [-17, -21.6]]) m.column(a, b, 0.42, -1.5, lo, WHITE);
  // 도서관의 노란 문틀과 뮤지엄 글자
  m.box(-9.4, -28.6, 0.7, 2.4, -1, lo - 0.3, gold); m.box(-3.6, -28, 1.6, 2.6, -1, lo - 0.05, gold); m.box(-6.6, -28.3, 6.3, 2.4, 3.2, lo - 0.3, gold); m.wall([-9, -27.5], [-4.4, -26.9], 0, 3.2, "door");
  m.sign("둘리뮤지엄", 4.6, -27.82, hi + 0.02, -78.7, 1.6, { ink: "#2F3532", glow: 1.6, most: 12, out: 0.12 }); const t = (-78.7 * Math.PI) / 180, w = [-Math.sin(t), Math.cos(t)], at = (r, k, n) => { const z = (k / 10) * Math.PI * 2, d = 0.1; return [-0.6 + w[0] * Math.cos(z) * r + Math.cos(t) * d, -28.86 + w[1] * Math.cos(z) * r + Math.sin(t) * d, hi + 0.75 + Math.sin(z) * r * n]; }; m.plate(Array.from({ length: 10 }, (_, k) => at(0.95, k, 0.78)), paint("#6E9A54", MADE.metal));
  // 옥상: 미로처럼 두른 산울타리, 하얀 천막 둘, 계단집
  for (const [a, b, w0, d0] of [[4, 13.4, 14, 0.7], [4, 6.4, 12, 0.7], [-2.4, 10, 0.7, 6.4], [11, 10.8, 0.7, 5.2], [5, 10, 9, 0.7], [1, 11.8, 0.7, 3], [7, 8.2, 0.7, 3]]) m.box(a, b, w0, d0, H, H + 1.1, "pine"); m.box(23.5, 17.5, 5.4, 6, H, H + 3.1, P, { roof: "nbDoDeck" });
  if (!m.lod) { for (const [a, b] of [[17, 14], [17, 7.4]]) { const r = 2.6, q = rect(a - r, b - r, a + r, b + r); q.forEach((p, i) => m.plate([[...p, H + 2.5], [...q[(i + 1) % 4], H + 2.5], [a, b, H + 4]], WHITE, { both: true })); for (const p of q) m.rod([...p, H], [...p, H + 2.5], 0.06, STEEL); } m.pool(-6.6, -31, 7, 0.9); m.pool(8, -29, 8, 0.7); }
}

// ── 서울사이버대학교: 흰 판석의 네모난 두 덩어리가 비탈에 층지어 서고, 좁은 세로 창이 층마다 길게 줄을 선다 ──
export function cyberuniv(m) {
  put(m, 2940, 13706, 17.2, 10, 10); level(m, -27, 8); const P = "nbCyWall", F = rect(-26.3, -18.1, -5.3, 33.5), H = rect(6.4, -32.3, 26.9, 18.9), U = 28, V = 50, c = 1.65;
  // 벽 하나: 창이 n칸 들어가는 가운데와 양옆의 민벽. rows [[아래, 위, 겉감], ...]
  const side = (ring, i, top, s, n, rows) => { const p = ring[i], q = ring[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = s / l, v = (s + n * c) / l, a = mix(p, q, u), b = mix(p, q, v); m.wall(p, a, 0, top, P); m.wall(b, q, 0, top, P); let h = 0; for (const [low, high, skin] of rows) { if (low > h + 0.01) m.wall(a, b, h, low, P); m.wall(a, b, low, high, skin, { n, u: 0 }); h = high; } m.wall(a, b, h, top, P); };
  const low = [[0, 9.8, "nbCyLow"], [9.8, 25.6, "nbCyTall"]], hill = [[3.2, 46.6, "nbCyHigh"]]; for (const r of [F, H]) root(m, r, P);
  side(F, 3, U, 12.2, 20, low); side(F, 2, U, 3.7, 8, low); side(F, 0, U, 4, 8, low); m.wall(F[1], F[2], 0, U, P); m.solid(F, U);
  side(H, 3, V, 9.6, 23, [[28, 46.6, "nbCyHigh"]]); side(H, 2, V, 3.6, 8, hill); side(H, 0, V, 2.8, 9, [[9.4, 46.6, "nbCyHigh"]]); side(H, 1, V, 5.5, 24, [[9.4, 46.6, "nbCyHigh"]]); m.solid(H, V);
  if (!near(m)) { m.cap(F, U, "nbDaRoof"); m.cap(H, V, "nbDaRoof"); m.prism(rect(-5.3, -13, 6.4, 15), 0, U - 1, "nbCoGlass", "nbDaRoof"); return; }
  // 옥상: 산 쪽 건물은 남쪽 끝이 안마당처럼 꺼져 있고 동쪽에 냉각탑이 한 줄로 선다
  const K = rect(8, -30.6, 25.3, -18); for (const [r, t] of [[F, U], [H, V]]) { m.ring([...r].reverse(), t - 1.2, t, P); m.cap(r, t - 1.2, "nbDaRoof", r === H ? { holes: [K] } : {}); } m.ring([...K].reverse(), V - 9, V - 1.2, P); m.cap(K, V - 9, "nbDaRoof"); plant(m, V - 1.2, [[21.5, 2.5, 5.6, 27, 1.2, P], [11, 14, 6, 6.4, 3, P]]); if (!m.lod) for (let i = 0; i < 5; i++) m.box(21.5, -7.5 + i * 5, 3.6, 3.2, V, V + 2.6, "louver"); plant(m, U - 1.2, [[-8.4, 26, 4, 7, 2, P], [-9, -8, 5, 10, 2.8, P]]);
  // 두 덩어리 사이의 유리 안마당과 톱니 천창
  const J = rect(-5.3, -13, 6.4, 15); m.solid(J, U - 1); m.wall(J[0], J[1], 0, U - 1, "nbCoGlass"); m.wall(J[2], J[3], 0, U - 1, "nbCoGlass"); m.cap(J, U - 1, "nbDaRoof"); for (let i = 0; i < 7; i++) { const b = -12.4 + i * 3.8, h = U - 1; m.plate([[-4, b, h], [5.6, b, h], [5.6, b + 2.9, h + 3.2], [-4, b + 2.9, h + 3.2]], "nbDbSky"); m.plate([[5.6, b + 2.9, h], [-4, b + 2.9, h], [-4, b + 2.9, h + 3.2], [5.6, b + 2.9, h + 3.2]], P); for (const [a, s] of [[-4, 1], [5.6, -1]]) { const q = [[a, b, h], [a, b + 2.9, h + 3.2], [a, b + 2.9, h]]; m.plate(s > 0 ? q : [...q].reverse(), P); } }
  // 남쪽 마당에서 들어가는 유리 현관
  const g = m.foot(0.5, -19) + 0.1; m.box(0.5, -16.6, 13.6, 8, g + 4, g + 4.7, WHITE, { under: WHITE }); for (const a of [-4.8, 5.8]) m.column(a, -19.8, 0.3, g - 2, g + 4, WHITE); m.sign("서울사이버대학교", 0.5, -20.6, g + 4.9, -90, 1.3, { ink: "#2E4F7A", glow: 2.4, most: 16 }); if (!m.lod) m.pool(0.5, -18, 8, 1);
}

// ── 노원을지대학교병원: 동쪽 길을 보는 높은 병동은 하얀 세로살을 두르고, 낮은 진료동과 두 병동이 층지어 붙는다 ──
export function euljinowon(m) {
  put(m, 6705, 14441.6, 19.47, 10, 10); level(m, 42, -4); const P = "nbEuPanel", R = "nbEuFin", W = "nbEuWard", g = 4.6;
  const T = rect(-6.7, -4, 35.9, 23.9), M = rect(-18, -13, 13.6, -4), C = rect(-36.7, -21.8, 8, -13), V = rect(-42.6, -1.9, -6.7, 15.3), S = rect(8, -21.8, 33.2, -4), F = 3.9, up = (n) => g + n * F;
  // 덩어리마다 [고리, 층수, 벽마다의 겉감]
  for (const [r, n, skins, base] of [[T, 9, [W, R, W, W]], [M, 9, [W, R, W, W]], [C, 8, [W, R, W, P]], [V, 7, [W, W, W, P]], [S, 3, ["nbEuBand", R, P, P], "nbDbLobby"]]) {
    const h = up(n), top = h + (r === T || r === C ? 3.3 : 1.4); root(m, r, P); m.solid(r, top); m.ring(r, 0, g, base || "nbPrBand", {}); m.ring(r, g, h, P, (i) => ({ skin: skins[i] })); m.ring(r, h, top, P); if (near(m)) m.ring([...r].reverse(), h + 0.3, top, P); m.cap(r, near(m) ? h + 0.3 : top, "roofGreen");
  }
  if (!near(m)) return;
  // 옥상의 기계실과 냉각탑, 진료동 옥상의 배관과 천창, 동쪽 들머리의 차양
  plant(m, up(9), [[0, 10, 9, 20, 5, P], [-2, -8.6, 13, 6, 3.6, P]]); plant(m, up(8), [[-24, -17.4, 22, 6.4, 4.2, P]]); plant(m, up(3), [[14, -9, 9, 7, 2.6, P], [26, -8, 8, 5, 2.2]]); m.box(20.6, -16.6, 22, 3.2, up(3), up(3) + 1.6, "nbDbSky"); if (!m.lod) for (let i = 0; i < 3; i++) { m.box(-36 + i * 9.6, 6, 7, 7, up(7), up(7) + 3.2, P); m.lathe(-36 + i * 9.6, 6, [[2.2, up(7) + 3.2], [2.2, up(7) + 3.9]], STEEL, { n: 12 }); m.cap(circle(-36 + i * 9.6, 6, 2.2, 12), up(7) + 3.7, INK); }
  const e = m.foot(38, 0); m.box(39, 2, 6.2, 14, e + 4, e + 4.7, WHITE, { under: WHITE }); for (const b of [-4, 2, 8]) m.column(41.4, b, 0.3, e - 0.5, e + 4, WHITE); m.wall([36, -3.6], [36, 8], e, e + 4, "nbDbLobby"); if (!m.lod) m.pool(39, 2, 8, 1);
  m.sign("노원을지대학교병원", 35.9, 10, up(9) + 0.4, 0, 2.5, { ink: "#1F4F86", glow: 3, most: 26 }); m.sign("을지대학교병원", -14, -21.8, up(8) + 0.5, -90, 2.3, { ink: "#1F4F86", glow: 3, most: 24 });
}

// ── 현대백화점 미아점: 크림빛 돌로 쌓은 고전풍의 좌우 대칭 앞면. 양끝의 길고 어두운 창, 위쪽을 가로지르는 유리 띠, 가운데 활꼴 유리 들머리 ──
export function hyundaimia(m) {
  put(m, 3067.2, 11330.1, 54.62, 10, 10); level(m, 4, -44); const S = "nbHmStone", K = "nbHmTrim", D = "nbHmDark", H = 50, top = 55.4, f = -32.4, c = -0.5;
  const B = [[-40, f], [39, f], [39, -20.3], [37.2, -20.3], [37, 24.6], [39, 24.6], [38.7, 33.8], [-27.9, 33.6], [-38.6, 18.5], [-38.3, -20.6], [-40, -20.6]];
  mass(m, B, 0, H, S, { roof: "nbHmDeck", inside: S }); body(m, rect(-38.2, -28, 37.2, -24.6), H - 1.2, top, S, { roof: null }); m.prism(rect(-38.8, -28.7, 37.8, -24), top, top + 0.8, K, K, { under: K }); if (m.lod > 1) { m.wall([-26, f - 0.2], [25, f - 0.2], 40.4, 46.6, "nbHmBand"); return; }
  // 앞면: 양끝의 벽기둥 덩어리, 돌림띠 셋, 유리 띠
  for (const [a, w] of [[-33.2, 13.8], [32.2, 13.8]]) { m.box(a, f - 0.45, w, 0.9, 0, H, S); const p = [a - w / 2, f - 0.9], q = [a + w / 2, f - 0.9], z = w / 2; patch(m, p, q, z - 3.4, z + 3.4, 11.4, 43.4, K, 0.06); patch(m, p, q, z - 2.3, z + 2.3, 12.6, 42.2, D, 0.12, { n: 2 }); patch(m, p, q, 1.6, w - 1.6, 0.4, 7.6, "nbHmShop", 0.06); for (const [h, t, r] of [[8.4, 1.6, 0.75], [44.4, 0.7, 0.3]]) m.box(a, f - 0.5 - r / 2, w + r * 2, 0.9 + r, h, h + t, K, { under: K }); }
  for (const [h, t, r] of [[H - 0.9, 1.5, 1.7], [47.4, 0.5, 1.1]]) m.box(c, f - r / 2 + 0.4, 79.4 + r, r + 0.8, h, h + t, K, { under: K });
  const p = [-26.3, f], q = [25.3, f]; patch(m, p, q, 0.4, 51.2, 40.2, 46.8, "nbHmBand", 0.1); patch(m, p, q, 0, 51.6, 38.9, 40.2, K, 0.14);
  // 그 안쪽의 한 칸: 밝은 틀에 끼운 유리와 앞으로 내민 돌 현관
  for (const s of [-1, 1]) { const a = c + s * 20.9, o = a - p[0]; patch(m, p, q, o - 3.4, o + 3.4, 17.4, 37.2, K, 0.06); patch(m, p, q, o - 2.2, o + 2.2, 18.6, 36, "nbHmBand", 0.12); m.box(a, f - 1.7, 10.2, 3.4, 9, 11, K, { under: K }); m.box(a, f - 1.4, 9.4, 2.8, 11, 12.2, S); for (const x of [-4.2, -1.5, 1.5, 4.2]) m.box(a + x, f - 2.6, 0.95, 0.95, -2, 9, K); patch(m, p, q, o - 4.7, o + 4.7, 0.2, 8.4, "nbHmShop", 0.08); }
  patch(m, p, q, 18.6, 33, 21, 36.4, "poster", 0.12);
  // 가운데: 낮은 활꼴의 유리 들머리와 돌 테
  const n = m.lod ? 8 : 16, G = -36.4, bow = (r, u) => Array.from({ length: n + 1 }, (_, i) => { const t = 1 - (2 * i) / n; return [c - t * (15.2 + r), G, u + (5.4 + r * 0.7) * (1 - t * t) ** 0.6]; }), J = bow(0, 6.4), O = bow(1.1, 6.6);
  m.plate([[c - 15.2, G + 0.3, 0], [c + 15.2, G + 0.3, 0], ...[...J].reverse().map(([a, , h]) => [a, G + 0.3, h])], "nbHmHall"); sheet(m, [J.map(([a, b, h]) => [a, b - 0.5, h]), O.map(([a, b, h]) => [a, b - 0.5, h])], K); sheet(m, [O.map(([a, b, h]) => [a, b - 0.5, h]), O.map(([a, , h]) => [a, f + 0.1, h])], K); sheet(m, [J.map(([a, , h]) => [a, G + 0.3, h]), J.map(([a, b, h]) => [a, b - 0.5, h])], K, { dim: 0.2 });
  for (const s of [-1, 1]) { m.box(c + s * 15.75, G + 1.6, 1.1, 4.3, -2, 6.7, K); if (!m.lod) m.pool(c + s * 7, G - 3, 9, 0.9); } m.solid(rect(c - 16.2, G - 0.4, c + 16.2, f), 11); m.sign("현대백화점", c, -28.7, H + 1.5, -90, 3, { ink: "#1F5A45", glow: 3, most: 32, out: 0.15 });
  // 옆면의 세로 창, 옥상: 짙은 강당 지붕과 마룻널 마당, 흰 차양들
  for (const [i, s0, w] of [[3, 9, 3.4], [3, 21, 3.4], [3, 33, 3.4], [8, 8, 3.4], [8, 20, 3.4]]) { const u = B[i], v = B[(i + 1) % B.length]; patch(m, u, v, s0, s0 + w, 16, 42, D, 0.1); }
  m.box(-22, -9.5, 26, 26, H - 1.1, H + 6, K, { roof: "nbHmHat" }); m.box(20, -13, 20, 7, H - 1.1, H + 3.4, K); for (let i = 0; i < 3; i++) m.box(12 + i * 7.6, 0, 5, 13, H + 2.4, H + 2.8, WHITE, { under: WHITE }); m.box(24, 21, 16, 10, H - 1.1, H + 4, S); m.box(-14, 24, 22, 8, H - 1.1, H + 3.2, "louver"); if (!m.lod) { for (const [a, b] of [[2, 14], [8, 19], [-4, 16], [-26, 12], [4, 26]]) m.tree(a, b, 3.6, 4, H - 1.1); for (const x of [-33.2, 32.2]) m.wash([x - 6.9, f - 0.9], [x + 6.9, f - 0.9], 9, 44, "warm", { power: 0.25 }); }
}

// ── 롯데백화점 미아점: 크림빛 돌판 상자. 남서쪽 모서리의 옥빛 유리, 차양을 쓴 둥근 유리 창, 뒤쪽은 연한 유리와 흰 판이 번갈아 선다 ──
export function lottemia(m) {
  put(m, 3222.3, 12016.4, -87.97, 10, 10); level(m, 54, -14); const S = "nbLmStone", G = "nbLmGlass", D = "nbLnDeep", X = "nbLmPale", Y = "nbLmWhite", H = 55, top = 56.4, lo = 6;
  const R = [[52.6, 13.6], [49.7, 13.6], [49.9, 18.4], [45, 20], [27.6, 21.9], [17.5, 22.1], [-12.5, 21.7], [-24.5, 21.1], [-38, 20.4], [-50.8, 19.6], [-50.9, 13.4], [-53.2, 13.4], [-53.2, -14], [-50.4, -14.2], [-50.4, -18.8], [-36, -18.8], [-36, -21.6], [37.5, -21.6], [50, -19.2], [50.1, -13.7], [52.3, -13.5]], skins = { 3: X, 5: X, 7: X, 17: G, 18: D, 15: D };
  for (const i of [2, 4, 6, 8]) skins[i] = Y; root(m, R, S); m.solid(R, top);
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], w = Math.hypot(q[0] - p[0], q[1] - p[1]) > 5, k = skins[i] || S; m.wall(p, q, 0, lo, w ? "nbLnShop" : S); m.wall(p, q, lo, H, k); m.wall(p, q, H, top, i < 9 && i > 1 ? Y : S); }); m.cap(R, near(m) ? H : top, "deckRoof"); if (!near(m)) return;
  m.ring([...R].reverse(), H, top, S); const W = [R[16], R[17]], Z = [R[20], R[0]];
  // 서쪽 큰길: 가로로 길게 튼 창 줄과 걸개그림
  for (let i = 0; i < 5; i++) patch(m, ...W, 42, 62, 13 + i * 6.2, 14.9 + i * 6.2, "nbLnDeep", 0.08); patch(m, ...W, 14, 24, 16, 34, "poster", 0.1); patch(m, ...W, 0.6, 9, lo, H, G);
  // 남쪽: 미늘창 둘, 차양 아래로 배가 나온 유리, 그 위의 걸개그림
  patch(m, ...Z, 5.6, 8, 16.6, 22, "louver"); patch(m, ...Z, 5.6, 8, 24.4, 29.8, "louver"); const n = m.lod ? 6 : 14, bay = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [52.4 + 1.9 * (1 - t * t), 3.3 + t * 5.8]; }); m.bend(bay, 8.4, 20.6, G); m.cap([...bay, [52.4, 9.1], [52.4, -2.5]].slice(0, n + 1), 8.4, WHITE, { down: true });
  const eave = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [52.4 + 2.2 + 1.1 * (1 - t * t), 3.3 + t * 8.6]; }); m.prism([[52.2, -5.3], ...eave, [52.2, 11.9]], 20.8, 21.9, STEEL, STEEL, { under: WHITE }); patch(m, ...Z, 12.6, 21, 24, 41, "poster", 0.1);
  // 동쪽 뒷면 한가운데의 세로살 판과 회색 네모
  const E = [R[5], R[6]], long = Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]); patch(m, ...E, 2, long - 1, 10, 30, "nbLmRib", 0.5); patch(m, ...E, 9.5, 21, 12, 28, paint("#8E908D", MADE.metal), 0.62);
  m.sign("LOTTE", 52.45, 2, 46.4, 0, 4.4, { ink: "#C8313B", glow: 3, most: 24, out: 0.2 }); m.sign("롯데백화점", 6, -21.6, 47.6, -90, 3.4, { ink: "#C8313B", glow: 2.8, most: 24, out: 0.15 });
  // 남쪽 마당의 지하철 들머리: 낮은 유리집에 비스듬한 쇠지붕
  const e = m.foot(64, -13), Q = rect(58.2, -18.6, 69.8, -6.6); m.ring(Q, e - 1, e + 4.2, "nbDbRail"); m.solid(Q, e + 5); const V = [[57, -20.4, e + 5.6], [71, -20.4, e + 5.6], [71, -5.6, e + 4.2], [57, -5.6, e + 4.2]]; m.plate(V.map(([a, b, h]) => [a, b, h + 0.5]), STEEL); m.plate([...V].reverse(), WHITE); V.forEach((p, i) => { const q = V[(i + 1) % 4]; m.plate([p, q, [q[0], q[1], q[2] + 0.5], [p[0], p[1], p[2] + 0.5]], STEEL); });
  // 옥상: 금빛 살로 짠 큰 천창, 서쪽의 뜰과 산책길, 기계실
  m.box(0.4, 13.1, 46.4, 13.4, H, H + 3.4, S, { roof: null }); m.plate(rect(-22.8, 6.4, 23.6, 19.8).map((p) => [...p, H + 3.4]), "nbLmSky"); m.box(0.4, 3.4, 47, 5.4, H, H + 2.2, WHITE); m.cap(rect(-32, -20.4, 11, -5), H + 0.12, "lawn"); m.cap(rect(-30, -15.6, 9, -12.8), H + 0.2, "nbDoDeck"); m.cap(rect(-12, -19.4, -6, -8), H + 0.26, "nbDoDeck"); plant(m, H, [[-42, 6, 13, 22, 4.6, S], [-43, -12, 12, 9, 3.4, S], [34, 9, 12, 18, 5, S], [22, -12, 16, 13, 2.8], [43, -11, 9, 9, 4, S]]);
  if (!m.lod) { for (const [a, b] of [[-28, -9], [-19, -8], [-2, -9], [6, -8], [-24, -18], [2, -18]]) m.tree(a, b, 3.8, 4, H + 0.1); m.pool(55, 3, 9, 1); m.pool(44, -23, 9, 0.9); }
}
