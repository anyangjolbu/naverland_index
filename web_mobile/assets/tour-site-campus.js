// 대학과 병원, 건대입구의 큰 건물: 경희대 평화의전당, 연세대 언더우드관과 두 석조관, 고려대 본관과 옛 도서관, 서울대병원과 대한의원, 건대 스타시티, 이화여대 대강당과 파이퍼홀
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 겉모습은 사진으로 알려진 특징을 살려 만들었다.
import { arc, circle, rect } from "./tour-mason.js?v=20261226jong1";
import { awning, helipad, inset, long, mass, mix, out, plant, shift, slab, STEEL, WHITE } from "./tour-site-kit.js?v=20261226jong1";
import { court, put } from "./tour-site-hanok.js?v=20261226jong1";
import { cornice, gable, hip, IRON, spire, stairs } from "./tour-site-stone.js?v=20261226jong1";
import { MADE, paint } from "./tour-world.js?v=20261226roof4";

const TRIM = paint("#B9AC97", MADE.stone), PALE = paint("#C4BEB1", MADE.stone), BRONZE = paint("#4F4A3C", MADE.metal), DIM = paint("#1E1D1B"), HEDGE = paint("#46542F", 0.02), PINE = paint("#4C5B37", 0.02), BARK = paint("#5B4A3B", MADE.wood), NAVY = paint("#2B3F6B", 0.03), CRIMSON = paint("#7E2B33", 0.03), JET = paint("#38332F", MADE.metal), PLASTER = paint("#DBD8CF", MADE.stone), DIAL = paint("#EDEAE0", 0.7);
const near = (m) => m.lod < 2, level = (m, a, b, up = 0) => { m.base += m.foot(a, b) + up; }; // 바닥을 [a, b] 자리의 땅에 맞춘다

// ── 석조 고딕에 함께 쓰는 꼴 ──
// 벽 p-q의 자리: 벽을 따라 s, 높이 h, 벽 앞으로 d
const on = (p, q, d) => { const l = long(p, q), o = out(p, q, d); return (s, h) => [p[0] + ((q[0] - p[0]) * s) / l + o[0], p[1] + ((q[1] - p[1]) * s) / l + o[1], h]; };
// 뾰족한 무지개 [[벽을 따라 m, 높이], ...]: 왼쪽 밑에서 오른쪽 밑까지. k가 1에 가까울수록 곧은 삼각이다
const ogive = (s0, s1, h, rise, n, k = 0.6) => Array.from({ length: n * 2 + 1 }, (_, i) => { const t = i <= n ? i / n : 2 - i / n; return [s0 + ((s1 - s0) * i) / (n * 2), h + rise * t ** k]; });
const face = (m, p, q, pts, skin, d) => { const f = on(p, q, d); m.plate(pts.map(([s, h]) => f(s, h)), skin); };
// 뾰족창 하나: c 가운데, w 폭, low 창턱, spring 무지개가 시작하는 높이, rise 솟은 높이. trim은 돌 테두리의 폭
function lancet(m, p, q, c, w, low, spring, rise, glass, { trim = 0.3, stone = "khPier", d = 0.05 } = {}) {
  const n = m.lod ? 2 : w > 3.5 ? 5 : 3, one = (x, e) => [[c - w / 2 - x, low - x], [c + w / 2 + x, low - x], ...ogive(c - w / 2 - x, c + w / 2 + x, spring, rise + e, n).reverse()];
  if (trim) face(m, p, q, one(trim, trim * 1.3), stone, d);
  face(m, p, q, one(0, 0), glass, d + 0.06);
}
// 네모난 창틀 하나: 칸의 수는 겉감의 칸이 정한다
const win = (m, p, q, c, w, low, tall, skin, d = 0.07) => { const f = on(p, q, d); m.wall(f(c - w / 2, 0).slice(0, 2), f(c + w / 2, 0).slice(0, 2), low, low + tall, skin); };
// 벽에 붙인 동그라미
const dial = (m, p, q, c, h, r, skin, d, n = m.lod ? 10 : 20) => face(m, p, q, circle(c, h, r, n), skin, d);
// 장미창의 살
function spokes(m, p, q, c, h, r0, r1, n, w, skin, d) { for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); face(m, p, q, [[c + x * r0 + y * w, h + y * r0 - x * w], [c + x * r1 + y * w, h + y * r1 - x * w], [c + x * r1 - y * w, h + y * r1 + x * w], [c + x * r0 - y * w, h + y * r0 + x * w]], skin, d); } }
// 둘레를 두른 돌띠
const band = (m, ring, h, tall, reach, skin) => m.prism(inset(ring, -reach), h, h + tall, skin, skin, { under: skin });
// 성가퀴: 고리의 변마다 n개. only는 만들 변
function merlons(m, ring, h, { w = 1.1, tall = 1, thick = 0.5, skin = PALE, only = null } = {}) {
  if (m.lod) return; ring.forEach((p, i) => { if (only && !only.includes(i)) return; const q = ring[(i + 1) % ring.length], l = long(p, q), n = Math.max(2, Math.round((l / w + 1) / 2)), turn = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI; for (let k = 0; k < n; k++) { const [a, b] = shift(mix(p, q, (w / 2 + ((l - w) * k) / (n - 1)) / l), out(p, q, -thick / 2)); m.box(a, b, w, thick, h, h + tall, skin, { turn }); } });
}
// 작은 첨탑
const pin = (m, a, b, w, low, high, tip, skin) => { const k = w / 2; m.box(a, b, w, w, low, high, skin, { roof: null }); spire(m, rect(a - k * 1.25, b - k * 1.25, a + k * 1.25, b + k * 1.25), high, tip - high, skin); };
// 층마다 좁아지는 버팀벽. steps [[아래, 위, 폭, 벽에서 나온 깊이], ...], (x, y)는 벽에 닿는 자리, dir은 나가는 쪽(0 +a, 1 +b, 2 -a, 3 -b)
const pier = (m, x, y, dir, steps, skin) => { const [u, v] = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir]; for (const [low, high, w, d] of steps) { const c = d / 2 - 0.15; m.box(x + u * c, y + v * c, u ? d + 0.3 : w, u ? w : d + 0.3, low, high, skin); } };
// 용마루가 b쪽으로 놓인 맞배지붕. wall을 주면 앞뒤 박공을 막고, cope를 주면 박공 위에 돌을 얹는다. hipped는 뒤쪽을 모임지붕으로 눕힌 길이
function ridge(m, a0, b0, a1, b1, h, rise, skin, { eave = 0.4, wall = null, cope = null, over = 0, hipped = 0 } = {}) {
  const c = (a0 + a1) / 2, e = (eave * rise) / ((a1 - a0) / 2), y0 = b0 - over, y1 = b1 + (hipped ? eave : over), t = b1 - hipped, both = !m.lod && eave > 0, o = { both, dim: 0 };
  m.plate([[a0 - eave, y1, h - e], [a0 - eave, y0, h - e], [c, y0, h + rise], [c, hipped ? t : y1, h + rise]], skin, o); m.plate([[a1 + eave, y0, h - e], [a1 + eave, y1, h - e], [c, hipped ? t : y1, h + rise], [c, y0, h + rise]], skin, o);
  if (hipped) m.plate([[a1 + eave, y1, h - e], [a0 - eave, y1, h - e], [c, t, h + rise]], skin, o);
  if (wall) { m.plate([[a0, b0, h], [a1, b0, h], [c, b0, h + rise]], wall); if (!hipped) m.plate([[a1, b1, h], [a0, b1, h], [c, b1, h + rise]], wall); }
  if (cope && near(m)) for (const b of hipped ? [b0] : [b0, b1]) for (const a of [a0, a1]) m.rod([a, b, h + 0.05], [c, b, h + rise + 0.2], 0.26, cope, { sides: 4 });
}
// 지붕창: 앞을 b쪽으로 s(-1 앞, 1 뒤)만큼 본다
function dormer(m, a, b, w, h, tall, s, skin, roof, glass, deep = 2.4) {
  const y0 = Math.min(b, b - s * deep), y1 = Math.max(b, b - s * deep); m.ring(rect(a - w / 2, y0, a + w / 2, y1), h, h + tall, skin); ridge(m, a - w / 2, y0, a + w / 2, y1, h + tall, w * 0.32, roof, { eave: 0.12, over: 0.15, wall: skin });
  const p = [a - (s < 0 ? w / 2 : -w / 2), b], q = [a + (s < 0 ? w / 2 : -w / 2), b]; win(m, p, q, w / 2, w - 0.4, h + 0.15, tall - 0.2, glass, 0.05);
}
// 청동 사람: 받침돌 위의 외투 입은 모습
function bronze(m, a, b, h, tall, skin = BRONZE) { const k = tall / 2; m.lathe(a, b, [[0.36, 0], [0.3, 0.7], [0.34, 1.35], [0.3, 1.55], [0.1, 1.64], [0.15, 1.78], [0.12, 1.95], [0, 2]].map(([r, y]) => [r * k, h + y * k]), skin, { n: 6, smooth: true }); for (const s of [1, -1]) m.rod([a + s * 0.34 * k, b, h + 1.5 * k], [a + s * 0.42 * k, b - 0.16 * k, h + 0.8 * k], 0.09 * k, skin, { sides: 4 }); }
// 둥글게 다듬은 나무
const bush = (m, a, b, r, tall, skin = PINE) => { const h = m.foot(a, b), y = h + tall - r; m.lathe(a, b, [[0.3 * r, y - r * 0.55], [r, y - r * 0.1], [r * 0.86, y + r * 0.45], [r * 0.4, y + r * 0.86], [0, y + r * 0.95]], skin, { n: 9, smooth: true }); if (tall > r * 1.8) m.rod([a, b, h - 0.4], [a, b, y - r * 0.4], 0.12, BARK, { sides: 5 }); };
const flag = (m, a, b, h, tall, skin) => { m.rod([a, b, h], [a, b, h + tall], 0.05, STEEL, { sides: 4 }); m.plate([[a, b, h + tall - 1.1], [a + 1.6, b, h + tall - 1.2], [a + 1.6, b, h + tall - 0.2], [a, b, h + tall - 0.1]], skin, { both: true }); };

// ── 경희대 평화의전당: 화강석으로 쌓은 프랑스 고딕. 네모난 쌍탑과 장미창, 세 문, 옆벽에 줄지은 버팀벽 ──
export function peacehall(m) {
  put(m, 5187, 10250, 6.34, 40, 70); level(m, 0, -50, 2.4); const S = "khStone", P = "khPier", R = "khRail", G = "khGlass", K = "khRoof", F = -36.4, B = -27.4, TOP = 58.4;
  // 큰 방: 얕은 맞배지붕과 양옆의 버팀벽
  const N = rect(-26.3, -28, 26.3, 24.5), H = 33.4; m.ring(N, -14, H, S); ridge(m, -26.3, -28, 26.3, 24.5, H - 1, 5.4, K, { eave: 0 }); m.solid(N, H);
  if (near(m)) for (const s of [1, -1]) {
    const x = s * 26.3, p = [x, s * -28 - (s > 0 ? 0 : 3.5)], q = [x, s > 0 ? 24.5 : -28], at = (b) => Math.abs(b - p[1]), I = [[x, p[1]], [x, q[1]]]; m.wall(on(...I, 0.08)(0, 0).slice(0, 2), on(...I, 0.08)(52.5, 0).slice(0, 2), H - 1.5, H, R); m.wall(q, p, H - 1.4, H, "roof"); m.wall(on(...I, 0.1)(0, 0).slice(0, 2), on(...I, 0.1)(52.5, 0).slice(0, 2), 10.9, 11.4, P);
    for (let k = 0; k < 10; k++) { const b = -27 + k * 5.7; pier(m, x, b, s > 0 ? 0 : 2, m.lod ? [[-12, H + 1.4, 1.5, 2.6]] : [[-12, 11.4, 1.9, 3.2], [11.4, 21, 1.6, 2.5], [21, H + 0.6, 1.4, 1.7]], P); for (const t of m.lod ? [0] : [-0.5, 0.5]) pin(m, x + s * 0.7, b + t, m.lod ? 1.2 : 0.72, H + 0.4, H + 3.4, H + 6.4, P); if (k > 8) continue; const c = at(b + 2.85); lancet(m, p, q, c, 2.9, 12.3, 17.8, 2.6, G); lancet(m, p, q, c, 2.5, 22.6, 27.4, 2.3, G); if (!m.lod) win(m, p, q, c, 2.7, 3, 5.2, "khRelief"); }
  }
  // 뒤쪽: 양옆으로 나온 날개와 무대
  for (const s of [1, -1]) { const a0 = s > 0 ? 20 : -33.2, r = rect(a0, 24.5, a0 + 13.2, 37.2); m.ring(r, -14, 34, S); gable(m, a0, 24.5, a0 + 13.2, 37.2, 34, 7, K, { eave: 0.15, wall: S }); m.solid(r, 38); if (near(m)) { const e = s * 33.2, p = [e, s > 0 ? 24.5 : 37.2], q = [e, s > 0 ? 37.2 : 24.5]; lancet(m, p, q, 6.35, 4, 16, 25, 4, G, { trim: 0.45 }); for (const b of [24.8, 36.9]) { m.box(e, b, 1.7, 1.7, -14, 35, P); pin(m, e, b, 1.2, 35, 38, 42, P); } } }
  const D = rect(-20, 24.5, 20, 42); m.ring(D, -14, 38, S); m.cap(D, 37, K); m.solid(D, 38); if (near(m)) { m.ring(inset(D, -0.15), 37, 38.02, P); m.ring([...D].reverse(), 36.9, 38.02, P); for (let i = 0; i < 7; i++) pin(m, -18 + i * 6, 41.8, 0.9, 30, 40, 43, P); }
  // 쌍탑
  for (const s of [1, -1]) {
    const x0 = s > 0 ? 5.6 : -20, x1 = s > 0 ? 20 : -5.6, T = rect(x0, F, x1, B), X = (u) => s * u; m.solid(T, TOP);
    if (!near(m)) { m.ring(T, -14, 0, S); m.ring(T, 0, TOP + 1, "khFar"); m.cap(T, TOP, K); continue; }
    m.ring(T, -14, TOP, S); m.cap(T, TOP - 1.2, K); m.ring([...inset(T, 0.5)].reverse(), TOP - 1.2, TOP, P); for (const h of [19, 33.5, 46]) band(m, T, h, 0.5, 0.32, P); m.ring(inset(T, -0.1), TOP - 2.2, TOP, R); merlons(m, T, TOP, { w: 1.5, tall: 1.8, thick: 0.7, skin: P });
    const tiers = (w, d) => (m.lod ? [[-10, 61.4, w * 0.92, d * 0.8]] : [[-10, 11.4, w, d], [11.4, 19.2, w * 0.96, d * 0.92], [19.2, 33.7, w * 0.92, d * 0.82], [33.7, 46.2, w * 0.86, d * 0.7], [46.2, 61, w * 0.8, d * 0.58], [61, 61.8, w * 0.94, d * 0.7]]);
    for (const [u, w, d] of [[6.9, 2.2, 1.5], [15.5, 1.4, 1.2], [17.5, 2.3, 2], [19.5, 1.4, 1.4]]) pier(m, X(u), F, 3, tiers(w, d), P); for (const [b, w, d] of [[-35.2, 2, 1.5], [-28.6, 2.5, 1.9]]) pier(m, X(20), b, s > 0 ? 0 : 2, tiers(w, d), P); for (const u of [6.6, 19]) m.box(X(u), B, 1.8, 1.4, 34, 61.4, P);
    if (!m.lod) for (const [u, d] of [[6.9, 1.35], [15.5, 1.1], [19.5, 1.25]]) for (const h of [36.5, 49]) pin(m, X(u), F - d, 0.55, h, h + 4.4, h + 7.4, P);
    const p = [x0, F], q = [x1, F], c = X(11.3) - x0; lancet(m, p, q, c, 4.4, 20.4, 27.4, 4.3, G, { trim: 0.55 }); lancet(m, p, q, c, 4.4, 11.4, 15.2, 2.6, G, { trim: 0.4 }); // 옆 창과 회랑 뒤의 창
    for (const t of [-1.75, 1.75]) { lancet(m, p, q, c + t, 2, 35.2, 41.6, 2.4, G); lancet(m, p, q, c + t, 2, 47.4, 53, 2.4, G); if (!m.lod) face(m, p, q, [[c + t - 1.6, 54.4], [c + t + 1.6, 54.4], [c + t, 57.2]], P, 0.04); } m.box(X(11.3), F - 0.2, 0.7, 0.7, 34, 56.4, P);
    m.box(X(11.3), F - 0.3, 7.2, 0.8, 32.1, 33.5, "khCorbel", { roof: P, under: P });
    if (!m.lod) { dial(m, p, q, c, 29.2, 1.35, P, 0.15); dial(m, p, q, c, 29.2, 1.05, G, 0.19); spokes(m, p, q, c, 29.2, 0.15, 1.1, 8, 0.05, P, 0.23); win(m, p, q, c, 4.4, 27, 0.35, P, 0.16); }
    m.box(X(11.3), F - 0.6, 7.2, 1.4, 10.8, 11.4, P, { under: P }); m.box(X(11.3), F - 1, 7.2, 0.4, 11.4, 14.8, "khGallery", { roof: P }); portal(m, p, q, c, 3.8, 4, 2.9, { d: 1.7, e: 0.8, shoulder: 5.6, apex: 14.2 });
    const e = [X(20), s > 0 ? F : B], f = [X(20), s > 0 ? B : F]; for (const [w, a, b, r] of [[1.7, 3, 6.6, 1.8], [1.7, 13, 16.6, 1.8], [1.8, 21.6, 28, 2.2], [1.8, 35.4, 41.8, 2.2], [1.8, 47.4, 53, 2.2]]) lancet(m, e, f, s > 0 ? 4.7 : 4.3, w, a, b, r, G); lancet(m, [x1, B], [x0, B], 7.2, 3, 47.4, 53, 2.8, G);
  }
  // 두 탑 사이: 장미창을 얹은 큰 창과 삼각 박공
  const p = [-5.6, -36], q = [5.6, -36], c = 5.6; m.wall(p, q, -14, 39, S); ridge(m, -5.6, -36, 5.6, B, 39, 9.4, K, { eave: 0, wall: S, cope: P }); if (!near(m)) { m.wall([-20, F - 0.6], [20, F - 0.6], 32.6, 34, P); return; }
  lancet(m, p, q, c, 8.2, 17.9, 25.2, 6.6, G, { trim: 0.75 }); m.box(0, -36.3, 11.2, 0.9, 32.1, 33.5, "khCorbel", { roof: P, under: P }); for (let i = -3; i <= 3; i++) lancet(m, p, q, c + i * 1.46, 0.95, 34.7, 37, 0.9, G, { trim: 0.18 }); for (const [t, w, h, k] of [[0, 1.4, 40.4, 43.4], [-2.4, 1, 39.9, 41.2], [2.4, 1, 39.9, 41.2]]) lancet(m, p, q, c + t, w, h, k, 1.1, G, { trim: 0.2 });
  dial(m, p, q, c, 27.7, 2.75, P, 0.16); dial(m, p, q, c, 27.7, 2.3, G, 0.2); if (!m.lod) { spokes(m, p, q, c, 27.7, 0.5, 2.35, 12, 0.08, P, 0.25); dial(m, p, q, c, 27.7, 0.55, P, 0.27); dial(m, p, q, c, 27.7, 1.35, P, 0.22); dial(m, p, q, c, 27.7, 1.2, G, 0.24); win(m, p, q, c, 8.2, 24.2, 0.5, R, 0.17); }
  m.box(0, -36.8, 11.2, 1.6, 10.8, 11.4, P, { under: P }); m.box(0, -37.3, 11.2, 0.4, 11.4, 15.2, "khGallery", { roof: P }); portal(m, p, q, c, 6, 4.6, 4.2, { d: 2.4, e: 1, shoulder: 7, apex: 16.8, doors: 2 });
  pin(m, 0, -35.9, 1.1, 46.6, 50, 54.2, P); for (const s of [1, -1]) { pin(m, s * 1.25, -35.9, 0.65, 45.8, 48.4, 51, P); pin(m, s * 5, -36.1, 0.9, 38.6, 43, 47, P); if (!m.lod) for (let i = 1; i < 7; i++) m.box(s * (5.6 - i * 0.74), -36, 0.3, 0.5, 39.2 + i * 1.24, 39.8 + i * 1.24, P); }
  // 들머리: 넓은 돌계단, 난간을 두른 단과 청동 군상
  const E = rect(-21.8, -40, 21.8, -28); m.prism(E, -10, 0, "gidan", "paving"); m.solid(E, 0); m.deck(E, 0.02); m.base -= 2.4; stairs(m, -14, 14, -40, -46.4, 2.4, { cheek: 0 }); for (const s of [1, -1]) {
    const r = rect(s > 0 ? 14 : -21.8, -48.6, s > 0 ? 21.8 : -14, -40); m.prism(r, -8, 2.4, "gidan", "paving"); m.solid(r, 2.4); m.deck(r, 2.42); const y = inset(r, 0.2); for (const i of [0, 1, 3]) { const [u, v] = [y[i], y[(i + 1) % 4]]; if (!m.lod) m.wall(u, v, 2.4, 3.4, "empireRail"), m.wall(v, u, 2.4, 3.4, "empireRail"); m.fence(u, v, 2.4, 3.5); const o = mix(u, v, 0.5); m.box(o[0], o[1], i ? 0.45 : 7.8, i ? 8.6 : 0.45, 3.4, 3.65, PALE, { under: PALE }); }
    for (const [a, b] of y) m.box(a, b, 0.9, 0.9, 2.4, 4.1, PALE); const g = s * 17.9; m.box(g, -44, 2.6, 2.6, 2.4, 4.2, PALE); if (!m.lod) for (const [a, b, k] of [[-0.6, -0.3, 2.7], [0.55, -0.4, 2.5], [0, 0.55, 3.2]]) { bronze(m, g + a, -44 + b, 4.2, k); m.rod([g + a, -44 + b, 4.2 + k * 0.72], [g + a * 1.5, -44.4 + b, 4.2 + k * 1.15], 0.1, BRONZE, { sides: 5 }); }
  }
  m.sign("평화의전당", 17.9, -48.62, 0.6, -90, 0.95, { ink: "#4A463C", glow: 0.6, most: 7 }); m.sign("GRAND PEACE PALACE", -17.9, -48.62, 0.8, -90, 0.5, { ink: "#4A463C", glow: 0.6, most: 7 }); court(m, -26, -80, 30, -46.5, "paving", { step: 5, lift: 0.14 }); m.base += 2.4;
  m.wash([-20, F - 0.4], [20, F - 0.4], 0, 33, "warm", { power: 0.2 }); if (!m.lod) { for (const a of [-11.3, 0, 11.3]) m.pool(a, -41, 9, 0.9); for (const s of [1, -1]) for (const b of [-14, 6]) m.pool(s * 33, b, 10, 0.5); }
}
// 깊이 파인 뾰족 문: 앞으로 나온 박공, 안쪽으로 한 겹 더, 돋을새김과 나무 문
function portal(m, p, q, c, w, spring, rise, { d, e, shoulder, apex, doors = 1 }) {
  const P = "khPier", n = m.lod ? 2 : 4, o = out(p, q, d), l = c - w / 2, r = c + w / 2, line = [shift(p, o), shift(q, o)]; slab(m, ...line, [[l - e, 0], [l, 0], ...ogive(l, r, spring, rise, n), [r, 0], [r + e, 0], [r + e, shoulder], [c, apex], [l - e, shoulder]], d, P);
  const k = w * 0.1, v = out(p, q, d * 0.5); if (!m.lod) slab(m, shift(p, v), shift(q, v), [[l - 0.05, 0], [l + k, 0], ...ogive(l + k, r - k, spring, rise * 0.8, n), [r - k, 0], [r + 0.05, 0], ...ogive(l - 0.05, r + 0.05, spring, rise + 0.05, n).reverse()], d * 0.5, P);
  face(m, p, q, [[l, 0], [r, 0], ...ogive(l, r, spring, rise, n).reverse()], "khRelief", 0.08); const f = doors > 1 ? [-w * 0.21, w * 0.21] : [0]; for (const t of f) face(m, p, q, [[c + t - w * 0.17 * (doors > 1 ? 1 : 1.9), 0], [c + t + w * 0.17 * (doors > 1 ? 1 : 1.9), 0], [c + t + w * 0.17 * (doors > 1 ? 1 : 1.9), 4], [c + t - w * 0.17 * (doors > 1 ? 1 : 1.9), 4]], "khDoor", 0.16);
}

// ── 연세대: 흑갈색 운모편암에 밝은 돌 창틀을 두르고 담쟁이가 덮은 튜더 고딕 ──
// 담쟁이 자국 [[처음, 끝, 꼭대기, 아래], ...]: 크고 작은 잎 덩이를 겹쳐 쌓아 가장자리가 들쭉날쭉하다. 벽의 끝은 넘지 않는다
const ivy = (m, p, q, list) => { if (near(m)) for (const [s0, s1, h, low = -1.5] of list) {
  const l = long(p, q), w = s1 - s0, wob = (k) => { const v = Math.sin(k * 12.9898 + s0 * 7.31 + h * 3.17) * 43758.5453; return v - Math.floor(v); }, clump = (c, y, rx, ry, k, d, skin) => face(m, p, q, Array.from({ length: m.lod ? 6 : 11 }, (_, i) => { const t = ((i + wob(k)) * Math.PI * 2) / (m.lod ? 6 : 11), r = 0.78 + 0.44 * wob(k * 3 + i); return [Math.max(0.02, Math.min(l - 0.02, c + Math.cos(t) * rx * r)), Math.max(low, Math.min(h, y + Math.sin(t) * ry * r))]; }), skin, d);
  const n = Math.max(1, Math.round((h - low) / (m.lod ? 3.2 : 1.7))); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, thin = 1 - 0.55 * f * f; clump((s0 + s1) / 2 + (wob(i + 5) - 0.5) * w * 0.5 * f, low + (h - low) * f, w * 0.56 * thin, ((h - low) / n) * 0.95, i + 1, 0.1 + 0.02 * (i % 3), i % 3 === 1 ? "ysIvyDark" : "ysIvy"); }
} };
// 밝은 돌로 테를 두른 문과 그 앞의 계단. 문턱의 높이 h, 무지개가 시작하는 높이 spring
function porch(m, b, h, w, down, spring = 2, rise = 1.2) {
  const p = [-6, b], q = [6, b], f = (k, up, n) => [[6 - k, h - 0.2], [6 + k, h - 0.2], ...ogive(6 - k, 6 + k, h + spring, up, n, 0.5).reverse()]; face(m, p, q, f(w / 2 + 0.5, rise + 0.55, 4), TRIM, 0.1); face(m, p, q, f(w / 2, rise, 4), DIM, 0.18); if (!m.lod) { win(m, p, q, 6, w * 0.8, h, spring + 0.1, "door", 0.24); m.pool(0, b - 2, 5, 0.7); }
  const r = rect(-w / 2 - 1.1, b - 1.6, w / 2 + 1.1, b); m.prism(r, -3, h, "gidan", "gidan"); m.deck(r, h + 0.02); m.ring(rect(-w / 2 - 1.1, b - 1.6 - down, w / 2 + 1.1, b - 1.6), -2.5, 0.01, "gidan"); stairs(m, -w / 2 - 0.4, w / 2 + 0.4, b - 1.6, b - 1.6 - down, h, { cheek: 0.7 });
}
export function underwood(m) {
  put(m, -4880, 6667.9, -14.44, 52, 14); level(m, 0, -11); const S = "ysStone", W = "ysWin", body = rect(-26, -7.1, 26, 7.1), H = 10.6; m.ring(body, -5, H, S); m.solid(body, 13); gable(m, -26, -7.1, 26, 7.1, H, 3.9, "ysSlate", { eave: 0.3, wall: S });
  const T = rect(-5.1, -8.4, 5.1, 7.6), top = 19.6; m.ring(T, -5, top, S); m.cap(T, top - 0.9, "roof"); m.solid(T, 20); const U = rect(5.1, 1.4, 9.5, 7.9); m.ring(U, -5, 20.8, S); m.cap(U, 20.2, "roof"); m.solid(U, 20.8); if (!near(m)) return;
  for (const s of [1, -1]) for (const e of [1, -1]) m.rod([s * 26.05, e * 7.4, H - 0.1], [s * 26.05, 0, H + 4.1], 0.27, TRIM, { sides: 4 });
  // 창: 반지하, 1층, 2층. 바깥 칸은 두 짝, 나머지는 네 짝
  for (const s of [-1, 1]) { const p = [-26, s * 7.1], q = [26, s * 7.1], [u, v] = s < 0 ? [p, q] : [q, p]; for (const a of [-22.9, -16.2, -9.1, 9.1, 16.2, 22.9]) { const n = Math.abs(a) > 20 ? 2 : 4, c = s < 0 ? a + 26 : 26 - a; win(m, u, v, c, n * 0.98, 0.35, 1.5, "ysLow"); win(m, u, v, c, n * 0.98, 3.1, 2.5, W); win(m, u, v, c, n * 0.98, 6.9, 2.5, W); } if (s < 0) ivy(m, u, v, [[0, 1.9, 9.6], [4.4, 7.6, 10.4], [12.1, 14.7, 9.2], [19.1, 20.8, 10.3], [31.2, 32.7, 7.6], [37.2, 39.6, 10], [44.4, 47.4, 10.4], [50.2, 52, 8.4], [7.4, 11.4, 6.8, 5.7], [40, 43.6, 6.8, 5.7]]); }
  for (const s of [1, -1]) { const p = [s * 26, s * -7.1], q = [s * 26, s * 7.1]; for (const h of [3.1, 6.9]) for (const c of [3.4, 7.1, 10.8]) win(m, p, q, c, c === 7.1 ? 2.94 : 0.98, h, 2.5, W); lancet(m, p, q, 7.1, 0.9, 11.2, 12.3, 0.4, DIM, { trim: 0.2, stone: TRIM }); ivy(m, p, q, [[0, 2.7, 8.8], [11.7, 14.2, 7.2]]); }
  // 가운데 탑: 무지개문, 두 층을 이은 내민창, 문장을 새긴 돌판
  const p = [-5.1, -8.4], q = [5.1, -8.4], O = [[-2.5, -8.4], [-1.55, -9.5], [1.55, -9.5], [2.5, -8.4]], f = (k) => O.map(([a, b]) => [a * k, -8.4 + (b + 8.4) * k]); m.plate(O.map((x) => [...x, 5.5]).reverse(), TRIM); for (let i = 0; i < 3; i++) { m.wall(O[i], O[i + 1], 5.5, 14.4, TRIM); for (const h of [6.4, 10.6]) win(m, O[i], O[i + 1], long(O[i], O[i + 1]) / 2, i === 1 ? 2.94 : 0.98, h, 2.5, W, 0.05); m.wall(f(0.86)[i], f(0.86)[i + 1], 4.9, 5.5, TRIM); }
  m.cap(O, 14.4, TRIM); m.box(0, -9.35, 1.5, 0.35, 14.4, 15.5, TRIM); for (const s of [1, -1]) m.box(s * 1.2, -9.3, 0.9, 0.3, 14.4, 14.9, TRIM); win(m, p, q, 5.1, 2.94, 15.8, 1.5, "ysLow", 0.08); m.box(0, -8.5, 3.3, 0.6, 17.5, 21, TRIM); dial(m, [-1.65, -8.8], [1.65, -8.8], 1.65, 19.3, 1, paint("#8D8270", MADE.stone), 0.05); dial(m, [-1.65, -8.8], [1.65, -8.8], 1.65, 19.3, 0.72, TRIM, 0.09);
  for (const [a, b, w, d, h] of [[-4.2, -8.15, 1.9, 0.6, 20.3], [4.2, -8.15, 1.9, 0.6, 20.5], [4.85, -5.6, 0.6, 4.6, 20.5], [-4.85, -5.6, 0.6, 4.6, 20.3], [-3.6, 7.3, 3, 0.6, 20.4], [7.3, 1.65, 4.4, 0.6, 21.3], [9.2, 4.6, 0.6, 6.4, 21.3]]) { m.box(a, b, w, d, top - 0.3, h - 0.2, S); m.box(a, b, w + 0.15, d + 0.15, h - 0.2, h, TRIM, { under: TRIM }); }
  m.ring(inset(T, -0.05), top - 0.25, top + 0.02, TRIM); for (const s of [1, -1]) { const u = [s * 5.1, s > 0 ? -8.4 : 7.6], v = [s * 5.1, s > 0 ? 7.6 : -8.4]; win(m, u, v, s > 0 ? 6.4 : 9.6, 3.92, 15.4, 2.5, W); win(m, u, v, s > 0 ? 2 : 14, 0.98, 15.4, 2.5, W); } ivy(m, p, q, [[7.6, 10.2, 18.6], [0, 2.1, 12.4]]); ivy(m, [5.1, -8.4], [5.1, 7.6], [[0, 4.4, 17.2]]); porch(m, -8.4, 2.4, 2.8, 5.2, 1.4, 0.8);
  flag(m, -1.6, -7.6, top, 6, WHITE); flag(m, 2, -7.6, top, 6.4, NAVY);
  // 본관 앞 뜰: 곧은 돌길, 네모로 두른 산울타리, 동그랗게 다듬은 소나무, 가운데의 언더우드 동상
  court(m, -1.9, -80, 1.9, -15.4, "paving", { step: 5 }); court(m, -16, -46, -1.9, -43, "paving", { step: 5 }); court(m, 1.9, -46, 16, -43, "paving", { step: 5 });
  if (!m.lod) { for (const s of [1, -1]) { for (const [a, b, w, d] of [[3.4, -33, 0.9, 14], [9.5, -26.4, 11.4, 0.9], [3.4, -56, 0.9, 13], [9, -49.4, 10.5, 0.9], [14, -58, 0.9, 12]]) { const n = Math.ceil(Math.max(w, d) / 4); for (let k = 0; k < n; k++) { const x = s * a + (w > d ? -w / 2 + ((k + 0.5) * w) / n : 0), y = b + (d > w ? -d / 2 + ((k + 0.5) * d) / n : 0), h = m.foot(x, y); m.box(x, y, w > d ? w / n : w, d > w ? d / n : d, h - 0.6, h + 0.95, HEDGE); } } for (const [a, b, r, t] of [[7, -13.4, 1.6, 2.7], [13.4, -13, 1.4, 2.4], [20.6, -12.6, 1.5, 2.6]]) bush(m, s * a, b, r, t); m.pool(s * 4, -20, 7, 0.5); }
    const y = -67, h = m.foot(0, y); for (const [w, u, v] of [[4.6, -1, 0.25], [3.8, 0.25, 0.5], [3, 0.5, 0.8], [2, 0.8, 1.2], [1.6, 1.2, 3.5], [1.9, 3.5, 3.8]]) m.box(0, y, w, w, h + u, h + v, PALE); win(m, [-0.8, y - 0.8], [0.8, y - 0.8], 0.8, 0.9, h + 1.7, 1.3, BRONZE, 0.03); bronze(m, 0, y, h + 3.8, 2.6); m.solid(rect(-1, y - 1, 1, y + 1), h + 4); }
  m.wash([-26, -7.2], [26, -7.2], 0, H, "warm", { power: 0.16 });
}
// 뜰 양옆의 두 층 석조관: L 길이, D 깊이. ends는 양끝에 조금 나온 칸
function hallOf(m, L, D, { ends = false, vent = 0, name }) {
  const S = "ysStone", W = "ysWin", a = L / 2, b = D / 2, H = 8.4, R = rect(-a, -b, a, b), rise = 3.9; m.ring(R, -5, H, S); m.solid(R, 11); gable(m, -a, -b, a, b, H, rise, "ysSlate", { eave: 0.3, wall: S }); if (!near(m)) return;
  for (const s of [1, -1]) { // 앞뒤의 창과 박공벽의 내민창
    const [u, v] = s < 0 ? [[-a, -b], [a, -b]] : [[a, b], [-a, b]]; for (const x of [-14.2, -9.5, -4.9, 4.9, 9.5, 14.2]) { const n = ends && Math.abs(x) > 14 ? 3 : 4, c = s < 0 ? x + a : a - x; win(m, u, v, c, n * 0.98, 1.7, 2.5, W, ends && s < 0 && n < 4 ? 1.05 : 0.07); win(m, u, v, c, n * 0.98, 5.2, 2.5, W, ends && s < 0 && n < 4 ? 1.05 : 0.07); if (!m.lod) win(m, u, v, c, n * 0.98, -0.3, 1.5, "ysLow"); }
    if (s < 0) ivy(m, u, v, [[0, 1.5, 7.4], [a - 12.6, a - 11.2, 8.2], [a - 7.8, a - 6.7, 7.2], [a + 2.2, a + 3.2, 8], [a + 6.7, a + 7.8, 6.6], [a + 11.2, a + 12.6, 8.2], [L - 1.7, L, 6.4], [a - 11, a - 7.6, 5.2, 4.2], [a + 8, a + 11, 5.2, 4.2]]);
    const p = [s * a, s * -b], q = [s * a, s * b]; for (const e of [1, -1]) m.rod([s * (a + 0.05), e * (b + 0.3), H - 0.1], [s * (a + 0.05), 0, H + rise + 0.2], 0.27, TRIM, { sides: 4 }); for (const h of [1.7, 5.2]) for (const c of [b - 3.6, b, b + 3.6]) win(m, p, q, c, c === b ? 2.94 : 0.98, h, 2.5, W, c === b ? 0.75 : 0.07); m.box(s * (a + 0.3), 0, 0.7, 3.6, 0.8, 8.3, TRIM, { under: TRIM }); m.box(s * (a + 0.35), 0, 0.6, 1.5, 8.3, 9.1, TRIM); lancet(m, p, q, b, 0.9, 9.6, 10.6, 0.4, DIM, { trim: 0.2, stone: TRIM }); ivy(m, p, q, [[0, 2.2, 7], [D - 1.8, D, 5.6]]);
  }
  if (ends) for (const s of [1, -1]) { m.box(s * 14.2, -b - 0.45, 3.5, 1.1, -5, 8, S); m.box(s * 14.2, -b - 0.5, 1.8, 0.9, 8, 9, TRIM); }
  m.box(0, -b - 0.35, 4.2, 0.9, -5, 9, S); m.box(0, -b - 0.35, 4.4, 1, 9, 9.3, TRIM); m.box(0, -b - 0.35, 1.6, 1, 9.3, 9.9, TRIM); win(m, [-2.1, -b - 0.8], [2.1, -b - 0.8], 2.1, 1.96, 5.2, 2.5, W); porch(m, -b - 0.8, 1.6, 2.4, 3.6); if (vent) m.lathe(vent, 0, [[0.55, H + rise - 0.6], [0.55, H + rise + 1.7], [0.72, H + rise + 1.8], [0.72, H + rise + 2.3], [0.3, H + rise + 2.8], [0, H + rise + 2.9]], TRIM, { n: 8 });
  m.sign(name, 4.9, -b - 0.1, 1.27, -90, 0.36, { ink: "#E8E0CF", glow: 0.6, most: 4 }); if (!m.lod) { for (const [x, r] of [[-6, 1.5], [6.4, 1.6], [-12, 1.3], [12.4, 1.3]]) bush(m, x, -b - 4.6, r, r * 1.7); m.pool(-9, -b - 4, 7, 0.5); m.pool(9, -b - 4, 7, 0.5); }
}
export function stimson(m) { put(m, -4927.4, 6631.2, 74.5, 35, 14); level(m, 0, -9.4); hallOf(m, 35.3, 13.6, { vent: 5, name: "스팀슨관" }); }
export function appenzeller(m) { put(m, -4855.9, 6612.4, 255.08, 35, 14); level(m, 0, -9.4); hallOf(m, 36, 13.5, { ends: true, name: "아펜젤러관" }); }

// ── 고려대 본관: 화강암으로 쌓은 1934년의 고딕. 가운데 성가퀴를 두른 탑, 양끝에 박공을 앞으로 낸 날개 ──
const kuArch = (m, p, q, c, n, low, tall = 2.5, w = 1.12) => { for (let i = 0; i < n; i++) lancet(m, p, q, c + (i - (n - 1) / 2) * (w + 0.36), w, low, low + tall - 0.75, 0.75, "gothGlass", { trim: 0.16, stone: PALE }); };
export function kumain(m) {
  put(m, 3383.1, 9234.9, 47.91, 70, 16); level(m, 0, -12); const S = "kuStone", W = "kuWin", K = "kuSlate", H = 11.6, M = rect(-24, -5.7, 24, 6.4); m.ring(M, -5, H, S); m.solid(M, 14); gable(m, -24, -5.7, 24, 6.4, H, 4.9, K, { eave: 0.4 });
  for (const s of [1, -1]) {
    const a0 = s > 0 ? 23.6 : -35.5, a1 = a0 + 11.9, r = rect(a0, -10.9, a1, 10); m.ring(r, -5, 12.2, S); m.solid(r, 15); ridge(m, a0, -10.9, a1, 10, 12.2, 5.5, K, { eave: 0.35, wall: S, cope: PALE }); if (!near(m)) continue;
    // 날개의 박공 앞면: 아래부터 네 짝 창, 무지개창 셋, 네 짝 창, 다락의 작은 창
    const p = [a0, -10.9], q = [a1, -10.9], c = 5.95; win(m, p, q, c, 4.6, 0.7, 2.6, W); kuArch(m, p, q, c, 3, 4.6, 3, 1.3); win(m, p, q, c, 4.6, 8.4, 2.6, W); win(m, p, q, c, 2.94, 13.1, 1.5, "ysLow"); for (const t of [-4.2, 4.2]) for (const h of [4.9, 8.4]) win(m, p, q, c + t, 1.15, h, 2.6, W);
    const e = s > 0 ? a1 : a0, u = [e, s > 0 ? -10.9 : 10], v = [e, s > 0 ? 10 : -10.9]; for (const x of [4, 10.4, 16.8]) for (const h of [0.7, 4.6, 8.4]) win(m, u, v, x, 2.3, h, 2.6, W); const g = [a1, 10], j = [a0, 10]; for (const h of [0.7, 4.6, 8.4]) win(m, g, j, c, 3.45, h, 2.6, W); m.box(s * 23.75, -9.6, 0.35, 0.35, 0, 12, IRON);
    // 가운데 몸채: 창 묶음 다섯, 지붕창 셋
    for (const [x, n] of [[7.8, 1], [10.6, 2], [14.8, 3], [19, 2], [21.9, 1]]) { const f = [-24, -5.7], k = [24, -5.7], y = s * x + 24; win(m, f, k, y, n * 1.15, 0.7, 2.6, W); kuArch(m, f, k, y, n, 4.5); win(m, f, k, y, n * 1.15, 8.3, 2.6, W); if (n < 2) continue; for (const h of [0.7, 4.6, 8.3]) win(m, [24, 6.4], [-24, 6.4], 24 - s * x, n * 1.15, h, 2.6, W); dormer(m, s * x, -4.5, 2.3, 12.4, 1.45, -1, K, K, "kuLow"); if (n > 2) dormer(m, s * x, 5.2, 2.3, 12.4, 1.45, 1, K, K, "kuLow"); }
  }
  // 탑
  const T = rect(-5.9, -8.4, 5.9, 4.6), top = 21.4; m.ring(T, -5, top, S); m.cap(T, top - 0.5, "roofGreen"); m.solid(T, top + 1); if (!near(m)) return; band(m, T, 18.4, 0.35, 0.2, PALE); m.ring([...inset(T, 0.5)].reverse(), top - 0.5, top, S); merlons(m, inset(T, -0.02), top, { w: 1.2, tall: 1, thick: 0.55, skin: "kuStone" }); m.ring(inset(T, -0.06), top - 0.25, top + 0.02, PALE);
  const steps = [[-4, 4.6, 1.5, 1.35], [4.6, 11.8, 1.35, 1], [11.8, 16.8, 1.2, 0.65], [16.8, 17.3, 0.9, 0.4]]; for (const s of [1, -1]) { pier(m, s * 5.2, -8.4, 3, steps, S); pier(m, s * 5.9, -7.7, s > 0 ? 0 : 2, steps, S); for (const h of [4.6, 11.8, 16.8]) m.box(s * 5.2, -8.8, 1.5, h > 12 ? 0.9 : 1.6, h - 0.15, h + 0.1, PALE); m.box(s * 0.42, -8.5, 0.45, 0.45, 4.6, 18.4, PALE); }
  const p = [-5.9, -8.4], q = [5.9, -8.4]; for (const x of [-2.6, 2.6]) { win(m, p, q, 5.9 + x, 2.3, 4.9, 2.6, W); kuArch(m, p, q, 5.9 + x, 2, 8.3, 2.6, 0.95); win(m, p, q, 5.9 + x, 2.3, 11.8, 2.6, W); kuArch(m, p, q, 5.9 + x, 2, 15.1, 2.6, 0.95); win(m, p, q, 5.9 + x * 1.36, 0.8, 1.2, 1.8, DIM); if (!m.lod) for (const h of [7.7, 11.1, 14.6]) win(m, p, q, 5.9 + x, 2.3, h, 0.35, "khRelief", 0.05); }
  for (const s of [1, -1]) { const u = [s * 5.9, s > 0 ? -8.4 : 4.6], v = [s * 5.9, s > 0 ? 4.6 : -8.4]; for (const x of [4.4, 9]) win(m, u, v, x, 0.7, 17, 1.5, DIM); } band(m, rect(-4.4, -8.4, 4.4, -8), 4.25, 0.3, 0.12, PALE);
  face(m, p, q, [[4.1, -0.1], [7.7, -0.1], ...ogive(4.1, 7.7, 1.9, 2.1, 4).reverse()], PALE, 0.08); face(m, p, q, [[4.65, 0], [7.15, 0], ...ogive(4.65, 7.15, 1.9, 1.6, 4).reverse()], DIM, 0.14); win(m, p, q, 5.9, 1.9, 0, 2.2, "door", 0.2); flag(m, -2.2, -7, top, 6, WHITE); flag(m, 2.2, -7, top, 6, CRIMSON);
  // 앞뜰: 돌길과 인촌 동상, 둥글게 다듬은 나무
  court(m, -3, -47, 3, -10, "paving", { step: 6 }); const y = -50, h = m.foot(0, y); m.box(0, y, 4.4, 4.4, h - 1.5, h + 0.4, PALE); m.box(0, y, 1.9, 1.9, h + 0.4, h + 3.3, PALE); m.box(0, y, 2.2, 2.2, h + 3.3, h + 3.6, PALE); bronze(m, 0, y, h + 3.6, 3, paint("#48594F", MADE.metal)); m.solid(rect(-1.2, y - 1.2, 1.2, y + 1.2), h + 5);
  if (!m.lod) { for (const s of [1, -1]) { for (const [a, b, r, t] of [[8.6, -11.4, 1.5, 2.8], [13.4, -10.6, 1.4, 3.4], [19, -11, 1.5, 2.6], [6.6, -24, 1.7, 1.9], [11, -25, 1.8, 1.9], [15.6, -24.4, 1.7, 1.8], [29.5, -14.8, 1.5, 3]]) bush(m, s * a, b, r, t); m.pool(s * 3.6, -11, 6, 0.8); m.pool(s * 18, -12, 9, 0.5); } }
  m.wash([-24, -5.8], [24, -5.8], 0, H, "warm", { power: 0.2 }); m.wash(p, q, 0, top, "warm", { power: 0.24 });
}

// ── 고려대 대학원(옛 중앙도서관): 모퉁이의 높은 탑과 시계를 얹은 여덟 모 탑, 지붕창이 줄지은 긴 날개 ──
export function kulibrary(m) {
  put(m, 3464.4, 9291.4, 49.74, 40, 20); level(m, -15, -21); const S = "kuStone", W = "kuWin", K = "kuSlate", H = 12.8;
  const L = rect(-11, -16.6, 27.4, -3.6), G = rect(-20, -8, -4, 31.5); m.ring(L, -5, H, S); m.solid(L, 15); gable(m, -11, -15.6, 27.4, -3.6, H - 0.4, 5, K, { eave: 0 }); m.ring(G, -5, H, S); m.cap(G, H - 0.8, "roofGreen"); m.solid(G, H);
  const E = [27.4, -17.6, 36.8, -2.6]; m.ring(rect(...E), -5, H + 0.4, S); m.solid(rect(...E), 16); ridge(m, ...E, H + 0.4, 5, K, { eave: 0.3, wall: S, cope: PALE });
  const T = rect(-21.5, -17.8, -10.6, -7), top = 24.6; m.ring(T, -5, top, S); m.cap(T, top - 0.9, "roofGreen"); m.solid(T, top); const C = [-10.7, -6.8]; m.lathe(...C, [[2.1, -5], [2.1, 26], [2.4, 26.1], [2.4, 26.6], [1.9, 26.6], [1.9, 30.2], [2.25, 30.3], [2.25, 30.8], [1.5, 31.8], [0.4, 32.6], [0, 32.7]], PALE, { n: 8, from: 22.5, to: 382.5 }); if (!near(m)) return;
  // 긴 날개: 두 짝 창이 아홉 칸 세 층, 성가퀴
  m.wall([27.4, -16.05], [-10.6, -16.05], H - 1, H, S); m.ring(inset(L, -0.06), H - 0.3, H + 0.02, PALE); merlons(m, L, H, { w: 1.1, tall: 0.8, thick: 0.5, skin: S, only: [0] }); merlons(m, G, H, { w: 1.4, tall: 0.8, thick: 0.5, skin: S, only: [2, 3] }); for (let i = 0; i < 9; i++) { const a = -8 + i * 4.15; for (const h of [0.9, 5, 8.9]) { win(m, L[0], L[1], a + 11, 2.3, h, 2.6, W); win(m, L[2], L[3], 27.4 - a, 2.3, h, 2.6, W); } if (i < 8) dormer(m, a + 1.6, -13.8, 1.5, 13.6, 1.3, -1, K, K, "kuLow", 1.8); }
  for (let i = 0; i < 6; i++) for (const h of [0.9, 5, 8.9]) { win(m, [-20, 31.5], [-20, -8], 4 + i * 5.2, 2.3, h, 2.6, W); if (i < 5) win(m, [-4, -3.6], [-4, 31.5], 5.5 + i * 5.8, 2.3, h, 2.6, W); }
  // 동쪽 끝: 앞과 옆으로 모나게 내민창
  for (const O of [[[29.2, -17.6], [30.4, -19.4], [33.8, -19.4], [35, -17.6]], [[36.8, -14.8], [39.2, -13.6], [39.2, -7.4], [36.8, -6.2]]]) { for (let i = 0; i < 3; i++) { m.wall(O[i], O[i + 1], -5, 11.4, S); const l = long(O[i], O[i + 1]); for (const h of [0.9, 4.6, 8]) win(m, O[i], O[i + 1], l / 2, l > 3 ? 2.3 : 1.15, h, 2.6, W); } m.cap(O, 11, "roof"); merlons(m, O, 11.4, { w: 0.9, tall: 0.6, thick: 0.4, skin: PALE, only: [0, 1, 2] }); }
  // 탑: 모퉁이의 네모 기둥, 세 짝의 긴 창, 맨 위의 뾰족창 다섯
  for (const [a, b] of [[-21.2, -17.5], [-10.9, -17.5], [-21.2, -7.3]]) { m.box(a, b, 2.4, 2.4, -5, 26.4, S); m.box(a, b, 2.7, 2.7, 26.4, 26.9, PALE, { under: PALE }); } merlons(m, T, top, { w: 1.1, tall: 0.9, skin: PALE }); band(m, T, 4.6, 0.6, 0.3, PALE); band(m, T, 22.4, 0.5, 0.25, PALE);
  for (const [p, q, door] of [[T[0], T[1], true], [T[3], T[0], false]]) {
    const c = long(p, q) / 2; for (let i = -2; i <= 2; i++) lancet(m, p, q, c + i * 1.5, 1.05, 17.6, 20, 0.9, "gothGlass", { trim: 0.2, stone: PALE }); for (const t of [-1, 0, 1]) { win(m, p, q, c + t * 1.6, 1.15, 5.9, 2.6, W); win(m, p, q, c + t * 1.6, 1.15, 13.4, 2.6, W); lancet(m, p, q, c + t * 1.6, 1.1, 9.4, 11.4, 0.85, "gothGlass", { trim: 0.2, stone: PALE }); } if (!m.lod) { const f = on(p, q, 0.25); for (const t of [-2.35, -0.78, 0.78, 2.35]) { const [a, b] = f(c + t, 0); m.box(a, b, 0.34, 0.34, 5.2, 22.4, PALE); } }
    if (door) { win(m, p, q, c, 3.8, -0.1, 4.4, PALE, 0.06); win(m, p, q, c, 2.6, 0, 3.5, DIM, 0.12); win(m, p, q, c, 2.4, 0, 2.6, "door", 0.16); m.pool(-16, -20, 7, 0.9); } else win(m, p, q, c, 2.3, 0.9, 2.6, W); }
  // 시계 네 개
  for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2 - Math.PI / 2, n = [Math.cos(t), Math.sin(t)], u = [-n[1], n[0]], r = 1.9 * Math.cos(Math.PI / 8), o = [C[0] + n[0] * r, C[1] + n[1] * r], p = [o[0] - u[0], o[1] - u[1]], q = [o[0] + u[0], o[1] + u[1]]; dial(m, p, q, 1, 28.4, 0.86, IRON, 0.05, 12); dial(m, p, q, 1, 28.4, 0.74, DIAL, 0.09, 12); if (!m.lod) { spokes(m, p, q, 1, 28.4, 0.55, 0.7, 12, 0.02, IRON, 0.12); for (const [g, l] of [[2.2, 0.6], [0.5, 0.42]]) face(m, p, q, [[1 - Math.sin(g) * 0.04, 28.4 + Math.cos(g) * 0.04], [1 - Math.cos(g) * l, 28.4 - Math.sin(g) * l + 0.03], [1 - Math.cos(g) * l, 28.4 - Math.sin(g) * l - 0.03], [1 + Math.sin(g) * 0.04, 28.4 - Math.cos(g) * 0.04]].reverse(), IRON, 0.14); } } m.rod([...C, 32.6], [...C, 34.8], 0.06, IRON, { sides: 4 });
  if (!m.lod) { m.pool(8, -20, 9, 0.5); m.pool(26, -21, 8, 0.5); for (const [a, r] of [[-5, 1.5], [3, 1.4], [12, 1.6], [21, 1.4]]) bush(m, a, -20, r, r * 1.8); } m.wash([-21.5, -17.9], [-10.6, -17.9], 0, top, "warm", { power: 0.2 });
}

// ── 서울대학교병원 본관: 흰 판에 네모 창을 촘촘히 낸 X자 병동, 앞의 둥근 유리 현관과 부채꼴 차양 ──
export function snuhospital(m) {
  put(m, 439.9, 8140.1, 0, 60, 60); level(m, 0, -62); const H = 54.6, W = "snWard", V = "snBar", Q = "snPanel";
  const P = [[-93.4, -38], [-57, -38], [-46, -40], [-24, -24], [-15, -26], [-15, -36], [15, -36], [15, -26], [24, -24], [46, -44], [54, -54.5], [69.3, -54.5], [71.8, -42], [86.7, -17], [86.7, 6], [80, 6], [80, 43.7], [74, 51], [37, 50], [20, 46], [-21, 46], [-38.7, 53], [-53, 51.6], [-53, 45.4], [-73, 45.4], [-73, 27.6], [-81, 27.6], [-81, -1], [-93.4, -1]]; m.ring(P, -8, 0, Q); mass(m, P, 0, 16.4, "snLow", { roof: "roofGreen" }); m.solid(P, 16.4);
  // 병동 넷: 비스듬히 뻗은 긴 판. 끝벽은 막히고 맨 위에 검은 띠를 두른다
  const wing = [[-34.1, -12.5], [-53.7, -41.8], [-39.6, -51.3], [-20, -22]]; for (const s of [1, -1]) for (const t of [1, -1]) {
    const r = wing.map(([a, b]) => [s * a, -7 + t * (b + 7)]), ring = s * t > 0 ? r : [...r].reverse(); m.ring(ring, -8, 0, Q); mass(m, ring, 0, H, W, { roof: "roofGreen", side: (i) => (long(ring[i], ring[(i + 1) % 4]) < 20 ? { skin: Q } : null) }); m.solid(ring, H);
    if (near(m)) { m.ring(inset(ring, -0.2), H - 1.5, H - 0.1, JET); const c = [(r[1][0] + r[2][0]) / 2, (r[1][1] + r[2][1]) / 2], d = [(r[0][0] + r[3][0]) / 2, (r[0][1] + r[3][1]) / 2]; const [x, y] = mix(c, d, 0.35), turn = (Math.atan2(d[1] - c[1], d[0] - c[0]) * 180) / Math.PI; m.box(x, y, 7, 6, H - 1, H + 3.4, Q, { turn, roof: "roof" }); if (!m.lod) { const [u, v] = mix(c, d, 0.62); m.box(u, v, 5, 4, H - 1, H + 2.2, "louver", { turn, roof: "roof" }); } }
  }
  const O = [[-34.1, -12.5], [-20, -22], [20, -22], [34.1, -12.5], [34.1, -1.5], [20, 8], [-20, 8], [-34.1, -1.5]]; m.ring(O, -8, 0, Q); mass(m, O, 0, H, V, { roof: null }); m.solid(O, H + 4); m.ring(O, H, H + 3.6, Q); m.cap(O, H + 3.6, "snRoof");
  const N = rect(-11.6, 8, 10, 47); m.ring(N, -8, 0, Q); mass(m, N, 0, 61, W, { roof: "roof", side: (i) => (i === 2 ? { skin: Q } : null) }); m.solid(N, 61); if (near(m)) { m.box(-0.8, 34, 20, 21, 61, 64.2, Q, { roof: "roof" }); helipad(m, -0.8, 34, 64.3, 6); }
  if (near(m)) { win(m, O[1], O[2], 20, 38, H - 3.6, 2.6, "snTeal", 0.3); m.box(0, -22.3, 40, 0.8, H + 0.2, H + 5, Q, { roof: Q, under: Q }); }
  m.sign("서울대학교병원", 0, -22.8, H + 1, -90, 3.6, { ink: "#27457E", glow: 3, most: 34 });
  // 둥근 유리 현관
  const n = m.lod ? 6 : 14, bow = (b, d, w) => Array.from({ length: n + 1 }, (_, i) => { const k = -1 + (2 * i) / n; return [k * w, b - d * (1 - k * k)]; }), front = bow(-36, 7, 19), hall = [...front, [19, -23], [-19, -23]]; m.ring(hall, -6, 0, Q); m.bend(front, 0, 6.6, "hallGlass"); m.bend(front, 6.6, 19.2, "snGlass"); m.bend(front, 19.2, 21, Q); for (const [p, q] of [[front[n], [19, -23]], [[-19, -23], front[0]]]) { m.wall(p, q, 0, 19.2, "snGlass"); m.wall(p, q, 19.2, 21, Q); } m.cap(hall, 20.4, "roof"); m.solid(hall, 21);
  m.sign("SEOUL NATIONAL UNIVERSITY HOSPITAL", 0, -43.1, 19.55, -90, 0.95, { ink: "#5B666B", glow: 1.8, most: 24 }); if (!near(m)) return;
  // 부채꼴 차양: 휜 강철 갈비와 반투명 유리, 짝지은 기둥
  const inner = bow(-45, 1, 34), outer = bow(-49.5, 9.5, 38), roof = [...outer, ...[...inner].reverse()]; m.cap(roof, 7.6, "snCanopy"); m.cap(roof, 7.35, WHITE, { down: true, dim: 0.2 }); m.bend(outer, 7.2, 7.75, STEEL);
  for (let i = 0; i <= n; i += m.lod ? 2 : 1) { m.rod([...inner[i], 6.6], [...mix(inner[i], outer[i], 0.55), 7.1], 0.16, STEEL, { sides: 4 }); m.rod([...mix(inner[i], outer[i], 0.55), 7.1], [...outer[i], 7.5], 0.13, STEEL, { sides: 4 }); } for (let i = 1; i < n; i += 2) { const [a, b] = mix(inner[i], outer[i], 0.5); m.column(a, b, 0.22, -1, 7.2, STEEL); }
  if (!m.lod) { for (const k of [-24, -12, 0, 12, 24]) m.pool(k, -52, 9, 0.9); for (let i = 0; i < n; i++) m.rod([...front[i], 22.2], [...front[i + 1], 22.2], 0.06, STEEL, { sides: 4 }); for (let i = 0; i <= n; i++) m.rod([...front[i], 21], [...front[i], 22.3], 0.05, STEEL, { sides: 4 }); } plant(m, 15.4, [[-70, 6, 16, 12, 3.2], [-64, 32, 12, 9, 2.8, "louver"], [66, 26, 14, 14, 5, Q], [68, -22, 14, 10, 3.4, "louver"], [-22, 30, 8, 10, 2.6, "louver"], [28, 36, 10, 8, 3, "louver"]]);
}

// ── 대한의원 본관(1908): 붉은 벽돌과 흰 돌, 검은 처마 위에 바로크풍 시계탑 ──
export function daehanhospital(m) {
  put(m, 437.9, 8009.4, 0, 46, 16); level(m, 0, -17); const S = "dhBrick", K = "dhRoof", H = 11, all = [[-23.2, 7.5], [-23.2, -8.3], [-14.6, -8.3], [-14.6, -6.6], [-6.7, -6.6], [-6.7, -7.5], [6.7, -7.5], [6.7, -6.6], [14.6, -6.6], [14.6, -8.3], [23.2, -8.3], [23.2, 7.5]];
  m.ring(all, -4, 1.4, "dhBase"); m.ring(all, 1.4, H, S); m.solid(all, 13); hip(m, -22.6, -6.2, 22.6, 7.2, H + 0.6, 3.8, K, { eave: 0.6 }); for (const s of [1, -1]) ridge(m, s > 0 ? 14.8 : -23, -8, s > 0 ? 23 : -14.8, 0, H + 0.6, 2.9, K, { eave: 0.3, wall: S });
  const T = rect(-3.4, -8.2, 3.4, -1.4), top = 18.6; m.ring(T, 1.4, top, S); m.ring(T, -4, 1.4, "dhBase"); m.solid(T, 24); const stage = rect(-2.5, -7.3, 2.5, -2.3), O = [0, -4.8]; m.ring(stage, top + 0.9, 24.2, PLASTER); m.lathe(...O, [[2.4, 25.6], [2, 26.2], [1.75, 27.1], [1, 27.9], [0.3, 28.2], [0.12, 28.6], [0.03, 31.2]], JET, { n: 8, from: 22.5, to: 382.5 });
  if (!near(m)) { m.ring(all, H, H + 0.62, JET); m.prism(inset(T, -0.8), top, top + 1, JET, JET, { under: JET }); m.box(...O, 4, 4, 24.2, 25.6, JET); return; }
  cornice(m, all, H - 0.4, 1, JET, 0.7); m.ring(inset(all, -0.08), H - 1.1, H - 0.8, PALE); for (const [h, t] of [[1.3, 0.3], [6, 0.35]]) band(m, all, h, t, 0.12, PALE);
  // 창: 1층은 무지개창, 2층은 돌 처마를 얹은 긴 창
  const low = (p, q, c) => { const r = arc(c, 4.7, 0.62, 180, 0, 6).map(([s, h]) => [s, h]), f = [[c - 0.62, 2.3], [c + 0.62, 2.3], ...[...r].reverse()]; face(m, p, q, f, "dhGlass", 0.09); if (!m.lod) { win(m, p, q, c, 1.6, 2, 0.3, PALE, 0.1); for (const t of [-0.95, 0.95]) win(m, p, q, c + t, 0.42, 4.5, 0.4, PALE, 0.06); win(m, p, q, c, 0.4, 5.3, 0.6, PALE, 0.12); } }, high = (p, q, c, crest) => { win(m, p, q, c, 1.3, 7, 2.6, "dhWin"); if (!m.lod) { win(m, p, q, c, 1.7, 6.8, 0.22, PALE, 0.14); win(m, p, q, c, 1.8, 9.55, 0.3, PALE, 0.16); if (crest) face(m, p, q, [[c - 1, 9.85], [c + 1, 9.85], [c, 10.5]], PALE, 0.14); } };
  for (const s of [1, -1]) { const F = [-23.2, 0], put2 = (list, b, crest) => { for (const a of list) { const p = [F[0], b], q = [23.2, b], c = s * a + 23.2; low(p, q, c); high(p, q, c, crest); } }; put2([8.3, 10.6, 12.9], -6.6); put2([17.6, 20], -8.3, true); put2([5.2], -7.5, true); const p = [s * 23.2, s > 0 ? -8.3 : 7.5], q = [s * 23.2, s > 0 ? 7.5 : -8.3]; for (const c of [2.6, 6.2, 9.8, 13.4]) { low(p, q, c); high(p, q, c); } for (const a of [2, 6.4, 10.8, 15.2, 19.6]) { low([23.2, 7.5], [-23.2, 7.5], 23.2 - s * a); high([23.2, 7.5], [-23.2, 7.5], 23.2 - s * a); }
    // 날개의 박공 양옆에 세운 돌 머리, 지붕의 작은 굴뚝
    for (const a of [15.4, 22.6]) { m.box(s * a, -8.45, 1.1, 0.9, 9.6, 13, S); m.box(s * a, -8.5, 1.3, 1.1, 13, 13.6, PALE, { under: PALE }); m.box(s * a, -8.5, 1, 0.8, 13.6, 14.2, PALE); } for (const e of [1, -1]) m.rod([s * 19 + e * 3.6, -8.15, H + 0.8], [s * 19, -8.15, H + 3.5], 0.24, JET, { sides: 4 }); pin(m, s * 19, -8.1, 0.5, H + 3.2, H + 4.2, H + 5.6, JET); m.box(s * 10.5, 0.6, 1, 1, 14.4, 16.6, JET); m.box(s * 5, -7.2, 3.2, 0.5, H + 0.6, H + 1.9, JET); }
  // 탑의 벽돌 몸: 돌 박공을 얹은 세 짝 창, 작은 창 셋, 까치발
  const p = [-3.4, -8.2], q = [3.4, -8.2]; for (const t of [-1.5, 0, 1.5]) { win(m, p, q, 3.4 + t, 1.3, 7, 2.6, "dhWin", 0.08); m.box(t, -8.25, 0.55, 0.2, 15.2, 16.5, DIM); } m.box(0, -8.35, 2.9, 0.4, 16.5, 16.8, PALE, { under: PALE }); m.box(0, -8.35, 2.9, 0.4, 14.9, 15.2, PALE, { under: PALE }); m.box(0, -8.4, 5.6, 0.7, 9.9, 10.4, PALE, { under: PALE }); face(m, [-2.8, -8.75], [2.8, -8.75], [[0, 10.4], [5.6, 10.4], [2.8, 11.6]], PALE, 0); m.plate([[-2.8, -8.75, 10.42], [0, -8.75, 11.62], [0, -8.2, 11.62], [-2.8, -8.2, 10.42]].reverse(), PALE); m.plate([[0, -8.75, 11.62], [2.8, -8.75, 10.42], [2.8, -8.2, 10.42], [0, -8.2, 11.62]].reverse(), PALE);
  T.forEach((u, i) => { const v = T[(i + 1) % 4], turn = i % 2 ? 90 : 0; if (!m.lod) for (let k = 1; k < 7; k++) { const [a, b] = shift(mix(u, v, k / 7), out(u, v, 0.15)); m.box(a, b, 0.3, 0.5, 17.4, top, PALE, { turn }); } m.box(u[0], u[1], 1.3, 1.3, 17, top, PALE, { under: PALE }); }); m.prism(inset(T, -0.5), top, top + 0.45, JET, JET, { under: JET }); m.prism(inset(T, -0.95), top + 0.45, top + 0.9, JET, JET, { under: JET });
  const Y = inset(T, -0.45); m.ring(Y, top + 0.9, top + 1.7, "dhRail"); m.ring([...inset(Y, 0.15)].reverse(), top + 0.9, top + 1.7, "dhRail"); for (const [a, b] of Y) { m.box(a, b, 0.75, 0.75, top + 0.9, top + 2, JET); m.lathe(a, b, [[0.3, top + 2], [0.34, top + 2.4], [0.12, top + 2.7], [0, top + 3.8]], JET, { n: 6 }); }
  // 흰 시계 방: 네 귀의 둥근 기둥, 활처럼 휜 검은 처마, 네 면의 시계
  for (const [a, b] of inset(stage, -0.35)) { m.column(a, b, 0.2, top + 0.9, 23.2, PLASTER, { n: 8 }); m.box(a, b, 0.75, 0.75, 23.2, 23.9, PLASTER); m.box(a, b, 1, 1, 23.9, 24.2, JET, { under: JET }); }
  stage.forEach((u, i) => { const v = stage[(i + 1) % 4], f = arc(2.5, 22.9, 1.75, 180, 0, 8), g = arc(2.5, 22.9, 2.15, 180, 0, 8); face(m, u, v, [[0.7, 21], [4.3, 21], ...[...f].reverse()], PLASTER, 0.24); for (let k = 0; k < 8; k++) { const w = on(u, v, 0.6), z = on(u, v, 0); m.plate([w(...f[k]), w(...f[k + 1]), w(...g[k + 1]), w(...g[k])], JET); m.plate([w(...g[k]), w(...g[k + 1]), z(...g[k + 1]), z(...g[k])], JET); } win(m, u, v, 2.5, 1.9, 20.1, 1.1, "dhWin", 0.3); win(m, u, v, 2.5, 2.4, 21.2, 0.25, JET, 0.36);
    dial(m, u, v, 2.5, 22.8, 1.1, JET, 0.3, 14); dial(m, u, v, 2.5, 22.8, 0.92, DIAL, 0.35, 14); if (!m.lod) { spokes(m, u, v, 2.5, 22.8, 0.68, 0.84, 12, 0.025, IRON, 0.38); for (const [x, y, w] of [[-0.12, 0.62, 0.035], [-0.32, 0.36, 0.05]]) { const l = Math.hypot(x, y), a = (-y / l) * w, b = (x / l) * w; face(m, u, v, [[2.5 - a, 22.8 - b], [2.5 + x - a, 22.8 + y - b], [2.5 + x + a, 22.8 + y + b], [2.5 + a, 22.8 + b]].reverse(), IRON, 0.4); } } });
  m.cap(stage, 24.2, JET); m.box(...O, 3.9, 3.9, 24.2, 24.7, JET, { under: JET }); m.box(...O, 3.3, 3.3, 24.7, 25.3, JET); m.box(...O, 4.3, 4.3, 25.3, 25.6, JET, { under: JET });
  // 돌 현관: 앞과 옆이 뚫린 무지개, 위의 검은 난간과 옛 이름
  const bow = (s0, s1, top2) => [[0, 0], [s0, 0], ...arc((s0 + s1) / 2, 3.1, (s1 - s0) / 2, 180, 0, m.lod ? 4 : 8), [s1, 0], [s0 + s1, 0], [s0 + s1, top2], [0, top2]], Z = [[-4.2, -13.4], [4.2, -13.4], [4.2, -8.2], [-4.2, -8.2]], X = 0.7; m.prism(rect(-4.8, -14, 4.8, -8.2), -3, X, "gidan", "gidan"); m.deck(rect(-4.8, -14, 4.8, -8.2), X + 0.02); m.base += X; slab(m, Z[0], Z[1], bow(1.9, 6.5, 6), 0.9, PALE); slab(m, Z[1], Z[2], bow(1.2, 4, 6), 0.7, PALE); slab(m, Z[3], Z[0], bow(1.2, 4, 6), 0.7, PALE); m.base -= X;
  for (const s of [1, -1]) { m.box(s * 3.9, -13.6, 1.1, 0.8, 0, 6.4, PALE); m.solid(rect(s > 0 ? 2.4 : -4.4, -13.9, s > 0 ? 4.4 : -2.4, -12.4), 7); win(m, [-4.2, -13.42], [4.2, -13.42], 4.2 + s * 2.6, 1.2, 4.9, 1.2, S, 0.03); } m.box(0, -13.65, 0.9, 0.5, 5.1, 6.6, PALE); m.prism(rect(-4.7, -13.9, 4.7, -8.2), 6.7, 7.1, PALE, "roof", { under: PALE }); const V = rect(-4.4, -13.6, 4.4, -8.2); for (const i of [0, 1, 3]) { m.wall(V[i], V[(i + 1) % 4], 7.1, 8.1, "dhRail"); m.wall(V[(i + 1) % 4], V[i], 7.1, 8.1, "dhRail"); } m.ring(inset(V, -0.08), 8.1, 8.3, JET); m.cap(inset(V, -0.08), 8.3, JET, { holes: [inset(V, 0.2)] });
  m.box(0, -13.65, 2.6, 0.35, 7.1, 8.5, JET); pin(m, 0, -13.65, 0.45, 8.5, 8.9, 9.8, JET); m.sign("大韓醫院", 0, -13.83, 7.45, -90, 0.6, { ink: "#C9C1AF", glow: 1, most: 2.4 }); win(m, [-3.4, -8.2], [3.4, -8.2], 3.4, 2.4, X, 3, "door", 0.1); stairs(m, -3, 3, -14, -15.8, X, { cheek: 0.6 });
  if (!m.lod) { for (const [a, b, r, t] of [[-8.6, -13, 1.5, 4], [8.8, -13, 1.6, 4.4], [-15, -13.6, 1.7, 4.6], [16.4, -13.2, 1.9, 5.4]]) bush(m, a, b, r, t); m.pool(0, -14, 8, 0.9); for (const s of [1, -1]) m.pool(s * 14, -12, 8, 0.5); } m.wash([-23, -8.4], [23, -8.4], 1, H, "warm", { power: 0.16 });
}

// 벽 p-q에 붙인 얇은 흰 턱
const ledge = (m, p, q, h, tall) => { const [a, b] = shift(mix(p, q, 0.5), out(p, q, 0.05)); m.box(a, b, long(p, q) + 0.4, 0.5, h, h + tall, WHITE, { turn: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, under: WHITE }); };

// ── 롯데백화점 건대스타시티점: 능동로 모퉁이의 상아색 상자와 둥근 유리 모서리, 옆으로 이어진 낮은 유리 몰 ──
export function starlotte(m) {
  put(m, 6836.3, 3628.2, -22.94, 60, 30); level(m, -20, 44); const S = "ltPanel", G = "ltGlass", H = 50, M = [[-59.3, -16.6], [-57.2, -32.7], [20.6, -32.7], [20.6, 11], [-44, 11], [-52, 8.6], [-57.6, 2]], N = [[20.6, -6.1], [46.4, -6.2], [46.3, -12.5], [60.4, -12.4], [59.5, 29.4], [52.9, 32.8], [-7.3, 32.5], [-17, 28], [-18.2, 11], [20.6, 11]], top = 25;
  m.ring(M, -10, 0, S); mass(m, M, 0, 6, "ltShop", { roof: null }); mass(m, M, 6, H, S, { roof: "roof", side: (i) => (i === 4 || i === 5 || i === 6 ? { skin: G } : null) }); m.solid(M, H); m.ring(N, -10, 0, S); mass(m, N, 0, 6, "ltShop", { roof: null }); mass(m, N, 6, top, S, { roof: "deckRoof", side: (i) => (i > 3 && i < 8 ? { skin: G } : null) }); m.solid(N, top);
  // 옥상의 모난 유리 지붕과 냉각탑
  const C = [[-46, -24], [-20, -24], [-14, -14], [-20, 2], [-46, 2]]; m.ring(C, H - 1, H + 6.5, G); m.cap(C, H + 6.5, "deckRoof"); if (!near(m)) return; plant(m, H - 1, [[2, -20, 6, 6, 4, WHITE], [2, -10, 6, 6, 4, WHITE], [11, -20, 6, 6, 4, WHITE], [11, -10, 6, 6, 4, WHITE], [6, 3, 16, 7, 3.4, "louver"]]); plant(m, top - 1, [[40, 10, 16, 10, 3.2, "louver"], [8, 22, 14, 7, 2.8]]);
  for (const h of [6, H - 1.2]) for (const [p, q] of [[M[0], M[1]], [M[1], M[2]], [M[2], M[3]], [M[3], M[4]], [M[4], M[5]], [M[5], M[6]], [M[6], M[0]]]) ledge(m, p, q, h, 1); for (const h of [6, top - 0.8]) for (let i = 0; i < 9; i++) ledge(m, N[i], N[i + 1], h, 0.8); for (const [a, w] of [[-38, 7], [2, 9]]) m.box(a, 11.12, w, 0.4, a > 0 ? 28 : 12, H - 14, "ltBand"); for (const a of [-46, -30, -14, 2]) m.box(a, -32.85, 9, 0.4, 12, H - 5, "ltBand");
  m.wall([14, 32.85], [-2, 32.85], 10, 20, "led"); m.wall([50, 32.95], [30, 32.95], 9, 22, "poster"); awning(m, [44, 32.7], [-6, 32.5], 4.4, 5.6, { skin: STEEL, posts: 0, light: 0.9 }); awning(m, [-46, 11], [-58, 2.4], 3.6, 5.6, { skin: STEEL, light: 0.9 });
  m.sign("LOTTE", -14, 11.2, H - 9, 90, 5, { ink: "#8E2A2E", glow: 3, most: 26 }); m.sign("DEPARTMENT STORE", -14, 11.2, H - 11.4, 90, 1.5, { ink: "#5C4A42", glow: 2.4, most: 24 }); m.sign("롯데백화점", -58.4, -24, H - 9, 188, 3, { ink: "#8E2A2E", glow: 3, most: 14 }); m.sign("LOTTE", -20, -32.7, H - 4.6, -90, 3, { ink: "#8E2A2E", glow: 3, most: 24 }); m.sign("STAR CITY", 22, 32.7, 21.6, 90, 1.8, { ink: "#E9EEF0", glow: 2.6, most: 22 }); m.sign("LOTTE CINEMA", 44, 32.7, 6.95, 90, 1, { ink: "#C9454A", glow: 2.6, most: 16 });
}

// ── 더클래식500: 옥빛 유리를 두른 50층과 40층의 두 탑. 꼭대기에 흰 네모 판과 헬기장을 얹었다 ──
export function classic500(m) {
  put(m, 6792.4, 3556.9, 67.34, 90, 40); level(m, 0, 40); const P = [[-45.5, -29.6], [47.5, -29.7], [46.7, 3], [42, 3], [41.9, 28.7], [-41.3, 28.8], [-43.5, 19.2], [-45.8, 11.9]], G = "csGlass", base = 21; m.ring(P, -14, 0, "csBase"); mass(m, P, 0, 5.4, "ltShop", { roof: null }); mass(m, P, 5.4, base, "csPod", { roof: "roofGreen" }); m.solid(P, base);
  for (const [a, top] of [[30.5, 183], [-28.6, 158]]) {
    // 탑은 모를 접은 여덟 모. 동쪽은 계단처럼 낮아진다
    const T = [[a - 13, -23], [a - 7, -29.4], [a + 7, -29.4], [a + 14.5, -22], [a + 14.5, 0], [a + 9, 5], [a - 9, 5], [a - 14.5, 0]], L = rect(a - 9, 5, a + 9, 17); mass(m, T, base - 1, top, G, { roof: "roof" }); m.solid(T, top); mass(m, L, base - 1, top - 34, G, { roof: "deckRoof" }); m.solid(L, top - 34);
    const [x, y] = [a, -9]; m.box(x, y, 17, 17, top, top + 9, "csCrown", { roof: null }); m.box(x, y, 22, 22, top + 9, top + 11, WHITE, { under: WHITE, roof: "roof" }); helipad(m, x, y, top + 11.1, 7.5); if (near(m)) for (const i of [0, 2, 4, 6]) { const p = T[i], q = T[(i + 1) % 8]; for (const t of [0, 1]) { const [u, v] = shift(mix(p, q, t), out(p, q, 0.15)); m.box(u, v, 0.7, 0.7, base, top + 2.4, WHITE); } }
    for (const [i, j] of [[-10, -10], [10, 10]]) m.spot([x + i, y + j, top + 11.6], "red", { size: 2, blink: 2.4 });
  }
  if (!near(m)) return; plant(m, base - 1, [[0, 10, 18, 9, 3.4], [2, -14, 12, 8, 3]]); m.sign("THE CLASSIC 500", 0, 28.9, 17.6, 90, 2, { ink: "#EDEDE6", glow: 2.8, most: 28 }); m.sign("더클래식500", 0, 28.9, 6, 90, 1.1, { ink: "#EDEDE6", glow: 2.4, most: 12 }); awning(m, [12, 28.8], [-12, 28.8], 6, 5, { posts: 4, light: 1 });
}

// ── 이화여대 대강당: 가파른 돌계단 위의 화강암 박공, 가운데를 가득 채운 뾰족창, 옥색 지붕 ──
export function ewhahall(m) {
  put(m, -4331.7, 6107, 27.77, 40, 50); level(m, 0.8, -33, 0.4); const S = "ewStone", K = "ewRoof", W = "kuWin", M = rect(-21.5, -28.3, 23.7, 27), H = 13; m.ring(M, -12, H, S); m.solid(M, 18); ridge(m, -21.5, -28.3, 23.7, 27, H, 8.6, K, { eave: 0.7, wall: S, hipped: 13 });
  const x0 = -6.6, x1 = 8.2, c = (x1 - x0) / 2, o = 0.8, F = -31, T = rect(x0, F, x1, -14); m.ring(T, -12, 22, S); m.solid(T, 26); ridge(m, x0, F, x1, -14, 22, 5, K, { eave: 0, wall: S, cope: PALE }); if (!near(m)) return;
  // 정면: 가운데 움푹한 창 하나가 문 위부터 박공까지 이어진다
  const p = [x0, F], q = [x1, F]; lancet(m, p, q, c, 9, 4.4, 17.2, 4, PALE, { trim: 0.5, stone: S }); face(m, p, q, [[c - 4.3, 12.8], [c + 4.3, 12.8], ...ogive(c - 4.3, c + 4.3, 17.2, 3.5, m.lod ? 2 : 5).reverse()], "gothGlass", 0.16); for (const t of [-3, 0, 3]) for (const h of [4.9, 7.4, 10]) win(m, p, q, c + t, 2.3, h, 2.3, "ewWin", 0.16);
  if (!m.lod) { for (let i = -3; i < 3; i++) { const t = (i + 0.5) * 1.23; m.box(o + t, F - 0.2, 0.16, 0.2, 12.8, 17.1 + 3.3 * (1 - Math.abs(t) / 4.4) ** 0.6, PALE); } for (const t of [-1.5, 1.5]) m.box(o + t, F - 0.2, 0.5, 0.35, 4.4, 12.8, PALE); for (let i = 0; i < 7; i++) lancet(m, p, q, c + (i - 3) * 1.23, 0.98, 13.1, 15.6, 0.8, "gothGlass", { trim: 0.12, stone: PALE, d: 0.2 }); } win(m, p, q, c, 8.6, 12.5, 0.4, PALE, 0.22);
  for (const s of [1, -1]) { const u = s > 0 ? x1 - 1 : x0 + 1; pier(m, u, F, 3, [[-12, 6.6, 2, 1.7], [6.6, 19.6, 1.9, 1.2], [19.6, 20.2, 2.1, 1.35]], S); pier(m, s > 0 ? x1 : x0, F + 1.2, s > 0 ? 0 : 2, [[-12, 6.6, 2, 1.4], [6.6, 19.6, 1.9, 0.9]], S); m.box(s > 0 ? x1 : x0, F + 0.6, 1.4, 1.6, 22, 22.7, PALE); }
  m.box(o, F - 0.15, 0.24, 0.24, 23, 25, PALE); m.box(o, F - 0.15, 1.2, 0.24, 24, 24.24, PALE); m.box(o, F - 0.9, 11.4, 1.8, -3, 3.7, S, { roof: PALE }); merlons(m, rect(o - 5.7, F - 1.8, o + 5.7, F), 3.7, { w: 0.9, tall: 0.6, thick: 0.4, skin: S, only: [0] }); const f = [o - 5.7, F - 1.8], g = [o + 5.7, F - 1.8]; for (const t of [-3.4, 0, 3.4]) { const k = t ? 0.95 : 1.25; lancet(m, f, g, 5.7 + t, k * 2, 0, 1.6, 1, DIM, { trim: 0.35, stone: PALE }); win(m, f, g, 5.7 + t, k * 1.7, 0, 1.9, "door", 0.16); } for (const t of [-1.9, 1.9]) pin(m, o + t, F - 1.9, 0.6, -0.4, 4, 5.4, PALE);
  // 앞의 남은 벽과 옆벽: 층마다 세 짝 창, 서쪽 처마 위의 작은 지붕창
  for (const [a, k] of [[-17.8, 3], [-11.4, 3], [13, 3], [19.2, 3]]) for (const h of [0.8, 4.6, 8.6]) win(m, M[0], M[1], a + 21.5, k * 1.15, h, 2.6, W); ivy(m, M[0], M[1], [[30.6, 32.6, 12.6], [36.6, 38.8, 12.2], [42.8, 45.2, 11.6], [32.8, 36.4, 7.9, 7.1]]); for (let i = 0; i < 7; i++) { const b = -23 + i * 7.6; for (const s of [1, -1]) { const x = s > 0 ? 23.7 : -21.5, u = [x, s > 0 ? -28.3 : 27], v = [x, s > 0 ? 27 : -28.3], l = s > 0 ? b + 28.3 : 27 - b; lancet(m, u, v, l, 2.4, 3.4, 8.6, 1.8, "gothGlass", { trim: 0.3, stone: PALE }); if (i < 6) pier(m, x, b + 3.8, s > 0 ? 0 : 2, [[-12, 6, 1.3, 1.5], [6, 11.6, 1.2, 0.9]], S); } if (i < 6 && !m.lod) m.box(-20.4, b + 3.8, 2, 2, 12.6, 14.8, K); }
  // 마흔다섯 단의 돌계단
  const drop = -m.foot(o, -58) - 0.35, E = rect(o - 8.4, -35.4, o + 8.4, -30); m.prism(E, -12, 0, "gidan", "paving"); m.solid(E, 0); m.deck(E, 0.02); m.base -= drop; stairs(m, o - 7.6, o + 7.6, -35.4, -58, drop, { cheek: 0.8, step: drop / 45 }); m.base += drop; if (!m.lod) { for (const t of [-6, 0, 6]) m.pool(o + t, -33.4, 7, 0.9); m.pool(o, -60, 10, 0.7); } m.wash([x0, F - 0.3], [x1, F - 0.3], 4, 22, "warm", { power: 0.2 });
}

// ── 이화여대 본관(파이퍼홀, 1935): 뾰족지붕에 지붕창이 줄지은 석조 삼층, 가운데 박공을 세운 현관 ──
export function pfeiffer(m) {
  put(m, -4097.8, 6239.9, -12.88, 50, 16); level(m, 0, -12); const S = "ewStone", K = "ewRoof", W = "kuWin", H = 9.4, M = rect(-17, -8.5, 17, 7.1); m.ring(M, -8, H, S); m.solid(M, 12); gable(m, -17, -8.5, 17, 7.1, H, 5.2, K, { eave: 0.5 });
  for (const s of [1, -1]) { const a0 = s > 0 ? 16.8 : -27.9, r = [a0, -14.9, a0 + 11.1, 15.4]; m.ring(rect(...r), -8, H, S); m.solid(rect(...r), 12); ridge(m, ...r, H, 5.6, K, { eave: 0.4, wall: S, cope: PALE }); if (!near(m)) continue; const p = [r[0], r[1]], q = [r[2], r[1]], g = [r[2], r[3]], j = [r[0], r[3]], u = s > 0 ? q : j, v = s > 0 ? g : p; for (const h of [0.9, 5.2]) { win(m, p, q, 5.55, 4.6, h, 2.6, W); win(m, g, j, 5.55, 4.6, h, 2.6, W); for (let i = 0; i < 5; i++) win(m, u, v, 3.6 + i * 5.8, 2.3, h, 2.6, W); const w = s > 0 ? j : q, z = s > 0 ? p : g; win(m, w, z, s > 0 ? 27 : 3.2, 2.3, h, 2.6, W); } for (const t of [-1.2, 0, 1.2]) lancet(m, p, q, 5.55 + t, 0.8, 10.2, 11.4, 0.7, "gothGlass", { trim: 0.16, stone: PALE }); }
  if (!near(m)) return; for (const s of [1, -1]) for (const x of [5, 8.4, 11.8, 15]) { for (const h of [0.9, 5.2]) { win(m, M[0], M[1], 17 + s * x, 2.3, h, 2.6, W); win(m, M[2], M[3], 17 - s * x, 2.3, h, 2.6, W); } dormer(m, s * x, -7.4, 1.7, 9.7, 1.5, -1, S, K, "kuLow", 2.6); if (!m.lod) m.box(s * x, -7.45, 0.12, 0.12, 11.7, 12.5, PALE); }
  // 현관: 앞으로 나온 박공 칸, 뾰족 무지개문, 위의 뾰족창 셋
  const E = [-3, -10.1, 3, -6]; m.ring(rect(...E), -5, 11.6, S); m.solid(rect(...E), 13); ridge(m, ...E, 11.6, 3.4, K, { eave: 0, wall: S, cope: PALE }); const p = [-3, -10.1], q = [3, -10.1]; for (const t of [-1.25, 0, 1.25]) lancet(m, p, q, 3 + t, 0.92, 9.4, 11, 0.7, "gothGlass", { trim: 0.18, stone: PALE }); win(m, p, q, 3, 3.45, 5.2, 2.6, W); face(m, p, q, [[1.1, -0.2], [4.9, -0.2], ...ogive(1.1, 4.9, 2.4, 2.2, 4).reverse()], PALE, 0.08); face(m, p, q, [[1.7, 0], [4.3, 0], ...ogive(1.7, 4.3, 2.4, 1.6, 4).reverse()], DIM, 0.14); win(m, p, q, 3, 2, 0.4, 2.4, "door", 0.2); for (const s of [1, -1]) pier(m, s * 2.6, -10.1, 3, [[-4, 4.8, 1, 0.8], [4.8, 9, 0.9, 0.45]], S);
  m.prism(rect(-2.6, -12, 2.6, -10.1), -3, 0.4, "gidan", "gidan"); court(m, -2, -22, 2, -12.4, "paving", { step: 5 }); m.box(0, -10, 0.16, 0.16, 15, 16.2, PALE); m.box(0, -10, 0.8, 0.16, 15.6, 15.76, PALE); if (!m.lod) { for (const [a, b, r, t] of [[-6, -13, 1.6, 3.6], [6.4, -13, 1.7, 3.8], [-12, -12.6, 1.4, 2.6], [12.4, -12.8, 1.4, 2.8]]) bush(m, a, b, r, t); m.pool(0, -13, 7, 0.9); for (const s of [1, -1]) m.pool(s * 12, -13, 8, 0.4); } m.wash([-17, -8.6], [17, -8.6], 0, H, "warm", { power: 0.14 });
}
