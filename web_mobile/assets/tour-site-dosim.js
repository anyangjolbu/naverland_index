// 도심의 이름난 사무실 탑: 트윈시티 남산, KDB생명타워, 서울시티타워, 연세세브란스빌딩, LG서울역빌딩, 게이트웨이타워, 서소문빌딩 자리,
// 대신파이낸스센터, 하나금융그룹 명동사옥, 하나은행 본점, SC제일은행 본점, 스테이트타워 남산, 코리아나호텔, 외교부 청사
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다. 도심은 메모리가 빠듯해서 점을 아낀다.
import { rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, inset, long, mass, mix, plant, plot, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }, CAP = paint("#CBCECB", MADE.metal), INK = "#F2F4F4";
// 벽을 두른 띠: 고리를 d만큼 넓혀 low에서 high까지
const belt = (m, ring, d, low, high, skin = CAP) => m.prism(inset(ring, -d), low, high, skin, skin, { under: skin });

// ── 트윈시티 남산: 엇갈려 선 짙은 초록 유리 탑 둘, 지붕 위의 회색 살대 상자 ──
export function twinnamsan(m) {
  put(m, -1873.9, 4944.2, -3.23, 50, 70); level(m, -36, -22); const base = 12, S = rect(-27.9, -35.9, 13.4, -8.6), N = rect(-15.1, 2.7, 25, 36.7), L = rect(-9.5, -8.6, 13.4, 2.7);
  for (const [r, h] of [[S, 109.5], [N, 113.4]]) {
    m.plinth(r, "dsHall", 8); mass(m, r, 0, base, "dsHall", { roof: null }); mass(m, r, base, h, "dsTwin", { side: (i) => (i % 2 ? { skin: "dsTwinSide" } : null) }); m.solid(r, h);
    const [[a0, b0], , [a1, b1]] = r; m.box((a0 + a1) / 2 - 1, (b0 + b1) / 2, a1 - a0 - 9, b1 - b0 - 8, h - 1.1, h + 6.4, "dsLouver", { roof: "roof" });
    if (near(m)) { belt(m, r, 0.35, base - 0.5, base + 0.4); belt(m, r, 0.2, h - 0.5, h + 0.15); }
  }
  m.plinth(L, "dsHall", 8); mass(m, L, 0, 20, "dsHall", { roof: "deckRoof" }); m.solid(L, 20); if (m.lod) return;
  awning(m, S[3], S[0], 5, 5.4, { from: 0.25, to: 0.75, skin: STEEL, posts: 3, light: 1 }); m.sign("TWIN CITY", -28.2, -22.2, 7.6, 180, 1.8, { ink: INK, glow: 2.8, most: 12 }); m.spot([-23, -31, 116.8], "red", { size: 2.2, blink: 2.4 });
}

// ── KDB생명타워: 푸른 유리 잎 세 장이 몸을 감싸고, 잎의 윗변이 칼날처럼 비스듬히 솟는다 ──
export function kdblife(m) {
  put(m, -1864.5, 5029.8, 78.59, 40, 40); level(m, -8, 25); const base = 12, H = 124.05, R = [[17.9, 15.6], [8.6, 20.2], [-23.4, 20.2], [-20, 14], [-22.4, 8], [-16.4, -21.6], [-4.6, -22], [10.8, -19.2], [19.3, -16.4], [23.6, -9.8], [23.2, -0.1], [21.4, 8.4]];
  m.plinth(R, "dsHall", 9); mass(m, R, 0, base, "dsHall", { roof: null }); mass(m, R, base, H, "dsKdbIn", { lip: 0 }); m.solid(R, H);
  const rise = (low, high, n, flip) => (i) => { const t = (flip ? n - 1 - i : i) / (n - 1); return low + (high - low) * (1 - (1 - t) ** 1.7); };
  // 잎: 서쪽(남으로 갈수록 높다), 북쪽(서로 갈수록 높다), 동쪽(남으로 갈수록 높다)
  const W = [[17.6, 17.8], [9.4, 21.8], [1, 22.6], [-8, 22.8], [-17, 22.6], [-26, 22]], N = [[24.9, -9.4], [24.6, 0.2], [22.6, 9.4], [19.2, 17.8]], E = [[-21, -23.8], [-4.6, -23.6], [3.4, -22.4], [11.2, -20.6], [20.2, -17.6], [23.8, -12.4]];
  for (const [line, up] of [[W, rise(97, 137, 6)], [N, (i) => 126 + i * 3], [E, rise(100, 136, 6, true)]]) {
    m.bend(line, base, up, "dsKdb", { v: 0 }); m.bend(line, H - 0.2, (i) => Math.max(H, up(i)), CAP, { flip: true });
    if (near(m)) m.bend(line.map(([a, b]) => [a * 1.006, b * 1.006]), (i) => up(i) - 0.8, (i) => up(i) + 0.15, CAP);
    if (near(m)) for (const i of [0, line.length - 1]) { const [a, b] = line[i]; m.box(a, b, 0.5, 0.5, base, up(i) + 0.3, CAP); }
  }
  m.wall(W[5], R[2], base, 137, CAP); m.wall(R[5], E[0], base, 136, CAP);
  if (near(m)) m.lathe(1, 0, [[13, H], [13, H + 6.4], [0.01, H + 6.5, "roof"]], "dsLouver", { n: 14 }); if (m.lod) return;
  belt(m, R, 2.8, base - 0.6, base + 0.2); m.sign("KDB생명", -17.5, 22.8, 122.4, 90, 4.4, { ink: "#F1E3B4", glow: 3.2, most: 14 }); m.sign("KDB생명타워", -8, 23.2, 8.6, 90, 1.5, { ink: INK, glow: 2.6, most: 14 });
  awning(m, [2, 22.6], [-14, 22.6], 3.4, 5.2, { skin: STEEL, posts: 3, light: 1 }); m.spot([-25.6, 21.6, 138], "red", { size: 2.2, blink: 2.2 });
}

// ── 서울시티타워: 서울역 쪽으로 둥글게 내민 유리 배, 흰 액자를 두른 푸른 벽 ──
export function seoulcity(m) {
  put(m, -1758.7, 5327.6, 23.2, 50, 50); level(m, -34, 0); const base = 12, top = 102.2, H = 108.7, W = "dsWhite", G = "dsCity";
  const bay = [[-23.6, 12.7], [-25.4, 11.2], [-26.2, 8], [-26.2, 3], [-25.9, -0.6], [-23.9, -6.5], [-20.6, -12.5], [-16.5, -17.4], [-11, -20.9]], B = [[-19.2, 12.7], [-11, -19], [-7.8, -19.1], [-7.8, -26.3], [4.9, -28.1], [20.5, -17.6], [22.7, -13], [22.8, 15.4], [20, 21.5], [16, 22.7], [-19, 22.7]];
  const all = [B[10], ...bay, ...B.slice(1, 10)]; m.plinth(all, "dsHall", 9); m.ring(all, 0, base, "dsHall"); m.solid(all, top);
  m.bend(bay, base, top - 4, G, { v: 0 }); m.bend(bay, top - 4, top - 1.6, W); m.wall(B[0], bay[0], base, top - 1.6, W); m.wall(bay[8], B[1], base, top - 1.6, W); m.cap([B[0], ...bay, B[1]], top - 2.4, "roof");
  m.wall(B[0], B[1], top - 2.4, H, W); // 배 위로 솟은 몸
  for (const [i, skin] of [[1, W], [2, W], [3, W], [5, W], [6, "dsBlue"], [7, W], [8, W], [10, G]]) { m.wall(B[i], B[(i + 1) % 11], base, top, skin, { v: 0 }); m.wall(B[i], B[(i + 1) % 11], top, H, W); }
  for (const [i, s, e] of [[4, 0.06, 0.34], [9, 0.13, 0.87]]) { const p = B[i], q = B[i + 1], a = mix(p, q, s), b = mix(p, q, e); m.wall(p, a, base, top, W); m.wall(a, b, base, top, i === 4 ? "dsBlue" : G, { v: 0 }); m.wall(b, q, base, top, W); m.wall(p, q, top, H, W); }
  m.cap(B, H - (near(m) ? 1.4 : 0), "roof"); if (!near(m)) return;
  [...B].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 11], H - 1.4, H, CAP)); m.box(2, 2, 15, 26, H - 1.4, H + 4.4, W, { roof: "roofGreen" }); if (m.lod) return;
  belt(m, all, 0.4, base - 0.7, base + 0.3); m.sign("서울시티타워", -15.4, -3.2, H - 4.6, 195.5, 3.4, { ink: "#27405C", glow: 3, most: 24 }); awning(m, bay[4], bay[7], 4, 5.2, { skin: STEEL, light: 1 }); m.spot([20, 18, H + 1], "red", { size: 2, blink: 2.3 });
}

// ── 연세세브란스빌딩: 매끈한 푸른 유리 두 면과, 흰 띠를 층층이 두른 둥근 양끝 ──
export function sevbldg(m) {
  put(m, -1798.8, 5635.9, -50.57, 72, 39); level(m, 0, -26); const base = 12, top = 102.2, H = 105.4, W = "dsWhite";
  const E = [[33.4, -13.5], [35.3, -9.8], [36.4, -3.1], [36.5, 2.1], [36, 7.1], [34, 13.2]], V = [[-33.8, 13.4], [-35, 11], [-36.2, 5.8], [-36.8, -0.8], [-35.7, -8.6], [-33.9, -13.4]];
  const R = [[-25, -19.4], [25, -19.4], [27.5, -17.6], [27.7, -13.5], ...E, [27.8, 13.2], [27.5, 17.6], [25, 19.4], [-25, 19.4], [-27.5, 17.6], [-27.7, 13.4], ...V, [-27.8, -13.4], [-27.5, -17.6]], n = R.length, flat = [0, 12];
  m.plinth(R, "dsHall", 8); m.ring(R, 0, base, "dsHall"); m.solid(R, H); m.ring(R, base, top, "dsBand", (i) => (flat.includes(i) ? { skin: "dsBlue", v: 0 } : (i > 3 && i < 9) || (i > 15 && i < 21) ? null : { v: 0 }));
  for (const line of [E, V]) m.bend(line, base, top, "dsBand", { v: 0 }); m.ring(R, top, H, W, { blank: true }); m.cap(R, near(m) ? top + 0.4 : H, "roof"); if (!near(m)) return;
  [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % n], top + 0.4, H, CAP)); m.box(0, 0, 42, 9, top, H + 2.4, W, { roof: "roof" }); if (m.lod) return;
  for (let i = 0; i < 7; i++) m.box(-24 + i * 8, 0, 0.6, 38, H - 1, H - 0.2, CAP); belt(m, R, 0.35, base - 0.6, base + 0.3);
  m.sign("연세세브란스빌딩", 9, -19.4, top + 0.5, -90, 2.2, { ink: "#27405C", glow: 2.6, most: 24 }); m.sign("연세세브란스빌딩", -6, 19.4, top + 0.5, 90, 2.2, { ink: "#27405C", glow: 2.6, most: 24 });
  awning(m, R[0], R[1], 5, 5.6, { from: 0.32, to: 0.68, skin: STEEL, posts: 4, light: 1 }); m.spot([35, 0, H + 0.6], "red", { size: 2, blink: 2.4 });
}

// ── LG서울역빌딩: 뱃머리처럼 둥근 앞, 층마다 두른 흰 띠, 굵은 흰 기둥이 받친 로비 ──
export function lgstation(m) {
  put(m, -1691.6, 5288, -1.45, 60, 37); level(m, -20, -24); const base = 13.2, top = 95.2, H = 97.6, W = "dsWhite";
  const F = [[-23.2, 5.3], [-30.4, -0.3], [-32.4, -2.9], [-33, -5.9], [-31.3, -10], [-28.9, -11.6], [-21.7, -14.7], [-17.2, -16.2], [-7.5, -18.2], [0.2, -18.9], [10, -18.8], [22.8, -18.2]], back = [[23, -7.4], [28.2, -5.6], [28.2, 17.7], [-23.3, 17.7]], R = [...F, ...back], n = R.length;
  const I = [[-23.2, 3.4], [-26.4, -1.4], [-28, -5.4], [-26.6, -8.2], [-20.4, -11], [-6.8, -14.2], [10, -14.8], [22.9, -14.6]], O = F.map(([a, b]) => [a * 1.025, b * 1.045]); // 로비의 유리와, 그 위의 흰 테두리
  m.ring([I[7], ...back, I[0]], -9, base, W, (i) => (i < 5 ? {} : null)); m.solid(R, H); m.bend(I, near(m) ? -4 : 0, base, "dsHall");
  m.bend(F, base, top, "dsBand", { v: 0 }); m.bend(F, top, H, W); m.ring(R, base, top, "dsBand", (i) => (i < 11 ? null : i === 14 || i === 13 ? { skin: "dsBlue", v: 0 } : { v: 0 })); m.ring(R, top, H, W, (i) => (i < 11 ? null : {})); m.cap(R, near(m) ? H - 1.4 : H, "roof"); if (!near(m)) return;
  m.bend(O, base - 2.8, base + 0.2, CAP); const lip = [...O, ...[...I].reverse()]; m.cap(lip, base + 0.2, CAP); m.cap(lip, base - 2.8, WHITE, { down: true, dim: 0.35 });
  m.bend(F, H - 1.4, H, CAP, { flip: true }); [R[15], R[14], R[13], R[12], R[11]].forEach((p, i, r) => { if (i < 4) m.wall(p, r[i + 1], H - 1.4, H, CAP); }); plant(m, H - 1.4, [[4, 3, 26, 14, 5.6, W]]); if (m.lod) return;
  for (const [a, b] of [[-31, -6.2], [-27.4, -10.8], [-19.4, -14], [-9.6, -16.4], [0.6, -17.2], [10.6, -17.2], [20.8, -16.7]]) m.column(a, b, 0.85, -4, base - 2.8, CAP, { n: 8 });
  m.sign("LG", -27.5, -12.3, 90.6, -113, 4.4, { ink: "#E9ECEC", glow: 3.2, most: 8 }); m.sign("LG 서울역빌딩", -4, -19.3, base - 2.3, -96, 1.7, { ink: "#3A464C", glow: 2.4, most: 16 });
  const horn = [[0.5, -2], [0.9, 2.6], [2.2, 5], [4, 6.6]], bronze = paint("#66564A", MADE.metal); for (const p of [horn, [...horn].reverse()]) m.lathe(15, -26, p, bronze, { from: 170, to: 370, n: 8 }); // 앞마당의 나팔 모양 조각
  m.pool(-14, -20, 9, 1); m.pool(6, -21, 9, 1); m.spot([-30, -5, H + 0.8], "red", { size: 2, blink: 2.2 });
}

// ── 게이트웨이타워: 회백색 띠를 켜켜이 쌓은 여러모 탑. 가운데로 갈수록 높아진다 ──
export function gatewaytower(m) {
  put(m, -1804.9, 5232.5, 0.38, 60, 30); level(m, -34, -2); const S = "dsGate", base = 12, f = 3.75;
  const R = [[-31.9, -6.7], [-27.5, -10.4], [2.8, -10.4], [9.1, -15.1], [16.3, -14.9], [22.1, -9.1], [29.2, -8.3], [31.1, -6.6], [30.9, -1.9], [22.7, 6.1], [20, 6.1], [17.7, 8.3], [14.7, 8.7], [9.4, 13.8], [2.6, 18.1], [-3.6, 18], [-9.2, 13.7], [-10.7, 13.8], [-17.5, 7.5], [-24.2, 5.4], [-31.9, -1.8]];
  const M = [[-24.2, -10.4], [2.8, -10.4], [9.1, -15.1], [16.3, -14.9], [22.1, -9.1], [22.1, 6.1], [17.7, 8.3], [9.4, 13.8], [2.6, 18.1], [-3.6, 18], [-9.2, 13.7], [-17.5, 7.5], [-24.2, 5.4]], C = [[-10.7, -10.4], [2.8, -10.4], [9.1, -15.1], [12.6, -15], [12.6, 10.7], [2.6, 18.1], [-3.6, 18], [-10.7, 12.4]], h = [base + f * 17, base + f * 20, base + f * 23];
  m.plinth(R, "dsHall", 9); m.ring(R, 0, base, "dsHall"); m.ring(R, base, h[0], S, { v: 0 }); m.cap(R, h[0], "roof"); m.ring(M, h[0], h[1], S, { v: 0 }); m.cap(M, h[1], "roof"); m.ring(C, h[1], h[2], S, { v: 0 }); m.cap(C, h[2], "roof"); m.solid(R, h[0]); m.solid(M, h[1]); m.solid(C, h[2]); if (!near(m)) return;
  for (const [r, t] of [[R, h[0]], [M, h[1]], [C, h[2]]]) m.ring(inset(r, -0.12), t - 0.6, t + 0.9, "dsGateTop"); m.box(0, 2, 13, 12, h[2], h[2] + 4, "dsGateTop", { roof: "roof" }); if (m.lod) return;
  m.box(-0.5, 18.2, 1.6, 0.8, base, h[2] + 1.4, "dsGateTop"); belt(m, R, 0.4, base - 0.8, base + 0.3, paint("#B4B1A8", MADE.stone)); m.sign("GATEWAY TOWER", -7, -10.9, 8.4, -90, 1.7, { ink: INK, glow: 2.6, most: 16 }); awning(m, R[1], R[2], 4, 5.2, { from: 0.4, to: 0.9, skin: STEEL, light: 1 }); m.spot([0, 6, h[2] + 4.6], "red", { size: 2, blink: 2.5 });
}

// ── 서소문빌딩 자리: 옛 호암아트홀을 헐고 2030년까지 새 건물을 올리는 공사장. 흰 가림벽과 크레인 ──
const crane = (m, a, b, h, deg, jib) => { // 탑크레인: 마스트, 앞팔과 뒷팔, 추
  const Y = paint("#B8923A", MADE.metal), t = (deg * Math.PI) / 180, [c, s] = [Math.cos(t), Math.sin(t)], g = m.foot(a, b), at = (d) => [a + c * d, b + s * d], arm = (d, l, wide, low, high, skin) => m.box(...at(d), l, wide, low, high, skin, { turn: deg, under: skin });
  m.box(a, b, 1.9, 1.9, g - 1, g + h, "dsTruss", { roof: Y }); m.box(a, b, 6, 6, g - 1, g + 1.2, paint("#A7A59E", MADE.concrete)); arm(jib / 2 + 1, jib, 1.3, g + h, g + h + 1.5, "dsTruss"); arm(-7.5, 13, 1.5, g + h, g + h + 0.7, Y); arm(-12, 3, 2, g + h - 2.4, g + h, paint("#8D8B86", MADE.concrete)); arm(1.6, 1.8, 1.5, g + h - 2.4, g + h - 0.1, WHITE);
  if (m.lod) return;
  m.box(a, b, 1.1, 1.1, g + h, g + h + 7.5, Y); for (const d of [jib * 0.62, -12]) m.rod([a, b, g + h + 7.3], [...at(d), g + h + 1], 0.09, Y, { sides: 3 }); m.rod([...at(jib * 0.7), g + h], [...at(jib * 0.7), g + h * 0.45], 0.06, Y, { sides: 3 }); m.spot([...at(jib), g + h + 2], "red", { size: 1.8, blink: 2.2 });
};
export function seosomunsite(m) {
  put(m, -2031.7, 6130.6, 29.72, 20, 20); const Q = plot(m, [[-2101, 6167], [-2063, 6095], [-1975, 6126], [-2005, 6196]]);
  if (m.lod < 2) Q.forEach((p, i) => { const q = Q[(i + 1) % 4], n = Math.round(long(p, q) / 13); for (let k = 0; k < n; k++) { const a = mix(p, q, k / n), b = mix(p, q, (k + 1) / n), h = m.foot(...mix(a, b, 0.5)); m.wall(a, b, h - 1.6, h + 5.4, "dsHoard", { v: 0 }); m.wall(b, a, h - 1.6, h + 5.4, "dsHoard", { v: 0 }); m.fence(a, b, h - 3, h + 5.4); } });
  const [e, f] = plot(m, [[-2052, 6146], [-2003, 6152]]); crane(m, ...e, 52, 24, 44); crane(m, ...f, 42, 200, 38); if (!near(m)) return;
  for (const [x, y, w, d, t, h, skin] of [[-2065, 6117, 24, 6, -62, 8.7, "dsCabin"], [-2004, 6176, 18, 6, -67, 5.8, "dsCabin"], [-2030, 6124, 7, 3.4, 40, 2.6, paint("#B5762F", MADE.metal)], [-2040, 6168, 7, 3.4, -20, 2.6, paint("#9C9A92", MADE.metal)]]) { const [[a, b]] = plot(m, [[x, y]]), g = m.foot(a, b); m.box(a, b, w, d, g - 1, g + h, skin, { turn: t - 29.72, roof: CAP }); }
  if (m.lod) return; const [[a, b]] = plot(m, [[-2030, 6124]]), g = m.foot(a, b); m.rod([a, b, g + 1], [a + 1.5, b, g + 21], 0.45, paint("#7C7A74", MADE.metal), { sides: 4 }); // 말뚝을 박는 차
  const p = mix(Q[0], Q[1], 0.5), k = m.foot(...p); m.sign("서소문빌딩 재개발", p[0] - 0.3, p[1], k + 1.4, 180, 2.2, { ink: "#38536E", glow: 1.4, most: 26 });
}

// ── 대신파이낸스센터: 네모난 유리를 모눈처럼 짠 푸른 상자, 꼭대기 두 층은 하늘이 비치는 격자 ──
export function daishin343(m) {
  put(m, -617.7, 6520.3, 3.1, 57, 35); level(m, 0, -25); const base = 12, top = 111.36, H = 119.64, R = rect(-28.7, -17.6, 28.7, 17.6);
  m.plinth(R, "dsHall", 8); mass(m, R, 0, base, "dsHall", { roof: null }); mass(m, R, base, top, "dsGrid", { roof: "roof", lip: 0 }); m.ring(R, top, H, "dsGridTop"); m.solid(R, H); if (!near(m)) { m.cap(R, H, "roof"); return; }
  [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], top, H, "dsGridTop")); plant(m, top, [[-6, 3, 30, 14, 5.4, "dsLouver"]]); if (m.lod) return;
  belt(m, R, 0.35, base - 0.5, base + 0.4, STEEL); belt(m, R, 0.12, top - 0.2, top + 0.2, STEEL); for (const p of R) m.box(...p, 0.5, 0.5, base, H, STEEL);
  m.sign("대신증권", 17.2, -17.7, top + 2.6, -90, 4.2, { ink: INK, glow: 3.4, most: 20 }); m.sign("대신증권", 28.8, 6.4, top + 2.6, 0, 4.2, { ink: INK, glow: 3.4, most: 20 });
  awning(m, R[0], R[1], 5, 5.4, { from: 0.3, to: 0.7, skin: STEEL, light: 1 }); m.wash([-28.7, -17.8], [28.7, -17.8], 0, 12, "warm", { power: 0.25 }); m.spot([28, 17, H + 0.8], "red", { size: 2.2, blink: 2.4 });
}

// ── 하나금융그룹 명동사옥(옛 외환은행 본점): 분홍 화강석 탑. 북쪽과 동쪽에만 띠창이 층층이 나고, 앞채 모서리에 전광판이 감긴다 ──
export function hanamyeong(m) {
  put(m, -805, 6575.4, 0.52, 80, 50); level(m, -10, 32); const S = "dsKebWall", G = "dsKeb", base = 8.4, top = 87.15, H = 92.3, low = 17, T = rect(-1.5, -16.2, 48, 15.4);
  const P = [[-38.4, -16.4], [-35.2, -25.9], [-9.1, -26.2], [-6.4, -16.2], [-1.5, -16.2], [-1.5, 25.4], [-30.6, 25.6], [-35.4, 23.4], [-38, 18.6]];
  m.plinth(T, S, 9); m.plinth(P, S, 9); m.ring(T, 0, H, S, (i) => (i === 1 || i === 2 ? null : {})); m.solid(T, H); m.solid(P, low);
  for (const [p, q, d] of [[T[1], T[2], 3.8], [T[2], T[3], 3.75]]) { const l = long(p, q), a = mix(p, q, d / l), b = mix(p, q, 1 - d / l); m.wall(p, a, 0, H, S); m.wall(b, q, 0, H, S); m.wall(a, b, 0, base, "dsHall"); m.wall(a, b, base, top, G, { v: 0 }); m.wall(a, b, top, H, S); }
  m.cap(T, H - (near(m) ? 1.4 : 0), "roofGreen"); m.cap(P, low - (near(m) ? 0.9 : 0), "deckRoof");
  P.forEach((p, i) => { const q = P[(i + 1) % 9], glass = [0, 1, 5, 8].includes(i); m.wall(p, q, 0, 12.2, glass ? "dsKebHall" : S); m.wall(p, q, 12.2, low, S); }); if (!near(m)) return;
  for (const [r, h, t] of [[T, H, 1.4], [P, low, 0.9]]) [...r].reverse().forEach((p, i, x) => m.wall(p, x[(i + 1) % x.length], h - t, h, S)); m.box(12, 0, 18, 20, H - 1.4, H + 3.6, S, { roof: "roofGreen" });
  const corner = [[-28.4, 26.5], [-31, 26.5], [-36.1, 24.1], [-38.9, 18.8], [-39, 16.4]]; m.bend(corner, 8, 16.6, "led"); m.bend(corner, 16.6, low + 1, S); m.bend(corner, 7.4, 8, CAP); if (m.lod) return; // 앞채 모서리의 전광판
  m.wall([-1.6, 25.6], [-28.4, 25.8], 13, 14.4, "led"); m.wall([-38.7, 16.4], [-38.8, -14], 13, 14.4, "led"); m.wall([-28.4, 26.5], [-28.4, 25.6], 7.4, low + 1, S); m.wall([-38.2, 16.4], [-39, 16.4], 7.4, low + 1, S); // 환율이 흐르던 띠 전광판
  m.sign("하나금융그룹", 24, 15.5, H - 3.6, 90, 2.6, { ink: "#2F7F74", glow: 3, most: 24 }); m.sign("하나은행", -16, 25.7, 14.9, 90, 1.6, { ink: "#EDEFEA", glow: 2.8, most: 12 }); awning(m, [34, 15.4], [14, 15.4], 4.5, 5, { skin: paint("#4A423E", MADE.metal), posts: 4, light: 1 }); m.spot([46, -14, H + 0.8], "red", { size: 2, blink: 2.3 });
}

// ── 하나은행 본점: 뱃머리처럼 둥근 모서리의 푸른 유리 탑, 꼭대기의 활 모양 틀, 청록 테를 두른 큰 전광판 ──
export function hanahq(m) {
  put(m, -1072.6, 6673.6, 1.96, 43, 41); level(m, 2, -30); const base = 12, top = 100.2, H = 104.4, G = "dsHana", K = "dsHanaTop";
  const F = [[-19.5, -18.6], [2.7, -19.9], [9.7, -21.3], [15.3, -20.8], [19.1, -18.8], [21, -15.6], [21.6, -10], [21.9, 0.3]], R = [[-21.6, -16.4], ...F, [19.4, 0.4], [20.8, 20.1], [-20.1, 20.1]], n = R.length;
  m.plinth(R, "dsHall", 8); m.ring(R, 0, base, "dsHall"); m.solid(R, H); m.ring(R, base, H, G, (i) => (i > 1 && i < 8 ? null : { v: 0 })); m.bend(F.slice(1), base, H, G, { v: 0 }); m.cap(R, H - (near(m) ? 3 : 0), "roof");
  // 꼭대기의 활: 둥근 모서리에서 가장 높다
  const arch = [104.6, 106.4, 108.6, 110, 110.6, 110.2, 108.6, 105.6]; m.bend(F, H, (i) => arch[i], K); m.bend(F, H - 3, (i) => arch[i], K, { flip: true });
  // 하나 캔버스: 모서리를 감싼 전광판. 왼쪽 위가 둥근 청록 테를 둘렀다
  const teal = paint("#3C9C90", 0.2), L = [[-0.6, -20.9], [1.2, -21.3], [4.4, -21.8], [9.7, -22.6], [15.8, -22.1], [20.2, -19.8], [22.4, -16], [23.1, -10], [23.3, -1.6]], U = [49, 57, 61.6, 63, 63, 63, 63, 63, 62.4], V = [48, 55, 59.4, 61, 61, 61, 61, 61, 60.4];
  m.bend(L, 16, (i) => U[i], teal); m.bend([[0.7, -21.35], [1.7, -21.6], [4.5, -22], [9.7, -22.8], [15.9, -22.3], [20.4, -19.9], [22.6, -16.1], [23.3, -10], [23.45, -2.7]], 21, (i) => V[i], "led"); if (!near(m)) return;
  const B = [[21.9, -1.6], [21, -15.6], [19.1, -18.8], [15.3, -20.8], [9.7, -21.3]]; m.wall([-0.6, -19.6], L[0], 16, 49, teal); m.wall(L[8], B[0], 16, 62.4, teal); m.cap([...L.slice(3), ...B], 62.9, teal); m.cap([...L, ...B, [-0.6, -19.8]], 16, teal, { down: true });
  R.slice(8).concat([R[0], R[1]]).reverse().forEach((p, i, r) => { if (i + 1 < r.length) m.wall(p, r[i + 1], H - 3, H, CAP); }); plant(m, H - 3, [[-4, 4, 20, 16, 6, "dsLouver"]]); if (m.lod) return;
  m.wall([-21.75, -16.4], [-19.6, -18.75], base, H + 1.6, CAP); belt(m, R, 0.4, base - 0.6, base + 0.2); const O = [[-18, -26.6], [4, -27], [15.5, -25.8], [24.5, -21.6], [31.5, -15], [37, -7.4], [40, 2]], I = [[36, 3], [32.6, -5.4], [27.6, -12.4], [21.8, -18], [14, -21.9], [4, -22.9], [-18, -22.5]], Z = [...O, ...I]; // 앞마당을 활처럼 감싸는 낮은 유리 회랑
  m.prism(Z, 4.2, 5, CAP, "deckRoof", { under: WHITE }); m.bend(O.map(([a, b]) => [a * 0.98, b * 0.98]), -0.4, 4.2, "hallGlass", { v: 0 }); m.bend(I.map(([a, b]) => [a * 1.012, b * 1.012]), -0.4, 4.2, "hallGlass", { v: 0 }); m.wall(I[6], O[0], -4, 4.2, CAP); m.wall(O[6], I[0], -4, 4.2, CAP); m.bend(O, -5, 0, "dsWhite", { blank: true }); m.bend(I, -5, 0, "dsWhite", { blank: true }); m.solid(Z, 5);
  for (const [a, b] of [[31, 10], [36, 14], [30, 19], [27, -3]]) m.tree(a, b, 6.5, 0);
  m.sign("하나은행", -9.4, -19.4, H - 3.2, -93, 2.9, { ink: INK, glow: 3.4, most: 16 }); m.sign("하나은행", 21.9, -6, H - 3.2, 2, 2.9, { ink: INK, glow: 3.4, most: 16 }); m.pool(28, 0, 14, 1); m.spot([19, -18, 111.4], "red", { size: 2, blink: 2.2 });
}

// ── SC제일은행 본점: 크림색 벽에 청록 유리 띠를 세로로 그은 탑, 여덟모로 깎은 앞채와 비스듬한 유리 온실 ──
export function scfirst(m) {
  put(m, -1024.5, 7191.1, -2.13, 59, 35); level(m, -10, -58); const S = "dsScWall", base = 4, top = base + 3.7 * 24, H = 98.7, T = rect(-29.6, -17.3, 29.6, 17.4), low = 17.5;
  m.plinth(T, S, 6); m.solid(T, H); T.forEach((p, i) => { const q = T[(i + 1) % 4]; if (i % 2) m.wall(p, q, 0, H, S); else { m.wall(p, q, 0, base, S); m.wall(p, q, base, top, "dsSc", { v: 0 }); m.wall(p, q, top, H, S); } }); m.cap(T, H - (near(m) ? 1.4 : 0), "roofGreen");
  // 앞채: 남쪽의 검은 유리, 동남쪽의 유리 온실
  const P = [[-33.3, -17.4], [-33.1, -44.2], [-23.4, -54.3], [-4.6, -54.7], [6, -44], [6, -17.4]], X = [6, -44], Y = [25.7, -24.4], Z = [25.5, -17.4]; m.plinth(P, S, 6); m.solid([...P.slice(0, 5), Y, Z], 10); m.solid(P, low);
  P.slice(0, 5).forEach((p, i) => m.wall(p, P[i + 1], 0, low, S)); m.wall([-29.6, -17.35], P[0], 0, low, S); m.cap(P, low - (near(m) ? 1 : 0), "deckRoof"); m.wall(X, Y, -4, 9.6, "dsScGlass"); m.wall(Y, Z, -4, 9.6, "dsScGlass", { highB: 12.4 }); m.plate([[...X, 9.6], [...Y, 9.6], [6, -17.4, 16.4]], "dsScGlass"); m.plate([[...Y, 9.6], [...Z, 12.4], [6, -17.4, 16.4]], "dsScGlass");
  if (!near(m)) return;
  for (const [r, h] of [[T, H], [P, low]]) [...r].reverse().forEach((p, i, x) => { if (h === H || i > 0) m.wall(p, x[(i + 1) % x.length], h - 1.4, h, S); });
  const D = "dsScGlass", out = (p, q, s, e, l, h) => m.wall(mix(p, q, s), mix(p, q, e), l, h, D); // 벽보다 조금 앞의 유리
  out([-23.4, -54.38], [-4.6, -54.78], 0.05, 1, 0.4, 12.4); out([-33.18, -44.3], [-23.46, -54.38], 0.62, 1, 0.4, 12.4); out([-4.55, -54.78], [6.05, -44.05], 0, 0.34, 0.4, 12.4);
  for (const [p, q] of [[[29.68, -17.3], [29.68, 17.4]], [[-29.68, 17.4], [-29.68, -17.3]]]) { out(p, q, 0.38, 0.62, 12, 84); out(p, q, 0.43, 0.57, 84, 88.6); out(p, q, 0.16, 0.185, 10, 90); out(p, q, 0.815, 0.84, 10, 90); }
  plant(m, H - 1.4, [[0, 1, 34, 10, 5, "dsLouver"]]); m.box(4, -40, 12, 1.6, low - 1, low + 8.4, S, { turn: 45 }); m.wall([0.7, -45.2], [8.1, -37.8], low + 0.8, low + 7.8, "led"); if (m.lod) return; // 앞채 위의 전광판
  m.sign("Standard Chartered", 16.4, -17.45, H - 4.6, -90, 2.5, { ink: "#38749C", glow: 3, most: 30 }); m.sign("SC제일은행", -14, -54.75, 14, -91, 1.9, { ink: "#38749C", glow: 2.8, most: 16 }); awning(m, X, Y, 4, 4.6, { from: 0.3, to: 0.7, skin: STEEL, light: 1 }); m.pool(-14, -60, 12, 1); for (const [a, b, t] of [[-27, -56, 6], [-19, -60, 7], [-8, -60, 6.5], [3, -55, 6]]) m.tree(a, b, t, 3); m.spot([28, 16, H + 0.8], "red", { size: 2, blink: 2.4 });
}

// ── 스테이트타워 남산: 층마다 가는 은빛 줄이 지나는 검은 유리 상자, 옅은 초록으로 빛나는 유리 머리 ──
export function statenamsan(m) {
  put(m, -978.8, 5981.4, 4.93, 50, 35); level(m, -6, 27); const base = 12, top = 95, H = 107, R = [[-24.3, -7.3], [-20.5, -22.4], [0.9, -15.3], [23.7, -16.8], [25.3, 17.4], [-22.4, 17.4]];
  m.plinth(R, "dsHall", 8); mass(m, R, 0, base, "dsHall", { roof: null }); mass(m, R, base, top, "dsState", { roof: null }); m.ring(R, top, H, "dsStateTop"); m.solid(R, H); m.cap(R, H - (near(m) ? 4 : 0), "roof"); if (!near(m)) return;
  [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 6], H - 4, H, "dsStateTop")); plant(m, H - 4, [[2, 2, 24, 14, 3.4, "dsLouver"]]);
  for (const [p, q] of [[[-9.6, 17.5], [-11.2, 17.5]], [[24.75, 0], [24.88, 2.6]]]) { m.wall(p, q, base, H - 2, paint("#1C2124", MADE.glass)); if (!m.lod) for (const e of [p, q]) m.box(...e, 0.35, 0.35, base, H, STEEL); } // 세로로 파인 금
  if (m.lod) return;
  belt(m, R, 0.35, base - 0.5, base + 0.4, STEEL); belt(m, R, 0.3, top - 0.3, top + 0.3, STEEL); m.ring(inset(R, -0.15), H - 0.5, H + 0.2, STEEL);
  m.sign("STATE TOWER NAMSAN", 4, 17.8, 8.6, 90, 1.5, { ink: INK, glow: 2.6, most: 22 }); awning(m, R[4], R[5], 5, 5.4, { from: 0.3, to: 0.62, skin: STEEL, posts: 3, light: 1 }); m.spot([24, 16, H + 0.8], "red", { size: 2.2, blink: 2.3 });
}

// ── 코리아나호텔: 세종대로를 비추는 검은 거울 같은 긴 면, 한 줄로 그은 비스듬한 금, 흰 옆벽의 푸른 띠 ──
export function koreana(m) {
  put(m, -1536.5, 6869.5, 89.72, 61, 28); level(m, 0, -22); const base = 12, top = 90.2, H = 94.6, S = "dsWhite", K = "dsKorea", R = [[-27.5, -13.2], [34.1, -13.2], [33.6, 6.8], [4.9, 6], [4.7, 16.3], [-27.6, 16.3]];
  m.plinth(R, "dsHall", 8); m.ring(R, 0, base, "dsHall"); m.solid(R, H); m.ring(R, base, top, K, (i) => (i === 5 || i === 1 ? { skin: S, blank: true } : { v: 0 })); m.ring(R, top, H, S, (i) => (i === 0 ? { skin: K, blank: true } : {})); m.cap(R, H - (near(m) ? 1.4 : 0), "roofGreen"); if (!near(m)) return;
  [...R].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 6], H - 1.4, H, S)); m.wall([-27.7, 3.2], [-27.7, 0.4], base, 79, "dsKoreaBlue"); m.wall([34.2, -3], [34.05, -0.2], base, 79, "dsKoreaBlue");
  const B = -13.32, ink = paint("#17191B", MADE.glass); m.plate([[-24.9, B, 83.4], [19.6, B, 78.2], [15.6, B, 81.6], [-24.9, B, 84.1]], ink); m.plate([[-25.2, B, 83.4], [-24.6, B, 83.4], [-24.6, B, H - 2.6], [-25.2, B, H - 2.6]], ink); m.box(-27.2, -13.1, 0.9, 0.7, 0, H + 0.1, S); m.box(33.9, -13.1, 0.7, 0.7, 0, H + 0.1, S); // 비스듬한 금과 흰 테
  m.box(14, -3, 30, 12, H - 1.4, H + 3.4, S, { roof: "roofGreen" }); if (m.lod) return;
  belt(m, R, 0.35, base - 0.6, base + 0.3); m.sign("KOREANA", -27.7, 5.4, 88, 180, 3.4, { ink: "#7D6A45", glow: 3, most: 20 }); m.sign("HOTEL", -27.7, 7.6, 84.2, 180, 3.4, { ink: "#7D6A45", glow: 3, most: 14 }); awning(m, R[0], R[1], 4.5, 5.2, { from: 0.34, to: 0.62, skin: STEEL, posts: 3, light: 1 }); m.spot([32, 4, H + 0.8], "red", { size: 2, blink: 2.5 });
}

// ── 외교부 청사(정부서울청사 별관): 네모난 창을 모눈처럼 뚫은 회백색 돌벽, 모서리의 청록 유리, 밖으로 내민 두 층 머리 ──
export function mofa(m) {
  put(m, -1679.9, 7460, 1.47, 43, 43); level(m, 34, 0); const f = 4.65, top = f * 16, H = 91.6, R = rect(-21.3, -21.2, 21.5, 21.3), I = inset(R, 1), C = inset(R, -0.7), S = "dsMofa", W = "dsMofaWall", G = "dsMofaGlass";
  m.plinth(R, W, 9); m.ring(I, 0, top, G, { v: 0 }); m.solid(R, H);
  R.forEach((p, i) => { const q = R[(i + 1) % 4], u = I[i], v = I[(i + 1) % 4], a = mix(p, q, 0.068), b = mix(p, q, 0.932), c = mix(u, v, 0.045), d = mix(u, v, 0.955); m.wall(a, b, 0, top, S, { v: 0 }); if (near(m)) { m.wall(c, a, 0, top, W); m.wall(b, d, 0, top, W); } });
  // 머리: 낮은 창 한 층, 높은 창 한 층
  m.ring(C, top, top + f, S, { v: 0 }); m.ring(C, top + f, H, "dsMofaTop", { v: 0 }); m.cap(C, H - (near(m) ? 1.6 : 0), "roofGreen"); if (!near(m)) return;
  m.cap(C, top, W, { down: true, dim: 0.35 }); [...C].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % 4], H - 1.6, H, W)); plant(m, H - 1.6, [[0, 0, 14, 26, 4, "dsMofaWall"], [-15, 0, 8, 22, 2.6, "dsLouver"], [15, 0, 8, 22, 2.6, "dsLouver"]]);
  C.forEach((p, i) => { const q = C[(i + 1) % 4], r = R[i], s = R[(i + 1) % 4], d = ([a, b]) => [a * 1.004, b * 1.004]; if (i % 2 === 0 && m.lod) return; m.wall(d(mix(p, q, 0.38)), d(mix(p, q, 0.62)), top + 0.6, H - 1.8, G); m.wall(d(mix(r, s, 0.38)), d(mix(r, s, 0.62)), 0, f * 3.4, G); }); // 한가운데의 유리
  if (m.lod) return;
  m.sign("외교부", 22.4, 13.4, H - 3.1, 0, 2.2, { ink: INK, glow: 3, most: 12 }); m.sign("외교부", 21.8, 0, 6.6, 0, 1.7, { ink: INK, glow: 2.6, most: 12 }); awning(m, R[1], R[2], 5, 5.2, { from: 0.34, to: 0.66, skin: STEEL, posts: 4, light: 1 });
}
