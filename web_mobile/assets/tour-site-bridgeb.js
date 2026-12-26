// 3D 임장의 큰 건물: 한강 가운데 다리들의 겉모양. 차와 열차가 달리는 판은 지도 자료가 깔고 여기서는 그 위와 아래에 덧붙인다(tour-bridge.js)
import { Bridge, FOOTING, SHADE, SLAB, WATER } from "./tour-bridge.js?v=20261227mark12";
import { MADE, paint } from "./tour-world.js?v=20261227mark12";

const range = (a, b, step) => Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step), split = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

// o에 가장 가까운 판(지도의 자료). 판이 끊긴 자리에서는 half로 어림한 자리
function lane(b, s, o, half, kinds = [0], reach = 6) {
  const d = b.cut(s, kinds).filter((q) => Math.abs(q.o - o) < reach && q.half > half * 0.5).sort((p, q) => Math.abs(p.o - o) - Math.abs(q.o - o))[0];
  return d || { lo: o - half, hi: o + half, o, top: b.top(s) };
}

// 멀리서 보는 아치나 현재: 앞뒤 두 면뿐인 얇은 띠
function ribbon(b, pts, tall, look) {
  for (let i = 0; i + 1 < pts.length; i++) if (b.mine((pts[i][0] + pts[i + 1][0]) / 2)) for (const k of [-1, 1]) { const [p, q] = k > 0 ? [pts[i + 1], pts[i]] : [pts[i], pts[i + 1]], up = ([s, o, h], f) => [s, o, h + (f * tall) / 2]; b.quad([up(p, -1), up(q, -1), up(q, 1), up(p, 1)], [0, k, 0], look); }
}

// 다리를 가로질러 선 판: ring은 [o, 높이]의 고리(다리 끝 쪽에서 볼 때 시계 반대 방향), 두께는 s0에서 s1까지
function wall(b, s0, s1, ring, look) {
  if (!b.mine((s0 + s1) / 2)) return;
  b.m.plate(ring.map(([o, h]) => [s1, o, h]), look);
  b.m.plate(ring.map(([o, h]) => [s0, o, h]).reverse(), look);
  ring.forEach(([o, h], i) => { const [p, q] = ring[(i + 1) % ring.length], l = Math.hypot(p - o, q - h) || 1; b.quad([[s0, o, h], [s0, p, q], [s1, p, q], [s1, o, h]], [0, (q - h) / l, (o - p) / l], look, l, s1 - s0); });
}

// 아치가 뚫린 가로보의 고리: 가운데 mid, 반너비 wide, 위 high에서 아래 low까지, 뚫린 반너비 hole과 그 꼭대기 crown
const arched = (mid, wide, low, high, hole, crown, n = 8) => [[mid - wide, low], [mid - hole, low], ...Array.from({ length: n - 1 }, (_, i) => { const t = Math.PI * (1 - (i + 1) / n); return [mid + Math.cos(t) * hole, low + Math.sin(t) * (crown - low)]; }), [mid + hole, low], [mid + wide, low], [mid + wide, high], [mid - wide, high]];

// 돌로 쌓은 통통한 교각 다리: 물에서 위로 갈수록 가늘다. rs 다리 방향의 반지름, ro 가로 반지름
function leg(b, s, o, rs, ro, high, look, { taper = 0.86, foot = 0 } = {}) {
  const { m } = b, low = b.land(s, o) - 1.5, wet = b.land(s, o) < WATER + 0.5;
  m.lathe(s, o, [[rs, low], [rs * taper, high]], look, { n: m.lod ? 8 : 14, squash: ro / rs });
  if (foot && wet) m.lathe(s, o, [[rs + foot, WATER - 3], [rs + foot, WATER + 1.1], [rs * 0.9, WATER + 1.4]], FOOTING, { n: m.lod ? 8 : 14, squash: (ro + foot) / (rs + foot) });
  b.stop(s, o, rs * 1.8, ro * 1.8, high);
}

// 걷는 길의 판을 곁의 찻길이나 철길에서 뻗은 까치발로 받친다
function brackets(b, list, look, { under = 2, reach = 8, kinds = [0] } = {}) {
  if (b.m.lod) return;
  for (const s of list) if (b.mine(s)) {
    const cars = b.cut(s, kinds);
    for (const f of b.cut(s, [1])) {
      const d = cars.filter((q) => Math.abs(q.top - f.top) < 3 && (f.o > q.hi || f.o < q.lo)).sort((p, q) => Math.abs(p.o - f.o) - Math.abs(q.o - f.o))[0], k = d && Math.sign(f.o - d.o), from = d && (k > 0 ? d.hi : d.lo);
      if (d && Math.abs(f.o - from) < reach) { const end = f.o + k * f.half * 0.9; b.bar([s, from, d.top - under], [s, end, f.top - SLAB - 0.05], 0.35, 0.5, look); b.bar([s, from, f.top - SLAB - 0.1], [s, end, f.top - SLAB - 0.1], 0.35, 0.3, look); }
    }
  }
}

// ── 한강대교 ──

const STONE = paint("#9C9382", MADE.stone), ARCH = paint("#BDBFBA", MADE.metal), TIE = paint("#7F8685", MADE.metal);

// 남쪽(노량진~노들섬): 나란한 두 다리에 잿빛 강철 아치가 여섯씩, 수직재가 판을 매달고 두 갈래 돌 교각이 받친다
export function hangangbridge(m) {
  const b = new Bridge(m, [-3336.2, 840.8], [-3146, 1174], { wide: 31 }), N = 6, P = split(3, 383, N), twins = [13.7, -13.4], top = (s, o) => lane(b, s, o, 7.7).top, near = !m.lod, far = m.lod > 1;
  for (const o of twins) {
    const rail = (k) => (s) => { const d = lane(b, s, o, 7.7); return k > 0 ? Math.min(o + 9.6, d.hi + 0.62) : Math.max(o - 9.6, d.lo - 0.62); };
    for (let i = 0; i < N; i++) {
      const [s0, s1] = [P[i] + 0.6, P[i + 1] - 0.6], at = split(s0, s1, 12), fine = split(s0, s1, near ? 16 : far ? 6 : 8), high = (s) => { const u = (s - s0) / (s1 - s0); return top(s, o) - 0.9 + 11.2 * 4 * u * (1 - u); };
      for (const k of [-1, 1]) {
        const e = rail(k), line = fine.map((s) => [s, e(s), high(s)]), tie = split(P[i], P[i + 1], near ? 3 : 1).map((s) => [s, e(s), top(s, o) - 1.75]);
        if (far) { ribbon(b, line, 1.7, ARCH); ribbon(b, tie, 2.1, TIE); continue; }
        b.rib(line, 0.8, (j) => 1.65 - 0.5 * Math.sin((j / (fine.length - 1)) * Math.PI), ARCH);
        for (const s of at.slice(1, -1)) { const p = [s, e(s), top(s, o) - 1.2], q = [s, e(s), high(s)]; near ? b.bar(p, q, 0.5, 0.42, ARCH) : b.cable(p, q, 0.26, ARCH); }
        // 아치 끝은 철판으로 막혀 있다
        if (near) for (const [p, q] of [[s0, at[1]], [s1, at[11]]]) for (const f of [-1, 1]) { const ring = [[p, top(p, o) - 1.2], [q, top(q, o) - 1.2], [q, high(q)], [p, top(p, o) - 0.8]].map(([s, h]) => [s, e(s) + f * 0.3, h]); if (b.mine((p + q) / 2)) m.plate((q > p) === (f < 0) ? ring : ring.reverse(), ARCH); }
        for (let j = 0; j + 1 < line.length; j++) { const [p, q] = [line[j], line[j + 1]]; if (p[2] > top(p[0], o) + 0.6 && q[2] > top(q[0], o) + 0.6 && b.mine((p[0] + q[0]) / 2)) m.line([p[0], p[1], p[2] + 0.75], [q[0], q[1], q[2] + 0.75], "gold", { power: 0.55, size: 0.09, halo: 1.6 }); }
        // 아치의 두 끝을 묶는 옆 거더
        b.rib(tie, 0.7, 2.1, TIE);
      }
      // 두 아치를 잇는 머리 위의 가로보와 K자 가새
      const [l, r] = [rail(-1), rail(1)], up = at.slice(3, 10), h = (s) => high(s) + 0.1, mid = (s) => (l(s) + r(s)) / 2;
      if (!near) { if (!far) for (const s of up) b.cable([s, l(s), h(s)], [s, r(s), h(s)], 0.25, ARCH); continue; }
      b.ties(up, l, r, h, 0.45, 0.7, ARCH);
      up.slice(1).forEach((s, j) => { const p = up[j], [a, c] = j < 3 ? [p, s] : [s, p]; for (const e of [l, r]) b.bar([a, e(a), h(a)], [c, mid(c), h(c)], 0.3, 0.3, ARCH); });
      b.rib([up[0], up[3], up[6]].map((s) => [s, mid(s), h(s)]), 0.3, 0.3, ARCH);
      b.ties(at.slice(0, -1), l, r, (s) => top(s, o) - 1.95, 0.45, 1.6, TIE);
      for (const w of [-4.2, 0, 4.2]) b.rib([s0, s1].map((s) => [s, o + w, top(s, o) - 1.7]), 0.4, 1.1, TIE);
    }
    // 두 갈래 돌 교각: 다리 둘 사이가 아치로 이어진다
    for (const s of P) if (b.mine(s)) {
      const d = lane(b, s, o, 7.7), mid = d.o, high = d.top - 2.85, low = Math.max(b.land(s, mid) + 0.5, high - 5.4), end = s === P[0] || s === P[N];
      if (end) { m.box(s, mid, 5, 19, b.land(s, mid) - 3, high, STONE); continue; }
      for (const k of [-1, 1]) { const tight = b.blocked(s - 3, mid + k * 5.6, d.top); leg(b, s + (tight ? 0.8 : 0), mid + k * 5.6, tight ? 1.5 : 2.5, 3.1, high - 1, STONE, { foot: tight ? 0 : 0.6 }); } // 올림픽대로 곁에서는 조금 비켜 선다
      if (far) { m.box(s, mid, 4.8, 17, low, high, STONE); continue; }
      wall(b, s - 2, s + 2, arched(mid, 8.3, low, high, 2.7, high - 2.4, near ? 8 : 4), STONE);
      m.box(s, mid, 4.8, 18, high - 0.7, high + 0.02, STONE, { under: SHADE });
    }
  }
  // 다리 어귀의 화강석 이름돌
  if (m.lod < 2) for (const [s, o] of [[-0.8, 23.2], [-0.8, -23], [384.6, 23.2], [384.6, -23]]) if (b.mine(s)) {
    const h = Math.max(top(s, o > 0 ? twins[0] : twins[1]), b.land(s, o)), k = s < 100 ? -1 : 1;
    m.box(s, o, 1.5, 1.5, b.land(s, o) - 1, h + 3.1, paint("#C9C5BB", MADE.stone)); m.box(s, o, 1.2, 1.2, h + 3.1, h + 3.7, paint("#C9C5BB", MADE.stone));
    if (near) m.box(s + k * 0.77, o, 0.06, 0.7, h + 0.7, h + 2.5, paint("#34373A", MADE.stone));
  }
  brackets(b, range(8, 378, 6.3), TIE, { under: 2.4 });
  b.lamps(0, b.long, { every: 63.3, tall: 8.5 });
}

// 북쪽(노들섬~이촌동): 나란한 두 콘크리트 거더 다리. 가로대를 낀 두 기둥 틀이 둘씩 짝지어 선다
export function hangangnorth(m) {
  const b = new Bridge(m, [-3068.2, 1315.2], [-2872, 1733.6], { wide: 31 }), P = range(27, 440, 48.8).flatMap((s) => [s, s + 21.6]).filter((s) => s < 452), wet = (s) => b.land(s, 0) < WATER + 0.5, look = paint("#A9A69C", MADE.stone), dark = paint("#8D8A81", MADE.stone);
  const deep = (s) => 2 + 0.9 * Math.max(0, 1 - Math.min(...P.map((p) => Math.abs(p - s))) / 5);
  b.girder(1, b.long - 1, { deep, inset: 0.5, look, under: dark, step: [5, 14, 50] });
  for (const s of P) if (b.mine(s)) for (const d of b.cut(s, [0])) {
    if (d.half < 5 || Math.abs(d.o) > 24) continue;
    const high = d.top - SLAB - 2.85, land = b.land(s, d.o), mid = (high + Math.max(land, WATER)) / 2, far = 4.7;
    if (high - land < 3) { m.box(s, d.o, 3, d.hi - d.lo - 2, land - 2, high, look); continue; }
    for (const k of [-1, 1]) if (!b.blocked(s, d.o + k * far, d.top)) { b.bar([s, d.o + k * far, land - 2], [s, d.o + k * far, high], 2.2, 2.4, look); b.stop(s, d.o + k * far, 2.4, 2.2, high); if (wet(s)) m.box(s, d.o + k * far, 3.4, 3.2, WATER - 3, WATER + 0.7, FOOTING); }
    if (b.blocked(s, d.o + far, d.top) || b.blocked(s, d.o - far, d.top)) { m.box(s, d.o, 2.4, d.hi - d.lo - 1.6, high - 1.4, high, look, { under: dark }); continue; }
    if (m.lod > 1) continue;
    wall(b, s - 1, s + 1, arched(d.o, 7.1, high - 2.6, high, far - 1.15, high - 1.1, m.lod ? 3 : 6), look);
    if (high - land > 9) b.bar([s, d.o - far, mid], [s, d.o + far, mid], 1.3, 1.6, look);
  }
  brackets(b, range(6, 456, 6), dark, { under: 1.9 });
  if (m.lod < 2) for (const [p, q] of b.steps(2, 460, 12)) for (const k of [-1, 1]) { const at = (s) => { const d = lane(b, s, k * 13, 7.7); return [s, (k > 0 ? d.hi : d.lo) + k * 0.2, d.top - 0.9]; }; m.line(at(p), at(q), "violet", { power: 0.4, size: 0.06, halo: 1.3 }); }
  b.lamps(0, b.long, { every: 24.4, tall: 8.5 });
}

// ── 한강철교 ──

const GREEN = paint("#599871", MADE.metal), LEAF = paint("#6E9F7B", MADE.metal), TEAL = paint("#5F9A8C", MADE.metal), STEEL = paint("#A7B0B5", MADE.metal), PIER = paint("#A89E8B", MADE.stone), PALE = paint("#B3AA98", MADE.stone), DARK = paint("#5B6467", MADE.metal), RUST = paint("#7D6754", MADE.stone);

// 가는 부재: 세모나 네모로 깎은 막대라 점이 적게 든다
const stick = (b, p, q, r, look, sides = 3) => { if (p && q && b.mine((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) b.m.rod(p, q, b.m.lod > 1 ? r * 1.7 : r, look, { sides }); };

// 이 줄기의 철길 판을 한 몸으로 묶은 것. 자료가 없거나 물보다 낮은 터무니없는 판이면 null
function track(b, s) {
  const key = Math.round(s * 10), kept = (b.kept ||= new Map());
  if (!kept.has(key)) { const all = b.cut(s, [2]).filter((d) => d.top > WATER + 4); kept.set(key, all.length ? { lo: Math.min(...all.map((d) => d.lo)), hi: Math.max(...all.map((d) => d.hi)), top: Math.max(...all.map((d) => d.top)) } : null); }
  return kept.get(key);
}

// 철길을 품은 트러스 두 장과 그 위의 가새. nodes 마디의 s들, high(s) 판에서 위 현재까지, posts 수직재, slant 양 끝이 기운 기둥인지
function cage(b, nodes, high, look, { posts = true, slant = false, out = 0.55, low = 1.7, back = false } = {}) {
  const { m } = b, near = !m.lod, far = m.lod > 1, deck = nodes.map((s) => track(b, s)), last = nodes.length - 1;
  const at = (i, k, up) => { const d = deck[i]; return d && [nodes[i], k ? (k > 0 ? d.hi + out : d.lo - out) : (d.lo + d.hi) / 2, up ? d.top + high(nodes[i]) : d.top - low]; }, chord = (list, k, up, r) => { for (let i = 0; i + 1 < list.length; i++) { const [p, q] = [at(list[i], k, up), at(list[i + 1], k, up)]; near && p && q ? b.bar(p, q, r * 1.6, r * 1.9, look) : stick(b, p, q, r, look); } };
  const all = nodes.map((_, i) => i), first = slant ? 1 : 0, end = last - first, bend = (i) => i === first || i === end || Math.abs(high(nodes[i - 1]) + high(nodes[i + 1]) - 2 * high(nodes[i])) > (near ? 0.12 : 0.5), tops = all.filter((i) => i >= first && i <= end && (slant ? i === first || i === end : bend(i))), lows = all.filter((i) => i % (near ? 8 : 14) === 0 || i === last), step = m.lod ? 2 : 1;
  // 멀리서는 가운데에 한 장만, 뒤에 가린 다리(back)는 위아래 현재만 그린다
  for (const k of far ? [0] : [-1, 1]) {
    chord(tops, k, true, near ? 0.44 : 0.4);
    chord(lows, k, false, near ? 0.46 : 0.42);
    for (let i = 0; i < last; i += slant ? 1 : step) { const up = slant ? i % 2 === 1 : (i / step) % 2 === 0, j = Math.min(last, i + (slant ? 1 : step)); if (far ? !back && i % 4 < 2 && (!slant || i % 8 < 2 || j === last) : near || !slant || k < 0 || i === 0 || j === last) stick(b, at(i, k, up), at(j, k, !up), slant && (i === 0 || j === last) ? 0.4 : 0.3, look); }
    if (posts) for (const i of all) if (near && (!back || i % 2 === 0) || !far && (i === 0 || i === last) || high(nodes[i]) > 15) stick(b, at(i, k, false), at(i, k, true), high(nodes[i]) > 15 ? 0.5 : 0.26, look);
  }
  if (!near) return;
  // 머리 위의 가로보와 가새, 판 밑의 가로보, 바깥에 매단 점검 통로
  const caps = all.filter((i) => i >= first && i <= end && (!slant || i % 2 === 1));
  caps.forEach((i, n) => { stick(b, at(i, -1, true), at(i, 1, true), high(nodes[i]) > 15 ? 0.42 : 0.24, look); if (n && !back) stick(b, at(caps[n - 1], n % 2 ? 1 : -1, true), at(i, n % 2 ? -1 : 1, true), 0.18, look); });
  for (const i of all) if (deck[i] && high(nodes[i]) > 15) { const d = deck[i], h = d.top + 10; stick(b, [nodes[i], d.lo - out, h], [nodes[i], d.hi + out, h], 0.3, look); }
  for (const i of all.filter((i) => i % (slant ? 4 : 2) === 0)) stick(b, at(i, -1, false), at(i, 1, false), 0.42, DARK);
  if (!slant) for (let n = 0; n + 1 < lows.length; n++) for (const k of deck[lows[n]] && deck[lows[n + 1]] ? [-1, 1] : []) {
    const e = (i, w, h) => { const p = at(lows[i], k, false); return [p[0], p[1] + k * w, p[2] + h]; }, ring = [e(n, 0.4, 0.7), e(n + 1, 0.4, 0.7), e(n + 1, 1.35, 0.7), e(n, 1.35, 0.7)];
    if (b.mine((ring[0][0] + ring[1][0]) / 2, ring[0][1])) { m.plate(k > 0 ? ring : [...ring].reverse(), look); m.plate(k > 0 ? [...ring].reverse() : ring, DARK); }
    stick(b, e(n, 1.35, 1.75), e(n + 1, 1.35, 1.75), 0.05, look);
  }
}

// 양 끝이 둥근 돌 교각. half 가로 반너비, thick 다리 방향의 반두께, tunnel이면 물가에 둥근 굴이 뚫렸다
function pier(b, s, half, thick, look, { tunnel = false, under = 2.2, thin = false, back = false } = {}) {
  const d = track(b, s), { m } = b;
  if (!d || !b.mine(s, (d.lo + d.hi) / 2)) return;
  const mid = (d.lo + d.hi) / 2, land = b.land(s, mid), wet = land < WATER + 0.5, high = d.top - under, n = 6, inner = half - thick;
  if (high - land < 1.5) return;
  if (back && m.lod > 1) return;
  if (m.lod) { m.box(s, mid, thick * 2, half * 2, land - 1.5, high, look); return; }
  b.stop(s, mid, thick * 1.9, half * 1.9, high);
  const low = wet ? WATER : land - 1.5;
  if (thin) { // 북쪽에 촘촘히 선 가는 교각
    m.lathe(s, mid, [[thick * 1.12, low], [thick, high]], look, { n: 10, squash: half / thick });
    if (wet) m.lathe(s, mid, [[thick + 0.8, WATER + 0.7], [thick, WATER + 0.8]], RUST, { n: 10, squash: (half + 0.8) / (thick + 0.8) }), m.lathe(s, mid, [[thick + 0.8, WATER - 1], [thick + 0.8, WATER + 0.7]], RUST, { n: 10, squash: (half + 0.8) / (thick + 0.8) });
    return;
  }
  const body = (lo, hi, more, cap) => { for (const k of [-1, 1]) m.lathe(s, mid + k * inner, [[thick + more, lo], [thick + more, hi], ...(cap ? [[0, hi + 0.01]] : [])], look, { from: k > 0 ? 0 : 180, to: k > 0 ? 180 : 360, n }); m.box(s, mid, (thick + more) * 2, inner * 2, lo, hi, look, { roof: cap ? look : null }); };
  if (tunnel && wet && high - WATER > 8) {
    const hole = half * 0.36, crown = WATER + Math.min(5, (high - WATER) * 0.42);
    for (const k of [-1, 1]) m.lathe(s, mid + k * inner, [[thick, WATER - 2], [thick, high]], look, { from: k > 0 ? 0 : 180, to: k > 0 ? 180 : 360, n });
    wall(b, s - thick, s + thick, arched(mid, inner, WATER - 0.5, high, hole, crown, 8), look);
    for (const k of [-1, 1]) m.lathe(s, mid + (k * (half + hole)) / 2, [[thick + 0.8, WATER - 3], [thick + 0.8, WATER + 0.9], [thick - 0.4, WATER + 1]], RUST, { n: 10, squash: ((half - hole) / 2 + 0.9) / (thick + 0.8) });
  } else {
    body(low, high, 0, false);
    if (wet) m.lathe(s, mid, [[thick + 1.1, WATER - 3], [thick + 1.1, WATER + 0.8], [thick * 0.8, WATER + 0.9]], RUST, { n: 12, squash: (half + 1.2) / (thick + 1.1) });
  }
  body(high - 1.3, high - 0.15, 0.22, true);
}

// 판 옆에 선 강철 거더와 어두운 밑면
function sides(b, from, to, low, high, look, out = 0.3, step = 30) {
  for (const [p, q] of b.steps(from, to, b.m.lod ? 60 : step)) {
    const [d, e] = [track(b, p + 0.05), track(b, q - 0.05)];
    if (!d || !e) continue;
    for (const k of [-1, 1]) for (const f of b.m.lod ? [1] : [1, -1]) { const o = (d) => (k > 0 ? d.hi : d.lo) + k * (out + (f > 0 ? 0.12 : -0.12)), ring = [[p, o(d), d.top + low], [q, o(e), e.top + low], [q, o(e), e.top + high], [p, o(d), d.top + high]]; b.quad(k * f > 0 ? [ring[1], ring[0], ring[3], ring[2]] : ring, [0, k * f, 0], look, q - p, high - low); }
    if (low + high > -2) b.quad([[p, d.hi + out, d.top + low + 0.3], [q, e.hi + out, e.top + low + 0.3], [q, e.lo - out, e.top + low + 0.3], [p, d.lo - out, d.top + low + 0.3]], [0, 0, -1], DARK, q - p, 8);
  }
}

// 나란한 철길 다리 넷. 서쪽부터 초록 트러스(교각 위에서 뾰족하게 솟는다), 잿빛 트러스(같은 꼴), 연둣빛과 청록빛의 곧은 와런 트러스 둘. 북쪽은 모두 강판 거더다
export function hangangrail(m) {
  const [X, Y, U, V] = [-4055, 1095, 0.6607, 0.7506], at = (s, o) => [X + s * U - o * V, Y + s * V + o * U], END = 628, LONG = 1108, small = [...range(END + 26.5, 867, 26.6), ...range(886.5, 1087, 20)];
  // 겹선 다리 둘: 뾰족한 데는 교각 위, 처진 데는 경간 가운데와 이음매
  const units = [58, 248, 438].map((s) => [...split(s, s + 55.5, 8), ...split(s + 55.5, s + 134.5, 12).slice(1), ...split(s + 134.5, s + 190, 8).slice(1)]), peaks = [58, 248, 438].flatMap((s) => [s + 55.5, s + 134.5]), high = (s) => 8.3 + 8.6 * Math.max(0, 1 - Math.min(...peaks.map((p) => Math.abs(p - s))) / 38) ** 2;
  for (const [o0, o1, look, side, stone] of [[31.6, 16, GREEN, TEAL, PIER], [-1.3, -1, STEEL, STEEL, PALE]]) {
    const back = o0 < 0, b = new Bridge(m, at(0, o0), at(LONG, o1), { wide: 4.6 });
    for (const nodes of [split(2, 58, 8), ...units]) cage(b, nodes, high, look, { back });
    sides(b, 2, END, -2.3, -1.3, look, 0.1, 60);
    for (const s of [30, 58, ...units.flatMap((u) => [u[8], u[20], u[28]])]) pier(b, s, s % 1 ? 6.6 : 6, 2.2, stone, { tunnel: peaks.includes(s), under: 2.4, back });
    sides(b, END, LONG, -2.1, 0.75, side);
    for (const s of small) pier(b, s, 5, 1.3, stone, { thin: true, back });
  }
  // 외선 다리 둘
  for (const [list, look, stone] of [[[[0, -31.4], [LONG, -13.4]], LEAF, PALE], [[[0, -60.4], [313, -57.4], [END, -47.4], [950, -21.5], [LONG, -18.2]], TEAL, PIER]]) {
    const back = list.length < 3;
    list.slice(1).forEach(([to], i) => {
      const [from] = list[i], b = new Bridge(m, at(...list[i]), at(...list[i + 1]), { wide: 3.4 });
      for (let n = 0; n < 10; n++) if (61 + 63 * n > from && 61 + 63 * n <= to) { cage(b, split(-2 + 63 * n + 0.4 - from, 61 + 63 * n - 0.4 - from, 14), () => 8.6, look, { posts: false, slant: true, out: 0.5, back }); pier(b, 61 + 63 * n - from, 4.2, 2.1, stone, { under: 2.4, back }); }
      if (from < END) sides(b, 0, Math.min(to, END) - from, -2.3, -1.3, look, 0.1, 60);
      if (to > END) sides(b, Math.max(END, from) - from, to - from, -2, 0.7, look);
      for (const s of small) if (s >= from && s < to) pier(b, s - from, 3, 1.2, stone, { thin: true, back });
    });
  }
}

// ── 서강대교 ──

const VERMILION = paint("#B4503F", MADE.metal), WHITE = paint("#C6C8C4", MADE.metal), TAN = paint("#B2AA99", MADE.stone);

// 여의도에서 밤섬을 지나 마포까지: 콘크리트 상자 거더가 60m마다 네모 기둥에 얹히고, 밤섬과 마포 사이는 안으로 기운 붉은 닐센 아치가 한 번에 건넌다
export function seogangbridge(m) {
  const b = new Bridge(m, [-6357.6, 2905.1], [-5707, 4146], { wide: 19, piers: false }), A = 1044, Z = 1195, END = 1236, near = !m.lod, far = m.lod > 1, mid = (A + Z) / 2;
  b.own(0, END);
  const out = (s, k) => b.edge(s, k, 12, 16) + k * 1.5, top = (s) => b.top(s, 12);
  b.girder(2, A - 1, { deep: 3.1, inset: 2.5, lean: 1, step: far ? 60 : 15 });
  b.girder(Z + 1, END, { deep: 3.1, inset: 2.5, lean: 1, step: 15 });
  b.piers([...range(20, 980, 60), 1232], { n: 1, r: 0, wide: 5.4, deep: 3.2, cap: near ? [0.9, 3.7, 0.42] : null, foot: null, look: TAN, under: 3.1 });
  // 아치: 두 갈비가 꼭대기에서 거의 맞닿게 기운다
  const RISE = 35, rib = (u, k) => { const s = A + (Z - A) * u, h = RISE * 4 * u * (1 - u); return [s, out(s, k) - (k * h * 13.3) / RISE, top(s) - 0.9 + h]; }, n = near ? 28 : far ? 12 : 16, us = split(0, 1, n);
  for (const k of [-1, 1]) {
    const line = us.map((u) => rib(u, k));
    b.rib(line, 1.5, (i) => 2.5 - 0.7 * Math.sin(us[i] * Math.PI), VERMILION);
    b.rib(split(A - 1, Z + 1, far ? 2 : 6).map((s) => [s, out(s, k), top(s) - 1.7]), 1.3, 2.9, WHITE);
    // 닐센 아치의 엇갈린 케이블
    if (!far) for (let i = 1; i < 21; i++) { const u = i / 21, s = A + (Z - A) * u, foot = [s, out(s, k), top(s) - 0.3], lean = 0.068 * Math.min(1, 9 * u * (1 - u)); for (const d of near || i % 2 ? [-lean, lean] : []) if (u + d > 0.02 && u + d < 0.98) b.cable(foot, rib(u + d, k), near ? 0.09 : 0.14); }
    if (!far) for (let i = 0; i < n; i++) { const [p, q] = [line[i], line[i + 1]], up = (e, f) => [...m.at([e[0], e[1] + k * 0.8]), e[2] + f]; if (b.mine((p[0] + q[0]) / 2)) m.glow.sweep([up(p, -1), up(q, -1), up(q, 1.1), up(p, 1.1)], m.way([0, k]), "#FF7A52", { power: 0.75 }); }
  }
  for (const d of [-49, -22, 22, 49]) { const u = (mid + d - A) / (Z - A); b.bar(rib(u, -1), rib(u, 1), 1.3, 1.5, VERMILION); }
  if (near) for (const s of split(A + 4, Z - 4, 19)) b.bar([s, out(s, -1), top(s) - 1.9], [s, out(s, 1), top(s) - 1.9], 0.7, 1.6, WHITE);
  if (near) for (const w of [-6, 0, 6]) b.rib(split(A, Z, 3).map((s) => [s, w, top(s) - 1.8]), 0.6, 1.2, WHITE);
  // 아치를 받치는 큰 교각
  for (const s of [A - 1.5, Z + 1.5]) if (b.mine(s)) {
    const [r, l] = [out(s, -1), out(s, 1)], high = top(s) - 3.2, land = b.land(s, 0), wet = land < WATER + 0.5;
    if (high - land < 4) continue;
    m.box(s, (l + r) / 2, 5.4, l - r + 3, high - 3, high, TAN, { under: SHADE });
    for (const o of [r + 3.2, l - 3.2]) { m.box(s, o, 4.6, 6, land - 2, high - 3, TAN); b.stop(s, o, 4.6, 6, high); if (wet) m.box(s, o, 7, 8.4, WATER - 3, WATER + 0.8, FOOTING); }
  }
  b.lamps(0, END, { every: 40, tall: 10 });
}

// ── 양화대교 ──

const LIME = paint("#8A9A68", MADE.metal), MOSS = paint("#5F6B55", MADE.metal), CHALK = paint("#C9C9C1", MADE.stone), IVORY = paint("#D6D8D4", MADE.metal);

// 밤에 교각의 면을 위에서 비춘다. ws 다리 방향, wo 가로의 반너비
function bathe(b, s, o, ws, wo, low, high, hue, power = 0.5, round = false) {
  if (b.m.lod || !b.mine(s)) return;
  const c = round ? range(0, 7, 1).map((i) => [s + Math.cos((i * Math.PI) / 4) * ws * 1.09, o + Math.sin((i * Math.PI) / 4) * wo * 1.09]) : [[s - ws, o - wo], [s + ws, o - wo], [s + ws, o + wo], [s - ws, o + wo]];
  c.forEach((p, i) => b.m.wash(p, c[(i + 1) % c.length], high, low, hue, { power }));
}

// 흰 콘크리트 문틀 교각: 찻길 판마다 두 기둥, 머리는 양 끝이 날개처럼 들렸다
function gate(b, list, { deep = 2.5, leg = 2.2, far = 3.7, round = false, look = CHALK, night = null } = {}) {
  const { m } = b;
  for (const s of list) if (b.mine(s)) for (const d of b.cut(s, [0])) {
    if (d.half < 5) continue;
    const high = d.top - SLAB - deep + 0.05, land = b.land(s, d.o), wet = land < WATER + 0.5, w = d.half - 1, H = (o, h) => [d.o + o, high + h];
    if (high - land < 3) continue;
    const legs = [-far, far].filter((o) => !b.blocked(s, d.o + o, d.top));
    if (!legs.length) continue;
    if (m.lod < 2) wall(b, s - 1.1, s + 1.1, [H(-w, -0.9), H(-far - 1.4, -2.3), H(1.4 - far, -2.3), H(2.5 - far, -1.5), H(far - 2.5, -1.5), H(far - 1.4, -2.3), H(far + 1.4, -2.3), H(w, -0.9), H(w, 0), H(-w, 0)], look);
    for (const o of legs) {
      if (round) m.lathe(s, d.o + o, [[leg / 2, land - 1.5], [leg / 2, high - 2]], look, { n: [12, 8, 5][m.lod] });
      else m.box(s, d.o + o, leg, leg, land - 1.5, m.lod > 1 ? high : high - 1.5, look);
      if (!m.lod && !round) m.box(s, d.o + o, leg + 0.4, leg + 0.4, land - 1.5, Math.max(land, WATER) + 2.6, look);
      if (round && wet && m.lod < 2) m.lathe(s, d.o + o, [[leg, WATER - 2], [leg, WATER + 0.5], [0, WATER + 0.55]], FOOTING, { n: m.lod ? 8 : 14 });
      if (night) bathe(b, s, d.o + o, leg / 2, leg / 2, Math.max(land, WATER), high - 2.2, night, 0.45, round);
      b.stop(s, d.o + o, leg, leg, high);
    }
    if (wet && !round && m.lod < 2) m.box(s, d.o, 4.6, far * 2 + 5, WATER - 3, WATER + 0.7, FOOTING);
  }
}

// 풀빛 강판 거더: 판 가장자리에서 조금 들어온 옆판과 세로 보강재
function lime(b, from, to) {
  b.girder(from, to, { deep: 2.5, inset: 1, look: LIME, under: MOSS, step: [20, 40, 80] });
  if (!b.m.lod) for (const s of range(from + 3, to - 3, 6)) if (b.mine(s)) { const d = b.body(s, { kinds: [0] }); if (d) for (const k of [-1, 1]) { const o = (k > 0 ? d.hi : d.lo) - k * 0.95; stick(b, [s, o, d.top - 1.3], [s, o, d.top - 3.4], 0.14, LIME); } }
}

// 북쪽(선유도~합정동): 42m마다 문틀 교각이 서다가 뱃길 위 112m를 흰 아치가 건넌다. 아치 사이는 X자 가새가 덮는다
export function yanghwabridge(m) {
  const b = new Bridge(m, [-8058.2, 3995.1], [-7579.2, 4491.1], { wide: 24, piers: false }), END = 662, A = 243, Z = 355, near = !m.lod, far = m.lod > 1;
  b.own(18, END);
  lime(b, 20, 222);
  lime(b, 376, END);
  gate(b, [36, 77, 118.5, 160, 201.5, 396.5, 438, 479.5, 521, 562, 603, 636]);
  const decks = (s) => [lane(b, s, 7.4, 7.5), lane(b, s, -7.4, 7.5)], [l, r] = decks((A + Z) / 2), gap = l.lo - r.hi, twin = gap > 2.6, top = (s) => b.top(s, 12);
  // 갈비: 바깥 둘, 가운데는 두 다리의 것이 나란하거나(사이가 좁으면) 하나로 붙는다
  const ribs = [{ o: (s) => decks(s)[0].hi + 0.9, k: 1 }, ...(twin ? [{ o: (s) => decks(s)[0].lo - 0.7, k: 0 }, { o: (s) => decks(s)[1].hi + 0.7, k: 0 }] : [{ o: (s) => (decks(s)[0].lo + decks(s)[1].hi) / 2, k: 0 }]), { o: (s) => decks(s)[1].lo - 0.9, k: -1 }];
  const high = (s) => { const u = (s - A) / (Z - A); return top(s) - 0.8 + 17.8 * 4 * u * (1 - u); }, line = split(A, Z, near ? 24 : far ? 10 : 14);
  for (const { o, k } of ribs) {
    b.rib(line.map((s) => [s, o(s), high(s)]), k || twin ? 1.1 : 0.9, 1.5, IVORY);
    if (k) b.rib([222, 232, A, 299, Z, 366, 376].map((s) => [s, o(s) + k * 0.1, top(s) - 1.5]), 1.2, (i) => [1.6, 2.7, 3, 3, 3, 2.7, 1.6][i], IVORY);
    if (!far) for (const s of split(A, Z, 20).slice(2, -2)) b.cable([s, o(s), top(s) + 0.2], [s, o(s), high(s)], near ? 0.1 : 0.16, IVORY);
    if (k && !far) for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], up = (s, f) => [...m.at([s, o(s) + k * 0.58]), high(s) + f]; if (b.mine((p + q) / 2)) m.glow.sweep([up(p, -0.75), up(q, -0.75), up(q, 0.85), up(p, 0.85)], m.way([0, k]), "white", { power: 0.45 }); }
  }
  const nets = twin ? [[0, 1], [2, 3]] : [[0, 1], [1, 2]], nodes = split(A + 13, Z - 13, far ? 3 : 10);
  for (const [i, j] of nets) for (let n = 0; n + 1 < nodes.length; n++) { const [s, t] = [nodes[n], nodes[n + 1]], at = (q, e) => [e, ribs[q].o(e), high(e)]; near ? (b.bar(at(i, s), at(j, t), 0.5, 0.5, IVORY), b.bar(at(j, s), at(i, t), 0.5, 0.5, IVORY)) : (stick(b, at(i, s), at(j, t), 0.3, IVORY), stick(b, at(j, s), at(i, t), 0.3, IVORY)); }
  // 아치 밑의 바닥틀과 받침 교각
  b.girder(222, 376, { deep: 2.2, inset: 1.4, look: IVORY, under: MOSS, step: far ? 80 : 30 });
  for (const s of [A, Z]) if (b.mine(s)) {
    const [lo, hi] = [ribs[ribs.length - 1].o(s) - 1, ribs[0].o(s) + 1], h = top(s) - 3.1, land = b.land(s, 0), wet = land < WATER + 0.5;
    if (h - land < 4) continue;
    m.box(s, (lo + hi) / 2, 4, hi - lo, h - 2.4, h, CHALK, { under: SHADE });
    for (const o of [lo + 1.9, lo + (hi - lo) * 0.36, lo + (hi - lo) * 0.64, hi - 1.9]) { m.box(s, o, 3.4, 3.4, land - 2, h - 2.4, CHALK); b.stop(s, o, 3.4, 3.4, h); }
    if (wet) m.box(s, (lo + hi) / 2, 6.4, hi - lo + 3, WATER - 3, WATER + 0.9, FOOTING);
  }
  brackets(b, range(24, 658, 6), LIME, { under: 2 });
  b.lamps(20, END, { every: 41, tall: 9.5 });
}

// 남쪽(양평동~선유도): 같은 풀빛 거더가 25m마다 문틀 교각에 얹힌다
export function yanghwasouth(m) {
  const b = new Bridge(m, [-8451, 3348.5], [-8110, 3908.5], { wide: 19, piers: false });
  b.own(402, 664);
  lime(b, 402, 664);
  gate(b, range(413.4, 640, 24.7));
  brackets(b, range(405, 662, 6), LIME, { under: 2 });
  b.lamps(402, 664, { every: 41, tall: 9.5 });
}

// ── 당산철교 ──

const SNOW = paint("#D2D5D2", MADE.stone), MESH = paint("#6B7276", MADE.metal);

// 2호선: 교각마다 아치처럼 깊어지는 흰 상자 거더가 90m씩 건너뛰고, 골이 팬 기둥 묶음이 납작한 원판 위에 선다
export function dangsanrail(m) {
  const b = new Bridge(m, [-7993.5, 3283], [-7360.8, 4195.1], { wide: 7, piers: false }), S0 = 110, A = 227, Z = 955, END = 1092, P = range(305, 1025.5, 90), near = !m.lod;
  b.own(S0, END);
  const deep = (s) => (s > 1070 ? 0.8 : 2.5) + 3.6 * Math.max(0, 1 - Math.max(0, Math.min(...P.map((p) => Math.abs(p - s))) - 3) / 40) ** 2, track0 = (s) => { const d = track(b, s); return d ? d.top : 6; };
  b.girder(A, END, { deep, inset: 0.5, lean: 0.5, look: SNOW, under: SHADE, each: false, kinds: [2], step: [6, 11, 22] });
  sides(b, S0, A, -2.6, 1.5, SNOW);
  for (const s of [137, 181, 226, ...P, 1069]) {
    const d = track(b, s);
    if (!d || !b.mine(s)) continue;
    const mid = (d.lo + d.hi) / 2, high = d.top - SLAB - (s < A ? 1.6 : deep(s)) + 0.05, land = b.land(s, mid), wet = land < WATER + 0.5, big = P.includes(s) ? 1 : 0.75;
    if (high - land < 3 || b.blocked(s, mid, d.top)) continue;
    m.box(s, mid, 3.4 * big, 5.6 * big, land - 1.5, high - 1, CHALK);
    if (!m.lod) { for (const k of [-1, 1]) m.box(s, mid + k * 1.9 * big, 4.4 * big, 1.5 * big, land - 1.5, high - 1.1, CHALK); m.box(s, mid, 2 * big, 6.8 * big, land - 1.5, high - 1.1, CHALK); }
    m.box(s, mid, 4.8 * big, 7.4 * big, high - 1.2, high, CHALK, { under: SHADE });
    if (wet && m.lod < 2) m.lathe(s, mid, [[4.2, WATER - 2], [4.2, WATER + 0.5], [0, WATER + 0.6]], FOOTING, { n: near ? 18 : 10, squash: 2.1 });
    b.stop(s, mid, 4.4 * big, 6.8 * big, high);
    if (wet) bathe(b, s, mid, 2.25 * big, 3.45 * big, Math.max(land, WATER + 0.5), high - 1.2, "gold", 0.55);
  }
  // 밤에는 교각 위의 거더가 파르스름하게 밝다
  for (const p of P) for (const k of [-1, 1]) b.shine(split(p - 24, p + 24, 12), (s) => { const d = track(b, s); return d ? (k > 0 ? d.hi - 0.4 : d.lo + 0.4) : 0; }, (s) => track0(s) - SLAB - deep(s), (s) => track0(s) - SLAB, k, "cyan", { power: 0.35 });
  // 전차선 기둥
  if (m.lod < 2) for (const s of range(A + 28, Z - 8, 30)) { const d = track(b, s); if (d) { for (const o of [d.lo - 0.15, d.hi + 0.15]) { stick(b, [s, o, d.top - 0.6], [s, o, d.top + 7.2], 0.14, MESH); if (near && b.mine(s)) m.spot([s, o, d.top + 1.6], "white", { size: 0.8, power: 0.7 }); } if (near) stick(b, [s, d.lo - 0.15, d.top + 6.5], [s, d.hi + 0.15, d.top + 6.5], 0.09, MESH); } }
  // 합정 쪽 끝은 소음을 막는 벽이 점점 높아지다가 둥근 뼈대가 덮는다
  const wallTop = (s) => 0.6 + 4.4 * Math.min(1, Math.max(0, (s - Z) / 25));
  if (m.lod < 2) for (const [p, q] of b.steps(Z, END, near ? 9 : 27)) { const [d, e] = [track(b, p + 0.05), track(b, q - 0.05)]; if (d && e) for (const k of [-1, 1]) for (const f of [-1, 1]) { const o = (d) => (k > 0 ? d.hi : d.lo) + k * (0.35 + f * 0.08), ring = [[p, o(d), d.top - 1], [q, o(e), e.top - 1], [q, o(e), e.top + wallTop(q)], [p, o(d), d.top + wallTop(p)]]; b.quad(k * f > 0 ? [ring[1], ring[0], ring[3], ring[2]] : ring, [0, k * f, 0], MESH, q - p, 4); } }
  if (near) for (const s of range(980, END - 2, 4)) { const d = track(b, s); if (d) { const [l, r] = [d.lo - 0.35, d.hi + 0.35], c = [[l, 4.8], [l + 1.6, 6.6], [(l + r) / 2, 7.3], [r - 1.6, 6.6], [r, 4.8]].map(([o, h]) => [s, o, d.top + h]); for (let i = 0; i < 4; i++) stick(b, c[i], c[i + 1], 0.16, MESH); } }
}

// ── 원효대교 ──

const SAND = paint("#B9B2A2", MADE.stone);

// 100m마다 V자 교각이 서고, 상자 거더가 교각 위에서 깊어졌다가 가운데에서 얇아진다
export function wonhyobridge(m) {
  const b = new Bridge(m, [-4982, 1830], [-3835.3, 2586], { wide: 15, piers: false }), S0 = 262, END = 1392, P = range(318, 1318, 100), near = !m.lod, top = (s) => b.top(s, 10);
  b.own(S0, END);
  const deep = (s) => 2.3 + 3.2 * Math.max(0, 1 - Math.max(0, Math.min(...P.map((p) => Math.abs(p - s))) - 8) / 41) ** 2, side = (s, k) => { const d = b.body(s, { kinds: [0] }); return d ? (k > 0 ? d.hi : d.lo) : k * 8; };
  b.girder(S0 + 1, END - 1, { deep, inset: 2.6, lean: 0.8, look: SAND, under: SHADE, each: false, kinds: [0], step: [7, 14, 25] });
  for (const p of P) if (b.mine(p)) {
    const mid = (side(p, 1) + side(p, -1)) / 2, half = (side(p, 1) - side(p, -1)) / 2 - 3.6, high = top(p) - SLAB - deep(p) + 0.2, low = Math.max(WATER, b.land(p, mid)) + 0.6;
    if (high - low < 4) continue;
    for (const e of [-1, 1]) {
      b.rib([[p + e * 2.4, mid, low - 1], [p + e * 7.6, mid, high]], (i) => (i ? half * 2 : half * 1.6), (i) => (i ? 3.4 : 2.3), SAND);
      // 밤에는 V가 노랗게, 거더는 희게 빛난다
      if (near) for (const k of [-1, 1]) { const at = (s, h, w) => [...m.at([s, mid + k * w]), h]; m.glow.sweep([at(p + e * 2.4 - 1.2, low, half * 0.8), at(p + e * 2.4 + 1.2, low, half * 0.8), at(p + e * 7.6 + 1.7, high, half), at(p + e * 7.6 - 1.7, high, half)], m.way([0, k]), "gold", { power: 0.6 }); }
    }
    b.stop(p, mid, 9, half * 1.8, high);
    m.box(p, mid, 11, half * 1.6 + 3.4, WATER - 3, low - 0.1, FOOTING);
  }
  for (const k of [-1, 1]) b.shine(range(S0 + 8, END - 8, 11), (s) => side(s, k) - k * 2.5, (s) => top(s) - SLAB - deep(s), (s) => top(s) - SLAB, k, "white", { power: 0.4 });
  // 둔치 쪽 끝을 받치는 문틀 교각
  b.piers([272, 1384], { whole: true, kinds: [0], n: 3, r: 0, wide: 2.2, deep: 2.4, spread: 0.72, cap: [1.8, 2.8, 0.84], look: SAND, under: 2.3 });
  brackets(b, range(S0 + 4, END - 4, 8), SAND, { under: 1.6 });
  b.lamps(S0, END, { every: 50, tall: 10 });
}

// ── 마포대교 ──

const SKY = paint("#8C9CAC", MADE.metal), NAVY = paint("#4C565F", MADE.metal), WOOD = paint("#8D7F6C", MADE.wood);

// 나란한 두 강철 상자 거더 다리: 하늘빛 거더, 둥근 기둥 둘에 날개 같은 머리를 얹은 교각, 난간 밖으로 내민 나무 전망 쉼터
export function mapobridge(m) {
  const b = new Bridge(m, [-5538.7, 2668.7], [-4755.4, 3286.7], { wide: 27, piers: false }), S0 = 20, END = 1085, P = [...range(57, 369.5, 62.5), ...range(439.5, 1069.5, 70)], near = !m.lod;
  b.own(S0, END);
  b.girder(S0, END, { deep: 2.7, inset: 1.3, look: SKY, under: SKY, step: [30, 40, 80] });
  gate(b, P, { deep: 2.7, leg: 2.8, far: 5, round: true, look: SAND, night: "gold" });
  if (near) for (const o of [12.7, -12.7]) {
    const at = (w) => (s) => lane(b, s, o, 9).o + w, h = (s) => lane(b, s, o, 9).top - SLAB - 2.72; // 상자들 사이의 어두운 골
    for (const w of [-3.6, 1.6]) b.floor(S0, END, at(w), at(w + 2), h, NAVY, { down: true, step: 30 });
    const k = Math.sign(o), edge = (s) => { const d = lane(b, s, o, 9); return [s, (k > 0 ? d.hi : d.lo) - k * 1.22, d.top]; };
    for (const s of range(S0 + 4, END - 4, 7)) if (b.mine(s)) { const [p, q] = [edge(s - 0.8), edge(s + 0.8)], up = ([s, e, t], f) => [...m.at([s, e]), t + f]; m.glow.sweep([up(p, -3.6), up(q, -3.6), up(q, -1.3), up(p, -1.3)], m.way([0, k]), "#4C9BFF", { power: 0.9 }); }
  }
  // 전망 쉼터: 볼록하게 내민 나무 옆판과 바닥, 비스듬한 지붕
  for (const [k, from, to] of [[1, 456, 590], [-1, 950, 1070]]) {
    const n = m.lod ? 8 : 14, list = split(from, to, n), rim = (s, more) => { const d = lane(b, s, k * 12.7, 9), f = b.cut(s, [1]).find((q) => k * q.o > k * d.o && Math.abs(q.top - d.top) < 2.5 && k * q.o < k * d.o + 14), u = (s - from) / (to - from); return (k > 0 ? Math.max(d.hi, f ? f.hi : -99) : Math.min(d.lo, f ? f.lo : 99)) + k * (0.25 + more * Math.sin(u * Math.PI) ** 0.8); }, top = (s) => lane(b, s, k * 12.7, 9).top;
    for (let i = 0; i < n; i++) {
      const [p, q] = [list[i], list[i + 1]];
      if (!b.mine((p + q) / 2)) continue;
      const v = (s, more, h) => [s, rim(s, more), top(s) + h], out = [v(p, 2.6, -2.2), v(q, 2.6, -2.2), v(q, 4.4, 1.25), v(p, 4.4, 1.25)], base = [v(p, 0, -1.2), v(q, 0, -1.2), v(q, 2.6, -2.2), v(p, 2.6, -2.2)], deck = [v(p, 0, -0.1), v(p, 4.2, -0.1), v(q, 4.2, -0.1), v(q, 0, -0.1)];
      const flip = (r) => (k > 0 ? [...r].reverse() : r);
      m.plate(flip(out), WOOD); m.plate(flip(out).reverse(), WOOD); m.plate(k > 0 ? base : [...base].reverse(), NAVY); m.plate(k > 0 ? [...deck].reverse() : deck, WOOD);
    }
    const c = (from + to) / 2, roof = (s, w, h) => [s, rim(s, 0) + k * w, top(s) + h];
    if (m.lod < 2 && b.mine(c)) {
      const slab = [roof(c - 22, 0.6, 3), roof(c + 22, 0.6, 3.9), roof(c + 22, 3.6, 3.5), roof(c - 22, 3.6, 2.7)], face = k > 0 ? [...slab].reverse() : slab;
      m.plate(face, STEEL); m.plate([...face].reverse().map(([s, o, h]) => [s, o, h - 0.35]), STEEL);
      for (let i = 0; i < 4; i++) { const [p, q] = [face[i], face[(i + 1) % 4]]; m.plate([[p[0], p[1], p[2] - 0.35], [q[0], q[1], q[2] - 0.35], q, p], STEEL); }
      if (near) for (const s of split(c - 20, c + 20, 5)) for (const w of [0.8, 3.3]) stick(b, roof(s, w, -0.1), roof(s, w, 2.7), 0.09, STEEL);
    }
  }
  b.lamps(S0, END, { every: 40, tall: 10, hue: "#FFD08A" });
}
