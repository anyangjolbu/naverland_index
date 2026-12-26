// 상암 디지털미디어시티의 남은 사옥들과 합정, 홍대, 홍은동: JTBC, 중앙일보, 에스플렉스센터, DMC타워, 한샘, KGIT, 홍문관, 메세나폴리스, 세아타워, 스위스 그랜드 호텔
// 자리와 크기는 지도의 도형과 항공사진에서, 옆모습은 거리와 하늘에서 찍은 사진에서 재었다.
import { area, circle, rect } from "./tour-mason.js?v=20261226inside10";
import { awning, DARK, helipad, inset, long, mass, mix, out, plant, plot, sheet, shift, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside10";
import { put } from "./tour-site-hanok.js?v=20261226inside10";
import { MADE, paint } from "./tour-world.js?v=20261226inside10";

const COAL = paint("#24282B", MADE.metal), PEARL = paint("#D9DCDA", MADE.metal), ASH = paint("#A9AEAF", MADE.metal), GILT = paint("#6F5B3A", MADE.metal), RUST = paint("#84443A", MADE.metal);
const near = (m) => m.lod < 2;
// 벽 밖으로 wide, 안으로 deep만큼 두른 네모난 띠
const hoop = (m, ring, low, high, wide, deep, skin) => { const o = inset(ring, -wide), i = [...inset(ring, deep)].reverse(); m.ring(o, low, high, skin); m.ring(i, low, high, skin); m.cap(o, high, skin, { holes: [i] }); m.cap(o, low, skin, { down: true, holes: [i] }); };
// 땅속으로 내린 밑동
const root = (m, ring, skin, deep = 10) => m.ring(ring, -deep, 0, skin, { blank: true });

// ── JTBC: 까만 틀에 은색 마디가 있는 둥근 관을 세우고, 귀퉁이마다 마름모 살을 엮은 방송국 ──
export function jtbc(m) {
  put(m, -9215.6, 7801.5, 147.68, 60, 30); m.base += m.foot(4, -20) + 0.2; const R = [[-30.8, -15.1], [29.4, -15.1], [30, 14.6], [-27.8, 16]], H = 100, F = 4.6, B = 8.6, T = B + F * 18;
  root(m, R, "sgJtBase", 12); mass(m, R, 0, B, "sgJtBase", { roof: null, inside: COAL, holes: { 0: [[14, 46, 0, 6.2, 3, "hallGlass"]] } });
  mass(m, R, B, T, "sgJtGlass", { roof: null, side: (i) => [null, { skin: "sgJtFin" }, { skin: "sgJtBack" }, null][i] }); mass(m, R, T, H - 0.9, "sgJtLouver", { roof: "deckRoof", lip: 5 }); hoop(m, R, H - 0.9, H + 0.3, 1.2, 0.6, COAL); m.solid(R, H);
  // 뒷면 양끝에 층층이 붙은 하얀 반달 방
  const [c, d] = [R[2], R[3]], l = long(c, d), drum = (from, n) => { const w = 2.7, pts = []; for (let k = 0; k < n; k++) for (let i = k ? 1 : 0; i <= 6; i++) { const t = (i / 6) * Math.PI, s = from + w * (k + 0.5 - Math.cos(t) / 2), o = out(c, d, 0.1 + Math.sin(t) * 1.5); pts.push(shift(mix(c, d, s / l), o)); } return pts; };
  if (near(m)) for (const [from, n] of [[3.2, 5], [l - 13.6, 4]]) { const p = drum(from, n); m.bend(p, B + F, T, "sgJtDrum"); m.cap(p, T, PEARL); m.cap(p, B + F, PEARL, { down: true }); }
  if (!near(m)) return;
  // 관과 마름모 살: 앞(북동)과 남동쪽
  for (const [i, n, cross] of [[0, 14, [0, 1, 12, 13]], [3, 8, [0, 6, 7]]]) {
    const p = R[i], q = R[(i + 1) % 4], step = m.lod ? 2 : 1, o = out(p, q, 0.5), o2 = out(p, q, 0.95), at = (s, h) => [...shift(mix(p, q, s / n), o2), h];
    for (let k = 0; k <= n; k += step) { const [a, b] = shift(mix(p, q, k / n), o); m.lathe(a, b, [[0.45, B - 0.4], [0.45, H - 0.9]], "sgJtTube", { n: m.lod ? 5 : 9 }); }
    if (!m.lod) for (const k of cross) for (let f = 0; f < 19; f++) for (const s of [0, 1]) for (const [u, v] of [[0.5, s], [s, 0.5]]) { const h = B + F * (f + (u === 0.5 ? 0 : 0.5)), w = 0.055, a = k + u, b = k + v; m.plate([at(a - w, h), at(a + w, h), at(b + w, h + F / 2), at(b - w, h + F / 2)], GILT); }
  }
  plant(m, H - 6, [[-4, 1, 34, 14, 4.2], [20, 2, 9, 12, 3, "roof"]]); m.sign("jtbc", 22.6, -16.3, H - 7.9, -90, 6.4, { ink: "#F4F5F3", glow: 3, most: 15 });
  awning(m, [-14, -15.1], [14, -15.1], 3.4, 6.4, { skin: COAL, under: PEARL, thick: 0.5, light: m.lod ? null : 0.8 });
  if (!m.lod) for (const [a0, a1] of [[-30.4, -22.6], [21.4, 29]]) m.wash([a0, -16.2], [a1, -16.2], B, H - 8, "warm", { power: 0.3 });
}

// ── 중앙일보: 층마다 흰 띠가 계단처럼 꺾이고, 모서리가 세모로 패인 파란 유리 건물(처음 JTBC가 쓰던 곳) ──
export function joongang(m) {
  put(m, -9175.5, 7845.7, 141.81, 56, 32); m.base += m.foot(2, -22) + 0.15; const P = [[-28.2, -15.2], [-0.5, -19], [28.1, -15.5], [28.5, 14.1], [16.8, 17.5], [-27.4, 17.5]], F = 4.2, B = 20, T = B + F * 17, H = T + 7.4;
  const low = inset(P, 1.3); root(m, low, "sgJaBase", 9); mass(m, low, 0, B, "sgJaBase", { roof: null }); m.solid(P, H);
  // 파인 층: 앞의 왼쪽 귀(두 층)와 옆면의 뒤쪽 귀(한 층)를 세모로 도려낸다
  const west = [[-28, -10.2], [-5.5, -18.3], [-0.5, -19], [28.1, -15.5], [28.5, 14.1], [16.8, 17.5], [-27.4, 17.5]], east = [[-28.2, -15.2], [-0.5, -19], [28.1, -15.5], [28.3, 1], [24.4, 15.3], [16.8, 17.5], [-27.4, 17.5]], wa = [[-28.2, -15.2], [-5.5, -18.3], [-28, -10.2]], ea = [[28.3, 1], [28.5, 14.1], [24.4, 15.3]], cuts = [[3, 5, west, wa], [6, 7, east, ea], [8, 10, west, wa], [11, 12, east, ea], [13, 15, west, wa], [15, 16, east, ea]];
  let f = 0; const floors = (to, ring) => { if (to > f) m.ring(ring, B + f * F, B + to * F, "sgJaGlass"); f = to; };
  if (near(m)) for (const [s, t, ring, tri] of cuts) { floors(s, P); floors(t, ring); m.cap(tri, B + s * F, "roof"); m.cap(tri, B + t * F, COAL, { down: true, dim: 0.2 }); } floors(17, P);
  m.cap(P, B, COAL, { down: true, dim: 0.2 }); m.cap(P, T, "deckRoof"); if (!near(m)) { m.ring(P, T, H, "sgJaGlass", { blank: true }); return; }
  // 꺾이며 오르내리는 흰 띠
  const jog = (p, q, s, h, w, up) => { const n = out(p, q, 0.09), l = long(p, q), at = (x, y) => [...shift(mix(p, q, x / l), n), y], t = 1.05, d = 1.8, y = h + up * F * 0.5, lean = [at(s, h), at(s + 0.9, h), at(s + d + 0.9, y), at(s + d, y)]; m.plate(up > 0 ? lean : lean.reverse(), PEARL); m.plate([at(s + d, y), at(s + d + w, y), at(s + d + w, y + t), at(s + d, y + t)], PEARL); };
  if (!m.lod) for (const [i, list] of [[0, [[3, 1, 7, 1], [12, 2, 9, -1], [2, 6, 8, 1], [14, 7, 7, 1], [9, 11, 10, 1], [3, 12, 6, -1], [15, 15.9, 8, 1]]], [1, [[4, 0.9, 9, 1], [15, 2, 8, 1], [2, 4, 7, 1], [11, 5, 12, -1], [6, 7, 9, 1], [17, 8, 8, 1], [3, 10, 10, 1], [12, 12, 9, -1], [5, 14, 8, 1], [16, 15, 9, 1]]], [2, [[3, 2, 8, 1], [14, 4, 9, 1], [5, 8, 7, 1], [13, 10, 9, -1], [4, 13, 8, 1], [15, 14, 8, 1]]]]) for (const [s, n, w, up] of list) jog(P[i], P[i + 1], s, B + n * F, w, up);
  // 꼭대기의 빈 철 격자
  for (const [i, n] of [[0, 6], [1, 6], [2, 6], [3, 2], [5, 6]]) { const p = P[i], q = P[(i + 1) % 6], o = out(p, q, -0.3), at = (k, h) => [...shift(mix(p, q, k / n), o), h]; for (const h of [H, T + 3.7, T + 0.2]) m.rod(at(0, h), at(n, h), h === H ? 0.3 : 0.16, ASH, { sides: 4 }); for (let k = 0; k < n; k++) { m.rod(at(k, T), at(k, H), 0.22, ASH, { sides: 4 }); if (!m.lod) { m.rod(at(k, T), at(k + 1, T + 3.7), 0.12, ASH, { sides: 3 }); m.rod(at(k + 1, T + 3.7), at(k, H), 0.12, ASH, { sides: 3 }); } } }
  for (const b of [-7.4, -5]) m.box(28.8, b, 0.9, 0.5, B, H + 3, ASH, { roof: ASH }); mass(m, rect(-20, -8, 14, 10), T - 1, T + 5, "louver"); helipad(m, -1, 0, T + 8, 8);
  const s = mix(P[1], P[2], 0.72); m.sign("중앙일보", s[0], s[1], T + 1.6, -83, 4.6, { out: 0.35, ink: "#E9ECEC", glow: 2.6, most: 17 });
  awning(m, low[1], low[2], 3.4, 5.4, { from: 0.1, to: 0.62, skin: ASH, under: WHITE, light: m.lod ? null : 0.9 });
}

// ── 에스플렉스센터: 높은 스마티움과 낮은 시너지움이 흰 등뼈를 사이에 두고 서고, 낮은 쪽 발치를 흰 띠가 감는다 ──
export function splex(m) {
  put(m, -9187.7, 7701.8, -39.55, 60, 60); m.base += m.foot(16, -40) + 1.2; const F = 4.3, TOP = 28 + F * 13, H = 100;
  // 시너지움: 유리 상가, 흰 띠벽, 파란 유리
  const foot = rect(-25.4, -39.6, 13.4, 5), belt = rect(-26.4, -40.4, 14.4, 5), body = rect(-27, -41.2, 15, 5); root(m, foot, "sgSpWhite", 11); mass(m, foot, 0, 21, "sgSpShop", { roof: null }); mass(m, belt, 21, 28, "sgSpWhite", { roof: null, under: DARK }); mass(m, body, 28, TOP + 1.6, "sgSpGlass", { roof: "sgDeck", under: PEARL }); m.solid(body, TOP);
  // 발치를 감는 흰 띠: 남서쪽은 밖으로 기운 큰 판, 남동쪽은 위아래 두 줄
  const lean = [[-24, -42.4, 5.5], [15, -42.4, 5.5], [20, -50.4, 21], [-29.4, -50.4, 21]]; m.plate(lean, "sgSpWhite"); m.plate([[-29.4, -50.4, 21], [20, -50.4, 21], [18.6, -39.4, 21.8], [-26.4, -39.4, 21.8]], PEARL); m.plate([[-29.4, -50.4, 21], [-26.4, -39.4, 21.8], [-25.4, -39.4, 5.5], [-24, -42.4, 5.5]], PEARL); m.plate([[-24, -42.4, 5.5], [-25.4, -39.4, 5.5], [13.4, -39.4, 5.5], [15, -42.4, 5.5]], PEARL, { dim: 0.3 });
  if (near(m)) {
    m.plate([[15, -42.4, 5.5], [17, -38, 5.5], [20.6, -44.6, 18.4], [20, -50.4, 21]], PEARL); m.plate([[13.4, -40.6, 5.5], [14, -40.6, 18.4], [20.6, -44.6, 18.4], [17, -38, 5.5]], DARK);
    m.prism([[14.4, -40.4], [20.6, -46], [21, -24], [19, 9], [14.4, 9]], 18.4, 21.6, PEARL, PEARL, { under: DARK }); m.prism([[13.3, -41], [17, -39.6], [18.4, -24], [18.4, -14], [13.3, -14]], 4.6, 6.6, PEARL, PEARL, { under: DARK }); m.prism(rect(13.3, -40, 16.4, 6), 12, 12.7, PEARL, PEARL, { under: DARK });
    m.plate([[17.2, -13.6, 5.6], [17.2, 2, 0], [14, 2, 0], [14, -13.6, 5.6]], "gidan"); // 광장으로 내려오는 계단
    const e = 15.12, kink = [[[-39, 67], [-31, 70.5], [-20, 67], [-12, 69.5]], [[-22, 83], [-14, 75], [-7, 76.5], [1, 72]], [[-18, 56], [-9, 48.5]], [[-36, 45], [-27, 48]]]; for (const l of kink) for (let i = 0; i + 1 < l.length; i++) { const [p, q] = [l[i], l[i + 1]]; m.plate([[e, p[0], p[1]], [e, q[0], q[1]], [e, q[0], q[1] + 0.5], [e, p[0], p[1] + 0.5]], ASH); }
    m.wall([14.52, -36], [14.52, -14], 21.9, 27.4, "led");
  }
  // 등뼈: 회색 토막이 박힌 흰 벽
  const core = rect(-15, 5, 15.3, 13); mass(m, core, -3, H - 7, "sgSpWhite"); if (!m.lod) for (let k = 0; k < 26; k++) { const h = 9 + k * 3.2, b = 5.6 + ((k * 37) % 40) / 10; m.wall([15.38, b], [15.38, b + 3.2], h, h + 0.55, ASH); }
  // 스마티움: 기둥 위에 뜬 짙은 유리, 남동쪽 끝은 잿빛 점이 박힌 흰 벽
  const tall = rect(-23.7, 11.2, 38.7, 36.6), inner = rect(-22, 15, 34, 35); root(m, inner, "sgSpWhite", 12); mass(m, inner, 0, 13, "hallGlass", { roof: null }); mass(m, tall, 13, H, "sgSpFin", { under: PEARL, roof: "deckRoof", side: (i) => (i === 1 ? { skin: "sgSpWhite" } : i ? { skin: "sgSpGlass" } : null) }); m.solid(tall, H);
  if (near(m)) {
    for (const a of [17.5, 22.5, 27.5, 32.5]) m.box(a, 12.2, 1.1, 1.1, -4, 13, PEARL); for (const b of [12.6, 20.5, 28.5, 35.6]) m.box(37.9, b, 1.5, 1.9, -4, 13, PEARL); m.box(37.6, 11.05, 2.2, 0.35, 13, H, PEARL);
    if (!m.lod) for (let k = 0; k < 64; k++) { const c = (k * 7) % 15, r = Math.floor(((k * k * 3 + k * 5) % 97) / 97 * 9 * (1 + (k % 3))), b = 11.6 + c * 1.62, h = 14 + r * 3.1; if (h < 92) m.wall([38.78, b], [38.78, b + 1.5], h, h + 2.9, ASH); }
    // 가운데가 꺾여 나온 흰 날개판
    const k0 = [15.3, 10.6, 52], K = [25, 8.6, 52], a0 = [15.3, 10.6, 14], a1 = [18.4, 10.6, 14], t0 = [15.3, 10.6, H + 1], t1 = [17.8, 10.6, H + 1], back = ([a, , h]) => [a, 11.2, h]; m.plate([a0, a1, K, k0], "sgSpWhite"); m.plate([k0, K, t1, t0], "sgSpWhite"); m.plate([a1, back(a1), back(K), K], PEARL); m.plate([K, back(K), back(t1), t1], PEARL);
    for (const [a, b] of [[4, 12], [18, 12], [4, 25], [18, 25]]) m.box(a, b, 1, 1, H - 7, H + 3, PEARL); m.box(11, 18.6, 21, 20, H + 3, H + 4, PEARL, { under: PEARL }); helipad(m, 11, 18.6, H + 4.5, 7.5); plant(m, H - 1, [[30, 25, 13, 18, 3.4], [-12, 25, 16, 14, 3]]);
    // 광장: 비스듬히 선 은빛 고리와 소나무
    const a = 26, b = -36, h = m.foot(a, b), n = m.lod ? 14 : 28, ring = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2, s = Math.sin(t); return [a + Math.cos(t) * 4 + s * 1.2, b + Math.cos(t) * 1.6 + s * 0.6, h + 5 + s * 5.2]; }); for (let i = 0; i < n; i++) m.rod(ring[i], ring[i + 1], 0.45, STEEL, { sides: 6 });
    for (const [x, y, t] of [[30, -18, 11], [34, -22, 12], [28, -10, 10], [36, -12, 12], [24, -48, 9], [33, -44, 10]]) m.tree(x, y, t, 3); m.sign("S·PLEX CENTER", 21.2, -34, 19.1, 0, 1.7, { ink: "#33393C", glow: 1.4, most: 16 });
  }
  if (!m.lod) { for (const [x, y] of [[24, -26], [27, -4], [22, -44]]) m.pool(x, y, 11, 0.8); m.line([20.2, -50.5, 21.1], [15.1, -42.5, 5.6], "white", { width: 0.5, power: 0.9 }); m.line([25.1, 8.4, 52], [17.9, 10.4, H + 1], "white", { width: 0.5, power: 0.9 }); m.line([18.5, 10.4, 14], [25.1, 8.4, 52], "white", { width: 0.5, power: 0.9 }); }
}

// ── DMC타워: 가는 가로줄이 촘촘한 푸른 회색 유리에 떠 있는 띠를 얹고, 옥상은 살대로 덮었다 ──
export function dmctower(m) {
  put(m, -8487.2, 7815.9, -40.01, 70, 40); m.base += m.foot(-12, -19) + 0.15; const T = rect(-40.3, -16, 34.5, 23), A = rect(5, -31, 34.4, -15.8), H = 95.8, B = 9, F = 4.2;
  root(m, T, "sgDmStone"); mass(m, T, 0, B, "hallGlass", { roof: null, inside: DARK }); mass(m, T, B, 86, "sgDmGlass", { roof: null }); m.solid(T, H); m.ring(inset(T, 0.7), 86, 87.6, DARK); const lid = inset(T, -0.7); m.cap(T, 86, DARK); m.ring(lid, 87.6, H, "sgDmCrown"); m.cap(lid, 87.6, STEEL, { down: true, dim: 0.3 }); m.ring([...inset(T, 0.3)].reverse(), H - 3, H, "sgDmCrown", { blank: true }); m.cap(lid, H, "sgDmCrown", { holes: [[...inset(T, 0.3)].reverse()] });
  // 옥상: 살대 지붕과 가운데의 흰 상자
  m.cap(inset(T, 0.3), H - 2.6, "sgDmSlat"); m.box(-6, 4, 13.5, 13.5, H - 2.6, H + 3.4, PEARL, { roof: PEARL }); if (!m.lod) for (const b of [-9, 14]) m.box(-3, b, 72, 0.7, H - 2.6, H - 1.9, ASH);
  // 남서쪽 벽의 왼쪽을 세운 밝은 틀과 모서리의 어두운 세로 창살
  m.box(-38.3, -16.4, 4.4, 1.2, 0, 87.6, "sgDmStone"); m.box(-2.4, -16.35, 1.2, 0.9, B, 87.6, "sgDmStone"); if (near(m)) { m.wall([34.62, -15.4], [34.62, -9.8], 28, 62, "sgDmFin"); m.wall([29.6, -16.12], [34.5, -16.12], 28, 62, "sgDmFin"); }
  // 앞에 붙은 낮은 채: 흰 테를 두른 지붕과 기운 흰 살
  root(m, A, "sgDmStone"); mass(m, A, 0, 6, "squareShop", { roof: null }); mass(m, A, 6, 24, "sgDmLow", { roof: "deckRoof", lip: 0.8 }); hoop(m, A, 23.4, 25, 0.8, 1.6, PEARL); m.solid(A, 24); m.box(20, -23, 18, 7, 24, 26.4, ASH, { roof: ASH });
  if (near(m)) { for (let k = 0; k < 9; k++) { const a = 6.4 + k * 3.3; m.plate([[a, -31.9, 25], [a, -36.4, 19], [a + 1.2, -36.4, 19], [a + 1.2, -31.9, 25]], PEARL, { both: true }); } m.rod([5.6, -36.4, 19], [34.6, -36.4, 19], 0.35, PEARL, { sides: 4 }); for (const a of [6, 20, 34]) m.rod([a, -36.4, 19], [a, -31.2, 17], 0.22, PEARL, { sides: 4 }); awning(m, [-34, -16], [3, -16], 4, 6.2, { from: 0.1, to: 0.94, skin: STEEL, under: PEARL, posts: 6, light: m.lod ? null : 0.8 }); m.sign("DMC타워", -15, -20.1, 6.9, -90, 1.5, { ink: "#F4F5F3", glow: 2.4, most: 14 }); }
  if (!m.lod) for (const a of [-30, -14, 12, 28]) m.pool(a, a > 0 ? -36 : -21, 10, 0.7);
}

// ── 한샘 상암사옥(예전 팬택): 비스듬히 잘린 짙은 파란 유리막이 은빛 건물 앞에 걸리고, 동쪽 모서리에 하얀 돛대가 선다 ──
export function hanssem(m) {
  put(m, -8423.9, 7753.4, -40.44, 60, 36); m.base += m.foot(12, -18) + 0.2; const T = [[-21.5, -12.8], [37.9, -11.8], [36, 23.5], [-21.5, 24]], H = 98.6, B = 14, F = 4.2;
  const hall = [[-21.5, -11.6], [33.6, -10.6], [32.4, 21.4], [-21.5, 22]]; root(m, hall, "sgHsPanel"); mass(m, hall, 0, B, "sgHsHall", { roof: null }); mass(m, T, B, B + F * 20, "sgHsBand", { roof: "roofGreen", lip: 1.6, under: PEARL, side: (i) => (i === 3 ? { skin: "sgHsBlue" } : null) }); m.solid(T, H);
  // 앞에 걸린 짙은 파란 유리막: 조금 배가 부르고 오른쪽이 비스듬하다
  const low = 22, top = H + 1.2, bow = (a) => -13.7 - 2.3 * (1 - ((a - 1) / 23) ** 2), line = [-21.9, -12.8, -3.7, 5.4, 14.5].map((a) => [a, bow(a)]), right = [23.5, bow(23.5)], foot = line[4], all = [...line, right];
  m.bend(line, low, top, "sgHsBlue", { n: 24 }); m.plate([[...foot, low], [...right, top], [...foot, top]], "sgHsBlue", { n: 6 }); m.wall([-21.9, -8], line[0], low, top, "sgHsBlue"); m.plate([[...right, top], [...foot, low], [foot[0], -11.8, low], [right[0], -11.8, top]], PEARL); m.cap([...all, [23.5, -11.6], [-21.9, -11.6]], top, "roof"); m.cap([...line, [14.5, -11.6], [-21.9, -11.6]], low, DARK, { down: true, dim: 0.3 });
  const edge = (p, q, r = 0.42) => m.rod(p, q, r, WHITE, { sides: 4 }); edge([foot[0], foot[1] - 0.2, low - 0.3], [right[0], right[1] - 0.2, top], 0.5); for (let i = 0; i < 4; i++) edge([line[i][0], line[i][1] - 0.1, low - 0.2], [line[i + 1][0], line[i + 1][1] - 0.1, low - 0.2]);
  // 북동쪽: 층마다 밖으로 벌어진 처마
  const [e, w] = [T[2], T[3]]; for (let k = 0; k < 20; k++) { const h = B + k * F + 0.6, t = h + F - 0.75; m.plate([[e[0], e[1] + 0.1, h], [w[0], w[1] + 0.1, h], [w[0], w[1] + 1.5, t], [e[0] + 0.6, e[1] + 1.5, t]], "sgHsEave", { blank: m.lod > 1 }); if (near(m)) m.plate([[e[0] + 0.6, e[1] + 1.5, t], [w[0], w[1] + 1.5, t], [w[0], w[1], t + 0.1], [e[0], e[1], t + 0.1]], PEARL); }
  // 낮은 채: 옆이 비스듬히 잘린 흰 상자와 그 뒤의 어두운 유리
  const L = rect(-31.3, -36.3, -10, 13), glass = rect(-30.6, -20, -10.6, 12.6); root(m, L, "sgHsPanel"); mass(m, rect(-30.8, -35.8, -10.7, 12.6), 0, 20, "sgHsDark", { roof: "deckRoof" }); m.solid(L, 21); m.wall([-31.3, -36.3], [-10, -36.3], 0, 21, "sgHsPanel"); m.wall([-31.3, 13], [-31.3, -36.3], 0, 21, "sgHsPanel"); m.plate([[-10, -36.3, 0], [-10, -23.5, 0], [-10, -19.5, 21], [-10, -36.3, 21]], "sgHsPanel"); m.cap([[-31.3, -36.3], [-10, -36.3], [-10, -19.5], [-31.3, -19.5]], 21, PEARL); m.plate([[-10, -23.5, 0], [-11, -23.5, 0], [-11, -19.5, 21], [-10, -19.5, 21]], PEARL); m.box(-24, 4, 15, 18, 20, 24, "sgHsDark", { roof: PEARL }); if (near(m)) { m.box(-25, -8, 14, 9, 24.4, 25.6, PEARL, { under: PEARL }); m.cap(inset(glass, 3), 20.2, "lawn"); }
  if (!near(m)) return;
  // 흰 차양, 기둥, 왼쪽 위의 세 줄 지느러미, 오른쪽 위의 바람살
  m.prism([[-7, -20], [38.6, -18.6], [38.4, -10], [-7, -11]], 12.6, 13.9, PEARL, PEARL, { under: WHITE }); awning(m, [4, -11.2], [28, -10.8], 4.2, 4.6, { skin: STEEL, under: WHITE, thick: 0.35, light: m.lod ? null : 1 }); m.wall([18, -11.4], [33.4, -11], 0, 4.4, "door"); for (const [a, b] of [[36.4, -9.8], [35.9, -1.5], [35.4, 7], [35, 15.4]]) m.box(a, b, 1.3, 1.3, -4, B, PEARL); for (const a of [-3, 12, 27]) m.column(a, -12.6, 0.5, 0, 12.6, PEARL);
  for (const h of [81.6, 85.4, 89.2]) { m.box(-15.4, -15.8, 14.6, 1.9, h, h + 0.8, PEARL, { turn: -7 }); m.box(-22.8, -7, 1.9, 12, h - 4, h - 3.2, PEARL); } m.wall([27.4, -12.1], [37.8, -11.92], 82.6, 90.6, "sgHsVent"); m.wall([38.03, -11.6], [37.3, 4], 82.6, 90.6, "sgHsVent");
  // 동쪽 모서리의 하얀 돛대와 다리
  const x = 38.4, y = 24.6; m.rod([x + 0.4, y, -3], [x - 1, y, H + 3], 0.85, WHITE, { thin: 0.5, sides: 5 }); m.rod([x - 1, y, H + 3], [x - 1.2, y, H + 19], 0.32, WHITE, { thin: 0.06, sides: 5 }); for (const b of [21, 12.5]) { m.rod([x + 0.6, b, -3], [36.4, b - 2.4, B], 0.5, WHITE, { thin: 0.35, sides: 5 }); m.rod([x + 0.6, b, -3], [36.2, b + 2.6, B], 0.5, WHITE, { thin: 0.35, sides: 5 }); }
  // 간판: 빛깔 있는 막대들과 HANSSEM
  if (!m.lod) [["#A8493F", 0], ["#C9A13B", 1], ["#3F5E8C", 2], ["#A8493F", 3], ["#A8493F", 4], ["#A8493F", 5], ["#3F5E8C", 6], ["#C9A13B", 7], ["#A8493F", 8]].forEach(([c, k]) => { const a = -18.6 + k * 1.32, flat = k === 1; m.box(a + 0.4, bow(a) - 0.25, flat ? 1.3 : 0.62, 0.2, flat ? 94.6 : 93.6, flat ? 95.3 : 96.4, paint(c, 0.25)); }); m.sign("HANSSEM", 2.6, bow(2.6), 93.4, -90, 3.6, { out: 0.3, ink: "#F4F5F3", glow: 2.8, most: 18 });
  helipad(m, 10, 6, H - 0.4, 8); plant(m, H - 2, [[27, 6, 10, 18, 4], [-13, 8, 9, 16, 3.4]]); if (!m.lod) { m.sign("STARBUCKS", 26, -11.6, 5.4, -90, 0.8, { out: 0.35, ink: "#F4F5F3", glow: 2.2, most: 8 }); for (const a of [-2, 12, 27]) m.pool(a, -18, 11, 0.9); }
}

// ── KGIT 센터: 가로살로 덮은 남서쪽 막 위에 흙빛 머리띠, 조각보처럼 빛깔이 섞인 유리벽, 옆으로 뻗은 낮은 채 ──
export function kgit(m) {
  put(m, -9271.9, 8189.3, -36.98, 60, 60); m.base += m.foot(-18, -46) + 0.2; const H = 99, B = 8.5, F = 3.9, R = [[-39.5, -42], [0.4, -42], [-0.8, -35], [-3.2, -9], [-3.2, 28.2], [-39.5, 28.2]], TOP = B + F * 22;
  root(m, R, "sgKgPanel"); mass(m, R, 0, B, "sgKgPanel", { roof: null, holes: { 1: [[0.8, 6.4, 0, 5, 2, "hallGlass"]], 2: [[3, 23, 0, 6, 2.4, "hallGlass"]] } }); mass(m, R, B, TOP, "sgKgTile", { roof: "roofGreen", lip: 1, side: (i) => (i === 3 ? { skin: "louver" } : null) }); m.solid(R, H);
  // 앞의 가로살 막과 흙빛 머리띠
  const s = rect(-41.4, -44.4, 3.6, -42.9); m.ring(s, B - 1.5, H - 9.5, "sgKgSlat"); m.cap(s, B - 1.5, PEARL, { down: true }); m.ring(s, H - 9.5, H, "sgKgTerra"); m.cap(s, H, "sgKgTerra"); m.plate([[0.42, -42, TOP], [-0.78, -35, TOP], [-3.2, -9, TOP], [0.42, -42, H - 0.8]], "sgKgTile", { both: true, blank: true });
  if (near(m)) {
    m.sign("KGIT", -33, -44.4, H - 6.9, -90, 5, { out: 0.18, ink: "#F1EDE4", glow: 2.8, most: 12 }); for (const [a, h, w, t] of [[-33, H - 8, 12.4, 0.3], [-33, H - 2, 12.4, 0.3]]) m.box(a, -44.55, w, 0.2, h, h + t, PEARL);
    // 유리벽에 드문드문 섞인 흰 판과 잿빛 판
    if (!m.lod) for (const [p, q, n, seed] of [[R[1], R[2], 4, 3], [R[2], R[3], 17, 7]]) { const o = out(p, q, 0.07); for (let k = 0; k < n * 5; k++) { const c = (k * seed + (k >> 2)) % n, r = (k * 5 + c * 3) % 22, a = mix(p, q, c / n), b = mix(p, q, (c + 1) / n); m.wall(shift(a, o), shift(b, o), B + r * F + 0.25, B + r * F + F - 0.1, (k * seed) % 5 < 2 ? PEARL : (k * seed) % 5 < 4 ? ASH : STEEL); } }
  }
  // 뒤쪽의 하얀 돛과 그 곁의 유리
  m.box(-1.2, 4, 2.6, 4.6, -3, 103, "sgKgTile"); m.plate([[0.3, 6.6, 0], [0.3, 7.6, 0], [0.3, 7.6, 113], [0.3, 6.9, 113]], PEARL, { both: true }); m.box(-0.7, 7.1, 2, 0.8, 0, 111, PEARL);
  // 낮은 채: 위의 세 층이 짙은 유리 상자로 내민다
  const W = [[-3.2, 1.6], [28, 1.6], [28, -12.4], [44.2, -12.6], [62.5, 28.2], [-3.2, 28.2]], over = [[-3.2, 0.2], [26.8, 0.2], [26.8, -13.8], [45, -13.9], [63.6, 28.6], [-3.2, 28.6]]; root(m, W, "sgKgPanel"); mass(m, W, 0, 6, "domeHall", { roof: null }); mass(m, W, 6, 38, "sgKgWing", { roof: null }); mass(m, over, 38, 50, "sgKgBox", { roof: "deckRoof", under: PEARL }); m.solid(W, 50); m.box(20, 15, 26, 13, 49, 54, "sgKgBox", { roof: "roofGreen" });
  if (near(m)) { plant(m, 49, [[46, 12, 13, 10, 3], [40, 23, 18, 5, 2.4, "roof"]]); awning(m, W[2], W[3], 5, 5.6, { skin: PEARL, under: WHITE, posts: 3, light: m.lod ? null : 0.9 }); helipad(m, -20, -6, H + 0.6, 8); plant(m, TOP - 1, [[-20, 18, 26, 10, 4.5], [-20, -30, 24, 9, 4]]); m.box(-20, -6, 20, 20, TOP - 1, H + 0.2, "louver"); }
  if (!m.lod) for (const [a, b] of [[8, -30], [14, -12], [36, -20], [-20, -50]]) m.pool(a, b, 11, 0.8);
}

// ── 홍익대학교 홍문관: 건물 한가운데를 뚫어 정문으로 쓴다. 푸른 유리가 문 위를 길게 건너가고, 오른쪽 다리는 화강석이다 ──
export function hongmun(m) {
  put(m, -6094.7, 5127.1, 235.09, 110, 40); m.base += m.foot(30, -36) + 0.1; const A = [-47.8, -10.9], B = [-24.1, -17.3], C = [0.9, -22.1], D = [55.8, -28.2], back = -3.8, at = (s) => mix(C, D, s / 55.2), p1 = at(9), p2 = at(43), E = at(47), O = 19.5, G = 27.5, T = 47.5, H = 49.6;
  // 왼쪽의 아래채: 붉은 띠를 두른 돌벽, 뒤로는 낮은 안뜰 지붕과 높은 연구동
  const low = [A, B, C, p1, [10.4, back], [10.8, 0], [-13, 0], [-13.3, 28.4], [-35.4, 30.4]]; root(m, low, "sgHmStone", 12); mass(m, low, 0, 24, "sgHmStone", { roof: "roof", lip: 1, side: (i) => (i < 2 || i > 6 ? { skin: "sgHmBrick" } : null) }); m.solid(low, 24);
  const top = rect(-13, -2, 11.5, 36); root(m, top, "sgHmStone", 12); mass(m, top, 0, 60, "sgHmTower", { roof: null, side: (i) => (i === 1 ? { skin: "sgHmRib" } : null) }); m.solid(top, 64); mass(m, rect(-11, 1, 9.5, 34), 60, 63.6, "sgHmTower", { roof: null }); hoop(m, top, 63.6, 64.8, 1.4, 5, PEARL); m.cap(inset(top, 4), 64, "sgHmTent");
  // 문 위를 건너는 몸채
  const span = [A, B, C, D, [54.1, back], [-2, back], [-43, 7.2]], face = (a, b) => { m.wall(a, b, 24, G, "sgHmStone"); m.wall(a, b, G, T, "sgHmGlass"); m.wall(a, b, T, H, "sgHmStone"); }; span.forEach((a, i) => { if (i !== 2) face(a, span[(i + 1) % 7]); }); m.solid(span.slice(0, 3).concat([[-2, back], [-43, 7.2]]), H); m.cap(span, H - 1, "deckRoof"); if (near(m)) { m.ring([...span].reverse(), H - 1, H, "sgHmStone"); m.box(-22, -5, 26, 7, H - 1, H + 2.6, "sgHmStone", { roof: "sgDeck", turn: -13 }); m.box(26, -14, 34, 5, H - 1, H + 1.6, "louver", { roof: "sgDeck", turn: -6 }); }
  m.wall(C, p1, 24, T, "sgHmStone"); m.wall(p1, p2, O, 23.5, "sgHmStone"); m.wall(p1, p2, 23.5, G, "sgHmGlass"); m.wall(p1, D, G, T, "sgHmStone"); m.wall(C, D, T, H, "sgHmStone");
  // 뚫린 문: 귀가 비스듬한 천장과 양쪽 벽
  const q1 = [p1[0] + 0.3, back], q2 = [p2[0] + 0.3, back], k = 3.6, c1 = at(9 + k), c2 = at(43 - k), d1 = [q1[0] + k, back], d2 = [q2[0] - k, back]; m.cap([c1, c2, d2, d1], O, "sgHmSoffit", { down: true, dim: 0.15 }); m.wall(q2, q1, O, 24, "sgHmStone"); m.plate([[...p1, O - k], [...q1, O - k], [...d1, O], [...c1, O]].reverse(), "sgHmSoffit"); m.plate([[...p2, O - k], [...c2, O], [...d2, O], [...q2, O - k]].reverse(), "sgHmSoffit");
  for (const [p, c] of [[p1, c1], [c2, p2]]) m.plate(p === p1 ? [[...p, O - k], [...c, O], [...p, O]] : [[...c, O - k], [...c, O], [...p, O]], "sgHmStone"); for (const [p, c] of [[d1, q1], [q2, d2]]) m.plate(p === d1 ? [[...c, O - k], [...c, O], [...p, O]] : [[...p, O - k], [...c, O], [...p, O]], "sgHmStone"); m.wall(p1, q1, -10, O, "sgHmStone"); if (near(m)) m.wall([p1[0] + 0.14, p1[1] + 6], [q1[0] - 0.02, q1[1] - 3], 0, 14, "sgHmHall");
  // 오른쪽 다리: 바깥 모서리가 비스듬히 벌어지고, 유리보다 높이 솟는다
  const leg = [p2, [57, -28.3], [57, back], q2]; root(m, leg, "sgHmStone", 12); mass(m, leg, 0, 57, "sgHmStone", { roof: "roof", lip: 0.6 }); m.solid([p2, [61, -28.6], [61, -6], q2], 57); const f = [57, -28.35], g = [62, -28.9]; m.plate([[...f, -6], [...g, -6], [...f, 57]], "sgHmStone"); m.plate([[...g, -6], [61.4, -6, -6], [57, -5.4, 57], [...f, 57]], "sgHmStone"); m.plate([[61.4, -6, -6], [57, -5.4, -6], [57, -5.4, 57]], "sgHmStone");
  // 앞으로 내민 유리벽
  const o = [A, B, C, E].map((p, i, l) => shift(p, i < 3 ? out(p, l[i + 1], 1.1) : out(l[2], p, 1.1))), lid = [...o, E, C, B, A]; for (let i = 0; i < 3; i++) m.wall(o[i], o[i + 1], G, T, "sgHmGlass"); m.wall(o[3], E, G, T, "sgHmStone"); m.wall(A, o[0], G, T, "sgHmStone"); m.cap(lid, T, PEARL); m.cap(lid, G, "sgHmSoffit", { down: true, dim: 0.2 });
  if (!near(m)) return;
  const v = at(4.4), t = -96.3; ["弘", "益", "大", "學", "校"].forEach((s, i) => m.sign(s, v[0], v[1], 18.2 - i * 2.7, t, 2, { out: 0.14, ink: "#3A3633", glow: 1.2, most: 3 })); const slot = at(50.4); m.box(slot[0], slot[1] - 0.02, 0.35, 0.3, 0, 56.8, DARK, { turn: -6.3 });
  // 붉은 쇠 차양이 달린 현관과 문 안의 붉은 난간, 돌 간판
  const w0 = mix(B, C, 0.42), w1 = mix(B, C, 0.94); m.wall(shift(w0, out(B, C, 0.12)), shift(w1, out(B, C, 0.12)), 0, 5.2, "hallGlass"); awning(m, w0, w1, 6, 5.6, { skin: RUST, under: PEARL, thick: 0.35, posts: 3, light: m.lod ? null : 0.9 }); for (const s of [0.1, 0.5, 0.9]) { const e = mix(w0, w1, s), d = shift(e, out(B, C, 5.8)); m.rod([...e, 9.4], [...d, 6], 0.13, RUST, { sides: 5 }); }
  if (!m.lod) for (const x of [14.5, 23.5]) { const n = 7, l = Array.from({ length: n + 1 }, (_, i) => { const b = -24 + i * 4.4; return [x + i * 0.4, b, m.foot(x + i * 0.4, b)]; }); for (let i = 0; i < n; i++) { for (const u of [0.55, 1]) m.rod([l[i][0], l[i][1], l[i][2] + u], [l[i + 1][0], l[i + 1][1], l[i + 1][2] + u], 0.06, RUST, { sides: 4 }); m.rod([...l[i].slice(0, 2), l[i][2] - 0.3], [...l[i].slice(0, 2), l[i][2] + 1], 0.06, RUST, { sides: 4 }); } }
  const y = -40, h = m.foot(6, y); m.box(6, y, 5.6, 1.1, h - 1, h + 1.7, paint("#2E2F31", MADE.stone)); m.sign("홍익대학교", 6, y - 0.55, h + 0.6, -90, 0.8, { ink: "#D9D4C8", glow: 1.4, most: 5 }); m.box(3, -27.6, 2.6, 2.6, m.foot(3, -27.6) - 1, m.foot(3, -27.6) + 2.7, "clear", { roof: STEEL });
  for (const [a, b, u] of [[12, -41, 9], [17, -43, 10], [36, -42, 11], [42, -40, 10], [48, -41, 11], [54, -39, 10], [-6, -36, 8]]) m.tree(a, b, u, 3); if (!m.lod) { for (const s of [16, 27, 38]) { const [a] = at(s); m.pool(a, -16, 10, 0.9); } m.wash(at(46), at(54), 1, 30, "warm", { power: 0.2 }); }
}

// ── 메세나폴리스: 청록 유리 탑 셋이 둥근 마당을 에워싸고, 휘어진 돌띠 상가 사이로 골짜기 같은 길이 난다 ──
// 자리 [a, b]는 (-7085, 4965)에서 잰 동쪽과 북쪽이다. 탑 셋은 모양이 같고 103동만 낮다.
const HEX = [[7.2, -19], [15.3, -52], [28.3, -55], [53, -32], [47, -13.4], [22.2, -5.7]], HOMES = [[0, 0, 128], [-74.7, 21.7, 128], [-12.4, 81, 94]];
export function mecetower(m) {
  put(m, -7085, 4965, 0); m.base += m.foot(0, 9.6);
  for (const [x, y, H] of HOMES) {
    const V = HEX.map(([a, b]) => [a + x, b + y]); root(m, V, "sgMeStone", 14); mass(m, V, 0, 13, "sgMeStone", { roof: null }); m.ring(V, 13, H, "sgMeGlass", (i) => (i % 2 ? {} : null)); m.cap(V, H, "sgMeDeck"); m.solid(V, H);
    // 긴 벽 셋은 모서리 밖과 지붕 위로 뻗은 유리막이다. 꼭대기 선이 비스듬해 끝이 뾰족하다
    for (const [i, t0, t1] of [[0, 11, 3], [2, 3, 12], [4, 5, 9]]) {
      const p = V[i], q = V[i + 1], l = long(p, q), o = out(p, q, 1.3), at = (s, h) => [...shift(mix(p, q, s / l), o), h], shape = [[-2.6, 13], [l + 2.6, 13], [l + 2.6, H + t1], [l * (t1 > t0 ? 0.35 : 0.65), H + Math.min(t0, t1) + 1.5], [-2.6, H + t0]].map(([s, h]) => at(s, h));
      m.plate(shape, "sgMeGlass"); m.plate([...shape].reverse(), "sgMeGlass", { blank: true, dim: 0.15 });
      if (near(m)) { const e = m.lod ? 0.4 : 0.3; for (const [j, k] of [[1, 2], [2, 3], [3, 4], [4, 0]]) m.rod(shape[j], shape[k], e, WHITE, { sides: 4 }); for (const s of [0.24, 0.3, 0.7, 0.76]) { const a = shift(mix(p, q, s), out(p, q, 1.5)); m.rod([...a, 13], [...a, H], 0.22, WHITE, { sides: 4 }); } if (!m.lod) for (let s = 1.4; s < l; s += 3.2) { const a = shift(mix(p, q, s / l), out(p, q, 1.7)); m.rod([...a, H - 9], [...a, H + Math.min(t0, t1) + 0.8], 0.16, WHITE, { sides: 3 }); } }
    }
    if (!near(m)) continue;
    for (const p of V) m.rod([...p, 13], [...p, H + 0.6], 0.35, WHITE, { sides: 4 }); hoop(m, V, H, H + 1.2, 0.2, 1, "sgMeStone"); const pad = inset(V, 4.6), [c, d] = [x + 28.6, y - 30]; m.prism(pad, H, H + 2.4, PEARL, WHITE);
    if (!m.lod) { const mark = paint("#8D9296", MADE.stone), bar = (a0, b0, a1, b1) => m.cap(rect(c + a0, d + b0, c + a1, d + b1), H + 2.48, mark); m.cap(circle(c, d, 5, 24), H + 2.46, mark, { holes: [circle(c, d, 4.4, 24).reverse()] }); bar(-2, -2.6, -1.2, 2.6); bar(1.2, -2.6, 2, 2.6); bar(-1.2, -0.4, 1.2, 0.4); m.spot([V[4][0], V[4][1], H + 6], "red", { size: 2, blink: 2.4 }); }
  }
}
// 점들을 부드럽게 잇는 고리
const flow = (pts, k) => pts.flatMap((p, i) => { const n = pts.length, [o, q, r] = [pts[(i + n - 1) % n], pts[(i + 1) % n], pts[(i + 2) % n]]; return Array.from({ length: k }, (_, j) => { const t = j / k; return [0, 1].map((c) => 0.5 * (2 * p[c] + (q[c] - o[c]) * t + (2 * o[c] - 5 * p[c] + 4 * q[c] - r[c]) * t * t + (3 * p[c] - o[c] - 3 * q[c] + r[c]) * t * t * t)); }); });
// 상가 한 채: 안으로 물러선 가게 유리와 밖으로 나온 두 줄의 돌띠
function terraces(m, ring, roof) {
  const inn = inset(ring, 2.4), rev = [...inn].reverse(), back = [...ring].reverse(); m.bend(inn, -9, 0, "sgMeStone", { closed: true }); m.bend(inn, 0, 4.5, "sgMeShop", { closed: true }); m.bend(inn, 5.2, 9.7, "sgMeShop", { closed: true }); m.cap(ring, 12.2, roof);
  for (const [l, h, f] of [[4.5, 6.7, 5.2], [9.7, 13.3, 12.2]]) { m.bend(ring, l, h, "sgMeStone", { closed: true }); m.cap(ring, l, "sgMeSoffit", { down: true, dim: 0.1, holes: near(m) ? [rev] : [] }); if (near(m)) { m.bend(back, f, h, "sgMeStone", { closed: true }); if (f < 9) m.cap(ring, f, "sgMePave", { holes: [rev] }); } }
  m.solid(inn.filter((_, i) => i % 2 === 0), 12.2); m.deck(ring.filter((_, i) => i % 2 === 0), 12.2);
}
export function mecemall(m) {
  put(m, -7085, 4965, 0); m.base += m.foot(0, 9.6); const k = m.lod ? 1 : 2;
  const west = [[-12.5, -4], [-17.3, 5], [-17.6, 13], [-15.8, 21], [-18.2, 32.1], [-23.5, 46], [-29, 49.4], [-45.1, 48.7], [-73, 43], [-74, 27], [-71, 8], [-66, -14], [-62.5, -29], [-55, -43.5], [-47.5, -41], [-39.7, -35.6], [-33.5, -37.5], [-30.5, -45], [-27, -50.5], [-20, -51.3], [-15.6, -48], [-14.6, -42], [-17.4, -36], [-20.4, -29], [-20.4, -21], [-17.4, -12.5]], east = [[6, -7.5], [1.6, -16], [-3.4, -25], [-5.8, -33], [-5, -40.5], [0, -46.5], [8, -51], [15.5, -58], [23, -62], [32, -61.5], [41, -56.5], [54, -44], [64, -31], [67, -19], [61, -9.5], [50, -7.5], [40, -9], [32, -6.5], [25, 3.5], [17.6, 3]], north = [[33.5, -4.2], [41, -6.6], [51, -5.2], [62.7, -1], [68.8, 4], [65.5, 15.2], [61.2, 24.5], [53, 33.6], [45.9, 31.1], [37.7, 26.1], [30, 19.6], [21.6, 9], [27, 5.4]];
  terraces(m, flow(west, k), "sgMePave"); terraces(m, flow(east, k), "sgMePave"); terraces(m, flow(north, k), "lawn");
  // 옥상 정원과 놀이터의 무늬, 끝에 솟은 둥근 풀지붕 집
  const oval = flow([[-31.6, -36], [-29.8, -46.5], [-25, -50.6], [-19, -50.4], [-15.4, -45], [-17.6, -36.8], [-24, -31.4], [-30, -31.2]], k); m.bend(oval, 13.3, 14.6, "sgMeShop", { closed: true, blank: true }); const wide = inset(oval, -0.5); m.bend(wide, 14.6, 17.6, "sgMeStone", { closed: true }); m.cap(wide, 14.6, "sgMeSoffit", { down: true }); m.cap(wide, 17, "lawn"); if (near(m)) m.bend([...wide].reverse(), 17, 17.6, "sgMeStone", { closed: true });
  if (!near(m)) return;
  const CLAY = paint("#93786A", MADE.stone), MOSS = paint("#768A78", MADE.stone), yard = (pts, h, skin) => m.cap(flow(pts, k), h, skin); yard([[4, -11], [0.6, -18], [-2.6, -27], [-3.8, -34], [-2.6, -40], [3, -45], [9.5, -44], [9, -33], [5.4, -22]], 12.26, CLAY); yard([[1.4, -22], [-1.4, -30], [0, -39], [4.6, -41], [4, -31]], 12.32, MOSS); yard([[-19, -11], [-22.4, -22], [-23, -30], [-29, -27], [-25.4, -15]], 12.26, CLAY); yard([[-22.4, -14], [-25, -21], [-25.6, -26], [-22.8, -21]], 12.32, MOSS); yard([[-24, 22], [-26, 40], [-34, 46], [-60, 42], [-68, 30], [-62, 19], [-44, 26]], 12.26, "lawn"); if (!m.lod) for (const [a, b] of [[4, -36], [-26, -18], [1, -27]]) { m.lathe(a, b, [[0.7, 12.3], [0.7, 13.6], [0, 14.5]], paint("#8C8272", MADE.wood), { n: 8 }); }
  // 둥근 마당: 바닥의 검고 흰 동그라미, 두 줄의 청록 난간, 흰 쇠고리 지붕
  const cx = 0, cy = 9.6, N = m.lod ? 20 : 32, R = 17.4, dark = paint("#4B4D4F", MADE.stone), pale = paint("#C9C4B8", MADE.stone); m.lathe(cx, cy, [[R, -4], [R, 0.45], [13.4, 0.45, "sgMePave"], [11.6, 0.45, pale], [8.4, 0.45, dark], [6.6, 0.45, pale], [3.4, 0.45, dark], [2.6, 0.45, pale], [0, 0.45, dark]], "sgMeStone", { n: N }); m.deck(circle(cx, cy, R, 20), 0.45);
  for (const h of [4.5, 9.7]) { const s = h > 9 ? 0.9 : 1; m.lathe(cx, cy, [[13.6, h], [R + 0.2, h]].reverse(), "sgMeSoffit", { n: N }); m.lathe(cx, cy, [[R + 0.2, h], [13.6, h]].reverse(), "sgMeSoffit", { n: N, dim: 0.1 }); m.lathe(cx, cy, [[R + 0.2, h + 0.7], [13.6, h + 0.7]], "sgMePave", { n: N }); m.lathe(cx, cy, [[13.6, h + 1.9 * s], [13.6, h - 0.2]], "sgMeTeal", { n: N }); m.lathe(cx, cy, [[13.66, h + 0.7], [13.66, h + 1.9 * s]], "sgMeTeal", { n: N }); }
  for (let i = 0; i < 10; i++) { const t = ((i * 36 + 18) * Math.PI) / 180; m.column(cx + Math.cos(t) * 15.4, cy + Math.sin(t) * 15.4, 0.42, 0.4, 17.4, PEARL, { n: m.lod ? 5 : 9 }); }
  m.lathe(cx, cy, [[15.4, 18.9], [15.4, 17.4], [R + 0.4, 17.4], [R + 0.4, 18.9], [15.4, 18.9]], WHITE, { n: N }); const roof = (s, r) => Math.sqrt(Math.max(0, r * r - s * s)); for (const s of [-10.5, -3.5, 3.5, 10.5]) { const e = roof(s, 15.6); m.rod([cx + s, cy - e, 18.4], [cx + s, cy + e, 18.4], 0.16, WHITE, { sides: 4 }); m.rod([cx - e, cy + s, 18.4], [cx + e, cy + s, 18.4], 0.16, WHITE, { sides: 4 }); }
  if (!m.lod) for (const [x0, sw] of [[-7, 4], [0, -4.4], [7, 4]]) { const n = 8, e = roof(x0, 15.4), line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [cx + x0 + Math.sin(t * Math.PI * 2) * sw, cy - e + 2 * e * t, 18.7]; }); for (let i = 0; i < n; i++) m.rod(line[i], line[i + 1], 0.13, WHITE, { sides: 4 }); }
  // 골짜기 바닥: 땅을 따라 깐 돌길과 검은 물, 위를 건너는 유리 다리
  const way = [[-54, -19, 0], [-47, -14, -1], [-40, -13.5, -5.6], [-33, -17.5, -6.4], [-26, -20, -3.6], [-19, -19, 1.2], [-12, -15.4, 5], [-6.5, -11, 7]].map(([b, l, r]) => Array.from({ length: 6 }, (_, j) => { const a = l - 0.6 + ((r - l + 1.2) * j) / 5; return [a, b, m.foot(a, b) + 0.16]; })); m.lod || sheet(m, way, "sgMePave"); const pool = [[-10, -13], [-11.4, -18], [-12.6, -25], [-12.4, -33], [-9.6, -27], [-8, -19]].reverse(), wet = Math.max(...pool.map(([a, b]) => m.foot(a, b))) + 0.35; if (area(pool) < 0) pool.reverse(); m.prism(pool, wet - 3, wet, dark, paint("#23292B", MADE.stone));
  for (const [b, l, r, h] of [[-15, -18, 3, 4.6], [-38.5, -16, -3.6, 4.6], [-23, -21, -1, 9.8]]) { m.prism(rect(l, b - 1.6, r, b + 1.6), h, h + 0.6, "sgMeTeal", "sgMePave", { under: "sgMeSoffit" }); for (const s of [-1.6, 1.6]) m.box((l + r) / 2, b + s, r - l, 0.12, h, h + 1.8, "sgMeTeal"); }
  // 골짜기 위에 매단 빛깔 우산
  if (!m.lod) { const hue = ["#C2B06C", "#AE7388", "#8A9F70", "#B7845E", "#7898A1"].map((c) => paint(c, 0.12)); let u = 0; const hang = (a, b) => { const h = 13.6 + ((u * 7) % 5) * 0.22, s = hue[(u * 3 + (u >> 2)) % 5]; u += 1; m.lathe(a, b, [[0.86, h], [0, h + 0.5]], s, { n: 7 }); m.lathe(a, b, [[0, h + 0.46], [0.86, h - 0.02]], s, { n: 7 }); }; for (let r = 0; r < 14; r++) { const b = -8 - r * 2.5, l = -11.5 - Math.min(r, 8) * 0.95 + (r > 10 ? 2 : 0), e = 5 - r * 0.95; for (let i = 0; i < 5; i++) hang(l + ((i + (r % 2 ? 0.75 : 0.25)) * (e - l)) / 5, b); } for (const [a, b] of [[-6, 2], [0, 0], [6, 2], [-9, 9], [-3, 6], [3, 7], [9, 9], [-6, 15], [0, 13], [6, 15], [-2, 20], [3, 21]]) hang(cx + a, b); }
  // 양화로 쪽: 이름을 새긴 돌벽, 유리 승강기 탑, 구리 갈비뼈를 세운 작은 야외무대
  const wall = flow([[32, -61.7], [41, -56.8], [54, -44.3], [64, -31.2]], 1).slice(0, 4).map((p, i, l) => shift(p, out(l[Math.min(i, 2)], l[Math.min(i, 2) + 1], 0.25))); m.bend(wall, 4.4, 13.4, "sgMeStone"); const face = -45.5, [sx, sy] = shift(mix(wall[1], wall[2], 0.5), [0.1, -0.1]); m.sign("MECENATPOLIS", sx, sy, 7.4, face, 1.9, { ink: "#3A332C", glow: 1.6, most: 17 }); m.sign("메세나폴리스", sx, sy, 5.9, face, 1, { ink: "#3A332C", glow: 1.4, most: 9 }); for (const s of [-0.9, 0, 0.9]) m.box(sx + s * 0.71, sy + s * 0.7, 0.35, 0.3, 9.9, 11.6, "sgMeMark", { turn: 45 }); m.box(36.5, -62.6, 5.4, 5.4, -8, 14.6, "sgMeLift", { roof: "sgMeLift", turn: 40 });
  const ax = 27, ay = -78, g = m.foot(ax, ay) + 0.3, copper = paint("#81614D", MADE.metal); m.lathe(ax, ay, [[9.8, g - 5], [9.8, g + 1], [9.2, g + 1], [9.2, g + 0.5], [6.6, g + 0.5], [6.6, g], [0, g]], pale, { n: N }); m.cap(circle(ax, ay, 9.2, 20), g, "sgMePave"); m.deck(circle(ax, ay, 9.2, 16), g);
  for (const [f, t, h] of [[150, 215, 5.4], [-40, 8, 4.4]]) { const arc = Array.from({ length: 9 }, (_, i) => { const e = ((f + ((t - f) * i) / 8) * Math.PI) / 180, c = Math.cos(e), s = Math.sin(e), k = g + h * (0.86 + 0.14 * Math.sin((i / 8) * Math.PI)); return [[c * 9.5, s * 9.5, g], [c * 9.8, s * 9.8, k * 0.5 + g * 0.5], [c * 9.1, s * 9.1, k]].map(([x, y, z]) => [ax + x, ay + y, z]); }); sheet(m, [0, 1, 2].map((j) => arc.map((p) => p[j])), copper, { both: true, dim: 0.1 }); }
  for (const [a, b, t, h] of [[-26, -40, 4, 17], [-20, -44, 3.6, 17], [-40, 38, 6, 12.2], [-54, 36, 7, 12.2], [48, 18, 6, 12.2], [58, 8, 6, 12.2]]) m.tree(a, b, t, 0, h); for (const [a, b] of [[46, -68], [54, -62], [62, -54]]) m.tree(a, b, 8, 0);
  if (!m.lod) { for (const [a, b] of [[-7, -12], [-11, -24], [-11, -36], [-8, -48], [20, -68], [44, -62]]) m.pool(a, b, 10, 1); for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; m.pool(cx + Math.cos(t) * 10, cy + Math.sin(t) * 10, 6, 0.7); } m.rim(circle(cx, cy, R + 0.5, 28), 17.4, "white", { width: 0.5, power: 0.8 }); }
}

// ── 세아타워: 밖으로 기운 큰 돌띠를 얹은 뾰족한 상가 위에, 켜가 다른 유리 덩어리를 붙여 세운 사무실 탑 ──
export function seah(m) {
  put(m, -7098.2, 4877.8, 14.5); const P = plot(m, [[-16.9, -131.5], [18, -99.5], [-12.7, -58.4], [-46.8, -71.5], [-49.4, -75], [-43.9, -96.7], [-38, -97.4], [-31.1, -116.9]].map(([a, b]) => [a - 7085, b + 4965])), tip = P[0]; m.base += m.foot(tip[0] + 2, tip[1] - 3) + 0.2; const H = 130, low = inset(P, 3.4), hall = inset(P, 6), B = 18.6;
  root(m, hall, "sgSeStone", 6); mass(m, hall, 0, 10.6, "sgSeHall", { roof: null }); m.solid(hall, B);
  P.forEach((p, i) => { const j = (i + 1) % 8; m.plate([[...low[i], 10.4], [...low[j], 10.4], [...P[j], B], [...p, B]], "sgSeBand"); m.wall(P[j], p, B - 1.3, B, "sgSeBand"); }); m.cap(low, 10.4, "sgSeSoffit", { down: true, dim: 0.15 }); m.cap(P, B - 1.3, "lawn");
  // 탑: 왼쪽의 가장 높은 청록 기둥, 가운데의 밝은 무늬 유리와 뚫린 층, 오른쪽의 낮고 짙은 덩어리
  const core = rect(-13, -12, 13, 14); mass(m, core, 10, H, "sgSeStone", { roof: "roof", side: (i) => (i === 1 ? { skin: "sgSeDark" } : null) }); m.solid(core, H);
  const body = (ring, l, h, skin, more = {}) => { m.prism(ring, l, h, skin, "deckRoof", { under: "sgSeSoffit", ...more }); }; body(rect(-14.6, -14.5, -7.4, 1), B + 3, H + 8, "sgSeTeal"); body(rect(-7.4, -13.6, 6, -11), B + 3, 84, "sgSeFrit"); body(rect(-7.4, -13.6, 6, -11), 95, H + 1.4, "sgSeFrit"); m.wall([-7.4, -12.1], [6, -12.1], 84, 95, "sgSeVoid"); if (near(m)) m.plate([[-7.4, -13.6, 84], [6, -13.6, 84], [6, -12.1, 88], [-7.4, -12.1, 84.1]], "sgSeBand"); body(rect(5.4, -16.4, 14.6, -3), B + 4.4, 107, "sgSeDark");
  body(rect(-15, 9, -7.6, 15.4), B + 6, 118, "sgSeDark"); body(rect(8, 5, 15, 15.4), B + 6, H - 6, "sgSeDark");
  if (!near(m)) return;
  for (const [i, n] of [[0, 4], [7, 3], [6, 2], [1, 5], [2, 4]]) for (let k = 0; k < n; k++) { const [a, b] = mix(low[i], low[(i + 1) % 8], (k + 0.35) / n); m.column(a * 0.985, b * 0.985, 0.8, -7, 10.5, "sgSeBand", { n: m.lod ? 6 : 12 }); }
  for (const [a, b] of [[-13, -13], [-7.4, -13], [6.4, -14.6], [13.4, -14.6], [-14, 14.4], [14, 14.4]]) m.column(a, b, 0.6, B - 1.3, B + 6, ASH, { n: 8 }); helipad(m, -1, 2, H + 3.4, 7.5); plant(m, H - 1, [[-1, 2, 19, 19, 3.6], [7, -8, 9, 5, 5]]); hoop(m, core, H + 1, H + 1.6, 0.2, 0.6, ASH);
  const r = inset(P, 4); for (let i = 0; i < 16; i++) { const e = i % 8, [a, b] = mix(r[e], r[(e + 1) % 8], i < 8 ? 0.3 : 0.75); if (a < -16 || a > 16 || b < -16 || b > 16) m.tree(a, b, 4 + (i % 3), i % 2 ? 0 : 3, B - 1.3); } for (const [a, b] of [[tip[0] - 7, tip[1] - 2], [tip[0] + 9, tip[1] + 2], [tip[0] - 15, tip[1] + 8], [tip[0] + 18, tip[1] + 9]]) m.tree(a, b, 10, 3);
  const w = mix(hall[0], hall[1], 0.42), t = (Math.atan2(...out(hall[0], hall[1], 1).reverse()) * 180) / Math.PI; m.sign("세아타워", w[0], w[1], 5.2, t, 1.3, { out: 0.2, ink: "#F1EFE8", glow: 2.6, most: 10 }); m.spot([-11, -10, H + 9], "red", { size: 2, blink: 2.4 }); if (!m.lod) { for (let i = 0; i < 4; i++) { const [a, b] = mix(low[0], low[1], 0.1 + i * 0.26); m.pool(a, b, 10, 0.9); } for (const i of [0, 7]) m.wash(low[i], low[(i + 1) % 8], 10.8, B, "warm", { power: 0.22 }); }
}

// ── 스위스 그랜드 호텔 서울: 백련산 기슭에서 팔각 마디로 만나는 흰 객실동 둘과, 기운 유리 원통을 앞세운 컨벤션센터 ──
// a는 북동쪽, b는 북서쪽. 객실동은 세로 날개벽과 톱니 발코니, 붉은 지붕
export function swissgrand(m) {
  put(m, -5255, 9150, 42.4); m.base += m.foot(24, 33) + 0.2; const H = 45, L = 11.5;
  const teeth = (p, q, n, d) => Array.from({ length: n }, (_, i) => [mix(p, q, i / n), shift(mix(p, q, (i + 0.18) / n), out(p, q, d))]).flat();
  const wing = (ring) => { root(m, ring, "sgSwWall", 12); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = long(p, q); if (l < 3) m.wall(p, q, 0, H, "sgSwWall"); else { m.wall(p, q, 0, 36, "sgSwBay"); m.wall(p, q, 36, 42, "sgSwRow"); m.wall(p, q, 42, H, "sgSwWall"); } }); m.cap(ring, H - (near(m) ? 0.9 : 0), "sgSwRed"); if (near(m)) ring.forEach((p, i) => m.wall(ring[(i + 1) % ring.length], p, H - 0.9, H, "sgSwWall")); };
  wing([[-82.5, -5.4], ...teeth([-78, -5.4], [-35, -5.4], 11, 1.7), [-35, -5.4], [-35, 14.6], ...teeth([-35, 14.6], [-78, 14.6], 11, 2.4), [-78, 14.6], [-82.5, 14.6]]); m.solid(rect(-82.5, -5.4, -35, 14.6), H);
  wing([[-31.4, 18], [-11.2, 18], [-11.2, 66], [-31.4, 66], ...teeth([-31.4, 64], [-31.4, 20], 11, 2.4)]); m.solid(rect(-31.4, 18, -11.2, 66), H);
  // 두 동이 만나는 팔각 마디와 층계탑
  const hub = [[-36, -5.4], [-18.5, -5.4], [-11.2, 1.6], [-11.2, 18.4], [-31.6, 18.4], [-36, 14.2]]; root(m, hub, "sgSwWall", 12); m.ring(hub, 0, 42, "sgSwRow"); m.ring(hub, 42, H + 3, "sgSwWall"); m.solid(hub, H + 3);
  if (near(m)) { m.cap(hub, H + 2, "sgSwRed"); m.ring([...hub].reverse(), H + 2, H + 3, "sgSwWall"); m.box(-22, 6, 9, 9, H + 2, H + 5.5, "sgSwWall", { roof: "sgSwRed" }); } else m.cap(hub, H + 3, "sgSwRed");
  for (const [a, b, w, d, h] of [[-77, 2, 10.5, 10.5, H + 4.5], [-22, 63, 11, 9, H + 4.5], [-22, 48, 7, 12, H + 2.6]]) m.box(a, b, w, d, H - 1, h, "sgSwWall", { roof: "sgSwRed" });
  // 앞채: 가로로 긴 흰 띠 위에 붉은 기와를 비스듬히 얹었다
  const front = [[-31.4, 18], [-3.7, 18], [18.4, 40.2], [18.3, 47.5], [29.9, 59], [29.8, 63], [1.2, 91.8], [-3.6, 91.7], [-9.6, 85.7], [-13.3, 86], [-31.4, 67.8]], eave = inset(front, 3.2); root(m, front, "sgSwWall", 8); m.ring(front, 0, 7.6, "sgSwLow"); front.forEach((p, i) => { const j = (i + 1) % front.length; m.plate([[...p, 7.6], [...front[j], 7.6], [...eave[j], L + 2.5], [...eave[i], L + 2.5]], "sgSwTile"); }); m.cap(eave, L + 1.6, "roof"); if (near(m)) m.ring([...eave].reverse(), L + 1.6, L + 2.5, "sgSwWall"); m.solid(front, L + 2.5);
  // 뒤쪽 낮은 채의 옥상 정원과 유리 지붕을 씌운 수영장
  const yard = [[-66.7, 14.8], [-31.4, 14.8], [-31.4, 50], [-41.3, 50], [-41.3, 58], [-51.2, 58], [-51.2, 50], [-66.7, 50], [-66.7, 34.4], [-75, 34.4], [-75, 24], [-66.7, 24]]; mass(m, yard, -8, 14, "sgSwLow", { roof: "sgSwRed", lip: 1.1 }); m.solid(yard, 13); if (near(m)) { m.cap([[-62, 20], [-50, 18], [-36, 21], [-35, 36], [-40, 46], [-54, 46], [-63, 40], [-60, 30]], 13, "lawn"); if (!m.lod) for (const [a, b, t] of [[-40, 24, 5], [-46, 40, 6], [-57, 36, 5], [-55, 23, 4]]) m.tree(a, b, t, 4, 13); }
  const pool = [[-50.5, -18], [-50.5, -30.3], [-33.2, -47.6], [-21.2, -47.6], [-21.2, -29.8], [-32.8, -18]], [pl, ph] = [11, 14.5], ridge = inset(pool, 7); mass(m, pool, -14, pl, "sgSwWall", { roof: null }); pool.forEach((p, i) => { const j = (i + 1) % 6; m.plate([[...p, pl], [...pool[j], pl], [...ridge[j], ph], [...ridge[i], ph]], "sgSwPane"); }); m.cap(ridge, ph, "sgSwPane"); m.solid(pool, pl);
  // 컨벤션센터: 흰 돌 상자, 북동쪽은 기둥 위로 내민 유리 벽, 넓은 흰 테 안에 풀 무늬를 놓은 지붕
  const hall = [[-9.7, -66.4], [0, -66.4], [0, -74.3], [49.1, -74.3], [49.1, -8.5], [-2.2, -8.5], [-9.2, -14.5]], C = 17.5, inn = rect(4, -67.5, 41.5, -15.5); root(m, hall, "sgSwWall", 18);
  m.wall(hall[0], hall[1], 0, C, "sgSwWall"); m.wall(hall[1], hall[2], 0, C, "sgSwWall"); m.wall(hall[2], hall[3], 0, C, "sgSwWall"); m.wall([46.5, -72], [46.5, -10], -9, 6.5, "sgSwHall"); m.wall([49.1, -72], [49.1, -12], 6.5, C - 1.6, "sgSwCurtain"); m.wall([49.1, -74.3], [49.1, -72], -12, C, "sgSwWall"); m.wall([49.1, -12], [49.1, -8.5], -12, C, "sgSwWall"); m.wall([49.1, -72], [49.1, -12], C - 1.6, C, "sgSwWall"); m.wall(hall[4], hall[5], 0, C, "sgSwWall"); m.wall(hall[5], hall[6], 0, C, "sgSwWall"); m.wall(hall[6], hall[0], 0, C, "sgSwWall");
  m.cap(rect(46.5, -72, 49.1, -12), 6.5, "sgSwWall", { down: true, dim: 0.2 }); m.cap(hall, C, "sgSwCope", { holes: near(m) ? [[...inn].reverse()] : [] }); m.solid(hall, C);
  // 북쪽 귀의 유리 원통: 위로 갈수록 호텔 쪽으로 기운다
  const n = m.lod ? 18 : 32, oval = (h, r, s) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return [38.4 + Math.cos(t) * r - s * 0.4, -13.8 + Math.sin(t) * r * 1.02 + s, h]; }), D = 16.4, top = oval(D, 16.4, 2.4); m.lathe(38.4, -13.8, [[17.6, -14], [17.6, 0]], "sgSwWall", { n }); sheet(m, [oval(0, 17.4, 0), oval(D / 2, 17, 1.2), top], "sgSwDrum", { closed: true, windows: true }); m.cap(top.slice(0, n).map((p) => p.slice(0, 2)), D, "sgSwSlat"); m.lathe(35.6, -12, [[9.2, D], [9.2, D + 3.6], [8.6, D + 3.8], [0, D + 4]], "sgSwWall", { n }); m.solid(circle(38, -13.4, 17, 14), D);
  if (!near(m)) return;
  m.cap(inn, C - 1, "sgSwDeck"); m.ring([...inn].reverse(), C - 1, C, "sgSwWall"); const patch = (pts, skin, h = 0.05) => m.cap(pts, C - 1 + h, skin); patch([[6, -65], [18, -65], [16, -52], [20, -44], [13, -38], [15, -28], [8, -24], [6, -30]], "lawn"); patch([[24, -65], [39, -65], [39, -40], [34, -36], [30, -45], [33, -54], [25, -58]], "lawn"); patch([[24, -30], [32, -26], [36, -18], [22, -18], [18, -23]], "lawn"); if (!m.lod) for (const [a, b] of [[14, -20], [27, -28], [24, -38]]) m.lathe(a, b, [[2.6, C - 1], [2.2, C + 0.3], [0, C + 1]], COAL, { n: 10 });
  for (let i = 0; i < 9; i++) m.column(47.9, -69 + i * 6.6, 0.42, m.foot(47.9, -69 + i * 6.6) - 1, 6.5, PEARL, { n: m.lod ? 5 : 10 }); // 앞마당의 기둥 줄
  { const p = [30, -8.5], q = [4, -8.5], o = out(p, q, 0.7), a = shift(p, o), b = shift(q, o), g = 4; m.wall(a, b, g, C - 3.4, "sgSwCurtain"); m.wall(p, a, g, C - 3.4, "sgSwWall"); m.wall(b, q, g, C - 3.4, "sgSwWall"); m.cap([p, a, b, q], C - 3.4, "sgSwCope"); }
  // 앞면의 흰 날개벽 열과 꼭대기 조개꼴 장식, 호텔 이름
  for (let i = 0; i <= 10; i++) { const b = 21 + i * 4; m.box(-10.5, b, 1.5, 0.95, L, 36.4, "sgSwLit"); if (i < 10) m.plate([[-11, b + 0.5, 42.2], [-11, b + 3.5, 42.2], [-10.1, b + 3.1, 43.6], [-10.6, b + 2, 42.8], [-10.1, b + 0.9, 43.6]], "sgSwLit", { both: true }); }
  m.box(-11.6, 41, 1.2, 40, 42.2, H + 2.4, "sgSwTop", { roof: "sgSwTop" }); m.sign("SWISS GRAND HOTEL", -11, 41, 44.1, 0, 2.5, { out: 0.3, ink: "#E8ECF2", glow: 3.2, most: 34 }); m.sign("SWISS GRAND HOTEL", 15.5, 77.4, 8.4, 45, 1.5, { out: 0.3, ink: "#F2EEE4", glow: 2.8, most: 20 });
  // 현관 지붕: 유리창을 낸 넓은 강판과 굵은 기둥
  const roof = [[-3.7, 18], [12, 16.8], [35.9, 40.5], [23.8, 52.6], [18.4, 47.4], [18.4, 40.2]], g = Math.max(...roof.map(([a, b]) => m.foot(a, b))) + 3.6; m.prism(roof, g, g + 1.1, "sgSwCope", "sgSwCope", { under: "sgSwSoffit" }); const row = (t) => [mix([12, 16.8], [35.9, 40.5], t), mix([0, 21.7], [23.8, 45.5], t)]; for (let i = 0; i < 9; i++) { const [p, q] = row(0.05 + i * 0.103), [r, s] = row(0.115 + i * 0.103), f = [mix(p, q, 0.12), mix(r, s, 0.12), mix(r, s, 0.86), mix(p, q, 0.86)]; m.prism(area(f) > 0 ? f : [...f].reverse(), g + 1.1, g + 1.35, ASH, "sgSwPane"); } for (let i = 0; i < 5; i++) { const [p, q] = row(0.08 + i * 0.2), c = mix(p, q, 0.1), e = mix(p, q, 0.86); for (const [a, b] of [c, e]) m.column(a, b, 0.55, m.foot(a, b) - 1, g, "sgSwWall", { n: 10 }); if (!m.lod) m.pool(...mix(c, e, 0.5), 10, 1.1); }
  lobbyRow(m, front, g);
  // 컨벤션 앞의 넓은 판 지붕과 원통을 감싼 낮은 차양
  const slab = [[26.6, 12.8], [31.2, 8.2], [47.3, 24], [42.8, 28.9]], sg = Math.max(...slab.map(([a, b]) => m.foot(a, b))) + 3.4; m.prism(slab, sg, sg + 0.8, "sgSwCope", "sgSwSlat", { under: "sgSwSoffit" }); for (const t of [0.2, 0.8]) for (const s of [0.28, 0.72]) { const [a, b] = mix(mix(slab[0], slab[3], t), mix(slab[1], slab[2], t), s); m.column(a, b, 0.4, m.foot(a, b) - 1, sg, "sgSwWall", { n: 8 }); }
  const ring = (r) => Array.from({ length: 13 }, (_, i) => { const t = ((8 + i * 8) * Math.PI) / 180; return [38.4 + Math.cos(t) * r, -13.8 + Math.sin(t) * r]; }), cg = 1.6, band = [...ring(23.4), ...ring(17).reverse()]; m.prism(band, cg, cg + 1.3, "sgSwCope", "sgSwCope", { under: "sgSwSoffit" }); const [sa, sb] = ring(23.5)[6]; m.sign("Convention Centre", sa, sb, cg + 0.2, 56, 1, { out: 0.3, ink: "#F2F2EC", glow: 3, most: 12 }); for (let i = 0; i < 5; i++) { const t = ((16 + i * 20) * Math.PI) / 180, a = 38.4 + Math.cos(t) * 22, b = -13.8 + Math.sin(t) * 22; m.column(a, b, 0.4, m.foot(a, b) - 1, cg, "sgSwWall", { n: 8 }); if (!m.lod) m.pool(a, b, 8, 0.9); }
  plant(m, H - 0.9, [[-58, 4, 12, 7, 3], [-22, 32, 8, 9, 2.6]]); if (!m.lod) { for (const b of [22, 34, 46, 58]) m.wash([-11, b], [-11, b + 8], L + 3, 36, "warm", { power: 0.5 }); m.spot([-77, 2, H + 6], "red", { size: 1.6, blink: 2.4 }); }
}
// 현관 안쪽의 환한 유리문 줄
function lobbyRow(m, front, high) { const [p, q] = [front[1], front[2]], o = out(p, q, 0.08); m.wall(shift(mix(p, q, 0.08), o), shift(mix(p, q, 0.94), o), 0, Math.min(high, 7.4), "sgSwDoor"); }
