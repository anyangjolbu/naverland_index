// 3D 임장의 큰 건물: 한강 서쪽 다리들의 겉모양. 차가 달리는 판은 지도 자료가 깔고 여기서는 그 위와 아래에 덧붙인다(tour-bridge.js)
import { Bridge, CONCRETE, FOOTING, SHADE, SLAB, WATER } from "./tour-bridge.js?v=20261227mark12";
import { MADE, paint } from "./tour-world.js?v=20261227mark12";

const range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step);

// 성산대교: 주황빛 강철 트러스의 배가 교각마다 활처럼 휘고, 바깥에 댄 반달 판이 경간 가운데에서 난간 위로 솟아 둥근 구멍이 줄지어 뚫렸다
export function seongsan(m) {
  const b = new Bridge(m, [-9314.7, 4596.7], [-8844.9, 5575.5], { wide: 26 }), red = paint("#BE6440", MADE.metal), deep = paint("#A04F35", MADE.metal), P = range(102, 942, 120), first = P[0], last = P[P.length - 1], ends = [32, 1012];
  const top = (s) => b.top(s, 15), foot = (s) => Math.max(WATER + 5, top(s) - 14), arc = (s) => { // 그 자리의 활: [아래 끝, 위 끝]
    const i = P.findIndex((p) => p > s), side = s < first || s >= last, [e0, e1] = s < first ? [2 * ends[0] - first + 5, first - 5] : s >= last ? [last + 5, 2 * ends[1] - last - 5] : [P[i - 1] + 5, P[i] - 5], u = Math.min(1, Math.max(0, (s - e0) / (e1 - e0))), k = 4 * u * (1 - u), t = top(s), f = foot(s);
    return [f + 0.3 + (t - (side ? 2.9 : 3.4) - f) * k, f + 2.6 + (t + (side ? -0.35 : 3.3) - f - 2.6) * k];
  };
  const low = (s) => arc(s)[0], chord = (s) => top(s) - SLAB - 0.5, out = (k, more = 0) => (s) => b.edge(s, k, 11, 15) + k * more;
  for (const [s0, s1] of [[ends[0], first - 5], ...P.slice(1).map((p, i) => [P[i] + 5, p - 5]), [last + 5, ends[1]]]) {
    const n = [18, 12, 8][m.lod], at = Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n), high = (s) => { const u = arc(s)[1], t = top(s); return u > t + 1.3 && !m.lod ? t + 0.55 : u; }; // 난간 위로 솟은 데는 구멍을 남기고 테만 두른다
    for (const k of [-1, 1]) {
      const o = out(k, 0.75);
      b.rib(at.map((s) => [s, o(s), (low(s) + high(s)) / 2]), 0.9, (i) => high(at[i]) - low(at[i]), red);
      if (m.lod) continue;
      const over = Array.from({ length: 61 }, (_, i) => s0 + ((s1 - s0) * i) / 60).filter((s) => arc(s)[1] > top(s) + 1.3);
      if (over.length > 2) {
        b.rib(over.map((s) => [s, o(s), arc(s)[1] - 0.35]), 0.9, 0.7, red, true);
        for (const s of over.filter((_, i) => i % 2 === 0)) b.bar([s, o(s), top(s) + 0.5], [s, o(s), arc(s)[1] - 0.6], 0.9, 1, red);
      }
      b.shine(at, (s) => o(s) + k * 0.45, low, high, k, "#FF9A50", { power: 0.45 });
    }
  }
  // 안쪽 트러스: 바깥 두 장과 가운데 두 장, 배를 가로지르는 가새
  const nodes = range(ends[0], ends[1], m.lod ? 20 : 10), planes = m.lod > 1 ? [] : m.lod ? [-1, 1] : [-1, -0.34, 0.34, 1];
  for (const k of planes) { const o = (s) => { const e = b.edge(s, Math.sign(k), 11, 15) - Math.sign(k) * 0.6; return e * Math.abs(k); }; b.truss(ends[0], ends[1], { list: nodes, o, low: (s) => low(s) + 0.5, high: chord, kind: "warrenV", chord: [0.6, 0.7], web: [0.45, 0.45], look: deep }); }
  if (!m.lod) for (let i = 0; i + 1 < nodes.length; i++) {
    const [p, q] = [nodes[i], nodes[i + 1]], at = (s, k) => [s, out(k, -0.6)(s), low(s) + 0.5];
    b.bar(at(p, -1), at(p, 1), 0.5, 0.5, deep);
    b.bar(at(p, i % 2 ? 1 : -1), at(q, i % 2 ? -1 : 1), 0.35, 0.35, deep);
    b.bar([p, out(-1, 0.4)(p), chord(p)], [p, out(1, 0.4)(p), chord(p)], 0.5, 0.9, deep);
  }
  // 물 위의 교각: 넓적한 돌덩이 밑에 둥근 다리 두 개
  for (const p of P) if (b.mine(p)) {
    const [lo, hi] = [out(-1, 1.2)(p), out(1, 1.2)(p)], mid = (lo + hi) / 2, h = foot(p), leg = (hi - lo) * 0.27;
    m.box(p, mid, 9, hi - lo, h - 3.4, h + 0.3, CONCRETE, { under: SHADE });
    m.box(p, mid, 7.6, hi - lo - 3.4, h - 4.6, h - 3.4, CONCRETE, { under: SHADE });
    for (const k of [-1, 1]) { m.column(p, mid + k * leg, 3, WATER - 8, h - 4.5, CONCRETE); m.column(p, mid + k * leg, 3.9, WATER - 8, WATER + 0.5, FOOTING); }
  }
  // 뭍 쪽은 콘크리트 기둥이 받친 강철 거더
  for (const [s0, s1] of [[0, ends[0]], [ends[1], b.long]]) {
    b.girder(s0, s1, { deep: 1.8, inset: 1.2, look: red, under: deep });
    b.piers(range(s0 + (s0 ? 28 : 2), s1 - (s0 ? 0 : 2), 28), { n: 2, r: 1.3, cap: [1.6, 2.6, 0.9], under: 1.8 });
  }
  b.fascia(ends[0], ends[1], -SLAB - 0.1, 0, red);
  b.lamps(0, b.long, { every: 42 });
}

// 방화대교: 비행기가 뜨고 내리는 모습을 본뜬 붉은 아치 트러스. 바깥 활이 판에서 완만하게 솟았다가 내려앉고, 안쪽 활은 교각 밑동에서 판을 뚫고 오른다.
// 지도는 강 한가운데(고양시의 경계)에서 끊기지만 아치는 온전히 서울 쪽에 든다
export function banghwa(m) {
  const b = new Bridge(m, [-15093, 8783.2], [-14665, 9200], { wide: 17 }), red = paint("#B24B3E", MADE.metal), deep = paint("#963C32", MADE.metal), piers = [53, 128, 206], main = [308, 488], C = (main[0] + main[1]) / 2, H = (main[1] - main[0]) / 2, ends = [206, 591], top = (s) => b.top(s, 12), foot = (s) => Math.max(WATER + 4, top(s) - 11.5);
  const upper = (s) => { const x = Math.abs(s - C); return top(s) - 1.4 + (x < 135 ? 33.5 * (0.5 + 0.5 * Math.cos((Math.PI * x) / 135)) ** 0.92 : 0); };
  const belly = (s) => { const x = Math.abs(s - C), t = top(s); return x < H ? foot(s) + 0.6 + (t + 25.5 - foot(s)) * (1 - (x / H) ** 2.3) : t - 6.6 - (t - 7.2 - foot(s)) * Math.max(0, 1 - (x - H) / 38) ** 1.7; }; // 안쪽 활, 교각 밖에서는 트러스의 아래 현재
  const chord = (s) => top(s) - 1.4, nodes = range(ends[0], main[0], 8.5).concat(range(main[0] + 9, main[1] - 9, 9), range(main[1], ends[1], 8.583)), step = m.lod > 1 ? nodes.filter((_, i) => i % 3 === 0 || i === nodes.length - 1) : nodes, side = (k) => (s) => (k ? b.edge(s, k, 10.5, 15) + k * 0.7 : (b.edge(s, 1, 10.5, 15) + b.edge(s, -1, 10.5, 15)) / 2);
  for (const k of [-1, 0, 1]) {
    const o = side(k), wide = k ? 0.8 : 0.6, at = (s, f) => [s, o(s), f(s)];
    b.rib(step.map((s) => at(s, upper)), wide, 0.95, red);
    b.rib(step.map((s) => at(s, belly)), wide, 0.95, red);
    if (m.lod > 1) continue;
    b.rib(nodes.filter((s) => Math.abs(s - C) < 140).map((s) => at(s, chord)), wide, 0.9, red); // 판의 옆을 지나는 현재
    nodes.forEach((s, i) => {
      const next = nodes[i + 1], low = belly(s), high = upper(s);
      if (high - low > 1.6 && (!m.lod || i % 2 === 0)) b.bar(at(s, belly), at(s, upper), wide * 0.7, 0.5, red);
      if (next && Math.min(high - low, upper(next) - belly(next)) > 1) { const lean = s < C ? [at(s, belly), at(next, upper)] : [at(s, upper), at(next, belly)]; if (!m.lod || i % 2 === 0) b.bar(...lean, wide * 0.6, 0.42, red); }
      if (low > chord(s) + 1.5) b.bar(at(s, chord), at(s, belly), 0.36, 0.36, red); // 판을 매단 행어
    });
  }
  if (!m.lod) nodes.forEach((s, i) => { // 세 장의 트러스를 묶는 가로보와 가새: 차가 다니는 높이 위와 판 밑에만
    const next = nodes[i + 1];
    b.bar([s, side(-1)(s), chord(s)], [s, side(1)(s), chord(s)], 0.5, 1.1, deep);
    for (const f of [upper, belly]) {
      const h = f(s), clear = h > top(s) + 6.5, under = h < top(s) - 5;
      if (!clear && !under) continue;
      b.bar([s, side(-1)(s), h], [s, side(1)(s), h], 0.45, 0.5, red);
      if (next && (f(next) > top(next) + 6.5) === clear && (clear || f(next) < top(next) - 5)) for (const [p, q] of [[side(-1), side(0)], [side(1), side(0)]]) b.bar([s, i % 2 ? p(s) : q(s), h], [next, i % 2 ? q(next) : p(next), f(next)], 0.3, 0.3, red);
    }
  });
  for (const k of [-1, 1]) { const o = side(k), arch = nodes.filter((s) => Math.abs(s - C) < 128); for (let i = 0; i + 1 < arch.length && !m.lod; i++) if (b.mine((arch[i] + arch[i + 1]) / 2)) for (const f of [upper, belly]) m.line([arch[i], o(arch[i]) + k * 0.5, f(arch[i])], [arch[i + 1], o(arch[i + 1]) + k * 0.5, f(arch[i + 1])], "#FF7A48", { power: 0.5, size: 0.12, halo: 2.4 }); }
  // 남쪽은 교각 위에서 밑이 깊어지는 붉은 강철 거더
  b.girder(0, ends[0], { deep: (s) => 2.7 + 2 * Math.max(0, 1 - Math.min(...piers.map((p) => Math.abs(p - s))) / 13) ** 2, inset: 1, step: 6.5, look: red, under: deep });
  const legs = { n: 3, r: 1.7, cap: [2.6, 3, 0.98], spread: 0.84, whole: true };
  b.piers([2, ...piers], { ...legs, under: 4.6 });
  b.piers([...main, ends[1]], { ...legs, under: (s) => top(s) - SLAB - (s > 580 ? belly(s) : foot(s)) - 0.2 });
  for (const s of [2, ...piers, ...main, ends[1]]) for (const k of [-0.84, 0, 0.84]) if (b.mine(s) && b.land(s) < WATER + 1) m.column(s, side(0)(s) + (k * (side(1)(s) - side(-1)(s) - 1.4)) / 2, 3.4, WATER - 6, WATER + 0.7, FOOTING);
  b.fascia(0, b.long, -SLAB - 0.4, 0, red);
  b.lamps(0, C - 95, { every: 40 });
  b.lamps(C + 95, b.long, { every: 40 });
}

// 월드컵대교: 비대칭 사장교. 가운데에 선 흰 탑 하나가 남쪽으로 기울어, 좁은 남쪽과 넓은 북쪽 경간을 케이블로 매단다
export function worldcupbridge(m) {
  const b = new Bridge(m, [-9864, 4894.3], [-9459.2, 5895], { wide: 17 }), stone = paint("#C9C8C2", MADE.stone), white = paint("#D9DBD9", MADE.metal), edge = paint("#C3C7C8", MADE.metal), T = 498, piers = [30, 115, 198, 281, 375, 719, 818, 906, 988, 1062], top = (s) => b.top(s, 15), mid = (s) => (b.edge(s, 1, 14, 17) + b.edge(s, -1, 14, 17)) / 2;
  b.girder(0, b.long, { deep: (s) => 3.2 + 2.6 * Math.max(0, 1 - Math.abs(s - T) / 32) ** 2, inset: 2.6, lean: 2.4, each: false, step: 8, look: edge, under: paint("#8E9294", MADE.metal) });
  b.fascia(0, b.long, -SLAB, 1, white, { inner: false });
  for (const s of piers) if (b.mine(s) && b.land(s, mid(s)) < top(s) - 8) b.taper([s, mid(s), Math.max(b.land(s, mid(s)), WATER) - 8, 5.6, 9], [s, mid(s), top(s) - SLAB - 3, 10.5, 15], stone);
  if (b.mine(T)) { // 탑을 받친 교각은 배처럼 벌어진다
    const o = mid(T), h = top(T);
    b.taper([T, o, WATER - 8, 12, 12], [T, o, h - 9.5, 14.5, 15], stone);
    b.taper([T, o, h - 9.5, 14.5, 15], [T, o, h - 5.4, 24, 19], stone, { under: false });
    m.lathe(T, o, [[11.5, WATER - 6], [11.5, WATER + 0.5], [0.01, WATER + 0.9]], FOOTING, { n: 24 });
  }
  const lean = -12, tall = 99, body = (u) => [T + lean * u, mid(T), top(T) + tall * u], slim = Array.from({ length: 9 }, (_, i) => i / 8);
  b.rib(slim.map((u) => body(u)).reverse(), (i) => 3 - 0.7 * (1 - i / 8), (i) => 4.6 + 3.6 * (i / 8), white, true); // 곧게 선 막대에서는 세로 두께가 다리 방향이다
  const deckAt = (k, i) => T + (k > 0 ? 57 + i * 12 : -41 - i * 5.1); // 북쪽은 성기고 남쪽은 촘촘하다
  for (const k of [-1, 1]) for (let i = 0; i < 12; i += m.lod > 1 ? 3 : 1) {
    const s = deckAt(k, i), [u, o, h] = body(0.42 + i * 0.044), foot = [s, mid(s), top(s) + 0.9];
    for (const y of m.lod ? [0] : [-0.55, 0.55]) { // 케이블은 여러 칸에 걸치므로 스무 토막으로 나눈다
      const at = (t) => [u + (foot[0] - u) * t, o + y + (foot[1] - o) * t, h + (foot[2] - h) * t], n = Math.ceil(Math.abs(foot[0] - u) / 60);
      for (let j = 0; j < n; j++) b.cable(at(j / n), at((j + 1) / n), 0.13);
    }
    if (!m.lod && b.mine(s)) m.box(s, mid(s), 1.5, 1.7, top(s), top(s) + 1.2, edge);
  }
  if (b.mine(T) && !m.lod) {
    const o = mid(T), h = top(T);
    b.stop(T, o, 8, 2.2, h + 90);
    m.spot([T + lean, o, h + tall + 0.6], "red", { size: 2, blink: 2.4 });
    for (const k of [-1, 1]) m.glow.sweep([[T - 4 * k, 0], [T + 4 * k, 0], [T + lean + 2.3 * k, tall], [T + lean - 2.3 * k, tall]].map(([s, u]) => [...m.at([s, o + k * (1.6 - (u ? 0.4 : 0))]), h + u]), m.way([0, k]), "white", { power: 0.5 });
  }
  b.lamps(0, b.long, { every: 38, tall: 11 });
}

// 가양대교: 흰 강철 상자 거더가 가운데 두 교각 위에서 활처럼 깊어진다(가운데 경간 180m)
export function gayang(m) {
  const b = new Bridge(m, [-11854, 6794.7], [-11446, 7494.6], { wide: 17 }), white = paint("#D3D5D2", MADE.metal), under = paint("#8C8F8E", MADE.metal), M = [175, 357], top = (s) => b.top(s, 15), mid = (s) => (b.edge(s, 1, 13, 16) + b.edge(s, -1, 13, 16)) / 2;
  const deep = (s) => { const d = Math.min(...M.map((p) => Math.abs(p - s))); return 3 + (s > 66 && s < 468 ? 7 * Math.max(0, 1 - Math.max(0, d - 4) / 72) ** 1.8 : 0); };
  b.girder(0, b.long, { deep, inset: 1.5, step: 7, look: white, under });
  b.fascia(0, b.long, -SLAB, 0.95, white);
  b.piers([16, 66, 468, 518, 568, 618, 668, 718, 768].filter((s) => s < b.long), { n: 2, r: 0, wide: 3.4, deep: 3.2, spread: 0.6, cap: [2.2, 3.4, 0.92], under: 3, whole: true });
  for (const s of M) if (b.mine(s)) { m.box(s, mid(s), 13.5, 24, WATER - 6, top(s) - SLAB - 10.6, CONCRETE, { under: SHADE }); m.box(s, mid(s), 12.4, 22, top(s) - SLAB - 10.7, top(s) - SLAB - 9.6, FOOTING); }
  for (const k of [-1, 1]) b.shine(range(0, b.long, 15), (s) => b.edge(s, k, 13, 16) - k * 1.42, (s) => top(s) - SLAB - deep(s), (s) => top(s) - SLAB, k, "#FFC98A", { power: 0.5 });
  b.lamps(0, b.long, { every: 38, tall: 10.5 });
}

// 마곡대교(공항철도): 하늘빛 강철 트러스가 흰 돌기둥 위에 얹혔다. 지도는 강 한가운데에서 끊긴다
export function magokrail(m) {
  const b = new Bridge(m, [-13845.8, 7990], [-13547.8, 8400], { wide: 12 }), blue = paint("#92AFC0", MADE.metal), white = paint("#D2D5D2", MADE.stone), pole = paint("#8F989D", MADE.metal), P = [2, 80, 160, 240, 326, 446], top = (s) => b.top(s, 14), rail = { kinds: [2] }, mid = (s) => { const d = b.body(s, rail); return d ? (d.lo + d.hi) / 2 : 0; }, half = (s) => { const d = b.body(s, rail); return d ? Math.min(6.4, Math.max(4.6, (d.hi - d.lo) / 2)) : 5; };
  const low = (s) => top(s) - SLAB - 5.2 - (s > 326 ? 3.4 * Math.max(0, 1 - Math.min(s - 326, Math.abs(s - 446)) / 34) ** 2 : 0), high = (s) => top(s) - SLAB - 0.5, nodes = range(0, 500, 6.25);
  for (const k of [-1, 1]) b.truss(0, 500, { list: m.lod ? nodes.filter((_, i) => i % (m.lod * 2) === 0) : nodes, o: (s) => mid(s) + k * (half(s) - 0.4), low, high, chord: [0.8, 0.9], web: [0.7, 0.75], look: blue });
  if (!m.lod) for (const s of nodes) b.bar([s, mid(s) - half(s) + 0.4, low(s)], [s, mid(s) + half(s) - 0.4, low(s)], 0.4, 0.4, blue);
  for (const s of P) if (b.mine(s)) {
    const h = low(s) - 0.5, land = Math.max(b.land(s, mid(s)), WATER) - 6;
    m.lathe(s, mid(s), [[2.9, land], [2.9, h - 9], [3.2, h - 6], [4.6, h - 1.2], [4.6, h]], white, { n: m.lod ? 8 : 20 });
    m.cap(Array.from({ length: 12 }, (_, i) => [s + Math.cos((i * Math.PI) / 6) * 4.6, mid(s) + Math.sin((i * Math.PI) / 6) * 4.6]), h, white);
    m.column(s, mid(s), 5, land, WATER + 0.6, FOOTING);
    b.stop(s, mid(s), 5.4, 5.4, h);
  }
  b.fascia(0, b.long, -SLAB - 0.2, 0.9, white, rail);
  if (m.lod < 2) for (const s of range(20, 500, 48)) if (b.mine(s)) { // 전차선 기둥
    const h = top(s), o = mid(s), w = half(s);
    for (const k of [-1, 1]) { b.bar([s, o + k * w, h], [s, o + k * w, h + 7.6], 0.26, 0.26, pole); b.bar([s, o + k * w, h + 6.6], [s, o + k * (w - 2.6), h + 6.2], 0.12, 0.12, pole); }
    b.bar([s, o - w, h + 7.3], [s, o + w, h + 7.3], 0.2, 0.3, pole);
  }
}
