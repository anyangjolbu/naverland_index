// 광화문광장과 그 둘레: 세종대왕과 충무공 동상, 세종문화회관, 교보생명, 정부서울청사, 서울파이낸스센터, 종로타워
import { circle, rect } from "./tour-mason.js?v=20261226songpa";
import { DARK, helipad, inset, mass, plant, STEEL, WHITE } from "./tour-site-kit.js?v=20261226songpa";
import { GRANITE, put } from "./tour-site-hanok.js?v=20261226songpa";
import { STONE } from "./tour-site-stone.js?v=20261226songpa";
import { MADE, paint } from "./tour-world.js?v=20261226cards3";

const GOLD = paint("#A98B55", 0.3), BRONZE = paint("#4C5247", 0.16), PIPE = paint("#D5DADB", MADE.metal);
const ball = (m, a, b, h, r, skin, tall = r, n = 14) => m.lathe(a, b, Array.from({ length: 7 }, (_, i) => { const t = -Math.PI / 2 + (Math.PI * i) / 6; return [Math.max(i % 6 ? 0.01 : 0, Math.cos(t) * r), h + Math.sin(t) * tall]; }), skin, { n: m.lod ? 6 : n, smooth: true });
// 두 고리 사이의 비스듬한 면
const skirt = (m, r0, h0, r1, h1, skin, more = {}) => r0.forEach((p, i) => { const k = (i + 1) % r0.length; m.plate([[...p, h0], [...r0[k], h0], [...r1[k], h1], [...r1[i], h1]], skin, more); });

// ── 세종대왕 동상과 뒤의 돋을새김 기둥 ──
export function sejong(m) {
  put(m, -1512, 7377, 0, 14, 13); const G = GOLD, N = { n: m.lod ? 7 : 18, smooth: true }; for (const [w, d, lo, hi] of [[6.6, 6, -1, 0.5], [6, 5.4, 0.5, 1], [4.9, 4.4, 1, 4.2]]) { const r = rect(-w, -d, w, d); m.prism(r, lo, hi, lo < 1 ? "paving" : "gateStone", "paving"); if (lo < 1) m.deck(r, hi); } m.solid(rect(-4.9, -4.4, 4.9, 4.4), 10); m.sign("세종대왕", 0, -4.4, 2.6, 270, 0.85, { ink: "#4B3B20", glow: 0.6 });
  // 용상
  m.box(0, 1.1, 4.4, 3.4, 4.2, 4.6, G); m.box(0, 1, 3.7, 2.8, 4.6, 6, G); m.box(0, 2.3, 3.8, 0.5, 4.6, 9.3, G); m.plate([[-1.9, 2.04, 9.3], [1.9, 2.04, 9.3], [1.3, 2.04, 10], [0, 2.04, 10.4], [-1.3, 2.04, 10]], G, { both: true }); for (const s of [1, -1]) { m.box(s * 1.85, 0.8, 0.45, 2.6, 6, 7, G); m.lathe(s * 1.85, -0.6, [[0.26, 4.6], [0.26, 7.1], [0.36, 7.3], [0, 7.6]], G, N); m.lathe(s * 1.9, 2.3, [[0.2, 9.3], [0.3, 9.8], [0, 10.2]], G, N); }
  // 앉은 몸: 무릎을 덮은 곤룡포, 가슴, 어깨, 소매, 얼굴과 익선관
  m.lathe(0, 0.2, [[1.75, 5.8], [1.6, 6.3], [1.25, 7], [1.15, 7.7], [1.3, 8.3], [1.05, 8.75], [0.42, 9], [0.36, 9.15]], G, { ...N, squash: 0.72 }); m.lathe(0, -1.2, [[1.75, 4.25], [1.5, 5], [1.35, 6], [0.9, 6.4], [0, 6.5]], G, { ...N, squash: 0.72 }); for (const s of [1, -1]) { m.rod([s * 0.75, 0.2, 6.1], [s * 0.95, -1.85, 6.15], 0.66, G, { thin: 0.58 }); ball(m, s * 0.95, -1.85, 6.15, 0.58, G); m.rod([s * 0.95, -1.95, 6.1], [s * 0.85, -2.2, 4.5], 0.52, G, { thin: 0.66 }); } m.plate([[-0.8, -2.62, 4.5], [0.8, -2.62, 4.5], [0.6, -2.3, 6.2], [-0.6, -2.3, 6.2]], G); for (const s of [1, -1]) { m.box(s * 0.62, -2.6, 0.6, 1, 4.2, 4.6, G); ball(m, s * 1.28, 0.15, 8.3, 0.5, G); }
  m.rod([1.3, 0.1, 8.25], [1.75, -0.5, 7.1], 0.42, G, { thin: 0.5 }); m.rod([1.75, -0.5, 7.1], [1.15, -1.9, 7.3], 0.5, G, { thin: 0.42 }); ball(m, 1.05, -2.1, 7.4, 0.24, G); m.rod([-1.3, 0.1, 8.25], [-1.85, -0.5, 7.2], 0.42, G, { thin: 0.5 }); m.rod([-1.85, -0.5, 7.2], [-1.6, -1.9, 7.9], 0.5, G, { thin: 0.4 }); ball(m, -1.55, -2.15, 8.1, 0.25, G);
  m.plate([[0.5, -2.2, 7.5], [1.1, -2.35, 7.35], [1.1, -1.75, 8.05], [0.5, -1.6, 8.2]], G, { both: true }); m.plate([[1.1, -2.35, 7.35], [1.75, -2.2, 7.5], [1.75, -1.6, 8.2], [1.1, -1.75, 8.05]], G, { both: true });
  ball(m, 0, 0, 9.6, 0.5, G, 0.62); m.lathe(0, -0.38, [[0.02, 8.7], [0.22, 9.05], [0.3, 9.25]], G, { ...N, squash: 0.6 }); m.lathe(0, 0.02, [[0.56, 9.85], [0.56, 10.2], [0.5, 10.4], [0, 10.5]], G, N); m.lathe(0, 0.26, [[0.42, 10.2], [0.4, 10.75], [0, 10.95]], G, N); for (const s of [1, -1]) m.plate([[s * 0.2, 0.5, 10.4], [s * 0.5, 0.5, 10.5], [s * 0.42, 0.5, 11.2], [s * 0.2, 0.5, 11.1]], G, { both: true });
  if (m.lod < 2) { // 앞의 발명품: 혼천의, 측우기, 앙부일구
    for (const [a, skin] of [[-3.2, G], [0, GRANITE], [3.2, G]]) m.box(a, -8.2, 1.4, 1.4, -0.4, 1, GRANITE, { roof: skin }); ball(m, -3.2, -8.2, 1.75, 0.68, G); m.lathe(0, -8.2, [[0.3, 1], [0.3, 2.3], [0, 2.3]], G, N); m.lathe(3.2, -8.2, [[0.3, 1], [0.66, 1.5], [0.66, 1.62], [0, 1.4]], G, N);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const a = s * 8, b = 12 + k * 7.5; m.box(a, b, 2, 2, -0.4, 0.3, GRANITE); m.lathe(a, b, [[0.78, 0.3], [0.78, 3.4]], STONE, N); m.lathe(a, b, [[0.82, 3.4], [0.82, 5.3]], GOLD, N); m.lathe(a, b, [[0.78, 5.3], [0.78, 6.4], [0, 6.4]], STONE, N); m.solid(circle(a, b, 0.8, 8), 6.4); m.pool(a, b - 1.6, 4, 0.5); }
    m.box(0, 5.2, 5, 1.8, -0.4, 3.4, "gateStone", { roof: "paving" }); m.box(0, 6.14, 2.8, 0.1, 0, 2.6, DARK);
  } if (!m.lod) for (const [a, b] of [[-7, -8], [7, -8], [0, -10]]) m.pool(a, b, 9, 0.9);
}

// ── 충무공 이순신 동상 ──
export function yisunsin(m) {
  put(m, -1513, 7185, 0, 12, 12); const B = BRONZE, N = { n: m.lod ? 7 : 16, smooth: true }, step = (w, d, lo, hi) => { const r = rect(-w, -d, w, d); m.prism(r, lo, hi, "gateStone", "paving"); m.deck(r, hi); }; step(5.6, 5.6, -1, 0.35); step(4.8, 4.8, 0.35, 0.7); step(3.4, 3, 0.7, 2.1);
  const r0 = rect(-2.3, -1.9, 2.3, 1.9), r1 = rect(-1.75, -1.5, 1.75, 1.5); skirt(m, r0, 2.1, r1, 9.6, "gateStone"); m.prism(rect(-2.05, -1.75, 2.05, 1.75), 9.6, 10.1, STONE, STONE, { under: STONE }); m.prism(rect(-1.8, -1.55, 1.8, 1.55), 10.1, 10.5, STONE); m.solid(r0, 17); [..."충무공이순신장군상"].forEach((c, i) => m.sign(c, 0, -1.55 - i * 0.039, 8.7 - i * 0.74, 270, 0.62, { ink: "#26292A", glow: 0.3, out: 0.06 }));
  // 선 몸: 신, 갑옷 치마, 가슴, 어깨, 투구, 칼
  const z = 10.5; for (const s of [1, -1]) { m.box(s * 0.45, -0.15, 0.5, 1.05, z, z + 0.3, B); m.lathe(s * 0.42, 0, [[0.34, z + 0.2], [0.42, z + 1.6]], B, N); } m.lathe(0, 0, [[1.18, z + 0.9], [1.12, z + 1.1], [0.92, z + 2.4], [0.74, z + 3.3], [0.8, z + 3.5], [0.98, z + 4.3], [0.86, z + 4.75], [0.4, z + 5], [0.27, z + 5.12]], B, { ...N, squash: 0.74 }); m.lathe(0, 0, [[0.82, z + 3.2], [0.86, z + 3.34], [0.8, z + 3.48]], B, { ...N, squash: 0.8 });
  for (const s of [1, -1]) m.lathe(s * 0.98, 0, [[0.5, z + 4.1], [0.46, z + 4.5], [0.24, z + 4.84], [0, z + 4.9]], B, N); m.plate([[1.05, 0.62, z + 0.7], [-1.05, 0.62, z + 0.7], [-0.8, 0.5, z + 4.6], [0.8, 0.5, z + 4.6]], B, { both: true });
  m.rod([-1.02, 0, z + 4.4], [-1.32, -0.1, z + 3.4], 0.25, B, { thin: 0.22 }); m.rod([-1.32, -0.1, z + 3.4], [-1.2, -0.75, z + 3.1], 0.22, B, { thin: 0.17 }); ball(m, -1.2, -0.85, z + 3.1, 0.18, B); m.rod([1.02, 0, z + 4.4], [1.36, 0, z + 3.3], 0.25, B, { thin: 0.22 }); m.rod([1.36, 0, z + 3.3], [1.02, -0.45, z + 2.8], 0.22, B, { thin: 0.17 }); ball(m, 0.98, -0.5, z + 2.75, 0.18, B); m.rod([-1.22, -0.95, z + 4.05], [-1.16, -0.7, z + 0.05], 0.085, B, { thin: 0.06, sides: 5 }); m.box(-1.2, -0.87, 0.36, 0.3, z + 3.32, z + 3.42, B);
  ball(m, 0, -0.02, z + 5.45, 0.34, B, 0.42); m.lathe(0, 0, [[0.5, z + 5.55], [0.42, z + 5.68], [0.37, z + 5.9], [0.16, z + 6.15], [0.05, z + 6.25], [0.03, z + 6.65]], B, N); m.lathe(0, 0.12, [[0.46, z + 4.98], [0.4, z + 5.6]], B, { ...N, from: 0, to: 180 });
  if (m.lod < 2) { // 거북선과 북
    const T = -4.05; m.plate([[-1.4, T - 0.5, 2.6], [1.5, T - 0.5, 2.6], [1.9, T - 0.5, 3.2], [-1.7, T - 0.5, 3.2]], B); m.box(0.05, T, 3, 1, 0.7, 2.6, GRANITE, { roof: GRANITE }); m.vault([-1.6, T], [1.7, T], 1.2, 3.1, 0.75, B, { n: 8, ends: B }); m.box(0.05, T, 3.4, 1.1, 2.6, 3.15, B); ball(m, 2.05, T, 3.65, 0.28, B); m.rod([1.5, T, 3.2], [2, T, 3.6], 0.17, B); m.rod([-0.6, T, 3.7], [-0.6, T, 5], 0.04, B, { sides: 4 }); for (const s of [1, -1]) { m.vault([s * 4.4, -3.3], [s * 4.4, -2.1], 1.4, 1.5, 0.7, B, { n: 8, ends: B }); m.box(s * 4.4, -2.7, 1.4, 1.2, 0.7, 1.55, B); }
  } if (!m.lod) for (const [a, b] of [[-6, -6], [6, -6], [0, 7]]) m.pool(a, b, 8, 0.8);
}

// ── 세종문화회관: 큰 처마를 인 돌집과 여섯 기둥 ──
export function sejongcenter(m) {
  put(m, -1615.2, 7361.1, 1.1, 122, 80); const ring = rect(-34, -38, 49, 32), S = "sejongStone", C = "sejongBeam"; mass(m, ring, -3, 14.4, S, { roof: null, inside: "sejongLattice", floor: "paving", side: (i) => (i === 3 ? { skin: "sejongWall" } : null), holes: { 0: [[52, 70, 0, 13.6, 4, "sejongLattice"]], 1: [[12, 58, 0, 13.6, 6.5, "sejongLattice"]], 2: [[13, 31, 0, 13.6, 4, "sejongLattice"]] } }); m.solid(ring, 23);
  m.prism(inset(ring, -1.7), 14.4, 16.6, C, C, { under: C }); m.ring(inset(ring, 1.2), 16.6, 18, "sejongLattice"); const a = inset(ring, -1.4), b = inset(ring, -5.4), c = inset(ring, -6.4); skirt(m, a, 17.4, b, 19, "sejongSoffit"); skirt(m, b, 19, c, 23.2, C); m.cap(c, 22.4, "roof"); if (m.lod < 2) c.forEach((p, i) => m.wall(c[(i + 1) % 4], p, 22.4, 23.2, C, { blank: true })); if (m.lod < 2) c.forEach((p, i) => m.cap([a[i], b[i], c[i], ring[i]], 22.3, "roof", { down: true, dim: 0.4 }));
  const post = (x, y) => { m.lathe(x, y, [[0.95, 0], [0.95, 0.5], [0.78, 0.6], [0.72, 11.8], [0.95, 12.2], [1.6, 13.6], [1.6, 14.4]], S, { n: 8 }); if (!m.lod) { const [u, v] = m.at([x, y]); m.posts.push([u, v, 0.9, m.base + 14]); } }; for (let k = 0; k < 6; k++) post(47.6, -21.5 + k * 7.4); for (const s of [-36.6, 30.6]) for (const x of [21, 27, 33]) post(x, s);
  mass(m, rect(-28, -24, 24, 20), 22, 31, "sejongConc"); mass(m, rect(-68, 0, -34, 34), -3, 18, "sejongWall"); m.solid(rect(-68, 0, -34, 34), 18); mass(m, rect(-60, -14, -34, 0), -3, 12, "sejongWall"); plant(m, 30, [[-10, -2, 14, 10, 3]]);
  if (m.lod < 2) { m.wall([42.6, -18], [42.6, 16], 0, 4.4, "door", { v: 0 }); m.sign("세종문화회관", 55.4, -3, 20, 0, 2, { ink: "#E8E4DA", glow: 1.8, out: 0.3 }); }
  if (!m.lod) { for (let k = 0; k < 14; k++) { const b0 = -40 + k * 5.6; m.lathe(63, b0, [[1.1, m.foot(63, b0) - 0.2], [0.7, m.foot(63, b0) + 0.5], [0.3, m.foot(63, b0) + 1.6], [0.17, m.foot(63, b0) + 6.8], [0, m.foot(63, b0) + 6.8]], STEEL, { n: 8, smooth: true }); } for (let k = 0; k < 6; k++) m.pool(53, -20 + k * 7, 8, 0.7); }
}

// ── 교보생명빌딩: 붉은 갈색 타일의 세로줄 ──
export function kyobo(m) {
  put(m, -1427.1, 7174.2, 1.6, 35, 92); const T = [[16.8, -45.6], [17.3, -45], [17.3, 45], [16.8, 45.6], [-16.8, 45.6], [-17.3, 45], [-17.3, -45], [-16.8, -45.6]]; mass(m, T, 9, 93, "kyobo", { side: (i) => (i === 3 || i === 7 ? { skin: "kyoboEnd" } : null), roof: null }); mass(m, T, 93, 97.2, "kyoboHead"); m.ring(inset(T, 2.6), -3, 9, "kyoboHall"); m.cap(T, 9, WHITE, { down: true, dim: 0.35 }); m.solid(T, 98); for (let k = 0; k < 9; k++) for (const s of [1, -1]) m.box(s * 16.4, -42 + k * 10.5, 1.6, 1.8, -2, 9, "kyoboHead"); plant(m, 96.4, [[0, 16, 18, 22, 4], [0, -10, 14, 12, 3]]); helipad(m, 0, -32, 96.6, 8);
  m.sign("KYOBO", -17.3, 0, 93.7, 180, 2.8, { ink: "#F2EFE6", glow: 2 }); m.box(-17.7, -27, 0.6, 21, 11, 19, WHITE); if (m.lod < 2) { m.box(-18.05, -27, 0.1, 20.4, 11.3, 18.7, paint("#E9EFE6", 0.4)); m.sign("오늘도 걷는 당신에게", -18.1, -27, 15.6, 180, 1.7, { ink: "#2F5D43", glow: 0.6, out: 0.04, most: 18 }); m.sign("봄은 멀지 않다", -18.1, -27, 12.6, 180, 1.7, { ink: "#2F5D43", glow: 0.6, out: 0.04, most: 18 }); } if (!m.lod) for (let k = 0; k < 6; k++) m.pool(-22, -40 + k * 16, 9, 0.6);
}

// ── 정부서울청사 ──
export function government(m) {
  put(m, -1666.1, 7615.2, 1.5, 31, 101); const T = rect(-15.2, -50.5, 15.2, 50.5); mass(m, T, -3, 7, "govBase", { roof: null }); mass(m, T, 7, 78, "govRib", { side: (i) => (i % 2 ? null : { skin: "govEnd" }), roof: "roof" }); m.solid(T, 80); plant(m, 77, [[0, 0, 14, 40, 4.5]]); if (m.lod < 2) { m.box(18.6, 0, 7, 22, 5, 6, "sejongBeam", { under: WHITE }); for (const b of [-9, -3, 3, 9]) m.column(21.4, b, 0.45, 0, 5, "sejongStone"); m.sign("정부서울청사", 22.1, 0, 5.05, 0, 0.8, { ink: "#F4F1E8", glow: 1.4 }); m.wall([15.3, -8], [15.3, 8], 0, 4.4, "door", { v: 0 }); } if (!m.lod) for (const b of [-36, -12, 12, 36]) m.pool(21, b, 9, 0.5);
}

// ── 서울파이낸스센터 ──
export function sfc(m) {
  put(m, -1390.5, 6893.1, -1.3, 108, 40); const ring = [[-50.8, -15.4], [55.8, -15.4], [55.8, 13.1], [-26, 13.1], [-33.6, 22.1], [-50.8, 22]]; mass(m, ring, -3, 10, "sfcBase", { roof: null }); mass(m, ring, 10, 112, "sfcGlass", { side: (i) => (i === 1 || i === 5 ? { skin: "sfcStone" } : null), roof: "roof" }); mass(m, rect(-42, -11, 40, 9), 111, 124, "sfcStone", { roof: "roof" }); m.solid(ring, 124); helipad(m, 26, -1, 124, 8);
  m.sign("Seoul Finance Center", 0, -11, 118, 270, 3, { ink: "#FFFFFF", glow: 2 }); m.sign("SFC", -42, -1, 117, 180, 4, { ink: "#FFFFFF", glow: 2 }); if (m.lod < 2) { m.wall([-50.95, 6], [-50.95, -6], 0, 5, "door", { v: 0 }); m.box(-53, 0, 4.4, 16, 6, 6.5, STEEL, { under: WHITE }); } if (!m.lod) { m.pool(-55, 0, 10, 0.9); for (const a of [-30, 0, 30]) m.pool(a, -20, 9, 0.6); }
}

// ── 종로타워: 세 개의 그물 기둥이 하늘의 고리를 떠받친다 ──
export function jongno(m) {
  put(m, -918.5, 7152, -1.95, 52, 52); const legs = [[19, -25], [16, 13], [-25, 19.5]], R = 4.3, top = 133, ring = [[19.8, -20.4], [21, 2], [11.5, 12.6], [-12, 21], [-21, 19.4], [-24, 14], [-20.4, -3.5], [-12, -13.8], [0, -21.4], [13, -24]], low = area2(ring) > 0 ? ring : [...ring].reverse(), box = rect(-16.5, -13, 13.5, 11).map(([a, b]) => { const t = -0.74, c = Math.cos(t), s = Math.sin(t); return [a * c - b * s - 0.5, a * s + b * c - 0.5]; });
  mass(m, low, -3, 46, "jongnoGlass", { roof: "roof" }); m.solid(low, 46); if (m.lod < 2) { const eave = inset(low, -1.8); m.prism(eave, 46, 46.9, PIPE, PIPE, { under: WHITE }); m.prism(inset(low, 1.5), 46.9, 52, "jongnoGlass", PIPE); } mass(m, box, 46, 84, "jongnoBox"); m.solid(box, 84);
  for (const [a, b] of legs) { // 그물 기둥과 그 안의 승강기
    m.lathe(a, b, [[2.7, -3], [2.7, top - 4]], "jongnoCore", { n: m.lod ? 6 : 12 }); m.solid(circle(a, b, R, 8), top); const n = m.lod > 1 ? 4 : 8, tall = m.lod > 1 ? 44 : m.lod ? 15 : 7.5, p = (k, h) => { const t = (k / n) * Math.PI * 2; return [a + Math.cos(t) * R, b + Math.sin(t) * R, h]; }; for (let k = 0; k < n; k++) m.rod(p(k, -2), p(k, top), m.lod > 1 ? 0.42 : 0.24, PIPE, { sides: m.lod ? 3 : 5 }); if (m.lod < 2) for (let h = 0, i = 0; h < top - 1; h += tall, i++) for (let k = 0; k < n; k++) { const u = Math.min(top, h + tall); m.rod(p(k, u), p(k + 1, u), 0.13, PIPE, { sides: 3 }); (k + i) % 2 ? m.rod(p(k, h), p(k + 1, u), 0.12, PIPE, { sides: 3 }) : m.rod(p(k + 1, h), p(k, u), 0.12, PIPE, { sides: 3 }); }
  }
  const c = [2, 1.5], O = { n: m.lod ? 18 : 40 }, r1 = 28, at = (t, r, h) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, h]; m.lathe(...c, [[0, 112.4], [15, 112.4], [24, 118], [24.6, 118.4], [24.6, 119.2], [15, 119.6]], "jongnoDish", O); m.lathe(...c, [[17, 119], [17.6, 126.6]], "jongnoGlass", O); m.lathe(...c, [[20, 126.6], [r1 - 2, 127.2], [r1 - 2, 127.8], [0, 128.6]], PIPE, O); m.lathe(...c, [[17.6, 126.6], [20, 126.6]], WHITE, O);
  const q = m.lod > 1 ? 12 : 24; for (let k = 0; k < q; k++) { const t = (k / q) * Math.PI * 2, u = ((k + 1) / q) * Math.PI * 2, w = m.lod > 1 ? 0.5 : 0.32; m.rod(at(t, r1 - 1, 120), at(u, r1 - 1, 120), w, PIPE, { sides: m.lod ? 3 : 6 }); m.rod(at(t, r1, 131.5), at(u, r1, 131.5), w, PIPE, { sides: m.lod ? 3 : 6 }); if (m.lod < 2) { m.rod(at(t, r1 - 1, 120), at(t, r1, 131.5), 0.17, PIPE, { sides: 4 }); m.rod(at(k % 2 ? t : u, r1 - 1, 120), at(k % 2 ? u : t, r1, 131.5), 0.17, PIPE, { sides: 4 }); if (k % 2) m.rod(at(t, r1 - 2, 127.6), at(t, r1, 131.5), 0.14, PIPE, { sides: 4 }); } }
  if (m.lod < 2) { m.wall(low[0], low[1], 0, 4, "door", { v: 0 }); if (!m.lod) { for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2; if (k % 3 === 0) m.spot(at(t, r1, 131.8), "white", { size: 1.6 }); } m.rim(circle(...c, 24.7, 30), 118.8, "white", { power: 0.9 }); for (const [a, b] of legs) m.pool(a * 1.25, b * 1.25, 11, 0.8); } }
}
const area2 = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
