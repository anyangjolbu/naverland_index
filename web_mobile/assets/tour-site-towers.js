// 종로와 을지로, 서소문의 큰 건물: 센트로폴리스, 센터원, 페럼타워, SK서린빌딩, 그랑서울, D타워, 트윈트리타워, 대한상공회의소, 서울시립미술관, 한화빌딩, 두산타워
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226inside17";
import { awning, helipad, inset, long, mass, mix, out, plant, plot, sheet, shift, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside17";
import { put } from "./tour-site-hanok.js?v=20261226inside17";
import { stairs } from "./tour-site-stone.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const BRONZE = paint("#4F4A43", MADE.metal), GOLD = paint("#94774B", MADE.metal), RUSSET = paint("#8A6245", MADE.metal), COAL = paint("#404244", MADE.metal), INK = paint("#1E2225", MADE.metal), SILVER = paint("#B9C0C2", MADE.metal), SAND = paint("#BDB19B", MADE.stone), PEARL = paint("#D9D7CF", MADE.stone), CARVED = paint("#C9C5B9", MADE.stone), SHADE = paint("#2C3234", 0.18), RED = paint("#A2473C", MADE.metal), EARTH = paint("#7A6150");
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const over = (m, a, b, h) => h + Math.max(0, m.foot(a, b)); // 땅이 바닥보다 높은 쪽에서는 그만큼 올린다
const skirt = (m, ring, skin, deep = 9) => m.ring(ring, -deep, 0, skin, { blank: true });
const along = (p, q, s) => mix(p, q, s / long(p, q)); // 벽 p-q를 따라 s m

// 벽 p-q에 세로로 세운 날개: 창 한 칸의 폭 cell(겉감의 칸과 같게), 몇 칸마다 every, 두께 wide, 내민 길이 deep. 창과 창 사이의 벽에 맞추어 선다
function fins(m, p, q, low, high, cell, every, wide, deep, skin) {
  const l = long(p, q), n = Math.floor(l / cell + 0.02), d = out(p, q, deep), from = (l - n * cell) / 2; if (m.lod) return;
  for (let i = 0; i <= n; i += every) { const s = Math.min(l - wide / 2, Math.max(wide / 2, from + i * cell)), a = along(p, q, s - wide / 2), b = along(p, q, s + wide / 2), c = shift(a, d), e = shift(b, d); m.wall(a, c, low, high, skin); m.wall(c, e, low, high, skin); m.wall(e, b, low, high, skin); }
}
const finned = (m, ring, sides, ...how) => { for (const i of sides) fins(m, ring[i], ring[(i + 1) % ring.length], ...how); };
// 속이 빈 테: 바깥 고리에서 안으로 thick
function hoop(m, ring, thick, low, high, skin) { const r = inset(ring, thick); m.ring(ring, low, high, skin); m.ring([...r].reverse(), low, high, skin); m.cap(ring, high, skin, { holes: [r] }); m.cap(ring, low, skin, { down: true, dim: 0.3, holes: [r] }); }
// 고리를 따라 선 네모 기둥
function piers(m, ring, gap, wide, low, high, skin, back = 0.5) { ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(long(p, q) / gap)), d = out(p, q, -back), t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; for (let k = 0; k < n; k++) { const [a, b] = shift(mix(p, q, (k + 0.5) / n), d); m.box(a, b, wide, wide, low, high, skin, { turn: t }); if (!m.lod) m.posts.push([...m.at([a, b]), wide * 0.6, high + m.base]); } }); }
// 바닥에서 앞마당으로 내려가는 계단
const steps = (m, a0, a1, b0, b1, h, more) => { m.base -= h; stairs(m, a0, a1, b0, b1, h, more); m.base += h; };

// ── 센트로폴리스: 창살을 엇갈려 짠 듯한 짙은 유리 탑 둘. 밑동은 밝은 돌 격자이고 1층은 옛길을 따라 비워 두었다 ──
function centro(m, R, B) {
  const F = 4.25, low = 20.4, H = low + F * 22, top = H + 5; skirt(m, B, "centroPlain");
  if (near(m)) { const hall = inset(B, 2.8); m.ring(hall, 0, 6.4, "hallGlass"); mass(m, B, 6.4, low, "centroStone", { roof: "deckRoof", under: PEARL }); piers(m, B, 7.2, 1.1, -1, 6.4, SAND, 0.6); m.cap(B, 0.03, "paving"); m.solid(hall, low); } else { mass(m, B, 0, low, "centroStone", { roof: "deckRoof" }); }
  let h = low; [4, 5, 4, 5, 4].forEach((n, k) => { mass(m, R, h, h + n * F, k % 2 ? "centroFine" : "centroFin", { roof: null }); if (k && near(m)) m.ring(inset(R, -0.12), h - 0.25, h + 0.25, BRONZE); h += n * F; });
  mass(m, R, H, top, "centroCrown", { roof: "roof", lip: 5.4 }); m.solid(R, top); finned(m, R, R.map((_, i) => i).filter((i) => long(R[i], R[(i + 1) % R.length]) > 8), low, top, 1.5, 3, 0.16, 0.36, BRONZE);
  return top;
}
export function centroa(m) {
  put(m, -932.7, 7255, 0, 36, 60); level(m, -24, 6, 0.2); const R = [[-18, -29.8], [-0.8, -29.8], [-0.8, -26.2], [17.9, -26.2], [18, 29.8], [-1.9, 29.8], [-1.9, 24.6], [-17.8, 24.6]], top = centro(m, R, R); if (!near(m)) return;
  plant(m, top - 5.4, [[-6, -2, 11, 38, 6.6, "centroPlain"], [10, 14, 9, 20, 4, "louver"], [9, -14, 9, 14, 3.4, "louver"]]); m.spot([16, 28, top + 1], "red", { size: 2.2, blink: 2.4 });
  m.sign("CENTROPOLIS", -18.05, -4, 15.34, 180, 1, { ink: "#3F3A34", glow: 1.4, most: 14 }); m.sign("공평도시유적전시관", 8, -26.25, 10.72, -90, 0.9, { ink: "#3F3A34", glow: 1.4, most: 12 }); awning(m, [-17.9, 2], [-18, -12], 4, 5.2, { skin: BRONZE, light: 0.9 });
}
export function centrob(m) {
  put(m, -870.7, 7217, 0, 60, 34); level(m, 0, -22, 0.9); const R = [[-29.9, -15.8], [24.4, -15.9], [24.4, 3.8], [31.7, 3.8], [31.7, 16.4], [-26.2, 16.4], [-26.3, -3.5], [-29.9, -3.5]], B = [[-29.9, -15.8], [31.5, -15.9], [31.7, 16.4], [-26.2, 16.4], [-26.3, -3.5], [-29.9, -3.5]], top = centro(m, R, B); if (!near(m)) return;
  plant(m, top - 5.4, [[-2, -1, 38, 10, 6.6, "centroPlain"], [10, 11, 30, 6, 3.6, "louver"]]); m.spot([30, 15, top + 1], "red", { size: 2.2, blink: 2.7 }); m.ring(inset([[24.4, -15.6], [31.3, -15.6], [31.3, 3.8], [24.4, 3.8]], 0.2), 20.4, 21.5, "clear");
  m.sign("CENTROPOLIS", -4, -15.95, 15.34, -90, 1, { ink: "#3F3A34", glow: 1.4, most: 14 }); awning(m, [-12, -15.8], [4, -15.8], 4, 5.2, { skin: BRONZE, light: 0.9 });
}

// ── 미래에셋 센터원: 엇갈려 선 두 탑과 그 사이의 유리 마당, 하늘이 비치는 꼭대기의 테 ──
export function centerone(m) {
  put(m, -782, 6772, 0, 80, 80); level(m, -2, -24, 0.2); const L = 12.2, F = 4.1, H = L + F * 31, T = 148, S = "coreGrid", E = rect(7.5, -50.5, 39.8, 7), W = rect(-44.4, -19.6, -11.8, 26);
  const P = [[-11.8, -14], [7.5, -14], [7.5, 7], [20.3, 7], [20.6, 19.8], [41, 19.2], [42.4, 51.6], [-9.9, 35.6], [-11.8, 26]], bare = [1, 2, 8]; // 낮은 유리 마당
  m.ring(P, -9, 0, "coreEnd", (i) => (bare.includes(i) ? null : { blank: true })); m.ring(P, 0, L, "hallGlass", (i) => (bare.includes(i) ? null : {})); m.cap(P, L, near(m) ? "greenhouse" : "deckRoof"); m.solid(P, L);
  for (const [k, R] of [E, W].entries()) {
    skirt(m, R, "coreEnd"); m.ring(R, 0, L, "coreBase"); m.solid(R, T);
    for (let g = 0; g < 11; g++) { const h = L + g * 3 * F, t = Math.min(H, h + 3 * F); mass(m, R, h, t, S, { roof: null, u: g % 2 ? 0.75 : 0, side: (i) => (i ? null : { skin: "coreEnd", u: 0 }) }); if (g && near(m)) m.ring(inset(R, -0.05), h - 0.25, h + 0.2, INK, (i) => (i ? {} : null)); }
    m.cap(R, H, "roof"); if (!near(m)) { m.ring(R, H, T, "coreCrown", (i) => (i ? {} : { skin: "coreEnd" })); m.cap(R, T, "roof"); continue; }
    // 남쪽의 돌벽에는 좁은 창 두 줄, 꼭대기에는 기둥만 남은 테
    for (const s of [-4.4, 4.4]) { const a = (R[0][0] + R[1][0]) / 2 + s; m.wall([a - 0.6, R[0][1] - 0.06], [a + 0.6, R[0][1] - 0.06], L, H, "coreSlit"); }
    m.wall(R[0], R[1], H, T, "coreEnd"); m.wall([R[1][0], R[1][1] + 0.8], [R[0][0], R[0][1] + 0.8], H, T, "coreEnd", { blank: true }); hoop(m, R, 0.8, T - 1.5, T, SAND);
    for (const i of [1, 2, 3]) { const p = R[i], q = R[(i + 1) % 4], l = long(p, q); if (m.lod) { m.wall(p, q, H, T - 1.5, "coreCrown"); m.wall(shift(q, out(p, q, -0.8)), shift(p, out(p, q, -0.8)), H, T - 1.5, "coreCrown"); } else { const n = Math.round(l / 3); for (let j = 0; j <= n; j++) { const [a, b] = shift(mix(p, q, Math.min(0.99, Math.max(0.01, j / n))), out(p, q, -0.4)); m.box(a, b, i % 2 ? 0.75 : 0.7, i % 2 ? 0.7 : 0.75, H, T - 1.4, SAND); } } }
    const c = [(R[0][0] + R[2][0]) / 2, (R[0][1] + R[2][1]) / 2]; plant(m, H, [[c[0], c[1] - 2, 12, k ? 24 : 34, 6.4, "coreEnd"], [c[0] + 11, c[1], 5, 26, 3.4, "louver"]]); helipad(m, c[0], c[1] - 8, H + 6.9, 4.8); m.spot([R[2][0] - 1, R[2][1] - 1, T + 0.8], "red", { size: 2.2, blink: 2.3 + k * 0.3 });
  }
  if (!near(m)) return;
  m.sign("MIRAE ASSET", 39.85, -21, 133.2, 0, 3.2, { ink: "#F0C9A2", glow: 3, most: 30 }); m.sign("미래에셋", 23.6, 7.05, 133.2, 90, 3.6, { ink: "#F0C9A2", glow: 3, most: 20 }); m.sign("미래에셋", -28, 26.05, 133.2, 90, 3.6, { ink: "#F0C9A2", glow: 3, most: 20 });
  m.sign("CENTER 1", -2, -14.1, 9.75, -90, 1.9, { ink: "#F3EFE4", glow: 2.8, most: 14 }); m.sign("CENTER 1", 41.2, 28, 9.75, -2.5, 1.9, { ink: "#F3EFE4", glow: 2.8, most: 14 }); awning(m, [-10, -14], [6, -14], 4, 5, { skin: BRONZE, light: 0.9 }); awning(m, [41.2, 23], [41.9, 40], 4, 5, { skin: BRONZE, light: 0.9 }); awning(m, [39.8, -40], [39.8, -14], 3.4, 5, { skin: BRONZE, light: 0.8 });
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; m.rod([...mix([42, 50], [-9.5, 34.6], t), L + 0.1], [...mix([41, 20], [-11, 15], t), L + 0.1], 0.16, STEEL, { sides: 4 }); }
  for (const R of [E, W]) m.rim(R, T + 0.1, "warm", { power: 0.5, size: 0.14 });
}

// ── 페럼타워: 모서리를 보석처럼 깎은 짙은 유리와, 층마다 두른 밝은 띠 ──
export function ferrum(m) {
  put(m, -881, 6742, 0, 60, 40); level(m, 22, -14, 0.3); const H = 127.7, G = "ferrumGlass", S = "ferrumBand", N = "ferrumSide", P = "ferrumPlain";
  const A = [-37, -18], B = [20, -23], C = [15, 8], D = [10.5, 8.3], E = [10.5, 21], F = [-20.5, 21], J = [-20.5, 8], K = [-30, -4], cut = 56, p1 = along(A, B, 27.1), p2 = along(B, C, 21.4), q1 = along(A, B, 29.1), q2 = mix(K, A, 0.5), at = ([a, b], h) => [a, b, h], foot = [A, p1, p2, C, D, E, F, J, K];
  skirt(m, foot, P, 10); m.solid(foot, H);
  m.plate([at(A, 0), at(p1, 0), at(B, cut), at(B, H), at(q1, H), at(A, 80)], G); m.plate([at(p2, 0), at(C, 0), at(C, H), at(B, H), at(B, cut)], S); m.plate([at(p1, 0), at(p2, 0), at(B, cut)], "ferrumFacet"); m.plate([at(A, 80), at(q1, H), at(q2, H)], "ferrumFacet"); m.plate([at(K, 0), at(A, 0), at(A, 80), at(q2, H), at(K, H)], G);
  m.wall(C, D, 0, H, P); for (const [p, q, k] of [[D, E, N], [E, F, N], [F, J, N], [J, K, S]]) m.wall(p, q, 0, H, k);
  const top = [q1, B, C, D, E, F, J, K, q2]; m.cap(top, near(m) ? H - 1.2 : H, "roof"); if (!near(m)) return;
  m.ring([...top].reverse(), H - 1.2, H, "roof", { blank: true }); { const p = along(C, B, 3.6), d = out(B, C, 0.18); m.wall(shift(p, d), shift(C, d), 0, H + 0.6, P); m.wall(p, shift(p, d), 0, H + 0.6, P); } // 동쪽 끝의 돌기둥
  for (const [p, q] of [[at(p1, 0), at(B, cut)], [at(p2, 0), at(B, cut)], [at(B, cut), at(B, H)], [at(A, 80), at(q1, H)], [at(A, 80), at(q2, H)], [at(A, 0), at(A, 80)]]) m.rod(p, q, 0.22, SILVER, { sides: 4 });
  plant(m, H - 1.2, [[-4, 3, 16, 14, 5.6, P], [-6, 16, 24, 6, 4, "louver"], [0, -14, 20, 8, 3.4, "louver"], [-22, -12, 12, 7, 3]]); helipad(m, -4, 3, H + 5, 5.4); m.spot([12, 18, H + 1.4], "red", { size: 2.2, blink: 2.5 });
  // 깎인 모서리 밑의 들머리
  const c = mix(p1, p2, 0.5), t = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI, d = out(p1, p2, 1.6), e = [c[0] + d[0], c[1] + d[1]]; m.box(e[0], e[1], 13, 4.6, -1, 5.4, "hallGlass", { turn: t, roof: WHITE }); awning(m, along(p1, p2, 7), along(p1, p2, 25), 6.4, 5.4, { skin: SILVER, light: 1 }); m.sign("FERRUM TOWER", c[0] + d[0] * 4.05, c[1] + d[1] * 4.05, 6.1, t - 90, 1.3, { ink: "#F2F2EC", glow: 2.6, most: 13 });
  m.wall(shift(along(A, B, 1), out(A, B, 0.1)), shift(along(A, B, 26), out(A, B, 0.1)), 0, 8.8, "hallGlass"); m.line(at(p1, 0.4), at(B, cut), "white", { power: 0.45, size: 0.12 }); m.line(at(p2, 0.4), at(B, cut), "white", { power: 0.45, size: 0.12 });
}

// ── SK서린빌딩: 군더더기 없이 검은 쇠와 유리의 네모 탑 ──
export function skseorin(m) {
  put(m, -1211.5, 7045.8, -0.67, 52, 34); level(m, 0, -22, 1); const L = 12.6, F = 4.15, H = L + F * 34, T = 160.2, R = rect(-25.7, -16.7, 25.7, 16.7), hall = inset(R, 4.4); skirt(m, R, "seorinStone");
  if (near(m)) { m.ring(hall, 0, L, "seorinHall"); m.cap(R, 0.03, "paving"); m.cap(R, L, INK, { down: true, dim: 0.3 }); m.solid(hall, T); for (const [p, q, n] of [[R[0], R[1], 6], [R[1], R[2], 4], [R[2], R[3], 6], [R[3], R[0], 4]]) for (let i = 0; i < n; i++) { const [a, b] = shift(mix(p, q, i / n), out(p, q, i ? -0.6 : 0)), c = i ? [a, b] : [a - Math.sign(a) * 0.6, b - Math.sign(b) * 0.6]; m.box(c[0], c[1], 1.15, 1.15, -1, L, INK); if (!m.lod) m.posts.push([...m.at(c), 0.75, L + m.base]); } } else m.ring(R, 0, L, "seorinHall");
  mass(m, R, L, H, "seorinGlass", { roof: null }); mass(m, R, H, T, "louver", { roof: "roof" }); m.solid(R, T); if (!near(m)) return;
  finned(m, R, [0, 1, 2, 3], L, T, 1.65, 2, 0.14, 0.3, INK); m.ring(inset(R, -0.2), L - 0.5, L + 0.7, INK); m.cap(inset(R, -0.2), L - 0.5, INK, { down: true, dim: 0.3, holes: [inset(R, 0.4)] }); m.ring(inset(R, -0.36), H - 0.3, H + 0.3, INK); m.ring(inset(R, -0.36), T - 0.6, T + 0.1, INK);
  plant(m, T - 1.1, [[-8, 0, 24, 16, 4.6, "louver"], [14, 3, 12, 14, 3.4, "seorinStone"]]); helipad(m, 14, 3, T + 2.9, 5.2);
  for (const [a, b, f] of [[-19, -17.1, -90], [19, 17.1, 90]]) m.sign("SK", a, b, T - 5.4, f, 4.4, { ink: "#E0876A", glow: 3, most: 10 }); m.spot([24, 15, T + 1], "red", { size: 2.4, blink: 2.4 }); m.spot([-24, -15, T + 1], "red", { size: 2.4, blink: 2.9 });
  for (const [p, q, b] of [[[-7, -16.7], [7, -16.7], -20], [[7, 16.7], [-7, 16.7], 20]]) awning(m, p, q, 6, over(m, 0, b, 4.8), { skin: INK, posts: 2, light: 1 }); steps(m, -9, 9, -16.8, -20.4, 1, { cheek: 0, skin: "seorinStone" }); m.sign("SK서린빌딩", 0, -22.8, 5.35, -90, 1.1, { ink: "#F0EEE8", glow: 2.4, most: 9 }); m.wash(hall[0], hall[1], 0, L, "warm", { power: 0.16 });
}

// ── 그랑서울: 청동빛 날개를 촘촘히 세운 두 탑, 남동쪽 모서리의 유리 상자, 사이를 잇는 유리 마당 ──
export function granseoul(m) {
  put(m, -1111.3, 7180, 0, 56, 114); level(m, 4, -62, 0.4); const L = 13, F = 4.2, H = L + F * 20, T = 105, V = "granFin", G = "granGlass", N = rect(-28.2, 8.8, 28.1, 56.4), S = rect(-28, -56.4, 28.2, -9), X = rect(4, -58.2, 30, -34);
  for (const R of [N, S]) { skirt(m, R, "granStone", 12); m.ring(R, 0, L, "granShop"); mass(m, R, L, H, V, { roof: null, side: (i) => (i ? null : { skin: G }) }); mass(m, R, H, T, "granStone", { roof: "roof", lip: 3 }); m.solid(R, T); if (near(m)) { finned(m, R, [1, 2, 3], L, H, 2.2, 1, 0.3, 0.6, GOLD); hoop(m, inset(R, -0.7), 1.8, H - 0.4, H + 0.9, SAND); m.ring(inset(R, -0.35), L - 0.7, L + 0.5, GOLD); } }
  mass(m, X, L, T + 1.4, G, { roof: "roof", under: SAND }); m.solid(X, T); const Y = rect(-23, -9, 22.6, 8.8); m.ring(Y, -12, 0, "granStone", (i) => (i % 2 ? { blank: true } : null)); m.ring(Y, 0, 29.4, "hallGlass", (i) => (i % 2 ? {} : null)); m.cap(Y, 29.4, near(m) ? "greenhouse" : "deckRoof"); m.solid(Y, 29.4); if (!near(m)) return;
  for (const p of X) m.box(p[0], p[1], 0.5, 0.5, L, T + 1.6, SAND); for (const h of [L, 82, T + 0.9]) m.ring(inset(X, -0.2), h, h + 0.7, SAND); piers(m, X, 13, 0.9, -1, L, SAND, 1);
  m.sign("GranSeoul", 30.25, -46.2, 92, 0, 3.6, { ink: "#F4F1E8", glow: 3, most: 22 }); m.sign("GranSeoul", 17, -58.45, 92, -90, 3.6, { ink: "#F4F1E8", glow: 3, most: 22 }); m.sign("GS건설", -16, -56.5, 99.4, -90, 3.2, { ink: "#35504F", glow: 1.8, most: 16 }); m.sign("GS건설", 28.3, 32, 99.4, 0, 3.2, { ink: "#35504F", glow: 1.8, most: 16 });
  plant(m, T - 3, [[0, 34, 40, 18, 5.6, "louver"], [-14, 18, 18, 8, 3], [-2, -28, 38, 16, 5.6, "louver"], [-14, -46, 18, 9, 3.2]]); helipad(m, 6, -28, T + 3.1, 6); for (const [a, b] of [[27, 55], [27, -56]]) m.spot([a, b, T + 2], "red", { size: 2.2, blink: 2.4 + b / 200 });
  awning(m, [-22, -56.4], [2, -56.4], 4.4, 5.2, { skin: GOLD, posts: 4, light: 1 }); awning(m, [22.6, -7], [22.6, 7], 5, 6, { skin: GOLD, light: 1 }); m.sign("식객촌", -20, -56.45, 8.12, -90, 0.8, { ink: "#4A3A28", glow: 1.6, most: 8 }); m.sign("GRANSEOUL", -8, -56.45, 8.12, -90, 0.8, { ink: "#4A3A28", glow: 1.6, most: 14 }); m.sign("LoL PARK", 22.9, 0, 9.4, 0, 1.9, { ink: "#E8D7A6", glow: 3, most: 12 }); m.sign("LoL PARK", -23.2, 0, 14.6, 180, 1.9, { ink: "#E8D7A6", glow: 3, most: 12 });
  // 앞마당의 붉은 조각
  if (!m.lod) { const g = m.foot(-6, -63.5), c = [-6, -63.5]; for (const [t, r, k] of [[0, 2.1, 5.4], [65, 2.5, 4.2], [125, 1.8, 6]]) { const u = [Math.cos((t * Math.PI) / 180) * r, Math.sin((t * Math.PI) / 180) * r]; let last = null; for (let i = 0; i <= 8; i++) { const w = (i / 8) * Math.PI, now = [c[0] - Math.cos(w) * u[0], c[1] - Math.cos(w) * u[1], g - 0.2 + Math.sin(w) * k]; if (last) m.rod(last, now, 0.24, RED, { sides: 6 }); last = now; } } }
}

// ── D타워: 청동빛과 먹빛 상자를 엇갈려 쌓은 두 탑과, 층층이 물러나는 유리 마당 ──
export function dtower(m) {
  put(m, -1332.7, 7170, 0, 38, 120); level(m, 2, -60, 1); const L = 21, T = 105.6, A = "stackRust", B = "stackCoal", C = "stackNavy", D = "stackShop", P = [[-18.5, -44], [19.9, -44], [19.5, 62.5], [-18.5, 62]];
  skirt(m, P, "stackPlain", 12); mass(m, P, 0, L, D, { roof: "deckRoof", inside: BRONZE, holes: { 1: [[47, 61, 0, 16.8, 6, "hallGlass"]], 3: [[45, 59, 0, 16.8, 6, "hallGlass"]] } }); m.solid(P, L);
  const S = [[L + 0.6, 46.8, rect(-17.4, -41.4, 19, 7.4), B], [46.8, 80.4, rect(-15.8, -39, 20.8, 9.6), A], [80.4, 93, rect(-16, -38, 16.2, 7), C], [93, T, rect(-17, -39.6, 17.2, 8.2), B]], N = [[L + 0.6, 59.4, rect(-16.8, 13.2, 18.8, 59), A], [59.4, T, rect(-18.4, 11.4, 16, 61), B]];
  for (const list of [S, N]) list.forEach(([low, high, R, skin], i) => { const last = i === list.length - 1; mass(m, R, low, high, skin, { roof: last ? "roof" : "deckRoof", lip: last ? 2.4 : 0.01, under: COAL }); m.solid(R, high); if (near(m) && skin !== C) { finned(m, R, [0, 1, 2, 3], low, high, 2.2, 1, 0.28, skin === A ? 0.6 : 0.42, skin === A ? RUSSET : COAL); for (const h of [low, high - 0.7]) m.ring(inset(R, -0.62), h, h + 0.7, skin === A ? RUSSET : COAL); } });
  // 남쪽으로 층층이 내려오는 테라스
  const Q = [[[-16.4, -56.1], [11.7, -56.3], [18.5, -49.1], [18.5, -44], [-16.4, -44]], [[-16.4, -51.4], [13, -51.4], [18.5, -46.6], [18.5, -44], [-16.4, -44]]]; skirt(m, Q[0], "stackPlain"); mass(m, Q[0], 0, 10.4, D, { roof: "deckRoof", lip: 0.01 }); mass(m, Q[1], 10.4, 15.6, D, { roof: "deckRoof", lip: 0.01 }); m.solid(Q[0], 10.4); m.solid(Q[1], 15.6); if (!near(m)) return;
  for (const [r, h] of [[Q[0], 10.4], [Q[1], 15.6]]) { m.ring(inset(r, 0.15), h, h + 1.1, "clear", (i) => (i < 3 ? { blank: true } : null)); m.ring(inset(r, -0.15), h - 0.6, h + 0.12, RUSSET); }
  m.ring(inset(P, -0.15), L - 0.8, L + 0.2, SAND); plant(m, T - 2.4, [[2, -16, 18, 30, 4.4, "louver"], [-1, 36, 20, 36, 4.4, "louver"]]); helipad(m, -8, 40, T + 2.1, 5); for (const [a, b] of [[15, -38], [14, 59]]) m.spot([a, b, T + 1], "red", { size: 2.2, blink: 2.3 + b / 300 });
  m.sign("D TOWER", -3, -56.4, 5.2, -90, 1.8, { ink: "#F5EFE2", glow: 3, most: 14 }); m.sign("D TOWER", 1, -39.75, 97, -90, 3.6, { ink: "#F5EFE2", glow: 3, most: 20 }); m.sign("D TOWER", 19.85, -18, 17.4, 0, 1.9, { ink: "#F5EFE2", glow: 3, most: 14 }); m.sign("replace", 19.85, 26, 17.2, 0, 1.7, { ink: "#F5EFE2", glow: 2.6, most: 12 });
  awning(m, [-13, -56.1], [9, -56.3], 3.4, 4.3, { skin: RUSSET, light: 1 }); awning(m, [19.7, 3], [19.7, 17], 3.6, over(m, 22, 10, 5), { skin: RUSSET, light: 0.9 }); for (const b of [-30, -8, 36]) if (!m.lod) m.pool(22, b, 8, 0.7);
}

// ── 트윈트리타워: 오래된 나무 밑동처럼 부풀고 파인 두 탑. 은빛 가로대가 층마다 네 겹으로 돈다 ──
// corners [[a, b, 모서리의 둥글기, 다음 변이 부푼 정도], ...]
function trunk(corners, n) {
  const N = corners.length, pts = [];
  corners.forEach(([a, b, r, bow = 0], i) => {
    const p = corners[(i + N - 1) % N], q = corners[(i + 1) % N], P = [a, b], s = along(P, p, r), e = along(P, q, r), f = along(q, P, q[2]), k = bow ? 4 : 1;
    for (let j = 0; j <= n; j++) { const t = j / n; pts.push(mix(mix(s, P, t), mix(P, e, t), t)); }
    for (let j = 1; j < k; j++) pts.push(shift(mix(e, f, j / k), out(P, q, bow * Math.sin((j / k) * Math.PI))));
  });
  return pts;
}
function tree(m, corners, H, turn) {
  const n = m.lod > 1 ? 1 : m.lod ? 2 : 4, base = trunk(corners, n), c = base.reduce((s, p) => [s[0] + p[0] / base.length, s[1] + p[1] / base.length], [0, 0]), low = 5.6;
  const ring = (h, more = 0) => base.map((p) => { const d = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...d), w = 0.75 * Math.sin((h / H) * 5.2 + Math.atan2(d[1], d[0]) * 2 + turn) + 0.45 * Math.sin((h / H) * 9 - turn) + more; return [p[0] + (d[0] / l) * w, p[1] + (d[1] / l) * w]; }), shut = (r) => [...r, r[0]];
  const rows = m.lod > 1 ? 2 : m.lod ? 5 : 10, first = shut(base), far = first.map((_, i) => first.slice(1, i + 1).reduce((s, p, j) => s + long(first[j], p), 0)), all = far[far.length - 1], units = far.map((s) => (s * Math.round(all / 1.6) * 1.6) / all); // 창이 남김없이 한 바퀴 돌게 고른다
  sheet(m, Array.from({ length: rows + 1 }, (_, i) => { const h = low + ((H - low) * i) / rows; return shut(ring(h)).map((p) => [...p, h]); }), "treeBand", { windows: true, closed: true, units });
  const hall = near(m) ? inset(ring(low), 1.6) : ring(low); m.ring(ring(low), -9, near(m) ? 0 : low, "treeFoot"); m.solid(base, H); if (!near(m)) { m.cap(ring(H), H, "roof"); return ring; }
  m.bend(hall, 0, low, "hallGlass", { closed: true }); m.cap(ring(low), 0.03, "paving"); m.cap(ring(low), low, WHITE, { down: true, dim: 0.3 }); m.cap(ring(H), H - 1.1, "roof"); m.bend(ring(H).reverse(), H - 1.1, H, "roof", { closed: true });
  if (!m.lod) for (let h = low; h < H + 0.2; h += 1.94) m.bend(ring(Math.min(h, H), 0.2), h - 0.16, h + 0.16, SILVER, { closed: true }); else for (let h = low; h < H; h += 7.76) m.bend(ring(h, 0.2), h - 0.2, h + 0.2, SILVER, { closed: true });
  return ring;
}
export function twintreea(m) {
  put(m, -1259, 7673, 0, 40, 36); level(m, -6, 20, 0.3); const at = plot(m, [[-1282.6, 7669], [-1263.6, 7652.4], [-1233.4, 7677.9], [-1246.6, 7693], [-1268.3, 7680.8], [-1268.6, 7676.4], [-1273.2, 7677]]), H = 64, soft = [[3.4, 0.7], [4, 0.9], [4.2, 0], [3.8, -1], [0.5, 0], [0.5, 0], [0.6, 0]]; tree(m, at.map((p, i) => [...p, ...soft[i]]), H, 0.4); if (!near(m)) return;
  plant(m, H - 1.1, [[0, 0, 15, 12, 3.6, "louver"]]); m.sign("ARTS KOREA LAB", 3.2, 14.9, H - 2.4, 119.5, 1.3, { out: 1, ink: "#F4F4F0", glow: 2.6, most: 13 }); m.sign("아트코리아랩", 3.2, 14.9, H - 5.4, 119.5, 2.4, { out: 1, ink: "#F4F4F0", glow: 2.8, most: 15 });
  if (!m.lod) for (const [a, b] of [[6, 6], [9, 2], [-8, -4], [0, -10]]) m.lathe(a, b, [[0.2, H - 1], [1.3, H + 0.2], [1.2, H + 1.3], [0, H + 2.1]], "pine", { n: 7, smooth: true }); m.pool(-14, 14, 10, 0.8);
}
export function twintreeb(m) {
  put(m, -1193.5, 7676.6, 0, 60, 30); level(m, 0, 20, 0.3); const at = plot(m, [[-1225, 7683.6], [-1213, 7667.6], [-1198.5, 7665], [-1197.4, 7667.6], [-1195.6, 7664.2], [-1178.4, 7660], [-1158.2, 7681.8], [-1206.2, 7691.8]]), H = 61, soft = [[3.4, 0.6], [4, 0], [0.5, 0], [0.4, 0], [0.5, 0], [3.8, 0.8], [3.6, -1.6], [5, 0]]; tree(m, at.map((p, i) => [...p, ...soft[i]]), H, 2.2); if (!near(m)) return;
  plant(m, H - 1.1, [[2, -1, 26, 11, 3.6, "louver"]]); m.sign("서울경제", -7.4, 13, H - 5, 81, 3, { out: 1, ink: "#F4F4F0", glow: 2.8, most: 14 });
  if (!m.lod) for (const [a, b] of [[-14, 8], [-6, 9], [20, 5], [-20, 4]]) m.lathe(a, b, [[0.2, H - 1], [1.3, H + 0.2], [1.2, H + 1.3], [0, H + 2.1]], "pine", { n: 7, smooth: true }); m.pool(0, 16, 10, 0.8);
}

// ── 대한상공회의소: 푸른 유리 상자 둘을 앞뒤로 포갠 집. 앞면에는 크게 파낸 네모, 밑에는 거친 돌 기단 ──
export function kcci(m) {
  put(m, -1801, 6049.1, 55.78, 47, 90); level(m, 4, -50, 1.2); const G = "kcciGlass", H = 46.8, T = 78, F = rect(-23.5, -46, 23.4, 4), R = [[-22.4, 4], [23.4, 4], [23.4, 38.1], [7.6, 46.1], [-8.3, 51.4], [-17, 51.3], [-22.4, 36.1]];
  skirt(m, F, "kcciRock"); skirt(m, R, "kcciRock"); mass(m, F, 0, H, G, { roof: "deckRoof", inside: SILVER, holes: { 0: [[20.5, 43.5, 8, 36, 2.6, "kcciDeep"], [21.5, 42.5, 0, 6.8, 4, "hallGlass"]] } }); mass(m, R, 0, T, G, { roof: "roofGreen" }); m.solid(F, H); m.solid(R, T); if (!near(m)) return;
  for (const [a, w, lo, hi] of [[8.5, 24, 35.7, 36.5], [8.5, 24, 7.2, 8], [-3.2, 0.7, 7.2, 36.5], [20.2, 0.7, 7.2, 36.5]]) m.box(a, -46.15, w, 0.9, lo, hi, SILVER, { under: SILVER }); // 네모 테두리
  m.sign("대한·서울상공회의소 KCCI", -10.8, -46.1, H - 3.4, -90, 1.9, { ink: "#D7E4F0", glow: 2.8, most: 23 }); m.sign("대한상공회의소", 23.5, -22, H - 4, 0, 2.2, { ink: "#D7E4F0", glow: 2.6, most: 20 });
  // 앞마당: 거친 돌벽과 계단
  const Q = rect(-23.5, -53, 23.4, -46), low = Math.min(5, Math.max(1.4, -m.foot(9, -62))); m.ring(Q, -8, 0, "kcciRock"); m.cap(Q, 0, "paving"); m.solid(Q, 0); m.deck(Q, 0.02); steps(m, -1.5, 20, -53, -53 - low * 2.4, low, { cheek: 1 }); m.box(-3.6, -51.5, 2.4, 5, -7, 3.2, "kcciRock", { roof: SAND }); m.ring(rect(-23.4, -52.9, -4.8, -46), 0, 1.1, "clear", (i) => (i === 0 || i === 3 ? { blank: true } : null)); for (const a of [-1.2, 18.4]) m.box(a, -46.3, 1.3, 1.3, 0, 7.4, SAND);
  // 옥상: 정원과 옥탑, 가장자리의 흰 살
  m.box(0, -17, 24, 17, H - 1, H + 7, "kcciRock", { roof: "terrace" }); m.box(16, -18, 7, 12, H - 1, H + 2.6, "greenhouse", { roof: "greenhouse" }); helipad(m, 4, 27, T - 0.9, 7);
  const ribs = (b0, b1, h) => { const n = m.lod ? 8 : 17; for (let i = 0; i < n; i++) { const a = -21.8 + (43.6 * i) / (n - 1); m.box(a, (b0 + b1) / 2, 0.35, b1 - b0, h, h + 0.4, WHITE, { under: WHITE }); } for (const b of [b0 + 0.4, b1 - 0.4]) m.box(0, b, 45, 0.3, h - 0.35, h, WHITE); }; ribs(-46.6, -41, H + 1.2); ribs(3.4, 9, T + 1.2); plant(m, T - 1, [[-14, 26, 9, 16, 4.4, "louver"]]);
  m.wash([-23.5, -46.1], [-3, -46.1], 0, 30, "white", { power: 0.2 }); if (!m.lod) for (const a of [0, 9, 18]) m.pool(a, -50, 8, 0.9);
}

// ── 서울시립미술관 서소문본관: 옛 재판소의 갈색 벽돌 앞면과 무지개문 셋, 그 뒤에 이어 지은 새 전시장 ──
// 벽 p-q에 난 둥근 무지개문. 문마다 앞으로 도드라진 돌 테를 두른다
function arches(m, p, q, n, r, spring, top, thick, skin, trim = true) {
  const l = long(p, q), w = l / n, k = m.lod ? 5 : 10;
  for (let i = 0; i < n; i++) {
    const s = i * w, c = s + w / 2, bow = (R, from = 180, to = 0) => arc(c, spring, R, from, to, k); slab(m, p, q, [[s, 0], [c - r, 0], ...bow(r), [c + r, 0], [s + w, 0], [s + w, top], [s, top]], thick, skin); if (!trim || m.lod > 1) continue;
    for (const [r0, r1, off] of [[r, r + 0.34, 0.24], [r + 0.34, r + 0.72, 0.12]]) { const a = bow(r0), b = bow(r1), d = out(p, q, off), at = ([x, h]) => [...shift(along(p, q, x), d), h]; for (let j = 0; j < k; j++) m.plate([at(a[j]), at(a[j + 1]), at(b[j + 1]), at(b[j])], CARVED); }
  }
}
export function sema(m) {
  put(m, -1784, 6392.2, 2.1, 62, 20); level(m, 0, -10, 0.9); const K = "semaBrick", L = "semaStone", N = "semaNew", H = 15.4, O = rect(-31, 0, 30.5, 11), W = rect(-31, 11, 30.5, 41), M = rect(-12.6, -0.45, 12.6, 9), C = rect(-8.6, -1, 8.6, 9), back = rect(-12, 41, 6, 48.6);
  for (const r of [O, W, back]) skirt(m, r, L, 8); m.ring(O, 0, H, K, (i) => (i === 2 ? null : {})); m.cap(O, H - 0.4, "deckRoof"); m.ring(W, 0, H - 0.4, N, (i) => (i ? {} : null)); m.cap(W, H - 0.6, "roof"); mass(m, back, 0, 12, N, { roof: "roof" }); m.solid(rect(-31, 0, 30.5, 41), H); m.solid(back, 12);
  m.ring(M, -1, 16.4, K); m.cap(M, 16.4, "deckRoof"); m.ring(C, -1, 18.8, K); m.cap(C, 18.4, "deckRoof"); m.solid(C, 18.8);
  // 서쪽의 별관과 유리 승강기 탑, 동쪽의 유리 복도
  const [w0, w1, w2, w3] = plot(m, [[-1853, 6411.5], [-1828, 6412], [-1828.4, 6428.4], [-1853.4, 6428]]), X = [w0, w1, w2, w3], link = plot(m, [[-1828, 6414.6], [-1815.4, 6414.6], [-1815.4, 6424], [-1828, 6424]]), Y = plot(m, [[-1754.2, 6408.4], [-1747.1, 6408.7], [-1742.4, 6414.6], [-1743.9, 6436], [-1754.9, 6434.6]]);
  skirt(m, X, L, 8); mass(m, X, 0, 12.4, N, { roof: "terrace" }); m.solid(X, 12.4); skirt(m, link, L); m.ring(link, 0, 8.4, "semaClear"); m.cap(link, 8.4, "roof"); m.solid(link, 8.4); skirt(m, Y, L, 11); m.ring(Y, 0, 5, "semaClear"); m.cap(Y, 5, "deckRoof"); m.solid(Y, 5);
  m.box(-35, 17, 5.6, 6.4, -6, 21.6, "semaClear", { roof: STEEL }); m.box(-14, 24, 15, 9, H - 0.6, H + 6.6, "semaGrill", { roof: "roof" }); m.box(-25, 26, 5, 7, H - 0.6, H + 3.6, "semaGrill", { roof: "roof" }); m.box(10, 26, 20, 14, H - 0.6, H + 2, "greenhouse", { roof: "greenhouse" });
  const P = rect(-8.9, -4.8, 8.9, -0.9), R = 9.8; if (!near(m)) { m.ring(P, -1, R + 0.7, L); m.cap(P, R + 0.7, L); return; }
  for (const [a, b] of [[-37.6, 13.9], [-32.4, 13.9], [-37.6, 20.1], [-32.4, 20.1]]) m.box(a, b, 0.25, 0.25, 21.6, 24.4, STEEL); hoop(m, rect(-38.2, 13.4, -31.8, 20.6), 0.4, 24, 24.5, STEEL);
  // 돌 현관
  skirt(m, P, L, 5); m.cap(P, 0.02, "paving"); arches(m, P[0], P[1], 3, 2.05, 3.9, R, 0.9, L); arches(m, P[1], P[2], 1, 1.15, 3.9, R, 0.6, L, false); arches(m, P[3], P[0], 1, 1.15, 3.9, R, 0.6, L, false); m.cap(P, R - 0.5, PEARL, { down: true, dim: 0.35 }); m.wall([-8.6, -1.08], [8.6, -1.08], 0, 6, "semaHall");
  for (const [lo, hi, d] of [[R - 0.9, R - 0.4, 0.12], [R - 0.4, R + 0.05, 0.36], [R + 0.05, R + 0.45, 0.62]]) m.prism(inset(P, -d), lo, hi, d === 0.36 ? "semaTooth" : CARVED, CARVED, { under: CARVED }); m.deck(P, 0.03); if (!m.lod) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const [x, r] of [[2.24, 0.17], [2.62, 0.17]]) m.column(-5.93 + i * 5.93 + s * x, -4.98, r, 0, 3.9, CARVED, { n: 7, head: [0.3, 0.4], foot: [0.26, 0.25] });
  m.sign("서울시립미술관 SEOUL MUSEUM OF ART", 0, -5.4, R + 0.55, -90, 0.95, { ink: "#EDEBE4", glow: 2, most: 17 }); steps(m, -8.6, 8.6, -4.8, -7.2, 0.9, { cheek: 0 }); for (const s of [-1, 1]) m.box(s * 10.2, -5.6, 3, 3.4, -2.4, 0.3, "gidan"); if (!m.lod) for (const a of [-6, 0, 6]) m.pool(a, -5, 6, 0.8);
  // 가운데 위의 무지개창 넷
  for (let i = 0; i < 4; i++) { const c = -4.2 + i * 2.8, a = arc(c, 13.4, 0.78, 0, 180, m.lod ? 4 : 8), b = arc(c, 13.4, 1.24, 0, 180, m.lod ? 4 : 8); m.plate([[c - 0.78, -1.06, 11.7], [c + 0.78, -1.06, 11.7], ...a.map(([x, h]) => [x, -1.06, h])], "semaPane"); for (let j = 0; j + 1 < a.length; j++) m.plate([[a[j + 1][0], -1.24, a[j + 1][1]], [a[j][0], -1.24, a[j][1]], [b[j][0], -1.24, b[j][1]], [b[j + 1][0], -1.24, b[j + 1][1]]], CARVED); }
  for (let i = 0; i < 5; i++) for (const s of m.lod ? [0] : [-0.2, 0.2]) m.column(-5.6 + i * 2.8 + s, -1.26, 0.15, 11.6, 13.4, CARVED, { n: 6, head: [0.24, 0.3] }); m.box(0, -1.3, 12.4, 0.7, 11.1, 11.6, CARVED, { under: CARVED });
  // 날개의 창과 돌림띠
  const pane = (a, w, lo, hi) => { m.wall([a - w / 2, -0.06], [a + w / 2, -0.06], lo, hi, "semaPane"); if (!m.lod) m.box(a, -0.1, w + 0.3, 0.24, lo - 0.18, lo, CARVED); };
  for (const c of [-28.6, -24.1, -19.5, -15, 15, 19.4, 23.8, 28.2]) for (const s of [-0.95, 0.95]) { const a = c + s; pane(a, 1.1, 5.9, 8.3); pane(a, 1.1, 10, 12.4); m.plate([[a - 0.5, -0.06, 1.1], [a + 0.5, -0.06, 1.1], ...arc(a, 2.7, 0.5, 0, 180, m.lod ? 3 : 6).map(([x, h]) => [x, -0.06, h])], SHADE); }
  for (const [r, b0, top] of [[[-31, -12.6], 0, H], [[12.6, 30.5], 0, H], [[-12.6, -8.6], -0.45, 16.4], [[8.6, 12.6], -0.45, 16.4], [[-8.6, 8.6], -1, 18.8]]) { const [a0, a1] = r, c = (a0 + a1) / 2, w = a1 - a0; m.box(c, b0 - 0.08, w, 0.24, top - 2, top - 1.1, "semaTooth"); m.box(c, b0 - 0.3, w + 0.3, 0.9, top - 0.5, top + 0.15, CARVED, { under: CARVED }); if (top === H) m.box(c, b0 - 0.05, w, 0.18, 4.4, 4.7, EARTH); }
  m.wall([-30.2, -0.2], [-27, -0.2], 5.4, 12.6, "poster"); m.sign("SeMA", 25, 0.4, H + 0.2, -90, 1.7, { ink: "#E6E3DA", glow: 2, most: 8 }); m.wash([-31, -0.1], [-9, -0.1], 0, H, "warm", { power: 0.2 }); m.wash([9, -0.1], [30.5, -0.1], 0, H, "warm", { power: 0.2 });
}

// ── 한화빌딩: 흰 테를 두른 크고 작은 창을 흩뿌린 앞면. 해가 드는 남쪽은 닫히고 북쪽으로 갈수록 열린다 ──
export function hanwha(m) {
  put(m, -660.8, 6794.7, 0.63, 74, 34); level(m, 6, 24, 0.4); const L = 12.3, F = 4.1, H = L + F * 26, T = 124, R = [[-36.8, -16.6], [18.2, -16.6], [36.3, 1.5], [36.4, 17], [-18.4, 16.6], [-36.8, -1.6]], open = [0.16, 0.5, 0.8, 1, 0.78, 0.42], SKINS = ["pixelShut", "pixelHalf", "pixelOpen", "pixelWide"];
  skirt(m, R, "pixelPlain", 11); m.ring(R, 0, L, "pixelHall"); m.solid(R, T); const sown = m.seed; let run = 0;
  R.forEach((p, i) => {
    const q = R[(i + 1) % 6], l = long(p, q), nx = m.lod > 1 ? 1 : Math.round(l / (m.lod ? 12 : 6)), ny = m.lod > 1 ? 1 : 13; // 두 층씩, 네 칸씩 묶어 창의 크기를 바꾼다
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) { const at = run + ((x + 0.5) / nx) * l, t = open[i] + 0.3 * Math.sin(at * 0.09 + y * 0.42) + 0.22 * Math.sin(at * 0.21 - y * 0.75 + 1.3) + (y < 3 ? 0.18 : 0), k = Math.max(0, Math.min(3, Math.floor(t * 3.4))); m.seed = (sown + i * 0.271 + x * 0.618 + y * 0.383) % 1; m.wall(along(p, q, (x / nx) * l), along(p, q, ((x + 1) / nx) * l), L + ((H - L) * y) / ny, L + ((H - L) * (y + 1)) / ny, SKINS[k]); } m.seed = sown; // 칸마다 불 켜진 창이 다르다
    run += l; if (!m.lod) { fins(m, p, q, L, H, l / nx, 1, 0.22, 0.34, WHITE); for (let y = 0; y <= 13; y += 1) m.wall(shift(p, out(p, q, 0.2)), shift(q, out(p, q, 0.2)), L + F * 2 * y - 0.13, L + F * 2 * y + 0.13, WHITE); }
  });
  mass(m, R, H, T, "pixelCrown", { roof: "roof", lip: 4 }); if (!near(m)) return;
  hoop(m, inset(R, -0.4), 1.4, T - 0.6, T + 0.3, WHITE); m.ring(inset(R, -0.4), L - 0.5, L + 0.6, WHITE); m.cap(inset(R, -0.4), L - 0.5, WHITE, { down: true, dim: 0.3, holes: [inset(R, 0.3)] }); piers(m, R, 6.4, 0.8, -2, L, PEARL, -0.1);
  plant(m, T - 4, [[-8, 4, 30, 12, 5.4, "louver"], [18, 5, 14, 10, 4.4, "pixelPlain"], [-24, 4, 6, 10, 3.6]]); if (!m.lod) for (const [b, w] of [[-8.6, 40], [-12.4, 40]]) m.plate([[-32, b - 1.6, T - 2.8], [-32 + w, b - 1.6, T - 2.8], [-32 + w, b + 1.6, T - 1.4], [-32, b + 1.6, T - 1.4]], "asanSolar", { both: true });
  m.sign("Hanwha", 9, 16.9, T - 4.4, 90, 3.4, { ink: "#F0A876", glow: 3, most: 22 }); m.sign("Hanwha", 27.6, -7.4, T - 4.4, -45, 3.4, { ink: "#F0A876", glow: 3, most: 20 }); m.sign("한화", -30, 7.8, T - 4.4, 135, 3.4, { ink: "#F0A876", glow: 3, most: 12 }); m.spot([35, 15, T + 1.2], "red", { size: 2.2, blink: 2.6 });
  awning(m, [22, 16.9], [-4, 16.7], 5, 5.4, { skin: WHITE, posts: 4, light: 1 }); awning(m, [36.3, 3], [36.4, 15], 4, over(m, 40, 9, 5), { skin: WHITE, light: 0.9 }); for (const y of [2, 5, 8]) m.wash(R[3], R[4], L + y * 8.2, L + y * 8.2 + 8, ["#6E9FD8", "#C98A5A", "#7FB7A0"][(y - 2) / 3], { power: 0.14 });
}

// ── 두산타워: 베이지색 띠를 층층이 두른 높은 판과, 흰 돌벽의 두타몰, 부채꼴 유리 지붕 ──
export function doosan(m) {
  put(m, 1292.9, 6925.6, 4.12, 28, 52); level(m, 27, 2, 0.3); const T = 156, W = "dootaWhite", R = [[-13.8, -20], [-8, -25.6], [6.5, -25.6], [13.8, -18.3], [13.8, 22], [10, 25.8], [-10, 25.8], [-13.8, 22]], M = plot(m, [[1304, 6970], [1319, 6953], [1340, 6953], [1341, 6981], [1304, 6980]]), K = plot(m, [[1282, 6950.5], [1301, 6952.5], [1316, 6956], [1304, 6970], [1294, 6970]]);
  skirt(m, R, W, 14); skirt(m, M, W, 14); skirt(m, K, W, 14); m.ring(R, 0, 6, "hallGlass"); mass(m, R, 6, 25, W, { roof: null }); mass(m, R, 25, 44, "dootaRow", { roof: null }); mass(m, R, 44, 142, "dootaBand", { roof: null, side: (i) => (i % 2 ? (i % 4 === 1 ? { skin: "dootaRung" } : null) : { skin: "dootaBlank" }) }); mass(m, R, 142, T, W, { roof: "roof", lip: 2 }); m.solid(R, T);
  m.ring(M, 0, 5.4, "hallGlass"); mass(m, M, 5.4, 32, W, { roof: null }); mass(m, M, 32, 45, "dootaRow", { roof: "deckRoof" }); m.solid(M, 45); mass(m, K, 0, 26, "hallGlass", { roof: "deckRoof" }); m.solid(K, 26); if (!near(m)) return;
  // 부채꼴 유리 지붕
  const c = plot(m, [[1291, 6954]])[0], n = 5, at = (r, t, h) => { const k = ((t - 4.12) * Math.PI) / 180; return [c[0] + Math.cos(k) * r, c[1] + Math.sin(k) * r, h]; };
  for (let i = 0; i < n; i++) { const s = -50 + i * 9.4, e = s + 9.4; m.plate([at(12, s, 27), at(37, s, 19), at(37, e, 19), at(12, e, 27)], "greenhouse"); m.plate([at(12, e, 26.7), at(37, e, 18.7), at(37, s, 18.7), at(12, s, 26.7)], "greenhouse", { dim: 0.2 }); const [p, q] = [at(33, s, 0), at(33, e, 0)]; m.wall(p.slice(0, 2), q.slice(0, 2), -1, 19.6, "hallGlass"); }
  for (let i = 0; i <= n; i++) { const t = -50 + i * 9.4; m.rod(at(11, t, 27.5), at(41, t, 17.9), 0.4, WHITE, { sides: 4 }); } for (const [r, h] of [[24, 23.4], [37, 19.2], [40, 18.2]]) for (let i = 0; i < n; i++) m.rod(at(r, -50 + i * 9.4, h), at(r, -40.6 + i * 9.4, h), 0.35, WHITE, { sides: 4 }); m.solid([at(10, -50, 0), at(33, -50, 0), at(33, -26, 0), at(33, -3, 0), at(10, -3, 0)].map((p) => p.slice(0, 2)), 19);
  for (const [i, w, lo, hi] of [[2, 8, 9, 22], [3, 19, 10, 22]]) { const p = R[i], q = R[(i + 1) % 8], d = out(p, q, 0.12); m.wall(shift(along(p, q, 1), d), shift(along(p, q, 1 + w), d), lo, hi, i === 3 ? "led" : "poster"); } m.wall(shift(along(M[2], M[3], 6), out(M[2], M[3], 0.12)), shift(along(M[2], M[3], 21), out(M[2], M[3], 0.12)), 13, 28, "poster");
  for (const h of [25, 44, 142]) m.ring(inset(R, -0.25), h - 0.5, h + 0.5, W); m.ring(inset(R, -0.3), T - 0.7, T + 0.3, W); m.ring(inset(M, -0.3), 44.2, 45.3, W); hoop(m, inset(M, 1), 1, 47.4, 48.2, WHITE); piers(m, inset(M, 1), 7, 0.6, 44, 47.5, WHITE); { const [p, q] = [mix(M[4], M[0], 0.5), mix(M[2], M[3], 0.5)]; for (let i = 1; i < 5; i++) { const a = mix(M[4], M[3], i / 5), b = mix(M[0], M[2], i / 5); m.rod([...a, 47.8], [...b, 47.8], 0.35, WHITE, { sides: 4 }); } m.rod([...p, 47.8], [...q, 47.8], 0.35, WHITE, { sides: 4 }); }
  m.sign("DOOSAN TOWER", 13.95, 2, 146.6, 0, 3, { ink: "#3D5A86", glow: 2.4, most: 26 }); m.sign("두산타워", 0, -25.7, 146.4, -90, 3, { ink: "#3D5A86", glow: 2.4, most: 13 }); m.sign("DOOTA MALL", 13.95, -7, 6.7, 0, 2.1, { ink: "#5B4A3E", glow: 2, most: 16 }); { const p = mix(M[2], M[3], 0.5); m.sign("DOOTA MALL", p[0], p[1], 7.4, 4.12, 2.4, { ink: "#5B4A3E", glow: 2, most: 20 }); }
  plant(m, T - 2, [[0, 0, 17, 32, 6, "dootaBand"], [0, 0, 11, 20, 9, "louver"]]); helipad(m, 0, 0, T + 7.6, 5); m.spot([12, 20, T + 1], "red", { size: 2.4, blink: 2.4 }); m.spot([-12, -20, T + 1], "red", { size: 2.4, blink: 2.8 }); if (!m.lod) { m.lathe(...circle(24, -16, 0, 1)[0], [[3.2, m.foot(24, -16) - 0.3], [3.2, m.foot(24, -16) + 0.5], [2.6, m.foot(24, -16) + 0.5], [0, m.foot(24, -16) + 0.6]], "gidan", { n: 20 }); for (const b of [-14, 0, 14]) m.pool(19, b, 10, 0.9); }
}
