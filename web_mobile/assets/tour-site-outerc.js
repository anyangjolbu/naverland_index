// 서울 바깥쪽의 큰 건물 3: 북서울미술관, 서울시립과학관, 한국거래소, 하나증권빌딩, TP타워, 어린이대공원 꿈마루와 정문
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, DARK, helipad, inset, mass, mix, out, plant, plot, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { court, hall, put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { stairs } from "./tour-site-stone.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const LEAVES = paint("#4C6038"), POSTS = paint("#6E2F27", 0.05), INK = paint("#24272A", MADE.metal), BARK = paint("#5A4A3C");
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const face = (p, q) => { const d = out(p, q, 1); return (Math.atan2(d[1], d[0]) * 180) / Math.PI; }, tag = (m, text, p, q, t, h, tall, more) => m.sign(text, ...mix(p, q, t), h, face(p, q), tall, more); // 벽 p-q에 붙인 이름
const taper = (m, r0, h0, r1, h1, skin, roof = skin) => { r0.forEach((p, i) => { const j = (i + 1) % r0.length; m.plate([[...p, h0], [...r0[j], h0], [...r1[j], h1], [...r1[i], h1]], skin); }); if (roof) m.cap(r1, h1, roof); }; // 위로 좁아지는 덩어리
const strip = (m, p, q, s, t, h, k, skin, d, top = "otGray") => { const o = out(p, q, d), [u, v] = [mix(p, q, s), mix(p, q, t)]; m.prism([u, [u[0] + o[0], u[1] + o[1]], [v[0] + o[0], v[1] + o[1]], v], h, k, skin, top, { under: top }); }; // 벽 앞으로 d만큼 내민 판
const tree = (m, a, b, h, r) => m.tree(a, b, r * 3.4, 4, h);
// 비스듬한 땅: 위에서 볼 때 시계 반대 방향의 점 [a, b, 높이]과 그 밑의 옆면
const wedge = (m, pts, top, side) => { pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; m.wall([p[0], p[1]], [q[0], q[1]], -3, p[2], side, { lowB: -3, highB: q[2] }); }); m.plate(pts, top); };

// ── 북서울미술관: 유리 위에 얹힌 두 개의 흰 상자와 잔디 언덕, 붉게 녹슨 쇠 담 ──
export function bukseoul(m) {
  put(m, 6436.8, 14947.5, 18.3); level(m, -12, -36); const base = m.base, S = "otMuse", W = (...p) => plot(m, p), A = rect(-11.4, -26.6, 11.4, 26.6), H = 14.6; const a = rect(-10.2, -18.5, 10.2, 25.6); m.ring(a, -4, 0, "ntsConc"); m.ring(a, 0, 4.7, "jcHall"); mass(m, A, 4.7, H, S, { roof: "roofGreen", under: WHITE, lip: 0.9 }); m.solid(a, H);
  const lobby = W([6411.4, 14918], [6431, 14926.5], [6423, 14952], [6411.4, 14947]); m.ring(lobby, -4, 0, "ntsConc"); m.ring(lobby, 0, 8.6, "otLobby"); m.cap(lobby, 8.2, "deckRoof"); m.solid(lobby, 8.6);
  const more = near(m) ? { hill: W([6456.6, 14920], [6476, 14934], [6466, 14971], [6446, 14972]), plat: W([6434, 14905], [6452, 14911], [6455, 14922.5], [6437, 14917.5]), ramp: W([6413.4, 14893], [6427, 14914.5]), nw: W([6386, 14932], [6397.2, 14934], [6399, 14955], [6411, 14960], [6409, 14972], [6394, 14966]) } : null;
  if (more) { // 동쪽의 잔디 언덕과 남쪽의 기운 마당, 북서쪽의 흙 언덕
    const { hill, plat, ramp, nw } = more, G = (p, up) => [...p, Math.max(m.foot(...p), -2.5) + up]; wedge(m, [G(hill[0], 3.6), G(hill[1], 0.2), G(hill[2], 0.2), G(hill[3], 3.6)], "lawn", "ntsConc"); wedge(m, [G(plat[0], 0.3), G(plat[1], 0.3), G(plat[2], 4), G(plat[3], 4)], "otSand", "otCorten"); wedge(m, [G(nw[0], 0.2), G(nw[1], 3), G(nw[2], 3), G(nw[3], 3), G(nw[4], 0.2), G(nw[5], 0.2)], "lawn", "ntsConc");
    const [p, q] = ramp, o = out(p, q, 0.35); for (const [k, h] of [[0, 3.4], [3.2, 4.6]]) { const d = out(p, q, -k), u = [p[0] + d[0], p[1] + d[1]], v = [q[0] + d[0], q[1] + d[1]], r = [u, [u[0] + o[0], u[1] + o[1]], [v[0] + o[0], v[1] + o[1]], v], hi = [0.7, 0.7, h, h]; r.forEach((x, i) => m.wall(x, r[(i + 1) % 4], -3, hi[i], "otCorten", { lowB: -3, highB: hi[(i + 1) % 4] })); m.plate(r.map((x, i) => [...x, hi[i]]), "otCorten"); } // 언덕길 옆의 녹슨 쇠 담
    if (!m.lod) { for (const s of [-1, 1]) m.column(s * 9.4, -24.6, 0.4, 0, 4.7, WHITE); awning(m, lobby[0], lobby[1], 3.4, 3.8, { from: 0.35, to: 0.85, skin: "otCorten", light: 0.9 }); for (let i = 0; i < 3; i++) { const [x, y] = W([6409 + i * 4.4, 14884 - i * 1.4])[0], z = m.foot(x, y); m.rod([x, y, z], [x, y, z + 13], 0.09, WHITE, { thin: 0.05, sides: 6 }); m.plate([[x, y, z + 11.4], [x + 1.9, y - 0.3, z + 11.2], [x + 1.9, y - 0.3, z + 12.5], [x, y, z + 12.7]], "otPlaster", { both: true }); } m.sign("북서울미술관", 1, -26.6, H - 1.9, -90, 1.15, { ink: "#4A5256", glow: 2.4, most: 14, out: 0.2 }); m.wash([-11.4, -26.75], [11.4, -26.75], 4.9, H, "white", { power: 0.25 }); m.pool(-4, -30, 9, 0.6); plant(m, H - 0.9, [[-1, 14, 9, 7, 1.8, "otMuse"]]); }
  }
  // 서쪽 상자
  put(m, 6404.7, 14934.9, -0.5); m.base = base; const B = rect(-7.3, -19.8, 7.3, 19.8), b = rect(-6.4, -14, 6.4, 19), h = 13.8; m.ring(b, -4, 0, "ntsConc"); m.ring(b, 0, 4.6, "jcHall"); mass(m, B, 4.6, h, S, { roof: "roofGreen", under: WHITE, lip: 0.9 }); m.solid(b, h);
  if (m.lod) return; for (const s of [-1, 1]) m.column(s * 5.6, -18, 0.38, 0, 4.6, WHITE); tag(m, "서울시립 북서울미술관", B[3], B[0], 0.26, h - 1.5, 0.95, { ink: "#4A5256", glow: 2.4, most: 16, out: 0.2 }); m.sign("Buk-Seoul Museum of Art", -7.3, 10, h - 2.6, 180, 0.6, { ink: "#4A5256", glow: 1.8, most: 14, out: 0.2 }); m.wash([-7.45, 19], [-7.45, -19], 4.8, h, "white", { power: 0.22 });
}

// ── 서울시립과학관: 산비탈에 꺾여 앉은 잿빛 판과 유리의 집 ──
export function sciencenowon(m) {
  put(m, 7344, 15054.3, 0); level(m, -48, -18); const R = plot(m, [[7304, 15029.5], [7320, 15018], [7333.5, 15024], [7398, 15021], [7421, 15067.6], [7352, 15071], [7336, 15055.5]]), H = 17.6, k = R.length; m.ring(R, -5, 0, "ntsConc"); m.ring(R, 0, 5.4, "otLobby"); m.ring(R, 5.4, H, "otSci", (i) => (i === 3 || i === 0 ? { skin: "otCourt" } : {})); m.cap(R, H - 1, "deckRoof"); m.solid(R, H);
  if (!near(m)) return; const rim = inset(R, -0.5), lip = inset(R, 0.9); m.ring(rim, H - 0.5, H + 0.6, "otWhite"); m.ring([...lip].reverse(), H - 1, H + 0.6, "otWhite"); m.cap(rim, H + 0.6, "otWhite", { holes: [lip] }); m.cap(rim, H - 0.5, WHITE, { down: true, dim: 0.3 }); m.ring(inset(R, -0.4), 5.1, 6.1, "otWhite");
  for (const [i, s, t, h, l, skin] of [[2, 0.12, 0.3, 7.4, 14.6, "otCourt"], [2, 0.5, 0.86, 9, 14.6, "otCourt"], [4, 0.1, 0.42, 7.4, 14.6, "otCourt"], [6, 0.14, 0.8, 6.4, 15.4, "otCourt"], [5, 0.2, 0.75, 7, 15, "otCourt"], [1, 0.1, 0.9, 7, 15, "otBlue"]]) strip(m, R[i], R[(i + 1) % k], s, t, h, l, skin, 0.7, "otWhite");
  const Z = H - 1; for (let i = 0; i < 3; i++) m.box(38, -6 + i * 5.4, 32, 3.4, Z, Z + 2.2, i % 2 ? "louver" : "asanSolar", { roof: "asanSolar" }); plant(m, Z, [[10, -14, 18, 13, 3.2, "otGray"], [-22, -20, 13, 7, 2.4, "otWhite"], [64, 8, 6, 7, 3, "otWhite"]]); m.cap(rect(20, 9, 58, 13.5), Z + 0.05, "lawn"); if (m.lod) return;
  const ink = { ink: "#F2F3EF", glow: 3, most: 22, out: 0.9 }; tag(m, "서울시립과학관", R[6], R[0], 0.47, 12.6, 1.9, ink); tag(m, "SEOUL SCIENCE CENTER", R[6], R[0], 0.47, 11.1, 0.85, { ...ink, glow: 2.2 }); tag(m, "서울시립과학관", R[0], R[1], 0.5, 12.8, 1.6, { ...ink, out: 0.3 }); awning(m, R[6], R[0], 5, 4.6, { from: 0.25, to: 0.75, skin: WHITE, posts: 4, light: 0.9 });
}

// ── 한국거래소: 옥상 잔디에 KRX를 새긴 팔각 신관과 네모난 창이 촘촘한 돌 탑 둘 ──
export function krx(m) {
  put(m, -5823.4, 1845.3, 130.4); level(m, 20, -88); const S = "otKrx", N = rect(-4, -83, 65, -57.2), W = rect(-41, 65, 19, 86), K = rect(-21, -57.2, 14, -25.5), q = 8, [x0, y0, x1, y1] = [-41, -25.5, 28.3, 43.4], O = [[x0 + q, y0], [x1 - q, y0], [x1, y0 + q], [x1, y1 - q], [x1 - q, y1], [x0 + q, y1], [x0, y1 - q], [x0, y0 + q]];
  for (const [r, h] of [[N, 88], [W, 84]]) { m.ring(r, -5, 0, "otGray", { blank: true }); m.ring(r, 0, 8, "jcHall"); mass(m, r, 8, h, S, { roof: null }); mass(m, r, h, h + 6, "otKrxTop", { roof: "roof", lip: 3 }); m.solid(r, h + 6); }
  m.ring(K, -5, 0, "otGray", { blank: true }); m.ring(K, 0, 20, "otSeedGlass"); m.cap(K, 19.4, "otMint"); m.solid(K, 20); m.ring(O, -5, 0, "otGray", { blank: true }); m.ring(O, 0, 5.6, "jcHall"); m.ring(O, 5.6, 20, S); m.cap(O, 19, "terrace"); m.solid(O, 20);
  const g0 = rect(-34, -18.5, 21.3, 36.4), g1 = rect(-29.5, -14, 16.8, 31.9); taper(m, g0, 19, g1, 28.5, "otCourt", "lawn"); m.solid(g1, 28.5); if (!near(m)) return; m.ring(inset(g1, -0.4), 28, 29.1, "otWhite"); m.ring([...g1].reverse(), 28.4, 29.1, "otWhite"); m.ring(inset(O, -0.3), 18.6, 20.5, "otWhite"); m.ring([...inset(O, 0.4)].reverse(), 19, 20.5, "otWhite");
  for (const [a, b] of [[x0 + 5, y0 + 5], [x1 - 5, y0 + 5], [x1 - 5, y1 - 5], [x0 + 5, y1 - 5]]) { m.box(a, b, 9.6, 9.6, 5, 23.6, S, { turn: 45, roof: "otWhite", under: WHITE }); m.box(a, b, 10.4, 10.4, 23.6, 24.5, "otWhite", { turn: 45, under: WHITE }); }
  // 옥상 잔디의 흰 글자 K R X (남동쪽 하늘에서 바로 읽힌다): r 오른쪽, u 위쪽
  { const Z = 28.6, bar = (r, u, w, d, t = 0) => m.box(u - 6.3, 9 - r, w, d, Z, Z + 0.35, WHITE, { turn: t - 90 }); bar(-7, 0, 1.1, 7); bar(-5, 1.6, 1.1, 4.7, -42); bar(-5, -1.6, 1.1, 4.7, 42); bar(-1.6, 0, 1.1, 7); bar(0.2, 2.95, 2.6, 1.1); bar(1.5, 1.5, 1.1, 4); bar(0.2, 0, 2.6, 1.1); bar(0.9, -2, 1.1, 3.9, 31); bar(6, 0, 1.1, 7.8, 32); bar(6, 0, 1.1, 7.8, -32); }
  // 두 탑: 세로로 파인 짙은 유리, 옆 모서리의 푸른 유리, 맨 위의 큰 구멍과 지붕
  for (const [r, h, slots] of [[N, 88, [[2, 0.36, 0.5], [0, 0.55, 0.64], [2, 0.92, 0.995], [0, 0.005, 0.08]]], [W, 84, [[0, 0.7, 0.8], [2, 0.3, 0.42], [2, 0.92, 0.995]]]]) { for (const [i, s, t] of slots) strip(m, r[i], r[(i + 1) % 4], s, t, 8, h - 2, "otBlue", 0.35); m.ring(inset(r, -0.35), h - 0.4, h + 0.5, "otKrxTrim"); m.ring(inset(r, -0.35), h + 5.2, h + 6.2, "otKrxTrim"); m.ring(inset(r, -0.3), 7.6, 8.7, "otKrxTrim"); }
  m.cap(rect(-2, -81, 28, -59.2), 91.3, "otMint"); helipad(m, 12, -70, 92, 7, "otMint"); plant(m, 91, [[45, -70, 30, 15, 5, "otGray"], [59, -64, 6, 8, 7, "louver"]]); plant(m, 87, [[-14, 76, 34, 11, 5, "otGray"], [9, 76, 10, 10, 6.5, "otWhite"]]); if (m.lod) return;
  const blue = { ink: "#2E6E9E", glow: 3.2, most: 22, out: 0.6 }; tag(m, "KRX 한국거래소", N[3], N[0], 0.5, 89.8, 3, blue); tag(m, "KRX 한국거래소", N[1], N[2], 0.5, 89.8, 3, blue); tag(m, "KRX 한국거래소", N[0], N[1], 0.72, 89.8, 3, blue); tag(m, "KRX 한국거래소", W[1], W[2], 0.5, 85.8, 2.4, { ...blue, most: 18 }); tag(m, "한국거래소", O[0], O[1], 0.5, 15.6, 2, { ...blue, most: 16, out: 0.4 });
  awning(m, N[0], N[1], 5, 6, { from: 0.3, to: 0.56, skin: STEEL, posts: 4, light: 0.9 }); awning(m, O[2], O[3], 5, 5, { from: 0.3, to: 0.7, skin: WHITE, posts: 4, light: 0.9 }); awning(m, O[6], O[7], 5, 5, { from: 0.3, to: 0.7, skin: WHITE, posts: 4, light: 0.9 });
}

// ── 하나증권빌딩: 짙은 유리에 밝은 세로 돌 띠, 여덟 모의 꼭대기와 둥근 탑 ──
export function hanasec(m) {
  put(m, -6374.5, 1813.7, 128.2); level(m, 0, -36); const S = "otHana", H = 100, R = rect(-22.3, -32.8, 22.3, 32.8), c = 6; const T = [[-22.3, -32.8 + c], ...Array.from({ length: 5 }, (_, i) => { const t = Math.PI + ((i + 0.5) / 6) * (Math.PI / 2); return [-22.3 + c + Math.cos(t) * c, -32.8 + c + Math.sin(t) * c]; }), [-22.3 + c, -32.8], R[1], R[2], R[3]];
  m.ring(T, -5, 0, "otGray", { blank: true }); m.ring(T, 0, 9, "jcHall"); m.ring(T, 9, H, S, (i) => (i < 6 ? { skin: "otWhite" } : {})); m.cap(T, H - 0.8, "roof"); m.solid(R, H); // 큰길 쪽 귀퉁이는 희고 둥글다
  const oct = circle(-5, -18.5, 13.6, 8).map(([a, b], i, l) => mix([a, b], l[(i + 1) % 8], 0.5)); m.ring(oct, H - 1, H + 7, "otCourt"); m.cap(oct, H + 7, "roof"); if (!near(m)) return;
  m.ring(inset(oct, -0.7), H + 6.2, H + 8, "otWhite"); m.ring([...inset(oct, 0.8)].reverse(), H + 7, H + 8, "otWhite"); m.cap(inset(oct, -0.7), H + 8, "otWhite", { holes: [inset(oct, 0.8)] }); m.cap(inset(oct, -0.7), H + 6.2, WHITE, { down: true, dim: 0.3 }); helipad(m, -5, -18.5, H + 7.7, 6.4);
  for (const h of [8.6, H - 1.2]) m.ring(inset(T, -0.35), h, h + 1.3, "otWhite"); m.lathe(12.5, -0.5, [[6.6, H - 1], [6.6, H + 6], [7, H + 6.2], [7, H + 7], [5.8, H + 7], [5.6, H + 6.2], [0, H + 6.3]], "otWhite", { n: m.lod ? 14 : 28 }); if (!m.lod) for (let i = 0; i < 12; i++) m.box(12.5 + Math.cos((i / 6) * Math.PI) * 3.6, -0.5 + Math.sin((i / 6) * Math.PI) * 3.6, 3.4, 0.3, H + 6.3, H + 6.7, INK, { turn: i * 30 });
  for (let i = 0; i < 9; i++) m.box(0, 9.4 + i * 2.6, 40, 1.2, H - 0.8, H + 1.4, "otGray"); m.box(-14, 6, 9, 4, H - 0.8, H + 4, "louver"); if (m.lod) return;
  const teal = { ink: "#2B8079", glow: 3.2, most: 20, out: 0.8 }; for (const [p, q, t] of [[T[6], T[7], 0.5], [T[7], T[8], 0.2], [T[9], T[0], 0.5], [T[8], T[9], 0.5]]) { strip(m, p, q, t - 0.17, t + 0.17, H - 8.4, H - 3, "otWhite", 0.4, "otWhite"); tag(m, "하나증권", p, q, t, H - 7.4, 3.2, teal); } awning(m, T[6], T[7], 6, 6.4, { from: 0.15, to: 0.85, skin: WHITE, posts: 5, light: 1 }); tag(m, "하나증권", T[6], T[7], 0.5, 7.1, 1.3, { ...teal, out: 6.2 });
  for (let i = 0; i < 6; i++) m.line([...T[i], 9], [...T[i], H], "white", { power: 0.16, size: 0.06 }); m.spot([-5, -31, H + 9], "red", { size: 2, blink: 2.4 });
}

// ── TP타워: 짙은 초록 유리에 옅은 격자, 꼭대기에 네모 모자를 쓴 42층 탑 ──
export function tptower(m) {
  put(m, -6287, 1702.3, 128.5); level(m, 0, -24); const S = "otTp", H = 202, R = rect(-29.2, -20.4, 29.2, 20.4); m.ring(R, -5, 0, "otGray", { blank: true }); m.ring(R, 0, 14.4, "jcHall"); mass(m, R, 14.4, H, S, { roof: null, holes: { 2: [[24, 34, 14.4, H, 2.6, "otBlue"]], 0: [[25.4, 33, 92, H, 1.6, "otBlue"]] }, inside: DARK }); m.solid(R, H);
  const cap = rect(-31, -22.2, 31, 22.2); m.ring(inset(R, 1.4), H, H + 5, "louver"); m.prism(cap, H + 5, H + 8.6, "otGray", "asanSolar", { under: WHITE }); m.box(0, 0, 30, 18, H + 8.6, H + 15, "louver", { roof: "roof" }); if (!near(m)) return;
  // 모서리와 층마디를 긋는 옅은 살
  R.forEach((p, i) => { const q = R[(i + 1) % 4]; for (const t of [0.001, 0.985]) strip(m, p, q, t, t + 0.014, 14.4, H, "otWhite", 0.35, "otWhite"); for (const h of [14, 60.4, 106.8, 153.2, H - 1]) strip(m, p, q, 0.001, 0.999, h, h + 1, "otWhite", 0.25, "otWhite"); });
  // 엇갈려 쌓은 아래층 상자
  for (const [r, h, k, skin] of [[rect(-29.2, -26, -4, -20.4), 5, 14.6, "otTp"], [rect(4, -24.6, 29.2, -20.4), 8.6, 18.8, "otTp"], [rect(29.2, -14, 33.4, 12), 5, 12.6, "otSeedGlass"]]) m.prism(r, h, k, skin, "deckRoof", { under: WHITE }); helipad(m, 0, 0, H + 15.7, 6.6); plant(m, H + 8.6, [[-23, 0, 8, 14, 3, "otGray"], [23, 0, 8, 14, 3, "otGray"]]); if (m.lod) return;
  const ink = { ink: "#F3F5F2", glow: 3.4, most: 26, out: 0.5 }; tag(m, "TP TOWER", R[0], R[1], 0.8, H - 7, 3.6, ink); tag(m, "TP TOWER", R[2], R[3], 0.8, H - 7, 3.6, ink); tag(m, "TP타워", R[1], R[2], 0.5, H - 7, 3.6, ink); tag(m, "TP타워", R[3], R[0], 0.5, H - 7, 3.6, ink); m.sign("TP타워", -16.6, -26, 11.4, -90, 2, { ...ink, most: 14, out: 0.2 });
  awning(m, [-4, -20.4], [4, -20.4], 7, 5.4, { skin: STEEL, posts: 2, light: 1 }); for (const [a, b] of [[-20, -28], [16, -26], [0, 26]]) m.pool(a, b, 9, 0.6); m.rim(cap, H + 5.2, "white", { power: 0.5, size: 0.12 }); for (const [a, b] of [[-30, -21], [30, 21]]) m.spot([a, b, H + 9.6], "red", { size: 2.4, blink: 2.2 });
}

// ── 꿈마루: 쌍둥이 콘크리트 기둥 위에 두꺼운 수평 지붕을 얹은 옛 골프장 집 ──
export function kkummaru(m) {
  put(m, 7533.8, 4765.1, -46); level(m, 0, -18); const C = "otConc", D = 5, T = 9.4, deck = rect(-36, -13, 41, 7.4), base = inset(deck, 1.5); m.ring(rect(-33, -10.5, 3, 5.4), -4, 0, C); m.ring(rect(-33, -10.5, 3, 5.4), 0, D - 0.8, "otLodge"); m.solid(rect(-33, -10.5, 3, 5.4), T); m.prism(deck, D - 0.9, D, C, "deckRoof", { under: C }); m.deck(deck, D); m.ring(rect(-29, -9, 1, 3.6), D, T, "jcHall"); m.prism(rect(-41, -15.6, 6, 9.6), T, T + 1.7, C, "ntsRoof", { under: C });
  for (const b of [-14.7, 7.6]) m.box(23.7, b, 35.3, 1.1, T + 0.1, T + 1.6, C, { under: C }); for (const a of [16, 28.5, 40.6]) m.box(a, -3.55, 1.1, 21, T + 0.2, T + 1.5, C, { under: C }); if (!near(m)) return; // 남동쪽은 지붕을 걷어 내고 보만 남긴 뜰
  for (const a of [-36, -22, -8, 7.6, 22, 36.4]) for (const b of [-12.4, 5.6]) for (const s of [-1, 1]) { m.box(a + s * 0.95, b, 0.85, 1.5, -3, T + 0.05, C); if (!m.lod) m.posts.push([...m.at([a + s * 0.95, b]), 0.7, T + m.base]); }
  m.box(-17, -3, 45.6, 1.4, T + 1.7, T + 2.5, C); plant(m, T + 1.7, [[-28, 2, 7, 5, 2, C], [-8, -8, 5, 4, 1.4, "louver"]]); m.ring(base, -4, 0.12, "gidan"); m.cap(base, 0.12, "paving"); if (m.lod) return;
  deck.forEach((p, i) => { const q = deck[(i + 1) % 4], n = i % 2 ? 6 : 20; for (const h of [0.5, 1.05]) m.rod([...mix(p, q, 0.004), D + h], [...mix(p, q, 0.996), D + h], 0.04, STEEL, { sides: 4 }); for (let k = 0; k < n; k++) { const [a, b] = mix(p, q, (k + 0.5) / n); m.rod([a, b, D], [a, b, D + 1.05], 0.035, STEEL, { sides: 4 }); } m.fence(p, q, D, D + 1.05); });
  m.box(24, -3, 13, 5, D, D + 0.5, BARK, { roof: "lawn" }); for (const [a, b, h, r] of [[19.5, -3, D + 0.5, 1.3], [27.5, -2.6, D + 0.5, 1.5], [34, 3, D, 1.2], [11, 4, 0.1, 1.7], [31, -8, 0.1, 1.5]]) tree(m, a, b, h, r); stairs(m, 8, 13, -13, -21.4, D, { cheek: 0.3, skin: "ntsConc", step: 0.3 });
  m.box(-15, -15.7, 7.6, 0.16, T + 0.3, T + 1.4, INK); m.sign("꿈마루", -15, -15.8, T + 0.42, -90, 0.85, { ink: "#EDEBE2", glow: 1.6, most: 6, out: 0.05 }); m.pool(-15, -16, 8, 0.6); m.pool(24, -3, 8, 0.5); m.wash([-28, -9.1], [0, -9.1], T, D, "warm", { power: 0.25 });
}

// ── 어린이대공원 정문: 살구빛 벽과 붉은 난간, 초록 창살의 2층 기와집 문 ──
export function grandparkgate(m) {
  put(m, 7268.1, 4780.7, 244.02); level(m, 0, -12); const F = 5.3, w = 13.2, d = 4.6;
  for (const s of [-1, 1]) { const r = rect(s * 10 - 3.2, -d, s * 10 + 3.2, d); m.ring(r, -3, 0.5, "gidan"); m.ring(r, 0.5, F - 0.5, "otPeach"); m.solid(r, F); }
  const slab = rect(-w - 2.2, -d - 2.2, w + 2.2, d + 2.2); m.prism(slab, F - 0.55, F, "otDan", "deckRoof", { under: "otRafter" }); m.ring(inset(slab, 0.15), F, F + 1.05, "otBalu"); m.ring([...inset(slab, 0.27)].reverse(), F, F + 1.05, "otBalu");
  if (near(m)) {
    for (const a of [-13.2, -6.7, -2.3, 2.3, 6.7, 13.2]) for (const b of [-d - 0.1, d + 0.1]) m.column(a, b, 0.33, 0, F - 0.5, POSTS, { n: m.lod ? 6 : 12 }); for (const b of [-d - 0.1, d + 0.1]) m.box(0, b, w * 2, 0.36, F - 1.35, F - 0.55, "otDan");
    if (!m.lod) { for (const a of [-4.5, 0, 4.5]) for (const s of [-1, 1]) m.box(a + s * 1.72, 0.6, 0.5, 2.6, 0, 3.4, "otDan"); m.ring(inset(slab, 0.05), F + 1.02, F + 1.16, POSTS); m.pool(0, -8, 9, 0.6); m.pool(0, 8, 8, 0.5); m.wash([-w, -d - 0.05], [-6.8, -d - 0.05], 0.5, F - 0.6, "warm", { power: 0.25 }); m.wash([6.8, -d - 0.05], [w, -d - 0.05], 0.5, F - 0.6, "warm", { power: 0.25 }); m.box(0, -d - 1.5, 5, 0.18, F + 2.55, F + 3.65, INK); m.sign("어린이대공원", 0, -d - 1.6, F + 2.78, -90, 0.7, { ink: "#EDE6D2", glow: 0.8, most: 4.6, out: 0.05 }); }
  }
  // 위층과 팔작지붕
  m.base += F; hall(m, { w: 25.2, d: 8, nx: 9, ny: 3, foot: 0, tall: 2.9, bracket: 0.7, eave: 2.5, door: "danSash", rise: 4.2, n: 12 }); m.base -= F;
  if (!m.lod) court(m, -13.8, -14, 13.8, 14, "paving");
}
