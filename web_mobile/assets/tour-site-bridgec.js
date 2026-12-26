// 3D 임장의 큰 건물: 한강 동쪽 다리들의 겉모양. 차가 달리는 판은 지도 자료가 깔고 여기서는 그 위와 아래에 덧붙인다(tour-bridge.js)
import { Bridge, CONCRETE, FOOTING, SHADE, SLAB, WATER } from "./tour-bridge.js?v=20261227mark12";
import { MADE, paint } from "./tour-world.js?v=20261227mark12";

const range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);
const near = (s, list) => Math.min(...list.map((p) => Math.abs(p - s)));
const thin = (b, list, k = 3) => (b.m.lod > 1 ? list.filter((_, i) => i % k === 0 || i === list.length - 1) : list); // 멀리서는 마디를 성기게

// 기둥마다 하나씩 박힌 물속 기초
function feet(b, list, spots, r, up, look = FOOTING) {
  if (b.m.lod > 1) return;
  for (const s of list) if (b.mine(s) && b.land(s) < WATER + 1) for (const o of spots(s)) b.m.column(s, o, r, WATER - 5, WATER + up, look, { n: b.m.lod ? 7 : 16 });
}

// 나란한 두 판 사이의 빈틈을 메우는 가운데 바닥(중앙분리대)
function median(b, from, to, look) {
  const gap = (s) => { const d = b.cut(s, [0]); for (let i = 0; i + 1 < d.length; i++) if (d[i + 1].lo - d[i].hi > 0.3 && d[i + 1].lo - d[i].hi < 14) return [d[i].hi, d[i + 1].lo, Math.min(d[i].top, d[i + 1].top)]; return null; };
  for (const [a, c] of b.steps(from, to, 20)) {
    const p = gap(a + 0.01), q = gap(c - 0.01);
    if (!p || !q) continue;
    b.quad([[a, p[0], p[2] - 0.04], [c, q[0], q[2] - 0.04], [c, q[1], q[2] - 0.04], [a, p[1], p[2] - 0.04]], [0, 0, 1], look, c - a, 8);
    b.quad([[a, p[1], p[2] - SLAB], [c, q[1], q[2] - SLAB], [c, q[0], q[2] - SLAB], [a, p[0], p[2] - SLAB]], [0, 0, -1], SHADE, c - a, 8);
    b.m.deck([[a, p[0]], [c, q[0]], [c, q[1]], [a, p[1]]], Math.min(p[2], q[2]) - 0.04);
  }
}

// 성수대교: 붉은 강철 트러스가 판 밑에서 교각마다 활처럼 깊어진다. 교각은 위로 벌어진 콘크리트에 둥근 창이 뚫렸다
export function seongsubridge(m) {
  const b = new Bridge(m, [3579.6, 3088], [3666.5, 3756], { wide: 24 }), red = paint("#A85A34", MADE.metal), dark = paint("#8C4A2C", MADE.metal), P = range(110, 590, 120), top = (s) => b.top(s, 14), nodes = thin(b, range(110 - 12 * 8.5714, 110 + 65 * 8.5714, 8.5714));
  const low = (s) => top(s) - SLAB - 5.4 - 5 * Math.max(0, 1 - near(s, P) / 48) ** 1.7, high = (s) => top(s) - SLAB - 0.55, side = (k) => (s) => (b.edge(s, 1, 13.5, 17) * (1 + k) + b.edge(s, -1, 13.5, 17) * (1 - k)) / 2 - k * 1.1;
  for (const k of m.lod > 1 ? [-1, 1] : [-1, -0.34, 0.34, 1]) if (Math.abs(k) === 1 || !m.lod) b.truss(0, 672, { list: nodes, o: side(k), low, high, kind: Math.abs(k) === 1 ? "warrenV" : "warren", chord: [0.75, 0.85], web: [0.6, 0.55], look: Math.abs(k) === 1 ? red : dark });
  if (!m.lod) { b.ties(nodes, side(-1), side(1), high, 0.45, 0.9, dark); b.ties(nodes, side(-1), side(1), low, 0.4, 0.5, dark); }
  b.fascia(0, b.long, -SLAB - 0.1, 0.05, red);
  for (const s of P) if (b.mine(s)) {
    const h0 = WATER + 0.8, h2 = low(s) - 0.4, h1 = h0 + (h2 - h0) * 0.62, w0 = 10.2, w2 = 14.6, w1 = w0 + (w2 - w0) * 0.62, hole = 2.8, mid = (side(-1)(s) + side(1)(s)) / 2;
    for (const k of [-1, 1]) b.taper([s, mid + (k * (hole + w0)) / 2, h0, 7.2, w0 - hole], [s, mid + (k * (hole + w1)) / 2, h1, 6.6, w1 - hole], CONCRETE);
    b.taper([s, mid, h1, 6.6, w1 * 2], [s, mid, h2, 6.4, w2 * 2], CONCRETE, { lid: true });
    m.box(s, mid, 6.5, hole * 2, h1 - 0.05, h1 + 0.02, CONCRETE, { under: SHADE });
    for (const k of [-1, 1]) for (const j of [-1, 1]) m.plate([[s + j * 3.4, mid + k * hole, h1], [s + j * 3.4, mid + k * (hole - 1.3), h1], [s + j * 3.4, mid + k * hole, h1 - 1.6]], CONCRETE, { both: true }); // 창의 둥근 어깨
    m.box(s, mid, 9.5, w0 * 2 + 2, WATER - 6, h0, FOOTING);
    if (!m.lod) for (const k of [-1, 1]) m.glow.sweep([[s - 3.6 * k, w0, h0], [s + 3.6 * k, w0, h0], [s + 3.2 * k, w2, h2], [s - 3.2 * k, w2, h2]].map(([p, o, h]) => [...m.at([p, mid + k * o]), h]), m.way([0, k]), "#FFA648", { power: 0.55 });
  }
  b.piers([3, 669], { n: 4, r: 1.5, spread: 0.76, cap: [1.8, 2.8, 0.9], under: 6, whole: true });
  for (const k of [-1, 1]) for (let i = 0; i + 1 < nodes.length && !m.lod; i++) if (b.mine((nodes[i] + nodes[i + 1]) / 2)) m.line([nodes[i], side(k)(nodes[i]) + k * 0.45, low(nodes[i])], [nodes[i + 1], side(k)(nodes[i + 1]) + k * 0.45, low(nodes[i + 1])], "#FFA648", { power: 0.45, size: 0.1, halo: 2.6 });
  b.lamps(0, b.long, { every: 34, tall: 10 });
}

// 올림픽대교: 기둥 네 개가 물에서 모여 올라 머리를 받친 주탑, 스물네 가닥의 케이블, 꼭대기의 성화 조형물
export function olympicbridge(m) {
  const b = new Bridge(m, [9400.7, 3451.7], [10059.8, 2640], { wide: 20 }), stone = paint("#B3ADA2", MADE.stone), steel = paint("#B9BEC0", MADE.metal), T = 500, top = (s) => b.top(s, 15), mid = (s) => (b.edge(s, 1, 13, 17) + b.edge(s, -1, 13, 17)) / 2;
  const list = [...range(8, 308, 50), 350, ...range(650, 1040, 48.75)];
  b.girder(0, b.long, { deep: (s) => (s > 345 && s < 655 ? 3.6 : 3), inset: 2.6, lean: 1.4, step: 10, each: false, look: CONCRETE });
  b.piers(list, { n: 2, r: 0, wide: 6, deep: 3.6, spread: 0.52, cap: null, under: 3, whole: true });
  for (const s of list) if (b.mine(s) && b.land(s) < WATER + 1) m.box(s, mid(s), 7, 26, WATER - 6, WATER + 0.7, FOOTING);
  const h = top(T), o = mid(T), neck = h + 46, brow = h + 63, water = WATER;
  if (b.mine(T)) {
    for (const i of [-1, 1]) for (const k of [-1, 1]) {
      const foot = [T + i * 16.7, o + k * 28, water - 5], tip = [T + i * 3.6, o + k * 3.9, neck + 3];
      b.rib([foot, tip], (n) => 4.6 - n * 0.5, (n) => 5 - n * 0.7, stone);
      b.stop(foot[0] - i * 1.5, foot[1] - k * 2, 6, 6, water + 9);
      m.box(foot[0], foot[1], 9, 9, water - 7, water + 0.8, FOOTING);
      if (!m.lod) { const at = (t, e) => [...m.at([foot[0] + (tip[0] - foot[0]) * t + e, foot[1] + (tip[1] - foot[1]) * t + k * 2.6]), foot[2] + (tip[2] - foot[2]) * t]; m.glow.sweep([at(0.12, -2.2 * k), at(0.12, 2.2 * k), at(1, 1.9 * k), at(1, -1.9 * k)], m.way([0, k]), "#E4ECFF", { power: 1 }); }
    }
    b.taper([T, o, neck - 5, 11.4, 11.8], [T, o, neck + 2, 12.4, 12.8], stone, { under: false });
    b.taper([T, o, neck + 2, 12.4, 12.8], [T, o, brow, 16.4, 16.8], stone, { lid: true });
    if (!m.lod) for (const k of [-1, 1]) { m.glow.sweep([[-6 * k, 6.4, neck + 2], [6 * k, 6.4, neck + 2], [8 * k, 8.4, brow], [-8 * k, 8.4, brow]].map(([p, q, z]) => [...m.at([T + p, o + k * q]), z]), m.way([0, k]), "#FFE9C2", { power: 1.1 }); m.box(T, o + k * 8.45, 5.4, 0.12, neck + 3, brow - 3, paint("#918B81", MADE.stone)); }
    // 성화: 둥글게 휘감아 오르는 쇠 띠들
    const n = m.lod > 1 ? 5 : m.lod ? 8 : 15, parts = m.lod ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i * Math.PI * 2 * 0.618), reach = 0.72 + 0.28 * ((i * 7) % 5) / 4, ring = Array.from({ length: parts + 1 }, (_, j) => { const t = j / parts, r = 5.4 * Math.sin(Math.PI * (0.2 + 0.78 * t)) * (0.75 + 0.25 * Math.sin(i * 2.3 + t * 7)), a = a0 + t * (1.5 + (i % 3) * 0.8); return [T + Math.cos(a) * r, o + Math.sin(a) * r, brow + 14.5 * t * reach]; });
      for (let j = 0; j < parts; j++) m.rod(ring[j], ring[j + 1], m.lod > 1 ? 0.3 : 0.17, steel, { sides: m.lod ? 3 : 4 });
    }
    m.lathe(T, o, [[5.8, brow], [5.8, brow + 0.7], [0.01, brow + 0.7]], steel, { n: 20 });
    if (!m.lod) { m.spot([T, o, brow + 5], "#FFB25A", { size: 9 }); for (const k of [-1, 1]) m.spot([T, o + k * 8, brow + 0.6], "red", { size: 1.4, blink: 2.2 }); }
  }
  for (const k of [-1, 1]) for (let i = 0; i < 12; i += m.lod > 1 ? 3 : 1) {
    const s = T + k * (38 + i * 9.6), foot = [s, mid(s), top(s) + 0.8], head = [T + k * 5.5, o, neck + 3.4 + i * 1.05];
    for (const y of m.lod ? [0] : [-0.5, 0.5]) {
      const at = (t) => foot.map((v, j) => v + (head[j] - v) * t + (j === 1 ? y : 0)), sleeve = 13 / Math.hypot(head[0] - foot[0], head[2] - foot[2]);
      b.cable(foot.map((v, j) => v + (j === 1 ? y : 0)), at(sleeve), 0.24, steel);
      for (let j = 0; j < 2; j++) b.cable(at(sleeve + ((1 - sleeve) * j) / 2), at(sleeve + ((1 - sleeve) * (j + 1)) / 2), 0.11);
    }
  }
  b.fascia(0, b.long, -SLAB, 0.95, CONCRETE);
  b.lamps(0, b.long, { every: 40, tall: 10 });
}

// 동호대교: 가운데에 지하철 3호선이 달리는 주황 트러스가 교각마다 봉우리를 세우고, 양옆 찻길은 푸른 거더가 받친다
export function donghobridge(m) {
  const b = new Bridge(m, [2057.5, 3936], [2678.5, 2802], { wide: 23, piers: false }), orange = paint("#C08038", MADE.metal), blue = paint("#5F8294", MADE.metal), rust = paint("#6B5A52", MADE.metal), S = [390, 870], peaks = range(470, 790, 80), rail = { kinds: [2], gap: 4 };
  b.own(262, 1090);
  const track = (s) => b.body(s, rail) || { lo: -4.6, hi: 4.6, top: b.top(s, 12) }, plane = (k) => (s) => { const t = track(s), road = b.cut(s, [0]).filter((d) => k * d.o > 0 && Math.abs(d.top - t.top) < 6), room = road.length ? Math.min(...road.map((d) => (k > 0 ? d.lo : -d.hi))) : 99; return k * Math.max(3.9, Math.min(k * (k > 0 ? t.hi : t.lo) + 0.75, room - 0.45)); };
  const low = (s) => track(s).top - 0.5, high = (s) => { const d = near(s, peaks), t = track(s).top; return s <= S[0] || s >= S[1] ? t - 0.4 : t + 8.4 + 5.6 * Math.max(0, Math.min(1, 1 - (d - 5) / 25)) ** 1.35; }, nodes = range(S[0], S[1], m.lod > 1 ? 20 : 10);
  for (const k of [-1, 1]) b.truss(S[0], S[1], { list: nodes, o: plane(k), low, high, kind: "warrenV", chord: [0.7, 0.8], web: [0.55, 0.6], look: orange });
  if (m.lod < 2) b.ties(nodes.slice(1, -1).filter((_, i) => !m.lod || i % 2 === 0), plane(-1), plane(1), high, 0.45, 0.5, orange);
  if (!m.lod) nodes.slice(1, -2).forEach((s, i) => { for (const k of [-1, 1]) b.bar([s, plane(k)(s), high(s)], [s + 10, plane(-k)(s + 10), high(s + 10)], 0.26, 0.26, orange); if (i % 1 === 0) b.bar([s, plane(-1)(s), high(s) - 1.7], [s, plane(1)(s), high(s) - 1.7], 0.3, 0.3, orange); });
  b.girder(262, 1090, { deep: 2.8, inset: 0.7, step: 10, look: blue, under: rust, kinds: [0] });
  b.girder(262, 1090, { deep: 3.4, inset: 0.6, step: 10, look: rust, under: rust, kinds: [2] });
  b.fascia(262, 1090, -SLAB, 0.1, blue);
  const list = [270, 310, 350, ...range(390, 870, 80), 910, 950, 990, 1030, 1070], o = (s) => { const d = b.bodies(s, { gap: 9 }).reduce((p, q) => (q.hi - q.lo > p.hi - p.lo ? q : p), { lo: -16, hi: 16 }); return [-0.41, -0.137, 0.137, 0.41].map((k) => (d.lo + d.hi) / 2 + k * (d.hi - d.lo)); };
  for (const s of list) if (b.mine(s)) {
    const spots = o(s).filter((v) => !b.blocked(s, v, b.top(s))), under = b.top(s, 12) - SLAB - 3.4;
    if (!spots.length || under - b.land(s) < 3) continue;
    for (const v of spots) { m.box(s, v, 3, 2.8, b.land(s, v) - 1.5, under - 2, CONCRETE); b.stop(s, v, 3, 2.8, under - 2); }
    m.box(s, (o(s)[0] + o(s)[3]) / 2, 3.4, o(s)[3] - o(s)[0] + 4.4, under - 2.2, under, CONCRETE, { under: SHADE });
    if (!m.lod && b.land(s) < WATER + 1) for (const [v, k] of [[spots[0], -1], [spots[spots.length - 1], 1]]) m.glow.sweep([[-1.5 * k, WATER + 1], [1.5 * k, WATER + 1], [1.5 * k, under - 2.2], [-1.5 * k, under - 2.2]].map(([p, h]) => [...m.at([s + p, v + k * 1.45]), h]), m.way([0, k]), "#FFB84A", { power: 0.7 });
  }
  feet(b, list, o, 2.9, 0.9);
  if (!m.lod) for (const [a, c] of b.steps(S[0], S[1], 10)) for (const k of [-1, 1]) m.line([a, plane(k)(a) + k * 0.4, high(a)], [c, plane(k)(c) + k * 0.4, high(c)], "#FFB84A", { power: 0.55, size: 0.11, halo: 2.8 });
  if (!m.lod) for (const [a] of b.steps(300, 1060, 9)) for (const k of [-1, 1]) m.spot([a, b.edge(a, k, 14, 19) + k * 0.2, b.top(a) - 0.5], "#4A78FF", { size: 2 });
  b.lamps(262, 1090, { every: 40, tall: 9 });
}

// 청담대교: 위는 찻길, 아래는 지하철 7호선. 굵은 콘크리트 교각에서 강철 팔이 V자로 벌어져 윗판을 받친다
export function cheongdambridge(m) {
  const b = new Bridge(m, [6106, 1944.7], [6360.7, 2640], { wide: 17 }), steel = paint("#67716F", MADE.metal), dim = paint("#4E5755", MADE.metal), V = range(68, 608, 90), rail = { kinds: [2], gap: 4 }, top = (s) => b.top(s, 15);
  const track = (s) => { const t = top(s), d = b.body(s, rail); return d && d.top < t - 5 && d.top > t - 15 ? d : { lo: -4.7, hi: 4.7, top: t - 9 }; }, at = (s) => { const d = track(s); return (d.lo + d.hi) / 2; };
  const deep = (s) => 2.8 + 1 * Math.max(0, 1 - Math.abs(near(s, V) - 11) / 10);
  b.girder(0, b.long, { deep, inset: 3.4, lean: 1.2, step: 7.5, each: false, look: steel, under: dim, kinds: [0] });
  if (!m.lod) for (const [a] of b.steps(0, b.long, 6)) { const d = b.body(a, { kinds: [0] }); if (d) for (const k of [-1, 1]) { const e = k > 0 ? d.hi : d.lo; b.bar([a, e - k * 0.4, d.top - SLAB - 0.2], [a, e - k * 4.6, d.top - SLAB - 2.5], 0.24, 0.45, steel); } }
  b.girder(0, b.long, { deep: 2.6, inset: 0.5, step: 10, look: steel, under: dim, kinds: [2] });
  b.fascia(0, b.long, -SLAB, 0.95, CONCRETE);
  for (const s of V) {
    const t = track(s), o = at(s), seat = t.top - SLAB - 2.8, roof = top(s) - SLAB - deep(s + 11), wide = Math.max(6.4, (t.hi - t.lo) / 2 + 1.3);
    if (b.mine(s)) {
      b.taper([s, o, WATER - 7, 8.6, 14.4], [s, o, seat - 1.4, 9.8, 15.6], CONCRETE);
      b.taper([s, o, seat - 1.4, 9.8, 15.6], [s, o, seat, 11.4, 17], CONCRETE, { lid: true });
      m.box(s, o, 11, 17, WATER - 8, WATER + 0.4, FOOTING);
      if (!m.lod) for (const k of [-1, 1]) m.glow.sweep([[-4.3 * k, 7.25, WATER + 0.6], [4.3 * k, 7.25, WATER + 0.6], [4.8 * k, 7.75, seat - 1.4], [-4.8 * k, 7.75, seat - 1.4]].map(([p, q, h]) => [...m.at([s + p, o + k * q]), h]), m.way([0, k]), "#FF9A3C", { power: 0.7 });
    }
    const rise = roof - seat, reach = Math.max(9, rise * 1.1);
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        const low = [s + j * 2.6, o + k * wide, seat - 0.2], high = [s + j * (2.6 + reach), o + k * (wide + 0.5), roof + 0.6];
        b.rib([low, high], 1.5, 2.3, steel);
        if (!m.lod && b.mine((low[0] + high[0]) / 2)) m.line([low[0] + j * 0.6, low[1] + k * 0.85, low[2] + 1], [high[0], high[1] + k * 0.85, high[2] - 0.6], "#3FE57E", { power: 0.75, size: 0.16, halo: 3.6 });
      }
      b.bar([s - 2.6 - reach, o + k * (wide + 0.5), roof + 0.4], [s + 2.6 + reach, o + k * (wide + 0.5), roof + 0.4], 1.4, 1.2, steel);
    }
    if (m.lod < 2) for (const j of [-1, 1]) b.bar([s + j * (2.6 + reach), o - wide, roof], [s + j * (2.6 + reach), o + wide, roof], 1.1, 1.3, dim);
  }
  for (const s of [4, 695, 736]) if (b.mine(s)) for (const k of [-1, 1]) { const h = top(s) - SLAB - 2.8, o = at(s) + k * 9.2; if (!b.blocked(s, o, top(s))) { m.column(s, o, 1.7, b.land(s, o) - 2, h - 1.8, CONCRETE); m.box(s, at(s) + k * 6.4, 3, 9, h - 1.8, h, CONCRETE, { under: SHADE }); } }
  b.piers([4, 695, 736], { n: 1, r: 1.5, cap: [1.6, 2.6, 0.8], under: 2.6, kinds: [2] });
  if (!m.lod) for (const [a, c] of b.steps(0, b.long, 15)) for (const k of [-1, 1]) m.line([a, at(a) + k * 5.6, top(a) - SLAB - 3.4], [c, at(c) + k * 5.6, top(c) - SLAB - 3.4], "#35D873", { power: 0.35, size: 0.1, halo: 3 });
  b.lamps(0, b.long, { every: 42, tall: 10 });
}

// 고덕토평대교: 외기둥 주탑 두 개 사이가 540m인 사장교. 지도는 구리 쪽 주탑 너머에서 끊기므로 그 밖의 판은 여기서 잇는다
export function godeokbridge(m) {
  const b = new Bridge(m, [13440.5, 7468.8], [14030, 6925], { wide: 24 }), stone = paint("#C4C2BA", MADE.stone), deck = paint("#5B5D60", MADE.stone), P = [80.2, 623], top = (s) => b.top(Math.max(2, s), 15), tall = 121, mid = (s) => { const t = Math.max(2, s), d = b.cut(t, [0]).filter((q) => Math.abs(q.top - top(t)) < 2); return d.length > 1 ? (d[0].hi + d[d.length - 1].lo) / 2 : 0; };
  b.girder(0, b.long, { deep: (s) => 3.4 + 3 * Math.max(0, 1 - near(s, P) / 30) ** 2, inset: 1.8, lean: 2.6, step: 12, each: false, look: stone, under: SHADE });
  median(b, 0, b.long, stone);
  const edge = (k) => (s) => b.edge(Math.max(2, s), k, 12, 18), top0 = () => top(2);
  { // 지도 밖으로 이은 판
    const from = -196, to = 0.5;
    b.floor(from, to, edge(-1), edge(1), top0, deck, { step: 28 }); b.floor(from, to, edge(-1), edge(1), () => top0() - SLAB - 3.4, SHADE, { down: true, step: 28 });
    for (const k of [-1, 1]) { b.web(from, to, edge(k), () => top0() - SLAB - 3.4, () => top0() + 0.95, k, stone, 28); b.web(from, to, (s) => edge(k)(s) - k * 0.35, top0, () => top0() + 0.95, -k, stone, 28); b.floor(from, to, (s) => edge(k)(s) - (k > 0 ? 0.35 : 0), (s) => edge(k)(s) + (k > 0 ? 0 : 0.35), () => top0() + 0.95, stone, { step: 28 }); }
    if (b.mine(from + 3)) m.box(from + 3, 0, 4, 22, WATER - 8, top0() - SLAB - 3.3, CONCRETE);
  }
  for (const p of P) {
    const o = mid(p), h = top(p);
    if (b.mine(p)) {
      b.taper([p, o, WATER - 8, 9, 11], [p, o, h - 12, 9.6, 11.6], CONCRETE);
      b.taper([p, o, h - 12, 9.6, 11.6], [p, o, h - 4.6, 14, 25], CONCRETE);
      m.box(p, o, 20, 20, WATER - 9, WATER + 0.8, FOOTING);
      b.rib(range(0, 1, 0.25).map((u) => [p, o, h - 3 + (tall + 3) * u]), (i) => 5.6 - i * 0.35, (i) => 8.6 - i * 0.55, stone, true);
      b.stop(p, o, 8.6, 5.6, h + tall);
      if (!m.lod) {
        for (const k of [-1, 1]) { m.glow.sweep([[-4.1 * k, 2.85, 1], [4.1 * k, 2.85, 1], [3.1 * k, 2.15, tall], [-3.1 * k, 2.15, tall]].map(([s, q, z]) => [...m.at([p + s, o + k * q]), h + z]), m.way([0, k]), "white", { power: 0.5 }); m.spot([p + k * 2, o, h + tall + 0.6], "red", { size: 2, blink: 2.4 }); m.box(p + k * 3.9, o, 0.14, 1.8, h + 2, h + tall - 4, paint("#8F8D86", MADE.stone)); }
      }
    }
    const n = m.lod > 1 ? 6 : m.lod ? 13 : 22, most = 258, least = 24;
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
      const u = i / (n - 1), s = p + k * (least + (most - least) * u);
      if (s > b.long + 40 || s < -192) continue;
      const foot = [s, mid(s), top(s) + 0.5], head = [p + k * 3, o, h + tall * (0.34 + 0.62 * u)], long = Math.hypot(...foot.map((v, j) => v - head[j])), parts = Math.ceil(long / 90);
      for (const y of m.lod ? [0] : [-1.3, 1.3]) for (let j = 0; j < parts; j++) { const at = (t) => foot.map((v, q) => v + (head[q] - v) * t + (q === 1 ? y : 0)); b.cable(at(j / parts), at((j + 1) / parts), 0.11); }
    }
  }
  b.piers([780], { n: 2, r: 0, wide: 5, deep: 3.4, spread: 0.5, cap: [2, 4, 0.8], under: 3.4, whole: true });
  b.fascia(0, b.long, -SLAB, 0.95, stone);
  b.lamps(0, b.long, { every: 45, tall: 11 });
}

// 영동대교: 푸른 강철 거더와 네 줄 기둥. 물 가까이에서 기둥끼리 가로보로 묶였다
export function yeongdongbridge(m) {
  const b = new Bridge(m, [5428, 2307], [5700, 2909], { wide: 17 }), blue = paint("#6A93AC", MADE.metal), dark = paint("#4B6677", MADE.metal), list = [32, 82, 133, 184, 235, 286, 337, 387, 437, 487, 538, 588, 638].filter((s) => s < b.long - 6), side = (s) => [b.edge(s, -1, 12, 15), b.edge(s, 1, 12, 15)], o = (s) => { const [l, r] = side(s); return [0.06, 0.353, 0.647, 0.94].map((k) => l + (r - l) * k); };
  b.girder(0, b.long, { deep: 2.5, inset: 0.5, step: 12, each: false, look: blue, under: dark });
  b.fascia(0, b.long, -SLAB, 0.12, blue);
  if (!m.lod) for (const [a] of b.steps(0, b.long, 5)) for (const k of [-1, 1]) { const e = b.edge(a, k, 12, 15) - k * 0.42, t = b.top(a, 10) - SLAB; b.bar([a, e, t - 2.4], [a, e, t], 0.16, 0.16, dark); }
  b.piers(list, { n: 4, r: 0, wide: 2.6, deep: 2.4, spread: 0.88, cap: [1.7, 2.6, 0.97], under: 2.5, whole: true });
  for (const s of list) if (b.mine(s) && b.land(s) < WATER + 1) { m.box(s, (o(s)[0] + o(s)[3]) / 2, 1.5, o(s)[3] - o(s)[0], WATER + 4.2, WATER + 5.8, CONCRETE, { under: SHADE }); for (const v of o(s)) m.box(s, v, 4.2, 4, WATER - 6, WATER + 2, FOOTING); }
  b.lamps(0, b.long, { every: 40, tall: 9.5 });
}

// 잠실대교: 버섯처럼 벌어진 가운데 기둥과 양옆의 둥근 기둥. 서쪽에는 물을 막는 잠실수중보가 붙었다
export function jamsilbridge(m) {
  const b = new Bridge(m, [8418, 2330], [8889.9, 1560], { wide: 20 }), green = paint("#93A08A", MADE.metal), dark = paint("#5C6A60", MADE.metal), list = range(26, 876, 50), side = (s, k) => b.edge(s, k, 14, 18), mid = (s) => (side(s, 1) + side(s, -1)) / 2;
  b.girder(0, b.long, { deep: 2.7, inset: 1.7, step: 12, each: false, look: green, under: dark });
  b.fascia(0, b.long, -SLAB, 0.1, CONCRETE);
  for (const s of list) if (b.mine(s) && !b.blocked(s, mid(s), b.top(s, 10))) {
    const h = b.top(s, 10) - SLAB - 2.7, o = mid(s), land = b.land(s, o), wide = side(s, 1) - side(s, -1);
    if (h - land < 5) continue;
    m.column(s, o, 3, land - 2, h - 4.6, CONCRETE, { n: [18, 8, 6][m.lod] });
    b.taper([s, o, h - 4.7, 3.4, 5.6], [s, o, h - 1.5, 3.4, wide * 0.6], CONCRETE);
    m.box(s, o, 3.4, wide * 0.6, h - 1.5, h, CONCRETE);
    for (const k of [-1, 1]) { const v = o + k * (wide / 2 - 1.8); if (b.blocked(s, v, b.top(s, 10))) continue; m.column(s, v, 1.4, b.land(s, v) - 2, h - 0.6, CONCRETE, { n: [14, 7, 4][m.lod] }); if (m.lod < 2) m.lathe(s, v, [[1.4, h - 1.8], [2, h - 0.6], [2, h], [0.01, h]], CONCRETE, { n: m.lod ? 6 : 12 }); if (land < WATER + 1 && !m.lod) m.column(s, v, 2.3, WATER - 5, WATER + 0.9, FOOTING); }
    if (land < WATER + 1) m.column(s, o, 4.2, WATER - 5, WATER + 1.6, FOOTING, { n: [18, 9, 6][m.lod] });
  }
  // 수중보: 낮은 둑을 넘은 물이 하얗게 부서지고, 북쪽 끝에는 수문 탑이 선다
  const foam = paint("#E9EFEE", MADE.stone), spill = paint("#8FA6A2", MADE.stone), W = -29;
  for (const [a, c] of b.steps(203, 820, b.pace(40))) if (b.land((a + c) / 2, W) < WATER + 1) {
    b.quad([[a, W - 1.6, WATER + 0.06], [c, W - 1.6, WATER + 0.06], [c, W + 1.4, WATER + 1.1], [a, W + 1.4, WATER + 1.1]], [0, -0.33, 0.94], spill, c - a, 3);
    b.quad([[a, W + 1.4, WATER + 1.1], [c, W + 1.4, WATER + 1.1], [c, W + 3.2, WATER + 0.05], [a, W + 3.2, WATER + 0.05]], [0, 0.4, 0.92], spill, c - a, 3);
    b.quad([[a, W - 5.2, WATER + 0.12], [c, W - 5.2, WATER + 0.12], [c, W - 1.4, WATER + 0.16], [a, W - 1.4, WATER + 0.16]], [0, 0, 1], foam, c - a, 4);
  }
  range(8, 168, 40).forEach((s, i) => { if (!b.mine(s, W) || b.land(s, W) > WATER + 1) return; m.box(s, W, 7, 8.5, WATER - 6, WATER + 13, CONCRETE); m.box(s, W, 8.4, 10, WATER + 13, WATER + 17.4, CONCRETE, { roof: SHADE, under: SHADE }); b.stop(s, W, 7, 8.5, WATER + 15); if (i < 4 && b.mine(s + 20, W)) { m.box(s + 20, W, 33, 1.4, WATER - 3, WATER + 3.4, paint("#6E9AA6", MADE.metal)); m.box(s + 20, W, 33, 3, WATER + 13.4, WATER + 14.4, CONCRETE, { under: SHADE }); } });
  b.lamps(0, b.long, { every: 38, tall: 10 });
}

// 잠실철교: 파란 거더 위로 지하철 2호선이 달리고, 둥근 기둥이 둘씩 줄지어 섰다
export function jamsilrail(m) {
  const b = new Bridge(m, [8972.5, 3042.9], [9479.5, 2049.5], { wide: 13 }), blue = paint("#4E93B8", MADE.metal), dark = paint("#3C6076", MADE.metal), pole = paint("#8F989D", MADE.metal), all = { kinds: [0, 2] }, list = range(18, 1100, 45), rail = (s) => b.body(s, { kinds: [2], gap: 4 });
  b.girder(0, b.long, { deep: 2.9, inset: 0.5, step: 12, look: blue, under: dark, ...all });
  b.fascia(0, b.long, -SLAB, 0.1, blue);
  if (!m.lod) for (const [a] of b.steps(0, b.long, 5)) { const d = b.body(a); if (d) for (const k of [-1, 1]) b.bar([a, (k > 0 ? d.hi : d.lo) - k * 0.4, d.top - SLAB - 2.8], [a, (k > 0 ? d.hi : d.lo) - k * 0.4, d.top - SLAB], 0.16, 0.16, dark); }
  b.piers(list, { n: 2, r: 1.75, spread: 0.6, cap: [1.9, 3.4, 0.92], under: 2.9, whole: true });
  feet(b, list, (s) => { const d = b.bodies(s, { gap: 6 })[0] || { lo: -6, hi: 6 }; return [-0.3, 0.3].map((k) => (d.lo + d.hi) / 2 + k * (d.hi - d.lo)); }, 2.7, 0.8);
  if (m.lod < 2) for (const s of range(20, 1090, 48)) { // 전차선 기둥
    const d = rail(s); if (!d || !b.mine(s)) continue;
    for (const k of [-1, 1]) { const o = (k > 0 ? d.hi : d.lo) + k * 0.15; b.bar([s, o, d.top], [s, o, d.top + 7.4], 0.24, 0.24, pole); }
    b.bar([s, d.lo, d.top + 7.1], [s, d.hi, d.top + 7.1], 0.2, 0.3, pole);
  }
}

// 천호대교: 누런 콘크리트 보를 나란히 얹은 다리. 물속 기둥 밑동을 흰 원통이 감쌌다
export function cheonhobridge(m) {
  const b = new Bridge(m, [10050, 4196.8], [10860, 3907.3], { wide: 17 }), tan = paint("#B3AA98", MADE.stone), dim = paint("#857E70", MADE.stone), white = paint("#D8DAD6", MADE.stone), list = range(14, 850, 44), o = (s) => { const l = b.edge(s, -1, 11, 14), r = b.edge(s, 1, 11, 14); return [0.17, 0.39, 0.61, 0.83].map((k) => l + (r - l) * k); };
  b.girder(0, b.long, { deep: 2.3, inset: 1.5, step: 12, each: false, look: tan, under: dim });
  if (!m.lod) for (const [a] of b.steps(0, b.long, 11)) { const l = b.edge(a, -1, 11, 14), r = b.edge(a, 1, 11, 14), t = b.top(a, 10) - SLAB; b.bar([a, l + 0.4, t - 0.7], [a, r - 0.4, t - 0.7], 0.5, 1.3, tan); }
  b.piers(list, { n: 4, r: 1.35, spread: 0.66, cap: [1.9, 2.6, 0.94], under: 2.3, look: tan, whole: true });
  feet(b, list, o, 3, 3, white);
  b.fascia(0, b.long, 0.35, 1.05, white);
  b.lamps(0, b.long, { every: 40, tall: 9.5 });
}

// 광진교: 흰 거더를 U자로 벌어진 콘크리트 교각이 받친다. 걷기 좋은 다리라 난간 안쪽으로 화분이 이어진다
export function gwangjinbridge(m) {
  const b = new Bridge(m, [10150, 4416.5], [10960, 4100.8], { wide: 12 }), white = paint("#CBD2D0", MADE.metal), dark = paint("#6F7A79", MADE.metal), list = range(20, 850, 46), side = (s, k) => b.edge(s, k, 6.2, 10);
  b.girder(0, b.long, { deep: 2.6, inset: 0.8, step: 12, each: false, look: white, under: dark });
  b.fascia(0, b.long, -SLAB, 0.2, white);
  if (!m.lod) for (const [a] of b.steps(0, b.long, 6)) for (const k of [-1, 1]) { const e = side(a, k) - k * 0.72, t = b.top(a, 10) - SLAB; b.bar([a, e, t - 2.5], [a, e, t], 0.18, 0.18, dark); }
  for (const s of list) {
    const o = (side(s, 1) + side(s, -1)) / 2, h = b.top(s, 10) - SLAB - 2.6, land = b.land(s, o), w = Math.min(7.4, (side(s, 1) - side(s, -1)) / 2 - 0.9);
    if (!b.mine(s) || h - land < 5 || b.blocked(s, o, b.top(s, 10))) continue;
    const base = Math.max(land, WATER), low = base + (h - base) * 0.3;
    b.taper([s, o, land - 3, 3.4, 9.4], [s, o, low, 3.2, 8.4], CONCRETE, { lid: true });
    for (const k of [-1, 1]) b.rib([[s, o + k * 3, low - 0.6], [s, o + k * (w - 1.9), low + (h - low) * 0.55], [s, o + k * (w - 1.1), h - 0.4]], 3, (i) => [2.6, 2, 2.6][i], CONCRETE);
    m.box(s, o, 3, w * 2, h - 1.3, h, CONCRETE, { under: SHADE });
    if (land < WATER + 1) m.box(s, o, 5.4, 12, WATER - 6, WATER + 0.6, FOOTING);
  }
  b.lamps(0, b.long, { every: 36, tall: 8 });
}

// 강동대교: 두 줄로 나란히 달리는 콘크리트 상자 거더
export function gangdongbridge(m) {
  const b = new Bridge(m, [15120, 7452], [14790, 7948.5], { wide: 20 }), list = range(20, 590, 58);
  b.girder(0, b.long, { deep: (s) => 2.8 + 1.4 * Math.max(0, 1 - near(s, list) / 16) ** 2, inset: 1.8, lean: 1, step: 8, look: CONCRETE });
  b.piers(list, { n: 1, r: 0, wide: 5.4, deep: 3, cap: [1.8, 3.4, 0.66], under: 4.1, foot: [9, 7, 0.8] });
  b.fascia(0, b.long, 0, 0.95, paint("#CDCBC4", MADE.stone));
  b.lamps(0, b.long, { every: 45, tall: 10 });
}
