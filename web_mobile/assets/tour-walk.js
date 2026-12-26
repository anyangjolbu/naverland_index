// 3D 임장에서 발로 딛는 세상: 어디를 디딜 수 있고 무엇에 막히는지, 어느 길로 가는지, 지금 있는 곳의 이름.
// 벽은 선분으로, 사람은 원으로 본다. 좌표는 동쪽 x, 북쪽 y, 높이 h(m).
import { bytes, cutAt, cutsOf, FOOTBRIDGE, inside, lidOf, openOf, railRuns, spans } from "./tour-world.js?v=20261227inside3";
import { ISLET } from "./tour-sight.js?v=20261227inside3";
import { laid, SKIRT } from "./tour-span.js?v=20261227inside3";
import { OVER, pillarsOf, postsOf, SPAN } from "./tour-town.js?v=20261227inside3";

const ROAD = 0; // tour-span.js의 찻길 다리
const LEVEL = 1.3; // 이보다 높이가 다른 길끼리는 바로 잇지 않는다
export const CELL = 8;
export const EDGE = 930; // 걸어 다닐 수 있는 반지름
export const BODY = 0.34, STEP = 0.75, HOOD = 0.35, TALL = 1.7; // 몸의 반지름, 한 번에 오를 수 있는 높이, 뛰지 않고 차에 오를 수 있는 높이, 키(m)

const boxOf = (ring) => ring.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
const bent = (ring) => ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0) / 2;

// 움직이는 것 m(모서리가 둥근 네모)과 (x, y)의 거리 d, 밀려날 쪽 n, m의 앞뒤로 어디쯤인지 a
export function brush({ x: mx, y: my, ux, uy, long, wide }, x, y) {
  const dx = x - mx, dy = y - my, a = dx * ux + dy * uy, b = dy * ux - dx * uy, sa = a < 0 ? -1 : 1, sb = b < 0 ? -1 : 1, r = Math.min(0.42, wide * 0.8), p = Math.abs(a) - long + r, q = Math.abs(b) - wide + r;
  let d, na, nb;
  if (p > 0 && q > 0) { const l = Math.hypot(p, q); d = l - r; na = (p / l) * sa; nb = (q / l) * sb; } else if (p > q) { d = p - r; na = sa; nb = 0; } else { d = q - r; na = 0; nb = sb; }
  return { d, a, nx: ux * na - uy * nb, ny: uy * na + ux * nb };
}

export class Footing {
  constructor(shape, ground, porches = []) {
    this.ground = ground;
    this.movers = []; // 내 둘레의 차. tour-drive.js의 Cars.bodies
    this.cells = new Map();
    this.solids = [];
    this.decks = [];
    this.flyovers = shape.flyovers || []; // tour-fly.js의 Flyover
    for (const fly of this.flyovers) for (const w of fly.walls()) this.wall(...w);
    this.spans = shape.spans; // tour-span.js의 Spans
    if (this.spans) for (const [a, b, low, high, thick, thin, rail] of this.spans.walls(openOf(shape, ground))) this.wall(a, b, low, high, thick, thin, high, rail);
    const { blocks, around, areas, water, pools, rails, tunnels, bridges, floats, trees } = shape;
    const near = (ring) => ring.some(([x, y]) => Math.hypot(x, y) < 950), gaps = spans(shape, ground);
    for (const { wings } of blocks) for (const { ring, top } of wings) this.solid(ring, top);
    for (const { ring, style, base, height } of around) if (near(ring)) { if (style === 7) for (const [x, y] of postsOf(ring)) this.post(x, y, 0.1, base + height); else if (style === OVER) for (const [x, y] of pillarsOf(ring, shape.street?.drives || [])) this.post(x, y, 0.45, base + SPAN); else this.solid(ring, base + height); } // 지붕만 있는 곳은 기둥만 막는다
    for (const { ring, tall } of porches) this.ring(ring, -2, tall); // 현관의 돌 문틀
    for (const [kind, polygons] of areas) if (kind === "works") for (const [ring] of polygons) if (near(ring) && Math.abs(bent(ring)) > 4000) this.ring(ring, -99, 8); // 공사장 가림막
    for (const polygon of water) for (const ring of polygon) if (near(ring)) this.ring(ring, -99, -6.6);
    for (const polygon of pools) for (const ring of polygon) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (Math.hypot(x, y) < 950) this.wall(a, b, -99, ground.at(x, y) + 0.6); }); // 다리 위로는 지나간다

    for (const { ring, top } of bridges) if (near(ring)) {
      this.deck(ring, top);
      ring.forEach((a, i) => { // 난간. 땅과 이어지는 곳은 트여 있다
        const b = ring[(i + 1) % ring.length];
        if (ground.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < top - 1.2) this.wall(a, b, top - 1, top + 1);
      });
    }
    for (const gap of gaps) {
      const { half, a, dir: [ux, uy], from, to } = gap, at = (s, o) => [a[0] + ux * s - uy * o, a[1] + uy * s + ux * o];
      this.deck([at(from, half), at(from, -half), at(to, -half), at(to, half)], FOOTBRIDGE);
      for (const side of [1, -1]) for (const [s, e] of railRuns(shape, gaps, gap, side, half * 2)) this.wall(at(s, side * half), at(e, side * half), FOOTBRIDGE - 1, FOOTBRIDGE + 1);
    }
    for (const { ring, houses } of floats) {
      this.deck(ring, ISLET);
      for (const house of houses) this.solid(house);
    }

    this.tunnels = tunnels.flatMap(({ name, pts, floor, half, clear, made, lids }) => pts.slice(1).map((b, i) => {
      const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { name, a, b, l, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l, from: floor[i], to: floor[i + 1], half, clear, made, lids };
    }));
    this.cuts = cutsOf({ tunnels }, ground);
    for (const t of this.tunnels) {
      if (t.made) continue; // 벽은 다른 데서 세운다
      const n = Math.ceil(t.l / 1.5);
      for (let k = 0; k < n; k++) for (const o of [-t.half, t.half]) {
        const at = (s) => [t.a[0] + t.ux * s - t.uy * o, t.a[1] + t.uy * s + t.ux * o], p = at((t.l * k) / n), q = at((t.l * (k + 1)) / n);
        const f = t.from + ((t.to - t.from) * (k + 0.5)) / n, h = ground.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        if (Math.abs(h - f) < 0.35) continue;
        const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, high = this.bare(x + (t.uy * Math.sign(o)) / 2, y - (t.ux * Math.sign(o)) / 2) ? h + 0.95 : f + t.clear;
        this.wall(p, q, f - 1, lidOf(t, x, y, f, high));
      }
    }
    // 올림픽대로 난간. 지하보도 안에서는 머리 위로 지나간다
    for (const line of rails) line.slice(1).forEach((b, i) => {
      const a = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 10);
      for (let k = 0; k < n; k++) {
        const at = (s) => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n], p = at(k), q = at(k + 1), h = ground.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        if (h > 0.5 || !this.tunnels.some((t) => this.under(t, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) !== null)) this.wall(p, q, h - 0.8, h + 2.2);
      }
    });
    for (let i = 0; i < trees.length; i += 3) if (Math.hypot(trees[i], trees[i + 1]) < 950) this.post(trees[i], trees[i + 1], trees[i + 2] * 0.022, ground.at(trees[i], trees[i + 1]) + trees[i + 2] * 0.5);
  }

  deck(ring, top) { this.decks.push({ top, box: boxOf(ring), on: (x, y) => inside(x, y, ring) }); } // 땅보다 높이 딛는 곳

  solid(ring, top) {
    this.solids.push({ ring, box: boxOf(ring) });
    this.ring(ring, -99, 999, top);
  }

  ring(ring, low, high, top) { ring.forEach((a, i) => this.wall(a, ring[(i + 1) % ring.length], low, high, 0, false, top)); }

  post(x, y, thick, top) { this.wall([x, y], [x, y], -99, 99, thick, true, top); } // 나무나 가로등처럼 가는 것. 시선은 막지 않는다

  // high까지 몸을 막고, 실제로 서 있는 높이는 top까지다
  // rail: 다리의 난간
  wall([ax, ay], [bx, by], low, high, thick = 0, thin = false, top = high, rail = false) {
    const w = { ax, ay, bx, by, low, high, thick, thin, top, rail }, pad = BODY + 0.3 + thick;
    for (let i = Math.floor((Math.min(ax, bx) - pad) / CELL); i <= Math.floor((Math.max(ax, bx) + pad) / CELL); i++) {
      for (let j = Math.floor((Math.min(ay, by) - pad) / CELL); j <= Math.floor((Math.max(ay, by) + pad) / CELL); j++) {
        // 비스듬한 긴 벽은 실제로 지나는 칸에만 적는다
        const [d] = reach(w, (i + 0.5) * CELL, (j + 0.5) * CELL), key = i * 10007 + j;
        if (d <= CELL * 0.75 + pad) (this.cells.get(key) || this.cells.set(key, []).get(key)).push(w);
      }
    }
  }

  beyond(x, y) { return Math.hypot(x, y) > EDGE; } // 더 갈 수 없는 곳인지

  near(x, y) { return this.cells.get(Math.floor(x / CELL) * 10007 + Math.floor(y / CELL)) || []; }

  // 건물 안인지. pad만큼 가까워도 안으로 친다
  // h를 주면 발이 그 높이에 있는 것으로 본다. 다리 위에서는 밑에 있는 건물에 막히지 않는다
  blocked(x, y, pad = 0, h = null) {
    if (h !== null && this.aloft(x, y, h)) return false;
    for (const { ring, box } of this.solids) if (x > box[0] && x < box[2] && y > box[1] && y < box[3] && inside(x, y, ring)) return true;
    return pad > 0 && this.near(x, y).some((w) => !w.thin && w.high > 900 && reach(w, x, y)[0] < pad);
  }

  // 다리나 고가 위에 서 있는지. 거기서는 땅에 선 나무와 가로등, 건물이 몸을 막지 않는다. 지하차도의 지붕 밑도 그렇다. 찻길이 아닌 판은 땅에서 떠 있을 때만 다리로 본다
  aloft(x, y, h) {
    let on = false;
    this.spans?.over(x, y, (top, d) => { if (!on && !laid(d) && Math.abs(top - h) < 0.9 && (d.kind === ROAD || top - this.ground.at(x, y) > 1.2)) on = true; });
    return on || this.tunnels.some((t) => { if (!(t.clear > 4)) return false; const f = this.under(t, x, y); return f !== null && Math.abs(f - h) < 0.9 && this.ground.at(x, y) > f + t.clear - 0.5; }) || this.flyovers.some((fly) => { const top = fly.deck(x, y); return top !== null && Math.abs(top - h) < 0.9; });
  }

  // 다리 위에 선 몸(발의 높이 h)이 지나쳐도 되는 벽인지: 땅에서부터 선 것과, 높이가 다른 옆 다리의 난간
  below(w, h) { return w.rail === true ? w.high - 1 - h > 1.2 : w.low < -50; }

  // 조각마다 따로 지은 벽을 이어 붙인 다음에 솎는다: 옆 조각의 다리를 알고 나면 없어야 할 난간과, 그 다리를 뚫고 서는 나무와 가로등
  sift(walls) {
    const { spans, ground } = this;
    return spans ? walls.filter((w) => {
      if (!w.rail && !(w.thin && w.low < -50 && w.ax === w.bx && w.ay === w.by)) return true;
      const x = (w.ax + w.bx) / 2, y = (w.ay + w.by) / 2;
      if (w.rail === SKIRT) { let road = false; spans.over(x, y, (top, { kind }) => { if (kind === ROAD && Math.abs(top - w.high) < 1.8) road = true; }); return !road; }
      return w.rail ? !spans.shared(x, y, w.high - 1, -1) : spans.room(x, y, ground.at(x, y), 0.4) > w.top - ground.at(x, y);
    }) : walls;
  }

  under(t, x, y) { // 지하보도의 바닥 높이. 그 폭 안이 아니면 null
    const s = (x - t.a[0]) * t.ux + (y - t.a[1]) * t.uy, o = (x - t.a[0]) * -t.uy + (y - t.a[1]) * t.ux;
    return s >= -0.6 && s <= t.l + 0.6 && Math.abs(o) <= t.half ? t.from + ((t.to - t.from) * Math.max(0, Math.min(t.l, s))) / t.l : null; // 꺾이는 곳의 바깥쪽이 벌어지지 않게 조금 넘긴다
  }

  base(x, y) { // 땅의 높이. 물가의 길 위에서는 그 길의 높이
    let h = this.ground.at(x, y);
    this.spans?.over(x, y, (top, d) => { if (laid(d)) h = Math.max(h, top); });
    return h;
  }

  bare(x, y) { return cutAt(this.cuts, x, y); }

  sunk(x, y) { // 지하보도로 내려가느라 도려낸 땅인지
    return !!this.bare(x, y);
  }

  along(x, y) { // 지도의 길이 지나는 높이. 지하보도의 가운데 줄에 있으면 그 바닥이다
    const t = this.axis(x, y);
    return t ? this.under(t, x, y) : this.ground.at(x, y);
  }

  axis(x, y, wide = 0.7) { return this.tunnels.find((t) => this.under(t, x, y) !== null && Math.abs((x - t.a[0]) * -t.uy + (y - t.a[1]) * t.ux) < wide); }

  beside(x, y) { // 지하보도 언저리인지
    return this.tunnels.some((t) => { const s = (x - t.a[0]) * t.ux + (y - t.a[1]) * t.uy; return s > -4 && s < t.l + 4 && Math.abs((x - t.a[0]) * -t.uy + (y - t.a[1]) * t.ux) < t.half + 4; });
  }

  // (x, y)에서 디딜 수 있는 높이. h는 지금 발의 높이다. roof는 머리 위 천장
  // riding이면 차의 보닛과 지붕도 디딘다
  floor(x, y, h, riding = false) {
    let land = this.ground.foot(x, y, h + STEP), best = -1e9, lowest = 1e9, place = "land", roof = 1e9;
    const offer = (v, name) => { if (v <= h + STEP && v > best) { best = v; place = name; } if (v < lowest) lowest = v; };
    for (const t of this.tunnels) {
      const f = this.under(t, x, y);
      if (f === null) continue;
      offer(f, t.name);
      if (this.bare(x, y)) land = null; // 도려낸 땅
      else if (h < f + t.clear - 1) roof = Math.min(roof, f + t.clear);
      if (land === null) break;
    }
    let bed = null; // 딛고 있는 다리의 찻길. 언덕에 묻힌 진입로에서는 솟은 땅이 바퀴를 막지 않는다
    this.spans?.over(x, y, (top, d) => { if (d.kind === ROAD && Math.abs(top - h) < 0.45) bed = Math.max(bed ?? -1e9, top); });
    if (land !== null && !(bed !== null && land > bed)) offer(land, "land");
    for (const d of this.decks) if (x > d.box[0] && x < d.box[2] && y > d.box[1] && y < d.box[3] && d.on(x, y)) offer(d.top, "deck");
    let path = -1e9, road = false; // path: 땅에 깐 길. 그 속에는 설 수 없으니, 땅 높이에서 물어도 길 위로 올려 준다
    this.spans?.over(x, y, (top, d) => {
      if (laid(d)) { offer(top, "land"); path = Math.max(path, top); return; }
      if (d.kind === ROAD && Math.abs(top - h) < 3) road = true;
      offer(top, "deck");
      if (h < top - 1.8) roof = Math.min(roof, top - 1.2);
    });
    if (path > best && !road && h > this.ground.at(x, y) - 1) { best = path; place = "land"; }
    for (const fly of this.flyovers) {
      const top = fly.deck(x, y);
      if (top === null) continue;
      offer(top, "deck");
      if (h < top - 1) roof = Math.min(roof, fly.under(x, y) ?? 1e9);
    }
    let on = null;
    if (riding) for (const m of this.movers) {
      const dx = x - m.x, dy = y - m.y, a = dx * m.ux + dy * m.uy, v = m.h + m.top(a);
      if (Math.abs(a) < m.long && Math.abs(dy * m.ux - dx * m.uy) < m.wide && v <= h + STEP && v > best) { best = v; place = "car"; on = m.car; }
    }
    return best > -1e9 ? { h: best, place, roof, on } : { h: lowest, place: "high", roof, on };
  }

  // 언덕에 묻힌 다리의 끝에서는 앞을 막은 비탈로 올라선다: 다리에서 내려서는 자리면 그 땅을, 아니면 받은 것을 그대로 돌려준다
  leave(f, x, y, h, ux, uy) {
    if (f.place !== "high") return f;
    const land = this.ground.foot(x, y);
    return land - h < 3 && !this.sunk(x, y) && [-1.6, -0.8, 0, 0.8, 1.6].some((s) => this.aloft(x + ux * s, y + uy * s, h)) ? { ...f, h: land, place: "land" } : f;
  }

  // p를 (dx, dy)만큼 옮긴다. 벽에 닿으면 벽을 따라 미끄러진다. 더 갈 수 없는 끝이면 "edge"를 돌려준다
  move(p, dx, dy) {
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.25)), up = this.aloft(p.x, p.y, p.h);
    let edge = "";
    for (let part = 0; part < parts; part++) {
      // 앞이 물이면 옆으로라도 비켜 간다
      const went = [[dx, dy], [dx, 0], [0, dy]].some(([ax, ay]) => {
        let x = p.x + ax / parts, y = p.y + ay / parts;
        for (let turn = 0; turn < 3; turn++) {
          for (const m of this.movers) {
            const t = brush(m, x, y);
            if (t.d >= BODY || p.h + TALL < m.h + 0.1 || p.h + (p.on === m.car ? STEP : HOOD) > m.h + m.top(t.a)) continue;
            x += t.nx * (BODY - t.d);
            y += t.ny * (BODY - t.d);
            p.touch = { car: m.car, nx: t.nx, ny: t.ny };
          }
          for (const w of this.near(x, y)) {
            if (p.h + 0.4 > w.high || p.h + TALL < w.low || (up && this.below(w, p.h))) continue;
            const [d, cx, cy] = reach(w, x, y), gap = BODY + w.thick;
            if (d >= gap) continue;
            const push = gap - d, l = d || 1;
            x += d ? ((x - cx) / l) * push : push;
            y += d ? ((y - cy) / l) * push : 0;
          }
        }
        if (this.beyond(x, y)) { edge = "edge"; return false; }
        const l = Math.hypot(ax, ay) || 1, f = this.leave(this.floor(x, y, p.h), x, y, p.h, ax / l, ay / l);
        if (f.place === "high" || this.blocked(x, y, 0, f.h) || (f.h < -8 && p.h > -7.4)) return false;
        p.x = x;
        p.y = y;
        return true;
      });
      if (!went) break;
    }
    return edge;
  }

  // 눈이 물러날 수 있는 몫(0~1): (x0, y0, h0)에서 (x1, y1, h1)로 가다가 벽에 닿는 곳. all이면 의자처럼 가는 것도 본다
  clear(x0, y0, h0, x1, y1, h1, all = false) {
    let best = 1;
    const dx = x1 - x0, dy = y1 - y0, seen = new Set(), parts = Math.max(4, Math.ceil(Math.hypot(dx, dy) / 6));
    for (let s = 0; s <= parts; s++) for (const w of this.near(x0 + (dx * s) / parts, y0 + (dy * s) / parts)) {
      if ((w.thin && !all) || seen.has(w)) continue;
      seen.add(w);
      const ex = w.bx - w.ax, ey = w.by - w.ay, cross = dx * ey - dy * ex;
      if (Math.abs(cross) < 1e-9) continue;
      const t = ((w.ax - x0) * ey - (w.ay - y0) * ex) / cross, u = ((w.ax - x0) * dy - (w.ay - y0) * dx) / cross, h = h0 + (h1 - h0) * t;
      if (t > 0 && t < best && u >= 0 && u <= 1 && h > w.low && h < (w.high > 900 ? w.top : Math.max(w.high, w.top))) best = t; // 뛰어넘을 수 있는 담도 눈은 막고, 지붕 위로는 보인다
    }
    if (!all) for (const m of this.movers) { // 지나가는 버스가 눈을 가리면 그 앞으로 다가선다
      const ox = x0 - m.x, oy = y0 - m.y, from = [ox * m.ux + oy * m.uy, oy * m.ux - ox * m.uy, h0 - m.h], to = [dx * m.ux + dy * m.uy, dy * m.ux - dx * m.uy, h1 - h0], low = [-m.long, -m.wide, 0], high = [m.long, m.wide, m.tall];
      let near = 0, last = best;
      for (let k = 0; k < 3; k++) { const s = 1 / (Math.abs(to[k]) < 1e-9 ? 1e-9 : to[k]), a = (low[k] - from[k]) * s, b = (high[k] - from[k]) * s; near = Math.max(near, Math.min(a, b)); last = Math.min(last, Math.max(a, b)); }
      if (near > 0.02 && near < last) best = near;
    }
    return best;
  }

  // (x, y, h)에서 (dx, dy, dh) 쪽으로 곧게 날아가 처음 닿는 곳: { far, n: 면이 보는 쪽, what, wall }. far(m) 안에 없으면 null
  hit([x, y, h], [dx, dy, dh], far = 260) {
    const flat = Math.hypot(dx, dy), seen = new Set();
    let best = far, found = null;
    for (let s = 0; s <= best + 6 && flat > 0.02; s += 4 / flat) for (const w of this.near(x + dx * s, y + dy * s)) {
      if (seen.has(w)) continue;
      seen.add(w);
      const ex = w.bx - w.ax, ey = w.by - w.ay, ox = w.ax - x, oy = w.ay - y;
      let t, n;
      if (!ex && !ey) { // 둥근 기둥
        const m = (ox * dx + oy * dy) / (flat * flat), off = Math.hypot(ox - dx * m, oy - dy * m);
        if (off > w.thick) continue;
        t = m - Math.sqrt(w.thick ** 2 - off ** 2) / flat;
        n = [(dx * t - ox) / w.thick, (dy * t - oy) / w.thick, 0];
      } else {
        const cross = dx * ey - dy * ex, u = (ox * dy - oy * dx) / cross;
        if (Math.abs(cross) < 1e-9 || u < 0 || u > 1) continue;
        const l = Math.hypot(ex, ey) * (cross < 0 ? -1 : 1);
        t = (ox * ey - oy * ex) / cross;
        n = [-ey / l, ex / l, 0];
      }
      const high = h + dh * t;
      if (t > 0.02 && t < best && high > w.low && high < w.top) { best = t; found = { far: t, n, what: w.thin ? "post" : "wall", wall: w }; }
    }
    // 땅과 다리, 지하보도의 바닥과 천장
    const under = (s) => { const f = this.floor(x + dx * s, y + dy * s, h + dh * s); return h + dh * s < f.h ? "floor" : h + dh * s > f.roof ? "roof" : ""; };
    for (let s = 0.4, last = 0; s < best; last = s, s += Math.max(0.5, s * 0.03)) {
      const what = under(s);
      if (!what) continue;
      for (let k = 0; k < 9; k++) { const m = (last + s) / 2; if (under(m)) s = m; else last = m; }
      const at = (a, b) => this.floor(a, b, h + dh * s).h, px = x + dx * s, py = y + dy * s, gx = (at(px - 0.4, py) - at(px + 0.4, py)) / 0.8, gy = (at(px, py - 0.4) - at(px, py + 0.4)) / 0.8, l = Math.hypot(gx, gy, 1);
      return { far: s, n: what === "roof" ? [0, 0, -1] : l < 1.8 ? [gx / l, gy / l, 1 / l] : [0, 0, 1], what, wall: null };
    }
    return found;
  }
}

export function reach({ ax, ay, bx, by }, x, y) { // 벽까지의 거리와 가장 가까운 점
  const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey, t = l ? Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / l)) : 0, cx = ax + ex * t, cy = ay + ey * t;
  return [Math.hypot(x - cx, y - cy), cx, cy];
}

// ── 길 찾기 ─────────────────────────────────────────────────

// 바깥은 지도의 길을 따라, 단지 안과 지하보도 어귀는 막힌 것만 피해 3m 그물로 걷는다. build_tour.py의 Paths와 같은 방식이다
export class Paths {
  constructor(data, footing, site) {
    const at = new Int16Array(bytes(data.paths[0]).buffer), pairs = new Uint16Array(bytes(data.paths[1]).buffer), GRID = 3;
    this.at = [];
    this.high = [];
    this.next = [];
    this.footing = footing;
    for (let i = 0; i < at.length; i += 2) this.add(at[i] / 10, at[i + 1] / 10, footing.along(at[i] / 10, at[i + 1] / 10));
    for (let i = 0; i < pairs.length; i += 2) if (this.real(pairs[i], pairs[i + 1])) this.join(pairs[i], pairs[i + 1], 1);
    const mouths = []; // 지하보도: 가운데 줄을 잇고, 어귀에서는 아래의 그물로 둘레의 길과 잇는다
    footing.tunnels.forEach(({ name, a, b, from, to, ux, uy }, i, all) => {
      const outside = (n, [x, y], s) => { const out = [x + ux * s, y + uy * s], m = this.add(...out, footing.ground.at(...out)); this.join(n, m, 1); mouths.push(out); };
      const first = all[i - 1]?.name === name ? this.at.length - 1 : this.add(...a, from);
      if (all[i - 1]?.name !== name) outside(first, a, -5);
      const last = this.add(...b, to);
      this.join(first, last, 1);
      if (all[i + 1]?.name !== name) outside(last, b, 5);
    });
    this.streets = this.at.length;
    const near = (x, y) => mouths.some(([a, b]) => Math.hypot(a - x, b - y) < 26), [x0, y0, x1, y1] = boxOf([...site, ...mouths.flatMap(([a, b]) => [[a - 26, b - 26], [a + 26, b + 26]])]), wide = Math.ceil((x1 - x0) / GRID) + 1, grid = new Map(), kind = [1.15, 1, 1.7, 9, 1.1];
    for (let j = 0; y0 + j * GRID <= y1; j++) for (let i = 0; i < wide; i++) {
      const x = x0 + i * GRID, y = y0 + j * GRID;
      if ((!inside(x, y, site) && !near(x, y)) || footing.blocked(x, y, 0.7) || footing.sunk(x, y)) continue;
      const n = this.add(x, y, footing.ground.at(x, y)), slow = kind[footing.ground.kindAt(x, y)];
      grid.set(j * wide + i, n);
      for (const [a, b] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]) {
        const m = grid.get((j + b) * wide + i + a);
        if (m !== undefined && i + a >= 0 && i + a < wide && this.open(n, m)) this.join(n, m, slow);
      }
    }
    for (let n = 0; n < this.streets; n++) { // 바깥길을 그물에 잇는다
      const [x, y] = this.at[n], i0 = Math.round((x - x0) / GRID), j0 = Math.round((y - y0) / GRID);
      if (i0 < -3 || j0 < -3 || x > x1 + 9 || y > y1 + 9) continue;
      for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) {
        const m = i >= 0 && i < wide ? grid.get(j * wide + i) : undefined;
        if (m !== undefined && this.open(n, m)) this.join(n, m, 1);
      }
    }
  }

  // 지도의 길 가운데 지하보도로 도려낸 자리를 가로지르게 된 것은 뺀다
  real(a, b) {
    const { footing } = this, [ax, ay] = this.at[a], [bx, by] = this.at[b], parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 5));
    if (!Array.from({ length: parts + 1 }, (_, k) => footing.beside(ax + ((bx - ax) * k) / parts, ay + ((by - ay) * k) / parts)).some(Boolean)) return true;
    return (footing.axis(ax, ay) && footing.axis(bx, by)) || this.open(a, b);
  }

  add(x, y, h) { this.next.push([]); this.high.push(h); return this.at.push([x, y]) - 1; }

  join(a, b, slow) {
    const [ax, ay] = this.at[a], [bx, by] = this.at[b], l = Math.hypot(ax - bx, ay - by) * slow;
    this.next[a].push([b, l]);
    this.next[b].push([a, l]);
  }

  open(a, b) { return Math.abs(this.high[a] - this.high[b]) < LEVEL && this.free(this.at[a], this.at[b], this.high[a], this.high[b]); }

  free([ax, ay], [bx, by], ha, hb) { // 몸 하나가 지나갈 만큼 트였는지. 나무와 가로등도 피한다
    const l = Math.hypot(bx - ax, by - ay) || 1, ox = (-(by - ay) / l) * BODY, oy = ((bx - ax) / l) * BODY, { footing } = this, parts = Math.ceil(l / 4), line = { ax, ay, bx, by };
    if (![-1, 1].every((s) => footing.clear(ax + ox * s, ay + oy * s, ha + 0.6, bx + ox * s, by + oy * s, hb + 0.6, true) === 1)) return false;
    for (let k = 0; k <= parts; k++) for (const w of footing.near(ax + ((bx - ax) * k) / parts, ay + ((by - ay) * k) / parts)) if (w.thin && w.ax === w.bx && w.ay === w.by && reach(line, w.ax, w.ay)[0] < BODY + w.thick) return false;
    return true;
  }

  nearest(x, y, h = this.footing.along(x, y)) {
    const close = [];
    this.at.forEach(([a, b], n) => { const d = Math.hypot(a - x, b - y); if (this.next[n].length && (close.length < 14 || d < close[close.length - 1][0])) { close.push([d, n]); close.sort((p, q) => p[0] - q[0]); if (close.length > 14) close.pop(); } });
    const level = close.filter(([, n]) => Math.abs(this.high[n] - h) < LEVEL);
    return (level.find(([, n]) => this.free([x, y], this.at[n], h, this.high[n])) || level[0] || close[0])[1];
  }

  // start에서 모든 자리로 퍼져 나간다. end를 주면 거기 닿는 대로 멈춘다. long은 실제로 걷는 거리(m)
  spread(start, end = -1) {
    const n0 = this.at.length, cost = new Float64Array(n0).fill(Infinity), long = new Float64Array(n0).fill(Infinity), before = new Int32Array(n0).fill(-1), done = new Uint8Array(n0), [ex, ey] = this.at[Math.max(end, 0)], ahead = (m) => (end < 0 ? 0 : Math.hypot(this.at[m][0] - ex, this.at[m][1] - ey));
    const heap = [], up = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const down = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= heap[i][0]) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
    cost[start] = long[start] = 0;
    up([0, start]);
    while (heap.length) {
      const [, n] = down();
      if (done[n]) continue;
      done[n] = 1;
      if (n === end) break;
      for (const [m, l] of this.next[n]) if (cost[n] + l < cost[m]) { cost[m] = cost[n] + l; long[m] = long[n] + Math.hypot(this.at[m][0] - this.at[n][0], this.at[m][1] - this.at[n][1]); before[m] = n; up([cost[m] + ahead(m), m]); }
    }
    return { before, done, long };
  }

  // 높이 h인 한 자리에서 여러 곳까지 걷는 거리(m)
  reach(from, places, h) {
    const start = this.nearest(...from, h), { long } = this.spread(start), first = Math.hypot(this.at[start][0] - from[0], this.at[start][1] - from[1]);
    return places.map(([x, y]) => { const n = this.nearest(x, y); return first + long[n] + Math.hypot(this.at[n][0] - x, this.at[n][1] - y); });
  }

  // [x, y]에서 [x, y]까지 가는 길: {pts, long(m)}. 갈 수 없으면 null
  find(from, to, h) {
    const start = this.nearest(...from, h), end = this.nearest(...to), { before, done } = this.spread(start, end);
    if (!done[end]) return null;
    const nodes = [];
    for (let n = end; n >= 0; n = before[n]) nodes.push(n);
    nodes.reverse();
    // 그물 위의 톱니는 곧게 편다. 바깥길은 횡단보도를 지키도록 그대로 둔다
    const pts = [from], lawn = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; s < l; s += 1.5) if (this.footing.ground.kindAt(a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l) === 2) return true; return false; };
    for (let i = 0; i < nodes.length; i++) {
      let far = i;
      if (nodes[i] >= this.streets) for (let k = i + 1; k < nodes.length && k < i + 24 && nodes[k] >= this.streets; k++) if (this.open(nodes[i], nodes[k]) && !lawn(this.at[nodes[i]], this.at[nodes[k]])) far = k;
      pts.push(this.at[nodes[i]]);
      if (far > i + 1) i = far - 1;
    }
    pts.push(to);
    const line = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05);
    return { pts: line, long: line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0) };
  }
}

// ── 지금 있는 곳의 이름 ─────────────────────────────────────

export function namer(data, shape, unpack) {
  const areas = [...shape.floats.map(({ name, ring }) => ({ name, size: 1000, rings: [[ring]] })), ...data.zones[0].map(([name, size, polygons]) => ({ name, size, rings: polygons.map((p) => p.map(unpack)) }))];
  const streets = data.zones[1].map(([name, lines]) => ({ name, lines: lines.map(unpack) }));
  return (x, y, place) => {
    if (place && !["land", "deck", "high"].includes(place)) return { spot: place, area: "" };
    const exit = Object.keys(data.exits).find((ref) => Math.hypot(data.exits[ref][0] - x, data.exits[ref][1] - y) < 9);
    if (exit) return { spot: `${data.station}역 ${exit}번 출구`, area: data.line[0] };
    const found = areas.filter(({ rings }) => rings.some(([outer, ...holes]) => inside(x, y, outer) && !holes.some((h) => inside(x, y, h))));
    const big = found.filter((f) => f.size > 9000).map((f) => f.name), small = found.find((f) => f.size <= 9000)?.name;
    if (small || big.length) return { spot: small || big[0], area: small ? big[0] || "" : "" };
    let street = "", best = 16;
    for (const { name, lines } of streets) for (const line of lines) line.slice(1).forEach((b, i) => {
      const [d] = reach({ ax: line[i][0], ay: line[i][1], bx: b[0], by: b[1] }, x, y);
      if (d < best) { best = d; street = name; }
    });
    return { spot: street || data.dong, area: "" };
  };
}
