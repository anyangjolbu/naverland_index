// 장충동과 남산 동쪽, 이태원 언덕의 큰 건물: 장충체육관, 신라호텔과 영빈관, 국립극장, 그랜드하얏트, 이슬람 서울중앙성원
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae2";
import { helipad, inset, long, mass, mix, out, plant, shift, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261227bangbae2";
import { house, put } from "./tour-site-hanok.js?v=20261227bangbae2";
import { stairs } from "./tour-site-stone.js?v=20261227bangbae2";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae2";

const LIMEWASH = paint("#DEDCD5", MADE.stone), SLATE = paint("#33383B"), GILT = paint("#B0894A", MADE.metal), TEAL = paint("#2E8488", 0.16), COBALT = paint("#486193", 0.03), CONC = paint("#AFA38E", MADE.concrete), BRONZE = paint("#4B4238", MADE.metal);
const near = (m) => m.lod < 2, face = (p, q) => { const d = out(p, q, 1); return (Math.atan2(d[1], d[0]) * 180) / Math.PI; };
const level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다

// 뾰족한 무지개 [[벽을 따라 m, 높이], ...]: 왼쪽 밑에서 오른쪽 밑까지
const ogive = (s0, s1, h, rise, n) => Array.from({ length: n * 2 + 1 }, (_, i) => { const t = i <= n ? i / n : 2 - i / n; return [s0 + ((s1 - s0) * i) / (n * 2), h + rise * t ** 0.6]; });
// 벽 p-q에 늘어선 뾰족 무지개문
function arcade(m, p, q, n, low, spring, rise, top, pier, thick, skin) {
  const w = long(p, q) / n; for (let i = 0; i < n; i++) { const s = i * w, e = s + w; slab(m, p, q, [[s, low], [s + pier, low], ...ogive(s + pier, e - pier, spring, rise, m.lod ? 2 : 5), [e - pier, low], [e, low], [e, top], [s, top]], thick, skin); }
}
// 벽에 붙인 뾰족창: 벽에서 off만큼 앞에
const lancet = (m, p, q, s0, s1, low, spring, rise, skin, off = 0.06) => { const l = long(p, q), d = out(p, q, off); m.plate([[s0, low], [s1, low], ...ogive(s0, s1, spring, rise, m.lod ? 2 : 4).reverse()].map(([s, h]) => [...shift(mix(p, q, s / l), d), h]), skin); };

// ── 이슬람 서울중앙성원: 넓은 계단 위의 흰 예배당, 화강석 받침에 선 뾰족탑 둘, 푸른 모자이크 돔 ──
export function mosque(m) {
  put(m, 309, 3007, 110.2, 26, 28); level(m, 0, -23); const W = "mosqueWhite", L = "mosqueLattice", G = "mosqueStone", H = 4.4, T = 13.4;
  const body = rect(-12.6, -12, 12.6, 14); m.ring(body, -3, T, W); m.cap(body, T - 0.5, "deckRoof"); m.solid(body, T);
  if (near(m)) {
    body.forEach((p, i) => { const q = body[(i + 1) % 4], l = long(p, q), n = i % 2 ? 5 : 4, w = l / n, d = out(p, q, 0.05); for (let k = 0; k < n; k++) { if (i === 0 && (k === 1 || k === 2)) continue; const s = k * w + 0.45, e = (k + 1) * w - 0.45, a = shift(mix(p, q, s / l), d), b = shift(mix(p, q, e / l), d); m.wall(a, b, H + 4.3, T - 0.7, L); const c = m.lod ? 1 : 3, u = (e - s) / c; for (let j = 0; j < c; j++) lancet(m, p, q, s + j * u + 0.18, s + (j + 1) * u - 0.18, H + 0.7, H + 2.6, 1.05, TEAL); } });
    const top = inset(body, -0.25); m.ring(top, T - 0.35, T + 0.25, W); m.cap(top, T + 0.25, LIMEWASH, { holes: [[...inset(body, 0.5)]] }); m.cap(top, T - 0.35, LIMEWASH, { down: true, dim: 0.35, holes: [inset(body, 0.1)] });
    if (!m.lod) body.forEach((p, i) => { const q = body[(i + 1) % 4], l = long(p, q), n = Math.round(l / 1.1); for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, [a, b] = shift(mix(p, q, s), out(p, q, 0.05)); m.box(a, b, i % 2 ? 0.25 : 0.62, i % 2 ? 0.62 : 0.25, T + 0.25, T + 0.85, LIMEWASH); } });
    for (const [a, b] of [[-12.6, 14], [12.6, 14]]) m.lathe(a, b, [[0.8, T - 3], [0.8, T + 2.6], [1.1, T + 2.8], [1.1, T + 3.1], [0.7, T + 3.2], [0.7, T + 4.2], [0.95, T + 4.6], [0.5, T + 5.4], [0, T + 6.2]], LIMEWASH, { n: 8 });
  }
  // 돔
  const D = [0, 2.5]; m.lathe(...D, [[4.6, T - 0.5], [4.6, T + 1.9], [5, T + 2.1], [5, T + 2.4], [4.5, T + 2.45]], W, { n: m.lod ? 12 : 28 });
  if (!m.lod) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; m.box(D[0] + Math.cos(t) * 4.63, D[1] + Math.sin(t) * 4.63, 0.08, 0.75, T + 0.3, T + 1.6, TEAL, { turn: (t * 180) / Math.PI }); }
  m.lathe(...D, [[4.5, T + 2.4], [5.1, T + 3.5], [5.35, T + 4.9], [5.05, T + 6.5], [4.1, T + 8], [2.6, T + 9.3], [1.1, T + 10.3], [0.3, T + 11.2], [0, T + 11.5]], "mosqueDome", { n: m.lod > 1 ? 10 : m.lod ? 16 : 32, smooth: true });
  if (near(m)) { m.rod([...D, T + 11.3], [...D, T + 13], 0.07, GILT); moon(m, D[0], D[1], T + 13.5, 0.55); }
  // 뾰족탑 둘
  for (const s of [-1, 1]) minaret(m, s * 14.2, -12.8, H, G, W);
  if (m.lod > 1) { m.box(0, -14, 9, 4, 0, T + 1.6, G); return; }
  // 가운데 문: 화강석 테두리와 파란 모자이크, 뾰족 무지개 셋
  const F = -15.2; for (const s of [-1, 1]) m.box(s * 4.35, -13.4, 1.1, 3.6, H - 3, T + 1.7, G); m.box(0, -13.4, 7.6, 3.6, T - 0.9, T + 1.7, G, { under: G }); m.cap(rect(-3.8, F, 3.8, -11.6), H + 0.02, "paving");
  const P = [-3.8, -14.9], Q = [3.8, -14.9]; arcade(m, P, Q, 3, H, H + 3, 1.25, H + 5, 0.2, 0.35, "mosqueBlue"); m.wall(P, Q, H + 5, T - 0.9, "mosqueBlue"); m.wall([-3.8, -12.3], [3.8, -12.3], H, T - 0.9, "mosqueTile"); m.cap(rect(-3.8, F, 3.8, -12.3), H + 5, LIMEWASH, { down: true, dim: 0.3 });
  for (let k = 0; k < 3; k++) { const a = -2.53 + k * 2.53; lancet(m, [-3.8, -12.3], [3.8, -12.3], a + 3.8 - 0.75, a + 3.8 + 0.75, H, H + 2.3, 1, k === 1 ? paint("#5A3526") : TEAL, 0.05); m.box(a, -14.94, 1.75, 0.12, H + 5.7, H + 7.5, SLATE); if (!m.lod) for (let j = 0; j < 4; j++) m.box(a - 0.6 + j * 0.4, -15.02, 0.07, 0.07, H + 5.7, H + 7.5, WHITE); }
  { const c = T + 1.7, pts = Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI; return [Math.cos(t) * 3.7, F, c + Math.sin(t) * 1.7]; }); m.plate(pts, paint("#C3CBB4", 0.1), { both: true }); m.sign("الله أكبر", 0, F - 0.05, c + 0.05, -90, 2.1, { ink: "#2F8F4E", glow: 2.6, most: 7 }); }
  // 앞의 낮은 회랑과 넓은 계단
  for (const s of [-1, 1]) {
    const a0 = s < 0 ? -16 : 5.6, a1 = s < 0 ? -5.6 : 16, fore = -21.5, r = rect(a0, fore, a1, -12); arcade(m, [a0, fore], [a1, fore], 4, -1.5, 2.3, 1, H, 0.22, 0.45, LIMEWASH); const outer = s < 0 ? [[a0, -12], [a0, fore]] : [[a1, fore], [a1, -12]]; arcade(m, ...outer, 4, -1.5, 2.3, 1, H, 0.22, 0.45, LIMEWASH);
    m.wall([a0, -17], [a1, -17], -1.5, H, "mosqueTile"); m.cap(r, H - 0.45, LIMEWASH, { down: true, dim: 0.35 }); m.cap(r, H + 0.02, "paving"); m.ring(inset(r, -0.2), H - 0.45, H + 0.02, LIMEWASH); m.deck(r, H + 0.02); m.solid(rect(a0, -17, a1, -12), H);
    if (!m.lod) { for (const [p, q] of [[[a0, fore], [a1, fore]], outer]) { const n = Math.round(long(p, q) / 0.9); for (let k = 0; k < n; k++) { const [a, b] = mix(p, q, (k + 0.5) / n); m.box(a, b, 0.5, 0.5, H, H + 0.8, LIMEWASH); } m.fence(p, q, H, H + 1); } for (let k = 0; k <= 4; k++) { const a = a0 + ((a1 - a0) * k) / 4; m.posts.push([...m.at([a, fore]), 0.25, H + m.base]); } m.pool((a0 + a1) / 2, -20, 8, 0.7); }
  }
  stairs(m, -5, 5, -15, -25.5, H, { cheek: 0 }); m.cap(rect(-5.6, -15, 5.6, -12), H + 0.01, "paving"); m.deck(rect(-5.6, -15.2, 5.6, -12.3), H + 0.03);
  for (const s of [-1, 1]) { const x0 = s < 0 ? -5.6 : 5, x1 = x0 + 0.6; for (const x of [x0, x1]) x === x0 ? m.wall([x, -15], [x, -25.5], -1.5, H + 1, LIMEWASH, { lowB: -1.5, highB: 1 }) : m.wall([x, -25.5], [x, -15], -1.5, 1, LIMEWASH, { lowB: -1.5, highB: H + 1 }); m.wall([x0, -25.5], [x1, -25.5], -1.5, 1, LIMEWASH); m.plate([[x0 - 0.06, -25.6, 1.02], [x1 + 0.06, -25.6, 1.02], [x1 + 0.06, -15, H + 1.02], [x0 - 0.06, -15, H + 1.02]], COBALT); }
  m.wash([-12.6, -12.1], [12.6, -12.1], H, T, "warm", { power: 0.22 });
  // 남서쪽을 감싸는 부속 건물: 이슬람 학교와 사무실
  const X = [[-19, 19.8], [-41.9, -9.1], [-43, -18.4], [-21, -43.3], [-15.1, -37.9], [-34.1, -17.3], [-31.4, -9.2], [-16.2, 12.4], [-9.9, 18.9], [7.5, 22.3], [6.1, 30.9], [-8.4, 33.6]], up = 9.6; m.ring(X, -12, 0, G, { blank: true }); m.ring(X, 0, up, "mosqueSchool"); m.cap(X, up - 0.6, "deckRoof"); m.solid(X, up); if (near(m)) { m.ring(inset(X, -0.1), up - 0.5, up + 0.3, W); m.ring(inset(X, 0.3), up - 0.6, up + 0.3, W); m.sign("이슬람중앙회", -30.2, -29.7, up - 2, -47.7, 0.9, { ink: "#3C5A50", glow: 2, most: 9, out: 0.2 }); }
}
// 초승달
const moon = (m, a, b, h, r) => { const n = 10, pts = [...Array.from({ length: n + 1 }, (_, i) => { const t = ((-140 + (280 * i) / n) * Math.PI) / 180 - Math.PI / 2; return [a + Math.cos(t) * r, b, h + Math.sin(t) * r]; }), ...Array.from({ length: n + 1 }, (_, i) => { const t = ((140 - (280 * i) / n) * Math.PI) / 180 - Math.PI / 2; return [a + Math.cos(t) * r * 0.72, b, h + 0.24 * r + Math.sin(t) * r * 0.72]; })]; m.plate(pts, GILT, { both: true }); };
function minaret(m, a, b, H, G, W) {
  const n = 8, M = H + 10; m.box(a, b, 3.5, 3.5, -3, M, G); m.solid(rect(a - 1.75, b - 1.75, a + 1.75, b + 1.75), M);
  if (m.lod > 1) { m.box(a, b, 2.4, 2.4, M, 31, W); return; }
  for (const [d, p, q] of [[0, [a - 1.75, b - 1.75], [a + 1.75, b - 1.75]], [1, [a - 1.75, b + 1.75], [a - 1.75, b - 1.75]], [2, [a + 1.75, b - 1.75], [a + 1.75, b + 1.75]], [3, [a + 1.75, b + 1.75], [a - 1.75, b + 1.75]]]) if (d < 3 || !m.lod) for (const h of [H + 1.6, H + 6]) lancet(m, p, q, 1.4, 2.1, h, h + 1.3, 0.55, SLATE);
  m.lathe(a, b, [[1.7, M - 0.2], [2.7, M + 0.9], [2.7, M + 2.3], [2.4, M + 2.3], [2.4, M + 1.2], [1.45, M + 1.2], [1.3, M + 10.2], [1.35, M + 11.4], [2.2, M + 12.4], [2.2, M + 13.5], [1.95, M + 13.5], [1.95, M + 12.6], [0.7, M + 12.6]], LIMEWASH, { n });
  for (let i = 0; i < 8; i++) { const t = ((i + 0.5) / 8) * Math.PI * 2; m.rod([a + Math.cos(t) * 1.75, b + Math.sin(t) * 1.75, M + 13.3], [a + Math.cos(t) * 1.75, b + Math.sin(t) * 1.75, M + 15.6], 0.16, LIMEWASH, { sides: 4 }); if (!m.lod) { const p = [a + Math.cos(t) * 2.52, b + Math.sin(t) * 2.52]; m.box(...p, 0.05, 0.9, M + 1.25, M + 1.95, SLATE, { turn: (t * 180) / Math.PI }); } }
  m.lathe(a, b, [[0, M + 15.4], [2.25, M + 15.5], [2.25, M + 15.9], [0.9, M + 17], [0.2, M + 17.8], [0, M + 18]], SLATE, { n }); m.rod([a, b, M + 17.8], [a, b, M + 19], 0.06, GILT); moon(m, a, b, M + 19.4, 0.42);
  if (!m.lod) m.spot([a, b, M + 14.4], "warm", { size: 2.4, power: 0.9 });
}

// ── 장충체육관: 낮은 원통 위에 덮은 넓고 흰 둥근 지붕 ──
export function jangchung(m) {
  put(m, 1125, 5757.6, 150, 40, 40); level(m, 44, 0); const n = m.lod > 1 ? 18 : m.lod ? 30 : 64, k = m.lod > 1 ? 3 : 8, R = 39.6;
  m.lathe(0, 0, [[43.6, -4], [43.6, 4.6], [44.1, 4.8], [44.1, 5.5], [38.4, 5.5]], "jcBase", { n }); if (near(m)) m.lathe(0, 0, [[43.4, 5.5], [43.4, 6.6], [43.2, 6.6], [43.2, 5.5]], STEEL, { n });
  m.lathe(0, 0, [[37.6, 5.4], [37.6, 11.6]], "jcGlass", { n }); m.lathe(0, 0, [[37.6, 11.5], [R + 0.6, 11.7], [R + 0.8, 13.4]], "jcWhite", { n }); m.solid(circle(0, 0, 38, 20), 20); m.solid(circle(0, 0, 43.6, 20), 5.5); m.deck(circle(0, 0, 43.6, 20), 5.5);
  // 지붕: 가운데로 갈수록 눕는 둥근 면과 꼭대기의 판
  const dome = Array.from({ length: k + 1 }, (_, i) => { const r = R + 0.8 - ((R - 10.2) * i) / k; return [r, 13.4 + 11.6 * (1 - (r / (R + 0.8)) ** 2)]; }); m.lathe(0, 0, dome, "jcRoof", { n, smooth: true }); const top = dome.at(-1)[1]; m.lathe(0, 0, [[11, top], [11.2, top + 0.7], [10.8, top + 0.9], [0, top + 1.5]], "jcWhite", { n });
  if (m.lod > 1) return;
  for (let i = 0; i < 32; i++) { const t = ((i + 0.5) / 32) * Math.PI * 2, at = (r) => [Math.cos(t) * r, Math.sin(t) * r, 13.55 + 11.6 * (1 - (r / (R + 0.8)) ** 2)]; m.rod(at(11), at(23), 0.13, STEEL, { sides: 4 }); if (!m.lod) m.rod(at(23), at(R + 0.5), 0.07, WHITE, { sides: 4 }); }
  for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); m.rod([c * 39, s * 39, 5.5], [c * 39.6, s * 39.6, 11.8], 0.16, WHITE, { sides: 4 }); }
  // 들머리: 유리 현관과 넓은 차양
  const hall = rect(36, -13, 46.5, 13); mass(m, hall, -2, 0, "jcBase", { roof: null }); mass(m, hall, 0, 7.4, "jcHall", { roof: "roof" }); m.prism(rect(35, -15, 50.5, 15), 7.4, 8.5, "jcWhite", "jcWhite", { under: WHITE }); m.solid(hall, 8); for (const b of [-13.6, -4.6, 4.6, 13.6]) m.column(49.6, b, 0.24, -1, 7.5, STEEL);
  m.sign("장충체육관", 50.6, 0, 8.9, 0, 2.6, { ink: "#3C6478", glow: 2.6, most: 24 }); m.sign("JANGCHUNG ARENA", 50.62, 0, 7.6, 0, 0.75, { ink: "#33515F", glow: 1.4, most: 24 }); for (const s of [-8, 0, 8]) if (!m.lod) m.pool(49, s, 9, 0.8);
  m.wash([39, -13], [39, 13], 5.5, 11.6, "white", { power: 0.4 });
}

// ── 신라호텔: 언덕 위의 붉은 갈색 판, 앞에 검은 기와를 얹은 로비 ──
export function shilla(m) {
  put(m, 977, 5500, 99.9, 60, 30); level(m, 30, -34); const S = "shillaRoom", T = rect(-57, -12.5, 58, 8.5), top = 82;
  m.ring(T, -16, 0, "shillaWall"); mass(m, T, 0, 8, "shillaBase", { roof: null }); mass(m, T, 8, 74.6, S, { roof: null, side: (i) => (i % 2 ? { skin: "shillaEnd" } : null) }); mass(m, T, 74.6, top, "shillaTop", { roof: "roofGreen", side: (i) => (i % 2 ? { skin: "shillaWall" } : null) }); m.solid(T, top);
  if (near(m)) {
    const eave = inset(T, -0.9); m.prism(eave, top - 0.2, top + 0.9, "shillaWall", "shillaWall", { under: "shillaWall" }); m.ring(inset(T, -0.35), 73.9, 74.7, "shillaWall"); m.box(-6, -1.5, 84, 11, top, top + 4.6, "shillaWall", { roof: "roof" }); plant(m, top, [[46, -1.5, 12, 10, 3.2, "louver"], [-52, -1.5, 6, 10, 3, "louver"]]); helipad(m, 24, -1.5, top + 4.7, 5);
    m.sign("THE SHILLA", 20, -12.6, top - 5.4, -90, 3.4, { ink: "#F1E7D2", glow: 2.6, most: 34 }); m.sign("THE SHILLA", 58.1, -2, top - 5.2, 0, 2.6, { ink: "#F1E7D2", glow: 2.4, most: 17 });
  } else m.box(-6, -1.5, 84, 11, top, top + 4.6, "shillaWall");
  // 남쪽의 연회장 기단과 서쪽의 낮은 동
  const P = [[-60, -56], [-44.6, -60], [-44.8, -66], [-5.8, -70], [-1, -13], [-57, -13]]; mass(m, P, -14, 0, "shillaWall", { roof: null }); mass(m, P, 0, 11.4, "shillaBase", { roof: "deckRoof" }); m.solid(P, 11.4); plant(m, 10.4, [[-34, -30, 16, 9, 2.8, "louver"], [-22, -50, 9, 7, 2.4]]);
  const Q = [[-57, 8.5], [-12, 8.5], [-10.5, 34], [-52.5, 52]]; m.ring(Q, -12, 13, "shillaWall"); m.cap(Q, 13, "roof"); m.solid(Q, 13);
  // 로비: 짙은 기와지붕 두 채가 꺾여 만난다
  const roof = { nx: 9, ny: 4, foot: 0.4, apron: 0.6, steps: [], plain: true, eave: 2.6, tile: "shillaTile", white: true, lift: 0.5 }; house(m, 1003, 5525, -42, 46, 24, { ...roof, tall: 8.6, rise: 7, door: "shillaDoor" }); house(m, 1027, 5512.5, 4, 40, 24, { ...roof, tall: 8.6, rise: 7, door: "shillaDoor" });
  if (near(m)) { put(m, 1016, 5532, 141, 14, 10); m.prism(rect(-9, -5, 9, 5.5), 4.6, 5.4, BRONZE, BRONZE, { under: WHITE }); for (const a of [-8, 8]) for (const b of [-4, 4.4]) m.column(a, b, 0.35, -1, 4.7, BRONZE); if (!m.lod) m.pool(0, 0, 10, 0.9); }
}

// ── 영빈관: 마당을 두른 한옥 네 채 ──
export function guesthouse(m) {
  const o = { plain: true, white: true, eave: 2.1, tall: 4.2, foot: 0.9, bracket: 0.6, door: "danSash" };
  for (const [x, y, t, W, D, rise, more] of [[1054, 5561, 90, 27, 24, 6.6], [1053.6, 5581, 90, 16, 20, 5.2], [1056, 5542, 90, 15, 19, 4.8], [1097.5, 5563, 90, 27, 24, 6.6], [1098.6, 5583, 90, 16, 20, 5.2], [1096, 5544, 90, 15, 19, 4.8], [1075.4, 5581.5, 90, 18, 13, 4.4], [1075.4, 5571, 0, 21, 11, 4.2, { nx: 5, open: true }], [1059.6, 5525.6, 3, 19, 15, 4.6], [1101.6, 5527, 3, 17, 16, 4.6], [1080.6, 5526, 3, 28, 20, 6.4, { nx: 7, title: "迎 賓 館", titleWide: 3.2, wash: true, bracket: 0.9 }]]) house(m, x, y, t, W, D, { ...o, nx: Math.max(3, Math.round(W / 4)), ny: Math.max(2, Math.round(D / 5)), rise, ...more });
}

// ── 국립극장 해오름극장: 돌기둥이 늘어선 앞면과 물결치는 처마, 넓은 돌계단 ──
export function haeoreum(m) {
  put(m, 496.7, 5142, 46, 70, 110); level(m, 0, -76, 0); const C = "ntsConc", F = 3.6, T = 21, a0 = -41, a1 = 31.5, f = -58.5;
  const front = rect(a0 + 3.5, f, a1 - 3.5, -16); m.ring(front, -4, F, C); const glass = near(m) ? "ntsGlass" : "ntsFar"; m.wall(front[0], front[1], F, T - 4.6, glass); m.wall(front[1], front[2], F, T - 4.6, glass); m.wall(front[3], front[0], F, T - 4.6, glass); m.ring(front, T - 4.6, T - 1, C); m.solid(front, T);
  const bed = rect(a0, f - 5.4, a1, -18); m.ring(bed, -4, F, "gidan"); m.cap(bed, F, "paving"); m.solid(bed, F); m.deck(bed, F);
  const E = rect(a0 - 1.2, f - 6.6, a1 + 1.2, -17), low = T - 5.2; // 물결 처마
  if (near(m)) {
    const wave = (p, q, k, amp, d) => { const s = m.lod ? 4 : 8; return Array.from({ length: k * s + 1 }, (_, i) => shift(mix(p, q, i / (k * s)), out(p, q, d + amp * Math.abs(Math.sin((i / s) * Math.PI))))); };
    for (const [i, k] of [[0, 18], [1, 11], [3, 11]]) { const p = E[i], q = E[(i + 1) % 4]; m.bend(wave(p, q, k, 0.5, -1.4), low, T, C, { tops: wave(p, q, k, 0.75, 0) }); }
    m.cap(inset(E, 0.2), T - 0.6, "ntsRoof"); m.cap(inset(E, 1.4), low + 0.05, CONC, { down: true, dim: 0.3 });
    const line = (p, q, n) => { for (let i = 0; i <= n; i++) { const [a, b] = mix(p, q, i / n); for (const s of [-0.62, 0.62]) { const [c, d] = Math.abs(q[0] - p[0]) > 1 ? [a + s, b] : [a, b + s]; m.box(c, d, 0.62, 0.62, F, low + 0.4, CONC); } m.posts.push([...m.at([a, b]), 0.8, T + m.base]); } }; line([a0 + 1.6, f - 3.4], [a1 - 1.6, f - 3.4], 9); line([a0 + 1.6, -52], [a0 + 1.6, -22], 4); line([a1 - 1.6, -52], [a1 - 1.6, -22], 4);
    for (let i = 0; i < 11; i++) { const a = a0 + 6 + i * 6, b0 = f + 3, b1 = -33; m.plate([[a, b0, T - 0.6], [a + 3.6, b0, T - 0.6], [a + 3.6, b0 + 2, T + 1.3], [a, b0 + 2, T + 1.3]], "ntsTan"); m.plate([[a + 3.6, b0, T - 0.6], [a + 3.6, b1, T - 0.6], [a + 3.6, b1, T + 1.3], [a + 3.6, b0 + 2, T + 1.3]], "ntsTan"); m.plate([[a, b1, T - 0.6], [a, b0, T - 0.6], [a, b0 + 2, T + 1.3], [a, b1, T + 1.3]], "ntsTan"); m.plate([[a, b0 + 2, T + 1.3], [a + 3.6, b0 + 2, T + 1.3], [a + 3.6, b1, T + 1.3], [a, b1, T + 1.3]], "deckRoof"); }
    m.sign("해오름극장", 8, f - 6.8, T - 3.9, -90, 2.5, { ink: "#F6F2E6", glow: 2.8, most: 20, out: 1 }); m.wall([0.9, f - 0.2], [5, f - 0.2], F + 3.2, F + 12, "poster");
    for (let i = 0; i < 6; i++) { const a = a0 + 7 + i * 12; if (!m.lod) m.pool(a, f - 2, 9, 0.8); } m.wash([a0 + 2, f - 3.6], [a1 - 2, f - 3.6], F, low, "warm", { power: 0.18 });
  } else m.prism(E, low, T, C, "ntsRoof");
  stairs(m, a0 + 8, a1 - 8, f - 5.4, f - 16, F, { cheek: 0.8 });
  // 객석, 무대, 뒤쪽의 낮은 동
  const H = rect(-23, -32, 19, 4); m.ring(H, 10, 27, C); m.cap(H, 26.6, "ntsTan"); m.solid(H, 27); const S = rect(-28, 4, 22, 39); m.ring(S, -6, 36, "ntsStage"); m.cap(S, 35.6, "ntsWhite"); m.solid(S, 36); if (near(m)) { m.ring(inset(S, -0.4), 34.6, 36.3, C); m.ring(inset(H, -0.4), 25.4, 27.2, C); }
  const B = rect(-35, 39, 26, 54); mass(m, B, -4, 14, "ntsBack", { roof: "roof" }); m.solid(B, 14); const L = rect(-57, 5, -38, 58); mass(m, L, -4, 11, "ntsBack", { roof: "roofGreen" }); m.solid(L, 11); mass(m, rect(-41, -16, 32, 4), -4, 18, "ntsBack", { roof: "ntsRoof" });
  const N = rect(32, -3.5, 72, 36.5); mass(m, N, -4, 15, "ntsBack", { roof: "ntsWhite", lip: 0.8 }); m.solid(N, 15); if (near(m)) m.box(48, 20, 25, 20, 14, 22, C, { roof: "ntsWhite" });
}

// ── 하늘극장: 둥근 유리벽 위에 얹은 납작한 회색 지붕 ──
export function haneul(m) {
  put(m, 557.5, 5160.5, -46, 26, 26); level(m, 0, -21); const n = m.lod > 1 ? 14 : m.lod ? 24 : 48, R = 20.6; m.lathe(0, 0, [[R - 1.4, -5], [R - 1.4, 3.4]], "ntsConc", { n }); m.lathe(0, 0, [[R - 1.6, 3.4], [R - 1.6, 9]], "ntsDrum", { n }); m.lathe(0, 0, [[R - 1.6, 8.9], [R, 9.1], [R, 10.6]], WHITE, { n }); m.lathe(0, 0, [[R, 10.6], [13, 12], [9, 12.6]], "ntsDome", { n, smooth: true }); m.lathe(0, 0, [[9, 12.6], [9, 13.6], [1.5, 14.4], [0, 14.4]], "ntsDome", { n }); m.solid(circle(0, 0, R, 18), 14); if (m.lod > 1) return;
  for (let i = 0; i < 9; i++) { const t = ((-128 + i * 9.5) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), e = [-s * 2.6, c * 2.6]; m.plate([[c * (R + 0.4) - e[0] / 2, s * (R + 0.4) - e[1] / 2, 1], [c * (R + 1.2) + e[0] / 2, s * (R + 1.2) + e[1] / 2, 1], [c * (R + 1.2) + e[0] / 2, s * (R + 1.2) + e[1] / 2, 8.4], [c * (R + 0.4) - e[0] / 2, s * (R + 0.4) - e[1] / 2, 8.4]], WHITE, { both: true }); }
  m.sign("하늘극장", 5, -R - 0.3, 9.1, -76, 1.2, { ink: "#33424A", glow: 1.8, most: 9 }); if (!m.lod) m.pool(0, -R - 3, 10, 0.9);
}

// ── 그랜드하얏트: 남산 자락에 활처럼 휘어 선 푸른 거울 ──
export function grandhyatt(m) {
  put(m, 296, 3676, 37, 90, 6); level(m, 0, 16); const n = m.lod > 1 ? 6 : m.lod ? 10 : 20, A = 53, top = 66, G = "hillMirror", bow = (b) => (a) => b - 5 * (a / A) ** 2, line = (f, from, to) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [a, f(a)]; });
  const S = line(bow(-11), -A, A), N = line(bow(6), A, -A), ring = [...S, ...N]; m.ring(ring, -14, 5, "hyattStone", { blank: true }); m.bend(S, 5, top, G); m.bend(N, 5, top, G); for (const [p, q] of [[S.at(-1), N[0]], [N.at(-1), S[0]]]) m.wall(p, q, 5, top, G); m.cap(ring, top - 0.9, "roof"); m.solid(ring, top); if (near(m)) { m.bend([...S].reverse(), top - 0.9, top, "roof"); m.bend([...N].reverse(), top - 0.9, top, "roof"); }
  const box = [...line(bow(-6), -44, 30), ...line(bow(3), 30, -44)]; m.ring(box, top - 1, top + 4.4, "hyattCrown"); m.cap(box, top + 4.4, "roof"); m.sign("GRAND HYATT", -28, bow(3)(-28) + 0.9, top + 1.1, 86, 2.8, { ink: "#E9EEF0", glow: 2.4, most: 26 }); m.sign("GRAND HYATT", 12, bow(-6)(12) - 0.9, top + 1.1, -87, 2.8, { ink: "#E9EEF0", glow: 2.4, most: 22 });
  // 남쪽으로 내려가는 층층 기단과 북쪽 들머리
  const E = [[-62, -36.5], [-47, -33], [-45, -41], [-31, -40], [-29, -49.5], [-13, -52], [-6, -47], [5.5, -43], [10, -33], [29, -34], [29, -40], [56, -43], [58.5, -31], [62.4, -32], [66, -16], [59.4, -14], [66.9, 18.4], [40, 20.8], [40, 0], [-53, 0], [-72, 0]], L = "hyattLow";
  m.ring(E, -18, -11, "hyattStone"); m.ring(E, -11, 0.6, L); m.cap(E, 0.6, "deckRoof"); m.solid(E, 0.6); if (near(m)) { const T = [[-50, -28], [-10, -34], [6, -28], [50, -28], [52, -10], [-50, -10]]; mass(m, T, 0, 5.4, L, { roof: "gidan" }); m.solid(T, 5.4); if (!m.lod) for (const a of [-40, -26, 14, 28, 44]) m.box(a, -19, 7, 9, 4.4, 5.8, "greenhouse", { roof: "hyattCrown" }); }
  const W = [[-72, 0], [-53, 0], [-53, 1], [-40, 4], [11, 6], [11, 22], [11.3, 60], [-20, 70], [-60, 65], [-84, 61], [-73.5, 27], [-91, 20], [-86, 4]]; m.ring(W, -8, 0, "hyattStone"); mass(m, W, 0, 5, L, { roof: "deckRoof" }); m.solid(W, 5); plant(m, 4, [[-60, 40, 14, 9, 3], [-30, 52, 18, 8, 2.6, "louver"]]);
  if (near(m)) { m.prism(rect(12, 4, 40, 30), 5.6, 6.8, BRONZE, "roof", { under: WHITE }); for (const a of [14, 26, 38]) for (const b of [18, 28.5]) m.column(a, b, 0.45, -1, 5.7, CONC); m.wall([40, 6], [12, 6.4], -0.5, 5, "hallGlass"); if (!m.lod) for (const a of [17, 26, 35]) m.pool(a, 22, 10, 1); }
}
