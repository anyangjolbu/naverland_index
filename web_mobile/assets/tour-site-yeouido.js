// 여의도: 파크원의 붉은 기둥, 더현대 서울, 모서리를 깎은 IFC, 콘래드, 금빛 63빌딩, 전경련회관, LG트윈타워
import { rect } from "./tour-mason.js?v=20261226yeouido";
import { DARK, helipad, inset, mass, plant, rounded, STEEL, WHITE } from "./tour-site-kit.js?v=20261226yeouido";
import { put } from "./tour-site-hanok.js?v=20261226yeouido";
import { MADE, paint } from "./tour-world.js?v=20261226life1";

const RED = paint("#8E2B2A", MADE.metal), MAST = paint("#A23A32", MADE.metal), PALE = paint("#C9CFD2", MADE.metal);
const TURN = 38.15; // 여의대로와 나란한 쪽

// ── 파크원: 모서리를 도려낸 유리 몸과 여덟 개의 붉은 기둥, 한강 쪽에 낮게 붙은 밝은 유리 ──
function parc(m, H, words) {
  const A = 26.4, B = 35.8, p = 20.4, q = 26.6, body = [[-p, -B], [p, -B], [p, -q], [A, -q], [A, q], [p, q], [p, B], [-p, B], [-p, q], [-A, q], [-A, -q], [-p, -q]], notch = (i) => i % 3 !== 0, bands = [0, 0.3, 0.32, 0.63, 0.65, 0.955, 1].map((t) => t * (H - 12));
  for (let k = 0; k < 6; k++) { const low = k ? bands[k] : -3; body.forEach((a, i) => { const dark = notch(i); m.wall(a, body[(i + 1) % 12], low, bands[k + 1], k % 2 ? "parcVent" : dark ? "parcNook" : "parcGlass"); }); }
  m.cap(body, H - 13, "roof"); body.forEach((a, i) => m.wall(body[(i + 1) % 12], a, H - 13, H - 12, "parcVent", { blank: true })); m.solid(rect(-A, -B, A, B), H);
  for (const s of [1, -1]) for (const t of [1, -1]) { for (const [a, b] of [[A - 0.6, q], [p, B - 0.6]]) m.box(s * a, t * b, 2.5, 2.5, -3, H - 9, RED); if (m.lod < 2) for (let k = 0; k < 3; k++) { const h = [38, 0.31 * H, 0.64 * H][k]; m.rod([s * (A - 0.6), t * q, h], [s * p, t * (B - 0.6), h], 0.9, RED, { sides: 4 }); } }
  mass(m, rect(-13, -B - 5.4, 13, -B + 0.1), -3, H * 0.86, "parcSide", { roof: "roof" }); mass(m, rect(-p, -B - 3, -8, -B + 0.1), -3, H * 0.52, "parcSide", { roof: "roof" });
  mass(m, rect(-15, -20, 15, 20), H - 13, H - 4, "parcVent"); m.prism([[-17, -24], [17, -24], [21, -18], [21, 18], [17, 24], [-17, 24], [-21, 18], [-21, -18]], H - 4, H - 2.6, DARK, "roof", { under: DARK }); helipad(m, 0, 0, H - 2, 8);
  if (words) { m.sign(words, A + 0.1, 0, H - 21, 0, 6, { ink: "#FFFFFF", glow: 2.6 }); m.sign(words, -A - 0.1, 0, H - 21, 180, 6, { ink: "#FFFFFF", glow: 2.6 }); }
  if (m.lod < 2) { m.wall([p, B + 0.06], [-p, B + 0.06], 0, 9, "parcHall"); m.wall([7, B + 0.1], [-7, B + 0.1], 0, 3.4, "door", { v: 0 }); m.box(0, B + 3, 18, 6, 6, 6.5, STEEL, { under: WHITE }); } if (!m.lod) { for (const s of [1, -1]) for (const t of [1, -1]) m.line([s * (A + 0.75), t * (q + 1.3), 4], [s * (A + 0.75), t * (q + 1.3), H - 10], "warm", { width: 0.5, power: 0.5 }); for (const a of [-14, 0, 14]) m.pool(a, B + 7, 11, 0.8); }
}
export const parc1 = (m) => { put(m, -5897.9, 2257.8, TURN, 56, 76); parc(m, 322, ""); };
export const parc2 = (m) => { put(m, -5839.1, 2304.4, TURN, 60, 74); parc(m, 256, "NH"); };
export function fairmont(m) {
  put(m, -5739.4, 2094.2, 37.8, 65, 38); const ring = [[-29.4, -13.4], [0.6, -13.4], [8, -16.5], [16.4, -14], [21.5, -6.8], [35.2, -6.8], [35.2, 5.5], [18, 5.5], [9.9, 9.2], [8.3, 18.1], [-18.3, 18.4], [-18.5, 3.7], [-29.4, 0.1]]; mass(m, ring, -3, 12, "parcHall", { roof: null }); mass(m, ring, 12, 108, "fairGlass"); m.solid(ring, 110); for (const [a, b] of [[-29.4, -13.4], [35.2, -6.8], [35.2, 5.5], [-18.3, 18.4], [8.3, 18.1], [-29.4, 0.1]]) m.box(a, b, 1.5, 1.5, -3, 110, RED); plant(m, 107, [[-4, 0, 26, 14, 5]]); if (m.lod < 2) m.sign("Fairmont", -6, -13.5, 101, 270, 4, { ink: "#FFFFFF", glow: 2.4 });
}

// ── 더현대 서울: 둥근 모서리의 흰 층과 여덟 개의 붉은 돛대 ──
export function hyundai(m) {
  put(m, -5791, 2176, TURN, 124, 152); const A = 56, B = 73, ring = (d) => rounded(-A + d, -B + d, A - d, B - d, 15 - d, m.lod ? 3 : 6).slice(0, -1).map(([a, b]) => [a, b]), base = ring(3), face = ring(1.2), H = 36; m.bend(base, -3, 7, "hyunShop", { closed: true }); m.solid(rect(-A, -B, A, B), H);
  for (let k = 0; k < 5; k++) { const h = 7 + k * 5.8; m.bend(face, h + 1.5, h + 5.8, k === 4 ? "hyunPale" : "hyunGlass", { closed: true }); if (m.lod < 2) m.prism(ring(k % 2 ? 0.4 : 0), h, h + 1.6, PALE, PALE, { under: WHITE }); else m.bend(face, h, h + 1.5, PALE, { closed: true }); } m.cap(face, H - 1, "deckRoof");
  if (m.lod < 2) { m.bend([...face].reverse(), H - 1, H, PALE, { closed: true }); for (const b of [-46, -15.5, 15.5, 46]) { m.box(0, b, 46, 17, H - 1, H + 3.4, "hyunSky", { roof: "hyunSky" }); m.box(0, b + 15.2, 64, 3.4, H - 1, H + 1.2, "hyunSky", { roof: "hyunSky" }); } for (const s of [1, -1]) m.box(s * 33, 0, 4, 122, H - 1, H + 1.2, "hyunSky", { roof: "hyunSky" }); plant(m, H - 1, [[-46, -60, 10, 12, 3], [46, 60, 10, 12, 3]]); }
  for (const s of [1, -1]) for (const b of [-60, -20, 20, 60]) { // 가운데가 부푼 붉은 돛대와 지붕을 매단 줄
    const p = [s * 41, b, H - 1], t = [s * 51, b, H + 29], at = (k, w, u) => { const r = Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * 2.5 + 0.12; return [p[0] + (t[0] - p[0]) * k + w * r * 0.9, p[1] + u * r, p[2] + (t[2] - p[2]) * k]; }, n = m.lod ? 3 : 7; if (m.lod > 1) { m.rod(p, t, 1.1, MAST, { sides: 4 }); continue; }
    for (const [w, u] of [[1, 0], [-0.5, 0.87], [-0.5, -0.87]]) for (let k = 0; k < n; k++) m.rod(at(k / n, w, u), at((k + 1) / n, w, u), 0.3, MAST, { sides: m.lod ? 3 : 5 }); if (!m.lod) for (let k = 1; k < n; k++) { const c = [[1, 0], [-0.5, 0.87], [-0.5, -0.87]].map(([w, u]) => at(k / n, w, u)); c.forEach((q, i) => m.rod(q, c[(i + 1) % 3], 0.13, MAST, { sides: 3 })); }
    for (const [a, e] of [[s * 10, b], [s * 22, b - 9], [s * 22, b + 9]]) m.rod(t, [a, e, H + 1.5], 0.11, WHITE, { sides: 3 }); m.rod(t, [s * 55, b, H - 0.5], 0.13, WHITE, { sides: 3 }); if (!m.lod) m.spot([t[0], t[1], t[2] + 0.4], "red", { size: 1.5 });
  }
  if (m.lod < 2) { m.sign("THE HYUNDAI", -A - 0.1, 0, H - 5, 180, 3, { ink: "#1E2A28", glow: 1.6 }); m.sign("THE HYUNDAI", A + 0.1, 0, H - 5, 0, 3, { ink: "#1E2A28", glow: 1.6 }); for (const s of [1, -1]) m.box(s * (A + 1), 0, 7, 24, 5.6, 6.2, PALE, { under: WHITE }); m.wall([-A + 2.92, 8], [-A + 2.92, -8], 0, 4, "door", { v: 0 }); m.wall([A - 2.92, -8], [A - 2.92, 8], 0, 4, "door", { v: 0 }); } if (!m.lod) for (let k = 0; k < 7; k++) for (const s of [1, -1]) m.pool(s * (A + 3), -60 + k * 20, 10, 0.7);
}

// ── IFC: 위로 갈수록 두 모서리가 넓게 깎이는 유리 결정 ──
//   cuts [[모서리 번호, 앞 벽을 따라 m, 뒷 벽을 따라 m, 깎이기 시작하는 높이], ...]. tops 모서리마다 다른 꼭대기 높이
function crystal(m, A, B, H, skin, cuts, tops = [H, H, H, H]) {
  const r = rect(-A, -B, A, B), side = [[0, 1], [1, 2], [2, 3], [3, 0]], L = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), go = (p, q, d) => { const l = L(p, q); return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]; }, cut = (i) => cuts.find(([k]) => k === i) || null, high = (p) => { const u = (p[0] + A) / (2 * A), v = (p[1] + B) / (2 * B); return tops[0] * (1 - u) * (1 - v) + tops[1] * u * (1 - v) + tops[2] * u * v + tops[3] * (1 - u) * v; };
  const face = (pts, from, to) => { // 한 평면의 면: 창의 줄이 옆 층과 이어지게 벽을 따라 잰 자리로 무늬를 편다
    const w = L(from, to), d = [(to[0] - from[0]) / w, (to[1] - from[1]) / w], pile = m.pileOf(skin), look = m.lookOf(skin, 0), v3 = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e = v3(pts[0], pts[1]), f = v3(pts[0], pts[2]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n), [u0, v0, cols, rows] = m.grid(skin, w, H + 3);
    const ids = pts.map((p) => m.point(pile, p, n.map((x) => x / l), (p[0] - from[0]) * d[0] + (p[1] - from[1]) * d[1] + u0, p[2] + 3 + v0, cols, rows, look)); for (let k = 1; k + 1 < ids.length; k++) pile.face(ids[0], ids[k], ids[k + 1]);
  };
  const crown = []; for (const [i, j] of side) { const p = r[i], q = r[j], a = cut(i), b = cut(j), top0 = a ? go(p, q, a[1]) : p, top1 = b ? go(q, p, b[2]) : q, pts = [[...p, -3], [...q, -3]]; if (b) pts.push([...q, b[3]]); pts.push([...top1, high(top1)], [...top0, high(top0)]); if (a) pts.push([...p, a[3]]); face(pts, p, q); crown.push(top0, top1);
    if (b) { const k = (j + 1) % 4, e = go(q, r[k], b[1]); face([[...q, b[3]], [...e, high(e)], [...top1, high(top1)]], top1, e); } }
  const lid = crown.filter((p, i) => { const q = crown[(i + 1) % crown.length]; return L(p, q) > 0.05; }); m.plate(lid.map((p) => [...p, high(p) - 3]), "roof"); if (m.lod < 2) lid.forEach((p, i) => { const q = lid[(i + 1) % lid.length]; m.plate([[...q, high(q) - 3], [...p, high(p) - 3], [...p, high(p)], [...q, high(q)]], "ifcRim"); }); m.solid(r, H); return lid;
}
const lobbyOf = (m, A, B) => { if (m.lod > 1) return; for (const s of [1, -1]) { m.box(s * (A + 2.4), 0, 5, 16, 5.6, 6.1, STEEL, { under: WHITE }); s > 0 ? m.wall([A + 0.08, -6], [A + 0.08, 6], 0, 4, "door", { v: 0 }) : m.wall([-A - 0.08, 6], [-A - 0.08, -6], 0, 4, "door", { v: 0 }); if (!m.lod) m.pool(s * (A + 6), 0, 11, 0.8); } if (!m.lod) for (const b of [-B - 5, B + 5]) m.pool(0, b, 10, 0.6); };
export function ifc1(m) { put(m, -6000.8, 2176, TURN, 42, 66); crystal(m, 20.4, 32.4, 184, "ifcGlass", [[2, 21, 24, 26], [0, 18, 20, 60]], [176, 182, 184, 180]); mass(m, rect(-9, -10, 8, 10), 170, 186, "parcVent"); lobbyOf(m, 20.4, 32.4); }
export function ifc2(m) { put(m, -6105.3, 2093.8, TURN, 42, 66); crystal(m, 20.4, 32.4, 176, "ifcGlass", [[3, 24, 21, 30], [1, 20, 18, 55]], [174, 170, 172, 176]); mass(m, rect(-8, -10, 9, 10), 163, 178, "parcVent"); lobbyOf(m, 20.4, 32.4); }
export function ifc3(m) {
  put(m, -6013.9, 2080.7, TURN, 68, 42); crystal(m, 32, 19.6, 276, "ifcGlass", [[1, 17, 26, 40], [3, 18, 27, 90]], [276, 272, 276, 274]); mass(m, rect(-14, -8, 14, 8), 262, 279, "parcVent"); lobbyOf(m, 32, 19.6);
  const c = [4, 0], at = (t, h, k = 1) => [c[0] + Math.cos(t) * 20 * k, c[1] + Math.sin(t) * 13.5 * k, h], n = m.lod ? 10 : 24, S = 13.5 / 20; m.lathe(...c, [[0, 283.2], [20, 283.2], [20, 284.4], [0, 284.6]], PALE, { n, squash: S }); for (let k = 0; k < (m.lod > 1 ? 0 : n); k++) { const t = (k / n) * Math.PI * 2, u = ((k + 1) / n) * Math.PI * 2; m.rod(at(t, 283.3), at(k % 2 ? t : u, 276.5, 0.62), 0.2, PALE, { sides: 3 }); m.rod(at(t, 285.6), at(u, 285.6), 0.09, PALE, { sides: 3 }); if (k % 3 === 0) m.rod(at(t, 284.4), at(t, 285.6), 0.07, PALE, { sides: 3 }); } helipad(m, c[0], c[1], 285, 6.5); if (!m.lod) m.rim(Array.from({ length: 24 }, (_, k) => at((k / 24) * Math.PI * 2, 0).slice(0, 2)), 283.6, "white", { power: 0.8 });
}
export function conrad(m) {
  put(m, -5947.1, 2115.5, TURN, 48, 64); crystal(m, 23, 31.6, 190, "conradGlass", [[3, 34, 20, 70]], [182, 188, 190, 186]); mass(m, rect(-6, -22, 12, 18), 176, 196, "parcVent"); lobbyOf(m, 23, 31.6); if (m.lod < 2) m.sign("CONRAD", 23.1, 0, 176, 0, 5, { ink: "#FFFFFF", glow: 2.6 });
}
// IFC몰로 내려가는 유리집 두 채
const gate = (m, ring, name) => { m.ring(ring, -3, 13, "ifcGate"); m.prism(inset(ring, -0.7), 13, 14, PALE, "hyunSky", { under: WHITE }); m.solid(ring, 14); if (m.lod < 2) { const i = ring.reduce((b, p, k) => (Math.hypot(ring[(k + 1) % ring.length][0] - p[0], ring[(k + 1) % ring.length][1] - p[1]) > Math.hypot(ring[(b + 1) % ring.length][0] - ring[b][0], ring[(b + 1) % ring.length][1] - ring[b][1]) ? k : b), 0), p = ring[i], q = ring[(i + 1) % ring.length], t = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI - 90; m.sign(name, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 10, t, 1.7, { ink: "#FFFFFF", glow: 2.4 }); } if (!m.lod) { const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); m.pool(...c, 30, 0.6); } };
export const gateNorth = (m) => { put(m, -6045.7, 2140.9, -16.19, 40, 60); gate(m, [[5.8, -31.8], [7.9, -8.8], [9.8, 1.1], [15.7, 4.1], [20.6, 9.2], [23.1, 14.9], [22.8, 20.5], [19, 25.5], [13.2, 27.7], [5.8, 27.1], [-1.1, 23.7], [-11.5, 26.4], [-17.2, -6.1], [-15.3, -32.2]], "IFC MALL"); };
export const gateSouth = (m) => { put(m, -6065, 2029.1, 39.64, 42, 60); gate(m, [[-0.3, -34.2], [4.4, -20.4], [12.7, -16.5], [18.2, -9.7], [19.2, -3.7], [16.5, 1.6], [22.5, 12.6], [6.1, 25.5], [-1.1, 16.7], [-0.9, 24.4], [-16.2, 24.7], [-16.2, -5.6], [-19.7, -11.5]], "IFC MALL"); };

// ── 63빌딩: 아래로 갈수록 벌어지는 금빛 유리 판 ──
export function sixty(m) {
  put(m, -4750.2, 1501.2, 37.8, 58, 28); const H = 249, deep = (h) => 12.2 + 3.6 * Math.max(0, 1 - h / 95) ** 2, A = 27, hs = m.lod > 1 ? [-3, 40, 95, 236] : [-3, 14, 28, 44, 62, 80, 95, 236];
  for (let k = 0; k + 1 < hs.length; k++) { const [h, g] = [hs[k], hs[k + 1]], d = deep(h), e = deep(g); for (const s of [1, -1]) { const line = [[-A * s, -s * d], [A * s, -s * d]], up = [[-A * s, -s * e], [A * s, -s * e]]; lean(m, line, up, h, g, "gold63", H + 3); }
    for (const s of [1, -1]) { const w = 4.6, x = s * A, lo = [[x, -s * d], [x, -s * w], [x, s * w], [x, s * d]], hi = [[x, -s * e], [x, -s * w], [x, s * w], [x, s * e]]; lean(m, [lo[0], lo[1]], [hi[0], hi[1]], h, g, "gold63", H + 3); lean(m, [lo[2], lo[3]], [hi[2], hi[3]], h, g, "gold63", H + 3); m.wall([x - s * 1.6, -s * w], [x - s * 1.6, s * w], h, g, "dark63"); for (const t of [1, -1]) { const a = [x, t * w], b = [x - s * 1.6, t * w]; s * t > 0 ? m.wall(b, a, h, g, "goldRim") : m.wall(a, b, h, g, "goldRim"); } } }
  const T = rect(-A, -12.2, A, 12.2); m.ring(T, 236, H, "dark63"); m.cap(T, H - 1.2, "roof"); if (m.lod < 2) { m.ring([...T].reverse(), H - 1.2, H, "goldRim", { blank: true }); m.prism(inset(T, -0.3), 235.4, 236.4, "goldRim", "goldRim", { under: "goldRim" }); m.prism(inset(T, -0.25), H - 0.4, H + 0.3, "goldRim", "goldRim"); } m.solid(rect(-A - 1, -14.5, A + 1, 14.5), H);
  for (const s of [1, -1]) m.sign("Hanwha", 0, s * 12.4, 242.4, s > 0 ? 90 : 270, 4.6, { ink: "#F4F1EA", glow: 2.6 }); plant(m, H - 1.2, [[-14, 0, 12, 12, 5], [12, 0, 14, 12, 4]]); m.lathe(-14, 0, [[0.9, H + 3], [0.6, H + 12], [0.35, H + 13], [0.2, H + 25], [0, H + 25.5]], WHITE, { n: 6 }); if (!m.lod) { m.spot([-14, 0, H + 25.6], "red", { size: 2 }); for (const s of [1, -1]) for (const a of [-20, 0, 20]) m.pool(a, s * 21, 11, 0.7); }
  // 서쪽에 붙은 낮은 채: 별관과 온실
  const low = [[-69, -70], [-37, -70], [-37, 78], [-67, 78]], mid = rect(-36.9, -13, -27, 13); mass(m, low, -3, 15, "goldLow"); mass(m, mid, -3, 11, "goldLow"); m.solid(low, 15); m.solid(mid, 11); if (m.lod < 2) { m.box(-52, 0, 18, 60, 14, 19, "goldLow", { roof: "roof" }); m.sign("63 SQUARE", -36.9, 30, 10.4, 0, 2.4, { ink: "#FFFFFF", glow: 2.4 }); plant(m, 14, [[-52, -50, 14, 16, 3], [-52, 54, 12, 12, 3]]); }
}
// 위아래의 너비가 다른 벽 한 켜. all은 건물 전체의 높이로, 창의 줄이 켜마다 이어진다
function lean(m, [a, b], [c, d], low, high, skin, all) {
  const pile = m.pileOf(skin), look = m.lookOf(skin, 0), w = Math.hypot(b[0] - a[0], b[1] - a[1]), [u0, v0, cols, rows] = m.grid(skin, w, all), P = [[...a, low], [...b, low], [...d, high], [...c, high]], e = [b[0] - a[0], b[1] - a[1], 0], f = [c[0] - a[0], c[1] - a[1], high - low], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n), W2 = Math.hypot(d[0] - c[0], d[1] - c[1]), us = [0, w, (w + W2) / 2, (w - W2) / 2]; pile.quad(...P.map((p, i) => m.point(pile, p, n.map((x) => x / l), us[i] + u0, p[2] + 3 + v0, cols, rows, look)));
}

// ── 전경련회관: 층마다 비스듬히 꺾인 유리 ──
export function fki(m) {
  put(m, -6542.9, 1759.5, 38.06, 67, 40); const T = rect(-33, -19.5, 33, 19.5), H = 240; mass(m, T, -3, 14, "fkiHall", { roof: null }); if (m.lod) mass(m, T, 14, H, "fkiGlass"); else { m.ring(T, 14, H, "fkiGlass"); m.cap(T, H - 1, "roof"); } m.solid(T, H); if (!m.lod) { const f = inset(T, -0.42); for (let h = 18; h < H - 4; h += 8) skirtOf(m, T, f, h); } m.box(0, 0, 52, 26, H - 1, H + 5, "parcVent", { roof: "roof" }); m.ring(inset(T, 0.2), H, H + 4, "fkiRim"); m.ring([...inset(T, 0.6)].reverse(), H, H + 4, "fkiRim"); helipad(m, 10, 0, H + 5.6, 8); m.sign("FKI", 33.1, 0, H - 7, 0, 6, { ink: "#FFFFFF", glow: 2.6 }); m.sign("FKI", -33.1, 0, H - 7, 180, 6, { ink: "#FFFFFF", glow: 2.6 });
  if (m.lod < 2) { m.box(0, 22.5, 26, 6, 8, 8.7, STEEL, { under: WHITE }); m.wall([8, 19.6], [-8, 19.6], 0, 4, "door", { v: 0 }); } if (!m.lod) for (const a of [-20, 0, 20]) m.pool(a, 27, 10, 0.7);
}
const skirtOf = (m, r, f, h) => r.forEach((p, i) => { const k = (i + 1) % r.length; m.plate([[...p, h], [...r[k], h], [...f[k], h + 1.1], [...f[i], h + 1.1]], "fkiRim", { dim: 0.2 }); m.plate([[...f[i], h + 1.1], [...f[k], h + 1.1], [...r[k], h + 1.5], [...r[i], h + 1.5]], "fkiRim"); });

// ── LG트윈타워: 한쪽 어깨가 계단처럼 깎인 두 채와 사이의 유리 온실 ──
function twin(m, s) { // s 깎인 쪽(-1 서쪽, 1 동쪽)
  const step = (k) => { const d = k * 2.85, n = 6, r = [[-28.4 + d, -17.2], [25.3, -17.2], [25.3, 18.8]]; for (let i = 0; i <= n; i++) { const a = -13.7 + d - (i * 14.7) / n, b = 18.8 - (i * 15) / n; r.push([a, b]); if (i < n) r.push([a, b - 15 / n]); } return s < 0 ? r : r.map(([a, b]) => [-a, b]).reverse(); }, hs = [96, 102, 108, 114, 120, 126, 131, 135.6];
  mass(m, step(0), -3, 9, "lgBase", { roof: null }); mass(m, step(0), 9, hs[0], "lgStone", { roof: "roof" }); for (let k = 1; k < 8; k++) mass(m, step(k), hs[k - 1], hs[k], "lgStone", { roof: "roof", lip: 0.6 }); m.solid(step(0), 130); m.sign("LG", s * -25.4, 0, 126, s < 0 ? 0 : 180, 6, { ink: "#C2334D", glow: 2.6 }); if (m.lod < 2) { m.wall([-6, -17.3], [6, -17.3], 0, 4, "door", { v: 0 }); m.box(0, -20, 18, 5.6, 5.4, 6, STEEL, { under: WHITE }); }
}
export const lg1 = (m) => { put(m, -5770.9, 2369.5, 37.98, 54, 38); twin(m, -1); };
export function lg2(m) { put(m, -5666.7, 2424.4, 37.87, 54, 38); twin(m, 1); }
export function lghall(m) { put(m, -5722.9, 2402.2, 38.4, 64, 30); const r = [[-31.6, -10.8], [31.9, -10.8], [31.8, -0.9], [23, -0.9], [7.8, 17.2], [-8, 17.3], [-22.9, 2.3], [-31.6, -0.7]]; m.ring(r, -3, 11, "ifcGate"); m.cap(r, 11, "hyunSky"); m.solid(r, 11); if (!m.lod) m.pool(0, 21, 14, 0.7); }
