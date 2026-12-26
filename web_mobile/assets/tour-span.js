// 3D 임장의 다리와 고가: 서울 어디에나 있는 다리, 고가도로, 육교, 땅 위의 철길. 자료만으로 짓는다(scripts/tour_level.py).
// 한강과 하천 가의 자전거길과 산책로도 같은 꼴의 띠로 땅 위에 깐다(scripts/tour_paths.py). 8m 눈금의 땅은 물가에서 들쭉날쭉해 그대로 달릴 수 없다.
// 반포대교처럼 따로 지은 다리는 tour-river.js에, 강남터미널고가도로는 tour-fly.js에 있다
import { tier } from "./tour-tier.js?v=20261227inside3";
import { MADE, paint } from "./tour-world.js?v=20261227inside3";

const [ROAD, FOOT, RAIL, STAIRS, CYCLE] = [0, 1, 2, 3, 4], CELL = 40, NEAR = 950;
export const SKIRT = 2; // 물가에 깐 길의 옆벽과 난간. 다리의 난간은 true다
const THICK = [1.1, 0.5, 1.4, 0.35], RAILING = [0.95, 1.1, 0.9, 1], LEVEL = 1.6; // 판의 두께, 난간의 높이, 이보다 높이가 다르면 다른 층이다(m)
export const laid = ({ kind }) => kind >= CYCLE; // 다리가 아니라 땅에 깐 길인지: 자전거길 4, 산책로 5

// 조각의 다리들. brink는 옆 조각에 놓이는 다리다: 짓지 않고, 내 난간이 그 길을 가로막지 않게 하는 데만 쓴다
export const spansOf = ({ decks, brink = [] }, ground) => (decks.length ? new Spans([...decks, ...brink.map((d) => ({ ...d, brink: true }))], ground) : null);

export class Spans {
  constructor(rows, ground, most = 1500) { // most: 이보다 먼 판은 디디지 않는다(m)
    this.cells = new Map();
    this.list = rows.map(({ kind, half, pts, high, lanes = 0, low = false, trim, brink = false }) => { // trim: 점점 좁아지는 길이면 점마다 half의 몇 배인지. // low: 땅 위를 달리는 빠른 길. 땅은 8m 눈금이라 울퉁불퉁해서, 그 위에 매끈한 판을 깐다
      const n = pts.length, way = pts.slice(1).map((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
      const side = pts.map((_, i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 2, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, k = Math.min(1.5, 2 / l); return [(y / l) * k, (-x / l) * k]; }).map(([x, y], i) => (trim ? [x * trim[i], y * trim[i]] : [x, y])); // 오른쪽. 꺾인 곳에서는 조금 길다
      const top = high.map((h, i) => { const land = Math.hypot(...pts[i]) < most ? ground.at(...pts[i]) + (kind < CYCLE ? 0.05 : 0.02) : -99; return h > land - 2 && !brink ? Math.max(h, land) : h; }); // 땅에 깊이 묻힌 끝은 터널의 어귀다
      return { kind, half, pts, top, side, way, lanes, low, trim, brink };
    });
    this.list.forEach((d, n) => {
      for (let i = 0; i < d.pts.length - 1; i++) {
        const [a, b] = [d.pts[i], d.pts[i + 1]], r = d.half + 1;
        if (Math.min(Math.hypot(...a), Math.hypot(...b)) > most) continue;
        for (let u = Math.floor((Math.min(a[0], b[0]) - r) / CELL); u <= Math.floor((Math.max(a[0], b[0]) + r) / CELL); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - r) / CELL); v <= Math.floor((Math.max(a[1], b[1]) + r) / CELL); v++) {
          const key = u * 4096 + v, cell = this.cells.get(key);
          if (cell) cell.push([n, i]); else this.cells.set(key, [[n, i]]);
        }
      }
    });
  }

  // i번째 마디의 t(0~1)에서 판의 반폭
  wide({ half, trim }, i, t) { return trim ? half * (trim[i] + (trim[i + 1] - trim[i]) * t) : half; }

  // (x, y)를 지나는 판들: visit(높이, 판, 방향, 가운데에서 떨어진 거리)
  over(x, y, visit, slack = 0) {
    for (const [n, i] of this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) || []) {
      const d = this.list[n], [ax, ay] = d.pts[i], [bx, by] = d.pts[i + 1], [ux, uy] = d.way[i], l = Math.hypot(bx - ax, by - ay), s = (x - ax) * ux + (y - ay) * uy, o = (x - ax) * uy - (y - ay) * ux;
      if (s < -0.4 || s > l + 0.4 || Math.abs(o) > (d.trim ? this.wide(d, i, Math.min(1, Math.max(0, s / (l || 1)))) : d.half) + slack) continue;
      visit(d.top[i] + ((d.top[i + 1] - d.top[i]) * Math.min(l, Math.max(0, s))) / (l || 1), d, d.way[i], o, n);
    }
  }

  // 그 방향으로 달리는 차가 놓일 찻길의 높이. 없으면 null. low면 위에 겹쳐 지나는 다리가 아니라 땅 위의 길만 본다
  road(x, y, ux, uy, low = false) {
    let best = null, least = 1e9;
    this.over(x, y, (h, d, [a, b], o) => { if (d.kind === ROAD && (d.low || !low) && Math.abs(a * ux + b * uy) > 0.75 && Math.abs(o) - d.half < least) { least = Math.abs(o) - d.half; best = h; } }, 2.5);
    return best;
  }

  // 난간이 다른 판을 가로막지 않는지: 이 자리에 높이가 비슷한 다른 판이 있는지. 찻길은 바깥쪽 차로의 차가 스치지 않게 가장자리 밖 조금까지 본다
  shared(x, y, h, n, own = 0) {
    for (const [m, i] of this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(y / CELL)) || []) {
      const d = this.list[m];
      if ((m === n && Math.abs(i - own) < 4) || laid(d)) continue; // 한 바퀴 돌아 저를 다시 만나는 고리도 있다
      const [ax, ay] = d.pts[i], [bx, by] = d.pts[i + 1], [ux, uy] = d.way[i], l = Math.hypot(bx - ax, by - ay), s = (x - ax) * ux + (y - ay) * uy, to = Math.min(l, Math.max(0, s)), off = Math.abs((x - ax) * uy - (y - ay) * ux), gap = Math.abs(d.top[i] + ((d.top[i + 1] - d.top[i]) * to) / (l || 1) - h), half = this.wide(d, i, to / (l || 1));
      const other = n >= 0 && m !== n && d.lanes > 0 && this.list[n].lanes > 0 && ux * this.list[n].way[own][0] + uy * this.list[n].way[own][1] < -0.8; // 마주 오는 찻길
      if (gap < LEVEL && off < half - (other ? 0.3 : 0.06) && s > -0.4 && s < l + 0.4) return true;
      if (other) continue; // 그 사이에는 중앙분리대가 선다
      if (m !== n && d.kind === ROAD && gap < 0.7 && Math.hypot(off, s - to) < half + 0.7 && (i || s > 1) && (i < d.pts.length - 2 || s < l - 1)) return true;
    }
    return false;
  }

  // n번 판의 차선이 더 넓은 다른 찻길 판 위에 놓이는지: 진입로가 합쳐지는 자리에는 본선의 차선만 긋는다
  covered(x, y, h, n) {
    const { half } = this.list[n];
    let hid = false;
    this.over(x, y, (top, d, _, o, m) => { if (m !== n && d.kind === ROAD && d.lanes && Math.abs(top - h) < 0.5 && Math.abs(o) < d.half - 0.4 && (d.half > half + 0.05 || (d.half > half - 0.05 && m < n))) hid = true; });
    return hid;
  }

  // i번째 마디의 옆으로 떨어지면 닿는 땅의 높이. 땅 위에 깐 길(low)은 가운데가 아니라 가장자리 바로 밖을 본다: 옆이 지하차도의 어귀일 수 있다
  drop(d, i, k, ground) {
    const x = (d.pts[i][0] + d.pts[i + 1][0]) / 2, y = (d.pts[i][1] + d.pts[i + 1][1]) / 2, off = d.low ? (d.half + 0.7) * k : 0;
    return Math.min(ground.at(x + d.way[i][1] * off, y - d.way[i][0] * off), d.low ? ground.at(x, y) : 1e9);
  }

  // 땅 위에 깐 길(low)의 옆 토막들 [from, to, 떠 있는지]: 지하차도가 뚫린 자리 위에서만 다리처럼 떠 있고, 나머지는 땅까지 벽이다
  sides(d, i, k, ground) {
    if (!d.low) return [[0, 1, true]];
    if (!ground.open) return [[0, 1, false]];
    const long = Math.hypot(d.pts[i + 1][0] - d.pts[i][0], d.pts[i + 1][1] - d.pts[i][1]), parts = Math.max(1, Math.ceil(long / 1.5)), out = [];
    for (let p = 0; p < parts; p++) {
      const t = (p + 0.5) / parts, [x, y] = [0, 1].map((c) => d.pts[i][c] + d.side[i][c] * d.half * k + (d.pts[i + 1][c] + d.side[i + 1][c] * d.half * k - d.pts[i][c] - d.side[i][c] * d.half * k) * t), open = ground.open(x, y), last = out[out.length - 1];
      if (last && last[2] === open) last[1] = (p + 1) / parts; else out.push([p / parts, (p + 1) / parts, open]);
    }
    return out;
  }

  // i번째 마디의 난간이 서는 토막들 [from, to](0~1). 진입로가 드나드는 자리는 비운다
  rails(n, i, k) {
    const d = this.list[n], [a, b] = [i, i + 1].map((j) => [d.pts[j][0] + d.side[j][0] * d.half * k, d.pts[j][1] + d.side[j][1] * d.half * k]), parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))), out = [];
    const free = Array.from({ length: parts + 1 }, (_, p) => { const t = p / parts; return !this.shared(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, d.top[i] + (d.top[i + 1] - d.top[i]) * t, n, i); });
    for (let p = 0; p < parts; p++) {
      if (!free[p] || !free[p + 1]) continue;
      const last = out[out.length - 1];
      if (last && last[1] === p / parts) last[1] = (p + 1) / parts; else out.push([p / parts, (p + 1) / parts]);
    }
    return out;
  }

  // (x, y)에 선 것이 판에 닿지 않고 설 수 있는 키(m). land는 그 자리의 땅, slack만큼 비켜난 판까지 본다. 위에 판이 없으면 1e9
  room(x, y, land, slack = 0) {
    let best = 1e9;
    this.over(x, y, (top, { kind, half, low }, _, o) => { best = Math.min(best, kind < CYCLE && !low ? top - THICK[kind] - land : Math.abs(o) < half + 0.3 ? 0 : 1e9); }, slack);
    return best;
  }

  // 물가의 길에서 땅으로 내려가는 옆면. 땅의 눈금마다 끊는다: 끝점과 거기의 높이, 바깥 땅의 높이, k는 오른쪽인지, next와 open은 다른 길과 이어지는지(가운데, 어디든), rail은 떨어지지 않게 난간을 세울 곳인지
  skirts(n, ground) {
    const d = this.list[n], out = [];
    for (let i = 0; i < d.pts.length - 1; i++) {
      const long = Math.hypot(d.pts[i + 1][0] - d.pts[i][0], d.pts[i + 1][1] - d.pts[i][1]), parts = Math.max(1, Math.round(long / 7));
      for (const k of [-1, 1]) {
        const [a, b] = [i, i + 1].map((j) => [d.pts[j][0] + d.side[j][0] * d.half * k, d.pts[j][1] + d.side[j][1] * d.half * k]), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], high = (t) => d.top[i] + (d.top[i + 1] - d.top[i]) * t, aside = [d.way[i][1] * k * 0.5, -d.way[i][0] * k * 0.5];
        for (let p = 0; p < parts; p++) {
          const s = p / parts, e = (p + 1) / parts, m = (s + e) / 2, low = (t) => { const [u, v] = at(t); return Math.min(ground.at(u, v), ground.at(u + aside[0], v + aside[1])); }, deep = high(m) - Math.min(low(s), low(m), low(e));
          const joins = (t) => { let any = false; const [u, v] = at(t); this.over(u + aside[0], v + aside[1], (h, { kind }, __, ___, o) => { if (o !== n && (kind === ROAD ? h - high(t) < 1.6 : Math.abs(h - high(t)) < 0.7)) any = true; }); return any; }; // 이어지는 다른 길이 있는지
          const next = joins(m), open = next || joins(s) || joins(e);
          out.push({ k, a: at(s), b: at(e), tops: [high(s), high(e)], lows: [low(s), low(e)], deep, next, open, rail: !open && deep > 1.5 });
        }
      }
    }
    return out;
  }

  // 몸을 막는 벽: [a, b, 밑, 위, 두께, 시선은 막지 않는지, 다리의 난간인지]
  walls(ground) {
    const out = [];
    this.list.forEach((d, n) => {
      if (d.brink) return;
      if (laid(d)) {
        for (const { a, b, tops, lows, deep, open, rail } of this.skirts(n, ground)) if (!open && deep > 0.6) {
          out.push([a, b, Math.min(...lows) - 3, Math.min(...tops) - 0.05, 0, false, SKIRT]);
          if (rail) out.push([a, b, Math.min(...lows) - 3, Math.max(...tops) + 1.05, 0.05, true, SKIRT]);
        }
        return;
      }
      if ((d.kind === RAIL && !d.pts.some((p) => Math.hypot(...p) < NEAR))) return;
      for (let i = 0; i < d.pts.length - 1; i++) {
        if (Math.hypot(...d.pts[i]) > NEAR) continue;
        const h = (d.top[i] + d.top[i + 1]) / 2, under = h - THICK[d.kind];
        for (const k of [-1, 1]) {
          const land = this.drop(d, i, k, ground);
          if (h - land < (d.low ? 1.2 : 0.5)) continue; // 땅에 거의 붙은 곳은 어디로든 드나든다
          const [a, b] = [i, i + 1].map((j) => [d.pts[j][0] + d.side[j][0] * d.half * k, d.pts[j][1] + d.side[j][1] * d.half * k]), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          for (const [from, to] of this.rails(n, i, k)) for (const [s0, e0, open] of this.sides(d, i, k, ground)) { const s = Math.max(from, s0), e = Math.min(to, e0); if (e - s < 1e-6) continue; const top = d.top[i] + ((d.top[i + 1] - d.top[i]) * (s + e)) / 2; out.push([at(s), at(e), !open || under - land < 2.1 ? Math.min(land, under) - 3 : top - THICK[d.kind], top + RAILING[d.kind], 0.12, false, true]); }
        }
      }
    });
    return out;
  }
}

// 다리와 고가의 밑을 치운다: 판을 뚫고 올라오는 나무는 뽑고, 가로등은 판 밑에 들어가게 낮추거나 뽑는다. 무엇이든 세우기 전에 부른다.
// 뒤에 놓을 것들은 shape.room(x, y, slack)에 물어본다: 그 자리에 설 수 있는 키(m)
export function clearUnder(shape, ground) {
  const { spans, flyovers = [], street } = shape, none = !spans && !flyovers.length;
  const room = shape.room = none ? () => 1e9 : (x, y, slack = 0) => {
    let best = spans ? spans.room(x, y, ground.at(x, y), slack) : 1e9;
    for (const fly of flyovers) if (fly.find(x, y)) best = Math.min(best, (fly.under(x, y) ?? -99) - ground.at(x, y));
    return best;
  };
  if (none) return;
  const { trees } = shape, kept = [];
  let pines = 0;
  for (let i = 0; i < trees.length; i += 3) {
    const [x, y, tall] = [trees[i], trees[i + 1], trees[i + 2]];
    if (room(x, y, Math.min(2.2, 0.5 + tall * 0.18)) < tall + 0.4) continue; // 가지가 판에 걸치는 나무도 뽑는다
    if (i < shape.pines) pines += 3;
    kept.push(x, y, tall);
  }
  shape.trees = kept;
  if (shape.pines !== undefined) shape.pines = pines;
  if (!street) return;
  street.lamps = street.lamps.flatMap((l) => {
    const free = Math.min(room(l.x, l.y, 0.4), room(l.x + l.n[0] * (l.arm || 0), l.y + l.n[1] * (l.arm || 0)));
    return free > l.tall + 0.3 ? [l] : free > 4.6 ? [{ ...l, tall: Math.floor((free - 0.5) * 10) / 10 }] : [];
  });
  const fits = (tall, slack = 0.4) => ({ x, y }) => room(x, y, slack) > tall;
  street.masts = street.masts.filter(fits(7.3));
  street.boards = street.boards.filter(fits(7.6));
  street.posts = street.posts.filter(fits(3.6));
  street.stops = street.stops.filter(({ x, y, u }) => [-3.6, 0, 3.6].every((s) => room(x + u[0] * s, y + u[1] * s, 1) > 3.2));
  const open = ([x, y]) => room(x, y, 0.3) > 1.6;
  street.fences = street.fences.flatMap((pts) => { // 중앙분리대는 판과 만나는 데서 끊는다
    const fine = pts.flatMap((p, i) => { const q = pts[i - 1], n = q ? Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 3)) : 1; return Array.from({ length: n }, (_, k) => (q ? [q[0] + ((p[0] - q[0]) * (k + 1)) / n, q[1] + ((p[1] - q[1]) * (k + 1)) / n] : p)); });
    if (fine.every(open)) return [pts];
    const out = [[]];
    for (const p of fine) if (open(p)) out[out.length - 1].push(p); else if (out[out.length - 1].length) out.push([]);
    return out.filter((run) => run.length > 1);
  });
}

const WHOLE = [0, 1];

// 물가의 길 하나: 매끈한 바닥과 땅까지 내려가는 옆면. 자전거길에는 흰 가장자리 선과 노란 가운데 점선을 긋는다
function layPath(spans, n, pile, ground) {
  const { kind, half, pts, top, side } = spans.list[n], steel = paint("#7F868B", MADE.metal), cycle = kind === CYCLE, floor = cycle ? paint("#54555A") : paint("#A8A196", MADE.stone), edge = paint("#9A948A", MADE.stone), white = paint("#DEDED8"), yellow = paint("#D9AC3C");
  const at = (i, o) => [pts[i][0] + side[i][0] * o, pts[i][1] + side[i][1] * o];
  let since = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const long = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const strip = (o, w, up, look, s = 0, e = 1) => pile.quad(...[[s, o], [s, w], [e, w], [e, o]].map(([t, k]) => { const a = at(i, k), b = at(i + 1, k); return pile.point(a[0] + (b[0] - a[0]) * t, top[i] + (top[i + 1] - top[i]) * t + up, a[1] + (b[1] - a[1]) * t, 0, 1, 0, k, since + long * t, 0, 0, look); }));
    strip(-half, half, cycle ? 0.012 : 0, floor);
    if (cycle) {
      for (const k of [-1, 1]) strip(k * (half - 0.16) - 0.05, k * (half - 0.16) + 0.05, 0.03, white);
      if (half > 1.3) for (let s = -(since % 6); s < long; s += 6) if (s + 3 > 0) strip(-0.05, 0.05, 0.03, yellow, Math.max(0, s) / long, Math.min(long, s + 3) / long);
    }
    since += long;
  }
  for (const { k, a, b, tops, lows, next, rail } of spans.skirts(n, ground)) {
    const sides = (from, to, look, both = false) => { // 바깥에서 볼 때 a가 왼쪽인 벽
      const [p, q, [f0, f1], [t0, t1]] = k > 0 ? [a, b, from, to] : [b, a, [from[1], from[0]], [to[1], to[0]]];
      pile.wall(p, q, f0, t0, look, f1, t1);
      if (both) pile.wall(q, p, f1, t1, look, f0, t0);
    };
    if (!next) sides(lows.map((v, i) => Math.min(v - 0.25, tops[i] - 0.05)), tops.map((v) => v + 0.012), edge);
    if (!rail) continue;
    for (const up of [1.05, 0.55]) sides(tops.map((v) => v + up - 0.05), tops.map((v) => v + up), steel, true);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [((b[0] - a[0]) / l) * 0.03, ((b[1] - a[1]) / l) * 0.03], stake = (x, y, h) => { const p = [x - u[0], y - u[1]], q = [x + u[0], y + u[1]]; pile.wall(p, q, h, h + 1.05, steel, h, h + 1.05); pile.wall(q, p, h, h + 1.05, steel, h, h + 1.05); };
    stake(...a, tops[0]);
    if (l > 4) stake((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (tops[0] + tops[1]) / 2);
  }
}

const WHITE = 0, YELLOW = 1;
// 찻길 판의 차선들 [가운데에서 떨어진 거리, 빛깔, 긋는 길이, 비우는 길이]. lanes가 +면 한 방향이라 왼쪽 가장자리가 노랗고, -면 가운데에 노란 두 줄이 있다
function lined({ half, lanes }) {
  const n = Math.abs(lanes), edge = half - 0.75, dash = n > 2 ? [5, 8] : [3, 5], out = [[-edge, lanes > 0 ? YELLOW : WHITE, 1, 0], [edge, WHITE, 1, 0]];
  if (lanes > 0) for (let k = 1; k < n; k++) out.push([-edge + (2 * edge * k) / n, WHITE, ...dash]);
  else if (half > 2.6) {
    const side = Math.max(1, Math.floor(n / 2));
    out.push([-0.14, YELLOW, 1, 0], [0.14, YELLOW, 1, 0]);
    for (let k = 1; k < side; k++) for (const s of [-1, 1]) out.push([(s * edge * k) / side, WHITE, ...dash]);
  }
  return out;
}

export function buildSpans(spans, pile, ground, rough = false, strips = []) { // rough: 멀리서만 볼 다리, strips: 제 교각을 따로 세우는 다리(tour-bridge.js)라 기둥을 놓지 않을 곳
  const own = ([x, y], [a, b]) => strips.some(({ x: p, y: q, ux, uy, s0, s1, wide }) => { const s = (x - p) * ux + (y - q) * uy; return s > s0 && s < s1 && Math.abs((y - q) * ux - (x - p) * uy) < wide && Math.abs(a * ux + b * uy) > 0.93; });
  const tar = paint("#4A4B4E"), slab = paint("#A5A196", MADE.stone), low = paint("#827F77"), rail = paint("#B9B7AF", MADE.stone), steel = paint("#8D9499", MADE.metal), stone = paint("#B4AC9F", MADE.stone), gravel = paint("#7B756C"), track = paint("#5A5552", MADE.metal), white = paint("#DADAD4"), yellow = paint("#D8A93A");
  spans.list.forEach((d, n) => {
    if (d.brink) return;
    if (laid(d)) { layPath(spans, n, pile, ground); return; }
    const { kind, half, pts, top, side } = d, thick = THICK[kind], floor = [tar, stone, gravel, stone][kind], last = pts.length - 1;
    const at = (i, o) => [pts[i][0] + side[i][0] * o, pts[i][1] + side[i][1] * o];
    // i와 i+1 사이에 놓이는 띠: 가운데에서 o부터 w까지, 판보다 up만큼 위에
    const strip = (i, o, w, up, look, down = false, [s, e] = WHOLE) => {
      const long = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), v = [[s, o], [s, w], [e, w], [e, o]].map(([t, k]) => { const [a, b] = [at(i, k), at(i + 1, k)]; return pile.point(a[0] + (b[0] - a[0]) * t, top[i] + (top[i + 1] - top[i]) * t + up, a[1] + (b[1] - a[1]) * t, 0, down ? -1 : 1, 0, k, long * t, 0, 0, look); });
      if (down) pile.quad(v[3], v[2], v[1], v[0]); else pile.quad(v[0], v[1], v[2], v[3]);
    };
    // 띠의 옆에 선 벽. 바깥에서 볼 때 a가 왼쪽이다
    const wall = (i, o, from, to, look, out, part = WHOLE) => {
      const a = at(i, o), b = at(i + 1, o), [s, e] = out > 0 ? part : [part[1], part[0]], mid = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], high = (t) => top[i] + (top[i + 1] - top[i]) * t;
      pile.wall(mid(s), mid(e), high(s) + from, high(s) + to, look, high(e) + from, high(e) + to);
    };
    let since = 14, run = 0;
    for (let i = 0; i < last; i++) {
      const away = Math.hypot(...pts[i]), long = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), land = away < 1500 ? ground.at(...pts[i]) : 0, tall = top[i] - land, high = RAILING[kind], plain = rough || (away > 900 && tier.level < 3); // 폰에서 먼 다리는 판과 옆면, 기둥만
      strip(i, -half, half, 0, floor);
      if (tall > thick + 0.3 && !plain) strip(i, -half, half, -thick, low, true);
      for (const k of [-1, 1]) {
        const base = -Math.max(thick, tall + 1), clear = away < 600 && kind === ROAD && !plain ? spans.rails(n, i, k) : [WHOLE]; // 낮은 곳은 땅까지 막힌 벽이다
        const edge = (s, e, up, look) => { for (const [s0, e0, open] of tall < 3 || away > 900 ? [[0, 1, false]] : spans.sides(d, i, k, ground)) if (Math.min(e, e0) - Math.max(s, s0) > 1e-6) wall(i, half * k, open || (away > 900 && tall >= 3) ? -thick : base, up, look, k, [Math.max(s, s0), Math.min(e, e0)]); };
        for (const [s, e] of clear) edge(s, e, plain && kind !== STAIRS ? high : 0, slab);
        for (let c = 0; c <= clear.length; c++) { const s = c ? clear[c - 1][1] : 0, e = c < clear.length ? clear[c][0] : 1; if (e - s > 1e-6) edge(s, e, 0, tar); } // 다른 판과 이어지는 자리에 밝은 금이 보이지 않게
        if (plain || ((top[i] + top[i + 1]) / 2 - (d.low ? spans.drop(d, i, k, ground) : land) < (d.low ? 1.2 : 0.5) && kind !== RAIL)) continue;
        for (const part of away < 1500 ? spans.rails(n, i, k) : [WHOLE]) if (kind === ROAD || kind === RAIL) {
          wall(i, half * k, 0, high, rail, k, part);
          if (away < (tier.level < 3 ? 600 : 1500)) { wall(i, (half - 0.25) * k, 0, high, rail, -k, part); strip(i, k > 0 ? half - 0.25 : -half, k > 0 ? half : -half + 0.25, high, rail, false, part); }
        } else for (const up of away < 600 ? [high, high * 0.66, high * 0.33] : [high]) { wall(i, half * k, up - 0.06, up, steel, k, part); wall(i, half * k, up - 0.06, up, steel, -k, part); }
      }
      if (kind === ROAD && away < 1100 && d.lanes) for (const [o, look, on, off] of lined(d)) { // 차선. on m를 긋고 off m를 비운다. 더 넓은 길에 얹힌 자리에는 긋지 않는다
        if (rough) { if (!off) strip(i, o - 0.08, o + 0.08, 0.03, look === YELLOW ? yellow : white); continue; }
        const [a, b] = [at(i, o), at(i + 1, o)], [p, q] = [at(i, o * 1.02 + Math.sign(o) * 1.3), at(i + 1, o * 1.02 + Math.sign(o) * 1.3)], spot = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], high = (t) => top[i] + (top[i + 1] - top[i]) * t;
        const draw = (s, e) => { const m = (s + e) / 2; if (!spans.covered(...spot(a, b, m), high(m), n)) strip(i, o - 0.075, o + 0.075, 0.03, look === YELLOW ? yellow : white, false, [s, e]); };
        const dashes = (from, to, one, none) => { for (let s = Math.floor((run + from) / (one + none)) * (one + none) - run; s < to; s += one + none) { const u = Math.max(from, s), v = Math.min(to, s + one); if (v - u > 0.05) draw(u / long, v / long); } };
        if (off) { dashes(0, long, on, off); continue; }
        for (let s = 0, parts = Math.max(1, Math.round(long / 5)); s < parts; s++) { // 진입로가 드나드는 자리의 가장자리는 점선이다
          const m = (s + 0.5) / parts, [x, y] = spot(p, q, m);
          if (spans.shared(x, y, high(m), n, i)) dashes((s / parts) * long, ((s + 1) / parts) * long, 1, 1.5); else draw(s / parts, (s + 1) / parts);
        }
      }
      run += long;
      if (kind === RAIL && away < 1500) for (const o of [-0.72, 0.72]) strip(i, o - 0.05, o + 0.05, 0.16, track);
      since += long;
      const room = tall - thick; // 기둥: 서른 걸음마다, 다른 판을 뚫지 않게
      if (kind !== STAIRS && room > 2.4 && since > (kind === FOOT ? 16 : 32) && i && !own(pts[i], d.way[i])) {
        since = 0;
        let hit = false;
        if (away < 1500) spans.over(...pts[i], (h, _, __, ___, m) => { if (m !== n && h < top[i] - 2) hit = true; });
        if (!hit && !(away < 700 && ground.kindAt?.(...pts[i]) === 0)) {
          const [ux, uy] = d.way[i], wide = kind === FOOT ? 0.7 : Math.min(half * 1.1, 7);
          pile.box(...pts[i], [uy, -ux], wide, kind === FOOT ? 0.7 : 1.6, land - 12, top[i] - thick - (kind === FOOT ? 0 : 0.9), slab);
          if (kind !== FOOT && !plain) pile.box(...pts[i], [uy, -ux], half * 1.7, 1.8, top[i] - thick - 0.95, top[i] - thick + 0.05, slab, true);
        }
      }
    }
  });
}
