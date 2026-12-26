// 3D 임장에서 한강 다리마다 다른 겉모양을 짓는 연장: 교각, 거더, 트러스, 아치, 주탑, 케이블.
// 차가 달리는 판과 난간은 지도 자료로 tour-span.js가 깐다. 여기서는 판을 건드리지 않고 그 위와 아래와 옆에 덧붙인다.
// 판의 높이와 폭은 지을 때 판에서 읽으므로(cut, body) 자료가 바뀌어도 모양이 따라간다. 숫자로 적어 두지 않는다.
// 자리는 [s, o, h]다: s 다리의 시작(from)에서 to 쪽으로 잰 거리, o 가운데 줄에서 왼쪽으로 잰 거리, h 바다에서 잰 높이(m).
// 다리는 여러 조각에 걸치므로 부재 하나는 제 s가 든 400m 칸에서만 짓는다(mine). 아래의 연장들은 스스로 그렇게 나눈다.
import { laid } from "./tour-span.js?v=20261227mark12";
import { MADE, paint } from "./tour-world.js?v=20261227mark12";

export const WATER = -11, SLAB = 1.1; // 한강의 수면(m), 찻길 판의 두께
export const CONCRETE = paint("#B9B6AD", MADE.stone), SHADE = paint("#908D85", MADE.stone), FOOTING = paint("#8B8881", MADE.stone), CABLE = paint("#D9DCDC", MADE.metal);
const CELL = 400, cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1e-9; return v.map((x) => x / l); }, plus = (p, ...more) => more.reduce((s, [v, k]) => s.map((x, i) => x + v[i] * k), p), of = (v, ...a) => (typeof v === "function" ? v(...a) : v);

export class Bridge {
  // from, to: 곧은 구간의 두 끝 [x, y](자리표의 자리). wide: 가운데 줄에서 이만큼 안의 나란한 판이 이 다리의 것이다
  constructor(m, from, to, { wide = 30, piers = true } = {}) {
    m.frame(from[0], from[1], to[0] - from[0], to[1] - from[1]);
    Object.assign(this, { m, wide, long: Math.hypot(to[0] - from[0], to[1] - from[1]), cell: (m.part?.at || [m.ox, m.oy]).map((v) => Math.floor(v / CELL)), rows: [] });
    if (piers) this.own(0, this.long);
    const into = ([x, y]) => { const dx = x - m.x, dy = y - m.y; return [dx * m.ux + dy * m.uy, dy * m.ux - dx * m.uy]; }, edge = ([x, y]) => [x + m.ox, y + m.oy].some((v) => Math.abs(v - Math.round(v / CELL) * CELL) < 1);
    (m.spans?.list || []).forEach((d, n) => {
      if (laid(d) || d.kind > 2) return;
      const p = d.pts.map(into), last = p.length - 1;
      for (let i = 0; i < last; i++) {
        const [a, b] = [p[i], p[i + 1]], ds = b[0] - a[0], l = Math.hypot(ds, b[1] - a[1]);
        if (l < 0.3 || Math.abs(ds) < l * 0.93 || Math.min(Math.abs(a[1]), Math.abs(b[1])) > wide) continue;
        const [f, t, hf, ht] = ds > 0 ? [a, b, d.top[i], d.top[i + 1]] : [b, a, d.top[i + 1], d.top[i]], row = { n, kind: d.kind, half: d.half, s0: f[0], s1: t[0], o: f[1], do: (t[1] - f[1]) / Math.abs(ds), h: hf, dh: (ht - hf) / Math.abs(ds), lanes: d.lanes, real: true };
        this.rows.push(row);
        // 조각의 끝에서 잘린 판은 그 방향으로 조금 더 이어진다고 본다
        for (const [k, q, at] of [[0, a, i === 0 && edge(d.pts[0])], [1, b, i === last - 1 && edge(d.pts[last])]]) if (at) this.rows.push((k ? ds > 0 : ds < 0) ? { ...row, s0: q[0], s1: q[0] + 160, o: q[1], h: k ? d.top[last] : d.top[0], real: false } : { ...row, s0: q[0] - 160, s1: q[0], o: q[1] - row.do * 160, h: (k ? d.top[last] : d.top[0]) - row.dh * 160, real: false });
      }
    });
  }

  // 지도의 기둥(tour-span.js)을 빼는 구간. 여기에는 제 교각을 세워야 한다
  own(s0, s1) { const { m } = this; (m.strips ||= []).push({ x: m.x, y: m.y, ux: m.ux, uy: m.uy, s0, s1, wide: this.wide }); }

  mine(s, o = 0) { const { m } = this, [x, y] = m.at([s, o]); return Math.floor((x + m.ox) / CELL) === this.cell[0] && Math.floor((y + m.oy) / CELL) === this.cell[1]; }
  land(s, o = 0) { return this.m.foot(s, o); } // 땅(강바닥)의 높이

  // s를 지나는 판들, 오른쪽에서 왼쪽으로: { n, kind 0 찻길 1 걷는 길 2 철길, o 가운데, half, lo, hi 두 가장자리, top 높이 }
  cut(s, kinds = [0, 2]) {
    const out = [];
    for (const real of [true, false]) for (const r of this.rows) {
      if (r.real !== real || s < r.s0 || s >= r.s1 || !kinds.includes(r.kind)) continue;
      const o = r.o + r.do * (s - r.s0), top = r.h + r.dh * (s - r.s0);
      if (Math.abs(o) > this.wide || out.some((q) => (q.n === r.n || !real) && Math.abs(q.o - o) < Math.max(1.5, q.half) && Math.abs(q.top - top) < 3)) continue;
      out.push({ n: r.n, kind: r.kind, half: r.half, lanes: r.lanes, o, top, lo: o - r.half, hi: o + r.half });
    }
    return out.sort((a, b) => a.o - b.o);
  }

  // 나란히 붙은 판을 한 몸으로 묶은 것들 [{ lo, hi, top, decks }]. 틈이 gap보다 넓거나 높이가 2.5m 넘게 다르면 따로 센다
  bodies(s, { gap = 1.5, kinds = [0, 2] } = {}) {
    const out = [];
    for (const d of this.cut(s, kinds)) {
      const last = out.find((b) => d.lo - b.hi < gap && b.lo - d.hi < gap && Math.abs(b.top - d.top) < 2.5);
      if (last) { last.lo = Math.min(last.lo, d.lo); last.hi = Math.max(last.hi, d.hi); last.top = Math.max(last.top, d.top); last.decks.push(d); } else out.push({ lo: d.lo, hi: d.hi, top: d.top, decks: [d] });
    }
    return out;
  }

  // 다리 전체의 두 가장자리와 높이 { lo, hi, top }. 판이 없는 자리면 null
  body(s, more) { const all = this.bodies(s, { gap: 12, ...more }); return all.length ? all.reduce((a, b) => (b.hi - b.lo > a.hi - a.lo ? b : a)) : null; }

  // k쪽(1 왼쪽, -1 오른쪽) 가장자리의 자리. 걷는 길까지 넣어 재고, 판이 없거나 진입로가 붙어 부푼 데서는 least~most(가운데에서 잰 거리)로 묶는다
  edge(s, k, least = 0, most = this.wide) {
    const all = this.bodies(s, { gap: 3, kinds: [0, 1, 2] }), d = all.length && all.reduce((a, b) => (b.hi - b.lo > a.hi - a.lo ? b : a));
    return k * Math.min(most, Math.max(least, d ? k * (k > 0 ? d.hi : d.lo) : least));
  }

  // 판의 높이. 판이 없는 자리에서는 other
  top(s, other = 6) { return this.body(s)?.top ?? other; }

  // 판을 따라 이어지는 면의 토막 길이: 멀리서는 길게 끊어 점을 아낀다. 단계마다 정한 길이 셋을 주면 그대로 쓴다
  pace(step) { return Array.isArray(step) ? step[this.m.lod] : step * [1, 1.6, 3][this.m.lod]; }

  // from에서 to까지 step 남짓으로 고르게 나눈 토막들 [s0, s1] 가운데 이 칸의 것
  steps(from, to, step) { const n = Math.max(1, Math.round((to - from) / step)); return Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]).filter(([a, b]) => this.mine((a + b) / 2)); }

  // ── 부재 ──

  quad(pts, n, look, u = 0, v = 0) { const { m } = this, pile = m.pileOf(look), [a, b, c, d] = pts.map((p, i) => m.point(pile, p, Array.isArray(n[0]) ? n[i] : n, i === 1 || i === 2 ? u : 0, i > 1 ? v : 0, 0, 0, look)); pile.quad(a, b, c, d); }

  // 네모난 막대. wide는 가로 폭, tall은 세로 두께(곧게 선 막대에서는 다리 방향)
  bar(p, q, wide, tall, look, ends = false) {
    if (!this.mine((p[0] + q[0]) / 2)) return;
    const d = unit(q.map((v, i) => v - p[i])), long = Math.hypot(...q.map((v, i) => v - p[i])), flat = Math.hypot(d[0], d[1]), u = flat < 0.05 ? [0, 1, 0] : [-d[1] / flat, d[0] / flat, 0], w = cross(d, u), at = (e, i, j) => plus(e, [u, (i * wide) / 2], [w, (j * tall) / 2]);
    this.quad([at(q, 1, -1), at(p, 1, -1), at(p, 1, 1), at(q, 1, 1)], u, look, long, tall);
    this.quad([at(p, -1, -1), at(q, -1, -1), at(q, -1, 1), at(p, -1, 1)], u.map((v) => -v), look, long, tall);
    this.quad([at(p, -1, 1), at(q, -1, 1), at(q, 1, 1), at(p, 1, 1)], w, look, long, wide);
    this.quad([at(p, 1, -1), at(q, 1, -1), at(q, -1, -1), at(p, -1, -1)], w.map((v) => -v), look, long, wide);
    if (ends) { this.quad([at(q, -1, -1), at(q, 1, -1), at(q, 1, 1), at(q, -1, 1)], d, look, wide, tall); this.quad([at(p, 1, -1), at(p, -1, -1), at(p, -1, 1), at(p, 1, 1)], d.map((v) => -v), look, wide, tall); }
  }

  // 이어진 네모 막대(아치의 갈비, 트러스의 굽은 현재, 기운 기둥): 마디가 벌어지지 않는다. wide와 tall은 숫자나 (i) => 숫자
  rib(pts, wide, tall, look, ends = false) {
    const n = pts.length, ways = pts.slice(1).map((q, i) => unit(q.map((v, k) => v - pts[i][k]))), rows = pts.map((p, i) => {
      const a = ways[Math.max(0, i - 1)], b = ways[Math.min(n - 2, i)], d = unit(a.map((v, k) => v + b[k])), flat = Math.hypot(d[0], d[1]), u = flat < 0.05 ? [0, 1, 0] : [-d[1] / flat, d[0] / flat, 0], w = cross(d, u), k = 1 / Math.max(0.5, a.reduce((s, v, j) => s + v * d[j], 0));
      return { d, u, w, at: (x, y) => plus(p, [u, (x * of(wide, i)) / 2], [w, (y * of(tall, i) * k) / 2]) };
    });
    let along = 0;
    for (let i = 0; i + 1 < n; i++) {
      const p = rows[i], q = rows[i + 1], long = Math.hypot(...pts[i + 1].map((v, k) => v - pts[i][k])), no = (v) => v.map((x) => -x);
      if (this.mine((pts[i][0] + pts[i + 1][0]) / 2)) {
        this.quad([q.at(1, -1), p.at(1, -1), p.at(1, 1), q.at(1, 1)], [q.u, p.u, p.u, q.u], look, long, 1);
        this.quad([p.at(-1, -1), q.at(-1, -1), q.at(-1, 1), p.at(-1, 1)], [p.u, q.u, q.u, p.u].map(no), look, long, 1);
        this.quad([p.at(-1, 1), q.at(-1, 1), q.at(1, 1), p.at(1, 1)], [p.w, q.w, q.w, p.w], look, long, 1);
        this.quad([p.at(1, -1), q.at(1, -1), q.at(-1, -1), p.at(-1, -1)], [p.w, q.w, q.w, p.w].map(no), look, long, 1);
        if (ends && i === n - 2) this.quad([q.at(-1, -1), q.at(1, -1), q.at(1, 1), q.at(-1, 1)], q.d, look, 1, 1);
        if (ends && !i) this.quad([p.at(1, -1), p.at(-1, -1), p.at(-1, 1), p.at(1, 1)], no(p.d), look, 1, 1);
      }
      along += long;
    }
    return along;
  }

  // 케이블이나 둥근 막대. 멀리서는 가늘어 깜박이지 않게 굵고 성기게 그린다
  cable(p, q, r = 0.12, look = CABLE) { if (this.mine((p[0] + q[0]) / 2)) this.m.rod(p, q, this.m.lod > 1 ? r * 2.5 : r, look, { sides: this.m.lod ? 3 : 6 }); }

  // 다리를 따라 선 벽: o 자리에 low에서 high까지, 왼쪽(face 1)이나 오른쪽(-1)을 본다. o, low, high는 숫자나 (s) => 숫자
  web(from, to, o, low, high, face, look, step = 12) {
    for (const [a, b] of this.steps(from, to, this.pace(step))) {
      const [p, q] = face > 0 ? [b, a] : [a, b], at = (s, f) => [s, of(o, s), of(f, s)];
      this.quad([at(p, low), at(q, low), at(q, high), at(p, high)], unit([0, face, 0]), look, b - a, of(high, a) - of(low, a));
    }
  }

  // 다리를 따라 누운 면: o0에서 o1까지(o0 < o1), 높이 h. down이면 아래를 본다
  floor(from, to, o0, o1, h, look, { down = false, step = 12 } = {}) {
    for (const [a, b] of this.steps(from, to, this.pace(step))) {
      const at = (s, o) => [s, of(o, s), of(h, s)], ring = [at(a, o0), at(b, o0), at(b, o1), at(a, o1)];
      this.quad(down ? ring.reverse() : ring, [0, 0, down ? -1 : 1], look, b - a, of(o1, a) - of(o0, a));
    }
  }

  // 판 밑의 거더(상자나 I형). deep(s)는 판 밑으로 내려간 깊이라 교각 위에서 깊어지는 모양도 된다.
  // inset: 판의 가장자리에서 들어온 거리, lean: 밑이 더 좁은 만큼, each: 판마다 따로(true) 또는 한 몸으로
  girder(from, to, { deep = 2.4, inset = 1.4, lean = 0, look = CONCRETE, under = SHADE, step = 10, each = true, kinds = [0, 2], only = () => true } = {}) {
    for (const [a, b] of this.steps(from, to, this.pace(step))) {
      const mid = (a + b) / 2, pick = (s) => (each ? this.cut(s, kinds) : this.bodies(s, { kinds })).filter((d) => d.hi - d.lo > inset * 2 + 0.8), starts = pick(a + 0.01), ends = pick(b - 0.01), near = (list, d) => list.find((q) => Math.abs((q.lo + q.hi - d.lo - d.hi) / 2) < 2 && Math.abs(q.top - d.top) < 1.5) || d;
      for (const d of pick(mid)) {
        if (!only(d, mid)) continue;
        const [p, q] = [near(starts, d), near(ends, d)], [dp, dq] = [of(deep, a), of(deep, b)], [hp, hq] = [p.top - SLAB + 0.05, q.top - SLAB + 0.05];
        for (const k of [-1, 1]) {
          const up = (e, s, h) => [s, (k > 0 ? e.hi : e.lo) - k * inset, h], low = (e, s, h) => [s, (k > 0 ? e.hi : e.lo) - k * (inset + lean), h], n = unit([0, k * Math.max(dp, 0.1), -lean]), wall = [low(p, a, hp - dp), low(q, b, hq - dq), up(q, b, hq), up(p, a, hp)];
          this.quad(k > 0 ? [wall[1], wall[0], wall[3], wall[2]] : wall, n, look, b - a, dp);
        }
        this.quad([[a, p.hi - inset - lean, hp - dp], [b, q.hi - inset - lean, hq - dq], [b, q.lo + inset + lean, hq - dq], [a, p.lo + inset + lean, hp - dp]], [0, 0, -1], under, b - a, 4);
      }
    }
  }

  // 판의 바깥 옆면에 두른 띠: 판의 높이에서 low부터 high까지. 난간벽의 빛깔을 바꾸거나 옆 거더를 보인다. 맨 왼쪽과 맨 오른쪽에만 단다
  fascia(from, to, low, high, look, { out = 0.06, step = 12, inner = false, kinds = [0, 2] } = {}) {
    for (const [a, b] of this.steps(from, to, this.pace(step))) {
      const [p, q] = [this.body(a + 0.01, { kinds }), this.body(b - 0.01, { kinds })];
      if (!p || !q || Math.abs(p.lo - q.lo) + Math.abs(p.hi - q.hi) > 5) continue;
      for (const k of [-1, 1]) {
        const at = (e, s, h) => [s, (k > 0 ? e.hi : e.lo) + k * out, e.top + h], wall = [at(p, a, low), at(q, b, low), at(q, b, high), at(p, a, high)];
        this.quad(k > 0 ? [wall[1], wall[0], wall[3], wall[2]] : wall, [0, k, 0], look, b - a, high - low);
        if (inner) this.quad(k > 0 ? wall : [wall[1], wall[0], wall[3], wall[2]], [0, -k, 0], look, b - a, high - low);
      }
    }
  }

  // 교각들. list의 s마다 판 하나(또는 whole이면 한 몸)에 하나씩.
  //   n 기둥의 수, r 둥근 기둥의 반지름(0이면 네모: wide 가로, deep 다리 방향), spread 기둥을 벌리는 폭(판 폭에 견준 비율)
  //   cap 기둥머리 [높이, 다리 방향의 두께, 판 폭에 견준 길이], foot 물속 기초 [가로, 다리 방향, 물 위로 솟은 높이], under 판 밑에서 거더가 차지한 깊이
  piers(list, { n = 2, r = 1.2, wide = 3, deep = 2, spread = 0.56, cap = [1.6, 2.4, 0.86], foot = null, look = CONCRETE, base = FOOTING, under = 0, whole = false, kinds = [0, 2], skip = () => false } = {}) {
    const { m } = this;
    for (const s of list) {
      if (!this.mine(s)) continue;
      for (const d of whole ? this.bodies(s, { gap: 6, kinds }) : this.cut(s, kinds)) {
        const mid = (d.lo + d.hi) / 2, span = d.hi - d.lo, high = d.top - SLAB - of(under, s) + 0.05, dry = this.land(s, mid) > WATER + 0.8;
        if (high - this.land(s, mid) < 2.4 || skip(d, s)) continue;
        const spots = Array.from({ length: n }, (_, i) => mid + (n > 1 ? (i / (n - 1) - 0.5) * span * spread : 0)).filter((o) => !this.blocked(s, o, d.top));
        if (!spots.length) continue;
        if (cap) { const [tall, thick, part] = cap; m.box(s, mid, thick, span * part, high - tall, high, look, { under: SHADE }); }
        for (const o of spots) {
          const land = this.land(s, o), low = land - 1.5, top = high - (cap ? cap[0] : 0);
          if (r) m.column(s, o, r, low, top, look, { n: m.lod ? 6 : 12 }); else { m.box(s, o, deep, wide, low, top, look); this.stop(s, o, deep, wide, top); }
        }
        if (foot && !dry) { const [across, along, up] = foot; m.box(s, mid, along, across, WATER - 3, WATER + up, base); }
      }
    }
  }

  // 교각이 서면 안 되는 자리: 땅의 찻길 위거나, 그 위로 다른 판이 지나간다
  blocked(s, o, top) {
    const { m } = this, [x, y] = m.at([s, o]);
    if (m.ground.kindAt?.(x, y) === 0) return true;
    let hit = false;
    m.spans?.over(x, y, (h, d) => { if (!laid(d) && h < top - 2 && h > m.ground.at(x, y) + 1) hit = true; }, 1);
    return hit;
  }

  // 밤에 옆면을 아래에서 비춘다: o 자리에서 k쪽(1 왼쪽, -1 오른쪽)을 보는 면, list의 s들을 따라 low에서 high까지
  shine(list, o, low, high, k, hue = "warm", more) {
    const { m } = this;
    if (!m.lod) for (let i = 0; i + 1 < list.length; i++) if (this.mine((list[i] + list[i + 1]) / 2)) { const [p, q] = [list[i], list[i + 1]], at = (s, f) => [...m.at([s, of(o, s)]), of(f, s)]; m.glow.sweep([at(p, low), at(q, low), at(q, high), at(p, high)], m.way([0, k]), hue, more); }
  }

  // 위로 갈수록 벌어지거나 좁아지는 네모 교각과 탑. from과 to는 밑과 위의 [s, o, 높이, 다리 방향의 두께, 가로 폭]
  taper(from, to, look, { lid = false, under = false } = {}) {
    if (!this.mine(from[0])) return;
    const ring = ([s, o, h, deep, wide]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s + (i * deep) / 2, o + (j * wide) / 2, h]), a = ring(from), b = ring(to);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.m.plate([a[i], a[j], b[j], b[i]], look); }
    if (lid) this.m.plate(b, look);
    if (under) this.m.plate([...b].reverse(), look, { dim: 0.3 });
    if (from[2] < this.land(from[0], from[1]) + 3) this.stop(from[0], from[1], Math.min(from[3], to[3]), Math.min(from[4], to[4]), to[2]);
  }

  // 걷는 사람과 배가 뚫고 지나가지 못하게 막는 네모
  stop(s, o, deep, wide, high) { const { m } = this; if (m.lod) return; const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s + (i * deep) / 2, o + (j * wide) / 2]); c.forEach((p, i) => m.fence(p, c[(i + 1) % 4], this.land(s, o) - 3, high)); }

  // 세로로 선 평면 트러스 하나. o, low, high는 숫자나 (s) => 숫자(현재의 가운데 높이).
  //   list 마디의 s들(또는 panel 간격), kind "warren" 지그재그, "warrenV" 지그재그와 수직재, "pratt" 수직재와 가운데로 누운 사재, "x" 엇갈린 사재
  //   chord, web: 부재의 [가로 폭, 세로 두께]
  truss(from, to, { o = 0, low, high, panel = 10, list = null, kind = "warren", chord = [0.7, 0.8], web = [0.5, 0.45], look, thin = look } = {}) {
    const n = Math.max(2, Math.round((to - from) / panel)), at = list || Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n), p = (s, f) => [s, of(o, s), of(f, s)], last = at.length - 1, half = (at[0] + at[last]) / 2, plain = this.m.lod > 1;
    this.rib(at.map((s) => p(s, low)), ...chord, look);
    this.rib(at.map((s) => p(s, high)), ...chord, look);
    const stick = (a, b) => { if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 0.9) this.bar(a, b, ...web, thin); };
    for (let i = 0; i < last; i++) {
      const [a, b] = [at[i], at[i + 1]], up = kind === "pratt" ? (a + b) / 2 > half : i % 2 === 0;
      if (up || kind === "x") stick(p(a, low), p(b, high));
      if (!up || kind === "x") stick(p(a, high), p(b, low));
      if (kind !== "warren" && i && !plain) stick(p(a, low), p(a, high));
    }
    if (kind !== "warren") for (const s of [at[0], at[last]]) stick(p(s, low), p(s, high));
  }

  // 두 줄 사이를 잇는 가로보들: s마다 o0에서 o1까지, 높이 h
  ties(list, o0, o1, h, wide, tall, look) { for (const s of list) this.bar([s, of(o0, s), of(h, s)], [s, of(o1, s), of(h, s)], wide, tall, look); }

  // 가로등: 판의 두 가장자리에 every마다. 팔은 길 안쪽으로 뻗는다
  lamps(from, to, { every = 40, tall = 9.5, arm = 2.2, look = paint("#9AA0A4", MADE.metal), hue = "#FFE2B0", kinds = [0] } = {}) {
    if (this.m.lod > 1) return;
    for (let s = from + every / 2; s < to; s += every) {
      if (!this.mine(s)) continue;
      const b = this.body(s, { kinds });
      if (b) for (const k of [-1, 1]) {
        const o = (k > 0 ? b.hi : b.lo) - k * 0.12, h = b.top;
        this.bar([s, o, h + 0.8], [s, o, h + tall], 0.16, 0.16, look);
        this.bar([s, o, h + tall], [s, o - k * arm, h + tall + 0.25], 0.12, 0.12, look);
        this.bar([s, o - k * arm * 0.65, h + tall + 0.16], [s, o - k * arm * 1.15, h + tall + 0.2], 0.3, 0.1, paint(hue, 1.2), true);
      }
    }
  }
}
