// 강남과 서초 남쪽, 송파의 큰 건물: 메리츠타워, 포스코타워 역삼, 강남N타워, 센터필드, 강남세브란스병원, 삼성전자 서울R&D캠퍼스, 하이브랜드, 소피텔 앰배서더 서울과 KT송파빌딩, 타워730, 서울동부지방법원과 서울동부지방공소청, 스타필드시티 위례
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { awning, helipad, inset, long, mass, mix, out, plant, rounded, shift } from "./tour-site-kit.js?v=20261227bangbae2";
import { put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const SILVER = paint("#BCC3C4", MADE.metal), PALE = paint("#DDDFDC", MADE.metal), COAL = paint("#34393D", MADE.metal), INK = paint("#1F2326", MADE.metal), FLINT = paint("#6B777E", MADE.metal), IVORY = paint("#D9D6CE", MADE.stone);
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const over = (m, a, b, h) => h + Math.max(0, m.foot(a, b)); // 땅이 바닥보다 높은 쪽에서는 그만큼 올린다
const skirt = (m, ring, skin, deep = 9) => m.ring(ring, -deep, 0, skin, { blank: true });
const along = (p, q, s) => mix(p, q, s / long(p, q)); // 벽 p-q를 따라 s m
const at = ([a, b], h) => [a, b, h];

// 벽 p-q에 세로로 세운 날개: 창 한 칸의 폭 cell(겉감의 칸과 같게), 몇 칸마다 every, 두께 wide, 내민 길이 deep. 창과 창 사이의 벽에 맞추어 선다
function fins(m, p, q, low, high, cell, every, wide, deep, skin) {
  const l = long(p, q), n = Math.floor(l / cell + 0.02), d = out(p, q, deep), from = (l - n * cell) / 2; if (m.lod) return;
  for (let i = 0; i <= n; i += every) { const s = Math.min(l - wide / 2, Math.max(wide / 2, from + i * cell)), a = along(p, q, s - wide / 2), b = along(p, q, s + wide / 2), c = shift(a, d), e = shift(b, d); m.wall(a, c, low, high, skin); m.wall(c, e, low, high, skin); m.wall(e, b, low, high, skin); }
}
// 잔디: 땅의 높낮이를 따라 6 m 안팎의 조각으로 깐다
function turf(m, a0, b0, a1, b1, skin = "lawn") {
  const n = Math.ceil(Math.abs(a1 - a0) / 6), k = Math.ceil(Math.abs(b1 - b0) / 6), pt = (i, j) => { const a = a0 + ((a1 - a0) * i) / n, b = b0 + ((b1 - b0) * j) / k; return [a, b, m.foot(a, b) + 0.12]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.plate([pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], skin);
}
// 기운 판: 점의 차례가 어느 쪽이든 to [a, b, 위]를 보게 놓는다
function tilt(m, pts, skin, to, more) {
  const n = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return [s[0] + (p[1] - q[1]) * (p[2] + q[2]), s[1] + (p[2] - q[2]) * (p[0] + q[0]), s[2] + (p[0] - q[0]) * (p[1] + q[1])]; }, [0, 0, 0]);
  m.plate(n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? [...pts].reverse() : pts, skin, more);
}

// ── 메리츠타워: 밝은 유리 상자 뒤로 솟은 검은 돌벽과, 꼭대기에서 강남대로 쪽으로 접혀 나온 돛 같은 지붕 ──
export function meritz(m) {
  put(m, 3056.1, -1029, -69.26, 48, 27); level(m, -2, -17, 0.2);
  const L = 8.4, F = 4.1, H = L + F * 25, T = 143, G = "meritzGlass", D = "meritzDark", B = "meritzBlack", S = "meritzSail";
  const nw = [-24, -13.4], sw = [24, -13.4], s1 = [24, 3], s2 = [23.1, 3.6], s3 = [23.1, 4.8], s4 = [24, 5.4], se = [24, 13.4], ne = [-24, 13.4], v = [-20.5, 4], q = [-14, -3], tip = [-26, -15], foot = [nw, sw, s1, s2, s3, s4, se, ne, v];
  skirt(m, foot, B, 10); m.solid(foot, T);
  m.wall(nw, sw, 0, L, "hallGlass"); m.wall(nw, sw, L, H + 1.6, G); m.wall(v, nw, 0, L, "hallGlass"); m.wall(v, nw, L, H + 1.6, G);
  m.wall(sw, s1, 0, L, B); m.wall(sw, s1, L, T, D); m.wall(s4, se, 0, T, B); m.wall(se, ne, 0, L, B); m.wall(se, ne, L, T, "meritzBack");
  m.wall(s1, s2, 0, T, B); m.wall(s2, s3, 0, T, "meritzSlit"); m.wall(s3, s4, 0, T, B);
  m.wall(ne, v, 0, L, B); m.wall(ne, v, L, 131, D, { highB: 131 }); tilt(m, [at(ne, 131), at(v, 131), at(ne, T)], B, [-1, 0, 0]);
  // 유리 상자 위로 물러선 검은 덩어리와, 그 위에 접힌 두 면의 돛
  m.cap([nw, sw, q, v], H, "deckRoof"); m.wall(v, q, H, 124, D, { lowB: H, highB: 124 }); tilt(m, [at(v, 124), at(q, 124), at(v, 131)], B, [-1, -1, 0]);
  m.wall(q, sw, H, 124, D); tilt(m, [at(q, 124), at(sw, 124), at(sw, T)], B, [0, -1, 0]);
  tilt(m, [at(tip, T), at(sw, T), at(q, 124)], S, [0, -1, -1]); tilt(m, [at(tip, T), at(q, 124), at(v, 131)], S, [-1, -1, -1]); tilt(m, [at(tip, T), at(v, 131), at(ne, T)], S, [-1, 0, -1]);
  const lid = [tip, [24.2, -13.6], [24.2, 13.6], [-24.2, 13.6]]; m.prism(lid, T, T + 0.7, SILVER, "roof"); if (!near(m)) return;
  m.wall(sw, nw, H, H + 1.6, G, { blank: true }); m.wall(nw, v, H, H + 1.6, G, { blank: true });
  fins(m, nw, sw, L, H + 1.6, 1.6, 1, 0.1, 0.28, PALE); fins(m, v, nw, L, H + 1.6, 1.6, 1, 0.1, 0.28, PALE); m.box(-8, -13.55, 0.5, 0.5, L, H + 1.8, COAL); // 북쪽에서 셋째 칸의 굵은 이음매
  m.ring([[-24, -13.55], [24, -13.55], [24, -13.3], [-24, -13.3]], L - 0.6, L + 0.4, SILVER); m.ring([[-24, -13.55], [24, -13.55], [24, -13.3], [-24, -13.3]], H + 1.4, H + 1.9, SILVER);
  m.ring(inset([tip, [24.2, -13.6], [24.2, 13.6], [-24.2, 13.6]], 0.6).reverse(), T + 0.7, T + 1.7, "roof", { blank: true }); m.ring(inset(lid, 0.4), T + 0.7, T + 1.7, SILVER); m.cap(inset(lid, 0.4), T + 1.7, SILVER, { holes: [inset(lid, 0.6)] });
  helipad(m, -9, 1, T + 2, 7.4); plant(m, T + 0.7, [[13, 4, 14, 12, 3.4, "louver"], [12, -7, 12, 5, 2.4, "louver"]]);
  m.rod(at(sw, T), at(q, 124), 0.14, SILVER, { sides: 4 }); m.rod(at(tip, T), at(q, 124), 0.14, SILVER, { sides: 4 }); m.rod(at(tip, T), at(v, 131), 0.14, SILVER, { sides: 4 });
  for (const [a, b, k] of [[24, 13, 2.4], [-25, -14, 2.8]]) m.spot([a, b, T + 2], "red", { size: 2.2, blink: k });
  // 강남대로 쪽 들머리: 길게 내민 흰 차양
  const h = over(m, 4, -17, 4.6); awning(m, [-10, -13.5], [12, -13.5], 4.4, h, { thick: 0.6, skin: PALE, posts: 4, light: 1 }); m.wall([-3.3, -13.5], [3.3, -13.5], 0, 3.6, "door", { v: 0 });
  m.sign("메리츠타워", 1, -17.95, h + 0.75, -90, 1, { ink: "#EFEDE6", glow: 2.4, most: 9 }); m.sign("MERITZ", -16, -13.72, H - 3.2, -90, 2.2, { ink: "#F2EFE6", glow: 2.8, most: 11 });
  m.wash(q, sw, H, T, "white", { power: 0.24 }); m.line([23.2, 4.2, L], [23.2, 4.2, T - 1], "white", { power: 0.5, size: 0.16 });
}

// ── 포스코타워 역삼: 네모난 탑을 비스듬히 베어 낸 세모꼴 유리면들. 북동쪽 모서리는 기둥 없이 떠 있다 ──
export function poscoyeoksam(m) {
  put(m, 3507.5, -764.2, 200.72, 42, 28); level(m, 0, -18, 0.2);
  const L = 8.4, N = 111, U = 120, C = 130.6, T = 132.6, E = [-28.2, -13.6], nw = [21, -13.6], n1 = [2.2, -13.6], e1 = [-23.6, -8.5], e2 = [-15.7, 9.8], se = [-19.3, 9.8], c1 = [2.2, -1], c2 = [21, -1], c3 = [2.2, 9.8], sw = [21, 15.1], s1 = [-15.6, 15.1], s2 = [-15.6, 12.4], s3 = [-13.8, 12.4], s4 = [-13.8, 9.8];
  const G = "yeoksamGlass", W = "yeoksamTeal", P = "yeoksamPanel", ring = [E, nw, sw, s1, s2, s3, s4, se], hall = [[-15.5, -9.6], [18, -9.6], [18, 14.4], [-13.6, 14.4], [-13.6, 6]];
  skirt(m, near(m) ? hall : ring, P); m.solid(hall, T); m.ring(near(m) ? hall : ring, 0, L, "yeoksamHall"); if (near(m)) { m.cap(ring, L, PALE, { down: true, dim: 0.25 }); m.cap(ring, 0.03, "paving"); }
  // 북쪽: 가로 살을 두른 곧은 면과, 그 위로 뒤로 누운 매끈한 유리 세모
  m.plate([at(E, L), at(nw, L), at(nw, N), at(n1, N)], "yeoksamLouver"); m.plate([at(E, L), at(n1, N), at(e1, U)], G);
  // 동쪽: 청록빛이 도는 두 세모
  m.plate([at(se, L), at(E, L), at(e2, U)], G); m.plate([at(E, L), at(e1, U), at(e2, U)], W);
  tilt(m, [at(s4, L), at(se, L), at(e2, U), at(s4, U)], P, [0, 1, 0]); m.wall(s3, s4, L, U, P); m.wall(s2, s3, L, U, P); m.wall(s1, s2, L, U, P); m.wall(sw, s1, L, U, "yeoksamSouth"); m.wall(nw, sw, L, N, "yeoksamWest");
  // 하늘로 열린 유리 지붕이 가운데 기둥까지 비스듬히 오른다
  m.plate([at(n1, N), at(nw, N), at(c2, C), at(c1, C)], "yeoksamSky"); m.plate([at(e1, U), at(n1, N), at(c1, C)], "yeoksamSky"); m.plate([at(e2, U), at(e1, U), at(c1, C)], "yeoksamSky"); tilt(m, [at(e2, U), at(c1, C), at(c3, C)], "yeoksamSky", [0, 0, 1]);
  m.cap([[-15.7, 9.8], [2.2, 9.8], [2.2, 15.1], [-15.6, 15.1]], U, "roof"); tilt(m, [at(e2, U), at(c3, U), at(c3, C)], P, [0, 1, 0]);
  tilt(m, [at(nw, N), at(c2, N), at(c2, C)], P, [1, 0, 0]); m.wall([21, -1], sw, N, T, P); m.wall(sw, [2.2, 15.1], U, T, P); m.wall([2.2, 15.1], c3, U, T, P); m.wall(c3, c1, C, T, P); m.wall(c1, c2, C, T, P); m.cap([c1, c2, sw, [2.2, 15.1]], T, "roof"); if (!near(m)) return;
  // 접힌 자리를 따라 그은 은빛 테
  for (const [p, q, r] of [[at(E, L), at(n1, N), 0.3], [at(E, L), at(e2, U), 0.42], [at(E, L), at(e1, U), 0.2], [at(se, L), at(e2, U), 0.5], [at(n1, N), at(e1, U), 0.24], [at(e1, U), at(e2, U), 0.24], [at(n1, N), at(nw, N), 0.24], [at(E, L), at(nw, L), 0.34], [at(E, L), at(se, L), 0.34]]) m.rod(p, q, r, SILVER, { sides: 4 });
  for (const [a, w] of [[20.6, 0.9], [-14.9, 1.4]]) m.box(a, 15.2, w, 0.7, L, a > 0 ? T : U, SILVER);
  // 떠 있는 모서리를 받치는 빗기둥과 로비의 둥근 기둥
  m.rod([-15.2, -8.6, 0], [-26, -12.6, L], 0.42, SILVER); m.rod([-14.6, 5, 0], [-19, 8.6, L], 0.36, SILVER); for (const a of [-9, 0, 9, 18]) m.column(a, -12.4, 0.5, -3, L, SILVER);
  // 옥상 밖으로 내민 헬기장
  m.box(10.5, 7.5, 12, 9, T, T + 1.6, COAL); m.box(11.5, 5.5, 21, 19, T + 1.6, T + 2.2, COAL, { roof: "roof", under: COAL }); helipad(m, 11.5, 5.5, T + 2.4, 7.2); m.spot([20, 14.6, T + 3.4], "red", { size: 2.2, blink: 2.6 }); m.spot([-23.6, -8.5, U + 0.6], "red", { size: 2, blink: 2.3 });
  awning(m, [4, -9.6], [16, -9.6], 3.4, 4.6, { skin: SILVER, light: 1 }); m.wall([6.7, -9.7], [13.3, -9.7], 0, 3.6, "door", { v: 0 }); m.sign("POSCO TOWER", 10, -13.1, 5.2, -90, 0.95, { ink: "#3E464A", glow: 1.4, most: 9 }); m.sign("역삼", 16.2, -13.1, 5.2, -90, 0.95, { ink: "#3E464A", glow: 1.4, most: 4 });
  m.line(at(E, L + 0.4), at(n1, N), "white", { power: 0.4, size: 0.12 }); m.line(at(E, L + 0.4), at(e2, U), "white", { power: 0.4, size: 0.12 }); m.wash([-8, 9.8], [2.2, -1], U, C, "white", { power: 0.18 });
}

// ── 강남N타워: 모서리에서 칼날처럼 갈라지는 두 장의 유리면. 앞은 흰 가로줄, 옆은 촘촘한 세로 날개 ──
export function gangnamntower(m) {
  put(m, 3386, -711.3, 20.8, 28, 53); level(m, 0, -28, 0.2);
  const L = 10.6, F = 4.2, H = L + F * 22, T = 111, A = [-14.4, -25.8], B = [12.6, -25.8], R = [A, B, [12.5, -24.4], [12.5, 27.2], [-11.4, 27.1], [-11.4, 5.9], [-14.4, 6]];
  skirt(m, R, COAL, 10); m.ring(R, 0, L, "nHall", (i) => (i === 3 ? { skin: "nPlain" } : {})); m.solid(R, H);
  m.ring(R, L, H, "nSide", (i) => (i === 0 ? { skin: "nFront" } : i === 1 ? { skin: "nSlit" } : i === 3 ? { skin: "nBack" } : {})); m.cap(R, H, near(m) ? "deckRoof" : "roof");
  // 꼭대기의 가리개: 앞의 것은 모서리 밖까지 나가고 옆의 것보다 높다
  const E = [13.4, -25.86], G = [13.2, -24], K = [13.2, 27.2]; m.wall([-14.4, -25.86], E, H, T, "nCrown"); m.wall([13.4, -25.3], [-14.4, -25.3], H, T, "nCrown"); m.wall(E, [13.4, -25.3], L, T, SILVER); m.wall([12.6, -25.86], E, L, H, COAL); m.wall([13.4, -25.3], [12.5, -25.3], L, H, COAL); m.cap([[-14.4, -25.86], E, [13.4, -25.3], [-14.4, -25.3]], T, SILVER);
  m.wall(G, K, L, T - 2.2, "nSide"); m.wall([12.6, -24], G, L, T - 2.2, COAL); m.wall([12.6, 27.2], [12.6, -24], H, T - 2.2, "nCrown"); m.cap([[12.6, -24], G, K, [12.6, 27.2]], T - 2.2, SILVER); m.wall([-11.4, 5.9], [-14.4, 6], H, T - 3.4, "nCrown"); m.wall([-14.4, 6], [-14.4, -25.3], H, T - 3.4, "nCrown"); m.wall([-13.8, -25.3], [-13.8, 5.4], H, T - 3.4, "nCrown"); if (!near(m)) return;
  m.wall([13.2, 27.2], [12.5, 27.2], L, T - 2.2, COAL);
  for (let i = 0; i < 9; i++) m.box(-13 + i * 3.1, -25.98, 0.34, 0.26, H + 0.8, T - 0.7, PALE); // 앞 가리개의 흰 살
  if (!m.lod) { fins(m, G, K, L, T - 2.2, 1.5, 2, 0.16, 0.3, COAL); fins(m, R[6], A, L, H, 1.5, 2, 0.16, 0.3, COAL); for (let i = 0; i <= 5; i++) m.box(Math.min(12.4, -14.2 + i * 5.4), -25.94, 0.2, 0.24, L, H, SILVER); }
  m.line([12.75, -24.9, L], [12.75, -24.9, H], "warm", { power: 0.7, size: 0.18 }); m.ring([[-14.5, -26], [13.4, -26], [13.4, -25.7], [-14.5, -25.7]], L - 0.7, L + 0.3, COAL);
  m.cap(rect(3.5, -10, 11.6, 26), H + 0.06, "terrace"); plant(m, H, [[-2, 4, 10, 12, 5.6, "nPlain"], [-4, 20, 13, 10, 3.6, "louver"], [6, -16, 8, 9, 3, "louver"]]); helipad(m, -5, -12, H + 1, 5.6); m.spot([13.2, -25.6, T + 0.5], "red", { size: 2.2, blink: 2.5 });
  const h = over(m, 2, -28, 4.8); awning(m, [-7, -25.9], [9, -25.9], 3.4, h, { skin: COAL, light: 1.1 }); m.wall([-2.2, -25.95], [4.4, -25.95], 0, 3.6, "door", { v: 0 }); m.sign("강남N타워", 1, -29.35, h + 0.62, -90, 1.05, { ink: "#EFEDE6", glow: 2.6, most: 9 }); for (const a of [-11, 11]) m.pool(a, -29, 8, 0.9);
}

// ── 센터필드: 겹겹이 물러서는 유리면을 두른 쌍둥이 탑. 가운데가 높고 모서리로 갈수록 계단처럼 낮아지는 꼭대기 ──
function centerfield(m, a0, b0, a1, b1, L) {
  const F = 4.15, H = L + F * 32, vent = L + F * 13, ring = rect(a0, b0, a1, b1), tiers = [[0, 0, H + 4.4], [6, 0.7, H + 8.3], [13.5, 1.4, H + 12.4]]; m.solid(ring, H);
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4], l = long(p, q), G = i % 2 ? "fieldDark" : "fieldFin"; tiers.forEach(([s, d, T], k) => {
    const e = along(p, q, s), f = along(p, q, l - s), a = shift(e, out(p, q, d)), b = shift(f, out(p, q, d)), c = shift(e, out(p, q, d - 0.6)), g = shift(f, out(p, q, d - 0.6)), r = 0.7; if (k && m.lod > 1) return;
    m.wall(a, b, L, vent, G); m.wall(a, b, vent, vent + F, "fieldVent"); m.wall(a, b, vent + F, H, G); m.wall(a, b, H, T, "fieldCrown"); m.wall(g, c, H, T, "fieldCrown"); m.cap([a, b, g, c], T, FLINT); if (!k) return;
    m.wall(shift(a, out(p, q, -r)), a, L, T, FLINT); m.wall(b, shift(b, out(p, q, -r)), L, T, FLINT); m.cap([shift(a, out(p, q, -r)), a, b, shift(b, out(p, q, -r))], L, COAL, { down: true, dim: 0.3 });
    if (k > 1) fins(m, a, b, L, T, 1.5, i % 2 ? 4 : 2, 0.12, i % 2 ? 0.2 : 0.32, i % 2 ? COAL : SILVER);
  }); });
  m.cap(ring, H, near(m) ? "deckRoof" : "roof"); return H;
}
export function centerwest(m) {
  put(m, 4179.7, -380, 20.27, 56, 40); level(m, 12, -28, 0.2); const L = 14.6, a0 = -31, a1 = 25, b0 = -21.6, b1 = 17.6, R = rect(a0, b0, a1, b1), P = rect(-25, b1, 25, 27.4), D = "fieldStone";
  skirt(m, R, D, 14); m.ring(R, 0, L, "fieldShop"); m.ring(P, -14, 0, D, (i) => (i ? { blank: true } : null)); m.ring(P, 0, 12, "fieldShop", (i) => (i ? {} : null)); m.cap(P, 12, "deckRoof"); m.solid(P, 12); const H = centerfield(m, a0, b0, a1, b1, L); if (!near(m)) return;
  m.box(-10, 2, 24, 22, H, H + 6, "fieldVent", { roof: "asanSolar" }); m.box(12, 4, 14, 16, H, H + 4.4, "louver", { roof: "terrace" }); helipad(m, -21, -12, H + 5, 6.4); m.box(-21, -12, 13, 13, H, H + 4.4, "fieldVent", { roof: COAL }); for (const [a, b, k] of [[-3, -22.6, 2.4], [-3, 18.6, 2.8]]) m.spot([a, b, H + 13], "red", { size: 2.4, blink: k });
  // 테헤란로 쪽 들머리: 모서리를 둥글린 밝은 돌벽과 층진 화단, 그 위의 테라스와 큰 유리 차양
  const w = 5.6, turn = Array.from({ length: 7 }, (_, i) => [19 + Math.sin((i * Math.PI) / 12) * 5, -27 + (1 - Math.cos((i * Math.PI) / 12)) * 5]), wall = [[-12, -27], ...turn, [24, -21.5], [-12, -21.5]];
  m.ring(wall, -9, 0, D, { blank: true }); m.ring(wall, 0, w + 0.9, D, (i) => (i === 0 ? null : { blank: true })); m.cap(wall, w, "paving"); m.solid(wall, w); m.wall([-12, -27], [1, -27], 0, w + 0.9, D); m.wall([13, -27], [19, -27], 0, w + 0.9, D); m.wall([1, -27], [13, -27], 4, w + 0.9, D); m.wall([1, -24.6], [13, -24.6], 0, 4, "door", { v: 0 }); m.wall([1, -27], [1, -24.6], 0, 4, D); m.wall([13, -24.6], [13, -27], 0, 4, D); m.cap(rect(1, -27, 13, -24.6), 4, PALE, { down: true }); m.cap(rect(1, -27, 13, -24.6), 0.04, "paving");
  m.sign("CENTERFIELD", 7, -27.02, 5, -90, 0.75, { ink: "#3A3D3E", glow: 1.4, most: 8 }); m.sign("WEST", 7, -27.02, 4.45, -90, 0.34, { ink: "#3A3D3E", glow: 1.4, most: 3 });
  for (const [d, h] of [[2.6, 1.1], [1.6, 2.3], [0.6, 3.5]]) m.box(16.4, -27 - d, 5, 1, -4, h, D, { roof: "lawn" });
  awning(m, [-2, b0], [16, b0], 6, 10.6, { thick: 0.3, skin: "clear", under: "clear" }); for (let i = 0; i < 7; i++) m.rod([-2 + i * 3, b0, 11.7], [-2 + i * 3, b0 - 6, 10.95], 0.1, SILVER, { sides: 4 }); for (const a of [3, 11]) m.pool(a, -29, 9, 1);
  for (const [a, b] of [[-22, -27], [-28, -27.5], [28.5, -14], [29, -2]]) m.tree(a, b, 8.5, 0);
}
export function centereast(m) {
  put(m, 4200.9, -306.4, 20.36, 48, 44); level(m, 32, -10, 0.2); const L = 14.6, a0 = -19.6, a1 = 28.4, b0 = -23.4, b1 = 19.6, R = rect(a0, b0, a1, b1), D = "fieldStone";
  skirt(m, R, D, 12); m.ring(R, 0, L, "fieldShop"); const H = centerfield(m, a0, b0, a1, b1, L);
  for (const [k, d] of [[0, 9], [1, 6.4], [2, 3.8]]) { const r = rect(-14 + k * 5, b1, 28 - k * 2, b1 + d); m.ring(r, k ? k * 4.2 : -9, (k + 1) * 4.2, k ? "fieldStone" : D, (i) => (i ? { blank: true } : null)); m.wall([28 - k * 2, b1 + d + 0.05], [-14 + k * 5, b1 + d + 0.05], k * 4.2 + 0.9, k * 4.2 + 3.4, "fieldShop", { blank: false }); m.cap(r, (k + 1) * 4.2, near(m) ? "lawn" : "roof"); m.solid(r, (k + 1) * 4.2); } if (!near(m)) return; // 북쪽에 층층이 물러선 흰 돌 별채
  m.box(6, 2, 24, 26, H, H + 6, "fieldVent", { roof: "asanSolar" }); m.box(-12, -2, 11, 20, H, H + 4.4, "louver"); m.box(-12, -14, 13, 13, H, H + 4.4, "fieldVent", { roof: COAL }); helipad(m, -12, -14, H + 5, 6.4); for (const [a, b, k] of [[4, -24.4, 2.3], [4, 20.6, 2.7]]) m.spot([a, b, H + 13], "red", { size: 2.4, blink: k });
  // 마당 쪽: 흰 살로 짠 긴 차양과 큰 그림판
  const h = over(m, 4, -27, 5.6); for (let i = 0; i <= 16; i++) m.box(-18 + i * 2.8, b0 - 2.4, 0.22, 3.6, h, h + 0.3, PALE); for (const b of [-0.7, -4.2]) m.box(4.4, b0 + b, 45.2, 0.24, h, h + 0.4, PALE); for (const a of [-17, -3, 11, 25]) m.column(a, b0 - 4, 0.16, -4, h, PALE);
  m.wall([-14, b0 - 0.1], [-6, b0 - 0.1], h + 1, h + 6.4, "poster"); m.wall([a1 + 0.1, -12], [a1 + 0.1, 4], 0, 4, "door", { v: 0 }); awning(m, [a1, -14], [a1, 6], 3.6, 5, { skin: COAL, light: 1 }); m.sign("CENTERFIELD EAST", a1 + 3.65, -4, 5.65, 0, 0.8, { ink: "#EDEBE4", glow: 2.4, most: 11 }); m.sign("JOSUN PALACE", a1 + 3.65, 14, 6.6, 0, 0.8, { ink: "#E8D9B8", glow: 2.4, most: 10 });
  for (const [a, b] of [[33, -20], [33, -26], [33, 12]]) m.tree(a, b, 8, 0);
}

// ── 소피텔 앰배서더 서울: 어긋나게 쌓은 짙은 상자들. 허리께에 밝은 유리 상자 하나가 호수 쪽으로 끼워져 있다 ──
export function sofitel(m) {
  put(m, 9905.6, 833.3, 22.83, 31, 57); level(m, 0, -31, 0.2); const F = 3.3, p0 = 7.6, p1 = 22, g1 = 25.4, k0 = g1 + F * 10, k1 = k0 + 14, H = k1 + F * 13, T = H + 14.6, X = "sofitelRoom", V = "sofitelStripe", K = "sofitelBlack";
  const P = rect(-15.4, -28.4, 15.4, 28.4), hall = inset(P, 3.4), low = rect(-14.6, -27.2, 10.4, -14), side = [[-14.6, -14], [10.4, -14], [10.4, -20], [13, -20], [13, -15], [15.2, -15], [15.2, 28], [-14.6, 28]];
  skirt(m, near(m) ? hall : P, K); if (near(m)) { m.ring(hall, 0, p0, "hallGlass"); m.cap(P, 0.03, "paving"); m.cap(P, p0, COAL, { down: true, dim: 0.3 }); for (let i = 0; i < 5; i++) for (const b of [-27, 27]) m.box(-13.6 + i * 6.8, b, 1.3, 1.3, -2, p0, "sofitelStone"); for (const b of [-16, -5, 6, 17]) for (const a of [-14, 14]) m.box(a, b, 1.3, 1.3, -2, p0, "sofitelStone"); } else m.ring(P, 0, p0, K);
  m.solid(hall, H); m.ring(P, p0, p1, "sofitelBase", (i) => (i === 1 ? { skin: "sofitelZebra" } : {})); m.cap(P, p1, "deckRoof"); // 밑동
  m.ring(inset(P, 3.2), p1, g1, K); if (near(m)) { m.cap(rect(-14.6, -27.2, 13, 28), g1, COAL, { down: true, dim: 0.35 }); for (let i = 0; i < 5; i++) m.box(-13.6 + i * 5.6, -26.6, 0.9, 0.9, p1, g1, "sofitelStone"); for (const b of [-22, -14, 0, 14, 24]) m.tree(14.2, b, 3, 3, p1); m.ring(inset(P, 0.15), p1, p1 + 1.1, "clear"); }
  // 객실: 앞쪽 상자는 층마다 가로줄, 뒤쪽 긴 몸은 세로줄
  for (const [h, k, s] of [[g1, k1 - 2, 0], [k1 - 2, H, 0.7]]) m.ring(low.map(([a, b]) => [a + s, b]), h, k, X, (i) => (i === 2 ? null : {}));
  m.ring(side, g1, H, V, (i) => (i === 0 ? null : i < 4 ? { skin: K } : i === 7 ? { skin: X } : {})); m.cap([...low.slice(0, 2), ...side.slice(2)], H, "roof");
  // 허리의 밝은 상자와 그 옆의 빈 틈, 꼭대기의 밝은 테
  m.box(-3.6, -19.6, 25.6, 19.4, k0, k1, "sofitelSky", { roof: "deckRoof", under: COAL }); if (near(m)) { m.box(11.4, -20.6, 3.4, 13.4, k1 - 5.4, k1 - 1.6, INK); for (const b of [-26.6, -20]) m.box(12.6, b, 0.7, 0.7, k1 - 5.4, k1 - 1.6, "sofitelStone"); }
  const top = rect(-15.6, -28.6, 7, -8), rest = rect(-14.2, -27.6, 12.8, 27.8); m.ring(top, H, T, "sofitelCrown", (i) => (i === 2 ? null : {})); m.ring(rest, H, T - 4.4, "sofitelCrown"); if (!near(m)) { m.cap(top, T, "roof"); m.cap(rest, T - 4.4, "roof"); return; }
  m.cap(top, H, COAL, { down: true, dim: 0.3 }); m.ring([...inset(top, 0.5)].reverse(), H, T, "sofitelCrown", { blank: true }); m.ring([...inset(rest, 0.5)].reverse(), H, T - 4.4, "sofitelCrown", { blank: true }); m.cap(top, T, COAL, { holes: [inset(top, 0.5)] }); m.cap(rest, T - 4.4, COAL, { holes: [inset(rest, 0.5)] }); m.cap(rest, H + 0.05, "roof");
  m.box(2.6, 4, 12, 34, H, H + 8, K, { roof: "terrace" }); m.box(-8.6, 3, 8, 44, H, H + 7, "louver", { roof: "asanSolar" }); helipad(m, 2.6, -18, H + 8.6, 6); m.box(2.6, -18, 12, 12, H, H + 8, "louver");
  m.sign("SOFITEL", -4.4, -28.65, T - 7, -90, 3.4, { ink: "#F2EFE6", glow: 3, most: 16 }); m.spot([-15, -28, T + 0.8], "red", { size: 2.2, blink: 2.4 }); m.spot([12, 27, T - 3.6], "red", { size: 2.2, blink: 2.8 });
  awning(m, [-9, -25], [9, -25], 6.4, 5.2, { skin: INK, light: 1.1 }); m.wall([-3.3, -25.1], [3.3, -25.1], 0, 3.6, "door", { v: 0 }); m.sign("SOFITEL AMBASSADOR SEOUL", 0, -31.45, 5.9, -90, 0.7, { ink: "#EFE3C6", glow: 2.6, most: 12 }); m.rim(rect(-16.4, -29.3, 9.2, -10), k0 - 0.1, "warm", { power: 0.5, size: 0.14 });
}

// ── KT송파빌딩: 가로줄이 또렷한 짙은 유리 탑. 모서리에 은빛 띠, 옆면에는 비늘처럼 엇갈린 날개 ──
export function ktsongpa(m) {
  put(m, 9954.7, 859.1, 22.63, 34, 44); level(m, 0, -25, 0.2); const L = 9.6, F = 4.15, H = L + F * 27, T = H + 6, R = rect(-16.9, -21.9, 16.9, 21.9), hall = inset(R, 3), K = "sofitelBlack";
  skirt(m, near(m) ? hall : R, K); m.solid(hall, H); if (near(m)) { m.ring(hall, 0, L, "hallGlass"); m.cap(R, 0.03, "paving"); m.cap(R, L, PALE, { down: true, dim: 0.3 }); for (const [p, q, n] of [[R[0], R[1], 5], [R[1], R[2], 6], [R[2], R[3], 5], [R[3], R[0], 6]]) for (let i = 0; i < n; i++) { const [a, b] = mix(p, q, i / n); m.box(a * 0.955, b * 0.965, 1.1, 1.1, -2, L, "sofitelStone"); } } else m.ring(R, 0, L, K);
  m.ring(R, L, H, "ktFin", (i) => (i % 2 ? {} : { skin: "ktFloor" })); m.ring(R, H, T, "ktCrown"); if (!near(m)) { m.cap(R, T, "roof"); return; }
  m.cap(R, H, "roof"); m.ring([...inset(R, 0.5)].reverse(), H, T, "ktCrown", { blank: true }); m.cap(R, T, COAL, { holes: [inset(R, 0.5)] }); for (const [a, b] of R) m.box(a * 0.985, b * 0.988, 0.75, 0.75, L, T + 0.4, SILVER); fins(m, R[1], R[2], L, T, 1.5, 2, 0.14, 0.34, COAL); fins(m, R[3], R[0], L, T, 1.5, 2, 0.14, 0.34, COAL);
  m.box(0, 13, 28, 12, H, H + 5, "louver", { roof: "asanSolar" }); m.box(10, 1, 9, 9, H, H + 4.4, "louver", { roof: "asanSolar" }); m.box(-3.4, -3.4, 17, 17, H, H + 3.6, "louver", { roof: "terrace" }); helipad(m, 7, -12, H + 4.4, 5.6); m.spot([-16, -21, T + 1], "red", { size: 2.2, blink: 2.5 }); m.spot([16, 21, T + 1], "red", { size: 2.2, blink: 2.9 });
  awning(m, [-6, -18.9], [6, -18.9], 5.4, 5, { skin: INK, light: 1 }); m.wall([-3.3, -19], [3.3, -19], 0, 3.6, "door", { v: 0 }); m.sign("KT송파빌딩", 0, -24.4, 5.62, -90, 0.9, { ink: "#EFEDE6", glow: 2.4, most: 8 });
  // 두 건물 사이의 낮은 별채
  const [x, y] = [-28.5, 7.4]; m.box(x, y, 21, 17, -3, 0, K); m.box(x, y, 21, 17, 0, 13, "sofitelZebra", { roof: "deckRoof" }); m.solid(rect(x - 10.5, y - 8.5, x + 10.5, y + 8.5), 13); plant(m, 13, [[x + 2, y + 1, 12, 11, 3, "louver"]]);
}

// ── 타워730: 흰 세로 날개를 촘촘히 두른 옥빛 유리 탑. 모서리가 갈라진 가리개 위에 쿠팡 간판이 있다 ──
export function tower730(m) {
  put(m, 9278.4, 1050.4, -64.66, 54, 36); level(m, -10, -21, 0.2); const L = 10, F = 4.05, H = L + F * 25, T = H + 8.6, A = [-27, -18], B = [27, -18], C = [27, 18], D = [-27, 18], R = [A, B, C, D], hall = inset(R, 2.6), W = "t730White";
  skirt(m, near(m) ? hall : R, W); m.solid(hall, H); m.ring(near(m) ? hall : R, 0, L, "t730Hall"); if (near(m)) { m.cap(R, L, PALE, { down: true, dim: 0.3 }); m.cap(R, 0.03, "paving"); for (let i = 0; i < 7; i++) for (const b of [-17, 17]) m.column(-26 + i * 8.65, b, 0.5, -2, L, PALE); for (const b of [-5.6, 5.6]) for (const a of [-26, 26]) m.column(a, b, 0.5, -2, L, PALE); }
  m.wall(A, B, L, H, "t730Fin"); m.wall(C, D, L, H, "t730Fin"); m.wall(A, B, H, T, "t730Crown"); m.wall(C, D, H, T, "t730Crown");
  { let b = -18; for (const [w, k] of [[3, W], [8.5, 0], [1.8, W], [5.2, 0], [1.8, W], [12.2, 0], [3.5, W]]) { m.wall([27, b], [27, b + w], L, H + 3.4, k || "t730End"); if (k && !m.lod) m.box(27.15, b + w / 2, 0.5, w, L, H + 3.6, k); b += w; } } // 남쪽 끝: 흰 세로 띠 넷과 그 사이의 유리
  m.wall(D, [-27, 15.2], L, H, "t730Louver"); m.wall([-27, 15.2], [-27, -14.6], L, H, "t730End"); m.wall([-27, 15.2], [-27, -14.6], H, T - 1, "t730Crown"); m.wall([-27, -14.6], A, L, H, "t730Louver"); m.wall(D, [-27, 15.2], H, T - 4.4, "t730Louver"); m.cap(R, H, near(m) ? "deckRoof" : "roof"); if (!near(m)) return;
  // 옥상 가리개의 안쪽
  m.wall([27, -17.4], [-27, -17.4], H, T, "t730Fin", { blank: true }); m.wall([-27, 17.4], [27, 17.4], H, T, "t730Fin", { blank: true }); m.wall([-26.4, -14.6], [-26.4, 18], H, T - 1, "t730End", { blank: true }); m.wall([26.4, 18], [26.4, -18], H, H + 3.4, W); m.cap([A, B, [27, -17.4], [-27, -17.4]], T, PALE); m.cap([[-27, 17.4], [27, 17.4], C, D], T, PALE); m.cap([[-27, -14.6], [-26.4, -14.6], [-26.4, 15.2], [-27, 15.2]], T - 1, PALE); m.wall([-27, -17.4], A, H, T, PALE); m.wall(D, [-27, 17.4], H, T, PALE); m.wall([-26.4, -14.6], [-27, -14.6], H, T - 1, PALE);
  fins(m, A, B, L, T, 1.5, 1, 0.12, 0.42, PALE); fins(m, C, D, L, T, 1.5, 2, 0.12, 0.42, PALE); for (let i = 1; i <= 8; i++) for (const b of [-18.1, 18.1]) m.box(0, b, 54, 0.5, L + i * 3 * F - 0.3, L + i * 3 * F + 0.3, PALE); for (let i = 0; i <= 6; i++) m.box(-27.1, -14.4 + i * 4.9, 0.3, 0.2, L, T - 1, PALE);
  m.box(-1, 0, 30, 14, H, H + 6, W, { roof: "roof" }); for (const b of [-12.4, 12.4]) m.cap(rect(-25, b - 4, 14, b + 4), H + 0.06, "terrace"); plant(m, H, [[21, -8, 9, 14, 4, "louver"], [21, 8, 9, 13, 3.4, "louver"]]); m.spot([-26.6, -17.6, T + 0.8], "red", { size: 2.2, blink: 2.4 }); m.spot([26.6, 17.6, T + 0.8], "red", { size: 2.2, blink: 2.8 });
  // 북쪽 끝 꼭대기의 쿠팡 간판: 글자마다 색이 다르다
  { const t = 6, y = T - 7.2; for (const [s, ink, b] of [["cou", "#6A4638", 3.4], ["p", "#B8483C", -0.9], ["a", "#C98A3A", -3], ["n", "#7E9A4E", -5.1], ["g", "#4F86A6", -7.2]]) m.sign(s, -27.3, b, y, 180, t, { ink, glow: 2.6, most: 9 }); } m.sign("TOWER 730", 19, -18.55, T - 5, -90, 2, { ink: "#4B5557", glow: 2, most: 13 });
  // 송파대로 쪽 마당: 흰 액자 같은 별채와 들머리
  m.box(-13, -27, 9, 7, -2, 6.4, PALE); m.wall([-16.9, -30.56], [-9.1, -30.56], 0.4, 5.8, "t730Hall"); m.wall([-8.44, -29.8], [-8.44, -24.2], 0.4, 5.8, "t730Hall"); m.wall([-17.56, -24.2], [-17.56, -29.8], 0.4, 5.8, "t730Hall"); m.solid(rect(-17.5, -30.5, -8.5, -23.5), 6.4);
  awning(m, [2, -15.4], [14, -15.4], 6, 4.8, { skin: PALE, light: 1.1 }); m.wall([4.7, -15.5], [11.3, -15.5], 0, 3.6, "door", { v: 0 }); for (const [a, b] of [[-24, -25], [20, -25], [26, -26], [-32, -8], [-32, 6]]) m.tree(a, b, 7, 0);
}

// ── 강남세브란스병원: 작은 창이 나란한 흰 병동 둘과 그 앞의 갈색 별관, 짙은 격자창의 남쪽 병동, 길가의 둥근 유리 별채 ──
export function dogokward(m) {
  put(m, 4615.2, -1521.3, 24.12, 90, 90); level(m, 46, -34, 0.2); const F = 3.75, W = "dogokWard", N = "dogokBlank", X = rect(-28, 38, 57, 57), Y = rect(-28, -8, 55, 11), Z = rect(-23, -25.5, 41, -8.1), hx = F * 9 + 1.6, hy = F * 9, hz = 15;
  for (const [r, h] of [[X, hx], [Y, hy]]) { skirt(m, r, N, 14); mass(m, r, 0, h, W, { roof: "roofGreen", side: (i) => (i % 2 ? { skin: N } : {}) }); m.solid(r, h); }
  skirt(m, Z, "dogokBrick", 12); mass(m, Z, 0, hz, "dogokBrown", { roof: "roofGreen", side: (i) => (i === 2 ? { skin: "dogokBrick", blank: true } : {}) }); m.solid(Z, hz);
  const link = rect(-42, 11, -28, 38), yard = rect(20, 11, 54.6, 38); m.prism(link, -14, 22, N, "deckRoof"); m.solid(link, 22); m.ring(yard, -12, 0, N, { blank: true }); m.ring(yard, 0, 9, "dogokLow"); m.cap(yard, 9, "deckRoof"); m.solid(yard, 9); if (!near(m)) return;
  // 동쪽 끝: 앞 병동에는 짙은 유리가 둥글게 튀어나오고, 뒤 병동은 세로 홈만 있는 흰 벽
  m.lathe(55, 1.6, [[2.9, F], [2.9, hy - 0.6]], "dogokBay", { from: -90, to: 90, n: 10, squash: 1 }); m.cap(arc(55, 1.6, 2.9, -90, 90, 10), hy - 0.6, IVORY); m.cap(arc(55, 1.6, 2.9, -90, 90, 10), F, IVORY, { down: true }); m.box(57.1, 47, 0.3, 1.6, 4, hx - 2, "dogokSlot"); m.box(57.1, 41, 0.3, 0.8, 4, hx - 2, IVORY);
  for (const [a, b, w, d, t, h] of [[14, 5, 16, 9, 6.6, hy], [-14, 6, 12, 8, 5.4, hy], [38, 5, 12, 8, 3.6, hy], [4, 47, 20, 10, 7, hx], [-18, 48, 12, 9, 5, hx], [34, 48, 14, 9, 4.4, hx]]) m.box(a, b, w, d, h - 1.1, h + t, N, { roof: "deckRoof" }); plant(m, hy - 1.1, [[26, 5, 6, 7, 3.4], [-24, 1, 5, 8, 3]]); plant(m, hx - 1.1, [[20, 50, 8, 7, 3.4], [48, 49, 9, 7, 3]]);
  m.sign("강남세브란스병원", 40, -7.9, hy + 0.15, -90, 2.2, { ink: "#33527E", glow: 2.8, most: 18 }); m.sign("강남세브란스병원", 57.05, 47, hx - 4.6, 0, 1.9, { ink: "#33527E", glow: 2.8, most: 15 });
  // 정문: 별관 앞의 흰 차양과 유리 온실 같은 들머리
  const h = over(m, 24, -33, 5); m.ring(rect(11, -33, 38, -25.6), 0, h, "hallGlass", (i) => (i === 2 ? null : {})); m.prism(rect(10.4, -34.6, 38.6, -25.6), h, h + 0.6, PALE, "greenhouse", { under: PALE }); m.wall([21.7, -33.1], [28.3, -33.1], 0, 3.6, "door", { v: 0 }); m.solid(rect(11, -33, 38, -25.6), h); awning(m, [-10, -25.5], [10, -25.5], 5, over(m, 0, -29, 4.4), { skin: PALE, posts: 4, light: 0.9 }); m.pool(24, -38, 10, 1); m.sign("본관", 24.5, -34.65, h + 0.65, -90, 1.1, { ink: "#EFEDE6", glow: 2.6, most: 4 });
  // 언주로를 따라 길게 앉은 푸른 지붕의 별채
  { const r = rect(64.8, 14, 72.4, 59); m.ring(r, -14, 0, N, { blank: true }); const g = Math.min(m.foot(72.4, 20), m.foot(72.4, 50)) + 5; m.ring(r, Math.min(0, g - 5), g, N, { blank: true }); m.cap(r, g, "roofGreen"); m.wall([72.45, 17], [72.45, 56], g - 4.2, g - 0.5, "dogokBay", { v: 0 }); m.solid(r, g); m.box(69, 60.2, 3.4, 0.5, g - 3, g + 3.4, PALE); m.sign("강남세브란스병원", 72.5, 36, g - 0.9, 0, 0.8, { ink: "#EDEBE4", glow: 2.8, most: 8 }); }
}
export function dogoksouth(m) {
  put(m, 4615.2, -1521.3, 24.12, 90, 90); level(m, 46, -34, 0.2); const F = 3.65, L = 8.4, H = L + F * 8, G = "dogokGrid", B = "dogokBeige", N = "dogokBlank", T = [[-17, -89], [2, -87], [4.5, -82], [3.6, -61], [2.2, -52], [0.6, -45.5], [-17, -45.5]];
  const foot = [[-30, -90], [-6, -92], [3, -90], [7.4, -86.4], [8.6, -81], [6.8, -60], [4, -45], [-30, -45]]; skirt(m, foot, "dogokPlain", 9); m.ring(foot, 0, L, "dogokBase", (i) => (i === 7 ? { skin: "dogokPlain" } : {})); m.cap(foot, L, "deckRoof"); m.solid(foot, L);
  m.ring(T, L, H, G, (i) => (i === 4 || i === 5 ? { skin: B } : i === 6 ? { skin: "dogokPlain" } : {})); m.cap(T, H, "roof"); m.ring(T, H, H + 1.2, "dogokPlain", { blank: true }); m.solid(T, H);
  const w = rect(-44, -84, -17, -45.5), n = rect(-44, -45.5, -12, -25.6); m.prism(w, -14, 23, N, "deckRoof"); m.solid(w, 23); m.ring(n, -14, 0, N, { blank: true }); m.ring(n, 0, 15, "dogokLow"); m.cap(n, 15, "deckRoof"); m.solid(n, 15); if (!near(m)) return;
  m.ring([...inset(T, 0.3)].reverse(), H, H + 1.2, "dogokPlain", { blank: true }); m.box(-9, -78, 13, 15, H, H + 6, PALE); m.box(-8, -55, 13, 14, H, H + 6, PALE); plant(m, H, [[-7, -66.5, 9, 7, 4, "louver"]]); m.box(-30, -62, 14, 16, 23, 27.6, N, { roof: "deckRoof" }); plant(m, 15, [[-28, -36, 12, 9, 3]]);
  const p = T[2], q = T[3]; if (!m.lod) fins(m, p, q, L, H, 2.9, 1, 0.3, 0.3, IVORY); awning(m, foot[5], foot[6], 4, over(m, 8, -52, 4.8), { skin: PALE, posts: 3, light: 0.9 }); m.sign("강남세브란스병원 2동", 5.6, -52.5, over(m, 8, -52, 4.8) + 1, 8, 1, { ink: "#33527E", glow: 2.4, most: 11, out: 4.2 });
  // 길가의 둥근 유리 별채와 흰 벽
  const g = m.foot(60, -75), k = [58.3, -77.3]; m.lathe(...k, [[7.4, g - 4], [7.4, g + 0.8]], N, { n: 24 }); m.lathe(...k, [[7.4, g + 0.8], [7.4, g + 7.4]], "dogokDrum", { n: 24 }); m.lathe(...k, [[7.8, g + 7.4], [7.8, g + 8.8]], PALE, { n: 24 }); m.cap(circle(...k, 7.8, 24), g + 8.8, PALE, { holes: [circle(...k, 5.4, 18)] }); m.lathe(...k, [[5.4, g + 8.8], [5.4, g + 7.2]], PALE, { n: 18 }); m.cap(circle(...k, 5.4, 18), g + 7.2, "deckRoof"); m.solid(circle(...k, 7.4, 12), g + 8.8);
  const wing = [[56, -70.6], [65.6, -72], [62.6, -44], [54, -44]]; m.prism(wing, g - 5, g + 7.6, N, "deckRoof"); m.wall([65.9, -72.4], [62.9, -43.6], g - 4, g + 9.6, "dogokPanel"); m.wall([62.6, -43.6], [65.6, -72.4], g + 7, g + 9.6, PALE); m.solid(wing, g + 7.6);
  for (const [a, b] of [[44, -52], [36, -58], [46, -62], [30, -48]]) m.tree(a, b, 7, 3);
}

// ── 삼성전자 서울R&D캠퍼스: 밝은 돌 밑동 위에 연둣빛에서 푸른빛으로 바뀌는 세로 날개의 유리 상자 여섯. 한쪽에는 흰 가로 살이 튀어나온다 ──
const RND = 13.2;
function lab(m, a0, b0, a1, b1, skin, white, { green = 2, tall = 5, floors = 7 } = {}) {
  const L = RND + 1.2, H = L + tall * floors, T = H + 3.4, R = rect(a0, b0, a1, b1), l = [a1 - a0, b1 - b0]; m.solid(R, H);
  m.ring(inset(R, 0.8), RND, L, "rndSlot", { blank: true }); m.ring(R, L, H, skin, (i) => (i === white ? { skin: "rndLouver" } : {})); m.ring(R, H, T, `${skin}Top`); if (!near(m)) { m.cap(R, H + 1, "roof"); return; }
  m.cap(R, L, PALE, { down: true, dim: 0.3 }); m.cap(R, H, "roof"); m.ring([...inset(R, 0.25)].reverse(), H, T, `${skin}Top`, { blank: true }); m.ring(inset(R, -0.12), H - 0.2, H + 0.25, PALE);
  const [ca, cb] = [(a0 + a1) / 2, (b0 + b1) / 2], wide = l[0] * 0.62, deep = l[1] * 0.42, k = green === 2 ? 1 : green === 0 ? -1 : 0, j = green === 1 ? -1 : green === 3 ? 1 : 0; m.box(ca + j * 4, cb - k * 4, wide, deep, H, H + 5.2, "rndPent", { roof: "deckRoof" }); plant(m, H + 5.2, [[ca + j * 4, cb - k * 4, wide * 0.8, deep * 0.55, 1.6, "louver"]]);
  const [p, q] = [R[green], R[(green + 1) % 4]], d = out(p, q, -4.4), e = long(p, q); m.cap([shift(mix(p, q, 0.04), out(p, q, -1)), shift(mix(p, q, 0.04), out(p, q, -8)), shift(mix(p, q, 0.96), out(p, q, -8)), shift(mix(p, q, 0.96), out(p, q, -1))].reverse(), H + 0.3, "lawn"); for (let i = 0; i < 6; i++) { const s = shift(mix(p, q, 0.08 + i * 0.168), d); m.tree(...s, 3.6, i % 3 ? 0 : 4, H + 0.3); } if (m.lod || !e) return;
  // 흰 가로 살: 층마다 두 줄, 모서리를 돌아 조금 더 나간다
  { const s = R[white], t = R[(white + 1) % 4], u = out(s, t, 1.1), v = [(t[0] - s[0]) / long(s, t), (t[1] - s[1]) / long(s, t)], ends = [shift(s, [-v[0] * 0.9, -v[1] * 0.9]), shift(t, [v[0] * 0.9, v[1] * 0.9])]; for (let i = 0; i < floors; i++) for (const y of [0.35, 3.2]) { const h = L + i * tall + y; m.prism([ends[0], shift(ends[0], u), shift(ends[1], u), ends[1]], h, h + 0.22, PALE, PALE, { under: PALE }); } }
  for (let i = 0; i < 4; i++) if (i !== white) fins(m, R[i], R[(i + 1) % 4], L, H, 1.5, 3, 0.14, 0.45, "rndFin");
}
const base = (m, ring, holes = {}, roof = "deckRoof", h = RND) => { skirt(m, ring, "rndStone", 12); mass(m, ring, 0, h, "rndStone", { holes, roof, lip: 0.9, inside: IVORY }); m.solid(ring, h - 0.9); };
export function rndab(m) {
  put(m, 2552.2, -4577.3, 48.33, 100, 90); level(m, 42, 2, 0.2); const V = "rndSlot", Q = "rndGlass";
  base(m, rect(-46, 11.1, 35.8, 51.2), { 0: [[24, 74, 1, 9.6, 1.4, Q]], 1: [[4, 17, 6.4, 11, 0.8, V], [21, 37, 4.6, 11.4, 1, Q]], 2: [[8, 34, 6, 11, 0.8, V], [42, 74, 2.6, 5, 0.8, V]] }); base(m, rect(-6, -46.5, 77, -7.3), { 0: [[8, 40, 6, 11, 0.8, V], [48, 76, 3, 11, 1, Q]], 1: [[4, 18, 6, 11, 0.8, V], [22, 36, 4, 11.4, 1, Q]], 2: [[6, 40, 1, 9.6, 1.4, Q]] });
  for (const [r, h] of [[rect(-70, 11.1, -46, 51.2), 9.4], [rect(-48.6, -46.5, -6, -7.3), 9.4], [rect(-25.3, -7.3, 18, 11.1), 7.6]]) { m.ring(r, -12, 0, "rndStone", { blank: true }); m.ring(r, 0, h, "rndLow"); m.cap(r, h, "lawn"); m.solid(r, h); if (near(m)) { m.ring([...inset(r, 0.4)].reverse(), h, h + 0.9, IVORY); m.ring(r, h, h + 0.9, IVORY); } }
  m.wall([18, -7.3], [18, 11.1], 0, 7.6, "rndGlass"); lab(m, -38, 12.6, 35, 50.4, "rndBlue", 0); lab(m, 3, -45.6, 76.2, -8.4, "rndTeal", 0); if (!near(m)) return;
  awning(m, [18, -6], [18, 10], 6, 4.8, { skin: PALE, posts: 3, light: 1 }); m.sign("SAMSUNG", 35.9, 31, RND - 1.4, 0, 1.2, { ink: "#3B5B93", glow: 2.6, most: 12 }); for (const [a, b] of [[42, 20], [44, 32], [42, 44], [82, -14], [83, -28], [82, -40], [24, 2]]) m.tree(a, b, 7.5, 0);
}
export function rndc(m) {
  put(m, 2687.4, -4576.7, -41.11, 60, 56); level(m, 0, 34, 0.2); base(m, rect(-29.7, -28, 29.7, 28), { 0: [[6, 26, 6, 11, 0.8, "rndSlot"], [32, 54, 3, 5.4, 0.8, "rndSlot"]], 1: [[6, 24, 5.6, 11, 0.8, "rndSlot"], [28, 50, 1, 9.6, 1.4, "rndGlass"]], 2: [[8, 30, 1, 9.8, 1.6, "rndGlass"], [36, 54, 6, 11, 0.8, "rndSlot"]], 3: [[6, 28, 6, 11, 0.8, "rndSlot"]] });
  lab(m, -28.6, -21, 28.6, 27, "rndGreen", 1, { green: 2 }); if (!near(m)) return; m.cap(rect(-29, -27.4, 29, -21.6), RND - 0.8, "lawn"); awning(m, [-8, 28], [-21, 28], 6, over(m, -14, 32, 4.8), { skin: PALE, posts: 3, light: 1 }); m.sign("SAMSUNG", 12, 28.05, RND - 1.4, 90, 1.2, { ink: "#3B5B93", glow: 2.6, most: 12 }); for (const [a, b] of [[-24, 36], [4, 37], [18, 36], [36, -10], [36, 8]]) m.tree(a, b, 7.5, 0);
}
export function rndde(m) {
  put(m, 2568.6, -4417.6, 49.31, 90, 100); level(m, -30, -26, 0.2); base(m, rect(-49.5, 12, 30.4, 53.3), { 0: [[4, 26, 1, 9.8, 1.4, "rndGlass"]], 2: [[8, 34, 6, 11, 0.8, "rndSlot"], [42, 72, 3, 5.4, 0.8, "rndSlot"]], 3: [[4, 16, 6, 11, 0.8, "rndSlot"], [20, 37, 3, 11.4, 1, "rndGlass"]] }); base(m, rect(-24.7, -57.9, 43, -8), { 0: [[6, 30, 6, 11, 0.8, "rndSlot"], [36, 62, 1, 9.6, 1.4, "rndGlass"]], 1: [[5, 24, 6, 11, 0.8, "rndSlot"]], 3: [[6, 22, 1, 9.8, 1.4, "rndGlass"], [28, 46, 6, 11, 0.8, "rndSlot"]] });
  const r = rect(-24.6, -8, 30.3, 12); m.ring(r, -12, 0, "rndStone", { blank: true }); m.ring(r, 0, 8.6, "rndGlass"); m.cap(r, 8.6, "lawn"); m.solid(r, 8.6); lab(m, -48.6, 13.2, 29.6, 52.4, "rndBlue", 0); lab(m, -23.8, -57, 42.2, -13, "rndTeal", 0); if (!near(m)) return;
  awning(m, [-24.7, 10], [-24.7, -6], 7, over(m, -29, 2, 4.8), { skin: PALE, posts: 3, light: 1 }); m.sign("SAMSUNG", -24.8, -20, RND - 1.4, 180, 1.2, { ink: "#3B5B93", glow: 2.6, most: 12 }); for (const [a, b] of [[-56, 20], [-57, 34], [-56, 47], [-31, -20], [-32, -34], [-31, -50]]) m.tree(a, b, 7.5, 0);
}
export function rndf(m) {
  put(m, 2670.8, -4452.1, -41.34, 60, 38); level(m, -4, -24, 0.2); base(m, [[-31, -18.4], [29.9, -18.4], [29.6, 19.6], [-29.7, 17.5]], { 0: [[8, 30, 1, 9.8, 1.6, "rndGlass"], [36, 54, 6, 11, 0.8, "rndSlot"]], 1: [[5, 30, 6, 11, 0.8, "rndSlot"]], 3: [[5, 28, 6, 11, 0.8, "rndSlot"]] });
  lab(m, -28.6, -17.4, 28.6, 16.4, "rndGreen", 1, { green: 0 }); if (!near(m)) return; awning(m, [-22, -18.4], [-9, -18.4], 6, over(m, -15, -22, 4.8), { skin: PALE, posts: 3, light: 1 }); m.sign("SAMSUNG", 14, -18.45, RND - 1.4, -90, 1.2, { ink: "#3B5B93", glow: 2.6, most: 12 }); for (const [a, b] of [[-26, -26], [2, -27], [16, -26], [-37, 0]]) m.tree(a, b, 7.5, 0);
}

// ── 하이브랜드: 금속판을 두른 판 하나에, 흰 세로 날개가 늘어선 휜 유리면이 기대선 탑 ──
export function hibrandtower(m) {
  put(m, 3790, -4869.4, -47.2, 65, 30); level(m, 2, -19, 0.2); const L = 9, F = 4.5, mid = L + F * 6, H = L + F * 17, K = 95, b1 = 14.8, P = "hiPanel", front = Array.from({ length: 13 }, (_, i) => [-10 + (43 * i) / 12, -11.8 - 3 * Math.sin((Math.PI * i) / 12)]), slab1 = rect(-32.6, -15, -14.4, b1), body = [...front, [33, b1], [-14.4, b1], [-14.4, -8], [-10, -8]], end = front.length;
  skirt(m, slab1, P); skirt(m, body, P); m.ring(slab1, 0, K, P, (i) => (i === 1 ? { blank: true } : i ? { skin: "hiSide" } : {})); m.cap(slab1, K, near(m) ? "deckRoof" : "roof"); m.solid(slab1, K);
  m.bend(front, 0, L, "hiHall"); m.bend(front, L, mid, "hiLow"); m.bend(front, mid, H, "hiGlass"); for (const [i, k] of [[end - 1, "hiGlass"], [end, "hiSide"], [end + 2, "louver"], [end + 3, "louver"]]) { const p = body[i], q = body[(i + 1) % body.length]; m.wall(p, q, 0, L, P); m.wall(p, q, L, H, k); } m.cap(body, H, "roof"); m.solid(body, H); if (!near(m)) { m.box(12, 0, 34, 20, H, 93, P, { roof: "roof" }); return; }
  m.ring(slab1.map(([a, b]) => [a * 0.985 - 0.35, b * 0.97]).reverse(), K - 1.4, K, P, { blank: true }); m.wall([-26, -15.06], [-21, -15.06], 4, 42, "hiSlot"); for (const h of [mid, H - 0.4]) { const r = [...front.map(([a, b]) => [a, b - 1.3]), ...[...front].reverse()]; m.prism(r, h - 0.3, h + 0.3, PALE, PALE, { under: PALE }); } // 허리의 굵은 가로 턱
  for (let i = 0; i <= 11; i++) { const t = i / 11, a = -9.8 + 42.6 * t, b = -11.8 - 3 * Math.sin(Math.PI * t); m.box(a, b - 0.55, 0.32, 1.1, mid + 0.3, H + 3, PALE); }
  // 유리면 뒤로 물러선 옥탑과 넓게 내민 납작한 지붕
  m.box(9, 1, 34, 20, H, 91, "louver"); m.box(8, -2.5, 38, 26, 91, 91.9, PALE, { under: PALE }); for (const b of [-6, 0.6, 7.2]) m.box(16, b, 24, 3, 91.9, 92.6, "greenhouse", { roof: "greenhouse" }); for (const a of [-9, 3, 15, 26]) m.rod([a, -13.6, H], [a, -13.6, 91], 0.24, PALE, { sides: 4 }); helipad(m, -23.5, 0, K + 0.4, 7.4); plant(m, K, [[-23.5, 11.4, 14, 5, 2.4]]);
  [..."하이브랜드"].forEach((t, i) => { m.sign(t, 0.5 + i * 4.3, -15.7, 87.2, -90, 4.6, { ink: "#6E5C8C", glow: 3, most: 6 }); m.sign(t, -32.68, 9.5 - i * 4.4, K - 7.4, 180, 5.4, { ink: "#A8413C", glow: 3, most: 6 }); }); m.spot([-32, -14, K + 0.8], "red", { size: 2.2, blink: 2.5 });
  awning(m, [4, -14.4], [20, -14.4], 4.6, 5, { skin: PALE, posts: 4, light: 1 }); m.wall([8.7, -14.95], [15.3, -14.95], 0, 3.6, "door", { v: 0 });
}
// 판매동: 분홍빛 돌벽, 옥상에 엇갈려 앉은 크림색 둥근 지붕과 주차장으로 오르는 둥근 진입로 둘
export function hibrandmall(m) {
  put(m, 3791.1, -4755.4, 42.42, 156, 70); level(m, -86, 0, 0.2); const H = 20, W = "hiStone", V = "hiVault", R = [[-78.5, -35], [58.6, -34.8], [71.4, -21.6], [71.4, 22.2], [58.3, 35.2], [-78.7, 34.2]];
  skirt(m, R, W, 14); m.ring(R, 0, H, "hiMall", (i) => (i === 5 ? { skin: "hiShop" } : {})); m.solid(R, H); m.cap(R, H, near(m) ? "deckRoof" : "roof");
  for (const [a, b, w] of [[-54, 17.5, 13], [-23, 17.8, 13], [8.6, 18.8, 13], [-2.6, 1.6, 15], [8.9, -14.7, 13], [-23.5, -15, 13], [-52.2, -14, 13]]) { m.box(a, b, 29, w, H, H + 2.2, W, { roof: null }); m.vault([a - 14.7, b], [a + 14.7, b], w + 0.5, H + 2.2, 2.6, V, { ends: "hiGable", n: 6 }); }
  for (const b of [17.8, -13.3]) m.vault([33, b], [57.8, b], 14.6, H + 2.6, 2.2, PALE, { n: 6, under: PALE });
  for (const b of [32, -32]) { const c = [69.4, b], r = 10.8, line = [[r, -12]]; for (let i = 0; i <= 4; i++) line.push([r, i * 5 + 1.4, W], [r, Math.min(H + 3.2, i * 5 + 5), i < 4 ? "hiRamp" : W]); m.lathe(...c, line, W, { n: m.lod ? 14 : 28 }); m.cap(circle(...c, r, 28), H + 3.2, "deckRoof", near(m) ? { holes: [circle(...c, 4.6, 16)] } : {}); if (near(m)) { m.lathe(...c, [[4.6, H + 3.2], [4.6, H - 9]], "hiRamp", { n: 16 }); m.cap(circle(...c, 4.6, 16), H - 9, INK); m.lathe(...c, [[r, H + 3.2], [r, H + 4.3], [r - 0.3, H + 4.3], [r - 0.3, H + 3.2]], IVORY, { n: 28 }); } m.solid(circle(...c, r, 12), H + 3.2); }
  if (!near(m)) return; m.ring(R, H, H + 1.3, W, { blank: true }); m.ring([...inset(R, 0.4)].reverse(), H, H + 1.3, W, { blank: true }); m.cap(R, H + 1.3, IVORY, { holes: [inset(R, 0.4)] });
  // 가운데 하늘마당: 붉은 벽돌 바닥과 채광창
  m.cap(rect(-60, -7, -11, 10.5), H + 0.06, "paving"); for (let i = 0; i < 8; i++) m.lathe(-55 + i * 5.6, i % 2 ? 4.6 : -1.6, [[1.3, H], [1.2, H + 0.8], [0, H + 1.4]], "clear", { n: 10 });
  // 매헌로 쪽 얼굴: 돌기둥 사이의 큰 유리와 들머리, 층을 나누는 띠
  for (let i = 0; i <= 8; i++) { const b = -34.4 + i * 8.6; m.box(-79, b, 1.6, 1.8, -8, H + 2.2, W); } m.box(-81, 0, 5.6, 22, -8, 15, W, { roof: "deckRoof" }); m.wall([-83.86, 9.6], [-83.86, -9.6], 0, 13.4, "hiShop"); awning(m, [-83.8, 9], [-83.8, -9], 4, 5.2, { skin: PALE, posts: 3, light: 1.1 }); m.wall([-83.95, 3.3], [-83.95, -3.3], 0, 3.6, "door", { v: 0 }); m.sign("하이브랜드", -83.9, 0, 15.5, 180, 2.4, { ink: "#A8413C", glow: 3, most: 14 }); m.sign("HI BRAND", -79.9, -22, 17.2, 180, 2, { ink: "#A8413C", glow: 3, most: 12 });
  // 남동쪽 골목: 들쭉날쭉한 가게들과 노란 차양
  for (let i = 0; i < 12; i++) { const a = -70 + i * 10.6, d = i % 2 ? 3 : 4.6, g = Math.max(0, m.foot(a, -39)); m.box(a, -34.8 - d / 2, 9.4, d, -9, g + (i % 2 ? 5 : 8.4), W, { roof: "deckRoof" }); m.wall([a - 4, -34.9 - d], [a + 4, -34.9 - d], g + 0.2, g + 3.6, "hiShop"); awning(m, [a - 4.2, -34.8 - d], [a + 4.2, -34.8 - d], 1.9, g + 3.7, { thick: 0.3, skin: "hiYellow", under: "hiYellow" }); }
  for (let i = 0; i < 11; i++) m.box(-68 + i * 11.4, 35, 1.4, 1.2, -9, H + 1.4, W);
}

// ── 서울동부지방법원: 흰 세로 날개를 두른 높은 판이 낮은 돌집 위에 올라앉고, 잔디에는 흰 공을 맞잡은 하늘빛 두 사람 ──
function finslab(m, a0, b0, a1, b1, L, H, more) { // 앞뒤에 흰 날개를 세운 판. 양끝은 흰 벽
  const R = rect(a0, b0, a1, b1); m.ring(R, L, H, "djFin", (i) => (more?.[i] === null ? null : i % 2 ? { skin: "djStone", blank: true, ...more?.[i] } : { ...more?.[i] })); m.cap(R, H, near(m) ? "deckRoof" : "roof"); m.solid(R, H); return R;
}
function person(m, a, b, g, tall, turn, skin) { // 다면체로 깎은 사람: 다리 둘, 몸, 머리, 앞으로 뻗은 팔
  const k = tall / 6, c = Math.cos(turn), s = Math.sin(turn), at3 = (f, l, h) => [a + (f * c - l * s) * k, b + (f * s + l * c) * k, g + h * k], leg = (l, f) => { m.rod(at3(f, l, 0), at3(f * 0.3, l, 1.7), 0.24 * k, skin, { sides: 5, thin: 0.3 * k }); m.rod(at3(f * 0.3, l, 1.7), at3(0, l * 0.8, 3.2), 0.3 * k, skin, { sides: 5, thin: 0.42 * k }); };
  leg(0.36, 0.5); leg(-0.36, -0.4); m.rod(at3(0, 0, 3), at3(0, 0, 3.9), 0.56 * k, skin, { sides: 6, thin: 0.46 * k }); m.rod(at3(0, 0, 3.9), at3(0.05, 0, 4.9), 0.46 * k, skin, { sides: 6, thin: 0.74 * k }); m.rod(at3(0.05, 0, 4.9), at3(0.05, 0, 5.15), 0.74 * k, skin, { sides: 6, thin: 0.16 * k }); const h = at3(0.1, 0, 0); m.lathe(h[0], h[1], [[0.16 * k, g + 5.05 * k], [0.36 * k, g + 5.5 * k], [0.32 * k, g + 5.85 * k], [0, g + 6 * k]], skin, { n: 6 });
  for (const l of [0.7, -0.7]) { m.rod(at3(0.05, l, 4.85), at3(0.4, l * 1.1, 3.9), 0.2 * k, skin, { sides: 5, thin: 0.16 * k }); m.rod(at3(0.4, l * 1.1, 3.9), at3(1.5, l * 0.5, 3.8), 0.16 * k, skin, { sides: 5, thin: 0.12 * k }); }
}
export function dongbucourt(m) {
  put(m, 11112.8, -2536.3, 23.61, 100, 90); level(m, -12, -30, 0.2); const W = "djWing", D = "djStone", lw = 20, le = 16, H = 57;
  const w = [[-68, -21.3], [-14, -21.3], [-14, -7.6], [-22.5, -7.6], [-22.5, 3.8], [-37, 3.8], [-37, 41.4], [-68, 41.4]], e = [[1, -21.3], [3.4, -31], [6.6, -41], [10.6, -51.8], [48.9, -51.8], [48.9, 46.3], [5, 46.3], [5, -7.6], [1, -7.6]], g = rect(-14, -20.4, 1, -7.6);
  for (const [r, h] of [[w, lw], [e, le]]) { skirt(m, r, D, 6); m.ring(r, 0, h, W); m.solid(r, h); if (near(m)) { m.ring(r, h, h + 1.4, D, { blank: true }); m.ring([...inset(r, 0.4)].reverse(), h, h + 1.4, D, { blank: true }); m.cap(r, h + 1.4, IVORY, { holes: [inset(r, 0.4)] }); m.ring(inset(r, -0.18), h + 0.1, h + 0.7, IVORY); } m.cap(r, h, "deckRoof"); }
  m.wall(g[0], g[1], 0, lw + 1, "djGlass"); m.wall(g[2], g[3], 0, lw + 1, "djGlass"); m.cap(g, lw + 1, "deckRoof"); m.solid(g, lw);
  finslab(m, -58, -19.4, 28.5, -7.6, lw - 0.5, H); m.ring(rect(-55, -7.6, -34, 2.4), lw - 0.5, H - 1, D, (i) => (i ? { blank: true } : null)); m.cap(rect(-55, -7.6, -34, 2.4), H - 1, "roof"); finslab(m, 5.6, -7.6, 28.5, 26, le - 0.5, H - 0.6, { 0: null, 1: { skin: "djFin", blank: false } }); if (!near(m)) return;
  // 꼭대기: 날개가 지붕 위로 조금 더 솟고, 그 뒤로 햇빛판이 길게 눕는다
  for (const [p, q] of [[[-58, -19.4], [28.5, -19.4]], [[5.6, -7.6], [-34, -7.6]], [[28.5, -7.6], [28.5, 26]], [[28.5, 26], [5.6, 26]]]) { if (m.lod) { m.wall(p, q, H, H + 1.6, D, { blank: true }); continue; } fins(m, p, q, lw - 0.4, H + 1.8, 3.6, 1, 0.5, 0.9, IVORY); m.wall(p, q, H - 0.4, H + 0.6, D, { blank: true }); }
  m.plate([[-56, -18, H + 0.5], [27, -18, H + 0.5], [27, -9, H + 2.6], [-56, -9, H + 2.6]], "asanSolar"); m.wall([27, -9], [-56, -9], H, H + 2.6, D, { blank: true }); m.ring(rect(-55, -7.6, -34, 2.4), H - 1, H + 2, D, { blank: true }); m.cap(rect(-55, -7.6, -34, 2.4), H + 2, "deckRoof"); plant(m, H - 0.6, [[17, 6, 15, 10, 3, "louver"], [17, 18, 15, 7, 2.6, "louver"]]);
  m.cap(rect(-65, 6, -40, 39), lw + 0.05, "lawn"); m.cap(rect(-54, 6, -51, 39), lw + 0.1, "paving"); m.cap(rect(32, -48, 46, 43), le + 0.05, "lawn"); m.cap(rect(38, -48, 40.4, 43), le + 0.1, "paving"); for (const [a, b] of [[-60, 14], [-45, 30], [-59, 34]]) m.tree(a, b, 3.4, 0, lw); for (const [a, b] of [[35, -40], [44, -20], [35, 10], [44, 34]]) m.tree(a, b, 3.4, 0, le);
  { const a = -17, b = -19.5; m.sign("서울동부지방법원", a + 2, b - 1.05, H - 4.4, -90, 3.4, { ink: "#33528C", glow: 2.8, most: 30 }); }
  // 들머리: 돌기둥이 늘어선 유리 앞의 검은 차양, 그 위에 선 푸른 글자
  for (let i = 0; i < 6; i++) m.box(-13.2 + i * 2.75, -21, 0.9, 1.4, -2, 12.8, D); m.box(-6.5, -21, 15, 1.2, lw - 0.8, lw + 1.6, D); awning(m, [-19, -21.5], [2, -21.5], 8, 4.9, { thick: 0.7, skin: "dnInk", under: PALE, posts: 4, r: 0.34, light: 1.1 }); m.sign("서울동부지방법원", -9, -29.4, 5.65, -90, 1.35, { ink: "#33528C", glow: 2.6, most: 15 }); m.wall([-9.8, -20.5], [-3.2, -20.5], 0, 3.6, "door", { v: 0 });
  // 잔디와 하늘빛 조각
  { const y = Math.min(m.foot(-19.4, -43.2), m.foot(-13.4, -43.2)) + 0.1, sky = paint("#7FBCC8", MADE.metal); turf(m, -31, -57, -2, -33); person(m, -19.4, -43.2, y, 6.2, 0, sky); person(m, -13.4, -43.2, y, 5.4, Math.PI, sky); m.lathe(-16.5, -43.2, Array.from({ length: 9 }, (_, i) => { const t = -Math.PI / 2 + (i * Math.PI) / 8; return [Math.max(0, Math.cos(t) * 0.85), y + 4.6 + Math.sin(t) * 0.85]; }), PALE, { n: 14, smooth: true }); m.solid(circle(-19.4, -43.2, 0.9, 6), y + 5); m.solid(circle(-13.4, -43.2, 0.9, 6), y + 5); }
  for (const [a, b] of [[-40, -33], [-50, -36], [-60, -32], [-34, -29]]) m.tree(a, b, 7, 3);
}
// ── 서울동부지방공소청: 흰 날개를 두른 높은 판과, 앞뒤로 뻗어 안마당을 감싸는 낮은 날개채 ──
export function dongbuprosec(m) {
  put(m, 10941.8, -2613.3, 25.03, 90, 90); level(m, 0, -24, 0.2); const D = "djStone", H = 57, l = 18, a0 = -39, a1 = 38, b0 = -16.7, b1 = 9.9;
  const L = [[-45.8, -49.1], [-24, -49.1], [-18.3, -16.7], [-14, 9.9], [-14.1, 19.2], [-17.9, 45.9], [-45.8, 45.9]], E = [[23.8, -49.1], [45.7, -49.1], [45.7, 46], [17.8, 46], [13.9, 19.2], [13.9, 9.9], [18.2, -16.7]];
  for (const r of [L, E]) { skirt(m, r, D, 6); m.ring(r, 0, l, "djWing"); m.cap(r, l, "deckRoof"); m.solid(r, l); if (near(m)) { m.ring(r, l, l + 1.4, D, { blank: true }); m.ring([...inset(r, 0.4)].reverse(), l, l + 1.4, D, { blank: true }); m.cap(r, l + 1.4, IVORY, { holes: [inset(r, 0.4)] }); } }
  const c = rect(-18.6, b0 + 1.2, 18.4, b1); skirt(m, c, D, 6); m.ring(c, 0, 13.4, "djGlass"); m.solid(c, H); finslab(m, a0, b0, a1, b1, 13.4, H); if (!near(m)) return;
  m.cap(rect(-18.6, b0, 18.4, b0 + 1.2), 13.4, PALE, { down: true }); for (const [p, q] of [[[a0, b0], [a1, b0]], [[a1, b1], [a0, b1]]]) { if (m.lod) m.wall(p, q, H, H + 1.6, D, { blank: true }); else { fins(m, p, q, 13.4, H + 1.8, 3.6, 1, 0.5, 0.9, IVORY); m.wall(p, q, H - 0.4, H + 0.6, D, { blank: true }); } } for (let i = 0; i < 8; i++) m.box(-17.5 + i * 5, b0 + 0.6, 1, 1.4, -3, 13.4, D);
  // 옥상: 흰 바닥 위의 햇빛판 두 줄과 기계실
  m.ring(rect(a0, b0, a1, b1), H, H + 1.2, D, (i) => (i % 2 ? { blank: true } : null)); for (const [x0, y0, x1, y1] of [[-24, -15, 16, -9], [-26, 2, 14, 8.4]]) m.plate([[x0, y0, H + 0.4], [x1, y0, H + 0.4], [x1, y1, H + 2], [x0, y1, H + 2]], "asanSolar", { both: true }); m.box(-31, -3, 11, 15, H, H + 4, D, { roof: "deckRoof", blank: true }); m.box(27, -3, 13, 16, H, H + 4, D, { roof: "deckRoof", blank: true }); plant(m, H, [[-4, -3.4, 24, 6, 2.6, "louver"]]);
  for (const r of [rect(-43, -34, -27, -20), rect(28, -34, 43, -20)]) m.cap(r, l + 0.05, "lawn"); for (const a of [-35, 35]) m.plate([[a - 8, -47, l + 0.4], [a + 8, -47, l + 0.4], [a + 8, -37, l + 2.2], [a - 8, -37, l + 2.2]], "asanSolar", { both: true }); for (let i = 0; i < 4; i++) m.vault([22, 18 + i * 7], [42, 18 + i * 7], 3, l + 0.6, 1, "greenhouse", { n: 4, ends: PALE }); m.box(-33, 30, 18, 20, l, l + 4, D, { roof: "deckRoof", blank: true });
  // 앞마당과 들머리
  awning(m, [-9, b0 + 1.1], [9, b0 + 1.1], 9.4, 5, { thick: 0.7, skin: "dnInk", under: PALE, posts: 4, r: 0.34, light: 1.1 }); m.sign("서울동부지방공소청", 0, b0 - 8.4, 5.75, -90, 1.35, { ink: "#33528C", glow: 2.6, most: 16 }); m.sign("서울동부지방공소청", 0, b0 - 1.05, H - 4.4, -90, 3.4, { ink: "#33528C", glow: 2.8, most: 30 }); m.wall([-3.3, b0 + 1.1], [3.3, b0 + 1.1], 0, 3.6, "door", { v: 0 });
  for (const a of [-12.5, 12.5]) { turf(m, a - 5, -52, a + 5, -30); for (const b of [-34, -40, -46]) m.tree(a, b, 4.6, 3); }
}

// ── 스타필드시티 위례: 모서리의 네모난 돌 액자와 그 위의 베이지색 띠, 꼭대기를 두른 하늘빛 유리 상자 ──
export function starfieldwirye(m) {
  put(m, 13635.4, -2914.1, 267.5, 157, 85); level(m, -82, -43, 0.2); const n = -78.5, w = -39.2, e = 34.3, s0 = 43, s1 = 77.5, P = 29, B = 39.6, H = 53.5, G = 46, S = "sfBeige", V = "sfSky", M = "sfRib", at2 = rounded(s0, w, s1, 41.9, 9, 4, true).slice(0, -1).map(([a, b]) => [a, b]);
  const R = [[n, w], [s0, w], [s0, e], [-57.9, e], [-57.9, 45.6], [n, 45.6]], low = [...at2, [s0, 41.9]]; skirt(m, R, S, 8); skirt(m, low, S, 8); m.solid(R, G); m.solid(low, 30);
  // 서쪽 얼굴: 액자, 가게, 갈색 골판 탑, 주차장의 가로 살
  const wall = (a, b, h, k, skin, more) => m.wall([a, w], [b, w], h, k, skin, more); wall(n, -52, 0, P, near(m) ? "sfFrame" : "sfGlass"); wall(-52, -2, 0, 14.4, "sfShop"); wall(-52, -2, 14.4, P, S); wall(n, -2, P, B, S); wall(n, -2, B, H, V); wall(-2, 26, 0, H - 3, M); wall(26, s0, 0, H - 6, "sfPark");
  // 북쪽 얼굴
  const north = (b, c, h, k, skin, more) => m.wall([n, b], [n, c], h, k, skin, more); north(-9, w, 0, P, near(m) ? "sfFrame" : "sfGlass"); north(27, -9, 0, 10, "sfShop"); north(27, -9, 10, P, S); north(27, w, P, B, S); north(27, w, B, H, V); north(36, 27, 0, H - 5, M); north(45.6, 36, 0, B, S);
  m.wall([-57.9, 45.6], [n, 45.6], 0, B, S); m.wall([-57.9, e], [-57.9, 45.6], 0, B, S); m.wall([s0, e], [-57.9, e], 0, 22, S); m.wall([s0, e], [-57.9, e], 22, G + 1.2, "sfPark"); m.wall([s0, w], [s0, e], 28, G + 1.2, S); m.ring(low, 0, 30, "sfPark", (i) => (i === low.length - 1 ? null : {}));
  m.cap([[n, w], [s0, w], [s0, e], [-57.9, e], [-57.9, 27], [n, 27]], G, near(m) ? "lawn" : "roof"); m.wall([-57.9, e], [-57.9, 27], B, G + 1.2, S); m.wall([-57.9, 27], [n + 14, 27], B, G + 1.2, S); m.cap(low, 30, "deckRoof"); const bar = [[n, w], [-2, w], [-2, w + 11], [n + 12, w + 11], [n + 12, 27], [n, 27]]; m.wall(bar[1], bar[2], G, H, S); m.wall(bar[2], bar[3], G, H, "sfShop"); m.wall(bar[3], bar[4], G, H, "sfShop"); m.wall(bar[4], bar[5], B, H, S); m.cap(bar, H, near(m) ? "deckRoof" : "roof"); m.cap(rect(n, 27, -57.9, 45.6), B, near(m) ? "deckRoof" : "roof"); m.ring(rect(-2, w, 26, w + 9), G, H - 3, M, (i) => (i ? {} : null)); m.cap(rect(-2, w, 26, w + 9), H - 3, "roof"); m.ring(rect(n, 27, n + 14, 36), B, H - 5, M, (i) => (i === 3 ? null : {})); m.cap(rect(n, 27, n + 14, 36), H - 5, "roof"); if (!near(m)) return;
  // 모서리 액자: 두 층 높이로 뚫린 유리와 검은 차양
  m.wall([n + 3.4, w - 0.04], [-55.4, w - 0.04], 0, P - 3.4, "sfGlass"); m.wall([n - 0.04, -12.4], [n - 0.04, w + 3.4], 0, P - 3.4, "sfGlass"); const box = (a0, b0, a1, b1, h, k) => m.box((a0 + a1) / 2, (b0 + b1) / 2, Math.abs(a1 - a0), Math.abs(b1 - b0), h, k, "sfFrame"); box(n - 1, w - 1, n + 2.6, w + 2.6, -4, P); box(-55.6, w - 1, -52, w + 0.4, -4, P); box(n + 2.6, w - 1, -55.6, w + 0.4, P - 3.6, P); box(n - 1, -12.6, n + 0.4, -9, -4, P); box(n - 1, w + 2.6, n + 0.4, -12.6, P - 3.6, P);
  awning(m, [n + 3, w - 0.1], [-56, w - 0.1], 4.6, 8, { thick: 0.6, skin: "dnInk", under: "dnInk", light: 1.1 }); awning(m, [n - 0.1, -13], [n - 0.1, w + 3], 4.6, 8, { thick: 0.6, skin: "dnInk", under: "dnInk", light: 1.1 }); m.wall([-70.3, w - 0.12], [-63.7, w - 0.12], 0, 3.6, "door", { v: 0 }); m.sign("Starfield CITY", -67, w - 4.75, 8.7, -90, 1.3, { ink: "#C4473D", glow: 2.8, most: 11 });
  // 가게 줄: 층을 나누는 턱과 이름 줄, 가로등 높이의 처마
  for (const h of [4.8, 9.6, 14.4]) m.box(-27, w - 0.35, 50, 0.7, h - 0.2, h + 0.2, IVORY); m.sign("Starfield", n - 0.12, w + 15.5, H - 9.6, 180, 5.6, { ink: "#C4342C", glow: 3, most: 18 }); m.sign("CITY", n - 0.12, w + 4.8, H - 8.4, 180, 6.6, { ink: "#C4342C", glow: 3, most: 12 }); m.sign("Starfield", 9.4, w - 0.17, H - 13, -90, 5, { ink: "#C4342C", glow: 3, most: 15 }); m.sign("CITY", 19.4, w - 0.17, H - 12.2, -90, 5.8, { ink: "#C4342C", glow: 3, most: 10 }); for (const [t, a] of [["E-MART TRADERS", 12], ["CGV", 12]]) m.sign(t, a, w - 0.15, t === "CGV" ? 14 : 17, -90, 1.6, { ink: "#E0E0DB", glow: 2.8, most: 16 }); m.wall([7, w - 0.12], [17, w - 0.12], 22, 35, "poster"); m.wall([n - 0.12, 33.6], [n - 0.12, 29.4], 18, 34, "poster");
  m.box(-59, w - 0.06, 19, 0.5, B + 2.4, H - 1.6, "sfShow"); m.box((n - 2) / 2 - 1, w - 0.1, 76, 0.4, H - 0.3, H + 0.3, PALE); m.box(n - 0.05, -6, 0.4, 66, H - 0.3, H + 0.3, PALE); m.box((n - 2) / 2 - 1, w - 0.1, 76, 0.5, B - 0.2, B + 0.25, PALE); m.box(n - 0.05, -6, 0.5, 66, B - 0.2, B + 0.25, PALE);
  // 옥상 정원과 남쪽의 낮은 둥근 끝
  const wrap = [[s0, w], [s0, e], [-57.9, e]]; for (let i = 0; i < 2; i++) m.wall(wrap[i + 1], wrap[i], G, G + 1.2, S, { blank: true }); m.wall([26, w], [s0, w], G, G + 1.2, S); m.cap(rect(-56, -8, 20, -3), G + 0.05, "paving"); m.cap(circle(-30, 8, 9, 20), G + 0.06, "terrace"); m.cap(circle(-4, 6, 7, 20), G + 0.06, "paving"); for (const [a, b, t, k] of [[-46, 4, 5, 0], [-44, 18, 5.6, 0], [-32, 22, 5, 4], [-18, 20, 5.6, 0], [-14, -14, 5, 0], [2, 18, 5, 4], [8, -12, 5.6, 0], [-40, -16, 5, 0], [14, 8, 5, 0], [-26, -17, 5, 4]]) m.tree(a, b, t, k, G);
  for (let i = 0; i < 3; i++) for (const b of [-6, 9]) m.box(26 + i * 5.4, b, 4.4, 13, G + 0.6, G + 5, PALE, { roof: "louver" }); m.box(4, 26, 10, 9, G, G + 5, S, { roof: "deckRoof", blank: true }); m.box(-43, 28.4, 24, 10, G, G + 6, S, { roof: "deckRoof", blank: true });
  { const g = [[s0 + 6, w + 14], [s1 - 9, w + 18], [s1 - 9, 41.9 - 18], [s0 + 6, 41.9 - 14]]; m.prism(g, 30, 32.4, PALE, "greenhouse"); m.ring(low, 30, 31.2, S, (i) => (i === low.length - 1 ? null : { blank: true })); } for (const h of [9, 16, 23]) m.ring(low.map(([a, b]) => [a, b]), h, h + 0.8, IVORY, (i) => (i === low.length - 1 ? null : {}));
  for (let i = 0; i < 8; i++) m.tree(-46 + i * 12, w - 6.4, 7.4, i % 2 ? 0 : 4);
}
