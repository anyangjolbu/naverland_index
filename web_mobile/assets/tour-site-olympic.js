// 올림픽공원: 날개 지붕의 세계평화의문과 열주탈, 만국기 광장, 소용돌이 지붕의 KSPO돔, 흰 원통의 티켓링크 라이브 아레나, 수영장, 우리금융아트홀, 올림픽홀
// 자리와 크기는 지도의 도형과 항공사진에서 재었고, 옆모습과 높이는 층수와 그림자로 어림했다.
import { circle, rect } from "./tour-mason.js?v=20261226inside11";
import { mass, sheet, STEEL, WHITE } from "./tour-site-kit.js?v=20261226inside11";
import { put } from "./tour-site-hanok.js?v=20261226inside11";
import { stairs } from "./tour-site-stone.js?v=20261226inside11";
import { MADE, paint } from "./tour-world.js?v=20261226inside11";

const CAST = paint("#BDB8AD", MADE.concrete), PALE = paint("#D6D4CC", MADE.stone), RIM = paint("#C9CECF", MADE.metal), TRUSS = paint("#EEF0EF", 0.05), FIRE = paint("#FF9B3A", 3.2), EMBER = paint("#FFD27A", 3.6);
const near = (m) => m.lod < 2, turn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * Math.PI * 2, i)), flat = (row) => row.slice(0, -1).map(([a, b]) => [a, b]), at = (r, t, h) => [Math.cos(t) * r, Math.sin(t) * r, h], on = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];

// ── 세계평화의문: 가운데가 갈라진 두 장의 날개 지붕을 네 기둥이 받치고, 처마 밑에는 사신도를 그렸다 ──
const HUES = ["#3B6466", "#37466B", "#8A4A3F", "#B89A5C", "#DAD6C8", "#4C6B58"].map((h) => paint(h, 0.16));
export function peacegate(m) {
  put(m, 10718.6, 1330.7, -70.48, 62, 38); const B = 18.6, T = 24, edge = (b) => 20.9 + 9.6 * (Math.abs(b) / B) ** 1.7, nb = m.lod > 1 ? 4 : m.lod ? 8 : 16, na = m.lod > 1 ? 2 : m.lod ? 5 : 10, a0 = 4.5;
  const belly = (t, b) => 15.4 + 7.5 * (1 - (1 - t) ** 2.3) + 0.5 * (b / B) ** 2, spot = (s, t, b, h) => [s * (a0 + (edge(b) - a0) * t), b, h];
  for (const s of [1, -1]) {
    const bs = Array.from({ length: nb + 1 }, (_, i) => -B + (2 * B * i) / nb), ts = Array.from({ length: na + 1 }, (_, i) => i / na), order = s > 0 ? bs : [...bs].reverse();
    // 처마 밑: 조각조각 다른 빛깔의 그림
    if (m.lod < 2) for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const [t0, t1, b0, b1] = [ts[i], ts[i + 1], bs[j], bs[j + 1]], flow = Math.sin(t0 * 6.2 + b0 * 0.33) + Math.cos(b0 * 0.21 - t0 * 4 + s) * 0.8, k = Math.floor((flow + 1.8) * 1.66 + (i % 3 === 0 ? 1 : 0)) % 6, q = [spot(s, t0, b0, belly(t0, b0)), spot(s, t0, b1, belly(t0, b1)), spot(s, t1, b1, belly(t1, b1)), spot(s, t1, b0, belly(t1, b0))]; m.plate(s > 0 ? q : q.reverse(), i === na - 1 ? HUES[4] : HUES[(k + 6) % 6]); }
    else m.plate((s > 0 ? [spot(s, 0, -B, 15.4), spot(s, 0, B, 15.4), spot(s, 1, B, 23), spot(s, 1, -B, 23)] : [spot(s, 0, B, 15.4), spot(s, 0, -B, 15.4), spot(s, 1, -B, 23), spot(s, 1, B, 23)]), HUES[0]);
    // 윗면과 가장자리
    const top = [[s * a0, -B], ...bs.map((b) => [s * edge(b), b]), [s * a0, B]], ring = s > 0 ? top : [...top].reverse(); m.cap(ring, T, "peaceRoof");
    sheet(m, [order.map((b) => spot(s, 1, b, belly(1, b))), order.map((b) => spot(s, 1, b, T))], "peaceStone"); m.wall([s * a0, s * B], [s * a0, -s * B], 15.9, T, "peaceStone");
    for (const e of [1, -1]) { const side = ts.map((t) => spot(s, t, e * B, belly(t, B))), up = ts.map((t) => spot(s, t, e * B, T)), row = (r) => (s * e > 0 ? [...r].reverse() : r); sheet(m, [row(side), row(up)], "peaceStone"); }
    // 기둥: 위로 갈수록 벌어져 처마에 닿는다
    for (const e of [1, -1]) { const b0 = e * 5.2, b1 = e * 12.8, lo = Math.min(b0, b1), hi = Math.max(b0, b1), R = (x0, x1, d) => { const p = [[s * x0, lo - d], [s * x1, lo - d], [s * x1, hi + d], [s * x0, hi + d]]; return s > 0 ? p : p.reverse(); }, low = R(5, 9.4, 0), high = R(5, 11.4, 0.7); m.ring(low, -2, 9.5, "peaceStone"); low.forEach((p, i) => { const q = low[(i + 1) % 4], r = high[(i + 1) % 4], w = high[i]; m.plate([[...p, 9.5], [...q, 9.5], [...r, 17.6], [...w, 17.6]], "peaceStone"); }); m.solid(low, 16); if (near(m)) m.box(s * 7.2, (lo + hi) / 2, 5.4, 8.6, -1, 0.5, "gidan"); }
  }
  for (const b of [-5.4, 9.6]) m.box(0, b, 9.2, 2.6, T - 2.4, T - 0.6, WHITE, { under: WHITE });
  if (near(m)) { // 꺼지지 않는 평화의 불
    const o = circle(0, 0, 3.4, 8), i = circle(0, 0, 2.7, 8); m.prism(o, -0.5, 1, "gidan", "gidan"); m.ring(i, 1, 1.9, "peaceRail"); m.ring([...i].reverse(), 1, 1.9, "peaceRail"); m.lathe(0, 0, [[0.5, 1], [0.12, 1.5], [0.16, 2], [0.42, 2.5], [0.36, 2.5], [0, 2.3]], paint("#4B4138", MADE.metal), { n: 10 });
    for (const [x, y, r, h] of [[0, 0, 0.34, 1.7], [0.12, 0.08, 0.22, 1.2], [-0.13, -0.05, 0.2, 1]]) m.lathe(x, y, [[r * 0.5, 2.4], [r, 2.4 + h * 0.28], [r * 0.6, 2.4 + h * 0.62], [0, 2.4 + h]], r > 0.3 ? FIRE : EMBER, { n: 7, smooth: true }); m.solid(o, 1.9);
  }
  if (!m.lod) { for (const s of [1, -1]) for (const e of [1, -1]) { m.pool(s * 14, e * 9, 13, 1.1); m.spot([s * 14, e * 16, 0.4], [s * 13, e * 7, 19], 0.9); } m.pool(0, 0, 9, 1.2); }
}

// ── 열주탈: 광장 양쪽에 둘씩 짝지어 선 돌기둥과 그 위의 탈 ──
const BLACKEN = paint("#3A3431"), BONE = paint("#CDBE9F", 0.12), HALO = paint("#FFE9C2", 2.2);
export function peacemasks(m) {
  put(m, 10718.6, 1330.7, -70.48, 80, 130); const g = m.base, one = (a, b, face) => { const h = m.foot(a, b); if (m.lod > 1) { m.box(a, b, 0.8, 0.8, h, h + 4.6, CAST); return; } m.lathe(a, b, [[0.62, h - 0.3], [0.62, h + 0.35], [0.44, h + 0.4], [0.42, h + 3], [0.72, h + 3.05], [0.72, h + 3.25], [0.4, h + 3.3]], CAST, { n: m.lod ? 7 : 12 }); if (!m.lod) m.lathe(a, b, [[0.7, h + 2.98], [0.74, h + 3.04]], HALO, { n: 12 });
    const s = face; m.box(a, b, 0.78, 1, h + 3.3, h + 4.7, BLACKEN, { roof: BLACKEN }); if (!m.lod) { const x = a + s * 0.42, plate = (b0, b1, h0, h1, skin) => { const p = [[x, b0, h + h0], [x, b1, h + h0], [x, b1, h + h1], [x, b0, h + h1]]; m.plate(s > 0 ? p : p.reverse(), skin); }; plate(b - 0.4, b + 0.4, 3.4, 4.6, BONE); const y = x; m.box(y, b - 0.18, 0.06, 0.2, h + 4.08, h + 4.16, BLACKEN); m.box(y, b + 0.18, 0.06, 0.2, h + 4.08, h + 4.16, BLACKEN); m.box(y + s * 0.05, b, 0.16, 0.13, h + 3.8, h + 4.12, BONE); m.box(y, b, 0.06, 0.34, h + 3.6, h + 3.68, paint("#8E3A2E")); m.pool(a, b, 5, 0.7); }
    const [x, y] = m.at([a, b]); m.posts.push([x, y, 0.62, h + g + 4.6]); };
  for (const [a, b0] of [[-38.6, 47.5], [28.4, 44]]) for (let k = 0; k < 6; k++) for (const d of [-1.3, 1.3]) { if (k === 5 && a > 0) continue; one(a, b0 + k * 19.6 + d, a < 0 ? 1 : -1); }
}

// ── 평화의 광장 끝의 조형물과 반원으로 늘어선 만국기 ──
const FLAGS = [["#C8372F", "#F2F0EA"], ["#2B4C9B", "#F2F0EA"], ["#2F7A4A", "#F0C93E"], ["#F2F0EA", "#C8372F"], ["#F0C93E", "#2B4C9B"], ["#6FA3CF", "#F2F0EA"], ["#1F1F22", "#C8372F"]].map((p) => p.map((h) => paint(h, 0.03)));
export function peaceflags(m) {
  put(m, 10856, 1380, 19.5, 100, 100); const n = m.lod > 1 ? 0 : m.lod ? 21 : 41;
  for (let i = 0; i < n; i++) { const t = (-86 + (172 * i) / (n - 1)) * (Math.PI / 180), a = Math.cos(t) * 41, b = Math.sin(t) * 41, h = m.foot(a, b), [u, v] = FLAGS[(i * 3) % 7]; m.rod([a, b, h], [a, b, h + 9], 0.07, STEEL, { sides: 4 }); const s = 1.05, y = h + 7.3; m.plate([[a, b, y], [a, b + s, y - 0.12], [a, b + s, y + 0.62], [a, b, y + 0.75]], u, { both: true }); m.plate([[a, b, y + 0.75], [a, b + s, y + 0.62], [a, b + s, y + 1.4], [a, b, y + 1.5]], v, { both: true }); m.plate([[a, b + s, y - 0.12], [a + 0.18, b + s * 2, y], [a + 0.18, b + s * 2, y + 1.45], [a, b + s, y + 1.4]], u, { both: true }); }
  const h = m.foot(0, 0); m.prism(circle(0, 0, 10, 24), h - 0.6, h + 0.35, "gidan", "gidan");
  for (const [s, w] of [[1, 2.6], [-1, 2.6]]) { const p = s > 0 ? rect(-1.4, 0.35, 1.4, 0.35 + w) : rect(-1.4, -0.35 - w, 1.4, -0.35); m.prism(p, h + 0.3, h + (s > 0 ? 13.4 : 12.6), PALE, PALE); m.solid(p, h + 12); } if (near(m)) { m.box(0, 0, 1.6, 0.7, h + 0.3, h + 4.2, PALE); m.box(0, 0, 1.6, 0.7, h + 8.8, h + 12, PALE); for (const [a, b] of [[-6.4, 3.4], [-6.4, -3.4]]) m.lathe(a, b, [[1.7, h + 0.35], [1.7, h + 0.7], [1.2, h + 1.6], [0, h + 1.95]], PALE, { n: 14, smooth: true }); }
}

// ── KSPO돔(체조경기장): 비스듬한 흰 살 열여섯 장이 소용돌이치며 감싼다 ──
export function kspodome(m) {
  put(m, 11780, 1433.1, 0, 172, 172); const K = 16, W = (Math.PI * 2) / K, N = [64, 32, 16][m.lod], H = 21, core = flat(turn(N, (t) => at(65, t))); m.bend(core, -4, 7, "domeHall", { closed: true }); m.bend(core, 7, H, "kspoGlass", { closed: true });
  // 지붕: 마루가 휘어 감기는 열여섯 장의 접힌 판
  const line = [[66, 0, H, 2.6], [48, 0.12, H + 5.4, 2.1], [31, 0.34, H + 8.8, 1.7], [17, 0.72, H + 10.8, 1.9], [6, 1.5, H + 12, 1], [0.6, 2.4, H + 13, 0]], rows = m.lod > 1 ? [line[0], line[2], line[5]] : line;
  for (let i = 0; i < K; i++) { const t0 = i * W, cols = m.lod ? 1 : 2, fold = rows.map(([r, w, h, d]) => Array.from({ length: cols + 1 }, (_, j) => at(r, t0 + (j / cols) * W + w, h + d * (1 - j / cols)))); sheet(m, fold, "kspoRoof"); if (near(m)) sheet(m, rows.map(([r, w, h, d]) => [at(r, t0 + W + w, h), at(r, t0 + W + w, h + d)]), "kspoRoof", { both: true }); }
  if (near(m)) m.lathe(0, 0, [[1.4, H + 12.4], [1.4, H + 14], [0, H + 14.6]], RIM, { n: 12 });
  // 바깥을 두른 살: 한 장마다 앞이 멀고 높고, 끝이 가깝고 낮다
  for (let i = 0; i < K; i++) { const t0 = i * W, n = m.lod > 1 ? 1 : m.lod ? 3 : 6, f = (k) => { const s = k / n, t = t0 + s * W; return { t, foot: 69 - s, r: 85 - 7 * s, h: H + 7 - 4.5 * s }; };
    for (let k = 0; k <= n; k++) { const { t, foot, r, h } = f(k), big = k === 0 || k === n; m.rod(at(foot, t, 0.4), at(r, t, h), big ? 0.42 : 0.24, TRUSS, { sides: 4 }); if (near(m)) m.rod(at(r, t, h), at(65.5, t, H + 1), big ? 0.34 : 0.2, TRUSS, { sides: 4 }); }
    for (let k = 0; k < n; k++) { const p = f(k), q = f(k + 1); for (const s of m.lod ? [0.35, 0.7, 1] : [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.93, 1]) { const g = (e) => at(e.foot + (e.r - e.foot) * s, e.t, 0.4 + (e.h - 0.4) * s); m.rod(g(p), g(q), s === 1 ? 0.38 : 0.13, TRUSS, { sides: s === 1 ? 4 : 3 }); } if (near(m)) for (const s of m.lod ? [0.5] : [0.25, 0.5, 0.75]) { const g = (e) => at(e.r + (65.5 - e.r) * s, e.t, e.h + (H + 1 - e.h) * s); m.rod(g(p), g(q), 0.13, TRUSS, { sides: 3 }); } }
    const p = f(0), e = f(n), skin = "kspoFin"; m.plate([at(p.foot, p.t, 0.4), at(e.foot, e.t, 0.4), at(p.foot + (p.r - p.foot) * 0.5, p.t, p.h * 0.5)], skin, { both: true }); if (!m.lod) m.line(at(p.r, p.t, p.h), at(e.r, e.t, e.h), "white", { width: 0.6, power: 0.9 }); }
  if (near(m)) { const t = -1.9, [a, b] = at(83, t); m.sign("KSPO DOME", a, b, 13, (t * 180) / Math.PI, 5, { ink: "#FFFFFF", glow: 3, most: 30 }); const d = at(70, t); m.box(d[0], d[1], 9, 34, 5.4, 6.2, WHITE, { turn: (t * 180) / Math.PI, under: WHITE }); }
  if (!m.lod) for (let i = 0; i < 16; i++) { const [a, b] = at(78, i * W); m.pool(a, b, 13, 0.7); } m.solid(core, H + 4);
}

// ── 티켓링크 라이브 아레나(핸드볼경기장): 유리를 두른 원통 위의 흰 막 지붕 ──
export function livearena(m) {
  put(m, 11684.3, 1228.6, 0, 104, 104); const N = [64, 32, 16][m.lod], H = 15, wall = flat(turn(N, (t) => at(46.5, t))), eave = turn(N, (t) => at(50, t, H)); m.bend(wall, -4, 5, "domeHall", { closed: true }); m.bend(wall, 5, H - 1, "olyGlass", { closed: true });
  sheet(m, [eave.map(([a, b]) => [a, b, H - 1.6]), eave.map(([a, b]) => [a, b, H + 1.2])], "arenaBand", { closed: true }); m.cap(flat(eave), H - 1.6, WHITE, { down: true, dim: 0.35 });
  const K = 16, W = (Math.PI * 2) / K; for (let i = 0; i < K; i++) { const c = m.lod ? 2 : 4, up = [[49.6, H + 1, 0], [36, H + 3.4, 1.1], [20, H + 6.4, 1.2], [5, H + 9.4, 0.6]]; sheet(m, up.map(([r, h, d]) => Array.from({ length: c + 1 }, (_, j) => at(r, (i + j / c) * W, h - d * Math.sin((j / c) * Math.PI)))), "arenaSkin"); if (near(m)) { m.rod(at(49.8, i * W, H + 1.2), at(5, i * W, H + 9.7), 0.22, RIM, { sides: 4 }); m.column(...on(48.6, i * W), 0.55, 0, H - 1.6, CAST); } }
  m.lathe(0, 0, [[5, H + 9.2], [5, H + 10], [2.4, H + 10.8], [2.4, H + 12], [0, H + 12.6]], RIM, { n: 16 });
  if (near(m)) { const t = 0.62, [a, b] = at(50.4, t); m.sign("TICKETLINK LIVE ARENA", a, b, H - 0.9, (t * 180) / Math.PI, 1.9, { ink: "#33383B", glow: 2.6, most: 30 }); }
  if (!m.lod) for (let i = 0; i < 12; i++) { const [a, b] = at(55, (i / 12) * Math.PI * 2); m.pool(a, b, 11, 0.8); } m.solid(wall, H + 6);
}

// ── 올림픽수영장: 둥근 흰 지붕을 푸른 천창이 가른다 ──
export function olympicpool(m) {
  put(m, 11707.7, 1626.2, 16.23, 126, 150); const N = [64, 32, 16][m.lod], H = 13, R = 62, wall = flat(turn(N, (t) => at(R - 1.5, t))); m.bend(wall, -4, 3.4, "gidan", { closed: true }); m.bend(wall, 3.4, H - 0.8, "poolWall", { closed: true });
  const lip = turn(N, (t) => at(R, t, H)); sheet(m, [lip.map(([a, b]) => [a, b, H - 1.6]), lip.map(([a, b]) => [a, b, H + 0.4])], WHITE, { closed: true }); m.cap(flat(lip), H - 1.6, WHITE, { down: true, dim: 0.35 });
  // 지붕은 천창 쪽으로 높아진다
  const n = m.lod > 1 ? 6 : m.lod ? 12 : 24, rise = (a) => H + 0.4 + 11 * (1 - (Math.abs(a) / R) ** 1.6), xs = m.lod > 1 ? [8, 35, R] : [8, 16, 26, 36, 46, 55, R]; for (const s of [1, -1]) sheet(m, xs.map((a) => { const b = Math.sqrt(Math.max(0, R * R - a * a)); return Array.from({ length: n + 1 }, (_, j) => { const y = -b + (2 * b * j) / n; return [s * a, s * y, H + 0.4 + (rise(a) - H - 0.4) * (1 - (Math.abs(y) / (b || 1)) ** 6)]; }); }).reverse(), "poolRoof");
  const top = rise(8); for (const s of [1, -1]) { m.box(s * 8, 0, 1.2, 118, top - 4, top + 1.6, WHITE); m.box(s * 5.8, 0, 3.6, 116, top - 1, top + 0.4, WHITE); } const sky = [[-4, top + 0.6], [-2.4, top + 1.9], [0, top + 2.4], [2.4, top + 1.9], [4, top + 0.6]]; sheet(m, sky.map(([a, h]) => [-54, -18, 18, 54].map((b) => [a, b, h])).reverse(), "poolSky");
  for (const s of [1, -1]) { m.box(0, s * 56.5, 50, 10, H - 1.6, H + 5.2, WHITE, { roof: "poolRoof", under: WHITE }); m.wall(...(s > 0 ? [[23, 61.7], [-23, 61.7]] : [[-23, -61.7], [23, -61.7]]), H - 0.6, H + 4.2, "olyGlass"); for (const a of [-12.2, 12.2]) { m.box(a, s * 68, 4.4, 12, -2, 4.6, CAST); m.solid(rect(a - 2.2, s * 68 - 6, a + 2.2, s * 68 + 6), 4.6); } m.prism(rect(-10, s > 0 ? 59 : -66, 10, s > 0 ? 66 : -59), -3, 3.6, "gidan", "paving"); if (near(m)) { stairs(m, -9.6, 9.6, s * 66, s * 74, 3.6, { cheek: 0, step: m.lod ? 1.2 : 0.36 }); m.sign("올림픽수영장", 0, s * 61.9, H + 5.5, s > 0 ? 90 : 270, 3.4, { ink: "#2B4C73", glow: 1.8, most: 24 }); } }
  if (near(m)) for (let i = 0; i < 40; i++) { const t = ((i + 0.5) / 40) * Math.PI * 2; if (Math.abs(Math.cos(t)) < 0.24) continue; m.column(...on(R - 0.6, t), 0.4, 0, H - 1.6, CAST); } if (!m.lod) for (let i = 0; i < 10; i++) { const [a, b] = at(67, (i / 10) * Math.PI * 2); m.pool(a, b, 11, 0.7); } m.solid(wall, H + 6);
}

// ── 우리금융아트홀(역도경기장): 흰 틀을 두른 네모난 극장 ──
export function wooriart(m) {
  put(m, 11569.1, 1158, -79.67, 82, 62); const H = 21, body = [[-36, -28], [36, -28], [36, 28], [-36, 28]], out = [[36.5, -30], [40, -24.5], [40, 24.5], [36, 30], [-34, 30], [-40, 24], [-40, -24.5], [-36, -30]]; mass(m, body, -4, 7, "domeHall", { roof: null }); mass(m, out, 7, H, "wooriSkin", { roof: "deckRoof", under: WHITE, holes: near(m) ? { 3: [[8, 62, 9, 18, 1.6, "olyGlass"]] } : {} }); plantLite(m, H);
  if (near(m)) { for (let i = 0; i < 8; i++) m.column(-31 + i * 9, 29, 0.4, 0, 7, WHITE); m.sign("우리금융아트홀", 12, 30.2, 18.4, 90, 2.4, { ink: "#1F5DA8", glow: 2.4, most: 30 }); m.box(0, 33, 40, 7, 5.6, 6.2, WHITE, { under: WHITE }); for (const a of [-17, 17]) m.column(a, 35.6, 0.24, 0, 5.6, STEEL); }
  if (!m.lod) for (let i = 0; i < 5; i++) m.pool(-28 + i * 14, 34, 10, 0.9); m.solid(out, H);
}
const plantLite = (m, h) => { if (near(m)) { m.box(4, 0, 34, 30, h - 0.5, h + 3, "louver", { roof: "roof" }); m.box(-24, 8, 12, 16, h - 0.5, h + 2.4, WHITE, { roof: WHITE }); } };

// ── 올림픽홀: 낮고 둥근 흰 지붕, 앞에는 콩팥 모양 차양 ──
export function olympichall(m) {
  put(m, 11790.5, 933.4, 53.28, 80, 80); const N = [64, 32, 16][m.lod], R = 38, H = 15, wall = flat(turn(N, (t) => at(R - 1, t))); m.bend(wall, -4, 4.8, "domeHall", { closed: true }); m.bend(wall, 4.8, H, "hallSkin", { closed: true });
  // 양쪽이 렌즈처럼 접혀 내려간 얕은 지붕
  const k = m.lod > 1 ? 2 : 5, up = (r, t) => H + 3.4 * (1 - (r / R) ** 2) - 2.6 * Math.max(0, (Math.abs(Math.cos(t)) * r) / R - 0.72) * 3.2; sheet(m, Array.from({ length: k + 1 }, (_, i) => { const r = R * (1 - i / k) + 0.05; return turn(N, (t) => at(r, t, up(r, t))); }), "olyRoof", { closed: true }); m.lathe(0, 0, [[7, H + 2.6], [7, H + 3.7], [6.4, H + 3.7], [6.4, H + 3.3]], WHITE, { n: 24 }); if (near(m)) m.cap(circle(0, 0, 6.5, 24), H + 3.45, CAST);
  // 차양: 원의 바깥을 감싸 도는 두툼한 판
  const arc = (r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = from + ((to - from) * i) / n, w = Math.sin((i / n) * Math.PI) ** 0.55; return [t, w]; }), n = m.lod ? 10 : 20, rim = arc(0, 2.5, 4.35, n), outer = rim.map(([t, w]) => at(R + 1 + 15 * w, t)), inner = rim.map(([t]) => at(R - 0.4, t)), pad = [...outer.map(([a, b]) => [a, b]), ...inner.slice(1, -1).reverse().map(([a, b]) => [a, b])]; m.prism(pad, 5.4, 7.2, WHITE, "olyRoof", { under: WHITE });
  if (near(m)) { for (let i = 3; i < n - 2; i += m.lod ? 2 : 3) { const [t, w] = rim[i]; m.column(...on(R - 2 + 15 * w, t), 0.3, 0, 5.4, STEEL); } const t = 3.42, [a, b] = at(R + 16.2, t); m.sign("OLYMPIC HALL", a, b, 6.3, (t * 180) / Math.PI, 1.2, { ink: "#2F3437", glow: 2.6, most: 16 }); }
  if (!m.lod) for (let i = 0; i < 5; i++) { const [a, b] = at(R + 9, 2.7 + i * 0.36); m.pool(a, b, 9, 1); } m.solid(wall, H + 3);
}
