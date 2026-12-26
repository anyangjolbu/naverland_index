// 강남, 서초, 송파, 강동의 큰 건물: 가락시장과 가락몰, 삼성E&A, 강동경희대병원과 강동아트센터, 올림픽파크텔, 잠실과 강남대로와 테헤란로의 탑들
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 항공사진에 비친 벽과 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, helipad, inset, mass, roll, rounded, sheet } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, PALE = paint("#D4D3CC", MADE.metal), GREY = paint("#8B908F", MADE.metal);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 문 앞의 땅에 맞춘다

// ── 가락시장: 톱니처럼 늘어선 환기창과 청록색 옥상, 둥근 비닐 지붕의 경매장 ──
// 지붕 위로 솟은 긴 환기창. bays [[a0, a1], ...]마다 rows의 줄을 놓는다
const vents = (m, bays, rows, h, tall, skin) => { if (near(m)) for (const b of rows) for (const [p, q] of bays) m.box((p + q) / 2, b, q - p, 2.6, h, h + tall, skin); };
// 둥근 지붕이 나란한 경매장
function sheds(m, a0, a1, n, b0, b1, skin, blue = n) {
  const R = rect(a0, b0, a1, b1), w = (a1 - a0) / n; m.ring(R, -2, 0, GREY); m.ring(R, 0, 6.4, "gdCurtain"); m.solid(R, 8);
  if (!near(m)) { m.cap(R, 8, skin); return; }
  for (let i = 0; i < n; i++) m.vault([a0 + w * (i + 0.5), b0 - 0.6], [a0 + w * (i + 0.5), b1 + 0.6], w, 6.4, 3, i < blue ? skin : "gdVaultBlue", { n: m.lod ? 4 : 6, ends: m.lod ? null : "gdTin" });
}
// 큰 경매장 한 채: 트인 아래층, 간판이 도는 띠, 평평한 지붕
function hall(m, R, h, band, roof) { m.ring(R, -5, 0, GREY); m.ring(R, 0, 4.8, "gdStall"); m.ring(inset(R, -0.9), 4.8, h, band); m.cap(inset(R, -0.9), 4.8, GREY, { down: true, dim: 0.35 }); m.cap(inset(R, -0.9), h, roof); m.solid(R, h); }

export function gdgarak(m) {
  put(m, 10498.7, -1387.4, 21.5); level(m, 0, -112); const H = 9, W = 217;
  hall(m, rect(-W, -98.5, W, 98.5), H, "gdFascia", "gdHallRoof");
  [[-W, -103, "gdTeal"], [-103, 6, "gdMoss"], [6, 112, "gdMint"], [112, W, "gdTeal"]].forEach(([p, q, s]) => m.box((p + q) / 2, -3, q - p, 19, H, H + 2.6, GREY, { roof: s }));
  m.cap(rect(-108, 85, W, 98), H + 0.12, "gdTeal"); m.cap(rect(192, 26, W, 85), H + 0.12, "gdTeal");
  const bays = [[-206, -118], [-103, -8], [8, 103], [118, 188]];
  vents(m, bays, [15, 27, 39, 51, 63, 75], H, 2.2, "gdVent"); vents(m, [[-206, -118], [-103, -8], [8, 103], [118, 206]], [-85, -73, -61, -49, -37, -25], H, 2.2, "gdVent");
  sheds(m, -219, 221, 40, 176, 208, "gdVault"); sheds(m, -219, -92, 11, 133, 165, "gdVault"); sheds(m, -70, -6, 7, 133, 165, "gdVault"); sheds(m, 6.5, 220, 20, 133, 165, "gdVault"); sheds(m, -216, 215, 36, -173, -123, "gdVault", 31);
  // 남쪽의 직판 시장: 가운데가 솟은 긴 두 동과 낮은 점포 줄
  for (const [p, q] of [[-205, -5], [5, 205]]) {
    const R = rect(p, -231, q, -197); m.ring(R, -2, 4.4, "gdStall"); m.ring(inset(R, 4), 4.4, 6.6, GREY); m.cap(inset(R, 4), 6.6, "gdMoss"); m.solid(R, 6.6); m.box((p + q) / 2, -214, q - p - 6, 11, 6.6, 8.6, GREY, { roof: "gdPink" });
    m.plate([[p, -231, 4.4], [q, -231, 4.4], [q - 4, -227, 6.6], [p + 4, -227, 6.6]], "gdTin"); m.plate([[q, -197, 4.4], [p, -197, 4.4], [p + 4, -201, 6.6], [q - 4, -201, 6.6]], "gdTin"); m.plate([[q, -231, 4.4], [q, -197, 4.4], [q - 4, -201, 6.6], [q - 4, -227, 6.6]], "gdTin"); m.plate([[p, -197, 4.4], [p, -231, 4.4], [p + 4, -227, 6.6], [p + 4, -201, 6.6]], "gdTin");
  }
  const B = "gdBlueTin", G = "gdMoss", rows = [[-204, -196, -150, -188, B], [-144, -196, -66, -188, B], [-60, -196, -14, -189, B], [4, -196, 60, -188, B], [67, -196, 145, -188, B], [150, -196, 207, -188, B], [-206, -239, -151, -232, G], [-143, -238, -67, -232, B], [-60, -238, -12, -232, G], [67, -238, 144, -232, G], [150, -238, 208, -232, G], [-196, -273, -149, -254, G], [-141, -273, -77, -253, B], [-69, -273, -5, -254, G], [5, -273, 59, -254, B], [67, -271, 141, -255, G], [149, -274, 195, -255, G], [200, -276, 216, -248, G], [216, -197, 221, -154, G]];
  for (const [p, q, r, s, t] of rows) { m.box((p + r) / 2, (q + s) / 2, r - p, s - q, -2, 5, "gdStall", { roof: t }); m.solid(rect(p, q, r, s), 5); }
  if (m.lod) return;
  m.sign("가락시장", 20, 99.6, 5.8, 90, 2.4, { ink: "#F4F2E6", glow: 1.6, most: 20 }); m.sign("가락과일시장", -218, 40, 5.6, 180, 2.4, { ink: "#F4F2E6", glow: 1.6, most: 24 });
  for (let a = -200; a < 210; a += 40) m.pool(a, -103, 9, 0.8);
}

// 수산시장: 같은 꼴에 회색 지붕, 남쪽에 초록 옥상 주차장
export function gdfish(m) {
  put(m, 10141.2, -1496.1, 21.5); level(m, 0, -75); const H = 9; hall(m, rect(-106.5, -68.5, 106.5, 68.5), H, "gdFasciaBlue", "gdHallRoof");
  m.box(0, 0, 213, 12, H, H + 2, GREY, { roof: "gdHallRoof" }); vents(m, [[-98, -7], [7, 98]], [14, 24, 34, 44, 54, -14, -24, -34, -44, -54], H, 1.9, "gdVentGrey");
  const P = rect(-88, -132, 105, -82); m.ring(P, -4, 0, GREY); m.ring(P, 0, 9.6, "gdDeck"); m.cap(P, 9, "gdParking"); m.solid(P, 9.6); if (m.lod) return;
  m.box(-80, -88, 9, 8, 9, 12, "gdDeck", { roof: "roof" }); m.box(96, -126, 9, 8, 9, 12, "gdDeck", { roof: "roof" }); m.sign("가락수산시장", 107.6, 0, 5.6, 0, 2.4, { ink: "#F4F2E6", glow: 1.8, most: 24 });
  for (let b = -50; b < 60; b += 34) m.pool(111, b, 9, 0.8);
}

// 가락몰: 물결치는 옥상 정원의 판매동, 길가의 하얀 조개껍질 네 채와 그 사이의 둥근 마당
const wave = [[12.2, -119.9], [14.4, -112], [18, -103], [25, -92.5], [32, -82], [36, -72.5], [37.2, -63.5], [35, -53.8], [29, -44], [23.4, -35.8], [20.3, -26], [19.2, -15], [20.6, -5], [24.8, 6], [27.8, 17], [27.4, 32], [24.5, 50], [20.6, 72], [16.6, 95], [14.6, 105.5], [12, 108.4]];
const POD = [[31.1, 121.6], [31.5, 114.4], [36.5, 100.9], [43.2, 92.8], [51.6, 87], [56.1, 87.3], [60.2, 92.6], [57.7, 103.4], [55.2, 114.3], [52.7, 125.1], [50.2, 135.9], [45.5, 139.5], [40.3, 137.5], [34.9, 130.2]];
// 고리의 자리마다 바깥 방향을 붙인다
const noses = (r) => { const n = r.length, all = r.map((p, i) => { const q = r[(i + n - 1) % n], t = r[(i + 1) % n], l = Math.hypot(t[0] - q[0], t[1] - q[1]) || 1; return [...p, (t[1] - q[1]) / l, (q[0] - t[0]) / l]; }); return [...all, all[0]]; };
const soft = (r) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length]; return [[0.75 * p[0] + 0.25 * q[0], 0.75 * p[1] + 0.25 * q[1]], [0.25 * p[0] + 0.75 * q[0], 0.25 * p[1] + 0.75 * q[1]]]; }); // 모서리를 한 번 깎는다
function shell(m, ring, h, deep = 1) {
  if (!m.lod) ring = soft(ring); const e = noses(ring); m.bend(ring, -3, 0, GREY, { closed: true }); m.bend(ring, 0, 4.2, "gdMallGlass", { closed: true }); m.solid(ring, h);
  const rows = roll(e, [[-0.8, 3.8], [-1, 5], [-0.9, h - 5 * deep], [0.4, h - 2.2 * deep], [2.8, h - 0.7 * deep], [6, h]]); sheet(m, near(m) ? rows : [rows[0], rows[3], rows[5]], "gdShell", { closed: true }); m.cap(rows[5].slice(0, -1).map(([a, b]) => [a, b]), h, "gdShell");
}
// 둥근 마당을 두른 처마
function halo(m, a, b, r, k, wide, h) {
  const n = m.lod ? 16 : 28, at = (d) => arc(a, b, r + d, 0, 360, n, r * k + d); if (!near(m)) return;
  const [o, i] = [at(0), at(-wide)]; m.bend(o, h - 0.7, h, PALE); m.bend(i, h - 0.7, h, PALE, { flip: true }); sheet(m, [o.map((p) => [...p, h]), i.map((p) => [...p, h])], "gdRib"); sheet(m, [i.map((p) => [...p, h - 0.7]), o.map((p) => [...p, h - 0.7])], PALE, { dim: 0.3 });
  if (!m.lod) for (let j = 0; j < n; j += 4) { const [x, y] = at(-wide + 0.5)[j]; m.column(x, y, 0.16, 0, h - 0.7, PALE, { n: 6 }); }
}
export function gdmall(m) {
  put(m, 10787, -1415.3, 21.5); level(m, 48, 60); const H = 15.6, S = [[-28.4, 108.2], [-26.7, -76.4], [-5.3, -76.7], [-6.1, -120], ...wave];
  m.ring(S.slice(0, 4).concat([wave[0]]), -4, 0, GREY, (i) => (i < 4 ? {} : null)); m.ring(S.slice(0, 4).concat([wave[0]]), 0, H, "gdMallWall", (i) => (i < 4 ? {} : null)); m.bend(wave, -4, 0, GREY); m.bend(wave, 0, H, "gdMallGlass"); m.wall(wave[wave.length - 1], S[0], -4, H, "gdMallWall"); m.cap(S, H, "gdTerrace"); m.solid(S, H);
  // 서쪽의 설비 띠와 하얀 차양, 옥상의 유리 상자들
  m.cap([[-28, 107], [-26.4, -76], [-9, -76], [-9, 107]], H + 0.1, "roof"); const back = wave.map(([a, b]) => [a - 3.4, b]), foot = wave.map(([a, b], i) => { const t = noses(wave)[i], k = i && i < wave.length - 1 ? 3.6 : 1; return [a + t[2] * k, b + t[3] * k]; }), low = (b) => 9.8 + 2.6 * Math.cos((b + 63) / 28);
  sheet(m, [foot.map(([a, b]) => [a, b, low(b)]), back.map(([a, b]) => [a, b, H + 0.8])], "gdRib"); sheet(m, [foot.map(([a, b]) => [a, b, low(b) - 0.6]), foot.map(([a, b]) => [a, b, low(b)])], PALE); if (m.lod < 1) sheet(m, [wave.map(([a, b]) => [a, b, low(b) + 1]), foot.map(([a, b]) => [a, b, low(b) - 0.6])], PALE, { dim: 0.3 });
  for (const [da, db] of [[0, 0], [22.6, -85.4], [45.3, -172.2]]) shell(m, POD.map(([a, b]) => [a + da, b + db]), 14.5);
  shell(m, rounded(-4, -151, 56, -129, 9, 4).slice(0, -1).map(([a, b]) => [a, b]), 16); // 남쪽의 긴 집
  halo(m, 47.6, 67, 9, 1.95, 3.4, 8.6); halo(m, 64, -21, 14.6, 1.7, 3.6, 8.6); halo(m, 76, -117, 13, 1, 4, 7.6); if (!near(m)) return;
  m.box(-32, 8, 6.4, 134, 10.4, 11.2, PALE, { under: PALE }); for (let i = 0; i < 8; i++) m.box(1.5, 78 - i * 19, 8, 5.4, H, H + 3.4, i % 3 ? "gdMallGlass" : "gdMallWall", { roof: PALE }); for (const b of [52, 0, -52]) m.box(-18, b, 15, 8, H, H + 3.6, "gdMallWall", { roof: PALE }); m.box(-18, 26, 12, 32, H, H + 2.2, "louver"); m.box(-18, -26, 12, 32, H, H + 2.2, "louver");
  if (m.lod) return; for (let b = -60; b < 76; b += 16) m.column(-34, b, 0.2, 0, 10.4, PALE, { n: 6 });
  m.sign("가락몰", 60.4, 20, 7, 14, 2.6, { ink: "#C8502E", glow: 2.4, most: 12 }); m.sign("가락몰", 24.4, 36, 12.6, 0, 2.2, { ink: "#F4F2E6", glow: 2.4, most: 12 }); for (const [a, b] of [[36, 0], [45, -50], [36, 86], [60, -70]]) m.pool(a, b, 10, 0.9);
}

// 가락몰 업무동: 둥근 모서리의 두 동이 비껴 서서 가운데에서 만난다. 옥상은 테만 남긴 하늘 마당
export function gdgaraktower(m) {
  put(m, 10735, -1246, 21.5); level(m, 24, 0); const L = [[-32, 26.9], [-33, -39.7], [-5.5, -39.5], [-5.7, -29.9], [-2.3, -23], [3.6, -18.1], [26.6, -16.1], [11.6, 39.1]];
  m.ring(L, -4, 0, GREY); mass(m, L, 0, 15, "gdMallWall", { roof: "deckRoof" }); m.solid(L, 15);
  const bar = (a, b, w, d, turn, h) => { const t = (turn * Math.PI) / 180, [c, s] = [Math.cos(t), Math.sin(t)], n = m.lod ? 3 : 6, ring = (k, r) => rounded(-w / 2 - k, -d / 2 - k, w / 2 + k, d / 2 + k, r + k, n).slice(0, -1).map(([p, q]) => [a + p * c - q * s, b + p * s + q * c]), R = ring(0, 6); m.bend(R, 0, h - 7, "gdFinTower", { closed: true }); m.bend(R, h - 7, h, "gdCrown", { closed: true }); m.cap(R, h - 4.6, "gdDeckBrown"); m.solid(R, h); if (!near(m)) return; const I = ring(-1.1, 6); m.bend(I, h - 4.6, h, PALE, { closed: true, flip: true }); sheet(m, [R, I].map((r) => [...r, r[0]].map((p) => [...p, h])), PALE); };
  bar(-12, -4.5, 13.4, 45, 0, 88); bar(11.3, 6.4, 14, 46, 15.5, 92); m.box(-1, 1, 14, 20, 0, 90, "gdCore", { roof: "roof" }); if (m.lod) return;
  m.box(-1, 1, 8, 10, 90, 93, "louver"); m.sign("가락몰", 18.2, 8.3, 80, 15.5, 4.4, { ink: "#F4F2E6", glow: 2.6, most: 16 }); awning(m, [-5.5, -39], [-5.7, -30], 4, 4.6, { skin: PALE, light: 0.8 });
}

// ── 삼성E&A 글로벌엔지니어링센터: 빛선반을 두른 두 사무동과 사이의 유리 아트리움, 숲을 얹은 기단 ──
export function gdsamsungea(m) {
  put(m, 16005.9, 4713.1, 13.85); level(m, -28, 60); const F = "gdShelf", K = "gdDarkStone", W = [[-73, -37], [-39.4, -45], [-39.4, 35], [-73, 37]], H = 66, E = rect(-13, 4, 77, 27);
  const P = [[-39.4, -50], [-17, -50.4], [-5, -48.4], [17, -42], [56.4, -27.5], [69.3, -18.9], [86, -10], [79, -8], [90, 38], [77, 44.6], [63.3, 45.6], [39.1, 42.5], [-18.3, 30.2], [-39.4, 30]]; m.ring(P, -12, 0, "gdDarkBase"); m.ring(P, 0, 13, K); m.cap(P, 13, "lawn"); m.solid(P, 13);
  m.ring(W, -12, 0, K); mass(m, W, 0, H, F, { roof: "deckRoof", side: (i) => (i % 2 ? null : { skin: "gdGecEnd" }) }); m.solid(W, H); m.ring(E, -2, 13, K); mass(m, E, 13, 57, F, { roof: "lawn", side: (i) => (i % 2 ? { skin: "gdGecEnd" } : null) }); m.solid(E, 57);
  // 서쪽 동의 긴 벽은 양끝에서 날개처럼 더 뻗고, 꼭대기에서 보로 묶인다
  for (const [a, s, t] of [[-73.5, -42.4, 45], [-38.9, -51, 44]]) m.box(a, (s + t) / 2, 1.2, t - s, -10, H + 3.6, "gdFrame"); m.box(-56.2, 43.6, 35, 1.2, H, H + 3.6, "gdFrame"); m.wall([-73.5, -42], [-38.9, -50.6], H + 0.6, H + 3.6, "gdFrame"); m.wall([-38.9, -50.4], [-73.5, -41.8], H + 0.6, H + 3.6, "gdFrame");
  // 아트리움: 청록 유리 지붕 가운데에 하얀 둥근 천창
  const T = rect(-38.4, -13, -13, 28); m.ring(T, 13, 52, "gdAtrium"); m.cap(T, 52, "gdSkylight"); m.solid(T, 52); m.vault([-38.3, 7], [-13, 7], 13, 52, 3.6, "gdRib", { n: m.lod ? 4 : 8 });
  // 동쪽 동의 옥상: 헬기장 상자, 가운데 벽돌빛 옥탑, 동쪽 끝 덩어리, 북쪽의 하늘 정원
  m.box(-3.4, 14, 19, 20, 57, 70, "gdFrame", { roof: PALE }); m.box(34, 13, 56, 9, 57, 62, "gdGecEnd", { roof: "deckRoof" }); m.box(68, 16, 17, 19, 57, 67, "gdGecEnd", { roof: "deckRoof" });
  m.lathe(3, -28, [[14, 13], [14, 19.4], [14.8, 19.4], [14.8, 20.6]], "gdMallGlass", { n: m.lod ? 12 : 28, squash: 1.18 }); m.cap(circle(3, -28, 14.8, m.lod ? 12 : 28, 17.4), 20.6, PALE);
  if (!near(m)) return;
  m.box(-56, 5, 9, 62, H - 1, H + 4.4, PALE, { roof: "gdGecRoof" }); for (const a of [-68.5, -44]) for (const b of [-26, -8, 10, 26]) m.box(a, b, 5.4, 11, H - 1, H + 2.2, "gdVentGrey", { roof: "gdGecRoof" });
  for (let i = 0; i < 12; i++) m.box(83.6 + i * 0.35, -4 + i * 4.2, 9, 0.8, 11, 12.6, "gdFrame"); // 동쪽 끝의 보 줄
  m.lathe(113, 12, [[15.4, -4], [15.4, 5.6], [16, 5.6], [16, 6.4]], "gdMallGlass", { n: 28, squash: 1.2 }); m.cap(circle(113, 12, 16, 28, 19.2), 6.4, "lawn"); m.solid(circle(113, 12, 15.4, 16, 18.4), 6.4); const o = arc(113, 12, 22, 190, 400, 22, 25), n = arc(113, 12, 17, 190, 400, 22, 20); sheet(m, [o.map((p) => [...p, 4.6]), n.map((p) => [...p, 5.4])], "gdRib"); // 잔디를 얹은 둥근 별관
  if (m.lod) return;
  m.wall([-30, 30.1], [-37, 30.1], 0, 4.4, "door"); awning(m, [-18, 30.2], [-38, 30], 13, 5.6, { skin: PALE, under: PALE, posts: 4, light: 1 }); const ring = arc(-3.4, 14, 6, 0, 360, 24); sheet(m, [ring.map((p) => [...p, 70.1]), arc(-3.4, 14, 5.2, 0, 360, 24).map((p) => [...p, 70.1])], GREY);
  for (const [a, b, t] of [[-30, -40, 9], [-24, -30, 8], [-32, -26, 9], [-20, -42, 8], [30, -18, 9], [44, -10, 8], [54, 36, 7], [30, 34, 7], [72, 36, 7]]) m.tree(a, b, t, 3, 13); for (const [a, b] of [[12, 22], [22, 22], [34, 22], [46, 22], [10, 6.4], [40, 6.4]]) m.tree(a, b, 5, 4, 57);
  m.sign("삼성E&A", 10, 36.4, 8.4, 102, 3, { ink: "#EEF0EE", glow: 2.8, most: 18 }); m.spot([-3.4, 14, 73], "red", { size: 1.8, blink: 2.4 });
}

// ── 강동경희대학교병원: 회색 판에 작은 창을 줄지어 낸 병동, 하얀 테를 띄운 헬기장, 서쪽의 유리 로비 ──
export function gdkyunghee(m) {
  put(m, 14449.2, 5243.2, -3.33); level(m, -52, -10); const S = "gdWard", P = [[-27.3, -43.3], [-1.3, -43.3], [-1.3, -40.5], [3.7, -40.6], [3.7, -49], [29.3, -48.9], [29.3, 47.5], [2, 47.5], [-14.9, 41], [-27.3, 35.5]], N = rect(-46.1, 13.8, 12, 29.5), M = rect(-25, -8, 10, 13.8);
  m.ring(P, -14, 0, "gdWardBase"); mass(m, P, 0, 21, "gdWardLow", { roof: "deckRoof" }); m.solid(P, 21); m.ring(N, -14, 0, "gdWardBase"); mass(m, N, 0, 62, S, { roof: "deckRoof", side: (i) => (i % 2 ? { skin: "gdWardEnd" } : null) }); m.solid(N, 62); mass(m, M, 21, 56, S, { roof: "deckRoof", side: (i) => (i === 2 ? { skin: "gdWardBase" } : null) }); m.solid(M, 56);
  m.box(-6, 9, 15, 15, 56, 66, "gdWardBase", { roof: "roof" }); const q = rect(-17, -2, 5, 20), i = inset(q, 4); m.ring(q, 67, 69, PALE); m.cap(q, 69, PALE, { holes: [[...i].reverse()] }); // 띄운 네모 테
  for (let k = 0; k < 2; k++) m.box(-20 + k * 21, 29.7, 3.4, 0.5, 0, 62.6, "gdWardDark"); // 북쪽 벽을 가르는 어두운 줄
  const G = rect(-38, -34, -27.3, 13.8); m.ring(G, -14, 0, "gdWardBase"); m.ring(G, 0, 8.4, "gdLobby", (e) => (e === 1 ? null : {})); m.plate([[-39, -35, 8.4], [-27.3, -35, 11.4], [-27.3, 13.8, 11.4], [-39, 13.8, 8.4]], "gdSkylight"); m.wall([-38, -34], [-27.3, -34], 8.4, 8.4, PALE, { highB: 11.2 }); m.solid(G, 8.4); if (!near(m)) return;
  m.ring(q.map((p) => p).reverse(), 67, 69, PALE); m.ring(i, 67, 69, PALE); m.ring([...i].reverse(), 67, 69, PALE); m.cap(q, 67, PALE, { down: true, dim: 0.3 }); m.cap(i, 67.4, "roofGreen"); for (const [a, b] of [[-15, 0], [3, 0], [3, 18], [-15, 18]]) m.box(a, b, 1.2, 1.2, 56, 67, PALE);
  m.box(-34, 21, 18, 10, 61, 65, "gdVentGrey", { roof: "gdGecRoof" }); m.box(5, 21, 8, 9, 61, 65, "gdWardBase", { roof: "roof" }); m.box(17, -31, 19, 19, 21, 25, "gdWardBase", { roof: "gdDeckBrown" }); m.box(20, 0, 14, 22, 20, 24, "gdVentGrey", { roof: "gdGecRoof" }); m.cap(rect(-25, -40, -4, -10), 20.05, "gdDeckBrown");
  if (m.lod) return; awning(m, [-38, 0], [-38, -18], 8, 5, { skin: PALE, under: PALE, posts: 3, light: 1 });
  m.box(-46.2, 21.6, 0.5, 15.4, 53.4, 60.6, PALE); m.sign("강동경희대학교병원", -46.5, 21.6, 56.1, 180, 1.7, { ink: "#1F4E86", glow: 2.8, most: 14.4 }); m.sign("강동경희대학교병원", -27.4, -20, 14.85, 180, 1.6, { ink: "#1F4E86", glow: 2.8, most: 24 });
}

// ── 강동아트센터: 잔디 마당을 ㄷ자로 두른 잿빛 긴 덩어리와, 비스듬히 앉은 큰 공연장 ──
export function gdarts(m) {
  put(m, 14430.9, 4982.4, -2.95); level(m, -10, -24); const Z = "gdZinc", G = "gdArtsGlass", w = (u, v) => [29.4 + 0.472 * u - 0.882 * v, -34.7 + 0.882 * u + 0.472 * v], big = (u0, v0, u1, v1) => [w(u0, v0), w(u1, v0), w(u1, v1), w(u0, v1)], roof = "gdZincRoof";
  // 서쪽의 긴 몸: 남쪽 끝은 뱃머리처럼 뾰족하고, 아래가 비어 떠 보인다
  const L = [[-47.4, -79.7], [-26.8, -66.9], [-26.7, -55.2], [-40.8, -46.7], [-40.2, -17], [-13.3, -15], [-2, -8], [-6, 2], [-27, 3], [-28, 28.8], [-42.4, 28.8], [-47.4, 5.8]]; m.ring(inset(L, 1.2), -9, 4.2, G); m.ring(L, 4.2, 12, Z); m.cap(L, 4.2, PALE, { down: true, dim: 0.35 }); m.cap(L, 12, roof); m.solid(L, 12);
  // 북동쪽으로 비껴 뻗은 가는 몸과 마당 위 정원
  const D = [[-6, 2], [-2, -8], [5, -2], [17, 24], [16.4, 49.6], [11.8, 52.1]]; m.ring(D, -9, 11, Z); m.cap(D, 11, roof); m.solid(D, 11); const Y = [[-28, 3], [-6, 2], [-0.1, 28.8], [-28, 28.8]]; m.ring(Y, -9, 5.4, "gdZincDark"); m.cap(Y, 5.2, "lawn"); m.solid(Y, 5.4);
  // 큰 공연장: 앞은 낮고 무대 위가 높다. 북쪽은 낮은 뒷방
  const A = big(0, 0, 37, 36.6), B = big(37, 3, 63, 36.6), C = [w(62, 3), w(62, 0), [50.7, 25], [52.3, 28.1], [15.5, 47.7], [8, 30], w(37, 36.6)]; m.ring(A, -9, 0, "gdZincDark"); mass(m, A, 0, 16.4, Z, { roof: "gdHallTop", side: (i) => (i === 3 ? { skin: "gdArtsFront" } : null) }); m.solid(A, 16.4); m.ring(B, -9, 24, Z); m.cap(B, 23, "gdHallTop"); m.ring([...B].reverse(), 23, 24, Z); m.solid(B, 24); m.ring(C, -9, 8, "gdZincDark"); m.cap(C, 8, roof); m.solid(C, 8);
  if (!near(m)) return; const S = (r, h) => { m.plate(r.map(([a, b], i) => [a, b, h + (i === 1 || i === 2 ? 1.6 : 0.2)]), "asanSolar"); m.wall(r[1], r[2], h, h + 1.6, PALE); };
  for (const u of [40, 47.5, 55]) S(big(u, 6, u + 4.6, 34), 23.2); S(big(1.5, 2, 9.5, 35), 15.5); for (const u of [18, 24.5]) S(big(u, 7, u + 4.4, 32), 15.5); for (const b of [5, 17]) S([[-44, b], [-30, b], [-30, b + 7], [-44, b + 7]].map((p, i, r) => r[(i + 1) % 4]).reverse(), 12);
  m.box(-47.8, -49, 2.6, 9, 4.6, 13, "gdZincDark"); if (m.lod) return;
  m.sign("강동아트센터", -47.6, -24, 7.2, 180, 2.4, { ink: "#F2EFE6", glow: 2.8, most: 20 }); m.sign("강동아트센터", ...w(-0.2, 18.3), 12, -118.2 + 90 + 0, 1.8, { ink: "#F2EFE6", glow: 2.8, most: 16 });
  for (const [a, b] of [[-36, -22], [-18, -20], [6, -26], [22, -36]]) m.pool(a, b, 9, 0.9); for (const [a, b, t] of [[-22, 10, 5], [-14, 22, 5], [-9, 12, 4.5], [-24, 24, 5]]) m.tree(a, b, t, 4, 5.3);
}

// ── 서울올림픽파크텔: 어깨를 맞댄 두 원통 탑, 반달 모양 끝을 가진 초록 옥상의 아래층 ──
export function gdparktel(m) {
  put(m, 10819.2, 1770.4, 62.91); level(m, -46, 12); const n = m.lod > 1 ? 12 : m.lod ? 20 : 40, H = 68, P = [[-44, -20], [-36, -21], [-21.5, -18.5], [27, -17.6], [35.9, -15.2], [40.8, -11.9], [46.9, -3.7], [48.5, 0.7], [47.4, 10.7], [42.1, 17.7], [34.4, 22.3], [13.4, 22.7], [-1.5, 19], [-22.3, 13.5], [-34.1, 12], [-38, 7.5], [-43.6, 2.5], [-47, -4]];
  m.ring(P, -8, 0, "gdParkBase"); mass(m, P, 0, 12.6, "gdParkLow", { roof: "gdMint" }); m.solid(P, 12.6);
  for (const a of [6.8, -12.4]) { m.lathe(a, 13, [[10.6, -8], [10.6, 0]], "gdParkBase", { n }); m.lathe(a, 13, [[10.6, 0], [10.6, H - 4.4]], "gdParkTower", { n }); m.lathe(a, 13, [[11, H - 4.4], [11, H]], "gdParkCrown", { n }); m.cap(circle(a, 13, 11, n), H - 1.4, "gdMint"); m.solid(circle(a, 13, 10.6, 14), H); if (near(m)) { m.lathe(a, 13, [[10.5, H], [10.5, H - 1.4]], "gdParkCrown", { n }); m.lathe(a, 13, [[11, H], [10.5, H]], PALE, { n }); m.lathe(a, 13, [[11, H - 4.4], [10.6, H - 4.4]].reverse(), PALE, { n }); } m.lathe(a, 13, [[6.2, H - 1.4], [6.2, H + 5.4]], "gdParkCrown", { n: Math.min(n, 24) }); m.cap(circle(a, 13, 6.2, Math.min(n, 24)), H + 5.4, "roof"); }
  m.box(-2.8, 13, 12, 14, 0, H + 1, "gdParkBase", { roof: "roof" }); m.box(-2.8, 13, 15, 6, H + 1, H + 7, PALE, { roof: "roof" });
  for (const b of [-14.8, -24.6]) { m.lathe(-48.8, b, [[5.2, -8], [5.2, 8.2]], "gdParkBase", { n: Math.min(n, 24) }); m.cap(circle(-48.8, b, 5.2, Math.min(n, 24)), 7.8, "gdMint"); m.solid(circle(-48.8, b, 5.2, 12), 8.2); }
  if (!near(m)) return; for (let i = 0; i < 9; i++) m.box(1 + i * 2.6, -8, 0.5, 17, 13.4, 14.2, PALE); m.box(26, -11, 9, 9, 12, 16, "gdParkBase", { roof: "roof" }); if (m.lod) return;
  for (const [a, b] of [[-36.4, 10.2], [-41, 5], [-45.6, 0]]) { m.lathe(a, b, [[3, -6], [3, 0]], "gdParkBase", { n: 12 }); m.lathe(a, b, [[3, 0], [3, 13]], "gdParkLow", { n: 12 }); m.cap(circle(a, b, 3, 12), 13, "gdMint"); } awning(m, [-24, 14], [-33, 12.6], 7, 5, { skin: PALE, under: PALE, posts: 2, light: 1 });
  m.sign("올림픽파크텔", -2.8, 16.1, H + 2.6, 90, 2.7, { ink: "#2F4A7A", glow: 2.8, most: 15 }); m.sign("OLYMPIC PARKTEL", 26, 22.6, 7.9, 90, 1.25, { ink: "#F2EFE6", glow: 2.4, most: 22 });
}

// 유리 벽을 끊어 가는 가는 흰 띠
const belts = (m, ring, heights, skin = PALE, thick = 0.45, grow = 0.3) => { const o = inset(ring, -grow); for (const h of heights) { m.ring(o, h, h + thick, skin); if (!m.lod) m.cap(o, h, skin, { down: true, dim: 0.3 }); } };

// ── 잠실시그마타워: 상앗빛 돌과 청록 유리, 앞으로 부른 검은 유리 벽, 옥상 밖으로 내민 네모 헬기장 ──
export function gdsigma(m) {
  put(m, 9583.2, 916.5, 23.16); level(m, 0, -19); const H = 106, I = "gdSigIvory", W = "gdSigWall", G = "gdSigGlass", T = [[-26.6, -7], [1, -7], [16, -7], [16, -3.5], [20.5, -3.5], [20.5, -7], [30, -7], [33.9, -2], [33.6, 12.5], [20.9, 13.2], [14.3, 9.8], [14.5, 3.1], [-2.6, 2.3], [-2, 14.7], [-9.9, 14.4], [-18.8, 22], [-33.1, 8.3], [-26.6, 2.4]];
  m.ring(T, -12, 0, I); mass(m, T, 0, H, W, { roof: "deckRoof", side: (i) => (i === 1 || i === 11 ? { skin: G } : i > 1 && i < 5 ? { skin: "gdCore" } : i === 5 || i === 6 ? { skin: "gdSigBalcony" } : null) }); m.solid(T, H);
  m.bend(arc(-9, -7, 5.4, 180, 360, m.lod ? 5 : 10), 34, H - 3, W); m.cap(arc(-9, -7, 5.4, 180, 360, m.lod ? 5 : 10), H - 3, I); // 둥글게 내민 창
  // 앞의 낮은 덩어리: 상앗빛 액자 안에서 검은 유리가 앞으로 부른다
  const L = rect(-26.9, -14, 29.6, -7), n = m.lod ? 6 : 14, c = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [-19 + 41 * t, -14.1 - 4.2 * Math.sin(Math.PI * t)]; }); m.ring(L, -12, 0, I); m.ring(L, 0, 34, I, (i) => (i === 2 ? null : {})); m.cap(L, 34, I); m.solid(L, 34);
  m.bend(c, 5, 28.5, "gdSigDark"); m.cap(c, 28.5, I); m.cap(c, 5, I, { down: true, dim: 0.3 }); m.box(1.4, -11, 58.4, 9.4, 30.6, 34.6, "gdSigCornice", { roof: I });
  m.box(-16, 8, 15, 15, H, H + 8, I); m.box(-17, 8, 26, 27, H + 8, H + 9.4, "gdGecRoof", { under: GREY }); m.box(17, 1, 11, 8, H, H + 7, PALE, { roof: "roof" }); if (!near(m)) return;
  helipad(m, -17, 8, H + 9.5, 9, "gdGecRoof"); for (let i = 0; i < 6; i++) m.box(0.4 + i * 2.2, -1, 0.5, 12, H + 3.4, H + 4.2, PALE); if (m.lod) return;
  m.wall([-6, -14.05], [9, -14.05], 0, 4.6, "door"); awning(m, [-9, -14], [12, -14], 4, 4.8, { skin: PALE, under: PALE }); m.sign("시그마타워", 1.4, -15.8, 32.1, -90, 2.2, { ink: "#3A3530", glow: 2.6, most: 16 }); m.spot([-17, 8, H + 10], "red", { size: 2, blink: 2.4 });
}

// ── 한국루터회관: 가는 가로줄이 촘촘한 푸른 유리의 좁은 앞면과 옥상 앞쪽의 헬기장 ──
export function gdluther(m) {
  put(m, 9625.8, 987.7, 25.73); level(m, 0, -26); const H = 101, G = "gdLutherGlass", T = [[-12.4, -19.3], [-7.1, -18.8], [-7.1, -22.4], [9.7, -22.2], [11.7, -21.6], [11.7, 21.5], [-11.1, 22.6]];
  m.ring(T, -9, 0, "gdLutherStone"); mass(m, T, 0, H, G, { roof: "deckRoof", side: (i) => (i === 4 ? { skin: "gdLutherBlue" } : i > 4 || i < 2 ? { skin: "gdLutherStone" } : null) }); m.solid(T, H);
  m.box(1.3, -11.6, 21, 20.6, H + 3.2, H + 4.4, "gdGecRoof", { under: GREY }); m.box(1, -10, 12, 12, H, H + 3.2, GREY); m.box(0, 11, 17, 17, H, H + 6.4, PALE, { roof: "roof" }); if (!near(m)) return;
  helipad(m, 1.3, -11.6, H + 4.5, 7.6, "gdGecRoof"); m.box(-3, 12, 6, 8, H + 6.4, H + 9.6, "gdVentGrey", { roof: "roof" }); m.box(1.3, -22.4, 17.4, 0.7, 7.4, 10.2, PALE); if (m.lod) return;
  m.wall([-4, -22.45], [7, -22.3], 0, 5, "door"); awning(m, [-7, -22.4], [9.7, -22.2], 3.4, 5.2, { skin: PALE, under: PALE }); m.sign("한국루터회관", 1.3, -22.8, 7.95, -90, 1.7, { ink: "#2A3E5C", glow: 2.8, most: 14 }); m.spot([1.3, -11.6, H + 5], "red", { size: 1.8, blink: 2.4 });
}

// ── 한국광고문화회관: 칼날처럼 비어져 나온 검푸른 유리 벽과, 탑에서 낮은 지붕을 타고 땅까지 내려오는 잿빛 띠 ──
export function gdadcenter(m) {
  put(m, 9327.8, 1065.3, 114.01); level(m, 0, -19); const H = 88, G = "gdAdGlass", R = "gdAdRibbon", T = [[-2.4, -9.8], [17.2, -9.1], [24.7, -12.5], [30.3, -11.3], [34, -8.6], [37.8, -5.9], [47.4, 4], [48.9, 7.9], [48.9, 12.2], [-2.4, 12.2]], L = [[-39.6, -15.4], [-2.2, -14.9], [-2.4, 12.2], [-40.3, 12.2]];
  m.ring(T, -9, 0, R); mass(m, T, 0, H, G, { roof: "lawn" }); m.solid(T, H); m.ring(L, -9, 0, R); mass(m, L, 0, 29, G, { roof: "lawn", side: (i) => (i === 3 ? { skin: "gdAdSlot" } : i === 1 ? null : null) }); m.solid(L, 29);
  const F = [[24.7, -12.5], [44.6, -7.6], [44.4, -6.9], [34, -8]]; m.prism(F, -9, H + 2.6, G, PALE); m.solid(F, H); // 북쪽 끝을 지나 뻗은 칼날
  // 띠: 땅에서 올라와 낮은 지붕 앞을 지나 탑 모서리를 타고 오른다
  m.box(-39.4, -16, 2.4, 3, -9, 31.6, R); m.box(-20.6, -16, 40, 3, 29, 31.6, R); m.box(-1.8, -13, 2.6, 8, 29, H + 3, R); m.box(-1.8, 1, 2.6, 24, H, H + 3, R); if (!near(m)) return;
  belts(m, T.slice(0, 9).concat([[-2.4, 12.2]]), [12, 27, 42, 57, 72]); m.box(16, 3, 22, 10, H - 1, H + 4.6, PALE, { roof: "roof" }); if (m.lod) return;
  m.wall([-24, -15.3], [-12, -15.1], 0, 5, "door"); awning(m, [-27, -15.4], [-9, -15.1], 4, 5.2, { skin: PALE, under: PALE }); m.sign("한국광고문화회관", -19, -17.5, 29.45, -90, 1.7, { ink: "#26323C", glow: 2.6, most: 22 }); for (const a of [-32, -24, -14]) m.tree(a, 4, 4.5, 3, 28.6);
}

// ── 롯데백화점 강남점: 창 없는 크림빛 벽과 모서리의 청록 유리 탑, 길 건너의 별관 ──
export function gdlotte(m) {
  put(m, 5230.9, -1036.7, 22.05); level(m, -12, -29); const H = 40, C = "gdLotteCream", B = [[-26, -25], [38.4, -23.9], [38.7, 10.8], [44.1, 18.7], [44.1, 23.3], [-9.5, 23], [-9.5, 26.9], [-35.6, 26.9], [-36.4, -14], [-26, -14]], K = [[-37, -26.6], [-25.4, -25.8], [-25.4, -13], [-36.8, -13]];
  m.ring(B, -8, 0, C); m.ring(B, 0, 10, "gdLotteLow"); m.ring(B, 10, 12, PALE); mass(m, B, 12, H, C, { roof: "gdGecRoof", side: (i) => (i === 7 || i === 6 ? { skin: "gdLotteBeige" } : null) }); m.solid(B, H);
  m.ring(K, -8, 0, C); mass(m, K, 0, H + 3, "gdSigGlass", { roof: "gdGecRoof" }); m.solid(K, H + 3);
  // 별관: 베이지 테두리 안에 유리, 옥상은 주차장
  const X = [[50.2, -25.6], [104.4, -25.6], [104.4, 20.4], [50.2, 20.6]]; m.ring(X, -8, 7, "gdLotteBeige"); mass(m, X, 7, 40, "gdLotteBeige", { roof: "gdParking", side: (i) => (i === 1 ? { skin: "gdSigGlass" } : null) }); m.solid(X, 40); m.box(47, -4, 7, 9, 26, 31, "gdSigGlass", { roof: PALE, under: PALE }); if (!near(m)) return;
  m.box(77.3, -25.8, 42, 0.5, 14, 34, "gdSigGlass"); m.box(-14, 14, 24, 14, H - 1, H + 6, PALE, { roof: "roof" }); m.box(22, 12, 16, 12, H - 1, H + 5, "gdLotteBeige", { roof: "roof" }); m.box(20, -6, 28, 16, H - 0.9, H, "lawn"); m.box(58, 12, 11, 11, 39, 45, "gdLotteBeige", { roof: "roof" }); if (m.lod) return;
  for (const [a, b] of [[8, -10], [14, -4], [24, -10], [30, -3]]) m.tree(a, b, 5, 4, H); awning(m, [-24, -25], [6, -24.5], 4, 10, { skin: PALE, under: PALE, light: 1 });
  m.sign("LOTTE", 6, -24.7, 31, -90, 5.4, { ink: "#8E2A2E", glow: 3, most: 26 }); m.sign("롯데백화점", 6, -24.7, 24.6, -90, 2.7, { ink: "#8E2A2E", glow: 3, most: 20 });
}

// ── 한국지식재산센터: 상앗빛 가로띠 사이로 가운데가 검은 유리로 파이고, 꼭대기에 흰 띠를 두른 탑 ──
export function gdkipo(m) {
  put(m, 3436.8, -692.4, 21.24); level(m, 0, -26); const H = 85, W = "gdIpBand", S = "gdIpStone", T = [[-21.6, -22], [-5, -22], [-5, -19.4], [4.4, -19.4], [4.4, -22], [18.4, -22], [18.9, 19.4], [-21.4, 19.6]], N = rect(18.7, 10.8, 26.2, 26.2);
  m.ring(T, -9, 0, S); m.ring(T, 0, 7.6, "gdLobby"); mass(m, T, 7.6, H - 7, W, { roof: PALE, side: (i) => (i > 0 && i < 4 ? { skin: "gdCore" } : null) }); m.solid(T, H);
  const C = [[-22, -22.5], [18.9, -22.5], [19.3, 19.8], [-21.8, 20]]; m.ring(C, H - 7, H + 1.6, "gdIpCrown", (i) => (i ? null : { skin: S })); m.cap(C, H - 7, S, { down: true, dim: 0.3 }); m.cap(C, H + 0.4, "deckRoof"); m.ring(N, -9, H + 4, S); m.cap(N, H + 4, "roof"); m.solid(N, H);
  m.box(-1, 12, 30, 8, H, H + 6, PALE, { roof: "roof" }); m.box(-14, 2, 6, 14, H, H + 5, PALE, { roof: "roof" }); if (!near(m)) return;
  m.ring([...C].reverse(), H + 0.4, H + 1.6, S); m.box(4, -7, 18, 18, H + 0.3, H + 1.3, GREY); helipad(m, 4, -7, H + 1.4, 8); for (let i = 0; i < 5; i++) m.box(19.4, -20.6 + i * 3.4, 1.8, 0.5, 8, H - 7, S, { turn: -38 }); if (m.lod) return; // 동남 모서리의 톱니 볕가리개
  m.wall([-4, -19.45], [3.6, -19.45], 0, 5, "door"); awning(m, [-7, -22], [6.4, -22], 3.6, 5.4, { skin: PALE, under: PALE }); m.sign("한국지식재산센터", -1.5, -22.6, H - 4.4, -90, 3.2, { ink: "#2C4C6E", glow: 2.8, most: 30 });
}

// ── 서울인터내셔널타워: 하얀 격자에 깊게 파인 창이 고르게 늘어선 네모 탑 ──
export function gdintl(m) {
  put(m, 3859.3, -524.1, 21.31); level(m, 0, -26); const H = 104, T = rect(-28, -12.8, 28, 15.9), S = "gdIntlStone", B = rect(-7.9, -22.2, 7.9, -12.6); m.ring(T, -17, 0, S); mass(m, T, 0, H - 6, "gdIntl", { roof: PALE }); m.ring(T, H - 6, H + 1.4, S); m.cap(T, H, "deckRoof"); m.solid(T, H);
  m.ring(B, -9, 0, S); m.ring(B, 0, 7, "gdLobby", (i) => (i === 2 ? null : {})); m.box(0, -17.6, 17.6, 11, 7, 8.6, S); m.solid(B, 8.6); m.box(-13, 4, 16, 11, H, H + 7, S, { roof: "roof" }); if (!near(m)) return;
  m.ring([...T].reverse(), H, H + 1.4, S); m.box(13, 1.5, 19, 19, H + 1.6, H + 2.8, GREY); helipad(m, 13, 1.5, H + 2.9, 8); if (m.lod) return;
  m.wall([-4, -22.25], [4, -22.25], 0, 4.6, "door"); m.sign("SEOUL INTERNATIONAL TOWER", 0, -23.1, 7.35, -90, 0.9, { ink: "#3C4246", glow: 2.6, most: 15 }); m.spot([13, 1.5, H + 4], "red", { size: 1.8, blink: 2.4 });
}

// ── 캐피탈타워: 앞뒤로 배가 부른 넓은 벽에 가는 가로줄, 양끝의 돌기둥 같은 탑과 점점이 박힌 흰 돌 ──
export function gdcapital(m) {
  put(m, 3614.9, -729.9, 201.09); level(m, 0, -22); const H = 98, W = "gdCapBand", E = "gdCapStone", F = [[-24, -11.3], [-18, -12.8], [-12.1, -14.2], [-6, -14.9], [0.1, -15.1], [8.5, -14.6], [16.5, -13.6], [24, -11.4]], K = [[24, 11.4], [17.5, 13.2], [10.6, 14.4], [4.6, 14.9], [-1.5, 14.9], [-9, 14.4], [-16.6, 13.4], [-24, 11.2]], T = [...F, ...K];
  m.ring(T, -9, 0, E); m.solid(T, H); m.cap(T, H, "gdGecRoof"); for (const c of [F, K]) { m.bend(c, 0, 7, "gdLobby"); m.bend(c, 7, H + 1.4, W); }
  for (const s of [-1, 1]) { const R = rect(s * 29.3 - 5.2, -11.3, s * 29.3 + 5.2, 11.3), h = H + (s < 0 ? 4 : 6); m.ring(R, -9, 0, E); mass(m, R, 0, h, E, { roof: "gdGecRoof" }); m.solid(R, h); }
  m.box(2, 3, 34, 10, H, H + 5, GREY, { roof: "roof" }); if (!near(m)) return;
  // 옥상 앞쪽에 휘어 선 판 줄과 동쪽 탑의 헬기장
  m.bend(F.map(([a, b]) => [a * 0.92, b + 2]), H, H + 4.6, PALE); m.bend(F.map(([a, b]) => [a * 0.92, b + 2.4]), H, H + 4.6, GREY, { flip: true }); m.box(-29.3, 0, 14, 17, H + 5, H + 6.2, "gdGecRoof", { under: GREY }); helipad(m, -29.3, 0, H + 6.3, 6.4, "gdGecRoof"); if (m.lod) return;
  for (const a of [-24.9, 24.9]) for (let h = 14; h < H; h += 6.2) { m.wall([a - 0.7, -11.42], [a + 0.7, -11.42], h, h + 1.1, PALE); m.wall([a + 0.7, 11.42], [a - 0.7, 11.42], h, h + 1.1, PALE); }
  m.wall([-4, -15.2], [4, -15.2], 0, 4.8, "door"); awning(m, [-9, -14.9], [9, -14.8], 4.4, 6.2, { skin: PALE, under: PALE }); m.sign("CAPITAL TOWER", 0, -19.3, 6.72, -90, 1.3, { ink: "#4A4640", glow: 2.6, most: 16 }); m.spot([-29.3, 0, H + 7], "red", { size: 1.8, blink: 2.4 });
}

// ── KB라이프타워(옛 푸르덴셜타워): 강남대로 모퉁이의 둥근 탑과 흰 관, 부드럽게 휜 흰 띠의 남쪽 벽 ──
export function gdkblife(m) {
  put(m, 3368.4, -1805.5, 21.07); level(m, -30, -12); const H = 94, W = "gdKbBand", G = "gdKbGrey", c = [-23.4, 4.4], n = m.lod > 1 ? 12 : m.lod ? 20 : 36, T = [[-20.4, -11], [-16, -12.9], [-11.8, -13.9], [-6, -14.5], [0.6, -15], [7, -15.2], [13.5, -15.1], [20.5, -14.4], [31, -12.8], [31, 12], [-20, 12]];
  m.ring(T, -8, 0, G); m.bend(T.slice(0, 9), 0, 6.6, "gdLobby"); m.bend(T.slice(0, 9), 6.6, H + 1, W); m.wall(T[8], T[9], 0, H + 1, G); m.wall(T[9], T[10], 0, H + 1, W); m.wall(T[10], T[0], 0, H + 1, G); m.cap(T, H, "gdGecRoof"); m.solid(T, H);
  m.lathe(...c, [[10.7, -8], [10.7, 0]], G, { n }); m.lathe(...c, [[10.7, 0], [10.7, 6.6]], "gdLobby", { n }); m.lathe(...c, [[10.7, 6.6], [10.7, H - 2]], W, { n }); m.lathe(...c, [[10.7, H - 2], [11.3, H - 2], [11.3, H + 5.4], [9.6, H + 5.4], [9.6, H + 1]], PALE, { n }); m.cap(circle(...c, 9.6, n), H + 1, "gdGecRoof"); m.solid(circle(...c, 10.7, 16), H + 4);
  m.lathe(...c, [[6.4, H + 1], [6.4, H + 4.2]], GREY, { n: Math.min(n, 24) }); m.cap(circle(...c, 6.4, Math.min(n, 24)), H + 4.2, "roof"); m.box(5, 7.4, 36, 8, H, H + 5.4, PALE, { roof: "roof" }); if (!near(m)) return;
  m.bend(T.slice(1, 9).map(([a, b]) => [a, b + 0.5]).reverse(), H, H + 1, G); m.box(24, -4, 9, 12, H, H + 3.4, "gdVentGrey", { roof: "roof" }); if (m.lod) return;
  m.wall([-3, -14.95], [5, -15.25], 0, 4.8, "door"); awning(m, [-8, -14.3], [10, -15.1], 4, 5.4, { skin: PALE, under: PALE }); m.sign("KB라이프타워", -34.7, 4.4, H + 0.7, 180, 2.1, { ink: "#5A5044", glow: 3, most: 10.5, out: 0.2 }); m.sign("KB라이프타워", 1, -18.9, 5.95, -90, 1.2, { ink: "#5A5044", glow: 2.6, most: 14 });
}

// ── 도곡동 밀레니엄빌딩: 작은 네모 창이 촘촘한 하얀 벽이 남쪽으로 층층이 물러선 탑 ──
export function gdmillennium(m) {
  put(m, 5211.7, -1913.7, 26.19); level(m, -30, -4); const H = 119, W = "gdMilWall", T = [[-20.9, -22.5], [27.2, -22.5], [27.3, -1.6], [16.6, -1.7], [22.4, 17.4], [13.1, 20], [13.7, 23], [-0.7, 24.7], [-13.8, 23.9], [-28.3, 20.4], [-21.7, 2]], M = T.map((p, i) => (i < 2 ? [p[0], p[1] + 7] : p));
  m.ring(T, -14, 0, "gdIntlStone"); mass(m, T, 0, H - 24, W, { roof: "roofGreen", side: (i) => (i === 1 || i === 3 ? { skin: "gdCore" } : null) }); m.solid(T, H - 24); mass(m, M, H - 24, H, W, { roof: "roofGreen", side: (i) => (i === 1 || i === 3 ? { skin: "gdCore" } : null) }); m.solid(M, H); m.box(-6, 14, 22, 11, H, H + 6, PALE, { roof: "roof" }); if (!near(m)) return;
  helipad(m, 2, -3, H + 0.3, 7.6); for (const a of [-20, -14, 16]) m.box(a, 16, 0.8, 9, H, H + 4.4, PALE); if (m.lod) return; m.wall([-24.6, 9.5], [-22.6, 4.5], 0, 4.4, "door"); m.spot([-6, 14, H + 6.6], "red", { size: 1.8, blink: 2.4 });
}
// 린스퀘어: 남빛 유리의 납작한 판과 옥상의 격자 틀
export function gdlinsquare(m) {
  put(m, 5228, -1949.1, 29.68); level(m, 0, -17); const H = 88, G = "gdLinGlass", T = [[-21.6, -12.4], [26.3, -12.2], [26.1, 11.4], [-29.9, 11.4], [-29.8, -0.8], [-21.6, -1.1]]; m.ring(T, -12, 0, "gdLutherStone"); m.ring(T, 0, 6.4, "gdLobby"); mass(m, T, 6.4, H, G, { roof: "deckRoof", side: (i) => (i === 1 || i === 3 ? { skin: "gdKbGrey" } : null) }); m.solid(T, H);
  m.ring([[-21.6, -12.4], [26.3, -12.2], [26.1, 11.4], [-21.6, 11.4]], H, H + 6.6, "gdLinGrid"); m.ring([[-21.6, 11.4], [26.1, 11.4], [26.3, -12.2], [-21.6, -12.4]], H, H + 6.6, "gdLinGrid"); if (!near(m)) return; m.box(4, 2, 26, 11, H, H + 5, GREY, { roof: "roof" }); if (m.lod) return;
  m.wall([-6, -12.45], [4, -12.4], 0, 4.8, "door"); awning(m, [-10, -12.4], [8, -12.3], 3.6, 5.2, { skin: PALE, under: PALE }); m.sign("린스퀘어", -14, -12.5, H - 3.2, -90, 2.4, { ink: "#F2F2EE", glow: 3, most: 13 });
}

// ── 대청타워: 잿빛 돌 세 토막 사이에 흰 살이 다섯 줄로 선 남빛 유리 ──
export function gddaecheong(m) {
  put(m, 7563.2, -1328.8, 21.95); level(m, 21, 0); const H = 84, S = "gdDcStone", G = "gdDcGlass", T = [[14.5, -46.5], [14.5, -34], [12.8, -34], [12.8, -6.4], [14.5, -6.4], [14.5, 6.4], [12.8, 6.4], [12.8, 34], [14.5, 34], [14.5, 46.3], [-17.2, 46.3], [-17.4, 36.1], [-13.2, 36.2], [-13.8, -35.3], [-17.2, -35.4], [-17.3, -45.9]];
  m.ring(T, -10, 0, S); mass(m, T, 0, H, S, { roof: "roofGreen", side: (i) => (i === 2 || i === 6 || i === 12 ? { skin: G } : i === 9 || i === 15 ? { skin: "gdDcBand" } : null) }); m.solid(T, H); m.box(-1, 26, 17, 18, H, H + 5.4, PALE, { roof: "roof" }); m.box(-1, -28, 17, 14, H, H + 5.4, PALE, { roof: "roof" }); if (!near(m)) return;
  helipad(m, -0.5, 0, H + 0.3, 9); for (let i = 0; i < 6; i++) m.box(-1, 11 + i * 1.4, 24, 0.4, H + 4.6, H + 5.4, PALE); for (const b of [-46, 46]) m.box(-1.4, b, 32, 0.8, H, H + 3, PALE); if (m.lod) return;
  m.wall([14.55, -4], [14.55, 4], 0, 4.8, "door"); awning(m, [14.5, -6.4], [14.5, 6.4], 4.6, 5.4, { skin: PALE, under: PALE }); m.sign("대청타워", 14.6, 0, H - 4.6, 0, 2.7, { ink: "#F2F2EE", glow: 3, most: 12 });
}

// ── SH서울주택도시개발공사: 크림빛 격자 탑과 가운데의 검은 유리 홈, 옥상의 하얀 둥근 통 둘 ──
export function gdsh(m) {
  put(m, 7487.1, -1345.6, 22.78); level(m, -6, -61); const H = 71, W = "gdShGrid", S = "gdShStone", T = [[-24.1, -46.1], [-11, -46.1], [-11, -44], [-1.4, -44], [-1.4, -46], [11.6, -46], [11.9, -32.6], [17.6, -32.8], [17.8, -16.3], [21.2, -13.4], [21.3, -5], [-24, -5]], L = [[-14.6, -5], [21.4, -5], [21.4, 48.6], [16.8, 53.5], [12.1, 48.6], [-14.4, 48.6], [-24, 38.9], [-14.6, 29.3]], E = rect(-10.8, -58.3, -1.4, -44);
  m.ring(T, -9, 0, S); mass(m, T, 0, H, W, { roof: "deckRoof", side: (i) => (i > 0 && i < 4 ? { skin: "gdCore" } : null) }); m.solid(T, H); m.ring(L, -9, 0, S); mass(m, L, 0, 25, W, { roof: "gdDeckBrown" }); m.solid(L, 25); m.ring(E, -9, 0, S); m.ring(E, 0, 7.8, "gdSigGlass", (i) => (i === 2 ? null : {})); m.cap(E, 7.8, "gdSkylight"); m.solid(E, 7.8);
  const n = m.lod ? 10 : 24; for (const [a, b] of [[-18, -29], [2, -27]]) m.lathe(a, b, [[4.6, H], [4.6, H + 5], [4, H + 6.8], [2.4, H + 8], [0.01, H + 8.5]], PALE, { n, smooth: true }); m.box(-8, -28, 11, 16, H, H + 7, S, { roof: "gdDeckBrown" }); if (!near(m)) return;
  for (let i = 0; i < 5; i++) { m.box(12.6 + i * 1.2, -45 + i * 2.5, 1.5, 1.3, 0, H, S, { turn: 38 }); m.box(-24.6 - (i % 2) * 0.9, -45 + i * 2.4, 1.3, 1.2, 0, H, S, { turn: -38 }); } m.box(4, 30, 14, 12, 25, 29, S, { roof: "roof" }); if (m.lod) return; // 모서리의 톱니
  m.wall([-9, -58.35], [-3, -58.35], 0, 4.6, "door"); m.wall([-24.1, -46.3], [-11, -46.3], H - 4.6, H + 1.1, S); m.wall([-1.4, -46.2], [11.6, -46.2], H - 4.6, H + 1.1, S); m.sign("서울주택도시개발공사", -17.6, -46.4, H - 2.7, -90, 1.3, { ink: "#1F5E96", glow: 2.8, most: 12.4 }); m.sign("SH", 5, -46.4, H - 3.4, -90, 2.8, { ink: "#1F5E96", glow: 3, most: 8 });
}

// ── 강남자원회수시설: 푸른 잿빛 쇠지붕의 공장과 높은 굴뚝 ──
export function gdplant(m) {
  put(m, 8796.2, -1348.6, -22); level(m, 0, -44); const W = "gdPlantWall", R = "gdPlantRoof", F = "gdGecRoof", mass1 = (a0, b0, a1, b1, h, roof) => { const r = rect(a0, b0, a1, b1); m.ring(r, -18, 0, "gdPlantBase"); m.ring(r, 0, h, W); m.cap(r, h, roof); m.solid(r, h); };
  // 서쪽의 긴 하역장은 박공지붕, 가운데가 소각로의 높은 몸
  const Q = rect(-63.5, -30, -38, 41); m.ring(Q, -18, 0, "gdPlantBase"); m.ring(Q, 0, 21, W); for (const [p, q] of [[-64.3, -50.7], [-37.2, -50.7]]) m.plate(p < q ? [[p, -30.8, 20.8], [q, -30.8, 24.6], [q, 41.8, 24.6], [p, 41.8, 20.8]] : [[p, 41.8, 20.8], [q, 41.8, 24.6], [q, -30.8, 24.6], [p, -30.8, 20.8]], R); m.wall([-63.5, -30], [-50.7, -30], 21, 21, W, { highB: 24.6 }); m.wall([-50.7, -30], [-38, -30], 21, 21, W, { high: 24.6, highB: 21 }); m.wall([-38, 41], [-50.7, 41], 21, 21, W, { highB: 24.6 }); m.wall([-50.7, 41], [-63.5, 41], 21, 21, W, { highB: 21 }); m.solid(Q, 24);
  mass1(-38, -23, -6, 33, 35, R); mass1(-6, -23, 13, 30, 29, R); mass1(16, -23, 49, 7, 26, R); mass1(13, 7, 62, 30, 21, F); mass1(-38, -40, 62, -23, 13, F); mass1(49, -23, 63, 7, 19, F); mass1(62, 3, 79, 12, 15, F);
  // 굴뚝
  const n = m.lod > 1 ? 8 : m.lod ? 14 : 28, H = 150; m.lathe(49, 28, [[6.6, -18], [6.6, 21], [4.3, H - 7]], "gdStack", { n }); m.lathe(49, 28, [[4.3, H - 7], [4.7, H - 7], [4.7, H], [3.4, H], [3.4, H - 2]], PALE, { n }); m.cap(circle(49, 28, 3.4, n), H - 2, "gdDcStone"); m.solid(circle(49, 28, 6.6, 12), H); if (!near(m)) return;
  for (const b of [-14, 2, 18]) for (const a of [-32, -22, -12]) m.box(a, b, 5, 2.6, 34.6, 37.6, "gdVentGrey", { roof: PALE }); for (const [a, b] of [[24, -8], [33, -8], [42, -8], [3, -10], [3, 8]]) m.box(a, b, 4.4, 2.6, b > -9 && a > 20 ? 25.6 : 28.6, b > -9 && a > 20 ? 28.4 : 31.4, "gdVentGrey", { roof: PALE }); m.box(-20, -31, 14, 12, 12.6, 17, W, { roof: "lawn" }); m.box(36, -31, 22, 10, 12.6, 17, W, { roof: F });
  if (m.lod) return; for (const h of [50, 100]) { m.lathe(49, 28, [[7.4 - h / 50, h], [7.4 - h / 50, h + 1.1]], GREY, { n: 20 }); m.cap(circle(49, 28, 7.4 - h / 50, 20), h + 1.1, GREY); } for (const a of [0, 120, 240]) m.spot([49 + 5 * Math.cos((a * Math.PI) / 180), 28 + 5 * Math.sin((a * Math.PI) / 180), H + 0.5], "red", { size: 2, blink: 2.4 });
  m.wall([-4, -40.05], [4, -40.05], 0, 4.4, "door"); m.sign("강남자원회수시설", 10, -40.1, 10.2, -90, 2.2, { ink: "#2F5A48", glow: 2.6, most: 24 }); m.sign("강남자원회수시설", -22, 33.1, 30, 90, 3, { ink: "#2F5A48", glow: 2.8, most: 28 });
}
