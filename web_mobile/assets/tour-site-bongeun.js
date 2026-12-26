// 봉은사: 진여문에서 연등 길을 따라 법왕루와 대웅전으로 오르고, 서쪽 언덕에는 높이 23m의 미륵대불이 삼성동을 내려다본다
// 집의 자리와 크기는 지도의 도형과 항공사진에서, 생김새는 위키미디어의 사진을 보고 만들었다.
import { circle, rect } from "./tour-mason.js?v=20261227bangbae1";
import { DARK, sheet } from "./tour-site-kit.js?v=20261227bangbae1";
import { balustrade, court, hall, house, put, WOOD } from "./tour-site-hanok.js?v=20261227bangbae1";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae1";

const world = (m, [a, b]) => { const [x, y] = m.at([a, b]); return [x + m.ox, y + m.oy]; }; // 이 집의 자리를 세상의 자리로
const STONE = paint("#CBC7BD", MADE.stone), WARM = paint("#B79C90", MADE.stone), BELL = paint("#55594C", MADE.metal), POLE = paint("#6F7B4B"), HIDE = paint("#B98C55", 0.05);
const LAMPS = ["#B4537A", "#B4537A", "#B4537A", "#C08A3E", "#56805A", "#A34A41", "#4F6E93"].map((h) => paint(h, 0.95)), PI2 = Math.PI * 2;
const oval = (n, w, d, h, wave = 0, k = 9, cb = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * PI2, r = 1 + wave * Math.sin(t * k); return [Math.cos(t) * w * r, cb + Math.sin(t) * d * r, h]; });
const move = (rows, a, b, h, s) => rows.map((r) => r.map(([x, y, z]) => [a + x * s, b + y * s, h + z * s]));

// 서 있는 부처나 보살: -b를 보고 선다. 발끝에서 정수리까지 14.7 × s
function standing(m, a, b, h, s, skin, { hat = false } = {}) {
  const n = m.lod > 1 ? 8 : m.lod || s < 0.5 ? 14 : 34, P = (x, y, z) => [a + x * s, b + y * s, h + z * s], put3 = (p, q, r, more) => m.rod(P(...p), P(...q), r * s, skin, more);
  sheet(m, move([oval(n, 1.72, 1.22, 0), oval(n, 2, 1.4, 0.35, 0.03), oval(n, 1.9, 1.34, 3, 0.024), oval(n, 1.92, 1.36, 6, 0.018), oval(n, 2.08, 1.42, 8, 0.012), oval(n, 2.36, 1.4, 10), oval(n, 2.26, 1.28, 10.9), oval(n, 1.62, 1.06, 11.45), oval(n, 0.86, 0.84, 11.75), oval(n, 0.7, 0.7, 12.05), oval(n, 0.98, 0.96, 12.45), oval(n, 1.14, 1.12, 13.1), oval(n, 1.1, 1.1, 13.7), oval(n, 0.86, 0.86, 14.2), oval(n, 0.46, 0.46, 14.42), oval(n, 0.4, 0.4, 14.62), oval(n, 0.02, 0.02, 14.8)], a, b, h, s), skin, { closed: true });
  if (m.lod > 1) return;
  // 팔과 소매: 오른손은 들어 손바닥을 보이고 왼손은 배 앞에 둔다
  for (const [e, shoulder, elbow, hand] of [[-1, [-2, 0, 10.5], [-2.5, -0.5, 8], [-1.35, -1.75, 9.5]], [1, [2, 0, 10.5], [2.5, -0.4, 7.9], [1, -1.75, 7.5]]]) {
    put3(shoulder, elbow, 0.62, { thin: 0.56 * s }); put3(elbow, hand, 0.55, { thin: 0.3 * s }); m.box(...P(hand[0], hand[1] - 0.12, 0).slice(0, 2), 0.62 * s, 0.26 * s, h + (hand[2] - 0.2) * s, h + (hand[2] + (e < 0 ? 0.95 : 0.35)) * s, skin);
    const f = (x, y, z) => P(x, y, z), top = [elbow, [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2, (elbow[2] + hand[2]) / 2], hand]; sheet(m, [top.map(([x, y, z], i) => f(x + e * 0.1, y + 0.1, z - [4.4, 3.9, 2.4][i])), top.map(([x, y, z]) => f(x, y, z))], skin, { both: true });
  }
  if (m.lod || s < 0.2) return;
  // 가슴 앞으로 늘어진 옷주름과 얼굴
  for (let i = 0; i < 9; i++) { const z = 10.5 - i * 1.06, w = 1.15 + Math.min(i, 3) * 0.12, sagging = 0.75 + i * 0.05, at = (k) => { const x = -w + (2 * w * k) / 8, u = x / 2; return [x, -(1.41 - 0.06 * (i > 4 ? 1 : 0)) * Math.sqrt(Math.max(0, 1 - u * u)) - 0.02, z - sagging * (1 - (x / w) ** 2)]; }; for (let k = 0; k < 8; k++) put3(at(k), at(k + 1), 0.085, { sides: 5 }); }
  put3([0, -1.1, 13.45], [0, -1.26, 12.98], 0.12, { thin: 0.17 * s, sides: 6 }); for (const e of [-1, 1]) { put3([e * 0.2, -1.12, 13.3], [e * 0.62, -0.97, 13.34], 0.05, { sides: 4 }); put3([e * 0.16, -1.1, 13.52], [e * 0.68, -0.93, 13.6], 0.045, { sides: 4 }); put3([e * 1.12, -0.1, 13.5], [e * 1.06, -0.14, 12.35], 0.15, { sides: 5 }); } put3([-0.24, -1.06, 12.76], [0.24, -1.06, 12.76], 0.06, { sides: 4 });
  if (hat) for (let j = 0; j < 4; j++) for (let i = 0; i < 16 - j * 3; i++) { const t = (i / (16 - j * 3)) * PI2, r = 1.08 - j * 0.16; if (Math.sin(t) < -0.35 && j < 1) continue; const p = P(Math.cos(t) * r, Math.sin(t) * r, 13.62 + j * 0.24); m.lathe(p[0], p[1], [[0.17 * s, p[2] - 0.12 * s], [0.13 * s, p[2] + 0.1 * s], [0, p[2] + 0.16 * s]], skin, { n: 6, smooth: true }); }
}

// 석등과 삼층석탑
function lantern(m, a, b, h, s = 1) { const n = m.lod ? 6 : 8, z = (k) => h + k * s; m.lathe(a, b, [[0.62 * s, z(-0.4)], [0.62 * s, z(0.22)], [0.44 * s, z(0.42)], [0.17 * s, z(0.5)], [0.17 * s, z(1.7)], [0.46 * s, z(1.95)], [0.46 * s, z(2.06)], [0.3 * s, z(2.08)], [0.3 * s, z(2.72)], [0.7 * s, z(2.74)], [0.66 * s, z(2.84)], [0.2 * s, z(3.14)], [0.12 * s, z(3.5)], [0, z(3.6)]], STONE, { n }); if (!m.lod) m.lathe(a, b, [[0.305 * s, z(2.18)], [0.305 * s, z(2.62)]], paint("#FFDFA6", 1.6), { n: 4 }); const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.5 * s, z(3) + m.base]); }
function tower(m, a, b, h) { m.box(a, b, 3.2, 3.2, h - 0.5, h + 0.45, STONE); m.box(a, b, 2.4, 2.4, h + 0.45, h + 1.5, STONE); m.box(a, b, 2.7, 2.7, h + 1.5, h + 1.66, STONE); let z = h + 1.66; for (let i = 0; i < 3; i++) { const w = 1.5 - i * 0.28, t = i ? 0.55 : 1.15, e = 2.3 - i * 0.36; m.box(a, b, w, w, z, z + t, STONE); z += t; const q = (r, k) => [[a - r, b - r, k], [a + r, b - r, k], [a + r, b + r, k], [a - r, b + r, k], [a - r, b - r, k]]; sheet(m, [q(w / 2, z), q(e / 2, z + 0.2), q(e / 2, z + 0.32), q(w / 2 - 0.12, z + 0.66)], STONE); z += 0.62; } m.lathe(a, b, [[0.3, z], [0.3, z + 0.2], [0.08, z + 0.3], [0.26, z + 0.55], [0.08, z + 0.8], [0.05, z + 1.4], [0, z + 1.5]], STONE, { n: 8 }); m.solid(rect(a - 1.6, b - 1.6, a + 1.6, b + 1.6), h + 5); }

// ── 미륵대불과 그 앞마당 ──
export function maitreya(m) {
  put(m, 5508, 1012, 43.6, 30, 40); court(m, -15, -24, 15, 21, "paving"); const B = 15.5, g = m.foot(0, B), eight = (r) => circle(0, B, r, 8);
  m.prism(eight(6.4), g - 3, g + 0.9, "gidan", "paving"); m.prism(eight(4.7), g + 0.9, g + 2.7, STONE, STONE); m.solid(eight(6.4), g + 0.9); m.deck(eight(6.4), g + 0.9); m.solid(eight(4.7), g + 20);
  if (m.lod < 2) { balustrade(m, eight(6.1), g + 0.9, { every: 2.3, gaps: [[5, 1.4, 3.2]] }); const n = m.lod ? 24 : 64, petal = (r, z, w = 0.07) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * PI2, k = r * (1 - w + w * 2 * Math.abs(Math.cos(t * 8))); return [Math.cos(t) * k, B + Math.sin(t) * k, z]; }); sheet(m, [petal(4.3, g + 2.7, 0.02), petal(4.4, g + 3.1), petal(3.5, g + 3.8, 0.05), petal(2.7, g + 4, 0), petal(2.7, g + 4.4, 0), petal(3.3, g + 4.7, 0.05), petal(3.75, g + 5.3), petal(3.5, g + 5.55, 0.04), petal(0.1, g + 5.6, 0)], "buddhaStone", { closed: true }); } else m.lathe(0, B, [[4.4, g + 2.7], [2.7, g + 4], [3.6, g + 5.5], [0, g + 5.6]], STONE, { n: 8 });
  standing(m, 0, B, g + 5.5, 1, "buddhaStone", { hat: true });
  // 네모난 돌갓: 귀가 들리고 풍경이 달렸다
  const z = g + 20.1, us = m.lod ? [-1, 0, 1] : [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], square = (r, k, up) => [0, 1, 2, 3].flatMap((e) => us.slice(0, -1).map((u) => { const x = u * r, c = Math.abs(u) ** 3 * up, [p, q] = [[x, -r], [r, x], [-x, r], [-r, -x]][e]; return [p, B + q, k + c]; })), ring = (...o) => { const s = square(...o); return [...s, s[0]]; };
  sheet(m, [ring(0.9, z, 0), ring(2.55, z + 0.18, 0.42), ring(2.62, z + 0.55, 0.42), ring(1.5, z + 0.86, 0.1), ring(0.75, z + 1.2, 0)], "buddhaStone", { closed: true }); m.lathe(0, B, [[0.75, z + 1.2], [0.7, z + 1.5], [0.36, z + 1.6], [0.5, z + 1.95], [0.3, z + 2.3], [0, z + 2.6]], STONE, { n: m.lod ? 6 : 14, smooth: true });
  if (m.lod < 2) for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.lathe(p * 2.5, B + q * 2.5, [[0.03, z + 0.55], [0.03, z - 0.05], [0.13, z - 0.12], [0.2, z - 0.55], [0, z - 0.5]], BELL, { n: 6 });
  // 양쪽의 돌벽: 칸마다 작은 불상
  for (const s of [1, -1]) for (let i = 0; i < (m.lod ? 1 : 4); i++) { const L = m.lod ? 36 : 9, b0 = -15 + i * L, b1 = b0 + L - (m.lod ? 0 : 0.5), h0 = Math.min(m.foot(s * 15.4, b0), m.foot(s * 15.4, b1)), top = Math.max(m.foot(s * 15.4, b0), m.foot(s * 15.4, b1)) + 3.7, box = rect(Math.min(s * 15, s * 16.2), b0, Math.max(s * 15, s * 16.2), b1), q = s > 0 ? [[15, b1], [15, b0]] : [[-15, b0], [-15, b1]]; m.prism(box, h0 - 1.5, top, STONE, STONE); m.wall([q[0][0] - s * 0.04, q[0][1]], [q[1][0] - s * 0.04, q[1][1]], top - 3.4, top - 0.25, "buddhaWall"); m.solid(box, top); }
  if (m.lod < 2) { for (const s of [1, -1]) for (const b of [-13, -1]) lantern(m, s * 11.4, b, m.foot(s * 11.4, b), 1.25); if (!m.lod) { for (const [a, b, k] of [[9.4, 14, 1], [-9.4, 14, 0], [12.4, 8, 0], [-12.4, 8, 1]]) { const h = m.foot(a, b); m.lathe(a, b, [[0.95, h - 0.4], [0.95, h + 0.6], [0.7, h + 0.7], [0.8, h + 1.05]], STONE, { n: 12 }); m.cap(circle(a, b, 0.8, 12), h + 1.05, STONE); standing(m, a, b, h + 1.05, 0.23, k ? WARM : STONE); const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.9, h + 4 + m.base]); } m.spot([0, B - 9, g + 0.5], [0, B, g + 14], 1.3); m.spot([7, B - 6, g + 0.5], [0, B, g + 13], 1); m.spot([-7, B - 6, g + 0.5], [0, B, g + 13], 1); m.pool(0, 2, 12, 1); m.pool(0, -14, 11, 0.8); }
    const h = m.foot(0, -5); m.prism(circle(0, -5, 4.6, 20).map(([a, b]) => [a * (1 + 0.12 * Math.sin(b)), b]), h - 0.5, h + 0.5, "gidan", null); m.cap(circle(0, -5, 4.5, 20), h + 0.42, "roofGreen"); }
}

// 줄에 매단 연등: p에서 q까지 폭 wide
function lamps(m, p, q, wide, high = 4.4) {
  if (m.lod > 1) return; m.frame(p[0], p[1], (q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1]), 0, 0.3); m.base = 0;
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(L / 2.1), k = Math.round(wide / 1.7); for (let i = 0; i <= n; i++) { const a = (i / n) * L, h0 = m.foot(a, 0) + high, post = i % 5 === 0; if (post) for (const s of [1, -1]) { const b = s * (wide / 2 + 0.7), f = m.foot(a, b); m.rod([a, b, f - 0.3], [a, b, h0 + 0.7], 0.06, POLE, { sides: 5 }); const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.12, h0]); } if (!m.lod) m.rod([a, -wide / 2 - 0.7, h0 + 0.62], [a, wide / 2 + 0.7, h0 + 0.62], 0.012, DARK, { sides: 3 });
    for (let j = 0; j < k; j++) { const b = -wide / 2 + ((j + 0.5) * wide) / k, h = h0 - 0.12 * Math.sin((j / (k - 1)) * Math.PI) + ((i * 7 + j * 3) % 5) * 0.02, hue = LAMPS[(Math.floor(i / 3) + (j % 2)) % LAMPS.length]; m.lathe(a, b, m.lod ? [[0, h - 0.3], [0.38, h], [0.15, h + 0.3]] : [[0, h - 0.33], [0.2, h - 0.34], [0.36, h - 0.16], [0.4, h + 0.02], [0.34, h + 0.2], [0.17, h + 0.34]], hue, { n: m.lod ? 4 : 8, smooth: !m.lod }); } }
}

// ── 진여문, 연등 길, 종루, 법왕루 ──
export function bongeungate(m) {
  house(m, 5646.1, 891, 10.9, 21, 14.6, { nx: 3, ny: 2, foot: 0.5, tall: 5, bracket: 1.2, eave: 3, rise: 5, lift: 1.05, open: true, steps: [0, 2], big: 1.1, r: 0.34, title: "眞 如 門", titleWide: 3.8, ink: "#E9E2CF" }); for (const s of [1, -1]) { const x = s * 5, w = s > 0 ? [[2.6, 0.2], [7.4, 0.2]] : [[-7.4, 0.2], [-2.6, 0.2]]; m.wall(...w, 0.5, 4.8, "gatePanel"); m.wall(w[1], w[0], 0.5, 4.8, "gatePanel"); m.solid(rect(x - 2.4, 0, x + 2.4, 0.4), 5); if (!m.lod) { m.wash(w[0], w[1], 0.5, 4.4, "warm", { power: 0.5 }); standing(m, x, -1.6, 0.5, 0.2, paint(s > 0 ? "#5B6F7C" : "#8A5A46", 0.06)); standing(m, x, 2, 0.5, 0.2, paint(s > 0 ? "#7D6A48" : "#54735F", 0.06)); } }
  put(m, 5636, 932, -70, 60, 10); court(m, -34, -5, 32, 5, "paving"); lamps(m, [5641, 903], [5622, 962], 8.6);
  // 법왕루: 앞은 기둥 위에 뜬 누각, 뒤는 마당과 같은 높이
  put(m, 5615.5, 980.6, 26.3, 34, 15); const low = m.base, up = 2.9, W = 30.4, D = 13.4; m.prism(rect(-W / 2, -1, W / 2, D / 2 + 0.8), -4, up, "gidan", "paving"); m.solid(rect(-W / 2, -1, W / 2, D / 2 + 0.8), up); m.wall([-W / 2, -1.06], [W / 2, -1.06], -2.2, up - 0.4, "danSash"); m.cap(rect(-W / 2 - 0.6, -D / 2 - 0.6, W / 2 + 0.6, 0), up - 0.45, "danBoard", { down: true, dim: 0.3 }); m.ring(rect(-W / 2 - 0.7, -D / 2 - 0.7, W / 2 + 0.7, D / 2 + 0.7), up - 0.45, up + 0.1, "danBeam");
  if (m.lod < 2) for (let i = 0; i < 8; i++) for (const b of [-D / 2 + 0.4, -D / 2 + 3.6]) { const a = -W / 2 + 0.6 + (i * (W - 1.2)) / 7, f = m.foot(a, b); m.column(a, b, 0.42, f - 0.4, up - 0.4, STONE); const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.46, low + up]); }
  if (!m.lod) { for (let i = 0; i < 4; i++) m.pool(-11 + i * 7.4, -4.4, 5, 0.8); } m.base = low + up; hall(m, { w: W, d: D, nx: 7, ny: 3, foot: 0.12, apron: 0.7, deep: 0.3, steps: [], tall: 4, bracket: 1.15, eave: 2.9, rise: 5.6, lift: 1.05, big: 1.1, r: 0.3, title: "法 王 樓", titleWide: 3.4, wash: true }); m.base = low;
  // 종루: 양쪽 끝의 두 지붕을 낮은 지붕이 잇는다
  put(m, 5587.2, 964.3, 26.2, 22, 11); const at = m.base, F = 3.5, ends = [-7.4, 7.4].map((a) => world(m, [a, 0])), rad = [-10.6, -5, 5, 10.6]; m.prism(rect(-11.6, -5.8, 11.6, 5.8), -2.5, 0.35, "gidan", "paving"); m.solid(rect(-11.6, -5.8, 11.6, 5.8), 0.35); m.prism(rect(-11.6, -5.4, 11.6, 5.4), F - 0.35, F, "hanokWood", WOOD, { under: WOOD }); balustrade(m, rect(-11.3, -5.1, 11.3, 5.1), F, { every: 1.5, tall: 0.9, skin: HIDE });
  for (const a of rad) for (const b of [-4.2, 4.2]) { m.column(a, b, 0.4, 0.35, F - 0.3, STONE); const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.42, at + F]); } if (m.lod < 2) { m.lathe(0, 0, [[1.02, F + 0.7], [1, F + 1], [0.9, F + 2.2], [0.62, F + 2.75], [0, F + 2.9]], BELL, { n: 18, smooth: true }); m.rod([-7.6, -0.5, F + 1.7], [-7.6, 0.6, F + 1.7], 1, HIDE, { sides: 16 }); }
  m.base = at + F; hall(m, { w: 13.6, d: 6, nx: 3, ny: 1, foot: 0, steps: [], tall: 2.9, bracket: 0.5, eave: 1.3, roof: "matbae", rise: 2.4, open: true, lift: 0.2, plain: true, title: "鐘 樓", titleWide: 2 }); ends.forEach(([x, y]) => { put(m, x, y, 116.2, 8, 6); m.base = at + F; hall(m, { w: 8.6, d: 6, nx: 2, ny: 1, foot: 0, steps: [], tall: 3.1, bracket: 0.7, eave: 2, rise: 3.7, open: true, lift: 0.7, plain: true, big: 0.8 }); });
}

// ── 대웅전과 그 마당 ──
export function bongeun(m) {
  put(m, 5604, 1005, 25.5, 30, 22); court(m, -21, -15, 18, 11, "paving"); if (m.lod < 2) { tower(m, -1, -3, m.foot(-1, -3)); for (const a of [-8, 6]) lantern(m, a, 0, m.foot(a, 0), 1.1); lamps(m, world(m, [-15, -7]), world(m, [14, -7]), 6.6, 4.6); }
  house(m, 5591.7, 1029, 25.5, 26, 20.4, { nx: 5, ny: 3, foot: 1.5, apron: 1.6, tall: 5, bracket: 1.6, eave: 3.8, rise: 7.2, f: 0.4, lift: 1.4, beasts: 5, big: 1.4, r: 0.36, title: "大 雄 殿", titleWide: 4.4, ink: "#D9B65A", board: "#121212", wash: true });
  house(m, 5626.4, 1055.7, 25.3, 23, 16.2, { nx: 5, ny: 3, foot: 1.1, tall: 4.5, bracket: 1.3, eave: 3.1, rise: 5.6, lift: 1.1, big: 1.1, title: "地 藏 殿", titleWide: 3.4, wash: true }); house(m, 5625.4, 1021, 27.3, 23, 13.6, { nx: 7, ny: 3, foot: 0.8, tall: 3.6, bracket: 0.7, eave: 2.3, rise: 4.4, lift: 0.8, title: "選 佛 堂", titleWide: 2.8 });
  house(m, 5582.1, 999.7, -63.6, 16, 11.2, { nx: 5, ny: 2, foot: 0.6, tall: 3.3, eave: 1.8, plain: true }); house(m, 5567, 984.5, 26, 19, 11, { nx: 5, ny: 2, foot: 0.6, tall: 3.3, eave: 1.8, plain: true }); house(m, 5565.4, 1008.6, 24, 9.6, 6.8, { nx: 3, ny: 2, foot: 0.6, tall: 2.9, eave: 1.3 }); house(m, 5565, 1053, 24, 9.4, 7, { nx: 3, ny: 2, foot: 0.7, tall: 3, bracket: 0.6, eave: 1.6, title: "北極寶殿", titleWide: 2 });
  house(m, 5540, 1027, 23.9, 12.6, 9.8, { nx: 3, ny: 2, foot: 0.8, tall: 3.4, bracket: 0.8, eave: 2, rise: 3.6, title: "影 閣", titleWide: 2 }); house(m, 5522.4, 1048, 114, 11, 9, { nx: 3, ny: 2, foot: 0.8, tall: 3.3, bracket: 0.7, eave: 1.9, title: "靈 山 殿", titleWide: 2.2 });
  house(m, 5655.9, 1016.2, -60.4, 19, 10.6, { nx: 6, ny: 2, foot: 0.5, plain: true }); house(m, 5646, 1032.5, -65.3, 15, 10.8, { nx: 5, ny: 2, foot: 0.5, plain: true }); house(m, 5667.7, 1048.5, -82, 26, 12.4, { nx: 7, ny: 3, foot: 0.5, plain: true }); house(m, 5652.3, 1069.6, 19.8, 33.6, 15.6, { nx: 9, ny: 3, foot: 0.6, plain: true, rise: 5 });
}

// ── 판전, 미륵전, 보우당, 다래헌 ──
export function bongeunwest(m) {
  house(m, 5535.8, 984.3, 223.6, 20.4, 13, { nx: 5, ny: 2, foot: 0.9, tall: 4, bracket: 1, eave: 2.5, rise: 4.4, lift: 0.9, title: "彌 勒 殿", titleWide: 3 }); house(m, 5494.8, 977.3, 40.9, 18.6, 13, { nx: 5, ny: 3, foot: 0.8, tall: 3.6, bracket: 0.6, eave: 2.2, rise: 4.2, lift: 0.7, title: "板 殿", titleWide: 2.6, ink: "#EFEADB" });
  const t = (-45.6 * Math.PI) / 180, at = (a, b) => [5542.9 + a * Math.cos(t) - b * Math.sin(t), 905.4 + a * Math.sin(t) + b * Math.cos(t)]; house(m, ...at(-2.8, 8.2), 134.4, 43, 22, { nx: 9, ny: 4, foot: 1, tall: 6, bracket: 1, eave: 2.8, rise: 7.4, lift: 1.1, big: 1.1 }); house(m, ...at(6.2, -14.6), 44.4, 24, 23, { nx: 5, ny: 4, foot: 1, tall: 4.8, bracket: 0.9, eave: 2.6, rise: 6.4, lift: 1, title: "普 雨 堂", titleWide: 3.2 });
  house(m, 5499.8, 936.3, -49.7, 20, 15.6, { nx: 5, ny: 3, foot: 0.7, tall: 3.2, eave: 1.9, plain: true, title: "茶 來 軒", titleWide: 2.4 }); house(m, 5555.4, 956.8, 26, 12.4, 9.4, { nx: 3, ny: 2, foot: 0.6, tall: 3, eave: 1.6, plain: true });
}
