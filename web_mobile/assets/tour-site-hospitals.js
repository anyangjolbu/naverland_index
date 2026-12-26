// 큰 병원: 풍납동의 서울아산병원 세 동과 일원동의 삼성서울병원 본관, 별관, 암센터
// 자리와 크기는 지도의 도형과 항공사진에서 재었다.
import { rect } from "./tour-mason.js?v=20261227bangbae2";
import { awning, helipad, inset, lobby, mass, plant, sheet, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const near = (m) => m.lod < 2, STONE = paint("#C6C4BD", MADE.stone), CREST = paint("#D8D7D1", MADE.stone), CROSS = paint("#3C8A5C", 1.1);

// 병동 한 채: 양 끝의 돌기둥 사이에 청록 유리가 서고, 꼭대기에는 돌창살 차양이 튀어나온다
function ward(m, a0, b0, a1, b1, low, high, { crown = true, piers = true } = {}) {
  const T = rect(a0, b0, a1, b1), wide = a1 - a0, deep = b1 - b0; mass(m, T, low, high, "asanWard", { roof: "asanRoof", side: (i) => ((i % 2 ? deep : wide) < 26 ? { skin: "asanGlass" } : null) }); m.solid(T, high + 3); if (m.lod > 1) return;
  if (piers) for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]) m.box(a, b, 4.4, 4.4, low, high + 3.6, "asanStone", { roof: STONE });
  if (crown) { const d = 2.6, n = Math.floor(wide / (m.lod ? 5 : 2.5)), k = Math.floor(deep / (m.lod ? 5 : 2.5)); for (const b of [b0 - d, b1 + d]) m.box((a0 + a1) / 2, b, wide + d * 2, 0.7, high + 2.2, high + 3.4, CREST, { under: CREST }); for (const a of [a0 - d, a1 + d]) m.box(a, (b0 + b1) / 2, 0.7, deep + d * 2, high + 2.2, high + 3.4, CREST, { under: CREST }); for (let i = 0; i <= n; i++) for (const [p, q] of [[b0 - d, b0 + 1.4], [b1 - 1.4, b1 + d]]) m.box(a0 + ((i + 0.5) * wide) / (n + 1), (p + q) / 2, 0.42, q - p, high + 2.3, high + 3.3, CREST, { under: CREST }); for (let i = 0; i <= k; i++) for (const [p, q] of [[a0 - d, a0 + 1.4], [a1 - 1.4, a1 + d]]) m.box((p + q) / 2, b0 + ((i + 0.5) * deep) / (k + 1), q - p, 0.42, high + 2.3, high + 3.3, CREST, { under: CREST }); }
}
const door = (m, a0, a1, b, h, name) => { if (!near(m)) return; m.wall([a0, b - 0.1], [a1, b - 0.1], 0, h, "hallGlass"); awning(m, [a0 - 4, b], [a1 + 4, b], 11, h + 0.3, { posts: 4, skin: WHITE, thick: 0.8 }); if (name) m.sign(name, (a0 + a1) / 2, b - 0.4, h + 3.2, 270, 2.5, { ink: "#1E6B4A", glow: 2.4, most: (a1 - a0) * 1.4 }); if (!m.lod) for (let i = 0; i < 3; i++) m.pool(a0 + ((i + 0.5) * (a1 - a0)) / 3, b - 6, 8, 1.1); };

// 길을 따라 세 동을 잇는 유리 로비
const front = (m, a0, a1, b0, b1) => { mass(m, rect(a0, b0, a1, b1), -2, 0, "asanStone", { roof: null }); mass(m, rect(a0, b0, a1, b1), 0, 9.2, "asanGlass", { roof: "asanRoof", side: (i) => (i === 0 ? { skin: "hallGlass" } : null) }); m.solid(rect(a0, b0, a1, b1), 9.2); if (near(m)) m.ring(rect(a0 - 0.3, b0 - 0.3, a1 + 0.3, b1), 8.6, 10, "asanStone"); };

export function asanwest(m) { // 서관
  put(m, 10024.6, 2178.6, 51.15, 100, 100); const P = rect(-50, -50.8, 51, 51); mass(m, P, -3, 0, "asanStone", { roof: null }); mass(m, P, 0, 21, "asanLow", { roof: "asanRoof" }); m.solid(P, 21); ward(m, -46, -34, 48, -9, 21, 74); ward(m, -16, -9, 14, 32, 21, 74, { crown: false }); if (near(m)) { helipad(m, 4, -20, 77.2, 7); plant(m, 73.4, [[-32, -21, 16, 12, 4, "louver"], [32, -21, 20, 12, 4, "louver"], [0, 18, 16, 18, 4.4, "asanStone"]]); plant(m, 20, [[-34, 30, 14, 18, 3.4, "louver"], [36, 26, 18, 20, 3]]); m.sign("서울아산병원", 1, -37.4, 66.4, 270, 4.6, { ink: "#2C7A54", glow: 2.8, most: 40 }); } front(m, -50, 55, -63, -50.8); door(m, -14, 14, -63.3, 6, "서관");
}
export function asaneast(m) { // 동관
  put(m, 10095.7, 2267.4, 51.15, 100, 100); const P = rect(-51, -50.8, 51, 51); mass(m, P, -3, 0, "asanStone", { roof: null }); mass(m, P, 0, 19, "asanLow", { roof: "asanRoof" }); m.solid(P, 19); ward(m, -50, -34, 46, -9, 19, 62); ward(m, -24, -9, 4, 26, 19, 62, { crown: false }); ward(m, -50, 18, -28, 48, 19, 40, { crown: false, piers: false }); if (near(m)) { helipad(m, -10, -20, 65.2, 7.4); plant(m, 61.4, [[-38, -21, 18, 12, 4, "louver"], [26, -21, 24, 12, 4, "louver"], [-10, 12, 14, 14, 4.4, "asanStone"]]); m.sign("서울아산병원", -2, -37.4, 54.6, 270, 4.4, { ink: "#2C7A54", glow: 2.8, most: 40 }); } front(m, -55, 55, -63, -50.8); door(m, -16, 12, -63.3, 6, "동관");
}
export function asannew(m) { // 신관
  put(m, 10171.4, 2350.1, 51.15, 100, 100); const P = [[-48, -45.4], [-5, -45.6], [26, -47.2], [52, -49], [54, -35], [50, -9], [48, 31], [33, 44], [20, 52], [-48, 52]]; mass(m, P, -3, 0, "asanStone", { roof: null }); mass(m, P, 0, 20, "asanLow", { roof: "asanRoof" }); m.solid(P, 20); ward(m, -46, -32, 16, -7, 20, 72); ward(m, -12, -7, 12, 30, 20, 72, { crown: false }); ward(m, 16, -44, 42, -18, 20, 50);
  if (near(m)) { helipad(m, 0, 17, 75.2, 7.4); sheet(m, [[[-43, -29, 73.2], [13, -29, 73.2]], [[-43, -13, 74.6], [13, -13, 74.6]]], "asanSolar"); plant(m, 71.4, [[-14, -10, 50, 4, 3.4, "louver"]]); m.sign("서울아산병원", -15, -35.4, 64.4, 270, 4.6, { ink: "#2C7A54", glow: 2.8, most: 40 }); m.sign("ASAN Medical Center", -49, 6, 14.4, 180, 2.2, { ink: "#2C7A54", glow: 2.4, most: 30 }); } front(m, -56, 26, -58, -45.5); door(m, -34, -4, -58.3, 6, "신관");
}

// ── 삼성서울병원 ──
export function samsungmain(m) {
  put(m, 8050.8, -2005.6, 20.57, 120, 100); const G = "smcWall", P = [[-61, -45.5], [-42, -45.6], [-42, -54], [54.3, -54], [54.4, -45.5], [60.4, -45.5], [60.4, 52.4], [-61.2, 52.4]]; mass(m, P, -8, 0, "smcStone", { roof: null }); mass(m, P, 0, 21, G, { roof: "deckRoof" }); m.solid(P, 21);
  const T = [[-50, -30], [-40, -33], [42, -33], [52, -30], [52, -10], [-50, -10]], W = rect(-47, -10, -19, 20); mass(m, T, 21, 86, "smcBand", { roof: "roof" }); m.solid(T, 90); mass(m, W, 21, 86, "smcBand", { roof: "roof" }); m.solid(W, 90); const F = rect(-41, -53.4, 46, -38); mass(m, F, 21, 34, G, { roof: "roof" });
  // 현관 쪽의 비스듬한 유리 지붕
  sheet(m, [[[-18, 40, 21.4], [58, 40, 21.4]], [[-18, -9.6, 44], [58, -9.6, 30]]].reverse(), "smcAtrium", { both: true }); m.plate([[-18, 40, 21], [-18, -10, 21], [-18, -10, 44]], "smcAtrium", { both: true });
  if (near(m)) { for (const r of [T, W]) { m.ring(inset(r, -0.9), 85, 88.6, WHITE); m.cap(inset(r, -0.9), 85, WHITE, { down: true, dim: 0.3 }); } plant(m, 85.4, [[-24, -22, 34, 12, 5, "louver"], [22, -22, 38, 12, 5, "louver"]]); m.box(-33, 5, 20, 20, 85.4, 91, WHITE, { roof: WHITE }); helipad(m, -33, 5, 91.6, 7); plant(m, 33.4, [[-24, -46, 26, 8, 3.6, "louver"], [18, -46, 34, 8, 3.6, "louver"]]); m.sign("삼성서울병원", 2, -34, 78.4, 270, 5, { ink: "#1F4FA3", glow: 3, most: 46 }); m.sign("SAMSUNG", -33, 20.5, 78.4, 90, 3.4, { ink: "#1F4FA3", glow: 3, most: 22 }); m.sign("삼성서울병원", 18, 52.8, 14.4, 90, 3.6, { ink: "#1F4FA3", glow: 3, most: 30 }); lobby(m, [32, 52.5], [4, 52.5], 6.4, {}); awning(m, [38, 52.4], [-2, 52.4], 12, 6.8, { posts: 4, thick: 0.9, skin: WHITE }); }
  if (!m.lod) { for (let i = 0; i < 5; i++) m.pool(-40 + i * 20, 60, 10, 1); m.line([-50, -34, 87], [52, -34, 87], "white", { width: 0.6, power: 0.7 }); }
}
export function samsungannex(m) {
  put(m, 8182.2, -1975, 20.64, 90, 50); const P = [[-19.1, -26.1], [37.6, -26.1], [47.5, -19.5], [47.5, 0], [37.2, 4], [30.6, 9.6], [34.8, 9.6], [34.8, 18.1], [15.6, 20.9], [12, 27.5], [-8.6, 27.5], [-8.6, 24.1], [-45.1, 24.1], [-55.2, 14.4], [-47.9, 11.5], [-45.4, 0.3], [-38.8, -6.3], [-32.3, -12.9], [-25.7, -16.2], [-19.1, -20]]; mass(m, P, -9, 0, "smcStone", { roof: null }); mass(m, P, 0, 33, "smcBand", { roof: "roof" }); m.solid(P, 34); if (near(m)) { m.box(-8, 2, 20, 18, 32.4, 36.4, "louver", { roof: "roof" }); m.box(20, -6, 18, 16, 32.4, 36, "smcWall", { roof: "roof" }); m.sign("삼성서울병원 별관", 8, -26.5, 27.4, 270, 2.8, { ink: "#1F4FA3", glow: 2.8, most: 28 }); }
}
export function samsungcancer(m) {
  put(m, 8290, -1886.6, 20.58, 90, 100); const n = m.lod > 1 ? 5 : m.lod ? 9 : 18, low = rect(-20, -30, 38.7, 60.7); mass(m, low, -6, 0, "smcStone", { roof: null }); mass(m, low, 0, 15, "smcWall", { roof: "asanRoof" }); m.solid(low, 15); sheet(m, [[[-18, 58, 15.4], [6, 58, 15.4]], [[-18, 2, 23], [6, 2, 23]]].reverse(), "smcAtrium", { both: true });
  // 활처럼 휜 병동: 남쪽 얼굴에 흰 띠가 층층이 흐른다
  const at = (u, k) => [-62 + u * 100, k + 17 * Math.sin(u * Math.PI * 0.86) - 22 * u], S = Array.from({ length: n + 1 }, (_, i) => at(i / n, -40)), N = Array.from({ length: n + 1 }, (_, i) => at(i / n, -10)), ring = [...S, ...[...N].reverse()]; mass(m, [S[0], S[n], N[n], N[0]], -8, 0, "smcStone", { roof: null }); m.bend(S, -6, 50, "smcBand"); m.bend([...N].reverse(), -6, 50, "smcBand"); m.wall(S[n], N[n], -6, 50, "smcWall"); m.wall(N[0], S[0], -6, 50, "smcWall"); m.cap(ring, 49, "roof"); m.solid(ring, 50);
  if (near(m)) { const lip = (r, d) => r.map(([a, b]) => [a, b + d]); m.bend(lip(S, -1.4), 48.6, 51, WHITE); m.prism([...lip(S, -1.4), ...lip(S, 1.6).reverse()], 48.4, 48.8, WHITE, WHITE, { under: WHITE }); for (let i = 1; i < 6; i++) { const [a, b] = at(i / 6, -25); m.box(a, b, 9, 11, 48.6, 52.6, i % 2 ? "louver" : "smcWall", { roof: "roof" }); } const [a, b] = at(0.46, -40.6); m.sign("삼성서울병원 암병원", a, b - 1.2, 43, 268, 3.4, { ink: "#1F4FA3", glow: 3, most: 40 }); const e = at(0.55, -48); m.prism([[e[0] - 18, e[1] + 4], [e[0] - 14, e[1] - 6], [e[0] + 20, e[1] - 10], [e[0] + 22, e[1] + 2]], 6.4, 7.4, WHITE, WHITE, { under: WHITE }); if (!m.lod) for (let i = 0; i < 4; i++) m.pool(e[0] - 14 + i * 11, e[1] - 6, 8, 1); }
}
