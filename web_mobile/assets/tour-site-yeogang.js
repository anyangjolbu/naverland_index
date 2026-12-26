// 여의도와 마포, 문래와 양평동의 큰 건물: 한화손해보험빌딩, 오투타워, 원센티널, 앙사나 레지던스, 증권가의 세 빌딩, The-K타워, ABL타워, 금융투자센터,
// 중소기업중앙회, S-OIL 본사, CJ ENM 센터, KBS미디어센터, 마포구청, 롯데홈쇼핑, GS강서타워
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261227bangbae3";
import { awning, DARK, helipad, inset, mass, mix, out, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae3";
import { put } from "./tour-site-hanok.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }, INK = "#F3F5F4"; // 바닥을 [a, b] 자리의 땅에 맞춘다
const under = (m, ring, skin) => m.ring(ring, -5, 0, skin, { blank: true });
const face = (p, q) => { const d = out(p, q, 1); return (Math.atan2(d[1], d[0]) * 180) / Math.PI; }, tag = (m, text, p, q, t, h, tall, more) => m.sign(text, ...mix(p, q, t), h, face(p, q), tall, more); // 벽 p-q에 붙인 이름
const strip = (m, p, q, s, t, h, k, skin, d, top = skin) => { const o = out(p, q, d), u = mix(p, q, s), v = mix(p, q, t); m.prism([u, [u[0] + o[0], u[1] + o[1]], [v[0] + o[0], v[1] + o[1]], v], h, k, skin, top, { under: top }); }; // 벽 앞으로 d만큼 내민 판
const lamps = (m, h, ...at) => { for (const p of at) m.spot([...p, h], "red", { size: 2.2, blink: 2.4 }); };
const IVORY = paint("#D8D4CA", MADE.stone), GRANITE = paint("#A79C8F", MADE.stone), SILVER = paint("#BFC5C8", MADE.metal), PINK = paint("#B0A196", MADE.stone), NAVY = paint("#2E3A4E", MADE.metal);
// 지붕 난간의 안쪽 면
const inside = (m, ring, low, high, skin, blank = true) => [...ring].reverse().forEach((p, i, r) => m.wall(p, r[(i + 1) % r.length], low, high, skin, { blank }));

// ── 한화손해보험빌딩: 옅은 풀빛 유리와 흰 돌 밑동. 큰 네거리를 보는 귀퉁이의 깎은 면이 아래로 갈수록 접히며 좁아진다 ──
export function hanwhasonbo(m) {
  put(m, -6282.2, 1968.8, 38.75, 34, 34); level(m, -22, 20); const G = "ygHanGlass", S = "ygHanStone", low = 17, F = 4.1, H = low + F * 29;
  const R = [[11.7, -17.7], [17.3, -12.1], [18.2, 14.7], [15.3, 18.5], [-9.7, 18.1], [-18.2, 9.5], [-18.2, -17.7]]; under(m, R, S); m.ring(R, 0, low, S); m.solid(R, H); m.cap(R, H - (near(m) ? 4 : 0), "roofGreen");
  if (!near(m)) { m.ring(R, low, H, G); return; }
  for (const i of [0, 1, 2, 6]) m.wall(R[i], R[(i + 1) % 7], low, H, G);
  // 귀퉁이를 깎은 폭: [아래 층, 위 층, 폭]. 사이의 한 층은 기운 면으로 잇는다
  const tiers = [[2, 7, 3.6], [8, 13, 5], [14, 24, 6.6], [25, 29, 8.6]], cut = (c) => [[-18.2 + c, 18.1], [-18.2, 18.1 - c]], P = R[3], Q = R[6], E = [-19.9, -17.7];
  const slope = (a, b, c, d, h, k) => m.plate([[...a, h], [...b, h], [...c, k], [...d, k]], G), edge = (p, h, q, k) => m.rod([...p, h], [...q, k], 0.17, SILVER, { sides: 4 });
  { const [u, v] = cut(3.6), h = low + F * 2; m.wall(P, u, low, h, G); slope([-14.6, 18.1], [-19.9, 11.6], v, u, low, h); slope([-19.9, 11.6], E, Q, v, low, h); m.plate([[...Q, low], [...Q, h], [...E, low]], G); edge(u, low, u, h); edge([-19.9, 11.6], low, v, h); }
  tiers.forEach(([s, t, c], i) => { const [u, v] = cut(c), h = low + F * s, k = low + F * t; m.wall(P, u, h, k, G); m.wall(u, v, h, k, G); m.wall(v, Q, h, k, G); edge(u, h, u, k); edge(v, h, v, k); const next = tiers[i + 1]; if (!next) return; const [x, y] = cut(next[2]), z = k + F; m.plate([[...P, k], [...u, k], [...x, z], [...P, z]], G); slope(u, v, y, x, k, z); m.plate([[...v, k], [...Q, k], [...Q, z], [...y, z]], G); edge(u, k, x, z); edge(v, k, y, z); });
  inside(m, inset(R, 0.4), H - 4, H, "ygHanTop"); m.ring(inset(R, -0.12), H - 0.5, H + 0.15, SILVER); m.ring(inset(R, -0.3), low - 0.6, low + 0.5, IVORY); m.cap(inset(R, -0.3), low + 0.5, IVORY);
  for (let i = 0; i < 5; i++) m.box(-10 + i * 5.4, 0, 0.5, 33, H - 0.9, H - 0.3, WHITE); for (const b of [-7, 8]) m.box(0, b, 34, 0.5, H - 0.9, H - 0.3, WHITE); helipad(m, 1, 1, H + 0.2, 5.6); if (m.lod) return;
  tag(m, "한화손해보험", R[3], R[4], 0.5, H - 4.3, 3.2, { ink: INK, glow: 3.2, most: 22 }); tag(m, "한화투자증권", R[5], R[6], 0.5, H - 4.3, 3.2, { ink: INK, glow: 3.2, most: 22 });
  strip(m, R[4], R[5], 0.2, 0.8, 5.4, 6, WHITE, 3); strip(m, R[3], R[4], 0.55, 0.95, 5.4, 6, WHITE, 3); m.pool(-17, 17, 10, 0.9); m.pool(4, 22, 9, 0.6); lamps(m, H + 1, R[1], R[6]);
}

// ── 오투타워: 양끝이 둥근 감청색 유리 몸에 은빛 가로띠. 옥상의 작은 몸은 살이 뻗은 둥근 테를 썼다 ──
export function otwotower(m) {
  put(m, -6232.8, 1892, -52.1, 50, 24); level(m, -28, -14); const n = m.lod > 1 ? 4 : m.lod ? 6 : 10, pill = (l, r, k = n, b = 0) => [...arc(-l, b, r, 90, 270, k), ...arc(l, b, r, -90, 90, k)], R = pill(14.6, 12.2), low = 8, H = 116, T = 133;
  m.bend(pill(14.6, 11.4), -5, low, "ygO2Base", { closed: true, v: 5 }); m.bend(R, low, H, "ygO2Glass", { closed: true }); m.cap(R, low, DARK, { down: true, dim: 0.3 }); m.cap(R, H - 1.2, "roof"); m.solid(R, H);
  const D = pill(11.6, 8.4, n, 1.6), W = pill(11.6, 12.4, n, 1.6); m.bend(D, H - 1.2, T, "ygO2Glass", { closed: true }); m.cap(D, T, "roofGreen"); if (!near(m)) return;
  m.bend(R, H - 1.2, H, NAVY, { closed: true, flip: true }); m.bend(pill(14.6, 12.45), H - 0.9, H + 0.2, SILVER, { closed: true });
  // 살이 뻗은 둥근 테
  m.bend(W, T - 1.6, T - 0.9, SILVER, { closed: true }); m.bend(W, T - 1.6, T - 0.9, SILVER, { closed: true, flip: true }); if (m.lod) return; m.bend(pill(11.6, 10.4, n, 1.6), T - 1.1, T - 0.85, SILVER, { closed: true });
  const spokes = [...arc(-11.6, 1.6, 1, 96, 264, 7), ...arc(11.6, 1.6, 1, -84, 84, 7)]; for (const [a, b] of spokes) { const c = a < 0 ? -11.6 : 11.6, d = [a - c, b - 1.6]; m.rod([c + d[0] * 8.3, 1.6 + d[1] * 8.3, T - 0.4], [c + d[0] * 12.3, 1.6 + d[1] * 12.3, T - 1.2], 0.14, SILVER, { sides: 4 }); } for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.rod([-9.2 + i * 4.6, 1.6 + s * 8.3, T - 0.4], [-9.2 + i * 4.6, 1.6 + s * 12.3, T - 1.2], 0.14, SILVER, { sides: 4 });
  helipad(m, 4, 1.6, T + 0.6, 5.4); awning(m, [-9, -11.4], [9, -11.4], 5, 5.2, { skin: SILVER, posts: 4, light: 1 }); m.sign("오투타워", 0, -16.5, 5.9, -90, 1.5, { ink: INK, glow: 2.8, most: 10 }); m.rim(W, T - 0.8, "white", { power: 0.4, size: 0.12 }); lamps(m, T + 1.6, [-19, 1.6], [19, 1.6]);
}

// ── 원센티널(옛 신한투자증권): 분홍빛 화강석 네 기둥 몸 사이로 유리 홈이 서고, 꼭대기에 둥근 유리 통과 돌 테를 얹었다. 네거리 쪽 귀퉁이에 휜 전광판 ──
export function onecentinel(m) {
  put(m, -6166, 2055.7, 215.54, 42, 42); level(m, -26, -28); const S = "ygSenStone", G = "ygSenBay", low = 14.2, H = 112, q = 21, c = 3.7, w = 1.6, d = 3.4;
  const side = [[-q + c, -q], [-w, -q], [-w, -q + d], [w, -q + d], [w, -q], [q - c, -q]], turn = (k) => ([a, b]) => { const t = (k * Math.PI) / 2, x = Math.round(Math.cos(t)), y = Math.round(Math.sin(t)); return [a * x - b * y, a * y + b * x]; }, R = [0, 1, 2, 3].flatMap((k) => side.map(turn(k)));
  under(m, R, S); m.ring(R, low, H, S, (i) => (i % 6 === 2 ? { skin: G } : i % 6 === 1 || i % 6 === 3 ? { blank: true } : {})); m.solid(R, H); m.cap(R, H, "roof");
  const n = m.lod > 1 ? 10 : m.lod ? 16 : 32; m.lathe(0, 0, [[14, H - 0.5], [14, 128.5]], "ygSenDrum", { n }); m.lathe(0, 0, [[14, 128.5], [16.6, 130.2], [16.6, 133.6], [15.6, 134.4], ...(near(m) ? [[14.6, 134.4], [14.6, 131.6]] : [])], PINK, { n }); m.cap(circle(0, 0, 14.7, n), near(m) ? 131.7 : 134.3, "roofGreen");
  // 수평으로 늘린 아래층: 유리로 두른 상가
  const P = [[-25, -21], [-21, -25], [21, -25], [21, 21], [-25, 21]]; under(m, P, S); m.ring(P, 0, low, "ygSenShop"); m.cap(P, low, "deckRoof"); m.solid(P, low); if (!near(m)) return;
  m.ring(inset(P, -0.25), low - 1.1, low + 0.5, PINK); m.cap(inset(P, -0.25), low + 0.5, PINK, { holes: [inset(P, 0.6)] }); inside(m, inset(P, 0.6), low, low + 0.5, PINK); m.ring(inset(R, -0.25), H - 0.9, H + 1, PINK, (i) => (i % 6 === 1 || i % 6 === 2 || i % 6 === 3 ? null : {})); m.box(0, 0, 19, 19, 131.6, 134.6, "roofGreen", { turn: 45 }); helipad(m, 0, 0, 135.2, 5.4);
  for (let k = 0; k < 4; k++) { const f = turn(k); for (const s of [-1, 1]) m.box(...f([s * 13.4, -13.4]), 7, 7, H - 0.5, H + 5.4, S, { roof: "roof", blank: true }); } if (m.lod) return; // 귀퉁이의 낮은 탑
  // 네거리를 보는 휜 전광판
  const L = arc(-q + 5.2, -q + 5.2, 6.4, 180, 270, 8), wrap = [[-q - 1.2, -q + 13], ...L, [-q + 13, -q - 1.2]]; m.bend(wrap, 24, 41, "led"); m.bend(inset([...wrap, [-q + 13, -q + 1], [-q + 1, -q + 13]], -0.02).slice(0, wrap.length), 23.3, 24, DARK); m.bend(wrap, 41, 41.7, DARK); m.cap([...wrap, [-q + 13, -q], [-q, -q + 13]], 41.7, DARK); m.cap([...wrap, [-q + 13, -q], [-q, -q + 13]], 23.3, DARK, { down: true });
  m.sign("ONE CENTINEL", 6, -25, 10.9, -90, 1.7, { ink: INK, glow: 3, most: 20 }); awning(m, [-3, -25], [15, -25], 3.6, 4.6, { skin: NAVY, light: 1 }); m.wash([-17, -21.1], [17, -21.1], low + 1, 60, "warm", { power: 0.22 }); m.lathe(0, 0, [[16.68, 130.6], [16.68, 130.9]], paint("#E8D9BC", 1.4), { n }); lamps(m, 136, [12, 8], [-12, -8]);
}

// ── 앙사나 레지던스 여의도: 흰 격자에 두 층씩 묶은 세로 창, 아래는 높은 아치, 꼭대기는 층층이 물러난 짙푸른 유리 ──
export function angsana(m) {
  put(m, -6247.2, 1999.8, 218.83, 42, 29); level(m, 0, -20); const S = "ygAngGrid", R = rect(-21.2, -14.6, 21, 14.6), low = 27.2, top = low + 6.6 * 27, H = 249.9; under(m, R, "ygAngWall"); m.ring(R, 0, low, "ygAngWall"); m.ring(R, low, top, S); m.solid(R, H);
  const A = inset(R, 1), B = [[-20, -12.4], [4, -12.4], [4, 12.4], [-20, 12.4]], C = [[4, -10], [18.4, -10], [18.4, 10], [4, 10]], n = "ygAngNavy"; m.cap(R, top, IVORY); m.ring(A, top, top + 11, "ygAngBelt"); m.cap(A, top + 11, "deckRoof"); m.ring(B, top + 11, H, n); m.cap(B, H - (near(m) ? 1.4 : 0), "roof"); m.ring(C, top + 11, H - 14, n, (i) => (i === 3 ? null : {})); m.cap(C, H - 14 - (near(m) ? 1.4 : 0), "roof"); if (!near(m)) return;
  inside(m, inset(B, 0.4), H - 1.4, H, NAVY); m.ring(inset(R, -0.35), low - 1.2, low, IVORY); m.cap(inset(R, -0.35), low, IVORY); m.cap(inset(R, -0.35), low - 1.2, IVORY, { down: true, dim: 0.3 }); m.ring(inset(R, -0.3), top - 0.4, top + 1.2, IVORY); m.cap(inset(R, -0.3), top + 1.2, IVORY, { holes: [A] }); for (const [r, h] of [[A, top + 11], [B, H], [C, H - 14]]) m.ring(inset(r, -0.12), h - 0.6, h + 0.1, IVORY, (i) => (r === C && i === 3 ? null : {})); if (m.lod) return;
  // 아치 창
  const arch = (p, q, t, w, h, k) => { const u = mix(p, q, t), o = out(p, q, 0.08), l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; m.plate([[-w / 2, h], [w / 2, h], ...arc(0, k - w / 2, w / 2, 0, 180, 6)].map(([x, y]) => [u[0] + o[0] + e[0] * x, u[1] + o[1] + e[1] * x, y]), "ygAngArch"); };
  for (let i = 0; i < 4; i++) { const p = R[i], q = R[(i + 1) % 4], big = i % 2 ? 3 : 5, small = i % 2 ? 6 : 9; for (let k = 0; k < big; k++) arch(p, q, (k + 0.5) / big, 5.4, 0.4, 14.6); for (let k = 0; k < small; k++) arch(p, q, (k + 0.5) / small, 2.7, 17.2, 24.6); }
  m.sign("ANGSANA RESIDENCES", 0, -14.7, 15.2, -90, 1.2, { ink: "#4A4337", glow: 2.6, most: 24 }); awning(m, [-4.4, -14.6], [4.4, -14.6], 4, 5, { skin: NAVY, posts: 2, light: 1 }); m.wash([-21, -14.8], [21, -14.8], 0.5, low, "warm", { power: 0.28 }); m.rim(inset(A, -0.2), top + 11.3, "warm", { power: 0.4, size: 0.14 }); lamps(m, H + 1, B[0], B[2]);
}

// ── 국제금융로2길에 나란히 선 90m짜리 빌딩 셋. 크기는 같고 겉이 다르다 ──
// 현대차증권빌딩: 상앗빛 돌 틀 안의 세로 유리, 꼭대기에는 하늘이 보이는 돌 틀
export function hmsec(m) {
  put(m, -6140.5, 1974, 39.19, 31, 35); level(m, 0, -21); const R = rect(-15.4, -17.7, 15.2, 17.8), S = "ygHmStone", G = "ygHmGlass", low = 9.4, H = 83; under(m, R, S); m.ring(R, 0, low, "ygHmBase"); m.solid(R, H);
  m.ring(R, low, H, S, (i) => (near(m) ? null : {})); m.cap(R, H, "roof"); if (!near(m)) { m.ring(R, H, 90.6, IVORY); m.cap(R, 90.6, "roof"); return; }
  R.forEach((p, i) => { const q = R[(i + 1) % 4], s = 0.27; m.wall(p, mix(p, q, s), low, H, S); m.wall(mix(p, q, s), mix(p, q, 1 - s), low, H, G); m.wall(mix(p, q, 1 - s), q, low, H, S); for (const t of [s - 0.012, 1 - s - 0.012]) strip(m, p, q, t, t + 0.024, low, H, IVORY, 0.5); });
  const T = inset(R, -0.3), I = inset(R, 2); m.ring(T, H - 1, 86.4, IVORY); m.cap(T, H - 1, IVORY, { down: true, dim: 0.3 }); m.cap(T, 86.4, IVORY, { holes: [I] }); inside(m, I, H, 86.4, IVORY); m.ring(T, 89.2, 90.6, IVORY); m.cap(T, 90.6, IVORY, { holes: [I] }); inside(m, I, 89.2, 90.6, IVORY); m.cap(T, 89.2, IVORY, { holes: [I], down: true, dim: 0.3 });
  T.forEach((p, i) => { const q = T[(i + 1) % 4]; for (const t of [0.04, 0.27, 0.5, 0.73]) { const [a, b] = mix(mix(p, q, t), mix(I[i], I[(i + 1) % 4], t), 0.45); m.box(a, b, 1.5, 1.5, 86.4, 89.2, IVORY, { roof: null }); } }); m.box(0, 6, 27, 0.8, 89.6, 90.6, IVORY); m.box(4, 0, 0.8, 32, 89.6, 90.6, IVORY); m.box(-4, 10, 12, 9, H, 88, "louver", { roof: "roof" }); helipad(m, -4, 10, 88.6, 4.2); if (m.lod) return;
  m.sign("현대차증권빌딩", 0, -17.8, 5.6, -90, 1.5, { ink: "#33465E", glow: 2.8, most: 14 }); awning(m, [-7, -17.7], [7, -17.7], 4, 4.6, { skin: IVORY, posts: 4, light: 1 }); m.wash([-15.4, -17.9], [15.2, -17.9], low, 40, "warm", { power: 0.2 });
}
// SK증권빌딩: 풀빛 유리에 옅은 돌 귀퉁이, 꼭대기는 안으로 기운 풀빛 유리 지붕
export function sksec(m) {
  put(m, -6108.8, 1997.3, 38.37, 31, 34); level(m, 0, -21); const R = rect(-15.7, -17.1, 15.8, 17.2), I = inset(R, 3.6), G = "ygSkGlass", low = 9, H = 84; under(m, R, "ygSkBase"); m.ring(R, 0, low, "ygSkBase"); m.ring(R, low, H, G); m.solid(R, H);
  R.forEach((p, i) => { const j = (i + 1) % 4; m.plate([[...p, H], [...R[j], H], [...I[j], 90], [...I[i], 90]], "ygSkTop"); }); m.cap(I, near(m) ? 87 : 90, "roofGreen"); if (!near(m)) return; inside(m, I, 87, 90, "ygSkTop");
  for (const [a, b] of R) m.box(a * 0.93, b * 0.935, 2.5, 2.5, low - 0.6, H + 0.4, "ygSkPier", { roof: GRANITE }); m.ring(inset(R, -0.2), H - 0.3, H + 0.5, SILVER); m.ring(inset(R, -0.25), low - 0.7, low + 0.6, GRANITE); m.cap(inset(R, -0.25), low + 0.6, GRANITE); m.ring(inset(I, -0.1), 89.6, 90.3, SILVER); plant(m, 87, [[5, 5, 8, 7, 4.6, "ygSkPier"]]); helipad(m, -4, -5, 88, 4.4); if (m.lod) return;
  m.sign("SK증권빌딩", 0, -17.4, 6, -90, 1.6, { ink: INK, glow: 2.8, most: 12 }); awning(m, [-6, -17.1], [6, -17.1], 4, 4.6, { skin: STEEL, posts: 3, light: 1 }); m.rim(inset(R, -0.4), H, "white", { power: 0.35, size: 0.12 });
}
// 유화증권빌딩: 옆벽은 작은 네모 창이 두 줄뿐인 상앗빛 돌, 앞뒤는 돌기둥을 사이에 두고 둥글게 나온 유리
export function yuhwasec(m) {
  put(m, -6201.7, 1924.3, 37.74, 31, 34); level(m, 0, -21); const S = "ygYuStone", W = "ygYuWall", G = "ygYuGlass", low = 8.4, H = 83, x = 15.5, y = 13.4, R = rect(-x, -17.1, x, 17.1); m.solid(R, H); const n = m.lod ? 2 : 4;
  const K = rect(-x, -y, x, y); under(m, R, W); m.ring(R, 0, low, "ygYuBase"); m.cap(R, low, IVORY); m.ring(K, low, H, W, (i) => (i % 2 && near(m) ? null : {})); m.cap(K, H, "roof"); m.ring(inset(K, 0.6), H, 90, "ygYuCrown"); m.cap(inset(K, 0.6), 90, "roof");
  for (const s of [-1, 1]) { // 앞뒤의 유리 배 둘과 그 사이의 돌기둥
    for (const t of [-1, 1]) { const c = t * 9, line = [[c - 5.6, y], [c - 5.6, y + 1.4], ...arc(c, y + 1.4, 5.6, 180, 0, n, 2.3), [c + 5.6, y]].reverse().map(([a, b]) => [a, b * s]), run = s > 0 ? line : line.reverse(); m.bend(run, low, H - 5, G); m.cap(run, H - 5, "roof"); }
    const p = rect(-3.4, s > 0 ? y : -y - 2.2, 3.4, s > 0 ? y + 2.2 : -y); m.prism(p, low, H - 1, W, IVORY);
  }
  if (!near(m)) return; for (const [p, q] of [[K[1], K[2]], [K[3], K[0]]]) { m.wall(p, mix(p, q, 0.38), low, H, W); m.wall(mix(p, q, 0.38), mix(p, q, 0.62), low, H, S); m.wall(mix(p, q, 0.62), q, low, H, W); }
  m.ring(inset(K, -0.2), H - 0.7, H + 0.5, IVORY); m.cap(inset(K, -0.2), H + 0.5, IVORY, { holes: [inset(K, 0.6)] }); m.ring(inset(R, -0.2), low - 0.7, low + 0.5, IVORY); helipad(m, 5, 2, 90.8, 4.6); if (m.lod) return;
  m.sign("유화증권", 0, -15.7, 76, -90, 1.7, { ink: "#3B4B5C", glow: 2.8, most: 10 }); awning(m, [-6, -17.1], [6, -17.1], 4, 4.4, { skin: IVORY, posts: 2, light: 1 }); m.wash([-15.6, y], [-15.6, -y], low, 44, "warm", { power: 0.2 });
}

// ── The-K타워: 돌기둥이 늘어선 높은 로비 위에 유리 상자 셋을 쌓고, 상자마다 네거리 쪽 귀퉁이를 파서 하늘 정원을 두었다. 지붕은 살로 덮였다 ──
export function thektower(m) {
  put(m, -6037, 1721.5, 218.31, 66, 40); level(m, 0, -26); const G = "ygKGlass", F = "ygKFin", C = paint("#D2CCBE", MADE.stone), low = 22, H = 106, T = 120, R = [[32.3, -20.4], [32.4, 22], [-27.3, 21.7], [-27.3, 3.7], [-35.7, 2.4], [-36.3, -20.4]]; under(m, R, "ygKBase"); m.solid(R, H);
  if (!near(m)) { m.ring(R, 0, low, F); m.ring(R, low, T, G); m.cap(R, T, "ygKRoof"); return; }
  m.ring(inset(R, 1.6), 0, low, F); m.cap(R, low, C, { down: true, dim: 0.35 }); // 로비는 조금 들어가고 돌기둥이 상자를 받친다
  R.forEach((p, i) => { if (i === 3) return; const q = R[(i + 1) % 6], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / (m.lod ? 6.6 : 3.3)), o = out(p, q, -0.75); for (let k = 0; k < n; k++) { const [a, b] = mix(p, q, k / n); m.box(a + o[0], b + o[1], i % 2 ? 1.5 : 0.85, i % 2 ? 0.85 : 1.5, 0, low, C, { roof: null, turn: 0 }); } });
  for (const [h, k, e] of [[low, 38, 0], [38, 72, 12.6], [72, 105, 12.6]]) { mass(m, R, h, k, G, { roof: null, v: 0, corners: e ? [[0, 8.4, 8.4, h + 0.8, h + e]] : [], inside: "ygKIn" }); m.ring(inset(R, -0.22), k - 0.45, k + 0.45, C); m.cap(inset(R, -0.22), k + 0.45, C); if (e) m.cap(inset(R, -0.22), k - 0.45, C, { down: true, dim: 0.3 }); }
  // 꼭대기: 세로 살이 두른 층과 살 지붕
  m.ring(inset(R, 0.3), 105, T, "ygKCrown"); m.cap(inset(R, 0.3), T - 1.2, "ygKRoof"); inside(m, inset(R, 0.7), T - 1.2, T, STEEL); m.ring(R, T - 0.9, T + 0.1, C); m.cap(R, T + 0.1, C, { holes: [inset(R, 0.7)] }); if (m.lod) return;
  for (let i = 0; i < 6; i++) m.box(-26 + i * 10.4, 1, 0.5, 40, T - 0.9, T - 0.3, SILVER); for (const b of [-9, 9]) m.box(-1, b, 64, 0.5, T - 0.9, T - 0.3, SILVER); plant(m, T - 1.2, [[-8, -2, 11, 8, 3.4, "ygKIn"], [12, 3, 9, 6, 3]]); for (const h of [38.9, 72.9]) m.tree(28.4, -16.4, 5, 4, h);
  tag(m, "The-K타워", R[5], R[0], 0.15, 110, 5, { ink: INK, glow: 3.2, most: 24, out: 0.2 }); m.sign("The-K타워", 0, -20.5, 8, -90, 1.8, { ink: "#4E5A58", glow: 2.8, most: 14 }); awning(m, [-8, -20.4], [8, -20.4], 5, 6.4, { skin: SILVER, light: 1 }); m.pool(-20, -24, 9, 0.7); m.pool(20, -24, 9, 0.7); m.rim(inset(R, -0.3), low + 0.2, "warm", { power: 0.35, size: 0.12 }); lamps(m, T + 1, R[1], R[5]);
}

// ── ABL타워: 층마다 가는 은빛 띠를 두른 검푸른 유리 판에 옅은 돌 테 ──
export function abltower(m) {
  put(m, -5844.1, 1386.8, 38.19, 54, 22); level(m, 0, -15); const G = "ygAblGlass", R = rect(-26.8, -11, 26.8, 11), low = 9, H = 106.8, I = inset(R, 2.6); under(m, R, "ygAblBase"); m.ring(R, 0, low, "ygAblBase"); m.solid(R, H); m.ring(R, low, 98, G); m.cap(R, near(m) ? 97.6 : 98, "roof"); m.ring(I, 97, 104, G); m.cap(I, 104, "roof"); if (!near(m)) return;
  for (const [i, s, t] of [[0, 0, 0.028], [0, 0.972, 1], [0, 0.34, 0.352], [0, 0.648, 0.66], [2, 0, 0.028], [2, 0.972, 1], [2, 0.34, 0.352], [2, 0.648, 0.66], [1, 0, 0.055], [1, 0.945, 1], [3, 0, 0.055], [3, 0.945, 1]]) strip(m, R[i], R[(i + 1) % 4], s, t, low, 99, GRANITE, 0.35);
  m.ring(inset(R, -0.4), 97.6, 99.2, GRANITE); m.cap(inset(R, -0.4), 99.2, GRANITE, { holes: [I] }); m.ring(inset(R, -0.4), low - 0.8, low + 0.6, GRANITE); m.cap(inset(R, -0.4), low + 0.6, GRANITE); m.box(12, 0, 16, 12, 104, H + 1.6, "louver", { roof: "roof" }); helipad(m, -8, 0, 105, 5.2); if (m.lod) return;
  m.sign("ABL타워", -17, -11.6, 92.4, -90, 3.4, { ink: INK, glow: 3.2, most: 18 }); tag(m, "ABL타워", R[3], R[0], 0.5, 92.4, 3.4, { ink: INK, glow: 3.2, most: 18, out: 0.5 }); awning(m, [-8, -11], [8, -11], 4.4, 5, { skin: STEEL, posts: 4, light: 1 }); lamps(m, H + 2.4, [18, 4], [-20, 0]);
}

// ── 금융투자센터: 큰길 쪽 앞면이 돛처럼 부푼 유리이고, 세 층마다 굵은 은빛 띠가 가로지른다 ──
export function kofiacenter(m) {
  put(m, -5867.3, 1409.8, 308.38, 26, 38); level(m, 0, -22); const G = "ygKofGlass", S = "ygKofStone", x = 13.25, H = 92, low = 9.2, R = rect(-x, -16.6, x, 19), n = m.lod > 1 ? 4 : m.lod ? 6 : 12, bow = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [t * (x - 1.5), -16.8 - 3 * (1 - t * t)]; });
  under(m, R, S); m.wall(R[1], R[2], 0, H, S); m.wall(R[2], R[3], 0, H, S); m.wall(R[3], R[0], 0, H, S); m.wall(R[0], R[1], -5, low, "ygKofBase", { v: 5 }); m.bend(bow, low, H, G); m.cap([...bow, [x - 1.5, -16.6], [-x + 1.5, -16.6]], low, STEEL, { down: true, dim: 0.3 }); m.cap([...R.slice(2), R[0], ...bow, R[1]], H, "roof"); m.solid(R, H); for (const s of [-1, 1]) m.box(s * (x - 0.85), -17.6, 1.7, 2.6, 0, H + 2.4, GRANITE);
  if (!near(m)) return; const belt = bow.map(([a, b]) => [a, b - 0.45]); for (let i = 0; i < 8; i++) { const h = low + (i * (H - low - 0.4)) / 7; m.bend(belt, h - 0.55, h + 0.65, SILVER); if (m.lod) continue; m.cap([...belt, [x - 1.5, -16.8], [-x + 1.5, -16.8]], h + 0.65, SILVER); m.cap([...belt, [x - 1.5, -16.8], [-x + 1.5, -16.8]], h - 0.55, SILVER, { down: true, dim: 0.3 }); }
  m.box(0, 2, 22, 13, H, 98.4, GRANITE, { roof: "roof" }); m.box(-3, 13.5, 13, 9, H, 95, "louver", { roof: "roof" }); helipad(m, 0, 2, 99.2, 4.8); m.ring(rect(-x, -14, x, 19), H - 0.2, H + 1, GRANITE); inside(m, inset(rect(-x, -14, x, 19), 0.4), H, H + 1, GRANITE); m.cap(rect(-x, -14, x, 19), H + 1, GRANITE, { holes: [inset(rect(-x, -14, x, 19), 0.4)] }); if (m.lod) return;
  m.sign("금융투자센터", 0, -20.35, H - 4.6, -90, 2.6, { ink: INK, glow: 3.2, most: 16 }); m.sign("금융투자센터", 0, -17, 6.6, -90, 1.3, { ink: INK, glow: 2.6, most: 10 }); awning(m, [-6, -16.6], [6, -16.6], 5.4, 4.6, { skin: STEEL, posts: 4, light: 1 });
}

// ── 중소기업중앙회: 모서리가 둥근 옅은 돌집. 굵은 돌기둥 사이로 창이 바닥부터 처마까지 세로로 선다 ──
export function kbizhall(m) {
  put(m, -6295.5, 2427.7, 37.96, 60, 70); level(m, 0, -40); const S = "ygBizPier", W = "ygBizStone", B = "ygBizBack", low = 8, H = 41, top = 36.8, n = m.lod ? 1 : 4, r = 3.2, x = 30.3, y0 = -31.3, y1 = 12;
  const M = [...arc(x - r, y0 + r, r, -90, 0, n), ...arc(x - r, y1 - r, r, 0, 90, n), ...arc(-x + r, y1 - r, r, 90, 180, n), ...arc(-x + r, y0 + r, r, 180, 270, n)], N = rect(-15.7, 17.6, 15.7, 40.9), K = rect(-21.5, y1, 21.8, 17.6), wide = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 12;
  under(m, M, W); M.forEach((p, i) => { const q = M[(i + 1) % M.length]; if (!wide(p, q)) { m.wall(p, q, 0, H, W); return; } m.wall(p, q, 0, low, "ygBizBase"); m.wall(p, q, low, top, S); m.wall(p, q, top, H, W); }); m.cap(M, H - (near(m) ? 1.1 : 0), "roofGreen"); m.solid(M, H);
  for (const q of [K, N]) { under(m, q, W); m.ring(q, 0, H - 1.6, B, (i) => (i || q === N ? {} : null)); m.cap(q, H - 1.6 - (near(m) ? 1 : 0), q === N ? "lawn" : "roofGreen"); m.solid(q, H - 1.6); } if (!near(m)) return;
  inside(m, inset(M, 0.5), H - 1.1, H, IVORY); m.cap(M, H, IVORY, { holes: [inset(M, 0.5)] }); m.ring(inset(M, -0.25), low - 0.8, low + 0.3, IVORY); m.cap(inset(M, -0.25), low + 0.3, IVORY); m.ring(inset(N, -0.2), H - 2.4, H - 1.3, IVORY); m.cap(inset(N, -0.2), H - 1.3, IVORY, { holes: [inset(N, 0.5)] }); inside(m, inset(N, 0.5), H - 2.6, H - 1.3, IVORY);
  plant(m, H - 1.1, [[0, -2, 34, 5, 3, "asanSolar"], [-4, -11, 34, 8, 3.6, W], [-22, 2, 8, 9, 2.6], [22, 0, 6, 10, 2], [-20, -22, 8, 8, 2.6]]); if (m.lod) return;
  // 정문의 둥근 차양과 그 앞의 찻길 차양
  const A = [[-10, y0], ...arc(0, y0, 10, 180, 360, 12, 7.4), [10, y0]].slice(1, -1); m.prism(A, 5.6, 6.6, IVORY, IVORY, { under: WHITE }); for (const [a, b] of [[-7.4, -34.8], [7.4, -34.8], [-3, -37.4], [3, -37.4]]) m.column(a, b, 0.35, 0, 5.6, IVORY, { n: 10 }); for (const a of [-5, 0, 5]) m.pool(a, -35, 6, 0.8);
  m.sign("KBIZ 중소기업중앙회", 0, y0, 37.8, -90, 2.3, { ink: "#2E5C8A", glow: 3, most: 30 }); m.sign("중소기업중앙회", 0, y0 - 7.4, 6.8, -90, 0.95, { ink: "#4A5258", glow: 2.4, most: 12 }); m.wash([-27, y0 - 0.15], [27, y0 - 0.15], low, top, "warm", { power: 0.24 });
}

// ── S-OIL 본사: 잔격자 유리로 두른 네모난 탑에 납작한 살 지붕을 덮고, 공덕오거리 쪽에 둥근 마당을 두었다 ──
export function soilmapo(m) {
  put(m, -3753.4, 4103.3, 152.3, 36, 35); level(m, 0, -26); const G = "ygOilGlass", R = [[-18.2, -17.8], [16.7, -17.3], [19.6, 17.4], [-16.5, 17.4], [-16.3, 7.5], [-19.3, 7.5]], low = 12, H = 103, T = 109; under(m, R, "ygOilHall"); m.ring(near(m) ? inset(R, 1.4) : R, 0, low, "ygOilHall"); m.ring(R, low, H, G); m.solid(R, H); if (near(m)) m.cap(R, low, WHITE, { down: true, dim: 0.35 }); m.ring(R, H, T, "ygOilTop"); m.cap(R, T - (near(m) ? 0.5 : 0), "ygOilRoof"); if (!near(m)) return;
  m.ring(inset(R, -0.3), T - 0.7, T + 0.3, SILVER); m.cap(inset(R, -0.3), T + 0.3, SILVER, { holes: [inset(R, 0.8)] }); m.cap(inset(R, -0.3), T - 0.7, SILVER, { holes: [inset(R, 0.4)], down: true, dim: 0.3 }); inside(m, inset(R, 0.8), T - 0.5, T + 0.3, SILVER); m.ring(inset(R, -0.2), low - 0.5, low + 0.4, SILVER); m.cap(inset(R, -0.2), low + 0.4, SILVER); m.ring(inset(R, -0.15), H - 0.3, H + 0.3, SILVER);
  m.box(0, 1, 13, 20, T - 0.4, T + 0.4, "roofGreen"); helipad(m, 0, 1, T + 1, 5.4); if (m.lod) return;
  for (let i = 0; i < 5; i++) { m.column(-14.6 + i * 7.3, -16.2, 0.5, 0, low, SILVER, { n: 10 }); if (i > 0 && i < 4) m.column(17.4 + i * 0.4, -15 + i * 7.6, 0.5, 0, low, SILVER, { n: 10 }); }
  m.sign("S-OIL", 0, -17.6, 96.8, -90, 4, { ink: INK, glow: 3.4, most: 16, out: 0.25 }); m.sign("S-OIL", 0, -20.4, 7.4, -90, 1.5, { ink: "#3F6B4C", glow: 2.8, most: 8 }); awning(m, [-6, -16.4], [6, -16.4], 4, 6.4, { skin: SILVER, light: 1 });
  const P = circle(-4, -34, 7.5, 20); m.ring(P, -1, 0.5, GRANITE); m.cap(P, 0.5, "lawn"); m.deck(P, 0.5); m.tree(-6, -35, 7, 3, 0.5); m.tree(-1.4, -32.6, 6, 3, 0.5); m.tree(-4.4, -30.6, 5, 4, 0.5); lamps(m, T + 1.4, R[0], R[2]);
}

// ── CJ ENM 센터: ㄷ자로 꺾인 푸른 유리 건물. 서쪽 날개 끝은 하늘로 열린 유리 병풍이고, 남쪽 귀퉁이 아래에는 흰 돌판 상자를 끼웠다 ──
export function cjenmcenter(m) {
  put(m, -9037.9, 8010.6, 51.24, 76, 50); level(m, 0, -30); const G = "ygCjGlass", low = 10, F = 4.2, H = low + F * 16, mid = low + F * 9, R = [[26.8, -25.1], [45.8, 24.2], [17.8, 35], [5.7, 3.6], [-17.9, 3.6], [-19, 26.7], [-40.6, 25.8], [-38.9, -25.1]]; under(m, R, "ygCjStone"); m.solid(R, H);
  if (!near(m)) { m.ring(R, 0, H, G); m.cap(R, H, "roof"); m.ring([[-18, 5], [-19, 26.7], [-40.6, 25.8], [-39.9, 5]], H, 83.7, "ygCjCrown"); return; }
  m.ring(inset(R, 1.2), 0, low, "ygCjHall"); m.cap(R, low, WHITE, { down: true, dim: 0.35 }); m.ring(R, low, mid, G); m.ring(inset(R, 0.9), mid, mid + F, "ygCjHall"); m.cap(R, mid, WHITE); m.cap(R, mid + F, WHITE, { down: true, dim: 0.35 }); m.ring(R, mid + F, H, G); m.cap(R, H - 1, "roof"); inside(m, inset(R, 0.4), H - 1, H, SILVER); m.cap(R, H, SILVER, { holes: [inset(R, 0.4)] });
  for (const h of [low, mid, mid + F]) m.ring(inset(R, -0.18), h - 0.35, h + 0.35, WHITE);
  // 하늘로 열린 유리 병풍
  const C = [[-18.2, 5], [-19.2, 26.5], [-40.4, 25.6], [-39.7, 5]]; m.ring(C, H, 83.7, "ygCjCrown"); inside(m, inset(C, 0.35), H, 83.7, "ygCjCrown", false); C.forEach((p, i) => strip(m, p, C[(i + 1) % 4], 0, 1, 83.2, 84, SILVER, 0.12));
  // 흰 돌판 상자
  const B = rect(-40.4, -26.6, -15, -9); m.ring(B, 0, 22.5, "ygCjStone"); m.ring(B, 22.5, 27, "ygKmStone"); m.cap(B, 27, "deckRoof"); m.solid(B, 27); if (m.lod) return;
  helipad(m, -28.6, -9, H + 0.6, 6); plant(m, H - 1, [[-4, -10, 22, 12, 4.4, "louver"], [24, 2, 14, 16, 4, "louver"]]); awning(m, [-8, -25.1], [12, -25.1], 5, 5.6, { skin: SILVER, posts: 4, light: 1 }); for (const a of [16, 22]) m.column(a, -24.4, 0.5, 0, low, SILVER, { n: 10 });
  tag(m, "CJ ENM", R[7], R[0], 0.84, H - 5.6, 4, { ink: INK, glow: 3.4, most: 20, out: 0.25 }); m.sign("CJ ENM CENTER", -27.7, -26.6, 23.9, -90, 1.8, { ink: "#4A5054", glow: 2.8, most: 20 }); m.wash([-40.3, -26.7], [-15.1, -26.7], 0.5, 26, "white", { power: 0.2 }); m.pool(2, -30, 10, 0.8);
}

// ── KBS미디어센터: 넓은 낮은 채 위로 잿빛 유리 판이 선다. 앞면 왼쪽 가장자리를 흰 상자 창이 층마다 타고 오른다 ──
export function kbsmedia(m) {
  put(m, -9109.4, 7789.2, -40.64, 66, 40); level(m, 0, -26); const G = "ygKmGlass", low = 22, H = 95.4, T = [[6, -20.5], [33, -19.3], [30.6, 20.2], [6, 20.2]], P = [[-32.6, 20.2], [-33, -7.1], [-31.7, -13.3], [-25.2, -13.3], [-25.4, -21.7], [6, -20.5], [6, 20.2]], W = [[33, -19.3], [30.6, 20.2]];
  under(m, P, "ygKmStone"); under(m, T, "ygKmStone"); m.ring(P, 0, low, "ygKmBase", (i) => (i === 5 ? null : {})); m.cap(P, low - (near(m) ? 1 : 0), "deckRoof"); m.solid(P, low); m.ring(T, 0, 8.4, "ygKmHall", (i) => (i === 3 ? null : {})); m.ring(T, 8.4, H - 5, G); m.solid(T, H); m.ring(T, H - 5, H, "ygKmTop"); m.cap(T, H - (near(m) ? 2 : 0), "roof"); if (!near(m)) return;
  inside(m, inset(T, 0.4), H - 2, H, STEEL); m.cap(T, H, SILVER, { holes: [inset(T, 0.4)] }); m.ring(inset(T, -0.2), H - 5.3, H - 4.7, WHITE); m.ring(inset(T, -0.25), 8, 8.8, WHITE); inside(m, inset(P, 0.4), low - 1, low, IVORY); m.cap(P, low, IVORY, { holes: [inset(P, 0.4)] });
  // 앞면 왼쪽의 흰 상자 창과 그 옆의 돌띠
  strip(m, T[0], T[1], 0, 0.045, low, H + 0.6, WHITE, 0.9); strip(m, T[0], T[1], 0.24, 0.265, low, H + 0.6, WHITE, 0.9); for (let i = 0; i < (m.lod ? 0 : 16); i++) strip(m, T[0], T[1], 0.045, 0.24, low + 1 + i * 4.4, low + 1.5 + i * 4.4, WHITE, 0.8); strip(m, W[0], W[1], 0.94, 1, 8.8, H, IVORY, 0.3); strip(m, W[0], W[1], 0, 0.05, 8.8, H, IVORY, 0.3);
  // 낮은 채 지붕의 긴 유리 천창
  m.vault([-27, 4], [4, 4], 9, low - 0.6, 3.4, "ygKmSky", { n: m.lod ? 4 : 8, ends: "ygKmSky" }); if (m.lod) return;
  plant(m, H - 2, [[22, 12, 14, 10, 4.6, "louver"], [12, 14, 6, 8, 3]]); helipad(m, 19, -8, H + 0.6, 5.6); for (const [a, b, r] of [[-20, 14, 2.4], [-13, 14.5, 1.9], [11, 5, 1.8]]) { const h = a < 0 ? low - 1 : H - 2; m.rod([a, b, h], [a, b, h + 1.8], 0.2, STEEL, { sides: 6 }); m.lathe(a, b, [[0.2, h + 1.6], [r * 0.7, h + 2], [r, h + 2.9]], WHITE, { n: 14 }); m.cap(circle(a, b, r * 0.94, 14), h + 2.7, WHITE); }
  tag(m, "KBS미디어센터", T[0], T[1], 0.64, 87, 3, { ink: INK, glow: 3.2, most: 17, out: 0.25 }); tag(m, "KBS미디어센터", P[4], P[5], 0.4, 15.7, 1.4, { ink: "#3D5F8C", glow: 2.8, most: 20, out: 0.2 }); awning(m, [-14, -21.2], [2, -20.6], 4.6, 5.4, { skin: SILVER, posts: 4, light: 1 }); lamps(m, H + 1, T[1], T[3]);
}

// ── 마포구청: 흰 세로 살이 촘촘한 긴 몸이 푸른 유리 홀 위에 떠 있다. 한쪽 끝은 안으로 기울고 다른 끝은 세모 유리로 접혔다 ──
export function mapogu(m) {
  put(m, -8162.6, 6650.8, -43.81, 100, 50); level(m, 4, -34); const F = "ygMapoFin", E = "ygMapoEnd", S = "ygMapoStone", low = 19.3, H = 58, C = near(m) ? 0.9 : 0, body = [[-49.5, 28.2], [-49.6, 12.7], [-54.4, 12.4], [-49.4, -14.3], [-11.1, -14.6], [24.5, -6.2], [30, 6.5], [30, 28.2]];
  under(m, body, S); m.ring(body, 0, 18.4, S, (i) => (i === 4 ? null : {})); m.cap(body, 18.4 - C, "deckRoof"); m.solid(body, 18.4);
  // 떠 있는 몸
  const f = -14, b = 8, x = 20, tip = [20.6, -11.6]; m.plate([[-52, f, low], [11, f, low], [x, f, H], [-46, f, H]], F); m.plate([[x, b, low], [-52, b, low], [-46, b, H], [x, b, H]], F); m.plate([[-52, b, low], [-52, f, low], [-46, f, H], [-46, b, H]], E); m.plate([[11, f, low], [...tip, low], [x, f, H]], E); m.plate([[...tip, low], [x, b, low], [x, b, H], [x, f, H]], E);
  m.cap([[-52, f], [11, f], tip, [x, b], [-52, b]], low, WHITE, { down: true, dim: 0.35 }); const top = rect(-46, f, x, b); m.cap(top, H - C, "roof"); m.solid(rect(-50, f, x, b), H);
  // 유리 홀과 낮은 두 날개
  m.plate([[-11.1, -20.4, 0], [25.1, -11.8, 0], [24.5, -6.2, 18.4], [-11.1, -14.6, 18.4]], "ygMapoHall"); m.plate([[-11.1, -20.4, -5], [25.1, -11.8, -5], [25.1, -11.8, 0], [-11.1, -20.4, 0]], S); m.solid([[-11.1, -20], [25, -11.4], [24.5, -6.2], [-11.1, -14.6]], 18);
  const W = [[-60.2, -16.7], [-53.6, -44.2], [-11.1, -34.4], [-11.1, -14.6], [-49.4, -14.3]], Q = [[24.5, -9.2], [27.6, -25.3], [61, -18.7], [61, 2.3], [53.4, 0.7], [52.4, 6.1], [30, 6.5], [24.5, -6.2]], N = [[30, 6.5], [52.4, 6.2], [59, 9.3], [69.6, 9.1], [69.7, 28.2], [30, 28.2]], up = (a) => 13.4 + ((a - 24.5) / 36.5) * 5.6;
  under(m, W, S); m.ring(W, 0, 12, "ygMapoWing", (i) => (i === 3 ? null : {})); m.ring(inset(W, -0.9), 12, 15, S, { blank: true }); m.cap(inset(W, -0.9), 12, WHITE, { down: true, dim: 0.35 }); m.cap(inset(W, -0.9), 15, "deckRoof"); m.solid(W, 15);
  under(m, Q, S); Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; if (i === 6) return; m.wall(p, q, 0, 9.6, i === 0 || i === 1 ? "ygMapoWing" : S); m.wall(p, q, 9.6, up(p[0]), S, { blank: true, highB: up(q[0]) }); }); m.plate(Q.map(([a, c]) => [a, c, up(a)]), "ygMapoTin"); m.solid(Q, 15); under(m, N, S); m.ring(N, 0, 14, S, (i) => (i === 5 ? null : {})); m.cap(N, 14, "ygMapoTin"); m.solid(N, 14);
  if (!near(m)) return; inside(m, inset(top, 0.4), H - C, H, WHITE); m.cap(top, H, WHITE, { holes: [inset(top, 0.4)] }); inside(m, inset(body, 0.4), 17.5, 18.4, IVORY); m.cap(body, 18.4, IVORY, { holes: [inset(body, 0.4)] }); strip(m, [-52, f], [11, f], 0, 1, low - 0.5, low + 0.3, WHITE, 0.25); if (m.lod) return;
  // 앞면의 도드라진 살: 접힌 유리에 닿는 데서 하나씩 짧아진다
  for (let i = 0; i < 20; i++) { const a = -44.4 + i * 3.3, h = a > 11 ? low + ((a - 11) / 9) * (H - low) + 1 : low; if (h < H - 3) m.box(a, f - 0.3, 0.28, 0.6, h, H + 0.6, WHITE, { roof: null }); } m.rod([11, f - 0.1, low], [x, f - 0.1, H], 0.22, WHITE, { sides: 4 }); m.rod([x, f, H], [...tip, low], 0.16, SILVER, { sides: 4 });
  m.box(-34, -29, 26, 9, 15.1, 15.7, "asanSolar", { turn: 13 }); plant(m, H - C, [[-22, -2, 24, 9, 2.6, "louver"], [4, -2, 8, 8, 2.2]]); awning(m, [-4, -18.7], [12, -14.9], 6, 4.8, { skin: WHITE, posts: 4, light: 1 });
  m.sign("MAPO 마포구청", 2.4, f - 0.62, 52.4, -90, 3.8, { ink: "#4C9DB6", glow: 3.4, most: 28 }); m.box(-27, -47.2, 10, 0.9, m.foot(-27, -47.2) - 0.8, m.foot(-27, -47.2) + 0.32, GRANITE, { turn: 14 }); m.sign("MAPO", -27, -47.2, m.foot(-27, -47.2) + 1.7, -76, 2.8, { ink: "#4B9DB4", glow: 2, most: 12, out: 0 }); m.pool(4, -26, 11, 0.9); m.pool(-24, -44, 9, 0.6);
}

// ── 롯데홈쇼핑 본사: 짙은 유리에 흰 가로띠가 층마다 달리고 세로 흰 줄 하나가 가른다. 뒤로 물러난 윗몸 앞은 옥상 정원 ──
export function lottehome(m) {
  put(m, -8938.6, 3453.2, -32.28, 70, 62); level(m, 8, -36); const B = "ygLotBand", D = "ygLotSide", U = "ygLotTop", S = "ygLotStone", low = 17.2, mid = low + 4.3 * 10, H = 81, P = [[35.1, 31.1], [-30.4, 31.1], [-30.2, -12.2], [-37.2, -12.3], [-37, -34.4], [-3.7, -33.9], [-3.9, -26.5], [35.6, -26.2]], T = rect(-10, -24.4, 34.8, 30.6), K = rect(-10, -14, 34.8, 30.6);
  under(m, P, S); m.ring(P, 0, low, "ygLotBase"); m.cap(P, low - (near(m) ? 0.8 : 0), "deckRoof"); m.solid(P, low); m.ring(T, low, mid, D, (i) => ({ skin: i === 0 ? B : D })); m.cap(T, mid - (near(m) ? 0.8 : 0), "lawn"); m.solid(T, mid); m.ring(K, mid, H, D, (i) => ({ skin: i === 0 ? U : D })); m.cap(K, H - (near(m) ? 1 : 0), "roof"); m.solid(K, H); if (!near(m)) return;
  strip(m, T[0], T[1], 0.24, 0.262, 0.2, mid + 0.5, WHITE, 0.75); strip(m, T[0], T[1], 0, 0.02, low, mid + 0.5, WHITE, 0.75); strip(m, T[0], T[1], 0.98, 1, low, mid + 0.5, WHITE, 0.75); inside(m, inset(K, 0.4), H - 1, H, SILVER); m.cap(K, H, WHITE, { holes: [inset(K, 0.4)] }); inside(m, inset(P, 0.4), low - 0.8, low, IVORY); m.cap(P, low, WHITE, { holes: [inset(P, 0.4)] }); m.ring(inset(K, -0.2), H - 0.7, H + 0.2, WHITE);
  if (m.lod) return; for (let i = 0; i <= 10; i++) strip(m, T[0], T[1], 0.02, 0.98, low + i * 4.3 - 0.45, low + i * 4.3 + 0.5, WHITE, 0.55); // 앞면의 흰 띠
  for (const [a, h, k] of [[-6, 7, 0], [2, 5, 4], [11, 6, 3], [20, 5, 4], [29, 7, 0]]) m.tree(a, -18.6, h, k, mid - 0.8); plant(m, H - 1, [[22, 18, 18, 14, 4.4, "louver"], [-2, 22, 9, 10, 3.4]]); helipad(m, 8, 2, H + 0.6, 6);
  m.sign("롯데홈쇼핑", 12, -14, H - 3.3, -90, 2.4, { ink: "#8A3F3C", glow: 3.4, most: 20, out: 0.25 }); m.sign("롯데홈쇼핑", 13, -26.4, 10.5, -90, 1.3, { ink: "#5E4A48", glow: 2.8, most: 14, out: 0.2 }); awning(m, [4, -26.4], [22, -26.3], 4.6, 5.6, { skin: SILVER, posts: 4, light: 1 }); m.pool(13, -31, 10, 0.9);
}

// ── GS강서타워: 두꺼운 흰 테를 두른 화면 같은 유리 몸과, 세로 홈이 난 잿빛 금속 채. 그 사이를 낮은 유리 홀이 잇는다 ──
export function gsshop(m) {
  put(m, -9270.4, 1608.8, -10.45, 70, 40); level(m, 42, 0); const V = "ygGsPlain", G = "ygGsGlass", H = 55.6, n = m.lod > 1 ? 3 : m.lod ? 5 : 10, A = rect(0, -21.2, 28.2, 19), L = [[-35.1, -10], [-31.6, -10.2], [-28.9, -15.4], [-28.9, -21.2], [-17, -21.2], [-17, 20], [-31.4, 23.7], [-34.8, 12.5]], hall = rect(-17, -19.6, 0, 18.4), bow = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 - 1; return [38 - 1.7 * t * t, -1 + t * 14]; });
  under(m, A, V); under(m, L, "ygGsSlot"); under(m, hall, V); m.ring(A, 0, H, V, (i) => (i === 3 ? { skin: "ygGsBack" } : i === 1 ? {} : { skin: "ygGsFrame" })); m.cap(A, H - (near(m) ? 1.6 : 0), "roof"); m.solid(A, H);
  // 큰길 쪽으로 둥글게 부푼 유리 화면
  const box = [[28.2, -15], ...bow, [28.2, 13]]; m.bend(bow, -5, 7.6, "ygGsHall", { v: 5 }); m.bend(bow, 7.6, 51.6, G); for (const [p, q] of [[box[0], bow[0]], [bow[n], box[n + 2]]]) { m.wall(p, q, -5, 7.6, "ygGsHall", { v: 5 }); m.wall(p, q, 7.6, 51.6, G); } m.cap(box, 51.6, "roof"); m.solid(box, 51.6);
  m.ring(L, 0, 38, "ygGsSlot"); m.cap(L, 38 - (near(m) ? 1 : 0), "deckRoof"); m.solid(L, 38); m.ring(hall, 0, 25, "ygGsHall", (i) => (i % 2 ? null : {})); m.cap(hall, 25, "greenhouse"); m.solid(hall, 25); if (!near(m)) return;
  inside(m, inset(A, 1.3), H - 1.6, H, V); m.cap(A, H, WHITE, { holes: [inset(A, 1.3)] }); inside(m, inset(L, 0.4), 37, 38, STEEL); m.cap(L, 38, STEEL, { holes: [inset(L, 0.4)] }); m.bend(bow.map(([a, b]) => [a + 0.25, b]), 7.1, 8.1, WHITE); m.bend(bow.map(([a, b]) => [a + 0.25, b]), 50.9, 52, WHITE);
  // 화면을 두른 흰 테
  for (const [b0, b1, h, k] of [[-21.2, -16.4, 0, H], [14.4, 19, 0, H], [-16.4, 14.4, 52.4, H]]) m.prism(rect(28.2, b0, 31.4, b1), h, k, V, WHITE, { under: h ? WHITE : null }); if (m.lod) return;
  strip(m, A[3], A[0], 0.39, 0.62, 25.4, H - 2.2, STEEL, 0.3); plant(m, H - 1.6, [[13, 8, 16, 10, 3.6, "louver"], [8, -12, 8, 7, 3]]); helipad(m, 18, -8, H + 0.4, 5.2);
  m.sign("GS강서타워", 31.4, -1, 53, 0, 2, { ink: "#4C5A60", glow: 3.2, most: 16, out: 0.2 }); m.sign("GS강서타워", 38.3, -1, 9.6, 0, 1.6, { ink: INK, glow: 2.8, most: 10 }); awning(m, [37, -6], [37, 5], 5, 5, { skin: SILVER, posts: 3, light: 1 }); m.pool(43, 0, 9, 0.8); m.rim(bow.map(([a, b]) => [a + 0.4, b]), 51.4, "white", { power: 0.35, size: 0.12 });
}
