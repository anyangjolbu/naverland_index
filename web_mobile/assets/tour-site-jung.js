// 중구 도심과 동대문의 큰 건물: SKT타워, 삼일빌딩, 우리은행 본점, 파인에비뉴, 을지트윈타워, 포스트타워, 웨스틴 조선, 더 플라자, 현대시티아울렛 동대문점, 밀리오레
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, helipad, inset, long, mass, mix, out, plant, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const COAL = paint("#222426"), PALE = paint("#C9CBC8"), HEDGE = paint("#4C5E3C"), SOFFIT = paint("#6E767C", MADE.metal);
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const skirt = (m, ring, skin, deep = 9) => m.ring(ring, -deep, 0, skin, { blank: true });
// 벽 p-q의 s에서 t까지, 벽에서 off만큼 앞(음수면 안쪽)에 붙인 판
const strip = (m, p, q, s, t, low, high, skin, off = 0.08, more = {}) => { const l = long(p, q), d = out(p, q, off); m.wall(shift(mix(p, q, s / l), d), shift(mix(p, q, t / l), d), low, high, skin, more); };
// 난간벽이 솟은 옥상
const lipped = (m, ring, h, lip = 1.2, skin = "roof") => { m.cap(ring, near(m) ? h - lip : h, skin); if (near(m)) m.ring([...ring].reverse(), h - lip, h, "roof", { blank: true }); };
// 벽 p-q에서 deep만큼 내민 세로 날개. n칸으로 나눈 자리마다 폭 wide
function fins(m, p, q, low, high, n, wide, deep, skin, ends = 1) {
  if (m.lod) return; const l = long(p, q), d = out(p, q, deep);
  for (let i = 1 - ends; i < n + ends; i++) { const s = Math.min(l - wide / 2, Math.max(wide / 2, (l * i) / n)), a = mix(p, q, (s - wide / 2) / l), b = mix(p, q, (s + wide / 2) / l); m.wall(a, shift(a, d), low, high, skin); m.wall(shift(a, d), shift(b, d), low, high, skin); m.wall(shift(b, d), b, low, high, skin); }
}
// 벽보다 d만큼 앞으로 나온 띠. 위아래를 막는다
function hoop(m, ring, low, high, d, skin) { const r = inset(ring, -d); m.ring(r, low, high, skin); if (!near(m)) return; m.cap(r, high, skin, { holes: [inset(ring, 0.05)] }); m.cap(r, low, skin, { down: true, dim: 0.35, holes: [inset(ring, 0.05)] }); }

// ── SKT타워: 허리가 꺾여 앞으로 숙인 푸른 유리의 탑, 판마다 조금씩 어긋난 유리
export function sktower(m) {
  put(m, -786.8, 6676, 0.09, 66, 26); level(m, 0, -22, 0.2);
  const A = 32.7, L = 12.6, F = 4.2, K = L + F * 22, J = L + F * 25, H = L + F * 30, T = 148;
  const south = (h) => (h < K ? -14.2 + (6.8 * h) / K : -7.4 - (3 * (h - K)) / (T - K)), north = (h) => (h < J ? 19.2 - (0.6 * h) / J : 18.6 - (8.2 * (h - J)) / (T - J)), at = (h) => rect(-A, south(h), A, north(h));
  const lean = (h, k, skin, back) => { const [p, q] = [at(h), at(k)], i = back ? 2 : 0; m.bend([p[i], p[i + 1]], h, k, skin, { tops: [q[i], q[i + 1]] }); };
  lean(L, K, "jgSkt"); lean(K, H, "jgSkt"); lean(H, T, "jgSktTop"); lean(L, J, "jgSkt", true); lean(J, H, "jgSkt", true); lean(H, T, "jgSktTop", true);
  for (const s of [1, -1]) {
    const line = (list) => m.plate(s > 0 ? list : [...list].reverse(), list[4] ? "jgSktEnd" : "jgSktTop"), p = (b, h) => [s * A, b(h), h];
    line([p(south, L), p(north, L), p(north, J), p(north, H), p(south, H), p(south, K)]); line([p(south, H), p(north, H), p(north, T), p(south, T)]);
    if (near(m)) for (const [b, w, top] of [[-2, 3, H], [10.5, 4.5, L + F * 24]]) { const [e, g] = s > 0 ? [b, b + w] : [b + w, b]; m.wall([s * (A + 0.08), e], [s * (A + 0.08), g], L, top, "jgSktLit"); }
  }
  lipped(m, at(T), T, 1.6); m.solid(at(L), T);
  // 아래층: 뒤로 물린 유리 로비와 네모 기둥, 서남쪽 모서리의 유리 상자
  const R = rect(-32.4, -9.4, 32.4, 18.9), B = rect(-34.6, -17.4, -12, -9.3); skirt(m, R, "jgSktPlain", 10); m.ring(R, 0, L, "hallGlass", (i) => (i === 2 ? { skin: "jgSktEnd" } : {})); if (!near(m)) { m.ring(at(L), 0, L, "hallGlass", (i) => (i ? null : {})); return; }
  m.cap(at(L), L, WHITE, { down: true, dim: 0.25 }); skirt(m, B, "jgSktPlain", 10); m.ring(B, 0, 11.2, "hallGlass"); m.cap(B, 11.2, "deckRoof");
  hoop(m, B, 10.8, 11.6, 0.35, STEEL); hoop(m, B, 5.4, 6.7, 0.5, paint("#B9A79A", 0.35)); { const [p, q] = B, [r, e] = [B[1], B[2]]; [["#C8553A", 0, 8], ["#CC8A45", 8, 15.5], ["#7E9A62", 15.5, 22.6]].forEach(([c, s, t]) => strip(m, p, q, s, t, 5.6, 6.5, paint(c, 0.8), 0.56)); strip(m, r, e, 0, 7.8, 5.6, 6.5, paint("#5F8F8A", 0.8), 0.56); }
  for (const a of [-20, -7, 3, 13, 23, 31.2]) { m.box(a, -12.1, 1.7, 1.7, -8, L, PALE, { roof: null }); m.solid(rect(a - 0.85, -12.95, a + 0.85, -11.25), L); } for (const b of [2, 14]) for (const s of [-1, 1]) m.box(s * 32.5, b, 1.6, 1.6, -8, L, PALE, { roof: null });
  awning(m, [-4, -9.4], [16, -9.4], 3.4, 4.6, { skin: STEEL, light: 0.9 }); m.box(6, -9.75, 8, 0.6, 0, 3.4, "door", { roof: STEEL });
  if (!m.lod) for (const a of [-30, -19, -8, 3, 14, 25]) { const g = m.foot(a, -21); m.rod([a, -21, g - 0.2], [a + 0.9, -21, g + 4.4], 0.42, paint("#DCE6E6", 0.55), { sides: 4 }); m.pool(a, -21, 5, 0.6); }
  // 유리판이 어긋난 자리의 그늘: 비탈진 벽에 흩은 가는 틈
  if (!m.lod) for (let i = 0; i < 90; i++) { const a = -A + 2 + ((i * 0.6180339) % 1) * (A * 2 - 4), h = L + F * (1 + Math.floor(((i * 0.7548776) % 1) * 28)), b = south(h), g = south(h + F), k = i % 3 ? 0.55 : -0.55; m.plate([[a, b - 0.06, h], [a + 0.2, b - 0.06, h], [a + 0.2 + k, g - 0.06, h + F], [a + k, g - 0.06, h + F]], COAL); }
  plant(m, T - 1.6, [[-14, 0, 20, 11, 4.6, "jgSktTop"], [12, 0, 18, 9, 3.4, "louver"]]); helipad(m, -14, 0, T + 3.6, 4.6);
  m.sign("SK", A + 0.1, -1, H + 0.7, 0, 8, { ink: "#E0583A", glow: 1.3, most: 12 }); m.sign("SK telecom", -A + 14, south(T) - 0.05, H + 1.6, -90, 5.4, { ink: "#E0583A", glow: 1.3, most: 25 }); m.sign("SK", -A - 0.1, -1, H + 0.7, 180, 8, { ink: "#E0583A", glow: 1.3, most: 12 });
  for (const [a, b] of [[-A, south(T)], [A, south(T)], [A, north(T)], [-A, north(T)]]) m.spot([a * 0.98, b, T + 0.8], "red", { size: 2.2, blink: 2.4 }); m.wash([-30, -9.5], [30, -9.5], 0, 9, "warm", { power: 0.25 });
}

// ── 삼일빌딩: 검은 강철과 구릿빛 유리의 31층, 가는 세로살
export function samil(m) {
  put(m, -607.2, 6917.7, -1.01, 40, 28); level(m, 0, -20, 0.5);
  const L = 8.4, F = 3.53, H = L + F * 29, R = [[-19.2, -13.5], [20.6, -13.5], [20.6, 8.1], [4.8, 8.1], [4.8, 19.2], [-11, 19.2], [-11, 8.1], [-19.2, 8.1]], B = [[-16.8, -10.6], [18.2, -10.6], [18.2, 8], [4.7, 8], [4.7, 19], [-10.9, 19], [-10.9, 8], [-16.8, 8]], core = [4, 5, 6].map((i) => i - 1);
  skirt(m, B, "jgSamilPlain"); m.ring(B, 0, L, "jgSamilHall", (i) => (core.includes(i) ? { skin: "jgSamilPlain" } : {})); m.ring(R, L, H, "jgSamil", (i) => (core.includes(i) ? { skin: "jgSamilCore" } : {})); m.solid(B, H); lipped(m, R, H, 1.4);
  if (!near(m)) { m.ring(R, 0, L, "jgSamilPlain", (i) => (i ? null : { blank: true })); return; }
  m.cap(R, L, COAL, { down: true, dim: 0.2 }); hoop(m, R, L - 0.05, L + 0.85, 0.24, COAL); hoop(m, R, H - 1.3, H + 0.1, 0.24, COAL);
  // 강철 기둥 다섯과 옆의 기둥
  for (const a of [-18, -8.6, 0.7, 10, 19.4]) { m.box(a, -12.4, 1.6, 1.7, -7, L, COAL, { roof: null }); m.solid(rect(a - 0.8, -13.25, a + 0.8, -11.55), L); } for (const b of [-3.2, 6.6]) for (const a of [-18.2, 19.6]) m.box(a, b, 1.5, 1.6, -7, L, COAL, { roof: null });
  fins(m, R[0], R[1], L + 0.8, H - 1.2, 36, 0.12, 0.2, COAL); fins(m, R[1], R[2], L + 0.8, H - 1.2, 20, 0.12, 0.2, COAL); fins(m, R[7], R[0], L + 0.8, H - 1.2, 20, 0.12, 0.2, COAL);
  for (let a = -13.3; a < 18; a += 9.35) m.box(a, -10.8, 5.6, 0.4, 0, 3, "door", { roof: COAL }); hoop(m, B, 3.9, 4.6, 0.15, COAL);
  // 앞마당: 낮은 층계와 화단
  m.box(0.7, -16.4, 40, 5.4, -7, 0, "jgSamilStep", { roof: "paving" }); m.box(0.7, -19.7, 12, 1.2, -7, -0.18, "jgSamilStep", { roof: "paving" }); m.box(0.7, -20.9, 12, 1.2, -7, -0.36, "jgSamilStep", { roof: "paving" }); m.deck(rect(-19.3, -19.1, 20.7, -10.6), 0);
  for (const a of [-13, 14.4]) { m.box(a, -17.6, 11, 1.9, -7, 0.75, "jgSamilStep", { roof: HEDGE }); m.solid(rect(a - 5.5, -18.55, a + 5.5, -16.65), 0.75); if (!m.lod) for (const s of [-3.4, 3.4]) m.tree(a + s, -17.6, 5.5, 3, 0.7); }
  m.sign("SAMIL BUILDING", 14.4, -18.6, 0.05, -90, 0.62, { ink: "#D8D2C4", glow: 1.6, most: 8 }); m.sign("삼일빌딩", -13, -18.6, 0.05, -90, 0.62, { ink: "#D8D2C4", glow: 1.6, most: 6 });
  plant(m, H - 1.4, [[0, -2, 26, 13, 3.6, "louver"], [-3, 13, 13, 9, 5, "jgSamilPlain"]]); helipad(m, 0, -2, H + 2.8, 5);
  if (!m.lod) { for (const a of [-14, 0, 14]) m.pool(a, -14, 9, 1); } for (const p of [R[0], R[1]]) m.spot([p[0] * 0.97, p[1] * 0.97, H + 0.8], "red", { size: 2, blink: 2.6 });
}

// ── 우리은행 본점: 흰 화강석 기둥과 푸른 유리가 번갈아 서는 네 덩어리
export function wooribank(m) {
  put(m, -1080.5, 5891.9, -70.5, 54, 54); level(m, 0, 36, 0.3);
  const F = 4.3, H = 110, S = "jgWooriPier", X = 27.3, U = 26.7;
  const R = [[-X, -27.5], [-4, -27.5], [-4, -23], [6.5, -23], [6.5, -27.5], [X, -27.5], [X, -7.4], [19, -7.4], [19, 1.7], [X, 1.7], [X, U], [6, U], [6, 12], [-4, 12], [-4, U], [-X, U], [-X, 1.5], [-13, 1.5], [-13, -9], [-X, -9]], slot = [2, 7, 12, 17], faces = [0, 4, 5, 9, 10, 14, 15, 19], bays = {};
  skirt(m, R, "jgWooriStone", 11); for (const i of faces) { const l = long(R[i], R[(i + 1) % 20]) / 2; bays[i] = [[l - 5.6, l + 5.6, F, F * 24.6, 0.9, "jgWooriGlass"]]; }
  mass(m, R, 0, H, S, { holes: bays, inside: "jgWooriStone", roof: null, side: (i) => (slot.includes(i) ? { skin: "jgWooriGlass" } : faces.includes(i) ? { n: 3 } : { skin: "jgWooriStone" }) }); m.solid(R, H); lipped(m, R, H, 2, "roofGreen");
  if (!near(m)) { for (const i of faces) strip(m, R[i], R[(i + 1) % 20], ...bays[i][0].slice(0, 4), "jgWooriGlass", 0.4); return; }
  for (const i of faces) { const p = R[i], q = R[(i + 1) % 20], l = long(p, q) / 2; strip(m, p, q, l + 2.6, l + 3.2, F, F * 24.6, COAL, -0.45); if (!m.lod) for (const [s, t] of [[l - 5.9, l - 5.6], [l + 5.6, l + 5.9]]) strip(m, p, q, s, t, 0, H, "jgWooriStone", 0.22); }
  hoop(m, R, H - 1.1, H + 0.15, 0.2, "jgWooriStone");
  // 옥상: 덩어리마다 다른 기계실, 가운데의 비스듬한 유리 지붕, 서남쪽의 헬기장
  for (const [a, b, w, d, h] of [[-16, -18, 15, 11, 5.5], [-15, 14, 13, 12, 4.4], [16.5, 14, 12, 14, 5.2]]) { m.box(a, b, w, d, H - 2, H + h, "jgWooriStone", { roof: null }); m.cap(rect(a - w / 2, b - d / 2, a + w / 2, b + d / 2), H + h - 0.6, "roofGreen"); m.box(a, b, w - 4, d - 4, H + h - 0.6, H + h + 1.4, "louver", { roof: "roof" }); } helipad(m, 17, -18, H + 3, 6); m.box(17, -18, 14.6, 14.6, H - 2, H + 2.6, "jgWooriStone", { roof: null });
  { const [a0, a1, b0, b1] = [-12, 5, -8, 11]; m.plate([[a0, b0, H + 6], [a1, b0, H + 6], [a1, b1, H + 0.4], [a0, b1, H + 0.4]], "greenhouse"); m.wall([a0, b0], [a1, b0], H - 2, H + 6, "jgWooriStone"); m.wall([a0, b1], [a0, b0], H - 2, H + 0.4, "jgWooriStone", { highB: H + 6 }); m.wall([a1, b0], [a1, b1], H - 2, H + 6, "jgWooriStone", { highB: H + 0.4 }); }
  // 동쪽 틈의 유리 로비와 차양
  const D = rect(-4, 12.05, 6, 24.5); m.ring(D, -8, 9.6, "hallGlass", (i) => (i === 2 ? {} : null)); m.cap(D, 9.6, "deckRoof"); awning(m, [6, 24.5], [-4, 24.5], 6, 5.2, { skin: STEEL, posts: 2, light: 1 }); m.box(1, 24.8, 7, 0.6, 0, 3.4, "door", { roof: STEEL });
  // 네거리 쪽의 두 단 간판과 화단
  const g = m.foot(-33, 31), at = (d, w, low, high, skin) => m.box(-33 - d * 0.7, 31 + d * 0.7, w, 1.1, low, high, skin, { turn: 45, roof: PALE }), NAVY = paint("#2A3C5E"), k = Math.SQRT1_2;
  at(-2.6, 17, g - 4, g + 5.4, "jgWooriStone"); at(-1.9, 15, g + 3.2, g + 5.2, NAVY); at(0.6, 19, g - 4, g + 0.7, "jgWooriStone"); at(1.3, 18, g + 0.7, g + 3, NAVY); m.box(-34.6, 32.6, 21, 1.3, g - 4, g + 0.9, HEDGE, { turn: 45 }); m.solid([[-42, 24], [-40, 22], [-24, 38], [-26, 40]], g + 5);
  m.sign("우리금융그룹", -33 + 1.9 * 0.7 - 0.6 * k, 31 - 1.9 * 0.7 + 0.6 * k, g + 3.4, 135, 1.7, { ink: "#EDF1F5", glow: 2.4, most: 13 }); m.sign("우리은행 WOORI BANK", -33 - 1.3 * 0.7 - 0.6 * k, 31 + 1.3 * 0.7 + 0.6 * k, g + 0.9, 135, 1.9, { ink: "#EDF1F5", glow: 2.4, most: 16.5 });
  for (const [i, s] of [[14, 0.5], [9, 0.5], [15, 0.5], [19, 0.5]]) { const p = R[i], q = R[(i + 1) % 20], c = mix(p, q, s), d = out(p, q, 1), t = (Math.atan2(d[1], d[0]) * 180) / Math.PI; m.sign("우리은행", c[0] + d[0] * 0.25, c[1] + d[1] * 0.25, H - 4.4, t, 4.2, { ink: "#3F7AB8", glow: 1.8, most: 14 }); }
  for (const p of [R[0], R[5], R[10], R[15]]) m.spot([p[0] * 0.97, p[1] * 0.97, H + 1], "red", { size: 2.2, blink: 2.5 }); if (!m.lod) for (const [a, b] of [[-14, 33], [18, 33], [27, 33]]) m.tree(a, b, 8, 0);
}

// ── 파인에비뉴: 청록 유리의 쌍둥이 상자, 흰 세로 날개와 돛처럼 휜 날개판. 서쪽이 신한카드(A동), 동쪽이 B동
export function pineavenue(m) {
  put(m, -490, 6588, 0, 84, 80); level(m, -20, 36, 0.3);
  const L = 10, F = 4, H = L + F * 22, T = 103.4, A = rect(-40.2, -40.4, -2.6, 25.9), B = rect(11, -22.4, 41.7, 39), SAIL = paint("#D3DAD8", MADE.metal), long1 = 66.3;
  for (const [k, R] of [A, B].entries()) {
    skirt(m, R, "jgPineStone", 12);
    m.ring(R, L, H, "jgPine", (i) => (!k && i === 3 ? null : {})); if (!k) { m.wall(R[3], mix(R[3], R[0], 30 / long1), L, H, "jgPine"); m.wall(mix(R[3], R[0], 30 / long1), R[0], L, H, "jgPineFin"); }
    m.ring(R, H, T, "jgPineCrown"); lipped(m, R, T, 4, "roof"); m.solid(R, T); if (!near(m)) { m.ring(R, 0, L, "hallGlass"); continue; }
    mass(m, R, 0, L, "hallGlass", { corners: k ? [] : [[3, 12, 15, 0, L]], inside: "hallGlass", roof: null }); hoop(m, R, L - 0.5, L + 0.5, 0.3, SAIL); hoop(m, R, T - 0.5, T + 0.15, 0.3, SAIL);
    // 위쪽 여섯 층을 덮은 휘어진 흰 날개
    const [p, q, s0, s1] = k ? [R[1], R[2], 34, 60.4] : [R[3], R[0], 1.2, 28], l = long(p, q), at = (s, t, w) => { const h = H - 25 + 24.4 * t, d = out(p, q, 0.35 + 0.75 * Math.sin(Math.PI * t)), a = mix(p, q, (s + w + 1.5 * Math.sin(Math.PI * t * 0.9)) / l); return [...shift(a, d), h]; };
    const n = m.lod ? 7 : 13, seg = m.lod ? 2 : 5; for (let i = 0; i < n; i++) { const s = s0 + ((s1 - s0 - 2.2) * i) / (n - 1); for (let j = 0; j < seg; j++) m.plate([at(s, j / seg, 0), at(s, j / seg, 0.62), at(s, (j + 1) / seg, 0.62), at(s, (j + 1) / seg, 0)], SAIL, { both: !m.lod }); }
    const c = [(R[0][0] + R[2][0]) / 2, (R[0][1] + R[2][1]) / 2]; plant(m, T - 4, [[c[0] - 7, c[1] - 6, 11, 36, 3.2, "louver"], [c[0] + 7, c[1] - 14, 11, 20, 3.6, "jgPineStone"], [c[0] + 7, c[1] + 16, 12, 16, 2.6]]); helipad(m, c[0] + 7, c[1] - 14, T + 0.4, 4.6);
    m.spot([R[2][0] - 1, R[2][1] - 1, T + 1], "red", { size: 2.2, blink: 2.3 + k * 0.4 });
  }
  if (!near(m)) return;
  fins(m, mix(A[3], A[0], 30 / long1), A[0], L + 0.6, H, 24, 0.14, 0.4, SAIL); m.box(-39, 24.7, 1.7, 1.7, -8, L, "jgPineStone", { roof: null }); m.solid(rect(-39.9, 23.8, -38.1, 25.6), L);
  // 두 동을 잇는 낮은 유리 회랑과 북쪽 마당
  const K = rect(-2.6, -1.6, 11, 9.1); m.ring(K, -9, 13.5, "hallGlass", (i) => (i % 2 ? null : { v: 0 })); m.cap(K, 13.5, "deckRoof"); m.solid(K, 13.5); awning(m, [11, 9.1], [-2.6, 9.1], 3.6, 5, { skin: SAIL, light: 0.9 }); awning(m, [38, 39], [15, 39], 3.2, 5.2, { skin: SAIL, light: 0.9 }); m.box(26, 39.3, 8, 0.5, 0, 3.4, "door", { roof: STEEL }); m.box(-31, 13.2, 6, 0.5, 0, 3.4, "door", { roof: STEEL });
  for (const [a, b, w, d] of [[-16, 34, 26, 4], [3.5, 24, 9, 17], [3.5, 40, 9, 6], [-16, 42.5, 26, 3.4]]) { const g = m.foot(a, b); m.box(a, b, w, d, g - 5, g + 0.55, "jgPineStone", { roof: null }); m.cap(rect(a - w / 2 + 0.3, b - d / 2 + 0.3, a + w / 2 - 0.3, b + d / 2 - 0.3), g + 0.5, HEDGE); m.solid(rect(a - w / 2, b - d / 2, a + w / 2, b + d / 2), g + 0.55); for (const s of [-0.32, 0.04, 0.36]) w > 12 ? m.tree(a + w * s, b, 6 + s * 3, 0, g + 0.5) : m.tree(a, b + d * s, 5.5, 4, g + 0.5); }
  const g = m.foot(-43.5, 30); m.box(-43.5, 30, 1.6, 0.9, g - 3, g + 7, paint("#454C58"), { turn: 45 }); m.sign("신한카드", -43.5 - 0.35, 30 + 0.35, g + 5.4, 135, 0.62, { ink: "#EEF2F5", glow: 2.4, most: 1.5 }); m.solid(rect(-44.4, 29.1, -42.6, 30.9), g + 7);
  m.sign("신한카드", -30, 26.2, H + 0.6, 90, 4.4, { ink: "#F0F4F5", glow: 3, most: 16 }); m.sign("신한카드", -40.5, 16, H + 0.6, 180, 4.4, { ink: "#F0F4F5", glow: 3, most: 16 }); m.sign("PINE AVENUE", 26, 39.35, 6.4, 90, 1.3, { ink: "#F0F4F5", glow: 2.2, most: 12 });
  m.wash([-40.3, 20], [-40.3, -38], 0, 9, "warm", { power: 0.3 });
}

// ── 을지트윈타워: 덩어리가 어긋나며 생긴 쐐기 밑면과 흰 세로 날개의 푸른 유리 두 동. 앞(-b)은 을지로 쪽인 북쪽
export function euljitwin(m) {
  put(m, 290, 6645, 183.3, 114, 60); level(m, 0, -36, 0.3);
  const L = 10, F = 4.25, H = L + F * 18, W1 = L + F * 11, W2 = L + F * 6, T = 90.3, FIN = paint("#DADFDF", MADE.metal), G = "jgEul", D = "jgEulFin", Q = "jgEulSouth";
  const E = [[-57.2, -20.4], [-13.9, -20.4], [-13.8, -6.5], [-7.7, -6.5], [-7.7, 26.3], [-57.2, 26.5]], V = [[-57.2, 6], [-54.9, -17.6], [-33, -20.4], ...E.slice(1)], U = [[7.1, -24.4], [36, -26.6], [58.2, -23.9], [56.2, 23.3], [15.9, 23.1], [14.9, 4.3], [8.8, 4.4]], N = [[7.1, -24.4], [36, -26.6], [44, -25.6], [55.4, -21.4], [57.4, -5], ...U.slice(3)];
  // 벽 하나를 세로로 나눈다: parts [[끝 자리, [[아래, 위, 겉감], ...]], ...]
  const split = (p, q, parts) => { let s = 0; const l = long(p, q); for (const [t, bands] of parts) { for (const [low, high, skin] of bands) m.wall(mix(p, q, s / l), mix(p, q, t / l), low, high, skin); s = t; } };
  skirt(m, V, "jgEulStone", 10); skirt(m, N, "jgEulStone", 10); m.ring(V, 0, L, "hallGlass"); m.ring(N, 0, L, "hallGlass");
  // 동쪽 동: 위 덩어리가 북동쪽 모서리에서 내민다
  m.ring(V, L, W1, G, (i) => (i === 2 ? null : i === 6 ? { skin: Q } : {})); { const l = long(V[2], V[3]); split(V[2], V[3], [[l, [[L, L + F * 5, G], [L + F * 5, W1, D]]]]); }
  m.ring(E, W1, H, G, (i) => (i ? (i === 4 ? { skin: Q } : {}) : null)); { const l = long(E[0], E[1]); split(E[0], E[1], [[17, [[W1, H, G]]], [l, [[W1, H - F * 2, D], [H - F * 2, H, G]]]]); } m.ring(E, H, 88.6, G, { blank: true }); m.cap(E, W1, SOFFIT, { down: true }); lipped(m, E, 88.6, 1.4); m.solid(V, 88);
  // 서쪽 동: 북서쪽 모서리의 아래가 물러난다
  m.ring(N, L, W2, G, (i) => (i === 0 ? { skin: D } : i === 5 ? { skin: Q } : {})); m.ring(U, W2, H, G, (i) => (i ? (i === 3 ? { skin: Q } : {}) : null)); { const l = long(U[0], U[1]); split(U[0], U[1], [[l, [[W2, H - F * 2, D], [H - F * 2, H, G]]]]); } m.ring(U, H, T, "jgEulClear"); m.cap(U, W2, SOFFIT, { down: true }); lipped(m, U, T, 1.4); m.solid(N, T);
  // 을지로 쪽의 낮은 유리 덩어리, 두 동 사이, 남쪽의 풀벽
  const P = [[4.4, -30.4], [54.4, -31], [54.4, -24.6], [36, -26.6], [4.4, -24.2]], M = [[-14, -20.6], [7, -20.6], [7, 22], [-8, 22], [-8, -6.6], [-14, -6.6]], Z = [[-52, 24], [54, 21], [54.3, 30], [-51.7, 32]];
  for (const [R, h, skin] of [[P, 19, "jgEulPod"], [M, 17.8, "jgEulPod"], [Z, 11.4, "jgEulPod"]]) { skirt(m, R, "jgEulStone", 10); m.ring(R, 0, h, skin); m.cap(R, h, "deckRoof"); m.solid(R, h); if (near(m)) hoop(m, R, h - 0.5, h + 0.35, 0.2, FIN); }
  if (!near(m)) return;
  fins(m, V[2], V[3], L + F * 5, W1, 13, 0.16, 0.5, FIN, 1); fins(m, mix(E[0], E[1], 17 / 43.3), E[1], W1, H - F * 2, 18, 0.16, 0.5, FIN, 1); fins(m, U[0], U[1], W2, H - F * 2, 19, 0.16, 0.5, FIN, 1); fins(m, E[5], E[0], W1, 88.6, 16, 0.1, 0.25, FIN, 0); fins(m, U[1], U[2], W2, H, 8, 0.1, 0.25, FIN, 0);
  for (const R of [E, U]) hoop(m, R, (R === E ? 88.6 : T) - 0.45, (R === E ? 88.6 : T) + 0.15, 0.18, FIN);
  { const l = long(Z[2], Z[3]); for (let i = 0; i < 20; i++) strip(m, Z[2], Z[3], 1.6 + i * 5.2, 4.4 + i * 5.2 - (i % 3) * 0.4, 1.4, 10.4, paint(["#5F6640", "#7E774C", "#4C5B3C"][(i * 2) % 3]), 0.35); strip(m, Z[2], Z[3], l * 0.46, l * 0.54, 0, 10.6, "hallGlass", 0.12); }
  awning(m, [12, -30.5], [46, -30.9], 4.4, 5.2, { skin: FIN, light: 1 }); m.box(28, -31.05, 10, 0.5, 0, 3.6, "door", { roof: STEEL }); awning(m, [-13, -20.6], [6, -20.6], 4, 5.2, { skin: FIN, light: 0.9 }); m.box(-3.5, -20.9, 7, 0.5, 0, 3.6, "door", { roof: STEEL });
  for (const [a, b] of [[-32, 3], [37, -2]]) { const h = a < 0 ? 87.2 : 88.9; plant(m, h, [[a, b, 22, 17, 4.2, "louver"], [a + 9, b + 14, 12, 6, 2.8]]); helipad(m, a, b, h + 5, 5.4); for (const d of [-14, -10.6]) m.plate([[a - 14, b + d, h + 0.7], [a + 14, b + d, h + 0.7], [a + 14, b + d + 2.6, h + 1.7], [a - 14, b + d + 2.6, h + 1.7]], "asanSolar", { both: true }); m.spot([a, b - 18, h + 3], "red", { size: 2, blink: 2.5 }); }
  m.sign("대우건설", 21, -25.75, H + 0.1, -94.4, 4.2, { ink: "#F2F5F5", glow: 3, most: 16 }); m.sign("을지트윈타워", 28, -31.2, 6.4, -90.7, 1.5, { ink: "#F2F5F5", glow: 2.4, most: 14 });
  for (const [a, w] of [[-34, 26], [0, 30], [34, 26]]) { const g = m.foot(a, 38); m.box(a, 38, w, 4, g - 5, g + 0.5, "jgEulStone", { roof: HEDGE }); m.solid(rect(a - w / 2, 36, a + w / 2, 40), g + 0.5); for (const s of [-0.3, 0.05, 0.35]) m.tree(a + w * s, 38, 6 + s * 3, 0, g + 0.4); }
}

// ── 포스트타워(서울중앙우체국): 지퍼가 열리듯 위로 갈라지는 흰 돛 두 장. 앞(-b)은 한국은행 앞 네거리 쪽인 서쪽
export function posttower(m) {
  put(m, -1044.3, 6136.6, -98.3, 78, 40); level(m, -14, -24, 0.2);
  const LOW = 14, HI = 91, HO = 86, W = "jgPost", RED = paint("#A84A3E", 0.25), n = m.lod ? 5 : 9;
  const R = [[-36, -18.6], [1.5, -18.6], [6.3, -17.7], [39.6, -3.8], [35.2, 19], [9.7, 19.4], [-15.6, 14.4], [-39.6, 4.5]]; skirt(m, R, "jgPostStone", 10); m.ring(R, 0, LOW, "hallGlass", (i) => (i > 2 ? { skin: "jgPostSide" } : {})); m.cap(R, LOW, "deckRoof"); m.solid(R, LOW);
  // 돛 하나: 벽 p-q에 세우고, t는 두 돛 사이에서 바깥쪽으로 잰 m. flip이면 왼쪽(북쪽) 돛
  const sail = (p, q, flip, deep) => {
    const l = long(p, q), pos = (t, d, h) => [...shift(mix(p, q, (flip ? l - t : t) / l), out(p, q, -d)), h], put4 = (list, skin, more) => m.plate(flip ? [...list].reverse() : list, skin, more), inner = (h) => (h < 44 ? 0 : 10 * ((h - 44) / (HI - 44)) ** 1.6), outer = (h) => l - (6 * (h - LOW)) / (HI - LOW), w = 2.3;
    const hs = Array.from({ length: n + 1 }, (_, i) => i / n), lo = (k) => LOW + (HI - LOW) * k, hi = (k) => LOW + (HO - LOW) * k;
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [lo(hs[i]), lo(hs[i + 1]), hi(hs[i]), hi(hs[i + 1])];
      put4([pos(inner(a), 0, a), pos(inner(a) + w, 0, a), pos(inner(b) + w, 0, b), pos(inner(b), 0, b)], W); put4([pos(outer(c) - w, 0, c), pos(outer(c), 0, c), pos(outer(d), 0, d), pos(outer(d) - w, 0, d)], W);
      put4([pos(inner(a), 6, a), pos(inner(a), 0, a), pos(inner(b), 0, b), pos(inner(b), 6, b)], W); put4([pos(outer(c), 0, c), pos(outer(c), 6, c), pos(outer(d), 6, d), pos(outer(d), 0, d)], W);
      if (near(m)) { put4([pos(inner(a) + w, 0, a), pos(inner(a) + w, 1, a), pos(inner(b) + w, 1, b), pos(inner(b) + w, 0, b)], W); put4([pos(outer(c) - w, 1, c), pos(outer(c) - w, 0, c), pos(outer(d) - w, 0, d), pos(outer(d) - w, 1, d)], W); if (b > 78) { put4([pos(inner(a) + w, 6, a), pos(inner(a), 6, a), pos(inner(b), 6, b), pos(inner(b) + w, 6, b)], W); put4([pos(outer(c), 6, c), pos(outer(c) - w, 6, c), pos(outer(d) - w, 6, d), pos(outer(d), 6, d)], W); } }
    }
    // 창이 줄지은 가운데, 그 밑의 세로 틈, 비스듬한 큰 유리, 꼭대기의 빈 틀
    const side = [18.5, 30, 44, 52, 60, 68, 76, 82.6], far = [79, 18.5], field = [...far.slice(1).map((h) => pos(outer(h) - w, 1, h)), ...far.slice(0, 1).map((h) => pos(outer(h) - w, 1, h)), ...[...side].reverse().map((h) => pos(inner(h) + w, 1, h))]; put4(field, "jgPostWin"); put4([pos(w, 0.4, LOW), pos(outer(LOW) - w, 0.4, LOW), pos(outer(18.5) - w, 0.4, 18.5), pos(w, 0.4, 18.5)], "jgPostSlit");
    const it = inner(HI), ot = outer(HO); put4([pos(it, 0, HI - 2.4), pos(ot, 0, HO - 2.4), pos(ot, 0, HO), pos(it, 0, HI)], W); put4([pos(it, 0, HI), pos(ot, 0, HO), pos(ot, 6, HO), pos(it, 6, HI)], W); put4([pos(ot, 6, HO - 2.4), pos(it, 6, HI - 2.4), pos(it, 6, HI), pos(ot, 6, HO)], W); put4([pos(it, 6, HI - 2.4), pos(ot, 6, HO - 2.4), pos(ot, 0, HO - 2.4), pos(it, 0, HI - 2.4)], W, { dim: 0.3 });
    if (near(m)) { put4([pos(inner(55.4) + w, 0.8, 55.4), pos(l * 0.62, 0.8, 59.4), pos(l * 0.62, 0.8, 61.6), pos(inner(61.6) + w, 0.8, 61.6)], "jgPostBay"); put4([pos(inner(82.6) + w, 0.95, 82), pos(outer(79) - w, 0.95, 78.4), pos(outer(79) - w, 0.95, 79.2), pos(inner(82.6) + w, 0.95, 82.8)], W); }
    // 돛 뒤의 푸른 유리 덩어리
    const B = "jgPostBody", top = 79, t0 = 1.2, a = pos(t0, 6, 0), b = pos(outer(LOW), 6, 0), c = pos(outer(LOW), deep, 0), d = pos(t0, deep, 0), b1 = pos(outer(top), 6, 0), c1 = pos(outer(top), deep, 0), ring = [a, b1, c1, d].map((x) => x.slice(0, 2)), wall = (x, y, ...more) => (flip ? m.wall(y, x, ...more) : m.wall(x, y, ...more)), s = (x) => x.slice(0, 2);
    wall(s(a), s(b1), LOW, top, B); wall(s(c1), s(d), LOW, top, B); wall(s(d), s(a), LOW, top, B); put4([[...s(b), LOW], [...s(c), LOW], [...s(c1), top], [...s(b1), top]], "jgPostSide"); put4([[...s(c), LOW], [...s(c1), LOW], [...s(c1), top]], B);
    m.cap(flip ? [...ring].reverse() : ring, top, "roof"); const mid = [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2]; plant(m, top, [[mid[0], mid[1], 15, 13, 5, "jgPostSide"]]); helipad(m, mid[0], mid[1], top + 5.6, 5.4); m.solid([p, q, s(pos(flip ? 0 : l, deep, 0)), s(pos(flip ? l : 0, deep, 0))], HO); return pos;
  };
  sail([-35.8, -18.6], [1.2, -18.6], true, 25); const right = sail([6.6, -17.7], [39.5, -3.8], false, 25);
  // 두 돛을 잇는 허리와 둥근 전망 통 넷
  m.prism([[-2, -15], [9, -14], [13, 16], [-7, 13]], LOW, 45, "jgPostBody", "deckRoof"); m.box(3.9, -18.6, 7, 4, 0, 52, W); if (!near(m)) return;
  for (let i = 0; i < 4; i++) { const h = 31 + i * 5.2; m.lathe(3.9, -20.7, [[1.4, h - 0.8], [3.3, h], [3.3, h + 1.3], [3.05, h + 1.3, W], [3.05, h + 3, "jgPostDrum"], [3.35, h + 3], [3.35, h + 3.7], [0, h + 3.9]], W, { from: -200, to: 20, n: m.lod ? 6 : 14 }); }
  // 한가운데가 부푼 유리 차양과 비스듬한 깃대
  { const k = m.lod ? 6 : 14, a = (i) => -35 + (73 * i) / k, back = (x) => (x < 2 ? -18.8 : -18.8 + Math.max(0, x - 6) * 0.42), front = (x) => back(x) - 3 - 7.5 * Math.sin((Math.PI * (x + 35)) / 73) ** 0.8, F = Array.from({ length: k + 1 }, (_, i) => [a(i), front(a(i)), 11.4]), K = Array.from({ length: k + 1 }, (_, i) => [a(i), back(a(i)), 13.4]);
    for (let i = 0; i < k; i++) { m.plate([F[i], F[i + 1], K[i + 1], K[i]], "greenhouse"); m.plate([K[i], K[i + 1], F[i + 1], F[i]].map(([x, y, h]) => [x, y, h - 0.1]), "greenhouse", { dim: 0.2 }); m.rod(F[i], F[i + 1], 0.32, WHITE, { sides: 5 }); } for (let i = 0; i <= k; i += 2) m.rod(F[i].map((v, j) => (j === 2 ? v - 0.3 : v)), K[i].map((v, j) => (j === 2 ? v - 0.3 : v)), 0.2, WHITE, { sides: 4 });
    for (const i of m.lod ? [] : [2, 5, 9, 12]) m.column(F[i][0], F[i][1] + 1.2, 0.3, m.foot(F[i][0], F[i][1] + 1.2) - 0.5, 11.6, WHITE); m.sign("서울중앙우체국  POST TOWER", 3.5, front(3.5) - 0.3, 11.2, -88, 1.3, { ink: "#C2503F", glow: 1.3, most: 22 }); }
  m.box(-6, -18.95, 9, 0.5, 0, 3.6, "door", { roof: STEEL }); m.box(20, -12.2, 7, 0.5, 0, 3.6, "door", { roof: STEEL, turn: 22.9 });
  if (!m.lod) for (const a of [-24, -10, 16]) { const g = m.foot(a, -33); m.rod([a, -33, g - 0.4], [a + 1.6, -31.6, g + 12], 0.34, WHITE, { sides: 4, thin: 0.26 }); m.plate([[a + 0.75, -32.4, g + 5], [a + 2.6, -32.9, g + 4.4], [a + 3.1, -32.3, g + 9.8], [a + 1.5, -31.8, g + 10.6]], paint("#D9DDE2"), { both: true }); m.pool(a, -31, 6, 0.8); }
  for (let i = 0; i < 3; i++) m.plate([right(15 + i * 1.7, -0.2, 81.5 - i * 0.5), right(16.2 + i * 1.7, -0.2, 81.5 - i * 0.5), right(18 + i * 1.3, -0.2, 85 - i * 0.7), right(17 + i * 1.3, -0.2, 85 - i * 0.7)], RED, { both: true });
  m.spot(right(10, 2, HI + 0.8), "red", { size: 2, blink: 2.5 });
}

// 두 끝 사이에서 s만큼 안쪽(왼쪽)으로 휜 줄. s가 0보다 작으면 바깥으로 부푼다
const bow = (p, q, s, n) => Array.from({ length: n + 1 }, (_, i) => shift(mix(p, q, i / n), out(p, q, (-4 * s * i * (n - i)) / (n * n))));

// ── 웨스틴 조선 서울: 세 갈래로 뻗은 날개 사이가 오목하게 휜 연분홍 돌벽의 호텔
export function westinjosun(m) {
  put(m, -1234, 6452, 0, 70, 70); level(m, -40, -6, 0.2);
  const n = m.lod > 1 ? 4 : m.lod ? 7 : 10, A = 9, F = 3.25, K = A + F * 14, M = K + 4.8, W = M + 1.3, H = W + 4.5, T = 66.8, STONE = "jgWestinStone", ROOF = paint("#4A4C4A"), CLAY = paint("#7E6455");
  const w = [-31.5, -5.5], s = [3.5, -32], e = [19.5, -25], o = [26.5, 19], c = [12.5, 27], z = [-31.5, 13], arcs = [bow(w, s, 7.5, n), bow(e, o, 7.5, n), bow(c, z, 10.5, n)], ends = [[s, e], [o, c], [z, w]], R = arcs.flat();
  skirt(m, R, STONE, 13); m.solid(R, T);
  for (const a of arcs) { m.bend(a, 0, A, "jgWestinFoot"); m.bend(a, A, K, "jgWestinRoom"); m.bend(a, K, M, "jgWestinTall"); m.bend(a, M, W, STONE); m.bend(a, W, H, "jgWestinTop"); m.bend(a, H, T, STONE); }
  for (const [p, q] of ends) { const l = long(p, q), a = mix(p, q, 2.2 / l), b = mix(p, q, 1 - 2.2 / l); m.wall(p, q, 0, A, STONE); m.wall(a, b, A, W, STONE); m.wall(p, a, A, K, "jgWestinEdge"); m.wall(b, q, A, K, "jgWestinEdge"); m.wall(p, a, K, W, STONE); m.wall(b, q, K, W, STONE); m.wall(p, q, W, H, "jgWestinTop", { n: 3 }); m.wall(p, q, H, T, STONE); }
  lipped(m, R, T, 0.9);
  // 낮은 채: 북쪽과 동쪽의 둥근 연회장, 북동쪽의 붉은 옥상, 소공로 쪽의 둥근 유리 별관
  const ring = (a, b, r, from = 0) => Array.from({ length: m.lod ? 14 : 20 }, (_, i) => { const t = ((from + i * (360 / (m.lod ? 14 : 20))) * Math.PI) / 180; return [a + Math.cos(t) * r, b + Math.sin(t) * r]; }), tub = (r, low, high, skin, roof) => { m.ring(r, -14, low, STONE, { blank: true }); m.bend(r, low, high, skin, { closed: true }); m.cap(r, high, roof); m.solid(r, high); };
  tub(ring(-7, 20, 14.5), 0, 8.4, "jgWestinHall", ROOF); tub(ring(31, -3, 18.5), -4.2, 8.4, "jgWestinHall", ROOF); const D = ring(-13, -20.5, 15.5); tub(D, -4.6, 13.8, "hallGlass", "roof");
  const Y = [[24, 14], [47, 4], [57, -4], [34.5, 50], [9, 40], [12, 26]]; skirt(m, Y, STONE, 12); m.ring(Y, 0, 5.8, "jgWestinHall", (i) => (i > 0 && i < 4 ? {} : null)); m.cap(Y, 5.8, CLAY); m.solid(Y, 5.8); const X = rect(5, -37.5, 21, -27); skirt(m, X, STONE, 14); m.ring(X, 0, 4.6, STONE); m.cap(X, 4.6, "deckRoof"); m.solid(X, 4.6);
  if (!near(m)) return;
  m.lathe(-13, -20.5, [[15.6, 13.8], [14.4, 15.6], [9.6, 17.6], [4, 18.6], [0, 18.8]], "greenhouse", { n: m.lod ? 12 : 20, smooth: true }); for (const h of [3.9, 8.6, 13.2]) hoop(m, D, h, h + 0.9, 0.35, STONE); hoop(m, ring(-7, 20, 14.5), 7.4, 8.8, 0.45, STONE); hoop(m, ring(31, -3, 18.5), 7.4, 8.8, 0.45, STONE);
  hoop(m, R, H + 0.2, T + 0.1, 0.45, STONE); hoop(m, R, M + 0.1, W - 0.1, 0.22, STONE);
  // 옥상의 둥근 기계실과 둘레
  m.lathe(-1.5, 2, [[8.6, T - 0.9], [8.6, T + 3.6], [8.2, T + 4.2], [0, T + 4.5]], "jgWestinStone", { n: 24 }); plant(m, T - 0.9, [[9.5, -18, 9, 11, 3.4, "louver"], [17, 14, 9, 8, 2.8]]); m.lathe(-24.5, 4, [[3.2, T - 0.9], [3.2, T + 0.8], [2.6, T + 0.8], [2.6, T], [0, T]], WHITE, { n: 18 });
  // 서쪽 정문의 검은 철골 차양: 유리판마다 X자 살
  { const u = [0.643, -0.766], v = [0.766, 0.643], at = (x, y, h) => [-43 + u[0] * x + v[0] * y, -10 + u[1] * x + v[1] * y, h], h = 6, L = 8.4, W2 = 5; for (const y of [-W2, W2]) m.rod(at(-L, y, h), at(L, y, h), 0.36, COAL, { sides: 4 }); for (let i = 0; i <= 4; i++) { const x = -L + (L * i) / 2; m.rod(at(x, -W2, h), at(x, W2, h), i % 4 ? 0.2 : 0.36, COAL, { sides: 4 }); if (i < 4 && !m.lod) { m.rod(at(x, -W2, h + 0.3), at(x + L / 2, W2, h + 0.3), 0.12, STEEL, { sides: 4 }); m.rod(at(x + L / 2, -W2, h + 0.3), at(x, W2, h + 0.3), 0.12, STEEL, { sides: 4 }); } }
    m.plate([at(-L, -W2, h + 0.2), at(L, -W2, h + 0.2), at(L, W2, h + 0.2), at(-L, W2, h + 0.2)], paint("#A7B8BC", MADE.glass), { both: true }); for (const x of [-L + 0.8, L - 0.8]) for (const y of [-W2 + 0.7, W2 - 0.7]) { const [a, b] = at(x, y, 0); m.box(a, b, 1.1, 1.1, -5, h - 0.2, STONE, { turn: -50 }); } const [a, b] = at(0, 0, 0); m.pool(a, b, 11, 1.2); m.box(-32, 3.7, 0.5, 9, 0, 3.8, "door", { roof: STEEL }); m.box(-32.3, 3.7, 1.8, 11, 4.4, 5.1, COAL, { under: WHITE }); }
  m.sign("THE WESTIN", -31.6, 3.75, 55.6, 180, 2.9, { ink: "#F3EFE8", glow: 3, most: 13 }); m.sign("JOSUN", -31.6, 3.75, 52.8, 180, 2.9, { ink: "#F3EFE8", glow: 3, most: 10 }); m.sign("THE WESTIN JOSUN", 11.5, -28.6, 54, -66, 2.4, { ink: "#F3EFE8", glow: 3, most: 13 });
  if (!m.lod) for (const [a, b, t] of [[-28, 33, 11], [-20, 37, 9], [-38, 24, 10], [-52, 6, 8]]) m.tree(a, b, t, 0); m.wash(z, w, 0, 26, "warm", { power: 0.22 });
}

// ── 더 플라자: 서울광장을 보고 살짝 꺾인 구릿빛 금속 벽, 창마다 모를 접은 틀. 앞(-b)은 북쪽
export function plazahotel(m) {
  put(m, -1405, 6476, 178.4, 92, 24); level(m, 0, -20, 0.2);
  const P = 16, F = 3.2, K = P + F * 16, G = K + 1.2, C = G + 4, T = 82, METAL = "jgPlazaMetal", GREEN = paint("#4A5040"), BAND = paint("#3D3A34"), R = [[-38, -5.2], [14, -5.6], [44.5, -10.8], [49.8, 1.3], [16.6, 12.4], [-42.5, 12.3], [-42.5, 4.6]], Q = [[-39, -7.6], [14.4, -8.1], [45.8, -13.4], [50.1, 1.3], [16.7, 12.5], [-42.6, 12.4], [-42.6, 4.4]];
  const own = (i) => (i < 2 ? {} : i === 3 || i === 4 ? { skin: "jgPlazaBack" } : { skin: METAL }); skirt(m, Q, "jgPlazaStone", 10); m.ring(Q, 0, P, "jgPlazaPod", (i) => (i > 2 && i < 5 ? { skin: "jgPlazaBack" } : {})); m.cap(Q, P, "deckRoof"); m.solid(Q, P); m.solid(R, T);
  m.ring(R, P, K, "jgPlaza", own); m.ring(R, K, G, METAL); m.ring(R, G, C, "jgPlazaBand"); m.ring(R, C, T, METAL); lipped(m, R, T, 3);
  const S = rect(-47.3, 3.8, -42.3, 13.2); skirt(m, S, "jgPlazaRib", 10); m.ring(S, 0, T + 4, "jgPlazaRib"); m.cap(S, T + 4, "roof"); m.solid(S, T); if (!near(m)) return;
  // 모를 접은 금속 틀: 창 사이마다 세모로 솟은 가로 살과 세로 살
  if (!m.lod) for (const [i, n] of [[0, 14], [1, 8]]) {
    const p = R[i], q = R[i + 1], l = long(p, q), s0 = (l - n * 3.7) / 2, at = (s, d) => shift(mix(p, q, Math.min(1, Math.max(0, s / l))), out(p, q, d)), e = 0.72, g = 0.62, tip = 0.62;
    for (let k = 0; k <= n; k++) { const s = s0 + k * 3.7; m.wall(at(s - e, 0.03), at(s, tip), P, K, METAL); m.wall(at(s, tip), at(s + e, 0.03), P, K, METAL); }
    for (let k = 0; k <= 16; k++) { const h = P + k * F, x = (s, d, y) => [...at(s, d), y]; m.plate([x(0, 0.03, h - g), x(l, 0.03, h - g), x(l, tip, h), x(0, tip, h)], METAL); m.plate([x(0, tip, h), x(l, tip, h), x(l, 0.03, h + g), x(0, 0.03, h + g)], METAL); }
  }
  hoop(m, R, C - 0.1, C + 0.7, 0.35, METAL); hoop(m, R, T - 0.4, T + 0.1, 0.2, METAL);
  // 낮은 채의 풀 띠와 앞으로 나온 조약돌 무늬 갑판
  for (const [h, k, d] of [[9.9, 11.5, 1.1], [14.5, 16.2, 1.3]]) { hoop(m, Q, h, k, d, BAND); m.ring(inset(Q, -d - 0.06), h + 0.45, k - 0.5, GREEN); } const D = [[-37, -7.7], [-33.4, -14], [21, -14.8], [27.5, -11.4], [27.5, -10.4], [14.4, -8.2]]; m.ring(D, 4.7, 5.6, BAND); m.ring(D, 5.6, 8.3, "jgPebble"); m.ring(D, 8.3, 9.3, BAND); m.ring(inset(D, -0.06), 8.5, 9, GREEN); m.ring(inset(D, -0.06), 4.9, 5.35, GREEN); m.cap(D, 9.3, "jgPebbleRoof"); m.cap(D, 4.7, WHITE, { down: true, dim: 0.2 });
  for (let i = 0; i < 6; i++) { const a = -30.5 + i * 9.9, b = -12.7 - i * 0.13; m.box(a, b, 1.2, 1.2, -5, 2.9, GREEN, { roof: null }); m.box(a, b, 0.9, 0.9, 2.9, 4.7, PALE, { roof: null }); m.solid(rect(a - 0.6, b - 0.6, a + 0.6, b + 0.6), 4.7); m.pool(a, b - 1, 5, 0.8); } m.box(4, -8.3, 9, 0.5, 0, 3.6, "door", { roof: STEEL }); m.box(-20, -8.1, 7, 0.5, 0, 3.6, "door", { roof: STEEL }); m.box(47, -13, 1.5, 1.5, -6, 9.9, PALE, { roof: null });
  helipad(m, -29, 4.5, T + 1.6, 5.4); m.box(-29, 4.5, 13.4, 12.4, T - 3, T + 1.1, "jgPlazaStone", { roof: null }); plant(m, T - 3, [[-10, 7, 8, 7, 4.4, "louver"], [1, 7, 8, 7, 4.4, "louver"], [11, 7, 8, 7, 4.8, "jgPlazaStone"], [33, -1, 14, 7, 4.2, "louver"]]);
  m.sign("THE PLAZA", -20, -5.4, 74.6, -90, 5.4, { ink: "#F4F0E6", glow: 3, most: 32, space: 0.45 }); m.sign("P", 39.6, -10.2, 73.4, -99.7, 8.5, { ink: "#F4F0E6", glow: 3, most: 8 }); m.sign("THE PLAZA", 4, -8.55, 3.75, -90, 0.8, { ink: "#F4F0E6", glow: 2, most: 8 });
  m.wash(R[0], R[1], P, P + 30, "warm", { power: 0.14 }); m.wash(R[1], R[2], P, P + 30, "warm", { power: 0.14 });
}

// ── 현대시티아울렛 동대문점(위층은 호텔 스카이파크): 층층이 물러나는 검푸른 유리 다섯 줄, 네온이 흐르는 유리 기둥. 앞(-b)은 두산타워 쪽인 동쪽
export function hyundaioutlet(m) {
  put(m, 1206.6, 6927.6, 93.6, 62, 60); level(m, 0, -40, 0.2);
  const T = 93, Z = "jgHydStone", G = "jgHydGlass", R = [[-25.6, -28], [25.6, -28], [25.6, -24.4], [30.9, -24.4], [30.9, 20.5], [25.7, 20.5], [25.7, 28.5], [-28, 28.5], [-28, 20.5], [-31, 20.5], [-31, -22.8], [-25.6, -22.8]], corner = [1, 2, 4, 5, 7, 8, 10, 11], face = (a0, a1, b, low, high, skin, more) => m.wall([a0, b], [a1, b], low, high, skin, more);
  skirt(m, R, Z, 10); m.ring(R, 0, 46, Z, (i) => (corner.includes(i) ? { skin: "jgHydBand" } : {})); m.ring(R, 46, T, "jgHydRoom", (i) => (i ? (corner.includes(i) ? { skin: "jgHydNook" } : {}) : { skin: Z })); lipped(m, R, T, 1.5); m.solid(R, T);
  // 앞면: 아래로 갈수록 두꺼워지는 벽과 다섯 줄의 유리
  const B = rect(-20.5, -30.6, 20.5, -28), C = rect(-20.5, -29.3, 20.5, -28), three = (r, low, high) => m.ring(r, low, high, Z, (i) => (i === 2 ? null : {})); skirt(m, B, Z, 10); three(B, 0, 62.9); m.cap(B, 62.9, "deckRoof"); three(C, 62.9, 74); m.cap(C, 74, "deckRoof"); m.solid(B, 62);
  for (const a of [-16, -8, 0, 8, 16]) { face(a - 2.8, a + 2.8, -28.1, 72.1, T - 0.8, G); face(a - 3.2, a + 3.2, -29.4, 60.5, 74, G); if (a !== 8) face(a - 3.4, a + 3.4, -30.7, 46, 62.75, G); } for (const s of [-1, 1]) face(s * 23 - 1.6, s * 23 + 1.6, -28.08, 62, 90, "jgHydNook");
  face(-19.8, 4, -30.72, 6.4, 18.4, "jgHydShop"); face(12.2, 19.8, -30.72, 6.4, 18.4, "jgHydShop"); face(-19.8, 4, -30.72, 0, 5.4, "hallGlass"); face(12.2, 19.8, -30.72, 0, 5.4, "hallGlass"); face(-19.8, 4, -30.72, 19.6, 23.4, "jgHydBlank"); face(12.2, 19.8, -30.72, 19.6, 23.4, "jgHydBlank"); face(-10.6, 3.2, -30.76, 25, 44.6, "poster"); face(4.4, 11.8, -30.95, 0, 62.4, "jgHydNeon");
  if (!near(m)) return;
  for (const a of [4.2, 12]) m.box(a, -30.8, 0.45, 0.9, 0, 63, Z); m.box(8.1, -30.9, 8, 1.1, 62.4, 64.4, COAL); for (const a of [-20.2, -12, -4, 4, 12, 20.2]) { m.box(a, -29.35, 0.7, 0.8, 62, 75.4, Z); m.box(a, -28.2, 0.7, 0.9, 74, T + 0.4, Z); if (a !== 4 && a !== 12) m.box(a, -30.7, 0.7, 0.8, 44.6, 63.4, Z); }
  // 네온: ㄷ자와 ㄴ자로 꺾인 빛줄기
  { const hues = ["#C46A58", "#6E8CB8", "#C6A160", "#CFD6DC", "#7FA38E"], bar = (a0, a1, h0, h1, k) => face(a0, a1, -31.02, h0, h1, paint(hues[k % 5], 0.85)); for (let i = 0; i < 7; i++) { const h = 5 + i * 7.6, up = i % 2; bar(5.6, 5.9, h, h + 5.6, i); bar(10.3, 10.6, h, h + 5.6, i + 1); up ? bar(5.6, 10.6, h + 5.3, h + 5.6, i) : bar(5.6, 10.6, h, h + 0.3, i + 1); if (!m.lod) bar(6.9, 7.1, h + 1.4, h + 6.6, i + 2); } }
  // 모서리 기둥의 다이아몬드 장식
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * 23.1, h = 27 + i * 7.6 + (s > 0 ? 5 : 0), c = [a, -28.95, h], k = [[a, -28.04, h - 2.1], [a + 1.7, -28.04, h], [a, -28.04, h + 2.1], [a - 1.7, -28.04, h]]; for (let j = 0; j < 4; j++) m.plate([k[j], k[(j + 1) % 4], c], paint(["#6A6B69", "#A29A8C", "#C9C1B1", "#7E776C"][j], MADE.metal)); }
  // 꼭대기의 간판 틀
  for (let i = 0; i <= 8; i++) m.box(-25 + i * 6.25, -27.7, 0.35, 0.35, T - 1, T + 6.4, STEEL); for (const h of [T + 0.6, T + 3.4, T + 6.2]) m.box(0, -27.7, 50.6, 0.3, h, h + 0.25, STEEL); m.sign("현대시티아울렛", -12.6, -28, T + 1.2, -90, 4.4, { ink: "#3E464C", glow: 3, most: 21 }); m.sign("HOTEL SKYPARK", 12.4, -28, T + 1.2, -90, 5, { ink: "#3E464C", glow: 3, most: 25 });
  m.sign("현대시티아울렛", 31, 2, 36, 0, 5, { ink: "#4E5458", glow: 3, most: 26 }); m.sign("현대시티아울렛", -31.1, 4, 36, 180, 5, { ink: "#4E5458", glow: 3, most: 26 }); m.sign("cafe24", 8.1, -31.5, 62.5, -90, 2, { ink: "#EFF1EE", glow: 3, most: 7 }); m.sign("cafe24", -31.1, -6, 84, 180, 4.4, { ink: "#EFF1EE", glow: 3, most: 16 }); m.sign("HYUNDAI CITY OUTLETS", -8, -30.9, 5.45, -90, 1, { ink: "#3A3F44", glow: 2.4, most: 17 });
  awning(m, [-14, -30.7], [2, -30.7], 3, 4.6, { skin: COAL, light: 1 }); m.box(-6, -30.95, 8, 0.4, 0, 3.4, "door", { roof: STEEL }); m.box(16, -30.95, 5, 0.4, 0, 3.4, "door", { roof: STEEL }); plant(m, T - 1.5, [[-12, 10, 20, 18, 5, "louver"], [12, 14, 18, 12, 4.4, Z], [12, -8, 16, 18, 3]]); helipad(m, 12, -8, T + 2.2, 6); m.spot([25, -27, T + 7], "red", { size: 2, blink: 2.5 }); if (!m.lod) for (const [a, b] of [[-18, -40], [18, -41], [22, -37]]) m.tree(a, b, 5.5, 3);
}

// ── 밀리오레 동대문과 호텔 밀리오레: 창 없는 돌 상자 위에 둥글게 부푼 청록 유리 탑. 앞(-b)은 장충단로 쪽인 동남쪽
export function migliore(m) {
  put(m, 1278.7, 6857.4, 59, 50, 50); level(m, 5, -31, 0.2);
  const K = 45.3, F = 3.05, H = K + F * 14, Z = "jgMigStone", RED = "#B8414A", P = [[-15.7, -23.9], [25.6, -23.9], [23.8, -18.4], [28.6, -16.5], [10.5, 30.7], [-29.2, 15.7]], n = m.lod > 1 ? 3 : m.lod ? 5 : 9, V = bow([-13, -16.4], [21, -15.4], -2.9, n), R = [...V, [6, 23.6], [-24.4, 13.3]], on = (i, s, t, low, high, skin, off, more) => strip(m, P[i], P[(i + 1) % 6], s, t, low, high, skin, off, more);
  skirt(m, P, Z, 9); m.ring(P, 0, K, Z); lipped(m, P, K, 1.3, "deckRoof"); m.solid(P, K); m.bend(V, K - 1.3, H, "jgMigGlass", { v: 1.3 }); for (const [p, q] of [[V[n], [6, 23.6]], [[6, 23.6], [-24.4, 13.3]], [[-24.4, 13.3], V[0]]]) m.wall(p, q, K - 1.3, H, "jgMigSide", { v: 1.3 }); lipped(m, R, H, 1.2); m.solid(R, H);
  // 돌벽의 창과 들머리의 유리 격자, 북쪽의 전광판
  on(0, 12.4, 29, 0, 20.4, "jgMigLattice", 0.12); on(0, 0.8, 12, 0, 5, "jgMigShop", 0.1); on(0, 29.4, 40.6, 0, 5, "jgMigShop", 0.1); on(3, 1, 49, 0, 5, "jgMigShop", 0.1); on(3, 0.8, 10.4, 8, 32, "jgMigSquare", 0.1); on(3, 1, 49.6, 38.6, 43.4, "jgMigArcade", 0.1); on(5, 32, 41.4, 8, 38, "jgMigSquare", 0.1); on(5, 1, 41, 0, 5, "jgMigShop", 0.1); if (!near(m)) return;
  const L = [P[3], P[4]], d = out(...L, 0.5), le = mix(...L, 15 / long(...L)), re = mix(...L, 29 / long(...L)); m.wall(shift(le, d), shift(re, d), 21.4, 31.4, "led"); { const c = mix(le, re, 0.5); m.box(c[0] + d[0] * 0.4, c[1] + d[1] * 0.4, 15, 0.5, 20.9, 31.9, COAL, { turn: (Math.atan2(re[1] - le[1], re[0] - le[0]) * 180) / Math.PI }); }
  for (const a of [-3.8, 13.8]) m.box(a, -24.2, 1, 0.9, 0, 20.4, Z, { roof: null }); m.box(5, -24.4, 18.4, 1, 20.4, 21.6, Z); awning(m, [-3, -24.2], [13, -24.2], 3.4, 5.2, { skin: STEEL, light: 1.2 }); m.box(5, -24.3, 9, 0.5, 0, 3.6, "door", { roof: STEEL });
  hoop(m, P, K - 0.7, K + 0.2, 0.3, Z); m.box(5, -24.3, 27, 0.9, 32.2, 43.6, paint("#D8D7D2")); m.sign("Migliore", 5, -24.85, 35.6, -90, 8, { ink: RED, glow: 1.2, most: 24 }); m.sign("밀리오레", 5, -24.85, 33, -90, 2.6, { ink: "#5A5450", glow: 2, most: 10 });
  // 층마다 내민 검은 가로 날개
  if (!m.lod) for (let i = 1; i <= 14; i++) { const h = K + F * i, u = bow([-13.4, -16.9], [21.4, -15.9], -2.95, n), x = V.map((p, j) => (j && j < n ? p : u[j])); m.bend(u, h - 0.42, h - 0.08, "jgMigFin"); m.cap([...u, ...[...x].reverse().slice(1, -1)], h - 0.42, SOFFIT, { down: true, dim: 0.2 }); m.cap([...u, ...[...x].reverse().slice(1, -1)], h - 0.08, SOFFIT); }
  // 옥상의 철골과 붉은 글씨, 피뢰침, 붉은 옥상 뜰
  const at = (t, k) => { const a = -13 + 34 * t; return [a, -17 + t - 2.9 * 4 * t * (1 - t) + k]; }; for (let i = 0; i <= 6; i++) { const [a, b] = at(i / 6, 0.4); m.rod([a, b, H - 1], [a, b, H + 6.6], 0.18, STEEL, { sides: 4 }); if (i) for (const h of [H + 1.2, H + 3.8, H + 6.4]) m.rod([...at((i - 1) / 6, 0.4), h], [a, b, h], 0.14, STEEL, { sides: 4 }); } m.sign("Migliore", 4.5, -19.9, H + 1.4, -90, 8.4, { ink: "#C8434B", glow: 1.2, most: 26 }); m.sign("밀리오레", 14.5, -18.9, H + 0.3, -90, 2, { ink: "#C8434B", glow: 1.2, most: 8 });
  m.rod([19.5, -13.6, H - 1], [19.5, -13.6, H + 13], 0.3, STEEL, { thin: 0.08, sides: 5 }); m.spot([19.5, -13.6, H + 13.2], "red", { size: 2, blink: 2.4 }); m.cap([[-14.5, -11.5], [18, -10.6], [16.4, -6.6], [-16, -7.6]], H - 1.05, paint("#7E6052")); plant(m, H - 1.2, [[-2, 4, 17, 11, 3.4, "greenhouse"], [-14, 6, 7, 8, 3, "louver"]]); helipad(m, -10, 15, H + 1, 4.4);
  if (!m.lod) { for (const [a, b] of [[21.6, -20], [25, -13], [23, -8], [-14, -20]]) m.tree(a, b, 4.6, 3, K - 1.2); for (const a of [-12, 5, 22]) m.pool(a, -27, 9, 1.1); } m.wash(P[0], P[1], 21, 34, "warm", { power: 0.25 });
}
