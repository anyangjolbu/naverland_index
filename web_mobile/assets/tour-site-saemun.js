// 새문안로와 세종로, 태평로의 큰 건물: 흥국생명빌딩과 해머링 맨, 콘코디언, 포시즌스 호텔, KT 광화문빌딩, 일민미술관과 동아미디어센터, 청계광장 스프링,
// 서울경찰청, 현대건설 계동사옥, 삼성본관과 부영태평빌딩, CJ제일제당센터
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { rect } from "./tour-mason.js?v=20261226inside17";
import { awning, DARK, helipad, inset, mass, mix, out, plant, rounded, sheet, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside17";
import { put } from "./tour-site-hanok.js?v=20261226inside17";
import { MADE, paint } from "./tour-world.js?v=20261226inside17";

const near = (m) => m.lod < 2, SOOT = paint("#26282A", MADE.metal), PLUM = paint("#8E3560", 0.35), BASALT = paint("#4A4B4A", MADE.stone), HONEY = paint("#8A7353", 0.25);
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다
const bow = (p, q, deep, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [a, b] = mix(p, q, t), l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = (deep * 4 * t * (1 - t)) / l; return [a + (q[1] - p[1]) * k, b - (q[0] - p[0]) * k]; }); // 벽 p-q의 바깥으로 deep만큼 부푼 줄

// ── 해머링 맨: 망치를 든 22 m의 검은 쇠판 사람. 몸판에 왼팔이 붙고, 망치를 든 오른팔은 따로 겹쳐 있다 ──
const BODY = [[44, 857], [147, 857], [147, 845], [140, 831], [126, 821], [110, 814], [100, 804], [98, 795], [104, 781], [103, 760], [112, 705], [123, 650], [131, 605], [135, 581], [142, 602], [153, 645], [163, 695], [170, 735], [174, 778], [172, 790], [163, 806], [161, 830], [163, 857], [272, 857], [272, 845], [264, 832], [250, 823], [237, 815], [228, 806], [225, 792], [229, 778], [228, 745], [224, 700], [214, 650], [200, 600], [186, 560], [178, 520], [169, 480], [160, 440], [152, 405], [156, 384], [178, 376], [190, 378], [205, 388], [222, 399], [238, 407], [245, 414], [285, 417], [300, 418], [322, 423], [331, 419], [356, 417], [355, 408], [318, 406], [310, 401], [303, 392], [313, 380], [307, 374], [275, 379], [258, 378], [235, 362], [218, 350], [195, 338], [175, 325], [162, 310], [152, 295], [147, 272], [155, 258], [166, 246], [177, 240], [187, 252], [196, 256], [216, 240], [227, 227], [237, 212], [243, 198], [244, 183], [239, 167], [229, 154], [219, 146], [204, 141], [190, 143], [181, 150], [172, 152], [163, 164], [160, 178], [164, 192], [158, 203], [145, 212], [130, 225], [115, 237], [104, 252], [95, 268], [88, 286], [84, 310], [84, 335], [88, 368], [84, 392], [86, 412], [82, 440], [77, 466], [81, 492], [84, 515], [79, 545], [79, 575], [72, 620], [67, 670], [62, 720], [55, 765], [48, 784], [44, 800], [42, 828]];
const HAMMER = [[160, 380], [185, 366], [215, 347], [245, 327], [262, 316], [270, 303], [280, 290], [281, 268], [272, 257], [266, 235], [259, 207], [265, 203], [291, 191], [293, 183], [275, 176], [258, 185], [244, 193], [246, 207], [252, 208], [257, 235], [261, 258], [252, 268], [249, 293], [238, 306], [205, 322], [175, 333], [165, 330], [157, 318], [150, 300], [138, 284], [120, 272], [104, 268], [94, 285], [96, 310], [112, 335], [135, 360]];
export function hammering(m) {
  put(m, -1903.7, 7060.4, 105, 10, 4); level(m, 0, 0, 0.1); const k = 22 / 716, trace = (pts) => (m.lod > 1 ? pts.filter((_, i) => i % 2 === 0) : pts).map(([x, y]) => [(x - 155) * k + 4, (857 - y) * k + 0.3]);
  slab(m, [-4, -0.05], [8, -0.05], trace(BODY), 0.65, SOOT); slab(m, [-4, -0.6], [8, -0.6], trace(HAMMER), 0.42, SOOT); if (!near(m)) return;
  m.box(-1.1, -0.35, 0.7, 0.7, 17.4, 18.1, SOOT); m.box(0.2, 0.2, 11.5, 5, -1.6, 0.3, BASALT, { roof: "paving" }); m.deck(rect(-5.5, -2.3, 5.9, 2.7), 0.3); // 어깨의 굴대와 돌 받침
  for (const [a, w] of [[-1.8, 3.2], [1.9, 3.4]]) m.solid(rect(a - w / 2, -0.7, a + w / 2, 0.8), 20);
  if (!m.lod) { m.pool(-4, -4, 8, 0.8); m.pool(3, 4, 8, 0.8); }
}

// ── 흥국생명빌딩: 새문안로 쪽으로 부푼 유리벽과 흰 돌의 격자, 꼭대기의 기둥 회랑과 둥근 처마 ──
export function heungkuk(m) {
  put(m, -1933.5, 7030.9, 205.17, 40, 30); level(m, -8, -26); const G = "saeHkGlass", W = "saeHkStone", B = "saeHkBase", n = m.lod > 1 ? 4 : m.lod ? 8 : 14, H = 100, lo = 19.5, up = 93.6;
  const F = bow([-24, -17.7], [18, -17.7], 3.4, n), R = [...F, [27.3, -17.7], [25.1, 6.9], [21, 6.8], [21.1, 18.5], [-25.4, 18.2]], e = F.length; m.ring(R, -9, 0, "saeHkPlain", { blank: true });
  m.bend(F, 0, lo, B); m.bend(F, lo, up, G); const skins = ["saeHkGrey", W, W, W, W, G];
  for (let i = e - 1; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], s = skins[i - e + 1]; m.wall(p, q, 0, lo, s === G ? B : s); m.wall(p, q, lo, i === e - 1 ? H : s === G ? up : H - 1, s); if (s !== G) m.wall(p, q, H - 1, H, "saeHkPlain"); }
  m.cap(R, H - 0.9, "roof"); m.solid(R, H);
  // 기둥 회랑: 유리벽 위의 두 층을 비우고 넓은 처마를 얹었다
  const back = [...F.map(([a, b]) => [a, b + 3.4])], roofline = [...F.map(([a, b], i) => [a + (i ? 0 : -1.5), b - 1.7]), [18, 14], [-26.9, 18.2]]; m.bend(back, up, H - 1, "saeHkDark"); m.cap([...F, ...back.slice().reverse()], up, "roof"); m.wall([18, -17.7], [18, -10], up, H - 1, "saeHkPlain"); m.wall([-25.4, 18.2], [-24.2, -14.4], up, H - 1, "saeHkDark");
  if (near(m)) { m.prism(roofline, H - 1.3, H + 0.1, "saeHkEave", "saeHkEave", { under: STEEL }); const c = m.lod ? 5 : 10; for (let i = 0; i <= c; i++) { const [a, b] = F[Math.round((i * n) / c)]; m.box(a + (i === 0 ? 0.8 : 0), b + 0.8, 0.9, 0.9, up, H - 1.2, "saeHkEave"); } } else m.prism(roofline, H - 1.3, H + 0.1, "saeHkEave");
  // 꼭대기: 둥근 유리 상자와 더 높은 돌 상자, 안테나
  const P = [...bow([-19, -12.5], [17, -13.5], 2.6, Math.max(4, n >> 1)), [17, 12], [-19, 12]], E = [...bow([-23, -14.4], [18.6, -15.8], 3, Math.max(4, n >> 1)), [18.6, 9], [-23, 9]]; m.ring(P, H - 0.9, H + 10.6, "saeHkPent"); m.cap(P, H + 10.6, "roof"); m.prism(E, H + 11, H + 12, "saeHkEave", "saeHkEave", { under: STEEL });
  const T = rect(2, -9, 22.4, 12); m.ring(T, H - 0.9, H + 18.6, "saeHkTop"); m.prism(inset(T, -2.4), H + 19, H + 20.2, "saeHkEave", "saeHkEave", { under: STEEL }); m.cap(T, H + 18.6, "roof"); if (!near(m)) return;
  for (const [a, b] of [[3, -8], [21.4, -8], [21.4, 11], [3, 11]]) m.box(a, b, 1, 1, H + 18.5, H + 19.1, STEEL); m.box(23.4, -10, 2.6, 2.6, H - 0.9, H + 7.5, "saeHkPlain"); m.rod([23.4, -10, H + 7.4], [23.4, -10, H + 25], 0.55, STEEL, { thin: 0.4 }); m.rod([23.4, -10, H + 25], [23.4, -10, H + 38], 0.28, STEEL, { thin: 0.1 }); m.spot([23.4, -10, H + 38], "red", { size: 2.2, blink: 2.4 }); plant(m, H - 0.9, [[-4, 15.2, 30, 4, 2.6, "louver"]]);
  // 이름: 자줏빛 마름모 둘과 흰 글자
  { const b = -16.1, c = (a, h, w) => m.plate([[a - w, b, h], [a, b, h - w], [a + w, b, h], [a, b, h + w]], PLUM); c(-9.4, H + 5.2, 2); if (!m.lod) c(-12.4, H + 6.4, 1); m.sign("Heungkuk", 1.6, -16, H + 4.4, -90, 5, { ink: "#F3F3F0", glow: 3, most: 18 }); m.sign("흥국금융가족", 0.4, -16, H + 2.2, -90, 2.2, { ink: "#F3F3F0", glow: 2.6, most: 14 }); }
  // 들머리와 앞마당
  awning(m, [-6, -21], [8, -21], 5, 5.2, { skin: STEEL, posts: 4, light: 1 }); m.wall([-5, -21.25], [7, -21.25], 0, 4.4, "door"); m.sign("흥국생명", 17, -18, 7.4, -80, 1.5, { ink: "#F3F3F0", glow: 2.6, most: 8, out: 0.3 });
}

// ── 콘코디언(옛 금호아시아나 본관): 위로 갈수록 뒤로 휘는 유리벽, 어두운 가로살 옆벽, 뒤쪽의 빛나는 벽 ──
export function concordian(m) {
  put(m, -1845.5, 7042.4, 180.3, 50, 24); level(m, 0, -19); const H = 118, A = 28.8, n = m.lod > 1 ? 3 : m.lod ? 5 : 9, c = m.lod > 1 ? 2 : m.lod ? 6 : 10, hs = Array.from({ length: n + 1 }, (_, i) => 6 + ((H - 6) * i) / n);
  const face = (h) => -14.7 + 6 * (h / H) ** 1.8, split = (h) => -0.9 + 6.7 * (h / H) ** 1.5, rear = (h, a) => 14.7 - 3.6 * (h / H) * (1 - (a / A) ** 2), R = rect(-A, -14.7, A, 14.7); m.ring(R, -9, 0, "saeConBase", { blank: true }); mass(m, R, 0, 6, "saeConLobby", { roof: null, side: (i) => (i === 0 || i === 1 ? null : { skin: "saeConBase", blank: true }) });
  sheet(m, hs.map((h) => [[-A, face(h), h], [A, face(h), h]]), "saeConGlass", { windows: true }); // 북쪽
  sheet(m, hs.map((h) => [[A, face(h), h], [A, split(h), h]]), "saeConGlass", { windows: true }); sheet(m, hs.map((h) => [[A, split(h), h], [A, 14.7, h]]), "saeConLouver"); // 서쪽: 유리와 가로살이 비스듬히 만난다
  sheet(m, hs.map((h) => [[-A, 14.7, h], [-A, face(h), h]]), "saeConStone"); sheet(m, hs.map((h) => Array.from({ length: c + 1 }, (_, j) => { const a = A - (2 * A * j) / c; return [a, rear(h, a), h]; })), "saeConLed"); // 동쪽과 남쪽
  const top = [[-A, face(H)], [A, face(H)], ...Array.from({ length: c + 1 }, (_, j) => { const a = A - (2 * A * j) / c; return [a, rear(H, a)]; })]; m.cap(top, H - 1.6, "roof"); m.solid(R, H); if (m.lod > 1) { m.cap(top, H, "roof"); return; }
  top.forEach((p, i) => m.wall(top[(i + 1) % top.length], p, H - 1.6, H, "saeConBase", { blank: true })); m.wall([-A - 0.07, 11], [-A - 0.07, 7.6], 10, 106, "saeConSlot");
  for (let i = 0; i < n; i++) for (const [a, f] of [[A + 0.05, face], [-A - 0.05, face], [A + 0.05, split]]) m.rod([a, f(hs[i]), hs[i]], [a, f(hs[i + 1]), hs[i + 1]], f === split ? 0.16 : 0.24, STEEL, { sides: 4 }); // 모서리를 따라 흐르는 은빛 테
  for (const a of [A + 0.05, -A - 0.05]) m.rod([a, 14.75, 6], [a, 14.75, H + 1.4], 0.22, STEEL, { sides: 4 }); m.ring(inset(R, -0.25), 5.4, 6.4, STEEL); m.cap(inset(R, -0.25), 6.4, STEEL);
  // 옥상: 북동쪽 귀의 헬기장과 냉각탑
  m.box(-20.5, -0.4, 11.5, 11.5, H - 1.6, H + 2.2, "louver"); helipad(m, -20.5, -0.4, H + 3, 6, "roof"); if (m.lod) m.box(-20.5, -0.4, 14, 14, H + 2.2, H + 3, STEEL); plant(m, H - 1.6, [[14, -3.6, 9, 6.6, 3.4], [1, -3.6, 9, 6.6, 3.4], [8, 4.4, 26, 6, 2.6, "saeConBase"]]);
  m.sign("CONCORDIAN", 18, face(110), 108.4, -90, 3.6, { ink: "#33393D", glow: 2.2, most: 18, out: 0.5 }); awning(m, [-9, -14.9], [9, -14.9], 5, 4.8, { skin: STEEL, posts: 0, light: 1 }); m.wall([-8, -14.78], [8, -14.78], 0, 4.4, "door"); m.sign("CONCORDIAN", 0, -20, 5.5, -90, 0.9, { ink: "#F1F1EE", glow: 2.6, most: 10 });
  m.spot([-A, 14, H + 2], "red", { size: 2, blink: 2.4 }); m.spot([A, 14, H + 2], "red", { size: 2, blink: 2.4 });
}

// ── 포시즌스 호텔 서울: 틈으로 나뉜 검푸른 두 판, 금빛 세로살과 살로 엮은 꼭대기 ──
export function fourseasons(m) {
  put(m, -1646.5, 7141.8, 1.64, 44, 44); level(m, 4, -31); const G = "saeFsGlass", lo = 9, up = 91.5, H = 101, S = [[-18.8, -25.4], [23.6, -26.4], [22.6, -16.6], [-23.8, -16.6]], N = [[-24.9, -14.2], [25.2, -14.2], [25.8, 24.4], [-26.5, 24.4]], C = rect(-19.5, -17, 18.5, -13.8);
  for (const r of [S, N]) { const hall = inset(r, 1.8); m.ring(hall, -8, 0, "saeFsPlain", { blank: true }); m.ring(hall, 0, lo, "saeFsHall"); m.cap(r, lo, HONEY, { down: true, dim: 0.1 }); m.ring(r, lo, up, G); m.ring(r, up, H, "saeFsCrown"); m.cap(r, H - 6.5, "roof"); m.ring([...inset(r, 0.5)].reverse(), H - 6.5, H, "saeFsCrown"); m.solid(hall, H); if (m.lod > 1) m.cap(r, H, "roof"); }
  m.ring(C, -8, 0, "saeFsPlain", { blank: true }); m.ring(C, 0, up, "saeFsSlot"); m.cap(C, up, "roof"); if (!near(m)) return;
  for (const r of [S, N]) {
    m.ring(inset(r, -0.18), lo - 0.5, lo + 0.5, "saeFsPlain"); m.rim(inset(r, -0.3), lo - 0.3, "warm", { power: 0.5, size: 0.14 }); const rim = inset(r, 0.25); rim.forEach((p, i) => m.wall(p, rim[(i + 1) % 4], H - 0.02, H + 0.35, "saeFsPlain"));
    r.forEach((p, i) => { const q = r[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.round(l / (m.lod ? 6.2 : 3.1)); for (let j = 0; j <= k; j++) { const [a, b] = mix(p, q, j / k), d = [((q[1] - p[1]) / l) * 0.5, ((p[0] - q[0]) / l) * 0.5]; m.plate([[a, b, m.lod ? up : lo + 0.5], [a + d[0], b + d[1], m.lod ? up : lo + 0.5], [a + d[0], b + d[1], H + 0.8], [a, b, H + 0.8]], "saeFsPlain", { both: true }); } if (!m.lod) for (let j = 0; j <= 5; j++) { const [a, b] = mix(p, q, 0.05 + j * 0.18); m.box(a * 0.97, b + (i === 0 ? 1.1 : i === 2 ? -1.1 : 0), 0.9, 0.9, -1, lo, "saeFsPlain"); } }); // 꼭대기의 살과 로비의 기둥
  }
  m.box(2, 8, 26, 16, H - 6.5, H - 2.4, "louver", { roof: "roof" }); m.sign("FOUR SEASONS HOTEL", 25.5, 0, up + 1.6, 0, 4.2, { ink: "#F6F1E4", glow: 3.2, most: 27, out: 0.9 }); m.sign("포시즌스호텔", 25.6, 18.8, up + 2.1, 0, 2.6, { ink: "#F6F1E4", glow: 3, most: 8, out: 0.9 });
  awning(m, [-10, -25.6], [12, -26.1], 4.5, 5.6, { skin: DARK, under: WHITE, posts: 4, light: 1 }); m.wall([-6, -24.4], [8, -24.75], 0, 4.6, "door"); m.sign("FOUR SEASONS HOTEL", 1, -30.4, 6.3, -90, 0.9, { ink: "#F0E2C4", glow: 2.6, most: 14 }); m.spot([22, 22, H + 2], "red", { size: 2, blink: 2.4 });
}

// ── KT 광화문빌딩 West: 다시 입힌 짙은 유리와 세로살, 귀를 감아 도는 두 장의 큰 전광판 ──
export function ktwest(m) {
  put(m, -1427, 7307.8, -89.11, 80, 34); level(m, 0, -21.5); const R = [[-45.4, -14.6], [-41.6, -18.6], [41.4, -18.6], [45.3, -14.8], [45.3, 14.8], [41.6, 18.7], [-41.7, 18.7], [-45.3, 14.9]], H = 65.6, lo = 9.6, G = "saeKtGlass";
  const hall = inset(R, 1.6); m.ring(hall, -7, 0, "saeKtBase", { blank: true }); m.ring(hall, 0, lo, "saeKtHall"); m.prism(inset(R, -0.9), lo, lo + 0.7, "saeKtTrim", "saeKtTrim", { under: WHITE }); m.ring(R, lo + 0.7, H, G); m.cap(R, H - 0.6, "roof"); m.solid(hall, H); if (m.lod > 1) m.cap(R, H, "roof");
  // 전광판: 남서쪽 귀의 큰 것과 북서쪽 귀의 작은 것
  const led = (line, low, high) => { m.bend(line, low, high, "led"); m.bend(line, high, high + 1.1, "saeKtTrim"); m.bend(line, low - 0.7, low, "saeKtTrim"); for (const [i, j] of [[0, 1], [line.length - 1, line.length - 2]]) { const [a, b] = line[i], n = out(line[i], line[j], i ? 0.55 : -0.55), q = [a + n[0], b + n[1]]; m.plate([[a, b, low - 0.7], [...q, low - 0.7], [...q, high + 1.1], [a, b, high + 1.1]], "saeKtTrim", { both: true }); } };
  led([[1.6, -19.15], [41.6, -19.15], [45.85, -15], [45.85, 5]], 13.4, 33); led([[-45.95, -4], [-45.95, -14.8], [-41.8, -19.15], [-25.5, -19.15]], 13.4, 25.5); if (!near(m)) return;
  m.wall([-16.6, -18.7], [-14.8, -18.7], lo + 0.7, H, "saeKtDark"); m.wall([45.4, 6], [45.4, 13], lo + 0.7, H, "saeKtDark"); m.ring(R, H - 0.3, H + 0.5, "saeKtTrim");
  R.forEach((p, i) => { const q = R[(i + 1) % 8], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(l / (m.lod ? 6 : 3))); for (let j = 0; j < k; j++) { const [a, b] = mix(p, q, j / k), n = [((q[1] - p[1]) / l) * 0.45, ((p[0] - q[0]) / l) * 0.45], wet = i > 0 && i < 4 && (i === 1 ? a > 0.5 || a < -25 : b < 5.5), low = wet ? (i === 1 && a < 0 ? 27 : 34.4) : lo + 0.7; m.plate([[a, b, low], [a + n[0], b + n[1], low], [a + n[0], b + n[1], H + 3.7], [a, b, H + 3.7]], "saeKtFin", { both: true }); } }); // 세로살이 지붕 위로 솟는다
  // 옥상: 태양전지판, 헬기장, 흰 기계실, 동쪽의 정원
  helipad(m, -27, 0, H + 3.2, 7, "roof"); m.box(-27, 0, 15, 15, H - 0.6, H + 3.1, "louver"); m.box(-5, 1.5, 20, 15, H - 0.6, H + 3, "saeKtTrim", { roof: "roof" }); plant(m, H + 3, [[-9, 2, 6, 9, 1.8], [0, 2, 6, 9, 1.8]]); for (const a of [12, 20, 28, 36]) m.box(a, 0, 6.4, 24, H - 0.6, H + 0.7, "saeKtPv"); m.box(0, 16.4, 76, 2.8, H - 0.6, H + 0.1, "lawn");
  m.sign("kt", 35.5, -18.8, H - 9.6, -90, 8.4, { ink: "#F4F4F2", glow: 3, most: 12, out: 0.6 }); m.box(37.25, -19.42, 1.05, 0.1, H - 4.65, H - 4.05, paint("#C2332F", 0.7)); m.sign("케이티", 23, -18.8, H - 7.6, -90, 4.2, { ink: "#F4F4F2", glow: 2.8, most: 14, out: 0.6 });
  awning(m, [-24, -18.7], [-16, -18.7], 3.4, 4.6, { skin: DARK, posts: 0, light: 1 }); m.wall([-23.5, -17.1], [-16.5, -17.1], 0, 4.2, "door"); m.wall([12, -17.1], [20, -17.1], 0, 4.2, "door"); if (!m.lod) for (let i = 0; i <= 12; i++) m.box(-42 + i * 7, -17.6, 0.8, 0.8, -1, lo, "saeKtTrim");
}

// ── 일민미술관(옛 동아일보 사옥, 1926): 옅은 갈색 타일 벽, 붙임기둥 사이의 쌍창, 현관 위의 여덟모 내민창 ──
export function ilmin(m) {
  put(m, -1443.3, 7054.2, -88.25, 34, 18); level(m, -3, -12); const T = "saeIlTile", W = "saeIlPair", S1 = "saeIlOne", H = 22.6, lo = 4.8, F = -9.6, R = [[-17.4, F], [18.6, F], [18.6, -3.4], [17, -3.3], [16.9, 9.4], [-17.1, 10.3]]; m.ring(R, -5, 0, "saeIlGranite", { blank: true });
  const front = [[-17.4, -14.2, S1], [-14.2, -10.2, W], [-10.2, -6.2, W], [-6.2, -2.2, T], [-2.2, 1.8, W], [1.8, 5.8, W], [5.8, 9, S1], [9, 13, W], [13, 17, W], [17, 18.6, T]];
  for (const [p, q, s] of front) { m.wall([p, F], [q, F], 0, lo, s === T ? T : s === W ? "saeIlDoorway" : "saeIlLow"); m.wall([p, F], [q, F], lo, lo + 17.2, s); } m.wall([-17.4, F], [18.6, F], lo + 17.2, H, T);
  R.forEach((p, i) => { if (!i) return; const q = R[(i + 1) % 6], s = i === 5 || i === 4 ? W : T; m.wall(p, q, 0, lo, s === W ? "saeIlLow" : T); m.wall(p, q, lo, lo + 17.2, s); m.wall(p, q, lo + 17.2, H, T); }); m.cap(R, H - 0.6, "roof"); m.solid(R, H);
  // 내민창과 그 아래의 현관
  const O = [[-6.4, F], [-5.5, F - 1.2], [-2.9, F - 1.2], [-2, F]]; m.wall(O[0], O[1], 5.6, 22.8, "saeIlOne"); m.wall(O[1], O[2], 5.6, 22.8, W); m.wall(O[2], O[3], 5.6, 22.8, "saeIlOne"); m.bend(O, 22.8, 24.2, T); m.cap(O, 24.2, T); m.cap(O, 5.6, SOOT, { down: true }); if (!near(m)) return;
  m.bend([[-7, F], [-5.8, F - 1.6], [-2.6, F - 1.6], [-1.4, F]], 5, 5.7, SOOT, { tops: [[-7, F], [-5.8, F - 1.6], [-2.6, F - 1.6], [-1.4, F]] }); m.cap([[-7, F], [-5.8, F - 1.6], [-2.6, F - 1.6], [-1.4, F]], 5, WHITE, { down: true }); m.wall([-5.6, F - 0.08], [-2.8, F - 0.08], 0, 3.6, "door"); for (const a of [-6.3, -2.1]) m.box(a, F - 0.2, 0.9, 0.7, 0, 4.9, "saeIlGranite"); m.box(-4.2, F - 0.2, 5.1, 0.7, 3.7, 4.95, "saeIlGranite"); m.lathe(-4.2, F - 1.2, [[0, 23.9], [0.02, 23.9]], "saeIlGranite", { n: 8 });
  // 붙임기둥, 쌍창 사이의 가는 기둥, 처마돌
  for (const a of [-14.2, -10.2, -6.6, -1.8, 1.8, 5.8, 9, 13, 17]) { m.box(a, F - 0.12, 0.62, 0.34, 0, H - 1.2, T); if (!m.lod) m.box(a, F - 0.2, 0.8, 0.5, H - 1.9, H - 1.1, "saeIlGranite"); } for (const [p, q, s] of front) if (s === W && !m.lod) m.box((p + q) / 2, F - 0.02, 0.36, 0.22, lo, lo + 17.2, T); m.box(-4.2, F - 1.22, 0.34, 0.2, 5.7, 22.8, T);
  m.ring(inset(R, -0.32), H - 0.95, H - 0.6, "saeIlGranite"); m.cap(inset(R, -0.32), H - 0.95, "saeIlGranite", { down: true }); m.ring(inset(R, -0.32), H - 0.6, H, "saeIlGranite"); m.cap(inset(R, -0.32), H, "saeIlGranite", { holes: [inset(R, 0.3)] }); m.ring(inset(R, -0.1), 0, 1.2, "saeIlGranite");
  // 걸개그림, 옥상의 유리 층과 전광판, 깃대
  m.wall([-13.8, F - 0.5], [-7.2, F - 0.5], 7.2, 20.6, paint("#34383B", 0.03)); m.wall([-7.2, F - 0.48], [-13.8, F - 0.48], 7.2, 20.6, WHITE); m.sign("일민미술관", -10.5, F - 0.5, 17.4, -90, 1.15, { ink: "#ECEAE4", glow: 1.2, most: 5.6 }); m.sign("ILMIN", -10.5, F - 0.5, 15.6, -90, 1.2, { ink: "#ECEAE4", glow: 1.2, most: 5.6 }); m.sign("MUSEUM OF ART", -10.5, F - 0.5, 14.5, -90, 0.6, { ink: "#ECEAE4", glow: 1.2, most: 5.6 }); m.box(-10.5, F - 0.55, 5.6, 0.04, 8.2, 13.4, paint("#9FB0B4", 0.05));
  m.box(1, 1.6, 28, 13, H - 0.6, H + 3.2, "saeIlAttic", { roof: "roof" }); m.box(-7, 4, 14.4, 1.1, H + 3.2, H + 12.4, "saeDaShade"); m.wall([-13.9, 3.35], [-0.1, 3.35], H + 3.8, H + 12, "led"); for (const a of [-5, -3.6, -2.2]) { m.rod([a, F + 1, H - 0.2], [a, F + 1, H + 6.4], 0.05, STEEL); m.plate([[a, F + 1, H + 5.2], [a + 1.1, F + 1, H + 5], [a + 1.1, F + 1, H + 6], [a, F + 1, H + 6.2]], WHITE, { both: true }); }
  // 남쪽의 유리 별관
  m.box(22.4, -3.6, 7.4, 9.6, -4, 0, "saeIlGranite"); m.box(22.4, -3.6, 7.4, 9.6, 0, 17, "saeIlAnnex", { roof: "roof" }); m.solid(rect(18.7, -8.4, 26.1, 1.2), 17); m.sign("일민미술관", 22.4, -8.5, 15.4, -90, 1, { ink: "#F4F2EC", glow: 2.6, most: 6, out: 0.4 }); if (!m.lod) { m.pool(-4, -13, 7, 0.9); m.wash([-17, F - 0.45], [18, F - 0.45], 0.5, 20, "warm", { power: 0.22 }); }
}

// ── 동아미디어센터: 서쪽 끝에 유리 원통이 솟고, 층마다 가는 살을 엮은 차양이 감아 돈다 ──
export function dongamedia(m) {
  put(m, -1416.7, 7017.9, 0.84, 50, 18); level(m, -8, -13); const H = 93, X = -20.9, Y = 1.7, r = 7.8, n = m.lod > 1 ? 10 : m.lod ? 16 : 28, lo = 16.6, st = 4.1, B = [[-18.6, -5.9], [5.2, -9.3], [26, -11.1], [27.4, -0.1], [21.6, 0.6], [21.8, 2], [22.7, 2], [23.4, 6.9], [16.5, 7.6], [16.5, 9.2], [-18.6, 9.2]], skin = (i) => (i < 2 ? "saeDaBand" : i === 9 ? "saeDaNorth" : i === 10 ? null : "saeDaStone");
  const C = Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return [X + r * Math.cos(t), Y + r * Math.sin(t)]; }); m.ring(C, -5, 0, "saeDaBase", { blank: true }); m.ring(C, 0, lo, "saeDaHall"); m.ring(C, lo, H, "saeDaBand"); m.ring(C, H, H + 7.6, "saeDaCrown"); m.cap(C, H + 7.6, "roof"); m.solid(C, H);
  B.forEach((p, i) => { const q = B[(i + 1) % B.length], s = skin(i); if (!s) return; m.wall(p, q, -5, 0, "saeDaBase", { blank: true }); m.wall(p, q, 0, lo, i < 2 || i === 9 ? "saeDaHall" : "saeDaStone"); m.wall(p, q, lo, H - 4.6, s); m.wall(p, q, H - 4.6, H, i < 2 || i === 9 ? "saeDaCrown" : "saeDaStone"); }); m.cap(B, H - 1.2, "roof"); m.solid(B, H);
  const D = C.map(([a, b]) => [X + (a - X) * 1.17, Y + (b - Y) * 1.17]); m.prism(D, H + 7.9, H + 8.7, "saeDaCrown", "roof", { under: WHITE }); if (!near(m)) return;
  // 층마다 원통에서 남쪽 벽으로 이어지는 차양
  const k = m.lod ? 6 : 13, line = (o) => [...Array.from({ length: k + 1 }, (_, i) => { const t = ((118 + (150 * i) / k) * Math.PI) / 180; return [X + (r + o) * Math.cos(t), Y + (r + o) * Math.sin(t)]; }), [-17.6, -6.1 - o], [5.2, -9.35 - o], [26, -11.15 - o]], I = line(0.03), O = line(1);
  for (let h = lo; h < H - 5; h += st) { m.bend(O, h, h + 0.42, "saeDaShade"); if (m.lod) continue; sheet(m, [O.map(([a, b]) => [a, b, h]), I.map(([a, b]) => [a, b, h])], "saeDaShade"); sheet(m, [I.map(([a, b]) => [a, b, h + 0.42]), O.map(([a, b]) => [a, b, h + 0.42])], "saeDaShade"); }
  for (const h of [4.6, 9, 12.9]) m.bend(line(0.25), h, h + 0.5, "saeDaShade"); m.prism([[X + 3, -7.4], [26.4, -11.9], [26.4, -14.4], [X + 3, -10]], 5.2, 5.6, STEEL, STEEL, { under: WHITE });
  // 옥상과 이름
  plant(m, H - 1.2, [[14, 0, 12, 10, 4.4], [0, 1, 12, 9, 3, "saeDaStone"], [-9, 2.4, 4, 6, 2.2]]); helipad(m, 4, 0.6, H + 3.4, 6, "roof"); { const o = { ink: "#2FA572", glow: 2.8, out: 0.35 }; m.plate(Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * 2 * Math.PI, u = 1.35 * Math.cos(t); return [-13.2 + u * 0.99, -6.9 - u * 0.141, H - 2.35 + 1.35 * Math.sin(t)]; }), paint("#2FA572", 0.6)); m.sign("東亞日報", -5.4, -7.8, H - 4.7, -98.1, 4.7, { ...o, most: 16 }); m.sign("동아일보", 2, 9.25, H - 4.7, 90, 4.7, { ...o, most: 18 }); m.sign("동아미디어센터", 12, -10.1, 11.2, -94.9, 1.9, { ink: "#EFEFEA", glow: 2.6, most: 14, out: 0.6 }); }
  m.wall([-12, -6.95], [-5, -7.95], 0, 4.2, "door"); m.spot([X, Y, H + 9.4], "red", { size: 2, blink: 2.4 }); if (!m.lod) { m.rim(C, H + 7.2, "white", { power: 0.5, size: 0.2 }); m.pool(-10, -12, 9, 0.8); }
}

// ── 청계광장 스프링(올든버그와 반 브루겐, 2006): 붉고 푸른 골이 감아 오르는 20 m의 다슬기 ──
const CRIMSON = paint("#A32C36", 0.05), COBALT = paint("#3C4688", 0.05), CREAM = paint("#E6D79A", 0.5), RIBBON = paint("#27409A", 0.12), SCARLET = paint("#B8322E", 0.12);
export function oldenburgspring(m) {
  put(m, -1430, 6977, 92, 6, 6); level(m, 0, -7); const step = m.lod > 1 ? 7 : m.lod ? 12 : 18, ribs = m.lod > 1 ? 1 : m.lod ? 3 : 5, turns = 8, top = 20.2, foot = 0.5, n = step * turns, ease = (t) => foot + (top - foot) * (1 - (1 - t) ** 1.55), size = (h) => 3.05 * Math.max(0, 1 - (h - foot) / (top - foot)) ** 0.93 + 0.03;
  // t번째 바퀴에서 바퀴 안의 높이 v(0…1)와 부푼 정도 w로 겉면의 한 점을 잡는다
  const on = (i, v, w) => { const t = i / n, c = (i / step) * 2 * Math.PI, h0 = ease(t), h1 = ease(Math.min(1, t + 1 / turns)), h = h0 + (h1 - h0) * v, belly = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, v / 0.9)), q = size(h) * belly * w; return [q * Math.cos(c), q * Math.sin(c), h]; }, all = Array.from({ length: n + 1 }, (_, i) => i), end = 0.88;
  for (let k = 0; k < ribs; k++) { const v = (x) => ((k + x) / ribs) * end; if (m.lod > 1) { sheet(m, [0, 0.55].map((x) => all.map((i) => on(i, v(x), 1))), CRIMSON); sheet(m, [0.55, 1].map((x) => all.map((i) => on(i, v(x), 1))), COBALT); continue; } sheet(m, [[0, 0.97], [0.22, 1.05], [0.44, 0.97]].map(([x, w]) => all.map((i) => on(i, v(x), w))), CRIMSON); sheet(m, [[0.44, 0.97], [1, 0.97]].map(([x, w]) => all.map((i) => on(i, v(x), w))), COBALT); }
  m.lathe(0, 0, [[2.6, foot], [size(4) * 0.84, 4], [size(8) * 0.84, 8], [size(12) * 0.84, 12], [size(16) * 0.82, 16], [0.02, top - 0.2]], CREAM, { n: m.lod ? 8 : 14 }); m.solid([[-3, -3], [3, -3], [3, 3], [-3, 3]], 8);
  m.lathe(0, 0, [[2.9, 0.2], [2.98, 1.6], [2.86, 2.7]], COBALT, { n: m.lod ? 10 : 20 }); // 맨 아래 바퀴가 시작하는 자리
  // 동쪽을 보는 둥근 입
  const e = m.lod > 1 ? 10 : m.lod ? 18 : 40, up = 0.2, ringAt = (s, q, wave = 0) => Array.from({ length: e + 1 }, (_, i) => { const t = (i / e) * 2 * Math.PI, R = q + (wave && i % 2 ? wave : 0); return [R * Math.cos(t), -3.95 - s * Math.cos(up) + R * Math.sin(t) * Math.sin(up), 2.75 + s * Math.sin(up) + R * Math.sin(t) * Math.cos(up)]; });
  sheet(m, [ringAt(-3, 2), ringAt(-1.3, 2.2)], COBALT); sheet(m, [ringAt(-1.3, 2.2), ringAt(-0.5, 2.3)], CRIMSON); sheet(m, [ringAt(-0.5, 2.3), ringAt(1.1, 2.42, 0.12)], CREAM); sheet(m, [ringAt(1.1, 2.42, 0.12), ringAt(1.1, 2.2), ringAt(0.2, 2), ringAt(-0.35, 1.5), ringAt(-0.55, 0.02)], CREAM, { dim: 0.12 }); if (!near(m)) return;
  { const strip = (pts, wide, skin) => sheet(m, [pts, pts.map(([a, b, h]) => [a + wide, b, h - wide * 0.35])], skin, { both: true }); strip([[-1.25, -4.9, 4.1], [-0.85, -4.45, 3.6], [-0.3, -4.1, 3], [0.2, -3.9, 2.4]], 0.42, RIBBON); strip([[-1.6, -4.85, 3.9], [-1.5, -4.4, 3.5], [-1.2, -4.1, 3.1], [-0.8, -3.9, 2.7]], 0.3, SCARLET); }
  m.lathe(0, 0, [[6.4, -2], [6.4, 0.35], [6, 0.35]], BASALT, { n: m.lod ? 14 : 28 }); m.lathe(0, 0, [[6, 0.32], [4.5, 0.5], [2, 0.6]], "lawn", { n: m.lod ? 14 : 28, smooth: true }); if (!m.lod) { for (let i = 0; i < 110; i++) { const t = i * 2.4, q = 3.5 + ((i * 0.618) % 1) * 2.4, a = q * Math.cos(t), b = q * Math.sin(t); if (b < -2 && Math.abs(a) < 2.9) continue; const w = 0.24, c = Math.cos(t * 3) * w, d = Math.sin(t * 3) * w, h = 1.3 + ((i * 0.37) % 1) * 0.8; m.plate([[a - c, b - d, 0.35], [a + c, b + d, 0.35], [a + c * 2.2, b + d * 2.2, h]], i % 3 ? "saeReed" : "lawn", { both: true }); } m.pool(0, -7.5, 8, 1); } // 둘레의 키 큰 풀
}

// ── 서울경찰청: 네모난 창이 줄줄이 난 잿빛 돌 판, 귀마다 어두운 띠창, 옥상의 둥근 통신탑 ──
export function seoulpolice(m) {
  put(m, -1946.3, 7601.2, 0.4, 66, 26); level(m, 6, -18); const A = 33.8, B = 13.8, H = 68, st = 3.9, up = st * 16, k = 4.6, W = "saePoWall", C = "saePoCorner", P = "saePoPlain", R = rect(-A, -B, A, B); m.ring(R, -9, 0, P, { blank: true });
  R.forEach((p, i) => { const q = R[(i + 1) % 4], l = i % 2 ? 2 * B : 2 * A, u = mix(p, q, k / l), v = mix(p, q, 1 - k / l); m.wall(p, u, 0, up, C); m.wall(u, v, 0, up, W); m.wall(v, q, 0, up, C); m.wall(p, q, up, H, P); }); m.cap(R, H - 1.4, "roofGreen"); m.solid(R, H);
  // 북쪽에 붙은 낮은 채: 좁고 긴 창이 난 빈 돌벽
  const L = [[-39.6, B], [39.4, B], [39.4, 52], [-39.6, 52]], low = 16.5; m.ring(L, -9, 0, P, { blank: true }); m.ring(L, 0, 6, "saePoSlit"); m.ring(L, 6, low, P); m.cap(L, low - 1, "roofGreen"); m.solid(L, low); if (m.lod > 1) m.cap(R, H, "roofGreen");
  // 통신탑
  const n = m.lod > 1 ? 8 : m.lod ? 12 : 20, X = -2, Y = 7, T = H - 1.4; m.lathe(X, Y, [[2.1, T], [2.1, T + 7], [4.4, T + 8.2], [4.4, T + 10.4], [2.5, T + 11.4], [2.5, T + 15.4], [3.7, T + 16.2], [3.7, T + 18], [1.9, T + 18.8], [1.9, T + 25], [0.05, T + 26]], "saePoMast", { n }); m.rod([X, Y, T + 25.6], [X, Y, T + 38], 0.5, WHITE, { thin: 0.12 }); if (!near(m)) return;
  R.forEach((p, i) => m.wall(R[(i + 1) % 4], p, H - 1.4, H, P, { blank: true })); L.forEach((p, i) => i && m.wall(L[(i + 1) % 4], p, low - 1, low, P, { blank: true }));
  helipad(m, -20, 5.4, H + 0.4, 5.6, "roofGreen"); for (let i = 0; i < 9; i++) m.box(-27 + i * 6.8, -6.4, 5.6, 8.6, T, T + 3.4, "louver", { roof: "dark" }); m.box(0, -11.4, 62, 0.4, T, T + 4, P); m.box(16, 6, 18, 8, T, T + 3.6, P, { roof: "roofGreen" }); m.spot([X, Y, T + 38], "red", { size: 2.4, blink: 2.4 });
  // 이름과 참수리: 앞뒤 벽의 빈 띠에
  const o = { ink: "#4C78B8", glow: 2.2, out: 0.25, most: 30 }, gold = paint("#C49A3E", 0.35); for (const [s, b, f] of [[1, -B, -90], [-1, B, 90]]) { m.sign("서울경찰청", -s * 13.5, b, up - 0.7, f, 7, o); const x = -s * 27.5, y = b - s * 0.2, w = 1.9, z = up + 2.8, ring = Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 2 * Math.PI; return [x + s * w * Math.cos(t), y, z + w * Math.sin(t)]; }); m.plate(ring, gold); m.plate([[x - s * 3, y, z + 0.6], [x - s * 0.6, y, z - 0.7], [x + s * 0.6, y, z - 0.7], [x + s * 3, y, z + 0.6], [x, y, z + 0.4]], gold); }
  // 남쪽 현관과 깃대
  awning(m, [-9, -B], [9, -B], 7, 5.2, { skin: P, under: WHITE, posts: 4, r: 0.45, light: 1 }); m.wall([-7, -B - 0.08], [7, -B - 0.08], 0, 4.4, "door"); m.sign("서울경찰청", 0, -B - 7.2, 5.3, -90, 1.1, { ink: "#E9EDF2", glow: 2.4, most: 12 }); for (const a of [15, 17, 19]) { m.rod([a, -B - 8, -1], [a, -B - 8, 11], 0.07, STEEL); m.plate([[a, -B - 8, 9.6], [a + 1.8, -B - 8, 9.4], [a + 1.8, -B - 8, 10.6], [a, -B - 8, 10.8]], WHITE, { both: true }); }
  plant(m, low - 1, [[-24, 34, 14, 20, 3.2], [2, 40, 22, 9, 2.4, P], [27, 30, 10, 26, 2.8, P], [2, 25, 18, 6, 1.8]]); for (let i = 0; i < 6; i++) for (const b of [15.2, 51]) m.box(-33 + i * 13, b, 0.12, 0.12, low, low + 1.1, STEEL); if (!m.lod) { m.pool(0, -B - 5, 9, 0.9); for (const [a, b, t] of [[-26, -20, 8], [-18, -23, 9], [26, -21, 8], [31, -25, 9]]) m.tree(a, b, t, 0); }
}

// ── 현대건설 계동사옥(1983): 끝까지 선 흰 돌기둥 사이의 갈색 띠와 푸른 창, 맨 위의 무지개 창틀 ──
export function hyundaigyedong(m) {
  put(m, -575.4, 7957.7, 1.43, 96, 38); level(m, 4, -24); const A = 49.9, B = 20.2, S = "saeHdStone", W = "saeHdBay", H = 62.6, rim = 59, foot = 57.4, w = 6.65, g = 0.42, R = rect(-A, -B, A, B), I = rect(-A + w, -B + w, A - w, B - w); m.ring(R, -9, 0, S, { blank: true }); m.ring(R, 0, foot, W); m.ring(R, foot, rim, "saeHdTop"); m.cap(R, rim - 0.4, "roofGreen", { holes: m.lod ? [] : [I] }); m.solid(R, H);
  const at = [(s, o) => [s, -B - o], (s, o) => [A + o, s], (s, o) => [-s, B + o], (s, o) => [-A - o, -s]], deep = 5.4; // 벽마다: 벽을 따라 s, 밖으로 o
  for (const k of [0, 1, 2, 3]) {
    const N = k % 2 ? 6 : 15, L = (N * w) / 2, F = at[k], box = (s, wide, o, thick, low, high) => { const [a, b] = F(s, o); m.box(a, b, k % 2 ? thick : wide, k % 2 ? wide : thick, low, high, S); };
    for (let i = 0; i <= N; i++) { const s = -L + i * w * (k % 2 ? (2 * B) / (N * w) : 1), end = i === 0 || i === N; if (m.lod > 1 && i % 2) continue; box(end ? s - Math.sign(s) * 0.6 : s, end ? 1.9 : 1.3, 0.3, 0.9, -4, i < 2 || i > N - 2 ? rim : foot - 2); if (!m.lod && i > 1 && i < N - 1) box(s, 1.7, 0.42, 1, foot - 2.3, foot - 1.5); }
    for (const c of [-1, 1]) box(c * (L - w / 2) * (k % 2 ? (2 * B) / (N * w) : 1), w * 0.98, 0.02, 0.3, foot + 0.1, rim);
    // 가운데 칸들의 무지개 틀과 그 위의 빈 돌벽
    const u = k % 2 ? (2 * B) / 6 : w, half = L * (k % 2 ? (2 * B) / (N * w) : 1) - u, z = foot - 1.9, q = (u - 1.3) / 2, top = z + q + 0.5; m.wall(F(-half, g), F(half, g), top, H, S); m.wall(F(half, -deep), F(-half, -deep), rim - 0.5, H, S); m.wall(F(half, g), F(half, -deep), rim - 0.5, H, S); m.wall(F(-half, -deep), F(-half, g), rim - 0.5, H, S); m.cap([F(-half, g), F(half, g), F(half, -deep), F(-half, -deep)], H, S);
    const e = m.lod > 1 ? 2 : m.lod ? 4 : 9; for (let i = 1; i < N - 1; i++) { const c = -half + (i - 0.5) * u, arch = (o) => Array.from({ length: e + 1 }, (_, j) => { const t = Math.PI * (1 - j / e); return [...F(c + q * Math.cos(t), o), z + q * Math.sin(t)]; }), line = [[...F(c - u / 2, g), z], ...arch(g), [...F(c + u / 2, g), z]], roof = line.map(([a, b]) => [a, b, top]); sheet(m, [line, roof], S); if (!m.lod) sheet(m, [arch(0.02), arch(g)], S, { dim: 0.25 }); }
  }
  // 옥상: 가운데의 높은 층과 헬기장
  m.box(-4, 1, 46, 13, rim - 0.4, H + 2.4, S, { roof: "roofGreen" }); if (!near(m)) return; helipad(m, -6, 1, H + 3, 5.6, "roofGreen"); m.box(24, 1, 9, 9, rim - 0.4, H + 1, "louver", { roof: "roof" }); if (!m.lod) { m.cap(I, rim - 0.4, "roofGreen"); m.box(-34, 2, 8, 7, rim - 0.4, H - 0.6, S, { roof: "roofGreen" }); }
  // 남쪽 현관 채
  mass(m, rect(-9.4, -B - 10, 13.8, -B - 0.9), -5, 6.6, "saeHdStone", { holes: { 0: [[1.6, 21.6, 0, 4.9, 3.4, "saeHdHall"]] } }); m.sign("현대건설", 2.2, -B - 10, 5.1, -90, 1.1, { ink: "#2E6B4A", glow: 1.6, most: 12, out: 0.2 });
  m.box(-22, -B - 44, 7.6, 1.8, -2, 0.5, BASALT); m.box(-22, -B - 44, 6.4, 1.1, 0.5, 3, BASALT); m.sign("現代", -22, -B - 44.55, 0.7, -90, 2.1, { ink: "#E8E6DE", glow: 0.8, most: 5.6, out: 0.08 }); // 길가의 이름돌
  if (!m.lod) { for (const [a, b, t] of [[-38, -28, 11], [-30, -30, 12], [-22, -28, 11], [-14, -30, 10], [22, -29, 12], [31, -28, 11], [40, -30, 12], [-40, -46, 9], [30, -44, 9]]) m.tree(a, b, t, 0); m.pool(2, -B - 13, 9, 0.9); }
}

// ── 삼성본관빌딩: 깊은 네모 창이 바둑판처럼 뚫린 하얀 돌집 ──
export function samsungbongwan(m) {
  put(m, -1628.7, 6222.6, 73.17, 60, 50); level(m, 0, -31); const G = "saeSmGrid", P = "saeSmPlain", H = 104, lo = 10.5, R = [[-26.7, -27.1], [28.5, -27.1], [28.5, -21.9], [33, -21.9], [33.5, 17.3], [28.3, 17.5], [28.3, 27.7], [-26.6, 27.7], [-26.5, 17.3], [-33.2, 16.5], [-33.2, -22.4], [-26.7, -22.4]], plain = [1, 2, 4, 5, 7, 8, 10, 11];
  m.ring(R, -9, 0, P, { blank: true }); const hall = inset(R, 2.6); m.ring(hall, 0, lo, "saeSmHall"); m.cap(R, lo, WHITE, { down: true, dim: 0.2 }); m.solid(R, H);
  R.forEach((p, i) => { const q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (plain.includes(i)) { m.wall(p, q, i === 11 || i === 10 ? 0 : lo, H, P); return; } m.wall(p, q, lo, lo + 1.6, P); m.wall(p, q, lo + 1.6, H - 4.4, G); m.wall(p, q, H - 4.4, H, P); if (m.lod > 1) return; const k = Math.round(l / 6.2); for (let j = 0; j <= k; j++) { const [a, b] = mix(p, q, j / k), n = out(p, q, -0.75), e = j === 0 ? 0.8 : j === k ? -0.8 : 0, t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; m.box(a + n[0] + t[0] * e, b + n[1] + t[1] * e, 1.5, 1.5, -5, lo, P); } }); // 아래는 굵은 돌기둥 사이로 물러난 유리
  m.cap(R, H - 1.4, "roof"); if (m.lod > 1) { m.cap(R, H, P); m.box(0, 3, 40, 24, H, H + 6, "saeSmBrown"); return; } R.forEach((p, i) => m.wall(R[(i + 1) % R.length], p, H - 1.4, H, P)); m.ring(inset(R, -0.3), H - 0.5, H, P); m.cap(inset(R, -0.3), H, P, { holes: [inset(R, 0.4)] }); m.cap(inset(R, -0.3), H - 0.5, P, { down: true });
  // 옥상: 붉은 띠를 두른 큰 옥탑과 헬기장, 동쪽의 냉각기 줄
  m.box(0, 4, 40, 24, H - 1.4, H + 6, P, { roof: "saeSmBrown" }); m.box(1.5, 4, 32, 18, H + 6, H + 6.15, "roofGreen"); helipad(m, 4, 4, H + 6.8, 6, "roofGreen"); for (let i = 0; i < 10; i++) m.box(-17 + i * 3.8, -12.6, 2.9, 5, H - 1.4, H + 2, "louver", { roof: "dark" }); for (const [a, b] of [[-31, 0], [31, 0]]) m.box(a, b, 3.4, 30, H - 1.2, H - 0.7, "roofGreen");
  // 앞뜰의 돌계단과 현관
  for (let i = 0; i < 5; i++) m.box(0, -30.6 - (4 - i) * 0.5, 50, 7 + (4 - i) * 0.02, -8, -1.6 + i * 0.32, "gidan", { roof: "paving" }); m.wall([-7, -24.7], [9, -24.7], 0, 4.6, "door"); awning(m, [-8, -26.8], [10, -26.8], 6, 5.4, { skin: STEEL, posts: 0, light: 1 }); m.sign("삼성본관", 1, -32.8, 5.6, -90, 1.3, { ink: "#F1F1EC", glow: 2.4, most: 12 }); m.sign("삼성본관빌딩", -30, -22.5, 7.2, -90, 1.3, { ink: "#4B5257", glow: 0.6, most: 5.8, out: 0.1 });
  m.spot([28, -26, H + 1], "red", { size: 2, blink: 2.4 }); m.spot([-28, 26, H + 1], "red", { size: 2, blink: 2.4 }); if (!m.lod) { m.pool(1, -34, 10, 0.9); for (const [a, b, t] of [[-24, -34, 8], [-15, -35, 9], [18, -35, 9], [27, -34, 8]]) m.tree(a, b, t, 0); }
}

// ── 부영태평빌딩(옛 삼성생명 본관, 1984): 귀가 둥근 붉은 갈색 돌띠와 구릿빛 유리띠, 앞의 낮은 채와 북 모양 층, 유리 전시관 ──
export function booyoung(m) {
  put(m, -1680, 6137.9, -64.31, 50, 50); level(m, 16, 27); const W = "saeBuBand", P = "saeBuStone", D = "saeBuDark", H = 101, n = m.lod > 1 ? 2 : m.lod ? 4 : 8, lo = 8, T = rounded(-25, -32.5, 4.5, 24.9, 7, n).slice(0, -1).map(([a, b]) => [a, b]);
  m.ring(T, -9, 0, P, { blank: true }); m.bend(T, 0, lo, "saeBuHall", { closed: true }); m.bend(T, lo, H - 9.6, W, { closed: true }); m.bend(T, H - 9.6, H - 5, D, { closed: true }); m.bend(T, H - 5, H, P, { closed: true }); m.cap(T, H - 1.2, "roofGreen"); m.solid(T, H);
  // 앞쪽의 낮은 채: 남서쪽은 비스듬하고 남동쪽 귀는 북처럼 둥글다
  const c = m.lod > 1 ? 3 : m.lod ? 6 : 12, turn = (r, from, to, k) => Array.from({ length: k + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / k) * Math.PI) / 180; return [22.6 + r * Math.cos(t), 14.7 + r * Math.sin(t)]; }), L = 47.4, Q = [[4.4, -24.5], [29.4, -0.4], ...turn(10.2, -30, 90, c), [4.4, 24.9]]; m.ring(Q, -9, 0, P, { blank: true }); m.bend(Q, 0, lo, "saeBuHall"); m.bend(Q, lo, L, W); m.cap(Q, L - 1.1, "roofGreen"); m.solid(Q, L);
  const O = turn(10.3, 0, 360, c * 2).slice(0, -1), U = turn(9.7, 0, 360, c * 2).slice(0, -1); m.bend(O, L - 1.1, L + 2, P, { closed: true }); m.bend(U, L + 2, L + 7, D, { closed: true }); m.prism(O, L + 7, L + 8.4, P, "roof", { under: SOOT }); m.cap(O, L + 2, P); if (m.lod > 1) { m.cap(T, H, "roofGreen"); return; }
  m.bend([...T].reverse(), H - 1.2, H, P, { closed: true }); m.bend([...Q].reverse(), L - 1.1, L, P);
  // 이름: 짙은 띠 위의 흰 글자와 원앙 표지
  { const o = { ink: "#F4F3EF", glow: 3, out: 0.2 }; m.sign("부영", 4.6, -15, H - 10.2, 0, 5.6, { ...o, most: 11 }); m.sign("사랑으로", 4.6, 5, H - 10.2, 0, 5.6, { ...o, most: 22 }); m.box(4.75, -6.6, 0.16, 5, H - 9.4, H - 5.2, WHITE); m.box(4.86, -6.6, 0.1, 4.3, H - 9.05, H - 5.55, paint("#E9E2E2", 0.5)); const oval = (y, z, a, b, skin) => m.plate(Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 2 * Math.PI; return [4.97, y + a * Math.cos(t), z + b * Math.sin(t)]; }), skin); oval(-5.9, H - 7.2, 1.2, 1.1, paint("#D8506A", 0.6)); oval(-7.7, H - 7.5, 0.55, 1.2, paint("#3F6FB4", 0.6)); m.sign("부영 사랑으로", -10, 25, H - 10, 90, 5, { ...o, most: 15 }); }
  // 옥상
  helipad(m, -11, -4, H + 1.6, 6.4, "roofGreen"); m.box(-11, -4, 14, 14, H - 1.2, H + 1.5, P); plant(m, H - 1.2, [[-1.5, 6, 3, 14, 3.4], [-10, 15, 9, 7, 3.6], [-13, -21, 9, 8, 2.8, P]]); plant(m, L - 1.1, [[9, -2, 5, 16, 2.6, P]]);
  // 거리 쪽 유리 현관
  m.box(8, 28.4, 17, 6.8, -3, 5.4, "saeBuGlass", { roof: "greenhouse" }); m.solid(rect(-0.5, 25, 16.5, 31.8), 5.4); m.wall([14, 31.9], [3, 31.9], 0, 4.2, "door"); m.sign("부영태평빌딩", 8, 32, 4.3, 90, 1.1, { ink: "#F4F3EF", glow: 2.6, most: 10 }); m.spot([-10, 24, H + 1], "red", { size: 2, blink: 2.4 }); m.spot([-10, -32, H + 1], "red", { size: 2, blink: 2.4 }); if (!m.lod) m.pool(8, 36, 10, 0.9);
}

// ── 부영태평빌딩 앞의 유리 전시관(옛 로댕갤러리): 물결처럼 휜 우윳빛 유리벽 ──
export function glasspavilion(m) {
  put(m, -1648.7, 6095.7, 13.52, 28, 22); level(m, 4, -15); const R = [[-15.9, -0.6], [-10.8, -7.9], [-7.3, -11.3], [-3.2, -13.5], [1.4, -13.8], [7.7, -11.8], [13.3, -8.1], [15.8, -4.5], [18, 3.7], [8.3, 6.2], [7.1, 9.6], [2.8, 14], [-7.9, 14], [-10.1, 11.7], [-8.7, 7.2], [-15.3, 5.4]], lid = (k, h) => [...R, R[0]].map(([a, b]) => [a * k, b * k, h]); m.ring(R, -5, 0, "saeBuStone", { blank: true }); m.bend(R, 0, 8.4, "saeBuGlass", { closed: true }); m.solid(R, 9);
  sheet(m, [lid(1.05, 8.4), lid(1.05, 8.8)], STEEL); sheet(m, [lid(1.05, 8.8), lid(0.75, 9.9), lid(0.4, 10.5), lid(0.02, 10.7)], "saeBuGlass"); if (!near(m)) return; m.cap(lid(1.05, 0).slice(0, -1).map(([a, b]) => [a, b]), 8.4, WHITE, { down: true }); m.box(-15, 14, 9, 14, -4, 6.4, "saeBuStone", { roof: "roof" }); m.wall([1, -13.92], [6, -12.5], 0, 3.4, "door"); if (!m.lod) m.pool(3, -18, 8, 0.9);
}

// ── CJ제일제당센터(2010): 동쪽으로 휘어 물러나는 푸른 유리벽, 지붕 위로 선 유리막과 꽃잎 표지, 앞을 두른 낮은 채 ──
export function cjcenter(m) {
  put(m, 820.8, 6386.8, 3.47, 60, 44); level(m, -10, -30); const G = "saeCjGlass", E = "saeCjSide", H = 83, lo = 8.4, n = m.lod > 1 ? 4 : m.lod ? 7 : 14, X0 = -39, X1 = 15.6, sweep = (t) => [X0 + (X1 - X0) * t, -20.6 + 11.7 * t - 22 * t * (1 - t)], F = Array.from({ length: n + 1 }, (_, i) => sweep(i / n)), T = [...F, [X1, 25.3], [X0, 25.3]], e = F.length;
  m.ring(T, -9, 0, "saeCjStone", { blank: true }); m.bend(F, 0, lo, "saeCjHall"); m.bend(F, lo, H, G); m.bend(F, H, H + 5.4, "saeCjScreen"); for (const [i, s] of [[e - 1, E], [e, E], [e + 1, E]]) { const p = T[i], q = T[(i + 1) % T.length]; m.wall(p, q, 0, lo, i === e ? "saeCjStone" : "saeCjHall"); m.wall(p, q, lo, H, s); m.wall(p, q, H, H + 1.2, "saeCjStone"); } m.cap(T, H, "roof"); m.solid(T, H);
  // 동쪽과 앞을 두른 낮은 채: 옥상 정원
  const V = [...[[-12.3, -27.9], [-6.8, -28.2], [4.7, -28], [16.1, -27], [28, -25], [37.8, -22.8]]], K = 24.2, S = [...V, [37.8, 24.9], [15.7, 24.9], [15.7, -8.6], [6, -13.9], [-2, -17.2], [-12.3, -20.1]]; m.ring(S, -9, 0, "saeCjStone", { blank: true }); m.bend(V, 0, lo, "saeCjHall"); m.bend(V, lo, K, G); m.wall([37.8, -22.8], [37.8, 24.9], 0, lo, "saeCjHall"); m.wall([37.8, -22.8], [37.8, 24.9], lo, K, E); m.wall([37.8, 24.9], [15.7, 24.9], 0, K, E); m.wall([-12.3, -20.1], [-12.3, -27.9], 0, lo, "saeCjHall"); m.wall([-12.3, -20.1], [-12.3, -27.9], lo, K, "saeCjFold"); m.cap(S, K - 1.1, "roof"); m.solid(S, K); if (m.lod > 1) { m.cap(S, K, "lawn"); return; }
  S.forEach((p, i) => i < 7 && m.wall(S[i + 1], p, K - 1.1, K, "saeCjStone")); m.bend([...F].reverse(), H, H + 5.4, "saeCjScreen"); for (const h of [H + 5.3, H]) for (let i = 0; i < n; i++) m.rod([...F[i], h], [...F[i + 1], h], 0.14, STEEL, { sides: 4 });
  // 앞면 오른쪽에 덧댄 비스듬한 유리 한 겹
  { const k = m.lod ? 4 : 8, at = (t, h) => { const [a, b] = sweep(t); return [a - 0.15, b - 0.55, h]; }, low = 0.7, foot = Array.from({ length: k + 1 }, (_, i) => at(low + ((1 - low) * i) / k, K - 1)), head = Array.from({ length: k + 1 }, (_, i) => at(low + 0.09 + ((0.91 - low) * i) / k, 61 - (6 * i) / k)); sheet(m, [foot, head], "saeCjFold", { windows: true }); m.plate([at(low, K - 1), at(low + 0.09, 61), [...sweep(low + 0.09), 61], [...sweep(low), K - 1]], "saeCjStone", { both: true }); for (let i = 0; i < k; i++) m.rod(head[i], head[i + 1], 0.16, WHITE, { sides: 4 }); m.rod(foot[0], head[0], 0.16, WHITE, { sides: 4 }); if (!m.lod) { m.line(foot[0], head[0], "white", { power: 0.9, size: 0.12 }); m.line(head[0], head[k], "white", { power: 0.9, size: 0.12 }); } }
  // 서쪽 옆벽의 세로살, 남서쪽 모서리의 밝은 틈
  for (let i = 0; i <= (m.lod ? 6 : 14); i++) { const b = -15 + (i * 39) / (m.lod ? 6 : 14); m.box(X0 - 0.3, b, 0.6, 0.14, lo, H + 1.2, "saeCjStone"); } m.wall([X0 - 0.06, -16], [X0 - 0.06, -19.6], 0, H, "saeCjSlot"); m.rod([X0, -20.7, 0], [X0, -20.7, H + 5.4], 0.2, STEEL, { sides: 4 });
  // 표지: 흰 글자와 꽃잎 셋
  { const h = H - 3.4, b = -22.9; m.sign("CJ", -34.4, -21.6, h, -90, 7.4, { ink: "#F4F6F7", glow: 3, most: 9, out: 0.6 }); const petal = (a, z, turn, skin) => m.plate(Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * 2 * Math.PI, u = 1.75 * Math.cos(t), v = 1.25 * Math.sin(t) * (1 + 0.35 * Math.cos(t)), k = (turn * Math.PI) / 180; return [a + u * Math.cos(k) - v * Math.sin(k), b, z + u * Math.sin(k) + v * Math.cos(k)]; }), skin); petal(-29.6, h + 6.6, 75, paint("#4AA5D8", 0.8)); petal(-27.8, h + 4.2, -15, paint("#E9A93A", 0.8)); petal(-30.1, h + 2.4, -120, paint("#D8453A", 0.8)); }
  // 옥상과 정원, 현관
  helipad(m, -20, 8, H + 6, 6.4, "roof"); m.box(-20, 8, 15, 15, H, H + 5.9, "louver"); plant(m, H, [[-2, 10, 14, 18, 4.6], [-32, 12, 6, 16, 3.4]]); m.box(27, 4, 15, 34, K - 1.1, K - 0.6, "lawn"); m.box(27, -14, 7, 5, K - 0.6, K + 2.4, "saeCjHall", { roof: "roof" }); m.box(4, -21.5, 20, 6, K - 1.1, K - 0.6, "lawn");
  awning(m, [-34, -21.4], [-20, -22.6], 5, 5.4, { skin: STEEL, posts: 0, light: 1 }); m.wall([-32, -22], [-25, -22.6], 0, 4.4, "door"); m.sign("CJ제일제당센터", -27, -27.2, 5.8, -95, 1.2, { ink: "#F4F6F7", glow: 2.6, most: 12 }); m.spot([-38, 24, H + 2], "red", { size: 2, blink: 2.4 }); if (!m.lod) { m.pool(-27, -27, 9, 0.9); m.pool(12, -33, 9, 0.9); for (const [a, b, t] of [[-20, -31, 8], [-8, -34, 9], [4, -34.5, 8], [16, -33.5, 9], [28, -31, 8]]) m.tree(a, b, t, 1); for (const a of [20, 24, 30, 34]) m.box(a, 12 - (a % 5) * 3, 1.6, 6, K - 0.6, K + 0.3, "turf"); }
}
