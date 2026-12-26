// 궁궐과 성문을 짓는 꼴: 휘어진 기와지붕, 서까래와 공포와 단청, 기둥과 문살, 돌 기단과 난간, 무지개문이 난 돌 축대, 기와 얹은 담장.
// 집은 지금 자리(frame)의 한가운데에 선다. a는 긴 쪽, -b가 앞이다. 치수는 모두 m.
import { arc, rect } from "./tour-mason.js?v=20261227bangbae3";
import { inset, long, mix, out, sheet, shift } from "./tour-site-kit.js?v=20261227bangbae3";
import { MADE, paint } from "./tour-world.js?v=20261227bangbae3";

export const LIME = paint("#D8D5CB", MADE.stone), TILES = paint("#474C50"), RED = paint("#662A20", 0.09), PINE = paint("#33604A"), GRANITE = paint("#CBC3B4", MADE.stone), WOOD = paint("#6B4A35"), SOOT = paint("#1D1B1A");
const SIDES = [(s, o) => [s, -o], (s, o) => [o, s], (s, o) => [-s, o], (s, o) => [-o, -s]]; // 앞, 오른쪽, 뒤, 왼쪽: 벽을 따라 s, 바깥으로 o
const sag = (t) => t * (0.62 + 0.38 * t); // 지붕의 옆모습: 처마 쪽은 눕고 용마루 쪽은 선다
const spread = (n) => Array.from({ length: n + 1 }, (_, i) => { const x = (2 * i) / n - 1; return Math.sign(x) * (1 - (1 - Math.abs(x)) ** 1.6); }); // 귀퉁이로 갈수록 촘촘하게
const curl = (u) => Math.abs(u) ** 3.4;

// 네 면을 두른 띠. rings [[폭, 깊이, 높이, 귀가 들린 높이, 귀가 뻗은 길이], ...]를 아래에서 위로. 안에서 바깥으로 적으면 밑에서 올려다본 쪽이 된다
function around(m, rings, skin, { n = 12, dim = 0, sides = [0, 1, 2, 3], whole = false } = {}) {
  const us = spread(n);
  for (const k of sides) {
    const half = (r) => (k % 2 ? r[1] : r[0]) / 2, off = (r) => (k % 2 ? r[0] : r[1]) / 2;
    const rows = rings.map((r) => us.map((u) => [...SIDES[k](u * half(r) + Math.sign(u) * (r[4] || 0) * curl(u), off(r) + (r[4] || 0) * curl(u)), r[2] + (r[3] || 0) * curl(u)]));
    sheet(m, rows, skin, { dim, whole, units: (i, j) => us[j] * half(rings[i]) });
  }
}

// 지붕마루: 줄 pts [[a, b, 높이], ...]를 따라 얹은 띠
export function ridge(m, pts, wide, tall, skin, top = skin) {
  const at = (i, side, h) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], [x, y] = out(p, q, (wide / 2) * side); return [pts[i][0] + x, pts[i][1] + y, pts[i][2] + h]; };
  const row = (side, h) => pts.map((_, i) => at(i, side, h)), e = pts.length - 1;
  sheet(m, [row(1, -0.15), row(1, tall)], skin); sheet(m, [row(-1, -0.15).reverse(), row(-1, tall).reverse()], skin); sheet(m, [row(1, tall), row(-1, tall)], top);
  if (!m.lod) { m.plate([at(e, 1, -0.15), at(e, -1, -0.15), at(e, -1, tall), at(e, 1, tall)], skin); m.plate([at(0, -1, -0.15), at(0, 1, -0.15), at(0, 1, tall), at(0, -1, tall)], skin); }
}

// 몸채: 기둥과 문짝, 그 위의 창방
function body(m, w, d, nx, ny, low, high, { door = "danDoor", open = false, beam = 0.75, r = 0.26, plain = false, column = plain ? WOOD : RED, faces = {} }) {
  const ring = rect(-w / 2, -d / 2, w / 2, d / 2), count = [nx, ny, nx, ny];
  if (m.lod > 1) { m.ring(ring, low, high, door === "danDoor" ? "danDoor" : door); return; }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], n = count[i], skin = i in faces ? faces[i] : open ? null : door, l = long(a, b);
    if (skin) for (let k = 0; k < (m.lod ? 1 : n); k++) { const p = mix(a, b, m.lod ? 0 : k / n), q = mix(a, b, m.lod ? 1 : (k + 1) / n); m.wall(p, q, low, high - beam, skin, { blank: true }); }
    for (let k = 0; k < (m.lod ? 1 : n); k++) m.wall(shift(mix(a, b, m.lod ? 0 : k / n), out(a, b, 0.12)), shift(mix(a, b, m.lod ? 1 : (k + 1) / n), out(a, b, 0.12)), high - beam, high, plain ? "hanokWood" : "danBeam", { blank: true });
    if (!m.lod) for (let k = 0; k < n; k++) { const p = mix(a, b, k / n); m.lathe(p[0], p[1], [[r, low], [r * 0.94, high - 0.1]], column, { n: 8, smooth: true }); }
    if (open && !m.lod && l) m.wall(b, a, high - beam, high, plain ? "hanokWood" : "danBeam", { blank: true, dim: 0.3 });
  });
}

// 큰 집의 공포: 기둥머리에서 층층이 내민 살미와 가로 첨차. 밑에서 올려다볼 때 보이는 면만 놓는다
const TIP = paint("#CFC29C", 0.22), ARM = paint("#3D7258", 0.28), TONGUE = paint("#2C5A52", 0.2);
function clusters(m, w, d, high, tall, step, P = 1.5) {
  for (let k = 0; k < 4; k++) {
    const half = (k % 2 ? d : w) / 2, off = (k % 2 ? w : d) / 2 + 0.1, n = Math.floor(half / P + 0.5), quad = (skin, ...pts) => m.plate(pts.map(([s, o, h]) => [...SIDES[k](s, o), h]), skin);
    for (let i = -n; i < n; i++) for (let t = 0; t < 3; t++) {
      const s = (i + 0.5) * P, from = off + (step * t) / 3 - 0.05, to = off + (step * (t + 1)) / 3 + 0.34, lo = high + (tall * (t + 0.34)) / 3, hi = lo + tall * 0.17, a = 0.075, e = P * (0.2 + 0.1 * t), o = off + (step * (t + 0.8)) / 3, tip = lo - tall * 0.05;
      quad(TONGUE, [s - a, from, lo], [s - a, to, tip], [s - a, to, hi - 0.03], [s - a, from, hi]); quad(TONGUE, [s + a, to, tip], [s + a, from, lo], [s + a, from, hi], [s + a, to, hi - 0.03]); quad(TIP, [s - a, to, tip], [s + a, to, tip], [s + a, to, hi - 0.03], [s - a, to, hi - 0.03]); quad(TONGUE, [s - a, from, lo], [s + a, from, lo], [s + a, to, tip], [s - a, to, tip]);
      quad(ARM, [s - e, o, lo + 0.04], [s + e, o, lo + 0.04], [s + e, o, hi + 0.05], [s - e, o, hi + 0.05]); quad(ARM, [s - e, o - 0.14, lo + 0.04], [s + e, o - 0.14, lo + 0.04], [s + e, o, lo + 0.04], [s - e, o, lo + 0.04]);
    }
  }
}

// 처마 밑: 공포와 서까래, 막새. 처마 끝의 [폭, 깊이, 높이]를 돌려준다
function eaves(m, w, d, high, { bracket, eave, lift, bow, n, plain = false }) {
  const step = eave * 0.3, top = high + bracket, W = w + eave * 2, D = d + eave * 2, edge = top - eave * 0.7 * 0.16, thick = m.lod ? 0.45 : 0.34;
  if (m.lod < 2) {
    if (bracket > 0.05) around(m, [[w + 0.2, d + 0.2, high], [w + step * 2, d + step * 2, top + 0.1]], "gongpo", { n: 2, whole: true });
    if (!m.lod && bracket >= 0.9) clusters(m, w, d, high, bracket, step);
    around(m, [[w + step * 2 - 0.1, d + step * 2 - 0.1, top], [W - 0.12, D - 0.12, edge, lift, bow]], plain ? "rafterWood" : "rafter", { n, dim: 0.12 });
  }
  around(m, [[W - 0.12, D - 0.12, edge, lift, bow], [W, D, edge + thick, lift, bow]], "makse", { n });
  return [W, D, edge + thick];
}

// 귀마루를 따라가는 줄: 지붕 한 면의 모서리 [폭/2, 깊이/2, 높이, 들림, 뻗음] 목록에서
const hip = (rings, sa, sb) => rings.map(([w, d, h, lift = 0, bow = 0]) => [sa * (w / 2 + bow), sb * (d / 2 + bow), h + lift]);

function finial(m, a, b, h, big, turn) { // 취두: 용마루 끝에서 치켜든 새머리
  const s = Math.sign(turn) || 1;
  m.plate([[a - s * big * 0.5, b - 0.16, h], [a + s * big * 0.4, b - 0.16, h], [a + s * big * 0.55, b - 0.16, h + big * 0.9], [a + s * big * 0.1, b - 0.16, h + big * 1.5], [a - s * big * 0.25, b - 0.16, h + big * 0.8]], TILES, { both: true });
  m.box(a, b, big * 0.85, 0.42, h, h + big * 1.05, TILES);
  if (big > 0.8) m.rod([a, b, h + big], [a + s * 0.1, b, h + big * 1.75], 0.09, TILES, { thin: 0.03, sides: 4 });
}

const figures = (m, line, count) => { // 잡상: 추녀마루에 줄지어 앉은 흙인형
  const a = line[line.length - 1], b = line[line.length - 2] || line[0], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
  for (let k = 0; k < count; k++) { const t = (0.35 + k * 0.42) / l; if (t > 0.95) break; const p = a.map((v, i) => v + (b[i] - v) * t); m.rod([p[0], p[1], p[2] + 0.2], [p[0], p[1], p[2] + 0.72], 0.13, TILES, { thin: 0.05, sides: 4 }); }
};

// 맨 위 지붕: 팔작(paljak), 우진각(ujin), 맞배(matbae)
function top(m, [W, D, E], { roof, rise, G, f, lift, bow, n, white, plainRidge, beasts, big, tile = "giwa" }) {
  const line = white ? LIME : "ridgeTile", wide = white ? 0.62 : 0.42, tall = white ? 0.8 : 0.55, H = (t) => E + rise * sag(t), N = m.lod > 1 ? 2 : m.lod ? 3 : 5;
  if (roof === "matbae") {
    const ts = Array.from({ length: N + 1 }, (_, i) => i / N), us = [-1, 0, 1];
    for (const s of [1, -1]) sheet(m, ts.map((t) => us.map((u) => [u * s * (W / 2), -s * (D / 2) * (1 - t), H(t)])), tile, { units: (i, j) => us[j] * (W / 2) });
    if (m.lod > 1) return;
    for (const s of [1, -1]) { m.plate([[s * (W / 2 - 0.35), -s * D / 2, E - 0.3], [s * (W / 2 - 0.35), s * D / 2, E - 0.3], ...ts.map((t) => [s * (W / 2 - 0.35), (s * D * (1 - t)) / 2, H(t)]), ...ts.slice(0, -1).reverse().map((t) => [s * (W / 2 - 0.35), (-s * D * (1 - t)) / 2, H(t)])], "danBoard"); }
    if (!plainRidge) ridge(m, us.map((u) => [u * (W / 2 - 0.1), 0, H(1) - 0.1]), wide, tall, line);
    if (!m.lod && !plainRidge) for (const sa of [1, -1]) for (const sb of [1, -1]) ridge(m, ts.filter((_, i) => i % 2 === 0 || i === N).reverse().map((t) => [sa * (W / 2 - 0.2), (sb * D * (1 - t)) / 2, H(t)]), 0.32, 0.26, line);
    return;
  }
  const hw = (t) => (t < f ? W / 2 - ((W / 2 - G) * t) / f : G), low = Array.from({ length: Math.max(2, Math.round(N * f)) + 1 }, (_, i, a) => (f * i) / Math.max(1, Math.max(2, Math.round(N * f)))), rings = low.map((t) => [hw(t) * 2, D * (1 - t), H(t), lift * (1 - t / f) ** 1.5, bow * (1 - t / f) ** 1.5]);
  around(m, rings, tile, { n });
  const crest = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((u) => [u * G, 0, H(1) + (roof === "ujin" ? 0 : 0.35) * Math.abs(u) ** 2.4 - 0.1]);
  if (roof !== "ujin" && f < 1) {
    const hi = Array.from({ length: Math.max(2, N - low.length + 2) + 1 }, (_, i, a) => f + ((1 - f) * i) / Math.max(2, N - low.length + 2)), us = spread(m.lod ? 4 : 8), end = (t, u) => 0.35 * ((t - f) / (1 - f)) * Math.abs(u) ** 2.4;
    for (const s of [1, -1]) sheet(m, hi.map((t) => us.map((u) => [u * s * G, (-s * D * (1 - t)) / 2, H(t) + end(t, u)])), tile, { units: (i, j) => us[j] * G });
    for (const s of [1, -1]) { const x = s * (G - 0.45); m.plate([...hi.map((t) => [x, (s * D * (1 - t)) / 2, H(t) - 0.02]), ...hi.slice(0, -1).reverse().map((t) => [x, (-s * D * (1 - t)) / 2, H(t) - 0.02])], "danBoard"); if (!m.lod) sheet(m, [hi.map((t) => [s * G, (s * D * (1 - t)) / 2, H(t) - 0.42]), hi.map((t) => [s * G, (s * D * (1 - t)) / 2, H(t) + 0.05])], RED, { both: true }), sheet(m, [hi.map((t) => [s * G, (-s * D * (1 - t)) / 2, H(t) - 0.42]), hi.map((t) => [s * G, (-s * D * (1 - t)) / 2, H(t) + 0.05])], RED, { both: true }); }
    if (m.lod < 2) for (const sa of [1, -1]) for (const sb of [1, -1]) ridge(m, [...hi].reverse().map((t) => [sa * (G - 0.1), (sb * D * (1 - t)) / 2, H(t) + end(t, 1)]), wide * 0.75, tall * 0.62, line);
  }
  if (m.lod > 1) return;
  if (!plainRidge) ridge(m, crest, wide, tall, line);
  for (const sa of [1, -1]) for (const sb of [1, -1]) { const path = hip(rings, sa, sb).reverse(); ridge(m, path, wide * 0.7, tall * 0.55, line); if (!m.lod && beasts) figures(m, path, beasts); }
  if (!m.lod && !plainRidge) for (const s of [1, -1]) finial(m, s * (G - 0.1), 0, H(1) + 0.15, big, s);
}

// 집 한 채
//   w, d 몸채, nx, ny 칸, foot 기단, tall 기둥, bracket 공포, eave 처마가 나온 길이, rise 용마루까지, G 용마루 길이의 반, f 합각이 시작하는 높이(0~1), lift 귀가 들린 높이
//   white 양성바름, open 벽 없는 누각, upper 위층 { w, d, tall }, title 현판, steps 계단이 놓이는 쪽, climb 기단에 걸어 올라선다(안에 들어가는 집)
export function hall(m, o) {
  const { w, d, nx = 5, ny = 3, foot = 0.8, tall = 3.6, bracket = 0.5, eave = 1.9, roof = "paljak", white = false, open = false, upper = null, beasts = 0, title = null, ink = "#E9E2CF", tablet = null, hang = [0, 0, 0.92], steps = [0], apron = 1.1, plinth = "gidan", deep = 2.5, plainRidge = false, wash = false, tile = "giwa", climb = false } = o;
  const n = m.lod > 1 ? 4 : m.lod ? 6 : o.n || (w > 16 ? 14 : 10), lift = o.lift ?? Math.min(1.1, 0.35 + w * 0.02), bow = lift * 0.55, W0 = w + eave * 2, D0 = d + eave * 2;
  if (foot > 0.01) {
    const base = rect(-w / 2 - apron, -d / 2 - apron, w / 2 + apron, d / 2 + apron); m.ring(base, -deep, foot, plinth); m.cap(base, foot, "paving"); if (climb) base.forEach((p, i) => m.fence(p, base[(i + 1) % 4], -99, foot)); else m.solid(base, foot); m.deck(base, foot);
    if (!m.lod) for (const k of steps) for (let i = 1; i * 0.3 < foot; i++) { const off = (k % 2 ? w : d) / 2 + apron + (i - 0.5) * 0.36, [a, b] = SIDES[k](0, off), wide = Math.min(6, (k % 2 ? d : w) * 0.4); m.box(a, b, k % 2 ? 0.36 : wide, k % 2 ? wide : 0.36, -0.5, foot - i * 0.3, GRANITE); if (climb) { const p = (k % 2 ? 0.36 : wide) / 2, q = (k % 2 ? wide : 0.36) / 2; m.deck(rect(a - p, b - q, a + p, b + q), foot - i * 0.3); } }
  }
  body(m, w, d, nx, ny, foot, foot + tall, o);
  if (!open) m.solid(rect(-w / 2, -d / 2, w / 2, d / 2), foot + tall + 3);
  let edge = eaves(m, w, d, foot + tall, { bracket, eave, lift, bow, n, plain: o.plain }), W = w, D = d, high = foot + tall;
  if (upper) {
    const { w: uw = w * 0.8, d: ud = d * 0.72, tall: ut = 2.2, door = "danSash", eave: ue = eave, bracket: ub = bracket } = upper, up = edge[2] + ((D0 - ud) / 2) * 0.42;
    const ts = m.lod ? [0, 1] : [0, 0.33, 0.66, 1], rings = ts.map((t) => [W0 + (uw + 0.5 - W0) * t, D0 + (ud + 0.5 - D0) * t, edge[2] + (up - edge[2]) * (t * (0.8 + 0.2 * t)), lift * (1 - t) ** 1.5, bow * (1 - t) ** 1.5]);
    around(m, rings, tile, { n });
    if (m.lod < 2) { const line = white ? LIME : "ridgeTile"; for (const sa of [1, -1]) for (const sb of [1, -1]) { const path = hip(rings, sa, sb).reverse(); ridge(m, path, white ? 0.44 : 0.3, white ? 0.44 : 0.3, line); if (!m.lod && beasts) figures(m, path, beasts); } around(m, [[uw + 1, ud + 1, up - 0.25], [uw + 0.7, ud + 0.7, up + 0.3], [uw + 0.1, ud + 0.1, up + 0.34]], line, { n: 2 }); }
    body(m, uw, ud, upper.nx || nx, upper.ny || ny, up, up + ut, { ...o, door, open: false, beam: 0.6, r: 0.22, faces: {} });
    edge = eaves(m, uw, ud, up + ut, { bracket: ub, eave: ue, lift, bow, n, plain: o.plain }); [W, D, high] = [uw, ud, up + ut];
  }
  const rise = o.rise ?? edge[1] * 0.33, G = o.G ?? (roof === "ujin" ? edge[0] / 2 - edge[1] * 0.3 : edge[0] / 2 - edge[1] * 0.24), f = roof === "ujin" ? 1 : o.f ?? 0.42;
  top(m, edge, { roof, rise, G, f, lift, bow, n, white, plainRidge, beasts, big: o.big ?? (white ? 1.15 : 0.7), tile });
  if (tablet) { // 세로 현판: 글자를 위에서 아래로
    const off = D / 2 + 0.7 + (bracket >= 0.9 ? eave * 0.3 : 0) + hang[0], n = tablet.length, one = hang[2], h = high - 0.9 + hang[1], t = one * n + 0.5; if (m.lod < 2) m.plate([[-0.8, -off, h], [0.8, -off, h], [0.8, -off - 0.5, h + t], [-0.8, -off - 0.5, h + t]], paint(o.board || "#15171A"));
    tablet.forEach((c, i) => m.sign(c, 0, -off - 0.15 - (0.5 * (n - 1 - i + 0.3)) / n, h + 0.28 + one * (n - 1 - i), 270, one * 0.8, { most: 1.3, ink, glow: 0.4, out: 0.1 }));
  }
  if (title) { const h = o.titleAt ?? high - 0.55, off = D / 2 + 0.7 + (bracket >= 0.9 ? eave * 0.3 : 0), wide = o.titleWide || 3.4, high2 = wide * 0.42; if (m.lod < 2) m.plate([[-wide / 2, -off, h], [wide / 2, -off, h], [wide / 2, -off - 0.35, h + high2], [-wide / 2, -off - 0.35, h + high2]], paint(o.board || "#15171A")); m.sign(title, 0, -off - 0.18, h + high2 * 0.2, 270, high2 * 0.6, { most: wide * 0.86, ink, glow: 0.4, out: 0.1 }); }
  if (wash && !m.lod) for (let k = 0; k < 4; k++) { const half = (k % 2 ? d : w) / 2, off = (k % 2 ? w : d) / 2 + 0.4; m.wash(SIDES[k](-half, off), SIDES[k](half, off), foot, foot + tall + 1.6, "warm", { power: 0.42 }); }
  return { eave: edge, high: edge[2] + rise };
}

// 줄행랑: 긴 쪽 w, 깊이 d의 맞배지붕. inner(0 앞, 2 뒤)쪽은 기둥만 서고 나머지는 벽이다
export function row(m, w, d, { foot = 0.5, tall = 3, eave = 0.9, rise = d * 0.36, inner = null, wall = "palaceWall", bay = 3.6, plainRidge = false, roof = "matbae", door = "danSash" } = {}) {
  const n = Math.max(1, Math.round(w / bay)), ring = rect(-w / 2, -d / 2, w / 2, d / 2), W = w + (roof === "matbae" ? 0.8 : eave * 2), D = d + eave * 2, E = foot + tall, base = inset(ring, -0.4);
  if (m.lod < 2) { m.ring(base, -2, foot, "gidan"); m.cap(base, foot, "paving"); }
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], k = i % 2 ? 1 : n;
    if (i !== inner) { m.wall(a, b, foot - 0.3, foot + tall * 0.5, wall, { blank: true }); if (m.lod > 1) m.wall(a, b, foot + tall * 0.5, E, "danSash", { blank: true }); else for (let j = 0; j < (m.lod ? 1 : k); j++) m.wall(mix(a, b, m.lod ? 0 : j / k), mix(a, b, m.lod ? 1 : (j + 1) / k), foot + tall * 0.5, E, door, { blank: true }); return; }
    const back = out(a, b, -d + 0.35); m.wall(shift(a, back), shift(b, back), foot, E, "danLime", { dim: 0.3, blank: true });
    if (m.lod < 2) m.wall(a, b, E - 0.45, E, "danBeam", { blank: true });
    if (!m.lod) for (let j = 0; j <= k; j++) { const p = mix(a, b, j / k); m.lathe(p[0], p[1], [[0.19, foot], [0.18, E]], RED, { n: 6, smooth: true }); }
  });
  m.solid(inner === null ? ring : ring, E + 1);
  if (m.lod < 2) for (const s of [1, -1]) m.plate([[-s * W / 2, -s * D / 2, E - 0.12], [-s * W / 2, -s * (d / 2 - 0.1), E + 0.12], [s * W / 2, -s * (d / 2 - 0.1), E + 0.12], [s * W / 2, -s * D / 2, E - 0.12]], "rafter", { dim: 0.12 });
  for (const s of [1, -1]) m.wall([-s * W / 2, -s * D / 2], [s * W / 2, -s * D / 2], E - 0.12, E + 0.16, "makse", { blank: true });
  top(m, [W, D, E + 0.16], { roof, rise, G: W / 2 - D * 0.3, f: 1, lift: 0.2, bow: 0.1, n: 6, white: false, plainRidge, beasts: 0, big: 0.4 });
}

// 기와를 얹은 담장. pts는 세상의 자리(frame을 0, 0에 두고), 땅을 따라 오르내린다. gaps 비워 둘 토막의 번호
export function fence(m, pts, { high = 3.2, thick = 0.7, skin = "palaceWall", gaps = [], cope = true, closed = false } = {}) {
  const all = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i + 1 < all.length; i++) {
    if (gaps.includes(i)) continue;
    const l = long(all[i], all[i + 1]), parts = m.lod ? 1 : Math.max(1, Math.ceil(l / 40));
    for (let k = 0; k < parts; k++) {
      const a = mix(all[i], all[i + 1], k / parts), b = mix(all[i], all[i + 1], (k + 1) / parts), ha = m.foot(...a), hb = m.foot(...b), r = out(a, b, thick / 2), s = out(a, b, -thick / 2), e = out(a, b, thick / 2 + 0.45), q = out(a, b, -thick / 2 - 0.45), up = { lowB: hb - 1.2, highB: hb + high, blank: true };
      m.wall(shift(a, r), shift(b, r), ha - 1.2, ha + high, skin, up); m.wall(shift(b, s), shift(a, s), hb - 1.2, hb + high, skin, { ...up, lowB: ha - 1.2, highB: ha + high });
      if (cope && m.lod < 2) { const t = 0.62; m.plate([[...shift(a, e), ha + high], [...shift(b, e), hb + high], [...b, hb + high + t], [...a, ha + high + t]], "giwa"); m.plate([[...shift(b, q), hb + high], [...shift(a, q), ha + high], [...a, ha + high + t], [...b, hb + high + t]], "giwa"); m.plate([[...shift(a, e), ha + high], [...shift(a, q), ha + high], [...shift(b, q), hb + high], [...shift(b, e), hb + high]], TILES); if (!m.lod) ridge(m, [[...a, ha + high + t], [...b, hb + high + t]], 0.26, 0.2, "ridgeTile"); }
      else m.plate([[...shift(a, r), ha + high], [...shift(b, r), hb + high], [...shift(b, s), hb + high], [...shift(a, s), ha + high]], skin);
      if (!m.lod) m.fence(a, b, Math.min(ha, hb) - 1, Math.max(ha, hb) + high);
    }
  }
}

// 무지개문이 뚫린 돌 축대. arches [[가운데 a, 폭의 반, 아치가 시작하는 높이], ...]
export function bastion(m, w, d, h, list, skin, { under = "gateStone", trim = null } = {}) {
  const arches = [...list].sort((p, q) => p[0] - q[0]);
  const n = m.lod ? 6 : 14, w2 = w / 2, d2 = d / 2, curve = ([a, r, k]) => [[a - r, -1], ...arc(a, k, r, 180, 0, n), [a + r, -1]], line = [[-w2, -1], ...arches.flatMap(curve), [w2, -1], [w2, h], [-w2, h]];
  m.plate(line.map(([a, k]) => [a, -d2, k]), skin); m.plate([...line].reverse().map(([a, k]) => [a, d2, k]), skin);
  m.wall([w2, -d2], [w2, d2], -2, h, skin); m.wall([-w2, d2], [-w2, -d2], -2, h, skin); m.cap(rect(-w2, -d2, w2, d2), h, "paving");
  const cuts = [-w2, ...arches.flatMap(([a, r]) => [a - r, a + r]), w2]; for (let i = 0; i < cuts.length; i += 2) m.solid(rect(cuts[i], -d2, cuts[i + 1], d2), h);
  if (m.lod < 2) for (const t of arches) { const c = curve(t); sheet(m, [c.map(([a, k]) => [a, -d2, k]), c.map(([a, k]) => [a, d2, k])], under, { dim: 0.3 }); if (trim && !m.lod) for (const s of [1, -1]) { const q = [t[0], t[1] + 0.55, t[2]], o = curve(q); m.plate([...(s > 0 ? c : [...c].reverse()).map(([a, k]) => [a, -s * (d2 + 0.05), k]), ...(s > 0 ? [...o].reverse() : o).map(([a, k]) => [a, -s * (d2 + 0.05), k])], trim); } }
}

// 여장: 축대나 성벽 위의 낮은 담. line을 따라 바깥쪽 면이 선다
export function parapet(m, line, h, { tall = 1.3, thick = 0.6, skin = "brickWall", top = GRANITE, closed = false, flags = null } = {}) {
  const pts = closed ? [...line, line[0]] : line, hs = typeof h === "function" ? h : () => h, flat = typeof h !== "function";
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], [ha, hb] = [hs(i), hs(i + 1)], s = out(a, b, -thick), [c, d] = [shift(a, s), shift(b, s)];
    m.wall(a, b, ha, ha + tall, skin, flat ? {} : { lowB: hb, highB: hb + tall }); if (m.lod > 1) continue;
    m.wall(d, c, hb, hb + tall, skin, flat ? {} : { lowB: ha, highB: ha + tall }); m.plate([[...a, ha + tall], [...b, hb + tall], [...d, hb + tall], [...c, ha + tall]], top);
    if (flags && m.lod < 2) { const l = long(a, b), n = Math.max(1, Math.round(l / flags)); for (let k = 0; k < n; k++) { const o = out(a, b, 0.04), p = shift(mix(a, b, (k + 0.3) / n), o), q = shift(mix(a, b, (k + 0.7) / n), o); m.wall(p, q, ha + 0.22, ha + tall - 0.22, LIME); if (!m.lod) { const z = shift(mix(a, b, (k + 0.5) / n), out(a, b, 0.06)), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], disc = (r, f) => arc(0, 0, r, 0, 324, 9).map(([x, y]) => [z[0] + e[0] * x + (o[0] * f), z[1] + e[1] * x + (o[1] * f), ha + tall / 2 + y]); m.plate(disc(0.3, 0), TILES); m.plate(disc(0.2, 0.5), LIME); } } }
  }
}

// 성벽: 바깥 줄 outer와 안쪽 줄 inner(같은 개수, 바깥에서 볼 때 왼쪽에서 오른쪽으로) 사이를 돌로 채우고 여장을 두른다. h는 높이나 자리마다의 높이
export function rampart(m, outer, inner, h, { skin = "oldStone", crown = "brickWall", tall = 1.3, both = true, ends = true, walk = "paving", low = -2 } = {}) {
  const hs = typeof h === "function" ? h : () => h, n = outer.length - 1;
  for (let i = 0; i < n; i++) {
    m.wall(outer[i], outer[i + 1], low, hs(i), skin, { highB: hs(i + 1) }); m.wall(inner[i + 1], inner[i], low, hs(i + 1), skin, { highB: hs(i) });
    m.plate([[...outer[i], hs(i)], [...outer[i + 1], hs(i + 1)], [...inner[i + 1], hs(i + 1)], [...inner[i], hs(i)]], walk); m.solid([outer[i], outer[i + 1], inner[i + 1], inner[i]], Math.max(hs(i), hs(i + 1)) + (tall || 0));
  }
  if (ends) { m.wall(inner[0], outer[0], low, hs(0), skin); m.wall(outer[n], inner[n], low, hs(n), skin); }
  if (tall) { parapet(m, outer, h, { tall, skin: crown }); if (both) parapet(m, [...inner].reverse(), typeof h === "function" ? (i) => h(n - i) : h, { tall, skin: crown }); }
}

// 축대 옆에 붙은 돌계단. from은 축대의 끝, to는 땅에 닿는 끝(a쪽), b0에서 b1까지
export function flight(m, from, to, b0, b1, h, { skin = "gateStone", rail = 0.9, crown = "brickWall" } = {}) {
  const s = Math.sign(to - from), [p, q] = s > 0 ? [from, to] : [to, from], [hp, hq] = s > 0 ? [h, 0] : [0, h];
  m.plate([[p, b0, -1], [q, b0, -1], [q, b0, hq + rail], [p, b0, hp + rail]], skin); m.plate([[q, b1, -1], [p, b1, -1], [p, b1, hp + rail], [q, b1, hq + rail]], skin);
  const n = m.lod ? 1 : Math.max(2, Math.round(h / 0.36));
  if (n === 1) m.plate([[p, b0, hp], [q, b0, hq], [q, b1, hq], [p, b1, hp]], "gidan");
  else for (let k = 0; k < n; k++) { const x0 = from + ((to - from) * k) / n, x1 = from + ((to - from) * (k + 1)) / n, k0 = h * (1 - k / n), top = k0 - h / n; m.cap(rect(Math.min(x0, x1), b0, Math.max(x0, x1), b1), top, "gidan"); s > 0 ? m.wall([x0, b0], [x0, b1], top, k0, "gidan") : m.wall([x0, b1], [x0, b0], top, k0, "gidan"); }
  if (rail && m.lod < 2) for (const [b, d] of [[b0, 0.5], [b1, -0.5]]) { m.plate([[p, b, hp + rail], [q, b, hq + rail], [q, b + d, hq + rail], [p, b + d, hp + rail]], GRANITE, { both: true }); m.plate([[q, b + d, hq - 0.3], [p, b + d, hp - 0.3], [p, b + d, hp + rail], [q, b + d, hq + rail]], skin, { both: true }); }
  m.solid(rect(p, b0, q, b1), h * 0.7);
}

// 돌난간. ring을 따라 기둥을 every m마다 세운다. gaps [[변의 번호, 처음, 끝], ...]은 계단이 놓인 자리
export function balustrade(m, ring, h, { every = 2.4, tall = 1.05, gaps = [], skin = GRANITE } = {}) {
  if (m.lod) return;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = long(a, b), holes = gaps.filter((g) => g[0] === i), n = Math.max(1, Math.round(l / every)); let from = 0;
    const rail = (s, t) => { if (t - s > 0.3) { const p = mix(a, b, s / l), q = mix(a, b, t / l); m.rod([...p, h + tall * 0.78], [...q, h + tall * 0.78], 0.12, skin, { sides: 6 }); m.wall(p, q, h, h + 0.16, skin); } };
    for (const [, s, t] of holes) { rail(from, s); from = t; } rail(from, l);
    for (let k = 0; k < n; k++) { const s = (k / n) * l; if (holes.some(([, p, q]) => s > p + 0.1 && s < q - 0.1)) continue; const [x, y] = mix(a, b, s / l); m.box(x, y, 0.26, 0.26, h, h + tall * 0.9, skin); m.rod([x, y, h + tall * 0.9], [x, y, h + tall * 1.25], 0.13, skin, { thin: 0.05, sides: 5 }); }
  });
}

// 집의 자리: 세상의 (x, y)에 deg도 돌려 놓고, 바닥은 네 귀퉁이 땅 높이의 가운데로
export function put(m, x, y, deg, w = 0, d = 0, up = 0) {
  const t = (deg * Math.PI) / 180, seed = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
  m.frame(x, y, Math.cos(t), Math.sin(t), 0, seed);
  m.base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].reduce((s, [p, q]) => s + m.foot((p * w) / 2, (q * d) / 2) / 4, 0) + up;
}
// 처마 끝에서 잰 크기로 집과 줄행랑을 놓는다
export const house = (m, x, y, deg, W, D, o = {}) => { const { eave = Math.min(2.4, D * 0.13) } = o; put(m, x, y, deg, W, D); return hall(m, { ...o, eave, w: W - eave * 2, d: D - eave * 2 }); };
export const wing = (m, x, y, W, D, deg, inner = null, o = {}) => { const { eave = 0.9 } = o; put(m, x, y, deg, W, D); row(m, W - 0.8, D - eave * 2, { ...o, eave, inner }); };

// 땅을 따라 깐 마당. 지금 자리에서 [a0, b0]부터 [a1, b1]까지
export function court(m, a0, b0, a1, b1, skin, { step = 7, lift = 0.09 } = {}) {
  const nx = Math.max(1, Math.round((a1 - a0) / step / (m.lod ? 2 : 1))), ny = Math.max(1, Math.round((b1 - b0) / step / (m.lod ? 2 : 1)));
  sheet(m, Array.from({ length: ny + 1 }, (_, i) => Array.from({ length: nx + 1 }, (_, j) => { const p = [a0 + ((a1 - a0) * j) / nx, b0 + ((b1 - b0) * i) / ny]; return [...p, m.foot(...p) + lift]; })), skin);
}
